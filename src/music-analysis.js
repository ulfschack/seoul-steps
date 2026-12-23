// Lightweight local onset/tempo estimation. It follows rhythm and energy, not
// lyrics or the artist's choreography. Uncertain estimates remain adjustable.
export function analyzeSamples(channels,sampleRate){
  const hop=Math.max(1,Math.round(sampleRate*.02)),size=hop*2;
  const count=Math.floor(Math.min(channels[0].length,sampleRate*480)/hop);
  const energy=new Float32Array(count),brightness=new Float32Array(count),onset=new Float32Array(count);
  let maxEnergy=0;
  for(let i=0;i<count;i++){
    let sum=0,difference=0,previous=0,n=0;
    for(let j=i*hop;j<Math.min(i*hop+size,channels[0].length);j+=4){
      let sample=0;for(const channel of channels)sample+=channel[j]/channels.length;
      sum+=sample*sample;difference+=(sample-previous)**2;previous=sample;n++;
    }
    energy[i]=Math.sqrt(sum/Math.max(1,n));brightness[i]=difference/(sum+1e-8);maxEnergy=Math.max(maxEnergy,energy[i]);
    const baseline=i<3?0:(energy[i-1]+energy[i-2]+energy[i-3])/3;
    onset[i]=Math.max(0,energy[i]-baseline);
  }
  const dt=hop/sampleRate;
  let bpm=120,best=-1,second=0;
  for(let candidate=75;candidate<=170;candidate+=.5){
    const lag=Math.round(60/candidate/dt);let sum=0,normA=0,normB=0;
    for(let i=lag;i<count;i++){sum+=onset[i]*onset[i-lag];normA+=onset[i]**2;normB+=onset[i-lag]**2;}
    const score=sum/Math.sqrt(normA*normB+1e-12)+.012*(1-Math.abs(candidate-120)/60);
    if(score>best){second=best;best=score;bpm=candidate;}else second=Math.max(second,score);
  }
  // Favor the center of the quantized peak so a 120 BPM click doesn't become
  // 119.5 simply because both estimates round to the same analysis-frame lag.
  const lag=Math.max(1,Math.round(60/bpm/dt));bpm=Math.round(60/(lag*dt));
  const period=60/bpm;let phase=0,phaseScore=-1;
  for(let offset=0;offset<period;offset+=dt){
    let score=0;
    for(let time=offset;time<count*dt;time+=period){const i=Math.round(time/dt);score+=Math.max(onset[i]||0,onset[i-1]||0,onset[i+1]||0);}
    if(score>phaseScore){phaseScore=score;phase=offset;}
  }
  return {bpm,phase,energy,brightness,dt,maxEnergy,confidence:Math.max(0,Math.min(1,best)),duration:channels[0].length/sampleRate};
}
export function phraseOrder(analysis,offset=0,bpm=120){
  const result=[];
  for(let phrase=0;phrase<24;phrase++){
    const time=offset+phrase*4*60/bpm;
    const start=Math.floor(time/(analysis?.dt||.02));let energy=0,bright=0,n=0;
    for(let i=start;i<start+Math.floor(4*60/bpm/(analysis?.dt||.02));i++)if(analysis?.energy[i]!==undefined){energy+=analysis.energy[i];bright+=analysis.brightness[i];n++;}
    const strength=n?energy/n/(analysis.maxEnergy||1):.5;
    const choices=strength>.65?[0,4,7,6]:strength<.3?[5,2,3,1]:[0,1,2,3,6,7];
    let index=(phrase+Math.round(bright/Math.max(1,n)*17))%choices.length;
    if(choices[index]===result.at(-1))index=(index+1)%choices.length;
    result.push(choices[index]);
  }
  return result;
}
