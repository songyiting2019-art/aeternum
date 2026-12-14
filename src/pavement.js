import {flowers} from './flower-bed.js';
import {mat,TAU,V} from './atelier.js';
import {street,streetY,grade,curb,ground} from './layout.js';
import {plaza,bellStairs,bellLevel,laneWest,laneLevel} from './civic.js';
import {laneHouse as house,doorPoint} from './settlement.js';
import {block,stone,course,rect,tints,bed,dressed,ashlar,flag,limestone,tread} from './cutstone.js';
import {pier,balustrade} from './ironwork.js';

const paving=()=>mat.paving??mat.stone;
const tint=()=>mat.art?0xb2a492:0xc0ad97;
const cuts={length:.82,joint:.008,bevel:.012};
function floor(b,plan,base,y){
  const underside=typeof y==='function'?((x,z)=>y(x,z)-.173):y-.173;
  stone(b,plan,base,underside,ashlar);
  stone(b,plan,underside,y,tint(),paving());
}
function upStreet(b){
  for(let k=1;k<grade.length;k++){
    const [a]=grade[k-1],[c]=grade[k];
    const y=h=>(x,z)=>streetY(z)+h;
    // Leave a pocket for each dressed threshold, through the full
    // width of the sloping blocks. No cobbles grow through its high side.
    const first=k===1,last=k===grade.length-1;
    const near=last?c+.285:c,far=first?a-.285:a;
    floor(b,rect(street-curb,street+curb,near,far),y(-2.04),y(0));
    if(first||last){
      const lo=first?far:c,hi=first?a:near;
      stone(b,rect(street-3.52,street+3.52,lo,hi),y(-2.04),y(-.028),ashlar);
      for(const sign of [-1,1])floor(b,rect(street+sign*3.52,street+sign*curb,lo,hi),y(-2.04),y(0));
    }
    for(const s of [-1,1]){
      const x=street+s*3.66;
      course(b,[[x,c],[x,a]],-.139,.139,y(-.09),y(.026),tints,dressed(),cuts);
    }
  }
  for(const s of [1,-1]){
    const z=grade.at(s>0?-1:0)[0];
    const level=h=>(x,v)=>streetY(v)+h;
    course(b,[[street-3.52,z],[street+3.52,z]],0,s*.285,level(-.112),level(.014),flag,dressed(),cuts);
  }
  // Return at the conifer bed just beyond the last pair of planters.
  const x=street+curb-.174,end=8.18;
  const edge=[[x,6],[x,end]];
  const h=amount=>(u,z)=>streetY(z)+amount;
  course(b,edge,-.142,.142,h(-.28),h(.242),ashlar);
  course(b,edge,-.171,.171,h(.203),h(.34),tints,dressed(),cuts);
}
function gardenLane(b){
  const {x,turn,end,n,s,y}=laneWest;
  const point=u=>{const p=doorPoint(house,u,house.yard.length);return [p.x,p.z];};
  const far=point(-house.yard.half),near=point(house.yard.half);
  // Fan the final flags out from the angled doorstep. The verge follows
  // the side wall and stops at the two jambs rather than cutting the yard.
  floor(b,[far,near,[x,s],[x,9.02]],y-1.51,y);
  const corner=[x-.81,n];
  floor(b,[near,corner,[x,n],[x,s]],y-1.51,y);
  floor(b,rect(x,turn,n,s),y-1.51,y);
  for(let i=0;i<6;i++){
    const a=n+(s-n)*i/6,c=n+(s-n)*(i+1)/6;
    const [p,q,r,t]=rect(turn,end,a,c);
    floor(b,[p,q,r],y-1.51,laneLevel);
    floor(b,[p,r,t],y-1.51,laneLevel);
  }
  const edge=[near,corner,[turn,n],[end+.325,n-.125]];
  const level=h=>(u,z)=>laneLevel(u,z)+h;
  course(b,edge,-.109,.161,level(-.17),level(.217),ashlar);
  course(b,edge,-.131,.183,level(.19),level(.304),tints,dressed(),cuts);
  const rail=balustrade(b,{height:.741,panel:1.7});
  const stations=edge.map(([u,z])=>new V(u,laneLevel(u,z)+.304,z));
  stations.at(-1).y-=.036;
  rail(stations,false,true);
}
function towerApron(b){
  const {x,foot,width,steps,run,rise,top}=bellStairs;
  const z0=foot-steps*run;
  stone(b,rect(16.75,27.25,19.45,28.01),-.55,4.425,0xc9af92);
  for(let i=1;i<=steps;i++){
    const front=foot-(i-.5)*run,back=i===steps?28:front-run;
    tread(b,x,ground+i*rise,(front+back)*.5,width,front-back,1.65,i);
  }
  block(b,x,top-.028,28.579,3.32,.126,.375,limestone,.015);
  for(const s of [-1,1]){
    const u=x+s*(width*.5+.178),wall=[[u,28],[u,z0],[u,foot]];
    const profile=h=>(x,z)=>bellLevel(z)+h;
    course(b,wall,-.182,.182,1.35,profile(.396),ashlar);
    course(b,wall,-.199,.199,profile(.311),profile(.404),bed,dressed());
    course(b,wall,-.236,.236,profile(.39),profile(.536),tints,dressed(),cuts);
    pier(b,u,ground,foot-.068,.504,.766);
    pier(b,u,top,z0-.034,.459,.725);
  }
}

// Dressed pieces are cut on radial joints. The outermost band leaves a
// clear, unbroken strip of paving between the fountain and the tower steps.
function ring(b,x,z,inner,outer,bottom,top,count,colors,bevel=.006){
  const at=(angle,r)=>[x+Math.cos(angle)*r,z+Math.sin(angle)*r];
  const step=TAU/count,gap=.0045/outer;
  for(let j=0;j<count;j++){
    const a=j*step+gap,c=(j+1)*step-gap;
    stone(b,[at(a,inner),at(a,outer),at(c,outer),at(c,inner)],bottom,top,
      colors[j%colors.length],dressed(),bevel);
  }
}
export function planter(b,x,z,y){
  b.cyl(x,y+.115,z,1.34,1.389,.318,ashlar,mat.stone,24);
  b.cyl(x,y+.292,z,1.259,1.3,.11,bed,mat.stone,24);
  b.cyl(x,y+.352,z,1.14,1.14,.072,0x645441,mat.wood,24);
  ring(b,x,z,1.108,1.371,y+.287,y+.451,24,tints,.023);
  const plant=flowers(Math.floor(x*33+z*19));
  for(let j=0;j<31;j++){
    const a=j*2.4,r=.46+(j%7)*.078;
    plant(b,x+r*Math.cos(a),y+.389,z+r*Math.sin(a),1-r);
  }
}
export function hardscape(b){
  upStreet(b);
  gardenLane(b);
  for(const plan of plaza)floor(b,plan,-.72,ground);
  towerApron(b);
  ring(b,22,38,4.39,4.6,ground-.071,ground+.022,64,tints);
  ring(b,22,38,4.96,5.23,ground-.071,ground+.023,64,[flag,flag,flag,0x8b6951]);
}
