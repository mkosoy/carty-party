import * as THREE from 'three';
import { sfxChime, positionalLoop } from '../engine/sfx.js';
import { makePerson, playerIdentity } from '../engine/character.js';
import { FollowCam, PlayerController, Interactions, showObjective, setObjective, Pickups, phoneText, GuideMarker } from '../engine/core.js';
import { inventory, makeCameraMesh, makeRecordMesh, makeChatter } from '../engine/collectibles.js';

// Yo Yogi Sushi — downtown crown / rio, Gaithersburg. The whole drive chapter
// is a race to get here before 9pm. Conveyor belt sushi, warm wood, closing soon.
export async function yogiScene(game) {
  const { scene, camera, input, dialogue, faces } = game;

  scene.background = new THREE.Color(0x241c26);
  scene.fog = new THREE.Fog(0x241c26, 26, 60);
  scene.add(new THREE.AmbientLight(0xffe8d0, 1.5));
  const key = new THREE.DirectionalLight(0xfff4e0, 0.7);
  key.position.set(4, 12, 5);
  key.castShadow = true;
  if (window.__keyLight) window.__keyLight.castShadow = false; // this scene lights its own shadows — the baseline key casting too would double the shadow pass
  scene.add(key);

  const mat = (c) => new THREE.MeshLambertMaterial({ color: c });

  // white tile floor with a pink grout grid
  const tileC = document.createElement('canvas');
  tileC.width = 128; tileC.height = 128;
  const tc = tileC.getContext('2d');
  tc.fillStyle = '#6a4a34'; tc.fillRect(0, 0, 128, 128);
  tc.strokeStyle = '#543a28'; tc.lineWidth = 3;
  tc.strokeRect(0, 0, 128, 128);
  const tileT = new THREE.CanvasTexture(tileC);
  tileT.wrapS = tileT.wrapT = THREE.RepeatWrapping;
  tileT.repeat.set(12, 8);
  tileT.colorSpace = THREE.SRGBColorSpace;
  const floor = new THREE.Mesh(new THREE.BoxGeometry(30, 0.2, 20), new THREE.MeshStandardMaterial({ map: tileT, roughness: 0.8, metalness: 0.0 }));
  floor.receiveShadow = true;
  scene.add(floor);
  // walls: hot pink accent back wall, cream sides
  for (const [w, h, d, x, z, c] of [
    [30, 5.5, 0.4, 0, -10, 0x8a2030], [30, 5.5, 0.4, 0, 10, 0x4a3a2c], [0.4, 5.5, 20, -15, 0, 0x4a3a2c], [0.4, 5.5, 20, 15, 0, 0x4a3a2c],
  ]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c));
    wall.position.set(x, h / 2, z);
    scene.add(wall);
  }
  const bounds = [
    { minX: -15, maxX: 15, minZ: -10.4, maxZ: -9.9 }, { minX: -15, maxX: 15, minZ: 9.9, maxZ: 10.4 },
    { minX: -15.4, maxX: -14.9, minZ: -10.4, maxZ: 10.4 }, { minX: 14.9, maxX: 15.4, minZ: -10.4, maxZ: 10.4 },
  ];

  // YO YOGI neon sign on the pink wall
  const neonC = document.createElement('canvas');
  neonC.width = 512; neonC.height = 128;
  const nc = neonC.getContext('2d');
  nc.fillStyle = '#00000000';
  nc.font = 'bold 80px Georgia';
  nc.textAlign = 'center';
  nc.shadowColor = '#ff5040'; nc.shadowBlur = 24;
  nc.fillStyle = '#ffe0c8';
  nc.fillText('yo yogi', 256, 90);
  const neonT = new THREE.CanvasTexture(neonC);
  neonT.colorSpace = THREE.SRGBColorSpace;
  const neon = new THREE.Mesh(new THREE.PlaneGeometry(8, 2), new THREE.MeshBasicMaterial({ map: neonT, transparent: true }));
  neon.position.set(0, 4.2, -9.75);
  scene.add(neon);

  // menu board
  const menuC = document.createElement('canvas');
  menuC.width = 512; menuC.height = 256;
  const mc = menuC.getContext('2d');
  mc.fillStyle = '#28202a'; mc.fillRect(0, 0, 512, 256);
  mc.fillStyle = '#ffd0e8'; mc.font = 'bold 34px Georgia'; mc.textAlign = 'center';
  mc.fillText('TONIGHT\u2019S ROLLS', 256, 44);
  mc.font = '24px Georgia'; mc.fillStyle = '#f0e8d8'; mc.textAlign = 'left';
  const flavors = ['california roll', 'spicy tuna', 'dragon roll', 'salmon nigiri', 'the bronco special', 'veggie crunch'];
  flavors.forEach((f, i) => mc.fillText('• ' + f, 60 + (i % 2) * 220, 90 + Math.floor(i / 2) * 48));
  const menuT = new THREE.CanvasTexture(menuC);
  menuT.colorSpace = THREE.SRGBColorSpace;
  const menu = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 2.75), new THREE.MeshBasicMaterial({ map: menuT }));
  menu.position.set(-8, 3.4, -9.78);
  scene.add(menu);

  // sushi bar along the back wall: dark counter, display case, itamae behind
  const sushiBar = new THREE.Mesh(new THREE.BoxGeometry(14, 1.0, 1.2), new THREE.MeshStandardMaterial({ color: 0x3a2a1e, roughness: 0.4 }));
  sushiBar.position.set(-0.5, 0.5, -8.8);
  scene.add(sushiBar);
  const caseGlass = new THREE.Mesh(new THREE.BoxGeometry(10, 0.7, 0.9), new THREE.MeshStandardMaterial({ color: 0xc8e8f0, transparent: true, opacity: 0.25, roughness: 0.55, metalness: 0.0 }));
  caseGlass.position.set(-1.5, 1.4, -8.8);
  scene.add(caseGlass);
  // fish in the case
  const fishColors = [0xff8060, 0xffb080, 0xf0f0e8, 0xe85858, 0xffd0a0, 0x98c8a8];
  for (let i = 0; i < 6; i++) {
    const fillet = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.3), new THREE.MeshStandardMaterial({ color: fishColors[i], roughness: 0.5 }));
    fillet.position.set(-5.5 + i * 1.5, 1.15, -8.8);
    scene.add(fillet);
  }
  // hanging red lanterns along the bar
  for (let i = 0; i < 4; i++) {
    const lant = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshStandardMaterial({ color: 0xd83030, emissive: 0xff4020, emissiveIntensity: 0.5 }));
    lant.scale.y = 1.25;
    lant.position.set(-6 + i * 3.6, 3.4, -7.8);
    scene.add(lant);
    const glow = new THREE.PointLight(0xff6040, 1.6, 4);
    glow.position.set(-6 + i * 3.6, 3.2, -7.6);
    scene.add(glow);
  }
  // warm ceiling — kills the black void overhead
  const ceil2 = new THREE.Mesh(new THREE.BoxGeometry(30.5, 0.2, 20.5), new THREE.MeshLambertMaterial({ color: 0x4a4038 }));
  ceil2.position.set(0, 5.55, 0);
  scene.add(ceil2);
  // soft warm ceiling fill light so the room reads like a bright casual restaurant
  const fill = new THREE.PointLight(0xfff0dd, 3.6, 22);
  fill.position.set(0, 4.2, 0);
  scene.add(fill);

  // noren curtain strips over the kitchen door
  for (let i = 0; i < 4; i++) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 1.4), new THREE.MeshLambertMaterial({ color: 0x28406a, side: THREE.DoubleSide }));
    strip.position.set(6.2 + i * 0.58, 3.2, -9.7);
    scene.add(strip);
  }
  // ----- the conveyor belt: ellipse loop around the room center -----
  const beltGroup = new THREE.Group();
  const beltTop = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.42, 8, 40), new THREE.MeshStandardMaterial({ color: 0x7a7a84, roughness: 0.62, metalness: 0.18 }));
  beltTop.rotation.x = Math.PI / 2;
  beltTop.scale.set(1.25, 1, 0.75);
  beltTop.position.y = 1.0;
  beltGroup.add(beltTop);
  const beltBase = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.46, 8, 40), new THREE.MeshLambertMaterial({ color: 0x2e2e36 }));
  beltBase.rotation.x = Math.PI / 2;
  beltBase.scale.set(1.25, 1, 0.75);
  beltBase.position.y = 0.85;
  beltGroup.add(beltBase);
  beltGroup.position.set(-1, 0, 0.5);
  scene.add(beltGroup);
  // sushi plates riding the belt
  const plateTypes = [
    { key: 'tuna', color: 0xe85050, label: 'spicy tuna' },
    { key: 'salmon', color: 0xff9860, label: 'salmon nigiri' },
    { key: 'cali', color: 0xf0e8c8, label: 'california roll' },
    { key: 'veggie', color: 0x78c868, label: 'veggie crunch' },
  ];
  const beltPlates = [];
  for (let i = 0; i < 8; i++) {
    const pg = new THREE.Group();
    const pt = plateTypes[i % 4];
    // kaiten-zushi authenticity: plate color codes the dish — and reads across the room
    const plateColors = { tuna: 0xd83030, salmon: 0xf0f0f0, cali: 0x3050c0, veggie: 0x30a050 };
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.05, 14), new THREE.MeshStandardMaterial({ color: plateColors[pt.key], roughness: 0.2 }));
    pg.add(plate);
    for (let b = 0; b < 2; b++) {
      const bite = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.2), new THREE.MeshStandardMaterial({ color: pt.color, roughness: 0.55 }));
      bite.position.set(-0.09 + b * 0.19, 0.1, 0);
      pg.add(bite);
    }
    pg.userData.type = pt.key;
    pg.userData.t = (i / 8) * Math.PI * 2;
    beltGroup.add(pg);
    beltPlates.push(pg);
  }
  bounds.push({ minX: -8.5, maxX: 6, minZ: -10.4, maxZ: -8.2 });
  bounds.push({ minX: -5.6, maxX: 3.8, minZ: -2.4, maxZ: 3.6 });

  // toppings bar — long counter with little colorful bins
  const barTop = new THREE.Mesh(new THREE.BoxGeometry(7, 0.12, 1.4), new THREE.MeshStandardMaterial({ color: 0x3a2a1e, roughness: 0.4 }));
  barTop.position.set(-8, 0.95, 2);
  scene.add(barTop);
  const barBody = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.9, 1.2), mat(0x54382a));
  barBody.position.set(-8, 0.45, 2);
  scene.add(barBody);
  const topColors = [0xe8a0a8, 0x78a858, 0x3a3a30, 0xd8d0c0, 0xe8a0a8, 0x78a858, 0x3a3a30, 0xd8d0c0, 0xc85848, 0xf0e8d8];
  for (let i = 0; i < 10; i++) {
    const bin = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 0.5), new THREE.MeshStandardMaterial({ color: 0xd8d8e0, roughness: 0.3, metalness: 0.5 }));
    bin.position.set(-10.6 + i * 0.58, 1.06, 2);
    scene.add(bin);
    const fill = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.42), new THREE.MeshStandardMaterial({ color: topColors[i], roughness: 0.9 }));
    fill.position.set(-10.6 + i * 0.58, 1.12, 2);
    scene.add(fill);
  }
  bounds.push({ minX: -11.5, maxX: -4.5, minZ: 1.3, maxZ: 2.7 });

  // the pickup counter along the east wall
  const counter = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.0, 8), new THREE.MeshStandardMaterial({ color: 0xf0e8f0, roughness: 0.25 }));
  counter.position.set(11, 0.5, 0);
  scene.add(counter);
  bounds.push({ minX: 10.3, maxX: 11.7, minZ: -4, maxZ: 4 });
  // cup stack on the counter
  for (let i = 0; i < 3; i++) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.28, 10), mat(0xfff8f0));
    cup.position.set(10.9, 1.15 + i * 0.12, -3);
    scene.add(cup);
  }

  // tables with stools
  for (const [tx, tz] of [[2, 5], [-2, 7], [5, 7.5]]) {
    const table = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.08, 16), new THREE.MeshStandardMaterial({ color: 0x4a3626, roughness: 0.35 }));
    table.position.set(tx, 0.85, tz);
    scene.add(table);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.85, 8), mat(0x909098));
    leg.position.set(tx, 0.42, tz);
    scene.add(leg);
    for (const [ox, oz] of [[0.9, 0], [-0.9, 0], [0, 0.9]]) {
      const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.5, 10), mat(0x6a3040));
      stool.position.set(tx + ox, 0.25, tz + oz);
      scene.add(stool);
    }
    bounds.push({ minX: tx - 0.75, maxX: tx + 0.75, minZ: tz - 0.75, maxZ: tz + 0.75 });
  }

  // storefront windows on the south wall — strip-mall parking lot at night
  for (const wx of [-8, 0, 8]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 2.8), new THREE.MeshBasicMaterial({ color: 0x101828 }));
    win.position.set(wx, 3.2, 9.78);
    win.rotation.y = Math.PI;
    scene.add(win);
    // sodium parking lot lights
    for (let l = 0; l < 2; l++) {
      const lamp = new THREE.Mesh(new THREE.CircleGeometry(0.14, 8), new THREE.MeshBasicMaterial({ color: 0xffc860 }));
      lamp.position.set(wx - 1.6 + l * 3.2, 3.6, 9.75);
      lamp.rotation.y = Math.PI;
      scene.add(lamp);
    }
  }

  // CLOSES AT 9 sign — the legend itself
  const signC = document.createElement('canvas');
  signC.width = 256; signC.height = 128;
  const sc = signC.getContext('2d');
  sc.fillStyle = '#fff8e8'; sc.fillRect(0, 0, 256, 128);
  sc.fillStyle = '#c03050'; sc.font = 'bold 30px Georgia'; sc.textAlign = 'center';
  sc.fillText('CLOSES AT 9', 128, 58);
  sc.font = '18px Georgia'; sc.fillStyle = '#604858';
  sc.fillText('no exceptions. not even you.', 128, 92);
  const signT = new THREE.CanvasTexture(signC);
  signT.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.1), new THREE.MeshBasicMaterial({ map: signT }));
  sign.position.set(8, 3.2, -9.78);
  scene.add(sign);

  // the teenage employee behind the counter, plus two customers
  const employee = makePerson({ top: 0xf0f0e8, bottom: 0x3a3a42, hair: 0x4a2e18, hairStyle: 'bun', skin: 0xc89878, name: 'Kayla' });
  employee.group.position.set(4.5, 0, -8.0);
  employee.group.rotation.y = Math.PI;
  scene.add(employee.group);
  const visitors = [employee];
  for (const [vx, vz, vr, top, hair] of [[3, 5.8, -2.6, 0x5a7a9a, 0x2a1a10], [-1.4, 6.6, 2.8, 0x8a5a7a, 0x6a4a2e]]) {
    const cust = makePerson({ top, bottom: 0x2c2c34, hair, hairStyle: Math.random() > 0.5 ? 'long' : 'short', skin: 0xd8a880 });
    cust.group.position.set(vx, 0, vz);
    cust.group.rotation.y = vr;
    scene.add(cust.group);
    visitors.push(cust);
  }

  // ---- the player ----
  const hero = makePerson({ photo: faces.christian, top: 0x4a5a6a, bottom: 0x2c2c34, hair: 0x6a4a2e, skin: 0xd8a880, ...playerIdentity(faces) });
  hero.group.position.set(0, 0, -7);
  hero.group.rotation.y = Math.PI; // face the belt — the camera behind has the whole room instead of crushing into the sushi bar
  scene.add(hero.group);
  const player = new PlayerController(hero, input, bounds);
  const followCam = new FollowCam(camera);
  followCam.setRoom(-14.5, 14.5, -9.5, 9.5);
  followCam.snap(hero.group.position, hero.group.rotation.y);

  // mochi freezer + specials board visuals — anchors for the flavor interactions
{
  const frz = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.1, 0.7), new THREE.MeshLambertMaterial({ color: 0xe8ecef }));
  frz.position.set(-8, 0.55, -0.9);
  scene.add(frz);
  const frzTop = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.06, 0.6), new THREE.MeshLambertMaterial({ color: 0x9ab8c8 }));
  frzTop.position.set(-8, 1.12, -0.9);
  scene.add(frzTop);
  for (let mi = 0; mi < 3; mi++) {
    const mochi = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshLambertMaterial({ color: [0x9ad0a0, 0xf0e0e8, 0xe8d0a0][mi] }));
    mochi.position.set(-8.4 + mi * 0.4, 1.2, -0.9);
    scene.add(mochi);
  }
  const spC = document.createElement('canvas'); spC.width = 128; spC.height = 160;
  const spx = spC.getContext('2d');
  spx.fillStyle = '#1a1a22'; spx.fillRect(0, 0, 128, 160);
  spx.fillStyle = '#ffd880'; spx.font = 'bold 20px Arial'; spx.textAlign = 'center';
  spx.fillText('TODAY', 64, 36);
  spx.font = '15px Arial'; spx.fillStyle = '#e8e0d0';
  spx.fillText('salmon — the move', 64, 70);
  spx.fillText('no bronco special', 64, 100);
  spx.fillText('closes at 9!!', 64, 130);
  const spT = new THREE.CanvasTexture(spC);
  const spBoard = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.0), new THREE.MeshBasicMaterial({ map: spT }));
  spBoard.position.set(8, 1.7, 4.2);
  spBoard.rotation.y = Math.PI;
  scene.add(spBoard);
}

  const interactions = new Interactions(scene);
  const say = (lines) => async () => { player.frozen = true; await dialogue.play(lines); player.frozen = false; };

  // ---- the conveyor grab minigame ----
  // plates circle the belt; your order ticket names a plate; press E when the
  // right plate crosses the glowing grab zone. five orders, belt speeds up.
  const st = { active: false, done: false, round: 0, score: 0, order: null, beltSpeed: 0.5 };
  const hud = document.createElement('div');
  hud.style.cssText = 'position:fixed;top:112px;left:50%;transform:translateX(-50%);background:rgba(20,10,10,.85);color:#ffe0c8;padding:8px 18px;border-radius:12px;font-family:Georgia;font-size:16px;z-index:30;display:none';
  hud.classList.add('scene-dom-extra');
  document.body.appendChild(hud);
  // grab zone marker on the east rim of the belt
  const grabRing = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.045, 8, 20), new THREE.MeshBasicMaterial({ color: 0x60ff80 }));
  grabRing.rotation.x = Math.PI / 2;
  grabRing.position.set(4.25, 1.12, 0);
  grabRing.visible = false;
  beltGroup.add(grabRing);


  // interior enrichment: ukiyo-e wave prints, hanging menu boards, floor variation
  function waveArt(x, y, z, w, h, variant) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 160;
    const x2 = c.getContext('2d');
    x2.fillStyle = '#e8dcc0';
    x2.fillRect(0, 0, 256, 160);
    // stylized waves — layered arcs
    const cols = ['#2a4a7a', '#3a6a9a', '#5a8aba'];
    for (let row = 0; row < 3; row++) {
      x2.fillStyle = cols[(row + variant) % 3];
      x2.beginPath();
      x2.moveTo(0, 160);
      for (let wx = 0; wx <= 256; wx += 8) {
        x2.lineTo(wx, 70 + row * 26 + Math.sin((wx + variant * 40) * 0.05 + row) * 14);
      }
      x2.lineTo(256, 160);
      x2.closePath();
      x2.fill();
    }
    // sun/moon disc
    x2.fillStyle = variant % 2 ? '#c84838' : '#e8b830';
    x2.beginPath();
    x2.arc(200, 40, 20, 0, Math.PI * 2);
    x2.fill();
    // foam dots
    x2.fillStyle = 'rgba(255,255,255,0.7)';
    for (let i = 0; i < 20; i++) {
      x2.beginPath();
      x2.arc(Math.random() * 256, 60 + Math.random() * 60, 1.5, 0, Math.PI * 2);
      x2.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }));
    m.position.set(x, y, z);
    scene.add(m);
    // frame
    const fr = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, h + 0.1, 0.04), mat(0x2a1a10));
    fr.position.set(x, y, z - 0.03);
    scene.add(fr);
  }
  waveArt(-6, 3.6, -9.75, 2.6, 1.6, 0);
  waveArt(-2.5, 3.6, -9.75, 2.2, 1.4, 1);
  waveArt(5.8, 3.6, -9.75, 2.4, 1.5, 2);
  // hanging wooden menu boards over the bar
  const dishes = [['maguro', 6], ['sake', 5], ['toro', 9], ['uni', 8], ['edamame', 4], ['miso', 3]];
  dishes.forEach((d, i) => {
    const c = document.createElement('canvas');
    c.width = 96; c.height = 160;
    const x2 = c.getContext('2d');
    x2.fillStyle = '#c8a060';
    x2.fillRect(0, 0, 96, 160);
    x2.fillStyle = '#2a1a10';
    x2.font = 'bold 15px Georgia';
    x2.textAlign = 'center';
    x2.fillText(d[0], 48, 70);
    x2.font = 'bold 18px Georgia';
    x2.fillText('$' + d[1], 48, 100);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const bd = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.85), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8, side: THREE.DoubleSide }));
    bd.position.set(-3.5 + i * 1.4, 3.1, -8.55);
    bd.rotation.x = 0.06;
    scene.add(bd);
    const str = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.9), mat(0x1a1a1a));
    str.position.set(-3.5 + i * 1.4, 3.95, -8.55);
    scene.add(str);
  });

  // sushi chef behind the counter — white coat, headband, mid-prep
