import * as T from '../../vendor/three.module.min.js';
import {reduced} from './silhouette.js';
import {bevelIndices} from '../chamfer.js';

// Keep the original CPU mesh until the surface surveys finish. Only
// repeated shapes justify a separate draw. Indices address the region,
// including its optional tail of uncut faces for distant draws.
const matrixSize=16,header=3,insetSize=7;
export function recordShape(part,geometry,matrix,inset){
  const {area,first,level,tail}=part;
  const shapes=area.shapes??=new Map();
  const key=inset?null:geometry;
  if(!shapes.has(key))shapes.set(key,[]);
  const data=shapes.get(key);
  data.push(first,level,tail,...matrix);
  if(inset)data.push(...inset);
}
export function packShapes(area){
  if(!area.shapes)return;
  const groups=[];
  for(const [shape,values] of area.shapes){
    const stride=header+matrixSize+(shape?0:insetSize);
    if(values.length<stride*(shape?128:64))continue;
    const data=new Float32Array(values);
    for(let i=2;i<data.length;i+=stride)if(data[i]>=0)data[i]+=area.count;
    // Plain shapes use no texture coordinates. Send a compact copy,
    // never transfer the builder's cached template out of its worker.
    const model=shape&&{
      p:shape.attributes.position.array,n:shape.attributes.normal.array,
      index:shape.index.array,far:reduced(shape)
    };
    groups.push({model,data});
  }
  if(groups.length)return groups;
}
const unit=new T.BoxGeometry();
const bevel=bevelIndices(unit);
const vertices=unit.attributes.position.count;
const corners=unit.index.count;
const template={};
for(const [name,a] of Object.entries(unit.attributes)){
  const data=new Float32Array(2*a.array.length);
  data.set(a.array);data.set(a.array,a.array.length);
  template[name]=new T.BufferAttribute(data,a.itemSize);
}
const index=new T.BufferAttribute(new Uint16Array([...bevel,...unit.index.array.map(v=>v+vertices)]),1);

