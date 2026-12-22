import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makePerson } from '../engine/character.js';
import { surface } from '../engine/finish.js';

function add(parent, geometry, material, x, y, z) {
  const mesh = new THREE.Mesh(geometry,material);
  mesh.position.set(x,y,z);
  parent.add(mesh);
  return mesh;
}

function solid(color) {
  return new THREE.MeshStandardMaterial({ color, roughness:.68 });
}

// Batch rigid fittings by finish, leaving the spinning discs independent.
function batchDeck(group, moving = []) {
  const batches = new Map();
  for (const part of group.children) {
    if (moving.includes(part)) continue;
    if (!batches.has(part.material)) batches.set(part.material,[]);
    batches.get(part.material).push(part);
  }
  for (const [material,parts] of batches) {
    if (parts.length < 2) continue;
    const geometry = mergeGeometries(parts.map(part => {
      part.updateMatrix();
      return part.geometry.applyMatrix4(part.matrix);
    }));
    group.remove(...parts);
    add(group,geometry,material,0,0,0);
  }
}

function deck(parent) {
  const casing = solid(0x1a1920);
  const metal = solid(0xe2c598);
  const cyan = new THREE.MeshBasicMaterial({color:0x77ffed});
  const amber = new THREE.MeshBasicMaterial({color:0xffb145});
  const timber = solid(0xc89672);
  timber.map = surface('wood_floor',4,2);
  add(parent,new THREE.BoxGeometry(12,.21,5.6),timber,0,-.105,.4);
  add(parent,new THREE.BoxGeometry(1.62,.062,.69),casing,0,.031,.37);
  add(parent,new THREE.BoxGeometry(1.56,.011,.012),amber,0,.043,.719);
  const table = new THREE.Group();
  parent.add(table);
  table.position.set(0,.972,.37);
  add(table,new THREE.BoxGeometry(1.44,.95,.54),solid(0x4b2d23),0,-.49,0);
  add(table,new THREE.BoxGeometry(1.56,.085,.62),casing,0,0,0);
  add(table,new THREE.BoxGeometry(1.5,.012,.014),amber,0,-.057,.313);
  const platters = [];
  for (const side of [-1,1]) {
    const platter = add(table,new THREE.CylinderGeometry(.188,.19,.03,40),metal,side*.46,.055,0);
    add(platter,new THREE.CylinderGeometry(.172,.172,.014,40),casing,0,.02,0);
    add(platter,new THREE.CylinderGeometry(.064,.064,.016,20),side < 0 ? cyan : amber,0,.03,0);
    add(platter,new THREE.BoxGeometry(.08,.008,.012),cyan,.115,.032,0);
    platters.push(platter);
    for (let i=0; i<4; i++) {
      add(table,new THREE.CylinderGeometry(.016,.017,.036,8),metal,side*.122,.065,i*.088-.17);
      add(table,new THREE.BoxGeometry(.071,.012,.049),i%2 ? amber : cyan,side*(.29+i*.105),.05,.235);
    }
  }
  batchDeck(table,platters);
  const bars = new THREE.InstancedMesh(new THREE.BoxGeometry(.044,.16,.014),
    new THREE.MeshBasicMaterial(),20);
  const transform = new THREE.Object3D();
  table.add(bars);
  for (let i=0; i<20; i++) {
    bars.setColorAt(i,i%4 ? cyan.color : amber.color);
  }
  return (time,pulse) => {
    platters.forEach(disc => disc.rotation.y = time*3.5);
    for (let i=0; i<bars.count; i++) {
      transform.scale.y = .14 + (.65+pulse)*(.5+.5*Math.sin(time*7+i*1.35));
      transform.position.set((i-9.5)*.066,-.34+.08*transform.scale.y,.28);
      transform.updateMatrix();
      bars.setMatrixAt(i,transform.matrix);
    }
    bars.instanceMatrix.needsUpdate = true;
  };
}

