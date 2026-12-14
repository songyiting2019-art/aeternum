import {T,PI,mat,smooth} from '../atelier.js';
import {cloth as f} from './patterns.js';

// Follow the same tailor's form for the jacket, buttons and sling.
// A chord between shoulder and belt would disappear into the chest.
export const jacket=[[.106,.184],[.128,.168],[.263,.187],[.416,.215],
  [.498,.204],[.557,.112],[.568,.007]];
function radius(y){
  const i=jacket.findIndex(k=>k[0]>=y);
  if(i<1)return jacket[0][1];
  const [h,r]=jacket[i-1],[top,s]=jacket[i];
  return r+(s-r)*(y-h)/(top-h);
}
const spacing=.072,firstRow=.192,column=.059;
export function fastenings(b,gold){
  for(const side of [-1,1])for(let j=0;j<4;j++){
    const y=firstRow+j*spacing,x=column*side,z=Math.sqrt(radius(y)**2-x*x);
    const turn=[PI/2,.314*side,0];
    b.cyl(x,y,z,.015,.017,.009,0x442f21,mat.plain,12,turn);
    b.oval(x,y,z+.006,.013,.014,.007,gold,f.metal,[0,.314*side,0],12);
  }
}

// Roll the entire thickness of the leather over each domed button.
// The two rivets on the strap use the same raised surface as the seams.
function buttonRise(x,h){
  const row=Math.max(0,Math.min(3,Math.round((h-firstRow)/spacing)));
  const d=Math.hypot(Math.abs(x)-column,h-firstRow-row*spacing);
  return .015*(1-smooth(.013,.067,d));
}

// Keep the edges square. Share the top vertices so a highlight can
// travel over a bend without revealing a row of individual facets.
const straps=[];
function sling(b,front,c){
  const count=23;
  const row=(j,side,inset=0)=>{
    const t=j/count;
    const wrap=smooth(.61,1,t);
    const h=.518-.392*t+side*.019*(1-.74*wrap);
    const a=(front?.764-2.19*t-.687*wrap:.764-1.05*t+.022*wrap)+side*(front?-.087:-.114);
    // Follow the wool, clear the buttons and leave it tangentially at
    // the hip. The two ends converge on the rivets at the bag gussets.
    const r=radius(h);
    const contact=Math.max(.197,r+.009+(front?buttonRise(r*Math.sin(a),h):0));
    const exit=front?Math.max(0,(t-.813)/.187):Math.max(0,(t-.45)/.55);
    const d=contact+(.255-contact)*exit*exit+inset;
    return [d*Math.sin(a),h,(front?1:-1)*d*Math.cos(a)];
  };
  if(!straps[+front]){
    const cuts=[-1,-.694,0,.694,1];
    const g=new T.PlaneGeometry(1,1,cuts.length-1,count);
    const {position,uv}=g.attributes;
    for(let i=0;i<position.count;i++){
      const j=Math.floor(i/cuts.length),s=cuts[i%cuts.length]*(front?-1:1);
      position.setXYZ(i,...row(j,s));
      uv.setXY(i,s*.026,j*.026);
    }
    g.computeVertexNormals();
    straps[+front]=g;
  }
  b.part(straps[+front],f.sling,c,0,0,0);
  for(let j=0;j<count;j++){
    for(const side of [-1,1]){
      const strip=[[j,0],[j,-.009],[j+1,-.009],[j+1,0]];
      if((side>0)===front)strip.reverse();
      b.face(strip.map(([k,w])=>row(k,side,w)),0x562f1d,f.leather,
        strip.map(([k,w])=>[w,k*.026,1]));
    }
  }
  if(front){
    for(const j of [6,8])b.oval(...row(j,0,.001),.006,.006,.005,0xffc063,f.metal,null,10);
  }
}
export function satchel(b,boot,hide,gold){
  sling(b,true,hide);
  sling(b,false,hide);
  b.at(-.136,.052,-.193,-.958);
  b.box(0,0,0,.112,.194,.216,boot,f.bag,[0,0,.067],.019);
  b.box(-.051,.046,0,.035,.083,.212,hide,f.bag,[0,0,.067],.007);
  b.box(-.061,.002,.004,.017,.099,.047,hide,f.bag,null,.005);
  b.oval(-.071,.008,.004,.01,.014,.014,gold,f.metal,null,12);
  for(const s of [-1,1]){
    b.box(0,.059,s*.109,.039,.067,.016,hide,f.bag,null,.004);
    b.oval(0,.048,s*.119,.009,.009,.004,gold,f.metal,null,10);
  }
  b.at();
}
