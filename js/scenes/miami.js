import * as THREE from 'three';
import { batchClubMeshes, clubDancer, clubControls, clearClubView } from './echostage.js';
import { surface } from '../engine/finish.js';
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
  scene.add(new THREE.AmbientLight(0xba92df, 1.35));
  for (const [x, color] of [[-6, 0xff4586], [6, 0x37beff]]) {
    const wash = new THREE.PointLight(color, 62, 19, 1.55);
    wash.position.set(x, 4.4, -1);
    scene.add(wash);
  }
  const fittings = new THREE.Group();
  scene.add(fittings);
  function panel(w, h, depth, x, y, z, material) {
    const piece = new THREE.Mesh(new THREE.BoxGeometry(w, h, depth), material);
    piece.position.set(x, y, z);
    fittings.add(piece);
    return piece;
  }

  const mat = (c) => new THREE.MeshLambertMaterial({ color: c });
  const glow = (c) => new THREE.MeshBasicMaterial({ color: c });

  const rose = glow(0xff388c), blue = glow(0x4ad6ff), brass = mat(0xc7915d);
  // Brass-edged wall panels frame the stage like a stepped Art Deco proscenium.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const x = side * (8.23 + 0.57 * i);
      const h = 6 - i * 0.55;
      panel(0.49, h, 0.24, x, h / 2, -10.46, mat(0x392a54));
      panel(0.045, h, 0.06, x - side * 0.2, h / 2, -10.31, brass);
      panel(0.5, 0.08, 0.26, x, h, -10.46, i % 2 ? blue : rose);
    }
    for (let i = 0; i < 12; i++) {
      const z = -9.9 + i * 1.8;
      panel(0.1, 6.8, 0.08, side * 14.72, 3.4, z, brass);
      panel(0.12, 2.3, 0.05, side * 14.7, 2, z + 0.14, side > 0 ? blue : rose);
    }
  }

  // Polished stone apron and dark lacquer dance floor.
  const floor = new THREE.Mesh(new THREE.BoxGeometry(30, 0.2, 22), new THREE.MeshStandardMaterial({ color: 0x726082, map: surface('terrazzo_tiles', 10, 7), roughness: 0.35, metalness: 0.18 }));
  floor.position.y = -0.1;
  floor.receiveShadow = true;
  scene.add(floor);
  // dark inset dance-floor panel with a thin neon border — no tile grid,
  // the real club floor is glossy black that mirrors the lights
  const inset = new THREE.Mesh(new THREE.BoxGeometry(15, 0.05, 9.5), new THREE.MeshStandardMaterial({ color: 0x4d345d, map: surface('wood_floor', 4.5, 3), roughness: 0.28, metalness: 0.18 }));
  inset.position.set(0, -0.019, 1.5);
  scene.add(inset);
  const borderMat = new THREE.MeshBasicMaterial({ color: 0xff2a8a });
  for (const [bw, bd, bx, bz] of [[15, 0.06, 0, -3.25], [15, 0.06, 0, 6.25], [0.06, 9.5, -7.5, 1.5], [0.06, 9.5, 7.5, 1.5]]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.05, bd), borderMat);
    strip.position.set(bx, 0, bz);
    fittings.add(strip);
  }
  inset.receiveShadow = true;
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

  // A Miami sunset cut into horizontal LED bands. Draw the artwork once and
  // animate only the light level. The floor uses a softened vertical reflection.
  const mural = document.createElement('canvas');
  mural.width = 1024; mural.height = 320;
  const ctx = mural.getContext('2d');
  const sky = ctx.createLinearGradient(0, 0, 0, 320);
  sky.addColorStop(0, '#160939');
  sky.addColorStop(0.47, '#8032ba');
  sky.addColorStop(0.79, '#f14395');
  sky.addColorStop(1, '#221249');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1024, 320);
  ctx.save();
  ctx.beginPath();
  ctx.arc(512, 166, 147, 0, Math.PI * 2);
  ctx.clip();
  const sun = ctx.createLinearGradient(0, 20, 0, 260);
  sun.addColorStop(0, '#fffbb1');
  sun.addColorStop(0.5, '#ff9a61');
  sun.addColorStop(1, '#ff297d');
  ctx.fillStyle = sun;
  for (let i = 0; i < 17; i++) ctx.fillRect(350, i * 18, 324, Math.min(18, 24 - i));
  ctx.restore();
  for (let x = 0; x < 1024; x += 16) {
    const y = 249 - Math.abs(Math.cos(x * 0.15)) * (Math.abs(x - 512) / 6 + 14);
    ctx.fillStyle = '#180f36';
    ctx.fillRect(x, y, 17, 320 - y);
    ctx.fillStyle = '#ffbe86';
    for (let w = 0; w < 4; w++) ctx.fillRect(x + 3, y + 5 + w * 8, 5, 2);
  }
  for (const x of [50, 169, 288, 744, 900, 1000]) {
    ctx.save();
    ctx.translate(x, 310);
    ctx.scale(x > 512 ? -1 : 1, 1);
    ctx.rotate(Math.cos(x) * 0.13);
    const height = 210 + 33 * Math.sin(x);
    ctx.strokeStyle = ctx.fillStyle = '#0e0827';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-8, -120, 18, -height);
    ctx.stroke();
    ctx.translate(18, -height);
    for (let i = 0; i < 10; i++) {
      ctx.rotate(Math.PI * 0.2);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(38, -35, 90, 19);
      ctx.quadraticCurveTo(42, 0, 0, 0);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.fillStyle = '#150f32';
  ctx.fillRect(0, 262, 1024, 58);
  ctx.strokeStyle = '#48c8ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = -500; x < 1600; x += 60) {
    ctx.moveTo(512 + (x - 512) * 0.45, 262);
    ctx.lineTo(x, 320);
  }
  for (const y of [262, 268, 277, 291, 313]) {
    ctx.moveTo(0, y); ctx.lineTo(1024, y);
  }
  ctx.stroke();
  const wallMap = new THREE.CanvasTexture(mural);
  wallMap.colorSpace = THREE.SRGBColorSpace;
  const ledWall = new THREE.Mesh(new THREE.PlaneGeometry(16, 5), new THREE.MeshBasicMaterial({ map: wallMap }));
  ledWall.position.set(0, 3.15, -10.7);
  scene.add(ledWall);
  // The two video walls wrap the sides of the performance area.
  for (const side of [-1,1]) {
    const wing = ledWall.clone();
    wing.scale.set(.39,.88,1);
    wing.rotation.y = -side*.71;
    wing.position.set(side*10.39,3.15,-8.62);
    scene.add(wing);
  }
  const reflected = document.createElement('canvas');
  reflected.width = 256; reflected.height = 128;
  const reflection = reflected.getContext('2d');
  reflection.filter = 'blur(5px)';
  reflection.drawImage(mural, 0, 0, 256, 128);
  const falloff = reflection.createLinearGradient(0, 0, 0, 128);
  falloff.addColorStop(0, 'transparent');
  falloff.addColorStop(1, 'white');
  reflection.globalCompositeOperation = 'destination-in';
  reflection.fillStyle = falloff;
  reflection.fillRect(0, 0, 256, 128);
  const reflectedMap = new THREE.CanvasTexture(reflected);
  reflectedMap.colorSpace = THREE.SRGBColorSpace;
  const sheen = new THREE.Mesh(new THREE.PlaneGeometry(15, 9.5), new THREE.MeshBasicMaterial({
    map: reflectedMap, transparent: true, depthWrite: false, side: THREE.BackSide, opacity: 0.27, blending: THREE.AdditiveBlending,
  }));
  sheen.rotation.x = Math.PI / 2;
  sheen.position.set(0, 0.009, 1.5);
  scene.add(sheen);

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
  oc.fillText('OPEN 24 HOURS', 256, 84, 470);
  const openT = new THREE.CanvasTexture(openC);
  openT.colorSpace = THREE.SRGBColorSpace;
  const openSign = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.5), new THREE.MeshBasicMaterial({ map: openT, transparent: true }));
  openSign.position.set(0, 2.65, 10.6);
  openSign.rotation.y = Math.PI;
  scene.add(openSign);
  // bottle service sparklers at the vip booths — the theatrical presentation
  const sparklers = [];
  const sparkPoints = [];
  for (let i = 0; i < 16; i++) {
    const angle = i * Math.PI / 8;
    sparkPoints.push(0, 0, 0, Math.cos(angle) * 0.16, 0.19 + Math.sin(angle) * 0.16, Math.sin(angle * 3) * 0.1);
  }
  const sparkGeometry = new THREE.BufferGeometry();
  sparkGeometry.setAttribute('position', new THREE.Float32BufferAttribute(sparkPoints, 3));
  const sparkMaterial = new THREE.LineBasicMaterial({ color: 0xffdf80, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false });
  for (const [x, z] of [[-12.2, -5.82], [12.2, -6.18], [-12.2, 2.18]]) {
    const burst = new THREE.LineSegments(sparkGeometry, sparkMaterial);
    burst.position.set(x, 0.95, z);
    scene.add(burst);
    sparklers.push({ grp: burst, off: Math.random() * 5 });
  }
  // dancer podiums — raised platforms with go-go dancers in the corners
  for (const [px2, pz2] of [[-9, -7.5], [9, -7.5]]) {
    const podium = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.0, 0.5, 12), mat(0x1a1424));
    podium.position.set(px2, 0.25, pz2);
    scene.add(podium);
    const trim = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.03, 6, 24), new THREE.MeshBasicMaterial({ color: 0xff2a8a }));
    trim.rotation.x = Math.PI / 2;
    trim.position.set(px2, 0.5, pz2);
    scene.add(trim);
    const dancer = clubDancer({ top: 0xff60c0, bottom: 0x302040, skin: 0xd8a878, hair: 0x1a1010, hairStyle: 'long' }, 0);
    dancer.position.set(px2, 0.5, pz2);
    scene.add(dancer);
    bounds.push({ minX: px2 - 1.0, maxX: px2 + 1.0, minZ: pz2 - 1.0, maxZ: pz2 + 1.0 });
  }

  // laser beams: thin emissive planes sweeping
  const lasers = [];
  const laserColors = [0x20ff80, 0xff2060, 0x20c0ff, 0xffe020];
  for (let i = 0; i < 8; i++) {
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.025, 15, 4, 1, true).translate(0, -7.5, 0), new THREE.MeshBasicMaterial({
      color: laserColors[i % 4], transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    beam.position.set(-10 + i * 2.8, 6.5, -7);
    beam.rotation.z = 0.5 - i * 0.14;
    beam.rotation.order = 'YXZ';
    beam.rotation.x = -1.31;
    scene.add(beam);
    lasers.push(beam);
  }

  // moving head spotlights on truss
  const truss = new THREE.Mesh(new THREE.BoxGeometry(24, 0.25, 0.25), mat(0x2a2a32));
  truss.position.set(0, 6.4, -2);
  fittings.add(truss);
  const heads = [];
  const spotColors = [0xff2a8a, 0x20c0ff, 0x9a40ff, 0x20ff80];
  for (let i = 0; i < 4; i++) {
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.35, 0.3), mat(0x1a1a22));
    head.position.set(-9 + i * 6, 6.1, -2);
    fittings.add(head);
    panel(0.26, 0.04, 0.26, head.position.x, 5.92, -2, glow(spotColors[i]));
    if (window.__lowPower || i === 0 || i === 3) continue;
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
  fittings.add(bar);
  bounds.push({ minX: 13.1, maxX: 14.5, minZ: -3, maxZ: 7 });
  const barGlow = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.15, 10), glow(0x20c0ff));
  barGlow.position.set(13.15, 0.2, 2);
  fittings.add(barGlow);
  // bottles shelf glow
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.2, 8), mat(0x0c0a14));
  shelf.position.set(14.8, 2.4, 2);
  fittings.add(shelf);
  panel(1.4, 0.08, 10.1, 13.8, 1.1, 2, brass);
  for (const y of [1.37, 2.27]) {
    panel(0.48, 0.07, 8, 14.42, y, 2, brass);
    panel(0.03, 0.035, 8, 14.16, y, 2, blue);
  }
  for (let b = 0; b < 14; b++) {
    const bot = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.35, 6), glow([0xff9040, 0x40ff90, 0xff4090, 0x4090ff][b % 4]));
    bot.position.set(14.38, 1.6 + Math.floor(b / 7) * 0.9, -1 + (b % 7) * 1.0);
    fittings.add(bot);
    panel(0.06, 0.14, 0.06, 14.38, bot.position.y + 0.23, bot.position.z, bot.material);
    panel(0.015, 0.12, 0.1, 14.32, bot.position.y, bot.position.z, mat(0xfcdeb1));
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
  const dancers = looks.map((look, i) => clubDancer({ ...look, outfit: 'tee' }, i % 3));
  const dancersOnFloor = window.__lowPower ? 22 : 38;
  for (let i = 0; i < dancersOnFloor; i++) {
    const group = dancers[i % dancers.length].clone();
    const a = i*2.4;
    const row = i%3;
    const rx = Math.cos(a)*(4.7+row*1.52), rz = Math.sin(a)*(2.9+row*1.2)+1.4;
    if (Math.abs(rx)<1.7 || Math.hypot(rx,rz+4.5)<3.15) continue;
    group.position.set(rx, 0, rz);
    group.rotation.y = Math.atan2(rx - 0, rz - (-4.5)) + Math.PI + (Math.random() - 0.5) * 0.4;
    scene.add(group);
    crowd.push({ group, phase: Math.random() * 6.28, rate: 1.6 + Math.random() * 1.2 });
  }

  // confetti particles floating down constantly
  const confettiCount = window.__lowPower ? 130 : 300;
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

  // olivia on the stage — the reward dance
  const olivia = makePerson({ photo: faces.olivia, outfit: 'dress', top: 0xff2a8a, bottom: 0x1a1a22, hair: 0x16100e, hairStyle: 'long', skin: 0xe8c098, name: 'Olivia', ...playerIdentity(faces) });
  olivia.group.position.set(0, 0, 2.5);
  olivia.group.rotation.y = window.__playerFacing = Math.PI;
  scene.add(olivia.group);

  // the philly fam cheering at the front of the stage
  const famLooks = [
    { top: 0x3a5a8a, bottom: 0x2c2c34, skin: 0xe8c098, hair: 0x3a2a1a, hairStyle: 'short' },
    { top: 0xd07ac0, bottom: 0x222230, skin: 0xd8a878, hair: 0x5a3a1a, hairStyle: 'bun' },
    { top: 0x50a060, bottom: 0x2c2c34, skin: 0xb87a50, hair: 0x111111, hairStyle: 'curly' },
  ];
  const fam = [];
  famLooks.forEach((look, i) => {
    const group = clubDancer(look, i);
    group.position.set(-3.6 + i * 3.6, 0, i === 1 ? -2.2 : -1.2);
    group.rotation.y = i === 1 ? Math.PI : -Math.sign(group.position.x) * 0.8;
    scene.add(group);
    fam.push({ group, phase: i, y: i === 1 ? 0.55 : 0 });
  });

  const chatter = makeChatter(scene, crowd, ['🎵','💃','🕺','🍹','✨']);
  const player = new PlayerController(olivia, input, bounds);
  const followCam = new FollowCam(camera);
  followCam.setRoom(-14.5, 14.5, -10.5, 10.5, 3.85);
  followCam.snap(olivia.group.position, olivia.group.rotation.y);
  camera.position.copy(followCam.pos);
  camera.lookAt(0, 1.8, 2.5);

  let disposed = false, intro = true;
  const introTimer = setTimeout(async () => {
    if (disposed) return;
    await dialogue.play([
      { speaker: 'Olivia', text: 'Eleven. Miami. Every tooth clean, the whole philly fam here — this is the best night of my life.' },
      { speaker: 'The Fam', text: 'OLIVIA! OLIVIA! OLIVIA!' },
    ]);
    if (disposed) return;
    intro = false;
    try { localStorage.setItem('cp-done-miami', '1'); } catch {}
    showObjective('🎉 You did it — Olivia dances at E11EVEN. Carty Party: A MoCo Holiday — bonus scene complete!', 3200);
  }, 700);

  let t = 0;
  // --- E11EVEN signature: the mezzanine. A balcony level wraps the side and
  // back walls with railings and vip silhouettes looking down at the stage ---
  const mezzMat = new THREE.MeshStandardMaterial({ color: 0x2c2644, roughness: 0.75, metalness: 0.05 });
  const railMat = new THREE.MeshBasicMaterial({ color: 0xff2a8a });
  function mezzanine(len, x, z, ry) {
    const grp = new THREE.Group();
    grp.position.set(x, 1.1, z);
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
    // Keep guests above the rail, facing the floor.
    let seat = 0;
    for (let vx = -len / 2 + 1.6; vx < len / 2 - 0.6; vx += window.__lowPower ? 4.5 : 2.9) {
      const vip = dancers[seat++ % dancers.length].clone();
      vip.position.set(vx, 3.42, 0.55 + Math.random() * 0.32);
      vip.rotation.y = (Math.random() - 0.5) * 0.6;
      grp.add(vip);
    }
    scene.add(grp);
  }
  mezzanine(25, 0, 9.6, Math.PI);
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
  if (!window.__lowPower) {
    scene.add(stageSpot);
    scene.add(stageSpot.target);
  }
  bounds.push({ minX: 0.84, maxX: 0.96, minZ: -4.56, maxZ: -4.44, tall: true });
  scene.add(stage);

  // The Halo installation has radial blades suspended over the round stage.
  // Instance the LED slats so the traveling wave costs one draw per pass.
  const halo = new THREE.InstancedMesh(new THREE.BoxGeometry(.103,.083,2.63),
    new THREE.MeshBasicMaterial(),64);
  halo.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  halo.position.set(0,5.65,-4.5);
  halo.frustumCulled=false;
  scene.add(halo);
  const slat = new THREE.Object3D();
  const hue = new THREE.Color();
  for(const radius of [1.41,2.55,4.15]) {
    const frame = new THREE.Mesh(new THREE.TorusGeometry(radius,.08,6,80),mat(0x443748));
    frame.rotation.x = Math.PI/2;
    frame.position.set(0,6.08,-4.5);
    fittings.add(frame);
  }
  function lightHalo(t) {
    for(let i=0;i<halo.count;i++) {
      const angle = i*Math.PI/32;
      const wave = Math.sin(4*angle-t*3.6);
      slat.rotation.set(wave*.29,angle,0,'YXZ');
      slat.position.set(2.8*Math.sin(angle),wave*.14,2.8*Math.cos(angle));
      slat.updateMatrix();
      halo.setMatrixAt(i,slat.matrix);
      hue.setHSL(.79+wave*.17,.92,.51).multiplyScalar(1.9+.84*Math.sin(angle*7+t*4));
      halo.setColorAt(i,hue);
    }
    halo.instanceMatrix.needsUpdate = halo.instanceColor.needsUpdate = true;
  }
  lightHalo(0);

  // --- realism pass: ceiling, truss rigs, VIP booths, bottle service, DJ booth ---
  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(30.5, 0.3, 22.5), mat(0x060510));
  ceiling.position.y = 7;
  scene.add(ceiling);
  // truss bars crisscrossing the ceiling with light cans
  const trussMat = new THREE.MeshLambertMaterial({ color: 0x1a1a22 });
  for (const tz of [-7, -3, 1, 5]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(26, 0.22, 0.22), trussMat);
    bar.position.set(0, 6.6, tz);
    fittings.add(bar);
    for (const cx of [-10, -5, 0, 5, 10]) {
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.42, 8), mat(0x22222c));
      can.position.set(cx, 6.35, tz);
      fittings.add(can);
      panel(0.22, 0.035, 0.22, cx, 6.13, tz, cx % 10 ? blue : rose);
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
    // Vertical channels and a brass toe kick on each banquette.
    for (let i = -6; i <= 6; i++) {
      const channel = new THREE.Mesh(new THREE.CylinderGeometry(0.117, 0.117, 0.53, 8), mat(0x952351));
      channel.position.set(i * 0.24, 0.92, -0.29);
      grp.add(channel);
    }
    const toe = new THREE.Mesh(new THREE.BoxGeometry(3.21, 0.065, 1.12), brass);
    toe.position.y = 0.08;
    grp.add(toe);
    fittings.add(grp);
    bounds.push({ minX: x - 1.7, maxX: x + 1.7, minZ: z - 1.62, maxZ: z + 1.62 });
  }
  vipBooth(-13.2, -6, Math.PI / 2);
  vipBooth(-13.2, 2, Math.PI / 2);
  vipBooth(13.2, -6, -Math.PI / 2);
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
  panel(3.6, 0.55, 2.35, 0, 0.275, -9.15, mat(0x281a44));
  panel(3.58, 0.045, 0.06, 0, 0.48, -7.97, rose);
  for (let i = -3; i <= 3; i++) {
    panel(0.026, 0.03, 0.36, i * 0.065, 1.52, -8.6, brass);
    panel(0.044, 0.052, 0.045, i * 0.065, 1.55, -8.6 + Math.sin(i) * 0.11, blue);
  }
  fittings.add(djBooth);
  const djChar = makePerson({ skin: 0xc98d64, hair: 0x14100c, hairStyle: 'short', top: 0x101010, bottom: 0x181818, height: 1.0 });
  djChar.group.position.set(0, 0.55, -9.3);
  scene.add(djChar.group);
  const headphones = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.03, 8, 16, Math.PI), mat(0x222222));
  headphones.position.set(0, 0.55 + 1.72 * 0.95, -9.3);
  headphones.rotation.z = Math.PI;
  scene.add(headphones);
  bounds.push({ minX: -1.8, maxX: 1.8, minZ: -10.9, maxZ: -8.0 });
  // light shafts: big soft additive cones under the moving heads for haze volume
  const shafts = [];
  for (let i = 0; i < 4; i++) {
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(1.6, 6, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: [0xff2a8a, 0x20c0ff, 0x9a40ff, 0x20ff80][i], transparent: true, opacity: 0.06, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })
    );
    cone.geometry.translate(0, -3, 0);
    cone.position.set(-9 + i * 6, 5.93, -2);
    scene.add(cone);
    shafts.push(cone);
  }

  // collectibles hidden in this scene too
  const pickups = new Pickups(scene);
  const inv = inventory();
  pickups.add(makeCameraMesh(), -10, 5.5, 'camera-miami', (id) => { inv.cameras++; showObjective('📷 vintage camera for Stacy!', 2500); });
  pickups.add(makeRecordMesh(), 11.2, 5.2, 'record-miami', (id) => { inv.records++; showObjective('🎵 vinyl record — new sound unlocked!', 2500); });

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
  pass.position.set(-7.5, 0, 10.3);
  pass.rotation.y = Math.PI;
  fittings.add(pass);
  bounds.push({ minX: -8.75, maxX: -6.25, minZ: 9.9, maxZ: 11 });
  const brC = document.createElement('canvas'); brC.width = 512; brC.height = 128;
  const brx = brC.getContext('2d');
  brx.fillStyle = '#101018'; brx.fillRect(0, 0, 512, 128);
  brx.fillStyle = '#ff6ad5'; brx.font = 'bold 54px Arial'; brx.textAlign = 'center';
  brx.fillText('RESTROOMS →', 256, 82);
  const brT = new THREE.CanvasTexture(brC);
  brT.colorSpace = THREE.SRGBColorSpace;
  const brSign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.65), new THREE.MeshBasicMaterial({ map: brT }));
  brSign.position.set(4.5, 2.6, 10.7);
  brSign.rotation.y = Math.PI;
  scene.add(brSign);
}
  batchClubMeshes(fittings);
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
  e24M.position.set(14.5, 3.3, 2);
  e24M.rotation.y = -Math.PI / 2;
  scene.add(e24M);
  const doff = { active: false, round: 0, hits: 0, need: -1, remaining: 0, duration: 0 };
  window.__miamiDanceoff = doff;
  const MOVES = ['Wave', 'Sway', 'Pump', 'Spin'];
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
    pos: new THREE.Vector3(11, 0, -5.5), radius: 2.1, label: 'Bottle service',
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
    pos: new THREE.Vector3(0, 0, 0.65), radius: 3.2, label: 'DANCE-OFF!',
    action: startDance,
  });
  interactions.add({
    pos: new THREE.Vector3(-6, 0, -9.3), radius: 2.6, label: 'The visualizer wall',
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
    pos: new THREE.Vector3(-10.8, 0, 2), radius: 2.4, label: 'Feel the lasers',
    action: async () => {
      await dialogue.play([
        { speaker: 'Olivia', text: 'Careful bronco — you stare into the lasers, the lasers stare back.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(12.4, 0, 2), radius: 2, label: 'Order a drink',
    action: async () => {
      await dialogue.play([
        { speaker: 'Olivia', text: 'One water please. Hydration is the whole game at Eleven.' },
        { speaker: 'Tre', text: 'Bartender knows us by name now. That might not be good.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-7.5, 0, 9.3), radius: 2.3, label: 'The kitchen pass',
    action: async () => {
      await dialogue.play([
        { speaker: 'Christian', text: 'A club kitchen. At 4am they serve actual food. Steak. In a nightclub. Miami does not believe in categories.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(4.5, 0, 9.6), radius: 2.3, label: 'The bathrooms line',
    action: async () => {
      await dialogue.play([
        { speaker: 'Olivia', text: 'The bathroom line at E11EVEN is its own ecosystem. Friendships form. Marriages end. Time works differently here.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(0, 0, -7.4), radius: 2.3, label: 'The DJ booth',
    action: async () => {
      await dialogue.play([
        { speaker: 'Christian', text: 'The booth at E11EVEN. This man has watched more sunrises than a fisherman. None of them on purpose.' },
      ]);
    },
  });

  const objective = 'Start a dance-off at the center of the pink floor.';
  const map = document.getElementById('map-overlay');
  const paused = () => document.hidden || (map && map.style.display !== 'none');
  window.__danceMoveT = 0;
  window.__danceMove = -1;
  window.__sceneHint = 'WASD — dance floor · 1/2/3/4 — dance moves · drag — camera';

  const controlStyle = clubControls();
  const deck = document.createElement('div');
  deck.className = 'scene-dom-extra';
  deck.style.cssText = 'position:fixed;bottom:max(8px,env(safe-area-inset-bottom));right:8px;z-index:42;color:white;background:#110a24eb;border:1px solid #a45083;border-radius:16px;padding:6px;display:none;font:600 14px Arial,sans-serif;';
  deck.innerHTML = `
    <div data-round style="display:none;padding:2px 3px 9px">
      <div style="display:flex;align-items:center;justify-content:space-between">
        <div><strong data-cue style="font-size:21px"></strong><div data-result style="font-size:13px;margin-top:2px"></div></div>
        <button data-leave style="border:1px solid #87678b;color:white;background:#33243f;border-radius:12px;min-height:44px;padding:0 12px;touch-action:manipulation;cursor:pointer">Leave dance</button>
      </div>
      <div style="background:#452449;margin-top:8px"><div data-timer style="height:5px;transform-origin:left;background:#ff78b1"></div></div>
    </div>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px">
      ${MOVES.map((move, i) => `<button data-move="${i}" style="min-height:46px;min-width:0;font:bold 12px Arial;border-radius:10px;border:1px solid #bc7da8;background:#49254e;color:white;cursor:pointer;touch-action:manipulation"><span style="display:block;font-size:14px">${i + 1}</span>${move}</button>`).join('')}
    </div>`;
  document.body.appendChild(deck);
  const round = deck.querySelector('[data-round]');
  const cue = deck.querySelector('[data-cue]');
  const result = deck.querySelector('[data-result]');
  const timer = deck.querySelector('[data-timer]');
  const buttons = deck.querySelectorAll('[data-move]');
  const scales = Array.from({ length: 101 }, (_, i) => 'scaleX(' + i / 100 + ')');
  let lastScale = -1;
  function layoutDeck() {
    controlStyle.media = doff.active ? 'all' : 'not all';
    deck.classList.toggle('club-panel', doff.active);
    deck.style.width = doff.active ? 'min(94vw,380px)' : 'clamp(202px,52vw,284px)';
    deck.style.right = doff.active ? '50%' : '8px';
    deck.style.transform = doff.active ? 'translateX(50%)' : 'none';
    round.style.display = doff.active ? 'block' : 'none';
    for (const button of buttons) button.style.background = '#49254e';
  }
  layoutDeck();

  function startDance() {
    if (doff.active || intro || dialogue.active) return;
    input.consumeEscape();
    doff.active = true;
    doff.hits = doff.round = 0;
    doff.need = -1;
    doff.remaining = 0;
    setObjective('Match each move before time runs out.');
    layoutDeck();
  }
  function endDance(completed) {
    if (!doff.active) return;
    doff.active = false;
    doff.need = -1;
    layoutDeck();
    input.clear();
    setObjective(objective);
    if (!completed) return;
    const h = doff.hits;
    player.frozen = true;
    player.vel.set(0, 0, 0);
    dialogue.play(h >= 9
      ? [{ speaker: 'Olivia', text: 'BRONCO. ' + h + ' of 12. The floor is yours. Even the lasers stopped to watch.' }, { speaker: 'Tre', text: 'Philly fam has officially adopted him. There is no paperwork. It just happens.' }]
      : h >= 5
        ? [{ speaker: 'Olivia', text: h + ' of 12 — respectable! Miami respects effort almost as much as it respects neon.' }]
        : [{ speaker: 'Olivia', text: h + ' of 12. Okay bronco. We drill at the swap. Again — feel the bass, BE the bass.' }]).then(() => { player.frozen = false; });
    if (h >= 9) try { localStorage.setItem('cp-done-miami', '1'); } catch {}
    setObjective('Dance again at center floor or explore the club.');
  }
  function scoreMove(index) {
    const hit = index === doff.need;
    if (hit) doff.hits++;
    buttons[doff.need].style.background = '#49254e';
    doff.need = -1;
    doff.round++;
    doff.remaining = 0.36;
    cue.textContent = hit ? 'On beat!' : index < 0 ? 'Time up' : 'Miss';
    cue.style.color = hit ? '#79ffbc' : '#ffaac6';
    result.textContent = doff.hits + (doff.hits === 1 ? ' hit' : ' hits') + ' · ' + doff.round + ' / 12';
    timer.style.transform = scales[0];
    lastScale = -1;
  }
  function danceMove(index) {
    if (dialogue.active || intro || paused() || player.frozen) return;
    window.__danceMove = index;
    window.__danceMoveT = performance.now();
    if (doff.active && doff.need >= 0) scoreMove(index);
  }
  function dmKeys(e) {
    if (!e.repeat && /^[1-4]$/.test(e.key)) danceMove(Number(e.key) - 1);
  }
  window.addEventListener('keydown', dmKeys);
  buttons.forEach((button, i) => button.addEventListener('click', () => danceMove(i)));
  deck.querySelector('[data-leave]').addEventListener('click', () => endDance(false));
  function updateDance(dt) {
    const pos = olivia.group.position;
    if (input.consumeEscape() || Math.hypot(pos.x, pos.z - 0.65) > 6.8) {
      endDance(false);
      return;
    }
    doff.remaining -= dt;
    if (doff.need < 0) {
      if (doff.remaining > 0) return;
      if (doff.round === 12) {
        endDance(true);
        return;
      }
      doff.need = Math.floor(Math.random() * MOVES.length);
      doff.duration = 1.5 - doff.round * 0.045;
      doff.remaining = doff.duration;
      cue.textContent = (doff.need + 1) + ' · ' + MOVES[doff.need];
      cue.style.color = '#fff';
      result.textContent = 'Move ' + (doff.round + 1) + ' / 12 · ' + doff.hits + (doff.hits === 1 ? ' hit' : ' hits');
      buttons[doff.need].style.background = '#af216b';
    } else if (doff.remaining <= 0) {
      scoreMove(-1);
      return;
    }
    const scale = Math.ceil(100 * doff.remaining / doff.duration);
    if (scale !== lastScale) timer.style.transform = scales[scale];
    lastScale = scale;
  }

  const phoneTimer = setTimeout(() => phoneText('Stacy ❤️', 'come home. the flight is two hours. you can still make the monument. come home'), 19000);
  // aerial hoop performer — the cirque signature E11EVEN is famous for.
  // a ring hung from the ceiling slowly rotating, with a posed silhouette inside
  const aerialHoop = new THREE.Group();
  const hoopRing = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.045, 8, 28), new THREE.MeshStandardMaterial({ color: 0xd0d0e0, metalness: 0.8, roughness: 0.3 }));
  aerialHoop.add(hoopRing);
  const aerialist = clubDancer({ top: 0xff40c0, bottom: 0x301040, hair: 0x201018, skin: 0xd0a080 }, 0);
  aerialist.scale.setScalar(0.9);
  aerialist.position.set(0.32, -0.77, 0);
  aerialist.rotation.z = 0.5;
  aerialHoop.add(aerialist);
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
  const burst = new THREE.Points(confettiGeo.clone(), new THREE.PointsMaterial({ size: 0.12, vertexColors: true }));
  burst.geometry.setDrawRange(0, 40);
  burst.visible = false;
  scene.add(burst);
  let burstT = 6;
  const promptEl = document.getElementById('interact-prompt');
  const cameraTarget = new THREE.Vector3();
  let lastPrompt, deckVisible = false;
  setObjective(objective);
  return {
    update(dt) {
      if (window.__sceneHooks?.self !== this) window.__sceneHooks = { interactions, player, christian: olivia, self: this };
      if (paused()) return;
      t += dt;
      lightHalo(t);
      // aerial hoops sway + rotate slowly like real circus rigging
      aerialHoop.rotation.y += dt * 0.35;
      aerialHoop.rotation.z = Math.sin(t * 0.5) * 0.09;
      hoop2.rotation.y -= dt * 0.28;
      hoop2.rotation.z = Math.sin(t * 0.42 + 2) * 0.08;
      burstT -= dt;
      if (burstT <= 0) burstT = 14;
      burst.visible = burstT > 7;
      if (burst.visible) {
        const elapsed = 14 - burstT;
        const points = burst.geometry.attributes.position;
        for (let i = 0; i < 40; i++) {
          points.setXYZ(i, Math.sin(i * 8.4) * 4 + Math.sin(t + i), 6.6 - elapsed * (1 + i % 4 * 0.14), -4 + Math.cos(i * 5.3) * 3);
        }
        points.needsUpdate = true;
      }

      // the player controls olivia — wasd/joystick walks her around the club
      player.update(dt);
      // sparklers flicker in waves — bottle service runs all night
      for (const sk of sparklers) {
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
      const pos = olivia.group.position;
      pickups.update(dt, pos);
      const available = !intro && !player.frozen && !dialogue.active;
      const nearI = available && !doff.active ? interactions.nearest(pos) : null;
      if (lastPrompt !== nearI) {
        lastPrompt = nearI;
        if (nearI) promptEl.textContent = input.actionKey + ' — ' + nearI.label;
        promptEl.classList.toggle('hidden', !nearI);
      }
      if (!dialogue.active && input.consumeInteract() && nearI) nearI.action();
      if (doff.active) updateDance(dt);
      const showDeck = available && (doff.active || (Math.abs(pos.x) < 7.5 && pos.z > -7.2 && pos.z < 6.25));
      if (showDeck !== deckVisible) {
        deckVisible = showDeck;
        deck.style.display = showDeck ? 'block' : 'none';
      }
      // the stage is a raised platform: ramp her up inside its circle
      const sd = Math.hypot(olivia.group.position.x, olivia.group.position.z + 4.5);
      const groundY = THREE.MathUtils.smoothstep(3.35 - sd, 0, 0.75) * 0.55;
      if (!player.grounded && player.vy <= 0 && pos.y <= groundY) {
        player.vy = 0;
        player.grounded = true;
      }
      if (player.grounded) pos.y = groundY;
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
      for (const f of fam) {
        f.group.position.y = f.y + Math.abs(Math.sin(t * 4 + f.phase)) * 0.18;
        f.group.rotation.z = Math.sin(t * 3 + f.phase) * 0.08;
      }

      // dj nods with the beat
      djChar.group.position.y = .55;
      djChar.animateDance(t*3.6);
      // haze shafts sway
      for (let i = 0; i < shafts.length; i++) {
        shafts[i].rotation.z = Math.sin(t * 0.9 + i * 1.7) * 0.28;
        shafts[i].rotation.x = Math.cos(t * 0.7 + i) * 0.18;
      }
      // crowd dancing
      for (const c of crowd) {
        c.group.position.y = Math.abs(Math.sin(t * c.rate * 2 + c.phase)) * 0.12;
        c.group.rotation.y += Math.sin(t * c.rate + c.phase) * dt * 0.8;
        c.group.scale.y = .96+.04*Math.cos(t*6.3+c.phase);
        c.group.rotation.z = Math.sin(t * c.rate + c.phase) * 0.085;
      }

      // lasers sweep
      for (let i = 0; i < lasers.length; i++) {
        lasers[i].rotation.y = Math.sin(t * 0.9 + i * 0.8) * 0.7;
        lasers[i].material.opacity = 0.35 + Math.sin(t * 4 + i) * 0.2;
      }

      // moving head spotlights sweep the floor
      for (const h of heads) {
        h.sp.target.position.x = Math.sin(t * 1.3 + h.phase) * 9;
        h.sp.target.position.z = 2 + Math.cos(t * 0.8 + h.phase) * 6;
        h.sp.intensity = 45 + Math.sin(t * 6 + h.phase) * 20;
      }

      ledWall.material.color.setScalar(0.9 + Math.sin(t * 3.7) * 0.1);
      sheen.material.opacity = 0.26 + Math.sin(t * 3.7) * 0.035;

      // confetti drifts down, swirls
      const particles = confetti.geometry.attributes.position;
      for (let i = 0; i < confettiCount; i++) {
        particles.array[i * 3 + 1] -= dt * (0.5 + (i % 5) * 0.12);
        particles.array[i * 3] += Math.sin(t * 2 + i) * dt * 0.4;
        if (particles.array[i * 3 + 1] < 0) particles.array[i * 3 + 1] = 8;
      }
      particles.needsUpdate = true;

      // third-person follow — you ARE olivia on the floor now
      // Track the floor height so choreography doesn't shake the camera.
      cameraTarget.set(pos.x, player.grounded ? groundY : pos.y, pos.z);
      followCam.update(dt, cameraTarget);
      clearClubView(crowd, camera.position, pos);
      clearClubView(fam, camera.position, pos);
    },
    dispose() {
      disposed = true;
      clearTimeout(introTimer);
      clearTimeout(phoneTimer);
      deck.remove();
      controlStyle.remove();
      window.removeEventListener('keydown', dmKeys);
      delete window.__miamiDanceoff;
      delete window.__danceMove;
      delete window.__danceMoveT;
    },
  };
}
