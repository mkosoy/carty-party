import * as THREE from 'three';
import { surface } from '../engine/finish.js';

// The range faces the breakfast nook. Left to right on the cooking camera
// is east to west in the house. Keep the food and the three burners aligned.
export const range = { x:6.14, z:-7.81, panSpacing:.65 };
export const panX = index => range.x+(1-index)*range.panSpacing;

const butter=0xe6c777, oak=0xa76a38, espresso=0x292125, red=0xb82719;
const chrome=new THREE.MeshStandardMaterial({color:0xc5c8cf,metalness:.81,roughness:.29});
const enamel=new THREE.MeshStandardMaterial({color:0xfff6ec,roughness:.24});

function photo(name) {
  const map=new THREE.TextureLoader().load('assets/kylie-'+name+'.webp');
  map.colorSpace=THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({map,roughness:.72});
}

function windows(k,glass) {
  const {box,panel,ivory}=k;
  const valance=photo('valance');
  const feeders=photo('feeders');
  function window(x,z,w,side,view) {
    function piece(dx,y,width,height,depth,finish,offset=0) {
      if(side) box(x-offset,y,z+dx,depth,height,width,finish);
      else box(x+dx,y,z+offset,width,height,depth,finish);
    }
    panel(x,1.94,z,w,1.7,view).rotation.y=side?-Math.PI/2:0;
    for(const i of [-2,-1,0,1,2]) {
      piece(w*i/4,1.97,Math.abs(i)===2 ? .09:.025,1.77,.06,ivory,.04);
    }
    for(const i of [-1,0,1]) piece(0,1.95+i*.84,w+.11,.072,.1,ivory,.042);
    for(let i=0;i<11;i++) piece(0,2.82-i*.052,w,.023,.088,ivory,.09);
    piece(0,1.089,w+.25,.076,.21,ivory,.08);
    piece(0,2.984,w+.27,.09,.24,oak,.11);
    panel(x-(side ? .2:0),2.734,z+(side?0:.2),w+.14,.443,valance).rotation.y=side?-Math.PI/2:0;
    for(let i=0;i<14;i++) piece((i-6.5)*w/14,2.514+.013*Math.sin(i*2),w/13,.042,.047,0xb69763,.191);
  }
  window(8.85,-9.14,1.84,true,glass);
  window(7.07,-16.75,2.45,false,feeders);
  // White split-panel door beside the dishwasher.
  box(8.82,1.442,-11.98,.125,2.879,1.46,ivory);
  box(8.73,2,-11.98,.05,1.39,1.23,glass);
  for(let i=0;i<19;i++) box(8.68,1.35+i*.07,-11.98,.07,.047,1.25,ivory);
  panel(8.59,2.674,-11.98,1.36,.32,valance).rotation.y=-Math.PI/2;
  for(const s of [-1,1]) {
    box(8.71,1.43,-11.98+s*.749,.13,2.91,.095,ivory);
    box(8.71,.695,-11.98,.09,.102,1.59,ivory).rotation.x=s*.72;
  }
  k.oval(8.59,1.21,-11.36,.151,.144,.14,k.brass);
  const mat=new THREE.MeshStandardMaterial({map:surface('kilim',1,1)});
  box(8.1,.024,-11.97,.96,.035,1.61,mat);
  box(7.06,.025,-9.26,1.24,.036,1.77,0x22334a);
  box(7.06,.048,-9.26,1.12,.015,1.62,ivory);
  box(7.06,.061,-9.26,1.01,.014,1.51,0x303953);
}

