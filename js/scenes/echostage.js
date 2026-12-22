import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { surface } from '../engine/finish.js';
import { makePerson, playerIdentity } from '../engine/character.js';
import { FollowCam, PlayerController, Interactions, showObjective, setObjective, Pickups, phoneText } from '../engine/core.js';
import { inventory, makeCameraMesh, makeRecordMesh } from '../engine/collectibles.js';
import { sfxChime, positionalLoop } from '../engine/sfx.js';
import { makeChatter } from '../engine/collectibles.js';

// Both clubs use the same crowd models and fixed colored fittings. Bake solid
// parts once in local space. Keep portraits, shadow cards and signage intact.
export function batchClubMeshes(root, crowd = false) {
  root.updateWorldMatrix(true, true);
  const inverse = root.matrixWorld.clone().invert();
  const solids = [], luminous = [], sources = [];
  root.traverse((mesh) => {
    if (!mesh.isMesh || mesh.isInstancedMesh || !mesh.geometry.index) return;
    const m = mesh.material;
    if (m.transparent || (m.map && !crowd)) return;
    if (!crowd && !m.isMeshLambertMaterial && !m.isMeshBasicMaterial) return;
    // Distant party guests can use fewer segments on their curved parts.
    const src = mesh.geometry;
    let geometry;
    if (crowd && window.__lowPower && src.type === 'SphereGeometry') {
      geometry = new THREE.SphereGeometry(src.parameters.radius, 9, 6);
    } else if (crowd && window.__lowPower && src.type === 'CapsuleGeometry') {
      geometry = new THREE.CapsuleGeometry(src.parameters.radius, src.parameters.length, 2, 7);
    } else {
      geometry = src.clone();
    }
    geometry.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse, mesh.matrixWorld));
    const count = geometry.attributes.position.count;
    // Mobile rigs already carry baked clothing and hair colors.
    if (!geometry.attributes.color) {
      const colors = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) m.color.toArray(colors, i * 3);
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    }
    (m.isMeshBasicMaterial ? luminous : solids).push(geometry);
    sources.push(mesh);
  });
  for (const mesh of sources) {
    let node = mesh;
    while (node !== root && !node.children.length) {
      const parent = node.parent;
      node.removeFromParent();
      node = parent;
    }
  }
  if (solids.length) root.add(new THREE.Mesh(mergeGeometries(solids), new THREE.MeshLambertMaterial({ vertexColors: true })));
  if (luminous.length) root.add(new THREE.Mesh(mergeGeometries(luminous), new THREE.MeshBasicMaterial({ vertexColors: true })));
}

// Anonymous dancers move as a unit. Keep the named cast fully rigged.
export function clubDancer(look, pose) {
  const person = makePerson({ ...look, party: true });
  person.armL.rotation.x = pose === 0 ? -2.65 : -0.45;
  person.armR.rotation.x = pose === 1 ? -0.65 : -2.85;
  person.armL.rotation.z = 0.32;
  person.armR.rotation.z = -0.4;
  batchClubMeshes(person.group, true);
  return person.group;
}

// Keep foreground dancers out of the sightline between the camera and player.
export function clearClubView(crowd, camera, player) {
  const dx = camera.x - player.x, dz = camera.z - player.z;
  const lengthSq = dx * dx + dz * dz;
  for (const { group } of crowd) {
    const x = group.position.x - player.x, z = group.position.z - player.z;
    const along = (x * dx + z * dz) / Math.max(0.01, lengthSq);
    const gap = group.visible ? 0.56 : 0.68;
    group.visible = along < -0.04 || along > 1.05 || (x - dx * along) ** 2 + (z - dz * along) ** 2 > gap * gap;
  }
}

// Reserve space for Map on narrow screens. Keep the stick available for
// walking away, but hide the free-roam prompts while the minigame is live.
export function clubControls() {
  const style = document.createElement('style');
  style.className = 'scene-dom-extra';
  style.media = 'not all';
  style.textContent = `
    #action-button, #jump-button, #joystick-ghost, #controls-hint { display:none !important; }
    @media (max-width:640px) {
      .club-panel { bottom:max(60px,calc(52px + env(safe-area-inset-bottom))) !important; }
    }
  `;
  document.head.appendChild(style);
  return style;
}

