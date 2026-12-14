// A clockwork counterpart to the express. The centre light of the first
// carriage matches the cab window on the viaduct, down to the split fanlight.
import {T,PI,TAU,Batch,mat} from '../atelier.js';
import {gold,light,bronze,steel,black,wine,vermilion,oxblood,face,along,spin,screw} from './clock-metal.js';

const lamp=new T.Color(3.25,1.56,.512),wood=0x502a21,teal=0x124345;
const sides=[-1,1];

// Colour the two edges independently. Round the cloth around the tie-back,
// so that the leading fold stands proud of the lining in a raking view.
function fabric(b,quad,tintA,tintB){
  b.face(quad,tintA,mat.lit);
  const c=b.buffer(mat.lit).c;
  for(const k of [c.length-9,c.length-6])tintB.toArray(c,k);
}
function drapes(b,s){
  const pleat=t=>.5-.5*Math.cos(t*PI*5);
  const at=(j,t)=>{
    const [y,w]=[[145.5,5.6],[166,2.7],[198.8,10.25]][j];
    return [s*(29.6-w*t),y,91.1+pleat(t)*(j===1?.56:1.44)];
  };
  const shade=t=>new T.Color(1.09,.322,.117).multiplyScalar(.49+.32*pleat(t)+.12*t);
  for(let k=0;k<12;k++){
    const a=k/12,d=(k+1)/12;
    for(let j=0;j<2;j++){
      const points=[at(j,a),at(j,d),at(j+1,d),at(j+1,a)];
      fabric(b,s===1?points.reverse():points,shade(a),shade(d));
    }
  }
}
function windowLight(b,f){
  const {metal:m,lacquer:l}=f;
  const bar=(x,y,z,w,h,d,c,material=m)=>b.box(x,y,z,w,h,d,c,material,null,.47);
  // A warm source behind the drawn curtains. The transom is slightly
  // darker at its head. The colour stays in linear space until grading.
  const rows=[[145,1.91,.88,.33],[166,2.41,1.23,.498],[191,2.12,1.1,.43],[214,2.23,1.16,.43]];
  for(let j=0;j<rows.length-1;j++){
    const [a,...ca]=rows[j],[d,...cd]=rows[j+1];
    fabric(b,[[-30,a,90.8],[-30,d,90.8],[30,d,90.8],[30,a,90.8]].reverse(),
      new T.Color(...ca),new T.Color(...cd));
  }
  for(const s of sides){
    drapes(b,s);
    bar(s*27.9,166,92.4,3.7,1.4,1,bronze);
    bar(s*31.3,179.5,92.1,4.8,73,6.4,wood,l);
    bar(s*33.6,180,95.5,1.55,73,1.8,gold);
    bar(s*29.18,179.5,94,.94,69.5,1.37,bronze);
  }
  bar(0,214.3,92.1,63.5,4.2,6.4,wood,l);
  bar(0,216.8,95.6,69.1,1.41,1.82,gold);
  bar(0,205.83,93.2,2.48,13.28,3.95,wood,l);
  bar(0,198.11,93.3,59,3.26,4.1,wood,l);
  bar(0,199.58,95.24,58.9,.49,.62,bronze);
  bar(0,144.7,94.6,68,4.8,10,bronze);
  bar(0,146.43,94.9,70,1.43,11,light);
  for(const s of sides)screw(b,m,31.5*s,214.39,95.48,1.23,s*.52);
}

// Inset crimson panels with the same diamond seal as the mountain train.
function cartouche(b,f){
  const {metal:m,lacquer:l}=f;
  b.box(0,122,91.65,73.5,30,5,oxblood,l,null,1.5);
  b.box(0,122,94.17,68,24.2,2.2,vermilion,l,null,.99);
  for(const s of sides){
    b.box(0,122+s*10.4,95.42,63,.94,.7,gold,m);
    b.box(31.5*s,122,95.42,.85,21,.7,gold,m);
    b.box(s*19.6,122,95.9,19.5,1.48,1.4,gold,m,null,.34);
    b.box(s*29.2,122,96,3,3,1.3,gold,m,[0,0,PI/4],.4);
  }
  b.cyl(0,122,96.55,9.6,10.4,3.1,gold,m,24,face);
  b.cyl(0,122,98.21,7.5,8,1.4,teal,l,24,face);
  b.box(0,122,99.3,7.1,7.1,1.54,light,m,[0,0,PI/4],.55);
}

