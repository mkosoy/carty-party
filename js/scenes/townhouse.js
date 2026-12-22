import * as THREE from 'three';
import { surface } from '../engine/finish.js';
import { fabricWeave, snowGround } from '../engine/textures.js';
import { interior } from './interiors.js';

const red = 0xa61627, iron = 0x252328, spruce = 0x194b36;
const drop = .32;
export const livingLevel = z => -drop * THREE.MathUtils.smoothstep(-z,3,3.8);

export function buildTownhouse(scene) {
  const brick = new THREE.MeshStandardMaterial({map:surface('red_brick',3,2)});
  const marble = new THREE.MeshStandardMaterial({map:surface('terrazzo_tiles',4,4),roughness:.38});
  const oak = new THREE.MeshStandardMaterial({map:surface('wood_floor',5,6)});
  const floors = {};
  for (const name of ['ground','upper','basement']) {
    const group = new THREE.Group(), bounds=[], rooms=[];
    scene.add(group);
    const kit = interior(group,bounds);
    const {box,wall,partition,pile,ivory,block} = kit;
    const room = (name,l,r,n,s) => rooms.push({name,l,r,n,s,height:3.45});
    floors[name] = {group,bounds,rooms};
    wall(-5.5,0,.2,20);
    wall(5.5,0,.2,20);
    if (name==='upper') box(0,3.5,0,11,.12,20,ivory);
    else {
      const stairX=name==='ground' ? -1.94 : -.33;
      const openingZ=name==='ground' ? 2.4 : 4.4;
      box((stairX-6.32)/2,3.5,0,4.68+stairX,.12,20,ivory);
      box((stairX+6.32)/2,3.5,0,4.68-stairX,.12,20,ivory);
      box(stairX,3.5,(openingZ-11.3)/2,1.64,.12,8.7+openingZ,ivory);
      box(stairX,3.5,(openingZ+11.3)/2,1.64,.12,8.7-openingZ,ivory);
      box(stairX,5.2,openingZ,1.77,.16,2.74,ivory);
      for (const side of [-1,1]) {
        box(stairX+side*.86,4.32,openingZ,.08,1.77,2.74,ivory);
        box(stairX,4.32,openingZ+side*1.34,1.72,1.77,.08,ivory);
      }
    }
    if (name==='ground') {
      room('Front walk',-5.5,5.5,10,19);
      room('Entry hall',-5.5,.6,0,10);
      room('Powder room',-5.5,-2.8,-3,0);
      room('Stair hall',-2.8,.6,-3,0);
      room('Kitchen',.6,5.5,5.5,10);
      room('Kitchen passage',.6,3.15,3,5.5);
      room('Pantry',3.15,5.5,3,5.5);
      room('Dining room',.6,5.5,-3,3);
      room('Living room',-5.5,5.5,-10,-3);
      room('Rear deck',-5.5,5.5,-14.5,-10);
      room('Front balcony',1,5.5,10,11.75);
      stairOpening(kit,marble,-.33,1.25,5.56,-3);
      box(2.98,.012,.02,4.8,.024,5.9,oak);
      box(0,-.43,-6.5,11,.22,7,pile);
      for (let i=0;i<2;i++) box(0,-.24-i*.15,-3.2-i*.4,11,.19,.4,pile);
      for (const x of [-5.5,5.5]) box(x,-.2,-6.5,.2,.4,7,ivory);
      partition('x',-3,-5.5,5.5,[[-2.55,-.45],[.9,5]]);
      partition('x',0,-5.5,-2.8);
      partition('z',-2.8,-3,0,[[-2.4,-.65]]);
      kit.bath(-4.72,-.45,-1,false);
      partition('z',.6,1.4,10,[[6.2,8.7]]);
      partition('x',3,.6,5.5,[[.92,2.84]]);
      partition('z',3.15,3,5.5);
      partition('x',5.5,3.15,5.5,[[3.45,5.1]]);
      partition('x',10,-5.5,5.5,[[-4.66,-2.24],[1.34,4.72]]);
      stairs(kit,-1.94,5.55,-1,1);
      stairs(kit,-.33,5.55,-1,-1);
      facade(kit,brick);
      kitchen(kit);
      dining(kit);
      box(0,3.28,-10,11,.4,.44,ivory);
      box(0,3.36,-9.86,11,.15,.22,ivory);
      kit.elevation(-drop);
      rear(kit,brick,false);
      living(kit);
    } else if (name==='upper') {
      room('Primary bedroom',-5.5,2.5,-10,-3);
      room('Primary bath',2.5,5.5,-10,-5);
      room('Dressing area',2.5,5.5,-5,-3);
      room('Hall bath',-5.5,-2.85,-3,2);
      room('Landing',-5.5,5.5,-3,3);
      room('Nursery',-5.5,0,3,10);
      room('Bronze bedroom',0,5.5,3,10);
      stairOpening(kit,pile,-.54,-3,1.22,-10);
      for (const z of [-10,10]) {
        wall(0,z,11,.2);
        for (const x of [-3.1,3.1]) windowSeat(kit,x,z);
      }
      partition('x',-3,-5.5,5.5,[[.42,2.27]]);
      partition('z',2.5,-10,-3,[[-8.27,-6.48],[-4.78,-3.21]]);
      partition('x',-5,2.5,5.5);
      partition('z',-2.85,-3,2,[[-1.28,.57]]);
      partition('x',2,-5.5,-2.85);
      partition('x',3,-5.5,5.5,[[-2.64,-.62],[.74,2.74]]);
      partition('z',0,3,10);
      stairs(kit,-.54,1.22,-1,-1);
      bedrooms(kit);
    } else {
      room('Laundry',-5.5,.55,5.7,10);
      room('Utility room',.55,5.5,5.7,10);
      room('Games room',-5.5,5.5,-2,5.7);
      room('Recreation room',-5.5,5.5,-10,-2);
      room('Covered patio',-5.5,5.5,-14.5,-10);
      room('Fenced garden',-5.5,5.5,-18.5,-14.5);
      box(0,-.11,0,11,.22,20,oak);
      wall(0,10,11,.2);
      partition('x',5.7,-5.5,5.5,[[-3.84,-1.7],[2.2,4.3]]);
      partition('z',.55,5.7,10);
      stairs(kit,-.33,1.22,1,1);
      rear(kit,brick,true);
      downstairs(kit,marble);
    }
    kit.bake();
  }
  return floors;
}

