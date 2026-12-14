import {fixedInstances} from '../runtime/visibility.js';
import {nearRoad} from '../districts.js';
import {T,V,mix,smooth,random,TAU,mat} from '../atelier.js';
import {houses,shoreHouses,orchard,setback,doorPoint} from '../settlement.js';
import {bedStart,bedEnd,bedRun,bedBack,soilHeight} from '../quay-steps.js';
import {roadMargin} from './pavers.js';
import {understory} from './verges.js';
import {outcrops} from './outcrops.js';
import {bankGarden} from './terraces.js';
import {scree} from './gully.js';
import {hillside} from '../hillside.js';
import {quayDistance} from '../promenade.js';
import {valid} from '../paths.js';
import {trackDistance} from '../rail-line.js';
import {noise,laneAt} from '../terrain.js';

// Rounded, fissured granite with moss on the flatter faces. All rocks use
// the same world-space projections as the river bank they grew out of.
export function crag(){
  const g=new T.IcosahedronGeometry(1,1),p=g.attributes.position;
  const c=[],v=new V();
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i);
    const grain=noise(v.x*5.4+v.y,v.z*6);
    const length=.857+grain*.286;
    v.x*=length;v.z*=length;
    v.y=Math.max(-.86,Math.min(.803,v.y+grain*.169-.07));
    v.x+=v.y*.155;
    p.setXYZ(i,v.x,v.y,v.z);
    const t=.52+.51*grain+.16*v.y;
    c.push(t,t,t);
  }
  g.computeVertexNormals();
  // Keep a plane through the middle of each broken face. Soften its edges.
  const n=g.attributes.normal,from=new V();
  for(let i=0;i<p.count;i++){
    from.fromBufferAttribute(n,i).lerp(v.fromBufferAttribute(p,i).normalize(),.714).normalize();
    n.setXYZ(i,from.x,from.y,from.z);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(c,3));
  return g;
}

