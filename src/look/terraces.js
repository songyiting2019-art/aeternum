import {mat,random,TAU} from '../atelier.js';
import {keep} from '../layout.js';
import {block,flag,limestone,tints} from '../cutstone.js';
import {turned} from './carving.js';

const slate=0x375062,oak=0x534029;

// Low flanking walls continue the parapet into the hillside. Their courses
// step down to follow the lip of the valley, leaving the windows clear.
export function battlements(b){
  for(const side of [-1,1]){
    const front=-3.41,axis=-10+side*16.33;
    b.box(-10+12*side,4.315,front,8.592,5.76,.976,0xb49c81,mat.stone);
    b.box(axis,4.319,front-2.7,.984,5.75,5.4,flag,mat.stone);
    for(const [dy,depth,c] of [[6.17,1.146,flag],[6.36,1.255,limestone],[7.18,1.11,flag]]){
      block(b,-10+12*side,dy,front,8.79,.19,depth,c);
    }
    for(let j=0;j<6;j++){
      const x=-10+side*(8.723+1.354*j);
      block(b,x,7.575,front,.756,.736,.929,flag,.025,mat.stone);
      block(b,x,7.982,front,.814,.135,1.059,tints[j%5],.023);
      if(j%2)continue;
      block(b,x,5.309,front+.508,.49,2.061,.484,flag);
      block(b,x,6.018,front+.564,.641,.313,.635,limestone);
    }
    // A rounded lookout at the turn, with narrow, inset arrow lights.
    b.cyl(axis,5.024,front,1.424,1.838,6.867,0xceba99,mat.stone,24);
    turned(b,axis,8.423,front,[[-.543,1.419],[-.413,1.546],[-.31,1.54],[-.133,1.64],
      [-.07,1.704],[.045,1.69],[.105,1.552]],limestone,mat.dressed,24);
    b.cyl(axis,8.469,front,1.58,1.591,.103,flag,mat.dressed,24);
    for(let j=0;j<9;j++){
      const a=TAU*j/9,u=Math.sin(a),v=Math.cos(a);
      b.box(axis+1.269*u,8.85,front+1.269*v,.609,.742,.536,tints[j%5],mat.dressed,[0,a,0]);
      b.box(axis+1.269*u,9.239,front+1.269*v,.68,.113,.627,limestone,mat.dressed,[0,a,0]);
      if(v<0)continue;
      b.box(axis+1.523*u,6.831,front+1.523*v,.154,1.191,.106,slate,mat.wood,[-.061,a,0]);
    }
    // Hang the trough over the outside face of the parapet. Keep
    // even the tallest flower heads clear of the turn onto the court.
    const x=-10+side*4.953;
    block(b,x,7.063,-2.563,4.048,.699,.671,0xcdb492,.021,mat.stone);
    block(b,x,7.447,-2.563,4.226,.173,.792,limestone,.028);
    for(const u of [-1.57,0,1.57])block(b,x+u,6.522,-2.633,.364,.596,.724,flag);
    b.box(x,7.521,-2.563,3.978,.094,.596,oak,mat.wood);
    b.at(keep.x+x,keep.y,keep.z-2.58);
    for(const z of [-.125,.148])mat.art.plants.box(b,0,7.451,z,3.919);
    b.at();
  }
}

// These sites are on the private bank below the castellated wall, outside
// the public footpath. Reuse the town's rock and botanical instances.
export function bankGarden(land,stone,plants){
  const rng=random(913258);
  for(const s of [-1,1]){
    const corner=keep.x-10+s*16.33;
    for(let j=0;j<13;j++){
      const x=keep.x-10+s*(8.21+6.41*rng());
      plants.trail(x,keep.y+7.197,keep.z-2.836,.64+rng()*1.253,.62*rng()-.31);
    }
    for(let j=0;j<92;j++){
      const x=keep.x-10+s*(4.26+16.42*rng()),z=-22.62+5.52*rng();
      const y=land(x,z);
      if(y<.24||Math.hypot(x-corner,z+24.41)<1.83)continue;
      const size=(.298+.703*rng())*(j%6?1:1.72);
      stone(x,y-size*.25,z,size,size*(.718+.985*rng()),size*.762);
      if(j%2)plants.verge(x,y-.086,z-.39,size*1.36,rng());
    }
  }
}

export function terraceTrees(grove,land){
  const rng=random(19435);
  for(const s of [-1,1]){
    for(const [u,z,h] of [[10.5,-27.1,3.9],[12.8,-26.6,5.73],[14.4,-27.8,3.55],
      [18.7,-26.7,6.4],[20.2,-28,9.1],[21.5,-29.3,5.73],[22.8,-27.9,4.64],[11,-21.2,3.67],
      [7.1,-22.1,2.96],[14.7,-22.7,3.71],[19.43,-21.9,5.7]]){
      const x=keep.x-10+u*s;
      const y=land(x,z);
      if(grove.some(t=>(x-t.x)**2+(z-t.z)**2<(.18*(h+t.h)+.31)**2))continue;
      const tint=[0x365a37,0x19524a,0x76853d,0xaf6130,0x457033][Math.floor(rng()*5)];
      grove.push({x,y,z,h:h*(.83+.341*rng()),tint,angle:rng()*TAU});
    }
  }
}
