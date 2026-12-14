import {T,V,TAU,random} from '../atelier.js';

// The light and dark sides of each fold are painted in the plant's own
// coordinates. The sky-facing normals still respond to the actual sun.
class Stem {
  p=[];n=[];c=[];index=[];
  point(pos,direction,light,r=1,b=1){
    this.p.push(...pos.toArray());
    this.n.push(...direction.normalize().toArray());
    this.c.push(light*r,light,light*b);
    return this.p.length/3-1;
  }
  geometry(){
    const g=new T.BufferGeometry();
    for(const [name,a] of [['position',this.p],['color',this.c],['normal',this.n]])
      g.setAttribute(name,new T.Float32BufferAttribute(a,3));
    g.setIndex(this.index);
    return g;
  }
  // One folded, pointed leaf with a distinct midrib and a drooping tip.
  leaflet(o,a,reach,rise,width,curl,tone,coarse=false){
    const side=new V(Math.cos(a),0,-Math.sin(a)),along=new V(Math.sin(a),0,Math.cos(a));
    const at=(u,w=0,d=0)=>{
      const p=o.clone().addScaledVector(along,reach*u).addScaledVector(side,width*w);
      p.y+=rise*u+4*curl*u*(1-u)+width*d;
      return p;
    };
    const norm=(u,w=0)=>new V(0,.8,0).addScaledVector(along,.2+u*.7).addScaledVector(side,w*.75);
    const k=this.point(o,norm(0),tone*.26,.68,.86);
    const tip=this.point(at(1),norm(1),tone*1.18,1.23,.87);
    if(width<.029&&coarse){
      const l=this.point(at(.36,-1),norm(.36,-1),tone*.83);
      const r=this.point(at(.36,1),norm(.36,1),tone*.85);
      const a=this.point(at(.746,-.6),norm(.75,-.6),tone*.92);
      const b=this.point(at(.746,.6),norm(.75,.6),tone*.95);
      this.index.push(k,l,r,l,a,b,l,b,r,a,tip,b);
      return;
    }
    for(const s of [-1,1]){
      const l=this.point(at(.46,s,.18),norm(.49,s),tone*(s<0?.81:.69));
      if(coarse){this.index.push(k,l,tip);continue;}
      const m=this.point(at(.48),norm(.38,0),tone*.987,1.06,.77);
      const r=this.point(at(.773,.734*s,.11),norm(.78,s),tone*(s<0?.969:.87));
      this.index.push(k,l,m,m,l,r,m,r,tip);
    }
  }
  stalk(o,t,r){
    const u=t.clone().sub(o),d=Math.hypot(u.x,u.z);
    const w=new V(0,0,1),up=new V(0,1,0);
    if(d>.01)w.set(-u.z,0,u.x).normalize();
    for(let j=0;j<2;j++){
      const k=this.point(o.clone().addScaledVector(w,-r),up,.29);
      this.point(o.clone().addScaledVector(w,r),up,.29);
      this.point(t.clone().addScaledVector(w,r*.64),up,.8);
      this.point(t.clone().addScaledVector(w,-r*.64),up,.8);
      this.index.push(k,k+1,k+2,k,k+2,k+3);
      w.crossVectors(u,w).normalize();
    }
  }
}
function leaves(kind,rnd){
  const g=new Stem(),grass=kind==='sedge',ivy=kind==='vine';
  const count=grass?19:ivy?12:13;
  const node=i=>new V(.022*Math.sin(i*.72)+.0021*i,-i*.038,.007*i);
  if(ivy)for(let i=0;i<count-1;i++)g.stalk(node(i),node(i+1),.0057-i*.00027);
  for(let i=0;i<count;i++){
    const a=ivy?(i%2?1:-1)*(.51+rnd()*.88):2.4*i+.46*rnd();
    const base=ivy?node(i):new V(.083*Math.sin(a),-.08,.083*Math.cos(a));
    const w=i/count;
    if(grass){
      g.leaflet(base,a,.453*(1.-w)+.097*rnd(),.331*w+.138*rnd(),
        .009+.013*rnd(),.17-.083*w,.87+.42*rnd(),true);
    }else if(ivy){
      g.leaflet(base,a,.11-.059*w,-.05-rnd()*.045,.052-.029*w,.018,.68+.75*rnd());
    }else{
      g.leaflet(base,a,.242-.182*w+.05*rnd(),.127+.196*w+.081*rnd(),.058+.027*rnd(),
        .115-.069*w,.66+.48*rnd());
    }
  }
  return g.geometry();
}
function fern(rnd){
  const g=new Stem();
  for(let j=0;j<7;j++){
    const a=2.4*j,R=.77-.061*j;
    const at=t=>new V(Math.sin(a)*t*R,.05*j*t+.384*Math.sin(t*2.41)-.044,Math.cos(a)*t*R);
    for(let k=0;k<4;k++)g.stalk(at(k/4),at((k+1)/4),.007);
    for(let k=0;k<9;k++)for(const s of [-1,1]){
      const t=(k+.31*rnd())/12+.19;
      g.leaflet(at(t),a+s*(1.28-t*.41),.183*(1.16-t),.083*(.78-t),.034*(1.24-t),.018,.84+t*.58,true);
    }
  }
  return g.geometry();
}

