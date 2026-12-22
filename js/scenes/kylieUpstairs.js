import * as THREE from 'three';
import { surface } from '../engine/finish.js';

const yellow=0xefd49e, slate=0xb7c4d3, walnut=0x553529, charcoal=0x292836;
const mirror=new THREE.MeshStandardMaterial({color:0xb4c4cf,roughness:.16,metalness:.66});
const daylight=new THREE.MeshBasicMaterial({color:new THREE.Color(1.5,1.63,1.9)});

// The translucent pleated shades diffuse the light across the whole sash.
function windowShade(k,x,z,side,width=1.45,brown=false) {
  const {box,ivory}=k;
  const part=(u,y,w,h,d,m)=>side ? box(x,y,z+u,d,h,w,m) : box(x+u,y,z,w,h,d,m);
  part(0,1.58,width,2.04,.045,daylight);
  for(const edge of [-1,1]) {
    part(edge*width/2,1.58,.085,2.14,.14,ivory);
    part(0,1.58+edge*1.03,width+.12,.1,.15,ivory);
  }
  part(0,.52,width+.21,.08,.29,ivory);
  part(0,1.58,width,.06,.06,ivory);
  if(brown) {
    part(0,1.59,width-.14,1.96,.07,0x90634a);
    part(0,2.5,width-.1,.2,.16,0x684332);
    part(-width*.39,2.02,.012,.81,.11,walnut);
  }
  for(let i=0;i<32;i++) part(0,.63+i*.061,width-.12,.018,.088,brown?0xa77854:0xd1d4d7);
}

// Open six-panel doors sit against the jamb, with an unobstructed path
// past the knob. The same leaf turned across the hall closes the closet.
function door(k,x,z,alongX=false,handle=1) {
  const {box,brass,ivory}=k;
  function part(offset,y,width,h,d,m) {
    if(alongX) box(x+offset,y,z,width,h,d,m);
    else box(x,y,z+offset,d,h,width,m);
  }
  part(0,1.32,1.46,2.62,.078,ivory);
  for(const u of [-.33,.33]) for(const [y,h] of [[.56,.76],[1.49,.86],[2.28,.38]]) {
    part(u,y,.54,h,.104,0xeae1d5);
    part(u,y,.47,h-.07,.128,ivory);
  }
  for(const sign of [-1,1]) {
    k.oval(x+(alongX?handle*.56:sign*.112),1.13,z+(alongX?sign*.112:handle*.56),.135,.135,.135,brass);
  }
  k.block(x,z,alongX?1.46:.14,alongX?.14:1.46,true,true);
}

function desk(k,x,z,facing=1,width=1.94) {
  const {box,wood,block}=k;
  for(const side of [-1,1]) for(const dz of [-.33,.33]) box(x+side*width*.43,.45,z+dz,.09,.9,.09,wood);
  box(x,.89,z,width,.1,.86,wood,.035);
  box(x,.75,z,.96,.18,.79,wood);
  box(x,1,z,.69,.055,.44,charcoal);
  box(x,1.22,z-facing*.19,.69,.46,.046,charcoal,.02).rotation.x=-facing*.16;
  box(x,1.22,z-facing*.16,.62,.38,.015,0x617d9a).rotation.x=-facing*.16;
  k.lamp(x+width*.32,z,.94);
  block(x,z,width,.86);
}

function chair(k,x,z) {
  const {box,oval,cyl,rail}=k;
  cyl(x,.34,z,.064,.56,charcoal);
  for(let i=0;i<5;i++) {
    const u=x+.43*Math.cos(i*Math.PI*.4),v=z+.43*Math.sin(i*Math.PI*.4);
    rail([x,.19,z],[u,.11,v],.036,charcoal);
    oval(u,.07,v,.13,.14,.12,charcoal);
  }
  box(x,.61,z,.74,.16,.71,charcoal,.075);
  box(x,1.06,z+.31,.72,.95,.15,charcoal,.07).rotation.x=.17;
  for(const side of [-1,1]) {
    cyl(x+side*.39,.74,z,.032,.37,charcoal);
    box(x+side*.39,.94,z,.11,.072,.43,charcoal,.032);
  }
  k.block(x,z,.86,.86);
}

// Taper each side of the dormer to the angle of the adjacent roof.
function dormerSide(k,x,z,sign) {
  const side=k.box(x,2.89,z,.09,1.32,2,k.ivory);
  const positions=side.geometry.attributes.position;
  for(let i=0;i<positions.count;i++) {
    if(positions.getY(i)<0 && sign*positions.getZ(i)<0) positions.setY(i,.65);
  }
  side.geometry.computeVertexNormals();
}

