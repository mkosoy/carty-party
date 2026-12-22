import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { VignetteShader } from 'three/addons/shaders/VignetteShader.js';
import { Input } from './engine/input.js';
import { clearObjective, Dialogue } from './engine/core.js';
import { contactPass, finishMaterials } from './engine/finish.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import { localLighting, renderScale, gpuTier } from './engine/performance.js';
import { saveInventory } from './engine/collectibles.js';
import { Music } from './engine/music.js';
import { initTitle } from './title.js';
import { initMapScreen } from './mapscreen.js';
import './engine/sfx.js';

const container = document.getElementById('game-container');
const bonusLevels = new Set(['backyard','gig','reunion']);

window.__qualityOverride = new URLSearchParams(location.search).get('quality');
window.__lowPower = (navigator.maxTouchPoints > 0 && Math.min(window.innerWidth, window.innerHeight) < 820) || (navigator.hardwareConcurrency || 8) <= 4;
if (window.__qualityOverride === 'low') window.__lowPower = true;
if (window.__qualityOverride === 'high') window.__lowPower = false;
const renderer = new THREE.WebGLRenderer({ antialias: !window.__lowPower || devicePixelRatio <= 1 });
window.__gpuTier = gpuTier(renderer);
// manual override for testing: ?quality=high|low (parsed at boot)
if (window.__qualityOverride === 'high') window.__gpuTier = 'high';
if (window.__qualityOverride === 'low') window.__gpuTier = 'low';
window.__highEnd = window.__gpuTier === 'high' && !window.__lowPower;
const resolution = renderScale(renderer);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

renderer.shadowMap.enabled = !window.__lowPower;
renderer.shadowMap.type = window.__lowPower ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

// cinematic post pipeline: bloom for emissive/neon, vignette for focus
const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 400);
const composer = window.__lowPower ? null : new EffectComposer(renderer);
const contacts = renderer.capabilities.isWebGL2 && !window.__lowPower ? contactPass(camera) : null;
if (contacts) {
  for (const target of [composer.readBuffer, composer.writeBuffer]) {
    target.depthTexture = new THREE.DepthTexture(target.width, target.height);
  }
}
const antialias = composer && new ShaderPass(FXAAShader);
function updateResolution() {
  if (!composer) return;
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  antialias.uniforms.resolution.value.set(1 / size.x, 1 / size.y);
}
updateResolution();
const bloomPass = composer && new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.32, 0.55, 0.88);
const vignettePass = composer && new ShaderPass(VignetteShader);
if (vignettePass) vignettePass.uniforms.offset.value = 0.92;
if (vignettePass) vignettePass.uniforms.darkness.value = 0.85;
const outputPass = composer && new OutputPass();
function rebuildComposer() {
  if (!composer) return;
  composer.passes = [];
  if (game.scene && !bonusLevels.has(window.__currentScene)) {
    composer.addPass(new RenderPass(game.scene, camera));
    if (contacts) composer.addPass(contacts);
    composer.addPass(bloomPass);
    composer.addPass(vignettePass);
    composer.addPass(outputPass);
    composer.addPass(antialias);
  }
}


window.__gameCamera = camera;

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  resolution.resize();
  if (composer) {
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(innerWidth, innerHeight);
  }
  updateResolution();
});

const input = new Input();
window.__gameInput = input;
const music = new Music(localStorage.getItem('cp-muted') === '1');
window.__music = music;

// persistent sound toggle — mobile players have no M key
(function() {
  const sb = document.createElement('button');
  sb.id = 'sound-toggle';
  const blocked = () => music.ctx && music.ctx.state !== 'running';
  const paint = () => {
    const enable = music.muted || blocked();
    sb.textContent = enable ? '♫ ×' : '♫';
    sb.dataset.sound = music.muted ? 'Unmute' : blocked() ? 'Tap for sound' : 'Sound on';
    sb.title = enable ? 'Turn sound on' : 'Mute sound';
    sb.setAttribute('aria-label', sb.title);
  };
  music.onStateChange = paint;
  paint();
  sb.addEventListener('click', () => {
    // A blocked context needs a gesture to resume. The first tap should
    // enable sound even when the saved preference already says it is on.
    music.setMuted(!music.muted && !blocked());
    localStorage.setItem('cp-muted', music.muted ? '1' : '0');
    if (!music.muted) {
      music.ensure();
      music.bell(660, music.ctx.currentTime, .8, .32);
    }
  });
  document.body.appendChild(sb);
})();
window.__renderer = renderer;
const dialogue = new Dialogue(input);
fetch('assets/voice/manifest.json').then((r) => r.ok ? r.json() : null).then((m) => {
  if (m) dialogue.voiceManifest = m;
}).catch(() => {});
{
  const f = (n) => 'assets/faces2/' + n + '.png';
  const portrait = (name) => 'assets/portraits/' + name + '.png';
  dialogue.faceMap = {
    'Christian': portrait('christian'), 'Stacy': portrait('stacy'), 'Olivia': portrait('olivia'),
    'Olivia #2': f('olivia2'), 'Olivia??': f('olivia2'), 'Olivia?': f('olivia2'), 'Jim': f('jim'),
    'Mark': portrait('mark'), 'Kylie': portrait('kylie'), 'Kylie ❤️': portrait('kylie'), 'Tre': f('tre'),
    'The Pilot': f('pilot'), 'Dr. Fritz': f('fritz'),
    'Jocelin': portrait('jocelin'), 'Mikey': portrait('mikey'),
    'Carmen': portrait('carmen'), 'Hector': portrait('hector'),
  };
}

