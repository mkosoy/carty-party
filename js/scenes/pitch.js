import * as THREE from 'three';
import { surface } from '../engine/finish.js';
import { snowSprite } from '../engine/textures.js';

export const halfWidth = 2.25;
export const bar = 2.18;
export const radius = .175;

function photo(name) {
  const texture = new THREE.TextureLoader().load('assets/' + name + '.webp');
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function shadow(scene, width, depth) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth),
    new THREE.MeshBasicMaterial({ map: snowSprite(), color: 0x110906, transparent: true, depthWrite: false }));
  mesh.rotation.x = -Math.PI / 2;
  scene.add(mesh);
  return mesh;
}

function goal(scene) {
  const paint = new THREE.MeshStandardMaterial({ color: 0xfff9eb, metalness: .25, roughness: .42 });
  function tube(start, end, size) {
    const a = new THREE.Vector3(...start);
    const b = new THREE.Vector3(...end);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(size, size, a.distanceTo(b), 12), paint);
    mesh.position.lerpVectors(a, b, .5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize());
    scene.add(mesh);
  }
  tube([-halfWidth, bar, 0], [halfWidth, bar, 0], .05);
  for (const side of [-1, 1]) {
    const x = halfWidth * side;
    tube([x, 0, 0], [x, bar, 0], .05);
    tube([x, 0, 0], [x, 0, -1.2], .03);
    tube([x, bar, 0], [x, bar, -.5], .025);
    tube([x, bar, -.5], [x, 0, -1.2], .025);
    shadow(scene, .52, .32).position.set(x, .01, 0);
  }
  // A single draw call for the knotted mesh, including the two side returns.
  const lines = [];
  for (let i = 0; i <= 32; i++) {
    const x = halfWidth * (i / 16 - 1);
    lines.push(x, bar, 0, x, bar, -.5, x, bar, -.5, x, 0, -1.2);
  }
  for (let i = 0; i <= 15; i++) {
    const y = bar * i / 15;
    const z = -1.2 + .7 * i / 15;
    lines.push(-halfWidth, y, z, halfWidth, y, z);
    for (const x of [-halfWidth, halfWidth]) lines.push(x, y, z, x, y, 0);
  }
  for (const x of [-halfWidth, halfWidth]) {
    for (let i = 1; i < 6; i++) lines.push(x, 0, -.2 * i, x, bar, -.5 * i / 6);
  }
  const net = new THREE.BufferGeometry();
  net.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
  scene.add(new THREE.LineSegments(net, new THREE.LineBasicMaterial({
    color: 0xe6d6ae, transparent: true, opacity: .48, depthWrite: false,
  })));

  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(.025, 8, 6),
    new THREE.MeshBasicMaterial({ color: 0xffc95d, toneMapped: false }), 35);
  const matrix = new THREE.Matrix4();
  for (let i = 0; i < bulbs.count; i++) {
    const x = halfWidth * (i / 17 - 1);
    const y = bar + .055 - .032 * Math.sin(i * 1.8);
    bulbs.setMatrixAt(i, matrix.makeTranslation(x, y, .04));
  }
  scene.add(bulbs);
  return (target, force) => {
    const pos = net.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const depth = lines[3 * i + 2];
      const dx = pos.getX(i) - target.x;
      const dy = pos.getY(i) - target.y;
      pos.setZ(i, depth * (1 + force * Math.exp(-2 * (dx * dx + dy * dy))));
    }
    pos.needsUpdate = true;
  };
}

