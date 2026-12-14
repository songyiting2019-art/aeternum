import * as T from '../../vendor/three.module.min.js';

// Three.js r170 PMREM atlas. Keep the original face order, roughness
// curve and interpolation. Both diffuse and specular lookups only need a
// direction ratio, so the extra normalizations before projection cancel.
const lookup=`
#ifdef ENVMAP_TYPE_CUBE_UV
// Select the major axis only once. Both roughness levels use the same
// face and sub-texel position, including the one-pixel filter border.
vec4 textureCubeUV(sampler2D atlas,vec3 ray,float r){
  vec3 a=abs(ray);
  vec2 uv,face;
  if(a.x>max(a.z,a.y)){
    uv=vec2(ray.z*sign(ray.x),ray.y)/a.x;
    face=vec2(0.,float(ray.x<0.));
  }else if(a.z>a.y){
    uv=vec2(-ray.x*sign(ray.z),ray.y)/a.z;
    face=vec2(2.,float(ray.z<0.));
  }else{
    uv=vec2(-ray.x,-ray.z*sign(ray.y))/a.y;
    face=vec2(1.,float(ray.y<0.));
  }
  vec2 unit=vec2(CUBEUV_TEXEL_WIDTH,CUBEUV_TEXEL_HEIGHT);
  vec2 axis=.5*(uv+1.)+face-vec2(0.,4.);
  vec2 base=vec2(0.,4.*exp2(CUBEUV_MAX_MIP))-uv;
  vec2 p,q;
  float m;
  if(r>=.21){
    // The two straight segments on either side of .305 have equal slope.
    m=max(max(3.-5.*r,5.-7.5*r),2.+(.4-r)/.095);
    p=axis*16.+base+vec2(48.*(4.-floor(m)),0.);
    q=p-vec2(48.,0.);
  }else{
    m=min(-2.*log2(1.16*r),CUBEUV_MAX_MIP);
    vec2 tile=axis*exp2(floor(m));
    p=tile+base;
    q=2.*tile+base;
  }
  vec3 a0=textureLod(atlas,unit*p,0.).rgb;
  float blend=fract(m);
  if(blend>0.)a0=mix(a0,textureLod(atlas,unit*q,0.).rgb,blend);
  return vec4(a0,1.);
}
#endif
`;

const lighting=T.ShaderChunk.envmap_physical_pars_fragment
  .replace('normalize( mix( reflectVec, normal, roughness * roughness) )',
    'mix( reflectVec, normal, roughness * roughness)')
  .replace('inverseTransformDirection( reflectVec, viewMatrix )','reflectVec*mat3(viewMatrix)')
  .replace('inverseTransformDirection( normal, viewMatrix )','normal*mat3(viewMatrix)');

export function filterEnvironment(fragment){
  return fragment.replace('#include <cube_uv_reflection_fragment>',lookup)
    .replace('#include <envmap_physical_pars_fragment>',lighting);
}

// For material sets with identical UV transforms, interpolating three
// attributes wastes bandwidth. Other materials keep Three's own UV paths.
export function sharedMapUV(fragment){
  for(const name of ['normal_fragment_begin','normal_fragment_maps'])
    fragment=fragment.replace('#include <'+name+'>',T.ShaderChunk[name]);
  return fragment.replaceAll('vNormalMapUv','vMapUv').replaceAll('vRoughnessMapUv','vMapUv');
}
