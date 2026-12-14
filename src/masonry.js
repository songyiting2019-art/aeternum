import {V,mat,PI,clamp} from './atelier.js';
import {street,streetY,grade,curb,alleys,porchBed} from './layout.js';
import {stone,block,rect,course,dressed,tints,limestone,tread} from './cutstone.js';
import {shoreApron,cheek,capHalf,capRise} from './quay-steps.js';
import {balustrade} from './ironwork.js';
import {backLane,creekCourt} from './back-lanes.js';
import {flowerBed} from './flower-bed.js';

const ashlar=0xb69b82, shadow=0x846e61, coping=0xead2aa, flag=0xcebba2;
const iron=0x293d42, brass=0xd39b4c;
// Local coordinates throughout: the wall is Z=0, +Z points out to the road.
const cuts={length:.791,joint:.008,bevel:.011};
function slab(b,x,near,far,width,y,base,tint=flag){
  if(far<=near)return;
  const plan=rect(x-width/2,x+width/2,near,far);
  stone(b,plan,base,y-.082,ashlar);
  stone(b,plan,y-.082,y,tint,dressed(),.011);
}
function stair(b,p,width,high,rail,shore=false){
  const {steps,tread:run,rise,out,top,foot}=p;
  const land=out-top,toe=out-foot,deck=land+run*.5,drop=rise*steps;
  const base=-drop-(p.length?5.6:1.42);
  const end=p.square||p.length?out:out-curb;
  tread(b,0,-.011,(.032+deck)/2,width,deck-.032,base);
  block(b,0,.019,.224,Math.min(1.86,width+.021),.088,.391,limestone,.012);
  for(let i=1;i<steps;i++){
    tread(b,0,-rise*i-.011,deck+(i-.5)*run,width,run,base,i);
  }
  slab(b,0,deck+(steps-1)*run,end,width,-drop,base,ashlar);
  if(!high)return;
  // The raking wall, segmented cap and shoes all use the same profile.
  const head=capRise;
  const pitch=h=>(x,z)=>h-rise*clamp((z-land)/run,0,steps);
  for(const s of [-1,1]){
    const x=s*(width/2+cheek),line=[[x,land],[x,toe]];
    if(p.length)line.unshift([x,.117]);
    if(end>toe)line.push([x,end]);
    course(b,line,-.107,.107,base,pitch(.056),shadow);
    course(b,line,-capHalf,capHalf,pitch(.022),pitch(head),tints,dressed(),cuts);
    // Keep the entire foot of the last post on the ramp instead of
    // straddling the joint with the level kerb at the bottom.
    const footZ=toe-(shore?.134:0);
    const pts=[new V(x,head,land),new V(x,pitch(head)(x,footZ),footZ)];
    if(p.length)pts.unshift(new V(x,head,.184));
    rail(pts);
  }
}
// Smaller houses have either a garden landing, a path to the quay,
// or a fenced crosswalk built into the steep side of the hill.
export function gardenWalk(b,h){
  const p=h.yard,{out,length,span,half,low}=p,level=low-h.y;
  b.at(h.x+h.sin*h.d/2,h.y,h.z+h.cos*h.d/2,h.yaw);
  const rail=balustrade(b,{height:.816,panel:1.39});
  stair(b,p,half*2,p.steps>=6,rail,h.access==='quay');
  if(h.access==='ledge'){
    slab(b,0,out,length,span*2,level,level-10.2);
    const end=-h.exit*(span-.149);
    rail([new V(-end,level,length-.144),new V(end,level,length-.144),new V(end,level,out+.064)]);
    for(const s of [-1,1]){
      const inner=half+(p.steps>=6?.225:0),dx=(span+inner)*s/2,w=span-inner;
      slab(b,dx,.09,out,w,level+.32,level-10.2,ashlar);
      const a=s*(inner+.128),c=s*(span-.092);
      const sides=[[a,.112],[a,out-.092],[c,out-.092],[c,.112]];
      course(b,sides,-.093,.093,level+.292,level+.41,ashlar);
      course(b,sides,-.11,.11,level+.37,level+.465,tints,dressed(),cuts);
      flowerBed(b,(a+c)/2,level+.394,.135,out-.182,w-.388,h.seed*97+s,.423);
    }
    retaining(b,p,h.exit,level);
  }else if(h.access==='quay'){
    shoreApron(b,h,level);
  }else if(length>out){
    const pieces=Math.ceil((length-out)/.83);
    for(let j=0;j<pieces;j++){
      const d=(length-out)/pieces;
      slab(b,0,out+j*d,out+(j+1)*d,half*2,level,level-2.25,j%2?ashlar:flag);
    }
  }
  if(h.bank)bankWall(b,h);
  b.at();
}

