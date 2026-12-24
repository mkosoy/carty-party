import * as THREE from 'three';
import { animateBody, dance, makeBody, skatePose } from './body.js';
import { fabricWeave } from './textures.js';
import { npcFace } from './textures.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Character builder v3 — quality-bar pass. Human-proportioned bodies with
// layered clothing detail (collars, cuffs, hems, belts, boots), sculpted
// multi-piece hair, and illustrated portrait faces on the cast. NPCs get
// procedural faces. Everything stays procedural + texture-light so it runs
// on mobile.
const texLoader = new THREE.TextureLoader();

function makeNameTag(name) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(10,14,24,0.55)';
  const w = Math.max(90, ctx.measureText ? 100 : 100);
  // pill background
  ctx.beginPath();
  ctx.roundRect(28, 8, 200, 48, 24);
  ctx.fill();
  ctx.fillStyle = '#ffe9b8';
  ctx.font = 'bold 30px Georgia';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, 128, 33);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true, sizeAttenuation: false }));
  sp.scale.set(0.16, 0.04, 1);
  sp.renderOrder = 5;
  return sp;
}

// Bake rigid clothing into the local coordinates of each animated joint.
// Vertex colors retain the seams, buttons and separate garment colors.
function sew(group, exclude = []) {
  const parts = group.children.filter(part => part.isMesh && part.material.isMeshStandardMaterial
    && !exclude.includes(part));
  if (parts.length < 2) return;
  const surfaces = parts.map(part => {
    part.updateMatrix();
    const geometry = part.geometry.applyMatrix4(part.matrix);
    const count = geometry.attributes.position.count;
    const colors = new Float32Array(count * 3);
    for (let i=0; i<count; i++) part.material.color.toArray(colors, i*3);
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geometry;
  });
  const material = parts[0].material.clone();
  material.color.set(0xffffff);
  material.vertexColors = true;
  group.remove(...parts);
  group.add(new THREE.Mesh(mergeGeometries(surfaces), material));
}

// Each portrait crop is aligned at the eyes and chin. The model supplies
// depth for the bridge, cheeks and jaw when the camera turns.
const portraitModels = {
  'assets/faces2/gavin.webp': {
    skin: 0xc59070, jaw: .42, cut: 'swept',
    colors: [0x634732, 0x947359, 0x815e40, 0xb28d66],
  },
  'assets/faces2/susan.webp': {
    skin: 0xd2a38a, jaw: .47, cut: 'waves',
    colors: [0xb99477, 0xd9b89e, 0xc4a488, 0xe8c7a8],
  },
  'assets/gig-kim.webp': {
    skin: 0xb87557, jaw: .25, cut: 'fade', breadth: 1.1,
    colors: [0x17141a],
  },
  'assets/faces2/meg.webp': {
    skin: 0xe9b397, jaw: .48, cut: 'waves',
    colors: [0x9e6844, 0xc68c62, 0x99603f, 0xd8a27b],
  },
  'assets/faces2/rico.webp': {
    skin: 0xd39c89, jaw: .32, cut: 'brushed', breadth: 1.04,
    colors: [0x453531, 0x7a6966, 0x514743, 0x897672],
  },
  'assets/faces2/christian.png': {
    skin: 0xc99578, jaw: .30, cut: 'swept', breadth: .98,
    colors: [0x39231a, 0x533729, 0x493028, 0x604130],
  },
  'assets/faces2/stacy.png': {
    skin: 0xe1a28c, jaw: .52, cut: 'straight',
    colors: [0x211619, 0x291b1a, 0x170f15, 0x352122],
  },
  'assets/faces2/kylie.png': {
    skin: 0xe4ae98, jaw: .46, cut: 'waves',
    colors: [0xc8ab83, 0xe1c394, 0xd5ba96, 0xf3d9ae],
  },
  'assets/faces2/mark.png': {
    skin: 0xc8886c, jaw: .38, cut: 'brushed', breadth: 1.04,
    colors: [0x493125, 0x63442f, 0x50352a, 0x775740],
  },
  'assets/faces2/olivia.png': {
    skin: 0xdf9c84, jaw: .57, cut: 'waves', breadth: .96,
    colors: [0x130f15, 0x21161b, 0x1c1114, 0x2e2024],
  },
  'assets/faces2/mikey.png': {
    skin: 0xc68d71, jaw: .48, cut: 'buzz', breadth: 1.06,
    colors: [0x352d2a],
  },
  'assets/faces2/jocelin.png': {
    skin: 0xd99575, jaw: .54, cut: 'waves',
    colors: [0x271815, 0x35201b, 0x1b1212, 0x492f27],
  },
  'assets/faces2/hector.png': {
    skin: 0xb87050, jaw: .32, cut: 'brushed', breadth: 1.08,
    colors: [0x151116, 0x211d22, 0x19181a, 0x28222a],
  },
  'assets/faces2/carmen.png': {
    skin: 0xac664e, jaw: .42, cut: 'straight', breadth: 1.04,
    colors: [0x2b1915, 0x271a16, 0x191212, 0x3d221b],
  },
  'assets/faces2/ginny.png': {
    skin: 0xc38c69, jaw: .47, cut: 'tucked', breadth: .98,
    colors: [0x161519, 0x201d21, 0x0d0c10, 0x2c2528],
  },
};

