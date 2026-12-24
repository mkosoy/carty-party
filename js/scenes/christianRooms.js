import * as THREE from 'three';
import { surface } from '../engine/finish.js';
import { bays } from './christianExterior.js';

const walnut=0x563026, dark=0x241f22, pine=0x20452d, red=0xb1202b, honey=0xa86636;
const right=Math.PI/2;
export const piano={x:-8.64,z:-7.11};

function photo(name) {
  const map=new THREE.TextureLoader().load('assets/christian-'+name+'.webp');
  map.colorSpace=THREE.SRGBColorSpace;
  return map;
}

export function finishes() {
  const windowMap=photo('window');
  return {
    sky:new THREE.MeshBasicMaterial({map:windowMap,color:new THREE.Color(1.8,1.57,1.32)}),
    rug:new THREE.MeshStandardMaterial({map:surface('kilim',1,1),color:0xeab8ab}),
    floor:new THREE.MeshStandardMaterial({map:surface('wood_floor',5,5),color:0xb77752,roughness:.28}),
    mirror:new THREE.MeshStandardMaterial({metalness:.85,roughness:.12,color:0xafb9bb}),
    glass:new THREE.MeshStandardMaterial({color:0xaccfd2,metalness:.44,roughness:.12,transparent:true,opacity:.42}),
    mat:new THREE.MeshStandardMaterial({map:photo('mat')}),
    trim:new THREE.MeshBasicMaterial({map:photo('trim')}),
  };
}

// A local wall frame keeps the trim, glass and curtains aligned on all four elevations.
export function windowBay(k,x,z,angle=0,w=1.43,door=false,curtains=false) {
  const {box,ivory}=k;
  const h=door?2.61:2.2, y=door?1.37:1.69;
  const dx=Math.cos(angle),dz=-Math.sin(angle);
  function piece(u,v,offset,width,height,depth,m) {
    box(x+dx*u-dz*offset,v,z+dz*u+dx*offset,width,height,depth,m).rotation.y=angle;
  }
  k.panel(x,y,z,w,h,k.sky).rotation.y=angle;
  for(const s of [-1,1]) {
    piece(s*w/2,y,.05,.105,h+.12,.14,ivory);
    piece(0,y+s*h/2,.055,w+.15,.105,.15,ivory);
    if(curtains) for(let i=0;i<4;i++) {
      piece(s*(w/2+i*.076),1.57,.14+.05*(i%2),.09,2.79,.12,i%2?0xb79472:0xceae8b);
    }
  }
  if(door) {
    if(w>1.8) piece(0,y,.05,.1,h,.14,ivory);
    piece(w>1.8?.14:w*.38,1.15,.16,.064,.22,.09,k.brass);
  } else {
    for(let j=-2;j<=2;j++) piece(0,y+j*h/6,.032,w,j===0?.047:.021,.042,ivory);
    for(const s of [-1,1]) piece(s*w/6,y,.032,.021,h,.038,ivory);
  }
}

export function sofa(k,x,z,n,angle,color,accent=0xc0aa91) {
  const {box,block}=k;
  const c=Math.cos(angle),s=Math.sin(angle);
  const w=n*.94+.38;
  function pad(u,y,v,width,h,d,m,r=.1) {
    return box(x+c*u+s*v,y,z-s*u+c*v,width,h,d,m,r);
  }
  pad(0,.32,0,w,.45,1.12,color).rotation.y=angle;
  for(let i=0;i<n;i++) {
    const u=(i-(n-1)/2)*.94;
    pad(u,.6,.1,.94,.23,.96,color).rotation.y=angle;
    pad(u,.95,-.42,.96,.86,.3,color).rotation.set(-.16,angle,0,'YXZ');
    if(i===0||i===n-1) pad(u,.99,-.08,.63,.61,.22,accent).rotation.set(-.32,angle,i?.18:-.22,'YXZ');
  }
  for(const sign of [-1,1]) pad(sign*(w/2-.1),.68,0,.26,.56,1.1,color).rotation.y=angle;
  block(x,z,Math.abs(c)*w+Math.abs(s)*1.08,Math.abs(s)*w+Math.abs(c)*1.08);
}

