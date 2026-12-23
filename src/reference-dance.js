import {assetUrl} from './assets.js';
import {PoseLandmarker,FilesetResolver} from '@mediapipe/tasks-vision';
import {DanceCamera,drawSkeleton} from './camera.js';
import {cameraPose} from './routine.js';
import {referenceUsable,bestReferenceScore} from './reference-scoring.js';

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const waitFor=(element,event,timeout=10000)=>new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>{cleanup();reject(new Error('The video did not respond. Try an MP4 or WebM file supported by this browser.'));},timeout);
  const done=()=>{cleanup();resolve();},fail=()=>{cleanup();reject(new Error('This browser could not decode the video. Try another MP4 or WebM file.'));};
  function cleanup(){clearTimeout(timer);element.removeEventListener(event,done);element.removeEventListener('error',fail);}
  element.addEventListener(event,done,{once:true});element.addEventListener('error',fail,{once:true});
});
async function seek(video,time){
  if(Math.abs(video.currentTime-time)<.001&&video.readyState>=2)return;
  const waiting=waitFor(video,'seeked');video.currentTime=time;await waiting;
}

// Learn a short clip from a user-selected file, then compare the webcam against
// those exact frames. There is no YouTube capture, upload or server processing.
export function mountReferenceDance(container,getSettings,preset=null,cameraSession=null){
  container.innerHTML=`
    <div class="reference-intro"><label class="reference-file">Choose a dance video from your device<input id="ref-file" type="file" accept="video/*" aria-label="Dance video file"></label><p>Your video stays on this device. Choose one dancer with their whole body visible.</p></div>
    <div id="ref-workspace" hidden>
      <div class="reference-layout"><div class="reference-stage"><video id="ref-guide" controls playsinline preload="metadata"></video><canvas id="ref-crop" aria-label="Drag to select the dancer" tabindex="0"></canvas></div><div class="reference-camera"><video id="ref-camera" autoplay muted playsinline></video><canvas id="ref-skeleton"></canvas><span>YOUR CAMERA</span></div></div>
      <div class="reference-setup"><label>Start at (seconds)<input id="ref-start" type="number" min="0" step="0.1" value="0"></label><button id="ref-select" class="crew-button">Select dancer</button><button id="ref-full-frame" class="crew-button">Use whole frame</button><button id="ref-learn" class="crew-button">Learn these moves</button><span id="ref-config"></span></div>
      <p class="reference-hint">Pause on a clear frame, press Select dancer, then drag a box around them. Include head, hands and feet. Change the start time to choose a chorus.</p>
      <div class="reference-controls"><button id="ref-play" class="primary-button" disabled>Start scored dance</button><button id="ref-camera-toggle" class="crew-button">Enable camera</button><button id="ref-pause" class="crew-button" hidden>Pause</button><button id="ref-stop" class="crew-button" hidden>End dance</button><strong id="ref-match">—%</strong><span id="ref-time">0:00</span></div><div class="progress-track"><div id="ref-progress"></div></div>
    </div><p id="ref-status" role="status">Choose a video to play and score inside the game. No new tab needed.</p>`;
  const $=id=>container.querySelector(`#${id}`),video=$('ref-guide'),cropCanvas=$('ref-crop');
  let url=null,token=0,frames=[],roi=null,drag=null,mode='setup',settings=null,clipStart=0,clipDuration=0,observed=null,lastPose=0,raf=null,countTimer=null,samples=0,total=0,tracked=0,lastSample=-1,prepared=false;
  const receivePose=(pose,landmarks)=>{
    observed=pose;lastPose=performance.now();
    if(cameraSession){drawSkeleton($('ref-skeleton'),landmarks,camera.video?.videoWidth,camera.video?.videoHeight);$('ref-camera-toggle').textContent=camera.active?'Turn camera off':'Enable camera';if(!camera.active&&mode==='playing'){pause();status('Camera is off. Enable it here to continue.');}}
  };
  const camera=cameraSession?.camera||new DanceCamera($('ref-camera'),$('ref-skeleton'),receivePose,message=>{status(message);pause();});
  const unsubscribe=cameraSession?camera.subscribe?.(receivePose):null;
  async function connectCamera(){
    if(!camera.active)await camera.start(status);
    if(cameraSession)await camera.preview?.($('ref-camera'));
    $('ref-camera-toggle').textContent='Turn camera off';cameraSession?.refresh();
  }
  const status=message=>$('ref-status').textContent=message;
  function drawCrop(){
    const ctx=cropCanvas.getContext('2d');ctx.clearRect(0,0,cropCanvas.width,cropCanvas.height);
    if(!roi)return;
    ctx.strokeStyle='#d2f7b7';ctx.lineWidth=Math.max(2,cropCanvas.width/220);ctx.setLineDash([cropCanvas.width/80,cropCanvas.width/120]);
    ctx.strokeRect(roi.x,roi.y,roi.w,roi.h);
  }
  function invalidate(){frames=[];$('ref-play').disabled=true;status('Selection changed. Choose Learn these moves to update the dance.');}
  function controls(){
    const busy=['learning','camera','countdown','playing','paused'].includes(mode);
    $('ref-file').disabled=busy;$('ref-start').disabled=busy;$('ref-learn').disabled=busy;$('ref-full-frame').disabled=busy;$('ref-select').disabled=busy;
    $('ref-play').disabled=busy||!frames.some(frame=>frame.pose);
    $('ref-stop').hidden=!busy;$('ref-pause').hidden=!['playing','paused'].includes(mode);
    $('ref-pause').textContent=mode==='paused'?'Resume':'Pause';
    cropCanvas.style.pointerEvents='none';
    video.controls=!busy;
  }
  function point(event){
    const box=cropCanvas.getBoundingClientRect(),scale=Math.min(box.width/video.videoWidth,box.height/video.videoHeight);
    const x=(event.clientX-box.left-(box.width-video.videoWidth*scale)/2)/scale;
    const y=(event.clientY-box.top-(box.height-video.videoHeight*scale)/2)/scale;
    return {x:clamp(x,0,video.videoWidth),y:clamp(y,0,video.videoHeight)};
  }
  cropCanvas.addEventListener('pointerdown',event=>{if(mode!=='setup')return;drag=point(event);cropCanvas.setPointerCapture(event.pointerId);});
  cropCanvas.addEventListener('pointermove',event=>{
    if(!drag)return;const p=point(event);roi={x:Math.min(p.x,drag.x),y:Math.min(p.y,drag.y),w:Math.abs(p.x-drag.x),h:Math.abs(p.y-drag.y)};drawCrop();
  });
  cropCanvas.addEventListener('pointerup',()=>{if(!drag)return;drag=null;if(roi.w<40||roi.h<80)roi={x:0,y:0,w:video.videoWidth,h:video.videoHeight};drawCrop();cropCanvas.style.pointerEvents='none';invalidate();});
  cropCanvas.addEventListener('keydown',event=>{if(event.key==='Escape'){$('ref-full-frame').click();}});
  async function loadVideo(source){
    const mine=++token;video.pause();if(!cameraSession)camera.stop();if(url?.startsWith('blob:'))URL.revokeObjectURL(url);url=typeof source==='string'?source:URL.createObjectURL(source);
    prepared=false;
    for(const id of ['ref-select','ref-full-frame','ref-learn'])$(id).hidden=false;
    $('ref-start').closest('label').hidden=false;
    frames=[];mode='setup';controls();
    try{
      const loaded=waitFor(video,'loadedmetadata');video.src=url;video.load();await loaded;if(mine!==token)return;
      // iPad Safari can stop at metadata until inline muted playback starts.
      const muted=video.muted;video.muted=true;
      try{await video.play();video.pause();}finally{video.muted=muted;}
      if(video.readyState<2)await waitFor(video,'loadeddata');
      await seek(video,0);if(mine!==token)return;
      if(!Number.isFinite(video.duration)||video.duration<1)throw new Error('Choose a video with at least one second of dance.');
      cropCanvas.width=video.videoWidth;cropCanvas.height=video.videoHeight;roi={x:0,y:0,w:video.videoWidth,h:video.videoHeight};drawCrop();
      $('ref-workspace').hidden=false;$('ref-start').value=0;$('ref-start').max=Math.max(0,video.duration-1);
      const selected=getSettings();$('ref-config').textContent=`${selected.difficulty} · up to ${selected.duration} seconds`;
      status('Video ready. Select your dancer, set a start time, then choose Learn these moves.');
      if(typeof source==='string'&&preset?.referenceUrl){
        status('Loading the prepared dance…');
        const response=await fetch(preset.referenceUrl);if(!response.ok)throw new Error('The prepared dance could not load. You can still select a video file.');
        const data=await response.json();if(mine!==token)return;
        settings=selected;clipStart=0;clipDuration=Math.min(selected.duration,video.duration-.05);
        frames=data.frames.filter(frame=>frame.time<=clipDuration).map(frame=>({...frame,pose:referenceUsable(frame.pose,selected.difficulty)?frame.pose:null}));
        prepared=true;roi=frames.find(frame=>frame.bounds)?.bounds||roi;drawCrop();
        for(const id of ['ref-select','ref-full-frame','ref-learn'])$(id).hidden=true;
        $('ref-start').closest('label').hidden=true;
        container.querySelector('.reference-hint').textContent=`Follow ${data.performer}. The green box follows this dancer. Only clear limbs are scored; hidden joints and unclear moments are skipped.`;
        const coverage=Math.round(frames.filter(frame=>frame.pose).length/frames.length*100);
        $('ref-config').textContent=`Prepared I AM clip · ${selected.difficulty} · ${clipDuration.toFixed(1)} sec`;
        status(`Your I AM clip is ready with its original audio. ${coverage}% of reference moments are clear at this level. Press Start scored dance.`);
        controls();
      }
    }catch(error){if(mine===token)status(error.message);}
  }
  $('ref-file').addEventListener('change',()=>{const file=$('ref-file').files[0];if(file)loadVideo(file);});
  $('ref-full-frame').addEventListener('click',()=>{roi={x:0,y:0,w:video.videoWidth,h:video.videoHeight};drawCrop();invalidate();});
  $('ref-select').addEventListener('click',()=>{cropCanvas.style.pointerEvents='auto';status('Drag a box around the dancer’s whole body.');});
  $('ref-start').addEventListener('change',async()=>{invalidate();try{await seek(video,clamp(Number($('ref-start').value)||0,0,video.duration-.1));}catch(error){status(error.message);}});
  $('ref-learn').addEventListener('click',async()=>{
    if(!url||mode!=='setup')return;
    const mine=++token;settings=getSettings();clipStart=clamp(Number($('ref-start').value)||0,0,video.duration-1);clipDuration=Math.min(settings.duration,video.duration-clipStart-.05);
    $('ref-start').value=clipStart;mode='learning';frames=[];controls();video.pause();let model;
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
    const scale=Math.min(1,640/roi.w,640/roi.h);canvas.width=Math.max(1,Math.round(roi.w*scale));canvas.height=Math.max(1,Math.round(roi.h*scale));
    try{
      status('Loading local body tracking…');
      const files=await FilesetResolver.forVisionTasks(assetUrl('wasm'));
      const options={baseOptions:{modelAssetPath:assetUrl('models/pose_landmarker_lite.task'),delegate:'GPU'},runningMode:'VIDEO',numPoses:1};
      try{model=await PoseLandmarker.createFromOptions(files,options);}catch{model=await PoseLandmarker.createFromOptions(files,{...options,baseOptions:{...options.baseOptions,delegate:'CPU'}});}
      const count=Math.floor(clipDuration*10)+1;
      for(let i=0;i<count;i++){
        if(mine!==token)return;
        const time=i/10;await seek(video,clipStart+time);if(mine!==token)return;
        ctx.drawImage(video,roi.x,roi.y,roi.w,roi.h,0,0,canvas.width,canvas.height);
        const result=model.detectForVideo(canvas,performance.now());
        const pose=cameraPose(result.landmarks[0],canvas.width/canvas.height);
        frames.push({time,pose:referenceUsable(pose,settings.difficulty)?pose:null});
        if(i%5===0){status(`Learning your dancer… ${Math.round((i+1)/count*100)}%`);await new Promise(resolve=>setTimeout(resolve,0));}
      }
      const reliable=frames.filter(frame=>frame.pose).length/frames.length;
      if(reliable<.6){frames=[];throw new Error('The dancer was hard to track. Pick a clearer full-body section or adjust the box, then learn it again.');}
      await seek(video,clipStart);
      if(mine!==token)return;
      status(`Moves learned for ${clipDuration.toFixed(1)} seconds (${Math.round(reliable*100)}% reference tracking). Start scored dance when you’re ready. Your camera opens only when you start.`);
    }catch(error){if(mine===token){frames=[];status(error.message);}}
    finally{model?.close();if(mine===token){mode='setup';controls();}}
  });
  function end(finished=false){
    if(mode==='learning')frames=[];
    ++token;clearInterval(countTimer);cancelAnimationFrame(raf);video.pause();if(!cameraSession)camera.stop();mode='setup';
    video.classList.remove('reference-mirrored');cropCanvas.classList.remove('reference-mirrored');controls();
    if(finished){const average=samples?Math.round(total/samples):0,coverage=samples?Math.round(tracked/samples*100):0,reference=Math.round(frames.filter(frame=>frame.pose).length/Math.max(1,frames.length)*100);status(`Dance complete! ${average}% movement match · ${coverage}% camera coverage · ${reference}% reference coverage · ${settings.difficulty} · ${clipDuration.toFixed(1)} seconds. Nothing was recorded.`);$('ref-match').textContent=`${average}%`;}
    else status('Dance stopped. You can start again or choose a new section.');
  }
  function loop(){
    if(mode!=='playing')return;
    const time=Math.max(0,video.currentTime-clipStart);
    if(prepared){const frame=frames[Math.min(frames.length-1,Math.round(time*10))];if(frame?.bounds){roi=frame.bounds;drawCrop();}}
    $('ref-time').textContent=`${time.toFixed(1)} / ${clipDuration.toFixed(1)} sec`;
    $('ref-progress').style.width=`${Math.min(100,time/clipDuration*100)}%`;
    if(time>=clipDuration-.04||video.ended){end(true);return;}
    const sample=Math.floor(time*10);
    if(sample!==lastSample){
      lastSample=sample;
      const hasTarget=frames.some(frame=>frame.pose&&Math.abs(frame.time-time)<=.11);
      if(hasTarget){
        const score=performance.now()-lastPose<700?bestReferenceScore(observed,frames,time,settings.difficulty):null;
        samples++;total+=score??0;if(score!==null)tracked++;
        $('ref-match').textContent=score===null?'—%':`${score}%`;
        status(score===null?'Step back until your joints are in camera view.':`Follow the dancer in the green box · ${score}% match`);
      }else{$('ref-match').textContent='—%';status('Reference tracking unclear here—this moment is not scored.');}
    }
    raf=requestAnimationFrame(loop);
  }
  function pause(){if(mode!=='playing')return;video.pause();mode='paused';cancelAnimationFrame(raf);controls();status('Paused. Resume when you’re ready.');}
  $('ref-play').addEventListener('click',async()=>{
    if(mode!=='setup'||!frames.length)return;
    const mine=++token;mode='camera';controls();
    try{
      // Unlock inline playback in the start gesture before Safari's countdown.
      const muted=video.muted;video.muted=true;try{await video.play();video.pause();}finally{video.muted=muted;}
      await connectCamera();if(mine!==token){if(!cameraSession)camera.stop();return;}
      await seek(video,clipStart);if(mine!==token)return;
      samples=total=tracked=0;lastSample=-1;video.playbackRate=1;mode='countdown';controls();
      video.classList.add('reference-mirrored');cropCanvas.classList.add('reference-mirrored');
      let count=4;status(`Get ready… ${count}`);
      countTimer=setInterval(async()=>{
        if(mine!==token){clearInterval(countTimer);return;}
        if(--count>0){status(`Get ready… ${count}`);return;}
        clearInterval(countTimer);
        try{await video.play();if(mine!==token){video.pause();return;}mode='playing';controls();loop();}catch(error){end();status(`Playback could not start: ${error.message}`);}
      },500);
    }catch(error){if(mine===token){end();status(`Camera could not start: ${error.message}`);}}
  });
  $('ref-stop').addEventListener('click',()=>end());
  $('ref-camera-toggle').addEventListener('click',async()=>{
    $('ref-camera-toggle').disabled=true;
    try{
      if(camera.active){pause();camera.stop();$('ref-camera-toggle').textContent='Enable camera';cameraSession?.refresh();status('Camera is off. Enable it here when you’re ready.');}
      else {await connectCamera();status('Camera is on. Start or resume your scored dance when you’re ready.');}
    }catch(error){status(`Camera could not start: ${error.message}`);}finally{$('ref-camera-toggle').disabled=false;}
  });
  $('ref-pause').addEventListener('click',async()=>{if(mode==='playing')pause();else if(mode==='paused'){try{await connectCamera();await video.play();mode='playing';controls();loop();}catch(error){status(error.message);}}});
  const visibility=()=>{if(document.hidden){if(mode==='playing')pause();else if(['camera','countdown'].includes(mode))end();}};
  document.addEventListener('visibilitychange',visibility);
  if(cameraSession&&camera.active)connectCamera().catch(error=>status(`Camera preview could not start: ${error.message}`));
  if(preset?.videoUrl)queueMicrotask(()=>loadVideo(preset.videoUrl));
  return {dispose(){end();unsubscribe?.();if(cameraSession)camera.clearPreview?.($('ref-camera'));document.removeEventListener('visibilitychange',visibility);if(url)URL.revokeObjectURL(url);video.removeAttribute('src');video.load();if(!cameraSession)camera.model?.close();}};
}
