// Exercise the actual shutter meshes and the same clock used by both renderers.
import assert from 'node:assert/strict';
import {assemble,Batch,T,V} from '../src/atelier.js';
import {desk,keep,tabletop} from '../src/layout.js';
import {deskSecret,deskTop,tableLift,carriageHeight} from '../src/reveal.js';

const room=new T.Group(),material=new T.MeshBasicMaterial();
const lift=assemble({wood:material,brass:material,plain:material,lit:material,art:{}},()=>{
  const b=new Batch();
  deskTop(b,0);b.build(room,false);
  return tableLift(room);
});
const lid=room.getObjectByName('compass lid'),cx=desk.x-keep.x,cz=desk.z-keep.z;
const view={x:desk.x,z:desk.z+2.5,travel:1},motion={shift:new V()};
const cast=new T.Raycaster(new V(),new V(0,-1,0));
function surface(x,z){
  room.updateMatrixWorld();
  const meshes=[];
  room.traverseVisible(o=>{if(o.isMesh)meshes.push(o);});
  cast.ray.origin.set(cx+x,tabletop+1,cz+z);
  return cast.intersectObjects(meshes,false)[0].point.y-tabletop;
}
function frame(reveal){
  const shift=lift({...view,reveal},motion).shift.y;
  assert.equal(lift.concealed,carriageHeight(reveal)===0);
  if(lid.visible)assert(lift.concealed,'moving glass under the lid');
  if(!lift.concealed&&reveal<1)assert(cx-lid.position.x>1.40,'lid not clear');
  if(lid.visible&&lid.position.x<cx)assert(lid.position.y<tabletop-.05,'lid above the slot');
  return shift;
}
const duration=2.18,clear=1.04;
const at=t=>frame(t/duration),bottom=at(0);
assert(surface(0,0)>.02);
assert.equal(at(.63),bottom);
assert(surface(-.41,0)>-.06&&surface(.41,0)<-.2,'lid should slide under the folio');
assert.equal(at(clear),bottom);
assert(!lid.visible);
// The whole foot, not just the top of the dome, needs a clear aperture.
for(let i=0;i<96;i++){
  const a=i*Math.PI/48;
  assert(surface(.694*Math.sin(a),.694*Math.cos(a))<-.2,'blocked bore at '+i);
}
// No empty beat. Pick up on the next frame, and bring the crown into
// the light within six frames of the shutter clearing the bore at 60 Hz.
assert(at(clear+1/60)>bottom);
assert(at(clear+.1)-bottom>.075);
let slidePeak=0,risePeak=0,previousX=cx,previousY=bottom;
for(let i=1;i<=218;i++){
  const y=at(i/100);
  slidePeak=Math.max(slidePeak,(previousX-lid.position.x)*100);
  risePeak=Math.max(risePeak,(y-previousY)*100);
  previousX=lid.position.x;previousY=y;
}
assert(slidePeak/risePeak<1.65,'lid outruns the lift');
assert(-at(duration-.06)<.005,'hard landing');
assert.equal(frame(1),0);
assert(Math.abs(surface(0,0))<.001);

for(const dt of [1/120,1/30,.085]){
  const secret=deskSecret(false);
  for(const stop of [.2,.61,1.01,1.06,1.76,2.8]){
    secret.open();
    let prev=frame(0);
    for(let t=0;t<stop;t+=dt){
      secret.update(dt,view);
      const y=frame(secret.lift);
      assert(y>=prev);
      if(y>bottom)assert(!lid.visible);
      // Easing can round to 1 just before the clock reaches its stop.
      assert.equal(secret.ready,secret.lift===1);
      if(secret.ready)assert(y===0);
      prev=y;
    }
    if(stop>clear)assert(prev>bottom,'stall after opening');
    if(stop>duration)assert(secret.ready);
    secret.close();
    assert(!secret.ready);
    for(let t=0;t<2;t+=dt){
      secret.update(dt,view);
      const y=frame(secret.lift);
      assert(y<=prev);
      prev=y;
    }
    assert.equal(prev,bottom);
    assert(lid.visible&&lid.position.x===cx&&lid.rotation.y===0);
  }
}
const reduced=deskSecret(true);
reduced.open();assert(reduced.ready);reduced.close();assert.equal(reduced.lift,0);
const instant=deskSecret(false);
instant.open(true);assert(instant.ready);
assert.equal(lift({...view,travel:0,reveal:0},motion),motion);
assert(!lift.concealed&&!lid.visible);
console.log('PASS compass, open bore, immediate pickup, soft stop, reversal, reduced motion and outside view',
  {slidePeak,risePeak});
