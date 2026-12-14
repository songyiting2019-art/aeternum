import * as T from '../../vendor/three.module.min.js';

// Register only immutable transforms. A clump may cover the whole landscape,
// so the bounding sphere of an InstancedMesh alone is an ineffective test.
const fixed=new WeakMap();
export function fixedInstances(mesh,padding=0){
  fixed.set(mesh,padding);
  return mesh;
}

export function viewVolume(){
  const frustum=new T.Frustum(),clip=new T.Matrix4();
  return (camera,space)=>{
    clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    if(space)clip.multiply(space);
    return frustum.setFromProjectionMatrix(clip);
  };
}

// Return null only when the last draw list still covers everything visible.
// For points within the bounding sphere, the maximum increase in signed
// distance to a plane is the change at the centre plus r * |delta normal|.
export function paddedView(margin){
  const saved=new T.Frustum();
  let valid=false;
  function covered(view,center,radius){
    for(let i=0;i<6;i++){
      const a=saved.planes[i],b=view.planes[i];
      if(b.distanceToPoint(center)+radius*b.normal.distanceTo(a.normal)>a.distanceToPoint(center))return false;
    }
    return true;
  }
  return (view,center,radius,force=false)=>{
    if(valid&&!force&&covered(view,center,radius))return null;
    valid=true;
    saved.copy(view);
    for(const plane of saved.planes)plane.constant+=margin;
    return saved;
  };
}

// The negative vertex has the smallest signed distance to a plane.
// If it is inside all six planes, so is every vertex of the box.
export function containsBox(frustum,{min,max}){
  for(const plane of frustum.planes){
    const {x,y,z}=plane.normal;
    const nearest=x*(x<0?max.x:min.x)+y*(y<0?max.y:min.y)+z*(z<0?max.z:min.z);
    if(nearest+plane.constant<0)return false;
  }
  return true;
}

export function publishInstances(mesh,count){
  mesh.count=count;
  for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
    if(!attr||!count)continue;
    attr.clearUpdateRanges();
    attr.addUpdateRange(0,attr.itemSize*count);
    attr.needsUpdate=true;
  }
}

// Keep the canonical order. In particular, partially covered leaves must
// resolve identically in the colour pass, the mirror and all six probe faces.
function makeSelector(mesh,padding){
  const volume=viewVolume(),matrix=new T.Matrix4();
  const {geometry,instanceMatrix,instanceColor,count}=mesh;
  if(!geometry.boundingBox)geometry.computeBoundingBox();
  const bounds=new T.Box3();
  const boxes=Array.from({length:count},(_,i)=>{
    mesh.getMatrixAt(i,matrix);
    // Using the box also covers sheared or non-uniformly scaled instances.
    const box=geometry.boundingBox.clone().applyMatrix4(matrix).expandByScalar(padding);
    bounds.union(box);
    return box;
  });
  mesh.boundingSphere=bounds.getBoundingSphere(new T.Sphere());
  const matrices=instanceMatrix.array.slice(),colors=instanceColor?.array.slice();
  instanceMatrix.setUsage(T.DynamicDrawUsage);
  instanceColor?.setUsage(T.DynamicDrawUsage);
  const order=Int32Array.from(boxes,(_,i)=>i);
  const {center,radius}=mesh.boundingSphere;
  const nextView=paddedView(radius*.005);
  let original=true,afterShadow=false;
  return (camera,shadows)=>{
    if(!mesh.layers.test(camera.layers))return;
    const full=shadows&&mesh.castShadow;
    const frustum=full?null:nextView(volume(camera,mesh.matrixWorld),center,radius,afterShadow);
    afterShadow=full;
    if(!full&&!frustum)return;
    if(full||containsBox(frustum,bounds)){
      if(original){mesh.count=count;return;}
      instanceMatrix.array.set(matrices);
      if(colors)instanceColor.array.set(colors);
      for(let i=0;i<count;i++)order[i]=i;
      publishInstances(mesh,count);
      original=true;
      return;
    }
    if(!frustum.intersectsBox(bounds)){mesh.count=0;return;}
    let written=0,changed=false;
    for(let i=0;i<count;i++){
      if(!frustum.intersectsBox(boxes[i]))continue;
      const dst=written++;
      if(order[dst]===i)continue;
      order[dst]=i;changed=true;
      for(let j=0;j<16;j++)instanceMatrix.array[16*dst+j]=matrices[16*i+j];
      if(colors)for(let j=0;j<3;j++)instanceColor.array[3*dst+j]=colors[3*i+j];
    }
    if(changed){original=false;publishInstances(mesh,written);}
    else mesh.count=written;
  };
}

export function cullInstances(scene,selectGroups){
  const lists=[],lights=[];
  scene.traverse(obj=>{
    if(fixed.has(obj))lists.push(makeSelector(obj,fixed.get(obj)));
    if(obj.isLight&&obj.castShadow&&obj.shadow)lights.push(obj.shadow);
  });
  const previous=scene.onBeforeRender;
  scene.onBeforeRender=function(renderer,scene,camera,...args){
    previous.call(this,renderer,scene,camera,...args);
    // Three uploads instances before mesh.onBeforeRender. Cull at the scene
    // boundary, keeping every caster for frames that rebuild a light map.
    const shadows=lights.some(s=>s.autoUpdate||s.needsUpdate);
    selectGroups?.(camera,shadows);
    for(const select of lists)select(camera,shadows);
  };
}
