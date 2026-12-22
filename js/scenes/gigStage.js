import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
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
    depthWrite: !compact,
    defines: compact ? { RESCUE_GATE: 1 } : {},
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
        #ifdef RESCUE_GATE
        // Dark center behind faces, moving filaments and a segmented brass rim.
        float spin = a - time * .65;
        float arc = sin(spin*5. + 14.*r + sin(3.*a + time));
        float thread = pow(.5+.5*arc, 9.) * smoothstep(.35,.92,r);
        float halo = exp(-10.*abs(r-.82));
        vec3 ink = vec3(.006,.012,.055);
        vec3 color = ink + vec3(.025,.29,.66)*(halo + thread*.57);
        float tick = smoothstep(.89,.95,cos(48.*a - time*2.));
        float brass = smoothstep(.90,.914,r)*(1.-smoothstep(.945,.96,r));
        color += vec3(1.,.54,.12)*(brass*(.16+tick) + 1.7*pow(r,36.));
        gl_FragColor = vec4(color,1.);
        #else
        float swirl = sin(a*5. + r*20. - time*6. + sin(a*7. - time*4.));
        float wave = sin(r*42. + swirl*1.8 - time*8.);
        vec3 sky = mix(vec3(.01,.03,.12),vec3(.1,.42,.95),.4+.25*wave+.2*swirl);
        gl_FragColor = vec4(mix(sky,vec3(3.,1.6,.45),pow(r,7.)),1.);
        #endif
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  const gold = luminous(0xffde78);
  ring(gate, 1, compact ? .012 : .035, gold);
  ring(gate, compact ? 1.045 : 1.09, .008, gold);
  const sparks = particles(gate, compact ? 95 : 450, 0xffdf75, compact ? .014 : .027, 1);
  const positions = sparks.geometry.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const a = Math.random() * tau;
    const radius = .94 + Math.pow(Math.random(), 3) * .58;
    positions.setXYZ(i, radius * Math.cos(a), radius * Math.sin(a), Math.random() * .3);
  }
  for (let i = 0; i < 12; i += compact ? 6 : 1) {
    const a = i * tau / 12;
    glow(gate, 0xff9a28, compact ? .31 : .72, Math.cos(a), Math.sin(a), .04);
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

// Pairs of near-field monitors frame the studio and become stage barricades.
export function monitors(parent, color) {
  const shell = new THREE.MeshStandardMaterial({ color:0x151528, roughness:.6 });
  const trim = metal(0x95828d);
  const light = luminous(color);
  const pair = [];
  for (const side of [-1,1]) {
    const cabinet = new THREE.Group();
    cabinet.rotation.y = -side * .23;
    parent.add(cabinet);
    mesh(cabinet,new THREE.BoxGeometry(.77,1.31,.62),shell,0,.655);
    for (const [y, radius] of [[.43,.305],[1.01,.14]]) {
      ring(cabinet,radius,.022,trim,0,y,.314);
      ring(cabinet,radius*.85,.008,light,0,y,.319);
      mesh(cabinet,new THREE.SphereGeometry(radius*.5,16,8),trim,0,y,.315).scale.z = .39;
    }
    mesh(cabinet,new THREE.BoxGeometry(.6,.022,.01),light,0,1.24,.314);
    pair.push(cabinet);
  }
  return pair;
}

function studioBooth(scene) {
  const booth = new THREE.Group();
  scene.add(booth);
  const speakers = monitors(booth,0xffb353);
  const mixer = new THREE.Group();
  booth.add(mixer);
  mixer.position.set(0,.45,.96);
  mixer.rotation.x = .35;
  mesh(mixer,new THREE.BoxGeometry(4,.17,.68),new THREE.MeshStandardMaterial({color:0x201828}));
  const slots = luminous(0x090814);
  const silver = metal(0xcead93);
  const meters = [];
  const amber = luminous(0xffab45);
  const mint = luminous(0x87ffce);
  for (let i = 0; i < 24; i++) {
    const x = (i-11.5)*.14;
    const meter = mesh(mixer,new THREE.BoxGeometry(.075,.01,.23),i%4 ? amber : mint,x,.09,-.14);
    meters.push(meter);
    mesh(mixer,new THREE.BoxGeometry(.018,.006,.26),slots,x,.09,.15);
    const fader = mesh(mixer,new THREE.BoxGeometry(.085,.033,.063),silver,x,.11,.14+.08*Math.cos(i*5));
    mesh(fader,new THREE.BoxGeometry(.077,.003,.009),slots,0,.017);
  }
  return (visible, t, aspect, fade) => {
    booth.visible = visible;
    if (!visible) return;
    booth.position.y = -1.5 * fade;
    speakers.forEach((speaker,i) => {
      speaker.position.set((i*2-1)*clamp(aspect*.85,.86,1.54),0,.33);
    });
    meters.forEach((meter,i) => {
      meter.scale.z = .56 + .39*Math.sin(t*5+i*1.5)*Math.cos(t*3-i);
      meter.position.z = -.03 - .115*meter.scale.z;
    });
  };
}

function performer(scene, photo) {
  const hero = makePerson({
    photo, top: 0x982452, bottom: 0x151428, shoes: 0x282438, jacket: true,
    skin: 0xd29b76, hair: 0x2a1712, party: true, closeUp:true,
  });
  const thread = metal(0xffc878);
  for (const arm of [hero.armL,hero.armR]) {
    ring(arm.userData.elbow,.049,.0035,thread,0,-.223).rotation.x = Math.PI/2;
    ring(arm.userData.elbow,.048,.002,thread,0,-.212).rotation.x = Math.PI/2;
  }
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

// Keep the rig playable while the Blender costumes stream in. Each GLB
// pivot is in the local space of its corresponding joint or enemy.
export function dressCast(hero, enemies, signal) {
  new GLTFLoader().load('assets/gig-costumes.glb', ({scene}) => {
    if (signal.aborted) return;
    const tux = scene.getObjectByName('SatinRabbit');
    // The standard jacket and neck are sewn into a single rigid mesh.
    for (const piece of hero.torso.children) {
      if (piece.isMesh) piece.visible = false;
    }
    mesh(hero.torso,new THREE.CylinderGeometry(.059,.071,.116,24),hero.head.material,0,.567,.021);
    tux.traverse(part => {
      if (part.material?.name === 'Wine velvet') part.material.color.setHex(0x6c173b);
    });
    hero.torso.add(tux);
    const model = scene.getObjectByName('Sorcerer');
    for (const enemy of enemies) {
      const costume = model.clone();
      costume.traverse(part => {
        if (part.material?.name !== 'Mantle') return;
        part.material = part.material.clone();
        part.material.color.setHex(enemy.color);
      });
      enemy.base.visible = false;
      enemy.body.add(costume);
    }
    enemies[0].crown.add(scene.getObjectByName('Sunburst'));
  },undefined,() => console.warn('Gig costumes unavailable, using stage outfits.'));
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
  const key = new THREE.DirectionalLight(0xffdecb,1.45);
  key.position.set(2,1.8,3);
  scene.add(fill, rim, key);
  const snow = particles(scene, window.__lowPower ? 660 : 1300, 0xe3f5ff, .024, 14);
  snow.position.set(0, 1, -3.7);
  const portal = makePortal(scene);
  const booth = studioBooth(scene);
  const { hero, holdPhone, holdMic, phone, mic } = performer(scene, faces.christian);
  const actor = hero.group;
  camera.rotation.set(0,0,0);
  let venue;
  let clock = 0;

  function frame(name, dt, x, y, z, fov, pitch = 0) {
    clock += dt;
    if (name !== venue) {
      for (const key in plates) plates[key].visible = key === name;
      venue = name;
      rim.color.set(name === 'studio' ? 0xff9042 : name === 'palace' ? 0x599cff : 0xff3287);
      key.color.set(name === 'palace' ? 0xadcfff : 0xffdec1);
      snow.visible = name === 'palace';
    }
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    camera.rotation.x = pitch;
    camera.position.set(x, y, z);
    camera.updateMatrixWorld();
    const height = 2 * Math.tan(THREE.MathUtils.degToRad(fov / 2));
    const plate = plates[name];
    const scale = height * 50 * Math.max(1, camera.aspect / 1.5) * 1.06;
    plate.rotation.x = pitch;
    plate.position.set(x * .5, y + 50*Math.sin(pitch), z - 50*Math.cos(pitch));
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
    booth(false);
    actor.visible = false;
  }

  function act(dt, pose, pace = 0) {
    actor.visible = true;
    actor.position.set(0,0,0);
    actor.rotation.set(0,0,0);
    if (pose === 'run' || pace) hero.animateWalk(dt, pace || 1.4);
    else hero.animateIdle(clock,dt);
    const onCall = pose === 'call';
    const expression = hero.headGroup.userData.expression;
    if (expression) {
      expression[0] = Math.max(0,1-Math.abs(clock%3.74-2.93)*12);
      expression[1] = pose === 'sing' ? .48+.29*Math.sin(clock*13)+.21*Math.sin(clock*21) : 0;
    }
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
    const callZ = 2.65 + .11 * Math.cos(clock*.72);
    const z = jumping ? THREE.MathUtils.lerp(callZ,4.7,clamp(t,0,1)) - zoom * 4.6
      : studio ? callZ : 4.7 - .45 * land;
    // Leave the right half of the landing shot for the palace host.
    const landingHeight = camera.aspect > 1 ? .46 : .63;
    const slide = studio ? .14*Math.sin(clock*.52)*(jumping ? 1-clamp(t,0,1) : 1) : shake;
    const focus = studio ? .26 * (jumping ? 1-clamp(t,0,1) : 1) : 0;
    frame(studio ? 'studio' : 'palace', dt, slide, arriving ? landingHeight : .73 + focus + shake, z, 42);
    booth(studio, clock, camera.aspect, jumping ? clamp(t,0,1) : 0);
    act(dt, studio ? (!jumping || t < 1 ? 'call' : 'run') : 'rest');
    if (phase === 'call') {
      const nod = Math.sin(clock*5)*Math.pow(Math.max(0,Math.sin(clock*1.55)),3);
      actor.position.x = slide*.65;
      actor.rotation.y = .25*Math.sin(clock*.78);
      hero.headGroup.rotation.x += .1*nod;
      hero.armL.rotation.z = -.34 - .21*Math.cos(clock*2);
      hero.armL.userData.elbow.rotation.x = -1.1 + .54*Math.sin(clock*2);
    } else if (jumping) {
      portal(clock, clamp((t - 1) * 2, 0, 1) + zoom * .65);
      actor.rotation.y = -Math.PI * clamp((t - 1.1) * 2, 0, 1);
      actor.position.set(0, Math.sin(run * Math.PI) * .4, -2.35 * run);
    } else if (arriving) {
      portal(clock, 1 - land);
      actor.position.set(-Math.min(.39, camera.aspect * .78), .8 * (1 - land), -1.5 * (1 - land));
      actor.rotation.y = .4 * land;
      hero.legL.rotation.x = -.7 * (1 - land);
      hero.legR.rotation.x = .55 * (1 - land);
      hero.torso.rotation.x += .35 * Math.sin(land*Math.PI);
      hero.armL.rotation.z = -1.1 + .65 * land;
    } else if (phase === 'raid' || phase === 'ready') {
      actor.rotation.y = -2.55 * (phase === 'ready' ? 1 : clamp(t * 2, 0, 1));
      actor.position.x = -Math.min(.86,camera.aspect*.53);
      hero.armL.rotation.x = -.92;
    } else if (phase === 'won') {
      hero.torso.rotation.x = -.06;
      hero.headGroup.rotation.x = -.1;
      hero.armL.rotation.z = -2.44 + .29*Math.sin(t*3);
    }
  }

  // Travel sideways with the legs while the shoulders track the locked target.
  function strafe(dt, x, velocity, target, recoil, stagger, slide) {
    actor.visible = true;
    phone.visible = mic.visible = false;
    const stride = Math.abs(velocity);
    hero.animateWalk(dt,stride);
    actor.position.set(x,0,2.35);
    const yaw = target ? Math.atan2(x-target.x,actor.position.z-target.z) : 0;
    const pivot = velocity * 1.13;
    actor.rotation.set(0,Math.PI + yaw - pivot,0);
    hero.torso.rotation.y += pivot;
    hero.torso.rotation.x += .16 - .22*recoil - .38*stagger + .34*slide;
    hero.torso.rotation.z += .16*velocity;
    hero.headGroup.rotation.x -= .1;
    hero.armL.rotation.set(-.68,0,-.37-.55*slide);
    hero.armL.userData.elbow.rotation.x = -.92;
    hero.armR.rotation.set(-1.13-.23*recoil,0,.17);
    hero.armR.userData.elbow.rotation.set(-.66,0,0);
  }

  return { frame, story, act, hero, strafe };
}
