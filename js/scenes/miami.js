import * as THREE from 'three';
import { inventory, makeCameraMesh, makeRecordMesh } from '../engine/collectibles.js';
import { makePerson, playerIdentity } from '../engine/character.js';
import { phoneText, FollowCam, PlayerController, Interactions, showObjective, setObjective, Pickups } from '../engine/core.js';
import { positionalLoop } from '../engine/sfx.js';
import { makeChatter } from '../engine/collectibles.js';

// E11EVEN Miami — the reward. Olivia dances in the neon heart of the club:
// laser grids, LED walls, smoke, a crowd moving with the beat, confetti
// cannons, the whole ultraclub atmosphere at 4am.
export async function miamiScene(game) {
  const { scene, camera, input, dialogue, faces } = game;

  scene.background = new THREE.Color(0x05060e);
  scene.fog = new THREE.Fog(0x120620, 11, 38);
  scene.add(new THREE.AmbientLight(0x8a4aaa, 1.5));
  // neon wash lights — the club's signature saturated glow bouncing off every surface
  for (const [wx, wz, wc] of [[-8, -5, 0xff2a68], [8, -5, 0x8838ff], [-8, 6, 0xff2a68], [8, 6, 0x30c8ff], [0, 0, 0xff60a8]]) {
    const wash = new THREE.PointLight(wc, 40, 18, 1.4);
    wash.position.set(wx, 3.4, wz);
    scene.add(wash);
  }

  const mat = (c) => new THREE.MeshLambertMaterial({ color: c });
  const glow = (c) => new THREE.MeshBasicMaterial({ color: c });

  // club floor: glossy dark with reflection-ish shine
  const floor = new THREE.Mesh(new THREE.BoxGeometry(30, 0.2, 22), new THREE.MeshStandardMaterial({ color: 0x232030, roughness: 0.6, metalness: 0.1 }));
  floor.receiveShadow = true;
  scene.add(floor);
  // dark inset dance-floor panel with a thin neon border — no tile grid,
  // the real club floor is glossy black that mirrors the lights
  const inset = new THREE.Mesh(new THREE.BoxGeometry(15, 0.05, 9.5), new THREE.MeshStandardMaterial({ color: 0x181424, roughness: 0.58, metalness: 0.12 }));
  inset.position.set(0, 0.12, 1.5);
  scene.add(inset);
  const borderMat = new THREE.MeshBasicMaterial({ color: 0xff2a8a });
  for (const [bw, bd, bx, bz] of [[15, 0.06, 0, -3.25], [15, 0.06, 0, 6.25], [0.06, 9.5, -7.5, 1.5], [0.06, 9.5, 7.5, 1.5]]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.05, bd), borderMat);
    strip.position.set(bx, 0.15, bz);
    scene.add(strip);
  }
  const tiles = [];
  // walls
  for (const [w, h, d, x, z] of [
    [30, 7, 0.4, 0, -11], [30, 7, 0.4, 0, 11], [0.4, 7, 22, -15, 0], [0.4, 7, 22, 15, 0],
  ]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(0x2a2340));
    wall.position.set(x, h / 2, z);
    scene.add(wall);
  }
  const bounds = [
    { minX: -15, maxX: 15, minZ: -11.4, maxZ: -10.9 }, { minX: -15, maxX: 15, minZ: 10.9, maxZ: 11.4 },
    { minX: -15.4, maxX: -14.9, minZ: -11.4, maxZ: 11.4 }, { minX: 14.9, maxX: 15.4, minZ: -11.4, maxZ: 11.4 },
  ];

  // LED wall behind the dj/dance platform: animated color bars
  const ledCanvas = document.createElement('canvas');
  ledCanvas.width = 256; ledCanvas.height = 96;
  const ledCtx = ledCanvas.getContext('2d');
  const ledTex = new THREE.CanvasTexture(ledCanvas);
  ledTex.colorSpace = THREE.SRGBColorSpace;
  const ledWall = new THREE.Mesh(new THREE.PlaneGeometry(16, 5), new THREE.MeshBasicMaterial({ map: ledTex }));
  ledWall.position.set(0, 3.2, -10.7);
  scene.add(ledWall);

  // E11EVEN neon sign over the wall
  const signC = document.createElement('canvas');
  signC.width = 512; signC.height = 128;
  const sc = signC.getContext('2d');
  sc.fillStyle = 'rgba(0,0,0,0)'; sc.clearRect(0, 0, 512, 128);
  sc.font = 'bold 84px Arial';
  sc.textAlign = 'center';
  sc.shadowColor = '#ff2a8a'; sc.shadowBlur = 28;
  sc.fillStyle = '#ff4a9a';
  sc.fillText('E11EVEN', 256, 92);
  const signT = new THREE.CanvasTexture(signC);
  signT.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(8, 2), new THREE.MeshBasicMaterial({ map: signT, transparent: true }));
  sign.position.set(0, 6.2, -10.6);
  scene.add(sign);

  // ===== REAL E11EVEN MATCH: 24/7 neon, bottle service sparklers, dancer podiums =====
  const openC = document.createElement('canvas');
  openC.width = 512; openC.height = 128;
  const oc = openC.getContext('2d');
  oc.font = 'bold 64px Arial'; oc.textAlign = 'center';
  oc.shadowColor = '#40e8ff'; oc.shadowBlur = 26;
  oc.fillStyle = '#a8f0ff';
  oc.fillText('OPEN 24 HOURS', 256, 84);
  const openT = new THREE.CanvasTexture(openC);
  openT.colorSpace = THREE.SRGBColorSpace;
  const openSign = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.5), new THREE.MeshBasicMaterial({ map: openT, transparent: true }));
  openSign.position.set(0, 5.4, 10.6);
  openSign.rotation.y = Math.PI;
  scene.add(openSign);
  // bottle service sparklers at the vip booths — the theatrical presentation
  const sparklers = [];
  for (const [sx2, sz2] of [[-13.2, -6], [13.2, 2], [13.2, 7.5]]) {
    const burst = new THREE.Group();
    for (let sp2 = 0; sp2 < 8; sp2++) {
      const spark = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.3), new THREE.MeshBasicMaterial({ color: 0xffd870, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      spark.rotation.z = (sp2 / 8) * Math.PI * 2;
      spark.position.y = 0.15;
      burst.add(spark);
    }
    burst.position.set(sx2, 1.15, sz2);
    scene.add(burst);
    sparklers.push({ grp: burst, off: Math.random() * 5 });
  }
  window.__e11sparklers = sparklers;
  // dancer podiums — raised platforms with go-go dancers in the corners
  for (const [px2, pz2] of [[-9, -7.5], [9, -7.5]]) {
    const podium = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.0, 0.5, 12), mat(0x1a1424));
    podium.position.set(px2, 0.25, pz2);
    scene.add(podium);
    const trim = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.03, 6, 24), new THREE.MeshBasicMaterial({ color: 0xff2a8a }));
    trim.rotation.x = Math.PI / 2;
    trim.position.set(px2, 0.5, pz2);
    scene.add(trim);
    const dancer = makePerson({ top: 0xff60c0, bottom: 0x302040, skin: 0xd8a878, hair: 0x1a1010, hairStyle: 'long', party: true });
    dancer.group.position.set(px2, 0.5, pz2);
    scene.add(dancer.group);
    bounds.push({ minX: px2 - 1.0, maxX: px2 + 1.0, minZ: pz2 - 1.0, maxZ: pz2 + 1.0 });
  }

  // volumetric light shafts: translucent additive cones catching the club haze
  for (const [sx, sz, col] of [[-4, -6, 0xff50c0], [4, -6, 0x40c0ff], [0, -10, 0xffe080], [-7, -2, 0x9060ff], [7, -2, 0x50ffc0]]) {
    const shaftMat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.02, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const shaft = new THREE.Mesh(new THREE.ConeGeometry(1.0, 9, 12, 1, true), shaftMat);
    shaft.position.set(sx, 6.4, sz);
    scene.add(shaft);
  }
  // laser beams: thin emissive planes sweeping
  const lasers = [];
  const laserColors = [0x20ff80, 0xff2060, 0x20c0ff, 0xffe020];
  for (let i = 0; i < 8; i++) {
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 14), new THREE.MeshBasicMaterial({
      color: laserColors[i % 4], transparent: true, opacity: 0.55, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    }));
    beam.position.set(-10 + i * 2.8, 4.5, -8);
    beam.rotation.z = 0.5 - i * 0.14;
    beam.rotation.x = 0.6;
    scene.add(beam);
    lasers.push(beam);
  }

  // moving head spotlights on truss
  const truss = new THREE.Mesh(new THREE.BoxGeometry(24, 0.25, 0.25), mat(0x2a2a32));
  truss.position.set(0, 6.4, -2);
  scene.add(truss);
  const heads = [];
  const spotColors = [0xff2a8a, 0x20c0ff, 0x9a40ff, 0x20ff80];
  for (let i = 0; i < 4; i++) {
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.35, 0.3), mat(0x1a1a22));
    head.position.set(-9 + i * 6, 6.1, -2);
    scene.add(head);
    const sp = new THREE.SpotLight(spotColors[i], 60, 22, 0.5, 0.4);
    sp.position.copy(head.position);
    sp.target.position.set(-9 + i * 6, 0, 2);
    scene.add(sp);
    scene.add(sp.target);
    heads.push({ sp, phase: i * 1.7 });
  }

  // bar along the right wall with neon underglow
  const bar = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.1, 10), mat(0x14101e));
  bar.position.set(13.8, 0.55, 2);
  scene.add(bar);
  bounds.push({ minX: 13.1, maxX: 14.5, minZ: -3, maxZ: 7 });
  const barGlow = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.15, 10), glow(0x20c0ff));
  barGlow.position.set(13.15, 0.2, 2);
  scene.add(barGlow);
  // bottles shelf glow
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.2, 8), mat(0x0c0a14));
  shelf.position.set(14.8, 2.4, 2);
  scene.add(shelf);
  for (let b = 0; b < 14; b++) {
    const bot = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.35, 6), glow([0xff9040, 0x40ff90, 0xff4090, 0x4090ff][b % 4]));
    bot.position.set(14.7, 1.6 + Math.floor(b / 7) * 0.9, -1 + (b % 7) * 1.0);
    scene.add(bot);
  }

  // vip booths left wall with little tables
  for (let i = 0; i < 3; i++) {
    const boothSeat = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.9, 2.6), mat(0x2a1030));
    boothSeat.position.set(-14, 0.45, -5 + i * 4.5);
    scene.add(boothSeat);
    bounds.push({ minX: -14.6, maxX: -13.4, minZ: -6.3 + i * 4.5, maxZ: -3.7 + i * 4.5 });
  }

  // crowd: npcs dancing in place all over the floor
  const crowd = [];
  const looks = [
    { top: 0xff4080, bottom: 0x1a1a22, skin: 0xe8c098, hair: 0x2a1a12, hairStyle: 'long' },
    { top: 0x20c0ff, bottom: 0x222230, skin: 0x8a5a3a, hair: 0x111111, hairStyle: 'short' },
    { top: 0xffe020, bottom: 0x2c2c34, skin: 0xd8a878, hair: 0x5a3a1a, hairStyle: 'curly' },
    { top: 0x9a40ff, bottom: 0x1a1a26, skin: 0xe0b088, hair: 0x16100e, hairStyle: 'bun' },
    { top: 0x20ff80, bottom: 0x22222c, skin: 0xb87a50, hair: 0x0e0c0a, hairStyle: 'short' },
    { top: 0xff6060, bottom: 0x2c2c34, skin: 0xe8c8a8, hair: 0xd8b878, hairStyle: 'long' },
    { top: 0x40c0c0, bottom: 0x1c1c24, skin: 0xe8c098, hair: 0x6a4a26, hairStyle: 'long' },
    { top: 0xc0c0c8, bottom: 0x222230, skin: 0xd0a080, hair: 0x3a2a1a, hairStyle: 'short' },
  ];
  for (let i = 0; i < 12; i++) {
    const n = makePerson({ ...looks[i % looks.length], outfit: 'tee', party: true });
    const a = (i / 12) * Math.PI * 2;
    const rx = Math.cos(a) * (4.5 + (i % 3)), rz = Math.sin(a) * 3.5 + 1;
    n.group.position.set(rx, 0, rz);
    n.group.rotation.y = Math.atan2(rx - 0, rz - (-4.5)) + Math.PI + (Math.random() - 0.5) * 0.4;
    scene.add(n.group);
    crowd.push({ p: n, phase: Math.random() * 6.28, rate: 1.6 + Math.random() * 1.2, armsUp: Math.random() < 0.45, sway: Math.random() < 0.3 });
  }

  // confetti particles floating down constantly
  const confettiCount = 300;
  const confettiGeo = new THREE.BufferGeometry();
  const cPos = new Float32Array(confettiCount * 3);
  const cCol = new Float32Array(confettiCount * 3);
  const palette = [[1, 0.3, 0.6], [0.2, 0.8, 1], [1, 0.9, 0.2], [0.4, 1, 0.5], [0.8, 0.3, 1]];
  for (let i = 0; i < confettiCount; i++) {
    cPos[i * 3] = (Math.random() - 0.5) * 24;
    cPos[i * 3 + 1] = Math.random() * 8;
    cPos[i * 3 + 2] = (Math.random() - 0.5) * 18;
    const c = palette[i % 5];
    cCol[i * 3] = c[0]; cCol[i * 3 + 1] = c[1]; cCol[i * 3 + 2] = c[2];
  }
  confettiGeo.setAttribute('position', new THREE.BufferAttribute(cPos, 3));
  confettiGeo.setAttribute('color', new THREE.BufferAttribute(cCol, 3));
  const confetti = new THREE.Points(confettiGeo, new THREE.PointsMaterial({ size: 0.09, vertexColors: true, transparent: true, opacity: 0.9 }));
  scene.add(confetti);

  // haze: soft purple fog light in the middle
  const haze = new THREE.PointLight(0x8a30c0, 20, 24);
  haze.position.set(0, 4, 0);
  scene.add(haze);
  const pinkWash = new THREE.PointLight(0xff2a8a, 14, 18);
  pinkWash.position.set(-6, 3.5, -6);
  scene.add(pinkWash);
  const cyanWash = new THREE.PointLight(0x20c0ff, 14, 18);
  cyanWash.position.set(7, 3.5, -4);
  scene.add(cyanWash);

  // olivia on the stage — the reward dance
  const olivia = makePerson({ photo: faces.olivia, outfit: 'dress', top: 0xff2a8a, bottom: 0x1a1a22, hair: 0x16100e, hairStyle: 'long', skin: 0xe8c098, name: 'Olivia', ...playerIdentity(faces) });
  olivia.group.position.set(0, 0, 2.5);
  scene.add(olivia.group);

  // the philly fam cheering at the front of the stage
  const famLooks = [
    { top: 0x3a5a8a, bottom: 0x2c2c34, skin: 0xe8c098, hair: 0x3a2a1a, hairStyle: 'short' },
    { top: 0xd07ac0, bottom: 0x222230, skin: 0xd8a878, hair: 0x5a3a1a, hairStyle: 'bun' },
    { top: 0x50a060, bottom: 0x2c2c34, skin: 0xb87a50, hair: 0x111111, hairStyle: 'curly' },
  ];
  const fam = [];
  famLooks.forEach((look, i) => {
    const f = makePerson({ ...look, party: true });
    f.group.position.set(-2 + i * 2, 0, -1.2);
    f.group.rotation.y = Math.PI;
    scene.add(f.group);
    fam.push({ p: f, phase: i });
  });

  const chatter = makeChatter(scene, crowd, ['🎵','💃','🕺','🍹','✨']);
  const player = new PlayerController(olivia, input, bounds);
  const followCam = new FollowCam(camera);
  followCam.setRoom(-14, 14, -9.5, 9.5, 6.5);
  followCam.snap(olivia.group.position, olivia.group.rotation.y);
  camera.position.set(0, 3.2, 4);
  camera.lookAt(0, 1, -4.5);

  // intro dialogue
  setTimeout(async () => {
    await dialogue.play([
      { speaker: 'Olivia', text: 'Eleven. Miami. Every tooth clean, the whole philly fam here — this is the best night of my life.' },
      { speaker: 'The Fam', text: 'OLIVIA! OLIVIA! OLIVIA!' },
    ]);
    try { localStorage.setItem('cp-done-miami', '1'); } catch {}
    showObjective('🎉 You did it — Olivia dances at E11EVEN. Carty Party: A MoCo Holiday — bonus scene complete!', 8000);
  }, 700);

  let t = 0;
  // --- E11EVEN signature: the mezzanine. A balcony level wraps the side and
  // back walls with railings and vip silhouettes looking down at the stage ---
  const mezzMat = new THREE.MeshStandardMaterial({ color: 0x2c2644, roughness: 0.75, metalness: 0.05 });
  const railMat = new THREE.MeshBasicMaterial({ color: 0xff2a8a });
  function mezzanine(len, x, z, ry) {
    const grp = new THREE.Group();
    grp.position.set(x, 0, z);
    grp.rotation.y = ry;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(len, 0.25, 2.6), mezzMat);
    deck.position.y = 3.3;
    grp.add(deck);
    // fascia glow strip along the deck edge
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(len, 0.1, 0.08), railMat);
    fascia.position.set(0, 3.22, 1.28);
    grp.add(fascia);
    // railing: top rail + posts
    const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.05, 0.05), new THREE.MeshStandardMaterial({ color: 0x8888a0, metalness: 0.8, roughness: 0.3 }));
    rail.position.set(0, 4.35, 1.15);
    grp.add(rail);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(len, 0.75, 0.03), new THREE.MeshStandardMaterial({ color: 0x30284a, transparent: true, opacity: 0.35, roughness: 0.5, metalness: 0.1 }));
    glass.position.set(0, 3.95, 1.15);
    grp.add(glass);
    for (let px = -len / 2 + 0.4; px < len / 2; px += 1.6) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.95, 0.05), rail.material);
      post.position.set(px, 3.9, 1.15);
      grp.add(post);
    }
    // support columns to the floor
    for (const cx of [-len / 2 + 0.5, 0, len / 2 - 0.5]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.3, 10), mezzMat);
      col.position.set(cx, 1.65, 1.0);
      grp.add(col);
    }
    // vip silhouettes leaning on the rail
    for (let vx = -len / 2 + 1.2; vx < len / 2 - 0.6; vx += 2.2) {
      const vip = makePerson({ party: true, outfit: 'tee', skin: [0xe8c098, 0x8a5a3a, 0xd8a878][Math.floor(Math.random() * 3)], hair: 0x16100e, hairStyle: Math.random() > 0.5 ? 'long' : 'short', top: [0xff4080, 0x20c0ff, 0xc0c0c8, 0x9a40ff][Math.floor(Math.random() * 4)], bottom: 0x1a1a22 });
      vip.group.position.set(vx + (Math.random() - 0.5) * 0.5, 3.42, 0.5 + Math.random() * 0.4);
      vip.group.rotation.y = Math.PI + (Math.random() - 0.5) * 0.6;
      grp.add(vip.group);
    }
    scene.add(grp);
  }
  mezzanine(28, 0, -9.9, 0);          // behind the stage
  mezzanine(20, -13.9, 0, Math.PI / 2);   // left wall
  mezzanine(20, 13.9, 0, -Math.PI / 2);   // right wall

  // --- theatrical main stage: wide raised platform with steps and trim,
  // replacing the small cylinder — this is where Olivia performs ---
  const stage = new THREE.Group();
  stage.position.set(0, 0, -4.5);
  const deckMain = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.55, 24), new THREE.MeshStandardMaterial({ color: 0x302a48, roughness: 0.35, metalness: 0.35 }));
  deckMain.position.y = 0.28;
  stage.add(deckMain);
  const trim = new THREE.Mesh(new THREE.TorusGeometry(2.62, 0.05, 8, 32), new THREE.MeshBasicMaterial({ color: 0xff2a8a }));
  trim.rotation.x = Math.PI / 2;
  trim.position.y = 0.56;
  stage.add(trim);
  const trim2 = new THREE.Mesh(new THREE.TorusGeometry(2.62, 0.03, 8, 32), new THREE.MeshBasicMaterial({ color: 0x20c0ff }));
  trim2.rotation.x = Math.PI / 2;
  trim2.position.y = 0.1;
  stage.add(trim2);
  // steps down to the dance floor at the front
  for (let st = 0; st < 3; st++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.09, 0.4), mezzMat);
    step.position.set(0, 0.45 - st * 0.17, 2.75 + st * 0.34);
    stage.add(step);
  }
  // hydraulic pole centerpiece — E11EVEN's stage signature
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 5.6, 10), new THREE.MeshStandardMaterial({ color: 0xc0c8d8, metalness: 0.95, roughness: 0.15 }));
  pole.position.set(0.9, 3.1, 0);
  stage.add(pole);
  // backlight spot aimed at the performer
  const stageSpot = new THREE.SpotLight(0xff4a9a, 90, 16, 0.4, 0.5);
  stageSpot.position.set(0, 6.4, -2.5);
  stageSpot.target.position.set(0, 1.2, -4.5);
  scene.add(stageSpot);
  scene.add(stageSpot.target);
  scene.add(stage);

  // --- realism pass: ceiling, truss rigs, VIP booths, bottle service, DJ booth ---
  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(30.5, 0.3, 22.5), mat(0x060510));
  ceiling.position.y = 7;
  scene.add(ceiling);
  // truss bars crisscrossing the ceiling with light cans
  const trussMat = new THREE.MeshLambertMaterial({ color: 0x1a1a22 });
  for (const tz of [-7, -3, 1, 5]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(26, 0.22, 0.22), trussMat);
    bar.position.set(0, 6.6, tz);
    scene.add(bar);
    for (const cx of [-10, -5, 0, 5, 10]) {
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.42, 8), mat(0x22222c));
      can.position.set(cx, 6.35, tz);
      scene.add(can);
    }
  }
  // VIP booths along side walls: couches + tables with glowing bottles
  function vipBooth(x, z, ry) {
    const grp = new THREE.Group();
    grp.position.set(x, 0, z);
    grp.rotation.y = ry;
    const couch = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.55, 1.1), mat(0x4a1020));
    couch.position.y = 0.28;
    grp.add(couch);
    const back = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.8, 0.25), mat(0x5a1626));
    back.position.set(0, 0.7, -0.45);
    grp.add(back);
    for (const sx of [-1.1, 0, 1.1]) {
      const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.14, 0.95), mat(0x5a1626));
      cushion.position.set(sx, 0.6, 0.05);
      grp.add(cushion);
    }
    const table = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.5, 0.5, 12), new THREE.MeshStandardMaterial({ color: 0x2e2a44, roughness: 0.35, metalness: 0.3 }));
    table.position.set(0, 0.25, 1.15);
    grp.add(table);
    // bottles with glowing necks (sparklers vibe)
    for (const [bx, bz, bc] of [[-0.18, 1.0, 0xffd070], [0.14, 1.25, 0x70c0ff], [0.05, 0.95, 0xff70b0]]) {
      const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.34, 8), new THREE.MeshStandardMaterial({ color: 0x0a2015, roughness: 0.1, metalness: 0.4 }));
      bottle.position.set(bx, 0.67, bz);
      grp.add(bottle);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.14, 6), new THREE.MeshBasicMaterial({ color: bc }));
      neck.position.set(bx, 0.9, bz);
      grp.add(neck);
    }
    // ice bucket
    const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.2, 10), new THREE.MeshStandardMaterial({ color: 0xb8c0cc, roughness: 0.25, metalness: 0.9 }));
    bucket.position.set(0.32, 0.6, 1.1);
    grp.add(bucket);
    scene.add(grp);
    const pad = Math.abs(x) > 12 ? { minX: x - 2.4, maxX: x + 2.4, minZ: z - 1.9, maxZ: z + 1.9 } : null;
    if (pad) bounds.push(pad);
  }
  vipBooth(-13.2, -6, Math.PI / 2);
  vipBooth(-13.2, 2, Math.PI / 2);
  vipBooth(13.2, -6, -Math.PI / 2);
  vipBooth(13.2, 2, -Math.PI / 2);
  vipBooth(13.2, 7.5, -Math.PI / 2);
  vipBooth(-13.2, 7.5, Math.PI / 2);
  // DJ booth center-back on the platform: decks, mixer, dj figure nodding
  const djBooth = new THREE.Group();
  djBooth.position.set(0, 0.55, -8.6);
  const deckTable = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 0.8), mat(0x101018));
  deckTable.position.y = 0.45;
  djBooth.add(deckTable);
  for (const dx of [-0.8, 0.8]) {
    const platter = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.05, 20), new THREE.MeshStandardMaterial({ color: 0x080808, roughness: 0.2, metalness: 0.7 }));
    platter.position.set(dx, 0.93, 0);
    djBooth.add(platter);
    const label = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.055, 12), new THREE.MeshBasicMaterial({ color: 0xff2a8a }));
    label.position.set(dx, 0.93, 0);
    djBooth.add(label);
  }
  const mixer = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.55), mat(0x1c1c26));
  mixer.position.set(0, 0.93, 0);
  djBooth.add(mixer);
  scene.add(djBooth);
  const djChar = makePerson({ skin: 0xc98d64, hair: 0x14100c, hairStyle: 'short', top: 0x101010, bottom: 0x181818, height: 1.0 });
  djChar.group.position.set(0, 0.55, -9.3);
  scene.add(djChar.group);
  const headphones = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.03, 8, 16, Math.PI), mat(0x222222));
  headphones.position.set(0, 0.55 + 1.72 * 0.95, -9.3);
  headphones.rotation.z = Math.PI;
  scene.add(headphones);
  bounds.push({ minX: -1.8, maxX: 1.8, minZ: -9.6, maxZ: -8.0 });
  // light shafts: big soft additive cones under the moving heads for haze volume
  const shafts = [];
  for (let i = 0; i < 4; i++) {
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(1.6, 6, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: [0xff2a8a, 0x20c0ff, 0x9a40ff, 0x20ff80][i], transparent: true, opacity: 0.06, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })
    );
    cone.position.set(-6 + i * 4, 3.8, -2);
    scene.add(cone);
    shafts.push(cone);
  }

  // collectibles hidden in this scene too
  const pickups = new Pickups(scene);
  const inv = inventory();
  pickups.add(makeCameraMesh(), -11, 5.5, 'camera-miami', (id) => { inv.cameras++; showObjective('📷 vintage camera for Stacy!', 2500); });
  pickups.add(makeRecordMesh(), 11.5, 6, 'record-miami', (id) => { inv.records++; showObjective('🎵 vinyl record — new sound unlocked!', 2500); });

  // kitchen pass counter + bathroom sign — anchors for the flavor interactions
{
  const pass = new THREE.Group();
  const pc = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.0, 0.7), new THREE.MeshLambertMaterial({ color: 0x3a3a42 }));
  pc.position.y = 0.5;
  pass.add(pc);
  const passTop = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.06, 0.8), new THREE.MeshLambertMaterial({ color: 0x8a8a92 }));
  passTop.position.y = 1.02;
  pass.add(passTop);
  for (let hi = 0; hi < 3; hi++) {
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 0.16, 8), new THREE.MeshBasicMaterial({ color: 0xff8030 }));
    lamp.position.set(-0.7 + hi * 0.7, 1.6, 0);
    pass.add(lamp);
  }
  const heat = new THREE.PointLight(0xff8040, 6, 4);
  heat.position.set(0, 1.5, 0);
  pass.add(heat);
  pass.position.set(-15, 0, 10);
  pass.rotation.y = Math.PI / 2;
  scene.add(pass);
  const brC = document.createElement('canvas'); brC.width = 128; brC.height = 64;
  const brx = brC.getContext('2d');
  brx.fillStyle = '#101018'; brx.fillRect(0, 0, 128, 64);
  brx.fillStyle = '#ff6ad5'; brx.font = 'bold 24px Arial'; brx.textAlign = 'center';
  brx.fillText('RESTROOMS →', 64, 40);
  const brT = new THREE.CanvasTexture(brC);
  const brSign = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.55), new THREE.MeshBasicMaterial({ map: brT }));
  brSign.position.set(0, 2.6, 13.5);
  brSign.rotation.y = Math.PI;
  scene.add(brSign);
}

  const interactions = new Interactions(scene);
  // ===== REAL E11EVEN MATCH: the 24/7 neon signage it is famous for =====
  const e24C = document.createElement('canvas');
  e24C.width = 512; e24C.height = 128;
  const ex2 = e24C.getContext('2d');
  ex2.fillStyle = '#0a0812';
  ex2.fillRect(0, 0, 512, 128);
  ex2.font = 'bold 64px Arial';
  ex2.textAlign = 'center';
  ex2.fillStyle = '#ff2a68';
  ex2.shadowColor = '#ff2a68';
  ex2.shadowBlur = 30;
  ex2.fillText('OPEN 24/7', 256, 88);
  const e24T = new THREE.CanvasTexture(e24C);
  e24T.colorSpace = THREE.SRGBColorSpace;
  const e24M = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.15), new THREE.MeshBasicMaterial({ map: e24T }));
  e24M.position.set(0, 4.4, -11.5);
  scene.add(e24M);
  const e24glow = new THREE.PointLight(0xff2a68, 3.5, 12);
  e24glow.position.set(0, 4.0, -10.5);
  scene.add(e24glow);

  // THE DANCE-OFF — follow the moves in time with the bass. 12 rounds, tightening windows.
  const doff = { active: false, round: 0, hits: 0, need: -1, windowEnd: 0, cooldown: 0 };
  window.__miamiDanceoff = doff;
  const MOVES = ['wave', 'sway', 'pump', 'spin'];
  interactions.add({
    pos: new THREE.Vector3(0, 0, 9.5), radius: 2.6, label: 'Open 24 hours',
    action: async () => {
      await dialogue.play([
        { speaker: 'Olivia', text: 'Open. Twenty four. Hours. The club does not close. People have breakfast here. At the club. At 9am. With the music still on.' },
        { speaker: 'Christian', text: 'miami looked at every law of nature and said no thank you. I respect it more than anything in this world.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(12, 0, 2), radius: 1.5, label: 'Bottle service',
    action: async () => {
      await dialogue.play([
        { speaker: 'Christian', text: 'the sparklers. they bring the bottles out with actual sparklers like a tiny independence day marching through the club.' },
        { speaker: 'Olivia', text: 'Every single table turns to watch. Every time. It never gets old — that IS the point.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-9, 0, -6), radius: 2.0, label: 'The podiums',
    action: async () => {
      await dialogue.play([
        { speaker: 'Olivia', text: 'The dancers never stop either. Trapeze at 3am, podium dancers at 5. E11EVEN does not believe in winding down.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(0, 0, 0), radius: 3.0, label: 'DANCE-OFF!',
    action: async () => {
      if (doff.active || doff.cooldown > 0) return;
      doff.active = true;
      doff.round = 0;
      doff.hits = 0;
      doff.need = -1;
      doff.cooldown = 20;
      doff._lastPress = performance.now();
      setObjective('DANCE-OFF — match the move before the beat drops!', 5000);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-12, 0, -6), radius: 2.6, label: 'The visualizer wall',
    action: async () => {
      await dialogue.play([
        { speaker: 'Christian', text: 'The wall is breathing with the bass. Somewhere an engineer is very proud of this wall. Correctly.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-10, 0, 8), radius: 2.4, label: 'VIP mezzanine',
    action: async () => {
      await dialogue.play([
        { speaker: 'Olivia', text: 'Bottle service up there. One day, bronco. Tonight we dance with the people.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(8, 0, 10), radius: 2.4, label: 'Neon everything',
    action: async () => {
      await dialogue.play([
        { speaker: 'Christian', text: 'Miami runs on three things: neon, bass, and the complete refusal to sleep.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(12, 0, -8), radius: 2.4, label: 'Watch the crowd',
    action: async () => {
      await dialogue.play([
        { speaker: 'Christian', text: 'It is 3am energy in here and the night is young. The Philly fam does not mess around.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-13.4, 0, 2), radius: 2.4, label: 'Feel the lasers',
    action: async () => {
      await dialogue.play([
        { speaker: 'Olivia', text: 'Careful bronco — you stare into the lasers, the lasers stare back.' },
      ]);
    },
  });
interactions.add({
    pos: new THREE.Vector3(13.4, 0, 2), radius: 1.5, label: 'Order a drink',
    action: async () => {
      await dialogue.play([
        { speaker: 'Olivia', text: 'One water please. Hydration is the whole game at Eleven.' },
        { speaker: 'Tre', text: 'Bartender knows us by name now. That might not be good.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-15, 0, 10), radius: 2.3, label: 'The kitchen pass',
    action: async () => {
      await dialogue.play([
        { speaker: 'Christian', text: 'A club kitchen. At 4am they serve actual food. Steak. In a nightclub. Miami does not believe in categories.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(0, 0, 12), radius: 2.3, label: 'The bathrooms line',
    action: async () => {
      await dialogue.play([
        { speaker: 'Olivia', text: 'The bathroom line at E11EVEN is its own ecosystem. Friendships form. Marriages end. Time works differently here.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(15, 0, -2), radius: 2.3, label: 'The DJ booth',
    action: async () => {
      await dialogue.play([
        { speaker: 'Christian', text: 'The booth at E11EVEN. This man has watched more sunrises than a fisherman. None of them on purpose.' },
      ]);
    },
  });

  // player dance control: press 1-4 for moves (wave / sway / pump / spin)
  window.__danceMoveT = 0;
  window.__danceMove = -1;
  const dmKeys = (e) => {
    const n = { '1': 0, '2': 1, '3': 2, '4': 3 }[e.key];
    if (n !== undefined) { window.__danceMove = n; window.__danceMoveT = performance.now(); }
  };
  window.addEventListener('keydown', dmKeys);

  window.__sceneHint = 'WASD — dance floor · 1/2/3/4 — dance moves · drag — camera';

  // touch dance-move buttons — keyboard 1-4 is dead on phones
  const moveBtns = [];
  if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
    const moves = [['wave', 0], ['sway', 1], ['pump', 2], ['spin', 3]];
    moves.forEach(([label, n], i) => {
      const b = document.createElement('div');
      moveBtns.push(b);
      b.className = 'scene-dom-extra';
      b.style.cssText = 'position:fixed;bottom:180px;right:' + (14 + i * 62) + 'px;width:56px;height:40px;border-radius:12px;background:rgba(224,48,138,.55);border:1.5px solid rgba(255,255,255,.35);color:#fff;font-size:12px;display:flex;align-items:center;justify-content:center;z-index:40;touch-action:none;user-select:none;font-family:Arial,sans-serif';
      b.textContent = label;
      b.addEventListener('touchstart', (e) => {
        window.__danceMove = n; window.__danceMoveT = performance.now();
        b.style.background = 'rgba(255,214,99,.7)';
        setTimeout(() => { b.style.background = 'rgba(224,48,138,.55)'; }, 350);
        e.preventDefault();
      }, { passive: false });
      document.body.appendChild(b);
    });
  }
  setTimeout(() => phoneText('Stacy ❤️', 'come home. the flight is two hours. you can still make the monument. come home'), 19000);
  // aerial hoop performer — the cirque signature E11EVEN is famous for.
  // a ring hung from the ceiling slowly rotating, with a posed silhouette inside
  const aerialHoop = new THREE.Group();
  const hoopRing = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.045, 8, 28), new THREE.MeshStandardMaterial({ color: 0xd0d0e0, metalness: 0.8, roughness: 0.3 }));
  aerialHoop.add(hoopRing);
  const aerialist = makePerson({ top: 0xff40c0, bottom: 0x301040, hair: 0x201018, skin: 0xd0a080, party: true });
  aerialist.group.scale.setScalar(0.9);
  aerialist.group.position.set(0, -0.15, 0);
  aerialist.group.rotation.z = 0.5;
  aerialHoop.add(aerialist.group);
  // suspension lines up into the dark ceiling
  const ropeMat = mat(0x505060);
  for (const rx of [-0.14, 0.14]) {
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 4.2, 4), ropeMat);
    rope.position.set(rx, 2.95, 0);
    aerialHoop.add(rope);
  }
  aerialHoop.position.set(-7.5, 3.1, -4);
  scene.add(aerialHoop);
  // second hoop on the other side for balance
  const hoop2 = aerialHoop.clone();
  hoop2.position.set(7.5, 3.4, -5.5);
  scene.add(hoop2);

  // confetti drops — E11EVEN blasts confetti over the crowd at peak moments.
  // a rolling burst every ~14s from above the dance floor
  const burstColors = [0xff40c0, 0x40c0ff, 0xffe040, 0x60ff80, 0xff8040];
  const burstPieces = [];
  const burstGeo = new THREE.PlaneGeometry(0.09, 0.06);
  function burstDrop() {
    for (let i = 0; i < 40; i++) {
      const cm = new THREE.Mesh(burstGeo, new THREE.MeshBasicMaterial({ color: burstColors[i % burstColors.length], side: THREE.DoubleSide }));
      cm.position.set((Math.random() - 0.5) * 8, 6.2 + Math.random(), -4 + (Math.random() - 0.5) * 6);
      cm.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      scene.add(cm);
      burstPieces.push({ m: cm, vy: -(0.5 + Math.random() * 0.6), vx: (Math.random() - 0.5) * 0.5, vz: (Math.random() - 0.5) * 0.5, spin: 2 + Math.random() * 4, life: 9 });
    }
  }
  let burstT = 6;

  setObjective('E11EVEN Miami — hit the dance floor, dance moves on the buttons.');
  return {
    update(dt) {
      window.__sceneHooks = { interactions, player, christian: olivia, self: this };
      t += dt;
      // aerial hoops sway + rotate slowly like real circus rigging
      aerialHoop.rotation.y += dt * 0.35;
      aerialHoop.rotation.z = Math.sin(t * 0.5) * 0.09;
      hoop2.rotation.y -= dt * 0.28;
      hoop2.rotation.z = Math.sin(t * 0.42 + 2) * 0.08;
      // confetti lifecycle: flutter down, fade out at the floor, then the next drop
      burstT -= dt;
      if (burstT <= 0) { burstDrop(); burstT = 14; }
      for (let i = burstPieces.length - 1; i >= 0; i--) {
        const c = burstPieces[i];
        c.life -= dt;
        c.m.position.y += c.vy * dt;
        c.m.position.x += c.vx * dt + Math.sin(t * 3 + i) * dt * 0.35;
        c.m.position.z += c.vz * dt;
        c.m.rotation.x += c.spin * dt;
        c.m.rotation.z += c.spin * 0.7 * dt;
        if (c.m.position.y < 0.03 || c.life <= 0) {
          scene.remove(c.m);
          burstPieces.splice(i, 1);
        }
      }

      // the player controls olivia — wasd/joystick walks her around the club
      player.update(dt);
      // sparklers flicker in waves — bottle service runs all night
      for (const sk of (window.__e11sparklers || [])) {
        const cyc2 = (t + sk.off) % 6;
        sk.grp.visible = cyc2 < 1.4;
        if (sk.grp.visible) {
          sk.grp.rotation.y += dt * 4;
          sk.grp.scale.setScalar(0.7 + Math.abs(Math.sin(t * 9 + sk.off)) * 0.5);
        }
      }
      if (typeof chatter !== 'undefined') chatter.update(dt);
      // ambient crowd murmur under the music
      if (!this._amb) { try { this._amb = positionalLoop({ type: 'noise', freq: 260, x: 0, z: 0, maxDist: 30, gain: 0.05, rate: 4 }); } catch {} }
      if (this._amb) this._amb.update(player.person.group.position.x, player.person.group.position.z);
      // interaction prompts (bar etc.)
      const nearI = interactions.nearest(olivia.group.position);
      const promptEl = document.getElementById('interact-prompt');
      if (nearI && !player.frozen) {
        promptEl.textContent = 'E — ' + nearI.label;
        promptEl.classList.remove('hidden');
      } else if (promptEl) {
        promptEl.classList.add('hidden');
      }
      if (nearI && !player.frozen && input.consumeInteract()) nearI.action();
      // dance-off game logic — match the prompted move inside the window
      if (doff.cooldown > 0) doff.cooldown -= dt;
      if (doff.active) {
        if (!this._doffUi) {
          const ui = document.createElement('div');
          ui.className = 'scene-dom-extra';
          ui.style.cssText = 'position:fixed;top:32%;left:50%;transform:translate(-50%,-50%);font-size:44px;font-weight:bold;color:#fff;text-shadow:0 0 24px #ff2a68,0 2px 8px #000;z-index:45;pointer-events:none;font-family:Arial,sans-serif;text-align:center';
          document.body.appendChild(ui);
          this._doffUi = ui;
          // timing ring — shrinks as the hit window closes, the rhythm-game tell
          const ring = document.createElement('div');
          ring.className = 'scene-dom-extra';
          ring.style.cssText = 'position:fixed;top:32%;left:50%;transform:translate(-50%,-50%);width:120px;height:120px;border:4px solid #ffd663;border-radius:50%;z-index:44;pointer-events:none;box-shadow:0 0 18px rgba(255,214,99,.5)';
          document.body.appendChild(ring);
          this._doffRing = ring;
        }
        const now = performance.now();
        if (doff.need < 0 && doff.round < 12) {
          doff.need = Math.floor(Math.random() * 4);
          doff.windowLen = Math.max(950, 1500 - doff.round * 45);
          doff.windowEnd = now + doff.windowLen;
          this._doffUi.textContent = MOVES[doff.need].toUpperCase() + '!';
          this._doffUi.style.opacity = '1';
          showObjective((doff.round + 1) + '/12 — ' + MOVES[doff.need].toUpperCase() + '!', 1600);
        } else if (doff.need >= 0) {
          // ring closes in on the move text — hit when it's tight
          if (this._doffRing) {
            const frac = Math.max(0, (doff.windowEnd - now) / (doff.windowLen || 1500));
            const sz = 70 + frac * 130;
            this._doffRing.style.width = sz + 'px';
            this._doffRing.style.height = sz + 'px';
            this._doffRing.style.transform = 'translate(-50%,-50%)';
            this._doffRing.style.opacity = '0.95';
            this._doffRing.style.marginLeft = '0px';
            this._doffRing.style.left = '50%';
            this._doffRing.style.top = '32%';
          }
          const pressed = window.__danceMoveT > (doff._lastPress || 0);
          if (pressed) {
            doff._lastPress = window.__danceMoveT;
            if (window.__danceMove === doff.need) {
              doff.hits++;
              this._doffUi.textContent = '✓';
              this._doffUi.style.color = '#7dff9a';
              setTimeout(() => { if (this._doffUi) this._doffUi.style.color = '#fff'; }, 250);
            } else {
              this._doffUi.textContent = '✗';
              this._doffUi.style.color = '#ff5a5a';
              setTimeout(() => { if (this._doffUi) this._doffUi.style.color = '#fff'; }, 250);
            }
            doff.need = -1;
            doff.round++;
          } else if (now > doff.windowEnd) {
            doff.need = -1;
            doff.round++;
          }
        } else if (this._doffRing) {
          this._doffRing.style.opacity = '0';
        }
        if (doff.round >= 12 && doff.need < 0) {
          doff.active = false;
          if (this._doffUi) { this._doffUi.remove(); this._doffUi = null; }
          if (this._doffRing) { this._doffRing.remove(); this._doffRing = null; }
          const h = doff.hits;
          player.frozen = true;
          dialogue.play(h >= 9
            ? [{ speaker: 'Olivia', text: 'BRONCO. ' + h + ' of 12. The floor is yours. Even the lasers stopped to watch.' }, { speaker: 'Tre', text: 'Philly fam has officially adopted him. There is no paperwork. It just happens.' }]
            : h >= 5
              ? [{ speaker: 'Olivia', text: h + ' of 12 — respectable! Miami respects effort almost as much as it respects neon.' }]
              : [{ speaker: 'Olivia', text: h + ' of 12. Okay bronco. We drill at the swap. Again — feel the bass, BE the bass.' }]).then(() => { player.frozen = false; });
          if (h >= 9) try { localStorage.setItem('cp-done-miami', '1'); } catch {}
          setObjective('E11EVEN — dance-off at the floor, explore the club, find the vintage camera');
        }
      }
      // dance-move buttons are contextual: only on/near the floor, never over dialogue
      {
        const fd = Math.hypot(olivia.group.position.x, olivia.group.position.z + 4.5);
        const showBtns = fd < 7 && !dialogue.active;
        for (const mb of moveBtns) mb.style.display = showBtns ? 'flex' : 'none';
      }
      // the stage is a raised platform: ramp her up inside its circle
      const sd = Math.hypot(olivia.group.position.x, olivia.group.position.z + 4.5);
      const groundY = sd < 2.8 ? 0.55 : 0;
      if (player.grounded) olivia.group.position.y += (groundY - olivia.group.position.y) * Math.min(1, dt * 12);
      const spd = Math.hypot(player.vel.x, player.vel.z);
      // custom choreography whenever she isn't walking — this is her night
      if (spd < 0.4 && player.grounded) {
        const mv = (window.__danceMove >= 0 && performance.now() - window.__danceMoveT < 4000) ? window.__danceMove : Math.floor(t / 2.6) % 4;
        if (mv === 0) {
          // rave hands: arms alternating overhead
          olivia.armL.rotation.x = Math.PI * 0.9 + Math.sin(t * 8) * 0.5;
          olivia.armR.rotation.x = Math.PI * 0.9 - Math.sin(t * 8) * 0.5;
          olivia.armL.rotation.z = 0.4; olivia.armR.rotation.z = -0.4;
          olivia.group.rotation.z = Math.sin(t * 8) * 0.04;
          olivia.group.position.y = groundY + Math.abs(Math.sin(t * 5)) * 0.1;
        } else if (mv === 1) {
          // hip sway, arms out wide
          olivia.armL.rotation.x = 0.3; olivia.armR.rotation.x = 0.3;
          olivia.armL.rotation.z = 1.3 + Math.sin(t * 4) * 0.35;
          olivia.armR.rotation.z = -1.3 + Math.sin(t * 4) * 0.35;
          olivia.group.rotation.z = Math.sin(t * 4) * 0.09;
          olivia.group.position.y = groundY + Math.abs(Math.sin(t * 4)) * 0.05;
        } else if (mv === 2) {
          // bass-face pump: fast deep bounces, fists pumping down
          olivia.armL.rotation.x = 2.2 + Math.sin(t * 10) * 0.6;
          olivia.armR.rotation.x = 2.2 + Math.sin(t * 10) * 0.6;
          olivia.armL.rotation.z = 0.2; olivia.armR.rotation.z = -0.2;
          olivia.group.position.y = groundY + Math.abs(Math.sin(t * 10)) * 0.16;
          olivia.group.rotation.z = 0;
        } else {
          // spin burst, arms in a T
          olivia.armL.rotation.z = 1.5; olivia.armR.rotation.z = -1.5;
          olivia.armL.rotation.x = 0; olivia.armR.rotation.x = 0;
          olivia.group.rotation.y += dt * 7;
          olivia.group.rotation.z = 0;
          olivia.group.position.y = groundY + Math.abs(Math.sin(t * 6)) * 0.06;
        }
      } else {
        olivia.armL.rotation.z = 0; olivia.armR.rotation.z = 0;
        olivia.group.rotation.z = 0;
      }

      // fam cheers bouncing
      fam.forEach((f) => {
        f.p.group.position.y = Math.abs(Math.sin(t * 4 + f.phase)) * 0.18;
        f.p.animateWalk(dt, 1.4);
      });

      // dj nods with the beat
      djChar.group.position.y = 0.55 + Math.abs(Math.sin(t * 3.6)) * 0.05;
      djChar.animateWalk(dt, 0.8);
      // haze shafts sway
      for (let i = 0; i < shafts.length; i++) {
        shafts[i].rotation.z = Math.sin(t * 0.9 + i * 1.7) * 0.28;
        shafts[i].rotation.x = Math.cos(t * 0.7 + i) * 0.18;
      }
      // crowd dancing
      for (const c of crowd) {
        c.p.group.position.y = Math.abs(Math.sin(t * c.rate * 2 + c.phase)) * 0.12;
        c.p.group.rotation.y += Math.sin(t * c.rate + c.phase) * dt * 0.8;
        c.p.animateWalk(dt, 1.2);
        // dance variety: ravers pump arms overhead, swayers lean side to side
        if (c.armsUp) {
          const pump = Math.sin(t * c.rate * 2.4 + c.phase) * 0.35;
          c.p.armL.rotation.x = -2.6 + pump;
          c.p.armR.rotation.x = -2.6 - pump;
          c.p.armL.rotation.z = 0.5;
          c.p.armR.rotation.z = -0.5;
        } else if (c.sway) {
          c.p.armL.rotation.x = -1.4 + Math.sin(t * c.rate + c.phase) * 0.4;
          c.p.armR.rotation.x = -1.4 - Math.sin(t * c.rate + c.phase) * 0.4;
        }
      }



      // lasers sweep
      for (let i = 0; i < lasers.length; i++) {
        lasers[i].rotation.z = Math.sin(t * 0.9 + i * 0.8) * 0.7;
        lasers[i].material.opacity = 0.35 + Math.sin(t * 4 + i) * 0.2;
      }

      // moving head spotlights sweep the floor
      for (const h of heads) {
        h.sp.target.position.x = Math.sin(t * 1.3 + h.phase) * 9;
        h.sp.target.position.z = 2 + Math.cos(t * 0.8 + h.phase) * 6;
        h.sp.intensity = 45 + Math.sin(t * 6 + h.phase) * 20;
      }

      const __nowMs = performance.now();
      if (window.__texLast && __nowMs - window.__texLast < 66) { /* throttle texture upload */ } else {
      window.__texLast = __nowMs;
      // LED wall visualizer bars
      ledCtx.fillStyle = '#0a0612';
      ledCtx.fillRect(0, 0, 256, 96);
      for (let b = 0; b < 32; b++) {
        const hgt = 20 + Math.abs(Math.sin(t * 5 + b * 0.9)) * 60 * Math.random() * 0.3 + Math.abs(Math.sin(t * 2.2 + b)) * 40;
        const hue = (t * 0.15 + b / 32) % 1;
        ledCtx.fillStyle = `hsl(${hue * 360},90%,55%)`;
        ledCtx.fillRect(b * 8, 96 - hgt, 6, hgt);
      }
      ledTex.needsUpdate = true;
      }

      // confetti drifts down, swirls
      const pos = confetti.geometry.attributes.position;
      for (let i = 0; i < confettiCount; i++) {
        pos.array[i * 3 + 1] -= dt * (0.5 + (i % 5) * 0.12);
        pos.array[i * 3] += Math.sin(t * 2 + i) * dt * 0.4;
        if (pos.array[i * 3 + 1] < 0) pos.array[i * 3 + 1] = 8;
      }
      pos.needsUpdate = true;

      // third-person follow — you ARE olivia on the floor now
      followCam.update(dt, olivia.group.position);
    },
    dispose() {},
  };
}
