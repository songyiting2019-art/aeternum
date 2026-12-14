import {T,V,PI,TAU,mat,random} from '../atelier.js';
import {cream,brass,ink,oak,pine,ruby} from '../architecture.js';
import {turned} from './carving.js';
import {specimen} from './botany.js';

// Soft penumbra immediately under an object. The wider screen-space
// contact pass cannot see the feet occluded by a tabletop or a cushion.
export function footshade(){
  const c=document.createElement('canvas');c.width=c.height=96;
  const g=c.getContext('2d'),shade=g.createRadialGradient(48,48,0,48,48,47);
  for(const [t,v] of [[0,.68],[.37,.59],[.58,.32],[.843,.075],[1,0]])
    shade.addColorStop(t,'rgba(255,255,255,'+v+')');
  g.fillStyle=shade;g.fillRect(0,0,96,96);
  const m=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),vertexColors:true,transparent:true,depthWrite:false});
  const plane=new T.PlaneGeometry(1,1);
  return (b,x,y,z,w,d=w)=>{
    b.part(plane,m,0x200d12,x,y+.002,z,w,d,1,[-PI/2,0,0],[1,1]);
  };
}

export function stool(b,x,z){
  mat.art.footshade(b,x,.0226,z,1.389);
  turned(b,x,0,z,[[.336,.33],[.343,.442],[.37,.457],[.409,.451],[.431,.481],
    [.44,.459]],0x5b3022,mat.wood);
  turned(b,x,0,z,[[.424,.457],[.432,.468],[.484,.476],[.552,.464],[.588,.425],
    [.601,.372],[.618,.216],[.613,.033]],ruby,mat.plain,32);
  for(const h of [.368,.44,.575]){
    const r=h>.5?.437:.458;
    b.cyl(x,h,z,r+.009,r+.011,.018,h===.575?0xc36f51:brass,mat.brass,28,null,true);
  }
  for(const s of [-1,1])for(const k of [-1,1]){
    const a=x+.262*s,t=z+.262*k;
    turned(b,a,0,t,[[.014,.033],[.037,.061],[.082,.073],[.111,.054],
      [.176,.033],[.268,.059],[.297,.079],[.345,.065],[.384,.076]],oak,mat.wood,10);
    b.cyl(a,.123,t,.046,.055,.023,brass,mat.brass,10);
    mat.art.footshade(b,a,.0226,t,.242);
  }
  for(let j=0;j<18;j++){
    const a=j*TAU/18;
    b.oval(x+.471*Math.sin(a),.479,z+.471*Math.cos(a),.013,.014,.013,brass,mat.brass,null,5);
  }
  b.cyl(x,.614,z,.024,.023,.012,0x7a2528,mat.wood,12);
}
export function table(b,x,z,leg){
  mat.art.footshade(b,x,.0226,z,2.474,2.263);
  turned(b,x,0,z,[[.023,.471],[.053,.506],[.117,.494],[.143,.455],[.17,.305],[.214,.278],
    [.262,.163],[.353,.134],[.411,.158],[.496,.119],[.744,.102],[.811,.205],
    [.857,.289],[.928,.314]],leg,mat.wood);
  for(const [h,r] of [[.126,.481],[.244,.217],[.433,.157],[.782,.179],[.886,.311]])
    b.cyl(x,h,z,r,r,.023,brass,mat.brass,24);
  turned(b,x,0,z,[[.873,.321],[.886,.729],[.904,.838],[.941,.86],[.968,.921],
    [1.035,.924],[1.08,.929],[1.106,.898],[1.106,.001]],0x9a512b,mat.burl,48);
  b.part(new T.TorusGeometry(.81,.005,6,48),mat.brass,brass,x,1.107,z,1,1,1,[PI/2,0,0]);
  b.cyl(x,1.027,z,.932,.932,.019,brass,mat.brass,48,null,true);
}
const grip=new T.TorusGeometry(.072,.014,9,24,PI*1.53);
export function cup(b,x,y,z){
  mat.art.footshade(b,x,y,z,.649,.594);
  turned(b,x,y,z,[[.004,.147],[.009,.187],[.031,.223],[.056,.252],
    [.063,.247],[.057,.22],[.026,.163],[.024,.001]],cream,mat.porcelain,36);
  turned(b,x,y,z,[[.019,.081],[.054,.093],[.067,.071],[.078,.1],[.119,.138],
    [.172,.158],[.244,.164],[.262,.162],[.262,.155],[.21,.151],[.128,.131],
    [.081,.091],[.081,.001]],0xffefcd,mat.porcelain,36);
  for(const [h,r] of [[.058,.25],[.041,.093],[.254,.165],[.222,.165]]){
    b.cyl(x,y+h,z,r,r,.008,brass,mat.brass,36,null,true);
  }
  b.part(grip,mat.porcelain,cream,x+.18,y+.167,z,.965,1.065,1,[0,.0,-.765*PI]);
  b.cyl(x,y+.232,z,.153,.147,.006,0x462016,mat.plain,36);
  b.cyl(x,y+.236,z,.149,.149,.003,0x703116,mat.plain,36);
  // A foam heart on the dark coffee.
  for(const s of [-1,1])b.oval(x+s*.021,y+.238,z,.034,.002,.061,0xffdda0,mat.porcelain,[0,-s*.514,0],14);
}
const sprigs=new Map();
export function posy(b,x,y,z,angle){
  mat.art.footshade(b,x,y,z,.406);
  turned(b,x,y,z,[[.0,.094],[.01,.104],[.042,.117],[.139,.131],[.189,.091],
    [.249,.067],[.285,.069],[.304,.089],[.317,.08],[.317,.06],[.223,.052]],pine,mat.porcelain);
  for(const [h,r] of [[.023,.115],[.15,.132],[.291,.084]])
    b.cyl(x,y+h,z,r,r,.011,brass,mat.brass,24,null,true);
  for(let i=0;i<3;i++)for(const kind of ['stem','posy']){
    if(!sprigs.has(kind))sprigs.set(kind,specimen(kind));
    const tint=kind==='stem'?0x41683d:[0xf75537,0xffcc48,0xffede7][i];
    const theta=angle+2.4*i,tilt=(i-1)*.437;
    b.part(sprigs.get(kind),mat.leaf,tint,x,y+.243,z,.803,.924-.095*i,.803,[0,theta,tilt]);
  }
}

