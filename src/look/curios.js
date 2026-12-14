import {T,V,PI,TAU,mat} from '../atelier.js';
import {turned,peg} from './carving.js';

const gold=0xe8ad50,oak=0x934826,dark=0x512820,iron=0x253442,ivory=0xffdf9c;
const orbit=new T.TorusGeometry(1,.025,5,32);

export function gramophone(b,c){
  turned(b,0,.836,0,[[0,.299],[.019,.326],[.049,.319],[.064,.294],[.064,0]],gold,mat.brass,24);
  b.cyl(0,.912,0,.305,.305,.026,0x23202c,mat.porcelain,32);
  for(const r of [.156,.217,.259,.293])b.part(orbit,mat.brass,iron,0,.925,0,r,r,.081,[PI/2,0,0]);
  b.cyl(0,.927,0,.116,.116,.008,c,mat.plain,24);
  b.cyl(0,.94,0,.021,.021,.029,gold,mat.brass,10);
  b.cyl(.375,.979,-.199,.032,.061,.284,gold,mat.brass,10);
  b.beam(new V(.375,1.119,-.199),new V(.186,1.052,.109),.021,gold,mat.brass);
  b.cyl(.186,1.04,.109,.061,.061,.048,iron,mat.brass,12,[0,0,PI/2]);
  b.beam(new V(.186,1.032,.109),new V(.153,.927,.077),.008,gold,mat.brass);
  turned(b,-.329,.835,-.164,[[0,.109],[.041,.12],[.078,.076],[.184,.049],
    [.474,.05],[.496,.071],[.527,.071],[.544,.046]],gold,mat.brass,12);
  b.oval(-.329,1.37,-.164,.064,.068,.066,gold,mat.brass,null,12);

  // Radial sections of a hollow horn. The last two rings turn over
  // the rolled lip and the inner colour darkens into the throat.
  const axis=new V(.454,.66,.614).normalize();
  const u=new V(axis.z,0,-axis.x).normalize(),v=new V().crossVectors(axis,u);
  const p=new V(-.329,1.37,-.164);
  const profile=[[0,.046],[.165,.059],[.383,.106],[.538,.202],[.633,.314],[.704,.442],
    [.713,.447],[.729,.439],[.719,.421],[.646,.304],[.554,.192],[.393,.096],[.165,.048],[0,.039]];
  function section(j){
    const a=j*TAU/40,wave=Math.cos(10*a);
    return profile.map(([t,r])=>p.clone().addScaledVector(axis,t+.163*r*r*wave)
      .addScaledVector(u,Math.cos(a)*r).addScaledVector(v,Math.sin(a)*r).toArray());
  }
  let last=section(0);
  for(let j=1;j<=40;j++){
    const next=section(j);
    for(let k=1;k<profile.length;k++){
      const tint=k>11?0x69331c:k>9?0xa95422:k>8?0xd5862d:k>=6?0xffd770:j%4<2?gold:0xc77a2d;
      b.face([last[k-1],next[k-1],next[k],last[k]],tint,mat.brass);
      if(j%4===2&&k>=3&&k<=5)b.beam(new V(...next[k-1]),new V(...next[k]),.006,ivory,mat.brass,5,true);
    }
    last=next;
  }
}
export function orrery(b){
  turned(b,0,.836,0,[[0,.298],[.042,.311],[.074,.278],[.097,.241],[.097,0]],dark,mat.wood,20);
  turned(b,0,.926,0,[[0,.241],[.033,.218],[.051,.119],[.094,.067],[.137,.079],[.196,.051],
    [.309,.042],[.415,.061],[.447,.079],[.471,.041],[.749,.034]],gold,mat.brass,14);
  b.cyl(0,1.15,0,.074,.091,.165,iron,mat.brass,10);
  for(let k=0;k<4;k++){
    const r=.246+.124*k,a=k*1.91+.313,s=[.049,.07,.063,.083][k];
    const tilt=new T.Quaternion().setFromEuler(new T.Euler(.904+.096*k,.224*k-.314,0,'YXZ'));
    b.part(orbit,mat.brass,k%2?gold:0xb86f38,0,1.68,0,r,r,r,tilt);
    const p=new V(Math.cos(a),Math.sin(a),0).applyQuaternion(tilt).multiplyScalar(r);
    b.beam(new V(0,1.68,0),new V(p.x,p.y+1.68,p.z),.011,gold,mat.brass);
    b.oval(p.x,p.y+1.68,p.z,s,s,s,[0xaa4928,0x4c7685,0xc96632,0x559796][k],mat.porcelain,null,12);
    if(k===3)b.part(orbit,mat.brass,gold,p.x,p.y+1.68,p.z,.124,.124,.124,[1.271,.271,0]);
  }
  b.oval(0,1.68,0,.158,.158,.158,0xffc546,mat.lit,null,18);
  b.part(orbit,mat.brass,gold,0,1.68,0,.166,.166,.166,[.117,0,0]);
}
export function tableLamp(b,c){
  turned(b,0,.836,0,[[0,.247],[.026,.244],[.038,.212],[.081,.209],[.124,.096],[.177,.071],
    [.204,.089],[.231,.042],[.673,.037],[.738,.079],[.844,.045]],gold,mat.brass,16);
  b.oval(0,.984,0,.153,.108,.153,c,mat.porcelain,null,14);
  b.cyl(0,1.371,0,.052,.067,.431,c,mat.porcelain,10);
  for(const y of [1.135,1.198,1.549])b.cyl(0,y,0,.074,.078,.038,gold,mat.brass,10);
  const p=(j,t,y,r)=>new V(r*Math.cos(TAU*(j+t)/12),y,r*Math.sin(TAU*(j+t)/12));
  for(let j=0;j<12;j++){
    const top=t=>p(j,t,2.121,.227),base=t=>p(j,t,1.622,.438);
    const mid=p(j,.5,1.584,.424);
    for(const [q,h] of [[base(0),mid],[mid,base(1)]])b.beam(q,h,.014,c,mat.wood,6,true);
    b.beam(top(0),top(1),.015,gold,mat.brass,6,true);
    b.beam(top(0),base(0),.009,gold,mat.brass,5,true);
    for(let k=0;k<2;k++){
      const t=k*.5;
      b.face([top(t).toArray(),top(t+.5).toArray(),(k?base(1):mid).toArray(),(k?mid:base(0)).toArray()],
        k?0xfad797:0xffe9b7,mat.lit);
    }
  }
  b.cyl(0,2.108,0,.221,.24,.021,ivory,mat.lit,12);
  b.cyl(0,1.644,0,.39,.409,.019,ivory,mat.lit,12);
  b.oval(0,2.159,0,.047,.081,.047,gold,mat.brass);
  b.cyl(.16,1.517,.172,.006,.006,.481,gold,mat.brass,5);
  b.oval(.16,1.273,.172,.022,.042,.022,gold,mat.brass);
}
export function helm(b){
  for(const [r,w,c] of [[.533,.09,oak],[.492,.018,gold],[.574,.022,gold]]){
    const m=c===oak?mat.wood:mat.brass;
    b.cyl(0,1.574,0,r+w/2,r+w/2,.081,c,m,32,[PI/2,0,0],true);
    const at=(j,t)=>[Math.cos(j*PI/16)*(r+t*w),1.574+Math.sin(j*PI/16)*(r+t*w),.041];
    for(let j=0;j<32;j++)b.face([at(j,-.5),at(j,.5),at(j+1,.5),at(j+1,-.5)],c,m);
  }
  for(let j=0;j<8;j++){
    const a=j*PI/4,pos=r=>new V(r*Math.sin(a),1.574+r*Math.cos(a),0);
    b.beam(pos(.08),pos(.701),.026,oak,mat.wood,9);
    for(const r of [.19,.438,.64]){
      const v=pos(r);
      b.oval(v.x,v.y,0,.043,r>.59?.098:.052,.043,r>.59?dark:oak,mat.wood,[0,0,-a]);
    }
    const v=pos(.533);
    peg(b,v.x,v.y,.047,.024);
  }
  b.box(0,1.194,-.12,.166,.709,.144,dark,mat.wood);
  b.cyl(0,.871,-.084,.177,.217,.07,gold,mat.brass,12);
  peg(b,0,1.574,-.008,.168,dark);peg(b,0,1.574,.064,.122);
  peg(b,0,1.574,.121,.071,iron);peg(b,0,1.574,.151,.046);
}

