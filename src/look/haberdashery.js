import {T,PI,TAU,V,mat} from '../atelier.js';
import {turned} from './carving.js';
const oak=0x965537,mahogany=0x4a2421,pin=0xe5a64b,ivory=0xffe5b0,berry=0x9e1e2b,velvet=0x242537;

function ribbon(b,x,y,z,w,c){
  for(const s of [-1,1]){
    b.oval(x+s*w*.389,y,z,w*.322,w*.263,w*.156,c,mat.plain,[0,0,s*.31],10);
    b.oval(x+s*w*.319,y-w*.404,z-w*.133,w*.128,w*.418,w*.074,c,mat.plain,[0,0,s*.568]);
  }
  b.oval(x,y,z+.009,w*.214,w*.207,w*.169,c,mat.plain);
  b.oval(x,y,z+.167*w,w*.085,w*.085,w*.062,pin,mat.brass);
}
export function teddy(b,x,y,z,c){
  ribbon(b,x,y+.417,z+.199,.21,berry);
  b.oval(x,y+.195,z+.154,.146,.158,.028,ivory,mat.plain);
  for(const s of [-1,1]){
    b.oval(x+.186*s,y+.789,z+.051,.073,.068,.036,0xe8966f,mat.plain);
    b.oval(x+.15*s,y+.111,z+.253,.069,.071,.026,0xdd9775,mat.plain);
    b.oval(x+.08*s,y+.678,z+.211,.007,.007,.006,ivory,mat.lit);
    b.beam(new V(x,y+.536,z+.277),new V(x+.041*s,y+.553,z+.275),.006,mahogany,mat.wood,5);
    for(let i=-1;i<=1;i++)b.oval(x+.15*s+.052*i,y+.176-.015*Math.abs(i),z+.246,.019,.022,.014,c,mat.plain);
  }
  b.box(x,y+.557,z+.278,.009,.041,.008,mahogany);
}
function dress(b,c){
  // Narrow ribs join the waist, feather out at the hem and meet
  // the piped edge. All rows use the same circumference samples.
  const trim=[[.293,.504],[.322,.501],[.349,.486],[.387,.471],[.463,.445],[.626,.394],
    [.851,.257],[.932,.256],[1.183,.356],[1.246,.362],[1.341,.399],[1.402,.164],[1.433,.111]];
  const at=(i,j)=>{
    const [h,r]=trim[i],a=TAU*j/48,t=Math.max(0,.867-h);
    const k=r+.069*t*Math.cos(12*a);
    return [k*Math.sin(a),h+.024*t*Math.sin(6*a),k*Math.cos(a)*(.607+t*.463)];
  };
  for(let i=1;i<trim.length;i++)for(let j=0;j<48;j++){
    const edge=[at(i-1,j),at(i-1,j+1),at(i,j+1),at(i,j)];
    const tint=i===1||i===3||i===7?pin:i>=11?ivory:i>7?0x8b2831:c;
    b.face(edge,tint,mat.weave,[[-1,0],[-.85,0],[-.85,1],[-1,1]]);
  }
  b.cyl(0,1.475,0,.115,.118,.118,oak,mat.wood);
  b.cyl(0,1.529,0,.094,.129,.045,pin,mat.brass);
  b.oval(0,1.575,0,.064,.071,.061,pin,mat.brass);
  for(const s of [-1,1]){
    b.oval(s*.299,1.245,0,.125,.141,.171,0x862833,mat.plain,[0,0,s*.311],16);
    b.oval(s*.119,1.316,.211,.159,.058,.027,ivory,mat.plain,[0,0,s*.32],12);
  }
  for(let i=0;i<4;i++)b.oval(0,.972+i*.072,.175+.017*i,.016,.016,.014,pin,mat.brass);
  ribbon(b,.117,.891,.151,.159,ivory);
}
function hat(b,x,y,short,c){
  const crown=short?c:velvet,lace=short?ivory:berry;
  const h=short?.313:.427;
  turned(b,x,y,0,[[-.021,0],[-.024,.35],[.004,.446],[.028,.448],[.041,.403],
    [.054,.263],[.083,.262],[h-.107,.239],[h-.044,short?.204:.258],[h,.17],[h,0]],
    crown,mat.plain,24);
  for(const [u,w,t,tint] of [[.021,.45,.012,pin],[.118,.264,.109,lace],[.168,.266,.012,pin],[.073,.267,.012,pin]])
    b.cyl(x,y+u,0,w,w,t,tint,mat.plain,24,null,true);
  const s=Math.sign(x);
  b.beam(new V(x+s*.156,y+.114,.211),new V(x+s*.401,y+.489,.109),.009,pin,mat.brass,6);
  for(let k=0;k<7;k++){
    const w=.023+.045*Math.sin(PI*k/7);
    b.oval(x+s*(.221+.028*k),y+.23+k*.044,.186-.012*k,w,.077,.025,k%2?0x286666:0x3c8a75,mat.plain,[0,0,-s*.71]);
  }
  ribbon(b,x+s*.135,y+.14,.246,.152,short?berry:0xe48e42);
}
export function tailor(b,job,c){
  for(const i of job==='tailor'?[0]:[-1,1]){
    const x=i*.458,h=i?1.168-i*.199:.682;
    turned(b,x,0,0,[[0,.243],[.044,.245],[.061,.203],[.096,.171],[.134,.091],[.179,.119],
      [.234,.072],[.315,.035],[h-.169,.039],[h-.109,.087],[h,.097]],mahogany,mat.wood,14);
    b.cyl(x,.063,0,.217,.22,.025,pin,mat.brass,14);
    if(!i)dress(b,c);
    else hat(b,x,h,i>0,c);
  }
}

