import {V,Batch,mat} from './atelier.js';
import {enamel} from './lettering.js';
import {hearths} from './chimneys.js';
import {attachLevels,fixedAreas} from './batch-areas.js';
import {unpackMeshes} from './runtime/mesh-packet.js';

export function installDistrict(parent,{meshes,placements,transforms,flues,clusters,foliage}){
  const {art}=mat,b=new Batch(true);
  const offset=art.sockets.length-1;
  const group=unpackMeshes(meshes,mat,(mesh,key)=>{
    attachLevels(mesh);
    if(key==='socket'){
      const color=mesh.geometry.attributes.color;
      if(color.normalized)throw Error('Light identifiers were quantized');
      for(let i=0;i<color.count;i++)color.setX(i,color.getX(i)+offset);
    }
  });
  for(const [key,frame,args] of placements){
    b.basis.fromArray(transforms,frame);
    if(key==='sign')enamel(b,...args);
    else art[key](b,...args);
  }
  art.plants.adopt(foliage);
  const smoke=hearths(parent,flues.map(v=>new V().fromArray(v)));
  art.leafCloud(parent,clusters);
  fixedAreas(group);
  parent.add(group);
  b.build(parent);
  return smoke;
}
