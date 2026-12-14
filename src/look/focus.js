import {T} from '../atelier.js';

// Form the circle of confusion from background light alone. Blurring a
// mip chain of the whole scene would already have mixed a candle or the
// lip of a page into the distant shelves, before testing the tap's depth.
const offset=`
uniform vec2 focusPlane;
uniform vec4 streetLens;
uniform vec4 tilt;
// The focus plane runs along the writing desk. Give it a small bias
// toward the lens so that the back of a page falls off gradually too.
float focalOffset(float z){
  float deskZ=z*dot(tilt.xyz,vec3(st*2.-1.,1.))-tilt.w;
  // At a side angle the desk plane extends into the distant windows.
  // Keep its focus bias only as far as the far corner of the table.
  float depth=z-focusPlane.y;
  return max(mix(depth,deskZ,.74),depth-3.6);
}
`;
const separate=offset+`
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy)*2;
  ivec2 edge=textureSize(depthTex,0)-1;
  float nearZ=1.;
  for(int y=0;y<2;y++)for(int x=0;x<2;x++){
    nearZ=min(nearZ,texelFetch(depthTex,min(p+ivec2(x,y),edge),0).r);
  }
  // A resolved MSAA colour can straddle a silhouette even when its
  // resolved depth belongs to the farther surface. Leave a one-pixel rim.
  for(int y=-1;y<=2;y+=3)for(int x=-1;x<=2;x+=3){
    nearZ=min(nearZ,texelFetch(depthTex,clamp(p+ivec2(x,y),ivec2(0),edge),0).r);
  }
  float z=linearZ(nearZ);
  float w=streetLens.x>0.?smoothstep(.98,1.31,z/streetLens.y):smoothstep(.804,1.278,focalOffset(z));
  vec4 scene=textureLod(frame,(vec2(p)+1.)*px,0.);
  // With alpha-to-coverage the street is already composited over
  // opaque sky. The leaf coverage is not a second transparency mask.
  if(streetLens.x>0.)scene.a=1.;
  gl_FragColor=scene*(w*w);
}`;

const blur=`
varying vec2 st;
uniform sampler2D source;
uniform vec2 axis,pairs[7];
void main(){
  vec4 sum=textureLod(source,st,0.);
  float total=1.;
  for(int i=0;i<7;i++){
    vec2 d=axis*pairs[i].x;
    sum+=(textureLod(source,st+d,0.)+textureLod(source,st-d,0.))*pairs[i].y;
    total+=2.*pairs[i].y;
  }
  gl_FragColor=sum/total;
}`;

export const focusResolve=offset+`
uniform sampler2D backdrop;
// Fine detail on the desk rolls gently out of focus before the shelves.
// Tiny footprints are sampled directly at the original resolution.
vec3 soften(vec3 original,float z,float radius){
  vec3 sum=original*2.;
  float count=2.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    if(x==0&&y==0)continue;
    vec2 p=st+vec2(x,y)*px*radius;
    float w=(x*y==0?1.:.6)*(1.-smoothstep(.06,.21,abs(z-distanceAt(p))));
    sum+=textureLod(frame,p,0.).rgb*w;
    count+=w;
  }
  return sum/count;
}
vec3 desktop(vec3 original,float z){
  float focus=focusPlane.y;
  float d=focalOffset(z);
  float close=1.-smoothstep(.21,.43,z/max(.1,focus));
  float coc=max(smoothstep(.23,1.05,d),.68*close)*focusPlane.x;
  float far=smoothstep(.783,1.275,d)*focusPlane.x;
  vec3 c=original;
  if(coc>.002&&far<.999){
    float radius=clamp(.00152/px.y,.82,2.13)*coc;
    c=soften(original,z,radius);
  }
  if(far>0.){
    vec4 filtered=texture2D(backdrop,st);
    c=mix(c,filtered.rgb/max(.0001,filtered.a),far*smoothstep(.0,.045,filtered.a));
  }
  return c*mix(vec3(1.),vec3(.471,.534,.648),smoothstep(.24,1.38,d)*focusPlane.x);
}
`;

export function focusFilter(renderer,type,camera,cameraData,pass,uniforms,scratch){
  const a=new T.WebGLRenderTarget(1,1,{type,depthBuffer:false});
  const pairs=Array.from({length:7},()=>new T.Vector2());
  const axis=new T.Vector2(),source={value:a.texture};
  const tilt=new T.Vector4();
  let sigma=1.48;
  Object.assign(uniforms,{backdrop:{value:a.texture},tilt:{value:tilt}});
  const mask=pass(cameraData+separate),filter=pass(blur,{source,axis:{value:axis},pairs:{value:pairs}});
  const apply=(width,height,eye,deskZ)=>{
    if(deskZ!=null){
      const v=eye.matrixWorld.elements,p=eye.projectionMatrix.elements;
      tilt.set(-v[2]/p[0],-v[6]/p[5],v[10],v[14]-deskZ);
      // With an off-centre crop the ray through the middle of the
      // viewport is no longer the optical axis. Keep focus on the pages.
      tilt.z+=tilt.x*p[8]+tilt.y*p[9];
    }else tilt.set(0,0,1,uniforms.focusPlane.value.y);
    if(width!==a.width||height!==a.height){
      a.setSize(width,height);
      // Pair adjacent Gaussian taps in the texture unit. The sample
      // positions and their weights change only when the viewport does.
      sigma=Math.max(1.48,Math.min(5.44,.00836*height));
      const weight=x=>Math.exp(-.5*(x/sigma)**2);
      pairs.forEach((pair,i)=>{
        const x=i*2+1,w=weight(x),v=weight(x+1);
        pair.set(x+v/(w+v),w+v);
      });
    }
    renderer.setRenderTarget(a);renderer.render(mask,camera);
    const lens=uniforms.streetLens.value;
    // Below HD, keep a two-pixel falloff on distant window frames. A
    // longer focus across the lake still resolves the masts and the quay.
    const long=T.MathUtils.smoothstep(lens.y,13,25);
    const minimum=Math.max(.203,(1.008-.32*long)/sigma);
    const aperture=lens.x>0?T.MathUtils.lerp(minimum,.696,lens.w):1;
    axis.set(aperture/width,0);source.value=a.texture;
    renderer.setRenderTarget(scratch);
    // The vertical pass reads level zero. Only bloom needs the mip chain.
    const generate=scratch.texture.generateMipmaps;
    scratch.texture.generateMipmaps=false;
    try{renderer.render(filter,camera);}
    finally{scratch.texture.generateMipmaps=generate;}
    axis.set(0,aperture/height);source.value=scratch.texture;
    renderer.setRenderTarget(a);renderer.render(filter,camera);
  };
  apply.prepare=()=>{
    renderer.compile(mask,camera);
    renderer.compile(filter,camera);
  };
  return apply;
}
