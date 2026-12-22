import * as THREE from 'three';
import { glow, luminous, makePortal, mesh } from './gigStage.js';

const { lerp, smoothstep } = THREE.MathUtils;

// Muzzle (or spell) locations in the two rows of the character atlas.
const cast = [
  ['Stacy', .72, .21, 0xff8044],
  ['Olivia', .70, .27, 0xffdc70],
  ['Harambe', .79, .78, 0x3caeff],
  ['Fidel Castro', .25, .21, 0x44eaff],
  ['Mark', .33, .20, 0xffbf46],
  ['Kylie', .66, .26, 0xffe877],
  ['Jim Martucci', .49, .26, 0xff9c39],
  ['Khaleesi', .26, .15, 0xff6b1c],
];

function reliefs() {
  const atlas = new THREE.TextureLoader().load('assets/gig-rescue.webp');
  atlas.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({ map:atlas, alphaTest:.56, toneMapped:false });
  const figures = cast.map(([name],i) => {
    const geometry = new THREE.PlaneGeometry(2/3,1,48,72);
    const uv = geometry.attributes.uv;
    for (let j = 0; j < uv.count; j++) {
      uv.setXY(j,(uv.getX(j)+i%4)/4,(uv.getY(j)+1-Math.floor(i/4))/2);
    }
    const actor = new THREE.Mesh(geometry,material);
    actor.name = name;
    return actor;
  });
  new THREE.ImageLoader().load('assets/rescue-depth.png',image => {
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image,0,0);
    const pixels = ctx.getImageData(0,0,image.width,image.height).data;
    for (const [i,actor] of figures.entries()) {
      const { position } = actor.geometry.attributes;
      for (let j = 0; j < position.count; j++) {
        const x = j%49 + (i%4)*49;
        const y = Math.floor(j/49) + Math.floor(i/4)*73;
        position.setZ(j,(pixels[4*(x+y*image.width)]/255-.5)*.125);
      }
      position.needsUpdate = true;
      actor.geometry.computeBoundingSphere();
    }
  });
  return figures;
}

export function rescuePortals(world,camera) {
  const formation = new THREE.Group();
  world.add(formation);
  formation.visible = false;
  const shots = new THREE.Group();
  world.add(shots);
  shots.visible = false;
  const allies = reliefs().map((actor,i) => {
    const [,x,y,color] = cast[i];
    const group = new THREE.Group();
    formation.add(group);
    const gate = new THREE.Group();
    group.add(gate,actor);
    gate.position.z = -.12;
    const portal = makePortal(gate,true);
    const muzzle = glow(actor,color,.32,(x-.5)*2/3,.5-y,.075);
    const beam = mesh(shots,new THREE.CylinderGeometry(.6,1,1,7),luminous(color));
    return { group, gate, actor, portal, muzzle, beam };
  });
  const from = new THREE.Vector3();
  const to = new THREE.Vector3();
  const axis = new THREE.Vector3(0,1,0);
  const direction = new THREE.Vector3();

  // One continuous sweep across the two wings, with a closer view of the
  // speaker. Stack the gates on phones so faces remain legible in portrait.
  function reveal(t,dt,stage,half) {
    const portrait = camera.aspect < 1.1;
    const size = portrait ? Math.min(.82,camera.aspect*1.25) : Math.min(1.15,camera.aspect*.64);
    const pan = smoothstep(t,15.04,16.06) - smoothstep(t,20,20.55);
    const focusFidel = smoothstep(t,13.2,13.6)*(1-smoothstep(t,15.04,15.6));
    const focusKylie = smoothstep(t,18.25,18.75)*(1-smoothstep(t,19.5,20.16));
    const focus = focusFidel + focusKylie;
    const height = lerp(size,portrait ? 1.36 : 2.2,focus);
    const spacing = height*(1+.98*focus);
    const baseline = portrait ? .09 : .035;
    const gap = camera.aspect*2.42;
    const lateral = lerp(-gap,gap,pan);
    const slide = .05*Math.min(camera.aspect,1)*Math.sin(t*1.7);
    formation.position.copy(camera.position);
    formation.position.z -= 4;
    formation.scale.setScalar(4*half);
    for (const [i,ally] of allies.entries()) {
      const { group, gate, actor, portal } = ally;
      const left = i < 4;
      const col = portrait ? i%2-.5 : i%4-1.5;
      const row = portrait ? .5-Math.floor(i%4/2) : 0;
      const age = t-(left ? 6.92 : 15.18)-.24*(i%4);
      group.visible = age > 0 && (left ? pan < .98 : pan > .02);
      if (!group.visible) continue;
      const step = smoothstep(age,.18,1.05);
      ally.muzzle.visible = false;
      const x = (left ? -gap : gap)-lateral + slide;
      const centerX = portrait ? .5*focus : 1.5*focusFidel-.5*focusKylie;
      const centerY = portrait ? .5*(focusKylie-focusFidel) : 0;
      group.position.set(x+(col-centerX)*spacing*.71,
        baseline+(row-centerY)*spacing*.98-focus*height*.28,0);
      group.scale.setScalar(height);
      group.rotation.y = -.09*col + slide;
      gate.scale.set(.68,1,1);
      portal(t+i,.51*smoothstep(age,0,.48));
      actor.visible = age > .2;
      const recoil = t > 19.45 ? Math.max(0,Math.cos(28*t+i)) : 0;
      actor.scale.setScalar(Math.sqrt(step));
      actor.position.set(0,-.11*(1-step),-.1+.19*step-.017*recoil);
      actor.rotation.x = -.04*recoil;
    }
    if (pan > 0 && pan < 1) {
      stage.act(dt,'turn');
      const hero = stage.hero;
      hero.group.position.set(-lateral*half*2.15,.06,camera.position.z-2.15);
      hero.group.rotation.y = Math.PI + lerp(.78,-.78,pan);
      hero.headGroup.rotation.y = .56-pan*1.12;
    }
  }

  return (t,dt,stage) => {
    formation.visible = (t >= 6.92 && t < 12.65) || (t >= 13.53 && t < 21.2);
    shots.visible = (t >= 19.45 && t < 21.2) || (t >= 23.55 && t < 29.49);
    const half = Math.tan(camera.fov*Math.PI/360);
    if (formation.visible) reveal(t,dt,stage,half);
    if (!shots.visible) return;
    const width = half*camera.aspect;
    for (const [i,{ beam, muzzle, group }] of allies.entries()) {
      const side = i < 4 ? -1 : 1;
      const volley = t >= 27 || Math.sin(t*22+i*3.9) > -.3;
      muzzle.visible = beam.visible = volley && (group.visible || !formation.visible);
      if (!beam.visible) continue;
      if (formation.visible) {
        muzzle.getWorldPosition(from);
        to.set(side*width*1.6,half*(i%4-1.6)*.34,-.9).add(camera.position);
      } else {
        from.set(side*width*1.14,(i%4-1.55)*half*.45,-1).add(camera.position);
        const spread = 1-smoothstep(t,26.65,27.65);
        to.set(side*width*(i%4)*spread,1.7+.42*Math.sin(i+t*4)*spread,-.9);
      }
      direction.subVectors(to,from);
      const radius = .01+.012*smoothstep(t,27,28.5);
      beam.scale.set(radius,direction.length(),radius);
      beam.quaternion.setFromUnitVectors(axis,direction.normalize());
      beam.position.lerpVectors(from,to,.5);
    }
  };
}
