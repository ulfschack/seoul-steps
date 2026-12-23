import {assetUrl} from './assets.js';
import { PoseLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';
import { BONES, cameraPose } from './routine.js';

export class DanceCamera {
  constructor(video, canvas, onPose, onError) {
    this.video = video; this.canvas = canvas; this.onPose = onPose; this.onError = onError;
    this.stream = null; this.model = null; this.frame = null; this.active = false;
    this.lastTime = -1; this.lastInference = 0;
  }
  async start(onStatus) {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera access needs localhost or a secure HTTPS page. Open the local game link.');
    try {
      onStatus('Allow camera access in your browser…');
      this.stream = await navigator.mediaDevices.getUserMedia({video:{width:{ideal:640},height:{ideal:480},facingMode:'user'},audio:false});
      this.video.srcObject = this.stream; await this.video.play();
      onStatus('Loading body tracking on your Mac…');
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
      if (this.video.readyState >= 2 && this.video.currentTime !== this.lastTime && now-this.lastInference > 65) {
        this.lastTime = this.video.currentTime; this.lastInference = now;
        const result = this.model.detectForVideo(this.video,now);
        const landmarks = result.landmarks[0];
        this.draw(landmarks);
        this.onPose(cameraPose(landmarks,this.video.videoWidth/this.video.videoHeight),landmarks);
      }
      this.frame = requestAnimationFrame(this.loop);
    } catch(error) { this.stop(); this.onError(`Body tracking stopped. ${error.message}`); }
  };
  draw(landmarks) {
    const c = this.canvas;
    if (c.width !== this.video.videoWidth) c.width = this.video.videoWidth;
    if (c.height !== this.video.videoHeight) c.height = this.video.videoHeight;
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
  stop() {
    this.active=false;cancelAnimationFrame(this.frame);
    this.stream?.getTracks().forEach(t=>t.stop());this.stream=null;
    this.video.srcObject=null;
    this.canvas.getContext('2d').clearRect(0,0,this.canvas.width,this.canvas.height);
    this.onPose(null);
  }
}
