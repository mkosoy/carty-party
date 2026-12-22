import * as THREE from 'three';
import { interior } from './interiors.js';
import { surface } from '../engine/finish.js';
import { skyDome, winterSky } from '../engine/textures.js';

// The listing shows the public rooms. Bedroom and service-room connections
// are inferred. Keep the basement studio and sunroom from the family photos.
export function completeHouse(scene, exterior, main, basement, bounds) {
  const upper = new THREE.Group();
  scene.add(upper);
  const floors = {};
  function level(key, group, rect, start, spaces) {
    const rooms = spaces.map(([name,l,r,n,s]) => ({ name,l,r,n,s }));
    const [, , north, south] = rect;
    const walls = bounds.filter(b => b.maxZ >= north && b.minZ <= south);
    floors[key] = { group, rooms, rect, start, bounds: walls };
    return interior(group, walls);
  }
  const front = level('front',exterior,[-17,17,0,16],[0,11.5],[
    ['Front walk',-6,16,0,16], ['Driveway',-16,-6,0,16],
  ]);
  const ground = level('ground',main,[-24,24,86.8,111],[0,100.6],[
    ['Foyer',-5.4,5.4,94,104], ['Kitchen',-13.4,-5.4,94,102],
    ['Formal living',5.4,15.4,98,102], ['Great room',5.4,15.4,94,98],
    ['Sunroom',15.4,22.4,94,102], ['Deck',14.4,23.4,87,94],
    ['Dining room',-23,-16.5,94,102], ['Butler’s pantry',-16.5,-13.4,94,102],
    ['Garage',-23,-13.4,102,110], ['Powder room',-8,-5.4,102,106],
  ]);
  const lower = level('basement',basement,[-20,12.3,185,208.2],[-7.8,200.4],[
    ['Recreation room',-12,2,192,208], ['Bar',2,12,192,200],
    ['Soccer',2,12,200,208], ['Stacy’s room',-19.5,-12,196,204],
    ['Walkout patio',-7,7,186,192], ['Lower bath',-8,-4,203,208],
  ]);
  const top = level('upper',upper,[-13,13,291,309],[0,300.5],[
    ['Gallery',-12,12,298,302], ['Primary suite',-12,-3,292,298],
    ['Primary bath',-3,1,292,298], ['Guest bath',1,5,292,298],
    ['Guest room',5,12,292,298], ['Blue bedroom',-12,-2,302,308],
    ['Hall bath',-2,2,302,308], ['Rose bedroom',2,12,302,308],
  ]);
  for (const f of Object.values(floors)) {
    for (const b of f.bounds) {
      b.tall = true;
      b.partition = Math.min(b.maxX-b.minX,b.maxZ-b.minZ) <= .61;
    }
  }
  skyDome(exterior,winterSky(),86);
  skyDome(main,winterSky(),86).position.z=100;
  skyDome(basement,winterSky(),86).position.z=200;
  const pine = new THREE.TextureLoader().load('assets/pine.webp');
  pine.colorSpace = THREE.SRGBColorSpace;
  const boughs = new THREE.MeshBasicMaterial({map:pine,alphaTest:.42,side:THREE.DoubleSide});
  function trees(kit, x, z, base, angle, count) {
    for (let i=0; i<count; i++) {
      const height = 8 + 2 * Math.sin(i * 1.8);
      const along = (i - (count-1)/2)*4.4;
      const depth = Math.cos(i*2.4);
      const cx = x + along*Math.cos(angle) - depth*Math.sin(angle);
      const cz = z + depth*Math.cos(angle) + along*Math.sin(angle);
      kit.panel(cx,base+height*.5,cz,height*.84,height,boughs).rotation.y = -angle + .24*Math.sin(i);
    }
  }
  trees(front,0,-11,0,0,12);
  trees(front,0,25,0,0,12);
  for (const side of [-1,1]) trees(front,side*21,7,0,Math.PI/2,9);
  trees(ground,19,79,-3.3,0,10);
  trees(lower,0,178,0,0,10);
  facade(front);
  serviceWing(ground);
  walkout(lower);
  bedrooms(top);
  for (const kit of [front,ground,lower,top]) kit.bake();
  return floors;
}

