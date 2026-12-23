import './privacy.js';
import './style.css';
import { createStage } from './stage.js';
import { DanceCamera } from './camera.js';
import { MusicPlayer } from './music.js';
import {phraseOrder} from './music-analysis.js';
import { mountSongStudio } from './song-studio.js';
import { mountCrew } from './crew.js';
import { BPM, BEAT, MOVES, MOVE_DURATION, DURATION, LENGTHS, DIFFICULTIES, poseAt, moveAt, moveHint, scoreAt, scorePose, createArrangement, routineTimeAt } from './routine.js';

const icons = {
  play:'<path d="m9 5 11 7-11 7z"/>',
  camera:'<rect x="3" y="6" width="13" height="12" rx="3"/><path d="m16 10 5-3v10l-5-3"/>',
  sound:'<path d="m11 5-6 4H2v6h3l6 4zM15 8c3 2 3 6 0 8m3-11c5 4 5 10 0 14"/>',
  mute:'<path d="m11 5-6 4H2v6h3l6 4zM17 9l5 6m0-6-5 6"/>',
  pause:'<path d="M8 5v14M16 5v14"/>',
  arrow:'<path d="M5 12h14m-5-5 5 5-5 5"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
};
const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;

document.querySelector('#app').innerHTML = `
  <header class="topbar">
    <a class="brand" href="${import.meta.env.BASE_URL}" aria-label="Seoul Steps home"><span class="brand-symbol">✳</span> seoul<span class="brand-light">steps</span><span class="brand-dot">®</span></a>
    <span class="top-note">YOUR LIVING ROOM. CENTER STAGE.</span>
    <button id="sound" class="icon-button" aria-label="Mute music" title="Mute music">${icon('sound')}</button>
  </header>
  <main>
    <section class="intro"><div><div class="eyebrow"><span></span> A LITTLE K-POP. A LOT OF YOU.</div><h1>Find your <em>main character</em> energy.</h1><p>Follow the moves. Feel the beat. Make the stage yours.</p></div><div class="session-pill"><span>✦</span> LIVING ROOM SESSIONS <b>VOL. 01</b></div></section>
    <section id="song-studio" aria-label="K-pop song library"></section>
    <section id="crew-panel" aria-label="Players and avatar customization"></section>
    <section id="session-options" class="session-options" aria-label="Music and dance length"><div class="session-options-heading"><span class="eyebrow">MUSIC & LENGTH</span><p>Use our original track, or build a routine for your audio.</p></div></section>
    <div class="original-heading"><span class="eyebrow">THE SCORED 3D GAME</span><p>Seoul Glow · our original routine · camera scoring</p></div>
    <div class="game-layout">
      <section class="stage-card" aria-label="Dance stage">
        <div class="stage-top"><span class="live-tag"><i></i><span id="stage-mode">READY TO DANCE</span></span><span class="stage-number" id="stage-session">01 / SEOUL GLOW</span></div>
        <div id="stage"></div>
        <div class="stage-watermark" aria-hidden="true">GLOW<br>MODE.</div>
        <div class="stage-subtitle" aria-hidden="true">GO ON, TAKE UP SPACE.</div>
        <div id="countdown" class="countdown" hidden><span>GET READY</span><strong>4</strong></div>
        <div id="paused-overlay" class="pause-overlay" hidden><span>TAKE A BREATHER</span><strong>Stage on pause.</strong><p>Come back when you’re ready.</p></div>
        <div class="move-callout"><div class="move-symbol" id="move-symbol">↑</div><div><span id="move-kicker">FOLLOW YOUR DANCER</span><h2 id="move-name">Shine up</h2><p id="move-hint">Reach both hands to the sky</p></div><span class="move-count" id="move-count">01 <small>/ 16</small></span></div>
        <div class="stage-footer"><span id="clock">0:00 <b>/ 0:32</b></span><div class="progress-track"><div id="progress"></div></div><span class="tempo">${BPM} BPM</span></div>
      </section>
      <aside class="side-panel">
        <section class="camera-card"><div class="card-heading"><h2>Your spotlight</h2><span id="camera-badge" class="small-badge">CAMERA OFF</span></div>
          <div class="camera-view"><video id="webcam" autoplay playsinline muted></video><canvas id="skeleton"></canvas><div class="camera-corners" aria-hidden="true"></div><div id="camera-placeholder"><div class="camera-glyph">${icon('camera')}</div><h3>Step into the frame</h3><p>One dancer. Whole body.<br>A little room to shine.</p></div><div id="tracking-label" hidden>Finding your pose…</div></div>
          <button id="camera-toggle" class="camera-button">${icon('camera')} Enable camera</button>
          <p id="camera-status" class="camera-status" role="status">Camera stays on your Mac. Nothing is recorded.</p>
        </section>
        <section class="difficulty-card"><div class="card-heading"><h2>Choose your energy</h2><span class="small-label">DIFFICULTY</span></div><div class="difficulty-options">
          ${Object.entries(DIFFICULTIES).map(([key,v],i) => `<label><input type="radio" name="difficulty" value="${key}" ${i===0?'checked':''}><span><i>${['✧','✦','✺'][i]}</i>${v.label}</span></label>`).join('')}
          </div><p id="difficulty-detail">${DIFFICULTIES.easy.detail}</p>
          <fieldset class="length-picker"><legend>Dance length</legend><div class="length-options">${LENGTHS.map(length=>`<label><input type="radio" name="duration" value="${length.seconds}" ${length.seconds===DURATION?'checked':''}><span>${length.label}<b>${length.seconds} sec</b></span></label>`).join('')}</div><p id="length-detail">${LENGTHS[2].detail}</p></fieldset>
          <div class="music-picker"><label for="music-file">Your music <span>MP3 · M4A · WAV</span></label><input id="music-file" type="file" accept="audio/*" aria-label="Your music file"><div id="music-file-options" hidden><label>Start at (seconds)<input id="music-offset" type="number" min="0" step="0.1" value="0"></label><label>Tempo (BPM)<input id="music-bpm" type="number" min="60" max="180" step="1" value="120"></label><button id="music-original" class="crew-button">Use original beat</button></div><p id="music-status" role="status">Original dance beat · drums, bass & chords</p></div></section>
        <section class="score-card" aria-label="Live dance score"><div><span class="small-label">YOUR MATCH</span><strong id="live-score">—<small>%</small></strong></div><div class="score-side"><span id="feedback">Your moment awaits</span><span id="combo">✦ 0 beat streak</span></div></section>
        <div class="start-actions"><button id="start" class="primary-button" disabled>Start dancing ${icon('arrow')}</button><button id="practice" class="practice-button">${icon('play')} Try practice · no camera needed</button><div id="playback-controls" hidden><button id="pause" class="primary-button">${icon('pause')} Pause</button><button id="stop" class="stop-button">${icon('close')} End dance</button></div></div>
      </aside>
    </div>
    <section class="routine-section"><div class="routine-heading"><div><span class="eyebrow">THE ROUTINE</span><h2>Seoul Glow <span>✦</span></h2></div><p id="routine-description">Easy · slow sweeps & step-touch</p><span class="routine-duration"><b id="routine-length">32 SEC</b> <span>·</span> <span id="routine-music">ORIGINAL BEAT</span></span></div><div class="move-list">${MOVES.map((m,i)=>`<div class="move-tile" data-step="${i}"><span class="tile-number">0${i+1}</span><div class="pose-preview">${poseSVG(i)}</div><span class="tile-name">${m.name}</span><span class="tile-beats">${DIFFICULTIES.easy.cadence}</span></div>`).join('')}</div></section>
    <footer class="page-footer"><span>MADE FOR BIG MOVES & LITTLE LIVING ROOMS.</span><span>Mirror the dancer <b>·</b> One player at a time <b>·</b> Just have fun ✳</span></footer>
  </main>
  <dialog id="results"><form method="dialog"><button class="result-close icon-button" aria-label="Close results">${icon('close')}</button></form><div class="result-star">✦</div><span class="eyebrow" id="result-eyebrow">YOU TOOK THE STAGE</span><h2 id="result-title">That was your moment.</h2><p id="result-description"></p><strong id="result-score"></strong><div class="result-stats"><div><b id="result-streak">0</b><span>BEST BEAT STREAK</span></div><div><b id="result-tracked">—</b><span>CAMERA COVERAGE</span></div></div><p id="result-best"></p><button id="again" class="primary-button">One more dance ${icon('arrow')}</button><button id="done" class="practice-button">Back to the studio</button></dialog>
`;

