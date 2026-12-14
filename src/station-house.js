import {V,PI,mat,TAU} from './atelier.js';
import {stations,stationStair} from './districts.js';
import {limestone,block,stone,rect,ashlar,dressed,tread,flag} from './cutstone.js';
import {balustrade} from './ironwork.js';
import {dial} from './architecture.js';
import {pitched} from './roof.js';
import {enamel} from './lettering.js';
import {bell} from './look/domestic.js';

const cedar=0x935635,oak=0x56301d,brass=0xd5a453,cream=0xffdb9f,ink=0x273943;
const paints=[0x1e5550,0x8d3730],signs=['#174747','#752d26'];
export function trunk(b,x,y,z,w,h,d,c){
  b.box(x,y+h*.5,z,w,h,d,c,mat.wood,null,.046);
  for(const s of [-1,1]){
    b.box(x+s*w*.297,y+h*.5,z,.073,h+.031,d+.027,oak,mat.wood);
    b.box(x+s*w*.297,y+h*.57,z+d*.5,.063,.122,.054,brass,mat.brass);
    for(const k of [-1,1])b.box(x+s*(w/2-.048),y+h*.5,z+k*(d/2-.022),.099,h+.019,.066,brass,mat.brass);
  }
  b.box(x,y+h+.065,z,.35*w,.044,.051,oak,mat.wood);
  for(const s of [-1,1])b.box(x+s*w*.14,y+h+.034,z,.045,.081,.078,brass,mat.brass);
}
function window(b,x,z,c){
  b.box(x,1.891,z,1.857,1.927,.134,ink,mat.wood);
  b.box(x,1.961,z,1.651,1.641,.143,0xffce82,mat.pane??mat.lit);
  for(const u of [-.831,0,.831])b.box(x+u,1.938,z,.095,1.772,.228,c,mat.wood);
  for(const y of [1.089,1.966,2.484,2.808])b.box(x,y,z,1.841,.093,.217,oak,mat.wood);
  block(b,x,.932,z,2.114,.147,.481,limestone);
  b.box(x,2.956,z,2.169,.183,.368,c,mat.wood);
  b.box(x,3.061,z,2.349,.073,.432,brass,mat.brass);
}
function supplier(b,c,label){
  b.box(0,.547,0,3.123,1.117,.73,c,mat.wood,null,.023);
  b.box(0,1.111,0,3.33,.147,.983,cedar,mat.wood,null,.028);
  for(let k=-2;k<=2;k++){
    b.box(.587*k,.546,.368,.552,.832,.054,oak,mat.wood);
    b.box(.587*k,.547,.421,.495,.769,.062,c,mat.wood);
    b.box(.587*k,.548,.469,.146,.146,.033,brass,mat.brass,[0,0,PI/4]);
  }
  for(let k=-7;k<=7;k++){
    if(Math.abs(k)>1)b.cyl(.201*k,1.924,-.063,.015,.019,1.41,brass,mat.brass,8);
    else b.cyl(.201*k,2.237,-.063,.015,.019,.799,brass,mat.brass,8);
  }
  for(const s of [-1,1]){
    b.box(s*1.493,1.95,-.064,.114,1.758,.137,oak,mat.wood);
    b.box(s*.299,1.438,-.066,.035,.638,.076,brass,mat.brass);
  }
  b.box(0,1.77,-.069,.627,.061,.076,brass,mat.brass);
  b.box(0,2.694,-.056,3.134,.231,.299,oak,mat.wood);
  b.box(0,2.877,.064,2.057,.575,.175,c,mat.wood);
  enamel(b,0,2.879,.162,1.991,.517,'售 票 处',label);
  for(let k=0;k<4;k++)b.box(-.828+k*.079,1.201+k*.019,.213,.444,.021,.256,cream,mat.plain,[0,k*.115,0]);
  if(mat.art)b.nearby(()=>{
    bell(b,.687,1.187,.212,.86);
    b.box(0,1.191,.203,.756,.014,.372,c,mat.plain);
    for(const s of [-1,1]){
      b.box(0,1.199,.203+s*.156,.691,.008,.012,brass,mat.brass);
      for(let k=2;k<=7;k++){
        const x=s*.201*k;
        for(const y of [1.326,1.781,2.498])b.cyl(x,y,-.063,.029,.029,.049,brass,mat.brass,7);
        b.box(x,2.399,-.062,.099,.099,.051,c,mat.wood,[0,0,.785]);
      }
    }
    for(let j=-1;j<=1;j++){
      const x=-.673+j*.102;
      b.box(x,1.273,.218,.187,.013,.102,cream);
      b.box(x,1.282,.218,.014,.008,.093,c);
    }
    b.cyl(-.516,1.284,.221,.051,.051,.013,c,mat.plain,14);
    b.box(0,1.104,.492,3.282,.018,.016,brass,mat.brass);
    b.box(0,.991,.421,3.001,.061,.052,oak,mat.wood);
  },1);
  else{
    b.cyl(.679,1.296,.176,.061,.172,.219,brass,mat.brass,16);
    b.oval(.679,1.421,.176,.051,.042,.052,oak);
  }
  for(let j=0;j<4;j++){
    b.box(0,1.216+j*.344,-.973,3.251,.057,.576,cedar,mat.wood);
    for(let k=-3;k<=3;k++)b.box(.413*k,1.371+j*.344,-.993,.068,.332,.382,oak,mat.wood);
    for(let k=-2;k<=2;k++)b.box(.414*(k+.5),1.307+j*.344,-.961,.226,.147,.268,j%2===0?cream:0xc1905d);
  }
}
function settee(b,c){
  for(let k=-1;k<=1;k++){
    b.box(0,.55,.17*k,3.481,.104,.149,cedar,mat.wood,null,.023);
    b.box(0,.894+.217*k,-.397-.037*k,3.481,.175,.114,c,mat.wood,[-.153,0,0],.017);
    for(const z of [-.252,.21])b.box(1.554*k,.28,z,.123,.546,.104,ink,mat.brass);
    b.box(1.554*k,.726,-.38,.131,.967,.104,ink,mat.brass,[-.139,0,0]);
  }
  for(const s of [-1,1])b.box(s*1.563,.733,0,.072,.07,.662,brass,mat.brass);
}
function stationHouse(b,s,index){
  const west=!!index,c=paints[index],colour=signs[index],wall=west?0xe4bc8f:0xe3dac2;
  const where=(x,z,a=0)=>{
    const p=s.at(x,z);
    b.at(p.x,s.deck,p.z,s.yaw+a);
  };
  where(0,0);
  // Extend the curved edge under the hall threshold, including the small
  // gap on the outside of the bend near the platform gate.
  stone(b,rect(-4.78,4.78,3.781,10.511),-6.562,-.117,ashlar);
  stone(b,rect(-4.792,4.792,3.78,10.513),-.153,-.003,0xbf9d7c,dressed(),.017);
  const {start,run,rise,count,half,post,endPost}=stationStair;
  for(let i=1;i<=count;i++)tread(b,0,-i*rise,start+run*i,half*2,run,-3.72,i);
  // Put each cast shoe in the middle of a slab, clear of the riser.
  // The gallery in lanes() continues directly from the end posts.
  for(const sign of [-1,1]){
    const x=sign*post;
    const guard=balustrade(b,{height:.955,wood:true});
    const at=i=>new V(x,-i*rise,start+i*run);
    guard([at(0),at(Math.floor(count/2)),at(count),new V(x,-count*rise,endPost)]);
    const r=sign*4.429;
    b.box(r,2.11,7.579,.317,4.221,5.688,wall,mat.lining??mat.inner);
    for(const z of [4.972,7.636,10.187]){
      b.box(r,2.109,z,.433,4.218,.29,c,mat.wood);
      block(b,r,.391,z,.514,.78,.617,flag);
    }
    for(const z of [4.972,10.187]){
      const x=sign*2.898;
      b.box(x,2.094,z,3.114,4.212,.283,wall,mat.lining??mat.inner);
      b.box(x,.408,z,3.184,.812,.472,0x968571,mat.stone);
      b.box(x,.795,z,3.272,.161,.564,limestone,mat.stone);
      b.box(sign*1.359,1.738,z,.283,3.476,.481,c,mat.wood);
      block(b,sign*1.361,.259,z,.421,.512,.588,flag);
      b.box(0,3.728,z,2.788,.983,.298,c,mat.wood);
      window(b,x,z+(z>6?.161:-.161),c);
      window(b,x,z+(z>6?-.161:.161),c);
    }
    b.box(r,3.901,7.574,.465,.213,6.312,c,mat.wood);
    b.box(r,4.137,7.574,.482,.132,6.241,brass,mat.brass);
  }
  for(const z of [4.964,10.19]){
    b.box(0,4.022,z,9.419,.36,.517,c,mat.wood);
    b.box(0,3.167,z,3.285,.18,.718,oak,mat.wood);
    for(const side of [-1,1]){
      b.beam(new V(0,7.013,z+.175),new V(side*4.424,4.11,z+.175),.149,c,mat.wood,8);
      for(let k=1;k<=4;k++){
        const h=2.73-k*.571;
        b.box(side*k*.836,4.212+h*.5,z+.152,.124,h,.161,oak,mat.wood);
      }
      b.face([[side*4.435,4.146,z],[0,7.012,z],[-side*4.435,4.146,z]],wall,mat.lining??mat.inner);
    }
  }
  b.box(0,4.125,7.595,9.056,.135,5.447,oak,mat.wood);
  pitched(b,0,4.197,7.611,9.223,2.961,5.942,west?0xa34331:0x245673,c,limestone,true);
  b.box(0,3.631,10.419,3.887,.925,.229,c,mat.wood);
  enamel(b,0,3.638,10.547,3.747,.807,s.name,colour);
  enamel(b,0,3.691,4.732,2.557,.58,s.name,colour,true);
  enamel(b,0,3.571,5.226,2.449,.566,'一 站 台',colour);
  enamel(b,0,3.583,9.936,2.561,.575,'出 站',colour,true);
  dial(b,0,5.447,10.474,.986,c);
  dial(b,west?-2.868:2.868,2.185,5.372,.519,c);
  for(const side of [-1,1]){
    const u=1.868*side;
    b.cyl(u,3.711,7.666,.025,.025,.84,brass,mat.brass);
    const tint=mat.art?.lightAt(b,u,3.044,7.666,5.73,null,'standard')??0xffda80;
    b.cyl(u,3.044,7.666,.165,.251,.499,tint,mat.socket??mat.lit,8);
    b.cyl(u,3.346,7.666,.061,.342,.22,c,mat.brass,8);
    b.cyl(u,2.789,7.666,.255,.19,.068,brass,mat.brass,8);

  }
  const k=west?-1:1;
  where(k*3.131,7.625,-k*PI/2);supplier(b,c,colour);
  where(-k*3.697,7.601,k*PI/2);settee(b,c);
  b.box(0,2.556,-.527,2.908,1.731,.139,ink,mat.wood);
  enamel(b,0,3.096,-.444,2.401,.464,'环 湖 列 车',colour);
  enamel(b,0,2.526,-.443,2.388,.473,west?'开往 · 云杉':'开往 · 果园','#232e31');

  where(-k*2.55,5.93,0);
  trunk(b,0,0,0,1.014,.494,.621,c);
  trunk(b,-.097,.512,.018,.861,.381,.551,0xa9612f);
  where(0,0);
  enamel(b,0,3.781,-3.484,3.473,.911,s.name,colour);
  b.box(0,2.883,-3.523,3.21,.714,.149,ink,mat.wood);
  where(0,-3.312);
  settee(b,c);
  for(const side of [-1,1])trunk(b,side*2.516,0,0,.875,.473,.519,side>0?cedar:c);
  where(0,0);
  if(west){
    b.box(-2.861,6.1595,8.223,1.059,4.043,1.118,0xa26246,mat.stone);
    for(const h of [7.636,8.238])block(b,-2.861,h,8.223,1.338,.228,1.368,limestone);
    for(const s of [-1,1])b.cyl(-2.861+s*.283,8.61,8.223,.214,.243,.747,0x71392f,mat.stone,12);
  }else{
    b.cyl(0,7.792,7.823,1.03,1.188,1.943,c,mat.wood,8);
    b.cyl(0,8.092,7.823,1.086,1.163,.844,0xfcc571,mat.pane??mat.lit,8);
    for(let j=0;j<8;j++){
      const a=j*TAU/8;
      b.cyl(1.121*Math.sin(a),8.091,7.823+1.121*Math.cos(a),.089,.109,1.262,oak,mat.wood,8);
    }
    b.cyl(0,9.113,7.823,.061,1.556,1.479,0x2d6061,mat.roof,8);
    b.cyl(0,9.871,7.823,.029,.064,1.451,brass,mat.brass,8);
    b.box(.395,10.327,7.823,.784,.346,.029,0xa32a25,mat.outdoor);
  }
  b.at();
}
export function stationHouses(b){
  stations.forEach((s,i)=>stationHouse(b,s,i));
}