function facade({box,oval,cyl,ivory,brass,glow}) {
  const brick = new THREE.MeshStandardMaterial({map:surface('red_brick',3,1)});
  for(const [x,y,width] of [[-9,4.2,6.6],[-1.6,6.4,7]]) {
    const rise=width*.34;
    for(let i=0;i<30;i++) box(x,y+rise*(i+.5)/30,.04,width*(1-i/30),rise/30,.24,brick);
    for (const side of [-1,1]) {
      const angle=-side*Math.atan(.68);
      box(x+side*width/4,y+rise/2+.18,-1.48,width*.64,.19,3.85,0x47454a).rotation.z=angle;
      box(x+side*width/4,y+rise/2+.08,.41,width*.64,.22,.15,ivory).rotation.z=angle;
    }
    box(x,y+.04,.23,width+.2,.17,.18,ivory);
    for(const [r,m,z] of [[.39,ivory,.19],[.29,0x516372,.23]])
      cyl(x,y+.91,z,r,.09,m).rotation.x=Math.PI/2;
    box(x,y+.91,.29,.045,.6,.04,ivory);
    box(x,y+.91,.29,.6,.045,.04,ivory);
  }
  for(const x of [-10.6,-7.6]) {
    for(const dx of [-.77,0,.77]) for(let i=0;i<4;i++)
      box(x+dx,.34+i*.64,.22,.68,.48,.06,0xfffbf3,.025);
  }
  for(const x of [-.54,1.54]) {
    box(x,1.27,.15,.19,2.54,.22,ivory);
    cyl(x,1.86,.39,.12,.35,glow);
    cyl(x,2.1,.39,.04,.14,brass,.18);
  }
  for(const x of [-.6,.6]) box(.5+x*.39,1.26,.15,.39,1.92,.045,0x8f101e,.02);
  for(let i=0;i<22;i++) {
    const a=i*Math.PI/11;
    oval(.5+.34*Math.sin(a),1.7+.34*Math.cos(a),.26,.2,.2,.14,i%4?0x194132:0xceb273);
  }
  box(0,-.42,0,140,.54,120,0xd4dad7);
}

function windowFrame(kit,x,z,y,width,height) {
  const {box,ivory}=kit;
  const light = new THREE.MeshBasicMaterial({color:0xc4d8df});
  box(x,y,z,width,height,.09,light);
  for(const t of [-.5,0,.5]) {
    box(x+t*width,y,z,width*.035,height+.14,.14,ivory);
    box(x,y+t*height,z,width+.11,.075,.14,ivory);
  }
  box(x,y-height/2,z,width+.29,.12,.25,ivory);
}

