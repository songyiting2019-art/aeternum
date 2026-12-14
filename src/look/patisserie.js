import {T,V,PI,TAU,mat} from '../atelier.js';
import {turned} from './carving.js';
import {enamel,bakerySigns,bakeryInk} from '../lettering.js';

const wheat=0xe6ae57,dark=0x62301d,cream=0xffe3ad,gold=0xce913a;
const crusts=new Map();
// A crescent curls toward the tips. Each turn of the pastry overlaps
// the last, with a darker edge at the exposed fold.
function shell(curved){
  if(crusts.has(curved))return crusts.get(curved);
  const p=[],ix=[],shade=[],n=curved?28:16;
  for(let j=0;j<=n;j++){
    const t=j/n,u=2*t-1,w=Math.cos(PI*u*.5);
    const fold=curved?.75+.251*(j%4)/3:1;
    const r=fold*(curved?.063+.937*w**1.32:Math.max(0,1-u*u)**.39);
    for(let k=0;k<12;k++){
      const a=k*PI/6,ca=Math.cos(a),sa=Math.sin(a),index=p.length/3;
      const bend=curved?1.127*u:0;
      const x=curved?.169*Math.sin(bend):.212*u;
      const z=curved?.06-.249*(1-Math.cos(bend)):0;
      const width=curved?.104:.137;
      const h=curved?.087:.129;
      p.push(x+sa*width*r*Math.sin(bend),Math.max(.003,h*.683+h*ca*r),z+sa*width*r*Math.cos(bend));
      const tone=(.659+.245*r+.142*ca+.052*Math.sin(32*a+21*u))*fold;
      shade.push(.187+.85*tone,tone**1.56,.97*tone*tone);
      if(j){
        const next=k===11?index-11:index+1;
        ix.push(index-12,next-12,index,next-12,next,index);
      }
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geometry.setIndex(ix);
  geometry.computeVertexNormals();
  const value={geometry,shade};
  crusts.set(curved,value);
  return value;
}

export function pastry(b,x,y,z,i){
  const curved=i%3===0;
  const {geometry,shade}=shell(curved),out=b.buffer(mat.plain),first=out.vertices*3;
  b.part(geometry,mat.plain,i%2?0xe49438:0xeaae51,x,y,z,1,1,1);
  for(let k=0;k<shade.length;k++)out.colors[first+k]*=shade[k];
  mat.art.footshade(b,x,y+.001,z,.517,.321);
  if(curved)return;
  // Follow the dome instead of laying straight rods across the loaf.
  const surface=(u,v)=>.088+.129*Math.max(0,(1-(u/.212)**2)**.78-(v/.137)**2)**.5;
  for(let j=-1;j<=1;j++){
    const edge=(a,s)=>{
      const v=a*.081,u=j*.103+.029*a+s*.022*(1-a*a);
      return [x+u,y+surface(u,v)+.001,z+v];
    };
    for(let k=0;k<6;k++){
      const a=(k-3)/3,t=a+1/3;
      const q=[edge(a,-1),edge(t,-1),edge(t,1),edge(a,1)];
      if(!k)q.pop();
      if(k===5)q.splice(2,1);
      b.face(q,0xffd789,mat.plain);
    }
  }
}

export function tart(b,x,y,z,i){
  const chocolate=i%2;
  const filling=chocolate?0x642516:0xb02438;
  turned(b,x,y,z,[[0,.124],[.024,.139],[.042,.151],[.079,.151],[.085,.147],
    [.109,.151],[.148,.14],[.158,.112],[.161,0]],chocolate?0x9e4d26:cream,mat.plain,14);
  b.cyl(x,y+.089,z,.153,.154,.033,filling,mat.plain,14,null,true);
  for(let j=0;j<7;j++){
    const a=TAU*j/7;
    b.oval(x+.087*Math.sin(a),y+.165,z+.087*Math.cos(a),.042,.039,.044,cream,mat.plain,null,6);
  }
  for(let j=-1;j<=1;j++){
    b.oval(x+j*.044,y+.211-Math.abs(j)*.019,z+.024*j,.047,.043,.041,j?0x91242e:0xd52e23,mat.porcelain);
  }
  b.oval(x+.058,y+.227,z-.03,.023,.062,.014,0x649041,mat.plain,[-.49,.11,-.882]);
}

// The wheat emblem has a narrow central stem and paired ears with
// staggered tips, repeated on both lower cabinet doors.
function ear(b,x,y,z,s){
  b.beam(new V(x,y,z),new V(x+.172*s,y+.299,z),.011,wheat,mat.brass,6);
  for(let j=0;j<5;j++)for(const d of [-1,1]){
    const t=.233+j*.154;
    b.oval(x+.173*s*t+.036*d,y+.298*t,z,.023,.053,.019,cream,mat.plain,[0,0,-s*.496-d*.775]);
  }
}
export function showcase(b,c){
  for(const s of [-1,1]){
    b.box(1.55*s,2.789,-.301,.081,.087,.88,dark,mat.wood,[.206,0,0]);
    b.beam(new V(1.55*s,2.214,-.518),new V(1.55*s,2.747,.04),.035,gold,mat.brass);
    enamel(b,s*.761,.831,.531,.431,.104,bakerySigns[s>0?1:0],bakeryInk);
    for(const t of [-1,1])ear(b,s*.692,.246,.514,t);
    for(const y of [.227,.53]){
      b.box(s*.695,y,.506,1.182,.034,.036,gold,mat.brass);
    }
  }
  b.box(0,2.843,.096,3.399,.072,.096,dark,mat.wood);
  b.box(0,2.831,.15,3.402,.024,.019,gold,mat.brass);
  b.box(0,2.275,-.45,3.025,.773,.097,c,mat.wood);
  for(const k of [-1,0,1]){
    const x=k*.906;
    b.box(x,2.253,-.386,.858,.531,.051,dark,mat.wood);
    b.box(x,2.253,-.347,.813,.494,.023,0x203935,mat.plain);
    for(const s of [-1,1]){
      b.box(x,2.253+s*.211,-.331,.761,.019,.016,gold,mat.brass);
      if(!k)ear(b,x,2.112,-.313,s);
    }
    if(k)enamel(b,x,2.257,-.314,.764,.236,bakerySigns[k>0?3:2],bakeryInk);
  }
}
