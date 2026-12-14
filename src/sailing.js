import {clamp,mix,smooth} from './math.js';
import {street,shoreline} from './layout.js';
import {decks,roadDistance} from './districts.js';
import {quayDistance} from './promenade.js';
import {houses,orchard} from './settlement.js';
import {waterLevel} from './ripples.js';

// Local +Z runs from stern to bow. The skipper can pivot in place even
// with the bow against a bank. Reserve the whole turning circle.
const {sin,cos,PI,hypot}=Math;
const [willow,moon]=decks;
export const berths=[
  {id:'pier',name:'湖畔栈桥',x:street-9,z:76,angle:-.242,
    landing:{x:street-1.45,z:76,yaw:0,pitch:-.07}},
  {id:moon.id,name:moon.name,x:moon.x-4.5,z:moon.z+moon.d+8.43,angle:-.12,
    landing:{x:moon.x-2.84,z:moon.z+8.62,yaw:.24,pitch:.06}}
];
export const vessels=[
  {...berths[0],scale:1.48},
  {x:56,z:81,scale:1.18,angle:.72},
  {x:36,z:85,scale:1.03,angle:-.86}
];
const separation=6.04;
export const sailingRadius=shoreline-11.5;
const piers=[[street,72.47,2.95,10.55],
  ...decks.map(({x,z,w,d})=>[x,z+d/2,w/2,d/2]),
  [willow.x,willow.z+willow.d+1.5,3.6,2.12]];
function structures(x,z){
  let space=Math.min(sailingRadius-hypot(x,z),z-52);
  for(const [u,v,w,d] of piers){
    const dx=Math.max(0,Math.abs(x-u)-w),dz=Math.max(0,Math.abs(z-v)-d);
    space=Math.min(space,Math.sqrt(dx*dx+dz*dz)-separation);
  }
  for(let i=1;i<vessels.length;i++){
    const o=vessels[i],a=cos(o.angle),b=sin(o.angle),dx=x-o.x,dz=z-o.z;
    const u=dx*a-dz*b,v=Math.max(0,Math.abs(dx*b+dz*a)-2.56*o.scale);
    space=Math.min(space,Math.sqrt(u*u+v*v)-1.68*o.scale-separation);
  }
  return space;
}

// Survey only the lake, once on first use. Use the same triangular relief
// as the visible islands and banks. The two sweeps store distance to the
// nearest shallow cell, including the narrow channel beside the pavilion.
function soundLake(groundAt,rocks){
  const width=289,height=105,west=-144,north=42;
  const margin=6.72,values=new Float32Array(width*height);
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const x=i+west,z=j+north,r2=x*x+z*z;
    // groundAt is the original relief, before valley.js sinks the submerged
    // skirt below -0.35. Leave a margin around the whole exposed contour.
    const above=r2<151*151&&groundAt(x,z)>-.24;
    const walkway=z<89&&(quayDistance(x,z)<.21||roadDistance(x,z)<.21);
    values[j*width+i]=above||walkway?0:64;
  }
  for(const sign of [1,-1]){
    const start=sign===1?1:values.length-2;
    for(let k=start;k>0&&k<values.length-1;k+=sign){
      const q=k-sign*width;
      if(q<1||q>=values.length-1)continue;
      values[k]=Math.min(values[k],1+Math.min(values[k-sign],values[q]),
        Math.SQRT2+Math.min(values[q-1],values[q+1]));
    }
  }
  // Scattered rocks stick out beyond the terrain, especially on the
  // starboard side of the moon steps. Only their immediate tiles change.
  for(const [,x,y,z,w,h,d] of rocks){
    const r=1.09*Math.max(w,h,d);
    if(z<40||y+r<-.35)continue;
    const u=x-west,v=z-north,reach=r+14;
    for(let j=Math.max(0,Math.floor(v-reach));j<Math.min(height,v+reach);j++){
      for(let i=Math.max(0,Math.floor(u-reach));i<Math.min(width,u+reach);i++){
        const k=j*width+i;
        values[k]=Math.min(values[k],hypot(i-u,j-v)-r+margin-5.86);
      }
    }
  }
  return (x,z)=>{
    const gap=structures(x,z);
    if(gap<=0)return gap;
    const u=x-west,v=z-north,i=Math.floor(u),j=Math.floor(v),k=i+j*width;
    const line=n=>mix(values[n],values[n+1],u-i);
    return Math.min(gap,mix(line(k),line(k+width),v-j)-margin);
  };
}

