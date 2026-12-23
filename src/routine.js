export const BPM = 120;
export const BEAT = 60 / BPM;
export const MOVE_DURATION = BEAT * 4;
export const DURATION = MOVE_DURATION * 16;
export const LENGTHS = [
  {seconds:8,label:'Quick',detail:'4 combinations · a quick try'},
  {seconds:16,label:'Short',detail:'8 combinations · one full round'},
  {seconds:32,label:'Full',detail:'16 combinations · two full rounds'},
];
const rad = n => n * Math.PI / 180;

// Original, front-facing choreography. Each phrase has a main arm accent and
// an answering gesture; feet follow authored step-touch, V-step and knee patterns.
export const MOVES = [
  { name: 'Shine & step', icon: '↑', arms: [-150,-160,150,160], answer: [-65,-130,65,130], hard: [-125,-45,60,155] },
  { name: 'Open & close', icon: '✦', arms: [-90,-90,90,90], answer: [-50,65,50,-65], hard: [-85,70,85,-70] },
  { name: 'Left groove', icon: '↖', arms: [-140,-160,40,100], answer: [-50,-110,90,30], hard: [35,110,110,165] },
  { name: 'Right groove', icon: '↗', arms: [-40,-100,140,160], answer: [-90,-30,50,110], hard: [-110,-165,-35,-110] },
  { name: 'Knee pop', icon: '♧', arms: [-90,-170,90,170], answer: [-45,-15,45,15], hard: [-45,70,95,165] },
  { name: 'Low bounce', icon: '↙', arms: [-45,-55,45,55], answer: [-80,20,80,-20], hard: [-75,75,75,-75] },
  { name: 'Disco switch', icon: '⤢', arms: [-155,-160,15,20], answer: [-15,-20,155,160], hard: [-90,-165,45,-60] },
  { name: 'Finale groove', icon: '★', arms: [-130,-140,130,140], answer: [-85,-170,85,170], hard: [-45,60,45,-60] },
];

export const DIFFICULTIES = {
  easy: { label: 'Easy', detail: 'Slow arm sweeps · gentle step-touch · arms scored', window: .45, tolerance: 75, legs: false, pass: 55, cadence: '2 slow moves' },
  medium: { label: 'Medium', detail: 'On-beat combos · V-steps + knee pops · full body', window: .28, tolerance: 55, legs: true, pass: 65, cadence: '4 beat accents' },
  hard: { label: 'Hard', detail: 'Half-beat combos · cross-steps + high knees · tighter timing', window: .12, tolerance: 38, legs: true, pass: 75, cadence: '8 quick accents' },
};

const FOOT_CUES = {
  easy: ['Step-touch gently as your arms rise','Open your arms; keep the steps small','Lean left and reach','Lean right and reach','Bend your elbows and rock side to side','Soft knees; sweep your hands low','Switch which hand points up','Step-touch into your big finish'],
  medium: ['Step left, touch; step right, touch','Step out and forward, then back: a V-step','Travel left, touch in, then step out','Travel right, touch in, then step out','Lift one knee, set it down, then switch','Stay wide and bounce through your knees','Tap a foot forward and switch your reach','Open, close, then hit your star'],
  hard: ['Quick step-touches; hit the half-beat arms','V-step with extra arm hits between beats','Cross in front, open out, switch your arms','Cross the other way and open out','High knee, down, switch; add the quick arm hits','Low groove with sharp half-beat accents','Knee lift, cross-tap, and switch the disco point','Quick in-out feet, then hit your finish'],
};
export const moveHint = (index, difficulty = 'easy') => FOOT_CUES[difficulty][index % 8];
export function routineTimeAt(time,arrangement=null){
  return arrangement?Math.max(0,time-arrangement.delay)*arrangement.bpm/BPM:time;
}
export function moveAt(time,arrangement=null) {
  const max=arrangement?Math.ceil(routineTimeAt(arrangement.duration,arrangement)/MOVE_DURATION)-1:15;
  return Math.min(Math.max(0,max), Math.floor(Math.max(0,routineTimeAt(time,arrangement)) / MOVE_DURATION));
}
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => t*t*t*(t*(t*6-15)+10);
const blend = (a,b,t) => a.map((n,i)=>lerp(n,b[i],t));
const relaxed = [-30,-12,30,12];
const ready = [-60,-105,60,105];
const feet = (lx,rx,ly=0,ry=0,lz=0,rz=0) => [[lx,.085+ly,lz],[rx,.085+ry,rz]];