export function books(k,x,z,width,rows,angle=0) {
  const colors=[walnut,0x343e55,0xb78743,0xf2e8d3,0x8a3036,0x355c52];
  const c=Math.cos(angle),s=Math.sin(angle);
  function piece(u,y,w,h,d,m) {
    k.box(x+c*u,y,z-s*u,w,h,d,m).rotation.y=angle;
  }
  piece(0,.47,width,.94,.6,k.ivory);
  for(const sign of [-1,1]) piece(sign*(width-.06)/2,2.03,.07,2.22,.56,k.ivory);
  for(let j=0;j<=rows;j++) {
    const y=.94+2.19*j/rows;
    piece(0,y,width,.056,.56,k.ivory);
    if(j===rows) break;
    for(let i=0;i<Math.floor((width-.16)/.11);i++) {
      const h=2.19/rows-.13+.05*Math.sin(7*i+j);
      piece(.135-width/2+.11*i,y+.03+h/2,.098,h,.38,colors[(i*5+j)%colors.length]);
    }
  }
  k.block(x,z,Math.abs(c)*width+Math.abs(s)*.6,Math.abs(c)*.6+Math.abs(s)*width,true);
}

export function desk(k,x,z,angle=0) {
  const c=Math.cos(angle),s=Math.sin(angle);
  function part(u,y,v,w,h,d,m) {
    k.box(x+c*u+s*v,y,z-s*u+c*v,w,h,d,m).rotation.y=angle;
  }
  part(0,.92,0,2.77,.11,1,walnut);
  for(const sign of [-1,1]) part(sign*1.1,.46,0,.49,.92,.95,k.ivory);
  part(0,1.14,-.16,.12,.41,.14,dark);
  part(0,1.56,-.18,1.29,.74,.09,dark);
  part(0,1.56,-.12,1.23,.68,.035,0x1f3445);
  part(0,1,.22,.85,.046,.28,0x555861);
  part(0,1,1.31,.71,.91,.13,0x999694);
  part(0,.54,1,.72,.16,.77,0x999694);
  k.cyl(x+s,.26,z+c,.06,.52,k.brass);
  k.cyl(x+s,.09,z+c,.37,.075,dark);
  k.block(x,z,Math.abs(c)*2.77+Math.abs(s),Math.abs(s)*2.77+Math.abs(c),true);
  k.block(x+s,z+c,.77,.78);
}

function mantel(k,x,z,formal) {
  const {box,oval,block,brass,ivory}=k;
  const m=formal?ivory:walnut;
  function piece(u,y,v,w,h,d,color) {
    if(formal) box(x+v,y,z-u,d,h,w,color);
    else box(x+u,y,z+v,w,h,d,color);
  }
  piece(0,.74,.21,2.93,1.48,.42,m);
  piece(0,.65,.44,2.1,1.24,.06,0x181618);
  piece(0,.076,.56,3.18,.15,1.12,dark);
  for(const s of [-1,1]) piece(s*1.23,.8,.45,.27,1.53,.12,m);
  for(let i=0;i<3;i++) piece(0,1.41+i*.09,.29,3.02+.12*i,.095,.59+.065*i,m);
  for(let i=0;i<24;i++) {
    const u=i*.13-1.5;
    oval(x+(formal?.48:u),1.71+.03*Math.sin(i*4),z+(formal?-u:.47),.28,.21,.27,pine);
  }
  block(x+(formal?.54:0),z+(formal?0:.54),formal?1.1:3.16,formal?3.16:1.1,true);
  if(formal) {
    piece(0,2.42,.067,1.99,1.36,.12,brass);
    piece(0,2.42,.14,1.82,1.2,.04,k.mirror);
    for(const sign of [-1,1]) {
      k.cyl(x+.4,1.99,z+sign*1.29,.048,.47,ivory);
      k.cyl(x+.4,1.77,z+sign*1.29,.097,.19,brass);
    }
    for(let i=0;i<3;i++) k.cyl(x+.68,.25+i*.1,z,.098,1.17,honey).rotation.x=right;
  } else {
    piece(0,2.46,.11,2.57,1.39,.18,dark);
    k.panel(x,2.46,z+.22,2.5,1.32,new THREE.MeshBasicMaterial({map:photo('screen')}));
    for(let i=0;i<6;i++) {
      const u=i*.34-.86;
      piece(u,.6,.71,.28,.81,.24,red);
      piece(u,.954,.72,.29,.09,.26,ivory);
      oval(x+u-.074,.255,z+.76,.43,.21,.29,red);
      oval(x+u-.21,.26,z+.76,.19,.2,.28,ivory);
      piece(u,1.84,.4,.19,.28,.19,honey);
    }
  }
}

