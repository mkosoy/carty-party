import * as THREE from 'three';
import { makePerson, playerIdentity } from '../engine/character.js';
import { PlayerController, GuideMarker, Interactions, setObjective, showObjective } from '../engine/core.js';
import { sfxChime } from '../engine/sfx.js';
import { CasaCamera } from './casaCamera.js';
import { buildChristianHome, stairs, tv } from './christianHome.js';
import { approachHeight } from './christianExterior.js';
import { piano } from './christianRooms.js';
import { familyDog } from './christianDog.js';
import { musicChallenge } from './christianMusic.js';
import { houseRoute } from './houseRoute.js';

const {front,rear,rise}=stairs;
const onSteps=(x,z)=>x<0 && x>-2.25 && z<front && z>rear;
const groundPath=[
  [-14,6],[0,5],[16,5],[0,-1.32],[-2.96,-1.32],[-3.6,-2.2],[-5.19,-2.2],
  [-5.19,-5.75],[-7.31,-5.79],[1.1,-1.5],[1.1,-5.6],[1.1,-7.98],[1.1,-9.53],
  [-1.12,-9.53],[-3,-9.53],[-5,-9.53],[-4,-11.9],[1,-14],[3.84,-1.5],[3.84,-5.65],
  [9.98,-5.6],[11.94,-5.6],[11,-8.23],[5.06,-8.18],[5.06,-11.58],[8.94,-11.6],
  [10.96,-11.72],[10.96,-14.64],[13,-14.4],
];
const basementPath=[
  [-8,-2.58],[-5.5,-1.31],[-5.5,-4.3],[-4,-5.1],[-4,-1.27],[-1.12,-1.27],
  [1,-1.85],[5.94,-2.2],[7.53,-2.2],[7,-5.92],[7,-8.1],[12.6,-8.1],[12.6,-3],
  [-1,-8.8],[-4,-8.8],[-7.35,-8.8],[-7.37,-14.85],[-4,-14.85],
];

