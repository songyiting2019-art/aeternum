import {T,V,PI,mat} from './atelier.js';
import {enamel} from './lettering.js';
import {flowers} from './architecture.js';

const walnut=0x613321,oak=0xa86233,gilt=0xd5a856,ivory=0xf2d99d,green=0x21514b,iron=0x263238;
const swatches=['#73332a','#234a47','#353955','#4d3829','#56405b','#644124'];
const inns=['lodge','tea','host','fire','cider','music','ship','loom'];
const timber=['fire','cider','honey','grain','toys','lodge','wood','signal'];
const compass=new T.TorusGeometry(.494,.047,8,30);
const rim=new T.TorusGeometry(.521,.121,7,25);

function balcony(b,width,i){
  const wood=i%2?green:walnut,full=i%3!==0;
  const a=full?width*.45:1.466,y=4.586,f=1.421;
  for(let j=0;j<6;j++)b.box(0,y-.072,.13+.236*j,2*a,.162,.227,oak,mat.wood);
  b.box(0,y-.09,f,2*a+.191,.297,.182,wood,mat.wood);
  b.box(0,y+.037,f+.046,2*a+.249,.059,.156,gilt,mat.wood);
  const rail=(u,v,s)=>{
    b.box(u,y+.493,v,s?.1:.049,1.034,s?.1:.047,s?wood:iron,s?mat.wood:mat.brass);
    if(s){
      b.box(u,y+.974,v,.155,.054,.164,oak,mat.wood);
      b.oval(u,y+1.094,v,.067,.088,.071,gilt,mat.brass);
    }
  };
  const n=full?32:14;
  for(let j=0;j<=n;j++){
    const u=(j*2/n-1)*a;
    rail(u,f,j%(n/2)===0);
    if(j%2===0&&j&&j<n)b.box(u,y+.494,f,.167,.167,.065,i%2?gilt:oak,mat.wood,[0,0,PI/4]);
  }
  b.box(0,y+.993,f,a*2+.218,.095,.162,oak,mat.wood,null,.021);
  b.box(0,y+.139,f,a*2+.091,.066,.078,wood,mat.wood);
  for(const s of [-1,1]){
    for(let j=1;j<=5;j++)rail(s*a,.234*j,false);
    b.box(s*a,y+.995,f*.5,.167,.093,f+.077,oak,mat.wood);
    b.box(s*a,y-.101,f*.5,.176,.219,f+.077,wood,mat.wood);
    const x=s*(a-.133);
    b.beam(new V(x,3.38,.105),new V(x,4.421,f-.21),.095,wood,mat.wood,8);
    b.box(x,3.84,.123,.188,1.14,.199,wood,mat.wood);
    if(full&&i%3===1)flowers(b,s*a*.66,y+.829,f+.136,1.786);
  }
  if(!full)flowers(b,0,y+.853,f+.139,2.091);
}
function plaques(b,h,job,sign){
  const awning=job==='bread',xy=job==='stars'||job==='map';
  const y=awning?3.27:3.617,z=awning?2.01:.362;
  const width=h.name.length>5?3.133:2.577;
  const colour=xy?'#192e4c':swatches[h.index%swatches.length];
  const wood=h.index%2===0?walnut:green;
  b.box(0,y,z-.105,width+.149,.768,.199,wood,mat.wood,null,.045);
  sign(b,0,y,z,width,.698,h.name,colour);
  for(const s of [-1,1]){
    const x=s*(width*.5+.054);
    b.cyl(x,y,z-.061,.041,.041,.771,gilt,mat.brass,9);
    b.oval(x,y+.392,z-.061,.079,.071,.074,gilt,mat.brass);
    if(!awning)b.box(.691*s,y,.127,.161,.239,.266,wood,mat.wood);
    else b.box(.916*s,y,1.779,.143,.307,.247,wood,mat.wood);
  }
  if(job==='stars'||job==='map'){
    for(const side of [-1,1]){
      const x=side*2.337;
      b.part(compass,mat.brass,gilt,x,y,.159,.842,.842,1);
      for(let k=0;k<8;k++){
        const a=PI*k/4;
        b.box(x+.198*Math.sin(a),y+.198*Math.cos(a),.159,.073,.355,.045,k%2?ivory:gilt,mat.brass,[0,0,-a]);
      }
      b.oval(x,y,.239,.119,.119,.094,green,mat.brass);
    }
  }
}
function shoreside(b,h,job){
  const y=3.691,s=job==='net'?-1:1;
  for(const d of [-s,s]){
    const x=h.w*.324*d;
    if(s===d){
      b.part(rim,mat.plain,ivory,x,y,.191);
      for(let j=0;j<4;j++){
        const a=j*PI/2;
        b.part(new T.TorusGeometry(.521,.13,7,5,.614),mat.plain,0xa13326,x,y,.191,1,1,1,[0,0,a-.307]);
      }
    }else{
      for(const side of [-1,1]){
        const axis=new V(.643,.53*side,0),p=new V(x,y,.248+.041*side);
        const at=t=>p.clone().addScaledVector(axis,t);
        b.beam(at(-.97),at(.731),.059,oak,mat.wood);
        b.beam(at(.319),at(1.028),.134,side>0?green:0x91332c,mat.wood);
        b.beam(at(.831),at(.91),.136,ivory,mat.wood);
      }
    }
  }
}
function stall(b,h,job){
  const x=h.w*.318,y=.722;
  b.box(x,y,.487,1.839,.167,.897,oak,mat.wood,null,.019);
  for(const s of [-1,1])b.beam(new V(x+s*.652,.103,.098),new V(x+s*.652,y-.041,.744),.059,walnut,mat.wood);
  for(let i=0;i<3;i++){
    const u=x+(i-1)*.563,v=i===1?.623:.52,r=.202+i*.03;
    const herb=job==='herbal'||job==='floral',jam=job==='jam'||job==='honey',barrel=job==='cider';
    const color=barrel?oak:herb?0xad5135:jam?0xb45922:[0x227373,0xb16831,0x594784][i];
    const finish=barrel?mat.wood:mat.porcelain??mat.plain;
    const height=barrel?.69:herb?.382:.389+.112*(i%2);
    b.cyl(u,y+.079+height/2,v,r,r*.775,height,color,finish,12);
    if(herb){
      for(let j=0;j<7;j++){
        const a=j*2.399;
        b.oval(u+.099*Math.sin(a),y+.117+height+j*.041,v+.099*Math.cos(a),
          .063,.202,.067,j%2?0x486b2e:0x748e43,mat.outdoor,[.541,a,0]);
        if(job==='floral')b.oval(u+.133*Math.sin(a),y+.317+height+j*.041,v+.133*Math.cos(a),
          .081,.096,.074,i%2?0xc7485f:0xffb135,mat.outdoor);
      }
    }else if(barrel||jam){
      for(const a of [.17,.851])b.cyl(u,y+.079+height*a,v,r+.009,r+.009,.037,barrel?iron:ivory,mat.brass,14);
      b.cyl(u,y+.093+height,v,r*.911,r,.069,barrel?walnut:ivory,mat.wood,14);
    }else{
      b.cyl(u,y+.134+height,v,r*.533,r,.148,color,finish,14);
      b.cyl(u,y+.288+height,v,r*.531,r*.526,.182,color,finish,14);
      b.cyl(u,y+.393+height,v,r*.586,r*.586,.054,gilt,mat.brass,14);
    }
  }
}
export function shopfront(b,h,sign=enamel){
  if(h.shop)return;
  const {w,levels,index,rooms:[job],front}=h;
  b.at(front.x,h.y,front.z,h.yaw);
  plaques(b,h,job,sign);
  if(inns.includes(job))balcony(b,w,index);
  if(timber.includes(job)){
    for(const s of [-1,1]){
      const x=s*(w/2-.227);
      b.box(x,2.555,.116,.172,3.388,.25,walnut,mat.wood);
      for(let k=0;k<levels;k++){
        const y=k*3.42+(k?1.126:1.014),v=k?2.62:2.52;
        b.beam(new V(x,y+v-.188,.138),new V(x-s*.853,y+v+.484,.138),.088,walnut,mat.wood);
        b.box(x,y+v*.646,.087,.168,v+.977,.189,walnut,mat.wood);
        if(k>0)b.box(s*w*.16,y+1.739,.066,.119,3.373,.157,walnut,mat.wood);
      }
    }
  }
  if(['oar','sail','net','ship'].includes(job))shoreside(b,h,job);
  if(['honey','herbal','jam','scent','floral','glass','cider','clay'].includes(job))stall(b,h,job);
  if(job==='post'){
    b.box(-1.168,1.419,.226,.542,.702,.457,0x9c2a24,mat.wood,null,.038);
    b.box(-1.168,1.792,.241,.631,.069,.524,gilt,mat.brass);
    b.box(-1.168,1.604,.463,.375,.059,.027,iron,mat.brass);
    b.box(-1.168,1.321,.463,.146,.146,.069,gilt,mat.brass,[0,0,PI/4]);
  }
  b.at();
}
