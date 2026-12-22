import * as THREE from 'three';
import { rescuePortals } from './gigRescue.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { glow, luminous, mesh, metal, ring } from './gigStage.js';

const { clamp, smoothstep } = THREE.MathUtils;

// A depth capture of each held pose. Reconstruct the relief along the
// camera rays so the projection stays registered with the painted details.
function tableau(parent, name) {
  const texture = new THREE.TextureLoader().load('assets/gig-' + name + '.webp');
  texture.colorSpace = THREE.SRGBColorSpace;
  const geometry = new THREE.PlaneGeometry(1,1,144,96);
  const material = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false });
  const surface = mesh(parent, geometry, material);
  new THREE.ImageLoader().load('assets/' + name + '-depth.png', image => {
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image,0,0);
    const pixels = ctx.getImageData(0,0,image.width,image.height).data;
    const vertices = geometry.attributes.position;
    for (let i = 0; i < vertices.count; i++) {
      const depth = pixels[i*4] / 255 * .38;
      vertices.setXYZ(i, vertices.getX(i)*(1-depth), vertices.getY(i)*(1-depth), depth);
    }
    vertices.needsUpdate = true;
    geometry.computeBoundingSphere();
  });
  return surface;
}

function cutaways(scene, camera) {
  const shot = new THREE.Group();
  scene.add(shot);
  const surfaces = {
    cover: tableau(shot,'cover'),
    together: tableau(shot,'together'),
    tear: tableau(shot,'tear'),
  };
  const wink = new THREE.TextureLoader().load('assets/gig-wink.webp');
  wink.colorSpace = THREE.SRGBColorSpace;
  surfaces.wink = mesh(shot,new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({
    map:wink,toneMapped:false,
  }));
  // Extend the palace lights into the unused edges of a narrow phone shot.
  const backdrop = new THREE.TextureLoader().load('assets/gig-bokeh.webp');
  backdrop.colorSpace = THREE.SRGBColorSpace;
  const matte = mesh(shot,new THREE.PlaneGeometry(1,1),
    new THREE.MeshBasicMaterial({ map:backdrop, toneMapped:false }),0,0,-.04);
  const light = glow(shot,0xffb126,1,0,0,.46);
  const spell = ring(shot,1,.018,luminous(0xffda75));
  ring(spell,.85,.009,luminous(0xfff5b2));
  const drop = mesh(shot,new THREE.SphereGeometry(1,12,10),new THREE.MeshPhongMaterial({
    color:0x91dcff, transparent:true, opacity:.68, shininess:90, specular:0xffffff,
  }));
  mesh(drop,new THREE.SphereGeometry(.32,8,6),luminous(0xffffff),-.32,.32,.85);
  const positions = new THREE.BufferAttribute(new Float32Array(180*3),3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',positions);
  const sparks = new THREE.Points(geometry,new THREE.PointsMaterial({
    map:light.material.map, size:.005, blending:THREE.AdditiveBlending, transparent:true, depthWrite:false,
  }));
  sparks.frustumCulled = false;
  shot.add(sparks);
  shot.visible = false;
  return (type, t) => {
    shot.visible = Boolean(type);
    if (!shot.visible) return;
    const cover = type === 'cover';
    for (const key in surfaces) surfaces[key].visible = type === key;
    const half = Math.tan(camera.fov * Math.PI / 360);
    const close = type === 'tear' || type === 'wink';
    const width = 2 * half * (close ? clamp(camera.aspect,1.1,1.8) :
      clamp(camera.aspect,cover ? .6 : .5,1.69));
    shot.position.copy(camera.position);
    shot.position.z -= .45;
    shot.scale.setScalar(.45);
    const backdropHeight = 2.12*half*Math.max(1,camera.aspect/1.5);
    matte.scale.set(1.5*backdropHeight,backdropHeight,1);
    const zoom = type === 'tear' ? 1+.12*smoothstep(t,0,2.4) : 1;
    surfaces[type].scale.set(width*zoom,width*zoom/1.5,1);
    drop.visible = type === 'tear';
    if (drop.visible) {
      const travel = smoothstep(t,.17,2.24);
      const size = width*zoom*.57;
      drop.position.set(size*(.081+.025*travel),size*(.116-.144*travel),.43);
      drop.scale.setScalar(size*.0055*smoothstep(t,0,.45));
      drop.scale.y *= 1.38;
    }
    const magic = type === 'together' ? smoothstep(t,1.15,2.03) : 0;
    spell.visible = magic > 0;
    light.visible = cover || spell.visible;
    if (spell.visible) {
      spell.position.set(-.177*width,.031*width,.45);
      spell.scale.setScalar(width*(.014+magic*magic*.38));
      light.position.copy(spell.position);
      light.scale.setScalar(width*(.13+magic*.56));
    } else if (cover) {
      light.position.set((.06 + .39*(t*1.6%1))*width*.54,.065*width,.46);
      light.scale.setScalar(width*.18);
    }
    sparks.material.color.setHex(cover || magic ? 0xffbb67 : 0xc0f9ff);
    for (let i=0; i<positions.count; i++) {
      const age = (i*.618 + t*(cover ? .95 : .18)) % 1;
      const z = (i*.231 % .75) - .05;
      const x = cover ? .06 + age*Math.cos(i*17) : i*.337 % 1 - .5;
      const y = cover ? .124 + age*Math.sin(i*17)*.55 - age*age*.48 : .46-age;
      positions.setXYZ(i,x*width,y*width,z);
    }
    positions.needsUpdate = true;
  };
}

function turntables(world) {
  const deck = new THREE.Group();
  world.add(deck);
  const dark = metal(0x1d2036);
  const chrome = metal(0x9a9dbb);
  const cyan = luminous(0x4fffff);
  const pink = luminous(0xff388d);
  const white = luminous(0xffefbf);
  mesh(deck,new THREE.BoxGeometry(2.25,.18,.96),dark);
  mesh(deck,new THREE.BoxGeometry(2.21,.025,.93),cyan,0,-.047);
  const platters = [];
  const outputs = [];
  for (const side of [-1,1]) {
    const color = side < 0 ? cyan : pink;
    const x = side*.7;
    const platter = mesh(deck,new THREE.CylinderGeometry(.32,.34,.065,40),chrome,x,.122,-.06);
    mesh(platter,new THREE.CylinderGeometry(.285,.285,.025,40),dark,0,.04);
    ring(platter,.26,.013,color,0,.055).rotation.x = Math.PI/2;
    mesh(platter,new THREE.BoxGeometry(.016,.012,.14),white,0,.061,.17);
    mesh(platter,new THREE.CylinderGeometry(.082,.082,.02,20),color,0,.055);
    platters.push(platter);
    for (let j=0; j<4; j++) {
      mesh(deck,new THREE.BoxGeometry(.136,.033,.095), j===2 ? white : color,x+(j-1.5)*.17,.103,.36);
    }
    for (let j=0; j<3; j++) {
      mesh(deck,new THREE.CylinderGeometry(.043,.043,.084,10),chrome,side*.21,.125,j*.14-.32);
    }
    mesh(deck,new THREE.BoxGeometry(.022,.01,.41),color,side*.095,.1,.15);
    mesh(deck,new THREE.BoxGeometry(.12,.05,.055),white,side*.095,.126,.14*side+.14);
    outputs.push(glow(deck,side<0 ? 0x50ffff : 0xff3587,.5,x,.186,-.39));
  }
  // Taper each ray toward the deck and feather its edges into the scene.
  const rays = [cyan,pink,white].map(material => mesh(world,
    new THREE.CylinderGeometry(1,.34,1,20,1,true),
    new THREE.ShaderMaterial({
      transparent:true, depthWrite:false, blending:THREE.AdditiveBlending,
      uniforms:{ tint:{ value:material.color }, time:{ value:0 } },
      vertexShader:`
        varying float facing;
        varying float distanceAlong;
        void main() {
          vec4 p = modelViewMatrix * vec4(position,1.);
          facing = max(0.,dot(normalize(normalMatrix*normal),normalize(-p.xyz)));
          distanceAlong = uv.y;
          gl_Position = projectionMatrix * p;
        }`,
      fragmentShader:`
        uniform vec3 tint;
        uniform float time;
        varying float facing;
        varying float distanceAlong;
        void main() {
          float pulse = .85 + .15*sin(36.*distanceAlong - 25.*time);
          vec3 color = mix(tint,vec3(1.),smoothstep(.73,.93,facing));
          gl_FragColor = vec4(color, pulse*smoothstep(0.,.7,facing));
          #include <colorspace_fragment>
        }`,
    })));
  const axis = new THREE.Vector3(0,1,0);
  const origin = new THREE.Vector3();
  const direction = new THREE.Vector3();
  deck.visible = false;
  rays.forEach(ray => { ray.visible = false; });
  return (camera, t, target, power) => {
    deck.visible = t >= 0;
    for (const ray of rays) ray.visible = false;
    if (!deck.visible) return;
    const half = Math.tan(camera.fov*Math.PI/360);
    const draw = smoothstep(t,0,.62);
    deck.scale.setScalar(half * Math.min(.59,camera.aspect*.69));
    deck.position.set(camera.position.x,camera.position.y-half*(1.48-.89*draw),camera.position.z-1);
    deck.rotation.set(.72 + .42*(1-draw),0,.04*Math.sin(t*3));
    platters.forEach((platter,i) => { platter.rotation.y = t * (i ? -6 : 6); });
    outputs.forEach(light => { light.visible = Boolean(target); });
    if (!target) return;
    rays.forEach((ray,i) => {
      if (i===2 && !power) return;
      ray.visible = true;
      deck.localToWorld(origin.set((i===2 ? 0 : i*2-1)*.7,.186,-.39));
      direction.subVectors(target,origin);
      ray.material.uniforms.time.value = t;
      const radius = .065 + power * (i===2 ? .19 : .31);
      ray.scale.set(radius,direction.length(),radius);
      ray.quaternion.setFromUnitVectors(axis,direction.normalize());
      ray.position.lerpVectors(origin,target,.5);
    });
  };
}

// Bake the wizard's opaque costume into one instanced draw for the last rush.
function reinforcements(world, model) {
  model.updateMatrixWorld(true);
  const parts = [];
  model.traverse(part => {
    if (!part.isMesh || part.geometry.type === 'PlaneGeometry') return;
    const geometry = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry.clone();
    geometry.applyMatrix4(part.matrixWorld);
    const colors = new Float32Array(geometry.attributes.position.count*3);
    for (let i=0; i<colors.length; i+=3) part.material.color.toArray(colors,i);
    geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
    parts.push(geometry);
  });
  const army = new THREE.InstancedMesh(mergeGeometries(parts),new THREE.MeshBasicMaterial({vertexColors:true}),15);
  army.frustumCulled = false;
  army.visible = false;
  world.add(army);
  const pose = new THREE.Object3D();
  const ripple = ring(world,1,.025,luminous(0xffc979));
  const burst = glow(world,0xa7ffff,1,0,1.6,-1);
  ripple.visible = burst.visible = false;
  return (camera,t) => {
    army.visible = t >= 0 && t < 29.55;
    ripple.visible = burst.visible = t >= 27.9 && t < 30.6;
    if (!army.visible && !burst.visible) return;
    const span = Math.tan(camera.fov*Math.PI/360) * camera.aspect;
    for (let i=0; i<army.count; i++) {
      const row = Math.floor(i/5);
      const lane = i%5-2;
      const arrive = smoothstep(t-i*.16,0,1.1);
      const vanish = smoothstep(t-row*.29-Math.abs(lane)*.13,27.98,28.76);
      const distance = 9 + row*1.65 - arrive*2.5 - Math.min(t,4)*.46 + vanish*5;
      pose.position.set(camera.position.x+lane*distance*span*.37,
        .26+row*.92+.17*Math.sin(t*3+i)+vanish*2,camera.position.z-distance);
      pose.rotation.y = -lane*.19 + vanish*7;
      pose.scale.setScalar(arrive*(1-vanish)*Math.min(.94,span*2.3));
      pose.updateMatrix();
      army.setMatrixAt(i,pose.matrix);
    }
    army.instanceMatrix.needsUpdate = true;
    ripple.position.set(camera.position.x,1.6,-.7);
    burst.position.copy(ripple.position);
    ripple.scale.setScalar(Math.max(.01,(t-27.9)*5));
    burst.scale.setScalar(14*smoothstep(t,27.9,28.85)*(1-smoothstep(t,28.85,30.6)));
  };
}

export function gigEffects(scene,world,camera,model) {
  const insert = cutaways(scene,camera);
  const decks = turntables(world);
  const army = reinforcements(world,model);
  const focus = new THREE.Vector3();
  const portals = rescuePortals(world,camera);
  function finale(t,dt,stage) {
    const fighting = t < 4.88 || t >= 23.55;
    army(camera,fighting ? t : -1);
    portals(t,dt,stage);
    if (t >= 4.88 && t < 6.92) insert('together',t-4.88);
    else if (t >= 12.65 && t < 13.53) insert('wink',t-12.65);
    else if (t >= 21.2 && t < 23.55) insert('tear',t-21.2);
    else insert(null);
    const united = smoothstep(t,27,28.1);
    focus.set(camera.position.x+Math.sin(t*4)*.9*(1-united),1.72,-1);
    decks(camera,t-23.55,t>=24.43 && t<29.46 ? focus : null,united);
  }
  function reset() {
    insert(null);
    portals(-1);
    army(camera,-1);
    decks(camera,-1);
  }
  return { insert, finale, reset };
}
