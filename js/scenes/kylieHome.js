import * as THREE from 'three';
import { interior } from './interiors.js';
import { surface } from '../engine/finish.js';
import { holidayWagon } from './wagon.js';
import { kitchen } from './kylieKitchen.js';

const fir = 0x174534, cranberry = 0x932332, honey = 0x98522e, ink = 0x202334;
const steel = new THREE.MeshStandardMaterial({color:0xa9b4c2, roughness:.3, metalness:.73});
export const stairs = {left:-2.77,right:-.78,foot:-2.35,head:-6.51,rise:3.64,steps:16};
// Looking in from the street, -Z is the back yard and +X is the kitchen.
export const hearth = {x:-3.77, z:-5.65};
export const diningTable = {x:-.625, z:-13.35, spacing:1.15, seatOffset:.97};
const diningDoor=[-10.94,-8.91], foyerDoor=[-2.31,-.31], kitchenDoor=[-10.56,-8.77];

function mapped(name, x, y, tint = 0xffffff, roughness = .78) {
  return new THREE.MeshStandardMaterial({map:surface(name,x,y),color:tint,roughness});
}

function yardWindow() {
  const map = new THREE.TextureLoader().load('assets/kylie-yard.webp');
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({map, color:new THREE.Color(1.65,1.56,1.38)});
}

