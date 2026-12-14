import {T,V,PI,TAU,mat} from '../atelier.js';
import {cloth as f,Costume} from './patterns.js';
import {jacket,fastenings,satchel} from './saddlery.js';
import {turned} from './carving.js';

const ink=0x281f2b,boot=0x4a2c28,sole=0x261f29,hide=0x8c492a,gold=0xffc161,paper=0xffedd6,berry=0xc84932;
const band=(b,x,y,z,r,h,c,m=f.metal)=>b.cyl(x,y,z,r,r,h,c,m,24);
const button=(b,x,y,z,r,c)=>b.cyl(x,y,z,r,r,.008,c,f.metal,16,[PI/2,0,0]);
const o=(b,x,y,z,a,d,r,c,rot=null,n=12,m=f.hair)=>b.oval(x,y,z,a,d,r,c,m,rot,n);
const lathe=(b,y,p,c,n=24,m=f.twill)=>turned(b,0,y,0,p,c,m,n);
const ring=(b,x,y,z,r,d,c,rot=null,m=f.metal)=>b.part(new T.TorusGeometry(r,d,5,22),m,c,x,y,z,1,1,1,rot);
const strap=(b,a,c,w,tint)=>b.beam(new V(...a),new V(...c),w,tint,f.metal,7);

function head(b,{hat,hair,skin,coat,trim,beard}){
  o(b,0,.131,.018,.201,.222,.191,skin,null,32,f.cheek);
  o(b,0,.165,-.072,.215,.226,.162,hair,null,24);
  for(const s of [-1,1]){
    o(b,s*.192,.093,-.019,.036,.056,.041,skin,null,16,f.skin);
    o(b,s*.183,.19,.024,.037,.081,.067,hair);
    o(b,s*.079,.185,.187,.043,.011,.014,hair,[0,s*.41,s*.128]);
    if(hat==='bonnet'||hat==='straw'){
      ring(b,s*.204,.048,.018,.021,.005,gold);
      for(let j=0;j<5;j++)o(b,s*(.17-.002*j*j),.086-j*.053,-.094,
        .063,.064,.065,hair,[0,0,s*.25]);
      o(b,s*.14,-.116,-.057,.049,.022,.051,trim,null,10,f.wool);
    }
  }
  if(beard){
    // Separate scalloped chin, side whiskers and curled moustache.
    for(let k=-3;k<=3;k++){
      const u=k*.314;
      o(b,.158*Math.sin(u),-.027+.092*u*u,.133*Math.cos(u),
        .082,.09,.067,hair,[0,u,.24*u]);
    }
    for(const s of [-1,1]){
      o(b,s*.157,.049,.054,.042,.111,.053,hair,[0,0,-s*.214]);
      o(b,s*.066,.032,.193,.091,.038,.04,beard,[0,.43*s,-.194*s],20);
    }
  }else{
    o(b,0,.027,.187,.022,.005,.007,0x963f34,null,12,f.skin);
  }
  o(b,0,.089,.206,beard?.045:.03,.034,.04,0xe99670,null,20,f.skin);
  for(let k=-2;k<=2;k++)o(b,k*.061,.271+.013*Math.cos(k),.151-.013*k*k,
    .078,.073,.054,hair,[0,k*.231,-.66]);
  if(hat==='keeper'){
    band(b,0,.26,.052,.23,.034,ink,f.leather);
    lathe(b,.26,[[0,.221],[.044,.229],[.116,.238],[.139,.222],[.154,.138],[.155,.003]],coat);
    band(b,0,.309,0,.239,.057,trim,f.linen);
    for(const y of [.281,.334,.388])band(b,0,y,0,.242,.009,gold);
    button(b,0,.343,.241,.046,ink);
    ring(b,0,.343,.247,.036,.006,gold);
    b.box(0,.345,.253,.027,.027,.009,gold,f.metal,[0,0,PI/4]);
    o(b,-.195,.413,.088,.038,.124,.026,0xd87e30,[0,-.22,.316]);
    strap(b,[-.159,.306,.101],[-.224,.505,.084],.0045,gold);
  }else if(hat==='baker'){
    band(b,0,.287,0,.229,.116,0xe4ceb7,f.linen);
    band(b,0,.303,0,.232,.021,paper,f.linen);
    for(let j=0;j<7;j++){
      const a=TAU*j/7;
      o(b,.14*Math.sin(a),.368,.141*Math.cos(a),.125,.108,.121,paper,null,18,f.linen);
    }
    o(b,0,.416,0,.182,.105,.191,paper,null,18,f.linen);
  }else if(hat==='straw'){
    o(b,0,.268,0,.347,.031,.336,0xf1b866,null,30,f.straw);
    o(b,0,.3,0,.23,.131,.224,0xe2a658,null,24,f.straw);
    band(b,0,.305,0,.234,.047,trim,f.linen);
    for(let i=0;i<5;i++)o(b,.21+.038*Math.sin(TAU*i/5),.319+.038*Math.cos(TAU*i/5),.104,.026,.027,.023,paper);
    o(b,.21,.319,.121,.024,.026,.021,0xf59e21);
  }else if(hat==='bonnet'){
    o(b,.004,.266,-.044,.267,.205,.255,trim,null,28,f.wool);
    band(b,.004,.266,-.021,.275,.061,trim,f.scarf);
    o(b,.021,.373,-.211,.091,.11,.142,trim,null,16,f.wool);
    o(b,.021,.44,-.296,.061,.052,.067,paper,null,16,f.fringe);
  }else{
    o(b,.026,.307,.02,.257,.108,.237,coat,[0,0,-.123],28,f.cap);
    o(b,0,.248,.129,.22,.025,.162,ink,null,26,f.leather);
    band(b,0,.24,.0,.218,.036,trim,f.linen);
    o(b,.058,.406,.012,.03,.014,.026,gold,null,12,f.metal);
  }
}