// Face crops prepared once and handed to every scene. Crop fractions are
// tuned per photo so the face fills the character head.
async function loadFaces() {
  const f = (n) => 'assets/faces2/' + n + '.png';
  return {
    christian: f('christian'), stacy: f('stacy'), kylie: f('kylie'),
    olivia: f('olivia'), jim: f('jim'), mark: f('mark'),
    tre: f('tre'), olivia2: f('olivia2'), pilot: f('pilot'),
    carmen: f('carmen'), hector: f('hector'), jocelin: f('jocelin'), mikey: f('mikey'),
    ginny: f('ginny'),
  };
}

window.__game = null;
const game = {
  renderer, camera, input, dialogue,
  faces: null,
  scene: null,
  sceneApi: null,
  transition: 0,
  async switchScene(factory) {
    const transition = ++this.transition;
    // stop all ambient positional loops from the previous scene — they must not bleed
    if (window.__activeLoops) {
      for (const l of window.__activeLoops) { try { l.stop(); } catch {} }
      window.__activeLoops = [];
    }
    // kill any live DJ booth loop — it must never bleed into other scenes
    if (window.__djLoop) {
      try { if (window.__djLoop.timer) clearInterval(window.__djLoop.timer); window.__djLoop.AC.close().catch(() => {}); } catch {}
      window.__djLoop = null;
    }
    // fade out before tearing down, fade back in after the first frames render
    let veil = document.getElementById('scene-veil');
    if (!veil) {
      veil = document.createElement('div');
      veil.id = 'scene-veil';
      veil.style.cssText = 'position:fixed;inset:0;z-index:70;background:#04060e;opacity:0;pointer-events:none;transition:opacity .18s ease';
      document.body.appendChild(veil);
    }
    veil.style.opacity = '1';
    if (this.scene) await new Promise(resolve => setTimeout(resolve, 175));
    if (this.transition !== transition) return;
    input.reset();
    document.getElementById('interact-prompt').classList.add('hidden');
    window.__sceneHooks = null;
    if (!bonusLevels.has(factory.name.replace('Scene',''))) {
      try { localStorage.setItem('cp-checkpoint', factory.name.replace('Scene','')); } catch {}
    }
    saveInventory();
    window.__sparkles = [];
    try { window.__radioStop?.(); } catch {}
    document.querySelectorAll('.scene-dom-extra').forEach((el) => el.remove());
    try { clearObjective(); } catch {}
    window.__camYaw = 0;
    const mb = document.getElementById('menu-button');
    if (mb) mb.classList.remove('hidden');
    window.__game = this;
    const sceneName = factory.name.replace('Scene','');
    if (music.scene !== sceneName) music.play(sceneName);
    if (this.sceneApi?.dispose) this.sceneApi.dispose();
    // deep-dispose the old scene: geometries, materials, textures all hold GPU
    // memory that is NEVER freed by dropping references — without this every
    // scene switch leaked hundreds of geometries and the game degraded into
    // stuttering the longer you played. dispose() is safe even for shared
    // resources: three.js transparently re-uploads them on next use.
    if (this.scene) {
      const resources = new Set();
      this.scene.traverse((o) => {
        o.shadow?.dispose();
        if (o.isInstancedMesh) o.dispose();
        if (o.geometry) resources.add(o.geometry);
        if (o.material) {
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          for (const m of mats) {
            for (const k in m) { const v = m[k]; if (v && v.isTexture) resources.add(v); }
            resources.add(m);
          }
        }
      });
      for (const resource of resources) resource.dispose();
      if (this.scene.background && this.scene.background.isTexture) this.scene.background.dispose();
      if (this.scene.environment && this.scene.environment.isTexture) this.scene.environment.dispose();
    }
    this.scene = new THREE.Scene();
    // cinematic baseline lighting: soft sky fill + warm key with shadows.
    // scenes add their own mood lighting on top of this floor.
    const hemi = new THREE.HemisphereLight(0xbcc8e0, 0x40382c, 0.32);
    this.scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff0d8, 0.65);
    key.position.set(6, 10, 4);
    key.castShadow = true;
    const shadowRes = window.__lowPower ? 1024 : (window.__highEnd ? 4096 : 2048);
    key.shadow.mapSize.set(shadowRes, shadowRes);
    // tight shadow box that follows the camera — a fixed venue-wide box renders
    // every caster in the venue into the shadow map every frame (10x draw calls).
    // ±9m around the view keeps shadows where the player actually is.
    key.shadow.camera.left = -9; key.shadow.camera.right = 9;
    key.shadow.camera.top = 9; key.shadow.camera.bottom = -9;
    key.shadow.bias = -0.0004;
    this.scene.add(key);
    this.scene.add(key.target);
    window.__keyLight = key;
    window.__sceneName = factory.name;
    window.__currentScene = factory.name.replace('Scene','');
    // Some chapters await dialogue before returning their update function.
    // Render the new set during that intro and retire the previous simulation.
    this.sceneApi = null;
    this.updateLighting = null;
    document.getElementById('phone-text-toast')?.remove();
    clearTimeout(window.__ptTimer);
    rebuildComposer();
    const pending = factory(this);
    finishMaterials(this.scene);
    this.updateLighting = localLighting(this.scene);
    // Intro dialogue can hold the factory promise open. Reveal the first
    // rendered frame independently so the player can read and advance it.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (this.transition === transition) veil.style.opacity = '0';
    }));
    const api = await pending;
    if (this.transition !== transition) return;
    this.sceneApi = api;
    // chapter title card: scene name fades in/out on entry
    const titles = { airport: 'chapter 1 — dulles', drive: 'chapter 2 — the yo yogi run', house: "chapter 3 — olivia's", swap: 'chapter 4 — the baltimore swap', dc: 'chapter 5 — dc at night', dentist: "dr. fritz's office", miami: 'e11even miami', runclub: "kylie's run club", echostage: 'echostage — bar shift', shopping: "kylie's shopping run", museum: 'air & space museum', hopkins: 'hopkins field lab', yogi: 'yo yogi — closes at 9' };
    const sName = factory.name ? factory.name.replace('Scene', '') : '';
    const titleText = titles[sName];
    if (titleText && !window.__menuSkipCard) {
      let card = document.getElementById('chapter-card');
      if (!card) {
        card = document.createElement('div');
        card.id = 'chapter-card';
        card.style.cssText = 'position:fixed;top:18%;left:0;right:0;text-align:center;z-index:28;pointer-events:none;font-family:Georgia;color:#e8b64c;font-size:clamp(20px,4vw,32px);font-style:italic;text-shadow:0 2px 14px rgba(0,0,0,.9);opacity:0;transition:opacity .9s';
        document.body.appendChild(card);
      }
      card.textContent = titleText;
      card.style.opacity = '0';
      setTimeout(() => { card.style.opacity = '1'; }, 350);
      clearTimeout(window.__cardT);
      window.__cardT = setTimeout(() => { card.style.opacity = '0'; }, 3400);
    }
    // controls hint overlay: visible at scene start, fades away
    let hint = document.getElementById('controls-hint');
    if (!hint) {
      hint = document.createElement('div');
      hint.id = 'controls-hint';
      hint.style.cssText = 'position:fixed;bottom:' + (('ontouchstart' in window) ? '58px' : '12px') + ';left:50%;transform:translateX(-50%);z-index:30;background:rgba(10,12,22,.55);color:#e8dfc8;padding:6px 14px;border-radius:20px;font-family:Georgia;font-size:12.5px;pointer-events:none;transition:opacity 1.2s;max-width:86vw;text-align:center';
      document.body.appendChild(hint);
    }
    const touch = 'ontouchstart' in window;
    let hintText = window.__sceneHint || (touch ? 'left thumb — move · push far — run · tap ✦ — interact' : 'WASD move · shift sprint · space jump · E interact · drag camera');
    if (touch && window.__sceneHint) {
      hintText = hintText
        .replace(/WASD — [^·]+/, 'left thumb — move')
        .replace(/drag — camera/, 'right thumb — camera')
        .replace(/E — interact/, 'tap ✦ — interact')
        .replace(/E — radio/, 'tap ✦ — radio')
        .replace(/H — honk/, 'tap ✦ — honk')
        .replace(/F — throw snowball/, '❄ button — snowball')
        .replace(/1-4 — pour drinks/, 'tap the drink buttons')
        .replace(/1\/2\/3\/4 — dance moves/, 'tap the move buttons')
        .replace(/[\u2190\u2192] steer/, 'left thumb — steer');
    }
    hint.textContent = hintText;
    window.__sceneHint = null;
    hint.style.opacity = '1';
    // veterans don't need the reminder long — count scenes visited and shrink
    // the hint's screen time once the controls are clearly learned
    let seen = 0;
    try { seen = parseInt(localStorage.getItem('cp-scenes-seen') || '0', 10) + 1; localStorage.setItem('cp-scenes-seen', String(seen)); } catch {}
    const hintMs = seen <= 3 ? 14000 : seen <= 6 ? 7000 : 3500;
    clearTimeout(window.__hintT);
    window.__hintT = setTimeout(() => { hint.style.opacity = '0'; }, hintMs);
  },
};

