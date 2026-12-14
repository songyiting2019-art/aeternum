import {PI,mat} from './atelier.js';
import {exhibit} from './trades.js';
import {drapes} from './look/cloth.js';
import {print} from './look/prints.js';

const walnut=0x583323,gold=0xdbab67,ivory=0xffdfb6;
const colours=[0xa94a32,0xd39a4b,0x2c5357,0x394553,0x77302f];
export function picture(b,c,i){
  b.box(0,0,0,1.521,1.152,.072,walnut,mat.wood,null,.021);
  b.box(0,0,.039,1.413,1.044,.047,gold,mat.brass);
  b.box(0,0,.069,1.354,.991,.029,ivory);
  if(mat.print)return print(b,0,0,.085,1.241,.862,i);
  b.box(0,0,.087,1.241,.862,.022,i%3===0?0x4d596f:0xd99863);
  b.oval(Math.sin(i*3.75)*.371,.18,.109,.122,.122,.01,0xffcf85,mat.plain,null,22);
  for(let k=-2;k<=2;k++){
    const x=k*.217,y=.169+.201*Math.sin(i*.172+k*1.672),z=.112+k*.001;
    b.face([[x-.184,-.243,z],[x+.184,-.243,z],[x,y,z]],k%2?0x454359:0x70617a,mat.plain);
  }
  b.box(0,-.279,.131,1.243,.302,.016,c);
  for(let k=0;k<3;k++)b.box(.291-k*.207,-.194-k*.056,.145,.312+k*.044,.009,.013,ivory);
  for(let k=0;k<7;k++){
    const x=-.526+k*.047,y=-.098+.121*Math.sin(k*3.6+i);
    b.face([[x-.056,-.355,.151],[x+.056,-.355,.151],[x,y,.151]],0x203339,mat.plain);
  }
}
function rosette(b,c,i){
  for(let k=0;k<8;k++){
    const a=k*PI/4,x=Math.sin(a),y=Math.cos(a);
    b.oval(x*.231,y*.231,.131,.067,.186,.035,k%2?gold:c,mat.wood,[0,0,-a]);
    b.oval(x*.477,y*.477,.114,.049,.049,.032,colours[(k+i)%5]);
  }
  b.oval(0,0,.166,.117,.117,.058,ivory,mat.porcelain??mat.plain);
  b.oval(0,0,.207,.066,.066,.031,gold,mat.brass);
}
function curtains(b,c,i){
  const top=.991;
  if(mat.weave)return drapes(b,0,top,.137,1.749,1.968,.509,i%2?c:colours[i%5]);
  b.cyl(0,top,.113,.023,.023,1.958,walnut,mat.wood,9,[0,0,PI/2]);
  for(const s of [-1,1]){
    b.oval(.979*s,top,.113,.064,.064,.064,gold,mat.brass);
    for(let k=-2;k<=2;k++){
      const x=(.763+k*.074)*s;
      b.cyl(x,top-.063,.113,.026,.026,.131,gold,mat.brass);
      b.cyl(x,top-.586,.125,.061,.028,1.067,k%2?c:colours[i%5],mat.plain,8,[0,0,-s*k*.031]);
      b.cyl(x,top-1.529,.114,.034,.077,.923,k%2?c:colours[i%5],mat.plain,8,[0,0,s*k*.041]);
    }
    b.box(.773*s,top-1.133,.19,.344,.089,.111,gold,mat.brass,null,.024);
  }
}
function wainscot(b,width,height,c,i){
  b.box(0,height*.5,.017,width,height,.064,c,mat.wood);
  const n=Math.ceil(width/.789),step=(width-.108)/n;
  for(let j=0;j<n;j++){
    const x=(j+.5-n/2)*step;
    b.box(x,height*.5,.051,step-.064,height-.156,.038,walnut,mat.wood,null,.014);
    b.box(x,height*.5,.071,step-.133,height-.234,.031,c,mat.wood);
    if(i%2)b.box(x,height*.5,.096,.067,.067,.018,gold,mat.brass,[0,0,PI/4]);
  }
  b.box(0,height,.066,width+.048,.094,.126,walnut,mat.wood);
  b.box(0,height+.047,.069,width,.019,.115,gold,mat.brass);
}
export function dressRoom(b,h,k,i,y,c,sideFurniture){
  const {w,d,stair,rooms}=h;
  const at=(x,v,z,a=0)=>b.at(x,y+v,z,a);
  const z=-d+.298;
  at(0,0,z);
  wainscot(b,w-.6,k?.506:.927,c,i);
  const pass=h.wing&&!k;
  if(pass){
    at(0,.789,z+.132);
    b.box(0,0,-.009,2.107,.099,.296,walnut,mat.wood,null,.022);
    b.box(0,.899,-.067,2.062,2.246,.058,c,mat.wood);
    b.box(0,2.031,-.01,2.166,.116,.283,walnut,mat.wood);
    if(mat.art){
      for(const s of [-1,1]){
        b.box(s*1.016,1.004,.003,.064,1.932,.134,walnut,mat.wood);
        b.box(s*1.016,1.004,.072,.014,1.928,.009,gold,mat.brass);
        for(const h of [.097,1.911])b.box(s*1.016,h,.012,.112,.115,.168,walnut,mat.wood);
      }
      b.box(0,2.107,-.015,2.234,.049,.344,c,mat.wood);
      for(const h of [0,2.03])b.box(0,h,.141,2.069,.022,.016,gold,mat.brass);
    }
    at(0,.865,z+.198);
    exhibit(b,rooms[k],c,i);
  }else if(!k&&!['fire','stars','map','toys','music','bread','net','light','ship','art','hat','sail','tailor'].includes(rooms[k])){
    at(-stair.sign*.175,3.439,z+.04);
    if(i%3===0)rosette(b,c,i);
    else picture(b,c,i);
  }
  for(const s of [-1,1]){
    if(k||h.wing!==s){
      at(s*(w*.5-.307),0,-d*.5,-s*PI/2);
      wainscot(b,d-.654,k?.488:.898,c,i+1);
    }
    if(k){
      at(s*w*.239,1.472,z+.083);
      curtains(b,c,i);
    }
    if(!k&&h.wing!==s&&!['shelf','hearth'].includes(sideFurniture(s))){
      at(s*(w*.5-.323),2.457,-d*.5,-s*PI/2);
      if(i%3===1||s*stair.sign===1)rosette(b,c,i);
      else picture(b,c,i);
    }
    if(!k){
      at(s*w*.303,2.023,-.367,PI);
      curtains(b,c,(i+2)%5);
    }
  }
}
