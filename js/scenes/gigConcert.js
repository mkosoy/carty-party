import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makePerson } from '../engine/character.js';
import { glow, luminous, mesh, ring } from './gigStage.js';

const cast = [
  ['tre',0x426057,'short'], ['jim',0x996c41,'short'], ['olivia2',0xbb5272,'bun'],
  ['mark',0x375c92,'short'], ['stacy',0xe94a37,'long'], ['kylie',0x79b4df,'long'],
  ['olivia',0x2b7665,'long'], ['jocelin',0xa92c4f,'long'], ['mikey',0xc09568,'short'],
  ['carmen',0x945998,'bun'], ['hector',0x26779a,'short'],
];

const doubles = [
  { name:'stacy', guest:0, line:'“Wait. Am I pointing that at me?”' },
  { name:'mark', guest:4, line:'“How come he got the jacket?”' },
  { name:'kylie', guest:5, line:'“Okay. Let’s see if she knows the dance.”' },
];
const reactionDuration = doubles.length * 2;

// Keep the faces textured. Bake clothing and raised arms into one draw per
// background friend. Keep the three featured friends articulated.
function fanRow(faces) {
  const row = new THREE.Group();
  const friends = new Map();
  cast.forEach(([name, top, hairStyle], i) => {
    const closeUp = doubles.some(pair => pair.name === name);
    const person = makePerson({ photo: faces[name], top, hairStyle, party: true, closeUp,
      outfit: closeUp && name !== 'mark' ? 'jacket' : null });
    if (closeUp) {
      friends.set(name,person);
      row.add(person.group);
      return;
    }
    person.armL.rotation.z = -2.68;
    person.armR.rotation.z = i%2 ? 2.54 : .36;
    person.group.updateMatrixWorld(true);
    const parts = [];
    const fan = new THREE.Group();
    person.group.traverse(object => {
      if (!object.isMesh) return;
      const mat = object.material;
      if (mat.isMeshBasicMaterial && mat.alphaTest === 0) return;
      const geo = object.geometry.index ? object.geometry.toNonIndexed() : object.geometry.clone();
      geo.applyMatrix4(object.matrixWorld);
      if (mat.isMeshBasicMaterial) {
        mesh(fan,geo,mat);
        return;
      }
      if (!geo.attributes.color) {
        const colors = new Float32Array(geo.attributes.position.count * 3);
        for (let j = 0; j < colors.length; j += 3) mat.color.toArray(colors,j);
        geo.setAttribute('color',new THREE.BufferAttribute(colors,3));
      }
      parts.push(geo);
    });
    mesh(fan,mergeGeometries(parts),new THREE.MeshLambertMaterial({ vertexColors:true }));
    fan.position.set((i-5)*.89,-.62,-2.7);
    row.add(fan);
  });
  return { row, friends };
}

// Hold each two-shot for four beats. The original looks over, checks
// the audience, then recoils as the double mirrors the head tilt.
function doubleTake(friend, guest, t, side) {
  const { smoothstep } = THREE.MathUtils;
  const turn = smoothstep(t,.12,.35) - smoothstep(t,.51,.68) + smoothstep(t,.74,.88);
  const jump = Math.sin(Math.PI*smoothstep(t,.75,1.12));
  const tilt = smoothstep(t,1.03,1.34);
  const nod = Math.sin(Math.PI*smoothstep(t,1.46,1.88));
  friend.animateDance(0);
  friend.group.position.set(-.37*side,.03 + .08*jump,0);
  friend.group.rotation.set(0,.12*side*turn,0);
  friend.torso.rotation.set(-jump*.13,.08*side*turn,side*(.1*jump+.07*tilt));
  friend.headGroup.rotation.set(.18*nod-.07*jump,side*.43*turn,side*(.26*tilt-.12*turn));
  const expression = friend.headGroup.userData.expression;
  expression[0] = Math.max(0,1-Math.abs(t-.64)*19,1-Math.abs(t-1.36)*21);
  expression[1] = .95*smoothstep(t,.74,.86)*(1-smoothstep(t,1.25,1.58));
  friend.armL.rotation.z = -.2-.87*jump-.46*tilt;
  friend.armR.rotation.z = .2+.87*jump+.46*tilt;
  guest.actor.scale.setScalar(1.73);
  guest.actor.position.set(.43*side,.86,0);
  guest.actor.rotation.set(0,-side*.19*turn,0);
  guest.pose?.(1.5);
  if (guest.head) {
    guest.head.rotation.z = -side*.17*smoothstep(t,1.23,1.54);
    guest.head.rotation.x = .18*nod;
  }
}

