import * as THREE from 'three';

// The entry faces +Z. Partition openings use world coordinates so the visible
// casing, camera blocker and player collision all come from the same span.
export function buildCasa({ IN, ex, bounds, box, cyl, ball, oak, tile, panel, brick }) {
  const ivory = 0xeee9e0;
  const walnut = 0x523322;
  const brass = 0xba9048;
  const light = new THREE.MeshBasicMaterial({ color: 0xffdf9c });
  const white = 0xfffbef;
  const slate = new THREE.MeshLambertMaterial({ color: 0x424350 });
  const block = (l, r, n, s, tall = false) => bounds.push({minX:l, maxX:r, minZ:n, maxZ:s, tall});
  const rooms = [];
  function room(name, l, r, n, s, material = oak, height = 3.45, well = null) {
    const x = (l+r)/2, z = (n+s)/2;
    rooms.push({name,l,r,n,s,height});
    function floor(a,b,c,d) {
      box(b-a,.12,d-c,material,(a+b)/2,-.055,(c+d)/2,IN);
    }
    if (well) {
      const [cx,front,length] = well;
      const back=front-length;
      floor(l,cx-.76,n,s);
      floor(cx+.76,r,n,s);
      floor(cx-.76,cx+.76,n,back);
      floor(cx-.76,cx+.76,front,s);
      descendingStair(cx,front,length);
    } else {
      floor(l,r,n,s);
    }
    if (height < 5) box(r-l,.12,s-n,ivory,x,height,z,IN);
    const lamp = new THREE.PointLight(0xffe2bb, 11, 10);
    lamp.position.set(x, Math.min(3, height-.4), z);
    IN.add(lamp);
    if (height < 4) {
      for (const dx of [-.28,.28]) {
        cyl(.1,.1,.04,light,x+dx*(r-l),height-.08,z,IN,16);
      }
    }
  }

  function partition(vertical, at, start, end, gaps, finish, height) {
    const wood = finish === panel;
    const trim = wood ? walnut : white;
    function strip(a, b, bottom, top, depth, surface, offset=0) {
      if (b <= a) return;
      const along = (a+b)/2, across = at+offset;
      box(vertical ? depth : b-a,top-bottom,vertical ? b-a : depth,
        surface,vertical ? across : along,(bottom+top)/2,vertical ? along : across,IN);
    }
    function solid(a,b) {
      if (a >= b) return;
      // Keep partitions inside the pitched roof near the low eaves.
      if (vertical && height>4.1) {
        const topAt = z => Math.min(height,4.06+(8.5-Math.abs(z+.5))*.48);
        const profile = new THREE.Shape();
        profile.moveTo(-b,0);
        profile.lineTo(-a,0);
        profile.lineTo(-a,topAt(a));
        const knee = 8.5-(height-4.06)/.48;
        for(const z of [-.5-knee,-.5+knee]) if(z>a && z<b) profile.lineTo(-z,height);
        profile.lineTo(-b,topAt(b));
        const surface = finish.isMaterial ? finish : new THREE.MeshLambertMaterial({color:finish});
        const wall = new THREE.Mesh(new THREE.ExtrudeGeometry(profile,{depth:.2,bevelEnabled:false}),surface);
        wall.rotation.y=Math.PI/2;
        wall.position.x=at-.1;
        IN.add(wall);
      } else {
        strip(a,b,0,height,.2,finish);
      }
      strip(a,b,0,.17,.26,trim);
      if (height<=4.1) strip(a,b,height-.2,height,.3,trim);
      if (!wood) strip(a,b,.93,.99,.24,white);
      if (vertical) block(at-.11,at+.11,a,b,true);
      else block(a,b,at-.11,at+.11,true);
      bounds.at(-1).partition = true;
    }
    let cursor=start;
    for (const [a,b] of gaps) {
      solid(cursor,a);
      // Only tall main-floor partitions sit under the pitched roof.
      const header = vertical && height > 4.1
        ? Math.min(height,4.06+(8.5-Math.max(Math.abs(a+.5),Math.abs(b+.5)))*.48)
        : height;
      strip(a,b,2.85,header,.2,finish);
      strip(a-.14,b+.14,2.78,2.94,.32,trim);
      strip(a-.14,a,0,2.8,.32,trim);
      strip(b,b+.14,0,2.8,.32,trim);
      cursor=b;
    }
    solid(cursor,end);
  }
  const across = (z,l,r,gaps=[],surface=ivory,h=3.45) => partition(false,z,l,r,gaps,surface,h);
  const along = (x,n,s,gaps=[],surface=ivory,h=3.45) => partition(true,x,n,s,gaps,surface,h);
  function windowAt(x,z,width=1.65,height=1.9,exterior=false) {
    const parent = exterior ? ex : IN;
    const y=1.72;
    box(width,height,.06,exterior ? light : 0x30486a,x,y,z,parent);
    for (let i=0;i<=4;i++) {
      box(.045,height,.085,white,x+width*(i/4-.5),y,z,parent);
      box(width,.045,.085,white,x,y+height*(i/4-.5),z,parent);
    }
    box(width+.2,.12,.2,white,x,y-height/2,z,parent);
    if (exterior) for (const side of [-1,1]) {
      box(.4,height,.08,0x223b35,x+side*(width/2+.23),y,z,ex);
    }
  }
  const black = 0x1b1817;
  function descendingStair(x,z,length) {
    const run = length/12;
    const center = z-length/2;
    for (const side of [-.78,.78]) {
      box(.08,3,length,ivory,x+side,-1.5,center,IN);
      for (let i=0;i<=12;i++) cyl(.023,.024,.95,black,x+side,.475,z-i*run,IN);
      box(.085,.075,length+.08,black,x+side,.98,center,IN);
      box(.12,1.12,.12,black,x+side,.56,z,IN);
    }
    box(1.6,3,.08,ivory,x,-1.5,z-length,IN);
    box(1.6,.09,.09,black,x,.98,z-length,IN);
    for (let i=0;i<12;i++) {
      const y = -.21*(i+1);
      const stepZ = z-(i+.5)*run;
      box(1.5,.21,run,ivory,x,y+.105,stepZ,IN);
      box(1.51,.045,run+.02,walnut,x,y,stepZ,IN);
    }
    block(x-.82,x+.82,z-length,z+.08,true);
  }

  function staircase(x,z,length=3.4,turn=false) {
    const run=length/12;
    for (let i=0;i<12;i++) {
      const y=.22*(i+1), stepZ=z-i*run;
      box(1.46,y,run,white,x,y/2,stepZ,IN);
      box(1.51,.05,run+.04,walnut,x,y,stepZ,IN);
      for (const side of [-.7,.7]) cyl(.023,.033,1,black,x+side,y+.5,stepZ,IN);
    }
    for (const side of [-.7,.7]) {
      box(.083,.083,Math.hypot(length,2.64),black,x+side,2.43,z-5.5*run,IN).rotation.x=Math.atan2(2.64,length);
      box(.128,1.21,.128,black,x+side,.605,z+.08,IN);
      ball(.102,black,x+side,1.26,z+.08,IN);
    }
    block(x-.78,x+.78,z-length,z+.15,true);
    if (turn) {
      const landing=z-11.5*run-.7;
      box(1.5,2.64,1.4,white,x,1.32,landing,IN);
      box(1.5,.05,1.4,walnut,x,2.64,landing,IN);
      for(let i=0;i<5;i++) {
        const sx=x+.88+i*.23;
        const top=2.84+i*.2;
        box(.23,top,1.4,white,sx,top/2,landing,IN);
        box(.25,.04,1.43,walnut,sx,top,landing,IN);
        cyl(.025,.028,1,black,sx,top+.5,landing+.68,IN);
      }
      box(1.5,.085,.085,black,x+1.35,4.24,landing+.68,IN).rotation.z=.715;
      block(x-.78,x+1.91,landing-.7,landing+.7,true);
    }
  }
  function bath(x,z,width=2) {
    box(width,.86,.62,walnut,x,.43,z,IN);
    box(width+.05,.09,.68,white,x,.91,z,IN);
    box(width*.85,1,.05,0xa2b5c5,x,1.76,z-.32,IN);
    cyl(.22,.18,.13,white,x,1,z,IN,24);
    cyl(.028,.028,.29,brass,x,1.08,z-.21,IN);
    box(.06,.06,.22,brass,x,1.21,z-.12,IN);
    block(x-width/2,x+width/2,z-.35,z+.35);
  }
  function bookcase(x,z) {
    box(2.6,2.7,.15,walnut,x,1.35,z,IN);
    for (const side of [-1.27,1.27]) box(.09,2.7,.47,ivory,x+side,1.35,z+.15,IN);
    for (let i=0;i<=5;i++) {
      box(2.6,.07,.48,ivory,x,.1+i*.51,z+.15,IN);
      if (i===5) break;
      for (let j=0;j<14;j++) {
        const height=.26+.13*Math.abs(Math.sin(j*4+i));
        const colors=[0x633e31,0xd2b281,0x39464b,0x762526,0xeee5d4,0x1f483b];
        box(.147,height,.29,colors[(i+j)%6],x-1.1+j*.168,.14+i*.51+height/2,z+.18,IN);
      }
    }
    block(x-1.32,x+1.32,z-.08,z+.42,true);
  }
  function bed(x,z) {
    box(2.45,1.37,.19,walnut,x,.71,z-1.19,IN);
    box(2.4,.55,2.52,ivory,x,.34,z,IN);
    box(2.48,.17,1.55,0xb8a092,x,.64,z+.45,IN);
    box(2.48,.08,.55,0x73625b,x,.77,z+.91,IN);
    block(x-1.24,x+1.24,z-1.31,z+1.28);
    for (const side of [-1,1]) {
      box(1,.24,.57,white,x+.56*side,.72,z-.72,IN).rotation.x=.23;
      const sx=x+1.77*side;
      box(.77,.65,.62,walnut,sx,.34,z-.87,IN);
      cyl(.035,.1,.42,brass,sx,.89,z-.87,IN);
      cyl(.23,.32,.35,light,sx,1.23,z-.87,IN,20);
      block(sx-.4,sx+.4,z-1.2,z-.54);
    }
  }
  function fireplace(x,z) {
    box(3.5,3.35,.38,brick,x,1.68,z,IN);
    box(1.87,1.22,.16,0x291d19,x,.63,z+.23,IN);
    box(3.69,.16,.67,walnut,x,1.45,z+.14,IN);
    for (let i=-4;i<=4;i++) {
      const flame=ball(.13,i%2 ? light : 0xd64a0a,x+i*.173,.27,z+.36,IN);
      flame.scale.y=1.5+.8*Math.cos(i*7);
    }
    block(x-1.85,x+1.85,z-.19,z+.54,true);
  }

  // Main floor. The west service hall connects the office to the garage.
  room('Foyer',-2,5,0,8,tile,6.6);
  room('Dining room',-11,-2,0,8);
  room('Kitchen',-11,5,-9,0,tile);
  room('Living room',5,13,-9,5);
  room('Family room',-20,-11,-9,8,oak,6.6);
  room('Office',-32,-20,-2,8);
  room('Service powder room',-32,-28.5,-6,-2,tile);
  room('Service hall',-28.5,-20,-6,-2,tile);
  along(-28.5,-6,-2,[[-5.1,-3.1]]);
  bath(-30.2,-5.41,2.5);
  room('Laundry',-32,-20,-13,-6,tile);
  room('Garage',-54,-32,-18,-3,0x86878a,4);
  room('Primary suite',13,25,-9,5,oak,5.3);
  room('Powder room',5,8,5,8,tile);
  room('Primary bath',8,19,5,8,tile);
  room('Walk-in closet',19,25,5,8);
  room('Screened porch',14,25,-20,-9);
  across(8,-32,25,[[.25,2.75]],ivory,4.1);
  across(0,-11,5,[[-7.5,-5],[-1.55,.65]],ivory,6.6);
  along(-2,0,8,[[3.3,5.32]],ivory,6.6);
  along(5,-9,8,[[2.05,4.3],[5.8,7.48]],ivory,6.6);
  along(-11,-9,8,[[-5.65,-3.24]],panel,6.6);
  along(-20,-9,8,[[-5.95,-3.22],[3.8,6.1]],panel,6.6);
  across(-9,-20,-11,[[-15.5,-12.8]],panel,4.1);
  across(-9,-11,13,[[-4.8,-1.1],[7.3,10.5]]);
  across(-9,13,25,[[17,19.6]],ivory,4.1);
  along(13,-9,5,[[.5,2.8]],ivory,5.3);
  along(25,-9,8,[],ivory,5.3);
  across(5,5,25,[[14.7,17],[21,23]]);
  along(8,5,8);
  along(19,5,8);
  along(-32,-13,8,[[-10,-7.7],[4,6]]);
  across(-2,-32,-20,[[-24.85,-22.98]]);
  across(-6,-32,-20,[[-28,-25.4]]);
  across(-13,-32,-20);
  along(-20,-13,-9);
  along(-32,-18,-13,[],ivory,4);
  across(-18,-54,-32,[],ivory,4);
  across(-3,-54,-32,[[-41.5,-33.5]],ivory,4);
  along(-54,-18,-3,[],ivory,4);
  across(-20,14,25,[[14.25,17.5],[17.65,21.1],[21.25,24.75]],panel);
  block(14,25,-20.1,-19.9,true);
  along(14,-20,-9,[[-14.8,-12.4]],panel);
  along(25,-20,-9,[],panel);
  staircase(2.94,3.72,2.24,true);
  staircase(-30.4,-6.96,3.5);
  bath(6.5,5.6,1.8);
  bath(10.8,5.6,4.35);
  box(3.15,.65,1.01,white,12.8,.34,7.34,IN);
  box(2.91,.04,.79,0x97bec7,12.8,.67,7.34,IN);
  block(11.22,14.38,6.83,7.85);
  for (let i=0;i<18;i++) {
    box(.25,1.5,.5,[0xc7b297,0x284458,0x712a2b][i%3],19.7+i*.27,1.4,7.52,IN);
  }
  block(19.5,24.6,7.21,7.94,true);
  bed(21.6,-5.9);
  fireplace(15.28,-8.61);
  windowAt(22.9,-8.82,3);
  box(5.8,.03,5,0xd1baa0,21.2,.026,-4.6,IN);
  for (let i=0;i<5;i++) box(.22,.27,11.9,walnut,14+i*2.5,4.91,-.5,IN);
  // Paneled office, hearth and writing table.
  bookcase(-30.25,-1.75);
  fireplace(-26.84,-1.6);
  bookcase(-21.75,-1.75);
  windowAt(-28,7.8,3.5);
  box(4.2,.1,1.9,walnut,-26,.9,3,IN);
  for (const x of [-27.9,-24.1]) for (const z of [2.25,3.75]) box(.14,.9,.14,walnut,x,.45,z,IN);
  box(1.5,.04,.87,0x243831,-26,.975,3,IN);
  cyl(.055,.16,.48,brass,-27.36,1.21,3,IN);
  cyl(.21,.35,.26,light,-27.36,1.51,3,IN);
  box(1.08,.52,1,0x713e25,-26,.3,1.45,IN);
  box(1.08,1.12,.18,0x713e25,-26,.78,1,IN);
  block(-28.1,-23.9,2,4);
  block(-26.6,-25.4,.9,2);
  for (const x of [-26,-24.4]) {
    box(1.4,1.35,1,white,x,.7,-12.35,IN);
    cyl(.46,.46,.12,slate,x,.72,-11.81,IN,24).rotation.x=Math.PI/2;
  }
  block(-26.75,-23.65,-12.9,-11.7);
  bath(-22,-12.37);
  // Panelled doors and lanterns distinguish floor changes from ordinary openings.
  function door(x,z,angle,parent=IN) {
    const frame = new THREE.Group();
    frame.rotation.y = angle;
    frame.position.set(x,0,z);
    parent.add(frame);
    box(1.65,2.7,.12,white,0,1.35,0,frame);
    box(1.45,2.55,.15,0x384c4c,0,1.275,0,frame);
    for(const dx of [-.33,.33]){
      box(.55,.76,.035,0x253637,dx,.59,.08,frame);
      box(.55,1.22,.035,light,dx,1.76,.08,frame);
      for(const dy of [1.54,1.96]) box(.56,.04,.04,walnut,dx,dy,.1,frame);
    }
    ball(.067,brass,.57,1.04,.16,frame);
  }
  door(-20.2,-7.45,-Math.PI/2);
  door(-32.22,-11.34,-Math.PI/2,ex);
  door(-16.9,119.78,Math.PI);
  door(11.28,66,-Math.PI/2);
  door(-12,-9.28,Math.PI,ex);
  // Real secondary entrance, large work bench and four carriage bays.
  box(10,.95,1,walnut,-45,.48,-17.2,IN);
  block(-50,-40,-17.8,-16.6);
  for (const x of [-48,-37.5]) {
    const raised = x > -40;
    box(8.45,.18,.48,white,x,3.04,-3,ex);
    for(const side of [-1,1]) box(.18,3,.48,white,x+side*4.1,1.5,-3,ex);
    if(raised) {
      box(8,.13,3,walnut,x,3.23,-4.5,IN);
      continue;
    }
    for (let i=0;i<5;i++) box(8,.54,.4,walnut,x,.31+i*.57,-3,IN);
    for(let i=0;i<8;i++) box(.84,.44,.07,light,x-3.5+i,2.56,-2.77,ex);
  }
  for (const x of [-30,-22,-17,-13,-8,6.5,11,18,22]) windowAt(x,8.23,1.65,2,true);
  for (const x of [-15,-7,7,12,22]) windowAt(x,-9.27,2,2,true);
  windowAt(6.3,-8.8,1.3);
  windowAt(11.7,-8.8,1.3);
  windowAt(-17.6,-8.8,2.3,2.6);
  // Screen panels overlook the pool beneath the porch eaves.
  const screen = new THREE.MeshStandardMaterial({color:0x8eb2bd,transparent:true,opacity:.17,roughness:.36});
  for(const [a,b] of [[14.25,17.5],[17.65,21.1],[21.25,24.75]]) {
    const center=(a+b)/2;
    box(b-a,2.25,.06,screen,center,1.76,-20,IN);
    for(const y of [.64,1.76,2.86]) box(b-a,.08,.18,walnut,center,y,-20,IN);
    for(const x of [a,center,b]) box(.085,2.3,.18,walnut,x,1.76,-20,IN);
    box(b-a,.65,.18,panel,center,.325,-20,IN);
  }
  // Low eaves, dormers and chimneys of the brick colonial.
  function roof(l,r,n,s,eave,rise) {
    const span=r-l, x=(l+r)/2, z=(n+s)/2;
    const half=(s-n)/2+.38;
    for (const side of [-1,1]) {
      box(span+.6,.23,Math.hypot(half,rise),slate,x,eave+rise/2,z+side*half/2,ex).rotation.x=side*Math.atan2(rise,half);
      box(span+.72,.23,.26,white,x,eave,z+side*half,ex);
    }
    const face = new THREE.Shape();
    face.moveTo(-half,0);
    face.lineTo(0,rise);
    face.lineTo(half,0);
    const ends = new THREE.ExtrudeGeometry(face,{depth:.14,bevelEnabled:false});
    for (const edge of [l,r]) {
      const gable=new THREE.Mesh(ends,slate);
      gable.position.set(edge,eave,z);
      gable.rotation.y=Math.PI/2;
      ex.add(gable);
    }
  }
  roof(-32,25,-9,8,4.1,4.3);
  for (const side of [-1,1]) {
    box(56.9,.1,9.45,ivory,-3.5,6.06,-.5+side*4.25,IN).rotation.x=side*Math.atan2(4.3,8.88);
  }
  roof(-54,-32,-18,-3,4.1,2.8);
  roof(-32,-20,-13,-8,3.75,1.4);
  roof(14,25,-20,-9,3.65,1.8);
  function veneer(x,z,w,h,d=.1) {
    const skin=brick.clone();
    skin.map=brick.map.clone();
    skin.map.repeat.set(Math.max(w,d)/3,h/3);
    skin.map.needsUpdate=true;
    return box(w,h,d,skin,x,h/2,z,ex);
  }
  veneer(-15.9,8.15,32.2,4.1);
  veneer(13.9,8.15,22.2,4.1);
  veneer(1.5,8.15,2.65,1.2).position.y=3.5;
  for (const [l,r] of [[-20,-15.5],[-12.8,-4.8],[-1.1,7.3],[10.5,14]]) veneer((l+r)/2,-9.15,r-l,4.1);
  veneer(25.15,-.5,.1,4.1,17);
  veneer(-32.15,1,.1,4.1,6);
  veneer(-32.15,7,.1,4.1,2);
  veneer(-47.75,-2.85,12.45,4);
  veneer(-32.75,-2.85,1.5,4);
  veneer(-37.5,-2.85,8,1).position.y=3.5;
  veneer(-54.15,-10.5,.1,4,15);
  veneer(-43,-18.15,22,4);
  box(20,.05,14,0x45454b,-43,.007,4,ex);
  box(39,.05,5,0x45454b,-22,.005,12,ex);
  for (const x of [-48,-37.5,-6,1.5,9]) {
    const garage=x < -32;
    const front=garage ? -4 : 7.33;
    const top=garage ? 5.86 : 6.43;
    const base=top-1.1;
    box(2.12,2.25,3.5,brick,x,base,front-1.8,ex);
    const gable = new THREE.Shape();
    gable.moveTo(-1.24,0);
    gable.lineTo(0,.82);
    gable.lineTo(1.24,0);
    const cap=new THREE.Mesh(new THREE.ExtrudeGeometry(gable,{depth:3.65,bevelEnabled:false}),slate);
    cap.position.set(x,top,front-3.49);
    ex.add(cap);
    const glass=box(1.11,1.52,.1,light,x,base,front,ex);
    for (const dx of [-.59,0,.59]) box(.07,1.61,.14,white,x+dx,glass.position.y,front+.02,ex);
    for (const dy of [-.77,0,.77]) box(1.2,.07,.14,white,x,glass.position.y+dy,front+.02,ex);
  }
  for (const x of [-26.8,-20,13.6]) {
    box(1.21,4.6,1.4,brick,x,7,-1,ex);
    box(1.4,.25,1.65,slate,x,9.36,-1,ex);
  }
  box(3.75,.22,2,white,1.5,3.27,9,ex);
  // Open front door leaves and brass entry lanterns.
  for (const side of [-1,1]) {
    const x = 1.5 + side*1.22;
    box(.095,2.73,1.19,walnut,x,1.37,8.68,ex);
    for (const y of [.68,1.93]) box(.145,.99,.9,0x714632,x,y,8.68,ex);
    ball(.07,brass,x-side*.10,1.14,9.1,ex);
    block(x-.075,x+.075,8,9.28,true);
    const lx=1.5+side*1.74;
    cyl(.13,.13,.44,light,lx,1.89,8.42,ex,6);
    cyl(.035,.2,.16,black,lx,2.19,8.42,ex,6);
    cyl(.16,.09,.12,black,lx,1.62,8.42,ex,6);
  }
  for (const x of [-.1,3.1]) {
    cyl(.11,.16,3.23,white,x,1.61,9.57,ex,14);
    block(x-.16,x+.16,9.4,9.74,true);
  }
  for(let i=0;i<114;i++) ball(.055,light,-31.7+i*.5,3.89+.09*Math.sin(i*.76),8.48,ex);
  // Open gazebo beside the pool.
  cyl(3.25,3.25,.09,walnut,10,.03,-26,ex,8);
  cyl(3.68,3.68,.14,walnut,10,3.2,-26,ex,8);
  cyl(1.27,3.7,1.02,slate,10,3.78,-26,ex,8);
  cyl(1.29,1.29,.38,walnut,10,4.47,-26,ex,8);
  cyl(.22,1.78,.73,slate,10,5,-26,ex,8);
  cyl(.22,.22,.42,walnut,10,5.54,-26,ex,8);
  cyl(.01,.41,.29,slate,10,5.88,-26,ex,8);
  for (let i=0;i<8;i++) {
    const a=i*Math.PI/4, x=10+3*Math.cos(a), z=-26+3*Math.sin(a);
    cyl(.1,.14,3.25,walnut,x,1.62,z,ex,8);
    block(x-.12,x+.12,z-.12,z+.12,true);
    ball(.105,light,x,3,z,ex);
    const mid = a + Math.PI/8;
    const beam = box(.13,.21,2.32,walnut,10+2.77*Math.cos(mid),3.06,-26+2.77*Math.sin(mid),ex);
    beam.rotation.y = -mid;
  }

  // Two separate upper landings. The east bedroom runs the depth of the house.
  room('Upper landing',-1.5,2.5,109,122,oak,3.45,[1.32,119.1,4]);
  room('West bedroom',-8.5,-1.5,109,115.2);
  room('Guest bedroom',-8.5,-1.5,115.2,122);
  room('Kids’ room',2.5,8.5,109,122);
  room('Hall bath',-1.5,.5,106,109,tile);
  room('East bath',.5,3.5,106,109,tile);
  across(109,-8.5,8.5,[[-1.21,.23],[.78,2.2]]);
  across(122,-8.5,8.5);
  along(-8.5,109,122);
  along(8.5,109,122);
  along(-1.5,109,122,[[111,113],[116.1,118.2]]);
  along(2.5,109,122,[[110,112.4]]);
  across(115.2,-8.5,-1.5);
  across(106,-1.5,3.5);
  for(const x of [-1.5,.5,3.5]) along(x,106,109);
  bath(-.5,106.59,1.48);
  bath(2,106.59,1.85);
  bed(-5,110.9);
  windowAt(-5,109.2,2.8);
  bookcase(5,109.23);
  windowAt(.3,121.78);
  room('Au pair suite',-24,-13,108,120,oak,3.45,[-14.3,117.8,3.4]);
  room('Suite bath',-18,-13,104,108,tile);
  across(108,-24,-13,[[-17.6,-15.65]]);
  across(120,-24,-13);
  along(-24,108,120);
  along(-13,104,120);
  across(104,-18,-13);
  along(-18,104,108);
  bath(-15.4,104.59,3);
  bed(-20.9,110.3);
  bookcase(-14.8,108.27);
  windowAt(-20,119.8,4,2.5);
  // Lower level. Keep the party's simulator in the large east room.
  room('Rec room',-16,-.5,62,72,0xb7a392);
  room('Gym',-9,-.5,52,62,0x8f837a);
  room('Golf lounge',-.5,11.5,52,72,0xb7a392);
  room('Storage',-23,-16,52,62,0x999897);
  room('Rear storage',-16,-9,52,57,0x999897);
  room('Utility room',-16,-12.5,57,62,0x999897);
  room('Shower room',-12.5,-9,57,62,tile);
  across(57,-16,-9,[[-15.45,-13.5]]);
  along(-12.5,57,62);
  along(-9,52,62,[[58.25,60.25]]);
  bath(-10.75,57.57,2.6);
  cyl(.63,.63,2.1,0xced1cf,-15,1.06,58.78,IN,24);
  cyl(.065,.065,1.35,brass,-15,2.77,58.78,IN);
  block(-15.66,-14.34,58.11,59.44,true);
  room('Darkroom',-23,-16,62,72,0x847a72);
  across(52,-23,11.5);
  across(72,-23,11.5,[[-5.2,-3.35],[-.92,1.02],[3,5]]);
  along(-23,52,72);
  along(11.5,52,72);
  across(62,-23,-.5,[[-19.6,-17.35],[-15.53,-13.35],[-5,-2.8]]);
  along(-16,52,72,[[65,67.3]]);

  along(-.5,52,72,[[63,66.6]]);
  room('Lower bath',-6,-2,72,75,tile);
  room('Store cupboard',-2,2,72,75);
  room('Linen closet',2,6,72,75);
  along(6,72,75);
  bookcase(4,74.45);
  bookcase(0,74.45);
  across(75,-6,6);
  for (const x of [-6,-2,2]) along(x,72,75);
  bookcase(-21,52.3);
  bookcase(-17.94,52.3);
  bookcase(-12,52.3);
  bath(-21.36,62.58,2.16);
  bath(-4,74.41,2.5);
  for (let i=0;i<6;i++) {
    box(.93,.91,1,0xa77846,-22.24+i%3*.83,.5+.92*Math.floor(i/3),60.84,IN);
    box(.12,.92,1.01,0xd9b875,-22.24+i%3*.83,.5+.92*Math.floor(i/3),60.84,IN);
  }
  block(-22.74,-20.1,60.3,61.4,true);
  box(3.4,.25,1.68,0x23252b,-5,.18,55,IN);
  box(2.9,.08,1.37,0x4c5055,-5,.34,55,IN);
  box(.16,1.4,1.6,slate,-6.57,.84,55,IN);
  box(.47,.14,1.4,slate,-6.4,1.5,55,IN);
  block(-6.8,-3.2,54,56);
  // Billiards table, turned legs, brass pockets, clustered balls.
  box(3.7,.32,2,walnut,-5,.78,65.6,IN);
  box(3.45,.04,1.77,0x375d77,-5,.95,65.6,IN);
  for (const side of [-1,1]) {
    for(const x of [-6.6,-3.4]) cyl(.1,.16,.7,walnut,x,.35,65.6+side*.76,IN);
    for(const x of [-6.7,-5,-3.3]) cyl(.09,.09,.05,0x211c18,x,.975,65.6+side*.85,IN);
  }
  for(let i=0;i<10;i++) ball(.06,[white,brass,0xaf2722,0x152539][i%4],-5.7+i%4*.141,1.03,65.42+Math.floor(i/4)*.15,IN);
  ball(.065,white,-4,1.03,65.61,IN);
  block(-6.9,-3.1,64.55,66.65);
  staircase(-13.64,68.8,4.7);
  windowAt(7,71.78,3.5);
  return rooms;
}