// A cluster of tiny flowers. Each blossom sits on its own stalk and faces
// a slightly different way, including the ones looking over the sill.
function posy(rnd,meadow,petals){
  const g=new Stem();
  for(let j=0;j<(meadow?9:6);j++){
    const a=2.4*j,ca=Math.cos(a),sa=Math.sin(a);
    const h=(meadow?.498:.313)+rnd()*(meadow?.31:.164),w=meadow?.231:.128;
    const head=new V(sa*w*rnd(),h,ca*w*rnd());
    const r=meadow?.032+rnd()*.024:.055+rnd()*.037;
    const theta=.23+rnd()*1.49;
    const pivot=new V(ca,0,-sa),up=new V(0,1,0).applyAxisAngle(pivot,theta);
    const side=new V().crossVectors(up,pivot);
    if(!petals){
      g.stalk(new V(),head,.006);
      g.leaflet(head.clone().multiplyScalar(.535),a,.085,.066,.024,.026,.96,true);
      continue;
    }
    const at=(u,v,t)=>head.clone().addScaledVector(pivot,r*u).addScaledVector(side,r*v).addScaledVector(up,r*t);
    const light=.7+.39*j/6;
    const k=g.point(at(0,0,.232),up,light*1.72,1.19,.32);
    const n=5;
    for(let p=0;p<n;p++){
      const across=(s,d,y)=>at(Math.sin((p+s)*TAU/n)*d,Math.cos((p+s)*TAU/n)*d,y);
      const l=g.point(across(-.5,.259,.093),up,.31,1.47,.49);
      g.point(across(-.47,.777,.34),up,light);
      g.point(across(-.19,.972,.304),up,light*1.14);
      g.point(across(.21,.985,.337),up,light*1.32);
      g.point(across(.445,.798,.312),up,light*1.05);
      g.point(across(.5,.259,.093),up,.358,1.46,.5);
      g.point(across(0,.592,.103),up,light*.86);
      for(let i=0;i<6;i++)g.index.push(l+i,l+(i+1)%6,l+6);
      g.index.push(l,l+5,k);
    }
  }
  return g.geometry();
}
// Individual rolled leaves along the sun-facing edge of the crown.
// Their folded midribs pick up pinpoints of light as the camera turns.
function lime(rnd){
  const g=new Stem();
  for(let j=0;j<17;j++){
    const a=2.39996*j,up=1.7*rnd()-.89,r=Math.sqrt(1-up*up);
    const branch=new V(Math.sin(a)*r,up,Math.cos(a)*r);
    const root=branch.clone().multiplyScalar(.41);
    const tip=branch.clone().multiplyScalar(.768+.191*rnd());
    g.stalk(root,tip,.008);
    for(let i=0;i<4;i++){
      const start=root.clone().lerp(tip,.429+i*.199);
      const d=a+(i%2?-1:1)*(i===3?.26:1.17)+.43*rnd();
      const l=.172+.132*rnd(),pitch=.744*rnd()-.577;
      const end=start.clone().add(new V(Math.sin(d)*l,pitch*l,Math.cos(d)*l));
      const base=start.clone().lerp(end,.157);
      g.stalk(start,base,.003);
      const w=new V(Math.cos(d),.92*rnd()-.46,-Math.sin(d)).multiplyScalar(.329*l);
      const tone=(.676+.376*rnd())*(.831+.279*up+.345*i/3);
      const normal=branch.clone().add(new V(.19*Math.sin(d),1.27,.31*Math.cos(d))).normalize();
      let prev;
      for(const [t,width,h] of [[0,.046,.0],[.247,.92,.189],[.496,1,.206],[.775,.571,.161],[1,.031,-.031]]){
        const k=g.p.length/3;
        for(const side of [-1,0,1]){
          const v=base.clone().lerp(end,t).addScaledVector(w,side*width);
          v.y+=l*(h-.107*width*Math.abs(side));
          const n=normal.clone().addScaledVector(w,side*4.306);
          g.point(v,n,tone*(.773+.269*t+.099*side+(side===0?.192:0)),1+.103*t,.673);
        }
        if(prev!==undefined)for(let e=0;e<2;e++)g.index.push(prev+e,k+e,k+e+1,k+e+1,prev+e+1,prev+e);
        prev=k;
      }
    }
  }
  return g.geometry();
}

