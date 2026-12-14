import {T,V,mat,PI,TAU} from '../atelier.js';
import {plateUV} from './prints.js';
import {turned,peg} from './carving.js';
const dark=0x3d261d,oak=0x864724,pin=0xe6b158,iron=0x23343d,teal=0x246364;
const ring=new T.TorusGeometry(1,.044,6,36);
const latitudes=new T.TorusGeometry(1,.009,4,40);
let atlas;

function globe(b){
  if(!atlas){
    atlas=new T.SphereGeometry(1,40,24);
    const {uv}=atlas.attributes;
    for(let k=0;k<uv.count;k++)uv.setXY(k,...plateUV(3,uv.getX(k),uv.getY(k)));
  }
  const y=.997,r=.573;
  b.part(atlas,mat.print,0xffffff,0,y,0,r,r,r,[0,-.41,0],[1,1]);
  for(let i=-2;i<=2;i++){
    const a=PI*i/6,w=(r+.005)*Math.cos(a);
    b.part(latitudes,mat.brass,pin,0,y+(r+.005)*Math.sin(a),0,w,w,w,[PI/2,0,0]);
  }
  for(let i=0;i<6;i++)b.part(latitudes,mat.brass,pin,0,y,0,r+.004,r+.004,r+.004,[0,PI*i/6+.247,0]);
  b.part(ring,mat.brass,pin,0,y,0,.666,.666,.666);
  b.part(ring,mat.wood,dark,0,y,0,.763,.763,.763,[PI/2,0,0]);
  b.part(latitudes,mat.brass,pin,0,y+.014,0,.794,.794,.794,[PI/2,0,0]);
  for(let i=0;i<32;i++){
    const a=i*TAU/32;
    b.box(.764*Math.sin(a),y+.034,.764*Math.cos(a),.017,.009,i%4?.033:.069,pin,mat.brass,[0,a,0]);
  }
  for(const s of [-1,1]){
    b.cyl(0,y+s*.664,0,.026,.034,.181,pin,mat.brass,10);
    b.oval(0,y+s*.762,0,.071,.061,.071,pin,mat.brass);
    turned(b,s*.746,0,0,[[0,.095],[.047,.102],[.074,.067],[.31,.04],[.36,.076],[.43,.052],
      [.594,.086],[.791,.046],[.882,.08],[.964,.074]],dark,mat.wood,10);
    b.box(s*.414,.064,0,.741,.063,.124,oak,mat.wood);
    for(const h of [.094,.851,.933])b.cyl(s*.746,h,0,.079,.081,.031,pin,mat.brass,10);
  }
  turned(b,0,0,0,[[0,.384],[.033,.396],[.076,.368],[.096,.289],[.147,.236],
    [.192,.129],[.238,.107],[.279,.143],[.346,.086]],oak,mat.wood,20);
  for(const [h,w] of [[.052,.391],[.122,.278],[.276,.148]])b.cyl(0,h,0,w,w,.023,pin,mat.brass,20);
}
function telescope(b){
  const origin=new V(0,1.245,0),axis=new V(-.873,.413,.259).normalize();
  const rotation=new T.Quaternion().setFromUnitVectors(new V(0,1,0),axis);
  function tube(t,length,r,tint,m=mat.brass){
    const p=origin.clone().addScaledVector(axis,t);
    b.cyl(p.x,p.y,p.z,r,r,length,tint,m,20,rotation);
  }
  for(const [x,z] of [[-.548,.311],[.595,.22],[.044,-.37]]){
    const a=new V(0,1.13,0),foot=new V(x,.02,z);
    b.beam(a,foot,.048,oak,mat.wood);
    b.beam(a.clone().lerp(foot,.669),new V(0,.55,0),.017,pin,mat.brass);
    for(const t of [.13,.678,.951])b.beam(a.clone().lerp(foot,t),a.clone().lerp(foot,t+.047),.061,pin,mat.brass);
  }
  tube(-.871,.342,.071,pin);tube(-1.028,.068,.103,dark);
  tube(-.535,.48,.106,0x975529);tube(.186,1.156,.16,teal);
  tube(.791,.298,.201,pin);tube(.932,.074,.222,dark);
  tube(.978,.021,.183,0x558dba,mat.porcelain);
  for(const t of [-.76,-.72,-.543,-.39,-.336,.032,.079,.583,.632,.824,.883]){
    tube(t,t===.032?.112:.025,t<-.4?.119:t>.78?.212:.174,pin);
  }
  b.cyl(0,1.124,0,.149,.115,.324,iron,mat.brass);
  peg(b,0,1.149,.185,.145);peg(b,0,1.149,.249,.084,oak);
  peg(b,0,1.149,.279,.047);
}
function lanterns(b,signal,c){
  for(let i=-1;i<=1;i++){
    const x=i*.648,y=1.369-(i+1)*.254;
    const tint=signal?[0xff4932,0xffbc39,0x7bf6bf][i+1]:[0xffdc9a,0xffb151,0xffdeac][i+1];
    turned(b,x,0,0,[[0,.219],[.032,.232],[.058,.201],[.108,.193],[.17,.093],
      [.191,.11],[.247,.047],[y-.436,.034],[y-.291,.111],[y-.206,.21]],iron,mat.brass,12);
    b.cyl(x,y,0,.229,.185,.437,tint,mat.lit,8);
    b.cyl(x,y+.327,0,.048,.302,.218,c,mat.brass,8);
    b.part(ring,mat.brass,pin,x,y+.537,0,.091,.098,.091);
    for(const [h,r] of [[.054,.22],[.167,.116],[y-.33,.115],[y-.214,.211],
      [y-.163,.198],[y+.144,.241],[y+.211,.277],[y+.442,.076]]){
      b.cyl(x,h,0,r,r,.031,pin,mat.brass,8,null,h===.054);
    }
    for(let j=0;j<8;j++){
      const a=PI*j/4,X=Math.sin(a),Z=Math.cos(a);
      const at=(r,h)=>new V(x+r*X,y+h,r*Z);
      b.beam(at(.189,-.217),at(.237,.217),.014,iron,mat.brass,6,true);
      b.beam(at(.303,.223),at(.052,.445),.012,pin,mat.brass,5,true);
    }
  }
}
export function instrumentModel(b,job,c){
  if(job==='map')globe(b);
  else if(job==='stars')telescope(b);
  else lanterns(b,job==='signal',c);
}
