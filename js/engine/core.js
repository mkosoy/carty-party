import { sfxCamera, sfxVinyl, sfxStep } from './sfx.js';
import * as THREE from 'three';
import { saveInventory } from './collectibles.js';

// Third-person follow camera with soft damping.
export class FollowCam {
  constructor(camera) {
    this.camera = camera;
    this.offset = new THREE.Vector3(0, 3.4, 5.6);
    this.lookOffset = new THREE.Vector3(0, 2.0, 0);
    this.pos = new THREE.Vector3();
    this.shake = 0;
    this.yaw = 0;
    this.pitch = 0;
    this.autoAlign = true;
  }
  setRoom(minX, maxX, minZ, maxZ, maxY = 0) {
    this.room = { minX, maxX, minZ, maxZ, maxY };
  }
  updateOrbit(dt, alignAtRest = true) {
    // consume orbit input (mouse drag / touch drag on the right half)
    const inp = window.__gameInput;
    if (inp) {
      const dragging = Math.abs(inp.camDX) > 0.0001 || Math.abs(inp.camDY) > 0.0001;
      if (dragging) {
        this.yaw += inp.camDX * 0.85;
        if (inp.camDX) inp.steerThumbstick?.(this.yaw);
        this.pitch = Math.max(-0.4, Math.min(1.0, this.pitch + inp.camDY * 0.85));
        this.lastDragT = performance.now() / 1000;
      }
      inp.camDX = 0; inp.camDY = 0;
      // Allow a manual orbit even when a scene needs stable steering axes.
      const nowT = performance.now() / 1000;
      const axes = inp.axes?.();
      const inputActive = axes && (Math.abs(axes.x) > 0.1 || Math.abs(axes.z) > 0.1);
      // three regimes: input held — normal deadzone re-centering; idle or
      // frozen — only correct BAD misalignment (face-on), so deliberate camera
      // inspection while standing still is not fought
      const moving = inputActive || alignAtRest;
      if (this.autoAlign && moving && (!this.lastDragT || nowT - this.lastDragT > 0.9) && window.__playerFacing !== undefined) {
        // correct alignment target is pi - facing, NOT facing: facing uses
        // atan2(x,z) where forward-away-from-camera = pi, while camera yaw 0
        // already means "behind looking forward". aligning to raw facing puts
        // the camera exactly 180deg wrong — in FRONT of the player. (strafe
        // tests can't detect this: at +/-90deg both targets coincide.)
        let targetYaw = Math.PI - window.__playerFacing;
        let d = targetYaw - this.yaw;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        // deadzone: diagonal nudges and small corrections must NOT rotate the
        // camera — in tight rooms constant micro-swinging is nauseating. only
        // deliberate direction changes (strafe, reverse, big turns) re-center.
        // once a re-center starts it finishes (hysteresis 0.12) so it never stutters
        const ad = Math.abs(d);
        const engageAt = inputActive ? 0.75 : 1.2;
        if (ad > engageAt) this._recentering = true;
        if (ad < 0.06) this._recentering = false;
        if (this._recentering) {
          // Cap the angular speed on reversals, then ease into alignment.
          const step = d * (1 - Math.exp(-8 * dt));
          this.yaw += THREE.MathUtils.clamp(step, -6.8 * dt, 6.8 * dt);
        }
      }
    }
    window.__camYaw = this.yaw;
  }
  update(dt, target) {
    this.updateOrbit(dt);
    // rotate the follow offset by the yaw, lift/drop with pitch
    const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw);
    const dist = 1 - this.pitch * 0.35;
    const rot = new THREE.Vector3(
      (this.offset.x * cy - this.offset.z * sy) * dist,
      this.offset.y + this.pitch * 3.2,
      (this.offset.x * sy + this.offset.z * cy) * dist
    );
    let desired = target.clone().add(rot);
    if (this.room) {
      const m = 0.8;
      // pull-in instead of wall-slide: if the orbit position would leave the room,
      // shrink the camera distance toward the player until it fits — this keeps
      // rotation smooth in small venues instead of the camera grinding along walls
      for (let shrink = 0; shrink < 6; shrink++) {
        const cx = Math.max(this.room.minX + m, Math.min(this.room.maxX - m, desired.x));
        const cz = Math.max(this.room.minZ + m, Math.min(this.room.maxZ - m, desired.z));
        if (cx === desired.x && cz === desired.z) break;
        desired = target.clone().add(rot.clone().multiplyScalar(Math.max(0.45, 1 - (shrink + 1) * 0.11)));
        // constant over-shoulder floor, NOT a rising one: a floor that grows
        // with shrink ends up HIGHER than the unshrunk camera in small rooms
        // (house: normal height 2.6, forced floor hit 3.35) — that is the
        // top-down "camera on my head" angle. height already scales down with
        // the shrink factor via rot; the floor only keeps it above shoulder.
        desired.y = Math.max(desired.y, target.y + 1.8);
      }
      desired.x = Math.max(this.room.minX + m, Math.min(this.room.maxX - m, desired.x));
      desired.z = Math.max(this.room.minZ + m, Math.min(this.room.maxZ - m, desired.z));
      // never rise above the room's walls — past wall-top height the camera sees
      // gray voids and ceiling planes (the 'camera inside the wall' screenshots)
      if (this.room.maxY > 0) desired.y = Math.min(desired.y, target.y + this.room.maxY);
    }
    // camera collision-lite: if the desired spot is inside a collision box, pull toward the player
    const obs = window.__playerBounds;
    if (obs && obs.length) {
      let guard = 0;
      const inside = (p) => obs.some((b) => {
        if (p.x < b.minX - 0.15 || p.x > b.maxX + 0.15 || p.z < b.minZ - 0.15 || p.z > b.maxZ + 0.15) return false;
        const bw = b.maxX - b.minX, bd = b.maxZ - b.minZ;
        const wallish = b.tall || (Math.min(bw, bd) <= 0.8 && Math.max(bw, bd) >= 1.8);
        return wallish ? p.y < 2.9 : p.y < 1.55;
      });
      while (inside(desired) && guard < 12) {
        desired.lerp(target.clone().add(new THREE.Vector3(0, 1.8, 0)), 0.28);
        guard++;
      }
    }
    // crush-overhead escape hatch: when collision has crushed the camera under
    // ~1.7m, the horizontal view is nothing but blank wall — useless. blend
    // toward an overhead look-down instead: you always see the player and the
    // immediate floor around them, which is strictly more informative. this is
    // the standard tight-corner solution in third-person games.
    {
      const hd = Math.hypot(desired.x - target.x, desired.z - target.z);
      this._crush = hd < 1.9 ? 1 - hd / 1.9 : 0;
      if (hd < 1.9) {
        const crush = this._crush;
        // close over-shoulder instead of true top-down: a moderate high angle
        // keeps the room readable — straight-down reads as a broken camera.
        desired.y = Math.max(desired.y, target.y + 1.45 + crush * 0.75);
        const over = Math.min(0.28, crush * 0.32);
        desired.x += (target.x - desired.x) * over;
        desired.z += (target.z - desired.z) * over;
      }
    }
    // line-of-sight occlusion: walk the segment from the player to the camera —
    // if a BIG blocker (structural column, wall segment — not furniture) sits
    // between them, pull the camera just in front of it. furniture stays exempt
    // so the camera keeps flying over couches/tables.
    if (obs && obs.length) {
      const tx2 = target.x, tz2 = target.z;
      const odx = desired.x - tx2, odz = desired.z - tz2;
      const olen = Math.hypot(odx, odz);
      if (olen > 0.8) {
        const oux = odx / olen, ouz = odz / olen;
        let cut = -1;
        for (let s = 0.9; s < olen; s += 0.2) {
          const px2 = tx2 + oux * s, pz2 = tz2 + ouz * s;
          for (const b of obs) {
            const bw = b.maxX - b.minX, bd = b.maxZ - b.minZ;
            // wall-like = thin in one axis, long in the other (structural), not furniture chunks
            const wallish = b.tall || (Math.min(bw, bd) <= 0.6 && Math.max(bw, bd) >= 1.8);
            if (wallish && px2 > b.minX - 0.05 && px2 < b.maxX + 0.05 && pz2 > b.minZ - 0.05 && pz2 < b.maxZ + 0.05) { cut = s; break; }
          }
          if (cut > 0) break;
        }
        if (cut > 0) {
          const nl = Math.max(1.3, cut - 0.45);
          desired.x = tx2 + oux * nl;
          desired.z = tz2 + ouz * nl;
        }
      }
    }
    // fast pull-in, slow ease-out: collapsing must keep up instantly (never clip walls),
    // but recovery drifts back gently so the frame doesn't pump while maneuvering
    const curDist = this.pos.distanceTo(target);
    const desDist = desired.distanceTo(target);
    const curHd = Math.hypot(this.pos.x - target.x, this.pos.z - target.z);
    const rate = desDist < curDist ? 9.0 : (curHd < 2.0 ? 4.2 : 1.6);
    this.pos.lerp(desired, Math.min(1, dt * rate));
    this.camera.position.copy(this.pos);
    // publish horizontal camera distance — the player fade reads this
    window.__camDistXZ = Math.hypot(this.camera.position.x - target.x, this.camera.position.z - target.z);
    window.__camPos = { x: this.camera.position.x, z: this.camera.position.z };
    if (this.room) {
      this.camera.position.y = Math.min(this.camera.position.y, this.room.maxY);
    }
    if (this.shake > 0) {
      this.camera.position.x += (Math.random() - 0.5) * this.shake;
      this.camera.position.y += (Math.random() - 0.5) * this.shake;
      this.shake = Math.max(0, this.shake - dt * 1.5);
    }
    // crush-aware aim: at full crush the camera is nearly overhead — aiming at
    // the usual chest-height point looks straight into the wall. drop the aim
    // toward the player's feet so the view becomes a readable look-down.
    const la = this.lookOffset.clone();
    if (this._crush) {
      la.y = Math.max(0.7, la.y - this._crush * 1.6);
      // shoulder-cam aim: pan the frame sideways as the camera gets close — the
      // player's back stops filling the frame and the room stays readable.
      // scales with actual closeness, not just the hard-crush threshold
      const fdx = target.x - this.camera.position.x, fdz = target.z - this.camera.position.z;
      const fl = Math.hypot(fdx, fdz) || 1;
      const close = Math.max(this._crush || 0, Math.max(0, (2.7 - fl) / 2.7));
      const px2 = -fdz / fl, pz2 = fdx / fl;
      la.x += px2 * close * 1.05;
      la.z += pz2 * close * 1.05;
    }
    this.camera.lookAt(target.clone().add(la));
  }
  snap(target, facing = 0) {
    // start BEHIND the player's initial facing, not at the fixed default offset —
    // before this, scenes spawning the player facing +z opened with the camera
    // squarely in front of them (measured behindness -1 at spawn)
    this.yaw = Math.PI - facing;
    const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw);
    const rot = new THREE.Vector3(
      this.offset.x * cy - this.offset.z * sy,
      this.offset.y,
      this.offset.x * sy + this.offset.z * cy
    );
    this.pos.copy(target.clone().add(rot));
    if (this.room) {
      const m = 0.45;
      this.pos.x = Math.max(this.room.minX + m, Math.min(this.room.maxX - m, this.pos.x));
      this.pos.z = Math.max(this.room.minZ + m, Math.min(this.room.maxZ - m, this.pos.z));
    }
  }
}

