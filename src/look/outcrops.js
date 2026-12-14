import {fixedInstances} from '../runtime/visibility.js';
import {instanceRanges} from '../batch-areas.js';
import {T,V,TAU,mat,random} from '../atelier.js';

// A fluted spur runs down a slope from an eroded cap. Width and centre
// line change along the seam. Hard folds break the light at the sides.
function spur(){
  const p=[],c=[],i=[],n=10;
  const rings=[[0,.8],[.12,1],[.56,.93],[.74,.72],[.94,.64],[1,.43]];
  const rng=random(3177);
  for(const [y,r] of rings)for(let j=0;j<n;j++){
    const angle=(j+.195*rng())*TAU/n;
    const t=r*(.858+.294*rng());
    const x=t*Math.sin(angle)+.19*Math.sin(y*4);
    const z=t*Math.cos(angle)-.13*Math.sin(y*7);
    const l=p.length/3;
    p.push(x,y+.047*rng()+.044*z,z);
    const v=.29+y*.52+rng()*.26;
    c.push(.21*v,.3*v,.078*v);
    if(l<n)continue;
    const next=j===n-1?l+1-n:l+1;
    i.push(l-n,next-n,l,l,next-n,next);
  }
  for(let j=1;j<n-1;j++){
    const k=p.length/3-n;
    i.push(k,k+j,k+j+1);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('color',new T.Float32BufferAttribute(c,3));
  g.setIndex(i);g.computeVertexNormals();
  // Retain the same crest points where the three streams of ivy begin.
  // All distant faces use the original colour, position and smooth normal.
  const count=i.length,columns=[0,2,4,5,6,8];
  for(const [a,b] of [[0,2],[2,4],[4,5]])for(const [j,k] of columns.entries()){
    const l=columns[(j+1)%columns.length];
    i.push(a*n+k,a*n+l,b*n+k,b*n+k,a*n+l,b*n+l);
  }
  for(let j=1;j<columns.length-1;j++)i.push(5*n,5*n+columns[j],5*n+columns[j+1]);
  g.setIndex(i);
  return {geometry:g,count};
}
export function outcrops(land,open){
  const matrices=[],rng=random(7332);
  const {geometry,count}=spur(),vertices=geometry.attributes.position;
  const shoots=random(37244);
  function growth(matrix,forward,w){
    // The crests are not level. Read points from the real outer rim so a
    // hanging vine and its root remain in contact even on a very tall spur.
    const angle=Math.atan2(-forward.x,-forward.z);
    const pt=k=>new V().fromBufferAttribute(vertices,vertices.count-10+k).applyMatrix4(matrix);
    for(const k of [4,5,6]){
      const a=pt(k),p=pt(k-1);
      if(a.y<1||a.y>26||shoots()<.29)continue;
      for(let j=0;j<3;j++){
        const v=a.clone().lerp(p,shoots());
        const size=.82+Math.min(1.62,w)*shoots()*1.37;
        if(!open(v.x,v.z,size*.186))continue;
        mat.art.plants.trail(v.x,v.y-.037,v.z,size,angle);
        if(j===0)mat.art.plants.verge(v.x,v.y-.049,v.z,size*.67,.934);
      }
    }
  }
  // Orient local Z into the slope. The base of each seam extends below
  // the bed or into the next layer. Never balance a boulder on a cliff.
  function add(x,y,z,g,w,planted=false){
    const dx=land(x+.5,z)-land(x-.5,z),dz=land(x,z+.5)-land(x,z-.5);
    const forward=new V(dx,0,dz).normalize(),right=new V(forward.z,0,-forward.x);
    if(!open(x,z,1.24*w))return;
    const top=new V(x,y-.21*w,z);
    const foot=top.clone().addScaledVector(forward,-w*.92);
    if(!open(foot.x,foot.z,w))return;
    const extent=Math.max(2.1*w,y-land(foot.x,foot.z)+1.16*w,
      Math.min((y+1.24)*1.04,g*w*1.34))+w*.67;
    for(let j=0;j<3;j++){
      const side=j===0?0:(j===1?1:-1);
      const base=foot.clone().addScaledVector(right,side*(.55+.31*rng())*w);
      base.y-=extent;
      const reach=extent*(j===0?1:.46+.45*rng());
      const u=right.clone().multiplyScalar((j===0?.87:.57)*w);
      const v=forward.clone().multiplyScalar((.47+.264*rng())*w);
      const along=forward.clone().multiplyScalar(w*(j===0?.694:.41)).addScaledVector(right,(rng()-.44)*w*1.16);
      along.y=reach;
      const matrix=new T.Matrix4().makeBasis(u,along,v).setPosition(base);
      matrices.push(matrix);
      if(planted)growth(matrix,forward,w);
    }
  }
  function install(group){
    if(!matrices.length)return;
    const mesh=new T.InstancedMesh(geometry,mat.terrain,matrices.length);
    matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));
    instanceRanges(mesh,count);
    mesh.castShadow=mesh.receiveShadow=true;
    group.add(fixedInstances(mesh));
  }
  return {add,install};
}
