import {T,mat} from '../atelier.js';
import {clamp,smooth} from '../math.js';
import {streams} from '../terrain.js';

function filtered(data,w,h,format){
  const map=new T.DataTexture(data,w,h,format);
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;map.unpackAlignment=1;
  return map;
}

// Paint a smooth velocity field from the very same branches and widths
// the terrain builder cuts into the valley. Overlap tangents at a bend,
// slow down along each bank, then let the current diffuse into the lake.
export function current(x,z){
  if(z< -57||z>66||x>77)return [0,0];
  let u=0,v=0,weight=0,speed=0;
  for(const {a,b,y,dx,dz,dy,inv} of streams){
    const t=clamp(((x-a)*dx+(z-b)*dz)*inv,0,1);
    const width=y+t*dy;
    const dist=((x-a-t*dx)**2+(z-b-t*dz)**2)/(width*width);
    if(dist>=2.9)continue;
    const w=(1-dist/2.9)**2;
    const k=w*Math.sqrt(inv);
    u+=k*dx;v+=k*dz;weight+=w;
    speed=Math.max(speed,(1-.81*smooth(0,1.76,dist))*clamp(1.158-width*.055,.32,1));
  }
  if(!weight)return [0,0];
  const k=speed*smooth(0,.29,weight)*smooth(65,48,z)*smooth(-154,-119,x)/weight;
  return [u*k,v*k];
}

export function soundings(columns,pos,bed){
  const data=new Uint8Array(columns*columns*4);
  for(let i=0,j=0;i<data.length;i+=4,j+=3){
    const [u,v]=current(pos[j],pos[j+2]);
    // Red preserves the original low-frequency shoreline sample used by
    // cliff lighting. Green holds *signed* depth after dipping the lake bed.
    data[i]=Math.round(255*clamp(-pos[j+1]/3.65,0,1));
    data[i+1]=Math.round(255*clamp((3-bed[j+1])/24,0,1));
    data[i+2]=128+Math.round(127*u);
    data[i+3]=128+Math.round(127*v);
  }
  return filtered(data,columns,columns,T.RGBAFormat);
}

// Intersect the permanent harbour geometry with still water once. Only
// the cut lines matter. A plan view of the town would include the bridge
// deck, confuse it with a dam and leave a foam stripe across the river.
export function bankDistance(world){
  const scale=matchMedia('(pointer:fine)').matches?8:6,w=240*scale,h=160*scale;
  const field=new Uint8Array(w*h);
  const reach=.94*scale;
  const draw=(x,z,u,v)=>{
    x=(x+120)*scale-.5;z=(z+54)*scale-.5;
    u=(u+120)*scale-.5;v=(v+54)*scale-.5;
    const lo=Math.max(0,Math.ceil(Math.min(x,u)-reach)),hi=Math.min(w-1,Math.max(x,u)+reach);
    const bottom=Math.max(0,Math.ceil(Math.min(z,v)-reach)),top=Math.min(h-1,Math.max(z,v)+reach);
    const dx=u-x,dz=v-z,inv=1/Math.max(.0001,dx*dx+dz*dz);
    for(let j=bottom;j<=top;j++)for(let i=lo;i<=hi;i++){
      const t=clamp(((i-x)*dx+(j-z)*dz)*inv,0,1);
      const d=Math.sqrt((i-x-dx*t)**2+(j-z-dz*t)**2);
      const k=j*w+i;
      field[k]=Math.max(field[k],Math.round(255*(1-d/reach)));
    }
  };
  const solids=new Set([mat.terrain,mat.stone,mat.dressed,mat.wood]);
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  world.updateWorldMatrix(true,true);
  world.traverse(obj=>{
    if(!obj.isMesh||obj.isInstancedMesh||!obj.castShadow||!solids.has(obj.material))return;
    const g=obj.geometry;
    if(!g.index)return;
    if(!g.boundingBox)g.computeBoundingBox();
    const bounds=g.boundingBox.clone().applyMatrix4(obj.matrixWorld);
    if(bounds.min.y>=0||bounds.max.y<0)return;
    // Only the canonical geometry defines the shoreline, never LOD copies.
    const p=g.attributes.position,ind=g.index.array.subarray(0,g.userData.tiers?.[2]);
    // Almost all stonework is already batched in town coordinates.
    // Discard dry and fully submerged faces before the three transforms.
    const m=obj.matrixWorld.elements,level=m[1]===0&&m[9]===0;
    for(let k=0;k<ind.length;k+=3){
      if(level){
        const low=m[5]*p.getY(ind[k])+m[13]<0;
        if(low===(m[5]*p.getY(ind[k+1])+m[13]<0)&&low===(m[5]*p.getY(ind[k+2])+m[13]<0))continue;
      }
      a.fromBufferAttribute(p,ind[k]).applyMatrix4(obj.matrixWorld);
      b.fromBufferAttribute(p,ind[k+1]).applyMatrix4(obj.matrixWorld);
      c.fromBufferAttribute(p,ind[k+2]).applyMatrix4(obj.matrixWorld);
      const i=a.y<0,j=b.y<0,l=c.y<0;
      if(i===j&&j===l)continue;
      const first=j===l?a:i===l?b:c;
      const second=first===a?b:a,third=first===c?b:c;
      second.lerp(first,second.y/(second.y-first.y));
      third.lerp(first,third.y/(third.y-first.y));
      draw(second.x,second.z,third.x,third.z);
    }
  });
  return filtered(field,w,h,T.RedFormat);
}