// Roots, stones and the planted surface all share one height function.
export function topsoil(x,z,land){
  const floor=land(x,z);
  for(const h of shoreHouses){
    const dx=x-h.x,dz=z-h.z,u=dx*h.cos-dz*h.sin,v=dx*h.sin+dz*h.cos-h.d*.5;
    const inner=bedStart(h),t=(Math.abs(u)-inner)/(bedEnd(h)-inner);
    if(t<0||t>1||v<0)continue;
    const f=(v-bedBack)/(bedRun(h,u)-bedBack);
    if(f<0||f>1)continue;
    return Math.max(floor,soilHeight(h,x,z,t,f,floor,v));
  }
  return floor;
}
// Small embankments close the gap between the cut terrain and the masonry.
// Build each one in the frame of its staircase, following the real quay bend.
function bed(parent,house,side,sample,plant,stone,rnd){
  const inner=bedStart(house),width=bedEnd(house)-inner;
  const mx=22,nz=32,positions=[],colors=[],ix=[];
  function spot(t,f){
    const u=side*(inner+t*width);
    const v=mix(bedBack,bedRun(house,u),f),{x,z}=doorPoint(house,u,v);
    const floor=sample(x,z);
    return {x,z,y:soilHeight(house,x,z,t,f,floor,v),floor,v};
  }
  for(let i=0;i<=nz;i++)for(let j=0;j<=mx;j++){
    const {x,y,z}=spot(j/mx,i/nz);
    const h=.486+.47*noise(x*2,z*2),k=positions.length/3;
    positions.push(x,y,z);colors.push(.173*h,.26*h,.057*h);
    if(i&&j){
      const f=[k-mx-2,k-1,k,k-mx-2,k,k-mx-1];
      ix.push(...(side>0?f:f.reverse()));
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(ix);g.computeVertexNormals();
  const soil=new T.Mesh(g,mat.terrain);
  soil.receiveShadow=soil.castShadow=true;parent.add(soil);
  // Low leaves only at the border. Avoid the railing shoes, the aperture
  // of the front step and the long leaves of the taller plants behind.
  const rim=random(house.seed*901+side*61);
  for(let j=0;j<71;j++){
    const t=j%2?.055+.048*rim():.106+.552*rim();
    const f=j%2?.079+.87*rim():.883+.081*rim();
    const {x,y,z,floor}=spot(t,f);
    if(rim()>.21)plant(x,Math.max(y,floor)-.016,z,.239+.276*rim(),.352+.356*rim());
  }
  for(let i=0;i<163;i++){
    const u=.112+rnd()*.765,v=.061+rnd()*.881;
    const {x,y,z,floor}=spot(u,v);
    const top=Math.max(y,floor),scale=.611+rnd()*.58;
    if(i%13===0&&u>.19&&v>.14&&v<.878){
      const size=.236+rnd()*.387;
      stone(x,top-.082,z,size,size*(.54+rnd()*.38),size*.861);
    }else plant(x,top-.026,z,scale,u<.188?.41+rnd()*.429:v>.71?.328+rnd()*.55:rnd());
  }
}

function clearGround(x,z,r){
  if(quayDistance(x,z)<r+.036||valid(x,z)||Math.abs(x+40)<5.1+r&&z> -47&&z<57)return false;
  if(x>10-r&&x<34+r&&z>27-r&&z<54+r)return false;
  if(x>-54-r&&x< -21+r&&z>-54-r&&z< -10+r)return false;
  if(hillside(x,z)?.distance<.312+r)return false;
  for(const h of houses){
    if(Math.abs(h.x-x)>13+r||Math.abs(h.z-z)>13+r)continue;
    if(setback(h,x,z)<r+.178)return false;
    const u=Math.abs((x-h.x)*h.cos-(z-h.z)*h.sin);
    const v=(x-h.x)*h.sin+(z-h.z)*h.cos-h.d/2;
    if(v<-.02-r)continue;
    const wide=h.yard?.span||h.w/2;
    if(u<wide+r+.49&&v<(h.yard?.length||5)+r+.151)return false;
    if(h.access==='quay'&&u<h.w*.5+.6&&v<h.yard.length+2)return false;
  }
  return true;
}
export function borders(parent,sample,plant){
  const paved=roadMargin(parent.parent??parent);
  const open=(x,z,r)=>!nearRoad(x,z,r+.128)&&clearGround(x,z,r)&&!paved(x,z,r);
  const rnd=random(19722),troupe=[],m=new T.Object3D(),crags=outcrops(sample,open);
  function stone(x,y,z,w,h,d){
    m.position.set(x,y,z);m.scale.set(w,h,d);
    m.rotation.set((rnd()-.5)*.383,TAU*rnd(),(rnd()-.5)*.42,'YXZ');
    m.updateMatrix();
    const hex=[0x7a853b,0x889255,0x657237,0x5b7b4e,0x9a9563][troupe.length%5];
    troupe.push([m.matrix.clone(),new T.Color(hex)]);
  }
  for(const h of shoreHouses)for(const s of [-1,1])bed(parent,h,s,sample,plant,stone,rnd);
  // Loose plants and stones along the foundations and around trees. Screen
  // positions with the same path strips used by point-and-walk.
  function edge(x,z,sz){
    if(!open(x,z,.208*sz))return;
    const y=sample(x,z);
    if(y<.31||y>32)return;
    if(rnd()<.087&&open(x,z,sz*.408))stone(x,y-.1,z,sz*.417,sz*.337,sz*.36);
    else plant(x,y-.036,z,sz,rnd());
  }
  for(const h of houses){
    for(let i=0;i<95;i++){
      const s=i%2?1:-1,w=h.w/2,d=h.d/2;
      const f=.4+rnd()*1.17;
      const u=i%4<2?s*(w+f):(rnd()-.5)*(h.w+2.48);
      const v=i%4<2?(rnd()-.5)*(h.d+2.18):s*(d+f);
      const {x,z}=doorPoint(h,u,v-d);
      edge(x,z,.51+.93*rnd());
    }
  }
  for(const [x,z,paved] of orchard)if(!paved)for(let i=0;i<35;i++){
    const t=rnd()*TAU,d=.48+1.12*rnd();
    edge(x+Math.cos(t)*d,z+Math.sin(t)*d,.617+.747*rnd());
  }
  // Plants in the sliver of soil between the two shop plinths and quay.
  // Keep the sidestreets and the actual approach to each shop clear.
  for(const h of houses.filter(h=>h.shop))for(const side of [-1,1]){
    for(let j=0;j<164;j++){
      const {x,z}=doorPoint(h,side*(h.w*.5+.231+rnd()*3.33),.78-rnd()*6.22);
      edge(x,z,.694+rnd()*.499);
    }
  }
  // Break up the long smooth river cuts with tilted outcrops and ledges.
  const sea=(x,z)=>x> -18&&x<18&&z<43&&z> -41;
  for(let i=0;i<6520;i++){
    const x=(rnd()-.5)*(i%4?230:34),z=rnd()*112-51;
    const y=sample(x,z);
    if(y<-.37||y>32||!open(x,z,.67))continue;
    const gradient=Math.hypot(sample(x+.5,z)-sample(x-.5,z),sample(x,z+.5)-sample(x,z-.5));
    if(gradient<.48&&y>1.7){
      if(i%5===0&&laneAt(x,z)<.13)edge(x,z,.6+rnd()*.831);
      continue;
    }
    if(gradient<.12||trackDistance(x,z)<4.7||laneAt(x,z)>-.6)continue;
    const w=(sea(x,z)?1.572:1.1)*(.33+.77*rnd());
    if(!open(x,z,w+.04))continue;
    if(gradient>1.14&&y>1.05){
      if(rnd()>.44)crags.add(x,y,z,gradient,w*1.12);
    }else if(gradient>.7||y<2.3){
      const h=w*(.43+.57*Math.min(3,gradient))*(.61+.51*rnd());
      stone(x,y-h*.381,z,w,h,w*(.52+.52*rnd()));
      if(y>1.38&&rnd()>.6&&open(x,z,w*1.25))plant(x,y+h*.337,z,1.024*w,rnd());
    }else edge(x,z,1.02+rnd());
  }
  understory({open,land:sample,stone,plant,crags});
  bankGarden(sample,stone,mat.art.plants);
  scree(sample,crags,stone);
  crags.install(parent);
  const mesh=new T.InstancedMesh(crag(),mat.terrain,troupe.length);
  troupe.forEach(([matrix,c],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,c);});
  mesh.castShadow=mesh.receiveShadow=true;
  parent.add(fixedInstances(mesh));
}
