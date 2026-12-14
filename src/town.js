import {facades,limeTrees} from './district-buildings.js';
import {installDistrict} from './district-install.js';
import {vertexUploads} from './runtime/preload.js';
import {rockHull} from './ripples.js';
import {vessels} from './sailing.js';
import {lakeside} from './lakeside.js';
import {clockroom} from './clockroom.js';
import {interiors} from './rooms.js';
import {lanes} from './lanes.js';
import {waterfront} from './waterfront.js';
import {hillsideSteps} from './switchback.js';
import {T,V,PI,TAU,Batch,mat} from './atelier.js';
import {street,streetY,streetLamps,belfryY} from './layout.js';
import {railway} from './railway.js';
import {hearths} from './chimneys.js';
import {bellTower,oak,brass,pine,cream,ruby,ink} from './architecture.js';
import {lamp} from './castle.js';
import {workshops} from './workshops.js';
import {square} from './square.js';
import {hardscape} from './pavement.js';
import {block,ashlar} from './cutstone.js';
function* pavement(b,parent){
  lanes(b,parent);
  hillsideSteps(b,parent);
  yield;
  waterfront(b,parent);
  hardscape(b);
  for(const s of [-1,1])for(const z of streetLamps){
    const x=street+s*4,y=streetY(z);
    block(b,x,y-.039,z,.681,.361,.678,ashlar,.022);
    lamp(b,parent,x,y+.1415,z,1.56);
  }
  // The plank fasteners sit over the stringers, carried on pairs of piles.
  for(const x of [-2.24,0,2.24])b.box(street+x,2.684,72.45,.235,.354,20.91,oak,mat.wood);
  for(let i=0;i<51;i++){
    if(mat.art)mat.art.board(b,street,62.2+i*.41,i);
    else b.box(street,2.96,62.2+i*.41,5.52,.22,.393,i%3?0xa16c44:0xb48458,mat.wood);
    if(i%10===0){
      b.box(street,2.35,62.2+i*.41,5.53,.34,.36,oak,mat.wood);
      for(const s of [-1,1]){
        if(mat.art){
          mat.art.mooring(b,street+2.7*s,62.2+i*.41,i/10+s);
          continue;
        }
        b.cyl(street+2.7*s,1.36,62.2+i*.41,.175,.244,4.55,oak,mat.wood,10);
        b.cyl(street+2.7*s,3.58,62.2+i*.41,.223,.23,.12,brass,mat.brass,10);
      }
    }
  }
}
function boat(parent,x,z,scale,angle,paint){
  const b=new Batch();
  for(let i=0;i<6;i++){
    const w=1.02+i*.084;
    b.oval(0,.16+i*.16,0,w,.28,3+w*.61,i===5?cream:i===1?ruby:paint,mat.wood,null,14);
  }
  b.oval(0,1,0,1.25,.15,3.49,0xae7240,mat.wood,null,14);
  b.cyl(0,5,0,.05,.108,8.1,oak,mat.wood,8);
  b.beam(new V(0,1.6,-2.62),new V(0,1.6,2.62),.08,oak,mat.wood);
  for(const s of [-1,1]){
    const geom=new T.PlaneGeometry(1,1,7,8), p=geom.attributes.position;
    for(let i=0;i<p.count;i++){
      const u=p.getX(i)+.5,v=p.getY(i)+.5;
      p.setXYZ(i,Math.sin(u*PI)*.69*(1-v),1.68+v*(s===1?6.51:5.59),s*(.16+u*(1-v)*2.75));
    }
    geom.computeVertexNormals();
    b.part(geom,mat.sails,s===1?0xffedc6:0xf9d09c,0,0,0);
  }
  b.box(.5,8.79,0,1.09,.53,.05,ruby);
  const g=b.build(parent,false);g.position.set(x,0,z);g.rotation.y=angle;g.scale.setScalar(scale);
  return rockHull(g,x,z,angle,scale);
}
export function* town(parent,buildings,groundAt,plan){
  mat.sails??=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide});
  const b=new Batch(true);
  const fishing=lakeside(b,parent,groundAt);
  yield;
  yield* pavement(b,parent);
  yield;
  b.build(parent);
  yield;
  const train=railway(parent);
  yield;
  let district,smoke;
  if(plan?.district)yield plan.district.then(value=>{district=value;});
  if(district){
    smoke=installDistrict(buildings,district);
  }else{
    const flues=yield* facades(b,groundAt);
    smoke=hearths(buildings,flues);
    const clusters=limeTrees(b,groundAt);
    mat.art?.leafCloud(buildings,clusters);
    yield;
    b.build(buildings);
  }
  yield;
  mat.art?.installWindows(buildings);
  bellTower(buildings,22,belfryY,24.1);
  const sail=mat.art?.skiff??boat;
  const paints=[pine,ruby,ink];
  const boats=vessels.map(({x,z,scale,angle},i)=>sail(parent,x,z,scale,angle,paints[i],i===0));
  yield;
  const works=clockroom(buildings,22,belfryY-1.56,24.1);
  const uploads=mat.art&&vertexUploads(parent);
  const rooms=interiors(buildings,uploads?.enqueue),stores=workshops(buildings),plaza=square(buildings);
  yield;
  mat.art?.installPlants(buildings,groundAt);
  if(mat.art)mat.art.nearPavers=mat.art.pave(parent,buildings,new URL('./paving-worker.js',import.meta.url),uploads.enqueue);
  return (t,state,x,z,inside,arriving,goal)=>{
    works(t,!inside||Math.hypot(x-22,z-24.1)<66);
    train(t,state,x,z,inside);plaza(t,state);smoke(t);
    boats.forEach((rock,i)=>rock(t,state.climate===1,i===0?state.boat:null));
    fishing(t,state.climate===1,state.fishing,state.phase);
    stores(t,state,x,z,inside);rooms(state,x,z,inside,arriving,goal);
    uploads?.advance();
  };
}
