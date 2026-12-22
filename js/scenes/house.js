import * as THREE from 'three';
import { positionalLoop } from '../engine/sfx.js';
import { Pickups, phoneText } from '../engine/core.js';
import { inventory, makeCameraMesh, makeRecordMesh } from '../engine/collectibles.js';
import { makePerson, playerIdentity } from '../engine/character.js';
import { winterSky, skyDome } from '../engine/textures.js';
import { PlayerController, Interactions, showObjective, setObjective, choice, GuideMarker } from '../engine/core.js';
import { CasaCamera } from './casaCamera.js';
import { buildTownhouse, livingLevel } from './townhouse.js';
import { indoorGuide } from './indoorGuide.js';

export async function houseScene(game) {
  const { scene, camera, input, dialogue, faces } = game;
  scene.background = new THREE.Color(0xc4d4dc);
  skyDome(scene,winterSky(),85);
  scene.add(new THREE.AmbientLight(0xffeedc,1.18));
  const floors = buildTownhouse(scene);
  const {ground,upper,basement} = Object.fromEntries(Object.entries(floors).map(([key,f])=>[key,f.group]));
  const timers = [];
  const later = (fn,ms) => timers.push(setTimeout(fn,ms));

  // characters
  const christian = makePerson({ photo: faces.christian, top: 0x5a6b42, bottom: 0x3a3a44, hair: 0x6a4a2e, hairStyle: 'short', jacket: true, skin: 0xe0b088, ...playerIdentity(faces) });
  const footing = new THREE.Group();
  scene.add(footing);
  footing.add(christian.group);

  const jim = makePerson({ photo: faces.jim, top: 0x2c3140, bottom: 0x3c3c44, hair: 0xb8b0a4, hairStyle: 'receding', skin: 0xd8a878, name: 'Jim', });
  jim.group.position.set(-1.27, 0, -4.83);
  jim.group.rotation.y = Math.PI;
  ground.add(jim.group);
  jim.sit(.75+livingLevel(-4.83));
  window.__jim = jim;

  const olivia = makePerson({ outfit: 'dress', photo: faces.olivia, top: 0x222226, bottom: 0x222226, hair: 0x16100e, hairStyle: 'long', skin: 0xe8c098, name: 'Olivia', });
  olivia.group.position.set(-.65, 0, -5.11);
  olivia.group.rotation.y = Math.PI / 2;
  upper.add(olivia.group);

  const olivia2 = makePerson({ outfit: 'dress', photo: faces.olivia2, top: 0xd07a92, bottom: 0x777788, hair: 0x241812, hairStyle: 'bun', skin: 0xe8c098, name: 'Olivia??', });
  olivia2.group.position.set(2.79, 0, 5.32);
  olivia2.group.rotation.y = Math.PI / 2;
  upper.add(olivia2.group);

  const tre = makePerson({ photo: faces.tre, top: 0x5a6b42, bottom: 0x2c2c34, hair: 0x14100c, hairStyle: 'curly', skin: 0x8a5a3a, name: 'Tre', });
  tre.group.position.set(-1.43, 0, -5.52);
  tre.sit(.05);
  basement.add(tre.group);

  const followCam = new CasaCamera(camera, floors.ground.bounds, floors.ground.rooms);
  const player = new PlayerController(christian,input,floors.ground.bounds);
  const interactions = new Interactions(scene);
  const guide = new GuideMarker(scene);
  const steer = indoorGuide(player,guide,-6,6,-19,20);
  const pos = christian.group.position;
  const items = { main:false, photoDone:false, treItem:false };
  let floor, cooldown=0;
  function arrive(name,x,z,facing) {
    floor=name;
    for(const level of Object.values(floors)) level.group.visible=level===floors[name];
    window.__playerBounds=player.bounds=followCam.bounds=floors[name].bounds;
    followCam.rooms=floors[name].rooms;
    player.vel.setScalar(0);
    player.vy=0;
    player.grounded=true;
    footing.position.y=0;
    pos.set(x,0,z);
    christian.group.rotation.y=facing;
    input.clear();
    followCam.snap(pos,facing);
    cooldown=.45;
  }
  arrive('ground',-3.45,15,Math.PI);

  // --- Jim ---
  let jimDone = false;
  interactions.add({
    pos: new THREE.Vector3(-1.27, 0, -4.93), radius: 2.18, label: 'Talk to Jim', floor: 'ground', once: true,
    action: async () => {
      await dialogue.play([
        { speaker: 'Christian', text: 'Hi — I’m Christian. Here to pick something up for the swap later.' },
        { speaker: 'Jim', text: 'She’s upstairs.' },
        { speaker: 'Jim', text: '…Help yourself to a cookie on the way out. The Olivias made them.' },
        { speaker: 'Christian', text: '…the Olivias? Plural??' },
        { speaker: 'Jim', text: 'You’ll see. Go on up.' },
      ]);
      jimDone = true;
    },
  });

  interactions.add({
    pos: new THREE.Vector3(-3.1, 0, -8.82), radius: 1.8, label: 'Warm up by the fire', floor: 'basement',
    action: async () => {
      await dialogue.play([
        { speaker: 'Christian', text: 'That is a proper fire. Jim does not mess around with the fire.' },
        { speaker: 'Jim', text: 'Thirty years of perfect fires, and all I get is grief about the thermostat.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(3.78, 0, -4.04), radius: 1.51, label: 'Take a cookie', floor: 'ground',
    action: async () => {
      await dialogue.play([
        { speaker: 'Christian', text: 'Okay these are genuinely incredible. Which Olivia made them??' },
        { speaker: 'Jim', text: 'Yes.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-4.92, 0, -5.14), radius: 1.52, label: 'The lacquer screen', floor: 'ground',
    action: async () => {
      await dialogue.play([
        { speaker: 'Christian', text: 'This screen is genuinely beautiful. Black lacquer, gold paint. Where does one even—' },
        { speaker: 'Olivia', text: 'Estate sale. The woman running it said it was "a lot." I said I KNOW. That is the POINT.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(4.9, 0, -5.94), radius: 1.62, label: 'The gilt mirror', floor: 'ground',
    action: async () => {
      await dialogue.play([
        { speaker: 'Christian', text: 'This mirror is enormous. You can see the whole room in it.' },
        { speaker: 'Olivia', text: 'Mirrors multiply the light. And the people. Sometimes I look in it and count wrong.' },
        { speaker: 'Christian', text: '…what was that last part?' },
        { speaker: 'Olivia', text: 'Nothing! Wine\'s in the kitchen.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-1.12, 0, -6.32), radius: 1.35, label: 'The trunk', floor: 'ground',
    action: async () => {
      await dialogue.play([
        { speaker: 'Christian', text: 'What\'s in the trunk?' },
        { speaker: 'Olivia', text: 'Blankets. And things that are not blankets. Mostly blankets.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(4.18, 0, -8.57), radius: 2.12, label: 'Admire the tree', floor: 'ground',
    action: async () => {
      await dialogue.play([
        { speaker: 'Christian', text: 'Every year the tree is somehow exactly the same and exactly perfect.' },
      ]);
    },
  });

  interactions.add({
    pos: new THREE.Vector3(-5.19, 0, 2.83), radius: 1.55, label: 'Merriweather poster', floor: 'basement',
    action: async () => {
      await dialogue.play([
        { speaker: 'Christian', text: 'Merriweather Post Pavilion. Half of Columbia has a story that starts with a show on that lawn.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(4.8, 0, -5.65), radius: 1.7, label: 'Watch the game', floor: 'basement',
    action: async () => {
      await dialogue.play([
        { speaker: 'Christian', text: 'Churchill versus Wooton. The whole county picks a side whether they mean to or not.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-4.67, 0, -0.25), radius: 1.56, label: 'Browse the bookshelf', floor: 'basement',
    action: async () => {
      await dialogue.play([
        { speaker: 'Christian', text: 'Cookbooks, a James Rouse biography, and three copies of the same thriller. This is the most Columbia shelf possible.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(2.86, 0, -9.77), radius: 1.43, label: 'Look out the window', floor: 'ground',
    action: async () => {
      await dialogue.play([
        { speaker: 'Christian', text: 'Snow coming down over Columbia. Somewhere out there Lake Kittamaqundi is freezing over.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(1.67, 0, 4.08), radius: 1.24, label: 'Raid the fridge', floor: 'ground',
    action: async () => {
      await dialogue.play([
        { speaker: 'Christian', text: 'Kids drawings held on by magnets, leftover casserole, and exactly one fancy mustard. A proper family fridge.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(2.1, 0, -0.03), radius: 1.42, label: 'The dining table', floor: 'ground',
    action: async () => {
      await dialogue.play([
        { speaker: 'Christian', text: 'Set for six, candles and everything. Nobody in Columbia does a casual holiday dinner. It is always an Event.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-2.49, 0, -5.91), radius: 1.24, label: 'Pet Tre', floor: 'basement',
    action: async () => {
      await dialogue.play([
        { speaker: 'Christian', text: 'Who is a good cat. Who runs this entire house. It is Tre. It was always Tre.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-4.87, 0, 1.19), radius: 1.56, label: 'Water the fiddle-leaf', floor: 'ground',
    action: async () => {
      await dialogue.play([
        { speaker: 'Christian', text: 'This plant is thriving. One of the Olivias has a serious green thumb. Or both of them. Still unclear how many Olivias.' },
      ]);
    },
  });

  // Dr. Fritz reminder card on the fridge — unlocks the dentist office
  interactions.add({
    pos: new THREE.Vector3(1.67, 0, 5.26), radius: 1.23, label: 'Dr. Fritz reminder card', floor: 'ground',
    action: async () => {
      await dialogue.play([
        { speaker: 'Christian', text: 'A magnet card: DR. FRITZ — family dentistry. "Olivia — don\'t forget your shift!" …Olivia works for a dentist?' },
      ]);
      const c = await choice(['Sneak over to Dr. Fritz\'s office', 'Stay on mission']);
      if (c === 0) {
        const { dentistScene } = await import('./dentist.js');
        game.switchScene(dentistScene);
      }
    },
  });

  function flight(label,from,x,z,to,tx,tz,facing) {
    interactions.add({
      label, floor:from, pos:new THREE.Vector3(x,0,z), radius:1.38,
      action:()=>arrive(to,tx,tz,facing),
    });
  }
  flight('Go upstairs','ground',-1.94,5.76,'upper',1.52,1.67,Math.PI);
  flight('Head to the basement','ground',-.33,5.76,'basement',-2.25,.49,Math.PI);
  flight('Go downstairs','upper',-.54,1.53,'ground',-2.12,7.56,0);
  flight('Back upstairs','basement',-.33,1,'ground',-.27,7.56,0);

  // --- Olivia (real one) ---
  interactions.add({
    pos: new THREE.Vector3(-2.5, 0, -6.79), radius: 1.4, label: 'The blue bedding', floor: 'upper',
    action: async () => {
      await dialogue.play([
        { speaker: 'Christian', text: 'Midnight blue everything. One Olivia is going through her midnight phase. Honestly? Commitment to a bit is respectable.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(2.59, 0, 6.68), radius: 1.48, label: 'The bronze bedding', floor: 'upper',
    action: async () => {
      await dialogue.play([
        { speaker: 'Christian', text: 'Bronze paisley, immaculate. The other Olivia is the exact opposite of blue-bedding Olivia. They really are two different people. Probably.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(4.8, 0, 0.2), radius: 1.5, label: 'The upstairs hallway', floor: 'upper',
    action: async () => {
      await dialogue.play([
        { speaker: 'Christian', text: 'Three bedrooms, one hallway, zero answers about the Olivia situation so far.' },
      ]);
    },
  });
  interactions.add({
    pos: new THREE.Vector3(-0.65, 0, -5.11), radius: 2, label: 'Olivia', floor: 'upper', once: true,
    action: async () => {
      await dialogue.play([
        { speaker: 'Christian', text: 'Hey — here to pick up the stuff for the clothes swap.' },
        { speaker: 'Olivia', text: 'Thanks! It’s that pile right there.' },
        { speaker: 'Olivia', text: 'By the way — there’s one more thing, but it’s in the room across the hall. Do you mind grabbing it on your way out?' },
        { speaker: 'Christian', text: 'Sure, no problem.' },
      ]);
      items.main = true;

    },
  });

  // --- Olivia 2 + photo minigame ---
  interactions.add({
    pos: new THREE.Vector3(2.79, 0, 5.32), radius: 2, label: 'The other Olivia?', floor: 'upper', once:true,
    action: async (ix) => {
      await dialogue.play([
        { speaker: 'Olivia??', text: 'Who are you?' },
        { speaker: 'Christian', text: 'Olivia?? I just saw you — across the hall…' },
        { speaker: 'Olivia #2', text: 'I’ve never seen you before in my life. But I AM Olivia.' },
        { speaker: 'Christian', text: '…That’s weird. Anyway — she asked me to grab something.' },
        { speaker: 'Olivia #2', text: 'Oh, you must be talking about Olivia. It’s downstairs. Hey — since you’re here, can you help take a quick photo?' },
      ]);
      // photo minigame: choose poses; wrong choices are re-tried, options shuffle
      let correct = false;
      const rightPoses = ['Hand on hip, slight turn to the window light', 'Chin down, eyes up, hold the cuff of the sleeve', 'Candid laugh — look away from the lens'];
      const wrongPoses = ['Flash jazz hands', 'Stand completely still, stare into the lens', 'Face the wall for the mystery aesthetic', 'Squat down like a gargoyle', 'Thumb in front of the lens'];
      while (!correct) {
        // build a randomized 3-option set containing exactly one right pose
        const right = rightPoses[Math.floor(Math.random() * rightPoses.length)];
        const wrongs = wrongPoses.sort(() => Math.random() - 0.5).slice(0, 2);
        const opts = [...wrongs, right].sort(() => Math.random() - 0.5);
        const idx = await choice([...opts.map((o) => '📸 ' + o), 'Leave photo game']);
        if (idx === -1 || idx === opts.length) {
          // walked away — not a wrong pose, just back out cleanly; un-consume the interaction so it can re-fire
          ix.done = false;
          setObjective('Return to the bronze bedroom to finish the photo.');
          await dialogue.play([{ speaker: 'Olivia #2', text: 'Wait — come back! We almost had it.' }]);
          break;
        }
        if (opts[idx] === right) {
          correct = true;
          await dialogue.play([
            { speaker: 'Olivia #2', text: 'That’s the one. Wait — yeah. That’s the shot. 📸' },
            { speaker: 'Christian', text: 'Honestly? Kind of a natural.' },
            { speaker: 'Olivia #2', text: 'The item’s downstairs, by the way. In the basement.' },
          ]);
          items.photoDone = true;

        } else {
          await dialogue.play([
            { speaker: 'Olivia #2', text: 'You’re wrong. That’s — that’s horrible. Take it again.' },
          ]);
        }
      }
    },
  });

  // --- Tre ---
  interactions.add({
    pos: new THREE.Vector3(-1.43, 0, -5.52), radius: 2.2, label: 'Tre…?', floor: 'basement', once: true,
    action: async () => {
      await dialogue.play([
        { speaker: 'Christian', text: 'Oh — hi. Tre?' },
        { speaker: 'Tre', text: 'Christian.' },
        { speaker: 'Tre', text: 'You’re probably looking for the last item. I’ve been using it as a blanket, but — here you go.' },
        { speaker: 'Christian', text: 'Thanks, Tre. Hang in there.' },
        { speaker: 'Tre', text: 'It’s warm down here. That’s the thing people don’t understand about basements.' },
      ]);
      items.treItem = true;

    },
  });

  // --- exit (front door) ---
  const exitInt = interactions.add({
    pos: new THREE.Vector3(-3.45, 0, 9.75), radius: 1.46, label: 'Leave for Baltimore', floor: 'ground', once: true,
    action: async () => {
      await dialogue.play([
        { speaker: 'Christian', text: 'Two Olivias, a blanket-cardigan, and one unbothered Jim. Not bad for a Tuesday.' },
      ]);
      const { swapScene } = await import('./swap.js');
      game.switchScene(swapScene);
    },
  });

  // collectibles: vintage cameras for Stacy + vinyl records
  const pickups = new Pickups(ground);
  const inv = inventory();
  pickups.add(makeCameraMesh(), -3.79, 2.62, 'camera--6-5', (id) => { inv.cameras++; showObjective((id.startsWith('camera') ? '📷 vintage camera for Stacy!' : '🎵 vinyl record — new sound unlocked!') + ' (' + inv.cameras + ')', 2500); });
  pickups.add(makeRecordMesh(), 2.79, -12.25, 'record-5--4', (id) => { inv.records++; showObjective((id.startsWith('camera') ? '📷 vintage camera for Stacy!' : '🎵 vinyl record — new sound unlocked!') + ' (' + inv.records + ')', 2500); });

  interactions.add({
    pos: new THREE.Vector3(4.33, 0, 3.75),
    radius: 2.0,
    floor: 'ground',
    label: 'Browse the shelf',
    action: async () => {
      await dialogue.play([
        { speaker: 'Christian', text: 'Cookbooks, a yearbook, and three identical copies of the same thriller. Classic.' },
      ]);
    },
  });

  later(() => phoneText('Olivia', 'make yourself at home! wine&#39;s in the kitchen, obviously'), 6000);

  // ---- crystal hunt: Olivia calls after you settle in — 5 crystals hidden in the house ----
  const crystalState = { active: false, found: 0, started: false };
  function makeCrystalMesh() {
    const g = new THREE.Group();
    const geo = new THREE.OctahedronGeometry(0.16, 0);
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
      color: 0xb080ff, emissive: 0x7040c0, emissiveIntensity: 0.9, roughness: 0.1, metalness: 0.3,
    }));
    m.scale.y = 1.6;
    g.add(m);

    return g;
  }

  const crystalSpots = [
    { x:3.25, z:8.65 }, { x:1.14, z:1.72 }, { x:-3.48, z:-6.16 },
    { x:1.18, z:-8.36 }, { x:-4.19, z:4.46 },
  ];
  const crystalMeshes = [];
  crystalSpots.forEach(sp => {
    const cm = makeCrystalMesh();
    cm.position.set(sp.x, 0.55, sp.z);
    cm.visible = false;
    ground.add(cm);
    crystalMeshes.push({ mesh: cm, taken: false, x: sp.x, z: sp.z });
  });
  function startHunt() {
    if (crystalState.started) return;
    crystalState.started = true;
    crystalState.active = true;
    crystalMeshes.forEach((c) => { c.mesh.visible = true; });
    showObjective('🔮 find 5 crystals around the house — Olivia needs them tonight', 6000);
  }
  // Olivia's crystal call fires only after the main quest is done (Tre's item) —
  // before that it hijacked the story thread and confused everyone
  function crystalCall() {
    if (crystalState.started) return;
    phoneText("Olivia", "omg hey — I&#39;m heading out but I lost my crystals around the house?? there&#39;s 5 of them. can you grab them and bring them to DC tonight — I NEED them for the full moon 🌕");
    later(() => { startHunt(); }, 4500);
  }

  let previousHint;
  function updateGuide(dt) {
    let hint;
    if (!items.main || !items.photoDone) {
      if (floor==='basement') hint='Return to the entry hall and take the bow staircase upstairs.';
      else if (floor==='upper') hint=items.main ? 'Find the other Olivia in the bronze bedroom.' : 'Find Olivia in the blue bedroom beyond the landing.';
      else if (!jimDone && !items.main && !items.photoDone) hint=pos.z>10 && (pos.x<1 || pos.z>11.75) ? 'Walk through the double doors. Jim is on the green sofa at the back.' : 'Talk to Jim in the sunken living room at the back.';
      else hint='Take the bow staircase in the entry hall to find Olivia.';
    } else if (!items.treItem) {
      hint=floor==='basement' ? 'Find Tre by the basement TV.' : 'Take the stairs down to the basement for the last item.';
    } else {
      hint=floor==='ground' ? 'All items collected — leave through the front door for Baltimore.' : 'Return to the main floor and leave for Baltimore.';
    }
    if (hint!==previousHint) {
      previousHint=hint;
      setObjective(hint);
    }

    const needOlivia = !items.main || !items.photoDone;
    if (floor==='basement') {
      if (items.treItem || needOlivia) steer(pos,-.33,.92);
      else steer(pos,-1.43,-5.52);
    } else if (floor==='upper') {
      if (!items.main) steer(pos,-.65,-5.11);
      else if (!items.photoDone) steer(pos,2.79,5.32);
      else steer(pos,-.54,1.53);
    } else if (items.treItem && !needOlivia) steer(pos,-3.45,9.75);
    else if (!needOlivia) steer(pos,-.33,5.85);
    else if (!jimDone && !items.main && !items.photoDone) steer(pos,-1.27,-5.28);
    else steer(pos,-1.94,5.85);
    guide.update(dt,pos);
    if (floor==='ground') {
      guide.group.position.y=livingLevel(guide.target.z);
      for (const arrow of guide.arrows) if (arrow.visible) arrow.position.y+=livingLevel(arrow.position.z);
    } else guide.group.position.y=0;
  }

  for (const item of interactions.items) {
    if (item.sparkle) floors[item.floor].group.add(item.sparkle);
  }
  exitInt.hidden=true;
  const prompt = document.getElementById('interact-prompt');
  function clearPath(a,b) {
    return followCam.clearance(a.x,a.z,b.x-a.x,b.z-a.z,1,true)===1;
  }
  let busy=false, callQueued=false;
  async function activate(item) {
    busy=true;
    player.frozen=true;
    player.vel.setScalar(0);
    if (item.once) item.done=true;
    try {
      await item.action(item);
    } finally {
      busy=false;
      player.frozen=false;
      input.clear();
    }
  }
  let fire;
  try { fire=positionalLoop({type:'noise',freq:900,x:-3.1,z:-8.82,maxDist:7,gain:.14,rate:3}); } catch {}
  window.__sceneHooks = {
    interactions, player, christian, followCam, camera, floors, items, crystalMeshes, crystalState, guide,
    get floor() { return floor; },
  };
  return {
    update(dt) {
      cooldown=Math.max(0,cooldown-dt);
      player.update(dt);
      footing.position.y=floor==='ground' ? livingLevel(pos.z) : 0;
      fire?.update(pos.x,floor==='basement' ? pos.z : 100);
      exitInt.hidden=!(items.main && items.photoDone && items.treItem);
      if (!exitInt.hidden && !callQueued) {
        callQueued=true;
        later(crystalCall,6000);
      }
      if (floor==='ground' && !busy && !dialogue.active) {
        pickups.update(dt,pos);
        if (crystalState.active) updateCrystals(dt);
      }
      updateGuide(dt);
      const it = performance.now() / 1000;
      const od2 = Math.hypot(christian.group.position.x - olivia.group.position.x, christian.group.position.z - olivia.group.position.z);
      if (floor === 'upper' && od2 < 4.5) {
        olivia.group.rotation.y = Math.atan2(christian.group.position.x - olivia.group.position.x, christian.group.position.z - olivia.group.position.z);
      }
      olivia.animateIdle(it);
      // pose for the camera when christian is close (photo game), idle otherwise
      const od = Math.hypot(christian.group.position.x - olivia2.group.position.x, christian.group.position.z - olivia2.group.position.z);
      if (floor === 'upper' && od < 4.5) {
        const ph = Math.floor(it / 2.2) % 3;
        olivia2.group.rotation.y = Math.atan2(christian.group.position.x - olivia2.group.position.x, christian.group.position.z - olivia2.group.position.z);
        if (olivia2.armL) {
          if (ph === 0) { olivia2.armL.rotation.z = 2.4; olivia2.armR.rotation.z = -0.3; }
          else if (ph === 1) { olivia2.armL.rotation.z = 0.3; olivia2.armR.rotation.z = -2.4; }
          else { olivia2.armL.rotation.z = 2.0; olivia2.armR.rotation.z = -2.0; }
        }
      } else {
        olivia2.animateIdle(it + 1.3);
      }
      followCam.update(dt, christian.group.position);

      player.updateVisibility(false);
      let best=null, distance=Infinity;
      if (!busy && !dialogue.active && !cooldown) {
        for (const item of interactions.items) {
          if (item.floor!==floor || item.hidden || (item.once && item.done)) continue;
          const d=Math.hypot(pos.x-item.pos.x,pos.z-item.pos.z);
          if (d<item.radius && d<distance && clearPath(pos,item.pos)) {
            best=item;
            distance=d;
          }
        }
      }
      prompt.classList.toggle('hidden',!best);
      if (best && this.prompt !== best) prompt.textContent = (document.body.classList.contains('touch') ? 'Tap — ' : 'E — ') + best.label;
      this.prompt = best;
      if (!dialogue.active && input.consumeInteract() && best) {
        prompt.classList.add('hidden');
        activate(best);
      }
    },
    dispose() {
      timers.forEach(clearTimeout);
      guide.clear();
      guide.edgeEl.remove();
      prompt.classList.add('hidden');
      delete window.__jim;
      delete window.__sceneHooks;
    },
  };

  function updateCrystals(dt) {
    const pp2 = christian.group.position;
    const tt = performance.now() / 1000;
    for (const c of crystalMeshes) {
      if (c.taken) continue;
      c.mesh.rotation.y += dt * 2.2;
      c.mesh.position.y = livingLevel(c.z) + 0.55 + Math.sin(tt * 2.4 + c.x) * 0.08;
      if (Math.hypot(pp2.x - c.x, pp2.z - c.z) < 1.19 && clearPath(pp2,c)) {
        c.taken = true;
        c.mesh.visible=false;
        crystalState.found++;
        const left = 5 - crystalState.found;
        showObjective(left > 0 ? '🔮 crystal ' + crystalState.found + ' of 5 — ' + left + ' still hidden' : '🔮 all 5 crystals! bring them to Olivia in DC tonight 🌕', 4000);
        if (window.__sfxBuzz) window.__sfxBuzz();
        // encounter beats while hunting — you run into the household
        if (!crystalState._enc) crystalState._enc = {};
        if (crystalState.found === 1 && !crystalState._enc.jim) {
          crystalState._enc.jim = true;
          dialogue.play([
            { speaker: 'Jim', text: 'A crystal? Oh that tracks. She has them in every room. The moon ones are the good ones, or so I am told. Frequently.' },
            { speaker: 'Christian', text: 'You just... live with this.' },
            { speaker: 'Jim', text: 'You learn to appreciate the full moon evenings. Very quiet house.' },
          ]);
        } else if (crystalState.found === 2 && !crystalState._enc.tre) {
          crystalState._enc.tre = true;
          dialogue.play([
            { speaker: 'Tre', text: '*sniffs the crystal in your hand, deeply unimpressed*' },
            { speaker: 'Christian', text: 'Not food, buddy. Magic rock. Allegedly.' },
          ]);
        } else if (crystalState.found === 3 && !crystalState._enc.o2) {
          crystalState._enc.o2 = true;
          dialogue.play([
            { speaker: 'Olivia?', text: 'Oh — you are doing the crystal thing. For her. Cute.' },
            { speaker: 'Christian', text: 'You are... the other one. Do YOU lose crystals too?' },
            { speaker: 'Olivia?', text: 'I never lose anything. That is one of the differences.' },
          ]);
        }
        if (left === 0) {
          crystalState.active = false;
          localStorage.setItem('cp-crystals', '1');
          later(() => phoneText("Olivia", "you found them?? you're a lifesaver — see you at the monument 🌕🔮"), 5000);
        }
      }
    }
  }
}