function windowSeat({box,ivory,linen},x,z) {
  const s = Math.sign(z);
  const glass = new THREE.MeshStandardMaterial({color:0x7994a8,roughness:.18,metalness:.47});
  box(x,1.84,z-s*.14,2.24,1.95,.12,ivory);
  box(x,1.84,z-s*.21,2.07,1.8,.04,glass);
  box(x,1.84,z-s*.25,.08,1.8,.08,ivory);
  box(x,1.84,z-s*.25,2.07,.08,.08,ivory);
  box(x,.84,z-s*.24,2.5,.09,.34,ivory);
  for(const side of [-1,1]) for(let i=0;i<5;i++)
    box(x+side*(.97+.085*i),1.63,z-s*(.32+.05*(i%2)),.13,2.7,.14,linen,.06);
}

function stairOpening({box},finish,x,n,s,back) {
  const w = 1.46;
  const mid = (s+n)/2;
  box((x-w/2-5.5)/2,-.1,mid,x-w/2+5.5,.2,s-n,finish);
  box((x+w/2+5.5)/2,-.1,mid,5.5-x-w/2,.2,s-n,finish);
  box(0,-.1,(s+10)/2,11,.2,10-s,finish);
  if (n>back) box(0,-.1,(n+back)/2,11,.2,n-back,finish);
  for (const side of [-1,1]) box(x+side*.74,-1.7,mid,.08,3.4,s-n,0x948579);
  box(x,-1.7,n,1.54,3.4,.08,0x48382e);
}

function stairs(kit,x,z,dir,rise) {
  const {box,block,rail,wood,brass,pile,oval,glow} = kit;
  const mid = z+dir*2.14;
  block(x,mid,1.53,4.32,true,true);
  // Dark well under descending treads, viewed from the open end.
  if (rise<0) box(x,-3.31,mid,1.52,.08,4.3,iron);
  for(let i=0;i<13;i++) {
    const p=z+dir*(i+.5)*.33;
    const top=rise*(i+1)*.25;
    box(x,top-.14,p,1.48,.28,.33,wood);
    box(x,top+.012,p,1.12,.024,.33,pile);
    for (const side of [-1,1]) {
      const sx=x+side*.724;
      box(sx,Math.max(0,top)+.49,p,.046,.98,.046,iron);
      oval(sx,Math.max(0,top)+.64,p,.094,.1,.094,brass);
      if(rise>0 && dir<0 && side<0) {
        oval(sx,top+1.05,p,.27,.34,.51,spruce);
        oval(sx-.13,top+.99,p,.13,.13,.13,i%2 ? red : glow);
      }
    }
  }
  for (const side of [-1,1]) {
    const sx=x+side*.724;
    rail([sx,rise>0?1.24:1.18,z],[sx,rise>0?4.42:1.01,z+dir*4.29],.065,wood);
  }
  if (rise>0 && dir<0) {
    for(const s of [-1,1]) {
      oval(x+s*.34,1.23,z+.15,.87,.52,.32,red).rotation.z=.4*s;
      box(x+s*.26,.75,z+.16,.29,.94,.08,red,.04).rotation.z=.29*s;
    }
    oval(x,1.22,z+.25,.42,.45,.37,red);
  }
}

