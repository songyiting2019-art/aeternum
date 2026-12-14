import {paddedView,viewVolume,publishInstances} from '../runtime/visibility.js';
import {detailLayer} from '../batch-areas.js';
import {T,V,TAU,random,mat} from '../atelier.js';
import {gardenExits} from '../settlement.js';
import {specimen} from './botany.js';

const greens=[0x33633a,0x647f2f,0x41682c,0x778c31,0x6f8134,0x345238];
const geranium=[0xcd1639,0xef2b3b,0xe33d2f,0xffae82,0xffe8ae,0xb973d7,0xed8293,0xff8251];
const herbs=[0xb799ef,0xfff3db,0x8072ce,0xc2b0f6,0xf3dfa9];
const wild=[0xffefbf,0xfff3de,0xffecdb,0xf9c751,0xcea6ed];
const draw=(rnd,colors)=>colors[Math.floor(rnd()*colors.length)];

// Preserve the planting range of each patch. Test the actual flowers in
// active patches too, including enough space for the full wind displacement.
function instancer(group,beds){
  const batches=[];
  const nextView=paddedView(.8);
  let extent=0;
  for(const [kind,cells] of beds){
    const capacity=cells.reduce((n,cell)=>n+cell.items.length,0);
    const mesh=new T.InstancedMesh(specimen(kind),mat.leaf,capacity);
    mesh.layers.set(detailLayer);
    mesh.receiveShadow=true;
    mesh.frustumCulled=false;
    mesh.count=0;mesh.visible=false;
    mesh.setColorAt(0,new T.Color(1,1,1));
    group.add(mesh);
    const distance={posy:41,stem:33,fern:24,ivy:38,moss:20,lance:31,spires:36,straw:25,stars:25,sedge:27,vine:31,bush:40,crown:24}[kind];
    const reach=distance+5;
    mesh.geometry.computeBoundingSphere();
    for(const cell of cells)for(const item of cell.items){
      item.bounds=mesh.geometry.boundingSphere.clone().applyMatrix4(item.m);
      item.bounds.radius+=.21;
      // Active patch centres lie within reach of the last selection origin.
      extent=Math.max(extent,reach+item.bounds.center.distanceTo(cell.p)+item.bounds.radius);
    }
    batches.push({mesh,cells,range:reach**2});
  }
  const last=new V(0,-1e3,0),lastDir=new V(),dir=new V(),diff=new V();
  const volume=viewVolume(),previous=new T.Matrix4(),projection=new T.Matrix4();
  return camera=>{
    const here=camera.position;
    camera.getWorldDirection(dir);
    if(previous.equals(camera.matrixWorld)&&projection.equals(camera.projectionMatrix))return;
    previous.copy(camera.matrixWorld);
    const refresh=last.distanceToSquared(here)>=1.44||lastDir.dot(dir)<=.996||!projection.equals(camera.projectionMatrix);
    projection.copy(camera.projectionMatrix);
    if(refresh){last.copy(here);lastDir.copy(dir);}
    const frustum=nextView(volume(camera),last,extent,refresh);
    if(!frustum)return;
    const reach=Math.cos(Math.atan(Math.hypot(1,camera.aspect)/camera.projectionMatrix.elements[5])+.23);
    for(const {mesh,cells,range} of batches){
      let count=0;
      for(const cell of cells){
        if(refresh){
          diff.subVectors(cell.p,here);
          cell.active=diff.lengthSq()<range&&diff.dot(dir)+8.4>reach*diff.length();
        }
        if(!cell.active)continue;
        for(const {m,c,bounds} of cell.items){
          if(!frustum.intersectsSphere(bounds))continue;
          mesh.setMatrixAt(count,m);mesh.setColorAt(count++,c);
        }
      }
      mesh.visible=count>0;
      publishInstances(mesh,count);
    }
  };
}
export function nursery(collect=null){
  const byKind=new Map(),rnd=random(12419);
  const placement=new T.Object3D(),position=new V();
  function plant(kind,x,y,z,scale,shade,frame=null,angle=rnd()*TAU,tall=1){
    placement.position.set(x,y,z);placement.rotation.y=angle;
    placement.scale.set(scale,scale*tall,scale);placement.updateMatrix();
    const m=placement.matrix.clone();
    if(frame)m.premultiply(frame);
    position.setFromMatrixPosition(m);
    if(!frame&&kind!=='vine'&&gardenExits.some(a=>{
      const dx=x-a.x,dz=z-a.z;
      if(Math.abs(dx)>2||Math.abs(dz)>2)return false;
      const along=a.dx*dx+a.dz*dz;
      return along>-.15&&along<.99+.46*scale&&Math.abs(dx*a.dz-dz*a.dx)<.47+.43*scale;
    }))return;
    const color=new T.Color(shade);
    if(collect)collect(kind,m,color);
    else insert(kind,m,color);
  }
  function insert(kind,m,c){
    position.setFromMatrixPosition(m);
    const cx=Math.floor(position.x/8),cz=Math.floor(position.z/8),cy=Math.floor(position.y/8);
    const key=cx+','+cy+','+cz;
    if(!byKind.has(kind))byKind.set(kind,new Map());
    const cells=byKind.get(kind);
    if(!cells.has(key))cells.set(key,{p:new V(cx*8+4,cy*8+4,cz*8+4),items:[],active:false});
    cells.get(key).items.push({m,c});
  }
  function adopt(groups){
    for(const [kind,data] of groups)for(let i=0;i<data.length;i+=19)
      insert(kind,new T.Matrix4().fromArray(data,i),new T.Color().fromArray(data,i+16));
  }
  function flowers(seed){
    const rng=random(Math.imul(seed,487729)+871799);
    const palette=rng()<.23?herbs:rng()<.24?wild:geranium;
    const start=Math.floor(rng()*palette.length),density=.45+rng()*.39;
    const phase=rng()*TAU,spacing=4.3+rng()*3.1;
    return (b,x,y,z,factor)=>{
      const lush=.5+.5*Math.cos(x*spacing+z*3.91+phase);
      const size=.572+.261*lush+rng()*.25;
      const kind=palette===wild||rng()<.164;
      plant(rng()<.12?'sedge':'bush',x,y,z,size,draw(rng,greens),b.basis,rng()*TAU,.69+.54*rng());
      if(rng()>density*(.62+.62*lush))return;
      const a=rng()*TAU,height=.706+factor*.321+rng()*.427+.136*lush;
      const c=palette[(start+(rng()>.905?2:rng()>.56?1:0))%palette.length];
      const spike=!kind&&(palette===herbs?rng()<.713:rng()<.103);
      plant(spike?'spires':kind?'stars':'posy',x,y,z,size,c,b.basis,a,height);
      plant(spike?'lance':kind?'straw':'stem',x,y,z,size,draw(rng,greens),b.basis,a,height);
    };
  }
  function box(b,x,y,z,w){
    const p=b.basis.elements;
    const v=Math.abs(Math.round((p[12]*16+p[14]*11+y+x)*53));
    const rand=random(1324+Math.imul(v,162741));
    const cluster=flowers(v),n=Math.ceil(w/(.176+rand()*.083));
    const point=rand();
    for(let i=0;i<n;i++){
      const u=x+((i+.234+rand()*.53)/n-.5)*w,level=y+.104;
      cluster(b,u,level,z+(rand()-.33)*.14,.19+rand()*.315);
      if(rand()<.072+point*.179)plant('vine',u,level+.052,z+.201,.38+rand()*.925,
        draw(rand,greens),b.basis,(rand()-.5)*.69,.76+rand()*.46);
    }
  }
  // Root ivy behind the coping. Its stems cross the stone in the frame of
  // the planter so the trailing tips never appear detached at street level.
  function spill(b,x,y,z,soil,size,seed){
    const rand=random(seed);
    for(let j=-1;j<=1;j++){
      const u=x+j*.104,tip=u+j*.048;
      const start=new V(u,soil-.026,z-.253),crest=new V(u,y+.024,z-.19);
      const end=new V(tip,y+.015,z+.036);
      const shade=draw(rand,greens);
      b.beam(start,crest,.007,shade,mat.outdoor,5,true);
      b.beam(crest,end,.007,shade,mat.outdoor,5,true);
      plant('bush',u,y+.05,z-.11,.5+rand()*.16,shade,b.basis,rand()*TAU);
      // A high retaining wall allows longer runners, not wider leaves
      // hanging out into the pedestrian strip below.
      const length=size*(j===0?1.21:.48+rand()*.44),spread=Math.min(.925,length);
      plant('ivy',tip,end.y,end.z,spread,draw(rand,greens),b.basis,j*.4,length/spread);
      if(j!==1)plant('vine',u+.032,end.y,end.z,spread*.77,draw(rand,greens),b.basis,.141+j*.44,length/spread);
    }
  }
  function verge(x,y,z,size,choice){
    if(choice<.32){
      const angle=rnd()*TAU;
      plant('stars',x,y,z,size,draw(rnd,wild),null,angle);
      plant('straw',x,y,z,size,draw(rnd,greens),null,angle);
    }
    const kind=choice>.92?'fern':choice>.72?'bush':'sedge';
    plant(kind,x,y,z,size,draw(rnd,greens));
  }
  function install(parent){
    const cells=Array.from(byKind,([k,bins])=>[k,Array.from(bins.values())]);
    byKind.clear();
    return instancer(parent,cells);
  }
  function crown(frame,shade){
    plant('crown',0,0,0,1,shade,frame,0);
  }
  function trail(x,y,z,scale,angle){
    plant('vine',x,y,z,scale,draw(rnd,greens),null,angle,1.55);
  }
  function creeper(b,holes,width,seed){
    const rng=random(Math.imul(seed,374759393));
    for(const hole of holes){
      if(hole.door||hole.through)continue;
      const {x,w,flowers,bottom}=hole;
      // Start behind the return of the sill, or behind the lip of the
      // flower box, so the runner has a support even when seen from below.
      const lush=rng();
      if(lush<(flowers?.24:.719))continue;
      const full=bottom>3&&lush>.84,side=rng()<.5?-1:1;
      const n=full?9:flowers?4:3;
      for(let j=0;j<n;j++){
        const dx=(rng()-.5)*(full?.97:.52),size=.436+.724*rng();
        const l=full?.539+rng()*1.243:flowers?.43+.59*rng():.36+.341*rng();
        const u=x+w*(full?dx:dx+side*.226);
        const top=flowers?bottom+.093:bottom-.158;
        const reach=flowers?.514:.283;
        plant('ivy',u,top,reach,size,draw(rng,greens),b.basis,dx*.85,l/size);
      }
    }
    if(rng()>.593){
      const s=rng()<.5?1:-1;
      const u=s*(width*.5-.378);
      if(holes.some(h=>h.door&&Math.abs(h.x-u)<1.337))return;
      const n=1+Math.floor(3*rng());
      for(let i=0;i<n;i++){
        const h=4.66+i*.476;
        for(let k=0;k<4;k++){
          const scale=.61+.679*rng(),dx=s*(.12-rng()*.373),z=i===0?.145:.014;
          // Grow out of the plaster and over the timber moulding.
          plant('ivy',u+dx,h,z,scale,draw(rng,greens),b.basis,.52-rng(),.77+rng());
        }
      }
    }
  }
  function rubble(b,x,y,z,seed){
    const rng=random(Math.imul(seed,2747636419));
    for(let i=0;i<6;i++){
      const u=x+(rng()-.5)*.416;
      const scale=.246+.461*rng();
      const c=draw(rng,[0x466028,0x546928,0x617e2b,0x52612d]);
      plant('moss',u,y+.005,z+.016,scale,c,b.basis,(rng()-.5)*.91,.61+.26*rng());
      if(i%3===0)plant('sedge',u,y+.018,z+.031,.204*scale,draw(rng,greens),b.basis,rng()*TAU);
    }
  }
  return {box,verge,flowers,install,crown,trail,spill,creeper,rubble,adopt};
}