function cabinets(k) {
  const {box,oval,wood,brass,panel,block}=k;
  const album=photo('album'),memories=photo('memories'),snapshots=photo('snapshots');
  // Raised oak panels. The family photo strips are cropped from the video.
  function doors(start,end,y,h,count,side,photos=[]) {
    const w=(end-start)/count;
    for(let i=0;i<count;i++) {
      const p=start+w*(i+.5);
      const trim=(width,height,offset,depth,finish)=>{
        if(side) box(8.94-offset,y,p,depth,height,width,finish,.018);
        else box(p,y,-7.08-offset,width,height,depth,finish,.018);
      };
      const depth=y>1.2 ? .558:1.02;
      trim(w-.018,h,depth/2,depth,oak);
      trim(w-.126,h-.179,depth,.055,wood);
      trim(w-.174,h-.228,depth+.029,.036,oak);
      if(photos[i]) {
        const paper=panel(side?8.88-depth:p,y,side?p:-7.14-depth,w-.16,h-.152,photos[i]);
        paper.rotation.y=side?-Math.PI/2:Math.PI;
      } else {
        const handle=y>1.2 ? y-h/2+.17 : y+h/2-.14;
        oval(side?8.84-depth:p,handle,side?p:-7.18-depth,side ? .06:.215,.059,side ? .215:.06,brass);
      }
    }
  }
  doors(2.49,5.09,.52,.974,3,false);
  doors(7.19,8.86,.52,.974,2,false);
  doors(-10.02,-8.12,.52,.974,3,true);
  doors(2.49,5.09,2.47,1.269,3,false,[memories,album,snapshots]);
  doors(5.09,7.19,2.68,.84,3,false,[album,snapshots,memories]);
  doors(7.19,8.86,2.47,1.269,2,false,[album,memories]);
  doors(-11.15,-10.12,2.47,1.269,1,true);
  doors(-8.14,-7.68,2.47,1.269,1,true,[snapshots]);
  box(5.67,3.144,-7.42,6.43,.097,.68,wood);
  box(3.79,1.048,-7.672,2.61,.088,1.16,enamel,.023);
  box(8.013,1.048,-9.105,1.672,.088,4.05,enamel,.023);
  // The upper cabinet runs and their appliances also stop the camera boom.
  block(5.67,-7.645,6.41,1.21,true);
  block(8.064,-9.605,1.746,3.1,true);
  // Short return counter with the small television and notepad.
  box(2.973,.512,-8.571,.973,1.04,1.11,wood);
  box(2.973,1.048,-8.67,1.06,.088,1.011,enamel,.023);
  block(2.973,-8.67,1.06,1.02);
  box(2.96,1.485,-7.723,.916,.589,.106,espresso,.039).rotation.y=-.37;
  box(2.992,1.485,-7.788,.855,.52,.035,0x173356).rotation.y=-.37;
  box(2.98,1.14,-7.727,.518,.091,.3,espresso);
  box(3.024,1.11,-8.48,.158,.04,.411,espresso,.015).rotation.y=-.32;
  box(3.791,1.107,-7.959,.432,.02,.54,k.ivory).rotation.y=.24;
  box(3.751,1.129,-8.01,.03,.021,.32,red).rotation.y=.51;
  // Pantry and magnet-covered white refrigerator on the opposite side.
  box(2.404,1.52,-12.61,1.42,3,.653,wood);
  for(const x of [2.074,2.749]) {
    box(x,1.496,-12.266,.654,2.93,.088,oak);
    for(let i=0;i<36;i++) box(x,.159+i*.076,-12.2,.549,.059,.067,wood).rotation.x=-.28;
  }
  for(const x of [2.33,2.51]) oval(x,1.31,-12.087,.09,.112,.09,brass);
  box(4.093,1.317,-12.19,1.863,2.63,1.35,enamel,.079);
  for(const s of [-1,1]) {
    box(4.093+.453*s,1.327,-11.473,.89,2.58,.14,enamel,.065);
    box(4.093+.103*s,1.417,-11.32,.081,1.44,.1,k.ivory,.036);
  }
  for(let i=0;i<6;i++) {
    const x=4.093+(i%2 ? .5 : -.5),y=1.073+Math.floor(i/2)*.518;
    box(x,y,-11.391,.54,.395,.015,k.ivory).rotation.z=Math.sin(i)*.095;
    box(x,y+.1,-11.373,.49,.049,.018,i%2?0x26547a:red);
    oval(x,y+.16,-11.35,.076,.076,.044,[red,oak,brass][i%3]);
  }
  panel(4.625,.478,-11.369,.37,.515,snapshots);
  block(2.4,-12.54,1.45,.84,true);
  block(4.09,-12.119,1.901,1.67,true);
}