// Rotate the whole limb into the pose, then counter-rotate the support
// ankle so the sole stays flat through the knee bend.
function yoga(person, pose, amount, time) {
  const { armL, armR, legL, legR, torso, headGroup } = person;
  const tree = pose === 0 ? amount : 0;
  const moon = pose === 1 ? amount : 0;
  const chair = pose === 2 ? amount : 0;
  const stretch = tree + moon;
  const lean = .32*moon + .021*tree*Math.sin(time*2);
  torso.rotation.z = lean;
  torso.rotation.x = chair*.39;
  headGroup.rotation.x = -.34*chair;
  const pelvis = torso.parent;
  pelvis.position.x = -.08*tree;
  const thigh = -.78*chair, shin = .63*chair;
  pelvis.position.z = .385*Math.sin(thigh) + .365*Math.sin(shin);
  const support = Math.asin(-pelvis.position.x/.75);
  pelvis.position.y = .07 + (.385*Math.cos(thigh) + .365*Math.cos(shin))*Math.cos(support);
  for (const leg of [legL,legR]) {
    leg.rotation.set(thigh,0,0);
    leg.userData.knee.rotation.x = shin-thigh;
    leg.userData.ankle.rotation.set(-shin,0,0);
  }
  legL.rotation.z = support;
  legL.userData.ankle.rotation.z = -support;
  legR.rotation.z = .75*tree;
  legR.userData.knee.rotation.z = -2.37*tree;
  legR.userData.ankle.rotation.z = 1.12*tree;
  for (const arm of [armL,armR]) {
    const side = arm === armL ? -1 : 1;
    // Sweep forward to overhead to leave space for the person on the next mat.
    arm.rotation.set(.04-2.33*chair-3.03*stretch,0,side*(.08-.24*stretch));
    arm.userData.elbow.rotation.set(-.18*(1-amount),0,-side*.18*stretch);
  }
}

