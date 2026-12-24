import * as THREE from 'three';
import { piano } from './christianRooms.js';
import { stairs, tv } from './christianHome.js';

const notes=['C','E','G','A'];
const frequencies=[261.63,329.63,392,440];
const phrases=[[0,1,2],[3,2,1,2],[0,1,3,2,0]];
const beat=.61;
const firstNote=2.1;

function instruments(scene) {
  // Align the four playable notes with the middle octave of the upright.
  const lights=[14,16,18,19].map(i=>{
    const key=new THREE.Mesh(new THREE.BoxGeometry(.068,.065,.31),new THREE.MeshBasicMaterial({color:0xffba44}));
    key.position.set(piano.x-1.22+i*.071,1.017,piano.z+.49);
    key.visible=false;
    scene.add(key);
    return key;
  });
  const bars=new THREE.InstancedMesh(new THREE.PlaneGeometry(.047,1),
    new THREE.MeshBasicMaterial({side:THREE.DoubleSide}),40);
  bars.position.set(tv.x,1.81-stairs.rise,tv.z-.12);
  const matrix=new THREE.Matrix4();
  for(let i=0;i<bars.count;i++) {
    bars.setColorAt(i,new THREE.Color().setHSL(.49+i*.008,.76,.67));
  }
  scene.add(bars);
  return {
    light(lane) {
      lights.forEach((key,i)=>key.visible=i===lane);
    },
    animate(t,playing) {
      const pulse=playing ? .4+.6*Math.cos((t-firstNote)*Math.PI/beat)**8 : .12;
      for(let i=0;i<bars.count;i++) {
        const height=.03+pulse*(.22+.83*Math.sin(i*.74+t*4)**2);
        matrix.makeScale(1,height,1);
        matrix.setPosition((i-19.5)*.064,0,0);
        bars.setMatrixAt(i,matrix);
      }
      bars.instanceMatrix.needsUpdate=true;
    },
  };
}

