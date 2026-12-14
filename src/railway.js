import {passengerCar} from './carriages.js';
import {T,V,PI,Batch,mat} from './atelier.js';
import {brass,ink,ruby} from './architecture.js';
import {indicators} from './annunciator.js';
import {gangways} from './gangways.js';
import {carPose,carCount,boardingCar} from './rail-line.js';
import {smokestack,exhaust} from './chimneys.js';
import {railwork} from './railwork.js';

function coachRoof(b,x,w){
  const outline=[];
  for(let i=0;i<=10;i++){
    const angle=PI*i/10;
    outline.push([3.883+.435*Math.sin(angle),-1.582*Math.cos(angle)]);
  }
  const left=outline.map(p=>[x-w/2,...p]),right=outline.map(p=>[x+w/2,...p]);
  for(let i=1;i<left.length;i++)
    b.face([left[i-1],left[i],right[i],right[i-1]],ink,mat.brass);
  b.face(left.slice().reverse(),ink,mat.brass);
  b.face(right,ink,mat.brass);
  b.box(x,3.857,0,w,.104,3.175,ink,mat.brass);
  b.box(x,4.308,0,w-.37,.085,.53,ink,mat.brass);
}
function vehicle(parent,index){
  const engine=index===0;
  const b=new Batch();
  if(mat.art){
    mat.art.chassis(b,engine);
    b.box(0,1.502,0,6.64,.084,2.9,brass,mat.brass);
  }else{
    b.box(0,.89,0,6.52,.99,2.76,0xa31d1d);
    b.box(0,1.46,0,6.64,.17,2.9,brass,mat.brass);
    b.box(0,.63,0,6.61,.42,2.583,ink,mat.brass);
  }
  for(const s of [-1,1]){
    b.box(3.284*s,.884,0,.161,.371,2.838,0x6b3028,mat.wood);
    b.box(3.322*s,.748,0,.182,.376,.496,ink,mat.brass);
  }
  if(engine){
    const sides=mat.art?64:16;
    b.cyl(.82,2.46,0,1.12,1.12,4.94,ruby,mat.art?.enamel??mat.plain,sides,[0,0,PI/2]);
    smokestack(b,ink,brass);
    for(const x of [-1.2,.82,3.17])b.cyl(x,2.46,0,1.16,1.16,mat.art ? .14 : .16,brass,mat.brass,sides,[0,0,PI/2]);
    b.oval(3.36,2.48,0,.19,.35,.35,0xffe693,mat.lit);
    b.cyl(3.279,2.46,0,.912,.912,.092,ink,mat.brass,24,[0,0,PI/2]);
    b.cyl(3.344,2.46,0,.412,.466,.104,brass,mat.brass,20,[0,0,PI/2]);
    b.cyl(.357,3.63,0,.336,.414,.526,brass,mat.brass,16);
    b.oval(.357,3.89,0,.337,.183,.337,brass,mat.brass);
  }
  const u=engine?-2.12:0,w=engine?2.19:6.52;
  coachRoof(b,u,w+.22);
  if(engine){
    b.box(u,mat.art?2.66:2.553,0,w,mat.art?2.366:2.58,2.89,0xb12e24);
    const face=u-w/2;
    b.box(face-.026,2.619,0,.075,2.328,1.143,ink,mat.wood);
    b.box(face-.057,2.568,0,.052,2.194,.93,0x7c2723,mat.wood);
    b.box(face-.087,2.986,0,.027,.865,.693,0xffcf83,mat.lit);
    for(const side of [-1,1]){
      for(const rise of [1.526,2.104,3.712])
        b.box(u,rise,side*1.462,w,.059,.062,brass,mat.brass);
      b.box(u,2.919,side*1.463,1.317,1.492,.096,0x572b22,mat.wood);
      if(!mat.art){
        b.box(u,2.919,side*1.518,1.137,1.284,.042,0xffbb67,mat.lit);
        b.box(u,3.286,side*1.549,1.199,.068,.043,0x764228,mat.wood);
      }
      b.box(u,2.206,side*1.533,1.334,.082,.144,brass,mat.brass);
      b.box(u,1.827,side*1.456,1.294,.393,.073,0x772b23,mat.wood);
      b.box(u,1.827,side*1.506,1.138,.298,.033,ruby,mat.wood);
      mat.art?.compartment(b,u,0,side);
    }
  }
  if(!mat.art)for(const side of [-1,1]){
    for(const x of [-2.26,-.76,.76,2.26]){
      b.cyl(x,.72,side*.974,.72,.72,.441,ink,mat.brass,18,[PI/2,0,0]);
      b.cyl(x,.72,side*1.267,.468,.468,.205,0x642924,mat.brass,16,[PI/2,0,0]);
      b.cyl(x,.72,side*1.414,.201,.201,.115,brass,mat.brass,12,[PI/2,0,0]);
    }
    if(engine)b.box(0,.722,side*1.482,4.533,.119,.073,0x906144,mat.brass);
  }
  mat.art?.livery(b,u,w,engine);
  return engine?b.build(parent,false):passengerCar(b,parent,index);
}
export function railway(parent){
  const b=new Batch(true);
  railwork(b);
  b.build(parent);
  const train=Array.from({length:carCount},(_,i)=>vehicle(parent,i));
  const corridors=gangways(parent,train),schedule=indicators(parent);
  const crank=mat.art?.drive(train);
  const links=new T.InstancedMesh(new T.BoxGeometry(1,.219,.243),
    new T.MeshPhongMaterial({color:ink,shininess:24}),carCount-1);
  links.frustumCulled=false;parent.add(links);
  const a=new V(),c=new V(),axis=new V(1,0,0),direction=new V(),link=new T.Object3D();
  const steam=exhaust(parent,train[0]);
  return (t,state,px,pz,inside)=>{
    const head=state.track;
    schedule(state,px,pz,inside);
    train.forEach((car,i)=>{
      const {x,y,z,yaw,pitch}=carPose(head,i);
      car.position.set(x,y,z);
      car.rotation.set(0,yaw,pitch,'YXZ');
      const lit=(state.riding||state.crossing)&&Math.abs((state.coach??boardingCar)-i)<=1;
      car.userData.detail?.(inside&&Math.hypot(px-x,pz-z)<93,lit);
      car.userData.open?.(state.door||0);
      if(i){
        const prev=train[i-1];
        a.set(-3.249,.748,0).applyQuaternion(prev.quaternion).add(prev.position);
        c.set(3.249,.748,0).applyQuaternion(car.quaternion).add(car.position);
        direction.subVectors(a,c);
        link.scale.x=direction.length();
        link.position.lerpVectors(a,c,.5);
        link.quaternion.setFromUnitVectors(axis,direction.normalize());
        link.updateMatrix();
        links.setMatrixAt(i-1,link.matrix);
      }
    });
    crank?.(head,px,pz,inside);
    const hub=train[boardingCar].position;
    corridors(inside&&Math.hypot(px-hub.x,pz-hub.z)<118);
    links.instanceMatrix.needsUpdate=true;
    steam(t,state);
  };
}
