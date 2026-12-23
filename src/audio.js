import { BEAT, DURATION } from './routine.js';

// Original 120 BPM dance track. Synthesized drums, layered bass, chord voicings
// and a four-bar hook; no recordings or paid music services are used.
export class BeatTrack {
  constructor(){this.context=null;this.muted=false;this.timer=null;this.voices=new Set();}
  async prepare(){
    this.context??=new AudioContext();
    if(!this.gain){
      const c=this.context;
      this.gain=c.createGain();this.gain.gain.value=this.muted?0:.45;
      const compressor=c.createDynamicsCompressor();
      compressor.threshold.value=-17;compressor.knee.value=12;compressor.ratio.value=3.5;compressor.attack.value=.005;compressor.release.value=.16;
      this.gain.connect(compressor);compressor.connect(c.destination);
      this.music=c.createGain();this.music.gain.value=.8;this.music.connect(this.gain);
      const room=c.createConvolver(),wet=c.createGain();wet.gain.value=.12;
      const impulse=c.createBuffer(2,c.sampleRate*.65,c.sampleRate);
      let seed=54321;
      const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/4294967296*2-1;};
      for(let channel=0;channel<2;channel++){
        const data=impulse.getChannelData(channel);
        for(let i=0;i<data.length;i++)data[i]=random()*Math.pow(1-i/data.length,3);
      }
      room.buffer=impulse;this.music.connect(room);room.connect(wet);wet.connect(this.gain);
      this.noise=c.createBuffer(1,c.sampleRate,c.sampleRate);
      const data=this.noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=random();
    }
    await this.context.resume();
  }
  setMuted(muted){this.muted=muted;if(this.gain)this.gain.gain.setTargetAtTime(muted?0:.45,this.context.currentTime,.02);}
  source(node,time,end,cleanup=()=>{}){
    this.voices.add(node);
    node.onended=()=>{this.voices.delete(node);node.disconnect();cleanup();};
    node.start(time);node.stop(end);
  }
  tone(time,frequency,duration,type='sine',volume=.2){
    const c=this.context,osc=c.createOscillator(),amp=c.createGain();osc.type=type;osc.frequency.value=frequency;
    amp.gain.setValueAtTime(.0001,time);amp.gain.exponentialRampToValueAtTime(volume,time+.006);amp.gain.exponentialRampToValueAtTime(.0001,time+duration);
    osc.connect(amp);amp.connect(this.gain);this.source(osc,time,time+duration+.01,()=>amp.disconnect());
  }
  count(){if(this.context)this.tone(this.context.currentTime,660,.07,'sine',.13);}
  kick(time,volume=1){
    const c=this.context,osc=c.createOscillator(),amp=c.createGain();
    osc.frequency.setValueAtTime(155,time);osc.frequency.exponentialRampToValueAtTime(47,time+.11);osc.frequency.exponentialRampToValueAtTime(40,time+.32);
    amp.gain.setValueAtTime(.0001,time);amp.gain.exponentialRampToValueAtTime(.9*volume,time+.003);amp.gain.exponentialRampToValueAtTime(.0001,time+.34);
    osc.connect(amp);amp.connect(this.gain);this.source(osc,time,time+.36,()=>amp.disconnect());
    this.percussion(time,.014,1900,.05*volume,'highpass');
  }
  percussion(time,duration,frequency,volume,type='highpass'){
    const c=this.context,source=c.createBufferSource(),filter=c.createBiquadFilter(),amp=c.createGain();
    source.buffer=this.noise;filter.type=type;filter.frequency.value=frequency;filter.Q.value=.7;
    amp.gain.setValueAtTime(.0001,time);amp.gain.exponentialRampToValueAtTime(volume,time+.002);amp.gain.exponentialRampToValueAtTime(.0001,time+duration);
    source.connect(filter);filter.connect(amp);amp.connect(this.gain);
    this.source(source,time,time+duration+.01,()=>{filter.disconnect();amp.disconnect();});
  }
  clap(time){
    // Three close transients and a longer noisy tail give the snare a clap layer.
    for(const [offset,volume] of [[0,.23],[.012,.17],[.026,.19]])this.percussion(time+offset,.075,1300,volume,'highpass');
    this.percussion(time+.025,.18,2600,.17,'bandpass');this.tone(time,185,.09,'triangle',.11);
  }
  synth(time,midi,duration,volume,kind='chord'){
    const c=this.context,filter=c.createBiquadFilter(),amp=c.createGain();
    const bass=kind==='bass',lead=kind==='lead';
    filter.type='lowpass';filter.Q.value=bass?1.4:.65;
    filter.frequency.setValueAtTime(bass?900:lead?3200:1700,time);
    filter.frequency.exponentialRampToValueAtTime(bass?170:lead?1200:800,time+Math.min(duration,.25));
    const attack=bass?.006:lead?.015:.045,release=lead?.12:.16;
    amp.gain.setValueAtTime(.0001,time);amp.gain.exponentialRampToValueAtTime(volume,time+attack);
    amp.gain.exponentialRampToValueAtTime(volume*.65,time+Math.max(attack+.001,duration*.65));
    amp.gain.exponentialRampToValueAtTime(.0001,time+duration+release);
    filter.connect(amp);amp.connect(bass?this.gain:this.music);
    for(let i=0;i<2;i++){
      const osc=c.createOscillator();osc.type=bass?(i?'sine':'sawtooth'):(i?'triangle':'sawtooth');
      osc.frequency.value=440*2**((midi-69)/12)*(bass&&i?.5:1);osc.detune.value=bass?0:(i?5:-5);
      osc.connect(filter);this.source(osc,time,time+duration+release+.02,i?()=>{filter.disconnect();amp.disconnect();}:undefined);
    }
  }
  start(offset=0,duration=DURATION){
    this.stop();this.origin=this.context.currentTime-offset;this.next=Math.ceil(offset/(BEAT/4));
    const roots=[41,37,44,39],chords=[[53,56,60,63],[49,53,56,60],[56,60,63,67],[51,55,58,65]];
    const hooks=[[[0,72],[3,75],[6,77],[10,75],[14,72]],[[2,68],[6,72],[10,75],[14,72]],[[0,75],[3,72],[6,70],[10,68],[14,70]],[[2,70],[6,67],[10,70],[12,72]]];
    const schedule=()=>{
      while(this.origin+this.next*BEAT/4<this.context.currentTime+.12){
        const elapsed=this.next*BEAT/4,time=this.origin+elapsed;
        if(elapsed>=duration){clearInterval(this.timer);this.timer=null;break;}
        if(time<this.context.currentTime){this.next++;continue;}
        const step=this.next%16,bar=Math.floor(this.next/16),chord=bar%4;
        const chorus=bar>=8&&bar<14,fill=bar%4===3;
        if((chorus?[0,4,8,10,12,14]:[0,3,6,8,14]).includes(step))this.kick(time,step===0?1:.86);
        if(step===4||step===12)this.clap(time);
        if(step%2===0||fill&&step>=12)this.percussion(time,step===6||step===14?.12:.035,7000,step%4===0?.08:.055);
        if(step===15&&fill)this.percussion(time,.045,3600,.07,'bandpass');
        if([0,3,6,8,11,14].includes(step))this.synth(time,roots[chord]+(step===11?12:0),step===0?.28:.16,.17,'bass');
        if(step===0)for(const note of chords[chord])this.synth(time,note,1.5,.025,'chord');
        if([2,6,10,14].includes(step))for(const note of chords[chord].slice(0,3))this.synth(time,note+12,.12,chorus?.024:.014,'chord');
        if(bar%4!==0||bar===0||chorus){
          for(const [hit,note] of hooks[chord])if(step===hit)this.synth(time,note,hit===10?.3:.18,chorus?.075:.048,'lead');
        }
        this.next++;
      }
    };
    this.timer=setInterval(schedule,25);schedule();
  }
  stop(){
    clearInterval(this.timer);this.timer=null;
    for(const node of this.voices){try{node.stop();}catch{}}
    this.voices.clear();
  }
  async pause(){this.stop();if(this.context?.state==='running')await this.context.suspend();}
}