// Looking north from the walk, the two dormers sit over the living room
// and den. The connector runs east to the smaller gable and long low wing.
function grounds(group, roofGroup, bounds) {
  const kit = interior(group,bounds);
  const attic = interior(roofGroup,bounds);
  const {box,cyl,oval,rail,ivory,block,glow,wood} = kit;
  const brick = mapped('painted_brick',6,1.2);
  const shingles = mapped('slate',6,2.5);
  const roofEdge = 0x343449;
  const pane = new THREE.MeshStandardMaterial({color:0x293748,roughness:.14,metalness:.48});
  function windows(x,y,z,w=1.55,h=1.85,box=kit.box) {
    box(x,y,z,w+.13,h+.16,.14,ivory);
    box(x,y,z+.08,w,h,.06,pane);
    for (let i=-1;i<=1;i++) box(x+i*w/4,y,z+.12,.035,h,.03,ivory);
    for (let i=-2;i<=2;i++) box(x,y+i*h/6,z+.12,w,.033,.03,ivory);
    for (const side of [-1,1]) {
      const edge = x+side*(w/2+.27);
      box(edge,y,z,.39,h+.1,.12,ink);
      for (let i=0;i<13;i++) box(edge,y+(i/12-.5)*h,z+.07,.35,.032,.04,roofEdge);
    }
    box(x,y-h/2-.08,z+.12,w+.28,.12,.32,ivory);
  }
  function roof(x,z,w,d,y,rise,frontGable=false) {
    const {box,rail}=attic;
    const run = (frontGable ? w : d)/2 + .28;
    const length = (frontGable ? d : w) + .55;
    const angle = Math.atan2(rise,run);
    const slope = Math.hypot(rise,run);
    for (const sign of [-1,1]) {
      const dx = frontGable ? sign : 0, dz = frontGable ? 0 : sign;
      const panel = box(x+dx*run/2,y+rise/2,z+dz*run/2,
        frontGable?slope:length,.16,frontGable?length:slope,shingles);
      panel.rotation.x = dz*angle;
      panel.rotation.z = -dx*angle;
      box(x+dx*run,y-.08,z+dz*run,frontGable?.15:length,.23,frontGable?length:.15,ivory);
      if (frontGable) rail([x,y+rise,z+d/2+.25],[x+sign*run,y,z+d/2+.25],.09,ivory);
    }
    // Shingle courses taper to the ridge.
    for(let i=0;i<20;i++) {
      const span = (1-(i+.96)/20)*(frontGable?w:d);
      box(x,y+rise*(i+.5)/20,z,frontGable?span:w,rise/20+.003,frontGable?d:span,ivory);
    }
  }
  box(3,-.16,12,105,.2,108,mapped('turf',32,32,0xaca46c));
  box(15,-.055,27,7,.1,55,mapped('asphalt_02',3,18));
  const {car}=holidayWagon(0xf2f0e9);
  car.position.set(13.56,0,8.48);
  group.add(car);
  block(13.56,8.48,1.98,4.42,true);
  const stone = mapped('flagstone',1,1,0xc5c6c9);
  const path = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0,0,.25),
    new THREE.Vector3(.8,0,8.5),new THREE.Vector3(12.6,0,13.8));
  for (let i=0;i<21;i++) {
    const p = path.getPointAt(i/21), dir = path.getTangentAt(i/21);
    box(p.x,-.03,p.z,1.74,.1,.81,stone).rotation.y = Math.atan2(dir.x,dir.z);
  }
  for(const side of [-1,1]) {
    box(5.1*side,1.72,.09,7.8,3.44,.1,brick);
    windows(side<0?-6.37:5.5,1.82,.22,2.7,1.93);
    box(side*1.22,1.38,.2,.22,2.76,.4,ivory);
    box(side*1.61,2.12,.4,.23,.43,.23,glow);
    box(side*1.61,2.38,.4,.34,.1,.34,ink);
  }
  box(-9.5,1.72,.09,1,3.44,.1,brick);
  roof(-.5,-6.5,19,13,3.45,4.4);
  for (const x of [-5.1,5.1]) {
    attic.box(x,4.95,-2.7,2.18,2.24,3.5,ivory);
    roof(x,-2.7,2.18,3.5,6,.98,true);
    windows(x,5.26,-.9,1.25,1.42,attic.box);
  }
  attic.box(-3.1,5.34,hearth.z,1.05,5.2,.96,brick);
  attic.box(-3.1,8,hearth.z,1.23,.22,1.12,roofEdge);
  box(18,1.65,-4.4,18,3.3,7.6,brick);
  roof(18,-4.4,18,7.6,3.28,2.1);
  box(14,1.73,-3.72,6,3.46,8.8,ivory);
  roof(14,-3.72,6,8.8,3.44,2.48,true);
  windows(14,4.42,.78,1.3,.7);
  for (const x of [12.4,15.6]) windows(x,1.8,.78,1.12,1.66);
  for (const x of [21.4,25]) windows(x,1.69,-.5);
  for (const x of [10,18.6]) {
    box(x,1.23,-.5,1.42,2.46,.2,cranberry);
    box(x,2.57,-.5,1.65,.15,.32,ivory);
  }
  block(18,-3.8,18,9.25,true,true);
  // Wreath, red ribbon, two lanterns and the log cradle.
  rail([-1.55,2.91,.28],[1.55,2.91,.28],.15,fir);
  for(let i=0;i<28;i++) {
    const a=i*Math.PI/14;
    oval(.42*Math.cos(a),3+.42*Math.sin(a),.4,.25,.25,.22,i%4 ? fir : cranberry);
    oval((i-13.5)*.11,2.93,.44,.075,.075,.075,glow);
  }
  for(const x of [1.98,3.36]) box(x,.5,.97,.09,1,.82,ink);
  box(2.67,.12,.97,1.46,.18,.82,ink);
  for(let i=0;i<9;i++) {
    const x=2.18+(i%3)*.48,y=.39+Math.floor(i/3)*.37;
    cyl(x,y,1,.23,.81,wood).rotation.x=Math.PI/2;
    cyl(x,y,1.415,.186,.02,0xd69b60).rotation.x=Math.PI/2;
  }
  block(2.67,1,1.54,.9);
  for (let i=0;i<26;i++) {
    const x=i*1.37-8.5;
    if ((x>-2.4 && x<3.9) || (x>17.6&&x<19.6)) continue;
    oval(x,.44,1.01,1.56,.99,1.26,fir);
    for(let j=0;j<6;j++) oval(x+.57*Math.sin(j),.8+.08*Math.cos(j*3),1+.45*Math.cos(j),.61,.49,.57,0x365439);
    block(x,1,1.28,1.24);
  }
  const foliage = new THREE.TextureLoader().load('assets/pine.webp');
  foliage.colorSpace=THREE.SRGBColorSpace;
  const pine = new THREE.MeshStandardMaterial({map:foliage,alphaTest:.45,side:THREE.DoubleSide});
  for(let i=0;i<38;i++) {
    const x = i<22 ? i*2.65-27 : i%2 ? 31 : -16;
    const z = i<22 ? -19-4*Math.sin(i) : i*2-49;
    const h = 12+Math.sin(i*5)*4;
    for(const angle of [0,Math.PI/2]) kit.panel(x,h/2-.3,z,h*.66,h,pine).rotation.y=angle;
  }
  const bark=mapped('bark',2,5);
  for (const [x,z] of [[-10,5],[-15,13],[19,24],[19,16],[26,3],[-6,23]]) {
    cyl(x,4.2,z,.22,8.4,bark,.47);
    block(x,z,.83,.83,true);
    for(let i=0;i<14;i++) {
      const start=[x,4+i*.3,z];
      const end=[x+Math.sin(i*2.4)*3.2,7+i*.42,z+Math.cos(i*2.4)*3.2];
      rail(start,end,.094,0x43302b);
      for(let j=-1;j<=1;j++) rail(end,[end[0]+j*1.6,end[1]+2,end[2]+Math.cos(i+j)*1.9],.036,0x43302b);
    }
  }
  block(0,27,70,1);
  block(-16,0,1,56);
  block(29,0,1,56);
  // Close off the sides of the lawn at the front facade.
  block(-12.5,0,5,.3,true,true);
  block(28,0,2,.3,true,true);
  kit.bake();
  attic.bake();
}

