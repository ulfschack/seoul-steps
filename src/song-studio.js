import {mountReferenceDance} from './reference-dance.js';
import {assetUrl} from './assets.js';
export const SONGS = [
  {id:'i-am',title:'I AM',artist:'IVE',video:'0ZzQjfQCkQs',kind:'Your uploaded clip · 16 seconds',color:'lilac',mark:'IVE',localVideo:assetUrl('media/ive-i-am.mp4'),referenceUrl:assetUrl('routines/ive-i-am.json')},
  {id:'pink-venom',title:'Pink Venom',artist:'BLACKPINK',video:'RFMi3v0TXP8',kind:'Official dance practice',color:'pink',mark:'BP'},
  {id:'how-you-like-that',title:'How You Like That',artist:'BLACKPINK',video:'32si5cfrCNc',kind:'Official dance performance',color:'mint',mark:'BP'},
];

export function mountSongStudio(container,onOpen,getSettings=()=>({difficulty:'easy',duration:32}),cameraSession=null) {
  container.innerHTML=`
    <div class="song-heading"><div><span class="eyebrow">YOUR PICKS</span><h2>Real songs. Your stage.</h2></div><p>Official videos · sing along · score your own video files</p></div>
    <div class="song-grid">${SONGS.map(song=>`
      <article class="song-card song-${song.color}">
        <div class="song-monogram" aria-hidden="true">${song.mark}<span>✦</span></div>
        <div class="song-info"><span>${song.artist}</span><h3>${song.title}</h3><p>${song.kind}</p></div>
        <div class="song-actions"><button data-song="${song.id}" data-mode="dance">✦ Watch dance</button><button data-song="${song.id}" data-mode="sing">♪ Sing along</button><button data-song="${song.id}" data-mode="score">Play & score</button></div>
      </article>`).join('')}</div>
    <p class="song-note">Official videos depend on YouTube allowing embedded playback. For in-game scoring, choose Play & score and a dance video file from your Mac.</p>
    <dialog id="song-player" aria-labelledby="song-player-title">
      <div class="song-player-heading"><div><span class="eyebrow" id="song-player-artist"></span><h2 id="song-player-title"></h2></div><button id="song-player-close" class="icon-button" aria-label="Close song">✕</button></div>
      <div class="song-mode-tabs" role="group" aria-label="Play mode"><button data-player-mode="dance" aria-pressed="true">✦ Watch dance</button><button data-player-mode="sing" aria-pressed="false">♪ Sing along</button><button data-player-mode="score" aria-pressed="false">Play & score</button></div>
      <p id="song-mode-description"></p>
      <div id="song-video-container" class="song-video-container"><div class="song-video-placeholder"><span aria-hidden="true">▶</span><p>Play the official video with its original song.</p><button id="song-video-load" class="primary-button">Load YouTube player</button><small>Connects to YouTube. Internet required.</small></div></div>
      <div id="reference-host" hidden></div>
      <p class="song-player-help">Use the video’s play, pause and speed controls. Captions are available if the artist provided them. If playback is unavailable here, use the YouTube link below.</p>
      <div class="song-player-footer"><span id="song-score-status">Practice mode · no dance score</span><a id="song-source" target="_blank" rel="noopener noreferrer">Watch official video on YouTube ↗</a></div>
    </dialog>`;

  const dialog=container.querySelector('#song-player');
  const videoContainer=container.querySelector('#song-video-container');
  const placeholder=videoContainer.innerHTML;
  let selected=null,mode='dance',reference=null;

  function setMode(next) {
    mode=next;
    const scored=mode==='score';
    videoContainer.hidden=scored;
    container.querySelector('#reference-host').hidden=!scored;
    container.querySelector('.song-player-help').hidden=scored;
    if(scored){videoContainer.innerHTML=placeholder;reference??=mountReferenceDance(container.querySelector('#reference-host'),getSettings,selected?.localVideo?{videoUrl:selected.localVideo,referenceUrl:selected.referenceUrl}:null,cameraSession);}
    else if(reference){reference.dispose();reference=null;container.querySelector('#reference-host').replaceChildren();}
    if(!scored&&selected?.localVideo){
      if(!videoContainer.querySelector('video')){const video=document.createElement('video');video.controls=true;video.playsInline=true;video.preload='metadata';video.src=selected.localVideo;video.title='Your I AM clip with original audio';videoContainer.replaceChildren(video);}
    }
    container.querySelector('#song-source').hidden=!!selected?.localVideo;
    container.querySelectorAll('[data-player-mode]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.playerMode===mode)));
    container.querySelector('#song-mode-description').textContent=scored?'Play a video from your Mac, learn the dancer’s moves, and score your dancing here. Uses your 3D game difficulty and length settings.':mode==='dance'
      ? 'Follow the artists’ real choreography. Choose one dancer to follow, and try a slower playback speed while learning.'
      : 'Your turn to sing! Play the song and sing with the artists. No camera or microphone needed.';
    container.querySelector('#song-score-status').textContent=scored?'Local video scoring · no uploads or new tabs':mode==='dance'&&selected?.localVideo?'Your clip · choose Play & score to get a dance score':mode==='dance'
      ? 'Practice mode · choreography scoring not mapped yet'
      : 'Sing-along mode · singing is not recorded or scored';
  }

  function open(song,nextMode) {
    if(nextMode==='dance'&&cameraSession?.camera.active)nextMode='score';
    onOpen();selected=song;
    container.querySelector('#song-player-title').textContent=song.title;
    container.querySelector('#song-player-artist').textContent=song.artist+' · '+song.kind;
    container.querySelector('#song-source').href=`https://www.youtube.com/watch?v=${song.video}`;
    videoContainer.innerHTML=placeholder;
    setMode(nextMode);dialog.showModal();
  }

  container.addEventListener('click',event=>{
    const songButton=event.target.closest('button[data-song]');
    if(songButton){open(SONGS.find(song=>song.id===songButton.dataset.song),songButton.dataset.mode);return;}
    const modeButton=event.target.closest('[data-player-mode]');
    if(modeButton){setMode(modeButton.dataset.playerMode);return;}
    if(event.target.closest('#song-player-close')){dialog.close();return;}
    if(event.target.closest('#song-video-load')&&selected) {
      const frame=document.createElement('iframe');
      frame.title=`${selected.artist} – ${selected.title} official video`;
      frame.src=`https://www.youtube-nocookie.com/embed/${selected.video}?playsinline=1&rel=0&cc_load_policy=1`;
      frame.allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      frame.allowFullscreen=true;
      frame.referrerPolicy='strict-origin-when-cross-origin';
      videoContainer.replaceChildren(frame);
    }
  });
  // Removing the iframe stops playback, including when Escape closes the dialog.
  dialog.addEventListener('close',()=>{videoContainer.querySelector('video')?.pause();videoContainer.innerHTML=placeholder;reference?.dispose();reference=null;container.querySelector('#reference-host').replaceChildren();selected=null;});
}
