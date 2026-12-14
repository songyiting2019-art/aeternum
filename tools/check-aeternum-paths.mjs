// Run with node tools/check-aeternum-paths.mjs. No browser or packages required.
import assert from 'node:assert/strict';
import {destinations,desk,shops,street,grade,quay,quayZ,spans,quayWidth} from '../src/layout.js';
import {height} from '../src/settlement.js';
import {turns,flights,lookout} from '../src/hillside.js';
import {route,valid,zone,altitude} from '../src/paths.js';

const study=destinations.find(p=>p.id==='study');
assert.equal(valid(desk.x,desk.z),false);
assert.equal(valid(22,38),false); // fountain
for(const shop of shops){
  assert.equal(valid(shop.x,shop.z),true);
  assert.equal(valid(shop.x,shop.z+2.4),false);
  const rear=shop.x+shop.sign*6.7;
  assert.equal(valid(rear,shop.z),true);
  assert.equal(zone(rear,shop.z),shop.id);
  verify({x:rear,z:shop.z},study);
}
for(const z of [6,...grade.map(([z])=>z),-24]){
  assert.ok(Math.abs(altitude(street,z-.002)-altitude(street,z+.002))<.004);
}
for(const [x,z,y] of turns)assert.equal(altitude(x,z),y);
assert.equal(altitude(lookout.x,lookout.z),lookout.y);
for(const {u,v,dx,dz,low,y,length,slopes} of flights){
  assert.ok(y>low&&y-low<length);
  let d=0,level=low;
  for(const run of slopes){
    assert.ok(run.n<=17&&run.rise<=.19&&run.tread>=.279);
    assert.ok(Math.abs(level-run.base)<.001);
    if(d)assert.ok(run.start-d>1,'Missing rest landing');
    for(let i=0;i<=100;i++){
      const flat=d+(run.start-d)*i/100,ramp=run.start+run.n*run.tread*i/100;
      for(const [offset,h] of [[flat,level],[ramp,level+run.n*run.rise*i/100]]){
        const x=u+dx*offset,z=v+dz*offset;
        assert.ok(valid(x,z)&&Math.abs(altitude(x,z)-h)<.001,'Flight at '+[x,z]);
      }
    }
    level+=run.n*run.rise;d=run.end;
  }
  assert.ok(Math.abs(y-level)<.001&&Math.abs(length-d)<.001);
}
function verify(a,b){
  const path=route(a,b);
  assert.deepEqual(path.at(-1),b);
  let start=a;
  for(const end of path){
    const dx=end.x-start.x,dz=end.z-start.z,n=Math.ceil(Math.hypot(dx,dz)*120);
    let previous=altitude(start.x,start.z);
    for(let k=1;k<=n;k++){
      const x=start.x+dx*k/n,z=start.z+dz*k/n,y=altitude(x,z);
      assert.ok(valid(x,z),'Blocked path from '+(a.id??'street')+' to '+b.id);
      // A small lip joins the timber pier to the stone quay.
      assert.ok(Math.abs(y-previous)<.075,'Sudden height change at '+[x,z]);
      previous=y;
    }
    start=end;
  }
}
for(const from of destinations){
  assert.equal(zone(from.x,from.z),from.id);
  for(const to of destinations)if(from!==to)verify(from,to);
}
// These used to graze the library door jamb on a diagonal or stall beside a tree.
for(const start of [{x:street,z:27},{x:-73,z:quayZ(-73)-1.7},{x:63,z:quayZ(63)-2}])verify(start,study);
for(const [x,z] of quay)verify({x,z},study);
for(const {start,end,arch,landing} of spans){
  const x=(start+end)/2,z=quayZ(x);
  if(!landing)assert.equal(valid(x,z+(arch?2.7:quayWidth)),false);
  assert.equal(zone(x,z),'quay');
  assert.equal(altitude(x,z),3);
}
// The western path runs directly behind the cafe at the same Z as its floor.
assert.equal(altitude(-77,39),3);
let sampled=0;
for(let x=-81;x<=89;x+=.22)for(let z=-42;z<82.46;z+=.22){
  if(!valid(x,z))continue;
  assert.ok(route({x,z},study).length,'No route to study from '+[x,z]);
  assert.ok(height(x,z)<altitude(x,z),'Terrain above the path at '+[x,z]);
  sampled++;
}
console.log({pairs:destinations.length*(destinations.length-1),sampled});