function windowFrame(kit,x,z,glass,side=false,blinds=false) {
  const {box,ivory}=kit;
  function part(dx,y,w,h,d,m) {
    if (side) box(x,y,z+dx,d,h,w,m);
    else box(x+dx,y,z,w,h,d,m);
  }
  part(0,1.83,2.1,1.96,.04,glass);
  for(const dx of [-1.1,0,1.1]) part(dx,1.83,.075,2.12,.17,ivory);
  for(const y of [.83,1.83,2.83]) part(0,y,2.31,.09,.17,ivory);
  if(blinds) {
    part(0,2.86,2.31,.09,.2,0x56352a);
    for(let i=0;i<24;i++) part(0,2.78-.08*i,2.17,.027,.19,0xe6dece);
    for(const dx of [-.81,.81]) part(dx,1.84,.014,1.98,.2,0x867769);
  } else {
    for(let i=0;i<8;i++) part(0,2.86-.079*i,2.22,.046,.19,honey);
  }
  part(0,.77,2.45,.09,.36,ivory);
}

function tree(kit,x,z) {
  const {oval,cyl,box,brass,glow}=kit;
  cyl(x,.14,z,.95,.08,cranberry);
  cyl(x,.39,z,.13,.67,honey);
  const lights=[0xff2c14,0xffc92e,0x14cd89,0x478fff].map(color=>
    new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(3)}));
  for(let i=0;i<8;i++) {
    const r=.94-.1*i, y=.43+.305*i;
    cyl(x,y+.32,z,.016,.74,i%2 ? fir : 0x1e583a,r);
    for(let j=0;j<13;j++) {
      const a=j*2*Math.PI/13+i*.86;
      const dx=Math.sin(a)*r,dz=Math.cos(a)*r;
      oval(x+dx*.79,y,z+dz*.79,r*.48,.31,r*.49,i%2 ? fir : 0x1e583a);
      oval(x+dx,y+.02,z+dz,.084,.087,.084,lights[(j+i)%4]);
      oval(x+dx*.87,y+.13,z+dz*.87,.099,.108,.099,j%2?cranberry:brass);
    }
  }
  for(let i=0;i<4;i++) box(x,3.1,z,.09,.57,.12,glow).rotation.z=i*Math.PI/4;
  for(let i=0;i<4;i++) {
    const px=x+.53*Math.sin(i*1.8),pz=z+.68*Math.cos(i*1.8);
    box(px,.22,pz,.49,.39,.44,i%2?cranberry:fir);
    box(px,.22,pz,.08,.405,.46,brass);
  }
  kit.block(x,z,1.57,1.57,true);
}

function keepsake(name,cutout=false) {
  const map=new THREE.TextureLoader().load('assets/kylie-'+name+'.webp');
  map.colorSpace=THREE.SRGBColorSpace;
  if(!cutout) map.name='weave';
  return new THREE.MeshStandardMaterial({map,roughness:.88,alphaTest:cutout ? .55 : 0});
}

function fireplace(k) {
  const {box,oval,rail,ivory,glow,block,brass,linen}=k;
  const {x,z}=hearth;
  const tile=keepsake('tile');
  tile.map.name='hearth';
  tile.map.wrapS=tile.map.wrapT=THREE.RepeatWrapping;
  tile.map.repeat.set(14,8);
  tile.roughness=.39;
  tile.color.setHex(0x96d3de);
  box(x+.66,1.04,z,.33,2.08,3,ivory);
  k.panel(x+.47,.96,z,2.42,1.39,tile).rotation.y=-Math.PI/2;
  box(x+.42,.82,z,.085,1.12,1.84,0x180d0e);
  box(x+.08,.135,z,1.13,.25,3.22,0x594544,.045);
  box(x+.31,1.91,z,.42,.34,3.21,ivory,.036);
  box(x+.31,2.08,z,.66,.09,3.43,ivory,.022);
  box(x+.31,1.69,z,.54,.11,3.08,ivory,.02);
  k.panel(x+.26,2.42,z,3.36,.61,keepsake('mantel',true)).rotation.y=-Math.PI/2;
  k.panel(x+.76,2.95,z,.93,.92,keepsake('wreath',true)).rotation.y=-Math.PI/2;
  for(let j=0;j<108;j++) {
    const u=z-1.62+j*.03,y=2.087-.194*Math.abs(Math.sin(j*Math.PI/18));
    oval(x-.04,y,u,.093,.104,.092,j%3?steel:brass);
    if(j%5===0) oval(x-.096,y,u,.041,.041,.041,glow);
  }
  for(const u of [z-1.26,z+1.26]) {
    box(x+.28,1,u,.39,1.78,.31,ivory,.024);
    for(let i=-2;i<=2;i++) box(x+.07,.92,u+i*.044,.032,1.28,.018,ivory);
    box(x+.05,1.49,u,.12,.55,.25,cranberry,.05);
    box(x+.05,1.74,u,.14,.14,.32,linen,.045);
    oval(x+.04,1.24,u+.075,.15,.25,.43,cranberry);
  }
  for(let i=0;i<4;i++) {
    const u=z-.74+i*.49;
    rail([x+.29,.26,u],[x-.14,.4,u],.026,ink);
  }
  rail([x-.04,.32,z-.93],[x-.04,.32,z+.94],.04,ink);
  block(x+.23,z,1.49,3.2,true);
}

