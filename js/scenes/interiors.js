import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { surface } from '../engine/finish.js';
import { carpet, fabricWeave } from '../engine/textures.js';

// All coordinates are floor-local. Bake the static fittings by material so
// chair spindles, paneled doors and moldings don't each cost a draw call.
export function interior(group, bounds) {
  const colors = new Map();
  const material = value => {
    if (value.isMaterial) return value;
    if (!colors.has(value)) colors.set(value, new THREE.MeshStandardMaterial({ color: value }));
    return colors.get(value);
  };
  const wood = new THREE.MeshStandardMaterial({ map: surface('wood_floor', 2, 2), color: 0xaa694d, roughness: .42 });
  const ivory = 0xfff8ec;
  const brass = new THREE.MeshStandardMaterial({ color: 0xe1ac60, metalness: .72, roughness: .29 });
  const linen = new THREE.MeshStandardMaterial({ map: fabricWeave(3,3), color: 0xfff8eb });
  const pile = new THREE.MeshStandardMaterial({ map: carpet('#dbcdb9',12,16) });
  const glow = new THREE.MeshBasicMaterial({color: 0xffe4b0});
  const staticGroup = new THREE.Group();
  group.add(staticGroup);
  let base = 0;
  function mesh(geometry, finish, x, y, z) {
    const obj = new THREE.Mesh(geometry,material(finish));
    obj.position.set(x,base+y,z);
    staticGroup.add(obj);
    return obj;
  }
  function box(x,y,z,w,h,d,m,radius=0) {
    return mesh(radius ? new RoundedBoxGeometry(w,h,d,window.__lowPower ? 1 : 2,radius) : new THREE.BoxGeometry(w,h,d),m,x,y,z);
  }
  function panel(x,y,z,w,h,m) {
    return mesh(new THREE.PlaneGeometry(w,h),m,x,y,z);
  }
  function oval(x,y,z,w,h,d,m) {
    const obj = mesh(new THREE.SphereGeometry(1,window.__lowPower ? 10 : 14,window.__lowPower ? 7 : 10),m,x,y,z);
    obj.scale.set(w/2,h/2,d/2);
    return obj;
  }
  function cyl(x,y,z,r,h,m,bottom=r) {
    return mesh(new THREE.CylinderGeometry(r,bottom,h,window.__lowPower ? 12 : 20),m,x,y,z);
  }
  function rail(a,b,r,m) {
    const delta = new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
    const rod = cyl((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,delta.length(),m);
    rod.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());
  }
  function block(x,z,w,d,tall=false,partition=false) {
    bounds.push({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2,tall,partition});
  }
  function wall(x,z,w,d,m=0xe5dfd4,h=3.45) {
    box(x,h/2,z,w,h,d,m);
    block(x,z,w,d,true,true);
    const dx = d>w ? .07 : 0, dz = w>=d ? .07 : 0;
    box(x,.095,z,w+dx,.19,d+dz,ivory);
    box(x,h-.12,z,w+2*dx,.15,d+2*dz,ivory);
    box(x,h-.23,z,w+dx,.07,d+dz,ivory);
  }
  // Each gap gets a continuous lintel and casing on both sides.
  function partition(axis,at,start,end,gaps=[],paint) {
    const alongX = axis==='x';
    const place = (p,y,len,h,t,m) => alongX ? box(p,y,at,len,h,t,m) : box(at,y,p,t,h,len,m);
    function segment(a,b) {
      if (b<=a) return;
      if (alongX) wall((a+b)/2,at,b-a,.16,paint);
      else wall(at,(a+b)/2,.16,b-a,paint);
    }
    let cursor = start;
    for (const [a,b] of gaps) {
      segment(cursor,a);
      place((a+b)/2,3.1,b-a,.7,.16,paint ?? 0xe5dfd4);
      place((a+b)/2,2.79,b-a+.22,.14,.24,ivory);
      for (const p of [a,b]) place(p,1.36,.12,2.72,.24,ivory);
      cursor=b;
    }
    segment(cursor,end);
  }
  function lamp(x,z,y) {
    cyl(x,y+.03,z,.155,.06,brass);
    oval(x,y+.31,z,.31,.53,.31,brass);
    cyl(x,y+.69,z,.19,.38,glow,.36);
    cyl(x,y+.5,z,.365,.018,brass);
  }
  function fixture(x,z,y=3.32) {
    cyl(x,y,z,.34,.08,brass);
    oval(x,y-.06,z,.57,.26,.57,glow);
    const point = new THREE.PointLight(0xffddb4,8,6);
    point.position.set(x,base+y-.34,z);
    group.add(point);
  }
  function picture(x,y,z,w,h,src,angle=0) {
    const tex = new THREE.TextureLoader().load('assets/'+src);
    tex.colorSpace = THREE.SRGBColorSpace;
    box(x,y,z,w+.14,h+.14,.08,brass).rotation.y=angle;
    const image = new THREE.MeshBasicMaterial({map:tex});
    mesh(new THREE.PlaneGeometry(w,h),image,x+.05*Math.sin(angle),y,z+.05*Math.cos(angle)).rotation.y=angle;
  }
  function bed(x,z,color,dir=1) {
    block(x,z,2.48,3.1);
    box(x,.28,z,2.4,.5,3,wood,.07);
    box(x,.87,z-dir*1.48,2.48,1.6,.11,wood,.055);
    box(x,.66,z,2.42,.45,2.95,linen,.16);
    box(x,.72,z+dir*.4,2.5,.43,2.28,color,.16);
    box(x,.93,z-dir*.61,2.45,.13,.3,color,.064);
    for (const side of [-1,1]) {
      const sx = x+side*1.72;
      box(x+side*.55,1,z-dir*1.03,1,.29,.68,linen,.14).rotation.x=dir*.32;
      box(x+side*.45,1.18,z-dir*.94,.71,.59,.21,color,.1).rotation.x=-dir*.3;
      box(sx,.38,z-dir*1.07,.8,.76,.82,wood,.04);
      block(sx,z-dir*1.07,.8,.82);
      lamp(sx,z-dir*1.07,.76);
    }
  }
  function bath(x,z,dir=1,full=true) {
    box(x,.45,z,1.21,.9,.64,wood,.035);
    box(x,.94,z,1.28,.1,.7,ivory,.04);
    oval(x,1,z,.76,.04,.41,0xb1bfc0);
    cyl(x,1.12,z-dir*.22,.04,.28,brass);
    box(x,1.98,z-dir*.31,1.12,1.44,.07,brass);
    box(x,1.98,z-dir*.26,1,1.31,.04,0xbac9ce);
    block(x,z,1.26,.7);
    const wc=x+1.28;
    box(wc,.65,z-dir*.14,.65,.89,.32,ivory,.08);
    oval(wc,.36,z+dir*.28,.66,.65,.89,ivory);
    oval(wc,.69,z+dir*.28,.66,.08,.86,0xd4d7da);
    block(wc,z+dir*.19,.68,1.13);
    if (full) {
      box(x+.6,.34,z+dir*3.63,2.47,.65,1.1,ivory,.18);
      box(x+.6,.67,z+dir*3.63,2.1,.05,.84,0x9cb3bd,.02);
      block(x+.6,z+dir*3.63,2.47,1.1);
      rail([x-.6,2.65,z+dir*3.1],[x+1.8,2.65,z+dir*3.1],.023,brass);
      for(let i=0;i<10;i++) box(x+1+i*.08,1.57,z+dir*(3.11+.06*(i%2)),.1,2.1,.12,i%3 ? linen : 0xc19977,.04);
    }
  }
  function bake() {
    const batches = new Map();
    for(const part of staticGroup.children) {
      part.updateMatrix();
      const geometry = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry;
      geometry.applyMatrix4(part.matrix);
      if (!batches.has(part.material)) batches.set(part.material,[]);
      batches.get(part.material).push(geometry);
    }
    staticGroup.clear();
    for(const [finish,parts] of batches) {
      const batch = new THREE.Mesh(mergeGeometries(parts,false),finish);
      batch.receiveShadow = true;
      staticGroup.add(batch);
    }
  }
  return {box,panel,oval,cyl,rail,block,wall,partition,fixture,lamp,picture,bed,bath,bake,
    wood,ivory,brass,linen,pile,glow,elevation(y){base=y;}};
}