function appliances(k) {
  const {box,cyl,rail,oval,ivory,brass}=k;
  const darkGlass=new THREE.MeshStandardMaterial({color:0x111520,roughness:.125,metalness:.36});
  // Stainless dishwasher and two recessed sink bowls beneath the window.
  box(8.348,.529,-10.594,1.147,.983,1.049,chrome,.041);
  box(7.72,.878,-10.594,.07,.075,.924,chrome,.022);
  for(const z of [-9.55,-8.732]) {
    box(8.076,1.1,z,.979,.032,.8,chrome,.016);
    box(8.076,1.119,z,.808,.023,.67,0x606e76,.011);
    cyl(8.09,1.136,z,.069,.019,chrome);
    cyl(8.589,1.206,z,.045,.21,chrome);
  }
  rail([8.65,1.115,-9.141],[8.65,1.62,-9.141],.041,chrome);
  rail([8.65,1.62,-9.141],[8.147,1.62,-9.141],.04,chrome);
  cyl(8.147,1.576,-9.141,.049,.125,chrome);
  // Oven, cooktop and towel on the bar.
  box(range.x,.545,-7.691,2.078,1.079,1.207,chrome,.036);
  box(range.x,.538,-8.3,1.929,.718,.046,darkGlass,.019);
  box(range.x,.914,-8.385,1.897,.058,.082,chrome);
  box(range.x-.36,.627,-8.441,.541,.619,.065,k.linen,.032);
  box(range.x-.36,.425,-8.483,.541,.054,.019,red);
  box(range.x,1.099,-7.709,2.086,.065,1.259,darkGlass,.023);
  box(range.x,1.344,-7.24,2.086,.482,.221,chrome,.032);
  box(range.x,1.358,-7.371,1.95,.316,.048,darkGlass);
  const led=new THREE.MeshBasicMaterial({color:0x84ffc2});
  for(let i=0;i<4;i++) {
    const x=range.x+(i-1.5)*.476;
    cyl(x,1.367,-7.417,.067,.086,chrome).rotation.x=Math.PI/2;
    box(x,1.467,-7.396,.081,.02,.022,led);
  }
  for(let i=0;i<3;i++) {
    const x=panX(i);
    cyl(x,1.151,range.z,.314,.042,chrome);
    cyl(x,1.284,range.z,.309,.22,[red,chrome,espresso][i],.252);
    box(x,1.36,range.z-.449,.083,.08,.43,espresso,.024);
  }
  box(range.x,2.197,-7.499,2.121,.124,.822,chrome,.03);
  box(range.x,2.126,-7.734,1.476,.022,.181,k.glow);
  // Toaster oven, coffee maker, knife block and canisters.
  box(7.77,1.461,-7.591,1.057,.728,.796,espresso,.038);
  box(7.879,1.466,-7.995,.719,.544,.039,darkGlass);
  box(7.879,1.665,-8.048,.634,.042,.053,chrome);
  for(const y of [1.288,1.486,1.688]) cyl(7.347,y,-8.02,.065,.069,chrome).rotation.x=Math.PI/2;
  box(4.659,1.542,-7.416,.589,.884,.244,espresso,.045);
  for(const y of [1.17,1.875]) box(4.659,y,-7.66,.615,.15,.604,chrome,.035);
  cyl(4.659,1.482,-7.743,.175,.4,darkGlass,.23);
  cyl(4.659,1.32,-7.743,.237,.065,chrome);
  box(4.429,1.499,-7.743,.065,.239,.091,espresso);
  box(3.676,1.275,-7.421,.308,.36,.308,oak);
  for(let i=0;i<3;i++) cyl(3.579+i*.093,1.569,-7.45,.024,.339-i*.038,espresso);
  for(const [x,z,color] of [[4.073,-7.5,espresso],[7.953,-10.149,red],[8.38,-10.477,ivory],[8.61,-10.856,0x346343]]) {
    cyl(x,1.293,z,.128,.4,color);
    cyl(x,1.503,z,.136,.044,brass);
  }
}