function facade(kit,brick) {
  const {box,oval,cyl,block,wood,ivory,brass,glow,fixture,picture} = kit;
  const snow = new THREE.MeshStandardMaterial({map:snowGround(4,4)});
  box(0,-.16,14.5,33,.26,9,snow);
  cyl(-4.87,.28,1.19,.38,.56,wood,.25);
  block(-4.87,1.19,.8,.8,true);
  for (let j=0;j<15;j++) oval(-4.87+.24*Math.cos(j),.66+j*.097,1.19+.24*Math.sin(j),.43,.45,.29,spruce);
  box(-3.45,-.06,14.5,2.3,.12,9,0x978983);
  for (let i=0;i<10;i++) {
    const z = 10.6+i*.67;
    box(-3.45,.002,z,2.3,.006,.016,0x726461);
    for (const side of [-1,1]) {
      box(-3.45+side*1.21,.005,z,.12,.054,.65,brick);
      oval(-3.45+side*1.37,.015,z,.48,.14,.78,snow);
    }
  }
  // Paired urns outside the jambs leave the whole entry path clear.
  for (const x of [-5.08,-1.82]) {
    cyl(x,.32,10.79,.34,.64,iron,.22);
    cyl(x,.63,10.79,.36,.08,brass);
    for (let i=0;i<5;i++) {
      const size = .84-i*.142;
      oval(x,.76+i*.18,10.79,size,.45,size,spruce);
      oval(x,.87+i*.18,10.79,size*.86,.27,size*.86,snow);
    }
    block(x,10.79,.64,.64);
  }
  box(0,-.09,18,33,.2,1.65,0xaaa5a0);
  for(const x of [-5.5,5.5]) block(x,14.5,.16,9);
  block(0,19,11,.1);
  for (const x of [-11,0,11]) {
    box(x,5.36,10,11,4,.32,brick);
    box(x,7.39,10,11,.18,.54,ivory);
    if (x) {
      box(x,1.68,10,11,3.36,.32,brick);
      box(x-3.45,1.33,10.2,2.38,2.66,.14,wood);
      box(x+3,1.69,10.2,3.3,2.38,.14,iron);
      for (const dx of [-.78,.78]) for(const y of [1.14,2.24])
        box(x+3+dx,y,10.29,1.45,1.01,.07,0x8898a4);
    } else {
      for(const [cx,w] of [[-5.08,.84],[-.45,3.58],[5.11,.78]]) box(cx,1.72,10.16,w,3.44,.14,brick);
    }
    for(const cx of [x-3.44,x+3]) {
      box(cx,5.29,10.24,3,2.85,.36,ivory);
      for(const side of [-1,1]) {
        box(cx+side*.66,5.29,10.45,1.27,2.55,.1,iron);
        for(const dy of [-.61,.61]) box(cx+side*.66,5.29+dy,10.52,1.11,1.11,.06,dy>0?0x87969e:glow);
      }
    }
    cyl(x-.85,3.62,10.36,.065,7.2,ivory);
  }
  // Recessed transom and double entry doors held open along the jambs.
  box(-3.45,3.07,10.25,2.47,.62,.1,iron);
  box(-3.45,3.07,10.32,2.28,.49,.05,0x93a6ac);
  for (const side of [-1,1]) {
    const x=-3.45+side*1.16;
    box(x,1.34,9.43,.1,2.68,1.12,ivory);
    block(x,9.43,.12,1.12,true,true);
    for(const y of [.65,1.85]) box(x-side*.06,y,9.43,.06,.88,.81,0xe7d9b9);
    oval(x-side*.14,1.1,9,.14,.14,.14,brass);
    box(x+side*.28,2.21,10.46,.27,.53,.24,iron);
    box(x+side*.28,2.21,10.5,.21,.39,.24,glow);
  }
  box(3.25,-.14,10.88,4.5,.27,1.76,wood);
  box(3.25,.52,11.69,4.5,1.04,.13,0xd1b989);
  block(3.25,11.69,4.5,.16,true,true);
  for (let i=0;i<31;i++) box(1.05+i*.145,.52,11.78,.033,1.04,.05,ivory);
  for (const x of [1,5.46]) {
    box(x,.53,10.89,.1,1.06,1.78,ivory);
    block(x,10.89,.14,1.78,true,true);
  }
  for(const x of [1.45,3.13,4.61]) box(x,1.36,10,.12,2.72,.13,iron);
  block(3.13,10,.12,.13,true,true);
  for(const x of [-5.18,.31]) box(x,.012,5.56,.09,.024,8.63,iron);
  for(const z of [1.25,9.81]) box(-2.44,.012,z,5.52,.024,.09,iron);
  picture(-5.34,1.87,5.63,1.26,1.21,'frames/bow-photo.jpg',Math.PI/2);
  picture(-5.34,1.87,3.7,1.2,.96,'frames/halloween.jpg',Math.PI/2);
  fixture(-3.35,7.35);
}

function kitchen({box,block,oval,cyl,fixture,wood,brass,ivory,glow}) {
  const steel = new THREE.MeshStandardMaterial({color:0xbec4c8,metalness:.7,roughness:.35});
  for(let i=0;i<4;i++) {
    const z=6.15+i*.97;
    box(4.96,.48,z,.86,.96,.96,ivory);
    box(4.51,.49,z,.05,.74,.81,0xe5dcca);
    cyl(4.43,.77,z+.3,.035,.21,brass);
    box(5.11,2.44,z,.57,1.2,.96,ivory);
    box(4.8,2.44,z,.05,1,.81,0xe5dcca);
    box(4.8,1.8,z,.06,.04,.9,glow);
  }
  box(4.91,1,7.6,1.02,.1,3.9,0x493d35);
  block(4.91,7.61,1.02,3.9,true);
  box(4.9,1.06,8.53,.68,.04,1.08,steel,.02);
  cyl(5.18,1.31,8.52,.041,.52,steel);
  box(5.05,1.55,8.52,.33,.05,.07,steel);
  box(1.16,1.09,4.59,.83,2.18,1.74,steel,.07);
  block(1.16,4.59,.83,1.74,true);
  for(const z of [4.49,4.69]) cyl(1.64,1.33,z,.035,.8,iron);
  for (const [z,y,m] of [[4.11,1.6,0x88bbb9],[4.2,.85,0xf3e0c4],[5,1.52,ivory]]) {
    box(1.59,y,z,.02,.4,.33,m);
    oval(1.62,y+.17,z,.035,.08,.08,red);
    box(1.61,y,z,.016,.03,.19,iron);
  }
  for(const y of [.45,1.1,1.75,2.4]) {
    box(4.3,y,3.43,2.06,.09,.56,wood);
    for(let i=0;i<6;i++) cyl(3.51+i*.31,y+.22,3.45,.12,.35,[spruce,red,ivory][i%3]);
  }
  block(4.3,3.43,2.06,.56,true);
  fixture(2.54,7.52);
}

