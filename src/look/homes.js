import {skyline,cladding,flueStack} from '../rooftops.js';
import {flooring} from '../floors.js';
import {T,mat,PI,V} from '../atelier.js';
import {altitude,valid} from '../paths.js';
import {frontage} from '../architecture.js';
import {block} from '../cutstone.js';
import {brace,peg} from './carving.js';
import {casement,entry} from './joinery.js';

const woodLight=0x89573b,gilt=0xdaa552;
function opening(x,y,w,h,style,flowers=false){
  return {x,y,w,h,style,flowers,l:x-w/2,r:x+w/2,bottom:y-h/2,top:y+h/2};
}
// Build opaque plaster around the surveyed holes. All four sides use
// the same outward facing local frame; no pane is stuck on a solid box.
function facade(b,left,right,low,high,holes,paint,timber,seed,shopSide){
  // Shops expose both sides of a 29 cm wall. Keep the inside return out
  // of the outdoor plaster atlas, whose UVs face the street.
  const inner=.29;
  function patch(l,r,d,u){
    if(r<=l+.0001||u<=d+.0001)return;
    b.face([[l,d,0],[r,d,0],[r,u,0],[l,u,0]],paint,mat.plaster);
    {
      const top=u;
      b.face([[l,d,-inner],[l,top,-inner],[r,top,-inner],[r,d,-inner]],[0xf4dcb8,0xe7cfaa,0xddcdbb,0xd3dec9,0xecccaf][seed%5],mat.lining);
    }
  }
  const rows=[...new Set([low,high,...holes.flatMap(h=>[h.bottom,h.top])])].sort((a,b)=>a-b);
  holes.sort((a,b)=>a.x-b.x);
  for(let i=1;i<rows.length;i++){
    const a=rows[i-1],c=rows[i],mid=(a+c)*.5;
    let x=left;
    for(const h of holes){
      if(mid<h.bottom||mid>h.top)continue;
      patch(x,h.l,a,c);x=h.r;
    }
    patch(x,right,a,c);
  }
  for(const hole of holes){
    if(hole.door){
      const restore=b.basis.clone();
      b.basis.multiply(new T.Matrix4().makeTranslation(hole.x,0,0));
      entry(b,timber,seed,hole.x);
      b.basis.copy(restore);
    }else casement(b,hole,timber,seed);
  }
}
function baseboard(b,width,entryX){
  const lo=-width*.5-.038,hi=-lo;
  const sections=entryX===null?[[lo,hi]]:[[lo,entryX-.886],[entryX+.886,hi]];
  for(const [l,r] of sections){
    b.box((l+r)/2,.303,-.021,r-l,1.098,.182,0x967059,mat.stone,null,.026);
    block(b,(l+r)/2,.849,.023,r-l,.078,.176,0xc8ab85,.013);
  }
}
// Inset bracket feet pick up the projecting storey beam. Keep a clear
// patch between a lintel and the next sill for light from the street.
function belt(b,w,levels,seed,timber,front,shop){
  for(let k=1;k<levels;k++){
    const y=3.42*k+1.024;
    if(k===1&&shop&&front)continue;
    const n=seed%3===1?5:4;
    const inset=.41;
    b.nearby(()=>{
      for(let j=0;j<=n;j++){
        const x=(w-2*inset)*(j/n-.5);
        if((seed+k)%3===0&&j>0&&j<n){
          b.box(x,y-.039,.065,.139,.159,.231,timber,mat.wood);
          peg(b,x,y-.046,.182,.026);
        }else brace(b,x,y,.011,.143,timber);
      }
    },1);
    if(seed%3===1&&front){
      for(const s of [-1,1]){
        const x=(w/2-.185)*s;
        b.box(x,y+.209,.049,.19,.193,.145,timber,mat.wood);
        b.box(x,y+.295,.057,.246,.066,.149,woodLight,mat.wood);
      }
    }
  }
}
function apex(b,w,h,g,paint,timber,front){
  b.face([[-w/2,h,0],[w/2,h,0],[0,h+g,0]],paint,mat.plaster);
  b.box(0,h+g*.455,.092,.186,g*.895,.209,timber,mat.wood);
  for(const s of [-1,1]){
    b.box(s*w*.264,h+g*.214,.067,.138,g*.422,.151,timber,mat.wood);
    b.beam(new V(s*w*.396,h,.084),new V(s*w*.257,h+g*.32,.084),.079,timber,mat.wood,6);
  }
  if(!front&&g<3.49)return;
  const y=h+g*.368,r=Math.min(.736,g*.195);
  for(const [size,z,c,m] of [[1.13,.192,timber,mat.wood],[1.02,.255,0xb88151,mat.wood],
    [.956,.277,0x40292a,mat.wood],[.844,.291,0xffc374,mat.pane]]){
    b.cyl(0,y,z,size*r,size*r,.095,c,m,28,[PI/2,0,0]);
  }
  for(const k of [0,PI/2])b.box(0,y,.366,.065,r*1.76,.091,timber,mat.wood,[0,0,k]);
}
const outletRim=new T.TorusGeometry(.08,.01,5,12);
function gutters(b,w,d,h,g,timber,style,step){
  const eave=h-.45*g*2/w,metal=style%3===1?0x844e32:0x41605b;
  for(const s of [-1,1]){
    const x=s*(w*.5+.492),y=eave-.026,pipe=s*(w*.5+.169);
    b.cyl(x,y,-d/2,.093,.093,d+(step?.149:1.701),metal,mat.brass,10,[PI/2,0,0]);
    const n=Math.ceil(d/.871);
    b.nearby(()=>{
      for(let i=0;i<=n;i++){
        const z=-d*i/n;
        b.box(x-.212*s,y-.024,z,.537,.127,.138,timber,mat.wood,[0,0,-s*Math.atan(g*2/w)]);
        b.cyl(x,y,z,.107,.107,.042,0xa17e4a,mat.brass,9,[PI/2,0,0],true);
      }
    },1);
    const z=s>0?-.42:-d+.42;
    b.cyl(x,y-.072,z,.156,.098,.21,metal,mat.brass,12);
    // Use common socket centres on all three runs. The angled shoe
    // used to end below the downpipe with daylight between the two.
    const top=new V(pipe,y-.51,z),bottom=new V(pipe,.365,z);
    const mouth=new V(pipe+.206*s,.164,z);
    b.beam(new V(x,y-.141,z),top,.074,metal,mat.brass,10);
    b.beam(top,bottom,.074,metal,mat.brass,10);
    for(const q of [top,bottom])b.oval(q.x,q.y,q.z,.079,.079,.079,metal,mat.brass,null,10);
    for(let k=.59;k<y-.21;k+=2.497){
      b.box(s*(w*.5+.065),k,z,.18,.047,.192,metal,mat.brass);
      b.cyl(pipe,k,z,.088,.088,.062,0x956941,mat.brass,10);
    }
    b.beam(bottom,mouth,.079,metal,mat.brass,12,true);
    b.nearby(()=>{
      b.beam(bottom.clone().lerp(mouth,.86),mouth,.089,0x976437,mat.brass,12,true);
      b.beam(bottom.clone().lerp(mouth,.804),bottom.clone().lerp(mouth,.998),.074,0x281f21,mat.plain,12);
      const axis=mouth.clone().sub(bottom).normalize();
      const rotation=new T.Quaternion().setFromUnitVectors(new V(0,0,1),axis);
      b.part(outletRim,mat.brass,0xc19051,mouth.x,mouth.y,mouth.z,1,1,1,rotation);
    },1);
  }
}
function awning(b,w,timber,shop){
  if(!shop){
    for(const s of [-1,1]){
      const x=s*(w/2-.25);
      b.box(x,3.21,.148,.143,1.093,.166,timber,mat.wood);
      b.beam(new V(x,2.726,.196),new V(x,3.034,1.69),.047,timber,mat.wood);
    }
  }
  const n=19,a=w/n,cream=0xffe2a7;
  b.cyl(0,2.982,1.793,.052,.052,w+.105,gilt,mat.brass,10,[0,0,PI/2]);
  b.box(0,3.815,.035,w+.15,.113,.169,timber,mat.wood);
  for(const s of [-1,1]){
    const u=s*(w*.5-.071);
    const at=t=>new V(u,3.756-t*.781-.126*Math.sin(t*PI),.004+1.794*t);
    for(let i=0;i<6;i++)b.beam(at(i/6),at((i+1)/6),.042,timber,mat.wood,9);
    b.oval(s*(w*.5+.044),2.982,1.793,.061,.059,.059,gilt,mat.brass);
  }
  for(let i=0;i<n;i++){
    const x=(i-9)*a,tint=i%2?cream:timber;
    const edge=(side,t)=>[x+side*a*.5,3.822-t*.781-.126*Math.sin(t*PI),-.023+1.867*t];
    for(let k=1;k<=6;k++){
      const t0=(k-1)/6,t=k/6;
      const f=[edge(-1,t0),edge(-1,t),edge(1,t),edge(1,t0)];
      if(i===0||i===n-1){
        const s=i===0?-1:1;
        const a=edge(s,t0),p=edge(s,t);
        const cut=[a,p,[p[0],p[1]-.021,p[2]],[a[0],a[1]-.021,a[2]]];
        b.face(s>0?cut:cut.reverse(),tint,mat.outdoor);
      }
      b.face(f,tint,mat.outdoor);
      b.face(f.reverse().map(([x,y,z])=>[x,y-.021,z]),tint,mat.outdoor);
    }
    const points=[[x+a/2,3.046,1.844],[x-a/2,3.046,1.844]];
    for(let j=0;j<=12;j++){
      const theta=PI*j/12;
      points.push([x-a*.5*Math.cos(theta),2.89-.15*Math.sin(theta),1.844]);
    }
    b.face(points,tint,mat.outdoor);
    for(let j=0;j<points.length;j++){
      if(j===0)continue;
      const a=points[j],v=points[(j+1)%points.length];
      if((j===1&&i>0)||(j===points.length-1&&i<n-1))continue;
      b.face([a,[a[0],a[1],1.815],[v[0],v[1],1.815],v],tint,mat.outdoor);
    }
    b.face(points.reverse().map(([u,v])=>[u,v,1.815]),tint,mat.outdoor);
  }
}