function portraitFace(radius, detail, taper, closeUp) {
  const geo = new THREE.PlaneGeometry(2,2,detail,detail);
  const p = geo.attributes.position;
  if (closeUp) {
    geo.morphTargetsRelative = true;
    geo.morphAttributes.position = [0,1].map(() => new THREE.Float32BufferAttribute(new Float32Array(p.count*3),3));
  }
  for (let i=0; i<p.count; i++) {
    const u = p.getX(i), v = p.getY(i);
    // Tuck the outer rows inside the hair cap so neither the background
    // corners of the photograph nor a flat edge show above the forehead.
    const crown = Math.max(0, (v - .42) / .58) ** 2;
    const jaw = Math.max(0, -v - .35);
    const width = (.87 - jaw * jaw * taper) * (1 - .84*crown);
    const height = v + jaw * u * u * .56 - .08*crown;
    const bridge = .095 * Math.exp(-u*u*44 - (v+.21)**2 * 18);
    let z = Math.cos(u * 1.24) * (1.02 - .38 * height * height - .53*crown) + bridge;
    const x = width * u * (1.12 - .12*u*u);
    if (closeUp) {
      // Fit the crop around the chin instead of wrapping the shirt and
      // background onto the jaw. Shape the nose tip, cheekbones and mouth.
      const cheek = Math.abs(u)-.47;
      z += .085*Math.exp(-cheek*cheek*18-(v+.22)**2*25);
      z += .097*Math.exp(-u*u*68-(v+.24)**2*92);
      z += .072*Math.exp(-u*u*7-(v+.52)**2*43);
      z -= .22*jaw*jaw;
      geo.attributes.uv.setXY(i,.5+u*(.49-.2*jaw),.5+.49*v+.25*jaw*u*u);
      const [blink, sing] = geo.morphAttributes.position;
      const eye = Math.exp(-(((Math.abs(u)-.36)/.17)**4));
      const lid = THREE.MathUtils.smoothstep(v,-.044,.092)*(1-THREE.MathUtils.smoothstep(v,.092,.24));
      blink.setY(i,-radius*.119*eye*lid);
      sing.setY(i,-radius*.08*Math.exp(-u*u*4)*THREE.MathUtils.smoothstep(-v,.47,.64));
    }
    p.setXYZ(i, radius*x, radius*height, radius*z);
  }
  geo.computeVertexNormals();
  return geo;
}

