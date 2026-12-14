import assert from 'node:assert/strict';
import * as T from '../vendor/three.module.min.js';
import {areaIndex} from '../src/runtime/area-index.js';
import {stageBitmap,takeBitmap} from '../src/runtime/bitmaps.js';
import {meshPacket,unpackMeshes} from '../src/runtime/mesh-packet.js';
import {lightGrid,lightBounds} from '../src/runtime/light-grid.js';
import {cullInstances,fixedInstances,paddedView,viewVolume} from '../src/runtime/visibility.js';
import {MeshBuffer,releaseScratch} from '../src/runtime/mesh-buffer.js';
import {Batch,assemble} from '../src/atelier.js';
import {pavingCell,cellSize} from '../src/look/paving-cell.js';
import {pave} from '../src/look/pavers.js';
import {stageShapes} from '../src/runtime/shape-instances.js';
import {attachLevels,distantAreas,fixedAreas,instanceRanges,levelFor} from '../src/batch-areas.js';

function lights(){
  assert.equal(lightGrid([],lightBounds([],2)).stride,1);
  for(const [index,ArrayType] of [[1,Uint8Array],[255,Uint8Array],[256,Uint16Array],[65536,Uint32Array]]){
    const box={step:3.5,cols:19,rows:13,west:102.11,north:-403};
    const list=[
      {index,p:{x:104,z:-396},radius:1.71},
      {index:7,p:{x:105.8,z:-398},radius:.59,motion:2},
      {index:2,p:{x:107,z:-397},radius:1.68},
      {index:3,p:{x:109,z:-399},radius:4.3},
      {index:4,p:{x:101,z:-390},radius:9.25}
    ];
    const {stride,texture}=lightGrid(list,box,l=>l.motion||0);
    const pad=l=>l.motion||0;
    const bounds=lightBounds(list,box.step,pad);
    const shifted=list.map(s=>({...s,p:{x:s.p.x+3500,z:s.p.z-7000}}));
    const translated=lightBounds(shifted,box.step,pad);
    assert.equal(translated.west,bounds.west+3500);
    assert.equal(translated.north,bounds.north-7000);
    assert.deepEqual(lightGrid(list,bounds,pad).texture.image.data,
      lightGrid(shifted,translated,pad).texture.image.data);
    const {data,width,height}=texture.image;
    assert(data instanceof ArrayType);
    assert.equal(width,box.cols*stride);
    assert.equal(height,box.rows);
    assert.equal(texture.unpackAlignment,1);
    for(let y=0;y<height;y++)for(let x=0;x<box.cols;x++){
      const a=box.west+x*box.step,b=box.north+y*box.step;
      const ids=[];
      for(const l of list){
        const dx=Math.max(0,a-l.p.x,l.p.x-a-box.step);
        const dz=Math.max(0,b-l.p.z,l.p.z-b-box.step);
        if(Math.hypot(dx,dz)<l.radius+(l.motion||0))ids.push(l.index);
      }
      const i=y*width+x*stride;
      assert.deepEqual([...data.slice(i,i+stride)].filter(Boolean),ids);
    }
  }
}
function areas(){
  const index=areaIndex(8);
  const fixtures=[{x:-6,z:20},{x:-1,z:24},{x:-5,z:20}];
  for(const item of fixtures)index.add(item,9,6);
  assert.deepEqual(index.at(-4,22),fixtures);
  assert.deepEqual(index.at(130,22),[]);
  assert.deepEqual(index.at(-7,99),[]);
  assert.throws(()=>areaIndex(0),RangeError);
  index.compact();
  assert.deepEqual(index.at(-4,22),fixtures);
  assert.deepEqual(index.at(508,14),[]);
  index.addBounds('far',508,510,12,16);
  assert.deepEqual(index.at(508,14),['far']);
  index.compact();
  assert.deepEqual(index.at(508,14),['far']);
  assert.deepEqual(index.at(-4,22),fixtures);
  assert.deepEqual(index.at(-4,22+8*1024),[]);
}
function packet(){
  const palette={art:{},wood:new T.MeshBasicMaterial()};
  const original=assemble(palette,()=>{
    const b=new Batch(true);
    // Widely separated blocks must stay independent on an unbounded grid.
    for(const [x,z] of [[0,0],[2048,-32]]){
      for(let k=0;k<200;k++){
        b.box(x+1,k*.05,z+1,1.25,.1,.42,0x734725,palette.wood);
        b.box(x+1,k*.05,z+2,.21,.1,.18,0x03ab07,palette.wood);
      }
    }
    return b.build(new T.Group());
  });
  const {meshes,buffers}=meshPacket(original,palette);
  assert.equal(meshes.length,2);
  const received=structuredClone(meshes,{transfer:buffers});
  assert(buffers.every(b=>b.byteLength===0));
  const group=unpackMeshes(received,palette,attachLevels);
  for(const obj of group.children){
    const g=obj.geometry,camera=new T.PerspectiveCamera(50,1,.05,5000);
    const center=g.boundingBox.getCenter(new T.Vector3());
    const [far,mid,near]=g.userData.tiers;
    assert(near>mid&&far>0);
    assert(g.attributes.color.normalized);
    assert(g.attributes.normal.normalized);
    for(const attr of Object.values(g.attributes))assert.equal(attr.count,g.attributes.position.count);
    for(const i of g.index.array)assert(i<g.attributes.position.count);
    camera.position.copy(center);
    obj.onBeforeRender(null,null,camera,g);
    assert.deepEqual(g.drawRange,{start:0,count:near});
    camera.position.z+=500;
    obj.onBeforeRender(null,null,camera,g);
    assert.equal(g.drawRange.start,near);
    assert(g.drawRange.count>0&&g.drawRange.count<far);
    obj.onBeforeShadow(null,null,null,null,g);
    assert.deepEqual(g.drawRange,{start:0,count:mid});
  }
}
function repeatedShapes(){
  const palette={art:{},wood:new T.MeshStandardMaterial({map:new T.Texture()}),brass:new T.MeshStandardMaterial()};
  const batch=assemble(palette,()=>{
    const b=new Batch(true);
    for(let i=0;i<256;i++){
      b.box(1,1+i*.02,2,1,.1,.3,0xff0000,palette.wood);
      b.box(1,1+i*.02,3,.2,.1,.12,0x0000ff,palette.wood);
      b.cyl(1,1+i*.02,5,.2,.2,1,0xff0000,palette.brass,12);
    }
    // A singleton of a different primitive and an uncut box stay indexed.
    b.oval(1,1,6,1,1,1,0x00ff00,palette.brass);
    b.box(1,1,5,1,1,1,0x00ff00,palette.wood,null,0);
    return b.build(new T.Group());
  });
  const {meshes,buffers}=meshPacket(batch,palette);
  const group=unpackMeshes(structuredClone(meshes,{transfer:buffers}),palette,attachLevels);
  const camera=new T.PerspectiveCamera(50,1,.05,5000);
  for(const mesh of [...group.children]){
    const old=mesh.geometry;
    const cuts=[old.userData.tiers[0],old.userData.tiers[1],old.userData.tiers[2]];
    const distant=old.userData.proxy||cuts[0];
    assert(old.userData.shapes?.length);
    const finish=stageShapes(mesh,()=>{},levelFor);
    assert.equal(mesh.geometry,old);
    finish();
    const inst=group.children.at(-1),g=mesh.geometry;
    assert(inst.isInstancedMesh&&inst.castShadow);
    assert(!g.userData.shapes);
    assert(g.attributes.position.count<old.attributes.position.count);
    for(const value of g.index.array)assert(value<g.attributes.position.count);
    const check=total=>assert.equal(g.drawRange.count+inst.count*inst.geometry.drawRange.count,total);
    camera.position.set(1,1,1);
    mesh.onBeforeRender(null,null,camera,g);
    inst.onBeforeRender(null,null,camera);
    check(cuts[2]);
    assert.equal(inst.instanceColor.getX(0),1);
    if(mesh.material===palette.wood){
      assert.equal(inst.count,512);
      assert.equal(inst.instanceColor.getZ(511),1);
      assert(inst.customDepthMaterial);
    }else assert.equal(inst.count,256);
    camera.position.z=500;
    mesh.onBeforeRender(null,null,camera,g);
    inst.onBeforeRender(null,null,camera);
    check(distant);
    mesh.onBeforeShadow(null,null,null,null,g);
    inst.onBeforeShadow();
    check(cuts[1]);
  }
}
function pavingStream(){
  const palette={paving:new T.MeshBasicMaterial(),dressed:new T.MeshStandardMaterial()};
  const root=new T.Group(),parent=new T.Group(),camera=new T.PerspectiveCamera();
  const plane=new T.PlaneGeometry(12,8).rotateX(-Math.PI/2);
  root.add(new T.Mesh(plane,palette.paving));
  const update=assemble(palette,()=>pave(root,parent));
  camera.position.set(0,2,0);
  update(camera,{travel:1});
  const meshes=[...parent.children];
  assert(meshes.length>1);
  let disposed=0;
  const polys=[];
  for(let j=0;j<plane.index.count;j+=3){
    const polygon=[0,1,2].map(i=>new T.Vector3().fromBufferAttribute(plane.attributes.position,plane.index.getX(j+i)));
    const {min,max}=new T.Box3().setFromPoints(polygon);
    polys.push({polygon,min,max,dx:0,dz:0});
  }
  // This plane spans four cells. One clipped bevel would flip when
  // rounded, so that cell must retain its original float coordinates.
  assert.equal(meshes.filter(m=>m.geometry.attributes.position.array instanceof Float32Array).length,1);
  const verify=mesh=>{
    const pos=mesh.geometry.attributes.position;
    const packed=pos.array instanceof Int16Array;
    assert(packed||pos.array instanceof Float32Array);
    mesh.updateMatrix();
    const center=mesh.geometry.boundingSphere.center.clone().applyMatrix4(mesh.matrix);
    const start=v=>Math.floor(v/cellSize)*cellSize;
    const original=pavingCell({x0:start(center.x),z0:start(center.z),
      shades:[new T.Color()],polys});
    if(!packed)assert.deepEqual(pos.array,original.pos);
    const point=new T.Vector3();
    assert.equal(original.pos.length,pos.array.length);
    for(let i=0;i<pos.count;i++){
      point.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrix);
      for(let k=0;k<3;k++)assert(Math.abs(point.getComponent(k)-original.pos[i*3+k])<=1/8192);
    }
    return pos.array;
  };
  const reference=meshes.map(verify);
  for(const mesh of meshes)mesh.geometry.addEventListener('dispose',()=>disposed++);
  camera.position.z=150;
  update(camera,{travel:1,preparing:{x:0,z:0}});
  update(camera,{travel:.5});
  assert.equal(disposed,0);
  for(let i=1;i<=meshes.length;i++){
    update(camera,{travel:1});
    assert.equal(disposed,i);
    assert.equal(parent.children.length,meshes.length-i);
  }
  camera.position.z=0;
  update(camera,{travel:1});
  assert.deepEqual(parent.children.map(verify),reference);
}

