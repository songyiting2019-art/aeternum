import {T,V,mat,PI,TAU} from '../atelier.js';
import {peg} from './carving.js';
const honey=0xe0a54e,walnut=0x562c1e,oak=0x9c562c,cream=0xffe3b2,iron=0x353339,red=0xa73324;
const rim=new T.TorusGeometry(1,.067,5,32);
const bar=(b,l,y,r,t,z,w,c=oak)=>b.beam(new V(l,y,z),new V(r,t,z),w,c,mat.wood,6,true);

export function handmill(b,stone,c){
  const y=.734;
  b.box(0,.078,0,1.604,.156,.775,walnut,mat.wood,null,.036);
  b.cyl(0,y,0,.602,.602,.586,stone?0xb99371:0x9d5831,stone?mat.inner:mat.brass,32,[PI/2,0,0]);
  for(const s of [-1,1]){
    const x=s*.704;
    b.box(x,.737,0,.117,1.344,.347,oak,mat.wood,null,.018);
    bar(b,.071*s,1.317,x,.876,.09,.046,walnut);
    b.cyl(0,y,.241*s,.613,.613,.082,iron,mat.brass,32,[PI/2,0,0]);
    for(const h of [.164,.37,1.176,1.327])b.box(x,h,0,.147,.064,.386,iron,mat.brass);
    for(const h of [.37,1.176])peg(b,x,h,.197,.035);
  }
  for(const [r,tint] of [[.535,honey],[.393,walnut],[.145,honey]])b.part(rim,mat.brass,tint,0,y,.323,r,r,.485);
  for(let j=0;j<12;j++){
    const a=TAU*j/12,x=Math.sin(a),t=Math.cos(a);
    b.box(x*.261,y+t*.261,.321,.057,.271,.065,oak,mat.wood,[0,0,-a]);
    peg(b,x*.466,y+t*.466,.306,.026);
  }
  peg(b,0,y,.338,.159,iron);peg(b,0,y,.417,.099);
  bar(b,0,y,-.252,y+.246,.45,.044,honey);
  b.cyl(-.252,y+.246,.51,.052,.067,.212,walnut,mat.wood,10,[PI/2,0,0]);
  peg(b,-.252,y+.246,.618,.036);
  b.box(0,1.336,0,1.659,.127,.476,walnut,mat.wood);
  b.cyl(0,1.566,0,.492,.191,.377,c,mat.brass,12);
  b.cyl(0,1.757,0,.509,.513,.061,honey,mat.brass,12);
  b.cyl(0,1.793,0,.464,.469,.021,walnut,mat.wood,12);
  for(let j=0;j<22;j++){
    const a=j*2.427,r=.41*Math.sqrt(j/22);
    b.oval(r*Math.sin(a),1.813+.097-r*.21,r*Math.cos(a),.089,.062,.081,
      stone?j%2?0xe2b768:0xc78738:j%2?walnut:0x301812,mat.plain,null,7);
  }
}
export function weaver(b,job,c){
  const net=job==='net',sail=job==='sail';
  // The warp disappears behind the finished panel. Cut the visible
  // strands from two-sided ribbon, not a cylinder per strand.
  const thread=(x,y,u,v,tint,z=.027)=>{
    const a=u-x,d=v-y,w=.008/Math.hypot(a,d),dx=d*w,dy=-a*w;
    b.face([[x-dx,y-dy,z],[x+dx,y+dy,z],[u+dx,v+dy,z],[u-dx,v-dy,z]],tint,mat.sails);
  };
  for(let j=-10;j<=10;j++){
    const x=j*.066;
    thread(x,net?.221:1.059,x,1.421,cream);
    if(net)thread(-.682,.834+j*.056,.682,.834+j*.056,honey,.039);
  }
  for(const s of [-1,1]){
    const x=s*.754;
    for(const y of [.213,1.421]){
      peg(b,x,y,.177,.044);
      b.box(x,y,.166,.108,.109,.011,walnut,mat.wood,[0,0,PI/4]);
    }
    if(net&&s===1)for(let j=-2;j<=2;j++){
      const dx=.333*j;
      b.oval(dx,1.287,.056,.049,.076,.047,(j+s)%2?cream:red,mat.plain);
    }
    b.box(x,.947,.148,.053,.692,.063,walnut,mat.wood);
    b.cyl(x,1.578,0,.043,.061,.176,honey,mat.brass,9);
  }
  if(!net){
    const u=sail?2:0;
    b.box(0,.677,.056,1.322,.861,.035,c,mat.plain);
    b.face([[-.661,.247,.076],[.661,.247,.076],[.661,1.108,.076],[-.661,1.108,.076]],
      sail?cream:c,mat.weave,[[u,0],[u+1,0],[u+1,1],[u,1]]);
  }
  b.box(0,1.149,.126,1.567,.058,.079,oak,mat.wood);
  b.cyl(0,.245,.197,.111,.111,1.862,c,mat.wood,12,[0,0,PI/2]);
  for(const s of [-1,1]){
    for(const x of [.65,.811,.897])b.cyl(x*s,.245,.197,.122,.122,.044,honey,mat.brass,12,[0,0,PI/2]);
    for(let k=0;k<4;k++)b.cyl((.314+k*.079)*s,.245,.197,.115,.115,.024,cream,mat.plain,12,[0,0,PI/2],true);
  }
}

