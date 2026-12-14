import {T,PI,mat} from '../atelier.js';
import {railPose,deckHalf} from '../rail-line.js';
import {stone,block,flag,ashlar,dressed,limestone} from '../cutstone.js';

const iron=0x2b4146,gold=0xc08c43,slate=0x38505b;
const warm=new T.Color(1.79,.841,.265);

// Each section follows the same transform as the deck. Posts rise
// vertically while the long rails follow both the curve and the grade.
export function parapets(b,{start,end,piers},sweep){
  const length=end-start,n=(piers.length-1)*7;
  const sections=Array.from({length:n+1},(_,i)=>railPose(start+length*i/n));
  for(const side of [-1,1]){
    const edge=side*(deckHalf-.105);
    const rail=(y,w,h,c,m)=>sweep(b,sections,[[edge-w,y],[edge-w,y+h],[edge+w,y+h],[edge+w,y]],c,m);
    rail(-.348,.155,.137,flag,dressed());
    rail(.496,.057,.075,iron,mat.brass);
    b.nearby(()=>rail(.058,.033,.052,iron,mat.brass),1);
    for(const [i,p] of sections.entries()){
      b.at(p.x,p.y,p.z,p.yaw);
      const strong=i%7===0,dim=strong?.178:.087;
      b.box(0,.146,edge,dim,.881,dim,iron,mat.brass);
      if(strong){
        b.box(0,-.147,edge,.277,.291,.247,iron,mat.brass);
        b.box(0,.585,edge,.221,.103,.212,gold,mat.brass);
        b.cyl(0,.697,edge,.044,.138,.14,iron,mat.brass,6);
        b.box(0,-.892,side*2.375,.624,.76,.269,ashlar,dressed());
        b.box(0,-1.157,side*2.298,.593,.535,.353,flag,dressed(),[-.5*side,0,0]);
      }else b.nearby(()=>b.box(0,.446,edge,.112,.08,.112,gold,mat.brass));
    }
    b.at();
    // Buttresses with inclined shoulders and a small inset enamel boss.
    for(const s of piers.slice(1,-1)){
      const p=railPose(s);
      b.at(p.x,p.y,p.z,p.yaw);
      const end=side*2.197,nose=side*2.859,top=-7.32;
      const wedge=[[-.868,end],[.868,end],[.447,nose],[-.447,nose]];
      const cap=(_,z)=>top-(Math.abs(z)-2.198)*1.06;
      stone(b,wedge,1.38-p.y,(_,z)=>cap(0,z)-.294,0xa07b62);
      stone(b,wedge,(_,z)=>cap(0,z)-.295,cap,flag,dressed());
      for(const [y,w,h] of [[-5.867,1.549,.247],[-2.11,1.624,.214]]){
        b.box(0,y,side*2.266,w,h,.307,flag,dressed());
      }
      b.box(0,-4.015,side*2.228,1.317,3.641,.205,0xb89b81,mat.stone);
      for(const [d,r,c,m] of [[2.33,.764,flag,dressed()],[2.42,.619,slate,mat.brass],[2.49,.518,gold,mat.brass],
        [2.546,.422,iron,mat.brass]]){
        b.cyl(0,-3.533,side*d,r,r,.125,c,m,12,[PI/2,0,0]);
      }
      for(const a of [0,PI*.25])b.box(0,-3.533,side*2.617,.367,.367,.051,gold,mat.brass,[0,0,a]);
      b.at();
    }
  }
}

function lantern(b,x,y,z,r){
  b.cyl(x,y,z,.861*r,.698*r,r*2.324,warm,mat.lit,6);
  for(const h of [-1,1])b.cyl(x,y+h*1.174*r,z,r*1.038,r*1.068,.373*r,gold,mat.brass,6);
  b.cyl(x,y+r*1.742,z,r*.21,r*1.37,.848*r,iron,mat.brass,6);
  b.cyl(x,y-r*1.583,z,r*.811,r*.32,.55*r,iron,mat.brass,6);
  b.nearby(()=>{
    for(let i=0;i<6;i++){
      const a=i*PI/3;
      b.box(x+.787*r*Math.cos(a),y,z+.787*r*Math.sin(a),r*.139,r*2.35,.139*r,iron,mat.brass);
    }
  });
}

// The cutting has a dressed portal only on the face exposed to daylight.
export function portalLights(b,sign){
  for(const s of [-1,1]){
    const x=4.819*s;
    block(b,x,3.76,sign*.689,.901,7.43,.61,0xb39b7e,.023,mat.stone);
    for(const [y,h,w,d] of [[.365,1.39,1.131,.952],[1.135,.231,1.174,1.117],
      [3.151,.221,1.032,.876],[6.927,.239,1.093,.858],[7.757,.704,1.073,1.214],[8.176,.237,1.261,1.357]]){
      block(b,x,y,.646*sign,w,h,d,flag);
    }
    b.box(x,4.411,sign*1.004,.538,.966,.086,iron,mat.brass);
    b.box(x,4.972,sign*1.241,.098,.089,.724,iron,mat.brass);
    lantern(b,x,4.421,sign*1.553,.237);
  }
  for(const [y,w,h,d,c] of [[6.977,10.674,.148,1.725,ashlar],[7.238,11.266,.243,1.861,limestone],
    [7.816,11.361,.158,2.105,ashlar],[8.072,2.754,.409,1.936,flag],[8.341,3.048,.193,2.179,limestone]]){
    block(b,0,y,0,w,h,d,c);
  }
  b.box(0,7.492,1.037*sign,2.339,.972,.152,slate,mat.brass);
  for(const h of [-.408,.408])b.box(0,7.493+h,sign*1.124,2.199,.059,.045,gold,mat.brass);
  for(const x of [-.871,-.559,0,.559,.871]){
    const size=!x?.421:Math.abs(x)<.7?.194:.096;
    b.box(x,7.481,sign*1.132,size,size,.051,gold,mat.brass,[0,0,PI*.25]);
  }
}

export function tunnelFrames(b,start,end){
  const n=Math.ceil((end-start)/9);
  for(let j=1;j<n;j++){
    const p=railPose(start+(end-start)*j/n);
    b.at(p.x,p.y,p.z,p.yaw-PI/2);
    for(const side of [-1,1]){
      b.box(side*3.223,1.479,0,.273,3.67,.46,0x957965,mat.inner);
      b.box(side*3.171,3.176,0,.38,.273,.612,flag,dressed());
      b.box(side*3.048,2.488,0,.184,.294,.202,iron,mat.brass);
      lantern(b,side*2.917,2.709,0,.152);
    }
    for(let k=0;k<12;k++){
      const a=(k+.5)*PI/12;
      b.box(Math.cos(a)*3.195,3.184+Math.sin(a)*3.195,0,.266,.852,.465,0x957965,mat.inner,[0,0,a]);
    }
    b.at();
  }
}