// Keep session setup above the stage, so the dancer, camera and game controls
// can remain together while a round is playing.
document.getElementById('session-options').append(document.querySelector('.length-picker'),document.querySelector('.music-picker'));

function poseSVG(index, difficulty='easy',arrangement=null) {
  const time=arrangement?arrangement.delay+(index*4+2)*60/arrangement.bpm:index*MOVE_DURATION+1;
  const p = poseAt(time,false,difficulty,arrangement);
  const xy = id => `${50+p[id][0]*23},${75-p[id][1]*23}`;
  const paths = [[11,13,15],[12,14,16],[11,12,24,23,11],[23,25,27],[24,26,28]];
  return `<svg viewBox="0 0 100 85" fill="none" aria-hidden="true"><circle cx="50" cy="${75-p.head[1]*23}" r="5" fill="currentColor"/><g stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">${paths.map(ids=>`<polyline points="${ids.map(xy).join(' ')}"/>`).join('')}</g></svg>`;
}

const $ = id => document.getElementById(id);
const audio = new MusicPlayer();
let crew;
let stage;
try { stage = createStage($('stage')); }
catch { $('stage').innerHTML='<div class="stage-error">The 3D stage needs WebGL.<br>Try a current Chrome or Safari browser with hardware acceleration enabled.</div>'; }
const state = {mode:'idle',practice:false,difficulty:'easy',duration:DURATION,arrangement:null,musicBusy:false,musicKey:'',elapsed:0,origin:0,observed:null,lastPoseAt:0,ready:false,cameraBusy:false,total:0,samples:0,tracked:0,streak:0,bestStreak:0,beatScores:[],lastSample:-1,lastBeat:-1,lastCount:0,live:null};

