import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { positionalLoop } from '../engine/sfx.js';
import { runDJMinigame } from '../engine/djbooth.js';
import { Pickups, phoneText } from '../engine/core.js';
import { makeChatter, inventory, makeCameraMesh, makeRecordMesh } from '../engine/collectibles.js';
import { makePerson, playerIdentity } from '../engine/character.js';
import { brickWall, woodFloor } from '../engine/textures.js';
import { FollowCam, PlayerController, Interactions, showObjective, setObjective, choice, GuideMarker } from '../engine/core.js';

// Bake the individual hanger wires, buttons, sleeves and other fixed props once.
// Keep signage, fabric prints, characters and the four quest pieces independent.
function batchFixtures(group) {
  group.updateMatrixWorld(true);
  const solid = new Map(), luminous = [], parts = [];
  group.traverse(mesh => {
    if (!mesh.isMesh || !mesh.geometry.index) return;
    const m = mesh.material;
    if (m.map || m.transparent || !(m.isMeshLambertMaterial || m.isMeshBasicMaterial)) return;
    const geo = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
    const colors = new Float32Array(geo.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) m.color.toArray(colors, i);
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    if (m.isMeshBasicMaterial) {
      luminous.push(geo);
    } else {
      // Cull distant racks as a unit instead of submitting the entire hall.
      const pos = mesh.matrixWorld.elements;
      const cell = Math.floor((pos[12] + 4) / 8) + 10 * Math.floor((pos[14] + 4) / 8);
      if (!solid.has(cell)) solid.set(cell, []);
      solid.get(cell).push(geo);
    }
    parts.push(mesh);
  });
  for (const mesh of parts) mesh.removeFromParent();
  const fabric = new THREE.MeshLambertMaterial({ vertexColors: true });
  for (const batch of solid.values()) group.add(new THREE.Mesh(mergeGeometries(batch), fabric));
  if (luminous.length) group.add(new THREE.Mesh(mergeGeometries(luminous), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
}

// Scene 4 — the swap. A Baltimore brewery venue: brick + string lights +
// shade sails outside the window, clothing racks everywhere, DJ booth,
// yoga corner, NPCs browsing. Stacy is filming a TikTok. Minigames: hang
// the clothes, then optional dance / yoga before the DC teleport.
export async function swapScene(game) {
  const { scene, camera, input, dialogue, faces } = game;

  scene.background = new THREE.Color(0x241d18);
  const touch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const actionKey = touch ? 'Tap' : 'E';
  const mat = (c) => new THREE.MeshLambertMaterial({ color: c });
  const bounds = [];
  const fixtures = new THREE.Group();
  scene.add(fixtures);
  const timber = (x, y, z, w, h, d, color) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
    beam.position.set(x, y, z);
    fixtures.add(beam);
    return beam;
  };

  scene.add(new THREE.HemisphereLight(0xffe3c1, 0xd7a187, 0.83));
  const warm = new THREE.PointLight(0xffcb92, 60, 22);
  warm.position.set(-1, 5, 4);
  scene.add(warm);
  const harborFill = new THREE.DirectionalLight(0x92bafa, 0.52);
  harborFill.position.set(0, 4, -14);
  scene.add(harborFill);

  // Reclaimed timber with warm pendant pools and contact shadows baked into
  // the floor vertices. This also lights the aisles without mobile point lights.
  const floorDensity = window.__lowPower ? 2 : 3;
  const floorGeo = new THREE.PlaneGeometry(34, 24, 34 * floorDensity, 24 * floorDensity);
  floorGeo.rotateX(-Math.PI / 2);
  const floor = new THREE.Mesh(floorGeo, new THREE.MeshStandardMaterial({
    map: woodFloor(null, 6.8, 4.8), color: 0xcfaa8e, roughness: 0.58, vertexColors: true,
  }));
  floor.receiveShadow = true;
  scene.add(floor);
  const brick = new THREE.MeshStandardMaterial({ map: brickWall(null, 7, 1.25), roughness: 0.89 });
  const sideBrick = new THREE.MeshStandardMaterial({ map: brickWall(null, 5, 1.25), roughness: 0.89 });
  const wallN = new THREE.Mesh(new THREE.BoxGeometry(34, 6, 0.4), brick);
  wallN.position.set(0, 3, -12);
  scene.add(wallN);
  const wallS = new THREE.Mesh(new THREE.BoxGeometry(34, 6, 0.4), brick);
  wallS.position.set(0, 3, 12);
  scene.add(wallS);
  for (const sx of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.4, 6, 24), sideBrick);
    w.position.set(sx * 17, 3, 0);
    scene.add(w);
  }
  bounds.push(
    { minX: -17, maxX: 17, minZ: -12.5, maxZ: -11.7 },
    { minX: -17, maxX: 17, minZ: 11.7, maxZ: 12.5 },
    { minX: -17.5, maxX: -16.7, minZ: -12, maxZ: 12 },
    { minX: 16.7, maxX: 17.5, minZ: -12, maxZ: 12 },
  );

  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(34, 0.18, 24),
    new THREE.MeshStandardMaterial({ map: woodFloor(null, 6.8, 4.8), color: 0x725043 }));
  ceiling.position.y = 6;
  scene.add(ceiling);
  for (let x = -15.4; x <= 15.5; x += 4.4) {
    timber(x, 5.65, 0, 0.2, 0.46, 24, 0x473129);
    for (const z of [-11.62, 11.62]) {
      timber(x, 2.7, z, 0.24, 5.45, 0.25, 0x45322a);
      timber(x, 5.13, z - Math.sign(z) * 0.52, 0.16, 0.18, 1.55, 0x292526).rotation.x = -Math.sign(z) * 0.72;
      timber(x, 0.29, z, 0.32, 0.58, 0.32, 0x342f2c);
    }
  }
  for (const z of [-8.8, -4.4, 0, 4.4, 8.8]) {
    timber(0, 5.36, z, 34, 0.15, 0.16, 0x282633);
  }

  // industrial windows along the north wall (harbor dusk behind glass)
  // window glass painted with the harbor dusk: water, skyline, lit cranes
  const winCanvas = document.createElement('canvas');
  winCanvas.width = 256; winCanvas.height = 192;
  const wc = winCanvas.getContext('2d');
  const skyG = wc.createLinearGradient(0, 0, 0, 130);
  skyG.addColorStop(0, '#2a3c5c'); skyG.addColorStop(0.7, '#7a4a58'); skyG.addColorStop(1, '#c0724a');
  wc.fillStyle = skyG; wc.fillRect(0, 0, 256, 130);
  // skyline silhouettes
  wc.fillStyle = '#141c2c';
  const heights = [40, 60, 30, 75, 45, 55, 35, 65, 42, 58];
  for (let b = 0; b < 10; b++) wc.fillRect(b * 26, 130 - heights[b], 22, heights[b]);
  // lit windows in skyline
  wc.fillStyle = '#ffd9a0';
  for (let b = 0; b < 40; b++) wc.fillRect(6 + (b * 61) % 240, 96 + (b * 23) % 30, 3, 3);
  // water with shimmer
  const waterG = wc.createLinearGradient(0, 130, 0, 192);
  waterG.addColorStop(0, '#28384e'); waterG.addColorStop(1, '#141e2e');
  wc.fillStyle = waterG; wc.fillRect(0, 130, 256, 62);
  wc.fillStyle = 'rgba(255,190,120,0.5)';
  for (let wsh = 0; wsh < 20; wsh++) wc.fillRect((wsh * 37) % 250, 136 + (wsh * 11) % 50, 14, 2);
  const winTex = new THREE.CanvasTexture(winCanvas);
  winTex.colorSpace = THREE.SRGBColorSpace;
  winTex.wrapS = winTex.wrapT = THREE.RepeatWrapping;
  for (let i = -3; i <= 3; i++) {
    // each window gets a shifted slice of the vista — no copy-paste repetition
    const slice = winTex.clone();
    slice.needsUpdate = true;
    slice.repeat.set(0.55, 1);
    slice.offset.set((i + 3) * 0.065, 0);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(3, 2.4), new THREE.MeshBasicMaterial({ map: slice }));
    win.position.set(i * 4.4, 3.4, -11.78);
    scene.add(win);
    timber(i * 4.4, 2.13, -11.67, 3.28, 0.14, 0.32, 0x805b42);
    for (const dx of [-1.53, -0.76, 0.76, 1.53]) timber(i * 4.4 + dx, 3.4, -11.75, 0.048, 2.4, 0.06, 0x2a2520);
    // window mullion frames
    const frame = new THREE.Mesh(new THREE.BoxGeometry(3.1, 2.5, 0.06), mat(0x2a2520));
    frame.position.set(i * 4.4, 3.4, -11.815);
    fixtures.add(frame);
    const mull = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.4, 0.04), mat(0x2a2520));
    mull.position.set(i * 4.4, 3.4, -11.76);
    fixtures.add(mull);
    const mullH = new THREE.Mesh(new THREE.BoxGeometry(3, 0.08, 0.04), mat(0x2a2520));
    mullH.position.set(i * 4.4, 3.4, -11.76);
    fixtures.add(mullH);
  }
  // Edison lights with socket hardware and soft lens glow in a single points draw.
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = glowCanvas.height = 64;
  const glowCtx = glowCanvas.getContext('2d');
  const halo = glowCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
  halo.addColorStop(0, '#fff9e2');
  halo.addColorStop(0.24, '#ffc26666');
  halo.addColorStop(1, '#ff792000');
  glowCtx.fillStyle = halo;
  glowCtx.fillRect(0, 0, 64, 64);
  const glowPoints = [];
  for (let row = -2; row <= 2; row++) {
    const pts = [];
    for (let x = -14; x <= 14; x += 1) {
      pts.push(new THREE.Vector3(x, 5.1 + Math.sin(x * 0.8) * 0.25, row * 4.4));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    scene.add(new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0x554433 })));
    for (let x = -13; x <= 14; x += 2.2) {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 5, 4), new THREE.MeshBasicMaterial({ color: 0xffd9a0 }));
      bulb.position.set(x, 5 + Math.sin(x * 0.8) * 0.25 - 0.12, row * 4.4);
      fixtures.add(bulb);
      glowPoints.push(bulb.position);
      timber(bulb.position.x, bulb.position.y + 0.14, bulb.position.z, 0.065, 0.19, 0.065, 0x211d1f);
    }
  }

  const glowTex = new THREE.CanvasTexture(glowCanvas);
  glowTex.colorSpace = THREE.SRGBColorSpace;
  scene.add(new THREE.Points(new THREE.BufferGeometry().setFromPoints(glowPoints),
    new THREE.PointsMaterial({ size: 0.85, map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));

  // dig-through bins in the open floor — the heart of a real swap: big bins heaped with clothes
  const binPalette = [0xd06060, 0x6080c0, 0x60a060, 0xc0a050, 0x9060b0, 0xe0e0d8, 0x406080, 0xc07040];
  for (const [bx, bz] of [[-2.5, -0.9], [0, -6.6], [-5, 4], [6, -0.9]]) {
    const bin = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.55, 0.9), mat(0x3a5a8a));
    bin.position.set(bx, 0.28, bz);
    fixtures.add(bin);
    const rim = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.06, 0.98), mat(0x2a4a7a));
    rim.position.set(bx, 0.56, bz);
    fixtures.add(rim);
    // heaped clothes spilling over the rim
    for (let hi = 0; hi < 5; hi++) {
      const heap = new THREE.Mesh(new THREE.SphereGeometry(0.22, 7, 6), mat(binPalette[(hi + Math.floor(Math.abs(bx))) % binPalette.length]));
      heap.scale.set(1.1, 0.55, 0.9);
      heap.position.set(bx - 0.4 + (hi % 3) * 0.38, 0.6, bz - 0.2 + Math.floor(hi / 3) * 0.4);
      fixtures.add(heap);
    }
    // one garment draped over the bin edge
    const draped = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.5, 0.06), mat(binPalette[(Math.floor(Math.abs(bz)) + 3) % binPalette.length]));
    draped.position.set(bx + 0.5, 0.42, bz + 0.44);
    draped.rotation.x = 0.35;
    fixtures.add(draped);
    bounds.push({ minX: bx - 0.75, maxX: bx + 0.75, minZ: bz - 0.55, maxZ: bz + 0.55 });
  }
  // canvas tote bags dropped on the floor by shoppers
  for (const [tx, tz, tc] of [[-2.9, 3.1, 0xf0e8d8], [3.0, 3.8, 0x8a6a4a], [-6.0, 0.5, 0xd8c8a8]]) {
    const tote = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.4, 0.15), mat(tc));
    tote.position.set(tx, 0.2, tz);
    tote.rotation.y = tx;
    fixtures.add(tote);
    for (const hs of [-1, 1]) {
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.02, 6, 10, Math.PI), mat(tc));
      strap.position.set(tx + hs * 0.08 * Math.cos(tx), 0.42, tz);
      strap.rotation.y = tx;
      fixtures.add(strap);
    }
  }

  // brewing tanks in the back corner (it's a brewery)
  const stainless = new THREE.MeshStandardMaterial({ color: 0xc9ced0, roughness: 0.37, metalness: 0.82 });
  for (const x of [12.5, 15.1]) {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.08, 2.55, 22), stainless);
    tank.position.set(x, 1.93, -9.5);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(1.08, 22, 6, 0, Math.PI * 2, 0, Math.PI / 2), stainless);
    lid.position.set(x, 3.2, -9.5);
    lid.scale.y = 0.52;
    scene.add(tank, lid);
    for (const y of [0.66, 1.4, 2.52, 3.2]) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(1.11, 1.11, 0.065, 22), mat(0x53505a));
      band.position.set(x, y, -9.5);
      fixtures.add(band);
    }
    for (const dx of [-0.65, 0.65]) timber(x + dx, 0.34, -9.02, 0.14, 0.68, 0.14, 0x45434b);
    timber(x, 3.94, -9.5, 0.16, 0.55, 0.16, 0x99552e);
    const hatch = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.18, 14), mat(0x625752));
    hatch.rotation.x = Math.PI / 2;
    hatch.position.set(x, 1.95, -8.43);
    fixtures.add(hatch);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.045, 6, 14), mat(0xd2ab72));
    rim.position.set(x, 1.95, -8.33);
    fixtures.add(rim);
    bounds.push({ minX: x - 1.15, maxX: x + 1.15, minZ: -10.65, maxZ: -8.35, tall: true });
  }
  timber(14.65, 4.15, -9.5, 4.4, 0.16, 0.16, 0x99552e);

  // ---- REAL swap season branding + authentic details (swapseason.org) ----
  // the actual logo banner over the entrance wall
  const logoTex = new THREE.TextureLoader().load('assets/swapseason-logo.png');
  logoTex.colorSpace = THREE.SRGBColorSpace;
  const logoBanner = new THREE.Mesh(new THREE.PlaneGeometry(6, 2.2), new THREE.MeshBasicMaterial({ map: logoTex, transparent: true, side: THREE.DoubleSide }));
  logoBanner.position.set(0, 4.4, -10.4);
  scene.add(logoBanner);
  // cream backing so the transparent logo pops against brick
  const logoBack = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 2.5), new THREE.MeshBasicMaterial({ color: 0x241d18 }));
  logoBack.position.set(0, 4.4, -10.45);
  scene.add(logoBack);

  // "more taste less waste" tagline banner — their real tagline, cream on forest green
  const tagC = document.createElement('canvas');
  tagC.width = 1024; tagC.height = 128;
  const tg = tagC.getContext('2d');
  tg.fillStyle = '#1e3828';
  tg.fillRect(0, 0, 1024, 128);
  tg.fillStyle = '#f2ead8';
  tg.font = 'italic bold 64px Georgia';
  tg.textAlign = 'center';
  tg.fillText('more taste, less waste', 512, 86);
  const tagT = new THREE.CanvasTexture(tagC);
  tagT.colorSpace = THREE.SRGBColorSpace;
  const tagBanner = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 0.7), new THREE.MeshBasicMaterial({ map: tagT }));
  tagBanner.position.set(-10, 3.9, -10.4);
  scene.add(tagBanner);

  // welcome/check-in table by the entrance: sign-in sheet, the 10-item-max rule — real swap mechanics
  const checkin = new THREE.Group();
  const ciTop = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.9), mat(0x8a6a4a));
  ciTop.position.y = 0.85;
  checkin.add(ciTop);
  for (const [lx, lz] of [[-1, -0.35], [1, -0.35], [-1, 0.35], [1, 0.35]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.85, 0.07), mat(0x5a4a3a));
    leg.position.set(lx, 0.42, lz);
    checkin.add(leg);
  }
  // welcome sign on the table
  const welC = document.createElement('canvas');
  welC.width = 256; welC.height = 340;
  const wc2 = welC.getContext('2d');
  wc2.fillStyle = '#f2ead8';
  wc2.fillRect(0, 0, 256, 340);
  wc2.fillStyle = '#1e3828';
  wc2.font = 'bold 34px Georgia';
  wc2.textAlign = 'center';
  wc2.fillText('WELCOME!', 128, 52);
  wc2.font = '22px Georgia';
  wc2.fillText('swap season', 128, 90);
  wc2.fillText('—', 128, 116);
  wc2.fillText('10 items max', 128, 156);
  wc2.fillText('clean + damage-free', 128, 190);
  wc2.fillText('take what you love', 128, 224);
  wc2.fillText('leave what you don\'t', 128, 258);
  const welT = new THREE.CanvasTexture(welC);
  welT.colorSpace = THREE.SRGBColorSpace;
  const welSign = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.73), new THREE.MeshBasicMaterial({ map: welT, side: THREE.DoubleSide }));
  welSign.position.set(0.5, 1.35, 0);
  welSign.rotation.x = -0.15;
  checkin.add(welSign);
  // clipboard sign-in sheet
  const clip = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.02, 0.4), mat(0xb88a5a));
  clip.position.set(-0.5, 0.9, 0);
  checkin.add(clip);
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.32), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  sheet.rotation.x = -Math.PI / 2;
  sheet.position.set(-0.5, 0.915, 0);
  checkin.add(sheet);
  checkin.position.set(-13, 0, 7.5);
  checkin.rotation.y = 0.5;
  fixtures.add(checkin);
  bounds.push({ minX: -14.4, maxX: -11.6, minZ: 6.6, maxZ: 8.4 });

  // THE CURATED RACK — their real premium section: gold-accented rack with tagged items
  const curated = new THREE.Group();
  const cBar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.4, 8), mat(0xc8a040));
  cBar.rotation.z = Math.PI / 2;
  cBar.position.y = 1.7;
  curated.add(cBar);
  for (const lx of [-1.6, 1.6]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.7, 8), mat(0xc8a040));
    leg.position.set(lx, 0.85, 0);
    curated.add(leg);
  }
  const vintageColors = [0x8a2a3a, 0x2a4a6a, 0x6a5a2a, 0x4a2a5a, 0x2a5a4a, 0xaa6a3a];
  const curatedTypes = ['coat', 'dress', 'coat', 'dress', 'coat', 'dress'];
  for (let i = 0; i < 6; i++) {
    const item = makeGarment(vintageColors[i], curatedTypes[i]);
    item.position.set(-1.4 + i * 0.56, 1.66, 0);
    item.rotation.y = (Math.random() - 0.5) * 0.2;
    curated.add(item);
    // little white price/name tag — real curated-rack detail (labeled with your name)
    const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.12), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }));
    tag.position.set(-1.4 + i * 0.56 + 0.12, 1.45, 0.06);
    tag.rotation.z = 0.3;
    curated.add(tag);
  }
  // curated rack sign
  const curC = document.createElement('canvas');
  curC.width = 512; curC.height = 128;
  const cx2 = curC.getContext('2d');
  cx2.fillStyle = '#1a1a1a';
  cx2.fillRect(0, 0, 512, 128);
  cx2.strokeStyle = '#c8a040';
  cx2.lineWidth = 6;
  cx2.strokeRect(4, 4, 504, 120);
  cx2.fillStyle = '#e8c860';
  cx2.font = 'bold 44px Georgia';
  cx2.textAlign = 'center';
  cx2.fillText('THE CURATED RACK', 256, 56);
  cx2.font = 'italic 26px Georgia';
  cx2.fillText('vintage + high-end — labeled pieces', 256, 98);
  const curT = new THREE.CanvasTexture(curC);
  curT.colorSpace = THREE.SRGBColorSpace;
  const curSign = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.55), new THREE.MeshBasicMaterial({ map: curT, side: THREE.DoubleSide }));
  curSign.position.y = 2.35;
  curated.add(curSign);
  curated.position.set(10.5, 0, -4);
  curated.rotation.y = -0.5;
  fixtures.add(curated);
  bounds.push({ minX: 8.6, maxX: 12.4, minZ: -5.2, maxZ: -2.8 });

  // MATCHA POP-UP — their real collab detail: little green drink cart
  const matcha = new THREE.Group();
  const cart = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.95, 0.8), mat(0xf2ead8));
  cart.position.y = 0.48;
  matcha.add(cart);
  const cartTop = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.06, 0.9), mat(0x5a7a4a));
  cartTop.position.y = 0.98;
  matcha.add(cartTop);
  const matC = document.createElement('canvas');
  matC.width = 256; matC.height = 128;
  const mx = matC.getContext('2d');
  mx.fillStyle = '#5a7a4a';
  mx.fillRect(0, 0, 256, 128);
  mx.fillStyle = '#f2ead8';
  mx.font = 'bold 42px Georgia';
  mx.textAlign = 'center';
  mx.fillText('MATCHA', 128, 58);
  mx.font = '24px Georgia';
  mx.fillText('pop-up', 128, 95);
  const matT = new THREE.CanvasTexture(matC);
  matT.colorSpace = THREE.SRGBColorSpace;
  const matSign = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.4), new THREE.MeshBasicMaterial({ map: matT }));
  matSign.position.set(0, 0.5, 0.41);
  matcha.add(matSign);
  // matcha cups on top — little green lattes
  for (let ci2 = 0; ci2 < 4; ci2++) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.12, 8), mat(0x9ac06a));
    cup.position.set(-0.5 + ci2 * 0.33, 1.07, 0);
    matcha.add(cup);
  }
  matcha.position.set(-10.5, 0, -7.6);
  matcha.rotation.y = -0.3;
  fixtures.add(matcha);
  bounds.push({ minX: -11.7, maxX: -9.3, minZ: -8.4, maxZ: -6.8 });

  // partner posters on the wall — reunion + echostage, the kind of cross-promo real events do
  function poster(cfg, x, y, z, ry2) {
    const pc = document.createElement('canvas');
    pc.width = 256; pc.height = 384;
    const pctx = pc.getContext('2d');
    if (cfg.grad) {
      const pg = pctx.createLinearGradient(0, 0, 0, 384);
      pg.addColorStop(0, cfg.grad[0]); pg.addColorStop(1, cfg.grad[1]);
      pctx.fillStyle = pg;
    } else pctx.fillStyle = cfg.bg;
    pctx.fillRect(0, 0, 256, 384);
    pctx.fillStyle = cfg.fg;
    pctx.textAlign = 'center';
    pctx.font = 'bold 44px Georgia';
    pctx.fillText(cfg.title, 128, 170);
    pctx.font = 'italic 22px Georgia';
    pctx.fillText(cfg.sub, 128, 212);
    if (cfg.sub2) { pctx.font = '18px Arial'; pctx.fillText(cfg.sub2, 128, 248); }
    const pt = new THREE.CanvasTexture(pc);
    pt.colorSpace = THREE.SRGBColorSpace;
    const pm = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.5), new THREE.MeshBasicMaterial({ map: pt }));
    pm.position.set(x, y, z);
    pm.rotation.y = ry2;
    scene.add(pm);
  }
  poster({ grad: ['#ff7a4a', '#c04080'], fg: '#fff8ee', title: 'REUNION', sub: 'festival x wellness', sub2: '@experiencereunion' }, -15.8, 2.2, 2, Math.PI / 2);
  poster({ bg: '#0a0a14', fg: '#40e8ff', title: 'ECHOSTAGE', sub: 'dc nightlife', sub2: 'after the swap?' }, -15.8, 2.2, 4.4, Math.PI / 2);

  // ---- swapseason.org authentic references: impact counter + community board ----
  // impact counter — real swaps track garments rehomed; big hand-lettered sign
  const impC = document.createElement('canvas');
  impC.width = 512; impC.height = 192;
  const im = impC.getContext('2d');
  im.fillStyle = '#1e3a2a'; im.fillRect(0, 0, 512, 192);
  im.strokeStyle = '#e8d8a8'; im.lineWidth = 6; im.strokeRect(8, 8, 496, 176);
  im.fillStyle = '#e8d8a8'; im.textAlign = 'center';
  im.font = 'bold 64px Georgia'; im.fillText('2,847', 256, 88);
  im.font = 'bold 26px Georgia'; im.fillText('garments rehomed', 256, 130);
  im.font = 'italic 20px Georgia'; im.fillText('and counting — slow fashion wins', 256, 164);
  const impT = new THREE.CanvasTexture(impC);
  impT.colorSpace = THREE.SRGBColorSpace;
  const impSign = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.85), new THREE.MeshBasicMaterial({ map: impT }));
  impSign.position.set(0, 2.6, -9.7);
  scene.add(impSign);
  // community board — cork board of thank-you notes from past swappers
  const cork = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.5, 0.06), mat(0x9a7a4a));
  cork.position.set(-8, 2.0, -9.72);
  fixtures.add(cork);
  const noteColors = [0xfff0b0, 0xffc0d0, 0xc0e8ff, 0xd0ffc0, 0xffe0c0, 0xf0d0ff];
  for (let ni = 0; ni < 12; ni++) {
    const note = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.3), new THREE.MeshStandardMaterial({ color: noteColors[ni % 6], roughness: 0.95 }));
    note.position.set(-8 - 0.85 + (ni % 4) * 0.56 + (Math.random() - 0.5) * 0.08, 2.0 - 0.45 + Math.floor(ni / 4) * 0.44 + (Math.random() - 0.5) * 0.06, -9.68);
    note.rotation.z = (Math.random() - 0.5) * 0.2;
    fixtures.add(note);
  }
  // 'make it a vibe' — the site's best line, in warm neon over the dj corner
  const vibeC = document.createElement('canvas');
  vibeC.width = 512; vibeC.height = 96;
  const vb = vibeC.getContext('2d');
  vb.font = 'italic bold 52px Georgia'; vb.textAlign = 'center';
  vb.shadowColor = '#ffb040'; vb.shadowBlur = 22;
  vb.fillStyle = '#ffd890';
  vb.fillText('sustainable fashion, but make it a vibe', 256, 62);
  const vibeT = new THREE.CanvasTexture(vibeC);
  vibeT.colorSpace = THREE.SRGBColorSpace;
  const vibeSign = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.82), new THREE.MeshBasicMaterial({ map: vibeT, transparent: true }));
  vibeSign.position.set(10, 3.4, -9.6);
  scene.add(vibeSign);

  // mending station — the slow-fashion repair corner: sewing machine, thread wall, patches
  const mend = new THREE.Group();
  const mTable = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 0.9), mat(0x7a5a3a));
  mTable.position.y = 0.85; mend.add(mTable);
  for (const [lx2, lz2] of [[-0.8, -0.35], [0.8, -0.35], [-0.8, 0.35], [0.8, 0.35]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.85, 6), mat(0x5a4a3a));
    leg.position.set(lx2, 0.42, lz2); mend.add(leg);
  }
  // sewing machine — classic shape: body, arm, needle post
  const smBody = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.22, 0.18), mat(0xd8d8e0));
  smBody.position.set(-0.2, 1.0, 0); mend.add(smBody);
  const smArm = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.14), mat(0xd8d8e0));
  smArm.position.set(-0.2, 1.16, 0); mend.add(smArm);
  const smPost = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.2, 0.12), mat(0xc0c0c8));
  smPost.position.set(-0.38, 1.05, 0); mend.add(smPost);
  // spools of thread in a row — rainbow
  for (let sp3 = 0; sp3 < 6; sp3++) {
    const spool = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.07, 8), mat([0xe03040, 0x3050e0, 0x30b050, 0xe0a020, 0xc040c0, 0x30c0c0][sp3]));
    spool.position.set(0.3 + sp3 * 0.09, 0.93, 0.2);
    mend.add(spool);
  }
  mend.position.set(-13.2, 0, 1.5);
  mend.rotation.y = 0.6;
  fixtures.add(mend);
  bounds.push({ minX: -14.3, maxX: -12.2, minZ: 0.5, maxZ: 2.4 });

  // mirror corner — swaps always need somewhere to check the fit
  const mirrorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.1, 0.08), mat(0xc8a040));
  mirrorFrame.position.set(15.8, 1.35, -1);
  mirrorFrame.rotation.y = -Math.PI / 4;
  fixtures.add(mirrorFrame);
  const mirror = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.9), new THREE.MeshStandardMaterial({ color: 0xbfd4de, roughness: 0.05, metalness: 0.9 }));
  mirror.position.set(15.76, 1.35, -0.96);
  mirror.rotation.y = -Math.PI / 4;
  scene.add(mirror);

  // folding tables with stacked folded clothes — how real swaps handle the overflow
  for (const [fx, fz, fr] of [[-8, 6.5, 0.2], [10.5, 7.8, -0.15]]) {
    const ftable = new THREE.Group();
    const ftop = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.06, 1.0), mat(0xd8d0c0));
    ftop.position.y = 0.78;
    ftable.add(ftop);
    for (const [lx, lz] of [[-1.1, -0.4], [1.1, -0.4], [-1.1, 0.4], [1.1, 0.4]]) {
      const fleg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.78, 0.05), mat(0x888888));
      fleg.position.set(lx, 0.39, lz);
      ftable.add(fleg);
    }
    // folded stacks
    for (let si = 0; si < 5; si++) {
      const foldPalette = [0xc0526a, 0x5a8ac0, 0xe8e0d0, 0x7ab06a, 0x9a6ac0, 0xd0d0d0];
      const col = foldPalette[Math.floor(Math.random() * foldPalette.length)];
      const stackH = 2 + Math.floor(Math.random() * 3);
      for (let sj = 0; sj < stackH; sj++) {
        const folded = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, 0.3), mat(col));
        folded.position.set(-0.9 + si * 0.45, 0.84 + sj * 0.055, (Math.random() - 0.5) * 0.2);
        folded.rotation.y = (Math.random() - 0.5) * 0.2;
        ftable.add(folded);
      }
    }
    ftable.position.set(fx, 0, fz);
    ftable.rotation.y = fr;
    fixtures.add(ftable);
    bounds.push({ minX: fx - 1.4, maxX: fx + 1.4, minZ: fz - 0.7, maxZ: fz + 0.7 });
  }

  // section signs over the main racks — real swaps sort by type
  function sectionSign(text, x, z) {
    const sc = document.createElement('canvas');
    sc.width = 256; sc.height = 96;
    const sx = sc.getContext('2d');
    sx.fillStyle = '#f2ead8';
    sx.fillRect(0, 0, 256, 96);
    sx.fillStyle = '#1e3828';
    sx.font = 'bold 44px Georgia';
    sx.textAlign = 'center';
    sx.fillText(text, 128, 62, 236);
    const st = new THREE.CanvasTexture(sc);
    st.colorSpace = THREE.SRGBColorSpace;
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.41), new THREE.MeshBasicMaterial({ map: st }));
    sm.position.set(x, 2.45, z);
    const reverse = sm.clone();
    reverse.rotation.y = Math.PI;
    scene.add(sm, reverse);
    // hanging wires up to the ceiling — real swap signage hangs
    for (const wx of [-0.45, 0.45]) {
      const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 3.2, 4), mat(0x222222));
      wire.position.set(x + wx, 4.25, z);
      fixtures.add(wire);
    }
  }
  sectionSign('TOPS', -8, -4);
  sectionSign('BOTTOMS', -1, -4);
  sectionSign('DRESSES', 6, -4);
  sectionSign('COATS', -8, 2);
  sectionSign('VINTAGE', -1, 2);
  sectionSign('ACCESSORIES', 6, 2);


  // garment generator: hanger hook + shaped clothing (shirt with sleeves, flared dress, lapelled coat)
  function makeGarment(color, type) {
    const gm = new THREE.Group();
    const shade = (hex, f) => new THREE.Color(hex).multiplyScalar(f).getHex();
    // wire hanger: hook + triangle shoulders
    const hookMat = mat(0xb8bcc4, 0.4);
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.008, 4, 7, Math.PI * 1.4), hookMat);
    hook.position.y = 0.06;
    gm.add(hook);
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.36, 4), hookMat);
    wire.rotation.z = Math.PI / 2;
    wire.position.y = -0.06;
    gm.add(wire);
    if (type === 'dress') {
      const bodice = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.3, 10), mat(color));
      bodice.position.y = -0.28;
      gm.add(bodice);
      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.32, 0.55, 10), mat(color));
      skirt.position.y = -0.68;
      gm.add(skirt);
      for (const sx of [-0.09, 0.09]) {
        const strap = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.02), mat(shade(color, 0.85)));
        strap.position.set(sx, -0.1, 0);
        gm.add(strap);
      }
    } else if (type === 'coat') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.68, 0.07), mat(color));
      body.position.y = -0.44;
      gm.add(body);
      for (const side of [-1, 1]) {
        const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.5, 8), mat(shade(color, 0.92)));
        sleeve.position.set(side * 0.2, -0.42, 0);
        sleeve.rotation.z = side * 0.18;
        gm.add(sleeve);
        const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.3, 0.02), mat(shade(color, 0.75)));
        lapel.position.set(side * 0.07, -0.32, 0.045);
        lapel.rotation.y = -side * 0.3;
        gm.add(lapel);
      }
      for (let bi = 0; bi < 3; bi++) {
        const btn = new THREE.Mesh(new THREE.SphereGeometry(0.012, 5, 3), mat(0x2a2a2a, 0.4));
        btn.position.set(0, -0.4 - bi * 0.12, 0.045);
        gm.add(btn);
      }
    } else {
      // shirt: body + two angled sleeves + collar
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.45, 0.06), mat(color));
      body.position.y = -0.33;
      gm.add(body);
      for (const side of [-1, 1]) {
        const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.28, 8), mat(shade(color, 0.92)));
        sleeve.position.set(side * 0.18, -0.24, 0);
        sleeve.rotation.z = side * 0.35;
        gm.add(sleeve);
      }
      const collar2 = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.015, 4, 8), mat(shade(color, 0.78)));
      collar2.position.y = -0.12;
      collar2.rotation.x = Math.PI / 2;
      gm.add(collar2);
      // hem line
      const hemline = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.02, 0.062), mat(shade(color, 0.82)));
      hemline.position.y = -0.545;
      gm.add(hemline);
    }
    return gm;
  }

  // clothing racks — the heart of the swap (swap.season reference look)
  const rackPositions = [
    [-8, -4], [-1, -4], [6, -4],
    [-8, 2], [-1, 2], [6, 2],
  ];
  const clothColors = [0xc0526a, 0x5a8ac0, 0xe8e0d0, 0x3a3a3a, 0x7ab06a, 0x9a6ac0, 0xd0d0d0, 0x224, 0xa0522d];
  for (const [rx, rz] of rackPositions) {
    const rack = new THREE.Group();
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 4.4, 8), mat(0x999999));
    bar.rotation.z = Math.PI / 2;
    bar.position.y = 1.7;
    rack.add(bar);
    for (const lx of [-2.1, 2.1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.7, 8), mat(0x999999));
      leg.position.set(lx, 0.85, 0);
      rack.add(leg);
    }
    // hanging garments — shirts, dresses and coats with real shapes
    const types = ['shirt', 'dress', 'coat', 'shirt', 'shirt', 'dress', 'coat', 'shirt'];
    for (let i = 0; i < 8; i++) {
      const c = clothColors[Math.floor(Math.random() * clothColors.length)];
      const item = makeGarment(c, types[i]);
      item.position.set(-1.9 + i * 0.55, 1.66, 0);
      item.rotation.y = (Math.random() - 0.5) * 0.3;
      rack.add(item);
    }
    rack.position.set(rx, 0, rz);
    fixtures.add(rack);
    bounds.push({ minX: rx - 2.4, maxX: rx + 2.4, minZ: rz - 0.5, maxZ: rz + 0.5 });
  }

  // DJ booth east side
  const booth = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.1, 1.2), mat(0x1c1c24));
  booth.position.set(14, 0.55, 3);
  fixtures.add(booth);
  bounds.push({ minX: 12.7, maxX: 15.3, minZ: 2.4, maxZ: 3.6 });
  const djGlow = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.3, 0.1), new THREE.MeshBasicMaterial({ color: 0x50ffd0 }));
  djGlow.position.set(14, 1.25, 2.4);
  fixtures.add(djGlow);
  const dj = makePerson({ top: 0x222228, bottom: 0x222228, skin: 0x8a5a3a, hair: 0x111111 });
  dj.group.position.set(14, 0, 4.2);
  dj.group.rotation.y = Math.PI;
  scene.add(dj.group);


  // yoga corner west side: mats on the floor
  for (let i = 0; i < 4; i++) {
    const ym = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.03, 2), mat([0xc0526a, 0x5a8ac0, 0x7ab06a, 0x9a6ac0][i]));
    ym.position.set(-14 + (i % 2) * 1.4, 0.02, -6 + Math.floor(i / 2) * 2.6);
    fixtures.add(ym);
  }

  // NPCs milling around the racks
  const npcs = [];
  const npcLooks = [
    { top: 0xd0d0d0, skin: 0xe8c098, hair: 0x6a4a26, hairStyle: 'long', height: 0.96 },
    { top: 0x7ab06a, skin: 0x8a5a3a, hair: 0x14100c, hairStyle: 'short', height: 1.04 },
    { top: 0xc0526a, skin: 0xd8a878, hair: 0x2a1a12, hairStyle: 'bun', height: 0.94 },
    { top: 0x334466, skin: 0xb87a50, hair: 0x0e0c0a, hairStyle: 'short', height: 1.06 },
    { top: 0x9a6ac0, skin: 0xe0b088, hair: 0x8a6a3a, hairStyle: 'long', height: 0.97 },
    { top: 0xd0894a, skin: 0xe8c098, hair: 0x4a3524, hairStyle: 'short', height: 1.0 },
  ];
  for (let i = 0; i < 6; i++) {
    const n = makePerson(npcLooks[i]);
    const home = rackPositions[i];
    // Keep browsers on the rack side of each aisle, clear of the entry path.
    n.group.position.set(home[0] + (i % 2 ? -1 : 1), 0, home[1] + 1.03);
    n.group.rotation.y = Math.PI;
    scene.add(n.group);
    npcs.push({ p: n, t: Math.random() * 4, home });
  }
  const chatter = makeChatter(scene, npcs.map(o => o.p), ['🧥','👗','🎶','🧦','🛍']);


  // ---- Baltimore richness pass ----
  // shade sails overhead (swap.season signature look)
  const sailMat = new THREE.MeshStandardMaterial({ color: 0xe8ddc8, roughness: 0.9, side: THREE.DoubleSide });
  for (const [sx, sz, rot] of [[-6, -2, 0.1], [4, 0, -0.12], [-2, 5, 0.08]]) {
    const sail = new THREE.Mesh(new THREE.CircleGeometry(3.2, 3), sailMat);
    sail.rotation.x = -Math.PI / 2 + 0.15;
    sail.rotation.z = rot;
    sail.position.set(sx, 5.2, sz);
    scene.add(sail);
  }
  // harbor dusk vista outside the north windows: water, domino-sugar-ish glow sign, cranes
  const harbor = new THREE.Mesh(new THREE.PlaneGeometry(60, 8), new THREE.MeshBasicMaterial({ color: 0x0e1e30 }));
  harbor.position.set(0, 2.5, -14.5);
  scene.add(harbor);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(60, 6), new THREE.MeshStandardMaterial({ color: 0x1a3048, roughness: 0.3, metalness: 0.6 }));
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -0.5, -14);
  scene.add(water);
  // glowing factory sign across the harbor
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 512; signCanvas.height = 96;
  const sc = signCanvas.getContext('2d');
  sc.fillStyle = '#101820'; sc.fillRect(0, 0, 512, 96);
  sc.font = 'bold 56px Georgia'; sc.textAlign = 'center'; sc.fillStyle = '#ff5a3c';
  sc.fillText('SWAP SEASON', 256, 66);
  const signTex = new THREE.CanvasTexture(signCanvas);
  signTex.colorSpace = THREE.SRGBColorSpace;
  const glowSign = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.7), new THREE.MeshBasicMaterial({ map: signTex, transparent: true }));
  glowSign.position.set(-6, 3.4, -14.2);
  scene.add(glowSign);
  // crane silhouettes
  for (const cx of [4, 9]) {
    const crane = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5, 0.3), new THREE.MeshBasicMaterial({ color: 0x0a0e16 }));
    crane.position.set(cx, 2, -13.8);
    scene.add(crane);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.25, 0.25), new THREE.MeshBasicMaterial({ color: 0x0a0e16 }));
    arm.position.set(cx - 1.2, 4.3, -13.8);
    scene.add(arm);
  }
  // bar area along south wall with stools + string of pennant flags
  const barTop = new THREE.Mesh(new THREE.BoxGeometry(8, 0.12, 1.0), mat(0x6a4a2e));
  barTop.position.set(-8, 1.05, 10.6);
  fixtures.add(barTop);
  for (let i = 0; i < 32; i++) timber(-11.87 + i * 0.25, 0.5, 10.16, 0.22, 0.96, 0.055, i % 3 ? 0x794625 : 0x884f31);
  timber(-8, 0.18, 10.07, 8, 0.055, 0.065, 0xb99351);
  const barBase = new THREE.Mesh(new THREE.BoxGeometry(8, 1.0, 0.85), mat(0x3a2e22));
  barBase.position.set(-8, 0.5, 10.6);
  fixtures.add(barBase);
  bounds.push({ minX: -12.2, maxX: -3.8, minZ: 10.0, maxZ: 11.2 });
  for (let i = 0; i < 4; i++) {
    const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.7, 10), mat(0x8a6a4a));
    stool.position.set(-11 + i * 2, 0.35, 9.6);
    fixtures.add(stool);
  }
  // beer taps on the bar
  for (let i = 0; i < 3; i++) {
    const tap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.5, 8), mat(0xb89858));
    tap.position.set(-9.5 + i * 1.2, 1.35, 10.6);
    fixtures.add(tap);
  }
  // pennant bunting across the room
  const flagColors = [0xc0526a, 0xe8c060, 0x5a8ac0, 0x7ab06a, 0xd07ac0];
  for (let i = 0; i < 16; i++) {
    const flag = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.4, 4), mat(flagColors[i % 5]));
    flag.rotation.x = Math.PI;
    const t = i / 15;
    flag.position.set(-15 + t * 30, 4.6 - Math.sin(t * Math.PI) * 0.5, 7 - t * 14);
    fixtures.add(flag);
  }
  // DJ booth detail: turntables + speakers
  for (const dx of [-0.7, 0.7]) {
    const tt = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 20), mat(0x111116));
    tt.position.set(14 + dx, 1.13, 3);
    fixtures.add(tt);
    const vinyl = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.055, 20), mat(0x050508));
    vinyl.position.set(14 + dx, 1.13, 3);
    fixtures.add(vinyl);
  }
  for (const spx of [12.6, 15.4]) {
    const spk = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.1, 0.5), mat(0x14141c));
    spk.position.set(spx, 0.55, 2.2);
    fixtures.add(spk);
    const cone1 = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 12), mat(0x2a2a38));
    cone1.rotation.x = Math.PI / 2;
    cone1.position.set(spx, 0.75, 1.94);
    fixtures.add(cone1);
  }
  // christmas corner: small tree + holiday photo backdrop (very swap.season)
  const miniTree = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.6, 9), mat(0x2e5230));
  miniTree.position.set(14.8, 0.8, -4.56);
  fixtures.add(miniTree);
  for (let i = 0; i < 24; i++) {
    const t = i / 24;
    const bauble = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffdf82 : 0xf25755 }));
    const radius = (1 - t) * 0.7;
    bauble.position.set(14.8 + radius * Math.cos(i), 0.1 + t * 1.48, -4.56 + radius * Math.sin(i));
    fixtures.add(bauble);
  }
  bounds.push({ minX: 14.2, maxX: 15.85, minZ: -7.1, maxZ: -4 });
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.4), new THREE.MeshStandardMaterial({ color: 0x8a2a3a, roughness: 0.9 }));
  backdrop.position.set(15.6, 1.3, -5.5);
  backdrop.rotation.y = -Math.PI / 2 - 0.3;
  scene.add(backdrop);
  // disco ball
  const disco = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), new THREE.MeshStandardMaterial({ color: 0xc0c8d8, roughness: 0.15, metalness: 0.95 }));
  disco.position.set(4, 5.0, 0);
  scene.add(disco);
  // Colored mood lighting
  const teal = new THREE.PointLight(0x30c0b0, 10, 14);
  teal.position.set(9, 4.5, 5);
  scene.add(teal);

  // player + Stacy (filming a tiktok with her friend near the entrance)
  const christian = makePerson({ photo: faces.christian, top: 0x5a6b42, bottom: 0x3a3a44, hair: 0x6a4a2e, hairStyle: 'short', jacket: true, skin: 0xe0b088, ...playerIdentity(faces) });
  christian.group.position.set(-1.5, 0, 4.1);
  christian.group.rotation.y = Math.atan2(-2.5, 3.9);
  window.__playerFacing = christian.group.rotation.y;
  scene.add(christian.group);

  const stacy = makePerson({ outfit: 'dress', photo: faces.stacy, top: 0x4a7a52, bottom: 0x2c2c34, hair: 0x2e1e14, hairStyle: 'long', skin: 0xe8c098, name: 'Stacy', });
  stacy.group.position.set(-4, 0, 8);
  stacy.group.rotation.y = 2.6;
  scene.add(stacy.group);
  const friend = makePerson({ top: 0xd0a0b8, skin: 0xd8a878, hair: 0x5a3a1a, hairStyle: 'long' });
  friend.group.position.set(-5.4, 0, 8.3);
  friend.group.rotation.y = 2.1;
  scene.add(friend.group);

  const followCam = new FollowCam(camera);
  followCam.offset.set(0, 3.05, 4.6);
  followCam.lookOffset.y = 1.5;
  followCam.setRoom(-16.5, 16.5, -11.5, 11.5, 4.08);
  followCam.snap(christian.group.position, christian.group.rotation.y);
  const player = new PlayerController(christian, input, bounds);
  
  const interactions = new Interactions(scene);
  const guide = new GuideMarker(scene);
  guide.setTarget(-4, 8);
  // ===== OUR PAST EVENTS wall — real swap season posters in neon, clickable =====
  // neon sign over the poster row
  const neonC = document.createElement('canvas');
  neonC.width = 1024; neonC.height = 160;
  const ncx = neonC.getContext('2d');
  ncx.fillStyle = 'rgba(0,0,0,0)';
  ncx.clearRect(0, 0, 1024, 160);
  ncx.font = 'bold 92px Arial';
  ncx.textAlign = 'center';
  ncx.shadowColor = '#ff4ac8';
  ncx.shadowBlur = 34;
  ncx.fillStyle = '#ffd8f2';
  ncx.fillText('OUR PAST EVENTS', 512, 108);
  ncx.shadowBlur = 12;
  ncx.fillStyle = '#ff8ade';
  ncx.fillText('OUR PAST EVENTS', 512, 108);
  const neonT = new THREE.CanvasTexture(neonC);
  neonT.colorSpace = THREE.SRGBColorSpace;
  const neonSign = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.4), new THREE.MeshBasicMaterial({ map: neonT, transparent: true, side: THREE.DoubleSide }));
  neonSign.position.set(4, 4.5, 11.7);
  neonSign.rotation.y = Math.PI;
  scene.add(neonSign);
  // soft pink neon spill on the wall
  const neonGlow = new THREE.PointLight(0xff4ac8, 14, 12, 1.6);
  neonGlow.position.set(4, 4.2, 10.6);
  scene.add(neonGlow);

  // poster viewer overlay — tap a poster, see it big, tap anywhere/✕ to close
  let disposed = false;
  let cancelActivity = null;
  function onEscape(event) {
    if (!cancelActivity || event.key !== 'Escape') return;
    event.preventDefault();
    event.stopImmediatePropagation();
    cancelActivity();
  }
  window.addEventListener('keydown', onEscape, true);

  function showPosterOverlay(url, title) {
    player.frozen = true;
    const ov = document.createElement('div');
    ov.className = 'scene-dom-extra';
    ov.style.cssText = 'position:fixed;inset:0;z-index:1100;background:rgba(10,6,10,.92);display:flex;align-items:center;justify-content:center;flex-direction:column;touch-action:none';
    const img = document.createElement('img');
    img.alt = title;
    img.src = url;
    img.style.cssText = 'max-width:88vw;max-height:74vh;border-radius:8px;box-shadow:0 0 60px rgba(255,74,200,.35)';
    const cap = document.createElement('div');
    cap.textContent = title;
    cap.style.cssText = 'color:#ffd8f2;font-family:Georgia,serif;font-size:18px;margin-top:14px;text-shadow:0 0 12px #ff4ac8';
    const closeB = document.createElement('button');
    closeB.textContent = '✕ close';
    closeB.style.cssText = 'position:absolute;top:max(16px,env(safe-area-inset-top));left:16px;min-height:44px;cursor:pointer;color:#fff;background:rgba(255,74,200,.4);border:1.5px solid rgba(255,255,255,.5);border-radius:14px;padding:10px 18px;font-family:Arial;font-size:16px';
    ov.appendChild(img); ov.appendChild(cap); ov.appendChild(closeB);
    cancelActivity = () => {
      ov.remove();
      cancelActivity = null;
      input.clear();
      player.frozen = false;
    };
    ov.addEventListener('click', cancelActivity, { once: true });
    document.body.appendChild(ov);
  }
  const eventPosters = [
    ['assets/frames/swap-fall.jpg', 'SWAP INTO FALL — Right Proper Brewing, DC'],
    ['assets/frames/swap-artofthe.jpg', 'The Art of the Swap — HOMME Gallery, DC'],
    ['assets/frames/swap-may.jpg', 'Clothing Swap — HeARTwares, Baltimore'],
    ['assets/frames/swap-oatly.jpg', 'Friendsgiving Swap x Oatly — Urby Navy Yard'],
    ['assets/frames/swap-vintage.jpg', 'The Vintage Swap — HOMME Gallery, DC'],
  ];
  eventPosters.forEach(([url, title], i) => {
    const tex = new THREE.TextureLoader().load(url);
    tex.colorSpace = THREE.SRGBColorSpace;
    const poster = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 1.95), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.14 }));
    const px = -3.5 + i * 3.2;
    poster.position.set(px, 2.15, 11.72);
    poster.rotation.y = Math.PI;
    scene.add(poster);
    // thin cream frame
    const pf = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.1, 0.05), mat(0xe8e0d0));
    pf.position.set(px, 2.15, 11.78);
    fixtures.add(pf);
  interactions.add({
      pos: new THREE.Vector3(px, 0, 10.9), radius: 1.6, label: 'Poster: ' + title.split(' — ')[0],
      action: () => { showPosterOverlay(url, title); },
    });
  });
    interactions.add({
    pos: new THREE.Vector3(-12.6, 0, 2.6), radius: 2.2, label: 'The mending station',
    action: async () => {
      await dialogue.play([
        { speaker: 'Stacy', text: 'The mending station. Rip a seam? Loose button? Fix it here instead of tossing it. Half of slow fashion is just a needle and fifteen minutes.' },
        { speaker: 'Christian', text: 'I fixed a button once. crooked. ugly. my favorite button. it has personality now.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(0, 0, -8.5), radius: 2.4, label: 'The impact counter',
    action: async () => {
      await dialogue.play([
        { speaker: 'Stacy', text: 'Two thousand eight hundred forty seven garments rehomed. Every swap, the number climbs. That is thousands of pieces NOT in a landfill.' },
        { speaker: 'Christian', text: 'more taste, less waste. honestly? best tagline in the baltimore fashion ecosystem.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-8, 0, -8.5), radius: 2.2, label: 'The community board',
    action: async () => {
      await dialogue.play([
        { speaker: 'Christian', text: 'these notes… “found my wedding jacket here”. “the red boots changed my life”. “whoever brought the velvet blazer — thank you, I wear it every friday”.' },
        { speaker: 'Stacy', text: 'people leave them after every swap. I read them when I need to remember why we do this.' },
      ]);
    },
  });

  // Kylie's Run Club flyer by the entrance — unlocks the track race
  // ===== REAL BALTIMORE MATCH: the rowhouse soul of the swap =====
  // iconic white marble steps at the entrance — THE baltimore thing
  for (let ms = 0; ms < 3; ms++) {
    const marbleSteps = new THREE.Mesh(new THREE.BoxGeometry(1.8 - ms * 0.15, 0.22, 0.55), new THREE.MeshStandardMaterial({ color: 0xe8e6e0, roughness: 0.25 }));
    marbleSteps.position.set(-8, 0.11 + ms * 0.22, 11.4 + ms * 0.4);
    fixtures.add(marbleSteps);
  }
  // formstone-ish brick facade texture strip visible through the entry — baltimore rowhouse signature
  const fsC = document.createElement('canvas');
  fsC.width = 128; fsC.height = 128;
  const fx2 = fsC.getContext('2d');
  fx2.fillStyle = '#8a6a58';
  fx2.fillRect(0, 0, 128, 128);
  fx2.strokeStyle = '#6a4e40';
  fx2.lineWidth = 3;
  for (let sy = 0; sy < 128; sy += 21) {
    fx2.beginPath();
    fx2.moveTo(0, sy);
    fx2.lineTo(128, sy);
    fx2.stroke();
    for (let sx2 = (sy / 21) % 2 ? 0 : 16; sx2 < 128; sx2 += 32) {
      fx2.beginPath();
      fx2.moveTo(sx2, sy);
      fx2.lineTo(sx2, sy + 21);
      fx2.stroke();
    }
  }
  const fsT = new THREE.CanvasTexture(fsC);
  fsT.wrapS = fsT.wrapT = THREE.RepeatWrapping;
  fsT.repeat.set(4, 2);
  fsT.colorSpace = THREE.SRGBColorSpace;
  const fsWall = new THREE.Mesh(new THREE.PlaneGeometry(9, 3.2), new THREE.MeshStandardMaterial({ map: fsT, roughness: 0.85 }));
  fsWall.position.set(-8, 1.6, 12.6);
  fsWall.rotation.y = Math.PI;
  scene.add(fsWall);
  // natty boh poster — baltimore's beer, every rowhouse party has one
  const nbC = document.createElement('canvas');
  nbC.width = 128; nbC.height = 160;
  const nx2 = nbC.getContext('2d');
  nx2.fillStyle = '#f0e8d8';
  nx2.fillRect(0, 0, 128, 160);
  nx2.fillStyle = '#1a1a2a';
  nx2.font = 'bold 17px Arial';
  nx2.textAlign = 'center';
  nx2.fillText('NATTY BOH', 64, 148);
  // the mustache man
  nx2.fillStyle = '#f0c8a0';
  nx2.beginPath();
  nx2.arc(64, 62, 30, 0, 7);
  nx2.fill();
  nx2.fillStyle = '#1a1a1a';
  nx2.beginPath();
  nx2.ellipse(64, 76, 18, 7, 0, 0, 7);
  nx2.fill();
  nx2.fillStyle = '#fff';
  nx2.beginPath();
  nx2.arc(53, 54, 5, 0, 7);
  nx2.arc(75, 54, 5, 0, 7);
  nx2.fill();
  const nbT = new THREE.CanvasTexture(nbC);
  nbT.colorSpace = THREE.SRGBColorSpace;
  const nbM = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.05), new THREE.MeshStandardMaterial({ map: nbT, roughness: 0.85 }));
  nbM.position.set(9.5, 1.9, -9.85);
  scene.add(nbM);
  // ravens purple + orioles orange string lights alternating — baltimore sports loyalty lighting
  for (let li = 0; li < 14; li++) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), new THREE.MeshBasicMaterial({ color: li % 2 ? 0x7030c0 : 0xff7020 }));
    bulb.position.set(-6 + li * 1.0, 3.5 + Math.sin(li * 1.2) * 0.15, -9.7);
    fixtures.add(bulb);
  }
  interactions.add({
    pos: new THREE.Vector3(9.5, 0, -9), radius: 2.0, label: 'Natty Boh poster',
    action: async () => {
      player.frozen = true;
      await dialogue.play([
        { speaker: 'Christian', text: 'The mustache man. Baltimore in a single frame.' },
        { speaker: 'Stacy', text: 'It is literally the law. Every rowhouse party has one. I think the city inspects.' },
      ]);
      player.frozen = false;
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-8, 0, 9.6), radius: 1.7, label: 'The marble steps',
    action: async () => {
      player.frozen = true;
      await dialogue.play([
        { speaker: 'Christian', text: 'White marble steps. People really scrub these by hand?' },
        { speaker: 'Stacy', text: 'For a hundred years, yes. Baltimore has opinions about its steps. Do not chip them.' },
      ]);
      player.frozen = false;
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-14.5, 0, 9.5), radius: 2.2, label: 'Run Club flyer',
    action: async () => {
      player.frozen = true;
      await dialogue.play([
        { speaker: 'Christian', text: 'A flyer: KYLIE\'S RUN CLUB — Wootton High track, Thursdays. "Marathon prep. Hurdles. No excuses."' },
        { speaker: 'Kylie ❤️', text: 'You thinking about it? Because Maya is FAST and I need the practice. Come watch a lap!' },
      ]);
      const c = await choice(['Head to the Wootton track', 'Stay at the swap']);
      player.frozen = false;
      if (c === 0) {
        const { runclubScene } = await import('./runclub.js');
        game.switchScene(runclubScene);
      }
    },
  });

  // --- DJ booth minigame: make beats, unlock banks with vinyl, publish ---
  interactions.add({
    pos: new THREE.Vector3(13.4, 0, 4.6), radius: 2.2, label: 'DJ the booth — make beats',
    action: async () => {
      player.frozen = true;
      await dialogue.play([{ speaker: 'DJ', text: 'Yo — you want a turn on the decks? The booth is yours, bronco. Make something.' }]);
      if (disposed) return;
      // Reopening the sequencer takes over from a previously published loop.
      if (window.__djLoop) {
        clearInterval(window.__djLoop.timer);
        window.__djLoop.AC.close().catch(() => {});
        window.__djLoop = null;
        state.djPerforming = false;
      }
      const session = runDJMinigame(inventory().records);
      const exit = document.getElementById('dj-exit');
      const boothUI = exit?.parentElement;
      if (boothUI) {
        boothUI.classList.add('swap-booth');
        // The shared pads prefix each name with a platform-specific emoji.
        for (const pad of boothUI.querySelectorAll('#dj-pads button')) {
          const name = pad.querySelector('span');
          if (name) pad.replaceChildren(name);
        }
        cancelActivity = () => exit.click();
      }
      let res;
      try {
        res = await session;
      } catch {
        showObjective('The decks are unavailable. You can keep exploring.', 3000);
        player.frozen = false;
        return;
      } finally {
        boothUI?.remove();
        cancelActivity = null;
        input.clear();
      }
      if (disposed) return;
      if (res.perform) {
        state.djPerforming = true;
        showObjective('🎤 your set is live — the crowd is coming over. Walk away whenever, the music keeps spinning.', 5000);
      }
      if (res.published) {
        await dialogue.play([
          { speaker: 'DJ', text: 'You PUBLISHED it?? Bold. SoundCloud is gonna feel that one.' },
          { speaker: 'Stacy', text: 'Already liked it. Obviously.' },
        ]);
      }
      player.frozen = false;
    },
  });

  const styles = document.createElement('style');
  styles.textContent = `
    .swap-booth {
      overflow-y:auto; touch-action:pan-y; overscroll-behavior:contain;
      padding:max(72px,calc(env(safe-area-inset-top) + 58px)) 10px max(20px,env(safe-area-inset-bottom));
      text-align:center; justify-content:safe center !important; z-index:1100 !important;
    }
    .swap-booth > * { flex-shrink:0; max-width:100%; }
    .swap-booth #dj-exit {
      position:fixed !important; top:max(10px,env(safe-area-inset-top)) !important;
      left:max(12px,env(safe-area-inset-left)) !important; min-height:44px;
    }
    .swap-booth #dj-pads { grid-template-columns:repeat(auto-fit,minmax(56px,1fr)) !important; width:min(92vw,640px); }
    .swap-booth #dj-pads button { width:100% !important; padding:2px; }
    .swap-booth #dj-pads span {
      background:#140b23e0; color:white !important; padding:4px; border-radius:6px;
      font:bold 13px Arial,sans-serif !important; text-transform:capitalize;
    }
    .swap-booth #dj-grid + div { flex-wrap:wrap; justify-content:center; }
    .swap-booth #dj-grid + div button { padding:10px !important; min-height:44px; }
    .swap-booth #dj-status { height:auto !important; }
    .swap-booth #dj-grid > div { gap:2px !important; max-width:100%; }
    #choice-box.swap-yoga {
      top:50%; bottom:auto; transform:translateY(-50%); background:#15241ff5; color:#ffebbf;
      margin:auto; width:min(92vw,420px); border-radius:20px; padding:14px; z-index:90;
      max-height:96dvh; overflow:auto; touch-action:pan-y; text-align:center;
    }
    #choice-box.swap-yoga::before { content:attr(data-pose); font:bold 18px Georgia,serif; }
    #choice-box.swap-yoga button { min-height:44px; width:100%; flex-shrink:0; }
    @media (max-height:440px) {
      #choice-box.swap-yoga { display:grid; grid-template-columns:1fr 1fr; gap:6px; }
      #choice-box.swap-yoga::before, #choice-box.swap-yoga button:last-child { grid-column:1 / -1; }
      #choice-box.swap-yoga button { min-width:0; padding:6px; font-size:15px; }
    }`;
  document.head.appendChild(styles);
  const state = { hung: 0, djPerforming: false };
  const freeTime = 'Dance at the DJ booth, try yoga, or meet Stacy for DC.';

  // --- Stacy ---
  interactions.add({
    pos: new THREE.Vector3(-4, 0, 8), radius: 2.4, label: 'Stacy ❤️', once: true,
    action: async () => {
      player.frozen = true;
      await dialogue.play([
        { speaker: 'Stacy', text: '— and THAT is why you come to the swap this weekend — oh. You finally made it, babe! What took you so long?' },
        { speaker: 'Christian', text: 'I don’t even know where to start. Anyway — where do you want these?' },
        { speaker: 'Stacy', text: 'Just drop them over there, babe.' },
      ]);
      // vintage camera payoff — the whole reason christian was collecting them
      const inv2 = inventory();
      if (inv2.cameras > 0) {
        const camLines = [
          { speaker: 'Christian', text: 'Oh — before I forget. I found some vintage cameras on the way. For you.' },
          { speaker: 'Stacy', text: inv2.cameras >= 5
              ? 'WAIT. Five?! Christian — the film grain on these is going to be INSANE. This is the best swap ever.'
              : inv2.cameras >= 2
                ? 'Babe!! Vintage?! These are going to shoot SO well. You know me too well.'
                : 'Ooh — vintage! Look at this little lens. Thank you, babe.' },
        ];
        if (inv2.cameras >= 5) camLines.push({ speaker: 'Stacy', text: 'Full collection energy. TikTok is going to lose its mind.' });
        await dialogue.play(camLines);
      }
      if (disposed) return;
      guide.setTarget(6, 8);
      setObjective('Hang the clothes on the marked rack — 4 pieces.');
      hangInt.hidden = false;
      player.frozen = false;
    },
  });

  // Each piece stays on the rack if the player walks away halfway through.
  const dropRack = new THREE.Group();
  const drBar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 4.4, 8), mat(0xcca050));
  drBar.rotation.z = Math.PI / 2;
  drBar.position.y = 1.7;
  dropRack.add(drBar);
  for (const lx of [-2.1, 2.1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.7, 8), mat(0x999999));
    leg.position.set(lx, 0.85, 0);
    dropRack.add(leg);
  }
  dropRack.position.set(6, 0, 8);
  scene.add(dropRack);
  bounds.push({ minX: 3.6, maxX: 8.4, minZ: 7.5, maxZ: 8.5 });


  const hangInt = interactions.add({
    pos: new THREE.Vector3(6, 0, 8), radius: 2.6, label: 'Hang clothes · 0/4',
    action: async () => {
      player.frozen = true;
      state.hung++;
      const c = clothColors[(state.hung * 3) % clothColors.length];
      const item = makeGarment(c, ['shirt', 'coat', 'dress', 'shirt'][state.hung % 4]);
      batchFixtures(item);
      item.position.set((state.hung - 2.5) * 0.95, 1.66, 0);
      dropRack.add(item);
      hangInt.label = `Hang clothes · ${state.hung}/4`;
      if (state.hung >= 4) {
        try { localStorage.setItem('cp-done-swap', '1'); } catch {}
        await dialogue.play([
          { speaker: 'Christian', text: 'That’s everything — even Tre’s blanket-cardigan. May it find a loving home.' },
          { speaker: 'Stacy', text: 'You’re the best. Okay — enjoy the party! DJ’s actually good tonight.' },
        ]);
        if (disposed) return;
        hangInt.hidden = true;
        // keep the beacon on Stacy — she IS the exit to DC, and nothing else marks her
        guide.setTarget(-4, 8);
        danceInt.hidden = false;
        yogaInt.hidden = false;
        stacy2Int.hidden = false;
        setObjective(freeTime);
      } else {
        setObjective(`Hung ${state.hung}/4 · ${actionKey} to hang another piece`);
      }
      player.frozen = false;
    },
  });
  hangInt.hidden = true;

  // A real tap target on the beat, with a fixed inner ring to time against.
  function playBeats() {
    const panel = document.createElement('div');
    panel.className = 'scene-dom-extra';
    panel.style.cssText = 'position:fixed;inset:0;z-index:1100;background:#120923cd;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:12px;color:white;font:bold 18px Georgia;text-align:center;touch-action:none';
    panel.innerHTML = `
      <div aria-live="polite"></div>
      <button aria-label="Hit the beat" style="position:relative;display:grid;place-items:center;width:min(54vh,230px);aspect-ratio:1;border:0;border-radius:50%;background:#241b35;cursor:pointer;color:#ffdfa1;font:bold 17px Georgia">
        <span style="position:absolute;inset:0;border-radius:50%;border:6px solid #ffd663"></span>
        <span style="position:absolute;inset:29%;border:2px dashed currentColor;border-radius:50%"></span>
        <strong style="z-index:1"></strong>
      </button>
      <div>Tap on green${touch ? '' : ' or press E'}</div>
      <button style="min-height:46px;padding:8px 22px;border-radius:24px;color:white;background:#462e50;border:1px solid #ffdfa1;cursor:pointer;font:16px Georgia">Leave dance</button>`;
    document.body.appendChild(panel);
    const beatButton = panel.querySelector('button');
    const ring = panel.querySelector('span');
    const feedback = panel.querySelector('strong');
    const score = panel.firstElementChild;
    input.clear();
    return new Promise(resolve => {
      let beat = 0, hits = 0, start = performance.now(), frame;
      let judging = false, tapped = false;
      function finish(result) {
        cancelAnimationFrame(frame);
        panel.remove();
        cancelActivity = null;
        input.clear();
        resolve(result);
      }
      cancelActivity = () => finish(null);
      panel.lastElementChild.onclick = cancelActivity;
      function step(now) {
        const elapsed = now - start;
        const pressed = input.consumeInteract() || tapped;
        tapped = false;
        if (judging) {
          if (elapsed >= 270) {
            if (++beat === 6) return finish(hits);
            judging = false;
            start = now;
          }
        } else {
          const t = elapsed / (1100 - beat * 90);
          const ready = t >= 0.72 && t <= 1.15;
          const color = ready ? '#62fcb1' : '#ffdb85';
          const label = ready ? 'HIT' : String(beat + 1);
          if (feedback.textContent !== label) {
            feedback.textContent = label;
            ring.style.borderColor = feedback.style.color = color;
            score.textContent = `Beat ${beat + 1} of 6 · ${hits} hits`;
          }
          ring.style.transform = `scale(${Math.max(0.22, 1 - t * 0.65)})`;
          if (pressed || t > 1.15) {
            if (ready) hits++;
            feedback.textContent = ready ? 'Nice!' : t < 0.72 ? 'Early' : 'Miss';
            feedback.style.color = ready ? '#62fcb1' : '#ffa7ac';
            judging = true;
            start = now;
          }
        }
        frame = requestAnimationFrame(step);
      }
      beatButton.onpointerdown = e => {
        e.preventDefault();
        if (!judging) tapped = true;
      };
      frame = requestAnimationFrame(step);
    });
  }

  const danceInt = interactions.add({
    pos: new THREE.Vector3(11.6, 0, 3), radius: 2.2, label: 'Dance at the DJ booth',
    action: async () => {
      player.frozen = true;
      await dialogue.play([{ speaker: 'DJ', text: 'Y’all ready?? Match the beat — tap when the ring turns green!' }]);
      if (disposed) return;
      const hits = await playBeats();
      if (disposed) return;
      if (hits !== null) {
        showObjective(`Dance score · ${hits}/6`, 3200);
        await dialogue.play([
          { speaker: 'DJ', text: hits >= 4 ? 'Ayy — some MOVES over here! Baltimore appreciates you.' : hits >= 2 ? 'Not bad, not bad. The floor forgives you.' : 'Bless your heart. Keep practicing, bronco.' },
        ]);
      }
      player.frozen = false;
    },
  });
  danceInt.hidden = true;

  // --- yoga minigame: pose sequence buttons ---
  const yogaInt = interactions.add({
    pos: new THREE.Vector3(-13.5, 0, -5), radius: 2.6, label: 'Join the yoga lesson',
    action: async () => {
      player.frozen = true;
      const poses = ['Downward dog', 'Tree pose', 'Eagle pose', 'Lotus'];
      const sequence = [];
      for (let i = 0; i < 3; i++) sequence.push(poses[Math.floor(Math.random() * poses.length)]);
      let score = 0;
      await dialogue.play([{ speaker: 'Instructor', text: 'Welcome in. I’ll call a pose — pick it before the breath ends. And remember: the swap clothes are watching.' }]);
      for (const [round, target] of sequence.entries()) {
        if (disposed) return;
        const opts = [...poses].sort(() => Math.random() - 0.5);
        const box = document.getElementById('choice-box');
        box.classList.add('swap-yoga');
        box.dataset.pose = `Pose ${round + 1}/3 · ${target}`;
        const idx = await choice([...opts, 'Leave yoga']);
        box.classList.remove('swap-yoga');
        delete box.dataset.pose;
        if (disposed) return;
        if (idx < 0 || idx === opts.length) {
          input.clear();
          player.frozen = false;
          return;
        }
        if (opts[idx] === target) {
          score++;
          await dialogue.play([{ speaker: 'Instructor', text: ['Beautiful.', 'Yes — breathe into it.', 'The rack of cardigans is at peace.'][score - 1] || 'Beautiful.' }]);
        } else {
          await dialogue.play([{ speaker: 'Instructor', text: 'That is… not that pose. But it IS a stretch of some kind.' }]);
        }
      }
      await dialogue.play([
        { speaker: 'Instructor', text: score === 3 ? 'Perfect practice. Namaste, traveler of MoCo.' : 'Namaste. Your chakras are somewhere in the inner harbor.' },
      ]);
      player.frozen = false;
    },
  });
  yogaInt.hidden = true;

  // --- Stacy again: the DC trigger ---
  const stacy2Int = interactions.add({
    pos: new THREE.Vector3(-4, 0, 8), radius: 2.4, label: 'Stacy — ready for DC?',
    action: async () => {
      player.frozen = true;
      await dialogue.play([
        { speaker: 'Stacy', text: 'Hey — we’re going to DC tonight with Mark and Kylie. You still remember that, right?' },
        { speaker: 'Christian', text: 'Of course.' },
        { speaker: 'Stacy', text: 'Good. Then let’s go — they’re already down there!' },
      ]);
      const { dcScene } = await import('./dc.js');
      if (!disposed) game.switchScene(dcScene);
    },
  });
  stacy2Int.hidden = true;

  setObjective('Meet Stacy by the bar.');


  // collectibles: vintage cameras for Stacy + vinyl records
  const pickups = new Pickups(scene);
  const inv = inventory();
  pickups.add(makeCameraMesh(), -10, 5, 'camera--10-5', (id) => { inv.cameras++; showObjective((id.startsWith('camera') ? '📷 vintage camera for Stacy!' : '🎵 vinyl record — new sound unlocked!') + ' (' + inv.cameras + ')', 2500); });
  pickups.add(makeCameraMesh(), 10, -7, 'camera-10--7', (id) => { inv.cameras++; showObjective((id.startsWith('camera') ? '📷 vintage camera for Stacy!' : '🎵 vinyl record — new sound unlocked!') + ' (' + inv.cameras + ')', 2500); });
  pickups.add(makeRecordMesh(), -6, -9, 'record--6--9', (id) => { inv.records++; showObjective((id.startsWith('camera') ? '📷 vintage camera for Stacy!' : '🎵 vinyl record — new sound unlocked!') + ' (' + inv.records + ')', 2500); });
  pickups.add(makeRecordMesh(), 13, 7, 'record-13-7', (id) => { inv.records++; showObjective((id.startsWith('camera') ? '📷 vintage camera for Stacy!' : '🎵 vinyl record — new sound unlocked!') + ' (' + inv.records + ')', 2500); });

  // browsing the racks — the whole point of the swap
  interactions.add({
    pos: new THREE.Vector3(-8, 0, -6), radius: 2.4, label: 'Browse the racks',
    action: async () => {
      player.frozen = true;
      const finds = [
        [{ speaker: 'Christian', text: 'A vintage Wootton letterman jacket. In perfect condition. Who gives this away?' }],
        [{ speaker: 'Christian', text: 'This cardigan has seen things. Tre would love it — wait, he already has one.' }],
        [{ speaker: 'Stacy', text: 'Babe. BABE. Look at this film camera strap — it matches one of yours!' }],
      ];
      await dialogue.play(finds[Math.floor(Math.random() * finds.length)]);
      player.frozen = false;
    },
  });

  // baltimore identity: warehouse stencil sign + oriole-orange accents
  const bmoreC = document.createElement('canvas');
  bmoreC.width = 512; bmoreC.height = 96;
  const bx = bmoreC.getContext('2d');
  bx.fillStyle = '#1a1210';
  bx.fillRect(0, 0, 512, 96);
  bx.font = 'bold 56px Arial';
  bx.textAlign = 'center';
  bx.fillStyle = '#e86018';
  bx.fillText('BALTIMORE', 256, 66);
  const bmoreT = new THREE.CanvasTexture(bmoreC);
  bmoreT.colorSpace = THREE.SRGBColorSpace;
  const bmore = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.1), new THREE.MeshBasicMaterial({ map: bmoreT, transparent: true }));
  bmore.position.set(0, 4.6, -11.8);
  scene.add(bmore);

  // warehouse props: crates, barrels, seating nook
  function crate(x, z, ry = 0) {
    const cr = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), mat(0x7a5c38));
    cr.position.set(x, 0.55, z);
    cr.rotation.y = ry;
    fixtures.add(cr);
    const cr2 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), mat(0x8a6a42));
    cr2.position.set(x + 0.3, 1.55, z - 0.2);
    cr2.rotation.y = ry + 0.4;
    fixtures.add(cr2);
    bounds.push({ minX: x - 0.62, maxX: x + 0.76, minZ: z - 0.74, maxZ: z + 0.62 });
  }
  crate(-14.5, -8, 0.3);
  crate(14.8, -6.5, -0.2);
  crate(15.2, 8.5, 0.7);
  for (const [bx, bz] of [[-15, 2], [-14.6, 3.6]]) {
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.3, 12), mat(0x5a4a34));
    barrel.position.set(bx, 0.65, bz);
    fixtures.add(barrel);
    bounds.push({ minX: bx - 0.5, maxX: bx + 0.5, minZ: bz - 0.5, maxZ: bz + 0.5 });
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.03, 6, 16), mat(0x3a3a3a));
    band.rotation.x = Math.PI / 2;
    band.position.set(bx, 0.9, bz);
    fixtures.add(band);
  }
  // seating nook: couch + coffee table corner
  const nook = new THREE.Group();
  const nc = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.6, 1), mat(0x6a3a4a));
  nc.position.set(0, 0.5, 0);
  const nback = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.8, 0.3), mat(0x6a3a4a));
  nback.position.set(0, 1.0, -0.4);
  nook.add(nc, nback);
  nook.position.set(10.3, 0, -0.5);
  nook.rotation.y = 0;
  fixtures.add(nook);
  const ctable = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.45, 10), mat(0x4a3a2c));
  ctable.position.set(10.3, 0.22, 0.93);
  bounds.push({ minX: 9, maxX: 11.6, minZ: -1, maxZ: 0 }, { minX: 9.7, maxX: 10.9, minZ: 0.33, maxZ: 1.53 });
  fixtures.add(ctable);

  // record crate digging flavor interaction
  interactions.add({
    pos: new THREE.Vector3(10.5, 0, -8.5),
    radius: 2.4,
    label: 'Dig through records',
    action: async () => {
      player.frozen = true;
      await dialogue.play([
        { speaker: 'Christian', text: 'Milk crates of vinyl. Somebody’s whole 2009 is in here.' },
        { speaker: 'Maya', text: 'Careful with the pressing — that one’s a first edition!' },
      ]);
      player.frozen = false;
    },
  });

  interactions.add({
    pos: new THREE.Vector3(10.5, 0, -4),
    radius: 2.4,
    label: 'Browse the Curated Rack',
    action: async () => {
      player.frozen = true;
      await dialogue.play([
        { speaker: 'Christian', text: 'The Curated Rack. Vintage, high-end, everything labeled with the seller\'s name.' },
        { speaker: 'Olivia', text: 'That leather jacket has your name on it. Well — someone\'s name. That\'s the point.' },
      ]);
      player.frozen = false;
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-10.5, 0, -6.7),
    radius: 2.2,
    label: 'Grab a matcha',
    action: async () => {
      player.frozen = true;
      await dialogue.play([
        { speaker: 'Christian', text: 'Matcha pop-up at a clothing swap. Baltimore you\'re doing the most, and I respect it.' },
      ]);
      showObjective('🍵 matcha acquired. antioxidants +5.', 2500);
      player.frozen = false;
    },
  });

  interactions.add({
    pos: new THREE.Vector3(15.5, 0, 4.7), radius: 1.2, label: 'The DJ booth',
    action: async () => {
      await dialogue.play([
        { speaker: 'Stacy', text: 'The DJ is a local small-business collab — she does the vintage shop on weekends and decks at swaps. The vibe is the whole point. Nobody swaps in silence.' },
      ]);
    },
  });

  // central round clothing rack — fills the middle like a real swap meet
  const rack = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.05, 8, 24), mat(0x8a8f96));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 1.6;
  rack.add(ring);
  const rpole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 8), mat(0x8a8f96));
  rpole.position.y = 0.8;
  rack.add(rpole);
  const rackClothColors = [0xc04a5a, 0x4a6ac0, 0x50a060, 0xc0a040, 0x8a5ac0, 0x40a0a0, 0xd07030, 0x707070];
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2;
    const cl = makeGarment(rackClothColors[i % rackClothColors.length], ['shirt', 'dress', 'coat'][i % 3]);
    cl.position.set(Math.cos(ang) * 1.55, 1.56, Math.sin(ang) * 1.55);
    cl.rotation.y = -ang;
    rack.add(cl);
  }
  rack.position.set(2.5, 0, -2);
  fixtures.add(rack);
  bounds.push({ minX: 0.9, maxX: 4.1, minZ: -3.6, maxZ: -0.4 });

  batchFixtures(fixtures);
  const positions = floorGeo.attributes.position;
  const colors = new Float32Array(positions.count * 3);
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i), z = positions.getZ(i);
    let distance = 1;
    for (const b of bounds) {
      const dx = Math.max(b.minX - x, x - b.maxX, 0);
      const dz = Math.max(b.minZ - z, z - b.maxZ, 0);
      distance = Math.min(distance, dx * dx + dz * dz);
    }
    const shade = 0.55 + 0.45 * Math.min(1, Math.sqrt(distance));
    const pool = 0.24 * (1 + Math.cos(x * 1.43)) * (1 + Math.cos(z * 1.43));
    colors[i * 3] = shade * (0.92 + pool);
    colors[i * 3 + 1] = shade * (0.91 + pool * 0.68);
    colors[i * 3 + 2] = shade * (0.98 + pool * 0.25);
  }
  floorGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const stacyText = setTimeout(() => phoneText('Stacy ❤️', 'ten items max!! don&#39;t embarrass me at my own event'), 8000);
  const momText = setTimeout(() => phoneText('Mom', 'be nice to everyone. swapping is a gift economy'), 12500);
  const prompt = document.getElementById('interact-prompt');
  const hooks = { interactions, player, christian };
  let lastLabel;
  return {
    update(dt) {
      if (!this._posLoops) {
        this._posLoops = [];
        try {
          this._posLoops.push(positionalLoop({ type: 'noise', freq: 2400, x: -5, z: 7.8, maxDist: 5, gain: 0.06, rate: 1.5 }));
          this._posLoops.push(positionalLoop({ type: 'sawtooth', freq: 55, x: 14, z: 4.2, maxDist: 11, gain: 0.12 }));
        } catch {}
      }
      for (const pl of this._posLoops) pl.update(christian.group.position.x, christian.group.position.z);
      if (window.__sceneHooks !== hooks) {
        hooks.self = this;
        window.__sceneHooks = hooks;
      }
      player.update(dt);
      if (typeof chatter !== 'undefined') chatter.update(dt);
      pickups.update(dt, christian.group.position);
      guide.update(dt, christian.group.position);
      followCam.update(dt, christian.group.position);

      // NPCs browse: shuffle around racks — unless christian is performing,
      // then the party migrates to the booth and everyone dances
      for (let ni = 0; ni < npcs.length; ni++) {
        const n = npcs[ni];
        n.t += dt;
        if (state.djPerforming) {
          if (!n.danceSpot) {
            // fan out in an arc facing the dj booth at (13.4, 4.6)
            const aa = -0.6 + ni * 0.42;
            n.tx = 13.4 - Math.cos(aa) * (2.2 + (ni % 2) * 1.2);
            n.tz = 4.6 + Math.sin(aa) * (2.6 + (ni % 3));
            n.danceSpot = true;
          }
          const dx = n.tx - n.p.group.position.x;
          const dz = n.tz - n.p.group.position.z;
          const dd = Math.hypot(dx, dz);
          if (dd > 0.3) {
            n.p.group.position.x += dx / dd * dt * 1.6;
            n.p.group.position.z += dz / dd * dt * 1.6;
            n.p.group.rotation.y = Math.atan2(dx, dz);
            n.p.animateWalk(dt, 1.0);
          } else {
            // dancing in place facing the booth
            n.p.group.rotation.y = Math.atan2(13.4 - n.p.group.position.x, 4.6 - n.p.group.position.z);
            n.p.group.position.y = Math.abs(Math.sin(n.t * 4.4 + ni * 1.7)) * 0.12;
            n.p.animateWalk(dt, 1.3);
          }
          continue;
        }
        if (n.danceSpot) {
          n.p.group.position.y = 0;
          n.t = 5;
        }
        if (n.t > 4) {
          n.t = 0;
          n.tx = n.home[0] + (Math.random() - 0.5) * 3.2;
          n.tz = n.home[1] + 1.03;
          n.danceSpot = false;
        }
        if (n.tx !== undefined) {
          const dx = n.tx - n.p.group.position.x;
          const dz = n.tz - n.p.group.position.z;
          const d = Math.hypot(dx, dz);
          if (d > 0.2) {
            n.p.group.position.x += dx / d * dt * 0.8;
            n.p.group.position.z += dz / d * dt * 0.8;
            n.p.group.rotation.y = Math.atan2(dx, dz);
            n.p.animateWalk(dt, 0.5);
          } else {
            n.p.group.rotation.y = Math.PI;
            n.p.animateIdle(n.t);
          }
        }
      }
      // dj grooving
      dj.animateWalk(dt, 0.4);
      stacy.animateIdle(performance.now() / 1000);

      let best = null, bestD = Infinity;
      for (const it of interactions.items) {
        if (it.hidden || (it.once && it.done)) continue;
        const d = christian.group.position.distanceToSquared(it.pos);
        if (d < it.radius * it.radius && d < bestD) { best = it; bestD = d; }
      }
      if (best && !player.frozen && !dialogue.active) {
        if (lastLabel !== best.label) {
          lastLabel = best.label;
          prompt.textContent = actionKey + ' — ' + best.label;
        }
        prompt.classList.remove('hidden');
        if (input.consumeInteract()) {
          if (best.once) best.done = true;
          prompt.classList.add('hidden');
          best.action();
        }
      } else {
        if (!player.frozen && !dialogue.active) input.consumeInteract();
        prompt.classList.add('hidden');
      }
    },
    dispose() {
      disposed = true;
      guide.clear();
      guide.edgeEl?.remove();
      window.removeEventListener('keydown', onEscape, true);
      clearTimeout(stacyText);
      clearTimeout(momText);
      cancelActivity?.();
      styles.remove();
      document.getElementById('choice-box').classList.remove('swap-yoga');
      for (const loop of this._posLoops || []) loop.stop();
      prompt.classList.add('hidden');
      document.getElementById('objective-banner').classList.add('hidden');
    },
  };
}
