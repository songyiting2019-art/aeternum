import {cellSize,reach,inPlane,pavingCell} from './paving-cell.js';
import {detailLayer} from '../batch-areas.js';
import {areaIndex} from '../runtime/area-index.js';
import {background} from '../runtime/background.js';
import {T,V,mat} from '../atelier.js';

const shades=[0x92877b,0x948974,0x92877f,0x838081,0x807876,0x85776b,0xaa9681,0x877f7b,0x8e8581,0x807474]
  .map(hex=>new T.Color(hex));

function surfaces(root){
  const pieces=[];
  root.updateWorldMatrix(true,true);
  root.traverse(o=>{
    if(!o.isMesh||o.material!==mat.paving)return;
    const {position,normal}=o.geometry.attributes;
    const ix=o.geometry.index.array.subarray(0,o.geometry.userData.tiers?.[2]);
    const at=k=>new V().fromBufferAttribute(position,k).applyMatrix4(o.matrixWorld);
    for(let i=0;i<ix.length;){
      const start=i,first=ix[i];
      do{i+=3;}while(i<ix.length&&ix[i]===first);
      if(normal.getY(first)<.64)continue;
      const polygon=[at(first),at(ix[start+1])];
      for(let j=start+2;j<i;j+=3)polygon.push(at(ix[j]));
      pieces.push(polygon);
    }
  });
  return pieces;
}
// Account for the whole paved deck, including the strip between the
// collision boundary and its outer kerb. This keeps foliage off the paving.
export function roadMargin(root){
  const surfacesByArea=areaIndex(8);
  for(const poly of surfaces(root)){
    const box=new T.Box3().setFromPoints(poly);
    const edges=poly.map((a,i)=>{
      const b=poly[(i+1)%poly.length];
      return [a,b,Math.hypot(b.x-a.x,b.z-a.z)];
    });
    surfacesByArea.addBounds(edges,box.min.x-3,box.max.x+3,box.min.z-3,box.max.z+3);
  }
  surfacesByArea.compact();
  return (x,z,r)=>surfacesByArea.at(x,z).some(
    sides=>sides.every(([a,b,len])=>inPlane(a,b,x,z)>-(r+.105)*len));
}

// Split non-planar four-sided bays along the original diagonal. Calculate the
// plane once regardless of how many cells this polygon crosses.
function planes(polygon,out){
  const [p,q,r]=polygon;
  const normal=q.clone().sub(p).cross(r.clone().sub(p)).normalize();
  if(normal.y<.64)return;
  if(polygon.slice(3).some(v=>Math.abs(normal.dot(v.clone().sub(p)))>.00001)){
    for(let i=2;i<polygon.length;i++)planes([p,polygon[i-1],polygon[i]],out);
    return;
  }
  const {min,max}=new T.Box3().setFromPoints(polygon);
  out.push({polygon,min,max,dx:-normal.x/normal.y,dz:-normal.z/normal.y});
}

// A cut bevel can be thinner than one grid step. Check the exact integer
// footprint before upload. Keep the whole cell in floats if rounding would
// turn a face over, so adjoining pieces of the same stone still agree.
function preservesWinding(p,ix){
  for(let i=0;i<ix.length;i+=3){
    const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3;
    const abx=p[b]-p[a],abz=p[b+2]-p[a+2];
    if(abx*(p[c+2]-p[a+2])>abz*(p[c]-p[a]))return false;
  }
  return true;
}

