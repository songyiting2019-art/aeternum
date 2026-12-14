import {packShapes} from './runtime/shape-instances.js';
import {silhouette,extendPanels} from './runtime/silhouette.js';
import {groupStaticRanges} from './runtime/static-ranges.js';
import * as T from '../vendor/three.module.min.js';

// A block shares vertex storage across all its detail levels. Only the
// index ranges change. Never divide a triangle, or remove large surfaces
// (even if they happen to be thin, like the deck of a viaduct).
// Only the main camera needs individual setts, leaves, roof tiles and
// furniture. Their continuous backing surfaces stay in every reflection.
export const detailLayer=1,desktopLayer=2,keepLayer=3;
const size=32;
export function recordPart(out,base,detail,geometry,transform,bevel){
  const {positions:p,elements,vertices}=out;
  let ax=Infinity,ay=ax,az=ax,bx=-ax,by=bx,bz=bx;
  for(let j=base*3;j<vertices*3;j+=3){
    const x=p[j],y=p[j+1],z=p[j+2];
    ax=Math.min(x,ax);ay=Math.min(y,ay);az=Math.min(z,az);
    bx=Math.max(x,bx);by=Math.max(y,by);bz=Math.max(z,bz);
  }
  const key=Math.floor((ax+bx)*.5/size)+','+Math.floor((az+bz)*.5/size);
  const span=Math.max(bx-ax,by-ay,bz-az);
  const level=Math.max(detail,span<.22?2:span<.59?1:0);
  const areas=out.areas??=new Map();
  if(!areas.has(key))areas.set(key,{
    bounds:new T.Box3(),layers:[[],[],[]],spans:[],count:0,length:0,swaps:new Map(),positions:[],panels:[],proxySize:0
  });
  const area=areas.get(key),{bounds,layers,spans}=area;
  bounds.min.x=Math.min(ax,bounds.min.x);bounds.max.x=Math.max(bx,bounds.max.x);
  bounds.min.y=Math.min(ay,bounds.min.y);bounds.max.y=Math.max(by,bounds.max.y);
  bounds.min.z=Math.min(az,bounds.min.z);bounds.max.z=Math.max(bz,bounds.max.z);
  // Geometry is appended in part order. Keep runs instead of a second
  // copy of every index, and make each block's indices start at zero.
  const end=vertices,start=out.start||0,shift=area.count-base;
  if(spans.at(-1)===base)spans[spans.length-1]=end;
  else spans.push(base,end);
  const layer=layers[level];
  if(level===0&&geometry)silhouette(area,area.count,start,geometry,transform,bevel);
  const swap=area.swaps.get(start);
  if(level===0)area.proxySize+=swap?swap.index.length:elements-start;
  if(!swap&&layer.at(-2)===start&&layer.at(-1)===shift&&!area.swaps.has(layer.at(-3)))layer[layer.length-2]=elements;
  else layer.push(start,elements,shift);
  area.count+=end-base;
  area.length+=elements-start;
  out.start=elements;
  return {area,first:area.count-(end-base),level,tail:swap?.tail?swap.base:-1};
}
// Area builders have already applied the placement to every vertex.
// Movable models, individual rooms and vehicles keep their local transforms.
export function fixedAreas(group){
  group.matrixAutoUpdate=false;
  for(const mesh of group.children)mesh.matrixAutoUpdate=false;
}
const far=0,mid=1,near=2;
// Both paths use the same cut points, including the full-detail film mode.
export function levelFor(camera,viewDistance){
  const scale=camera.isPerspectiveCamera?camera.projectionMatrix.elements[5]/1.57:1;
  return camera.userData.reflection?(viewDistance>41?far:mid):
    viewDistance>134*scale?far:viewDistance>52*scale?mid:near;
}
// One draw for a whole set of identical fittings. Test the closest edge
// of the *full* set, before instance culling. A close view of any member
// keeps every one at full detail, including the cached shadow pass.
export function instanceRanges(mesh,count){
  const geo=mesh.geometry,box=new T.Box3(),farCount=geo.index.count-count;
  mesh.computeBoundingBox();
  const close=()=>geo.setDrawRange(0,count);
  mesh.onBeforeShadow=close;
  mesh.onBeforeRender=(_,scene,camera)=>{
    const d=box.copy(mesh.boundingBox).applyMatrix4(mesh.matrixWorld).distanceToPoint(camera.position);
    if(levelFor(camera,d)===far)geo.setDrawRange(count,farCount);
    else close();
  };
  close();
}
export function distantAreas(scene){
  return groupStaticRanges(scene,mesh=>{
    if(mesh.onBeforeRender!==select)return;
    const {tiers,proxy}=mesh.geometry.userData;
    return proxy?{start:tiers[2],count:proxy}:{start:0,count:tiers[0]};
  },(camera,distance)=>levelFor(camera,distance)===far);
}
function select(renderer,scene,camera,geo){
  const viewDistance=geo.boundingBox.distanceToPoint(camera.position);
  const {tiers,proxy}=geo.userData;
  const level=levelFor(camera,viewDistance);
  if(proxy&&level===far)geo.setDrawRange(tiers[near],proxy);
  else geo.setDrawRange(0,tiers[level]);
}
function shadow(renderer,mesh,view,light,geo){
  geo.setDrawRange(0,geo.userData.tiers[1]);
}
// Write directly to the final buffers. A large batch can span many blocks.
// Avoid converting the entire batch to GPU format before splitting it again.
function attribute(array,size,area,scale=0,position=false){
  const spans=area?.spans??[0,array.length/size];
  const vertices=area?area.count+area.positions.length/3:array.length/size;
  const Type=scale===32767?Int16Array:scale?Uint16Array:Float32Array;
  const data=new Type(vertices*size);
  let offset=0;
  for(let i=0;i<spans.length;i+=2){
    const start=spans[i]*size,end=spans[i+1]*size;
    if(scale){
      for(let j=start;j<end;j++){
        const x=array[j];
        // Material IDs and HDR values must stay in floating point.
        if(scale===65535&&(x<0||x>1))return attribute(array,size,area);
        data[offset++]=Math.round(x*scale);
      }
    }else{
      data.set(array.subarray(start,end),offset);
      offset+=end-start;
    }
  }
  if(area?.positions.length)extendPanels(data,size,area,position);
  return new T.BufferAttribute(data,size,!!scale);
}

