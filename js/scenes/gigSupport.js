import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { contour } from '../engine/body.js';
import { makePerson } from '../engine/character.js';
import { glow, luminous, mesh, metal, ring } from './gigStage.js';

const { smoothstep, lerp } = THREE.MathUtils;

function uniform({ torso, headGroup, head, legL, legR }) {
  torso.scale.set(1.15,1,1.3);
  headGroup.scale.set(1.17,1.37,1.05);
  headGroup.position.y += .023;
  head.scale.z = .86;
  for (const leg of [legL,legR]) leg.scale.set(1.18,1,1.08);
  const satin = new THREE.MeshStandardMaterial({color:0x1b1b23,roughness:.62});
  mesh(torso,contour([
    [-.21,0,0],[-.205,.238,.18],[-.16,.237,.18],[-.07,.23,.18],
    [.12,.221,.19,.016],[.29,.225,.178,.014],[.4,.224,.152],
    [.47,.21,.114],[.526,.111,.106],[.557,.097,.093],[.56,0,0],
  ],36,.019),satin);
  const enamel = metal(0x786354);
  const braid = new THREE.MeshStandardMaterial({color:0x35323b,roughness:.55});
  mesh(torso,contour([[.455,.189,.14],[.509,.146,.129],[.565,.117,.111]],32),braid);
  const piping = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0,-.2,.182),new THREE.Vector3(0,.135,.211),
    new THREE.Vector3(0,.31,.196),new THREE.Vector3(0,.465,.141),
  ]);
  mesh(torso,new THREE.TubeGeometry(piping,20,.004,6),braid);
  for (const side of [-1,1]) {
    const pocket = mesh(torso,new THREE.BoxGeometry(.114,.027,.016),braid,.12*side,.272,.171);
    pocket.rotation.y = side*.43;
    mesh(pocket,new THREE.SphereGeometry(.007),enamel,0,0,.007);
  }
  const button = new THREE.SphereGeometry(.012,12,8);
  for (const [y,z] of [[-.105,.181],[.014,.198],[.134,.207],[.254,.197],[.374,.163],[.484,.118]]) {
    mesh(torso,button,enamel,0,y,z);
  }
  const pin = mesh(torso,new THREE.BoxGeometry(.066,.031,.009),metal(0xdc252b),.124,.324,.161);
  pin.rotation.y = .5;
  mesh(pin,button,metal(0xffd668),-.013,0,.003).scale.setScalar(.67);
  const hair = new THREE.MeshStandardMaterial({color:0x131117,roughness:.45});
  mesh(headGroup,contour([
    [.031,.094,.076,-.044],[.073,.099,.102,-.017],[.109,.103,.117,-.012],
    [.124,.101,.119,-.013],[.139,.092,.106,-.014],[.144,.01,.012],
  ],40,.024),hair);
  const strands = [];
  for (let i=0; i<36; i++) {
    const u = (i-17.5)/18;
    const x = u*.098;
    const y = .15-.016*u*u+.003*Math.cos(7*i);
    const z = .113-.055*u*u;
    const path = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x*.89,.078-.023*u*u,z-.03),
      new THREE.Vector3(x,.112,z),
      new THREE.Vector3(x-.006,y,z*.68),
      new THREE.Vector3(x*.96-.012,y-.006,-.045),
      new THREE.Vector3(x*.86,.073,-z-.015),
    ]);
    strands.push(new THREE.TubeGeometry(path,16,.006,6));
  }
  mesh(headGroup,mergeGeometries(strands),new THREE.MeshStandardMaterial({color:0x201e22,roughness:.48}));
}

function blaster(parent,skin) {
  const weapon = new THREE.Group();
  parent.add(weapon);
  const gold = metal(0xffb443);
  const bronze = metal(0x855122);
  const light = luminous(0xffeb99);
  mesh(weapon,new THREE.BoxGeometry(.058,.146,.062),bronze,0,.01,0);
  const knuckle = new THREE.SphereGeometry(.045,14,10);
  mesh(weapon,knuckle,skin,0,0,-.026).scale.set(1.15,1.28,1.06);
  for (let i=0; i<4; i++) {
    mesh(weapon,knuckle,skin,.007,.032-i*.021,.026).scale.set(.91,.31,.55);
  }
  mesh(weapon,knuckle,skin,-.038,.022,0).scale.set(.36,.48,.94);
  const barrel = mesh(weapon,new THREE.CylinderGeometry(.052,.06,.29,24),bronze,0,.094,.079);
  barrel.rotation.x = Math.PI/2;
  for (const z of [-.037,.025,.173,.208]) ring(weapon,.068,.009,gold,0,.094,z);
  mesh(weapon,new THREE.BoxGeometry(.084,.04,.162),gold,0,.152,.006);
  mesh(weapon,new THREE.BoxGeometry(.026,.023,.05),bronze,0,.18,-.025);
  for (let i=0; i<8; i++) {
    const fin = mesh(weapon,new THREE.BoxGeometry(.015,.022,.14),i%2 ? gold : light);
    fin.rotation.z = Math.PI*i/4;
    fin.position.set(-.058*Math.sin(fin.rotation.z),.094+.058*Math.cos(fin.rotation.z),.1);
  }
  mesh(weapon,new THREE.CircleGeometry(.055,24),light,0,.094,.226);
  const flash = glow(weapon,0xffad26,.9,0,.094,.258);
  return { weapon, flash };
}