// The coat, braid and apron share horizontal seams. Each seam is driven
// by the leg clearance at that height, with the waist pinned to the belt.
function panels(b,{coat,trim,hat}){
  const dress=hat==='straw'||hat==='bonnet',keeper=hat==='keeper';
  const hem=dress?-.318:keeper?-.195:-.083,r=dress?.335:keeper?.283:.249;
  const seams=[[hem,r],[hem*.65,r*.66+.082],[hem*.29,r*.3+.164],[0,.229],[.106,.184]];
  lathe(b,0,[[hem+.018,r-.011],[hem,r-.004],[hem+.012,r],...seams.slice(1)],coat,32,f.skirt);
  lathe(b,0,[[hem+.02,r+.001],[hem+.035,r-.001]],dress?paper:trim,32,f.linen);
  if(hat==='baker'||dress){
    const color=hat==='bonnet'?0xe5b08e:paper;
    const rows=[[hem+.018,r+.011],...seams.slice(1).map(([h,w])=>[h,w+.016]),[.158,.211],[.28,.211],[.451,.231]];
    const vertex=(i,j)=>{
      const [y,d]=rows[j],a=i*(j===rows.length-1?.081:.141-.02*y/Math.max(-hem,.19));
      const radius=d+.003*Math.sin(i*2.47);
      return [radius*Math.sin(a),y,radius*Math.cos(a)];
    };
    for(let j=1;j<rows.length;j++)for(let k=-6;k<6;k++){
      const face=[[k,j-1],[k+1,j-1],[k+1,j],[k,j]];
      b.face(face.map(v=>vertex(...v)),color,f.apron,
        face.map(([i,row])=>[.029*i,rows[row][0],.029*(6-Math.abs(i))]));
    }
    // Continue the bib's edge into two narrow ties under the scarf.
    for(const s of [-1,1]){
      const k=s<0?-5:4;
      b.face([vertex(k,rows.length-1),vertex(k+1,rows.length-1),
        [.018*(k+1),.537,.166],[.018*k,.537,.166]],color,f.linen,
        [[0,0],[.019,0],[.019,.097],[0,.097]]);
      o(b,.087*s,.431,.217,.01,.01,.006,hide,[0,.39*s,0],10,f.leather);
      o(b,.089*s,.431,.221,.006,.006,.004,gold,null,8,f.metal);
    }
  }
  return seams;
}
function tunic(b,{coat,trim,hat}){
  const skirt=hat==='straw'||hat==='bonnet';
  lathe(b,0,jacket,coat,32,f.coat);
  if(hat!=='baker'&&!skirt){
    band(b,0,.129,0,.19,.069,boot,f.leather);
    b.box(0,.13,.186,.074,.054,.014,gold,f.metal,null,.005);
    b.box(0,.13,.196,.043,.034,.011,boot,f.leather,null,.003);
    fastenings(b,gold);
  }
  if(hat==='baker'||skirt){
    band(b,0,.118,0,.205,.047,paper,f.linen);
    for(const s of [-1,1])o(b,.054*s,.109,-.196,.082,.042,.029,paper,[0,0,.238*s],12,f.linen);
  }else{
    satchel(b,boot,hide,gold);
  }
  // Wool scarf and two tails.
  o(b,0,.544,0,.242,.081,.222,trim,[.042,0,.089],32,f.scarf);
  o(b,0,.575,-.013,.216,.071,.201,trim,[0,0,-.148],28,f.scarf);
  for(const s of [-1,1]){
    const h=.236+.057*s;
    b.box(.094+.052*s,.535-h*.5,-.207,.103,h,.039,trim,f.wool,[.112,0,.26*s],.013);
    for(let k=-2;k<=2;k++)o(b,.094+.083*s+k*.018,.536-h,-.209,.008,.04,.012,paper,[0,0,k*.054],9,f.fringe);
  }
}

