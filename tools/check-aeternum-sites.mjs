// Run with node tools/check-aeternum-sites.mjs. Check the actual ground
// triangles under each entrance, including the corners of door landings.
import assert from 'node:assert/strict';
import {groundMesh,groundSampler} from '../src/terrain.js';
import {houses,terrainVertex,doorPoint,setback,orchard,footing,shoreAt,gardenExits,rearLane,rearLevel} from '../src/settlement.js';
import {street,streetY,alleys,curb,quayZ,quayWidth,destinations,porchBed} from '../src/layout.js';
import {valid,altitude,route} from '../src/paths.js';
import {sections} from '../src/promenade.js';
import {flights,halfWidth,stairLevel} from '../src/hillside.js';
import {plaza} from '../src/civic.js';
import {stops,railPose,railSection,platformHalf,platformRise,platformSteps} from '../src/rail-line.js';

const mesh=groundMesh(terrainVertex),{pos,idx}=mesh;
const sample=groundSampler(mesh);
// Group triangles by horizontal location, then interpolate in the same
// plane the browser uses. No ray marching or WebGL context is required.
const cells=new Map();
const key=(x,z)=>Math.floor(x/2)+256*Math.floor(z/2);
for(let i=0;i<idx.length;i+=3){
  const a=3*idx[i],b=3*idx[i+1],c=3*idx[i+2];
  const x=pos[a],y=pos[a+1],z=pos[a+2];
  if(x< -129||x>139||z< -70||z>87)continue;
  const u=pos[b]-x,v=pos[b+2]-z,p=pos[c]-x,q=pos[c+2]-z;
  const tri={x,y,z,u,v,p,q,inv:1/(u*q-v*p),dy:pos[b+1]-y,ey:pos[c+1]-y};
  const loX=Math.floor(Math.min(x,x+u,x+p)/2),hiX=Math.floor(Math.max(x,x+u,x+p)/2);
  const loZ=Math.floor(Math.min(z,z+v,z+q)/2),hiZ=Math.floor(Math.max(z,z+v,z+q)/2);
  for(let m=loX;m<=hiX;m++)for(let n=loZ;n<=hiZ;n++){
    const id=m+256*n;
    if(!cells.has(id))cells.set(id,[]);
    cells.get(id).push(tri);
  }
}
function land(x,z){
  for(const t of cells.get(key(x,z))??[]){
    const a=x-t.x,b=z-t.z;
    const r=(a*t.q-b*t.p)*t.inv,s=(b*t.u-a*t.v)*t.inv;
    if(r>=-1e-8&&s>=-1e-8&&r+s<=1+1e-8)return t.y+r*t.dy+s*t.ey;
  }
  throw new Error('No ground at '+[x,z]);
}
const start=destinations[0];
let entries=0,visits=0,walks=0,foundations=0,beds=0,caps=0;
function visit(end){
  const path=route(start,end);
  assert.deepEqual(path.at(-1),end,'Entry not reachable '+JSON.stringify(end));
  assert.deepEqual(route(end,start).at(-1),start,'Cannot return from '+JSON.stringify(end));
  let prev=start;
  for(const point of path){
    const n=Math.ceil(Math.hypot(point.x-prev.x,point.z-prev.z)*50);
    let y=altitude(prev.x,prev.z);
    for(let j=1;j<=n;j++){
      const x=prev.x+(point.x-prev.x)*j/n,z=prev.z+(point.z-prev.z)*j/n;
      const next=altitude(x,z);
      assert.ok(valid(x,z)&&Math.abs(y-next)<.076,'Step or collision on approach at '+[x,z]);
      y=next;
    }
    prev=point;
  }
  visits++;
}
for(const [i,h] of houses.entries()){
  const p=h.porch??h.yard,depth=h.shop?.89:p.length??(p.square?p.out:p.out-curb);
  const reachable=h.shop||h.porch||['quay','lane','court'].includes(h.access);
  const base=footing(h,sample);
  for(let j=-96;j<=96;j++)for(const sign of [-1,1]){
    for(const [a,c] of [[sign,j/96],[j/96,sign]]){
      const {x,z}=doorPoint(h,a*(h.w/2+.12),c*(h.d/2+.135)-h.d/2);
      const y=land(x,z);
      assert.ok(Math.abs(sample(x,z)-y)<1e-6,'Incorrect ground triangle '+[i,x,z]);
      assert.ok(y>base+.08,'Unsupported foundation '+[i,x,z,y,base]);
      assert.ok(y<h.y-.04,'Soil up the wall '+[i,x,z,y,h.y]);
      foundations++;
    }
  }
  if(p){
    assert.ok(p.tread>=.29&&p.rise<=.19&&p.rise>.12&&p.out-p.top>=.89,'Unusable landing '+i);
    assert.ok(Math.abs(h.y-p.low-p.steps*p.rise)<1e-6,'Incorrect total rise '+i);
  }
  if(reachable)visit(doorPoint(h,0,.65));
  if(h.porch||h.access==='ledge')for(const s of [-1,1]){
    const wide=p.steps>=6,inner=p.half+(wide?.225:0);
    const edge=h.porch?h.w/2+.065:p.span;
    const first=h.porch&&wide?p.out-p.top:.114;
    const last=h.porch&&!p.square?p.out-curb:p.out;
    const bed=h.porch&&porchBed(h,s);
    if(bed){
      let cursor=bed.start;
      for(const {a,c,crown} of bed.courses){
        assert.ok(Math.abs(a-cursor)<1e-7&&c>a+.35,'Broken coping on entrance '+[i,s,a]);
        for(let k=0;k<=24;k++){
          const u=a+(c-a)*k/24;
          const {z}=doorPoint(h,s*u,bed.depth);
          const pavement=p.square?p.low:streetY(z);
          assert.ok(h.y+crown>=pavement+.106,'Pavement through planter cap '+[i,s,u]);
          assert.ok(crown>=bed.soil+.014&&h.y+bed.base<pavement-.1,'Unsupported planter '+[i,s,u]);
        }
        cursor=c;
        caps++;
      }
      assert.ok(Math.abs(cursor-edge)<1e-6,'Missing end of coping '+[i,s]);
    }
    const soil=bed?h.y+bed.soil:p.low+.394;
    for(let j=0;j<=30;j++)for(let k=0;k<=30;k++){
      const {x,z}=doorPoint(h,s*(inner+(edge-inner)*j/30),first+(last-first)*k/30);
      assert.ok(land(x,z)<soil-.049,'Hillside through planting bed '+[i,s,x,z]);
    }
    beds++;
  }
  if(h.access==='ledge'){
    for(const [x,z] of orchard){
      const u=(x-h.x)*h.cos-(z-h.z)*h.sin,v=(x-h.x)*h.sin+(z-h.z)*h.cos-h.d/2;
      assert.ok(v<0||v>p.length+.55||Math.abs(u)>p.span+.55,'Tree in side yard '+i);
    }
    for(let j=-40;j<=40;j++)for(let k=0;k<=17;k++){
      const {x,z}=doorPoint(h,p.span*j/40,p.out+(p.length-p.out)*k/17);
      const d=p.low-land(x,z);
      assert.ok(d>.055&&d<10.1,'Unsupported or buried side yard '+[i,x,z,d]);
    }
  }
  for(let k=-8;k<=8;k++)for(let j=0;j<=Math.ceil(depth*22);j++){
    const v=.26+(depth-.26)*j/Math.ceil(depth*22),u=k*.091;
    const {x,z}=doorPoint(h,u,v);
    const n=p?Math.max(0,Math.min(p.steps,Math.round((v-p.out+p.top)/p.tread))):0;
    const tread=h.y-n*(p?.rise??0);
    assert.ok(land(x,z)<tread-.036,'Soil through step '+[i,x,z,tread,land(x,z)]);
    assert.ok(houses.every(o=>o===h||setback(o,x,z)>.22),'Door hits a neighbour '+i);
    assert.ok(orchard.every(([a,b])=>Math.hypot(x-a,z-b)>.48),'Tree in entrance '+i);
    if(reachable&&Math.abs(u)<(h.access==='court'?.46:h.access==='lane'?.51:.58)&&v>=.65){
      assert.ok(valid(x,z),'Blocked entrance '+[i,x,z]);
      assert.ok(Math.abs(altitude(x,z)-tread)<.103,'Walking height disagrees with stairs '+i);
    }
    entries++;
  }
  if(h.access==='quay')for(let j=-24;j<=24;j++){
    const u=j*(p.half+.223)/24,reach=shoreAt(h,u);
    const {x,z}=doorPoint(h,u,reach);
    assert.ok(reach>p.out+.15,'Quay cuts into flight '+i);
    assert.ok(Math.abs(z-quayZ(x)+quayWidth)<1e-7,'Misaligned shore paving '+i);
    if(Math.abs(u)<.57)for(let v=p.out;v<=reach+1.77;v+=.045){
      const a=doorPoint(h,u,v);
      assert.ok(valid(a.x,a.z)&&Math.abs(altitude(a.x,a.z)-3)<1e-7,'Blocked waterfront apron '+[i,u,v]);
    }
  }
}
for(const a of alleys){
  for(let z=a.north+.18;z<a.south-.18;z+=.105)for(let u=curb;u<a.end;u+=.115){
    const y=a.level+(streetY(z)-a.level)*Math.max(0,1-(u-curb)/2.6);
    assert.ok(land(street+a.sign*u,z)<y-.05,'Bank in alley '+[a.sign,u,z]);
  }
  if(a.stair){
    const end={x:street+a.sign*(a.end-1.4),z:a.north+1.06};
    visit(end);
    assert.ok(Math.abs(altitude(end.x,end.z)-a.terrace)<.001);
    visit({x:street+a.sign*(a.end-1.25),z:a.south-.92});
  }else visit({x:street+a.sign*13.68,z:(a.north+a.south)/2});
}
// Check the last step beyond the stone. A flat doorstep may still end a
// metre above the adjoining bank if the terrain was sampled at its centre.
for(const a of gardenExits)for(let j=0;j<=17;j++)for(let k=-9;k<=9;k++){
  const u=j*.05,v=k*.05,x=a.x+u*a.dx+v*a.dz,z=a.z+u*a.dz-v*a.dx;
  const drop=a.low-land(x,z);
  assert.ok(drop>.04&&drop<.19,'Exit over a cliff or in soil '+[houses.indexOf(a.h),x,z,drop]);
}
const foot=rearLane.x-2*rearLane.n*rearLane.run-rearLane.rest;
for(let x=foot-1.49;x<rearLane.x;x+=.05){
  const south=rearLane.z+rearLane.half;
  for(let z=rearLane.z-rearLane.half;z<3.4;z+=.05){
    const y=z<south?rearLevel(x):rearLane.low;
    assert.ok(land(x,z)<y-.13,'Terrain in the back lane '+[x,z,y,land(x,z)]);
  }
}
// Include strips beneath the guardrails and the full flared ends of the
// bridge. Restricting the test to walkable centres misses the corners.
let margins=0;
function checkStrip([x,n,s],[u,a,b],top,bottom){
  const count=Math.ceil((u-x)/.093);
  for(let j=0;j<=count;j++){
    const t=j/count,first=n+(a-n)*t,last=s+(b-s)*t;
    const rows=Math.ceil((last-first)/.11);
    for(let k=0;k<=rows;k++){
      const px=x+(u-x)*t,z=first+(last-first)*k/rows,y=land(px,z);
      assert.ok(y<top-.052&&y>bottom+.05,'Ground outside retaining face '+[px,z,y]);
      margins++;
    }
  }
}
for(let j=1;j<sections.length;j++)checkStrip(sections[j-1],sections[j],3,-Infinity);
for(const [a,b,c,d] of plaza)checkStrip([a[0],a[1],d[1]],[b[0],b[1],c[1]],3,-.72);
for(const [i,f] of flights.entries()){
  const {u,v,dx,dz,length,left,right,front,back,y,low}=f;
  checkStrip([left,back,front],[right,back,front],y,y-12.6);
  for(let k=0;k<=180;k++)for(let j=-15;j<=15;j++){
    const d=length*k/180,w=halfWidth*j/15;
    const x=u+dx*d-dz*w,z=v+dz*d+dx*w,earth=land(x,z);
    assert.ok(earth<stairLevel(f,d)-.19,'Rock above stair '+[i,x,z]);
    if(i)assert.ok(earth>low-9.6,'Floating stair wall '+[i,x,z]);
    margins++;
  }
}
for(const s of stops)for(const side of [-1,1]){
  const p=railPose(s),toe=railPose(s+Math.sign(p.pitch)*(platformHalf+platformSteps*.35));
  for(let k=0;k<=32;k++){
    const [x,,z]=railSection(toe,side*(2.376+(4.11-2.376)*k/32));
    const d=p.y+platformRise-platformSteps*.17-land(x,z);
    assert.ok(d>0&&d<.18,'Unreachable station '+[s,x,z,d]);
  }
}
visit({x:22,z:29.51});
for(let x=-81;x<=89;x+=.12)for(let z=-43;z<82.5;z+=.12){
  if(!valid(x,z))continue;
  assert.ok(land(x,z)<altitude(x,z)-.015,'Terrain through walking surface '+[x,z]);
  walks++;
}
console.log('Entrances OK',{buildings:houses.length,foundations,entries,beds,caps,gardenExits:gardenExits.length,alleys:alleys.length,roundTrips:visits,margins,walks});
