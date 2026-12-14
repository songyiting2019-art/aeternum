import {T,V,mat,TAU,smooth} from './atelier.js';
import {insideTunnel} from './rail-line.js';

// Select hearths by household. Inserting a plot should not turn an
// observatory or a freestanding roof lantern into a chimney.
const burning=new Set(['cafe','host','cider','jam','net','scent','signal']);
export const hasFire=h=>burning.has(h.rooms[0]);

function plume(parent,count,opacity,name){
  const cloud=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshBasicMaterial({
    color:0xfff2de,opacity,transparent:true,depthWrite:false
  }),count);
  cloud.name=name;cloud.frustumCulled=false;parent.add(cloud);
  const fade=mat.art?.vapour(cloud),m=new T.Object3D();
  function write(index,age){
    m.updateMatrix();cloud.setMatrixAt(index,m.matrix);
    fade?.(index,age);
  }
  // A continuous throat covers the first half metre. Its lower end fits
  // inside the dark well even from a roof-level view. The wind starts above.
  function root(index,mouth,r,rotation){
    if(rotation)m.quaternion.copy(rotation);
    m.position.set(0,r*.668,0).applyQuaternion(m.quaternion).add(mouth);
    m.scale.set(r,1.46*r,r);
    write(index,-1);
    m.quaternion.identity();
  }
  return {cloud,m,write,root,soft:!!fade};
}

export function hearths(parent,flues){
  const count=17;
  const {cloud,m,write,root,soft}=plume(parent,flues.length*(count+1),.221,'hearths');
  return t=>{
    for(const [i,mouth] of flues.entries()){
      const start=i*(count+1);
      root(start,mouth,.254);
      for(let k=0;k<count;k++){
        const age=(k/count+t*.223+i*.23)%1;
        const loose=smooth(.052,.317,age),twist=age*loose;
        m.position.copy(mouth);
        m.position.x+=age*age*4.86+twist*(.51*Math.cos(i+t+age*8)+.37*Math.sin(age*12-t*.88+i));
        m.position.y+=.123+age*8;
        m.position.z+=twist*Math.sin(i+age*7);
        const r=.187+age*1.453;
        if(soft)m.scale.set(r*(1+.32*loose),.279+age*1.49+.51*loose,r);
        else m.scale.setScalar(.196+Math.sin(age*Math.PI)*.72);
        write(start+k+1,age);
      }
    }
    cloud.instanceMatrix.needsUpdate=true;
  };
}

// Model dimensions and exhaust origin share the top of the rolled lip.
export const funnel=new V(2.35,4.805,0);
export function smokestack(b,iron,brass){
  const {x,y,z}=funnel;
  b.cyl(x,y-.938,z,.57,.391,1.39,iron,mat.plain,24,null,true);
  b.cyl(x,y-1.235,z,.482,.547,.173,iron,mat.brass,24);
  b.cyl(x,y-.263,z,.656,.538,.168,iron,mat.brass,24,null,true);
  b.cyl(x,y-.136,z,.662,.658,.159,brass,mat.brass,24,null,true);
  b.cyl(x,y-.259,z,.551,.529,.057,0x251b19,mat.plain,24);
  const bead=new T.TorusGeometry(.587,.077,8,24);
  b.part(bead,mat.brass,brass,x,y-.077,z,1,1,1,[Math.PI/2,0,0]);
  const wall=new T.LatheGeometry([new T.Vector2(.516,.105),new T.Vector2(.491,-.105)],24);
  b.part(wall,mat.plain,0x332329,x,y-.155,z);
  for(let j=0;j<12;j++){
    const a=TAU*j/12;
    b.oval(x+.663*Math.sin(a),y-.159,z+.663*Math.cos(a),.024,.024,.024,0xffcf75,mat.brass,null,6);
  }
}

// Remember where the actual locomotive vented. Rail chainage alone
// misses the axle chord, pitch of the boiler, braking and station pauses.
export function exhaust(parent,engine){
  const count=32,life=1.65;
  const {cloud,m,root,write,soft}=plume(parent,count+1,.439,'locomotive exhaust');
  const history=Array.from({length:132},()=>({p:new V(),time:-Infinity,on:false}));
  const mouth=new V();
  let last=0;
  function sample(t){
    let j=last;
    while(history[j].time>t){
      const k=(j+history.length-1)%history.length;
      if(history[k].time>=history[j].time||!Number.isFinite(history[k].time))break;
      j=k;
    }
    const a=history[j],b=history[(j+1)%history.length];
    m.position.copy(a.p);
    if(t>a.time&&b.time>a.time)m.position.lerp(b.p,(t-a.time)/(b.time-a.time));
    return a.on&&a.time<=t;
  }
  return (t,state)=>{
    mouth.copy(funnel).applyQuaternion(engine.quaternion).add(engine.position);
    const on=state.wound&&!state.dwell&&!insideTunnel(state.track+funnel.x);
    const prev=history[last];
    if(t<prev.time||t-prev.time>life||mouth.distanceToSquared(prev.p)>16){
      for(const h of history)h.time=-Infinity;
    }
    if(t-prev.time>=.014||prev.on!==on){
      last=(last+1)%history.length;
      const h=history[last];h.time=t;h.p.copy(mouth);h.on=on;
    }
    let n=0;
    if(on)root(n++,mouth,.397,engine.quaternion);
    for(let i=0;i<count;i++){
      const age=(t/life+i/count)%1;
      if(!sample(t-age*life))continue;
      // Steam inherits the engine velocity and then slows as it mixes
      // with the air. The source stays centred when climbing and turning.
      const drag=age/(age+.231),wind=age*smooth(.045,.48,age);
      m.position.lerp(mouth,1-drag);
      m.position.y+=.197+age*7.48;
      m.position.x+=wind*(2.17+.493*Math.cos(age*13.+t));
      m.position.z+=wind*.59*Math.cos(age*12);
      const r=.317+age*(soft?1.97:1.33);
      m.scale.set(r,r*1.34,r);
      write(n++,age);
    }
    cloud.visible=n>0;cloud.count=n;
    if(n)cloud.instanceMatrix.needsUpdate=true;
  };
}
