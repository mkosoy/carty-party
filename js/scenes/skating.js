import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { sfxBlade } from '../engine/sfx.js';

export const rinkX = 8.2, rinkZ = 5.7;
export const onRink = p => (p.x/rinkX)**2 + ((p.z-6)/rinkZ)**2 < 1;

export function skateBlades(person) {
  const material = new THREE.MeshStandardMaterial({color:0xc8d9e6, metalness:.81, roughness:.22});
  const geometry = mergeGeometries([
    new THREE.BoxGeometry(.012,.023,.31),
    new THREE.BoxGeometry(.027,.04,.04).translate(0,.026,-.09),
    new THREE.BoxGeometry(.027,.04,.04).translate(0,.026,.084),
  ]);
  return [person.legL,person.legR].map(leg => {
    const blade = new THREE.Mesh(geometry,material);
    blade.position.set(0,-.111,.056);
    leg.userData.ankle.add(blade);
    return blade;
  });
}

// Keep a passing lane until the skater has cleared the player. Choosing
// a new side every frame makes the skater weave when the player turns.
export function lapSkater(guest, index, count) {
  const rx = 5.65 + index%2*.72, rz = 3.76 + index%2*.52;
  let angle = index*2*Math.PI/count, lane = 0, offset = 0;
  return (dt,player) => {
    angle += dt*.49;
    const x = Math.cos(angle), z = Math.sin(angle);
    const p = player.person.group.position;
    const dx = p.x-rx*x, dz = p.z-6-rz*z;
    const distance = Math.hypot(dx,dz);
    if (!lane && distance < 2.4) {
      const aheadX = (p.x+player.vel.x*.25)/rx;
      const aheadZ = (p.z-6+player.vel.z*.25)/rz;
      lane = aheadX**2 + aheadZ**2 >= 1 ? -1 : 1;
    }
    if (distance > 2.6) lane = 0;
    const target = lane*.88*(1-THREE.MathUtils.smoothstep(distance,1.1,2.5));
    const prior = offset;
    offset = THREE.MathUtils.damp(offset,target,10,dt);
    const sideways = (offset-prior)/Math.max(dt,.001);
    guest.group.position.set((rx+offset)*x,0,6+(rz+offset)*z);
    guest.group.rotation.y = Math.atan2(sideways*x-.49*(rx+offset)*z,sideways*z+.49*(rz+offset)*x);
    guest.animateSkate(angle*11+index,.7+.16*Math.sin(angle*3),-.46);
  };
}

export function iceMotion(player, scene, blades) {
  let phase = 0, push = 0, edge = 0, brake = 0;
  const { vel, person } = player;
  const p = person.group.position;
  const tracks = new THREE.InstancedMesh(new THREE.PlaneGeometry(.024,.2),
    new THREE.MeshBasicMaterial({color:0xf0ffff, transparent:true, opacity:.55, depthWrite:false}), 180);
  tracks.count = 0;
  tracks.frustumCulled = false;
  tracks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(tracks);
  let cursor = 0;
  const mark = new THREE.Object3D(), point = new THREE.Vector3();
  const previous = blades.map(() => new THREE.Vector3());
  function scratch(blade, index) {
    blade.getWorldPosition(point);
    const last = previous[index];
    // Only cut the ice while the runner is down. The center of a
    // planted runner is just over a centimeter above the ice at y=.03.
    if (!player.grounded || point.y > .065 || !onRink(point)) {
      last.y = 0;
      return;
    }
    const distance = Math.hypot(point.x-last.x,point.z-last.z);
    if (!last.y || distance > .6) {
      last.copy(point);
      return;
    }
    if (distance < .13) return;
    const heading = Math.atan2(point.x-last.x,point.z-last.z);
    mark.rotation.set(-Math.PI/2,heading,0,'YXZ');
    mark.scale.set(1+brake*3,distance/.2,1);
    mark.position.set((point.x+last.x)/2,.036,(point.z+last.z)/2);
    mark.updateMatrix();
    tracks.setMatrixAt(cursor,mark.matrix);
    cursor = (cursor+1)%tracks.instanceMatrix.count;
    tracks.count = Math.min(tracks.count+1,tracks.instanceMatrix.count);
    tracks.instanceMatrix.needsUpdate = true;
    last.copy(point);
  }
  return (dt,x,z) => {
    const power = Math.min(1,Math.hypot(x,z));
    const driving = power > .06 && player.grounded;
    let speed = vel.length();
    let heading = speed > .08 ? Math.atan2(vel.x,vel.z) : person.group.rotation.y;
    const angle = Math.atan2(x,z) - heading;
    const turn = Math.atan2(Math.sin(angle),Math.cos(angle));
    const stopping = driving && Math.abs(turn)>2.23 && speed>.24;
    const carving = driving && !stopping;
    edge = THREE.MathUtils.damp(edge,carving ? Math.sin(turn)*Math.min(speed/3,1) : 0,9,dt);
    const priorBrake = brake;
    brake = THREE.MathUtils.damp(brake,stopping ? 1 : 0,14,dt);
    push = THREE.MathUtils.damp(push,carving ? power : 0,7,dt);
    const previousStride = Math.floor(phase/Math.PI);
    phase += dt*(3.6+speed*.72);
    const pushOff = carving && Math.floor(phase/Math.PI)!==previousStride;
    if (speed>1 && (pushOff || (priorBrake<.25 && brake>=.25))) {
      sfxBlade(stopping, speed);
    }
    if (stopping) {
      speed = Math.max(0,speed-16*dt);
    } else if (carving) {
      const rate = speed < .3 ? Math.PI : dt*6/(1+.14*speed);
      heading += THREE.MathUtils.clamp(turn,-rate,rate);
      const impulse = 8.1 + 4.8*Math.sin(phase*2);
      speed += THREE.MathUtils.clamp(6.55*power-speed,-6*dt,impulse*dt);
    } else if (player.grounded) {
      speed = Math.max(0,speed*Math.exp(-.94*dt)-.68*dt);
    }
    vel.set(Math.sin(heading)*speed,0,Math.cos(heading)*speed);
    // Bleed off the outward component against the curved rail, leaving
    // tangential momentum. The two openings lead straight onto the snow.
    const nx = p.x/rinkX**2, nz = (p.z-6)/rinkZ**2;
    const radiusSq = nx*p.x + nz*(p.z-6);
    const outward = nx*vel.x + nz*vel.z;
    if (Math.abs(p.x)>1.43 && radiusSq>.79 && outward>0) {
      const slide = outward/(nx*nx+nz*nz);
      vel.x -= nx*slide;
      vel.z -= nz*slide;
    }
    player.move(dt);
    if (speed>.08) {
      const yaw = person.group.rotation.y;
      person.group.rotation.y += Math.atan2(Math.sin(heading-yaw),Math.cos(heading-yaw))*(1-Math.exp(-14*dt));
      window.__playerFacing = heading;
    }
    person.animateSkate(phase,push,edge,brake,Math.min(1,p.y*3));
    blades.forEach(scratch);
  };
}