// ECHOSTAGE DC — the warehouse cathedral of dance music on Queens Chapel Rd.
// You are working the bar tonight: customers step up with orders, pour the
// right drink before their patience runs out. Streaks earn tips.
export async function echostageScene(game) {
  const { scene, camera, input, dialogue, faces } = game;

  scene.background = new THREE.Color(0x060509);
  scene.fog = new THREE.Fog(0x0a0812, 14, 42);
  scene.add(new THREE.AmbientLight(0x5a5478, 3.6));
  const fixtures = new THREE.Group();
  scene.add(fixtures);
  const barLight = new THREE.PointLight(0xffc888, 65, 16);
  barLight.position.set(14, 4, 0);
  scene.add(barLight);
  if (!window.__lowPower) {
    const keyL = new THREE.DirectionalLight(0x8090c0, 0.85);
    keyL.position.set(-6, 10, 4);
    scene.add(keyL);
  }

  const mat = (c) => new THREE.MeshLambertMaterial({ color: c });
  const glow = (c) => new THREE.MeshBasicMaterial({ color: c });

  // ---- warehouse shell: 36 x 24, tall dark walls, concrete floor ----
  const floor = new THREE.Mesh(new THREE.BoxGeometry(36, 0.2, 24), new THREE.MeshStandardMaterial({
    color: 0x9892aa, map: surface('asphalt_02', 7.5, 5), roughness: 0.36, metalness: 0.16,
  }));
  floor.position.y = -0.1;
  floor.receiveShadow = true;
  scene.add(floor);
  const brick = new THREE.MeshStandardMaterial({ color: 0x6e6594, map: surface('red_brick', 11, 3) });
  for (const [w, h, d, x, z] of [
    [36, 9, 0.4, 0, -12], [36, 9, 0.4, 0, 12], [0.4, 9, 24, -18, 0], [0.4, 9, 24, 18, 0],
  ]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), brick);
    wall.position.set(x, h / 2, z);
    scene.add(wall);
  }
  const bounds = [
    { minX: -18, maxX: 18, minZ: -12.4, maxZ: -11.9 }, { minX: -18, maxX: 18, minZ: 11.9, maxZ: 12.4 },
    { minX: -18.4, maxX: -17.9, minZ: -12.4, maxZ: 12.4 }, { minX: 17.9, maxX: 18.4, minZ: -12.4, maxZ: 12.4 },
  ];
  function fitting(w, h, d, x, y, z, material) {
    const part = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    part.position.set(x, y, z);
    fixtures.add(part);
    return part;
  }
  // Light spill baked into the floor keeps the bars legible without bloom.
  const spill = document.createElement('canvas');
  spill.width = 512; spill.height = 256;
  const paint = spill.getContext('2d');
  for (const [x, y, w, h, color] of [
    [50, 128, 52, 122, '#8836d5'], [440, 128, 60, 130, '#f08b36'],
    [195, 47, 74, 90, '#cf2175'], [313, 47, 78, 90, '#29b9ef'],
  ]) {
    paint.save();
    paint.translate(x, y);
    paint.scale(w, h);
    const fade = paint.createRadialGradient(0, 0, 0, 0, 0, 1);
    fade.addColorStop(0, color);
    fade.addColorStop(1, 'transparent');
    paint.fillStyle = fade;
    paint.fillRect(-1, -1, 2, 2);
    paint.restore();
  }
  const spillMap = new THREE.CanvasTexture(spill);
  spillMap.colorSpace = THREE.SRGBColorSpace;
  const reflections = new THREE.Mesh(new THREE.PlaneGeometry(36, 24), new THREE.MeshBasicMaterial({
    map: spillMap, transparent: true, depthWrite: false, opacity: 0.27, blending: THREE.AdditiveBlending,
  }));
  reflections.rotation.x = -Math.PI / 2;
  reflections.position.y = 0.005;
  scene.add(reflections);

  const steel = mat(0x434456);
  const violet = glow(0xb168ff), ice = glow(0x57eaff), amber = glow(0xffb761);
  fitting(36, 0.15, 24, 0, 9, 0, mat(0x121320));
  // ceiling trusses with moving-head fixtures
  for (let tx = -14; tx <= 14; tx += 7) {
    const truss = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 24), mat(0x2a2a30));
    truss.position.set(tx, 8.2, 0);
    fixtures.add(truss);
  }
  const beamMats = [];
  const beams = [];
  for (const [bx, hue] of [[-10, 0xff2a8a], [-4, 0x40e8ff], [4, 0xa040ff], [10, 0x40ff88]]) {
    const bm = new THREE.MeshBasicMaterial({ color: hue, transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.6, 8, 12, 1, true), bm);
    cone.geometry.translate(0, -4, 0);
    cone.position.set(bx, 7.85, -6);
    fitting(0.34, 0.045, 0.34, bx, 7.84, -6, glow(hue));
    scene.add(cone);
    beamMats.push(bm); beams.push(cone);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), mat(0x1a1a20));
    head.position.set(bx, 8.0, -6);
    fixtures.add(head);
  }

  // ---- the stage: raised platform, massive LED wall, performer silhouette ----
  const stage = new THREE.Mesh(new THREE.BoxGeometry(16, 1.0, 5), mat(0x101018));
  stage.position.set(0, 0.5, -9.5);
  scene.add(stage);
  bounds.push({ minX: -8, maxX: 8, minZ: -12, maxZ: -7 });
  // Touring DJ console, subwoofer wall, and stacked jog wheels.
  fitting(5.4, 0.93, 1.05, 0, 1.47, -8.8, mat(0x202331));
  fitting(5.5, 0.06, 1.09, 0, 1.96, -8.8, steel);
  for (let i = -8; i <= 8; i++) {
    fitting(0.19, 0.62 - Math.abs(i) * 0.05, 0.025, i * 0.29, 1.52, -8.26, i % 2 ? ice : violet);
  }
  for (const x of [-1.4, -0.65, 0.65, 1.4]) {
    const platter = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.04, 18), steel);
    platter.position.set(x, 2.01, -8.8);
    fixtures.add(platter);
    fitting(0.28, 0.035, 0.12, x, 2.01, -8.45, ice);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = side * (4 + i * 1.32);
      fitting(1.26, 1.3, 0.82, x, 1.65, -7.7, mat(0x131520));
      for (const y of [1.34, 1.96]) {
        const driver = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.21, 0.06, 18), steel);
        driver.rotation.x = Math.PI / 2;
        driver.position.set(x, y, -7.28);
        fixtures.add(driver);
      }
    }
    for (let i = 0; i < 5; i++) {
      const x = side * (9.4 + i * 0.58);
      fitting(0.15, 5 - i * 0.6, 0.1, x, 4.7, -11.5, i % 2 ? violet : ice);
    }
    fitting(7.95, 0.06, 0.06, side * 4, 0.85, -6.98, side > 0 ? ice : violet);
    fitting(0.09, 0.07, 9, side * 12.18, 4.38, 0, side > 0 ? amber : violet);
  }
  // LED wall — animated waveform canvas
  const ledC = document.createElement('canvas');
  ledC.width = 256; ledC.height = 128;
  const ledX = ledC.getContext('2d');
  const spectrum = ledX.createLinearGradient(0, 0, 256, 0);
  spectrum.addColorStop(0, '#fa2881');
  spectrum.addColorStop(0.45, '#8846fa');
  spectrum.addColorStop(0.65, '#5bbaff');
  spectrum.addColorStop(1, '#11f9ed');
  const artists = ['SUBTRONICS', 'TIËSTO', 'EXCISION', 'ZEDD', 'ILLENIUM'];
  const ledT = new THREE.CanvasTexture(ledC);
  ledT.generateMipmaps = false;
  ledT.minFilter = THREE.LinearFilter;
  ledT.colorSpace = THREE.SRGBColorSpace;
  const led = new THREE.Mesh(new THREE.PlaneGeometry(18, 5.5), new THREE.MeshBasicMaterial({ map: ledT }));
  led.position.set(0, 4.6, -11.7);
  scene.add(led);
  // Long overhead video ribbons converge at the proscenium.
  for(const side of [-1,1]) {
    for(let i=0;i<5;i++) {
      const strip = led.clone();
      strip.scale.set(.87,.057,1);
      strip.position.set(side*(2.2+i*2.14),7.66,.7);
      strip.rotation.set(-Math.PI/2,side*Math.PI/2,0,'YXZ');
      fixtures.add(strip);
    }
    // Flown line arrays splay progressively toward the front row.
    for(let i=0;i<8;i++) {
      const x=side*8.43,y=7.53-i*.4,z=-8.71-.009*i*i;
      const tilt=-i*.075;
      fitting(1.27,.375,.71,x,y,z,steel).rotation.x=tilt;
      fitting(1.18,.31,.033,x,y-.367*Math.sin(tilt),z+.367*Math.cos(tilt),mat(0x080815)).rotation.x=tilt;
      fitting(.048,.034,.027,x+.48,y-.405*Math.sin(tilt),z+.405*Math.cos(tilt),ice);
    }
  }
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
    fixtures.add(truss);
  }
  for (let tz = -10; tz <= 10; tz += 5) {
    const cross = new THREE.Mesh(new THREE.BoxGeometry(30, 0.14, 0.14), mat(0x232330));
    cross.position.set(0, 8.45, tz);
    fixtures.add(cross);
    fitting(30, 0.09, 0.09, 0, 7.97, tz, steel);
    for (let j = 0; j < 36; j++) {
      fitting(0.97, 0.06, 0.06, -14.58 + j * 0.833, 8.2, tz, steel).rotation.z = j % 2 ? 0.52 : -0.52;
    }
  }
  // d&b speaker stacks flanking the stage — the famous V-series
  for (const sx of [-8.8, 8.8]) {
    fitting(1.15, 1, 1, sx, 0.5, -9.5, steel);
    bounds.push({ minX: sx - 0.6, maxX: sx + 0.6, minZ: -10, maxZ: -9, tall: true });
    for (let sp = 0; sp < 3; sp++) {
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.8, 0.9), mat(0x0c0c10));
      cab.position.set(sx, 1.4 + sp * 0.85, -9.5);
      fixtures.add(cab);
      const grille = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.6), new THREE.MeshBasicMaterial({ color: 0x1a1a22 }));
      grille.position.set(sx, 1.4 + sp * 0.85, -9.02);
      fixtures.add(grille);
    }
  }
  // three mezzanines around the sides with railings + vip silhouettes
  for (const [mx, mz, mw, mr] of [[-13.5, 0, 9, 0], [13.5, 0, 9, 0], [0, 8.5, 12, 1]]) {
    const mezz = new THREE.Mesh(new THREE.BoxGeometry(mr ? mw : 2.6, 0.25, mr ? 2.6 : mw), mat(0x16161e));
    mezz.position.set(mx, 4.4, mz);
    fixtures.add(mezz);
    // railing posts + top rail
    const railLen = mr ? mw : mw;
    for (let rp = -railLen / 2 + 0.3; rp < railLen / 2; rp += 0.9) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.9, 5), mat(0x3a3a48));
      if (mr) post.position.set(mx + rp, 4.9, mz - 1.2);
      else post.position.set(mx + (mx < 0 ? 1.2 : -1.2), 4.9, mz + rp);
      fixtures.add(post);
    }
    const topRail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, railLen, 6), mat(0x4a4a5a));
    topRail.rotation.z = mr ? Math.PI / 2 : 0;
    if (!mr) topRail.rotation.x = Math.PI / 2;
    if (mr) { topRail.position.set(mx, 5.35, mz - 1.2); topRail.rotation.x = 0; topRail.rotation.z = Math.PI / 2; }
    else topRail.position.set(mx + (mx < 0 ? 1.2 : -1.2), 5.35, mz);
    fixtures.add(topRail);
  }
  // the second 60-foot bar along the left side — the real venue runs bars down BOTH sides
  const bar2 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 14), mat(0x1c1c28));
  bar2.position.set(-15.5, 0.55, 0);
  fixtures.add(bar2);
  const bar2top = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 14.2), mat(0x2e2e3e));
  bar2top.position.set(-15.5, 1.14, 0);
  fixtures.add(bar2top);
  // back-bar glow strip
  const bbGlow = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.6, 14), new THREE.MeshBasicMaterial({ color: 0x3a1a4a }));
  bbGlow.position.set(-16.9, 1.6, 0);
  fixtures.add(bbGlow);
  bounds.push({ minX: -18, maxX: -14.8, minZ: -7.2, maxZ: 7.2 });
  // bottle shelf behind left bar
  for (let bv = 0; bv < 3; bv++) {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 12), mat(0x24243a));
    shelf.position.set(-16.8, 1.2 + bv * 0.55, 0);
    fixtures.add(shelf);
    fitting(0.04, 0.04, 12, -16.62, 1.2 + bv * 0.55, 0, violet);
    for (let bi = 0; bi < 10; bi++) {
      const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.28, 6), mat([0x40c060, 0xc04040, 0x4080c0, 0xc0c040][bi % 4]));
      bottle.position.set(-16.8, 1.35 + bv * 0.55, -5.5 + bi * 1.2);
      fixtures.add(bottle);
      fitting(0.05, 0.1, 0.05, -16.8, 1.54 + bv * 0.55, bottle.position.z, violet);
    }
  }
  // cryo jets flanking the stage — white smoke columns that burst on a timer
  const cryos = [];
  const mist = document.createElement('canvas');
  mist.width = mist.height = 128;
  const vapor = mist.getContext('2d');
  const cloud = vapor.createRadialGradient(64,64,0,64,64,64);
  cloud.addColorStop(0,'#f8fbff');
  cloud.addColorStop(.47,'#d9e9fa78');
  cloud.addColorStop(1,'#cfe2ff00');
  vapor.fillStyle=cloud;
  vapor.fillRect(0,0,128,128);
  const mistMap = new THREE.CanvasTexture(mist);
  const plume = new THREE.BufferGeometry();
  const droplets = new Float32Array(54*3);
  for (let i=0;i<54;i++) {
    const height = i/54;
    droplets.set([height*Math.sin(i*2.4)*.53,height,height*Math.cos(i*1.73)*.39],i*3);
  }
  plume.setAttribute('position',new THREE.BufferAttribute(droplets,3));
  for (const cx of [-6.5,-3.3,3.3,6.5]) {
    const cryo = new THREE.Points(plume,new THREE.PointsMaterial({
      map:mistMap,size:1.52,transparent:true,depthWrite:false,opacity:0,
    }));
    cryo.position.set(cx, 1, -7.6);
    scene.add(cryo);
    cryos.push({ mesh: cryo, phase: 2 - Math.abs(cx)*.052 });
  }
  window.__cryoJets = cryos;

  // ---- THE laser show — Echostage's signature. two emitter bars at the stage
  // top corners fan scanning beams across the crowd; green is the classic color
  const lasers = [];
  const laserColors = [0x20ff40, 0x20ff40, 0x30c8ff, 0xff3040, 0x20ff40, 0xb040ff];
  for (let li = 0; li < 6; li++) {
    const lm = new THREE.MeshBasicMaterial({ color: laserColors[li], transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.032, 17, 4, 1, true), lm);
    const pivot = new THREE.Group();
    pivot.position.set(li % 2 ? -5.5 : 5.5, 7.2, -9.5);
    beam.geometry.translate(0, -8.5, 0);
    beam.rotation.x = -1.29;
    pivot.add(beam);
    scene.add(pivot);
    lasers.push({ pivot, mat: lm, off: li * 1.1, speed: 0.5 + li * 0.13 });
  }
  // emitter housings at the beam sources
  for (const ex of [-5.5, 5.5]) {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.3, 0.4), mat(0x101014));
    housing.position.set(ex, 7.3, -9.5);
    fixtures.add(housing);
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
  const confettiMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.07, 0.1),
    new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 44);
  confettiMesh.frustumCulled = false;
  confettiMesh.visible = false;
  scene.add(confettiMesh);
  const flake = new THREE.Object3D();
  const confCols = [0xff4080, 0x40c0ff, 0xffe040, 0x40ff80, 0xff8040, 0xc040ff];
  for (const ccx of [-5.5, 5.5]) {
    const pieces = [];
    for (let cp = 0; cp < 22; cp++) {
      const index = confetti.length * 22 + cp;
      confettiMesh.setColorAt(index, new THREE.Color(confCols[cp % 6]));
      pieces.push({ index, seed: Math.random() * 10, drift: (Math.random() - 0.5) * 1.6 });
    }
    confetti.push({ x: ccx, pieces });
  }
  window.__confettiCannons = confetti;

  // entrance door + bouncer — the warehouse door on queens chapel rd
  const door = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.0, 0.15), mat(0x14181e));
  door.position.set(-8, 1.5, 11.75);
  fixtures.add(door);
  const doorGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.3), new THREE.MeshBasicMaterial({ color: 0x30c8ff }));
  doorGlow.position.set(-8, 3.2, 11.68);
  doorGlow.rotation.y = Math.PI;
  fixtures.add(doorGlow);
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
  const dancers = palette.map((top, i) => clubDancer({
      top, bottom: 0x1a1a22,
      hair: [0x2a1a12, 0x1a1a1a, 0x6a5a4a, 0x4a3a20][i % 4],
      skin: [0xd0a080, 0xc89878, 0x8a5a3a, 0xe0b090][i % 4],
      hairStyle: i % 4 === 2 ? 'long' : 'short',
    }, i % 3));
  const crowdSize = window.__lowPower ? 38 : 78;
  for (let i = 0; i < crowdSize; i++) {
    const group = dancers[i % dancers.length].clone();
    const row = Math.floor(i/13);
    const cx = (i%13-6)*1.58 + (Math.random()-.5)*.74;
    const cz = -5.05 + row*1.12 + (Math.random()-.5)*.57;
    group.position.set(cx, 0, cz);
    group.rotation.y = Math.PI + (Math.random() - 0.5) * 0.8;
    if (i % dancers.length % 3 === 0) {
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.22, 5), i % 2 ? violet : ice);
      stick.position.set(0.43, 2.05, 0.14);
      group.add(stick);
    }
    scene.add(group);
    crowd.push({ group, off: Math.random() * 6.28 });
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
  bounds.push({ minX: 17, maxX: 18, minZ: -7, maxZ: 7, tall: true });
  fitting(0.08, 0.08, 14.1, 13.62, 1.02, 0, amber);
  fitting(0.08, 0.08, 14.1, -14.9, 1.02, 0, violet);
  for (let z = -6.75; z <= 6.75; z += 0.25) {
    fitting(0.05, 0.89, 0.10, 13.68, 0.5, z, mat(0x643f32));
  }
  // back bar shelving with glowing bottles
  const backBar = new THREE.Mesh(new THREE.BoxGeometry(0.5, 4.2, 14), mat(0x14100c));
  backBar.position.set(17.5, 2.4, 0);
  scene.add(backBar);
  const bottleColors = [0xffa040, 0x40ff88, 0xff4a6a, 0x40c8ff, 0xf0e060, 0xa060ff];
  for (let shelf = 0; shelf < 3; shelf++) {
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.06, 13), mat(0x2a2018));
    board.position.set(17.2, 1.5 + shelf * 1.2, 0);
    fixtures.add(board);
    fitting(0.04, 0.05, 13, 16.99, board.position.y, 0, amber);
    for (let b = 0; b < 16; b++) {
      const glass = glow(bottleColors[(b + shelf) % bottleColors.length]);
      const z = -6 + b * 0.8;
      const y = board.position.y + 0.03;
      const bt = new THREE.Mesh(new THREE.CylinderGeometry(0.069, 0.085, 0.32, 8), glass);
      bt.position.set(17.12, y + 0.16, z);
      fixtures.add(bt);
      fitting(0.065, 0.13, 0.065, 17.12, y + 0.38, z, glass);
      fitting(0.02, 0.11, 0.1, 17.04, y + 0.16, z, mat(0xfaf4e1));
    }
  }
  // taps on the counter
  for (const tz of [-2, 0, 2]) {
    const tap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 8), mat(0xb0b0b8));
    tap.position.set(barX, 1.4, tz);
    fixtures.add(tap);
    const handle = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), glow(0xffd770));
    handle.position.set(barX, 1.68, tz);
    fixtures.add(handle);
  }
  // bar signage
  function neonSign(text, color, w, x, y, z, ry = 0) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 128;
    const x2 = c.getContext('2d');
    x2.font = 'bold 72px Arial'; x2.textAlign = 'center';
    x2.shadowColor = color; x2.shadowBlur = 24;
    x2.fillStyle = '#ffffff';
    x2.fillText(text, 256, 90, 472);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshBasicMaterial({ map: t, transparent: true }));
    m.position.set(x, y, z);
    m.rotation.y = ry;
    scene.add(m);
  }
  neonSign('BAR  /  SHIFT', '#ff9e40', 5.5, 12.1, 3.3, 0, -Math.PI / 2);
  neonSign('BAR  /  SHIFT', '#ff9e40', 4, 14, 2.9, 6.8, -0.65);
  neonSign('ECHOSTAGE', '#40e8ff', 7, -17.6, 6.4, 0, Math.PI / 2);
  neonSign('queens chapel rd — dc', '#ff2a8a', 5, 0, 6.2, 11.6, Math.PI);
  if (!window.__lowPower) {
    const washA = new THREE.PointLight(0xff2a8a, 30, 20);
    washA.position.set(-6, 5, 0);
    scene.add(washA);
    const washB = new THREE.PointLight(0x40e8ff, 30, 20);
    washB.position.set(6, 5, 2);
    scene.add(washB);
  }

  // ---- player: the bartender, behind the counter ----
  const christian = makePerson({ photo: faces.christian, top: 0x181818, bottom: 0x22222a, hair: 0x2a1a12, skin: 0xd0a080, ...playerIdentity(faces) });
  christian.group.position.set(4, 0, 6);
  christian.group.rotation.y = Math.PI;
  scene.add(christian.group);
  const player = new PlayerController(christian, input, bounds);
  const followCam = new FollowCam(camera);
  followCam.setRoom(-17.5, 17.5, -11.5, 11.5, 3.95);
  window.__playerFacing = Math.PI;
  followCam.snap(christian.group.position, christian.group.rotation.y);

  // ---- the bartending minigame ----
  const DRINKS = [
    { name: 'Beer', color: '#ffd763' },
    { name: 'Martini', color: '#61f4bc' },
    { name: 'Whiskey', color: '#ff9d61' },
    { name: 'Cocktail', color: '#ff7bb5' },
  ];
  const objective = 'Start a shift at the amber BAR / SHIFT sign on the right.';
  const state = { active: false, score: 0, streak: 0, served: 0, timeLeft: 0 };
  const customers = [];
  let target = null, arriving = null, lastSecond = -1, spawnT = 0, disposed = false, mapTimer;
  const map = document.getElementById('map-overlay');
  const paused = () => document.hidden || (map && map.style.display !== 'none');

  const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.075, 0.16, 10),
    new THREE.MeshStandardMaterial({ color: 0xa8c8e0, transparent: true, opacity: 0.45, roughness: 0.1 }));
  jar.position.set(13.8, 1.23, -1.5);
  scene.add(jar);
  fitting(0.09, 0.04, 0.05, 13.8, 1.18, -1.5, mat(0x4a7a4a));

  // Reuse a guest and a billboard at each slot, including on retries.
  const tickets = DRINKS.map(({ name, color }, i) => {
    const canvas = document.createElement('canvas');
    canvas.width = 256; canvas.height = 96;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(0, 0, 256, 74, 22);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(110, 72); ctx.lineTo(128, 94); ctx.lineTo(146, 72);
    ctx.fill();
    ctx.font = 'bold 40px Arial';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#15111f';
    ctx.fillText((i + 1) + '  ' + name, 128, 51);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return new THREE.SpriteMaterial({ map: texture, depthWrite: false });
  });
  for (let i = 0; i < 5; i++) {
    const group = clubDancer({
      top: palette[i], bottom: 0x22222a, hair: 0x2a1a12,
      skin: [0xd0a080, 0x8a5a3a, 0xe0b090][i % 3],
    }, 1);
    group.position.set(10.2, 0, (i - 2) * 1.5);
    group.rotation.y = Math.PI / 2;
    const ticket = new THREE.Sprite(tickets[i % 4]);
    ticket.position.y = 2.27;
    ticket.scale.set(1.25, 0.47, 1);
    group.add(ticket);
    group.visible = false;
    scene.add(group);
    customers.push({ group, ticket, phase: 'free', patience: 1, drink: 0 });
  }

  const overlay = document.createElement('div');
  const controlStyle = clubControls();
  overlay.className = 'scene-dom-extra club-panel';
  overlay.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:max(12px,env(safe-area-inset-bottom));width:min(94vw,440px);padding:10px;z-index:42;display:none;font:600 14px Arial,sans-serif;color:white;background:rgba(13,10,26,.94);border:1px solid #716485;border-radius:20px;font-variant-numeric:tabular-nums';
  overlay.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
      <div><div data-order style="font-size:17px"></div><div data-stats style="margin-top:4px;color:#ded7f2;font-size:13px"></div></div>
      <button data-exit style="background:#332c47;border:1px solid #716485;border-radius:12px;color:white;min-height:44px;padding:0 12px;touch-action:manipulation;cursor:pointer">End shift</button>
    </div>
    <div style="background:#373043;border-radius:3px;margin:9px 0"><div data-timer style="height:5px;border-radius:3px;transform-origin:left"></div></div>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:5px">
      ${DRINKS.map((d, i) => `<button data-drink="${i}" style="font:bold 13px Arial;min-width:0;min-height:52px;color:${d.color};border:1px solid currentColor;border-radius:12px;cursor:pointer;touch-action:manipulation"><span style="display:block;font-size:17px">${i + 1}</span>${d.name}</button>`).join('')}
    </div>`;
  document.body.appendChild(overlay);
  const stats = overlay.querySelector('[data-stats]');
  const order = overlay.querySelector('[data-order]');
  const timer = overlay.querySelector('[data-timer]');
  const buttons = overlay.querySelectorAll('[data-drink]');
  const timeScales = Array.from({ length: 101 }, (_, i) => 'scaleX(' + i / 100 + ')');
  let lastScale = -1;

  function updateStats() {
    lastSecond = Math.ceil(state.timeLeft);
    stats.textContent = lastSecond + 's  ·  $' + state.score + '  ·  ' + state.served + ' served';
  }
  function selectOrder() {
    target = null;
    for (const c of customers) {
      if (c.phase === 'waiting' && (!target || c.patience < target.patience)) target = c;
    }
    const drink = target && DRINKS[target.drink];
    order.textContent = drink ? 'Pour ' + drink.name : 'Next guest…';
    timer.style.background = order.style.color = drink ? drink.color : '#ddd7ec';
    timer.style.transform = timeScales[0];
    lastScale = -1;
    buttons.forEach((button, i) => {
      const active = target && target.drink === i;
      button.style.background = active ? DRINKS[i].color : '#211c31';
      button.style.color = active ? '#181220' : DRINKS[i].color;
    });
  }
  function serve(i) {
    if (!state.active || !target || paused()) return;
    if (i === target.drink) {
      state.streak++;
      const tip = 10 + Math.min(state.streak * 2, 20) + Math.round(target.patience * 10);
      state.score += tip;
      state.served++;
      showObjective('+$' + tip + (state.streak > 2 ? ' · Streak ×' + state.streak : ''), 1200);
      updateStats();
    } else {
      state.streak = 0;
      showObjective('Wrong drink · They ordered ' + DRINKS[target.drink].name, 1200);
    }
    target.phase = 'leaving';
    target.ticket.visible = false;
    selectOrder();
  }
  buttons.forEach((button, i) => button.addEventListener('click', () => serve(i)));
  overlay.querySelector('[data-exit]').addEventListener('click', () => finishShift(false));
  function shiftKey(e) {
    if (state.active && !e.repeat && /^[1-4]$/.test(e.key)) serve(Number(e.key) - 1);
  }
  window.addEventListener('keydown', shiftKey);
  // The action control handles touchstart itself. Keep this tap out of the
  // document's tap-to-advance handler when it starts the Manager dialogue.
  const actionButton = document.getElementById('action-button');
  function singleTap(event) {
    event.stopPropagation();
  }
  actionButton?.addEventListener('touchstart', singleTap, { passive: true });

  function updateShift(dt, t) {
    if (input.consumeEscape() || Math.abs(christian.group.position.z) > 4.5) {
      finishShift(false);
      return;
    }
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      finishShift(true);
      return;
    }
    if (lastSecond !== Math.ceil(state.timeLeft)) updateStats();
    spawnT -= dt;
    if (spawnT <= 0) {
      const first = Math.floor(Math.random() * customers.length);
      for (let i = 0; i < customers.length; i++) {
        const c = customers[(first + i) % customers.length];
        if (c.phase !== 'free') continue;
        c.phase = 'arriving';
        arriving = c;
        c.drink = Math.floor(Math.random() * DRINKS.length);
        c.ticket.material = tickets[c.drink];
        c.group.position.x = 10.2;
        c.group.rotation.y = Math.PI / 2;
        c.group.visible = true;
        c.ticket.visible = false;
        c.patience = 1;
        spawnT = 3.2 - Math.min(state.score / 400, 1.4);
        break;
      }
    }
    for (const c of customers) {
      if (c.phase === 'free') continue;
      const pos = c.group.position;
      if (c.phase === 'arriving') {
        pos.x = Math.min(13.05, pos.x + dt * 2.8);
        pos.y = Math.abs(Math.sin(t * 9)) * 0.045;
        if (pos.x >= 13.05) {
          arriving = null;
          c.phase = 'waiting';
          pos.y = 0;
          selectOrder();
        }
      } else if (c.phase === 'waiting') {
        c.patience -= dt / 14;
        if (c.patience <= 0) {
          c.phase = 'leaving';
          c.ticket.visible = false;
          state.streak = 0;
          showObjective('Guest left · Too slow', 1200);
          selectOrder();
        }
      } else {
        c.group.rotation.y = -Math.PI / 2;
        pos.x -= dt * 2.8;
        pos.y = Math.abs(Math.sin(t * 9)) * 0.045;
        if (pos.x <= 10.2) {
          c.phase = 'free';
          c.group.visible = false;
        }
      }
    }
    if (target) {
      const scale = Math.ceil(target.patience * 100);
      if (lastScale !== scale) timer.style.transform = timeScales[scale];
      lastScale = scale;
    }
  }

  async function finishShift(timedOut) {
    if (!state.active) return;
    state.active = false;
    overlay.style.display = 'none';
    controlStyle.media = 'not all';
    for (const c of customers) {
      c.group.visible = false;
      c.phase = 'free';
    }
    target = null;
    arriving = null;
    input.clear();
    player.vel.set(0, 0, 0);
    player.vy = 0;
    player.grounded = true;
    christian.group.position.set(12.6, 0, 0);
    christian.group.rotation.y = window.__playerFacing = Math.PI / 2;
    followCam.snap(christian.group.position, christian.group.rotation.y);
    window.__camYaw = followCam.yaw;
    if (state.served >= 5) {
      try { localStorage.setItem('cp-done-echostage', '1'); } catch {}
    }
    setObjective(state.served >= 5 ? 'Shift complete · Explore the club or play again at the bar.' : objective);
    if (!timedOut) {
      showObjective('Off duty · ' + state.served + ' served · $' + state.score + ' in tips', 2400);
      return;
    }
    player.frozen = true;
    const grade = state.served >= 12 ? 'You are HIRED any night you want. Legend of the stick.' : state.served >= 7 ? 'Respectable shift, rookie. Very respectable.' : 'Well. You kept the glasses full. Mostly.';
    await dialogue.play([
      { speaker: 'Manager', text: `Shift over! ${state.served} drinks served, $${state.score} in tips. ${grade}` },
      { speaker: 'Christian', text: 'Echostage bartender: one night only. What a room to do it in.' },
    ]);
    player.frozen = false;
    if (!disposed && state.served >= 5) mapTimer = setTimeout(() => window.__showMap?.(), 2500);
  }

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
  bounds.push({ minX: -12.3, maxX: -9.7, minZ: 6.35, maxZ: 7.65 });
}

  // crowd-control barricade rail in front of the stage — signature big-room concert detail
{
  const railM = new THREE.MeshLambertMaterial({ color: 0x9aa0a8 });
  for (const rx of [-4.5, 0, 4.5]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.08, 0.08), railM);
    rail.position.set(rx, 1.05, -7.2);
    fixtures.add(rail);
    const railLow = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.06, 0.06), railM);
    railLow.position.set(rx, 0.55, -7.2);
    fixtures.add(railLow);
    for (const px of [-1.9, 0, 1.9]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.1, 6), railM);
      post.position.set(rx + px, 0.55, -7.2);
      fixtures.add(post);
    }
  }
}

  batchClubMeshes(fixtures);
  const interactions = new Interactions(scene);
  interactions.add({
    pos: new THREE.Vector3(-14.2, 0, 3.2), radius: 2.2, label: 'The second bar',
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
      clearTimeout(mapTimer);
      player.frozen = true;
      await dialogue.play([
        { speaker: 'Manager', text: 'Christian! Tonight you are behind the stick at the biggest club in DC. Orders up top — pour fast, pour right.' },
        { speaker: 'Christian', text: 'One night only. Let us make it legendary.' },
      ]);
      if (disposed) return;
      player.frozen = false;
      player.vel.set(0, 0, 0);
      player.vy = 0;
      player.grounded = true;
      christian.group.position.set(16.2, 0, 0);
      christian.group.rotation.y = window.__playerFacing = -Math.PI / 2;
      window.__camYaw = -Math.PI / 2;
      camera.position.set(16.9, 3.6, 0);
      Object.assign(state, { active: true, timeLeft: 75, served: 0, streak: 0, score: 0 });
      spawnT = 0;
      input.clear();
      input.consumeEscape();
      selectOrder();
      updateStats();
      overlay.style.display = 'block';
      controlStyle.media = 'all';
      setObjective('Serve 5 guests · Match the highlighted order');
    },
  });
  interactions.add({
    pos: new THREE.Vector3(0, 0, -4), radius: 3.4, label: 'Feel the bass',
    action: async () => {
      await dialogue.play([{ speaker: 'Christian', text: 'Echostage. Voted best club in the world, and standing in front of that wall you understand exactly why.' }]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(16.2, 0, -3), radius: 1.65, label: 'The gold trophy',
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
    pos: new THREE.Vector3(-14, 0, -1), radius: 2, label: 'The west wall neon',
    action: async () => {
      await dialogue.play([{ speaker: 'Christian', text: 'Warehouse outside, cathedral inside. Queens Chapel Rd keeps its secrets well.' }]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(4.5, 0, 9), radius: 2.3, label: 'Watch the crowd',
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

  const pickupsC = new Pickups(scene);
  const invC = inventory();
  pickupsC.add(makeCameraMesh(), -14, 8, 'camera-echo-1', () => { invC.cameras++; showObjective('📷 vintage camera for Stacy — left on a speaker!', 2500); });
  pickupsC.add(makeRecordMesh(), 6, -6, 'record-echo-1', () => { invC.records++; showObjective('🎵 vinyl record — the DJs secret stash!', 2500); });

  const chatter = makeChatter(scene, crowd, ['🎵','🍸','💃','🕺','🔊']);
  const phoneTimer = setTimeout(() => phoneText('Mark', 'if you’re bartending I want a free pour. this is legally binding'), 6000);
  window.__sceneHint = 'WASD — move · E — interact · 1-4 — pour drinks on shift';

  setObjective(objective);
  // soft key light following the player — the club stays moody but you're never a silhouette
  const heroLight = new THREE.PointLight(0xffe8c0, 34, 9);
  scene.add(heroLight);
  const promptEl = document.getElementById('interact-prompt');
  let lastPrompt;
  return {
    update(dt) {
      if (window.__sceneHooks?.self !== this) window.__sceneHooks = { interactions, player, christian, self: this };
      if (paused()) return;
      player.update(dt);
      // ambient crowd murmur under the music
      if (!this._amb) { try { this._amb = positionalLoop({ type: 'noise', freq: 260, x: 0, z: 0, maxDist: 30, gain: 0.05, rate: 4 }); } catch {} }
      if (this._amb) this._amb.update(player.person.group.position.x, player.person.group.position.z);
      heroLight.position.set(camera.position.x, camera.position.y + 0.4, camera.position.z);
      chatter.update(dt);
      pickupsC.update(dt, christian.group.position);
      const t = performance.now() / 1000;
      if (state.active) {
        input.camDX = input.camDY = 0;
        updateShift(dt, t);
        input.clear();
      }
      if (state.active) {
        // Track the next guest on approach. On narrow screens reveal a ticket
        // only once its full width fits, even when switching sides of the bar.
        const guest = target || arriving;
        const z = guest ? guest.group.position.z : christian.group.position.z;
        camera.position.z += (z - camera.position.z) * Math.min(1, dt * 6);
        camera.lookAt(13.05, 1.6, camera.position.z);
        const halfWidth = 3.85 * Math.tan(camera.fov * Math.PI / 360) * camera.aspect;
        for (const c of customers) {
          c.ticket.visible = c.phase === 'waiting' && Math.abs(c.group.position.z - camera.position.z) + 0.65 < halfWidth;
        }
      } else {
        followCam.update(dt, christian.group.position);
      }
      const nearI = !state.active && !dialogue.active && !player.frozen ? interactions.nearest(christian.group.position) : null;
      if (lastPrompt !== nearI) {
        lastPrompt = nearI;
        if (nearI) promptEl.textContent = input.actionKey + ' — ' + nearI.label;
        promptEl.classList.toggle('hidden', !nearI);
      }
      if (!dialogue.active && input.consumeInteract() && nearI) nearI.action();
      clearClubView(crowd, camera.position, christian.group.position);
      // crowd bounces to the beat
      for (const c of crowd) {
        const pulse = Math.sin(t*6.6+c.off*.41);
        c.group.scale.y = .97+.035*pulse;
        c.group.rotation.z = .086*Math.sin(t*3.3+c.off);
        c.group.position.y = c.off>4 ? Math.max(0,pulse)*.135 : 0;
        c.group.rotation.y += Math.sin(t * 1.3 + c.off) * dt * 0.4;
      }
      performer.group.position.y = 1;
      performer.animateDance(t*2.6);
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
        cy.mesh.visible = cyc < 1.55;
        if (cy.mesh.visible) {
          cy.mesh.material.opacity = .38*(1-cyc/1.55);
          cy.mesh.scale.set(1+cyc, .3+5.4*(1-Math.exp(-4*cyc)), 1+cyc);
          cy.mesh.position.y = 1+Math.max(0,cyc-.55)*1.8;
          cy.mesh.rotation.y = cyc*2;
        }
      }
      // confetti storms — fire right after each cryo wave on the same 7s cycle
      const elapsed = (ct + 2) % 7;
      confettiMesh.visible = elapsed < 2.6;
      if (confettiMesh.visible) {
        for (const cf of confetti) {
          for (const pc of cf.pieces) {
            const fall = elapsed * (1.6 + pc.seed * 0.12);
            flake.position.set(cf.x + pc.drift * elapsed * 0.7, Math.max(1.05, 4.6 - fall), -7.2 + Math.sin(ct * 2 + pc.seed) * 0.8);
            flake.rotation.set(ct * (3 + pc.seed), ct * 2, pc.seed);
            flake.updateMatrix();
            confettiMesh.setMatrixAt(pc.index, flake.matrix);
          }
        }
        confettiMesh.instanceMatrix.needsUpdate = true;
      }
      // LED wall waveform — throttled to ~15fps: full canvas re-upload every
      // frame melts phones, and the waveform reads identically at 15fps
      this._ledAcc = (this._ledAcc || 0) + dt;
      if (this._ledAcc < 0.066) return;
      this._ledAcc = 0;
      ledX.fillStyle = '#09061c';
      ledX.fillRect(0, 0, 256, 128);
      ledX.fillStyle = spectrum;
      for (let x = 0; x < 256; x += 4) {
        const h = 12 + Math.abs(Math.sin(x * 0.09 + t * 4.2)) * 56 + Math.sin(x * 0.02 + t) * 10;
        ledX.fillRect(x, 100 - h, 3, h);
        ledX.globalAlpha = 0.3;
        ledX.fillRect(x, 102, 3, h * 0.32);
        ledX.globalAlpha = 1;
      }
      if (t % 18 > 15.5) {
        ledX.fillStyle = 'rgba(9,6,28,.75)';
        ledX.fillRect(0, 0, 256, 128);
        ledX.font = 'bold 42px Arial';
        ledX.textAlign = 'center';
        ledX.fillStyle = '#ffffff';
        ledX.fillText(artists[Math.floor(t / 18) % artists.length], 128, 76, 240);
        ledX.font = 'bold 15px Arial';
        ledX.fillText('★ TONIGHT ★', 128, 104);
      }
      ledT.needsUpdate = true;
    },
    dispose() {
      disposed = true;
      clearTimeout(phoneTimer);
      clearTimeout(mapTimer);
      overlay.remove();
      controlStyle.remove();
      window.removeEventListener('keydown', shiftKey);
      actionButton?.removeEventListener('touchstart', singleTap);
      for (const ticket of tickets) {
        ticket.map.dispose();
        ticket.dispose();
      }
      delete window.__laserPivots;
      delete window.__confettiCannons;
      delete window.__cryoJets;
    },
  };
}
