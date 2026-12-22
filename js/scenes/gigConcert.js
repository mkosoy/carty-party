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

// Keep the faces textured. Bake clothing and raised arms into one draw per
// friend, then move the whole pose with the beat.
function fanRow(faces) {
  const row = new THREE.Group();
  cast.forEach(([name, top, hairStyle], i) => {
    const person = makePerson({ photo: faces[name], top, hairStyle, party: true });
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
  return row;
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
  return (t, aspect) => bursts.forEach((burst,i) => {
    const beat = (t * .55 + i/3) % 1;
    burst.position.x = (i-1) * Math.min(4, aspect * 3.1);
    burst.position.y = 4 + .45 * (i%2) - beat * beat * 1.5;
    burst.scale.setScalar(.08 + Math.sqrt(beat) * 1.58);
    burst.material.opacity = 1 - beat * beat;
    burst.rotation.z = t * .25;
  });
}

export function gigConcert({ scene, faces, camera }, stage) {
  const show = new THREE.Group();
  scene.add(show);
  const row = fanRow(faces);
  show.add(row);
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
  mesh(show,new THREE.BoxGeometry(13,.06,.09),luminous(0x87fcff),0,.41,-2.2);
  // Put the singer on a raised, edge-lit riser in front of the crowd.
  const riser = new THREE.Group();
  show.add(riser);
  const deck = new THREE.MeshStandardMaterial({ color:0x211333, metalness:.45, roughness:.35 });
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
  function update(dt, cue, t, time) {
    show.visible = true;
    // Cut to a tracking shot of the front row before returning to the singer.
    const fans = cue === 1 && t < 6;
    riser.visible = !fans;
    const x = fans ? THREE.MathUtils.lerp(-4.45, 4.45, t/6) : 0;
    stage.frame('stadium',dt,x,fans ? .84 : .81, fans ? .68 : 4.9, 43);
    if (!fans) {
      stage.act(dt,'sing');
      const { hero } = stage;
      const size = Math.min(1.88,camera.aspect*2.78);
      drums.scale.setScalar(size);
      drums.position.set(Math.min(1.35,camera.aspect*1.05),.5,-1.48);
      hero.group.position.x = -Math.min(.42,camera.aspect*.76);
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
    }
    row.children.forEach((person,i) => {
      person.position.y = -.63 + (.04 + .13 * Math.min(1,cue)) * Math.sin(time * 6.28 + i);
      person.rotation.z = Math.sin(i + time * 3.14) * .09;
    });
    spots.forEach((spot,i) => {
      spot.rotation.z = Math.sin(i + time * .94) * .86;
    });
    rockets.visible = cue >= 3;
    if (rockets.visible) burst(t, camera.aspect);
  }
  return { update };
}
