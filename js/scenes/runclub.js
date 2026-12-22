import * as THREE from 'three';
import { nightSky, skyDome, snowGround } from '../engine/textures.js';
import { surface } from '../engine/finish.js';
import { makePerson } from '../engine/character.js';
import { choice } from '../engine/core.js';
import { positionalLoop } from '../engine/sfx.js';

// Kylie's Run Club — Wootton High School track. Marathon prep: hurdles,
// racing three other runners, two laps, best lap time wins. SPACE / tap
// to jump. Hitting a hurdle costs you speed.
export async function runclubScene(game) {
  const { scene, camera, input, dialogue, faces } = game;

  scene.background = new THREE.Color(0x17253e);
  skyDome(scene, nightSky());
  scene.fog = new THREE.Fog(0x273552, 21, 70);
  scene.add(new THREE.HemisphereLight(0xc8dcff, 0x94828a, 1.72));
  const mat = (color) => new THREE.MeshLambertMaterial({ color });

  // Stadium fittings and hurdles share two draws, lit metal and luminous paint.
  const fittings = [], lamps = [];
  const part = new THREE.Object3D();
  function box(x, y, z, w, h, d, color, yaw = 0, batch = fittings) {
    part.position.set(x, y, z);
    part.scale.set(w, h, d);
    part.rotation.y = yaw;
    part.updateMatrix();
    batch.push({ matrix: part.matrix.clone(), color });
  }
  function install(batch, material) {
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), material, batch.length);
    const color = new THREE.Color();
    batch.forEach((entry, i) => {
      mesh.setMatrixAt(i, entry.matrix);
      mesh.setColorAt(i, color.setHex(entry.color));
    });
    scene.add(mesh);
  }

  const A = 18, B = 10, TAU = Math.PI * 2;
  const laneWidth = 1.1;
  function tangentAngle(theta) {
    return Math.atan2(-A * Math.sin(theta), B * Math.cos(theta));
  }
  // Offset along the normal, keeping each lane equally wide around the bends.
  function onTrack(target, theta, offset, y) {
    const angle = tangentAngle(theta);
    target.set(A * Math.cos(theta) + offset * Math.cos(angle), y,
      B * Math.sin(theta) - offset * Math.sin(angle));
  }
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(64, 48), new THREE.MeshStandardMaterial({
    map: surface('turf', 19, 14), roughness: 1, color: 0xb9daba,
  }));
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.y = -0.018;
  lawn.receiveShadow = true;
  scene.add(lawn);
  const snow = new THREE.Mesh(new THREE.PlaneGeometry(156, 156),
    new THREE.MeshLambertMaterial({ map: snowGround(18, 18), color: 0x9daed1 }));
  snow.position.y = -0.04;
  snow.rotation.x = -Math.PI / 2;
  scene.add(snow);

  // Track and paint form a single continuous ribbon. Vertex shading bakes the
  // four banks of floodlights into the rubber without a dynamic light per pole.
  const positions = [], uvs = [], colors = [], indices = [];
  const point = new THREE.Vector3(), paint = new THREE.Color();
  function strip(inner, outer, color) {
    for (let i = 0; i <= 144; i++) {
      const theta = i * TAU / 144;
      const first = positions.length / 3;
      const light = 0.76 + 0.38 * Math.sin(2 * theta) ** 2;
      paint.setHex(color).multiplyScalar(light);
      for (const offset of [inner, outer]) {
        onTrack(point, theta, offset, 0);
        positions.push(point.x, point.y, point.z);
        uvs.push(point.x, point.z);
        colors.push(paint.r, paint.g, paint.b);
      }
      if (i) indices.push(first - 2, first, first - 1, first - 1, first, first + 1);
    }
  }
  for (let lane = -2; lane <= 2; lane++) {
    const edge = (lane - 0.5) * laneWidth;
    strip(edge - 0.025, edge + 0.025, 0xfff5dc);
    strip(edge + 0.025, edge + laneWidth - 0.025, lane === 0 ? 0xd55d45 : lane % 2 ? 0xa63732 : 0xb64839);
  }
  strip(2.5 * laneWidth - 0.025, 2.5 * laneWidth + 0.025, 0xfff5dc);
  const trackGeo = new THREE.BufferGeometry();
  trackGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  trackGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  trackGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  trackGeo.setIndex(indices);
  trackGeo.computeVertexNormals();
  const track = new THREE.Mesh(trackGeo, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.86, normalMap: surface('asphalt_02', 0.36, 0.36, true),
    normalScale: new THREE.Vector2(0.5, 0.5),
  }));
  track.receiveShadow = true;
  scene.add(track);
  // Chequered finish and stagger marks along the bends.
  for (let i = 0; i < 24; i++) {
    for (let row = 0; row < 2; row++) {
      box(A + (i - 11.5) * 0.23, 0.004, row * 0.23 - 0.115, 0.23, 0.006, 0.23,
        (i + row) % 2 ? 0x182034 : 0xfff4df);
    }
  }
  for (let i = 1; i < 32; i++) {
    const angle = i * TAU / 32;
    onTrack(point, angle, 2.55, 0.005);
    box(point.x, point.y, point.z, 0.3, 0.006, 0.09, 0xffeee0, tangentAngle(angle));
  }

  // ---- Wootton signage — unmistakable ----
  function bigSign(text, sub, w, h, x, y, z, ry = 0) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    const x2 = c.getContext('2d');
    x2.fillStyle = '#1a2a4a';
    x2.fillRect(0, 0, 512, 256);
    x2.strokeStyle = '#c8a040'; x2.lineWidth = 10;
    x2.strokeRect(8, 8, 496, 240);
    x2.fillStyle = '#f0d060';
    x2.font = 'bold 64px Georgia';
    x2.textAlign = 'center';
    x2.fillText(text, 256, 118, 464);
    x2.fillStyle = '#e8e8e8';
    x2.font = 'italic 32px Georgia';
    x2.fillText(sub, 256, 180, 458);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }));
    m.position.set(x, y, z);
    m.rotation.y = ry;
    scene.add(m);
    return m;
  }
  bigSign('WOOTTON', 'P A T R I O T S', 7, 3.5, 0, 4.15, 19, Math.PI);
  bigSign("KYLIE'S RUN CLUB", 'marathon prep — respect the grind', 5, 2.5, -24.9, 4.6, 0, Math.PI / 2);
  for (const side of [-1, 1]) {
    box(side * 2.75, 1.3, 19.1, 0.16, 2.6, 0.16, 0x465164);
    box(-25, 1.75, side * 1.9, 0.16, 3.5, 0.16, 0x465164);
  }

  // stadium scoreboard at the far end — animated clock
  const sbC = document.createElement('canvas');
  sbC.width = 512; sbC.height = 288;
  const sbx = sbC.getContext('2d');
  const sbT = new THREE.CanvasTexture(sbC);
  sbT.colorSpace = THREE.SRGBColorSpace;
  function drawScoreboard(secs) {
    sbx.fillStyle = '#101418';
    sbx.fillRect(0, 0, 512, 288);
    sbx.strokeStyle = '#c8a040';
    sbx.lineWidth = 8;
    sbx.strokeRect(6, 6, 500, 276);
    sbx.fillStyle = '#f0d060';
    sbx.font = 'bold 44px Arial';
    sbx.textAlign = 'center';
    sbx.fillText('WOOTTON PATRIOTS', 256, 62);
    sbx.fillStyle = '#ff5040';
    sbx.font = 'bold 92px monospace';
    const mm = Math.floor(secs / 60), ss = Math.floor(secs % 60);
    sbx.fillText(mm + ':' + String(ss).padStart(2, '0'), 256, 176);
    sbx.fillStyle = '#e8e8e8';
    sbx.font = '28px Arial';
    sbx.fillText('TURKEY TROT — LAP TIMER', 256, 240);
    sbT.needsUpdate = true;
  }
  drawScoreboard(0);
  const scoreboard = new THREE.Mesh(new THREE.PlaneGeometry(6, 3.4), new THREE.MeshBasicMaterial({ map: sbT }));
  scoreboard.position.set(0, 5.2, -21);
  scene.add(scoreboard);
  for (const spx of [-2.4, 2.4]) {
    const sbPost = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.6, 8), mat(0x4a5058));
    sbPost.position.set(spx, 1.8, -21.1);
    scene.add(sbPost);
  }
  // concession stand with striped awning — it is not a real turkey trot without hot chocolate
  const stand = new THREE.Group();
  const standBody = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.2, 1.8), mat(0x8a6a4a));
  standBody.position.y = 1.1;
  stand.add(standBody);
  const awnC = document.createElement('canvas');
  awnC.width = 256; awnC.height = 64;
  const aw = awnC.getContext('2d');
  for (let si = 0; si < 8; si++) {
    aw.fillStyle = si % 2 ? '#c03838' : '#f0ead8';
    aw.fillRect(si * 32, 0, 32, 64);
  }
  const awnT = new THREE.CanvasTexture(awnC);
  awnT.colorSpace = THREE.SRGBColorSpace;
  const awning2 = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.06, 1.1), new THREE.MeshStandardMaterial({ map: awnT, roughness: 0.85 }));
  awning2.position.set(0, 2.35, 1.2);
  awning2.rotation.x = 0.25;
  stand.add(awning2);
  const standSignC = document.createElement('canvas');
  standSignC.width = 256; standSignC.height = 64;
  const ss2 = standSignC.getContext('2d');
  ss2.fillStyle = '#3a2a1a';
  ss2.fillRect(0, 0, 256, 64);
  ss2.fillStyle = '#ffd663';
  ss2.font = 'bold 30px Georgia';
  ss2.textAlign = 'center';
  ss2.fillText('HOT COCOA · CIDER', 128, 42, 232);
  const ssT = new THREE.CanvasTexture(standSignC);
  ssT.colorSpace = THREE.SRGBColorSpace;
  const standSign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), new THREE.MeshBasicMaterial({ map: ssT }));
  standSign.position.set(0, 1.75, 0.95);
  stand.add(standSign);
  stand.position.set(17, 0, -18);
  stand.rotation.y = -0.5;
  scene.add(stand);

  // Clear the outside lanes on both straights. Keep the rail lights visible
  // against the dark uniforms without putting point lights on the track.
  for (const side of [-1, 1]) {
    for (let r = 0; r < 4; r++) {
      const z = side * (14.6 + r * 0.88);
      box(0, 0.39 + r * 0.5, z, 16, 0.12, 0.66, 0x9ba7b2);
      box(0, 0.22 + r * 0.5, z + side * 0.25, 16, 0.4, 0.09, 0x344764);
      for (let x = -8; x <= 8; x += 2) {
        box(x, 0.2 + r * 0.25, z, 0.065, 0.4 + r * 0.5, 0.12, 0x535e6a);
      }
    }
    for (let x = -8; x <= 8; x += 2) {
      box(x, 2.35, side * 17.6, 0.06, 1.45, 0.06, 0x9ba7b2);
    }
    box(0, 3.08, side * 17.6, 16.1, 0.08, 0.07, 0x9ba7b2);
    for (let i = 0; i < 49; i++) {
      box(-8 + i / 3, 3.02 - Math.abs(Math.sin(i * Math.PI / 12)) * 0.18, side * 17.55,
        0.072, 0.09, 0.072, i % 4 ? 0xffd896 : 0xe65140, 0, lamps);
    }
  }
  // real spectators in the front rows — proper people, seated, watching the race
  const specCfg = [
    { x: -6, r: 0, top: 0x8a3a4a, bottom: 0x2a2a3a, hair: 0x2a1a12, skin: 0xd0a080 },
    { x: -2, r: 0, top: 0x3a5a8a, bottom: 0x3a3a3a, hair: 0x4a3a20, skin: 0xc89878 },
    { x: 2.5, r: 1, top: 0x4a7a4a, bottom: 0x2a2a2a, hair: 0x1a1a1a, skin: 0x8a5a3a },
    { x: 6, r: 0, top: 0xd0d0d0, bottom: 0x4a4a5a, hair: 0x6a5a4a, skin: 0xe0b090 },
    { x: 4.5, r: 2, top: 0x6a3a6a, bottom: 0x2a2a3a, hair: 0x3a2a1a, skin: 0xd0a080 },
  ];
  for (const cfg of window.__lowPower ? specCfg.slice(0, 2) : specCfg) {
    const spec = makePerson({ ...cfg, party: true });
    spec.group.scale.setScalar(0.9);
    spec.sit(0.45 + cfg.r * 0.5);
    spec.group.position.z = -14.6 - cfg.r * 0.88 + 0.12;
    spec.group.position.x = cfg.x;
    scene.add(spec.group);
    const opposite = spec.group.clone();
    opposite.rotation.y = Math.PI;
    opposite.position.z *= -1;
    opposite.position.x = -cfg.x+.48;
    scene.add(opposite);
  }
  // water station near the finish — folding table, cups, cooler
  const wt = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.7), mat(0xd8d8d8));
  wt.position.set(20.6, 0.75, 3);
  scene.add(wt);
  for (const [lx, lz] of [[20, 2.7], [21.2, 2.7], [20, 3.3], [21.2, 3.3]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.75, 6), mat(0x8a8a8a));
    leg.position.set(lx, 0.37, lz);
    scene.add(leg);
  }
  const cooler = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.5, 10), mat(0x3a7ac0));
  cooler.position.set(20.2, 1.05, 3);
  scene.add(cooler);
  for (let cx = 0; cx < 4; cx++) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.03, 0.09, 8), mat(0xf0f0f0));
    cup.position.set(20.7 + cx * 0.18, 0.84, 3.1);
    scene.add(cup);
  }
  for (let i = 0; i < 5; i++) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.32, 8), mat(0xe86a20));
    onTrack(cone.position, 0.17 + i * 0.16, -3.2, 0.15);
    scene.add(cone);
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.07, 0.06, 8), mat(0xf0f0f0));
    stripe.position.copy(cone.position);
    scene.add(stripe);
  }

  for (const [x, z] of [[-17, -14], [17, -14], [-17, 14], [17, 14]]) {
    const yaw = Math.atan2(-x, -z);
    box(x, 4.35, z, 0.2, 8.7, 0.2, 0x8593a3);
    box(x, 8.7, z, 2.7, 1.24, 0.23, 0x38485a, yaw);
    for (let row = -1; row <= 1; row++) {
      for (let i = -3; i <= 3; i++) {
        box(x + Math.cos(yaw) * i * 0.37, 8.7 + row * 0.38, z - Math.sin(yaw) * i * 0.37,
          0.3, 0.31, 0.27, 0xfff8e4, yaw, lamps);
      }
    }
  }
  // field goal posts at both ends of the infield
  for (const gz of [-6.5, 6.5]) {
    const gp = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.4, 6), mat(0xe8c840));
    post.position.y = 1.7;
    gp.add(post);
    const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.4, 6), mat(0xe8c840));
    cross.rotation.z = Math.PI / 2;
    cross.position.y = 2.6;
    gp.add(cross);
    for (const ux of [-1.7, 1.7]) {
      const up = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 6), mat(0xe8c840));
      up.position.set(ux, 3.7, 0);
      gp.add(up);
    }
    gp.position.set(0, 0, gz);
    scene.add(gp);
  }

  // School facade, lit classrooms, snow-covered roof and perimeter pines.
  const school = new THREE.Mesh(new THREE.BoxGeometry(30, 8, 9),
    new THREE.MeshLambertMaterial({ map: surface('red_brick', 8, 2) }));
  school.position.set(0, 4, -35);
  scene.add(school);
  box(0, 8.07, -35, 30.5, 0.28, 9.4, 0xcdd7e7);
  for (let row = 0; row < 2; row++) {
    const y = 2.3 + row * 3.5;
    box(0, y - 1.26, -30.4, 30.05, 0.16, 0.28, 0xb9a99b);
    for (let col = -6; col <= 6; col++) {
      const x = col * 2.25;
      box(x, y, -30.42, 1.86, 2.14, 0.18, 0x1b2c43);
      const lit = (col + row) % 3;
      for (const side of [-1, 1]) {
        box(x + side * 0.43, y, -30.3, 0.78, 1.93, 0.04, lit ? 0xffd295 : 0x475778, 0, lamps);
      }
    }
  }
  const pine = new THREE.TextureLoader().load('assets/pine.webp');
  pine.colorSpace = THREE.SRGBColorSpace;
  const trees = new THREE.InstancedMesh(new THREE.PlaneGeometry(5.6, 8.4),
    new THREE.MeshLambertMaterial({ map: pine, alphaTest: 0.46, side: THREE.DoubleSide }), 56);
  for (let i = 0; i < trees.count; i++) {
    const angle = i * TAU / trees.count;
    const size = 1.07 + 0.27 * Math.sin(i * 4.1);
    const x = Math.cos(angle) * (34 + 2 * Math.sin(i));
    const z = Math.sin(angle) * (28 + 3 * Math.sin(i));
    part.position.set(x, 4.15 * size, z);
    part.rotation.y = Math.atan2(-x, -z);
    part.scale.setScalar(size);
    part.updateMatrix();
    trees.setMatrixAt(i, part.matrix);
  }
  scene.add(trees);

  for (let line = -5; line <= 5; line++) {
    box(0, -0.012, line * 1.14, 7.6, 0.006, 0.064, 0xa9bbab);
    for (const side of [-1, 1]) {
      box(side * 1.2, -0.012, line * 1.14 + 0.57, 0.24, 0.006, 0.04, 0xb8c4bb);
    }
  }
  for (const side of [-1, 1]) {
    box(side * 3.8, -0.012, 0, 0.06, 0.006, 11.4, 0xa9bbab);
    for (let i = -9; i <= 9; i++) {
      box(side * 26, 0.79, i * 2.4, 0.068, 1.58, 0.068, 0x70839a);
    }
    for (const y of [0.3, 1.54]) {
      box(side * 26, y, 0, 0.06, 0.06, 43.2, 0x70839a);
    }
  }

  const kylie = makePerson({ outfit: 'dress', photo: faces.kylie, top: 0x5a7ab0, bottom: 0x222230, hair: 0xd8b878, hairStyle: 'long', skin: 0xe8c8a8, name: 'Kylie', });
  scene.add(kylie.group);
  const rivals = [];
  const rivalLooks = [
    { top: 0xc05050, bottom: 0x2c2c34, skin: 0x8a5a3a, hair: 0x111111, hairStyle: 'short', name: 'Maya' },
    { top: 0x50b060, bottom: 0x222230, skin: 0xe8c098, hair: 0x3a2a1a, hairStyle: 'bun', name: 'Jess' },
    { top: 0xe8c840, bottom: 0x1c1c24, skin: 0xb87a50, hair: 0x2a1a12, hairStyle: 'curly', name: 'Devon' },
  ];
  for (const look of rivalLooks) {
    const r = makePerson(look);
    scene.add(r.group);
    rivals.push(r);
  }

  const TOTAL_HURDLES = 7;
  const spacing = TAU / (TOTAL_HURDLES + 1);
  for (let i = 1; i <= TOTAL_HURDLES; i++) {
    const theta = i * spacing;
    const yaw = tangentAngle(theta);
    for (const side of [-1, 1]) {
      onTrack(point, theta, side * 0.44, 0);
      box(point.x, 0.29, point.z, 0.054, 0.58, 0.054, 0xe6ebf4, yaw);
      box(point.x, 0.03, point.z, 0.08, 0.06, 0.62, 0x223350, yaw);
    }
    for (let stripe = -3; stripe <= 3; stripe++) {
      onTrack(point, theta, stripe * 0.14, 0);
      box(point.x, 0.56, point.z, 0.14, 0.15, 0.09, stripe % 2 ? 0xfff4d1 : 0x112445, yaw, lamps);
    }
  }
  install(fittings, new THREE.MeshLambertMaterial());
  install(lamps, new THREE.MeshBasicMaterial({ toneMapped: false }));

  const hud = document.createElement('div');
  hud.className = 'scene-dom-extra';
  hud.id = 'run-club';
  hud.innerHTML = `
    <style>
      body:has(#run-club) :is(#touch-controls, #controls-hint, #interact-prompt) { display:none !important }
      #run-club {
        position:fixed; z-index:18; left:50%; top:max(54px,env(safe-area-inset-top));
        width:min(420px,96vw); margin-left:max(-210px,-48vw);
        display:flex; align-items:center; gap:6px; padding:5px; text-align:center;
        background:#0c1c32ee; color:#fff4db; border:1px solid #ba965a; border-radius:14px;
        font:600 clamp(12px,3.5vw,15px) "DM Sans",Arial,sans-serif; font-variant-numeric:tabular-nums;
      }
      #run-club div { flex:1 }
      #run-club strong { display:block; color:#ffda87 }
      #run-club button {
        cursor:pointer; touch-action:manipulation; padding:0 10px; min-height:44px; border-radius:10px;
        background:#293b54; border:1px solid #74849c; color:white; font:inherit;
      }
      #run-club button:disabled { opacity:.5 }
      #run-club .leap {
        position:fixed; bottom:max(28px,env(safe-area-inset-bottom)); right:max(20px,env(safe-area-inset-right));
        min-width:110px; min-height:64px; border-radius:32px; font-size:18px;
        background:#172742eb; border:2px solid #f6cf79; color:#ffe3a0;
      }
      #run-club .leap.ready { background:#ffdb77; color:#142437; box-shadow:0 0 20px #ffb30070 }
      @media (orientation:landscape) and (min-width:540px) {
        #run-club { top:6px; left:58px; right:152px; width:auto; margin:auto; max-width:420px; font-size:13px }
      }
    </style>
    <button disabled>Restart</button>
    <div><span>Wootton High</span><strong>Auto-run · jump the hurdles</strong></div>
    <button>Exit</button>
    <button class="leap" hidden>Jump</button>`;
  document.body.appendChild(hud);
  const [restart, exit, jump] = hud.querySelectorAll('button');
  const stats = hud.querySelector('span');
  const cue = hud.querySelector('strong');
  const map = document.getElementById('map-overlay');
  const touch = document.body.classList.contains('touch');
  const jumpLabel = touch ? 'Jump' : 'Space · Jump';
  const LAPS = 2, finishAngle = TAU * LAPS, pace = 0.55;
  const runners = rivals.map((person, i) => ({
    person, lane: [-1, 1, 2][i] * laneWidth, theta: 0, pace: (1.42 + i * 0.04) * pace / 1.5,
  }));
  const lapTimes = [];
  let phase = 'intro', disposed = false;
  let elapsed = 0, lapStart = 0, countdown = 0, introTime = 0, lastTick = -1;
  let theta = 0, speed = 0, jumpTime = 0, nextHurdle = 1, cleared = 0;
  let boost = 0, penalty = 0, feedbackTime = 0;
  let jumpReady = false;

  function setJumpReady(ready) {
    if (jumpReady === ready) return;
    jumpReady = ready;
    jump.classList.toggle('ready', ready);
    jump.textContent = ready ? 'Jump now' : jumpLabel;
    cue.textContent = ready ? 'Jump now!' : 'Clean jumps boost speed';
  }
  function feedback(text, duration) {
    cue.textContent = text;
    feedbackTime = duration;
  }
  function positionRunners(dt, running) {
    for (const runner of runners) {
      const person = runner.person;
      onTrack(person.group.position, runner.theta, runner.lane, 0);
      person.group.rotation.y = tangentAngle(runner.theta);
      if (running && runner.theta < finishAngle) person.animateWalk(dt, 2.6);
      else person.animateIdle(elapsed);
    }
    const pos = kylie.group.position;
    const height = jumpTime > 0 ? Math.max(0, jumpTime * (5.6 - 7.5 * jumpTime)) : 0;
    onTrack(pos, theta, 0, height);
    kylie.group.rotation.y = tangentAngle(theta);
    if (running) kylie.animateWalk(dt, 1.6, THREE.MathUtils.smoothstep(height,0,.46));
    else kylie.animateIdle(elapsed);

    // Look into the bend. The smooth analytic path follows ground level,
    // independent of frame rate, jump height and the previous chapter's camera.
    const angle = tangentAngle(theta + 0.18);
    const dx = Math.sin(angle), dz = Math.cos(angle);
    const portrait = camera.aspect < 0.75;
    const distance = portrait ? 6 : 5.25;
    camera.position.set(pos.x - dx * distance, portrait ? 5.1 : 4.1, pos.z - dz * distance);
    camera.lookAt(pos.x + dx * 2.8, 0.96, pos.z + dz * 2.8);
  }
  function resetRace() {
    phase = 'countdown';
    countdown = 3;
    elapsed = lapStart = theta = speed = jumpTime = boost = penalty = feedbackTime = cleared = 0;
    lastTick = -1;
    nextHurdle = 1;
    lapTimes.length = 0;
    for (const runner of runners) runner.theta = 0;
    input.clear();
    input.consumeEscape();
    jump.hidden = true;
    restart.disabled = true;
    setJumpReady(false);
    stats.textContent = 'Two laps · 7 hurdles each';
    cue.textContent = '3';
    positionRunners(0, false);
    drawScoreboard(0);
  }
  restart.onclick = () => {
    restart.blur();
    resetRace();
  };
  function leave() {
    exit.blur();
    input.clear();
    window.__showMap?.();
  }
  exit.onclick = leave;
  jump.textContent = jumpLabel;
  jump.onpointerdown = event => {
    event.preventDefault();
    if (phase === 'racing') input.jumpQueued = true;
  };
  jump.onclick = event => {
    if (event.detail === 0 && phase === 'racing') input.jumpQueued = true;
  };

  async function introduce() {
    phase = 'dialogue';
    await dialogue.play([
      { speaker: 'Kylie', text: "Wootton track. Two laps, seven hurdles, three very fast friends. Marathon prep doesn't care about feelings." },
      { speaker: 'Maya', text: "New lap time or it didn't happen, Kylie. Ready… set —" },
    ]);
    if (!disposed) resetRace();
  }

  async function finish(place) {
    phase = 'results';
    jump.hidden = true;
    restart.disabled = true;
    try { localStorage.setItem('cp-done-runclub', '1'); } catch {}
    const total = elapsed.toFixed(1);
    stats.textContent = ['1st', '2nd', '3rd', '4th'][place - 1] + ' · ' + total + 's · ' + cleared + '/14 clear';
    cue.textContent = 'Laps · ' + lapTimes[0].toFixed(1) + 's / ' + lapTimes[1].toFixed(1) + 's';
    if (place === 1) {
      await dialogue.play([
        { speaker: 'Kylie', text: `NEW LAP TIME — ${total} seconds for two laps! First place. The marathon doesn't stand a chance.` },
        { speaker: 'Maya', text: "Okay that was actually fast. Same time Thursday, Kylie's Run Club forever." },
      ]);
    } else {
      await dialogue.play([
        { speaker: 'Maya', text: `${total} — good grind! But the pack got you this time. Thursday. Rematch.` },
      ]);
    }
    if (disposed) return;
    const result = await choice(['Race again', 'Head back to the swap']);
    if (disposed) return;
    if (result === 0) resetRace();
    else if (result === 1) {
      const { swapScene } = await import('./swap.js');
      if (!disposed) game.switchScene(swapScene);
    } else {
      // Walking away or Escape leaves working controls on the results screen.
      phase = 'finished';
      restart.disabled = false;
    }
  }

  function race(dt) {
    const jumping = (input.consumeJump() && !jumpTime) || jumpTime > 0;
    const previousJump = jumpTime;
    if (jumping) jumpTime += dt;
    if (jumpTime >= 5.6 / 7.5) jumpTime = 0;
    elapsed += dt;
    boost = Math.max(0, boost - dt);
    penalty = Math.max(0, penalty - dt);
    const target = pace * (penalty ? 0.45 : boost ? 1.45 : 1);
    speed += (target - speed) * (1 - Math.exp(-dt * (penalty ? 8 : 2.2)));
    const before = theta;
    theta = Math.min(finishAngle, theta + speed * dt);
    let place = 1;
    for (const runner of runners) {
      if (theta === finishAngle && (finishAngle - runner.theta) / runner.pace < (finishAngle - before) / speed) place++;
      runner.theta = Math.min(finishAngle, runner.theta + runner.pace * dt);
    }

    if (feedbackTime > 0) {
      feedbackTime -= dt;
      if (feedbackTime <= 0) cue.textContent = 'Clean jumps boost speed';
    }
    // Advance the hurdle index exactly once per crossing. The old proximity
    // test could award a boost and a penalty for the same jump.
    const remaining = nextHurdle * spacing + lapTimes.length * TAU - theta;
    const approaching = nextHurdle <= TOTAL_HURDLES;
    setJumpReady(approaching && !jumpTime && remaining > 0.04 && remaining < speed * 0.59);
    if (approaching && remaining <= 0) {
      nextHurdle++;
      const atCrossing = previousJump + dt + remaining / speed;
      if (jumping && atCrossing * (5.6 - 7.5 * atCrossing) > 0.34) {
        boost = 1.7;
        cleared++;
        feedback('Clear · speed boost!', 0.36);
      } else {
        boost = 0;
        penalty = 0.6;
        feedback('Clipped · slowed', 0.55);
      }
    }
    positionRunners(dt, true);
    if (theta >= (lapTimes.length + 1) * TAU) {
      lapTimes.push(elapsed - lapStart);
      lapStart = elapsed;
      nextHurdle = 1;
      if (lapTimes.length === LAPS) {
        finish(place);
        return;
      }
      feedback('Final lap!', 0.6);
    }
    const tick = Math.floor(elapsed * 10);
    if (tick !== lastTick) {
      if (Math.floor(tick / 10) !== Math.floor(lastTick / 10)) drawScoreboard(elapsed);
      lastTick = tick;
      stats.textContent = 'Lap ' + (lapTimes.length + 1) + '/2 · ' + elapsed.toFixed(1) + 's · ' + cleared + '/14';
    }
  }

  let air;
  try { air = positionalLoop({ type: 'noise', freq: 520, x: 0, z: 0, maxDist: 34, gain: 0.035, rate: 3 }); } catch {}
  positionRunners(0, false);
  const api = {
    update(dt) {
      // Pause both movement and the race clock when the travel map covers play.
      if (map?.style.display === 'block') {
        input.clear();
        input.consumeEscape();
        return;
      }
      if (!dialogue.active && phase !== 'results' && input.consumeEscape()) {
        leave();
        return;
      }
      const pos = kylie.group.position;
      air?.update(pos.x, pos.z);
      if (phase === 'intro') {
        introTime += dt;
        if (introTime >= 0.8) introduce();
      } else if (phase === 'countdown') {
        const previous = Math.ceil(countdown);
        countdown -= dt;
        if (countdown <= 0) {
          phase = 'racing';
          input.clear();
          restart.disabled = false;
          jump.hidden = false;
          feedback('Go!', 0.65);
        } else if (previous !== Math.ceil(countdown)) {
          cue.textContent = String(Math.ceil(countdown));
        }
      } else if (phase === 'racing') {
        race(dt);
      }
    },
    dispose() {
      disposed = true;
      hud.remove();
      input.clear();
    },
  };
  window.__sceneHooks = { christian: kylie, self: api };
  return api;
}