function livingRoomEnds(k,glass) {
  const {box,cyl,oval,block,wood,brass,linen,glow}=k;
  windowFrame(k,-6.37,-.16,glass,false,true);
  tree(k,-4.74,-1.01);
  // The television cuts across the corner between the front and side windows.
  const yaw=3*Math.PI/4;
  function cabinet(dx,y,dz,w,h,d,m) {
    const x=-8.64+dx*Math.cos(yaw)+dz*Math.sin(yaw);
    const z=-1.36-dx*Math.sin(yaw)+dz*Math.cos(yaw);
    box(x,y,z,w,h,d,m,.02).rotation.y=yaw;
  }
  cabinet(0,.44,0,2.65,.74,.67,wood);
  for(const i of [-1,0,1]) {
    cabinet(i*.83,.44,.35,.74,.56,.04,i===0?ink:0x673721);
    cabinet(i*.83,.57,.39,.21,.032,.036,brass);
    block(-8.64-i*.59,-1.36-i*.59,1.05,1.05,true);
  }
  cabinet(0,.84,0,1.04,.07,.41,ink);
  cabinet(0,1.56,0,2.38,1.37,.11,ink);
  cabinet(0,1.56,.07,2.29,1.28,.03,0x1b2231);
  cyl(-9.52,1.21,-.51,.034,2.42,ink);
  cyl(-9.52,2.49,-.51,.31,.18,glow,.09);

  // Behind the second sofa, the desk faces the fireplace wall. The
  // printer and blue chair flank the opening into the dining room.
  box(-3.4,.51,-7.93,.79,1,1.07,wood,.04);
  for(let i=0;i<3;i++) {
    box(-3.81,.24+i*.29,-7.93,.05,.24,.98,honey);
    for(const dz of [-.31,.31]) oval(-3.86,.24+i*.29,-7.93+dz,.07,.073,.07,brass);
  }
  k.lamp(-3.38,-8.16,1.01);
  box(-3.52,1.04,-7.79,.43,.04,.34,linen);
  box(-3.34,.38,-8.66,.67,.76,.39,wood,.02);
  box(-3.34,.86,-8.66,.53,.2,.38,ink,.032);
  box(-3.34,.97,-8.66,.51,.04,.38,linen,.018);
  box(-4.39,.51,-8.53,.54,.12,.59,ink,.055);
  box(-4.66,.94,-8.53,.07,.28,.57,ink,.03);
  for(const dz of [-.24,.24]) for(const side of [-1,1]) {
    k.rail([-4.39+.24*side,.06,-8.53+dz],[-4.39-.24*side,.55,-8.53+dz],.021,steel);
  }
  block(-3.92,-8.24,1.82,1.3);
  windowFrame(k,-6.38,-12.82,glass,false,true);
  box(-6.34,.72,-12.31,2.15,.1,.78,wood,.032);
  for(const dx of [-.95,.95]) for(const dz of [-.27,.27]) cyl(-6.34+dx,.36,-12.31+dz,.045,.72,wood);
  block(-6.34,-12.31,2.16,.79);
  function plant(x,y,z,size,pot=true) {
    if(pot) cyl(x,y+.18*size,z,.24*size,.36*size,0x92583a,.16*size);
    const count=pot?17:7;
    for(let i=0;i<count;i++) {
      const angle=i*2.4;
      const r=size*(.12+i%3*.075);
      const leaf=oval(x+r*Math.sin(angle),y+size*(.48+i%5*.084),z+r*Math.cos(angle),
        .17*size,.48*size,.21*size,i%2?fir:0x427344);
      leaf.rotation.set(.91,angle,0,'YXZ');
    }
  }
  for(const dx of [-.69,0,.74]) plant(-6.34+dx,.77,-12.31,.67);
  plant(-5.01,0,-12.16,1.37);
  cyl(-9.12,.21,-12.03,.44,.42,0x92583a,.32);
  cyl(-9.12,1.28,-12.03,.083,1.9,wood);
  for(let i=0;i<11;i++) {
    const dx=.47*Math.cos(i*2.4),dz=.47*Math.sin(i*2.4);
    const y=1.48+.12*i;
    k.rail([-9.12,y-.42,-12.03],[-9.12+dx,y,-12.03+dz],.024,wood);
    plant(-9.12+dx,y-.27,-12.03+dz,.59,false);
  }
  block(-9.12,-12.03,1.28,1.25,true);
  const blue=0x293c56;
  box(-3.77,.49,-12.1,1.11,.49,1.04,blue,.14);
  box(-3.77,1.05,-12.53,1.16,1.39,.33,blue,.15);
  for(const dx of [-.49,.49]) box(-3.77+dx,.84,-12.1,.21,.34,1,blue,.1);
  box(-3.77,.77,-12.03,.88,.18,.87,linen,.08);
  block(-3.77,-12.1,1.26,1.15);
}