const camera = new DanceCamera($('webcam'),$('skeleton'), (pose) => {
  state.observed=pose;state.lastPoseAt=performance.now();
  updateReadiness();
}, message => {
  $('camera-status').textContent=message;
  refreshCamera();
  if(state.mode==='running'&&!state.practice) pause();
});

function updateReadiness() {
  state.ready = camera.active && performance.now()-state.lastPoseAt < 700 && scorePose(state.observed,poseAt(0,true,state.difficulty,state.arrangement),state.difficulty)!==null;
  if(camera.active) {
    $('tracking-label').textContent=state.ready?'✓ Ready to dance':state.difficulty==='easy'?'Keep shoulders, elbows and wrists in view':'Step back: show arms, hips, knees and ankles';
    $('tracking-label').classList.toggle('ready',state.ready);
    $('camera-badge').textContent=state.ready?'YOU’RE IN':'FINDING YOU';
  }
  // Pose confidence can dip while someone moves. Use it for scoring and hints,
  // rather than making the button impossible to click between detections.
  $('start').disabled=!camera.active || state.cameraBusy || state.musicBusy || !stage;
}

function refreshCamera() {
  $('camera-placeholder').hidden=camera.active;
  $('tracking-label').hidden=!camera.active;
  $('camera-toggle').innerHTML=icon('camera')+(camera.active?' Turn camera off':' Enable camera');
  $('camera-toggle').disabled=state.cameraBusy;
  $('camera-badge').textContent=camera.active?'FINDING YOU':'CAMERA OFF';
  $('camera-badge').classList.toggle('active',camera.active);
  updateReadiness();
}

$('camera-toggle').addEventListener('click',async()=>{
  if(camera.active) {
    if(state.mode==='running'&&!state.practice) pause();
    else if(['countdown','preparing'].includes(state.mode)&&!state.practice) stop();
    camera.stop();refreshCamera();$('camera-status').textContent='Camera is off. Nothing was recorded.';return;
  }
  state.cameraBusy=true;$('camera-toggle').disabled=true;$('camera-toggle').textContent='Getting ready…';
  try {
    await camera.start(message=>$('camera-status').textContent=message);
    $('camera-status').textContent='Mirror the dancer. Keep your body in the frame.';
  } catch(error) {
    const messages={NotAllowedError:'Camera permission was denied. Allow camera access in the browser’s address bar, then try again.',NotFoundError:'No camera found. Connect a webcam and try again.',NotReadableError:'Camera is busy. Close other apps using it and try again.'};
    $('camera-status').textContent=messages[error.name]||`Couldn’t start body tracking. ${error.message}`;
  } finally {state.cameraBusy=false;refreshCamera();}
});