function dining({box,cyl,oval,block,wood,brass,glow,picture,fixture}) {
  const x=3.21, z=-.02;
  cyl(x,1,z,1.22,.13,wood).scale.z=1.36;
  cyl(x,.5,z,.22,1,wood,.39);
  block(x,z,3.37,4.09);
  for(let i=0;i<6;i++) {
    const a=Math.PI*i/3, sx=Math.sin(a), sz=Math.cos(a);
    const cx=x+1.49*sx, cz=z+1.85*sz;
    box(cx,.57,cz,.66,.12,.65,wood,.05).rotation.y=a;
    for(let j=-3;j<=3;j++) box(cx+j*.08*sz,.66,cz-j*.08*sx,.08,.07,.6,j%2?0xb39968:spruce).rotation.y=a;
    for(const side of [-1,1]) {
      const px=cx+side*.28*sz, pz=cz-side*.28*sx;
      cyl(px+.26*sx,.78,pz+.26*sz,.038,1.54,wood);
      cyl(px-.26*sx,.29,pz-.26*sz,.041,.58,wood);
    }
    oval(cx+sx*.26,1.47,cz+sz*.26,.65,.18,.09,wood).rotation.y=a;
    oval(cx+sx*.26,1.07,cz+sz*.26,.14,.75,.08,wood).rotation.y=a;
    cyl(x+.86*sx,1.085,z+1.19*sz,.23,.04,0xfffbef);
    cyl(x+.39*sx,1.32,z+.39*sz,.033,.52,brass);
    cyl(x+.39*sx,1.66,z+.39*sz,.049,.22,glow);
  }
  picture(5.34,2.05,-.1,1.53,1.2,'frames/wedding.jpg',-Math.PI/2);
  fixture(x,z);
}

