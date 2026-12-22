import * as THREE from 'three';

// Render the game on Gavin's monitor itself. Simulation coordinates stay
// in display pixels through orientation changes and adaptive resolution.
export function sledRun(room,{camera,finish,readout,chime}) {
  const display=document.createElement('canvas');
  display.width=640;
  display.height=384;
  const ctx=display.getContext('2d');
  const texture=new THREE.CanvasTexture(display);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.generateMipmaps=false;
  texture.minFilter=THREE.LinearFilter;
  const monitor=new THREE.Mesh(new THREE.PlaneGeometry(2.2,1.32),new THREE.MeshBasicMaterial({map:texture}));
  monitor.position.set(5.36,1.83,-6.012);
  room.add(monitor);
  const night=ctx.createLinearGradient(0,0,0,384);
  night.addColorStop(0,'#111337');
  night.addColorStop(.64,'#416298');
  night.addColorStop(1,'#dd92ac');
  let distance=0, height=0, velocity=0, score=0, lives=3, time=0, started=false, flash=0, obstacles=[];
  function rect(x,y,w,h,color) {
    ctx.fillStyle=color;
    ctx.fillRect(Math.floor(x),Math.floor(y),w,h);
  }
  function text(words,x,y,size,color) {
    ctx.fillStyle=color;
    ctx.font='bold '+size+'px monospace';
    ctx.fillText(words,x,y);
  }
  function pine(x,y,scale,color) {
    for(let j=0;j<5;j++) rect(x-(j+1)*4*scale,y+(j-5)*9*scale,(j+1)*8*scale,10*scale,color);
  }
  function draw() {
    rect(0,0,640,384,night);
    ctx.fillStyle='#ffecb4';
    ctx.beginPath();
    ctx.arc(514,89,42,0,Math.PI*2);
    ctx.fill();
    for(let i=0;i<95;i++) rect((i*131+640-distance*.13%640)%640,(i*41+time*39)%282,3,3,'white');
    for(let j=0;j<3;j++) {
      for(let i=-1;i<18;i++) {
        const x=i*48-distance*(.09+j*.12)%48;
        pine(x,241+j*31,1.1+j*.27+.36*Math.cos(i*6+j),['#35416b','#233256','#162442'][j]);
      }
    }
    rect(0,302,640,82,'#aec8f0');
    rect(0,302,640,15,'#fff9ea');
    for(let i=0;i<13;i++) rect(i*55-distance%55,339+i%3*12,25,5,'#8aaadf');
    for(const p of obstacles) {
      const x=p.at-distance;
      if (p.done||x>700) continue;
      if (p.gift) {
        const y=194+6*Math.sin(time*4);
        rect(x-18,y-15,36,34,'#ff3a61');
        rect(x-22,y-17,44,8,'#ffa828');
        rect(x-4,y-23,8,42,'#ffe687');
        rect(x-12,y-26,24,6,'#ffe687');
      } else {
        pine(x,301,1.15,'#087164');
        for(let j=0;j<3;j++) rect(x-6-j*6,250+j*15,12+j*12,6,'#e4fbff');
      }
    }
    const y=301-height;
    rect(66,y-6,75,6,'#472339');
    rect(136,y-12,14,6,'#472339');
    rect(70,y-15,67,9,'#ffb444');
    rect(88,y-45,28,30,'#ef3357');
    rect(90,y-66,27,23,'#ffd490');
    rect(110,y-59,5,6,'#171c38');
    rect(84,y-71,34,10,'#ed2046');
    rect(80,y-76,24,8,'#ed2046');
    rect(74,y-77,9,9,'white');
    rect(75,y-43,44,6,'#fff7dc');
    rect(58,y-49,26,7,'#fff7dc');
    if(started) {
      text(String(score).padStart(4,'0'),22,42,32,'#fff8d6');
      for(let j=0;j<lives;j++) rect(514+j*34,23,24,15,'#ff6176');
    } else {
      text('SLED SPRINT',103,119,54,'#ffec92');
      text('GAVIN   600',216,171,30,'#fff9e7');
      text('TAP TO RACE',211,244,32,'#78f7db');
    }
    if(flash>0) rect(0,0,640,384,'rgba(255,45,72,.32)');
    texture.needsUpdate=true;
  }
  function jump() {
    if (!started) {
      started=true;
      return;
    }
    if(height===0) {
      velocity=500;
      chime(526);
    }
  }
  function start() {
    started=false;
    distance=height=velocity=score=time=flash=0;
    lives=3;
    let at=690;
    obstacles=Array.from({length:14},(_,i)=>{
      at+=i ? 345+Math.random()*154 : 0;
      return {at,gift:i%3!==0 && Math.random()<.46};
    });
    draw();
    readout('Sled Sprint · Beat 600','Gavin · “Winner gets the last slice of pie.”');
  }
  function update(dt) {
    const d=Math.max(1.18,1.18/camera.aspect)/Math.tan(camera.fov*Math.PI/360);
    camera.position.set(5.36,1.83+Math.max(0,d-1.9)*.71,-6.012+d);
    camera.lookAt(monitor.position);
    if(!started) return;
    time+=dt;
    flash-=dt;
    distance+=dt*(260+Math.min(145,time*11));
    height=Math.max(0,height+velocity*dt-512*dt*dt);
    velocity=height ? velocity-1024*dt : 0;
    for(const p of obstacles) {
      if (p.done) continue;
      const gap=p.at-distance-100;
      if(gap>40) break;
      if(!p.gift && gap>=-40 && height<47) {
        lives--;
        p.done=true;
        flash=.21;
        chime(128);
      } else if(p.gift && gap>=-40 && height>64) {
        score+=150;
        p.done=true;
        chime(988);
      } else if(gap < -40) {
        if (!p.gift) score+=100;
        p.done=true;
      }
    }
    draw();
    readout(score+' pts  ·  '+lives+' lives','Gavin’s best · 600');
    if (!lives || obstacles.at(-1).done) {
      finish(score>600,score,score>600?'Gavin owes you dessert!':'Gavin keeps the crown');
    }
  }
  start();
  return {start,update,release:jump,stop:start,
    key(code) { if(['Space','ArrowUp','Enter'].includes(code)) jump(); },
  };
}
