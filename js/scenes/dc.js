import * as THREE from 'three';
import { reflectWater } from '../engine/finish.js';
import { Pickups, choice, clearObjective, phoneText } from '../engine/core.js';
import { inventory, makeCameraMesh, makeRecordMesh } from '../engine/collectibles.js';
import { sfxSplat, positionalLoop } from '../engine/sfx.js';
import { makeChatter } from '../engine/collectibles.js';
import { makePerson, playerIdentity } from '../engine/character.js';
import { FollowCam, PlayerController, Interactions, showObjective, setObjective, GuideMarker } from '../engine/core.js';
import { nightSky, skyDome, snowGround, snowSprite } from '../engine/textures.js';
import { iceMotion, lapSkater, onRink, rinkX, rinkZ, skateBlades } from './skating.js';

// Scene 5 — DC at night. Washington Monument, the big Christmas tree,
// snow everywhere, and the ice-skating finale with Mark, Kylie and Olivia.
export async function dcScene(game) {
  const { scene, camera, input, dialogue, faces } = game;

  scene.background = new THREE.Color(0x0c1226);
  skyDome(scene, nightSky());
  scene.fog = new THREE.Fog(0x0c1226, 32, 81);
  const touch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const actionKey = touch ? 'Tap' : 'E';
  const mat = c => new THREE.MeshLambertMaterial({ color: c });
  const dcBounds = [];
  // Reuse the camera-following shadow light so skaters cast shadows across the entire plaza.
  if (window.__keyLight) window.__keyLight.color.set(0xcddfff);
  scene.add(new THREE.HemisphereLight(0xb8d7ff, 0x6177ae, 0.74));
  const moon = new THREE.DirectionalLight(0x8aaaff, 0.65);
  moon.position.set(-6, 10, -8);
  scene.add(moon);

  // One draw per primitive for the railings, street furniture, skyline and tree details.
  const solid = mat(0xffffff);
  const luminous = new THREE.MeshBasicMaterial();
  const transform = new THREE.Object3D();
  const batches = [];
  function primitive(geometry, material = solid) {
    const parts = [];
    batches.push({ geometry, material, parts });
    return (color, x, y, z, width, height, depth, yaw = 0, pitch = 0) => {
      transform.position.set(x, y, z);
      transform.rotation.set(pitch,yaw,0,'YXZ');
      transform.scale.set(width, height, depth);
      transform.updateMatrix();
      parts.push({ matrix: transform.matrix.clone(), color: new THREE.Color(color) });
    };
  }
  const box = primitive(new THREE.BoxGeometry());
  const glowBox = primitive(new THREE.BoxGeometry(), luminous);
  const litWindow = primitive(new THREE.PlaneGeometry(), luminous);
  const column = primitive(new THREE.CylinderGeometry(1, 1, 1, 10));
  const fir = primitive(new THREE.ConeGeometry(1, 1, 10));
  const bulb = primitive(window.__lowPower ? new THREE.OctahedronGeometry() : new THREE.SphereGeometry(1, 6, 4), luminous);
  const lampSites = [[-11, 14], [11, 14], [-11, -2], [11, -2], [-11, -16], [11, -16], [-20, -10], [21, 8], [-21, 8]];
  const groundGeo = new THREE.PlaneGeometry(144, 120, 72, 60);
  groundGeo.rotateX(-Math.PI / 2);
  const snowVertices = groundGeo.attributes.position;
  const snowColors = new Float32Array(snowVertices.count * 3);
  // Warm lamp pools are baked directly into the snow, including on low power.
  for (let i = 0; i < snowVertices.count; i++) {
    const x = snowVertices.getX(i), z = snowVertices.getZ(i);
    let warmth = 0;
    for (const [lx, lz] of lampSites) {
      const d2 = (lx - x) ** 2 + (lz - z) ** 2;
      warmth += Math.max(0, 1 - d2 / 25) ** 2;
    }
    const edge = Math.min(1, Math.max(Math.abs(x) - 8, Math.abs(z - 6) - 5.6, 0));
    const shade = 0.7 + 0.3 * edge;
    snowColors[i * 3] = (0.56 + 1.55 * warmth) * shade;
    snowColors[i * 3 + 1] = (0.65 + 0.65 * warmth) * shade;
    snowColors[i * 3 + 2] = (0.82 + 0.14 * warmth) * shade;
  }
  groundGeo.setAttribute('color', new THREE.BufferAttribute(snowColors, 3));
  const ground = new THREE.Mesh(groundGeo, new THREE.MeshStandardMaterial({ map: snowGround(14, 12), vertexColors: true, roughness: 0.9 }));
  ground.receiveShadow = true;
  scene.add(ground);

  // Washington Monument: tall obelisk, lit
  const monu = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.2, 26, 4), mat(0xd8dce6));
  shaft.position.y = 13;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(1.35, 2.4, 4), mat(0xc8ccd8));
  tip.position.y = 27.2;
  monu.add(shaft, tip);
  monu.position.set(-26, 0, -20);
  monu.rotation.y = Math.PI / 4;
  scene.add(monu);
  for (const side of [-1, 1]) {
    for (const delta of [-0.29, 0.29]) {
      box(0x353d51, -26 + delta, 25.3, -20 + side * 1.02, 0.25, 0.4, 0.08);
      box(0x353d51, -26 + side * 1.02, 25.3, -20 + delta, 0.08, 0.4, 0.25);
    }
  }
  box(0xb9bed4, -26, 0.17, -20, 4.45, 0.34, 4.45);
  // monument spotlights
  const monuGlow = new THREE.PointLight(0xfff0c8, 13, 34);
  monuGlow.position.set(-24, 4, -18);
  scene.add(monuGlow);

  // Eastward view across the Mall, with the Capitol drum, colonnades and lantern.
  box(0xb9c6df, 31, 2.6, -32, 23, 5.2, 6);
  for (let row = 0; row < 2; row++) {
    for (let x = 21; x <= 41; x += 1.25) {
      glowBox(0xffdeb0, x, 1.25 + row * 2.3, -28.94, 0.54, 1.24, 0.14);
    }
  }
  for (let x = 20; x <= 42; x += 1.1) column(0xe5e5ed, x, 2.55, -28.45, 0.16, 5.1, 0.16);
  box(0xe4e9f5, 31, 5.3, -31, 24, 0.45, 6.4);
  column(0x7d899f, 31, 6.8, -31.5, 2.64, 3, 2.64);
  for (let i = 0; i < 28; i++) {
    const angle = i * Math.PI / 14;
    column(0xe5e5ed, 31 + Math.cos(angle) * 2.9, 6.9, -31.5 + Math.sin(angle) * 2.9, 0.15, 3, 0.15);
  }
  column(0xf0ebdf, 31, 8.4, -31.5, 3.25, 0.38, 3.25);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2.95, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xdfe4ee));
  dome.scale.y = 1.14;
  dome.position.set(31, 8.55, -31.5);
  scene.add(dome);
  column(0xe4e9f5, 31, 12.5, -31.5, 0.56, 1.45, 0.56);
  column(0xb0b8cb, 31, 13.25, -31.5, 0.78, 0.25, 0.78);
  fir(0x405663, 31, 13.95, -31.5, 0.34, 1.35, 0.34);

  // National Christmas Tree. Follow the scalloped edges with spiralling lights.
  const treeLights = [], treeColors = [];
  const palette = [0xffdf8a, 0xff4354, 0xffffdc, 0x5cedf5, 0xffcb51];
  const branchColors = [0x144435, 0x1c5139, 0x226045];
  column(0x512b19, 6, 0.7, -14, 0.37, 1.4, 0.37);
  for (let layer = 0; layer < 9; layer++) {
    const r = 2.38 - layer * 0.22;
    const bottom = 0.68 + layer * 0.78;
    fir(branchColors[layer % 3], 6, bottom + 1.16, -14, r, 2.32, r);
    const count = Math.ceil(30 * r);
    for (let i = 0; i < count; i++) {
      const angle = 2 * Math.PI * i / count + layer;
      const dip = 0.22 + 0.18 * Math.sin(angle * 5);
      const radius = r * (1 - dip / 2.32) + 0.03;
      const x = 6 + radius * Math.cos(angle), z = -14 + radius * Math.sin(angle);
      const color = palette[i % palette.length];
      treeLights.push(x, bottom + dip, z);
      new THREE.Color(color).multiplyScalar(2.1).toArray(treeColors, treeColors.length);
      if (i % 5 === 0) bulb(color, x, bottom + dip - 0.06, z, 0.073, 0.089, 0.073);
    }
  }
  const lightGeometry = new THREE.BufferGeometry();
  lightGeometry.setAttribute('position', new THREE.Float32BufferAttribute(treeLights, 3));
  lightGeometry.setAttribute('color', new THREE.Float32BufferAttribute(treeColors, 3));
  const treeBulbs = new THREE.Points(lightGeometry, new THREE.PointsMaterial({
    vertexColors: true, map: snowSprite(), size: 0.21, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  scene.add(treeBulbs);
  const starOutline = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5;
    const r = i % 2 ? 0.28 : 0.68;
    if (!i) starOutline.moveTo(0, r);
    else starOutline.lineTo(Math.sin(a) * r, Math.cos(a) * r);
  }
  starOutline.closePath();
  const star = new THREE.Mesh(new THREE.ExtrudeGeometry(starOutline, { depth: 0.1, bevelSize: 0.035, bevelThickness: 0.04, bevelSegments: 1 }),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd65a).multiplyScalar(2.2) }));
  star.position.set(6, 9.62, -14);
  scene.add(star);
  // the real National Christmas Tree has a model train village circling its base
  const trainG = new THREE.Group();
  const trackRing = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.05, 6, 40), new THREE.MeshLambertMaterial({ color: 0x6a5a4a }));
  trackRing.rotation.x = Math.PI / 2;
  trackRing.position.y = 0.06;
  trainG.add(trackRing);
  const trainCars = [];
  const carCols = [0xc03030, 0x3060c0, 0x30a050, 0xd0a030];
  for (let ci = 0; ci < 4; ci++) {
    const car = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.2), new THREE.MeshLambertMaterial({ color: carCols[ci] }));
    body.position.y = 0.2;
    car.add(body);
    if (ci === 0) {
      const cab = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.18), new THREE.MeshLambertMaterial({ color: 0x282828 }));
      cab.position.set(-0.08, 0.36, 0);
      car.add(cab);
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.12, 6), new THREE.MeshLambertMaterial({ color: 0x181818 }));
      stack.position.set(0.1, 0.36, 0);
      car.add(stack);
    }
    trainG.add(car);
    trainCars.push(car);
  }
  trainG.position.set(6, 0, -14);
  scene.add(trainG);
  // the Pathway of Peace — the real National tree is ringed by 56 smaller state/territory trees
  for (let i = 0; i < 14; i++) {
    const angle = i * Math.PI / 7;
    const x = 6 + Math.cos(angle) * 6.5, z = -14 + Math.sin(angle) * 6.5;
    const size = 0.85 + (i % 3) * 0.12;
    for (let k = 0; k < 2; k++) {
      const r = (0.56 - k * 0.14) * size;
      fir(branchColors[(i + k) % 3], x, (0.86 + k * 0.59) * size, z, r, 1.25 * size, r);
    }
    bulb(0xffdb8f, x, 2.08 * size, z, 0.08, 0.08, 0.08);
    dcBounds.push({ minX: x - 0.4, maxX: x + 0.4, minZ: z - 0.4, maxZ: z + 0.4 });
  }
  let trainTheta = 0;
  const treeGlow = new THREE.PointLight(0xffe8b0, 9, 17);
  treeGlow.position.set(6, 4, -10.9);
  scene.add(treeGlow);

  // The Sculpture Garden pool freezes into an oval. Leave a gate facing
  // the tree and another by Mark and Kylie.
  const opening = Math.asin(2/rinkX);
  for (const side of [-1,1]) {
    const arc = (Math.PI - 2*opening)/40;
    for (let i=0;i<40;i++) {
      const a = opening+(i+.5)*arc;
      const x = side*rinkX*Math.sin(a), z = 6+rinkZ*Math.cos(a);
      const dx = side*rinkX*Math.cos(a)*arc, dz = -rinkZ*Math.sin(a)*arc;
      const w = Math.hypot(dx,dz)+.03, yaw = Math.atan2(-dz,dx);
      box(0x244539,x,.36,z,w,.71,.16,yaw);
      box(0x9a7641,x,.12,z,w,.09,.18,yaw);
      box(0xe0e4ec,x,.73,z,w,.05,.22,yaw);
      bulb(0xffd391,x,.79,z,.046,.046,.046);
      const hw = .09+Math.abs(dx)/2, hd = .09+Math.abs(dz)/2;
      dcBounds.push({minX:x-hw,maxX:x+hw,minZ:z-hd,maxZ:z+hd});
    }
    for (const z of [.47,11.53]) {
      box(0x193830,side*2,.53,z,.22,1.06,.36);
      bulb(0xffda8c,side*2,1.18,z,.14,.14,.14);
    }
  }

  // Glass-fronted pavilion, copper roof and winter tree line.
  const pavilion = 0x25483e;
  box(pavilion,-9,1.71,-7,10,3.42,4.5);
  dcBounds.push({minX:-14,maxX:-4,minZ:-9.25,maxZ:-4.75,tall:true});
  for (let i=0;i<14;i++) {
    const x=-13.55+i*.7;
    glowBox(i%3 ? 0xffd393 : 0xedd9b7,x,1.83,-4.72,.61,2.46,.06);
    box(pavilion,x,2.59,-4.65,.7,.067,.06);
    box(pavilion,x,1.14,-4.65,.7,.054,.06);
    bulb(0xffc45d,x,3.24,-4.33,.052,.063,.052);
  }
  for(let i=0;i<15;i++) {
    box(i===14 ? 0xdce7ec : 0x35645d,-9,3.4+i*.08,-7,11-i*.29,.086,5.46-i*.31);
  }
  for (let i=0;i<26;i++) {
    const x = i<16 ? -28+i*3.5 : (i%2 ? 17 : -17);
    const z = i<16 ? -24 : (i-16)*3-7;
    const h=4+Math.sin(i*4.7);
    column(0x362d30,x,h/2,z,.14,h,.22);
    dcBounds.push({minX:x-.2,maxX:x+.2,minZ:z-.2,maxZ:z+.2});
    for(let j=0;j<7;j++) {
      const a=j*2.4+i, y=h-.94+j*.15;
      const length=2+j%3*.68;
      const dx=Math.sin(a), dz=Math.cos(a);
      column(0x43373b,x+dx*length*.295,y+length*.405,z+dz*length*.295,.031,length,.108,a,.63);
      for(const sign of [-1,1]) {
        column(0x43373b,x+dx*length*.59+.42*Math.sin(a+sign),y+length*.81+.77,
          z+dz*length*.59+.42*Math.cos(a+sign),.014,1.78,.054,a+sign,.49);
      }
    }
  }

  // snow
  const snowCount = window.__lowPower ? 400 : 760;
  const snowGeo = new THREE.BufferGeometry();
  const snowPos = new Float32Array(snowCount * 3);
  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = (Math.random() - 0.5) * 90;
    snowPos[i * 3 + 1] = Math.random() * 16;
    snowPos[i * 3 + 2] = (Math.random() - 0.5) * 70;
  }
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.16, map: snowSprite(), transparent: true, opacity: 0.9, depthWrite: false }));
  scene.add(snow);


  // Frosted edges, scuffs and broken reflections of the rail lights.
  const iceCanvas = document.createElement('canvas');
  iceCanvas.width = 768; iceCanvas.height = 528;
  const ic = iceCanvas.getContext('2d');
  const iceG = ic.createRadialGradient(360, 270, 45, 384, 264, 480);
  iceG.addColorStop(0, '#d9efff'); iceG.addColorStop(1, '#769ebc');
  ic.fillStyle = iceG; ic.fillRect(0, 0, 768, 528);
  for (let i = 0; i < 500; i++) {
    ic.strokeStyle = i % 2 ? '#ffffff52' : '#82a9cb33';
    ic.lineWidth = 0.5 + Math.random();
    const x = Math.random() * 768, y = Math.random() * 528;
    ic.beginPath();
    ic.ellipse(x, y, 25 + Math.random() * 135, 24 + Math.random() * 55, i, 0, 1.3);
    ic.stroke();
  }
  for (let i = 0; i < 32; i++) {
    if (i >= 12 && i < 20) continue;
    for (let j = 0; j < 25; j++) {
      ic.fillStyle = i % 3 ? '#fff0b65a' : '#ffa0a546';
      const y = Math.random() ** 2 * 110;
      const x = i * 24 + Math.random() * 12;
      ic.fillRect(x, y, 9, 2);
      ic.fillRect(x, 528 - y, 9, 2);
    }
  }
  ic.strokeStyle = '#ffffff69';
  ic.lineWidth = 6;
  ic.strokeRect(6, 6, 756, 516);
  ic.beginPath(); ic.arc(384, 264, 94, 0, Math.PI * 2); ic.stroke();
  const iceTex = new THREE.CanvasTexture(iceCanvas);
  iceTex.colorSpace = THREE.SRGBColorSpace;
  iceTex.name = 'frost';
  const rink = new THREE.Mesh(new THREE.CylinderGeometry(1,1,.06,96).scale(rinkX,1,rinkZ),
    new THREE.MeshPhysicalMaterial({ map: iceTex, roughness: .23, ior: 1.31 }));
  rink.position.set(0, 0, 6);
  reflectWater(rink, .03);
  rink.receiveShadow = true;
  scene.add(rink);

  for (const [x, z] of lampSites) {
    column(0x1d2632, x, 1.7, z, 0.072, 3.4, 0.072);
    column(0x203039, x, 0.38, z, 0.17, 0.76, 0.17);
    for (const y of [0.14, 0.74, 3.3]) column(0xb38a51, x, y, z, 0.2, 0.09, 0.2);
    glowBox(0xffd695, x, 3.63, z, 0.35, 0.53, 0.35);
    for (const dx of [-0.19, 0.19]) {
      for (const dz of [-0.19, 0.19]) box(0x253039, x + dx, 3.63, z + dz, 0.04, 0.6, 0.04);
    }
    fir(0x223341, x, 4.05, z, 0.41, 0.39, 0.41);
    fir(0xf1f7ff, x, 4.15, z, 0.31, 0.3, 0.31);
    dcBounds.push({ minX: x - 0.13, maxX: x + 0.13, minZ: z - 0.13, maxZ: z + 0.13 });
  }

  // A continuous low fence around the walkable lawn, backed by lit city blocks.
  for (const side of [-1, 1]) {
    const x = side * 32, z = side * 26;
    dcBounds.push({ minX: x - 0.33, maxX: x + 0.33, minZ: -27, maxZ: 27 });
    dcBounds.push({ minX: -33, maxX: 33, minZ: z - 0.33, maxZ: z + 0.33 });
    for (const y of [0.35, 0.82]) {
      box(0x2c3440, x, y, 0, 0.12, 0.09, 52);
      box(0x2c3440, 0, y, z, 64, 0.09, 0.12);
    }
    for (let i = -32; i <= 32; i += 2) {
      box(0x283440, i, 0.5, z, 0.12, 1, 0.12);
      if (Math.abs(i) < 26) box(0x283440, x, 0.5, i, 0.12, 1, 0.12);
    }
    for (let i = -5; i <= 5; i++) {
      const height = 4 + ((i + 5) * 13 % 8);
      const front = side * (40 + (i % 3) * 2);
      box(0x20283e, i * 8, height / 2, front, 7.7, height, 7);
      box(0x17223a, side * 44, height / 2, i * 8, 6, height, 8);
      for (let j = 1; j < height - 0.6; j += 1.3) {
        for (let k = -3; k <= 3; k++) {
          if (Math.random() > 0.38) continue;
          const tint = Math.random() < 0.5 ? 0x7689af : 0xe4bb85;
          litWindow(tint, i * 8 + k, j, front - side * 3.56, 0.59, 0.63, 1, side > 0 ? Math.PI : 0);
          litWindow(tint, side * 40.94, j, i * 8 + k, 0.59, 0.63, 1, -side * Math.PI / 2);
        }
      }
    }
  }

  // hot cocoa stall near the rink
  const stall = new THREE.Group();
  const stallBody = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.1, 1.2), mat(0x6a4a2e));
  stallBody.position.y = 0.55;
  stall.add(stallBody);
  const awning = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.08, 1.5), mat(0xc04040));
  awning.position.y = 2.0;
  stall.add(awning);
  for (const px of [-1.2, 1.2]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 6), mat(0x4a3524));
    post.position.set(px, 1.2, 0.5);
    stall.add(post);
  }
  // striped awning edge
  for (let i = 0; i < 6; i++) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 1.5), mat(i % 2 ? 0xe8e0d0 : 0xc04040));
    stripe.position.set(-1.1 + i * 0.44, 1.9, 0);
    stall.add(stripe);
  }
  const stallSign = document.createElement('canvas');
  stallSign.width = 256; stallSign.height = 64;
  const ssc = stallSign.getContext('2d');
  ssc.fillStyle = '#3a2a1a'; ssc.fillRect(0, 0, 256, 64);
  ssc.fillStyle = '#ffe0a8'; ssc.font = 'bold 34px Georgia'; ssc.textAlign = 'center';
  ssc.fillText('HOT COCOA', 128, 44);
  const ssTex = new THREE.CanvasTexture(stallSign);
  ssTex.colorSpace = THREE.SRGBColorSpace;
  const signMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.45), new THREE.MeshBasicMaterial({ map: ssTex }));
  signMesh.position.set(0, 1.55, 0.62);
  stall.add(signMesh);
  // mugs on the counter
  for (let i = 0; i < 3; i++) {
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.1, 8), mat(0xc05050));
    mug.position.set(-0.6 + i * 0.5, 1.15, 0.3);
    stall.add(mug);
  }
  box(0xeaeefa, -12, 2.09, 8, 1.54, 0.08, 2.75);
  for (let i = -5; i <= 5; i++) {
    box(i % 2 ? 0x966138 : 0x785035, -11.38, 0.55, 8 + i * 0.21, 0.05, 1.04, 0.19);
    bulb(0xffca70, -11.22, 1.81, 8 + i * 0.24, 0.045, 0.06, 0.045);
  }
  const stallLight = new THREE.PointLight(0xffb770, 5, 5);
  stallLight.position.set(-10.9, 1.75, 8);
  scene.add(stallLight);
  stall.position.set(-12, 0, 8);
  stall.rotation.y = Math.PI / 2;
  scene.add(stall);

  // benches around the rink
  for (const [bx, bz, rot] of [[-10, 4, Math.PI / 2], [10, 8, -Math.PI / 2]]) {
    const bench = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 0.45), mat(0x5a4030));
    seat.position.y = 0.45;
    bench.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.5, 0.08), mat(0x5a4030));
    back.position.set(0, 0.75, -0.2);
    bench.add(back);
    for (const lx of [-0.7, 0.7]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.45, 0.4), mat(0x3a2a20));
      leg.position.set(lx, 0.22, 0);
      bench.add(leg);
    }
    bench.position.set(bx, 0, bz);
    bench.rotation.y = rot;
    scene.add(bench);
    dcBounds.push({ minX: bx - 0.32, maxX: bx + 0.32, minZ: bz - 0.9, maxZ: bz + 0.9 });
  }

  // Spectators and a skater making laps.
  const spectators = [];
  const specLooks = [
    { top: 0xa04040, bottom: 0x2c2c34, skin: 0xe8c098, hair: 0x3a2a1a, hairStyle: 'long' },
    { top: 0x3a5a8a, bottom: 0x2c3a55, skin: 0x8a5a3a, hair: 0x111111, hairStyle: 'short' },
    { top: 0xd0a040, bottom: 0x3a3a44, skin: 0xd8a878, hair: 0x5a3a1a, hairStyle: 'curly' },
  ];
  specLooks.forEach((look, i) => {
    const sp = makePerson(look);
    sp.group.position.set([-8.8, -3.7, 7.1][i], 0, 12.8 + (i % 2));
    sp.group.rotation.y = Math.PI;
    scene.add(sp.group);
    spectators.push(sp);
  });
  const skater = makePerson({ top: 0xd07ac0, bottom: 0x2c2c34, skin: 0xe8c098, hair: 0x2a1a12, hairStyle: 'bun' });
  scene.add(skater.group);
  skateBlades(skater);
  const skaters = [skater];
  for (const top of (window.__lowPower ? [0xc64933] : [0xc64933,0x2a6389,0xe7bc58])) {
    const guest = makePerson({top,bottom:0x212537,hair:0x522e1d,hairStyle:'short',jacket:true});
    skateBlades(guest);
    scene.add(guest.group);
    skaters.push(guest);
  }
  const laps = skaters.map((guest,i) => lapSkater(guest,i,skaters.length));
  const chatter = makeChatter(scene, [...spectators, skater], ['⛸','❄','🎄','🧣','📸']);

  // Festive wreaths flank each gate, clear of the skating path.
  for (const side of [-1,1]) {
    for (const x of [-7, -4, 4, 7]) {
      const z = 6+side*rinkZ*Math.sqrt(1-(x/rinkX)**2);
      const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.07, 6, 14), mat(0x21633d));
      const front = z + side*.24;
      wreath.rotation.y=Math.atan2(x/rinkX**2,(z-6)/rinkZ**2);
      wreath.position.set(x, 0.44, front);
      scene.add(wreath);
      box(0xb52238, x, 0.59, front, 0.19, 0.12, 0.19);
    }
  }

  // characters
  const christian = makePerson({ photo: faces.christian, top: 0x5a6b42, bottom: 0x3a3a44, hair: 0x6a4a2e, hairStyle: 'short', jacket: true, skin: 0xe0b088, ...playerIdentity(faces) });
  christian.group.position.set(0, 0, 16);
  // The first straight push should carry through the opening between the lamps.
  christian.group.rotation.y = Math.PI;
  window.__playerFacing = christian.group.rotation.y;
  scene.add(christian.group);

  const stacy = makePerson({ outfit: 'dress', photo: faces.stacy, top: 0x4a7a52, bottom: 0x2c2c34, hair: 0x2e1e14, hairStyle: 'long', skin: 0xe8c098, name: 'Stacy', });
  stacy.group.position.set(-2.2, 0, 16.8);
  scene.add(stacy.group);

  const mark = makePerson({ photo: faces.mark, top: 0x3a5a8a, bottom: 0x2c3a55, hair: 0xc8a060, hairStyle: 'short', skin: 0xe8c098, name: 'Mark', });
  mark.group.position.set(3, 0, 12.55);
  scene.add(mark.group);
  const kylie = makePerson({ outfit: 'dress', photo: faces.kylie, top: 0x5a7ab0, bottom: 0x4a3a30, hair: 0xd8b878, hairStyle: 'long', skin: 0xe8c8a8, name: 'Kylie', });
  kylie.group.position.set(5.0, 0, 12.4);
  scene.add(kylie.group);
  const olivia = makePerson({ outfit: 'dress', photo: faces.olivia, top: 0x222226, bottom: 0x222226, hair: 0x16100e, hairStyle: 'long', skin: 0xe8c098, name: 'Olivia', });
  olivia.group.position.set(-4, 0, 5);
  skateBlades(olivia);
  scene.add(olivia.group);

  const followCam = new FollowCam(camera);
  followCam.snap(christian.group.position, christian.group.rotation.y);
  dcBounds.push(
    { minX: -28.3, maxX: -23.7, minZ: -22.3, maxZ: -17.7, tall: true },
    { minX: 3.6, maxX: 8.4, minZ: -16.4, maxZ: -11.6, tall: true },
    { minX: -12.7, maxX: -11.3, minZ: 6.7, maxZ: 9.3 },
    { minX: -5.96, maxX: -5.04, minZ: 14.04, maxZ: 14.96 },
  );
  const player = new PlayerController(christian, input, dcBounds);
  const blades = skateBlades(christian);
  const skate = iceMotion(player,scene,blades);
  const interactions = new Interactions(scene);
  const guide = new GuideMarker(scene);

  let phase = 'arrive';
  let disposed = false;
  let fireworks = null;
  const finaleCamera = new THREE.Vector3(4.8, 2.75, 12.5);
  const finaleTarget = new THREE.Vector3(-15, 7.5, -16);

  // the full moon — Olivia's deadline, hanging over the monument all night
  const fullMoon = new THREE.Mesh(new THREE.CircleGeometry(1.6, 24), new THREE.MeshBasicMaterial({ color: 0xf4eed8 }));
  fullMoon.position.set(-18, 16, -30);
  fullMoon.lookAt(0, 1, 5);
  scene.add(fullMoon);
  const moonHalo = new THREE.Mesh(new THREE.CircleGeometry(2.6, 24), new THREE.MeshBasicMaterial({ color: 0xd8d0b0, transparent: true, opacity: 0.22 }));
  moonHalo.position.copy(fullMoon.position);
  moonHalo.position.z -= 0.1;
  moonHalo.lookAt(0, 1, 5);
  scene.add(moonHalo);


  interactions.add({
    pos: new THREE.Vector3(2.5, 0, 12), radius: 3, label: 'Mark & Kylie', once: true,
    // guide is set below
    action: async () => {
      player.frozen = true;
      await dialogue.play([
        { speaker: 'Mark', text: 'Hey guys!' },
        { speaker: 'Kylie ❤️', text: 'Let’s go ice-skating! We heard you’ve had a long day and have a lot to catch up on.' },
        { speaker: 'Christian', text: 'You have NO idea. Airports, sushi, two Olivias, a basement guy…' },
        { speaker: 'Mark', text: '…two WHAT?' },
        { speaker: 'Christian', text: 'On the ice. I’ll tell you on the ice.' },
      ]);
      if (disposed) return;
      setObjective(`Enter between the gold lamps · ${actionKey} to skate`);
      rinkInt.hidden = false;
      guide.setTarget(0, 11.7);
      player.frozen = false;
    },
  });

  // crystal delivery payoff — if you found all 5 in columbia, the full moon moment happens
  if (localStorage.getItem('cp-crystals')) {
    interactions.add({
      pos: new THREE.Vector3(-4, 0, 5), radius: 2.4, label: 'Give Olivia the crystals', once: true,
      action: async () => {
        player.frozen = true;
        await dialogue.play([
          { speaker: 'Christian', text: 'Before anything — these are yours. All five. The house was… thorough.' },
          { speaker: 'Olivia', text: 'YOU FOUND THEM. Okay. Okay!! The full moon is TONIGHT and you actually came through —' },
          { speaker: 'Olivia', text: 'Wait. Did anything weird happen while you were looking? Did you run into… anyone?' },
          { speaker: 'Christian', text: 'You mean the other one? Yeah. She says she never loses anything.' },
          { speaker: 'Olivia', text: '…she would say that. Anyway. Under a full moon, crystals charged, owe you one. Big one.' },
        ]);
        if (disposed) return;
        if (window.__sfxBuzz) window.__sfxBuzz();
        // moonlight flare — the crystals catch the moon
        const moonFlare = new THREE.PointLight(0x9060ff, 6, 14);
        moonFlare.position.set(-4, 2, 5);
        scene.add(moonFlare);
        setTimeout(() => moonFlare.removeFromParent(), 2600);
        player.frozen = false;
      },
    });
  }
  // ice-skating finale: free skating on the rink, faster and slidey, Olivia joins
  const rinkInt = interactions.add({
    pos: new THREE.Vector3(0, 0, 6), radius: 6.15, label: 'Skate!',
    action: async () => {
      phase = 'skating';
      guide.setTarget(0, 6);
      rinkInt.hidden = true;
      player.frozen = true;
      await dialogue.play([
        { speaker: 'Olivia', text: 'Christian! You made it! — yes, THAT Olivia. The real one. Probably.' },
      ]);
      if (disposed) return;
      setObjective('Release to glide · Steer back to brake · Meet in the center or leave through either gate');
      centerInt.hidden = false;
      player.frozen = false;
    },
  });
  rinkInt.hidden = true;

  const centerInt = interactions.add({
    pos: new THREE.Vector3(0, 0, 6), radius: 2, label: 'End the night',
    action: async () => {
      player.frozen = true;
      const answer = await choice(['End the night', 'Keep skating']);
      if (disposed) return;
      input.clear();
      if (answer !== 0) {
        player.frozen = false;
        return;
      }
      phase = 'finale';
      centerInt.hidden = true;
      clearObjective();
      try { localStorage.setItem('cp-done-dc', '1'); } catch {}
      guide.clear();
      // fireworks over the monument — the night earns its finale
      const fwGeo = new THREE.BufferGeometry();
      const FW_N = 400;
      const fwPos = new Float32Array(FW_N * 3);
      const fwVel = new Float32Array(FW_N * 3);
      const life = new Float32Array(FW_N);
      const colors = new Float32Array(FW_N * 3);
      fwGeo.setAttribute('position', new THREE.BufferAttribute(fwPos, 3));
      fwGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      const fwMat = new THREE.PointsMaterial({ map: snowSprite(), vertexColors: true, size: 0.4, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
      const fw = new THREE.Points(fwGeo, fwMat);
      fw.frustumCulled = false;
      scene.add(fw);
      const shades = [0xffd070, 0xff6575, 0x5ef7ee, 0xeea4ff].map(c => new THREE.Color(c).multiplyScalar(2.5));
      for (let i = 0; i < FW_N; i++) fwPos[i * 3 + 1] = -50;
      let next = 0, tint = 0;
      fireworks = dt => {
        next -= dt;
        if (next <= 0) {
          const x = -20 + Math.random() * 10, y = 11 + Math.random() * 5;
          const color = shades[tint++ % shades.length];
          let placed = 0;
          for (let i = 0; i < FW_N && placed < 80; i++) {
            if (life[i] > 0) continue;
            const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
            const sp = 3.2 + Math.random() * 2.6;
            const j = i * 3;
            fwVel[j] = Math.sin(ph) * Math.cos(th) * sp;
            fwVel[j + 1] = Math.cos(ph) * sp;
            fwVel[j + 2] = Math.sin(ph) * Math.sin(th) * sp;
            fwPos[j] = x; fwPos[j + 1] = y; fwPos[j + 2] = -16;
            color.toArray(colors, j);
            life[i] = 1.4 + Math.random() * 0.7;
            placed++;
          }
          next = 0.62 + Math.random() * 0.55;
          fwGeo.attributes.color.needsUpdate = true;
        }
        for (let i = 0; i < FW_N; i++) {
          if (life[i] <= 0) continue;
          life[i] -= dt;
          const j = i * 3;
          fwVel[j + 1] -= 4.5 * dt;
          fwPos[j] += fwVel[j] * dt;
          fwPos[j + 1] += fwVel[j + 1] * dt;
          fwPos[j + 2] += fwVel[j + 2] * dt;
          if (life[i] <= 0) fwPos[j + 1] = -50;
        }
        fwGeo.attributes.position.needsUpdate = true;
      };
      await dialogue.play([
        { speaker: 'Mark', text: 'Same time next year?' },
        { speaker: 'Kylie ❤️', text: 'Same time every year. This is the whole point.' },
        { speaker: 'Stacy', text: 'Carty Party — a MoCo holiday. Wouldn’t miss it.' },
        { speaker: 'Christian', text: 'Wouldn’t trade it. Not even for a warm basement.' },
        { speaker: '— fin —', text: 'Thanks for playing Carty Party: A MoCo Holiday. See you at the swap.' },
      ]);
      if (disposed) return;
      // credits overlay
      const fin = document.createElement('div');
      fin.style.cssText = 'position:fixed;inset:0;background:rgba(8,10,20,.9);z-index:1100;overflow:auto;touch-action:pan-y;display:flex;flex-direction:column;align-items:center;justify-content:safe center;color:#f5ead1;font-family:Georgia;text-align:center;gap:10px;padding:20px';
      const inv2 = inventory();
      const collects = `<div style="margin-top:14px;font-size:13.5px;opacity:.75">Collected on the way<br>${inv2.cameras} vintage cameras · ${inv2.records} vinyl records</div>`;
      fin.innerHTML = '<div style="font-size:44px;color:#e8b64c">Carty Party</div><div style="font-size:22px;font-style:italic">A MoCo Holiday</div><div style="margin-top:24px;font-size:15px;opacity:.8;line-height:1.9">starring Christian, Stacy, Olivia, Olivia, Tre, Kylie ❤️, Mark & Jim<br>Yo Yogi’s closes at 9. The swap is forever.<br><br>made with love, in Montgomery County</div>' + collects;
      fin.classList.add('scene-dom-extra');
      document.body.appendChild(fin);
      const againBtn = document.createElement('button');
      againBtn.textContent = 'back to the menu';
      againBtn.style.cssText = 'margin-top:26px;background:#e8b64c;color:#1a1408;border:none;border-radius:22px;padding:10px 26px;font-family:Georgia;font-size:16px;cursor:pointer';
      againBtn.onclick = () => window.location.assign(window.location.pathname);
      fin.appendChild(againBtn);
      const exploreBtn = document.createElement('button');
      exploreBtn.textContent = 'Keep exploring';
      exploreBtn.style.cssText = 'margin-top:10px;background:transparent;color:#e8b64c;border:1.5px solid #e8b64c;border-radius:22px;padding:10px 26px;font-family:Georgia;font-size:16px;cursor:pointer';
      exploreBtn.onclick = () => {
        fin.remove();
        fireworks = null;
        fw.visible = false;
        phase = 'explore';
        input.clear();
        input.camDX = input.camDY = 0;
        followCam.snap(christian.group.position, christian.group.rotation.y);
        setObjective('Explore DC · Visit the tree or grab a hot cocoa');
        player.frozen = false;
        if (window.__showMap) window.__showMap();
      };
      fin.appendChild(exploreBtn);
      for (const child of fin.children) child.style.flexShrink = '0';
    },
  });
  centerInt.hidden = true;

  setObjective('Meet Mark and Kylie at the rink entrance.');


  // collectibles: vintage cameras for Stacy + vinyl records
  const pickups = new Pickups(scene);
  const inv = inventory();
  pickups.add(makeCameraMesh(), -12, 10, 'camera--12-10', (id) => { inv.cameras++; showObjective((id.startsWith('camera') ? '📷 vintage camera for Stacy!' : '🎵 vinyl record — new sound unlocked!') + ' (' + inv.cameras + ')', 2500); });
  pickups.add(makeCameraMesh(), 12, -4, 'camera-12--4', (id) => { inv.cameras++; showObjective((id.startsWith('camera') ? '📷 vintage camera for Stacy!' : '🎵 vinyl record — new sound unlocked!') + ' (' + inv.cameras + ')', 2500); });
  pickups.add(makeRecordMesh(), -6, 14, 'record--6-14', (id) => { inv.records++; showObjective((id.startsWith('camera') ? '📷 vintage camera for Stacy!' : '🎵 vinyl record — new sound unlocked!') + ' (' + inv.records + ')', 2500); });
  pickups.add(makeRecordMesh(), 7, -10, 'record-7--10', (id) => { inv.records++; showObjective((id.startsWith('camera') ? '📷 vintage camera for Stacy!' : '🎵 vinyl record — new sound unlocked!') + ' (' + inv.records + ')', 2500); });

  guide.setTarget(2.5, 12);

  // hot cocoa at the stall — pure holiday
  interactions.add({
    pos: new THREE.Vector3(-22, 0, -16), radius: 4, label: 'Gaze at the monument',
    action: async () => {
      await dialogue.play([
        { speaker: 'Christian', text: 'Five hundred feet of marble lit up against the snow. This city does know how to do a skyline.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-5.5, 0, 14.5), radius: 2.4, label: 'Check the snowman',
    action: async () => {
      await dialogue.play([
        { speaker: 'Christian', text: 'Respectable carrot work. Whoever built this has built snowmen before.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(9.5, 0, 11), radius: 2.6, label: 'Watch the skaters',
    action: async () => {
      await dialogue.play([
        { speaker: 'Christian', text: 'Some of these people are genuinely good. I will not be one of them.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-12, 0, 8), radius: 2.4, label: 'Hot cocoa',
    action: async () => {
      player.frozen = true;
      await dialogue.play([
        { speaker: 'Christian', text: 'One cocoa, extra marshmallows. It\'s freezing out here.' },
        { speaker: 'Stacy', text: 'This is the best part of winter in DC and I will not be taking questions.' },
      ]);
      showObjective('☕ cocoa acquired. Holiday spirit +10.', 2500);
      player.frozen = false;
    },
  });

  // snowman in the plaza foreground + snow piles for ground interest
  const snowman = new THREE.Group();
  const sm1 = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), mat(0xf4f6f8));
  sm1.position.y = 0.55;
  const sm2 = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 10), mat(0xf4f6f8));
  sm2.position.y = 1.3;
  const sm3 = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), mat(0xf4f6f8));
  sm3.position.y = 1.85;
  snowman.add(sm1, sm2, sm3);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.25, 8), mat(0xe07a20));
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 1.87, 0.32);
  snowman.add(nose);
  for (const ex of [-0.09, 0.09]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), mat(0x1a1a1a));
    eye.position.set(ex, 1.95, 0.24);
    snowman.add(eye);
  }
  const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.22, 10), mat(0x222226));
  hat.position.y = 2.12;
  snowman.add(hat);
  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.03, 10), mat(0x222226));
  hatBrim.position.y = 2.02;
  snowman.add(hatBrim);
  snowman.position.set(-5.5, 0, 14.5);
  snowman.rotation.y = 0.4;
  scene.add(snowman);
  // snow piles along walkway edges
  for (const [px, pz, ps] of [[-8, 16, 1.2], [7.5, 15, 0.9], [3, 18, 1.4], [-2.5, 17.5, 0.8], [10, 12, 1.0], [-11, 13, 1.1]]) {
    const pile = new THREE.Mesh(new THREE.SphereGeometry(ps, 10, 8), mat(0xe8ecf2));
    pile.scale.y = 0.35;
    pile.position.set(px, 0.05, pz);
    scene.add(pile);
  }

  // bench breather flavor interaction
  interactions.add({
    pos: new THREE.Vector3(-10, 0, 4),
    radius: 2.2,
    label: 'Take a breather',
    action: async () => {
      player.frozen = true;
      await dialogue.play([
        { speaker: 'Christian', text: 'Cold night. Warm crowd. Best kind of December.' },
      ]);
      player.frozen = false;
    },
  });

  interactions.add({
    pos: new THREE.Vector3(6, 0, -11),
    radius: 2.8,
    label: 'Photo by the tree',
    action: async () => {
      player.frozen = true;
      await dialogue.play([
        { speaker: 'Stacy', text: 'Everybody squeeze in — Christian, stop blinking this time!' },
        { speaker: 'Christian', text: 'That was ONE time. The flash was in my eyes.' },
      ]);
      player.frozen = false;
    },
  });

  interactions.add({
    pos: new THREE.Vector3(-2, 0, -13),
    radius: 2.4,
    label: 'Read the inscription',
    action: async () => {
      player.frozen = true;
      await dialogue.play([
        { speaker: 'Christian', text: 'Every year I forget how quiet the mall gets in the snow. The whole city holding its breath.' },
      ]);
      player.frozen = false;
    },
  });
  interactions.add({
    pos: new THREE.Vector3(12, 0, 6),
    radius: 2.4,
    label: 'Watch the skaters',
    action: async () => {
      player.frozen = true;
      await dialogue.play([
        { speaker: 'Christian', text: 'Somebody out there is doing a triple salchow. Somebody else is clinging to the wall. No in-between.' },
      ]);
      player.frozen = false;
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-13, 0, 12),
    radius: 2.4,
    label: 'Catch a snowflake',
    action: async () => {
      player.frozen = true;
      await dialogue.play([
        { speaker: 'Christian', text: 'LA does not have this. LA has traffic and vibes. This — this is a proper December.' },
      ]);
      player.frozen = false;
    },
  });

  // snow-capped pines scattered around the park edges — softens the empty foreground
  for (const [px, pz, ps] of [[-11, 16, 1.2], [11.5, 15, 1.0], [-13, 4, 0.9], [13.5, 3, 1.1], [-9, 19, 0.8], [9, 18.5, 1.3]]) {
    column(0x4a3220, px, 0.4 * ps, pz, 0.13 * ps, 0.8 * ps, 0.13 * ps);
    for (let ti = 0; ti < 3; ti++) {
      const r = (1.1 - ti * 0.28) * ps;
      const y = (0.9 + ti * 0.62) * ps;
      fir(0x1e4a2e, px, y, pz, r, 1.1 * ps, r);
      fir(0xeef2f8, px, y + 0.22 * ps, pz, r * 0.7, 0.82 * ps, r * 0.7);
    }
    dcBounds.push({ minX: px - ps * 0.62, maxX: px + ps * 0.62, minZ: pz - ps * 0.62, maxZ: pz + ps * 0.62, tall: true });
  }
  for (const { geometry, material, parts } of batches) {
    const mesh = new THREE.InstancedMesh(geometry, material, parts.length);
    parts.forEach(({ matrix, color }, i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, color);
    });
    scene.add(mesh);
    parts.length = 0;
  }

  const markText = setTimeout(() => phoneText('Mark', 'if you fall on the ice I am legally obligated to laugh first and help second'), 6000);
  const kylieText = setTimeout(() => phoneText('Kylie', 'hot cocoa is on me if you beat me around the rink'), 12500);
  window.__sceneHint = touch ? 'Drag to move · Tap ❄ to throw' : 'WASD — explore · E — interact · F — throw snowball · drag — camera';

  // Fixed pools keep repeated throws and long walks from growing GPU allocations.
  const ballGeo = new THREE.SphereGeometry(0.09, 8, 8);
  const snowMat = mat(0xffffff);
  const patchGeo = new THREE.CircleGeometry(0.22, 8);
  const patchMat = new THREE.MeshBasicMaterial({ color: 0xf4f8ff });
  const snowballs = Array.from({ length: 8 }, () => {
    const ball = new THREE.Mesh(ballGeo, snowMat);
    const patch = new THREE.Mesh(patchGeo, patchMat);
    patch.rotation.x = -Math.PI / 2;
    ball.visible = patch.visible = false;
    scene.add(ball, patch);
    return { ball, patch, velocity: new THREE.Vector3(), time: 0 };
  });
  let nextBall = 0;
  function throwSnowball() {
    if (player.frozen || dialogue.active || disposed) return;
    const sb = snowballs[nextBall];
    nextBall = (nextBall + 1) % snowballs.length;
    const dir = christian.group.rotation.y;
    const x = Math.sin(dir), z = Math.cos(dir);
    sb.ball.position.set(x * 0.5, 1.4, z * 0.5).add(christian.group.position);
    sb.ball.visible = true;
    sb.velocity.set(x * 7, 4.5, z * 7);
  }
  function onSnowKey(e) {
    if (e.code === 'KeyF' && !e.repeat) throwSnowball();
  }
  window.addEventListener('keydown', onSnowKey);
  let snowBtn;
  if (touch) {
    snowBtn = document.createElement('button');
    snowBtn.textContent = '❄';
    snowBtn.setAttribute('aria-label', 'Throw snowball');
    snowBtn.style.cssText = 'position:fixed;right:max(20px,env(safe-area-inset-right));bottom:calc(26px + env(safe-area-inset-bottom));z-index:16;width:52px;height:52px;border-radius:50%;border:2px solid #c8dcff99;background:#141e32bd;color:#fff;font-size:22px;touch-action:manipulation';
    snowBtn.className = 'scene-dom-extra';
    document.body.appendChild(snowBtn);
    snowBtn.onclick = throwSnowball;
  }

  const maxPrints = 72;
  const prints = new THREE.InstancedMesh(new THREE.CircleGeometry(0.075, 8),
    new THREE.MeshBasicMaterial({ color: 0x7790b1, transparent: true, opacity: 0.52, depthWrite: false }), maxPrints);
  prints.count = 0;
  prints.frustumCulled = false;
  prints.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(prints);
  const printAge = new Float32Array(maxPrints);
  const stamp = new THREE.Object3D();
  const lastPrint = christian.group.position.clone();
  let nextPrint = 0;
  const prompt = document.getElementById('interact-prompt');
  const hooks = { interactions, player, christian };
  let lastLabel;
  return {
    update(dt) {
      if (window.__sceneHooks !== hooks) {
        hooks.self = this;
        window.__sceneHooks = hooks;
      }
      if (snowBtn && snowBtn.hidden !== (player.frozen || dialogue.active)) snowBtn.hidden = player.frozen || dialogue.active;
      for (const sb of snowballs) {
        if (sb.patch.visible) {
          sb.time -= dt;
          if (sb.time <= 0) sb.patch.visible = false;
        }
        if (!sb.ball.visible) continue;
        sb.velocity.y -= 12 * dt;
        sb.ball.position.addScaledVector(sb.velocity, dt);
        const pos = sb.ball.position;
        if (pos.y < 0.06) {
          sb.ball.visible = false;
          sb.patch.visible = true;
          sb.patch.position.set(pos.x, 0.04, pos.z);
          sb.time = 8;
          try { sfxSplat(); } catch {}
        }
      }

      const pp = christian.group.position;
      const onIce = onRink(pp);
      for (const blade of blades) blade.visible = onIce;
      player.update(dt,null,onIce ? skate : null);
      if (onIce && player.frozen) christian.animateSkate(0,0,0);
      trainTheta += dt * 0.5;
      for (let ci = 0; ci < 4; ci++) {
        const a = trainTheta - ci * 0.24;
        trainCars[ci].position.set(Math.cos(a) * 2.6, 0, Math.sin(a) * 2.6);
        trainCars[ci].rotation.y = -a - Math.PI / 2;
      }
      if (fireworks) fireworks(dt);
      if (typeof chatter !== 'undefined') chatter.update(dt);
      // ambient cold wind off the potomac
      if (!this._amb) { try { this._amb = positionalLoop({ type: 'noise', freq: 480, x: 0, z: 0, maxDist: 40, gain: 0.05, rate: 3 }); } catch {} }
      if (this._amb) this._amb.update(player.person.group.position.x, player.person.group.position.z);
      const dx = pp.x - lastPrint.x, dz = pp.z - lastPrint.z;
      if (dx * dx + dz * dz > 0.13) {
        if (!onIce && player.grounded) {
          const angle = Math.atan2(dx, dz);
          const lat = nextPrint % 2 ? -0.09 : 0.09;
          stamp.position.set(pp.x + Math.cos(angle) * lat, 0.012, pp.z - Math.sin(angle) * lat);
          stamp.rotation.set(-Math.PI / 2, 0, angle);
          stamp.scale.set(0.7, 1.6, 1);
          stamp.updateMatrix();
          prints.setMatrixAt(nextPrint, stamp.matrix);
          prints.count = Math.min(maxPrints, prints.count + 1);
          prints.instanceMatrix.needsUpdate = true;
          printAge[nextPrint] = 20;
          nextPrint = (nextPrint + 1) % maxPrints;
        }
        lastPrint.copy(pp);
      }
      for (let i = 0; i < prints.count; i++) {
        if (printAge[i] <= 0) continue;
        printAge[i] -= dt;
        if (printAge[i] < 2) {
          prints.getMatrixAt(i, stamp.matrix);
          stamp.matrix.elements[13] -= dt * 0.01;
          prints.setMatrixAt(i, stamp.matrix);
          prints.instanceMatrix.needsUpdate = true;
        }
      }
      pickups.update(dt, christian.group.position);
      for (const skateLap of laps) skateLap(dt,player);
      if (typeof guide !== 'undefined') guide.update(dt, christian.group.position);
      if (phase === 'finale') {
        camera.position.copy(finaleCamera);
        camera.lookAt(finaleTarget);
      } else {
        // Keep reverse steering predictable while gliding through either gate.
        followCam.autoAlign = !onIce && (Math.abs(pp.x)>2.5 || Math.abs(pp.z-6)>7.4);
        followCam.update(dt, pp);
      }

      // Recycle falling flakes in place.
      const pos = snow.geometry.attributes.position;
      for (let i = 0; i < snowCount; i++) {
        pos.array[i * 3 + 1] -= dt * 1.5;
        if (pos.array[i * 3 + 1] < 0) pos.array[i * 3 + 1] = 16;
      }
      pos.needsUpdate = true;

      const t = performance.now() / 1000;
      treeBulbs.material.opacity = 0.82 + 0.15 * Math.sin(t * 3);
      star.rotation.y = t * 0.65;

      // npcs idle
      stacy.animateIdle(t);
      mark.animateIdle(t * 0.93);
      kylie.animateIdle(t * 0.97);
      olivia.animateSkate(t, .07, 0);

      let best = null, bestD = Infinity;
      for (const it of interactions.items) {
        if (it.hidden || (it.once && it.done)) continue;
        const d = pp.distanceToSquared(it.pos);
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
      clearTimeout(markText);
      clearTimeout(kylieText);
      window.removeEventListener('keydown', onSnowKey);
      snowBtn?.remove();
      this._amb?.stop();
      prompt.classList.add('hidden');
      document.getElementById('objective-banner').classList.add('hidden');
    },
  };
}