const chef = makePerson({ top: 0xf0f0f0, bottom: 0x303038, skin: 0xe8c098, hair: 0x181818, hairStyle: 'short', name: 'Chef' });
chef.group.position.set(0, 0, -3.2);
chef.group.rotation.y = Math.PI;
scene.add(chef.group);
const chefHat = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.17, 0.14, 10), new THREE.MeshLambertMaterial({ color: 0xffffff }));
chefHat.position.y = 2.0;
chef.group.add(chefHat);

interactions.add({
    pos: new THREE.Vector3(-5, 0, -4), radius: 2.0, label: 'The conveyor belt',
    action: async () => {
      await dialogue.play([{ speaker: 'Christian', text: 'The belt never stops. Plates orbit the room like little sushi satellites. Somewhere a salmon nigiri has done forty laps.' },
        { speaker: 'Olivia', text: 'Rule one of belt sushi: if you hesitate, it is gone. Rule two: the good stuff always passes when you are mid-chew.' }]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(5, 0, -5), radius: 2.0, label: 'The wave print',
    action: async () => {
      await dialogue.play([{ speaker: 'Christian', text: 'The great wave. Every sushi place has one. It is basically a license to serve fish.' }]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(0, 0, 3), radius: 2.2, label: 'The lanterns',
    action: async () => {
      await dialogue.play([{ speaker: 'Christian', text: 'Red lanterns, warm light, the whole room glows like the inside of a paper lamp. Downtown Crown does not deserve a place this cozy.' }]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-4, 0, -8.5), radius: 2.0, label: 'Plate prices',
    action: async () => {
      await dialogue.play([
        { speaker: 'Christian', text: 'red is three bucks, gold is seven. the gold plate is always the one drifting past exactly when your guard is down. it knows. it KNOWS.' },
        { speaker: 'Olivia', text: 'budget behavior is simple: only grab gold if it has toro on it. those are the rules. I do not make the rules. actually I do.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(4.6, 0, -1.6), radius: 1.8, label: 'The hot water tap',
    action: async () => {
      await dialogue.play([
        { speaker: 'Olivia', text: 'The hot water tap. Free matcha powder, unlimited green tea. the single best deal in this or any restaurant.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(0, 0, -8), radius: 2.4, label: 'The sacred sign', once: true,
    action: async () => {
      player.frozen = true;
      await dialogue.play([
        { speaker: 'Christian', text: 'CLOSES AT 9. Underlined twice. It is a sushi place, not a nightclub.' },
        { speaker: 'Olivia', text: 'They mean it too. Once they flipped the sign while I was mid-order. I respect it, honestly. Boundaries.' },
      ]);
      player.frozen = false;
    },
  });
  interactions.add({
    pos: new THREE.Vector3(3.6, 0, 0.5), radius: 2.4, label: 'Grab from the conveyor belt',
    action: async () => {
      if (st.active || st.done) return;
      player.frozen = true;
      await dialogue.play([
        { speaker: 'Kayla', text: 'You want to try the belt? Fine — watch the ticket, grab the plate it says WHEN it passes right in front of you.' },
        { speaker: 'Christian', text: 'Five orders. The bronco special had better be real.' },
        { speaker: 'Kayla', text: 'Press E as the right plate crosses the glowing grab zone. Grab the wrong plate and the itamae judges you.' },
      ]);
      player.frozen = false;
      st.active = true;
      st.round = 0;
      st.score = 0;
      st.order = plateTypes[Math.floor(Math.random() * 4)];
      hud.style.display = 'block';
      grabRing.visible = true;
      setObjective('press E when the right plate crosses the glowing zone!');
    },
  });

  interactions.add({ pos: new THREE.Vector3(-8, 0, 2), radius: 2.2, label: 'The condiment station', action: say([
    { speaker: 'Christian', text: 'Pickled ginger, wasabi, the good soy. The wasabi-to-courage ratio here is deeply personal.' },
  ]) });
  interactions.add({ pos: new THREE.Vector3(8, 0, -7), radius: 2.4, label: 'The CLOSES AT 9 sign', action: say([
    { speaker: 'Christian', text: 'The sign that launched a hundred highway merges. Sacred text. The constitution of Gaithersburg.' },
  ]) });
  interactions.add({ pos: new THREE.Vector3(-8, 0, -7), radius: 2.6, label: 'The sushi case', action: say([
    { speaker: 'Kayla', text: 'The salmon is the move. The bronco special is not on the menu, do not ask about the bronco special.' },
  ]) });
  interactions.add({ pos: new THREE.Vector3(2, 0, 5), radius: 2.2, label: 'The window seats', action: say([
    { speaker: 'Christian', text: 'Half of MoCo\u2019s big decisions got made over conveyor sushi. Also at least three breakups per winter.' },
    { speaker: 'Kayla', text: 'Four. There were four breakups this winter. I count. It is the only joy I get.' },
    { speaker: 'Christian', text: 'The belt keeps turning either way. There is a lesson in that.' },
    { speaker: 'Kayla', text: 'The lesson is tip your server. We close at 9.' },
  ]) });

  const pickups = new Pickups(scene);
  const invC = inventory();
  pickups.add(makeCameraMesh(), -13.5, 8.5, 'camera-yogi-1', () => { invC.cameras++; sfxChime(); showObjective('📷 vintage camera for Stacy — abandoned at the window seat!', 2500); });
  pickups.add(makeRecordMesh(), 13.5, 8.5, 'record-yogi-1', () => { invC.records++; sfxChime(); showObjective('🎵 vinyl record — someone traded it for sushi!', 2500); });

  const chatter = makeChatter(scene, visitors, ['🍣','🍱','😋','🥢','💬']);
  setTimeout(() => phoneText('Kayla', 'you made it before 9. I am almost impressed. the belt waits for no one'), 6000);
  window.__sceneHint = 'WASD — move · E — interact · grab sushi off the conveyor belt';
  setObjective('Yo Yogi — grab plates from the conveyor belt when they cross the glowing zone.');
  // ===== conveyor sushi authenticity: hot water tap, plate price legend, tea =====
  // plate-price legend board — real kaiten joints price by plate color
  const lgC = document.createElement('canvas');
  lgC.width = 256; lgC.height = 160;
  const lg = lgC.getContext('2d');
  lg.fillStyle = '#f8f0e0'; lg.fillRect(0, 0, 256, 160);
  lg.fillStyle = '#2a2a2a'; lg.font = 'bold 17px Arial'; lg.textAlign = 'center';
  lg.fillText('PLATE PRICES', 128, 24);
  const prices = [['#e03040', '$3'], ['#3050e0', '$4'], ['#30b050', '$5'], ['#e0a020', '$6'], ['#c040c0', '$7']];
  prices.forEach(([c, p], i) => {
    lg.fillStyle = c;
    lg.beginPath(); lg.arc(40 + i * 44, 70, 14, 0, 7); lg.fill();
    lg.fillStyle = '#2a2a2a'; lg.font = 'bold 13px Arial';
    lg.fillText(p, 40 + i * 44, 108);
  });
  interactions.add({
    pos: new THREE.Vector3(-8, 0, 0), radius: 2.3, label: 'The mochi freezer',
    action: async () => {
      await dialogue.play([
        { speaker: 'Olivia', text: 'The mochi freezer. Green tea mochi ice cream is the correct end to a conveyor meal. This is not an opinion, it is physics.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(8, 0, 5), radius: 2.3, label: 'The specials board',
    action: async () => {
      await dialogue.play([
        { speaker: 'Christian', text: 'the specials board. chef\u2019s choice is a trust exercise. the bronco special remains, as always, not on the menu.' },
      ]);
    },
  });
  lg.font = 'italic 11px Arial';
  lg.fillText('the gold one is a trap. respect the gold one.', 128, 145);
  const lgT = new THREE.CanvasTexture(lgC);
  lgT.colorSpace = THREE.SRGBColorSpace;
  const legend = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), new THREE.MeshStandardMaterial({ map: lgT, roughness: 0.9 }));
  legend.position.set(-4, 2.2, -9.8);
  scene.add(legend);
  // hot water tap at the counter — every real kaiten bar has one for matcha tea
  const tapG = new THREE.Group();
  const tapBody = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.3, 8), new THREE.MeshStandardMaterial({ color: 0xc0c0c8, metalness: 0.8, roughness: 0.25 }));
  tapBody.position.y = 0.15; tapG.add(tapBody);
  const tapSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.18, 6), new THREE.MeshStandardMaterial({ color: 0xc0c0c8, metalness: 0.8, roughness: 0.25 }));
  tapSpout.rotation.x = 0.9; tapSpout.position.set(0, 0.26, 0.07); tapG.add(tapSpout);
  tapG.position.set(4.6, 1.15, -1.6);
  scene.add(tapG);
  // tea cups lined along the counter
  for (let tc2 = 0; tc2 < 4; tc2++) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.09, 8), mat(0x3a6a4a));
    cup.position.set(3.9 + tc2 * 0.35, 1.12, -1.7);
    scene.add(cup);
  }

  const guide = new GuideMarker(scene);
  guide.setTarget(4.25, 0);

  setTimeout(() => phoneText('Olivia', 'they close at 9. it is 8:40. order everything. trust me.'), 8000);
  setTimeout(() => phoneText('Jim', 'the unagi. you want the unagi. tell them jim sent you, it means nothing but say it anyway'), 17000);
  return {
    update(dt) {
      guide.update(dt, player.person ? player.person.group.position : player.group.position);
      window.__sceneHooks = { interactions, player, christian: hero, self: this };
      player.update(dt);
      // ambient kitchen sizzle and chatter
      if (!this._amb) { try { this._amb = positionalLoop({ type: 'noise', freq: 380, x: 0, z: 0, maxDist: 22, gain: 0.04, rate: 4 }); } catch {} }
      if (this._amb) this._amb.update(player.person.group.position.x, player.person.group.position.z);
      chatter.update(dt);
      followCam.update(dt, hero.group.position);
      pickups.update(dt, hero.group.position);
      // plates ride the belt forever — even outside the minigame it is alive
      const tt3 = performance.now() / 1000;
      for (const pg of beltPlates) {
        pg.userData.t += dt * (st.active ? st.beltSpeed + st.round * 0.09 : 0.28);
        const t2 = pg.userData.t % (Math.PI * 2);
        pg.position.set(Math.cos(t2) * 3.4 * 1.25, 1.08, Math.sin(t2) * 3.4 * 0.75);
        pg.rotation.y = -t2;
        // ordered plate glows so you can spot it coming around the belt
        const isTarget = st.active && st.order && pg.userData.type === st.order.key;
        pg.children.forEach((ch, ci) => {
          if (ci > 0 && ch.material) ch.material.emissive = new THREE.Color(isTarget ? 0x30ff60 : 0x000000);
          if (ci > 0 && ch.material) ch.material.emissiveIntensity = isTarget ? 0.45 + Math.sin(tt3 * 5) * 0.3 : 0;
        });
      }

      const nearI = interactions.nearest(hero.group.position);
      const promptEl = document.getElementById('interact-prompt');
      const grabReady = st.active && Math.hypot(hero.group.position.x - 3.6, hero.group.position.z - 0.5) < 3.0;
      if (st.active && grabReady) {
        promptEl.textContent = 'E — grab the plate!';
        promptEl.classList.remove('hidden');
      } else if (nearI && !player.frozen) {
        promptEl.textContent = 'E — ' + nearI.label;
        promptEl.classList.remove('hidden');
      } else if (promptEl) promptEl.classList.add('hidden');

      if (input.consumeInteract()) {
        if (st.active && grabReady && !player.frozen) {
          // which plate is in the grab zone? belt-local x near max (cos(t) ~ 1, sin ~ 0)
          let bestP = null, bestD = 0.8;
          for (const pg of beltPlates) {
            const d = Math.hypot(pg.position.x - 4.25, pg.position.z - 0);
            if (d < bestD) { bestD = d; bestP = pg; }
          }
          if (!bestP) {
            showObjective('nothing there! grabbed air.', 1300);
          } else if (bestP.userData.type === st.order.key) {
            st.score += 20;
            sfxChime();
            showObjective('GOT IT — ' + st.order.label + '! +$20', 1500);
            st.round++;
          } else {
            st.score = Math.max(0, st.score - 5);
            showObjective('wrong plate! the itamae sighs. -$5', 1500);
            st.round++;
          }
          if ((bestP || !bestP) && st.round > 0 && (bestP === null || true)) {
            // new order if round advanced
          }
          if (st.round >= 5) {
            st.active = false;
            st.done = true;
            hud.style.display = 'none';
            grabRing.visible = false;
            const lines = st.score >= 80
              ? [{ speaker: 'Kayla', text: 'Five-for-five off a moving belt. You are officially the bronco special.' }, { speaker: 'Christian', text: 'Tell the sign. The sign should know what I am.' }]
              : st.score >= 40
                ? [{ speaker: 'Kayla', text: 'Respectable belt work! You only mildly embarrassed yourself. Come back anytime before 9.' }]
                : [{ speaker: 'Kayla', text: 'You grabbed everything except the food. Impressive, in a way. We close at 9 — practice is over.' }];
            player.frozen = true;
            dialogue.play(lines).then(() => {
              player.frozen = false;
              if (st.score >= 40) try { localStorage.setItem('cp-done-yogi', '1'); } catch {}
              setTimeout(() => { if (window.__showMap) window.__showMap(); }, 2500);
            });
          } else if (bestP) {
            st.order = plateTypes[Math.floor(Math.random() * 4)];
          }
        } else if (nearI && !player.frozen) nearI.action();
      }

      if (st.active) hud.innerHTML = `🍣 order ${st.round + 1}/5: <b>${st.order ? st.order.label : ''}</b> · 💰 $${st.score}`;
      // walking away abandons the shift — dismiss everything cleanly
      if (st.active && Math.hypot(hero.group.position.x - 3.6, hero.group.position.z - 0.5) > 6.5) {
        st.active = false;
        st.round = 0;
        hud.style.display = 'none';
        grabRing.visible = false;
        showObjective('you walked off the belt line — the itamae takes the plates back.', 2600);
      }

      const t = performance.now() / 1000;
      for (const v of visitors) v.animateIdle(t);
      neon.material.opacity = 0.85 + Math.sin(t * 5.2) * 0.15;
    },
  };
}
