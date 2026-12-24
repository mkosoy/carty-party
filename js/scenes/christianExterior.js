import * as THREE from 'three';
import { interior } from './interiors.js';
import { surface } from '../engine/finish.js';
import { holidayWagon } from './wagon.js';

const black=0x1c1e23, evergreen=0x203e27, red=0xaf1731;
export const bays=[-8.65,-4.38,0,4.55,8.88,13.05];
const stoopHeight=.33;
export function approachHeight(x,z) {
  const edge=Math.max(z,Math.abs(x)+.28);
  return -stoopHeight*THREE.MathUtils.smoothstep(edge,1.68,2.54);
}
const finish=(name,u,v,color=0xffffff)=>new THREE.MeshStandardMaterial({map:surface(name,u,v),color});

function doorNumber() {
  const canvas=document.createElement('canvas');
  canvas.width=512;
  canvas.height=128;
  const ctx=canvas.getContext('2d');
  ctx.font='bold 106px Georgia';
  ctx.textAlign='center';
  ctx.fillText('11928',256,99);
  const map=new THREE.CanvasTexture(canvas);
  return new THREE.MeshStandardMaterial({map,alphaTest:.4});
}

function facade(k) {
  const {box,cyl,oval,ivory,glow,block}=k;
  const brick=finish('red_brick',7,2,0xffe3cc);
  const slate=finish('slate',7,3);
  const pane=new THREE.MeshStandardMaterial({color:0x313c42,metalness:.64,roughness:.18});
  box(2,4.91,.1,26.12,3.96,.12,brick);
  for(const x of [-11.14,15.14]) box(x,4.91,-8,.1,3.96,16.18,brick);
  box(2,4.91,-16.14,26.12,3.96,.1,brick);
  for(const [x,w] of [[-6.04,10.04],[8.04,14.04]]) box(x,1.5,.1,w,3,.12,brick);
  box(2,-stoopHeight/2,.045,26.12,stoopHeight,.19,brick);
  box(2,6.92,-8,26.61,.24,16.68,ivory);
  // Front roof, back roof and both hips meet on one short ridge.
  function roof(x,y,z,w,d,h) {
    const shape=new THREE.CylinderGeometry(1,1,1,4,1,false,Math.PI/4);
    const p=shape.attributes.position;
    const uv=shape.attributes.uv;
    for(let i=0;i<p.count;i++) {
      const top=p.getY(i)>0;
      const dx=Math.sign(p.getX(i))*(top?(w-d)/2:w/2);
      const dz=top?0:Math.sign(p.getZ(i))*d/2;
      p.setXYZ(i,dx,top?h:0,dz);
      uv.setXY(i,dx/w+.5,dz/d+.5);
    }
    shape.computeVertexNormals();
    const mesh=new THREE.Mesh(shape,slate);
    mesh.position.set(x,y,z);
    k.roofs.add(mesh);
  }
  roof(2,7.03,-8,26.74,16.8,3.42);
  box(-6.2,8,-4,1.28,4.28,1.06,finish('red_brick',.6,1.6));
  box(-6.2,10.14,-4,1.49,.19,1.24,black);
  for(const x of bays) for(const upper of [false,true]) {
    if(x===0 && !upper) continue;
    const h=upper?1.69:2.34, y=upper?5.57:1.65;
    box(x,y,.19,1.52,h+.14,.14,ivory);
    box(x,y,.276,1.31,h,.04,pane);
    for(const dx of [-.22,.22]) box(x+dx,y,.31,.025,h,.03,ivory);
    for(let j=-2;j<=2;j++) box(x,y+j*h/6,.31,1.32,j===0?.05:.024,.03,ivory);
    for(const sign of [-1,1]) {
      box(x+sign*1.08,y,.21,.62,h+.23,.12,black);
      for(let j=0;j<23;j++) box(x+sign*1.08,y+h*(j/22-.5),.28,.5,.033,.04,0x333338);
    }
    box(x,y-h/2-.12,.25,1.66,.12,.3,ivory);
    if(!upper && x===bays.at(-1)) {
      box(x,1.07,.32,1.36,1.28,.06,ivory);
      box(x,1.07,.36,1.14,1.04,.04,0xe6dfd0);
    }
    if(!upper) for(let j=0;j<5;j++) box(x,2.94+j*.063,.21,1.54+.084*j,.065,.13,ivory);
  }
  for(const s of [-1,1]) {
    box(s*1.31,1.44,.2,.66,2.88,.24,ivory);
    box(s*1.25,1.6,.34,.22,2.05,.04,pane);
    for(let j=0;j<4;j++) box(s*1.25,.83+j*.48,.37,.26,.035,.05,ivory);
    cyl(s*1.93,1.96,.39,.14,.36,glow,.09);
    cyl(s*1.93,2.21,.39,.038,.16,black,.21);
    cyl(s*1.52,.28,1.08,.26,.56,0x63554b,.18);
    oval(s*1.52,.73,1.08,.65,.55,.65,evergreen);
    for(let i=0;i<7;i++) oval(s*1.52+.29*Math.sin(i),.8,1.08+.29*Math.cos(i),.12,.14,.12,i%2?ivory:red);
    block(s*1.52,1.08,.52,.52);
  }
  box(0,2.97,.2,3.28,.46,.31,ivory);
  box(0,3.24,.22,3.58,.12,.45,ivory);
  k.panel(0,2.97,.365,1.16,.32,doorNumber());
  // Paired garage bays, open on the left.
  const garage=finish('red_brick',3,1);
  for(const x of [15.16,19.6,24.04]) box(x,1.57,-7.6,.32,3.83,10.4,garage);
  box(19.6,1.57,-12.66,9.2,3.83,.28,garage);
  box(19.6,3.27,-2.55,9.2,.46,.3,garage);
  box(17.43,-.35,-7.6,4.1,.06,10.4,0x777573);
  box(19.6,3.53,-7.6,9.65,.22,10.89,ivory);
  roof(19.6,3.65,-7.6,10.95,10.93,2.16);
  block(19.6,-2.4,9.2,.3,true,true);
  for(const x of [15.37,19.41,19.79,23.83]) box(x,1.37,-2.35,.12,3.37,.14,ivory);
  box(21.81,1.37,-2.32,3.98,3.37,.12,black);
  box(17.4,1.37,-10.25,4.26,3.37,.12,black);
  for(let i=0;i<4;i++) for(let j=0;j<5;j++) {
    box(20.4+i*.91,.03+j*.66,-2.23,.79,.5,.08,0x2c3036,.035);
  }
  for(let i=0;i<36;i++) {
    const h=.14+.33*Math.abs(Math.sin(i*32));
    cyl(15+i*.26,3.43-h/2,-2.06,.009,h,ivory);
    oval(15+i*.26,3.43-h,-2.06,.056,.07,.056,glow);
  }
  k.rail([23.88,2.93,-2.19],[25.97,3.46,-1.6],.03,ivory);
  k.picture(25.24,2.51,-1.75,1.06,1.65,'christian-flag.webp',-.26);
}