// The exposed faces of a terrace have bonded side returns and stepped
// buttresses. Stop the end pier short of the uphill exit from the landing.
function retaining(b,{span,half,length,out},exit,level){
  const outer=-exit*span;
  const edge=[[outer,.085],[outer,length],[-outer,length]];
  const base=level-10.46;
  stone(b,rect(-half,half,.08,out),base,level-.51,ashlar);
  course(b,edge,-.096,.096,level-.372,level-.132,shadow);
  course(b,edge,-.13,.13,level-.204,level-.059,tints,dressed(),cuts);
  const buttress=(x,z)=>{
    block(b,x,(base+level-.56)*.5,z,.461,level-.56-base,.488,0xb69a79,.016,mat.stone);
    block(b,x,level-.473,z,.564,.222,.571,ashlar,.027);
    block(b,x,level-.319,z,.615,.135,.608,flag,.019);
    block(b,x,level-3.618,z,.61,.213,.636,0x9f826b,.022);
    block(b,x,(base+level-3.667)/2,z,.584,level-3.667-base,.596,ashlar,.013,mat.stone);
  };
  for(const t of [.036,.354,.667])buttress(outer*(1-t*2),length+.048);
  buttress(outer-exit*.052,.401);
  // Secondary ledge with plants, on the downhill wall only.
  const x=outer-exit*.324,z=(length+.33)/2;
  const a=x-.388,c=x+.388;
  stone(b,rect(a,c,.44,length-.187),base,level-3.634,0xa68870);
  block(b,x,level-3.564,z,.81,.191,length-.535,flag,.018);
  block(b,x,level-3.183,z,.757,.677,length-.657,ashlar,.018,mat.stone);
  block(b,x,level-2.841,z,.814,.15,length-.578,flag,.023);
  flowerBed(b,x,level-2.729,.556,length-.276,.55,127,.358);
}