function portraitHair(head, radius, {colors, cut}, closeUp) {
  const locks = new THREE.Group();
  const mobile = window.__lowPower;
  const short = cut === 'swept' || cut === 'brushed';
  const straight = cut === 'straight' || cut === 'tucked';
  const part = straight ? .24 : 0;
  const steps = closeUp ? 22 : short ? 10 : mobile ? 14 : 22;
  const count = closeUp ? (mobile ? 16 : 26) : 8;
  const sides = mobile ? 5 : 8;
  for (const side of [-1,1]) {
    for (let i=0; i<count; i++) {
      const a = i * Math.PI / (count*2-1);
      const x = side * Math.cos(a);
      const z = -Math.sin(a);
      const path = cut === 'brushed' ? [] : [
        [part + side*.04,1.03,.23+z*.8],
        [part*.55+x*.64,.94,.54+z*1.24],
        [x,.38,.42+z*1.48],
      ];
      if (cut === 'brushed') {
        const offset = side * i/count;
        const slope = Math.sqrt(1-offset*offset);
        path.push([offset*.85,.72*slope,.56*slope],
          [offset*.95,(1.02+.06*Math.sin(i*3))*slope,.24*slope],
          [offset*.96,.77*slope,-.52*slope],
          [offset*.92,.04,-.96*slope],
          [offset*.78,-.48,-.73*slope]);
      } else if (short) {
        // Swept behind the ears, with a slight outward curl at the nape.
        path.push([x*.98,-.03,.16+z*1.18], [x*.87,-.48,-.26+z*.62],
          [x*.98,-.82+.12*Math.cos(i),-.46+z*.27]);
      } else {
        const length = (straight ? 2.74 : 3.22) + .28*Math.sin(i*4 + side);
        path.push([x*1.04,-.41,.35+z*1.54], [x*1.18,-1.16,.36+z*1.68]);
        if (!straight) path.push([x*1.08,-1.85,.44+z*1.72], [x*1.24,-2.49,.58+z*1.82]);
        path.push([x*1.12,-length,.72+z*1.92]);
      }
      const points = path.map(([px,py,pz],index) => {
        if (closeUp) {
          px += .048*Math.sin(7*i+index*1.2+side) + .09*Math.max(0,py);
          py += .065*Math.cos(i*5+side+index*.4);
          pz += .042*Math.sin(i*2.7+index);
        }
        const tuck = cut === 'tucked' ? .45 * THREE.MathUtils.smoothstep(-py, -.8, 0) : 0;
        return new THREE.Vector3(px,py,pz-tuck).multiplyScalar(radius);
      });
      const curve = new THREE.CatmullRomCurve3(points);
      const thickness = closeUp ? .137+.038*Math.sin(i*9) : cut === 'brushed' ? .14 : .23;
      const geo = new THREE.TubeGeometry(curve,steps,radius*thickness,sides,false);
      const p = geo.attributes.position;
      const point = new THREE.Vector3();
      for (let j=0; j<=steps; j++) {
        const t = j/steps;
        const center = curve.getPointAt(t);
        for (let k=0; k<=sides; k++) {
          const index = j*(sides+1)+k;
          point.fromBufferAttribute(p,index).lerp(center,.95*t**5);
          p.setXYZ(index,point.x,point.y,point.z);
        }
      }
      if (closeUp) geo.computeVertexNormals();
      const mat = new THREE.MeshStandardMaterial({color:colors[(i+1+side)%4],roughness:.58});
      locks.add(new THREE.Mesh(geo,mat));
    }
  }
  sew(locks);
  head.add(locks);
}

