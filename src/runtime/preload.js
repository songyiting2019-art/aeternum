import * as T from '../../vendor/three.module.min.js';

// In r170 Three uploads a visible mesh's attributes during scene traversal,
// then checks its material before adding a draw. Use one non-drawing mesh
// to spread those uploads over the approach. Never alter the real meshes'
// draw ranges, visibility or materials. The geometry owns the buffers.
export function vertexUploads(parent){
  const material=new T.MeshBasicMaterial({visible:false});
  const empty=new T.BufferGeometry(),loader=new T.Mesh(empty,material);
  loader.frustumCulled=false;
  loader.layers.enableAll();
  loader.visible=false;
  const waiting=[];
  function enqueue(root){
    if(!loader.parent)parent.add(loader);
    root.traverse(item=>{
      if(item.isMesh)waiting.push({root,geometry:item.geometry});
    });
  }
  function advance(){
    while(waiting.length){
      const {root,geometry}=waiting.shift();
      if(!root.parent||root.visible)continue;
      loader.geometry=geometry;
      loader.visible=true;
      return;
    }
    loader.visible=false;
    loader.geometry=empty;
  }
  return {advance,enqueue};
}
