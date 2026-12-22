import * as THREE from 'three';
import { glow, luminous, mesh, metal, ring } from './gigStage.js';

// Each lane belongs to one member of the first rescue team. Keep the
// controls over the same portals when the layout changes on rotation.
function sentry(ally, hud, index) {
  const base = new THREE.Group();
  ally.group.add(base);
  const platform = mesh(base,new THREE.CylinderGeometry(.3,.25,.055,32),metal(0x343055),0,-.51,.08);
  platform.scale.z = .7;
  const rim = ring(base,.3,.008,luminous(0x72eaff),0,-.483,.08);
  rim.rotation.x = Math.PI/2;
  rim.scale.y = .7;
  const crystal = new THREE.Group();
  base.add(crystal);
  const core = mesh(crystal,new THREE.OctahedronGeometry(.105),new THREE.MeshStandardMaterial({
    color:0xff35bd,emissive:0x890337,metalness:.45,roughness:.21,flatShading:true,
  }));
  core.scale.y = 1.46;
  const light = luminous(0xffdfef);
  const cage = ring(crystal,.136,.007,light);
  const warning = ring(crystal,.17,.009,luminous(0xff2982));
  glow(crystal,0xff1488,.62,0,0,.04);
  const flash = glow(base,0xffdf76,.68);
  const beam = mesh(base,new THREE.CylinderGeometry(.008,.014,1,8),luminous(0xffed8b));
  const burst = new THREE.Group();
  base.add(burst);
  const shard = new THREE.OctahedronGeometry(.013);
  for (let i=0; i<10; i++) {
    const a = i*Math.PI/5;
    const chip = mesh(burst,shard,light,.2*Math.cos(a),.2*Math.sin(a),.04*Math.sin(i));
    chip.rotation.z = a;
    chip.scale.x = 2.7;
  }
  const pad = document.createElement('button');
  pad.textContent = index+1;
  pad.setAttribute('aria-label','Fire from portal ' + (index+1));
  hud.appendChild(pad);
  return { ally, base, rim, crystal, core, cage, warning, flash, beam, burst, pad,
    spawn:-1, hit:-10, missed:-10 };
}