function chooseDifficulty(value,resetMatch=true){
  if(state.mode!=='idle')stop();
  if(resetMatch)crew?.cancel();
  state.difficulty=value;
  document.querySelector(`input[name=difficulty][value="${value}"]`).checked=true;
  $('difficulty-detail').textContent=DIFFICULTIES[value].detail;updateReadiness();
  const descriptions={easy:'Easy · slow sweeps & step-touch',medium:'Medium · V-steps, grooves & knee pops',hard:'Hard · quick accents, cross-steps & high knees'};
  $('routine-description').textContent=descriptions[value];
  renderRoutineTiles();
  lastMove=-1;
}
document.querySelectorAll('input[name=difficulty]').forEach(input=>input.addEventListener('change',()=>chooseDifficulty(input.value)));
$('sound').addEventListener('click',()=>{
  audio.setMuted(!audio.muted);$('sound').innerHTML=icon(audio.muted?'mute':'sound');
  $('sound').setAttribute('aria-label',audio.muted?'Unmute music':'Mute music');$('sound').title=audio.muted?'Unmute music':'Mute music';
});
function chooseDuration(value,resetMatch=true){
  if(state.mode!=='idle')stop();
  if(resetMatch)crew?.cancel();
  state.duration=Number(value);
  document.querySelector(`input[name=duration][value="${state.duration}"]`).checked=true;
  $('length-detail').textContent=LENGTHS.find(length=>length.seconds===state.duration).detail;
  $('routine-length').textContent=`${state.duration} SEC`;
  updateMusicRoutine();
  lastMove=-1;
}
document.querySelectorAll('input[name=duration]').forEach(input=>input.addEventListener('change',()=>chooseDuration(input.value)));
audio.onError=message=>{$('music-status').textContent=message;if(state.mode==='running')pause();};
function fitMusicLength(){
  const allowed=LENGTHS.filter(length=>length.seconds<=audio.available+.01);
  document.querySelectorAll('input[name=duration]').forEach(input=>input.disabled=Number(input.value)>audio.available+.01);
  if(state.duration>audio.available+.01&&allowed.length)chooseDuration(allowed.at(-1).seconds);
}
function renderRoutineTiles(){
  const count=state.arrangement?Math.ceil(routineTimeAt(state.duration,state.arrangement)/MOVE_DURATION):Math.min(8,state.duration/MOVE_DURATION);
  document.querySelector('.move-list').innerHTML=Array.from({length:count},(_,i)=>{
    const m=MOVES[state.arrangement?.order[i%state.arrangement.order.length]??i%8];
    return `<div class="move-tile" data-step="${i}"><span class="tile-number">${String(i+1).padStart(2,'0')}</span><div class="pose-preview">${poseSVG(i,state.difficulty,state.arrangement)}</div><span class="tile-name">${m.name}</span><span class="tile-beats">${DIFFICULTIES[state.difficulty].cadence}</span></div>`;
  }).join('');
  document.querySelector('.move-list').style.setProperty('--move-columns',Math.min(8,count));lastMove=-1;
}
function updateMusicRoutine(){
  if(audio.fileAudio){
    const bpm=Math.max(60,Math.min(180,Number($('music-bpm').value)||120));$('music-bpm').value=bpm;
    const period=60/bpm,phase=audio.analysis?.phase||0;
    const delay=((phase-audio.fileOffset)%period+period)%period;
    state.arrangement=createArrangement({bpm,order:phraseOrder(audio.analysis,audio.fileOffset,bpm),duration:state.duration,delay});
    document.querySelector('.tempo').textContent=`${bpm} BPM`;$('routine-music').textContent='YOUR MUSIC';
  }else{state.arrangement=null;document.querySelector('.tempo').textContent=`${BPM} BPM`;$('routine-music').textContent='ORIGINAL BEAT';}
  renderRoutineTiles();
}
$('music-file').addEventListener('change',async()=>{
  const file=$('music-file').files[0];if(!file)return;
  stop();crew?.cancel();state.musicBusy=true;$('music-file').disabled=true;refreshControls();updateReadiness();
  try{
    const duration=await audio.useFile(file);state.musicKey=`${file.name}-${file.size}`;$('music-file-options').hidden=false;$('music-offset').value=0;$('music-offset').max=duration-8;
    audio.fileAudio.controls=true;
    let host=$('local-music-player');
    if(!host){host=document.createElement('div');host.id='local-music-player';document.querySelector('.music-picker').append(host);}
    host.replaceChildren(audio.fileAudio);
    const help=document.createElement('p');help.textContent='Play here to sing along, or start the 3D dance below.';host.append(help);
    $('music-status').textContent='Scanning the beat and energy on your Mac…';
    let notice='';
    try{const analysis=await audio.scan(file);$('music-bpm').value=analysis.bpm;notice=analysis.confidence<.2?'Beat estimate is uncertain; adjust BPM if needed.':`Estimated ${analysis.bpm} BPM; adjust if needed.`;}
    catch{notice='Could not estimate the beat. Set the BPM manually.';$('music-bpm').value=120;}
    fitMusicLength();updateMusicRoutine();
    $('music-status').textContent=`${file.name} · ${notice} Original moves generated for your music; not the artist’s choreography.`;
  }catch(error){$('music-status').textContent=error.message;}finally{state.musicBusy=false;$('music-file').disabled=false;refreshControls();updateReadiness();}
});
$('music-offset').addEventListener('change',()=>{stop();crew?.cancel();audio.setOffset($('music-offset').value);$('music-offset').value=audio.fileOffset;fitMusicLength();updateMusicRoutine();});
$('music-bpm').addEventListener('change',()=>{stop();crew?.cancel();updateMusicRoutine();});
$('music-original').addEventListener('click',()=>{stop();crew?.cancel();audio.clearFile();$('local-music-player')?.replaceChildren();state.musicKey='';$('music-file').value='';$('music-file-options').hidden=true;$('music-status').textContent='Original dance beat · drums, bass & chords';fitMusicLength();updateMusicRoutine();});

