import * as THREE from 'three';
import { logToss } from './kylieFire.js';
import { sledRun } from './kylieArcade.js';
import { interior } from './interiors.js';
import { range, panX } from './kylieKitchen.js';
import { diningTable } from './kylieHome.js';

function stove(room,{camera,readout,finish,chime},buttons) {
  const pans=buttons.map((button,i)=>{
    const dish=new THREE.Group();
    dish.position.set(panX(i),1.39,range.z);
    room.add(dish);
    const filling=new THREE.Mesh(new THREE.CylinderGeometry(.28,.24,.04,24),
      new THREE.MeshStandardMaterial({color:[0xe3af61,0xbd2441,0x49944c][i],roughness:.38}));
    dish.add(filling);
    for(let j=0;j<9;j++) {
      const bite=new THREE.Mesh(new THREE.SphereGeometry(.064,10,8),filling.material);
      bite.position.set(.19*Math.cos(j*2.4),.042,.19*Math.sin(j*2.4));
      bite.scale.set(1,.68,1.18);
      dish.add(bite);
    }
    const heat=new THREE.PointLight(0xff6818,0,1.1);
    heat.position.y=.22;
    dish.add(heat);
    button.onclick=()=>serve(i);
    return {button,dish,heat};
  });
  let time,score,served,mistakes;
  function start() {
    time=score=served=mistakes=0;
    const order=[0,1,2];
    for(let i=2;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1));
      [order[i],order[j]]=[order[j],order[i]];
    }
    for(const [i,p] of pans.entries()) {
      p.due=3+order[i]*2.17;
      p.ready=false;
      p.done=p.button.disabled=false;
      p.button.className='';
      p.button.querySelector('small').textContent='Cooking';
    }
    readout('0 / 3 served','Susan · “Keep an eye on all three!”');
  }
  function mistake(p,reason) {
    mistakes++;
    p.due=time+3.1;
    chime(131);
    readout(served+' / 3 served',reason+' · '+(3-mistakes)+' chances left');
    if(mistakes===3) finish(false,score,'Time for a fresh batch');
  }
  function serve(index) {
    const p=pans[index];
    if(p.done) return;
    if(!p.ready) return mistake(p,'Too early');
    p.done=p.button.disabled=true;
    p.heat.intensity=0;
    p.button.className='served';
    p.button.querySelector('small').textContent='Served';
    const perfect=Math.abs(p.due-time)<.22;
    score+=perfect?300:150;
    served++;
    chime(523+served*110);
    readout(served+' / 3 served',perfect?'Perfect +300':'Plated +150');
    if(served===3) finish(true,score,'Susan’s sides are ready!');
  }
  function update(dt) {
    const d=Math.max(1.55,1.37/camera.aspect)/Math.tan(camera.fov*Math.PI/360);
    camera.position.set(range.x,Math.min(3.19,1.4+d*.56),range.z-d*.88);
    camera.lookAt(range.x,1.36,range.z);
    time+=dt;
    for(const p of pans) {
      if(p.done) continue;
      if(time>p.due+.64) {
        mistake(p,'Overcooked');
        if(mistakes===3) break;
      }
      p.ready=time>=p.due-.64;
      p.button.classList.toggle('ready',p.ready);
      p.button.style.setProperty('--heat',100*Math.max(0,1-(p.due+.64-time)/3.6)+'%');
      p.button.querySelector('small').textContent=p.ready?'Serve!':'Cooking';
      p.heat.color.setHex(p.ready?0xffcd4f:0xff582b);
      p.heat.intensity=p.ready ? .57 : .14;
      p.dish.position.y=1.39+Math.abs(Math.sin(time*13))*(p.ready ? .089 : .017);
    }
  }
  return {start,update,
    key(code) {
      if(/^Digit[123]$/.test(code)) serve(Number(code.at(-1))-1);
    },
    stop() {
      for(const p of pans) {
        p.heat.intensity=0;
        p.dish.position.y=1.39;
      }
    },
  };
}

