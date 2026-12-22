import * as THREE from 'three';
import { dressCast, glow, luminous, mesh, metal, monitors, ring } from './gigStage.js';
import { gigEffects } from './gigEffects.js';
import { gigSupport } from './gigSupport.js';

const clamp = THREE.MathUtils.clamp;
const waves = [6, 8, 1];
const waveHealth = [19, 22, 188];
const counterWindow = .135;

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
  const base = new THREE.Group();
  base.add(...body.children);
  body.add(base);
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
  const bar = mesh(body,new THREE.PlaneGeometry(1.12,.115),luminous(0x170728),0,2.61,-.02);
  const orb = mesh(parent,new THREE.IcosahedronGeometry(.14,1),fire);
  glow(orb,0xe833ff,1.35,0,0,0);
  ring(orb,.22,.02,fire);
  const impact = ring(parent,.45,.03,luminous(0x5affff));
  const mark = ring(parent,.46,.036,luminous(0xff4392));
  mark.rotation.x = Math.PI/2;
  mark.visible = false;
  const debris = new THREE.BufferGeometry();
  const points = [];
  for (let i=0;i<110;i++) {
    const angle = i*2.4;
    const radius = .2+.8*Math.random();
    points.push(Math.cos(angle)*radius,Math.sin(angle)*radius,Math.random()-.5);
  }
  debris.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  const shards = new THREE.Points(debris,new THREE.PointsMaterial({
    color:0xffd879,size:.068,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,
  }));
  parent.add(shards);
  shards.visible = false;
  return { body, base, color, hp, bar, seal, orb, staff, aura, impact, shards, mark, lane, origin: new THREE.Vector3(),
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

function platform(world) {
  const deck = new THREE.Group();
  world.add(deck);
  const dark = new THREE.MeshStandardMaterial({ color:0x171532, roughness:.37, metalness:.38 });
  const trim = metal(0xe6ac5f);
  const pulse = luminous(0x4ffaff);
  const speakers = monitors(deck,0x70fffc);
  mesh(deck,new THREE.BoxGeometry(10,.32,4.8),dark,0,-.16,2.29);
  for (const z of [.04,.23,3.18]) {
    mesh(deck,new THREE.BoxGeometry(10,.012,.032),z === .23 ? pulse : trim,0,.009,z);
  }
  for (let i = -7; i <= 7; i++) {
    mesh(deck,new THREE.BoxGeometry(.016,.008,4.8),trim,i*.63,.003,2.29);
  }
  const balconies = [-1,1].map(() => {
    const balcony = new THREE.Group();
    deck.add(balcony);
    mesh(balcony,new THREE.CylinderGeometry(1.03,.69,.44,12),dark,0,-.22);
    mesh(balcony,new THREE.CylinderGeometry(.69,.26,.76,12),trim,0,-.82);
    ring(balcony,1,.027,pulse).rotation.x = Math.PI/2;
    return balcony;
  });
  const fault = mesh(deck,new THREE.PlaneGeometry(1,2.5),new THREE.MeshBasicMaterial({
    color:0xff2169,transparent:true,opacity:.4,depthWrite:false,
  }));
  fault.rotation.x = -Math.PI/2;
  const echo = ring(deck,1,.032,pulse);
  echo.rotation.x = Math.PI/2;
  return { deck, speakers, balconies, pulse, echo, fault };
}

export function gigBattle(game, stage, hud, sound, signal) {
  const { camera, scene, input } = game;
  const world = new THREE.Group();
  scene.add(world);
  const enemies = [wizard(world,0,0x7136a2),wizard(world,-1,0x14676c),wizard(world,1,0x992554)];
  const effects = gigEffects(scene,world,camera,enemies[0].body);
  const { deck, speakers, balconies, pulse, echo, fault } = platform(world);
  const music = window.__music;
  const boss = enemies[0];
  const baton = mesh(boss.staff,new THREE.CylinderGeometry(.009,.043,1.2,8),luminous(0xffdd75),0,1.51);
  const crown = new THREE.Group();
  boss.body.add(crown);
  boss.crown = crown;
  ring(crown,.51,.036,metal(0xffcc52),0,2.06).rotation.x = Math.PI/2;
  dressCast(stage.hero,enemies,signal);
  baton.visible = crown.visible = deck.visible = false;
  const { gun, fins, flare } = microphone(world);
  const beam = mesh(world,new THREE.CylinderGeometry(.014,.024,1,8),luminous(0x87fff7));
  for (const enemy of enemies) {
    enemy.chain = mesh(deck,beam.geometry,luminous(0xffcb55));
    enemy.chain.scale.set(1.6,1,1.6);
  }
  const coverBeam = mesh(world,new THREE.CylinderGeometry(.028,.046,1,8),luminous(0xffcd5e));
  const ally = gigSupport(scene);
  const coverTarget = new THREE.Vector3();
  const support = hud.querySelector('.gig-support');
  let nextCover, lastCover, cutTime;
  const muzzle = new THREE.Vector3();
  const axis = new THREE.Vector3(0,1,0);
  const ray = new THREE.Vector3();
  const aim = new THREE.Vector2();
  const pointers = new Map();
  const reticle = hud.querySelector('.gig-reticle');
  const warning = hud.querySelector('.gig-warning');
  const shield = hud.querySelector('meter');
  const count = hud.querySelector('.gig-count');
  const feedback = hud.querySelector('.gig-feedback');
  const fire = hud.querySelector('.gig-fire');
  const score = hud.querySelector('.gig-score');
  let velocity, combo, points, lastCounter, messageUntil, vulnerableUntil, coverStart;
  let chainUntil, slamAt, slamSide, manualAimUntil;
  let locked;
  let previousFire = false;
  let wave, spawned, defeated, health, lastHit, elapsed, cooldown, playerX;
  let firing = false;
  let dodgeUntil = 0, dodgeDirection = 0;
  world.visible = false;

  function release() {
    pointers.clear();
    firing = false;
    previousFire = false;
    dodgeUntil = 0;
    input.reset();
  }

  function point(event) {
    manualAimUntil = elapsed + 1.5;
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
      dodgeUntil = elapsed + .18;
    }
  };
  hud.onpointermove = event => {
    if (pointers.get(event.pointerId) === 'aim') point(event);
  };
  hud.onpointerup = hud.onlostpointercapture = event => pointers.delete(event.pointerId);
  hud.onpointercancel = release;

  function spawn(enemy) {
    enemy.body.visible = true;
    enemy.hp.visible = enemy.bar.visible = true;
    enemy.orb.visible = enemy.impact.visible = false;
    enemy.life = enemy.max = waveHealth[wave];
    enemy.spawnedAt = elapsed;
    enemy.castAt = elapsed + 1.9 + (spawned % 3) * (wave ? .77 : 1.36);
    enemy.hitAt = -10;
    spawned++;
  }
  function raid(t) {
    world.visible = true;
    gun.visible = beam.visible = coverBeam.visible = false;
    for (const {body, hp, bar, orb, impact, seal, lane} of enemies) {
      hp.visible = bar.visible = orb.visible = impact.visible = false;
      body.position.set(lane * Math.min(2.9, camera.aspect * 2.25), .32 + .22 * Math.cos(t * 3 + lane), -3);
      body.scale.setScalar(clamp(t * 1.6, .01, 1)*clamp(camera.aspect*1.5,.58,1));
      seal.rotation.z = t * 2;
    }
  }
  function start(index) {
    release();
    hud.hidden = false;
    world.visible = true;
    gun.visible = true;
    wave = index;
    deck.visible = true;
    baton.visible = crown.visible = wave === 2;
    velocity = points = combo = messageUntil = vulnerableUntil = 0;
    chainUntil = manualAimUntil = 0;
    locked = null;
    slamAt = 5.2;
    slamSide = 0;
    fault.visible = false;
    lastCounter = coverStart = -10;
    feedback.hidden = true;
    elapsed = spawned = defeated = cooldown = playerX = 0;
    health = 100;
    lastHit = -10;
    aim.set(0,0);
    shield.value = health;
    nextCover = .9;
    cutTime = lastCover = -10;
    support.textContent = 'On guard';
    warning.hidden = true;
    beam.visible = coverBeam.visible = false;
    for (const enemy of enemies) {
      enemy.body.visible = enemy.mark.visible = enemy.orb.visible = enemy.impact.visible = enemy.shards.visible = false;
      enemy.hitAt = -10;
      if (spawned < waves[wave]) spawn(enemy);
    }
    updateCount();
  }
  function updateCount() {
    count.textContent = wave === 2 ? 'The Conductor' : 'Wave ' + (wave + 1) + '   ·   ' + defeated + ' / ' + waves[wave];
    score.textContent = points + ' pts' + (combo ? '   ×' + Math.min(8,combo) : '');
  }
  function stop() {
    ally.hide();
    world.visible = false;
    deck.visible = false;
    hud.hidden = true;
    effects.reset();
    release();
  }
  // Hold the battlefield through the end of the recorded dialogue and
  // the next-wave prompt, even if the last enemy went down early.
  function finish() {
    ally.hide();
    release();
    hud.hidden = true;
    gun.visible = beam.visible = coverBeam.visible = false;
    echo.visible = fault.visible = false;
    for (const enemy of enemies) {
      enemy.chain.visible = enemy.mark.visible = enemy.orb.visible = false;
      enemy.impact.visible = enemy.shards.visible = false;
    }
  }
  function rest(dt, lost) {
    ally.hide();
    world.visible = true;
    stage.frame('palace',dt,camera.position.x,3.15,6.6,camera.fov,-.229);
    stage.act(dt,'rest');
    const { group, torso, headGroup } = stage.hero;
    group.position.set(playerX,0,2.35);
    group.rotation.y = Math.PI + Math.atan2(playerX,4.7);
    torso.rotation.x += lost ? .2 : -.05;
    headGroup.rotation.x += lost ? .29 : -.12;
  }
  function slideShot(t,dt) {
    world.visible = false;
    const distance = Math.max(2.68,2.27/camera.aspect);
    stage.frame('palace',dt,-.66+.72*Math.min(t,1.28),.56,distance-.17*t,47);
    ally.closeUp(t);
    if (cutTime < 1 && t >= 1) sound(195,1190,.24);
    cutTime = t;
  }
  function finale(t,dt) {
    world.visible = true;
    beam.visible = coverBeam.visible = flare.visible = false;
    for (const enemy of enemies) enemy.impact.visible = enemy.shards.visible = false;
    gun.visible = t < 4.65;
    if (gun.visible) {
      const drop = clamp((t-3.96)/.59,0,1);
      gun.position.set(.11-.18*drop,1.34+.04*Math.sin(t*2)-1.55*drop*drop,3.9-.87*drop);
      gun.rotation.set(.17-3.4*drop,.22+drop,-.23-1.6*drop);
    }
    const push = THREE.MathUtils.smoothstep(t,0,4);
    stage.frame('palace',dt,0,1.55,4.6-push*.75,Math.max(48,THREE.MathUtils.radToDeg(2*Math.atan(.36/camera.aspect))));
    effects.finale(t);
  }
  function message(text) {
    feedback.textContent = text;
    messageUntil = elapsed + .72;
  }

  function advance(enemy, dt, span, covered) {
    const { body, orb, staff, seal, impact, lane, mark, shards } = enemy;
    const sinceHit = elapsed - enemy.hitAt;
    impact.visible = sinceHit < .26;
    impact.scale.setScalar(.45 + sinceHit * 6);
    shards.visible = sinceHit < (body.visible ? .14 : .55);
    if (shards.visible) {
      const power = body.visible ? sinceHit/.14 : sinceHit/.55;
      shards.scale.setScalar((body.visible ? .72 : 1.95)*Math.sqrt(power));
      shards.position.copy(impact.position);
      shards.position.y -= .48*power*power;
      shards.material.opacity = 1-power;
    }
    if (!body.visible) {
      if (spawned < waves[wave] && sinceHit > .85) spawn(enemy);
      return false;
    }
    const age = elapsed - enemy.spawnedAt;
    const windup = enemy.castAt - elapsed;
    const charging = windup < 1.15;
    const conductor = wave === 2;
    const size = conductor ? 1.36 : 1;
    const height = wave === 1 && lane ? .82 : .16;
    body.scale.setScalar(size * Math.min(1,age*3));
    body.position.set(lane*span + Math.sin(age*1.4+lane)*(conductor ? span*.55 : .15),
      height + .13*Math.sin(age*2+lane), -2.35 - Math.abs(lane)*.5 + .32*Math.cos(age+lane));
    body.rotation.x = -.11 * Math.max(0,1-sinceHit*7);
    body.rotation.y = Math.atan2(playerX - body.position.x, camera.position.z - body.position.z);
    enemy.hp.scale.x = enemy.life / enemy.max;
    enemy.aura.scale.setScalar(charging ? 1.7 - windup : .52);
    staff.rotation.z = charging ? .44 - windup * .32 : -.11;
    if (conductor) {
      staff.rotation.z = charging ? -.92 + windup*.72 : -.48 + .44*Math.sin(age*4);
      staff.rotation.x = windup > 1.65 ? .75 : 0;
      seal.material.color.setHex(elapsed < vulnerableUntil ? 0x7bffef : 0xffae42);
    }
    seal.visible = charging || conductor;
    seal.rotation.z += dt * 2;
    enemy.target.copy(body.position);
    enemy.target.y += 1.35 * size;
    enemy.screen.copy(enemy.target).project(camera);
    if (windup <= 0) {
      orb.visible = true;
      staff.localToWorld(enemy.origin.set(0,1,0));
      enemy.aimX = playerX;
      enemy.launched = elapsed;
      enemy.castAt = elapsed + (conductor ? 2.12 : wave ? 3.46 : 4.5);
      sound(680,130,.4);
    }
    if (orb.visible) {
      const progress = Math.min(1, (elapsed - enemy.launched) / (conductor ? 1.12 : 1.39));
      mark.visible = true;
      mark.position.set(enemy.aimX,.028,2.35);
      mark.scale.setScalar(1.7-.7*progress);
      orb.position.set(enemy.aimX, 1.1, 2.35);
      orb.position.lerp(enemy.origin, 1 - progress);
      orb.position.y += .4 * Math.sin(progress * Math.PI);
      orb.rotation.y += dt * 5;
      if (progress === 1) {
        orb.visible = mark.visible = false;
        if (Math.abs(playerX - enemy.aimX) < .49 && !covered) {
          damagePlayer(conductor ? 25 : 19);
        } else {
          sound(310,820,.15);
          points += 50;
          updateCount();
          message(covered ? 'Blocked +50' : 'Dodge +50');
        }
      }
    }
    return age > .12;
  }

  function damagePlayer(damage) {
    health = Math.max(0,health-damage);
    combo = 0;
    lastHit = elapsed;
    sound(130,36,.28);
    updateCount();
  }

  // The conductor locks one side of the deck before dropping his baton.
  // This attack needs movement even when every orb has been reflected.
  function slam(limit) {
    const windup = slamAt-elapsed;
    if (!slamSide && windup <= 1.45) {
      slamSide = playerX < 0 ? -1 : 1;
      sound(180,60,.48);
    }
    if (!slamSide) return;
    fault.visible = true;
    fault.position.set(slamSide*limit*.5,.026,2.35);
    fault.scale.x = limit+.58;
    fault.material.opacity = .32+.19*Math.cos(windup*19);
    if (windup <= 0) {
      if (playerX*slamSide > -.28) damagePlayer(26);
      else {
        points += 150;
        message('Beat drop +150');
        updateCount();
      }
      music.kick(music.ctx.currentTime,1);
      slamAt = elapsed + (boss.life < boss.max/2 ? 3.35 : 4.7);
      slamSide = 0;
      fault.visible = false;
    }
  }

  function hit(enemy, damage, shot, origin) {
    enemy.hitAt = elapsed;
    enemy.impact.position.copy(enemy.target);
    enemy.impact.position.z += .38;
    ray.subVectors(enemy.target, origin);
    shot.scale.y = ray.length();
    shot.quaternion.setFromUnitVectors(axis, ray.normalize());
    shot.position.lerpVectors(origin,enemy.target,.5);
    points += Math.min(damage,enemy.life)*5;
    enemy.life = Math.max(0, enemy.life - damage);
    if (!enemy.life) {
      sound(420,1310,.32);
      enemy.body.visible = enemy.orb.visible = enemy.mark.visible = false;
      defeated++;
      health = Math.min(100, health + 5);
      points += 100;
    }
    updateCount();
  }

  function coverFire(dt,limit) {
    let caster;
    for (const enemy of enemies) {
      if (!enemy.body.visible || elapsed - enemy.spawnedAt <= .12) continue;
      if (!caster || enemy.castAt < caster.castAt) caster = enemy;
    }
    const shoot = caster && elapsed >= nextCover;
    if (caster && elapsed-lastCover >= .24) coverTarget.copy(caster.target);
    ally.fight(elapsed,dt,limit,playerX,coverTarget,nextCover-elapsed,shoot ? 0 : elapsed-lastCover);
    if (shoot) {
      hit(caster,2,coverBeam,ally.muzzle);
      sound(220,880,.23);
      nextCover = elapsed + 3.6;
      lastCover = elapsed;
      support.textContent = 'Covering fire';
    }
    coverBeam.visible = elapsed-lastCover < .24;
    if (coverBeam.visible) {
      ray.subVectors(coverTarget,ally.muzzle);
      coverBeam.scale.y = ray.length();
      coverBeam.quaternion.setFromUnitVectors(axis,ray.normalize());
      coverBeam.position.lerpVectors(ally.muzzle,coverTarget,.5);
    } else if (elapsed-lastCover > 1.09 && support.textContent !== 'On guard') {
      support.textContent = 'On guard';
    }
  }

  function counter(target) {
    let reflected = 0;
    for (const enemy of enemies) {
      if (!enemy.orb.visible) continue;
      enemy.orb.visible = enemy.mark.visible = false;
      reflected++;
      hit(enemy, wave === 2 ? 13 : 9, beam, muzzle);
    }
    if (!reflected && !target) return;
    lastCounter = elapsed;
    combo++;
    points += (reflected ? 100 : 25)*Math.min(combo,8);
    if (reflected) {
      vulnerableUntil = elapsed + 1.75;
      health = Math.min(100,health+8);
      message(wave === 2 ? 'Reflected · shield broken!' : 'Spell reflected!');
    } else {
      hit(target,3,beam,muzzle);
      message('Power chord!');
    }
    if (combo%3 === 0) {
      chainUntil = elapsed+.26;
      for (const enemy of enemies) {
        if (!enemy.body.visible || elapsed-enemy.spawnedAt < .12) continue;
        hit(enemy,5,enemy.chain,muzzle);
        enemy.chain.visible = true;
      }
      music.bell(880,music.ctx.currentTime,.7);
      music.bell(1320,music.ctx.currentTime+.08,.52);
      message('Triple chord!');
    }
    cooldown = .19;
    music.kick(music.ctx.currentTime,.92);
    sound(330,reflected ? 1320 : 660,.29);
    updateCount();
  }

  function update(dt) {
    world.visible = true;
    elapsed += dt;
    cooldown -= dt;
    const keys = input.keys;
    const held = [...pointers.values()];
    const right = held.includes('right') || keys.has('KeyD') || keys.has('ArrowRight');
    const left = held.includes('left') || keys.has('KeyA') || keys.has('ArrowLeft');
    const direction = right || left ? Number(right)-Number(left) : elapsed < dodgeUntil ? dodgeDirection : 0;
    const beat = Math.abs(music.gigBeat(elapsed));
    const onBeat = beat < counterWindow;
    const powered = elapsed < vulnerableUntil;
    const stagger = Math.max(0,1-(elapsed-lastHit)*3.7);
    const recoil = Math.max(0,cooldown*5);
    const slide = Math.max(0,1-(elapsed-lastCounter)*2.8);
    const fov = Math.max(54,THREE.MathUtils.radToDeg(2*Math.atan(.39/camera.aspect)));
    const halfWidth = Math.tan(fov*Math.PI/360)*camera.aspect;
    const limit = Math.min(2.25,halfWidth*3.6);
    const span = Math.min(3.45,halfWidth*5.5);
    velocity = THREE.MathUtils.damp(velocity,direction,22,dt);
    const nextX = playerX + velocity*dt*5.8;
    if (Math.abs(playerX) <= limit-.25 && Math.abs(nextX) > limit-.25) coverStart = elapsed;
    playerX = clamp(nextX,-limit,limit);
    if (nextX !== playerX) velocity = 0;
    const covered = Math.abs(playerX) > limit-.25 && elapsed < coverStart+.72;
    speakers.forEach((speaker,i) => {
      // Keep the ally's head and weapon clear of the cabinets on phones.
      const inset = Math.max(0,1.8-limit);
      speaker.position.set((i*2-1)*(limit+.29*inset),0,1.42);
      speaker.scale.setScalar(1-.42*inset);
      balconies[i].visible = wave === 1;
      balconies[i].position.set((i*2-1)*span,.68,-2.85);
    });
    if (wave === 2) slam(limit);
    const shake = stagger*.052*Math.sin(elapsed*75);
    stage.frame('palace',dt,playerX*.48 + Math.min(.63,camera.aspect*.54) + shake,
      3.15 + shake,6.6 + .05*recoil - .17*slide,fov,-.229);
    pulse.color.setHex(onBeat ? 0xffdc72 : 0x43dce3);
    echo.visible = slide > 0;
    echo.position.set(playerX,.035,2.35);
    echo.scale.setScalar(.35+3.4*(1-slide));
    let closest = Infinity;
    let target = null;
    let danger = false;
    const aiming = held.includes('aim') || elapsed < manualAimUntil;
    for (const enemy of enemies) {
      if (elapsed >= chainUntil) enemy.chain.visible = false;
      if (!advance(enemy,dt,span,covered)) continue;
      const { x,y } = enemy.screen;
      // Manual drags select a target. Auto aim favors the next caster.
      const distance = aiming ? Math.hypot((aim.x-x)*camera.aspect,aim.y-y)
        : enemy === locked ? 0 : enemy.castAt;
      if (distance < closest) {
        closest = distance;
        target = enemy;
      }
      if (enemy.orb.visible && Math.abs(playerX-enemy.aimX) < .49) danger = true;
    }
    locked = target;
    if (elapsed-lastHit > 5) health = Math.min(100,health+dt*5);
    shield.value = health;
    hud.classList.toggle('hit',stagger > 0);
    hud.classList.toggle('on-beat',onBeat);
    hud.style.setProperty('--pulse',1-beat*2/music.gigPeriod);
    warning.hidden = !danger && !covered && !slamSide;
    const prompt = slamSide ? (slamSide > 0 ? 'Beat drop · move left!' : 'Beat drop · move right!')
      : covered ? 'In cover' : 'Dodge or release on gold!';
    if (warning.textContent !== prompt) warning.textContent = prompt;
    const label = onBeat && previousFire ? 'Release!' : 'Hold fire';
    if (fire.textContent !== label) fire.textContent = label;
    if (!health) return 'lost';
    stage.strafe(dt,playerX,velocity,target?.target,recoil,stagger,slide);
    stage.hero.armR.userData.elbow.localToWorld(gun.position.set(0,-.31,0));
    reticle.hidden = !target;
    if (target) {
      const { x,y } = target.screen;
      reticle.style.left = (x+1)*50 + '%';
      reticle.style.top = (1-y)*50 + '%';
      gun.lookAt(target.target);
      gun.rotateY(Math.PI);
    }
    fins.forEach((fin,i) => { fin.rotation.y = (i ? 1 : -1)*(.22+slide*.56); });
    gun.localToWorld(muzzle.set(0,.04,-.3));
    const shooting = firing || held.includes('fire') || held.includes('aim') || keys.has('Space');
    if (previousFire && !shooting) {
      if (onBeat && elapsed-lastCounter > .32) counter(target);
      else if (!onBeat) {
        combo = 0;
        message('Release on gold');
        updateCount();
      }
    } else if (target && cooldown <= 0 && shooting) {
      cooldown = .17 + Math.max(-.05,cooldown);
      sound(480,78,.105);
      hit(target,powered ? 3 : 1,beam,muzzle);
    }
    firing = false;
    previousFire = shooting;
    coverFire(dt,limit);
    feedback.hidden = elapsed > messageUntil;
    beam.material.color.setHex(slide > 0 ? 0xffde62 : 0x87fff7);
    beam.scale.x = beam.scale.z = 1 + 2*slide;
    flare.visible = beam.visible = cooldown > .045;
    reticle.classList.toggle('firing',cooldown > .045);
    if (defeated === waves[wave]) return wave === waves.length-1 ? 'won' : 'clear';
  }
  return { raid, start, update, slideShot, finish, rest, stop, release, finale, get points() { return points; } };
}