// A shared articulated actor for the live fight and the low camera on the ice.
export function gigSupport(scene) {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);
  const person = makePerson({ photo:'assets/gig-kim.webp',closeUp:true,
    outfit:'sweater',top:0x1b1b23,bottom:0x16161f,shoes:0x14121a });
  const { group, torso, headGroup, armL, armR, legL, legR } = person;
  const pelvis = torso.parent;
  uniform(person);
  root.add(group);
  armR.userData.hand.visible = false;
  const { weapon, flash } = blaster(root,person.head.material);
  const shadow = mesh(root,new THREE.PlaneGeometry(2.55,1.3),new THREE.MeshBasicMaterial({
    color:0x09061d,map:makePerson._blobTex,transparent:true,depthWrite:false,
  }));
  shadow.rotation.x = -Math.PI/2;
  const muzzle = new THREE.Vector3();
  const spray = new THREE.BufferAttribute(new Float32Array(165*3),3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',spray);
  const ice = new THREE.Points(geometry,new THREE.PointsMaterial({
    size:.078,color:0xc5efff,map:flash.material.map,transparent:true,
    blending:THREE.AdditiveBlending,depthWrite:false,
  }));
  root.add(ice);
  ice.frustumCulled = false;

  function pose(t, x, z, yaw, target, slide, recoil) {
    root.visible = true;
    group.position.set(x,0,z);
    group.rotation.y = yaw;
    const breathe = Math.sin(t*5)*.012;
    pelvis.position.set(0,lerp(.73+breathe,.23,slide),0);
    torso.rotation.set(.26-.16*recoil,.17*slide,.38*slide);
    headGroup.rotation.set(-.15+.07*recoil,-.25*slide,-.23*slide);
    armR.rotation.set(-1.24-.33*slide+.17*recoil,.05,.14);
    armR.userData.elbow.rotation.x = -.47+.24*slide-.32*recoil;
    armL.rotation.set(-.35+.19*slide,0,-.34-.19*slide);
    armL.userData.elbow.rotation.x = -.88+.65*slide;
    legL.rotation.set(-.55-.42*slide,0,-.23-.55*slide);
    legL.userData.knee.rotation.x = 1.01+1.76*slide;
    legR.rotation.set(-.55-.85*slide,0,.24+.13*slide);
    legR.userData.knee.rotation.x = 1.01-.86*slide;
    for (const leg of [legL,legR]) {
      leg.userData.ankle.rotation.x = -leg.rotation.x-leg.userData.knee.rotation.x-.86*slide;
    }
    armR.userData.elbow.localToWorld(weapon.position.set(0,-.293,0));
    weapon.lookAt(target);
    weapon.localToWorld(muzzle.set(0,.094,.24));
    flash.visible = recoil > .05;
    flash.material.opacity = recoil;
    ice.visible = slide > .05;
    shadow.position.set(x,.02,z+.21);
    if (ice.visible) {
      for (let i=0; i<spray.count; i++) {
        const age = (i*.618+t*1.8)%1;
        spray.setXYZ(i,x+.74*Math.sin(i)-age*.86,.06+slide*age*(1-age)*(.99+.9*Math.sin(i*7)),
          z+.69*Math.cos(i*61)+.36);
      }
      spray.needsUpdate = true;
    }
  }

  let lane = 0;
  let side = 1;
  let approaching = false;
  function fight(t, dt, limit, playerX, target, untilShot, sinceShot) {
    // Start on the opposite side of Christian. Cross between the speakers
    // just before each shot and hold the landing while the beam is visible.
    streak.visible = false;
    if (t <= dt) {
      lane = -.7;
      approaching = false;
    }
    const reach = Math.min(1.36,limit-.59);
    const move = smoothstep(.85-untilShot,0,.7);
    if (move > 0 && !approaching) {
      side = Math.abs(playerX) > .45 ? -Math.sign(playerX) : -Math.sign(lane);
    }
    approaching = move > 0;
    if (approaching) lane = THREE.MathUtils.damp(lane,side*reach,move*11,dt);
    const slide = move || 1-smoothstep(sinceShot,.14,.57);
    const yaw = Math.atan2(target.x-lane,target.z-1.09);
    pose(t,lane,1.09,yaw,target,slide,1-smoothstep(sinceShot,0,.24));
  }
  const target = new THREE.Vector3(3,1.04,1.2);
  const streak = mesh(root,new THREE.CylinderGeometry(.016,.041,1,12),luminous(0xffe29c));
  const axis = new THREE.Vector3(0,1,0);
  const ray = new THREE.Vector3();
  function closeUp(t) {
    const progress = 1-(1-t/1.8)**2;
    const recoil = smoothstep(t,1,1.04)*(1-smoothstep(t,1.06,1.36));
    pose(t,lerp(-1.32,.11,progress),-.44+.5*progress,.48,target,smoothstep(t,0,.57),recoil);
    streak.visible = t >= 1;
    ray.subVectors(target,muzzle);
    streak.scale.y = ray.length();
    streak.quaternion.setFromUnitVectors(axis,ray.normalize());
    streak.position.lerpVectors(muzzle,target,.5);
  }
  function hide() {
    root.visible = streak.visible = false;
  }
  hide();
  return { fight, closeUp, hide, muzzle };
}
