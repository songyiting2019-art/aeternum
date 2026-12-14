import {street,quayZ} from '../layout.js';
import {random,mix} from '../math.js';

// All streets follow the same laying-out lines, even when an alley changes
// gradient, a bridge turns a corner, or a porch splits a row in two.
const step=.319,pitch=.449;
const edge=(i,j)=>pitch*(i+(j&1)*.496+.117*Math.sin(j*7.284+i*39.13)+.059*Math.cos(i*3.85-j*9.3));
const course=j=>j*step+.037*Math.sin(3.9513*j)+.012*Math.cos(7.01*j);
// Occasionally the mason spans two modules with one long block. Decide
// ownership in global row coordinates, including on opposite sides of a cut.
function score(i,j){
  let u=Math.imul(i+23811,0x45d9f3b)^Math.imul(j+817,0x278dde6d);
  u=Math.imul(u^u>>>16,0x45d9f3b);
  return (u^u>>>16)>>>0;
}
function pair(i,j){
  const n=score(i,j);
  return n>0xd2400000&&n>score(i-1,j)&&n>score(i+1,j);
}
function footfall(x,z){
  const streetWear=z<55?Math.abs(x-street):100;
  const lake=quayZ(x);
  const axis=Math.min(streetWear,lake===null?100:Math.abs(z-lake));
  // Two softer worn tracks, with a shallow crown between them. Keep
  // rougher stones immediately beside the railings and the house walls.
  const bend=.127*Math.sin(x*.45+z*.431)+.087*Math.sin(x*.72-z*.661);
  return .094+.547*Math.exp(-axis*axis*.297)+.378*Math.exp(-((axis-1.13+bend)**2)*5.93);
}
export const reach=1.12;
export const inPlane=(a,b,x,z)=>(x-a.x)*(b.z-a.z)-(z-a.z)*(b.x-a.x);

