import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {T,assemble} from '../src/atelier.js';
import {cup,pot,posy} from '../src/look/interiors.js';
import {dial} from '../src/look/hardware.js';
import {interiors,makeInterior} from '../src/rooms.js';
import {homes} from '../src/addresses.js';
import {releaseScratch} from '../src/runtime/mesh-buffer.js';

// A material fixture without a browser canvas. Compare every actual floor
// in the foreground path and the staggered path, including all indices.
const palette={},plane=new T.PlaneGeometry(1,1),shade={map:true};
palette.signs={paint:{map:true},panel:()=>[[0,0],[1,0],[1,1],[0,1]]};
for(const key of ['wood','inner','dressed','burl','stone','plaster','weave','print'])palette[key]={map:true};
for(const key of ['plain','brass','socket','lit','porcelain','leaf','glaze','sails','pane','outdoor'])palette[key]={};
palette.art={shared:{windTime:{value:0},townLight:{value:null}},dial,cup,pot,posy,footshade(b,x,y,z,w,d=w){
  b.part(plane,shade,0x200d12,x,y+.002,z,w,d,1,[-Math.PI/2,0,0],[1,1]);
}};

function digest(group){
  const hash=createHash('sha256');
  for(const mesh of group.children){
    const geometry=mesh.geometry;
    for(const attr of [geometry.index,...Object.values(geometry.attributes)])hash.update(attr.array);
  }
  return hash.digest('hex');
}
const parent=new T.Group();
const render=assemble(palette,()=>interiors(parent));
const groups=()=>parent.children.filter(o=>o.name.startsWith('interior-'));
let peak=0;
for(const [i,house] of homes.entries()){
  const {x,z,id}=house;
  // Alternate between approaching slowly and landing before the last
  // floor has been generated. The landing frame may not omit a household.
  for(let t=0;t<(i%2?1:24);t++){
    if(i%3)render({},x,z,false,true);
    else render({},x+1000,z+1000,true,false,{x,z});
  }
  assert(groups().every(g=>!g.visible));
  render({},x,z,true,false);
  const current=groups().find(g=>g.name==='interior-'+id);
  assert(current?.visible,'Missing '+id);
  const reference=assemble(palette,()=>makeInterior(new T.Group(),house,i));
  assert.equal(digest(current),digest(reference),id);
  assert.equal(groups().length,new Set(groups().map(g=>g.name)).size);
  peak=Math.max(peak,groups().length);
  render({},x,z,false,false);
}
// Walking into empty terrain must free even a small cache. A planned
// destination must survive, and a visit after eviction must be identical.
const home=homes.at(-1),id='interior-'+home.id;
const x=home.x+1000,z=home.z+1000;
const last=groups().find(g=>g.name===id),expected=digest(last);
for(let frame=0;frame<32;frame++)render({},x,z,true,false,home);
assert(groups().includes(last));
const live=new Set();
let bytes=0;
for(const group of groups())group.traverse(o=>{
  const g=o.geometry;
  if(!g)return;
  live.add(g);
  bytes+=[g.index,...Object.values(g.attributes)].reduce((s,a)=>s+(a?.array.byteLength||0),0);
  g.addEventListener('dispose',()=>assert(live.delete(g)));
});
assert(live.size>0);
for(let frame=0;frame<32;frame++){
  const count=groups().length;
  render({},x,z,true,false);
  assert.equal(groups().length,Math.max(count-1,0));
}
assert.equal(live.size,0);
render({},home.x,home.z,true,false);
assert.equal(digest(groups().find(g=>g.name===id)),expected);
console.log('PASS disposed',bytes,'bytes of room buffers and rebuilt the same room');
releaseScratch();
console.log('PASS',homes.length,'matching interiors, peak cached',peak);
