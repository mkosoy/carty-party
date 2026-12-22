import * as THREE from 'three';
import { interior } from './interiors.js';
import { surface } from '../engine/finish.js';
import { holidayWagon } from './wagon.js';

const fir = 0x174534, cranberry = 0x932332, honey = 0x98522e, ink = 0x202334;
const steel = new THREE.MeshStandardMaterial({color:0xa9b4c2, roughness:.3, metalness:.73});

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
function grounds(group, bounds) {
  const kit = interior(group,bounds);
  const {box,cyl,oval,rail,ivory,block,glow,wood} = kit;
  const brick = mapped('painted_brick',6,1.2);
  const shingles = mapped('slate',6,2.5);
  const roofEdge = 0x343449;
  const pane = new THREE.MeshStandardMaterial({color:0x293748,roughness:.14,metalness:.48});
  function windows(x,y,z,w=1.55,h=1.85) {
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
    windows(side*5.5,1.82,.22,2.7,1.93);
    box(side*1.22,1.38,.2,.22,2.76,.4,ivory);
    box(side*1.61,2.12,.4,.23,.43,.23,glow);
    box(side*1.61,2.38,.4,.34,.1,.34,ink);
  }
  roof(0,-6.5,18,13,3.45,4.4);
  for (const x of [-5.1,5.1]) {
    box(x,4.95,-2.7,2.18,2.24,3.5,ivory);
    roof(x,-2.7,2.18,3.5,6,.98,true);
    windows(x,5.26,-.9,1.25,1.42);
  }
  box(-7,5.34,-6,1.05,5.2,.96,brick);
  box(-7,8,-6,1.23,.22,1.12,roofEdge);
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
  block(-12,0,6,.3,true,true);
  block(28,0,2,.3,true,true);
  kit.bake();
}

function windowFrame(kit,x,z,glass,side=false) {
  const {box,ivory}=kit;
  function part(dx,y,w,h,d,m) {
    if (side) box(x,y,z+dx,d,h,w,m);
    else box(x+dx,y,z,w,h,d,m);
  }
  part(0,1.83,2.1,1.96,.04,glass);
  for(const dx of [-1.1,0,1.1]) part(dx,1.83,.075,2.12,.17,ivory);
  for(const y of [.83,1.83,2.83]) part(0,y,2.31,.09,.17,ivory);
  for(let i=0;i<8;i++) part(0,2.86-.079*i,2.22,.046,.19,honey);
  part(0,.77,2.45,.09,.36,ivory);
}

