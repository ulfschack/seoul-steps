// Real-model integration check, with a video and a matching full-body photo
// supplied as local fixtures. Never opens the user's camera.
import {chromium,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const [videoPath,photoPath]=process.argv.slice(2);
if(!videoPath||!photoPath)throw new Error('Provide a local test video and a matching full-body photo.');
const photo=`data:image/jpeg;base64,${(await readFile(photoPath)).toString('base64')}`;
const browser=await chromium.launch({headless:true});
try{
  const page=await browser.newPage({viewport:{width:1440,height:1100}}),errors=[],external=[];
  page.on('pageerror',error=>errors.push(error.message));page.on('request',req=>{if(req.url().startsWith('https://'))external.push(req.url());});
  await page.addInitScript(({photo})=>{
    navigator.mediaDevices.getUserMedia=async()=>{
      const image=new Image();image.src=photo;await image.decode();
      const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
      const draw=()=>canvas.getContext('2d').drawImage(image,0,0);draw();
      const stream=canvas.captureStream(15),timer=setInterval(draw,66);
      stream.getVideoTracks()[0].addEventListener('ended',()=>clearInterval(timer));return stream;
    };
  },{photo});
  await page.goto('http://127.0.0.1:5173');
  await page.locator('button[data-song="pink-venom"][data-mode="score"]').click();
  await page.locator('#ref-file').setInputFiles(videoPath);
  await expect(page.locator('#ref-status')).toContainText('Video ready',{timeout:15000});
  await page.locator('#ref-learn').click();
  await expect(page.locator('#ref-status')).toContainText('Moves learned',{timeout:60000});
  await page.locator('#ref-play').click();
  await expect(page.locator('#ref-status')).toContainText('Dance complete!',{timeout:30000});
  const score=Number((await page.locator('#ref-match').textContent()).replace('%',''));
  console.log(await page.locator('#ref-status').textContent());assert.ok(score>=85,`Expected a matching test pose to score highly, got ${score}`);
  await page.screenshot({path:'/tmp/seoul-reference-score.png'});
  await page.locator('#song-player-close').click();
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log('Real model, local video learning, camera comparison, completion, cleanup and local-only network checks passed.');
}finally{await browser.close();}