// The paved alleys behind the two shops rise a full metre. Sample both
// ends of the sill, then set all windows in that elevation to one datum.
function sideSill(x,y,z,angle,width,shop){
  const s=Math.sin(angle),c=Math.cos(angle);
  let grade=0;
  for(const sign of [-1,1])for(const du of [-.74,0,.74]){
    const u=sign*width*.2385+du;
    for(const v of [.42,.88,1.27]){
      const wx=x+c*u+s*v,wz=z-s*u+c*v;
      if(valid(wx,wz))grade=Math.max(grade,altitude(wx,wz)-y);
    }
  }
  return Math.max(shop?1.45:1.174,grade+.897);
}
export function artHome(b,x,y,z,yaw,w,d,levels,seed,shop,sideEntry,home){
  const [paint,roof,wood]=mat.art.paintHouse(seed,shop);
  const style=skyline(home),{g}=style,h=levels*3.42+1.18;
  const cx=x-Math.sin(yaw)*d*.5,cz=z-Math.cos(yaw)*d*.5;
  b.at(x,y,z,yaw);
  if(shop){
    frontage(b,paint,wood);
    mat.art.shopTrim(b,shop==='cafe');
  }
  for(let i=0;i<4;i++){
    const angle=yaw+PI*i/2,front=i===0,back=i===2;
    const width=i%2?d:w,depth=i%2?w:d;
    const fx=cx+Math.sin(angle)*depth*.5,fz=cz+Math.cos(angle)*depth*.5;
    b.at(fx,y,fz,angle);
    const shopSide=shop&&i%2===1;
    const sill=front?1.091:Math.min(2.915,sideSill(fx,y,fz,angle,width,shopSide));
    const sideDoor=sideEntry!==0&&i===(sideEntry===1?1:3);
    const doorAt=sideDoor?sideEntry*(d*.5-1.24):front&&!shop?0:null;
    const holes=[];
    if(!shop)baseboard(b,width,doorAt);
    for(let k=0;k<levels;k++){
      if(!k&&shop&&(front||back))continue;
      const upper=k>0,wh=front?1.858:upper?1.673:Math.min(1.673,3.876-sill);
      const wy=upper?3.42*k+2.694:sill+wh/2;
      const count=front&&upper?3:2;
      for(let j=0;j<count;j++){
        if(shop==='clock'&&k===1&&front&&j===1)continue;
        if(!upper&&sideDoor&&j===(sideEntry>0?1:0))continue;
        const u=(j-(count-1)*.5)*width*(front?upper?.307:.606:.477);
        const span=front?upper?1.31:Math.min(1.58,width*.395-1.762):1.292;
        const id=seed*17+i*19+k*7+j*5;
        const shelf=j===1&&front&&!upper&&['honey','herbal','jam','scent','floral','glass','cider','clay'].includes(style.job);
        const flowers=shelf||home.index===3&&i===1&&!k?false:front?(upper?(shop||seed%4===0||seed===18)&&k===1:
          (!shop&&!([8,7,13,29,15].includes(seed))&&(j===0||seed%3===0&&seed!==18))):k===0&&id%5===3;
        holes.push({...opening(u,wy,span,wh,id,flowers),through:shopSide&&!upper?true:'house'});
      }
    }
    if(doorAt!==null)holes.push({...opening(doorAt,1.435,1.61,2.87,0),door:true});
    const low=shop&&(front||back)?4.44:0;
    facade(b,-width/2,width/2,low,h,holes,paint,wood,seed,shopSide);
    mat.art.plants.creeper(b,holes,width,seed*113+i*31);
    belt(b,width,levels,seed,wood,front,shop);
    if(i%2===0&&!style.hip&&!style.stepped)apex(b,w,h,g,paint,wood,front);
  }
  b.at(x,y,z,yaw);
  for(const s of [-1,1])for(const edge of [0,-d]){
    const lo=shop?0:.79;
    b.box(s*(w*.5-.048),(h+lo)/2,edge,.226,h-lo,.231,wood,mat.wood,null,.038);
    // A stepped boot and cap keep end grain out of the damp stone.
    b.box(s*(w*.5-.048),lo+.164,edge,.258,.309,.266,wood,mat.wood,null,.027);
    for(const y of [lo+.319,h-.064]){
      b.box(s*(w*.5-.048),y,edge,.273,.081,.28,woodLight,mat.wood,null,.014);
    }
  }
  for(let k=1;k<=levels;k++)flooring(b,home,k);
  cladding(b,home,h,style,roof,wood,paint);
  gutters(b,w,d,h,style.hip?-.149*w:g,wood,seed,style.stepped||style.hip);
  if(shop||seed===8)awning(b,w,wood,shop);
  const flue=flueStack(b,home,style,h);
  b.at();
  return flue;
}
