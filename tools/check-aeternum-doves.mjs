// Sample the rendered body and wing transforms without drawing the town.
import assert from 'node:assert/strict';
import {assemble,T,V} from '../src/atelier.js';
import {pigeons} from '../src/square.js';
import {doves} from '../src/look/doves.js';
import {ground} from '../src/layout.js';

const root=new T.Group(),plain=new T.MeshBasicMaterial();
const art={doves,footshade:b=>b.box(0,0,0,1,1,1,0)};
const update=assemble({plain,art},()=>pigeons(root));
const bodies=root.getObjectByName('doves'),wings=root.getObjectByName('folding wings');
const feathers=wings.geometry.attributes.position;
const m=new T.Matrix4(),pos=new V(),forward=new V(),delta=new V(),tip=new V();
const flock=Array.from({length:bodies.count},()=>({
  start:new V(),last:new V(),heading:new V(),peak:0
}));
let turn=0,alignment=1,samples=0;
for(let frame=0;frame<=19*60;frame++){
  const flight=frame/60;
  update(flight,{flight});
  for(const [i,bird] of flock.entries()){
    bodies.getMatrixAt(i,m);
    pos.setFromMatrixPosition(m);
    forward.set(0,0,-1).transformDirection(m).setY(0).normalize();
    if(!frame)bird.start.copy(pos);
    else{
      turn=Math.max(turn,bird.heading.angleTo(forward)*180/Math.PI);
      delta.subVectors(pos,bird.last).setY(0);
      if(delta.length()>.0001){
        alignment=Math.min(alignment,forward.dot(delta.normalize()));
        samples++;
      }
    }
    bird.last.copy(pos);
    bird.heading.copy(forward);
    bird.peak=Math.max(bird.peak,pos.y);
    if(pos.y>ground+4)continue;
    for(const side of [0,1]){
      wings.getMatrixAt(2*i+side,m);
      for(let k=0;k<feathers.count;k++){
        tip.fromBufferAttribute(feathers,k).applyMatrix4(m);
        assert(tip.y>=ground,'Wing below the paving');
        assert(tip.x>18.06||Math.abs(tip.z-42.6)>2.36||tip.y<5.2||tip.y>6.2,'Clipped market awning');
      }
    }
  }
}
assert.equal(flock.length,17);
assert(flock.every(b=>b.peak>20&&b.last.distanceTo(b.start)<.001),'Incomplete flight');
assert(alignment>.999,'A bird is sliding sideways or flying backwards');
assert(turn<2,'Abrupt turn');
console.log('Flock flight at 60 Hz',{samples,alignment,turn});