export const maxSpeed=8.6;
// Elevation needed to see the deck past a roof, tree crown or another
// vessel. Use the actual grove from this valley. The camera rises before
// an obstruction enters the sightline, then eases back down on either side.
function overlookLake(groundAt,grove){
  const obstacles=[
    [moon.x,moon.z+3.8,6.5,8.6],
    [willow.x-4.4,willow.z-5.9,5,10.1],
    ...vessels.slice(1).map(p=>[p.x,p.z,2.7,p.scale*9.3]),
    ...houses.filter(p=>p.z>26).map(p=>[p.x,p.z,hypot(p.w,p.d)*.5,p.y+3.5*p.levels+3]),
    ...orchard.filter(([,z])=>z>30).map(([x,z,paved])=>[x,z,3.7,(paved?3:groundAt(x,z))+11.8]),
    ...grove.filter(p=>p.z>29).map(p=>[p.x,p.z,.29*p.h,p.y+p.h+1.7])
  ];
  return ({x,z},angle,dist)=>{
    const dx=-sin(angle),dz=cos(angle);
    let rise=0;
    for(const [u,v,r,top] of obstacles){
      const a=u-x,b=v-z,along=a*dx+b*dz;
      if(along<=0||a*a+b*b>(dist+r+1.42)**2)continue;
      const range=Math.sqrt(a*a+b*b),near=range-r-1.42;
      const side=Math.acos(Math.min(1,along/range));
      const edge=Math.asin(Math.min(.77,(r+.44)/range));
      if(side>edge+1.06)continue;
      const over=Math.atan2(top-2.1,Math.max(2.6,near));
      const short=Math.acos(clamp(near/dist,0,1));
      const blend=smooth(Math.min(PI/2,edge+1.06),edge-.043,side);
      rise=Math.max(rise,Math.min(over,short)*blend);
    }
    // Clear the parapet and the lamps just inside the waterfront.
    for(let d=7;d<=dist;d+=3){
      const bank=quayDistance(x+d*dx,z+d*dz);
      if(bank<9)rise=Math.max(rise,smooth(9,0,bank)*Math.atan2(4.85,d));
    }
    return Math.min(1.1,rise);
  };
}
export function sailboat(groundAt,{rocks=[],grove=[]}={}){
  let space=null;
  const {x,z,angle}=vessels[0];
  const boat={x,z,angle,speed:0,turn:0,first:false,aboard:false,moored:0,blocked:false};
  function dockAt(){
    // Allow a generous approach from the open water, but never through
    // the pier or the island on the west side of the bathing steps.
    if(boat.x<street+14&&boat.x>street-16&&boat.z>64&&boat.z<96)return 0;
    if(boat.x>moon.x-9&&boat.x<moon.x+2&&boat.z>moon.z+5&&boat.z<moon.z+29)return 1;
    return -1;
  }
  function stop(){
    boat.speed=boat.turn=0;
    boat.blocked=false;
  }
  function board(){
    space??=soundLake(groundAt,rocks);
    stop();
    boat.aboard=true;
  }
  function land(index){
    const port=berths[index];
    if(!port||dockAt()!==index)return;
    stop();
    Object.assign(boat,{x:port.x,z:port.z,angle:port.angle,moored:index,aboard:false,first:false});
    return port.landing;
  }
  function step(dt,xInput,zInput){
    if(!boat.aboard)return;
    const steer=clamp(xInput,-1,1),drive=clamp(-zInput,-1,1);
    const n=Math.ceil(dt*60);
    for(let i=0;i<n;i++){
      const h=dt/n;
      const target=-steer*(1.18-.38*Math.abs(boat.speed)/maxSpeed);
      boat.turn=mix(boat.turn,target,1-Math.exp(-h*7.6));
      if(Math.abs(boat.turn)<.0004)boat.turn=0;
      boat.angle+=boat.turn*h;
      const dx=sin(boat.angle),dz=cos(boat.angle);
      const desired=drive*(drive>0?maxSpeed:3.91);
      const rate=drive*boat.speed<0?3.11:drive===0?1.47:1.84;
      const speed=mix(boat.speed,desired,1-Math.exp(-h*rate));
      if(Math.abs(speed)<.028&&!drive){
        boat.speed=0;boat.blocked=false;
        continue;
      }
      const {x,z}=boat;
      const direction=Math.sign(speed);
      const ahead=space(x+dx*direction*2.4,z+dz*direction*2.4);
      const gap=space(x,z);
      const limit=ahead<gap?1.22+(maxSpeed-1.22)*smooth(0,6.8,gap):maxSpeed;
      boat.speed=clamp(speed,-limit,limit);
      const step=boat.speed*h,u=x+dx*step,v=z+dz*step;
      boat.blocked=space(u,v)<0;
      if(boat.blocked)boat.speed=0;
      else{
        boat.x=u;boat.z=v;
        if(Math.abs(step)>.00001||boat.turn)boat.moored=-1;
      }
    }
    if(boat.turn)boat.moored=-1;
  }
  return Object.assign(boat,{board,stop,land,step,dockAt,overlook:overlookLake(groundAt,grove)});
}

// The lens follows the heading, not the hull's roll. The camera turns
// independently when the visitor drags, even while holding the tiller.
export function boatView(boat,look,t,rain,aspect,reduce){
  const yaw=PI-boat.angle+look.yaw;
  const bob=reduce?0:waterLevel(boat.x,boat.z,t,rain);
  if(boat.first){
    const pitch=clamp(-.17+look.pitch,-1.03,.96);
    const dx=sin(boat.angle),dz=cos(boat.angle);
    // Sit beside the forward sail, with the gunwale just in view.
    return {x:boat.x+3.24*dx-1.06*dz,z:boat.z+3.24*dz+1.06*dx,y:1.48+.68*bob,yaw,pitch};
  }
  const portrait=smooth(1.28,.46,aspect);
  const dist=22.7-portrait*1.15;
  const angle=yaw+.29;
  const pitch=clamp(-.41+look.pitch,-1.13,-Math.max(.11,boat.overlook(boat,angle,dist)));
  const reach=dist*cos(pitch);
  return {x:boat.x-sin(angle)*reach,z:boat.z+cos(angle)*reach,
    y:3.36-dist*sin(pitch)+.17*bob-1.65,yaw:angle,pitch:pitch+.064};
}