function christmasCorner(k) {
  const {box,oval,cyl,block,brass,ivory}=k;
  const x=-9.57,z=-1.45;
  const treeMap=new THREE.TextureLoader().load('assets/pine.webp');
  treeMap.colorSpace=THREE.SRGBColorSpace;
  const needles=new THREE.MeshStandardMaterial({map:treeMap,alphaTest:.48,side:THREE.DoubleSide});
  for(let j=0;j<6;j++) k.panel(x,1.7,z,2.42,3.32,needles).rotation.y=j*Math.PI/6;
  for(let j=0;j<7;j++) {
    const r=.99-j*.127,y=.49+.37*j;
    cyl(x,y+.24,z,.045,.83,pine,r);
    for(let i=0;i<13;i++) {
      const a=i*2.4+j;
      oval(x+r*Math.sin(a),y+.12*Math.sin(i),z+r*Math.cos(a),.096,.12,.096,[brass,ivory,k.glow,red][(i+j)%4]);
    }
  }
  for(let i=0;i<4;i++) box(x,3.17,z,.07,.39,.08,brass).rotation.z=i*.785;
  block(x,z,1.86,1.85,true);
  // The brass cart sits between the tree and the small chest at the front window.
  for(const y of [.23,.61,1]) box(-7.78,y,-.55,1.57,.045,.68,brass);
  for(const a of [-8.54,-7.02]) for(const b of [-.86,-.24]) cyl(a,.58,b,.027,1.16,brass);
  for(let i=0;i<7;i++) cyl(-8.38+i*.19,1.14,-.54,.074,.25,i%2?k.glass:ivory,.048);
  box(-5.94,.56,-.56,1.73,1.1,.73,walnut);
  k.lamp(-6,-.53,1.12);
  for(let i=0;i<12;i++) {
    const px=-8.98+i*.405,h=.28+.28*Math.abs(Math.cos(i*7));
    box(px,h/2,-1.19,.41,h,.5,[red,0x8da499,ivory][i%3]);
    box(px,h/2,-1.19,.065,h+.012,.51,brass);
  }
  block(-6.6,-.83,4.61,1.3);
}

function living(k) {
  const {box,block,brass,ivory,cyl}=k;
  for(const z of [-1.61,-6.13]) windowBay(k,-10.88,z,right,1.53,false,true);
  for(const x of bays.slice(0,2)) windowBay(k,x,-.12,Math.PI,1.41,false,true);
  mantel(k,-10.88,-3.86,true);
  christmasCorner(k);
  box(-6.99,.022,-4.16,6.94,.03,4.79,k.pile);
  sofa(k,-4.14,-4.54,3,-right,k.linen,0xc1a288);
  sofa(k,-9.04,-3.14,1,1.98,0xcaa58b,k.linen);
  sofa(k,-9.11,-5.18,1,1.21,0xcaa58b,k.linen);
  sofa(k,-6.24,-6.86,1,.11,k.linen,0x306968);
  const top=cyl(-6.83,.59,-4.36,1.13,.053,k.glass);
  top.scale.z=.72;
  for(const dx of [-.76,.76]) for(const dz of [-.51,.51]) {
    k.rail([-6.83+dx,.05,-4.36+dz],[-6.83+dx*.49,.57,-4.36+dz*.49],.031,brass);
  }
  for(let i=0;i<3;i++) box(-6.82,.65+i*.065,-4.36,.49,.06,.41,i===1?ivory:walnut);
  block(-6.83,-4.36,2.14,1.54);
  cyl(-10.16,.38,-2.44,.06,.75,brass);
  cyl(-10.16,.76,-2.44,.38,.067,walnut);
  k.lamp(-10.16,-2.44,.8);
  const {x,z}=piano;
  box(x,.72,z,2.66,1.42,.67,k.wood,.045);
  box(x,.91,z+.4,2.68,.16,.54,honey);
  box(x,1.43,z,2.76,.084,.76,walnut);
  for(let i=0;i<35;i++) {
    const u=x-1.22+i*.071;
    box(u,1.017,z+.485,.066,.058,.31,ivory);
    if(![2,6].includes(i%7)) box(u+.035,1.06,z+.43,.043,.072,.198,dark);
  }
  for(const s of [-1,1]) {
    cyl(x+s*1.2,.44,z+.58,.056,.88,walnut);
    for(const v of [.98,1.4]) cyl(x+s*.49,.29,z+v,.044,.56,walnut);
  }
  box(x,.56,z+1.19,1.14,.12,.55,k.linen,.053);
  block(x,z+.17,2.71,1.04,true);
  block(x,z+1.19,1.14,.55);
  k.picture(x,2.43,z-.368,1.26,.95,'christian-print.webp');
  k.lamp(x-1,z,1.48);
  k.oval(x+.23,1.63,z,1.43,.2,.29,ivory);
  k.rail([x+.18,1.64,z],[x+.18,2.83,z],.017,walnut);
  for(const s of [-1,1]) k.rail([x+.18,2.8,z],[x+.18+s*.67,1.65,z],.008,brass);
}

