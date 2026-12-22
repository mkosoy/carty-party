import * as THREE from 'three';

const thighLength = .385;
const shinLength = .365;
const ankleHeight = .07;
const hipHeight = thighLength + shinLength + ankleHeight;

// Cross sections run from bottom to top: height, half width, half depth,
// forward offset, lateral offset. Duplicate the back seam for fabric UVs.
export function contour(sections, sides, folds = 0) {
  const vertices = [], uv = [], indices = [];
  const bottom = sections[0][0];
  const length = sections.at(-1)[0] - bottom;
  sections.forEach(([y, width, depth, z = 0, x = 0], row) => {
    for (let i = 0; i <= sides; i++) {
      const angle = (i / sides * 2 - 1) * Math.PI;
      const crease = folds * Math.sin(5 * angle + y * 7) * Math.cos(3 * angle - y * 17);
      vertices.push(x + Math.sin(angle)*width*(1+crease), y, z + Math.cos(angle)*depth*(1+crease));
      uv.push(i/sides, (y-bottom)/length);
      if (!row || !i) continue;
      const d = row * (sides+1) + i, b = d - sides - 1;
      indices.push(b-1, b, d-1, d-1, b, d);
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  const n = geo.attributes.normal;
  const normal = new THREE.Vector3(), other = new THREE.Vector3();
  for (let i = 0; i < n.count; i += sides + 1) {
    normal.fromBufferAttribute(n, i).add(other.fromBufferAttribute(n, i+sides)).normalize();
    n.setXYZ(i,normal.x,normal.y,normal.z);
    n.setXYZ(i+sides,normal.x,normal.y,normal.z);
  }
  return geo;
}

// The spine pivots at the waist. Head, neckline and sleeves move together.
export function makeBody({ root, height, feminine, outfit, collar, top, bottom, shoes, skin,
  fabric, smooth, sew, lowDetail, breadth }) {
  const sides = lowDetail ? 10 : 16;
  const dress = outfit === 'dress';
  const jacket = outfit === 'jacket';
  const shirt = outfit === 'shirt';
  const active = outfit === 'active';
  const accent = smooth(active ? 0xc6e6d2 : 0xe5be78, .42);
  const cloth = fabric(top), trousers = fabric(bottom);
  const binding = fabric(new THREE.Color(top).multiplyScalar(.68));
  const skinMat = smooth(skin);
  const leather = smooth(shoes, .54);
  const shoulder = (feminine ? .174 : .204) * breadth;
  const waist = (feminine ? .143 : .176) * breadth;
  const hip = (feminine ? .182 : .174) * breadth;
  const chest = shoulder * .96;

  function joint(parent, x, y, z = 0) {
    const node = new THREE.Group();
    node.position.set(x*height, y*height, z*height);
    parent.add(node);
    return node;
  }
  function part(parent, material, sections, segments = sides, folds = 0) {
    const geometry = contour(sections, segments, folds);
    geometry.scale(height,height,height);
    const mesh = new THREE.Mesh(geometry, material);
    parent.add(mesh);
    return mesh;
  }

  const pelvis = joint(root, 0, hipHeight);
  const torso = joint(pelvis, 0, .16);
  part(torso, cloth, [
    [-.157,0,0], [-.154,hip+.012,.134,-.012], [-.127,hip+.011,.135,-.012],
    [-.104,hip+.017,.142,-.009], [-.074,hip+.009,.136,-.006],
    [.015,waist+.008,.119], [.035,waist,.116], [.067,waist+.005,.119],
    [.15,chest*.92,.125], [.247,chest,.143,.009], [.302,chest,.148,.01],
    [.355,shoulder,.138,.004], [.414,shoulder+.021,.117],
    [.455,shoulder+.018,.094], [.48,shoulder-.004,.074],
    [.499,.116,.068], [.526,.07,.061,.006], [.532,0,0],
  ], lowDetail ? 16 : 24, active ? .012 : .035);
  // Ribbed hems and a fitted neckline follow the cloth surface.
  part(torso, binding, [[-.157,hip+.015,.137,-.012],[-.13,hip+.015,.138,-.012]]);
  part(torso, binding, [[.49,.117,.081],[.506,.093,.078],[.525,.076,.071],[.53,.061,.06]]);
  part(torso, skinMat, [[.492,.083,.068],[.545,.061,.061,.012],[.63,.06,.065,.025]]);
  if (jacket || shirt) {
    const trim = jacket ? smooth(0xc5a67b, .37) : smooth(0xe7decc);
    const placket = jacket ? fabric(feminine ? 0x623e34 : 0xe1dbc8) : binding;
    const width = jacket ? .056 : .013;
    part(torso, placket, [
      [-.134,width,.006,.124],[-.104,width,.006,.135],[.03,width,.006,.119],
      [.15,width,.01,.129],[.30,width,.011,.159],[.37,jacket ? .08 : width,.01,.14],
      [.45,width*1.5,.006,.106],[.495,width,.006,.076],
    ], 8);
    for (const [y,z] of [[.39,.14],[.285,.167],[.18,.143],[.075,.13],[-.03,.135]]) {
      part(torso, trim, [[y-.008,0,0,z],[y,.009,.005,z],[y+.008,0,0,z]], 6);
    }
    if (jacket) {
      // Welt pockets, lapel roll and a folded pocket square.
      for (const side of [-1,1]) {
        part(torso, binding, [[-.055,.045,.012,.111,side*.095],[-.033,.045,.012,.111,side*.095]]);
        part(torso, binding, [[.087,0,0,.13,side*.045],[.29,.034,.014,.15,side*.072],
          [.369,.043,.019,.119,side*.099],[.389,.024,.012,.117,side*.087]]);
      }
      if (!feminine) part(torso, accent, [[.304,.036,.01,.133,-.126],[.331,0,0,.132,-.111]]);
    }
    if (collar) {
      for (const side of [-1,1]) {
        part(torso, binding, [
          [jacket ? .238 : .393,0,0,jacket ? .155 : .129,side*.057],
          [.42,.035,.016,.112,side*.083],[.461,.039,.023,.085,side*.077],
          [.497,.027,.028,.068,side*.062],[.527,.012,.018,.045,side*.052],
        ]);
      }
    }
  } else if (outfit === 'sweater') {
    part(torso, binding, [[.48,.11,.082],[.525,.088,.083],[.56,.077,.075],[.567,.07,.072]]);
    part(torso, cloth, [[.536,.09,.084],[.551,.084,.079]]);
  } else if (active) {
    part(torso, trousers, [[-.158,hip+.022,.148,-.012],[-.097,hip+.025,.15,-.009],
      [.008,waist+.019,.13],[.045,waist+.009,.124]]);
    part(torso, accent, [[.024,waist+.018,.132],[.034,waist+.016,.13]]);
  } else if (outfit === 'hoodie') {
    part(torso, binding, [[.346,0,0,-.13],[.417,.127,.079,-.111],
      [.501,.136,.076,-.084],[.552,.094,.054,-.075],[.556,0,0,-.064]]);
    for (const side of [-1,1]) {
      part(torso, smooth(0xebdfcf), [[.296,.004,.004,.163,.041*side],
        [.4,.004,.004,.134,.038*side],[.49,.004,.004,.079,.036*side]], 5);
    }
  }
  const skirt = dress ? part(pelvis, cloth, [
    [-.27,.23,.189],[-.258,.235,.19],[-.14,.215,.167],[-.01,hip+.023,.15,-.009],
    [.055,hip+.026,.151,-.008],[.135,waist+.023,.137],[.187,waist+.008,.119],
  ], lowDetail ? 18 : 28, .075) : null;
  if (dress) {
    part(torso,binding,[[.006,waist+.018,.133],[.038,waist+.009,.125]]);
    part(torso,accent,[[.008,.027,.008,.134],[.022,.028,.008,.134],[.037,.025,.008,.13]]);
    for (const side of [-1,1]) {
      part(torso,accent,[[.344,.004,.004,.154],[.428,.004,.005,.117,side*.061],
        [.5,.004,.004,.072,side*.076]],6);
    }
    part(torso,accent,[[.314,0,0,.164],[.331,.012,.008,.164],[.35,.004,.004,.153]]);
  }
  part(pelvis,trousers,[[-.066,.101,.071],[-.033,hip,.117,-.017],
    [.023,hip,.123,-.016],[.108,waist,.105]]);
  sew(torso);

  function makeLeg(side) {
    const thigh = joint(pelvis, side*.09, 0);
    const shin = joint(thigh, 0, -thighLength);
    const ankle = joint(shin, 0, -shinLength);
    thigh.userData.knee = shin;
    thigh.userData.ankle = ankle;
    part(thigh, trousers, [
      [-.452,0,0],[-.424,.052,.058],[-.387,.068,.074,.003],[-.348,.07,.073],
      [-.309,.065,.068],[-.278,.074,.079],[-.151,.089,.099],
      [-.044,.094,.112,-.008],[.032,.09,.11,-.011],[.089,0,0],
    ],sides,.033);
    part(shin, trousers, [
      [-.348,.056,.063],[-.327,.062,.065],[-.307,.057,.061],
      [-.286,.063,.068],[-.24,.061,.065,-.005],[-.135,.073,.081,-.012],
      [-.082,.066,.073,-.009],[-.047,.071,.077],[0,.066,.073],[.052,0,0],
    ],sides,.039);
    // Heel, instep, toe box and outsole share the ankle pivot.
    part(ankle,leather,[[-.056,.064,.142,.061],[-.035,.066,.143,.063],
      [-.012,.063,.132,.057],[.008,.059,.09,.018],[.047,.057,.067],
      [.082,.051,.058],[.084,0,0]]);
    part(ankle,smooth(active || outfit === 'tee' ? 0xeee8dc : 0x251f21),[[-.07,0,0,.062],[-.069,.064,.141,.062],
      [-.064,.068,.147,.062],[-.048,.068,.147,.062],[-.046,.064,.14,.062]]);
    sew(ankle);
    return thigh;
  }

  function makeArm(side) {
    const upper = joint(torso, side*shoulder, .416);
    const elbow = joint(upper, 0, -.3);
    upper.userData.elbow = elbow;
    const sleeve = outfit === 'tee' || active ? skinMat : cloth;
    const radius = feminine ? .059 : .068;
    // Sloping shoulder into the upper sleeve, with the seam inset at the armpit.
    part(upper,active ? skinMat : cloth,[
      [-.351,0,0],[-.322,.05,.053],[-.30,.055,.058],[-.27,.054,.057],
      [-.242,.06,.063],[-.155,radius,radius*1.12],[-.076,radius+.004,radius+.014],
      [-.012,radius+.008,.087,0,-side*.012],[.032,radius,.083,0,-side*.026],
      [.067,.05,.063,0,-side*.048],[.08,0,0,0,-side*.078],
    ],sides,.028);
    if (outfit === 'tee') part(upper,binding,[[-.286,.059,.061],[-.256,.061,.063]]);
    if (active) part(upper,cloth,[[-.071,radius+.009,.092],[-.014,radius+.017,.094,0,-side*.012],
      [.045,radius,.084,0,-side*.027],[.087,0,0,0,-side*.078]]);
    sew(upper);
    part(elbow,sleeve,[
      [-.262,.038,.038],[-.234,.041,.042],[-.212,.046,.048],[-.19,.043,.045],
      [-.098,.055,.055],[-.048,.059,.059],[0,.054,.057],[.044,0,0],
    ],sides,.032);
    if (sleeve === cloth) part(elbow,binding,[[-.264,.04,.041],[-.231,.044,.045]]);
    if (side < 0 && (jacket || active || outfit === 'tee')) {
      part(elbow,accent,[[-.246,.046,.046],[-.226,.048,.05]]);
      part(elbow,smooth(0x1c2026),[[-.254,.006,.011,0,-.045],[-.236,.009,.022,0,-.045],
        [-.217,.006,.011,0,-.045]]);
    }
    const hand = joint(elbow,0,-.255);
    upper.userData.hand = hand;
    part(hand,skinMat,[[-.104,.02,.034],[-.078,.024,.044],[-.044,.023,.039],
      [-.018,.025,.032],[.018,.028,.033]]);
    // Relaxed fingers curve toward the palm. Keep the thumb in front.
    const lengths = [.052,.068,.075,.066];
    for (let i=0; i<4; i++) {
      const z = (i-1.5)*.019;
      const tip = -.091-lengths[i];
      part(hand,skinMat,[[tip,.002,.002,z,-side*.027],[tip+.008,.009,.008,z,-side*.024],
        [-.118,.011,.01,z,-side*.006],[-.088,.012,.01,z]],6);
    }
    part(hand,skinMat,[[-.106,.003,.004,.056,-side*.023],[-.091,.011,.011,.056,-side*.019],
      [-.06,.015,.016,.046,-side*.015],[-.031,.014,.013,.025]],7);
    sew(hand);
    sew(elbow);
    elbow.rotation.x = -.24;
    upper.rotation.set(.09,0,side*.075);
    return upper;
  }
  return { torso, pelvis, skirt, armL:makeArm(-1), armR:makeArm(1),
    legL:makeLeg(-1), legR:makeLeg(1) };
}

// Solve the two leg angles from the desired ankle position. In stance
// the shoe travels back at ground speed and keeps the sole level.
function plantFoot(leg, drop, forward, pitch, roll) {
  const { knee, ankle } = leg.userData;
  const lengthSq = drop*drop + forward*forward;
  const cosine = (lengthSq - thighLength**2 - shinLength**2) / (2*thighLength*shinLength);
  const bend = Math.acos(THREE.MathUtils.clamp(cosine, -1, 1));
  const offset = Math.atan2(shinLength*Math.sin(bend), thighLength + shinLength*cosine);
  leg.rotation.set(-Math.atan2(forward,drop) - offset, 0, roll);
  knee.rotation.x = bend;
  ankle.rotation.x = pitch - bend - leg.rotation.x;
  ankle.rotation.z = -roll;
}

export function skatePose(rig, height, phase, push, edge, brake, jump) {
  const { pelvis, torso, armL, armR, legL, legR } = rig;
  const weight = Math.sin(phase) * push;
  const drop = hipHeight - ankleHeight - .056 - .048*Math.abs(weight) - .07*brake;
  pelvis.position.set((weight*.093 + edge*.058)*height, (drop + ankleHeight + .083)*height, 0);
  // The loaded blade runs under the hips while the free leg sweeps
  // outward, then folds back under the body for the next transfer.
  function blade(leg, side) {
    const extension = Math.max(0, -side*weight);
    const recovery = Math.max(0, side*Math.cos(phase)) * extension;
    const roll = side*(.32*extension + .14*brake) - .1*edge;
    plantFoot(leg, drop - .15*recovery - .16*jump, .055 - .29*extension + side*.14*jump,
      .42*recovery, roll);
    leg.rotation.y = side*(.32*extension + .58*brake);
  }
  blade(legL,-1);
  blade(legR,1);
  torso.rotation.set(.22 + .12*push, -.18*weight, -.32*edge - .1*weight);
  armL.rotation.set(.17 + .73*weight,0,-.44 - .44*Math.abs(edge));
  armR.rotation.set(.17 - .73*weight,0,.44 + .44*Math.abs(edge));
  armL.userData.elbow.rotation.x = armR.userData.elbow.rotation.x = -.46;
}

export function dance(rig, height, beat) {
  const { pelvis, torso, armL, armR, legL, legR } = rig;
  const sway = Math.sin(beat);
  const dip = .5 - .5*Math.cos(2*beat);
  const drop = thighLength + shinLength - .022 - .067*dip;
  const shift = .051*sway;
  const roll = -Math.asin(shift/drop);
  pelvis.position.set(shift*height, (Math.cos(roll)*drop+ankleHeight)*height, -.04*height);
  for (const leg of [legL,legR]) plantFoot(leg,drop,.04,0,roll);
  torso.rotation.set(.1+.085*dip, .18*Math.cos(beat), .11*sway);
  armL.rotation.set(-.36+.24*sway,0,-.24);
  armR.rotation.set(-.36-.24*sway,0,.24);
  armL.userData.elbow.rotation.set(-1.02-.35*dip,0,.18);
  armR.userData.elbow.rotation.set(-1.02+.35*dip,0,-.18);
}

function stride(leg, cycle, stance, reach, drop, run, weight, roll) {
  if (cycle < stance) {
    plantFoot(leg,drop,reach*(1 - 2*cycle/stance),0,roll);
    return;
  }
  const swing = (cycle-stance)/(1-stance);
  const lift = Math.sin(Math.PI*swing);
  const heel = lift * (1-swing);
  const forward = -reach*Math.cos(Math.PI*swing);
  const pitch = weight*((.64+run*.72)*heel - .18*lift*swing);
  const clearance = weight*(.06*lift + (.09+.23*run)*heel);
  plantFoot(leg, drop-clearance, forward, pitch, roll);
}

export function animateBody(rig, height) {
  const { pelvis, torso, skirt, armL, armR, legL, legR } = rig;
  const left = armL.userData.elbow, right = armR.userData.elbow;
  const phaseOffset = Math.random()*Math.PI*2;
  let speed = 0;
  let phase = 0;
  return function pose(head, time, dt, target, airborne = 0) {
    speed = THREE.MathUtils.damp(speed, Math.min(target,1.6), target ? 19 : 26, dt);
    if (speed < .005) speed = 0;
    const weight = Math.min(1, speed*2.5);
    const run = THREE.MathUtils.smoothstep(speed,.42,1.4);
    const frequency = (.78 + .86*speed) * Math.min(1, Math.sqrt(weight*2));
    // The controller has already eased velocity. Use actual travel to
    // place the stance shoe, keeping the smoother cadence for the torso.
    const strideLength = frequency ? Math.min(1.6,target)*4.1/(frequency*height) : 0;
    const stance = Math.min(.5 - .25*run, .696 / Math.max(.01,strideLength));
    const reach = strideLength*stance/2;
    phase += dt * frequency * 2*Math.PI;
    const cycle = phase/(2*Math.PI) % 1;
    const beat = (cycle % .5) / stance;
    const contact = Math.min(1, beat);
    const extension = reach*(1-2*contact);
    const flight = beat > 1 ? Math.sin(Math.PI*(beat-1)*stance/(.5-stance)) : 0;
    const drop = Math.sqrt((hipHeight-ankleHeight)**2 - extension**2)
      - weight*(.008 + .04*run*Math.sin(Math.PI*contact)) + flight*.055;
    const breath = Math.sin(time*1.78 + phaseOffset);
    const rest = Math.sin(time*.84 + phaseOffset)*(1-weight);
    const shift = .017*rest - .021*weight*Math.sin(phase);
    pelvis.position.set(shift*height, (drop + ankleHeight)*height, 0);
    const roll = -shift/(hipHeight-ankleHeight);
    stride(legL,cycle,stance,reach,drop,run,weight,roll);
    stride(legR,(cycle+.5)%1,stance,reach,drop,run,weight,roll);
    if (airborne) {
      plantFoot(legL, drop-.14*airborne, .23*airborne, .14*airborne,roll);
      plantFoot(legR, drop-.16*airborne,-.16*airborne, .55*airborne,roll);
    }
    const swing = weight*Math.cos(phase + Math.PI*(.5-stance));
    const twist = swing*(.085+.07*run);
    torso.rotation.set(.038*weight+.135*run, -twist+.024*rest, -shift*.83);
    torso.position.y = (.16 + breath*.003)*height;
    torso.scale.z = 1 + .012*breath;
    head.rotation.set(-torso.rotation.x*.82 + .018*breath,
      twist*.8 + .115*Math.sin(time*.55 + phaseOffset)*(1-weight), .025*rest);
    const pump = (.31+.42*run)*swing*(1-.45*airborne);
    const opening = .079 + .035*weight + .2*airborne;
    armL.rotation.set(.12+pump+.03*rest+.4*airborne,0,-opening);
    armR.rotation.set(.12-pump-.03*rest-.76*airborne,0, opening);
    const flex = -.26 - .2*weight - .66*run;
    left.rotation.set(flex+.13*swing,0,.035);
    right.rotation.set(flex-.13*swing,0,-.035);
    if (skirt) {
      skirt.rotation.y = twist*.6;
      skirt.rotation.z = shift;
      skirt.scale.z = 1 + .43*weight;
      skirt.scale.y = 1 - .21*run;
    }
    return phase;
  };
}