// Group rigid details within the same part of a floor. Keep animated
// subtrees intact, and let the renderer sort translucent pieces individually.
export function batchFittings(root, animated=[]) {
  const batches = new Map();
  root.updateWorldMatrix(true,true);
  const inverse = root.matrixWorld.clone().invert();
  function visit(part) {
    if (!part.visible || animated.includes(part)) return;
    for (const child of part.children) visit(child);
    const mat = part.material;
    if (!part.isMesh || part.children.length || mat?.transparent || mat?.vertexColors
        || !(mat?.isMeshLambertMaterial || mat?.isMeshBasicMaterial) || part.matrixWorld.determinant() <= 0) return;
    const {elements} = part.matrixWorld;
    // Keep repeated textured details on their own material. Plain finishes
    // can share a draw across colors by baking their linear tint per vertex.
    const tint = !mat.map && !mat.alphaMap && !mat.emissive?.getHex() && !mat.wireframe;
    const key = [tint ? mat.type : mat.uuid, mat.side, part.castShadow,
      Math.floor(elements[12]/9), Math.floor(elements[14]/9), !!part.geometry.index].join('/');
    if (!batches.has(key)) batches.set(key,{tint, parts:[]});
    batches.get(key).parts.push(part);
  }
  visit(root);
  const matrix = new THREE.Matrix4();
  for (const {parts,tint} of batches.values()) {
    if (parts.length < 2) continue;
    const merged = mergeGeometries(parts.map(part => {
      const geo = part.geometry.clone();
      geo.applyMatrix4(matrix.multiplyMatrices(inverse,part.matrixWorld));
      if (tint) {
        const colors = new Float32Array(geo.attributes.position.count * 3);
        for (let i=0; i<colors.length; i+=3) part.material.color.toArray(colors,i);
        geo.setAttribute('color', new THREE.BufferAttribute(colors,3));
      }
      return geo;
    }),false);
    if (!merged) continue;
    let material = parts[0].material;
    if (tint) {
      material = material.clone();
      material.color.set(0xffffff);
      material.vertexColors = true;
    }
    const batch = new THREE.Mesh(merged,material);
    batch.receiveShadow = true;
    batch.castShadow = parts[0].castShadow;
    root.add(batch);
    for (const part of parts) part.removeFromParent();
  }
}
