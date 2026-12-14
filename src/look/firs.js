import {T,V,TAU,mat,random} from '../atelier.js';
import {limb} from './limb.js';
import {trackDistance,nearestRail} from '../rail-line.js';
import {houses,setback,clearOfGardens} from '../settlement.js';
import {laneAt} from '../terrain.js';
import {terraceTrees} from './terraces.js';
import {cliffTrees} from '../gorges.js';

// Individual side shoots have lighter growing tips than the inner whorl.
// Paint one spruce bough, then arrange it radially in three dimensions.
export function needles(fine=false){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=384;
  const g=canvas.getContext('2d'),rnd=random(5381);
  const line=(a,b,x,y,w,c)=>{
    g.beginPath();g.moveTo(a,b);g.lineTo(x,y);
    g.strokeStyle='rgb('+c+','+c+','+Math.floor(c*.951)+')';g.lineWidth=w;
    g.stroke();
  };
  for(let k=0;k<4;k++)line(192+k,380,191+k,8,9-k*2,93+k*20);
  const rows=fine?12:16;
  for(let j=0;j<rows;j++)for(const s of [-1,1]){
    const t=(j+rnd()*.645)/rows,y=378-t*349;
    const reach=fine?(.68+rnd()*.32)*(141-112*t*t):(.61+rnd()*.39)*(158-133*t*t);
    const x=194+s*reach,z=y-(42+rnd()*51)*(fine?1:.94-.79*t*t);
    line(192,y,x,z,fine?4:6,111);
    const c=(fine?127:83+36*t)+Math.floor(rnd()*55);
    const count=fine?18:24;
    for(let k=0;k<count;k++){
      const u=k/count,bx=192+(x-192)*u,by=y+(z-y)*u;
      const len=(1.-u*.59)*(.74+.47*rnd())*(fine?.81:1-.43*t*t);
      const dx=(k%2?.37:1.)*s*47*len,dy=(k%2?-49:7)*len;
      const v=c+Math.floor(73*u);
      line(bx,by,bx+dx,by+dy,fine?3.3:5.39,v);
      for(let q=0;q<(fine?3:5);q++){
        const f=(q+1)/6,ox=bx+dx*f,oy=by+dy*f;
        const w=q%2?-8:9;
        line(ox,oy,ox+dx*.413-s*w,oy+dy*.53+w,2.5,v+29);
      }
    }
  }
  const tex=new T.CanvasTexture(canvas);
  tex.anisotropy=2;
  return tex;
}
export function needleSprays(){
  const p=[],n=[],c=[],uv=[],ix=[],rnd=random(1593);
  for(let tier=0;tier<11;tier++){
    const base=.127+.08*tier,R=.233*(1-tier*.082);
    const count=10-Math.floor(tier*.536);
    for(let k=0;k<count;k++){
      const a=(k+.24*rnd())*TAU/count+tier*2.07;
      const ca=Math.cos(a),sa=Math.sin(a);
      const r=R*(.639+.554*rnd());
      const len=.173-tier*.009;
      const start=base+len+rnd()*.047,end=base+.051-.083*rnd();
      const shade=.62+.38*tier/10+rnd()*.28;
      const o=p.length/3;
      for(const v of [0,1])for(const u of [-1,0,1]){
        const w=u*(.028*(1-v)+r*.381)*(.783+.389*rnd());
        const d=.006+r*v-.038*Math.abs(u)*v;
        const y=(v?end:start)-Math.abs(u)*(.037+.129*r);
        p.push(sa*d+ca*w,y,ca*d-sa*w);
        n.push(sa*.7+ca*u*.31,.63+v*.146,ca*.7-sa*u*.31);
        uv.push(.5+.5*u,v);
        const f=shade*(v?1.09:.343)*(.74+.26*(1-Math.abs(u)));
        c.push(f,f,f);
      }
      for(const j of [o,o+1])ix.push(j,j+3,j+1,j+3,j+4,j+1);
    }
  }
  const g=new T.BufferGeometry();
  for(const [name,values] of [['position',p],['normal',n],['color',c],['uv',uv]]){
    g.setAttribute(name,new T.Float32BufferAttribute(values,name==='uv'?2:3));
  }
  g.setIndex(ix);
  return g;
}

