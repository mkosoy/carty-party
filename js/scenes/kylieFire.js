import * as THREE from 'three';
import { surface } from '../engine/finish.js';
import { hearth as fireplace } from './kylieHome.js';

// Two overlapping sheets of rising noise inside the grate. The bases stay
// attached to the coals while the flame tips break up in the updraft.
function flameSheet() {
  return new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,side:THREE.DoubleSide,
    uniforms:{time:{value:0},heat:{value:0}},
    vertexShader:`
      varying vec2 vUv;
      void main() {
        vUv=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 vUv;
      uniform float time,heat;
      float hash(vec2 p) {
        vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float noise(vec2 p) {
        vec2 i=floor(p), f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                   mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main() {
        float y=vUv.y;
        float x=vUv.x*2.-1.;
        float drift=noise(vec2(x*3.,y*4.-time*2.));
        vec2 p=vec2(x*7.+(drift-.5)*y*3.,y*3.-time*3.6);
        float field=noise(p)*.58+noise(p*2.1)*.32+noise(p*4.2)*.10;
        float core=field+.24-y/(.44+.5*heat)-.68*x*x;
        float alpha=smoothstep(.02,.23,core)*smoothstep(0.,.1,y)*(1.-smoothstep(.78,1.,y));
        vec3 color=mix(vec3(1.7,.055,.004),vec3(4.,.85,.035),smoothstep(.1,.37,core));
        color=mix(color,vec3(6.,3.,.6),smoothstep(.36,.7,core));
        gl_FragColor=vec4(color,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

// Preview and flight sample the same ballistic curve. The log reaches the
// opening after half a second, so leading the moving sparks earns a bonus.
export function logToss(room,hero,{camera,input,readout,finish,chime}) {
  const hearth=new THREE.Group();
  hearth.position.set(fireplace.x,0,fireplace.z);
  hearth.rotation.y=-Math.PI/2;
  room.add(hearth);
  function add(parent,geometry,material,x=0,y=0,z=0) {
    const m=new THREE.Mesh(geometry,material);
    parent.add(m);
    m.position.set(x,y,z);
    return m;
  }
  const bark=new THREE.MeshStandardMaterial({map:surface('bark',1,1)});
  const cut=new THREE.MeshStandardMaterial({color:0xeeb473});
  function log(parent) {
    const group=new THREE.Group();
    parent.add(group);
    add(group,new THREE.CylinderGeometry(.113,.11,.72,13),bark).rotation.z=Math.PI/2;
    for(const sign of [-1,1]) add(group,new THREE.CylinderGeometry(.095,.095,.012,13),cut,.36*sign).rotation.z=Math.PI/2;
    return group;
  }
  const bundle=new THREE.Group();
  hero.group.add(bundle);
  bundle.scale.setScalar(.78);
  bundle.position.set(.17,1.02,-.27);
  bundle.visible=false;
  const pile=[];
  for(let i=0;i<3;i++) {
    log(bundle).position.y=.21*(i-1);
    const piece=log(hearth);
    piece.position.set((i-1)*.27,.42+.07*i,-.17);
    piece.rotation.y=(i-1)*.56;
    pile.push(piece);
  }
  const shot=log(hearth);
  const guides=new THREE.Group();
  hearth.add(guides);
  const gold=new THREE.MeshBasicMaterial({color:new THREE.Color(3,1.34,.16)});
  const white=new THREE.MeshBasicMaterial({color:0xfffced});
  const bonus=add(guides,new THREE.TorusGeometry(.171,.022,7,36),gold);
  const cross=add(guides,new THREE.TorusGeometry(.061,.012,5,24),white);
  const path=Array.from({length:12},()=>add(guides,new THREE.SphereGeometry(.018,7,6),white));
  const fire=new THREE.Group();
  hearth.add(fire);
  const back=flameSheet(),front=flameSheet();
  add(fire,new THREE.PlaneGeometry(1.89,1.06),back,0,.89,-.32);
  add(fire,new THREE.PlaneGeometry(1.67,.77),front,0,.75,-.03);
  const embers=Array.from({length:24},()=>add(fire,new THREE.OctahedronGeometry(.014),gold));
  const light=new THREE.PointLight(0xff7d24,0,5);
  light.position.set(0,.81,.49);
  fire.add(light);
  const ray=new THREE.Raycaster();
  const aim=new THREE.Vector3();
  const plane=new THREE.Plane().setFromNormalAndCoplanarPoint(
    new THREE.Vector3(-1,0,0),hearth.position);
  let landed=false;
  let age=0,flight=0,hits=0,tries=0,score=0,lit=false,playing=false,feedback='';
  const duration=.54;
  function trajectory(point,t) {
    const u=t/duration;
    point.set(aim.x*u,.91+(aim.y-.91)*u+4.9*t*(duration-t),1.68*(1-u));
  }
  function pointer(event) {
    if (flight) return;
    ray.setFromCamera({x:event.clientX/innerWidth*2-1,y:1-event.clientY/innerHeight*2},camera);
    if(!ray.ray.intersectPlane(plane,aim)) return;
    hearth.worldToLocal(aim);
    aim.z=0;
  }
  function toss() {
    if (flight) return;
    flight=.001;
    tries++;
    guides.visible=false;
    chime(250);
  }
  function land() {
    landed=Math.abs(aim.x)<.74 && aim.y>.34 && aim.y<1.32;
    const perfect=aim.distanceTo(bonus.position)<.22;
    if(landed) {
      hits++;
      score+=perfect?250:100;
      feedback=perfect?'Bullseye +250':'In the grate +100';
      chime(perfect?988:659);
    } else {
      feedback=aim.y>=1.32?'Too high':aim.y<=.34?'Too low':'Wide of the grate';
      chime(128);
    }
  }
  function animate(dt) {
    age+=dt;
    const level=playing?hits:lit?3:0;
    pile.forEach((m,i)=>m.visible=i<level);
    fire.visible=level>0;
    if (!fire.visible) return;
    light.intensity=level*(1.85+.32*Math.sin(age*17)+.31*Math.cos(age*7));
    back.uniforms.heat.value=front.uniforms.heat.value=level/3;
    back.uniforms.time.value=age;
    front.uniforms.time.value=age*1.19+31;
    embers.forEach((m,i)=>{
      const t=(age*(.6+i*.008)+i*.134)%1;
      m.position.set(.54*Math.sin(i*7+t),.48+t*1.09,Math.cos(i)*.12);
      m.scale.setScalar((1-t)*1.5);
    });
  }
  function update(dt) {
    const distance=Math.max(3.92,1.57/(camera.aspect*Math.tan(camera.fov*Math.PI/360)));
    camera.position.set(fireplace.x-Math.min(distance,5.12),1.65,fireplace.z);
    camera.lookAt(fireplace.x,1.27,fireplace.z);
    bonus.position.set(Math.sin(age*(1.5+.39*hits))*.56,.87+.23*Math.cos(age*2.1),0);
    if(flight) {
      const before=flight;
      flight+=dt;
      trajectory(shot.position,Math.min(duration,flight));
      shot.rotation.z=flight*5.8;
      if (before<duration && flight>=duration) land();
      if (flight>duration) {
        const bounce=flight-duration;
        shot.position.y=Math.max(.33,aim.y-bounce*2.6);
        shot.position.z=bounce*(landed?-1:3);
      }
      if (flight>duration+.24) {
        flight=0;
        if (hits===3 || tries===5) {
          lit ||= hits===3;
          shot.visible=false;
          finish(hits===3,score,hits===3?'The fire’s going!':'Out of logs');
          return;
        }
      }
    } else {
      const keys=input.keys;
      aim.x+=dt*1.4*(Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')));
      aim.y+=dt*1.4*(Number(keys.has('ArrowUp'))-Number(keys.has('ArrowDown')));
      aim.x=THREE.MathUtils.clamp(aim.x,-1.47,1.47);
      aim.y=THREE.MathUtils.clamp(aim.y,.13,1.84);
      guides.visible=true;
      trajectory(shot.position,0);
      shot.rotation.z=.06*Math.sin(age*2);
      cross.position.copy(aim);
      path.forEach((dot,i)=>trajectory(dot.position,duration*(i+1)/13));
    }
    readout(hits+' / 3 in  ·  '+(5-tries)+' left  ·  '+score,feedback);
  }
  function stop() {
    guides.visible=shot.visible=playing=false;
    flight=0;
  }
  stop();
  animate(0);
  return {
    bundle,animate,update,stop,
    start() {
      hits=tries=score=flight=0;
      feedback='Lead the gold ring for a bonus';
      aim.set(0,.87,0);
      shot.visible=guides.visible=playing=true;
    },
    pointer,release:toss,
    key(code) { if(code==='Space'||code==='Enter') toss(); },
  };
}