function lounge(k,glass) {
  const {box,cyl,wood,ivory,block,linen}=k;
  box(-6.425,.01,-6.5,7.02,.04,12.86,k.pile);
  livingRoomEnds(k,glass);
  fireplace(k);
  const z=hearth.z;
  for(const u of [-3.39,-9.07]) windowFrame(k,-9.84,u,glass,true,true);
  k.panel(-9.87,1.89,z,1.64,2.02,keepsake('tapestry')).rotation.y=Math.PI/2;
  const leather=new THREE.MeshStandardMaterial({color:0x642636,roughness:.4});
  for (const [x,u,h] of [[-9.24,z,.53],[-8.94,z+.99,.41]]) {
    cyl(x,.07,u,.39,.07,ink);
    cyl(x,.22,u,.058,.34,ink);
    box(x,h,u,.85,.26,.89,leather,.13);
    block(x,u,.91,.9);
  }
  box(-9.6,1.01,z,.26,1.24,.91,leather,.12).rotation.z=.17;
  box(-9.24,.7,z,.49,.13,.64,cranberry,.06);
  for(const dz of [-.49,.49]) box(-9.24,.79,z+dz,.83,.17,.18,leather,.08);

  const x=-5.89,sofa=0x77727b;
  for(const side of [1,-1]) {
    const u=z+(side>0?1.67:-1.89);
    const cushion=(dx,y,dz,w,h,d,m,r)=>box(x+dx,y,u-side*dz,w,h,d,m,r);
    cushion(0,.31,0,2.96,.48,1.05,sofa,.16);
    for(const i of [-1,0,1]) {
      cushion(i*.85,.89,-.34,.85,1,.34,sofa,.16);
      cushion(i*.85,.56,.1,.85,.25,.81,sofa,.1);
      if(i) cushion(i*.92,.92,.01,.6,.62,.32,i>0?linen:fir,.14).rotation.z=i*.19;
    }
    for(const dx of [-1.36,1.36]) cushion(dx,.57,0,.28,.76,1.08,sofa,.13);
    if(side<0) k.panel(x+.92,.92,u+.18,.59,.57,keepsake('kittens'));
    cushion(-.42,.81,.22,.88,.23,.79,0xbfdac4,.11);
    block(x,u,3,1.08);
  }
  box(x,.36,z,1.86,.56,1.15,wood,.07);
  const cloth=keepsake('tablecloth');
  cloth.map.wrapS=cloth.map.wrapT=THREE.RepeatWrapping;
  cloth.map.repeat.set(3,1);
  box(x,.67,z,2,.072,1.26,wood,.03);
  const top=k.panel(x,.708,z,2,1.26,cloth);
  top.rotation.x=-Math.PI/2;
  const uv=top.geometry.attributes.uv;
  for(let i=0;i<uv.count;i++) uv.setY(i,uv.getY(i)*5);
  for(const side of [-1,1]) {
    k.panel(x,.59,z+side*.631,2,.24,cloth).rotation.y=side>0?0:Math.PI;
    k.panel(x+side*1.001,.59,z,1.26,.24,cloth).rotation.y=side*Math.PI/2;
    box(x+.52,.717,z+side*.31,.68,.014,.43,cranberry);
    box(x+.52,.727,z+side*.31,.63,.01,.38,linen);
    box(x+.52,.736,z+side*.31,.05,.01,.39,cranberry);
  }
  box(x-.4,.75,z+.08,.55,.054,.37,steel);
  box(x-.4,.936,z-.11,.55,.38,.04,ink).rotation.x=-.18;
  box(x-.4,.94,z-.085,.51,.33,.01,0xa2b3d8).rotation.x=-.18;
  cyl(x+.05,.82,z+.18,.086,.18,ink);
  cyl(x+.08,.82,z-.21,.108,.21,ivory);
  block(x,z,2,1.26);
}