function serviceWing(kit) {
  const {partition,box,cyl,block,wood,ivory,brass,linen,fixture,bath} = kit;
  box(-18.2,-.1,98,9.6,.2,8,wood);
  box(-18.2,3.5,102,9.6,.14,16,ivory);
  partition('x',94,-23,-13.35);
  partition('z',-23,94,110);
  partition('z',-13.35,94,110,[[98.7,100.7]]);
  partition('x',102,-23,-13.35,[[-16.3,-14.3]]);
  partition('z',-16.6,94,102,[[97.5,100.4]]);
  partition('x',110,-23,-13.35);
  box(-18.2,-.1,106,9.6,.2,8,new THREE.MeshStandardMaterial({map:surface('terrazzo_tiles',4,4)}));
  for(const x of [-20.6,-16.1]) {
    box(x,1.5,109.87,4.1,3,.08,0xb4b8b8);
    for(let i=0;i<5;i++) box(x,.32+i*.59,109.8,4,.54,.08,ivory);
    for(const dx of [-1.97,1.97]) box(x+dx,3,106.4,.06,.1,6.7,0x636568);
    fixture(x,106);
  }
  for(let i=0;i<4;i++) box(-22.45,.17+i*.67,105,.8,.09,4,wood);
  for(let i=0;i<3;i++) for(let j=0;j<4;j++) box(-22.45,.45+i*.67,103.68+j*.87,.69,.48,.76,j%2?0x546478:0xad896a,.04);
  block(-22.5,105,1,4);
  box(-19.8,.83,98,2,.14,3.75,wood,.065);
  for(const side of [-1,1]) {
    for(const dz of [-1.32,1.32]) cyl(-19.8+side*.76,.4,98+dz,.07,.8,brass);
    for(const dz of [-1.25,0,1.25]) {
      const x=-19.8+side*1.28;
      box(x,.29,98+dz,.68,.58,.73,linen,.08);
      box(x+side*.3,.86,98+dz,.13,.93,.73,linen,.05);
      cyl(-19.8+side*.67,.92,98+dz,.26,.04,ivory);
      cyl(-19.8+side*.38,1,98+dz+.31,.074,.19,brass);
    }
  }
  block(-19.8,98,3.36,3.86);
  fixture(-19.8,98,2.68);
  cyl(-19.8,3.06,98,.027,.81,brass);
  windowFrame(kit,-19.8,94.13,1.72,3.35,2.2);
  for(const x of [-16,-15,-14]) {
    box(x,.52,94.51,.97,1,.8,ivory);
    box(x,2.31,94.41,.97,1.16,.54,ivory);
    box(x,2.31,94.7,.8,.98,.06,0x61727b);
    box(x,2.31,94.75,.04,.98,.06,ivory);
  }
  block(-15,94.52,3,.83);
  box(-15,1.05,94.51,3.1,.08,.9,wood);
  fixture(-15,97);
  box(-6.85,-.095,104,2.9,.2,4,wood);
  box(-6.85,3.48,104,2.9,.14,4,ivory);
  partition('z',-8.27,102,106);
  partition('z',-5.43,102,106);
  partition('x',106,-8.27,-5.43);
  bath(-7.52,105.54,-1,false);
  fixture(-6.9,104);
  // The great room has a double row of lights either side of the fireplace.
  for(const x of [8.56,14.02]) for(const y of [1.78,4.94]) windowFrame(kit,x,94.07,y,1.89,2.38);
  for(const x of [5.35,15.4]) box(x,5.11,98,.26,3.57,8.5,ivory);
  for(const z of [93.8,102.2]) box(10.35,5.11,z,10.25,3.56,.3,ivory);
  box(10.35,6.9,98,10.32,.2,8.6,ivory);
  for(const x of [-12.4,-10.8,-9.2]) {
    for(const y of [.57,2.6]) for(const side of [-1,1]) {
      box(x+side*.37,y,94.47,.69,.78,.08,0xfffdfa,.02);
      box(x+side*.1,y,94.54,.032,.27,.055,brass);
    }
  }
  windowFrame(kit,-7.34,94.24,2.09,2.14,1.79);
  box(-7.34,1.073,94.24,1.22,.04,.56,0x869198,.02);
  cyl(-7.34,1.3,94,.036,.54,brass);
  box(-7.34,1.57,94.14,.078,.07,.33,brass);
}

function suiteBath(kit,x,z,dir) {
  const {box,bath,block,ivory,brass,rail}=kit;
  bath(x-1.1,z,dir,false);
  box(x+1.29,.32,z+dir*1.54,1.03,.64,2.78,ivory,.16);
  box(x+1.29,.64,z+dir*1.54,.82,.04,2.47,0x9cb3bd);
  block(x+1.29,z+dir*1.54,1.03,2.78);
  rail([x+.81,2.51,z],[x+.81,2.51,z+dir*2.98],.027,brass);
  for(let i=0;i<6;i++) box(x+.81+.06*(i%2),1.56,z+dir*i*.1,.1,1.87,.12,ivory,.04);
}

