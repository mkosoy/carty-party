import * as THREE from 'three';
import { FollowCam } from '../engine/core.js';

// A continuous boom ray can pass through an open door, but never skip over
// a thin wall between frames, even on a fast reversal or a floor transition.
export class CasaCamera extends FollowCam {
  constructor(camera, bounds, rooms) {
    super(camera);
    this.bounds = bounds;
    this.rooms = rooms;
    this.distance = 5.6;
    this.aim = new THREE.Vector3();
  }

  clearance(x, z, dx, dz, distance, partitionsOnly = false) {
    const margin = partitionsOnly ? 0 : .25;
    const invX = 1 / (dx || 1e-9);
    const invZ = 1 / (dz || 1e-9);
    for (const b of this.bounds) {
      if (!b.tall || (partitionsOnly && !b.partition)) continue;
      const x1 = (b.minX - margin - x) * invX;
      const x2 = (b.maxX + margin - x) * invX;
      const z1 = (b.minZ - margin - z) * invZ;
      const z2 = (b.maxZ + margin - z) * invZ;
      const entry = Math.max(Math.min(x1,x2), Math.min(z1,z2));
      const exit = Math.min(Math.max(x1,x2), Math.max(z1,z2));
      if (entry >= 0 && entry < exit) distance = Math.min(distance,entry);
    }
    return distance;
  }

  snap(target, facing) {
    super.snap(target, facing);
    window.__camYaw = this.yaw;
    window.__playerFacing = facing;
    this.pitch = 0;
    this.lastDragT = performance.now() / 1000;
    this._recentering = false;
    this.distance = 5.6;
    this.place(target, 1);
  }

  update(dt, target) {
    this.updateOrbit(dt, false);
    this.place(target, dt);
  }

  frameSpeaker(speaker, player, guests) {
    const {x,z} = speaker.position;
    const facing = Math.atan2(player.x - x, player.z - z);
    speaker.rotation.y = facing;
    // Prefer the player's sight line. Try either shoulder if another
    // guest or a wall would get between the speaker and the lens.
    const ideal = this.camera.aspect < .75 ? 1.12 : 1.36;
    let distance = 0;
    let angle = facing;
    for (const offset of [0, .52, -.52, 1, -1]) {
      const dx = Math.sin(facing + offset), dz = Math.cos(facing + offset);
      let limit = this.clearance(x,z,dx,dz,ideal);
      for (const {group} of guests) {
        if (group === speaker) continue;
        const rx = group.position.x - x, rz = group.position.z - z;
        const along = rx*dx + rz*dz;
        if (along > 0 && Math.abs(rx*dz - rz*dx) < .38) limit = Math.min(limit, along - .4);
      }
      if (limit > distance) {
        distance = limit;
        angle = facing + offset;
      }
      if (distance === ideal) break;
    }
    if (distance < .65) {
      this.place(player, 0);
      return;
    }
    this.camera.position.set(x + distance*Math.sin(angle), 1.68, z + distance*Math.cos(angle));
    this.camera.lookAt(x, 1.51, z);
    // Use the existing first-person fade without changing the walking orbit.
    window.__camDistXZ = 0;
  }

  place(target, dt) {
    const {x,z} = target;
    const room = this.rooms.find(r => x >= r.l && x <= r.r && z >= r.n && z <= r.s);
    const dx = -Math.sin(this.yaw), dz = Math.cos(this.yaw);
    const limit = this.clearance(x,z,dx,dz,(room ? 4.25 : 5.6) * (1 - .22*this.pitch));
    this.distance = Math.min(limit, THREE.MathUtils.damp(this.distance,limit,5,dt));
    const d = this.distance;
    const close = 1 - THREE.MathUtils.smoothstep(d,1.3,3.1);
    const lift = room ? .93 : 1.55;
    const height = 1.77 + (1-close)*(lift + this.pitch*2.1);
    const cameraX = x + d*dx, cameraZ = z + d*dz;
    const inside = room || this.rooms.some(r => cameraX >= r.l && cameraX <= r.r && cameraZ >= r.n && cameraZ <= r.s);
    const underCanopy = (Math.abs(cameraX-1.5) < 2.1 && cameraZ < 10.3 && cameraZ > 7)
      || Math.hypot(cameraX-10,cameraZ+26) < 3.9;
    const ceiling = inside || underCanopy ? 2.56 : 5.7;
    this.pos.set(cameraX,Math.min(ceiling, height + target.y),cameraZ);
    this.camera.position.copy(this.pos);
    const lead = .6 + 2.15*close;
    this.aim.set(x-lead*dx,1.36 + target.y*.42 - .76*this.pitch,z-lead*dz);
    this.camera.lookAt(this.aim);
    window.__camDistXZ = d;
    window.__camPos = {x:cameraX, z:cameraZ};
  }
}