function upper(b,c){
  o(b,0,.465,0,.098,.605,.107,c,null,16,f.sleeve);
}
function sleeve(b,c){
  o(b,0,.05,0,.078,.294,.076,c,null,14,f.sleeve);
  o(b,0,.456,0,.089,.63,.09,c,null,16,f.sleeve);
  band(b,0,.813,0,.093,.239,boot,f.cuff);
  band(b,0,.733,0,.097,.052,gold);
}
function curledHand(b,s,spec){
  const glove=spec.hat==='keeper',c=glove?boot:spec.skin,m=glove?f.leather:f.skin;
  o(b,.006*s,.009,0,.053,.056,.057,c,null,14,m);
  // Fingers fold toward the palm. Leave the centre on the grip used by
  // the basket handle and by the lamplighter's pole.
  for(let i=0;i<4;i++){
    const end=i===0||i===3;
    o(b,-.008*s,end?-.029:-.036,.036-.024*i,end?.039:.045,.029,.016,
      c,[.085*(i-1.5),0,.14*s],8,m);
  }
  o(b,-.037*s,.006,.03,.028,.043,.025,glove?hide:c,[-.49,0,-.48*s],12,m);
}
function shoe(b){
  o(b,0,-.086,.046,.092,.021,.164,sole,null,16,f.shoe);
  o(b,0,-.045,.041,.091,.062,.161,boot,null,18,f.shoe);
  o(b,0,-.019,-.015,.081,.083,.094,boot,null,14,f.shoe);
  b.box(0,-.022,.119,.088,.013,.027,hide,f.leather);
}
function basket(b){
  lathe(b,-.335,[[0,.004],[0,.123],[.166,.171],[.166,.159],[.029,.105]],0xc48138,18,f.straw);
  for(let i=0;i<6;i++)band(b,0,-.311+i*.028,0,.138+.007*i,.012,0xe7ad5e,f.straw);
  ring(b,0,-.171,0,.151,.011,hide,[0,PI/2,0],f.leather);
  for(let i=0;i<8;i++){
    const a=TAU*i/8;
    o(b,.106*Math.sin(a),-.153+.02*Math.cos(a*3),.103*Math.cos(a),.053,.055,.048,i%3?berry:0xf19832,null,10,0);
  }
  o(b,0,-.132,0,.061,.051,.063,0xa4b744,null,11,0);
}
function pole(b){
  // Origin is the grip. The taper sits one metre above it.
  b.cyl(0,.246,0,.014,.019,1.397,0x754123,mat.plain,10);
  for(const [y,h,r,c] of [[-.458,.053,.028,gold],[0,.24,.022,boot],[.821,.137,.021,gold],
    [.889,.026,.048,ink],[.919,.037,.053,gold],[.942,.049,.026,boot]])band(b,0,y,0,r,h,c);
  o(b,0,-.478,0,.034,.034,.034,gold,null,10,f.metal);
  for(const s of [-1,1])strap(b,[s*.034,.91,0],[s*.058,.967,0],.008,gold);
}