function fireworks(parent) {
  const colors = [0xffca59,0xff459b,0x55fcff];
  const bursts = colors.map((color,index) => {
    const geometry = new THREE.BufferGeometry();
    const vertices = [];
    for (let i = 0; i < 135; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = .4 + Math.random() * .7;
      for (let tail = 0; tail < 4; tail++) {
        const length = r * (1 - tail * .04);
        vertices.push(Math.cos(a)*length, Math.sin(a)*length, Math.random()*.08);
      }
    }
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    const burst = new THREE.Points(geometry,new THREE.PointsMaterial({
      color, size:.053, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false,
    }));
    burst.position.set((index-1)*3.8,4,-6);
    parent.add(burst);
    return burst;
  });
  return (t, aspect, hits) => bursts.forEach((burst,i) => {
    const beat = (t * .55 + i/3) % 1;
    burst.position.x = (i-1) * Math.min(4, aspect * 3.1);
    burst.position.y = 4 + .45 * (i%2) - beat * beat * 1.5;
    burst.scale.setScalar(.08 + Math.sqrt(beat) * (1.1 + hits*.17));
    burst.geometry.setDrawRange(0,156+hits*48);
    burst.material.opacity = 1 - beat * beat;
    burst.rotation.z = t * .25;
  });
}

export function gigConcert({ scene, faces, camera }, stage, allies) {
  const show = new THREE.Group();
  scene.add(show);
  const { row, friends } = fanRow(faces);
  show.add(row);
  const dancers = allies;
  for (const {actor,muzzle} of dancers) {
    muzzle.visible = false;
    show.add(actor);
  }
  const rockets = new THREE.Group();
  show.add(rockets);
  const burst = fireworks(rockets);
  const spots = [];
  for (const side of [-1,1]) {
    for (let i = 0; i < 3; i++) {
      const color = i % 2 ? 0xff33ab : 0x42edff;
      const base = new THREE.Group();
      base.position.set(side * (2.1+i),.04,-3.3);
      show.add(base);
      mesh(base,new THREE.CylinderGeometry(.51,.02,8,12,1,true),new THREE.MeshBasicMaterial({
        color, transparent:true, opacity:.12, blending:THREE.AdditiveBlending, depthWrite:false,
      }),0,4);
      glow(base,color,1.4,0,0,0);
      spots.push(base);
    }
  }
  const barrier = new THREE.MeshStandardMaterial({color:0x17142b,roughness:.64});
  const rail = new THREE.Group();
  show.add(rail);
  mesh(rail,new THREE.BoxGeometry(14,1.62,.14),barrier,0,-.43,-2.2);
  mesh(rail,new THREE.BoxGeometry(14,.043,.17),luminous(0x87fcff),0,.39,-2.2);
  mesh(rail,new THREE.BoxGeometry(14,.012,.17),luminous(0xd45188),0,.29,-2.2);
  const crowdLights = [];
  for (let i = 0; i < 45; i++) {
    const lamp = mesh(rail,new THREE.BoxGeometry(.18,.56,.02),luminous(0x36a4b6),(i-22)*.308,0,-2.12);
    crowdLights.push(lamp);
  }
  // Put the singer on a raised, edge-lit riser in front of the crowd.
  const riser = new THREE.Group();
  show.add(riser);
  const deck = new THREE.MeshStandardMaterial({ color:0x211333, metalness:.45, roughness:.35 });
  const wings = new THREE.Group();
  show.add(wings);
  wings.position.z = -1.28;
  mesh(wings,new THREE.BoxGeometry(14,.65,1.2),deck,0,-.325,0);
  const balcony = new THREE.Group();
  wings.add(balcony);
  mesh(balcony,new THREE.BoxGeometry(14,1.18,1.3),deck,0,.59,-1.25);
  mesh(balcony,new THREE.BoxGeometry(14,.022,.04),luminous(0x40d6ff),0,1.14,-.6);
  for (const side of [-1,1]) {
    mesh(wings,new THREE.BoxGeometry(5.5,.04,.06),luminous(0xff389a),side*4.24,-.03,.6);
  }
  const drums = new THREE.Group();
  riser.add(drums);
  const kit = new THREE.TextureLoader().load('assets/gig-drums.webp');
  kit.colorSpace = THREE.SRGBColorSpace;
  mesh(drums,new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({
    map:kit,alphaTest:.4,toneMapped:false,
  }),0,.485);
  mesh(drums,new THREE.BoxGeometry(1.05,.37,.52),deck,0,-.185);
  const strip = luminous(0xff389a);
  mesh(drums,new THREE.BoxGeometry(1.06,.018,.53),strip,0,-.015);
  const backlights = [-1,1].map(side => glow(drums,side>0 ? 0x53fff7 : 0xff1daf,.8,side*.39,.61,-.08));
  mesh(riser,new THREE.CylinderGeometry(1.56,1.61,.35,64),deck,0,-.175);
  ring(riser,1.57,.018,luminous(0x50dfff),0,-.025,0).rotation.x = Math.PI/2;
  ring(riser,1.6,.013,luminous(0xff398e),0,-.26,0).rotation.x = Math.PI/2;
  const shadow = mesh(riser,new THREE.CircleGeometry(.43,32),
    new THREE.MeshBasicMaterial({color:0x10041e,transparent:true,opacity:.72}),0,.005);
  shadow.rotation.x = -Math.PI/2;
  shadow.scale.y = .5;
  show.visible = false;
  const runway = new THREE.Group();
  riser.add(runway);
  mesh(runway,new THREE.BoxGeometry(2.24,.29,3.5),deck,0,-.153,2.14);
  const edges = [-1,1].map(side =>
    mesh(runway,new THREE.BoxGeometry(.046,.024,3.5),luminous(0x69ffff),side*1.09,.006,2.14));
  mesh(runway,new THREE.BoxGeometry(2.24,.032,.035),luminous(0x6ef7ff),0,-.05,3.89);
  mesh(runway,new THREE.BoxGeometry(2.24,.013,.035),luminous(0xfb477a),0,-.21,3.89);
  function update(dt, cue, t, time, chorus, hits = 0) {
    show.visible = true;
    const fans = cue === 1 && t < reactionDuration;
    const pair = fans && doubles[Math.floor(t/2)];
    const dancing = cue >= 1 && !fans;
    riser.visible = !fans;
    rail.visible = !fans;
    wings.visible = dancing;
    const narrow = camera.aspect < 1;
    const zoom = Math.min(1, camera.aspect/.78);
    const wideShot = 6.25/zoom;
    const spacing = Math.min(1.09,camera.aspect*(wideShot+1.28)*(narrow ? .143 : .086));
    balcony.visible = narrow;
    rail.position.y = dancing ? (narrow ? 1.94 : 1.04) : 0;
    rail.position.z = dancing && narrow ? -1.3 : 0;
    row.position.copy(rail.position);
    if (fans) row.position.set(0,0,0);
    const distance = chorus ? THREE.MathUtils.smoothstep(t,0,1.42)*2.5 : cue === 3 ? 2.5 : 0;
    if (fans) {
      const push = .19*THREE.MathUtils.smoothstep(t%2,.68,.94);
      stage.frame('stadium',dt,0,narrow ? 1.16 : 1.29,Math.max(2.48,2.68/camera.aspect)-push,43);
    } else {
      // Cut back to the singer, then pull out over four beats to reveal both rows.
      const reveal = cue === 1 ? THREE.MathUtils.smoothstep(t,reactionDuration,reactionDuration+2) : 1;
      const z = dancing ? THREE.MathUtils.lerp(3.65,wideShot,reveal) : 4.9;
      const y = dancing ? THREE.MathUtils.lerp(.97,narrow ? 1.47 : 1.12,reveal) : .81;
      stage.frame('stadium',dt,.07*Math.sin(time*.83),y,z+distance,43);
    }
    runway.visible = Boolean(chorus) || cue === 3;
    if (!fans) {
      const pace = chorus && t < 1.42 ? .66*Math.sin(t*Math.PI/1.42) : 0;
      stage.act(dt,'sing',pace);
      const { hero } = stage;
      const size = Math.min(1.88,camera.aspect*2.78);
      drums.scale.setScalar(size);
      drums.position.set(Math.min(1.35,camera.aspect*1.05),.5,-1.48);
      hero.group.position.x = -Math.min(.42,camera.aspect*.76);
      if (dancing) {
        hero.group.position.x = 0;
        drums.position.set(narrow ? 0 : 1.55*spacing,narrow ? 1.33 : .58,narrow ? -2.58 : -1.72);
        drums.scale.setScalar(spacing*.87);
      }
      if (runway.visible) {
        hero.group.position.set(0,0,distance);
        shadow.position.z = distance;
      }
      shadow.position.x = hero.group.position.x;
      const kick = Math.pow(.5+.5*Math.cos(time*Math.PI*4),4);
      strip.color.setHex(kick>.6 ? 0xb1ffff : 0xff389a);
      backlights.forEach(light => { light.material.opacity = .45 + .55*kick; });
      const beat = Math.sin(time * Math.PI * 2);
      hero.torso.rotation.x = .065 + .045*beat;
      hero.torso.rotation.z = .065*Math.sin(time*3);
      hero.headGroup.rotation.x = -.07 + .07*beat;
      hero.group.rotation.y = Math.sin(time*2) * .27;
      hero.armL.rotation.z = -.65 - .42 * Math.cos(time*3) - (cue >= 2 ? 1.52 : 0);
      hero.armL.userData.elbow.rotation.x = -.55 + .26*beat;
      if (chorus) {
        const side = chorus.side*2-1;
        hero.group.rotation.y = side*.39;
        hero.armL.rotation.z = -1.65-.73*Math.max(0,1-chorus.cheer*3);
        edges.forEach((edge,i) => edge.material.color.setHex(i === chorus.side ? 0xffcc50 : 0x39bbda));
      }
    }
    for (const [name,friend] of friends) {
      friend.group.visible = !fans || pair.name === name;
      if (fans) continue;
      friend.headGroup.userData.expression.fill(0);
      friend.group.rotation.set(0,0,0);
      friend.animateDance(time*Math.PI*2);
    }
    // Fit the outer fans in the final frame, keeping them in place during the pullback.
    const halfRow = (row.children.length-1)/2;
    const rowWidth = (wideShot-row.position.z+2.7)*Math.tan(camera.fov*Math.PI/360)*camera.aspect;
    const fanSpacing = dancing ? Math.min(.89,(rowWidth-.38)/halfRow) : .89;
    row.children.forEach((person,i) => {
      if (fans) {
        person.visible = person === friends.get(pair.name).group;
        return;
      }
      person.visible = true;
      person.position.x = (i-halfRow)*fanSpacing;
      person.position.z = -2.7;
      person.position.y = -.63 + (.04 + .13 * Math.min(1,cue)) * Math.sin(time * 6.28 + i);
      if (chorus && Number(i>=5) === chorus.side) {
        person.position.y += .51*Math.max(0,1-chorus.cheer*3);
      }
      person.rotation.z = Math.sin(i + time * 3.14) * .09;
    });
    dancers.forEach(({ actor,pose },i) => {
      actor.visible = fans ? pair.guest === i : dancing;
      if (!dancing) return;
      // Phones stack a second tier behind the four matching friends.
      const upper = narrow && (i === 2 || i === 3 || i === 6 || i === 7);
      const slot = narrow ? [-1,2,-2.1,1.05,-2,1,-1.05,2.1][i] : [-1,2,-3,4,-2,1,3,-4][i];
      const size = Math.min(1.63,spacing*1.55);
      actor.position.set(slot*spacing,.48*size+(upper ? 1.18 : 0),upper ? -2.53 : -1.28);
      actor.scale.setScalar(size);
      actor.rotation.set(0,-.04*slot,0);
      pose?.(2+(time+i*.5)%2);
    });
    if (fans) {
      doubleTake(friends.get(pair.name),dancers[pair.guest],t%2,pair.guest === 4 ? -1 : 1);
    }
    crowdLights.forEach((lamp,i) => {
      const active = chorus && Number(i>=22) === chorus.side;
      lamp.material.color.setHex(active ? 0xffbd53 : i%3 ? 0x38658b : 0x934266);
      lamp.scale.y = .56 + .41*Math.sin(i*.69+time*5);
      lamp.position.y = .25 - .28*lamp.scale.y;
    });
    spots.forEach((spot,i) => {
      spot.rotation.z = Math.sin(i + time * .94) * .86;
    });
    rockets.visible = cue >= 3 || Boolean(chorus && chorus.cheer < .35);
    if (rockets.visible) burst(t,camera.aspect,chorus?.hits ?? hits);
  }
  return { update, doubles, reactionDuration };
}
