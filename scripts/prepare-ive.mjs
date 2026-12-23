import {chromium} from '@playwright/test';
import {writeFile} from 'node:fs/promises';
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage();page.on('console',message=>{if(message.text().startsWith('Preparing '))console.log(message.text());});await page.route('**/prepare-run',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><title>Local dance preparation</title>'}));await page.goto('http://127.0.0.1:5173/prepare-run');
 const result=await page.evaluate(async()=>{
  await import('/src/privacy.js');
  const {PoseLandmarker,FilesetResolver}=await import('/node_modules/@mediapipe/tasks-vision/vision_bundle.mjs');
  const {cameraPose}=await import('/src/routine.js');
  const files=await FilesetResolver.forVisionTasks('/wasm');
  const detector=await PoseLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:'/models/pose_landmarker_full.task',delegate:'CPU'},runningMode:'IMAGE',numPoses:3,minPoseDetectionConfidence:.35,minPosePresenceConfidence:.35});
  const video=document.createElement('video');video.muted=true;video.playsInline=true;video.src='/media/ive-i-am.mp4';
  await new Promise((resolve,reject)=>{video.onloadeddata=resolve;video.onerror=reject;video.load();});
  const canvas=document.createElement('canvas');canvas.width=video.videoWidth;canvas.height=video.videoHeight;const ctx=canvas.getContext('2d',{willReadFrequently:true});
  const frames=[],allCandidates=[];
  const path=[[0,.51],[4,.52],[5,.49],[6,.48],[7,.52],[8,.60],[9,.70],[11,.74],[13.25,.75],[13.75,.70],[14.25,.40],[14.75,.43],[15.25,.30],[16.1,.30]];
  const centerAt=time=>{const right=path.findIndex(p=>p[0]>=time);if(right<=0)return path[0][1];const a=path[right-1],b=path[right];return a[1]+(b[1]-a[1])*(time-a[0])/(b[0]-a[0]);};
  const input=document.createElement('canvas');const inputCtx=input.getContext('2d');

  for(let i=0;i<Math.floor(video.duration*10);i++){
   const time=i/10;
   if(Math.abs(video.currentTime-time)>.001){await new Promise(resolve=>{video.onseeked=resolve;video.currentTime=time;});}
   ctx.drawImage(video,0,0);
   const expected=centerAt(time),cropW=canvas.width*.32,cropX=Math.max(0,Math.min(canvas.width-cropW,(expected-.16)*canvas.width));
   input.width=Math.round(cropW);input.height=canvas.height;inputCtx.drawImage(video,cropX,0,cropW,canvas.height,0,0,input.width,input.height);
   const detected=detector.detect(input);

   const candidates=detected.landmarks.map(raw=>{
    const points=raw.map(p=>({...p,x:(cropX+p.x*cropW)/canvas.width}));
    const hip={x:(points[23].x+points[24].x)/2,y:(points[23].y+points[24].y)/2};
    const ids=[0,11,12,13,14,15,16,23,24,25,26,27,28];
    const visible=ids.map(id=>points[id]).filter(p=>p.visibility>.35);
    const minX=Math.min(...visible.map(p=>p.x)),maxX=Math.max(...visible.map(p=>p.x)),minY=Math.min(...visible.map(p=>p.y)),maxY=Math.max(...visible.map(p=>p.y));
    const chestX=(points[11].x+points[12].x)/2,chestY=(points[11].y+points[12].y)/2;
    const sx=Math.max(0,Math.floor((chestX+hip.x)/2*canvas.width-6)),sy=Math.max(0,Math.floor((chestY*.8+hip.y*.2)*canvas.height-6));
    const pixels=ctx.getImageData(sx,sy,12,12).data;let light=0;for(let p=0;p<pixels.length;p+=4)light+=(pixels[p]+pixels[p+1]+pixels[p+2])/3/255;light/=pixels.length/4;
    const height=maxY-minY;
    const cost=Math.abs(hip.x-expected)*8+(1-light)*.1+Math.abs(chestX-hip.x)*.5;
    return {points,hip,height,light,cost,bounds:{x:Math.max(0,minX-.035)*canvas.width,y:Math.max(0,minY-.04)*canvas.height,w:Math.min(1,maxX-minX+.07)*canvas.width,h:Math.min(1,maxY-minY+.08)*canvas.height}};
   }).sort((a,b)=>a.cost-b.cost);
   allCandidates.push({time,candidates});
   const chosen=candidates.find(c=>Math.abs(c.hip.x-expected)<.075&&c.light>.48);
   if(chosen)frames.push({time,pose:cameraPose(chosen.points,canvas.width/canvas.height),bounds:chosen.bounds,hip:chosen.hip,light:chosen.light});
   else frames.push({time,pose:null});
   if(i%20===0)console.log(`Preparing ${i}/${Math.floor(video.duration*10)} frames`);

  }
  detector.close();return {version:1,duration:video.duration,width:canvas.width,height:canvas.height,performer:'the dancer in a white long-sleeve top and black pants, at the front center at the start',frames,allCandidates};
 });
 const {allCandidates,...prepared}=result;const ids=new Set(['11','12','13','14','15','16','23','24','25','26','27','28']);prepared.frames=prepared.frames.map(({time,pose,bounds})=>({time,pose:pose?Object.fromEntries(Object.entries(pose).filter(([id])=>ids.has(id)).map(([id,point])=>[id,point.map(n=>Math.round(n*1e5)/1e5)])):null,...(bounds?{bounds}:{} )}));await writeFile('/tmp/ive-candidates.json',JSON.stringify(allCandidates));await writeFile('public/routines/ive-i-am.json',JSON.stringify(prepared));
 console.log(JSON.stringify({duration:result.duration,frames:result.frames.length,tracked:result.frames.filter(f=>f.pose).length,samples:result.frames.filter(f=>Number.isInteger(f.time)&&f.time%2===1).map(f=>({time:f.time,hip:f.hip,light:f.light}))}));
}finally{await browser.close();}
