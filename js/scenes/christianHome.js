import * as THREE from 'three';
import { interior } from './interiors.js';
import { exterior } from './christianExterior.js';
import { books, desk, finishes, mainRooms, sofa, windowBay } from './christianRooms.js';

export const stairs={x:-1.125,front:-2.36,rear:-7.5,rise:3.66};
export const tv={x:10,z:-.62};
const sage=0xc7d4c8, ebony=0x221f21;

function stairwell(k,lower) {
  const {box,cyl,rail,ivory,pile}=k;
  const {x,front,rear,rise}=stairs;
  const steps=15,run=(front-rear)/steps,step=rise/steps;
  const z=(front+rear)/2;
  for(let i=0;i<steps;i++) {
    const y=(i+1)*step,v=front-(i+.5)*run;
    box(x,y-step/2,v,2.15,step,run+.003,ivory);
    box(x,y-.027,v,2.17,.054,run+.033,lower?pile:ebony);
    box(x,y-step/2+.021,v+.018,lower?2.09:1.47,step+.013,run+.041,pile,.018);
    if(!lower && i<8) {
      for(const off of [-.075,.075]) {
        cyl(-.11,y+.54,v+off,.026,1.08,ivory);
        cyl(-.11,y+.18,v+off,.046,.36,ivory);
      }
    }
  }
  const angle=Math.atan2(rise,front-rear);
  box(x,rise/2-.181,z,2.19,.15,Math.hypot(rise,front-rear),ivory).rotation.x=angle;
  const side=lower?-2.06:-.15;
  rail([side,1.22,front],[side,rise+1.22,rear],.065,lower?0x85522f:ebony);
  if(!lower) {
    cyl(-.11,.67,front,.084,1.34,ebony);
    box(-.043,2.6,-6.32,.14,5.2,2.36,0xe8e1d5);
    for(let i=0;i<8;i++) {
      const h=(i+1)*step;
      box(-.043,h/2,front-(i+.5)*run,.14,h,run+.002,ivory);
    }
    for(let i=0;i<4;i++) {
      const v=front-(i+.5)*1.25;
      const y=1.17+(front-v)*Math.tan(angle);
      for(const s of [-1,1]) {
        box(-2.134,y+s*.54,v,.046,.045,1.41,ivory).rotation.x=angle;
        box(-2.134,y+s*.4,v-s*.56,.046,1.08,.044,ivory);
      }
    }
  }
}

function upperLanding(k) {
  const {wall,box,ivory,block}=k;
  wall(-2.25,-6.36,.16,8.06);
  wall(3.2,-6.36,.16,8.06);
  wall(.48,-10.37,5.46,.16);
  wall(.48,-2.34,5.46,.16);
  box(.48,3.47,-6.36,5.51,.16,8.16,ivory);
  box(1.6,-.1,-4.93,3.2,.2,5.14,k.pile);
  box(.48,-.1,-8.95,5.46,.2,2.9,k.pile);
  box(.02,.51,-4.94,.12,1.02,5.13,ivory);
  box(.02,1.03,-4.94,.155,.092,5.13,ebony);
  block(.02,-4.94,.15,5.13,true,true);
  k.picture(-1.05,1.96,-10.2,1.56,1.29,'christian-print.webp');
  k.picture(3.02,1.96,-5.77,2.22,1.61,'christian-flowers.webp',-Math.PI/2);
  k.fixture(.93,-8.92);
}

