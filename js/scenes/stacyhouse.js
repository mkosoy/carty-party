import * as THREE from 'three';
import { sfxChime, positionalLoop } from '../engine/sfx.js';
import { makePerson, playerIdentity } from '../engine/character.js';
import { FollowCam, PlayerController, Interactions, showObjective, setObjective, choice, GuideMarker } from '../engine/core.js';
import { woodFloor, brickWall, carpet } from '../engine/textures.js';

// Stacy's house — 104 Prettyman Dr, Rockville. Brick colonial: walk in the
// front door into the two-story foyer with the curved staircase and lantern
// chandelier. Kitchen left, living/family right, sunroom far right, deck out
// back, basement with the big sectional, bar, disco ball and soccer.
// Rebuilt from the Redfin listing photos.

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

// canvas texture helper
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

export async function stacyhouseScene(game) {
  const { scene, camera, input, dialogue, faces } = game;

  scene.background = new THREE.Color(0x9ab8d8); // bright winter day
  scene.fog = new THREE.Fog(0x9ab8d8, 60, 160);
  scene.add(new THREE.AmbientLight(0xfff4e4, 1.35));
  const sun = new THREE.DirectionalLight(0xfff0d8, 0.9);
  sun.position.set(8, 14, 10);
  sun.castShadow = true;
  if (window.__keyLight) window.__keyLight.castShadow = false; // one shadow pass only
  scene.add(sun);

  const ball = (r, m, x, y, z, parent) => {
    const s = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), typeof m === 'number' ? mat(m) : m);
    s.position.set(x, y, z);
    (parent || scene).add(s);
    return s;
  };
  const bounds = [];
  const wall = (x1, x2, z1, z2) => bounds.push({ minX: x1, maxX: x2, minZ: z1, maxZ: z2 });

  // ============================================================
  // EXTERIOR — the front of the house from the listing photo
  // ============================================================
  const ex = new THREE.Group();
  scene.add(ex);

  // lawn — bright green manicured grass with light snow dusting at edges
  const lawnT = ctex(128, 128, (x) => {
    x.fillStyle = '#4a7a3a'; x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 300; i++) {
      x.fillStyle = Math.random() < 0.5 ? '#54844' + '0' : '#446f34';
      x.fillRect(Math.random() * 128, Math.random() * 128, 2, 3);
    }
  }, 8, 6);
  const lawn = new THREE.Mesh(new THREE.BoxGeometry(34, 0.2, 18), new THREE.MeshStandardMaterial({ map: lawnT, roughness: 1 }));
  lawn.position.set(0, -0.1, 7);
  lawn.receiveShadow = true;
  ex.add(lawn);

  // street + sidewalk + driveway
  const street = new THREE.Mesh(new THREE.BoxGeometry(40, 0.22, 5), mat(0x4a4a4e));
  street.position.set(0, -0.09, 18.5);
  ex.add(street);
  const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(40, 0.24, 1.6), mat(0xb8b4ac));
  sidewalk.position.set(0, -0.08, 15.2);
  ex.add(sidewalk);
  // concrete walkway to the front door
  const walk = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.24, 13), mat(0xbcb8b0));
  walk.position.set(0.6, -0.07, 8);
  ex.add(walk);
  // driveway along the garage wing (west)
  const drive = new THREE.Mesh(new THREE.BoxGeometry(7, 0.22, 14), mat(0x6a6a6e));
  drive.position.set(-10.5, -0.08, 9.5);
  ex.add(drive);
  // black SUV in the driveway
  {
    const suv = new THREE.Group();
    box(1.9, 0.75, 4.4, 0x18181c, 0, 0.75, 0, suv);
    box(1.7, 0.6, 2.6, 0x101014, 0, 1.4, 0.2, suv);
    for (const [wx, wz] of [[-0.85, 1.4], [0.85, 1.4], [-0.85, -1.4], [0.85, -1.4]]) {
      const w = cyl(0.34, 0.34, 0.22, 0x0a0a0a, wx, 0.34, wz, suv, 12);
      w.rotation.z = Math.PI / 2;
    }
    suv.position.set(-10.5, 0, 7);
    suv.rotation.y = Math.PI / 2 + 0.15;
    ex.add(suv);
    wall(-12.6, -8.4, 4.8, 9.2);
  }

  // THE HOUSE — red brick colonial, grey hip roof, white trim
  const brickT = brickWall('#8a4a38', 10, 4);
  const brickM = new THREE.MeshStandardMaterial({ map: brickT, roughness: 0.9 });
  // main two-story block: x -6..7, facade at z=0
  const main = new THREE.Mesh(new THREE.BoxGeometry(13, 6.4, 6), brickM);
  main.position.set(0.5, 3.2, -3);
  main.castShadow = true;
  ex.add(main);
  // garage wing on the left, slightly lower, set forward a touch
  const gar = new THREE.Mesh(new THREE.BoxGeometry(6.5, 4.2, 5.4), brickM);
  gar.position.set(-9, 2.1, -2.6);
  gar.castShadow = true;
  ex.add(gar);
  // garage doors — two white panel doors facing the street (+z)
  for (const gx of [-10.6, -7.6]) {
    const gd = box(2.4, 2.6, 0.12, 0xf0f0ec, gx, 1.3, 0.14, ex);
    gd.castShadow = false;
    // panel lines
    for (let pi = 0; pi < 3; pi++) box(2.2, 0.04, 0.02, 0xd0d0cc, gx, 0.7 + pi * 0.8, 0.22, ex);
  }
  // hip roofs — gray shingles, sloped slabs
  const roofM = mat(0x5a5a60);
  const roof1 = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 5.6, 2.4, 4), roofM);
  roof1.rotation.y = Math.PI / 4;
  roof1.scale.set(1.5, 1, 0.75);
  roof1.position.set(0.5, 7.6, -3);
  ex.add(roof1);
  const roof2 = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 4.2, 1.8, 4), roofM);
  roof2.rotation.y = Math.PI / 4;
  roof2.scale.set(1.2, 1, 0.8);
  roof2.position.set(-9, 5.1, -2.6);
  ex.add(roof2);
  // white frieze board under the eaves
  box(13.2, 0.35, 6.1, 0xf2f2ee, 0.5, 6.45, -3, ex);

  // windows with white shutters — two stories, symmetric colonial
  function windowUnit(wx, wy, shutters = true, parentG = ex, zoff = 0.06) {
    const wg = new THREE.Group();
    box(0.95, 1.35, 0.08, 0xf2f2ee, 0, 0, 0, wg); // white frame
    box(0.8, 1.2, 0.09, 0x3a4a58, 0, 0, 0.005, wg); // dark glass
    box(0.04, 1.2, 0.1, 0xf2f2ee, 0, 0, 0.01, wg); // mullion v
    box(0.8, 0.04, 0.1, 0xf2f2ee, 0, 0, 0.01, wg); // mullion h
    if (shutters) {
      box(0.32, 1.35, 0.06, 0xd8d8d2, -0.66, 0, 0, wg);
      box(0.32, 1.35, 0.06, 0xd8d8d2, 0.66, 0, 0, wg);
    }
    wg.position.set(wx, wy, zoff);
    parentG.add(wg);
    return wg;
  }
  // upper floor: four windows across
  for (const wx of [-4.2, -1.9, 2.9, 5.2]) windowUnit(wx, 4.6);
  // lower floor windows flanking the portico
  for (const wx of [-4.2, -1.9, 2.9, 5.2]) windowUnit(wx, 1.8);

  // THE PORTICO — white columns, entablature, black door, balcony above
  {
    const pt = new THREE.Group();
    // two round columns + square pilasters feel
    for (const cx of [-0.85, 0.85]) {
      cyl(0.11, 0.13, 2.9, 0xf4f4f0, cx, 1.45, 0.55, pt, 12);
      box(0.3, 0.14, 0.3, 0xf4f4f0, cx, 0.07, 0.55, pt);
      box(0.28, 0.12, 0.28, 0xf4f4f0, cx, 2.86, 0.55, pt);
    }
    // entablature beam over the columns
    box(2.6, 0.35, 1.1, 0xf4f4f0, 0, 3.05, 0.45, pt);
    // the balcony: white floor slab, decorative railing, finials
    box(2.4, 0.12, 1.0, 0xf4f4f0, 0, 3.35, 0.45, pt);
    for (let bx = -1.05; bx <= 1.06; bx += 0.21) {
      cyl(0.025, 0.025, 0.65, 0xf4f4f0, bx, 3.75, 0.9, pt, 6);
    }
    box(2.35, 0.07, 0.07, 0xf4f4f0, 0, 4.08, 0.9, pt);
    // urn finials at balcony corners — the little white ornaments in the photo
    for (const fx of [-1.1, 1.1]) {
      cyl(0.02, 0.09, 0.28, 0xf4f4f0, fx, 4.2, 0.45, pt, 8);
    }
    // black front door with brass handle + sidelights
    box(1.05, 2.25, 0.1, 0x141416, 0, 1.15, 0.08, pt);
    box(0.06, 0.06, 0.06, 0xd0a030, 0.35, 1.1, 0.15, pt);
    box(0.28, 2.25, 0.08, 0x9ab8c8, -0.68, 1.15, 0.08, pt);
    box(0.28, 2.25, 0.08, 0x9ab8c8, 0.68, 1.15, 0.08, pt);
    // arched fanlight window above the door (second story center)
    box(1.0, 1.1, 0.08, 0xd8e4ea, 0, 4.6, 0.06, pt);
    const arch = cyl(0.5, 0.5, 0.08, 0xd8e4ea, 0, 5.15, 0.06, pt, 16);
    arch.rotation.x = Math.PI / 2;
    box(0.05, 1.6, 0.09, 0xf4f4f0, 0, 4.95, 0.07, pt);
    // house number
    const numT = ctex(64, 128, (x) => {
      x.fillStyle = '#f4f4f0'; x.fillRect(0, 0, 64, 128);
      x.fillStyle = '#222'; x.font = 'bold 44px Arial'; x.textAlign = 'center';
      x.fillText('1', 32, 42); x.fillText('0', 32, 82); x.fillText('4', 32, 122);
    });
    const num = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.44), new THREE.MeshBasicMaterial({ map: numT }));
    num.position.set(0.82, 1.6, 0.12);
    pt.add(num);
    pt.position.set(0.5, 0, 0);
    ex.add(pt);
  }

  // young tree in the front yard — the photo's leafless-ish sapling
  {
    cyl(0.09, 0.13, 2.6, 0x4a3828, 4.2, 1.3, 7.5, ex, 8);
    for (const [fx, fy, fz, s] of [[4.2, 3.1, 7.5, 1.15], [3.7, 2.7, 7.2, 0.8], [4.7, 2.8, 7.8, 0.75]]) {
      const fol = new THREE.Mesh(new THREE.SphereGeometry(s, 8, 6), mat(0x3a6a2e));
      fol.position.set(fx, fy, fz);
      fol.scale.y = 0.75;
      ex.add(fol);
    }
    wall(3.9, 4.5, 7.2, 7.8);
  }
  // foundation shrubs along the facade
  for (const [sx, sz, ss] of [[-4.5, 0.9, 0.55], [-2.6, 0.9, 0.45], [3.4, 0.9, 0.6], [5.0, 0.9, 0.5], [-1.2, 0.9, 0.4], [2.0, 0.9, 0.42]]) {
    const sh = new THREE.Mesh(new THREE.SphereGeometry(ss, 7, 5), mat(0x2e5a26));
    sh.position.set(sx, ss * 0.7, sz);
    sh.scale.y = 0.8;
    ex.add(sh);
    wall(sx - ss, sx + ss, sz - ss, sz + ss);
  }
  // black mailbox on a post by the driveway
  {
    cyl(0.04, 0.04, 1.1, 0x1a1a1e, -5.4, 0.55, 13.8, ex, 6);
    box(0.5, 0.28, 0.28, 0x141418, -5.4, 1.2, 13.8, ex);
    wall(-5.7, -5.1, 13.5, 14.1);
  }
  // exterior collision: street fence + yard edges + house face
  wall(-20, 20, 15.8, 16.4); // don't cross into the street beyond sidewalk edge — actually keep player in yard
  wall(-20, -16.4, -2, 20);
  wall(16.4, 20, -2, 20);
  wall(-16, 16, -0.6, 0.3); // the house face — except the door interaction happens before contact
  wall(-20, 20, 20.4, 21);

  // ============================================================
  // INTERIOR — offset z +100. Foyer first: THE entry view.
  // ============================================================
  const IN = new THREE.Group();
  scene.add(IN);
  const Z0 = 100; // interior z-origin offset
  const zz = (z) => z + Z0;

  // flooring: rich reddish-brown hardwood like the photos
  const hardT = woodFloor('#8a5230', 6, 5);
  const hardM = new THREE.MeshStandardMaterial({ map: hardT, roughness: 0.35, metalness: 0.05 });

  // ---- FOYER: x -4.2..4.2, z 94..102 (world zz) — two stories tall ----
  {
    // floor segmented around the basement stairwell opening (x -5.0..-3.4, zz 0.25..1.75)
    // so the stairwell is a REAL hole you can see steps descending into
    const seg = (w, d, x, z) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.2, d), hardM);
      m.position.set(x, -0.1, z);
      m.receiveShadow = true;
      IN.add(m);
    };
    seg(11, 6.75, 0, zz(-2.875));   // north of the hole (zz -6.25..0.5)
    seg(11, 2.75, 0, zz(3.125));    // south of the hole (zz 1.75..4.5)
    seg(6.0, 1.5, 2.5, zz(1.0));    // east of the hole (x -0.5..5.5)
    seg(0.5, 1.5, -5.25, zz(1.0));  // west sliver (x -5.5..-5.0)
  }
  const cream = mat(0xe8e2d4);
  const creamWall = (w, h, d, x, y, z) => { const m = box(w, h, d, 0xe8e2d4, x, y, z, IN); return m; };
  // foyer walls — south wall holds the front door opening
  creamWall(11, 7, 0.3, -3.75, 3.5, zz(4.2));   // south wall left of door
  creamWall(3.4, 7, 0.3, 3.8, 3.5, zz(4.2));   // south wall right of door (door gap x -0.5..0.9)
  creamWall(11, 7, 0.3, 0, 3.5, zz(-6.2));     // north (back) wall — staircase wall
  // west + east walls are SEGMENTED around the cased openings (door gap zz -1.2..1.2) —
  // no more walking through a solid-looking wall: there's a real visible doorway
  for (const wx of [-5.35, 5.35]) {
    creamWall(0.3, 7, 4.9, wx, 3.5, zz(-3.6));   // upper segment (zz -6.05..-1.15)
    creamWall(0.3, 7, 2.9, wx, 3.5, zz(2.65));   // lower segment (zz 1.2..4.1)
    creamWall(0.3, 4.5, 2.4, wx, 4.75, zz(0));   // header above the opening (from y2.5 up)
  }
  // foyer bounds with door gaps handled by teleport flow
  wall(-5.2, 5.2, zz(3.9), zz(4.5));   // south — re-opened by door interaction teleport anyway
  wall(-5.2, 5.2, zz(-6.5), zz(-6.0)); // north
  wall(-5.6, -5.2, zz(-6.2), zz(-1.2)); // west upper segment
  wall(-5.6, -5.2, zz(1.2), zz(4.2));  // west lower segment — door gap zz -1.2..1.2
  wall(5.2, 5.6, zz(-6.2), zz(-1.2));  // east upper
  wall(5.2, 5.6, zz(1.2), zz(4.2));    // east lower — door gap zz -1.2..1.2

  // white wainscoting strip along the foyer walls (photo detail)
  for (const [wx, wz, ww, rot] of [[0, zz(-6.0), 10.4, 0], [-5.2, zz(-1), 10.2, 1], [5.2, zz(-1), 10.2, 1]]) {
    const wains = box(ww, 0.9, 0.06, 0xf4f4f0, wx, 0.45, wz, IN);
    if (rot) { wains.rotation.y = Math.PI / 2; wains.position.x = wx; }
  }

  // THE STAIRCASE — the centerpiece. Ascends along the back wall to the west,
  // white balusters, oak handrail, white risers + wood treads.
  {
    const stair = new THREE.Group();
    const oak = mat(0x8a5a30);
    const whiteM = mat(0xf4f4f0);
    const treadM = new THREE.MeshStandardMaterial({ color: 0x9a6238, roughness: 0.4 });
    const steps = 11;
    const rise = 0.28, run = 0.42;
    // straight run hugging the back wall going up westward (right-to-left as you enter)
    for (let i = 0; i < steps; i++) {
      const sx = 1.8 - i * run;
      const sy = i * rise;
      // tread
      box(run + 0.04, 0.12, 1.15, treadM, sx, sy + rise - 0.06, zz(-5.3), stair);
      // riser
      box(run + 0.04, rise, 1.05, whiteM, sx, sy + rise / 2, zz(-5.32), stair);
    }
    // solid stringer panel under the run (the white wall-side base in the photo)
    const strL = box(steps * run + 0.3, steps * rise + 0.35, 0.08, whiteM, 1.8 - (steps - 1) * run / 2, (steps * rise) / 2 - 0.1, zz(-5.92), stair);
    strL.rotation.x = 0;
    // balusters along the open edge of the run
    for (let i = 0; i < steps; i++) {
      const sx = 1.8 - i * run;
      const sy = i * rise + rise;
      cyl(0.022, 0.022, 0.85, 0xf4f4f0, sx, sy + 0.42, zz(-4.85), stair, 6);
    }
    // curved flare at the base — the bottom two steps bow outward into the room
    // (the photo's signature curved commode step), wider and rounded
    {
      const f1 = box(0.55, 0.12, 1.45, treadM, 2.15, 0.02, zz(-5.15), stair);
      f1.rotation.y = 0.35;
      const f2 = box(0.5, 0.12, 1.35, treadM, 2.35, -0.001, zz(-5.0), stair);
      f2.rotation.y = 0.7;
      f2.position.y = 0.01;
      // white curved riser beneath the flare
      box(0.55, 0.26, 1.4, whiteM, 2.15, -0.001, zz(-5.15), stair).rotation.y = 0.35;
    }
    // oak handrail — angled along the run
    const railLen = Math.hypot(steps * run, steps * rise);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(railLen, 0.09, 0.12), oak);
    rail.position.set(1.8 - (steps - 1) * run / 2, (steps * rise) / 2 + 1.05, zz(-4.85));
    rail.rotation.z = Math.atan2(steps * rise, steps * run);
    stair.add(rail);
    // newel posts — the chunky round oak posts at base and top (photo: big round bottom newel)
    cyl(0.11, 0.13, 1.15, 0x8a5a30, 1.95, 0.57, zz(-4.85), stair, 10);
    ball(0.13, 0x7a4e28, 1.95, 1.22, zz(-4.85), stair);
    cyl(0.11, 0.13, 1.15, 0x8a5a30, 1.8 - (steps - 1) * run - 0.1, steps * rise + 0.57, zz(-4.85), stair, 10);
    ball(0.12, 0x7a4e28, 1.8 - (steps - 1) * run - 0.1, steps * rise + 1.22, zz(-4.85), stair);
    // upper landing: rail continuing across the second-story overlook
    const landY = steps * rise + 0.1;
    box(2.2, 0.1, 1.6, treadM, 1.8 - (steps - 1) * run - 1.2, landY - 0.05, zz(-5.2), stair); // landing slab
    for (let lx = 0; lx < 8; lx++) {
      cyl(0.022, 0.022, 0.85, 0xf4f4f0, 1.8 - (steps - 1) * run - 2.1 + lx * 0.28, landY + 0.45, zz(-4.6), stair, 6);
    }
    box(2.3, 0.09, 0.12, oak, 1.8 - (steps - 1) * run - 1.1, landY + 0.9, zz(-4.6), stair);
    // upstairs overlook running further along the back wall — white balcony face + balusters + oak rail
    box(7.5, 0.72, 0.1, whiteM, -0.6, landY + 0.36, zz(-5.85), stair);
    for (let lx = 0; lx < 26; lx++) {
      cyl(0.02, 0.02, 0.8, 0xf4f4f0, -4.2 + lx * 0.29, landY + 1.1, zz(-5.8), stair, 6);
    }
    box(7.6, 0.09, 0.12, oak, -0.6, landY + 1.55, zz(-5.8), stair);
    IN.add(stair);
    wall(-3.2, 2.2, zz(-6.0), zz(-4.6)); // staircase is not climbable (decor) — collision block
  }

  // THE LANTERN CHANDELIER — hexagonal double-tier black iron lantern (the photo's
  // exact fixture): crown scroll, wide belly rim, tapered lower tier, candle cluster.
  {
    const ch = new THREE.Group();
    const iron = mat(0x1a1a1a);
    const hex = (r, y, h = 0.05) => {
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 6), iron);
      ring.position.y = y;
      ch.add(ring);
      return ring;
    };
    // hex rims: crown, belly (widest), waist, lower tier, bottom finial taper
    hex(0.16, 0.0);            // crown ring
    hex(0.42, -0.5);           // belly rim — widest point
    hex(0.3, -1.05);           // waist
    hex(0.34, -1.35);          // lower-tier rim (the photo's second hexagon)
    hex(0.14, -1.62);          // bottom taper ring
    // iron ribs connecting the rims at the 6 hex vertices
    const rib = (r1, y1, r2, y2) => {
      for (let v = 0; v < 6; v++) {
        const a = v * Math.PI / 3;
        const x1 = Math.cos(a) * r1, z1 = Math.sin(a) * r1;
        const x2 = Math.cos(a) * r2, z2 = Math.sin(a) * r2;
        const len = Math.hypot(x2 - x1, y2 - y1, z2 - z1);
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.03, len, 0.03), iron);
        bar.position.set((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
        bar.lookAt(x2, y2, z2);
        bar.rotateX(Math.PI / 2);
        ch.add(bar);
      }
    };
    rib(0.16, 0.0, 0.42, -0.5);    // upper flare
    rib(0.42, -0.5, 0.3, -1.05);   // belly taper
    rib(0.3, -1.05, 0.34, -1.35);  // waist to lower tier
    rib(0.34, -1.35, 0.14, -1.62); // bottom taper
    // glass panels — hexagonal shell, smoky clear
    const glassM = new THREE.MeshStandardMaterial({ color: 0xd8e8f0, transparent: true, opacity: 0.15, roughness: 0.1, side: THREE.DoubleSide });
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.28, 0.95, 6, 1, true), glassM);
    glass.position.y = -0.72;
    ch.add(glass);
    const glass2 = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.2, 0.3, 6, 1, true), glassM);
    glass2.position.y = -1.28;
    ch.add(glass2);
    // candle cluster — 6 candles in a ring, warm flames
    for (let ci = 0; ci < 6; ci++) {
      const a = ci * Math.PI / 3;
      const cx = Math.cos(a) * 0.13, cz = Math.sin(a) * 0.13;
      cyl(0.018, 0.018, 0.2, 0xf4f0e0, cx, -0.85, cz, ch, 6);
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffd890 }));
      fl.position.set(cx, -0.72, cz);
      ch.add(fl);
    }
    // center stem + crown finial curl
    cyl(0.02, 0.02, 1.6, 0x1a1a1a, 0, -0.8, 0, ch, 6);
    ball(0.05, 0x1a1a1a, 0, -1.68, 0, ch);
    // chain up to the ceiling vault
    cyl(0.014, 0.014, 1.9, 0x282828, 0, 1.0, 0, ch, 6);
    ch.position.set(0, 5.6, zz(-2.0));
    IN.add(ch);
    // warm point light inside the lantern
    const ll = new THREE.PointLight(0xffe0b0, 14, 12);
    ll.position.set(0, 4.6, zz(-2.0));
    IN.add(ll);
  }

  // the gold French vitrine cabinet at the stair base + flowers on top
  {
    const vit = new THREE.Group();
    const gold = new THREE.MeshStandardMaterial({ color: 0xc8a038, roughness: 0.35, metalness: 0.4 });
    box(0.8, 1.05, 0.42, gold, 0, 0.75, 0, vit);
    box(0.66, 0.75, 0.02, new THREE.MeshStandardMaterial({ color: 0x9ab8a8, transparent: true, opacity: 0.35 }), 0, 0.8, 0.22, vit);
    // cabriole legs — little curved gold feet
    for (const [lx, lz] of [[-0.33, -0.15], [0.33, -0.15], [-0.33, 0.15], [0.33, 0.15]]) {
      cyl(0.03, 0.05, 0.24, gold, lx, 0.12, lz, vit, 6);
    }
    // vase with white/pink flowers on top
    cyl(0.07, 0.1, 0.2, 0x7a9a8a, 0, 1.38, 0, vit, 8);
    for (let fi = 0; fi < 5; fi++) {
      const bl = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), mat(fi % 2 ? 0xf0e0e8 : 0xf6f0f0));
      bl.position.set((Math.random() - 0.5) * 0.24, 1.56 + Math.random() * 0.1, (Math.random() - 0.5) * 0.2);
      vit.add(bl);
    }
    vit.position.set(1.35, 0, zz(-4.2));
    IN.add(vit);
    wall(0.8, 1.9, zz(-4.5), zz(-3.9));
  }

  // under-stairs closet door — the small white door in the photo, slightly ajar
  {
    box(0.85, 1.9, 0.08, 0xf4f4f0, -1.4, 0.95, zz(-4.62), IN).rotation.y = -0.12;
    ball(0.03, 0x8a6a3a, -1.15, 0.95, zz(-4.5), IN);
    // cased opening trim around the kitchen + living doorways (photo detail)
    for (const [dx, rot] of [[-5.2, 0], [5.2, 0]]) {
      box(0.12, 2.5, 0.12, 0xf4f4f0, dx, 1.25, zz(-1.25), IN);
      box(0.12, 2.5, 0.12, 0xf4f4f0, dx, 1.25, zz(1.25), IN);
      box(0.14, 0.14, 2.6, 0xf4f4f0, dx, 2.56, zz(0), IN);
    }
    // crown molding strip along the foyer walls at the vault spring line
    box(10.6, 0.12, 0.1, 0xf4f4f0, 0, 4.42, zz(-5.98), IN);
    box(0.1, 0.12, 10.4, 0xf4f4f0, -5.28, 4.42, zz(-1), IN);
    box(0.1, 0.12, 10.4, 0xf4f4f0, 5.28, 4.42, zz(-1), IN);
  }

  // THE COLUMNS — full two-story white paneled square columns flanking the entry
  // view (the photo's defining feature): tiered pedestal base, recessed panel
  // molding on the shaft, capital at the vault.
  for (const cx of [-1.95, 1.95]) {
    const colM = mat(0xf4f4f0);
    const colG = new THREE.Group();
    // pedestal base — two tiers
    box(0.62, 0.22, 0.62, colM, 0, 0.11, 0, colG);
    box(0.52, 0.18, 0.52, colM, 0, 0.31, 0, colG);
    // shaft — full height of the vault
    const shaftH = 5.9;
    box(0.44, shaftH, 0.44, colM, 0, 0.4 + shaftH / 2, 0, colG);
    // recessed panel molding: thin raised strips outlining panels on each face.
    // two panel tiers per face, matching the photo's tall double-panel look.
    for (let face = 0; face < 4; face++) {
      const fg = new THREE.Group();
      fg.rotation.y = face * Math.PI / 2;
      for (const [py, ph] of [[1.3, 1.7], [3.7, 2.1]]) {
        // vertical strips
        box(0.025, ph, 0.02, 0xe8e6dc, -0.14, py, 0.225, fg);
        box(0.025, ph, 0.02, 0xe8e6dc, 0.14, py, 0.225, fg);
        // horizontal strips top + bottom of panel
        box(0.29, 0.025, 0.02, 0xe8e6dc, 0, py - ph / 2, 0.225, fg);
        box(0.29, 0.025, 0.02, 0xe8e6dc, 0, py + ph / 2, 0.225, fg);
      }
      colG.add(fg);
    }
    // capital — two tiers flaring out, then the abacus
    box(0.54, 0.16, 0.54, colM, 0, 0.4 + shaftH + 0.08, 0, colG);
    box(0.66, 0.14, 0.66, colM, 0, 0.4 + shaftH + 0.23, 0, colG);
    box(0.56, 0.3, 0.56, colM, 0, 0.4 + shaftH + 0.44, 0, colG);
    colG.position.set(cx, 0, zz(-1.6));
    IN.add(colG);
    wall(cx - 0.28, cx + 0.28, zz(-1.88), zz(-1.32));
  }
  // entablature band the columns carry — horizontal trim running across the side
  // walls at capital height, separating lower walls from the vault flare
  for (const ex of [-5.15, 5.15]) {
    box(0.35, 0.35, 10.8, 0xf4f4f0, ex, 4.55, zz(-1), IN).rotation.y = 0;
  }
  box(10.6, 0.35, 0.3, 0xf4f4f0, 0, 4.55, zz(-6.05), IN);

  // ============================================================
  // write continuation in part 2 — appended below
  // ============================================================
  return buildRest(game, { scene, camera, input, dialogue, faces }, { IN, ex, bounds, wall, zz, Z0, hardM, cream });
}

// part 2 lives in the same file below — rooms, basement, NPCs, loop
import { buildRest } from './stacyhouse2.js';