function visibility(){
  const scene=new T.Scene(),eye=new T.PerspectiveCamera(45,1,.1,60);
  const light=new T.DirectionalLight();
  light.castShadow=true;
  light.shadow.autoUpdate=false;
  const obj=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),3);
  for(let i=0;i<3;i++){
    obj.setMatrixAt(i,new T.Matrix4().makeTranslation((i-1)*20,0,-6));
    obj.setColorAt(i,new T.Color(i,1,0));
  }
  obj.castShadow=true;
  scene.add(light,fixedInstances(obj));
  scene.updateMatrixWorld();
  cullInstances(scene);
  for(const i of [1,2,0,1]){
    eye.position.x=(i-1)*20;
    eye.updateMatrixWorld();
    scene.onBeforeRender(null,scene,eye);
    assert.equal(obj.count,1);
    assert.equal(obj.instanceColor.array[0],i);
    assert.equal(obj.instanceMatrix.array[12],eye.position.x);
  }
  light.shadow.needsUpdate=true;
  scene.onBeforeRender(null,scene,eye);
  assert.equal(obj.count,3);
  assert.equal(obj.instanceColor.array[0],0);
  light.shadow.needsUpdate=false;
  // Returning to exactly the same view must undo the full shadow draw.
  scene.onBeforeRender(null,scene,eye);
  assert.equal(obj.count,1);
  assert.equal(obj.instanceColor.array[0],1);
  for(const x of [200,20,0]){
    eye.position.set(x,0,x===0?50:0);
    eye.updateMatrixWorld();
    scene.onBeforeRender(null,scene,eye);
    assert.equal(obj.count,x===200?0:x===20?1:3);
  }
  assert.equal(obj.instanceColor.array[0],0);

  const volume=viewVolume(),select=paddedView(.25),center=new T.Vector3(0,0,-6);
  function update(x,yaw,force=false){
    eye.position.set(x,0,0);
    eye.rotation.y=yaw;
    eye.updateMatrixWorld();
    return select(volume(eye),center,24,force);
  }
  assert(update(0,0));
  assert.equal(update(.01,.001),null);
  assert(update(.01,.001,true));
  assert(update(.01,.1));
  eye.fov+=15;
  eye.updateProjectionMatrix();
  assert(update(.01,.1));
  assert(update(2,.1));
}
function ranges(){
  const scene=new T.Scene(),group=new T.Group(),material=new T.MeshBasicMaterial();
  scene.add(group);
  const light=new T.DirectionalLight();
  light.castShadow=true;light.shadow.autoUpdate=false;scene.add(light);
  function part(x,proxy,n=4){
    const g=new T.BufferGeometry();
    const coordinates=new Float32Array(n*3);
    coordinates.set([x,0,0,x+1,0,0,x+1,1,0,x,1,0]);
    g.setAttribute('position',new T.BufferAttribute(coordinates,3));
    g.setIndex(proxy?[0,1,2,0,2,3,0,1,3]:[0,1,2,0,2,3]);
    g.computeBoundingBox();g.computeBoundingSphere();
    g.userData.tiers=[3,6,6];
    if(proxy)g.userData.proxy=3;
    const mesh=new T.Mesh(g,material);
    attachLevels(mesh);group.add(mesh);
    return mesh;
  }
  const a=part(-5,true),b=part(5,false),large=part(0,false,65534);
  fixedAreas(group);
  const dynamic=part(12,false);
  cullInstances(scene,distantAreas(scene));
  assert.equal(group.children.length,5);
  const batch=group.children.at(-1),pos=batch.geometry.attributes.position;
  assert.equal(pos,a.geometry.attributes.position);
  assert.equal(pos,b.geometry.attributes.position);
  assert.notEqual(pos,large.geometry.attributes.position);
  assert.notEqual(pos,dynamic.geometry.attributes.position);
  assert.deepEqual([...batch.geometry.index.array],[0,1,3,4,5,6]);
  assert.deepEqual([...b.geometry.index.array],[4,5,6,4,6,7]);
  assert.equal(pos.getX(b.geometry.index.array[0]),5);
  const camera=new T.PerspectiveCamera(45,1,.1,1500);
  function check(x,z,merged,shadow=false,mirror=false){
    camera.position.set(x,0,z);camera.updateMatrixWorld();
    camera.userData.reflection=mirror;
    light.shadow.needsUpdate=shadow;
    scene.onBeforeRender(null,scene,camera);
    assert.equal(batch.visible,merged);
    assert.equal(a.visible,!merged);assert.equal(b.visible,!merged);
    assert(large.visible&&dynamic.visible);
  }
  check(0,500,true);
  // A desk-only pass must not expand the hidden landscape batches.
  // When the shadow map is dirty every original caster is still needed.
  camera.layers.set(2);
  check(0,15,true);
  check(0,15,false,true);
  camera.layers.set(0);
  check(0,500,true);
  check(0,500,false,true);
  check(0,100,false);
  check(0,100,true,false,true);
  check(205,500,false);
  check(0,500,true);
  const door=assemble({},()=>{
    const parts=new Batch();
    parts.box(0,0,0,1,1,1,0xffffff,material);
    return parts.build(scene);
  });
  assert(!door.children[0].matrixAutoUpdate);
  for(const d of [2,-1,0]){
    door.position.y=d;
    door.rotation.y=d*.4;
    scene.updateMatrixWorld();
    assert(door.children[0].matrixWorld.equals(door.matrixWorld));
  }
}
function memory(){
  const out=new MeshBuffer();
  out.reserve(2,3,true);
  out.positions.set([2,3,4,6,9,12]);out.vertices=2;
  out.texcoords.set([0,1,1,0]);out.mapped=4;
  for(let k=0;k<2048;k++)out.split(0,1,.5);
  out.replaceIndices([0,1,2049]);
  assert.deepEqual([...out.i],[0,1,2049]);
  assert.deepEqual([...out.p.slice(-3)],[4,6,8]);
  assert.deepEqual([...out.uv.slice(-2)],[.5,.5]);
  out.release();
  releaseScratch();
}
async function bitmaps(){
  const {fetch,createImageBitmap}=globalThis;
  let requests=0,decoded=0;
  try{
    globalThis.fetch=async url=>{
      requests++;
      if(url==='offline')throw new TypeError('interrupted');
      return new Response(url,{status:url==='missing'?404:200});
    };
    globalThis.createImageBitmap=async(blob,options)=>{
      decoded++;
      assert.deepEqual(options,{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'});
      return {name:await blob.text()};
    };
    stageBitmap('a');
    stageBitmap('a');
    const first=await takeBitmap('a');
    assert.equal(first.name,'a');
    assert.equal(requests,1);
    assert.equal(decoded,1);
    // After transfer, another consumer needs its own closable bitmap.
    assert.notEqual(await takeBitmap('a'),first);
    assert.equal(requests,2);
    stageBitmap('offline');
    await new Promise(done=>setImmediate(done));
    await assert.rejects(takeBitmap('offline'),/interrupted/);
    await assert.rejects(takeBitmap('missing'),/HTTP 404/);
    assert.equal(decoded,2);
  }finally{
    globalThis.fetch=fetch;
    if(createImageBitmap)globalThis.createImageBitmap=createImageBitmap;
    else delete globalThis.createImageBitmap;
  }
}
function distantFittings(){
  const geometry=new T.BoxGeometry(),part=new T.InstancedMesh(geometry,new T.MeshBasicMaterial(),2);
  part.setMatrixAt(0,new T.Matrix4().makeTranslation(0,0,0));
  part.setMatrixAt(1,new T.Matrix4().makeTranslation(100,0,0));
  part.position.set(112,4,0);part.updateMatrixWorld();
  instanceRanges(part,30);
  const eye=new T.PerspectiveCamera(65,1,.01,800);
  const check=(x,start,count)=>{
    eye.position.set(x,5,0);
    part.onBeforeRender(null,null,eye);
    assert.deepEqual(geometry.drawRange,{start,count});
  };
  part.count=1; // A reflection may have culled one of the instances.
  check(275,0,30);
  check(470,30,6);
  eye.zoom=3;eye.updateProjectionMatrix();
  check(470,0,30);
  eye.userData.reflection=true;
  check(275,30,6);
  part.onBeforeShadow();
  assert.deepEqual(geometry.drawRange,{start:0,count:30});
  check(208,0,30);
}
for(const test of [lights,areas,packet,repeatedShapes,pavingStream,visibility,ranges,distantFittings,memory,bitmaps]){
  await test();
  console.log('PASS',test.name);
}