function rear(kit,brick,lower) {
  const {box,block,cyl,oval,rail,wood,ivory,linen,brass,glow,partition} = kit;
  partition('x',-10,-5.5,5.5,[[-.1,3.96]]);
  for(const [x,w] of [[-2.8,5.4],[4.73,1.54]]) box(x,1.72,-10.19,w,3.44,.16,brick);
  for(const x of [-.03,1.88,3.9]) box(x,1.36,-10,.11,2.72,.16,ivory);
  const glass = new THREE.MeshStandardMaterial({color:0xb9dff2,transparent:true,opacity:.24,roughness:.16});
  box(2.88,1.35,-10,1.96,2.7,.045,glass);
  block(2.88,-10,2.07,.16,true,true);
  cyl(1.98,1.1,-9.83,.03,.36,brass);
  for (const side of [-1,1]) {
    for(let j=0;j<6;j++) box(1.94+side*(2.02+j*.093),1.44,-9.77+.07*(j%2),.12,2.8,.13,linen,.05);
    const x=side*5.48;
    block(x,-12.25,.13,4.5,true,true);
    if (lower) {
      box(x,1.65,-12.2,.18,3.3,4.5,wood);
    } else {
      box(x,1.12,-12.2,.17,.13,4.5,wood);
      for(let i=0;i<18;i++) box(x,.56,-10.16-i*.24,.065,1.1,.065,wood);
    }
    for(let i=0;i<12;i++) {
      const z=-10.4-i*.36;
      oval(x-side*.12,1.1+.14*Math.sin(i),z,.084,.12,.084,glow);
    }
  }
  if (!lower) {
    box(0,-.1,-12.25,11,.2,4.5,wood);
    box(0,1.12,-14.47,11,.12,.19,wood);
    block(0,-14.47,11,.15,true,true);
    for(let i=0;i<43;i++) box(-5.33+i*.255,.56,-14.47,.07,1.1,.07,wood);
    for(const x of [-5.4,-2.7,0,2.7,5.4]) box(x,.59,-14.47,.16,1.18,.16,wood);
    for(let i=-4;i<=4;i++) box(-2.4+i*.145,.91,-12.31,.13,.08,1.23,spruce);
    for(const s of [-1,1]) {
      const x=-2.4+s*1.18;
      for(const dz of [-.35,.35]) {
        const z=-12.31+dz;
        rail([x-s*.31,0,z],[x+s*.36,1.15,z],.035,spruce);
        rail([x+s*.31,0,z],[x-s*.36,.55,z],.035,spruce);
        rail([-3,0,z],[-1.8,.86,z],.04,spruce);
        rail([-1.8,0,z],[-3,.86,z],.04,spruce);
      }
      box(x,.54,-12.31,.68,.06,.77,spruce);
      box(x+s*.35,1.05,-12.31,.07,.3,.78,spruce);
    }
    block(-2.4,-12.31,3.25,1.28);
    cyl(-2.4,1.09,-12.31,.22,.28,ivory,.14);
    for(let i=0;i<9;i++) oval(-2.4+Math.cos(i)*.18,1.32+.08*Math.sin(i*5),-12.31+Math.sin(i)*.18,.15,.19,.15,red);
  } else {
    box(0,-.11,-14.25,11,.22,8.5,brick);
    box(0,3.49,-12.25,11,.19,4.5,wood);
    for(let i=-8;i<=8;i++) box(i*.65,3.29,-12.25,.14,.28,4.5,wood);
    for (const x of [-4.4,4.4]) {
      box(x,1.65,-14.13,.28,3.3,.28,wood);
      block(x,-14.13,.3,.3,true);
      box(x,1.1,-16.55,1.58,2.2,3.9,spruce,.25);
      block(x,-16.55,1.58,3.9,true);
    }
    // Overlap a continuous backing board so oblique views see shaded
    // grooves between the palings instead of the bright sky behind them.
    box(0,1.12,-18.56,11,2.24,.12,0x765235);
    for(let i=0;i<52;i++) box(-5.39+i*.211,1.12,-18.5,.197,2.24,.16,0xbba37e);
    box(0,2.25,-18.5,11,.08,.24,0xcab28c);
    for (const x of [-3.6,-1.2,1.2,3.6]) box(x,1.16,-18.45,.14,2.32,.17,0xa88762);
    block(0,-18.5,11,.19,true,true);
    for(const x of [-5.5,5.5]) block(x,-16.5,.18,4.3,true,true);
    box(-3.45,.36,-11.34,2.58,.72,1.2,spruce,.15);
    box(-3.45,.9,-10.87,2.58,1.1,.34,spruce,.15);
    for(const x of [-4.03,-2.87]) box(x,.95,-11.08,1.1,.69,.39,linen,.16);
    block(-3.45,-11.34,2.58,1.2);
  }
  for(const x of [-10,9]) {
    box(x,1,-24,8,9,6,brick);
    for (const dx of [-2,2]) for(const y of [1,3.7]) box(x+dx,y,-20.92,1.5,1.82,.17,glow);
  }
  const pine = new THREE.TextureLoader().load('assets/pine.webp');
  pine.colorSpace=THREE.SRGBColorSpace;
  const branches = new THREE.MeshBasicMaterial({map:pine,alphaTest:.36,side:THREE.DoubleSide});
  box(0,-3.63,-23,78,.4,26,0xc7cfce);
  for (const x of [-3.7,.75,4.6]) {
    // The texture includes the trunk. A thin box would also repeat the
    // full tree on its end faces, leaving vertical streaks in the sky.
    kit.panel(x,1.75,-22,6,10.5,branches).rotation.y=.18*Math.sin(x);
  }
}

