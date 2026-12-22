import * as THREE from 'three';
import { sfxChime, positionalLoop } from '../engine/sfx.js';
import { makePerson, playerIdentity } from '../engine/character.js';
import { FollowCam, PlayerController, Interactions, showObjective, setObjective, choice, GuideMarker, Pickups, phoneOverlay, phoneText } from '../engine/core.js';
import { woodFloor, carpet, brickWall } from '../engine/textures.js';

// stacyhouse part 2 — rooms, basement, NPCs, minigames, the loop.
// part 1 (stacyhouse.js) builds the exterior + foyer shell, then hands off here.

const mat = (c) => new THREE.MeshLambertMaterial({ color: c });
function box(w, h, d, m, x, y, z, parent) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof m === 'number' ? mat(m) : m);
  b.position.set(x, y, z);
  parent.add(b);
  return b;
}
function cyl(r1, r2, h, m, x, y, z, parent, seg = 10) {
  const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), typeof m === 'number' ? mat(m) : m);
  c.position.set(x, y, z);
  parent.add(c);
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

export function buildRest(game, env, shell) {
  const { scene, camera, input, dialogue, faces } = env;
  const { IN, ex, bounds, wall, zz, Z0, hardM } = shell;

  // ceilings — interior rooms must not show sky. high vault over the foyer,
  // flat ceilings elsewhere. warm white, slight sheen.
  const ceilM = mat(0xf0ece0);
  const addCeil = (w, d, x, y, z) => { const c = new THREE.Mesh(new THREE.BoxGeometry(w, 0.15, d), ceilM); c.position.set(x, y, z); scene.add(c); };
  addCeil(11.5, 11.5, 0, 7.0, zz(-1));       // foyer — two-story vault
  addCeil(9.6, 9.2, -9, 3.45, zz(-2));       // kitchen
  addCeil(11.6, 9.2, 10, 3.45, zz(-2));      // east wing living/family
  addCeil(7.6, 9.2, 18.9, 3.45, zz(-2));     // sunroom
  addCeil(7.6, 8.6, -16, 3.45, 200);          // stacy's room

  let hero = makePerson({ ...playerIdentity(faces), photo: faces[localStorage.getItem('cp-character') || 'christian'] || faces.christian });
  hero.group.position.set(0, 0, 13.5); // spawn on the front walkway facing the house
  hero.group.rotation.y = Math.PI; // face the house (-z)... person faces +z by default; PI turns toward house
  scene.add(hero.group);

  const interactions = new Interactions(scene);
  const pickups = new Pickups(scene);
  const guide = new GuideMarker(scene);
  const player = new PlayerController(hero, input, bounds);
  const followCam = new FollowCam(camera);
  followCam.setRoom(-18, 18, -8, 17);
  followCam.snap(hero.group.position, hero.group.rotation.y);

  // =============== KITCHEN (west wing) — maple cabinets, terracotta tile ===============
  const terraT = ctex(128, 128, (x) => {
    // square terracotta TILES with strong pale grout — reads as kitchen tile,
    // not wood planks (the plank-like look was confusing at doorways)
    x.fillStyle = '#c8b49a'; x.fillRect(0, 0, 128, 128); // grout base
    for (const [tx, ty] of [[0, 0], [64, 0], [0, 64], [64, 64]]) {
      x.fillStyle = '#a4603a';
      x.fillRect(tx + 3, ty + 3, 58, 58);
      x.fillStyle = 'rgba(255,255,255,0.06)';
      x.fillRect(tx + 8, ty + 8, 24, 24);
      x.fillStyle = 'rgba(0,0,0,0.08)';
      x.fillRect(tx + 30, ty + 34, 22, 18);
    }
  }, 4, 4);
  const terraM = new THREE.MeshStandardMaterial({ map: terraT, roughness: 0.6 });
  {
    const fl = new THREE.Mesh(new THREE.BoxGeometry(9, 0.2, 8.6), terraM);
    fl.position.set(-9, -0.09, zz(-2));
    fl.receiveShadow = true;
    IN.add(fl);
  }
  // kitchen walls
  box(9, 3.4, 0.3, 0xe4dcc8, -9, 1.7, zz(-6.2), IN);   // north
  box(9, 3.4, 0.3, 0xe4dcc8, -9, 1.7, zz(2.2), IN);    // south
  box(0.3, 3.4, 8.6, 0xe4dcc8, -13.35, 1.7, zz(-2), IN); // west outer
  wall(-13.5, -4.5, zz(-6.5), zz(-6.0));
  wall(-13.5, -4.5, zz(2.0), zz(2.5));
  wall(-13.6, -13.3, zz(-6.2), zz(2.2));
  // THE BASEMENT DOOR — a white paneled door in the kitchen's south wall, swung open
  // with warm light spilling up the stairs. Exactly how real colonials do it.
  {
    // door frame
    box(0.12, 2.3, 0.14, 0xf4f4f0, -10.1, 1.15, zz(2.1), IN);
    box(0.12, 2.3, 0.14, 0xf4f4f0, -9.0, 1.15, zz(2.1), IN);
    box(1.25, 0.12, 0.14, 0xf4f4f0, -9.55, 2.32, zz(2.1), IN);
    // dark opening behind the frame — the stairwell beyond
    box(1.05, 2.2, 0.1, 0x100c08, -9.55, 1.1, zz(2.18), IN);
    // descending steps just visible in the opening + warm light — reads as 'stairs down'
    const stdM = new THREE.MeshStandardMaterial({ color: 0x9a6238, roughness: 0.4 });
    for (let i = 0; i < 3; i++) box(0.9, 0.07, 0.24, stdM, -9.55, 0.5 - i * 0.35, zz(2.05) + i * 0.14, IN);
    const bdL = new THREE.PointLight(0xffd090, 3, 3.5);
    bdL.position.set(-9.55, 1.4, zz(1.6));
    IN.add(bdL);
    // the door itself — white panel swung OPEN against the wall
    const dr = new THREE.Group();
    box(0.05, 2.2, 0.95, 0xf6f6f2, 0, 1.1, 0.48, dr);
    box(0.06, 0.8, 0.7, 0xecece6, -0.035, 1.55, 0.48, dr);  // upper panel inset
    box(0.06, 0.7, 0.7, 0xecece6, -0.035, 0.55, 0.48, dr);  // lower panel inset
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), mat(0x8a6a3a));
    knob.position.set(0.05, 1.1, 0.85);
    dr.add(knob);
    dr.position.set(-10.05, 0, zz(2.0));
    dr.rotation.y = -2.2; // swung open into the kitchen
    IN.add(dr);
    // mark it unmistakably: a small sign
    // (the gold interaction sparkle already hovers here)
  }
  // maple cabinets along the north wall — light wood, black appliances
  const maple = mat(0xc8a468);
  const mapleD = mat(0xb89458);
  for (let i = 0; i < 5; i++) {
    box(1.5, 0.9, 0.55, i % 2 ? maple : mapleD, -12.4 + i * 1.6, 2.6, zz(-5.85), IN); // uppers
  }
  box(7.9, 0.08, 0.65, 0xe8e2d8, -9.2, 1.02, zz(-5.8), IN); // counter run
  for (let i = 0; i < 5; i++) {
    box(1.5, 0.85, 0.6, i % 2 ? mapleD : maple, -12.4 + i * 1.6, 0.55, zz(-5.85), IN); // lowers
  }
  // black built-in wall oven + microwave — the photo's black appliance stack
  box(0.9, 1.5, 0.6, 0x141414, -5.6, 1.15, zz(-5.85), IN);
  box(0.7, 0.5, 0.55, 0x1a1a1a, -5.6, 2.4, zz(-5.85), IN);
  box(0.5, 0.3, 0.02, 0x2a3a4a, -5.6, 2.4, zz(-5.5), IN); // microwave door sheen
  wall(-13.2, -4.9, zz(-6.2), zz(-5.4));
  // THE ISLAND — long maple island with cooktop, the photo's centerpiece
  {
    box(4.6, 0.9, 1.3, maple, -9.2, 0.45, zz(-2.6), IN);
    box(4.9, 0.07, 1.5, 0xece6da, -9.2, 0.95, zz(-2.6), IN); // white counter
    box(1.0, 0.03, 0.7, 0x1a1a1a, -10.4, 0.99, zz(-2.6), IN); // black glass cooktop
    for (const [bx, bz] of [[-10.6, -2.75], [-10.2, -2.45], [-10.6, -2.45], [-10.2, -2.75]]) {
      cyl(0.09, 0.09, 0.012, 0x0a0a0a, bx, 1.0, zz(bz), IN, 10);
    }
    // cabinet door faces on the island
    for (let i = 0; i < 4; i++) box(1.0, 0.7, 0.03, mapleD, -10.8 + i * 1.1, 0.45, zz(-1.94), IN);
    wall(-11.6, -6.8, zz(-3.3), zz(-1.9));
  }
  // recessed ceiling lights — the bright dots in the photo
  for (const [lx, lz] of [[-11, -4], [-9, -2], [-7, -4], [-11, 0], [-7, 0], [-9, 1]]) {
    const rl = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 10), new THREE.MeshBasicMaterial({ color: 0xfff4e0 }));
    rl.position.set(lx, 3.35, zz(lz));
    IN.add(rl);
  }
  const kl = new THREE.PointLight(0xfff0d8, 9, 10);
  kl.position.set(-9, 2.8, zz(-2));
  IN.add(kl);
  // right-hand (east) counter run — the photo's second counter wall
  {
    box(0.65, 0.08, 4.2, 0xe8e2d8, -4.75, 1.02, zz(-3.1), IN); // counter
    for (let i = 0; i < 3; i++) box(0.6, 0.85, 1.3, i % 2 ? maple : mapleD, -4.78, 0.55, zz(-4.6) + i * 1.45, IN); // lowers
    for (let i = 0; i < 2; i++) box(0.55, 0.9, 1.3, i % 2 ? mapleD : maple, -4.8, 2.6, zz(-4.2) + i * 1.45, IN);   // uppers
    // beige tile backsplash strip
    box(0.06, 0.6, 4.0, 0xcdbb9e, -4.98, 1.35, zz(-3.1), IN);
    // sink under the back-window side + faucet
    box(0.5, 0.06, 0.7, 0xb8bcc2, -4.75, 1.05, zz(-4.6), IN);
    cyl(0.025, 0.025, 0.35, 0x9aa0a8, -4.95, 1.25, zz(-4.6), IN, 8);
    // black fridge at the north end of the run (photo: black appliances)
    box(0.85, 1.9, 0.8, 0x161616, -4.85, 0.95, zz(-5.5), IN);
    wall(-5.15, -4.45, zz(-5.9), zz(-1.5));
  }
  // THE WINDOW over the sink — kitchen photo signature: bright window, view of green yard
  {
    box(2.4, 1.5, 0.08, 0xd8ecf4, -7.4, 1.9, zz(-6.28), IN); // glass sky glow
    for (const fx of [-8.55, -7.4, -6.25]) box(0.08, 1.6, 0.1, 0xf4f4f0, fx, 1.9, zz(-6.24), IN);
    box(2.5, 0.08, 0.1, 0xf4f4f0, -7.4, 2.68, zz(-6.24), IN);
    box(2.5, 0.08, 0.1, 0xf4f4f0, -7.4, 1.12, zz(-6.24), IN);
    box(0.05, 1.4, 0.06, 0xf4f4f0, -7.4, 1.9, zz(-6.22), IN); // center mullion
    // green trees hint outside
    box(0.7, 0.5, 0.04, 0x4a7a3a, -7.9, 1.75, zz(-6.3), IN);
    box(0.5, 0.4, 0.04, 0x5a8a46, -6.8, 1.85, zz(-6.3), IN);
  }
  // island pendants — two brushed-metal dome lights over the island
  for (const px of [-10.2, -8.2]) {
    cyl(0.015, 0.015, 0.7, 0x2a2a2e, px, 2.9, zz(-2.6), IN, 6);
    cyl(0.02, 0.22, 0.18, 0x8a8f96, px, 2.5, zz(-2.6), IN, 12);
    const pl = new THREE.PointLight(0xffe8c0, 2.5, 3.5);
    pl.position.set(px, 2.3, zz(-2.6));
    IN.add(pl);
  }
  // bar stools tucked at the island (photo: seating at the island)
  for (const sx of [-10.3, -9.2, -8.1]) {
    cyl(0.03, 0.03, 0.6, 0x3a3a3e, sx, 0.3, zz(-1.55), IN, 8);
    cyl(0.19, 0.19, 0.07, 0x6a4a2a, sx, 0.65, zz(-1.55), IN, 10);
    wall(sx - 0.2, sx + 0.2, zz(-1.75), zz(-1.35));
  }
  // counter life: dish soap + sponge at sink, knife block, cutting board, coffee maker, fruit
  cyl(0.03, 0.04, 0.16, 0x7ab8d8, -4.6, 1.13, zz(-4.75), IN, 8);
  box(0.12, 0.05, 0.08, 0xf0e88a, -4.7, 1.07, zz(-4.5), IN);
  box(0.18, 0.3, 0.12, 0x8a6a3a, -11.9, 1.17, zz(-5.7), IN); // knife block
  box(0.35, 0.03, 0.25, 0xc8a468, -11.2, 1.06, zz(-5.7), IN); // cutting board
  box(0.25, 0.35, 0.3, 0x2a2a2e, -5.3, 1.2, zz(-5.65), IN);  // coffee maker
  // runner rug in front of the sink — the photo's kitchen rug
  box(1.8, 0.02, 0.7, 0x9a4a3a, -7.4, 0.02, zz(-4.6), IN);
  // pass-through window to the family room area (photo detail)
  box(1.4, 1.0, 0.1, 0x3a4a58, -4.42, 1.9, zz(-4.2), IN).rotation.y = Math.PI / 2;
  box(1.6, 1.2, 0.06, 0xf2f2ee, -4.44, 1.9, zz(-4.2), IN).rotation.y = Math.PI / 2;
  // fruit bowl + paper towels — counter life
  cyl(0.16, 0.1, 0.1, 0xd8d0c0, -8.2, 1.1, zz(-5.7), IN, 10);
  for (let fi = 0; fi < 3; fi++) {
    const fr = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), mat([0xe0a030, 0xc03020, 0x90c030][fi]));
    fr.position.set(-8.2 + (fi - 1) * 0.07, 1.18, zz(-5.7));
    IN.add(fr);
  }

  // =============== EAST WING — formal living room + family room ===============
  // formal white French-provincial area in the south half, family room north.
  {
    const fl = new THREE.Mesh(new THREE.BoxGeometry(11, 0.2, 8.6), hardM);
    fl.position.set(10, -0.09, zz(-2));
    fl.receiveShadow = true;
    IN.add(fl);
  }
  box(11, 3.4, 0.3, 0xe8e2d4, 10, 1.7, zz(2.2), IN);
  box(11, 3.4, 0.3, 0xe8e2d4, 10, 1.7, zz(-6.2), IN);
  wall(4.6, 15.4, zz(2.0), zz(2.5));
  wall(4.6, 15.4, zz(-6.5), zz(-6.0));
  // crown molding hint — white strip at ceiling line
  box(11, 0.14, 0.1, 0xf4f4f0, 10, 3.3, zz(2.05), IN);
  box(11, 0.14, 0.1, 0xf4f4f0, 10, 3.3, zz(-6.05), IN);

  // the big cream area rug
  box(5.5, 0.03, 3.6, 0xe4ded0, 8.6, 0.02, zz(0.4), IN);
  box(5.0, 0.035, 3.1, 0xdcd4c2, 8.6, 0.025, zz(0.4), IN);

  // white French provincial sofa + two armchairs with dark carved wood trim
  function frenchChair() {
    const g = new THREE.Group();
    const white = mat(0xf0ebe0);
    const woodD = mat(0x4a2e18);
    box(0.75, 0.3, 0.7, white, 0, 0.35, 0, g);          // seat cushion
    box(0.78, 0.55, 0.2, white, 0, 0.72, -0.28, g);     // back
    box(0.84, 0.08, 0.24, woodD, 0, 1.02, -0.28, g);    // carved crest rail
    box(0.12, 0.35, 0.68, white, -0.4, 0.55, 0, g);     // arm L
    box(0.12, 0.35, 0.68, white, 0.4, 0.55, 0, g);      // arm R
    box(0.14, 0.06, 0.7, woodD, -0.42, 0.76, 0, g);     // arm trim L
    box(0.14, 0.06, 0.7, woodD, 0.42, 0.76, 0, g);      // arm trim R
    for (const [lx, lz] of [[-0.33, -0.26], [0.33, -0.26], [-0.33, 0.26], [0.33, 0.26]]) {
      cyl(0.03, 0.04, 0.22, woodD, lx, 0.11, lz, g, 6); // cabriole-ish legs
    }
    return g;
  }
  function frenchSofa() {
    const g = new THREE.Group();
    const white = mat(0xf0ebe0);
    const woodD = mat(0x4a2e18);
    box(1.9, 0.3, 0.75, white, 0, 0.35, 0, g);
    box(1.95, 0.6, 0.2, white, 0, 0.75, -0.3, g);
    box(2.0, 0.09, 0.24, woodD, 0, 1.08, -0.3, g);
    box(0.14, 0.4, 0.72, white, -0.95, 0.6, 0, g);
    box(0.14, 0.4, 0.72, white, 0.95, 0.6, 0, g);
    box(0.16, 0.07, 0.75, woodD, -0.97, 0.84, 0, g);
    box(0.16, 0.07, 0.75, woodD, 0.97, 0.84, 0, g);
    // seat cushions
    for (let i = 0; i < 3; i++) box(0.56, 0.12, 0.6, 0xece6da, -0.62 + i * 0.62, 0.54, 0.02, g);
    for (const [lx, lz] of [[-0.85, -0.26], [0.85, -0.26], [-0.85, 0.28], [0.85, 0.28]]) {
      cyl(0.035, 0.045, 0.22, woodD, lx, 0.11, lz, g, 6);
    }
    return g;
  }
  const sofa1 = frenchSofa();
  sofa1.position.set(8.6, 0, zz(1.25));
  sofa1.rotation.y = 0; // faces north toward the fireplace — and leaves the walkway open
  IN.add(sofa1);
  wall(7.5, 9.7, zz(0.8), zz(1.8));
  const ch1 = frenchChair();
  ch1.position.set(6.9, 0, zz(0.9));
  ch1.rotation.y = Math.PI * 0.75;
  IN.add(ch1);
  const ch2 = frenchChair();
  ch2.position.set(10.3, 0, zz(0.9));
  ch2.rotation.y = -Math.PI * 0.75;
  IN.add(ch2);
  wall(6.4, 7.4, zz(0.5), zz(1.3));
  wall(9.8, 10.8, zz(0.5), zz(1.3));
  // carved wood coffee table + flowers
  box(1.1, 0.06, 0.6, 0x4a2e18, 8.6, 0.42, zz(0.55), IN);
  for (const [lx, lz] of [[-0.45, -0.2], [0.45, -0.2], [-0.45, 0.2], [0.45, 0.2]]) {
    cyl(0.03, 0.04, 0.4, 0x4a2e18, 8.6 + lx, 0.2, zz(0.55) + lz, IN, 6);
  }
  cyl(0.08, 0.06, 0.18, 0x8aa8b8, 8.6, 0.53, zz(0.55), IN, 8);
  for (let fi = 0; fi < 4; fi++) {
    const bl = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), mat(0xc87898));
    bl.position.set(8.6 + (Math.random() - 0.5) * 0.2, 0.68 + Math.random() * 0.06, zz(0.55) + (Math.random() - 0.5) * 0.15);
    IN.add(bl);
  }
  wall(8.0, 9.2, zz(0.2), zz(0.9));

  // the photo's signatures: big cream area rug, leafy ficus in white pots, table lamp
  {
    // cream area rug unifying the seating — soft off-white with fringe hint
    const rugT = ctex(128, 128, (x) => {
      x.fillStyle = '#e8e2d2'; x.fillRect(0, 0, 128, 128);
      x.strokeStyle = '#c8c0aa'; x.lineWidth = 4; x.strokeRect(8, 8, 112, 112);
      x.strokeStyle = '#d8d0bc'; x.lineWidth = 2; x.strokeRect(16, 16, 96, 96);
    }, 1, 1);
    const rug = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.03, 3.2), new THREE.MeshLambertMaterial({ map: rugT }));
    rug.position.set(8.6, 0.02, zz(0.7));
    IN.add(rug);
    // two big ficus plants in white pots flanking the shoji wall side
    for (const [px, pz] of [[14.7, zz(1.6)], [14.75, zz(-2.2)]]) {
      cyl(0.22, 0.17, 0.4, 0xf0f0ea, px, 0.2, pz, IN, 10);
      cyl(0.03, 0.04, 0.9, 0x5a4a30, px, 0.85, pz, IN, 6);
      for (let li = 0; li < 8; li++) {
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.22, 7, 6), mat(0x3a6a2e));
        leaf.position.set(px + (Math.random() - 0.5) * 0.42, 1.25 + Math.random() * 0.6, pz + (Math.random() - 0.5) * 0.42);
        leaf.scale.set(1, 0.7, 1);
        IN.add(leaf);
      }
      wall(px - 0.25, px + 0.25, pz - 0.25, pz + 0.25);
    }
    // side table + white-shaded lamp by the sofa (photo left side)
    box(0.45, 0.5, 0.45, 0x6a4526, 6.3, 0.25, zz(1.7), IN);
    cyl(0.05, 0.07, 0.3, 0x8a6a3a, 6.3, 0.65, zz(1.7), IN, 8);
    cyl(0.16, 0.22, 0.24, 0xf0ead8, 6.3, 0.9, zz(1.7), IN, 10);
    const lampL = new THREE.PointLight(0xffe8c0, 2.5, 3.5);
    lampL.position.set(6.3, 1.1, zz(1.7));
    IN.add(lampL);
    wall(6.0, 6.6, zz(1.45), zz(1.95));
  }
  // shoji-grid window wall on the east — black-framed grid windows (the photo!)
  {
    const shM = mat(0x2a2a2e);
    // panels avoid the door gap zz(-1.3..0.9) — glass stops at the cased opening
    for (const [wz, ww] of [[zz(-4.9), 2.0], [zz(-2.8), 1.9], [zz(1.55), 1.2]]) {
      const wx = 15.35;
      box(0.06, 2.6, ww, 0xd8e4ea, wx, 1.5, wz, IN); // glass glow
      for (let gi = 0; gi < 4; gi++) box(0.04, 2.6, 0.05, shM, wx - 0.02, 1.5, wz - ww / 2 + 0.25 + gi * (ww - 0.5) / 3, IN);
      for (let gi = 0; gi < 5; gi++) box(0.04, 0.05, ww, shM, wx - 0.02, 0.5 + gi * 0.55, wz, IN);
    }
    // FRENCH DOORS at the gap — white framed glass doors swung OPEN into the sunroom,
    // so the way in is unmistakable (no more walking through a window)
    const fdM = mat(0xf2efe6);
    box(0.1, 2.6, 0.1, 0xf2efe6, 15.35, 1.3, zz(-1.3), IN);
    box(0.1, 2.6, 0.1, 0xf2efe6, 15.35, 1.3, zz(0.9), IN);
    box(0.1, 0.3, 2.3, 0xf2efe6, 15.35, 2.72, zz(-0.2), IN); // header
    for (const [dz, side] of [[-1.3, 1], [0.9, -1]]) {
      const leaf = new THREE.Group();
      box(0.05, 2.4, 0.09, 0xf2efe6, 0, 1.2, 0.45, leaf);
      box(0.05, 2.4, 0.09, 0xf2efe6, 0, 1.2, -0.45, leaf);
      box(0.05, 0.09, 0.9, 0xf2efe6, 0, 2.32, 0, leaf);
      box(0.05, 0.09, 0.9, 0xf2efe6, 0, 1.15, 0, leaf);
      box(0.05, 0.09, 0.9, 0xf2efe6, 0, 0.12, 0, leaf);
      box(0.03, 2.0, 0.7, 0xcfe0e8, 0, 1.2, 0, leaf); // glass
      leaf.position.set(15.35, 0, zz(dz));
      leaf.rotation.y = side * 1.9; // swung wide open
      IN.add(leaf);
    }
  }
  wall(15.2, 15.6, zz(-6.2), zz(-1.3));   // sunroom west wall — upper segment
  wall(15.2, 15.6, zz(0.9), zz(2.2));     // lower segment — door gap zz -1.3..0.9
  // big monstera plant in a white pot — the photo's giant leaf plant
  {
    cyl(0.22, 0.17, 0.4, 0xf0f0ea, 13.6, 0.2, zz(-4.6), IN, 10);
    cyl(0.02, 0.03, 1.0, 0x3a5a2a, 13.6, 0.9, zz(-4.6), IN, 6);
    for (let li = 0; li < 6; li++) {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.28, 7, 5), mat(0x2e6a2e));
      const la = li * 1.1;
      leaf.position.set(13.6 + Math.cos(la) * 0.35, 1.2 + li * 0.12, zz(-4.6) + Math.sin(la) * 0.35);
      leaf.scale.set(1, 0.35, 0.7);
      leaf.rotation.y = la;
      IN.add(leaf);
    }
    wall(13.3, 13.9, zz(-4.9), zz(-4.3));
  }
  // table lamp with white shade on a side table
  {
    box(0.45, 0.5, 0.45, 0x6a4a2a, 6.3, 0.25, zz(-4.9), IN);
    cyl(0.03, 0.05, 0.45, 0x3a3a3e, 6.3, 0.72, zz(-4.9), IN, 8);
    cyl(0.16, 0.22, 0.26, 0xf0ead8, 6.3, 1.05, zz(-4.9), IN, 10);
    const lampL = new THREE.PointLight(0xffe8c0, 4, 5);
    lampL.position.set(6.3, 1.3, zz(-4.9));
    IN.add(lampL);
    wall(6.0, 6.6, zz(-5.2), zz(-4.6));
  }

  // ===== FAMILY ROOM half (north side of east wing) — stone fireplace, TV, sage drapes
  // stone fireplace on the north wall — big tan/gray stones, brass insert
  {
    const stoneT = ctex(128, 128, (x) => {
      x.fillStyle = '#9a8a74'; x.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 14; i++) {
        x.fillStyle = ['#a89478', '#8a7a64', '#b09a80', '#94826a'][i % 4];
        x.beginPath();
        x.arc(10 + Math.random() * 108, 10 + Math.random() * 108, 12 + Math.random() * 14, 0, 7);
        x.fill();
      }
    }, 2, 2);
    const stoneM = new THREE.MeshStandardMaterial({ map: stoneT, roughness: 0.95 });
    const fp = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.2, 0.5), stoneM);
    fp.position.set(11.5, 1.6, zz(-5.85));
    IN.add(fp);
    // brass fireplace insert
    box(1.1, 0.9, 0.1, 0x1a1a1a, 11.5, 0.75, zz(-5.55), IN);
    box(1.2, 1.0, 0.04, new THREE.MeshStandardMaterial({ color: 0xb8963a, metalness: 0.6, roughness: 0.4 }), 11.5, 0.75, zz(-5.5), IN);
    box(1.0, 0.8, 0.06, 0x0e0e0e, 11.5, 0.75, zz(-5.48), IN);
    // mantel shelf with framed photos + vases
    box(2.8, 0.08, 0.5, 0x8a7a64, 11.5, 2.0, zz(-5.7), IN);
    for (let pi = 0; pi < 3; pi++) {
      box(0.22, 0.28, 0.03, [0x6a4a2a, 0x2a2a2e, 0x8a6a3a][pi], 10.9 + pi * 0.55, 2.2, zz(-5.75), IN);
    }
    cyl(0.06, 0.08, 0.24, 0x7a9a8a, 12.6, 2.16, zz(-5.75), IN, 8);
    // hearth vases in front — the white pair in the photo
    cyl(0.07, 0.1, 0.3, 0xf0f0ea, 10.8, 0.15, zz(-5.2), IN, 8);
    cyl(0.07, 0.1, 0.3, 0xf0f0ea, 11.05, 0.15, zz(-5.2), IN, 8);
    wall(10.1, 12.9, zz(-6.2), zz(-5.3));
  }
  // sage-green silk drapes framing windows beside the fireplace
  for (const dx of [9.3, 13.7]) {
    box(0.5, 2.6, 0.15, 0x9aa884, dx, 1.7, zz(-6.0), IN);
    box(0.7, 0.08, 0.1, 0x6a4a2a, dx, 3.05, zz(-6.0), IN); // wood rod
    box(0.4, 2.2, 0.06, 0xc8d8e0, dx, 1.6, zz(-6.08), IN); // sheer behind
  }
  // big black TV on stand — right side of family room
  {
    box(1.5, 0.85, 0.45, 0x141416, 14.3, 0.43, zz(-4.6), IN);
    box(1.35, 0.78, 0.08, 0x0a0a0c, 14.3, 1.35, zz(-4.6), IN);
    box(1.25, 0.68, 0.02, new THREE.MeshStandardMaterial({ color: 0x1a2a3a, roughness: 0.2, metalness: 0.3 }), 14.3, 1.35, zz(-4.55), IN);
    wall(13.5, 15.1, zz(-4.9), zz(-4.3));
  }
  // cream leather sofas + glass coffee table with gold legs
  {
    const leather = mat(0xe4d8c4);
    box(2.2, 0.45, 0.85, leather, 8.0, 0.35, zz(-3.4), IN);
    box(2.2, 0.5, 0.25, leather, 8.0, 0.75, zz(-3.75), IN);
    wall(6.9, 9.1, zz(-4.0), zz(-3.0));
    // glass coffee table — oval-ish glass slab, spiral gold base
    const glassT = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.04, 18), new THREE.MeshStandardMaterial({ color: 0xc8e0e8, transparent: true, opacity: 0.3, roughness: 0.05 }));
    glassT.position.set(10.6, 0.48, zz(-3.2));
    glassT.scale.x = 1.4;
    IN.add(glassT);
    // brown leather sofa facing in from the west (photo: tan/brown leather, left side)
    const brownL = mat(0x8a5f3e);
    box(0.85, 0.45, 2.0, brownL, 5.75, 0.35, zz(-3.5), IN);
    box(0.25, 0.5, 2.0, brownL, 5.4, 0.75, zz(-3.5), IN);
    wall(5.25, 6.25, zz(-4.6), zz(-2.4));
    // leopard-print throw draped on the cream sofa
    const leoT = ctex(64, 64, (x) => {
      x.fillStyle = '#c8a878'; x.fillRect(0, 0, 64, 64);
      x.fillStyle = '#4a3220';
      for (let i = 0; i < 40; i++) { x.beginPath(); x.arc(Math.random() * 64, Math.random() * 64, 2 + Math.random() * 2.5, 0, 7); x.fill(); }
    }, 2, 2);
    const leo = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.7), new THREE.MeshLambertMaterial({ map: leoT }));
    leo.position.set(7.6, 0.62, zz(-3.4));
    leo.rotation.y = 0.2;
    IN.add(leo);
    // tall gold asian floor screen in the corner by the TV (photo detail)
    {
      const scr = new THREE.Group();
      for (let pi = 0; pi < 3; pi++) {
        box(0.5, 2.0, 0.05, 0xc8a860, pi * 0.52 - 0.5, 1.0, (pi % 2) * 0.14, scr);
        box(0.44, 1.8, 0.02, 0x8a6a38, pi * 0.52 - 0.5, 1.0, (pi % 2) * 0.14 + 0.03, scr);
      }
      scr.position.set(15.0, 0, zz(-5.2));
      scr.rotation.y = -0.5;
      IN.add(scr);
      wall(14.5, 15.5, zz(-5.7), zz(-4.7));
    }
    // large framed asian landscape scroll art on the wall above the TV zone
    box(1.1, 1.4, 0.06, 0x2a2a2a, 14.3, 2.6, zz(-5.9), IN);
    box(0.95, 1.25, 0.02, 0xd8d4c8, 14.3, 2.6, zz(-5.86), IN);
    box(0.5, 0.7, 0.02, 0x6a7a6a, 14.3, 2.6, zz(-5.84), IN); // ink-wash mountain suggestion
    // small wooden stool with the black pot by the window (photo detail)
    box(0.35, 0.3, 0.35, 0x8a5f3e, 13.0, 0.15, zz(-5.0), IN);
    cyl(0.1, 0.08, 0.14, 0x1a1a1a, 13.0, 0.37, zz(-5.0), IN, 8);
    cyl(0.05, 0.3, 0.46, new THREE.MeshStandardMaterial({ color: 0xc8a038, metalness: 0.7, roughness: 0.3 }), 10.6, 0.24, zz(-3.2), IN, 10);
    wall(10.0, 11.2, zz(-3.7), zz(-2.7));
  }
  // ceiling fan with light
  {
    cyl(0.04, 0.04, 0.4, 0x3a3a3e, 10, 3.2, zz(-2), IN, 8);
    cyl(0.14, 0.14, 0.1, 0x4a3a2a, 10, 3.0, zz(-2), IN, 10);
    const fanBlades = new THREE.Group();
    for (let bi = 0; bi < 4; bi++) {
      const bl = box(0.9, 0.02, 0.14, 0x5a4a34, 0.45, 0, 0, fanBlades);
      const arm = new THREE.Group();
      arm.rotation.y = bi * Math.PI / 2;
      arm.add(bl);
      fanBlades.add(arm);
    }
    fanBlades.position.set(10, 2.95, zz(-2));
    IN.add(fanBlades);
    IN.userData = IN.userData || {};
    shell.fanBlades = fanBlades;
    const fl2 = new THREE.PointLight(0xfff0d8, 6, 8);
    fl2.position.set(10, 2.7, zz(-2));
    IN.add(fl2);
  }

  // =============== SUNROOM (far east) — glass table, green chairs, window walls ===============
  {
    const fl = new THREE.Mesh(new THREE.BoxGeometry(7, 0.2, 8.6), terraM);
    fl.position.set(18.9, -0.09, zz(-2));
    fl.receiveShadow = true;
    IN.add(fl);
    // window walls everywhere — white mullions, blinds half-drawn
    const winM = mat(0xf2f2ee);
    const mkWinWall = (wx, wz, ww, rot) => {
      const wallG = new THREE.Group();
      box(ww, 3.4, 0.14, 0xf6f2e8, 0, 1.7, 0, wallG); // host wall
      for (let wi = 0; wi < Math.floor(ww / 1.4); wi++) {
        const ox = -ww / 2 + 0.8 + wi * 1.4;
        box(1.0, 2.4, 0.16, 0xd8e8f0, ox, 1.5, 0.005, wallG); // glass
        box(1.0, 0.9, 0.17, 0xc8d4c8, ox, 2.3, 0.01, wallG);  // blind half down
        box(0.05, 2.4, 0.17, winM, ox, 1.5, 0.01, wallG);     // mullion
      }
      wallG.position.set(wx, 0, wz);
      if (rot) wallG.rotation.y = Math.PI / 2;
      IN.add(wallG);
    };
    mkWinWall(18.9, zz(2.2), 7, false);
    // the photo's signatures: ceiling fan, arched french doors at the far end, potted plants
    {
      cyl(0.04, 0.04, 0.4, 0x3a2a1a, 18.9, 3.2, zz(-2), IN, 8);
      const sf = new THREE.Group();
      for (let bi = 0; bi < 5; bi++) {
        const holder = new THREE.Group();
        holder.rotation.y = bi * Math.PI * 2 / 5;
        box(0.8, 0.02, 0.14, 0x6a5a48, 0.4, 0, 0, holder);
        sf.add(holder);
      }
      cyl(0.15, 0.15, 0.1, 0xe8d8b8, 0, -0.12, 0, sf, 10);
      sf.position.set(18.9, 3.1, zz(-2));
      IN.add(sf);
      shell.fanBlades3 = sf;
      // arched french-door assembly on the east wall — the photo's centerpiece
      box(1.6, 2.2, 0.12, 0xf6f2e8, 22.3, 1.1, zz(-2), IN).rotation.y = Math.PI / 2;
      const arch = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.12, 16, 1, false, 0, Math.PI), mat(0xf6f2e8));
      arch.rotation.z = Math.PI / 2;
      arch.rotation.y = Math.PI / 2;
      arch.position.set(22.3, 2.2, zz(-2));
      IN.add(arch);
      box(0.02, 0.65, 0.65, 0xd8e8f0, 22.24, 1.35, zz(-2.35), IN);
      box(0.02, 0.65, 0.65, 0xd8e8f0, 22.24, 1.35, zz(-1.65), IN);
      // potted dracaena in white pots by the windows
      for (const [px, pz] of [[21.7, zz(-4.6)], [17.2, zz(1.4)]]) {
        cyl(0.18, 0.14, 0.32, 0xf0f0ea, px, 0.16, pz, IN, 10);
        for (let li = 0; li < 7; li++) {
          const leaf = box(0.03, 0.7, 0.03, 0x4a7a3a, px, 0.75, pz, IN);
          leaf.rotation.z = (li - 3) * 0.22;
          leaf.rotation.y = li * 0.9;
        }
        wall(px - 0.2, px + 0.2, pz - 0.2, pz + 0.2);
      }
    }
    mkWinWall(22.35, zz(-2), 8.6, true);
    // north wall: windows LEFT + RIGHT of a real sliding glass door to the deck
    mkWinWall(16.6, zz(-6.2), 2.6, false);
    mkWinWall(21.2, zz(-6.2), 2.6, false);
    {
      // sliding glass door — white frame, one panel slid open, deck visible through it
      const dfM = mat(0xf6f2e8);
      box(0.09, 2.5, 0.14, 0xf6f2e8, 17.85, 1.25, zz(-6.2), IN);
      box(0.09, 2.5, 0.14, 0xf6f2e8, 19.95, 1.25, zz(-6.2), IN);
      box(2.2, 0.09, 0.14, 0xf6f2e8, 18.9, 2.55, zz(-6.2), IN);
      // fixed panel (right half) — glass
      box(0.95, 2.4, 0.05, 0xcfe4ec, 19.45, 1.25, zz(-6.18), IN);
      box(0.06, 2.4, 0.07, 0xf6f2e8, 18.95, 1.25, zz(-6.16), IN);
      // slid-open panel (left half, offset toward the fixed one — the doorway is OPEN)
      box(0.95, 2.4, 0.05, 0xcfe4ec, 19.42, 1.25, zz(-6.05), IN);
      // golden guide sparkle marks it; interaction prompt does the rest
    }
    wall(15.7, 22.3, zz(2.0), zz(2.5));
    wall(15.7, 22.3, zz(-6.5), zz(-6.0));
    wall(22.2, 22.5, zz(-6.2), zz(2.2));
  }
  // glass-top dining table with brass frame + green upholstered chairs
  {
    box(2.0, 0.05, 1.1, new THREE.MeshStandardMaterial({ color: 0xd0e4ea, transparent: true, opacity: 0.35, roughness: 0.05 }), 18.9, 0.78, zz(-1.4), IN);
    for (const [lx, lz] of [[-0.85, -0.4], [0.85, -0.4], [-0.85, 0.4], [0.85, 0.4]]) {
      cyl(0.03, 0.03, 0.76, new THREE.MeshStandardMaterial({ color: 0xb8963a, metalness: 0.6, roughness: 0.35 }), 18.9 + lx, 0.38, zz(-1.4) + lz, IN, 8);
    }
    const greenUp = mat(0xa8b088);
    for (const [cx, cz, ry] of [[-0.7, -2.3, 0], [0.7, -2.3, 0], [-0.7, -0.5, Math.PI], [0.7, -0.5, Math.PI], [-1.6, -1.4, Math.PI / 2], [1.6, -1.4, -Math.PI / 2]]) {
      const cg = new THREE.Group();
      box(0.45, 0.08, 0.45, greenUp, 0, 0.5, 0, cg);
      box(0.45, 0.65, 0.09, greenUp, 0, 0.95, -0.2, cg);
      for (const [lx2, lz2] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) {
        cyl(0.02, 0.02, 0.5, 0x3a2a1a, lx2, 0.25, lz2, cg, 6);
      }
      cg.position.set(18.9 + cx, 0, zz(cz));
      cg.rotation.y = ry;
      IN.add(cg);
    }
    wall(17.8, 20.0, zz(-2.1), zz(-0.7));
  }
  // potted palms/plants in corners + ceiling fan
  for (const [px, pz] of [[16.5, -5.3], [21.5, 1.2], [16.5, 1.2]]) {
    cyl(0.18, 0.14, 0.32, 0xe8e0d0, px, 0.16, zz(pz), IN, 8);
    for (let li = 0; li < 5; li++) {
      const lf = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.9, 5), mat(0x3a7a32));
      lf.position.set(px + Math.cos(li * 1.3) * 0.12, 0.75, zz(pz) + Math.sin(li * 1.3) * 0.12);
      lf.rotation.z = Math.cos(li * 1.3) * 0.5;
      lf.rotation.x = Math.sin(li * 1.3) * 0.5;
      IN.add(lf);
    }
    wall(px - 0.25, px + 0.25, zz(pz) - 0.25, zz(pz) + 0.25);
  }
  // arched french doors on the north wall of the sunroom → out to the deck
  box(1.8, 2.5, 0.1, 0xd8e8f0, 18.9, 1.3, zz(-6.18), IN);
  box(0.06, 2.5, 0.12, 0xf2f2ee, 18.9, 1.3, zz(-6.15), IN);
  const arch2 = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.1, 14, 1, false, 0, Math.PI), mat(0xf2f2ee));
  arch2.rotation.x = Math.PI / 2;
  arch2.rotation.z = Math.PI / 2;
  arch2.position.set(18.9, 2.6, zz(-6.18));
  IN.add(arch2);

  // =============== DECK — brown composite, white rails, grill ===============
  const deckT = ctex(128, 128, (x) => {
    x.fillStyle = '#8a5c38'; x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 8; i++) {
      x.fillStyle = i % 2 ? '#8f6040' : '#855834';
      x.fillRect(0, i * 16, 128, 15);
      x.fillStyle = 'rgba(0,0,0,.25)';
      x.fillRect(0, i * 16 + 15, 128, 1);
    }
  }, 4, 3);
  {
    const dk = new THREE.Mesh(new THREE.BoxGeometry(9, 0.25, 6), new THREE.MeshStandardMaterial({ map: deckT, roughness: 0.8 }));
    dk.position.set(18.9, -0.06, zz(-10));
    dk.receiveShadow = true;
    IN.add(dk);
    // white railings with balusters on three sides
    const railRun = (x1, z1, x2, z2) => {
      const len = Math.hypot(x2 - x1, z2 - z1);
      const n = Math.floor(len / 0.28);
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        cyl(0.025, 0.025, 0.85, 0xf4f4f0, x1 + (x2 - x1) * t, 0.45, z1 + (z2 - z1) * t, IN, 6);
      }
      const rl = Math.hypot(x2 - x1, z2 - z1);
      const top = box(rl, 0.09, 0.09, 0xf4f4f0, (x1 + x2) / 2, 0.92, (z1 + z2) / 2, IN);
      top.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
    };
    railRun(14.4, zz(-13), 23.4, zz(-13));
    railRun(14.4, zz(-13), 14.4, zz(-7.6));
    railRun(23.4, zz(-13), 23.4, zz(-7.6));
    wall(14.2, 23.6, zz(-13.3), zz(-12.8));
    wall(14.2, 14.7, zz(-13), zz(-7.4));
    wall(23.1, 23.6, zz(-13), zz(-7.4));
    // grill under black cover — the photo's covered grill
    const gr = new THREE.Group();
    box(0.9, 0.85, 0.7, 0x1a1a1e, 0, 0.43, 0, gr);
    const gtop = new THREE.Mesh(new THREE.SphereGeometry(0.48, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x16161a));
    gtop.scale.set(1, 0.8, 0.75);
    gtop.position.y = 0.85;
    gr.add(gtop);
    gr.position.set(15.6, 0, zz(-11.8));
    IN.add(gr);
    wall(15.0, 16.2, zz(-12.3), zz(-11.3));
    // distant treeline silhouettes beyond the rail
    for (let ti = 0; ti < 7; ti++) {
      const tr = new THREE.Mesh(new THREE.ConeGeometry(1.4 + Math.random(), 4 + Math.random() * 3, 6), mat(0x2a4a2a));
      tr.position.set(12 + ti * 2.4, 2, zz(-19) - Math.random() * 3);
      IN.add(tr);
    }
  }

  // rear facade above the sunroom — the colonial's brick rear wall + roofline as
  // seen from the deck. without it the deck camera frames empty sky above the glass.
  {
    const brickT = ctex(128, 128, (x) => {
      x.fillStyle = '#7a3e2e'; x.fillRect(0, 0, 128, 128);
      x.fillStyle = '#6e3628';
      for (let ry = 0; ry < 8; ry++) for (let rx = 0; rx < 4; rx++) {
        const off = (ry % 2) * 16;
        x.fillRect(rx * 32 + off - 16, ry * 16 + 1, 29, 14);
      }
    }, 6, 3);
    const brickM = new THREE.MeshStandardMaterial({ map: brickT, roughness: 0.9 });
    const rear = new THREE.Mesh(new THREE.BoxGeometry(12, 5.2, 0.4), brickM);
    rear.position.set(18.9, 5.9, zz(-6.35));
    IN.add(rear);
    // second-story rear windows — white frames, dark glass, shutters
    for (const wx of [15.9, 18.9, 21.9]) {
      box(0.95, 1.3, 0.1, 0xf4f4f0, wx, 6.4, zz(-6.66), IN);
      box(0.78, 1.13, 0.08, 0x2a3a44, wx, 6.4, zz(-6.64), IN);
      box(0.04, 1.13, 0.09, 0xf4f4f0, wx, 6.4, zz(-6.68), IN);
      box(0.28, 1.3, 0.09, 0x3a4a3a, wx - 0.65, 6.4, zz(-6.66), IN);
      box(0.28, 1.3, 0.09, 0x3a4a3a, wx + 0.65, 6.4, zz(-6.66), IN);
    }
    // roofline cap — dark shingles sloping up behind the brick mass
    const roofM = new THREE.MeshStandardMaterial({ color: 0x3a3430, roughness: 0.95 });
    const roof = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.25, 3.4), roofM);
    roof.position.set(18.9, 8.9, zz(-5.2));
    roof.rotation.x = -0.5;
    IN.add(roof);
    // gutters — the white line every colonial rear has
    box(12.2, 0.12, 0.12, 0xf0f0ea, 18.9, 8.42, zz(-6.5), IN);
  }

  // =============== BASEMENT — z offset +200 ===============
  const Z2 = 200;
  const zb = (z) => z + Z2;
  const BM = new THREE.Group();
  scene.add(BM);
  const hardB = new THREE.MeshStandardMaterial({ map: woodFloor('#7a4c2c', 7, 5), roughness: 0.4 });
  {
    const fl = new THREE.Mesh(new THREE.BoxGeometry(24, 0.2, 16), hardB);
    fl.position.set(0, -0.09, zb(0));
    fl.receiveShadow = true;
    BM.add(fl);
    // ceiling + recessed dots
    box(24, 0.2, 16, 0xd8d4cc, 0, 3.3, zb(0), BM);
    for (let li = 0; li < 10; li++) {
      const rl = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.02, 8), new THREE.MeshBasicMaterial({ color: 0xfff4e0 }));
      rl.position.set(-10 + (li % 5) * 5, 3.19, zb(-5 + Math.floor(li / 5) * 9));
      BM.add(rl);
    }
  }
  const baseW = (w, h, d, x, y, z) => box(w, h, d, 0xdcd6c8, x, y, z, BM);
  baseW(24, 3.4, 0.3, 0, 1.7, zb(8.15));  // south
  baseW(24, 3.4, 0.3, 0, 1.7, zb(-8.15)); // north
  baseW(0.3, 3.4, 16, -12.15, 1.7, zb(0)); // west
  baseW(0.3, 3.4, 16, 12.15, 1.7, zb(0));  // east
  wall(-12, 12, zb(7.9), zb(8.4));
  wall(-12, 12, zb(-8.4), zb(-7.9));
  wall(-12.4, -11.9, zb(-8), zb(8));
  wall(11.9, 12.4, zb(-8), zb(8));
  const bl = new THREE.PointLight(0xfff0dc, 16, 20);
  bl.position.set(0, 2.8, zb(0));
  BM.add(bl);

  // THE HUGE SECTIONAL — cream L-shaped wraparound (Mark: it's pretty large)
  {
    const creamL = mat(0xe8e0d0);
    const seamL = mat(0xded4c2);
    // long arm along the north-west (7 seats!)
    box(7.6, 0.5, 1.1, creamL, -3.6, 0.4, zb(-3.4), BM);
    box(7.6, 0.55, 0.3, creamL, -3.6, 0.85, zb(-3.85), BM);
    for (let si = 0; si < 6; si++) {
      box(1.1, 0.14, 0.95, seamL, -6.7 + si * 1.24, 0.72, zb(-3.3), BM); // seat cushions
      box(1.1, 0.5, 0.16, seamL, -6.7 + si * 1.24, 1.05, zb(-3.75), BM); // back cushions
    }
    // short arm turning south at the east end (the L)
    box(1.1, 0.5, 3.4, creamL, 0.4, 0.4, zb(-1.2), BM);
    box(0.3, 0.55, 3.4, creamL, 0.85, 0.85, zb(-1.2), BM);
    for (let si = 0; si < 2; si++) {
      box(0.95, 0.14, 1.1, seamL, 0.3, 0.72, zb(-2.3) + si * 1.2, BM);
    }
    // rolled armrests at the ends
    box(1.2, 0.75, 0.35, creamL, -7.6, 0.7, zb(-3.4), BM);
    box(0.35, 0.75, 1.2, creamL, 0.4, 0.7, zb(0.6), BM);
    wall(-7.8, 1.0, zb(-4.1), zb(-2.7));
    wall(-0.3, 1.1, zb(-3.2), zb(0.8));
  }
  // oak coffee table in front of the sectional
  {
    box(1.5, 0.08, 0.75, 0xa0743c, -2.5, 0.45, zb(-1.6), BM);
    box(0.5, 0.42, 0.6, 0x9a6c36, -2.5, 0.21, zb(-1.6), BM);
    wall(-3.4, -1.6, zb(-2.1), zb(-1.1));
  }

  // THE BAR — wood bar with brick accent front, pendant lights, bottles
  {
    // brick-accent front face
    const brickB = new THREE.MeshStandardMaterial({ map: brickWall('#6a3a2e', 4, 1.5), roughness: 0.9 });
    const bf = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.1, 0.24), brickB);
    bf.position.set(6.5, 0.55, zb(-5.4));
    BM.add(bf);
    // wood counter top + wood soffit above (the photo's wood bulkhead!)
    box(5.0, 0.07, 0.75, 0x5a3a22, 6.5, 1.12, zb(-5.5), BM);
    box(5.2, 0.5, 1.0, 0x6a4526, 6.5, 2.9, zb(-5.6), BM);
    // back-bar shelving with brick column
    box(4.6, 1.3, 0.3, 0x7a5230, 6.5, 1.9, zb(-7.9), BM);
    // pendant lights hanging from the soffit
    for (const px of [5.3, 6.5, 7.7]) {
      cyl(0.015, 0.015, 0.5, 0x2a2a2e, px, 2.4, zb(-5.6), BM, 6);
      cyl(0.1, 0.16, 0.16, 0xe8e0c8, px, 2.1, zb(-5.6), BM, 8);
      const pl = new THREE.PointLight(0xffe0b0, 3, 4);
      pl.position.set(px, 1.9, zb(-5.6));
      BM.add(pl);
    }
    // bottles on the counter + back shelf
    for (let bi = 0; bi < 8; bi++) {
      const bc = [0x3a6a3a, 0x6a3a2a, 0x2a4a6a, 0x6a5a2a][bi % 4];
      cyl(0.04, 0.045, 0.28, bc, 4.9 + bi * 0.42, 1.3, zb(-5.6), BM, 7);
      cyl(0.015, 0.02, 0.1, bc, 4.9 + bi * 0.42, 1.48, zb(-5.6), BM, 6);
    }
    // bar stools
    for (const sx of [5.3, 6.5, 7.7]) {
      cyl(0.19, 0.19, 0.08, 0x3a2a1a, sx, 0.72, zb(-4.5), BM, 10);
      cyl(0.04, 0.04, 0.68, 0x2a2a2e, sx, 0.36, zb(-4.5), BM, 8);
      cyl(0.16, 0.2, 0.04, 0x2a2a2e, sx, 0.02, zb(-4.5), BM, 8);
    }
    wall(4.2, 8.8, zb(-6.0), zb(-5.1));
  }

  // DISCO BALL — mirrored, rotating, with light spots
  const disco = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xc8d8e8, metalness: 0.95, roughness: 0.15 })
  );
  disco.position.set(0, 2.55, zb(2));
  BM.add(disco);
  cyl(0.02, 0.02, 0.45, 0x2a2a2e, 0, 3.0, zb(2), BM, 6);
  // colored disco lights
  const discoL1 = new THREE.PointLight(0xff40c0, 5, 9);
  discoL1.position.set(1.5, 2.2, zb(2));
  BM.add(discoL1);
  const discoL2 = new THREE.PointLight(0x40c0ff, 5, 9);
  discoL2.position.set(-1.5, 2.2, zb(2));
  BM.add(discoL2);

  // basement ceiling fan with light + recessed cans + chair rail + wall tapestry (photo details)
  {
    cyl(0.04, 0.04, 0.35, 0x3a2a1a, 3, 2.7, zb(4.5), BM, 8);
    const bf = new THREE.Group();
    for (let bi = 0; bi < 4; bi++) {
      const bl = box(0.85, 0.02, 0.16, 0x5a3a22, 0.42, 0, 0, bf);
      bl.rotation.y = 0;
      const holder = new THREE.Group();
      holder.rotation.y = bi * Math.PI / 2;
      holder.add(bl);
      bf.add(holder);
    }
    cyl(0.14, 0.14, 0.12, 0xe8d8b8, 0, -0.1, 0, bf, 10);
    bf.position.set(3, 2.55, zb(4.5));
    BM.add(bf);
    shell.fanBlades2 = bf;
    // recessed can lights across the basement ceiling
    for (const [cx, cz] of [[-8, -2], [-4, 2], [0, -3], [4, 2], [8, -2], [-6, 5], [6, 5]]) {
      const rl = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 10), new THREE.MeshBasicMaterial({ color: 0xfff4e0 }));
      rl.position.set(cx, 3.32, zb(cz));
      BM.add(rl);
    }
    // white chair rail strip around the basement walls
    box(24.6, 0.08, 0.06, 0xf4f4f0, 0, 1.1, zb(-8.28), BM);
    box(24.6, 0.08, 0.06, 0xf4f4f0, 0, 1.1, zb(8.28), BM);
    // dark tapestry/art on the east wall (photo right side)
    box(1.2, 1.5, 0.06, 0x3a2a20, 12.3, 1.9, zb(1), BM).rotation.y = -Math.PI / 2;
    box(1.0, 1.3, 0.03, 0x6a4a3a, 12.28, 1.9, zb(1), BM).rotation.y = -Math.PI / 2;
  }
  // SOCCER ZONE — east half open floor, goal on the east wall, ball
  {
    // goal: white frame + net
    const gm = mat(0xf0f0f0);
    box(0.08, 1.2, 0.08, gm, 11.3, 0.6, zb(2.2), BM);
    box(0.08, 1.2, 0.08, gm, 11.3, 0.6, zb(4.6), BM);
    box(0.08, 0.08, 2.5, gm, 11.3, 1.2, zb(3.4), BM);
    const net = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.15), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.25, side: THREE.DoubleSide }));
    net.position.set(11.7, 0.6, zb(3.4));
    net.rotation.y = Math.PI / 2;
    BM.add(net);
    // small court lines
    box(6, 0.005, 0.08, 0xffffff, 7.5, 0.06, zb(1.2), BM).material = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3 });
    box(6, 0.005, 0.08, 0xffffff, 7.5, 0.06, zb(5.6), BM).material = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3 });
  }
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 9), new THREE.MeshStandardMaterial({ color: 0xf4f4f4, roughness: 0.5 }));
  ball.position.set(7, 0.16, zb(3.4));
  ball.castShadow = true;
  BM.add(ball);
  // black patches so it reads as a soccer ball
  for (let pi = 0; pi < 5; pi++) {
    const pt2 = new THREE.Mesh(new THREE.CircleGeometry(0.045, 5), new THREE.MeshBasicMaterial({ color: 0x141414 }));
    const th = pi * 1.25;
    pt2.position.set(Math.cos(th) * 0.14, Math.sin(th * 2) * 0.08, Math.sin(th) * 0.14);
    pt2.lookAt(Math.cos(th) * 2, Math.sin(th * 2) * 1.2, Math.sin(th) * 2);
    ball.add(pt2);
  }
  const ballState = { vx: 0, vz: 0, goals: 0, active: false };

  // ============ STACY'S ROOM — west, by the stairs. Crystals and vibes. ============
  const SR = new THREE.Group();
  scene.add(SR);
  {
    const fl = new THREE.Mesh(new THREE.BoxGeometry(8, 0.2, 9), new THREE.MeshStandardMaterial({ map: carpet('#7a5a8a', 4, 3), roughness: 1 }));
    fl.position.set(-16, -0.09, zb(0));
    fl.receiveShadow = true;
    SR.add(fl);
    // lavender walls
    box(8, 3.4, 0.3, 0x9a7ab0, -16, 1.7, zb(4.15), SR);
    box(8, 3.4, 0.3, 0x9a7ab0, -16, 1.7, zb(-4.15), SR);
    box(0.3, 3.4, 8, 0x9a7ab0, -19.65, 1.7, zb(0), SR);
    box(0.3, 3.4, 8, 0x9a7ab0, -12.35, 1.7, zb(0), SR);
    wall(-19.5, -12.5, zb(3.9), zb(4.4));
    wall(-19.5, -12.5, zb(-4.4), zb(-3.9));
    wall(-19.9, -19.4, zb(-4), zb(4));
    wall(-12.6, -12.1, zb(-4), zb(-1.0)); // east wall upper — door gap zb -1..1
    wall(-12.6, -12.1, zb(1.0), zb(4));
    // purple mood lighting
    const pl2 = new THREE.PointLight(0xb080ff, 8, 12);
    pl2.position.set(-16, 2.4, zb(0));
    SR.add(pl2);
    // bed with tapestry headboard
    box(2.0, 0.45, 1.5, 0xd8c8e8, -18.0, 0.3, zb(-2.5), SR);
    box(2.0, 0.25, 0.7, 0xf0e8f4, -18.0, 0.58, zb(-2.9), SR);
    box(2.2, 1.5, 0.08, 0x6a4a8a, -18.0, 1.8, zb(-3.35), SR); // tapestry
    for (let ti = 0; ti < 5; ti++) {
      const dot = new THREE.Mesh(new THREE.CircleGeometry(0.08, 8), new THREE.MeshBasicMaterial({ color: [0xffd0f0, 0xd0a0ff, 0xfff0c8][ti % 3] }));
      dot.position.set(-18.8 + ti * 0.4, 1.8, zb(-3.3));
      SR.add(dot);
    }
    wall(-19.1, -16.9, zb(-3.4), zb(-1.7));
    // CRYSTALS — everywhere: clusters on shelves, the windowsill, a big grid display
    const crystalCols = [0xc080ff, 0xff90c0, 0x80c0ff, 0xffe080, 0x80ffc0, 0xff8090];
    function crystalCluster(cx, cz, n, scale = 1) {
      for (let ci = 0; ci < n; ci++) {
        const cr = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.06 + Math.random() * 0.07),
          new THREE.MeshStandardMaterial({ color: crystalCols[ci % crystalCols.length], transparent: true, opacity: 0.75, roughness: 0.15, metalness: 0.2, emissive: crystalCols[ci % crystalCols.length], emissiveIntensity: 0.25 })
        );
        cr.position.set(cx + (Math.random() - 0.5) * 0.4 * scale, 0.05 + Math.random() * 0.1, cz + (Math.random() - 0.5) * 0.4 * scale);
        cr.scale.y = 1.8 + Math.random();
        SR.add(cr);
      }
    }
    // shelf with crystal rows
    box(1.8, 0.06, 0.35, 0x8a6a4a, -13.0, 1.3, zb(-3.9), SR);
    box(1.8, 0.06, 0.35, 0x8a6a4a, -13.0, 1.9, zb(-3.9), SR);
    for (let si = 0; si < 8; si++) {
      const cr = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.05 + (si % 3) * 0.02),
        new THREE.MeshStandardMaterial({ color: crystalCols[si % 6], transparent: true, opacity: 0.8, roughness: 0.1, emissive: crystalCols[si % 6], emissiveIntensity: 0.3 })
      );
      cr.position.set(-13.7 + si * 0.2, si % 2 ? 1.98 : 1.38, zb(-3.9));
      cr.scale.y = 2;
      SR.add(cr);
    }
    crystalCluster(-16.5, zb(2.8), 7, 1.4); // big floor cluster — the centerpiece
    crystalCluster(-14.2, zb(-0.8), 4, 0.9);
    crystalCluster(-18.5, zb(2.5), 5, 1.0);
    // more of stacy's vibes: dreamcatcher, moon phases, plants, crystal books, incense smoke
    {
      // dreamcatcher on the wall over the bed
      const dc = new THREE.Group();
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.02, 6, 18), mat(0x8a6a4a));
      dc.add(ring);
      for (let fi = 0; fi < 3; fi++) {
        cyl(0.008, 0.008, 0.3, 0xd8c8a8, -0.12 + fi * 0.12, -0.3, 0, dc, 4);
        { const bd = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), mat(0xc8b8e8)); bd.position.set(-0.12 + fi * 0.12, -0.48, 0); dc.add(bd); }
      }
      dc.position.set(-18.0, 2.2, zb(-3.3));
      dc.rotation.x = 0.1;
      SR.add(dc);
      // moon-phase garland — little gold discs along the east wall
      for (let mi = 0; mi < 7; mi++) {
        const phase = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.01, 12), new THREE.MeshStandardMaterial({ color: 0xd8b860, metalness: 0.5, roughness: 0.4 }));
        phase.rotation.x = Math.PI / 2;
        phase.position.set(-12.6, 2.0, zb(-2.2) + mi * 0.55);
        SR.add(phase);
      }
      // trailing pothos plant on a shelf
      box(0.9, 0.06, 0.3, 0x6a4a2a, -12.7, 1.5, zb(2.2), SR);
      cyl(0.09, 0.07, 0.14, 0xb06038, -12.7, 1.6, zb(2.2), SR, 8);
      for (let vi = 0; vi < 5; vi++) {
        { const lf = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), mat(0x3a7a3a)); lf.position.set(-12.7 + (Math.random() - 0.5) * 0.25, 1.45 - vi * 0.18, zb(2.2) + (Math.random() - 0.5) * 0.15); SR.add(lf); }
      }
      // little stack of crystal/tarot books by the bed
      for (let bi = 0; bi < 3; bi++) {
        box(0.3, 0.045, 0.22, [0x7a4a8a, 0x2a4a6a, 0x8a6a3a][bi], -19.2, 0.55 + bi * 0.05, zb(-2.9), SR);
      }
      // incense holder with a wisp
      cyl(0.04, 0.05, 0.03, 0x4a3220, -14.5, 0.42, zb(2.9), SR, 8);
      const wisp = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.02, 0.5, 6), new THREE.MeshBasicMaterial({ color: 0xd8d8e0, transparent: true, opacity: 0.35 }));
      wisp.position.set(-14.5, 0.7, zb(2.9));
      SR.add(wisp);
    }
    // selenite lamp glow + fairy lights string on the wall
    cyl(0.08, 0.11, 0.4, 0xf0e0d0, -14.5, 0.2, zb(3.3), SR, 8);
    const selenite = new THREE.PointLight(0xffe0c0, 2.5, 3);
    selenite.position.set(-14.5, 0.6, zb(3.3));
    SR.add(selenite);
    for (let fi = 0; fi < 12; fi++) {
      const fl3 = new THREE.Mesh(new THREE.SphereGeometry(0.025, 5, 4), new THREE.MeshBasicMaterial({ color: [0xffd0a0, 0xffc0e0, 0xc0e0ff][fi % 3] }));
      fl3.position.set(-19.4 + fi * 0.55, 2.5 + Math.sin(fi * 1.2) * 0.18, zb(-4.0));
      SR.add(fl3);
    }
    wall(-16.9, -16.1, zb(2.4), zb(3.2)); // big cluster collision

    // THE CLOSET — where the minigame lives. Sliding doors, clothing racks visible.
    box(2.6, 2.4, 0.7, 0x8a6a5a, -16, 1.2, zb(3.75), SR);
    box(1.2, 2.2, 0.06, 0x6a4a3a, -16.65, 1.15, zb(3.4), SR);
    box(1.2, 2.2, 0.06, 0x7a5a4a, -15.35, 1.15, zb(3.4), SR);
    wall(-17.4, -14.6, zb(3.3), zb(4.1));
  }

  // STACY'S ROOM — extra decoration pass: vanity mirror w/ bulbs, polaroid string,
  // more crystals, floor pouf, tapestry already there — now full crystal-shop energy
  {
    // vanity with hollywood mirror
    box(1.3, 0.75, 0.5, 0xe8e2d8, -19.2, 0.38, zb(3.6), SR);
    box(0.9, 0.7, 0.06, 0xcfe0e8, -19.2, 1.35, zb(3.85), SR); // mirror
    for (let bi = 0; bi < 6; bi++) {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 5), new THREE.MeshBasicMaterial({ color: 0xfff0c0 }));
      bulb.position.set(-19.55 + (bi % 3) * 0.35, 1.75 - Math.floor(bi / 3) * 0.8, zb(3.8));
      SR.add(bulb);
    }
    wall(-19.9, -18.5, zb(3.3), zb(4.2));
    // polaroid photo string along the wall — clipped fairy-light photos
    for (let pi = 0; pi < 7; pi++) {
      box(0.14, 0.16, 0.02, [0xd8c8e8, 0xc8e0d8, 0xe8d8c8][pi % 3], -14.2 + pi * 0.45, 1.9 - (pi % 2) * 0.12, zb(-4.42), SR);
    }
    // big floor pouf — meditation cushion
    const pouf = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 7), mat(0x8a5a8a));
    pouf.scale.set(1, 0.45, 1);
    pouf.position.set(-16.2, 0.16, zb(2.6));
    SR.add(pouf);
    wall(-16.6, -15.8, zb(2.2), zb(3.0));
    // crystal shelf — grid of little sparkling clusters
    box(1.6, 0.05, 0.3, 0x6a4a2a, -18.9, 1.5, zb(-4.3), SR);
    for (let ci = 0; ci < 6; ci++) {
      const cr = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 5), new THREE.MeshStandardMaterial({ color: [0xc8a8e8, 0xa8d8e8, 0xe8c8d8][ci % 3], emissive: [0x604880, 0x386068, 0x684858][ci % 3], emissiveIntensity: 0.4 }));
      cr.position.set(-19.5 + ci * 0.24, 1.6, zb(-4.3));
      SR.add(cr);
    }
    // salt lamp glow on nightstand vibe
    const salt = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshStandardMaterial({ color: 0xe88a5a, emissive: 0xa84818, emissiveIntensity: 0.7 }));
    salt.position.set(-13.4, 0.72, zb(3.9));
    SR.add(salt);
    const saltL = new THREE.PointLight(0xff9860, 2, 2.5);
    saltL.position.set(-13.4, 0.9, zb(3.9));
    SR.add(saltL);
  }
  // the door BACK to the basement — visible inside stacy's room on her east wall:
  // white frame + door swung open toward the basement, warm light through the gap
  {
    box(0.1, 2.25, 0.12, 0xf4f4f0, -12.32, 1.12, zb(-0.6), SR);
    box(0.1, 2.25, 0.12, 0xf4f4f0, -12.32, 1.12, zb(0.6), SR);
    box(0.1, 0.12, 1.32, 0xf4f4f0, -12.32, 2.28, zb(0), SR);
    // door leaf — swung open INTO the room so it reads as 'the way out'
    const sd = new THREE.Group();
    box(0.05, 2.1, 0.95, 0xf6f6f2, 0, 1.05, 0.5, sd);
    box(0.05, 0.75, 0.65, 0xecece6, -0.035, 1.5, 0.5, sd);
    box(0.05, 0.65, 0.65, 0xecece6, -0.035, 0.5, 0.5, sd);
    const sknob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), mat(0x8a6a3a));
    sknob.position.set(-0.05, 1.05, 0.88);
    sd.add(sknob);
    sd.position.set(-12.3, 0, zb(-0.58));
    sd.rotation.y = 2.1;
    SR.add(sd);
  }
  // basement door visuals: stacy's room door on west wall by stairs + guest door east
  box(0.9, 2.1, 0.1, 0x7a5a6a, -11.93, 1.05, zb(0), BM).rotation.y = Math.PI / 2;
  box(0.9, 2.1, 0.1, 0x8a7a6a, 11.93, 1.05, zb(-2), BM).rotation.y = Math.PI / 2;

  // stairs enclosure visual in the basement west (arrival point)
  box(2.2, 3.4, 0.2, 0xcfc8ba, -10.5, 1.7, zb(3.2), BM);

  // ============ NPCs ============
  // Carmen — in the kitchen, at the island. Long dark hair, warm smile, dark sparkle top.
  const carmen = makePerson({ photo: faces.carmen, skin: 0xc89878, hair: 0x241610, hairStyle: 'long', top: 0x2a2a32, bottom: 0x3a3a44, name: 'Carmen' });
  carmen.group.position.set(-7.6, 0, zz(-1.2));
  carmen.group.rotation.y = Math.PI;
  scene.add(carmen.group);
  // Hector — in the basement by the bar. Mustache, striped button-down.
  const hector = makePerson({ photo: faces.hector, skin: 0xc08858, hair: 0x1a1210, hairStyle: 'short', top: 0x2a3a5a, bottom: 0x2c2c34, name: 'Hector' });
  hector.group.position.set(8.3, 0, zb(-3.6));
  hector.group.rotation.y = Math.PI;
  scene.add(hector.group);

  // faceYou — NPC turns toward the player when you talk to them
  function faceYou(npc) {
    const dx = hero.group.position.x - npc.group.position.x;
    const dz = hero.group.position.z - npc.group.position.z;
    npc.group.rotation.y = Math.atan2(dx, dz);
  }

  // ============ ZONE TELEPORTS ============
  let tpCooldownUntil = 0;
  function guideToHector(z) {
    if (closetState.started) return;
    if (z > 150) {
      guide.setTarget(hector.group.position.x, hector.group.position.z);
      setObjective('Talk to Hector in the basement.');
    } else if (z > 50) {
      guide.setTarget(-9.55, zz(1.3));
      setObjective('Find Hector downstairs. The basement stairs are in the kitchen.');
    } else {
      guide.setTarget(0.5, 1.0);
      setObjective("Stacy's house — walk up and open the front door.");
    }
  }
  function teleport(x, z, ry, roomBounds) {
    hero.group.position.set(x, 0, z);
    guideToHector(z);
    if (ry !== undefined) hero.group.rotation.y = ry;
    if (roomBounds) followCam.setRoom(...roomBounds);
    followCam.snap(hero.group.position, hero.group.rotation.y);
    tpCooldownUntil = performance.now() + 750;
  }
  // front door — walk in, and YOU SEE THE FOYER. the money shot.
  interactions.add({
    pos: new THREE.Vector3(0.5, 0, 1.0), radius: 1.6, label: 'Open the front door',
    action: async () => {
      sfxChime();
      teleport(0, zz(0.6), Math.PI, [-6, 6, zz(-6.8), zz(4.6)]);
      if (!playingAsHector) showObjective('Stacy\'s house — hear that? Hector\'s on the phone downstairs. Basement door is in the kitchen.', 6500);
      else showObjective('home sweet home, hector. carmen\'s in the kitchen — she will absolutely feed you.', 6500);
    },
  });

  // front door from inside — back out
  interactions.add({
    pos: new THREE.Vector3(0.3, 0, zz(3.6)), radius: 1.5, label: 'Step back outside',
    action: () => { sfxChime(); teleport(0.5, 3.4, Math.PI, [-18, 18, -8, 17]); },
  });
  // kitchen stairs — DOWN to basement (the clear button Mark asked for)
  interactions.add({
    pos: new THREE.Vector3(-9.55, 0, zz(1.3)), radius: 1.5, label: '↓ basement stairs — go down',
    action: () => {
      sfxChime();
      teleport(-7.8, zb(0.4), Math.PI / 2, [-12.5, 12.5, zb(-8.5), zb(8.5)]);
      showObjective('the basement — bar, big couch, soccer. Stacy\'s room is the door by the stairs.', 5000);
    },
  });
  // the basement stair visual — ascending flight + railing at the west end, so the
  // 'upstairs' button has a real stair attached to it
  {
    const upM = new THREE.MeshStandardMaterial({ color: 0x9a6238, roughness: 0.4 });
    for (let i = 0; i < 6; i++) {
      box(0.34, 0.09, 1.2, upM, -9.7 - i * 0.3, 0.25 + i * 0.3, zb(2.6), BM);
    }
    // white railing alongside + the warm light from the kitchen above
    for (let bi = 0; bi < 4; bi++) box(0.05, 0.8, 0.05, 0xf4f4f0, -9.9 - bi * 0.45, 0.7 + bi * 0.22, zb(1.9), BM);
    box(1.9, 0.08, 0.07, 0x8a5a30, -10.6, 1.45, zb(1.9), BM).rotation.z = 0.5;
    const upL = new THREE.PointLight(0xffe0b0, 2.5, 4.5);
    upL.position.set(-10.4, 2.4, zb(2.4));
    BM.add(upL);
    wall(-11.4, -9.5, zb(2.2), zb(3.3)); // the flight itself is not walkable — you use the button
  }
  // basement stairs — UP
  interactions.add({
    pos: new THREE.Vector3(-10.5, 0, zb(2.2)), radius: 1.6, label: '↑ upstairs — main floor',
    action: () => { sfxChime(); teleport(-9.55, zz(-0.6), Math.PI, [-14, 23, zz(-6.5), zz(4.6)]); },
  });
  // kitchen door walkthrough is open space (no interaction) — the west door gap.
  // same for living room east door.
  // stacy's room door
  interactions.add({
    pos: new THREE.Vector3(-11.5, 0, zb(0)), radius: 1.2, label: 'Stacy\'s room',
    action: () => { sfxChime(); teleport(-14.6, zb(0.6), -Math.PI / 2, [-20.2, -12.1, zb(-4.7), zb(4.7)]); },
  });
  interactions.add({
    pos: new THREE.Vector3(-12.9, 0, zb(0)), radius: 1.2, label: 'back to the basement', hidden: false, id: 'sr-exit',
    action: () => { sfxChime(); teleport(-9.8, zb(0.8), Math.PI / 2, [-12.5, 12.5, zb(-8.5), zb(8.5)]); },
  });
  // hmm — door handled better as free walk: make the doorway a walkable gap instead.
  // (interactions above stay as labeled shortcuts — they read as doors)

  // sunroom french doors → deck
  interactions.add({
    pos: new THREE.Vector3(18.9, 0, zz(-5.55)), radius: 1.15, label: 'out to the deck',
    action: () => { sfxChime(); teleport(18.9, zz(-9.8), Math.PI, [14, 23.8, zz(-13.4), zz(-6)]); },
  });
  interactions.add({
    pos: new THREE.Vector3(18.9, 0, zz(-7.15)), radius: 1.15, label: 'back inside', hidden: false, id: 'deck-exit',
    action: () => { sfxChime(); teleport(18.9, zz(-3.6), 0, [-14, 23, zz(-6.5), zz(4.6)]); },
  });

  // ============ CARMEN + HECTOR dialogue ============
  const say = (lines) => async () => { player.frozen = true; await dialogue.play(lines); player.frozen = false; };

  // ============ BECOME HECTOR — the body-swap. after the swap, you roam the
  // house AS hector: his own dialogue everywhere, the jocelin quest, the works.
  let playingAsHector = false;
  const hectorQuest = { jocelinCalled: false, boxesChecked: false, carmenBeats: 0 };
  const hsay = (cLines, hLines) => async () => { player.frozen = true; await dialogue.play(playingAsHector ? hLines : cLines); player.frozen = false; };
  function becomeHector() {
    if (playingAsHector) return;
    playingAsHector = true;
    const fade = document.createElement('div');
    fade.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;transition:opacity .55s;z-index:200;pointer-events:none';
    document.body.appendChild(fade);
    requestAnimationFrame(() => { fade.style.opacity = '1'; });
    setTimeout(() => {
      const nh = makePerson({ photo: faces.hector, skin: 0xc08858, hair: 0x1a1210, hairStyle: 'short', top: 0x2a3a5a, bottom: 0x2c2c34 });
      nh.group.position.copy(hero.group.position);
      nh.group.rotation.copy(hero.group.rotation);
      scene.add(nh.group);
      scene.remove(hero.group);
      player.person = nh;
      player._fadeMats = null;
      hero = nh;
      hector.group.visible = false;
      if (shell._hectorInt) shell._hectorInt.pos.set(9999, 0, 9999); // you ARE him — no npc to talk to
      try { sessionStorage.setItem('cp-hector-unlocked', '1'); } catch {}
      fade.style.opacity = '0';
      setTimeout(() => fade.remove(), 650);
    }, 600);
  }
  interactions.add({
    pos: new THREE.Vector3(-7.6, 0, zz(-1.2)), radius: 1.8, label: 'Talk to Carmen',
    action: async () => {
      faceYou(carmen);
      player.frozen = true;
      if (playingAsHector) {
        hectorQuest.carmenBeats++;
        if (hectorQuest.carmenBeats === 1) {
          await dialogue.play([
            { speaker: 'Carmen', text: 'There he is. The man of the house. Did you eat? Don\'t answer — sit. I\'m making the plate.' },
            { speaker: 'Hector', text: 'Carmen. Mi amor. I just ate —' },
            { speaker: 'Carmen', text: 'That was a SNACK. Snacks don\'t count. Twenty-six years, Hector — you think I don\'t know the difference?' },
            { speaker: 'Hector', text: '...The plate sounds good, actually.' },
            { speaker: 'Carmen', text: 'Mmhmm. That\'s what I thought. And after — the Henderson contract needs your signature. Jocelin sent it TWICE.' },
            { speaker: 'Carmen', text: 'And Hector — did you call the bartender? The annual Christmas party is in THREE WEEKS. The whole cul-de-sac is coming. Tell me you called him.' },
            { speaker: 'Hector', text: 'I... was just about to call him. This exact minute. You caught me in the act of almost calling.' },
            { speaker: 'Carmen', text: 'Hector. Twenty-six years. The bartender. TODAY. The orange crush incident cannot happen with a crowd of forty.' },
          ]);
        } else {
          await dialogue.play([
            { speaker: 'Carmen', text: ['The plate is coming! Patience is a virtue, Hector.', 'Did you sign the contract? Don\'t look at me like that. SIGN THE CONTRACT.', 'The bartender, Hector. I am asking with my eyes. You know the eyes.', 'Stacy texted. She says you did a good job with the closet. I said miracles happen.'][hectorQuest.carmenBeats % 4] },
          ]);
        }
      } else {
        await dialogue.play([
          { speaker: 'Carmen', text: 'Mijo! You came! Sit, sit — you want food? I made too much, obviously. I always make too much.' },
          { speaker: 'Christian', text: 'It smells incredible in here, Carmen.' },
          { speaker: 'Carmen', text: 'Stacy is at her little swap thing in Baltimore. Selling clothes she swore she would never part with. Growth!' },
          { speaker: 'Carmen', text: 'Hector is downstairs with his bar and his soccer. Men retire and immediately become ten years old. Go say hi — and eat something first!' },
        ]);
      }
      player.frozen = false;
    },
  });
  // flavor interactions
  interactions.add({
    pos: new THREE.Vector3(18.9, 0, zz(-1.4)), radius: 1.4, label: 'The glass table',
    action: hsay([{ speaker: 'Christian', text: 'Brunch happens here. Six green chairs, wall of windows, plants thriving. This room is a vitamin.' }], [{ speaker: 'Hector', text: 'Six chairs. Carmen counts them like soldiers. The Windex budget of this house is a line item. A LINE ITEM.' }]),
  });
  interactions.add({
    pos: new THREE.Vector3(15.6, 0, zz(-11.8)), radius: 1.5, label: 'The covered grill',
    action: hsay([{ speaker: 'Hector', text: 'The grill sleeps for winter. In summer, though — the whole cul-de-sac knows. The WHOLE cul-de-sac.' }], [{ speaker: 'Hector', text: 'My grill. My kingdom. Spring cannot come fast enough — the cul-de-sac has forgotten my power.' }]),
  });
  interactions.add({
    pos: new THREE.Vector3(11.5, 0, zz(-5.0)), radius: 1.6, label: 'The stone fireplace',
    action: hsay([{ speaker: 'Christian', text: 'Real stone, brass insert, family photos on the mantel. This fireplace has seen some holidays.' }], [{ speaker: 'Hector', text: 'I split the wood myself for ten years. Then I discovered the gas button. I have told no one. NO ONE.' }]),
  });

  // ============ HECTOR — the swap emergency chain ============
  const closetState = { started: false, done: false, round: 0, score: 0 };
  shell._hectorInt = interactions.add({
    pos: new THREE.Vector3(8.3, 0, zb(-3.6)), radius: 2.0, label: 'Talk to Hector',
    action: async () => {
      faceYou(hector);
      player.frozen = true;
      if (!closetState.started) {
        await dialogue.play([
          { speaker: 'Hector', text: 'Christian! Welcome, welcome. You see the bar? I built the soffit myself. Carmen said it was too much wood. There is no such thing.' },
        ]);
        // the phone rings mid-conversation — Stacy's emergency
        phoneOverlay('Stacy ❤️', true);
        await new Promise((r) => setTimeout(r, 1800));
        phoneOverlay('Stacy ❤️', false);
        await dialogue.play([
          { speaker: 'Stacy', text: 'DAD. Emergency at the swap. Someone knocked over the curated rack — the WHOLE rack. I need backup stock NOW.' },
          { speaker: 'Hector', text: 'Mija, breathe. What do you need?' },
          { speaker: 'Stacy', text: 'Go to my room and shop my closet! I need three looks — a concert look, a brunch look, and an afterparty look. Text me photos. Do NOT touch my crystals.' },
          { speaker: 'Hector', text: '...Mija. Your old man is on the case. Yes. YES. I know what a crop top is. ...Goodbye. ...She hung up.' },
          { speaker: 'Hector', text: 'Christian. I know nothing of fashion. I know grout, and I know the grill. But a father does not outsource his daughter\'s emergency. Lend me your legs, mijo — hold my drink. I\'m going in.' },
          { speaker: 'Narrator', text: 'there is a flash of cul-de-sac magic. you are HECTOR now. the mustache is yours. use it wisely.' },
        ]);
        becomeHector();
        await new Promise((r) => setTimeout(r, 900));
        closetState.started = true;
        setObjective('YOU ARE HECTOR — shop Stacy\'s closet! Her room is the sparkly door by the basement stairs.');
        guide.setTarget(-13.4, zb(0));
      } else if (!closetState.done) {
        await dialogue.play([{ speaker: 'Hector', text: 'The closet! Stacy does not accept late deliveries. My room — HER room — by the stairs!' }]);
      } else {
        await dialogue.play([
          { speaker: 'Hector', text: 'Three looks, delivered. When the swap riches come in, I owe myself a plate from the grill. The GOOD tongs.' },
        ]);
      }
      player.frozen = false;
    },
  });

  // ============ THE CLOSET MINIGAME — shop her closet, assemble the looks ============
  const CLOSET = [
    { id: 'bandtee', shape: 'tee', color: '#3a3a42', label: '🎸 vintage band tee', tags: ['concert'], desc: 'worn soft, slightly cursed' },
    { id: 'bohodress', shape: 'dress', color: '#d8a8b8', label: '🌸 flowy boho dress', tags: ['brunch'], desc: 'twirls correctly' },
    { id: 'sequin', shape: 'tee', color: '#c0c0e8', label: '✨ sequin crop top', tags: ['party'], desc: 'visible from space' },
    { id: 'momjeans', shape: 'jeans', color: '#6a8ab8', label: '👖 mom jeans', tags: ['brunch'], desc: 'the perfect fade' },
    { id: 'leather', shape: 'jacket', color: '#2a2a2e', label: '🧥 leather jacket', tags: ['concert'], desc: 'instant cool +40' },
    { id: 'slipdress', shape: 'dress', color: '#1a1a22', label: '🖤 silk slip dress', tags: ['party'], desc: 'dangerous elegance' },
    { id: 'cowboy', shape: 'boots', color: '#8a5a30', label: '🤠 cowboy boots', tags: ['concert'], desc: 'yeehaw energy' },
    { id: 'sneakers', shape: 'sneakers', color: '#f0f0f0', label: '👟 white sneakers', tags: ['brunch'], desc: 'immaculate, somehow' },
    { id: 'clutch', shape: 'clutch', color: '#e8a8c8', label: '👛 sparkly clutch', tags: ['party'], desc: 'holds one (1) lip gloss' },
    { id: 'platforms', shape: 'boots', color: '#4a2a5a', label: '👢 platform boots', tags: ['party'], desc: 'four inches of confidence' },
    { id: 'flannel', shape: 'tee', color: '#a03a30', label: '🪵 dad flannel', tags: [], desc: 'wait — this is HECTOR\'S' },
    { id: 'sunhat', shape: 'hat', color: '#d8c088', label: '👒 woven sun hat', tags: ['brunch'], desc: 'main character energy' },
    { id: 'crystalpendant', shape: 'pendant', color: '#b88ae8', label: '🔮 crystal pendant', tags: ['concert', 'brunch', 'party'], desc: 'literally any look. it\'s stacy.' },
    { id: 'overalls', shape: 'overalls', color: '#7a8a9a', label: '🩳 paint overalls', tags: [], desc: 'artistic? maybe just paint' },
  ];
  const REQUESTS = [
    { key: 'concert', prompt: 'LOOK 1: something I\'d wear to a CONCERT 🎸', need: 2 },
    { key: 'brunch', prompt: 'LOOK 2: brunch before the swap 🥂', need: 2 },
    { key: 'party', prompt: 'LOOK 3: the afterparty look ✨', need: 2 },
  ];

  // garment silhouettes — you actually SEE the clothes. color per piece.
  function garmentSVG(shape, color) {
    const c = color;
    const S = {
      tee: `<path d="M20 22 L8 32 L14 46 L22 42 L22 66 L58 66 L58 42 L66 46 L72 32 L60 22 Q52 30 40 30 Q28 30 20 22 Z" fill="${c}" stroke="#222" stroke-width="2"/>`,
      dress: `<path d="M30 14 L26 30 L16 68 Q40 78 64 68 L54 30 L50 14 Q40 22 30 14 Z" fill="${c}" stroke="#222" stroke-width="2"/>`,
      jeans: `<path d="M24 12 L22 68 L36 68 L38 34 L42 34 L44 68 L58 68 L56 12 Q40 18 24 12 Z" fill="${c}" stroke="#222" stroke-width="2"/>`,
      jacket: `<path d="M24 18 L10 28 L16 44 L24 40 L24 66 L38 66 L38 30 L42 30 L42 66 L56 66 L56 40 L64 44 L70 28 L56 18 Q48 26 40 26 Q32 26 24 18 Z" fill="${c}" stroke="#222" stroke-width="2"/>`,
      boots: `<path d="M26 14 L26 48 L16 62 Q16 68 24 68 L44 68 L44 14 Z" fill="${c}" stroke="#222" stroke-width="2"/><path d="M50 14 L50 48 L42 62 Q42 68 50 68 L66 68 L66 14 Z" fill="${c}" stroke="#222" stroke-width="2" opacity=".85"/>`,
      sneakers: `<path d="M14 44 Q14 34 26 34 L44 34 Q58 34 62 46 L64 56 Q64 62 56 62 L22 62 Q14 62 14 54 Z" fill="${c}" stroke="#222" stroke-width="2"/><path d="M14 54 L64 54" stroke="#c04040" stroke-width="3"/>`,
      clutch: `<rect x="18" y="30" width="44" height="26" rx="6" fill="${c}" stroke="#222" stroke-width="2"/><rect x="34" y="26" width="12" height="8" rx="3" fill="#d8b860" stroke="#222"/>`,
      hat: `<ellipse cx="40" cy="46" rx="30" ry="8" fill="${c}" stroke="#222" stroke-width="2"/><path d="M26 44 Q26 22 40 22 Q54 22 54 44 Z" fill="${c}" stroke="#222" stroke-width="2"/><path d="M26 38 L54 38" stroke="#8a5a30" stroke-width="4"/>`,
      pendant: `<path d="M20 14 Q40 34 60 14" fill="none" stroke="#c0c0c0" stroke-width="3"/><path d="M40 30 L30 44 L40 62 L50 44 Z" fill="${c}" stroke="#222" stroke-width="2"/><circle cx="40" cy="44" r="4" fill="#fff" opacity=".6"/>`,
      overalls: `<path d="M26 12 L24 68 L36 68 L38 40 L42 40 L44 68 L56 68 L54 12 L46 12 L46 26 L34 26 L34 12 Z" fill="${c}" stroke="#222" stroke-width="2"/><rect x="30" y="30" width="8" height="4" fill="#e8e0c8" opacity=".7"/><rect x="44" y="50" width="7" height="4" fill="#e8e0c8" opacity=".7"/>`,
    };
    return `<svg width="54" height="54" viewBox="0 0 80 80" style="display:block;margin:0 auto 4px">${S[shape] || S.tee}</svg>`;
  }

  function closetGame() {
    return new Promise((resolve) => {
      const ov = document.createElement('div');
      ov.className = 'scene-dom-extra';
      ov.style.cssText = 'position:fixed;inset:0;z-index:60;background:rgba(20,10,30,.94);display:flex;flex-direction:column;align-items:center;padding:2vh 3vw;font-family:Arial,sans-serif;overflow-y:auto';
      document.body.appendChild(ov);
      let round = 0, totalHits = 0, totalPicks = 0;

      function renderRound() {
        const req = REQUESTS[round];
        const picked = new Set();
        ov.innerHTML = `
          <div style="color:#e8c8ff;font:bold 20px Georgia;margin-bottom:2px">Stacy's Closet</div>
          <div style="color:#fff;font-size:15px;margin-bottom:2px">${req.prompt}</div>
          <div style="color:#b8a8c8;font-size:12px;margin-bottom:10px">tap 3 pieces for the look — stacy is waiting</div>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;width:100%;max-width:640px" id="closet-grid"></div>
          <div id="closet-tray" style="color:#ffd0f0;font-size:14px;margin:10px 0;min-height:20px"></div>
          <button id="closet-send" style="display:none;pointer-events:auto;background:#a050c0;color:#fff;border:none;font-size:16px;padding:10px 28px;border-radius:20px;cursor:pointer">text her the look 📲</button>`;
        const grid = ov.querySelector('#closet-grid');
        const tray = ov.querySelector('#closet-tray');
        const sendBtn = ov.querySelector('#closet-send');
        const shuffled = [...CLOSET].sort(() => Math.random() - 0.5);
        for (const item of shuffled) {
          const card = document.createElement('div');
          card.style.cssText = 'background:rgba(255,255,255,.08);border:2px solid rgba(200,150,255,.25);border-radius:12px;padding:8px;color:#fff;font-size:13px;cursor:pointer;text-align:center;transition:border-color .15s';
          const emoMatch = item.label.match(/^(\p{Extended_Pictographic}(\uFE0F|\u200D\p{Extended_Pictographic})*)\s*/u);
          const emoImg = emoMatch ? `<img src="https://cdn.jsdelivr.net/gh/jdecked/twemoji@15.0.3/assets/72x72/${[...emoMatch[1]].map((c) => c.codePointAt(0).toString(16)).filter((h) => h !== 'fe0f').join('-')}.png" style="width:15px;height:15px;vertical-align:-2px" alt=""> ` : '';
          const labelText = emoMatch ? item.label.slice(emoMatch[0].length) : item.label;
          card.innerHTML = `${garmentSVG(item.shape, item.color)}<div style="font-size:14px">${emoImg}${labelText}</div><div style="opacity:.6;font-size:11px;margin-top:2px">${item.desc}</div>`;
          card.addEventListener('click', () => {
            if (picked.size >= 3 && !picked.has(item.id)) return;
            if (picked.has(item.id)) {
              picked.delete(item.id);
              card.style.borderColor = 'rgba(200,150,255,.25)';
              card.style.background = 'rgba(255,255,255,.08)';
            } else {
              picked.add(item.id);
              card.style.borderColor = '#e0a0ff';
              card.style.background = 'rgba(160,80,192,.4)';
            }
            tray.textContent = picked.size ? 'laid out: ' + [...picked].map((id) => CLOSET.find((c) => c.id === id).label).join(' + ') : '';
            sendBtn.style.display = picked.size === 3 ? 'block' : 'none';
          });
          grid.appendChild(card);
        }
        sendBtn.addEventListener('click', () => {
          const ids = [...picked];
          const hits = ids.filter((id) => CLOSET.find((c) => c.id === id).tags.includes(req.key)).length;
          totalHits += hits;
          totalPicks += 3;
          round++;
          // combo-aware instant reaction — stacy texts back immediately
          const dadItems = ids.filter((id) => id === 'flannel' || id === 'overalls');
          const pendantIn = ids.includes('crystalpendant');
          let react, reactCls;
          if (hits === 3) { react = "PERFECT. no notes. are you sure you're my dad?? 🔥"; reactCls = '#7affa0'; }
          else if (hits === 2) { react = pendantIn ? 'the pendant is doing so much heavy lifting rn 💎' : 'ok ok!! I can work with this!!'; reactCls = '#c0e8ff'; }
          else if (hits === 1 && dadItems.length) { react = "DAD. is that YOUR flannel?? I can see it from here 🙄"; reactCls = '#ffb0a0'; }
          else if (dadItems.length) { react = "hector. NO. ...fine, ironic-core is a thing, I'll allow it"; reactCls = '#ffb0a0'; }
          else { react = "hmm. it's giving eclectic. it's giving chaos. send the next one"; reactCls = '#ffd080'; }
          const flash = document.createElement('div');
          flash.style.cssText = 'margin-top:12px;color:' + reactCls + ';font-size:15px;max-width:480px;text-align:center;font-style:italic;min-height:40px';
          flash.textContent = '💬 stacy: "' + react + '"';
          ov.appendChild(flash);
          sendBtn.style.display = 'none';
          setTimeout(() => {
            if (round >= REQUESTS.length) {
              resolve({ hits: totalHits, picks: totalPicks });
              return;
            }
            renderRound();
          }, 2000);
        }, { once: true });
      }
      renderRound();
      ov.dataset.resolve = 'pending';
      shell.closetOverlay = ov;
    });
  }

  interactions.add({
    pos: new THREE.Vector3(-16, 0, zb(3.0)), radius: 1.7, label: 'Shop the closet',
    hidden: true,
    id: 'closet-int',
    action: async () => {
      if (!closetState.started) {
        await dialogue.play([{ speaker: 'Christian', text: 'Stacy\'s closet. I should not be in here without a reason. The crystals are watching.' }]);
        return;
      }
      player.frozen = true;
      phoneText('Stacy ❤️', 'ok the looks: concert, brunch, afterparty. 3 pieces each. my pendant goes with EVERYTHING, obviously. go!!', 6000);
      const res = await closetGame();
      document.querySelectorAll('.scene-dom-extra').forEach((el) => { if (el.style.position === 'fixed' && el.style.zIndex === '60') el.remove(); });
      // score it
      const ratio = res.hits / res.picks;
      closetState.done = true;
      const stacyLine = ratio >= 0.6
        ? 'WAIT. These are actually perfect?? The curated rack is SAVED. you two are getting commission in exposure and snacks'
        : ratio >= 0.35
          ? 'ok mixed bag — the concert look is fire but dad I can SEE the flannel. I can always see the flannel. it works though!!'
          : 'DAD. THE FLANNEL. ...ok fine we can make it work, the pendant carries everything. thank youuu ❤️';
      await dialogue.play([
        { speaker: 'Hector', text: ratio >= 0.6 ? 'Ha! The eye! I told Carmen we had vision in this family.' : 'The flannel is timeless, mija. TIMELESS.' },
        { speaker: 'Stacy', text: stacyLine },
        { speaker: 'Stacy', text: 'omg wait — GINNY\'s picking them up!! thanks dad — just leave them by the door ❤️' },
        { speaker: 'Hector', text: 'Crisis averted. The swap lives another day. Dad of the year — the mug did not lie.' },
      ]);
      try { localStorage.setItem('cp-done-closet', '1'); } catch {}
      closetState.leaveByDoor = true;
      if (shell._doorDrop) shell._doorDrop.hidden = false;
      setObjective('leave the looks by the front door — Ginny\'s picking them up.');
      player.frozen = false;
    },
  });
  // closet interaction reveals once you enter her room — always visible actually (hidden=false) so it's findable
  const closetInt = interactions.items.find((i) => i.id === 'closet-int');
  if (closetInt) closetInt.hidden = false;

  // leave the looks by the front door — Ginny's pickup. hidden until the closet is done.
  const doorDrop = {
    pos: new THREE.Vector3(1.8, 0, zz(3.6)), radius: 1.4, label: 'Leave the looks by the door',
    hidden: true,
    action: async () => {
      player.frozen = true;
      sfxChime();
      doorDrop.hidden = true;
      doorDrop.consumed = true;
      await dialogue.play([
        { speaker: 'Hector', text: 'One garment bag, zippered with love and mild panic. Ginny, it is all yours.' },
        { speaker: 'Carmen', text: 'Did I just see you fold a slip dress correctly? Twenty-six years and NOW you learn?' },
        { speaker: 'Hector', text: 'The curated rack lives. Somewhere across town, my daughter is unstoppable.' },
      ]);
      setObjective('looks delivered — explore the house, or grab a drink at Hector\'s bar.');
      try { localStorage.setItem('cp-done-door', '1'); } catch {}
      player.frozen = false;
    },
  };
  interactions.add(doorDrop);
  shell._doorDrop = doorDrop;

  // ============ flavor interactions — more to do in the house ============
  interactions.add({
    pos: new THREE.Vector3(14.3, 0, zz(-3.9)), radius: 1.4, label: 'Turn on the TV',
    action: async () => {
      sfxChime();
      await dialogue.play(playingAsHector ? [
        { speaker: 'Hector', text: 'Volume at 23. Carmen\'s rule. Twenty-six years of marriage, volume twenty-three. Coincidence? I do not ask. I do not EVER ask.' },
      ] : [
        { speaker: 'Christian', text: 'The remote is alphabetical. Carmen has a SYSTEM. There is a laminated chart.' },
        { speaker: 'Carmen', text: 'I heard that! Volume at 23, not 24 — this is a civilized house!' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-4.9, 0, zz(-4.9)), radius: 1.3, label: 'Open the fridge',
    action: async () => {
      sfxChime();
      await dialogue.play(playingAsHector ? [
        { speaker: 'Hector', text: 'My house, my fridge — and still I ask permission. The hot sauce collection is mine though. THAT is a man\'s legacy.' },
        { speaker: 'Carmen', text: 'Hector! I can HEAR the fridge door! Dinner is in an hour!' },
      ] : [
        { speaker: 'Christian', text: 'Leftovers in labeled containers. Stacy\'s half-eaten acai bowl. A truly alarming amount of hot sauce.' },
        { speaker: 'Carmen', text: 'Close that door! You are letting the cold out AND the cat in!' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(0, 0, zb(-2.2)), radius: 2.0, label: 'Sit on the sectional',
    action: async () => {
      sfxChime();
      await dialogue.play(playingAsHector ? [
        { speaker: 'Hector', text: 'The left corner. Custom-molded to a very specific man. Years of work. A man\'s spot is his autobiography.' },
      ] : [
        { speaker: 'Christian', text: 'This couch seats eleven people comfortably. I counted. It has absorbed me. I live here now.' },
        { speaker: 'Hector', text: 'Careful — the left corner is MY spot. Indentation is custom-molded. Years of work.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-18.4, 0, zb(2.4)), radius: 1.3, label: 'Charge the crystals',
    action: async () => {
      sfxChime();
      await dialogue.play(playingAsHector ? [
        { speaker: 'Hector', text: 'My daughter, the geologist of the invisible. The selenite charges the others, she says. The electricity bill — THAT energy I can measure.' },
      ] : [
        { speaker: 'Christian', text: 'I touched the big amethyst. Nothing happened. Or everything happened. Hard to tell with crystals.' },
        { speaker: 'Hector', text: 'Stacy says the selenite charges the others. I do not ask questions. The electricity bill says otherwise.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(1.35, 0, zz(-3.9)), radius: 1.3, label: 'The gold vitrine',
    action: async () => {
      sfxChime();
      await dialogue.play(playingAsHector ? [
        { speaker: 'Hector', text: 'The good glasses. Used once in twenty-six years. The orange crush incident of Thanksgiving. Carmen remembers. Carmen ALWAYS remembers.' },
      ] : [
        { speaker: 'Carmen', text: 'The crystal glasses are for COMPANY. Not for orange crush. I know what you did last thanksgiving, Hector.' },
      ]);
    },
  });

  // ============ BAR — grab a drink ============
  interactions.add({
    pos: new THREE.Vector3(4.2, 0, zb(-4.6)), radius: 1.5, label: 'Grab a drink at the bar',
    action: async () => {
      player.frozen = true;
      const pick = await choice(['🍊 orange crush', '🍺 whatever\'s cold', '🥤 just a soda']);
      if (pick === -1) { player.frozen = false; return; }
      sfxChime();
      await dialogue.play(playingAsHector ? [
        { speaker: 'Hector', text: ['The crush. Vitamin C, technically a health drink. My bar. My rules. Carmen\'s rules technically, but she is upstairs.', 'The coldest one. The garage fridge never lies... wait. Wrong fridge. These are also mine. I am a man of many fridges.', 'A soda it is. Even the bartender answers to Carmen\'s water-with-every-meal policy.'][pick] },
      ] : [
        { speaker: 'Hector', text: ['Ah, the crush — vitamin C, technically a health drink.', 'Cold it is. The garage fridge never lies... wait. Wrong fridge. Never tell Carmen.', 'A soda! A person of restraint. I respect it and understand it not at all.'][pick] },
      ]);
      player.frozen = false;
    },
  });

  // ============ GABRIELLA'S DORM BOXES — packed for yale. the jocelin quest ============
  {
    const cardM = new THREE.MeshStandardMaterial({ color: 0xb0864e, roughness: 0.9 });
    const cardM2 = new THREE.MeshStandardMaterial({ color: 0xa07840, roughness: 0.9 });
    const tapeM = new THREE.MeshStandardMaterial({ color: 0xd8cfb8, roughness: 0.7 });
    const bx = -9.2, bz = zb(-5.9);
    const mkbox = (w, h, d, x, y, z, m) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      b.position.set(x, y, z);
      b.castShadow = true;
      IN.add(b);
      // packing tape strip across the top — reads 'sealed box' instantly
      const tp = new THREE.Mesh(new THREE.BoxGeometry(w * 0.2, 0.012, d * 1.02), tapeM);
      tp.position.set(x, y + h / 2 + 0.008, z);
      IN.add(tp);
    };
    mkbox(0.62, 0.5, 0.62, bx, 0.25, bz, cardM);
    mkbox(0.62, 0.5, 0.62, bx + 0.72, 0.25, bz + 0.1, cardM2);
    mkbox(0.62, 0.5, 0.62, bx + 0.36, 0.25, bz + 0.72, cardM);
    mkbox(0.58, 0.44, 0.58, bx + 0.3, 0.72, bz + 0.3, cardM2);
    mkbox(0.5, 0.4, 0.5, bx + 0.75, 0.68, bz + 0.75, cardM);
    // marker-penned labels — 'YALE — GABRIELLA — DORM' energy
    const labT = ctex(128, 96, (x) => {
      x.fillStyle = '#f2ecdc'; x.fillRect(0, 0, 128, 96);
      x.fillStyle = '#2a2a2a'; x.font = 'bold 24px Arial'; x.textAlign = 'center';
      x.fillText('SEND TO YALE', 64, 38);
      x.font = 'bold 17px Arial';
      x.fillText('GABRIELLA — DORM', 64, 62);
      x.font = 'bold 14px Arial'; x.fillStyle = '#a03030';
      x.fillText('FRAGILE: lights', 64, 82);
    }, 1, 1);
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.38), new THREE.MeshBasicMaterial({ map: labT }));
    lab.position.set(bx + 0.3, 0.72, bz + 0.3 + 0.3);
    IN.add(lab);
    const labT2 = ctex(128, 96, (x) => {
      x.fillStyle = '#f2ecdc'; x.fillRect(0, 0, 128, 96);
      x.fillStyle = '#2a2a2a'; x.font = 'bold 22px Arial'; x.textAlign = 'center';
      x.fillText('SEND TO YALE', 64, 34);
      x.font = 'bold 16px Arial';
      x.fillText('bedding + decor', 64, 58);
      x.font = 'bold 14px Arial'; x.fillStyle = '#a03030';
      x.fillText('do NOT open — mom', 64, 80);
    }, 1, 1);
    const lab2 = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.38), new THREE.MeshBasicMaterial({ map: labT2 }));
    lab2.position.set(bx + 1.06, 0.4, bz + 0.42);
    lab2.rotation.y = Math.PI / 5;
    IN.add(lab2);
    wall(bx - 0.5, bx + 1.5, bz - 0.5, bz + 1.5);
  }
  interactions.add({
    pos: new THREE.Vector3(-9.2, 0, zb(-4.9)), radius: 1.9, label: "Gabriella's dorm boxes",
    action: async () => {
      player.frozen = true;
      sfxChime();
      if (playingAsHector && hectorQuest.jocelinCalled && !hectorQuest.boxesChecked) {
        hectorQuest.boxesChecked = true;
        await dialogue.play([
          { speaker: 'Hector', text: 'Labeled and everything. YALE — DORM — GABRIELLA. When did she get old enough for college? Wasn\'t she selling lemonade at the cul-de-sac last Tuesday?' },
          { speaker: 'Hector', text: 'Bedding. Decorations. The string lights. Jocelin — it is DONE. Tell your sister the bulldogs get the finest room in the dorm.' },
          { speaker: 'Carmen', text: 'Don\'t you DARE reopen those to reorganize, Hector! They are PACKED. They stay PACKED!' },
        ]);
        setObjective('boxes confirmed — the house is yours, hector. grill, bar, soccer: the dad trifecta.');
        try { localStorage.setItem('cp-done-boxes', '1'); } catch {}
      } else if (playingAsHector) {
        await dialogue.play([
          { speaker: 'Hector', text: 'Gabriella\'s dorm boxes. Yale. My baby at YALE. Carmen packed them — I was only allowed to carry and to weep quietly.' },
        ]);
      } else {
        await dialogue.play([
          { speaker: 'Christian', text: 'Moving boxes labeled for Yale — bedding, decorations, string lights. Someone\'s starting college. The tape job is professional-grade. Carmen energy.' },
        ]);
      }
      player.frozen = false;
    },
  });

  // ============ SOCCER — kick the ball around the basement ============
  interactions.add({
    pos: new THREE.Vector3(7, 0, zb(3.4)), radius: 1.6, label: 'Kick the soccer ball',
    action: async () => {
      if (ballState.active) return;
      ballState.active = true;
      showObjective('⚽ walk into the ball to dribble — score in the white goal! (kick it 3 times)', 4000);
    },
  });

  // guide beacon initial — the front door
  guideToHector(hero.group.position.z);

  // stacy's room exit shortcut visibility fix — it's always available in her room
  const srExit = interactions.items.find((i) => i.id === 'sr-exit');
  if (srExit) srExit.hidden = false;

  // arrived as hector from the map picker — he's unlocked, so the chain is already
  // done in spirit: open straight into dad free-roam with the jocelin quest live.
  let hectorHint;
  if ((localStorage.getItem('cp-character') || '') === 'hector' && !playingAsHector) {
    playingAsHector = true;
    closetState.started = true;
    closetState.done = true;
    hector.group.visible = false;
    if (shell._hectorInt) shell._hectorInt.pos.set(9999, 0, 9999);
    setObjective('you are hector. the house is yours — carmen is in the kitchen, the bar is downstairs.');
    hectorHint = setTimeout(() => { if (!hectorQuest.jocelinCalled) showObjective('something in the basement corner is stacked, taped, and judging you.', 6000); }, 16000);
  }

  return {
    dispose() {
      clearTimeout(hectorHint);
    },
    update(dt) {
      window.__sceneHooks = { interactions, player, christian: hero, self: this };
      // per-room camera zones — tight per-room rectangles so the orbit clamp
      // doesn't push the camera through walls in the smaller rooms.
      {
        const px = hero.group.position.x, pz = hero.group.position.z;
        let zone = 'out';
        if (pz > 150) zone = px < -12.2 ? 'stacy' : 'base';
        else if (pz > 60) {
          if (pz < zz(-5.6) && px > 13) zone = 'deck';
          else if (px < -4.8) zone = 'kitchen';
          else if (px > 15.4) zone = 'sunroom';
          else if (px > 4.8) zone = 'east';
          else zone = 'foyer';
        }
        if (zone !== this._camZone) {
          this._camZone = zone;
          const Z = {
            kitchen: [-13.3, -5.0, zz(-5.85), zz(1.75)],
            foyer: [-5.05, 5.05, zz(-5.95), zz(4.25)],
            east: [5.0, 15.3, zz(-5.85), zz(1.75)],
            sunroom: [15.6, 22.8, zz(-5.85), zz(1.75)],
            deck: [14.4, 23.4, zz(-13.2), zz(-6.0)],
            base: [-12.3, 12.3, zb(-8.3), zb(8.3)],
            stacy: [-20.0, -12.3, zb(-4.5), zb(4.5)],
            out: [-18, 18, -8, 17],
          }[zone];
          followCam.setRoom(Z[0], Z[1], Z[2], Z[3], zone === 'out' || zone === 'deck' ? 6.5 : 2.9);
          // zone music — party groove in the basement, warm house vibe upstairs
          try {
            const want = (zone === 'base' || zone === 'stacy') ? 'swap' : 'stacyhouse';
            if (window.__music && window.__music.scene !== want) window.__music.play(want);
          } catch {}
        }
      }
      player.update(dt);
      followCam.update(dt, hero.group.position);
      pickups.update(dt, hero.group.position);
      guide.update(dt, hero.group.position);
      const t = performance.now() / 1000;
      carmen.animateIdle(t);
      if (hector.group.visible) hector.animateIdle(t);
      // ceiling fans spin
      if (shell.fanBlades) shell.fanBlades.rotation.y += dt * 2.4;
      if (shell.fanBlades2) shell.fanBlades2.rotation.y += dt * 1.8;
      if (shell.fanBlades3) shell.fanBlades3.rotation.y += dt * 2.0;
      // disco ball rotates; lights pulse
      disco.rotation.y += dt * 0.8;
      discoL1.intensity = 4 + Math.sin(t * 5) * 1.6;
      discoL2.intensity = 4 + Math.sin(t * 5 + 2) * 1.6;
      // disco music in the basement — positional loop, only audible down there
      if (!this._disco) { try { this._disco = positionalLoop({ type: 'sine', freq: 120, x: 0, z: zb(2), maxDist: 14, gain: 0.05, rate: 2.2 }); } catch {} }
      if (this._disco) this._disco.update(hero.group.position.x, hero.group.position.z);

      // the jocelin call — S&H floors, the henderson customer, gabriella's dorm reminder.
      // fires once when hector (post-closet) wanders toward the boxes corner.
      if (playingAsHector && closetState.done && !hectorQuest.jocelinCalled && !player.frozen && !dialogue.active) {
        const hp2 = hero.group.position;
        if (hp2.z > 150 && Math.hypot(hp2.x - (-9.2), hp2.z - zb(-4.9)) < 4.5) {
          hectorQuest.jocelinCalled = true;
          (async () => {
            player.frozen = true;
            phoneOverlay('Jocelin 💛', true);
            await new Promise((r) => setTimeout(r, 1800));
            phoneOverlay('Jocelin 💛', false);
            await dialogue.play([
              { speaker: 'Jocelin', text: 'Dad! Quick thing — the Hendersons SIGNED. S&H Floors is officially doing their whole main level. Wide-plank white oak — the good stuff!' },
              { speaker: 'Hector', text: 'HA! The Henderson job! Jocelin — tell your mother the boat payment is safe!' },
              { speaker: 'Jocelin', text: 'Already told her. She said, and I quote, what boat. ALSO — did you finish packing Gabriella\'s dorm stuff? She starts at Yale in five minutes and mom says the basement is a disaster zone.' },
              { speaker: 'Hector', text: 'The boxes are packed. Mostly. ...I will go look at the boxes. Right now. Looking at them.' },
              { speaker: 'Jocelin', text: 'Go confirm the boxes, dad. Love you! Oh — the grout sample for the Henderson job is in the mail. Mom will know what it means. Byee!' },
            ]);
            setObjective('confirm gabriella\'s dorm boxes are packed — they\'re right there in the corner.');
            player.frozen = false;
          })();
        }
      }

      // soccer ball physics — walk into it to push it; goal detection
      {
        const bp = ball.position, hp = hero.group.position;
        const inBasement = hp.z > zb(-8.5) && hp.z < zb(8.5) && Math.abs(hp.x) < 12.5;
        if (inBasement) {
          const dx = bp.x - hp.x, dz = bp.z - hp.z;
          const d = Math.hypot(dx, dz);
          if (d < 0.55) {
            const push = 7.5;
            ballState.vx += (dx / (d || 1)) * push * dt * 12;
            ballState.vz += (dz / (d || 1)) * push * dt * 12;
          }
          bp.x += ballState.vx * dt;
          bp.z += ballState.vz * dt;
          ballState.vx *= Math.pow(0.45, dt);
          ballState.vz *= Math.pow(0.45, dt);
          // walls
          if (bp.x > 11.6) { bp.x = 11.6; ballState.vx = -ballState.vx * 0.4; }
          if (bp.x < -11.6) { bp.x = -11.6; ballState.vx = -ballState.vx * 0.4; }
          if (bp.z > zb(7.6)) { bp.z = zb(7.6); ballState.vz = -ballState.vz * 0.4; }
          if (bp.z < zb(-7.6)) { bp.z = zb(-7.6); ballState.vz = -ballState.vz * 0.4; }
          // goal! east goal mouth x > 11.2, z in zb 2.2..4.6
          if (bp.x > 11.1 && bp.z > zb(2.2) && bp.z < zb(4.6)) {
            ballState.goals++;
            sfxChime();
            showObjective('⚽ GOAL! #' + ballState.goals + ' — Hector applauds from the bar', 2500);
            bp.set(7, 0.16, zb(3.4));
            ballState.vx = ballState.vz = 0;
          }
          ball.rotation.x += ballState.vz * dt * 4;
          ball.rotation.z -= ballState.vx * dt * 4;
        }
      }

      const nearI = interactions.nearest(hero.group.position);
      const promptEl = document.getElementById('interact-prompt');
      if (nearI && !player.frozen) {
        promptEl.textContent = ('ontouchstart' in window ? 'tap — ' : 'E — ') + nearI.label;
        promptEl.classList.remove('hidden');
      } else if (promptEl) promptEl.classList.add('hidden');
      if (input.consumeInteract() && nearI && !player.frozen && performance.now() > tpCooldownUntil) nearI.action();
    },
  };
}