// One draw for the whole articulated puppet. Bind the flexible parts
// between adjacent seams. The carved accessories follow a single joint.
export function tailor(parent,spec){
  const b=new Costume(),bones=[],joints=[],weights=[];
  const bone=draw=>{
    const joint=new T.Bone(),index=bones.length;
    bones.push(joint);
    const out=b.buffer(mat.plain),start=out.p.length;
    draw();
    for(let i=start;i<out.vertices*3;i+=3){
      joints.push(index,0,0,0);weights.push(255,0,0,0);
    }
    return joint;
  };
  const body=bone(()=>tunic(b,spec)),face=bone(()=>head(b,spec));
  const out=b.buffer(mat.plain),offset=out.p.length,first=bones.length;
  const seams=panels(b,spec);
  const cloth=seams.slice(0,-1).map(([y,r])=>({y,r,bone:bone(()=>{})}));
  for(let i=offset;i<out.vertices*3;i+=3){
    const y=Math.max(seams[0][0],out.positions[i+1]),j=seams.findIndex(s=>s[0]>y)-1;
    if(j<0){
      joints.push(0,0,0,0);weights.push(255,0,0,0);
    }else{
      const u=(y-seams[j][0])/(seams[j+1][0]-seams[j][0]);
      const second=Math.round(255*u);
      joints.push(first+j,j+1<cloth.length?first+j+1:0,0,0);
      weights.push(255-second,second,0,0);
    }
  }
  // Eyelids close into a narrow smile without collapsing the head.
  const eyes=bone(()=>{
    for(const s of [-1,1]){
      o(b,s*.078,0,.195,.016,.026,.01,ink,[0,.41*s,0],18,f.eye);
      o(b,s*.081,.01,.202,.0055,.006,.004,paper,null,10,f.eye);
    }
  });
  const legs=[-1,1].map(side=>({side,
    thigh:bone(()=>{
      upper(b,ink);
      o(b,0,.943,0,.08,.26,.078,ink,null,14,f.sleeve);
    }),calf:bone(()=>{
      b.cyl(0,.5,0,.091,.063,1,boot,f.cuff,16);
      band(b,0,.854,0,.103,.216,hide,f.cuff);
      band(b,0,.748,0,.097,.047,gold);
    }),foot:bone(()=>shoe(b)),
    arm:bone(()=>upper(b,spec.coat)),sleeve:bone(()=>sleeve(b,spec.coat)),
    hand:bone(()=>curledHand(b,side,spec))
  }));
  const staff=spec.hat==='keeper'?bone(()=>pole(b)):null;
  const carrier=spec.basket?bone(()=>basket(b)):null;
  const plain=b.build(new T.Group(),false).children[0],geo=plain.geometry;
  geo.setAttribute('skinIndex',new T.Uint8BufferAttribute(joints,4));
  geo.setAttribute('skinWeight',new T.Uint8BufferAttribute(weights,4,true));
  const far=b.apply(geo);
  const mesh=new T.SkinnedMesh(geo,mat.costume??plain.material);
  mesh.add(...bones);mesh.bind(new T.Skeleton(bones));
  mesh.boundingSphere=new T.Sphere(new V(0,1.16,0),1.52);
  mesh.receiveShadow=true;
  mesh.name=spec.hat;parent.add(mesh);
  return {body,face,eyes,legs,staff,carrier,mesh,cloth,near:geo,far};
}
