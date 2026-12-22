import * as THREE from 'three';
import { makePerson } from '../engine/character.js';

const tau = Math.PI * 2;
const clamp = THREE.MathUtils.clamp;

export function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const part = new THREE.Mesh(geometry, material);
  part.position.set(x, y, z);
  parent.add(part);
  return part;
}

export function luminous(color) {
  return new THREE.MeshBasicMaterial({ color, toneMapped: false });
}

export function metal(color) {
  return new THREE.MeshStandardMaterial({ color, roughness: .3, metalness: .7 });
}

export function ring(parent, radius, tube, material, x, y, z) {
  return mesh(parent, new THREE.TorusGeometry(radius, tube, 6, 56), material, x, y, z);
}

export function glow(parent, color, size, x, y, z) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(32,32,0,32,32,32);
  gradient.addColorStop(0, '#ffffff');
  gradient.addColorStop(.23, '#ffffff88');
  gradient.addColorStop(1, '#ffffff00');
  ctx.fillStyle = gradient;
  ctx.fillRect(0,0,64,64);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(canvas), color, transparent: true,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  sprite.position.set(x, y, z);
  sprite.scale.setScalar(size);
  parent.add(sprite);
  return sprite;
}

function particles(parent, count, color, size, spread) {
  const coordinates = new Float32Array(count * 3);
  for (let i = 0; i < coordinates.length; i++) coordinates[i] = (Math.random() - .5) * spread;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(coordinates, 3));
  const material = new THREE.PointsMaterial({ color, size, transparent: true, depthWrite: false });
  const points = new THREE.Points(geometry, material);
  parent.add(points);
  return points;
}