// One cell owns a whole stone, including where a bridge cuts it at a slope.
export function pave(root,parent,workerURL,enqueue){
  const cells=new Map(),dressed=mat.dressed,submit=background(workerURL);
  const bin=x=>Math.floor(x/cellSize);
  for(const poly of surfaces(root)){
    const {min,max}=new T.Box3().setFromPoints(poly);
    const source=[];
    planes(poly,source);
    if(!source.length)continue;
    for(let j=bin(min.z-.46);j<=bin(max.z);j++)for(let i=bin(min.x-reach);i<=bin(max.x);i++){
      const key=i+','+j,x0=i*cellSize,z0=j*cellSize;
      if(!cells.has(key))cells.set(key,{input:{x0,z0,polys:[],shades},box:new T.Box3(),ready:false});
      const cell=cells.get(key);
      cell.box.expandByPoint(new V(x0,min.y,z0));
      cell.box.expandByPoint(new V(x0+cellSize+reach,max.y+.05,z0+cellSize+.46));
      cell.input.polys.push(...source);
    }
  }
  function install(cell,data){
    const early=cell.pending;
    cell.pending=false;
    if(cell.ready||data===undefined)return;
    cell.ready=true;
    if(!data)return;
    const {pos,norm,uv,col,ix}=data,g=new T.BufferGeometry();
    // Use one world-aligned binary grid across cell boundaries. Keep
    // full floats if any component would exceed the local signed range.
    const {x0,z0}=cell.input;
    const center=Math.ceil(cellSize/2),units=4096;
    const origin=[x0+center,Math.round(pos[1]),z0+center];
    const local=new Int16Array(pos.length);
    let packed=true;
    for(let i=0;i<pos.length;i++){
      const value=Math.round((pos[i]-origin[i%3])*units);
      if(value<-32768||value>32767){packed=false;break;}
      local[i]=value;
    }
    if(packed)packed=preservesWinding(local,ix);
    g.setAttribute('position',new T.BufferAttribute(packed?local:pos,3));
    g.setAttribute('normal',new T.BufferAttribute(norm,3,true));
    g.setAttribute('uv',new T.BufferAttribute(uv,2));
    g.setAttribute('color',new T.BufferAttribute(col,3,true));
    g.setIndex(new T.BufferAttribute(ix,1));
    g.computeBoundingSphere();
    const o=new T.Mesh(g,dressed);
    if(packed){
      o.position.fromArray(origin);
      o.scale.setScalar(1/units);
    }
    o.layers.set(detailLayer);
    o.receiveShadow=true;o.visible=false;parent.add(o);
    cell.mesh=o;
    if(early)enqueue?.(o);
  }
  let first=true;
  const queue=[],destination=new V();
  return (camera,view)=>{
    const approaching=view?.arriving??(view&&view.travel>0&&view.travel<1);
    const goal=view?.preparing||(approaching?view:null);
    if(goal)destination.set(goal.x,0,goal.z);
    const range=Math.min(33,18*camera.projectionMatrix.elements[5]);
    queue.length=0;
    let farthest=range+18,release;
    for(const cell of cells.values()){
      const d=cell.box.distanceToPoint(camera.position);
      if(cell.mesh){
        cell.mesh.visible=d<range;
        // Retain an approach margin for a quick reversal. Never churn
        // cells as the camera travels between the desk and the town.
        if(view?.travel===1&&!goal&&d>farthest){
          farthest=d;release=cell;
        }
      }else if(!cell.ready){
        const next=goal?cell.box.distanceToPoint(destination):Infinity;
        if(d<range+(first?0:7)||next<range+4){
          if(cell.pending&&d>=range)continue;
          cell.distance=d;
          cell.priority=d<range?d:Math.min(d,next)+range;
          queue.push(cell);
        }
      }
    }
    if(release){
      release.mesh.removeFromParent();
      release.mesh.geometry.dispose();
      release.mesh=null;
      release.ready=false;
    }
    queue.sort((a,b)=>a.priority-b.priority);
    for(const cell of queue){
      if(cell.distance>=range){
        // During travel the destination is known long before the lens
        // reaches this level of detail. Leave all rendering on this thread.
        cell.pending=submit(cell.input,result=>install(cell,result));
        if(cell.pending)continue;
      }
      install(cell,pavingCell(cell.input));
      if(cell.mesh)cell.mesh.visible=cell.distance<range;
      if(!first&&cell.distance>=range)break;
    }
    first=false;
  };
}
