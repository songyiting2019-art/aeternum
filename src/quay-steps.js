import {mat,clamp,mix,smooth} from './atelier.js';
import {stone,tints,dressed,ashlar} from './cutstone.js';
import {shoreAt,doorPoint} from './settlement.js';
import {noise} from './terrain.js';

// Sections in house space. The return kerb projects 254 mm towards
// the path and 33 mm towards the garden. Align its centre with the
// sloping cheek of the stairs, with a single joint at the change of pitch.
export const cheek=.106,capHalf=.126,capRise=.139;
export const toeWidth=h=>h.yard.half+cheek+(.254-.033)*.5;
export function joint(h,side){
  const u=side*toeWidth(h),foot=doorPoint(h,u,h.yard.out);
  const corner=doorPoint(h,u,shoreAt(h,u));
  return {x:corner.x,foot:[foot.x,foot.z]};
}

// The last course is laid parallel to the surveyed quay, even on an
// oblique apron. The rounded header runs right up to the clipped setts.
export function shoreApron(b,h,level){
  const {out}=h.yard,w=toeWidth(h);
  const slope=(shoreAt(h,w)-shoreAt(h,-w))/(2*w);
  const lip=.156*Math.hypot(1,slope);
  const n=Math.max(1,Math.round((shoreAt(h,0)-out-lip)/.697));
  const point=(u,v)=>[u,shoreAt(h,u)-v];
  const full=[[-w,out],[w,out],point(w,0),point(-w,0)];
  const at=(u,k)=>[u,mix(out,shoreAt(h,u)-lip,k/n)];
  stone(b,full,level-4.41,level-.027,0x947f6d);
  for(let i=0;i<n;i++){
    const seam=.117*Math.sin(i*4.1+h.seed);
    for(const [a,c] of [[-w,seam],[seam,w]]){
      const l=a+.004,r=c-.004;
      const plan=[at(l,i+.006),at(r,i+.006),at(r,i+.994),at(l,i+.994)];
      stone(b,plan,level-.085,level,tints[(i*3+(a<-.5?3:0))%5],dressed(),.012);
    }
  }
  const span=w-.205;
  for(let i=0;i<5;i++){
    const a=span*(2*i/5-1)+.003,c=span*(2*(i+1)/5-1)-.003;
    const plan=[point(a,lip-.004),point(c,lip-.004),point(c,0),point(a,0)];
    stone(b,plan,level-.081,level+.008,i%2?ashlar:0xb8a28b,dressed(),.009);
  }
  if(mat.art){
    for(const s of [-1,1]){
      const u=s*span*.8;
      b.cyl(u,level+.009,shoreAt(h,u)-lip/2,.021,.026,.008,0xc99d54,mat.brass,10);
    }
  }
}

export const bedStart=h=>h.yard.half+cheek+capHalf-.056;
export const bedEnd=h=>h.w*.5+.439;
export const bedRun=(h,u)=>shoreAt(h,u)+.062;
export const bedBack=.013;

// Both ends of the turf run into masonry, below the cap. Blend into
// a free mound in the middle and dip under the hillside on the open side.
export function soilHeight(h,x,z,t,f,floor,v){
  const {out,tread,rise,steps,low}=h.yard;
  const grain=noise(x*1.8,z*2.3);
  const dist=t*(bedEnd(h)-bedStart(h));
  const pitch=low+rise*clamp((out-v)/tread,0,steps);
  const toe=low+.019+.058*grain;
  const edge=Math.min(pitch+.013+.058*grain,toe+Math.max(0,out-v)*.85);
  const crest=mix(h.y-.226,toe,f)+(.332+.142*grain)*Math.sin(f*Math.PI);
  const border=mix(edge,crest,smooth(.096,1.087,dist));
  const soil=Math.min(border,toe+(1-f)*2.98);
  return mix(soil,Math.min(floor-.23,soil-.228),smooth(.768,1,t));
}
