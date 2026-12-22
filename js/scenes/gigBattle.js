import * as THREE from 'three';
import { glow, luminous, mesh, metal, ring } from './gigStage.js';
import { gigEffects } from './gigEffects.js';

const clamp = THREE.MathUtils.clamp;
const waves = [8, 9, 10];
const waveHealth = [11, 10, 9];

function wizard(parent, lane, color) {
  const body = new THREE.Group();
  parent.add(body);
  const robes = new THREE.MeshStandardMaterial({ color, roughness: .64, flatShading: true });
  const gold = metal(0xf2b952);
  const silk = new THREE.MeshStandardMaterial({ color: 0x160e30 });
  const fire = luminous(0xffb6fa);
  // Fluted bell hem, mantled shoulders and a floating split crown.
  const skirt = new THREE.CylinderGeometry(.22, .53, 1.28, 24, 4);
  const pos = skirt.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const angle = Math.atan2(pos.getZ(i), pos.getX(i));
    const pleat = Math.cos(angle * 12) * .09;
    pos.setXYZ(i, pos.getX(i) * (1 + pleat), pos.getY(i) + .07 * Math.cos(angle * 6), pos.getZ(i) * (1 + pleat));
  }
  skirt.computeVertexNormals();
  mesh(body, skirt, robes, 0,.76);
  mesh(body, new THREE.CylinderGeometry(.18,.5,.33,12), silk, 0,1.45);
  mesh(body, new THREE.CylinderGeometry(.2,.51,.12,12), gold, 0,1.4);
  mesh(body, new THREE.OctahedronGeometry(.11), fire, 0,1.23,.34);
  mesh(body, new THREE.SphereGeometry(.31,12,10), robes, 0,1.79).scale.y = 1.18;
  mesh(body, new THREE.SphereGeometry(.245,12,8), silk, 0,1.76,.16).scale.z = .68;
  for (const side of [-1,1]) {
    mesh(body, new THREE.BoxGeometry(.115,.032,.035), fire, side * .095,1.8,.31).rotation.z = side * .25;
    mesh(body, new THREE.ConeGeometry(.074,.46,5), gold, side * .23,2.12).rotation.z = -side * .41;
    mesh(body, new THREE.CylinderGeometry(.09,.18,.65,8), robes, side * .45,1.15,.1).rotation.z = side * .51;
    mesh(body, new THREE.BoxGeometry(.045,1.16,.06), gold, side * .19,.74,.35).rotation.x = -.19;
  }
  const staff = new THREE.Group();
  body.add(staff);
  staff.position.set(.55,1,.22);
  mesh(staff, new THREE.CylinderGeometry(.033,.021,1.88,8), gold);
  ring(staff,.17,.022,gold,0,1,0);
  mesh(staff,new THREE.OctahedronGeometry(.115),fire,0,1);
  const aura = glow(staff,0xf159ff,1,0,1,.1);
  const seal = ring(body,.81,.017,luminous(0xe877ff),0,1.4,-.45);
  for (let i = 0; i < 8; i++) {
    const angle = Math.PI * i / 4;
    mesh(seal,new THREE.OctahedronGeometry(.08),fire,.81*Math.cos(angle),.81*Math.sin(angle)).scale.y = 1.75;
  }
  const hp = mesh(body,new THREE.PlaneGeometry(1.05,.06),luminous(0xffef9c),0,2.61,0);
  mesh(body,new THREE.PlaneGeometry(1.12,.115),luminous(0x170728),0,2.61,-.02);
  const orb = mesh(parent,new THREE.IcosahedronGeometry(.14,1),fire);
  glow(orb,0xe833ff,1.35,0,0,0);
  ring(orb,.22,.02,fire);
  const impact = ring(parent,.45,.03,luminous(0x5affff));
  return { body, hp, seal, orb, staff, aura, impact, lane, origin: new THREE.Vector3(),
    target: new THREE.Vector3(), screen: new THREE.Vector3() };
}

