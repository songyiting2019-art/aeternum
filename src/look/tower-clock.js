import {PI,TAU,Batch,mat} from '../atelier.js';
import {cutTeeth,pitchUnit} from './pinions.js';
import {turned,peg} from './carving.js';
const gold=0xefbc62,bronze=0xb36d2d,iron=0x27343d,copper=0xc47a37;
const front=[PI/2,0,0],pitch=.03429;

function wheel(parent,g){
  const b=new Batch(),{n,r,x,y,phase,speed}=g;
  // Reuse the clockmaker's tooth profile on all three shafts, sampling
  // just the ends and midpoint of each flank at this viewing distance.
  const points=cutTeeth(g),scale=pitch/pitchUnit;
  const ring=r-.097;
  const sections=points.map(([u,v])=>{
    const d=ring/Math.hypot(u,v);
    return [[u*d,v*d,.049],[u*scale,v*scale,.049],[u*scale,v*scale,-.049],[u*d,v*d,-.049]];
  });
  for(const [j,q] of sections.entries()){
    const prev=sections[(j+sections.length-1)%sections.length];
    for(let k=0;k<3;k++)b.face([prev[k],prev[k+1],q[k+1],q[k]],k?bronze:gold,mat.brass);
  }
  const bore=ring-.068;
  const pos=(j,d,z)=>[Math.cos(PI*j/n)*d,Math.sin(PI*j/n)*d,z];
  for(let j=0;j<n*2;j++){
    b.face([pos(j,bore,.057),pos(j,ring+.01,.057),pos(j+1,ring+.01,.057),pos(j+1,bore,.057)],bronze,mat.brass);
  }
  for(const [h,radius,t,col] of [[0,ring+.012,.122,gold],[.013,ring-.011,.108,copper],
    [.025,bore,.111,gold]]){
    b.cyl(0,0,h,radius,radius,t,col,mat.brass,n*2,front,true);
  }
  const arms=n>20?8:6;
  for(let k=0;k<arms;k++){
    const a=k*TAU/arms,ax=Math.cos(a),ay=Math.sin(a);
    b.box(ax*ring*.5,ay*ring*.5,0,ring,.078,.077,copper,mat.brass,[0,0,a],.015);
    b.box(ax*ring*.5,ay*ring*.5,.039,ring*.85,.017,.011,gold,mat.brass,[0,0,a]);
    peg(b,ax*(ring-.043),ay*(ring-.043),.064,.026,iron);
  }
  b.cyl(0,0,0,.143,.167,.204,iron,mat.brass,18,front);
  peg(b,0,0,.121,.125);peg(b,0,0,.176,.079,copper);peg(b,0,0,.207,.054,iron);
  const group=b.build(parent,false);
  group.position.set(x,y,-1.985);
  return t=>group.rotation.z=phase+t*speed;
}

export function towerWheels(){
  const main={n:28,r:28*pitch,x:-.723,y:3.078,speed:.173,phase:0};
  const wheels=[main];
  for(const [n,a] of [[19,-.134],[13,-1.367]]){
    const r=n*pitch,x=main.x+Math.cos(a)*(r+main.r),y=main.y+Math.sin(a)*(r+main.r);
    wheels.push({n,r,x,y,phase:a+PI+(a*main.n-PI)/n,speed:-main.speed*main.n/n});
  }
  return wheels.map(g=>({...g,pitch:g.n*pitchUnit,samples:3}));
}
export function clockTrain(parent,b){
  const wheels=towerWheels();
  for(const {x,y} of wheels){
    b.cyl(x,y,-2.434,.093,.118,.806,iron,mat.brass,14,front);
    peg(b,x,y,-2.708,.231,bronze);
    b.box(x,y,-2.718,.43,.435,.129,iron,mat.brass,[0,0,PI/4]);
  }
  return wheels.map(g=>wheel(parent,g));
}
export function spool(b,x,z,h){
  // Each drum stands on its own foot. Both end caps and the winding
  // grooves use the same profile and bottom plane.
  const d=h>1.37?.545:.399;
  turned(b,x,1.081,z,[[0,.264],[.028,.273],[.076,.249],[.087,.174],
    [d-.029,.174],[d,.252],[d+.058,.263],[d+.081,.133],[d+.097,0]],bronze,mat.brass,16);
  b.cyl(x,1.081+d*.5,z,.181,.184,d-.091,iron,mat.brass,16);
  for(let j=0;j<6;j++)b.cyl(x,1.185+(d-.171)*j/5,z,.187,.187,.023,gold,mat.brass,16,null,true);
  b.cyl(x,1.211+d,z,.076,.092,.091,iron,mat.brass,8);
}
