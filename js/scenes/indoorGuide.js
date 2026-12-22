// Shortest walkable route on a 25 cm grid. Rebuild only when the objective
// or floor changes. The guide looks ahead to the last visible waypoint.
export function indoorGuide(player, guide, left, right, north, south) {
  const width = Math.ceil((right-left)*4)+1;
  const length = width*(Math.ceil((south-north)*4)+1);
  const xAt = i => left+(i%width)/4;
  const zAt = i => north+Math.floor(i/width)/4;
  let previous, previousBounds, next;
  function route(x,z) {
    previous = {x,z};
    previousBounds = player.bounds;
    next = new Int32Array(length).fill(-1);
    let start = -1, best = Infinity;
    for (let i=0;i<length;i++) {
      const px=xAt(i), pz=zAt(i);
      if (player.collides(px,pz)) continue;
      next[i] = 0;
      const d = (px-x)**2+(pz-z)**2;
      if (d<best) { best=d; start=i; }
    }
    if (start<0) return;
    next[start]=start;
    const queue=[start];
    for (const i of queue) {
      for (const j of [i-width,i+width,i-1,i+1]) {
        if (next[j]!==0 || Math.abs(xAt(i)-xAt(j))>.3) continue;
        next[j]=i;
        queue.push(j);
      }
    }
  }
  let lastX, lastZ, lastTarget;
  return function steer(pos,x,z) {
    if (pos.x===lastX && pos.z===lastZ && previous?.x===x && previous.z===z
        && previousBounds===player.bounds && guide.target===lastTarget) return;
    lastX=pos.x;
    lastZ=pos.z;
    if (previousBounds!==player.bounds || previous?.x!==x || previous.z!==z) route(x,z);
    const center=Math.round((pos.z-north)*4)*width+Math.round((pos.x-left)*4);
    let index=-1, minDist=Infinity;
    for(let row=-1;row<=1;row++) for(let col=-1;col<=1;col++) {
      const i=center+row*width+col;
      if (!(next[i]>0)) continue;
      const dist=(xAt(i)-pos.x)**2+(zAt(i)-pos.z)**2;
      if (dist<minDist) {index=i; minDist=dist;}
    }
    let tx=x, tz=z;
    if (index>=0) {
      tx=xAt(index);
      tz=zAt(index);
      while (index!==next[index]) {
        const dest=next[index];
        const dx=xAt(dest)-pos.x, dz=zAt(dest)-pos.z;
        const steps=Math.ceil(Math.hypot(dx,dz)*6);
        if (steps>45) break;
        let blocked=false;
        for (let j=1;j<steps;j++) {
          if (player.collides(pos.x+dx*j/steps,pos.z+dz*j/steps)) {blocked=true; break;}
        }
        if (blocked) break;
        index=dest;
        tx=xAt(index);
        tz=zAt(index);
      }
    }
    if (guide.target?.x!==tx || guide.target?.z!==tz) guide.setTarget(tx,tz);
    lastTarget=guide.target;
  };
}
