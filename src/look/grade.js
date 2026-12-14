import {lensTarget} from '../runtime/lens-target.js';
import {aerial,airLight} from './air.js';
import {T} from '../atelier.js';
import {focusFilter,focusResolve} from './focus.js';

// All the scene passes stay linear. Only the final full-screen pass puts
// colour on the display curve, including the reflected image on the desk.
const vertexShader=`
varying vec2 st;
void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}
`;
const cameraData=`
varying vec2 st;
uniform sampler2D frame,depthTex;
uniform vec2 px,planes;
uniform float zoom,travel;
float linearZ(float d){
  return planes.x/mix(1.,planes.x/planes.y,d);
}
float distanceAt(vec2 p){
  return linearZ(texture2D(depthTex,p).r);
}
`;

const extract=cameraData+`
// Reconstruct the local tangent plane in view space. Use the nearer
// derivative on either side to avoid dark outlines against the sky.
// Depth is nearest-filtered. A fractional shift and its nearest depth
// texel describe two different rays. This used to give even a perfectly
// level lake a row of alternating normals on approach.
ivec2 pixel;
vec3 delta(float z,vec2 ray,vec2 shift){
  ivec2 tap=clamp(pixel+ivec2(round(shift)),ivec2(0),textureSize(depthTex,0)-1);
  float d=linearZ(texelFetch(depthTex,tap,0).r);
  return vec3(ray*(d-z)+vec2(tap-pixel)*(d/zoom),z-d);
}
vec3 derivative(float z,vec2 ray,vec2 axis){
  vec3 a=delta(z,ray,axis),b=-delta(z,ray,-axis);
  return abs(a.z)<abs(b.z)?a:b;
}
float contact(){
  pixel=ivec2(gl_FragCoord.xy)*2;
  float z=linearZ(texelFetch(depthTex,pixel,0).r);
  if(z>planes.y*.885)return 1.;
  vec2 ray=(vec2(pixel)+.5-.5/px)/zoom;
  vec3 a=derivative(z,ray,vec2(1.5,.0)),b=derivative(z,ray,vec2(.0,1.5));
  vec3 N=cross(a,b);
  N*=inversesqrt(max(dot(N,N),1e-22));
  float span=mix(4.3,.74,travel);
  float reach=clamp(zoom*span/z,3.,64.);
  float spin=6.283*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
  vec2 dir=vec2(cos(spin),sin(spin));
  float shade=0.;
  for(int j=0;j<16;j++){
    float u=(float(j)+.43)/16.;
    vec3 d=delta(z,ray,dir*(1.16+reach*(.046+.89*u*u)));
    float len=length(d);
    float facing=max(0.,dot(N,d)/max(.0001,len)-.052);
    shade+=facing*(1.-smoothstep(.16,1.,len/span));
    dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
  }
  return exp2(-min(1.86,shade*.334));
}
void main(){
  vec3 sum=vec3(0.);
  for(int y=0;y<2;y++)for(int x=0;x<2;x++){
    vec3 c=textureLod(frame,st+(vec2(x,y)-.5)*px,0.).rgb;
    float peak=max(c.x,max(c.y,c.z));
    sum+=min(vec3(5.),c)*smoothstep(.84,2.26,peak);
  }
  gl_FragColor=vec4(sum*.25,contact());
}`;
const final=cameraData+focusResolve+aerial+`
uniform sampler2D halation;
float localShade(float z){
  // A cross-bilateral reconstruction keeps sub-pixel rails and the edges
  // of openings sharp, while smoothing the randomised hemisphere samples.
  vec2 coord=(gl_FragCoord.xy-.5)*.5;
  ivec2 origin=ivec2(coord+.5);
  float sum=.043,weight=.043;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
    ivec2 tap=clamp(origin+ivec2(i,j),ivec2(0),textureSize(halation,0)-1);
    vec2 offset=vec2(tap)-coord;
    float tapZ=linearZ(texelFetch(depthTex,tap*2,0).r);
    float delta=abs(z-tapZ)*zoom/max(.001,5.4*z);
    float w=max(.0,1.-dot(offset,offset)*.269)/(1.+delta*delta);
    sum+=texelFetch(halation,tap,0).a*w;
    weight+=w;
  }
  return sum/weight;
}
vec3 spread(float level,float width){
  vec2 d=width*px;
  return .25*(textureLod(halation,st+d,level).rgb+textureLod(halation,st-d,level).rgb+
    textureLod(halation,st+d*vec2(1.,-1.),level).rgb+textureLod(halation,st+d*vec2(-1.,1.),level).rgb);
}
vec3 diffusion(){
  return .42*spread(1.35,2.29)+.35*spread(2.93,6.7)+.23*spread(4.35,17.);
}
vec3 printColour(vec3 c){
  c=max(vec3(0.),c);
  float lum=dot(c,vec3(.2126,.7152,.0722));
  c=mix(vec3(lum),c,1.054);
  c*=.745+.398*smoothstep(.001,.37,lum);
  c*=mix(vec3(.953,.99,1.189),vec3(1.038,1.008,.953),smoothstep(.004,.51,lum));
  float peak=max(c.x,max(c.y,c.z));
  float over=max(peak-.49,0.);
  float outPeak=.49+.51*over/(over+.51);
  if(peak>.49)c*=outPeak/peak;
  c=mix(c,vec3(outPeak),.47*over/(1.6+over));
  return max(c,vec3(0.))+vec3(.0016,.0021,.0045);
}
void main(){
  vec4 image=textureLod(frame,st,0.);
  if(streetLens.x>.0)image.a=1.;
  if(image.a<.001){gl_FragColor=vec4(0.);return;}
  image.a=min(1.,image.a);
  float z=distanceAt(st);
  vec3 c=image.rgb/max(.001,image.a);
  if(z<planes.y*.978){
    // A contact shadow attenuates ambient light. Preserve the bright
    // return from white water and sky highlights over the darker bed.
    float bright=smoothstep(.257,.682,min(c.g,c.b))*streetLens.x;
    c*=mix(localShade(z),1.,.967*bright);
  }
  if(focusPlane.x>.0)c=desktop(c,z);
  else if(streetLens.x>.0)c=streetColour(c,z);
  vec2 focus=(st-.5)*vec2(.88,1.08);
  float falloff=dot(focus,focus);
  c=printColour((c+diffusion()*vec3(.265,.197,.154))*(1.06-falloff*.54));
  gl_FragColor=vec4(c,image.a);
  #include <colorspace_fragment>
  gl_FragColor.rgb*=image.a;
}`;
export function compositor(renderer,shared){
  const extras=[];
  const size=new T.Vector2(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const hdr=renderer.extensions.has('EXT_color_buffer_float');
  const type=hdr?T.HalfFloatType:T.UnsignedByteType;
  const main=new T.WebGLRenderTarget(1,1,{type,depthTexture:new T.DepthTexture(1,1),samples:4});
  const halo=new T.WebGLRenderTarget(1,1,{type,depthBuffer:false,
    minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true});
  const uniforms={frame:{value:main.texture},depthTex:{value:main.depthTexture},halation:{value:halo.texture},
    streetLens:{value:new T.Vector4()},focusPlane:{value:new T.Vector2()},px:{value:new T.Vector2()},planes:{value:new T.Vector2()},zoom:{value:1},travel:{value:0}};
  const plane=new T.PlaneGeometry(2,2);
  const pass=(fragmentShader,bindings=uniforms)=>new T.Mesh(plane,new T.ShaderMaterial({
    uniforms:bindings,vertexShader,fragmentShader,depthTest:false,depthWrite:false
  }));
  const air=airLight(renderer,shared,camera,cameraData,pass,uniforms);
  const blur=focusFilter(renderer,type,camera,cameraData,pass,uniforms,halo);
  const first=pass(extract),second=pass(final);
  const compose=(scene,eye,travel,desk)=>{
    const focus=desk?.focus||0,lens=uniforms.streetLens.value;
    if(desk||shared.streetLens.value.x<.003)lens.set(0,0,0,0);
    else lens.copy(shared.streetLens.value);
    uniforms.focusPlane.value.set(focus,desk?.distance||0);
    renderer.getDrawingBufferSize(size);
    if(main.width!==size.x||main.height!==size.y||uniforms.px.value.x!==1/size.x||uniforms.px.value.y!==1/size.y){
      main.setSize(size.x,size.y);
      halo.setSize(Math.ceil(size.x/2),Math.ceil(size.y/2));
      uniforms.px.value.set(1/size.x,1/size.y);
    }
    uniforms.planes.value.set(eye.near,eye.far);
    uniforms.travel.value=travel;
    uniforms.zoom.value=.5*size.y*eye.projectionMatrix.elements[5];
    renderer.setRenderTarget(main);
    renderer.render(scene,eye);
    // The horizontal focus pass finishes before bloom needs its storage.
    if(focus>0||lens.x>0)blur(halo.width,halo.height,eye,desk?.z);
    renderer.setRenderTarget(halo);renderer.render(first,camera);
    if(lens.x*lens.z>.001)air(main.width,main.height,eye);
    renderer.setRenderTarget(null);renderer.render(second,camera);
  };
  Object.assign(compose,lensTarget(renderer,main));
  // Separate scenes (secondary depth passes, light fields, ... ) are
  // not descendants of the main scene. Register them before compilation.
  compose.include=mesh=>extras.push(mesh);
  compose.prepare=(scene,eye)=>{
    renderer.setRenderTarget(main);
    renderer.render(new T.Scene(),eye);
    for(const item of extras)renderer.compile(item,eye);
    extras.length=0;
    renderer.compile(scene,eye);
    renderer.compile(first,camera);
    blur.prepare();air.prepare();
    renderer.setRenderTarget(null);
    renderer.compile(second,camera);
  };
  return compose;
}
