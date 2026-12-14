import {PI,V,mat} from '../atelier.js';
import {turned,peg} from './carving.js';
import {cushion} from './cloth.js';

const gold=0xe5a455,oak=0x9d572d,dark=0x432723,cream=0xffdeb0,iron=0x32282b,red=0xa34226;

// Staves lean with the sides. Expose only their outer faces, then
// close the rim with a dark lip at the surface of the water.
export function laundry(b,c){
  for(const s of [-1,1]){
    const x=s*.522;
    const edge=(j,y,r)=>[x+r*Math.sin(PI*j/8),y,r*Math.cos(PI*j/8)];
    for(let j=0;j<16;j++){
      const p=t=>edge(t,.021,.388),q=t=>edge(t,.741,.493),r=t=>edge(t,.741,.449);
      b.face([p(j),p(j+1),q(j+1),q(j)],[oak,0x864426,0xb16c39][(j+1)%3],mat.wood);
      b.face([q(j),q(j+1),r(j+1),r(j)],0xd18c4f,mat.wood);
      b.face([edge(j,.021,.39),edge(j+.037,.021,.39),edge(j+.037,.741,.495),edge(j,.741,.495)],dark,mat.wood);
    }
    for(const y of [.125,.58,.674]){
      const r=.394+.147*y;
      b.cyl(x,y,0,r+.014,r+.005,y===.58?.017:.062,y===.58?gold:iron,mat.brass,16,null,true);
      if(y!==.58)for(let j=-2;j<=2;j++){
        const [u,,v]=edge(j*2,y,r+.014);
        b.oval(u,y,v,.018,.018,.018,gold,mat.brass);
      }
    }
    b.cyl(x,.698,0,.467,.468,.043,0x427f83,mat.porcelain,24);
    b.cyl(x,.713,0,.45,.45,.057,dark,mat.wood,16,null,true);
    for(let i=0;i<16;i++){
      const a=i*2.414,r=.272+i*.007,size=.017+.055*(i%4)/3;
      b.oval(x+Math.cos(a)*r,.728,Math.sin(a)*r,size,.94*size,size,i%3?0xb9d7d3:cream,mat.porcelain,null,7);
    }
    if(s<0){
      const slant=-.332;
      b.box(x,.974,-.114,.42,.791,.047,0x868384,mat.brass,[slant,0,0]);
      for(let j=-4;j<=4;j++)b.cyl(x,.952+j*.053,-.079-j*.018,.019,.019,.441,cream,mat.plain,6,[0,0,PI/2]);
      for(const t of [-1,1])b.box(x+t*.234,1.052,-.128,.066,.862,.084,oak,mat.wood,[slant,0,0]);
      b.box(x,1.387,-.247,.515,.139,.087,oak,mat.wood,[slant,0,0]);
      cushion(b,x,.757,.163,.563,.332,.217,c,[-PI/2,-.251,.012]);
    }else{
      for(let j=0;j<3;j++){
        const y=.794+.112*j,col=j%2?cream:c;
        b.box(x,y,.022,.699,.124,.493,col,mat.plain,[0,.028*j,0],.041);
        b.cyl(x,y,.221,.068,.068,.663,col,mat.plain,12,[0,0,PI/2]);
        for(const side of [-1,1])b.cyl(x+.251*side,y,.221,.07,.07,.036,j%2?c:cream,mat.plain,12,[0,0,PI/2],true);
      }
      b.box(x+.139,1.121,.079,.241,.092,.156,0xf2bd89,mat.porcelain,[0,.188,0],.035);
    }
  }
}
export function postal(b){
  // Stamped parcels, a calibrated dial and two folded letters.
  for(let i=0;i<3;i++){
    const x=-.741+.12*i,y=1.223+i*.207;
    b.box(x+.107,y,.228,.126,.081,.012,cream,mat.plain,[0,0,.127]);
    b.cyl(x+.121,y,.239,.024,.024,.014,red,mat.plain,8,[PI/2,0,0]);
    for(const s of [-1,1])b.box(x+.061*s,y,.243,.138,.009,.011,dark,mat.wood,[0,0,.71*s]);
  }
  for(let j=0;j<=20;j++){
    const t=(j-10)*.251;
    b.box(.634+.121*Math.sin(t),1.419+.121*Math.cos(t),.165,.006,j%5?.017:.031,
      .006,j>15?red:dark,mat.plain,[0,0,-t]);
  }
  peg(b,.634,1.419,.178,.024);
  b.box(.634,1.356,.164,.079,.022,.007,red);
  for(let i=0;i<2;i++){
    const x=.115+i*.071,y=1.134+i*.023,z=.089+.057*i;
    b.box(x,y,z,.353,.021,.246,cream,mat.plain);
    b.face([[x-.171,y+.012,z-.119],[x,y+.012,z+.034],[x+.171,y+.012,z-.119]],0xe3ab71,mat.plain);
    b.cyl(x,y+.015,z+.034,.028,.029,.013,red,mat.plain,10);
  }
}
export function keg(b,x,h,wood,c){
  if(wood){
    turned(b,x,0,0,[[0,.249],[.097,.268],[h*.334,.304],[h*.56,.305],
      [h*.869,.273],[h-.036,.258],[h,.263],[h,.224],[h-.046,.22],[h-.046,0]],oak,mat.wood,16);
    for(let k=0;k<16;k++){
      const a=k*PI/8,at=(y,r)=>new V(x+r*Math.sin(a),y,r*Math.cos(a));
      b.beam(at(h*.117,.279),at(h*.474,.307),.008,dark,mat.wood,4,true);
      b.beam(at(h*.474,.307),at(h*.857,.28),.008,dark,mat.wood,4,true);
    }
    for(const y of [.125,h*.46,h-.151]){
      const r=y===h*.46?.313:.287;
      b.cyl(x,y,0,r,r,.079,iron,mat.brass,16,null,true);
      peg(b,x,y,r,.019);
    }
    b.cyl(x,h-.012,0,.271,.271,.026,gold,mat.brass,16,null,true);
    return;
  }
  turned(b,x,0,0,[[0,.229],[.062,.286],[.122,.294],[h*.41,.281],[h*.56,.309],[h*.81,.259],
    [h*.91,.218],[h,.071],[h+.047,.073],[h+.124,.138],[h+.143,.12],[h+.119,0]],0xca965a,mat.plain,13);
  b.cyl(x,h+.022,0,.09,.083,.049,c,mat.plain,12);
  b.box(x,.484,.309,.235,.179,.028,cream,mat.plain,null,.012);
  for(let j=-1;j<=1;j++)b.oval(x+j*.044,.486,.331,.022,.064,.014,oak,mat.wood,[0,0,-j*.429]);
}
export function bell(b,x,y,z,s){
  for(const [h,r,t,tint] of [[.039,.209,.076,dark],[.081,.197,.032,gold],[.121,.146,.073,iron]]){
    b.cyl(x,y+h*s,z,r*s,r*s,t*s,tint,mat.brass,18);
  }
  b.oval(x,y+.137*s,z,.169*s,.118*s,.169*s,gold,mat.brass,null,16);
  b.cyl(x,y+.14*s,z,.181*s,.184*s,.018*s,gold,mat.brass,18);
  b.cyl(x,y+.264*s,z,.018*s,.019*s,.059*s,dark,mat.brass,10);
  b.oval(x,y+.302*s,z,.064*s,.021*s,.064*s,gold,mat.brass);
}