function microphone(parent) {
  const gun = new THREE.Group();
  parent.add(gun);
  const shell = metal(0x3b3148);
  const trim = metal(0xd99639);
  const energy = luminous(0x75fffa);
  const core = mesh(gun,new THREE.CylinderGeometry(.055,.064,.47,24),shell);
  core.rotation.x = -Math.PI / 2;
  mesh(gun,new THREE.SphereGeometry(.088,20,14),trim,0,0,-.225);
  for (let i = 0; i < 9; i++) {
    ring(gun,.089,.004,i === 4 ? energy : shell,0,0,-.178-i*.011);
  }
  for (let i = 0; i < 6; i++) ring(gun,.063,.006,i%2 ? trim : energy,0,0,-.078+i*.019);
  const fins = [];
  for (const side of [-1,1]) {
    const fin = mesh(gun,new THREE.BoxGeometry(.044,.09,.35),trim,side*.075,0,-.03);
    mesh(fin,new THREE.BoxGeometry(.022,.006,.26),energy,0,.045,0);
    fins.push(fin);
  }
  mesh(gun,new THREE.BoxGeometry(.087,.054,.17),shell,0,.06,.105);
  mesh(gun,new THREE.BoxGeometry(.054,.005,.105),energy,0,.09,.11);
  const flare = glow(gun,0x4efbff,.55,0,.04,-.32);
  return { gun, fins, flare };
}

