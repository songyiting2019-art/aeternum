import {mat,PI} from '../atelier.js';

const gilt=0xd79d4f,ivory=0xffd98d;
const edges=[0,.127,.38,.68,.887,1],simple=[0,.293,.707,1];

// Use the shelf and the backboard for the hidden bottom and rear. Fold
// the cover round the spine and close it with a single convex top.
export function boundVolume(b,l,y,z,w,h,d,tint,rng){
  const profile=rng?edges:simple,top=y+h,back=z-d,r=l+w,u=l+w*.5,bulge=rng?.026:.016;
  const corner=t=>[l+w*t,top,z+bulge*Math.sin(t*PI)];
  const edge=profile.map(corner);
  b.face([[l,top,back],...edge,[r,top,back]],0xb88a53,mat.plain);
  for(const x of [l,r]){
    const side=[[x,y,back],[x,y,z],[x,top,z],[x,top,back]];
    b.face(x===l?side:side.reverse(),tint,mat.plain);
  }
  for(let j=1;j<edge.length;j++){
    const [a,,c]=edge[j-1],[v,,e]=edge[j];
    b.face([[a,y,c],[v,y,e],edge[j],edge[j-1]],tint,mat.wood);
  }
  const p=z+bulge+.001;
  function band(at,a,height,tone,m=mat.plain,dz=0){
    const btm=at-height*.5,t=at+height*.5;
    b.face([[u-a,btm,p+dz],[u+a,btm,p+dz],[u+a,t,p+dz],[u-a,t,p+dz]],tone,m);
  }
  for(const at of [y+.049,top-.047])band(at,w*.288,.016,gilt,mat.brass);
  if(w<=(rng?.168:.123))return;
  band(top-.12,w*.336,.101,0x482725);
  for(let j=0;j<2;j++)band(top-.098-j*.032,w*(rng?.111+.151*rng():.227-.094*j),.008,ivory,mat.plain,.002);
  if(rng&&rng()>.44)b.face([[u-.026,y+.107,p],[u,y+.081,p],[u+.026,y+.107,p],[u,y+.133,p]],gilt,mat.brass);
}
