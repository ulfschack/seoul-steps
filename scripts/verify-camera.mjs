// Optional real-model integration check using a local full-body photo as a
// synthetic webcam. The photo stays in memory; no camera is opened or uploaded.
// Usage: node scripts/verify-camera.mjs /path/to/full-body-test-photo.jpg
import { chromium } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

if(!process.argv[2])throw new Error('Provide a local full-body test photo.');
const image=`data:image/jpeg;base64,${(await readFile(process.argv[2])).toString('base64')}`;
const browser=await chromium.launch({headless:true});
try {
  const page=await browser.newPage({viewport:{width:1440,height:1100}});
  const errors=[];const external=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('request',request=>{if(/^https?:/.test(request.url())&&!request.url().startsWith('http://127.0.0.1:5173'))external.push(request.url());});
  await page.addInitScript(({image})=>{
    navigator.mediaDevices.getUserMedia=async()=>{
      const photo=new Image();photo.src=image;await photo.decode();
      const canvas=document.createElement('canvas');canvas.width=photo.width;canvas.height=photo.height;
      const draw=()=>{canvas.getContext('2d').drawImage(photo,0,0);};
      draw();const stream=canvas.captureStream(15);const interval=setInterval(draw,66);
      stream.getVideoTracks()[0].addEventListener('ended',()=>clearInterval(interval));
      return stream;
    };
  },{image});
  await page.goto('http://127.0.0.1:5173');
  await page.screenshot({path:'/tmp/seoul-steps-desktop.png',fullPage:true});
  await page.locator('#camera-toggle').click();
  await page.waitForFunction(()=>document.querySelector('#camera-badge').textContent==='YOU’RE IN',{},{timeout:30000});
  assert.equal(await page.locator('#start').isEnabled(),true);
  await page.locator('#start').click();
  await page.waitForFunction(()=>/\d/.test(document.querySelector('#live-score').textContent),{},{timeout:10000});
  console.log('Actual MediaPipe inference detected the test pose; scored round started. Live score:',await page.locator('#live-score').textContent());
  await page.locator('#pause').click();
  assert.equal(await page.locator('#paused-overlay').isVisible(),true);
  await page.locator('#camera-toggle').click();
  assert.equal(await page.locator('#camera-badge').textContent(),'CAMERA OFF');
  await page.locator('#stop').click();
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  await page.setViewportSize({width:390,height:844});
  await page.screenshot({path:'/tmp/seoul-steps-mobile.png',fullPage:true});
  console.log('Camera off, pause/stop, and local-only network checks passed. Screenshots saved in /tmp.');
} finally {await browser.close();}
