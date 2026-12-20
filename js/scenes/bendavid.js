import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { sfxChime, positionalLoop } from '../engine/sfx.js';
import { makePerson, playerIdentity } from '../engine/character.js';
import { FollowCam, PlayerController, Interactions, showObjective, setObjective, choice, GuideMarker, Pickups, phoneOverlay, phoneText } from '../engine/core.js';
import { woodFloor, carpet, brickWall, nightSky, skyDome, snowGround, snowSprite } from '../engine/textures.js';

// ============================================================
// BENSIMON CASA — a brick colonial in Potomac MD. The annual
// Christmas party. Rebuilt from the Zillow listing: two-story
// white foyer, living room with the marble fireplace, formal
// dining with the gold chandelier, white kitchen with the big
// island, the two-story wood-paneled family room with the brick
// fireplace, sunroom, and the saltwater pool out back.
// One contiguous footprint — zero teleports: you simply walk
// through the doors like a real house.
// ============================================================

const mat = (c) => new THREE.MeshLambertMaterial({ color: c });
function box(w, h, d, m, x, y, z, parent) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof m === 'number' ? mat(m) : m);
  b.position.set(x, y, z);
  (parent).add(b);
  return b;
}
function cyl(r1, r2, h, m, x, y, z, parent, seg = 10) {
  const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), typeof m === 'number' ? mat(m) : m);
  c.position.set(x, y, z);
  (parent).add(c);
  return c;
}
function ctex(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export async function bendavidScene(game) {
  const { scene, camera, input, dialogue, faces } = game;

  // WINTER NIGHT — deep blue sky, snow falling, warm windows glowing
  scene.background = new THREE.Color(0x0c1226);
  scene.fog = new THREE.Fog(0x0c1226, 55, 150);
  skyDome(scene, nightSky());
  scene.add(new THREE.AmbientLight(0x8a90b8, 0.85));
  const moon = new THREE.DirectionalLight(0xb8c8e8, 0.5);
  moon.position.set(-10, 18, 14);
  scene.add(moon);
  const warm = new THREE.DirectionalLight(0xffe0b8, 0.25);
  warm.position.set(5, 10, -6);
  scene.add(warm);

  const ball = (r, m, x, y, z, parent) => {
    const s = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), typeof m === 'number' ? mat(m) : m);
    s.position.set(x, y, z);
    (parent || scene).add(s);
    return s;
  };
  const bounds = [];
  const wall = (x1, x2, z1, z2) => bounds.push({ minX: x1, maxX: x2, minZ: z1, maxZ: z2 });

  const ex = new THREE.Group(); // exterior + yard
  const IN = new THREE.Group(); // interior
  scene.add(ex, IN);

  // ============================================================
  // EXTERIOR — circular driveway, lawn, the long brick colonial
  // ============================================================
  const ground = new THREE.Mesh(new THREE.BoxGeometry(110, 0.2, 110), new THREE.MeshStandardMaterial({ map: snowGround(10, 10), roughness: 0.95 }));
  ground.position.set(0, -0.12, 0);
  ground.receiveShadow = true;
  ex.add(ground);

  // circular driveway — dark asphalt ring with a center island
  const driveM = mat(0x3c3c42);
  {
    const ring = new THREE.Mesh(new THREE.RingGeometry(4.5, 8.5, 40), driveM);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(1.5, 0.01, 18);
    ex.add(ring);
    const spur = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.05, 12), driveM);
    spur.position.set(1.5, 0.01, 28);
    ex.add(spur);
    const walk = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.06, 6.5), mat(0xa8a49a));
    walk.position.set(1.5, 0.02, 10.8);
    ex.add(walk);
    // center island — snowy hedge ring + light post
    cyl(2.2, 2.4, 0.5, 0x2a4a2a, 1.5, 0.25, 18, ex, 20);
    ball(0.55, 0xe8ecf2, 1.5, 0.65, 18, ex);
    cyl(0.06, 0.06, 2.6, 0x222228, 1.5, 1.3, 18, ex);
    const lampHead = ball(0.16, 0xffe0a0, 1.5, 2.7, 18, ex);
    const ll = new THREE.PointLight(0xffd9a0, 6, 9);
    ll.position.set(1.5, 2.7, 18);
    ex.add(ll);
  }
  wall(-0.6, 3.6, 16.3, 19.7); // island collision — center hedge only
  // NOTE: walkway through the ring at z 10.8-14 is open

  // THE HOUSE — long red-brick colonial spanning x -15..+15, front facade z=+8
  const brickT = brickWall('#7c4030', 14, 4);
  const brickM = new THREE.MeshStandardMaterial({ map: brickT, roughness: 0.9 });
  {
    // brick shell — segmented so the doorways are REAL openings in the brick.
    // front facade skin: thin slabs at z 8.0..8.1, gaps at the front door x 0.7..2.3
    const bs = (w, h, x, y, z, d = 0.1) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), brickM);
      p.position.set(x, y, z);
      ex.add(p);
    };
    // front facade — full height segments either side of the door + header above
    bs(15.7, 6.6, -7.15, 3.3, 8.3);
    bs(12.7, 6.6, 8.65, 3.3, 8.3);
    bs(1.6, 3.9, 1.5, 4.65, 8.3);      // header over the door
    // rear facade skin at z -10.1..-10.0 — gaps at kitchen french doors x -1..1 and sunroom door x 8..9.2
    bs(14, 6.6, -8, 3.3, -10.3);
    bs(7, 6.6, 4.5, 3.3, -10.3);
    bs(5.8, 6.6, 12.1, 3.3, -10.3);
    bs(2, 4.2, 0, 4.5, -10.3);         // header over french doors
    bs(1.2, 4.2, 8.6, 4.5, -10.3);     // header over sunroom door
    // side walls
    bs(0.1, 6.6, -15, 3.3, -1, 18.2);
    bs(0.1, 6.6, 15, 3.3, -4.625, 11.05);   // stops at the wing's rear face — never inside the wing
    // (no interior mass — the house is hollow; you walk inside it.
    //  the brick skins + interior walls are all anyone ever sees.)
    // gray shingle hip roof
    const roofM = mat(0x46464e);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 12.5, 3.4, 4), roofM);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.75, 1, 1.1);
    roof.position.set(0, 8.2, -1.2);
    ex.add(roof);
    // dormers along the front
    for (const dx of [-9, -4.5, 7.5, 12]) {
      box(1.5, 1.3, 1.2, brickM, dx, 7.3, 7.0, ex);
      const dr = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 1.15, 0.8, 4), roofM);
      dr.rotation.y = Math.PI / 4;
      dr.position.set(dx, 8.35, 7.0);
      ex.add(dr);
      box(0.9, 0.9, 0.1, 0xf2f2ee, dx, 7.3, 7.62, ex);
      box(0.7, 0.7, 0.12, 0x3a4a58, dx, 7.3, 7.64, ex);
    }
    // white frieze + portico over the front door
    box(30.2, 0.4, 0.5, 0xf2f2ee, 0, 6.5, 8.42, ex);
    box(3.0, 0.35, 1.8, 0xf2f2ee, 1.5, 3.4, 8.9, ex);
    for (const px of [0.35, 2.65]) {
      cyl(0.09, 0.11, 3.2, 0xf2f2ee, px, 1.6, 9.6, ex, 8);
      wall(px - 0.15, px + 0.15, 9.45, 9.75);
    }
    const pr = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 2.2, 1.0, 4), roofM);
    pr.rotation.y = Math.PI / 4;
    pr.scale.set(1.2, 1, 0.8);
    pr.position.set(1.5, 4.1, 8.9);
    ex.add(pr);
  }
  // garage wing — oversized 4-car, left side, set slightly forward like the listing
  {
    const roofM2 = mat(0x46464e);
    const gw = new THREE.Mesh(new THREE.BoxGeometry(7.5, 4.4, 6), brickM);
    gw.position.set(-18.5, 2.2, 6.2);
    ex.add(gw);
    const gr = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 4.4, 2.2, 4), roofM2);
    gr.rotation.y = Math.PI / 4;
    gr.scale.set(1.3, 1, 1.05);
    gr.position.set(-18.5, 5.4, 6.2);
    ex.add(gr);
    // dormer over the garage
    box(1.4, 1.2, 1.1, brickM, -18.5, 5.2, 8.6, ex);
    const gdr = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 1.05, 0.75, 4), roofM2);
    gdr.rotation.y = Math.PI / 4;
    gdr.position.set(-18.5, 6.15, 8.6);
    ex.add(gdr);
    // four garage doors — white panel doors facing the street
    for (const gx of [-21.0, -19.4, -17.8, -16.2]) {
      box(1.4, 2.3, 0.12, 0xf0f0ec, gx, 1.15, 9.28, ex);
      for (let pi = 0; pi < 3; pi++) box(1.3, 0.04, 0.02, 0xd0d0cc, gx, 0.55 + pi * 0.7, 9.36, ex);
      // tiny windows at the top of each door
      box(1.1, 0.28, 0.04, 0x3a4a58, gx, 1.95, 9.34, ex);
    }
    wall(-22.4, -14.8, 3.0, 9.5);
    // lit carriage lamps flanking the garage doors
    for (const lx of [-21.9, -15.4]) {
      box(0.16, 0.3, 0.16, 0x1a1a1a, lx, 2.4, 9.35, ex);
      ball(0.06, 0xffd9a0, lx, 2.4, 9.42, ex);
      const cl = new THREE.PointLight(0xffd9a0, 3, 5);
      cl.position.set(lx, 2.4, 9.6);
      ex.add(cl);
    }
  }
  // chimneys on the main roof — two, like the listing
  for (const cx6 of [-8, 9]) {
    const chm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.2, 0.9), brickM);
    chm.position.set(cx6, 7.6, -3);
    ex.add(chm);
    box(1.1, 0.2, 1.1, 0x8a8578, cx6, 8.7, -3, ex);
  }

  // front windows — warm lit glass, white shutters; door opening at x 1.5
  function litWindow(wx, wy, wz, parent = ex, glow = true) {
    box(1.0, 1.4, 0.1, 0xf2f2ee, wx, wy, wz, parent);
    const gm = glow ? new THREE.MeshBasicMaterial({ color: 0xffd9a0 }) : mat(0x2a3a48);
    const g = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.22, 0.1), gm);
    g.position.set(wx, wy, wz + 0.01);
    parent.add(g);
    box(0.05, 1.22, 0.12, 0xf2f2ee, wx, wy, wz + 0.015, parent);
    box(0.82, 0.05, 0.12, 0xf2f2ee, wx, wy, wz + 0.015, parent);
    for (const sx of [-0.68, 0.68]) box(0.34, 1.4, 0.06, 0x2a4a3a, wx + sx, wy, wz, parent);
  }
  for (const [wx, wy] of [[-12, 1.8], [-9.5, 1.8], [-7, 1.8], [-12, 4.6], [-9.5, 4.6], [-7, 4.6], [-3.5, 4.6], [6, 4.6], [8.5, 1.8], [11, 1.8], [13.2, 1.8], [8.5, 4.6], [11, 4.6], [-3.5, 1.8]]) {
    litWindow(wx, wy, 8.4);
  }
  // wreaths on every ground-floor front window — classic potomac christmas
  for (const wx of [-12, -9.5, -7, -3.5, 8.5, 11, 13.2]) {
    const wr2 = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.09, 7, 14), mat(0x1e4a26));
    wr2.position.set(wx, 1.9, 8.52);
    ex.add(wr2);
    ball(0.05, 0xc02828, wx, 1.64, 8.55, ex);
    for (let wi2 = 0; wi2 < 5; wi2++) {
      ball(0.035, 0xffc060, wx + Math.cos(wi2 * 1.26) * 0.3, 1.9 + Math.sin(wi2 * 1.26) * 0.3, 8.55, ex);
    }
  }
  // two-story foyer window over the door — arched hint
  box(1.6, 2.4, 0.1, 0xf2f2ee, 1.5, 5.0, 8.4, ex);
  const fw = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.2, 0.1), new THREE.MeshBasicMaterial({ color: 0xffd9a0 }));
  fw.position.set(1.5, 5.0, 8.41);
  ex.add(fw);

  // CHRISTMAS LIGHTS — warm white strands along the roofline + portico
  {
    const strandM = new THREE.MeshBasicMaterial({ color: 0xffc060 });
    for (let i = 0; i < 60; i++) {
      const lx = -14.5 + i * 0.5;
      const droop = Math.sin(i * 1.2) * 0.12;
      const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.045, 5, 4), strandM);
      b2.position.set(lx, 6.32 + droop, 8.45);
      ex.add(b2);
    }
    // lit wreath on the door + garland around the frame
    const wr = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.13, 8, 18), mat(0x1e4a26));
    wr.position.set(1.5, 1.85, 8.52);
    ex.add(wr);
    ball(0.07, 0xc02828, 1.5, 1.5, 8.56, ex);
    for (let gi = 0; gi < 10; gi++) ball(0.05, gi % 2 ? 0xc02828 : 0xffc060, 1.5 + Math.cos(gi) * 0.42, 1.85 + Math.sin(gi) * 0.42, 8.58, ex);
    // bushes with nets of lights along the facade
    for (const bx of [-5.5, -2, 5, 6.8]) {
      ball(0.75, 0x24402a, bx, 0.55, 8.9, ex);
      for (let li = 0; li < 14; li++) {
        const a = li * 1.7;
        const bulb = ball(0.06, 0xffc060, bx + Math.cos(a) * 0.62, 0.28 + li * 0.06, 8.9 + Math.sin(a) * 0.55, ex);
        bulb.material = new THREE.MeshBasicMaterial({ color: li % 3 === 0 ? 0xffe8a0 : 0xffc060 });
      }
      wall(bx - 0.7, bx + 0.7, 8.5, 9.3);
    }
  }
  // two red bows + garland draped on the portico columns — done implicitly by wreath
  // rear facade windows — visible from the terrace/pool, matching interior rooms
  for (const wx of [-3.0, 3.0]) {
    box(1.7, 1.5, 0.06, 0x2a3a48, wx, 1.9, -10.38, ex);
    box(1.9, 0.1, 0.1, 0xf0f0ec, wx, 2.7, -10.4, ex);
    box(1.9, 0.1, 0.1, 0xf0f0ec, wx, 1.1, -10.4, ex);
    box(0.08, 1.5, 0.08, 0xf0f0ec, wx, 1.9, -10.42, ex);
    box(1.7, 0.06, 0.08, 0xf0f0ec, wx, 1.9, -10.42, ex);
  }
  for (const wx of [-10.5, -8.5, -6.5]) {
    box(1.5, 2.4, 0.06, 0x3a3226, wx, 1.8, -10.38, ex);
    box(1.7, 0.1, 0.1, 0xf0f0ec, wx, 3.05, -10.4, ex);
    box(1.7, 0.1, 0.1, 0xf0f0ec, wx, 0.55, -10.4, ex);
    box(0.08, 2.4, 0.08, 0xf0f0ec, wx, 1.8, -10.42, ex);
  }
  for (let wi = 0; wi < 4; wi++) {
    const wx = 4.6 + wi * 2.2;
    box(1.9, 2.2, 0.06, 0x24344a, wx, 1.7, -10.38, ex);
    box(2.0, 0.09, 0.09, 0xf0f0ec, wx, 2.85, -10.4, ex);
    box(2.0, 0.09, 0.09, 0xf0f0ec, wx, 0.55, -10.4, ex);
    box(0.07, 2.2, 0.07, 0xf0f0ec, wx, 1.7, -10.42, ex);
  }
  for (const wx of [-11, -7, -2, 3, 8, 12]) {
    box(1.1, 1.3, 0.06, 0x1e2c3a, wx, 4.6, -10.38, ex);
    box(1.3, 0.09, 0.09, 0xf0f0ec, wx, 5.3, -10.4, ex);
    box(1.3, 0.09, 0.09, 0xf0f0ec, wx, 3.9, -10.4, ex);
  }
  box(29.5, 0.14, 0.14, 0xd8d8d2, 0, 6.55, -10.42, ex);
  for (const dx of [-13.5, 0, 13.5]) box(0.12, 6.5, 0.12, 0xd8d8d2, dx, 3.25, -10.44, ex);
  {
    const dl = new THREE.PointLight(0xffd9a0, 6, 7);
    dl.position.set(0, 1.6, -11);
    ex.add(dl);
  }

  // mature trees — bare winter branches + evergreens with snow
  function winterTree(tx, tz, s = 1, evergreen = false) {
    cyl(0.12 * s, 0.2 * s, 2.2 * s, 0x3a2e24, tx, 1.1 * s, tz, ex, 7);
    if (evergreen) {
      for (let ti = 0; ti < 3; ti++) {
        const rr = (1.5 - ti * 0.4) * s;
        const cn = new THREE.Mesh(new THREE.ConeGeometry(rr, 1.4 * s, 8), mat(0x1e3a26));
        cn.position.set(tx, (2.0 + ti * 0.9) * s, tz);
        ex.add(cn);
        const sn = new THREE.Mesh(new THREE.ConeGeometry(rr * 0.8, 0.5 * s, 8), mat(0xe8ecf2));
        sn.position.set(tx, (2.35 + ti * 0.9) * s, tz);
        ex.add(sn);
      }
    } else {
      for (let bi = 0; bi < 5; bi++) {
        const a = bi * 1.25 + tx;
        const br = cyl(0.03 * s, 0.06 * s, 1.6 * s, 0x3a2e24, tx + Math.cos(a) * 0.5 * s, 2.6 * s, tz + Math.sin(a) * 0.5 * s, ex, 5);
        br.rotation.z = Math.cos(a) * 0.7;
        br.rotation.x = Math.sin(a) * 0.7;
      }
    }
    wall(tx - 0.3, tx + 0.3, tz - 0.3, tz + 0.3);
  }
  winterTree(-10, 13, 1.2, true);
  winterTree(10, 14, 1.1, false);
  winterTree(-15, 20, 1.3, true);
  winterTree(14, 22, 1.2, true);
  winterTree(-6, 25, 1.0, false);
  winterTree(20, 12, 1.2, true);
  winterTree(-20, 8, 1.3, true);
  winterTree(19, -14, 1.2, true);
  winterTree(-19, -16, 1.3, true);
  winterTree(14, -25, 1.1, true);
  winterTree(-14, -27, 1.2, false);

  // cars parked for the party — the cul-de-sac came out
  function car(cx, cz, ry, color) {
    const cg = new THREE.Group();
    box(1.8, 0.62, 4.2, color, 0, 0.62, 0, cg);
    box(1.6, 0.55, 2.3, 0x1a1e24, 0, 1.2, 0.1, cg);
    for (const [wx2, wz2] of [[-0.8, 1.35], [0.8, 1.35], [-0.8, -1.35], [0.8, -1.35]]) {
      const w = cyl(0.32, 0.32, 0.2, 0x0a0a0a, wx2, 0.32, wz2, cg, 12);
      w.rotation.z = Math.PI / 2;
    }
    ball(0.35, 0xe8ecf2, 0, 1.52, 0.1, cg); // snow cap on the roof
    cg.position.set(cx, 0, cz);
    cg.rotation.y = ry;
    ex.add(cg);
    wall(cx - 1.6, cx + 1.6, cz - 1.6, cz + 1.6);
  }
  car(-6.5, 16.5, Math.PI / 2 + 0.4, 0x8a2020);
  car(9.5, 16.0, -Math.PI / 2 - 0.5, 0x2a3a5a);
  car(7.8, 25.5, 0.2, 0x3a3a3e);

  // snow falling — exterior volumes only (front yard + backyard)
  const snowCount = 900;
  const snowGeo = new THREE.BufferGeometry();
  const snowPos = new Float32Array(snowCount * 3);
  for (let i = 0; i < snowCount; i++) {
    const front = i % 2 === 0;
    snowPos[i * 3] = (Math.random() - 0.5) * 70;
    snowPos[i * 3 + 1] = Math.random() * 14;
    snowPos[i * 3 + 2] = front ? 9 + Math.random() * 24 : -12 - Math.random() * 24;
  }
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ size: 0.12, map: snowSprite(), transparent: true, opacity: 0.85, depthWrite: false }));
  ex.add(snow);


  // ============================================================
  // INTERIOR SHELL — floors, walls with REAL doorways.
  // front row z +2..+8: living x -13..-2 | foyer x -2..+5 | dining x +5..+14
  // back row  z -10..+2: family x -13..-4 | kitchen x -4..+4 | sunroom x +4..+14
  // ============================================================
  const ceilM = mat(0xf2eee4);
  const addCeil = (w, d, x, y, z) => { const c = new THREE.Mesh(new THREE.BoxGeometry(w, 0.15, d), ceilM); c.position.set(x, y, z); IN.add(c); };
  addCeil(11, 6.2, -7.5, 3.45, 5);      // living
  addCeil(9, 6.2, 9.5, 3.45, 5);        // dining
  addCeil(9, 12.2, -8.5, 6.15, -4);     // family — two-story vault, below roof base
  addCeil(8, 12.2, 0, 3.45, -4);        // kitchen
  addCeil(10, 12.2, 9, 3.45, -4);       // sunroom
  // warm pine plank ceiling over the sunroom interior — the beams read against it
  {
    const pineCT = ctex(128, 128, (x) => {
      x.fillStyle = '#7a5a3a'; x.fillRect(0, 0, 128, 128);
      for (let p2 = 0; p2 < 8; p2++) {
        x.fillStyle = p2 % 2 ? '#86643f' : '#745434';
        x.fillRect(0, p2 * 16 + 1, 128, 14);
      }
    }, 4, 4);
    const pc = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.1, 12.4), new THREE.MeshStandardMaterial({ map: pineCT, roughness: 0.8 }));
    pc.position.set(9, 3.36, -4);
    const sunL = new THREE.PointLight(0xffe0b0, 6, 10);
    sunL.position.set(9, 2.9, -4);
    IN.add(sunL);
    IN.add(pc);
  }
  addCeil(7.2, 6.2, 1.5, 6.15, 5);        // foyer — two-story vault, below roof base

  // floors — hardwood throughout front rooms, brick pavers in foyer+kitchen
  const oakT = woodFloor('#9a7648', 5, 4);
  const oakM = new THREE.MeshStandardMaterial({ map: oakT, roughness: 0.55 });
  const paverT = ctex(128, 128, (x) => {
    // herringbone brick pavers — the foyer's signature floor
    x.fillStyle = '#6e4438'; x.fillRect(0, 0, 128, 128);
    x.fillStyle = '#8a5340';
    for (let ry = 0; ry < 8; ry++) {
      for (let rx = 0; rx < 4; rx++) {
        const ox = (ry % 2) * 16;
        x.fillRect(rx * 32 + ox + 1, ry * 16 + 1, 30, 14);
        x.fillStyle = '#7c4a3a';
        x.fillRect(rx * 32 + ox + 1, ry * 16 + 1, 30, 4);
        x.fillStyle = '#8a5340';
      }
    }
  }, 5, 5);
  const paverM = new THREE.MeshStandardMaterial({ map: paverT, roughness: 0.7 });
  // hexagonal terracotta tiles — the real kitchen floor, photo-verified
  const hexT = ctex(256, 256, (x) => {
    x.fillStyle = '#5e3a30'; x.fillRect(0, 0, 256, 256);
    const hex = (cx, cy, r) => {
      x.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = Math.PI / 3 * i + Math.PI / 6;
        const px = cx + r * Math.cos(a), py = cy + r * Math.sin(a);
        i ? x.lineTo(px, py) : x.moveTo(px, py);
      }
      x.closePath();
      const shade = 0.9 + ((cx * 7 + cy * 13) % 5) * 0.05;
      x.fillStyle = `rgb(${Math.round(138 * shade)},${Math.round(82 * shade)},${Math.round(64 * shade)})`;
      x.fill();
    };
    const r = 30, wstep = r * 1.74, hstep = r * 1.5;
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 6; col++) {
        hex(col * wstep + (row % 2 ? wstep / 2 : 0), row * hstep, r - 1.5);
      }
    }
  }, 4, 4);
  const hexM = new THREE.MeshStandardMaterial({ map: hexT, roughness: 0.65 });
  function floorSlab(w, d, x, z, m) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d), m);
    f.position.set(x, -0.05, z);
    f.receiveShadow = true;
    IN.add(f);
  }
  floorSlab(11, 6.2, -7.5, 5, oakM);     // living
  floorSlab(7.2, 6.2, 1.5, 5, paverM);   // foyer
  floorSlab(9, 6.2, 9.5, 5, oakM);       // dining
  floorSlab(9, 12.2, -8.5, -4, oakM);    // family
  floorSlab(8, 12.2, 0, -4, hexM);      // kitchen — hexagonal terracotta like the real one
  floorSlab(10, 12.2, 9, -4, oakM);      // sunroom

  // ---- WALLS ----
  const wallM = mat(0xf0ebe0);      // warm white
  const panelM = ctex(128, 128, (x) => {
    // knotty pine paneling — the family room + sunroom's 1979 soul
    x.fillStyle = '#7a5a34'; x.fillRect(0, 0, 128, 128);
    for (let px = 0; px < 8; px++) {
      x.fillStyle = px % 2 ? '#6e4f2c' : '#8a6538';
      x.fillRect(px * 16 + 1, 0, 14, 128);
      x.fillStyle = 'rgba(0,0,0,0.25)';
      x.fillRect(px * 16, 0, 1, 128);
      for (let k = 0; k < 3; k++) {
        x.fillStyle = 'rgba(60,40,18,0.5)';
        x.beginPath();
        x.ellipse(px * 16 + 4 + Math.random() * 8, Math.random() * 128, 2.2, 3.5, 0, 0, 7);
        x.fill();
      }
    }
  }, 4, 2);
  const pineMat = new THREE.MeshStandardMaterial({ map: panelM, roughness: 0.8 });

  // helper: wall segment + collision in one
  function wseg(w, h, d, x, y, z, m, collide = true) {
    box(w, h, d, m, x, y, z, IN);
    if (collide) wall(x - w / 2 - 0.05, x + w / 2 + 0.05, z - d / 2 - 0.05, z + d / 2 + 0.05);
  }

  // FRONT WALL (z=+8) — solid except the front door opening x 0.7..2.3
  wseg(8.3, 6.6, 0.35, -8.85, 3.3, 8, wallM);   // living front x -13..-4.7
  wseg(1.7, 6.6, 0.35, -3.85, 3.3, 8, wallM);   // foyer-left filler x -4.7..-3
  wseg(3.7, 6.6, 0.35, -1.15, 3.3, 8, wallM);   // x -3..0.7
  wseg(2.7, 6.6, 0.35, 3.65, 3.3, 8, wallM);    // x 2.3..5
  wseg(9, 6.6, 0.35, 9.5, 3.3, 8, wallM);       // dining front x 5..14
  // door frame + open double doors
  box(0.14, 2.6, 0.4, 0xf4f4f0, 0.62, 1.3, 8, IN);
  box(0.14, 2.6, 0.4, 0xf4f4f0, 2.38, 1.3, 8, IN);
  box(1.9, 0.16, 0.4, 0xf4f4f0, 1.5, 2.66, 8, IN);
  {
    // dark wood double doors swung open inward
    const drM = new THREE.MeshStandardMaterial({ color: 0x4a2e1c, roughness: 0.5 });
    for (const [hx, dir] of [[0.7, 1], [2.3, -1]]) {
      const dg = new THREE.Group();
      const dp = new THREE.Mesh(new THREE.BoxGeometry(0.78, 2.5, 0.07), drM);
      dp.position.set(dir * 0.39, 1.25, 0);
      dg.add(dp);
      ball(0.035, 0xc8a038, dir * 0.68, 1.2, 0.06, dg);
      dg.position.set(hx, 0, 7.9);
      dg.rotation.y = dir * 2.5;
      IN.add(dg);
    }
  }

  // BACK WALL (z=-10) — solid except kitchen French doors x -1..+1 and sunroom door x 8..9.2
  wseg(9, 6.6, 0.35, -8.5, 3.3, -10, pineMat);  // family rear — wood paneled w/ big windows added on face
  wseg(3, 3.4, 0.35, -2.5, 1.7, -10, wallM);    // kitchen x -4..-1
  wseg(3, 3.4, 0.35, 2.5, 1.7, -10, wallM);     // kitchen x 1..4
  wseg(4, 3.4, 0.35, 6, 1.7, -10, pineMat);     // sunroom x 4..8
  wseg(4.8, 3.4, 0.35, 11.6, 1.7, -10, pineMat);// sunroom x 9.2..14
  // upper band across the rear above door height (kitchen/sunroom are 1-story interior height)
  box(8.2, 3.2, 0.34, 0xf0ebe0, 0, 5.0, -10, IN);
  box(10.2, 3.2, 0.34, 0x7a5a3a, 9, 5.0, -10, IN);   // sunroom upper band — pine, closes the sky gap

  // attic filler — dark mass above the one-story ceilings, clear of the vaults
  {
    const atticM = new THREE.MeshStandardMaterial({ color: 0x241c16, roughness: 1 });
    const ab1 = new THREE.Mesh(new THREE.BoxGeometry(18, 2.2, 12), atticM);
    ab1.position.set(5, 5.4, -4);   // rear one-story zone x -4..14, z -10..2
    IN.add(ab1);
    const ab2 = new THREE.Mesh(new THREE.BoxGeometry(11, 2.2, 6.2), atticM);
    ab2.position.set(-7.5, 5.4, 5); // front-west x -13..-2, z 2..8
    IN.add(ab2);
    const ab3 = new THREE.Mesh(new THREE.BoxGeometry(9, 2.2, 6.2), atticM);
    ab3.position.set(9.5, 5.4, 5);  // front-east x 5..14, z 2..8
    IN.add(ab3);
  }

  // WEST WALL (x=-13) + EAST WALL (x=+14) — full height, solid
  wseg(0.35, 6.6, 18.4, -13, 3.3, -1, wallM);
  wseg(0.35, 6.6, 12.4, 14, 3.3, -4.0, wallM);  // east wall north of the wing doorway
  wseg(0.35, 6.6, 4.2, 14, 3.3, 6.1, wallM);    // east wall south of the wing doorway
  box(0.35, 4.2, 1.8, 0xf0ebe0, 14, 4.5, 3.1, IN); // header above the wing doorway

  // basement stairwell visual at the foyer corner — descending dark opening + handrail
  {
    // recessed dark opening in the floor with descending steps
    box(1.5, 0.04, 1.9, 0x2a2018, 3.9, 0.02, 2.9, IN);
    // warm light rising from the basement stairwell — reads as a real descending stair
    const stwell = new THREE.PointLight(0xffd9a0, 3, 3.2);
    stwell.position.set(3.9, 0.7, 2.9);
    IN.add(stwell);
    for (let st3 = 0; st3 < 4; st3++) {
      box(1.3, 0.09, 0.3, 0x8a6a48, 3.9, 0.05 - st3 * 0.11, 2.3 + st3 * 0.35, IN);
    }
    // brass handrail + newel post — matches the grand staircase energy
    cyl(0.03, 0.03, 1.6, 0xc8a038, 3.15, 0.85, 2.9, IN, 8).rotation.x = 0.5;
    ball(0.06, 0xc8a038, 3.15, 1.5, 2.3, IN);
    // slim guard rail on the east edge only — the walking line stays clear
    box(0.08, 0.9, 1.9, 0xf0ebe0, 4.72, 0.45, 2.9, IN);
    wall(4.62, 4.82, 2.0, 3.8);
    // a little sconce glow over the stairs — wayfinding
    ball(0.06, 0xffe0a0, 3.9, 1.9, 2.2, IN);
  }

  // INTERIOR: wall between front row and back row (z=+2)
  // living|family x -13..-4 — opening x -8..-6.5 (living→family)
  wseg(5, 3.4, 0.3, -10.5, 1.7, 2, wallM);      // x -13..-8
  wseg(4.5, 3.4, 0.3, -4.25, 1.7, 2, wallM);    // x -6.5..-2
  // foyer|kitchen x -4..+4 hmm wait foyer is x -2..+5. Wall z=+2 spans x -2..+5 for foyer/kitchen boundary + part of dining/sunroom
  wseg(4.2, 3.4, 0.3, -0.4, 1.7, 2, wallM);     // x -2.5..1.7 foyer rear (opening x 1.7..3.3)
  wseg(1.7, 3.4, 0.3, 4.15, 1.7, 2, wallM);     // x 3.3..5
  // dining|sunroom x 5..14 — opening x 8.5..10
  wseg(3.5, 3.4, 0.3, 6.75, 1.7, 2, wallM);     // x 5..8.5
  wseg(4, 3.4, 0.3, 12, 1.7, 2, wallM);         // x 10..14
  // cased opening trim at the three rear openings
  for (const [ox, ow] of [[-7.25, 1.5], [2.5, 1.6], [9.25, 1.5]]) {
    box(0.12, 2.5, 0.34, 0xf4f4f0, ox - ow / 2, 1.25, 2, IN);
    box(0.12, 2.5, 0.34, 0xf4f4f0, ox + ow / 2, 1.25, 2, IN);
    box(ow + 0.2, 0.14, 0.34, 0xf4f4f0, ox, 2.55, 2, IN);
  }

  // INTERIOR: vertical walls front row — living|foyer at x=-2, foyer|dining at x=+5
  // living|foyer: arched opening z 4..5.6
  wseg(0.3, 3.4, 2.4, -2, 1.7, 6.8, wallM);     // z 5.6..8
  wseg(0.3, 3.4, 2.0, -2, 1.7, 3.0, wallM);     // z 2..4
  // foyer|dining: arched opening z 4..5.6
  wseg(0.3, 3.4, 2.4, 5, 1.7, 6.8, wallM);
  wseg(0.3, 3.4, 2.0, 5, 1.7, 3.0, wallM);
  // arch trim
  for (const ax of [-2, 5]) {
    box(0.36, 0.35, 1.7, 0xf4f4f0, ax, 2.62, 4.8, IN);
    box(0.36, 2.5, 0.12, 0xf4f4f0, ax, 1.25, 4.05, IN);
    box(0.36, 2.5, 0.12, 0xf4f4f0, ax, 1.25, 5.55, IN);
  }

  // INTERIOR: back row dividers — family|kitchen at x=-4, kitchen|sunroom at x=+4
  // family|kitchen: opening z -3.5..-2
  wseg(0.3, 3.4, 4.0, -4, 1.7, 0, wallM);       // z +2..-2
  wseg(0.3, 3.4, 6.5, -4, 1.7, -6.75, wallM);   // z -3.5..-10
  // kitchen|sunroom: opening z -3.5..-2
  wseg(0.3, 3.4, 4.0, 4, 1.7, 0, wallM);
  wseg(0.3, 3.4, 6.5, 4, 1.7, -6.75, wallM);

  // UPPER FILLERS — walls bounding the two-story vaults continue to the high
  // ceilings. without these the camera looks over the 3.4m walls into black void.
  box(0.28, 3.6, 6.0, 0xf0ebe0, -2, 5.2, 5, IN);    // foyer west upper
  box(0.28, 3.6, 6.0, 0xf0ebe0, 5, 5.2, 5, IN);     // foyer east upper
  box(7.2, 3.6, 0.28, 0xf0ebe0, 1.5, 5.2, 2, IN);   // foyer rear upper
  box(9.2, 3.6, 0.28, 0xf0ebe0, -8.5, 5.2, 2, IN);  // family rear upper
  box(0.28, 3.6, 12.2, 0x7a5a34, -4, 5.2, -4, IN);  // family east upper (pine to match)
  box(0.28, 3.6, 12.2, 0x7a5a34, -13, 5.2, -4, IN).visible = false; // west wall already full height

  // crown molding along the foyer vault spring line + baseboards everywhere (cheap strips)
  box(7.2, 0.14, 0.1, 0xf4f4f0, 1.5, 4.4, 2.15, IN);


  // ============================================================
  // FOYER — two-story, white staircase with dark rail, hex lantern,
  // round pedestal table with flowers. GARLAND + LIGHTS for the party.
  // ============================================================
  {
    // staircase along the east wall (x 4.5), rising toward the back — visual only
    const stairG = new THREE.Group();
    const oakT2 = new THREE.MeshStandardMaterial({ color: 0x6a4426, roughness: 0.45 });
    for (let i = 0; i < 9; i++) {
      const sy = 0.19 + i * 0.21;
      const sz = 7.2 - i * 0.42;
      box(1.15, 0.19, 0.42, 0xf4f4f0, 0, sy - 0.09, sz, stairG);  // white riser+tread body
      box(1.15, 0.05, 0.44, oakT2, 0, sy + 0.02, sz, stairG);     // oak tread cap
    }
    // upper landing hint vanishing into the second floor
    box(1.15, 0.2, 1.4, 0xf4f4f0, 0, 2.05, 2.6, stairG);
    // dark handrail + black balusters
    const rail = box(0.09, 0.09, 4.6, 0x3a2416, -0.55, 2.2, 5.4, stairG);
    rail.rotation.x = 0.42;
    for (let bi = 0; bi < 10; bi++) {
      const bb = box(0.025, 0.85, 0.025, 0x1a1a1a, -0.55, 1.3 + bi * 0.045, 7.1 - bi * 0.42, stairG);
      bb.rotation.x = 0.0;
    }
    // newel post with ball finial
    box(0.14, 1.1, 0.14, 0x3a2416, -0.55, 0.55, 7.35, stairG);
    ball(0.09, 0x3a2416, -0.55, 1.16, 7.35, stairG);
    stairG.position.set(-4.5, 0, 2.9);
    stairG.rotation.y = Math.PI / 2;
    stairG.scale.setScalar(0.85);
    IN.add(stairG);
    wall(-1.75, 1.75, 2.25, 3.55);
    // GARLAND with warm lights along the banister
    for (let gi = 0; gi < 12; gi++) {
      const gx2 = 1.45 - gi * 0.27;
      const gy = 1.05 + gi * 0.12 + Math.sin(gi * 1.4) * 0.05;
      ball(0.06, 0x1e4a26, gx2, gy, 2.55, IN);
      if (gi % 2 === 0) ball(0.035, 0xffc060, gx2, gy + 0.05, 2.55, IN);
      if (gi % 3 === 0) ball(0.04, 0xc02828, gx2, gy - 0.04, 2.55, IN);
    }
    // foyer face of the dining divider — gilt mirror, console, sconces, wainscot
    // so the big wall behind the entry doesn't read blank
    for (const mx of [12]) {
      box(2.6, 0.9, 0.05, 0xf6f4ee, mx, 0.45, 2.17, IN);          // wainscot panel
      box(1.0, 1.3, 0.06, 0xc8a038, mx, 2.1, 2.17, IN);           // gilt frame
      box(0.8, 1.1, 0.05, 0x8a9aaa, mx, 2.1, 2.19, IN).material = new THREE.MeshStandardMaterial({ color: 0x9ab0c0, roughness: 0.05, metalness: 0.9 });  // mirror glass
      box(1.3, 0.05, 0.35, 0x5a3a22, mx, 0.95, 2.35, IN);         // console top
      box(0.05, 0.9, 0.05, 0x5a3a22, mx - 0.55, 0.48, 2.35, IN);
      box(0.05, 0.9, 0.05, 0x5a3a22, mx + 0.55, 0.48, 2.35, IN);
      cyl(0.035, 0.05, 0.22, 0xc8a038, mx - 0.75, 1.75, 2.2, IN, 8);   // sconces
      cyl(0.035, 0.05, 0.22, 0xc8a038, mx + 0.75, 1.75, 2.2, IN, 8);
      ball(0.05, 0xffe0b0, mx - 0.75, 1.9, 2.2, IN);
      ball(0.05, 0xffe0b0, mx + 0.75, 1.9, 2.2, IN);
      ball(0.09, 0x1e4a26, mx, 1.05, 2.38, IN);                   // greenery on the console
      ball(0.05, 0xc02828, mx + 0.12, 1.08, 2.38, IN);
      wall(mx - 0.7, mx + 0.7, 2.15, 2.55);
    }
    // hexagonal lantern pendant — same fixture family as stacy's, scaled up
    const ch = new THREE.Group();
    const iron = mat(0x1c1c1c);
    cyl(0.16, 0.42, 0.5, iron, 0, -0.25, 0, ch, 6);
    cyl(0.42, 0.3, 0.55, iron, 0, -0.78, 0, ch, 6);
    const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.28, 0.85, 6, 1, true), new THREE.MeshStandardMaterial({ color: 0xd8e8f0, transparent: true, opacity: 0.16, roughness: 0.1, side: THREE.DoubleSide }));
    gl.position.y = -0.7;
    ch.add(gl);
    for (let ci = 0; ci < 6; ci++) {
      const a = ci * Math.PI / 3;
      cyl(0.018, 0.018, 0.2, 0xf4f0e0, Math.cos(a) * 0.13, -0.8, Math.sin(a) * 0.13, ch, 6);
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffd890 }));
      fl.position.set(Math.cos(a) * 0.13, -0.67, Math.sin(a) * 0.13);
      ch.add(fl);
    }
    cyl(0.015, 0.015, 2.6, 0x282828, 0, 1.3, 0, ch, 6);
    ch.position.set(1.5, 5.9, 5);
    IN.add(ch);
    const ll2 = new THREE.PointLight(0xffe0b0, 16, 13);
    ll2.position.set(1.5, 4.9, 5);
    IN.add(ll2);
    // round pedestal table center — white flowers like the listing photo
    cyl(0.5, 0.42, 0.06, 0x3a2a1c, -0.9, 0.95, 6.5, IN, 14);
    cyl(0.09, 0.14, 0.9, 0x3a2a1c, -0.9, 0.48, 6.5, IN, 10);
    cyl(0.3, 0.24, 0.06, 0x3a2a1c, -0.9, 0.05, 6.5, IN, 12);
    cyl(0.08, 0.11, 0.22, 0x7a9a8a, -0.9, 1.08, 6.5, IN, 8);
    for (let fi = 0; fi < 6; fi++) {
      const bl = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), mat(fi % 2 ? 0xf0e0e8 : 0xf6f2f0));
      bl.position.set(-0.9 + (Math.random() - 0.5) * 0.28, 1.28 + Math.random() * 0.1, 6.5 + (Math.random() - 0.5) * 0.24);
      IN.add(bl);
    }
    wall(-1.4, -0.4, 6.0, 7.0);
    // mini tabletop Christmas tree next to the flowers — it's a party
    cyl(0.03, 0.03, 0.15, 0x3a2a1c, -1.25, 1.02, 6.25, IN, 6);
    const tt = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.4, 8), mat(0x1e4a26));
    tt.position.set(-1.25, 1.3, 6.25);
    IN.add(tt);
    // wainscoting on foyer walls
    box(7, 0.9, 0.06, 0xf6f4ee, 1.5, 0.45, 2.18, IN);
  }

  // ============================================================
  // LIVING ROOM — marble fireplace, gray sofas, geometric coffee
  // table, the horse artwork. Exactly the listing photo.
  // ============================================================
  {
    // marble fireplace on the west wall — white marble surround, black interior
    box(0.5, 1.5, 1.9, 0xf0ece4, -12.7, 0.75, 4.5, IN);
    box(0.15, 1.0, 1.1, 0x14100c, -12.42, 0.5, 4.5, IN);
    box(0.55, 0.12, 2.1, 0xf6f2ea, -12.68, 1.52, 4.5, IN); // mantel
    // marble veining hint — gray streaks
    box(0.02, 1.3, 0.06, 0xd8d4cc, -12.44, 0.8, 3.95, IN);
    box(0.02, 1.3, 0.05, 0xd8d4cc, -12.44, 0.8, 5.1, IN);
    // fire glow + flames
    const fireL = new THREE.PointLight(0xff8030, 5, 5);
    fireL.position.set(-12.2, 0.6, 4.5);
    IN.add(fireL);
    const fl1 = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.4, 6), new THREE.MeshBasicMaterial({ color: 0xff9840 }));
    fl1.position.set(-12.35, 0.32, 4.5);
    IN.add(fl1);
    // candles + greenery on the mantel — party dressed
    for (const mz of [3.8, 5.2]) {
      cyl(0.03, 0.03, 0.18, 0xf4f0e0, -12.68, 1.67, mz, IN, 6);
      ball(0.02, 0xffd890, -12.68, 1.79, mz, IN);
    }
    for (let mi = 0; mi < 6; mi++) ball(0.05, 0x1e4a26, -12.68, 1.6, 4.0 + mi * 0.2, IN);
    // mirror above mantel — thin gold frame
    box(0.06, 1.0, 1.3, 0xc8a038, -12.9, 2.3, 4.5, IN);
    box(0.04, 0.86, 1.16, 0x8a9aa8, -12.87, 2.3, 4.5, IN);
    wall(-13, -12.2, 3.4, 5.6);

    // gray sofa facing the fireplace + cream armchairs + geometric coffee table
    const sofaM = mat(0x8a8a8e);
    const sg = new THREE.Group();
    box(2.4, 0.5, 1.0, sofaM, 0, 0.35, 0, sg);
    box(2.4, 0.55, 0.25, sofaM, 0, 0.75, -0.42, sg);
    box(0.25, 0.35, 1.0, sofaM, -1.08, 0.65, 0, sg);
    box(0.25, 0.35, 1.0, sofaM, 1.08, 0.65, 0, sg);
    for (const px of [-0.55, 0.55]) box(1.0, 0.18, 0.8, 0x9a9a9e, px, 0.62, 0.05, sg);
    sg.position.set(-9.5, 0, 4.5);
    sg.rotation.y = -Math.PI / 2;
    IN.add(sg);
    wall(-10.3, -8.7, 3.2, 5.8);
    // armchairs
    for (const [ax, az, ry] of [[-8, 2.9, 2.6], [-8, 6.1, -2.6 + Math.PI]]) {
      const ag = new THREE.Group();
      box(0.85, 0.45, 0.8, 0xe8e0d0, 0, 0.32, 0, ag);
      box(0.85, 0.55, 0.2, 0xe8e0d0, 0, 0.7, -0.32, ag);
      box(0.15, 0.3, 0.8, 0xdcd4c4, -0.37, 0.6, 0, ag);
      box(0.15, 0.3, 0.8, 0xdcd4c4, 0.37, 0.6, 0, ag);
      ag.position.set(ax, 0, az);
      ag.rotation.y = ry;
      IN.add(ag);
    }
    // geometric black metal + glass coffee table — the photo's exact piece
    {
      const cg = new THREE.Group();
      const frame = mat(0x1a1a1a);
      for (const [cx2, cz2] of [[-0.55, -0.3], [0.55, -0.3], [-0.55, 0.3], [0.55, 0.3]]) {
        cyl(0.02, 0.02, 0.42, 0x1a1a1a, cx2, 0.21, cz2, cg, 6);
      }
      const gt = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.03, 0.75), new THREE.MeshStandardMaterial({ color: 0xb8c8d0, transparent: true, opacity: 0.3, roughness: 0.05 }));
      gt.position.y = 0.44;
      cg.add(gt);
      // the geometric wireframe base — diagonal bars
      for (const dz of [-0.3, 0.3]) {
        const bar1 = box(1.3, 0.02, 0.02, 0x1a1a1a, 0, 0.22, dz, cg);
        bar1.rotation.z = 0.5;
        const bar2 = box(1.3, 0.02, 0.02, 0x1a1a1a, 0, 0.22, dz, cg);
        bar2.rotation.z = -0.5;
      }
      // coffee table books + a small candle
      box(0.28, 0.05, 0.2, 0x8a2a2a, -0.2, 0.48, 0, cg);
      box(0.24, 0.04, 0.18, 0x2a4a6a, -0.18, 0.52, 0.02, cg);
      cg.position.set(-10.4, 0, 4.5);
      cg.rotation.y = Math.PI / 2;
      IN.add(cg);
      wall(-10.9, -9.9, 3.8, 5.2);
    }
    // THE HORSE ARTWORK — big black+white horse photo over the sofa, lit frame
    {
      const artT = ctex(256, 180, (x) => {
        x.fillStyle = '#111'; x.fillRect(0, 0, 256, 180);
        // abstract horse head profile — white strokes on black
        x.strokeStyle = '#e8e8e8'; x.lineWidth = 5; x.lineCap = 'round';
        x.beginPath(); x.moveTo(70, 150); x.quadraticCurveTo(60, 90, 95, 55); x.quadraticCurveTo(130, 25, 165, 40); x.stroke();
        x.beginPath(); x.moveTo(165, 40); x.quadraticCurveTo(195, 55, 185, 85); x.stroke();
        x.beginPath(); x.moveTo(95, 55); x.quadraticCurveTo(120, 80, 118, 120); x.stroke();
        x.lineWidth = 3;
        x.beginPath(); x.moveTo(70, 150); x.quadraticCurveTo(100, 135, 118, 120); x.stroke();
        x.fillStyle = '#e8e8e8';
        x.beginPath(); x.ellipse(150, 55, 4, 5, 0, 0, 7); x.fill(); // eye
        // mane strokes
        for (let mi = 0; mi < 5; mi++) {
          x.beginPath(); x.moveTo(95 + mi * 8, 55 - mi * 4); x.quadraticCurveTo(70 + mi * 4, 90 + mi * 10, 85 + mi * 6, 130); x.stroke();
        }
      });
      const frame = box(0.08, 1.5, 2.1, 0x2a2a2a, 0, 0, 0, new THREE.Group());
      const art = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.3), new THREE.MeshBasicMaterial({ map: artT }));
      const ag = new THREE.Group();
      ag.add(art);
      art.rotation.y = Math.PI / 2;
      art.position.x = 0.05;
      box(0.06, 1.5, 2.1, 0x2a2a2a, 0, 0, 0, ag);
      ag.position.set(-12.78, 2.1, 6.6);
      IN.add(ag);
    }
    // floor lamp + side table with a plant
    cyl(0.02, 0.02, 1.6, 0x8a8a8e, -4, 0.8, 7.3, IN, 6);
    cyl(0.28, 0.2, 0.35, 0xf0ece0, -4, 1.7, 7.3, IN, 10);
    const lampL = new THREE.PointLight(0xffe8c0, 4, 4.5);
    lampL.position.set(-4, 1.8, 7.3);
    IN.add(lampL);
    wall(-4.2, -3.8, 7.1, 7.5);
    // windows on the front wall — interior faces, warm light spilling
    for (const wx of [-10.5, -6.5]) {
      box(1.1, 1.5, 0.08, 0xf4f4f0, wx, 1.9, 7.85, IN);
      box(0.9, 1.3, 0.08, 0x3a5a7a, wx, 1.9, 7.83, IN).material = new THREE.MeshStandardMaterial({ color: 0x3a5a7a, emissive: 0x1a2a44, emissiveIntensity: 1.0, roughness: 0.1 });
      box(0.04, 1.3, 0.09, 0xf4f4f0, wx, 1.9, 7.84, IN);
      box(0.3, 2.6, 0.14, 0x2a4a34, wx - 0.72, 1.55, 7.78, IN);
      box(0.3, 2.6, 0.14, 0x2a4a34, wx + 0.72, 1.55, 7.78, IN);
      box(1.9, 0.09, 0.12, 0x2a4a34, wx, 2.9, 7.78, IN);
    }
    // rug — big cream/pale patterned area rug
    const rugT = ctex(128, 128, (x) => {
      x.fillStyle = '#d8d2c4'; x.fillRect(0, 0, 128, 128);
      x.strokeStyle = '#b8b0a0'; x.lineWidth = 2;
      for (let ri = 0; ri < 4; ri++) {
        x.strokeRect(8 + ri * 6, 8 + ri * 6, 128 - 16 - ri * 12, 128 - 16 - ri * 12);
      }
    });
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 4.2), new THREE.MeshStandardMaterial({ map: rugT, roughness: 0.95 }));
    rug.rotation.x = -Math.PI / 2;
    rug.rotation.z = Math.PI / 2;
    rug.position.set(-9.8, 0.02, 4.5);
    IN.add(rug);
  }


  // ============================================================
  // DINING ROOM — dark wood table, cream upholstered chairs, gold
  // chandelier, white built-in cabinetry. Set for the party.
  // ============================================================
  {
    // white wainscoting around the room
    box(8.8, 0.95, 0.05, 0xf6f4ee, 9.5, 0.48, 7.82, IN);
    box(8.8, 0.95, 0.05, 0xf6f4ee, 9.5, 0.48, 2.18, IN);
    // table — long dark walnut
    const walnutM = new THREE.MeshStandardMaterial({ color: 0x4a2e1a, roughness: 0.4 });
    box(3.4, 0.08, 1.5, walnutM, 9.5, 0.76, 5, IN);
    for (const [lx, lz] of [[-1.5, -0.6], [1.5, -0.6], [-1.5, 0.6], [1.5, 0.6]]) {
      box(0.09, 0.74, 0.09, walnutM, 9.5 + lx, 0.37, 5 + lz, IN);
    }
    wall(7.6, 11.4, 4.1, 5.9);
    // 8 cream upholstered chairs
    for (let ci = 0; ci < 8; ci++) {
      const side = ci < 4 ? -1 : 1;
      const idx = ci % 4;
      const cx2 = 8.3 + idx * 0.85;
      const cz2 = 5 + side * 1.1;
      const chg = new THREE.Group();
      box(0.55, 0.09, 0.5, 0xe8e0d0, 0, 0.48, 0, chg);
      box(0.55, 0.75, 0.09, 0xe8e0d0, 0, 0.85, -0.22 * side, chg);
      for (const [lx2, lz2] of [[-0.22, -0.18], [0.22, -0.18], [-0.22, 0.18], [0.22, 0.18]]) {
        cyl(0.02, 0.025, 0.46, 0x4a2e1a, lx2, 0.23, lz2, chg, 6);
      }
      chg.position.set(cx2, 0, cz2);
      chg.rotation.y = side > 0 ? Math.PI : 0;
      IN.add(chg);
    }
    // table set for the party — plates, candles, greenery runner
    for (let pi = 0; pi < 8; pi++) {
      const side = pi < 4 ? -1 : 1;
      const idx = pi % 4;
      cyl(0.13, 0.13, 0.015, 0xf6f4ee, 8.3 + idx * 0.85, 0.81, 5 + side * 0.45, IN, 12);
      cyl(0.09, 0.09, 0.012, 0xd8d2c4, 8.3 + idx * 0.85, 0.82, 5 + side * 0.45, IN, 12);
    }
    // candle trio centerpiece + pine runner
    for (let ri = 0; ri < 9; ri++) ball(0.06, 0x1e4a26, 8.6 + ri * 0.22, 0.83, 5 + Math.sin(ri) * 0.1, IN);
    for (const cx3 of [-0.3, 0, 0.3]) {
      cyl(0.025, 0.025, 0.25 + Math.abs(cx3) * -0.3 + 0.15, 0xc02828, 9.5 + cx3, 0.95, 5, IN, 6);
      ball(0.018, 0xffd890, 9.5 + cx3, 1.12 + (0.15 - Math.abs(cx3) * 0.3), 5, IN);
    }
    // gold chandelier — branching brass arms with candle bulbs
    {
      const cg = new THREE.Group();
      const brass = new THREE.MeshStandardMaterial({ color: 0xc8a038, roughness: 0.3, metalness: 0.5 });
      cyl(0.03, 0.03, 1.0, brass, 0, 0.5, 0, cg, 8);
      ball(0.09, 0xc8a038, 0, 0, 0, cg);
      for (let ai = 0; ai < 6; ai++) {
        const a = ai * Math.PI / 3;
        const arm = cyl(0.015, 0.015, 0.55, brass, Math.cos(a) * 0.28, -0.02, Math.sin(a) * 0.28, cg, 6);
        arm.rotation.z = Math.PI / 2 - 0.35;
        arm.rotation.y = -a;
        cyl(0.02, 0.02, 0.14, 0xf4f0e0, Math.cos(a) * 0.52, 0.12, Math.sin(a) * 0.52, cg, 6);
        const fb = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffd890 }));
        fb.position.set(Math.cos(a) * 0.52, 0.22, Math.sin(a) * 0.52);
        cg.add(fb);
      }
      cyl(0.012, 0.012, 1.6, 0x8a6a28, 0, 1.8, 0, cg, 6);
      cg.position.set(9.5, 2.6, 5);
      IN.add(cg);
      const dl = new THREE.PointLight(0xffe0b0, 9, 8);
      dl.position.set(9.5, 2.4, 5);
      IN.add(dl);
    }
    // white built-in cabinetry on the east wall — glass-front uppers with dishes
    {
      box(0.55, 2.6, 3.2, 0xf4f2ec, 13.7, 1.3, 5, IN);
      // glass doors showing dishes inside
      const glassM2 = new THREE.MeshStandardMaterial({ color: 0x9ab8c8, transparent: true, opacity: 0.28, roughness: 0.1 });
      for (const gz of [4.2, 5.8]) {
        const gd = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.9, 1.2), glassM2);
        gd.position.set(13.42, 1.9, gz);
        IN.add(gd);
      }
      // dishes glowing faintly inside
      for (let di = 0; di < 6; di++) {
        cyl(0.09, 0.09, 0.015, 0xe8e4da, 13.55, 1.62 + (di % 3) * 0.3, 4.35 + Math.floor(di / 3) * 1.5, IN, 10);
      }
      // counter strip + lower cabinets with brass knobs
      box(0.58, 0.06, 2.6, 0xe0dcd2, 13.7, 1.06, 5.35, IN);
      for (const kz of [4.3, 5.7]) ball(0.02, 0xc8a038, 13.4, 0.7, kz, IN);
      wall(13.3, 14.1, 4.0, 6.7);
    }
    // windows front
    for (const wx of [8, 11.5]) {
      box(1.1, 1.5, 0.08, 0xf4f4f0, wx, 1.9, 7.85, IN);
      box(0.9, 1.3, 0.08, 0x3a5a7a, wx, 1.9, 7.83, IN).material = new THREE.MeshStandardMaterial({ color: 0x3a5a7a, emissive: 0x1a2a44, emissiveIntensity: 1.0, roughness: 0.1 });
      box(0.04, 1.3, 0.09, 0xf4f4f0, wx, 1.9, 7.84, IN);
      box(0.9, 0.04, 0.09, 0xf4f4f0, wx, 1.9, 7.84, IN);
      // floor-length drapes framing the window — deep green, classic christmas
      box(0.3, 2.6, 0.14, 0x2a4a34, wx - 0.72, 1.55, 7.78, IN);
      box(0.3, 2.6, 0.14, 0x2a4a34, wx + 0.72, 1.55, 7.78, IN);
      box(1.9, 0.09, 0.12, 0x2a4a34, wx, 2.9, 7.78, IN);
    }
    // console table with the wine — party staging (QUEST ITEM here)
    box(1.4, 0.06, 0.45, walnutM, 6, 0.85, 7.6, IN);
    for (const [lx3, lz3] of [[-0.6, -0.15], [0.6, -0.15], [-0.6, 0.15], [0.6, 0.15]]) {
      cyl(0.025, 0.03, 0.84, 0x4a2e1a, 6 + lx3, 0.42, 7.6 + lz3, IN, 6);
    }
    wall(5.2, 6.8, 7.35, 7.85);
    // extended built-in run along the dining divider face — the listing's full cabinetry wall
    {
      const biM2 = mat(0xf4f2ec);
      for (const cx of [5.9, 6.9, 7.9]) {
        // lower cabinets + counter strip
        box(0.95, 0.9, 0.5, biM2, cx, 0.45, 2.42, IN);
        box(1.0, 0.05, 0.55, 0xe8e2d4, cx, 0.93, 2.42, IN);
        // glass-front uppers with lit interior + dishes
        box(0.95, 1.3, 0.42, biM2, cx, 2.05, 2.38, IN);
        const gl2 = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.0, 0.03), new THREE.MeshStandardMaterial({ color: 0xc8d8e0, transparent: true, opacity: 0.3, roughness: 0.1 }));
        gl2.position.set(cx, 2.05, 2.6);
        IN.add(gl2);
        ball(0.07, 0xd8d4c8, cx - 0.15, 1.95, 2.45, IN);
        cyl(0.05, 0.05, 0.16, 0x8a4a3a, cx + 0.15, 2.2, 2.45, IN, 8);
        // shaker lines + brass knobs
        box(0.02, 0.8, 0.02, 0xdcd8ce, cx - 0.3, 0.45, 2.68, IN);
        box(0.02, 0.8, 0.02, 0xdcd8ce, cx + 0.3, 0.45, 2.68, IN);
        ball(0.022, 0xc8a038, cx, 0.55, 2.69, IN);
        // crown detail on top
        box(1.0, 0.08, 0.5, 0xe8e2d4, cx, 2.75, 2.4, IN);
      }
      // warm under-cabinet glow washing the counter
      const ucl = new THREE.PointLight(0xffe8c0, 2.5, 3.5);
      ucl.position.set(6.9, 1.6, 3.0);
      IN.add(ucl);
      // a few party pieces on the counter — candle + small wreath + bottle
      cyl(0.04, 0.05, 0.18, 0xe8e0d0, 6.3, 1.05, 2.42, IN, 8);
      ball(0.03, 0xffc060, 6.3, 1.18, 2.42, IN);
      cyl(0.05, 0.06, 0.3, 0x2a4a2a, 7.5, 1.1, 2.42, IN, 8);
      // collision so you can't clip through the cabinets
      wall(5.35, 8.45, 2.1, 2.75);
    }

    // floor-to-ceiling built-in cabinetry wall — the listing's signature
    // custom cabinetry, on the dining side of the foyer divider, south of the arch
    {
      const biM = mat(0xf4f2ec);
      box(0.45, 3.2, 2.2, biM, 5.35, 1.6, 6.9, IN);
      // shaker panel lines
      for (let pi2 = 0; pi2 < 4; pi2++) {
        box(0.02, 0.02, 2.1, 0xdcd8ce, 5.59, 0.75 + pi2 * 0.72, 6.9, IN);
      }
      for (const pz of [6.35, 7.45]) {
        box(0.02, 3.0, 0.02, 0xdcd8ce, 5.59, 1.6, pz, IN);
      }
      // brass knobs
      for (const [ky, kz2] of [[1.5, 6.5], [1.5, 7.3], [2.5, 6.5], [2.5, 7.3]]) ball(0.025, 0xc8a038, 5.6, ky, kz2, IN);
      wall(5.1, 5.65, 5.75, 8.0);
      // open display niche with glass shelves + a few pieces
      box(0.4, 0.9, 0.9, 0x2a2620, 5.42, 1.95, 6.9, IN);
      for (const gy2 of [1.7, 2.2]) box(0.35, 0.02, 0.8, 0x8a9498, 5.45, gy2, 6.9, IN);
      ball(0.09, 0xd8d4c8, 5.45, 1.85, 6.7, IN);
      cyl(0.05, 0.08, 0.22, 0x3a5a8a, 5.45, 2.35, 7.1, IN, 8);
      const nl2 = new THREE.PointLight(0xfff0d8, 2, 2.5);
      nl2.position.set(5.7, 2.1, 6.9);
      IN.add(nl2);
    }
    // big mirror over the console — silvered with a brass frame like the photo
    box(1.2, 0.9, 0.04, 0xb8c0c8, 6, 1.75, 7.93, IN).material = new THREE.MeshStandardMaterial({ color: 0xc8d4dc, roughness: 0.08, metalness: 0.85 });
    box(1.3, 0.05, 0.05, 0xc8a038, 6, 2.22, 7.94, IN);
    box(1.3, 0.05, 0.05, 0xc8a038, 6, 1.28, 7.94, IN);
    box(0.05, 0.95, 0.05, 0xc8a038, 5.38, 1.75, 7.94, IN);
    box(0.05, 0.95, 0.05, 0xc8a038, 6.62, 1.75, 7.94, IN);
    // framed black-and-white prints on the east wall — like the listing photos
    for (const [az, ah] of [[4.6, 1.9], [6.2, 1.85]]) {
      const pr = box(0.04, 0.75, 0.6, 0x1a1a1a, 13.93, ah, az, IN);
      box(0.02, 0.6, 0.45, 0xe8e8e4, 13.9, ah, az, IN);
      box(0.02, 0.35, 0.28, 0x3a3a3a, 13.88, ah, az, IN);
    }
    // gray-blue rug under the dining table
    {
      const rug = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.015, 2.4), new THREE.MeshStandardMaterial({ color: 0x9aa4ac, roughness: 0.95 }));
      rug.position.set(9.5, 0.012, 5);
      IN.add(rug);
    }
  }

  // ============================================================
  // living room — dress the big divider wall: wainscot, chair rail, framed art
  {
    box(5.8, 0.85, 0.05, 0xe8e2d4, -10.5, 0.42, 2.18, IN);
    box(5.8, 0.06, 0.06, 0xf2f2ee, -10.5, 0.9, 2.2, IN);
    // wide framed landscape print — the listing's living room art energy
    box(1.6, 1.0, 0.05, 0x6a5a3a, -11.2, 1.9, 2.18, IN);
    box(1.4, 0.8, 0.04, 0x9ab0c0, -11.2, 1.9, 2.21, IN);
    box(1.1, 0.35, 0.04, 0x5a7a5a, -11.2, 1.72, 2.22, IN);
    // a second smaller piece
    box(0.8, 1.0, 0.05, 0x4a3a2a, -9.6, 1.9, 2.18, IN);
    box(0.62, 0.82, 0.04, 0xc8b898, -9.6, 1.9, 2.21, IN);
    // console table under the art — books + a little brass lamp + greenery
    box(1.8, 0.08, 0.4, 0x5a3a22, -10.4, 0.78, 2.5, IN);
    for (const lx of [-11.2, -9.6]) box(0.08, 0.72, 0.34, 0x4a2e1a, lx, 0.38, 2.5, IN);
    box(0.3, 0.06, 0.22, 0x8a2a2a, -10.9, 0.85, 2.5, IN);
    box(0.26, 0.05, 0.2, 0x2a4a6a, -10.9, 0.9, 2.5, IN);
    cyl(0.03, 0.05, 0.3, 0xc8a038, -9.9, 0.98, 2.5, IN, 8);
    ball(0.09, 0xffe8c0, -9.9, 1.2, 2.5, IN);
    const ll = new THREE.PointLight(0xffe0b0, 2, 3);
    ll.position.set(-9.9, 1.3, 2.75);
    IN.add(ll);
    wall(-11.4, -9.4, 2.2, 2.7);
  }

  // KITCHEN — white shaker cabinets, big center island, brick paver
  // floor, breakfast nook in the bay window. French doors to terrace.
  // ============================================================
  {
    const cabM = mat(0xf2f0ea);
    // cabinets along the west wall (x -4) — fridge, range, sink runs
    // fridge — big stainless french-door
    box(0.9, 2.0, 0.85, new THREE.MeshStandardMaterial({ color: 0xb8bcc0, roughness: 0.3, metalness: 0.6 }), -3.4, 1.0, -1.4, IN);
    box(0.02, 1.9, 0.4, 0x8a8e92, -2.93, 1.0, -1.25, IN);
    wall(-3.9, -2.9, -1.9, -0.9);
    // subway tile backsplash along the cabinet wall — the listing kitchen signature
    {
      const subC = document.createElement('canvas');
      subC.width = 256; subC.height = 128;
      const sx3 = subC.getContext('2d');
      sx3.fillStyle = '#e8ecee'; sx3.fillRect(0, 0, 256, 128);
      sx3.strokeStyle = '#c0c8cc'; sx3.lineWidth = 2;
      for (let row = 0; row < 4; row++) {
        sx3.beginPath(); sx3.moveTo(0, row * 32); sx3.lineTo(256, row * 32); sx3.stroke();
        const off = row % 2 ? 32 : 0;
        for (let col = 0; col < 5; col++) {
          sx3.beginPath(); sx3.moveTo(off + col * 64, row * 32); sx3.lineTo(off + col * 64, row * 32 + 32); sx3.stroke();
        }
      }
      const subT = new THREE.CanvasTexture(subC);
      subT.wrapS = subT.wrapT = THREE.RepeatWrapping;
      subT.repeat.set(4, 1);
      const bspl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.9, 7.5), new THREE.MeshStandardMaterial({ map: subT, roughness: 0.25 }));
      bspl.position.set(-3.93, 1.5, -5.5);
      IN.add(bspl);
    }
    // coffered ceiling — the white beam grid, straight from the listing photos
    for (const bx of [-3, -1, 1, 3]) {
      box(0.18, 0.14, 12.0, 0xf2f2ee, bx, 3.38, -4, IN);
    }
    for (const bz of [-8.5, -6, -3.5, -1, 1.3]) {
      box(7.9, 0.14, 0.18, 0xf2f2ee, 0, 3.38, bz, IN);
    }
    // stainless range hood over the cooktop
    box(0.7, 0.5, 0.9, new THREE.MeshStandardMaterial({ color: 0xb8bcc0, roughness: 0.3, metalness: 0.6 }), -3.5, 2.2, -5.6, IN);
    box(0.5, 0.7, 0.5, new THREE.MeshStandardMaterial({ color: 0xa8acb0, roughness: 0.3, metalness: 0.6 }), -3.5, 2.8, -5.6, IN);
    // countertop life — knife block, cutting board, fruit bowl, paper towels
    box(0.15, 0.25, 0.1, 0x6a4a2e, -3.6, 1.15, -3.4, IN);
    box(0.3, 0.02, 0.2, 0xc8a878, -3.6, 1.06, -6.8, IN);
    cyl(0.12, 0.1, 0.08, 0xe8e4da, -3.6, 1.08, -7.6, IN, 10);
    for (let fr = 0; fr < 3; fr++) ball(0.035, [0xd08020, 0xc02828, 0x88a020][fr], -3.6 + (fr - 1) * 0.06, 1.14, -7.6, IN);
    cyl(0.05, 0.05, 0.22, 0xf6f4f0, -3.6, 1.14, -2.6, IN, 8);

        // cabinet runs flank the french doors — range embedded on the left run
    for (const [rx2, rw] of [[-3.45, 0.9], [1.9, 1.6]]) {
      box(rw, 0.9, 0.65, cabM, rx2, 0.45, -9.5, IN);
      box(rw, 0.05, 0.68, 0xe0dcd2, rx2, 0.93, -9.5, IN);
    }
    // range — stainless with black top, left of the doors
    box(0.85, 0.9, 0.68, new THREE.MeshStandardMaterial({ color: 0x9a9ea2, roughness: 0.35, metalness: 0.5 }), -2.2, 0.45, -9.5, IN);
    box(0.8, 0.04, 0.6, 0x1a1a1a, -2.2, 0.93, -9.5, IN);
    for (const [bx2, bz2] of [[-2.4, -9.65], [-2.0, -9.65], [-2.4, -9.35], [-2.0, -9.35]]) {
      cyl(0.09, 0.09, 0.015, 0x333338, bx2, 0.96, bz2, IN, 10);
    }
    // hood
    box(0.9, 0.5, 0.5, 0xb8bcc0, -2.2, 1.9, -9.6, IN);
    wall(-3.95, -1.35, -9.9, -9.1);
    wall(1.05, 2.75, -9.9, -9.1);
    // upper cabinets
    for (const [ux, uw] of [[-3.45, 0.9], [1.9, 1.6]]) {
      box(uw, 0.8, 0.4, cabM, ux, 2.6, -9.7, IN);
    }
    // THE ISLAND — big white island, gray stools, the heart of the party
    box(2.2, 0.92, 1.3, cabM, -0.7, 0.46, -5, IN);
    box(2.5, 0.07, 1.6, new THREE.MeshStandardMaterial({ color: 0xe8e4dc, roughness: 0.25 }), -0.7, 0.95, -5, IN); // quartz top
    // panel detail on the island face
    for (const px2 of [-1.3, -0.5, 0.3]) box(0.55, 0.6, 0.03, 0xe6e2da, px2, 0.48, -4.32, IN);
    wall(-1.85, 0.45, -5.85, -4.15);
    // three gray upholstered stools
    for (const sx2 of [-1.4, -0.5, 0.4]) {
      // upholstered seat + back + wood legs — like the photo
      box(0.4, 0.09, 0.4, 0x8a8a8e, sx2, 0.62, -6.3, IN);
      box(0.4, 0.55, 0.08, 0x8a8a8e, sx2, 0.95, -6.52, IN);
      for (const [lx, lz] of [[-0.16, -0.16], [0.16, -0.16], [-0.16, 0.16], [0.16, 0.16]]) {
        cyl(0.025, 0.02, 0.58, 0xb8a888, sx2 + lx, 0.3, -6.3 + lz, IN, 6);
      }
    }
    // pendant lights over the island — brass+glass cones
    for (const px3 of [-0.7, 0.7]) {
      cyl(0.015, 0.015, 1.1, 0x8a6a28, px3, 2.9, -5, IN, 6);
      const pend = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.28, 10, 1, true), new THREE.MeshStandardMaterial({ color: 0xc8a038, roughness: 0.3, metalness: 0.5, side: THREE.DoubleSide }));
      pend.position.set(px3, 2.3, -5);
      IN.add(pend);
      const pl = new THREE.PointLight(0xffe8c0, 5, 5);
      pl.position.set(px3, 2.1, -5);
      IN.add(pl);
    }
    // sink wall along east side (x +4 is the sunroom divider) — sink under window on back wall instead
    // window over the range wall? — the sink: put on island's back counter run
    box(0.5, 0.04, 0.4, 0x8a8e92, 1.8, 0.94, -9.5, IN);
    cyl(0.02, 0.02, 0.3, 0xb8bcc0, 1.8, 1.1, -9.7, IN, 6);
    // countertop clutter — coffee maker, knife block, cutting board, tray of party cups
    box(0.25, 0.35, 0.25, 0x2a2a2e, -3.55, 1.13, -9.5, IN);
    box(0.15, 0.25, 0.1, 0x8a5a34, -3.15, 1.08, -9.5, IN);
    box(0.35, 0.02, 0.25, 0xc8a068, -2.85, 0.95, -9.5, IN);
    // catering trays on the island — it's a party: latkes, cookies, a carved ham
    box(0.6, 0.03, 0.4, 0xb8bcc0, -1.3, 0.99, -5, IN);
    for (let li = 0; li < 5; li++) ball(0.05, 0xc89858, -1.45 + li * 0.08, 1.02, -5 + (li % 2) * 0.1, IN);
    box(0.5, 0.03, 0.35, 0xb8bcc0, -0.1, 0.99, -5.2, IN);
    for (let ci2 = 0; ci2 < 6; ci2++) ball(0.04, ci2 % 2 ? 0x8a5a34 : 0xc02828, -0.25 + ci2 * 0.06, 1.02, -5.2 + (ci2 % 2) * 0.08, IN);
    // red party cups scattered
    for (const [cx4, cz4] of [[0.3, -4.7], [-0.9, -4.5], [0.2, -5.5]]) {
      cyl(0.04, 0.03, 0.11, 0xc02828, cx4, 1.04, cz4, IN, 8);
    }
    // breakfast nook — bay window on the east wall with round glass table
    {
      // bay bulge on the sunroom divider — visual on kitchen side: round table + 4 cream chairs
      const gt2 = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.03, 16), new THREE.MeshStandardMaterial({ color: 0xb8c8d0, transparent: true, opacity: 0.3, roughness: 0.05 }));
      gt2.position.set(3.0, 0.75, -0.9);
      IN.add(gt2);
      cyl(0.05, 0.07, 0.73, 0x1a1a1a, 3.0, 0.37, -0.9, IN, 8);
      wall(2.3, 3.7, -1.6, -0.2);
      for (const [cx5, cz5, ry5] of [[3.0, 0.1, Math.PI], [3.0, -1.9, 0], [2.1, -0.9, Math.PI / 2], [3.8, -0.9, -Math.PI / 2]]) {
        const chg2 = new THREE.Group();
        box(0.5, 0.07, 0.45, 0xe8e0d0, 0, 0.46, 0, chg2);
        box(0.5, 0.6, 0.07, 0xe8e0d0, 0, 0.75, -0.2, chg2);
        chg2.position.set(cx5, 0, cz5);
        chg2.rotation.y = ry5;
        IN.add(chg2);
      }
      // little chandelier over the nook
      cyl(0.012, 0.012, 0.9, 0x8a6a28, 3.0, 2.95, -0.9, IN, 6);
      ball(0.12, 0xffe0b0, 3.0, 2.45, -0.9, IN);
      const nl = new THREE.PointLight(0xffe8c0, 4, 4);
      nl.position.set(3.0, 2.3, -0.9);
      IN.add(nl);
    }
    // nook bay windows on the rear wall — the breakfast table reads against
    // moonlit glass looking out at the terrace + pool, like the real house
    for (const wx2 of [2.1, 3.3]) {
      box(1.1, 1.5, 0.08, 0xf4f4f0, wx2, 1.75, -9.78, IN);
      box(0.9, 1.3, 0.08, 0x3a5a7a, wx2, 1.75, -9.8, IN).material = new THREE.MeshStandardMaterial({ color: 0x3a5a7a, emissive: 0x1a2a44, emissiveIntensity: 1.0, roughness: 0.1 });
      box(0.04, 1.3, 0.09, 0xf4f4f0, wx2, 1.75, -9.79, IN);
      box(0.9, 0.04, 0.09, 0xf4f4f0, wx2, 1.75, -9.79, IN);
    }
    // window seat under the bay — cream cushion, pillows
    box(2.4, 0.42, 0.5, 0xf2f0ea, 2.7, 0.21, -9.7, IN);
    box(2.3, 0.08, 0.44, 0xdde4e8, 2.7, 0.46, -9.7, IN);
    box(0.3, 0.26, 0.1, 0xc02828, 2.0, 0.62, -9.78, IN);
    box(0.3, 0.26, 0.1, 0x2a4a34, 3.4, 0.62, -9.78, IN);
    wall(1.5, 3.9, -9.95, -9.45);

    // French doors to the terrace — both panels open, framed in white
    for (const fx of [-1.05, 1.05]) {
      box(0.12, 2.3, 0.3, 0xf4f4f0, fx, 1.15, -10, IN);
    }
    box(2.3, 0.14, 0.3, 0xf4f4f0, 0, 2.36, -10, IN);
    {
      const fdM = new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.5 });
      for (const [hx2, dir2] of [[-1.0, -1], [1.0, 1]]) {
        const fd = new THREE.Group();
        const fp = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.25, 0.06), fdM);
        fp.position.set(dir2 * -0.47, 1.12, 0);
        fd.add(fp);
        // glass panes
        const gp = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.8, 0.07), new THREE.MeshStandardMaterial({ color: 0x3a5a7a, emissive: 0x1a2a44, emissiveIntensity: 1.0, roughness: 0.08 }));
        gp.position.set(dir2 * -0.47, 1.25, 0.005);
        fd.add(gp);
        fd.position.set(hx2, 0, -9.9);
        fd.rotation.y = dir2 * 2.6;
        IN.add(fd);
      }
    }
  }


  // ============================================================
  // FAMILY ROOM — the two-story wood-paneled great room. Brick
  // fireplace wall with built-ins, floor-to-ceiling windows facing
  // the pool, gray sectional, chandelier ring. THE PARTY TREE.
  // ============================================================
  {
    // brick fireplace on the west wall — full height, red-brown brick
    const fpBrickM = new THREE.MeshStandardMaterial({ map: brickWall('#6e3a2c', 3, 5), roughness: 0.9 });
    const fpw = new THREE.Mesh(new THREE.BoxGeometry(0.7, 6.8, 2.4), fpBrickM);
    fpw.position.set(-12.6, 3.4, -4);
    IN.add(fpw);
    // black firebox + fire
    box(0.3, 1.0, 1.2, 0x14100c, -12.2, 0.5, -4, IN);
    const ff = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.55, 7), new THREE.MeshBasicMaterial({ color: 0xff9840 }));
    ff.position.set(-12.15, 0.4, -4);
    IN.add(ff);
    const ff2 = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.35, 6), new THREE.MeshBasicMaterial({ color: 0xffc060 }));
    ff2.position.set(-12.1, 0.32, -3.8);
    IN.add(ff2);
    const fireL2 = new THREE.PointLight(0xff8030, 7, 7);
    fireL2.position.set(-11.8, 0.8, -4);
    IN.add(fireL2);
    // wood mantel beam + stockings!
    box(0.4, 0.14, 2.6, 0x4a2e1a, -12.2, 1.3, -4, IN);
    for (const sz of [-4.7, -4.2, -3.7, -3.2]) {
      const st = box(0.06, 0.35, 0.16, sz === -4.2 ? 0xc02828 : 0x2a6a3a, -12.15, 1.05, sz, IN);
      box(0.07, 0.09, 0.17, 0xf4f0e0, -12.15, 1.2, sz, IN);
    }
    // big flatscreen over the mantel — the big game is on, volume low under the party noise
    {
      box(0.1, 1.15, 2.0, 0x0a0a0c, -12.14, 2.5, -4, IN);  // bezel
      const tvT = ctex(320, 180, (x) => {
        x.fillStyle = '#1a5c2a'; x.fillRect(0, 0, 320, 180);
        x.strokeStyle = '#e8e8e8'; x.lineWidth = 2;
        for (let yl = 0; yl < 9; yl++) { x.beginPath(); x.moveTo(yl * 40, 10); x.lineTo(yl * 40, 150); x.stroke(); }
        x.fillStyle = '#f4f4f4'; x.fillRect(0, 8, 320, 2); x.fillRect(0, 150, 320, 2);
        // players — little dots mid-play
        for (let pd = 0; pd < 12; pd++) {
          x.fillStyle = pd < 6 ? '#c02828' : '#2848a0';
          x.beginPath(); x.arc(60 + pd * 18 + (pd % 3) * 8, 45 + (pd * 23) % 90, 5, 0, 7); x.fill();
        }
        // score bug
        x.fillStyle = 'rgba(10,10,14,0.92)'; x.fillRect(8, 154, 190, 24);
        x.fillStyle = '#ffd663'; x.font = 'bold 15px Arial'; x.textAlign = 'left';
        x.fillText('CHU 17  WOO 14   Q4 2:04', 16, 171);
        x.fillStyle = '#e04040'; x.beginPath(); x.arc(282, 24, 7, 0, 7); x.fill();
        x.fillStyle = '#fff'; x.font = 'bold 10px Arial'; x.fillText('LIVE', 270, 28);
      });
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.86, 1.05), new THREE.MeshBasicMaterial({ map: tvT }));
      scr.position.set(-12.08, 2.5, -4);
      scr.rotation.y = Math.PI / 2;
      IN.add(scr);
      const tvGlow = new THREE.PointLight(0x8098c0, 2.2, 4.5);
      tvGlow.position.set(-11.6, 2.4, -4);
      IN.add(tvGlow);
    }
    wall(-13, -11.9, -5.3, -2.7);
    // wood built-in shelves flanking the fireplace — books, brass, little trees
    for (const sz2 of [-6.4, -1.6]) {
      box(0.45, 2.8, 1.1, 0x5a3a22, -12.7, 1.4, sz2, IN);
      for (let sh = 0; sh < 4; sh++) {
        box(0.42, 0.04, 1.0, 0x4a2e1a, -12.68, 0.5 + sh * 0.65, sz2, IN);
        for (let bi2 = 0; bi2 < 3; bi2++) {
          box(0.2, 0.28, 0.06, [0x8a2a2a, 0x2a4a6a, 0x4a6a3a, 0xc8a038][(sh + bi2) % 4], -12.62, 0.65 + sh * 0.65, sz2 - 0.3 + bi2 * 0.3, IN);
        }
      }
      wall(-13, -12.4, sz2 - 0.6, sz2 + 0.6);
    }
    // gray sectional facing the fireplace — big L
    const secM = mat(0x8a8a8e);
    const sg2 = new THREE.Group();
    box(3.2, 0.5, 1.1, secM, 0, 0.35, 0, sg2);
    box(3.2, 0.55, 0.28, secM, 0, 0.75, -0.45, sg2);
    box(1.1, 0.5, 2.2, secM, 1.05, 0.35, 1.55, sg2);
    box(0.28, 0.55, 2.2, secM, 1.5, 0.75, 1.55, sg2);
    box(0.3, 0.4, 1.1, secM, -1.5, 0.68, 0, sg2);
    sg2.position.set(-8.5, 0, -4);
    sg2.rotation.y = -Math.PI / 2;
    IN.add(sg2);
    wall(-10.1, -6.9, -6.2, -3.0);
    // throw pillows — red+green
    ball(0.14, 0xc02828, -8.3, 0.7, -5.6, IN).scale.set(1, 0.7, 0.4);
    ball(0.14, 0x2a6a3a, -8.7, 0.7, -5.7, IN).scale.set(1, 0.7, 0.4);
    // coffee table — reclaimed wood trunk
    box(1.3, 0.45, 0.7, 0x5a3a22, -8.5, 0.23, -4, IN);
    box(1.34, 0.04, 0.74, 0x4a2e1a, -8.5, 0.47, -4, IN);
    wall(-9.2, -7.8, -4.4, -3.6);
    // big ring chandelier hanging in the vault — iron ring with candles
    {
      const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.06, 8, 24), mat(0x1c1c1c));
      ring2.rotation.x = Math.PI / 2;
      ring2.position.set(-8.5, 4.6, -4);
      IN.add(ring2);
      for (let ci3 = 0; ci3 < 8; ci3++) {
        const a = ci3 * Math.PI / 4;
        cyl(0.02, 0.02, 0.16, 0xf4f0e0, -8.5 + Math.cos(a) * 1.1, 4.72, -4 + Math.sin(a) * 1.1, IN, 6);
        const fb2 = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffd890 }));
        fb2.position.set(-8.5 + Math.cos(a) * 1.1, 4.85, -4 + Math.sin(a) * 1.1);
        IN.add(fb2);
      }
      for (const ca of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
        const cw = cyl(0.012, 0.012, 2.4, 0x282828, -8.5 + Math.cos(ca) * 1.05, 5.8, -4 + Math.sin(ca) * 1.05, IN, 5);
        cw.rotation.z = Math.cos(ca) * 0.42;
        cw.rotation.x = -Math.sin(ca) * 0.42;
      }
      const rl = new THREE.PointLight(0xffe0b0, 12, 11);
      rl.position.set(-8.5, 4.4, -4);
      IN.add(rl);
    }
    // floor-to-ceiling windows on the north wall — the pool glowing beyond.
    // mullioned grid, two stories tall.
    for (let wi = 0; wi < 4; wi++) {
      const wx2 = -12.1 + wi * 2.1;
      const winT = new THREE.Mesh(new THREE.BoxGeometry(1.9, 5.8, 0.06), new THREE.MeshStandardMaterial({ color: 0x3a5a7a, transparent: true, opacity: 0.85, roughness: 0.05, emissive: 0x1a2a44, emissiveIntensity: 0.9 }));
      winT.position.set(wx2, 3.1, -9.82);
      IN.add(winT);
      // white mullions
      box(0.07, 5.8, 0.1, 0xf4f4f0, wx2 - 0.97, 3.1, -9.82, IN);
      for (const my of [1.4, 3.1, 4.8]) box(1.95, 0.07, 0.1, 0xf4f4f0, wx2, my, -9.82, IN);
    }
    box(0.07, 5.8, 0.1, 0xf4f4f0, -4.4, 3.1, -9.82, IN);
    // THE CHRISTMAS TREE — five meters, the two-story corner, lit + trimmed
    {
      const tg = new THREE.Group();
      cyl(0.09, 0.13, 0.5, 0x3a2a1c, 0, 0.25, 0, tg, 8);
      const tiers = [[2.2, 1.6, 1.0], [1.8, 1.5, 2.1], [1.4, 1.4, 3.1], [1.0, 1.3, 4.0], [0.6, 1.2, 4.8]];
      for (const [r, h, y] of tiers) {
        const cn = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9), mat(0x1e4a26));
        cn.position.y = y;
        tg.add(cn);
      }
      // lights — spiraling warm strands, they GLOW
      const lightM = new THREE.MeshBasicMaterial({ color: 0xffc060 });
      const treeLights = [];
      for (let li2 = 0; li2 < 60; li2++) {
        const ty = 0.9 + li2 * 0.075;
        const tr = Math.max(0.15, 2.3 - ty * 0.42);
        const ta = li2 * 0.9;
        const tl = new THREE.Mesh(new THREE.SphereGeometry(0.035, 5, 4), lightM);
        tl.position.set(Math.cos(ta) * tr, ty, Math.sin(ta) * tr);
        tg.add(tl);
        treeLights.push(tl);
      }
      // ornaments — red, gold, silver balls
      for (let oi = 0; oi < 26; oi++) {
        const oy = 1.0 + Math.random() * 4.0;
        const or2 = Math.max(0.15, 2.3 - oy * 0.42) + 0.04;
        const oa = Math.random() * 6.28;
        const oc = [0xc02828, 0xc8a038, 0xc0c0c8][oi % 3];
        ball(0.055, oc, Math.cos(oa) * or2, oy, Math.sin(oa) * or2, tg);
      }
      // star on top — glowing gold
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), new THREE.MeshBasicMaterial({ color: 0xffe0a0 }));
      star.position.y = 5.6;
      tg.add(star);
      const starL = new THREE.PointLight(0xffe0a0, 5, 6);
      starL.position.y = 5.6;
      tg.add(starL);
      tg.position.set(-11.5, 0, -8.2);
      IN.add(tg);
      wall(-12.6, -10.4, -9.3, -7.1);
      window.__treeRef = tg; // twinkle in update
      // presents spilling around the base
      const giftC = [0xc02828, 0x2a6a3a, 0xc8a038, 0x3a5a8a, 0x8a2a6a];
      for (let gi2 = 0; gi2 < 9; gi2++) {
        const ga = gi2 * 0.75;
        const gr = 2.0 + (gi2 % 3) * 0.4;
        const gx2 = -11.5 + Math.cos(ga) * gr;
        const gz2 = -8.2 + Math.sin(ga) * gr * 0.7;
        const gs = 0.25 + (gi2 % 3) * 0.1;
        box(gs, gs * 0.8, gs, giftC[gi2 % 5], gx2, gs * 0.4, gz2, IN);
        box(gs * 1.02, gs * 0.2, gs * 0.2, 0xf0e0c0, gx2, gs * 0.4, gz2, IN);
      }
    }
    // balcony overlook strip — visual hint of the upstairs
    box(9, 0.18, 1.2, 0x5a3a22, -8.5, 3.6, 1.4, IN);
    for (let bi3 = 0; bi3 < 12; bi3++) {
      box(0.04, 0.8, 0.04, 0x4a2e1a, -12.6 + bi3 * 0.75, 4.1, 1.95, IN);
    }
    box(9, 0.08, 0.08, 0x4a2e1a, -8.5, 4.5, 1.95, IN);
    // big cozy rug
    const rug2 = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 4.5), new THREE.MeshStandardMaterial({ color: 0xd8d0c0, roughness: 0.95 }));
    rug2.rotation.x = -Math.PI / 2;
    rug2.position.set(-8.5, 0.02, -4);
    IN.add(rug2);
  }

  // ============================================================
  // SUNROOM — wood-paneled, wraparound windows, THE PARTY BAR.
  // Hector's bartender crisis ground zero.
  // ============================================================
  {
    // wraparound windows east + back — mullioned, pool/yard beyond
    for (let wi2 = 0; wi2 < 3; wi2++) {
      const wz2 = -8 + wi2 * 2.6;
      box(0.06, 2.2, 2.2, 0x3a5a7a, 13.82, 1.6, wz2, IN).material = new THREE.MeshStandardMaterial({ color: 0x2a5a6a, emissive: 0x1a3a4a, emissiveIntensity: 1.1, roughness: 0.08 });
      box(0.09, 0.07, 2.3, 0x6a4a2a, 13.82, 2.75, wz2, IN);
      box(0.09, 0.07, 2.3, 0x6a4a2a, 13.82, 0.45, wz2, IN);
      box(0.09, 2.3, 0.07, 0x6a4a2a, 13.82, 1.6, wz2 - 1.1, IN);
      box(0.09, 2.3, 0.07, 0x6a4a2a, 13.82, 1.6, wz2, IN);
      box(0.09, 2.3, 0.07, 0x6a4a2a, 13.82, 1.6, wz2 + 1.1, IN);
    }
    // knotty pine ceiling planks + beams
    for (let bi4 = 0; bi4 < 4; bi4++) {
      box(0.25, 0.2, 11.5, 0x4a2e1a, 5.5 + bi4 * 2.6, 3.3, -4, IN);
    }
    // THE BAR — dark wood L counter, brass rail, back bar shelves
    {
      box(3.0, 1.05, 0.75, 0x3a2416, 5.9, 0.53, -8.6, IN);
      box(3.3, 0.06, 0.95, 0x4a2e1a, 5.9, 1.09, -8.6, IN);
      // brass foot rail
      cyl(0.025, 0.025, 2.9, 0xc8a038, 5.9, 0.25, -8.1, IN, 8).rotation.z = Math.PI / 2;
      wall(4.3, 7.5, -9.0, -8.2);
      // back bar — shelves with bottles against the rear wall
      box(3.0, 0.05, 0.4, 0x4a2e1a, 5.9, 1.5, -9.72, IN);
      box(3.0, 0.05, 0.4, 0x4a2e1a, 5.9, 2.0, -9.72, IN);
      for (let bi5 = 0; bi5 < 8; bi5++) {
        const bc = [0x6a8a3a, 0x8a2a2a, 0xc8a038, 0x3a5a8a, 0x5a3a6a][bi5 % 5];
        cyl(0.05, 0.05, 0.3, bc, 4.8 + bi5 * 0.32, 1.68, -9.7, IN, 7);
        cyl(0.02, 0.02, 0.12, bc, 4.8 + bi5 * 0.32, 1.88, -9.7, IN, 6);
      }
      // empty-ish for the quest — a few gaps obvious
      // mirror behind the bar
      box(3.0, 0.7, 0.04, 0x8a9aa8, 5.9, 2.55, -9.78, IN);
      // bar stools — leather
      for (const sx3 of [4.9, 6.1, 7.3]) {
        cyl(0.2, 0.22, 0.1, 0x5a3a22, sx3, 0.68, -7.7, IN, 10);
        cyl(0.03, 0.03, 0.62, 0x2a2a2e, sx3, 0.31, -7.7, IN, 8);
        cyl(0.16, 0.18, 0.03, 0x2a2a2e, sx3, 0.02, -7.7, IN, 8);
      }
      // string lights along the sunroom ceiling edges — party glow
      for (let si = 0; si < 22; si++) {
        ball(0.035, si % 3 === 0 ? 0xff8080 : 0xffc060, 4.5 + si * 0.45, 3.1 + Math.sin(si) * 0.08, -9.5, IN);
      }
      const barL = new THREE.PointLight(0xffc890, 7, 8);
      barL.position.set(5.9, 2.5, -8);
      IN.add(barL);
    }
    // high-top table with a bowl of party mix
    cyl(0.45, 0.45, 0.04, 0x4a2e1a, 11.5, 1.05, -4, IN, 12);
    cyl(0.04, 0.06, 1.03, 0x2a2a2e, 11.5, 0.52, -4, IN, 8);
    wall(11.05, 11.95, -4.45, -3.55);
    cyl(0.12, 0.09, 0.09, 0xc0c0c8, 11.5, 1.12, -4, IN, 10);
    // sunroom door to terrace x 8..9.2 — glass panel door swung open
    box(0.1, 2.3, 0.3, 0x6a4a2a, 8.0, 1.15, -10, IN);
    box(0.1, 2.3, 0.3, 0x6a4a2a, 9.2, 1.15, -10, IN);
    {
      const sd = new THREE.Group();
      const sdp = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.2, 1.05), new THREE.MeshStandardMaterial({ color: 0x6a4a2a }));
      sdp.position.set(0, 1.1, 0.5);
      sd.add(sdp);
      const sdg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.7, 0.8), new THREE.MeshStandardMaterial({ color: 0x3a5a7a, emissive: 0x1a2a44, emissiveIntensity: 1.0, roughness: 0.08 }));
      sdg.position.set(0, 1.25, 0.5);
      sd.add(sdg);
      sd.position.set(9.15, 0, -9.9);
      sd.rotation.y = 2.4;
      IN.add(sd);
    }
  }

  // ============================================================
  // TERRACE + POOL — flagstone, the saltwater freeform pool glowing
  // azure, hot tub steaming, string lights overhead. Winter magic.
  // ============================================================
  {
    const flagT = ctex(128, 128, (x) => {
      x.fillStyle = '#8a8578'; x.fillRect(0, 0, 128, 128);
      for (let fi3 = 0; fi3 < 14; fi3++) {
        x.fillStyle = ['#948e80', '#847e70', '#9a9484'][fi3 % 3];
        x.beginPath();
        const fx = Math.random() * 128, fy = Math.random() * 128;
        x.ellipse(fx, fy, 10 + Math.random() * 14, 8 + Math.random() * 10, Math.random() * 3, 0, 7);
        x.fill();
      }
    }, 4, 4);
    const terr = new THREE.Mesh(new THREE.BoxGeometry(28, 0.14, 10), new THREE.MeshStandardMaterial({ map: flagT, roughness: 0.9 }));
    terr.position.set(0, -0.02, -15);
    terr.receiveShadow = true;
    ex.add(terr);
    // pool — freeform-ish azure glow, sunken. ellipse + bulge
    const poolW = new THREE.MeshStandardMaterial({ color: 0x1a5a7a, roughness: 0.1, emissive: 0x0a4a6a, emissiveIntensity: 0.6 });
    {
      const pg = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 0.3, 24), poolW);
      pg.scale.set(1.5, 1, 0.9);
      pg.position.set(-2, -0.05, -25);
      ex.add(pg);
      // stone coping ring
      const cop = new THREE.Mesh(new THREE.TorusGeometry(4.55, 0.28, 8, 26), mat(0x9a9484));
      cop.rotation.x = Math.PI / 2;
      cop.scale.set(1.5, 0.9, 1);
      cop.position.set(-2, 0.02, -25);
      ex.add(cop);
      // underwater light glow
      const pl2 = new THREE.PointLight(0x40a0d0, 10, 12);
      pl2.position.set(-2, 0.6, -25);
      ex.add(pl2);
      wall(-9.2, 5.2, -29.4, -20.6);
    }
    // hot tub — round, steaming, bubbling glow
    {
      cyl(1.2, 1.3, 0.9, 0x8a8578, 6.5, 0.45, -17.5, ex, 16);
      const hw = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.2, 14), new THREE.MeshStandardMaterial({ color: 0x2a7a9a, emissive: 0x1a5a7a, emissiveIntensity: 0.7, roughness: 0.1 }));
      hw.position.set(6.5, 0.85, -17.5);
      ex.add(hw);
      const hl = new THREE.PointLight(0x60c0e0, 5, 6);
      hl.position.set(6.5, 1.2, -17.5);
      ex.add(hl);
      wall(5.2, 7.8, -18.8, -16.2);
    }
    // string light poles around the terrace — cafe strands overhead
    for (const [px4, pz4] of [[-10, -12], [10, -12], [-10, -19], [10, -19]]) {
      cyl(0.05, 0.07, 3.0, 0x2a2a2e, px4, 1.5, pz4, ex, 7);
      wall(px4 - 0.15, px4 + 0.15, pz4 - 0.15, pz4 + 0.15);
    }
    const strM2 = new THREE.MeshBasicMaterial({ color: 0xffc060 });
    for (let si2 = 0; si2 < 40; si2++) {
      const t2 = si2 / 40;
      // strands across: pole to pole with droop
      for (const [ax2, az2, bx3, bz3] of [[-10, -12, 10, -12], [-10, -19, 10, -19], [-10, -12, -10, -19], [10, -12, 10, -19]]) {
        const lx2 = ax2 + (bx3 - ax2) * t2;
        const lz2 = az2 + (bz3 - az2) * t2;
        const droop2 = Math.sin(t2 * Math.PI) * -0.5;
        const bl2 = new THREE.Mesh(new THREE.SphereGeometry(0.04, 5, 4), strM2);
        bl2.position.set(lx2, 2.9 + droop2, lz2);
        ex.add(bl2);
      }
    }
    const tl2 = new THREE.PointLight(0xffc890, 8, 14);
    tl2.position.set(0, 2.5, -15);
    ex.add(tl2);
    // loungers stacked for winter + a covered grill
    for (const [lx4, lz4] of [[-8, -13], [-6.5, -13]]) {
      box(0.7, 0.3, 1.8, 0x6a6a5a, lx4, 0.15, lz4, ex);
    }
    wall(-8.6, -5.9, -14, -12);
    // grill with cover at the terrace edge
    cyl(0.35, 0.3, 0.8, 0x2a2a2e, 11, 0.4, -13, ex, 12);
    wall(10.5, 11.5, -13.5, -12.5);
    // rear yard — dark lawn, trees silhouettes, fence
    // (ground already covers; add fence line)
    for (let fi4 = 0; fi4 < 18; fi4++) {
      box(0.12, 1.1, 0.12, 0x3a3a34, -20 + fi4 * 2.3, 0.55, -34, ex);
    }
    box(40, 0.08, 0.08, 0x3a3a34, 0, 0.9, -34, ex);
    wall(-21, 21, -34.3, -33.7);
  }


  // ============================================================
  // PEOPLE — the Bensimons host; the whole crew is here.
  // ============================================================
  let hero = makePerson({ ...playerIdentity(faces), photo: faces[localStorage.getItem('cp-character') || 'christian'] || faces.christian });
  hero.group.position.set(5.5, 0, 26);
  hero.group.rotation.y = Math.PI;
  scene.add(hero.group);

  function npc(opts, x, z, ry, parent = IN) {
    const p = makePerson(opts);
    p.group.position.set(x, 0, z);
    p.group.rotation.y = ry;
    parent.add(p.group);
    return p;
  }
  // hosts — mikey at the door, jocelin by the fire
  // guests — the crew, faces included
  const carmenP = npc({ ...playerIdentity(faces), photo: faces.carmen, skin: 0xc89878, hair: 0x2a1e14, hairStyle: 'long', top: 0x6a1a2a, bottom: 0x2a2a30, outfit: 'dress' }, 5.2, -7.5, Math.PI);
  const hectorP = npc({ ...playerIdentity(faces), photo: faces.hector, skin: 0xc08858, hair: 0x1a1210, top: 0x5a1a1a, bottom: 0x2c2c34, outfit: 'shirt' }, 6.2, -9.3, 0);
  const stacyP = npc({ ...playerIdentity(faces), photo: faces.stacy, hairStyle: 'long' }, -10.6, -4.3, 0.8);
  const oliviaP = npc({ ...playerIdentity(faces), photo: faces.olivia, hairStyle: 'bun' }, -9.6, -4.6, -0.6);
  const kylieP = npc({ ...playerIdentity(faces), photo: faces.kylie, hairStyle: 'long', top: 0xc02828 }, -8.2, 4.0, -1.2);
  const treP = npc({ ...playerIdentity(faces), photo: faces.tre }, 11.5, 3.6, Math.PI * 0.75);

  const interactions = new Interactions(scene);
  const pickups = new Pickups(scene);
  const guide = new GuideMarker(scene);
  const player = new PlayerController(hero, input, bounds);
  const followCam = new FollowCam(camera);
  followCam.setRoom(-25, 25, -40, 32);
  followCam.snap(hero.group.position, hero.group.rotation.y);

  // outer perimeter — keep the player in the yard
  wall(-26, 26, 31, 33);
  wall(-26, 26, -33.9, -33.5);
  wall(-27, -25.5, -34, 32);
  wall(24.5, 26, -34, 32);
  // house side walls exterior blocking (can't clip through the house corners)
  wall(-15.2, 15.2, 7.9, 8.3);   // front facade line EXCEPT doorway handled by interior walls
  // — actually the doorway x 0.7..2.3 must pass: replace with two segs
  bounds.pop();
  wall(-15.2, 0.6, 7.9, 8.35);
  wall(2.4, 15.2, 7.9, 8.35);
  // rear wall exterior line with its two doorways
  wall(-15.2, -1.15, -10.35, -9.9);
  wall(1.15, 7.9, -10.35, -9.9);
  wall(9.3, 15.2, -10.35, -9.9);
  // side walls
  wall(-15.3, -12.8, -10.3, 8.3);
  wall(13.8, 15.3, -10.3, 0.9);

  // ============ QUEST STATE — the bartender crisis ============
  const quest = { started: false, wine: false, bourbon: false, mixers: false, done: false };

  // ============ INTERACTIONS ============
  // mikey welcomes you at the door
  let ariGreeted = false;
  interactions.add({
    pos: new THREE.Vector3(1.0, 0, 3.6), radius: 2.4, label: 'Talk to Mikey',
    action: async () => {
      player.frozen = true;
      sfxChime();
      mikeyP.group.rotation.y = Math.atan2(hero.group.position.x - mikeyP.group.position.x, hero.group.position.z - mikeyP.group.position.z);
      if (!ariGreeted) {
        ariGreeted = true;
        await dialogue.play([
          { speaker: 'Mikey', text: 'You made it! Welcome to the casa — twelfth annual, can you believe it. Kids are with grandma — BOTH kids, all night — so tonight I finish SENTENCES. Watch this. Still going. Beautiful.' },
          { speaker: 'Mikey', text: 'Everything is perfect. The tree is perfect, the food is perfect, Jocelin is perfect. One small thing. The bartender... never showed.' },
          { speaker: 'Mikey', text: 'Hector was supposed to confirm him. Hector is in the sunroom. Standing behind an empty bar. Doing a very good impression of a man who is not panicking.' },
        ]);
        setObjective('find hector at the bar in the sunroom — back of the house, past the kitchen.');
        guide.setTarget(8, -7.5);
      } else if (!quest.done) {
        await dialogue.play([
          { speaker: 'Mikey', text: quest.started ? 'The bar situation — any progress? The Schwartzes are drinking ICE WATER, friend. Ice water.' : 'Hector. Sunroom. Empty bar. Save us all.' },
        ]);
      } else {
        await dialogue.play([
          { speaker: 'Mikey', text: 'You did it! The bar is alive! Best one yet — and NOW, the important part. You have seen the simulator, right? Golf sim. Basement. Full setup. Come on — I will show you myself.' },
        ]);
        hero.group.position.set(3.2, 0, bz0 + 6.2);
        hero.group.rotation.y = -Math.PI / 2;
        mikeyP.group.position.set(5.4, 0, bz0 + 7.4);
        mikeyP.group.rotation.y = -Math.PI / 2 + 0.5;
        showObjective('⛳ mikey brought you to the simulator — step on the mat and hit a few drives!', 4200);
      }
      player.frozen = false;
    },
  });


  // dynamic guide — always point at the nearest unstocked ingredient, then hector
  const questGuide = () => {
    if (!quest.started || quest.done) return;
    const px = hero.group.position.x, pz = hero.group.position.z;
    const targets = [];
    if (!quest.wine) targets.push([6, 7.2]);
    if (!quest.bourbon) targets.push([-12.2, -6.4]);
    if (!quest.mixers) targets.push([-3.4, -1.4]);
    if (!targets.length) { guide.setTarget(6.2, -9.3); return; }
    targets.sort((a, b2) => ((a[0]-px)**2+(a[1]-pz)**2) - ((b2[0]-px)**2+(b2[1]-pz)**2));
    guide.setTarget(targets[0][0], targets[0][1]);
  };

  // hector at the bar — the quest giver
  interactions.add({
    pos: new THREE.Vector3(6.2, 0, -9.3), radius: 2.2, label: 'Talk to Hector',
    action: async () => {
      player.frozen = true;
      sfxChime();
      hectorP.group.rotation.y = Math.atan2(hero.group.position.x - hectorP.group.position.x, hero.group.position.z - hectorP.group.position.z);
      if (!quest.started) {
        quest.started = true;
        await dialogue.play([
          { speaker: 'Hector', text: 'Okay. OKAY. Before you say anything — I called the bartender. I absolutely called him. I left a voicemail. ...On Tuesday. At his shop. Which is closed Tuesdays.' },
          { speaker: 'Carmen', text: 'Hector. The annual Christmas party. The ONE job. Mikey trusted you with the ONE job.' },
          { speaker: 'Hector', text: 'We fix this. You and me — we ARE the bar now. Three things: the good wine from the dining room cabinet, the bourbon from the family room shelf, and the mixers Jocelin stashed in the kitchen fridge. GO.' },
        ]);
        setObjective('stock the bar: wine (dining room), bourbon (family room), mixers (kitchen fridge).');
        questGuide();
      } else if (!quest.done) {
        const have = [quest.wine, quest.bourbon, quest.mixers].filter(Boolean).length;
        if (have === 3) {
          quest.done = true;
          await dialogue.play([
            { speaker: 'Hector', text: 'THE WINE. THE BOURBON. THE MIXERS. Mira — look at this bar. LOOK AT IT. We are not a disaster. We are a SPEAKEASY.' },
            { speaker: 'Carmen', text: 'You are a bartender who cannot make a martini, but yes — the bar looks beautiful. ...I will make the martinis. Everyone — BAR IS OPEN!' },
            { speaker: 'Hector', text: 'To the annual Christmas party! And to voicemails — may they always be answered eventually!' },
          ]);
          setObjective('the bar is open! enjoy the party — the tree, the fire, the hot tub if you dare.');
          guide.setTarget(1.0, 3.6);
          sfxChime();
          try { localStorage.setItem('cp-bendavid-bar', '1'); } catch {}
        } else {
          await dialogue.play([
            { speaker: 'Hector', text: `You have ${have} of 3. ${!quest.wine ? 'Wine — dining room cabinet. ' : ''}${!quest.bourbon ? 'Bourbon — family room shelf by the fireplace. ' : ''}${!quest.mixers ? 'Mixers — kitchen fridge. ' : ''}The Schwartzes wait for NO ONE.` },
          ]);
        }
      } else {
        await dialogue.play([
          { speaker: 'Hector', text: 'You know what I learned tonight? The bar was inside us all along. ...No wait — the bottles. The bottles were inside the house all along. Carmen, am I philosophical or dehydrated?' },
        ]);
      }
      player.frozen = false;
    },
  });

  // carmen at the bar
  interactions.add({
    pos: new THREE.Vector3(5.2, 0, -7.5), radius: 1.9, label: 'Talk to Carmen',
    action: async () => {
      player.frozen = true;
      sfxChime();
      carmenP.group.rotation.y = Math.atan2(hero.group.position.x - carmenP.group.position.x, hero.group.position.z - carmenP.group.position.z);
      await dialogue.play(quest.done ? [
        { speaker: 'Carmen', text: 'Martini? Of course I learned bartending — after the fourth year of Hector "confirming" vendors, a wife learns things. Sit. Drink. Merry Christmas, mijo.' },
      ] : [
        { speaker: 'Carmen', text: 'Twelve years we come to this party. TWELVE. And every year my husband has one job and every year — one small disaster. One year the caterer went to the wrong Bensimon house. There is only ONE Bensimon house.' },
      ]);
      player.frozen = false;
    },
  });

  // QUEST ITEMS — the three bottles
  interactions.add({
    pos: new THREE.Vector3(6, 0, 7.2), radius: 1.7, label: 'Take the good wine',
    action: async () => {
      sfxChime();
      if (!quest.started) { showObjective("the good wine — mikey\'s reserve. better not touch it without a reason.", 2500); return; }
      if (quest.wine) { showObjective('already got the wine.', 1500); return; }
      quest.wine = true;
      sfxChime();
      showObjective('🍷 got the reserve wine! (check the family room + kitchen fridge)', 3000);
      questGuide();
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-12.2, 0, -6.4), radius: 1.8, label: 'Take the bourbon',
    action: async () => {
      sfxChime();
      if (!quest.started) { showObjective('a very serious bottle of bourbon on the shelf. hands off — for now.', 2500); return; }
      if (quest.bourbon) { showObjective('already got the bourbon.', 1500); return; }
      quest.bourbon = true;
      sfxChime();
      showObjective('🥃 got the bourbon! (check the dining room + kitchen fridge)', 3000);
      questGuide();
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-3.4, 0, -1.4), radius: 1.8, label: 'Raid the fridge for mixers',
    action: async () => {
      sfxChime();
      if (!quest.started) {
        player.frozen = true;
        await dialogue.play([{ speaker: 'Jocelin', text: 'Fridge is for the party, hun! If Hector sent you — tell him the mixers are right here waiting. If he did NOT send you, the answer is still yes but with judgment.' }]);
        player.frozen = false;
        return;
      }
      if (quest.mixers) { showObjective('already got the mixers.', 1500); return; }
      quest.mixers = true;
      sfxChime();
      showObjective('🥤 got the mixers! (check the dining room + family room)', 3000);
      questGuide();
    },
  });

  // the kitchen fridge — party mixers

  // stacy + olivia by the tree
  interactions.add({
    pos: new THREE.Vector3(-10.6, 0, -4.3), radius: 1.9, label: 'Talk to Stacy',
    action: async () => {
      player.frozen = true;
      sfxChime();
      stacyP.group.rotation.y = Math.atan2(hero.group.position.x - stacyP.group.position.x, hero.group.position.z - stacyP.group.position.z);
      await dialogue.play([
        { speaker: 'Stacy', text: 'This tree is FIVE METERS. I measured with my eyes. The Bensimons do not mess around — there is a BALCONY inside their living room. My family\'s whole basement could fit in this one room.' },
      ]);
      player.frozen = false;
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-9.6, 0, -4.6), radius: 1.9, label: 'Talk to Olivia',
    action: async () => {
      player.frozen = true;
      sfxChime();
      oliviaP.group.rotation.y = Math.atan2(hero.group.position.x - oliviaP.group.position.x, hero.group.position.z - oliviaP.group.position.z);
      await dialogue.play([
        { speaker: 'Olivia', text: 'I counted the ornaments. Twenty-six on the tree, nine presents, four stockings. The wood paneling is original 1979. This house is a MUSEUM of tasteful money and I am here for it.' },
      ]);
      player.frozen = false;
    },
  });

  // kylie in the living room
  interactions.add({
    pos: new THREE.Vector3(-8.2, 0, 4.0), radius: 1.9, label: 'Talk to Kylie',
    action: async () => {
      player.frozen = true;
      sfxChime();
      kylieP.group.rotation.y = Math.atan2(hero.group.position.x - kylieP.group.position.x, hero.group.position.z - kylieP.group.position.z);
      await dialogue.play([
        { speaker: 'Kylie', text: 'The horse painting?? Over the sofa??? OBSESSED. This is exactly the energy I want at thirty. Marble fireplace, giant horse, no notes. Also the fire is REAL fire — the Bensimons went full winter.' },
      ]);
      player.frozen = false;
    },
  });

  // jocelin + mikey — stacy's sister and her husband, rare kid-free night out.
  // they claim the living room fire and do not plan to move.
  const jocelinP = npc({ photo: faces.jocelin, skin: 0xd8a882, hair: 0x14100e, hairStyle: 'long', top: 0x2a4a3a, bottom: 0x2a2a30, outfit: 'dress' }, -10.9, 5.6, 2.2);
  const mikeyP = npc({ photo: faces.mikey, skin: 0xc89870, hair: 0x1a1410, hairStyle: 'short', top: 0x8a8a8e, bottom: 0x2c2c34, outfit: 'sweater' }, 1.0, 3.6, Math.PI);
  interactions.add({
    pos: new THREE.Vector3(-10.9, 0, 5.6), radius: 1.9, label: 'Talk to Jocelin',
    action: async () => {
      player.frozen = true;
      sfxChime();
      jocelinP.group.rotation.y = Math.atan2(hero.group.position.x - jocelinP.group.position.x, hero.group.position.z - jocelinP.group.position.z);
      await dialogue.play([
        { speaker: 'Jocelin', text: 'Hey! Yes — Stacy is my sister, the tall one doing laps of the Christmas tree. The kids are with grandma tonight. BOTH kids. All night. Do you understand what that means? It means I am standing next to a fire with a drink and NOBODY is pulling my sleeve.' },
        { speaker: 'Jocelin', text: 'Mikey has not stopped smiling since we parked. We have two hours before someone\'s grandma sends the first photo of bedtime going wrong. Until then — we are exactly this: two people standing by a fire like fancy adults.' },
      ]);
      player.frozen = false;
    },
  });

  // tre in the dining room
  interactions.add({
    pos: new THREE.Vector3(11.5, 0, 3.6), radius: 2.0, label: 'Talk to Tre',
    action: async () => {
      player.frozen = true;
      sfxChime();
      treP.group.rotation.y = Math.atan2(hero.group.position.x - treP.group.position.x, hero.group.position.z - treP.group.position.z);
      await dialogue.play([
        { speaker: 'Tre', text: 'Eight chairs, one table, zero empty plates. Jocelin told me the china cabinet is older than the house. I am guarding it. Someone has to guard the china. This is important work.' },
      ]);
      player.frozen = false;
    },
  });

  // flavor interactions
  interactions.add({
    pos: new THREE.Vector3(-11.5, 0, -8.2), radius: 2.2, label: 'Admire the tree',
    action: async () => {
      sfxChime();
      showObjective('🎄 five meters of christmas. the star is doing its absolute best.', 3000);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-12.2, 0, -4), radius: 1.9, label: 'Warm up by the fire',
    action: async () => {
      sfxChime();
      showObjective('🔥 real fire. real stockings. the bensimons do christmas properly.', 3000);
    },
  });
  // baby grand piano in the living room corner — every potomac colonial has one
  {
    const pM = new THREE.MeshStandardMaterial({ color: 0x16161c, roughness: 0.15, metalness: 0.3 });
    box(1.5, 0.14, 1.0, pM, -3.6, 0.72, 6.7, IN);                    // body
    box(1.1, 0.1, 0.85, pM, -3.5, 0.78, 6.5, IN);                    // tail curve hint
    box(1.5, 0.05, 1.0, pM, -3.65, 1.02, 6.62, IN).rotation.x = -0.5; // raised lid
    box(0.05, 0.5, 0.05, 0x8a6a48, -3.45, 0.82, 6.6, IN);             // lid stick
    box(1.1, 0.06, 0.28, 0xf6f4ee, -3.6, 0.68, 7.24, IN);             // keys — white bed
    for (let k = 0; k < 12; k++) box(0.03, 0.02, 0.14, 0x16161c, -4.05 + k * 0.082, 0.7, 7.28, IN);  // black keys
    for (const [lgx, lgz] of [[-4.2, 6.35], [-3.0, 6.35], [-3.6, 7.05]]) {
      cyl(0.04, 0.03, 0.68, 0x16161c, lgx, 0.34, lgz, IN, 8);         // legs
    }
    box(0.7, 0.08, 0.32, 0x3a2416, -3.6, 0.48, 7.85, IN);             // bench
    for (const [bgx, bgz] of [[-3.85, 7.75], [-3.35, 7.75], [-3.85, 7.95], [-3.35, 7.95]]) {
      cyl(0.02, 0.02, 0.44, 0x3a2416, bgx, 0.22, bgz, IN, 6);
    }
    box(0.3, 0.02, 0.22, 0xf6f4ee, -3.6, 0.95, 7.05, IN).rotation.x = -0.35;  // carol book open
    box(0.26, 0.01, 0.18, 0xc02828, -3.6, 0.958, 7.05, IN).rotation.x = -0.35;
    wall(-4.5, -2.8, 6.1, 7.3);
    wall(-4.0, -3.2, 7.7, 8.0);
  }

  interactions.add({
    pos: new THREE.Vector3(-12.2, 0, 4.5), radius: 1.8, label: 'The marble fireplace',
    action: async () => {
      sfxChime();
      showObjective('white marble, real fire, a mirror that has seen things. gorgeous.', 3000);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(6.5, 0, -17.5), radius: 2.4, label: 'The hot tub',
    action: async () => {
      sfxChime();
      showObjective('♨️ steaming into the winter night. it is 24°F out here. tempting though.', 3500);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-2, 0, -21.5), radius: 2.4, label: 'The saltwater pool',
    action: async () => {
      sfxChime();
      showObjective('the pool glows like a sapphire in the snow. summer feels very far away.', 3200);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-3.6, 0, 7.6), radius: 1.6, label: 'Play a carol',
    once: false,
    action: async () => {
      if (window.__carolBusy) return;
      window.__carolBusy = true;
      sfxChime();
      showObjective('🎹 you sit down at the baby grand... jingle bells. obviously.', 3500);
      // jingle bells chorus — E E E | E E E | E G C D E
      const AC = window.__ac || new (window.AudioContext || window.webkitAudioContext)();
      window.__ac = AC;
      if (AC.state === 'suspended') AC.resume().catch(() => {});
      const t0 = AC.currentTime + 0.05;
      const E4 = 329.6, G4 = 392, C5 = 523.3, D5 = 587.3, F4 = 349.2;
      const mel = [
        [E4, 0, 0.24], [E4, 0.28, 0.24], [E4, 0.56, 0.45],
        [E4, 1.12, 0.24], [E4, 1.4, 0.24], [E4, 1.68, 0.45],
        [E4, 2.24, 0.24], [G4, 2.52, 0.24], [C5, 2.8, 0.36], [D5, 3.18, 0.24], [E4, 3.46, 0.7],
        [F4, 4.4, 0.24], [F4, 4.68, 0.24], [F4, 4.96, 0.3], [F4, 5.3, 0.2],
        [F4, 5.54, 0.22], [E4, 5.8, 0.22], [E4, 6.04, 0.2], [E4, 6.28, 0.16], [E4, 6.44, 0.16],
        [G4, 6.64, 0.24], [G4, 6.92, 0.24], [F4, 7.2, 0.24], [D5, 7.48, 0.24], [C5, 7.76, 0.8],
      ];
      for (const [fq, dt, len] of mel) {
        const o = AC.createOscillator(), g = AC.createGain();
        o.type = 'triangle';
        o.frequency.value = fq;
        g.gain.setValueAtTime(0.0001, t0 + dt);
        g.gain.exponentialRampToValueAtTime(0.16, t0 + dt + 0.025);
        g.gain.setValueAtTime(0.16, t0 + dt + len * 0.6);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + len + 0.12);
        o.connect(g); g.connect(AC.destination);
        o.start(t0 + dt); o.stop(t0 + dt + len + 0.15);
      }
      setTimeout(() => { window.__carolBusy = false; }, 9000);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-0.9, 0, 6.5), radius: 1.35, label: 'The foyer table',
    action: async () => {
      sfxChime();
      showObjective('white flowers, tiny tree, and the best-smelling foyer in potomac.', 3000);
    },
  });

  interactions.add({
    pos: new THREE.Vector3(19.6, 0, 6.0), radius: 2.1, label: 'The jacuzzi tub',
    action: async () => {
      sfxChime();
      showObjective('♨️ the big tub, windows looking out at the snow, candles lit. the bensimons understand winter.', 3500);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(18.6, 0, 2.6), radius: 2.0, label: 'The primary bedroom',
    action: async () => {
      sfxChime();
      showObjective('king bed, little tree on the dresser, snow falling past the east windows. quietest room in the house.', 3500);
    },
  });

  // ============================================================
  // PRIMARY WING — the plan's protruding east wing: bedroom with
  // windows out, long master bath with the jacuzzi tub, walk-in.
  // x 14.2..21.6, z 1..8.2 — entered from the dining room doorway.
  // ============================================================
  {
    // exterior brick shell of the wing — bs() is block-scoped above, so build panels directly
    const wbsp = (w, h, x, y, z, d = 0.1) => {
      const pp = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), brickM);
      pp.position.set(x, y, z);
      ex.add(pp);
    };
    wbsp(7.4, 6.6, 17.9, 3.3, 8.35);            // front face z 8.3
    wbsp(7.4, 6.6, 17.9, 3.3, 0.9);             // rear face z 0.9
    wbsp(0.1, 6.6, 21.6, 3.3, 4.6, 7.4);        // east face x 21.6
    // wing roof — shallow hip
    const wr3 = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 6.0, 1.8, 4), mat(0x46464e));
    wr3.rotation.y = Math.PI / 4;
    wr3.scale.set(1.05, 1, 0.85);
    wr3.position.set(17.9, 7.1, 4.6);
    ex.add(wr3);
    // wing floor — oak
    floorSlab(7.2, 7.2, 17.9, 4.6, oakM);
    addCeil(7.2, 7.2, 17.9, 3.45, 4.6);
    // interior walls of the wing
    wseg(7.2, 3.4, 0.3, 17.9, 1.7, 8.1, wallM);   // front interior face
    wseg(7.2, 3.4, 0.3, 17.9, 1.7, 1.1, wallM);   // rear interior face
    wseg(0.3, 3.4, 7.2, 21.4, 1.7, 4.6, wallM);   // east interior face
    // bath|bedroom divider at z 4.6 with a wide cased opening x 17.2..19
    wseg(1.6, 3.4, 0.25, 16.4, 1.7, 4.6, wallM);  // x 15.6..17.2 — stops at the suite-hall partition
    wseg(2.3, 3.4, 0.25, 20.2, 1.7, 4.6, wallM);   // x 19..21.3

    // THE PRIMARY BEDROOM — rear half: king bed, nightstands, windows east
    box(2.0, 0.55, 1.9, 0xe8e4dc, 18.6, 0.3, 2.35, IN);  // bed frame + mattress
    box(2.0, 0.5, 0.5, 0xdcd4c4, 18.6, 0.72, 1.55, IN);  // pillows rise
    box(2.1, 0.12, 0.7, 0x8a6a48, 18.6, 0.65, 1.35, IN); // headboard against rear wall
    box(2.2, 0.16, 0.5, 0x6a4a2e, 18.6, 0.6, 1.45, IN);
    // duvet — soft blue-gray, christmas throw at the foot
    box(1.9, 0.18, 1.4, 0x9aabbc, 18.6, 0.62, 2.5, IN);
    box(1.9, 0.06, 0.5, 0x8a2a2a, 18.6, 0.72, 3.05, IN);
    wall(17.5, 19.7, 1.3, 3.35);
    // nightstands with lit lamps
    for (const nx of [16.7, 20.5]) {
      box(0.55, 0.55, 0.45, 0x5a3a22, nx, 0.28, 1.6, IN);
      cyl(0.04, 0.06, 0.3, 0xc8a038, nx, 0.7, 1.6, IN, 8);
      ball(0.11, 0xffe8c0, nx, 0.98, 1.6, IN);
      wall(nx - 0.3, nx + 0.3, 1.35, 1.85);
    }
    // east windows — windows look out over the snowy side yard
    for (const wz of [2.6, 6.6]) {
      // east-wall windows — thin in x, wide in z, white trim, snow-lit glass
      box(0.1, 1.4, 1.0, 0xf2f2ee, 21.42, 1.9, wz, IN);
      box(0.08, 1.2, 0.82, 0x2a3a48, 21.38, 1.9, wz, IN);
      box(0.09, 1.2, 0.05, 0xf2f2ee, 21.4, 1.9, wz, IN);
      box(0.09, 0.05, 0.82, 0xf2f2ee, 21.4, 1.9, wz, IN);
      // snowy yard visible through glass — pale blue night glow
      box(0.04, 1.1, 0.72, 0x8aa8c8, 21.36, 1.9, wz, IN).material = new THREE.MeshStandardMaterial({ color: 0x3a5a7a, emissive: 0x1a2a44, emissiveIntensity: 1.0, roughness: 0.1 });
    }
    // bedroom finishing — art over the headboard, curtains, ceiling pendant
    box(0.9, 0.6, 0.05, 0xc8a038, 18.6, 2.2, 1.16, IN);
    box(0.76, 0.48, 0.04, 0x7a8a9a, 18.6, 2.2, 1.19, IN);
    // curtains framing the east windows
    for (const cw of [2.6, 6.6]) {
      box(0.06, 1.5, 0.22, 0x8a9a7a, 21.35, 1.85, cw - 0.62, IN);
      box(0.06, 1.5, 0.22, 0x8a9a7a, 21.35, 1.85, cw + 0.62, IN);
    }
    // brass pendant over the bed
    cyl(0.02, 0.02, 0.5, 0x8a8a8e, 18.6, 3.2, 2.6, IN, 6);
    const pnd = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.26, 10, 1, true), new THREE.MeshStandardMaterial({ color: 0xc8a038, roughness: 0.3, metalness: 0.5, side: THREE.DoubleSide }));
    pnd.position.set(18.6, 2.9, 2.6);
    IN.add(pnd);
    ball(0.05, 0xffe8c0, 18.6, 2.82, 2.6, IN);
    // soft wall color — warm greige accent wall behind the bed
    // THE SUITE HALLWAY — a proper private approach: you step into a wainscoted
    // corridor first, bedroom on the north, bath at the south end — like the real wing
    {
      // partition wall x=15.5 — bedroom door z 3.4..4.4 (enters the open channel
      // at the foot of the bed), bath door z 5.8..6.8
      wseg(0.18, 3.4, 2.0, 15.5, 1.7, 2.2, wallM);   // z 1.2..3.2
      wseg(0.18, 3.4, 1.0, 15.5, 1.7, 5.1, wallM);   // z 4.6..5.6 middle
      wseg(0.18, 3.4, 1.2, 15.5, 1.7, 7.6, wallM);   // z 7.0..8.2 stub
      // cased door trim — bedroom
      box(0.24, 2.4, 0.1, 0xf2f2ee, 15.5, 1.2, 3.18, IN);
      box(0.24, 2.4, 0.1, 0xf2f2ee, 15.5, 1.2, 4.62, IN);
      box(0.24, 0.12, 1.5, 0xf2f2ee, 15.5, 2.44, 3.9, IN);
      // cased door trim — bath
      box(0.24, 2.4, 0.1, 0xf2f2ee, 15.5, 1.2, 5.58, IN);
      box(0.24, 2.4, 0.1, 0xf2f2ee, 15.5, 1.2, 7.02, IN);
      box(0.24, 0.12, 1.1, 0xf2f2ee, 15.5, 2.44, 6.3, IN);
      // long runner rug down the corridor
      const run2 = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.015, 5.6), new THREE.MeshStandardMaterial({ color: 0x7a4a42, roughness: 0.95 }));
      run2.position.set(14.75, 0.012, 4.7);
      IN.add(run2);
      // wainscot + chair rail on the corridor's west wall
      box(0.04, 0.9, 5.8, 0xe8e2d4, 14.22, 0.45, 4.7, IN);
      box(0.05, 0.06, 5.8, 0xf2f2ee, 14.22, 0.95, 4.7, IN);
      // framed art pair on the partition face — the gallery moment
      for (const az of [2.3, 7.4]) {
        box(0.04, 0.6, 0.5, 0xc8a038, 15.42, 1.75, az, IN);
        box(0.02, 0.45, 0.35, 0x4a5a6a, 15.4, 1.75, az, IN);
      }
      // sconce glow mid-corridor
      ball(0.05, 0xffe8c0, 15.35, 2.2, 4.5, IN);
      const hl = new THREE.PointLight(0xffe0b8, 3, 4);
      hl.position.set(14.9, 2.1, 4.5);
      IN.add(hl);
    }

    box(6.9, 3.4, 0.04, 0xd8cfc0, 17.9, 1.7, 1.13, IN);

        // bench at the foot of the bed
            // dresser with mirror + a small christmas tree on it — party month
    box(1.7, 0.9, 0.5, 0x5a3a22, 16.5, 0.45, 1.5, IN);
    wall(15.7, 17.3, 1.2, 1.8);
    {
      const ct2 = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.45, 8), mat(0x1e4a26));
      ct2.position.set(15.1, 1.15, 1.5);
      IN.add(ct2);
      ball(0.03, 0xc02828, 15.1, 1.35, 1.5, IN);
    }

    // THE MASTER BATH — front half, the long bathroom with THE TUB
    // jacuzzi tub under the east windows — the hot tub with windows looking out
    box(2.4, 0.7, 1.5, 0xf2f0ea, 19.6, 0.35, 7.1, IN);   // tub surround
    box(2.0, 0.25, 1.1, 0x8ab8c8, 19.6, 0.62, 7.1, IN);   // water — steaming
    // steam wisps
    for (let st2 = 0; st2 < 3; st2++) {
      const sm = ball(0.09 + st2 * 0.03, 0xe8f0f4, 19.3 + st2 * 0.35, 1.0 + st2 * 0.15, 6.6, IN);
      sm.material = new THREE.MeshBasicMaterial({ color: 0xd8e8f0, transparent: true, opacity: 0.3 });
    }
    wall(18.4, 20.8, 6.3, 7.85);
    // tub deck candles — because bensimons
    for (const cx7 of [18.7, 20.5]) {
      cyl(0.025, 0.025, 0.12, 0xf4f0e0, cx7, 0.78, 7.35, IN, 6);
      ball(0.018, 0xffd890, cx7, 0.86, 7.35, IN);
    }
    // long double vanity along the divider wall — the 22-foot bathroom energy
    box(3.4, 0.85, 0.5, 0xf2f0ea, 18.3, 0.42, 4.95, IN);
    box(3.5, 0.06, 0.55, 0xe0dcd2, 18.3, 0.88, 4.95, IN);
    for (const vx of [17.5, 19.1]) {
      cyl(0.18, 0.15, 0.1, 0xd8e0e4, vx, 0.92, 5.1, IN, 12);
      box(0.5, 0.7, 0.04, 0xb8c8d0, vx, 1.65, 4.75, IN).material = new THREE.MeshStandardMaterial({ color: 0xc8d4dc, roughness: 0.1, metalness: 0.8 });
      // brass sconces
      ball(0.05, 0xffe0a0, vx, 2.15, 4.8, IN);
    }
    wall(16.6, 20.0, 4.68, 5.22);
    // walk-in closet corner — open doorway west end, clothes visible
    box(0.25, 3.4, 2.4, 0xe8e0d0, 14.6, 1.7, 6.9, IN);
    // robe + hanging clothes rail visible inside
    cyl(0.02, 0.02, 1.2, 0x8a8a8e, 14.9, 2.2, 6.9, IN, 6).rotation.x = Math.PI / 2;
    for (let cl = 0; cl < 4; cl++) {
      box(0.28, 0.7, 0.08, [0x6a1a2a, 0x2a3a5a, 0x4a4a52, 0x8a2a2a][cl], 14.95, 1.75, 6.4 + cl * 0.3, IN);
    }
    // bath sconce lighting warmth
    const mbl = new THREE.PointLight(0xffe8c8, 4, 6);
    mbl.position.set(17, 2.4, 6);
    IN.add(mbl);
    const bdl = new THREE.PointLight(0xffe0b8, 3.5, 6);
    bdl.position.set(18.6, 2.3, 2.8);
    IN.add(bdl);
    // rug runner
    box(2.8, 0.015, 1.2, 0x9aa4ac, 17, 0.012, 6.6, IN);
    // baseboards throughout the wing — the finished-woodwork look
    for (const [bw, bd, bx2, bz2] of [
      [7.0, 0.05, 17.9, 8.02], [7.0, 0.05, 17.9, 1.18],
      [0.05, 6.9, 21.32, 4.6], [0.05, 6.9, 14.28, 4.6],
    ]) box(bw, 0.14, bd, 0xf6f4ee, bx2, 0.07, bz2, IN);
    // bath floor — big tile squares, grout lines
    {
      const tileC = document.createElement('canvas');
      tileC.width = tileC.height = 256;
      const tx2 = tileC.getContext('2d');
      tx2.fillStyle = '#ddd8ce'; tx2.fillRect(0, 0, 256, 256);
      tx2.strokeStyle = '#b8b2a6'; tx2.lineWidth = 3;
      for (let tl = 0; tl <= 4; tl++) {
        tx2.beginPath(); tx2.moveTo(tl * 64, 0); tx2.lineTo(tl * 64, 256); tx2.stroke();
        tx2.beginPath(); tx2.moveTo(0, tl * 64); tx2.lineTo(256, tl * 64); tx2.stroke();
      }
      const tileT = new THREE.CanvasTexture(tileC);
      tileT.wrapS = tileT.wrapT = THREE.RepeatWrapping;
      tileT.repeat.set(3, 2);
      const tileFloor = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.025, 3.3), new THREE.MeshStandardMaterial({ map: tileT, roughness: 0.35 }));
      tileFloor.position.set(17.9, 0.015, 6.35);
      IN.add(tileFloor);
    }
    // towel warmer rack + folded white towels by the tub
    box(0.06, 0.9, 0.5, 0xc8a038, 20.9, 1.3, 5.6, IN);
    for (let tw2 = 0; tw2 < 3; tw2++) box(0.08, 0.22, 0.4, 0xf6f4f0, 20.86, 1.0 + tw2 * 0.3, 5.6, IN);
    wall(20.8, 21.0, 5.35, 5.85);
    // framed botanical prints — bedroom east wall + bath wall
    for (const [fx, fz, fy] of [[20.9, 2.2, 1.8], [20.9, 3.4, 1.8], [16, 4.72, 1.9]]) {
      box(0.5, 0.65, 0.04, 0x8a6a48, fx === 16 ? fx : fx, fy, fz, IN);
    }
    // simple green stems on the prints
    box(0.3, 0.4, 0.02, 0xe8e4da, 20.9, 1.8, 2.2, IN);
    box(0.3, 0.4, 0.02, 0xe8e4da, 20.9, 1.8, 3.4, IN);
    // window over the tub on the front wall — windows look out, per the real bath
    box(1.3, 1.1, 0.08, 0xf2f2ee, 19.6, 2.0, 8.02, IN);
    box(1.1, 0.9, 0.06, 0x4a6488, 19.6, 2.0, 7.98, IN).material = new THREE.MeshBasicMaterial({ color: 0x4a6488 });
    // sheer curtain panels
    box(0.25, 1.2, 0.04, 0xf0ece2, 18.8, 1.95, 7.95, IN);
    box(0.25, 1.2, 0.04, 0xf0ece2, 20.4, 1.95, 7.95, IN);
  }
  // wing exterior collision — outside the house footprint
  wall(14.9, 21.8, 8.2, 8.6);
  wall(14.9, 21.8, 0.7, 1.1);
  wall(21.4, 21.8, 0.7, 8.6);

  // ============================================================
  // TRIM THE TREE — Jocelin's decorating minigame: time each hang
  // ============================================================
  const trimState = { busy: false, done: false };
  interactions.add({
    pos: new THREE.Vector3(-10.7, 0, -6.9), radius: 1.8, label: 'Help trim the tree',
    once: false,
    action: async () => {
      if (trimState.busy) return;
      trimState.busy = true;
      player.frozen = true;
      sfxChime();
      if (!trimState.done) {
        await dialogue.play([
          { speaker: 'Jocelin', text: 'Perfect timing — grab an ornament! Three left, and Mikey keeps "supervising" from the sectional. Time your hang — you want the bare spots, not clumped up with the others.' },
        ]);
      }
      const spots = [
        { y: 2.2, a: 0.9, c: 0xc02828 },
        { y: 3.1, a: 2.8, c: 0xc8a038 },
        { y: 1.6, a: 5.1, c: 0xc0c0c8 },
      ];
      let total = 0;
      const tg2 = window.__treeRef;
      for (let i = 0; i < 3; i++) {
        const pos2 = await swingMeter(`ORNAMENT ${i + 1} of 3 — tap E in the middle!`, ['#c02828', '#c8a038', '#c0c0c8'][i], 1.1 + i * 0.25);
        const acc = 1 - Math.abs(pos2 - 0.5) * 2;
        total += acc;
        if (tg2) {
          const sp = spots[i];
          const rr = Math.max(0.15, 2.3 - sp.y * 0.42) + 0.04;
          const wob = (pos2 - 0.5) * 1.6;
          ball(0.07, sp.c, Math.cos(sp.a + wob) * rr, sp.y + (acc - 0.5) * 0.4, Math.sin(sp.a + wob) * rr, tg2);
          sfxChime();
        }
        await new Promise((r) => setTimeout(r, 350));
      }
      const avg = total / 3;
      player.frozen = false;
      trimState.busy = false;
      if (!trimState.done) {
        trimState.done = true;
        player.frozen = true;
        if (avg > 0.75) {
          await dialogue.play([
            { speaker: 'Jocelin', text: 'LOOK at that placement. You are hired — every year, forever, no pay. Stacy, your friend has TREE HANDS.' },
          ]);
          sfxChime();
          showObjective('🎄 tree trimmed — perfectly. jocelin has recruited you for life.', 4200);
        } else if (avg > 0.45) {
          await dialogue.play([
            { speaker: 'Jocelin', text: 'Good hangs! A little clustered on the left, but honestly — after the year I\'ve had, "good enough" IS the theme. Thank you, truly.' },
          ]);
          showObjective('🎄 tree trimmed! jocelin approves.', 3500);
        } else {
          await dialogue.play([
            { speaker: 'Jocelin', text: 'Okay — so some of those are... behind the tree. It\'s fine, it\'s RUSTIC. Mikey put them there, I will tell everyone Mikey put them there.' },
          ]);
          showObjective('🎄 tree trimmed — jocelin is quietly redistributing.', 3500);
        }
        player.frozen = false;
      } else {
        showObjective('🎄 tree already looks great — jocelin is just admiring it now.', 2600);
      }
    },
  });

  // ============================================================
  // SECOND FLOOR — the plan's upstairs: landing hallway, balcony
  // overlook feel, guest room open, kids' rooms locked for the party
  // remote build at z +110, same pattern as the basement
  // ============================================================
  {
    const uz0 = 110;
    // upstairs hallway — long runner corridor x -8..8, z uz0..uz0+4
    floorSlab(17, 5.4, 0, uz0 + 2.2, oakM);
    addCeil(17, 5.4, 0, 3.45, uz0 + 2.2);
    // hall walls
    wall(-8.5, 8.5, uz0 - 0.55, uz0 - 0.25);         // invisible railing collision — the overlook stays OPEN
    wseg(4.7, 3.4, 0.3, -6.15, 1.7, uz0 + 4.8, wallM);  // front wall west of the guest opening
    wseg(7.1, 3.4, 0.3, 1.35, 1.7, uz0 + 4.8, wallM);   // front wall east of guest opening, west of kids opening
    wseg(2.4, 3.4, 0.3, 7.3, 1.7, uz0 + 4.8, wallM);    // front wall east of the kids opening (x 4.9..6.1 open)
    wseg(0.3, 3.4, 5.4, -8.4, 1.7, uz0 + 2.2, wallM);
    wseg(0.3, 3.4, 5.4, 8.4, 1.7, uz0 + 2.2, wallM);
    // runner rug + console with candles + framed photos
    box(9, 0.02, 1.6, 0x7a2a2a, 0, 0.015, uz0 + 2.2, IN);
    box(1.4, 0.8, 0.4, 0x5a3a22, -6.5, 0.4, uz0 + 0.1, IN);
    wall(-7.2, -5.8, uz0 - 0.1, uz0 + 0.35);
    for (const cx8 of [-6.9, -6.1]) {
      cyl(0.02, 0.02, 0.14, 0xf4f0e0, cx8, 0.87, uz0 + 0.1, IN, 6);
      ball(0.016, 0xffd890, cx8, 0.96, uz0 + 0.1, IN);
    }
    // balcony railing visual along the rear — the overlook feel
    box(6, 0.9, 0.08, 0x6a4a2e, 0, 0.95, uz0 - 0.15, IN);
    for (let bi2 = 0; bi2 < 12; bi2++) cyl(0.025, 0.025, 0.85, 0x8a6a48, -2.75 + bi2 * 0.5, 0.45, uz0 - 0.15, IN, 6);
    // garland on the railing
    for (let gi3 = 0; gi3 < 10; gi3++) ball(0.05, 0x1e4a26, -2.5 + gi3 * 0.55, 1.35, uz0 - 0.15, IN);
    // the two-story overlook illusion — warm depth behind the railing: distant wall,
    // hanging chandelier, party glow from below, the top of the big tree
    box(18, 9, 0.2, 0xe8e0d0, 0, 2.0, uz0 - 9, IN);          // far wall — warm cream like the foyer
    box(18, 1.1, 0.24, 0xf6f4ee, 0, -1.6, uz0 - 8.9, IN);     // wainscot band below
    box(18, 0.5, 0.22, 0x8a6a48, 0, -0.95, uz0 - 8.88, IN);   // chair rail wood trim
    // big window in the far wall — snow falling outside, moonlit
    box(2.6, 2.2, 0.1, 0xf2f2ee, 2.8, 1.6, uz0 - 8.85, IN);
    box(2.3, 1.9, 0.08, 0x2a3a52, 2.8, 1.6, uz0 - 8.8, IN).material = new THREE.MeshBasicMaterial({ color: 0x35496b });
    box(0.06, 1.9, 0.09, 0xf2f2ee, 2.8, 1.6, uz0 - 8.82, IN);
    box(2.3, 0.06, 0.09, 0xf2f2ee, 2.8, 1.6, uz0 - 8.82, IN);
    ball(0.09, 0xf4f0e0, 3.6, 2.3, uz0 - 8.7, IN);            // the moon
    // snow streaks outside the far window
    for (let sn = 0; sn < 14; sn++) {
      ball(0.02, 0xf0f4f8, 1.8 + Math.random() * 2.0, 0.8 + Math.random() * 1.8, uz0 - 8.7, IN);
    }
    // framed landscape art left of the window — gold frame
    box(1.3, 1.0, 0.06, 0xc8a038, -1.5, 1.7, uz0 - 8.86, IN);
    box(1.1, 0.8, 0.05, 0x4a6a52, -1.5, 1.7, uz0 - 8.83, IN);
    // wall sconces flanking — warm pools of light
    for (const sx2 of [-4.5, 5.5]) {
      ball(0.07, 0xffe0a0, sx2, 2.2, uz0 - 8.8, IN);
    }
    // chandelier — brass ring with candle bulbs hanging mid-air
    const chRing = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.05, 8, 20), mat(0xc8a038));
    chRing.rotation.x = Math.PI / 2;
    chRing.position.set(0, 1.6, uz0 - 4);
    IN.add(chRing);
    for (let cb = 0; cb < 6; cb++) {
      const ca = cb * 1.047;
      cyl(0.02, 0.02, 0.12, 0xf4f0e0, Math.cos(ca) * 0.8, 1.72, uz0 - 4 + Math.sin(ca) * 0.8, IN, 6);
      ball(0.02, 0xffd890, Math.cos(ca) * 0.8, 1.8, uz0 - 4 + Math.sin(ca) * 0.8, IN);
    }
    cyl(0.015, 0.015, 1.6, 0x8a8a8e, 0, 3.3, uz0 - 4, IN, 6);
    const chGlow = new THREE.PointLight(0xffd8a0, 6, 10);
    chGlow.position.set(0, 1.9, uz0 - 4);
    IN.add(chGlow);
    // party glow rising from below — warm flicker-free wash
    // the top of the great tree peeking above the railing line — continuity with downstairs
    const tt2 = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.6, 8), mat(0x1e4a26));
    tt2.position.set(-3.6, 0.4, uz0 - 5.5);
    IN.add(tt2);
    const tst = new THREE.Mesh(new THREE.OctahedronGeometry(0.12), new THREE.MeshBasicMaterial({ color: 0xffe0a0 }));
    tst.position.set(-3.6, 1.3, uz0 - 5.5);
    IN.add(tst);
    // hallway recessed lights
    for (const hx of [-5, 0, 5]) {
      cyl(0.09, 0.09, 0.03, 0xf4f0e0, hx, 3.36, uz0 + 2.2, IN, 10);
      ball(0.05, 0xffe8c0, hx, 3.33, uz0 + 2.2, IN);
    }
    const hl1 = new THREE.PointLight(0xffe8c8, 5, 9);
    hl1.position.set(0, 2.6, uz0 + 2.2);
    IN.add(hl1);

    // hallway decor — framed family photos, end window, garland swags
    for (const [px5, py5] of [[-5.5, 1.9], [-4.2, 1.8], [-0.5, 1.9], [3.5, 1.8], [6.8, 1.9]]) {
      box(0.4, 0.5, 0.04, 0x6a4a2e, px5, py5, uz0 - 0.28, IN);
      box(0.3, 0.38, 0.03, 0xdfd8c8, px5, py5, uz0 - 0.26, IN);
    }
    // round window at the east end of the hall — moonlight
    {
      const rw = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.07, 8, 20), mat(0xf2f2ee));
      rw.position.set(8.28, 2.1, uz0 + 2.2);
      rw.rotation.y = Math.PI / 2;
      IN.add(rw);
      const rg = new THREE.Mesh(new THREE.CircleGeometry(0.48, 20), new THREE.MeshBasicMaterial({ color: 0x35496b }));
      rg.position.set(8.3, 2.1, uz0 + 2.2);
      rg.rotation.y = -Math.PI / 2;
      IN.add(rg);
      ball(0.07, 0xf4f0e0, 8.29, 2.3, uz0 + 2.0, IN);
    }

    // doors along the front wall: guest room open at x -3, two locked kids rooms
    const doorM2 = new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: 0.7 });
    for (const [dx, open2] of [[-3, true], [1.5, false], [5.5, true]]) {
      if (!open2) {
        box(1.1, 2.3, 0.1, 0xf2f0ea, dx, 1.15, uz0 + 4.65, IN);
        ball(0.035, 0xc8a038, dx + 0.4, 1.05, uz0 + 4.55, IN);
      }
    }
    // cased opening trim where the kids' door used to be
    box(0.12, 2.4, 0.34, 0xf6f4ee, 4.85, 1.2, uz0 + 4.8, IN);
    box(0.12, 2.4, 0.34, 0xf6f4ee, 6.15, 1.2, uz0 + 4.8, IN);
    box(1.42, 0.12, 0.34, 0xf6f4ee, 5.5, 2.42, uz0 + 4.8, IN);

    // THE GUEST ROOM — west end, through the cased opening
    floorSlab(7, 6.5, -5, uz0 + 8.5, oakM);
    addCeil(7, 6.5, -5, 3.45, uz0 + 8.5);
    wseg(7, 3.4, 0.3, -5, 1.7, uz0 + 11.6, wallM);
    wseg(0.3, 3.4, 6.5, -8.4, 1.7, uz0 + 8.5, wallM);
    wseg(0.3, 3.4, 6.5, -1.6, 1.7, uz0 + 8.5, wallM);
    // connector walls hallway→guest room (the cased opening at x -3.6..-2.4)
    wseg(4.6, 3.4, 0.3, -6.1, 1.7, uz0 + 5.0, wallM);
    wseg(2.1, 3.4, 0.3, -1.15, 1.7, uz0 + 5.0, wallM);
    // queen bed with a tartan christmas blanket
    box(1.8, 0.5, 2.0, 0xe8e4dc, -6.3, 0.25, uz0 + 9.8, IN);
    box(1.8, 0.4, 0.4, 0xdcd4c4, -6.3, 0.65, uz0 + 10.6, IN);
    box(1.7, 0.14, 1.2, 0x8a2a2a, -6.3, 0.55, uz0 + 9.6, IN);
    wall(-7.2, -5.4, uz0 + 8.8, uz0 + 10.8);
    // nightstand + lamp + a little tree again (bensimon doctrine)
    box(0.5, 0.5, 0.4, 0x5a3a22, -4.9, 0.25, uz0 + 10.4, IN);
    ball(0.1, 0xffe8c0, -4.9, 0.85, uz0 + 10.4, IN);
    wall(-5.15, -4.65, uz0 + 10.2, uz0 + 10.6);
    const gt = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.9, 8), mat(0x1e4a26));
    gt.position.set(-2.5, 0.95, uz0 + 10.6);
    IN.add(gt);
    box(0.35, 0.5, 0.35, 0x6a4a2e, -2.5, 0.25, uz0 + 10.6, IN);
    ball(0.04, 0xffe0a0, -2.5, 1.45, uz0 + 10.6, IN);
    wall(-2.75, -2.25, uz0 + 10.4, uz0 + 10.8);
    // window with snow light
    box(1.2, 1.4, 0.08, 0xf2f2ee, -5, 1.9, uz0 + 11.5, IN);
    box(1.0, 1.2, 0.06, 0x4a6488, -5, 1.9, uz0 + 11.46, IN).material = new THREE.MeshBasicMaterial({ color: 0x4a6488 });
    // rug + curtains + art — finished guest room
    box(2.6, 0.02, 2.0, 0x7a5a5a, -5.2, 0.015, uz0 + 8.3, IN);
    box(0.22, 1.5, 0.05, 0x6a7a9a, -5.85, 1.9, uz0 + 11.4, IN);
    box(0.22, 1.5, 0.05, 0x6a7a9a, -4.15, 1.9, uz0 + 11.4, IN);
    box(0.6, 0.75, 0.05, 0x8a6a48, -2.0, 1.9, uz0 + 9.0, IN);
    box(0.48, 0.62, 0.04, 0xc8d4e0, -2.0, 1.9, uz0 + 9.05, IN);
    // little writing desk + chair — the bensimon guest treatment
    box(1.1, 0.06, 0.5, 0x5a3a22, -7.3, 0.75, uz0 + 6.2, IN);
    for (const [lx, lz] of [[-7.75, 6.0], [-6.85, 6.0], [-7.75, 6.4], [-6.85, 6.4]]) {
      cyl(0.025, 0.025, 0.72, 0x4a2e1a, lx, 0.38, uz0 + lz, IN, 6);
    }
    wall(-7.85, -6.75, uz0 + 5.9, uz0 + 6.5);
    box(0.4, 0.06, 0.3, 0xf0e8d0, -7.3, 0.79, uz0 + 6.2, IN);
    // welcome note + water carafe on the desk
    box(0.2, 0.01, 0.14, 0xffffff, -7.45, 0.82, uz0 + 6.15, IN);
    cyl(0.05, 0.04, 0.16, 0xa0c0d0, -7.1, 0.88, uz0 + 6.25, IN, 8);
    const grl = new THREE.PointLight(0xffe8c8, 3.5, 7);
    grl.position.set(-5, 2.4, uz0 + 8.5);
    IN.add(grl);

    // upstairs interactions
    interactions.add({
      pos: new THREE.Vector3(-0.3, 0, 4.3), radius: 2.1, label: 'Go upstairs',
      action: async () => {
        sfxChime();
        hero.group.position.set(1.6, 0, uz0 + 1.2);
        hero.group.rotation.y = Math.PI;
        showObjective('upstairs — quiet up here. the party hums below.', 2800);
      },
    });
    interactions.add({
      pos: new THREE.Vector3(4.0, 0, uz0 + 1.2), radius: 1.8, label: 'Back downstairs',
      action: async () => {
        sfxChime();
        hero.group.position.set(-0.3, 0, 6.3);
        hero.group.rotation.y = Math.PI;
      },
    });
    interactions.add({
      pos: new THREE.Vector3(1.5, 0, uz0 + 4.0), radius: 1.3, label: 'A white door',
      once: false,
      action: async () => {
        sfxChime();
        showObjective('locked — the littlest bensimon\'s room. a tiny hand-drawn DO NOT ENTER sign. it is obeyed.', 3200);
      },
    });
    interactions.add({
      pos: new THREE.Vector3(-5, 0, uz0 + 8.5), radius: 2.2, label: 'The guest room',
      once: false,
      action: async () => {
        sfxChime();
        showObjective('guest room — tartan blanket, little tree, snow at the window. even the spare room does christmas.', 3200);
      },
    });
  }

  // THE KIDS' ROOM — east end upstairs, door open this year (they're at grandma's).
  // two little beds, plush toys, glow stars, drawings — and the hidden present stash.
  {
    const uz0 = 110;
    floorSlab(6, 6.6, 5.5, uz0 + 8.3, oakM);
    addCeil(6, 6.6, 5.5, 3.45, uz0 + 8.3);
    wseg(6, 3.4, 0.3, 5.5, 1.7, uz0 + 11.6, wallM);     // rear
    wseg(0.3, 3.4, 6.6, 8.4, 1.7, uz0 + 8.3, wallM);    // east
    wseg(0.3, 3.4, 6.6, 2.6, 1.7, uz0 + 8.3, wallM);    // west
    wseg(2.3, 3.4, 0.3, 3.75, 1.7, uz0 + 5.0, wallM);   // front west of opening
    wseg(2.3, 3.4, 0.3, 7.25, 1.7, uz0 + 5.0, wallM);   // front east of opening
    // two twin beds against the side walls — one space, one dinosaurs
    for (const [bx2, bz2, bc, ry] of [[3.3, uz0 + 9.0, 0x2a4a6a, Math.PI / 2], [7.7, uz0 + 9.0, 0x3a6a4a, -Math.PI / 2]]) {
      box(1.0, 0.45, 2.0, 0xe8e4dc, bx2, 0.23, bz2, IN);
      box(0.9, 0.12, 1.5, bc, bx2, 0.5, bz2 + 0.1, IN);
      box(0.9, 0.3, 0.5, 0xf0ece0, bx2, 0.55, bz2 + 0.85, IN);
      box(1.0, 0.55, 0.1, 0x8a6a48, bx2, 0.3, bz2 + 1.0, IN);
      wall(bx2 - 0.55, bx2 + 0.55, bz2 - 1.05, bz2 + 1.05);
    }
    // plush crowd on the beds
    ball(0.14, 0x8a6a48, 3.3, 0.62, uz0 + 8.3, IN);      // bear body
    ball(0.1, 0x8a6a48, 3.3, 0.78, uz0 + 8.3, IN);       // bear head
    ball(0.12, 0xf0e8e0, 7.7, 0.6, uz0 + 8.4, IN);       // bunny body
    ball(0.09, 0xf0e8e0, 7.7, 0.76, uz0 + 8.4, IN);
    box(0.04, 0.14, 0.02, 0xf0e8e0, 7.64, 0.88, uz0 + 8.4, IN);  // bunny ears
    box(0.04, 0.14, 0.02, 0xf0e8e0, 7.76, 0.88, uz0 + 8.4, IN);
    // toy shelf with books + bins
    box(1.6, 1.1, 0.35, 0x8a6a48, 5.5, 0.55, uz0 + 11.3, IN);
    for (let sh = 0; sh < 3; sh++) box(1.5, 0.03, 0.32, 0x6a4a2e, 5.5, 0.3 + sh * 0.35, uz0 + 11.3, IN);
    for (let bk = 0; bk < 8; bk++) box(0.05, 0.22, 0.16, [0xc02828, 0x2a6a3a, 0xc8a038, 0x3a5a8a][bk % 4], 4.95 + bk * 0.09, 0.72, uz0 + 11.04, IN);
    box(0.35, 0.22, 0.28, 0xc02828, 6.15, 0.46, uz0 + 11.02, IN);   // toy bins
    box(0.35, 0.22, 0.28, 0x2a6a3a, 5.7, 0.46, uz0 + 11.02, IN);
    wall(4.6, 6.4, uz0 + 11.05, uz0 + 11.55);
    // kids drawings taped to the wall — crayon houses + families
    for (const [drx, dry] of [[3.0, 1.6], [4.0, 1.75], [7.2, 1.65]]) {
      box(0.28, 0.36, 0.02, 0xf6f4ee, drx, dry, uz0 + 11.44, IN);
      box(0.1, 0.1, 0.01, [0xc02828, 0x2a6a3a, 0xc8a038][Math.floor(drx) % 3], drx, dry - 0.04, uz0 + 11.42, IN);
    }
    // glow stars on the ceiling
    for (let st = 0; st < 12; st++) {
      ball(0.025, 0xd0e8c0, 3.2 + Math.random() * 4.6, 3.36, uz0 + 5.8 + Math.random() * 5.2, IN);
    }
    // little tree with candy canes — of course the kids have their own
    const ktree = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.3, 8), mat(0x1e4a26));
    ktree.position.set(5.3, 1.0, uz0 + 6.3);
    IN.add(ktree);
    box(0.16, 0.5, 0.16, 0x6a4a2e, 5.3, 0.25, uz0 + 6.3, IN);
    for (let cc = 0; cc < 5; cc++) {
      const ca2 = cc * 1.25;
      ball(0.04, cc % 2 ? 0xc02828 : 0xf0f0f0, 5.3 + Math.cos(ca2) * 0.32, 0.85 + cc * 0.1, uz0 + 6.3 + Math.sin(ca2) * 0.32, IN);
    }
    ball(0.05, 0xffe0a0, 5.3, 1.75, uz0 + 6.3, IN);
    wall(5.0, 5.6, uz0 + 6.0, uz0 + 6.6);
    // rug + moonlit window
    box(2.4, 0.02, 1.8, 0x4a6a8a, 5.5, 0.015, uz0 + 8.6, IN);
    box(1.2, 1.4, 0.08, 0xf2f2ee, 5.5, 1.9, uz0 + 11.5, IN);
    box(1.0, 1.2, 0.06, 0x3a5a7a, 5.5, 1.9, uz0 + 11.46, IN).material = new THREE.MeshStandardMaterial({ color: 0x3a5a7a, emissive: 0x1a2a44, emissiveIntensity: 1.0, roughness: 0.1 });
    // warm light
    const kl = new THREE.PointLight(0xffe0b0, 4, 7);
    kl.position.set(5.5, 2.6, uz0 + 8.3);
    IN.add(kl);
    interactions.add({
      pos: new THREE.Vector3(5.5, 0, uz0 + 7.5), radius: 2.2, label: 'The kids\' room',
      once: false,
      action: async () => {
        sfxChime();
        showObjective('two little beds, a plush crowd, glow stars — empty tonight, the kids are at grandma\'s. wait — behind the toy shelf: THE GOOD PRESENTS. wrapped perfectly. these are jocelin\'s, mikey has never wrapped anything in his life.', 4600);
      },
    });
  }

  // mistletoe in the foyer arch — the gag
  {
    ball(0.09, 0x2a6a3a, -2, 2.45, 4.8, IN);
    ball(0.04, 0xf0f0f0, -2.05, 2.5, 4.82, IN);
    interactions.add({
      pos: new THREE.Vector3(-2, 0, 4.8), radius: 1.0, label: 'The mistletoe',
      action: async () => {
        sfxChime();
        showObjective('🌿 mistletoe. you look around. kylie whistles innocently at the horse painting.', 3200);
      },
    });
  }


  // ============================================================
  // BASEMENT — the real plan's lower level: big open rec room,
  // bar, and the 22x30 family room converted to THE GOLF SIMULATOR.
  // physically at z 52..72 (teleport access), fully boxed in.
  // ============================================================
  let simBallMesh = null;
  const BSMT = new THREE.Group();
  scene.add(BSMT);
  const bz0 = 52; // basement origin z
  {
    const carpetM = new THREE.MeshStandardMaterial({ map: carpet('#5a4a3a', 8, 8), roughness: 0.95 });
    // floor — warm basement carpet
    const bf = new THREE.Mesh(new THREE.BoxGeometry(22, 0.1, 20), carpetM);
    bf.position.set(0.5, 0, bz0 + 10);
    BSMT.add(bf);
    // ceiling — finished basement, recessed lights
    box(22, 0.1, 20, 0xe8e4dc, 0.5, 3.35, bz0 + 10, BSMT);
    // walls — warm white
    const bwM = mat(0xdfd8cc);
    box(22, 3.4, 0.15, bwM, 0.5, 1.7, bz0 + 0.07, BSMT);   // north
    box(22, 3.4, 0.15, bwM, 0.5, 1.7, bz0 + 19.93, BSMT);  // south
    box(0.15, 3.4, 20, bwM, -10.4, 1.7, bz0 + 10, BSMT);   // west
    box(0.15, 3.4, 20, bwM, 11.4, 1.7, bz0 + 10, BSMT);    // east
    wall(-10.5, 11.5, bz0 - 0.2, bz0 + 0.3);
    wall(-10.5, 11.5, bz0 + 19.7, bz0 + 20.2);
    wall(-10.6, -10.2, bz0, bz0 + 20);
    wall(10.2 + 1.2, 11.6, bz0, bz0 + 20);
    // recessed ceiling lights — warm grid
    for (const [lx, lz2] of [[-6, bz0+4], [0, bz0+4], [6, bz0+4], [-6, bz0+10], [0, bz0+10], [6, bz0+10], [-6, bz0+16], [0, bz0+16], [6, bz0+16]]) {
      cyl(0.09, 0.09, 0.03, 0xd8d4cc, lx, 3.29, lz2, BSMT, 10);
      ball(0.05, 0xfff0d0, lx, 3.27, lz2, BSMT);
    }
    // finish pass — chair rail + wainscot warmth so walls don't read bare
    box(22, 0.06, 0.05, 0xb0a490, 0.5, 1.05, bz0 + 0.16, BSMT);
    box(22, 0.06, 0.05, 0xb0a490, 0.5, 1.05, bz0 + 19.84, BSMT);
    box(0.05, 0.06, 20, 0xb0a490, -10.32, 1.05, bz0 + 10, BSMT);
    box(0.05, 0.06, 20, 0xb0a490, 11.32, 1.05, bz0 + 10, BSMT);
    // acoustic panels flanking the sim screen — dark green tile grid like real sim rooms
    for (let ap = 0; ap < 6; ap++) {
      box(0.55, 0.55, 0.06, 0x2a4034, 1.2 + (ap % 3) * 0.65, 2.4 + Math.floor(ap / 3) * 0.65, bz0 + 0.2, BSMT);
      box(0.55, 0.55, 0.06, 0x2a4034, 6.6 + (ap % 3) * 0.65, 2.4 + Math.floor(ap / 3) * 0.65, bz0 + 0.2, BSMT);
    }
    // framed golf prints on the east wall — course photography
    for (const [gy, gz] of [[1.9, bz0 + 5], [1.9, bz0 + 8], [1.9, bz0 + 11]]) {
      box(0.05, 0.7, 0.9, 0x3a2c1e, 11.28, gy, gz, BSMT);
      box(0.04, 0.56, 0.76, 0x7ab0d8, 11.26, gy, gz, BSMT);
      box(0.03, 0.2, 0.76, 0x4a8a3a, 11.25, gy - 0.18, gz, BSMT);
    }
    const bl1 = new THREE.PointLight(0xffe8c8, 11, 14);
    bl1.position.set(0.5, 2.9, bz0 + 10);
    BSMT.add(bl1);
    const bl2 = new THREE.PointLight(0xffe0b8, 7, 10);
    bl2.position.set(5.5, 2.8, bz0 + 6);
    BSMT.add(bl2);

    // ============ THE GOLF SIMULATOR — east half ============
    // big impact screen on the north wall — virtual range projected
    const simT = ctex(512, 288, (x) => {
      // dusk range — green fairway fading to dark treeline
      const grd = x.createLinearGradient(0, 0, 0, 288);
      grd.addColorStop(0, '#1a2a4a'); grd.addColorStop(0.45, '#2a3a30'); grd.addColorStop(0.55, '#1e4a22'); grd.addColorStop(1, '#2a6a2a');
      x.fillStyle = grd; x.fillRect(0, 0, 512, 288);
      // fairway stripes
      x.fillStyle = 'rgba(60,140,60,0.5)';
      for (let st = 0; st < 4; st++) x.fillRect(60 + st * 100, 155, 55, 133);
      // treeline silhouettes
      x.fillStyle = '#0e1e14';
      for (let tr = 0; tr < 14; tr++) { x.beginPath(); x.arc(20 + tr * 38, 142 - (tr % 3) * 8, 18 + (tr % 4) * 5, 0, 7); x.fill(); }
      // range targets with yardage
      for (const [tx, ty, yd] of [[140, 200, '100'], [260, 175, '150'], [390, 158, '200'], [300, 143, '250']]) {
        x.fillStyle = '#e8e8e8'; x.beginPath(); x.arc(tx, ty, 9, 0, 7); x.fill();
        x.fillStyle = '#c02828'; x.beginPath(); x.arc(tx, ty, 5, 0, 7); x.fill();
        x.fillStyle = '#f4f4f4'; x.font = 'bold 12px Arial'; x.textAlign = 'center';
        x.fillText(yd, tx, ty - 14);
      }
      // flag on the 250
      x.strokeStyle = '#e8e8e8'; x.lineWidth = 2;
      x.beginPath(); x.moveTo(300, 143); x.lineTo(300, 118); x.stroke();
      x.fillStyle = '#e04040'; x.beginPath(); x.moveTo(300, 118); x.lineTo(316, 123); x.lineTo(300, 128); x.fill();
      x.fillStyle = '#ffd663'; x.font = 'bold 15px Arial'; x.textAlign = 'left';
      x.fillText('BENSIMON GOLF CLUB — SIM v2', 12, 22);
    });
    const simScreen = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 4.05), new THREE.MeshBasicMaterial({ map: simT }));
    simScreen.position.set(4.5, 1.7, bz0 + 0.35);
    BSMT.add(simScreen);
    // black net frame around the screen
    box(7.8, 0.15, 0.3, 0x0c0c0c, 4.5, 3.85, bz0 + 0.4, BSMT);
    box(0.15, 4.4, 0.3, 0x0c0c0c, 0.6, 1.9, bz0 + 0.4, BSMT);
    box(0.15, 4.4, 0.3, 0x0c0c0c, 8.4, 1.9, bz0 + 0.4, BSMT);
    // side nets
    box(0.08, 2.6, 5.5, 0x1a1a1e, 0.8, 1.3, bz0 + 3.2, BSMT).material = new THREE.MeshStandardMaterial({ color: 0x1a1a1e, transparent: true, opacity: 0.55 });
    box(0.08, 2.6, 5.5, 0x1a1a1e, 8.2, 1.3, bz0 + 3.2, BSMT).material = new THREE.MeshStandardMaterial({ color: 0x1a1a1e, transparent: true, opacity: 0.55 });
    wall(0.5, 8.5, bz0 + 0.1, bz0 + 0.8);  // screen backstop
    wall(0.4, 1.0, bz0 + 0.8, bz0 + 6);
    wall(8.0, 8.6, bz0 + 0.8, bz0 + 6);
    // hitting mat — green strip with tee + ball
    box(1.6, 0.04, 1.1, 0x2a6a32, 4.5, 0.03, bz0 + 5.6, BSMT);
    box(1.7, 0.02, 0.06, 0x1a4a22, 4.5, 0.04, bz0 + 5.05, BSMT);
    cyl(0.008, 0.012, 0.06, 0xe8e8e8, 4.5, 0.08, bz0 + 5.5, BSMT, 6);
    simBallMesh = ball(0.035, 0xf4f4f4, 4.5, 0.12, bz0 + 5.5, BSMT);
    // projector on the ceiling
    box(0.4, 0.15, 0.3, 0x2a2a30, 4.5, 2.55, bz0 + 3.4, BSMT);
    // a driver leaning on the mat + spare balls in a basket
    cyl(0.012, 0.012, 1.05, 0x8a8a92, 5.35, 0.5, bz0 + 5.9, BSMT, 6).rotation.z = 0.35;
    ball(0.09, 0x5a3a22, 3.6, 0.09, bz0 + 6.1, BSMT);
    for (let bi3 = 0; bi3 < 4; bi3++) ball(0.03, 0xf4f4f4, 3.55 + (bi3 % 2) * 0.09, 0.16, bz0 + 6.05 + Math.floor(bi3 / 2) * 0.08, BSMT);

    // ============ REC ROOM — west half: bar + lounge ============
    // bar along the west wall — wood top, stools, string lights
    box(0.7, 1.05, 5.5, 0x4a2e1a, -9.6, 0.52, bz0 + 8, BSMT);
    box(0.85, 0.06, 5.7, 0x6a4426, -9.55, 1.08, bz0 + 8, BSMT);
    wall(-10.1, -9.1, bz0 + 5.1, bz0 + 10.9);
    for (const stz of [bz0 + 6, bz0 + 8, bz0 + 10]) {
      cyl(0.16, 0.16, 0.08, 0x2a2a30, -8.6, 0.62, stz, BSMT, 10);
      cyl(0.03, 0.03, 0.6, 0x1a1a1a, -8.6, 0.3, stz, BSMT, 6);
    }
    // bottles + mirror behind the bar
    box(0.06, 1.0, 4.5, 0x8a9aa8, -10.3, 1.7, bz0 + 8, BSMT);
    for (let bb2 = 0; bb2 < 8; bb2++) {
      cyl(0.04, 0.04, 0.28, [0x6a8a3a, 0x8a5a2a, 0x4a6a8a, 0x7a2a2a][bb2 % 4], -10.15, 1.35 + (bb2 % 2) * 0.5, bz0 + 6.2 + bb2 * 0.5, BSMT, 6);
    }
    // string lights across the ceiling — party overflow energy
    for (let sl = 0; sl < 20; sl++) {
      const sx = -9 + sl * 0.95;
      const sy = 2.55 - Math.sin((sl % 5) / 5 * Math.PI) * 0.15;
      ball(0.03, sl % 2 ? 0xffc060 : 0xffe8a0, sx, sy, bz0 + 13, BSMT);
    }
    // comfy sectional facing a big TV — south-west corner
    box(3.2, 0.5, 1.1, 0x5a5a62, -6.5, 0.35, bz0 + 17.5, BSMT);
    box(3.2, 0.55, 0.25, 0x5a5a62, -6.5, 0.75, bz0 + 18.0, BSMT);
    wall(-8.2, -4.8, bz0 + 16.9, bz0 + 18.2);
    box(0.08, 1.0, 1.8, 0x0a0a0c, -10.28, 1.6, bz0 + 14, BSMT);
    // bathroom + storage doors — south wall, visual with frames
    for (const [dx2, lbl] of [[2.5, 0], [4.5, 0]]) {
      box(0.9, 2.05, 0.08, 0xf0f0ec, dx2, 1.02, bz0 + 19.85, BSMT);
      box(0.06, 0.06, 0.1, 0xc8a038, dx2 + 0.32, 1.0, bz0 + 19.8, BSMT);
    }
    // stairs visual — descending stair in the NE corner behind a half wall
    box(1.2, 2.2, 0.1, bwM, 9.8, 1.1, bz0 + 16.5, BSMT);
    for (let stp = 0; stp < 6; stp++) {
      box(1.0, 0.16, 0.28, 0x6a5a48, 9.8, 0.15 + stp * 0.16, bz0 + 18.5 - stp * 0.3, BSMT);
    }
    wall(9.1, 10.5, bz0 + 15.8, bz0 + 19.6);
    // warm light at the stair base
    const bl3 = new THREE.PointLight(0xffe0b0, 3, 4);
    bl3.position.set(9.6, 1.8, bz0 + 17.5);
    BSMT.add(bl3);
  }

  // basement access — the stair door in the foyer rear strip, by the main staircase
  interactions.add({
    pos: new THREE.Vector3(3.9, 0, 2.9), radius: 2.0, label: 'Head downstairs',
    action: async () => {
      sfxChime();
      hero.group.position.set(7.6, 0, bz0 + 15.0);
      hero.group.rotation.y = -Math.PI / 2 - 0.6;
      showObjective('the lower level — rec room, bar… and is that a GOLF SIMULATOR?', 3500);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(9.6, 0, bz0 + 17.6), radius: 1.8, label: 'Back upstairs',
    action: async () => {
      sfxChime();
      hero.group.position.set(2.5, 0, 5.9);
      hero.group.rotation.y = Math.PI;
    },
  });

  // ============ THE GOLF MINIGAME ============
  // one-button timing, three balls a round, best drive tracked.
  const golf = { best: 0, round: [], busy: false };
  const golfUI = document.createElement('div');
  golfUI.style.cssText = 'position:fixed;left:50%;bottom:18%;transform:translateX(-50%);z-index:70;display:none;width:min(340px,86vw);font-family:Georgia,serif;text-align:center;pointer-events:none';
  document.body.appendChild(golfUI);
  function golfMeter(label, color) {
    golfUI.innerHTML = '<div style="color:#ffe9c0;font-size:15px;text-shadow:0 1px 3px #000;margin-bottom:6px">' + label + '</div>' +
      '<div style="height:22px;border-radius:11px;background:rgba(10,10,16,.72);border:2px solid ' + color + ';overflow:hidden;position:relative">' +
      '<div id="golfbar" style="position:absolute;top:0;bottom:0;width:14px;background:' + color + ';border-radius:8px;box-shadow:0 0 10px ' + color + '"></div></div>';
    golfUI.style.display = 'block';
    const barEl = golfUI.querySelector('#golfbar');
    const trackW = golfUI.querySelector('div:nth-child(2)');
    return { barEl, trackW };
  }
  async function swingMeter(label, color, hz) {
    // oscillating cursor — player taps E / the action button to lock.
    return await new Promise((resolve) => {
      const { barEl, trackW } = golfMeter(label, color);
      let dir = 1, pos = 0, last = performance.now();
      let done = false;
      const tick = () => {
        if (done) return;
        const now = performance.now();
        const dtms = now - last; last = now;
        pos += dir * dtms * 0.001 * hz;
        if (pos > 1) { pos = 1; dir = -1; }
        if (pos < 0) { pos = 0; dir = 1; }
        const wpx = trackW.clientWidth - 14;
        barEl.style.left = (pos * wpx) + 'px';
        if (window.__golfLock) {
          window.__golfLock = false;
          done = true;
          golfUI.style.display = 'none';
          if (window.__golfCleanup) window.__golfCleanup();
          resolve(pos);
          return;
        }
        requestAnimationFrame(tick);
      };
      const lock = () => { window.__golfLock = true; };
      const keyH = (e) => { if (e.key.toLowerCase() === 'e' || e.key === ' ') { lock(); e.stopPropagation(); } };
      const actBtn = document.getElementById('action-button');
      window.addEventListener('keydown', keyH, true);
      if (actBtn) {
        actBtn.addEventListener('click', lock, true);
        actBtn.addEventListener('touchstart', lock, true);
      }
      const cleanup2 = () => {
        window.removeEventListener('keydown', keyH, true);
        if (actBtn) {
          actBtn.removeEventListener('click', lock, true);
          actBtn.removeEventListener('touchstart', lock, true);
        }
      };
      window.__golfCleanup = cleanup2;
      requestAnimationFrame(tick);
    });
  }
  interactions.add({
    pos: new THREE.Vector3(4.5, 0, bz0 + 5.6), radius: 2.0, label: 'Hit a few drives',
    once: false,
    action: async () => {
      if (golf.busy) return;
      golf.busy = true;
      player.frozen = true;
      golf.round = [];
      // square up to the screen and pull the camera in behind — you watch every drive fly
      hero.group.position.set(4.5, 0, bz0 + 5.6);
      hero.group.rotation.y = Math.PI;
      window.__playerFacing = Math.PI;
      followCam.yaw = 0;
      followCam.pitch = 0.12;
      showObjective('mikey materializes at the bottom of the stairs — he has a sixth sense for the sim warming up.', 3000);
      await new Promise((r) => setTimeout(r, 1800));
      for (let shot = 0; shot < 3; shot++) {
        showObjective(`drive ${shot + 1} of 3 — tap E once to lock POWER, again to lock AIM`, 1800);
        await new Promise((r) => setTimeout(r, 1300));
        const power = await swingMeter('POWER — tap E at the top!', '#ffd663', 0.9);
        sfxChime();
        const aim = await swingMeter('AIM — tap E in the middle!', '#6ac0ff', 1.25);
        // distance: power drives it, aim accuracy sweet-spot near center
        const accuracy = 1 - Math.abs(aim - 0.5) * 2; // 1 at center
        const dist = Math.round(power * 285 * (0.55 + 0.45 * accuracy) + Math.random() * 8);
        golf.round.push(dist);
        // animate the ball flight — arc toward the screen
        const t0 = performance.now();
        const sx = 4.5, sz = bz0 + 5.5;
        const peak = 1.2 + power * 1.6;
        const drift = (aim - 0.5) * 6;
        while (performance.now() - t0 < 900) {
          const k = (performance.now() - t0) / 900;
          simBallMesh.position.set(sx + drift * k, 0.12 + Math.sin(k * Math.PI) * peak, sz - k * 4.9);
          await new Promise((r) => requestAnimationFrame(r));
        }
        simBallMesh.position.set(sx, 0.12, sz);
        if (dist > golf.best) golf.best = dist;
        const grade = dist > 240 ? ' crushed it' : dist > 190 ? ' a rip' : dist > 130 ? ' decent' : ' a wobbler';
        showObjective(`🏌️ ${dist} yards —${grade}!` + (shot === 2 ? ` best today: ${golf.best}` : ''), 1900);
        await new Promise((r) => setTimeout(r, 900));
      }
      const total = Math.max(...golf.round);
      await dialogue.play([
        { speaker: 'Mikey', text: total > 240 ? `${total} yards?! Okay — OKAY. Kids-with-grandma night and I just watched that with my own eyes. The simulator does not lie. Actually it lies a little. But not THAT much.` : total > 170 ? `${total}. Respectable! Very respectable. You know who else hits ${total}? Me — on my BEST day, with a tailwind, in the simulation.` : `Hey — the sim is a harsh critic. First swing in months is always a wobbler. Again — go again, the bucket is bottomless, that is the beauty of fake golf.` },
      ]);
      player.frozen = false;
      golf.busy = false;
    },
  });

  setObjective('the bensimon casa — christmas party! walk up the circular drive and say hi to mikey.');
  guide.setTarget(1.5, 4);


  // ============================================================
  // mobile perf: hundreds of static micro-spheres (garland lights, ornaments, candle
  // flames, string bulbs) each cost a draw call — merge them into one mesh per material.
  // world z < 40 only: the basement sim ball and everything runtime stays dynamic.
  {
    scene.updateMatrixWorld(true);
    const buckets = new Map();
    const kill = [];
    const nearInter = (wx, wz) => interactions.items ? interactions.items.some((it) => it.pos && Math.hypot(it.pos.x - wx, it.pos.z - wz) < 1.3) : false;
    for (const root of [ex, IN]) {
      root.traverse((o) => {
        if (!o.isMesh || !o.geometry) return;
        for (let a = o.parent; a; a = a.parent) if (a === window.__treeRef) return;
        const gt = o.geometry.type;
        if (gt !== 'SphereGeometry' && gt !== 'BoxGeometry' && gt !== 'CylinderGeometry') return;
        const prm = o.geometry.parameters;
        if (gt === 'SphereGeometry' && prm.radius > 0.12) return;
        if (gt === 'BoxGeometry' && (prm.width > 0.55 || prm.height > 0.55 || prm.depth > 0.55)) return;
        if (gt === 'CylinderGeometry' && ((prm.radiusTop || prm.radiusBottom) > 0.15 || prm.height > 0.6)) return;
        const wp2 = new THREE.Vector3();
        o.getWorldPosition(wp2);
        if (wp2.z >= 40) return;
        if (gt !== 'SphereGeometry' && nearInter(wp2.x, wp2.z)) return;
        const m = o.material;
        const key = [m.type, m.color && m.color.getHex(), m.emissive && m.emissive.getHex(), m.emissiveIntensity, m.transparent, m.opacity].join('|');
        if (!buckets.has(key)) buckets.set(key, { mat: m, geos: [] });
        buckets.get(key).geos.push(o.geometry.clone().applyMatrix4(o.matrixWorld));
        kill.push(o);
      });
    }
    for (const o of kill) o.parent && o.parent.remove(o);
    for (const { mat: m2, geos } of buckets.values()) {
      const merged = new THREE.Mesh(mergeGeometries(geos, false), m2);
      merged.frustumCulled = false;
      scene.add(merged);
    }
    window.__mergedSpheres = kill.length;
  }

  return {
    update(dt) {
      window.__sceneHooks = { interactions, player, christian: hero, self: this, ex, IN, cam: camera, followCam, guide, scene };
      // mobile perf: lights only burn gpu when the player is in their part of the house —
      // three.js evaluates every visible light in every fragment, so zoning is the big win.
      // rooms are walled off from each other; emissive glows (fire, candles, tv) carry
      // the look of rooms seen through doorways even with their real lights off.
      if (!this._zoneLights) {
        this._zoneLights = { basement: [], upstairs: [], north: [], south: [], ext: [], terrace: [], suite: [], heroN: [], heroS: [] };
        const wp = new THREE.Vector3();
        scene.traverse((o) => {
          if (!o.isPointLight) return;
          o.getWorldPosition(wp);
          if (wp.z > 40 && wp.z < 100) this._zoneLights.basement.push(o);
          else if (wp.z >= 100) this._zoneLights.upstairs.push(o);
          else if (wp.x > 14.2 && wp.z > 1 && wp.z < 8.4) this._zoneLights.suite.push(o);
          else if (wp.z <= -10.4) this._zoneLights.terrace.push(o);
          else if (wp.z >= 8.5) this._zoneLights.ext.push(o);
          else if (wp.z >= 2) (Math.hypot(wp.x - 6.8, wp.z - 5) < 3 || (wp.y > 2 && Math.hypot(wp.x - 1, wp.z - 5) < 3) ? this._zoneLights.heroN.push(o) : this._zoneLights.north.push(o));
          else (Math.hypot(wp.x + 12.5, wp.z + 4) < 3 || Math.hypot(wp.x - 0, wp.z + 5) < 3 ? this._zoneLights.heroS.push(o) : this._zoneLights.south.push(o));
        });
      }
      {
        const px2 = hero.group.position.x, pz2 = hero.group.position.z;
        const inB = pz2 > 40 && pz2 < 100, inU = pz2 >= 100;
        const inN = !inB && !inU && pz2 > 2 && pz2 < 8.5 && px2 < 14.5;
        const inS = !inB && !inU && pz2 <= 2 && pz2 > -10.4;
        const inT = !inB && !inU && pz2 <= -10.4;
        const inSuite = !inB && !inU && px2 > 13.8 && pz2 > 1 && pz2 < 8.4;
        const inDining = inN && px2 > 5;
        const out = !inB && !inU && !inN && !inS && !inT;
        for (const l of this._zoneLights.basement) l.visible = inB;
        for (const l of this._zoneLights.upstairs) l.visible = inU;
        for (const l of this._zoneLights.north) l.visible = inN;
        for (const l of this._zoneLights.south) l.visible = inS || inT;
        for (const l of this._zoneLights.ext) l.visible = out || inN;
        for (const l of this._zoneLights.terrace) l.visible = inT || inS;
        for (const l of this._zoneLights.suite) l.visible = inSuite || inDining;
        for (const l of this._zoneLights.heroN) l.visible = inN || inS;
        for (const l of this._zoneLights.heroS) l.visible = inN || inS || inT;
      }
      // per-room camera zones
      {
        const px = hero.group.position.x, pz = hero.group.position.z;
        let zone = 'out';
        if (pz < 8.5 && pz > 2 && px > -13 && px < 14.5) {
          if (px < -2) zone = 'living';
          else if (px < 5) zone = 'foyer';
          else zone = 'dining';
        } else if (pz <= 2 && pz > -10.4 && px > -13.4 && px < 14.4) {
          if (px < -4) zone = 'family';
          else if (px < 4) zone = 'kitchen';
          else zone = 'sunroom';
        } else if (pz <= -10.4) zone = 'terrace';
        if (pz > 40) zone = 'basement';
        if (px > 14.2 && pz > 1 && pz < 8.4) zone = 'suite';
        if (pz > 100) zone = 'upstairs';
        if (zone !== this._camZone) {
          this._camZone = zone;
          const Z = {
            living: [-12.8, -2.2, 2.2, 7.8],
            foyer: [-2.2, 5.2, 2.2, 7.8],
            dining: [5.2, 13.8, 2.2, 7.8],
            suite: [14.4, 21.3, 1.3, 7.9],
            upstairs: [-8.6, 8.6, 109.5, 121.9],
            family: [-12.8, -4.2, -9.8, 1.9],
            kitchen: [-3.9, 3.9, -9.8, 1.9],
            sunroom: [4.2, 13.7, -9.8, 1.9],
            terrace: [-20, 20, -33, -10],
            basement: [-10.2, 11.2, 52.5, 71.8],
            out: [-25, 25, -40, 32],
          }[zone];
          const tall = zone === 'foyer' || zone === 'family';
          followCam.setRoom(Z[0], Z[1], Z[2], Z[3], zone === 'out' || zone === 'terrace' ? 7 : tall ? 6.5 : 2.9);
          try {
            if (window.__music && window.__music.scene !== 'bendavid') window.__music.play('bendavid');
          } catch {}
        }
      }
      player.update(dt);
      followCam.update(dt, hero.group.position);
      pickups.update(dt, hero.group.position);
      guide.update(dt, hero.group.position);
      const t = performance.now() / 1000;
      // idle animations — living party
      carmenP.animateIdle(t + 0.5);
      hectorP.animateIdle(t + 1.5);
      stacyP.animateIdle(t + 0.3);
      oliviaP.animateIdle(t + 0.8);
      kylieP.animateIdle(t + 1.2);
      treP.animateIdle(t + 0.6);
      // snow drift
      {
        const pos = snow.geometry.attributes.position;
        for (let i = 0; i < snowCount; i++) {
          let y = pos.array[i * 3 + 1] - dt * 1.2;
          if (y < 0) y = 14;
          pos.array[i * 3 + 1] = y;
          pos.array[i * 3] += Math.sin(t + i) * dt * 0.25;
        }
        pos.needsUpdate = true;
      }
      // tree light twinkle
      if (window.__treeRef && Math.floor(t * 3) % 2 === 0) {
        window.__treeRef.rotation.y += dt * 0.03;
      }
      const nearI = interactions.nearest(hero.group.position);
      const promptEl = document.getElementById('interact-prompt');
      if (nearI && !player.frozen) {
        promptEl.textContent = ('ontouchstart' in window ? 'tap — ' : 'E — ') + nearI.label;
        promptEl.classList.remove('hidden');
      } else if (promptEl) promptEl.classList.add('hidden');
      if (input.consumeInteract() && nearI && !player.frozen) nearI.action();
    },
  };
}