function dining(k) {
  const {box,cyl,ivory,brass,glow,block}=k;
  const x=7,z=-3.38;
  for(const u of bays.slice(3,5)) windowBay(k,u,-.18,Math.PI);
  box(x,.02,z,6.87,.024,4.06,k.rug);
  box(x,.57,z,4.87,1,1.98,k.linen,.1);
  box(x,1.08,z,4.94,.066,2.03,0x2b365b,.03);
  box(x,1.121,z,3.84,.014,.48,ivory);
  block(x,z,4.93,2);
  for(const s of [-1,1]) {
    for(let i=0;i<4;i++) {
      const u=x-1.8+i*1.2;
      box(u,1.124,z+s*.654,.86,.013,.56,k.mat);
      box(u,.59,z+s*1.24,.74,.14,.73,k.linen,.056);
      for(const a of [-1,1]) {
        cyl(u+a*.31,.76,z+s*1.57,.041,1.52,walnut);
        cyl(u+a*.31,.28,z+s*1.02,.042,.56,walnut);
        k.rail([u+a*.19,.65,z+s*1.57],[u-a*.19,1.45,z+s*1.57],.026,walnut);
      }
      box(u,1.49,z+s*1.57,.73,.095,.08,walnut);
      block(u,z+s*1.28,.76,.72);
    }
    cyl(x+s*.71,1.38,z,.047,.49,red);
    cyl(x+s*.71,1.18,z,.113,.11,brass);
    cyl(x+s*.33,1.35,z,.016,.41,pine,.18);
  }
  cyl(x,2.99,z,.035,.91,brass);
  cyl(x,3.4,z,.41,.09,ivory);
  for(let i=0;i<10;i++) {
    const a=i*Math.PI/5, u=x+.66*Math.sin(a),v=z+.66*Math.cos(a);
    k.rail([x,2.52,z],[u,2.37,v],.025,brass);
    cyl(u,2.56,v,.027,.43,brass);
    cyl(u,2.78,v,.088,.22,glow,.144);
    for(let j=0;j<3;j++) k.oval(u+.07*(j-1),2.27-.045*(j%2),v,.065,.19,.067,k.glass);
  }
  box(6.72,.61,-.57,2.82,1.13,.73,walnut,.057);
  block(6.72,-.57,2.82,.76);
  for(const u of [5.61,7.83]) k.lamp(u,-.56,1.19);
  for(const u of [6.26,7.18]) k.picture(u,2.27,-.17,.74,1.09,'christian-botanical.webp',Math.PI);
  k.picture(6.16,2,-6.48,1.47,1.25,'christian-port.webp');
  k.picture(10.86,2.03,-2.89,1.54,1.21,'christian-print.webp',-right);
  // The open French door lies flat on the kitchen side of the partition.
  for(const z of [-4.44,-2.79]) box(11.22,1.31,z,.09,2.62,.096,ivory);
  for(let i=0;i<6;i++) box(11.22,.06+i*.5,-3.61,.08,.07,1.7,ivory);
  for(const z of [-3.89,-3.33]) box(11.22,1.31,z,.081,2.56,.049,ivory);
  block(11.22,-3.61,.11,1.75,true);
}