function footFrame(phrase, beat, difficulty) {
  const n = beat % 4;
  if(difficulty === 'easy') {
    return [feet(-.34,.34), feet(-.34,-.03), feet(-.34,.34), feet(.03,.34)][n];
  }
  const high = difficulty === 'hard';
  switch(phrase % 8) {
    case 1: // V-step: out/out/back/back, one foot at a time.
      return [feet(-.23,.23),feet(-.45,.23,0,0,.26,0),feet(-.45,.45,0,0,.26,.26),feet(-.23,.45,0,0,0,.26)][n];
    case 2:
      return high
        ? [feet(-.5,.3),feet(-.5,-.05),feet(.14,-.05,0,0,.24,0),feet(-.5,.38)][n]
        : [feet(-.5,.3),feet(-.5,-.12),feet(-.5,.4),feet(.08,.4)][n];
    case 3:
      return high
        ? [feet(-.3,.5),feet(.05,.5),feet(.05,-.14,0,0,0,.24),feet(-.38,.5)][n]
        : [feet(-.3,.5),feet(.12,.5),feet(-.4,.5),feet(-.4,-.08)][n];
    case 4:
      return [feet(-.26,.26),feet(-.2,.26,high?.34:.17,0,.16,0),feet(-.26,.26),feet(-.26,.2,0,high?.34:.17,0,.16)][n];
    case 5:
      return [feet(-.42,.42),feet(-.42,.42,.035,0),feet(-.42,.42),feet(-.42,.42,0,.035)][n];
    case 6:
      return [feet(-.25,.25),feet(high?.1:-.3,.25,high?.24:0,0,.3,0),feet(-.25,.25),feet(-.25,high?-.1:.3,0,high?.24:0,0,.3)][n];
    case 7:
      return [feet(-.45,.45),feet(-.14,.14),feet(-.45,.45),feet(high?-.16:-.38,high?.16:.38)][n];
    default:
      return [feet(-.5,.5),feet(-.5,-.1),feet(-.5,.5),feet(.1,.5)][n];
  }
}