export function makePitch(scene) {
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: photo('yard'), toneMapped: false }));
  scene.add(backdrop);
  scene.background = new THREE.Color(0xffe1bb);
  const grass = new THREE.MeshStandardMaterial({
    map: surface('turf', 14, 7), normalMap: surface('turf', 14, 7, true),
    normalScale: new THREE.Vector2(.65, .65), roughness: 1, color: 0xa8a486,
  });
  const field = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), grass);
  field.rotation.x = -Math.PI / 2;
  field.receiveShadow = true;
  scene.add(field);
  // Chalk on the goal line, with longer dusk shadows behind the posts.
  const chalk = new THREE.Mesh(new THREE.PlaneGeometry(2 * halfWidth, .045),
    new THREE.MeshBasicMaterial({ color: 0xfff9de, transparent: true, opacity: .46 }));
  chalk.rotation.x = -Math.PI / 2;
  chalk.position.y = .006;
  scene.add(chalk);
  for (const side of [-1, 1]) {
    const streak = shadow(scene, .28, 4.5);
    streak.rotation.order = 'YXZ';
    streak.rotation.y = 1;
    streak.position.set(side * halfWidth + 1.4, .008, .9);
    streak.material.opacity = .48;
  }
  const sun = new THREE.DirectionalLight(0xffda97, 2);
  sun.position.set(-7, 4, -2);
  scene.add(sun, new THREE.HemisphereLight(0xfff3eb, 0xa98966, .95));

  const snow = new THREE.BufferGeometry();
  const flakes = new Float32Array(380 * 3);
  for (let i = 0; i < flakes.length; i += 3) {
    flakes[i] = (Math.random() - .5) * 18;
    flakes[i + 1] = Math.random() * 9;
    flakes[i + 2] = Math.random() * 14 - 7;
  }
  snow.setAttribute('position', new THREE.BufferAttribute(flakes, 3));
  scene.add(new THREE.Points(snow, new THREE.PointsMaterial({
    map: snowSprite(), color: 0xffefcc, size: .054, transparent: true, opacity: .8, depthWrite: false,
  })));

  // A subdivided portrait lets the hands reach and the torso lean independently
  // while the boots stay planted during the keeper's lateral weight shift.
  const shirt = new THREE.PlaneGeometry(1.92, 1.92, 36, 32);
  const rest = shirt.attributes.position.array.slice();
  const keeper = new THREE.Mesh(shirt, new THREE.MeshBasicMaterial({
    map: photo('santa'), transparent: true, alphaTest: .24, toneMapped: false,
  }));
  const feet = shadow(scene, 2.4, .85);
  const ballMap = photo('ball');
  const ball = new THREE.Mesh(new THREE.SphereGeometry(radius, 64, 48),
    new THREE.MeshStandardMaterial({ map: ballMap, bumpMap: ballMap, bumpScale: .004, roughness: .51 }));
  const spot = shadow(scene, .64, .44);
  scene.add(keeper, ball);

  return {
    ball,
    flexNet: goal(scene),
    frame(width, height) {
      backdrop.scale.set(width, height, 1);
      backdrop.position.set(0, 1.05 + height * .107, -9);
    },
    animate(dt, time, x, lean, lift) {
      keeper.position.set(x, .9 + lift, .2);
      const pose = shirt.attributes.position;
      const swing = Math.sin(time * 4.4) * .11;
      const stride = Math.sin(time * 12) * .11;
      for (let i = 0; i < pose.count; i++) {
        const u = rest[3 * i];
        const v = rest[3 * i + 1];
        const reach = Math.max(0, Math.abs(u) - .28);
        const weight = (v + .9) / 1.8;
        const foot = Math.max(0, -v) * Math.sign(u);
        const step = stride * foot;
        pose.setXYZ(i, u + lean * weight + step,
          v + weight * swing * .3 + reach * (swing - .28 + u * lean) + Math.max(0, step),
          reach * .3);
      }
      pose.needsUpdate = true;
      feet.position.set(x, .01, .29);
      feet.material.opacity = .92 - lift;
      const altitude = Math.max(0, ball.position.y - radius);
      spot.position.set(ball.position.x + .06 + altitude * .55, .012, ball.position.z + .05);
      spot.material.opacity = .96 / (1 + altitude * 3);
      spot.scale.setScalar(1 + altitude * 1.2);
      for (let i = 1; i < flakes.length; i += 3) {
        flakes[i] -= dt * (.27 + (i % 7) * .062);
        flakes[i - 1] += dt * .19 * Math.sin(time + i);
        if (flakes[i] < 0) flakes[i] += 9;
      }
      snow.attributes.position.needsUpdate = true;
    },
  };
}
