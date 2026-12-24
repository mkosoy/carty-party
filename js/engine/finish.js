import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { Reflector } from 'three/addons/objects/Reflector.js';

// A room may tile the same scan dozens of ways. Share its image and GPU
// upload, but give each material independent UV transforms. Release the
// pending list when decoding finishes so a scene owns all its textures.
const pending = new Map();
const loader = new THREE.ImageLoader();

export function surface(name, rx, ry, normal = false) {
  const file = name + (normal ? '-normal' : '');
  const texture = new THREE.Texture();
  if (!pending.has(file)) {
    const textures = [];
    pending.set(file,textures);
    loader.load('assets/materials/' + file + '.webp', image => {
      pending.delete(file);
      const source = new THREE.Source(image);
      for (const item of textures) {
        item.source = source;
        item.needsUpdate = true;
      }
    }, undefined, () => pending.delete(file));
  }
  pending.get(file).push(texture);
  texture.name = name;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(rx, ry);
  texture.anisotropy = window.__lowPower ? 2 : 4;
  if (!normal && !file.endsWith('-normal') && !file.endsWith('-roughness')) {
    texture.colorSpace = THREE.SRGBColorSpace;
  }
  return texture;
}

// Poly Haven (CC0), downsampled in linear light. Three prefilters these
// Radiance panoramas for the diffuse and GGX lobes and frees the PMREM
// target on the source texture's dispose event.
function environment(chapter) {
  if (['house','kyliehouse','christianhouse','swap','yogi','reunion','shopping','dentist'].includes(chapter)) return 'christmas_photo_studio_01';
  if (['drive','stacyhouse','backyard','hopkins','airport','museum'].includes(chapter)) return 'modern_buildings_2';
  return 'shanghai_bund';
}

const relief = {
  red_brick:.7, wood_floor:.45, asphalt_02:.38, turf:.52, flagstone:.52,
  terrazzo_tiles:.15, kilim:.38, snow:.26, weave:.22, satin:.12, frost:.16,
  terracotta:.55, subway_tile:.5, painted_brick:.6, slate:.55, hearth:.45, bark:.66,
};

export async function loadEnvironment(chapter, hdr) {
  // RGBELoader starts with a 1x1 placeholder, too small for a PMREM.
  if (hdr) {
    try {
      const sky = await new RGBELoader().loadAsync('assets/materials/' + environment(chapter) + '.hdr');
      sky.mapping = THREE.EquirectangularReflectionMapping;
      return sky;
    } catch {
      console.warn('HDR probe unavailable, using the compact panorama.');
    }
  }
  const sky = new THREE.TextureLoader().load('assets/materials/modern_buildings_2.webp');
  sky.mapping = THREE.EquirectangularReflectionMapping;
  sky.colorSpace = THREE.SRGBColorSpace;
  return sky;
}

export function finishMaterials(scene) {
  if (!scene.fog) {
    scene.fog = new THREE.Fog(scene.background?.isColor ? scene.background : 0x18152d, 18, 82);
  }

  const finished = new WeakMap();
  const prepared = new WeakMap();
  const details = new Map();
  function detail(name, kind, source) {
    const key = name + '-' + kind;
    if (!details.has(key)) details.set(key, new Map());
    const textures = details.get(key);
    if (!textures.has(source)) {
      const map = surface(key, 1, 1);
      if (source) {
        // Share UV transforms so a scrolling road stays registered.
        map.repeat = source.repeat;
        map.offset = source.offset;
        map.center = source.center;
        map.rotation = source.rotation;
      } else {
        map.repeat.setScalar(3);
      }
      textures.set(source,map);
    }
    return textures.get(source);
  }

  function finish(source) {
    if (finished.has(source)) return finished.get(source);
    let material = source;
    // Chapter builders batch matte geometry by Lambert material before
    // rendering. Promote each shared finish once, after those batches exist.
    if (source.isMeshLambertMaterial) {
      material = new THREE.MeshStandardMaterial({ roughness: .82 });
      THREE.Material.prototype.copy.call(material, source);
      for (const key of ['color','map','alphaMap','emissive','emissiveIntensity','emissiveMap','fog','flatShading']) {
        material[key] = source[key];
      }
    }
    finished.set(source, material);
    finished.set(material, material);
    if (!material.isMeshStandardMaterial) return material;
    const glossy = material.metalness > .2 || material.roughness < .32;
    material.envMapIntensity *= glossy ? .88 : .26;
    const map = material.map || material.normalMap;
    // Give unpainted surfaces a fine grain. Respect baked normal and
    // roughness maps, and avoid embossing a photo or a screen's artwork.
    const name = map?.name || (!map && (glossy || !window.__lowPower) ? 'satin' : null);
    if (!Object.hasOwn(relief,name)) return material;
    if (!material.normalMap && !material.bumpMap) {
      material.normalMap = detail(name,'normal',map);
      material.normalScale.setScalar(name === 'satin' && !glossy ? .06 : relief[name]);
    }
    material.roughnessMap ??= detail(name,'roughness',map);
    return material;
  }

  // Also handle costumes and props loaded asynchronously, and material arrays.
  return object => {
    if (!object.isMesh) return;
    const m = object.material;
    if (Array.isArray(m)) {
      for (let i = 0; i < m.length; i++) m[i] = finish(m[i]);
      object.receiveShadow = m.some(material => material.isMeshStandardMaterial);
    } else {
      if (prepared.get(object) === m) return;
      object.material = finish(m);
      prepared.set(object,object.material);
      if (!object.material.isMeshStandardMaterial) return;
      object.receiveShadow = true;
      // Furniture and props can cast within the camera's shadow box. Leave
      // roofs, whole-room batches and tiny crowd details to contact shading.
      if (window.__highEnd && !object.material.transparent && !object.isInstancedMesh) {
        const geometry = object.geometry;
        if (!geometry.boundingSphere) geometry.computeBoundingSphere();
        const radius = geometry.boundingSphere.radius;
        if (radius > .35 && radius < 2.5) object.castShadow = true;
      }
    }
  };
}

