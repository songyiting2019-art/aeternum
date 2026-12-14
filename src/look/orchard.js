import {fixedInstances} from '../runtime/visibility.js';
import {T,V,TAU,random,mat} from '../atelier.js';
import {topsoil} from './banks.js';
import {quayDistance} from '../promenade.js';
import {limb} from './limb.js';

export function trunk(b,tree,tips,groundAt){
  const {x,z,y,h,paved,autumn}=tree;
  const rnd=random(Math.round(2152+(x+185)*63+z*103)),a=rnd()*TAU;
  const radius=(paved?.285:.339)+h*.022;
  // A leaning leader, four branch whorls and successive changes of
  // direction. Each fork starts in the actual section of its parent limb.
  const earth=(u,v)=>topsoil(u,v,groundAt);
  const dy=paved?0:Math.max(0,earth(x,z)-y);
  const anchor=new V(x,y,z);
  const local=(o,t,r,v)=>o.clone().add(new V(r*Math.cos(t),v,r*Math.sin(t)));
  // On the waterfront the lower branches are pruned high above the
  // railings and grow back over the soil, away from the public walkway.
  const waterfront=!paved&&quayDistance(x,z)<1.61;
  const length=h*.95+.942+(waterfront?.897:0);
  const shelter=waterfront?-.436:0;
  const bottom=local(anchor,a,.0,paved?-.25:-.61);
  const base=local(anchor,a,.029,.44+dy*.72);
  const low=local(base,a+.216,.288,length*.193-dy*.72);low.x+=shelter;
  const crotch=local(low,a-.537,.205,length*.205);
  const elbow=local(crotch,a+2.793,.486,length*.191);
  const high=local(elbow,a+1.64,.359,length*.211);
  const top=local(high,a+.318,.293,length*.22);
  const trunk=[bottom,base,low,crotch,elbow,high,top];
  limb(b,trunk,[1.6,1.45,1.22,1.04,.913,.937,.921,.78,.712,.618,.584,.454,.418,.32,.278,.21,.13,.081,.059]
    .map(r=>r*radius),18,rnd(),0x76513b);
  for(let k=0;k<7;k++){
    const theta=k*TAU/7+a+.23*rnd(),r=(paved?.72:1.35)*(.79+.31*rnd());
    const floor=(distance,delta)=>{
      const u=x+Math.cos(theta)*distance*r,v=z+Math.sin(theta)*distance*r;
      const edge=quayDistance(u,v);
      const level=paved?3.31:Math.min(earth(u,v),edge<.4?2.774:Infinity);
      return new V(u,level+delta,v);
    };
    const pts=[low.clone().lerp(base,.432),base.clone().lerp(floor(.41,.325),.59),
      floor(.54,.142),floor(.749,.007),floor(1,-.178)];
    limb(b,pts,[.221,.236,.186,.16,.143,.117,.091,.052,.021],9,rnd(),0x634736);
  }
  function crown(p,t,r){
    tips.push({x:p.x,y:p.y,z:p.z,a:t,autumn,r});
  }
  const spine=new T.CatmullRomCurve3(trunk);
  const reach=(paved?1.94:2.314)*(.68+length*.067);
  for(let j=0;j<6;j++){
    const bearing=a+j*2.39996+.22*rnd();
    const lifted=waterfront&&Math.cos(bearing)>.15;
    const forkHeight=(j<2?(lifted?3.66:2.71):j<4?3.856:4.818)+.351*(j%2);
    const start=spine.getPoint(forkHeight/6);
    const limbLength=reach*(1.08-.057*j+.19*rnd())*(lifted?.81:1);
    const l=limbLength,H=length*(j<2?.464:.355)+rnd()*.886;
    const side=j%2?1:-1;
    const joint=local(start,bearing+.462*side,.247*l,H*(lifted?.399:.247));
    const fork=local(joint,bearing-.327*side,.319*l,H*.138);
    const bend=local(fork,bearing-.079*side,.167*l,H*.312);
    const end=local(bend,bearing+.443*side,.215*l,H*.347);
    const scale=(1-j*.113)*radius;
    limb(b,[start,joint,fork,bend,end],[.661,.582,.501,.442,.39,.364,.301,.269,.228,.2,.162,.134,.092,.064,.031]
      .map(r=>r*scale),9,rnd(),0x604331);
    crown(end,bearing,1.0+rnd()*.217);
    for(const sign of [-1,1]){
      const origin=sign>0?joint:fork;
      const t=bearing+sign*(.73+.28*rnd());
      const knuckle=local(origin,t+.36*sign,.285*l,.561+rnd()*.279);
      const twig=local(knuckle,t-.38*sign,.297*l,.197+rnd()*.286);
      const tip=local(twig,t+.297*sign,.138*l,.296+rnd()*.496);
      limb(b,[origin,knuckle,twig,tip],[.236,.17,.127,.091,.064,.043,.018].map(r=>r*scale),6,rnd(),0x604334);
      crown(tip,t,.78+rnd()*.23);
    }
  }
  crown(top,a,.97);
}

