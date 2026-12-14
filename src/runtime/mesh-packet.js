import * as T from '../../vendor/three.module.min.js';

// Transfer the actual GPU arrays. JSON, nested scene graphs and materials
// stay out of the message. Attribute component types survive structured clone.
export function meshPacket(group,materials){
  const buffers=new Set(),names=new Map(Object.entries(materials).map(([k,v])=>[v,k]));
  function describe({array,itemSize,normalized}){
    buffers.add(array.buffer);
    return {array,itemSize,normalized};
  }
  const meshes=group.children.map(mesh=>{
    if(!mesh.isMesh||mesh.isInstancedMesh||!names.has(mesh.material))throw Error('Unsupported static mesh');
    const {geometry:g,castShadow,receiveShadow}=mesh,attributes={};
    for(const [key,attr] of Object.entries(g.attributes))attributes[key]=describe(attr);
    for(const shape of g.userData.shapes??[])buffers.add(shape.data.buffer);
    const box=g.boundingBox;
    return {key:names.get(mesh.material),mapped:!!mesh.material.map,castShadow,receiveShadow,
      index:describe(g.index),attributes,data:g.userData,
      bounds:box?[box.min.toArray(),box.max.toArray()]:null};
  });
  return {meshes,buffers:[...buffers]};
}

export function unpackMeshes(meshes,materials,setup){
  const group=new T.Group();
  const attribute=a=>new T.BufferAttribute(a.array,a.itemSize,a.normalized);
  for(const item of meshes){
    const {key,mapped,attributes,index,bounds,data,castShadow,receiveShadow}=item;
    const material=materials[key];
    if(!material||!!material.map!==mapped)throw Error('Material layout changed for '+key);
    const g=new T.BufferGeometry();
    for(const [name,attr] of Object.entries(attributes))g.setAttribute(name,attribute(attr));
    g.setIndex(attribute(index));
    g.userData=data;
    if(bounds){
      g.boundingBox=new T.Box3(new T.Vector3().fromArray(bounds[0]),new T.Vector3().fromArray(bounds[1]));
      g.boundingSphere=g.boundingBox.getBoundingSphere(new T.Sphere());
    }
    const mesh=new T.Mesh(g,material);
    mesh.castShadow=castShadow;
    mesh.receiveShadow=receiveShadow;
    setup?.(mesh,key);
    group.add(mesh);
  }
  return group;
}
