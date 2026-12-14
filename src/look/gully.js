import {T,random} from '../atelier.js';
import {ravines,cataract} from '../gorges.js';
import {nearestRail} from '../rail-line.js';

// Follow the exposed seams from the tunnel crowns to the lower fan.
// Sample at each foot, not just at the centre of the ledge.
function ledges(land,crags,stone){
  const rng=random(7312),{at}=cataract;
  const cuts=[[-24,8,8],[-18,10,6],[17,7,6],[22,9,7],[27,11,5],
    [-16,15,6],[-13,18,4],[17,17,5],[-9,-18,5],[9,-16,5],
    [13,-20,6],[17,-17,7],[16,-13,4],[24,-13,5],[-22,-14,6]];
  for(const [a,b,n] of cuts)for(let k=0;k<n;k++){
    const u=a+k*.723+(rng()-.5)*1.3,v=b+(rng()-.5)*2.34+.31*k;
    const [x,z]=at(u,v),y=land(x,z),w=1.11+1.31*rng();
    if((nearestRail(x,z)?.offset??20)<3.19+w*1.69)continue;
    const slope=Math.hypot(land(x+.5,z)-land(x-.5,z),land(x,z+.5)-land(x,z-.5));
    if(k%3&&slope>1)crags.add(x,y+w*.96,z,slope,w*1.18,true);
    else stone(x,y-w*.21,z,w,w*(.72+.84*rng()),.81*w);
  }
}

// Use the existing crag and granite instances. Long striations follow the
// grade of the bank. Smaller scree clusters gather at bends in the current.
export function scree(land,crags,stone){
  const rnd=random(9741);
  for(const g of ravines){
    const {p,at,bend,reach,head}=g;
    for(let j=0;j<154;j++){
      const side=j%2?1:-1,v=(head+reach)*rnd()-head;
      const u=bend(v)+side*(2.79+Math.pow(rnd(),1.3)*12.37);
      const [x,z]=at(u,v);
      if(x*x+z*z>148**2)continue;
      const y=land(x,z);
      if(y< -1.57||y>p.y+5)continue;
      const w=(.61+rnd()*1.6)*(y>3?1.39:.764);
      const rail=nearestRail(x,z);
      if(rail&&rail.offset<3.18+1.69*w&&y+w>rail.y-7.2)continue;
      if(Math.abs(v)<4.91&&Math.abs(Math.abs(u)-5.87)<w+1.17)continue;
      const slope=Math.hypot(land(x+.45,z)-land(x-.45,z),land(x,z+.45)-land(x,z-.45));
      if(y>2.63&&slope>.918&&j%3){
        crags.add(x,y+w*.45,z,slope,w,j%12===1);
      }else if(slope>.86||y<1.41){
        stone(x,y-.31*w,z,w,w*(.79+rnd()*.741),w*.76);
      }
    }
    if(g!==cataract)continue;
    ledges(land,crags,stone);
    for(const [u,v,y,w,h] of [[-7,-20,24,3.3,5.6],[2.86,-20.1,24,3.4,6.2],
      [-5.32,-15,10.7,2.76,4.34],[3.74,-16,13,3,5],[-4.61,-13.92,9.67,2.95,3.71],
      [5.74,-10,4.42,2.87,5.11],[-1.36,-8.31,.68,1.54,1.29],[4.2,-6,.41,1.63,1.47]]){
      const [x,z]=at(u,v);
      stone(x,y,z,w,h,w*.881);
    }
  }
}

// A headwater, falls and the churning water under the last step share
// one indexed surface. UV.y measures elapsed flight time, in seconds.
export function torrent(){
  const points=[],uv=[],ix=[];
  function sheet(u0,v0,h,u1,v1,drop,width,phase,columns=14,head=false){
    const n=16,feed=head?8:0;
    for(let i=-feed;i<=n;i++)for(let j=0;j<=columns;j++){
      const t=i/n,f=j/columns-.5,wave=Math.cos(f*38+phase)*.14+Math.sin(f*17)*.116;
      // Carry the same vertices over the first lip. Two coplanar sheets
      // would leave a straight edge across the current from a carriage.
      const s=i<0?-i/feed:0,jump=Math.max(0,t);
      const speed=jump*(drop>1?Math.sqrt(drop/4.91):1);
      const [x,z]=cataract.at(u0+jump*(u1-u0)+1.49*s+f*width*(.8+.27*jump-.504*s),
        v0+jump*(v1-v0)-7.32*s+1.76*t*wave);
      const a=points.length/3;
      points.push(x,h-drop*jump*jump+7.45*s*(2-s)+wave*(drop>1?.875:.092),z);
      uv.push(f+.5,phase+speed-s*1.247+wave*.16);
      if(i>-feed&&j)ix.push(a-columns-2,a-1,a,a-columns-2,a,a-columns-1);
    }
  }
  sheet(-3.17,-20.26,25.74,-2.11,-14.55,15.64,6.37,0,14,true);
  sheet(-1.68,-22.14,26.41,-.9,-14.1,15.91,2.64,1.9,6);
  sheet(-2.27,-15.78,11.78,1.22,-6.75,12.38,5.18,1.69);
  sheet(.01,-15.65,11.97,3.46,-7.54,12.7,2.7,3.1,7);
  sheet(1.51,-7.91,.132,1.07,-4.45,.191,5.86,3.27);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(ix);
  return g;
}
