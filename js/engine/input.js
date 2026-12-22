// Unified keyboard + touch input: movement axes and an interact action.
export class Input {
  constructor() {
    this.keys = new Set();
    this.joyX = 0;
    this.joyY = 0;
    this.interactQueued = false;
    this.advanceQueued = false;
    this.jumpQueued = false;

    window.addEventListener('keydown', (e) => {
      if (e.repeat || document.body.classList.contains('map-open')) return;
      this.keys.add(e.code);
      if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') {
        this.interactQueued = true;
        this.advanceQueued = true;
      }
      if (e.code === 'Space') this.jumpQueued = true;
      if (e.code === 'Escape') this.escapeQueued = true;
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));

    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    this.actionKey = isTouch ? 'Tap' : 'E';
    if (isTouch) document.body.classList.add('touch');

    // camera orbit input: mouse drag anywhere, or right-half touch drag on mobile.
    // deltas accumulate here and the follow cam consumes them.
    this.camDX = 0;
    this.camDY = 0;
    window.__gameInput = this;
    const overlay = target => target.closest('#map-overlay, #title-screen, #choice-box, .scene-dom-extra, #world-map, #travel, #phone-text-toast');
    let dragging = false, lx = 0, ly = 0;
    window.addEventListener('mousedown', (e) => {
      if (overlay(e.target) || e.target.closest('button') || e.target.closest('#joystick-zone') || e.target.closest('.hud')) return;
      dragging = true; lx = e.clientX; ly = e.clientY;
    });
    window.addEventListener('mousemove', (e) => {
      if (!dragging) return;
      this.camDX += (e.clientX - lx) * 0.0052;
      this.camDY += (e.clientY - ly) * 0.0042;
      lx = e.clientX; ly = e.clientY;
    });
    window.addEventListener('mouseup', () => { dragging = false; });
    let camTouchId = null, ctx0 = 0, cty0 = 0;
    document.addEventListener('touchstart', (e) => {
      for (const t of e.changedTouches) {
        if (t.clientX < window.innerWidth * 0.45) continue;
        if (overlay(t.target) || t.target.closest('button, #hud, #touch-controls')) continue;
        if (camTouchId !== null) continue;
        camTouchId = t.identifier; ctx0 = t.clientX; cty0 = t.clientY;
      }
    }, { passive: true });
    document.addEventListener('touchmove', (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier !== camTouchId) continue;
        this.camDX += (t.clientX - ctx0) * 0.007;
        this.camDY += (t.clientY - cty0) * 0.005;
        ctx0 = t.clientX; cty0 = t.clientY;
      }
    }, { passive: true });
    const releaseCamera = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === camTouchId) camTouchId = null;
      }
    };
    document.addEventListener('touchend', releaseCamera, { passive: true });
    document.addEventListener('touchcancel', releaseCamera, { passive: true });

    // tap-anywhere-to-advance: a quick tap outside controls while dialogue is
    // open advances it — phone users instinctively tap the screen, not the box
    const tapCands = new Map();
    document.addEventListener('touchcancel', (e) => {
      for (const t of e.changedTouches) tapCands.delete(t.identifier);
    }, { passive: true });
    document.addEventListener('touchstart', (e) => {
      for (const t of e.changedTouches) {
        if (overlay(t.target) || t.target.closest('button') || t.target.closest('.hud') || t.target.closest('#joystick-zone') || t.target.closest('#dialogue-box')) continue;
        tapCands.set(t.identifier, { x: t.clientX, y: t.clientY, t: performance.now() });
      }
    }, { passive: true });
    document.addEventListener('touchend', (e) => {
      for (const t of e.changedTouches) {
        const c = tapCands.get(t.identifier);
        if (!c) continue;
        tapCands.delete(t.identifier);
        if (!(performance.now() - c.t < 350 && Math.hypot(t.clientX - c.x, t.clientY - c.y) < 14)) continue;
        const box = document.getElementById('dialogue-box');
        const dialogueOpen = box && !box.classList.contains('hidden');
        if (dialogueOpen) { this.advanceQueued = true; continue; }
        // when the gold interaction prompt is up, a quick tap IS the interact —
        // phone users tap the thing that says "E — Watch TV", not a separate button
        const prompt = document.getElementById('interact-prompt');
        if (prompt && !prompt.classList.contains('hidden')) this.interactQueued = true;
      }
    }, { passive: true });

    // desktop mouse parity: a quick click outside controls advances dialogue or
    // fires the visible interaction — players click the thing that says "E — …"
    let mouseCand = null;
    document.addEventListener('mousedown', (e) => {
      if (overlay(e.target) || e.target.closest('button') || e.target.closest('.hud') || e.target.closest('#joystick-zone') || e.target.closest('#dialogue-box')) return;
      mouseCand = { x: e.clientX, y: e.clientY, t: performance.now() };
    });
    document.addEventListener('mouseup', (e) => {
      if (!mouseCand) return;
      const c = mouseCand; mouseCand = null;
      if (!(performance.now() - c.t < 350 && Math.hypot(e.clientX - c.x, e.clientY - c.y) < 14)) return;
      const box = document.getElementById('dialogue-box');
      if (box && !box.classList.contains('hidden')) { this.advanceQueued = true; return; }
      const prompt = document.getElementById('interact-prompt');
      if (prompt && !prompt.classList.contains('hidden')) this.interactQueued = true;
    });

    // Floating joystick: appears where the thumb lands in the left zone.
    const zone = document.getElementById('joystick-zone');
    const base = document.getElementById('joystick-base');
    const stick = document.getElementById('joystick-stick');
    let joyId = null, cx = 0, cy = 0;
    const radius = 52;

    zone.addEventListener('touchstart', (e) => {
      if (joyId !== null) return;
      const t = e.changedTouches[0];
      joyId = t.identifier;
      cx = t.clientX; cy = t.clientY;
      base.style.display = 'block';
      const gh = document.getElementById('joystick-ghost'); if (gh) gh.classList.add('dim');
      // Clamp the artwork only. Movement is relative to the original
      // touchdown, even when the thumb lands against the screen edge.
      const margin = radius + 24;
      const visualX = Math.max(margin, Math.min(cx, innerWidth - margin));
      const visualY = Math.min(cy, innerHeight - margin - (visualX < 150 ? 60 : 0));
      base.style.left = (visualX - 55) + 'px';
      base.style.top = (Math.max(margin,visualY) - 55) + 'px';
      base.style.bottom = 'auto';
      e.preventDefault();
    }, { passive: false });

    zone.addEventListener('touchmove', (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier !== joyId) continue;
        let dx = t.clientX - cx, dy = t.clientY - cy;
        const len = Math.hypot(dx, dy);
        if (len > radius) { dx = dx / len * radius; dy = dy / len * radius; }
        stick.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
        this.joyX = dx / radius;
        this.joyY = dy / radius;
      }
      e.preventDefault();
    }, { passive: false });

    const resetJoystick = () => {
      joyId = null;
      this.joyX = this.joyY = 0;
      stick.style.transform = 'translate(-50%,-50%)';
      base.style.display = 'none';
      document.getElementById('joystick-ghost')?.classList.remove('dim');
    };
    const joyEnd = (e) => {
      for (const t of e.changedTouches) if (t.identifier === joyId) resetJoystick();
    };
    zone.addEventListener('touchend', joyEnd);
    zone.addEventListener('touchcancel', joyEnd);

    // Switching apps can swallow the final keyup, mouseup or touchend.
    const resetControls = () => {
      this.keys.clear();
      this.clear();
      this.escapeQueued = false;
      this._frozenYaw = undefined;
      this.camDX = this.camDY = 0;
      dragging = false;
      mouseCand = camTouchId = null;
      tapCands.clear();
      resetJoystick();
    };
    this.reset = resetControls;
    window.addEventListener('blur', resetControls);
    window.addEventListener('orientationchange', resetControls);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) resetControls();
    });

    const jumpBtn = document.getElementById('jump-button');
    if (jumpBtn) {
      jumpBtn.addEventListener('touchstart', (e) => {
        this.jumpQueued = true;
        e.preventDefault();
      }, { passive: false });
      jumpBtn.addEventListener('click', () => { this.jumpQueued = true; });
    }

    const interact = () => {
      this.interactQueued = true;
      this.advanceQueued = true;
    };
    for (const id of ['action-button','interact-prompt']) {
      const button = document.getElementById(id);
      button.addEventListener('touchstart', (event) => {
        interact();
        event.preventDefault();
      }, { passive: false });
      button.addEventListener('click', interact);
    }

    // Taps anywhere advance dialogue too.
    document.getElementById('dialogue-box').addEventListener('click', () => {
      this.advanceQueued = true;
    });
  }

  // A deliberate camera drag steers a held stick. Automatic recentering
  // stays independent so it cannot bend an otherwise straight walk.
  steerThumbstick(yaw) {
    if (this.joyX || this.joyY) this._frozenYaw = yaw;
  }

  // Movement axes in screen space: x right, z toward camera-down.
  axes() {
    let x = this.joyX, z = this.joyY;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) z -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) z += 1;
    const len = Math.hypot(x, z);
    if (len > 1) { x /= len; z /= len; }
    // camera-relative: input is in screen space, rotate by the orbit yaw so
    // "up" always walks away from the camera no matter how you've dragged it
    // yaw FROZEN while input is held: if the camera auto-rotates under a
    // constant stick direction, your path must not curve. reference refreshes
    // when input releases or the stick direction itself changes hard.
    const liveYaw = window.__camYaw || 0;
    if (len < 0.05) {
      this._frozenYaw = undefined;
      this._lastIx = undefined; this._lastIz = undefined;
    } else if (this._frozenYaw === undefined) {
      this._frozenYaw = liveYaw;
      this._lastIx = x; this._lastIz = z;
    } else {
      const dMag = Math.hypot(x - (this._lastIx || 0), z - (this._lastIz || 0));
      if (dMag > 1.1) { this._frozenYaw = liveYaw; }
      this._lastIx = x; this._lastIz = z;
    }
    const yaw = this._frozenYaw !== undefined ? this._frozenYaw : liveYaw;
    if (yaw !== 0) {
      // forward (away from camera) is (sin(yaw), -cos(yaw)); right is (cos(yaw), sin(yaw))
      const sy = Math.sin(yaw), cy = Math.cos(yaw);
      const wx = x * cy + (-z) * sy;
      const wz = x * sy + (-z) * -cy;
      return { x: wx, z: wz };
    }
    return { x, z };
  }

  consumeJump() {
    const v = this.jumpQueued;
    this.jumpQueued = false;
    return v;
  }
  consumeEscape() {
    const q = this.escapeQueued;
    this.escapeQueued = false;
    return q;
  }
  consumeInteract() {
    const v = this.interactQueued;
    this.interactQueued = false;
    return v;
  }
  consumeAdvance() {
    const v = this.advanceQueued;
    this.advanceQueued = false;
    return v;
  }
  clear() {
    this.interactQueued = false;
    this.advanceQueued = false;
    this.jumpQueued = false;
  }
}
