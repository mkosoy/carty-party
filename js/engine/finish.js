import * as THREE from 'three';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

// Sample opposite sides of each pixel. A flat surface has equal and opposite
// depth slopes. A concave corner has a positive sum, even on a sloping floor.
export function contactPass(camera) {
  const pass = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      depth: { value: null },
      lens: { value: new THREE.Vector2() },
      clip: { value: new THREE.Vector2() },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      #include <packing>
      uniform sampler2D tDiffuse;
      uniform sampler2D depth;
      uniform vec2 lens, clip;
      varying vec2 vUv;
      float distanceAt(vec2 uv) {
        return -perspectiveDepthToViewZ(texture2D(depth, uv).x, clip.x, clip.y);
      }
      float slope(vec2 offset, float center, float radius) {
        float delta = center - distanceAt(vUv + offset);
        return delta * inversesqrt(delta * delta + radius * radius);
      }
      void main() {
        vec4 color = texture2D(tDiffuse, vUv);
        float z = distanceAt(vUv);
        float shade = 0.;
        if (z < 28.) {
          vec2 direction = vec2(1.,0.);
          for (int i = 0; i < 8; ++i) {
            float r = .035 + .032 * float(i);
            vec2 offset = direction * lens * r / max(z, .7);
            float angle = slope(offset, z, r) + slope(-offset, z, r);
            shade += max(angle - .1, 0.);
            direction = mat2(.362, .932, -.932, .362) * direction;
          }
        }
        float ao = min(.48, shade * .082) * (1. - smoothstep(12., 28., z));
        gl_FragColor = vec4(color.rgb * (1. - ao), color.a);
      }`,
  });
  const render = pass.render.bind(pass);
  pass.render = (renderer, write, read, ...args) => {
    const matrix = camera.projectionMatrix.elements;
    pass.uniforms.depth.value = read.depthTexture;
    pass.uniforms.lens.value.set(matrix[0] / 2, matrix[5] / 2);
    pass.uniforms.clip.value.set(camera.near, camera.far);
    render(renderer, write, read, ...args);
  };
  return pass;
}

// CC0 Poly Haven scans, downsampled to keep mobile uploads small.
export function surface(name, rx, ry, normal = false) {
  const file = name + (normal ? '-normal' : '');
  const texture = new THREE.TextureLoader().load('assets/materials/' + file + '.webp');
  texture.name = name;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(rx, ry);
  texture.anisotropy = window.__lowPower ? 2 : 4;
  if (!normal) texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function finishMaterials(scene) {
  if (!scene.environment) {
    const sky = new THREE.TextureLoader().load('assets/materials/modern_buildings_2.webp');
    sky.mapping = THREE.EquirectangularReflectionMapping;
    sky.colorSpace = THREE.SRGBColorSpace;
    scene.environment = sky;
  }
  const relief = { red_brick: .7, wood_floor: .45, asphalt_02: .32 };
  const normals = new Map();
  scene.traverse(({ material }) => {
    if (!material?.isMeshStandardMaterial) return;
    // Retain the chapter's own lighting while giving metal and glass a
    // reflection even in rooms that have no direct light above the camera.
    material.envMapIntensity = material.metalness > .2 ? .85 : .24;
    const map = material.map;
    const strength = relief[map?.name];
    if (!strength || material.normalMap || material.bumpMap) return;
    if (!normals.has(map)) normals.set(map, surface(map.name, map.repeat.x, map.repeat.y, true));
    material.normalMap = normals.get(map);
    material.normalScale.setScalar(strength);
  });
}