const hoop=new T.TorusGeometry(1,.058,6,36);
export function cheval(b,c){
  const y=1.794;
  for(const s of [-1,1]){
    const x=s*.532;
    turned(b,x,.837,0,[[0,.069],[.056,.076],[.118,.049],[.199,.029],
      [.824,.033],[.867,.051],[.971,.059],[1.022,.026]],mahogany,mat.wood,10);
    b.oval(x,1.887,0,.049,.064,.049,pin,mat.brass);
    b.cyl(x,1.77,.007,.024,.024,.131,pin,mat.brass,10,[0,0,PI/2]);
  }
  b.oval(0,y,0,.519,.839,.053,mahogany,mat.wood,null,32);
  b.part(hoop,mat.wood,oak,0,y,.043,.492,.822,.62);
  b.part(hoop,mat.brass,pin,0,y,.074,.473,.79,.35);
  // Convex bands of silvering in an ellipse, with two narrow streaks
  // of window light. No additional reflection camera inside the house.
  const end=(t,s)=>{
    const u=s*Math.sqrt(Math.max(0,1-t*t));
    return [.46*(.79*u-.613*t),y+.768*(.613*u+.79*t),.081];
  };
  const stops=[-1,-.97,-.886,-.72,-.46,-.22,.11,.234,.308,.343,.447,.669,.823,.939,.984,1];
  for(let k=1;k<stops.length;k++){
    const a=stops[k-1],d=stops[k],light=k===8||k===10;
    const corner=[end(a,-1),end(a,1),end(d,1),end(d,-1)];
    if(a===-1)corner.shift();
    if(d===1)corner.pop();
    b.face(corner,light?0xb7d6d4:d<-.4?0x66868a:d<.4?0x84a5ad:0x91b9bf,mat.porcelain);
  }
  for(const s of [-1,1]){
    const x=.356*s,r=s<0?.109:.076;
    b.oval(x,.932,.17,r,.097,r,s<0?c:0x377483,mat.porcelain,null,12);
    b.cyl(x,1.036,.17,.03,.049,.048,pin,mat.brass,10);
    b.oval(x,1.085,.17,.041,.048,.041,ivory,mat.porcelain);
  }
  ribbon(b,0,2.612,.108,.225,c);
}
export function hang(b,i,colours){
  for(const s of [-1,1]){
    const x=s*.541;
    b.box(x,1.723,-.085,.068,1.777,.096,oak,mat.wood);
    for(const y of [.894,2.551])b.cyl(x,y,-.085,.064,.064,.093,pin,mat.brass,10);
    b.oval(x,2.656,-.085,.069,.081,.069,mahogany,mat.wood, null,12);
  }
  b.cyl(0,2.531,-.085,.029,.029,1.14,pin,mat.brass,10,[0,0,PI/2]);
  // Each length of fabric drapes over its own bar. Alternate hems and
  // fold widths, and keep the flat back close to the wall.
  for(let j=-1;j<=1;j++){
    const x=.339*j,h=1.213+.202*Math.cos(i+j);
    const c=colours[(i+2*j+2)%6];
    b.part(hoop,mat.brass,pin,x,2.479,-.085,.056,.087,.116,[0,PI/2,0]);
    b.cyl(x,2.394,-.085,.032,.032,.332,oak,mat.wood,8,[0,0,PI/2]);
    const at=(k,t)=>{
      const a=k/12,fold=Math.sin(TAU*(a*2.75+t*.065));
      return [x+(a-.5)*(.271+.053*t)+.014*t*Math.cos(j),
        2.412-h*t+t*t*(.017*fold+.063*(a-.46)*j),
        -.034+.089*t+.026*(1+1.31*t)*fold+.068*Math.sin(t*PI)];
    };
    const rows=[0,.086,.413,.744,.898,.918,.967,1];
    for(let m=1;m<rows.length;m++)for(let k=0;k<12;k++){
      const t=rows[m-1],v=rows[m],u=k/16-1,w=u+.0625;
      const points=[at(k,v),at(k+1,v),at(k+1,t),at(k,t)];
      b.face(points,m===5||m===7?pin:c,mat.weave,[[u,1-v],[w,1-v],[w,1-t],[u,1-t]]);
      if(m===7&&k%2){
        const p=new V(...points[0]);
        b.beam(p,p.clone().add(new V(0,-.037,.009)),.006,ivory,mat.plain,4);
      }
    }
  }
}