// One curved spray, repeated along the left and right sides of each arm.
// The tip lifts back towards the light while the two edges sag a little.
function firTwig(){
  const p=[],n=[],uv=[],c=[],f=[];
  for(let i=0;i<=3;i++){
    const t=i/3;
    for(let j=-1;j<=1;j++){
      p.push(j*(.31+.08*t),.29*t*t-.21*t-.115*Math.abs(j),t);
      n.push(j*.56,.87-.24*t,.39+.36*t);
      uv.push(.5+j*.5,t);
      const shade=.54+.69*t;
      c.push(shade*(.79+.29*t),shade,shade*(1.07-.24*t));
      const k=p.length/3-1;
      if(i&&j!==-1)f.push(k-4,k-1,k,k-4,k,k-3);
    }
  }
  const g=new T.BufferGeometry();
  for(const [name,data] of [['position',p],['normal',n],['uv',uv],['color',c]]){
    g.setAttribute(name,new T.Float32BufferAttribute(data,name==='uv'?2:3));
  }
  g.setIndex(f);
  return g;
}
export function shoreFir(b,parent,{x,y,z,h,angle}){
  const r=random(59138),tint=[0x376948,0x285a4f,0x3e7554,0x417a49,0x326651];
  const base=mat.fir,m=base.clone();
  m.map=needles(true);m.onBeforeCompile=base.onBeforeCompile;
  m.customProgramCacheKey=base.customProgramCacheKey;
  m.alphaToCoverage=true;
  const sprays=new T.InstancedMesh(firTwig(),m,16*9*12);
  const twig=new T.Object3D(),colour=new T.Color();
  let count=0;
  const trunk=[new V(x,y-.58,z),new V(x,y+.4,z),new V(x-.06,y+h*.41,z+.08),
    new V(x+.07,y+h*.74,z+.13),new V(x+.02,y+h*.99,z+.19)];
  const spine=new T.CatmullRomCurve3(trunk);
  limb(b,trunk,[.42,.38,.31,.253,.221,.189,.151,.116,.095,.074,.049,.026,.008],19,r(),0x614435);
  for(let i=0;i<16;i++){
    const t=i/15,arms=9-Math.floor(4*t);
    for(let j=0;j<arms;j++){
      const a=angle+2.38*i+(j+.29*r())*TAU/arms;
      const origin=spine.getPoint(.36+.611*t+.024*r());
      const span=h*(.187-.163*t)*(.82+.36*r());
      const bend=(r()-.5)*.52;
      const at=(d,lift)=>new V(origin.x+span*d*Math.sin(a+d*bend),
        origin.y+lift*span,origin.z+span*d*Math.cos(a+d*bend));
      const points=[origin,at(.26,-.16),at(.62,-.31),at(1,-.267+.12*r())];
      const arm=new T.CatmullRomCurve3(points);
      limb(b,points,[.047,.051,.041,.025,.017,.009,.006].map(w=>w*(1-.72*t)),6,r(),0x604633);
      for(let k=0;k<12;k++){
        const u=(k+.25)/12,side=k%2?1:-1;
        const reach=(.399+.24*span)*(.73+r()*.42)*(1-.34*t);
        twig.position.copy(arm.getPoint(u));
        twig.rotation.set(.53-.49*u-.327*t+.56*(r()-.5),
          a+u*bend+side*(1.23-.96*u),side*(.22+.51*r()),'YXZ');
        twig.scale.set(.8*reach,reach,reach);twig.updateMatrix();
        sprays.setMatrixAt(count,twig.matrix);
        colour.setHex(tint[Math.floor(r()*tint.length)]).multiplyScalar(.56+.42*t+.54*u);
        sprays.setColorAt(count++,colour);
      }
    }
  }
  sprays.count=count;sprays.castShadow=sprays.receiveShadow=true;
  parent.add(sprays);
}

// Young firs on the sheltered side of the gorge, lower than the train.
// Keep both the track envelope and the original points of access clear.
export function saplings(grove,ground){
  const rnd=random(5193921),hues=[0x27513c,0x376941,0x294c42,0x49743a,0x60814c,0x396848];
  const first=grove.length;
  for(let i=0;i<1520;i++){
    const x=rnd()*43-19,z=rnd()*64-42;
    if(x< -15&&z> -7||x>9&&z>8)continue;
    const y=ground(x,z);
    if(y<.77||y>26||laneAt(x,z)>-1.45)continue;
    const dist=trackDistance(x,z);
    if(dist<3.44)continue;
    if(houses.some(h=>setback(h,x,z)<1.89))continue;
    const gradient=Math.hypot(ground(x+.4,z)-ground(x-.4,z),ground(x,z+.4)-ground(x,z-.4));
    if(gradient>2.47)continue;
    const h=(1.7+4.36*rnd())*(z>0?.786:1.07);
    if(dist<10.1&&y+h>(nearestRail(x,z)?.y??21)-.93)continue;
    if(grove.some(t=>(x-t.x)**2+(z-t.z)**2<(.18*(h+t.h)+.21)**2))continue;
    grove.push({x,y,z,h,tint:hues[i%hues.length],angle:rnd()*TAU});
  }
  // Cull after scattering so the remaining trees keep their exact positions.
  for(let i=grove.length-1;i>=first;i--){
    const {x,z,h}=grove[i];
    if(!clearOfGardens(x,z,.277*h+.26))grove.splice(i,1);
  }
  terraceTrees(grove,ground);
  cliffTrees(grove,ground);
}