function foyer(k) {
  const {box,oval,rail,cyl,block,brass,linen}=k;
  const plush=[linen,ink,0xb27747];
  const {left,right,foot,head,rise,steps}=stairs;
  const tread=(foot-head)/steps;
  for(let i=0;i<steps;i++) {
    const z=foot-(i+.5)*tread,y=(i+1)*rise/steps;
    box((left+right)/2,y/2,z,right-left,y,tread,k.pile);
    cyl(right,y+.48,z,.033,.96,ink);
    oval(right,y+1,z,.19,.23,.31,fir);
    if (i%2) continue;
    const fur=plush[i/2%3];
    oval(-1.11,y+.18,z,.38,.4,.31,fur);
    oval(-1.11,y+.47,z,.39,.33,.31,fur);
    box(-1.11,y+.33,z,.42,.085,.34,cranberry,.04);
    for(const side of [-1,1]) {
      oval(-1.11+side*.14,y+.61,z,.135,.135,.12,fur);
      oval(-1.11+side*.08,y+.5,z+.15,.041,.041,.04,ink);
      oval(-1.11+side*.13,y+.06,z+.11,.14,.125,.15,fur);
    }
    oval(-1.11,y+.43,z+.16,.086,.065,.08,brass);
  }
  rail([right,1.22,foot-tread/2],[right,rise+1,head+tread/2],.067,k.wood);
  block((left+right)/2,head,right-left,.12,true,true);
  block(right-.09,(foot+head)/2,.43,foot-head,true,true);
  box(.32,.016,-3.81,1.53,.03,5.3,mapped('kilim',1,2));
  for (let i=0;i<3;i++) {
    box(1.45,1.68,-4.01-i*.83,.08,.67,.55,brass);
    box(1.4,1.68,-4.01-i*.83,.03,.54,.42,[fir,ink,cranberry][i]);
  }
  k.fixture(.11,-1.79);
  k.fixture(.53,-5.91);
}