// Player controller: screen-relative movement (camera looks north-ish),
// wall collision against AABB list, procedural walk anim.


// Objective guide beacon: a bobbing golden diamond + light column marking
// where the player should go next. Reusable across scenes.
export class GuideMarker {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    const diamond = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.36),
      new THREE.MeshBasicMaterial({ color: 0xffd663 })
    );
    diamond.position.y = 5.9;
    this.group.add(diamond);
    this.diamond = diamond;
    // light column down to the ground
    const col = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.3, 5.6, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffd663, transparent: true, opacity: 0.09, side: THREE.DoubleSide, depthWrite: false })
    );
    col.position.y = 2.8;
    this.group.add(col);
    // pulsing ground ring
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.55, 0.05, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xffd663, transparent: true, opacity: 0.7 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.06;
    this.group.add(ring);
    this.ring = ring;
    const light = new THREE.PointLight(0xffd663, 2.5, 7);
    light.position.y = 2.6;
    this.group.add(light);
    this.group.visible = false;
    scene.add(this.group);
    this.target = null;
    // breadcrumb trail: little gold arrows marching along the floor toward
    // the target, so you always know which way to walk
    this.arrows = [];
    for (let i = 0; i < 5; i++) {
      const geo = new THREE.ConeGeometry(0.16, 0.42, 4);
      geo.rotateX(Math.PI / 2); // cone axis now points along +z, so yaw alone aims it
      const arrow = new THREE.Mesh(
        geo,
        new THREE.MeshBasicMaterial({ color: 0xffd663, transparent: true, opacity: 0.85 })
      );
      arrow.visible = false;
      scene.add(arrow);
      this.arrows.push(arrow);
    }
    this.trailT = 0;
    // screen-edge objective arrow: gold chevron pinned to the screen rim pointing
    // toward the target whenever it's offscreen — works through walls, unlike the 3D beacon
    const el = document.createElement('div');
    el.style.cssText = 'position:fixed;z-index:55;pointer-events:none;display:none;font-size:44px;color:#ffd663;text-shadow:0 0 12px rgba(255,214,99,1),0 0 4px rgba(255,214,99,1),0 2px 4px #000;font-family:Arial,sans-serif;background:rgba(8,8,16,.55);width:58px;height:58px;border-radius:50%;display:none;align-items:center;justify-content:center;line-height:1';
    el.className = 'scene-dom-extra guide-direction';
    el.setAttribute('aria-hidden','true');
    el.textContent = '\u27A4';
    document.body.appendChild(el);
    el.style.top = el.style.left = '0';
    this.edgeEl = el;
    this._pv = new THREE.Vector3();
  }
  setTarget(x, z, elevation = 0) {
    window.__guideTarget = { x, z };
    this.group.position.set(x, elevation, z);
    this.group.visible = true;
    this.target = { x, z };
  }
  clear() {
    window.__guideTarget = null;
    this.group.visible = false;
    this.target = null;
    for (const a of (this.arrows || [])) a.visible = false;
  }
  update(dt, playerPos) {
    this.trailT = (this.trailT || 0) + dt;
    if (!this.group.visible) {
      for (const a of (this.arrows || [])) a.visible = false;
      if (this.edgeEl) this.edgeEl.style.display = 'none';
      return;
    }
    const t = performance.now() / 1000;
    this.diamond.rotation.y += dt * 2.2;
    this.diamond.position.y = 5.9 + Math.sin(t * 2.4) * 0.22;
    const pulse = 1 + Math.sin(t * 3) * 0.18;
    this.ring.scale.set(pulse, pulse, 1);
    this.ring.material.opacity = 0.5 + Math.sin(t * 3) * 0.25;
    // breadcrumb arrows marching from the player toward the target
    if (this.target && playerPos) {
      const dx = this.target.x - playerPos.x;
      const dz = this.target.z - playerPos.z;
      const d = Math.hypot(dx, dz);
      if (d > 2.0) {
        const ux = dx / d, uz = dz / d;
        const ang = Math.atan2(dx, dz);
        for (let i = 0; i < this.arrows.length; i++) {
          const span = this.arrows.length * 1.25;
          const f = ((this.trailT * 2.0 + i * 1.25) % span) + 1.0;
          const dist = Math.min(f, d - 1.0);
          const a = this.arrows[i];
          a.visible = dist > 0.5;
          if (a.visible) {
            a.position.set(playerPos.x + ux * dist, this.group.position.y + 0.07, playerPos.z + uz * dist);
            a.rotation.set(0, ang, 0);
            a.material.opacity = 0.95 - (i / this.arrows.length) * 0.4;
            // never paint one onto the camera lens — when the target is behind
            // the player the trail marches straight into the camera and one
            // arrow fills the whole screen as a giant gold triangle
            const cam2 = window.__gameCamera;
            if (cam2 && cam2.position.distanceTo(a.position) < 2.4) a.visible = false;
          }
        }
      } else {
        for (const a of this.arrows) a.visible = false;
      }
      // screen-edge arrow when target is offscreen
      const cam = window.__gameCamera;
      if (cam && this.target && d > 2.5) {
        this._pv.set(this.target.x, this.group.position.y + 1.2, this.target.z).project(cam);
        const nx = this._pv.x, ny = this._pv.y, nz = this._pv.z;
        const onscreen = nz < 1 && Math.abs(nx) < 0.82 && Math.abs(ny) < 0.8;
        if (onscreen) {
          this.edgeEl.style.display = 'none';
        } else {
          const direction = nz > 1 ? -1 : 1;
          const angle = Math.atan2(-ny * direction, nx * direction);
          const cx = innerWidth / 2, cy = innerHeight / 2;
          const dx = Math.cos(angle) * (cx - 38);
          const dy = Math.sin(angle) * Math.max(20, cy - 80);
          const x = cx + dx, y = cy + dy;
          // Keep the guide clear of both thumb controls and point along
          // the screen-space displacement after accounting for aspect.
          const atControls = document.body.classList.contains('touch')
            && (x < 130 || x > innerWidth - 130) && y > cy;
          const top = atControls ? Math.min(y, Math.max(cy, innerHeight - 270)) : y;
          this.edgeEl.style.display = 'flex';
          this.edgeEl.style.transform = 'translate3d(' + (x - 29) + 'px,' + (top - 29) + 'px,0) rotate(' + Math.atan2(dy, dx) + 'rad)';
        }
      } else if (this.edgeEl) {
        this.edgeEl.style.display = 'none';
      }
    } else if (this.edgeEl) {
      this.edgeEl.style.display = 'none';
    }
  }
}