function yellowRoom(k) {
  const {box,block,wood,linen,brass,ivory}=k;
  // The double window faces the door. A recessed dormer breaks the
  // slope to its left, between the chest and the blue-covered table.
  for(const z of [-7.44,-5.68]) windowShade(k,-8.33,z,true,1.76,true);
  k.picture(-8.34,2.99,-6.56,1.78,.56,'kylie-sampler.webp',Math.PI/2);
  desk(k,-7.60,-10.93,1,1.48);
  chair(k,-7.48,-8.67);
  for(const [left,right] of [[-8.5,-6.66],[-5.02,-2.85]]) {
    const width=right-left,x=(left+right)/2;
    k.wall(x,-1.9,width,.16,yellow,2.38);
    box(x,2.89,-2.9,width,.14,2.41,ivory).rotation.x=.583;
  }
  for(const x of [-6.66,-5.02]) {
    k.wall(x,-1.2,.14,1.4,yellow);
    dormerSide(k,x,-2.9,1);
  }
  windowShade(k,-5.84,-.66,false,1.36,true);
  box(-4.04,.84,-2.47,1.44,1.68,.76,wood,.05);
  for(let i=0;i<5;i++) {
    const y=.23+i*.31;
    box(-4.04,y,-2.87,1.34,.283,.08,wood,.022);
    for(const x of [-4.44,-3.64]) k.oval(x,y,-2.93,.066,.066,.074,brass);
  }
  block(-4.04,-2.49,1.44,.86,true);
  box(-7.58,.52,-2.47,1.42,.98,.82,0x2e3d5a,.044);
  block(-7.58,-2.47,1.42,.82);
  for(let i=0;i<4;i++) box(-7.65,1.06+i*.079,-2.46,.59,.075,.42,i%2?walnut:ivory).rotation.y=i*.1;
  // Sage duvet with a rolled edge and stitched channels.
  const sage=linen.clone();
  sage.color.setHex(0x8e9a71);
  box(-4.65,.35,-5.48,3.07,.61,2.59,wood,.06);
  box(-3.16,.81,-5.48,.16,1.5,2.66,wood,.07);
  box(-4.65,.69,-5.48,3,.44,2.56,linen,.17);
  box(-5.04,.76,-5.48,2.36,.46,2.63,sage,.18);
  for(let i=0;i<10;i++) box(-5.05,.96,-6.62+i*.254,2.14,.1,.27,sage,.049);
  box(-4.04,1,-5.48,.38,.18,2.52,sage,.085);
  for(const z of [-6.05,-4.91]) box(-3.57,1.05,z,.65,.32,1.03,linen,.15).rotation.z=-.3;
  block(-4.67,-5.48,3.15,2.66);
  k.fixture(-5.59,-6.23);
}

function quilt(front) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=128;
  const ctx=canvas.getContext('2d');
  const palette=front?['#69394f','#bc8890','#efdbbc','#996279']:['#343f5a','#65738a','#d4c9b5','#8c9aa8'];
  for(let i=0;i<16;i++) {
    ctx.fillStyle=palette[i%4];
    ctx.fillRect(0,i*8,128,8);
    ctx.fillStyle='rgba(22,22,36,.18)';
    ctx.fillRect(0,i*8,128,1);
  }
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.name='weave';
  return new THREE.MeshStandardMaterial({map,roughness:.91});
}

function pairedBedroom(k,front) {
  const {box,wood,block,ivory}=k;
  const sign=front?1:-1;
  const z=offset=>-6.5+sign*offset;
  const paint=front?0xe0cfbe:slate;
  // Both rooms have a bed under the outer window and a second window
  // in the gable. Mirror the arrangement across their shared wall.
  box(5.22,1.76,z(5.9),6.34,3.34,.05,paint);
  for(const [left,right] of [[1.94,3.45],[5.65,8.5]]) {
    box((left+right)/2,2.89,z(5),right-left,.14,2.41,ivory).rotation.x=sign*.583;
  }
  for(const x of [3.45,5.65]) dormerSide(k,x,z(5),sign);
  windowShade(k,4.55,z(5.78),false,1.6);
  windowShade(k,8.32,z(2.05),true);
  k.bed(4.55,z(4.04),quilt(front),-sign);
  const shelfZ=z(3.67);
  box(7.96,1,shelfZ,.71,2,1.28,walnut);
  for(let row=0;row<4;row++) {
    const y=.32+row*.46;
    box(7.58,y,shelfZ,.07,.38,1.15,charcoal);
    for(let i=0;i<7;i++) {
      const h=.24+.035*(i%4);
      box(7.5,y-.19+h/2,shelfZ-.45+i*.138,.22,h,.119,[wood,ivory,slate,0x814337][(i+row)%4]);
    }
  }
  block(7.86,shelfZ,.93,1.28,true);
  desk(k,6.56,z(.62),sign);
  if(front) chair(k,6.83,z(1.64));
  k.fixture(4.89,z(2.48));
}