// Shuffle once per play, then alternate pairs to give each lane enough
// travel time even when the player misses every crystal.
function volley() {
  const order = [0,1,2,3];
  for (let i=3; i>0; i--) {
    const j = Math.floor(Math.random()*(i+1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

export function portalDefense(camera, portals, hud, sound) {
  const { formation, allies } = portals;
  const lanes = allies.slice(0,4).map((ally,i) => sentry(ally,hud,i));
  const score = hud.querySelector('strong');
  const streak = hud.querySelector('span');
  const hint = hud.querySelector('.gig-defense-hint');
  const axis = new THREE.Vector3(0,1,0);
  const ray = new THREE.Vector3();
  const origin = new THREE.Vector3();
  const schedule = [];
  const pointers = new Map();
  let time = 0, next = 0, hits = 0, combo = 0, points = 0;
  let previousAspect;
  function start() {
    hud.hidden = false;
    formation.visible = true;
    allies.forEach(({group},i) => { group.visible = i < 4; });
    const order = volley();
    for (let round=0; round<5; round++) {
      if (round%2) [order[0], order[1]] = [order[1], order[0]];
      const size = round < 3 ? 1 : 2;
      for (let i=0; i<4; i+=size) {
        const gap = size === 2 ? 1.42 : 1.02-round*.15;
        schedule.push({ at:(schedule.at(-1)?.at ?? .38)+gap, lanes:order.slice(i,i+size) });
      }
    }
    hint.textContent = 'Tap or swipe the pink crystals · 1–4';
    tally();
  }
  function tally() {
    score.textContent = hits+' / 20';
    streak.textContent = points+' pts' + (combo > 1 ? '  ×'+Math.min(5,combo) : '');
  }
  function fire(i) {
    const lane = lanes[i];
    if (lane.spawn < 0 || hud.hidden) return;
    lane.spawn = -1;
    lane.hit = time;
    hits++;
    combo++;
    points += 50*Math.min(5,combo);
    sound(340+Math.min(combo,8)*55,1310,.18);
    tally();
  }
  function aim(event) {
    const pad = document.elementFromPoint(event.clientX,event.clientY);
    if (pad === pointers.get(event.pointerId)) return;
    pointers.set(event.pointerId,pad);
    const i = lanes.findIndex(lane => lane.pad === pad);
    if (i >= 0) fire(i);
  }
  hud.onpointerdown = event => {
    hud.setPointerCapture(event.pointerId);
    aim(event);
  };
  hud.onpointermove = event => { if (event.buttons) aim(event); };
  hud.onlostpointercapture = event => pointers.delete(event.pointerId);
  function layout() {
    const columns = camera.aspect < 1.18 ? 2 : 4;
    const spacing = Math.min(2*camera.aspect/columns,1.07);
    const height = Math.min(columns === 2 ? .56 : 1.05,spacing*1.22);
    lanes.forEach(({ally,pad},i) => {
      const x = (i%columns-(columns-1)/2)*spacing;
      const y = columns === 2 ? (i<2 ? .34 : -.34) : .045;
      ally.group.position.set(x,y,0);
      ally.group.rotation.set(0,0,0);
      ally.group.scale.setScalar(height);
      ally.actor.position.set(0,0,.06);
      ally.actor.rotation.set(0,0,0);
      ally.actor.scale.setScalar(1);
      pad.style.left = (50+50*x/camera.aspect)+'%';
      pad.style.top = (50-50*y)+'%';
      pad.style.width = (50*spacing/camera.aspect)+'%';
      pad.style.height = (columns === 2 ? 34 : 72)+'%';
    });
    previousAspect = camera.aspect;
  }
  function updateLane(lane,i) {
    const { ally, crystal, core, cage, warning, flash, burst, beam, rim, pad } = lane;
    ally.portal(time+i,.51);
    const flight = (time-lane.spawn)/1.56;
    if (lane.spawn >= 0 && flight >= 1) {
      lane.spawn = -1;
      lane.missed = time;
      combo = 0;
      sound(145,43,.24);
      tally();
    }
    crystal.visible = lane.spawn >= 0;
    pad.classList.toggle('armed',crystal.visible);
    const age = time-lane.hit;
    if (age < .34) ally.pose?.(4+age*1.45);
    else ally.pose?.(1.5);
    rim.material.color.setHex(time-lane.missed < .35 ? 0xff293d : age < .4 ? 0xffce42 :
      crystal.visible ? 0xff2982 : 0x72eaff);
    if (crystal.visible) {
      // Compensate for perspective so crystals fly toward the player
      // within their own touch targets even in the outer lanes.
      const z = .26+flight*.55;
      const parallax = z*Math.tan(camera.fov*Math.PI/360);
      crystal.position.set(.067*Math.sin(i+flight*5)-ally.group.position.x*parallax,
        -.16+.04*Math.sin(flight*6)-ally.group.position.y*parallax,z);
      crystal.scale.setScalar(.55+.74*flight);
      core.rotation.set(.31,time*4,.2*Math.sin(time*5));
      cage.rotation.set(time*4,time*2,.7);
      warning.scale.setScalar(1.48-.66*flight);
    }
    ally.muzzle.visible = beam.visible = age < .14;
    flash.visible = burst.visible = age < .35;
    if (burst.visible) {
      burst.position.copy(crystal.position);
      burst.scale.setScalar(Math.sqrt(age)*3);
      flash.position.copy(crystal.position);
      flash.material.opacity = 1-age/.35;
    }
    if (beam.visible) {
      ally.muzzle.getWorldPosition(origin);
      ally.group.worldToLocal(origin);
      ray.subVectors(crystal.position,origin);
      beam.scale.y = ray.length();
      beam.quaternion.setFromUnitVectors(axis,ray.normalize());
      beam.position.lerpVectors(origin,crystal.position,.5);
    }
  }
  function update(t) {
    time = t;
    if (camera.aspect !== previousAspect) layout();
    formation.position.copy(camera.position);
    formation.position.z -= 5;
    formation.scale.setScalar(5*Math.tan(camera.fov*Math.PI/360));
    while (next < schedule.length && time >= schedule[next].at) {
      const cast = schedule[next++];
      for (const i of cast.lanes) lanes[i].spawn = cast.at;
      sound(260,490,.12);
      if (next === 13) hint.textContent = 'Double cast · swipe through both!';
    }
    lanes.forEach(updateLane);
    const ending = time-schedule.at(-1).at-1.56;
    if (ending > 0) hint.textContent = hits === 20 ? 'Perfect defense!' : hits+' spells shattered';
    return ending > 1.25;
  }
  function stop() {
    hud.hidden = true;
    formation.visible = false;
    for (const lane of lanes) lane.base.visible = false;
  }
  return { start, update, fire, stop, get points() { return points; } };
}
