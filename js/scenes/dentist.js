import * as THREE from 'three';
import { inventory, makeCameraMesh, makeRecordMesh } from '../engine/collectibles.js';
import { makePerson, playerIdentity } from '../engine/character.js';
import { phoneText, FollowCam, PlayerController, Interactions, showObjective, setObjective, choice , Pickups , npcFacePlayer } from '../engine/core.js';
import { sfxChime, positionalLoop } from '../engine/sfx.js';
import { carpet, paintedWall } from '../engine/textures.js';

// Dr. Fritz's dental office — unlockable location. Olivia sits in the chair
// and cleans the glunk off every tooth. Too slow and they threaten to bring
// in the OTHER Olivia. Clean them all: Miami trip with the philly fam, and
// the night ends dancing at E11EVEN.
export async function dentistScene(game) {
  const { scene, camera, input, dialogue, faces } = game;

  scene.background = new THREE.Color(0x20262e);
  scene.add(new THREE.AmbientLight(0xf0f4ff, 0.85));
  const lamp = new THREE.PointLight(0xf4faff, 18, 30);
  lamp.position.set(0, 4, 0);
  lamp.castShadow = true;
  if (window.__keyLight) window.__keyLight.castShadow = false; // this scene lights its own shadows — the baseline key casting too would double the shadow pass
  scene.add(lamp);

  const mat = (c) => new THREE.MeshLambertMaterial({ color: c });

  // room: teal walls (like Fritz's photo backdrop), floor, cabinets
  const floor = new THREE.Mesh(new THREE.BoxGeometry(14, 0.2, 10), new THREE.MeshStandardMaterial({ map: carpet('#a09c90', 4, 3), roughness: 0.9 }));
  floor.receiveShadow = true;
  scene.add(floor);
  const wallMat = new THREE.MeshStandardMaterial({ map: paintedWall('#c9bda9', 3, 1.4), roughness: 0.85 });
  // white baseboard trim — the detail that kills the minecraft look
  function baseboard(w, x, z, ry) {
    const bb = new THREE.Mesh(new THREE.BoxGeometry(w, 0.18, 0.06), mat(0xe8e4da));
    bb.position.set(x, 0.19, z);
    bb.rotation.y = ry;
    scene.add(bb);
  }
  baseboard(14, 0, -4.82, 0);
  baseboard(14, 0, 4.82, 0);
  baseboard(10, -6.82, 0, Math.PI / 2);
  baseboard(10, 6.82, 0, Math.PI / 2);
  // crown molding up top
  function crown(w, x, z, ry) {
    const cm = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, 0.05), mat(0xe8e4da));
    cm.position.set(x, 3.52, z);
    cm.rotation.y = ry;
    scene.add(cm);
  }
  crown(14, 0, -4.84, 0);
  crown(14, 0, 4.84, 0);
  crown(10, -6.84, 0, Math.PI / 2);
  crown(10, 6.84, 0, Math.PI / 2);
  // eye-level wall life: dental posters, diploma frames, cabinet banks — the
  // walls are what you stare at in a small room, they can't be bare
  function wallPoster(x, z, ry, lines, bg, fg) {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 170;
    const x2 = c.getContext('2d');
    x2.fillStyle = bg; x2.fillRect(0, 0, 128, 170);
    x2.fillStyle = fg;
    x2.font = 'bold 15px Arial'; x2.textAlign = 'center';
    lines.forEach((ln, li) => x2.fillText(ln, 64, 56 + li * 22));
    x2.fillStyle = 'rgba(255,255,255,.25)';
    x2.beginPath(); x2.arc(64, 30, 16, 0, 7); x2.fill();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.95, 0.04), mat(0x2a2620));
    frame.position.set(x, 1.9, z); frame.rotation.y = ry;
    scene.add(frame);
    const art = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.85), new THREE.MeshBasicMaterial({ map: t }));
    art.position.set(x, 1.9, z); art.rotation.y = ry;
    art.translateZ(0.03);
    scene.add(art);
  }
  wallPoster(-4.5, -4.78, 0, ['BRUSH', 'TWICE', 'DAILY'], '#2a5a8a', '#e8f0f8');
  wallPoster(-2.5, -4.78, 0, ['FLOSS', 'OR', 'ELSE'], '#3e7a7a', '#f0f8f0');
  wallPoster(4.2, -4.78, 0, ['DR. FRITZ', 'DDS', '★★★★★'], '#8a6a2a', '#fff8e8');
  wallPoster(-6.78, -2, Math.PI / 2, ['SMILE', ':)'], '#c87a3a', '#fff');
  wallPoster(-6.78, 0.5, Math.PI / 2, ['X-RAY', 'NOTICE'], '#5a5a6a', '#e8e8f0');
  wallPoster(6.78, 1.5, -Math.PI / 2, ['RINSE', 'SPIT', 'REPEAT'], '#3e7a7a', '#f0f8f0');
  // cabinet bank along the south wall — dental offices are full of storage
  for (const cx of [2.2, 3.4, 4.6]) {
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 0.45), mat(0xd8d4c8));
    cab.position.set(cx, 2.7, -4.55);
    scene.add(cab);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.04), mat(0x888888));
    handle.position.set(cx, 2.55, -4.31);
    scene.add(handle);
  }
  // the classic waiting-room fish tank on the west wall
  const tank = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.8, 0.5), new THREE.MeshStandardMaterial({ color: 0x2a6a9a, transparent: true, opacity: 0.75, roughness: 0.1 }));
  tank.position.set(-6.4, 1.5, 3.2);
  scene.add(tank);
  const tankStand = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9, 0.55), mat(0x3a3230));
  tankStand.position.set(-6.4, 0.65, 3.2);
  scene.add(tankStand);
  const fish = [];
  for (let fi = 0; fi < 3; fi++) {
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 6), mat([0xff8a3a, 0xffd23a, 0xff5a5a][fi]));
    f.rotation.z = Math.PI / 2;
    f.position.set(-6.4, 1.5, 3.2);
    scene.add(f);
    fish.push({ m: f, ph: fi * 2.1, sp: 0.5 + fi * 0.2 });
  }
  window.__dentistFish = fish;
  // ceiling
  const ceilingD = new THREE.Mesh(new THREE.BoxGeometry(14.2, 0.15, 10.2), mat(0xdcd8ce));
  ceilingD.position.y = 3.65;
  scene.add(ceilingD);
  // fluorescent panel lights in the ceiling
  for (const [lx, lz] of [[-3.5, -2], [3.5, -2], [-3.5, 2], [3.5, 2]]) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.05, 0.8), new THREE.MeshBasicMaterial({ color: 0xf8f8ee }));
    panel.position.set(lx, 3.56, lz);
    scene.add(panel);
    const glowL = new THREE.PointLight(0xf0f0e0, 4, 6);
    glowL.position.set(lx, 3.2, lz);
    scene.add(glowL);
  }
  for (const [w, h, d, x, z] of [
    [14, 3.6, 0.3, 0, -5], [14, 3.6, 0.3, 0, 5], [0.3, 3.6, 10, -7, 0], [0.3, 3.6, 10, 7, 0],
  ]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    wall.position.set(x, h / 2, z);
    scene.add(wall);
  }
  const bounds = [
    { minX: -7, maxX: 7, minZ: -5.4, maxZ: -4.9 }, { minX: -7, maxX: 7, minZ: 4.9, maxZ: 5.4 },
    { minX: -7.4, maxX: -6.9, minZ: -5.4, maxZ: 5.4 }, { minX: 6.9, maxX: 7.4, minZ: -5.4, maxZ: 5.4 },
  ];

  function box(w, h, d, c, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c));
    m.position.set(x, y, z);
    scene.add(m);
    return m;
  }

  // dental chair center: reclined seat + headrest + base
  box(1.0, 0.5, 1.0, 0x4a5560, 0, 0.25, 0);           // pedestal
  const seat = box(0.9, 0.25, 2.2, 0x2e4a7e, 0, 0.65, 0.3);  // chair body
  box(0.9, 0.2, 0.5, 0x2e4a7e, 0, 0.85, -0.85);       // headrest end
  box(0.9, 0.18, 0.6, 0x263e6a, 0, 0.72, 1.35);       // leg rest
  bounds.push({ minX: -0.8, maxX: 0.8, minZ: -1.2, maxZ: 1.8 });

  // big overhead dental light on articulated arm
  const arm1 = box(0.08, 1.2, 0.08, 0xd8dce0, 0.9, 2.6, -0.5);
  arm1.rotation.z = 0.5;
  const lampHead = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.42, 0.18, 12), mat(0xe8ecef));
  lampHead.position.set(0.3, 2.1, -0.2);
  scene.add(lampHead);
  const lampGlow = new THREE.PointLight(0xffffff, 14, 6);
  lampGlow.position.set(0.3, 1.9, -0.2);
  scene.add(lampGlow);

  // tool tray with little instruments
  box(0.7, 0.05, 0.5, 0xc8ccd0, 1.6, 1.0, 0.3);
  box(0.06, 1.0, 0.06, 0x9aa0a8, 1.6, 0.5, 0.3);
  for (let i = 0; i < 4; i++) box(0.05, 0.03, 0.16, 0xe8e8e8, 1.45 + i * 0.12, 1.05, 0.3);
  bounds.push({ minX: 1.2, maxX: 2.0, minZ: 0, maxZ: 0.7 });

  // cabinet wall + sink + mirror
  box(3.5, 1.0, 0.7, 0xd8d4c8, -4.5, 0.5, -4.5);
  box(3.5, 0.08, 0.75, 0x8a9498, -4.5, 1.04, -4.5);
  const mirror = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.9), new THREE.MeshStandardMaterial({ color: 0xaac4d8, roughness: 0.05, metalness: 0.9 }));
  mirror.position.set(-4.5, 2.1, -4.83);
  scene.add(mirror);
  bounds.push({ minX: -6.3, maxX: -2.7, minZ: -4.9, maxZ: -4.0 });

  // posters: tooth chart + braces ad + a diploma
  const poster = document.createElement('canvas');
  poster.width = 128; poster.height = 160;
  const pc = poster.getContext('2d');
  pc.fillStyle = '#f0f4f8'; pc.fillRect(0, 0, 128, 160);
  pc.fillStyle = '#2a6a8a'; pc.font = 'bold 16px Arial'; pc.textAlign = 'center';
  pc.fillText('BRUSH 2x', 64, 30);
  pc.fillText('A DAY!', 64, 50);
  pc.fillStyle = '#ffffff';
  for (let t = 0; t < 8; t++) {
    pc.beginPath();
    pc.arc(30 + (t % 4) * 24, 85 + Math.floor(t / 4) * 30, 9, 0, Math.PI * 2);
    pc.fill();
    pc.strokeStyle = '#8aa'; pc.stroke();
  }
  const posterTex = new THREE.CanvasTexture(poster);
  posterTex.colorSpace = THREE.SRGBColorSpace;
  const posterMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.25), new THREE.MeshBasicMaterial({ map: posterTex }));
  posterMesh.position.set(2.8, 1.9, -4.83);
  scene.add(posterMesh);
  // diploma
  const dip = box(0.7, 0.55, 0.04, 0xd8c8a8, 4.5, 2.1, -4.82);
  // window with Miami beach poster tease
  const winTexC = document.createElement('canvas');
  winTexC.width = 128; winTexC.height = 96;
  const wc = winTexC.getContext('2d');
  const wg = wc.createLinearGradient(0, 0, 0, 96);
  wg.addColorStop(0, '#3a7ab8'); wg.addColorStop(0.6, '#88c8e8'); wg.addColorStop(0.62, '#e8d8a8'); wg.addColorStop(1, '#d8c898');
  wc.fillStyle = wg; wc.fillRect(0, 0, 128, 96);
  wc.fillStyle = '#2a5a3a';
  wc.fillRect(20, 45, 4, 20);  // palm trunk
  wc.beginPath(); wc.arc(22, 42, 12, 0, Math.PI * 2); wc.fill();
  const winTex = new THREE.CanvasTexture(winTexC);
  winTex.colorSpace = THREE.SRGBColorSpace;
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.35), new THREE.MeshBasicMaterial({ map: winTex }));
  win.position.set(-6.83, 2.0, 0);
  win.rotation.y = Math.PI / 2;
  scene.add(win);

  // waiting corner: chairs + magazines
  for (let i = 0; i < 3; i++) {
    box(0.6, 0.45, 0.55, 0x8a6a9a, 4.5 + i * 0.8, 0.35, 4.4);
    box(0.6, 0.5, 0.12, 0x8a6a9a, 4.5 + i * 0.8, 0.6, 4.7);
  }
  box(0.5, 0.35, 0.4, 0x6a5a48, 3.6, 0.18, 4.3);

  // ---- cast ----
  // playing as Olivia
  const olivia = makePerson({ outfit: 'dress', photo: faces.olivia, top: 0x222226, bottom: 0x222226, hair: 0x16100e, hairStyle: 'long', skin: 0xe8c098, name: 'Olivia', ...playerIdentity(faces) });
  olivia.group.position.set(-3, 0, 2);
  olivia.group.rotation.y = -Math.PI / 2; // face the west reef wall — the office's signature feature should be the first thing you see
  scene.add(olivia.group);

  // dr fritz — photo face, bald + glasses look, black polo
  const fritzFaceTex = new THREE.TextureLoader().load('assets/faces2/fritz-real.png');
  fritzFaceTex.colorSpace = THREE.SRGBColorSpace;
  const fritz = makePerson({ photo: 'assets/faces2/fritz-real.png', top: 0x222222, bottom: 0x3a3a44, hair: 0x4a3524, hairStyle: 'receding', skin: 0xe8c0a0, name: 'Dr. Fritz', });
  fritz.group.position.set(1.8, 0, -1.2);
  fritz.group.rotation.y = Math.PI * 0.8;
  scene.add(fritz.group);

  const followCam = new FollowCam(camera);
  // density pass — a real operatory: counter run, dental lamp, plant, clock, diplomas
  const counter = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.9, 0.6), mat(0xcfd6dd));
  counter.position.set(-3.4, 0.45, -4.4);
  scene.add(counter);
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(4.7, 0.06, 0.66), mat(0x8a94a0));
  counterTop.position.set(-3.4, 0.93, -4.4);
  scene.add(counterTop);
  const sink = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.1, 14), mat(0xe8ecf0));
  sink.position.set(-4.4, 0.98, -4.4);
  scene.add(sink);
  // upper cabinets
  const upper = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.8, 0.4), mat(0xdde3e9));
  upper.position.set(-3.2, 2.2, -4.6);
  scene.add(upper);
  // cabinet door seams + handles so it reads as cabinetry
  for (let di2 = 0; di2 < 4; di2++) {
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.74, 0.02), mat(0x9aa2ac));
    seam.position.set(-3.2 - 1.28 + di2 * 0.85, 2.2, -4.38);
    scene.add(seam);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), mat(0x666e78));
    knob.position.set(-3.2 - 1.5 + di2 * 0.85 + 0.35, 2.05, -4.38);
    scene.add(knob);
  }
  // rolling stool — every operatory has one
  const stoolSeat = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.09, 12), mat(0x2c3240));
  stoolSeat.position.set(2.2, 0.62, -0.6);
  scene.add(stoolSeat);
  const stoolPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 8), mat(0x9aa2ac));
  stoolPole.position.set(2.2, 0.33, -0.6);
  scene.add(stoolPole);
  const stoolBase = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.04, 10), mat(0x666e78));
  stoolBase.position.set(2.2, 0.05, -0.6);
  scene.add(stoolBase);
  // more rolling stools — the real operatory has one per bay chair
  function stool(x, z) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.09, 12), mat(0x2a4a6a));
    s.position.set(x, 0.62, z); scene.add(s);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 8), mat(0x9aa2ac));
    p.position.set(x, 0.33, z); scene.add(p);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.04, 10), mat(0x666e78));
    b.position.set(x, 0.05, z); scene.add(b);
  }
  stool(1.1, -2.2); stool(5.3, -2.0); stool(-0.9, 0.9);
  // mobile cabinet carts — light wood drawer units on wheels beside each chair
  function cart(x, z) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.72, 0.45), mat(0xc8a878));
    c.position.set(x, 0.4, z); scene.add(c);
    for (let dr = 0; dr < 4; dr++) {
      const seam = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.015, 0.02), mat(0x9a7848));
      seam.position.set(x, 0.16 + dr * 0.16, z + 0.23); scene.add(seam);
    }
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.02, 0.02), mat(0x666e78));
    handle.position.set(x, 0.68, z + 0.23); scene.add(handle);
  }
  cart(1.8, -3.9); cart(5.5, -3.8); cart(-1.6, -0.9);
  // blue entrance mat — the real office has a big blue rug by the door
  const blueMat2 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.02, 1.4), mat(0x3a5a9a));
  blueMat2.position.set(-4.5, 0.015, 3.9);
  scene.add(blueMat2);
  // ceiling grid — drop-ceiling T-bar lines, the signature office look
  for (let gx = -6; gx <= 6; gx += 2) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.02, 10.1), mat(0xb8b4aa));
    bar.position.set(gx, 3.57, 0); scene.add(bar);
  }
  for (let gz = -4; gz <= 4; gz += 2) {
    const bar2 = new THREE.Mesh(new THREE.BoxGeometry(14.1, 0.02, 0.04), mat(0xb8b4aa));
    bar2.position.set(0, 3.57, gz); scene.add(bar2);
  }
  // instrument tray on an arm next to the chair
  const trayArm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 6), mat(0x9aa2ac));
  trayArm.position.set(2.9, 0.75, -1.7);
  trayArm.rotation.z = 0.5;
  scene.add(trayArm);
  const tray = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.04, 0.35), mat(0xd8dee4));
  tray.position.set(3.2, 1.15, -1.7);
  scene.add(tray);
  for (let ti2 = 0; ti2 < 3; ti2++) {
    const tool = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.16), mat(0xb8bec6));
    tool.position.set(3.08 + ti2 * 0.12, 1.18, -1.7);
    tool.rotation.y = ti2 * 0.4;
    scene.add(tool);
  }
  // wall clock
  const clockFace = new THREE.Mesh(new THREE.CircleGeometry(0.22, 16), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  clockFace.position.set(-0.5, 2.4, -4.82);
  scene.add(clockFace);
  const clockRim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.025, 8, 20), mat(0x333333));
  clockRim.position.copy(clockFace.position);
  scene.add(clockRim);
  // plant in corner
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.3, 10), mat(0xa05030));
  pot.position.set(-6.2, 0.15, -4.2);
  scene.add(pot);
  const leaves = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 8), mat(0x2a6a3a));
  leaves.position.set(-6.2, 0.65, -4.2);
  leaves.scale.y = 1.4;
  scene.add(leaves);

  // ======== accuracy pass: the real Frederick Fritz Orthodontics office ========
  // signature feature: huge IN-WALL coral reef aquariums glowing blue
  function reefCanvas() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 128;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, '#1a5a9a'); g.addColorStop(0.55, '#0d3a6e'); g.addColorStop(1, '#082448');
    x.fillStyle = g; x.fillRect(0, 0, 256, 128);
    // light rays from the surface
    x.fillStyle = 'rgba(140,200,255,.12)';
    for (let r = 0; r < 4; r++) {
      x.beginPath();
      x.moveTo(30 + r * 60, 0); x.lineTo(52 + r * 60, 0); x.lineTo(90 + r * 55, 128); x.lineTo(60 + r * 55, 128);
      x.fill();
    }
    // coral heads — pink/purple branching like the real tank
    const corals = [[40, 108, '#c86a9a'], [95, 112, '#9a5ab8'], [150, 106, '#d8788a'], [205, 110, '#8a4a9a'], [230, 100, '#c86a9a']];
    for (const [cx, cy, col] of corals) {
      x.strokeStyle = col; x.lineWidth = 3; x.lineCap = 'round';
      for (let br = 0; br < 7; br++) {
        const a = -Math.PI / 2 + (br - 3) * 0.35;
        x.beginPath();
        x.moveTo(cx, cy);
        x.lineTo(cx + Math.cos(a) * (12 + br * 2), cy + Math.sin(a) * (14 + (br % 3) * 5));
        x.stroke();
      }
      x.fillStyle = col;
      x.beginPath(); x.arc(cx, cy, 7, 0, 7); x.fill();
    }
    // green + yellow fish silhouettes
    x.fillStyle = '#d8c83a';
    x.beginPath(); x.ellipse(70, 40, 7, 3.5, 0, 0, 7); x.fill();
    x.beginPath(); x.ellipse(180, 30, 6, 3, 0, 0, 7); x.fill();
    x.fillStyle = '#4ac8d8';
    x.beginPath(); x.ellipse(130, 55, 8, 4, 0, 0, 7); x.fill();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  function reefWall(x, z, ry) {
    // thin dark frame flat on the wall — box rotated exactly like the wave strips
    const frame = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.2, 0.08), mat(0x23232a));
    frame.position.set(x, 1.75, z);
    frame.rotation.y = ry;
    scene.add(frame);
    // bright reef water — single-sided plane facing into the room, nudged proud
    // of the wall along its normal (nx = sin ry, nz = cos ry — same math as house frames)
    const nx = Math.sin(ry), nz = Math.cos(ry);
    const water = new THREE.Mesh(new THREE.PlaneGeometry(4.95, 1.95), new THREE.MeshBasicMaterial({ map: reefCanvas() }));
    water.position.set(x + nx * 0.06, 1.75, z + nz * 0.06);
    water.rotation.y = ry;
    scene.add(water);
    // coral relief silhouettes in front of the water for depth
    for (let ci = 0; ci < 3; ci++) {
      const coral = new THREE.Mesh(new THREE.ConeGeometry(0.09 + ci * 0.02, 0.4 + ci * 0.12, 5), mat([0xc86a9a, 0x9a5ab8, 0xd8788a][ci]));
      coral.position.set(x + nx * 0.12 - nz * (ci - 1) * 1.5, 1.2, z + nz * 0.12 + nx * (ci - 1) * 0.8);
      scene.add(coral);
    }
    // blue glow spilling into the room — the reef is a light source
    const glow = new THREE.PointLight(0x3a7ac8, 5, 5.5);
    glow.position.set(x + nx * 0.9, 1.8, z + nz * 0.9);
    scene.add(glow);
  }
  // east wall reef behind the chair bay + west wall reef by reception — like the photo
  reefWall(6.82, -0.8, -Math.PI / 2);
  reefWall(-6.82, -1.2, Math.PI / 2);

  // animated reef fish swimming across the east reef
  const reefFish = [];
  for (let rf = 0; rf < 4; rf++) {
    const fm = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 6), mat([0xffd23a, 0x4ac8d8, 0xff8a5a, 0xd8d8e8][rf]));
    fm.rotation.z = Math.PI / 2;
    fm.position.set(6.7, 1.75, -0.8);
    scene.add(fm);
    reefFish.push({ m: fm, ph: rf * 1.7, sp: 0.35 + rf * 0.12 });
  }
  window.__reefFish = reefFish;

  // wave decals — light blue waves running along the walls, straight from the photo
  function waveStripCanvas() {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 64;
    const x = c.getContext('2d');
    x.clearRect(0, 0, 512, 64);
    x.fillStyle = 'rgba(90,160,200,.85)';
    x.beginPath();
    x.moveTo(0, 40);
    for (let px = 0; px <= 512; px += 8) x.lineTo(px, 40 + Math.sin(px * 0.045) * 12);
    for (let px = 512; px >= 0; px -= 8) x.lineTo(px, 52 + Math.sin(px * 0.045 + 0.8) * 12);
    x.closePath(); x.fill();
    x.fillStyle = 'rgba(60,130,180,.6)';
    x.beginPath();
    x.moveTo(0, 20);
    for (let px = 0; px <= 512; px += 8) x.lineTo(px, 20 + Math.sin(px * 0.06 + 2) * 9);
    for (let px = 512; px >= 0; px -= 8) x.lineTo(px, 30 + Math.sin(px * 0.06 + 2.6) * 9);
    x.closePath(); x.fill();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  const waveTex = waveStripCanvas();
  function waveStrip(w, x, z, ry, y = 1.62) {
    const ws = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.62), new THREE.MeshBasicMaterial({ map: waveTex, transparent: true }));
    ws.position.set(x, y, z);
    ws.rotation.y = ry;
    scene.add(ws);
  }
  waveStrip(13.6, 0, -4.82, 0);
  waveStrip(13.6, 0, 4.82, Math.PI);
  // the actual team photo, framed by the reception desk — same people you can talk to
  {
    const teamTex = new THREE.TextureLoader().load('assets/frames/fritz-team.jpg');
    teamTex.colorSpace = THREE.SRGBColorSpace;
    const tframe = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.15, 0.05), mat(0x2a2620));
    tframe.position.set(1.6, 2.0, 4.8);
    scene.add(tframe);
    const tpic = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 1.0), new THREE.MeshBasicMaterial({ map: teamTex }));
    tpic.position.set(1.6, 2.0, 4.76);
    tpic.rotation.y = Math.PI;
    scene.add(tpic);
  }
  waveStrip(9.6, -6.82, 0, Math.PI / 2);
  waveStrip(9.6, 6.82, 0, -Math.PI / 2, 2.6);

  // curved serpentine maple reception counter — the signature curved desk
  const recepGrp = new THREE.Group();
  const segDefs = [
    [1.3, 0.0, 0.0, 0], [1.3, 1.05, -0.28, -0.35], [1.3, 1.95, -0.85, -0.7], [1.3, 2.5, -1.7, -1.05],
  ];
  for (const [len, sx, sz, srot] of segDefs) {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(len, 1.02, 0.62), mat(0xb8926a));
    seg.position.set(sx, 0.51, sz);
    seg.rotation.y = srot;
    recepGrp.add(seg);
    const top = new THREE.Mesh(new THREE.BoxGeometry(len + 0.06, 0.05, 0.7), mat(0x5a7086));
    top.position.set(sx, 1.05, sz);
    top.rotation.y = srot;
    recepGrp.add(top);
  }
  recepGrp.position.set(3.4, 0, 3.1);
  scene.add(recepGrp);
  bounds.push({ minX: 3.0, maxX: 6.6, minZ: 1.2, maxZ: 3.3 });
  // desk bits: phone + computer monitor + appointment book
  box(0.3, 0.3, 0.05, 0x222630, 3.5, 1.2, 2.9).rotation.x = -0.2;
  box(0.28, 0.06, 0.2, 0xd8ccb8, 4.1, 1.09, 2.75);
  box(0.16, 0.1, 0.14, 0x333333, 4.6, 1.12, 2.4);

  // central brushing station — the S-curved island with blue trim where kids brush before their appointment
  const brushGrp = new THREE.Group();
  const bseg = [
    [1.4, 0.0, 0.0, 0], [1.4, 1.1, -0.3, -0.4], [1.4, 2.0, -0.95, -0.75],
  ];
  for (const [len, sx, sz, srot] of bseg) {
    const seg2 = new THREE.Mesh(new THREE.BoxGeometry(len, 0.98, 0.6), mat(0xb8926a));
    seg2.position.set(sx, 0.49, sz);
    seg2.rotation.y = srot;
    brushGrp.add(seg2);
    const top2 = new THREE.Mesh(new THREE.BoxGeometry(len + 0.08, 0.05, 0.68), mat(0x4a6a9a));
    top2.position.set(sx, 1.01, sz);
    top2.rotation.y = srot;
    brushGrp.add(top2);
  }
  brushGrp.position.set(-1.8, 0, -2.6);
  brushGrp.rotation.y = Math.PI / 2;
  scene.add(brushGrp);
  bounds.push({ minX: -2.5, maxX: -1.1, minZ: -3.6, maxZ: 0.4 });
  // sinks + toothbrush cups + soap on the island
  for (const [sx2, sz2] of [[-1.9, -1.4], [-1.9, -0.2]]) {
    const sinkB = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.08, 12), mat(0xe8ecf0));
    sinkB.position.set(sx2, 1.05, sz2);
    scene.add(sinkB);
    const faucet = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 0.04), mat(0x9aa2ac));
    faucet.position.set(sx2 - 0.14, 1.12, sz2);
    scene.add(faucet);
  }
  box(0.09, 0.12, 0.09, 0x3a7ac8, -1.75, 1.1, 0.15);
  box(0.09, 0.12, 0.09, 0xc84a5a, -1.75, 1.1, 0.0);
  box(0.06, 0.16, 0.06, 0x4a9a5a, -1.85, 1.12, -0.7);

  // second bay chair — real ortho offices are open-bay, chairs in a row facing the reef
  box(0.85, 0.22, 1.9, 0x2e4a7e, 4.6, 0.62, -2.7);
  box(0.85, 0.18, 0.45, 0x2e4a7e, 4.6, 0.8, -3.7);
  box(0.85, 0.16, 0.5, 0x263e6a, 4.6, 0.68, -1.7);
  box(0.9, 0.45, 0.9, 0x4a5560, 4.6, 0.24, -2.7);
  bounds.push({ minX: 4.0, maxX: 5.2, minZ: -4.0, maxZ: -1.4 });

  // ---- the team, in their black scrubs, in their real roles ----
  // nicole — front desk, the friendly first voice, blonde
  const nicole = makePerson({ photo: 'assets/faces2/nicole.png', top: 0x1a1a1e, bottom: 0x1a1a1e, hair: 0xd8bc78, hairStyle: 'long', skin: 0xf0cdb0, name: 'Nicole' });
  nicole.group.position.set(4.4, 0, 3.55);
  nicole.group.rotation.y = Math.PI;
  scene.add(nicole.group);
  // cynthia — orthodontic assistant, long dark hair, by the bay chairs
  const cynthia = makePerson({ photo: 'assets/faces2/cynthia.png', top: 0x1a1a1e, bottom: 0x1a1a1e, hair: 0x3a2418, hairStyle: 'long', skin: 0xe8c8a8, name: 'Cynthia' });
  cynthia.group.position.set(3.7, 0, -2.1);
  cynthia.group.rotation.y = -Math.PI / 2;
  scene.add(cynthia.group);
  // joanne — patient liaison, short gray hair + glasses, greets near the door
  const joanne = makePerson({ photo: 'assets/faces2/joanne.png', top: 0x1a1a1e, bottom: 0x1a1a1e, hair: 0x9a9898, hairStyle: 'short', skin: 0xeed0b8, name: 'Joanne' });
  joanne.group.position.set(-1.6, 0, 3.7);
  joanne.group.rotation.y = Math.PI * 0.9;
  scene.add(joanne.group);

  followCam.setRoom(-6.8, 6.8, -4.8, 4.8);
  followCam.offset.set(0, 2.3, 3.9);
  followCam.snap(olivia.group.position, olivia.group.rotation.y);
  const player = new PlayerController(olivia, input, bounds);
  // waiting room magazine table + kids corner
{
  const rug = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.03, 18), new THREE.MeshLambertMaterial({ color: 0x5080b0 }));
  rug.position.set(-3.5, 0.02, 7.5);
  scene.add(rug);
  const beadBase = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.5), new THREE.MeshLambertMaterial({ color: 0xb08040 }));
  beadBase.position.set(-3.5, 0.1, 7.5);
  scene.add(beadBase);
  const beadWire = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.015, 6, 20), new THREE.MeshLambertMaterial({ color: 0xd0d0d0 }));
  beadWire.position.set(-3.5, 0.35, 7.5);
  scene.add(beadWire);
  const beadCols = [0xff4040, 0x40c0ff, 0xffe040];
  for (let bi = 0; bi < 3; bi++) {
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshLambertMaterial({ color: beadCols[bi] }));
    bead.position.set(-3.5 + Math.cos(bi * 2.1) * 0.18, 0.35 + Math.sin(bi * 2.1) * 0.18, 7.5);
    scene.add(bead);
  }
}

  const interactions = new Interactions(scene);

  // intro dialogue
  setTimeout(async () => {
    player.frozen = true;
    await dialogue.play([
      { speaker: 'Dr. Fritz', text: 'Olivia! Come in, come in. The family is in Miami this weekend — but YOU have teeth to clean first.' },
      { speaker: 'Olivia', text: 'Wait — I\'m the dentist here?? I thought I had an appointment.' },
      { speaker: 'Dr. Fritz', text: 'Details, details. Sit in the chair — the glunk isn\'t going to scrape itself. And work fast…' },
      { speaker: 'Dr. Fritz', text: '…because if you\'re too slow, we bring in the OTHER Olivia. And nobody wants that confusion.' },
    ]);
    player.frozen = false;
    setObjective('Sit in the dental chair and clean every tooth — the red button leaves early.');
  }, 600);

  // ---------------- the teeth minigame (DOM canvas overlay) ----------------
  function runTeethMinigame() {
    return new Promise((resolve) => {
      const overlay = document.createElement('div');
      overlay.style.cssText = 'position:fixed;inset:0;z-index:60;background:radial-gradient(circle at 50% 40%, #3a1520, #180a10 75%);display:flex;align-items:center;justify-content:center;flex-direction:column;';
      const cv = document.createElement('canvas');
      cv.width = Math.min(window.innerWidth * 0.92, 900);
      cv.height = Math.min(window.innerHeight * 0.62, 520);
      cv.style.cssText = 'border-radius:18px;box-shadow:0 10px 60px rgba(0,0,0,.6);touch-action:none;cursor:crosshair;max-width:92vw;';
      overlay.appendChild(cv);
      const hud = document.createElement('div');
      hud.style.cssText = 'color:#ffe9b8;font-family:Georgia,serif;font-size:20px;margin-top:12px;text-align:center;text-shadow:0 2px 6px #000;';
      overlay.appendChild(hud);
      const warn = document.createElement('div');
      warn.style.cssText = 'color:#ff6a6a;font-family:Georgia,serif;font-size:17px;margin-top:6px;height:24px;font-style:italic;text-shadow:0 2px 6px #000;';
      overlay.appendChild(warn);
      overlay.classList.add('scene-dom-extra');
      // escape hatch: the objective promises "tap ✕ anytime to leave" —
      // without this there was NO way out except cleaning all 14 teeth or
      // waiting 120s, a genuine trap for confused players
      const leaveBtn = document.createElement('button');
      leaveBtn.textContent = '✕ get out of the chair';
      leaveBtn.style.cssText = 'position:absolute;top:14px;left:14px;background:rgba(224,90,48,.9);border:none;color:#fff;font-size:16px;font-weight:bold;padding:10px 18px;border-radius:22px;cursor:pointer;font-family:Georgia,serif;z-index:5';
      overlay.appendChild(leaveBtn);
      let leftEarly = false;
      let walkT2 = 0;
      let walkT2last = 0;
      leaveBtn.addEventListener('click', () => {
        if (leftEarly) return;
        leftEarly = true;
        try { document.body.removeChild(overlay); } catch {}
        resolve({ won: false, left: true, time: 0 });
      });
      document.body.appendChild(overlay);

      const ctx = cv.getContext('2d');
      // teeth layout: two rows of 7
      const teeth = [];
      const cols = 7;
      for (let row = 0; row < 2; row++) {
        for (let i = 0; i < cols; i++) {
          const tx = cv.width * (0.14 + i * (0.72 / (cols - 1)));
          const ty = cv.height * (row === 0 ? 0.3 : 0.68);
          teeth.push({ x: tx, y: ty, r: 30 + (i === 0 || i === cols - 1 ? -4 : 4), glunk: 1.0, row, clean: false });
        }
      }
      const total = teeth.length;
      let cleaned = 0;
      let startT = performance.now();
      const TIME_LIMIT = 75; // seconds for all teeth before the other olivia gets closer
      let warned = 0;
      const warnLines = [
        'Dr. Fritz: hmm, slower than I hoped…',
        'Dr. Fritz: watch out — or we bring in the OTHER Olivia.',
        'Dr. Fritz: she\'s literally in the parking lot. FASTER.',
      ];
      // mouth background drawing
      function drawMouth() {
        // lips
        ctx.fillStyle = '#7a2838';
        ctx.beginPath();
        ctx.ellipse(cv.width / 2, cv.height / 2, cv.width * 0.46, cv.height * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();
        // inner mouth
        ctx.fillStyle = '#4a1018';
        ctx.beginPath();
        ctx.ellipse(cv.width / 2, cv.height / 2, cv.width * 0.41, cv.height * 0.36, 0, 0, Math.PI * 2);
        ctx.fill();
        // gums
        ctx.fillStyle = '#a84858';
        ctx.beginPath();
        ctx.ellipse(cv.width / 2, cv.height * 0.32, cv.width * 0.38, cv.height * 0.14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(cv.width / 2, cv.height * 0.7, cv.width * 0.38, cv.height * 0.14, 0, 0, Math.PI * 2);
        ctx.fill();
        // tongue
        ctx.fillStyle = '#c86878';
        ctx.beginPath();
        ctx.ellipse(cv.width / 2, cv.height * 0.88, cv.width * 0.2, cv.height * 0.1, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      function drawTooth(t) {
        // tooth body
        ctx.fillStyle = t.clean ? '#ffffff' : '#f0ead8';
        ctx.beginPath();
        ctx.ellipse(t.x, t.y, t.r * 0.72, t.r, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(120,100,80,0.4)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        if (t.clean) {
          // sparkle
          ctx.fillStyle = 'rgba(255,255,255,0.9)';
          ctx.font = `${t.r * 0.8}px Arial`;
          ctx.textAlign = 'center';
          ctx.fillText('✦', t.x + t.r * 0.2, t.y - t.r * 0.2);
        } else {
          // glunk blobs proportional to remaining glunk
          const n = Math.ceil(t.glunk * 5);
          ctx.fillStyle = '#6a8a2a';
          for (let g = 0; g < n; g++) {
            const gx = t.x + Math.sin(g * 2.4 + t.x) * t.r * 0.4;
            const gy = t.y + Math.cos(g * 1.9 + t.y) * t.r * 0.5;
            ctx.beginPath();
            ctx.arc(gx, gy, 5 + t.glunk * 6, 0, Math.PI * 2);
            ctx.fill();
          }
          if (t.glunk > 0.5) {
            ctx.fillStyle = '#4a6a1a';
            ctx.beginPath();
            ctx.arc(t.x - t.r * 0.2, t.y + t.r * 0.25, 6, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      // scaler tool cursor
      let tool = { x: cv.width / 2, y: cv.height / 2, down: false };
      function pos(e) {
        const r = cv.getBoundingClientRect();
        const p = e.touches ? e.touches[0] : e;
      
  // collectibles hidden in this scene too
  const pickups = new Pickups(scene);
  const inv = inventory();
  pickups.add(makeCameraMesh(), -5.5, 3.4, 'camera-dentist', (id) => { inv.cameras++; showObjective('📷 vintage camera for Stacy!', 2500); });
  pickups.add(makeRecordMesh(), 5.2, -3.6, 'record-dentist', (id) => { inv.records++; showObjective('🎵 vinyl record — new sound unlocked!', 2500); });

  return { x: (p.clientX - r.left) * (cv.width / r.width), y: (p.clientY - r.top) * (cv.height / r.height) };
      }
      function move(e) {
        const p = pos(e);
        tool.x = p.x; tool.y = p.y;
        e.preventDefault();
      }
      function down(e) { tool.down = true; move(e); }
      function up() { tool.down = false; }
      cv.addEventListener('mousemove', move);
      cv.addEventListener('mousedown', down);
      window.addEventListener('mouseup', up);
      cv.addEventListener('touchmove', move, { passive: false });
      cv.addEventListener('touchstart', down, { passive: false });
      cv.addEventListener('touchend', up);

      let lastT = performance.now();
      let scrubFx = [];
      function frame() {
        const now = performance.now();
        const dt = (now - lastT) / 1000;
        lastT = now;
        const elapsedS = (now - startT) / 1000;

        // scrubbing logic
        if (tool.down) {
          let scrubbing = false;
          for (const t of teeth) {
            if (t.clean) continue;
            const d = Math.hypot(tool.x - t.x, tool.y - t.y);
            if (d < t.r + 14) {
              t.glunk -= dt * 0.85;
              scrubbing = true;
              scrubFx.push({ x: tool.x + (Math.random() - 0.5) * 20, y: tool.y + (Math.random() - 0.5) * 20, life: 0.5 });
              if (t.glunk <= 0) {
                t.glunk = 0;
                t.clean = true;
                cleaned++;
                // per-tooth reward: chime + a floating sparkle at the tooth,
                // bigger celebration every fifth tooth
                try { sfxChime(); } catch {}
                const pop = document.createElement('div');
                const bonus = cleaned % 5 === 0;
                pop.textContent = bonus ? '⭐ bonus tooth!' : '✨ +1';
                pop.style.cssText = `position:fixed;left:${tool.x - 20 + overlay.getBoundingClientRect().left}px;top:${tool.y + overlay.getBoundingClientRect().top - 10}px;z-index:80;color:${bonus ? '#ffd663' : '#a8e8ff'};font-family:Georgia,serif;font-size:${bonus ? 22 : 17}px;text-shadow:0 2px 6px #000;pointer-events:none;transition:all 1.1s ease-out;opacity:1`;
                pop.classList.add('scene-dom-extra');
                document.body.appendChild(pop);
                requestAnimationFrame(() => {
                  pop.style.transform = 'translateY(-60px) scale(1.15)';
                  pop.style.opacity = '0';
                });
                setTimeout(() => pop.remove(), 1200);
                if (bonus) {
                  const cheer = document.createElement('div');
                  cheer.textContent = ['nice technique!', 'dr. fritz approves', 'the other olivia could never', 'polished!'][Math.floor(Math.random() * 4)];
                  cheer.style.cssText = 'position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:80;color:#ffe9b8;font-family:Georgia,serif;font-size:20px;font-style:italic;text-shadow:0 2px 8px #000;pointer-events:none;transition:opacity 1.4s;opacity:1';
                  cheer.classList.add('scene-dom-extra');
                  document.body.appendChild(cheer);
                  setTimeout(() => { cheer.style.opacity = '0'; }, 1400);
                  setTimeout(() => cheer.remove(), 2900);
                }
              }
            }
          }
        }

        // warnings on time milestones
        const warnIdx = Math.floor((elapsedS / TIME_LIMIT) * 3);
        if (warnIdx > warned && warnIdx <= 3 && cleaned < total) {
          warned = warnIdx;
          warn.textContent = warnLines[Math.min(warned - 1, 2)];
          if (warned === 2 && window.__game?.dialogue?.voiceManifest == null) {}
        }

        // render
        ctx.clearRect(0, 0, cv.width, cv.height);
        drawMouth();
        for (const t of teeth) drawTooth(t);
        // scrub particles
        ctx.fillStyle = 'rgba(200,230,255,0.7)';
        for (const p of scrubFx) {
          p.life -= dt;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 3 + p.life * 5, 0, Math.PI * 2);
          ctx.fill();
        }
        scrubFx = scrubFx.filter((p) => p.life > 0);
        // tool
        ctx.strokeStyle = '#e8ecf0';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(tool.x, tool.y);
        ctx.lineTo(tool.x + 18, tool.y - 34);
        ctx.stroke();
        ctx.fillStyle = tool.down ? '#50d0ff' : '#a0a8b0';
        ctx.beginPath();
        ctx.arc(tool.x, tool.y, 7, 0, Math.PI * 2);
        ctx.fill();

        const pct = Math.max(0, 1 - elapsedS / TIME_LIMIT);
        hud.innerHTML = `🦷 teeth cleaned: ${cleaned} / ${total} &nbsp;·&nbsp; <span style="color:${pct < 0.35 ? '#ff8a6a' : '#a8e8a8'}">other-Olivia meter: ${'▮'.repeat(Math.ceil((1 - pct) * 10)).padEnd(10, '▯')}</span><br><span style="font-size:14px;opacity:.85">hold click / finger on a tooth and scrub the glunk off</span>`;

        if (cleaned >= total) {
          document.body.removeChild(overlay);
          resolve({ won: true, time: elapsedS });
          return;
        }
        // walk-away: stick or keys held — the promised escape, matching the rest of the game
        const inp2 = window.__gameInput;
        if (!leftEarly && inp2) {
          const jp = Math.hypot(inp2.joyX || 0, inp2.joyY || 0);
          const kb = inp2.keys.has('KeyW') || inp2.keys.has('KeyA') || inp2.keys.has('KeyS') || inp2.keys.has('KeyD');
          if (jp > 0.62 || kb) {
            const nowMs = performance.now();
            walkT2 = walkT2 ? walkT2 + (nowMs - (walkT2last || nowMs)) / 1000 : 0.001;
            walkT2last = nowMs;
            if (walkT2 > 0.5) {
              leftEarly = true;
              try { document.body.removeChild(overlay); } catch {}
              try { document.body.removeChild(leaveBtn); } catch {}
              resolve({ won: false, left: true, time: elapsedS });
              return;
            }
          } else { walkT2 = 0; walkT2last = 0; }
        }
        if (elapsedS > TIME_LIMIT * 1.6) {
          // mercy: still finish but with the other olivia arrived
          document.body.removeChild(overlay);
          if (cleaned >= total * 0.7) try { localStorage.setItem('cp-done-dentist', '1'); } catch {}
          resolve({ won: cleaned >= total * 0.7, slow: true, time: elapsedS });
          return;
        }
        requestAnimationFrame(frame);
      }
      frame();
    });
  }

  // ===== REAL ORTHO OFFICE MATCH: x-ray lightbox, diploma wall, ceiling tv, poster =====
  // panoramic x-ray glowing on the lightbox — every ortho office has one
  const xrayC = document.createElement('canvas');
  xrayC.width = 256; xrayC.height = 128;
  const xx2 = xrayC.getContext('2d');
  xx2.fillStyle = '#b8d8e8';
  xx2.fillRect(0, 0, 256, 128);
  xx2.fillStyle = '#1a2a3a';
  // jaw arc
  xx2.beginPath();
  xx2.ellipse(128, 90, 80, 42, 0, Math.PI, 0);
  xx2.fill();
  // teeth rows
  xx2.fillStyle = '#e8f2f8';
  for (let tx = 0; tx < 14; tx++) {
    xx2.fillRect(52 + tx * 11, 62, 8, 16);
    xx2.fillRect(52 + tx * 11, 86, 8, 14);
  }
  const xrayT = new THREE.CanvasTexture(xrayC);
  xrayT.colorSpace = THREE.SRGBColorSpace;
  const xrayLightbox = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.9), new THREE.MeshBasicMaterial({ map: xrayT }));
  xrayLightbox.position.set(-6.5, 2.0, -7.85);
  scene.add(xrayLightbox);
  const xrGlow = new THREE.PointLight(0xb8d8e8, 1.4, 4);
  xrGlow.position.set(-6.5, 1.8, -7.2);
  scene.add(xrGlow);
  // diploma wall — framed certificates in a row
  for (let dp = 0; dp < 3; dp++) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.62, 0.04), mat(0x5a4028));
    frame.position.set(2.5 + dp * 0.75, 2.3, -7.92);
    scene.add(frame);
    const cert = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.5), new THREE.MeshStandardMaterial({ color: 0xf0ead0, roughness: 0.9 }));
    cert.position.set(2.5 + dp * 0.75, 2.3, -7.89);
    scene.add(cert);
    const seal = new THREE.Mesh(new THREE.CircleGeometry(0.05, 10), new THREE.MeshBasicMaterial({ color: 0xc0a030 }));
    seal.position.set(2.5 + dp * 0.75, 2.14, -7.88);
    scene.add(seal);
  }
  // ceiling-mounted tv over the chair — ortho offices distract you with daytime tv
  const ctv = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.55, 0.1), mat(0x14141c));
  ctv.position.set(0, 3.1, 0.5);
  ctv.rotation.x = 0.5;
  scene.add(ctv);
  const ctvScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.45), new THREE.MeshBasicMaterial({ color: 0x4a6a9a }));
  ctvScreen.position.set(0, 3.08, 0.56);
  ctvScreen.rotation.x = 0.5;
  scene.add(ctvScreen);
  // braces colors poster — the pick-your-colors wall chart every kid knows
  const bcC = document.createElement('canvas');
  bcC.width = 128; bcC.height = 192;
  const bx2 = bcC.getContext('2d');
  bx2.fillStyle = '#ffffff';
  bx2.fillRect(0, 0, 128, 192);
  bx2.fillStyle = '#2a2a3a';
  bx2.font = 'bold 15px Arial';
  bx2.textAlign = 'center';
  bx2.fillText('BRACES COLORS', 64, 22);
  const cols2 = ['#e03040', '#3050e0', '#30b050', '#e0a020', '#9030c0', '#e05090', '#30c0c0', '#ff6800'];
  cols2.forEach((col, bi) => {
    bx2.fillStyle = col;
    bx2.beginPath();
    bx2.arc(24 + (bi % 4) * 28, 52 + Math.floor(bi / 4) * 34, 10, 0, 7);
    bx2.fill();
  });
  bx2.fillStyle = '#888';
  bx2.font = '11px Arial';
  bx2.fillText('pick two for the holidays!', 64, 180);
  const bcT = new THREE.CanvasTexture(bcC);
  bcT.colorSpace = THREE.SRGBColorSpace;
  const bcM = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.2), new THREE.MeshStandardMaterial({ map: bcT, roughness: 0.85 }));
  bcM.position.set(6.5, 2.0, -7.85);
  scene.add(bcM);

  // ===== creative additions: treasure chest, no-cavity club, giant demo teeth =====
  // the treasure chest — every great dentist office has the end-of-appointment prize box
  const chest = new THREE.Group();
  const cbody = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.36, 0.42), mat(0x7a4a28));
  cbody.position.y = 0.18; chest.add(cbody);
  const clid = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.42), mat(0x8a5a32));
  clid.position.y = 0.42; chest.add(clid);
  const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.03), new THREE.MeshStandardMaterial({ color: 0xd8a83a, metalness: 0.8, roughness: 0.3 }));
  clasp.position.set(0, 0.32, 0.22); chest.add(clasp);
  // toys peeking out — bouncy balls and a sticky hand
  for (const [tx2, tc] of [[-0.15, 0xe03040], [0.05, 0x30b050], [0.2, 0x3050e0]]) {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), new THREE.MeshStandardMaterial({ color: tc, roughness: 0.3 }));
    ball.position.set(tx2, 0.5, 0.02); chest.add(ball);
  }
  chest.position.set(6.8, 0, 4.5);
  scene.add(chest);
  // no-cavity club board — names of champion patients
  const ncC = document.createElement('canvas');
  ncC.width = 256; ncC.height = 192;
  const nc = ncC.getContext('2d');
  nc.fillStyle = '#f8f0d8'; nc.fillRect(0, 0, 256, 192);
  nc.fillStyle = '#2050a0'; nc.font = 'bold 20px Georgia'; nc.textAlign = 'center';
  nc.fillText('NO CAVITY CLUB', 128, 30);
  nc.font = '15px Georgia'; nc.fillStyle = '#3a3a3a';
  const names = ['Olivia K.', 'Christian M.', 'Stacy F.', 'Kylie M.', 'Mark K.', 'Joanne R.', 'Elena P.', 'Marcus T.'];
  names.forEach((n, i) => nc.fillText(n + '  ⭐', 128, 58 + i * 16));
  const ncT = new THREE.CanvasTexture(ncC);
  ncT.colorSpace = THREE.SRGBColorSpace;
  const ncBoard = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.75), new THREE.MeshStandardMaterial({ map: ncT, roughness: 0.9 }));
  ncBoard.position.set(-9.85, 1.9, 2);
  ncBoard.rotation.y = Math.PI / 2;
  scene.add(ncBoard);
  // giant demo teeth with oversized toothbrush — the classic reception counter piece
  const demo = new THREE.Group();
  const gumU = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.09, 0.2), new THREE.MeshStandardMaterial({ color: 0xe08090, roughness: 0.5 }));
  gumU.position.y = 0.32; demo.add(gumU);
  const gumL = gumU.clone(); gumL.position.y = 0.08; demo.add(gumL);
  for (let ti = 0; ti < 5; ti++) {
    const toothU = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.14), new THREE.MeshStandardMaterial({ color: 0xf8f4e8, roughness: 0.25 }));
    toothU.position.set(-0.18 + ti * 0.09, 0.22, 0); demo.add(toothU);
    const toothL = toothU.clone(); toothL.position.y = 0.17; toothL.scale.y = 0.8; demo.add(toothL);
  }
  const brush = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6), mat(0x3060c0));
  brush.rotation.z = 1.1; brush.position.set(0.28, 0.28, 0.1); demo.add(brush);
  const bristles = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.05), mat(0xe8e8f0));
  bristles.position.set(0.48, 0.36, 0.1); bristles.rotation.z = 1.1; demo.add(bristles);
  demo.position.set(4.45, 1.05, 2.55);
  scene.add(demo);
  // tiny santa hat on the demo teeth — tis the season, even in the operatory
  const hat = new THREE.Group();
  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.24, 10), new THREE.MeshStandardMaterial({ color: 0xc03038, roughness: 0.7 }));
  hatCone.position.y = 0.14; hatCone.rotation.z = 0.25; hat.add(hatCone);
  const hatTrim = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.035, 8, 12), mat(0xf4f0e8));
  hatTrim.rotation.x = Math.PI / 2; hatTrim.position.y = 0.02; hat.add(hatTrim);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), mat(0xf4f0e8));
  pom.position.set(0.07, 0.28, 0); hat.add(pom);
  hat.position.set(4.45, 1.42, 2.55);
  scene.add(hat);

  // the headgear reliquary — retired 1998, displayed like a museum piece
  const case2 = new THREE.Group();
  const pedestal = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.0, 0.5), mat(0xd8d0c0));
  pedestal.position.y = 0.5; case2.add(pedestal);
  const glassBox = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.4, 0.44), new THREE.MeshStandardMaterial({ color: 0xc8d8e8, transparent: true, opacity: 0.25, roughness: 0.1, metalness: 0.3 }));
  glassBox.position.y = 1.2; case2.add(glassBox);
  // the headgear itself — archaic wire contraption
  const hgBand = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.015, 6, 16, Math.PI), new THREE.MeshStandardMaterial({ color: 0xb0b0b8, metalness: 0.7, roughness: 0.3 }));
  hgBand.position.y = 1.22; hgBand.rotation.x = Math.PI / 2.4; case2.add(hgBand);
  const hgWire = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.2, 5), new THREE.MeshStandardMaterial({ color: 0xb0b0b8, metalness: 0.7, roughness: 0.3 }));
  hgWire.position.set(0, 1.15, 0.1); hgWire.rotation.x = 0.5; case2.add(hgWire);
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.1), new THREE.MeshStandardMaterial({ color: 0xd8c888, metalness: 0.4, roughness: 0.4 }));
  plaque.position.set(0, 1.02, 0.26); plaque.rotation.x = -0.4; case2.add(plaque);
  case2.position.set(-8.5, 0, 4.6);
  scene.add(case2);
  // smile wall — before/after transformation grid, the pride of every ortho office
  const swC = document.createElement('canvas');
  swC.width = 512; swC.height = 256;
  const sw = swC.getContext('2d');
  sw.fillStyle = '#f4efe4'; sw.fillRect(0, 0, 512, 256);
  sw.fillStyle = '#2a4a6a'; sw.font = 'bold 24px Georgia'; sw.textAlign = 'center';
  sw.fillText('THE SMILE WALL', 256, 34);
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 4; c++) {
      const fx = 46 + c * 120, fy = 62 + r * 100;
      sw.fillStyle = ['#e8b88a', '#c88a5a', '#8a5a3a', '#f0c8a0'][(r * 4 + c) % 4];
      sw.beginPath(); sw.arc(fx, fy, 28, 0, 7); sw.fill();
      // smile arc — before crooked (top row), after straight (bottom row)
      sw.strokeStyle = '#fff'; sw.lineWidth = 4;
      sw.beginPath();
      if (r === 0) sw.arc(fx, fy + 16, 12, 0.4, Math.PI - 0.4);
      else sw.arc(fx, fy + 10, 14, 0.2, Math.PI - 0.2);
      sw.stroke();
      sw.fillStyle = '#666'; sw.font = '10px Arial';
      sw.fillText(r === 0 ? 'before' : 'after', fx, fy + 44);
    }
  }
  const swT = new THREE.CanvasTexture(swC);
  swT.colorSpace = THREE.SRGBColorSpace;
  const swWall = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.2), new THREE.MeshStandardMaterial({ map: swT, roughness: 0.9 }));
  swWall.position.set(9.85, 2.1, -2);
  swWall.rotation.y = -Math.PI / 2;
  scene.add(swWall);

  interactions.add({
    pos: new THREE.Vector3(-8.5, 0, 4.0), radius: 1.8, label: 'The glass case',
    action: async () => {
      await dialogue.play([
        { speaker: 'Olivia', text: 'Is that... headgear? In a glass case? Like a relic?' },
        { speaker: 'Dr. Fritz', text: 'Retired 1998. We honor the fallen. Some patients wore it to SCHOOL. Heroes, every one of them.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(9, 0, -2), radius: 1.8, label: 'The smile wall',
    action: async () => {
      await dialogue.play([
        { speaker: 'Olivia', text: 'Before and after. Crooked to perfect, top row to bottom row. Somewhere on the real wall is a very proud thirteen-year-old me.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(6.8, 0, 4.2), radius: 1.8, label: 'The treasure chest',
    action: async () => {
      player.frozen = true;
      await dialogue.play([
        { speaker: 'Olivia', text: 'The prize chest. Bouncy balls, sticky hands, the little foam gliders. I used to behave SO well for this chest.' },
        { speaker: 'Dr. Fritz', text: 'Take one. You earned it. The gliders are objectively the best — do not let anyone tell you the bouncy balls.' },
      ]);
      player.frozen = false;
      try { sfxChime(); } catch {}
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-9, 0, 2), radius: 1.8, label: 'No Cavity Club',
    action: async () => {
      await dialogue.play([
        { speaker: 'Olivia', text: 'No way — I am ON the board! Olivia K., third star down. My mom framed the little certificate.' },
        { speaker: 'Dr. Fritz', text: 'The club is exclusive. Zero cavities, one hundred percent flossing compliance. Allegedly.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(4.45, 0, 1.6), radius: 1.6, label: 'The giant teeth',
    action: async () => {
      await dialogue.play([
        { speaker: 'Olivia', text: 'The demo teeth. Every orthodontist has them. Somewhere there is a factory that only makes giant teeth, and business is apparently great.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-6.5, 0, -6.5), radius: 2.0, label: 'The x-ray',
    action: async () => {
      await dialogue.play([{ speaker: 'Christian', text: 'Is that my skull? That is weirdly my skull. My skull has a skeleton inside it. I do not love knowing that.' },
        { speaker: 'Dr. Fritz', text: 'Beautiful pano. Look at those roots. You could hang a hammock between those molars.' }]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(6.5, 0, -6.5), radius: 2.0, label: 'Braces colors',
    action: async () => {
      await dialogue.play([{ speaker: 'Christian', text: 'The color wall. Every kid in Montgomery County has stood here paralyzed by this exact decision.' },
        { speaker: 'Dr. Fritz', text: 'Holiday colors are popular this week. The green and red combo. Very festive. Very committed.' }]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(2.5, 0, -7), radius: 1.8, label: 'The diploma wall',
    action: async () => {
      await dialogue.play([{ speaker: 'Christian', text: 'Three diplomas, one seal each. This man is more certified than a parachute.' }]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-4.5, 0, -3), radius: 2.0, label: 'Read the diplomas',
    action: async () => {
      player.frozen = true;
      await dialogue.play([
        { speaker: 'Christian', text: 'Dr. Fritz, DDS. Magna cum laude. And a certificate in orthodontics. And one in sandwich artistry?? Hang on.' },
        { speaker: 'Dr. Fritz', text: 'A man contains multitudes. Sit down.' },
      ]);
      player.frozen = false;
    },
  });
  interactions.add({
    pos: new THREE.Vector3(4.4, 0, 2.6), radius: 1.3, label: 'Nicole — front desk',
    action: async () => {
      player.frozen = true;
      await dialogue.play([
        { speaker: 'Nicole', text: 'Hi! Welcome in! You must be Olivia — Dr. Fritz mentioned you might be filling in today. Any questions about your appointment, I’m your first phone call and your last!' },
        { speaker: 'Nicole', text: 'I’m a mom of three so believe me — I know how to keep a family organized through braces. Go Ravens!' },
      ]);
      player.frozen = false;
    },
  });
  interactions.add({
    pos: new THREE.Vector3(3.7, 0, -2.1), radius: 2.0, label: 'Cynthia — orthodontic assistant',
    action: async () => {
      player.frozen = true;
      await dialogue.play([
        { speaker: 'Cynthia', text: 'Hey! I’m Cynthia — I work chairside with Dr. Fritz. Don’t worry, every patient gets the smooth, comfortable, positive experience. That’s the house style.' },
        { speaker: 'Cynthia', text: 'Fun fact: I’ve been skydiving. After that, scraping a little glunk is nothing. And yes I’ll show you my dog photos later.' },
      ]);
      player.frozen = false;
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-1.6, 0, 3.7), radius: 2.0, label: 'Joanne — patient liaison',
    action: async () => {
      player.frozen = true;
      await dialogue.play([
        { speaker: 'Joanne', text: 'Welcome! I’m Joanne — I guide families from the first consult all the way into treatment. Walt Whitman grad, born and raised right here.' },
        { speaker: 'Joanne', text: 'Between you and me, the fish are the real reason half the kids agree to come in. That and my grandson thinks the reef is a TV.' },
      ]);
      player.frozen = false;
    },
  });
  interactions.add({
    pos: new THREE.Vector3(4.2, 0, -3.2), radius: 2.0, label: 'The instrument tray',
    action: async () => {
      player.frozen = true;
      await dialogue.play([
        { speaker: 'Christian', text: 'Picks, mirrors, scrapers. Arranged by size like a tiny terrifying orchestra.' },
      ]);
      player.frozen = false;
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-6.2, 0, 3.2), radius: 1.8, label: 'Tap the fish tank',
    action: async () => {
      player.frozen = true;
      window.__tankScatter = 2.5;
      await dialogue.play([
        { speaker: 'Olivia', text: 'tap tap tap — the fish HATE that. Everyone knows you are not supposed to tap the glass.' },
        { speaker: 'Joanne', text: 'Sweetie, the sign says please do not tap the glass. It is literally the only sign we have.' },
      ]);
      player.frozen = false;
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-4.2, 0, 3), radius: 2.0, label: 'Waiting room magazines',
    action: async () => {
      player.frozen = true;
      await dialogue.play([
        { speaker: 'Christian', text: 'Highlights magazine from 2019. The hidden pictures are already circled. Every single one. Monsters.' },
      ]);
      player.frozen = false;
    },
  });
  interactions.add({
    pos: new THREE.Vector3(4.5, 0, 3.4), radius: 1.2, label: 'The goodie drawer',
    action: async () => {
      player.frozen = true;
      await dialogue.play([
        { speaker: 'Olivia', text: 'Dr. Fritz gives out the good toothbrushes. Not the floppy ones. The good ones.' },
      ]);
      player.frozen = false;
    },
  });
  interactions.add({
    pos: new THREE.Vector3(0, 0, 0.3), radius: 2.2, label: 'Sit in the chair',
    action: async () => {
      player.frozen = true;
      showObjective('🦷 the cleaning begins…', 1500);
      await new Promise((r) => setTimeout(r, 1200));
      const result = await runTeethMinigame();
      if (result.won && !result.slow) {
        await dialogue.play([
          { speaker: 'Dr. Fritz', text: 'Every tooth — sparkling! Not a speck of glunk left. You know what that means…' },
          { speaker: 'Olivia', text: 'Miami??' },
          { speaker: 'Dr. Fritz', text: 'MIAMI. With the philly fam. And tonight — you dance at Eleven. You earned it.' },
        ]);
        const { miamiScene } = await import('./miami.js');
        game.switchScene(miamiScene);
      } else if (result.won) {
        await dialogue.play([
          { speaker: 'Dr. Fritz', text: 'Clean… but slow. The other Olivia was ALREADY in the parking lot. Close one. Miami — but she\'s coming too.' },
        ]);
        const { miamiScene } = await import('./miami.js');
        game.switchScene(miamiScene);
      } else if (result.left) {
        await dialogue.play([
          { speaker: 'Dr. Fritz', text: 'Half-cleaned is not cleaned, you know. The chair is here when you are ready.' },
        ]);
        player.frozen = false;
        // step out of the chair — otherwise you escape the minigame only to
        // re-trigger it with the very next E press while still standing in it
        olivia.group.position.x += 1.5;
        olivia.group.position.z += 1.0;
      } else {
        await dialogue.play([
          { speaker: 'Dr. Fritz', text: 'Too slow! OTHER OLIVIA — get in here! You, out of the chair. Come back when your wrists are faster.' },
        ]);
        const c = await choice(['Scrub in for another shift', 'Head back to Olivia\'s']);
        player.frozen = false;
        if (c === 1) {
          const { houseScene } = await import('./house.js');
          game.switchScene(houseScene);
        }
      }
    },
  });

 interactions.add({
    pos: new THREE.Vector3(-3.5, 0, 7.5), radius: 2.3, label: 'The kids corner',
    action: async () => {
      await dialogue.play([
        { speaker: 'Olivia', text: 'The kids corner. One bead maze, four broken crayons, and a puzzle missing exactly one piece. The universal constant of waiting rooms.' },
        { speaker: 'Christian', text: 'the missing piece is always the same piece. somewhere there is a warehouse of all the missing pieces, laughing at us.' },
      ]);
    },
  });

  setTimeout(() => phoneText('Stacy ❤️', 'did they do the thing where they ask you questions while their hands are in your mouth'), 9000);
  setTimeout(() => phoneText('Mark', 'teeth are bones you can see. think about that. anyway good luck with the scraping sounds'), 18000);
  return {
    update(dt) {
      window.__sceneHooks = { interactions, player, christian: olivia, self: this };
      player.update(dt);
      // ambient waiting room hush
      if (!this._amb) { try { this._amb = positionalLoop({ type: 'noise', freq: 240, x: 0, z: 0, maxDist: 20, gain: 0.02, rate: 5 }); } catch {} }
      if (this._amb) this._amb.update(player.person.group.position.x, player.person.group.position.z);
      // fish lazy circles in the tank
      if (window.__dentistFish) {
        const ft = performance.now() / 1000;
        for (const f of window.__dentistFish) {
          if (window.__tankScatter > 0) window.__tankScatter -= dt;
          const a = ft * f.sp * (window.__tankScatter > 0 ? 5 : 1) + f.ph;
          f.m.position.set(-6.4 + Math.sin(a) * 0.45, 1.5 + Math.sin(a * 1.7) * 0.18, 3.2 + Math.cos(a) * 0.12);
          f.m.rotation.y = a + Math.PI / 2;
        }
      }
      if (window.__reefFish) {
        const rt = performance.now() / 1000;
        for (const f of window.__reefFish) {
          const a = rt * f.sp + f.ph;
          f.m.position.set(6.7 - Math.abs(Math.sin(a * 0.5)) * 0.12, 1.75 + Math.sin(a * 1.3) * 0.42, -0.8 + Math.sin(a) * 1.1);
          f.m.rotation.y = Math.cos(a) > 0 ? 0 : Math.PI;
        }
      }
      followCam.update(dt, olivia.group.position);
      const near = interactions.nearest(olivia.group.position);
      const prompt = document.getElementById('interact-prompt');
      if (near && !player.frozen) {
        prompt.textContent = 'E — ' + near.label;
        prompt.classList.remove('hidden');
      } else {
        prompt.classList.add('hidden');
      }
      if (near && !player.frozen && input.consumeInteract()) {
        near.action();
      }
    },
    dispose() {},
  };
}
