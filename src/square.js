import {T,V,PI,TAU,mat,Batch,smooth,random} from './atelier.js';
import {cream,oak,brass,ruby,pine,ink,flowers} from './architecture.js';
import {ground,belfryY} from './layout.js';

export const fountain={x:22,z:38};
function market(b,x,z,angle,c){
  if(mat.art)return mat.art.stand(b,x,z,angle,c);
  b.at(x,ground,z,angle);
  for(const s of [-1,1]){
    b.cyl(s*2.17,1.47,0,.079,.092,2.91,oak,mat.wood,8);
    b.cyl(s*2.17,2.91,0,.12,.13,.23,brass,mat.brass,8);
    b.box(0,2.63,s*.68,4.73,.139,1.63,c,mat.outdoor,[s*.46,0,0]);
    for(let j=-3;j<=3;j++)b.box(j*.668,2.723,s*.68,.32,.07,1.69,cream,mat.outdoor,[s*.46,0,0]);
  }
  b.box(0,.51,0,4.21,1,1.81,oak,mat.wood);
  b.box(0,1.04,0,4.54,.14,1.95,0xac6948,mat.wood);
  for(const s of [-1,1])flowers(b,1.07*s,.85,1.03,2.06);
  for(let j=-2;j<=2;j++){
    b.box(j*.802,1.22,0,.781,.34,1.46,0xbb7548,mat.wood);
    for(let k=0;k<12;k++){
      b.oval(j*.802+(k%3-1)*.202,1.411+.04*Math.cos(k),.316*(Math.floor(k/3)-1.5),.146,.153,.134,
        [0xc82d28,0xe6ae36,0x8fa73a,0xe57623,0xb33243][j+2],mat.outdoor,null,6);
    }
  }
  b.at();
}
function basin(b){
  b.at(fountain.x,ground,fountain.z);
  const stone=0xe5caa5;
  for(const [y,top,bottom,h,color,m] of [
    [.09,2.77,2.87,.18,stone,mat.stone],[.31,2.29,2.46,.39,stone,mat.stone],
    [.59,2.41,2.25,.22,stone,mat.stone],[.72,2.24,2.24,.08,0x4cbab9,mat.brass],
    [1.16,.24,.58,.87,stone,mat.stone],[1.65,1.34,.25,.44,stone,mat.stone],
    [1.93,1.31,1.36,.11,brass,mat.brass],[2.32,.15,.29,.89,pine,mat.brass],
    [2.79,.76,.17,.29,stone,mat.stone],[2.98,.78,.78,.13,brass,mat.brass]
  ])b.cyl(0,y,0,top,bottom,h,color,m,32);
  b.part(new T.TorusGeometry(2.336,.13,8,40),mat.outdoor,cream,0,.756,0,1,1,1,[PI/2,0,0]);
  b.oval(0,3.24,0,.245,.263,.245,brass,mat.brass);
  for(let j=0;j<12;j++){
    const a=TAU*j/12;
    const at=(r,y)=>new V(r*Math.cos(a),y,r*Math.sin(a));
    for(const [from,to,h,end] of [[.24,1.05,3.27,1.96],[1.19,1.99,1.96,.78]]){
      const curve=new T.QuadraticBezierCurve3(at(from,h),at(from+.64,h+.52),at(to,end));
      b.part(new T.TubeGeometry(curve,8,.042,4,false),mat.lit,0xbdecee,0,0,0);
    }
  }
  b.at();
}
function paintedBirds(parent,n){
  const body=new Batch();
  body.oval(0,.16,0,.111,.125,.24,0xfff6db);
  body.oval(0,.265,-.176,.089,.096,.091,0xfffcf3);
  body.oval(0,.257,-.278,.032,.023,.064,0xee9229);
  body.oval(0,.176,.188,.091,.052,.186,0xebe4d5);
  for(const s of [-1,1]){
    body.cyl(s*.053,.062,.021,.01,.012,.128,0xcb7547);
    body.oval(s*.077,.283,-.207,.016,.015,.019,ink);
  }
  const sample=body.build(new T.Group(),false).children[0];
  const birds=new T.InstancedMesh(sample.geometry,sample.material,n);
  const wings=new T.InstancedMesh(new T.SphereGeometry(1,7,4),new T.MeshLambertMaterial({color:0xfffcf2}),2*n);
  for(const mesh of [birds,wings]){mesh.frustumCulled=false;parent.add(mesh);}
  const wing=new T.Object3D();
  return {
    pose(i,bird,t,offset,fly,rise,stroke){
      birds.setMatrixAt(i,bird.matrix);
      for(const s of [-1,1]){
        const flap=fly*stroke-(1-fly)*.32;
        wing.position.set(s*(.077+Math.cos(flap)*.235*fly),.171+Math.sin(flap)*.229*fly,.034);
        wing.scale.set(.046+fly*.289,.045,.178-.038*fly);
        wing.rotation.set(0,0,s*flap);wing.updateMatrix();
        wings.setMatrixAt(2*i+(s+1)/2,wing.matrix.premultiply(bird.matrix));
      }
    },
    finish(){birds.instanceMatrix.needsUpdate=wings.instanceMatrix.needsUpdate=true;}
  };
}
// The two halves of the flock pass either side of the belfry. Speed eases
// at both ends of a closed curve, so the landing tangent is the takeoff
// heading too. The bird model looks down its local negative Z axis.
const duration=17.4,runUp=1.35,brake=1.86;
const arcSpeed=TAU/(duration-(runUp+brake)/2);
function flightArc(age){
  if(age<=0||age>=duration)return 0;
  if(age<runUp)return arcSpeed*age*age/(2*runUp);
  const left=duration-age;
  if(left<brake)return TAU-arcSpeed*left*left/(2*brake);
  return arcSpeed*(age-runUp/2);
}
export function pigeons(parent){
  const rnd=random(1142),n=17,flock=[];
  const rig=mat.art?.doves(parent,n)??paintedBirds(parent,n);
  // Keep the market awning and the two people at the fountain clear.
  for(let i=0;i<n;i++){
    let x,z;
    do{x=21.58+(rnd()-.5)*6.41;z=41.41+rnd()*3.29;}
    while(x<19.15||(x>22.2&&z<43.32)||flock.some(p=>Math.hypot(p.x-x,p.z-z)<.778));
    const offset=rnd()*TAU,side=x<fountain.x?-1:1;
    // Leave the westernmost birds clear of the striped awning.
    const spread=(.38+.34*Math.sin(offset))*smooth(19.15,20.2,x);
    const depth=18+i%6;
    flock.push({x,z,offset,side,depth,lean:depth*spread,radius:16+i%7,delay:.14+.066*i});
  }
  const bird=new T.Object3D();
  return (t,state)=>{
    flock.forEach(({x,z,offset,delay,side,depth,lean,radius},i)=>{
      const age=state.flight-delay;
      const left=duration-age,a=flightArc(age),sn=Math.sin(a),cs=Math.cos(a);
      const yaw=Math.atan2(-side*(radius*sn+lean*cs),depth*cs);
      const rise=smooth(0,4,age)*smooth(0,4.5,left);
      const hop=smooth(0,.29,age)*smooth(0,.43,left);
      const fly=smooth(-.13,.13,age)*smooth(-.16,.19,left);
      const beat=age*(19.8+.22*Math.cos(offset))+.18*Math.sin(offset);
      const stroke=.57+(.94*Math.sin(beat)-.34)*smooth(.08,.44,left);
      const climb=.48*(1-smooth(1,4,age)),descent=.31*(1-smooth(1,4,left));
      const flare=.64*(1-smooth(.3,1.14,left));
      const pitch=hop*(climb-descent+flare)+rise*.084*Math.cos(age*.68+offset);
      bird.position.set(x+side*(radius*(1-cs)+lean*sn),
        3.015+.38*hop+rise*(26+i%7+3*Math.sin(age*.68+offset)),z-depth*sn);
      bird.rotation.set(pitch,yaw,-side*.33*rise,'YXZ');
      bird.scale.setScalar(1.27+rise*1.07);
      bird.updateMatrix();rig.pose(i,bird,t,offset,fly,rise,stroke);
    });
    rig.finish(state.flight>=19);
  };
}
export function square(parent){
  const b=new Batch();
  const jets=mat.art?.fountain(parent,{...fountain,y:ground});
  if(!jets)basin(b);
  market(b,16.72,42.6,PI/2,ruby);market(b,31.76,48.31,-PI/2,pine);
  b.at(0,belfryY-ground,-.9);
  for(const s of [-1,1]){
    const x=22+s*2.45;
    b.box(x,11.22,29.02,1.48,7.82,.126,ruby);
    b.box(x,7.31,29.02,1.048,1.048,.121,ruby,mat.plain,[0,0,PI/4]);
    b.box(x,15.23,29.02,2.02,.169,.2,brass,mat.brass);
    for(const dx of [-.68,.68])b.box(x+dx,15.23,28.84,.1,.132,.52,ink,mat.brass);
    for(const a of [0,PI/4])b.box(x,12.94,29.12,.79,.79,.102,brass,mat.brass,[0,0,a]);
  }
  b.build(parent);
  const update=pigeons(parent);
  if(jets)return (t,state)=>{jets(t);update(t,state);};
  const spray=new T.InstancedMesh(new T.IcosahedronGeometry(.061,0),new T.MeshBasicMaterial({color:0xe2ffff}),168);
  spray.frustumCulled=false;parent.add(spray);
  const m=new T.Matrix4();
  return (t,state)=>{
    update(t,state);
    for(let j=0;j<spray.count;j++){
      const a=j%12*TAU/12,top=j>=84;
      const u=(t*1.7+Math.floor(j/12)/7)%1;
      const r=(top?.24:1.19)+1.28*u-(top?.47:.48)*u*u;
      const y=(top?3.27:1.96)+1.04*u-(top?2.35:2.22)*u*u;
      spray.setMatrixAt(j,m.makeTranslation(fountain.x+Math.cos(a)*r,ground+y,fountain.z+Math.sin(a)*r));
    }
    spray.instanceMatrix.needsUpdate=true;
  };
}