// Clip the actual bevel triangles. Two adjoining decks cut the same stone
// at precisely the same point, including the subtle crown on its upper face.
function clip(poly,a,b){
  const out=[];
  let prev=poly.at(-1),d=inPlane(a,b,prev[0],prev[1]);
  for(const now of poly){
    const f=inPlane(a,b,now[0],now[1]);
    if((f>=0)!==(d>=0)){
      const t=d/(d-f);
      out.push(prev.map((v,j)=>mix(v,now[j],t)));
    }
    if(f>=0)out.push(now);
    d=f;prev=now;
  }
  return out;
}
export const cellSize=9;
function lay({polygon,dx,dz,min,max},chunk,shades){
  const p=polygon[0];
  const height=(x,z)=>p.y+dx*(x-p.x)+dz*(z-p.z);
  const box={min:{x:min.x,z:min.z},max:{x:max.x,z:max.z}};
  const sides=polygon.map((a,i)=>[a,polygon[(i+1)%polygon.length]]);
  const {x0,z0}=chunk;
  box.min.x=Math.max(box.min.x,x0-.24);box.min.z=Math.max(box.min.z,z0-.13);
  box.max.x=Math.min(box.max.x,x0+cellSize+reach);box.max.z=Math.min(box.max.z,z0+cellSize+.49);
  for(let j=Math.floor(box.min.z/step)-1;j<=Math.ceil(box.max.z/step);j++){
    const n=course(j),s=course(j+1);
    if(n>=box.max.z||s<=box.min.z||n<z0||n>=z0+cellSize)continue;
    for(let i=Math.floor(box.min.x/pitch)-4;i<=Math.ceil(box.max.x/pitch);i++){
      if(pair(i-1,j))continue;
      const w=edge(i,j),e=edge(i+(pair(i,j)?2:1),j);
      if(w>=box.max.x||e<=box.min.x||w<x0||w>=x0+cellSize)continue;
      const cuts=[];
      let skip=false;
      for(const [a,b] of sides){
        const x=b.z>a.z?e:w,z=b.x>a.x?n:s;
        if(inPlane(a,b,x,z)<.00000001){skip=true;break;}
        if(inPlane(a,b,w+e-x,n+s-z)<0)cuts.push([a,b]);
      }
      if(skip)continue;
      const seed=Math.imul(i+4085,48729207)^Math.imul(j+5142,893485101);
      const rnd=random(seed);
      const tint=shades[Math.floor(rnd()*shades.length)];
      const z=(n+s)/2,x=(w+e)/2;
      const traffic=footfall(x,z),wear=traffic*(.74+.26*rnd());
      const lift=.0097+rnd()*.0063-wear*.003;
      const batter=.36+.87*rnd(),joints=.002+.004*rnd();
      const bright=.841+rnd()*.176+.166*wear;
      function write([u,v,h,nx,ny,nz,k]){
        const gain=k*bright;
        chunk.pos.push(u,height(u,v)+h,v);
        // The second parameter measures wear from the edge to the crown.
        // Stone grain itself is projected from world position by the material.
        chunk.uv.push(256+u*.94,Math.min(1,(h+.0036)/(lift+.0036))*(.62+.38*wear));
        const len=32767/Math.hypot(nx,ny,nz);
        chunk.norm.push(nx*len,ny*len,nz*len);
        chunk.col.push(65535*tint.r*gain,65535*tint.g*gain,65535*tint.b*gain);
      }
      function tri(a,b,c){
        let poly=[a,b,c];
        for(const side of cuts){
          poly=clip(poly,...side);
          if(poly.length<3)return;
        }
        const k=chunk.pos.length/3;
        for(const v of poly)write(v);
        for(let l=2;l<poly.length;l++)chunk.ix.push(k,k+l-1,k+l);
      }
      const up=[x+(rnd()-.5)*.083,z+(rnd()-.5)*.079,lift+.007-.0082*wear,
        -dx+(rnd()-.5)*.037,1,-dz+(rnd()-.5)*.046,1.067];
      const outer=[],inner=[];
      for(let corner=0;corner<4;corner++){
        const east=corner>=2,south=corner===1||corner===2;
        const a=east?e:w,b=south?s:n;
        const u=east?-1:1,v=south?-1:1;
        // Keep both shoulders clear of the mortar. Sharing the inset
        // keeps the inner diagonal parallel even on a long, narrow slab.
        const chip=.021+rnd()**1.79*.035*batter+.011*wear;
        const bevel=.006+.012*rnd()*batter+.007*wear;
        const fracture=rnd()<.173&&(score(i,j)&3)===corner?1.54:1;
        for(let k=0;k<2;k++){
          const turn=(corner+k)%2;
          const gap=joints+.006*rnd()**2;
          const left=turn?gap:Math.min(chip*fracture,.45*(e-w)-.023);
          const top=turn?Math.min(chip*(.794+.426*rnd()),.45*(s-n)-.023):gap;
          const nx=-u*(turn?1:.22),nz=-v*(turn?.22:1);
          outer.push([a+u*left,b+v*top,-.0036,nx*.79-dx,.56,nz*.79-dz,.53]);
          inner.push([a+u*(left+bevel),b+v*(top+bevel),lift-.0027*rnd(),
            nx*(.204-.117*wear)-dx,1,nz*(.204-.117*wear)-dz,.887+rnd()*.188]);
        }
      }
      // A few long faces are nicked midway down the edge. Build the
      // notch before clipping so the two sides of a slope share it.
      if(e-w>.724||rnd()<.101)for(const side of [7,3]){
        if(rnd()<.39)continue;
        const t=.24+.52*rnd(),dir=side===3?-1:1;
        const lost=.005+rnd()**2*.034;
        for(const ring of [outer,inner]){
          const m=ring[side].map((v,j)=>mix(v,ring[(side+1)%8][j],t));
          m[1]+=dir*lost;
          if(ring===inner){m[2]-=lost*.187;m[6]*=.876;}
          ring.splice(side+1,0,m);
        }
      }
      const count=inner.length;
      if(!cuts.length){
        const k=chunk.pos.length/3;
        write(up);outer.forEach(write);inner.forEach(write);
        for(let l=1;l<=count;l++){
          const a=k+l,b=k+l%count+1;
          chunk.ix.push(k,a+count,b+count,a,b,b+count,a,b+count,a+count);
        }
      }else for(let l=0;l<count;l++){
        const m=(l+1)%count;
        tri(up,inner[l],inner[m]);
        tri(outer[l],outer[m],inner[m]);tri(outer[l],inner[m],inner[l]);
      }
    }
  }
}

// Only final attribute storage crosses threads. The worker and the direct
// path use exactly the same clipping and typed array conversion.
const chunk={pos:[],norm:[],uv:[],col:[],ix:[]};
export function pavingCell({x0,z0,polys,shades}){
  chunk.x0=x0;chunk.z0=z0;
  const {pos,norm,uv,col,ix}=chunk;
  pos.length=norm.length=uv.length=col.length=ix.length=0;
  for(const polygon of polys)lay(polygon,chunk,shades);
  if(!ix.length)return null;
  const Index=pos.length/3>65535?Uint32Array:Uint16Array;
  return {pos:new Float32Array(pos),norm:new Int16Array(norm),uv:new Float32Array(uv),
    col:new Uint16Array(col),ix:new Index(ix)};
}