export function skep(b){
  const straw=[0xd68f3e,0xf4b14e,0xcf8132];
  const at=(j,k)=>{
    const r=.414*Math.sqrt(1-(k/12)**2),a=TAU*j/9+.127*k;
    return new V(r*Math.sin(a),.949+.083*k,r*Math.cos(a));
  };
  b.cyl(0,.869,0,.441,.454,.066,dark,mat.wood,18);
  for(let k=0;k<12;k++){
    const p=at(0,k),r=Math.hypot(p.x,p.z);
    b.part(orbit,mat.wood,straw[k%3],0,p.y,0,r,r,2.1,[PI/2,0,0]);
    b.cyl(0,p.y,0,r-.014,r,.081,straw[k%3],mat.wood,24,null,true);
    for(let j=0;j<9;j++)b.beam(at(j,k),at(j,k+1),.016,0x995628,mat.wood,5,true);
  }
  b.oval(0,1.888,0,.171,.079,.171,straw[1],mat.wood,null,16);
  b.part(orbit,mat.wood,oak,0,2.012,0,.113,.117,1.178);
  b.oval(0,1.131,.406,.122,.093,.036,0x24120f,mat.wood,null,16);
  b.part(orbit,mat.wood,dark,0,1.131,.416,.127,.091,.764);
  b.box(0,1.042,.442,.329,.026,.17,oak,mat.wood,null,.008);
}
export function brushes(b){
  turned(b,0,.837,-.071,[[0,.118],[.039,.116],[.286,.164],[.324,.173],
    [.347,.154],[.336,.137],[.253,.126],[.245,0]],0x2f6867,mat.porcelain,16);
  b.cyl(0,1.16,-.071,.176,.166,.023,gold,mat.brass,16,null,true);
  for(let j=-3;j<=3;j++){
    const h=.572+.174*Math.cos(j*4.18);
    const p=t=>new V(.101*j*t,1.062+h*t,-.068+.038*(j%3)*t);
    b.beam(p(.04),p(.834),.014,j%2?dark:oak,mat.wood,6);
    b.beam(p(.821),p(.924),.021,gold,mat.brass,7);
    const q=p(.975);
    b.oval(q.x,q.y,q.z,.026,.069,.025,[0x923128,0x2d3956,0xe6ad49][(j+3)%3],mat.plain,[0,0,-.169*j]);
  }
}