function bedrooms(kit) {
  const {partition,box,block,bed,bath,fixture,ivory,wood,pile,rail,cyl} = kit;
  box(0,3.5,300,24,.14,16,ivory);
  for(const z of [292,308]) partition('x',z,-12,12);
  for(const x of [-12,12]) partition('z',x,292,308);
  partition('x',298,-12,12,[[-7.9,-5.6],[7.6,9.8]]);
  partition('x',302,-12,12,[[-7.9,-5.6],[-1,1],[6,8.3]]);
  partition('z',-3,292,298,[[295.15,297.55]]);
  partition('z',1,292,298);
  partition('z',5,292,298,[[295.15,297.55]]);
  for(const x of [-2,2]) partition('z',x,302,308);
  for(const z of [295,305]) box(0,-.1,z,24,.2,6,pile);
  for (const x of [-1,3]) suiteBath(kit,x,292.5,1);
  suiteBath(kit,0,307.5,-1);
  for(const [x,z,color,dir] of [[-8.8,293.7,0x657f77,1],[9.3,293.7,0xa47a52,1],[-8.7,306.3,0x576f99,-1],[8.7,306.3,0xb37678,-1]]) {
    bed(x,z,color,dir);
    fixture(x,z+dir*1.96);
    const side = Math.sign(x);
    windowFrame(kit,x,z-dir*1.54,2.44,2.89,1.33);
    const desk=x-side*3.19;
    box(desk,.84,z-dir*1.06,1.96,.12,.78,wood,.05);
    for(const dx of [-.85,.85]) box(desk+dx,.4,z-dir*1.06,.1,.8,.75,wood);
    block(desk,z-dir*1.06,2,.81);
  }
  // Continuous runner around the stair opening.
  box(0,-.1,300.85,24,.2,2.3,pile);
  for(const x of [-7.15,7.15]) box(x,-.1,298.85,9.7,.2,1.7,pile);
  block(0,298.85,4.6,1.7,true);
  box(0,-2.07,298.85,4.65,.15,1.8,wood);
  box(0,-1,298,4.65,2,.12,ivory);
  box(0,-1,299.66,4.65,2,.12,ivory);
  for(const side of [-1,1]) box(side*2.3,-1,298.85,.1,2,1.7,ivory);
  for(let i=0;i<12;i++) {
    box(-2.11+i*.38,-.09-i*.16,298.85,.38,.18,1.57,wood);
    cyl(-2.2+i*.4,.52,299.65,.03,1.04,ivory);
  }
  rail([-2.3,1.05,299.65],[2.3,1.05,299.65],.062,wood);
  for(const x of [-6,6]) fixture(x,300);
}

function walkout(kit) {
  const {box,partition,bath,fixture,block,wood,ivory}=kit;
  partition('x',191.93,-12,12,[[-1.2,1.2]]);
  partition('x',203,-8,-4,[[-7.1,-4.9]]);
  for (const x of [-8,-4]) partition('z',x,203,208);
  suiteBath(kit,-6,207.48,-1);
  fixture(-6,205,3.08);
  box(0,-.12,189,14,.24,6,new THREE.MeshStandardMaterial({map:surface('flagstone',6,3)}));
  for (const x of [-7,7]) {
    box(x,.68,189,.13,1.36,6,wood);
    block(x,189,.13,6,true);

  }
  box(0,.68,186,14,1.36,.16,wood);
  block(0,186,14,.16,true);
  for(let x=-7;x<=7;x+=2) box(x,.77,186,.22,1.57,.22,ivory);
  box(0,-.24,178,90,.26,26,0xe4e9ef);
  for(const x of [-3,3]) windowFrame(kit,x,192.08,1.69,2.45,2.15);
}