// Walk-over collectibles: drop-in items that bob and spin, pick up on touch.
export class Pickups {
  constructor(scene) {
    this.scene = scene;
    this.items = [];
  }
  add(mesh, x, z, id, onPick, persist = true) {
    let taken = false;
    if (persist) {
      try { taken = (JSON.parse(localStorage.getItem('cp-collected') || '[]')).includes(id); } catch {}
    }
    mesh.position.set(x, 0.5, z);
    if (!taken) this.scene.add(mesh);
    this.items.push({ mesh, id, onPick, taken, baseY: 0.5, persist });
  }
  update(dt, playerPos) {
    const t = performance.now() / 1000;
    if (this.bursts && this.bursts.length) {
      for (let bi = this.bursts.length - 1; bi >= 0; bi--) {
        const b = this.bursts[bi];
        b.t += dt;
        b.m.scale.setScalar(1 + b.t * 5);
        b.m.material.opacity = Math.max(0, 0.95 - b.t * 2.2);
        b.m.position.y = 0.12 + b.t * 0.8;
        if (b.t > 0.5) { this.scene.remove(b.m); b.m.geometry.dispose(); b.m.material.dispose(); this.bursts.splice(bi, 1); }
      }
    }
    for (const it of this.items) {
      if (it.taken) continue;
      it.mesh.rotation.y += dt * 1.8;
      it.mesh.position.y = it.baseY + Math.sin(t * 2.5 + it.mesh.position.x) * 0.08;
      const dx = playerPos.x - it.mesh.position.x;
      const dz = playerPos.z - it.mesh.position.z;
      const dy = playerPos.y - it.mesh.position.y;
      if (dx * dx + dz * dz < 0.95 && dy < 1.2) {
        it.taken = true;
        it.mesh.visible = false;
        if (it.persist !== false) {
          try {
            const ids = JSON.parse(localStorage.getItem('cp-collected') || '[]');
            if (!ids.includes(it.id)) { ids.push(it.id); localStorage.setItem('cp-collected', JSON.stringify(ids)); }
          } catch {}
        }
        // burst: expanding gold ring so the pickup feels rewarding
        if (!this.bursts) this.bursts = [];
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.3, 0.035, 8, 24),
          new THREE.MeshBasicMaterial({ color: 0xffd770, transparent: true, opacity: 0.95 })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(it.mesh.position.x, 0.12, it.mesh.position.z);
        this.scene.add(ring);
        this.bursts.push({ m: ring, t: 0 });
        try { (it.id || '').startsWith('camera') ? sfxCamera() : sfxVinyl(); } catch {}
        if (it.onPick) it.onPick(it.id);
        if (it.persist) saveInventory();
      }
    }
  }
  count() { return this.items.filter((i) => i.taken).length; }
  total() { return this.items.length; }
}