export function christianhouseScene(game) {
  const {scene,camera,faces,input,dialogue}=game;
  scene.background=new THREE.Color(0xafc6d4);
  scene.fog=new THREE.Fog(0xd0d5d8,24,64);
  scene.add(new THREE.AmbientLight(0xfff2de,1.18));
  const {floors,outside,door}=buildChristianHome(scene);
  const ground=floors[0].group;
  for(const [x,z,intensity=7] of [[-7,-3.75],[7,-3.4],[7,-12.7],[-6,-11.5],
    [-9.4,-1.5,3],[2,-4.3,2],[12.5,-4,5],[.2,1,3]]) {
    const light=new THREE.PointLight(0xffcf9a,intensity,6);
    light.position.set(x,2.66,z);
    ground.add(light);
  }

  const hero=makePerson({photo:faces.christian,...playerIdentity(faces)});
  const pos=hero.group.position;
  pos.set(0,0,16.8);
  hero.group.rotation.y=Math.PI;
  scene.add(hero.group);
  const player=new PlayerController(hero,input,floors[0].bounds);
  const followCam=new CasaCamera(camera,player.bounds,[{l:-11,r:15,n:-16,s:0}]);
  followCam.snap(pos,Math.PI);
  const guide=new GuideMarker(scene);
  const interactions=new Interactions(scene);
  const prompt=document.getElementById('interact-prompt');
  let level=0, elevation=0, flight=null, destination=null;
  let learned=false, won=false, time=0, path, reroute=0, speaker=null;

  function station(level,x,z,radius,label,action) {
    return interactions.add({level,pos:new THREE.Vector3(x,level*rise,z),radius,label,action,noSparkle:true});
  }
  function guest(name,photo,top,x,z,yaw,lines) {
    const person=makePerson({photo,top,name,outfit:'sweater',bottom:0x282631});
    person.group.position.set(x,0,z);
    person.group.rotation.y=yaw;
    ground.add(person.group);
    floors[0].bounds.push({minX:x-.2,maxX:x+.2,minZ:z-.2,maxZ:z+.2});
    station(0,x,z,1.96,'Talk to '+name,()=>{
      speaker=person;
      dialogue.play([{speaker:name,text:lines[won?2:learned?1:0]}]);
    });
    return person;
  }
  const guests=[
    guest('Meg','assets/faces2/meg.webp',0x781735,4.07,-3.09,-1.16,[
      'I can hear the piano from here. Will you play us something? It’s past the tree in the living room.',
      'There’s that tune! Take it downstairs and try the remix on the TV.',
      'You had us all tapping our feet upstairs. One more song?',
    ]),
    guest('Rico','assets/faces2/rico.webp',0x23334c,-6.48,-10.47,1.2,[
      'I’ve got the TV set up downstairs. Learn the tune at the piano first.',
      'See the white door across from my office? Go down the stairs, then turn left at the worktables.',
      'I think we just found our Christmas DJ.',
    ]),
  ];
  const pup=familyDog(ground);
  const pet=station(0,0,0,1.55,'Pet the dog',()=>{
    hero.group.rotation.y=Math.atan2(pet.pos.x-pos.x,pet.pos.z-pos.z);
    pup.pet();
    sfxChime();
    showObjective('You found the perfect ear scratch!',1900);
  });
  let wasVisible;
  const games=musicChallenge(game,basement=>{
    learned=true;
    if(basement) {
      won=true;
      try { localStorage.setItem('cp-done-christianhouse','1'); } catch { /* Storage can be disabled. */ }
    }
  },()=>{
    hero.group.visible=wasVisible;
    mission();
  });
  function play(basement) {
    if(basement && !learned) return showObjective('Learn the tune at the piano in the living room first.',2600);
    wasVisible=hero.group.visible;
    hero.group.visible=false;
    games.open(basement);
  }
  const keys=station(0,piano.x+1.3,piano.z+1.34,1.65,'Play piano',()=>play(false));
  const screen=station(-1,tv.x,tv.z-1.52,1.48,'Play basement remix',()=>play(true));
  function climb(up) {
    destination=up?rear-1.65:front+1.65;
    followCam.snap(pos,up?Math.PI:0);
  }
  station(0,stairs.x,front+.36,1.03,'Go upstairs',()=>climb(true));
  const down=station(0,stairs.x,rear-.46,1.08,'Go to basement',()=>climb(false));
  const back=station(-1,stairs.x,front+.36,1.03,'Return upstairs',()=>climb(true));
  const landing=station(1,stairs.x,rear-.46,1.08,'Go downstairs',()=>climb(false));

  function mission() {
    for(const item of interactions.items) item.hidden=item.level!==level;
    reroute=0;
    guide.clear();
    path=null;
    if(won) return setObjective('Christian’s Game complete · Explore the house or replay either song.');
    let goal=learned?down:keys;
    let message=learned?'Past the console, turn left for the basement stairs.':'Christian’s Game · Learn the tune at the living room piano.';
    let waypoints=groundPath;
    if(level===1) {
      goal=landing;
      message='Walk down the stairs to the foyer.';
      waypoints=[[1,-8.69]];
    } else if(level===-1) {
      goal=learned?screen:back;
      message=learned?'Turn left past the worktables and play the remix on the TV.':'Head upstairs to the living room piano.';
      waypoints=basementPath;
    }
    setObjective(message);
    path=houseRoute(player,goal.pos,waypoints,onSteps);
  }
  mission();

  function assist() {
    if(destination===null) return null;
    const axes=input.axes(),dx=stairs.x-pos.x,dz=destination-pos.z;
    if(Math.hypot(axes.x,axes.z)>.05 || input.consumeEscape() || Math.abs(dz)<.08) {
      destination=null;
      player.vel.set(0,0,0);
      return null;
    }
    if(Math.abs(dx)>.065) return {x:THREE.MathUtils.clamp(dx*4,-1,1),z:0};
    return {x:0,z:THREE.MathUtils.clamp(dz*3,-1,1)};
  }

  function walk(dt) {
    const direction=assist();
    const slow=direction || flight!==null;
    player.speed=slow?2.45:4.1;
    if(slow) input.consumeJump();
    pos.y-=elevation;
    const previous=pos.z;
    player.update(dt,direction);
    // Both flights share a footprint. Remember which threshold was crossed
    // even if the player reverses direction halfway along the runner.
    if(onSteps(pos.x,pos.z)) {
      if(flight===null) flight=previous>=front?level:level-1;
    } else flight=null;
    const fraction=flight===null?0:(front-pos.z)/(front-rear);
    elevation=flight===null?level*rise:(flight+fraction)*rise;
    const next=Math.round(elevation/rise);
    if(!next && pos.z>0) elevation=approachHeight(pos.x,pos.z);
    if(next!==level) {
      level=next;
      player.bounds=followCam.bounds=floors[level].bounds;
      window.__playerBounds=player.bounds;
      mission();
    }
    followCam.update(dt,pos);
    pos.y+=elevation;
    camera.position.y+=elevation;
    followCam.aim.y+=elevation;
    // Keep the roofline in view on the approach, easing down to the doorway.
    if(pos.z>5 && camera.position.z>pos.z) {
      followCam.aim.y+=1.05*THREE.MathUtils.smoothstep(pos.z,5,16);
      camera.lookAt(followCam.aim);
    }
    if(flight!==null) {
      const blend=THREE.MathUtils.smoothstep(Math.min(fraction,1-fraction),0,.17);
      const dx=-Math.sin(followCam.yaw),dz=Math.cos(followCam.yaw);
      camera.position.lerp(new THREE.Vector3(pos.x+dx*.15,pos.y+1.64,pos.z+dz*.15),blend);
      followCam.aim.lerp(new THREE.Vector3(pos.x-dx*2,pos.y+1.51+dz*1.14,pos.z-dz*2),blend);
      camera.lookAt(followCam.aim);
      window.__camDistXZ=Math.hypot(pos.x-camera.position.x,pos.z-camera.position.z);
    }
    player.updateVisibility(false);
    outside.visible=level===0 && (pos.z>-4.6 || camera.position.z>-.4);
    floors[1].group.visible=level>=0 && pos.z<0;
    floors[-1].group.visible=level===-1 || flight===-1 || (level===0 && pos.z<-5);
    ground.visible=level>=0 || flight!==null || Math.abs(pos.x)<3;
    const open=level===0 && Math.hypot(pos.x,pos.z)<3.95;
    door.rotation.y=THREE.MathUtils.damp(door.rotation.y,open?-Math.PI/2:0,9,dt);
  }

  const canReach=(a,b)=>followCam.clearance(a.x,a.z,b.x-a.x,b.z-a.z,1,true)===1;
  window.__sceneHooks={interactions,player,christian:hero,followCam,guide,scene};
  return {
    update(dt) {
      time+=dt;
      for(const person of guests) {
        person.animateIdle(time,dt);
        person.nameTag.visible=!games.active && !speaker && level===0;
      }
      pup.update(dt,time,pos);
      pet.pos.copy(pup.dog.position);
      games.update(dt,time);
      if(games.active) return;
      if(speaker) {
        if(dialogue.active) {
          followCam.frameSpeaker(speaker.group,pos,guests);
          player.updateVisibility(false);
          return;
        }
        speaker=null;
        input.clear();
      }
      walk(dt);
      if(level===0 && pup.petTime>0 && pos.distanceTo(pet.pos)<1.56) {
        const bend=Math.sin(Math.PI*pup.petTime/1.2);
        hero.torso.rotation.x=.78*bend;
        hero.armR.rotation.x=.33*bend+.13*Math.sin(time*18);
      }
      const busy=flight!==null || destination!==null;
      const near=busy?null:interactions.nearest(pos,canReach);
      prompt.classList.toggle('hidden',!near);
      if(near) prompt.textContent=input.actionKey+' · '+near.label;
      reroute-=dt;
      if(busy) {
        guide.clear();
        reroute=0;
      } else if(path && reroute<=0) {
        const point=path(pos);
        guide.setTarget(point.x,point.z,elevation);
        reroute=.16;
      }
      guide.update(dt,pos);
      if(input.consumeInteract() && near) {
        input.reset();
        player.vel.set(0,0,0);
        prompt.classList.add('hidden');
        guide.clear();
        guide.update(0,pos);
        near.action();
      }
    },
    dispose() {
      games.dispose();
      guide.clear();
      guide.edgeEl.remove();
    },
  };
}