function gym(k) {
  const {box,rail,cyl,block,oval}=k;
  desk(k,-7.58,-.69,Math.PI);
  sofa(k,-3.94,-2.61,1,2.55,0x88523a,k.linen);
  sofa(k,-10.1,-7.56,3,Math.PI/2,0x846c5f,k.linen);
  k.picture(-7.58,2.36,-.17,1.44,.98,'christian-landscape.webp',Math.PI);
  windowBay(k,-7.17,-15.86,0,3.66,true);
  for(const z of [-6.8,-9.58]) {
    box(-10.88,2.61,z,.14,.91,1.71,k.ivory);
    box(-10.79,2.61,z,.06,.74,1.54,k.sky);
  }
  // Cable machine, padded bench, free weights and stationary bike.
  const steel=0x89909a;
  for(const x of [-9.96,-8.66]) {
    cyl(x,1.32,-12.94,.07,2.61,steel);
    box(x,.09,-12.19,.18,.14,2.19,steel);
    rail([x,2.51,-12.94],[x,2.34,-11.69],.048,steel);
    rail([x,2.34,-11.69],[x,1.74,-11.69],.017,ebony);
    cyl(x,1.73,-11.69,.046,.48,ebony).rotation.z=Math.PI/2;
  }
  box(-9.31,2.58,-12.94,1.58,.13,.23,steel);
  for(let i=0;i<10;i++) box(-9.31,.17+i*.086,-12.94,.92,.071,.32,ebony);
  box(-9.31,1.16,-12.51,.63,1.38,.21,ebony,.085).rotation.x=-.21;
  box(-9.31,.54,-11.98,.72,.17,.97,ebony,.074);
  cyl(-9.31,.25,-12,.092,.5,steel);
  block(-9.31,-12.21,1.86,2.26,true);
  for(const z of [-10.74,-9.36]) {
    box(-5.74,.075,z,.96,.14,.14,ebony);
    rail([-5.74,.12,z],[-5.74,.91,-10.2],.077,steel);
  }
  cyl(-5.74,.51,-10.61,.47,.19,ebony).rotation.z=Math.PI/2;
  cyl(-5.74,.92,-9.64,.056,.76,steel);
  oval(-5.74,1.29,-9.64,.51,.16,.54,ebony);
  rail([-5.74,.81,-10.51],[-5.74,1.76,-10.73],.043,ebony);
  box(-5.74,1.76,-10.73,.94,.58,.087,ebony);
  box(-5.74,1.76,-10.677,.83,.49,.047,0x3b4145);
  block(-5.74,-10.09,1,1.82,true);
  for(let i=0;i<4;i++) {
    const x=-8.19+i*.59;
    cyl(x,.16,-10.23,.04,.49,steel).rotation.x=Math.PI/2;
    for(const s of [-1,1]) cyl(x,.16,-10.23+.21*s,.154,.14,ebony).rotation.x=Math.PI/2;
  }
  block(-7.31,-10.23,2.17,.61);
}