export function gigBattle(game, stage, hud, sound) {
  const { camera, scene, input } = game;
  const world = new THREE.Group();
  scene.add(world);
  const enemies = [wizard(world,0,0x7136a2),wizard(world,-1,0x14676c),wizard(world,1,0x992554)];
  const effects = gigEffects(scene,world,camera,enemies[0].body);
  const { gun, fins, flare } = microphone(world);
  const beam = mesh(world,new THREE.CylinderGeometry(.014,.024,1,8),luminous(0x87fff7));
  const coverBeam = mesh(world,new THREE.CylinderGeometry(.028,.046,1,8),luminous(0xffcd5e));
  const coverOrigin = new THREE.Vector3();
  const support = hud.querySelector('.gig-support');
  let nextCover, coverUntil;
  const muzzle = new THREE.Vector3();
  const axis = new THREE.Vector3(0,1,0);
  const ray = new THREE.Vector3();
  const aim = new THREE.Vector2();
  const pointers = new Map();
  const reticle = hud.querySelector('.gig-reticle');
  const warning = hud.querySelector('.gig-warning');
  const shield = hud.querySelector('meter');
  const count = hud.querySelector('.gig-count');
  let wave, spawned, defeated, health, lastHit, elapsed, cooldown, playerX;
  let firing = false;
  let dodgeUntil = 0, dodgeDirection = 0;
  world.visible = false;

  function release() {
    pointers.clear();
    firing = false;
    dodgeUntil = 0;
    input.reset();
  }

  function point(event) {
    const bounds = hud.getBoundingClientRect();
    aim.set(2 * (event.clientX - bounds.left) / bounds.width - 1,
      1 - 2 * (event.clientY - bounds.top) / bounds.height);
  }
  hud.onpointerdown = event => {
    if (event.button !== 0) return;
    const action = event.target.closest('button')?.dataset.control || 'aim';
    pointers.set(event.pointerId, action);
    hud.setPointerCapture(event.pointerId);
    if (action === 'aim') point(event);
    if (action === 'aim' || action === 'fire') firing = true;
    // A quick tap should clear one spell even between two slow frames.
    if (action === 'left' || action === 'right') {
      dodgeDirection = action === 'right' ? 1 : -1;
      dodgeUntil = elapsed + .13;
    }
  };
  hud.onpointermove = event => {
    if (pointers.get(event.pointerId) === 'aim') point(event);
  };
  hud.onpointerup = hud.onlostpointercapture = event => pointers.delete(event.pointerId);
  hud.onpointercancel = release;

  function spawn(enemy) {
    enemy.body.visible = true;
    enemy.hp.visible = true;
    enemy.orb.visible = enemy.impact.visible = false;
    enemy.life = enemy.max = waveHealth[wave];
    enemy.spawnedAt = elapsed;
    enemy.castAt = elapsed + 2.8 + (spawned % 3) * 1.4 - wave * .28;
    enemy.hitAt = -10;
    spawned++;
  }
  function raid(t) {
    world.visible = true;
    gun.visible = beam.visible = coverBeam.visible = false;
    for (const {body, hp, orb, impact, seal, lane} of enemies) {
      hp.visible = orb.visible = impact.visible = false;
      body.position.set(lane * Math.min(2.9, camera.aspect * 2.25), .32 + .22 * Math.cos(t * 3 + lane), -3);
      body.scale.setScalar(clamp(t * 1.6, .01, 1));
      seal.rotation.z = t * 2;
    }
  }
  function start(index) {
    release();
    hud.hidden = false;
    world.visible = true;
    gun.visible = true;
    wave = index;
    elapsed = spawned = defeated = cooldown = playerX = 0;
    health = 100;
    lastHit = -10;
    aim.set(0,0);
    shield.value = health;
    nextCover = .9;
    coverUntil = 0;
    support.textContent = 'On guard';
    warning.hidden = true;
    beam.visible = coverBeam.visible = false;
    for (const enemy of enemies) spawn(enemy);
    updateCount();
  }
  function updateCount() {
    count.textContent = 'Wave ' + (wave + 1) + ' / 3   ·   ' + defeated + ' of ' + waves[wave] + ' down';
  }
  function stop() {
    world.visible = false;
    hud.hidden = true;
    effects.reset();
    release();
  }
  function finale(t,dt) {
    world.visible = true;
    beam.visible = coverBeam.visible = flare.visible = false;
    for (const enemy of enemies) enemy.impact.visible = false;
    gun.visible = t < 4.65;
    if (gun.visible) {
      const drop = clamp((t-3.96)/.59,0,1);
      gun.position.set(.11-.18*drop,1.34+.04*Math.sin(t*2)-1.55*drop*drop,3.9-.87*drop);
      gun.rotation.set(.17-3.4*drop,.22+drop,-.23-1.6*drop);
    }
    const push = THREE.MathUtils.smoothstep(t,0,4);
    stage.frame('palace',dt,0,1.55,4.6-push*.75,Math.max(48,THREE.MathUtils.radToDeg(2*Math.atan(.36/camera.aspect))));
    effects.finale(t,dt,stage);
  }
  function advance(enemy, dt, span, follow) {
    const { body, orb, staff, seal, impact, lane } = enemy;
    const sinceHit = elapsed - enemy.hitAt;
    impact.visible = sinceHit < .26;
    impact.scale.setScalar(.45 + sinceHit * 6);
    if (!body.visible) {
      if (spawned < waves[wave] && sinceHit > .85) spawn(enemy);
      return false;
    }
    const age = elapsed - enemy.spawnedAt;
    const windup = enemy.castAt - elapsed;
    const charging = windup < 1.15;
    body.scale.setScalar(Math.min(1, age * 3) * (sinceHit < .09 ? .94 : 1));
    body.position.set(playerX * follow + lane * span + Math.sin(elapsed * 1.4 + lane) * .15,
      .14 + .15 * Math.sin(age * 2 + lane), -1.85 - Math.abs(lane) * .5 + .44 * Math.cos(age + lane));
    body.rotation.y = Math.atan2(playerX - body.position.x, camera.position.z - body.position.z);
    enemy.hp.scale.x = enemy.life / enemy.max;
    enemy.aura.scale.setScalar(charging ? 1.7 - windup : .52);
    staff.rotation.z = charging ? .44 - windup * .32 : -.11;
    seal.visible = charging;
    seal.rotation.z += dt * 2;
    enemy.target.copy(body.position);
    enemy.target.y += 1.35;
    enemy.screen.copy(enemy.target).project(camera);
    if (windup <= 0) {
      orb.visible = true;
      staff.localToWorld(enemy.origin.set(0,1,0));
      enemy.aimX = playerX;
      enemy.launched = elapsed;
      enemy.castAt = elapsed + 4.8 - wave * .36;
      sound(680,130,.4);
    }
    if (orb.visible) {
      const progress = Math.min(1, (elapsed - enemy.launched) / 1.45);
      orb.position.set(enemy.aimX, camera.position.y, camera.position.z - .46);
      orb.position.lerp(enemy.origin, 1 - progress);
      orb.position.y += .4 * Math.sin(progress * Math.PI);
      orb.rotation.y += dt * 5;
      if (progress === 1) {
        orb.visible = false;
        if (Math.abs(playerX - enemy.aimX) < .36 && !inCoverShot()) {
          health = Math.max(0, health - 15);
          lastHit = elapsed;
          sound(130,36,.28);
        } else sound(310,820,.15);
      }
    }
    return age > .12;
  }

  function hit(enemy, damage, shot, origin) {
    enemy.hitAt = elapsed;
    enemy.impact.position.copy(enemy.target);
    enemy.impact.position.z += .38;
    ray.subVectors(enemy.target, origin);
    shot.scale.y = ray.length();
    shot.quaternion.setFromUnitVectors(axis, ray.normalize());
    shot.position.lerpVectors(origin,enemy.target,.5);
    enemy.life = Math.max(0, enemy.life - damage);
    if (!enemy.life) {
      sound(420,1310,.32);
      enemy.body.visible = enemy.orb.visible = false;
      defeated++;
      health = Math.min(100, health + 10);
      updateCount();
    }
  }

  function coverFire(halfWidth) {
    if (elapsed >= nextCover) {
      // Cover the player by hitting the wizard closest to casting.
      let caster;
      for (const enemy of enemies) {
        if (!enemy.body.visible || elapsed - enemy.spawnedAt <= .12) continue;
        if (!caster || enemy.castAt < caster.castAt) caster = enemy;
      }
      if (caster) {
        coverOrigin.set(playerX - halfWidth * 2.2, 1.95, camera.position.z - 2);
        hit(caster, 2, coverBeam, coverOrigin);
        sound(220,880,.23);
        nextCover = elapsed + 3.6;
        coverUntil = elapsed + .24;
        support.textContent = 'Covering fire';
      }
    }
    coverBeam.visible = elapsed < coverUntil;
    if (coverUntil && elapsed > coverUntil + .85) {
      support.textContent = 'On guard';
      coverUntil = 0;
    }
  }

  function inCoverShot() {
    return wave === 0 && elapsed >= 5.1 && elapsed < 7.26;
  }

  function update(dt) {
    const tapTime = clamp(dodgeUntil - elapsed, 0, dt);
    elapsed += dt;
    cooldown -= dt;
    const keys = input.keys;
    const held = [...pointers.values()];
    const right = held.includes('right') || keys.has('KeyD') || keys.has('ArrowRight');
    const left = held.includes('left') || keys.has('KeyA') || keys.has('ArrowLeft');
    const movement = right || left ? (Number(right) - Number(left)) * dt : dodgeDirection * tapTime;
    playerX = clamp(playerX + movement * 3.5, -.85, .85);
    // Keep a minimum horizontal field of view on tall portrait phones.
    const portraitFov = THREE.MathUtils.radToDeg(2 * Math.atan(.35 / camera.aspect));
    const fov = Math.max(portraitFov, clamp(44 / camera.aspect, 46, 70));
    stage.frame('palace', dt, playerX, 1.55, 4.6, fov);
    const cut = inCoverShot();
    effects.insert(cut ? 'cover' : null,elapsed-5.1);
    world.visible = !cut;
    gun.visible = true;
    const halfWidth = Math.tan(fov * Math.PI / 360) * camera.aspect;
    // Reserve room for a full sidestep and the caster's silhouette.
    // On narrow screens the formation tracks part of the camera motion.
    const available = halfWidth * 6.5 - 1.7;
    const span = clamp(available, 1.22, 3.65);
    const follow = clamp((span - available) / .85, 0, 1);
    let closest = Infinity;
    let target = null;
    let danger = false;
    for (const enemy of enemies) {
      if (!advance(enemy, dt, span, follow)) continue;
      const { x,y } = enemy.screen;
      const distance = Math.hypot((aim.x-x)*camera.aspect, aim.y-y);
      if (distance < closest) {
        closest = distance;
        target = enemy;
      }
      if (enemy.orb.visible && Math.abs(playerX - enemy.aimX) < .36) danger = true;
    }
    if (elapsed - lastHit > 5) health = Math.min(100, health + dt * 7);
    shield.value = health;
    hud.classList.toggle('hit', elapsed - lastHit < .24);
    warning.hidden = !danger || cut;
    if (!health) return 'lost';
    reticle.hidden = !target || cut;
    const unfold = clamp(elapsed * 1.7,0,1);
    const recoil = Math.max(0, cooldown - .08);
    gun.position.set(playerX + Math.min(.205, halfWidth * .32), 1.33 - .45 * (1-unfold), 4.03 + recoil * .39);
    if (target) {
      const { x, y } = target.screen;
      reticle.style.left = (x+1)*50 + '%';
      reticle.style.top = (1-y)*50 + '%';
      gun.lookAt(target.target);
      gun.rotateY(Math.PI);
    }
    fins.forEach((fin,i) => { fin.rotation.y = (i ? 1 : -1) * unfold * .22; });
    if (target && cooldown <= 0 && (firing || held.includes('fire') || held.includes('aim') || keys.has('Space'))) {
      cooldown = .205 + Math.max(-.05, cooldown);
      sound(480,78,.105);
      gun.localToWorld(muzzle.set(0,.04,-.3));
      hit(target, 1, beam, muzzle);
      firing = false;
    }
    coverFire(halfWidth);
    flare.visible = beam.visible = cooldown > .105;
    reticle.classList.toggle('firing', cooldown > .105);
    if (defeated === waves[wave]) return wave === waves.length - 1 ? 'won' : 'clear';
  }
  return { raid, start, update, stop, release, finale };
}
