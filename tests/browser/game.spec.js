import { test, expect } from '@playwright/test';

test('real song library has official sources, sing-along choice and opt-in video loading',async({page})=>{
  const external=[];
  page.on('request',request=>{if(request.url().startsWith('https://'))external.push(request.url());});
  await page.route('https://www.youtube-nocookie.com/embed/**',route=>route.fulfill({contentType:'text/html',body:'<p>Test player</p>'}));
  await page.addInitScript(()=>{
    navigator.mediaDevices.getUserMedia=async()=>{throw new Error('Song practice must not request the camera or microphone');};
  });
  await page.goto('/');
  await expect(page.locator('.song-card')).toHaveCount(3);
  expect(external).toEqual([]);
  const songs=[['i-am','0ZzQjfQCkQs'],['pink-venom','RFMi3v0TXP8'],['how-you-like-that','32si5cfrCNc']];
  for(const [song,video] of songs) {
    await page.locator(`button[data-song="${song}"][data-mode="sing"]`).click();
    await expect(page.locator('#song-player')).toBeVisible();
    await expect(page.locator('#song-source')).toHaveAttribute('href',`https://www.youtube.com/watch?v=${video}`);
    await expect(page.locator('#song-score-status')).toContainText('not recorded or scored');
    await expect(page.locator('#song-player iframe')).toHaveCount(0);
    if(song==='i-am')await expect(page.locator('#song-video-container video')).toHaveAttribute('src',/media\/ive-i-am.mp4$/);
    else {
      await page.locator('#song-video-load').click();
      await expect(page.locator('#song-player iframe')).toHaveAttribute('src',new RegExp(`/embed/${video}\\?`));
    }
    await page.locator('[data-player-mode="dance"]').click();
    await expect(page.locator('#song-score-status')).toContainText(song==='i-am'?'choose Play & score':'not mapped yet');
    await expect(page.locator('#song-player iframe')).toHaveCount(song==='i-am'?0:1);
    await page.keyboard.press('Escape');
    await expect(page.locator('#song-player iframe')).toHaveCount(0);
  }
  await page.locator('#practice').click();
  await expect(page.locator('#countdown')).toBeVisible();
  await page.locator('button[data-song="i-am"][data-mode="dance"]').click();
  await expect(page.locator('#countdown')).toBeHidden();
  await page.locator('#song-player-close').click();
  await expect(page.locator('#stage-mode')).toHaveText('READY TO DANCE');
});

test('idle waits, camera confidence cannot disable Start, and difficulty can reset a round',async({page})=>{
  // Simulate fluctuating detections without opening the real camera. The game
  // and scoring code remain unchanged; only the camera input is substituted.
  await page.route('**/src/camera.js*',route=>route.fulfill({contentType:'application/javascript',body:`
    import {poseAt} from '/src/routine.js';
    export function drawSkeleton(){}
    export class DanceCamera {
      constructor(video,canvas,onPose) {
        this.active=false;this.onPose=onPose;
        window.addEventListener('test-pose',()=>onPose(poseAt(0)));
        window.addEventListener('test-pose-lost',()=>onPose(null));
      }
      async start(){this.active=true;this.onPose(null);}
      stop(){this.active=false;this.onPose(null);}
    }
  `}));
  await page.goto('/');
  await expect(page.locator('#clock')).toHaveText('0:00 / 0:32');
  await expect(page.locator('.tile-beats').first()).toHaveText('2 slow moves');
  const easyPreview=await page.locator('.pose-preview').first().innerHTML();
  await page.waitForTimeout(1100);
  await expect(page.locator('#clock')).toHaveText('0:00 / 0:32');
  await page.locator('#camera-toggle').click();
  await expect(page.locator('#start')).toBeEnabled();
  for(const name of ['test-pose','test-pose-lost','test-pose','test-pose-lost']) {
    await page.evaluate(name=>window.dispatchEvent(new Event(name)),name);
    await expect(page.locator('#start')).toBeEnabled();
  }
  await page.locator('#start').click();
  await expect(page.locator('#countdown')).toBeHidden({timeout:6000});
  await expect(page.locator('#stage-mode')).toHaveText('YOUR STAGE · LIVE');
  await expect(page.getByRole('button',{name:'End dance'})).toBeVisible();
  await page.locator('label:has(input[value="hard"])').click();
  await expect(page.locator('input[value="hard"]')).toBeChecked();
  await expect(page.locator('.tile-beats').first()).toHaveText('8 quick accents');
  await expect(page.locator('#move-hint')).toContainText('half-beat');
  expect(await page.locator('.pose-preview').first().innerHTML()).not.toBe(easyPreview);
  await expect(page.locator('#stage-mode')).toHaveText('READY TO DANCE');
  await expect(page.locator('#clock')).toHaveText('0:00 / 0:32');
  await page.locator('#practice').click();
  await page.getByRole('button',{name:'End dance'}).click();
  await expect(page.locator('#countdown')).toBeHidden();
  await expect(page.locator('#practice')).toBeVisible();
  await page.locator('label:has(input[value="medium"])').click();
  await expect(page.locator('input[value="medium"]')).toBeChecked();
  await expect(page.locator('.tile-beats').first()).toHaveText('4 beat accents');
});

test('studio renders, difficulty updates, and practice completes without a fake score',async({page})=>{
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/');
  await expect(page.locator('#stage canvas')).toBeVisible();
  await expect(page.locator('#start')).toBeDisabled();
  await page.locator('label:has(input[value="hard"])').click();
  await expect(page.locator('#difficulty-detail')).toContainText('tighter timing');
  await page.locator('#practice').click();
  await expect(page.locator('#countdown')).toBeVisible();
  await expect(page.locator('#countdown')).toBeHidden({timeout:6000});
  await expect(page.locator('#stage-mode')).toHaveText('PRACTICE · NO SCORING');
  await expect(page.locator('#live-score')).toHaveText('—%');
  await page.locator('#pause').click();
  await expect(page.locator('#paused-overlay')).toBeVisible();
  await page.locator('#pause').click();
  await expect(page.locator('#countdown')).toBeHidden({timeout:6000});
  await expect(page.locator('#results')).toBeVisible({timeout:38000});
  await expect(page.locator('#result-eyebrow')).toHaveText('PRACTICE COMPLETE');
  await expect(page.locator('#result-score')).toHaveText('✦');
  await page.locator('#done').click();
  await expect(page.locator('#practice')).toBeVisible();
  expect(errors).toEqual([]);
});

test('camera denial is actionable and keeps practice available',async({page})=>{
  await page.addInitScript(()=>{
    navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('Denied','NotAllowedError');};
  });
  await page.goto('/');await page.locator('#camera-toggle').click();
  await expect(page.locator('#camera-status')).toContainText('permission was denied');
  await expect(page.locator('#camera-toggle')).toBeEnabled();
  await expect(page.locator('#start')).toBeDisabled();
  await expect(page.locator('#practice')).toBeEnabled();
});

test('mobile layout fits and sound can be muted before play',async({page})=>{
  await page.setViewportSize({width:390,height:844});await page.goto('/');
  await page.getByRole('button',{name:'Mute music',exact:true}).click();
  await expect(page.getByRole('button',{name:'Unmute music',exact:true})).toBeVisible();
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth);
  expect(overflow).toBe(false);
  await expect(page.locator('#stage canvas')).toBeVisible();
});