// English ivy grows in two ranks along the runner. The midrib stands
// proud of the lobes, which turn away from the wall towards the sun.
function ivy(rnd){
  const g=new Stem();
  let last=new V();
  for(let j=0;j<13;j++){
    const t=j/13,a=j%2?1:-1,s=.066+.057*rnd()-.028*t;
    const root=new V(.038*Math.sin(4.7*t)+.026*t,-.529*t,.013+.031*t);
    g.stalk(last,root,.004*(1-.612*t));
    const angle=a*(.37+1.04*rnd());
    const axis=new V(Math.sin(angle),-Math.cos(angle),.3+(.23*rnd())).normalize();
    const side=new V(Math.cos(angle),Math.sin(angle),.61*(rnd()-.5));
    const shade=.776+.267*rnd()+.29*t;
    const pt=(u,v,h,light)=>{
      const pos=root.clone().addScaledVector(axis,u*s).addScaledVector(side,v*s);pos.z+=h*s;
      const n=new V(v*1.09,.424+.21*u,1.);
      return g.point(pos,n,light*shade,1.051+.094*u,.85);
    };
    const mid=pt(.477,0,.206,1.36);
    const contour=[[.09,0],[.019,-.32],[.27,-.277],[.395,-.619],
      [.628,-.279],[1.08,0],[.628,.279],[.362,.578],[.27,.26],[.054,.376]];
    const row=contour.map(([u,v])=>pt(u,v,.052*rnd(),.639+.261*u+.211*v));
    for(let i=0;i<row.length;i++)g.index.push(mid,row[i],row[(i+1)%row.length]);
    last=root;
  }
  return g.geometry();
}

function moss(rnd){
  const g=new Stem();
  for(let k=0;k<11;k++){
    const a=k*2.391,d=.145*Math.sqrt(rnd()),r=.039+.063*rnd();
    const x=d*Math.cos(a),z=d*.36*Math.sin(a),h=r*.663;
    const c=.57+rnd()*.629;
    const top=g.point(new V(x,h,z),new V(0,1,0),c*1.46,1.21,.75);
    for(let i=0;i<7;i++){
      const u=i*TAU/7,b=Math.cos(u),e=Math.sin(u);
      g.point(new V(x+b*r,h*.51,z+e*r*.73),new V(b,.57,e),c*.887);
      g.point(new V(x+1.07*b*r,-h*.51,z+.81*e*r),new V(b,.19,e),c*.38);
    }
    for(let i=0;i<7;i++){
      const k=top+1+i*2,n=top+1+(i+1)%7*2;
      g.index.push(top,n,k,k,n,n+1,k,n+1,k+1);
    }
  }
  return g.geometry();
}

function spires(rnd,petals){
  const g=new Stem();
  for(let i=0;i<6;i++){
    const a=TAU*i/6,l=.131+.069*rnd(),tip=new V(l*Math.sin(a),.438+.296*rnd(),l*Math.cos(a));
    const root=tip.clone().multiplyScalar(.683);
    if(!petals){
      g.stalk(new V(),tip,.0049);
      g.leaflet(root.clone().multiplyScalar(.534),a,.107,.153,.024,.043,.876);
      continue;
    }
    for(let j=0;j<15;j++){
      const c=root.clone().lerp(tip,j/15),d=a+2.395*j,r=.024*(1-.63*j/15);
      const b=Math.sin(d),e=Math.cos(d),n=new V(b,.676,e);
      const u=g.point(c,n,.746);
      for(const [h,v,k] of [[.63,-1,.43],[1.25,0,1.08],[.53,1,.47],[1.03,0,.09]])
        g.point(new V(c.x+r*(b*h+e*v),c.y+(k+.27)*r,c.z+r*(e*h-b*v)),n,.874+.49*j/15);
      g.index.push(u,u+1,u+2,u,u+2,u+3,u+1,u+4,u+2,u+2,u+4,u+3);
    }
  }
  return g.geometry();
}

export function specimen(kind){
  const rnd=random(713);
  if(kind==='ivy')return ivy(rnd);
  if(kind==='moss')return moss(rnd);
  if(kind==='spires'||kind==='lance')return spires(rnd,kind==='spires');
  if(kind==='crown')return lime(rnd);
  if(kind==='fern')return fern(rnd);
  if(kind==='posy'||kind==='stars'||kind==='stem'||kind==='straw')
    return posy(rnd,kind==='stars'||kind==='straw',kind==='posy'||kind==='stars');
  return leaves(kind,rnd);
}
