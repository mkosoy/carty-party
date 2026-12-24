import * as THREE from 'three';
import { interior } from './interiors.js';

export function familyDog(room) {
  const dog=new THREE.Group();
  room.add(dog);
  const cream=0xffe4be, caramel=0xd8a776, nose=0x271b18;
  function joint(parent,x,y,z) {
    const group=new THREE.Group();
    group.position.set(x,y,z);
    parent.add(group);
    return group;
  }
  function curls(k,x,y,z,r,n,color) {
    for(let i=0;i<n;i++) {
      const v=1-2*(i+.5)/n, radius=r*Math.sqrt(1-v*v);
      k.oval(x+radius*Math.sin(i*2.4),y+r*v,z+radius*Math.cos(i*2.4),.086,.085,.087,color);
    }
  }
  const body=interior(dog,[]);
  body.oval(0,.37,0,.31,.34,.68,cream);
  body.oval(0,.47,.22,.28,.36,.27,cream);
  body.cyl(0,.57,.23,.143,.054,0x364a42);
  body.oval(0,.529,.375,.05,.065,.025,body.brass);
  body.bake();
  const head=joint(dog,0,.67,.25);
  const face=interior(head,[]);
  face.oval(0,0,.04,.36,.37,.34,cream);
  curls(face,0,.073,.028,.142,57,cream);
  for(const sign of [-1,1]) {
    face.oval(sign*.17,-.05,.01,.122,.284,.17,caramel);
    curls(face,sign*.17,-.13,.01,.058,12,caramel);
    face.oval(sign*.076,.017,.194,.047,.054,.03,nose);
    face.oval(sign*.076,.028,.21,.012,.012,.012,face.ivory);
  }
  face.oval(0,-.06,.2,.21,.145,.21,cream);
  face.oval(0,-.038,.29,.084,.066,.058,nose);
  face.oval(0,-.143,.235,.071,.075,.04,0xe99087);
  face.bake();
  const tail=joint(dog,0,.4,-.27);
  const plume=interior(tail,[]);
  plume.rail([0,0,0],[0,.19,-.19],.04,cream);
  curls(plume,0,.21,-.2,.086,24,cream);
  plume.bake();
  const paws=[];
  for(const side of [-1,1]) for(const end of [-1,1]) {
    const leg=joint(dog,.093*side,.33,.216*end);
    const paw=interior(leg,[]);
    paw.cyl(0,-.145,0,.065,.276,cream,.045);
    paw.oval(0,-.285,.027,.123,.093,.167,cream);
    paw.bake();
    paws.push({leg,phase:side*end});
  }
  dog.position.set(-3.69,0,-1.92);
  let stride=0, direction=-1, happy=0;
  return {
    dog,
    get petTime() {return Math.max(0,happy-1.3);},
    pet() { happy=2.5; },
    update(dt,time,player) {
      // Step aside along the edge of the rug when someone walks through.
      const separation=player.x-dog.position.x;
      if(Math.abs(player.z-dog.position.z)<.65 && Math.abs(separation)<.74) {
        dog.position.x=THREE.MathUtils.clamp(player.x-Math.sign(separation || 1)*.74,-7.15,-3);
        if(Math.abs(dog.position.x-player.x)<.65) dog.position.x=player.x+Math.sign(separation || 1)*.74;
      }
      const dx=player.x-dog.position.x,dz=player.z-dog.position.z;
      const nearby=Math.hypot(dx,dz)<2.15;
      happy=Math.max(0,happy-dt);
      if(dog.position.x<-6.92) direction=1;
      if(dog.position.x>-3.43) direction=-1;
      const yaw=nearby?Math.atan2(dx,dz):direction*Math.PI/2;
      const turn=yaw-dog.rotation.y;
      dog.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*7);
      const walking=!nearby && Math.cos(turn)>.96;
      if(walking) {
        dog.position.x+=direction*dt*.65;
        stride+=dt*9;
      }
      for(const {leg,phase} of paws) leg.rotation.x=walking?phase*Math.sin(stride)*.29:0;
      dog.position.y=happy?.1*Math.abs(Math.sin(time*7)):0;
      head.rotation.z=.16*Math.sin(time*2);
      head.rotation.x=nearby?-.29:.033*Math.sin(time*5);
      tail.rotation.y=.83*Math.sin(time*(happy?24:nearby?14:6));
    },
  };
}
