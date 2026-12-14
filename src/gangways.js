import {T} from './atelier.js';
import {vestibule} from './coach-path.js';

// Each bellows is attached to both end walls. Reuse one buffer and the
// current train transforms so the floor meets both cars even on a bend.
export function gangways(parent,train){
  const spans=[],indices=[],tints=[],samples=[];
  const uv=[[-1,0],[1,0],[1,1],[-1,1]];
  for(let i=2;i<train.length;i++){
    const span=[];
    spans.push(span);
    const n=10;
    for(let j=0;j<=n;j++){
      const rib=j%2?.069:0;
      for(const [v,top] of uv){
        const x=v*(.674+rib),h=top?3.738+rib:1.574;
        const id=samples.length;
        samples.push({a:new T.Vector3(vestibule,h,x),b:new T.Vector3(-vestibule,h,x),t:j/n});
        span.push(id);
        const colour=new T.Color(top?j%2?0x201f27:0x584337:j%2?0x49322b:0x856449);
        tints.push(colour.r,colour.g,colour.b);
      }
      if(j===0)continue;
      for(let k=0;k<4;k++){
        const a=(j-1)*4+k,b=(j-1)*4+(k+1)%4;
        indices.push(span[a],span[a+4],span[b],span[b],span[a+4],span[b+4]);
      }
    }
  }
  const geometry=new T.BufferGeometry();
  const pos=new T.BufferAttribute(new Float32Array(samples.length*3),3);
  pos.setUsage(T.DynamicDrawUsage);
  geometry.setIndex(indices);geometry.setAttribute('position',pos);
  geometry.setAttribute('color',new T.Float32BufferAttribute(tints,3));
  const material=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:14,flatShading:true});
  const mesh=new T.Mesh(geometry,material);
  mesh.name='coach-gangways';mesh.frustumCulled=false;
  parent.add(mesh);
  const a=new T.Vector3(),b=new T.Vector3();
  return visible=>{
    mesh.visible=visible;
    if(!visible)return;
    for(let i=1;i<train.length;i++)train[i].updateMatrix();
    for(const [i,span] of spans.entries()){
      for(const id of span){
        const s=samples[id];
        a.copy(s.a).applyMatrix4(train[i+2].matrix);
        b.copy(s.b).applyMatrix4(train[i+1].matrix);
        a.lerp(b,s.t);pos.setXYZ(id,a.x,a.y,a.z);
      }
    }
    pos.needsUpdate=true;
  };
}