export class PlayerController {
  constructor(person, input, bounds) {
    this.person = person;
    // Leave the center of the view clear when inspecting objects up close.
    if (person.nameTag) person.nameTag.visible = false;
    this.input = input;
    this.bounds = bounds || []; // {minX,maxX,minZ,maxZ}
    window.__playerBounds = this.bounds;
    this.speed = 4.1;
    this.vel = new THREE.Vector3();
    this.frozen = false;
    this.vy = 0;
    this.grounded = true;
    this.jumpQueued = false;
    this.turnLean = 0;
  }
  jump() {
    if (this.grounded && !this.frozen) {
      this.vy = 5.2;
      this.grounded = false;
    }
  }
  updateVisibility(keepOverhead = true) {
    // progressive fade instead of binary pop: at normal distance fully
    // opaque, fading out as the camera is forced in — a crush closeup never
    // fills the screen with your own back, and there's no jarring vanish.
    const d = window.__camDistXZ;
    if (d === undefined) return;
    if (!this._fadeMats) {
      this._fadeMats = [];
      const seen = new Set();
      this.person.group.traverse((o) => {
        if (o.isMesh && o.material && !seen.has(o.material)) {
          seen.add(o.material);
          if (o.material.transparent !== true) { o.material.transparent = true; }
          this._fadeMats.push(o.material);
        }
      });
    }
    const FADE_START = 2.7, FADE_END = 1.5;
    let op = 1;
    if (d < FADE_START) op = Math.max(0, (d - FADE_END) / (FADE_START - FADE_END));
    // overhead exception: when the crush-overhead logic lifts the camera steeply
    // above the player, the player is the reference point for the whole view —
    // fading them out leaves a featureless floor/wall. only fade for close
    // HORIZONTAL cameras, never for overhead ones.
    const cam = window.__gameCamera;
    if (keepOverhead && cam && d > 0.01) {
      const dy = cam.position.y - this.person.group.position.y;
      const elev = Math.atan2(dy, d);
      if (elev > 0.9) op = 1;
    }
    // small hysteresis: don't bother writing when unchanged
    if (this._lastFadeOp !== undefined && Math.abs(op - this._lastFadeOp) < 0.02) return;
    this._lastFadeOp = op;
    for (const m of this._fadeMats) m.opacity = op;
    this.person.group.visible = op > 0.02;
  }
  move(dt) {
    const p = this.person.group.position;
    const nx = p.x + this.vel.x * dt;
    const nz = p.z + this.vel.z * dt;
    if (!this.collides(nx, p.z)) p.x = nx; else this.vel.x = 0;
    if (!this.collides(p.x, nz)) p.z = nz; else this.vel.z = 0;
  }
  update(dt, direction = null, skate = null) {
    this.updateVisibility();
    window.__playerFrozen = this.frozen;
    if (this.input.consumeJump && this.input.consumeJump()) this.jump();
    const gg = this.person.group;
    if (!this.grounded || this.vy > 0) {
      this.vy -= 14 * dt;
      gg.position.y += this.vy * dt;
      if (gg.position.y <= 0) {
        gg.position.y = 0;
        this.vy = 0;
        this.grounded = true;
      }
    }
    if (this.frozen) {
      this.turnLean = 0;
      this.vel.set(0,0,0);
      this.person.animateIdle(performance.now() / 1000, dt);
      return;
    }
    const { x, z } = direction ?? this.input.axes();
    if (skate) return skate(dt, x, z);
    const g = this.person.group;
    const magnitude = Math.min(1, Math.hypot(x, z));
    const moving = magnitude > .05;
    // Give the first half of a stick throw more room for precise steps.
    const len = direction ? magnitude : magnitude * (.65 + .35 * magnitude);
    let lean = 0;
    // velocity smoothing: accelerate toward input direction, glide to stop
    let tvx = 0, tvz = 0;
    if (moving) {
      const targetAngle = Math.atan2(x, z);
      const joyMag = Math.hypot(this.input.joyX || 0, this.input.joyY || 0);
      const shift = this.input.keys.has('ShiftLeft') || this.input.keys.has('ShiftRight');
      const sprint = direction ? 1 : shift ? 1.55 : 1 + .55 * THREE.MathUtils.smoothstep(joyMag,.72,1);
      tvx = Math.sin(targetAngle) * this.speed * len * sprint;
      tvz = Math.cos(targetAngle) * this.speed * len * sprint;
      // face movement direction with shortest-arc easing
      let diff = targetAngle - g.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      g.rotation.y += diff * (1 - Math.exp(-16 * dt));
      lean = -Math.sin(diff) * len * .19;
      window.__playerFacing = targetAngle;
    }
    this.turnLean = THREE.MathUtils.damp(this.turnLean,lean,12,dt);
    const sprinting = this.vel.lengthSq() > 25 && moving;
    if (sprinting && this.grounded) {
      this.puffT = (this.puffT || 0) - dt;
      if (this.puffT <= 0) {
        this.puffT = 0.16;
        const sc = this.person.group.parent;
        if (sc) {
          const puff = new THREE.Mesh(
            new THREE.SphereGeometry(0.09, 6, 6),
            new THREE.MeshBasicMaterial({ color: 0xcccccc, transparent: true, opacity: 0.5 })
          );
          puff.position.set(g.position.x, 0.08, g.position.z);
          sc.add(puff);
          this.puffs = this.puffs || [];
          this.puffs.push({ m: puff, t: 0, sc });
        }
      }
    }
    if (this.puffs && this.puffs.length) {
      for (let pi = this.puffs.length - 1; pi >= 0; pi--) {
        const p = this.puffs[pi];
        p.t += dt;
        p.m.scale.setScalar(1 + p.t * 3);
        p.m.position.y += dt * 0.7;
        p.m.material.opacity = Math.max(0, 0.5 - p.t * 1.1);
        if (p.t > 0.5) { p.sc.remove(p.m); p.m.geometry.dispose(); p.m.material.dispose(); this.puffs.splice(pi, 1); }
      }
    }

    const response = 1 - Math.exp(-(moving ? 23 : 32) * dt);
    this.vel.x += (tvx - this.vel.x) * response;
    this.vel.z += (tvz - this.vel.z) * response;
    const spd = Math.hypot(this.vel.x, this.vel.z);
    if (spd > 0.12 || !this.grounded) {
      this.move(dt);
      const travel = Math.hypot(this.vel.x, this.vel.z);
      const lift = this.grounded ? 0 : THREE.MathUtils.smoothstep(g.position.y, 0, .46);
      this.person.animateWalk(dt, travel / 4.1, lift, this.turnLean);
      // footsteps on each stride half-cycle
      const phase = this.person.walkPhase || 0;
      if (this.grounded && travel > .12 && this.__lastStepPhase !== undefined && Math.floor(phase / Math.PI) !== Math.floor(this.__lastStepPhase / Math.PI)) {
        try { sfxStep(spd > this.speed * 0.8); } catch {}
      }
      this.__lastStepPhase = phase;
    } else {
      this.vel.x = 0; this.vel.z = 0;
      this.person.animateIdle(performance.now() / 1000, dt);
    }
  }
  collides(x, z) {
    const r = 0.34;
    for (const b of this.bounds) {
      if (x + r > b.minX && x - r < b.maxX && z + r > b.minZ && z - r < b.maxZ) return true;
    }
    return false;
  }
}

