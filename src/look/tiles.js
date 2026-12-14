import {detailLayer} from '../batch-areas.js';
import {T,V,mat,random} from '../atelier.js';

// Local +Z points downhill. Make the clay lip curl down below the
// underlapping course. The dark inset remains visible at grazing angles.
function shingle(){
  const p=[],n=[],uv=[],c=[],ix=[];
  function point(x,y,z,nx,ny,nz,tone){
    p.push(x,y,z);
    n.push(...new V(nx,ny,nz).normalize().toArray());
    uv.push(.52+x*.057,.43+z*.09);
    c.push(tone,tone,tone*.984);
  }
  for(const [x,z] of [[-.498,.858],[-.407,.987],[.076,1.04],[.406,.993],[.498,.905]]){
    const offset=.51-Math.abs(x);
    const k=p.length/3;
    point(x,-.016,0,x*.34,1,-.12,.51);
    point(x,.08+offset*.042,z-.04,x*.56,1,-.12,1.02);
    point(x,.068+offset*.037,z,x*.56,.7,.7,1.24);
    point(x,-.021,z,x*.29,.026,1,.47);
    if(k)for(let j=k;j<k+3;j++)ix.push(j-4,j-3,j,j-3,j+1,j);
    if(k===0||x>.48){
      if(x>0)ix.push(k,k+1,k+3);else ix.push(k+3,k+1,k);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
  g.setAttribute('color',new T.Float32BufferAttribute(c,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(ix);
  return g;
}

export function pantiles(){
  const roofs=[];
  const source=shingle();
  function register(b,atX,y,atZ,w,peak,d,color){
    const vars=random(Math.floor(y*59+w*374+d*771));
    const slope=peak/(w*.5),sec=Math.hypot(1,slope);
    const length=(w*.5+.45)*sec,width=d+1.61;
    const rows=Math.round(length/.361),cols=Math.round(width/.328);
    const run=length/rows,span=width/cols,top=y+peak+.204;
    const tint=new T.Color(color),grain=new T.Color(),world=new T.Matrix4();
    for(const s of [-1,1]){
      const bounds=new T.Box3();
      const X=new V(0,0,-s),Y=new V(s*slope/sec,1/sec,0),Z=new V(s/sec,-slope/sec,0);
      const ridge=new V(atX,y+peak,atZ).applyMatrix4(b.basis);
      const across=new V();
      const pieces=new T.InstancedMesh(source,mat.roof,rows*(cols+1));
      pieces.layers.set(detailLayer);
      let idx=0;
      for(let j=0;j<rows;j++){
        const half=j%2;
        for(let i=0;i<cols+half;i++){
          const x=Math.max(0,i-half*.5),q=Math.min(i+1-half*.5,cols),z=(x+q)*.5-cols/2;
          across.copy(X).multiplyScalar(span*z).addScaledVector(Z,run*j);
          across.y+=top+vars()*.004;
          across.x+=atX;across.z+=atZ;
          world.makeBasis(X,Y,Z).scale(new V(span*(q-x),run*(1.+vars()*.35),run));
          world.setPosition(across).premultiply(b.basis);
          pieces.setMatrixAt(idx,world);
          const light=.873+.32*vars();
          grain.copy(tint).multiplyScalar(light);
          grain.b*=.86+.24*vars();
          pieces.setColorAt(idx++,grain);
          bounds.expandByPoint(new V().setFromMatrixPosition(world));
        }
      }
      pieces.count=idx;pieces.receiveShadow=true;pieces.visible=false;
      const facing=Y.clone().transformDirection(b.basis);
      roofs.push({pieces,bounds,facing,ridge});
    }
  }
  function install(parent){
    for(const {pieces} of roofs)parent.add(pieces);
    const view=new V();
    return camera=>{
      const range=Math.min(94,31.4*camera.projectionMatrix.elements[5]);
      for(const {pieces,bounds,facing,ridge} of roofs){
        pieces.visible=bounds.distanceToPoint(camera.position)<range&&
          view.subVectors(camera.position,ridge).dot(facing)>-.2;
      }
    };
  }
  return {register,install};
}
