import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { motionHistory, reprojection } from './motion.js';

const fullscreen = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0., 1.);
  }`;

// Opposing samples cancel on a flat slope. Limit both the screen radius and
// world-space depth difference so foreground silhouettes don't darken walls.
const lighting = `
  uniform sampler2D colorBuffer;
  uniform vec2 lens, clip;
  uniform vec3 haze;
  uniform float density, angle;

  float distanceAt(vec2 uv) {
    float d = texture2D(depthBuffer,uv).x;
    return clip.x * clip.y / (clip.y - d * (clip.y - clip.x));
  }

  float horizon(vec2 offset, float z, float radius) {
    float dz = z - distanceAt(vUv + offset);
    float falloff = 1. - smoothstep(.16, .56, abs(dz));
    return falloff * dz * inversesqrt(dz * dz + radius * radius);
  }

  vec3 illuminate(vec3 color, float z) {
    float shade = 0.;
    if (z < 24.) {
      vec2 direction = vec2(cos(angle), sin(angle));
      for (int i = 0; i < 6; ++i) {
        float r = .024 + .009 * float(i*i);
        vec2 stepUv = direction * lens * r / max(z,1.3);
        shade += max(0., horizon(stepUv,z,r) + horizon(-stepUv,z,r) - .075);
        direction = mat2(.362,.932,-.932,.362) * direction;
      }
    }
    color *= 1. - min(.34,shade * .082) * (1. - smoothstep(10.,24.,z));
    // Retain each chapter's far fog and introduce a gentle near aerial perspective.
    float mist = 1. - exp(-density * max(z - 3.,0.));
    return mix(color,haze,min(mist,.17));
  }`;

const resolve = `
  ${reprojection}
  ${lighting}
  uniform sampler2D history;

  void main() {
    float z = distanceAt(vUv);
    vec3 current = texture2D(colorBuffer,vUv).rgb;
    vec3 lit = z < clip.y * .99 ? illuminate(current,z) : current;
    vec3 previous = previousPosition(z);
    if (valid && min(previous.x,previous.y) > 0. && max(previous.x,previous.y) < 1.) {
      vec4 past = texture2D(history,previous.xy);
      float difference = abs(past.a - previous.z);
      float confidence = 1. - smoothstep(.01,.05,difference / max(.4,previous.z));
      // Clamp history to the local HDR range when an edge, flash or animated
      // material crosses the pixel. Keep the occlusion term in the range.
      vec3 lo = current;
      vec3 hi = current;
      for (int i = 0; i < 4; ++i) {
        vec2 offset = i < 2 ? vec2(pixel.x,0.) : vec2(0.,pixel.y);
        vec3 sampleColor = texture2D(colorBuffer,vUv + (i%2 == 0 ? offset : -offset)).rgb;
        lo = min(lo,sampleColor);
        hi = max(hi,sampleColor);
      }
      vec3 old = clamp(past.rgb,lo + lit - current,hi + lit - current);
      float speed = length((previous.xy - vUv - jitterDelta) / pixel);
      float weight = mix(.87,.38,smoothstep(.2,8.,speed));
      lit = mix(lit,old,confidence * weight);
    }
    gl_FragColor = vec4(max(lit,vec3(0.)),z);
  }`;

// Downsample the bright pass before blurring. A soft knee retains dim neon
// and the luminance cap keeps a single hot specular pixel from flashing.
const highlights = `
  varying vec2 vUv;
  uniform sampler2D source;
  uniform vec2 pixel;
  vec3 bright(vec2 uv) {
    vec3 c = texture2D(source,uv).rgb;
    float peak = max(c.r,max(c.g,c.b));
    return c * smoothstep(.78,1.4,peak) * min(1.,6./max(peak,.001));
  }
  void main() {
    vec2 offset = vec2(pixel.x,-pixel.y);
    vec3 sum = bright(vUv+pixel) + bright(vUv-pixel) + bright(vUv+offset) + bright(vUv-offset);
    gl_FragColor = vec4(.25 * sum,1.);
  }`;

const gaussian = `
  varying vec2 vUv;
  uniform sampler2D source;
  uniform vec2 direction;
  void main() {
    vec2 a = direction * 1.384615;
    vec2 b = direction * 3.230769;
    vec3 value = texture2D(source,vUv).rgb * .227027;
    value += (texture2D(source,vUv+a).rgb + texture2D(source,vUv-a).rgb) * .316216;
    value += (texture2D(source,vUv+b).rgb + texture2D(source,vUv-b).rgb) * .070270;
    gl_FragColor = vec4(value,1.);
  }`;

const display = `
  #include <common>
  #include <dithering_pars_fragment>
  ${reprojection}
  uniform sampler2D source, bloom;
  uniform float shutter;
  void main() {
    vec4 center = texture2D(source,vUv);
    vec3 color = center.rgb;
    if (valid && shutter > 0.) {
      vec2 velocity = (previousPosition(center.a).xy - vUv - jitterDelta) * shutter / pixel;
      float speed = length(velocity);
      if (speed > .75 && speed < 50.) {
        vec2 extent = velocity * pixel * min(1., 7. / speed);
        float weight = 1.;
        for (int i = -2; i <= 2; ++i) {
          if (i == 0) continue;
          vec4 tap = texture2D(source,vUv + extent * (.25 * float(i)));
          float w = 1. - smoothstep(.015,.075,abs(tap.a-center.a) / center.a);
          color += w * tap.rgb;
          weight += w;
        }
        color = mix(center.rgb,color/weight,smoothstep(.75,2.,speed));
      }
    }
    color += texture2D(bloom,vUv).rgb * .115;
    vec2 edge = vUv - .5;
    color *= 1. - .23 * dot(edge,edge);
    gl_FragColor = vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <dithering_fragment>
  }`;

function target(depthBuffer = false) {
  return new THREE.WebGLRenderTarget(1,1, {
    type:THREE.HalfFloatType, depthBuffer,
    depthTexture:depthBuffer ? new THREE.DepthTexture(1,1) : null,
  });
}

export function postProcessing(renderer,camera) {
  const frame = target(true);
  const history = [target(), target()];
  const glow = [target(), target()];
  const motion = motionHistory(renderer,camera,frame);
  const pixel = motion.uniforms.pixel;
  const size = new THREE.Vector2();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const quad = new FullScreenQuad(null);
  let index = 0;

  function pass(fragmentShader, uniforms, output = false) {
    return new THREE.ShaderMaterial({
      vertexShader:fullscreen, fragmentShader, uniforms,
      dithering:output, toneMapped:output, depthTest:false, depthWrite:false,
    });
  }
  const temporal = pass(resolve, {
    ...motion.uniforms, history:{value:null}, colorBuffer:{value:frame.texture},
    lens:{value:new THREE.Vector2()}, clip:{value:new THREE.Vector2()},
    haze:{value:new THREE.Color()}, density:{value:0}, angle:{value:0},
  });
  const extract = pass(highlights,{pixel, source:{value:null}});
  const blur = pass(gaussian,{source:{value:null},direction:{value:new THREE.Vector2()}});
  const output = pass(display, {
    ...motion.uniforms, source:{value:null}, bloom:{value:glow[0].texture}, shutter:{value:0},
  },true);

  function draw(material, buffer) {
    renderer.setRenderTarget(buffer);
    quad.material = material;
    quad.render(renderer);
  }

  return (scene,dt) => {
    renderer.getDrawingBufferSize(size);
    const resized = frame.width !== size.x || frame.height !== size.y;
    if (resized) {
      frame.setSize(size.x,size.y);
      for (const buffer of history) buffer.setSize(size.x,size.y);
      for (const buffer of glow) buffer.setSize(Math.ceil(size.x/4),Math.ceil(size.y/4));
      pixel.value.set(1/size.x,1/size.y);
    }
    motion.render(scene,dt,resized);
    const u = temporal.uniforms;
    const matrix = camera.projectionMatrix.elements;
    u.lens.value.set(matrix[0]*.5,matrix[5]*.5);
    u.clip.value.set(camera.near,camera.far);
    u.haze.value.copy(scene.fog.color);
    u.density.value = .18 / scene.fog.near;
    u.angle.value = index * 2.4;
    u.history.value = history[index%2].texture;
    const next = history[1-index%2];
    draw(temporal,next);

    extract.uniforms.source.value = next.texture;
    draw(extract,glow[0]);
    blur.uniforms.source.value = glow[0].texture;
    blur.uniforms.direction.value.set(1/glow[0].width,0);
    draw(blur,glow[1]);
    blur.uniforms.source.value = glow[1].texture;
    blur.uniforms.direction.value.set(0,1/glow[1].height);
    draw(blur,glow[0]);

    output.uniforms.source.value = next.texture;
    output.uniforms.shutter.value = reduced.matches ? 0 : Math.min(.65,.006 / Math.max(dt,.001));
    draw(output,null);
    index++;
  };
}
