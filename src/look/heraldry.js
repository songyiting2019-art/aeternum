import {T,V,mat,PI,TAU} from '../atelier.js';
import {keep} from '../layout.js';
import {block,limestone,flag} from '../cutstone.js';
import {battlements} from './terraces.js';

const gold=0xe9b757,bronze=0x956136,ink=0x19314a,green=0x184f53,iron=0x34333a;
const ring=new T.TorusGeometry(1,.061,5,32);
const disc=(b,x,y,z,r,c)=>b.cyl(x,y,z,r,r,.078,c,mat.brass,28,[PI/2,0,0]);

// A raised compass rose. Each point has a ridge so the sun catches only
// half the blade. The same mark recurs on the pennants and the lock.
export function compass(b,x,y,z,r){
  const at=(a,len,d=0)=>[x+r*len*Math.cos(a),y+r*len*Math.sin(a),z+r*d];
  for(let i=0;i<8;i++){
    const a=i*PI/4,ray=at(a,i%2?.68:1),tip=at(a,.19,.18);
    b.face([tip,ray,at(a+PI/8,.37)],gold,mat.brass);
    b.face([tip,at(a-PI/8,.37),ray],bronze,mat.brass);
  }
  b.oval(x,y,z+r*.106,r*.267,r*.267,r*.131,green,mat.brass,null,12);
  b.oval(x,y,z+r*.218,r*.118,r*.118,r*.083,gold,mat.brass);
}

function hanging(b,x){
  const top=14.416;
  b.cyl(x,top,-9.231,.052,.052,1.54,bronze,mat.brass,10,[0,0,PI/2]);
  for(const s of [-1,1]){
    b.oval(x+s*.771,top,-9.231,.089,.089,.089,gold,mat.brass);
    b.cyl(x+s*.521,top,-9.443,.047,.047,.504,bronze,mat.brass,8,[PI/2,0,0]);
  }
  // Cut the hem to a point and run the piping round the folds instead
  // of putting a flat stripe in front of a flat standard.
  const pt=(t,v)=>{
    const bottom=8.31+.639*Math.abs(t);
    const y=bottom+(top-bottom)*v;
    return [x+.574*t,y,-9.248+.064*Math.cos(8.8*t+.66*v)+.028*Math.sin(13*t-2*v)];
  };
  const colors=[0x762032,0x962039,0xac2837];
  const cuts=[0,.022,.033,.054,.063,.233,.48,.73,.88,.908,.933,.95,1];
  for(let j=-10;j<10;j++){
    const u=j/10,w=(j+1)/10;
    for(let k=1;k<cuts.length;k++){
      const a=cuts[k-1],v=cuts[k],edge=Math.abs(j+.5);
      const trim=[2,4,9,11].includes(k)||edge===8.5;
      const c=trim?0xe0a952:colors[Math.round(1+Math.cos(8.8*(u+.05)+v))];
      b.face([pt(u,a),pt(w,a),pt(w,v),pt(u,v)],c,mat.outdoor);
    }
  }
  for(let j=-2;j<=2;j++){
    const [u,y,z]=pt(j*.417,0),h=j?.208:.39;
    b.cyl(u,y-.047,z,.031,.041,.117,gold,mat.brass,7);
    b.cyl(u,y-.09-h/2,z,.025,.077,h,0xe09b43,mat.outdoor,9);
  }
  disc(b,x,11.728,-9.151,.358,bronze);
  disc(b,x,11.728,-9.121,.307,ink);
  compass(b,x,11.728,-9.073,.448);
  for(const y of [9.513,10.204,12.864,13.544]){
    b.box(x,y,-9.151,.116,.116,.053,gold,mat.brass,[0,0,PI/4]);
  }
}

function sillGarden(b,x){
  block(b,x,7.38,-9.05,2.782,.51,.697,flag,.034);
  block(b,x,7.632,-9.034,2.879,.112,.785,limestone,.022);
  b.box(x,7.679,-8.989,2.644,.061,.54,0x493328,mat.wood);
  for(let j=-2;j<=2;j++){
    b.box(x+j*.527,7.394,-8.704,.439,.278,.045,green,mat.wood);
    b.box(x+j*.527,7.394,-8.663,.118,.118,.042,gold,mat.brass,[0,0,PI/4]);
  }
  // Plant instances are stored in world space, unlike the keep masonry.
  b.at(keep.x+x,keep.y,keep.z-8.974);
  mat.art.plants.box(b,0,7.596,.028,2.63);
  b.at();
}

// The dark enamel follows the true extrados. Give the arch an inside
// return, then project a row of small metal bosses over the stone joints.
function archTrim(b){
  const pt=(a,r,z)=>[-10+r*Math.cos(a),10.71+r*Math.sin(a),z];
  for(let i=0;i<36;i++){
    const a=i*PI/36,t=a+PI/36;
    for(const [r,R,z,c,m] of [[2.445,2.52,-9.127,bronze,mat.brass],[2.52,2.692,-9.178,ink,mat.wood],
        [2.69,2.76,-9.137,gold,mat.brass],[1.782,1.857,-9.246,bronze,mat.brass]]){
      b.face([pt(a,r,z),pt(a,R,z),pt(t,R,z),pt(t,r,z)],c,m);
      const radius=r<2?r:R,inner=r<2?-9.39:-9.663;
      const edge=[pt(a,radius,z),pt(a,radius,inner),pt(t,radius,inner),pt(t,radius,z)];
      b.face(r<2?edge.reverse():edge,c,m);
    }
    if(i%2)b.oval(...pt(a,2.601,-9.143),.063,.063,.057,gold,mat.brass);
  }
  disc(b,-10,13.58,-9.42,.68,bronze);
  b.cyl(-10,13.58,-9.379,.618,.698,.644,ink,mat.wood,32,[PI/2,0,0]);
  b.part(ring,mat.brass,gold,-10,13.58,-9.031,.559,.559,.68);
  compass(b,-10,13.58,-9.006,.556);
}

