import * as T from '../../vendor/three.module.min.js';

// Every receiver uses the depth attachment. The renderer still expects a
// colour target, but no shader needs a second RGBA copy of the same depth.
export function filteredDepth(shadow,limit=Infinity){
  const width=Math.min(shadow.mapSize.x,limit);
  const height=Math.min(shadow.mapSize.y,limit);
  shadow.mapSize.set(width,height);
  const depth=new T.DepthTexture(width,height);
  depth.compareFunction=T.LessEqualCompare;
  depth.magFilter=depth.minFilter=T.LinearFilter;
  shadow.map=new T.WebGLRenderTarget(width,height,{
    depthTexture:depth,format:T.RedFormat,minFilter:T.NearestFilter,magFilter:T.NearestFilter
  });
  return depth;
}

// A sub-texel shift f gives the soft PCF kernel weights [1-f, 1, 1, f].
// Pair adjacent texels along each axis. Each hardware lookup compares four
// depths before interpolation. Four lookups cover the original sixteen taps.
export const filteredShadow=`
  uniform highp sampler2DShadow sunDepth;
  float softVisibility(vec2 size,float intensity,float bias,vec4 coord){
    vec3 p=coord.xyz/coord.w;
    p.z+=bias;
    if(any(lessThan(p.xy,vec2(0.)))||any(greaterThan(p,vec3(1.))))return 1.;
    vec2 f=fract(p.xy*size+.5);
    vec2 a=2.-f,b=1.+f;
    vec2 lo=p.xy-(f+(1.-f)/a)/size;
    vec2 hi=p.xy+(1.-f+f/b)/size;
    float l=a.y*(a.x*texture(sunDepth,vec3(lo,p.z))+
                 b.x*texture(sunDepth,vec3(hi.x,lo.y,p.z)));
    float h=b.y*(a.x*texture(sunDepth,vec3(lo.x,hi.y,p.z))+
                 b.x*texture(sunDepth,vec3(hi,p.z)));
    return mix(1.,(l+h)/9.,intensity);
  }
`;

export function filterDirectionalLight(chunk){
  const call=/getShadow\( directionalShadowMap\[ i \],[^;]+?vDirectionalShadowCoord\[ i \] \)/;
  if(!call.test(chunk))throw new Error('Unsupported directional shadow shader');
  return chunk.replace(call,'softVisibility(directionalLightShadow.shadowMapSize, '+
    'directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, vDirectionalShadowCoord[ i ])');
}

// Include standard materials outside the main shader library. Preserve
// their custom code and program identities. Shaders with their own lighting
// already use the comparison sampler and no longer have the standard chunk.
export function shareShadowDepth(scene,sunDepth){
  const materials=new Set(),marker='#include <lights_fragment_begin>';
  const lights=filterDirectionalLight(T.ShaderChunk.lights_fragment_begin);
  scene.traverse(o=>{
    if(!o.receiveShadow||!o.material)return;
    for(const mat of Array.isArray(o.material)?o.material:[o.material]){
      if(mat.isMeshStandardMaterial||mat.isMeshPhongMaterial||mat.isMeshLambertMaterial)materials.add(mat);
    }
  });
  for(const material of materials){
    const prepare=material.onBeforeCompile;
    const key=material.customProgramCacheKey();
    material.customProgramCacheKey=()=>key+'/depth';
    material.onBeforeCompile=function(shader,renderer){
      prepare.call(this,shader,renderer);
      if(!shader.fragmentShader.includes(marker))return;
      shader.uniforms.sunDepth=sunDepth;
      shader.fragmentShader=filteredShadow+shader.fragmentShader.replace(marker,lights);
    };
  }
}
