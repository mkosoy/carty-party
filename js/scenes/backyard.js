import * as THREE from 'three';
import { makePitch, halfWidth, bar, radius } from './pitch.js';
import { sfxChime, sfxStep } from '../engine/sfx.js';

const kicks = 5;
const flight = .68;
const { clamp, lerp, smoothstep } = THREE.MathUtils;

export function backyardScene({ scene, camera, renderer, input }) {
  const pitch = makePitch(scene);
  const { ball } = pitch;
  const canvas = renderer.domElement;
  const panel = document.createElement('section');
  panel.id = 'penalties';
  panel.className = 'scene-dom-extra';
  panel.innerHTML = `
    <div class="scoreboard">
      <h2>Santa Shootout</h2>
      <div class="attempts"></div>
      <p class="score"></p>
    </div>
    <div class="result" aria-live="polite"></div>
    <div class="instructions">Score 3 to win · Tap the net to kick</div>
    <button hidden>Play again</button>`;
  document.body.appendChild(panel);
  document.body.classList.add('backyard');
  const score = panel.querySelector('.score');
  const result = panel.querySelector('.result');
  const hint = panel.querySelector('.instructions');
  if (!navigator.maxTouchPoints) hint.textContent = 'Score 3 to win · Click the net or use arrows + Space';
  const replay = panel.querySelector('button');
  const dots = Array.from({ length: kicks }, () =>
    panel.querySelector('.attempts').appendChild(document.createElement('i')));
  const events = new AbortController();
  const options = { signal: events.signal };
  const target = new THREE.Vector3();
  const start = new THREE.Vector3();
  const ray = new THREE.Raycaster();
  const line = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const aim = new THREE.Mesh(new THREE.RingGeometry(.112, .137, 40),
    new THREE.MeshBasicMaterial({ color: 0xffeb98, depthTest: false, transparent: true }));
  aim.renderOrder = 5;
  scene.add(aim);

  let attempts, goals, shot, pointer;
  let time = 0;
  let keeperX = 0;
  let best = Number(localStorage.getItem('cp-shootout-best')) || 0;
  let aspect;
  let spotZ;
  function positionCamera(push) {
    if (aspect !== camera.aspect) {
      aspect = camera.aspect;
      const tangent = Math.max(.34, .31 / aspect);
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(tangent));
      camera.updateProjectionMatrix();
      spotZ = 9 - .86 / (tangent * .63 + .045);
      const width = Math.max(21, 42 * tangent * aspect);
      pitch.frame(width, Math.max(width / 1.5, 32 * tangent));
    }
    camera.position.set(target.x * push * .25, 1.04 + push * .25, 9 - push * 3.5);
    camera.lookAt(target.x * push * .56, .65 + push * .35, 0);
    camera.updateMatrixWorld();
  }

  function ready() {
    shot = null;
    pointer = null;
    aim.visible = false;
    result.textContent = '';
    hint.hidden = false;
    score.textContent = goals + ' / ' + kicks + ' goals  ·  Best ' + best;
    target.set(-1.4, 1.22, 0);
    pitch.flexNet(target, 0);
    positionCamera(0);
    ball.position.set(0, radius, spotZ);
    ball.rotation.set(-.28, .65, .3);
  }
  function reset() {
    goals = attempts = 0;
    replay.hidden = true;
    dots.forEach(dot => dot.className = '');
    ready();
  }
  replay.addEventListener('click', reset, options);
  reset();

  function kick() {
    if (shot) return;
    aim.visible = false;
    hint.hidden = true;
    start.copy(ball.position);
    const reach = .36 + attempts * .085;
    const side = Math.sign(target.x - keeperX);
    shot = {
      age: 0, from: keeperX,
      to: clamp(keeperX + side * Math.min(reach, Math.abs(target.x - keeperX) * .65), -1.3, 1.3),
      lean: side * .26,
      lift: clamp(target.y - 1.42, 0, .32),
    };
    if (localStorage.getItem('cp-muted') !== '1') sfxStep(true);
  }

  function aimAt(event) {
    const x = event.clientX / canvas.clientWidth * 2 - 1;
    const y = 1 - event.clientY / canvas.clientHeight * 2;
    ray.setFromCamera({ x, y }, camera);
    ray.ray.intersectPlane(line, target);
    target.y = Math.max(radius, target.y);
    aim.visible = true;
    aim.position.copy(target);
  }
  canvas.addEventListener('pointerdown', event => {
    if (shot || pointer !== null || event.button !== 0) return;
    pointer = event.pointerId;
    canvas.setPointerCapture(pointer);
    aimAt(event);
  }, options);
  canvas.addEventListener('pointermove', event => {
    if (pointer === event.pointerId) aimAt(event);
  }, options);
  canvas.addEventListener('pointerup', event => {
    if (pointer !== event.pointerId) return;
    pointer = null;
    aimAt(event);
    if (event.clientY > canvas.clientHeight * .72) {
      aim.visible = false;
      return;
    }
    kick();
  }, options);
  function cancelAim() {
    pointer = null;
    aim.visible = false;
  }
  window.addEventListener('blur', cancelAim, options);
  canvas.addEventListener('lostpointercapture', event => {
    if (pointer === event.pointerId) cancelAim();
  }, options);
  window.addEventListener('keydown', event => {
    if (shot || pointer !== null || event.repeat) return;
    if (event.target.matches?.('#sound-toggle, #menu-button')) return;
    if (event.code === 'Space' || event.code === 'Enter') {
      event.preventDefault();
      if (aim.visible) kick();
      else aim.visible = true;
    }
    if (event.code.startsWith('Arrow')) aim.visible = true;
  }, options);

  function resolveKick() {
    const outside = Math.abs(target.x) > halfWidth - radius || target.y > bar - radius;
    const high = target.y - shot.lift;
    const dx = Math.abs(target.x - shot.to - shot.lean * high / 1.8);
    const saved = high < 1.98 && dx < (high > .91 && high < 1.59 ? 1.05 : .58);
    shot.goal = !outside && !saved;
    if (shot.goal) {
      goals++;
      if (localStorage.getItem('cp-muted') !== '1') sfxChime();
    }
    result.textContent = outside ? 'Wide!' : saved ? 'Saved!' : 'Goal!';
    dots[attempts++].className = shot.goal ? 'goal' : 'miss';
    score.textContent = goals + ' / ' + kicks + ' goals';
  }

  function finish() {
    best = Math.max(best, goals);
    localStorage.setItem('cp-shootout-best', String(best));
    if (goals >= 3) localStorage.setItem('cp-done-backyard', '1');
    result.textContent = goals === kicks ? 'Perfect five!' : goals >= 3 ? 'You beat Santa!' : 'Santa wins!';
    score.textContent = goals + ' / ' + kicks + ' goals  ·  Best ' + best;
    replay.hidden = false;
  }

  return {
    update(dt) {
      time += dt;
      if (!shot) {
        positionCamera(0);
        keeperX = Math.sin(time * (1.62 + .13 * attempts)) * 1.07;
        ball.position.z = spotZ;
        if (aim.visible && pointer === null) {
          const axis = (a, b) => Number(input.keys.has(a)) - Number(input.keys.has(b));
          target.x = clamp(target.x + dt * 2.8 * axis('ArrowRight', 'ArrowLeft'), -halfWidth, halfWidth);
          target.y = clamp(target.y + dt * 2 * axis('ArrowUp', 'ArrowDown'), radius, bar);
          aim.position.copy(target);
        }
        pitch.animate(dt, time, keeperX, .09 * Math.cos(time * 2), 0);
        return;
      }

      shot.age += dt;
      const t = Math.min(1, shot.age / flight);
      const after = Math.max(0, shot.age - flight);
      const dive = smoothstep(t, .22, 1);
      const recover = 1 - smoothstep(after, .22, 1);
      positionCamera(smoothstep(t, 0, 1) * recover);
      keeperX = lerp(shot.from, shot.to, dive);
      const next = Math.sin(time * (1.62 + .13 * attempts)) * 1.07;
      keeperX = lerp(next, keeperX, recover);
      if (t < 1) {
        ball.position.lerpVectors(start, target, t);
        ball.position.y += .95 * 4 * t * (1 - t);
      } else {
        if (shot.goal === undefined) resolveKick();
        const bounce = Math.abs(Math.sin(after * 6)) * Math.exp(-after * 2);
        ball.position.set(target.x * (1 - .16 * Math.min(after, 1)),
          Math.max(radius, target.y - 5 * Math.min(after, 1) ** 2) + .26 * bounce,
          shot.goal ? -Math.min(after * 9, 1) + .35 * smoothstep(after, .18, .62) : .35 + Math.min(after, 1) * 3);
        if (shot.goal) pitch.flexNet(target, .55 * bounce);
      }
      ball.rotation.x -= dt * 12 * recover;
      ball.rotation.y += dt * target.x * 2 * recover;
      pitch.animate(dt, time, keeperX, shot.lean * dive * recover, shot.lift * dive * recover);
      if (after > 1.05 && replay.hidden) {
        if (attempts === kicks) finish();
        else ready();
      }
    },
    dispose() {
      events.abort();
      document.body.classList.remove('backyard');
      panel.remove();
      input.camDX = input.camDY = 0;
      input.interactQueued = input.advanceQueued = input.jumpQueued = false;
    },
  };
}
