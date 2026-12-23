import {assetUrl} from './assets.js';
import { PoseLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';
import { BONES, cameraPose } from './routine.js';

export class DanceCamera {
  constructor(video, canvas, onPose, onError) {
    this.video = video; this.canvas = canvas; this.onPose = onPose; this.onError = onError;
    this.stream = null; this.model = null; this.frame = null; this.active = false;
    this.lastTime = -1; this.lastInference = 0;
    this.listeners=new Set();this.previewVideo=null;this.starting=null;
  }
  async start(onStatus) {
    if(this.active)return;
    if(this.starting)return this.starting;
    this.starting=this.open(onStatus);
    try{await this.starting;}finally{this.starting=null;}
  }
  async open(onStatus=()=>{}) {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera access needs localhost or a secure HTTPS page. Open the local game link.');
    try {
      onStatus('Allow camera access in your browser…');
      this.stream = await navigator.mediaDevices.getUserMedia({video:{width:{ideal:640},height:{ideal:480},facingMode:'user'},audio:false});
      this.video.srcObject = this.stream; await this.video.play();
      onStatus('Loading body tracking on your device…');
      if (!this.model) {
        const files = await FilesetResolver.forVisionTasks(assetUrl('wasm'));
        const baseOptions = {modelAssetPath:assetUrl('models/pose_landmarker_lite.task'),delegate:'GPU'};
        const options = {baseOptions,runningMode:'VIDEO',numPoses:1,minPoseDetectionConfidence:.5,minPosePresenceConfidence:.5,minTrackingConfidence:.5};
        try { this.model = await PoseLandmarker.createFromOptions(files,options); }
        catch { this.model = await PoseLandmarker.createFromOptions(files,{...options,baseOptions:{...baseOptions,delegate:'CPU'}}); }
      }
      this.active = true; this.lastTime = -1;
      this.stream.getVideoTracks()[0].addEventListener('ended', () => { if(this.active) {this.stop();this.onError('Camera disconnected. Reconnect it and enable the camera again.');} });
      this.loop();
    } catch (error) { this.stop(); throw error; }
  }
  loop = () => {
    if (!this.active) return;
    try {
      const now = performance.now();
      const source=this.previewVideo?.readyState>=2?this.previewVideo:this.video;
      if (source.readyState >= 2 && source.currentTime !== this.lastTime && now-this.lastInference > 65) {
        this.lastTime = source.currentTime; this.lastInference = now;
        const result = this.model.detectForVideo(source,now);
        const landmarks = result.landmarks[0];
        this.draw(landmarks);
        this.emit(cameraPose(landmarks,source.videoWidth/source.videoHeight),landmarks);
      }
      this.frame = requestAnimationFrame(this.loop);
    } catch(error) { this.stop(); this.onError(`Body tracking stopped. ${error.message}`); }
  };
  draw(landmarks) {
    drawSkeleton(this.canvas,landmarks,this.video.videoWidth,this.video.videoHeight);
  }
  subscribe(listener){this.listeners.add(listener);return()=>this.listeners.delete(listener);}
  emit(pose,landmarks){this.onPose(pose,landmarks);for(const listener of this.listeners)listener(pose,landmarks);}
  async preview(video){
    if(!this.stream)return;
    video.srcObject=this.stream;await video.play();this.previewVideo=video;this.lastTime=-1;
  }
  clearPreview(video){
    if(this.previewVideo===video){this.previewVideo=null;this.lastTime=-1;if(this.active)this.video.play().catch(()=>{});}
    video.srcObject=null;
  }
  stop() {
    this.active=false;cancelAnimationFrame(this.frame);
    this.stream?.getTracks().forEach(t=>t.stop());this.stream=null;
    this.video.srcObject=null;
    if(this.previewVideo)this.previewVideo.srcObject=null;
    this.canvas.getContext('2d').clearRect(0,0,this.canvas.width,this.canvas.height);
    this.emit(null);
  }
}

export function drawSkeleton(c,landmarks,width,height){
    if(width&&c.width!==width)c.width=width;
    if(height&&c.height!==height)c.height=height;
    const ctx = c.getContext('2d'); ctx.clearRect(0,0,c.width,c.height);
    if (!landmarks) return;
    ctx.strokeStyle='#c2ffb5';ctx.fillStyle='#edffe7';ctx.lineWidth=3;
    for (const [a,b] of BONES) {
      const p=landmarks[a],q=landmarks[b]; if(p.visibility<.55 || q.visibility<.55) continue;
      ctx.beginPath();ctx.moveTo(p.x*c.width,p.y*c.height);ctx.lineTo(q.x*c.width,q.y*c.height);ctx.stroke();
    }
    for (const i of [11,12,13,14,15,16,23,24,25,26,27,28]) {
      const p=landmarks[i];if(p.visibility<.55)continue;
      ctx.beginPath();ctx.arc(p.x*c.width,p.y*c.height,5,0,Math.PI*2);ctx.fill();
    }
}
