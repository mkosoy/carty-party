import * as THREE from 'three';
import { sfxChime, positionalLoop } from '../engine/sfx.js';
import { makePerson, playerIdentity } from '../engine/character.js';
import { FollowCam, PlayerController, Interactions, showObjective, setObjective, Pickups, phoneText } from '../engine/core.js';
import { inventory, makeCameraMesh, makeRecordMesh } from '../engine/collectibles.js';
import { makeChatter } from '../engine/collectibles.js';

// Kylie's last-minute Christmas shopping — Montgomery Mall, dec 23rd, peak
// chaos. Her list has six gifts; the store is a maze; the clock is cruel.
export async function shoppingScene(game) {
  const { scene, camera, input, dialogue, faces } = game;

  scene.background = new THREE.Color(0x2a3038);
  scene.fog = new THREE.Fog(0x2a3038, 22, 60);
  scene.add(new THREE.AmbientLight(0xbac4d4, 1.35));
  const key = new THREE.DirectionalLight(0xfff2dc, 0.75);
  key.position.set(8, 12, 5);
  scene.add(key);

  const mat = (c) => new THREE.MeshLambertMaterial({ color: c });

  // ---- store shell: bright big-box, 34 x 22 ----
  const floorTex = (() => {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const x = c.getContext('2d');
    x.fillStyle = '#b8b4ac'; x.fillRect(0, 0, 256, 256);
    x.strokeStyle = 'rgba(90,88,80,0.5)'; x.lineWidth = 2;
    for (let i = 0; i <= 4; i++) {
      x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64, 256); x.stroke();
      x.beginPath(); x.moveTo(0, i * 64); x.lineTo(256, i * 64); x.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(8, 6);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const floor = new THREE.Mesh(new THREE.BoxGeometry(34, 0.2, 22), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.6 }));
  floor.receiveShadow = true;
  scene.add(floor);
  for (const [w, h, d, x, z] of [
    [34, 5.5, 0.4, 0, -11], [34, 5.5, 0.4, 0, 11], [0.4, 5.5, 22, -17, 0], [0.4, 5.5, 22, 17, 0],
  ]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(0x8a4038));
    wall.position.set(x, h / 2, z);
    scene.add(wall);
    // real-mall architecture: pale bulkhead band above the shopfront line +
    // dark trim ledge — breaks up the huge flat wall expanse
    const along_x = w > d;
    const bw = along_x ? w - 0.2 : 0.5, bd = along_x ? 0.5 : d - 0.2;
    const band = new THREE.Mesh(new THREE.BoxGeometry(along_x ? w - 0.3 : 0.52, 1.7, along_x ? 0.52 : d - 0.3), mat(0xd8cfc0));
    band.position.set(x, 4.6, z);
    if (!along_x) band.position.x = x; else band.position.z = z;
    scene.add(band);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(along_x ? w - 0.1 : 0.56, 0.14, along_x ? 0.56 : d - 0.1), mat(0x4a2420));
    trim.position.set(x, 3.72, z);
    scene.add(trim);
  }
  const bounds = [
    { minX: -17, maxX: 17, minZ: -11.4, maxZ: -10.9 }, { minX: -17, maxX: 17, minZ: 10.9, maxZ: 11.4 },
    { minX: -17.4, maxX: -16.9, minZ: -11.4, maxZ: 11.4 }, { minX: 16.9, maxX: 17.4, minZ: -11.4, maxZ: 11.4 },
  ];
  // fluorescent panels overhead
  for (let lx = -12; lx <= 12; lx += 8) {
    for (let lz = -6; lz <= 6; lz += 6) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 1.2), new THREE.MeshBasicMaterial({ color: 0xf8f4e8 }));
      panel.position.set(lx, 5.3, lz);
      scene.add(panel);
    }
  }

  // ---- shelving aisles with colorful products ----
  const productColors = [0xc04848, 0x4880c0, 0x48a060, 0xd0a030, 0x8860b0, 0x48b0b0, 0xd06090];
  function shelfUnit(x, z, ry = 0) {
    const g = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.4, 0.9), mat(0x6a6f78));
    frame.position.y = 1.2;
    g.add(frame);
    for (let sh = 0; sh < 3; sh++) {
      for (let pi = 0; pi < 7; pi++) {
        const w = 0.3 + Math.random() * 0.2;
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(w, 0.3 + Math.random() * 0.25, 0.3),
          mat(productColors[(pi + sh) % productColors.length])
        );
        box.position.set(-1.9 + pi * 0.62, 0.5 + sh * 0.7, 0.52);
        g.add(box);
        const box2 = box.clone();
        box2.position.z = -0.52;
        g.add(box2);
      }
    }
    for (let sh2 = 0; sh2 < 3; sh2++) {
      for (const zz of [0.47, -0.47]) {
        const ledge = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.05, 0.16), mat(0x8a9098));
        ledge.position.set(0, 0.36 + sh2 * 0.7, zz);
        g.add(ledge);
      }
    }
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    scene.add(g);
    const horiz = Math.abs(Math.sin(ry)) < 0.5;
    bounds.push(horiz
      ? { minX: x - 2.4, maxX: x + 2.4, minZ: z - 0.6, maxZ: z + 0.6 }
      : { minX: x - 0.6, maxX: x + 0.6, minZ: z - 2.4, maxZ: z + 2.4 });
  }
  shelfUnit(-8, -4); shelfUnit(-8, 0.8); shelfUnit(-8, 5.6);
  shelfUnit(-1, -4); shelfUnit(-1, 0.8); shelfUnit(-1, 5.6);
  shelfUnit(6, -4); shelfUnit(6, 0.8);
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
  throne.position.set(-13, 0, 8);
  throne.rotation.y = 0.7;
  scene.add(throne);
  bounds.push({ minX: -13.8, maxX: -12.2, minZ: 7.3, maxZ: 8.7 });
  // holiday decor: wreaths on walls, garland strips, a big store tree
  const tree = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.4 - i * 0.35, 1.3, 9), mat(0x1e5a2e));
    cone.position.y = 0.8 + i * 0.9;
    tree.add(cone);
  }
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), new THREE.MeshBasicMaterial({ color: 0xffd663 }));
  star.position.y = 3.6;
  tree.add(star);
  for (let i = 0; i < 12; i++) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), new THREE.MeshBasicMaterial({ color: [0xff4040, 0x40c8ff, 0xffd663, 0x60ff60][i % 4] }));
    const a = i * 2.2;
    bulb.position.set(Math.cos(a) * (1.1 - (i % 3) * 0.25), 0.9 + (i % 3) * 0.9, Math.sin(a) * (1.1 - (i % 3) * 0.25));
    tree.add(bulb);
  }
  tree.position.set(12, 0, 5);
  scene.add(tree);
  // sale signs
  function sign(text, x, y, z, ry = 0) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 192;
    const x2 = c.getContext('2d');
    x2.fillStyle = '#b02020'; x2.fillRect(0, 0, 512, 192);
    x2.fillStyle = '#ffffff'; x2.font = 'bold 72px Arial'; x2.textAlign = 'center';
    x2.fillText(text, 256, 122);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.3), new THREE.MeshBasicMaterial({ map: t }));
    m.position.set(x, y, z);
    m.rotation.y = ry;
    scene.add(m);
  }
  sign('LAST-MINUTE DEALS', -8, 3.6, -10.7);
  sign('60% OFF', 6, 3.6, -10.7);
  sign('GIFT WRAP →', 16.7, 3.4, 0, -Math.PI / 2);
  // ===== REAL WESTFIELD MONTGOMERY MATCH: storefronts along the walls =====
  function storefront(name, color, x, z, ry, w = 4.4) {
    // dark storefront glass
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, 2.6), new THREE.MeshStandardMaterial({ color: 0x101018, roughness: 0.15, metalness: 0.4 }));
    glass.position.set(x, 1.6, z);
    glass.rotation.y = ry;
    scene.add(glass);
    // interior glow hint — merchandise silhouette glow
    const glowStrip = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.85, 1.6), new THREE.MeshBasicMaterial({ color: 0x2a2838, transparent: true, opacity: 0.75 }));
    glowStrip.position.set(x, 1.5, z);
    glowStrip.rotation.y = ry;
    glowStrip.translateZ(0.02);
    scene.add(glowStrip);
    const c = document.createElement('canvas');
    c.width = 512; c.height = 96;
    const x2 = c.getContext('2d');
    x2.fillStyle = '#0a0a12';
    x2.fillRect(0, 0, 512, 96);
    x2.fillStyle = color;
    x2.font = 'bold 54px Arial';
    x2.textAlign = 'center';
    x2.fillText(name, 256, 66);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const signM = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.9, 0.65), new THREE.MeshBasicMaterial({ map: t }));
    signM.position.set(x, 3.3, z);
    signM.rotation.y = ry;
    signM.translateZ(0.03);
    scene.add(signM);
  }
  storefront('NORDSTROM', '#e8e0d0', -10, -10.75, 0);
  storefront('lululemon', '#d04040', -4.5, -10.75, 0);
  storefront('Apple', '#f0f0f0', 1, -10.75, 0);
  storefront("macy's", '#c01818', 11.5, -10.75, 0, 5.2);
  storefront('SEPHORA', '#ffffff', 16.75, -5, -Math.PI / 2, 3.6);
  storefront('FOOD COURT →', '#f0c040', -16.75, -5, Math.PI / 2, 4.2);
  storefront('ZARA', '#e8e8e8', -16.75, 3, Math.PI / 2, 3.4);
  storefront('LUSH', '#90c060', 16.75, 3, -Math.PI / 2, 3.0);

  // checkout lanes at the front
  for (const cz of [8.2, 9.8]) {
    const belt = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.95, 0.8), mat(0x3a3e46));
    belt.position.set(-13, 0.5, cz);
    scene.add(belt);
    bounds.push({ minX: -14.8, maxX: -11.2, minZ: cz - 0.6, maxZ: cz + 0.6 });
  }

  // ---- fellow shoppers rushing around ----
  const shoppers = [];
  const palette = [0x8a3a4a, 0x3a5a8a, 0x4a7a4a, 0xa06a30];
  for (let i = 0; i < 5; i++) {
    const p = makePerson({ top: palette[i % 4], bottom: 0x2a2a34, hair: 0x2a1a12, skin: 0xd0a080 });
    p.group.position.set(-12 + i * 5, 0, -7 + (i % 2) * 3);
    scene.add(p.group);
    shoppers.push({ p, dir: i % 2 ? 1 : -1, speed: 1.2 + Math.random(), laneZ: p.group.position.z });
  }

  // ---- the player: Kylie, list in hand ----
  const kylie = makePerson({ photo: faces.kylie, outfit: 'dress', top: 0x9a3050, bottom: 0x2c2c34, hair: 0x3a2416, hairStyle: 'long', skin: 0xe8c098, name: 'Kylie', ...playerIdentity(faces) });
  kylie.group.position.set(-4.5, 0, -1);
  kylie.group.rotation.y = Math.PI * 0.9;
  scene.add(kylie.group);
  const player = new PlayerController(kylie, input, bounds);
  const followCam = new FollowCam(camera);
  followCam.setRoom(-16.5, 16.5, -10.5, 10.5);
  followCam.snap(kylie.group.position, kylie.group.rotation.y);

  // ---- the shopping list minigame ----
  const GIFTS = [
    { id: 'drone', label: '🚁 drone for Mark', color: 0x30c8ff },
    { id: 'scarf', label: '🧣 scarf for mom', color: 0xd04060 },
    { id: 'sneakers', label: '👟 sneakers for Tre… kidding, for Jim', color: 0xf0f0f0 },
    { id: 'cocoa', label: '☕ fancy cocoa for Stacy', color: 0x8a5a30 },
    { id: 'lego', label: '🧱 lego set for the kids table', color: 0xd0a030 },
    { id: 'candle', label: '🕯 candle for Olivia. either Olivia.', color: 0x60c060 },
  ];
  const DECOYS = [
    { id: 'decoy1', label: 'santa mug', color: 0xc03030 },
    { id: 'decoy2', label: 'tinsel box', color: 0x9090a0 },
    { id: 'decoy3', label: 'fruitcake??', color: 0x704820 },
  ];
  function giftMesh(color, emoji) {
    const g = new THREE.Group();
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.32, 0.4), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.28, roughness: 0.4 }));
    g.add(m);
    if (emoji) {
      const c = document.createElement('canvas');
      c.width = 64; c.height = 64;
      const x2 = c.getContext('2d');
      x2.font = '46px serif';
      x2.textAlign = 'center';
      x2.fillText(emoji, 32, 48);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
      spr.scale.set(0.72, 0.72, 1);
      spr.position.y = 0.58;
      g.add(spr);
    }
    return g;
  }
  const pickups = new Pickups(scene);
  const spots = [[-8, -6.5], [-1, -6.5], [6, -6.5], [-8, 3.2], [-1, 3.2], [10, -1], [12, 8.5], [-5, 8.5], [3, 8.5]];
  const allItems = [...GIFTS, ...DECOYS].sort(() => Math.random() - 0.5);
  const st = { active: false, done: false, timeLeft: 0, got: new Set(), wrong: 0 };
  allItems.forEach((item, i) => {
    const [sx, sz] = spots[i % spots.length];
    pickups.add(giftMesh(item.color, item.label.split(' ')[0]), sx, sz, item.id, () => {
      if (!st.active) return;
      const gift = GIFTS.find((g) => g.id === item.id);
      if (gift && !st.got.has(item.id)) {
        st.got.add(item.id);
        sfxChime();
        setObjective(`✅ ${gift.label} — ${st.got.size}/6 gifts`);
        if (st.got.size === 6) finish(true);
      } else {
        st.wrong++;
        st.timeLeft -= 6;
        showObjective('❌ not on the list! -6s', 1600);
      }
    }, false);
  });
  const hud = document.createElement('div');
  hud.style.cssText = 'position:fixed;top:108px;left:50%;transform:translateX(-50%);z-index:40;display:none;color:#fff;font:bold 17px Arial;text-shadow:0 2px 6px #000;text-align:center;max-width:92vw;background:rgba(8,10,20,.5);padding:5px 14px;border-radius:14px';
  hud.classList.add('scene-dom-extra');
  document.body.appendChild(hud);
  function hudText() {
    const remaining = GIFTS.filter((g) => !st.got.has(g.id)).map((g) => g.label.split(' ')[0]).join(' ');
    const gotn = st.got.size;
    hud.innerHTML = `⏱ ${Math.max(0, Math.ceil(st.timeLeft))}s · ${gotn}/6 — find: ${remaining || 'done!'} `;
  }
  function finish(won) {
    if (won) try { localStorage.setItem('cp-done-shopping', '1'); } catch {}
    if (st.done) return;
    st.done = true;
    st.active = false;
    hud.style.display = 'none';
    (async () => {
      player.frozen = true;
      if (won) {
        await dialogue.play([
          { speaker: 'Kylie', text: 'SIX FOR SIX. In December-twenty-third traffic. Somebody get me a medal and a peppermint latte.' },
          { speaker: 'Christian', text: 'You are a shopping machine. Remind me to never race you at anything, ever.' },
        ]);
      } else {
        await dialogue.play([
          { speaker: 'Kylie', text: 'Out of time! I got… some of it. The rest is getting gift cards and pretending that was the plan.' },
        ]);
      }
      player.frozen = false;
      if (won) setTimeout(() => { if (window.__showMap) window.__showMap(); }, 2500);
    })();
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
  pianoG.position.set(0, 0, 11.5);
  scene.add(pianoG);
  for (const mx of [-5.8, -4.2]) {
    const mc = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.7), new THREE.MeshLambertMaterial({ color: 0x6a5a6e }));
    seat.position.y = 0.25;
    mc.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.8, 0.2), new THREE.MeshLambertMaterial({ color: 0x6a5a6e }));
    back.position.set(0, 0.85, -0.25);
    back.rotation.x = 0.2;
    mc.add(back);
    mc.position.set(mx, 0, 0);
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
    pos: new THREE.Vector3(-13, 0, 8), radius: 1.5, label: 'The empty throne',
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
      if (st.done || st.active) return;
      player.frozen = true;
      await dialogue.play([
        { speaker: 'Kylie', text: 'Okay. December twenty-third. Six gifts, one store, no time. This is what marathon training is FOR.' },
        { speaker: 'Christian', text: 'Grab only what is on the list — wrong items cost you time. Go go go!' },
      ]);
      player.frozen = false;
      st.active = true;
      st.timeLeft = 90;
      hud.style.display = 'block';
      setObjective('The list: 6 gifts before closing — grab only what\'s on it. 0/6');
    },
  });
  interactions.add({
    pos: new THREE.Vector3(12, 0, 5), radius: 2.4, label: 'The store tree',
    action: async () => {
      await dialogue.play([{ speaker: 'Kylie', text: 'A mall tree in late December is just a big green stress meter.' }]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-13, 0, 9.6), radius: 1.4, label: 'Checkout lanes',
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
    pos: new THREE.Vector3(-5, 0, 0), radius: 2.3, label: 'The massage chairs',
    action: async () => {
      await dialogue.play([
        { speaker: 'Kylie', text: 'The massage chairs. You sit down ‘for a minute’ and wake up in February. Tread carefully.' },
      ]);
    },
  });

  const pickupsC = new Pickups(scene);
  const invC = inventory();
  pickupsC.add(makeCameraMesh(), 12, 9.5, 'camera-shop-1', () => { invC.cameras++; sfxChime(); showObjective('📷 vintage camera for Stacy — on the clearance shelf!', 2500); });
  pickupsC.add(makeRecordMesh(), -12, 9.5, 'record-shop-1', () => { invC.records++; sfxChime(); showObjective('🎵 vinyl record — hidden behind the gift wrap!', 2500); });

  const chatter = makeChatter(scene, shoppers, ['🎁','🛍️','😅','🎄','🏃']);
  setTimeout(() => phoneText('Stacy ❤️', 'if you don&#39;t find the record player I will actually cry'), 6000);
  window.__sceneHint = 'WASD — move · E — interact · grab the listed gifts, dodge the decoys';

  setTimeout(() => phoneText('Stacy ❤️', 'you are christmas shopping?? on the 23rd?? christian. the mall on the 23rd is a war zone'), 16000);
  setObjective('Montgomery Mall — start the shopping run when ready (west side).');
  return {
    update(dt) {
      window.__sceneHooks = { interactions, player, christian: kylie, self: this };
      player.update(dt);
      if (!this._murmur) {
        this._murmur = null;
        try { this._murmur = positionalLoop({ type: 'noise', freq: 320, x: 0, z: 0, maxDist: 26, gain: 0.05, rate: 4 }); } catch {}
      }
      if (this._murmur) this._murmur.update(player.person.group.position.x, player.person.group.position.z);
      chatter.update(dt);
      pickupsC.update(dt, kylie.group.position);
      followCam.update(dt, kylie.group.position);
      const nearI = interactions.nearest(kylie.group.position);
      const promptEl = document.getElementById('interact-prompt');
      if (nearI && !player.frozen) {
        promptEl.textContent = 'E — ' + nearI.label;
        promptEl.classList.remove('hidden');
      } else if (promptEl) promptEl.classList.add('hidden');
      if (nearI && !player.frozen && input.consumeInteract()) nearI.action();
      if (st.active) pickups.update(dt, kylie.group.position);
      // shoppers pace the aisles
      for (const sh of shoppers) {
        sh.p.group.position.x += sh.dir * sh.speed * dt;
        if (sh.p.group.position.x > 14) sh.dir = -1;
        if (sh.p.group.position.x < -14) sh.dir = 1;
        sh.p.group.rotation.y = sh.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        sh.p.animateWalk(dt, sh.speed);
      }
      if (st.active) {
        st.timeLeft -= dt;
        hudText();
        if (st.timeLeft <= 0) finish(false);
      }
    },
  };
}
