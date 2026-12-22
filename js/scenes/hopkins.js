import * as THREE from 'three';
import { surface } from '../engine/finish.js';
import { sfxChime, positionalLoop } from '../engine/sfx.js';
import { makePerson, playerIdentity } from '../engine/character.js';
import { FollowCam, PlayerController, Interactions, clearObjective, showObjective, setObjective, Pickups, phoneText } from '../engine/core.js';
import { inventory, makeCameraMesh, makeRecordMesh, makeChatter } from '../engine/collectibles.js';

// Johns Hopkins — environmental science field lab. Stacy's research world:
// sample stations, the greenhouse, water quality testing, specimen jars.
export async function hopkinsScene(game) {
  const { scene, camera, input, dialogue, faces } = game;

  scene.background = new THREE.Color(0x1a2432);
  scene.fog = new THREE.Fog(0x1a2432, 26, 66);
  scene.add(new THREE.HemisphereLight(0xf0f8ff, 0x829597, 1.32));

  const mat = (c) => new THREE.MeshLambertMaterial({ color: c });

  // the science hall: lab benches, glassware, greenhouse annex glow
  const floor = new THREE.Mesh(new THREE.BoxGeometry(34, 0.2, 22), new THREE.MeshStandardMaterial({ map: surface('terrazzo_tiles', 8.5, 5.5), color: 0xbecfcd, roughness: 0.38 }));
  floor.position.y = -0.1;
  floor.receiveShadow = true;
  scene.add(floor);
  const brick = new THREE.MeshStandardMaterial({ map: surface('red_brick', 8.5, 1.5), roughness: 0.94 });
  for (const [w, h, d, x, z] of [
    [34, 6, 0.4, 0, -11], [34, 6, 0.4, 0, 11], [0.4, 6, 22, -17, 0], [0.4, 6, 22, 17, 0],
  ]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), z === -11 ? brick : mat(0x88a9ad));
    wall.position.set(x, h / 2, z);
    scene.add(wall);
  }
  const bounds = [
    { minX: -17, maxX: 17, minZ: -11.4, maxZ: -10.9 }, { minX: -17, maxX: 17, minZ: 10.9, maxZ: 11.4 },
    { minX: -17.4, maxX: -16.9, minZ: -11.4, maxZ: 11.4 }, { minX: 16.9, maxX: 17.4, minZ: -11.4, maxZ: 11.4 },
  ];
  // Batch the repetitive lab furniture and greenhouse by shape, including
  // the different colors of the cultures and the foliage.
  const components = new Map();
  const metal = new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0.21 });
  const solid = new THREE.MeshLambertMaterial();
  const lit = new THREE.MeshBasicMaterial();
  const box = new THREE.BoxGeometry();
  const tube = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
  const foliage = new THREE.SphereGeometry(0.5, 6, 4);
  const fixture = new THREE.Object3D();
  function part(geometry, material, color, x, y, z, w, h, d, tilt = 0) {
    if (!components.has(geometry)) components.set(geometry, new Map());
    const shapes = components.get(geometry);
    if (!shapes.has(material)) shapes.set(material, []);
    fixture.position.set(x, y, z);
    fixture.scale.set(w, h, d);
    fixture.rotation.z = tilt;
    fixture.updateMatrix();
    shapes.get(material).push({ matrix: fixture.matrix.clone(), color: new THREE.Color(color) });
  }
  part(box, solid, 0xc7d6d5, 0, 6, 0, 34, 0.1, 22);
  // Overhead extraction ducts, collars and color-coded service runs.
  for (const z of [-3,3]) {
    part(tube,metal,0xb7bfc6,0,5.34,z,.52,33.7,.52,Math.PI/2);
    for(let x=-16;x<=16;x+=2) {
      part(tube,metal,0x6e7a86,x,5.34,z,.56,.066,.56,Math.PI/2);
      part(box,metal,0x536475,x,5.75,z,.055,.43,.08);
    }
    for (const [i,color] of [0x9c4842,0x2b6679,0xc39742].entries()) {
      part(tube,metal,color,0,5.7,z+.55+i*.16,.083,33.7,.083,Math.PI/2);
    }
  }
  for (const z of [-10.72, 10.72]) {
    part(box, metal, 0x184457, 0, 0.18, z, 34, 0.36, 0.16);
    part(box, solid, 0x215271, 0, 1.16, z, 34, 0.12, 0.14);
  }
  for (const x of [-12, -6, 0, 6, 12]) {
    part(box, metal, 0x324053, x, 5.85, 0, 0.2, 0.18, 22);
    for (const z of [-6, 0, 6]) {
      part(box, metal, 0x475f72, x, 5.63, z, 3.8, 0.16, 0.58);
      part(box, lit, 0xecffff, x, 5.52, z, 3.58, 0.07, 0.46);
    }
  }
  // Snow-lined campus rooftops through the mullioned windows. One shared
  // texture, visible in front of the brick instead of buried in the wall.
  const sky = document.createElement('canvas');
  sky.width = 512;
  sky.height = 256;
  const ctx = sky.getContext('2d');
  const dusk = ctx.createLinearGradient(0, 0, 0, 256);
  dusk.addColorStop(0, '#071a3b');
  dusk.addColorStop(1, '#6292bd');
  ctx.fillStyle = dusk;
  ctx.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 7; i++) {
    const x = i * 80;
    const top = 120 + (i * 37) % 80;
    ctx.fillStyle = '#142541';
    ctx.fillRect(x, top, 79, 200);
    ctx.fillStyle = '#bcd9e9';
    ctx.fillRect(x, top, 79, 4);
    for (let j = 0; j < 24; j++) {
      ctx.fillStyle = (i + j) % 3 ? '#365575' : '#ffcf8e';
      ctx.fillRect(x + 8 + (j % 4) * 18, top + 14 + Math.floor(j / 4) * 21, 9, 14);
    }
  }
  ctx.fillStyle = '#ecf5ff';
  for (let i = 0; i < 100; i++) ctx.fillRect(Math.random() * 512, Math.random() * 256, 2, 2);
  const view = new THREE.CanvasTexture(sky);
  view.colorSpace = THREE.SRGBColorSpace;
  const glazing = new THREE.MeshBasicMaterial({ map: view });
  for (const x of [-11.3, 0, 11.3]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(5, 2.5), glazing);
    win.position.set(x, 2.55, -10.68);
    scene.add(win);
    for (const dx of [-2.5, -1.25, 0, 1.25, 2.5]) part(box, metal, 0x1d344a, x + dx, 2.55, -10.59, 0.08, 2.57, 0.14);
    for (const y of [1.3, 3, 3.8]) part(box, metal, 0x1d344a, x, y, -10.59, 5.15, 0.08, 0.14);
    part(box, solid, 0xdde4dc, x, 1.21, -10.52, 5.4, 0.12, 0.44);
  }

  function bench(x, z) {
    part(box, metal, 0x182e38, x, 0.95, z, 4.4, 0.12, 1.4);
    part(box, solid, 0x254563, x, 0.45, z, 4.2, 0.9, 1.2);
    for (let i = 0; i < 4; i++) {
      const px = x - 1.56 + i * 1.04;
      for (const side of [-1, 1]) {
        for (const y of [0.31, 0.69]) {
          part(box, metal, 0x477994, px, y, z + side * 0.61, 0.99, 0.34, 0.03);
          part(box, metal, 0xb5cfd7, px, y + 0.07, z + side * 0.66, 0.44, 0.028, 0.05);
        }
      }
      part(tube, metal, 0xa0d7dc, px, 1.14, z - 0.26, 0.2, 0.26, 0.2);
      part(tube, lit, [0x48ac8f, 0x56a6ff, 0xf0af5a, 0xea6388][i], px, 1.1, z - 0.26, 0.205, 0.16, 0.205);
      part(tube, metal, 0xe4faf5, px, 1.29, z - 0.26, 0.22, 0.04, 0.22);
    }
    // Lab notebook, pen and rack of stoppered test tubes.
    part(box, solid, 0xfaf4d6, x - 1, 1.03, z + 0.26, 0.5, 0.04, 0.33);
    part(box, solid, 0x062f66, x - 0.87, 1.06, z + 0.26, 0.02, 0.02, 0.28);
    part(box, metal, 0x436587, x + 0.3, 1.09, z + 0.34, 0.9, 0.16, 0.24);
    for (let j = 0; j < 6; j++) {
      const tx = x - 0.04 + j * 0.135;
      part(tube, solid, 0xaed6df, tx, 1.27, z + 0.34, 0.074, 0.2, 0.074);
      part(tube, solid, j % 2 ? 0x1256a7 : 0xf17762, tx, 1.38, z + 0.34, 0.09, 0.05, 0.09);
    }
    bounds.push({ minX: x - 2.2, maxX: x + 2.2, minZ: z - 0.7, maxZ: z + 0.7 });
  }
  bench(-8, -4);
  bench(-8, 2);
  bench(0, -4);
  bench(8, 2);
  bench(8, -4);

  // Real objects at the microscope and freezer prompts.
  part(box, metal, 0xe3eeed, -6.4, 1.07, -3.68, 0.45, 0.12, 0.36);
  part(box, solid, 0x254255, -6.56, 1.38, -3.68, 0.08, 0.52, 0.1);
  part(box, metal, 0x172337, -6.4, 1.33, -3.68, 0.4, 0.045, 0.33);
  part(tube, solid, 0xddecef, -6.4, 1.64, -3.68, 0.17, 0.34, 0.17, -0.4);
  part(tube, metal, 0x1a3246, -6.3, 1.87, -3.68, 0.1, 0.18, 0.1, -0.4);
  part(box, metal, 0xdceae7, 8, 1.14, -6.8, 1.62, 2.28, 1.1);
  part(box, solid, 0xa4bac3, 8, 1.29, -6.22, 1.42, 1.74, 0.08);
  part(box, metal, 0x2b4357, 8.52, 1.29, -6.1, 0.075, 0.72, 0.12);
  part(box, lit, 0x5affc8, 7.74, 1.89, -6.16, 0.36, 0.1, 0.04);
  for (let i = 0; i < 4; i++) part(box, solid, 0x32475c, 8, 0.1 + i * 0.07, -6.21, 1.24, 0.03, 0.1);
  bounds.push({ minX: 7.16, maxX: 8.84, minZ: -7.4, maxZ: -6.14, tall: true });

  // Open shelving exposes every row of seedlings to the grow lights.
  for (const z of [-6, -2, 2, 6]) {
    for (const x of [15.3, 16.2]) {
      for (const dz of [-1.34, 1.34]) part(box, metal, 0x324e56, x, 1.27, z + dz, 0.08, 2.54, 0.08);
    }
    for (let lv = 0; lv < 3; lv++) {
      const y = 0.26 + lv * 0.75;
      part(box, metal, 0x436265, 15.75, y, z, 1, 0.08, 2.8);
      part(box, lit, 0xffbfad, 15.66, y + 0.67, z, 0.48, 0.04, 2.58);
      for (let j = -1; j <= 1; j++) {
        const pz = z + j * 0.84;
        part(tube, solid, 0xb56746, 15.66, y + 0.17, pz, 0.34, 0.26, 0.34);
        part(tube, solid, 0xee9764, 15.66, y + 0.27, pz, 0.39, 0.065, 0.39);
        for (const dx of [-1, 0, 1]) {
          part(foliage, solid, [0x328553, 0x8fc550, 0x439853][dx + 1], 15.66 + dx * 0.13, y + 0.42, pz, 0.18, 0.38, 0.25, -dx * 0.92);
        }
      }
    }
    bounds.push({ minX: 15.2, maxX: 16.8, minZ: z - 1.4, maxZ: z + 1.4 });
  }
  for (let sh = 0; sh < 3; sh++) {
    const y = 1.05 + sh * 0.84;
    part(box, metal, 0x344356, -16.45, y, 0, 0.66, 0.08, 12);
    for (let j = -5; j <= 5; j++) {
      part(tube, metal, j % 2 ? 0x93bfc0 : 0xb98947, -16.34, y + 0.24, j, 0.26, 0.4, 0.26);
      part(tube, solid, 0xf8eacd, -16.34, y + 0.21, j, 0.27, 0.12, 0.27);
      part(tube, solid, 0x184564, -16.34, y + 0.46, j, 0.28, 0.06, 0.28);
    }
  }
  bounds.push({ minX: -16.8, maxX: -16.12, minZ: -6, maxZ: 6 });
  for (const [geometry, materials] of components) {
    for (const [material, instances] of materials) {
      const batch = new THREE.InstancedMesh(geometry, material, instances.length);
      instances.forEach(({ matrix, color }, i) => {
        batch.setMatrixAt(i, matrix);
        batch.setColorAt(i, color);
      });
      scene.add(batch);
    }
  }
  components.clear();

  // hopkins banner
  const bnC = document.createElement('canvas');
  bnC.width = 1024; bnC.height = 160;
  const bn = bnC.getContext('2d');
  bn.fillStyle = '#002d72'; bn.fillRect(0, 0, 1024, 160);
  bn.fillStyle = '#ffffff'; bn.font = 'bold 58px Georgia'; bn.textAlign = 'center';
  bn.fillText('JOHNS HOPKINS', 512, 75);
  bn.font = 'italic 34px Georgia';
  bn.fillText('environmental science — field research lab', 512, 128);
  const bnT = new THREE.CanvasTexture(bnC);
  bnT.colorSpace = THREE.SRGBColorSpace;
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(11, 1.7), new THREE.MeshBasicMaterial({ map: bnT }));
  banner.position.set(0, 4.82, -10.63);
  scene.add(banner);
  // researchers at work
  const researchers = [];
  for (let i = 0; i < 3; i++) {
    const p = makePerson({ top: 0xf0f0f0, bottom: 0x2a2a34, hair: 0x2a1a12, skin: 0xd0a080 });
    p.group.position.set(-8 + i * 7, 0, -2.6);
    p.group.rotation.y = Math.PI;
    scene.add(p.group);
    researchers.push(p);
  }

  // stacy herself is at the bench unless you're playing as her
  if ((localStorage.getItem('cp-character') || 'christian') !== 'stacy') {
    const stacyNpc = makePerson({ photo: faces.stacy, outfit: 'dress', top: 0xf0f0f0, bottom: 0x2c2c34, hair: 0x2e1e14, hairStyle: 'long', skin: 0xe8c098, name: 'Stacy' });
    stacyNpc.group.position.set(-1.5, 0, 4.8);
    stacyNpc.group.rotation.y = Math.PI;
    scene.add(stacyNpc.group);
    window.__stacyNpc = stacyNpc;
  }

  // player — stacy by default here
  const hero = makePerson({ photo: faces.stacy, outfit: 'dress', top: 0xf0f0f0, bottom: 0x2c2c34, hair: 0x2e1e14, hairStyle: 'long', skin: 0xe8c098, ...playerIdentity(faces) });
  hero.group.position.set(0, 0, 4.5);
  hero.group.rotation.y = Math.PI;
  scene.add(hero.group);
  const player = new PlayerController(hero, input, bounds);
  const followCam = new FollowCam(camera);
  followCam.setRoom(-16.5, 16.5, -10.5, 10.5, 5.28);
  followCam.lookOffset.y = 1.6;
  followCam.snap(hero.group.position, hero.group.rotation.y);

  // Retain one set of vials across retries. Hidden vials are marked taken
  // until the study starts, so exploration cannot consume a future sample.
  const pickups = new Pickups(scene);
  const sampleSpots = [[-13, -8], [13, 8], [-13, 8], [5, 8.5], [12, -8]];
  const st = { active: false, done: false, got: 0, timeLeft: 0 };
  const beamGeo = new THREE.CylinderGeometry(0.12, 0.35, 4.2, 10, 1, true);
  const beamMat = new THREE.MeshBasicMaterial({ color: 0x39ecff, transparent: true, opacity: 0.41, depthWrite: false });
  const vialGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.46, 10);
  const vialMat = new THREE.MeshStandardMaterial({ color: 0x0badcb, emissive: 0x007a9a, roughness: 0.19 });
  const capGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.12, 10);
  const capMat = mat(0xffbc41);
  sampleSpots.forEach(([x, z], i) => {
    const vial = new THREE.Mesh(vialGeo, vialMat);
    const cap = new THREE.Mesh(capGeo, capMat);
    cap.position.y = 0.25;
    vial.add(cap);
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.y = 1.58;
    vial.add(beam);
    pickups.add(vial, x, z, 'sample' + i, () => {
      st.got++;
      try { sfxChime(); } catch {}
      if (st.got === sampleSpots.length) finish(true);
    }, false);
    pickups.items[i].taken = true;
    vial.visible = false;
  });

  let disposed = false;
  let mapTimer;
  const objective = 'Start at the center aisle • Collect 5 water samples';
  const hud = document.createElement('div');
  hud.className = 'scene-dom-extra';
  hud.style.cssText = 'position:fixed;top:max(56px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:65;display:none;gap:10px;align-items:center;white-space:nowrap;background:#082337ee;border:1px solid #62baca;color:#fff;border-radius:24px;padding:3px 4px 3px 14px;font:600 14px system-ui;font-variant-numeric:tabular-nums';
  hud.innerHTML = `
    <span></span>
    <strong style="font-size:22px;color:#61ecff"></strong>
    <button style="min-height:44px;padding:0 14px;cursor:pointer;border:0;border-radius:22px;background:#c2f7fb;color:#143246;font:inherit">End study</button>`;
  document.body.appendChild(hud);
  const progress = hud.querySelector('span');
  const direction = hud.querySelector('strong');
  hud.querySelector('button').onclick = () => finish(false, true);
  let lastSecond, lastCount;
  const arrows = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'];
  function guide() {
    const seconds = Math.max(0, Math.ceil(st.timeLeft));
    if (seconds !== lastSecond || lastCount !== st.got) {
      progress.textContent = seconds + 's · ' + st.got + '/5 samples';
      lastSecond = seconds;
      lastCount = st.got;
    }
    const p = hero.group.position;
    let best = Infinity;
    let angle = 0;
    for (const item of pickups.items) {
      if (item.taken) continue;
      const dx = item.mesh.position.x - p.x;
      const dz = item.mesh.position.z - p.z;
      const d = dx * dx + dz * dz;
      if (d >= best) continue;
      best = d;
      angle = Math.atan2(dx, -dz) - followCam.yaw;
    }
    const arrow = arrows[Math.round(angle * 4 / Math.PI) & 7];
    if (direction.textContent !== arrow) direction.textContent = arrow;
  }
  function toggleStudy(active) {
    st.active = active;
    for (const it of pickups.items) {
      // Pickups removes taken meshes. Keep them attached while hidden so
      // scene disposal releases their shared materials and geometry.
      if (!it.mesh.parent) scene.add(it.mesh);
      it.mesh.visible = active;
      it.taken = !active;
    }
    for (const item of interactions.items) item.hidden = active;
    hud.style.display = active ? 'flex' : 'none';
    input.clear();
    input.consumeEscape();
  }
  async function finish(won, cancelled = false) {
    if (!st.active) return;
    toggleStudy(false);
    st.done = won;
    study.done = won;
    setObjective(won ? 'Field study complete • 5/5 samples' : objective);
    if (cancelled) return;
    if (won) try { localStorage.setItem('cp-done-hopkins', '1'); } catch {}
    player.frozen = true;
    if (won) await dialogue.play([
      { speaker: 'Stacy', text: 'Five for five! Full panels, clean data. This is going in the winter semester writeup.' },
      { speaker: 'Christian', text: 'You make science look like a sport. A very precise, slightly nerdy sport.' },
    ]);
    else await dialogue.play([
      { speaker: 'Stacy', text: 'Time! Ugh — partial data. Science is patient. I am not, but science is.' },
    ]);
    if (disposed) return;
    player.frozen = false;
    if (won) mapTimer = setTimeout(() => window.__showMap?.(), 2500);
  }

  const interactions = new Interactions(scene);
  // ===== REAL JHU MATCH: fume hood, periodic table, whiteboard equations, brick accents =====
  // fume hood along the wall — the signature chemistry-lab object
  const fumeHood = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.4, 1.0), mat(0xb8bcc4));
  fumeHood.position.set(-7.2, 1.2, -5.6);
  scene.add(fumeHood);
  const fhGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.2), new THREE.MeshStandardMaterial({ color: 0xc8dde8, transparent: true, opacity: 0.3, roughness: 0.1 }));
  fhGlass.position.set(-7.2, 1.5, -5.05);
  scene.add(fhGlass);
  const fhVent = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.5, 0.8), mat(0x8a8e96));
  fhVent.position.set(-7.2, 2.7, -5.6);
  scene.add(fhVent);
  bounds.push({ minX: -8.3, maxX: -6.1, minZ: -6.1, maxZ: -5.1, tall: true });
  // periodic table poster
  const ptC = document.createElement('canvas');
  ptC.width = 256; ptC.height = 160;
  const px2 = ptC.getContext('2d');
  px2.fillStyle = '#f0ead8';
  px2.fillRect(0, 0, 256, 160);
  const ptCols = ['#e8a0a0', '#a0c8e8', '#a0e8b0', '#e8d8a0'];
  for (let pr = 0; pr < 7; pr++) {
    for (let pc2 = 0; pc2 < 18; pc2++) {
      px2.fillStyle = ptCols[(pr + pc2) % 4];
      px2.fillRect(6 + pc2 * 13.5, 8 + pr * 20, 11, 16);
    }
  }
  const ptT = new THREE.CanvasTexture(ptC);
  ptT.colorSpace = THREE.SRGBColorSpace;
  const ptM = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.6), new THREE.MeshStandardMaterial({ map: ptT, roughness: 0.9 }));
  ptM.position.set(5, 2.2, -10.65);
  scene.add(ptM);
  // whiteboard with climate equations — half erased like a real working lab
  const wbC = document.createElement('canvas');
  wbC.width = 256; wbC.height = 128;
  const wx2 = wbC.getContext('2d');
  wx2.fillStyle = '#f4f4f0';
  wx2.fillRect(0, 0, 256, 128);
  wx2.fillStyle = '#2a2a4a';
  wx2.font = '16px Arial';
  wx2.fillText('ΔT = λ·ΔF  →  1.5–4.5°C', 14, 30);
  wx2.fillText('CO₂: 421 ppm ▲', 14, 56);
  wx2.fillText('Chesapeake bay sampling', 14, 82);
  wx2.font = 'italic 14px Arial';
  wx2.fillStyle = '#8a4a6a';
  wx2.fillText('field data due FRIDAY', 14, 108);
  const wbT = new THREE.CanvasTexture(wbC);
  wbT.colorSpace = THREE.SRGBColorSpace;
  const wbM = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.4), new THREE.MeshStandardMaterial({ map: wbT, roughness: 0.7 }));
  wbM.position.set(-5, 2.2, -10.65);
  scene.add(wbM);

  interactions.add({
    pos: new THREE.Vector3(-6.25, 0, -3.65), radius: 1.7, label: 'The microscope',
    action: async () => {
      await dialogue.play([
        { speaker: 'Stacy', text: 'Look — chesapeake bay microfauna. Tiny little guys doing tiny little jobs. This one is the size of a comma and it matters more than most meetings.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(8, 0, -6.2), radius: 2, label: 'The minus-eighty freezer',
    action: async () => {
      await dialogue.play([
        { speaker: 'Stacy', text: 'Minus eighty degrees. Samples from the seventies in there. It hums like it is guarding something ancient — which honestly it is.' },
        { speaker: 'Christian', text: 'do not lick the freezer. that is a joke but also it is the most important lab safety rule.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-7.2, 0, -5.9), radius: 1.9, label: 'The fume hood',
    action: async () => {
      await dialogue.play([{ speaker: 'Christian', text: 'The fume hood. For science too dangerous for open air. What are you people cooking in here?' },
        { speaker: 'Stacy', text: 'Sulfur dioxide reactions, mostly. It smells like a volcano\'s armpit. That is how you know it is working.' }]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(5, 0, -10), radius: 2.0, label: 'Periodic table',
    action: async () => {
      await dialogue.play([{ speaker: 'Christian', text: 'The periodic table. Element 92 flavors of nope arranged in a grid. Stacy knows them by heart. By HEART.' },
        { speaker: 'Stacy', text: 'Tell me the atomic number of molybdenum. ...Exactly. Sit down.' }]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-5, 0, -10), radius: 2.0, label: 'The whiteboard',
    action: async () => {
      await dialogue.play([{ speaker: 'Christian', text: 'Field data due Friday. In red. Underlined. The most terrifying sentence in environmental science.' }]);
    },
  });
  const study = interactions.add({
    once: true, pos: new THREE.Vector3(0, 0, 5), radius: 2.6, label: 'Start the field study',
    action: async () => {
      if (st.active || st.done) return;
      player.frozen = true;
      await dialogue.play([
        { speaker: 'Stacy', text: 'Water samples from five stations, sixty seconds on the clock. This is what the grant is for. Probably.' },
        { speaker: 'Christian', text: 'Collect all five before time runs out. Hopkins did not know what it was in for.' },
      ]);
      player.frozen = false;
      if (disposed) return;
      st.timeLeft = 60;
      st.got = 0;
      toggleStudy(true);
      clearObjective();
      guide();
    },
  });
  const say = (lines) => async () => { player.frozen = true; await dialogue.play(lines); player.frozen = false; };
  interactions.add({ pos: new THREE.Vector3(15.5, 0, 0), radius: 2.4, label: 'The greenhouse racks', action: say([
    { speaker: 'Stacy', text: 'Grow lights on a timer, seedlings in rows. My winter cover crop study lives here.' },
  ]) });
  interactions.add({ pos: new THREE.Vector3(-16, 0, 0), radius: 2.4, label: 'Specimen jars', action: say([
    { speaker: 'Christian', text: 'Every jar is a little time capsule. Science is just very organized hoarding.' },
    { speaker: 'Stacy', text: 'Organized hoarding with peer review. That one is a crayfish from the Patapsco. He is doing great, thank you for asking.' },
  ]) });
  interactions.add({ pos: new THREE.Vector3(-8, 0, -4), radius: 1.4, label: 'Bench glassware', action: say([
    { speaker: 'Stacy', text: 'Do not touch the green one. Actually do not touch any of them. Science in progress.' },
  ]) });
  interactions.add({ pos: new THREE.Vector3(0, 0, -9), radius: 2.8, label: 'The campus at night', action: say([
    { speaker: 'Stacy', text: 'Homewood campus after dark. Baltimore does winter better than people admit.' },
  ]) });


 interactions.add({
    pos: new THREE.Vector3(-10, 0, 3), radius: 2.3, label: 'The incubator',
    action: async () => {
      await dialogue.play([
        { speaker: 'Olivia', text: 'The incubator hums at 37 degrees, like a very expensive chicken. Everything important in this building is the temperature of a person.' },
      ]);
    },
  });
  // incubator — big white humming box with a small window, anchor for the interaction
{
  const inc = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.7, 0.9), new THREE.MeshLambertMaterial({ color: 0xe0e4e8 }));
  body.position.y = 0.85;
  inc.add(body);
  const win = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.05), new THREE.MeshBasicMaterial({ color: 0x406080 }));
  win.position.set(0, 1.1, 0.46);
  inc.add(win);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.3, 0.06), new THREE.MeshLambertMaterial({ color: 0x606870 }));
  handle.position.set(0.45, 1.0, 0.46);
  inc.add(handle);
  const hum = new THREE.PointLight(0x80b0ff, 1.6, 3);
  hum.position.set(0, 1.4, 0.6);
  inc.add(hum);
  inc.position.set(-10, 0, 3.48);
  bounds.push({ minX: -10.62, maxX: -9.38, minZ: 2.8, maxZ: 4.1 });
  inc.rotation.y = 0.4;
  scene.add(inc);
}

  const pickupsC = new Pickups(scene);
  const invC = inventory();
  pickupsC.add(makeCameraMesh(), 15, 8, 'camera-hopkins-1', () => { invC.cameras++; sfxChime(); showObjective('📷 vintage camera for Stacy — of course it was in HER lab!', 2500); });
  pickupsC.add(makeRecordMesh(), -15, 8, 'record-hopkins-1', () => { invC.records++; sfxChime(); showObjective('🎵 vinyl record — on the specimen shelf?!', 2500); });

  const chatter = makeChatter(scene, researchers, ['🧪','🌱','📊','💧','🔬']);
  const messageTimer = setTimeout(() => phoneText('Stacy ❤️', 'label the samples BEFORE you put them in the cooler this time'), 6000);
  window.__sceneHint = 'WASD — move · E — interact · collect samples on the clock';
  setObjective(objective);

  return {
    update(dt) {
      if (window.__sceneHooks?.player !== player) window.__sceneHooks = { interactions, player, christian: hero, self: this };
      player.update(dt);
      // ambient lab ventilation hum
      if (!this._amb) { try { this._amb = positionalLoop({ type: 'noise', freq: 210, x: 0, z: 0, maxDist: 22, gain: 0.03, rate: 5 }); } catch {} }
      if (this._amb) this._amb.update(player.person.group.position.x, player.person.group.position.z);
      chatter.update(dt);
      pickupsC.update(dt, hero.group.position);
      followCam.update(dt, hero.group.position);
      const nearI = st.active || player.frozen || dialogue.active ? null : interactions.nearest(hero.group.position);
      if (nearI !== this.lastNear) {
        this.lastNear = nearI;
        const prompt = document.getElementById('interact-prompt');
        if (nearI) prompt.textContent = input.actionKey + ' — ' + nearI.label;
        prompt.classList.toggle('hidden', !nearI);
      }
      if (input.consumeInteract() && nearI) nearI.action();
      if (st.active && input.consumeEscape()) finish(false, true);
      if (st.active || pickups.bursts?.length) pickups.update(dt, hero.group.position);
      if (st.active) {
        st.timeLeft -= dt;
        if (st.timeLeft <= 0) finish(false);
        else guide();
      }
      const t = performance.now() / 1000;
      for (const r of researchers) r.animateIdle(t);
    },
    dispose() {
      disposed = true;
      clearTimeout(messageTimer);
      clearTimeout(mapTimer);
      hud.remove();
      this._amb?.stop();
    },
  };
}
