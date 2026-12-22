import * as THREE from 'three';
import { sfxChime, positionalLoop } from '../engine/sfx.js';
import { makePerson, playerIdentity } from '../engine/character.js';
import { FollowCam, PlayerController, Interactions, choice, clearObjective, showObjective, setObjective, Pickups, phoneText } from '../engine/core.js';
import { inventory, makeCameraMesh, makeRecordMesh, makeChatter } from '../engine/collectibles.js';
import { surface } from '../engine/finish.js';

// Kylie's last-minute Christmas shopping — Montgomery Mall, dec 23rd, peak
// chaos. Her list has six gifts; the store is a maze; the clock is cruel.
export async function shoppingScene(game) {
  const { scene, camera, input, dialogue, faces } = game;

  scene.background = new THREE.Color(0x554347);
  scene.fog = new THREE.Fog(0x554347, 18, 53);
  scene.add(new THREE.HemisphereLight(0xfff4e6, 0xe0c2ac, 1.48));
  const mat = (color) => new THREE.MeshLambertMaterial({ color });

  // One batch for the shop fittings, one for illuminated trim. The shelf stock
  // and display windows use per-instance colours, including the ribbons.
  const fittings = [], lights = [];
  function box(x, y, z, w, h, depth, color, yaw = 0, batch = fittings) {
    batch.push({ x, y, z, w, h, depth, color, yaw });
  }
  function install(batch, material) {
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), material, batch.length);
    const part = new THREE.Object3D();
    const color = new THREE.Color();
    batch.forEach((b, i) => {
      part.position.set(b.x, b.y, b.z);
      part.scale.set(b.w, b.h, b.depth);
      part.rotation.y = b.yaw;
      part.updateMatrix();
      mesh.setMatrixAt(i, part.matrix);
      mesh.setColorAt(i, color.setHex(b.color));
    });
    scene.add(mesh);
  }

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(34, 22), new THREE.MeshStandardMaterial({
    map: surface('terrazzo_tiles', 7.7, 5), roughness: 0.42,
  }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const brass = 0xd4a662, walnut = 0x633829, pine = 0x15473f, ivory = 0xffead0;
  box(0, 5.6, 0, 34, 0.2, 22, 0xd3c7ae);
  // Frosted atrium lights with recessed frames over the aisles.
  for (const x of [-10.5,-3.5,3.5,10.5]) {
    box(x,5.45,0,5.68,.09,16.4,ivory);
    for(let i=0;i<8;i++) {
      const z = 2*i-7;
      for(const side of [-1,1]) {
        box(x+side*1.3,5.38,z,2.51,.06,1.88,0xbad6e1,0,lights);
      }
      box(x,5.32,z,5.27,.12,.046,brass);
    }
    for (const dx of [-2.62,0,2.62]) box(x+dx,5.31,0,.1,.21,16.16,ivory);
  }
  for (const side of [-1, 1]) {
    box(0, 2.75, side * 11, 34, 5.5, 0.4, 0x8c3940);
    box(side * 17, 2.75, 0, 0.4, 5.5, 22, 0x8c3940);
    for (const [y, h, color] of [[4.65, 1.7, ivory], [3.75, 0.12, brass], [0.14, 0.28, walnut]]) {
      box(0, y, side * 10.8, 33.6, h, 0.16, color);
      box(side * 16.8, y, 0, 0.16, h, 21.6, color);
    }
    for (let x = -15; x <= 15; x += 3) {
      box(x, 4.56, side * 10.69, 0.08, 1.51, 0.12, brass);
    }
  }
  for (let x = -14; x <= 14; x += 7) {
    box(x, 5.43, 0, 0.42, 0.16, 21.6, walnut);
    box(x, 5.34, 0, 0.17, 0.03, 21.5, 0xffe2a8, 0, lights);
  }
  const bounds = [
    { minX: -17, maxX: 17, minZ: -11.4, maxZ: -10.2 }, { minX: -17, maxX: 17, minZ: 10.7, maxZ: 11.4 },
    { minX: -17.4, maxX: -16.2, minZ: -11.4, maxZ: 11.4 }, { minX: 16.2, maxX: 17.4, minZ: -11.4, maxZ: 11.4 },
  ];
  // Waist-high gondolas leave sightlines across the aisles, even on phones.
  const productColors = [0xb33743, pine, 0xe0ad57, 0x2e5677, 0xe3b6ab, 0x763243];
  function shelfUnit(x, z, index) {
    box(x, 0.09, z, 4.48, 0.18, 1.02, 0x382722);
    box(x, 0.8, z, 4.56, 1.36, 0.14, walnut);
    for (const side of [-1, 1]) {
      box(x + side * 2.27, 0.81, z, 0.09, 1.32, 1.12, pine);
      box(x + side * 2.32, 0.81, z, 0.03, 1.14, 0.06, brass);
    }
    for (let row = 0; row <= 3; row++) {
      const y = 0.19 + row * 0.43;
      box(x, y, z, 4.62, 0.06, 1.16, row === 3 ? walnut : ivory);
      if (row === 3) break;
      for (const side of [-1, 1]) {
        box(x, y - 0.03, z + side * 0.55, 4.44, 0.014, 0.02, 0xffdfa4, 0, lights);
        for (let i = 0; i < 8; i++) {
          const px = x - 1.89 + i * 0.54;
          const pz = z + side * 0.31;
          const h = 0.22 + ((i + index + row) % 3) * 0.06;
          const tone = productColors[(index + row + Math.floor(i / 3)) % productColors.length];
          box(px, y + 0.03 + h / 2, pz, 0.45, h, 0.37, tone);
          box(px, y + 0.03 + h / 2, pz, 0.055, h + 0.004, 0.38, brass);
          box(px, y + 0.02 + h, pz, 0.464, 0.04, 0.39, ivory);
        }
      }
    }
    bounds.push({ minX: x - 2.34, maxX: x + 2.34, minZ: z - 0.58, maxZ: z + 0.58 });
  }
  for (let i = 0; i < 8; i++) shelfUnit(-8 + Math.floor(i / 3) * 7, -4 + (i % 3) * 4.8, i);
  // pretzel kiosk — the mall's smell engine: striped awning cart with a warming case
  const pretzel = new THREE.Group();
  const pkBody = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, 0.9), mat(0x8a5a30));
  pkBody.position.y = 0.5; pretzel.add(pkBody);
  const pkCase = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.5, 0.7), new THREE.MeshStandardMaterial({ color: 0xd8e8f0, transparent: true, opacity: 0.35, roughness: 0.1 }));
  pkCase.position.y = 1.25; pretzel.add(pkCase);
  // pretzels inside — twisted golden loops
  for (let pz = 0; pz < 4; pz++) {
    const tw = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.035, 6, 12), new THREE.MeshStandardMaterial({ color: 0xb07830, roughness: 0.6 }));
    tw.position.set(-0.45 + pz * 0.3, 1.18, 0);
    tw.rotation.x = Math.PI / 2;
    pretzel.add(tw);
  }
  // striped awning
  for (let aw = 0; aw < 5; aw++) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.03, 1.1), new THREE.MeshBasicMaterial({ color: aw % 2 ? 0xe03040 : 0xf0e8d8 }));
    strip.position.set(-0.68 + aw * 0.34, 2.1, 0);
    pretzel.add(strip);
  }
  for (const px3 of [-0.7, 0.7]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.1, 6), mat(0x5a5a60));
    pole.position.set(px3, 1.55, 0.35);
    pretzel.add(pole);
  }
  pretzel.position.set(10, 0, 6);
  pretzel.rotation.y = -0.5;
  scene.add(pretzel);
  bounds.push({ minX: 9.2, maxX: 10.8, minZ: 5.2, maxZ: 6.8 });
  // santa's empty throne — velvet chair on a little carpeted platform, rope queue
  const throne = new THREE.Group();
  const tplat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.15, 1.8), mat(0x8a2030));
  tplat.position.y = 0.07; throne.add(tplat);
  const tback = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.3, 0.25), new THREE.MeshStandardMaterial({ color: 0x8a2030, roughness: 0.7 }));
  tback.position.set(0, 0.8, -0.3); throne.add(tback);
  const tseat = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.3, 0.6), new THREE.MeshStandardMaterial({ color: 0x8a2030, roughness: 0.7 }));
  tseat.position.set(0, 0.3, 0.1); throne.add(tseat);
  for (const ax of [-0.52, 0.52]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 0.5), new THREE.MeshStandardMaterial({ color: 0x6a1826, roughness: 0.7 }));
    arm.position.set(ax, 0.55, 0.1); throne.add(arm);
    const trim = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshStandardMaterial({ color: 0xd8a83a, metalness: 0.7, roughness: 0.3 }));
    trim.position.set(ax, 0.85, 0.32); throne.add(trim);
  }
  throne.position.set(-13, 0, 4.8);
  throne.rotation.y = Math.PI;
  scene.add(throne);
  bounds.push({ minX: -14.1, maxX: -11.9, minZ: 3.9, maxZ: 5.7 });

  // Pine tiers dressed with spirals of light and baubles.
  const tree = new THREE.Group();
  const baubles = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial(), 128);
  const ornament = new THREE.Object3D();
  const tint = new THREE.Color();
  for (let tier = 0; tier < 4; tier++) {
    const radius = 1.35 - tier * 0.26;
    const y = 0.17 + tier * 0.76;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(radius, 1.45, 16), mat(tier % 2 ? 0x195144 : 0x1d6450));
    cone.position.y = y + 0.725;
    tree.add(cone);
    for (let i = 0; i < 32; i++) {
      const a = i * Math.PI / 16;
      const rise = 0.26 + Math.sin(a * 4) * 0.11;
      const r = radius * (1 - rise / 1.45) + 0.035;
      ornament.position.set(Math.cos(a) * r, y + rise, Math.sin(a) * r);
      ornament.scale.setScalar(i % 4 ? 0.035 : 0.095);
      ornament.updateMatrix();
      baubles.setMatrixAt(tier * 32 + i, ornament.matrix);
      baubles.setColorAt(tier * 32 + i, tint.setHex(i % 4 ? 0xffefc0 : i % 8 ? 0xd83445 : 0xffbd51));
    }
  }
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.23), new THREE.MeshBasicMaterial({ color: 0xffd663 }));
  star.position.y = 3.96;
  tree.add(star, baubles);
  tree.position.set(13.5, 0, 5.7);
  scene.add(tree);
  bounds.push({ minX: 12.32, maxX: 14.68, minZ: 4.52, maxZ: 6.88, tall: true });

  function sign(text, x, y, z, ry, width, color = '#fff1d5', background = '#172429') {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 96;
    const ctx = c.getContext('2d');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, 512, 96);
    ctx.strokeStyle = '#d5a768';
    ctx.lineWidth = 2;
    ctx.strokeRect(5, 5, 502, 86);
    ctx.fillStyle = color;
    ctx.font = 'bold 54px Georgia';
    ctx.textAlign = 'center';
    ctx.fillText(text, 256, 66, 468);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(width, 0.73), new THREE.MeshBasicMaterial({ map: t }));
    panel.position.set(x, y, z);
    panel.rotation.y = ry;
    panel.translateZ(0.52);
    scene.add(panel);
  }
  sign('GIFT WRAP', -13, 3.22, 10.75, Math.PI, 4.2, '#ffefcf', '#782637');
  sign('Montgomery Mall', 0, 3.22, 10.75, Math.PI, 5.2);
  sign('HOLIDAY SALE', 6, 3.22, -10.75, 0, 4, '#ffefcf', '#782637');

  // Bake the warm pools below the downlights onto one instanced backplate.
  const display = document.createElement('canvas');
  display.width = 384; display.height = 256;
  const panel = display.getContext('2d');
  panel.fillStyle = '#19252c';
  panel.fillRect(0, 0, 384, 256);
  panel.scale(1, 2);
  for (const x of [77, 192, 307]) {
    const wash = panel.createRadialGradient(x, 0, 0, x, 0, 100);
    wash.addColorStop(0, '#fff0cd');
    wash.addColorStop(0.27, '#966747');
    wash.addColorStop(1, 'rgba(119,78,52,0)');
    panel.fillStyle = wash;
    panel.fillRect(0, 0, 384, 128);
  }
  const backdrop = new THREE.CanvasTexture(display);
  backdrop.colorSpace = THREE.SRGBColorSpace;
  const windows = new THREE.InstancedMesh(new THREE.PlaneGeometry(),
    new THREE.MeshBasicMaterial({ map: backdrop }), 8);
  const bay = new THREE.Object3D();
  let bayIndex = 0;
  scene.add(windows);

  // Window bays with inset display plinths, downlights and wrapped gifts.
  function storefront(name, color, x, z, ry, w = 4.4) {
    function part(dx, y, dz, width, height, depth, tone, batch) {
      box(x + dx * Math.cos(ry) + dz * Math.sin(ry), y, z - dx * Math.sin(ry) + dz * Math.cos(ry),
        width, height, depth, tone, ry, batch);
    }
    part(0, 1.85, 0.05, w, 3.6, 0.12, 0x18282f);
    bay.position.set(x, 1.59, z);
    bay.rotation.y = ry;
    bay.translateZ(0.12);
    bay.scale.set(w - 0.18, 2.5, 1);
    bay.updateMatrix();
    windows.setMatrixAt(bayIndex++, bay.matrix);
    part(0, 3.26, 0.28, w, 0.82, 0.45, walnut);
    part(0, 0.19, 0.28, w, 0.38, 0.5, pine);
    for (const side of [-1, 1]) {
      part(side * (w / 2 - 0.05), 1.81, 0.32, 0.12, 3.62, 0.4, brass);
    }
    for (let i = -1; i <= 1; i++) {
      const dx = i * w * 0.3;
      const top = i ? 0.84 : 1.16;
      part(dx, 2.83, 0.34, w * 0.21, 0.04, 0.22, 0xffe3b3, lights);
      part(dx, top / 2, 0.3, w * 0.23, top, 0.39, 0xc29d77);
      part(dx, top + 0.02, 0.31, w * 0.24, 0.04, 0.41, ivory);
      const tone = productColors[(name.length + i + 1) % productColors.length];
      part(dx, top + 0.28, 0.31, 0.54, 0.48, 0.33, tone);
      part(dx, top + 0.28, 0.31, 0.066, 0.49, 0.35, brass);
      part(dx, top + 0.28, 0.31, 0.55, 0.066, 0.35, brass);
    }
    sign(name, x, 3.26, z, ry, w - 0.13, color);
  }
  storefront('NORDSTROM', '#e8e0d0', -10, -10.75, 0);
  storefront('lululemon', '#d04040', -4.5, -10.75, 0);
  storefront('Apple', '#f0f0f0', 1, -10.75, 0);
  storefront("macy's", '#c01818', 11.5, -10.75, 0, 5.2);
  storefront('SEPHORA', '#ffffff', 16.75, -5, -Math.PI / 2, 3.6);
  storefront('FOOD COURT →', '#f0c040', -16.75, -5, Math.PI / 2, 4.2);
  storefront('ZARA', '#e8e8e8', -16.75, 3, Math.PI / 2, 3.4);
  storefront('LUSH', '#90c060', 16.75, 3, -Math.PI / 2, 3.0);

  for (const x of [-14.2, -11.8]) {
    box(x, 0.46, 9.6, 1.76, 0.92, 1.06, pine);
    box(x, 0.94, 9.6, 1.8, 0.06, 1.1, brass);
    box(x, 0.99, 9.6, 1.5, 0.06, 1, 0x333139);
    box(x + 0.47, 1.15, 9.7, 0.08, 0.3, 0.1, brass);
    box(x + 0.47, 1.4, 9.7, 0.46, 0.31, 0.12, 0x222632);
    box(x + 0.47, 1.4, 9.63, 0.41, 0.26, 0.02, 0x8ccfc6, 0, lights);
    bounds.push({ minX: x - 0.9, maxX: x + 0.9, minZ: 9.05, maxZ: 10.7 });
  }
  install(fittings, new THREE.MeshLambertMaterial());
  install(lights, new THREE.MeshBasicMaterial());

  // ---- fellow shoppers rushing around ----
  const shoppers = [];
  const palette = [0x8a3a4a, 0x3a5a8a, 0x4a7a4a, 0xa06a30];
  const lanes = [-8.1, -2, 2.7, 7.6, -6];
  for (let i = 0; i < (window.__lowPower ? 3 : lanes.length); i++) {
    const p = makePerson({ party: true, top: palette[i % 4], bottom: 0x2a2a34, hair: 0x2a1a12, skin: 0xd0a080 });
    p.group.position.set(-10 + i * 5, 0, lanes[i]);
    scene.add(p.group);
    shoppers.push({ p, dir: i % 2 ? 1 : -1, speed: 1.2 + Math.random(), limit: i === 3 ? 9 : 14 });
  }

  // ---- the player: Kylie, list in hand ----
  const kylie = makePerson({ photo: faces.kylie, outfit: 'dress', top: 0x9a3050, bottom: 0x2c2c34, hair: 0x3a2416, hairStyle: 'long', skin: 0xe8c098, name: 'Kylie', ...playerIdentity(faces) });
  kylie.group.position.set(-13, 0, -4.7);
  kylie.group.rotation.y = Math.PI * 0.62;
  scene.add(kylie.group);
  const player = new PlayerController(kylie, input, bounds);
  const followCam = new FollowCam(camera);
  followCam.setRoom(-16.2, 16.2, -10.2, 10.65, 5.05);
  followCam.offset.set(0, 4.15, 5);
  followCam.lookOffset.y = 1.35;
  window.__playerFacing = kylie.group.rotation.y;
  followCam.snap(kylie.group.position, kylie.group.rotation.y);
  window.__camYaw = followCam.yaw;

  // ---- the shopping list minigame ----
  const GIFTS = [
    { id: 'drone', label: 'Drone for Mark', color: 0x30c8ff },
    { id: 'scarf', label: 'Scarf for mom', color: 0xd04060 },
    { id: 'sneakers', label: 'Sneakers for Tre… kidding, for Jim', color: 0xf0f0f0 },
    { id: 'cocoa', label: 'Fancy cocoa for Stacy', color: 0x8a5a30 },
    { id: 'lego', label: 'Lego set for the kids table', color: 0xd0a030 },
    { id: 'candle', label: 'Candle for Olivia. Either Olivia.', color: 0x60c060 },
  ];
  const DECOYS = [
    { id: 'mug', color: 0xc03030 },
    { id: 'tinsel', color: 0x9090a0 },
    { id: 'fruitcake', color: 0x704820 },
  ];
  function giftMesh(item) {
    const g = new THREE.Group();
    const wrap = document.createElement('canvas');
    wrap.width = wrap.height = 64;
    const paper = wrap.getContext('2d');
    paper.fillStyle = '#' + item.color.toString(16).padStart(6, '0');
    paper.fillRect(0, 0, 64, 64);
    paper.fillStyle = '#ffcc67';
    paper.fillRect(27, 0, 10, 64);
    paper.fillRect(0, 27, 64, 10);
    const texture = new THREE.CanvasTexture(wrap);
    texture.colorSpace = THREE.SRGBColorSpace;
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.57, 0.5, 0.57),
      new THREE.MeshStandardMaterial({ map: texture, roughness: 0.46 })));

    // Use the same short names on the parcels and checklist. Text stays legible
    // at a distance and doesn't depend on a device's emoji font.
    const c = document.createElement('canvas');
    c.width = 256; c.height = 80;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#15242b';
    ctx.strokeStyle = '#ffdc87';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(3, 3, 250, 74, 24);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff5df';
    ctx.font = 'bold 46px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(item.id, 128, 55, 218);
    const tag = new THREE.CanvasTexture(c);
    tag.colorSpace = THREE.SRGBColorSpace;
    const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: tag, depthWrite: false }));
    label.scale.set(1.6, 0.5, 1);
    label.position.y = 1.37;
    g.add(label);
    return g;
  }
  const pickups = new Pickups(scene);
  // Reserve screen rectangles nearest-first so distant labels cannot
  // cover a closer parcel at the same bearing. Reuse them as the camera turns.
  const tags = [];
  const projected = new THREE.Vector3();
  function frameLabels() {
    camera.updateMatrixWorld();
    const projection = camera.projectionMatrix.elements;
    for (const tag of tags) {
      tag.label.visible = false;
      if (tag.item.taken) continue;
      projected.copy(tag.item.mesh.position);
      projected.y += tag.label.position.y;
      projected.applyMatrix4(camera.matrixWorldInverse);
      tag.depth = -projected.z;
      if (tag.depth <= 2.5) continue;
      projected.applyMatrix4(camera.projectionMatrix);
      tag.x = projected.x;
      tag.y = projected.y;
      const width = Math.min(1.6, tag.depth * .21);
      tag.halfWidth = width * projection[0] / (2 * tag.depth);
      tag.halfHeight = width * .3125 * projection[5] / (2 * tag.depth);
      tag.label.scale.set(width, width * .3125, 1);
      tag.label.material.opacity = THREE.MathUtils.smoothstep(tag.depth, 2.5, 4);
    }
    tags.sort((a,b) => a.depth - b.depth);
    for (let i=0; i<tags.length; i++) {
      const tag = tags[i];
      if (tag.item.taken || tag.depth <= 2.5 || Math.abs(tag.x) > 1 || Math.abs(tag.y) > 1) continue;
      tag.label.visible = true;
      for (let j=0; j<i; j++) {
        const near = tags[j];
        if (near.label.visible && Math.abs(tag.x-near.x) < tag.halfWidth+near.halfWidth+.015
            && Math.abs(tag.y-near.y) < tag.halfHeight+near.halfHeight+.015) {
          tag.label.visible = false;
          break;
        }
      }
    }
  }
  const spots = [[-8, -6.5], [-1, -6.5], [6, -6.5], [-8, 3.2], [-1, 3.2], [10, -1], [12, 8.5], [-5, 8.5], [3, 8.5]];
  const hud = document.createElement('div');
  hud.className = 'scene-dom-extra';
  hud.id = 'shopping-run';
  hud.innerHTML = `
    <style>
      #shopping-run {
        position:fixed; top:max(54px,env(safe-area-inset-top)); z-index:38; left:2vw; right:2vw;
        margin:auto; max-width:414px; color:#fff6dc; background:#10212cf2; border:1px solid #d7ad65;
        border-radius:14px; padding:6px 8px; display:none; align-items:center; gap:8px;
        font:600 14px "DM Sans",Arial,sans-serif; pointer-events:none;
      }
      #shopping-run > div { flex:1; text-align:center; font-size:clamp(12px,3.5vw,15px) }
      @media (orientation:landscape) and (min-width:540px) {
        #shopping-run { top:6px; left:58px; right:152px; padding:3px 6px; gap:5px; max-width:460px }
        #shopping-run > div { font-size:12px }
      }
    </style>
    <strong style="color:#ffdc87;font-size:19px;min-width:40px;text-align:center;font-variant-numeric:tabular-nums"></strong>
    <div><div></div><div style="color:#ffdc87"></div></div>
    <button style="min-height:44px;padding:0 10px;background:#713441;color:white;border:1px solid #d18d87;border-radius:10px;pointer-events:auto;font:inherit;touch-action:manipulation;cursor:pointer">End run</button>`;
  document.body.appendChild(hud);
  const clock = hud.querySelector('strong');
  const [list, feedback] = hud.querySelector('div').children;
  const map = document.getElementById('map-overlay');
  let active = false, disposed = false;
  let timeLeft = 0, lastSecond = -1, feedbackTime = 0, mapTimer;
  const got = new Set();
  function updateList() {
    list.textContent = GIFTS.filter(g => !got.has(g.id)).map(g => g.id).join(' · ');
  }
  function updateClock() {
    const seconds = Math.max(0, Math.ceil(timeLeft));
    if (lastSecond === seconds) return;
    lastSecond = seconds;
    clock.textContent = seconds + 's';
    clock.style.color = seconds <= 15 ? '#ff9488' : '#ffdc87';
  }
  for (const [i, item] of [...GIFTS, ...DECOYS].entries()) {
    const mesh = giftMesh(item);
    mesh.visible = false;
    pickups.add(mesh, ...spots[i], item.id, () => {
      if (!active) return;
      if (item.label) {
        got.add(item.id);
        sfxChime();
        updateList();
        feedback.textContent = item.label;
        if (got.size === GIFTS.length) finish(true);
      } else {
        timeLeft -= 6;
        feedback.textContent = 'Off list · −6s';
      }
      feedbackTime = 1.6;
    }, false);
    tags.push({item: pickups.items[i], label: mesh.children[1], depth: 0});
  }

  function startRun() {
    clearTimeout(mapTimer);
    clearObjective();
    input.clear();
    input.consumeEscape();
    active = true;
    got.clear();
    timeLeft = 90;
    feedbackTime = 2.5;
    feedback.textContent = 'Walk over gifts · wrong item −6s';
    updateClock();
    updateList();
    hud.style.display = 'flex';
    for (const interaction of interactions.items) interaction.hidden = true;
    // Shuffle the locations on each attempt, reusing every package and label.
    for (let i = spots.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [spots[i], spots[j]] = [spots[j], spots[i]];
    }
    pickups.items.forEach((item, i) => {
      const [x, z] = spots[i];
      item.mesh.position.set(x, item.baseY, z);
      item.taken = false;
      item.mesh.visible = true;
    });
  }

  function endRun() {
    active = false;
    hud.style.display = 'none';
    for (const interaction of interactions.items) interaction.hidden = false;
    for (const item of pickups.items) {
      item.mesh.visible = false;
      item.taken = true;
    }
    setObjective('Start a shopping run by the food court');
  }
  hud.querySelector('button').onclick = endRun;

  async function finish(won) {
    endRun();
    player.frozen = true;
    if (won) {
      try { localStorage.setItem('cp-done-shopping', '1'); } catch {}
      setObjective('All six gifts collected!');
      await dialogue.play([
        { speaker: 'Kylie', text: 'SIX FOR SIX. In December-twenty-third traffic. Somebody get me a medal and a peppermint latte.' },
        { speaker: 'Christian', text: 'You are a shopping machine. Remind me to never race you at anything, ever.' },
      ]);
    } else {
      await dialogue.play([
        { speaker: 'Kylie', text: 'Out of time! I got… some of it. The rest is getting gift cards and pretending that was the plan.' },
      ]);
    }
    if (disposed) return;
    if (won) {
      mapTimer = setTimeout(() => window.__showMap?.(), 2500);
    } else {
      const retry = await choice(['Try again', 'Keep exploring']);
      if (disposed) return;
      if (retry === 0) {
        kylie.group.position.set(-13, 0, -4.7);
        player.vel.set(0, 0, 0);
        window.__playerFacing = kylie.group.rotation.y = Math.PI * 0.62;
        followCam.snap(kylie.group.position, kylie.group.rotation.y);
        startRun();
      }
    }
    player.frozen = false;
  }

  // mall grand piano + massage chairs — anchors for the flavor interactions
{
  const pianoG = new THREE.Group();
  const pbody = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.35, 1.0), new THREE.MeshLambertMaterial({ color: 0x0a0a0e }));
  pbody.position.y = 0.75;
  pianoG.add(pbody);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.04, 1.0), new THREE.MeshLambertMaterial({ color: 0x181820 }));
  lid.position.set(0, 0.95, -0.15);
  lid.rotation.x = -0.5;
  pianoG.add(lid);
  const keys = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.05, 0.25), new THREE.MeshLambertMaterial({ color: 0xf0ead8 }));
  keys.position.set(0, 0.72, 0.55);
  pianoG.add(keys);
  for (const [lx, lz] of [[-0.6, -0.35], [0.6, -0.35], [0, 0.45]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.6, 6), new THREE.MeshLambertMaterial({ color: 0x0a0a0e }));
    leg.position.set(lx, 0.3, lz);
    pianoG.add(leg);
  }
  pianoG.position.set(0, 0, 9.8);
  pianoG.rotation.y = Math.PI;
  bounds.push({ minX: -0.75, maxX: 0.75, minZ: 9.13, maxZ: 10.7 });
  scene.add(pianoG);
  for (const mx of [5.8, 6.8]) {
    const mc = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.7), new THREE.MeshLambertMaterial({ color: 0x6a5a6e }));
    seat.position.y = 0.25;
    mc.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.8, 0.2), new THREE.MeshLambertMaterial({ color: 0x6a5a6e }));
    back.position.set(0, 0.85, -0.25);
    back.rotation.x = 0.2;
    mc.add(back);
    mc.position.set(mx, 0, 10);
    bounds.push({ minX: mx - 0.35, maxX: mx + 0.35, minZ: 9.65, maxZ: 10.7 });
    mc.rotation.y = Math.PI;
    scene.add(mc);
  }
}

  const interactions = new Interactions(scene);
  interactions.add({
    pos: new THREE.Vector3(10, 0, 6), radius: 2.4, label: 'The pretzel kiosk',
    action: async () => {
      await dialogue.play([
        { speaker: 'Kylie', text: 'The pretzel smell hits you from forty meters. It is engineered in a lab to be impossible to walk past. I have never once walked past it.' },
        { speaker: 'Christian', text: 'cinnamon sugar. every time. it is not a choice, it is a tradition, and tradition is sacred.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-13, 0, 4.5), radius: 2, label: 'The empty throne',
    action: async () => {
      await dialogue.play([
        { speaker: 'Kylie', text: 'Santa’s chair, empty until December. The little velvet rope. Some kid is going to cry here in three weeks and it will be the first memory they ever form.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(1, 0, -9), radius: 2.2, label: 'The Apple store',
    action: async () => {
      await dialogue.play([{ speaker: 'Christian', text: 'The Apple store at christmas. The line moves like geology. Somewhere in there a man is buying his third iPad by accident.' },
        { speaker: 'Kylie', text: 'Do NOT let me go in there. I will buy a watch I cannot afford. Seriously, physically restrain me.' }]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-10, 0, -9), radius: 2.2, label: 'Nordstrom windows',
    action: async () => {
      await dialogue.play([{ speaker: 'Christian', text: 'The Nordstrom holiday window display. Someone designed this in June. Imagine being the person who draws reindeer in June.' },
        { speaker: 'Kylie', text: 'That cashmere in the window?? no. focus. LIST. The list is law.' }]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(16, 0, 3), radius: 2.0, label: 'Lush wall of soap',
    action: async () => {
      await dialogue.play([{ speaker: 'Christian', text: 'You can smell Lush from forty feet away. It is less a store and more a scented bomb shelter.' }]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-13, 0, -6), radius: 2.6, label: 'Start the shopping run',
    action: async () => {
      if (active || player.frozen) return;
      player.frozen = true;
      await dialogue.play([
        { speaker: 'Kylie', text: 'Okay. December twenty-third. Six gifts, one store, no time. This is what marathon training is FOR.' },
        { speaker: 'Christian', text: 'Grab only what is on the list — wrong items cost you time. Go go go!' },
      ]);
      if (disposed) return;
      player.frozen = false;
      startRun();
    },
  });
  interactions.add({
    pos: new THREE.Vector3(13.5, 0, 5.7), radius: 2.4, label: 'The store tree',
    action: async () => {
      await dialogue.play([{ speaker: 'Kylie', text: 'A mall tree in late December is just a big green stress meter.' }]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-13, 0, 9.1), radius: 2, label: 'Checkout lanes',
    action: async () => {
      await dialogue.play([{ speaker: 'Christian', text: 'Lines to the back of the store. The true final boss of Christmas shopping.' }]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-4.5, 0, -9), radius: 2.2, label: 'lululemon',
    action: async () => {
      await dialogue.play([
        { speaker: 'Kylie', text: 'I have enough alignment leggings. I have enough align— okay ONE pair. The list is law but the law has loopholes.' },
        { speaker: 'Christian', text: 'Kylie. The list.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(11.5, 0, -9), radius: 2.4, label: "macy's perfume gauntlet",
    action: async () => {
      await dialogue.play([
        { speaker: 'Christian', text: 'You have to run the macy\'s perfume gauntlet to get anywhere. Three spritzes minimum. I now smell like a duty-free shop fell on me.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-16, 0, -5), radius: 2.2, label: 'The food court',
    action: async () => {
      await dialogue.play([
        { speaker: 'Christian', text: 'The food court at christmastime — every table taken, and every kid in MoCo is here screaming at the exact same frequency.' },
        { speaker: 'Kylie', text: 'After the list. Auntie Anne\'s is the reward. Both flavors. This is non-negotiable.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(16, 0, -5), radius: 2.2, label: 'Sephora',
    action: async () => {
      await dialogue.play([
        { speaker: 'Kylie', text: 'Do NOT go in there with me. Last time I went in for one mascara and came out with a skincare routine for a face I don\'t even have.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-16, 0, 3), radius: 2.2, label: 'Zara maze',
    action: async () => {
      await dialogue.play([
        { speaker: 'Christian', text: 'Zara\'s layout is a psychological experiment. No one has ever found the same shirt twice.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(0, 0, 10), radius: 2.3, label: 'The mall piano',
    action: async () => {
      await dialogue.play([
        { speaker: 'Christian', text: 'Someone always plays the mall piano. Today nobody is playing it, which means the honor is available. no. absolutely not. maybe later.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(6.3, 0, 9.7), radius: 2.3, label: 'The massage chairs',
    action: async () => {
      await dialogue.play([
        { speaker: 'Kylie', text: 'The massage chairs. You sit down ‘for a minute’ and wake up in February. Tread carefully.' },
      ]);
    },
  });

  const pickupsC = new Pickups(scene);
  const invC = inventory();
  function foundCollectible(text) {
    sfxChime();
    if (active) {
      feedback.textContent = text;
      feedbackTime = 2.5;
    } else {
      showObjective(text, 2500);
    }
  }
  pickupsC.add(makeCameraMesh(), 14, 9.5, 'camera-shop-1', () => {
    invC.cameras++;
    foundCollectible('Vintage camera for Stacy — on the clearance shelf!');
  });
  pickupsC.add(makeRecordMesh(), -11.8, 8.1, 'record-shop-1', () => {
    invC.records++;
    foundCollectible('Vinyl record — hidden behind the gift wrap!');
  });

  const chatter = makeChatter(scene, shoppers.map(sh => sh.p), ['?!', '…', '!!', '%', '$!']);
  // Deliver texts while browsing, away from the timed checklist.
  const texts = [
    'if you don&#39;t find the record player I will actually cry',
    'you are christmas shopping?? on the 23rd?? christian. the mall on the 23rd is a war zone',
  ];
  let browsingTime = 0, textIndex = 0;
  window.__sceneHint = 'WASD — move · E — interact · drag — camera';
  setObjective('Start a shopping run by the food court');
  const prompt = document.getElementById('interact-prompt');
  const promptPrefix = document.body.classList.contains('touch') ? 'Tap · ' : 'E · ';
  let lastPrompt;
  let murmur;
  try { murmur = positionalLoop({ type: 'noise', freq: 320, x: 0, z: 0, maxDist: 26, gain: 0.05, rate: 4 }); } catch {}
  const api = {
    update(dt) {
      if (map?.style.display === 'block') return;
      player.update(dt);
      const pos = kylie.group.position;
      murmur?.update(pos.x, pos.z);
      chatter.update(dt);
      followCam.update(dt, pos);
      const browsing = !active && !player.frozen && !dialogue.active;
      const near = browsing ? interactions.nearest(pos) : null;
      if (lastPrompt !== near) {
        if (near) prompt.textContent = promptPrefix + near.label;
        prompt.classList.toggle('hidden', !near);
        lastPrompt = near;
      }
      if (browsing || active) pickupsC.update(dt, pos);
      if (browsing) {
        browsingTime += dt;
        if (textIndex < texts.length && browsingTime >= 6 + textIndex * 10) {
          phoneText('Stacy ❤️', texts[textIndex++], 3200);
        }
      }
      if (!dialogue.active && !player.frozen && input.consumeInteract()) near?.action();
      // shoppers pace the aisles
      for (const sh of shoppers) {
        sh.p.group.position.x += sh.dir * sh.speed * dt;
        if (sh.p.group.position.x > sh.limit) sh.dir = -1;
        if (sh.p.group.position.x < -sh.limit) sh.dir = 1;
        sh.p.group.rotation.y = sh.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        sh.p.animateWalk(dt, sh.speed / 4.1);
      }
      if (active) {
        if (input.consumeEscape()) {
          endRun();
          return;
        }
        timeLeft -= dt;
        pickups.update(dt, pos);
        if (!active) return;
        frameLabels();
        if (timeLeft <= 0) {
          finish(false);
          return;
        }
        updateClock();
        if (feedbackTime > 0) {
          feedbackTime -= dt;
          if (feedbackTime <= 0) feedback.textContent = got.size + ' / 6 collected';
        }
      } else if (pickups.bursts?.length) {
        pickups.update(dt, pos);
      }
    },
    dispose() {
      disposed = true;
      clearTimeout(mapTimer);
      hud.remove();
      prompt.classList.add('hidden');
      for (const item of pickups.items) {
        if (!item.mesh.parent) scene.add(item.mesh);
      }
    },
  };
  window.__sceneHooks = { interactions, player, christian: kylie, self: api };
  return api;
}