function table(room,{camera,readout}) {
  const {x:cx,z:cz,spacing}=diningTable;
  const meal=new THREE.Group();
  meal.position.set(cx,0,cz);
  meal.rotation.y=-Math.PI/2;
  room.add(meal);
  meal.visible=false;
  const k=interior(meal,[]);
  const {oval,cyl,ivory,brass}=k;
  const glaze=new THREE.MeshStandardMaterial({color:0xa4461a,roughness:.28});
  cyl(0,1.068,0,.29,.068,ivory,.22).scale.x=1.6;
  oval(0,1.192,0,.54,.29,.39,glaze);
  for (const s of [-1,1]) {
    oval(s*.18,1.182,.13,.22,.16,.14,glaze).rotation.z=s*.32;
    oval(s*.304,1.219,.13,.08,.048,.044,ivory);
    cyl(s*1.57,1.24,0,.057,.36,ivory);
    cyl(s*1.57,1.09,0,.073,.08,brass,.108);
    oval(s*1.57,1.47,0,.044,.104,.044,k.glow);
    cyl(s*spacing,1.081,0,.237,.104,ivory,.161);
    for(let i=0;i<23;i++) {
      const a=i*2.4,rad=.039*Math.sqrt(i);
      const x=s*spacing+rad*Math.sin(a),z=rad*Math.cos(a);
      if(s<0) oval(x,1.22-rad*.4,z,.086,.071,.09,i%2?0x406938:0x57903e);
      else oval(x,1.22-rad*.4,z,.111,.085,.093,i%3?0xe39430:0xffbe56);
    }
    for(const side of [-1,1]) {
      const x=s*spacing,z=side*.52;
      for(let i=0;i<5;i++) oval(x+.068*Math.sin(i*1.26),1.087,z+.068*Math.cos(i*1.26),.088,.071,.071,0x9c1029);
    }
  }
  k.bake();
  const toast=[
    ['Kylie','You got Gavin away from his computer. It’s a Christmas miracle.',0],
    ['Gavin','I was defending the family record.',spacing],
    ['Susan','Then you can defend the leftovers. Who wants pie?',-spacing],
    ['Kylie','Merry Christmas, everyone!',0],
  ];
  let time;
  return {
    start() { time=0; meal.visible=true; },
    update(dt) {
      time+=dt;
      const cue=Math.min(Math.floor(time/3.7),toast.length-1);
      const [name,line,spot]=toast[cue];
      readout('Mission complete',name+' · “'+line+'”');
      const narrow=camera.aspect<.85;
      const transition=THREE.MathUtils.smoothstep(time-cue*3.7,0,.65);
      const pan=THREE.MathUtils.lerp(toast[Math.max(0,cue-1)][2],spot,transition)*(narrow?1:.36);
      camera.position.set(cx-(narrow?1.88:1.61),1.99,cz+pan+.13*Math.sin(time*.7));
      camera.lookAt(cx+.96,1.31,cz+pan);
    },
  };
}

const games={
  fire:['Fireplace toss','Aim at the grate and release · Arrows + Space'],
  kitchen:['Susan’s kitchen','Tap each pan when it says Serve! · Keys 1–3'],
  arcade:['Gavin’s den','Tap or press Space to jump trees and grab gifts'],
  dinner:['Christmas dinner at Kylie’s',''],
};

