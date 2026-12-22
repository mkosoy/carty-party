import * as THREE from 'three';

// Offsets in pixels from the first eight points of the Halton (2,3) sequence.
const samples = [
  [0,-.167],[-.25,.167],[.25,-.389],[-.375,-.056],
  [.125,.278],[-.125,-.278],[.375,.056],[-.4375,.389],
];

// Camera motion comes from depth. Moving meshes override it with their
// previous projected coordinates, including translation and rotation of joints.
export const reprojection = `
  varying vec2 vUv;
  uniform bool valid;
  uniform vec2 pixel, jitterDelta;
  uniform mat4 toPrevious;
  uniform sampler2D depthBuffer, objects;

  vec3 previousPosition(float viewDistance) {
    vec4 object = texture2D(objects,vUv);
    if (object.z > 0.) return vec3(vUv + object.xy,object.z);
    float d = texture2D(depthBuffer,vUv).r;
    vec4 p = toPrevious * vec4(vec3(vUv,d)*2. - 1.,1.);
    if (p.w <= 0.) return vec3(-1.);
    // The input NDC has already been divided by the current clip W.
    return vec3(p.xy * (.5/p.w) + .5,viewDistance*p.w);
  }`;

// Each rescue rig has 13 joints. Keep both poses on the GPU during the
// draw, using Three's bone texture for the current one.
const maxJoints = 32;

function motionProxy(mesh, material, record) {
  let proxy;
  if (mesh.isSkinnedMesh) {
    proxy = new THREE.SkinnedMesh(mesh.geometry,material);
    proxy.skeleton = mesh.skeleton;
    proxy.bindMatrix = mesh.bindMatrix;
    proxy.bindMatrixInverse = mesh.bindMatrixInverse;
  } else if (mesh.isInstancedMesh) {
    proxy = new THREE.InstancedMesh(mesh.geometry,material,0);
    proxy.instanceMatrix = mesh.instanceMatrix;
    mesh.addEventListener('dispose', () => proxy.dispose());
  } else {
    proxy = new THREE.Mesh(mesh.geometry,material);
  }
  proxy.frustumCulled = false;
  proxy.matrixAutoUpdate = false;
  record.transform = new THREE.Matrix4();
  proxy.onBeforeRender = () => {
    material.uniforms.previous.value = record.transform;
    if (record.bones) material.uniforms.previousBones.value = record.bones;
    material.uniformsNeedUpdate = true;
  };
  return proxy;
}