function dining(k,glass) {
  const {box,oval,cyl,rail,block,brass,wood,linen,glow}=k;
  const {x,z,spacing}=diningTable;
  const blue=0x536b8e;
  // Wainscoting stops at both door jambs. Keep the bare floor across the
  // front of the rug clear from the living room through to the kitchen.
  const [north,south]=kitchenDoor;
  const middle=(north+south)/2;
  for(const [side,front,back] of [[-2.72,-7.11,diningDoor[1]],[-2.72,diningDoor[0],-16.79],
      [1.47,-7.11,south],[1.47,north,-16.79]]) {
    box(side,.59,(front+back)/2,.06,1.16,front-back,blue);
    box(side,.09,(front+back)/2,.09,.18,front-back,wood);
  }
  // Oak casing at the kitchen, white trim at the living room.
  for(const z of kitchenDoor) box(1.6,1.37,z,.34,2.74,.15,wood);
  box(1.6,2.79,middle,.34,.16,south-north+.19,wood);
  box(1.6,.013,middle,.28,.026,south-north,wood);
  box(1.45,.56,-11.36,.05,.22,.68,k.ivory);
  for(let i=0;i<5;i++) box(1.42,.48+i*.04,-11.36,.02,.018,.61,0xaaa298);
  box(-1.76,.53,-7.51,1.84,1.06,.72,wood,.045);
  for(const u of [-2.34,-1.76,-1.18]) {
    box(u,.54,-7.89,.54,.83,.046,honey);
    oval(u,.7,-7.94,.083,.083,.083,brass);
  }
  block(-1.76,-7.51,1.88,.8);
  k.lamp(-1.33,-7.51,1.06);
  // French doors behind the end chair.
  for(const dx of [-.76,.76]) {
    box(x+dx,1.55,-16.73,1.52,3.08,.12,wood);
    box(x+dx,1.56,-16.65,1.36,2.84,.035,glass);
    for(let i=0;i<5;i++) box(x+dx, .6+i*.48,-16.61,1.42,.033,.05,linen);
    box(x+dx,1.55,-16.61,.036,2.88,.05,linen);
    oval(x+dx*.2,1.25,-16.55,.076,.09,.13,brass);
  }
  for(const side of [-2.73,1.48]) windowFrame(k,side,-14.68,glass,true,true);
  box(x,.025,z,3.91,.04,5.63,mapped('kilim',1,1));
  box(x,.932,z,1.5,.16,3.63,wood,.07);
  box(x,1.018,z,.39,.02,3.55,cranberry);
  for(const dx of [-.68,.68]) for(const dz of [-1.49,1.49]) cyl(x+dx,.48,z+dz,.086,.92,wood,.064);
  function chair(cx,cz,dx,dz) {
    box(cx,.51,cz,.6,.16,.6,linen,.08);
    const back=box(cx+dx*.25,1,cz+dz*.25,.69,.99,.14,wood,.06);
    back.rotation.y=Math.atan2(dx,dz);
    box(cx+dx*.25,1.04,cz+dz*.25,.59,.84,.16,linen,.078).rotation.y=back.rotation.y;
    for(const a of [-.28,.28]) for(const b of [-.28,.28]) cyl(cx+a,.24,cz+b,.041,.48,wood,.027);
  }
  for(const sign of [-1,1]) {
    chair(x,z+sign*2.19,0,sign);
    block(x,z+sign*2.19,.72,.79);
    for(const i of [-1,0,1]) {
      const u=z+i*spacing;
      chair(x+sign*diningTable.seatOffset,u,sign,0);
      box(x+sign*.47,1.024,u,.54,.019,.91,0xb7b2a2);
      cyl(x+sign*.52,1.045,u,.222,.037,k.ivory);
      cyl(x+sign*.38,1.12,u+.29,.072,.17,brass);
    }
  }
  block(x,z,2*(diningTable.seatOffset+.33),3.67);
  rail([x,3.4,z],[x,2.32,z],.03,brass);
  for(let i=0;i<6;i++) {
    const a=x+.58*Math.sin(i*Math.PI/3),b=z+.58*Math.cos(i*Math.PI/3);
    rail([x,2.32,z],[a,2.5,b],.028,brass);
    cyl(a,2.59,b,.082,.19,brass);
    oval(a,2.78,b,.119,.26,.119,glow);
  }
}

function den(k,glass) {
  const {box,oval,cyl,block,wood,brass,linen}=k;
  windowFrame(k,5.26,-6.85,glass);
  box(5,.016,-3.61,5.3,.03,5.75,mapped('kilim',1,1));
  box(5,.45,-6.08,4.52,.89,1,wood,.047);
  block(5,-6.08,4.52,1);
  box(5.36,1.16,-6.26,.19,.55,.17,ink);
  box(5.36,1.83,-6.11,2.3,1.44,.17,ink,.06);
  box(5.31,.93,-5.75,1.13,.07,.24,ink,.025);
  for(let i=0;i<15;i++) box(4.85+i*.065,.974,-5.75,.058,.024,.12,steel);
  k.lamp(3.21,-6.07,.91);
  box(8.43,1.57,-4.13,.75,3.14,4.55,wood);
  for(let j=0;j<5;j++) for(let i=0;i<27;i++) {
    const h=.37+.15*Math.sin(i*53+j);
    box(8.01,.21+h/2+j*.56,-6.18+i*.156,.3,h,.135,[fir,cranberry,ink,honey,linen][(i+j)%5]);
  }
  block(8.25,-4.13,1.21,4.55,true);
  box(2.39,.45,-5.06,1.08,.79,2.99,cranberry,.22);
  box(2.03,.95,-5.06,.33,1.12,2.98,cranberry,.15);
  block(2.39,-5.06,1.12,3);
  box(5.29,.52,-4.26,1,.19,.9,ink,.09);
  box(5.29,.66,-4.26,.94,.16,.8,linen,.08);
  box(5.29,1.16,-3.89,1,1.28,.25,ink,.12).rotation.x=.14;
  cyl(5.29,.25,-4.26,.084,.5,brass);
  block(5.29,-4.26,1,.9);
  box(6.67,.52,-1.27,3.1,1.04,1.14,wood);
  box(6.67,1.83,-1.01,1.94,1.23,.11,ink);
  box(6.67,1.34,-1,.15,.63,.18,steel);
  block(6.67,-1.27,3.12,1.14,true);
  k.fixture(4,-2);
}

