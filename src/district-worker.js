import {nursery} from './look/nursery.js';
import {scrollwork} from './look/tracery.js';
import {assemble,buildNow,Batch,T} from './atelier.js';
import {facades,limeTrees} from './district-buildings.js';
import {groundSampler} from './terrain.js';
import {project} from './look/exposure.js';
import {artHome} from './look/homes.js';
import {paintHouse} from './look/paint.js';
import {garden,shutters,shopTrim} from './look/craft.js';
import {trunk} from './look/orchard.js';
import {meshPacket} from './runtime/mesh-packet.js';

// Geometry builders only inspect material identity and the presence of UVs.
// Only the main window owns real shader programs, textures and light IDs.
function surfaces(art){
  const palette={art};
  for(const key of ['wood','dressed','lining','paving','stone','inner','bark','roof','plaster'])
    palette[key]={map:true};
  for(const key of ['plain','outdoor','lit','brass','glaze','porcelain','pane','socket'])
    palette[key]={};
  return palette;
}

export function districtPacket(ground){
  // Preserve registration order and the original transform for each plant,
  // window, roof and lamp. These may share state with the rest of the town.
  // Consecutive features often share a building's frame. Transfer the frames
  // as one typed array so Matrix4.fromArray always reads full-precision floats.
  const placements=[],matrices=[];
  const queue=kind=>(b,...args)=>{
    let offset=matrices.length-16;
    if(offset<0||b.basis.elements.some((n,i)=>!Object.is(n,matrices[offset+i]))){
      offset=matrices.length;
      b.basis.toArray(matrices,offset);
    }
    placements.push([kind,offset,args]);
  };
  const beds=new Map();
  const plants=nursery((kind,m,c)=>{
    if(!beds.has(kind))beds.set(kind,[]);
    const data=beds.get(kind);
    m.toArray(data,data.length);
    c.toArray(data,data.length);
  });
  const lamp=queue('lightAt');
  let lights=0;
  const palette=surfaces({
    house:artHome,project,paintHouse,garden,shopTrim,shutters,trunk,plants,scrollwork,
    registerWindow:queue('registerWindow'),tile:queue('tile'),
    lightAt(...args){
      lamp(...args);
      // Keep even the first value above one so this is a float attribute.
      return new T.Color(++lights+1,0,0);
    }
  });
  return assemble(palette,()=>{
    const b=new Batch(true),groundAt=groundSampler(ground);
    const flues=buildNow(facades(b,groundAt,queue('sign'))).map(p=>p.toArray());
    const clusters=limeTrees(b,groundAt);
    const {meshes,buffers}=meshPacket(b.build(new T.Group()),palette);
    const foliage=Array.from(beds,([kind,values])=>{
      const data=new Float64Array(values);
      buffers.push(data.buffer);
      return [kind,data];
    });
    const transforms=new Float64Array(matrices);
    buffers.push(transforms.buffer);
    return {packet:{meshes,placements,transforms,flues,clusters,foliage},buffers};
  });
}