function bathroom(k,left,right,gray) {
  const {box,block,ivory,linen,rail,oval,cyl}=k;
  const width=right-left, center=(left+right)/2;
  const sign=gray?-1:1;
  const vanity=gray?right-.52:left+.52;
  const tub=gray?left+.56:right-.61;
  const tiles=new THREE.MeshStandardMaterial({color:gray?0xa3a6b4:0x8acfc1,roughness:.29});
  const floor=new THREE.MeshStandardMaterial({map:surface('terrazzo_tiles',3,3),roughness:.38});
  floor.color.setScalar(2.6);
  box(center,.012,-10.93,width,.024,3.12,floor);
  box(center,.73,-12.39,width,1.46,.04,tiles);
  for(const x of [left+.11,right-.11]) box(x,.73,-10.93,.04,1.46,3.03,tiles);
  for(let row=1;row<=6;row++) {
    box(center,row*.24,-12.37,width,.009,.008,ivory);
    for(const x of [left+.13,right-.13]) box(x,row*.24,-10.93,.008,.009,3.03,ivory);
  }
  for(let x=left+.24;x<right;x+=.24) box(x,.73,-12.37,.008,1.46,.008,ivory);
  windowShade(k,center,-12.27,false,1.47);
  box(center,.07,-12.16,1.62,.14,.25,ivory);
  box(center,.035,-11.32,1.18,.04,.88,gray?charcoal:0x987586);
  // Sink and toilet run along the same wall, opposite the shower.
  box(vanity,.47,-10.36,.78,.94,1.52,k.wood,.04);
  box(vanity,.96,-10.36,.86,.13,1.56,ivory,.035);
  oval(vanity+sign*.06,1.03,-10.36,.53,.048,.81,0xb4c4cf);
  const faucet=vanity-sign*.26;
  rail([faucet,1,-10.36],[faucet,1.3,-10.36],.035,k.brass);
  rail([faucet,1.3,-10.36],[vanity,1.26,-10.36],.035,k.brass);
  for(const dz of [-.24,.24]) cyl(faucet,1.1,-10.36+dz,.046,.17,k.brass);
  cyl(vanity,1.13,-9.8,.077,.217,0x267c92);
  cyl(vanity,1.26,-9.8,.036,.065,ivory);
  box(vanity-sign*.35,2.1,-10.93,.05,1.42,2.75,mirror);
  block(vanity,-10.36,.88,1.56);
  box(vanity-sign*.18,.68,-11.73,.34,.93,.69,ivory,.072);
  oval(vanity+sign*.24,.39,-11.73,.91,.72,.72,ivory);
  oval(vanity+sign*.24,.73,-11.73,.87,.086,.71,0xe5dfd4);
  block(vanity+sign*.17,-11.73,1.14,.74);
  box(tub,.34,-10.95,.96,.68,2.81,ivory,.15);
  box(tub,.68,-10.95,.74,.04,2.46,0xb4c4cf,.02);
  const curtain=tub-sign*.42;
  rail([curtain,2.79,-12.39],[curtain,2.79,-9.46],.026,k.brass);
  for(let i=0;i<16;i++) {
    const z=-11.94+i*.15;
    cyl(curtain,2.72,z,.018,.14,k.brass);
    box(curtain+i%2*.054,1.52,z,.13,2.29,.18,gray?slate:linen,.06);
  }
  block(tub,-10.95,1.1,2.9,true);
}

export function upstairsRooms(k) {
  const {box,wall,partition,ivory}=k;
  wall(-8.5,-6.5,.16,12,yellow);
  wall(8.5,-6.5,.16,12,slate);
  partition('z',-2.85,-12.5,-.5,[[-8.88,-6.97]]);
  partition('z',1.94,-12.5,-.5,[[-8.88,-6.97],[-6.03,-4.12]]);
  wall(5.22,-6.5,6.56,.16,slate);
  door(k,-3.68,-8.79,true,-1);
  door(k,2.77,-7.06,true);
  door(k,2.77,-5.94,true);
  // Closet at the short end of the hall and the gold-framed landing mirror.
  wall(-.78,-2.5,.14,4);
  wall(.58,-2.14,2.72,.16);
  door(k,.58,-2.29,true);
  box(-.65,1.69,-3.86,.1,1.92,1.16,k.brass);
  box(-.59,1.69,-3.86,.04,1.8,1.04,mirror);
  // The gray bath opens behind the yellow bedroom door. Keep the
  // approach to it clear of the door swing and the vanity.
  partition('x',-9.36,-6.7,1.94,[[-5.78,-4.04],[-2.08,-.35]]);
  wall(-6.7,-10.93,.16,3.14,yellow);
  for(const [x,z,width,depth] of [[-2.85,-7.925,.3,1.91],[1.94,-7.925,.3,1.91],
    [1.94,-5.075,.3,1.91],[-4.91,-9.36,1.74,.3],[-1.215,-9.36,1.73,.3]]) {
    box(x,3.33,z,width,.15,depth,ivory);
  }
  door(k,-1.84,-10.18,false,-1);
  bathroom(k,-2.85,1.94,false);
  bathroom(k,-6.7,-2.85,true);
  yellowRoom(k);
  pairedBedroom(k,false);
  pairedBedroom(k,true);
  box(-7.60,2.89,-11.5,1.8,.14,2.41,ivory).rotation.x=-.583;
}
