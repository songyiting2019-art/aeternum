import {T,V,mat,PI,random} from './atelier.js';
import {jar,bouquet,exhibit,bear,bread} from './trades.js';
import {cushion,coverlet} from './look/cloth.js';
import {mantel} from './look/wares.js';
import {print} from './look/prints.js';
import {boundVolume} from './look/bindings.js';
import {laundry} from './look/domestic.js';
import {archRing} from './vault.js';

const oak=0x814827,dark=0x43251f,brass=0xd6a055,cream=0xfbe0b2,coal=0x28252a;
const covers=[0x883331,0x30514a,0x67402a,0xa56c2c,0x283b53,0x82423b];
const shelfJobs=['books','archive','read','draft','post','host','lodge','ink','herbal','scent','glass','clay'];
const hearthJobs=['bread','fire','jam','supper','roast','clay','glass'];
const crockery=['clay','herbal','scent','ink','glass','tea','jam','honey','cider'];
export function counter(b,w,d,h,c,closed){
  const top=mat.burl??mat.wood;
  b.box(0,h-.065,0,w,.13,d,oak,top,null,.032);
  b.box(0,h-.151,0,w-.038,.059,d-.042,brass,mat.brass);
  b.box(0,h-.227,0,w-.141,.138,d-.131,c,mat.wood);
  for(const s of [-1,1])for(const r of [-1,1]){
    const x=s*(w/2-.128),z=r*(d/2-.129);
    b.cyl(x,(h-.244)*.5,z,.077,.048,h-.244,dark,mat.wood,8);
    for(const y of [.091,h-.339])b.cyl(x,y,z,.081,.081,.076,oak,mat.wood,8);
  }
  if(closed){
    b.box(0,h*.491,0,w-.256,h-.139,d-.221,dark,mat.wood);
    for(const s of [-1,1]){
      b.box(s*(w-.344)/4,h*.45,d/2-.089,(w-.404)/2,h-.451,.092,c,mat.wood,null,.03);
      b.box(s*(w-.344)/4,h*.45,d/2-.04,(w-.675)/2,h-.579,.035,oak,mat.wood);
      b.oval(s*.147,h*.534,d/2+.033,.04,.04,.06,brass,mat.brass);
    }
  }
}
function shelves(b,job,c,i){
  const r=random(917*i+783),keys=['host','lodge','post'].includes(job),pots=crockery.includes(job);
  const w=keys?2.16:1.934;
  b.box(0,1.231,-.202,w,2.461,.112,dark,mat.wood);
  for(const s of [-1,1])b.box(s*(w*.5-.038),1.241,.01,.093,2.482,.553,c,mat.wood);
  for(let k=0;k<=4;k++){
    const y=.092+.552*k;
    b.box(0,y,0,w,.077,.563,oak,mat.wood);
    b.box(0,y+.029,.282,w,.018,.017,brass,mat.brass);
    if(k===4)break;
    if(keys)for(let j=0;j<5;j++){
      const x=.39*(j-2);
      b.box(x+.194,y+.284,0,.043,.518,.511,c,mat.wood);
      if(job==='post'){
        const n=Math.floor(r()*6);
        for(let p=0;p<n;p++){
          b.box(x,y+.071+p*.064,.093,.279,.059,.386,p%3?cream:0xc7955b,mat.plain,[0,r()*.22-.11,0]);
        }
      }else if(r()>.252){
        b.box(x,y+.438,.049,.094,.048,.353,brass,mat.brass);
        b.oval(x,y+.349,.198,.056,.066,.024,brass,mat.brass);
        b.box(x,y+.229,.198,.035,.201,.041,brass,mat.brass);
        b.box(x+.039,y+.154,.198,.086,.037,.044,brass,mat.brass);
      }
    }else if(pots){
      for(let j=-2;j<=2;j++)if(r()>.163)jar(b,.341*j,y+.041,.054,.26+r()*.195,k*7+j+4,true);
    }else{
      let x=-.842;
      while(x<.742){
        const dx=.094+r()*.105,ht=.252+r()*.209,z=.078+r()*.034;
        const tint=covers[Math.floor(r()*6)];
        if(mat.art)boundVolume(b,x+.004,y+.04,z+.137,dx-.008,ht,.283,tint);
        else{
          b.box(x+dx/2,y+.04+ht*.5,z,dx-.008,ht,.292,tint,mat.wood);
          for(const gap of [.059,ht-.042])b.box(x+dx/2,y+.04+gap,z+.146,dx-.024,.012,.011,brass,mat.brass);
        }
        x+=dx+.013;
      }
    }
  }
  b.box(0,2.482,0,w+.159,.111,.649,c,mat.wood,null,.024);
}
function hearth(b,c,ceiling){
  b.box(0,1.003,-.213,1.807,2,.414,c,mat.inner);
  b.box(0,.557,.052,1.102,1.014,.213,coal);
  b.box(0,.092,.149,2.012,.187,1.096,0x9c745c,mat.inner);
  for(const s of [-1,1]){
    b.box(s*.703,.631,.212,.359,1.22,.624,0xc8986d,mat.inner,null,.043);
    if(!mat.art)b.cyl(s*.707,1.784,.203,.267,.279,.355,c,mat.wood,8);
  }
  if(mat.art)archRing(b,{x:0,half:.526,spring:.856,rise:.316,depth:.294,count:11},.136,.58);
  else for(let i=-3;i<=3;i++)b.box(.221*i,1.068+.3*Math.cos(i*.49),.27,.237,.42,.624,cream,mat.inner,[0,0,-i*.232],.033);
  if(mat.art){
    b.hearths??=[];
    for(const [x,z,size] of [[-.329,.352,.828],[-.17,.269,1.281],[.027,.357,1.589],[.192,.273,1.093],[.341,.366,.888]]){
      const p=new V(x,.277+.114*size,z).applyMatrix4(b.basis);
      b.hearths.push({p,index:-(b.hearths.length+1),bowl:size});
    }
    for(const s of [-1,1]){
      b.cyl(0,.258,.33+s*.093,.067,.082,.837,0x42271a,mat.wood,9,[.12,s*.067,PI/2]);
      b.cyl(0,.346,.368,.064,.059,.733,0x55271c,mat.wood,9,[0,s*.114,PI/2-s*.216]);
      b.box(.714*s,.338,.225,.408,.106,.68,brass,mat.brass);
      b.box(.714*s,.979,.225,.438,.156,.691,0xa66e4c,mat.inner);
    }
    for(let j=-6;j<=6;j++){
      b.oval(j*.068,.317+.011*Math.sin(j),.45,.053,.028,.041,
        j%3?0xb2280d:0xf86918,mat.lit,[0,0,j*.623],6);
    }
  }
  for(let i=-2;i<=2;i++){
    if(!mat.art)b.oval(i*.155,.359,.272,.119,i%2?.19:.161,.098,i%2?0xff7324:0xfcbe61,mat.lit,[0,0,i*.173]);
    b.cyl(i*.188,.354,.546,.023,.032,.462,coal,mat.brass,8);
  }
  b.box(0,.489,.546,1.064,.031,.055,coal,mat.brass);
  b.box(0,1.559,.128,2.063,.142,.927,oak,mat.wood,null,.024);
  b.box(0,1.495,.598,1.997,.044,.031,brass,mat.brass);
  if(mat.art)mantel(b,c,ceiling);
  else b.cyl(0,2.241,-.089,.246,.309,1.138,coal,mat.brass,12);
}
function drawing(b,job,c,i){
  if(job==='art'){
    for(const s of [-1,1])b.box(.34*s,.851,0,.067,1.748,.065,oak,mat.wood,[0,0,s*.203]);
    b.box(0,.618,.089,1.562,.069,.313,oak,mat.wood);
    b.box(0,1.14,.048,1.39,.99,.112,cream);
    if(mat.print){
      for(let k=0;k<6;k++)b.oval((k-2.5)*.174,.661,.179,.062,.016,.044,covers[k],mat.porcelain);
      return print(b,0,1.14,.109,1.274,.879,i);
    }
    b.box(0,1.141,.11,1.274,.872,.023,0x76a5aa);
    b.oval(.281,1.34,.128,.132,.132,.032,0xf1c679,mat.plain,null,16);
    for(let j=-1;j<=1;j++)b.oval(j*.363,.99,.14+j*.004,.266,.197+j*.057,.025,j===0?0x474e63:0x305958);
    b.box(0,.829,.165,1.271,.23,.029,c);
    for(const x of [.19,.326,.49])b.box(x,.966,.188,.071,.23,.034,cream);
  }else{
    b.box(-.241,.031,.056,1.199,.042,.622,cream);
    for(let k=0;k<2;k++){
      b.cyl(k?.379:-.849,.094,.052,.092,.092,.707,cream,mat.plain,12,[PI/2,0,0]);
      b.cyl(k?.379:-.849,.094,.052,.047,.047,.809,oak,mat.wood,12,[PI/2,0,0]);
    }
    for(let k=0;k<6;k++)b.box(-.317+.037*Math.cos(i+k),.058,k*.064-.081,.574+.167*Math.sin(k),.007,.012,dark);
    jar(b,.788,0,0,.292,i);
    for(let k=-1;k<=1;k++)b.box(.79+.063*k,.406,0,.023,.542,.029,oak,mat.wood,[0,0,-k*.311]);
  }
}
function basin(b,job,c){
  if(mat.art&&job==='wash')return laundry(b,c);
  const tall=job==='cider',h=tall?1.24:.739;
  for(const x of [-.497,.497]){
    b.cyl(x,h*.49,0,tall?.39:.501,.389,h*.98,oak,mat.wood,16);
    b.cyl(x,h*.994,0,tall?.387:.456,tall?.387:.456,.029,tall?dark:0x609d9b,mat.plain,16);
    for(const y of [.119,h*.89])b.cyl(x,y,0,tall?.407:.41+y*.142,tall?.407:.41+y*.142,.073,coal,mat.brass,16);
    if(tall){
      b.cyl(x,.216,.416,.039,.038,.212,brass,mat.brass,8,[PI/2,0,0]);
      b.box(x,.287,.451,.092,.129,.032,brass,mat.brass);
    }else for(let k=0;k<4;k++)b.oval(x+.216*Math.sin(k),h,.241*Math.cos(k),.172,.162,.192,k%2?cream:c);
  }
}
function seat(b,c,i,bed){
  const w=bed?2.501:1.762,d=bed?1.262:1.01;
  for(const s of [-1,1])for(const a of [-1,1])b.box((w/2-.097)*s,.138,(d/2-.102)*a,.121,.284,.121,dark,mat.wood);
  b.box(0,.32,0,w,.251,d,oak,mat.wood,null,.025);
  b.box(0,.539,0,w-.088,.232,d-.028,bed?cream:c,mat.plain,null,.079);
  b.box(0,.716,-d*.5,w,.926,.152,bed?oak:c,mat.wood,null,.049);
  for(const s of [-1,1]){
    b.box(s*(w/2-.051),bed?.649:.519,0,.154,bed?.879:.622,d+.079,bed?dark:c,mat.wood,null,.057);
    for(const v of [-1,1])b.oval(s*(w/2-.051),bed?1.112:.836,v*d*.469,.087,.093,.087,brass,mat.brass);
    if(!bed&&mat.weave)cushion(b,s*.426,.917,-.221,.667,.573,.37,s===1?cream:covers[i%6],
      [-.277,.112*s,.077*s],s>0?-1:i%2);
    else if(!bed)b.box(s*.426,.89,-.229,.654,.524,.304,s===1?cream:covers[i%6],mat.plain,[-.21,0,.037*s],.089);
  }
  if(bed){
    const s=i%2===1?-1:1;
    if(mat.weave)return coverlet(b,s,d,c,i);
    b.box(-s*.267,.681,0,1.67,.119,d+.047,c,mat.plain,null,.052);
    b.box(s*.831,.721,0,.482,.196,.788,cream,mat.plain,[0,.124,0],.084);
    for(const t of [-1,1])b.box(-s*(.831+t*.086),.748,0,.064,.017,d-.053,brass);
  }
}
function tea(b,c,i){
  for(const x of [-.633,.556]){
    if(mat.art)mat.art.cup(b,x,0,.091);
    else b.cyl(x,.162,.091,.157,.119,.324,cream,mat.plain,16);
  }
  jar(b,.011,0,-.154,.465,i);
  b.oval(.061,.181,.261,.274,.072,.151,oak,mat.plain);
}
export function fixture(b,job,c,i,kind,ceiling){
  if(kind==='shelf')return shelves(b,job,c,i);
  if(kind==='hearth')return hearth(b,c,ceiling);
  if(kind==='seat'||kind==='bed')return seat(b,c,i,kind==='bed');
  if(kind==='pot')return bouquet(b,0,0,0,i);
  if(kind==='vat')return basin(b,job,c);
  const writing=kind==='desk',teaSet=kind==='table',piece=kind==='work';
  const low=piece&&['music','light','signal','stars','grain','roast','sail','net','loom','tailor','ship','press','map','art'].includes(job);
  const h=low?.678:teaSet?.824:1.031;
  counter(b,2.212,.946,h,c,!low&&!teaSet&&!writing);
  const base=b.basis.clone();
  b.basis.multiply(new T.Matrix4().makeTranslation(0,h,0));
  if(writing)drawing(b,'draft',c,i);
  else if(teaSet)tea(b,c,i);
  else if(!exhibit(b,job,c,i)){
    if(job==='art'||job==='draft'||job==='archive'||job==='post'||job==='books')drawing(b,job,c,i);
    else if(['read','sleep','twin','fire','lodge','host'].includes(job))bouquet(b,0,0,0,i);
    else tea(b,c,i);
  }
  b.basis.copy(base);
}
export function plan(job,i){
  const back=['cider','wash'].includes(job)?'vat':job==='fire'?'hearth':
    ['lodge','host','post','books','read','archive'].includes(job)?'shelf':
    ['sleep','twin'].includes(job)?'seat':'work';
  const side=job==='sleep'||job==='twin'?'bed':job==='fire'?'seat':hearthJobs.includes(job)?'hearth':
    shelfJobs.includes(job)?back==='shelf'?'desk':'shelf':job==='sunroom'||job==='tea'?'table':
    ['stars','map','art','wood','press','signal','music'].includes(job)?'desk':job==='wash'||job==='cider'?'work':i%2?'seat':'shelf';
  const opposite=job==='twin'?'bed':job==='supper'||job==='tea'?'seat':job==='sleep'?'desk':
    ['host','lodge','post'].includes(job)?'work':job==='bread'?'table':job==='jam'?'shelf':
    ['read','sunroom','stars','music'].includes(job)?'seat':['floral','honey','scent','herbal','toys'].includes(job)?'pot':
    ['table','desk','seat','pot','shelf'][(i+2)%5];
  return [back,side,opposite];
}