// Supply the local reflected radiance to Three's physical BRDF. The mirrored
// camera clips below the surface. Outside the reflection use the HDR probe.
export function reflectWater(mesh, height) {
  if (!window.__highEnd || !window.__renderer.extensions.has('EXT_color_buffer_float')) return;
  const reflector = new Reflector(mesh.geometry, {textureWidth:640, textureHeight:384, multisample:0});
  reflector.rotation.x = -Math.PI/2;
  reflector.position.y = height;
  reflector.updateMatrixWorld();
  const toPlane = reflector.matrixWorld.clone().invert();
  const target = reflector.getRenderTarget();
  target.texture.generateMipmaps = true;
  target.texture.minFilter = THREE.LinearMipmapLinearFilter;
  const projection = new THREE.Matrix4();
  const center = new THREE.Vector3();
  const strength = { value:0 };
  mesh.geometry.computeBoundingSphere();
  let lastUpdate = -Infinity;
  mesh.onBeforeRender = (renderer,scene,camera) => {
    center.copy(mesh.geometry.boundingSphere.center).applyMatrix4(mesh.matrixWorld);
    const distance = center.distanceTo(camera.position);
    strength.value = 1 - THREE.MathUtils.smoothstep(distance,14,21);
    if (camera.position.y <= height) strength.value = 0;
    if (!strength.value) return;
    const now = performance.now();
    if (now - lastUpdate < 30) return;
    lastUpdate = now;
    mesh.visible = false;
    try {
      reflector.onBeforeRender(renderer,scene,camera);
    } finally {
      mesh.visible = true;
    }
    projection.copy(reflector.material.uniforms.textureMatrix.value)
      .multiply(toPlane)
      .multiply(mesh.matrixWorld);
  };
  mesh.material.addEventListener('dispose', () => reflector.dispose());
  mesh.material.onBeforeCompile = shader => {
    shader.uniforms.mirror = { value: target.texture };
    shader.uniforms.mirrorStrength = strength;
    shader.uniforms.projectMirror = { value: projection };
    shader.vertexShader = 'uniform mat4 projectMirror; varying vec4 mirrorCoord;\n' + shader.vertexShader.replace(
      '#include <project_vertex>', '#include <project_vertex>\nmirrorCoord = projectMirror * vec4(transformed,1.);');
    shader.fragmentShader = 'uniform sampler2D mirror; uniform float mirrorStrength; varying vec4 mirrorCoord;\n' + shader.fragmentShader.replace(
      '#include <lights_fragment_maps>', `
      #include <lights_fragment_maps>
      if (mirrorStrength > 0.) {
        vec2 projected = mirrorCoord.xy / max(.0001,mirrorCoord.w);
        projected += (geometryNormal - nonPerturbedNormal).xy * .035;
        vec2 border = min(projected,1. - projected);
        float coverage = smoothstep(.0,.05,min(border.x,border.y));
        vec3 localLight = textureLod(mirror,projected,material.roughness * 9.).rgb;
        radiance = mix(radiance,localLight,coverage * mirrorStrength);
      }
    `);
  };
}