export function paneling(b,paint){
  // Return the timber skirting across the two window seats. The inner
  // jambs leave the full swing of both doors clear.
  b.box(0,3.01,-.36,10.36,.272,.172,oak,mat.wood);
  b.box(0,3.154,-.354,10.39,.065,.233,paint,mat.wood);
  b.box(0,3.123,-.468,10.32,.023,.019,brass,mat.brass);
  b.box(0,2.892,-.344,2.476,.046,.168,brass,mat.brass);
  for(const s of [-1,1]){
    b.box(s*3.01,.402,-.351,3.78,.78,.106,paint,mat.wood);
    b.box(s*3.01,.113,-.398,3.796,.146,.139,oak,mat.wood);
    b.box(s*3.11,.807,-.371,2.98,.126,.243,oak,mat.wood);
    b.box(s*3.11,.743,-.42,2.872,.031,.103,brass,mat.brass);
    for(const dx of [1.209,1.674,4.559]){
      b.box(s*dx,1.469,-.381,.183,2.878,.171,oak,mat.wood);
      b.box(s*dx,1.469,-.47,.125,2.418,.042,paint,mat.wood);
      for(const y of [.196,2.758]){
        b.box(s*dx,y,-.396,.217,.225,.197,oak,mat.wood);
        b.box(s*dx,y+.103,-.398,.224,.031,.207,brass,mat.brass);
      }
    }
    for(let j=-1;j<=1;j++){
      const u=s*(3.11+.89*j);
      b.box(u,.455,-.406,.802,.437,.038,oak,mat.wood);
      b.box(u,.455,-.424,.735,.382,.032,paint,mat.wood);
      b.box(u,.455,-.448,.095,.095,.023,brass,mat.brass,[0,0,PI/4]);
    }
    const x=s*4.812;
    for(let j=0;j<9;j++){
      const z=-.846-j*1.057;
      b.box(x,.628,z,.09,.833,.935,oak,mat.wood);
      b.box(x-s*.024,.628,z,.099,.764,.863,paint,mat.wood);
      b.box(x-s*.046,.628,z,.085,.157,.157,0xc29b66,mat.brass,[PI/4,0,0]);
    }
    b.box(x,.117,-5,.17,.143,9.627,oak,mat.wood);
    b.box(x,1.176,-5,.176,.024,9.626,brass,mat.brass);
    for(let j=0;j<4;j++){
      const z=-1-j*2.62;
      b.box(s*4.749,3.676,z,.223,.54,.206,oak,mat.wood);
      b.box(s*4.526,3.902,z,.711,.143,.185,oak,mat.wood,[0,0,-s*.719]);
    }
    for(const dx of [1.291,1.346,1.429])b.box(s*dx,.059,-4.51,.014,.009,6.907,0xd39a55,mat.plain);
    for(let j=0;j<23;j++){
      const z=-1.315-j*.29;
      b.box(s*1.18,.058,z,.079,.009,.079,0xc99656,mat.plain,[0,PI/4,0]);
    }
  }
  for(let k=-3;k<=3;k++){
    const x=k*1.14;
    b.box(x,.614,-7.222,.137,.139,.049,ink,mat.brass,[0,0,PI/4]);
    b.oval(x,.611,-7.179,.058,.06,.047,brass,mat.brass,null,12);
    b.box(x,.147,-7.339,1.142,.107,.204,oak,mat.wood);
  }
}

