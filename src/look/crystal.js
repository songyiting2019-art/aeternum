import {T,V,TAU} from '../atelier.js';
import {wellLining} from '../reveal.js';
import {desk,miniScale,radius,shellRadius,centerY,mountDrop,keep,tabletop} from '../layout.js';

const vertex=`
  varying vec3 outward;
  varying float roomLight;
  void main(){
    outward=normal;
    // Only the cap near the mouth catches the light from the library.
    float aboveDesk=(modelMatrix*vec4(position,1.)).y-${(keep.y+tabletop).toFixed(4)};
    roomLight=smoothstep(-.21,.04,aboveDesk);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`;
const fragment=`
  varying vec3 outward;
  varying float roomLight;
  uniform vec3 eye,front;
  uniform mat4 fromTown;
  uniform mat3 spin;
  uniform samplerCube library;
  uniform sampler2D town,rangeMap;
  uniform vec2 planes;
  uniform float day,entry;
  const float inner=${(radius/shellRadius).toFixed(8)};
  const float eta=1.514;
  const float size=${shellRadius.toFixed(3)};
  const float tableRadius=${(miniScale*shellRadius).toFixed(4)};
  const vec3 centre=vec3(0.,${centerY}.,0.);
  const vec3 roomLow=vec3(-17.01,6.51,-21.86)-vec3(${(desk.x-keep.x).toFixed(4)},${(desk.y-keep.y).toFixed(4)},${(desk.z-keep.z).toFixed(4)});
  const vec3 roomHigh=roomLow+vec3(14.06,8.49,11.51);
  vec2 projectPoint(vec3 p){
    vec4 clip=fromTown*vec4(p*size+centre,1.);
    return clip.xy/max(.0001,clip.w)*.5+.5;
  }
  // Probe parallax is corrected against the library's wall and shelf planes.
  vec3 libraryRay(vec3 p,vec3 dir){
    vec3 q=spin*p*tableRadius,r=spin*dir;
    vec3 ds=(mix(roomLow,roomHigh,step(vec3(0.),r))-q)/(r+vec3(.00001));
    return normalize(q+r*min(min(ds.x,ds.y),ds.z));
  }
  vec3 around(vec3 p,vec3 d,float blur){
    return textureLod(library,libraryRay(p,d),blur).rgb;
  }
  float fresnel(float c){
    float g=1.-clamp(c,0.,1.);
    return .0418+.9582*g*g*g*g*g;
  }
  // Signed roots for the two concentric interfaces. All path lengths
  // are in outer radii, independent of whether we are at the table.
  float travel(vec3 p,vec3 d,float radius,float side){
    float b=dot(p,d);
    return -b+side*sqrt(max(0.,b*b+radius*radius-dot(p,p)));
  }
  vec4 sampleValley(vec3 p,vec3 d,vec2 glassUV){
    float t=max(0.,-dot(p,d));
    vec2 uv=projectPoint(p+t*d);
    float z=texture2D(rangeMap,uv).r;
    float depth=planes.x*planes.y/(planes.y-z*(planes.y-planes.x))/size;
    // Reproject at the visible surface rather than treating the whole
    // valley as a photograph at the globe's equator.
    float plane=(depth-dot(p-eye,front))/max(.14,dot(d,front));
    float correct=1.-smoothstep(.25,1.17,abs(plane-t));
    vec2 refined=projectPoint(p+d*clamp(plane,0.,1.99));
    uv=mix(uv,refined,.86*correct*step(.0,plane));
    uv=mix(uv,glassUV,entry);
    vec4 texel=texture2D(town,uv);
    vec2 split=(uv-glassUV)*.018;
    texel.r=texture2D(town,uv-split).r;
    texel.b=texture2D(town,uv+split).b;
    return texel;
  }
  void main(){
    vec3 p=normalize(outward),d=normalize(p-eye);
    float cosine=clamp(-dot(d,p),.0,1.);
    vec3 reflected=reflect(d,p);
    vec3 glass=refract(d,p,1./eta);
    float thickness=travel(p,glass,inner,-1.);
    vec3 a=p+thickness*glass,inside=refract(glass,normalize(a),eta);
    vec3 first=around(p,reflected,.64);
    // A second, slightly displaced reflection from the inner surface.
    vec3 bounce=reflect(glass,normalize(a));
    vec3 b=a+travel(a,bounce,1.,1.)*bounce;
    vec3 ghost=refract(bounce,-normalize(b),eta);
    vec3 second=around(b,length(ghost)>.1?ghost:reflected,1.33);
    float outerF=fresnel(cosine),innerF=fresnel(-dot(normalize(a),inside));
    vec3 filterGlass=exp(-vec3(3.43,1.14,.62)*thickness);
    vec3 reflection=first*outerF+second*innerF*(1.-outerF)*filterGlass;
    vec3 c;
    if(dot(inside,inside)<.05){
      // Total internal reflection turns the edge into a narrow silver band.
      c=reflection+vec3(.079,.154,.189)*(.34+.66*day);
    }else{
      vec3 far=a+travel(a,inside,inner,1.)*inside;
      vec3 rearGlass=refract(inside,-normalize(far),1./eta);
      vec3 exitPoint=far+travel(far,rearGlass,1.,1.)*rearGlass;
      vec3 leave=refract(rearGlass,-normalize(exitPoint),eta);
      if(dot(leave,leave)<.02)leave=inside;
      vec3 behind=around(exitPoint,leave,2.17);
      float crest=smoothstep(-.14,.72,far.y);
      vec3 veil=mix(vec3(.247,.374,.612),vec3(.031,.156,.276),crest);
      float dusk=1.-smoothstep(.03,.452,abs(day-.46));
      veil=mix(veil,vec3(.546,.27,.281),dusk*(1.-crest));
      veil*=.26+.89*day;
      // Thin backlit haze beyond the peaks, with the shelves still visible.
      behind=mix(behind*filterGlass,veil,.411+.237*(1.-crest));
      vec4 valley=sampleValley(a,inside,projectPoint(p));
      vec3 scene=valley.rgb+(1.-clamp(valley.a,0.,1.))*behind;
      c=reflection*1.09+scene*filterGlass*(1.-outerF)*(1.-innerF)*(1.22-.084*day);
      c=mix(c,scene,entry);
    }
    // Match the unlit lining as the first sliver of glass comes into view.
    const vec3 lining=vec3(${new T.Color(wellLining).toArray().join(',')});
    gl_FragColor=vec4(mix(lining,c,roomLight),1.);
    #include <colorspace_fragment>
  }
`;

export function cutGlass(parent,library,target,shared){
  const uniforms={library,town:{value:target.texture},rangeMap:{value:target.depthTexture},
    eye:{value:new V()},front:{value:new V()},fromTown:{value:new T.Matrix4()},spin:{value:new T.Matrix3()},
    planes:{value:new T.Vector2()},entry:{value:0},day:shared.day};
  const form=new T.SphereGeometry(shellRadius,192,96,0,TAU,0,Math.acos((-4.65-mountDrop-centerY)/shellRadius));
  const material=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment});
  const lens=new T.Mesh(form,material);
  lens.position.y=centerY;
  parent.add(lens);
  return (camera,entry)=>{
    uniforms.eye.value.copy(camera.position);
    uniforms.eye.value.y-=centerY;
    uniforms.eye.value.multiplyScalar(1/shellRadius);
    camera.getWorldDirection(uniforms.front.value);
    uniforms.planes.value.set(camera.near,camera.far);
    uniforms.fromTown.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    uniforms.spin.value.setFromMatrix4(parent.matrixWorld).multiplyScalar(1/miniScale);
    uniforms.entry.value=entry;
  };
}
