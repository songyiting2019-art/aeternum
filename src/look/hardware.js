import {T,V,PI,TAU,mat} from '../atelier.js';

const gilt=0xd69d45,iron=0x253035,midnight=0x352529;
const rings=new Map();
// Split, blackened chunks. Break the round outline but keep the normals
// soft so the light catches only a few broken faces above the rim.
function coal(){
  const g=new T.IcosahedronGeometry(1,1),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const r=.91+.14*Math.sin(7*x+5*y)*Math.cos(7*z-3*x);
    p.setXYZ(i,r*x+.19*y,r*Math.min(.69,y)+.16*z,r*z);
  }
  return g;
}
const charcoal=coal();
function torus(b,x,y,z,r,thickness,tint,vertical=true){
  const parts=r>1?64:r>.3?32:14,ratio=thickness/r;
  const key=parts+':'+ratio;
  if(!rings.has(key))rings.set(key,new T.TorusGeometry(1,ratio,6,parts));
  b.part(rings.get(key),mat.brass,tint,x,y,z,r,r,r,vertical?null:[PI/2,0,0]);
}

function pointer(b,x,y,z,angle,length,r){
  const ca=Math.cos(angle),sa=Math.sin(angle);
  const map=(u,v)=>[x+r*(u*ca+v*sa),y+r*(v*ca-u*sa),z];
  const half=length>.61?.041:.053;
  for(const sign of [-1,1]){
    const rim=[map(0,-.163),map(half*sign,-.089),map(.71*half*sign,.23),map(.43*half*sign,length*.93),map(0,length)];
    if(sign<0)rim.reverse();
    b.face(rim,midnight,mat.plain);
  }
  const jewel=map(0,length*.665);
  torus(b,...jewel,.06*r,.023*r,midnight);
  b.cyl(...map(0,-.126),.043*r,.037*r,.015*r,midnight,mat.plain,12,[PI/2,0,0]);
}

export function dial(b,x,y,z,r,rim,time=605,face=0xffd29b){
  const big=r>1.1;
  const disc=(depth,scale,tint,m)=>b.cyl(x,y,z+r*depth,r*scale,r*scale,r*.064,tint,m,big?64:32,[PI/2,0,0]);
  disc(0,1,0x784823,mat.brass);
  disc(.032,.954,rim,mat.wood);
  disc(.061,.889,midnight,mat.plain);
  disc(.084,.849,face,mat.lit);
  torus(b,x,y,z+.069*r,.935*r,.034*r,gilt);
  torus(b,x,y,z+.11*r,.854*r,.026*r,0xdcae59);
  if(big){
    torus(b,x,y,z+.119*r,.749*r,.006*r,0xb58148);
    torus(b,x,y,z+.12*r,.591*r,.004*r,0xc99553);
  }
  const tick=(a,d,w,h,c)=>{
    b.box(x+r*d*Math.sin(a),y+r*d*Math.cos(a),z+r*.127,r*w,r*h,r*.012,c,mat.plain,[0,0,-a]);
  };
  for(let j=0;j<12;j++){
    const a=TAU*j/12;
    tick(a,.668,j%3===0?.054:.036,.143,midnight);
    if(!big)continue;
    for(const d of [.61,.73])tick(a,d,.054,.017,midnight);
    for(let k=1;k<5;k++)tick(a+k*TAU/60,.784,.009,.035,midnight);
    if(j%3===0){
      const u=x+Math.sin(a)*r*.525,v=y+Math.cos(a)*r*.525;
      b.box(u,v,z+.136*r,.043*r,.043*r,.013*r,gilt,mat.brass,[0,0,PI/4]);
    }
  }
  pointer(b,x,y,z+.154*r,time*TAU/720,.506,r);
  pointer(b,x,y,z+.164*r,time*TAU/60,.72,r);
  disc(.177,.067,gilt,mat.brass);
  disc(.202,.031,0x722e29,mat.wood);
}

export function standard(b,x,y,z,s,id){
  // Cast-iron mounting flange, fluted base, narrow gilded collars.
  const foot=(a,u,v,h,c,m=mat.brass,n=12)=>b.cyl(x,y+a*s,z,u*s,v*s,h*s,c,m,n);
  foot(.029,.153,.169,.068,iron);
  foot(.072,.121,.148,.029,gilt);
  foot(.111,.112,.119,.062,iron);
  foot(.211,.076,.113,.158,0x233943);
  foot(.681,.043,.071,.863,iron);
  for(const h of [.304,1.014,1.083])foot(h,.069,.071,.027,gilt);
  const socket=mat.art.sockets[id.r-1];
  if(socket.stop){
    // Open, fluted fire bowl. Keep the old light centre just above the
    // mouth so the same pool of light reaches the stones and water.
    foot(1.12,.086,.067,.056,iron);
    foot(1.146,.094,.087,.026,gilt);
    foot(1.211,.14,.084,.117,iron);
    foot(1.27,.146,.147,.022,gilt);
    foot(1.285,.124,.136,.017,0x381f18);
    foot(1.295,.112,.122,.009,0x291413,mat.plain);
    b.nearby(()=>{
      torus(b,x,y+1.285*s,z,.14*s,.009*s,iron,false);
      torus(b,x,y+1.299*s,z,.119*s,.006*s,gilt,false);
      for(let i=0;i<17;i++){
        const a=i*2.4+id.r,r=.024*Math.sqrt(i),h=.024+.008*Math.cos(7*a);
        b.part(charcoal,mat.bark,i%3?0x180c0a:0x2e150d,
          x+r*s*Math.cos(a),y+(1.305-.078*r)*s,z+r*s*Math.sin(a),
          .042*s,h*s,.026*s,[.34*Math.sin(a),a,.36],[.23,.25]);
      }
      for(let i=0;i<12;i++){
        const a=i*TAU/12,u=Math.sin(a)*s,v=Math.cos(a)*s;
        const at=(r,h)=>new V(x+u*r,y+h*s,z+v*r);
        b.beam(at(.086,1.151),at(.14,1.264),.006*s,gilt,mat.brass,6,true);
      }
    });
    socket.bowl=s;
    return;
  }
  foot(1.105,.161,.066,.089,iron);
  foot(1.159,.183,.151,.032,gilt,mat.brass,8);
  foot(1.398,.179,.139,.451,id,mat.socket,8);
  foot(1.62,.238,.211,.051,gilt,mat.brass,8);
  foot(1.674,.254,.239,.062,0x1f3336,mat.brass,8);
  foot(1.793,.068,.249,.193,0x294447,mat.brass,8);
  foot(1.895,.052,.078,.054,gilt);
  b.oval(x,y+1.964*s,z,.047*s,.076*s,.047*s,gilt,mat.brass,null,10);
  for(let i=0;i<8;i++){
    const a=i*TAU/8,u=Math.sin(a)*s,v=Math.cos(a)*s;
    const at=(d,h)=>new V(x+u*d,y+h*s,z+v*d);
    b.beam(at(.14,1.159),at(.184,1.624),.013*s,iron,mat.brass,6,true);
    b.nearby(()=>b.beam(at(.251,1.701),at(.067,1.89),.006*s,gilt,mat.brass,5,true));
  }
  b.nearby(()=>{
    torus(b,x,y+1.52*s,z,.172*s,.008*s,iron,false);
    torus(b,x,y+1.24*s,z,.155*s,.006*s,iron,false);
  });
}