const jarGlass=[0x664133,0x275451,0x1c3a43,0x96432d,0x8e3341,0x29493c];
export function canister(b,x,y,z,h,i){
  const rnd=random(Math.imul(i,943771));
  const n=Math.floor(rnd()*6),tint=jarGlass[n];
  const r=.099+rnd()*.052,shape=Math.floor(rnd()*4),lid=shape===1?.557:.89;
  const cork=shape===1||shape===3;
  const u=r*lid;
  const outline=[[0,r*.798],[.018,r*.914],[h*.189,r],[h*(shape===1?.62:.78),r],
    [h*.891,u*1.029],[h*.957,u*.91],[h,u]];
  turned(b,x,y,z,outline,tint,mat.porcelain,16);
  b.cyl(x,y+h+.018,z,u*1.064,u*1.089,.049,cork?oak:brass,cork?mat.wood:mat.brass,16);
  b.cyl(x,y+h+.042,z,u*.95,u,.024,shape===2?cream:tint,mat.porcelain,16);
  if(shape===3){
    for(const d of [.178,.735])b.cyl(x,y+h*d,z,r+.004,r+.004,.011,brass,mat.brass,16);
    return;
  }
  const saved=b.basis.clone();
  b.basis.multiply(new T.Matrix4().makeTranslation(x,y+h*.426,z)).multiply(new T.Matrix4().makeRotationY((rnd()-.5)*1.19));
  b.cyl(0,0,0,r+.004,r+.004,h*(shape===1?.298:.432),n%2?0xf1d3a5:0xecbe82,mat.plain,16);
  b.box(0,0,r+.004,.054,.054,.014,n%2?ruby:pine,mat.plain,[0,0,PI/4]);
  if(shape!==1)for(const dy of [-.041,.044])b.box(0,dy,r+.011,.121,.009,.013,oak,mat.plain);
  b.basis.copy(saved);
}
export function pot(b,x,y,z,i){
  mat.art.footshade(b,x,y,z,.592);
  const saved=b.basis.clone();
  b.basis.multiply(new T.Matrix4().makeTranslation(x,y,z+[.065,0,.057][i]))
    .multiply(new T.Matrix4().makeRotationY([-.353,.254,.63][i]));
  x=y=z=0;
  const k=[.613,.882,.514][i],v=y+k;
  turned(b,x,y,z,[[0,.197],[.038,.215],[k*.29,.213],[k*.65,i===2?.214:.188],
    [k-.028,.166],[k,.17]],[0x9d4b33,0xb4753f,0x2e635d][i],i===2?mat.porcelain:mat.brass,24);
  b.cyl(x,v+.033,z,.14,.179,.082,brass,mat.brass,24);
  b.oval(x,v+.057,z,.148,.087,.148,brass,mat.brass,null,14);
  b.cyl(x,v+.153,z,.031,.022,.077,ink,mat.wood,12);
  for(const h of [.031,.098,k-.056]){
    const r=.221-.044*h/k;
    b.cyl(x,y+h,z,r,r,.02,brass,mat.brass,24);
  }
  b.part(new T.TorusGeometry(.11,.021,7,21),mat.brass,0xc28a46,x,v-.195,z-.211,1,1.364,1,[0,PI/2,0]);
  const line=new T.QuadraticBezierCurve3(new V(x,v-.41,z+.136),new V(x,v-.43,z+.47),new V(x,v-.028,z+.474));
  b.part(new T.TubeGeometry(line,9,.043,9,false),mat.brass,brass,0,0,0);
  b.cyl(x,v-.035,z+.474,.065,.048,.055,brass,mat.brass,12);
  b.cyl(x,v-.006,z+.474,.041,.042,.009,ink,mat.wood,12);
  b.basis.copy(saved);
}