export function makePortal(scene, compact = false) {
  const gate = new THREE.Group();
  scene.add(gate);
  if (!compact) gate.position.set(0, 1.12, -1.75);
  const disk = mesh(gate, new THREE.CircleGeometry(1, 80), new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    vertexShader: `
      varying vec2 p;
      void main() {
        p = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec2 p;
      uniform float time;
      void main() {
        float r = length(p);
        float a = atan(p.y,p.x);
        float swirl = sin(a*5. + r*20. - time*6. + sin(a*7. - time*4.));
        float wave = sin(r*42. + swirl*1.8 - time*8.);
        vec3 sky = mix(vec3(.01,.03,.12),vec3(.1,.42,.95),.4+.25*wave+.2*swirl);
        gl_FragColor = vec4(mix(sky,vec3(3.,1.6,.45),pow(r,7.)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  const gold = luminous(0xffde78);
  ring(gate, 1, .035, gold);
  ring(gate, 1.09, .008, gold);
  const sparks = particles(gate, compact ? 125 : 450, 0xffdf75, .027, 1);
  const positions = sparks.geometry.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const a = Math.random() * tau;
    const radius = .94 + Math.pow(Math.random(), 3) * .58;
    positions.setXYZ(i, radius * Math.cos(a), radius * Math.sin(a), Math.random() * .3);
  }
  for (let i = 0; i < 12; i += compact ? 6 : 1) {
    const a = i * tau / 12;
    glow(gate, 0xff9a28, .72, Math.cos(a), Math.sin(a), .04);
  }
  return (time, scale) => {
    gate.visible = scale > 0;
    gate.scale.set(scale, 1.09 * scale, scale);
    disk.material.uniforms.time.value = time;
    sparks.rotation.z = time * 1.8;
  };
}

// Solve a fixed grip in the singer's chest space. Both props follow the
// forearm when he turns, breathes or leans into a note.
function gripPose(arm, prop, target, direction) {
  const reach = target.clone().sub(arm.position);
  const length = reach.length();
  reach.normalize();
  const upper = .3, lower = .31;
  const along = (upper*upper - lower*lower + length*length)/(2*length);
  const pole = new THREE.Vector3(.3,-1,.75);
  pole.addScaledVector(reach,-pole.dot(reach)).normalize();
  const elbow = reach.clone().multiplyScalar(along)
    .addScaledVector(pole,Math.sqrt(upper*upper-along*along));
  const forearm = reach.multiplyScalar(length).sub(elbow).normalize();
  const y = elbow.normalize().negate();
  const x = y.clone().cross(forearm).normalize();
  const z = x.clone().cross(y);
  const shoulder = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z));
  const bend = -Math.acos(-y.dot(forearm));
  const wrist = shoulder.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),bend));
  prop.quaternion.copy(wrist.invert()).multiply(direction);
  return () => {
    arm.quaternion.copy(shoulder);
    arm.userData.elbow.rotation.set(bend,0,0);
  };
}

function performer(scene, photo) {
  const hero = makePerson({
    photo, top: 0x642552, bottom: 0x131027, shoes: 0xf9ead3, jacket: true,
    skin: 0xd29b76, hair: 0x2a1712, party: true,
  });
  scene.add(hero.group);
  const elbow = hero.armR.userData.elbow;
  const phone = mesh(elbow, new THREE.BoxGeometry(.088, .183, .017), metal(0x17182a), 0,-.31,0);
  mesh(phone, new THREE.BoxGeometry(.075,.162,.003), luminous(0x76dfda), 0,0,.009);
  const mic = new THREE.Group();
  elbow.add(mic);
  mic.position.set(0,-.31,0);
  mesh(mic, new THREE.CylinderGeometry(.026,.018,.21,16), metal(0x26243b));
  mesh(mic, new THREE.SphereGeometry(.044,16,10), metal(0xd9ae6b), 0,-.108,0);
  ring(mic,.027,.006,luminous(0x66ffff),0,-.06,0).rotation.x = Math.PI / 2;
  const holdPhone = gripPose(hero.armR, phone, new THREE.Vector3(.139,.632,.083),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(.14,-1.29,.13)));
  const holdMic = gripPose(hero.armR, mic, new THREE.Vector3(.076,.549,.284),
    new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,-1,0),new THREE.Vector3(-.54,.54,-.65).normalize()));
  return { hero, holdPhone, holdMic, phone, mic };
}

export function gigStage({ scene, camera, faces }) {
  const plates = {};
  for (const name of ['studio','palace','stadium']) {
    const texture = new THREE.TextureLoader().load('assets/gig-' + name + '.webp');
    texture.colorSpace = THREE.SRGBColorSpace;
    plates[name] = mesh(scene, new THREE.PlaneGeometry(1,1), new THREE.MeshBasicMaterial({
      map: texture, toneMapped: false, depthWrite: false,
    }));
    plates[name].renderOrder = -10;
  }
  const fill = new THREE.DirectionalLight(0xffead1, 1.75);
  fill.position.set(-3, 4, 4);
  const rim = new THREE.DirectionalLight(0xffab52, 3);
  rim.position.set(2,2,-2);
  scene.add(fill, rim);
  const snow = particles(scene, window.__lowPower ? 660 : 1300, 0xe3f5ff, .024, 14);
  snow.position.set(0, 1, -3.7);
  const portal = makePortal(scene);
  const { hero, holdPhone, holdMic, phone, mic } = performer(scene, faces.christian);
  const actor = hero.group;
  camera.rotation.set(0,0,0);
  let venue;
  let clock = 0;

  function frame(name, dt, x, y, z, fov) {
    clock += dt;
    if (name !== venue) {
      for (const key in plates) plates[key].visible = key === name;
      venue = name;
      rim.color.set(name === 'studio' ? 0xff9042 : name === 'palace' ? 0x599cff : 0xff3287);
      snow.visible = name === 'palace';
    }
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    camera.position.set(x, y, z);
    camera.updateMatrixWorld();
    const height = 2 * Math.tan(THREE.MathUtils.degToRad(fov / 2));
    const plate = plates[name];
    const scale = height * 50 * Math.max(1, camera.aspect / 1.5) * 1.06;
    plate.position.set(x * .5, y, z - 50);
    plate.scale.set(scale * 1.5, scale, 1);
    if (snow.visible) {
      const positions = snow.geometry.attributes.position;
      for (let i = 0; i < positions.count; i++) {
        const next = positions.getY(i) - dt * (.55 + .1 * (i % 6));
        positions.setY(i, next < -6 ? 8 : next);
      }
      positions.needsUpdate = true;
      snow.position.x = Math.sin(clock) * .45;
    }
    portal(clock, 0);
    actor.visible = false;
  }

  function act(dt, pose) {
    actor.visible = true;
    actor.position.set(0,0,0);
    actor.rotation.set(0,0,0);
    if (pose === 'run') hero.animateWalk(dt, 1.4);
    else hero.animateIdle(clock,dt);
    const onCall = pose === 'call';
    phone.visible = onCall;
    mic.visible = pose === 'sing';
    if (onCall) {
      holdPhone();
      hero.headGroup.rotation.z = -.11;
    }
    if (mic.visible) {
      holdMic();
      hero.headGroup.rotation.y = .17 * Math.sin(clock * 2);
    }
  }

  function story(dt, phase, t) {
    const jumping = phase === 'jump';
    const studio = phase === 'call' || jumping;
    const run = jumping ? clamp((t - 1.45) / 1.15, 0, 1) : 0;
    const arriving = phase === 'arrival';
    const land = arriving ? clamp(t / .8, 0, 1) : 1;
    const zoom = jumping ? clamp((t - 2.5) * 1.8, 0, 1) : 0;
    const shaking = phase === 'raid' && t < .65;
    const shake = shaking ? Math.sin(t * 47) * .045 : 0;
    const z = jumping ? 4.7 - zoom * 4.6 : studio ? 3.55 + .12 * Math.cos(clock) : 4.7 - .45 * land;
    // Leave the right half of the landing shot for the palace host.
    const landingHeight = camera.aspect > 1 ? .46 : .63;
    frame(studio ? 'studio' : 'palace', dt, shake, arriving ? landingHeight : .73 + shake, z, 42);
    act(dt, studio ? (!jumping || t < 1 ? 'call' : 'run') : 'sing');
    if (jumping) {
      portal(clock, clamp((t - 1) * 2, 0, 1) + zoom * .65);
      actor.rotation.y = -Math.PI * clamp((t - 1.1) * 2, 0, 1);
      actor.position.set(0, Math.sin(run * Math.PI) * .4, -2.35 * run);
    } else if (arriving) {
      portal(clock, 1 - land);
      actor.position.set(-Math.min(.39, camera.aspect * .78), .8 * (1 - land), -1.5 * (1 - land));
      actor.rotation.y = .4 * land;
      hero.legL.rotation.x = -.7 * (1 - land);
      hero.legR.rotation.x = .55 * (1 - land);
    } else if (phase === 'raid' || phase === 'ready') {
      actor.rotation.y = -2.55 * (phase === 'ready' ? 1 : clamp(t * 2, 0, 1));
      hero.armL.rotation.x = -.92;
    }
  }

  return { frame, story, act, hero };
}