// M toggles music mute
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyM' && !e.repeat) document.getElementById('sound-toggle').click();
});

const clock = new THREE.Clock();
let loopStarted = false;
function loop() {
  if (loopStarted) return;
  loopStarted = true;
  const frame = () => {
    requestAnimationFrame(frame);
    tick();
  };
  requestAnimationFrame(frame);
}
const shadowDirection = new THREE.Vector3();
let fovTarget = 58;
function tick() {
  const delta = clock.getDelta();
  if (document.hidden || document.body.classList.contains('map-open')) return;
  if (game.sceneApi) resolution.sample(delta, game.sceneApi.portraitDetail);
  // Both performance levels have no walking physics. Keep their camera cuts
  // on real time, with small simulation steps for the incoming spells.
  const performanceScene = window.__currentScene === 'gig' || window.__currentScene === 'reunion';
  const dt = Math.min(delta, performanceScene ? .5 : .05);
  // sprint FOV kick: widens while shift-sprinting, eases back — speed you can feel
  const sprinting = input.keys.has('ShiftLeft') || input.keys.has('ShiftRight') || window.__mobileSprint;
  const inDialogue = dialogue.active;
  // portrait phones need a wider base FOV: at 58° vertical, the horizontal
  // FOV on a tall phone is only ~29°, so the character fills half the screen
  // at normal follow distance. 72° keeps the world visible on mobile.
  const portrait = camera.aspect < 0.75;
  const base = portrait ? 72 : 58;
  const fovGoal = inDialogue ? base - 8 : (sprinting ? base + 8 : base);
  // controls hint never competes with dialogue for the bottom third
  const hintEl = document.getElementById('controls-hint');
  if (hintEl) hintEl.style.visibility = inDialogue ? 'hidden' : '';
  fovTarget += (fovGoal - fovTarget) * Math.min(1, dt * 5);
  if (!bonusLevels.has(window.__currentScene) && Math.abs(camera.fov - fovTarget) > 0.05) {
    camera.fov += (fovTarget - camera.fov) * Math.min(1, dt * 6);
    camera.updateProjectionMatrix();
  }
  // animate interaction sparkles: bob + pulse
  if (window.__sparkles) {
    const tt = performance.now() / 1000;
    for (const sp of window.__sparkles) {
      // hidden or consumed interactions don't glint — a sparkle you can't use is a lie
      if (sp.item) sp.spr.visible = !sp.item.hidden && !(sp.item.once && sp.item.done);
      sp.spr.position.y = sp.base + Math.sin(tt * 2.2 + sp.phase) * 0.12;
      const s = 0.4 + Math.sin(tt * 3.1 + sp.phase) * 0.1;
      sp.spr.scale.set(s, s, 1);
      // additive glow blows out into a huge orb when you walk up close — fade instead
      const dCam = camera.position.distanceTo(sp.spr.position);
      sp.spr.material.opacity = 0.85 * Math.max(0.12, Math.min(1, (dCam - 2.2) / 2.4));
    }
  }
  if (game.sceneApi?.update) game.sceneApi.update(dt);
  const kl = window.__keyLight;
  if (kl && game.scene && kl.parent === game.scene) {
    const fwd = shadowDirection;
    camera.getWorldDirection(fwd);
    const cx = camera.position.x + fwd.x * 7;
    const cz = camera.position.z + fwd.z * 7;
    kl.position.set(cx + 6, 10, cz + 4);
    kl.target.position.set(cx, 0, cz);
  }
  if (game.scene) {
    game.updateLighting?.(camera);
    if (composer?.passes.length) composer.render();
    else renderer.render(game.scene, camera);
  }
}

