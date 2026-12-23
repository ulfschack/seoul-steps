import {test,expect} from '@playwright/test';

function pulseWav(seconds=18){
  const rate=8000,buffer=Buffer.alloc(44+rate*seconds*2);
  buffer.write('RIFF',0);buffer.writeUInt32LE(buffer.length-8,4);buffer.write('WAVEfmt ',8);buffer.writeUInt32LE(16,16);buffer.writeUInt16LE(1,20);buffer.writeUInt16LE(1,22);buffer.writeUInt32LE(rate,24);buffer.writeUInt32LE(rate*2,28);buffer.writeUInt16LE(2,32);buffer.writeUInt16LE(16,34);buffer.write('data',36);buffer.writeUInt32LE(buffer.length-44,40);
  for(let i=0;i<rate*seconds;i++){const beat=i%4000;buffer.writeInt16LE(Math.round(Math.sin(beat*.22)*Math.exp(-beat/55)*13000),44+i*2);}
  return buffer;
}
const fakeCamera=`import {poseAt} from '/src/routine.js';export function drawSkeleton(){} export class DanceCamera{constructor(v,c,onPose){this.onPose=onPose;this.active=false;}async start(){this.active=true;this.onPose(poseAt(0));}stop(){this.active=false;this.onPose(null);}}`;

for(const duration of [8,16])test(`${duration}-second dances finish at their selected length`,async({page})=>{
  await page.goto('/');await page.clock.install();
  await page.locator(`label:has(input[name=duration][value="${duration}"])`).click();
  await expect(page.locator('#clock')).toHaveText(`0:00 / 0:${String(duration).padStart(2,'0')}`);
  await expect(page.locator('.move-tile')).toHaveCount(duration/2);
  await page.locator('#practice').click();await expect(page.locator('#countdown')).toBeVisible();
  await page.clock.fastForward((duration+3)*1000);
  await expect(page.locator('#results')).toBeVisible();await expect(page.locator('#result-description')).toContainText(`${duration} seconds`);
});

test('uploaded audio is scanned locally and generates tempo-matched routines',async({page})=>{
  const external=[];page.on('request',req=>{if(req.url().startsWith('https://'))external.push(req.url());});
  await page.goto('/');
  await page.locator('#music-file').setInputFiles({name:'our-song.wav',mimeType:'audio/wav',buffer:pulseWav()});
  await expect(page.locator('#music-status')).toContainText('Original moves generated',{timeout:15000});
  await expect(page.locator('#music-bpm')).toHaveValue('120');
  await expect(page.locator('input[name=duration][value="16"]')).toBeChecked();
  await expect(page.locator('input[name=duration][value="32"]')).toBeDisabled();
  await page.locator('#music-bpm').fill('90');await page.locator('#music-bpm').blur();
  await expect(page.locator('.tempo')).toHaveText('90 BPM');
  await page.locator('#music-offset').fill('10');await page.locator('#music-offset').blur();
  await expect(page.locator('input[name=duration][value="8"]')).toBeChecked();
  await page.locator('#practice').click();
  await expect(page.locator('#countdown')).toBeHidden({timeout:6000});
  await expect(page.locator('#results')).toBeVisible({timeout:12000});
  await expect(page.locator('#result-description')).toContainText('8 seconds');
  await page.locator('#done').click();
  await page.locator('#music-original').click();
  await expect(page.locator('.tempo')).toHaveText('120 BPM');
  await expect(page.locator('input[name=duration][value="32"]')).toBeEnabled();
  expect(external).toEqual([]);
});

test('avatar choices preview and survive a reload',async({page})=>{
  await page.goto('/');await page.locator('[data-edit="0"]').click();
  await expect(page.locator('#avatar-preview canvas')).toBeVisible();
  const width=await page.locator('#avatar-editor').evaluate(element=>element.getBoundingClientRect().width);
  await page.waitForTimeout(1000);
  expect(await page.locator('#avatar-editor').evaluate(element=>element.getBoundingClientRect().width)).toBeCloseTo(width,0);
  expect(await page.locator('#avatar-editor').evaluate(element=>element.scrollWidth<=element.clientWidth+1)).toBe(true);
  const preview=page.locator('#avatar-preview canvas');
  const first=await preview.screenshot();
  await page.setViewportSize({width:1100,height:950});
  await page.waitForTimeout(300);
  expect((await preview.screenshot()).length).toBeGreaterThan(3000);
  expect(first.length).toBeGreaterThan(3000);
  await page.getByLabel('Top color',{exact:true}).fill('#34aabb');
  await page.getByLabel('Top item',{exact:true}).selectOption('jacket');
  await page.getByLabel('Pants item',{exact:true}).selectOption('wide');
  await page.getByLabel('Shoe item',{exact:true}).selectOption('boots');
  await page.getByLabel('Hairstyle',{exact:true}).selectOption('bun');
  await page.getByLabel('Accessory',{exact:true}).selectOption('crown');
  await page.locator('[data-avatar-view="face"]').click();
  await page.getByLabel('Lipstick color',{exact:true}).fill('#d34487');
  await page.getByLabel('Eye size',{exact:true}).focus();await page.getByLabel('Eye size',{exact:true}).press('End');
  await expect(page.getByLabel('Eye size',{exact:true})).toHaveValue('1.5');
  await page.locator('#avatar-done').click();await page.reload();
  await page.locator('[data-edit="0"]').click();
  await expect(page.getByLabel('Top color',{exact:true})).toHaveValue('#34aabb');
  await expect(page.getByLabel('Hairstyle',{exact:true})).toHaveValue('bun');
  await expect(page.getByLabel('Accessory',{exact:true})).toHaveValue('crown');
  await expect(page.getByLabel('Top item',{exact:true})).toHaveValue('jacket');
  await expect(page.getByLabel('Pants item',{exact:true})).toHaveValue('wide');
  await expect(page.getByLabel('Shoe item',{exact:true})).toHaveValue('boots');
  await page.locator('[data-avatar-view="face"]').click();
  await expect(page.getByLabel('Lipstick color',{exact:true})).toHaveValue('#d34487');
  await expect(page.getByLabel('Eye size',{exact:true})).toHaveValue('1.5');
});