function living(kit) {
  const {box,oval,cyl,block,rail,lamp,fixture,wood,ivory,brass,linen,glow,picture} = kit;
  const velvet=new THREE.MeshStandardMaterial({map:fabricWeave(4,3),color:0x769462,roughness:.94});
  function sofa(x,z,dir,count,cloth) {
    const width=count*1.02+.45;
    block(x,z,width,1.17);
    box(x,.34,z,width,.47,1.12,cloth,.1);
    box(x,1,z-dir*.47,width,1.05,.31,cloth,.13);
    for(let i=0;i<count;i++) {
      const cx=x+(i-(count-1)/2)*1.02;
      box(cx,.64,z+dir*.08,1,.27,.93,cloth,.12);
      box(cx,1.08,z-dir*.28,1,.88,.36,cloth,.16).rotation.x=-dir*.15;
    }
    for(const side of [-1,1]) cyl(x+side*(width/2-.15),.85,z,.157,1.12,cloth).rotation.x=Math.PI/2;
    box(x+width*.21,1.02,z+dir*.05,.61,.61,.24,red,.12).rotation.z=-.3;
  }
  sofa(-1.12,-8.21,1,2,velvet);
  sofa(-1.12,-4.55,-1,2,velvet);
  sofa(-4.33,-7.97,1,1,linen);
  box(-1.12,.38,-6.32,1.55,.7,.81,0x44291f,.055);
  block(-1.12,-6.32,1.55,.81);
  for(const x of [-1.73,-.51]) box(x,.4,-6.32,.075,.71,.84,brass);
  cyl(-1.1,.95,-6.34,.14,.44,glow);
  for (const x of [-3.02,3.78]) {
    box(x,.43,-4.04,.87,.86,.76,wood,.04);
    block(x,-4.04,.87,.76);
    if (x<0) lamp(x,-4.04,.86);
  }
  // Ebonized folding screen with flowering branches and gilded borders.
  for(let i=0;i<4;i++) {
    const z=-4.13-i*.68;
    box(-5.18,1.26,z,.1,2.52,.71,0x201916).rotation.y=i%2?.18:-.18;
    for(const dz of [-.3,.3]) box(-5.05,1.29,z+dz,.022,2.34,.022,brass);
    rail([-5.03,.31,z-.19],[-5.03,2.18,z+.13],.014,brass);
    for(let j=0;j<15;j++) oval(-5.01,.62+j*.1,z+.21*Math.sin(j+i*5),.04,.11,.12,j%4 ? brass : red);
  }
  block(-5.19,-5.15,.36,2.81,true);
  box(5.08,.56,-5.73,.76,1.12,2.6,wood,.055);
  block(5.08,-5.73,.76,2.6);
  box(5.29,2.23,-5.73,.19,1.89,3.13,brass);
  box(5.17,2.23,-5.73,.07,1.66,2.9,new THREE.MeshStandardMaterial({color:0xd6e1e5,metalness:.85,roughness:.2}));
  for(let i=0;i<24;i++) oval(5.16,3.14,-7.2+i*.128,.1,.11,.09,brass);
  lamp(5.04,-4.91,1.12);
  // Secretary desk, glass hutch and brass pulls.
  box(-3.74,.63,-9.45,1.63,1.26,.74,wood,.04);
  box(-3.74,1.98,-9.6,1.62,1.59,.42,wood,.04);
  block(-3.74,-9.49,1.93,.85,true);
  for(const x of [-4.1,-3.38]) {
    box(x,2,-9.35,.6,1.25,.08,0x453427);
    for(const y of [.32,.67,1.01]) oval(x,y,-9.05,.085,.085,.09,brass);
    for(const y of [1.4,1.81,2.23]) {
      box(x,y,-9.28,.65,.06,.16,wood);
      for(let i=0;i<6;i++) box(x-.24+i*.095,y+.17,-9.23,.08,.23+.08*Math.cos(i),.13,[spruce,red,ivory][i%3]);
    }
  }
  picture(-1.2,1.99,-9.83,1.63,1.16,'frames/bench-girls.jpg');
  box(3.8,.89,-4.04,.62,.04,.62,ivory);
  for(let i=0;i<5;i++) cyl(3.8+.21*Math.sin(i*1.25),.935,-4.04+.2*Math.cos(i*1.25),.09,.05,0xb4713d);
  picture(5.32,1.99,-3.91,1.06,1.29,'frames/wedding.jpg',-Math.PI/2);
  // Tapered tree with alternating boughs and a spiral of lights.
  block(4.18,-8.57,2.21,2.35,true);
  for(let i=0;i<6;i++) cyl(4.18,.95+i*.37,-8.57,.018,1.39,i%2?spruce:0x27593e,1.09-i*.155);
  for(let i=0;i<82;i++) {
    const a=i*.54, r=.98-i*.0109;
    oval(4.18+r*Math.cos(a),.46+i*.031,-8.57+r*Math.sin(a),.12,.135,.12,[glow,red,brass][i%3]);
  }
  oval(4.18,3.35,-8.57,.28,.31,.28,glow);
  fixture(-.45,-6.58,3.56);
}