function canopy(b,f,x,w){
  const m=f.metal;
  // Elliptical, folded sheet roof with a rolled drip rail at either side.
  const roof=(u,width,ry,rz,c)=>{
    const g=new T.CylinderGeometry(1,1,width,22,1,false,-PI/2,PI);
    g.scale(rz,1,ry).rotateX(-PI/2).rotateY(PI/2);
    b.part(g,m,c,u,231,0);
  };
  b.box(x,228,0,w,8,194,black,m,null,2);
  roof(x,w,27,97,steel);
  for(const s of sides){
    b.box(x,226,s*97,w,4,4,gold,m,null,1.2);
    b.box(x,231,s*97,w+1,4.4,5.1,black,m,null,1.4);
    roof(x+s*(w*.5-3),4.5,28.4,98,bronze);
  }
  for(let i=-1;i<=1;i++){
    const u=x+i*w*.286;
    if(w>170&&i!==0)roof(x+i*w*.145,2.5,28.6,98,black);
    b.cyl(u,259,0,9,11,6,black,m,18);
    b.cyl(u,264,0,6.7,7.6,5,bronze,m,16);
    b.cyl(u,267,0,6.8,12,4,gold,m,20);
  }
}

function cabin(b,f,x,w,engine){
  const {metal:m,lacquer:l}=f;
  b.box(x,160,0,w,131,180,wine,l,null,4.5);
  for(const s of sides){
    b.at(x,0,0,s<0?PI:0);
    for(const j of engine?[0]:[-1,0,1]){
      b.at(x+s*j*93,0,0,s<0?PI:0);
      const base=b.basis.clone();
      b.basis.multiply(new T.Matrix4().makeScale(1,1.048,1).setPosition(0,-7.54,0));
      windowLight(b,f);
      b.basis.copy(base);
      cartouche(b,f);
    }
    b.at(x,0,0,s<0?PI:0);
    for(const y of [103,141,222])b.box(0,y,91,w-5,2.81,4,gold,m,null,.84);
    for(const d of sides){
      const u=d*(w*.5-7);
      b.box(u,162.5,90,7,125,6,oxblood,l,null,1);
      b.box(u,162.5,93.5,2.1,125,2.7,gold,m,null,.66);
      for(const y of [108,218])screw(b,m,u,y,95.1,1.98,u*.319);
      if(!engine){
        b.box(d*46.5,162.5,90.4,4.5,117,4,wood,l,null,1);
        b.box(d*46.5,181,93,1.86,77,1.7,gold,m,null,.48);
        for(const u of [144,217])b.box(d*46.5,u,93,4,3,2.2,bronze,m,null,.47);
        b.box(d*46.5,122,93,6,6,2,gold,m,[0,0,PI/4],.6);
      }
    }
    if(engine&&s>0)continue;
    b.at(x+s*w/2,0,0,s*PI/2);
    b.box(0,161,1,77,127,5,oxblood,l,null,2);
    b.box(0,161,4,65,119,3.5,wine,l,null,1);
    b.box(0,181,6,46,53,1.34,0xffca76,mat.lit);
    for(const k of sides){
      b.box(k*30,161,6.7,1.8,115,1.8,gold,m);
      b.box(0,181+k*26,7,48,2,1.8,gold,m);
    }
    b.box(0,194,7,48,2.1,2,wood,l);
    screw(b,m,21,143,7,3,.51);
  }
  b.at();canopy(b,f,x,w+19);
}