function basement(k) {
  const {box,wall,block,ivory,cyl}=k;
  box(2,-.101,-8,26,.2,16,k.pile);
  for(const x of [-11,15]) wall(x,-8,.16,16,sage);
  for(const z of [-16,0]) wall(2,z,26,.16,sage);
  wall(-.03,-4.93,.15,5.14,sage);
  wall(-2.25,-5.98,.15,3.04,sage);
  block(-2.25,-3.41,.14,2.12,true,true);
  for(let i=0;i<7;i++) cyl(-2.25,.59,-2.43-i*.31,.035,1.18,ivory);
  box(-2.25,1.22,-3.43,.14,.095,2.21,0x875231);
  wall(-1.11,-7.54,2.23,.16,sage);
  // Paths split at the foot of the flight. The low bulkhead runs into the TV room.
  box(2,3.24,-6.74,26,.39,.98,ivory);
  gym(k);
  box(3.06,.86,-.62,4.83,.13,1.06,ivory);
  for(const x of [.94,3,5.14]) {
    box(x,.42,-.62,.17,.86,.91,ebony);
    for(let i=0;i<4;i++) box(x,.965+i*.07,-.67,.58,.065,.42,i%2?0x394965:0xa6624f);
  }
  block(3.06,-.62,4.83,1.06);
  k.picture(2.74,2.06,-.178,1.36,1.21,'christian-port.webp',Math.PI);
  for(const x of [5.46,13.64]) {
    cyl(x,1.6,-6.74,.166,3.21,ivory);
    block(x,-6.74,.38,.38,true,true);
  }
  const {x,z}=tv;
  for(const s of [-1,1]) books(k,x+s*2.55,-.48,1.68,4,Math.PI);
  box(x,.5,z,3.51,.99,.94,ivory);
  for(let i=0;i<4;i++) box(x-1.24+i*.82,.54,z-.48,.73,.69,.043,0x555454);
  box(x,2.98,-.41,3.51,.62,.61,ivory);
  for(let i=0;i<35;i++) box(x-1.6+i*.094,2.98,-.74,.076,.49,.27,i%2?ebony:0x865a4f);
  box(x,1.81,z,2.86,1.58,.16,ebony);
  box(x,1.81,z-.095,2.78,1.49,.04,0x182438);
  block(x,z,3.52,1.05,true);
  sofa(k,9.84,-5.74,4,0,k.linen,0x628286);
  sofa(k,13.86,-3.68,3,-Math.PI/2,k.linen,0x98624b);
  sofa(k,13.95,-1.41,1,-2.14,0xb59c86,k.linen);
  k.picture(14.84,2.1,-4.21,1.71,1.19,'christian-landscape.webp',-Math.PI/2);
  box(9.97,.38,-3.48,2.56,.66,1.47,k.linen,.14);
  block(9.97,-3.48,2.56,1.47);
  for(let i=0;i<3;i++) box(9.59,.75+i*.073,-3.48,.61,.065,.43,i%2?ivory:0x544e50);
  box(9.88,.49,-6.91,3.57,.98,.6,k.wood);
  block(9.88,-6.91,3.57,.6);
  for(const u of [8.77,9.88,10.99]) k.picture(u,1.26,-6.98,.51,.41,'christian-print.webp',Math.PI);
  windowBay(k,8.42,-15.86,0,1.69,true);
  books(k,14.51,-11.82,3.06,5,-Math.PI/2);
  box(9.04,.013,-13.55,6,.019,4.54,0xab9f91);
  for(const x of [-8,-4,3,7,10,13]) for(const v of [-3.4,-8.83,-13.83]) cyl(x,3.423,v,.139,.035,k.glow);
  k.fixture(-6.87,-6.02);
  k.fixture(9.17,-3.61);
}

export function buildChristianHome(scene) {
  const surfaces=finishes();
  const floors=[];
  function level(index) {
    const group=new THREE.Group(),bounds=[];
    group.position.y=index*stairs.rise;
    scene.add(group);
    const k=Object.assign(interior(group,bounds),surfaces);
    floors[index]={group,bounds};
    return k;
  }
  const ground=level(0),upper=level(1),lower=level(-1);
  const outside=new THREE.Group();
  scene.add(outside);
  const door=exterior(outside,floors[0].bounds);
  floors[0].group.add(door);
  // Both horizontal slabs leave the same rectangular opening above the runner.
  for(const [x,z,w,d] of [[-6.625,-8,8.75,16],[7.5,-8,15,16],[-1.125,-1.18,2.25,2.36],[-1.125,-11.75,2.25,8.5]]) {
    ground.box(x,-.105,z,w,.21,d,surfaces.floor);
    lower.box(x,3.402,z,w,.084,d,ground.ivory);
    ground.box(x,3.54,z,w,.18,d,ground.ivory);
  }
  mainRooms(ground);
  ground.block(-.04,-4.93,.15,5.14,true,true);
  ground.box(-.12,1.31,-8.09,.095,2.62,1.16,ground.ivory);
  ground.oval(-.22,1.07,-8.52,.16,.13,.13,ground.brass);
  ground.block(-.12,-8.09,.1,1.16,true,true);
  ground.box(-1.1,3.12,-7.49,2.14,.68,.17,ground.ivory);
  stairwell(ground,false);
  upperLanding(upper);
  basement(lower);
  stairwell(lower,true);
  for(const k of [ground,upper,lower]) k.bake();
  return {floors,outside,door};
}