function tree(kit,x,z) {
  const {oval,cyl,box,brass,glow}=kit;
  cyl(x,.14,z,.95,.08,cranberry);
  cyl(x,.39,z,.13,.67,honey);
  for(let i=0;i<8;i++) {
    const r=.94-.1*i, y=.43+.305*i;
    cyl(x,y+.32,z,.016,.74,i%2 ? fir : 0x1e583a,r);
    for(let j=0;j<13;j++) {
      const a=j*2*Math.PI/13+i*.86;
      const dx=Math.sin(a)*r,dz=Math.cos(a)*r;
      oval(x+dx*.79,y,z+dz*.79,r*.48,.31,r*.49,i%2 ? fir : 0x1e583a);
      oval(x+dx,y+.02,z+dz,.09,.11,.09,[glow,cranberry,brass,glow][j%4]);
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

function lounge(k,glass) {
  const {box,oval,rail,cyl,wood,ivory,glow,block,brass,linen}=k;
  box(-5.95,.01,-3.5,6,.04,6.8,k.pile);
  windowFrame(k,-8.84,-2.7,glass,true);
  windowFrame(k,-5.6,-.16,glass);
  tree(k,-8,-1.26);
  // Television and low media cabinet.
  box(-8.54,.4,-5.99,.62,.8,1.72,wood,.05);
  box(-8.49,1.36,-5.99,.11,1.04,1.72,ink,.04);
  box(-8.43,1.36,-5.99,.03,.94,1.62,0x253746);
  block(-8.53,-5.99,.65,1.72);
  const sofa=0x77727b;
  {
    const x=-5.74,z=-.98;
    const cushion=(dx,y,dz,w,h,d,m,r)=>box(x+dx,y,z-dz,w,h,d,m,r);
    cushion(0,.31,0,2.96,.48,1.05,sofa,.16);
    for(const i of [-1,0,1]) {
      cushion(i*.85,.89,-.34,.85,1,.34,sofa,.16);
      cushion(i*.85,.56,.1,.85,.25,.81,sofa,.1);
      if(i) cushion(i*.92,.92,.01,.6,.62,.32,i>0?linen:fir,.14).rotation.z=i*.19;
    }
    for(const dx of [-1.36,1.36]) cushion(dx,.57,0,.28,.76,1.08,sofa,.13);
    k.panel(x-.92,.92,z-.18,.59,.57,keepsake('kittens')).rotation.y=Math.PI;
    cushion(.42,.81,.22,.88,.23,.79,0xbfdac4,.11);
    block(x,z,3,1.08);
  }
  k.panel(-8.87,1.89,-4.44,1.49,2.02,keepsake('tapestry')).rotation.y=Math.PI/2;
  const leather=new THREE.MeshStandardMaterial({color:0x642636,roughness:.4});
  for (const [x,z,h] of [[-8.02,-4.34,.53],[-8.14,-3.11,.41]]) {
    cyl(x,.07,z,.39,.07,ink);
    cyl(x,.22,z,.058,.34,ink);
    box(x,h,z,.85,.26,.89,leather,.13);
    block(x,z,.91,.9);
  }
  box(-8.38,1.01,-4.34,.26,1.24,.91,leather,.12).rotation.z=.17;
  box(-8.03,.7,-4.34,.49,.13,.64,cranberry,.06);
  for(const z of [-4.83,-3.85]) box(-8,.79,z,.83,.17,.18,leather,.08);
  box(-6.39,.36,-3.06,1.57,.56,1.28,wood,.07);
  box(-6.39,.67,-3.06,1.7,.072,1.41,0x217754,.03);
  for (let i=0;i<6;i++) box(-7.14+i*.3,.71,-3.06,.035,.01,1.4,cranberry);
  box(-6.18,.74,-2.9,.55,.054,.37,steel);
  box(-6.18,.926,-3.1,.55,.38,.04,ink).rotation.x=-.18;
  cyl(-6.83,.8,-3.32,.086,.18,ivory);
  block(-6.39,-3.06,1.7,1.41);
  // A recessed firebox, stone hearth, garland and a pair of knit stockings.
  const tile=keepsake('tile');
  tile.map.name='hearth';
  tile.map.wrapS=tile.map.wrapT=THREE.RepeatWrapping;
  tile.map.repeat.set(14,8);
  tile.roughness=.39;
  tile.color.setHex(0x96d3de);
  box(-4.92,1.04,-6.74,3,2.08,.33,ivory);
  k.panel(-4.92,.96,-6.55,2.42,1.39,tile);
  box(-4.92,.82,-6.5,1.84,1.12,.085,0x180d0e);
  box(-4.92,.135,-6.16,3.22,.25,1.13,0x594544,.045);
  for(const x of [-6.18,-3.66]) box(x,1,-6.36,.31,1.78,.39,ivory,.024);
  box(-4.92,1.91,-6.39,3.21,.34,.42,ivory,.036);
  box(-4.92,2.08,-6.39,3.43,.09,.66,ivory,.022);
  box(-4.92,1.69,-6.39,3.08,.11,.54,ivory,.02);
  k.panel(-4.92,2.42,-6.34,3.36,.61,keepsake('mantel',true));
  k.panel(-4.92,2.95,-6.84,.93,.92,keepsake('wreath',true));
  for(let j=0;j<108;j++) {
    const x=-6.55+j*.03,y=2.087-.194*Math.abs(Math.sin(j*Math.PI/18));
    oval(x,y,-6.04,.093,.104,.092,j%3?steel:brass);
    if(j%5===0) oval(x,y,-5.984,.041,.041,.041,glow);
  }
  for(const x of [-6.19,-3.65]) {
    box(x,1.49,-6.13,.25,.55,.12,cranberry,.05);
    box(x,1.74,-6.13,.32,.14,.14,linen,.045);
    oval(x+.075,1.24,-6.12,.43,.25,.15,cranberry);
  }
  for(let i=0;i<4;i++) {
    const x=-5.66+i*.49;
    rail([x,.26,-6.37],[x,.4,-5.94],.026,ink);
  }
  rail([-5.85,.32,-6.04],[-3.98,.32,-6.04],.04,ink);
  block(-4.92,-6.31,3.2,1.31,true);
  for(const x of [-6.19,-3.65]) {
    for(let i=-2;i<=2;i++) box(x+i*.044,.92,-6.15,.018,1.28,.032,ivory);
  }
}

function foyer(k) {
  const {box,oval,rail,cyl,block,brass,linen}=k;
  const plush=[linen,ink,0xb27747];
  for(let i=0;i<13;i++) {
    const z=-2.52-i*.32,y=(i+1)*.24;
    box(-1.73,y/2,z,1.86,y,.325,k.pile);
    cyl(-.79,y+.48,z,.033,.96,ink);
    oval(-.79,y+1,z,.19,.23,.31,fir);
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
  rail([-.79,1.22,-2.52],[-.79,4.1,-6.36],.067,k.wood);
  block(-1.74,-4.47,1.96,4.2,true,true);
  box(.32,.016,-3.81,1.53,.03,5.3,mapped('kilim',1,2));
  for (let i=0;i<3;i++) {
    box(1.45,1.68,-4.01-i*.83,.08,.67,.55,brass);
    box(1.4,1.68,-4.01-i*.83,.03,.54,.42,[fir,ink,cranberry][i]);
  }
  k.fixture(.11,-1.79);
  k.fixture(.26,-5.91);
}

function dining(k,glass) {
  const {box,oval,cyl,rail,block,brass,wood,linen,glow}=k;
  windowFrame(k,-8.84,-10,glass,true);
  for(const x of [-5.85,-3.5]) windowFrame(k,x,-12.83,glass);
  for(const x of [-7.2,-4.75,-2.17]) box(x,1.48,-12.69,.21,2.84,.14,linen,.06);
  for(const [x,z,w] of [[-4,-12.82,9.74],[-3.67,-7.17,5.9]]) {
    box(x,.53,z,w,1.05,.07,0x496889);
    box(x,1.05,z,w,.07,.14,0xfffaf0);
  }
  box(-5,.025,-10,6.19,.04,4.98,mapped('kilim',1,1));
  box(-5,.932,-10,4.14,.16,1.81,wood,.07);
  box(-5,1.018,-10,4.06,.02,.39,cranberry);
  for(const x of [-6.7,-3.3]) for(const z of [-10.68,-9.32]) cyl(x,.48,z,.086,.92,wood,.064);
  for(const sign of [-1,1]) for(const i of [-1,0,1]) {
    const x=-5+1.33*i,z=-10+sign*1.27;
    box(x,.51,z,.78,.19,.72,linen,.08);
    box(x,.99,z+sign*.33,.76,.91,.13,wood,.064);
    box(x,1.03,z+sign*.33,.65,.72,.16,linen,.08);
    for(const dx of [-.32,.32]) for(const dz of [-.28,.28]) cyl(x+dx,.24,z+dz,.048,.48,wood,.029);
    box(x,1.024,-10+sign*.5,.91,.019,.56,0xb7b2a2);
    cyl(x,1.045,-10+sign*.52,.222,.037,k.ivory);
    cyl(x+.29,1.12,-10+sign*.38,.072,.17,brass);
  }
  block(-5,-10,4.25,3.39);
  rail([-5,3.4,-10],[-5,2.32,-10],.03,brass);
  for(let i=0;i<6;i++) {
    const x=-5+.58*Math.sin(i*Math.PI/3),z=-10+.58*Math.cos(i*Math.PI/3);
    rail([-5,2.32,-10],[x,2.5,z],.028,brass);
    cyl(x,2.59,z,.082,.19,brass);
    oval(x,2.78,z,.119,.26,.119,glow);
  }
  box(-1.76,.53,-12.39,2.84,1.06,.72,wood,.045);
  for(const x of [-2.68,-1.76,-.84]) {
    box(x,.54,-12,.82,.83,.046,honey);
    oval(x,.7,-11.95,.083,.083,.083,brass);
  }
  block(-1.76,-12.39,2.86,.8);
  k.lamp(-1.04,-12.39,1.06);
}

function kitchen(k,glass) {
  const {box,oval,cyl,rail,block,wood,brass,ivory}=k;
  windowFrame(k,3.08,-12.84,glass);
  box(5.25,.51,-12.34,7.16,1.02,1.12,wood);
  box(5.25,1.04,-12.34,7.27,.13,1.22,mapped('terrazzo_tiles',4,1),.04);
  block(5.25,-12.34,7.27,1.24);
  for(let i=0;i<8;i++) {
    const x=2.13+i*.89;
    const dishwasher=i===2;
    box(x,.53,-11.75,.86,.9,.11,dishwasher?steel:honey,.034);
    if(!dishwasher) box(x,.53,-11.68,.72,.75,.045,wood,.02);
    box(x,.82,-11.63,.38,.047,.091,brass);
    if(i<3) continue;
    box(x,2.5,-12.48,.88,1.34,.73,honey,.035);
    box(x,2.5,-12.1,.74,1.13,.08,wood,.032);
    cyl(x-.31,2.15,-12.01,.025,.26,brass);
  }
  box(3,1.11,-12.22,1.17,.046,.62,steel,.02);
  box(3,1.135,-12.22,1,.015,.46,ink);
  rail([3,1.1,-12.62],[3,1.59,-12.62],.04,steel);
  rail([3,1.59,-12.62],[3,1.59,-12.27],.04,steel);
  box(5.6,1.125,-12.22,2.54,.065,.93,ink,.03);
  for(const x of [4.82,5.6,6.38]) {
    cyl(x,1.17,-12.2,.31,.042,steel);
    cyl(x,1.29,-12.2,.309,.22,0x363439,.252);
    box(x,1.36,-11.75,.083,.08,.43,ink,.024);
  }
  box(8.16,1.31,-10.58,1.32,2.62,1.62,steel,.09);
  for(const z of [-10.97,-10.19]) {
    box(7.46,1.33,z,.14,2.51,.75,steel,.04);
    cyl(7.31,1.34,z+Math.sign(-10.58-z)*.28,.039,.88,ink);
  }
  block(8,-10.58,1.56,1.62,true);
  box(5.87,.51,-8.16,3.45,1.02,1.14,wood,.04);
  box(5.87,1.053,-8.16,3.61,.13,1.3,ivory,.05);
  block(5.87,-8.16,3.65,1.3);
  for(const x of [4.8,6.84]) {
    cyl(x,2.91,-8.16,.024,1,brass);
    cyl(x,2.46,-8.16,.093,.32,k.glow,.32);
  }
  cyl(5.69,1.22,-8.16,.38,.18,cranberry,.22);
  for(let i=0;i<7;i++) oval(5.69+.21*Math.sin(i),1.36,-8.16+.21*Math.cos(i),.19,.21,.19,i%2 ? 0xee9923 : cranberry);
  k.fixture(5.3,-10.38);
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
  box(0,-.09,-6.5,17,.18,12,k.pile);
  box(0,3.54,-6.5,17,.18,12,ivory);
  wall(0,-12.5,17,.16);
  wall(0,-.5,17,.16);
  for(const sign of [-1,1]) {
    wall(sign*8.5,-6.5,.16,12);
    partition('z',sign*1.94,-12.5,-.5,[[-6.61,-4.51]]);
    box(sign*6.97,2.73,-6.5,3.57,.19,11.94,ivory).rotation.z=-sign*.49;
    windowFrame(k,sign*4.67,-12.34,glass);
    k.bed(sign*4.58,-2.43,sign>0?0x526185:0x63545a,-1);
    box(sign*6.33,.56,-11.59,2.69,1.12,.85,wood);
    block(sign*6.33,-11.59,2.69,.85);
    k.lamp(sign*6.61,-11.59,1.12);
    k.fixture(sign*4.61,-6.5);
  }
  partition('x',-8,-1.94,1.94,[[-.85,.85]],0x94caba);
  partition('x',-3.57,-1.94,1.94,[[-.85,.85]],0x878d98);
  k.bath(-.6,-12,1,false);
  k.bath(-.6,-1,-1,false);
  windowFrame(k,0,-12.34,glass);
  windowFrame(k,0,-.66,glass);
  box(0,.02,-5.77,1.63,.04,3.58,mapped('kilim',1,1));
  k.fixture(0,-5.62);
  k.bake();
}

export function buildHome(scene) {
  const outside = new THREE.Group(), downstairs = new THREE.Group(), upstairs = new THREE.Group();
  const bounds=[], upperBounds=[];
  scene.add(outside,downstairs,upstairs);
  upstairs.visible=false;
  grounds(outside,bounds);
  const k=interior(downstairs,bounds);
  const glass=yardWindow();
  const {box,wall,partition,ivory}=k;
  box(0,-.09,-6.5,18,.18,13,mapped('wood_floor',7,5,0xbb8059,.41));
  box(0,3.55,-6.5,18,.2,13,ivory);
  wall(0,-13,18,.16);
  wall(-9,-6.5,.16,13);
  wall(9,-6.5,.16,13);
  partition('x',0,-9,9,[[-1.1,1.1]]);
  partition('z',-2.85,-7,0,[[-2.21,-.31]]);
  partition('z',1.6,-13,0,[[-10.92,-8.35],[-3.51,-1.36]]);
  partition('x',-7,-9,9,[[-8.25,-6.68],[-.66,1.37]]);
  lounge(k,glass);
  foyer(k);
  dining(k,glass);
  kitchen(k,glass);
  den(k,glass);
  k.bake();
  upperFloor(upstairs,upperBounds,glass);
  return {outside,downstairs,upstairs,bounds,upperBounds};
}