export function printing(b){
  for(const s of [-1,1]){
    const x=s*.743;
    for(const h of [.218,.34,1.418])peg(b,x,h,.184,.047);
    b.box(x,.808,.139,.097,.885,.034,walnut,mat.wood);
    b.box(x,.808,.161,.032,.737,.019,honey,mat.brass);
    b.box(0,.694+s*.08,0,1.211,.033,.725,honey,mat.brass);
  }
  for(let k=0;k<8;k++)b.cyl(0,.866+k*.063,0,.079,.107,.049,honey,mat.brass,10,[0,0,.117]);
  for(const h of [.818,1.31,1.548])b.cyl(0,h,0,.152,.164,.083,walnut,mat.wood,12);
  for(let k=0;k<4;k++)b.box(.028*k,.471+k*.025,.249,.864,.023,.584,k%2?cream:0xe4b273,mat.plain,[0,.112-.059*k,0]);
  b.box(0,.704,.372,.391,.114,.021,walnut,mat.wood);
  for(let k=-2;k<=2;k++)b.box(k*.068,.704,.39,.041,.043,.015,honey,mat.brass,[0,0,PI/4]);
}

// A scale timber frame on the joiner's table, left open to show the
// rafters. The matching boards and folding rule are still on the bench.
export function joinery(b){
  b.box(0,.051,0,1.961,.102,.847,walnut,mat.wood,null,.018);
  for(let k=0;k<5;k++){
    b.box(-.252,.164+k*.102,0,1.124,.099,.639,k%2?0xa66634:0xb3743a,mat.wood,null,.011);
    b.box(.619-.006*k,.159+k*.104,0,.526+.047*Math.sin(k),.098,.612,k%2?oak:0xbf8044,mat.wood,null,.012);
  }
  for(const z of [-.284,.028,.284]){
    for(const s of [-1,1]){
      const x=-.252+.504*s;
      b.box(x,.815,z,.064,.514,.066,walnut,mat.wood);
      bar(b,-.252,1.282,x+s*.112,.642,z,.055,walnut);
      bar(b,-.252,.699,x,1.068,z,.034,oak);
    }
    b.box(-.252,.737,z,1.074,.066,.066,oak,mat.wood);
    b.box(-.252,.984,z,.059,.546,.061,oak,mat.wood);
  }
  b.box(-.252,1.273,0,.074,.067,.757,walnut,mat.wood);
  for(let j=0;j<7;j++)b.box(-.301-.088*j,1.254-.092*j,0,.149,.042,.75,
    j%2?oak:0x8b4926,mat.wood,[0,0,.811]);
  b.box(-.241,.413,.337,.237,.547,.043,walnut,mat.wood);
  for(const x of [-.589,.083]){
    b.box(x,.452,.334,.239,.232,.037,0x33201e,mat.wood);
    for(const s of [-1,1])b.box(x+.118*s,.45,.355,.026,.282,.024,cream,mat.wood);
    for(const h of [.333,.454,.568])b.box(x,h,.356,.269,.021,.019,cream,mat.wood);
  }
  peg(b,-.166,.389,.369,.024);
  for(const s of [-1,1])b.box(.632+s*.102,.87,0,.046,.538,.123,honey,mat.brass,[0,0,s*.394]);
  peg(b,.632,1.102,.079,.038,walnut);
}
