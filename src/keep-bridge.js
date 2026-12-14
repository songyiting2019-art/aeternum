import {PI,mat,clamp} from './atelier.js';
import {curb,keep} from './layout.js';
import {stone,rect,course,block,dressed,ashlar,flag,tints,limestone} from './cutstone.js';
import {pier} from './ironwork.js';
import {vault} from './vault.js';

export const floorY=z=>6.5-.12*clamp(z+3,0,24);
const end=-3,begin=21,half=2.61,sill=6.5;
const supports=[-3,3,9,15,21];
const court=7.96;

function arcade(b){
  const top=x=>floorY(x)-.314;
  const radius=4.102;
  for(const x of [4.2,13.8]){
    vault(b,{x,z:0,half:radius,width:5.02,spring:-.19,rise:2.891,cap:top,depth:.484,count:23});
  }
  for(const [a,c] of [[end,4.2-radius],[4.2+radius,13.8-radius],[13.8+radius,begin]]){
    stone(b,rect(a,c,-2.51,2.51),-keep.y-1.43,top,0xad947b);
    for(const s of [-1,1]){
      const at=(a+c)*.5;
      block(b,at,-.369,2.511*s,c-a+.18,.416,.344,flag,.025);
      block(b,at,-keep.y+.183,2.511*s,c-a+.22,.619,.499,ashlar,.025,mat.stone);
    }
  }
  // Cutwaters at both ends of the shared pier. Their tips face up and
  // downstream and the upper shoulders slope back into the arch spring.
  for(const s of [-1,1]){
    const nose=[[8.33,2.49*s],[9.67,2.49*s],[9,3.27*s]];
    stone(b,nose,-keep.y-1.28,-1.03,0x90735e);
    stone(b,nose,-1.03,(x,z)=>-.342-(Math.abs(z)-2.49)*.68,flag,dressed(),.025);
  }
}

function parapet(b,edge,slope){
  const at=h=>slope?(x=>floorY(x)+h):floorY(edge[0][0])+h;
  course(b,edge,-.203,.203,at(-.063),at(.824),0xb79e81);
  course(b,edge,-.244,.244,at(-.084),at(.114),0x937861,dressed());
  course(b,edge,-.217,.217,at(.716),at(.806),ashlar,dressed());
  course(b,edge,-.27,.27,at(.798),at(.953),tints,dressed(),
    {length:.787,bevel:.017,joint:.01});
}

function courtPaving(b){
  stone(b,rect(-10.15,-2.8,-court,court),-2.46,sill-.043,ashlar);
  const len=7.35/9;
  for(let row=0;row<9;row++){
    const shift=row%2*.5,step=2*court/13;
    for(let i=0;i<13+shift;i++){
      const z0=Math.max(0,i-shift)*step-court,z1=Math.min(13,i-shift+1)*step-court;
      block(b,-10.15+len*(row+.5),sill-.06,(z0+z1)/2,len-.006,.12,z1-z0-.007,
        tints[(i+3*row)%5],.009);
    }
  }
  for(const side of [-1,1]){
    const v=side*(court-.282);
    // Keep both returns on the court side of the last pair of lamps.
    parapet(b,[[-3.071,side*2.335],[-3.071,v],[-9.92,v]],false);
    pier(b,-3.071,sill,v,.613,1.14);
  }
}

export function keepBridge(b,parent,lamp){
  // X of the vault runs along the bridge. The world transform is applied
  // once; the longitudinal section exactly meets the street and court.
  b.at(-10,0,0,-PI/2);
  arcade(b);
  stone(b,rect(end,begin,-half,half),x=>floorY(x)-.314,floorY,0xc6aa89);
  const approach=[[begin,half],[22.51,half],[25.4,4.274],[27,curb]];
  for(let i=1;i<approach.length;i++){
    const [x,w]=approach[i-1],[u,v]=approach[i];
    const shape=[[x,-w],[u,-v],[u,v],[x,w]];
    stone(b,shape,-2.11,floorY(begin)-.149,ashlar);
    stone(b,shape,floorY(begin)-.149,floorY(begin),mat.art?0xb2a492:0xc0ad97,mat.paving??mat.stone);
  }
  courtPaving(b);
  for(const side of [-1,1]){
    const q=side*2.335;
    parapet(b,[[end,q],[begin,q]],true);
    parapet(b,approach.map(([x,w])=>[x,side*(w-.275)]),false);
    for(const x of supports)pier(b,x,floorY(x)-.045,q,.66,1.274);
    pier(b,26.782,floorY(begin),side*(curb-.325),.542,1.081);
    course(b,[[end,side*half],[begin,side*half]],-.075,.075,x=>floorY(x)-.434,x=>floorY(x)-.212,limestone,dressed());
  }
  for(const x of [end,begin]){
    for(let k=-2;k<=2;k++)block(b,x,floorY(x)-.049,k*.821,.41,.118,.813,flag,.013);
  }
  b.at();
  for(const side of [-1,1])for(const x of supports)
    lamp(b,parent,-10+side*2.335,floorY(x)+1.229,x,.866);
}
