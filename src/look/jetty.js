import {turned} from './carving.js';
import {T,V,TAU,mat} from '../atelier.js';

// Measure across the top and continue down the long edge. An actual gap
// stays between the two rounded shoulders. The side darkens with depth,
// even when the sun's shadow map cannot resolve the narrow opening.
const profiles=new Map();
function plank(length,thickness,width){
  const key=[length,thickness,width].join('/');
  if(profiles.has(key))return profiles.get(key);
  const g=new T.BoxGeometry(length,thickness,width,3,3,3),a=g.attributes;
  const p=new V(),n=new V(),half=[length/2,thickness/2,width/2],bevel=.012;
  for(let i=0;i<a.position.count;i++){
    p.fromBufferAttribute(a.position,i);
    n.set(0,0,0);
    for(let j=0;j<3;j++){
      const d=p.getComponent(j);
      if(Math.abs(d)>half[j]*.7)n.setComponent(j,Math.sign(d));
      p.setComponent(j,(half[j]-bevel)*Math.sign(d));
    }
    n.normalize();p.addScaledVector(n,bevel);
    a.position.setXYZ(i,p.x,p.y,p.z);a.normal.setXYZ(i,n.x,n.y,n.z);
    const end=Math.floor(i/16)<2;
    const across=end?p.z:p.z+Math.sign(p.z)*(half[1]-p.y);
    a.uv.setXY(i,end?half[1]-p.y:p.x,across/width);
  }
  profiles.set(key,g);return g;
}
const timber=[0x906345,0xa87852,0x8a5d41,0x9f6a43,0xb9855c,0x906048,0xad7d56,0xa86f4d];
export function floorboard(b,x,y,z,length,thickness,width,index){
  const key=(index*3+Math.floor(index/5))%timber.length;
  const part=plank(length,thickness,width);
  const out=b.buffer(mat.deck),start=out.uv.length;
  b.part(part,mat.deck,timber[key],x,y-thickness/2,z,1,1,1,null,[1,1]);
  const uv=out.uv;
  for(let i=start+1;i<uv.length;i+=2)uv[i]+=4*index;
}

export function board(b,x,z,index){
  floorboard(b,x,3.07,z,5.52,.22,.392,index);
  for(const across of [-2.24,2.24]){
    const u=x+across,v=z+.018*Math.sin(9.4*index+across);
    b.cyl(u,3.069,v,.041,.044,.005,0x4a3025,mat.plain,14);
    b.cyl(u,3.072,v,.029,.036,.009,0xb28a50,mat.brass,16);
    b.box(u,3.076,v,.041,.003,.007,0x39251c,mat.plain,[0,index*1.29+across,0]);
  }
}

// The index is constant over a board. Give each cut its own lengthwise
// grain with the same coordinates on the colour, normal and roughness maps.
export const deckUV=`
  float cut=floor(.25*uv.y+.5);
  faceUV.y=uv.y-4.*cut;
  vec2 phase=fract(cut*vec2(.61803,.38121));
  vMapUv=vec2(uv.x*.253,faceUV.y*.154)+phase;
  vNormalMapUv=vMapUv;
  vRoughnessMapUv=vMapUv;
`;
export const deckFinish=`
  vec2 fibres=vMapUv*vec2(2.733,3.71);
  float line=texture2D(map,fibres).r;
  float worn=texture2D(map,vMapUv*vec2(.513,1.49)).g;
  float edge=abs(faceUV.y);
  float joint=smoothstep(.446,.52,edge+.026*(line-.3));
  float lip=smoothstep(.397,.475,edge)*(1.-joint);
  float scour=.717+.617*line+.485*(worn-.23);
  diffuseColor.rgb*=mix(1.,clamp(scour,.63,1.54),1.-dust);
  diffuseColor.rgb+=vec3(.134,.094,.047)*lip*(.26+1.82*line)*(1.-dust);
  roughnessFactor=clamp(roughnessFactor+.25*(line-.29)+.07*joint,.173,.96);
`;
export const deckCrease=`
  float recess=1.-smoothstep(.508,.72,edge);
  outgoingLight*=mix(1.,.085+.17*recess,joint);
`;

// Fit the hardware inside the old cap clearance. Even the ends of the
// doubled hawser turn back into the post, away from the walking surface.
const hawsers=[];
function hawser(){
  if(!hawsers.length){
    for(const side of [-1,1]){
      const path=[];
      for(let i=0;i<=256;i++){
        const t=i/256,a=t*TAU*3.23,phase=t*TAU*33;
        const gather=Math.min(1,t*28,(1-t)*28);
        const r=.184+.012*gather+.008*side*Math.sin(phase)-.02*(1-gather);
        path.push(new V(r*Math.cos(a),.142+.137*t+.008*side*Math.cos(phase),r*Math.sin(a)));
      }
      hawsers.push(new T.TubeGeometry(new T.CatmullRomCurve3(path),230,.0131,5,false));
    }
  }
  return hawsers;
}
export function mooring(b,x,z,i){
  const post=i%3===0?0x673d2b:0x78472f,gold=0xd59b54,aged=0x936439;
  b.cyl(x,1.323,z,.175,.244,4.49,post,mat.wood,24);
  turned(b,x,3.07,z,[[.006,.171],[.011,.205],[.03,.207],[.041,.19],[.074,.185],[.078,.166]],
    0x3a3a38,mat.brass);
  for(const h of [.042,.381])b.cyl(x,3.07+h,z,.191,.191,.01,aged,mat.brass,24);
  if(i%3!==0){
    hawser().forEach((g,j)=>b.part(g,mat.wood,j?0xbb834a:0xd8aa6c,x,3.07,z,1,1,1,[0,i*1.17,0],[3,.12]));
  }
  const top=3.49;
  turned(b,x,top,z,[[0,.164],[.006,.208],[.014,.222],[.03,.223],[.038,.212],[.091,.211],
    [.099,.221],[.119,.222],[.129,.212],[.131,.182],[.124,.174],[.122,.157],[.126,.149],[.127,.001]],
    aged,mat.brass,32);
  b.cyl(x,top+.127,z,.142,.15,.005,0x2f5554,mat.brass,32);
  for(let j=0;j<8;j++){
    const a=TAU*j/8,dx=Math.sin(a),dz=Math.cos(a);
    b.oval(x+.209*dx,top+.065,z+.209*dz,.019,.016,.019,gold,mat.brass,null,8);
    if(j%2===0){
      b.cyl(x+.193*dx,top+.132,z+.193*dz,.012,.014,.006,0x48332a,mat.brass,10);
      b.box(x+.193*dx,top+.135,z+.193*dz,.018,.001,.004,0xc89458,mat.brass,[0,a,0]);
    }
    const reach=j%2===0?.123:.076;
    for(const s of [-1,1]){
      const tri=[[x,top+.131,z],[x+dx*reach,top+.131,z+dz*reach],
        [x+dx*.031+dz*s*.017,top+.131,z+dz*.031-dx*s*.017]];
      b.face(s<0?tri.reverse():tri,s<0?0xc4853c:0xffdc93,mat.brass);
    }
  }
  b.oval(x,top+.133,z,.024,.012,.024,gold,mat.brass,null,14);
}