// Interaction registry: points in the world the player can walk up to and
// press E on. Each: {pos: Vector3, radius, label, action, once, done}.
let sparkleTex = null;
function getSparkleTex() {
  if (sparkleTex) return sparkleTex;
  const cv = document.createElement('canvas');
  cv.width = 64; cv.height = 64;
  const x = cv.getContext('2d');
  const grad = x.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255,235,170,1)');
  grad.addColorStop(0.4, 'rgba(255,210,110,0.55)');
  grad.addColorStop(1, 'rgba(255,210,110,0)');
  x.fillStyle = grad;
  x.fillRect(0, 0, 64, 64);
  x.fillStyle = '#fff2c0';
  x.beginPath();
  x.moveTo(32, 2);
  x.quadraticCurveTo(35, 29, 58, 32);
  x.quadraticCurveTo(35, 35, 32, 62);
  x.quadraticCurveTo(29, 35, 6, 32);
  x.quadraticCurveTo(29, 29, 32, 2);
  x.fill();
  sparkleTex = new THREE.CanvasTexture(cv);
  return sparkleTex;
}

export class Interactions {
  constructor(scene) { this.items = []; this.scene = scene || null; }
  add(item) {
    this.items.push(item);
    // floating gold glint so interactive spots are visible in the world
    if (this.scene && !item.noSparkle) {
      const smat = new THREE.SpriteMaterial({ map: getSparkleTex(), transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending });
      const spr = new THREE.Sprite(smat);
      spr.scale.set(0.45, 0.45, 1);
      spr.position.copy(item.pos).add(new THREE.Vector3(0, 1.7, 0));
      this.scene.add(spr);
      item.sparkle = spr;
      window.__sparkles = window.__sparkles || [];
      window.__sparkles.push({ spr, base: spr.position.y, phase: Math.random() * 6.28, item });
    }
    return item;
  }
  nearest(pos, canReach) {
    let best = null, bestD = Infinity;
    for (const it of this.items) {
      if (it.hidden || (it.done && it.once)) continue;
      const d = pos.distanceTo(it.pos);
      if (d < it.radius && d < bestD && (!canReach || canReach(pos, it.pos))) { best = it; bestD = d; }
    }
    // hysteresis: in dense clusters (fireplace + poster + card all in reach) the
    // prompt used to flip between neighbors on every tiny step. once an item is
    // selected, keep it until it's out of radius or a rival is CLEARLY closer —
    // the prompt stays stable while still switching when you mean it to.
    const last = this._lastNear;
    if (last && !last.hidden && !(last.done && last.once)) {
      const ld = pos.distanceTo(last.pos);
      if (ld < last.radius && best && last !== best && ld < bestD * 1.45 && (!canReach || canReach(pos, last.pos))) {
        return last;
      }
    }
    this._lastNear = best;
    return best;
  }
}