// The ordinary and shadow passes use the same face inset. Only the last
// 24 vertices (the distant silhouette) use the full dimensions.
function deform(shader){
  shader.vertexShader='attribute vec3 boxInset;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    if(gl_VertexID<${vertices}) transformed*=mix(boxInset,vec3(1.),abs(normal));
  `);
}
const shadow=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
shadow.onBeforeCompile=deform;
shadow.customProgramCacheKey=()=> 'inset-depth';
const mapped=new WeakMap(),plain=new WeakMap();
function materialFor(material,adapt){
  const variants=adapt?mapped:plain;
  if(!variants.has(material)){
    const instanced=material.clone(),prepare=material.onBeforeCompile;
    instanced.vertexColors=false;
    instanced.customProgramCacheKey=()=>material.customProgramCacheKey()+(adapt?'/inset':'/plain');
    instanced.onBeforeCompile=(shader,renderer)=>{
      prepare.call(material,shader,renderer);
      if(adapt){adapt(shader);deform(shader);}
    };
    variants.set(material,instanced);
  }
  return variants.get(material);
}

// Compact exactly once before the first upload. Keep the remaining
// vertices, index order and detail cuts, including any non-box proxies.
function compact(source,remap,count){
  const g=new T.BufferGeometry();
  for(const [name,a] of Object.entries(source.attributes)){
    const n=a.itemSize,array=a.array;
    const data=new array.constructor(count*n);
    for(let i=0,j=0;i<remap.length;i++){
      if(remap[i]<0)continue;
      const start=n*i;
      for(let k=0;k<n;k++)data[j++]=array[start+k];
    }
    g.setAttribute(name,new T.BufferAttribute(data,n,a.normalized));
  }
  const src=source.index.array,Index=count>65535?Uint32Array:Uint16Array;
  const result=new Index(src.length);
  let i=0,j=0;
  function through(end){
    while(i<end){
      const next=remap[src[i++]];
      if(next>=0)result[j++]=next;
    }
    return j;
  }
  const tiers=g.userData.tiers=source.userData.tiers.map(through);
  if(source.userData.proxy)g.userData.proxy=through(src.length)-tiers[2];
  g.setIndex(new T.BufferAttribute(result.slice(0,j),1));
  g.boundingBox=source.boundingBox;
  g.boundingSphere=source.boundingSphere;
  g.setDrawRange(0,tiers[2]);
  return g;
}
const templates=new WeakMap();
function plainTemplate({p,n,index,far}){
  if(!templates.has(p)){
    const attr=a=>new T.BufferAttribute(a,3);
    const indices=far?new index.constructor(index.length+far.length):index;
    if(far){indices.set(index);indices.set(far,index.length);}
    templates.set(p,{position:attr(p),normal:attr(n),index:new T.BufferAttribute(indices,1)});
  }
  return templates.get(p);
}

function install(mesh,{model,data},adapt,chooseLevel,remap){
  const source=mesh.geometry,g=new T.BufferGeometry();
  const stride=header+matrixSize+(model?0:insetSize);
  let nearCount,farCount;
  if(model){
    const shape=plainTemplate(model);
    g.setAttribute('position',shape.position);
    g.setAttribute('normal',shape.normal);
    g.setIndex(shape.index);
    nearCount=model.index.length;
    farCount=model.far?.length||0;
  }else{
    for(const [key,a] of Object.entries(template))g.setAttribute(key,a);
    g.setIndex(index);
    nearCount=bevel.length;
    farCount=corners;
  }
  const size=model?model.p.length/3:vertices;
  const counts=[0,0,0];
  for(let k=0;k<data.length;k+=stride){
    const base=data[k],tail=data[k+2];
    remap.fill(-1,base,base+size);
    if(tail>=0)remap.fill(-1,tail,tail+size);
    counts[data[k+1]]++;
  }
  const n=data.length/stride;
  const inst=new T.InstancedMesh(g,materialFor(mesh.material,model?null:adapt),n);
  const inset=!model&&new Float32Array(n*3),uv=!model&&new Float32Array(n*4);
  const col=new Float32Array(n*3),color=source.attributes.color;
  const cursor=[0,counts[0],counts[0]+counts[1]];
  for(let k=0;k<data.length;k+=stride){
    const i=cursor[data[k+1]]++,base=data[k];
    for(let c=0;c<matrixSize;c++)inst.instanceMatrix.array[matrixSize*i+c]=data[k+header+c];
    if(!model){
      const extra=k+header+matrixSize;
      for(let c=0;c<3;c++)inset[3*i+c]=data[extra+c];
      for(let c=0;c<4;c++)uv[4*i+c]=data[extra+3+c];
    }
    col[3*i]=color.getX(base);col[3*i+1]=color.getY(base);col[3*i+2]=color.getZ(base);
  }
  inst.instanceColor=new T.InstancedBufferAttribute(col,3);
  if(!model){
    g.setAttribute('boxInset',new T.InstancedBufferAttribute(inset,3));
    g.setAttribute('boxUV',new T.InstancedBufferAttribute(uv,4));
    inst.customDepthMaterial=shadow;
  }
  inst.boundingBox=source.boundingBox;
  inst.boundingSphere=source.boundingSphere;
  inst.castShadow=mesh.castShadow&&cursor[1]>0;
  inst.receiveShadow=mesh.receiveShadow;
  inst.matrixAutoUpdate=false;
  inst.layers.mask=mesh.layers.mask;
  inst.renderOrder=mesh.renderOrder;
  inst.visible=mesh.visible;
  const draw=level=>{
    inst.count=cursor[level];
    if(level===0&&farCount)g.setDrawRange(nearCount,farCount);
    else g.setDrawRange(0,nearCount);
  };
  inst.onBeforeRender=(_,scene,camera)=>draw(chooseLevel(camera,inst.boundingBox.distanceToPoint(camera.position)));
  inst.onBeforeShadow=()=>draw(1);
  mesh.parent.add(inst);
}

export function stageShapes(mesh,adapt,chooseLevel){
  const source=mesh.geometry,groups=source.userData.shapes;
  delete source.userData.shapes;
  const remap=new Int32Array(source.attributes.position.count);
  for(const group of groups)install(mesh,group,adapt,chooseLevel,remap);
  // Leave the full mesh available to CPU surface queries until shaders
  // are queued. The caller must finish before drawing the scene.
  return ()=>{
    let count=0;
    for(let i=0;i<remap.length;i++)if(remap[i]===0)remap[i]=count++;
    if(!count)mesh.removeFromParent();
    else mesh.geometry=compact(source,remap,count);
  };
}