export function makePerson({
  photo = null,
  skin = 0xd9a066,
  hair = 0x3a2a1a,
  top = 0x4a6fa5,
  bottom = 0x2c2c34,
  shoes = 0x2a2422,
  scale = 1,
  hairStyle = 'short', // 'short' | 'long' | 'bun' | 'curly' | 'receding' | 'none'
  height = 1,
  jacket = false,       // open jacket layer over the torso
  collar = true,
  outfit = null,        // auto-varied when null
  name = null,
  party = false,       // anonymous crowd dancer — skips shadow casting (perf)
  closeUp = false,
} = {}) {
  const portrait = portraitModels[photo];
  if (portrait) {
    hairStyle = ['waves','straight','tucked'].includes(portrait.cut) ? 'long' : 'short';
    skin = portrait.skin;
  }
  const isFeminine = hairStyle === 'long' || hairStyle === 'bun';
  if (!outfit) {
    const pool = jacket ? ['jacket'] : (isFeminine ? ['dress', 'shirt', 'sweater', 'dress', 'hoodie'] : ['shirt', 'hoodie', 'tee', 'sweater', 'shirt', 'hoodie', 'sweater']);
    const seed = (typeof top === 'number' ? top : 0) * 31 + (typeof bottom === 'number' ? bottom : 0) * 7 + (typeof hair === 'number' ? hair : 0);
    outfit = pool[Math.abs(seed) % pool.length];
  }
  if (jacket) outfit = 'jacket';
  const g = new THREE.Group();
  // blob shadow — keeps characters grounded when real shadow maps are off (mobile low-power)
  if (!makePerson._blobTex) {
    const bc = document.createElement('canvas');
    bc.width = 64; bc.height = 64;
    const bx = bc.getContext('2d');
    const bg = bx.createRadialGradient(32, 32, 4, 32, 32, 30);
    bg.addColorStop(0, 'rgba(0,0,0,0.42)');
    bg.addColorStop(1, 'rgba(0,0,0,0)');
    bx.fillStyle = bg;
    bx.fillRect(0, 0, 64, 64);
    makePerson._blobTex = new THREE.CanvasTexture(bc);
  }
  const blob = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62, 0.62),
    new THREE.MeshBasicMaterial({ map: makePerson._blobTex, transparent: true, depthWrite: false })
  );
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.015;
  blob.renderOrder = 1;
  g.add(blob);
  const weave = makePerson.weave ??= fabricWeave(2, 2);
  const mobile = window.__lowPower;
  const detail = mobile ? 14 : 24;
  const rings = mobile ? 10 : 18;
  const mat = (c, rough = 0.85) => new THREE.MeshStandardMaterial({ color: c, roughness: rough, map: weave });
  const smoothMat = (c, rough = 0.7) => new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: 0.0 });

  const u = height;
  const rig = makeBody({
    root: g, height, feminine: isFeminine, outfit, collar, top, bottom, shoes, skin,
    fabric: mat, smooth: smoothMat, sew, lowDetail: mobile || (party && !closeUp), breadth: portrait?.breadth ?? 1,
  });
  const { torso, armL, armR, legL, legR } = rig;
  const headGroup = new THREE.Group();
  headGroup.position.set(0, .668*u, .025*u);
  torso.add(headGroup);

  const headR = .123 * u;
  const head = new THREE.Mesh(new THREE.SphereGeometry(headR, detail, rings), smoothMat(skin));
  head.scale.set(0.9, 1.1, 0.95);
  if (portrait) head.scale.set(.86,1,.83);
  headGroup.add(head);
  // ears
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(headR * 0.22, 8, 6), mat(skin, 0.7));
    ear.position.set(side * headR * 0.88, -headR * 0.05, 0);
    ear.scale.set(0.5, 1, 0.7);
    headGroup.add(ear);
  }

  // ---- face: portrait for cast, procedural for NPCs ----
  if (photo) {
    const tex = texLoader.load(photo);
    tex.colorSpace = THREE.SRGBColorSpace;
    const faceMat = closeUp ? new THREE.MeshStandardMaterial({
      map:tex, emissiveMap:tex, emissive:0xffffff, emissiveIntensity:.48, roughness:.8,
    }) : new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.02, side: THREE.FrontSide });
    // curved shell wrapping the front of the head instead of a floating plane.
    // cylinder theta=0 sits at +z, so a segment centered there needs no rotation.
    const wrap = 2.0; // radians of coverage
    const faceDetail = closeUp ? 48 : portrait?.cut === 'buzz' ? 32 : detail;
    const geo = portrait ? portraitFace(headR, faceDetail, portrait.jaw, closeUp)
      : new THREE.CylinderGeometry(headR * 1.0, headR * 1.02, headR * 1.85, 18, 1, true, -wrap / 2, wrap);
    const face = new THREE.Mesh(geo, faceMat);
    if (closeUp && portrait) headGroup.userData.expression = face.morphTargetInfluences;
    face.position.set(0, portrait ? 0 : -headR * 0.05, 0);
    headGroup.add(face);

  } else {
    const skinCss = '#' + new THREE.Color(skin).getHexString();
    const female = hairStyle === 'long' || hairStyle === 'bun';
    const faceTex = npcFace({ skin: skinCss, female, mouthCurve: 0.3 + Math.random() * 0.5 });
    const faceMat = new THREE.MeshBasicMaterial({ map: faceTex, transparent: true, alphaTest: 0.02 });
    const wrap2 = 1.9;
    const geo2 = new THREE.CylinderGeometry(headR * 1.0, headR * 1.02, headR * 1.7, 18, 1, true, -wrap2 / 2, wrap2);
    const face = new THREE.Mesh(geo2, faceMat);
    face.position.set(0, -headR * 0.05, 0);
    headGroup.add(face);
  }

  // ---- sculpted hair ----
  const hairMat = mat(portrait?.colors[0] ?? hair, 0.75);
  function hairBall(r, x, y, z, sx = 1, sy = 1, sz = 1) {
    const buzz = portrait?.cut === 'buzz';
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, buzz ? 36 : 14, buzz ? 24 : 10), hairMat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    headGroup.add(m);
    return m;
  }
  if (portrait?.cut === 'fade') {
    hairBall(headR,0,headR*.25,-headR*.24,.92,.84,.94);
  } else if (portrait?.cut === 'buzz') {
    hairBall(headR,0,headR*.27,0,.915,.81,.895);
    // Extend the sunglass frames from the textured lenses back to the ears.
    for (const side of [-1, 1]) {
      const temple = new THREE.Mesh(new THREE.BoxGeometry(.036*headR,.055*headR,.49*headR),mat(0x171414));
      temple.position.set(side*.886*headR,.15*headR,.22*headR);
      headGroup.add(temple);
    }
  } else if (portrait) {
    hairBall(headR,0,headR*.24,-headR*.22,.94,.91,.94);
    portraitHair(headGroup, headR, portrait, closeUp);
  } else if (hairStyle === 'short') {
    // cap + swept front volume
    hairBall(headR * 1.06, 0, headR * 0.28, -headR * 0.12, 0.95, 0.85, 0.98);
    hairBall(headR * 0.7, 0, headR * 0.62, headR * 0.28, 1.05, 0.55, 0.9);
  } else if (hairStyle === 'receding') {
    // thin cap further back + side tufts
    hairBall(headR * 1.02, 0, headR * 0.3, -headR * 0.28, 0.92, 0.72, 0.9);
    hairBall(headR * 0.32, -headR * 0.82, headR * 0.1, -headR * 0.1, 0.5, 0.9, 0.9);
    hairBall(headR * 0.32, headR * 0.82, headR * 0.1, -headR * 0.1, 0.5, 0.9, 0.9);
  } else if (hairStyle === 'curly') {
    // tight textured cap: cluster of small bumps
    hairBall(headR * 1.05, 0, headR * 0.3, -headR * 0.05, 0.95, 0.82, 0.95);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      hairBall(headR * 0.34, Math.cos(a) * headR * 0.62, headR * 0.68, Math.sin(a) * headR * 0.5 - headR * 0.05, 1, 0.9, 1);
    }
  } else if (hairStyle === 'long') {
    // cap + volume at back falling past shoulders + side strands
    hairBall(headR * 1.07, 0, headR * 0.26, -headR * 0.1, 0.96, 0.88, 0.98);
    const back = new THREE.Mesh(new THREE.CapsuleGeometry(headR * 0.72, headR * 2.4, 6, 18), hairMat);
    back.position.set(0, -headR * 1.3, -headR * 0.55);
    back.scale.z = 0.5;
    headGroup.add(back);
    for (const side of [-1, 1]) {
      const strand = new THREE.Mesh(new THREE.CapsuleGeometry(headR * 0.16, headR * 1.2, 4, 8), hairMat);
      strand.position.set(side * headR * 0.88, -headR * 0.5, headR * 0.12);
      headGroup.add(strand);
    }
  } else if (hairStyle === 'bun') {
    hairBall(headR * 1.06, 0, headR * 0.28, -headR * 0.08, 0.95, 0.85, 0.96);
    hairBall(headR * 0.5, 0, headR * 0.95, -headR * 0.55, 1, 0.9, 1);
    // loose strands
    for (const side of [-1, 1]) {
      const strand = new THREE.Mesh(new THREE.CapsuleGeometry(headR * 0.09, headR * 0.5, 4, 6), hairMat);
      strand.position.set(side * headR * 0.8, -headR * 0.15, headR * 0.3);
      strand.rotation.z = side * 0.15;
      headGroup.add(strand);
    }
  }

  if (mobile && !closeUp) {
    sew(headGroup, [head]);
  }
  g.scale.setScalar(scale);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = !party; } });
  const nameTag = name && makeNameTag(name);
  if (nameTag) {
    nameTag.position.y = 2.12 * u;
    g.add(nameTag);
  }

  const pose = animateBody(rig, u);
  let seated = false;
  let elapsed = 0;
  const api = {
    group: g,
    name,
    nameTag,
    photo,
    head,
    headGroup,
    armL,
    armR,
    legL,
    legR,
    torso,
    walkPhase: 0,
    animateWalk(dt, speed, airborne = 0, turnLean = 0) {
      elapsed += dt;
      api.walkPhase = pose(headGroup, elapsed, dt, speed, airborne);
      torso.rotation.z += turnLean;
      headGroup.rotation.y -= turnLean * 1.5;
    },
    animateIdle(t, dt = 1/60) {
      elapsed = t;
      if (!seated) {
        api.walkPhase = pose(headGroup, t, dt, 0);
      } else {
        torso.rotation.x = .095 + .015*Math.sin(t*1.8);
        headGroup.rotation.y = .17*Math.sin(t*.52);
      }
    },
    animateSkate(phase, push, edge, brake = 0, jump = 0) {
      skatePose(rig,u,phase,push,edge,brake,jump);
      headGroup.rotation.set(-torso.rotation.x*.77,.26*edge,.18*edge);
    },
    animateDance(beat) {
      dance(rig,u,beat);
      headGroup.rotation.set(.12*Math.sin(beat*2),-.13*Math.cos(beat),.05*Math.sin(beat));
    },
    sit(seatTop, floor) {
      seated = true;
      blob.visible = false;
      const unit = u*g.scale.y;
      const hip = typeof seatTop === 'number' ? seatTop + .092*unit : g.position.y + .4*unit;
      g.position.y = hip - rig.pelvis.position.y*g.scale.y;
      const lower = -legL.userData.ankle.position.y*g.scale.y;
      const upper = -legL.userData.knee.position.y*g.scale.y;
      const drop = floor === undefined ? 0 : hip - lower - .07*unit - floor;
      const angle = Math.acos(THREE.MathUtils.clamp(drop/upper,-1,1));
      for (const leg of [legL,legR]) {
        leg.rotation.x = -angle;
        leg.userData.knee.rotation.x = angle;
      }
      for (const arm of [armL,armR]) {
        arm.rotation.x = -.35;
        arm.userData.elbow.rotation.x = -1.03;
        arm.userData.elbow.rotation.z = arm === armL ? .3 : -.3;
      }
    },
  };
  return api;
}