function refreshControls() {
  const active=state.mode!=='idle';
  if(audio.fileAudio)audio.fileAudio.controls=!active;
  $('practice').disabled=state.musicBusy||!stage;
  $('start').hidden=active;$('practice').hidden=active;$('playback-controls').hidden=!active;
  $('pause').disabled=state.mode==='countdown'||state.mode==='preparing';
  $('pause').innerHTML=icon(state.mode==='paused'?'play':'pause')+(state.mode==='paused'?' Resume':' Pause');
  $('paused-overlay').hidden=state.mode!=='paused';
  $('stage-session').textContent=crew?.active?`${crew.player} · SEOUL GLOW`:'01 / SEOUL GLOW';
  $('stage-mode').textContent=state.mode==='idle'?'READY TO DANCE':state.practice?'PRACTICE · NO SCORING':'YOUR STAGE · LIVE';
}

async function begin(practice, resume=false) {
  if(!stage||state.musicBusy)return;
  if(!practice&&(!camera.active||state.cameraBusy)){$('camera-status').textContent='Enable the camera, then start your dance.';return;}
  if(!resume) {
    document.querySelector('.stage-card').scrollIntoView({behavior:'smooth',block:'start'});
    state.resultIsMatch=false;
    state.practice=practice;state.elapsed=0;state.total=0;state.samples=0;state.tracked=0;state.streak=0;state.bestStreak=0;state.beatScores=[];state.lastSample=-1;state.lastBeat=-1;state.live=null;
    $('live-score').innerHTML='—<small>%</small>';$('combo').textContent='✦ 0 beat streak';
    $('feedback').textContent=practice?'Practice · find your flow':'Let’s find your rhythm';
  }
  // Change mode before awaiting audio so rapid double clicks cannot start two runs.
  state.mode='preparing';refreshControls();
  try { await audio.prepare(); } catch { $('camera-status').textContent='Music couldn’t start. You can still dance with the visual beat.'; }
  if(state.mode!=='preparing')return;
  state.mode='countdown';refreshControls();
  state.origin=performance.now()+2000-state.elapsed*1000;state.lastCount=0;
  $('countdown').hidden=false;
}