export function dinnerActivities(game,room,hero,callbacks) {
  const {camera,input}=game;
  const music=window.__music;
  const ui=document.createElement('section');
  ui.className='scene-dom-extra kylie-game';
  ui.hidden=true;
  ui.innerHTML=`
    <button class="kg-leave">Exit game</button>
    <header><img alt=""><div><h2></h2><strong></strong></div></header>
    <div class="kg-footer">
      <p class="kg-hint"></p>
      <div class="kg-pans">${['Potatoes','Cranberries','Greens'].map((food,i)=>
        '<button>'+(i+1)+' · '+food+'<small></small></button>').join('')}</div>
      <p class="kg-controls"></p>
    </div>
    <div class="kg-result">
      <h2></h2><p></p>
      <button class="kg-retry">Play again</button>
      <button class="kg-next">Continue</button>
    </div>`;
  document.body.appendChild(ui);
  const find=selector=>ui.querySelector(selector);
  const result=find('.kg-result');
  const status=find('header strong');
  const hint=find('.kg-hint');
  const pans=find('.kg-pans');
  const retry=find('.kg-retry');
  let current,round,ended=false,drag=null;
  function readout(text,tip) {
    if(status.textContent!==text) status.textContent=text;
    if(hint.textContent!==tip) hint.textContent=tip;
  }
  function chime(note) {
    if(!music.muted && music.ctx) music.bell(note,music.ctx.currentTime,.84,.36);
  }
  function finish(win,score,title) {
    if(ended) return;
    ended=true;
    if(win) callbacks.win(current);
    const key='cp-kyliehouse-'+current;
    const best=Math.max(score,Number(localStorage.getItem(key))||0);
    localStorage.setItem(key,String(best));
    result.hidden=false;
    result.querySelector('h2').textContent=title;
    result.querySelector('p').textContent=score+' points · Best '+best;
    retry.textContent=win?'Play again':'Retry';
    find('.kg-next').textContent=win?'Continue':'Back to house';
    find('.kg-footer').hidden=true;
    chime(win?1047:174);
  }
  const controls={camera,input,readout,finish,chime};
  const modes={
    fire:logToss(room,hero,controls),
    kitchen:stove(room,controls,[...pans.children]),
    arcade:sledRun(room,controls),
    dinner:table(room,controls),
  };
  function open(name) {
    current=name;
    round=modes[name];
    ended=false;
    drag=null;
    ui.hidden=false;
    document.activeElement?.blur();
    result.hidden=true;
    document.body.classList.add('kylie-playing');
    find('header h2').textContent=games[name][0];
    const portrait=find('header img');
    portrait.hidden=name==='dinner';
    if(!portrait.hidden) {
      const host={fire:'kylie.png',kitchen:'susan.webp',arcade:'gavin.webp'}[name];
      portrait.src='assets/faces2/'+host;
    }
    find('.kg-controls').textContent=games[name][1];
    if (navigator.maxTouchPoints) {
      find('.kg-controls').textContent={
        fire:'Drag to aim · Release to throw',
        kitchen:'Tap each pan when it says Serve!',
        arcade:'Tap to race · Tap again to jump trees and grab gifts',
        dinner:'',
      }[name];
    }
    find('.kg-footer').hidden=false;
    pans.hidden=name!=='kitchen';
    find('.kg-leave').textContent=name==='dinner'?'Leave table':'Exit game';
    readout('','');
    round.start();
    if(name==='dinner') chime(1047);
    round.update(0);
  }
  function leave() {
    round?.stop?.();
    round=null;
    drag=null;
    ui.hidden=true;
    document.body.classList.remove('kylie-playing');
    callbacks.leave();
  }
  find('.kg-leave').onclick=find('.kg-next').onclick=leave;
  retry.onclick=()=>open(current);
  ui.onpointerdown=e=>{
    if(ended||drag!==null||e.target.closest('button')||!round.release) return;
    drag=e.pointerId;
    ui.setPointerCapture(drag);
    round.pointer?.(e);
  };
  ui.onpointermove=e=>{
    if(e.pointerId===drag) round.pointer?.(e);
  };
  ui.onpointerup=e=>{
    if(e.pointerId!==drag) return;
    drag=null;
    round.pointer?.(e);
    round.release();
  };
  ui.onlostpointercapture=()=>{drag=null;};
  function key(e) {
    if(!round||document.body.classList.contains('map-open')) return;
    if(e.code==='Escape') {
      e.preventDefault();
      leave();
    } else if(!ended && !e.repeat && e.target.tagName!=='BUTTON') {
      if(e.code==='Space'||e.code==='Enter') e.preventDefault();
      round.key?.(e.code);
    }
  }
  window.addEventListener('keydown',key);
  return {
    get active() { return !!round; },
    bundle:modes.fire.bundle,
    open,
    update(dt) {
      modes.fire.animate(dt);
      if(round&&!ended) round.update(dt);
    },
    dispose() {
      document.body.classList.remove('kylie-playing');
      window.removeEventListener('keydown',key);
      ui.remove();
    },
  };
}
