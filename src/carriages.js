import {T,V,mat,PI} from './atelier.js';
import {trunk} from './station-house.js';
import {bulkhead,mail,lookout,tea} from './coach-fittings.js';
import {enamel} from './lettering.js';
import {boardingCar} from './rail-line.js';
import {drapes,cushion} from './look/cloth.js';

const walnut=0x56251b,pin=0xd29b47,cream=0xffdc9c,red=0xb53926,ink=0x213434;
const colours=[0,0x793135,0x22514b,0x3b485d,0x694632];
const labels=['','邮 政 车','湖 畔 快 车','观 景 车','松 林 茶 座'];
function window(b,x,j,side,seat){
  const z=side*1.419,inside=side*1.325;
  if(mat.glaze)b.face([[x-.553,2.26,z],[x+.553,2.26,z],[x+.553,3.653,z],[x-.553,3.653,z]],0xffffff,mat.glaze);
  if(mat.weave){
    b.at(x,3.639,inside,side===1?PI:0);
    drapes(b,0,0,0,1.113,1.364,.208,cream,seat,true);
    b.at();
  }
  for(const k of [-1,1]){
    b.box(x+k*.568,2.912,z,.084,1.516,.152,walnut,mat.wood);
    b.box(x+k*.565,2.912,z+side*.084,.023,1.493,.023,pin,mat.brass);
    if(mat.weave)continue;
    const x0=x+k*.573;
    for(let i=0;i<3;i++){
      const tint=i%2?0xe7b678:cream,xx=x0-k*(i+.5)*.049;
      b.cyl(xx,2.661,inside,.021,.043,.744,tint,mat.plain,7,[0,0,-k*(i-.26)*.038]);
      b.cyl(xx,3.327,inside,.054,.021,.596,tint,mat.plain,7,[0,0,k*(i-.31)*.038]);
    }
    b.box(x0-k*.066,3.019,inside,.136,.067,.105,seat,mat.wood);
  }
  for(const y of [2.24,3.298,3.63])b.box(x,y,z,1.189,.074,.161,walnut,mat.wood);
  b.box(x,3.469,z,.054,.319,.133,walnut,mat.wood);
  b.box(x,2.199,side*1.421,1.209,.084,.279,pin,mat.brass);
  b.box(x,1.858,side*1.472,1.166,.421,.047,walnut,mat.wood);
  b.box(x,1.858,side*1.509,1.055,.356,.034,red,mat.wood);
  b.cyl(x,1.858,side*1.55,.104,.111,.033,pin,mat.brass,14,[PI/2,0,0]);
  b.box(x,1.858,side*1.579,.113,.113,.024,seat,mat.wood,[0,0,PI*.25]);
  for(const k of [-1,1])b.box(x+.321*k,1.858,side*1.546,.289,.031,.034,pin,mat.brass);
}
function seat(b,x,dir,z,c){
  b.box(x,1.726,z,.462,.392,.813,walnut,mat.wood,null,.032);
  b.box(x,1.979,z,.613,.184,.833,c,mat.plain,null,.081);
  if(mat.weave){
    b.box(x-dir*.279,2.238,z,.168,.753,.813,c,mat.plain,[0,0,dir*.109],.068);
    cushion(b,x-dir*.331,2.593,z,.728,.178,.243,cream,[0,dir*PI/2,0]);
  }else{
    b.box(x-dir*.279,2.267,z,.173,.859,.843,c,mat.plain,[0,0,dir*.109],.074);
    b.box(x-dir*.293,2.663,z,.168,.142,.724,cream,mat.plain,[0,0,dir*.121],.047);
  }
  for(const k of [-1,1]){
    b.box(x,2.168,z+k*.398,.52,.088,.054,walnut,mat.wood,null,.017);
    b.cyl(x+.161*dir,2.046,z+k*.398,.031,.031,.211,pin,mat.brass,8);
  }
  for(let k=-1;k<=1;k++)b.oval(x-dir*.195,2.341,z+k*.203,.021,.026,.026,pin,mat.brass);
}
function light(b,x){
  b.cyl(x,3.742,0,.167,.151,.145,pin,mat.brass,16);
  b.oval(x,3.664,0,.193,.117,.193,0xffdc9b,mat.lit,null,14);
  b.cyl(x,3.566,0,.081,.056,.043,pin,mat.brass,12);
}
function saloon(b,index){
  const c=colours[index];
  for(let j=0;j<12;j++)b.box(0,1.548,(j-5.5)*.23,6.345,.023,.226,j%2?0x764129:0x8b4b27,mat.wood);
  b.box(0,1.568,0,6.103,.018,.943,c);
  for(const s of [-1,1])b.box(0,1.58,s*.421,6.031,.008,.037,pin);
  b.box(0,3.782,0,6.371,.061,2.954,0xbc7544,mat.wood);
  for(const x of [-1.903,0,1.903])light(b,x);
  for(const s of [-1,1]){
    bulkhead(b,index,s,c);
    b.box(s*1.691,3.723,0,.068,.082,2.895,walnut,mat.wood);
    for(const side of [-1,1]){
      const z=side*1.405;
      b.box(s*1.94,1.861,z,2.588,.704,.148,red,mat.wood);
      b.box(s*1.943,3.713,z,2.583,.181,.174,red,mat.wood);
      for(const u of [.703,1.937,3.15])b.box(s*u,2.895,z,.149,1.611,.173,red,mat.wood);
      for(const y of [1.589,2.102,3.731])b.box(s*1.932,y,side*1.508,2.561,.055,.054,pin,mat.brass);
      for(let j=0;j<2;j++)window(b,s*(1.303+j*1.236),j,side,c);
      if(index===1)mail(b,s,side,c);
      else if(index===3)lookout(b,s,side,c);
      else{
        seat(b,s*1.217,s,side*.914,c);seat(b,s*2.632,-s,side*.914,c);
        if(index===4)tea(b,s,side);
        else{
          b.box(s*1.903,2.232,side*1.093,.429,.071,.539,0xa66136,mat.burl??mat.wood,null,.019);
          b.cyl(s*1.901,2.339,side*1.06,.086,.067,.143,cream,mat.porcelain??mat.plain,12);
          b.cyl(s*1.901,2.413,side*1.06,.074,.074,.007,0x44271c,mat.plain,12);
        }
      }
      if(index<3){
        for(const d of [.726,.933,1.16])b.cyl(s*1.878,3.393,side*d,.021,.027,2.104,pin,mat.brass,8,[0,0,PI/2]);
        for(const u of [.891,2.76])b.beam(new V(s*u,3.384,side*.711),new V(s*u,3.746,side*1.229),.022,pin,mat.brass,8);
        if(s*side===1)trunk(b,s*1.805,3.421,side*.992,.905,.268,.469,s>0?0x804b31:c);
      }
      b.cyl(s*.628,2.64,side*1.299,.026,.026,2.038,pin,mat.brass,10);
    }
  }
  b.box(0,2.681,-1.426,1.346,2.299,.109,walnut,mat.wood);
  b.box(0,2.945,-1.471,1.097,1.202,.125,0xffcc82,mat.lit);
  b.box(0,2.96,-1.361,1.097,1.163,.049,c,mat.wood);
  enamel(b,0,3.218,-1.332,1.009,.271,labels[index]);
  enamel(b,0,2.797,-1.332,.968,.263,'果园 · 云杉','#602f24');
  b.box(0,3.705,1.423,1.287,.197,.124,walnut,mat.wood);
  b.box(0,1.558,1.441,1.296,.028,.254,pin,mat.brass);
}
function halfDoor(b,s){
  const x=s*.318;
  for(const [y,h] of [[1.909,.689],[3.538,.153]])b.box(x,y,1.476,.638,h,.111,red,mat.wood);
  for(const k of [-1,1])b.box(x+k*.271,2.879,1.476,.095,1.329,.11,walnut,mat.wood);
  const a=x-.241,c=x+.241;
  if(mat.glaze)b.face([[a,2.233,1.493],[c,2.233,1.493],[c,3.485,1.493],[a,3.485,1.493]],0xffffff,mat.glaze);
  for(const y of [2.194,3.457])b.box(x,y,1.477,.596,.045,.147,pin,mat.brass);
  b.cyl(.109*s,2.306,1.548,.025,.025,.388,pin,mat.brass,9);
  b.box(x,1.921,1.544,.449,.417,.027,walnut,mat.wood);
  b.box(x,1.921,1.568,.376,.332,.023,red,mat.wood);
}
// Flat folds and brass inlays keep the lit windows legible from the globe.
// These faces share the existing two shell materials on each coach.
function coachShell(b,index){
  const panel=colours[index];
  b.box(0,2.654,0,6.372,2.244,2.834,red,mat.wood,null,0);
  for(const side of [-1,1]){
    const z=1.428*side;
    b.box(0,2.537,z,1.307,2.059,.104,walnut,mat.wood,null,0);
    b.box(0,2.842,z+side*.067,1.073,1.079,.029,0xffc880,mat.lit);
    b.box(0,2.901,z+side*.096,.096,1.269,.056,red,mat.wood,null,0);
    for(const s of [-1,1]){
      b.box(s*1.918,2.902,z,2.408,1.574,.086,walnut,mat.wood,null,0);
      b.box(s*1.918,1.856,z,2.361,.454,.086,panel,mat.wood,null,0);
      for(const j of [0,1]){
        const x=s*(1.303+j*1.236);
        const stamp=(points,d,c,m)=>b.face(points.map(([u,y])=>[x+side*u,y,z+side*d]),c,m);
        stamp([[-.526,2.266],[.526,2.266],[.526,3.544],[-.526,3.544]],.066,j?0xffb464:0xffd28b,mat.lit);
        stamp([[-.031,3.28],[.031,3.28],[.031,3.554],[-.031,3.554]],.085,walnut,mat.wood);
        for(const k of [-1,1]){
          for(const [lo,hi,u,v] of [[2.266,2.616,.38,.453],[2.616,3.276,.453,.301+.046*j]]){
            const fold=[[k*u,lo],[k*.526,lo],[k*.526,hi],[k*v,hi]];
            stamp(k<0?fold.reverse():fold,.078,0xc05d35,mat.lit);
          }
        }
        stamp([[0,1.71],[.138,1.856],[0,2.002],[-.138,1.856]],.061,pin,mat.wood);
      }
      for(const y of [2.109,3.286,3.725])
        b.box(s*1.934,y,z+.094*side,2.454,.066,.044,cream,mat.wood,null,0);
    }
  }
}
export function passengerCar(b,parent,index){
  const g=b.build(parent,false);
  g.name='coach-'+index;
  coachShell(b,index);
  const far=b.build(g,false);
  saloon(b,index);
  const central=index===boardingCar;
  if(!central)for(const s of [-1,1])halfDoor(b,s);
  const close=b.build(g,false);
  const warm=new T.Group();close.add(warm);
  warm.add(new T.PointLight(0xffc074,4.757,5.161,1.57));warm.position.set(0,3.47,0);
  g.userData.detail=(near,lit)=>{
    far.visible=!near;close.visible=near;warm.visible=near&&lit;
  };
  if(!central)return g;
  const doors=[-1,1].map(s=>{halfDoor(b,s);return b.build(close,false);});
  b.box(0,1.515,1.526,1.257,.071,.798,0x4a4540,mat.brass);
  for(const d of [1.329,1.451,1.563,1.671,1.792,1.884])b.box(0,1.557,d,1.24,.014,.042,pin,mat.brass);
  const bridge=b.build(close,false);
  g.userData.open=amount=>{
    doors[0].position.x=-amount*.614;doors[1].position.x=amount*.614;
    bridge.scale.z=.143+amount*.716;
    bridge.position.z=1.509-1.118*bridge.scale.z;
    bridge.visible=amount>.01;
  };
  return g;
}