function foyer(k) {
  const {box,block,cyl,brass,ivory,oval}=k;
  const tile=surface('terrazzo_tiles',3,9);
  tile.rotation=Math.PI/4;
  const stone=new THREE.MeshStandardMaterial({map:tile,color:0xffeddc});
  box(1.42,.004,-8,2.84,.012,15.92,stone);
  box(-1.12,.004,-1.18,2.24,.012,2.36,stone);
  box(-1.12,.004,-11.75,2.24,.012,8.5,stone);
  for(const sign of [-1,1]) {
    for(let i=-11;i<12;i++) {
      const z=-8+i*.83;
      if(z>-.96 || z<-15) continue;
      box(1.42,.011,z,3.98,.002,.016,0xa79480).rotation.y=sign*Math.PI/4;
    }
  }
  for(const [x,z,w,d] of [[0,-1.25,3.78,1.61],[-.56,-8.58,4.22,1.59],[1.21,-13.48,1.44,3.47]]) box(x,.028,z,w,.025,d,k.rug);
  const z=-4.27;
  box(2.735,2.03,z,.112,1.73,1.86,brass);
  box(2.666,2.03,z,.055,1.49,1.62,k.mirror);
  box(2.26,.96,z,.96,.15,2.57,honey,.061);
  box(1.779,.963,z,.024,.127,2.46,k.trim);
  block(2.25,z,.99,2.58,true);
  for(const u of [-1,1]) {
    for(const x of [1.94,2.59]) {
      k.rail([x,.9,z+u*1.14],[x,.44,z+u*.98],.051,honey);
      k.rail([x,.44,z+u*.98],[x,.03,z+u*1.15],.048,honey);
    }
    cyl(2.33,1.45,z+u*.91,.043,.83,brass);
    cyl(2.33,1.08,z+u*.91,.156,.076,brass);
    cyl(2.33,1.92,z+u*.91,.15,.32,dark,.29);
  }
  cyl(2.28,1.05,z,.379,.026,ivory);
  cyl(2.28,1.25,z,.227,.41,brass,.143);
  for(let i=0;i<12;i++) oval(2.28+.15*Math.sin(i),1.46,z+.15*Math.cos(i),.124,.113,.124,i%3?pine:red);
  box(2.28,.54,-13.03,.94,1.08,3.34,walnut);
  for(let i=0;i<4;i++) for(let j=0;j<3;j++) {
    const y=.22+j*.32,v=-14.24+i*.81;
    box(1.798,y,v,.047,.28,.76,honey);
    oval(1.758,y,v,.09,.08,.08,brass);
  }
  for(const [v,name] of [[-13.6,'meg'],[-12.1,'rico']]) {
    k.picture(2.26,1.33,v,.39,.39,'portraits/'+name+'.webp',-right);
  }
  block(2.28,-13.03,.94,3.34,true);
  for(const v of [-12.33,-13.83]) k.picture(2.7,2.03,v,1.11,.91,'christian-print.webp',-right);
  windowBay(k,1.06,-15.88,0,1.64,true);
  for(const v of [-2.91,-8.5,-13.56]) k.fixture(1.04,v);
  // Office faces the red runner beside the basement threshold.
  desk(k,-10.39,-10.66,right);
  for(const v of [-13.18,-8.84]) books(k,-10.53,v,v===-13.18?2.06:.85,5,right);
  box(-10.51,2.58,-10.66,.69,1.1,2.81,ivory);
  box(-6.94,.023,-11.79,6.05,.024,5.52,k.pile);
  windowBay(k,-7.6,-15.88,0,2.14);
  sofa(k,-5.64,-14.94,2,0,0x77695b,k.linen);
}