$('start').addEventListener('click',()=>begin(false));
$('practice').addEventListener('click',()=>begin(true));
function pause() {
  if(state.mode!=='running')return;
  state.elapsed=Math.min(state.duration,audio.fileAudio?Math.max(0,audio.fileAudio.currentTime-audio.fileOffset):(performance.now()-state.origin)/1000);
  state.mode='paused';audio.pause();refreshControls();
}
$('pause').addEventListener('click',()=>state.mode==='paused'?begin(state.practice,true):pause());
function stop() {
  state.mode='idle';state.elapsed=0;state.live=null;audio.pause();
  $('countdown').hidden=true;$('live-score').innerHTML='—<small>%</small>';$('feedback').textContent='Your moment awaits';$('combo').textContent='✦ 0 beat streak';refreshControls();updateReadiness();
}
$('stop').addEventListener('click',stop);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden) { if(state.mode==='running')pause(); else if(state.mode==='countdown')stop(); }
});
window.addEventListener('pagehide',()=>{camera.stop();audio.stop();});
document.addEventListener('keydown',event=>{
  if(event.code==='Space' && !['BUTTON','INPUT','SELECT'].includes(document.activeElement.tagName) && !$('results').open && !$('song-player').open && !$('avatar-editor').open) {
    if(state.mode==='running'||state.mode==='paused'){event.preventDefault();$('pause').click();}
  }
});

function finish() {
  state.mode='idle';audio.pause();refreshControls();updateReadiness();
  const score=state.samples?Math.round(state.total/state.samples):0;
  const coverage=state.samples?Math.round(state.tracked/state.samples*100):0;
  const turn=!state.practice?crew?.record(score,coverage):null;
  state.resultIsMatch=!!turn;
  $('result-eyebrow').textContent=state.practice?'PRACTICE COMPLETE':'YOU TOOK THE STAGE';
  $('result-title').textContent=state.practice?'You’ve got the moves.':coverage<30?'Let’s find your spotlight.':score>=85?'Main character energy!':score>=60?'Look at you glow.':'Every star starts somewhere.';
  $('result-description').textContent=`${DIFFICULTIES[state.difficulty].label} · ${state.duration} seconds. `+(state.practice?'Ready for your camera debut? Enable the camera to get a score.':coverage<30?'The camera lost sight of your joints. Try brighter light and step back until your body is in frame.':'Your average movement match across the full routine. Lost tracking counts as zero; the score is a playful estimate.');
  if(turn){$('result-eyebrow').textContent=`${turn.player} · TURN COMPLETE`;$('again').textContent=turn.next;}
  else $('again').innerHTML=`One more dance ${icon('arrow')}`;
  $('result-score').textContent=state.practice?'✦':`${score}%`;
  $('result-streak').textContent=state.practice?'—':state.bestStreak;
  $('result-tracked').textContent=state.practice?'—':`${coverage}%`;
  $('result-best').textContent='';
  if(!state.practice && coverage>=60) {
    try {const key=`seoul-steps-v2-best-${state.difficulty}${state.duration===DURATION?'':`-${state.duration}s`}${turn?`-${encodeURIComponent(turn.player)}`:''}${state.musicKey?`-music-${encodeURIComponent(state.musicKey)}-${audio.fileOffset}-${state.arrangement.bpm}`:''}`;const previous=Number(localStorage.getItem(key)||0);if(score>previous)localStorage.setItem(key,String(score));$('result-best').textContent=`${DIFFICULTIES[state.difficulty].label} · ${state.duration} sec personal best: ${Math.max(previous,score)}% · saved on this Mac`;}catch{}
  }
  $('results').showModal();
}
$('again').addEventListener('click',()=>{
  $('results').close();
  if(state.resultIsMatch&&crew?.pending){const more=crew.advance();stop();if(!more)$('crew-panel').scrollIntoView({behavior:'smooth'});return;}
  if(!state.practice&&!camera.active){stop();$('camera-status').textContent='Enable the camera, then press Start dancing.';}else begin(state.practice);
});
$('done').addEventListener('click',()=>{$('results').close();stop();});
$('results').addEventListener('close',()=>{if(state.mode==='idle')stop();});

