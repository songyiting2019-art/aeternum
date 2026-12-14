import {filteredShadow,filterDirectionalLight} from '../runtime/shadow-filter.js';
import {brokenSun,directional,skyFill} from './air.js';
import {T,V} from '../atelier.js';

// Never stamp a moving body into the large, cached mountain shadow map.
// Give walkers a separate 29 m patch of depth, at roughly 3 cm per texel.
// Both passes read the same bones, including the hat, basket and taper.
export function movingShadows(renderer,shared,people){
  const casts=new T.Scene(),depth=new T.MeshDepthMaterial({side:T.DoubleSide,colorWrite:false});
  const bodies=people.map(({mesh,far})=>{
    const silhouette=new T.SkinnedMesh(far,depth);
    silhouette.frustumCulled=false;
    silhouette.bind(mesh.skeleton,mesh.bindMatrix);
    silhouette.matrixAutoUpdate=false;
    casts.add(silhouette);
    return {mesh,silhouette};
  });
  shared.preparePass(casts);
  const n=matchMedia('(pointer:fine)').matches?1024:688;
  const light=new T.OrthographicCamera(-14.5,14.5,14.5,-14.5,.1,100);
  const texture=new T.DepthTexture(n,n);
  texture.magFilter=texture.minFilter=T.LinearFilter;
  texture.compareFunction=T.LessEqualCompare;
  // Only the depth attachment is sampled. The colour mask is off.
  const target=new T.WebGLRenderTarget(n,n,{depthTexture:texture,depthBuffer:true,format:T.RedFormat});
  // The initial camera may be outside the globe with no walkers visible.
  // Allocate the comparison texture before the first environment capture.
  const previous=renderer.getRenderTarget();
  renderer.setRenderTarget(target);renderer.clearDepth();renderer.setRenderTarget(previous);
  shared.walkerDepth={value:texture};
  shared.walkerView={value:new T.Matrix4()};
  shared.walkerWeight={value:0};
  const centre=new V(),offset=new V();
  return (eye,travel)=>{
    shared.walkerWeight.value=0;
    if(travel<.993||eye.position.z<-30||eye.position.y>39)return;
    eye.getWorldDirection(centre);
    centre.multiplyScalar(7.23).add(eye.position);
    light.position.copy(centre).addScaledVector(shared.sunDir.value,50);
    light.lookAt(centre);light.updateMatrixWorld();
    const pv=shared.walkerView.value.multiplyMatrices(light.projectionMatrix,light.matrixWorldInverse);
    let any=false;
    for(const {mesh,silhouette} of bodies){
      offset.copy(mesh.position).applyMatrix4(pv);
      silhouette.visible=mesh.visible&&Math.abs(offset.x)<1.13&&Math.abs(offset.y)<1.13;
      if(!silhouette.visible)continue;
      mesh.updateWorldMatrix(true,true);
      silhouette.matrix.copy(mesh.matrixWorld);silhouette.matrixWorldNeedsUpdate=true;
      any=true;
    }
    if(!any)return;
    renderer.setRenderTarget(target);renderer.render(casts,light);renderer.setRenderTarget(null);
    shared.walkerWeight.value=1;
  };
}

export function shadowReceivers(fragment,kind){
  // Slots shared by the cafe and study remain allocated to avoid shader
  // recompiles. Don't evaluate the full BRDF of an off or distant light.
  const marker='#include <lights_fragment_begin>';
  const point='getPointLightInfo( pointLight, geometryPosition, directLight );';
  const original=filterDirectionalLight(T.ShaderChunk.lights_fragment_begin);
  if(!original.includes(point))throw new Error('Point light shader changed');
  const sun='getDirectionalLightInfo( directionalLight, directLight );';
  if(!original.includes(sun))throw new Error('Directional light shader changed');
  fragment=filteredShadow+fragment.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n'+skyFill);
  fragment=fragment.replace('uniform vec3 sunDir;','uniform vec3 sunDir;\n'+brokenSun);
  // Standard materials have no clear coat here. When N·L is negative the
  // diffuse and specular terms both vanish. Avoid the shadow kernel as well.
  const parallel=/getDirectionalLightInfo\( directionalLight, directLight \);[\s\S]*?RE_Direct\( directLight,[^;]+;/;
  if(!parallel.test(original))throw new Error('Directional lighting loop changed');
  const setup=original.replace(parallel,'if(dot(directionalLight.direction,geometryNormal)>0.){ $& }')
    .replace(sun,sun+directional).replace(point,`
      if(pointLight.color.r>0. && dot(pointLight.position-geometryPosition,geometryNormal)>0.
        && (pointLight.distance<=0. || dot(pointLight.position-geometryPosition,
          pointLight.position-geometryPosition)<pointLight.distance*pointLight.distance)){
        ${point}`)
    .replace(/RE_Direct\( directLight,[^;]+;/,'if(directLight.visible) $& }');
  if(!['terrain','paving','dressed','deck','wood','stone','plaster','bark'].includes(kind))
    return fragment.replace(marker,setup);
  return `
    #define CATCH_SHADOW
    uniform highp sampler2DShadow walkerDepth;
    uniform mat4 walkerView;
    uniform float walkerWeight;
    float penumbra(vec3 site){
      if(walkerWeight<.01)return 1.;
      vec3 coord=(walkerView*vec4(site,1.)).xyz*.5+.5;
      float edge=max(abs(coord.x-.5),abs(coord.y-.5));
      if(edge>.497)return 1.;
      // The depth unit compares the four texels around each lookup
      // before interpolating, so a moving silhouette never snaps to a texel.
      vec2 d=.637/vec2(textureSize(walkerDepth,0));
      vec3 q=coord-vec3(.0,.0,.00027);
      float lit=texture(walkerDepth,q+vec3( d.x, d.y,0.))
               +texture(walkerDepth,q+vec3(-d.x, d.y,0.))
               +texture(walkerDepth,q+vec3( d.x,-d.y,0.))
               +texture(walkerDepth,q-vec3(d,0.));
      return mix(.06+.235*lit,1.,smoothstep(.396,.489,edge));
    }
  `+fragment.replace(marker,setup.replace(sun,sun+
    '\n directLight.color*=penumbra(world);'));
}
