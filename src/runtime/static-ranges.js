import * as T from '../../vendor/three.module.min.js';
import {containsBox,viewVolume} from './visibility.js';

// Each member owns its index array and bounds. Its vertex arrays can be
// shared with the other members, so the only extra GPU allocation for a
// distant draw is a short list of indices. Pack before the first upload.
function combine(members,vertices,length){
  const first=members[0].mesh;
  const geo=new T.BufferGeometry(),box=new T.Box3();
  for(const [name,attr] of Object.entries(first.geometry.attributes)){
    const out=new attr.array.constructor(vertices*attr.itemSize);
    const combined=new T.BufferAttribute(out,attr.itemSize,attr.normalized);
    for(const {mesh,base} of members){
      const part=mesh.geometry;
      out.set(part.attributes[name].array,base*attr.itemSize);
      part.setAttribute(name,combined);
    }
    geo.setAttribute(name,combined);
  }
  const Index=first.geometry.index.array.constructor;
  const far=new Index(length);
  let offset=0;
  for(const {mesh,base,start,count} of members){
    const {index,boundingBox}=mesh.geometry;
    box.union(boundingBox);
    const list=index.array;
    if(base)for(let i=0;i<list.length;i++)list[i]+=base;
    far.set(list.subarray(start,start+count),offset);
    offset+=count;
  }
  geo.setIndex(new T.BufferAttribute(far,1));
  geo.boundingBox=box;
  geo.boundingSphere=box.getBoundingSphere(new T.Sphere());
  const shared=new T.Mesh(geo,first.material);
  shared.matrixAutoUpdate=false;
  shared.layers.mask=first.layers.mask;
  shared.renderOrder=first.renderOrder;
  shared.receiveShadow=first.receiveShadow;
  shared.visible=false;
  first.parent.add(shared);
  return {shared,members,box};
}

function pack(list,groups){
  // Keep the source index width, especially for small 16-bit batches.
  const bytes=list[0].mesh.geometry.index.array.BYTES_PER_ELEMENT;
  const limit=bytes===4?1048576:bytes===2?65535:255;
  let members=[],vertices=0,length=0;
  function finish(){
    if(members.length>1&&length)groups.push(combine(members,vertices,length));
    members=[];vertices=length=0;
  }
  for(const part of list){
    const n=part.mesh.geometry.attributes.position.count;
    if(vertices+n>limit)finish();
    members.push({...part,base:vertices});
    vertices+=n;
    length+=part.count;
  }
  finish();
}

// rangeFor opts in dedicated static, world-space parts with a common
// lifetime. Transforms and visibility of their parent remain untouched.
// Include only single-material siblings of the same vertex format.
export function groupStaticRanges(scene,rangeFor,isDistant){
  const parents=new Map(),groups=[],identity=new T.Matrix4();
  scene.updateMatrixWorld(true);
  scene.traverse(mesh=>{
    if(!mesh.isMesh||mesh.matrixAutoUpdate||!mesh.visible||!mesh.matrixWorld.equals(identity))return;
    if(mesh.isInstancedMesh||mesh.isSkinnedMesh||Array.isArray(mesh.material)||mesh.material.transparent)return;
    const range=rangeFor(mesh);
    if(!range)return;
    const g=mesh.geometry;
    if(!g.index||!g.boundingBox||!g.attributes.position)return;
    const layout=[mesh.material.id,mesh.layers.mask,mesh.renderOrder,mesh.receiveShadow,g.index.array.constructor.name];
    for(const [key,a] of Object.entries(g.attributes)){
      if(a.isInterleavedBufferAttribute)return;
      layout.push(key,a.itemSize,a.normalized,a.array.constructor.name);
    }
    if(!parents.has(mesh.parent))parents.set(mesh.parent,new Map());
    const batches=parents.get(mesh.parent),key=layout.join('/');
    if(!batches.has(key))batches.set(key,[]);
    batches.get(key).push({mesh,...range});
  });
  for(const batches of parents.values())for(const list of batches.values())pack(list,groups);
  const volume=viewVolume();
  return (camera,shadows)=>{
    const frustum=volume(camera);
    for(const {box,shared,members} of groups){
      if(!shadows&&!shared.layers.test(camera.layers))continue;
      // Only replace a set if all of it is inside this view and every
      // member would use its distant range. Shadows need the original
      // casters. A mirror or probe makes its own decision for each pass.
      const show=!shadows&&isDistant(camera,box.distanceToPoint(camera.position))&&containsBox(frustum,box);
      if(shared.visible===show)continue;
      shared.visible=show;
      for(const {mesh} of members)mesh.visible=!show;
    }
  };
}
