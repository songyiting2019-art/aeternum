import {T,V,PI,TAU,mat} from './atelier.js';
import {jar,bear,bread,bouquet} from './trades.js';
import {dial} from './architecture.js';
import {cushion} from './look/cloth.js';
import {boundVolume} from './look/bindings.js';
import {keg,bell} from './look/domestic.js';
import {cheval,hang} from './look/haberdashery.js';
import {gramophone,orrery,tableLamp,helm,skep,brushes} from './look/curios.js';

const oak=0x81442b,dark=0x49251d,gold=0xd69c46,light=0xffdea4,cream=0xffe6c7,bronze=0x325452;
const covers=[0x913329,0x26485e,0x55622c,0xb3722b,0x3c253f,0x673637];
const torus=new T.TorusGeometry(1,.043,6,28);

// The first two workshops retain their existing fitted ground floors.
// Each upper landing has a purpose and its own set of secondary furniture.
const corners=[
  ['', 'copper'],['','case','orrery'],['bread','dresser','rocker'],
  ['music','lamp'],['trellis','settle'],['case','case','mirror'],
  ['bell','wardrobe','lamp'],['linen','rocker'],['papers','files'],
  ['copper','gramophone'],['hive','settle'],['rocker','linen','wardrobe'],
  ['cask','bell'],['herbs'],['pots','trellis'],['sacks'],['dresser'],
  ['files','rocker'],['papers','lamp','settle'],['case','files'],
  ['mirror','wardrobe'],['buoy','model'],['pots','hangers'],['linen'],['buoy'],
  ['palette','hangers','mirror'],['hangers','trellis'],['wardrobe','bell'],
  ['orrery','case','orrery'],['sacks','copper'],['herbs','pots'],['files'],
  ['hangers','mirror'],['settle','case'],['cask'],['papers'],['case']
];
const sidecars={
  0:'dresser',1:'files',13:'papers',15:'bread',16:'lamp',23:'case',24:'cask',
  31:'orrery',34:'buoy',35:'bell',36:'lantern'
};
export function roomCorner(index,k){return corners[index][k];}