export function geometryFor(part,area){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',attribute(part.p,3,area,0,true));
  geo.setAttribute('normal',attribute(part.n,3,area,32767));
  geo.setAttribute('color',attribute(part.c,3,area,65535));
  if(part.mapped)geo.setAttribute('uv',attribute(part.uv,2,area));
  return geo;
}
export function addAreas(group,source,areas,material,cast,order){
  for(const area of areas.values()){
    const {bounds,layers,count,length}=area;
    const geo=geometryFor(source,area);
    const shapes=packShapes(area);
    if(shapes)geo.userData.shapes=shapes;
    // Keep the same triangle winding and the same detail cut points.
    const Index=count+area.positions.length/3>65535?Uint32Array:Uint16Array;
    const extra=area.swaps.size?area.proxySize:0;
    const indices=new Index(length+extra);
    let n=0;
    geo.userData.tiers=layers.map(runs=>{
      for(let i=0;i<runs.length;i+=3){
        const end=runs[i+1],shift=runs[i+2];
        for(let j=runs[i];j<end;j++)indices[n++]=order[j]+shift;
      }
      return n;
    });
    if(extra){
      const runs=layers[0];
      for(let i=0;i<runs.length;i+=3){
        const start=runs[i],swap=area.swaps.get(start);
        if(swap){
          const base=swap.base+(swap.tail?count:0);
          for(const index of swap.index)indices[n++]=base+index;
        }else for(let j=start;j<runs[i+1];j++)indices[n++]=order[j]+runs[i+2];
      }
      geo.userData.proxy=extra;
    }
    geo.setIndex(new T.BufferAttribute(indices,1));
    geo.boundingBox=bounds;
    geo.boundingSphere=bounds.getBoundingSphere(new T.Sphere());
    const mesh=new T.Mesh(geo,material);
    mesh.receiveShadow=true;mesh.castShadow=cast;
    attachLevels(mesh);
    group.add(mesh);
  }
}

export function attachLevels(mesh){
  const geo=mesh.geometry;
  if(!geo.userData.tiers)return;
  geo.setDrawRange(0,geo.userData.tiers[2]);
  mesh.onBeforeRender=select;
  mesh.onBeforeShadow=shadow;
}
