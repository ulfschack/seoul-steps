import {BeatTrack} from './audio.js';
import {analyzeSamples} from './music-analysis.js';

export class MusicPlayer extends BeatTrack {
  constructor(){super();this.fileAudio=null;this.fileURL=null;this.fileOffset=0;this.fileEndTimer=null;this.onError=()=>{};}
  async prepare(){
    // Unlock the selected HTML audio element during the button gesture, before
    // the countdown, so Safari can play it later without another click.
    if(this.fileAudio){const muted=this.fileAudio.muted;this.fileAudio.muted=true;try{await this.fileAudio.play();this.fileAudio.pause();}finally{this.fileAudio.muted=muted;}}
    await super.prepare();
  }
  async useFile(file){
    const url=URL.createObjectURL(file),audio=new Audio();audio.preload='auto';audio.src=url;
    try{
      await new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>reject(new Error('Audio loading timed out. Try MP3, M4A or WAV.')),10000);
        audio.onloadedmetadata=()=>{clearTimeout(timer);resolve();};
        audio.onerror=()=>{clearTimeout(timer);reject(new Error('This browser could not play that file. Try MP3, M4A or WAV.'));};
        audio.load();
      });
      if(!Number.isFinite(audio.duration)||audio.duration<8)throw new Error('Choose an audio file at least 8 seconds long.');
      this.clearFile();this.fileURL=url;this.fileAudio=audio;this.fileOffset=0;audio.volume=.75;audio.muted=this.muted;
      audio.addEventListener('error',()=>this.onError('Music playback stopped. Try another MP3, M4A or WAV file.'));
      return audio.duration;
    }catch(error){audio.removeAttribute('src');audio.load();URL.revokeObjectURL(url);throw error;}
  }
  async scan(file){
    if(file.size>100*1024*1024)throw new Error('This file is large. Set the BPM manually instead of scanning.');
    this.context??=new AudioContext();
    const buffer=await this.context.decodeAudioData(await file.arrayBuffer());
    this.analysis=analyzeSamples(Array.from({length:buffer.numberOfChannels},(_,i)=>buffer.getChannelData(i)),buffer.sampleRate);
    return this.analysis;
  }
  clearFile(){
    this.stop();if(this.fileAudio){this.fileAudio.removeAttribute('src');this.fileAudio.load();}
    if(this.fileURL)URL.revokeObjectURL(this.fileURL);this.fileAudio=null;this.fileURL=null;this.fileOffset=0;this.analysis=null;
  }
  setOffset(value){this.fileOffset=this.fileAudio?Math.max(0,Math.min(Number(value)||0,this.fileAudio.duration-8)):0;}
  get available(){return this.fileAudio?this.fileAudio.duration-this.fileOffset:32;}
  setMuted(muted){super.setMuted(muted);if(this.fileAudio)this.fileAudio.muted=muted;}
  start(offset=0,duration=32){
    if(!this.fileAudio){super.start(offset,duration);return;}
    this.stop();this.fileAudio.currentTime=this.fileOffset+offset;
    this.fileAudio.play().catch(error=>this.onError(`Music could not start: ${error.message}`));
    // The game follows the media clock and stops at its chosen length. A wall
    // timer here could cut off buffered audio before the dance clock finishes.
  }
  stop(){clearTimeout(this.fileEndTimer);this.fileAudio?.pause();super.stop();}
}
