import {DEFAULT_AVATAR,normalizeAvatar} from './avatar.js';
import {createStage} from './stage.js';
import {poseAt} from './routine.js';

const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const STORAGE='seoul-steps-crew-v1';
export function mountCrew(container,{onAvatar,onTurn,onSetupChange}) {
  let saved={};try{saved=JSON.parse(localStorage.getItem(STORAGE)||'{}')||{};}catch{}
  let count=[1,2,3,4].includes(saved.count)?saved.count:1;
  let format=saved.format==='ladder'?'ladder':'fixed';
  const tops=['#b19aff','#9de1ba','#f3a6cd','#9bbff4'];
  const players=Array.from({length:4},(_,i)=>({id:`p${i+1}`,name:String(saved.players?.[i]?.name||`Player ${i+1}`).slice(0,20),avatar:normalizeAvatar(saved.players?.[i]?.avatar||{...DEFAULT_AVATAR,top:tops[i]})}));
  let match=null,editing=0,preview,avatarView='body';
  const save=()=>{try{localStorage.setItem(STORAGE,JSON.stringify({count,format,players}));}catch{}};
  const current=()=>players[match?.active?match.cursor%count:0];
  const rounds=()=>format==='ladder'?3:1;
  const totalTurns=()=>count*rounds();
  const level=()=>format==='ladder'?['easy','medium','hard'][Math.floor(match.cursor/count)]:match.difficulty;
  container.innerHTML=`
    <div class="crew-heading"><div><span class="eyebrow">YOUR CREW</span><h2>Make it your stage.</h2></div><div class="crew-settings"><label>Players <select id="player-count" aria-label="Number of players">${[1,2,3,4].map(n=>`<option value="${n}">${n===1?'Solo':`${n} players`}</option>`).join('')}</select></label><label>Competition <select id="match-format" aria-label="Competition format"><option value="fixed">One round · same level</option><option value="ladder">Three rounds · Easy → Hard</option></select></label></div></div>
    <div id="player-roster" class="player-roster"></div>
    <div class="crew-footer"><p id="crew-status" role="status">Customize your dancer, then pick a difficulty and length.</p><button id="crew-start" class="crew-button">Start match</button><button id="crew-next" class="crew-button" hidden>Next player</button></div><div id="crew-scores" hidden></div>
    <dialog id="avatar-editor" aria-labelledby="avatar-title">
      <div class="song-player-heading"><div><span class="eyebrow">AVATAR STUDIO</span><h2 id="avatar-title">Style your dancer</h2></div><button id="avatar-close" class="icon-button" aria-label="Close avatar editor">✕</button></div>
      <div class="avatar-view-tabs" role="group" aria-label="Avatar view"><button type="button" data-avatar-view="body" aria-pressed="true">Outfit · full body</button><button type="button" data-avatar-view="face" aria-pressed="false">Face · zoom in</button></div>
      <div class="avatar-layout"><div class="avatar-preview-wrap"><div id="avatar-preview" aria-label="Avatar preview"></div><p id="avatar-preview-caption">Your outfit, shown on your dancer.</p></div>
      <form id="avatar-form">
        <div class="avatar-common"><label>Hairstyle<select name="hairstyle" aria-label="Hairstyle"><option value="pony">Ponytail</option><option value="short">Short</option><option value="bun">Bun</option><option value="twin">Twin ponytails</option><option value="long">Long hair</option><option value="bob">Bob</option></select></label><label>Bangs<select name="bangs" aria-label="Bangs"><option value="side">Side swept</option><option value="straight">Straight</option><option value="none">No bangs</option></select></label><label>Accessory<select name="accessory" aria-label="Accessory"><option value="none">None</option><option value="headphones">Headphones</option><option value="crown">Crown</option><option value="glasses">Glasses</option></select></label></div>
        <fieldset class="avatar-panel" data-avatar-panel="body"><legend>Build your outfit</legend>
          <label>Top item<select name="topStyle" aria-label="Top item"><option value="crop">Crop top</option><option value="tee">T-shirt</option><option value="jacket">Zip jacket</option></select></label>
          <label>Pants item<select name="pantsStyle" aria-label="Pants item"><option value="straight">Straight pants</option><option value="wide">Wide-leg pants</option><option value="shorts">Shorts</option></select></label>
          <label>Shoe item<select name="shoeStyle" aria-label="Shoe item"><option value="sneakers">Sneakers</option><option value="boots">Boots</option><option value="platform">Platform sneakers</option></select></label>
          <div class="avatar-colors">${[['top','Top'],['pants','Pants'],['shoes','Shoes'],['accent','Accents']].map(([key,label])=>`<label>${label}<input type="color" name="${key}" aria-label="${label} color"></label>`).join('')}</div>
        </fieldset>
        <fieldset class="avatar-panel" data-avatar-panel="face" hidden><legend>Make it your look</legend>
          <div class="avatar-colors">${[['skin','Skin'],['hair','Hair'],['eyeColor','Eye'],['lipColor','Lipstick'],['blushColor','Blush'],['shadowColor','Eyeshadow']].map(([key,label])=>`<label>${label}<input type="color" name="${key}" aria-label="${label} color"></label>`).join('')}</div>
          <div class="avatar-sliders">${[['blush','Blush strength',0,1],['lip','Lip color strength',0,1],['eyeShadow','Eyeshadow strength',0,1],['eyeSize','Eye size',.7,1.5],['eyeSpacing','Eye spacing',.7,1.3],['faceWidth','Face width',.85,1.15],['noseSize','Nose size',.5,1.5],['mouthWidth','Smile width',.7,1.4]].map(([key,label,min,max])=>`<label>${label}<input type="range" name="${key}" aria-label="${label}" min="${min}" max="${max}" step=".05"></label>`).join('')}</div>
        </fieldset>
        <p>Saved on this device for this player.</p><div class="avatar-done-row"><button type="button" id="avatar-reset" class="crew-button">Reset look</button><button type="button" id="avatar-done" class="primary-button">Looking good · done</button></div>
      </form></div>
    </dialog>`;
  const $=id=>container.querySelector(`#${id}`);
  $('player-count').value=count;$('match-format').value=format;
  function scores(){
    $('crew-scores').hidden=!match?.results.length;
    if(!match?.results.length)return;
    const ranked=players.slice(0,count).map(player=>({...player,turns:match.results.filter(result=>result.player===player.id)})).map(player=>({...player,total:player.turns.reduce((sum,result)=>sum+result.score,0)})).sort((a,b)=>b.total-a.total);
    $('crew-scores').innerHTML=`<h3>${match.active?'Match scores':'Final scores'}</h3><div class="score-table-wrap"><table><thead><tr><th>Player</th>${Array.from({length:rounds()},(_,i)=>`<th>${format==='ladder'?['Easy','Medium','Hard'][i]:'Match'}</th>`).join('')}<th>Total</th></tr></thead><tbody>${ranked.map(player=>`<tr><th>${escape(player.name)}</th>${Array.from({length:rounds()},(_,i)=>{const result=player.turns.find(turn=>turn.round===i);return `<td>${result?`${result.score}%${result.coverage<60?' *':''}`:'—'}</td>`;}).join('')}<td>${player.total}</td></tr>`).join('')}</tbody></table></div><p>* Tracking was below 60% on that turn. Scores include lost-tracking time.</p>`;
  }
  function render(){
    $('player-roster').innerHTML=players.slice(0,count).map((player,i)=>`<div class="player-card ${match?.active&&i===match.cursor%count?'current-player':''}"><span class="player-swatch" style="background:${player.avatar.top}" aria-hidden="true">${i+1}</span><input aria-label="Player ${i+1} name" data-name="${i}" maxlength="20" value="${escape(player.name)}"><button data-edit="${i}" class="style-button">Style avatar</button></div>`).join('');
    $('crew-start').hidden=count===1&&format==='fixed';
    $('crew-start').textContent=match?.active?'Restart match':'Start match';
    $('crew-next').hidden=!match?.active||!match.pending;
    if(match?.active)$('crew-status').textContent=match.pending?`${current().name}’s score is in. Continue when the next dancer is ready.`:`${current().name}’s turn · round ${Math.floor(match.cursor/count)+1}/${rounds()} · ${level()} · ${match.duration} sec. Press Start dancing below.`;
    else if(match)$('crew-status').textContent='Match complete! Final scores are below. Equal totals share the win.';
    else $('crew-status').textContent=count===1?'Customize your dancer, then pick a difficulty and length.':`${count} players take turns. Choose your length below, then start the match.`;
    scores();
  }
  function cancel(){match=null;render();onAvatar(current().avatar);}
  function applyTurn(){match.pending=false;onAvatar(current().avatar);onTurn({difficulty:level(),duration:match.duration,player:current().name});render();}
  function advance(){
    if(!match?.active||!match.pending)return false;
    match.cursor++;
    if(match.cursor>=totalTurns()){match.active=false;render();return false;}
    applyTurn();return true;
  }
  function paintAvatar(){
    const avatar=players[editing].avatar;
    if(!preview){try{preview=createStage($('avatar-preview'));}catch{$('avatar-preview').textContent='Preview unavailable. Your choices still apply to the main dancer.';}}
    if(preview){preview.setAvatar(avatar);preview.setView(avatarView);requestAnimationFrame(()=>preview.update(poseAt(avatarView==='face'?0:1),0));}
    onAvatar(current().avatar);
  }
  container.addEventListener('change',event=>{
    if(event.target.id==='player-count'||event.target.id==='match-format'){
      count=Number($('player-count').value);format=$('match-format').value;cancel();save();onSetupChange();
    }
    if(event.target.closest('#avatar-form')){
      const values=Object.fromEntries(new FormData($('avatar-form')));players[editing].avatar=normalizeAvatar(values);save();paintAvatar();render();
    }
  });
  container.addEventListener('input',event=>{
    if(event.target.dataset.name!==undefined){const i=Number(event.target.dataset.name);players[i].name=event.target.value.trim()||`Player ${i+1}`;save();scores();}
    if(['color','range'].includes(event.target.type))event.target.dispatchEvent(new Event('change',{bubbles:true}));
  });
  container.addEventListener('click',event=>{
    const view=event.target.closest('[data-avatar-view]');
    if(view){avatarView=view.dataset.avatarView;container.querySelectorAll('[data-avatar-view]').forEach(button=>button.setAttribute('aria-pressed',String(button===view)));container.querySelectorAll('[data-avatar-panel]').forEach(panel=>panel.hidden=panel.dataset.avatarPanel!==avatarView);$('avatar-preview-caption').textContent=avatarView==='face'?'Face close-up · makeup and features update live.':'Your outfit, shown on your dancer.';paintAvatar();}
    if(event.target.closest('#avatar-reset')){players[editing].avatar=normalizeAvatar();for(const [key,value] of Object.entries(players[editing].avatar))$('avatar-form').elements.namedItem(key).value=value;save();paintAvatar();render();}
    const edit=event.target.closest('[data-edit]');
    if(edit){
      editing=Number(edit.dataset.edit);$('avatar-title').textContent=`${players[editing].name}’s dancer`;
      for(const [key,value] of Object.entries(players[editing].avatar)){const field=$('avatar-form').elements.namedItem(key);if(field)field.value=value;}
      onSetupChange();$('avatar-editor').showModal();paintAvatar();
    }
    if(event.target.closest('#avatar-close')||event.target.closest('#avatar-done'))$('avatar-editor').close();
    if(event.target.closest('#crew-start'))container.dispatchEvent(new CustomEvent('start-match'));
    if(event.target.closest('#crew-next'))advance();
  });
  $('avatar-form').addEventListener('submit',event=>event.preventDefault());
  render();onAvatar(current().avatar);
  return {
    start(difficulty,duration){match={active:true,cursor:0,pending:false,difficulty,duration,results:[]};applyTurn();},
    cancel,advance,
    get active(){return !!match?.active;},
    get pending(){return !!match?.active&&match.pending;},
    get player(){return current().name;},
    record(score,coverage){
      if(!match?.active)return null;
      const turn={player:current().id,round:Math.floor(match.cursor/count),score,coverage};
      match.results=match.results.filter(result=>result.player!==turn.player||result.round!==turn.round);match.results.push(turn);match.pending=true;render();
      const last=match.cursor===totalTurns()-1;
      return {player:current().name,next:last?'Final scores':`Next: ${players[(match.cursor+1)%count].name}`,last};
    },
  };
}