function shelf(b,c,y,w=1.176){
  b.box(0,y,0,w,.078,.623,c,mat.wood,null,.013);
  b.box(0,y+.014,.315,w,.027,.047,gold,mat.brass);
}
function chest(b,c,n){
  b.box(0,.403,0,1.141,.722,.639,dark,mat.wood);
  for(let i=0;i<n;i++){
    const h=.693/n;
    b.box(0,.071+(i+.5)*h,.336,1.039,h-.028,.089,c,mat.wood,null,.015);
    for(const s of [-1,1])b.oval(s*.361,.071+(i+.5)*h,.411,.044,.044,.049,gold,mat.brass);
  }
  shelf(b,oak,.797,1.264);
  for(const s of [-1,1])b.box(s*.473,.082,0,.117,.164,.598,oak,mat.wood);
}
function folios(b,i,y,w){
  for(let j=0;j<7;j++){
    const x=(j-3)*w/7,h=.254+.151*Math.sin(j*1.236+i)**2;
    if(mat.art){
      boundVolume(b,x-w/14+.005,y,.171,w/7-.01,h,.352,covers[(j+i)%6]);
      continue;
    }
    b.box(x,y+h/2,0,w/7-.01,h,.361,covers[(j+i)%6],mat.wood);
    b.box(x,y+.058,.188,w/7-.018,.017,.024,gold,mat.brass);
  }
}
function hutch(b,c,i,kind){
  chest(b,c,kind==='files'?3:1);
  for(const s of [-1,1])b.box(s*.557,1.644,-.064,.079,1.738,.495,oak,mat.wood);
  b.box(0,1.638,-.273,1.109,1.591,.067,c,mat.wood);
  for(let k=0;k<3;k++){
    const y=.841+k*.531;
    shelf(b,oak,y+.483);
    if(kind==='files'||kind==='papers'&&k===2)folios(b,i+k,y,.962);
    else if(kind==='trellis'){
      for(const x of [-.237,.224]){
        b.cyl(x,y+.086,.029,.139,.092,.173,k%2?bronze:oak,mat.plain,10);
        b.cyl(x,y+.166,.029,.152,.152,.039,gold,mat.brass,10);
        for(let n=-2;n<=2;n++){
          const a=.654*n;
          b.oval(x+.089*Math.sin(a),y+.239+.057*Math.cos(a),.047+.063*Math.cos(n*2.081),
            .049,.119,.044,n%2?0x375735:0x71954a,mat.plain,[.254,0,-a]);
        }
        b.oval(x,y+.371,.093,.072,.06,.067,k%2?0xd28170:light);
      }
    }else if(kind==='bread'){
      for(const s of [-1,1])bread(b,s*.244,y,.024,i+s+k);
    }else if(kind==='linen'||kind==='papers'){
      for(let j=0;j<4;j++)b.box(.061*Math.sin(k+j),y+.044+.098*j,.048,.772,.094,.401,
        kind==='linen'?covers[(j+i+k)%6]:j%2?0xe2ae79:cream,mat.plain,[0,.079*Math.sin(i+j),0],.019);
    }else if(kind==='dresser'&&mat.art){
      for(const s of [-1,1])mat.art.cup(b,s*.243,y,.051);
    }else for(let j=-1;j<=1;j++)jar(b,j*.331,y,.013,.404-.067*Math.cos(i+j),i+k+j+3,true);
  }
}
function longClock(b,c,i){
  b.box(0,1.301,0,.97,2.461,.472,c,mat.wood,null,.049);
  b.box(0,1.045,.251,.714,1.453,.104,dark,mat.wood);
  for(const y of [.112,.453,1.709,2.561])shelf(b,oak,y,1.165);
  for(const s of [-1,1]){
    b.cyl(s*.427,1.076,.263,.056,.067,1.267,oak,mat.wood,9);
    b.oval(s*.449,2.68,0,.078,.099,.077,gold,mat.brass);
  }
  dial(b,0,2.14,.303,.419,c);
  b.cyl(0,1.212,.328,.021,.026,.903,gold,mat.brass,9);
  b.cyl(0,.791,.344,.205,.208,.062,gold,mat.brass,20,[PI/2,0,0]);
  b.cyl(0,.791,.385,.136,.136,.018,c,mat.wood,16,[PI/2,0,0]);
}
function armchair(b,c,child){
  for(const s of [-1,1]){
    for(const d of [-1,1])b.box(s*.413,.268,d*.315,.079,.529,.071,oak,mat.wood);
    b.box(s*.449,.649,0,.139,.402,.764,c,mat.plain,null,.051);
    b.box(s*.449,.836,0,.159,.067,.881,oak,mat.wood,null,.024);
    if(child)b.box(s*.409,.058,0,.089,.113,1.181,oak,mat.wood,null,.042);
  }
  b.box(0,.406,0,1.031,.222,.847,dark,mat.wood,null,.045);
  b.box(0,.582,0,.806,.186,.824,c,mat.plain,null,.075);
  b.box(0,.929,-.362,.962,1.096,.208,c,mat.plain,[-.148,0,0],.082);
  if(child)bear(b,0,.674,.124,0xb07d48);
  else if(mat.weave)cushion(b,.102,.898,-.128,.511,.452,.287,cream,[-.243,0,-.178],0);
  else b.box(.102,.878,-.128,.526,.436,.258,cream,mat.plain,[-.243,0,-.178],.085);
}
function shelfTop(b,kind,c,i){
  chest(b,c,2);
  if(kind==='copper'&&mat.art){
    mat.art.pot(b,0,.839,0,i%3);
  }else if(kind==='bell'){
    if(mat.art)return bell(b,0,.837,0,1.48);
    b.cyl(0,.894,0,.298,.332,.094,dark,mat.wood);
    b.oval(0,.964,0,.269,.214,.269,gold,mat.brass);
    b.cyl(0,1.213,0,.05,.03,.107,gold,mat.brass);
    b.cyl(0,1.278,0,.086,.086,.031,gold,mat.brass);
  }else if(kind==='lamp'||kind==='lantern'){
    if(mat.art)return tableLamp(b,c);
    b.cyl(0,.88,0,.139,.239,.075,gold,mat.brass,18);
    b.cyl(0,1.389,0,.038,.056,1.003,gold,mat.brass);
    b.cyl(0,1.872,0,.24,.449,.539,light,mat.lit,12);
    b.cyl(0,1.612,0,.455,.47,.039,c,mat.wood,12);
    b.oval(0,2.181,0,.062,.111,.062,gold,mat.brass);
  }else if(kind==='orrery'){
    if(mat.art)return orrery(b);
    b.cyl(0,1.13,0,.043,.077,.597,gold,mat.brass);
    for(let k=0;k<4;k++){
      const r=.225+.134*k;
      b.part(torus,mat.brass,gold,0,1.68,0,r,r,r,[1.122,.105,k*.36]);
      b.oval(r*Math.cos(k*1.984),1.68+r*.32*Math.sin(k*1.984),r*Math.sin(k*1.984),.071,.071,.071,covers[k]);
    }
    b.oval(0,1.68,0,.169,.169,.169,0xffc546,mat.lit);
  }else if(kind==='gramophone'||kind==='music'){
    if(mat.art)return gramophone(b,c);
    b.cyl(0,.901,0,.314,.314,.051,0x20212a,mat.brass,24);
    b.cyl(0,.951,0,.101,.116,.037,c,mat.plain,18);
    b.cyl(-.263,1.209,-.146,.053,.081,.691,gold,mat.brass);
    b.cyl(-.101,1.69,-.011,.437,.051,.67,gold,mat.brass,14,[.713,0,-.694],true);
    b.cyl(.058,1.811,.128,.365,.06,.593,0x9b5724,mat.brass,14,[.713,0,-.694]);
  }else if(kind==='hive'){
    if(mat.art)return skep(b);
    for(let k=0;k<8;k++){
      const r=.459-.0062*k*k;
      b.cyl(0,.907+.136*k,0,r-.03,r,.139,k%2?0xca7932:0xe6a046,mat.wood,16);
    }
    b.oval(0,1.119,.422,.132,.089,.044,dark);
  }else if(kind==='model'||kind==='buoy'){
    if(mat.art)return helm(b);
    b.part(torus,mat.brass,gold,0,1.483,0,.618,.618,.618);
    for(let j=0;j<8;j++){
      const a=j*TAU/8;
      b.beam(new V(0,1.483,0),new V(.706*Math.sin(a),1.483+.706*Math.cos(a),0),.036,oak,mat.wood);
    }
    b.box(0,1.172,-.063,.104,.626,.082,oak,mat.wood);
    b.oval(0,1.483,0,.153,.153,.143,gold,mat.brass);
  }else if(kind==='palette'){
    if(mat.art){
      brushes(b);
      for(const k of [-2,-1,1,2])jar(b,.229*k,.838,.147,.26,k+4,true);
      return;
    }
    for(let k=-2;k<=2;k++)jar(b,.212*k,.838,.019,.26,k+4,true);
    for(let k=-3;k<=3;k++)b.box(.062*k,1.292,.037,.025,.669,.031,oak,mat.wood,[0,0,-k*.193]);
  }else bouquet(b,0,.831,0,i);
}
function recess(b,kind,c,i){
  mat.art?.footshade(b,0,.001,0,1.98,1.43);
  if(kind==='case')longClock(b,c,i);
  else if(kind==='settle'||kind==='rocker')armchair(b,c,kind==='rocker');
  else if(['trellis','pots','linen','files','papers','herbs','bread','dresser'].includes(kind))hutch(b,c,i,kind);
  else if(kind==='hangers'||kind==='wardrobe'||kind==='mirror'){
    chest(b,c,2);
    if(mat.art)return kind==='mirror'?cheval(b,c):hang(b,i,covers);
    if(kind==='mirror'){
      for(let k=0;k<3;k++)b.oval(0,1.806,k*.061,.622-k*.056,.948-k*.056,.097,
        [oak,gold,0x739798][k],k===2?mat.brass:mat.wood,null,22);
    }else{
      for(const s of [-1,1])b.box(s*.541,1.73,-.085,.065,1.976,.106,oak,mat.wood);
      b.box(0,2.662,-.085,1.251,.108,.145,gold,mat.brass);
      for(let j=-2;j<=2;j++){
        const x=j*.201,h=1.244+.23*Math.cos(i+j);
        b.cyl(x,2.49,-.081,.022,.022,.294,oak,mat.wood);
        b.cyl(x,2.365-h/2,-.081,.098,.126,h,covers[(i+2+j)%6],mat.plain,8);
      }
    }
  }else if(kind==='sacks'||kind==='cask'){
    for(const x of [-.31,.31]){
      const h=x>0?1.36:1.109,wood=kind==='cask';
      if(mat.art){keg(b,x,h,wood,c);continue;}
      b.cyl(x,h*.5,0,.294,.302,h,wood?oak:0xe6b079,mat.wood,12);
      if(!wood)b.cyl(x,h+.071,0,.083,.283,.152,light,mat.plain,10);
      for(const y of [.149,h-.158])b.cyl(x,y,0,.312,.31,.084,wood?dark:c,mat.brass,12);
    }
  }else shelfTop(b,kind,c,i);
}
export function alcoves(b,h,k,y,c,i){
  const {stair:{sign},index,w,d,levels}=h;
  const two=h.shop||levels===1;
  for(const s of two?[-sign,sign]:[-sign]){
    if(h.wing===s&&!k)continue;
    const kind=s===sign?sidecars[index]:roomCorner(index,k);
    b.at(s*(w/2-1.137),y,-d+1.421,-s*(.382+i%4*.094));
    recess(b,kind,c,i);
  }
}
