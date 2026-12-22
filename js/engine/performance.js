import * as THREE from 'three';

// Keep text and controls at the browser's native resolution. Change only
// the WebGL drawing buffer, and only after sustained pressure or headroom.
export function renderScale(renderer) {
  let scale = 1;
  let detailed = false;
  let elapsed = 0, frames = 0, fastWindows = 0;
  function resize() {
    const pixels = innerWidth * innerHeight;
    // Give the portrait art more pixels on phones while keeping adaptive scale active.
    const ceiling = window.__lowPower ? (detailed ? 1800000 : 890000) : (window.__highEnd ? 6400000 : 3200000);
    const maxRatio = window.__lowPower ? (detailed ? 2.4 : 1.4) : (window.__highEnd ? 2.6 : 1.75);
    const ratio = Math.min(devicePixelRatio || 1, maxRatio, Math.sqrt(ceiling / pixels));
    renderer.setDrawingBufferSize(innerWidth, innerHeight, ratio * scale);
    elapsed = frames = 0;
  }
  function sample(dt, portraitDetail = false) {
    if (window.__lowPower && portraitDetail !== detailed) {
      detailed = portraitDetail;
      resize();
    }
    if ((!window.__lowPower && !window.__highEnd && window.__currentScene !== 'gig' && window.__currentScene !== 'reunion') || dt <= 0) return;
    // A single tab resume shouldn't trigger a resize, but a sustained
    // series of very slow frames still needs a lower resolution.
    elapsed += Math.min(dt, .25);
    frames++;
    if (elapsed < 1.5) return;
    const fps = frames / elapsed;
    elapsed = frames = 0;
    fastWindows = fps > 54 ? fastWindows + 1 : 0;
    if (fps < 40 && scale > .7) {
      scale = Math.max(.7, scale - .15);
      resize();
    } else if (fastWindows >= 3 && scale < 1) {
      fastWindows = 0;
      scale = Math.min(1, scale + .1);
      resize();
    }
  }
  resize();
  return { resize, sample };
}

// Detect the actual GPU through WebGL debug info. Discrete/datacenter
// silicon (NVIDIA T4/RTX/GTX/Quadro/Tesla, AMD Radeon) unlocks the high-end
// tier; software rasterizers (swiftshader/llvmpipe) stay at the floor.
export function gpuTier(renderer) {
  try {
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const name = (dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : '') || '';
    const n = name.toLowerCase();
    window.__gpuName = name;
    if (/swiftshader|llvmpipe|software/.test(n)) return 'low';
    if (/nvidia|geforce|rtx|gtx|quadro|tesla|\bt4\b|radeon(?!.*vega [36]?)|amd(?!.*apu)/.test(n)) return 'high';
    if (/apple|m1|m2|m3|m4/.test(n)) return 'high';
    return 'standard';
  } catch (e) {
    return 'standard';
  }
}

// The shader cost of every point light is paid at every lit pixel. Keep
// a fixed number of slots across rooms to avoid recompiling on stairs.
export function localLighting(scene) {
  const budget = window.__lowPower ? 4 : (window.__highEnd ? 14 : 8);
  const sources = [];
  scene.traverse(light => {
    if (light.isPointLight && light.layers.isEnabled(0)) sources.push({light, pos:new THREE.Vector3(), score:0});
  });
  if (sources.length <= budget) return null;
  for (const {light} of sources) light.layers.disable(0);
  const slots = Array.from({length:budget}, () => {
    const light = new THREE.PointLight(0xffffff,0);
    scene.add(light);
    return light;
  });
  const focus = new THREE.Vector3();
  return camera => {
    camera.getWorldDirection(focus).multiplyScalar(3).add(camera.position);
    for (const source of sources) {
      const {light,pos} = source;
      source.score = 0;
      let node = light;
      while (node && node.visible && node !== scene) node = node.parent;
      if (node !== scene) continue;
      light.getWorldPosition(pos);
      const d = pos.distanceToSquared(focus);
      const range = light.distance || 100;
      source.score = light.intensity / (1+d) * Math.min(1, range*range/(1+d));
    }
    sources.sort((a,b) => b.score - a.score);
    for (let i=0; i<slots.length; i++) {
      const {light,pos,score} = sources[i];
      const slot = slots[i];
      slot.position.copy(pos);
      slot.color.copy(light.color);
      slot.intensity = score > 0 ? light.intensity : 0;
      slot.distance = light.distance;
      slot.decay = light.decay;
    }
  };
}