function breakfastNook(k) {
  const {box,oval,rail,cyl,block,brass,wood,ivory}=k;
  // Breakfast counter under the stained-glass pendant.
  box(6.321,.591,-14.381,1.081,1.172,1.446,wood,.042);
  box(6.321,1.203,-14.381,1.537,.112,1.947,enamel,.055);
  block(6.321,-14.381,1.537,1.947);
  box(6.321,1.27,-14.381,1.484,.022,.733,red);
  box(6.321,1.284,-14.381,1.454,.009,.652,k.linen);
  cyl(6.337,1.363,-14.381,.323,.163,ivory,.207);
  for(let j=0;j<6;j++) oval(6.337+.179*Math.sin(j),1.505,-14.381+.168*Math.cos(j),.174,.158,.172,red);
  cyl(6.77,1.479,-15,.13,.454,0x1d4c52);
  cyl(6.77,1.728,-15,.106,.064,espresso);
  for(const z of [-13.821,-14.95]) {
    cyl(5.329,.8,z,.327,.123,wood);
    cyl(5.329,.398,z,.059,.772,espresso);
    cyl(5.329,.051,z,.305,.069,espresso);
    block(5.329,z,.601,.617);
  }
  cyl(6.321,3.093,-14.381,.028,.722,brass);
  cyl(6.321,2.598,-14.381,.221,.36,k.glow,.561);
  cyl(6.321,2.694,-14.381,.289,.094,red,.394);
  cyl(6.321,2.42,-14.381,.571,.035,brass);
  for(let i=0;i<12;i++) {
    const dx=Math.sin(i*Math.PI/6),dz=Math.cos(i*Math.PI/6);
    rail([6.321+.221*dx,2.78,-14.381+.221*dz],[6.321+.571*dx,2.42,-14.381+.571*dz],.012,espresso);
  }
  // Cooler, bin and framed prints by the bird-feeder window.
  const water=new THREE.MeshStandardMaterial({color:0x88c4dd,roughness:.18,metalness:.28});
  cyl(8.391,.529,-16.13,.284,.991,wood);
  cyl(8.391,1.212,-16.13,.33,.412,ivory);
  cyl(8.391,1.767,-16.13,.314,.66,water);
  for(let i=0;i<4;i++) cyl(8.391,1.485+i*.18,-16.13,.333,.039,water);
  box(8.391,1.22,-15.779,.069,.141,.143,chrome);
  box(8.495,.447,-14.086,.602,.861,.713,chrome,.078);
  box(8.495,.906,-14.086,.623,.116,.741,espresso,.055);
  block(8.471,-16.11,.765,.796,true);
  block(8.491,-14.086,.653,.784);
  for(const z of [-14.19,-15.677]) {
    box(8.856,2.064,z,.082,.93,1.01,brass);
    box(8.805,2.064,z,.034,.842,.929,ivory);
    k.panel(8.779,2.064,z,.695,.61,photo(z===-14.19?'feeders':'kittens')).rotation.y=-Math.PI/2;
  }
}

function powderRoom(k) {
  const {box,oval,rail,block,ivory,brass}=k;
  const lilac=0x918d9c;
  // The rear dining windows look into the recess beside the half-bath.
  k.wall(2.65,-14.95,.16,3.9,lilac);
  k.wall(3.212,-13,3.224,.16,butter);
  k.partition('z',4.83,-16.9,-13,[[-16.33,-15.03]],butter);
  box(3.74,1.64,-13.114,2,3.02,.057,lilac);
  box(3.74,1.64,-16.79,2,3.02,.055,lilac);
  box(3.698,.49,-13.481,1.295,.96,.756,k.wood);
  box(3.698,.997,-13.481,1.35,.078,.824,enamel,.035);
  oval(3.698,1.041,-13.54,.82,.043,.487,0xbec8cd);
  box(3.698,1.99,-13.196,1.163,1.37,.103,brass);
  box(3.698,1.99,-13.269,1.08,1.28,.054,0xb9c8ce);
  block(3.698,-13.481,1.35,.854,true);
  box(2.95,.63,-14.597,.364,.896,.703,enamel,.054);
  oval(3.337,.391,-14.597,.917,.67,.718,enamel);
  oval(3.337,.677,-14.597,.914,.086,.711,ivory);
  block(3.26,-14.597,1.187,.796);
  rail([2.864,1.49,-16.43],[2.864,1.49,-15.266],.024,brass);
  for(const z of [-16.125,-15.589]) {
    box(2.891,1.201,z,.081,.65,.44,k.linen,.035);
    box(2.944,.99,z,.031,.066,.44,oak);
    box(2.787,2.143,z,.087,.609,.478,brass);
    box(2.848,2.143,z,.041,.553,.423,ivory);
    oval(2.881,2.143,z,.06,.317,.246,z<-16?red:0x427158);
  }
  k.cyl(2.846,.764,-15.209,.097,.197,ivory).rotation.x=Math.PI/2;
}

export function kitchen(k,glass) {
  const {box,partition}=k;
  box(5.825,-.089,-14.95,6.35,.18,3.9,k.wood);
  box(5.825,3.55,-14.95,6.35,.2,3.9,k.ivory);
  partition('x',-16.9,2.65,9,[],butter);
  partition('z',9,-16.9,-7,[],butter);
  powderRoom(k);
  box(5.279,1.677,-7.12,7.154,3.014,.067,butter);
  windows(k,glass);
  cabinets(k);
  appliances(k);
  breakfastNook(k);
  k.fixture(4.5,-10.027);
}