test('three players rotate through an Easy, Medium, Hard competition',async({page})=>{
  test.setTimeout(60000);
  await page.route('**/src/camera.js*',route=>route.fulfill({contentType:'application/javascript',body:fakeCamera}));
  await page.goto('/');await page.clock.install();
  await page.locator('#player-count').selectOption('3');await page.locator('#match-format').selectOption('ladder');
  await page.locator('label:has(input[name=duration][value="8"])').click();
  for(let i=0;i<3;i++)await page.getByLabel(`Player ${i+1} name`,{exact:true}).fill(['Aila','Dad','Guest'][i]);
  await page.locator('#crew-start').click();await page.locator('#camera-toggle').click();
  for(let turn=0;turn<9;turn++){
    const level=['easy','medium','hard'][Math.floor(turn/3)],name=['Aila','Dad','Guest'][turn%3];
    await expect(page.locator('#crew-status')).toContainText(`${name}’s turn`);
    await expect(page.locator(`input[name=difficulty][value="${level}"]`)).toBeChecked();
    await page.locator('#start').click();await expect(page.locator('#countdown')).toBeVisible();await page.clock.fastForward(11000);
    await expect(page.locator('#result-eyebrow')).toContainText(`${name} · TURN COMPLETE`);
    await page.locator('#again').click();
  }
  await expect(page.locator('#crew-status')).toContainText('Match complete');
  await expect(page.locator('#crew-scores tbody tr')).toHaveCount(3);
  for(const row of await page.locator('#crew-scores tbody tr').all())await expect(row.locator('td')).toHaveCount(4);
});

test('song scoring offers a local video without loading YouTube',async({page})=>{
  const external=[];page.on('request',req=>{if(req.url().startsWith('https://'))external.push(req.url());});
  await page.goto('/');await page.locator('button[data-song="pink-venom"][data-mode="score"]').click();
  await expect(page.locator('#ref-file')).toBeVisible();await expect(page.locator('#song-player iframe')).toHaveCount(0);
  await expect(page.locator('#ref-status')).toContainText('No new tab');
  await page.keyboard.press('Escape');expect(external).toEqual([]);
});

test('provided I AM clip is ready to score without file selection or YouTube',async({page})=>{
  const external=[];page.on('request',req=>{if(req.url().startsWith('https://'))external.push(req.url());});
  await page.route('**/src/camera.js*',route=>route.fulfill({contentType:'application/javascript',body:fakeCamera}));
  await page.goto('/');
  await page.locator('label:has(input[name=duration][value="8"])').click();
  await page.locator('button[data-song="i-am"][data-mode="score"]').click();
  await expect(page.locator('#ref-status')).toContainText('Your I AM clip is ready',{timeout:15000});
  await expect(page.locator('#ref-play')).toBeEnabled();
  await expect(page.locator('#ref-learn')).toBeHidden();
  await page.locator('#ref-play').click();
  await expect(page.locator('#ref-status')).toContainText('Dance complete!',{timeout:15000});
  await expect(page.locator('#ref-status')).toContainText('reference coverage');
  await expect(page.locator('#song-player iframe')).toHaveCount(0);
  expect(external).toEqual([]);
});

test('camera stays on when opening, starting and closing I AM',async({page})=>{
  await page.addInitScript(()=>{
    window.cameraRequests=0;window.cameraStops=0;
    navigator.mediaDevices.getUserMedia=async()=>{
      window.cameraRequests++;
      const canvas=document.createElement('canvas');canvas.width=640;canvas.height=480;
      const draw=()=>{const ctx=canvas.getContext('2d');ctx.fillStyle='#445566';ctx.fillRect(0,0,640,480);};draw();setInterval(draw,100);
      const stream=canvas.captureStream(10),track=stream.getVideoTracks()[0],stop=track.stop.bind(track);
      track.stop=()=>{window.cameraStops++;stop();};return stream;
    };
  });
  await page.goto('/');
  await page.locator('#camera-toggle').click();
  await expect(page.locator('#camera-toggle')).toContainText('Turn camera off',{timeout:25000});
  await page.locator('button[data-song="i-am"][data-mode="dance"]').click();
  await expect(page.locator('#ref-status')).toContainText('Your I AM clip is ready',{timeout:15000});
  await expect.poll(()=>page.locator('#ref-camera').evaluate(v=>v.srcObject?.getVideoTracks()[0]?.readyState)).toBe('live');
  await page.locator('#ref-play').click();await expect(page.locator('#ref-pause')).toBeVisible({timeout:6000});
  expect(await page.evaluate(()=>window.cameraRequests)).toBe(1);
  expect(await page.evaluate(()=>window.cameraStops)).toBe(0);
  await page.locator('#ref-stop').click();await page.locator('#song-player-close').click();
  await expect(page.locator('#camera-toggle')).toContainText('Turn camera off');
  expect(await page.locator('#webcam').evaluate(v=>v.srcObject?.getVideoTracks()[0]?.readyState)).toBe('live');
  await page.locator('#camera-toggle').click();
  expect(await page.evaluate(()=>window.cameraStops)).toBe(1);
});