function oliviaDecor(kit) {
  const {box,oval,cyl,panel,rail,wood,linen,brass,ivory,glow} = kit;
  const terracotta = 0x9e4934;
  const sage = 0x689065;
  const cotton = 0xeedbb8;
  const wallZ = -9.79;

  // Cotton wall hanging and two uneven columns of matted photographs.
  const center = .18;
  rail([-.35,2.65,wallZ],[.71,2.65,wallZ],.026,wood);
  for (const side of [-1,1]) {
    rail([center,3.16,wallZ],[center+side*.44,2.65,wallZ],.008,cotton);
  }
  for (let i=-14;i<=14;i++) {
    const x = center+i*.03;
    const y = .86 + .026*Math.abs(i) + .025*Math.cos(i*6);
    box(x,(2.65+y)/2,wallZ,.028,2.65-y,.03,i%3 ? linen : cotton);
    for (let j=0;j<3;j++) {
      oval(x,2.18+.024*Math.abs(i)-j*.12,wallZ+.026,.046,.072,.036,cotton);
    }
  }
  const pictures = ['bench-girls','wedding','halloween','bow-photo','fritz-team','swap-vintage'];
  pictures.forEach((file,i) => {
    const x = i<3 ? -.73 : 1.07;
    const y = 2.48 - (i%3)*.64;
    const w = [.5,.42,.47,.33,.31,.46][i];
    const h = i===3 ? .39 : .52;
    box(x,y,wallZ,w,h,.05,i%2 ? brass : wood);
    box(x,y,wallZ+.03,w-.055,h-.055,.014,ivory);
    const tex = new THREE.TextureLoader().load('assets/frames/'+file+'.jpg');
    tex.colorSpace = THREE.SRGBColorSpace;
    panel(x,y,wallZ+.041,w-.15,h-.18,new THREE.MeshBasicMaterial({map:tex}));
    if (i===4) for(const s of [-1,1]) rail([x,y+.4,wallZ],[x+s*w/2,y+.24,wallZ],.006,brass);
  });

  const rug = new THREE.MeshStandardMaterial({map:surface('kilim',1,1)});
  panel(-5.33,1.96,-6.24,1.49,2.24,rug).rotation.y = Math.PI/2;
  rail([-5.34,3.08,-7.09],[-5.34,3.08,-5.39],.029,wood);
  for (let i=0;i<46;i++) box(-5.33,.79,-6.96+i*.032,.019,.14,.021,cotton);
  panel(-2.09,.014,-5.89,2.05,3.08,rug).rotation.set(-Math.PI/2,0,Math.PI/2);

  // Bake the net as actual rope so the diamonds survive mobile downsampling.
  const knots = 16;
  function knot(i, row) {
    const t = 2 * i / knots - 1;
    const sag = 1 - t*t;
    return [-3.11 + t*1.265, 2.54 - (.36 + row*.22)*sag, -9.41 + .23*sag];
  }
  for (let i=0; i<knots; i++) {
    for (const row of [0,2]) {
      rail(knot(i,row),knot(i+1,row),.021,cotton);
      const even = i%2 === 0;
      rail(knot(i,even ? row : 1),knot(i+1,even ? 1 : row),.013,ivory);
    }
  }
  for (const i of [0,knots]) oval(...knot(i,0),.11,.11,.11,brass);

  for (const [x,y,z] of [[-4.88,2.02,-9.15],[-2.46,2.46,-9.19]]) {
    cyl(x,y,z,.212,.29,ivory,.18);
    cyl(x,y+.15,z,.22,.044,terracotta);
    cyl(x,y-.14,z,.19,.039,wood);
    for (let i=0;i<4;i++) {
      const a = i*Math.PI/2;
      const sx = x+.225*Math.cos(a), sz = z+.225*Math.sin(a);
      rail([x,3.44,z],[sx,y+.14,sz],.013,cotton);
      rail([sx,y+.14,sz],[x,y-.18,z],.013,cotton);
      oval(sx,y+.1,sz,.05,.055,.05,wood);
    }
    for (let i=0;i<6;i++) {
      const a = i*2.4;
      const sx = x+.22*Math.cos(a), sz = z+.22*Math.sin(a);
      oval(x+.09*Math.cos(a),y+.19,z+.09*Math.sin(a),.23,.11,.19,spruce).rotation.z = a;
      for(let j=0;j<5+i;j++) {
        const leaf = oval(sx+.035*Math.sin(j*3),y+.16-j*.048,sz,.094,.138,.052,i%2 ? sage : spruce);
        leaf.rotation.z = j%2 ? -.68 : .68;
      }
    }
  }

  // Faceted mineral points stay on the dresser, separate from quest pickups.
  for (const [z,tint] of [[-8.48,0xa976db],[-9.46,0xecaa97]]) {
    cyl(1.94,1.31,z,.26,.052,brass);
    const crystal = new THREE.MeshStandardMaterial({color:tint,emissive:tint,emissiveIntensity:.21,flatShading:true,roughness:.14});
    for (let i=0;i<7;i++) {
      const x = 1.94+.14*Math.sin(i*2.4);
      const dz = z+.13*Math.cos(i*2.4);
      const h = .14+.038*i;
      cyl(x,1.33+h/2,dz,.058,h,crystal,.076);
      cyl(x,1.33+h+.057,dz,0,.114,crystal,.058);
    }
  }
  for (let i=0;i<3;i++) {
    const h = .13+i*.061, z = -8.78-i*.17;
    cyl(1.79,1.28+h/2,z,.078,h,linen);
    oval(1.79,1.32+h,z,.045,.092,.045,glow);
  }
}

function bedrooms(kit) {
  const {box,oval,cyl,bed,bath,block,wood,ivory,brass,fixture,picture}=kit;
  bed(-2.08,-8.07,0x465f7d);
  oliviaDecor(kit);
  bed(2.59,8.02,0x805036,-1);
  for(let i=0;i<4;i++) box(.11,.1+.12*i,-6.51,.82,.14,.65,[red,0x5b7642,0x4a669b,ivory][i],.06).rotation.y=i*.19;
  block(.11,-6.51,.88,.73);
  bath(3.31,-9.51);
  bath(-4.77,-2.55);
  for(const [x,z] of [[3.95,-4],[-4.21,-.3]]) box(x,.016,z,2.69,.03,x>0?1.84:4.79,0xcbbcae);
  for (const [x,z] of [[4.9,4.28],[-4.95,5.57],[1.99,-9.01]]) {
    box(x,.64,z,.74,1.28,1.97,wood,.06);
    block(x,z,.74,1.97);
    const s=Math.sign(x);
    for(let i=0;i<4;i++) {
      box(x-s*.39,.2+i*.29,z,.04,.24,1.85,wood);
      for(const dz of [-.51,.51]) oval(x-s*.44,.2+i*.29,z+dz,.12,.07,.1,brass);
    }
  }
  box(-2.74,.54,8.13,2.29,.38,1.28,0xb2cabe,.14);
  block(-2.74,8.13,2.37,1.32);
  for (const z of [7.48,8.78]) {
    for(let j=0;j<=16;j++) cyl(-3.86+j*.14,.72,z,.025,1.41,ivory);
    box(-2.74,1.41,z,2.39,.09,.1,ivory);
  }
  for(const x of [-3.89,-1.59]) box(x,.83,8.13,.1,1.37,1.36,ivory);
  picture(-3.99,2.06,3.14,1.2,.9,'frames/bench-girls.jpg');
  picture(5.33,1.95,.22,1.6,1.15,'frames/halloween.jpg',-Math.PI/2);
  for(const [x,z] of [[-1.65,-5.56],[2.81,6.44],[-2.64,6.44],[1.33,.36]]) {
    fixture(x,z);
    if (x>2) for(let i=0;i<3;i++) box(x,3.17,z,2.21,.058,.21,wood,.028).rotation.y=i*Math.PI/3;
  }
}

