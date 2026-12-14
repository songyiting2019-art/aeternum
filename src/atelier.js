import {recordShape} from './runtime/shape-instances.js';
// Small, repeated architectural parts share geometry and are baked into a few static draws.
import * as T from '../vendor/three.module.min.js';
import {MeshBuffer} from './runtime/mesh-buffer.js';
import {bevelIndices} from './chamfer.js';
import {random} from './math.js';
import {recordPart,addAreas,geometryFor,fixedAreas} from './batch-areas.js';
export {T};
export const V = T.Vector3, PI = Math.PI, TAU = 2 * PI;
export {clamp,mix,smooth,random} from './math.js';
const rnd = random(301);
export const snow = {value:0};

function surface(kind) {
  const c=document.createElement('canvas'), n=512;
  c.width=c.height=n;
  const g=c.getContext('2d');
  g.fillStyle='#62594d'; g.fillRect(0,0,n,n);
  if(kind==='wood'){
    g.fillStyle='#d6c2a9'; g.fillRect(0,0,n,n);
    for(let i=0;i<1500;i++){
      const y=rnd()*n;
      g.strokeStyle='rgba(55,24,15,'+rnd()*.22+')';
      g.beginPath(); g.moveTo(0,y); g.bezierCurveTo(260,y+17*rnd(),235,y-15*rnd(),512,y); g.stroke();
    }
  } else {
    const tile=kind==='roof', h=tile?32:64, w=tile?64:128;
    for(let j=0;j<n/h;j++){
      let x=-(j%2)*w/2;
      for(let k=0;k<n/w;k++){
        const width=tile?w:k===n/w-1?n-j%2*w/2-x:w+rnd()*52-26;
        const y=j*h, d=rnd()*44+175;
        for(const xx of [x,x+n]){
          g.fillStyle='rgb('+d+','+(d-4)+','+(d-10)+')';
          g.beginPath(); g.roundRect(xx+1,y+1,width-2,h-2,tile?[1,1,13,13]:3); g.fill();
          g.fillStyle='#fff8df58'; g.fillRect(xx+3,y+2,width-7,2);
          g.fillStyle='#110e1b44'; g.fillRect(xx+4,y+h-5,width-8,3);
          if(!tile) for(let s=0;s<55;s++){
            g.fillStyle=rnd()<.5?'#352a2010':'#ffffee1a';
            g.fillRect(xx+3+rnd()*(width-15),y+4+rnd()*(h-10),rnd()*12,rnd()*8);
          }
        }
        x+=width;
      }
    }
  }
  const pixels=g.getImageData(0,0,n,n);
  for(let k=0;k<pixels.data.length;k+=4){
    const grain=(rnd()-.5)*(kind==='stone'?40:22);
    for(let j=0;j<3;j++) pixels.data[k+j]+=grain;
  }
  g.putImageData(pixels,0,0);
  const map=new T.CanvasTexture(c);
  map.wrapS=map.wrapT=T.RepeatWrapping; map.anisotropy=4; map.colorSpace=T.SRGBColorSpace;
  return map;
}