// On the western bank the side elevation overlooks the quay. The east
// side yard backs onto a rising hillside and needs no artificial cut.
function bankWall(b,h){
  const dx=h.bank*h.cos,dz=-h.bank*h.sin;
  b.at(h.x+dx*h.w/2,h.y,h.z+dz*h.w/2,h.yaw+h.bank*PI/2);
  const w=h.d+.95,bottom=-1.3-h.y,ledge=(2-h.y)*.49,depth=2.92;
  slab(b,0,0,1.24,w,-.146,bottom,ashlar);
  slab(b,0,1.224,depth,w+.44,ledge,bottom,shadow);
  const rail=balustrade(b,{height:.865});
  const x=w*.5-.14;
  rail([new V(-x,-.146,.18),new V(-x,-.146,1.092),new V(x,-.146,1.092),new V(x,-.146,.18)]);
  for(const s of [-1,1]){
    b.box(s*(w*.5+.082),ledge+.24,2.04,.22,.63,1.68,ashlar,mat.stone);
  }
  b.box(0,ledge+.22,depth-.11,w+.44,.54,.231,ashlar,mat.stone);
  course(b,[[-w/2-.22,depth-.11],[w/2+.22,depth-.11]],-.141,.141,ledge+.47,ledge+.57,tints,dressed(),cuts);
  flowerBed(b,0,ledge+.448,1.465,depth-.215,w-.16,1291+h.seed,.372);
  for(let i=0;i<4;i++){
    const x=(i/3-.5)*w;
    for(const [z,y,base] of [[depth,ledge+.58,bottom],[1.24,.012,ledge]]){
      b.box(x,(y+base)/2,z,.47,y-base,.28,ashlar,mat.stone);
      block(b,x,y,z,.55,.16,.361,flag,.016);
      b.box(x,y-.24,z,.516,.17,.334,shadow,mat.stone);
    }
  }
  // Drain openings and their stone surrounds break up the lower course.
  for(const x of [-w/3,0,w/3]){
    b.cyl(x,ledge-.52,depth+.02,.223,.223,.08,ashlar,mat.stone,12,[PI/2,0,0]);
    b.cyl(x,ledge-.52,depth+.071,.141,.141,.05,iron,mat.wood,12,[PI/2,0,0]);
  }
}
// Each face stone has four sloping arrises. Its back enters the continuous
// wall, so a raking view sees the depth of the joints, never a second skin.
const sandstone=[0xb09780,0xbca387,0xb39986,0xc1aa90,0xb79b81,0xb69e8e];
function faceStone(b,x1,x2,bottom,top,front,i){
  const cut=(inset,z)=>{
    const a=Math.min(x1,x2)+inset,c=Math.max(x1,x2)-inset;
    const y=bottom+inset,h=top-inset;
    return [[a,y,z],[c,y,z],[c,h,z],[a,h,z]];
  };
  const back=cut(.004,front-.003),edge=cut(.016+i%3*.002,front+.014+i%5*.0013);
  const color=sandstone[i%sandstone.length],m=dressed();
  b.face(edge,color,m);
  for(let j=0;j<4;j++){
    const k=(j+1)%4;
    b.face([back[j],back[k],edge[k],edge[j]],color,m);
  }
}
function planter(b,h,s){
  const bed=porchBed(h,s);
  const {start,edge,near,depth,base,soil,head,foot,courses}=bed;
  const width=edge-start,mid=(start+edge)/2,seed=h.seed*314+s;
  const thickness=.209,z=depth-thickness/2,cap=.061;
  const first=courses[0].crown,last=courses.at(-1).crown;
  // Keep the entire retaining face on one plane with no overlaid slab
  // or planter box. The two side walls meet the back of the front wall.
  const support=(u,v,w,d,y)=>{
    const x=s*(u+v)*.5;
    stone(b,rect(x-(v-u)/2,x+(v-u)/2,w,d),base,y,ashlar);
  };
  support(start,start+thickness,near,depth-thickness,first);
  support(edge-thickness,edge,near,depth-thickness,last);
  support(start+thickness,edge-thickness,near,depth-thickness,soil-.21);
  for(const [i,{a,c,crown}] of courses.entries()){
    support(a,c,depth-thickness,depth,crown);
    const lo=a-(i===0?.022:0),hi=c-(i===courses.length-1?.252:0);
    block(b,s*(lo+hi)/2,crown+.019,z,hi-lo-.006,.084,thickness+.058,tints[(i+h.seed)%5],.012);
  }
  for(const [u,y,end] of [[start+thickness/2,first,depth-thickness-.029],[edge-thickness/2,last,depth-.284]]){
    course(b,[[s*u,near],[s*u,end]],-.124,.124,y-.022,y+cap,tints,dressed(),cuts);
  }
  flowerBed(b,s*mid,soil,near+.004,depth-thickness+.006,width-.405,seed,.307,.126);
  if(mat.art)b.nearby(()=>{
    // Running bond on the main courses, smaller stones under each raised cap.
    for(const [i,{a,c,crown}] of courses.entries())if(crown>head){
      const n=Math.round((crown-head)/.176);
      for(let k=0;k<n;k++)faceStone(b,s*a,s*c,head+k*.176,head+(k+1)*.176,depth,seed+3*i+k);
    }
    const n=courses.length,step=width/n;
    const count=Math.ceil((head-Math.min(foot(start),foot(edge))+.116)/.302);
    for(let k=0;k<count;k++){
      const top=head-k*.302;
      for(let i=0;i<n+(k%2);i++){
        const cut=i=>{
          const col=i-(k%2)*.5;
          return col<=0?start:col>=n?edge:start+step*(col+.146*Math.sin(4.13*i+k*2.33+seed*.361));
        };
        const a=cut(i),c=cut(i+1);
        if(top<Math.min(foot(a),foot(c))-.033)continue;
        faceStone(b,s*a,s*c,top-.302,top,depth,seed+k*7+i*5);
      }
    }
    for(const [i,{a,c}] of courses.entries()){
      const u=a+(c-a)*(.473+.121*Math.cos(seed+i*1.21));
      if(i===0||i===courses.length-1||(seed+3*i)%5===2)
        mat.art.plants.rubble(b,s*u,foot(u),depth,seed+i*71);
    }
    const lead=[.69,.34,.52,.74,.38][(seed+2)%5];
    for(const [j,ratio] of [lead,.29].entries()){
      const u=start+width*ratio,drop=head-foot(u);
      if(drop<(j?1.08:.55)||(j&&lead-ratio<.28))continue;
      mat.art.plants.spill(b,s*u,head+cap,depth,soil,Math.min(1.42,drop*1.14)*(j?.67:1),seed+73*j);
    }
  },1);
  // A single stone pier closes the corner. Its shaft supports both caps.
  const u=s*(edge-.118),v=depth-.114;
  block(b,u,(base+last+.112)/2,v,.292,last+.112-base,.328,ashlar,.009,mat.stone);
  block(b,u,last+.081,v,.325,.047,.35,flag,.008);
  block(b,u,last+.154,v,.373,.108,.389,limestone,.017);
  return bed;
}

