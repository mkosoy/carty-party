import * as THREE from 'three';
import { makePerson, playerIdentity } from '../engine/character.js';
import { PlayerController, GuideMarker, Interactions, setObjective, showObjective } from '../engine/core.js';
import { sfxChime } from '../engine/sfx.js';
import { CasaCamera } from './casaCamera.js';
import { buildHome, diningTable, hearth, stairs } from './kylieHome.js';
import { dinnerActivities } from './kylieGames.js';
import { range } from './kylieKitchen.js';

const stairX=-1.89;
const inFlight=(x,z)=>x>stairs.left && x<stairs.right && z<stairs.foot && z>stairs.head;

// Route gold arrows through the openings instead of pointing through walls.
function route(player, target) {
  const points = [
    [0,2.25],[0,-1.25],[-2.58,-1.5],[-3.44,-1.54],[-3.47,-2.65],[-4.38,-2.65],[-7.93,-2.65],
    [-7.95,-4.1],[-7.92,-6.15],[-7.97,-8.76],[-6.58,-9.83],[-3.37,-9.83],
    [-2.24,-9.83],[.33,-6.39],[.31,-9.74],[-2.35,-11.04],[1.1,-11.04],
    [-2.35,-16.36],[1.1,-16.36],
    [3,-9.76],[5.59,-10.37],[2.67,-2.36],[4.09,-2.97],[4.11,-4.5],
    [7,-4.25],[4.46,2.65],[9,8],[0,9],
    [6.25,-11.94],[7.66,-11.94],[7.55,-15.94],[4.34,-15.83],
  ].map(([x,z])=>({x,z}));
  function clear(a,b) {
    const steps = Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.18);
    let prevX=a.x,prevZ=a.z;
    for(let i=1;i<=steps;i++) {
      const x=a.x+(b.x-a.x)*i/steps, z=a.z+(b.z-a.z)*i/steps;
      // Keyboard steering can take either axis first at a door jamb.
      if(inFlight(x,z) || player.collides(x,z) ||
         player.collides(x,prevZ) || player.collides(prevX,z)) return false;
      prevX=x;
      prevZ=z;
    }
    return true;
  }
  const distance = (a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
  const visited = [target];
  const cost = new Map([[target,0]]);
  while(visited.length) {
    visited.sort((a,b)=>cost.get(b)-cost.get(a));
    const next = visited.pop();
    for(const p of points) {
      const candidate = cost.get(next)+distance(next,p);
      if(candidate < (cost.get(p) ?? Infinity) && clear(p,next)) {
        cost.set(p,candidate);
        visited.push(p);
      }
    }
  }
  return pos => {
    if (clear(pos,target)) return target;
    let nearest=target, best=Infinity;
    for(const [p,remaining] of cost) {
      const score=remaining+distance(pos,p);
      if(score < best && clear(pos,p)) {
        nearest=p;
        best=score;
      }
    }
    return nearest;
  };
}