let lastMove=-1;
function animate(now) {
  requestAnimationFrame(animate);
  let time=state.elapsed;
  if(state.mode==='idle')time=0;
  if(state.mode==='countdown') {
    const remaining=state.origin+state.elapsed*1000-now;
    if(remaining<=0){state.mode='running';$('countdown').hidden=true;refreshControls();if(audio.context)audio.start(state.elapsed,state.duration);}
    else {const count=Math.ceil(remaining/500);$('countdown').querySelector('strong').textContent=count;if(count!==state.lastCount){audio.count();state.lastCount=count;}}
  }
  if(state.mode==='running') {
    time=audio.fileAudio?Math.max(0,audio.fileAudio.currentTime-audio.fileOffset):(now-state.origin)/1000;state.elapsed=time;
    if(time>=state.duration||(audio.fileAudio&&(audio.fileAudio.ended||time>=state.duration-.025))){state.elapsed=state.duration;finish();time=state.duration-.001;}
    else if(!state.practice) {
      const sample=Math.floor(time*10);
      if(sample!==state.lastSample) {
        state.lastSample=sample;
        const fresh=now-state.lastPoseAt<700;
        const score=fresh?scoreAt(state.observed,time,state.difficulty,state.duration,state.arrangement):null;
        state.live=score;state.samples++;state.total+=score??0;if(score!==null)state.tracked++;
        state.beatScores.push(score??0);
        $('live-score').innerHTML=`${score??'—'}<small>%</small>`;
        $('feedback').textContent=score===null?'Step back into the frame':score>=85?'Perfect energy!':score>=65?'You’re glowing!':score>=40?'Keep reaching!':'Mirror those moves';
      }
      const beat=Math.floor(routineTimeAt(time,state.arrangement)/BEAT);
      if(beat!==state.lastBeat) {
        if(state.lastBeat>=0) {
          const average=state.beatScores.reduce((a,b)=>a+b,0)/Math.max(1,state.beatScores.length);
          state.streak=average>=DIFFICULTIES[state.difficulty].pass?state.streak+1:0;state.bestStreak=Math.max(state.bestStreak,state.streak);
          $('combo').textContent=`✦ ${state.streak} beat streak`;
        }
        state.beatScores=[];state.lastBeat=beat;
      }
    }
  }
  stage?.update(poseAt(time,true,state.difficulty,state.arrangement),time);
  const step=moveAt(time,state.arrangement);
  if(step!==lastMove) {
    const mapped=state.arrangement?.order[step%state.arrangement.order.length]??step%8;const m=MOVES[mapped];$('move-name').textContent=m.name;$('move-hint').textContent=moveHint(mapped,state.difficulty);$('move-symbol').textContent=m.icon;
    $('move-count').innerHTML=`${String(step+1).padStart(2,'0')} <small>/ ${Math.ceil(routineTimeAt(state.duration,state.arrangement)/MOVE_DURATION)}</small>`;
    $('move-kicker').textContent=`${DIFFICULTIES[state.difficulty].label.toUpperCase()} · ${state.arrangement?'YOUR MUSIC · FOLLOW THE BEAT':step<8?'ROUND 01 · FIND YOUR FLOW':'ROUND 02 · OWN IT'}`;
    document.querySelectorAll('.move-tile').forEach((el,i)=>el.classList.toggle('current',i===(state.arrangement?step:step%8)));lastMove=step;
  }
  const seconds=Math.floor(Math.min(time,state.duration));$('clock').innerHTML=`0:${String(seconds).padStart(2,'0')} <b>/ 0:${String(state.duration).padStart(2,'0')}</b>`;
  $('progress').style.width=`${time/state.duration*100}%`;
  const beatTime=routineTimeAt(time,state.arrangement);
  document.documentElement.style.setProperty('--beat',String(.4+.6*(1-(beatTime%BEAT)/BEAT)));
  if(camera.active && now-state.lastPoseAt>700)updateReadiness();
}
crew=mountCrew($('crew-panel'),{
  onAvatar:avatar=>stage?.setAvatar(avatar),
  onSetupChange:()=>stop(),
  onTurn:({difficulty,duration})=>{
    stop();chooseDifficulty(difficulty,false);chooseDuration(duration,false);refreshControls();
    document.querySelector('.stage-card').scrollIntoView({behavior:'smooth'});
  },
});
$('crew-panel').addEventListener('start-match',()=>crew.start(state.difficulty,state.duration));
mountSongStudio($('song-studio'),()=>{
  crew.cancel();
  stop();refreshCamera();
  $('camera-status').textContent=camera.active?'Camera stays on for your song.':'Enable the camera here or in the scored song screen.';
},()=>({difficulty:state.difficulty,duration:state.duration}),{camera,refresh:refreshCamera});
refreshCamera();refreshControls();requestAnimationFrame(animate);
