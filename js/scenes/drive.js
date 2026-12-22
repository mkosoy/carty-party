import { holidayWagon } from './wagon.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { sfxCrash, sfxHorn, sfxGobble, sfxBoost } from '../engine/sfx.js';
import { showObjective, setObjective, choice } from '../engine/core.js';
import { brickWall, asphalt, winterSky, skyDome, snowGround, snowSprite } from '../engine/textures.js';

// Scene 2 — the drive. Part A: cruise with radio stations. Part B: the Yo
// Yogi run — a lane-dodging timer game dodging dentists, environmental
// activists, club goers and AI data centers, with turkey speed boosts.
export async function driveScene(game) {
  const { scene, camera, input, dialogue } = game;
  const touch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  let disposed = false;
  const LANES = [-4.6, -2.3, 0, 2.3, 4.6];
  const oncomingLanes = [-16.5, -13.5, -10.5];
  const randomItem = items => items[Math.floor(Math.random() * items.length)];

  scene.background = new THREE.Color(0x9fb4d0);
  skyDome(scene, winterSky());
  scene.fog = new THREE.Fog(0x9ba2b4, 25, 140);
  scene.add(new THREE.AmbientLight(0xadc8fc, 0.58));
  const sun = new THREE.DirectionalLight(0xffb466, 1.08);
  sun.position.set(-10, 20, -10);
  scene.add(sun);

  const mat = (c) => new THREE.MeshLambertMaterial({ color: c });

  // Five playable lanes and a separate three-lane carriageway.
  const road = new THREE.Mesh(new THREE.BoxGeometry(14, 0.1, 400), new THREE.MeshStandardMaterial({ map: asphalt(1.5, 30), roughness: 0.95 }));
  road.receiveShadow = true;
  road.position.z = -100;
  scene.add(road);
  // Match the five playable lanes. Scrolling one repeating six-metre
  // section moves every dash, post and reflector without individual updates.
  const markings = new THREE.Group();
  scene.add(markings);
  const matrix = new THREE.Matrix4();
  const paint = new THREE.MeshBasicMaterial({ color: 0xe8edee });
  const dashes = new THREE.InstancedMesh(new THREE.BoxGeometry(.11, .012, 2.35), paint, 4 * 28);
  const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(.13, .64, .16), mat(0x707783), 56);
  const reflectors = new THREE.InstancedMesh(new THREE.BoxGeometry(.14, .12, .07),
    new THREE.MeshBasicMaterial({ color: 0xffb94c }), 56);
  for (let i = 0; i < 28; i++) {
    const z = 8 - i * 6;
    for (let lane = 0; lane < LANES.length - 1; lane++) {
      dashes.setMatrixAt(i * 4 + lane, matrix.makeTranslation(LANES[lane] + 1.15, .059, z));
    }
    for (let j = 0; j < 2; j++) {
      const side = j ? 1 : -1;
      posts.setMatrixAt(i * 2 + j, matrix.makeTranslation(side * 7.5, .34, z));
      reflectors.setMatrixAt(i * 2 + j, matrix.makeTranslation(side * 7.36, .7, z));
    }
  }
  markings.add(dashes, posts, reflectors);
  for (const side of [-1, 1]) {
    const shoulder = new THREE.Mesh(new THREE.BoxGeometry(.14, .014, 400),
      side > 0 ? paint : new THREE.MeshBasicMaterial({ color: 0xf7bd46 }));
    shoulder.position.set(side * 6.5, .058, -100);
    scene.add(shoulder);
  }
  // snow ground both sides
  const shoulderSnow = new THREE.MeshStandardMaterial({ map: snowGround(6, 30), roughness: 0.95 });
  for (const sx of [-1, 1]) {
    const g = new THREE.Mesh(new THREE.BoxGeometry(60, 0.1, 400), shoulderSnow);
    g.position.set(sx * 37, -0.02, -100);
    scene.add(g);
  }
  // trees + snowmen sprinkled on the shoulders
  const decor = [];
  const loader = new THREE.TextureLoader();
  const facade = loader.load('assets/tower.webp');
  const pine = loader.load('assets/pine.webp');
  pine.colorSpace = facade.colorSpace = THREE.SRGBColorSpace;
  const branches = new THREE.MeshBasicMaterial({ map: pine, alphaTest: .45 });
  const pineGeometry = new THREE.PlaneGeometry(6, 9);
  const pines = [];
  function plant(x, z, scale) {
    const tree = new THREE.Mesh(pineGeometry, branches);
    tree.position.set(x, scale * 4.45, z);
    tree.rotation.y = -Math.sign(x) * .63;
    tree.scale.setScalar(scale);
    tree.updateMatrix();
    pines.push(tree.matrix);
  }
  for (let i = 0; i < 48; i += window.__lowPower ? 2 : 1) {
    for (const side of [-1, 1]) plant(side * (19 + Math.random() * 6), -i * 6, 1 + Math.random() * 1.25);
  }
  const brickwork = new THREE.MeshStandardMaterial({ map: brickWall('#7a4436', 4, 1) });
  for (let i = 0; i < 60; i++) {
    const side = i % 2 ? 1 : -1;
    const z = -Math.floor(i / 2) * 10 - Math.random() * 2;
    if (Math.random() < 0.25) {
      // snowman: two white spheres + carrot
      const sm = new THREE.Group();
      const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 8), mat(0xffffff));
      const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 8), mat(0xffffff));
      b2.position.y = 0.75;
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.3, 6), mat(0xff7733));
      nose.position.set(0, 0.78, 0.34);
      nose.rotation.x = Math.PI / 2;
      sm.add(b1, b2, nose);
      sm.position.set(side * ((side < 0 ? 20 : 9) + Math.random() * 12), 0.5, z);
      scene.add(sm);
      decor.push(sm);
    } else if (Math.random() < 0.42) {
      plant(side * ((side < 0 ? 24 : 10) + Math.random() * 6), z, .64 + Math.random() * .62);
    } else if (Math.random() < 0.08) {
      // white spheroid water tower — peak suburban maryland
      const wt = new THREE.Group();
      const tank = new THREE.Mesh(new THREE.SphereGeometry(2.2, 12, 10), mat(0xdfe4ea));
      tank.position.y = 7.5;
      wt.add(tank);
      for (let li = 0; li < 4; li++) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 6.5, 6), mat(0xb8bec6));
        const a = (li / 4) * Math.PI * 2;
        leg.position.set(Math.cos(a) * 1.3, 3.2, Math.sin(a) * 1.3);
        leg.rotation.z = Math.cos(a) * 0.18;
        leg.rotation.x = -Math.sin(a) * 0.18;
        wt.add(leg);
      }
      const snowTop = new THREE.Mesh(new THREE.SphereGeometry(1.4, 10, 6, 0, Math.PI * 2, 0, Math.PI / 3), mat(0xf4f8ff));
      snowTop.position.y = 9.2;
      wt.add(snowTop);
      wt.position.set(side * (24 + Math.random() * 8), 0, z);
      scene.add(wt);
      decor.push(wt);
    } else if (Math.random() < 0.10) {
      // ag reserve red barn with snow roof — upper county moco
      const barn = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(5, 3, 4), mat(0x9a2828));
      body.position.y = 1.5;
      barn.add(body);
      const roof = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 5.2, 3, 1), mat(0xf4f8ff));
      roof.rotation.z = Math.PI / 2;
      roof.rotation.x = Math.PI / 2;
      roof.position.y = 3.1;
      roof.scale.set(0.5, 1, 1);
      barn.add(roof);
      const door = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.8, 0.1), mat(0xe8e0d0));
      door.position.set(0, 0.9, 2.02);
      barn.add(door);
      barn.position.set(side * (18 + Math.random() * 10), 0, z);
      scene.add(barn);
      decor.push(barn);
    } else if (Math.random() < 0.06) {
      // parked MCPS school bus — pure moco suburbia
      const bus = new THREE.Group();
      const busBody = new THREE.Mesh(new THREE.BoxGeometry(6.5, 2.2, 2.2), mat(0xd8a020));
      busBody.position.y = 1.4;
      bus.add(busBody);
      const busNose = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.4, 2.1), mat(0xd8a020));
      busNose.position.set(3.6, 1.0, 0);
      bus.add(busNose);
      const winStrip = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.6, 2.25), mat(0x2a3440));
      winStrip.position.y = 1.9;
      bus.add(winStrip);
      const busSnow = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.12, 2.3), mat(0xf4f8ff));
      busSnow.position.y = 2.56;
      bus.add(busSnow);
      for (const wx of [-2.2, 2.2]) {
        for (const wz of [-1.1, 1.1]) {
          const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.25, 10), mat(0x1a1a1a));
          wheel.rotation.x = Math.PI / 2;
          wheel.position.set(wx, 0.42, wz);
          bus.add(wheel);
        }
      }
      bus.rotation.y = side * 0.15;
      bus.position.set(side * ((side < 0 ? 24 : 11) + Math.random() * 5), 0, z);
      scene.add(bus);
      decor.push(bus);
    } else if (Math.random() < 0.5) {
      // strip mall — rockville pike energy: brick box, colorful awning, sign band
      const sm = new THREE.Group();
      const brick = new THREE.Mesh(new THREE.BoxGeometry(9 + Math.random() * 5, 3.2, 4), brickwork);
      brick.position.y = 1.6;
      sm.add(brick);
      const windows = new THREE.Mesh(new THREE.BoxGeometry(brick.geometry.parameters.width - .8, 1.6, .04),
        new THREE.MeshBasicMaterial({ map: facade }));
      windows.position.set(0, 1.1, 2);
      sm.add(windows);
      const awning = new THREE.Mesh(new THREE.BoxGeometry(brick.geometry.parameters.width, 0.5, 0.6), mat([0xc04040, 0x3070c0, 0x40a060, 0xd0a030][Math.floor(Math.random() * 4)]));
      awning.position.set(0, 2.2, 2.1);
      sm.add(awning);
      // real moco storefront names on the sign band — instantly recognizable roadside texture
      if (!window.__mocoStores) window.__mocoStores = ['RIO WASHINGTONIAN', 'KENTLANDS MARKET SQ', 'WESTFIELD MONTGOMERY', 'LAKEFOREST', 'COSTCO', 'DOWNTOWN CROWN', 'PIKE & ROSE', 'GIANT FOOD', 'CLARKSBURG OUTLETS', 'ROCKVILLE TOWN SQ', 'BETHESDA ROW', 'CABIN JOHN VILLAGE', 'WOODMONT BAKERY', 'SPICE XING', 'OLDE TOWNE GAITHERSBURG', 'GAITHERSBURG STATION'];
      const store = window.__mocoStores[Math.floor(Math.random() * window.__mocoStores.length)];
      const bc = document.createElement('canvas');
      bc.width = 512; bc.height = 48;
      const bcx = bc.getContext('2d');
      bcx.fillStyle = '#f0ead8';
      bcx.fillRect(0, 0, 512, 48);
      bcx.fillStyle = '#40342a';
      bcx.font = 'bold 30px Georgia';
      bcx.textAlign = 'center';
      bcx.fillText(store, 256, 35);
      const bt = new THREE.CanvasTexture(bc);
      bt.colorSpace = THREE.SRGBColorSpace;
      const band = new THREE.Mesh(new THREE.BoxGeometry(brick.geometry.parameters.width, 0.7, 0.15), new THREE.MeshStandardMaterial({ map: bt, roughness: 0.85 }));
      band.position.set(0, 3.2, 2.0);
      sm.add(band);
      const snowRoof = new THREE.Mesh(new THREE.BoxGeometry(brick.geometry.parameters.width + 0.2, 0.15, 4.2), mat(0xf4f8ff));
      snowRoof.position.y = 3.3;
      sm.add(snowRoof);
      sm.position.set(side * ((side < 0 ? 24 : 12) + Math.random() * 8), 0, z);
      sm.rotation.y = -side * Math.PI / 2;
      scene.add(sm);
      decor.push(sm);
    } else {
      // downtown bethesda style office block: glassy with snow cap
      const ob = new THREE.Group();
      const h = 6 + Math.random() * 8;
      const tower = new THREE.Mesh(new THREE.BoxGeometry(5 + Math.random() * 3, h, 5), new THREE.MeshStandardMaterial({ map: facade, roughness: .36, metalness: .25 }));
      tower.position.y = h / 2;
      ob.add(tower);
      const snowRoof = new THREE.Mesh(new THREE.BoxGeometry(tower.geometry.parameters.width + 0.2, 0.2, 5.2), mat(0xf4f8ff));
      snowRoof.position.y = h + 0.1;
      ob.add(snowRoof);
      ob.position.set(side * ((side < 0 ? 24 : 14) + Math.random() * 10), 0, z);
      scene.add(ob);
      decor.push(ob);
    }
  }
  // Wrap both copies together, with fog hiding the repeat boundary.
  const trees = new THREE.InstancedMesh(pineGeometry, branches, pines.length * 2);
  pines.forEach((transform, i) => {
    trees.setMatrixAt(i, transform);
    trees.setMatrixAt(i + pines.length, matrix.makeTranslation(0, 0, -300).multiply(transform));
  });
  scene.add(trees);

  // gantry signs overhead — the real route: bethesda → rockville → gaithersburg
  const signTexts = [
    ['Bethesda Row', 'NEXT 2 LIGHTS'],
    ['Rockville Pike', 'MD-355 NORTH'],
    ['I-270 Gaithersburg', 'KEEP RIGHT'],
    ['Gaithersburg', 'NEXT EXIT'],
    ['🍣 Yo Yogi', 'EXIT 11 — 1 MILE'],
  ];
  for (let i = 0; i < signTexts.length; i++) {
    const cnv = document.createElement('canvas');
    cnv.width = 512; cnv.height = 192;
    const cx2 = cnv.getContext('2d');
    cx2.fillStyle = '#0a5c36';
    cx2.fillRect(0, 0, 512, 192);
    cx2.strokeStyle = '#ffffff';
    cx2.lineWidth = 6;
    cx2.strokeRect(8, 8, 496, 176);
    cx2.fillStyle = '#ffffff';
    cx2.font = 'bold 52px Arial';
    cx2.textAlign = 'center';
    cx2.fillText(signTexts[i][0], 256, 82, 460);
    cx2.font = 'bold 34px Arial';
    cx2.fillText(signTexts[i][1], 256, 142);
    const tex = new THREE.CanvasTexture(cnv);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sg = new THREE.Group();
    const panel = new THREE.Mesh(new THREE.BoxGeometry(6.4, 2.4, 0.15), new THREE.MeshBasicMaterial({ map: tex }));
    panel.position.y = 9.2;
    sg.add(panel);
    const span = new THREE.Mesh(new THREE.BoxGeometry(15.85, .32, .34), mat(0x79858f));
    span.position.set(0, 8.7, -.32);
    sg.add(span);
    for (const gx of [-7.85, 7.85]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 9.2, 6), mat(0x6a7078));
      post.position.set(gx, 4.6, 0);
      sg.add(post);
    }
    sg.position.set(0, 0, -40 - i * 52);
    scene.add(sg);
    decor.push(sg);
  }
  const { car, roll } = holidayWagon();
  scene.add(car);

  // ---- drive richness pass ----
  // guardrails both sides
  for (const sx of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(.15, .3, 400), mat(0x939eac));
    rail.position.set(sx * 7.4, .55, -100);
    const snowCap = new THREE.Mesh(new THREE.BoxGeometry(.18, .055, 400), mat(0xe8f1ff));
    snowCap.position.set(sx * 7.4, .73, -100);
    scene.add(rail, snowCap);
  }
  // green highway signs (very I-270): MoCo exits
  function roadSign(text, x, z) {
    const g = new THREE.Group();
    const c = document.createElement('canvas');
    c.width = 512; c.height = 200;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0a5c2e';
    ctx.fillRect(0, 0, 512, 200);
    ctx.strokeStyle = '#e8e8e8';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 500, 188);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 52px Arial';
    ctx.textAlign = 'center';
    const lines = text.split('|');
    lines.forEach((ln, i) => ctx.fillText(ln, 256, 78 + i * 62, 460));
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 2), new THREE.MeshBasicMaterial({ map: t }));
    panel.position.y = 4.6;
    g.add(panel);
    for (const px of [-.38, .38]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 4.8, 6), mat(0x6a7078));
      post.position.set(px, 2.3, -0.1);
      g.add(post);
    }
    g.position.set(Math.sign(x) * 8.4, 0, z);
    scene.add(g);
    decor.push(g);
    return g;
  }
  roadSign('Rockville 2|Gaithersburg 5', 5.5, -60);
  roadSign('Shady Grove Rd|EXIT 8', -5.5, -95);
  roadSign('Quince Orchard|NEXT EXIT', 5.5, -125);
  roadSign('Montgomery Village|Ave', 5.5, -195);
  roadSign('Wootton Pkwy', -5.5, -145);
  roadSign('NIH Walter Reed|NEXT RIGHT', 5.5, -30);
  roadSign('Strathmore', -5.5, -78);
  roadSign('Columbia|US-29 S', 5.5, -175);
  roadSign('Yo Yogi Sushi|NEXT RIGHT', 5.5, -160);
  roadSign('Baltimore 28|Washington 22', -5.5, -230);
  // NIH / walter reed campus — bethesda stretch, low brick campus behind a fence line
  for (let ci = 0; ci < 5; ci++) {
    const campus = new THREE.Mesh(new THREE.BoxGeometry(7, 2.6 + (ci % 2), 5), mat(0x8a5a48));
    campus.position.set(20 + (ci % 2) * 7, (2.6 + (ci % 2)) / 2, -30 - ci * 8);
    scene.add(campus);
    decor.push(campus);
    const campSnow = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.15, 5.2), mat(0xf4f8ff));
    campSnow.position.set(20 + (ci % 2) * 7, 2.75 + (ci % 2), -30 - ci * 8);
    scene.add(campSnow);
    decor.push(campSnow);
  }

  // rio washingtonian center lakefront — frozen lake + boardwalk + waterfront silhouette, right side
  const lake = new THREE.Mesh(new THREE.PlaneGeometry(30, 46), new THREE.MeshStandardMaterial({ color: 0x9ab8cc, roughness: 0.15, metalness: 0.5 }));
  lake.rotation.x = -Math.PI / 2;
  lake.position.set(34, .05, -190);
  scene.add(lake);
  decor.push(lake);
  // boardwalk rail along the lake edge
  const bw = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1, 40), mat(0x6a4a2e));
  bw.position.set(17.2, 0.5, -190);
  scene.add(bw);
  decor.push(bw);
  for (let li = 0; li < 6; li++) {
    const lp = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3.2, 6), mat(0x2a2e34));
    lp.position.set(18.2, 1.6, -172 - li * 7);
    scene.add(lp);
    decor.push(lp);
    const lampBall = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffe8b0 }));
    lampBall.position.set(18.2, 3.3, -172 - li * 7);
    scene.add(lampBall);
    decor.push(lampBall);
  }
  // waterfront row silhouette behind the lake
  for (let wi = 0; wi < 4; wi++) {
    const wb = new THREE.Mesh(new THREE.BoxGeometry(6, 3 + wi % 2, 3), mat(0x8a7a68));
    wb.position.set(44 + (wi % 2) * 5, (3 + wi % 2) / 2, -172 - wi * 11);
    scene.add(wb);
    decor.push(wb);
  }

  // yo yogi billboard on the right shoulder — the payoff landmark
  const bbC = document.createElement('canvas');
  bbC.width = 512; bbC.height = 256;
  const bx = bbC.getContext('2d');
  const bbG = bx.createLinearGradient(0, 0, 0, 256);
  bbG.addColorStop(0, '#c02838'); bbG.addColorStop(1, '#801828');
  bx.fillStyle = bbG; bx.fillRect(0, 0, 512, 256);
  bx.fillStyle = '#ffe9c8';
  bx.font = 'bold 72px Georgia';
  bx.textAlign = 'center';
  bx.fillText('YO YOGI', 256, 110);
  bx.font = 'italic 34px Georgia';
  bx.fillText('sushi worth speeding for', 256, 165);
  bx.font = '28px Arial';
  bx.fillText('🍣 since 1987 🍣', 256, 215);
  const bbT = new THREE.CanvasTexture(bbC);
  bbT.colorSpace = THREE.SRGBColorSpace;
  const bb = new THREE.Mesh(new THREE.PlaneGeometry(7, 3.5), new THREE.MeshBasicMaterial({ map: bbT }));
  bb.position.set(11, 4.5, -120);
  bb.rotation.y = -0.4;
  scene.add(bb);
  decor.push(bb);
  const bbPole = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 3.2, 8), mat(0x5a5048));
  bbPole.position.set(11, 1.6, -120);
  scene.add(bbPole);
  decor.push(bbPole);
  // real DMV billboards along the route: reunion, echostage, johns hopkins
  function adBillboard(cfg, x, z, ry) {
    if (x < 0) x = -21;
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    const ctx2 = c.getContext('2d');
    if (cfg.grad) {
      const gr = ctx2.createLinearGradient(0, 0, 512, 256);
      gr.addColorStop(0, cfg.grad[0]); gr.addColorStop(1, cfg.grad[1]);
      ctx2.fillStyle = gr;
    } else ctx2.fillStyle = cfg.bg;
    ctx2.fillRect(0, 0, 512, 256);
    ctx2.fillStyle = cfg.fg;
    ctx2.textAlign = 'center';
    ctx2.font = 'bold ' + (cfg.size || 64) + 'px ' + (cfg.font || 'Georgia');
    ctx2.fillText(cfg.title, 256, cfg.sub ? 115 : 140, 486);
    if (cfg.sub) {
      ctx2.font = 'italic 30px Georgia';
      ctx2.fillText(cfg.sub, 256, 168, 484);
    }
    if (cfg.sub2) {
      ctx2.font = '26px Arial';
      ctx2.fillText(cfg.sub2, 256, 212);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 3.2), new THREE.MeshBasicMaterial({ map: t }));
    m.position.set(x, 4.4, z);
    m.rotation.y = ry;
    scene.add(m);
    decor.push(m);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 3.2, 8), mat(0x5a5048));
    pole.position.set(x, 1.6, z);
    scene.add(pole);
    decor.push(pole);
  }
  adBillboard({ grad: ['#ff7a4a', '#c04080'], fg: '#fff8ee', title: 'REUNION', sub: 'music festival meets wellness retreat', sub2: '@experiencereunion', size: 68 }, -12, -45, 0.4);
  adBillboard({ bg: '#0a0a14', fg: '#40e8ff', title: 'ECHOSTAGE', sub: 'dc — voted top club in the world', sub2: 'queens chapel rd NE', size: 66 }, 12, -88, -0.4);
  adBillboard({ bg: '#002d72', fg: '#ffffff', title: 'JOHNS HOPKINS', sub: 'university — baltimore est. 1876', sub2: 'go blue jays', size: 56, font: 'Georgia' }, -12, -132, 0.4);
  adBillboard({ bg: '#14101e', fg: '#ffd2f0', title: 'THE FILLMORE', sub: 'silver spring — live music', sub2: 'georgia ave', size: 62 }, 12, -170, -0.4);
  adBillboard({ grad: ['#1e3a5a', '#101c30'], fg: '#f0e8d0', title: 'STRATHMORE', sub: 'music center — north bethesda', sub2: 'rockville pike', size: 60, font: 'Georgia' }, -12, -205, 0.4);
  adBillboard({ bg: '#2a1a0e', fg: '#ffe8b0', title: 'YO YOGI', sub: 'sushi — downtown crown, gaithersburg', sub2: 'exit 11 → rio blvd', size: 64 }, 12, -240, -0.4);
  adBillboard({ bg: '#1a2e1a', fg: '#e8f0d8', title: 'MONTGOMERY MALL', sub: 'bethesda — shop the holidays', sub2: 'democracy blvd', size: 50, font: 'Georgia' }, -12, -268, 0.4);
  adBillboard({ grad: ['#4a2e10', '#2a1a08'], fg: '#f0e0c0', title: 'KENTLANDS', sub: 'main street living — gaithersburg', size: 62, font: 'Georgia' }, 12, -292, -0.4);
  adBillboard({ bg: '#20242c', fg: '#a8d8f0', title: 'RIO WASHINGTONIAN', sub: 'lakefront dining & movies', sub2: 'exit 11', size: 48 }, -12, -318, 0.4);
  // green DOT-style welcome sign
  {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    const ctx2 = c.getContext('2d');
    ctx2.fillStyle = '#0a5c2e'; ctx2.fillRect(0, 0, 512, 256);
    ctx2.strokeStyle = '#ffffff'; ctx2.lineWidth = 10; ctx2.strokeRect(8, 8, 496, 240);
    ctx2.fillStyle = '#ffffff'; ctx2.textAlign = 'center';
    ctx2.font = 'bold 52px Arial';
    ctx2.fillText('MONTGOMERY', 256, 105);
    ctx2.fillText('COUNTY', 256, 168);
    ctx2.font = 'italic 30px Georgia';
    ctx2.fillText('est. 1776 — happy holidays', 256, 220);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(7, 3.5), new THREE.MeshBasicMaterial({ map: t }));
    m.position.set(12, 4.2, -60);
    m.rotation.y = -0.35;
    scene.add(m);
    decor.push(m);
    for (const px of [10.5, 13.5]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3, 8), mat(0x6a6f75));
      pole.position.set(px, 1.5, -60);
      scene.add(pole);
      decor.push(pole);
    }
  }

  // Keep the bridge clear of the chase camera even on tall portrait screens.
  const bridge = new THREE.Group();
  const deck = new THREE.Mesh(new THREE.BoxGeometry(44, .9, 4.2), mat(0x78818b));
  deck.position.set(-4, 8.5, 0);
  bridge.add(deck);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(44, .15, 4.4), mat(0xeaf1fa));
  cap.position.set(-4, 9, 0);
  bridge.add(cap);
  for (const x of [-20, -8, 8]) {
    const column = new THREE.Mesh(new THREE.CylinderGeometry(.56, .66, 8.1, 12), mat(0x878a91));
    column.position.set(x, 4, 0);
    bridge.add(column);
  }
  bridge.position.z = -212;
  scene.add(bridge);
  decor.push(bridge);

  camera.position.set(0, 5.25, 9.1);
  camera.lookAt(0, .8, -6);
  function honk(e) {
    if (e.code === 'KeyH' && !e.repeat) sfxHorn();
  }
  window.addEventListener('keydown', honk);
  let shake = 0;
  let cameraX = 0;
  function chaseCam(dt) {
    const portrait = camera.aspect < .75;
    const wide = camera.aspect > 1.6;
    const follow = portrait ? .7 : .52;
    cameraX += (car.position.x * follow - cameraX) * (1 - Math.exp(-7 * dt));
    shake = Math.max(0, shake - dt);
    const vibration = Math.sin(shake * 90) * shake;
    const distance = portrait ? 11.4 : wide ? 10.3 : 9.1;
    camera.position.set(cameraX + vibration * .3, (portrait ? 6.6 : 5.25) + vibration * .18, distance);
    camera.lookAt(car.position.x * follow, .65, -6);
    input.camDX = input.camDY = 0;
  }

  // ---- radio system ----
  const stations = [
    { freq: '88.5', name: 'WAMU — NPR murmuring about the metro', jingle: 'soft thoughtful tones' },
    { freq: '94.7', name: 'The Drive — classic rock block', jingle: 'ZZ Top riff' },
    { freq: '99.5', name: 'Hot 99.5 — the same 6 pop songs in rotation', jingle: 'hyperpop jingle' },
    { freq: '103.5', name: 'WMZQ — county road country', jingle: 'steel guitar twang' },
    { freq: '101.1', name: 'DC101 — jingling all the way, already', jingle: 'sleigh bells' },
  ];
  let stationIdx = 1;

  // ---- radio audio: each station sounds like itself ----
  const radioAC = () => {
    if (!window.__ac) window.__ac = new (window.AudioContext || window.webkitAudioContext)();
    if (window.__ac.state === 'suspended') window.__ac.resume().catch(() => {});
    return window.__ac;
  };
  let radioNodes = null;
  function stopRadio() {
    if (!radioNodes) return;
    for (const n of radioNodes.all) { try { n.stop ? n.stop() : n.disconnect(); } catch {} }
    for (const iv of radioNodes.ivs) clearInterval(iv);
    radioNodes = null;
  }
  // engine hum: continuous low osc whose pitch tracks speed
  let engineOsc = null, engineGain = null, engineFilter = null;
  let windSrc = null, windGain = null;
  function startWind() {
    const ctx = radioAC();
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
    windSrc = ctx.createBufferSource();
    windSrc.buffer = buf;
    windSrc.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 800;
    bp.Q.value = 0.6;
    windGain = ctx.createGain();
    windGain.gain.value = 0.0;
    windSrc.connect(bp); bp.connect(windGain); windGain.connect(ctx.destination);
    windSrc.start();
  }
  try { startWind(); } catch {}

  function startEngine() {
    try {
      const AC = radioAC();
      engineOsc = AC.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 55;
      engineFilter = AC.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 220;
      engineGain = AC.createGain();
      engineGain.gain.value = 0.0;
      engineOsc.connect(engineFilter);
      engineFilter.connect(engineGain);
      engineGain.connect(AC.destination);
      engineOsc.start();
      engineGain.gain.setTargetAtTime(0.055, AC.currentTime, 1.2);
    } catch {}
  }
  function stopEngine() {
    try { engineOsc?.stop(); } catch {}
    try { engineGain?.disconnect(); } catch {}
    engineOsc = null;
  }
  function stopAudio() {
    stopRadio();
    stopEngine();
    try { windSrc?.stop(); } catch {}
    windGain?.disconnect();
    windSrc = windGain = null;
  }
  window.__radioStop = stopAudio;
  const engineStart = setTimeout(startEngine, 900);
  function noiseBufAC(AC, secs = 1.5) {
    const buf = AC.createBuffer(1, AC.sampleRate * secs, AC.sampleRate);
    const dd = buf.getChannelData(0);
    for (let i = 0; i < dd.length; i++) dd[i] = Math.random() * 2 - 1;
    return buf;
  }
  function startRadio(idx) {
    stopRadio();
    const AC = radioAC();
    const master = AC.createGain();
    master.gain.value = 0;
    master.connect(AC.destination);
    master.gain.linearRampToValueAtTime(0.09, AC.currentTime + 0.8);
    const all = [master];
    const nodes = { all, ivs: [] };
    const N2 = (semi, base = 220) => base * Math.pow(2, semi / 12);

    if (idx === 0) {
      // WAMU NPR: speech-cadence murmur — bandpassed noise gated in bursts
      const src = AC.createBufferSource();
      src.buffer = noiseBufAC(AC, 2); src.loop = true;
      const bp = AC.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 300; bp.Q.value = 2.5;
      const gate = AC.createGain(); gate.gain.value = 0;
      src.connect(bp); bp.connect(gate); gate.connect(master);
      src.start();
      all.push(src, bp, gate);
      nodes.ivs.push(setInterval(() => {
        const t = AC.currentTime;
        // speech-like bursts: talk for a bit, pause
        const talking = Math.random() > 0.25;
        gate.gain.setTargetAtTime(talking ? 0.5 + Math.random() * 0.3 : 0.02, t, 0.09);
      }, 420));
    } else if (idx === 4) {
      // DC101 christmas: sleigh bells — bright metallic noise bursts in a swinging pattern
      nodes.ivs.push(setInterval(() => {
        const t = AC.currentTime;
        for (let k = 0; k < 2; k++) {
          const src = AC.createBufferSource();
          src.buffer = noiseBufAC(AC, 0.06);
          const hp = AC.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 6000;
          const g = AC.createGain();
          g.gain.setValueAtTime(0.5, t + k * 0.09);
          g.gain.exponentialRampToValueAtTime(0.001, t + k * 0.09 + 0.14);
          src.connect(hp); hp.connect(g); g.connect(master);
          src.start(t + k * 0.09);
        }
      }, 460));
      // underneath: soft pad of a familiar progression
      nodes.ivs.push(setInterval(() => {
        const t = AC.currentTime;
        [0, 4, 7].forEach((s) => {
          const o = AC.createOscillator();
          o.type = 'sine'; o.frequency.value = N2(s, 330);
          const g = AC.createGain();
          g.gain.setValueAtTime(0.05, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + 1.8);
          o.connect(g); g.connect(master);
          o.start(t); o.stop(t + 1.9);
        });
      }, 1900));
      // the tune itself — jingle bells chorus, music-box triangle tone
      // semitones rel E4: E E E- E E E- | E G C D E---
      const melody = [
        [0, 1], [0, 1], [0, 2], [0, 1], [0, 1], [0, 2],
        [0, 1], [3, 1], [-4, 1], [-2, 1], [0, 3], [null, 1],
        [1, 1], [1, 1], [1, 1], [1, 1], [1, 1], [0, 1], [0, 1], [0, 1],
        [0, 1], [-2, 1], [-2, 1], [0, 1], [-2, 2], [3, 2], [null, 2],
      ];
      let mi = 0, beatT = 0;
      nodes.ivs.push(setInterval(() => {
        const t = AC.currentTime;
        if (t < beatT) return;
        const [semi, beats] = melody[mi % melody.length];
        mi++;
        beatT = t + beats * 0.32;
        if (semi === null) return;
        const o = AC.createOscillator();
        o.type = 'triangle'; o.frequency.value = N2(semi, 330);
        const g = AC.createGain();
        g.gain.setValueAtTime(0.11, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + beats * 0.32 + 0.12);
        o.connect(g); g.connect(master);
        o.start(t); o.stop(t + beats * 0.32 + 0.15);
      }, 60));
    } else if (idx === 1) {
      // The Drive classic rock: chugging power-chord riff
      const riff = [0, 0, 3, 0, 5, 3, 0, -2];
      let ri = 0;
      nodes.ivs.push(setInterval(() => {
        const t = AC.currentTime;
        const semi = riff[ri % riff.length]; ri++;
        for (const det of [0, 7]) {
          const o = AC.createOscillator();
          o.type = 'sawtooth'; o.frequency.value = N2(semi + det - 12, 220);
          const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1200;
          const g = AC.createGain();
          g.gain.setValueAtTime(0.14, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
          o.connect(f); f.connect(g); g.connect(master);
          o.start(t); o.stop(t + 0.26);
        }
      }, 240));
      // lead line: pentatonic rock licks phrasing over the riff
      const licks = [12, 15, 17, 15, 12, 10, 12, null, 17, 15, 12, 10, 7, 10, 12, null];
      let li = 0;
      nodes.ivs.push(setInterval(() => {
        const t = AC.currentTime;
        const semi = licks[li % licks.length]; li++;
        if (semi === null) return;
        const o = AC.createOscillator();
        o.type = 'square'; o.frequency.value = N2(semi, 220);
        const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2400;
        const g = AC.createGain();
        g.gain.setValueAtTime(0.045, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
        o.connect(f); f.connect(g); g.connect(master);
        o.start(t); o.stop(t + 0.44);
      }, 480));
    } else if (idx === 2) {
      // Hot 99.5 pop: bright arpeggio loop over a four-on-the-floor bass + hats
      const arp = [0, 4, 7, 12, 7, 4];
      let ai = 0;
      nodes.ivs.push(setInterval(() => {
        const t = AC.currentTime;
        const o = AC.createOscillator();
        o.type = 'square'; o.frequency.value = N2(arp[ai % arp.length], 440);
        ai++;
        const g = AC.createGain();
        g.gain.setValueAtTime(0.04, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
        o.connect(g); g.connect(master);
        o.start(t); o.stop(t + 0.22);
      }, 190));
      const bassline = [0, 0, -5, -4];
      let bi = 0;
      nodes.ivs.push(setInterval(() => {
        const t = AC.currentTime;
        const o = AC.createOscillator();
        o.type = 'sine'; o.frequency.value = N2(bassline[bi % bassline.length] - 24, 440);
        bi++;
        const g = AC.createGain();
        g.gain.setValueAtTime(0.22, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
        o.connect(g); g.connect(master);
        o.start(t); o.stop(t + 0.36);
      }, 380));
      nodes.ivs.push(setInterval(() => {
        const t = AC.currentTime;
        const src = AC.createBufferSource();
        src.buffer = noiseBufAC(AC, 0.03);
        const hp = AC.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 8000;
        const g = AC.createGain();
        g.gain.setValueAtTime(0.12, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
        src.connect(hp); hp.connect(g); g.connect(master);
        src.start(t);
      }, 190));
    } else {
      // WMZQ country: alternating twangy bass two-step
      const line = [0, 7, 0, 7, 3, 7, 5, 7];
      let ci = 0;
      nodes.ivs.push(setInterval(() => {
        const t = AC.currentTime;
        const o = AC.createOscillator();
        o.type = 'triangle'; o.frequency.value = N2(line[ci % line.length] - 12, 220);
        ci++;
        const g = AC.createGain();
        g.gain.setValueAtTime(0.16, t);
        // twang: fast pitch drop at the start
        o.frequency.setValueAtTime(N2(line[(ci - 1) % line.length] - 12, 220) * 1.06, t);
        o.frequency.exponentialRampToValueAtTime(N2(line[(ci - 1) % line.length] - 12, 220), t + 0.07);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
        o.connect(g); g.connect(master);
        o.start(t); o.stop(t + 0.32);
      }, 270));
      // fiddle melody: a simple country-ish descending line in G
      const fiddle = [7, 10, 12, 10, 7, 5, 7, 3, 5, 7, 5, 3, 2, 3, 5, null];
      let fi2 = 0;
      nodes.ivs.push(setInterval(() => {
        const t = AC.currentTime;
        const semi = fiddle[fi2 % fiddle.length]; fi2++;
        if (semi === null) return;
        const o = AC.createOscillator();
        o.type = 'sawtooth'; o.frequency.value = N2(semi, 330);
        const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2000;
        const g = AC.createGain();
        g.gain.setValueAtTime(0.05, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
        o.connect(f); f.connect(g); g.connect(master);
        o.start(t); o.stop(t + 0.52);
      }, 540));
    }
    radioNodes = nodes;
  }

  function switchStation() {
    stationIdx = (stationIdx + 1) % stations.length;
    const st = stations[stationIdx];
    try { showObjective(`♪ ${st.freq} — ${st.name}`, 3200); } catch {}
    try { startRadio(stationIdx); } catch {}
    try {
      const rb = document.getElementById('radio-btn');
      if (rb) rb.textContent = `📻 ${st.freq}`;
    } catch {}
  }

  let phase = 'intro';
  let cruiseTimer = 0;
  let carLaneX = 0, speed = 19, timer = 100;
  let spawnTimer = 0, pickupTimer = 4;
  const obstacles = [];
  const pickups = [];
  const hazards = {
    dentist: 'Dentist! Flossing in the road!',
    activist: 'Environmental activist in the lane!',
    clubber: 'Club goer still out from last night!',
    datacenter: 'An entire AI data center in the road!',
  };
  const kinds = Object.keys(hazards);
  const map = document.getElementById('map-overlay');
  const controls = document.createElement('div');
  controls.className = 'scene-dom-extra';
  const style = document.createElement('style');
  style.textContent = `
    body.driving :is(#jump-button, #action-button, #joystick-ghost) { display:none }
    .drive-control { position:fixed; z-index:39; border:1px solid #fff1c580; border-radius:22px;
      background:#101826df; color:#fff1c5; font:600 15px "DM Sans",Arial,sans-serif;
      padding:0 16px; min-height:46px; touch-action:none; user-select:none; cursor:pointer }
    .drive-control:active, .drive-control.held { background:#ffe0a0; color:#1d283b }
    .drive-steer { bottom:max(72px,18vh); width:clamp(66px,18vw,90px); aspect-ratio:1;
      border-radius:50%; font-size:29px; background:#101826bd }
    #radio-btn { bottom:max(12px,env(safe-area-inset-bottom)); right:max(14px,env(safe-area-inset-right)) }
    #drive-status { display:flex; flex-direction:column; gap:10px; align-items:center;
      position:fixed; bottom:max(12px,env(safe-area-inset-bottom)); left:50%; transform:translateX(-50%); z-index:39 }
    #drive-exit { position:static; white-space:nowrap }
    #drive-progress { padding:7px 12px; border-radius:16px; background:#101826d9; color:#fff1c5;
      font:600 14px "DM Sans",Arial,sans-serif; font-variant-numeric:tabular-nums;
      white-space:nowrap; pointer-events:none }
    @media (min-width:520px) and (orientation:landscape) {
      #drive-status { flex-direction:row }
    }
  `;
  document.head.appendChild(style);
  document.body.classList.add('driving');
  document.body.appendChild(controls);
  function control(label) {
    const button = document.createElement('button');
    button.className = 'drive-control';
    button.textContent = label;
    controls.appendChild(button);
    return button;
  }
  const radio = control('📻 ' + stations[stationIdx].freq);
  radio.id = 'radio-btn';
  radio.onclick = switchStation;
  const exit = control('Leave drive');
  exit.id = 'drive-exit';
  exit.onclick = () => {
    if (phase === 'arrived') chooseStop();
    else window.__showMap?.();
  };
  const progress = document.createElement('div');
  progress.id = 'drive-progress';
  const status = document.createElement('div');
  status.id = 'drive-status';
  status.append(progress, exit);
  controls.appendChild(status);

  function makeObstacle(kind) {
    const g = new THREE.Group();
    let color, label;
    if (kind === 'dentist') { color = 0xffffff; label = '🦷 dentist'; }
    else if (kind === 'activist') { color = 0x2e8b57; label = '🌲 activist'; }
    else if (kind === 'clubber') { color = 0xd24fd0; label = '🕺 club goer'; }
    else { color = 0x3a3f4a; label = '🖥 AI data center'; }
    if (kind === 'datacenter') {
      const box = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.6, 2.2), mat(0x39404f));
      box.position.y = 0.8;
      g.add(box);
      const led = new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.1, 0.1), new THREE.MeshBasicMaterial({ color: 0x50ff70 }));
      led.position.set(0, 1.2, 1.12);
      g.add(led);
    } else {
      // person-shaped hazard with simple head so it reads as a pedestrian
      const p = new THREE.Mesh(new THREE.CapsuleGeometry(0.4, 0.9, 4, 8), mat(color));
      p.position.y = 0.95;
      g.add(p);
      const hd = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), mat(0xe8c098));
      hd.position.y = 1.85;
      g.add(hd);
    }
    // floating label so the joke lands at speed: always faces the camera
    const lc = document.createElement('canvas');
    lc.width = 256; lc.height = 64;
    const lx = lc.getContext('2d');
    lx.fillStyle = 'rgba(0,0,0,0.65)';
    lx.beginPath();
    lx.roundRect(0, 0, 256, 64, 14);
    lx.fill();
    lx.font = 'bold 30px Arial';
    lx.textAlign = 'center';
    lx.fillStyle = '#ffe9b8';
    lx.fillText(label, 128, 42);
    const ltex = new THREE.CanvasTexture(lc);
    ltex.colorSpace = THREE.SRGBColorSpace;
    const lsprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: ltex, depthWrite: false }));
    lsprite.scale.set(2.4, 0.6, 1);
    lsprite.position.y = 2.6;
    g.add(lsprite);
    g.visible = false;
    scene.add(g);
    obstacles.push({ g, kind });
  }

  function makePickup() {
    // a proper thanksgiving turkey: round brown body, fan of tail feathers,
    // head with beak + red wattle — clearly a turkey at speed
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), mat(0x7a4a26));
    body.position.y = 0.45;
    body.scale.set(1, 1.1, 0.9);
    g.add(body);
    // tail feather fan behind
    const fanColors = [0xd07820, 0xc04030, 0xe0a030, 0x9a5020, 0xd07820];
    for (let fi = 0; fi < 5; fi++) {
      const feather = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.5, 5), mat(fanColors[fi]));
      const fa = (-0.5 + fi * 0.25) * Math.PI * 0.8;
      feather.position.set(Math.sin(fa) * 0.28, 0.55 + Math.cos(fa) * 0.18, 0.22);
      feather.rotation.x = -0.5;
      feather.rotation.z = -fa;
      g.add(feather);
    }
    // head on a little neck
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.28, 8), mat(0x8a5a30));
    neck.position.set(0, 0.85, -0.18);
    neck.rotation.x = 0.3;
    g.add(neck);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), mat(0x3a6a9a));
    head.position.set(0, 1.0, -0.26);
    g.add(head);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 6), mat(0xe0a030));
    beak.position.set(0, 0.99, -0.38);
    beak.rotation.x = -Math.PI / 2;
    g.add(beak);
    const wattle = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 5), mat(0xd02030));
    wattle.position.set(0, 0.9, -0.33);
    wattle.scale.set(0.7, 1.4, 0.7);
    g.add(wattle);
    // golden halo ring so it reads as a boost pickup
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.045, 8, 24), new THREE.MeshBasicMaterial({ color: 0xffd663 }));
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 0.12;
    g.add(halo);
    g.visible = false;
    g.rotation.y = Math.PI;
    scene.add(g);
    pickups.push(g);
  }

  // snow
  const snowCount = window.__lowPower ? 200 : 400;
  const snowGeo = new THREE.BufferGeometry();
  const snowPos = new Float32Array(snowCount * 3);
  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = (Math.random() - 0.5) * 60;
    snowPos[i * 3 + 1] = Math.random() * 14;
    snowPos[i * 3 + 2] = -Math.random() * 60 + 8;
  }
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.17, map: snowSprite(), transparent: true, opacity: 0.9, depthWrite: false }));
  scene.add(snow);

  // Recycle hazards, labels and boosts in place. The scene owns even idle
  // meshes so normal scene disposal frees the entire pool.
  for (const kind of kinds) {
    makeObstacle(kind);
    const template = obstacles[obstacles.length - 1].g;
    for (let i = 1; i < 5; i++) {
      const g = template.clone();
      scene.add(g);
      obstacles.push({ g, kind });
    }
  }
  makePickup();
  for (let i = 1; i < 4; i++) {
    const g = pickups[0].clone();
    scene.add(g);
    pickups.push(g);
  }

  const steering = [];
  function releaseSteering() {
    for (const pad of steering) {
      pad.pointer = null;
      pad.button.classList.remove('held');
    }
  }
  if (touch) {
    for (const [side, glyph, value] of [['left', '◀', -1], ['right', '▶', 1]]) {
      const button = control(glyph);
      button.classList.add('drive-steer');
      button.style[side] = 'max(14px, env(safe-area-inset-' + side + '))';
      button.setAttribute('aria-label', 'Steer ' + side);
      const pad = { button, pointer: null, value };
      steering.push(pad);
      button.onpointerdown = event => {
        if (pad.pointer !== null) return;
        event.preventDefault();
        button.setPointerCapture(event.pointerId);
        pad.pointer = event.pointerId;
        button.classList.add('held');
      };
      button.onpointerup = button.onpointercancel = button.onlostpointercapture = event => {
        if (pad.pointer !== event.pointerId) return;
        pad.pointer = null;
        button.classList.remove('held');
      };
    }
  }
  window.addEventListener('blur', releaseSteering);
  document.addEventListener('visibilitychange', releaseSteering);
  function steer(dt) {
    let x = input.joyX || 0;
    if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) x -= 1;
    if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) x += 1;
    for (const pad of steering) if (pad.pointer !== null) x += pad.value;
    x = THREE.MathUtils.clamp(x, -1, 1);
    carLaneX = THREE.MathUtils.clamp(carLaneX + x * dt * 14, -5.35, 5.35);
    const lag = 1 - Math.exp(-16 * dt);
    car.position.x += (carLaneX - car.position.x) * lag;
    const turn = THREE.MathUtils.clamp((carLaneX - car.position.x) * 1.5, -1, 1);
    car.rotation.z += (-turn * .045 - car.rotation.z) * lag;
    car.rotation.y += (-turn * .145 - car.rotation.y) * lag;
    window.__debugCarX = car.position.x;
  }

  function showControls() {
    const driving = phase === 'cruise' || phase === 'run';
    controls.hidden = !driving && phase !== 'arrived';
    exit.textContent = phase === 'arrived' ? 'Choose next stop' : 'Leave drive';
    radio.hidden = !driving;
    progress.hidden = phase !== 'run';
    for (const pad of steering) pad.button.hidden = !driving;
    if (!driving) releaseSteering();
  }
  showControls();
  window.__sceneHint = touch ? 'Hold ◀ or ▶ to steer' : 'A / D to steer · E for radio · H to honk · Esc for map';
  dialogue.play([
    { speaker: 'Christian', text: 'Okay — car smells like winter. First stop Olivia’s, then the swap in Baltimore.' },
    { speaker: 'Christian', text: 'Let’s see what’s on the radio…' },
  ]).then(() => {
    if (disposed) return;
    setObjective('Cruise down the parkway · Steer with the arrows');
    try { startRadio(stationIdx); } catch {}
    phase = 'cruise';
    showControls();
  });

  // the mormon temple on 495 — the most recognizable moco drive landmark: white spires glowing
  const temple = new THREE.Group();
  const tbase = new THREE.Mesh(new THREE.BoxGeometry(4, 2.5, 3), new THREE.MeshStandardMaterial({ color: 0xe8e8f0, emissive: 0x8890a8, emissiveIntensity: 0.25 }));
  tbase.position.y = 1.25;
  temple.add(tbase);
  for (const [sx, h] of [[-1.4, 3.2], [0, 4.6], [1.4, 3.2]]) {
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, h, 6), new THREE.MeshStandardMaterial({ color: 0xf0f0f8, emissive: 0x99a0b8, emissiveIntensity: 0.3 }));
    spire.position.set(sx, 2.5 + h / 2, 0);
    temple.add(spire);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.1, 6), new THREE.MeshStandardMaterial({ color: 0xc8a040, emissive: 0xc8a040, emissiveIntensity: 0.5 }));
    tip.position.set(sx, 2.5 + h + 0.55, 0);
    temple.add(tip);
  }
  temple.position.set(14, 0, -190);
  temple.scale.set(1.6, 1.6, 1.6);
  scene.add(temple);
  decor.push(temple);

  // oncoming traffic: a parallel carriageway to the left with headlights streaming past
  const onRoad = new THREE.Mesh(new THREE.BoxGeometry(9, 0.08, 400), new THREE.MeshStandardMaterial({ color: 0x2c2e32, roughness: 0.95 }));
  onRoad.position.set(-13.5, 0.01, -100);
  scene.add(onRoad);
  const traffic = [];
  // Bake each rigid car into a single draw, with vertex colors for the
  // lamps, snow and windows. Cars sharing a paint color share geometry.
  function carPart(w, h, d, x, y, z, hex) {
    const box = new THREE.BoxGeometry(w, h, d).translate(x, y, z);
    const tint = new THREE.Color(hex);
    const colors = new THREE.BufferAttribute(new Float32Array(box.attributes.position.count * 3), 3);
    for (let i = 0; i < colors.count; i++) colors.setXYZ(i, tint.r, tint.g, tint.b);
    box.setAttribute('color', colors);
    return box;
  }
  const trafficMaterial = new THREE.MeshLambertMaterial({ vertexColors: true });
  const trafficModels = [0x4a5a6a, 0x6a4a4a, 0x3a3a3e, 0x7a7a82, 0x2a4a3a].map(color =>
    mergeGeometries([
      carPart(1.8, .55, 4, 0, .55, 0, color),
      carPart(1.5, .45, 2, 0, 1, .2, 0x2c3140),
      carPart(1.52, .08, 2.02, 0, 1.26, .2, 0xf4f8ff),
      carPart(.28, .14, .06, -.6, .55, 2.02, 0xfff5d0),
      carPart(.28, .14, .06, .6, .55, 2.02, 0xfff5d0),
    ]));
  for (let i = 0; i < 8; i++) {
    const t = new THREE.Mesh(trafficModels[i % trafficModels.length], trafficMaterial);
    t.position.set(randomItem(oncomingLanes), 0, -25 - i * 34 - Math.random() * 14);
    scene.add(t);
    traffic.push(t);
  }

  // Keep ambient traffic out of the playable lanes. A passing car on
  // the other carriageway should never cover a turkey or the player's car.
  const puffs = [];
  const puffGeo = new THREE.SphereGeometry(.09, 6, 6);
  for (let i = 0; i < 5; i++) {
    const puff = new THREE.Mesh(puffGeo, new THREE.MeshBasicMaterial({
      color: 0xe8eef4, transparent: true, depthWrite: false,
    }));
    puff.visible = false;
    scene.add(puff);
    puffs.push(puff);
  }
  let puffTimer = 0;
  function exhaust(dt) {
    puffTimer -= dt;
    for (const puff of puffs) {
      if (!puff.visible && puffTimer <= 0) {
        puff.position.set(car.position.x - .31, .25, 2.15);
        puff.visible = true;
        puffTimer = .22;
      }
      if (!puff.visible) continue;
      puff.position.z += dt * 10;
      puff.position.y += dt * .8;
      const life = (puff.position.z - 2.15) * .1;
      puff.scale.setScalar(1 + life * 2.2);
      puff.material.opacity = Math.max(0, .42 - life * .48);
      puff.visible = life < .9;
    }
  }
  function moveRoad(dz) {
    roll(dz);
    road.material.map.offset.y = (road.material.map.offset.y + dz * road.material.map.repeat.y / 400) % 1;
    road.material.normalMap?.offset.copy(road.material.map.offset);
    markings.position.z = (markings.position.z + dz) % 6;
    trees.position.z = (trees.position.z + dz) % 300;
    for (const item of decor) {
      item.position.z += dz;
      if (item.position.z > 34) item.position.z -= 360;
      // Skip entire groups once even their closest edge is behind the fog.
      item.visible = item.position.z > -scene.fog.far - 24;
    }
    for (const tc of traffic) {
      tc.position.z += dz * 1.9;
      if (tc.position.z > 14) {
        tc.position.z = -270 - Math.random() * 40;
        tc.position.x = randomItem(oncomingLanes);
      }
      tc.visible = tc.position.z > -scene.fog.far;
    }
  }

  let callTimer = 0;
  function startRun() {
    if (disposed) return;
    timer = 100;
    speed = 19;
    spawnTimer = 0;
    pickupTimer = 4;
    for (const obstacle of obstacles) obstacle.g.visible = false;
    for (const pickup of pickups) pickup.visible = false;
    phase = 'run';
    showControls();
    setObjective('Yo Yogi · Dodge hazards and collect turkeys for speed');
  }

  function incomingCall() {
    phase = 'call';
    showControls();
    document.getElementById('phone-caller').textContent = 'Uber — new request';
    document.getElementById('phone-overlay').classList.remove('hidden');
    callTimer = setTimeout(async () => {
      document.getElementById('phone-overlay').classList.add('hidden');
      await dialogue.play([
        { speaker: 'Passenger', text: 'Hey! Thanks for stopping — no time to waste.' },
        { speaker: 'Passenger', text: 'I just ordered from Yo Yogi, but they close in 20 minutes. I’ll pay you double if you can get there.' },
        { speaker: 'Christian', text: 'No problem — I’m heading that way now. Buckle in, bronco.' },
      ]);
      startRun();
    }, 1400);
  }

  async function chooseStop() {
    phase = 'choosing';
    showControls();
    const c = await choice(['🦃 Run it back — retry the Yo Yogi run', '🍣 Go inside Yo Yogi first', "Continue to Olivia's"]);
    if (disposed) return;
    if (c < 0) {
      phase = 'arrived';
      input.consumeEscape();
      setObjective('Parked at Yo Yogi · Choose your next stop');
      showControls();
      return;
    }
    const destination = c === 0 ? driveScene : c === 1
      ? (await import('./yogi.js')).yogiScene : (await import('./house.js')).houseScene;
    if (!disposed) game.switchScene(destination);
  }

  function spawn(dt) {
    spawnTimer -= dt;
    pickupTimer -= dt;
    if (spawnTimer <= 0) {
      const kind = randomItem(kinds);
      for (const obstacle of obstacles) {
        if (!obstacle.g.visible && obstacle.kind === kind) {
          obstacle.g.visible = true;
          obstacle.g.position.set(randomItem(LANES), 0, -96);
          break;
        }
      }
      spawnTimer = Math.max(.7, 1.5 - (100 - timer) * .008);
    }
    if (pickupTimer <= 0) {
      // Keep boost and hazard collision windows separate, even in one lane.
      for (const obstacle of obstacles) {
        if (obstacle.g.visible && obstacle.g.position.z < -90) return;
      }
      for (const pickup of pickups) {
        if (!pickup.visible) {
          pickup.position.set(randomItem(LANES), 0, -96);
          pickup.visible = true;
          break;
        }
      }
      pickupTimer = 5 + Math.random() * 3;
      spawnTimer = Math.max(spawnTimer, .68);
    }
  }

  function hit(mesh) {
    return Math.abs(mesh.position.z) < 1.6 && Math.abs(mesh.position.x - car.position.x) < 1.3;
  }
  function moveHazards(dt, dz) {
    for (const { g, kind } of obstacles) {
      if (!g.visible) continue;
      g.position.z += dz;
      if (g.position.z > 8) g.visible = false;
      else if (hit(g)) {
        g.visible = false;
        speed = Math.max(9, speed - 4);
        shake = .35;
        try { sfxCrash(); } catch {}
        showObjective(hazards[kind] + ' Speed lost!', 1600);
      }
    }
    for (const pickup of pickups) {
      if (!pickup.visible) continue;
      pickup.position.z += dz;
      pickup.rotation.y += dt * 1.7;
      if (pickup.position.z > 8) pickup.visible = false;
      else if (hit(pickup)) {
        pickup.visible = false;
        speed = Math.min(30, speed + 3.5);
        try { sfxGobble(); sfxBoost(); } catch {}
        showObjective('Turkey speed boost!', 1200);
      }
    }
  }

  let lastTime = -1, lastSpeed = -1, lastPercent = -1;
  function updateProgress(distance, goal) {
    const seconds = Math.ceil(timer);
    const percent = Math.min(100, Math.floor(100 * distance / goal));
    if (speed !== lastSpeed) {
      if (engineOsc) engineOsc.frequency.setTargetAtTime(48 + speed * 2.6, engineOsc.context.currentTime, .15);
      if (windGain) windGain.gain.setTargetAtTime(Math.max(0, (speed - 8) * .004), windGain.context.currentTime, .2);
    }
    if (seconds === lastTime && speed === lastSpeed && percent === lastPercent) return;
    lastTime = seconds;
    lastSpeed = speed;
    lastPercent = percent;
    const clock = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
    progress.textContent = clock + '  ·  ' + percent + '%  ·  ×' + (speed / 19).toFixed(1);
    progress.style.color = seconds <= 15 ? '#ff9580' : '#fff1c5';
  }

  return {
    _distance: 0,
    update(dt) {
      if (window.__sceneHooks?.self !== this) window.__sceneHooks = { interactions: null, player: null, christian: null, self: this };
      if (map?.style.display === 'block') {
        input.consumeInteract();
        input.consumeEscape();
        return;
      }
      // snow everywhere always
      const pos = snow.geometry.attributes.position;
      for (let i = 0; i < snowCount; i++) {
        pos.array[i * 3 + 1] -= dt * 1.8;
        pos.array[i * 3 + 2] += dt * 6;
        if (pos.array[i * 3 + 1] < 0) pos.array[i * 3 + 1] = 14;
        if (pos.array[i * 3 + 2] > 8) pos.array[i * 3 + 2] = -52;
      }
      pos.needsUpdate = true;

      if (phase === 'arrived') {
        if (input.consumeInteract()) chooseStop();
        return;
      }
      if (phase !== 'cruise' && phase !== 'run') return;
      if (input.consumeEscape()) {
        releaseSteering();
        window.__showMap?.();
        return;
      }
      if (input.consumeInteract()) switchStation();
      steer(dt);
      chaseCam(dt);
      exhaust(dt);
      if (phase === 'cruise') {
        moveRoad(dt * 10);
        cruiseTimer += dt;
        if (cruiseTimer >= 4.5) incomingCall();
        return;
      }

      const goal = window.__runDistance || 1050;
      const dz = speed * Math.min(dt, timer);
      timer = Math.max(0, timer - dt);
      spawn(dt);
      moveRoad(dz);
      moveHazards(dt, dz);
      this._distance += dz;
      updateProgress(this._distance, goal);
      if (this._distance >= goal) {
        phase = 'finish';
        showControls();
        setObjective('You made it to Yo Yogi!');
        dialogue.play([
          { speaker: 'Passenger', text: 'YO YOGI! There — the little sushi spot with the fogged-up windows! You made it!' },
          { speaker: 'Passenger', text: 'Thanks, Christian. Seriously.' },
          { speaker: 'Christian', text: 'No problem. Forget about the tip, though.' },
          { speaker: 'Passenger', text: 'All right… but here — free roll of sushi. You earned it, bronco.' },
          { speaker: 'Christian', text: 'Okay. NOW to Olivia’s. Baltimore after that.' },
        ]).then(() => { if (!disposed) chooseStop(); });
      } else if (timer === 0) {
        phase = 'retry';
        showControls();
        this._distance = 0;
        dialogue.play([
          { speaker: 'Passenger', text: 'They’re closing… we missed it. Ah man.' },
          { speaker: 'Christian', text: '…Or did we? Watch this. (You can retry — I believe in us.)' },
        ]).then(startRun);
      }
    },
    dispose() {
      disposed = true;
      clearTimeout(engineStart);
      clearTimeout(callTimer);
      if (phase === 'call') document.getElementById('phone-overlay').classList.add('hidden');
      window.removeEventListener('keydown', honk);
      window.removeEventListener('blur', releaseSteering);
      document.removeEventListener('visibilitychange', releaseSteering);
      document.body.classList.remove('driving');
      style.remove();
      controls.remove();
      stopAudio();
      if (window.__radioStop === stopAudio) delete window.__radioStop;
    },
  };
}