// A single timeline is shared by animation and scoring. Easy has one gesture
// every two beats, Medium every beat, and Hard adds authored half-beat accents.
function makeTimeline(difficulty,order=null,totalBeats=64) {
  const stride = difficulty === 'easy' ? 2 : difficulty === 'hard' ? .5 : 1;
  const frames = [];
  for(let beat=0;beat<=totalBeats;beat+=stride) {
    const bounded = Math.min(beat,totalBeats-.001);
    const section = Math.floor(bounded/4),phrase=order?.[section%order.length]??section%8,local = bounded%4;
    const m = MOVES[phrase%8];
    let arms, foot;
    if(difficulty === 'easy') {
      arms = local<2 ? relaxed : m.arms;
      foot = footFrame(phrase,Math.floor(beat/2),'easy');
    } else {
      const armKeys = difficulty === 'hard'
        ? [ready,m.hard,m.arms,m.answer,m.hard,m.arms,m.answer,m.arms]
        : [ready,m.arms,m.answer,m.arms];
      arms = armKeys[Math.floor(local/stride)];
      const whole = Math.floor(local);
      foot = footFrame(phrase,whole,difficulty);
      if(local%1 > .1) {
        const nextPhrase=order?.[(section+1)%order.length]??(section+1)%8;
        const next = whole===3 ? footFrame(nextPhrase,0,difficulty) : footFrame(phrase,whole+1,difficulty);
        foot = foot.map((p,i)=>{
          const passing = blend(p,next[i],.5);
          if(Math.hypot(p[0]-next[i][0],p[2]-next[i][2])>.06)passing[1]+=.09;
          return passing;
        });
      }
    }
    // End on the final star, with both feet grounded.
    if(beat===totalBeats){arms=MOVES[7].arms;foot=feet(-.42,.42);}
    frames.push({time:beat*BEAT,arms,feet:foot});
  }
  return {frames,stride:stride*BEAT};
}
const TIMELINES = Object.fromEntries(Object.keys(DIFFICULTIES).map(level=>[level,makeTimeline(level)]));
export function createArrangement({bpm=120,order=Array.from({length:24},(_,i)=>i%8),duration=32,delay=0}={}){
  bpm=clamp(bpm,60,180);
  const totalBeats=Math.max(4,Math.ceil(duration*bpm/60/4)*4+4);
  return {bpm,order,duration,delay,timelines:Object.fromEntries(Object.keys(DIFFICULTIES).map(level=>[level,makeTimeline(level,order,totalBeats)]))};
}
const cubic = (a,b,c,d,t) => .5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);

function extend(origin, angle, length) {
  return [origin[0]+Math.sin(rad(angle))*length,origin[1]-Math.cos(rad(angle))*length,origin[2]];
}

// Two-bone leg IK keeps thighs/shins the same length as the feet step, plant,
// cross or lift. Bend toward the camera so the knee reads as a real joint.
function knee(hip,ankle,side) {
  const delta=ankle.map((v,i)=>v-hip[i]);
  const length=Math.hypot(...delta);
  const dir=delta.map(v=>v/length);
  const preferred=[side*.2,0,1];
  const dot=preferred.reduce((s,v,i)=>s+v*dir[i],0);
  const perpendicular=preferred.map((v,i)=>v-dot*dir[i]);
  const scale=Math.hypot(...perpendicular);
  const along=(.54**2-.52**2+length**2)/(2*length);
  const bend=Math.sqrt(Math.max(0,.54**2-along**2));
  return hip.map((v,i)=>v+dir[i]*along+perpendicular[i]/scale*bend);
}

