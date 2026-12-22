import * as THREE from 'three';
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
  function panel(material, x, y, z, w, h, d, radius = .02) {
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, radius), material);
    mesh.position.set(x, y, z);
    car.add(mesh);
    return mesh;
  }
  panel(paint, 0, .62, 0, 1.87, .6, 4.2, .12).castShadow = true;
  panel(chrome, 0, .4, 0, 1.92, .12, 4.32, .05);
  panel(tire, 0, .42, 0, 1.935, .04, 4.34);
  panel(chrome, 0, .897, .47, 1.81, .045, 3.08);
  panel(glass, 0, 1.13, .57, 1.74, .49, 2.84, .09);
  panel(glass, 0, 1.12, -.92, 1.69, .68, .09).rotation.x = .73;
  panel(paint, 0, 1.395, .62, 1.8, .12, 2.66, .06);
  panel(chrome, 0, .69, 2.11, 1.74, .026, .03);
  panel(chrome, 0, 1.49, 1.5, 1.35, .042, .045);
  panel(chrome, 0, 1.49, -.3, 1.35, .042, .045);
  for (const side of [-1, 1]) {
    panel(chrome, side * .68, 1.49, .61, .05, .09, 2.05);
    panel(paint, side * .85, 1.14, -.91, .075, .69, .07).rotation.x = .73;
    panel(paint, side * .85, 1.14, 1.89, .075, .54, .19).rotation.x = -.22;
    for (const z of [.05, 1]) panel(paint, side * .87, 1.13, z, .044, .5, .07);
    panel(paint, side, 1, -.56, .2, .11, .14, .04);
    panel(head, side * .63, .68, -2.09, .38, .16, .04);
    panel(chrome, side * .68, .675, 2.1, .38, .26, .045);
    for (const y of [.625, .725]) panel(red, side * .68, y, 2.13, .33, .08, .03);
    for (const z of [-1.4, 1.4]) {
      const wheel = new THREE.Group();
      wheel.position.set(side * .88, .385, z);
      car.add(wheel);
      for (const [radius, width, material] of [[.34, .22, tire], [.22, .235, chrome], [.17, .24, glass], [.1, .25, chrome]]) {
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 24), material);
        rim.rotation.z = Math.PI / 2;
        wheel.add(rim);
      }
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(.25, .37, .026), chrome);
      wheel.add(spoke);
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
  panel(new THREE.MeshBasicMaterial({ map }), 0, .66, 2.14, .54, .2, .02);
  // A soft chassis shadow for phones without shadow maps.
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(1.94, 4.24),
    new THREE.MeshBasicMaterial({ color: 0x050810, transparent: true, opacity: .58, depthWrite: false }));
  shade.rotation.x = -Math.PI / 2;
  shade.position.y = .065;
  car.add(shade);
  return {
    car,
    roll(distance) {
      for (const wheel of wheels) wheel.rotation.x -= distance / .34;
    },
  };
}