function locomotive(b,f){
  const {metal:m,lacquer:l}=f;
  cabin(b,f,-99,101,true);
  const disc=(x,r,w,c,material=m)=>b.cyl(x,157,0,r,r,w,c,material,48,along);
  disc(44,60.5,186,vermilion,l);
  disc(126,61,33,black);
  for(const u of [-40,31,108,141]){
    spin(b,m,gold,u,157,0,[[-4,60],[-3,62.6],[-1.8,63.2],[1.8,63.2],[3,62.6],[4,60]],48,along);
  }
  for(const s of sides){
    b.cyl(41,164,s*66,2.3,2.3,181,gold,m,10,along);
    for(const x of [-32,40,100])b.cyl(x,164,s*62,2.4,2.7,9,bronze,m,8,face);
    b.cyl(36,111,s*67,3.2,3.2,171,bronze,m,10,along);
    b.cyl(150,107,s*63,10,11,12,gold,m,20,along);
    b.oval(157,107,s*63,4.5,8.4,8.4,lamp,mat.lit,null,16);
  }
  disc(144,53,6,steel);
  disc(148,47,5,black);
  for(let k=0;k<12;k++)screwOnBoiler(b,m,k);
  disc(152,22,9,bronze);disc(158,18,7,light);
  b.oval(161,157,0,9,15,15,lamp,mat.lit,null,24);
  // Turned brass steam dome, relief valve and a hollow flared stack.
  spin(b,m,gold,3,210,0,[[0,24],[8,23],[10,19],[24,17],[30,14],[34,8],[35,0]],32,null);
  b.cyl(3,222,0,19,20,3,bronze,m,28);
  b.cyl(-29,228,0,5,7,24,gold,m,16);
  b.cyl(-29,242,0,4.8,10,6,light,m,16);
  spin(b,m,black,94,208,0,[[0,29],[10,29],[14,24],[18,21],[62,25],[70,31],[79,32],
    [82,31],[82,23],[78,21],[49,19],[49,0]],36,null);
  for(const [h,r] of [[221,27],[268,26],[280,32]])
    b.cyl(94,h,0,r,r+1,4,gold,m,36,null,true);
  for(let k=0;k<16;k++){
    const a=k*TAU/16;
    b.oval(94+Math.cos(a)*32,285,Math.sin(a)*32,1.55,1.55,1.55,gold,m);
  }
}
function screwOnBoiler(b,m,k){
  const a=k*TAU/12;
  b.cyl(151,157+41*Math.sin(a),41*Math.cos(a),2.1,2.3,2.34,gold,m,6,along);
}

export function body(parent,f,engine){
  const {metal:m,lacquer:l}=f,b=new Batch();
  b.box(0,69,0,303,44,engine?80:103,black,m,null,4);
  b.box(0,85,0,313,22,engine?80:175,oxblood,l,null,3);
  b.box(0,96,0,316,6,186,gold,m,null,1.7);
  for(const s of sides){
    b.at(0,0,0,s<0?PI:0);
    const y=engine?88:83;
    b.box(0,y,87,304,engine?9:14,5,wine,l,null,1);
    b.box(0,y-2,90,272,1.6,2,bronze,m,null,.59);
    for(let j=-4;j<=4;j++)screw(b,m,j*35,y+2,90,1.81,j*.9);
    b.at();
    b.box(153*s,70,0,12,34,165,vermilion,l,null,2.4);
    for(const k of sides){
      b.cyl(161*s,68,k*52,7,8,11,bronze,m,16,along);
      b.cyl(168*s,68,k*52,10,10,4,steel,m,18,along);
    }
    b.cyl(161*s,62,0,9,9,17,black,m,12);
    if(engine&&s>0)continue;
    // A short veranda above each drawbar. Return the brass rails at
    // the side of the doorway, clear of the next roof on tight bends.
    b.box(174*s,95,0,35,5.8,123,black,m,null,1.3);
    b.box(191*s,96,0,2.8,4.3,123,gold,m,null,.7);
    for(const k of sides){
      b.box(174*s,82,k*59,26,4,18,bronze,m,null,.8);
      b.cyl(182*s,113,k*56,1.9,2.5,60,gold,m,10);
      b.cyl(182*s,99,k*56,4.3,4.6,7,steel,m,12);
      b.cyl(165*s,141,k*56,2.1,2.1,35,gold,m,10,along);
      b.oval(182*s,141,k*56,3.4,3.4,3.4,light,m,null,10);
    }
  }
  mat.art.footshade(b,0,-14,0,445,231);
  if(engine)locomotive(b,f);
  else cabin(b,f,0,302,false);
  return b.build(parent,false);
}