export function poseAt(time, animate = true, difficulty = 'easy', arrangement = null) {
  const {frames,stride} = (arrangement?.timelines||TIMELINES)[difficulty];
  const t = clamp(routineTimeAt(time,arrangement),0,frames.at(-1).time);
  const index=Math.min(frames.length-2,Math.floor(t/stride));
  const u=clamp((t-frames[index].time)/stride,0,1);
  const before=frames[Math.max(0,index-1)], a=frames[index], b=frames[index+1], after=frames[Math.min(frames.length-1,index+2)];
  const arms=a.arms.map((n,i)=>cubic(before.arms[i],n,b.arms[i],after.arms[i],u));
  const foot=a.feet.map((p,i)=>{
    const position=blend(p,b.feet[i],smooth(u));
    const travel=Math.hypot(p[0]-b.feet[i][0],p[2]-b.feet[i][2]);
    // Lift only a foot that is travelling. Flat-footed holds remain planted.
    if(travel>.04)position[1]+=Math.sin(Math.PI*u)**2*(difficulty==='easy'?.045:.085);
    return position;
  });
  const beat=t/BEAT, effort=difficulty==='easy'?.45:difficulty==='hard'?1.15:.8;
  const section=Math.floor(t/MOVE_DURATION);
  const phrase=arrangement?.order[section%arrangement.order.length]??section%8;
  const groove=animate ? Math.sin(beat*Math.PI)**2 : 0;
  const low=phrase===5 ? .10*effort : 0;
  const hipX=(foot[0][0]+foot[1][0])*.4;
  const hipZ=(foot[0][2]+foot[1][2])*.25;
  const lowPhase=(t%MOVE_DURATION)/MOVE_DURATION;
  let hipY=1.09-low*Math.sin(Math.PI*lowPhase)**2-.055*effort*groove;
  // Lower the pelvis when a wide step needs more reach; never stretch a leg.
  for(let i=0;i<2;i++) {
    const dx=foot[i][0]-(hipX+(i===0?-.18:.18)),dz=foot[i][2]-hipZ;
    hipY=Math.min(hipY,foot[i][1]+Math.sqrt(Math.max(.01,1.055**2-dx**2-dz**2)));
  }
  const lean=animate ? effort*(.08*Math.sin(beat*Math.PI/2)+hipX*.15) : 0;
  const chestX=hipX+Math.sin(lean)*.8,chestY=hipY+Math.cos(lean)*.8;
  const twist=animate ? .04*effort*Math.sin(beat*Math.PI/2) : 0;
  const p={};
  p[23]=[hipX-.18,hipY,hipZ];p[24]=[hipX+.18,hipY,hipZ];
  p[11]=[chestX-.32*Math.cos(lean),chestY+.32*Math.sin(lean),hipZ+twist];
  p[12]=[chestX+.32*Math.cos(lean),chestY-.32*Math.sin(lean),hipZ-twist];
  p[13]=extend(p[11],arms[0],.43);p[15]=extend(p[13],arms[1],.4);
  p[14]=extend(p[12],arms[2],.43);p[16]=extend(p[14],arms[3],.4);
  p[27]=foot[0];p[28]=foot[1];
  p[25]=knee(p[23],p[27],-1);p[26]=knee(p[24],p[28],1);
  p.head=[chestX+Math.sin(lean)*.12,chestY+.28,hipZ];
  return p;
}

export const ARM_BONES = [[11, 13], [13, 15], [12, 14], [14, 16]];
export const LEG_BONES = [[23, 25], [25, 27], [24, 26], [26, 28]];
export const BONES = [...ARM_BONES, [11, 12], [11, 23], [12, 24], [23, 24], ...LEG_BONES];

// Compare segment directions, independent of body size and position. The webcam
// is mirrored to match the stage, and image Y is inverted into stage space.
export function cameraPose(landmarks, aspect = 4 / 3) {
  if (!landmarks) return null;
  return Object.fromEntries(landmarks.map((p, i) => [i, [(1 - p.x) * aspect, 1 - p.y, 0, p.visibility ?? 1]]));
}

export function scorePose(observed, target, difficulty = 'easy') {
  const config = DIFFICULTIES[difficulty];
  const bones = config.legs ? [...ARM_BONES, ...LEG_BONES] : ARM_BONES;
  if (!observed || bones.some(([a, b]) => !observed[a] || !observed[b] || observed[a][3] < .55 || observed[b][3] < .55)) return null;
  let total = 0;
  for (const [a, b] of bones) {
    const ox = observed[b][0] - observed[a][0], oy = observed[b][1] - observed[a][1];
    const tx = target[b][0] - target[a][0], ty = target[b][1] - target[a][1];
    const length = Math.hypot(ox, oy) * Math.hypot(tx, ty);
    if (length < 1e-8) return null;
    const degrees = Math.acos(Math.max(-1, Math.min(1, (ox * tx + oy * ty) / length))) * 180 / Math.PI;
    total += Math.max(0, 1 - degrees / config.tolerance);
  }
  return Math.round(total / bones.length * 100);
}

export function scoreAt(observed, time, difficulty, duration = DURATION, arrangement = null) {
  const window = DIFFICULTIES[difficulty].window;
  const scores = [-window, -window / 2, 0, window / 2, window].map(offset => scorePose(observed, poseAt(clamp(time + offset,0,duration), true, difficulty,arrangement), difficulty));
  return scores[0] === null ? null : Math.max(...scores);
}
