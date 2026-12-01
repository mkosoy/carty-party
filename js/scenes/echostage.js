import * as THREE from 'three';
import { makePerson, playerIdentity } from '../engine/character.js';
import { FollowCam, PlayerController, Interactions, showObjective, setObjective, Pickups, phoneText } from '../engine/core.js';
import { inventory, makeCameraMesh, makeRecordMesh } from '../engine/collectibles.js';
import { sfxChime, positionalLoop } from '../engine/sfx.js';
import { makeChatter } from '../engine/collectibles.js';

// ECHOSTAGE DC — the warehouse cathedral of dance music on Queens Chapel Rd.
// You are working the bar tonight: customers step up with orders, pour the
// right drink before their patience runs out. Streaks earn tips.
export async function echostageScene(game) {
  const { scene, camera, input, dialogue, faces } = game;

  scene.background = new THREE.Color(0x060509);
  scene.fog = new THREE.Fog(0x0a0812, 14, 42);
  scene.add(new THREE.AmbientLight(0x5a5478, 3.6));
  // warm bar-side lighting — the east side was reading nearly black
  for (const [lx, lz] of [[12, -3], [16, 2], [13, 6]]) {
    const bl = new THREE.PointLight(0xffc888, 55, 18);
    bl.position.set(lx, 4.2, lz);
    scene.add(bl);
  }
  const keyL = new THREE.DirectionalLight(0x8090c0, 0.85);
  keyL.position.set(-6, 10, 4);
  scene.add(keyL);

  const mat = (c) => new THREE.MeshLambertMaterial({ color: c });
  const glow = (c) => new THREE.MeshBasicMaterial({ color: c });

  // ---- warehouse shell: 36 x 24, tall dark walls, concrete floor ----
  const floor = new THREE.Mesh(new THREE.BoxGeometry(36, 0.2, 24), new THREE.MeshStandardMaterial({ color: 0x2e2b38, roughness: 0.5, metalness: 0.3 }));
  floor.receiveShadow = true;
  scene.add(floor);
  for (const [w, h, d, x, z] of [
    [36, 9, 0.4, 0, -12], [36, 9, 0.4, 0, 12], [0.4, 9, 24, -18, 0], [0.4, 9, 24, 18, 0],
  ]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(0x0d0b12));
    wall.position.set(x, h / 2, z);
    scene.add(wall);
  }
  const bounds = [
    { minX: -18, maxX: 18, minZ: -12.4, maxZ: -11.9 }, { minX: -18, maxX: 18, minZ: 11.9, maxZ: 12.4 },
    { minX: -18.4, maxX: -17.9, minZ: -12.4, maxZ: 12.4 }, { minX: 17.9, maxX: 18.4, minZ: -12.4, maxZ: 12.4 },
  ];
  // ceiling trusses with moving-head fixtures
  for (let tx = -14; tx <= 14; tx += 7) {
    const truss = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 24), mat(0x2a2a30));
    truss.position.set(tx, 8.2, 0);
    scene.add(truss);
  }
  const beamMats = [];
  const beams = [];
  for (const [bx, hue] of [[-10, 0xff2a8a], [-4, 0x40e8ff], [4, 0xa040ff], [10, 0x40ff88]]) {
    const bm = new THREE.MeshBasicMaterial({ color: hue, transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.6, 8, 12, 1, true), bm);
    cone.position.set(bx, 4.6, -6);
    scene.add(cone);
    beamMats.push(bm); beams.push(cone);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), mat(0x1a1a20));
    head.position.set(bx, 8.0, -6);
    scene.add(head);
  }

  // ---- the stage: raised platform, massive LED wall, performer silhouette ----
  const stage = new THREE.Mesh(new THREE.BoxGeometry(16, 1.0, 5), mat(0x101018));
  stage.position.set(0, 0.5, -9.5);
  scene.add(stage);
  bounds.push({ minX: -8, maxX: 8, minZ: -12, maxZ: -7.4 });
  // LED wall — animated waveform canvas
  const ledC = document.createElement('canvas');
  ledC.width = 256; ledC.height = 128;
  const ledX = ledC.getContext('2d');
  const ledT = new THREE.CanvasTexture(ledC);
  ledT.colorSpace = THREE.SRGBColorSpace;
  const led = new THREE.Mesh(new THREE.PlaneGeometry(18, 5.5), new THREE.MeshBasicMaterial({ map: ledT }));
  led.position.set(0, 4.6, -11.7);
  scene.add(led);
  // ECHOSTAGE letters over the wall
  const sgC = document.createElement('canvas');
  sgC.width = 1024; sgC.height = 128;
  const sg = sgC.getContext('2d');
  sg.fillStyle = '#08070c'; sg.fillRect(0, 0, 1024, 128);
  sg.font = 'bold 84px Arial'; sg.textAlign = 'center';
  sg.fillStyle = '#ffffff';
  sg.shadowColor = '#40e8ff'; sg.shadowBlur = 26;
  sg.fillText('E C H O S T A G E', 512, 92);
  const sgT = new THREE.CanvasTexture(sgC);
  sgT.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(14, 1.75), new THREE.MeshBasicMaterial({ map: sgT, transparent: true }));
  sign.position.set(0, 7.6, -11.6);
  scene.add(sign);
  // ===== REAL ECHOSTAGE MATCH: warehouse industrial details =====
  // exposed ceiling trusses — the warehouse roof structure
  for (let tx = -14; tx <= 14; tx += 4) {
    const truss = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.3, 23), mat(0x1e1e26));
    truss.position.set(tx, 8.6, 0);
    scene.add(truss);
  }
  for (let tz = -10; tz <= 10; tz += 5) {
    const cross = new THREE.Mesh(new THREE.BoxGeometry(30, 0.14, 0.14), mat(0x232330));
    cross.position.set(0, 8.45, tz);
    scene.add(cross);
  }
  // d&b speaker stacks flanking the stage — the famous V-series
  for (const sx of [-8.8, 8.8]) {
    for (let sp = 0; sp < 3; sp++) {
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.8, 0.9), mat(0x0c0c10));
      cab.position.set(sx, 1.4 + sp * 0.85, -9.5);
      scene.add(cab);
      const grille = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.6), new THREE.MeshBasicMaterial({ color: 0x1a1a22 }));
      grille.position.set(sx, 1.4 + sp * 0.85, -9.02);
      scene.add(grille);
    }
  }
  // three mezzanines around the sides with railings + vip silhouettes
  for (const [mx, mz, mw, mr] of [[-13.5, 0, 9, 0], [13.5, 0, 9, 0], [0, 8.5, 12, 1]]) {
    const mezz = new THREE.Mesh(new THREE.BoxGeometry(mr ? mw : 2.6, 0.25, mr ? 2.6 : mw), mat(0x16161e));
    mezz.position.set(mx, 4.4, mz);
    scene.add(mezz);
    // railing posts + top rail
    const railLen = mr ? mw : mw;
    for (let rp = -railLen / 2 + 0.3; rp < railLen / 2; rp += 0.9) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.9, 5), mat(0x3a3a48));
      if (mr) post.position.set(mx + rp, 4.9, mz - 1.2);
      else post.position.set(mx + (mx < 0 ? 1.2 : -1.2), 4.9, mz + rp);
      scene.add(post);
    }
    const topRail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, railLen, 6), mat(0x4a4a5a));
    topRail.rotation.z = mr ? Math.PI / 2 : 0;
    if (!mr) topRail.rotation.x = Math.PI / 2;
    if (mr) { topRail.position.set(mx, 5.35, mz - 1.2); topRail.rotation.x = 0; topRail.rotation.z = Math.PI / 2; }
    else topRail.position.set(mx + (mx < 0 ? 1.2 : -1.2), 5.35, mz);
    scene.add(topRail);
  }
  // the second 60-foot bar along the left side — the real venue runs bars down BOTH sides
  const bar2 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 14), mat(0x1c1c28));
  bar2.position.set(-15.5, 0.55, 0);
  scene.add(bar2);
  const bar2top = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 14.2), mat(0x2e2e3e));
  bar2top.position.set(-15.5, 1.14, 0);
  scene.add(bar2top);
  // back-bar glow strip
  const bbGlow = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.6, 14), new THREE.MeshBasicMaterial({ color: 0x3a1a4a }));
  bbGlow.position.set(-16.9, 1.6, 0);
  scene.add(bbGlow);
  bounds.push({ minX: -16.6, maxX: -14.8, minZ: -7.2, maxZ: 7.2 });
  // bottle shelf behind left bar
  for (let bv = 0; bv < 3; bv++) {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 12), mat(0x24243a));
    shelf.position.set(-16.8, 1.2 + bv * 0.55, 0);
    scene.add(shelf);
    for (let bi = 0; bi < 10; bi++) {
      const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.28, 6), mat([0x40c060, 0xc04040, 0x4080c0, 0xc0c040][bi % 4]));
      bottle.position.set(-16.8, 1.35 + bv * 0.55, -5.5 + bi * 1.2);
      scene.add(bottle);
    }
  }
  // cryo jets flanking the stage — white smoke columns that burst on a timer
  const cryos = [];
  for (const cx of [-6.5, 6.5]) {
    const cryo = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.5, 2.8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 }));
    cryo.position.set(cx, 1.4, -7.6);
    scene.add(cryo);
    cryos.push({ mesh: cryo, phase: Math.random() * 6 });
  }
  window.__cryoJets = cryos;

  // ---- THE laser show — Echostage's signature. two emitter bars at the stage
  // top corners fan scanning beams across the crowd; green is the classic color
  const lasers = [];
  const laserColors = [0x20ff40, 0x20ff40, 0x30c8ff, 0xff3040, 0x20ff40, 0xb040ff];
  for (let li = 0; li < 6; li++) {
    const lm = new THREE.MeshBasicMaterial({ color: laserColors[li], transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 17), lm);
    const beam2 = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 17), lm);
    beam2.rotation.y = Math.PI / 2;
    const pivot = new THREE.Group();
    pivot.position.set(li % 2 ? -5.5 : 5.5, 7.2, -9.5);
    beam.position.y = -8.5;
    beam2.position.y = -8.5;
    beam.rotation.x = Math.PI / 2.35; // tilt beams out over the crowd
    beam2.rotation.x = Math.PI / 2.35;
    pivot.add(beam); pivot.add(beam2);
    scene.add(pivot);
    lasers.push({ pivot, mat: lm, off: li * 1.1, speed: 0.5 + li * 0.13 });
  }
  // emitter housings at the beam sources
  for (const ex of [-5.5, 5.5]) {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.3, 0.4), mat(0x101014));
    housing.position.set(ex, 7.3, -9.5);
    scene.add(housing);
  }
  window.__laserPivots = lasers;


  // DJ Mag #1 club trophy on the back bar — the real venue won it in 2021
  const trophy = new THREE.Group();
  const tBase = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.24), mat(0x1a1a20));
  tBase.position.y = 0.04; trophy.add(tBase);
  const tCup = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.05, 0.2, 10), new THREE.MeshStandardMaterial({ color: 0xd8a83a, metalness: 0.85, roughness: 0.25 }));
  tCup.position.y = 0.2; trophy.add(tCup);
  const tStem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.1, 8), new THREE.MeshStandardMaterial({ color: 0xd8a83a, metalness: 0.85, roughness: 0.25 }));
  tStem.position.y = 0.09; trophy.add(tStem);
  trophy.position.set(17.2, 4.6, -3);
  scene.add(trophy);

  // confetti cannons at the stage front corners — colored paper storms on the drop
  const confetti = [];
  const confCols = [0xff4080, 0x40c0ff, 0xffe040, 0x40ff80, 0xff8040, 0xc040ff];
  for (const ccx of [-5.5, 5.5]) {
    const pieces = [];
    for (let cp = 0; cp < 22; cp++) {
      const piece = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.1), new THREE.MeshBasicMaterial({ color: confCols[cp % 6], transparent: true, opacity: 0, side: THREE.DoubleSide }));
      piece.position.set(ccx, 2, -7.2);
      scene.add(piece);
      pieces.push({ mesh: piece, seed: Math.random() * 10, drift: (Math.random() - 0.5) * 1.6 });
    }
    confetti.push({ x: ccx, pieces });
  }
  window.__confettiCannons = confetti;

  // entrance door + bouncer — the warehouse door on queens chapel rd
  const door = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.0, 0.15), mat(0x14181e));
  door.position.set(-8, 1.5, 11.75);
  scene.add(door);
  const doorGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.3), new THREE.MeshBasicMaterial({ color: 0x30c8ff }));
  doorGlow.position.set(-8, 3.2, 11.68);
  doorGlow.rotation.y = Math.PI;
  scene.add(doorGlow);
  const bouncer = makePerson({ top: 0x101014, bottom: 0x181818, hair: 0x0a0a0a, skin: 0x8a5a3a, height: 1.12 });
  bouncer.group.position.set(-6.2, 0, 10.6);
  bouncer.group.rotation.y = Math.PI;
  scene.add(bouncer.group);

  // performer on stage — silhouette bouncing
  const performer = makePerson({ top: 0x101010, bottom: 0x101010, hair: 0x0a0a0a, skin: 0x8a6a52 });
  performer.group.position.set(0, 1.0, -9.8);
  scene.add(performer.group);

  // ---- the dance crowd — dense, moving with the beat ----
  const crowd = [];
  const palette = [0x8a3a4a, 0x3a5a8a, 0x4a7a4a, 0x6a3a6a, 0xa06a30, 0x3a8a8a, 0xb0b0b0];
  for (let i = 0; i < 24; i++) {
    const p = makePerson({ top: palette[i % palette.length], bottom: 0x1a1a22, hair: [0x2a1a12, 0x1a1a1a, 0x6a5a4a, 0x4a3a20][i % 4], skin: [0xd0a080, 0xc89878, 0x8a5a3a, 0xe0b090][i % 4], party: true });
    const cx = -9 + (i % 6) * 3.4 + (Math.random() - 0.5) * 1.6;
    const cz = -4.5 + Math.floor(i / 6) * 2.6 + (Math.random() - 0.5) * 1.4;
    p.group.position.set(cx, 0, cz);
    p.group.rotation.y = Math.PI + (Math.random() - 0.5) * 0.8;
    scene.add(p.group);
    crowd.push({ p, off: Math.random() * 6.28 });
  }

  // glow sticks in raised crowd hands — scattered additive sparks at hand height
  for (const c of crowd.slice(0, 8)) {
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.22, 4), new THREE.MeshBasicMaterial({ color: [0x40ff80, 0xff40c0, 0x40c0ff, 0xffff40][Math.floor(Math.random() * 4)] }));
    stick.position.set(0.25, 1.75, 0);
    c.p.group.add(stick);
    c.stick = stick;
  }

  // ---- the bar: long counter along the east wall, back bar glowing ----
  const barX = 14.5;
  const counter = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.05, 14), new THREE.MeshStandardMaterial({ color: 0x241a12, roughness: 0.35, metalness: 0.2 }));
  counter.position.set(barX, 0.55, 0);
  scene.add(counter);
  bounds.push({ minX: barX - 0.9, maxX: barX + 0.9, minZ: -7, maxZ: 7 });
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.07, 14.4), new THREE.MeshStandardMaterial({ color: 0x3a2c1e, roughness: 0.2, metalness: 0.4 }));
  counterTop.position.set(barX, 1.11, 0);
  scene.add(counterTop);
  // back bar shelving with glowing bottles
  const backBar = new THREE.Mesh(new THREE.BoxGeometry(0.5, 4.2, 14), mat(0x14100c));
  backBar.position.set(17.5, 2.4, 0);
  scene.add(backBar);
  const bottleColors = [0xffa040, 0x40ff88, 0xff4a6a, 0x40c8ff, 0xf0e060, 0xa060ff];
  for (let shelf = 0; shelf < 3; shelf++) {
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.06, 13), mat(0x2a2018));
    board.position.set(17.2, 1.5 + shelf * 1.2, 0);
    scene.add(board);
    for (let b = 0; b < 16; b++) {
      const bt = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.3, 6), new THREE.MeshStandardMaterial({ color: bottleColors[(b + shelf) % bottleColors.length], emissive: bottleColors[(b + shelf) % bottleColors.length], emissiveIntensity: 0.3, roughness: 0.3 }));
      bt.position.set(17.2, 1.72 + shelf * 1.2, -6 + b * 0.8);
      scene.add(bt);
    }
  }
  // shelf backlight wash
  const wash = new THREE.PointLight(0x60c8ff, 26, 12);
  wash.position.set(15.8, 3.2, 0);
  scene.add(wash);
  // taps on the counter
  for (const tz of [-2, 0, 2]) {
    const tap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 8), mat(0xb0b0b8));
    tap.position.set(barX, 1.4, tz);
    scene.add(tap);
    const handle = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), glow(0xffd770));
    handle.position.set(barX, 1.68, tz);
    scene.add(handle);
  }
  // bar signage
  function neonSign(text, color, w, x, y, z, ry = 0) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 128;
    const x2 = c.getContext('2d');
    x2.font = 'bold 72px Arial'; x2.textAlign = 'center';
    x2.shadowColor = color; x2.shadowBlur = 24;
    x2.fillStyle = '#ffffff';
    x2.fillText(text, 256, 90);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshBasicMaterial({ map: t, transparent: true }));
    m.position.set(x, y, z);
    m.rotation.y = ry;
    scene.add(m);
  }
  neonSign('ECHOSTAGE', '#40e8ff', 7, -17.6, 6.4, 0, Math.PI / 2);
  neonSign('queens chapel rd — dc', '#ff2a8a', 5, 0, 6.2, 11.6, Math.PI);
  const washA = new THREE.PointLight(0xff2a8a, 30, 20);
  washA.position.set(-6, 5, 0);
  scene.add(washA);
  const washB = new THREE.PointLight(0x40e8ff, 30, 20);
  washB.position.set(6, 5, 2);
  scene.add(washB);
  // overhead practicals
  for (const [lx, lz] of [[-8, 4], [0, 4], [8, 4], [12, 0]]) {
    const pt = new THREE.PointLight(0xffe8c0, 46, 24);
    pt.position.set(lx, 6.8, lz);
    scene.add(pt);
  }

  // ---- player: the bartender, behind the counter ----
  const christian = makePerson({ photo: faces.christian, top: 0x181818, bottom: 0x22222a, hair: 0x2a1a12, skin: 0xd0a080, ...playerIdentity(faces) });
  christian.group.position.set(4, 0, 6);
  // soft violet light follows the player — in a pitch-black club you must always see yourself
  const playerGlow = new THREE.PointLight(0x9a8ac0, 1.6, 6);
  scene.add(playerGlow);
  christian.group.rotation.y = Math.PI;
  scene.add(christian.group);
  const player = new PlayerController(christian, input, bounds);
  const followCam = new FollowCam(camera);
  followCam.setRoom(-17.5, 17.5, -11.5, 11.5);
  followCam.snap(christian.group.position, christian.group.rotation.y);

  // ---- the bartending minigame ----
  const DRINKS = [
    { key: '1', emoji: '🍺', name: 'beer', color: 0xffa040 },
    { key: '2', emoji: '🍸', name: 'martini', color: 0x40ff88 },
    { key: '3', emoji: '🥃', name: 'whiskey', color: 0xd08030 },
    { key: '4', emoji: '🍹', name: 'cocktail', color: 0xff4a8a },
  ];
  const state = { active: false, score: 0, streak: 0, served: 0, missed: 0, timeLeft: 0, customers: [], shiftDone: false };
  const barSlots = [-5, -2.5, 0, 2.5, 5]; // z positions along the bar front

  // twemoji images so drinks render on desktop browsers without color emoji fonts
  const TW2 = { '🍺': '1f37a', '🍸': '1f378', '🥃': '1f943', '🍹': '1f379' };
  const drinkImgs = {};
  DRINKS.forEach((d) => { const im = new Image(); im.crossOrigin = 'anonymous'; im.src = 'https://cdn.jsdelivr.net/gh/jdecked/twemoji@15.0.3/assets/72x72/' + TW2[d.emoji] + '.png'; drinkImgs[d.emoji] = im; });

  // tip jar on the bar — the universal club-detail
  {
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.075, 0.16, 10), new THREE.MeshStandardMaterial({ color: 0xa8c8e0, transparent: true, opacity: 0.45, roughness: 0.1 }));
    jar.position.set(11.5, 1.14, -1.5);
    scene.add(jar);
    const bills = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.04, 0.05), new THREE.MeshLambertMaterial({ color: 0x4a7a4a }));
    bills.position.set(11.5, 1.1, -1.5);
    scene.add(bills);
  }

  // overlay UI
  const overlay = document.createElement('div');
  overlay.style.cssText = 'position:fixed;left:0;right:0;bottom:188px;z-index:40;display:none;pointer-events:none;font-family:Arial,sans-serif';
  overlay.innerHTML = `
    <div style="display:flex;justify-content:center;gap:10px;padding:12px;flex-wrap:wrap">
      ${DRINKS.map((d, i) => `<button data-drink="${i}" style="pointer-events:auto;font-size:30px;padding:12px 18px;border-radius:12px;border:2px solid rgba(255,255,255,.25);background:rgba(10,10,20,.8);cursor:pointer;touch-action:manipulation;min-width:74px;color:#fff"><img src="https://cdn.jsdelivr.net/gh/jdecked/twemoji@15.0.3/assets/72x72/${TW2[d.emoji]}.png" style="width:30px;height:30px;vertical-align:middle" alt="${d.name}"><div style="font-size:11px;opacity:.7;margin-top:2px">${d.key}</div></button>`).join('')}
    </div>`;
  overlay.classList.add('scene-dom-extra');
  document.body.appendChild(overlay);
  const hud = document.createElement('div');
  hud.style.cssText = 'position:fixed;top:148px;left:50%;transform:translateX(-50%);z-index:40;display:none;color:#fff;font:bold 17px Arial;text-shadow:0 2px 6px #000;text-align:center';
  hud.classList.add('scene-dom-extra');
  document.body.appendChild(hud);

  function spawnCustomer() {
    const free = barSlots.filter((z) => !state.customers.some((c) => c.slot === z));
    if (!free.length) return;
    const slot = free[Math.floor(Math.random() * free.length)];
    const order = DRINKS[Math.floor(Math.random() * DRINKS.length)];
    const p = makePerson({ top: palette[Math.floor(Math.random() * palette.length)], bottom: 0x22222a, hair: 0x2a1a12, skin: [0xd0a080, 0x8a5a3a, 0xe0b090][Math.floor(Math.random() * 3)], party: true });
    p.group.position.set(12.6, 0, slot + 2.5);
    p.group.rotation.y = Math.PI / 2;
    scene.add(p.group);
    // order bubble
    const bc = document.createElement('canvas');
    bc.width = 128; bc.height = 128;
    const bx = bc.getContext('2d');
    bx.fillStyle = 'rgba(255,255,255,0.95)';
    bx.beginPath(); bx.arc(64, 54, 44, 0, 6.29); bx.fill();
    bx.font = '54px Arial'; bx.textAlign = 'center';
    const dimg = drinkImgs[order.emoji];
    if (dimg && dimg.complete && dimg.naturalWidth > 0) bx.drawImage(dimg, 36, 28, 56, 56);
    else bx.fillText(order.emoji, 64, 74);
    bx.beginPath(); bx.moveTo(52, 92); bx.lineTo(76, 92); bx.lineTo(60, 116); bx.fill();
    const bt = new THREE.CanvasTexture(bc);
    const bub = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ map: bt, transparent: true }));
    bub.position.set(12.6, 2.1, slot + 2.5);
    scene.add(bub);
    state.customers.push({ p, slot: slot + 2.5, targetZ: slot, order, patience: 1.0, bub, phase: 'arriving' });
  }

  function serve(drinkIdx) {
    if (!state.active) return;
    // serve the most impatient waiting customer
    const waiting = state.customers.filter((c) => c.phase === 'waiting').sort((a, b) => a.patience - b.patience)[0];
    if (!waiting) return;
    if (DRINKS[drinkIdx] === waiting.order) {
      state.streak++;
      const tip = 10 + Math.min(state.streak * 2, 20) + Math.round(waiting.patience * 10);
      state.score += tip;
      state.served++;
      waiting.phase = 'served';
      waiting.leaveT = 0;
      showObjective(`✅ ${waiting.order.emoji} +$${tip}${state.streak > 2 ? ' — streak x' + state.streak + '!' : ''}`, 1200);
    } else {
      state.streak = 0;
      waiting.phase = 'served';
      waiting.leaveT = 0;
      waiting.wrong = true;
      showObjective('❌ wrong drink!', 1200);
    }
    scene.remove(waiting.bub);
  }
  overlay.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => serve(parseInt(b.dataset.drink))));
  window.addEventListener('keydown', (e) => {
    const di = DRINKS.findIndex((d) => d.key === e.key);
    if (di >= 0 && state.active) serve(di);
  });

  // merch table near the entrance — every real echostage show has one
{
  const mg = new THREE.Group();
  const table = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 1.0), new THREE.MeshLambertMaterial({ color: 0x141418 }));
  table.position.y = 0.45;
  mg.add(table);
  const shirtCols = [0x20c8ff, 0xff2a8a, 0xf0f0f0, 0x30ff90];
  for (let si = 0; si < 4; si++) {
    const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.5, 0.04), new THREE.MeshLambertMaterial({ color: shirtCols[si] }));
    shirt.position.set(-0.9 + si * 0.6, 1.55, -0.3);
    mg.add(shirt);
  }
  const rodM = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.4, 6), new THREE.MeshLambertMaterial({ color: 0x888888 }));
  rodM.rotation.z = Math.PI / 2;
  rodM.position.set(0, 1.85, -0.3);
  mg.add(rodM);
  const msC = document.createElement('canvas'); msC.width = 256; msC.height = 64;
  const msx = msC.getContext('2d');
  msx.fillStyle = '#101014'; msx.fillRect(0, 0, 256, 64);
  msx.fillStyle = '#50e8ff'; msx.font = 'bold 30px Arial'; msx.textAlign = 'center';
  msx.fillText('MERCH', 128, 42);
  const msT = new THREE.CanvasTexture(msC);
  const msign = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.3), new THREE.MeshBasicMaterial({ map: msT }));
  msign.position.set(0, 1.1, 0.51);
  mg.add(msign);
  mg.position.set(-11, 0, 7);
  mg.rotation.y = 0.5;
  scene.add(mg);
  const ml = new THREE.PointLight(0x50c8ff, 8, 6);
  ml.position.set(-11, 2.6, 7);
  scene.add(ml);
}

  // crowd-control barricade rail in front of the stage — signature big-room concert detail
{
  const railM = new THREE.MeshLambertMaterial({ color: 0x9aa0a8 });
  for (const rx of [-4.5, 0, 4.5]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.08, 0.08), railM);
    rail.position.set(rx, 1.05, -7.2);
    scene.add(rail);
    const railLow = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.06, 0.06), railM);
    railLow.position.set(rx, 0.55, -7.2);
    scene.add(railLow);
    for (const px of [-1.9, 0, 1.9]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.1, 6), railM);
      post.position.set(rx + px, 0.55, -7.2);
      scene.add(post);
    }
  }
}

  const interactions = new Interactions(scene);
  interactions.add({
    pos: new THREE.Vector3(-15, 0, 0), radius: 1.5, label: 'The second bar',
    action: async () => {
      await dialogue.play([{ speaker: 'Christian', text: 'Sixty feet of bar and there is still a wait. The economy of thirst in here is unmatched.' },
        { speaker: 'Mark', text: 'pro tip: the far end of the bar. nobody walks that far. it is always open. you are welcome.' }]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(0, 0, 8), radius: 2.6, label: 'The mezzanine',
    action: async () => {
      await dialogue.play([{ speaker: 'Christian', text: 'VIP mezzanines on three sides. Up there you watch the crowd like weather. Down here you ARE the weather.' }]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(8, 0, -8), radius: 2.2, label: 'Speaker stack',
    action: async () => {
      await dialogue.play([{ speaker: 'Christian', text: 'The d&b stacks. Tiësto personally recommended this system. Tiesto. Personally. I feel that in my skeleton.' }]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(12.9, 0, 0), radius: 2.6, label: 'Start your shift',
    once: false,
    action: async () => {
      if (state.active) return;
      if (state.shiftDone) {
        await dialogue.play([{ speaker: 'Christian', text: 'Shift is done. I am off the clock — the dance floor calls.' }]);
        return;
      }
      player.frozen = true;
      await dialogue.play([
        { speaker: 'Manager', text: 'Christian! Tonight you are behind the stick at the biggest club in DC. Orders up top — pour fast, pour right.' },
        { speaker: 'Christian', text: 'One night only. Let us make it legendary.' },
      ]);
      player.frozen = false;
      christian.group.position.set(16.2, 0, 0);
      christian.group.rotation.y = -Math.PI / 2;
      state.active = true;
      state.timeLeft = 75;
      overlay.style.display = 'block';
      hud.style.display = 'block';
      setObjective('Pour drinks! tap the drink buttons — match each order before patience runs out');
    },
  });
  interactions.add({
    pos: new THREE.Vector3(0, 0, -4), radius: 3.4, label: 'Feel the bass',
    action: async () => {
      await dialogue.play([{ speaker: 'Christian', text: 'Echostage. Voted best club in the world, and standing in front of that wall you understand exactly why.' }]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(15.5, 0, -3), radius: 2.2, label: 'The gold trophy',
    action: async () => {
      await dialogue.play([
        { speaker: 'Christian', text: 'DJ Magazine. Number one club. In the WORLD. 2021. They keep it behind the bar like it is nothing.' },
        { speaker: 'Mark', text: 'beat every club in vegas, berlin, ibiza. a warehouse in langdon, DC. absolutely legendary.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(4.5, 0, -6.5), radius: 2.4, label: 'Fire the cryo cannon',
    action: async () => {
      // manual override — blast both jets right now, plus a cheer sting
      for (const cy of cryos) cy.phase = -(performance.now() / 1000) % 7;
      window.__cryoManual = performance.now();
      try { sfxChime(); } catch {}
      await dialogue.play([{ speaker: 'Christian', text: 'I FIRED THE CANNON. they let me fire the cannon. best shift ever. do not tell the manager.' }]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-6.2, 0, 9.5), radius: 2.2, label: 'The bouncer',
    action: async () => {
      await dialogue.play([
        { speaker: 'Christian', text: 'That man has personally decided who does and does not get to hear the drop. A terrifying amount of power.' },
        { speaker: 'Mark', text: 'he remembered my name once. greatest night of my life. never told anyone. until now.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-14, 0, 0), radius: 1.5, label: 'The west wall neon',
    action: async () => {
      await dialogue.play([{ speaker: 'Christian', text: 'Warehouse outside, cathedral inside. Queens Chapel Rd keeps its secrets well.' }]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(0, 0, 9), radius: 2.8, label: 'Watch the crowd',
    action: async () => {
      await dialogue.play([{ speaker: 'Christian', text: 'Nobody in here is thinking about tomorrow. That is the whole point of this place.' }]);
    },
  });

  interactions.add({
    pos: new THREE.Vector3(-11, 0, 7), radius: 2.3, label: 'The merch table',
    action: async () => {
      await dialogue.play([
        { speaker: 'Christian', text: 'Forty five dollars for a shirt that will shrink in one wash. And yet. The cyan one is calling to me.' },
        { speaker: 'Mark', text: 'buy the shirt. you will wear it twice a year and feel cool both times. that is the merch table contract.' },
      ]);
    },
  });

  let spawnT = 0;
  const pickupsC = new Pickups(scene);
  const invC = inventory();
  pickupsC.add(makeCameraMesh(), -14, 8, 'camera-echo-1', () => { invC.cameras++; sfxChime(); showObjective('📷 vintage camera for Stacy — left on a speaker!', 2500); });
  pickupsC.add(makeRecordMesh(), 6, -8, 'record-echo-1', () => { invC.records++; sfxChime(); showObjective('🎵 vinyl record — the DJs secret stash!', 2500); });

  const chatter = makeChatter(scene, crowd, ['🎵','🍸','💃','🕺','🔊']);
  setTimeout(() => phoneText('Mark', 'if you&#39;re bartending I want a free pour. this is legally binding'), 6000);
  window.__sceneHint = 'WASD — move · E — interact · 1-4 — pour drinks on shift';

  setObjective('Echostage — explore the club, then start your shift behind the bar (east side).');
  // soft key light following the player — the club stays moody but you're never a silhouette
  const heroLight = new THREE.PointLight(0xffe8c0, 34, 9);
  scene.add(heroLight);
  return {
    update(dt) {
      window.__sceneHooks = { interactions, player, christian, self: this };
      player.update(dt);
      playerGlow.position.set(christian.group.position.x, 2.2, christian.group.position.z);
      // ambient crowd murmur under the music
      if (!this._amb) { try { this._amb = positionalLoop({ type: 'noise', freq: 260, x: 0, z: 0, maxDist: 30, gain: 0.05, rate: 4 }); } catch {} }
      if (this._amb) this._amb.update(player.person.group.position.x, player.person.group.position.z);
      const cam = window.__gameCamera;
      if (cam) heroLight.position.set(cam.position.x, cam.position.y + 0.4, cam.position.z);
      else heroLight.position.set(christian.group.position.x, 2.6, christian.group.position.z + 0.6);
      chatter.update(dt);
      pickupsC.update(dt, christian.group.position);
      if (state.active || christian.group.position.x > 14.8) {
        // cinema camera: high behind the bar looking across the counter into the club
        const cz = Math.max(-5.5, Math.min(5.5, christian.group.position.z));
        camera.position.x += ((16.9) - camera.position.x) * Math.min(1, dt * 5);
        camera.position.y += ((3.1) - camera.position.y) * Math.min(1, dt * 5);
        camera.position.z += ((cz + 2.2) - camera.position.z) * Math.min(1, dt * 5);
        camera.lookAt(11.8, 1.0, cz - 0.5);
      } else {
        followCam.update(dt, christian.group.position);
      }
      const nearI = interactions.nearest(christian.group.position);
      const promptEl = document.getElementById('interact-prompt');
      if (nearI && !player.frozen) {
        promptEl.textContent = 'E — ' + nearI.label;
        promptEl.classList.remove('hidden');
      } else if (promptEl) {
        promptEl.classList.add('hidden');
      }
      if (nearI && !player.frozen && input.consumeInteract()) nearI.action();
      const t = performance.now() / 1000;
      // crowd bounces to the beat
      for (const c of crowd) {
        c.p.group.position.y = Math.abs(Math.sin(t * 2.6 + c.off)) * 0.14;
        c.p.group.rotation.y += Math.sin(t * 1.3 + c.off) * dt * 0.4;
      }
      performer.group.position.y = 1.0 + Math.abs(Math.sin(t * 2.6)) * 0.18;
      performer.animateWalk(dt, 0.5);
      // lasers scan the crowd in slow crossing fans
      for (const lz of lasers) {
        lz.pivot.rotation.z = Math.sin(t * lz.speed + lz.off) * 0.75;
        lz.pivot.rotation.y = Math.sin(t * lz.speed * 0.6 + lz.off * 2) * 0.35;
        lz.mat.opacity = 0.3 + Math.abs(Math.sin(t * 3 + lz.off)) * 0.35;
      }
      // beams sweep
      for (let i = 0; i < beams.length; i++) {
        beams[i].rotation.z = Math.sin(t * 0.7 + i * 1.6) * 0.5;
        beams[i].rotation.x = Math.cos(t * 0.5 + i) * 0.3;
        beamMats[i].opacity = 0.03 + Math.abs(Math.sin(t * 2.6 + i)) * 0.03;
      }
      // cryo bursts — white smoke columns fire in waves like the real cryo jets
      const ct = performance.now() / 1000;
      for (const cy of cryos) {
        const cyc = (ct + cy.phase) % 7;
        if (cyc < 1.1) {
          cy.mesh.material.opacity = 0.55 * (1 - cyc / 1.1);
          cy.mesh.scale.y = 1 + cyc * 1.6;
        } else {
          cy.mesh.material.opacity = 0;
        }
      }
      // confetti storms — fire right after each cryo wave on the same 7s cycle
      for (const cf of confetti) {
        const cyc3 = (ct + 2.0) % 7;
        for (const pc of cf.pieces) {
          if (cyc3 < 2.6) {
            const fall = cyc3 * (1.6 + pc.seed * 0.12);
            pc.mesh.position.x = cf.x + pc.drift * cyc3 * 0.7;
            pc.mesh.position.y = Math.max(0.1, 4.6 - fall);
            pc.mesh.position.z = -7.2 + Math.sin(ct * 2 + pc.seed) * 0.8;
            pc.mesh.material.opacity = 0.95;
            pc.mesh.rotation.x += dt * 3 + pc.seed * dt;
            pc.mesh.rotation.y += dt * 2;
          } else {
            pc.mesh.material.opacity = 0;
            pc.mesh.position.y = 4.6;
          }
        }
      }
      // LED wall waveform — throttled to ~15fps: full canvas re-upload every
      // frame melts phones, and the waveform reads identically at 15fps
      this._ledAcc = (this._ledAcc || 0) + dt;
      if (this._ledAcc < 0.066) { /* skip redraw this frame */ } else {
      this._ledAcc = 0;
      ledX.fillStyle = '#05060e';
      ledX.fillRect(0, 0, 256, 128);
      for (let x = 0; x < 256; x += 4) {
        const h = 20 + Math.abs(Math.sin(x * 0.09 + t * 4.2)) * 60 + Math.sin(x * 0.02 + t) * 14;
        const hue = (x * 1.4 + t * 80) % 360;
        ledX.fillStyle = `hsl(${hue},90%,55%)`;
        ledX.fillRect(x, 128 - h, 3, h);
      }
      // every ~18s the wall flashes tonight's headliner — the real venue's bookings
      const ARTISTS = ['SUBTRONICS', 'TIËSTO', 'EXCISION', 'ZEDD', 'ILLENIUM'];
      const cyc4 = (t % 18);
      if (cyc4 > 15.5) {
        const name = ARTISTS[Math.floor(t / 18) % ARTISTS.length];
        ledX.font = 'bold 42px Arial';
        ledX.textAlign = 'center';
        ledX.fillStyle = '#ffffff';
        ledX.shadowColor = '#40e8ff'; ledX.shadowBlur = 14;
        ledX.fillText(name, 128, 76);
        ledX.font = 'bold 15px Arial';
        ledX.fillText('★ TONIGHT ★', 128, 104);
        ledX.shadowBlur = 0;
      }
      ledT.needsUpdate = true;
      }
      // ---- shift logic ----
      if (state.active) {
        // walking away from the bar ends your shift early
        const px = christian.group.position;
        if (Math.hypot(px.x - 16.2, px.z - 0) > 4.5) state.timeLeft = Math.min(state.timeLeft, 0.01);
        state.timeLeft -= dt;
        spawnT -= dt;
        if (spawnT <= 0 && state.customers.length < 4) {
          spawnCustomer();
          spawnT = 3.2 - Math.min(state.score / 400, 1.4);
        }
        hud.innerHTML = `<img src="https://cdn.jsdelivr.net/gh/jdecked/twemoji@15.0.3/assets/72x72/23f1.png" style="width:17px;height:17px;vertical-align:-2px" alt=""> ${Math.max(0, Math.ceil(state.timeLeft))}s &nbsp;·&nbsp; <img src="https://cdn.jsdelivr.net/gh/jdecked/twemoji@15.0.3/assets/72x72/1f4b0.png" style="width:17px;height:17px;vertical-align:-2px" alt=""> $${state.score} &nbsp;·&nbsp; served ${state.served}`;
        if (state.timeLeft <= 0) {
          state.active = false;
          state.shiftDone = true;
          try { if (state.served >= 5) localStorage.setItem('cp-done-echostage', '1'); } catch {}
          overlay.style.display = 'none';
          hud.style.display = 'none';
          for (const c of state.customers) { scene.remove(c.p.group); scene.remove(c.bub); }
          state.customers = [];
          (async () => {
            player.frozen = true;
            const grade = state.served >= 12 ? 'You are HIRED any night you want. Legend of the stick.' : state.served >= 7 ? 'Respectable shift, rookie. Very respectable.' : 'Well. You kept the glasses full. Mostly.';
            christian.group.position.set(12.8, 0, 0);
            christian.group.rotation.y = Math.PI / 2;
            await dialogue.play([
              { speaker: 'Manager', text: `Shift over! ${state.served} drinks served, $${state.score} in tips. ${grade}` },
              { speaker: 'Christian', text: 'Echostage bartender: one night only. What a room to do it in.' },
            ]);
            player.frozen = false;
            setTimeout(() => { if (window.__showMap) window.__showMap(); }, 2500);
          })();
        }
      }
      // customer movement + patience
      for (let i = state.customers.length - 1; i >= 0; i--) {
        const c = state.customers[i];
        if (c.phase === 'arriving') {
          c.p.group.position.z -= dt * 2.2;
          c.p.animateWalk(dt, 2.2);
          if (c.p.group.position.z <= c.slot) { c.phase = 'waiting'; c.p.group.position.z = c.slot; }
        } else if (c.phase === 'waiting') {
          c.patience -= dt / 14;
          c.bub.position.y = 2.1 + Math.sin(t * 3) * 0.05;
          // gold-pulse the matching drink button — the serve target made legible
          {
            const waiting = state.customers.filter((cc) => cc.phase === 'waiting').sort((a, b) => a.patience - b.patience)[0];
            overlay.querySelectorAll('button[data-drink]').forEach((btn) => {
              const match = waiting && DRINKS[+btn.dataset.drink] === waiting.order;
              btn.style.borderColor = match ? 'rgba(255,214,99,' + (0.6 + Math.sin(t * 6) * 0.4) + ')' : 'rgba(255,255,255,.25)';
              btn.style.boxShadow = match ? '0 0 14px rgba(255,214,99,.55)' : 'none';
            });
          }
          c.bub.material.color.setHSL(0.3 * Math.max(c.patience, 0), 0.9, 0.65);
          if (c.patience <= 0) {
            c.phase = 'leaving';
            state.missed++;
            state.streak = 0;
            scene.remove(c.bub);
            showObjective('😤 customer walked off…', 1200);
          }
        } else if (c.phase === 'served') {
          c.leaveT += dt;
          if (c.leaveT > (c.wrong ? 0.4 : 1.2)) c.phase = 'leaving';
          if (!c.wrong) c.p.group.position.y = Math.abs(Math.sin(t * 6)) * 0.08;
        } else if (c.phase === 'leaving') {
          c.p.group.position.z += dt * 2.4;
          c.p.group.rotation.y = -Math.PI / 2;
          c.p.animateWalk(dt, 2.4);
          if (c.p.group.position.z > 10.5) {
            scene.remove(c.p.group);
            state.customers.splice(i, 1);
          }
        }
      }
    },
  };
}
