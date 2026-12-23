// Offline music preview/verification. No microphone, system audio or paid API.
import {chromium} from '@playwright/test';
import {writeFile} from 'node:fs/promises';
const browser=await chromium.launch({headless:true});
try{
  const page=await browser.newPage();await page.goto('http://127.0.0.1:5173');
  const rendered=await page.evaluate(async()=>{
    const {BeatTrack}=await import('/src/audio.js');
    const rate=22050,duration=8,offline=new OfflineAudioContext(2,rate*duration,rate);let time=0,schedule;
    const proxy=new Proxy(offline,{get(target,key){if(key==='currentTime')return time;if(key==='resume')return async()=>{};const value=Reflect.get(target,key,target);return typeof value==='function'?value.bind(target):value;}});
    const track=new BeatTrack();track.context=proxy;await track.prepare();
    const originalSet=window.setInterval,originalClear=window.clearInterval;
    try{
      window.setInterval=fn=>{schedule=fn;return 0;};window.clearInterval=()=>{};
      track.start(0,duration);for(time=0;time<=duration+.15;time+=.04)schedule();
    }finally{window.setInterval=originalSet;window.clearInterval=originalClear;}
    const buffer=await offline.startRendering(),count=buffer.length,bytes=new Uint8Array(44+count*4),view=new DataView(bytes.buffer);
    const str=(offset,value)=>{for(let i=0;i<value.length;i++)bytes[offset+i]=value.charCodeAt(i);};
    str(0,'RIFF');view.setUint32(4,bytes.length-8,true);str(8,'WAVEfmt ');view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,2,true);view.setUint32(24,rate,true);view.setUint32(28,rate*4,true);view.setUint16(32,4,true);view.setUint16(34,16,true);str(36,'data');view.setUint32(40,count*4,true);
    let peak=0,power=0;
    for(let i=0;i<count;i++)for(let channel=0;channel<2;channel++){const sample=buffer.getChannelData(channel)[i];peak=Math.max(peak,Math.abs(sample));power+=sample**2;view.setInt16(44+(i*2+channel)*2,Math.max(-32767,Math.min(32767,Math.round(sample*32767))),true);}
    let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
    return {base64:btoa(binary),peak,rms:Math.sqrt(power/(count*2))};
  });
  await writeFile('/tmp/seoul-original-beat.wav',Buffer.from(rendered.base64,'base64'));
  console.log(JSON.stringify({path:'/tmp/seoul-original-beat.wav',peak:rendered.peak,rms:rendered.rms}));
  if(rendered.peak>1||rendered.rms<.01)throw new Error('Music preview clipped or was silent.');
}finally{await browser.close();}
