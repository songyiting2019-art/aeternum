import {T,Batch,PI,TAU,mat} from './atelier.js';
import {spool,clockTrain} from './look/tower-clock.js';

const oak=0x643519,teal=0x25464a,bronze=0xb47a3a,gold=0xe1ad5a;
function gear(parent,x,y,r,teeth,speed){
  const b=new Batch();
  b.part(new T.TorusGeometry(r*.892,.081,6,teeth*2),mat.brass,gold,0,0,0);
  for(let k=0;k<teeth;k++){
    const a=TAU*k/teeth;
    b.box(Math.sin(a)*r,Math.cos(a)*r,0,.096,.198,.119,bronze,mat.brass,[0,0,-a],.017);
  }
  for(let k=0;k<6;k++)b.box(0,0,0,.069,1.789*r,.109,bronze,mat.brass,[0,0,k*PI/6]);
  b.cyl(0,0,0,.169,.2,.41,teal,mat.brass,16,[PI/2,0,0]);
  b.cyl(0,0,.221,.116,.132,.147,gold,mat.brass,10,[PI/2,0,0]);
  const g=b.build(parent,false);g.position.set(x,y,-1.985);
  return t=>g.rotation.z=t*speed;
}
export function clockroom(parent,x,y,z){
  const group=new T.Group();group.position.set(x,y,z);parent.add(group);
  const b=new Batch();
  b.box(0,-.051,0,7.52,.11,7.921,0xb79770,mat.inner);
  for(const s of [-1,1]){
    b.box(0,.039,s*2.661,6.6,.043,.108,teal,mat.inner);
    b.box(2.861*s,.041,0,.096,.04,5.412,teal,mat.inner);
    for(const e of [-1,1]){
      b.box(2.711*s,2.409,2.633*e,.351,4.822,.386,teal,mat.wood);
      for(const h of [.438,3.842])b.box(2.711*s,h,2.633*e,.505,.246,.517,bronze,mat.brass,null,.034);
      if(e===1)b.box(2.711*s,4.211,0,.409,.445,6.783,oak,mat.wood);
      if(s===1)b.box(0,4.481,2.633*e,6.872,.442,.414,oak,mat.wood);
    }
    b.box(s*1.989,2.261,-2.345,.237,4.522,.313,oak,mat.wood);
    b.box(s*2.799,.491,0,.693,.984,4.961,teal,mat.wood);
    b.box(s*2.799,1.006,0,.846,.149,5.23,oak,mat.wood);
    for(const v of [-1.833,-.611,.611,1.833]){
      b.box(s*2.414,.498,v,.051,.597,.993,bronze,mat.wood);
      b.oval(s*2.348,.584,v,.052,.054,.063,gold,mat.brass);
      const h=1.341+.146*Math.sin(v*5);
      if(mat.art){spool(b,s*2.83,v,h);continue;}
      b.cyl(s*2.83,h,v,.229,.294,h*.422,bronze,mat.brass,16);
      b.cyl(s*2.83,h+.321,v,.123,.189,.117,teal,mat.brass,12);
    }
    b.cyl(s*1.758,2.261,-1.649,.021,.021,4.481,bronze,mat.brass,8);
    b.cyl(s*1.758,1.242+.297*s,-1.649,.126,.156,.814,gold,mat.brass,12);
    for(const h of [.81,1.66])b.cyl(s*1.758,h+.297*s,-1.649,.157,.16,.069,teal,mat.wood,12);
    // Double doors folded into the two reveals, with locks on the inner edge.
    b.box(1.174*s,1.427,3.799,.139,2.811,1.182,teal,mat.wood);
    for(const h of [.738,2.103]){
      b.box(s*1.088,h,3.799,.087,1.127,.918,oak,mat.wood);
      b.box(s*1.021,h,3.799,.046,1.005,.823,teal,mat.wood);
    }
    b.oval(s*.989,1.231,3.379,.11,.098,.092,bronze,mat.brass);
    for(const a of [-2.248,2.052]){
      b.cyl(s*2.65,3.019,a,.191,.126,.58,0xffd798,mat.lit,6);
      b.cyl(s*2.65,3.473,a,.056,.289,.334,teal,mat.brass,6);
      b.cyl(s*2.65,3.914,a,.027,.027,.672,bronze,mat.brass,8);
    }
  }
  b.box(0,2.54,-2.914,5.816,5.059,.296,teal,mat.wood);
  for(const h of [.167,4.222])b.box(0,h,-2.234,4.436,.159,.436,oak,mat.wood);
  for(let k=0;k<13;k++){
    const t=(k-6)*.091;
    b.box(2.73*Math.sin(t),3.961-2.73*Math.cos(t),-1.881,.053,k%3?.182:.361,.067,gold,mat.brass,[0,0,t]);
  }
  const hands=mat.art?clockTrain(group,b):null;
  b.build(group);
  b.cyl(0,-1.45,0,.031,.052,2.929,bronze,mat.brass,10);
  b.cyl(0,-2.928,0,.335,.335,.163,gold,mat.brass,28,[PI/2,0,0]);
  b.oval(0,-2.928,.081,.266,.266,.053,bronze,mat.brass,null,24);
  if(mat.art){
    b.cyl(0,-1.443,0,.095,.087,.359,teal,mat.brass,10);
    for(const h of [-.188,-1.261,-1.619,-2.436])b.cyl(0,h,0,.095,.104,.057,gold,mat.brass,12);
    b.part(new T.TorusGeometry(.264,.017,5,24),mat.brass,teal,0,-2.928,.109);
    for(const a of [0,PI/4])b.box(0,-2.928,.14,.174,.174,.027,gold,mat.brass,[0,0,a]);
    b.oval(0,-2.928,.168,.061,.061,.032,teal,mat.brass);
  }
  const pendulum=b.build(group,false);pendulum.position.set(0,3.982,-1.211);
  const gears=hands??[gear(group,-.723,3.078,.961,28,.173),gear(group,.874,2.861,.649,19,-.173*28/19),
    gear(group,-.442,1.716,.438,13,-.173*28/13)];
  const lamp=new T.PointLight(0xffba70,19.4,8.876,1.84);group.add(lamp);lamp.position.set(.256,2.811,.243);
  return (t,near)=>{
    group.visible=near;
    if(!near)return;
    pendulum.rotation.z=.324*Math.sin(t*PI*.833);
    for(const move of gears)move(t);
  };
}