function lawn(k,group) {
  const {box,oval,block,cyl,rail,glow}=k;
  k.elevation(-stoopHeight);
  box(0,-.113,6,98,.21,96,finish('turf',22,22,0xbeda96));
  box(20,-.034,13,10.5,.078,32,finish('asphalt_02',3,8));
  box(7.22,-.019,3.35,16.14,.052,1.98,0x944f38);
  const flagstone=finish('flagstone',6,1,0x8d9295);
  box(7.22,-.006,3.35,16.14,.036,1.74,flagstone);
  box(0,-.011,1.36,3.04,.054,2.72,flagstone);
  for(let i=0;i<2;i++) {
    const h=(i+1)*stoopHeight/2;
    box(0,h/2,.99,3.84-i*.46,h,2.69-i*.72,flagstone);
  }
  box(1,-.034,20.45,32,.078,4.55,finish('asphalt_02',9,2));
  for(const [x,z,color] of [[17.51,-5.11,0xbabcc3],[21,6.98,0x222735]]) {
    const {car}=holidayWagon(color);
    car.position.set(x,-stoopHeight,z);
    group.add(car);
    block(x,z,2,4.32,true);
  }
  const leaves=finish('turf',3,3,0x527339);
  for(let i=0;i<17;i++) {
    const x=-10.1+1.47*i;
    if(Math.abs(x)<2.1) continue;
    const tall=i===9||i===11||i===14||i===16;
    oval(x,tall?1.26:.43,1,tall?.74:1.44,tall?2.82:1.11,1.14,leaves);
    for(let j=0;j<8;j++) oval(x-.67+j*.18,.13,1.69,.28,.38,.29,leaves);
    block(x,1,1.29,1.2,tall);
  }
  const bark=finish('bark',1,4);
  for(let i=0;i<46;i++) {
    const x=i<22?-34+3*i:(i%2?29:-19)+Math.sin(i*4);
    const z=i<22?-21-3*Math.cos(i):2.2*(i-26)+Math.sin(i*7);
    const height=10+2.7*Math.cos(i*2);
    cyl(x,height/2,z,.09,height,bark,.34);
    for(let j=0;j<7;j++) {
      const a=j*2.4+i, length=2.56+Math.cos(a*5);
      const end=[x+length*Math.cos(a),height*(.86+j*.058),z+length*Math.sin(a)];
      rail([x,height*(.39+.094*j),z],end,.078,0x392e28);
      for(const s of [-1,1]) {
        const angle=a+s*.72;
        rail(end,[end[0]+2*Math.cos(angle),end[1]+1.7+Math.sin(angle*3),end[2]+2*Math.sin(angle)],.032,0x392e28);
      }
    }
  }
  for(const [x,z,h] of [[-14,4,.78],[-12.8,4.55,1.18],[-11.55,4,.84]]) {
    oval(x,.78*h,z,1.06*h,.55*h,.37*h,glow);
    rail([x-.39*h,.74*h,z],[x-.55*h,1.38*h,z],.105*h,glow);
    oval(x-.61*h,1.39*h,z,.43*h,.28*h,.24*h,glow);
    oval(x-.49*h,1.13*h,z,.36*h,.2*h,.33*h,red);
    for(const s of [-1,1]) {
      for(const t of [-1,1]) rail([x+s*.31*h,.7*h,z+t*.1],[x+s*.43*h,0,z+t*.12],.044,glow);
      if(h>1) rail([x-.5*h,1.44*h,z],[x-.23*h,2.01*h,z+s*.28],.034,glow);
    }
    block(x,z,1.2,.51);
  }
  block(-14,0,6,.22,true,true);
  block(27,0,6,.22,true,true);
  block(-16.9,13,.25,27);
  block(26.8,13,.25,27);
  block(5,26,46,.24);
}

export function exterior(group,bounds) {
  const k=interior(group,bounds);
  k.roofs=group;
  facade(k);
  lawn(k,group);
  k.bake();
  const door=new THREE.Group();
  door.position.set(-.99,0,.14);
  k.block(-.99,1.07,.14,2.14,true,true);
  const d=interior(door,[]);
  d.box(.99,1.36,0,1.98,2.72,.12,black);
  for(const x of [.38,.99,1.6]) d.box(x,2.39,0,.48,.45,.15,0x5f7879);
  for(let j=0;j<28;j++) {
    const a=Math.PI*j/14;
    d.oval(.99+.37*Math.cos(a),1.61+.37*Math.sin(a),.11,.24,.24,.21,j%4?evergreen:red);
  }
  d.oval(1.83,1.13,.08,.14,.14,.2,d.brass);
  d.bake();
  return door;
}