// Exposure to snowfall is stored per vertex. Interior materials never take snow.
export function finish(opts={}, exposed=false) {
  const m=new T.MeshPhongMaterial({vertexColors:true,shininess:8,specular:0x161719,...opts});
  if(exposed){
    m.onBeforeCompile=shader=>{
      shader.uniforms.uSnow=snow;
      shader.vertexShader='uniform float uSnow; varying float frost;\n'+shader.vertexShader
        .replace('#include <begin_vertex>',`#include <begin_vertex>
        vec3 n=normalize(mat3(modelMatrix)*normal);
        float patches=sin(position.x*2.5+sin(position.z*3.4))*cos(position.z*2.8);
        frost=smoothstep(.05,.7,uSnow*(n.y+.12*patches+.11))*smoothstep(.01,.26,n.y);`);
      shader.fragmentShader='varying float frost;\n'+shader.fragmentShader
        .replace('#include <color_fragment>',`#include <color_fragment>
        diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.82,.91,1.),frost*.98);`);
    };
    m.customProgramCacheKey=()=>'frost';
  }
  return m;
}
let original;
export function painted(){
  if(original)return original;
  const stone=surface('stone'),wood=surface('wood'),roof=surface('roof');
  original={
  stone:finish({map:stone,bumpMap:stone,bumpScale:.065},true),
  inner:finish({map:stone,bumpMap:stone,bumpScale:.065}),
  wood:finish({map:wood,bumpMap:wood,bumpScale:.045}),
  roof:finish({map:roof,bumpMap:roof,bumpScale:.12,shininess:16},true),
  plain:finish(), outdoor:finish({},true),
  brass:finish({shininess:42,specular:0xffdf97}),
  lit:new T.MeshBasicMaterial({vertexColors:true}),
  };
  return original;
}
// Constructors read the active palette only while building a scene.
export let mat;
export function assemble(materials,build){
  const previous=mat;
  mat=materials;
  try{return build();}finally{mat=previous;}
}
// The offline baker and the on-demand painted comparison are synchronous.
export function buildNow(stages){
  let step;
  do{step=stages.next();}while(!step.done);
  return step.value;
}
const unitBox=new T.BoxGeometry(), tubes=new Map(), rounds=new Map();
const bevels=bevelIndices(unitBox);
const transform=new T.Matrix4(), norm=new T.Matrix3(), point=new V(), tint=new T.Color();
const rot=new T.Quaternion(), euler=new T.Euler(), size=new V(), up=new V(0,1,0);
const origin=new V(),axis=new V(),faceNormal=new V();
// The stock cylinder repeats the very same centre point for each
// triangle in a cap. Merge only exact matches, retaining the UV seam
// and both normals at the rim. This runs once per cached primitive.
function shareCentres(geo){
  const attrs=Object.values(geo.attributes),p=geo.attributes.position;
  const index=geo.index.array,remap=new Uint32Array(p.count);
  let top,bottom,count=0;
  for(let i=0;i<p.count;i++){
    if(!p.getX(i)&&!p.getZ(i)&&Math.abs(geo.attributes.normal.getY(i))===1){
      const above=p.getY(i)>0,other=above?top:bottom;
      if(other!==undefined){remap[i]=other;continue;}
      if(above)top=count;else bottom=count;
    }
    remap[i]=count;
    for(const a of attrs)a.copyAt(count,a,i);
    count++;
  }
  for(let i=0;i<index.length;i++)index[i]=remap[index[i]];
  for(const a of attrs)a.count=count;
  for(const a of attrs)a.array=a.array.subarray(0,count*a.itemSize);
  return geo;
}
export class Batch {
  constructor(districts=false){
    this.parts=new Map();this.basis=new T.Matrix4();
    this.regions=districts&&!!mat?.art;this.detail=0;
  }
  nearby(draw,detail=2){
    const saved=this.detail;
    this.detail=detail;draw();this.detail=saved;
  }
  // Place a whole facade in local coordinates without a draw call per house.
  at(x=0,y=0,z=0,yaw=0){
    this.basis.makeRotationY(yaw).setPosition(x,y,z);return this;
  }
  buffer(material){
    if(!this.parts.has(material)) this.parts.set(material,new MeshBuffer());
    return this.parts.get(material);
  }
  // Convex, planar cut faces. Like part(), these stay in the material batch.
  // Keep texture scale and phase in metres across multiple slabs and corners.
  face(points,color,material,uv=null){
    const out=this.buffer(material),base=out.vertices;
    origin.fromArray(points[0]);
    axis.fromArray(points[1]).sub(origin);
    faceNormal.fromArray(points.at(-1)).sub(origin).crossVectors(axis,faceNormal);
    if(faceNormal.lengthSq()<1e-17)return;
    faceNormal.transformDirection(this.basis);
    tint.set(color);
    const flat=Math.abs(faceNormal.y)>.72;
    const mapped=material.map||material===mat.pane;
    out.reserve(points.length,(points.length-2)*3,mapped);
    const {positions,normals,colors,indices,texcoords}=out;
    for(let i=0;i<points.length;i++){
      point.fromArray(points[i]).applyMatrix4(this.basis);
      const j=out.vertices++*3;
      positions[j]=point.x;positions[j+1]=point.y;positions[j+2]=point.z;
      normals[j]=faceNormal.x;normals[j+1]=faceNormal.y;normals[j+2]=faceNormal.z;
      colors[j]=tint.r;colors[j+1]=tint.g;colors[j+2]=tint.b;
      if(mapped){
        texcoords[out.mapped++]=uv?uv[i][0]:flat?point.x/3:(point.x*faceNormal.z-point.z*faceNormal.x)/3;
        texcoords[out.mapped++]=uv?uv[i][1]:flat?point.z/3:point.y/3;
      }
      if(i>=2){
        indices[out.elements++]=base;indices[out.elements++]=base+i-1;indices[out.elements++]=base+i;
      }
    }
    if(this.regions)recordPart(out,base,this.detail);
  }
  part(geo,material,color,x,y,z,w=1,h=1,d=1,rotation=null,tile=null,cut=0){
    const out=this.buffer(material),base=out.vertices;
    const {position,normal,uv}=geo.attributes;
    if(!rotation)rot.identity();
    else if(rotation.isQuaternion)rot.copy(rotation);
    else rot.setFromEuler(euler.set(rotation[0],rotation[1],rotation[2],'YXZ'));
    transform.compose(point.set(x,y,z),rot,size.set(w,h,d)).premultiply(this.basis); norm.getNormalMatrix(transform);
    tint.set(color);
    // The generated primitives are tightly packed, unnormalised arrays.
    // Transform each point once. Avoid constructing and rereading several
    // Three.js vectors for every vertex of every little piece of joinery.
    const m=transform.elements,l=norm.elements;
    const pos=position.array,nr=normal.array,tx=uv?.array;
    const pane=material===mat.pane,mapped=material.map||pane;
    const roof=mat.art&&material===mat.roof&&rotation?.[2];
    const wood=mat.art&&(material===mat.wood||material===mat.burl);
    const baseWood=wood&&material===mat.burl&&y<0;
    const offset=wood?(x*.37+y*.73+z*.49)%1:0;
    const sx=cut?1-2*cut/w:1,sy=cut?1-2*cut/h:1,sz=cut?1-2*cut/d:1;
    const index=cut?bevels:geo.index?.array;
    out.reserve(position.count,index?.length??position.count,mapped);
    const {positions,normals,colors,texcoords,indices}=out;
    let vtx=base*3,coord=out.mapped;
    for(let j=0,k=0;j<pos.length;j+=3,k+=2,vtx+=3){
      const u=nr[j],v=nr[j+1],s=nr[j+2];
      const a=pos[j]*(u?1:sx),b=pos[j+1]*(v?1:sy),c=pos[j+2]*(s?1:sz);
      positions[vtx]=m[0]*a+m[4]*b+m[8]*c+m[12];
      positions[vtx+1]=m[1]*a+m[5]*b+m[9]*c+m[13];
      positions[vtx+2]=m[2]*a+m[6]*b+m[10]*c+m[14];
      const nx=l[0]*u+l[3]*v+l[6]*s,ny=l[1]*u+l[4]*v+l[7]*s,nz=l[2]*u+l[5]*v+l[8]*s;
      const inv=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1);
      normals[vtx]=nx*inv;normals[vtx+1]=ny*inv;normals[vtx+2]=nz*inv;
      colors[vtx]=tint.r;colors[vtx+1]=tint.g;colors[vtx+2]=tint.b;
      if(!mapped)continue;
      if(pane){texcoords[coord++]=tx[k];texcoords[coord++]=tx[k+1];continue;}
      if(baseWood){texcoords[coord++]=tx[k]*11;texcoords[coord++]=tx[k+1]*.52;continue;}
      const top=Math.abs(v)>.8;
      const tu=tile?.[0]??(Math.abs(u)>.8?d:w)/3,tv=tile?.[1]??(top?d:h)/3;
      const U=tx[k]*tu,W=tx[k+1]*tv;
      if(roof&&top){texcoords[coord++]=W*.59;texcoords[coord++]=Math.sign(roof)*U*.59;}
      else if(wood&&tu<tv&&geo===unitBox){texcoords[coord++]=W+offset;texcoords[coord++]=-U+offset;}
      else{texcoords[coord++]=U+offset;texcoords[coord++]=W+offset;}
    }
    out.mapped=coord;
    out.vertices+=position.count;
    if(index)for(let k=0;k<index.length;k++)indices[out.elements++]=base+index[k];
    else for(let k=0;k<position.count;k++)indices[out.elements++]=base+k;
    if(this.regions){
      const part=recordPart(out,base,this.detail,geo,transform,cut);
      if(w>0&&h>0&&d>0){
        if(cut&&geo===unitBox&&!tile&&(material===mat.wood||material===mat.dressed))
          recordShape(part,geo,m,[sx,sy,sz,w/3,h/3,d/3,offset]);
        else if(!cut&&!mapped&&material===mat.brass&&
          (geo===unitBox||geo.isBufferGeometry&&['CylinderGeometry','SphereGeometry'].includes(geo.type)))
          recordShape(part,geo,m);
      }
    }
  }
  box(x,y,z,w,h,d,c,m=mat.plain,r=null,cut){
    if(cut===undefined&&mat.art){
      const size=Math.min(w,h,d),long=Math.max(w,h,d);
      if(size>=.029&&long>.148&&(m===mat.wood||m===mat.burl))cut=Math.min(.029,size*.186);
      else if(size>=.031&&long>.084&&m===mat.dressed)cut=Math.min(.023,size*.194);
      else if(size>.049&&long>.46&&m===mat.brass)cut=Math.min(.012,size*.139);
    }
    this.part(unitBox,m,c,x,y,z,w,h,d,r,null,cut?Math.min(cut,w*.34,h*.34,d*.34):0);
  }
  cyl(x,y,z,top,bottom,h,c,m=mat.plain,s=16,r=null,open=false){
    const key=s+':'+top/bottom+':'+open;
    if(!tubes.has(key)){
      const tube=new T.CylinderGeometry(top/bottom,1,1,s,1,open);
      tubes.set(key,open?tube:shareCentres(tube));
    }
    this.part(tubes.get(key),m,c,x,y,z,bottom,h,bottom,r,[TAU*bottom/3,h/3]);
  }
  oval(x,y,z,w,h,d,c,m=mat.plain,r=null,s=8){
    if(!rounds.has(s))rounds.set(s,new T.SphereGeometry(1,s,Math.max(4,s/2)));
    this.part(rounds.get(s),m,c,x,y,z,w,h,d,r);
  }
  beam(a,b,r,c,m=mat.plain,s=6,open=false){
    const dir=new V().subVectors(b,a), len=dir.length();
    const p=a.clone().lerp(b,.5);
    this.cyl(p.x,p.y,p.z,r,r,len,c,m,s,new T.Quaternion().setFromUnitVectors(up,dir.normalize()),open);
  }
  build(parent,shadow=true){
    const group=new T.Group(); parent.add(group);
    for(const [material,part] of this.parts){
      const {p,i,areas}=part;
      const cast=shadow&&material!==mat.lit&&material!==mat.socket&&material!==mat.pane&&material!==mat.glaze;
      if(areas&&i.length>33000){
        addAreas(group,part,areas,material,cast,i);
        part.release();
        continue;
      }
      const geo=geometryFor(part);
      const Index=p.length/3>65535?Uint32Array:Uint16Array;
      geo.setIndex(new T.BufferAttribute(new Index(i),1));
      part.release();
      const mesh=new T.Mesh(geo,material);
      // Positions are already local to the returned group. Its transform
      // carries all the materials, including the moving doors and rods.
      mesh.matrixAutoUpdate=false;
      mesh.castShadow=cast; mesh.receiveShadow=true;
      group.add(mesh);
    }
    if(this.regions)fixedAreas(group);
    this.parts.clear();this.at();
    return group;
  }
}
export function glow(parent,x,y,z,scale,color=0xffa140){
  if(!glow.texture){
    const c=document.createElement('canvas'); c.width=c.height=128;
    const g=c.getContext('2d'), ramp=g.createRadialGradient(64,64,0,64,64,64);
    for(const [u,a] of [[0,1],[.09,.66],[.26,.27],[.56,.073],[1,0]]) ramp.addColorStop(u,'rgba(255,255,255,'+a+')');
    g.fillStyle=ramp; g.fillRect(0,0,128,128);
    glow.texture=new T.CanvasTexture(c);
  }
  const sprite=new T.Sprite(new T.SpriteMaterial({map:glow.texture,color,blending:T.AdditiveBlending,depthWrite:false,transparent:true}));
  sprite.position.set(x,y,z); sprite.scale.setScalar(scale); parent.add(sprite); return sprite;
}