// Only submit moving meshes to the velocity pass. Test against the rendered
// depth so occluded objects, cutouts and faces behind clothes cannot bleed.
function objectMotion(renderer,camera,depth) {
  const target = new THREE.WebGLRenderTarget(1,1,{
    type:THREE.HalfFloatType, depthBuffer:false,
    minFilter:THREE.NearestFilter, magFilter:THREE.NearestFilter,
  });
  const moving = new THREE.Scene();
  moving.background = new THREE.Color(0);
  moving.matrixWorldAutoUpdate = false;
  const material = new THREE.ShaderMaterial({
    depthTest:false, depthWrite:false, side:THREE.DoubleSide,
    uniforms:{ previous:{value:null}, previousBones:{value:null}, depthBuffer:{value:depth} },
    vertexShader:`
      #include <skinning_pars_vertex>
      #ifdef USE_SKINNING
        uniform mat4 previousBones[${maxJoints}];
      #endif
      uniform mat4 previous;
      varying vec4 old;
      void main() {
        vec3 transformed = position;
        #include <skinbase_vertex>
        #include <skinning_vertex>
        #include <project_vertex>
        #ifdef USE_SKINNING
          mat4 pose = previousBones[int(skinIndex.x)] * skinWeight.x
                    + previousBones[int(skinIndex.y)] * skinWeight.y
                    + previousBones[int(skinIndex.z)] * skinWeight.z
                    + previousBones[int(skinIndex.w)] * skinWeight.w;
          old = previous * pose * bindMatrix * vec4(position,1.);
        #elif defined(USE_INSTANCING)
          old = previous * instanceMatrix * vec4(position,1.);
        #else
          old = previous * vec4(position,1.);
        #endif
      }`,
    fragmentShader:`
      uniform sampler2D depthBuffer;
      varying vec4 old;
      void main() {
        vec2 uv = gl_FragCoord.xy / vec2(textureSize(depthBuffer,0));
        float d = texture2D(depthBuffer,uv).r;
        if (abs(d-gl_FragCoord.z) > .000002 || old.w <= 0.) discard;
        gl_FragColor = vec4(old.xy * (.5/old.w) + .5 - uv,old.w,1.);
      }`,
  });
  const records = new WeakMap();
  const skins = [];
  const frustum = new THREE.Frustum();
  let frame = 0;
  function render(scene,viewProjection,previous,valid) {
    frame++;
    target.setSize(depth.image.width,depth.image.height);
    frustum.setFromProjectionMatrix(viewProjection);
    scene.traverseVisible(mesh => {
      if (!mesh.isMesh || !mesh.layers.test(camera.layers)) return;
      if (Array.isArray(mesh.material) ? !mesh.material.some(m => m.depthWrite) : !mesh.material.depthWrite) return;
      if (mesh.isSkinnedMesh && mesh.skeleton.bones.length > maxJoints) return;
      let record = records.get(mesh);
      if (!record) {
        record = {world:new THREE.Matrix4(),frame:0};
        if (mesh.isSkinnedMesh) record.bones = new Float32Array(maxJoints * 16);
        records.set(mesh,record);
      }
      // Highway markings move as a batch. Particle batches that replace
      // individual instances have no stable correspondence between frames.
      const moved = mesh.isSkinnedMesh || !record.world.equals(mesh.matrixWorld);
      if (valid && record.frame === frame-1 && moved &&
          record.version === mesh.instanceMatrix?.version &&
          (!mesh.frustumCulled || frustum.intersectsObject(mesh))) {
        record.proxy ??= motionProxy(mesh,material,record);
        record.transform.multiplyMatrices(previous,record.world);
        record.proxy.geometry = mesh.geometry;
        if (mesh.isInstancedMesh) record.proxy.count = mesh.count;
        record.proxy.matrixWorld.copy(mesh.matrixWorld);
        moving.add(record.proxy);
      }
      record.world.copy(mesh.matrixWorld);
      if (mesh.isSkinnedMesh) {
        record.world.multiply(mesh.bindMatrixInverse);
        skins.push(mesh);
      }
      record.version = mesh.instanceMatrix?.version;
      record.frame = frame;
    });
    renderer.setRenderTarget(target);
    renderer.render(moving,camera);
    moving.clear();
    for (const mesh of skins) {
      const { bones, boneMatrices } = mesh.skeleton;
      records.get(mesh).bones.set(boneMatrices.subarray(0,bones.length * 16));
    }
    skins.length = 0;
  }
  return { texture:target.texture, render };
}

export function motionHistory(renderer,camera,frame) {
  const objects = objectMotion(renderer,camera,frame.depthTexture);
  const uniforms = {
    valid:{value:false}, pixel:{value:new THREE.Vector2()},
    depthBuffer:{value:frame.depthTexture}, objects:{value:objects.texture},
    toPrevious:{value:new THREE.Matrix4()}, jitterDelta:{value:new THREE.Vector2()},
  };
  const previous = new THREE.Matrix4();
  const current = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  const jitter = new THREE.Vector2();
  const projection = new THREE.Matrix4();
  let sample = 0, lastScene, fov;

  function render(scene,dt,resized) {
    const valid = scene === lastScene && !resized && dt < .1 &&
      position.distanceToSquared(camera.position) < 1.44 &&
      rotation.angleTo(camera.quaternion) < .24 && Math.abs(camera.fov-fov) < 5;
    uniforms.valid.value = valid;
    if (!valid) sample = 0;
    const [x,y] = samples[sample++ % samples.length];
    uniforms.jitterDelta.value.copy(jitter);
    jitter.set(x/frame.width,y/frame.height);
    uniforms.jitterDelta.value.sub(jitter);

    // Jitter exclusively during rendering. Gameplay, picking and DOM markers
    // must see the original camera matrices even if a frame is interrupted.
    projection.copy(camera.projectionMatrix);
    camera.projectionMatrix.elements[8] -= 2 * jitter.x;
    camera.projectionMatrix.elements[9] -= 2 * jitter.y;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    try {
      renderer.setRenderTarget(frame);
      renderer.render(scene,camera);
      current.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      uniforms.toPrevious.value.copy(current).invert().premultiply(previous);
      objects.render(scene,current,previous,valid);
    } finally {
      camera.projectionMatrix.copy(projection);
      camera.projectionMatrixInverse.copy(projection).invert();
    }
    lastScene = scene;
    previous.copy(current);
    position.copy(camera.position);
    rotation.copy(camera.quaternion);
    fov = camera.fov;
  }
  return { uniforms, render };
}