export function musicChallenge(game,onWin,onLeave) {
  const {camera,input}=game;
  const stage=instruments(game.scene);
  const music=window.__music;
  const ui=document.createElement('section');
  ui.className='scene-dom-extra kylie-game music-game';
  ui.hidden=true;
  ui.innerHTML=`
    <button class="kg-leave">Exit game</button>
    <header><div><h2></h2><strong></strong></div></header>
    <div class="kg-footer">
      <div class="score-roll"></div>
      <div class="kg-pans">${notes.map((note,i)=>'<button>'+(i+1)+' · '+note+'</button>').join('')}</div>
      <p class="kg-hint"></p>
    </div>
    <div class="kg-result" hidden>
      <h2></h2><p></p>
      <button class="kg-retry">Play again</button>
      <button class="kg-next">Continue</button>
    </div>`;
  document.body.appendChild(ui);
  const find=selector=>ui.querySelector(selector);
  const keys=[...ui.querySelectorAll('.kg-pans button')];
  const hint=find('.kg-hint'),status=find('header strong'),roll=find('.score-roll');
  const result=find('.kg-result');
  let remix,elapsed,phrase,index,listening,hits,track,flashUntil,nextBeat;
  function sound(lane) {
    if(!remix) stage.light(lane);
    if(music.ctx) music.bell(frequencies[lane],music.ctx.currentTime,.85,.84);
    keys.forEach((key,i)=>key.classList.toggle('ready',i===lane));
    flashUntil=elapsed+.31;
  }
  function finish(won) {
    stage.light(null);
    if(won) onWin(remix);
    result.hidden=false;
    find('.kg-footer').hidden=true;
    find('.kg-result h2').textContent=won?(remix?'That’s a wrap!':'Tune learned!'):'One more take?';
    find('.kg-result p').textContent=remix?hits+' of '+track.length+' notes · 12 to win':
      won?'Take the tune to the basement TV.':'Watch the lit keys and play them back in order.';
    find('.kg-retry').textContent=won?'Play again':'Retry';
    find('.kg-next').textContent=won?'Continue':'Exit';
    find('.kg-retry').focus({preventScroll:true});
  }
  function startPhrase() {
    index=0;
    elapsed=0;
    listening=true;
    status.textContent='Phrase '+(phrase+1)+' of '+phrases.length;
    hint.textContent='Listen and watch the keys';
    roll.textContent='';
  }
  function open(basement) {
    input.reset();
    music.stop();
    remix=basement;
    elapsed=phrase=index=hits=flashUntil=0;
    ui.hidden=false;
    document.body.classList.add('kylie-playing');
    result.hidden=true;
    find('.kg-footer').hidden=false;
    find('header h2').textContent=remix?'Basement remix':'Piano echo';
    keys.forEach(key=>key.classList.remove('ready'));
    roll.classList.toggle('falling',remix);
    if(remix) {
      nextBeat=-3;
      camera.position.set(tv.x,1.72-stairs.rise,-3.01);
      camera.lookAt(tv.x,1.19-stairs.rise,tv.z);
      hint.textContent='Play each key at the gold line · Hit 12 of 16';
      roll.replaceChildren();
      track=phrases.flat().concat([3,2,1,0]).map((lane,i)=>{
        const marker=document.createElement('span');
        marker.style.left=(lane*25+12.5)+'%';
        marker.textContent=notes[lane];
        roll.appendChild(marker);
        return {lane,time:firstNote+i*beat,marker};
      });
      score();
    } else {
      camera.position.set(piano.x,1.94,piano.z+2.2);
      camera.lookAt(piano.x,1.08,piano.z);
      startPhrase();
    }
  }
  function score() {
    status.textContent=hits+' hits · '+(track.length-index)+' left';
    if(index===track.length) finish(hits>=12);
  }
  function play(lane) {
    if(ui.hidden || !result.hidden) return;
    if(remix) {
      const next=track[index];
      if(Math.abs(elapsed-next.time)>.24) {
        hint.textContent='Wait for the gold line';
        return;
      }
      next.marker.remove();
      index++;
      if(lane===next.lane) {
        sound(lane);
        hits++;
        hint.textContent=Math.abs(elapsed-next.time)<.1?'Perfect!':'Good!';
      } else hint.textContent='Miss';
      score();
    } else if(!listening) {
      sound(lane);
      const pattern=phrases[phrase];
      if(pattern[index]!==lane) return finish(false);
      index++;
      roll.textContent=pattern.slice(0,index).map(i=>notes[i]).join('  ');
      if(index===pattern.length) {
        phrase++;
        if(phrase===phrases.length) return finish(true);
        startPhrase();
        flashUntil=.28;
      }
    }
  }
  function backingTrack() {
    // Count in three clicks. Schedule only the upcoming beat so that exiting
    // or restarting the challenge stops the accompaniment immediately.
    const remaining=firstNote+nextBeat*beat-elapsed;
    if(remaining>.06 || nextBeat>=track.length) return;
    if(music.ctx?.state==='running') {
      const at=music.ctx.currentTime+Math.max(0,remaining);
      music.hat(at,.24,nextBeat%2===1);
      if(nextBeat>=0) {
        music.kick(at,.65);
        const root=[65.41,55,87.31,49][Math.floor(nextBeat/4)];
        music.bass(root,at,.44,.42);
      }
    }
    nextBeat++;
  }
  function update(dt,time) {
    if(camera.position.y<0) stage.animate(ui.hidden?time:elapsed,!ui.hidden && remix && result.hidden);
    if(ui.hidden || !result.hidden) return;
    elapsed+=dt;
    if(elapsed>=flashUntil && flashUntil>0) {
      stage.light(null);
      keys.forEach(key=>key.classList.remove('ready'));
      flashUntil=0;
    }
    if(remix) {
      backingTrack();
      for(let i=index;i<track.length;i++) {
        const {time,marker}=track[i];
        if(time-elapsed>1.8) break;
        marker.style.top=(100-(time-elapsed)*55)+'%';
      }
      const next=track[index];
      if(elapsed>next.time+.24) {
        next.marker.remove();
        index++;
        hint.textContent='Miss';
        score();
      }
    } else if(listening && elapsed>=.74+index*beat) {
      const pattern=phrases[phrase];
      if(index===pattern.length) {
        listening=false;
        index=0;
        roll.textContent='•  '.repeat(pattern.length);
        hint.textContent='Your turn · Tap the keys or press 1–4';
      } else {
        sound(pattern[index++]);
        roll.textContent=pattern.slice(0,index).map(i=>notes[i]).join('  ');
      }
    }
  }
  function leave() {
    if(ui.hidden) return;
    stage.light(null);
    ui.hidden=true;
    document.body.classList.remove('kylie-playing');
    input.reset();
    music.play('christianhouse');
    onLeave();
  }
  function keydown(e) {
    if(ui.hidden || e.repeat || document.body.classList.contains('map-open')) return;
    if(e.code==='Escape') leave();
    else if(/^[1-4]$/.test(e.key)) play(Number(e.key)-1);
  }
  keys.forEach((key,i)=>{
    key.onpointerdown=e=>{e.preventDefault();play(i);};
    key.onclick=e=>{if(!e.detail) play(i);};
  });
  find('.kg-retry').onclick=()=>open(remix);
  find('.kg-leave').onclick=find('.kg-next').onclick=leave;
  window.addEventListener('keydown',keydown);
  return {
    open,update,
    get active() {return !ui.hidden;},
    dispose() {
      document.body.classList.remove('kylie-playing');
      window.removeEventListener('keydown',keydown);
      ui.remove();
    },
  };
}