const titleFx = initTitle();
// title cast chips select your playable character (same picker as the map screen)
(function wireCastPicker() {
  const chips = [...document.querySelectorAll('.cast-chip')];
  const paint = (sel) => chips.forEach((c) => {
    const active = c.dataset.cid === sel;
    c.setAttribute('aria-pressed', String(active));
  });
  chips.forEach((chip) => {
    const img = chip.querySelector('img');
    const m = img && img.getAttribute('src').match(/portraits\/([a-z0-9]+)\.png/);
    if (!m) return;
    chip.dataset.cid = m[1];
    chip.style.cursor = 'pointer';
    chip.title = 'play as ' + m[1];
    chip.addEventListener('click', () => {
      localStorage.setItem('cp-character', chip.dataset.cid);
      paint(chip.dataset.cid);
    });
  });
  paint(localStorage.getItem('cp-character') || 'christian');
})();
const chapters = {
  airport:'Dulles', drive:'The Drive', house:'Olivia’s House', swap:'The Swap', dc:'DC Finale',
  dentist:'Dr. Fritz’s Office', miami:'E11EVEN Miami', runclub:'Run Club', echostage:'Echostage',
  shopping:'Shopping Run', museum:'Air & Space', hopkins:'Hopkins', yogi:'Yo Yogi',
  stacyhouse:'Stacy’s House', bendavid:'Bensimon Casa', backyard:'Santa Shootout',
  gig:'Satin Rabbit Holiday Gig', reunion:'Reunion',
};
let loading = false;
async function startGame(sceneName) {
  if (loading) return;
  if (!Object.hasOwn(chapters, sceneName)) sceneName = 'airport';
  loading = true;
  // Start Web Audio inside the title button's gesture, before async imports.
  if (navigator.userActivation?.isActive && !music.muted) music.ensure();
  const status = document.getElementById('travel');
  status.textContent = 'Loading ' + chapters[sceneName] + '…';
  status.hidden = false;
  document.getElementById('browse').close();
  let factory;
  try {
    const chapter = await import('./scenes/' + sceneName + '.js');
    factory = chapter[sceneName+'Scene'];
    if (typeof factory !== 'function') throw new Error('Missing scene ' + sceneName);
    game.faces ??= await loadFaces();
  } catch (error) {
    console.error(error);
    status.textContent = 'Couldn’t load this chapter. Check your connection and try again.';
    setTimeout(() => { if (!loading) status.hidden = true; }, 2600);
    return;
  } finally {
    loading = false;
    if (factory) status.hidden = true;
  }
  (await titleFx).stop();
  document.getElementById('title-screen').style.display = 'none';
  music.play(sceneName);
  loop();
  await game.switchScene(factory);
}
// save/continue: if a checkpoint exists the start button resumes there, and a fresh-start link appears
const cp = localStorage.getItem('cp-checkpoint');
const sb = document.getElementById('start-button');
if (Object.hasOwn(chapters,cp) && cp !== 'airport') {
  sb.textContent = `Continue · ${chapters[cp]}`;
  const fresh = document.createElement('button');
  fresh.textContent = 'start over from the airport';
  fresh.style.cssText = 'cursor:pointer;opacity:.7;font-size:14px;margin-top:10px;text-decoration:underline';
  fresh.addEventListener('click', () => {
    if (loading) return;
    for (const key of ['cp-checkpoint','cp-collected','cp-inventory','cp-crystals']) localStorage.removeItem(key);
    window.__inventory = null;
    startGame();
  });
  sb.after(fresh);
}
window.__startGame = startGame;
initMapScreen();
document.getElementById('home-map-btn')?.addEventListener('click', () => window.__showMap?.());
sb.addEventListener('click', () => startGame(cp));
for (const btn of document.querySelectorAll('.mg-btn[data-scene]')) {
  btn.addEventListener('click', () => startGame(btn.dataset.scene));
}
// dev/test shortcut: ?scene=drive jumps straight in, skipping the title
const jump = new URLSearchParams(location.search).get('scene');
if (jump) startGame(jump);
