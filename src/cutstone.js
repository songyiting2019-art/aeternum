import {mat,mix} from './atelier.js';
import {offset} from './polyline.js';

// Coordinates in a plan are [x,z]. Base and crown can be elevations or
// functions of plan position (e.g. a sloping coping over a vertical wall).
export const dressed=()=>mat.dressed??mat.stone;
export const flag=0xcab598,limestone=0xe6d5b6,ashlar=0xb29b81,bed=0x79665c;
export const tints=[0xc7b396,0xd1bfa3,0xc9b69c,0xd8c5a8,0xcebaa2];
export const rect=(x0,x1,z0,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
const at=(y,x,z)=>typeof y==='function'?y(x,z):y;
const row=(plan,y,delta=0)=>plan.map(([x,z])=>[x,at(y,x,z)+delta,z]);
function ring(b,lo,hi,c,m){
  for(let i=0;i<lo.length;i++){
    const j=(i+1)%lo.length;
    b.face([lo[i],hi[i],hi[j],lo[j]],c,m);
  }
}
function orient(plan){
  const [[x,z],[a,b]]=plan,[u,v]=plan.at(-1);
  return (a-x)*(v-z)>(b-z)*(u-x)?plan:plan.slice().reverse();
}
export function stone(b,plan,base,top,color=ashlar,material=mat.stone,bevel=0){
  // Leave the bedding below the dressed thresholds and stone rings.
  // The individual setts rise 13-19 mm above this mortar, flush with grade.
  const inset=mat.art&&material===mat.paving?.014:0;
  const shape=orient(plan),bottom=row(shape,base),sides=row(shape,top,-bevel-inset);
  b.face(bottom,color,material);
  ring(b,bottom,sides,color,material);
  if(bevel){
    // Inset every edge by the same distance even for mitred corner stones.
    const inner=offset([shape.at(-1),...shape,shape[0]],bevel).slice(1,-1);
    const crown=row(inner,top);
    ring(b,sides,crown,color,material);
    b.face(crown.reverse(),color,material);
  }else b.face(sides.reverse(),color,material);
}
export function block(b,x,y,z,w,h,d,c=flag,bevel=.016,m=dressed()){
  if(mat.art&&bevel&&m===mat.dressed){
    b.box(x,y,z,w,h,d,c,m,null,bevel);
  }else stone(b,rect(x-w/2,x+w/2,z-d/2,z+d/2),y-h/2,y+h/2,c,m,bevel);
}
export const between=([x,z],[u,v],t)=>[mix(x,u,t),mix(z,v,t)];
export const distance=([x,z],[u,v])=>Math.hypot(u-x,v-z);

// Cut each stone between two parallel edges. Both sides use the same
// division of the centre line. Closed mitres share their full cross section.
export function course(b,edge,inner,outer,base,top,color=ashlar,material=mat.stone,
                       {length=Infinity,joint=0,bevel=0}={}){
  const a=offset(edge,inner),c=offset(edge,outer);
  for(let i=1;i<edge.length;i++){
    const lengthA=distance(a[i-1],a[i]),lengthC=distance(c[i-1],c[i]);
    const n=Math.max(1,Math.round((lengthA+lengthC)*.5/length));
    for(let j=0;j<n;j++){
      const start=j/n,end=(j+1)/n,ga=joint/2/lengthA,gc=joint/2/lengthC;
      const plan=[between(a[i-1],a[i],start+ga),between(a[i-1],a[i],end-ga),
        between(c[i-1],c[i],end-gc),between(c[i-1],c[i],start+gc)];
      const tint=Array.isArray(color)?color[(i*3+j*2)%color.length]:color;
      stone(b,plan,base,top,tint,material,bevel);
    }
  }
}

const noseOffset=.012,noseExtra=.015;
export const overhang=noseOffset+noseExtra*.5;

// A pitch line through the middle of each tread keeps the climb smooth.
// The rounded front is the edge of the actual slab, not a raised stripe.
export function tread(b,x,y,z,width,depth,base,index=0,nose=1){
  const seam=.007;
  const count=Math.max(1,Math.ceil(width/1.43)),piece=width/count;
  const thick=.098;
  // Carry the mortar bed under the joint at the very front of the nose.
  stone(b,rect(x-width/2,x+width/2,z-depth/2+Math.min(0,nose)*.007,z+depth/2+Math.max(0,nose)*.007),base,y-.027,0x907b66);
  for(let i=0;i<count;i++){
    const joint=k=>x+piece*(k-count*.5+(mat.art&&k&&k<count?.193*Math.sin(index*2.331+k*4.157):0));
    const left=joint(i),right=joint(i+1),dx=(left+right)*.5;
    const tint=tints[(i*2+index*3)%tints.length];
    block(b,dx,y-thick/2,z+noseOffset*nose,right-left-seam,thick,nose?depth+noseExtra:depth-seam,tint,mat.art?.017:.012);
  }
}
