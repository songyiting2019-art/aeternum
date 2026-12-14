import {houses} from './settlement.js';
import {stations,decks} from './districts.js';
import {tunnels,railPose,carPose,carCount} from './rail-line.js';
import {keep,belfryY} from './layout.js';
import {T} from './atelier.js';

// Upper surface seen by a falling drop. A single byte stores the roof
// height in quarter metres. Work only inside the bounds of each footprint.
const half=160,scale=3;
export const width=half*2*scale;
export function coverMap(){
  const map=new Uint8Array(width*width);
  function roof({x,z,yaw=0},w,d,level){
    const c=Math.cos(yaw),s=Math.sin(yaw),span=Math.hypot(w,d)*.5;
    const low=p=>Math.max(0,Math.floor((p-span+half)*scale));
    const high=p=>Math.min(width-1,Math.ceil((p+span+half)*scale));
    const i0=low(x),i1=high(x),j0=low(z),j1=high(z),alt=Math.ceil(level*4);
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
      const a=(i+.5)/scale-half-x,b=(j+.5)/scale-half-z;
      if(Math.abs(a*c-b*s)>w*.5||Math.abs(a*s+b*c)>d*.5)continue;
      const k=j*width+i;
      map[k]=Math.max(map[k],alt);
    }
  }
  for(const h of houses)roof(h,h.w+.624,h.d+.686,h.y+h.levels*3.42+1.23);
  roof({x:keep.x-10,z:keep.z-16.62},15.75,13.45,keep.y+15.76);
  roof({x:22,z:24.1},8.13,8.03,belfryY+19.7);
  const p=decks[1];
  roof({x:p.x,z:p.z+3.8},11.29,6.98,p.y+3.644);
  for(const s of stations){
    roof({...s.at(0,7.611),yaw:s.yaw},9.611,6.614,s.deck+4.272);
    roof({...s.at(0,-.244),yaw:s.yaw},13.343,9.774,s.deck+4.51);
  }
  for(const [start,end] of tunnels)for(let u=start;u<end;u+=1.28){
    const p=railPose(u);
    roof(p,2.76,6.727,p.y+6.62);
  }
  return map;
}
export function overhead(map,x,z){
  const i=Math.floor((x+half)*scale),j=Math.floor((z+half)*scale);
  return (map[j*width+i]||0)*.25;
}
export function carriageCovers(positions,axes,head){
  for(let i=0;i<carCount;i++){
    const {x,y,z,yaw,pitch}=carPose(head,i);
    positions[i].set(x,y,z,Math.tan(pitch));
    axes[i].set(Math.cos(yaw),-Math.sin(yaw));
  }
}
// The cover handed to the glass globe: rain and snow stop on roofs,
// station canopies, tunnels and the moving carriages.
export function precipitationCover(){
  const shelter=new T.DataTexture(coverMap(),width,width,T.RedFormat);
  shelter.needsUpdate=true;
  const cars=Array.from({length:carCount},()=>new T.Vector4());
  const axles=Array.from({length:carCount},()=>new T.Vector2());
  return {glsl:roofTest,uniforms:{shelter:{value:shelter},cars:{value:cars},axles:{value:axles}},
    update(state){carriageCovers(cars,axles,state.track);}};
}
export const roofTest=`
  uniform sampler2D shelter;
  uniform vec4 cars[${carCount}];
  uniform vec2 axles[${carCount}];
  bool sheltered(vec3 p){
    float h=texture2D(shelter,p.xz/${(2*half).toFixed(1)}+.5).r*63.75;
    if(p.y<h)return true;
    for(int i=0;i<${carCount};i++){
      vec3 q=p-cars[i].xyz;
      float u=dot(q.xz,axles[i]),v=dot(q.zx,axles[i]*vec2(1.,-1.));
      bool cover=abs(v)<1.623 && abs(u)<3.49;
      if(i>0 && abs(u)<4.16 && abs(v)<.876)cover=true;
      if(cover && q.y<4.137+u*cars[i].w)return true;
    }
    return false;
  }
`;