// The two wings of each porch are terraced separately. The wall on the
// downhill side is higher, but the building and both window sills stay level.
export function porch(b,h){
  const p=h.porch,{half,out,top}=p;
  const land=out-top,high=p.steps>=6;
  b.at(h.x+h.sin*h.d/2,h.y,h.z+h.cos*h.d/2,h.yaw);
  const rail=balustrade(b,{height:.837,panel:1.36});
  stair(b,p,half*2,high,rail);
  for(const s of [-1,1]){
    const {edge,base}=planter(b,h,s);
    if(!high)continue;
    const width=edge-half;
    slab(b,s*(half+edge)/2,.06,land,width,-.011,base,flag);
    const u=s*(half+cheek),v=s*(edge-.141);
    const seat=[[u,land],[v,land],[v,.166]];
    course(b,seat,-.104,.104,-.19,.058,shadow);
    course(b,seat,-.126,.126,.036,.139,tints,dressed(),cuts);
    rail(seat.map(([a,z])=>new V(a,.139,z)));
  }
  b.at();
}
export function shopApron(b,h){
  const face=h.x+h.sin*h.d/2,depth=Math.abs(face-street)-curb;
  b.at(face,h.y,h.z,h.yaw);
  slab(b,0,.015,depth,2.38,-.006,-1.12);
  block(b,0,.01,.085,2.16,.04,.219,0xc39b65,.007,mat.brass);
  for(const s of [-1,1]){
    const a=1.19,edge=h.w/2+.02,w=edge-a,t=.194;
    const uphill=s*h.sin>0;
    // Separate the window floor from its L-shaped edge. Keeping the two
    // faces at the same depth used to expose bands along both shopfronts.
    slab(b,s*(a+edge-t)/2,.018,depth-t,w-t,-.064,-1.7,flag);
    const line=[[s*a,depth-t/2],[s*(edge-t/2),depth-t/2],[s*(edge-t/2),.028]];
    const height=delta=>u=>delta+Math.max(0,streetY(h.z-u*h.sin)-h.y);
    course(b,line,-t/2,t/2,-1.7,height(.031),ashlar);
    course(b,line,-.123,.123,height(.012),height(.109),tints,dressed(),cuts);
    if(!uphill&&mat.art)b.nearby(()=>{
      const step=w/6;
      for(let k=0;k<4;k++)for(let j=0;j<6+k%2;j++){
        const u=Math.max(a,a+(j-k%2*.5)*step),v=Math.min(edge,a+(j+1-k%2*.5)*step);
        const top=.031-k*.281;
        if(h.y+top<streetY(h.z-s*v*h.sin)-.03)continue;
        faceStone(b,s*u,s*v,top-.281,top,depth,7*k+j*5+21+s);
      }
    },1);
  }
  b.at();
}