export function reunionStage({ scene, camera, faces }) {
  const temple = new THREE.Group(), sunset = new THREE.Group();
  const fill = new THREE.DirectionalLight(0xffe3bf,1.7);
  fill.position.set(-2,4,3);
  const rim = new THREE.DirectionalLight(0xffb66e,2.7);
  rim.position.set(3,3,-4);
  scene.add(temple,sunset,fill,rim);
  const loader = new THREE.TextureLoader();
  const backdrops = ['temple','sunset'].map(name => {
    const tex = loader.load('assets/reunion-' + name + '.webp');
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  });
  const ginny = makePerson({photo:faces.ginny, outfit:'jacket', top:0xe9d8bf, bottom:0x57342d, party:true});
  const stacy = makePerson({photo:faces.stacy, outfit:'active', top:0x508679, bottom:0x283340, shoes:0xf5e6db, party:true});
  const christian = makePerson({photo:faces.christian, outfit:'tee', top:0x2c242f, bottom:0x343436, party:true});
  scene.add(ginny.group);
  temple.add(stacy.group);
  sunset.add(christian.group);
  for (const side of [-1,1]) {
    add(ginny.headGroup,new THREE.TorusGeometry(.018,.003,6,16),solid(0xe7bb61),side*.12,-.063,.026);
    add(christian.headGroup,new THREE.CylinderGeometry(.049,.049,.026,18),solid(0x231e26),
      side*.127,-.01,-.003).rotation.z = Math.PI/2;
  }
  add(christian.headGroup,new THREE.TorusGeometry(.135,.012,8,32,Math.PI),solid(0x282333),0,.01,-.02);
  add(ginny.torso,new THREE.SphereGeometry(.027,12,8),solid(0x387364),0,.321,.167);
  const bottle = new THREE.Group();
  ginny.armR.userData.elbow.add(bottle);
  bottle.position.set(-.05,-.33,.018);
  add(bottle,new THREE.CylinderGeometry(.036,.04,.19,16),solid(0x327c73),0,.027,0);
  add(bottle,new THREE.CylinderGeometry(.028,.036,.024,16),solid(0x327c73),0,.134,0);
  add(bottle,new THREE.CylinderGeometry(.029,.029,.029,16),solid(0xd9b476),0,.159,0);
  const mat = add(temple,new THREE.BoxGeometry(.73,.012,1.88),solid(0x90464f),0,0,0);
  const secondMat = add(temple,mat.geometry,solid(0x426758),0,0,-.86);
  const playDeck = deck(sunset);
  const friends = ['olivia','mark','kylie','mikey'].map((id,i) => {
    const person = makePerson({photo:faces[id],top:[0xaba0c5,0xbc6448,0x358a93,0x917043][i],party:true});
    sunset.add(person.group);
    return person;
  });
  let time = 0, stretch = 0, lastPose = 0, reach = 0;
  let lastWidth, lastHeight;
  camera.fov = 40;
  camera.updateProjectionMatrix();

  function update(dt, mode, pose, progress, pulse, pad) {
    time += dt;
    const dj = mode === 'dj', lesson = mode === 'yoga';
    const portrait = camera.aspect < .9;
    const split = innerHeight <= 560 && camera.aspect >= 1.4;
    if (lastWidth !== innerWidth || lastHeight !== innerHeight) {
      lastWidth = innerWidth;
      lastHeight = innerHeight;
      if (split) camera.setViewOffset(innerWidth,innerHeight,innerWidth*.22,0,innerWidth,innerHeight);
      else camera.clearViewOffset();
    }
    const background = backdrops[Number(dj)];
    background.repeat.set(Math.min(1,camera.aspect/1.5),Math.min(1,1.5/camera.aspect));
    background.offset.set((1-background.repeat.x)/2,(1-background.repeat.y)/2);
    scene.background = background;
    sunset.visible = dj;
    temple.visible = lesson;
    ginny.animateIdle(time,dt);
    bottle.visible = !mode;
    const space = portrait || split ? .63 : 1.01;
    ginny.group.position.set(dj ? -space : lesson ? space : 0,0,mode ? -.86 : 0);
    ginny.group.rotation.y = dj ? .42 : lesson ? -.15 : 0;
    if (lesson) {
      stacy.group.position.x = mat.position.x = -space*.78;
      secondMat.position.x = space;
      stacy.animateIdle(time+.8,dt);
      if (stretch < .04) lastPose = pose;
      stretch = THREE.MathUtils.damp(stretch,lastPose === pose ? progress : 0,9,dt);
      yoga(stacy,lastPose,stretch,time);
      yoga(ginny,lastPose,stretch,time+.6);
    } else if (dj) {
      playDeck(time,pulse);
      christian.animateDance(time*Math.PI);
      reach = THREE.MathUtils.damp(reach,pad,11,dt);
      christian.torso.rotation.x = .09 + .05*pulse;
      christian.headGroup.rotation.x = .09+.12*pulse;
      christian.torso.rotation.z = .055*Math.sin(time*3.14);
      for (const arm of [christian.armL,christian.armR]) {
        const side = arm === christian.armL ? -1 : 1;
        const pressing = pad === side || pad === 0;
        arm.rotation.set(-.07,0,side*(-.16+.48*Math.max(0,side*reach)));
        arm.userData.elbow.rotation.set(-1.55 + (pressing ? .14*pulse : 0),0,0);
      }
      ginny.armL.rotation.z = -2.87 + .12*Math.cos(time*3.14);
      friends.forEach((friend,i) => {
        const side = i%2 ? 1 : -1;
        friend.group.visible = i === 1 || (!split && camera.aspect > 1.62);
        if (!friend.group.visible) return;
        const offset = portrait ? .01 : i < 2 ? .12 : 1.01;
        friend.group.position.set(side*(space+offset)-(side < 0 ? .77 : 0),0,-.48);
        friend.animateDance(time*Math.PI + i*.38);
        friend.armR.rotation.z = (portrait ? 3.05 : 2.87) + .12*Math.cos(time*3.14+i);
        friend.armR.userData.elbow.rotation.set(-.38,0,.13);
        friend.armL.rotation.z = -.32 - .1*Math.sin(time*3.14+i);
      });
    } else {
      const lift = .5-.5*Math.cos(time*1.85);
      ginny.armR.rotation.set(-.24-.97*lift,0,.46);
      ginny.armR.userData.elbow.rotation.set(-1.19-.47*lift,0,0);
      bottle.quaternion.copy(ginny.armR.userData.elbow.quaternion).invert()
        .multiply(ginny.armR.quaternion.clone().invert());
    }
    const frameHeight = lesson ? Math.max(split ? 3.1 : 3.75,2.14/camera.aspect)
      : dj ? Math.max(2.85,2.29/camera.aspect) : 2.27;
    const z = frameHeight / (2*Math.tan(Math.PI/9));
    camera.position.set(.045*Math.sin(time*.55),dj ? 1.93 : 1.53,z);
    const focus = lesson ? (split ? 1.08 : .57) : dj ? (portrait ? .74 : 1.02) : 1.16;
    camera.lookAt(0,focus,0);
  }
  return { update, dispose() {
    camera.clearViewOffset();
    backdrops.forEach(tex => tex.dispose());
  } };
}