function downstairs(kit,marble) {
  const {box,oval,cyl,rail,block,picture,fixture,glow,wood,linen,ivory,brass,pile} = kit;
  box(-2.49,.016,7.85,5.89,.032,4.25,marble);
  for(let i=0;i<30;i++) box(-5.31+i*.19,1.67,9.86,.18,3.35,.08,i%2?0xa48161:0xb29373);
  for(const x of [-4.74,-3.49]) {
    box(x,.69,9.12,1.22,1.34,1.28,ivory,.07);
    box(x,1.44,9.59,1.21,.32,.33,ivory,.04);
    for(const dx of [-.34,.33]) cyl(x+dx,1.44,9.4,.07,.08,iron).rotation.x=Math.PI/2;
  }
  block(-4.12,9.12,2.52,1.34);
  box(-1.19,.54,9.1,2.62,1.08,1.13,0x842f47,.089);
  block(-1.19,9.1,2.62,1.13);
  for(let i=0;i<4;i++) box(-1,1.13+i*.103,9,.72,.11,.56,linen,.055);
  for(const y of [.16,.94,1.72,2.5]) {
    box(3.16,y,9.37,4.11,.12,.86,wood);
    for(let j=0;j<4;j++) box(1.67+j*.99,y+.31,9.39,.89,.51,.76,0xb88654);
  }
  block(3.16,9.37,4.11,.86,true);
  for (let i=0;i<11;i++) box(0,3.397,-9+i*1.8,10.8,.033,.027,0x8e8274);
  for(const x of [-3,0,3]) box(x,3.39,0,.028,.03,20,0x8e8274);
  for (const [x,z] of [[-2.7,7.1],[2.4,2.7],[-.5,-5.8]]) {
    box(x,3.36,z,1.69,.053,.92,glow);
    fixture(x,z);
  }
  box(2.81,.86,1.32,2.71,.16,1.68,wood);
  box(2.81,.95,1.32,2.48,.07,1.52,spruce);
  for(const x of [1.7,3.92]) for(const z of [.72,1.92]) cyl(x,.41,z,.09,.87,wood);
  for(let j=0;j<8;j++) oval(2+.18*j,1.06,1.13+.34*Math.sin(j),.15,.15,.15,[red,ivory,brass][j%3]);
  block(2.81,1.32,2.71,1.68);
  box(0,.016,-5.72,6,.03,4.65,pile);
  box(-4.59,.44,-5.17,1.47,.86,4.52,0x725245,.2);
  box(-5.07,1.02,-5.17,.51,1.16,4.52,0x725245,.14);
  for(let i=0;i<3;i++) box(-4.25,.84,-6.72+i*1.5,.97,.23,1.45,linen,.1);
  block(-4.59,-5.17,1.47,4.52);
  box(4.96,.45,-5.65,.83,.9,3.48,wood);
  box(5.21,1.91,-5.65,.21,1.92,3.43,iron);
  box(5.09,1.91,-5.65,.05,1.74,3.21,0x407547);
  for(let j=-3;j<=3;j++) box(5.05,1.91,-5.65+j*.41,.02,1.69,.02,ivory);
  for(let j=0;j<12;j++) oval(5.03,1.91+.59*Math.sin(j*2),-5.65+Math.cos(j*5)*.81,.06,.11,.11,j%2?red:ivory);
  block(4.96,-5.65,.83,3.48,true);
  box(-5.04,1.18,-.25,.65,2.35,2.43,wood);
  for(let j=0;j<5;j++) for(let i=0;i<15;i++) box(-4.71,.26+j*.45,-1.26+i*.14,.24,.31,.114,[red,ivory,spruce,brass][(i+j)%4]);
  block(-4.96,-.25,.88,2.43,true);
  picture(-5.33,1.98,2.83,1.53,1.16,'frames/bench-girls.jpg',Math.PI/2);
  box(-3.1,.87,-9.43,2.74,1.74,.83,brickMaterial());
  box(-3.1,1.77,-9.43,2.92,.15,1,wood);
  box(-3.1,.76,-8.99,1.82,1.35,.05,iron);
  block(-3.1,-9.43,2.92,1,true);
  for (let i=0;i<12;i++) oval(-3.8+i*.13,.51,-8.91,.24,.49+.31*Math.sin(i),.17,i%3?glow:0xff7a15);
  for (const dx of [-.54,.54]) rail([-3.1+dx,.11,-8.82],[-3.1-dx,.28,-8.85],.075,wood);
}

function brickMaterial() {
  return new THREE.MeshStandardMaterial({map:surface('red_brick',1,1)});
}
