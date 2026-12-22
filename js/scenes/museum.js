import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { surface } from '../engine/finish.js';
import { makePerson, playerIdentity } from '../engine/character.js';
import { FollowCam, PlayerController, Interactions, clearObjective, showObjective, setObjective, Pickups, phoneText } from '../engine/core.js';
import { inventory, makeCameraMesh, makeRecordMesh, makeChatter } from '../engine/collectibles.js';
import { sfxChime, positionalLoop } from '../engine/sfx.js';

// Smithsonian Air & Space — Mark's home turf. The great hall: suspended
// aircraft overhead, rockets, lunar lander, interactive exhibits.
export async function museumScene(game) {
  const { scene, camera, input, dialogue, faces } = game;

  scene.background = new THREE.Color(0x11161f);
  scene.fog = new THREE.Fog(0x11161f, 24, 64);
  scene.add(new THREE.HemisphereLight(0xd9eafe, 0xe2b68d, 1.54));

  const mat = (c) => new THREE.MeshLambertMaterial({ color: c });

  // great hall: marble floor, tall walls, skylight strips
  const floor = new THREE.Mesh(new THREE.BoxGeometry(36, 0.2, 22), new THREE.MeshStandardMaterial({ map: surface('terrazzo_tiles', 9, 5.5), color: 0xf6e6d1, roughness: 0.36, metalness: 0.08 }));
  floor.position.y = -0.1;
  floor.receiveShadow = true;
  scene.add(floor);
  const limestone = new THREE.MeshStandardMaterial({ color: 0xf2d7b1, map: surface('flagstone', 8, 2), roughness: 0.9 });
  for (const [w, h, d, x, z] of [
    [36, 8, 0.4, 0, -11], [36, 8, 0.4, 0, 11], [0.4, 8, 22, -18, 0], [0.4, 8, 22, 18, 0],
  ]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), limestone);
    wall.position.set(x, h / 2, z);
    scene.add(wall);
  }
  // pilaster columns + clerestory windows — the real NASM great-hall rhythm.
  // flat walls read drab; the real museum has vertical stone bays and high glass.
  const pilMat = mat(0xc4b19b);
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
  for (const wz of [-10.67, 10.67]) {
    for (const wx of [-12, -6, 0, 6, 12]) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(4.86, 1.52), winMat);
      win.position.set(wx, 6.6, wz);
      if (wz > 0) win.rotation.y = Math.PI;
      scene.add(win);
    }
  }
  // warm accent lighting so the hall reads golden rather than dim grey
  const warm = new THREE.PointLight(0xffe8c0, 16, 24, 1.6);
  warm.position.set(0, 6.4, 0);
  scene.add(warm);
  // tall exhibit banners down the walls — the real Udvar-Hazy/Air&Space look
  function banner(x, z, ry, lines, bg, fg) {
    const c = document.createElement('canvas');
    c.width = 288; c.height = 768;
    const x2 = c.getContext('2d');
    x2.scale(3, 3);
    x2.fillStyle = bg; x2.fillRect(0, 0, 96, 256);
    x2.fillStyle = fg;
    x2.font = 'bold 19px Arial'; x2.textAlign = 'center';
    lines.forEach((ln, li) => x2.fillText(ln, 48, 104 + li * 29, 88));
    x2.fillStyle = 'rgba(255,255,255,.3)';
    x2.beginPath(); x2.arc(48, 46, 22, 0, 7); x2.fill();
    x2.strokeStyle = fg;
    x2.beginPath(); x2.ellipse(48, 46, 36, 8, -0.55, 0, Math.PI * 2); x2.stroke();
    for (let i = 0; i < 3; i++) x2.fillRect(12, 216 + 6 * i, 72, 2);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const b = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 4.0), new THREE.MeshBasicMaterial({ map: t }));
    b.position.set(x, 3.42, z);
    b.rotation.y = ry;
    scene.add(b);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.7, 6), mat(0x222222));
    rod.rotation.z = Math.PI / 2;
    rod.position.set(x, 5.46, z);
    rod.rotation.order = "YXZ";
    rod.rotation.y = ry;
    scene.add(rod);
  }
  banner(-10, -10.75, 0, ['APOLLO', '11'], '#1a2a4a', '#e8d8a0');
  banner(0, -10.75, 0, ['SPIRIT', 'OF', 'ST LOUIS'], '#4a1a1a', '#f0e8d0');
  banner(10, -10.75, 0, ['X-15'], '#1a3a2a', '#d0f0e0');
  banner(-16, 10.75, Math.PI, ['SATURN', 'V'], '#2a1a3a', '#e0d0f0');
  banner(16, 10.75, Math.PI, ['WRIGHT', '1903'], '#3a2a1a', '#f0e0c8');
  banner(-17.46, 0, Math.PI / 2, ['SPACE', 'SHUTTLE'], '#101a2a', '#c8d8f0');
  banner(17.46, 0, -Math.PI / 2, ['LUNAR', 'MODULE'], '#2a2a1a', '#f0f0c8');
  const bounds = [
    { minX: -18, maxX: 18, minZ: -11.4, maxZ: -10.9 }, { minX: -18, maxX: 18, minZ: 10.9, maxZ: 11.4 },
    { minX: -18.4, maxX: -17.9, minZ: -11.4, maxZ: 11.4 }, { minX: 17.9, maxX: 18.4, minZ: -11.4, maxZ: 11.4 },
  ];
  // High steel trusses tie together the translucent ceiling panels.
  // Combine static colored parts into a single geometry per rigid object.
  function assemble(parts, material) {
    const geometries = parts.map(({ geometry, color, x, y, z, rx = 0, ry = 0, rz = 0 }) => {
      geometry.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
      const tint = new THREE.Color(color);
      const colors = new Float32Array(geometry.attributes.position.count * 3);
      for (let i = 0; i < colors.length; i += 3) tint.toArray(colors, i);
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      return geometry;
    });
    return new THREE.Mesh(mergeGeometries(geometries), material);
  }
  const beams = [];
  function bar(w, h, d, color, x, y, z, rz = 0) {
    beams.push({ geometry: new THREE.BoxGeometry(w, h, d), color, x, y, z, rz });
  }
  const steel = 0x30435a;
  const roof = new THREE.Mesh(new THREE.PlaneGeometry(36, 22), new THREE.MeshBasicMaterial({ color: 0xd6e4ef }));
  roof.rotation.x = Math.PI / 2;
  roof.position.y = 7.99;
  scene.add(roof);
  for (let x = -18; x <= 18; x += 3) bar(0.14, 0.23, 22, steel, x, 7.85, 0);
  for (let z = -10; z <= 10; z += 5) {
    bar(36, 0.13, 0.14, steel, 0, 7.73, z);
    bar(36, 0.1, 0.12, steel, 0, 7.13, z);
    for (let i = 0; i < 24; i++) bar(1.61, 0.06, 0.08, steel, i * 1.5 - 17.25, 7.43, z, i % 2 ? 0.38 : -0.38);
  }
  for (const z of [-10.5, 10.5]) {
    for (let x = -15; x <= 15; x += 1.5) bar(0.065, 1.56, 0.12, steel, x, 6.6, z);
    bar(36, 0.16, 0.16, steel, 0, 5.76, z);
    bar(36, 0.42, 0.16, steel, 0, 0.21, z);
  }
  const enamel = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.32 });
  // Tapered fuselage, canopy, radial cowling, propeller, gear and struts.
  function plane(color, scale = 1, biplane = false) {
    const parts = [];
    const trim = 0xe4c48a;
    const tire = 0x1a2639;
    function add(geometry, color, x, y, z, rz = 0, rx = 0) {
      parts.push({ geometry, color, x, y, z, rx, rz });
    }
    add(new THREE.CylinderGeometry(0.29, 0.09, 2.4, 16), color, -0.08, 0, 0, -Math.PI / 2);
    add(new THREE.CylinderGeometry(0.24, 0.3, 0.24, 16), trim, 1.21, 0, 0, -Math.PI / 2);
    add(new THREE.SphereGeometry(0.13, 10, 6), steel, 1.36, 0, 0);
    add(new THREE.BoxGeometry(0.05, 1.24, 0.1), tire, 1.36, 0, 0, 0, 0.51);
    add(new THREE.SphereGeometry(1, 14, 8).scale(0.38, 0.22, 0.2), 0x2c5876, 0.3, 0.2, 0);
    add(new THREE.SphereGeometry(1, 10, 6).scale(0.29, 0.39, 0.045), color, -1.1, 0.21, 0, 0.28);
    add(new THREE.BoxGeometry(0.41, 0.047, 1.18), color, -1.06, 0.06, 0);
    for (const y of biplane ? [-0.14, 0.56] : [-0.04]) {
      add(new THREE.CylinderGeometry(0.034, 0.034, 3.73, 8), trim, 0.72, y, 0, 0, Math.PI / 2);
      add(new THREE.BoxGeometry(0.78, 0.068, 3.74), color, 0.33, y, 0);
      for (const side of [-1, 1]) {
        add(new THREE.BoxGeometry(0.786, 0.075, 0.15), trim, 0.33, y, 1.64 * side);
        if (biplane && y > 0) {
          for (const x of [0.08, 0.58]) add(new THREE.CylinderGeometry(0.024, 0.024, 0.7, 6), steel, x, 0.21, side * 1.32);
        }
      }
    }
    for (const side of [-1, 1]) {
      add(new THREE.CylinderGeometry(0.17, 0.17, 0.095, 12), tire, 0.57, -0.5, side * 0.34, 0, Math.PI / 2);
      add(new THREE.BoxGeometry(0.058, 0.43, 0.058), trim, 0.57, -0.29, side * 0.34);
    }
    const model = assemble(parts, enamel);
    model.scale.setScalar(scale);
    model.castShadow = scale > 0.5;
    return model;
  }
  for (const [c, s, x, y, z, ry] of [
    [0xba2924, 1.36, -8.8, 4.76, -4, 0.4],
    [0xe8ebed, 1.1, 0.2, 4.75, 2.4, -0.3],
    [0x386297, 1.2, 12.6, 5.62, -3, 0.9],
    [0xe5a63e, 1.34, 0.5, 4.9, -5.5, 0.35],
  ]) {
    const pl = plane(c, s, x < 0);
    pl.position.set(x, y, z);
    pl.rotation.y = ry;
    scene.add(pl);
    for (const t of [-0.82, 0.74]) {
      bar(0.014, 7.9 - y, 0.014, steel, x + t * Math.cos(ry), (7.9 + y) / 2, z - t * Math.sin(ry));
    }
  }
  scene.add(assemble(beams, new THREE.MeshLambertMaterial({ vertexColors: true })));
  // rocket standing tall
  const rocket = new THREE.Group();
  const rbody = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, 5.5, 12), mat(0xe8e8e8));
  rbody.position.y = 2.75;
  rocket.add(rbody);
  const rnose = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.4, 12), mat(0x2a2a30));
  rnose.position.y = 6.2;
  rocket.add(rnose);
  for (let i = 0; i < 4; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.64, 1.2, 0.08), mat(0xc84040));
    const a = (i / 4) * Math.PI * 2;
    fin.position.set(Math.cos(a) * 0.55, 0.7, Math.sin(a) * 0.55);
    fin.rotation.y = -a;
    rocket.add(fin);
  }
  for (const y of [1.4, 3.2, 5.32]) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.558, 0.558, 0.13, 18), mat(0x122c49));
    band.position.y = y;
    rocket.add(band);
  }
  rocket.castShadow = true;
  rbody.castShadow = true;
  rocket.position.set(6, 0, -5);
  scene.add(rocket);
  bounds.push({ minX: 5.16, maxX: 6.84, minZ: -5.84, maxZ: -4.16, tall: true });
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
  bounds.push({ minX: -7.5, maxX: -4.5, minZ: -6.5, maxZ: -3.5, tall: true });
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
  sign.position.set(0, 6.36, -10.28);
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
    const model = plane([0xc84a3a, 0xd8d8e0, 0x3a5a8a, 0xc89830][Math.floor(Math.abs(cx + cz)) % 4], 0.23);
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
    gr.addColorStop(0, hue); gr.addColorStop(0.73, '#efb783'); gr.addColorStop(1, '#fbe2a1');
    xc.fillStyle = gr; xc.fillRect(0, 0, 256, 128);
    xc.fillStyle = '#fff6ce';
    xc.beginPath();
    xc.arc(128 + mx * 5, 76, 23, 0, Math.PI * 2);
    xc.fill();
    for (let layer = 0; layer < 3; layer++) {
      xc.fillStyle = ['#8c7483', '#49496b', '#192e48'][layer];
      xc.beginPath();
      xc.moveTo(0, 128);
      for (let x = 0; x <= 256; x += 4) {
        const ridge = Math.sin(x * 0.04 + mx + layer) * 9 + Math.cos(x * 0.14 - layer) * 3;
        xc.lineTo(x, 88 + layer * 14 + ridge);
      }
      xc.lineTo(256, 128);
      xc.fill();
    }
    xc.strokeStyle = '#fae5c6';
    xc.lineWidth = 1.3;
    xc.beginPath();
    xc.moveTo(0, 60);
    xc.quadraticCurveTo(130, 62, 250, 8);
    xc.stroke();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.2), new THREE.MeshBasicMaterial({ map: t }));
    m.position.set(mx, 3.66, -10.7);
    scene.add(m);
  }
  // floor medallion at center — the museum compass rose
  const dial = document.createElement('canvas');
  dial.width = dial.height = 512;
  const compass = dial.getContext('2d');
  compass.translate(256, 256);
  compass.fillStyle = '#14304c';
  compass.fillRect(-256, -256, 512, 512);
  for (let i = 0; i < 72; i++) {
    compass.fillStyle = '#f6dfaa';
    compass.fillRect(-2, -252, 4, i % 3 === 0 ? 24 : 10);
    compass.rotate(Math.PI / 36);
  }
  for (let i = 0; i < 8; i++) {
    for (const side of [-1, 1]) {
      compass.beginPath();
      compass.moveTo(0, 0);
      compass.lineTo(0, i % 2 ? -142 : -215);
      compass.lineTo(side * 31, -76);
      compass.fillStyle = side > 0 ? '#eeb662' : '#ffedc4';
      compass.fill();
    }
    compass.rotate(Math.PI / 4);
  }
  const dialMap = new THREE.CanvasTexture(dial);
  dialMap.colorSpace = THREE.SRGBColorSpace;
  const med = new THREE.Mesh(new THREE.CircleGeometry(2.4, 64), new THREE.MeshStandardMaterial({ map: dialMap, roughness: 0.36, metalness: 0.17 }));
  med.rotation.x = -Math.PI / 2;
  med.position.y = 0.01;
  scene.add(med);

  // player — default mark if christian unchosen? respect the picker
  const hero = makePerson({ photo: faces.mark, top: 0x3a4a5c, bottom: 0x2c2c34, hair: 0x2a1c10, hairStyle: 'short', skin: 0xd8a880, ...playerIdentity(faces) });
  hero.group.position.set(0, 0, 4.5);
  hero.group.rotation.y = Math.PI;
  scene.add(hero.group);
  const player = new PlayerController(hero, input, bounds);
  const followCam = new FollowCam(camera);
  followCam.setRoom(-17.5, 17.5, -10.5, 10.5, 6.72);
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
  rockGrp.position.set(5.5, 0, 6.8);
  scene.add(rockGrp);
  bounds.push({ minX: 5, maxX: 6, minZ: 6.3, maxZ: 7.3 });

  const interactions = new Interactions(scene);
  const say = (lines) => async () => { player.frozen = true; await dialogue.play(lines); player.frozen = false; };
  interactions.add({ pos: new THREE.Vector3(-8.8, 0, -4), radius: 1.8, label: 'The red biplane', action: say([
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
  // Radial engine, cockpit side windows, wing struts and undercarriage.
  const fittings = [];
  for(let i=0;i<9;i++) {
    const a = i*2*Math.PI/9;
    fittings.push({geometry:new THREE.CylinderGeometry(.057,.049,.17,8),
      x:1.18,y:.26*Math.cos(a),z:.26*Math.sin(a),rx:a,color:0x39404a});
  }
  for (const side of [-1,1]) {
    fittings.push(
      {geometry:new THREE.BoxGeometry(.31,.16,.035),x:.43,y:.078,z:side*.223,color:0x263747},
      {geometry:new THREE.CylinderGeometry(.018,.018,1.6,6),x:.3,y:.005,z:side*.8,rx:side*1.27,color:0x737c80},
      {geometry:new THREE.CylinderGeometry(.036,.024,.58,6),x:.51,y:-.41,z:side*.245,rx:-side*.63,color:0x949fad},
      {geometry:new THREE.CylinderGeometry(.147,.147,.075,16),x:.51,y:-.64,z:side*.413,rx:Math.PI/2,color:0x29282b},
      {geometry:new THREE.CylinderGeometry(.074,.074,.08,16),x:.51,y:-.64,z:side*.413,rx:Math.PI/2,color:0x99a2a8}
    );
  }
  spirit.add(assemble(fittings,enamel));
  spirit.position.set(3.5, 5.2, 1.5);
  spirit.rotation.y = 0.6;
  scene.add(spirit);
  for (const z of [-1.55,1.55]) {
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(.009,.009,2.54,6),mat(0x2a2a2a));
    wire.position.set(.3,1.52,z);
    spirit.add(wire);
  }
  // Wright Flyer — wood and muslin biplane on a low platform, the other marquee piece
  const flyer = new THREE.Group();
  const frame = [];
  const spruce = 0x874929;
  const linen = 0xffe4ac;
  function spar(w, h, d, color, x, y, z, rz = 0) {
    frame.push({ geometry: new THREE.BoxGeometry(w, h, d), color, x, y, z, rz });
  }
  for (const wy of [0.35, 0.85]) {
    spar(2.8, 0.045, 0.8, linen, 0, wy, 0);
    spar(2.8, 0.05, 0.035, spruce, 0, wy, -0.4);
    for (let rib = -9; rib <= 9; rib++) {
      spar(0.014, 0.053, 0.8, 0xc99658, rib * 0.15, wy, 0);
    }
  }
  for (const side of [-1, 1]) {
    for (const z of [-0.32, 0.32]) {
      for (const x of [0.22, 0.76, 1.3]) spar(0.028, 0.5, 0.028, spruce, side * x, 0.6, z);
      for (const x of [0.49, 1.03]) spar(0.74, 0.009, 0.009, steel, side * x, 0.6, z, side * 0.75);
    }
    spar(0.05, 0.06, 1.52, spruce, side * 0.22, 0.05, -0.2);
    spar(0.04, 0.38, 0.04, spruce, side * 0.22, 0.24, -0.86);
    spar(0.04, 0.03, 0.8, spruce, side * 0.22, 0.4, -0.55);
    spar(0.035, 0.44, 0.28, linen, side * 0.13, 0.6, 0.92);
    spar(0.025, 0.025, 0.72, spruce, side * 0.13, 0.4, 0.66);
    spar(0.04, 0.04, 0.65, steel, side * 0.57, 0.59, 0.34);
  }
  spar(0.9, 0.035, 0.24, linen, 0, 0.41, -0.86);
  spar(0.32, 0.18, 0.34, steel, 0, 0.46, 0.04);
  flyer.add(assemble(frame, new THREE.MeshLambertMaterial({ vertexColors: true })));
  flyer.position.set(-5.5, 0.15, 6.5);
  flyer.rotation.y = -0.5;
  const launchRail = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.18, 1.88), mat(steel));
  launchRail.position.set(-5.5, 0.09, 6.5);
  launchRail.rotation.y = flyer.rotation.y;
  scene.add(launchRail);
  const blades = new THREE.SphereGeometry(1, 8, 6).scale(0.048, 0.43, 0.026);
  const bladeMaterial = mat(spruce);
  const propellers = [];
  for (const side of [-1, 1]) {
    const blade = new THREE.Mesh(blades, bladeMaterial);
    blade.position.set(side * 0.57, 0.59, 0.67);
    flyer.add(blade);
    propellers.push(blade);
  }
  scene.add(flyer);
  bounds.push({ minX: -7.2, maxX: -3.8, minZ: 5.4, maxZ: 7.6 });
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
  sat.position.set(-4, 5.2, 1);
  sat.rotation.z = 0.3;
  scene.add(sat);

  const satWire = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 3.5), mat(0x2a2a2a));
  satWire.position.set(-4, 6.9, 1);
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

  const objective = 'Paper planes by the blue table • Pedal the Wright Flyer • Try the red button';
  let disposed = false;
  const hud = document.createElement('div');
  hud.className = 'scene-dom-extra';
  hud.style.cssText = 'position:fixed;top:max(56px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:65;display:none;align-items:center;gap:10px;background:#101e32ee;color:#fff;padding:4px 4px 4px 14px;border:1px solid #e0bd72;border-radius:26px;font:600 14px system-ui;font-variant-numeric:tabular-nums;white-space:nowrap';
  hud.innerHTML = `
    <span></span>
    <button style="background:#ffe0a0;color:#182639;font:inherit;border:none;min-height:44px;padding:0 18px;border-radius:22px;cursor:pointer">Exit</button>`;
  const status = hud.querySelector('span');
  document.body.appendChild(hud);

  function beginActivity(text) {
    input.clear();
    input.consumeEscape();
    clearObjective();
    player.frozen = true;
    // The player may approach from directly in front of an exhibit camera.
    hero.group.visible = false;
    for (const item of interactions.items) item.hidden = true;
    hud.style.display = 'flex';
    status.textContent = text;
  }
  function resetActivity() {
    hud.style.display = 'none';
    input.clear();
    input.camDX = input.camDY = 0;
    player.frozen = false;
    hero.group.visible = true;
    for (const item of interactions.items) item.hidden = false;
    setObjective(objective);
    followCam.snap(hero.group.position, hero.group.rotation.y);
    followCam.update(0, hero.group.position);
  }

  // One tap or physical key press per pedal, even if a frame is skipped.
  const wg = { active: false, mashes: 0, t: 0, lift: 0 };
  window.__museumWright = wg;
  function pedal(e) {
    if (!wg.active || e.repeat || e.target.closest?.('button, #joystick-zone, #jump-button, #world-map')) return;
    if (e.type === 'keydown' && e.code !== 'KeyE') return;
    wg.mashes++;
  }
  window.addEventListener('keydown', pedal);
  document.addEventListener('pointerdown', pedal);
  interactions.add({ pos: new THREE.Vector3(-5.5, 0, 6.5), radius: 2.68, label: 'Pedal the Wright Flyer', action: () => {
    wg.active = true;
    wg.mashes = 0;
    wg.t = 0;
    wg.lift = 0;
    beginActivity('Tap or press E · 0/22 · 6s');
    camera.position.set(-5.1, 2.6, 1.6);
    camera.lookAt(-5.5, 1, 6.5);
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
  interactions.add({ pos: new THREE.Vector3(3.5, 0, 1.5), radius: 1.6, label: 'Spirit of St. Louis', action: say([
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
  bounds.push({ minX: 7.46, maxX: 7.74, minZ: -3.54, maxZ: -3.26 });
  const launch = { active: false, t: 0 };
  window.__museumLaunch = launch;
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.39, 1.22, 10), new THREE.MeshBasicMaterial({ color: 0xffa030 }));
  rocket.add(flame);
  flame.position.y = -0.58;
  flame.visible = false;
  const smoke = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.4, 7, 5),
    new THREE.MeshBasicMaterial({ color: 0xecebea, transparent: true, opacity: 0.58, depthWrite: false }),
    14
  );
  smoke.visible = false;
  smoke.frustumCulled = false;
  scene.add(smoke);
  const puff = new THREE.Object3D();
  interactions.add({ pos: new THREE.Vector3(7.6, 0, -3.4), radius: 1.85, label: 'THE BIG RED BUTTON', action: async () => {
    player.frozen = true;
    await dialogue.play([
      { speaker: 'Mark', text: 'You pressed it. You actually pressed the button that says do not press. T-minus 3… 2… 1…' },
    ]);
    if (disposed) return;
    beginActivity('Launch sequence');
    launch.active = true;
    launch.t = 0;
    camera.position.set(9, 2.9, 4.4);
    camera.lookAt(6, 3.7, -5);
  }});

  interactions.add({ pos: new THREE.Vector3(6, 0, -5), radius: 3.4, label: 'The rocket', action: say([
    { speaker: 'Mark', text: 'Every gram on a rocket fights for its life. Engineering as a contact sport. Beautiful.' },
    { speaker: 'Christian', text: 'You get this look on your face every time. Every single time.' },
  ]) });
  interactions.add({ pos: new THREE.Vector3(-6, 0, -5), radius: 2.65, label: 'The lunar lander', action: say([
    { speaker: 'Mark', text: 'They landed on the moon in something that looks like a craft project. Gold foil and grit.' },
  ]) });
  interactions.add({ pos: new THREE.Vector3(0, 0, 8.3), radius: 2.6, label: 'Ask the info desk', action: say([
    { speaker: 'Christian', text: 'Mark has now explained the lander to three separate strangers. The docents are taking notes. From HIM.' },
  ]) });
  interactions.add({ pos: new THREE.Vector3(0.2, 0, 2.4), radius: 1.6, label: 'The white plane', action: say([
    { speaker: 'Mark', text: 'The suspended gallery is the best room in DC. Fight me. Actually do not, I will cry about airplanes.' },
  ]) });
  interactions.add({ pos: new THREE.Vector3(0, 0, -8), radius: 3.2, label: 'Look up', action: say([
    { speaker: 'Christian', text: 'A whole ceiling of flying machines. This is Mark\u2019s cathedral.' },
    { speaker: 'Mark', text: 'When I was nine my dad brought me here and I cried at the X-15. Actually cried. In public.' },
    { speaker: 'Christian', text: 'You are tearing up right now.' },
    { speaker: 'Mark', text: 'It is a VERY fast plane, Christian.' },
  ]) });

  // ---- paper airplane station minigame ----
  const station = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.9, 0.9), mat(0x1269a9));
  station.position.set(10, 0.45, 8);
  scene.add(station);
  bounds.push({ minX: 9.2, maxX: 10.8, minZ: 7.5, maxZ: 8.5 });
  const paper = new THREE.BufferGeometry();
  paper.setAttribute('position', new THREE.Float32BufferAttribute([
    0, 0, -0.56, -0.42, 0.09, 0.36, -0.055, 0, 0.28,
    0, 0, -0.56, 0.055, 0, 0.28, 0.42, 0.09, 0.36,
    0, 0, -0.56, -0.055, 0, 0.28, 0, -0.14, 0.3,
    0, 0, -0.56, 0, -0.14, 0.3, 0.055, 0, 0.28,
  ], 3));
  paper.computeVertexNormals();
  const dart = new THREE.Mesh(paper, new THREE.MeshStandardMaterial({ color: 0xfffbef, side: THREE.DoubleSide, roughness: 0.84 }));
  dart.position.set(10, 1.04, 8);
  scene.add(dart);

  const fl = { active: false, vy: 0, heading: 0, rings: [], score: 0, done: false };
  function ringAt(x, y, z) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.08, 8, 24), new THREE.MeshStandardMaterial({ color: 0x40c8ff, emissive: 0x2090c0, emissiveIntensity: 0.7 }));
    r.position.set(x, y, z);
    r.visible = false;
    scene.add(r);
    return r;
  }
  // A clear lane alongside the exhibits. From every approach the dart
  // starts lined up with the first gate and the camera inside the hall.
  for (const [x, y, z] of [[10, 2.12, 3.4], [9.62, 2.44, -0.15], [10.54, 2.65, -3.7], [9.55, 2.6, -7.25]]) {
    fl.rings.push(ringAt(x, y, z));
  }
  const flightHint = () => (document.body.classList.contains('touch') ? 'Stick up to lift' : 'W / ↑ to lift') + ' · ' + fl.score + '/3 rings';
  interactions.add({ pos: new THREE.Vector3(10, 0, 7.8), radius: 2.6, label: 'Paper airplane station', action: async () => {
    player.frozen = true;
    if (!fl.done) {
      await dialogue.play([
        { speaker: 'Mark', text: 'The paper airplane station. Aerodynamics for the people. Watch this — a perfect dart fold.' },
        { speaker: 'Christian', text: 'Steer with left and right, hold forward to keep lift. Through the rings!' },
      ]);
    }
    if (disposed) return;
    fl.active = true;
    fl.done = true;
    fl.score = 0;
    fl.heading = 0;
    fl.vy = 0.57;
    dart.position.set(10, 1.92, 6.6);
    for (const r of fl.rings) {
      r.visible = true;
      r.userData.hit = false;
      r.material.emissiveIntensity = 0.7;
      r.material.color.set(0x40c8ff);
    }
    beginActivity(flightHint());
    camera.position.set(10, 2.94, 10.18);
    camera.lookAt(10, 2.04, 3.5);
  }});

  function endActivity(cancelled) {
    let lines;
    if (fl.active) {
      fl.active = false;
      dart.position.set(10, 1.04, 8);
      dart.rotation.set(0, 0, 0);
      for (const r of fl.rings) r.visible = false;
      if (!cancelled) {
        if (fl.score >= 3) try { localStorage.setItem('cp-done-museum', '1'); } catch {}
        lines = fl.score === 4
          ? [{ speaker: 'Mark', text: 'FOUR-ring aerobatics! The Smithsonian should hire you. I mean it. I know the director. I do not know the director.' }]
          : fl.score === 3
            ? [{ speaker: 'Mark', text: 'Three rings! Flight test passed. I am putting this one in the collection.' }]
            : fl.score >= 1
              ? [{ speaker: 'Mark', text: 'Respectable glide ratio! Bernoulli would nod politely. Try again — the rings are right there.' }]
              : [{ speaker: 'Christian', text: 'The lawn dart approach. Bold. The floor appreciated it.' }];
      }
    } else if (wg.active) {
      wg.active = false;
      flyer.position.y = 0.15;
      flyer.rotation.z = 0;
      if (!cancelled) {
        const won = wg.mashes >= 22;
        if (won) try { localStorage.setItem('cp-done-wright', '1'); } catch {}
        lines = won
          ? [{ speaker: 'Mark', text: 'LIFTOFF! Twelve seconds at Kitty Hawk and six in the Smithsonian! The brothers are applauding in the marble.' }, { speaker: 'Christian', text: 'My legs are the twentieth century now.' }]
          : [{ speaker: 'Mark', text: wg.mashes + ' pedals. The flyer believes in you but gravity does not. Again — pedal harder!' }];
      }
    } else if (launch.active) {
      launch.active = false;
      rocket.position.y = 0;
      flame.visible = smoke.visible = false;
      if (!cancelled) lines = [{ speaker: 'Mark', text: 'A flawless museum-quality launch. Werner von Braun sheds a single tear. The docents are looking. Act natural.' }];
    } else return;
    resetActivity();
    if (lines) say(lines)();
  }
  hud.querySelector('button').onclick = () => endActivity(true);

  function updateFlight(dt) {
    const keys = input.keys;
    const left = keys.has('ArrowLeft') || keys.has('KeyA');
    const right = keys.has('ArrowRight') || keys.has('KeyD');
    const steer = left ? -1 : right ? 1 : input.joyX;
    const lift = keys.has('ArrowUp') || keys.has('KeyW') || input.joyY < -0.24;
    const dive = keys.has('ArrowDown') || keys.has('KeyS') || input.joyY > 0.3;
    fl.heading += (steer * 0.75 - fl.heading) * Math.min(1, dt * 7);
    // Level out at ring height under sustained lift. Always make forward
    // progress, including with hard steering or a held corner of the stick.
    const vTarget = dive ? -1.6 : lift ? (2.7 - dart.position.y) * 1.25 : -0.88;
    fl.vy += (vTarget - fl.vy) * Math.min(1, dt * 3.5);
    const p = dart.position;
    p.x += Math.sin(fl.heading) * 4.2 * dt;
    p.z -= Math.cos(fl.heading) * 3.85 * dt;
    p.y += fl.vy * dt;
    dart.rotation.set(fl.vy * 0.2, -fl.heading, -fl.heading * 0.7, 'YXZ');
    camera.position.set(p.x - Math.sin(fl.heading) * 0.9, p.y + 1.02, p.z + 3.58);
    camera.lookAt(p.x + Math.sin(fl.heading), p.y + 0.12, p.z - 3.1);
    for (const r of fl.rings) {
      if (r.userData.hit || p.distanceToSquared(r.position) > 0.9) continue;
      r.userData.hit = true;
      r.material.emissiveIntensity = 2.2;
      r.material.color.set(0x60ff80);
      fl.score++;
      try { sfxChime(); } catch {}
      status.textContent = fl.score === 4 ? 'Perfect flight · 4/4' : flightHint();
    }
    if (p.y < 0.28 || p.z <= -9.35 || p.x < 8 || p.x > 15.25 || fl.score === 4) endActivity(false);
  }

  function updateLaunch(dt) {
    launch.t += dt;
    const t = launch.t;
    const rise = THREE.MathUtils.smoothstep(t, 1.2, 3.4) * (1 - THREE.MathUtils.smoothstep(t, 4.4, 6.6));
    rocket.position.y = rise * 0.96;
    rocket.rotation.y += dt * 0.38;
    flame.visible = t > 1.25 && t < 6.4;
    flame.scale.y = 1 + Math.sin(t * 30) * 0.28;
    smoke.visible = t > 1.1 && t < 5.6;
    if (smoke.visible) {
      for (let i = 0; i < smoke.count; i++) {
        const age = ((t - 1.1) * 0.72 + i / smoke.count) % 1;
        puff.position.set(6 + Math.cos(i * 2.4) * age * 2, 0.12 + age * 0.55, -5 + Math.sin(i * 2.4) * age * 2);
        puff.scale.setScalar(1.65 * Math.sin(age * Math.PI));
        puff.updateMatrix();
        smoke.setMatrixAt(i, puff.matrix);
      }
      smoke.material.opacity = 0.52 * (1 - THREE.MathUtils.smoothstep(t, 4, 5.6));
      smoke.instanceMatrix.needsUpdate = true;
    }
    if (t >= 6.8) endActivity(false);
  }

  function updateFlyer(dt) {
    const previous = Math.ceil(6 - wg.t);
    wg.t += dt;
    const rate = Math.min(1, wg.mashes / 22);
    const turn = dt * (2 + rate * 26);
    propellers[0].rotation.z += turn;
    propellers[1].rotation.z -= turn;
    wg.lift += (rate * 0.85 - wg.lift) * Math.min(1, dt * 2.5);
    flyer.position.y = 0.15 + wg.lift;
    flyer.rotation.z = Math.sin(wg.t * 9) * 0.012 * (0.3 + rate);
    const seconds = Math.max(0, Math.ceil(6 - wg.t));
    if (seconds !== previous || wg.lastCount !== wg.mashes) {
      wg.lastCount = wg.mashes;
      status.textContent = 'Tap or press E · ' + wg.mashes + '/22 · ' + seconds + 's';
    }
    if (wg.t >= 6) endActivity(false);
  }

  const pickups = new Pickups(scene);
  const invC = inventory();
  pickups.add(makeCameraMesh(), -16, -8, 'camera-museum-1', () => { invC.cameras++; sfxChime(); showObjective('📷 vintage camera for Stacy — left behind the display case!', 2500); });
  pickups.add(makeRecordMesh(), 15, 8, 'record-museum-1', () => { invC.records++; sfxChime(); showObjective('🎵 vinyl record — someone hid it by the vitrines!', 2500); });

  const chatter = makeChatter(scene, visitors, ['✈️','🚀','🌕','🤔','📸']);
  let hallTime = 0;
  window.__sceneHint = 'WASD — move · E — interact · explore the hall';
  setObjective(objective);

  return {
    update(dt) {
      if (window.__sceneHooks?.player !== player) window.__sceneHooks = { interactions, player, christian: hero, self: this };
      player.update(dt);
      // ambient big quiet hall — air handling hush
      if (!this._amb) { try { this._amb = positionalLoop({ type: 'noise', freq: 180, x: 0, z: 0, maxDist: 24, gain: 0.025, rate: 5 }); } catch {} }
      if (this._amb) this._amb.update(player.person.group.position.x, player.person.group.position.z);
      sat.rotation.y += dt * 0.2;
      chatter.update(dt);
      pickups.update(dt, hero.group.position);
      if (fl.active || wg.active || launch.active) {
        // PlayerController updates visibility for camera fading each frame.
        hero.group.visible = false;
        input.clear();
        if (input.consumeEscape()) endActivity(true);
        else if (fl.active) updateFlight(dt);
        else if (wg.active) updateFlyer(dt);
        else updateLaunch(dt);
      } else {
        // Deliver texts between exhibits so a fresh toast never covers a gate.
        const previous = hallTime;
        hallTime += dt;
        if (previous < 6 && hallTime >= 6) phoneText('Mark', 'do NOT touch the x-15. actually you can&#39;t reach it. but don&#39;t think about it');
        if (previous < 12 && hallTime >= 12) phoneText('Olivia', 'tell mark if he cries at the moon rock again I am telling everyone at the swap');
        followCam.update(dt, hero.group.position);
        const near = player.frozen || dialogue.active ? null : interactions.nearest(hero.group.position);
        const prompt = document.getElementById('interact-prompt');
        if (near !== this.lastNear) {
          this.lastNear = near;
          if (near) prompt.textContent = input.actionKey + ' — ' + near.label;
          prompt.classList.toggle('hidden', !near);
        }
        if (input.consumeInteract() && near) {
          this.lastNear = null;
          prompt.classList.add('hidden');
          near.action();
        }
      }
      const t = performance.now() / 1000;
      for (const v of visitors) v.animateIdle(t);
    },
    dispose() {
      disposed = true;
      window.removeEventListener('keydown', pedal);
      document.removeEventListener('pointerdown', pedal);
      hud.remove();
      this._amb?.stop();
    },
  };
}
