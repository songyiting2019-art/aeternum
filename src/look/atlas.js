import {TAU,random} from '../atelier.js';
import {roads,stations} from '../districts.js';
import {houses} from '../settlement.js';
import {street,keep,streetLamps} from '../layout.js';
import {lakeEdge} from '../promenade.js';
import {railPose,lineLength} from '../rail-line.js';

const line='#563022',russet='#a93921',turquoise='#266c72',pine='#29584e',cream='#ffedbd';
const roof=['#ae3d21','#96351c','#8d492e','#4b6973','#346d66','#bd632c'];

// Draw in survey coordinates. The winding railway, its two stations and
// each little gable have the same neighbours as the places one can visit.
export function atlas(c,{path,disc}){
  const rng=random(71618);
  const translate=(x,z,fn)=>{c.save();c.translate(x,z);fn();c.restore();};
  function fir(x,z,h){
    translate(x,z,()=>{
      c.scale(h,h);
      path([[0,0],[0,-.4]],line,.089);
      for(let k=0;k<3;k++){
        const y=-.14-k*.203,w=.268-k*.051;
        path([[-w,y+.013],[.01,y-.451],[w,y]],pine,.042,k===0?pine:'#57744d');
        path([[-w*.8,y],[0,y-.38],[-w*.23,y-.03]],'#b2aa63',.018,'#adb16a');
      }
    });
  }
  function mountain(x,z,h){
    translate(x,z,()=>{
      const peak=[.032*h,-h];
      const side=(s)=>Array.from({length:9},(_,j)=>[s*(j*.097+rng()*.074)*h,-h+(j+.46+rng()*.62)*h/9]);
      const east=side(1),west=side(-1);
      path([...west.slice().reverse(),peak,...east],line,.72,'#d8bb83');
      path([peak,...east,[.16*h,.025*h],[.207*h,-.28*h],[0,-.625*h]],line,.4,'#819088');
      for(let i=0;i<8;i++){
        const a=east[i],k=.27+.06*i;
        path([[a[0]-.46,a[1]],[a[0]*.46,a[1]+h*k*.362]],'#3a4b47',.53);
        const b=west[i];
        path([[b[0],b[1]],[b[0]+h*.165,b[1]-.085*h]],'#8a663a',.52);
      }
      path([west[3],west[1],west[0],peak,east[0],east[1],east[3],[.17*h,-.64*h],
        [.13*h,-.56*h],[0,-.797*h],[-.15*h,-.613*h],[-.17*h,-.703*h]],line,.53,'#fff6cd');
      for(let i=0;i<14;i++){
        const u=rng()-.5;
        path([[u*h,-2-rng()*5],[u*h+4,-2-rng()*4]],'#a2814c',.5);
      }
    });
  }
  function boat(x,z,k){
    translate(x,z,()=>{
      c.scale(k,k);
      path([[-8,-1],[9,-1],[5,2],[-5,2]],line,.64,russet);
      path([[0,0],[0,-16],[5,-15],[.3,-13]],line,.49,russet);
      path([[-1,-13],[-1,-2.5],[-7,-3]],line,.61,cream);
      path([[1,-11],[7,-2],[1,-2.5]],line,.47,'#efe0a9');
      path([[-12,3],[-4,3.4],[8,2.9],[13,3.5]],turquoise,.51);
    });
  }
  function roofTop(x,z,w,h,colour,tower=false){
    translate(x,z,()=>{
      const a=w*.5,r=-h-.58*w;
      path([[-a,0],[a+4,.8],[a+5,-h*.35],[a,-h]],'#64341b35',.4,'#66341d35');
      path([[-a,0],[a,0],[a,-h],[-a,-h]],line,.76,cream);
      path([[a,0],[a+.28*w,-.156*w],[a+.28*w,-h-.155*w],[a,-h]],line,.56,'#c78e52');
      path([[-a-1,-h],[-.1*w,r],[a*.67,r-.09*w],[a+.395*w,-h-.155*w],[a+.08*w,-h]],line,.67,colour);
      path([[-a-.71,-h],[-.1*w,r+.01],[a*.63,-h]],line,.48,colour);
      path([[-a,-h],[-.12*w,r+.74]],'#f5b56b',.47);
      path([[0,0],[0,-h*.6]],line,1.7);
      for(const s of [-1,1])disc(s*w*.268,-h*.581,.72,'#66321e');
      if(tower){
        c.translate(-.14*w,-h);
        path([[-2.46,0],[-2.46,-8],[2.46,-8],[2.46,1]],line,.68,cream);
        path([[-3.5,-8],[0,-14],[3.5,-8]],line,.68,turquoise);
        disc(0,-5,1.503,line);disc(0,-5,1,cream);
      }
    });
  }
  c.save();
  c.beginPath();c.roundRect(64,132,384,371,33);c.clip();
  c.translate(256,341);c.scale(1.333,1.453);
  const land=c.createRadialGradient(0,21,24,0,-6,149);
  land.addColorStop(0,'#eed795');land.addColorStop(.64,'#cebc75ad');land.addColorStop(1,'#ae8b442e');
  c.fillStyle=land;c.fillRect(-150,-160,300,310);
  for(let j=0;j<161;j++){
    const x=rng()*280-140,y=rng()*228-122,s=2+rng()*13;
    disc(x,y,s,j%3===0?'#faf3b627':'#847d3118');
  }
  for(const args of [[-122,-64,38],[-91,-81,41],[-52,-85,37],[-25,-74,52],[9,-72,63],[32,-73,39],[61,-71,47],
    [86,-59,42],[112,-52,39],[-135,-14,41],[132,48,44]])mountain(...args);
  for(const [x,y,w,n] of [[-93,-64,18,12],[55,-51,52,21],[-124,-19,14,14],[125,20,15,15],[-7,-46,27,11],[79,41,13,9]]){
    for(let k=0;k<n;k++)fir(x+w*(rng()*2-1),y+22*k/n,6+rng()*9);
  }
  const lake=[[-154,35],[-129,56],[-114,63],[-92,57],...lakeEdge,[81,53],[94,76],[119,68],[132,45],[153,39]];
  const sea=c.createLinearGradient(0,51,0,122);
  sea.addColorStop(0,'#477e79');sea.addColorStop(.22,'#76a19a');sea.addColorStop(.82,'#a7be9d');sea.addColorStop(1,'#dcd69c');
  path([...lake,[151,126],[-154,126]],turquoise,1,sea);
  for(let i=1;i<4;i++)path(lake.map(([u,v])=>[u,v+1.7*i]),i%2?'#f3e7b7a6':'#38655c88',.65);
  for(let i=0;i<163;i++){
    const x=rng()*283-142,y=79+rng()*34;
    path([[x,y],[x+2,y-.41],[x+5+rng()*5,y+.14]],i%3?'#3a6e67b5':cream,.48);
  }
  const river=[[-148,-20],[-77,-15],[-56,-11],[-13,-9],[5,-13],[22,-23],[38,-24],[59,-46]];
  for(const r of [river,[[0,-12],[1,3],[-3,17],[-1,28],[0,54]]]){
    path(r,turquoise,5.32);path(r,'#8cb5a1',2.77);
    path(r.map(([x,z])=>[x+1.23,z+.71]),'#ffeecc',.5);
  }
  for(const {from,to} of roads){
    const span=[[from.x,from.z],[to.x,to.z]];
    path(span,'#ad7843',2.84);path(span,'#ffedbb',1.61);
  }
  path([[street,-24],[street,57],[-27,56],[-7,45],[22,46],[44,66],[66,49]],'#ba8645',3.37);
  path([[street,-24],[street,57],[-27,56],[-7,45],[22,46],[44,66],[66,49]],cream,1.84);
  const track=[];
  for(let i=0;i<=154;i++){
    const {x,z}=railPose(lineLength*i/154);track.push([x,z]);
  }
  c.save();c.lineCap='butt';
  path(track,'#faf0b8',3.8);path(track,'#613924',2.02);path(track,'#f5d792',1.03);
  c.setLineDash([1.05,2.42]);path(track,line,3.01);
  c.restore();
  for(const {x,z} of stations)roofTop(x,z+4,14,7,'#822c26',true);
  for(let j=0;j<3;j++){
    const x=keep.x+(j-1)*9,z=keep.z+Math.abs(j-1)*5,h=j===1?24:11;
    roofTop(x,z,10,h,'#3b6777',true);
    path([[x-1,z-h-14],[x-1,z-h-22],[x+5,z-h-20],[x-.87,z-h-17]],line,.62,russet);
  }
  const sorted=houses.slice().sort((a,b)=>a.z-b.z);
  for(const {x,z,w,levels,seed} of sorted){
    roofTop(x,z+3,Math.min(9.4,w*.92),2.42+levels*1.42,roof[seed%roof.length]);
  }
  roofTop(22,29,8.32,16,'#3d6874',true);
  for(const z of streetLamps)for(const s of [-1,1]){
    disc(street+3*s,z,2.24,'#9b4e22');disc(street+3*s,z,1.53,'#ffcd57');
  }
  path([[street,57],[street,73]],line,3.26);
  for(const args of [[-98,86,.9],[38,101,1.16],[114,85,.92]])boat(...args);
  c.restore();
}
