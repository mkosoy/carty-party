import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// The wagon faces -Z. Keep its wheelbase inside the existing lane hitbox.
export function holidayWagon(color = 0xb51618) {
  const car = new THREE.Group();
  const paint = new THREE.MeshPhysicalMaterial({
    color, roughness: .28, metalness: .35, clearcoat: .85,
  });
  const glass = new THREE.MeshStandardMaterial({ color: 0x162235, metalness: .54, roughness: .12 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xeeeeec, roughness: .24, metalness: .85 });
  const tire = new THREE.MeshStandardMaterial({ color: 0x191820 });
  const red = new THREE.MeshStandardMaterial({ color: 0x801010, emissive: 0xff0801, emissiveIntensity: 3 });
  const head = new THREE.MeshBasicMaterial({ color: 0xfff2d2 });
  const wheels = [];
  const panels = new Map();
  function addPart(mesh) {
    const batch = panels.get(mesh.material) || [];
    batch.push(mesh);
    panels.set(mesh.material, batch);
    return mesh;
  }
  function panel(material, x, y, z, w, h, d, radius = .02) {
    const geometry = radius ? new RoundedBoxGeometry(w, h, d, 1, radius) : new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    return addPart(mesh);
  }
  panel(paint, 0, .62, 0, 1.87, .6, 4.2, .12);
  panel(chrome, 0, .4, 0, 1.92, .12, 4.32, .05);
  panel(tire, 0, .42, 0, 1.935, .04, 4.34);
  panel(chrome, 0, .897, .47, 1.81, .045, 3.08);
  panel(glass, 0, 1.13, .57, 1.74, .49, 2.84, .09);
  panel(glass, 0, 1.12, -.92, 1.69, .68, .09).rotation.x = .73;
  panel(paint, 0, 1.395, .62, 1.8, .12, 2.66, .06);
  panel(chrome, 0, .69, 2.11, 1.74, .026, .03);
  panel(chrome, 0, 1.49, 1.5, 1.35, .042, .045);
  panel(chrome, 0, 1.49, -.3, 1.35, .042, .045);
  panel(tire, 0, .61, -2.1, .8, .24, .05);
  for (let i = -1; i <= 1; i++) panel(chrome, 0, .61 + i * .07, -2.13, .78, .022, .015, 0);
  // A strapped evergreen on the roof rack, with a sawn trunk at the hatch.
  const needles = new THREE.MeshStandardMaterial({ color: 0x146042, roughness: .82 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, 2.22, 10), new THREE.MeshLambertMaterial({ color: 0xb37846 }));
  trunk.rotation.x = Math.PI / 2;
  trunk.position.set(0, 1.86, .59);
  addPart(trunk);
  for (let i = 0; i < 5; i++) {
    const tier = new THREE.Mesh(new THREE.ConeGeometry(.25 + i * .068, 1.04, 13), needles);
    tier.rotation.x = -Math.PI / 2;
    tier.position.set(0, 1.86, -.52 + i * .35);
    tier.scale.z = .69;
    addPart(tier);
  }
  for (const z of [.12, .96]) {
    const strap = new THREE.Mesh(new THREE.TorusGeometry(z < .5 ? .39 : .53, .026, 6, 24), red);
    strap.position.set(0, 1.85, z);
    strap.scale.y = z < .5 ? .92 : .74;
    addPart(strap);
  }
  const spokes = mergeGeometries([0, 1, 2].map(i =>
    new THREE.BoxGeometry(.248, .34, .025).rotateX(i * Math.PI / 3)));
  for (const side of [-1, 1]) {
    for (const z of [-.12, .84]) panel(chrome, side * .94, .8, z, .024, .04, .2, 0);
    panel(tire, side * .94, .55, 0, .022, .047, 2.08, 0);

    panel(chrome, side * .68, 1.49, .61, .05, .09, 2.05);
    panel(paint, side * .85, 1.14, -.91, .075, .69, .07).rotation.x = .73;
    panel(paint, side * .85, 1.14, 1.89, .075, .54, .19).rotation.x = -.22;
    for (const z of [.05, 1]) panel(paint, side * .87, 1.13, z, .044, .5, .07);
    panel(paint, side, 1, -.56, .2, .11, .14, .04);
    panel(head, side * .63, .68, -2.09, .38, .16, .04);
    panel(chrome, side * .68, .675, 2.1, .38, .26, .045);
    for (const y of [.625, .725]) panel(red, side * .68, y, 2.13, .33, .08, .03);
    for (const z of [-1.4, 1.4]) {
      // The circular tire and rims are rotationally symmetric. Only the
      // spokes need a moving transform, so the rest batch with the body.
      for (const [radius, width, material] of [[.34, .22, tire], [.22, .235, chrome], [.17, .24, glass], [.08, .25, chrome]]) {
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 24), material);
        rim.position.set(side * .88, .385, z);
        rim.rotation.z = Math.PI / 2;
        addPart(rim);
      }
      const wheel = new THREE.Mesh(spokes, chrome);
      wheel.position.set(side * .88, .385, z);
      car.add(wheel);
      wheels.push(wheel);
    }
  }
  const plate = document.createElement('canvas');
  plate.width = 256;
  plate.height = 96;
  const ctx = plate.getContext('2d');
  ctx.fillStyle = '#fff8df';
  ctx.fillRect(0, 0, 256, 96);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9a271b';
  ctx.font = 'italic bold 26px Georgia';
  ctx.fillText('Maryland', 128, 26);
  ctx.fillStyle = '#1d2437';
  ctx.font = 'bold 54px Arial';
  ctx.fillText('MOCO', 128, 80);
  const map = new THREE.CanvasTexture(plate);
  map.colorSpace = THREE.SRGBColorSpace;
  const license = new THREE.Mesh(new THREE.PlaneGeometry(.54, .2), new THREE.MeshBasicMaterial({ map }));
  license.position.set(0, .66, 2.15);
  car.add(license);
  for (const [material, meshes] of panels) {
    const shapes = meshes.map(mesh => {
      mesh.updateMatrix();
      const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry;
      return geometry.applyMatrix4(mesh.matrix);
    });
    const shell = new THREE.Mesh(mergeGeometries(shapes), material);
    shell.castShadow = material === paint || material === needles;
    car.add(shell);
  }
  panels.clear();
  // A soft chassis shadow for phones without shadow maps.
  const shadow = document.createElement('canvas');
  shadow.width = shadow.height = 64;
  const brush = shadow.getContext('2d');
  const fade = brush.createRadialGradient(32, 32, 13, 32, 32, 32);
  fade.addColorStop(0, '#080e18d0');
  fade.addColorStop(1, '#080e1800');
  brush.fillStyle = fade;
  brush.fillRect(0, 0, 64, 64);
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(2.85, 5.45),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shadow), transparent: true, depthWrite: false }));
  shade.rotation.x = -Math.PI / 2;
  shade.position.y = .085;
  car.add(shade);
  return {
    car,
    roll(distance) {
      for (const wheel of wheels) wheel.rotation.x -= distance / .34;
    },
  };
}