// Fit the neck of each alley to the grade, then level it off between the
// buildings. Unlike a rotated box, this stays flush at all four corners.
export function alleyPaving(b){
  backLane(b);
  creekCourt(b);
  for(const {sign,north,south,end,level,terrace,stair} of alleys){
    const cuts=[north,...grade.map(([z])=>z).filter(z=>z>north&&z<south),south];
    for(let z=north+.39;z<south-.03;z+=.39)cuts.push(z);
    cuts.sort((a,b)=>a-b);
    const x=u=>street+sign*u;
    const height=(u,z)=>Math.abs(u-street)<curb+.001?streetY(z):level;
    for(let i=1;i<cuts.length;i++){
      const [a,c]=cuts.slice(i-1,i+1);
      if(c-a<.0001)continue;
      const [p,q,r,t]=rect(x(curb),x(curb+2.6),a,c);
      for(const plan of [[p,q,r],[p,r,t]])stone(b,plan,level-2.18,height,0xa59686,mat.paving??mat.stone);
    }
    const yard=rect(x(curb+2.6),x(end),north,south);
    stone(b,yard,level-2.18,level-.136,shadow);
    stone(b,yard,level-.136,level,0xa59686,mat.paving??mat.stone);
    const edge=[[x(7.3),north+.093],[x(end),north+.093]];
    course(b,edge,-.096,.096,level-.096,level+.222,ashlar);
    course(b,edge,-.115,.115,level+.211,level+.297,tints,dressed(),{length:.786,bevel:.011,joint:.009});
    if(terrace){
      // Each upper alley divides into a lower yard and a stair leading to
      // the terrace behind the uphill house. Leave the low windows clear.
      const {count,tread:run,start:foot,rise,width}=stair;
      const top=foot+(count-.5)*run,z=north+width/2+.08;
      b.at(street,0,z,-sign*PI/2);
      for(let i=1;i<=count;i++){
        const near=foot+(i-1)*run,far=i===count?end:near+run,y=level+i*rise;
        tread(b,0,y,-(near+far)/2,width,far-near,level-.12,i);
      }
      b.at();
      const v=z+width/2-.074;
      const seat=[[x(foot),v],[x(top),v],[x(end-.092),v]];
      const pitch=d=>u=>level+d+rise*clamp(((u-street)*sign-foot)/run+.5,0,count);
      course(b,seat,-.089,.089,level-.127,pitch(.068),shadow);
      course(b,seat,-.105,.105,pitch(.054),pitch(.151),tints,dressed(),{length:.734,joint:.009,bevel:.012});
      const rail=balustrade(b,{height:.814,panel:1.29});
      rail(seat.map(([u,v])=>new V(u,pitch(.151)(u),v)));
      // On the east side the low path opens directly onto the creek house.
      const rear=street+sign*end;
      if(sign>0){
        continue;
      }
      b.box(rear,terrace+.55,z,.39,1.14,2.08,shadow,mat.stone);
      b.box(rear,terrace+1.15,z,.51,.16,2.14,coping,mat.stone);
      flowerBed(b,rear,terrace+1.24,z-.995,z+.995,.481,817);
      b.box(rear,level+1.34,(north+south)/2,.45,4.08,south-north,shadow,mat.stone);
      b.box(rear,level+3.39,(north+south)/2,.53,.159,south-north+.11,coping,mat.stone);
      const center=(north+2.04+south)/2;
      b.box(rear-sign*.232,level+1.25,center,.17,2.55,1.72,iron,mat.wood);
      for(let j=-3;j<=3;j++)b.box(rear-sign*.332,level+1.19,center+j*.207,.082,2.43,.191,0x79503b,mat.wood);
      for(const y of [.38,1.91])b.box(rear-sign*.389,level+y,center,.052,.081,1.46,iron,mat.brass);
      b.box(rear-sign*.28,level+2.57,center,.56,.19,1.95,coping,mat.stone);
      b.oval(rear-sign*.42,level+1.22,center+.45,.1,.075,.075,brass,mat.brass);
    }else{
      const west=sign<0,n=west?8:9,w=south-north-.12;
      const mid=(north+south)*.5;
      b.at(street,0,mid,-PI/2);
      for(let i=0;i<n;i++){
        const u=west?end-(n-i-.5)*.31:end+(i+.5)*.31;
        const y=level+(west?1:-1)*(i+1)*.164;
        tread(b,0,y,-sign*u,w,.31,y-2.47,i);
      }
      b.at();
    }
  }
}