// Leaf silhouettes on a folded twig. Each half has its own slope. The
// cutout participates in the light's shadow pass, leaving gaps on the wall.
function paintLeaf(g,x,y,angle,length,width,tone){
  g.save();g.translate(x,y);g.rotate(angle);g.scale(width,length);
  const path=new Path2D();
  path.moveTo(0,0);path.bezierCurveTo(-.48,-.037,-.658,.45,-.16,.856);
  path.quadraticCurveTo(.033,.966,.028,1.052);
  path.bezierCurveTo(.651,.463,.642,-.024,0,0);path.closePath();
  const color=(level,r=1.02,b=.9)=>{
    const v=Math.min(252,Math.floor(tone*level));
    return 'rgb('+Math.round(v*r)+','+v+','+Math.round(v*b)+')';
  };
  const shade=g.createLinearGradient(-.38,.34,.33,.65);
  for(const [t,c] of [[0,1.26],[.24,1.01],[.497,.94],[.508,.594],[.78,.73],[1,1.16]])shade.addColorStop(t,color(c));
  g.fillStyle=shade;g.fill(path);
  g.clip(path);
  g.lineWidth=.024;
  g.strokeStyle=color(1.321,1.22,.42);g.stroke(path);
  g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(.09,.43,.028,1.);
  g.strokeStyle=color(1.19,1.12,.68);g.lineWidth=.023;g.stroke();
  g.lineWidth=.014;g.globalAlpha=.67;
  for(let i=1;i<=4;i++)for(const s of [-1,1]){
    const u=i*.156;g.beginPath();g.moveTo(.044,u);g.quadraticCurveTo(s*.27,u+.114,s*.42,u+.35);g.stroke();
  }
  g.restore();
}
export function sprigMap(){
  const c=document.createElement('canvas');c.width=c.height=384;
  const g=c.getContext('2d');
  g.strokeStyle='#886d43';g.lineWidth=3.4;
  g.beginPath();g.moveTo(191,377);g.quadraticCurveTo(211,259,185,112);g.stroke();
  for(const [x,y,a,l,w,t] of [
    [194,349,1.93,145,100,181],[199,327,4.63,151,112,201],
    [202,254,2.07,179,126,206],[201,223,4.32,162,131,216],
    [198,156,2.26,151,123,232],[198,162,4.12,159,112,216],
    [192,125,3.17,106,95,243]
  ])paintLeaf(g,x,y,a,l,w,t);
  const tex=new T.CanvasTexture(c);
  tex.anisotropy=4;
  tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping;
  return tex;
}
function shapeOfCrown(rand){
  const p=[],uv=[],n=[],f=[],c=[];
  // Tendrils around the envelope of the bough, with smaller, lighter tips.
  for(let i=0;i<47;i++){
    const a=i*2.39996+rand()*.35,dy=rand()*1.8-.88,r=Math.sqrt(1-dy*dy);
    const radial=new V(Math.cos(a)*r,dy,Math.sin(a)*r);
    const point=radial.clone().multiplyScalar(.039+.586*rand());
    const dir=radial.clone().add(new V(rand()-.5,.31*rand()-.396,rand()-.5)).normalize();
    const span=.394+rand()*.225;
    const lateral=new V(-Math.sin(a),rand()*1.7-.91,Math.cos(a)).normalize().multiplyScalar(span*.537);
    const bend=new V().crossVectors(lateral,dir).normalize().multiplyScalar(.075);
    const k=p.length/3;
    for(const [x,y] of [[-1,0],[0,0],[1,0],[-1,1],[0,1],[1,1]]){
      const v=point.clone().addScaledVector(dir,span*y).addScaledVector(lateral,x*(.71+.27*y))
        .addScaledVector(bend,x===0?0:1);
      v.y+=y*(-.046+.05*dy);
      const norm=radial.clone().addScaledVector(lateral,.65*x);norm.y+=.63;
      const tint=(.49+.59*y)*(.793+.29*dy+.386*rand());
      p.push(...v.toArray());n.push(...norm.normalize().toArray());
      uv.push(.5+x*.5,y);c.push(1.13*tint,tint,.95*tint);
    }
    f.push(k,k+1,k+4,k,k+4,k+3,k+1,k+2,k+5,k+1,k+5,k+4);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new T.Float32BufferAttribute(c,3));
  g.setIndex(f);
  return g;
}
export function leafCloud(parent,tips){
  const rand=random(42249);
  const geometry=shapeOfCrown(random(4729));
  const template=new T.Object3D(),tint=new T.Color();
  const summer=[0x80a644,0x468053,0x679437,0x90a845,0x51884a,0x739437,0x477740];
  const copper=[0xe69430,0xe39824,0xce4626,0xd4562a,0xed9e3b];
  const mesh=new T.InstancedMesh(geometry,mat.spray,tips.length);
  tips.forEach(({x,y,z,a,autumn,r},i)=>{
    const bank=autumn?copper:summer;
    template.position.set(x,y,z);
    template.rotation.set(.44*(rand()-.5),a*2.62,.33*rand());
    const s=(1.107+rand()*.235)*r;
    template.scale.set(s,s*(.734+.359*rand()),s*.967);
    template.updateMatrix();mesh.setMatrixAt(i,template.matrix);
    mesh.setColorAt(i,tint.setHex(bank[Math.floor(rand()*bank.length)]));
    mat.art.plants.crown(template.matrix,tint);
  });
  mesh.castShadow=mesh.receiveShadow=true;
  parent.add(fixedInstances(mesh,.14));
}
