import {ARM_BONES,LEG_BONES,DIFFICULTIES} from './routine.js';

function visibleBones(pose,difficulty){
  if(!pose)return [];
  return [...ARM_BONES,...(DIFFICULTIES[difficulty].legs?LEG_BONES:[])].filter(([a,b])=>pose[a]?.[3]>=.6&&pose[b]?.[3]>=.6&&Math.hypot(pose[b][0]-pose[a][0],pose[b][1]-pose[a][1])>.015);
}
export function referenceUsable(pose,difficulty){
  const bones=visibleBones(pose,difficulty),minimum=difficulty==='easy'?2:difficulty==='hard'?6:4;
  return bones.length>=minimum&&(!DIFFICULTIES[difficulty].legs||(bones.some(([a])=>a<23)&&bones.some(([a])=>a>=23)));
}
export function scoreReferencePose(observed,target,difficulty){
  if(!observed||!referenceUsable(target,difficulty))return null;
  const bones=visibleBones(target,difficulty);let sum=0,tracked=0;
  for(const [a,b] of bones){
    if(!observed[a]||!observed[b]||(observed[a][3]??1)<.55||(observed[b][3]??1)<.55)continue;
    const ox=observed[b][0]-observed[a][0],oy=observed[b][1]-observed[a][1],tx=target[b][0]-target[a][0],ty=target[b][1]-target[a][1];
    const length=Math.hypot(ox,oy)*Math.hypot(tx,ty);if(length<1e-8)continue;
    tracked++;const angle=Math.acos(Math.max(-1,Math.min(1,(ox*tx+oy*ty)/length)))*180/Math.PI;
    sum+=Math.max(0,1-angle/DIFFICULTIES[difficulty].tolerance);
  }
  // Unclear source limbs are skipped; lost camera limbs count as zero. Don't
  // show a score when fewer than half of the source's clear limbs are tracked.
  return tracked>=Math.ceil(bones.length/2)?Math.round(sum/bones.length*100):null;
}
export function bestReferenceScore(observed,frames,time,difficulty){
  const allowance=DIFFICULTIES[difficulty].window;
  const scores=frames.filter(frame=>Math.abs(frame.time-time)<=allowance+.051&&frame.pose).map(frame=>scoreReferencePose(observed,frame.pose,difficulty)).filter(score=>score!==null);
  return scores.length?Math.max(...scores):null;
}