function pediment(b){
  const y=18.763;
  // Carved fan of rays on the stone behind the rose. Clip the longer
  // ones to the pitch so they never poke through the bargeboards.
  for(let j=0;j<48;j++){
    const a=j*TAU/48,dx=Math.cos(a),dy=Math.sin(a);
    const end=Math.min(4.81,(y-16.029)/Math.max(.01,-dy),5.06/Math.max(.01,dy+1.127*Math.abs(dx)));
    const r=2.096+(end-2.096)*(j%2?.51:.934);
    const p=(w,h,d)=>[-10+h*dx-w*dy,y+h*dy+w*dx,-9.728+d*.59];
    b.face([p(-.093,2.097,0),p(0,r,.013),p(0,2.097,.113)],0xd5b283,mat.dressed);
    b.face([p(0,2.097,.113),p(0,r,.013),p(.093,2.097,0)],limestone,mat.dressed);
  }
  for(const s of [-1,1]){
    const x=-10+4.923*s;
    disc(b,x,16.994,-9.622,.617,bronze);
    disc(b,x,16.994,-9.583,.548,green);
    b.part(ring,mat.dressed,limestone,x,16.994,-9.543,.635,.635,1.781);
    compass(b,x,16.994,-9.526,.498);
    for(const [dx,level,len,w,z,c] of [[3.931,19.928,11.761,.25,-9.312,ink],
        [3.872,19.781,11.456,.055,-9.285,gold]]){
      b.box(-10+s*dx,level,z,w,len,.102,c,mat.brass,[0,0,.727*s]);
    }
    for(let j=0;j<14;j++){
      const u=.282+j*.555;
      b.box(-10+u*s,24.381-1.123*u,-9.245,.129,.129,.088,gold,mat.brass,[0,0,PI/4]);
    }
  }
  b.cyl(-10,25.807,-9.281,.044,.117,1.702,gold,mat.brass,10);
  b.oval(-10,25.263,-9.281,.241,.307,.241,bronze,mat.brass,null,12);
  b.part(ring,mat.brass,bronze,-10,26.427,-9.281,.406,.406,.563);
  compass(b,-10,26.427,-9.265,.523);
}

export function heraldry(b){
  battlements(b);
  archTrim(b);
  pediment(b);
  b.box(-10,15.012,-9.559,15.568,.377,.224,ink,mat.wood);
  b.box(-10,14.577,-9.478,15.519,.073,.351,bronze,mat.brass);
  for(const s of [-1,1]){
    hanging(b,-10+s*6.786);
    sillGarden(b,-10+s*4.775);
    for(let j=0;j<5;j++){
      const u=s*(.954+j*.507),h=13.743-.11*j;
      const l=1.154-.116*j;
      b.box(-10+u,h,-9.523,.416,l,.252,flag,mat.dressed);
      b.box(-10+u,h,-9.371,.278,l-.134,.074,ink,mat.wood);
      b.box(-10+u,h,-9.317,.128,.128,.064,gold,mat.brass,[0,0,PI/4]);
    }
  }
}

// These halves move with their own door leaves, including the brass
// quadrant set into the fanlight. Nothing crosses the centre seam.
export function gateIron(b,s){
  const u=x=>-s*(1.75-x),center=u(.851);
  const path=(a,z)=>[u(1.563*Math.cos(a)),4.2+1.563*Math.sin(a),z];
  for(const face of [-1,1]){
    const z=face*.118;
    for(const x of [.161,1.516])b.box(u(x),2.238,z,.082,3.91,.052,0x4f261e,mat.wood);
    for(let k=0;k<=16;k++){
      const a=.028+k*1.504/16;
      if(k)b.beam(new V(...path(a,z)),new V(...path(a-1.504/16,z)),.041,bronze,mat.brass,6,true);
      if(k%4===2)b.beam(new V(u(.093),4.312,z),new V(...path(a,z)),.031,iron,mat.brass,6,true);
    }
    b.box(center,2.321,z,.807,.807,.048,iron,mat.brass,[0,0,PI/4]);
    b.box(center,2.321,.15*face,.708,.708,.043,green,mat.wood,[0,0,PI/4]);
    b.part(ring,mat.brass,gold,center,2.321,.179*face,.337,.337,.446);
    b.at(center,2.321,.176*face,face===1?0:PI);
    compass(b,0,0,0,.362);b.at();
    for(const y of [.711,1.376,3.112,3.758]){
      b.box(center,y,z,.102,.102,.046,gold,mat.brass,[0,0,PI/4]);
    }
  }
}
