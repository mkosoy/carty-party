// Route gold arrows through the openings instead of pointing through walls.
export function houseRoute(player, target, waypoints, inFlight) {
  const points = waypoints.map(([x,z])=>({x,z}));
  function clear(a,b) {
    const steps = Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.18);
    let prevX=a.x,prevZ=a.z;
    for(let i=1;i<=steps;i++) {
      const x=a.x+(b.x-a.x)*i/steps, z=a.z+(b.z-a.z)*i/steps;
      // Keyboard steering can take either axis first at a door jamb.
      if(inFlight(x,z) || player.collides(x,z) ||
         player.collides(x,prevZ) || player.collides(prevX,z)) return false;
      prevX=x;
      prevZ=z;
    }
    return true;
  }
  const distance = (a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
  const visited = [target];
  const cost = new Map([[target,0]]);
  while(visited.length) {
    visited.sort((a,b)=>cost.get(b)-cost.get(a));
    const next = visited.pop();
    for(const p of points) {
      const candidate = cost.get(next)+distance(next,p);
      if(candidate < (cost.get(p) ?? Infinity) && clear(p,next)) {
        cost.set(p,candidate);
        visited.push(p);
      }
    }
  }
  return pos => {
    if (clear(pos,target)) return target;
    let nearest=target, best=Infinity;
    for(const [p,remaining] of cost) {
      const score=remaining+distance(pos,p);
      if(score < best && clear(pos,p)) {
        nearest=p;
        best=score;
      }
    }
    return nearest;
  };
}