// Dialogue sequence player. Lines: [{speaker, text}]. Resolves a promise
// when finished. Blocks player movement meanwhile (scene decides).
export class Dialogue {
  constructor(input) {
    this.input = input;
    this.box = document.getElementById('dialogue-box');
    this.speakerEl = document.getElementById('dialogue-speaker');
    this.textEl = document.getElementById('dialogue-text');
    this.active = false;
    const skipEl = document.getElementById('dialogue-skip');
    if (skipEl) skipEl.addEventListener('click', (e) => {
      e.stopPropagation();
      this.input.escapeQueued = true;
    });
  }
  play(lines) {
    // serialize conversations: overlapping play() calls (encounter dialogue
    // firing while another chat is open) used to run two tick loops fighting
    // over the same box — flickering speakers, split input, lost resolution.
    if (!this._chain) this._chain = Promise.resolve();
    const run = this._chain.then(() => this._playOnce(lines));
    this._chain = run.catch(() => {});
    return run;
  }
  _playOnce(lines) {
    return new Promise((resolve) => {
      this.active = true;
      this.box.classList.remove('hidden');
      let i = 0;
      const show = () => {
        const line = lines[i];
        this.speaker = line.speaker || '';
        this.speakerEl.textContent = this.speaker;
        this.textEl.textContent = line.text;
        const portraitEl = document.getElementById('dialogue-portrait');
        if (portraitEl && this.faceMap) {
          const src = this.faceMap[line.speaker];
          if (src) { portraitEl.src = src; portraitEl.style.display = 'block'; }
          else portraitEl.style.display = 'none';
        }
        if (this.voiceManifest) {
          const file = this.voiceManifest[(line.speaker || '') + '|' + line.text];
          if (file) {
            if (this.currentAudio) { this.currentAudio.pause(); }
            const a = new Audio(file);
            a.volume = 0.9;
            a.play().catch(() => {});
            this.currentAudio = a;
          }
        }
      };
      show();
      this.input.clear();
      let walkAwayT = 0;
      let lastT = performance.now() / 1000;
      const tick = () => {
        // eat the paired interact flag every frame while dialogue is open:
        // one physical E press queues BOTH interact and advance — if the
        // interact half survives the conversation, it re-fires the same
        // interaction the frame dialogue closes and the player is trapped
        // in an infinite re-trigger loop (the Dulles departure-board bug)
        if (this.input.consumeInteract) this.input.consumeInteract();
        // walk-away: pushing the stick hard for a beat fast-forwards the
        // conversation to completion — dialogue progress still resolves so
        // story flags always set, but you are never trapped in a chat
        const nowT = performance.now() / 1000;
        const dtT = Math.min(0.1, nowT - lastT);
        lastT = nowT;
        const jp = Math.hypot(this.input.joyX || 0, this.input.joyY || 0);
        const kb = this.input.keys.has('KeyW') || this.input.keys.has('KeyA') || this.input.keys.has('KeyS') || this.input.keys.has('KeyD');
        if (jp > 0.62 || kb) walkAwayT += dtT; else walkAwayT = 0;
        if (walkAwayT > 0.38) {
          this.box.classList.add('hidden');
          this.active = false;
          if (this.currentAudio) { this.currentAudio.pause(); }
          resolve();
          return;
        }
        if (this.input.consumeEscape && this.input.consumeEscape()) {
          // ESC = skip the whole conversation — fast-forward to the last line
          i = lines.length - 1;
          show();
        }
        if (this.input.consumeAdvance()) {
          i++;
          if (i >= lines.length) {
            this.box.classList.add('hidden');
            this.active = false;
            if (this.currentAudio) { this.currentAudio.pause(); }
            resolve();
            return;
          }
          show();
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }
}

let __persistentObjective = '';
export function clearObjective() {
  __persistentObjective = '';
  const el = document.getElementById('objective-banner');
  if (el) {
    clearTimeout(el._t);
    el.classList.add('hidden');
  }
}
export function setObjective(text) {
  __persistentObjective = text;
  showObjective(text, 0);
}
export function showObjective(text, ms = 5000) {
  const el = document.getElementById('objective-banner');
  el.textContent = text;
  el.classList.remove('hidden');
  clearTimeout(el._t);
  if (ms) el._t = setTimeout(() => {
    // restore the persistent objective instead of going blank — players should
    // always be able to see what they're supposed to be doing
    if (__persistentObjective) {
      el.textContent = __persistentObjective;
      el.classList.remove('hidden');
    } else {
      el.classList.add('hidden');
    }
  }, ms);
}

export function phoneOverlay(caller, show) {
  const el = document.getElementById('phone-overlay');
  document.getElementById('phone-caller').textContent = caller;
  el.classList.toggle('hidden', !show);
}


// Text-message toast: slides in, auto-dismisses, tap to dismiss early.
export function phoneText(sender, text, ms = 5200) {
  let box = document.getElementById('phone-text-toast');
  if (!box) {
    box = document.createElement('div');
    box.id = 'phone-text-toast';
    box.style.cssText = 'position:fixed;top:158px;left:50%;transform:translate(-50%,calc(-100% - 180px));background:rgba(20,24,34,0.94);border:1px solid rgba(255,255,255,0.25);border-radius:14px;padding:8px 14px;width:min(88vw,330px);z-index:60;transition:transform 0.35s ease;color:#fff;font-family:inherit;box-shadow:0 4px 18px rgba(0,0,0,0.5);cursor:pointer;';
    document.body.appendChild(box);
    box.addEventListener('click', () => { box.style.transform = 'translate(-50%,calc(-100% - 180px))'; });
  }
  if (window.__ptTimer) clearTimeout(window.__ptTimer);
  box.innerHTML = '<div style="font-size:11px;color:#8fd0ff;font-weight:700;margin-bottom:2px;">💬 ' + sender + '</div><div style="font-size:13px;line-height:1.35;">' + text + '</div>';
  requestAnimationFrame(() => { box.style.transform = 'translate(-50%,0)'; });
  window.__ptTimer = setTimeout(() => { box.style.transform = 'translate(-50%,calc(-100% - 180px))'; }, ms);
  if (window.__sfxBuzz) window.__sfxBuzz();
}

// Choice prompt: rows of buttons, resolves index picked.
export function choice(options) {
  return new Promise((resolve) => {
    const box = document.getElementById('choice-box');
    box.innerHTML = '';
    box.classList.remove('hidden');
    options.forEach((label, i) => {
      const b = document.createElement('button');
      b.className = 'choice-btn';
      b.textContent = label;
      b.onclick = () => finish(i);
      box.appendChild(b);
    });
    let closed = false;
    function finish(result) {
      if (closed) return;
      window.__gameInput?.clear();
      closed = true;
      window.removeEventListener('keydown', keyHandler);
      box.classList.add('hidden');
      box.innerHTML = '';
      resolve(result);
    }
    const keyHandler = (ev) => {
      const n = parseInt(ev.key, 10);
      if (n >= 1 && n <= options.length) finish(n - 1);
      if (ev.key === 'Escape') {
        window.__gameInput?.consumeEscape?.();
        finish(-1);
      }
    };
    window.addEventListener('keydown', keyHandler);
    // walk-away cancel: pushing the stick hard dismisses the menu entirely —
    // resolves -1 so no option was picked; callers treat -1 as "walked off".
    // without this the menu lingered forever and soft-locked quest chains.
    let walkT = 0;
    let lastT = performance.now() / 1000;
    const cancelTick = () => {
      if (closed) return;
      if (box.classList.contains('hidden')) return finish(-1);
      const inp = window.__gameInput;
      if (!inp) { requestAnimationFrame(cancelTick); return; }
      // eat interact presses while the menu is open — same re-trigger
      // vulnerability as dialogue: a surviving flag re-fires the interaction
      // the instant the choice resolves
      if (inp.consumeInteract) inp.consumeInteract();
      const nowT = performance.now() / 1000;
      const dtT = Math.min(0.1, nowT - lastT);
      lastT = nowT;
      const jp = Math.hypot(inp.joyX || 0, inp.joyY || 0);
      const kb = inp.keys.has('KeyW') || inp.keys.has('KeyA') || inp.keys.has('KeyS') || inp.keys.has('KeyD')
        || inp.keys.has('ArrowUp') || inp.keys.has('ArrowDown') || inp.keys.has('ArrowLeft') || inp.keys.has('ArrowRight');
      if (jp > 0.62 || kb) walkT += dtT; else walkT = 0;
      if (walkT > 0.38) return finish(-1);
      requestAnimationFrame(cancelTick);
    };
    requestAnimationFrame(cancelTick);
  });
}

// NPCs turn to face the player when close — makes the world feel aware.
export function npcFacePlayer(npc, player, radius = 3.4, lerp = 5, dt = 0.016) {
  if (!npc?.group || !player?.group) return;
  const dx = player.group.position.x - npc.group.position.x;
  const dz = player.group.position.z - npc.group.position.z;
  const dist = Math.hypot(dx, dz);
  if (dist < radius) {
    const target = Math.atan2(dx, dz);
    let diff = target - npc.group.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    npc.group.rotation.y += diff * Math.min(1, lerp * dt);
  }
}