function family(k) {
  const {box,cyl,block,ivory,oval}=k;
  for(const x of [4.24,9.94]) windowBay(k,x,-15.88,0,2.16,true);
  mantel(k,7.08,-15.89,false);
  box(7.06,.024,-12.8,6.45,.028,4.37,k.rug);
  sofa(k,7.27,-10.24,3,Math.PI,k.linen,0x787468);
  sofa(k,3.69,-12.42,2,right,k.linen,0x8b7855);
  sofa(k,9.6,-14.69,1,-.62,0x66675e,k.linen);
  sofa(k,4.68,-14.79,1,.51,0x66675e,k.linen);
  k.picture(3.045,2.23,-12.53,2.48,1.47,'christian-landscape.webp',right);
  for(const x of [4.04,9.52]) {
    cyl(x,.38,-10.43,.23,.76,walnut);
    cyl(x,.77,-10.43,.47,.056,honey);
    k.lamp(x,-10.43,.8);
    block(x,-10.43,.88,.88,true);
  }
  const tableZ=-12.91;
  box(7,.59,tableZ,2.67,.12,1.53,k.wood,.053);
  block(7,tableZ,2.67,1.53);
  for(const u of [-1,1]) for(const v of [-1,1]) cyl(7+u*1.13,.3,tableZ+v*.62,.064,.6,honey);
  oval(6.53,.85,tableZ,.33,.45,.33,0x64735c);
  for(let j=0;j<9;j++) oval(6.53+.18*Math.sin(j),1.1+.07*Math.sin(j*4),tableZ+.18*Math.cos(j),.24,.23,.23,k.linen);
  box(7.64,.71,tableZ,.59,.093,.44,walnut);
  for(const x of [3.17,10.29]) {
    cyl(x,1.66,-9.52,.135,3.32,ivory);
    for(const y of [.1,3.17]) cyl(x,y,-9.52,.192,.2,ivory);
    block(x,-9.52,.33,.33,true,true);
  }
  box(8.97,3.31,-9.52,12,.32,.41,ivory);
  box(12.79,.92,-11.89,2.45,.12,1.68,k.wood,.051);
  for(const s of [-1,1]) for(const t of [-1,1]) {
    cyl(12.79+s,.44,-11.89+t*.61,.061,.88,ivory);
    box(12.79+s*.64,.34,-11.89+t*1.08,.66,.68,.71,walnut);
    box(12.79+s*.64,1.01,-11.89+t*1.38,.68,.81,.091,pine);
  }
  block(12.79,-11.89,2.46,2.86);
  k.fixture(12.79,-11.89,2.82);
  // The breakfast area and service passage share the same cabinetry.
  for(let j=0;j<8;j++) {
    const z=-1.03-j*1.23;
    box(14.38,.54,z,1.03,1.08,1.2,k.wood);
    box(14.33,1.11,z,1.16,.079,1.24,ivory);
    if(j!==3) {
      box(14.51,2.5,z,.72,1.36,1.2,k.wood);
      box(14.13,2.5,z,.06,1.15,.97,walnut);
      oval(14.065,2.1,z+.37,.085,.085,.085,k.brass);
    }
  }
  block(14.33,-5.31,1.16,9.81,true);
  windowBay(k,13.05,-.14,Math.PI);
  box(14.23,1.17,-4.68,.74,.028,1.24,dark);
  for(const dx of [-.2,.2]) for(const dz of [-.28,.28]) cyl(14.23+dx,1.2,-4.68+dz,.163,.026,0x555661);
  box(13,.61,-.66,1.74,1.22,1,walnut);
  block(13,-.66,1.74,1);
  box(12.98,1.24,-.66,1.47,.06,.75,k.mirror);
  for(const s of [-1,1]) box(14.84,1.39,-14.58+s*.65,.11,2.76,1.24,ivory);
  books(k,12.01,-15.55,1.38,4);
}

export function mainRooms(k) {
  const {partition,wall,box,ivory}=k;
  wall(2,-16,26,.16);
  wall(-11,-8,.16,16,0xb49a80);
  wall(15,-8,.16,16);
  partition('x',0,-11,15,[[-1,1]]);
  partition('z',-2.25,-7.65,0,[[-2.26,-.22]]);
  wall(-6.62,-7.65,8.75,.16,0xc0a88e);
  // The first two openings face each other across the foot of the stairs.
  partition('z',2.88,-16,0,[[-9.25,-6.68],[-2.76,-.47]]);
  partition('x',-6.31,0,2.88,[[.19,2.21]]);
  for(const z of [-4.37,-12.97]) {
    const length=z===-4.37?3.28:6.42;
    box(2.78,.52,z,.054,.99,length,ivory);
    box(2.75,1.04,z,.13,.081,length,ivory);
  }
  partition('x',-10.09,-2.25,.06,[]);
  wall(-.02,-13.06,.16,5.94);
  partition('z',-2.25,-16,-7.65,[[-10.01,-7.92]]);
  const peach=0xe5a786;
  wall(7,-6.63,8.14,.16,peach);
  partition('z',11,-6.63,0,[[-6.32,-4.51]],peach);
  box(6.92,1.66,-.105,7.94,3.32,.04,peach);
  for(const z of [-.145,-6.5]) {
    box(6.94,.51,z,8,.99,.061,ivory);
    box(6.94,1.04,z,8,.09,.11,ivory);
    for(let i=0;i<9;i++) box(3.24+i*.94,.49,z,.071,.92,.097,0xede1d4);
  }
  k.picture(6.4,1.96,-6.782,2.45,1.48,'christian-flowers.webp',Math.PI);
  living(k);
  dining(k);
  foyer(k);
  family(k);
  for(const x of [4.18,7.1,10.1,13.29]) for(const z of [-8.26,-11.48,-14.71]) k.cyl(x,3.43,z,.125,.04,k.glow);
}
