import test from 'node:test';
import assert from 'node:assert/strict';
import { DURATION, MOVES, MOVE_DURATION, DIFFICULTIES, poseAt, scorePose, scoreAt, cameraPose, moveAt } from '../src/routine.js';

test('all routine targets score perfectly at every difficulty, across sizes and positions',()=>{
  for(let t=0;t<DURATION;t+=.13) {
    for(const difficulty of Object.keys(DIFFICULTIES)) {
      const target=poseAt(t,true,difficulty);
      const observed=Object.fromEntries(Object.entries(target).filter(([id])=>id!=='head').map(([id,p])=>[id,[p[0]*2.1+4,p[1]*2.1-3,0,.99]]));
      assert.equal(scorePose(observed,target,difficulty),100);
      assert.equal(scoreAt(observed,t,difficulty),100);
    }
  }
});

test('mirrored camera coordinates preserve target directions at the real video aspect ratio',()=>{
  const aspect=16/9,target=poseAt(7);
  const landmarks=Array.from({length:33},(_,id)=>{
    const p=target[id]||[0,0,0];
    return {x:1-(p[0]*.2+.8)/aspect,y:1-(p[1]*.2+.1),visibility:1};
  });
  assert.equal(scorePose(cameraPose(landmarks,aspect),target,'hard'),100);
});

test('missing joints do not produce invented scores; easy accepts visible upper body',()=>{
  const target=poseAt(1);
  const observed=structuredClone(target);
  for(const key of Object.keys(observed))observed[key][3]=1;
  observed[27][3]=.1;
  assert.equal(scorePose(observed,target,'easy'),100);
  assert.equal(scorePose(observed,target,'medium'),null);
  observed[15][3]=.1;
  assert.equal(scorePose(observed,target,'easy'),null);
  assert.equal(scorePose(null,target,'easy'),null);
  assert.equal(scorePose({},target,'hard'),null);
});

test('difficulty changes tolerance and timing; wrong poses lose points',()=>{
  const target=poseAt(3);
  const observed=structuredClone(target);
  const angle=25*Math.PI/180;
  // Rotate both arm chains without changing segment lengths.
  for(const [shoulder,elbow,wrist] of [[11,13,15],[12,14,16]]) {
    for(const id of [elbow,wrist]) {
      const x=target[id][0]-target[shoulder][0],y=target[id][1]-target[shoulder][1];
      observed[id]=[target[shoulder][0]+x*Math.cos(angle)-y*Math.sin(angle),target[shoulder][1]+x*Math.sin(angle)+y*Math.cos(angle),0,1];
    }
  }
  assert.ok(scorePose(observed,target,'medium')>scorePose(observed,target,'hard'));
  const early=poseAt(2.12,true,'medium');
  assert.equal(scoreAt(early,2.4,'medium'),100);
  assert.ok(scoreAt(poseAt(2.12,true,'hard'),2.4,'hard')<100);
  assert.ok(scorePose(poseAt(5),poseAt(1),'easy')<90);
});

test('routine has 16 continuous, finite moves and clamps endpoints',()=>{
  assert.equal(DURATION,32);assert.equal(MOVES.length,8);
  assert.equal(moveAt(0),0);assert.equal(moveAt(DURATION),15);
  for(const difficulty of Object.keys(DIFFICULTIES))for(let t=.25;t<32;t+=.25) {
    const before=poseAt(t-.0001,true,difficulty),after=poseAt(t+.0001,true,difficulty);
    for(const id of Object.keys(before)) {
      assert.ok(Math.hypot(...before[id].map((n,j)=>n-after[id][j]))<.01);
    }
  }
  for(const t of [-5,0,10,32,100])for(const point of Object.values(poseAt(t)))assert.ok(point.every(Number.isFinite));
});

test('footwork plants above the floor and preserves both leg lengths at every level',()=>{
  for(const difficulty of Object.keys(DIFFICULTIES))for(let t=0;t<=32;t+=.025) {
    const pose=poseAt(t,true,difficulty);
    for(const point of Object.values(pose))assert.ok(point.every(Number.isFinite));
    for(const [hip,knee,ankle] of [[23,25,27],[24,26,28]]) {
      const distance=(a,b)=>Math.hypot(...pose[a].map((n,i)=>n-pose[b][i]));
      assert.ok(Math.abs(distance(hip,knee)-.54)<1e-6,`${difficulty} thigh at ${t}`);
      assert.ok(Math.abs(distance(knee,ankle)-.52)<1e-6,`${difficulty} shin at ${t}`);
      assert.ok(pose[ankle][1]>=.085-1e-6);
    }
  }
});

test('difficulty changes actual choreography, movement rate and knee height',()=>{
  const motion={};
  for(const difficulty of Object.keys(DIFFICULTIES)) {
    let armTravel=0,footTravel=0,maxLift=0,previous=poseAt(0,true,difficulty);
    for(let t=.025;t<=32;t+=.025) {
      const pose=poseAt(t,true,difficulty);
      for(const id of [15,16])armTravel+=Math.hypot(...pose[id].map((n,i)=>n-previous[id][i]));
      for(const id of [27,28]){footTravel+=Math.hypot(...pose[id].map((n,i)=>n-previous[id][i]));maxLift=Math.max(maxLift,pose[id][1]-.085);}
      previous=pose;
    }
    motion[difficulty]={armTravel,footTravel,maxLift};
  }
  assert.ok(motion.medium.armTravel>motion.easy.armTravel*1.25);
  assert.ok(motion.hard.armTravel>motion.medium.armTravel*1.25);
  assert.ok(motion.medium.footTravel>motion.easy.footTravel*1.25);
  assert.ok(motion.hard.maxLift>motion.medium.maxLift+.1);
  assert.ok(motion.easy.maxLift<.06);
});