// A child's bed fits below the back window. The carved ends enclose the
// quilt on three sides and the toy on the pillow faces the door.
export function nursery(b,c,i){
  seat(b,c,i,true);
  for(const s of [-1,1]){
    for(let k=0;k<6;k++)b.cyl(1.05*s,.969,-.52+.2*k,.017,.031,.478,oak,mat.wood);
    b.box(1.049*s,1.236,0,.087,.099,1.233,dark,mat.wood,null,.018);
    b.cyl(s*1.091,1.67,-.534,.038,.053,1.492,oak,mat.wood);
    b.oval(s*1.091,2.44,-.534,.081,.094,.081,brass,mat.brass);
  }
  for(let k=-4;k<=4;k++){
    const u=k*.271,y=2.345-.416*(1-u*u);
    b.box(u,y,-.534,.293,.019,.022,brass,mat.brass,[0,0,u*.76]);
    if(k%2===0)b.face([[u-.112,y,-.532],[u,y-.315,-.532],[u+.112,y,-.532]],k%4?cream:c,mat.plain);
  }
  bear(b,(i%2?1:-1)*.671,.814,.026,0xae6a32);
}
export function dining(b,c,i){
  b.cyl(0,.488,0,.091,.124,.908,dark,mat.wood,16);
  b.cyl(0,.094,0,.267,.564,.187,oak,mat.wood,16);
  b.cyl(0,.866,0,.753,.7,.139,brass,mat.brass,24);
  b.cyl(0,.938,0,.804,.792,.09,oak,mat.wood,24);
  b.cyl(0,.993,0,.619,.626,.024,cream,mat.plain,20);
  for(const s of [-1,1]){
    const x=s*1.126;
    b.box(x,.418,0,.591,.168,.624,c,mat.wood,null,.044);
    for(const r of [-1,1]){
      b.box(x,.193,r*.237,.082,.427,.082,oak,mat.wood);
      b.box(x+s*.208,.709,r*.242,.069,1.03,.079,dark,mat.wood);
    }
    for(const y of [.949,1.112])b.box(x+s*.21,y,0,.069,.126,.542,oak,mat.wood);
    if(mat.art)mat.art.cup(b,.488*s,1.012,.129);
  }
  jar(b,0,1.016,-.192,.527,i);
  bread(b,0,mat.art?1.084:1.119,.319,i);
  b.cyl(0,1.045,.316,.258,.244,.074,cream,mat.porcelain??mat.plain,24);
}
