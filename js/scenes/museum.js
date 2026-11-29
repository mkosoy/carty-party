import * as THREE from 'three';
import { makePerson, playerIdentity } from '../engine/character.js';
import { FollowCam, PlayerController, Interactions, showObjective, setObjective, Pickups, phoneText } from '../engine/core.js';
import { inventory, makeCameraMesh, makeRecordMesh, makeChatter } from '../engine/collectibles.js';
import { sfxChime, positionalLoop } from '../engine/sfx.js';

// Smithsonian Air & Space — Mark's home turf. The great hall: suspended
// aircraft overhead, rockets, lunar lander, interactive exhibits.
export async function museumScene(game) {
  const { scene, camera, input, dialogue, faces } = game;

  scene.background = new THREE.Color(0x11161f);
  scene.fog = new THREE.Fog(0x11161f, 24, 64);
  scene.add(new THREE.AmbientLight(0x9aa4b8, 1.5));
  const key = new THREE.DirectionalLight(0xfff4e0, 1.15);
  key.position.set(6, 14, 4);
  key.castShadow = true;
  if (window.__keyLight) window.__keyLight.castShadow = false; // this scene lights its own shadows — the baseline key casting too would double the shadow pass
  scene.add(key);

  const mat = (c) => new THREE.MeshLambertMaterial({ color: c });

  // great hall: marble floor, tall walls, skylight strips
  const floor = new THREE.Mesh(new THREE.BoxGeometry(36, 0.2, 22), new THREE.MeshStandardMaterial({ color: 0x8a8478, roughness: 0.45, metalness: 0.15 }));
  floor.receiveShadow = true;
  scene.add(floor);
  for (const [w, h, d, x, z] of [
    [36, 8, 0.4, 0, -11], [36, 8, 0.4, 0, 11], [0.4, 8, 22, -18, 0], [0.4, 8, 22, 18, 0],
  ]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(0x6a6258));
    wall.position.set(x, h / 2, z);
    scene.add(wall);
  }
  // pilaster columns + clerestory windows — the real NASM great-hall rhythm.
  // flat walls read drab; the real museum has vertical stone bays and high glass.
  const pilMat = mat(0x7a7268);
  for (const px of [-15, -9, -3, 3, 9, 15]) {
    for (const pz of [-10.7, 10.7]) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.55, 8, 0.35), pilMat);
      pil.position.set(px, 4, pz);
      scene.add(pil);
    }
  }
  for (const pz of [-6, 0, 6]) {
    for (const px of [-17.7, 17.7]) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.35, 8, 0.55), pilMat);
      pil.position.set(px, 4, pz);
      scene.add(pil);
    }
  }
  // clerestory window strips — cool daylight glow high on the long walls
  const winMat = new THREE.MeshBasicMaterial({ color: 0xbfd8e8 });
  for (const wz of [-10.85, 10.85]) {
    for (const wx of [-12, -6, 0, 6, 12]) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.4), winMat);
      win.position.set(wx, 6.6, wz);
      if (wz > 0) win.rotation.y = Math.PI;
      scene.add(win);
    }
  }
  // warm accent lighting so the hall reads golden rather than dim grey
  const warm = new THREE.PointLight(0xffe8c0, 22, 30, 1.6);
  warm.position.set(0, 6.4, 0);
  scene.add(warm);
  // tall exhibit banners down the walls — the real Udvar-Hazy/Air&Space look
  function banner(x, z, ry, lines, bg, fg) {
    const c = document.createElement('canvas');
    c.width = 96; c.height = 256;
    const x2 = c.getContext('2d');
    x2.fillStyle = bg; x2.fillRect(0, 0, 96, 256);
    x2.fillStyle = fg;
    x2.font = 'bold 19px Arial'; x2.textAlign = 'center';
    lines.forEach((ln, li) => x2.fillText(ln, 48, 90 + li * 30));
    x2.fillStyle = 'rgba(255,255,255,.3)';
    x2.beginPath(); x2.arc(48, 46, 22, 0, 7); x2.fill();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const b = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 4.0), new THREE.MeshBasicMaterial({ map: t }));
    b.position.set(x, 4.4, z);
    b.rotation.y = ry;
    scene.add(b);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.7, 6), mat(0x222222));
    rod.rotation.z = Math.PI / 2;
    rod.position.set(x, 6.45, z);
    rod.rotation.y = ry;
    scene.add(rod);
  }
  banner(-10, -10.75, 0, ['APOLLO', '11'], '#1a2a4a', '#e8d8a0');
  banner(0, -10.75, 0, ['SPIRIT', 'OF', 'ST LOUIS'], '#4a1a1a', '#f0e8d0');
  banner(10, -10.75, 0, ['X-15'], '#1a3a2a', '#d0f0e0');
  banner(-16, 10.75, Math.PI, ['SATURN', 'V'], '#2a1a3a', '#e0d0f0');
  banner(16, 10.75, Math.PI, ['WRIGHT', '1903'], '#3a2a1a', '#f0e0c8');
  banner(-17.75, 0, Math.PI / 2, ['SPACE', 'SHUTTLE'], '#101a2a', '#c8d8f0');
  banner(17.75, 0, -Math.PI / 2, ['LUNAR', 'MODULE'], '#2a2a1a', '#f0f0c8');
  for (const [px, pz] of [[-8, -2], [0, 2], [8, -2]]) {
    const pool = new THREE.Mesh(new THREE.CircleGeometry(2.6, 24), new THREE.MeshBasicMaterial({ color: 0xfff8e0, transparent: true, opacity: 0.1 }));
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(px, 0.13, pz);
    scene.add(pool);
  }
  const bounds = [
    { minX: -18, maxX: 18, minZ: -11.4, maxZ: -10.9 }, { minX: -18, maxX: 18, minZ: 10.9, maxZ: 11.4 },
    { minX: -18.4, maxX: -17.9, minZ: -11.4, maxZ: 11.4 }, { minX: 17.9, maxX: 18.4, minZ: -11.4, maxZ: 11.4 },
  ];
  for (let sx = -12; sx <= 12; sx += 8) {
    const sky = new THREE.Mesh(new THREE.BoxGeometry(4, 0.1, 16), new THREE.MeshBasicMaterial({ color: 0x8ab8e8 }));
    sky.position.set(sx, 7.9, 0);
    scene.add(sky);
  }
  for (const [lx, lz] of [[-10, -5], [0, 0], [10, 5], [-10, 5], [10, -5]]) {
    const pt = new THREE.PointLight(0xfff0d8, 24, 18);
    pt.position.set(lx, 6, lz);
    scene.add(pt);
  }

  // suspended aircraft — the hall's signature
  function plane(color, scale = 1) {
    const g = new THREE.Group();
    const fus = new THREE.Mesh(new THREE.CapsuleGeometry(0.3 * scale, 2.2 * scale, 4, 8), mat(color));
    fus.rotation.z = Math.PI / 2;
    g.add(fus);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.9 * scale, 0.05 * scale, 2.6 * scale), mat(color));
    wing.position.x = 0.2 * scale;
    g.add(wing);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.5 * scale, 0.6 * scale, 0.05 * scale), mat(color));
    tail.position.set(-1.2 * scale, 0.3 * scale, 0);
    g.add(tail);
    const tailw = new THREE.Mesh(new THREE.BoxGeometry(0.4 * scale, 0.04 * scale, 1 * scale), mat(color));
    tailw.position.set(-1.15 * scale, 0.15 * scale, 0);
    g.add(tailw);
    return g;
  }
  const flyers = [];
  for (const [c, s, x, y, z, ry] of [
    [0xc84a3a, 1.3, -8, 2.9, -4, 0.4],
    [0xd8d8e0, 1.0, 2, 3.3, 2, -0.3],
    [0x3a5a8a, 0.8, 10, 2.8, -3, 0.9],
    [0xd8a83a, 1.1, 0.5, 3.1, -5.5, 0.35],
  ]) {
    const pl = plane(c, s);
    pl.position.set(x, y, z);
    pl.rotation.y = ry;
    scene.add(pl);
    flyers.push({ pl, baseY: y, off: Math.random() * 6 });
  }
  // rocket standing tall
  const rocket = new THREE.Group();
  const rbody = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, 5.5, 12), mat(0xe8e8e8));
  rbody.position.y = 2.75;
  rocket.add(rbody);
  const rnose = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.4, 12), mat(0x2a2a30));
  rnose.position.y = 6.2;
  rocket.add(rnose);
  for (let i = 0; i < 4; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.2, 0.6), mat(0xc84040));
    const a = (i / 4) * Math.PI * 2;
    fin.position.set(Math.cos(a) * 0.55, 0.7, Math.sin(a) * 0.55);
    fin.rotation.y = -a;
    rocket.add(fin);
  }
  rocket.position.set(6, 0, -5);
  scene.add(rocket);
  bounds.push({ minX: 11, maxX: 13, minZ: 5, maxZ: 7 });
  // lunar lander — angular gold foil
  const lander = new THREE.Group();
  const lbody = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, 1.6), new THREE.MeshStandardMaterial({ color: 0xc89830, metalness: 0.8, roughness: 0.3 }));
  lbody.position.y = 1.2;
  lander.add(lbody);
  const ltop = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 0.8, 8), mat(0x8a8a92));
  ltop.position.y = 2.1;
  lander.add(ltop);
  for (let i = 0; i < 4; i++) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.3, 6), mat(0x6a6a72));
    const a = (i / 4) * Math.PI * 2 + 0.78;
    leg.position.set(Math.cos(a) * 1.0, 0.6, Math.sin(a) * 1.0);
    leg.rotation.z = Math.cos(a) * 0.5;
    leg.rotation.x = -Math.sin(a) * 0.5;
    lander.add(leg);
  }
  lander.position.set(-6, 0, -5);
  scene.add(lander);
  bounds.push({ minX: -7.5, maxX: -4.5, minZ: -6.5, maxZ: -3.5 });
  // info desk + museum sign
  const desk = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.5, 1.05, 16), mat(0x3a3630));
  desk.position.set(0, 0.5, 9);
  scene.add(desk);
  bounds.push({ minX: -1.6, maxX: 1.6, minZ: 7.4, maxZ: 10.6 });
  const sgC = document.createElement('canvas');
  sgC.width = 1024; sgC.height = 128;
  const sg = sgC.getContext('2d');
  sg.fillStyle = '#141821'; sg.fillRect(0, 0, 1024, 128);
  sg.fillStyle = '#e8e0c8'; sg.font = 'bold 64px Georgia'; sg.textAlign = 'center';
  sg.fillText('AIR AND SPACE MUSEUM', 512, 88);
  const sgT = new THREE.CanvasTexture(sgC);
  sgT.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(12, 1.5), new THREE.MeshBasicMaterial({ map: sgT }));
  sign.position.set(0, 6.4, -10.8);
  scene.add(sign);
  // a few other visitors
  const visitors = [];
  for (let i = 0; i < 4; i++) {
    const p = makePerson({ top: [0x4a5a7a, 0x7a4a4a, 0x4a7a5a, 0x6a6a6a][i], bottom: 0x2a2a34, hair: 0x2a1a12, skin: 0xd0a080 });
    p.group.position.set(-6 + i * 4, 0, -2 + (i % 2) * 4);
    p.group.rotation.y = Math.random() * 6.28;
    scene.add(p.group);
    visitors.push(p);
  }

  // mark himself is here — your personal docent, unless you're playing as him
  if ((localStorage.getItem('cp-character') || 'christian') !== 'mark') {
    const markNpc = makePerson({ photo: faces.mark, top: 0x3a4a5c, bottom: 0x2c2c34, hair: 0x2a1c10, hairStyle: 'short', skin: 0xd8a880, name: 'Mark' });
    markNpc.group.position.set(1.6, 0, 4.8);
    markNpc.group.rotation.y = Math.PI;
    scene.add(markNpc.group);
    window.__markNpc = markNpc;
  }
  // display cases with models along the side walls
  for (const [cx, cz, ry] of [[-16.5, -4, Math.PI / 2], [-16.5, 2, Math.PI / 2], [16.5, -2, -Math.PI / 2], [16.5, 4, -Math.PI / 2]]) {
    const ped = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.0, 1.2), mat(0x3a3630));
    ped.position.set(cx, 0.5, cz);
    scene.add(ped);
    const vitrine = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.8, 1.0), new THREE.MeshStandardMaterial({ color: 0xa8d0e8, transparent: true, opacity: 0.22, roughness: 0.05 }));
    vitrine.position.set(cx, 1.45, cz);
    scene.add(vitrine);
    const model = plane([0xc84a3a, 0xd8d8e0, 0x3a5a8a, 0xc89830][Math.floor(Math.abs(cx + cz)) % 4], 0.3);
    model.position.set(cx, 1.4, cz);
    model.rotation.y = ry + Math.random();
    scene.add(model);
    bounds.push({ minX: cx - 0.8, maxX: cx + 0.8, minZ: cz - 0.8, maxZ: cz + 0.8 });
  }
  // wall murals: clouds-and-sky canvases between the windows
  for (const [mx, hue] of [[-14, '#3a5a8a'], [-5, '#4a6a9a'], [5, '#3a5a8a'], [14, '#4a6a9a']]) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 128;
    const xc = c.getContext('2d');
    const gr = xc.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, hue); gr.addColorStop(1, '#1a2a42');
    xc.fillStyle = gr; xc.fillRect(0, 0, 256, 128);
    xc.fillStyle = 'rgba(255,255,255,0.5)';
    for (let cl = 0; cl < 5; cl++) {
      xc.beginPath();
      xc.ellipse(30 + cl * 48, 90 - Math.random() * 30, 26, 10, 0, 0, 6.29);
      xc.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.2), new THREE.MeshBasicMaterial({ map: t }));
    m.position.set(mx, 4.4, -10.85);
    scene.add(m);
  }
  // floor medallion at center — the museum compass rose
  const med = new THREE.Mesh(new THREE.CircleGeometry(2.6, 32), new THREE.MeshStandardMaterial({ color: 0x6a6458, roughness: 0.3, metalness: 0.3 }));
  med.rotation.x = -Math.PI / 2;
  med.position.set(0, 0.115, 0);
  scene.add(med);
  const star2 = new THREE.Mesh(new THREE.CircleGeometry(1.4, 8), new THREE.MeshBasicMaterial({ color: 0xc8a040 }));
  star2.rotation.x = -Math.PI / 2;
  star2.position.set(0, 0.12, 0);
  scene.add(star2);

  // player — default mark if christian unchosen? respect the picker
  const hero = makePerson({ photo: faces.mark, top: 0x3a4a5c, bottom: 0x2c2c34, hair: 0x2a1c10, hairStyle: 'short', skin: 0xd8a880, ...playerIdentity(faces) });
  hero.group.position.set(0, 0, 4.5);
  hero.group.rotation.y = Math.PI;
  scene.add(hero.group);
  const player = new PlayerController(hero, input, bounds);
  const followCam = new FollowCam(camera);
  followCam.setRoom(-17.5, 17.5, -10.5, 10.5);
  followCam.snap(hero.group.position, hero.group.rotation.y);

  // the touchable moon rock — the real museum's most beloved interactive, a
  // small dark stone under glass with a worn-smooth spot from millions of hands
  const rockGrp = new THREE.Group();
  const rockPed = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 1.0, 10), mat(0x3a3a44));
  rockPed.position.y = 0.5; rockGrp.add(rockPed);
  const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), new THREE.MeshStandardMaterial({ color: 0x4a4a50, roughness: 0.55, metalness: 0.1 }));
  rock.position.y = 1.12; rock.rotation.set(0.4, 0.7, 0.2); rockGrp.add(rock);
  // glass cover ring leaving the top open — you touch the actual rock
  const cover = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.3, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0xc8d8e8, transparent: true, opacity: 0.22, roughness: 0.1, side: THREE.DoubleSide }));
  cover.position.y = 1.08; rockGrp.add(cover);
  const rimLight = new THREE.PointLight(0xfff0c0, 1.2, 2.5);
  rimLight.position.set(0, 1.6, 0); rockGrp.add(rimLight);
  rockGrp.position.set(7, 0, 6);
  scene.add(rockGrp);
  bounds.push({ minX: 6.4, maxX: 7.6, minZ: 5.4, maxZ: 6.6 });

  const interactions = new Interactions(scene);
  const say = (lines) => async () => { player.frozen = true; await dialogue.play(lines); player.frozen = false; };
  interactions.add({ pos: new THREE.Vector3(7, 0, 6), radius: 2.0, label: 'Touch the moon rock',
    action: async () => {
      player.frozen = true;
      await dialogue.play([
        { speaker: 'Mark', text: 'A piece of the actual moon. Apollo 17. Four billion years old and I just put my thumb on it. My thumb is now technically space-tested.' },
        { speaker: 'Christian', text: 'every kid in DC has touched this exact rock. it is the most-touched rock in human history. probably. do not fact check me.' },
      ]);
      player.frozen = false;
      try { sfxChime(); } catch {}
    },
  });
  interactions.add({ pos: new THREE.Vector3(-8, 0, -4), radius: 3.4, label: 'The red biplane', action: say([
    { speaker: 'Mark', text: 'Fabric and wire and pure audacity. People flew these before radio. Before parachutes, sometimes.' },
  ]) });

  // great-hall enrichment: wall banners, info pedestals, satellite hanging
  function wallBanner(x, z, ry, lines, bg) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 384;
    const x2 = c.getContext('2d');
    x2.fillStyle = bg;
    x2.fillRect(0, 0, 256, 384);
    x2.fillStyle = 'rgba(255,255,255,0.12)';
    for (let i = 0; i < 30; i++) x2.fillRect(Math.random() * 256, Math.random() * 384, 2, 2);
    x2.fillStyle = '#f5eeda';
    x2.font = 'bold 30px Georgia';
    x2.textAlign = 'center';
    lines.forEach((ln, i) => x2.fillText(ln, 128, 160 + i * 44));
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 3.3), new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 }));
    m.position.set(x, 3.4, z);
    m.rotation.y = ry;
    scene.add(m);
  }
  wallBanner(-17.7, -6, Math.PI / 2, ['MILESTONES', 'OF', 'FLIGHT'], '#28324a');
  wallBanner(-17.7, 2, Math.PI / 2, ['SPACE', 'RACE'], '#4a2838');
  wallBanner(17.7, -6, -Math.PI / 2, ['APOLLO', 'TO THE', 'MOON'], '#2a3c2c');
  wallBanner(17.7, 2, -Math.PI / 2, ['WRIGHT', 'BROTHERS', '1903'], '#3c3428');
  // ===== REAL SMITHSONIAN AIR & SPACE MATCH =====
  // Spirit of St. Louis — silver monoplane hanging center hall, the signature exhibit
  const spirit = new THREE.Group();
  const fus = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.18, 2.6, 10), mat(0xc8ccd4));
  fus.rotation.z = Math.PI / 2;
  spirit.add(fus);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 4.6), mat(0xb8bcc8));
  wing.position.set(0.3, 0.25, 0);
  spirit.add(wing);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.5, 0.9), mat(0xb8bcc8));
  tail.position.set(-1.3, 0.15, 0);
  spirit.add(tail);
  const prop = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.1, 0.12), mat(0x5a4a2a));
  prop.position.set(1.35, 0, 0);
  spirit.add(prop);
  // N-X-211 on the wing
  spirit.position.set(3.5, 5.2, 1.5);
  spirit.rotation.y = 0.6;
  scene.add(spirit);
  for (const wx of [[2.2, 1.5], [4.8, 1.5]]) {
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 3.4), mat(0x2a2a2a));
    wire.position.set(wx[0], 7.5, wx[1]);
    scene.add(wire);
  }
  // Wright Flyer — wood and muslin biplane on a low platform, the other marquee piece
  const flyer = new THREE.Group();
  const fmat = mat(0xd8cdb0);
  for (const wy of [0.35, 0.85]) {
    const fw = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.05, 0.9), fmat);
    fw.position.y = wy;
    flyer.add(fw);
  }
  for (const fx of [-1.1, -0.4, 0.4, 1.1]) {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 5), mat(0x6a4a2a));
    strut.position.set(fx, 0.6, 0);
    flyer.add(strut);
  }
  const skid1 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.06, 0.08), mat(0x6a4a2a));
  skid1.position.set(0, 0.1, 0.3);
  flyer.add(skid1);
  const skid2 = skid1.clone();
  skid2.position.z = -0.3;
  flyer.add(skid2);
  flyer.position.set(-5.5, 0.15, 6.5);
  flyer.rotation.y = -0.5;
  // propeller for the mash-game — twin blades on the nose
  const propG = new THREE.Group();
  for (const pa of [0, Math.PI / 2]) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.7, 0.1), mat(0x6a4a2e));
    blade.rotation.x = pa;
    propG.add(blade);
  }
  propG.position.set(1.5, 0.6, 0);
  flyer.add(propG);
  flyer.userData.prop = propG;
  scene.add(flyer);
  bounds.push({ minX: -7.2, maxX: -3.8, minZ: 5.4, maxZ: 7.6 });
  // the touchable moon rock — small dark rock on a pedestal under glass
  const moonPed = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 1.1, 10), mat(0x3a3f4a));
  moonPed.position.set(5.5, 0.55, 6.8);
  scene.add(moonPed);
  const moonRock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 0), mat(0x4a4438));
  moonRock.position.set(5.5, 1.2, 6.8);
  moonRock.rotation.set(0.4, 0.8, 0.2);
  scene.add(moonRock);
  const moonCase = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.45, 0.5), new THREE.MeshStandardMaterial({ color: 0xc8d8e8, transparent: true, opacity: 0.18, roughness: 0.05 }));
  moonCase.position.set(5.5, 1.25, 6.8);
  scene.add(moonCase);
  bounds.push({ minX: 5.1, maxX: 5.9, minZ: 6.4, maxZ: 7.2 });

  // hanging satellite mid-hall
  const sat = new THREE.Group();
  const satBody = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.9, 10), mat(0xb8bcc8));
  sat.add(satBody);
  const panelMat = mat(0x2244aa);
  for (const sgn of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.04, 0.6), panelMat);
    p.position.x = sgn * 1.2;
    sat.add(p);
    for (let gi = 0; gi < 3; gi++) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.05, 0.6), mat(0xd8c840));
      strip.position.set(sgn * (0.6 + gi * 0.55), 0, 0);
      sat.add(strip);
    }
  }
  sat.position.set(-3, 4.2, 2);
  sat.rotation.z = 0.3;
  scene.add(sat);
  sat.userData.baseY = 4.2;
  const satWire = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 3.5), mat(0x2a2a2a));
  satWire.position.set(-3, 7.5, 2);
  scene.add(satWire);
  // info pedestals with plaque tops
  function pedestal(x, z, ry) {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.0, 0.5), mat(0x3a3f4a));
    base.position.y = 0.5;
    g.add(base);
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.02, 0.34), mat(0x8a7a4a));
    plaque.position.set(0, 1.02, 0);
    plaque.rotation.x = -0.4;
    g.add(plaque);
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    scene.add(g);
    bounds.push({ minX: x - 0.35, maxX: x + 0.35, minZ: z - 0.35, maxZ: z + 0.35 });
  }
  pedestal(-4, 4.5, 0.4); pedestal(4, 4.5, -0.4); pedestal(0, -4.5, 0);

  // Wright Flyer mash-game: pedal-power the 1903 crate — mash fast enough and she lifts
  const wg = { active: false, mashes: 0, t: 0, lift: 0, cooldown: 0 };
  window.__museumWright = wg;
  window.addEventListener('keydown', (e) => { if (wg.active && (e.key === 'e' || e.key === 'E')) wg.mashes++; });
  // mobile: the E/action button is #action-btn — count its taps too
  // mash counts taps anywhere on the play area — players naturally hammer the
  // middle of the screen, not the small action button. UI chrome is excluded.
  document.addEventListener('touchstart', (e) => {
    if (!wg.active) return;
    const t = e.target;
    if (t && t.closest && t.closest('#exit-to-menu, #map-open, #menu-button, #cp-map, #dialogue-box')) return;
    wg.mashes++;
  }, { passive: true });
  interactions.add({ pos: new THREE.Vector3(-5.5, 0, 6.5), radius: 2.2, label: 'Pedal the Wright Flyer', action: async () => {
    if (wg.active || wg.cooldown > 0) return;
    wg.active = true;
    wg.mashes = 0;
    wg.t = 0;
    wg.cooldown = 16;
    setObjective('MASH ✦ — pedal power! Get her airborne!', 6000);
  } });
  interactions.add({ pos: new THREE.Vector3(5.5, 0, 6.8), radius: 1.8, label: 'Touch the moon rock', action: async () => {
    player.frozen = true;
    await dialogue.play([
      { speaker: 'Christian', text: 'It’s… a rock. From the MOON. I’m touching the moon.' },
      { speaker: 'Mark', text: 'They let you touch it. Four billion years old and you can just — put your finger on it. I’m fine. I’m not crying. There’s dust in the hall, that’s all.' },
      { speaker: 'Christian', text: 'You’re crying at the moon rock.' },
      { speaker: 'Mark', text: 'IT WAS IN SPACE, Christian.' },
      { speaker: 'Christian', text: 'I am touching the moon. On Christmas Eve. In the same week I hung clothes at a swap.' },
      { speaker: 'Mark', text: 'Range. You have range.' },
    ]);
    player.frozen = false;
  } });
  interactions.add({ pos: new THREE.Vector3(3.5, 0, 1.5), radius: 2.4, label: 'Spirit of St. Louis', action: say([
    { speaker: 'Mark', text: 'Lindbergh flew that — THAT exact plane — solo across the Atlantic. Thirty-three hours. No co-pilot, no bathroom, no backup plan.' },
    { speaker: 'Christian', text: 'No bathroom?' },
    { speaker: 'Mark', text: 'THAT is what you took from this story.' },
  ]) });
  // THE LAUNCH BUTTON — the museum's centerpiece toy: countdown, rumble, smoke, liftoff
  const launchBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.12, 14), new THREE.MeshStandardMaterial({ color: 0xd82a2a, roughness: 0.3, emissive: 0x881111, emissiveIntensity: 0.7 }));
  launchBtn.position.set(7.6, 1.05, -3.4);
  scene.add(launchBtn);
  const launchPed = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 1.0, 8), mat(0x3a3a40));
  launchPed.position.set(7.6, 0.5, -3.4);
  scene.add(launchPed);
  const launch = { active: false, t: 0, smoke: [], cooldown: 0 };
  window.__museumLaunch = launch;
  interactions.add({ pos: new THREE.Vector3(7.6, 0, -3.4), radius: 1.7, label: 'THE BIG RED BUTTON', action: async () => {
    if (launch.active || launch.cooldown > 0) return;
    launch.active = true;
    launch.t = 0;
    launch.cooldown = 14;
    player.frozen = true;
    dialogue.play([
      { speaker: 'Mark', text: 'You pressed it. You actually pressed the button that says do not press. T-minus 3… 2… 1…' },
    ]).then(() => { player.frozen = false; });
  }});

  interactions.add({ pos: new THREE.Vector3(6, 0, -5), radius: 3.4, label: 'The rocket', action: say([
    { speaker: 'Mark', text: 'Every gram on a rocket fights for its life. Engineering as a contact sport. Beautiful.' },
    { speaker: 'Christian', text: 'You get this look on your face every time. Every single time.' },
  ]) });
  interactions.add({ pos: new THREE.Vector3(-6, 0, -5), radius: 3.4, label: 'The lunar lander', action: say([
    { speaker: 'Mark', text: 'They landed on the moon in something that looks like a craft project. Gold foil and grit.' },
  ]) });
  interactions.add({ pos: new THREE.Vector3(0, 0, 9.8), radius: 2.6, label: 'Ask the info desk', action: say([
    { speaker: 'Christian', text: 'Mark has now explained the lander to three separate strangers. The docents are taking notes. From HIM.' },
  ]) });
  interactions.add({ pos: new THREE.Vector3(2, 0, 2), radius: 3.0, label: 'The white plane', action: say([
    { speaker: 'Mark', text: 'The suspended gallery is the best room in DC. Fight me. Actually do not, I will cry about airplanes.' },
  ]) });
  interactions.add({ pos: new THREE.Vector3(0, 0, -8), radius: 3.2, label: 'Look up', action: say([
    { speaker: 'Christian', text: 'A whole ceiling of flying machines. This is Mark\u2019s cathedral.' },
    { speaker: 'Mark', text: 'When I was nine my dad brought me here and I cried at the X-15. Actually cried. In public.' },
    { speaker: 'Christian', text: 'You are tearing up right now.' },
    { speaker: 'Mark', text: 'It is a VERY fast plane, Christian.' },
  ]) });

  // ---- paper airplane station minigame ----
  const station = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.9, 0.9), mat(0x5a4a38));
  station.position.set(10, 0.45, 8);
  scene.add(station);
  bounds.push({ minX: 9.2, maxX: 10.8, minZ: 7.5, maxZ: 8.5 });
  const paperOnTable = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.5, 4), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }));
  paperOnTable.rotation.x = Math.PI / 2;
  paperOnTable.position.set(10, 0.95, 8);
  scene.add(paperOnTable);

  const fl = { active: false, plane: null, vx: 0, vy: 0, heading: 0, rings: [], score: 0, done: false };
  function ringAt(x, y, z) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.08, 8, 24), new THREE.MeshStandardMaterial({ color: 0x40c8ff, emissive: 0x2090c0, emissiveIntensity: 0.7 }));
    r.position.set(x, y, z);
    r.visible = false;
    scene.add(r);
    return r;
  }
  for (const [rx, ry, rz] of [[0, 2.2, 2], [-4, 2.8, -3], [3, 3.2, -7], [-1, 2.4, -9]]) fl.rings.push(ringAt(rx, ry, rz));

  interactions.add({ pos: new THREE.Vector3(10, 0, 7), radius: 2.2, label: 'Paper airplane station', action: async () => {
    if (fl.active) return;
    player.frozen = true;
    if (!fl.done) {
      await dialogue.play([
        { speaker: 'Mark', text: 'The paper airplane station. Aerodynamics for the people. Watch this — a perfect dart fold.' },
        { speaker: 'Christian', text: 'Steer with left and right, hold forward to keep lift. Through the rings!' },
      ]);
    }
    fl.active = true;
    fl.score = 0;
    fl.heading = Math.PI;
    fl.vy = 0.6;
    const dart = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.7, 4), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }));
    dart.position.set(hero.group.position.x, 1.6, hero.group.position.z - 0.5);
    dart.rotation.x = -Math.PI / 2;
    scene.add(dart);
    fl.plane = dart;
    for (const r of fl.rings) { r.visible = true; r.userData.hit = false; r.material.emissiveIntensity = 0.7; }
    setObjective('FLY! steer with the joystick · hold forward for lift · thread the rings!');
  }});

  const pickups = new Pickups(scene);
  const invC = inventory();
  pickups.add(makeCameraMesh(), -16, -8, 'camera-museum-1', () => { invC.cameras++; sfxChime(); showObjective('📷 vintage camera for Stacy — left behind the display case!', 2500); });
  pickups.add(makeRecordMesh(), 15, 8, 'record-museum-1', () => { invC.records++; sfxChime(); showObjective('🎵 vinyl record — someone hid it by the vitrines!', 2500); });

  const chatter = makeChatter(scene, visitors, ['✈️','🚀','🌕','🤔','📸']);
  setTimeout(() => phoneText('Mark', 'do NOT touch the x-15. actually you can&#39;t reach it. but don&#39;t think about it'), 6000);
  window.__sceneHint = 'WASD — move · E — interact · explore the hall';
  setObjective('Air & Space — fly the paper airplane station, and whatever you do, do not press the big red button.');

  setTimeout(() => phoneText('Olivia', 'tell mark if he cries at the moon rock again I am telling everyone at the swap'), 11000);
  return {
    update(dt) {
      window.__sceneHooks = { interactions, player, christian: hero, self: this };
      player.update(dt);
      // ambient big quiet hall — air handling hush
      if (!this._amb) { try { this._amb = positionalLoop({ type: 'noise', freq: 180, x: 0, z: 0, maxDist: 24, gain: 0.025, rate: 5 }); } catch {} }
      if (this._amb) this._amb.update(player.person.group.position.x, player.person.group.position.z);
      sat.rotation.y += dt * 0.2;
      // rocket launch spectacle: countdown rumble, smoke ring, liftoff + reset
      if (launch.cooldown > 0) launch.cooldown -= dt;
      if (launch.active) {
        launch.t += dt;
        const lt = launch.t;
        // rumble the whole camera a touch through the burn
        if (window.__gameCamera && lt < 4.5) {
          window.__gameCamera.position.x += (Math.random() - 0.5) * 0.05;
          window.__gameCamera.position.y += (Math.random() - 0.5) * 0.04;
        }
        // ignition flash + smoke puffs at the base
        if (lt > 1.2 && launch.smoke.length < 26 && Math.random() < 0.6) {
          const puff = new THREE.Mesh(
            new THREE.SphereGeometry(0.3 + Math.random() * 0.3, 6, 6),
            new THREE.MeshBasicMaterial({ color: 0xd8d8d8, transparent: true, opacity: 0.65 })
          );
          puff.position.set(6 + (Math.random() - 0.5) * 1.2, 0.3, -5 + (Math.random() - 0.5) * 1.2);
          scene.add(puff);
          launch.smoke.push({ m: puff, t: 0 });
        }
        for (let si = launch.smoke.length - 1; si >= 0; si--) {
          const sm = launch.smoke[si];
          sm.t += dt;
          sm.m.scale.setScalar(1 + sm.t * 2.6);
          sm.m.position.y += dt * 0.5;
          sm.m.material.opacity = Math.max(0, 0.65 - sm.t * 0.45);
          if (sm.t > 1.6) { scene.remove(sm.m); sm.m.geometry.dispose(); sm.m.material.dispose(); launch.smoke.splice(si, 1); }
        }
        // liftoff: rocket rises on a flame, hovers at the skylight, settles back
        if (!launch.flame && lt > 1.2) {
          launch.flame = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.6, 8), new THREE.MeshBasicMaterial({ color: 0xffa030, transparent: true, opacity: 0.9 }));
          launch.flame.rotation.x = Math.PI;
          scene.add(launch.flame);
        }
        if (launch.flame) {
          let rise = 0;
          if (lt > 1.4 && lt < 3.4) rise = (lt - 1.4) * 1.4;
          else if (lt >= 3.4 && lt < 4.6) rise = 2.8;
          else if (lt >= 4.6 && lt < 6.6) rise = 2.8 - (lt - 4.6) * 1.4;
          rocket.position.y = rise;
          launch.flame.position.set(6, rise - 0.8, -5);
          launch.flame.visible = lt > 1.4 && lt < 6.4;
          launch.flame.scale.y = 1 + Math.sin(lt * 30) * 0.25;
          rocket.rotation.y += dt * 0.4;
        }
        if (lt >= 6.8) {
          launch.active = false;
          rocket.position.y = 0;
          if (launch.flame) { scene.remove(launch.flame); launch.flame.geometry.dispose(); launch.flame.material.dispose(); launch.flame = null; }
          dialogue.play([{ speaker: 'Mark', text: 'A flawless museum-quality launch. Werner von Braun sheds a single tear. The docents are looking. Act natural.' }]);
        }
      }
      chatter.update(dt);
      if (!fl.active) followCam.update(dt, hero.group.position);
      pickups.update(dt, hero.group.position);
      const nearI = interactions.nearest(hero.group.position);
      const promptEl = document.getElementById('interact-prompt');
      if (nearI && !player.frozen) {
        promptEl.textContent = 'E — ' + nearI.label;
        promptEl.classList.remove('hidden');
      } else if (promptEl) promptEl.classList.add('hidden');
      if (nearI && !player.frozen && input.consumeInteract()) nearI.action();
      if (fl.active && fl.plane) {
        const pl = fl.plane;
        const steer = (input.keys.has('ArrowLeft') || input.keys.has('KeyA') || input.joyX < -0.3) ? 1 : (input.keys.has('ArrowRight') || input.keys.has('KeyD') || input.joyX > 0.3) ? -1 : 0;
        fl.heading += steer * dt * 1.9;
        const lift = (input.keys.has('ArrowUp') || input.keys.has('KeyW') || input.joyY < -0.3) ? 1.15 : 0;
        fl.vy += (-0.55 + lift * 0.9) * dt;
        fl.vy = Math.max(-1.4, Math.min(0.9, fl.vy));
        const spd = 4.2;
        pl.position.x += Math.sin(fl.heading) * spd * dt;
        pl.position.z += Math.cos(fl.heading) * spd * dt;
        pl.position.y += fl.vy * dt * 2.2;
        pl.rotation.z = -steer * 0.5;
        pl.rotation.y = fl.heading + Math.PI;
        pl.position.x = Math.max(-16, Math.min(16, pl.position.x));
        pl.position.z = Math.max(-9.5, Math.min(9.5, pl.position.z));
        camera.position.lerp(new THREE.Vector3(pl.position.x - Math.sin(fl.heading) * 4.2, pl.position.y + 2.3, pl.position.z - Math.cos(fl.heading) * 4.2), 0.1);
        camera.lookAt(pl.position.x + Math.sin(fl.heading) * 2.5, pl.position.y - 0.3, pl.position.z + Math.cos(fl.heading) * 2.5);
        for (const r of fl.rings) {
          if (!r.userData.hit && pl.position.distanceTo(r.position) < 0.95) {
            r.userData.hit = true;
            r.material.emissiveIntensity = 2.2;
            r.material.color.set(0x60ff80);
            fl.score++;
            showObjective('RING! ' + fl.score + '/4', 1200);
          }
        }
        if (pl.position.y <= 0.15) {
          fl.active = false;
          fl.done = true;
          scene.remove(pl);
          fl.plane = null;
          for (const r of fl.rings) r.visible = false;
          const lines = fl.score >= 3
            ? [{ speaker: 'Mark', text: 'FOUR-ring aerobatics! The Smithsonian should hire you. I mean it. I know the director. I do not know the director.' }]
            : fl.score >= 1
              ? [{ speaker: 'Mark', text: 'Respectable glide ratio! Bernoulli would nod politely. Try again — the rings are right there.' }]
              : [{ speaker: 'Christian', text: 'The lawn dart approach. Bold. The floor appreciated it.' }];
          player.frozen = true;
          dialogue.play(lines).then(() => {
            player.frozen = false;
            if (fl.score >= 3) try { localStorage.setItem('cp-done-museum', '1'); } catch {}
            followCam.snap(hero.group.position, hero.group.rotation.y);
          });
        }
      }
            // wright flyer mash-game logic
      if (wg.cooldown > 0) wg.cooldown -= dt;
      if (wg.active) {
        wg.t += dt;
        // prop spin rate follows mashing; lift builds past a threshold
        const rate = Math.min(1, wg.mashes / 30);
        if (flyer.userData.prop) flyer.userData.prop.rotation.x += dt * (2 + rate * 26);
        const targetLift = wg.mashes >= 26 && wg.t > 2 ? 0.85 : wg.mashes >= 12 ? 0.3 : 0;
        wg.lift += (targetLift - wg.lift) * Math.min(1, dt * 2.5);
        flyer.position.y = 0.15 + wg.lift;
        flyer.rotation.z = Math.sin(wg.t * 9) * 0.012 * (0.3 + rate);
        const remain = Math.max(0, 6 - wg.t);
        if (wg.t > 0.5) showObjective('pedal! pedal! — ' + wg.mashes + ' pedals · ' + remain.toFixed(0) + 's', 400);
        if (wg.t >= 6) {
          wg.active = false;
          flyer.position.y = 0.15;
          flyer.rotation.z = 0;
          const won = wg.mashes >= 26;
          player.frozen = true;
          dialogue.play(won
            ? [{ speaker: 'Mark', text: 'LIFTOFF! Twelve seconds at Kitty Hawk and six in the Smithsonian! The brothers are applauding in the marble.' }, { speaker: 'Christian', text: 'My legs are the twentieth century now.' }]
            : [{ speaker: 'Mark', text: wg.mashes + ' pedals. The flyer believes in you but gravity does not. Again — pedal harder!' }]).then(() => { player.frozen = false; });
          if (won) try { localStorage.setItem('cp-done-wright', '1'); } catch {}
          setObjective('Air & Space — fly the paper airplane station, and whatever you do, do not press the big red button.');
        }
      }
      const t = performance.now() / 1000;
      for (const f of flyers) f.pl.position.y = f.baseY + Math.sin(t * 0.5 + f.off) * 0.08;
      for (const v of visitors) v.animateIdle(t);
    },
  };
}