export function kyliehouseScene(game) {
  const {scene,camera,input,faces}=game;
  scene.background=new THREE.Color(0x88b4e4);
  scene.fog=new THREE.Fog(0xb7cfe4,29,70);
  scene.add(new THREE.AmbientLight(0xfff1e2,1.16));
  const home=buildHome(scene);
  function warm(x,y,z,intensity) {
    const light=new THREE.PointLight(0xffc184,intensity,7);
    light.position.set(x,y,z);
    home.downstairs.add(light);
  }
  warm(diningTable.x,2.45,diningTable.z,10);
  warm(-6.75,2.38,-9.74,8);
  warm(-5.2,2.56,-3.04,7);
  warm(0,2.45,1.7,5);
  const hero=makePerson({photo:faces.christian,...playerIdentity(faces)});
  scene.add(hero.group);
  const player=new PlayerController(hero,input,home.bounds);
  const rooms=[{l:-10,r:9,n:-13,s:0},{l:-2.85,r:9,n:-16.9,s:-13}];
  const followCam=new CasaCamera(camera,home.bounds,rooms);
  const prompt=document.getElementById('interact-prompt');
  const guide=new GuideMarker(scene);
  const interactions=new Interactions(scene);
  const pos=hero.group.position;
  let time=0, upstairs=false, logs=false, served=false, path, reroute=0;
  const cleared=new Set();

  function arrive(x,z,facing) {
    pos.set(x,0,z);
    hero.group.rotation.y=facing;
    player.vel.set(0,0,0);
    player.vy=0;
    player.grounded=true;
    input.reset();
    followCam.snap(pos,facing);
    reroute=0;
  }
  arrive(8.8,17.4,-2.8);

  function guest(name,photo,top,x,z,yaw) {
    const person=makePerson({photo,top,name,bottom:0x283040,outfit:'sweater'});
    person.group.position.set(x,0,z);
    person.group.rotation.y=yaw;
    home.downstairs.add(person.group);
    return person;
  }
  const kylie=guest('Kylie',faces.kylie,0xa7203a,-8.84,-9.82,1.03);
  const susan=guest('Susan','assets/faces2/susan.webp',0x324978,4.13,-8.86,2.29);
  const gavin=guest('Gavin','assets/faces2/gavin.webp',0x272936,6.9,-4.9,-.94);
  const guests=[susan,kylie,gavin];
  function setTable() {
    if(served) return;
    served=true;
    for(const [i,person] of guests.entries()) {
      person.group.position.set(diningTable.x+diningTable.seatOffset,0,diningTable.z+(i-1)*diningTable.spacing);
      person.group.rotation.y=-Math.PI/2;
      person.sit(.61,0);
      person.nameTag.visible=false;
    }
    localStorage.setItem('cp-done-kyliehouse','1');
  }

  const games=dinnerActivities(game,home.downstairs,hero, {
    win(name) {
      cleared.add(name);
      if(name==='fire') games.bundle.visible=false;
    },
    leave() {
      input.reset();
      player.vel.set(0,0,0);
      hero.group.visible=wasVisible;
      gavin.group.visible=true;
      for(const item of interactions.items) if(item.sparkle) item.sparkle.material.visible=true;
      followCam.place(pos,1);
      mission();
    },
  });
  const tasks=[
    {id:'fire',x:-7.63,z:hearth.z,label:'Toss the logs',goal:'Throw three logs into the living room fireplace.'},
    {id:'kitchen',x:range.x,z:range.z-1.53,label:'Cook with Susan',goal:'Help Susan finish three dishes in the kitchen.'},
    {id:'arcade',x:4.19,z:-4.6,label:'Play Gavin’s game',goal:'Beat Gavin’s sled score in the den.'},
  ];
  function station(x,z,radius,label,action,upper=false,noSparkle=false) {
    return interactions.add({pos:new THREE.Vector3(x,upper?stairs.rise:0,z),radius,label,action,upper,noSparkle});
  }
  const wood=station(2.7,1.9,2.28,'Pick up firewood',()=>{
    logs=true;
    games.bundle.visible=true;
    sfxChime();
    mission();
  });
  let wasVisible;
  function play(name) {
    player.vel.set(0,0,0);
    input.reset();
    guide.clear();
    guide.update(0,pos);
    prompt.classList.add('hidden');
    wasVisible=hero.group.visible;
    hero.group.visible=false;
    gavin.group.visible=name!=='arcade';
    for(const item of interactions.items) if(item.sparkle) item.sparkle.material.visible=false;
    games.open(name);
  }
  for(const task of tasks) {
    station(task.x,task.z,1.96,task.label,()=>{
      if(task.id==='fire' && !logs) {
        showObjective('The log rack is just outside the front door.',3200);
        return;
      }
      play(task.id);
    });
  }
  const dinner=station(diningTable.x,-10.12,1.96,'Call everyone to dinner',()=>{
    setTable();
    play('dinner');
  });
  let floor=0, destination=null;
  function takeStairs(up) {
    input.reset();
    player.vel.set(0,0,0);
    destination=up ? stairs.head-1.13 : stairs.foot+1.01;
    followCam.snap(pos,up ? Math.PI : 0);
  }
  station(stairX,stairs.foot+.62,1.19,'Go upstairs',()=>takeStairs(true),false,true);
  station(stairX,stairs.head-.65,1.18,'Go downstairs',()=>takeStairs(false),true,true);

  // Tapping follows the same collision and footstep path as walking. Center
  // on the carpet before moving forward, and yield to the stick immediately.
  function assistedWalk() {
    if(destination===null) return null;
    const axes=input.axes();
    if(Math.hypot(axes.x,axes.z)>.05 || input.consumeEscape()) {
      destination=null;
      return null;
    }
    const dx=stairX-pos.x, dz=destination-pos.z;
    if(Math.abs(dx)>.07) return {x:THREE.MathUtils.clamp(dx*4,-1,1),z:0};
    if(Math.abs(dz)<.095) {
      destination=null;
      player.vel.set(0,0,0);
      return null;
    }
    return {x:0,z:THREE.MathUtils.clamp(dz*3,-1,1)};
  }

  function walk(dt) {
    // The common controller simulates jumping relative to its current floor.
    pos.y-=floor;
    const direction=assistedWalk();
    const onSteps=direction!==null || inFlight(pos.x,pos.z);
    player.speed=onSteps ? 2.45 : 4.1;
    if(onSteps) input.consumeJump();
    player.update(dt,direction);
    const climbing=inFlight(pos.x,pos.z);
    const fraction=climbing ? (stairs.foot-pos.z)/(stairs.foot-stairs.head) : Number(upstairs);
    floor=stairs.rise*fraction;
    // Switch collision sets within the shared stretch of the two railings.
    if(upstairs!==(fraction>=.65)) {
      upstairs=!upstairs;
      player.bounds=followCam.bounds=upstairs?home.upperBounds:home.bounds;
      window.__playerBounds=player.bounds;
      mission();
    }
    followCam.update(dt,pos);
    pos.y+=floor;
    camera.position.y+=floor;
    followCam.aim.y+=floor;
    if(upstairs && !climbing) {
      // Keep the orbit below the front and rear roof slopes.
      const {x,z}=camera.position;
      const overChest=x<-2.85 && (x< -6.66 || x> -5.02) && z> -3.9;
      const offset=overChest?z+3.9:Math.max(0,Math.abs(z+6.5)-4);
      camera.position.y=Math.min(camera.position.y,floor+3.12-offset*.66);
      camera.lookAt(followCam.aim);
    }
    // Move to eye level in the stairwell so the boom cannot cut through
    // either floor slab. Look up or down with the direction of the steps.
    if(climbing) {
      const blend=THREE.MathUtils.smoothstep(Math.min(fraction,1-fraction),0,.23);
      const dx=-Math.sin(followCam.yaw),dz=Math.cos(followCam.yaw);
      camera.position.x+=(pos.x+dx*.19-camera.position.x)*blend;
      camera.position.z+=(pos.z+dz*.19-camera.position.z)*blend;
      camera.position.y+=(pos.y+1.68-camera.position.y)*blend;
      followCam.aim.x+=(pos.x-dx*2-followCam.aim.x)*blend;
      followCam.aim.z+=(pos.z-dz*2-followCam.aim.z)*blend;
      followCam.aim.y+=(pos.y+1.54+dz*1.09-followCam.aim.y)*blend;
      camera.lookAt(followCam.aim);
      window.__camDistXZ=Math.hypot(pos.x-camera.position.x,pos.z-camera.position.z);
    }
    player.updateVisibility(false);
    home.roof.visible=!upstairs&&(pos.z>-.2||camera.position.z>-.2);
    home.outside.visible=home.roof.visible || (!upstairs && pos.z>-7);
    home.upstairs.visible=!home.roof.visible;
    return climbing || destination!==null;
  }

  function mission() {
    for(const item of interactions.items) item.hidden=item.upper!==upstairs;
    wood.hidden=upstairs||logs;
    dinner.hidden=upstairs||cleared.size!==tasks.length;
    const next=tasks.find(task=>!cleared.has(task.id));
    guide.clear();
    path=null;
    if(upstairs) return setObjective('Upstairs · Walk down the stairs to return to dinner.');
    if(served) {
      dinner.label='Join the table';
      return setObjective('Dinner is served! Explore the house or replay any game.');
    }
    const target=!logs?wood.pos:next||dinner.pos;
    setObjective(!logs ? 'Christmas dinner at Kylie’s · Collect firewood by the front door.'
      : next ? next.goal : 'Dinner’s ready! Call everyone to the dining room.');
    path=route(player,target);
    reroute=0;
  }
  mission();
  const canReach=(a,b)=>followCam.clearance(a.x,a.z,b.x-a.x,b.z-a.z,1,true)===1;
  const api={
    update(dt) {
      time+=dt;
      for (const [i,person] of guests.entries()) {
        person.animateIdle(time+i,dt);
        person.nameTag.visible=!served&&!games.active;
      }
      games.update(dt);
      if(games.active) return;
      const onStairs=walk(dt);
      const near=onStairs?null:interactions.nearest(pos,canReach);
      prompt.classList.toggle('hidden',!near);
      if(near) prompt.textContent=input.actionKey+' · '+near.label;
      reroute-=dt;
      if(onStairs) {
        guide.clear();
        reroute=0;
      } else if(path && reroute<=0) {
        const p=path(pos);
        guide.setTarget(p.x,p.z);
        reroute=.18;
      }
      guide.update(dt,pos);
      if(input.consumeInteract() && near) near.action();
    },
    dispose() {
      games.dispose();
      guide.clear();
      guide.edgeEl.remove();
    },
  };
  window.__sceneHooks={interactions,player,christian:hero,followCam,guide,scene};
  return api;
}