function upperFloor(group, bounds, glass) {
  const k=interior(group,bounds);
  const {partition,box,wall,block,wood,ivory}=k;
  group.position.y=stairs.rise;
  const {left,right,foot,head}=stairs;
  const slab=(l,r,n,s)=>box((l+r)/2,-.095,(n+s)/2,r-l,.19,s-n,k.pile);
  slab(-8.5,left,-12.5,-.5);
  slab(right,8.5,-12.5,-.5);
  slab(left,right,-12.5,head);
  slab(left,right,foot,-.5);
  // Guard the open stairwell on the landing. The north edge is the top step.
  for(const z of [foot,head]) {
    k.cyl(right,.51,z,.069,1.02,wood);
    k.oval(right,1.05,z,.19,.19,.19,k.brass);
  }
  k.rail([right,.99,foot],[right,.99,head],.063,wood);
  for(let i=1;i<16;i++) k.cyl(right,.49,foot+(head-foot)*i/16,.024,.98,ink);
  block(right-.09,(foot+head)/2,.43,foot-head,true,true);
  wall((left+right)/2,foot,right-left,.14);
  box(0,3.54,-6.5,17,.18,12,ivory);
  wall(0,-12.5,17,.16);
  wall(0,-.5,17,.16);
  for(const sign of [-1,1]) {
    wall(sign*8.5,-6.5,.16,12);
    partition('z',sign<0 ? -2.85 : 1.94,-12.5,-.5,[[-8.88,-6.97]]);
    box(sign*6.97,2.73,-6.5,3.57,.19,11.94,ivory).rotation.z=-sign*.49;
    windowFrame(k,sign*4.67,-12.34,glass);
    k.bed(sign>0?4.58:-5.43,-2.43,sign>0?0x526185:0x63545a,-1);
    box(sign*6.33,.56,-11.59,2.69,1.12,.85,wood);
    block(sign*6.33,-11.59,2.69,.85);
    k.lamp(sign*6.61,-11.59,1.12);
    k.fixture(sign*4.61,-6.5);
  }
  partition('x',-9.36,-2.85,1.94,[[-2.59,-.94]],0x94caba);
  partition('x',-3.84,right,1.94,[[-.23,1.41]],0x878d98);
  wall(right,-2.17,.14,3.34);
  k.bath(-1.72,-12,1,false);
  k.bath(-.012,-1,-1,false);
  windowFrame(k,-1.72,-12.34,glass);
  windowFrame(k,.59,-.66,glass);
  box(-.48,.02,-7.89,4.21,.04,1.7,mapped('kilim',2,1));
  k.fixture(.42,-7.92);
  k.bake();
}

export function buildHome(scene) {
  const outside = new THREE.Group(), downstairs = new THREE.Group(), upstairs = new THREE.Group();
  const roof = new THREE.Group();
  const bounds=[], upperBounds=[];
  scene.add(outside,roof,downstairs,upstairs);
  upstairs.visible=false;
  grounds(outside,roof,bounds);
  const k=interior(downstairs,bounds);
  const glass=yardWindow();
  const {box,wall,partition,ivory}=k;
  const hardwood=mapped('wood_floor',7,5,0xbb8059,.41);
  box(-.5,-.09,-6.5,19,.18,13,hardwood);
  box(-.625,-.09,-14.95,4.45,.18,3.9,hardwood);
  box(-.625,3.55,-14.95,4.45,.2,3.9,ivory);
  // Narrow perimeter strips close the gap around the upper floor.
  for(const side of [-1,1]) {
    box(side*8.75,3.545,-6.5,.5,.19,13,ivory);
    box(0,3.545,-6.5+side*6.25,17,.19,.5,ivory);
  }
  wall(-6.425,-13,7.15,.16);
  wall(-.625,-16.9,4.45,.16);
  wall(-10,-6.5,.16,13);
  box(-9.5,3.545,-6.5,1,.19,13,ivory);
  wall(9,-3.5,.16,7);
  partition('x',0,-10,9,[[-1.1,1.1]]);
  partition('z',-2.85,-16.9,0,[diningDoor,foyerDoor]);
  partition('z',1.6,-16.9,0,[kitchenDoor,[-3.51,-1.36]]);
  partition('x',-7,-2.85,9,[[-.66,1.37]]);
  for(const [x,start,end] of [[-2.85,...diningDoor],[-2.85,...foyerDoor],[1.6,...kitchenDoor]]) {
    box(x,3.33,(start+end)/2,.3,.15,end-start,ivory);
    box(x,3.22,(start+end)/2,.23,.07,end-start,ivory);
  }
  lounge(k,glass);
  foyer(k);
  dining(k,glass);
  kitchen(k,glass);
  den(k,glass);
  k.bake();
  upperFloor(upstairs,upperBounds,glass);
  return {outside,roof,downstairs,upstairs,bounds,upperBounds};
}
