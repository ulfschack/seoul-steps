import test from 'node:test';
import assert from 'node:assert/strict';
import {analyzeSamples,phraseOrder} from '../src/music-analysis.js';
import {createArrangement,poseAt,scoreAt,LENGTHS} from '../src/routine.js';
import {normalizeAvatar,DEFAULT_AVATAR} from '../src/avatar.js';
import {referenceUsable,scoreReferencePose} from '../src/reference-scoring.js';

test('tempo scan finds an even pulse and handles silence without NaNs',()=>{
  const rate=8000,data=new Float32Array(rate*16);
  for(let beat=0;beat<32;beat++)for(let i=0;i<320;i++)data[beat*4000+i]=Math.sin(i*.22)*Math.exp(-i/55);
  const result=analyzeSamples([data],rate);
  assert.ok(Math.abs(result.bpm-120)<3,`Estimated ${result.bpm}`);
  const quiet=analyzeSamples([new Float32Array(rate)],rate);
  assert.ok(Number.isFinite(quiet.bpm));assert.equal(quiet.confidence<.1,true);
  assert.equal(phraseOrder(result).length,24);
});

test('generated routines remain smooth and match the scoring target at different tempos and lengths',()=>{
  for(const bpm of [75,120,165])for(const {seconds} of LENGTHS){
    const arrangement=createArrangement({bpm,order:[4,6,2,7,5,0,3,1],duration:seconds,delay:.13});
    for(const level of ['easy','medium','hard'])for(let t=0;t<seconds;t+=.11){
      const pose=poseAt(t,true,level,arrangement),next=poseAt(t+.0001,true,level,arrangement);
      assert.equal(scoreAt(pose,t,level,seconds,arrangement),100);
      for(const [id,point] of Object.entries(pose)){
        assert.ok(point.every(Number.isFinite));
        assert.ok(Math.hypot(...point.map((n,i)=>n-next[id][i]))<.01);
      }
    }
  }
});

test('avatar preferences accept supported choices and ignore malformed saved data',()=>{
  assert.equal(normalizeAvatar({top:'#aa0011',hairstyle:'bun',accessory:'crown'}).top,'#aa0011');
  assert.deepEqual(normalizeAvatar({top:'<script>',accessory:'other'}),DEFAULT_AVATAR);
});

test('video reference skips occluded source limbs without inventing camera tracking',()=>{
  const pose=poseAt(1,true,'medium');for(const point of Object.values(pose))point[3]=1;
  const source=structuredClone(pose);source[15][3]=.1;
  assert.equal(referenceUsable(source,'easy'),true);
  assert.equal(scoreReferencePose(pose,source,'easy'),100);
  assert.equal(scoreReferencePose(null,source,'easy'),null);
  const hidden=structuredClone(pose);hidden[13][3]=hidden[14][3]=.1;
  assert.equal(referenceUsable(hidden,'easy'),false);
  assert.equal(scoreReferencePose(hidden,pose,'easy'),null);
});