// legacy helper kept for compatibility
export function cropPhotoSquare(url) {
  return Promise.resolve(url);
}

// who the player chose on the map screen — falls back to christian
export function playerIdentity(faces) {
  // empty object unless the player EXPLICITLY picked a character on the map —
  // otherwise the fallback would silently override each scene's story-correct
  // protagonist (you'd play the dentist as Christian instead of Olivia)
  const cid = typeof localStorage !== 'undefined' && localStorage.getItem('cp-character');
  if (!cid) return {};
  const fem = ['olivia', 'stacy', 'kylie'].includes(cid);
  const base = {
    photo: faces[cid] || faces.christian,
    name: cid[0].toUpperCase() + cid.slice(1),
    outfit: fem ? 'dress' : undefined,
    hairStyle: fem ? 'long' : 'short',
    hair: fem ? 0x2e1e14 : 0x6a4a2e,
  };
  const wardrobe = {
    christian: { outfit:'jacket', top:0x293747, bottom:0x262837, shoes:0x633f32 },
    mark: { outfit:'sweater', top:0x315149, bottom:0x33333d, shoes:0x7e513c },
    stacy: { outfit:'dress', top:0x872444, bottom:0x2a222b },
    olivia: { outfit:'jacket', top:0xc59875, bottom:0x344258, shoes:0x653927 },
    kylie: { outfit:'sweater', top:0xe8d9bf, bottom:0x62243b },
    hector: { skin:0xc08858, hair:0x1a1210, top:0x2a3a5a, bottom:0x2c2c34, outfit:'shirt' },
  };
  Object.assign(base,wardrobe[cid]);
  return base;
}
