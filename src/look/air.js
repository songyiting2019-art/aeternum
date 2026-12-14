import {T,V,mix,smooth} from '../atelier.js';
import {zone} from '../paths.js';
import {homeById} from '../addresses.js';
import {fountain} from '../square.js';
import {keep} from '../layout.js';

// Project a break in the cloud cover along the same sun used for the
// shadow atlas. One patch illuminates roof, window, road and walker.
export const brokenSun=`
  uniform float openSky;
  float sunshine(vec3 p){
    if(openSky<.001)return 1.;
    vec2 q=p.xz-sunDir.xz*(p.y/max(.21,sunDir.y));
    float sky=sin(dot(q,vec2(.126,.237))+1.24)
             +.61*sin(dot(q,vec2(-.284,.072))-.74)
             +.36*sin(dot(q,vec2(.426,-.352))+.57);
    return mix(1.,.28+.844*smoothstep(-1.08,.447,sky),openSky);
  }
`;
export const directional=`
  directLight.color*=sunshine(world)*mix(vec3(1.),vec3(1.356,1.151,.976),openSky);
`;
export const skyFill=`
  reflectedLight.indirectDiffuse*=mix(vec3(1.),vec3(.625,.768,1.02),openSky);
  reflectedLight.indirectSpecular*=mix(vec3(1.),vec3(.702,.819,1.),openSky);
`;

// Keep the ground immediately in front of the visitor legible. A nearby
// person draws focus only when actually in front of the lens. Ease both
// focus and light at thresholds, and leave the desk to its own lens.
export function walkingLens(shared){
  const forward=new V(),offset=new V(),framing=shared.streetLens.value;
  const interiors=new Set(['study','tower','westStation','eastStation','cafe','clock']);
  let proximity=0,weight=0,reach=11;
  return (camera,view,dt,jump)=>{
    const {x,z,travel}=view;
    let close=0;
    const area=travel>.74&&(view.house||zone(x,z));
    const outside=area&&!homeById.has(area)&&!view.riding&&!interiors.has(area);
    if(outside){
      camera.getWorldDirection(forward);
      for(const actor of shared.walkers.value){
        offset.subVectors(actor.position,camera.position);
        offset.y+=actor.scale.y*1.22;
        const d=offset.length();
        if(d>5.4||d<.1)continue;
        const framed=smooth(.68,.942,offset.dot(forward)/d);
        close=Math.max(close,framed*smooth(5.4,1.65,d));
      }
      offset.set(fountain.x-x,0,fountain.z-z);
      const dist=offset.length();
      if(dist<7.5)close=Math.max(close,.59*smooth(7.5,3.2,dist)*smooth(.37,.924,offset.dot(forward)/Math.max(.01,dist)));
    }
    proximity=mix(proximity,close,jump?1:1-Math.exp(-dt*5.1));
    weight=mix(weight,outside?1:0,jump?1:1-Math.exp(-dt*6.73));
    const walk=weight*smooth(.77,1.,travel);
    const sun=smooth(.48,.994,shared.day.value)*(1.-.94*shared.storm.value);
    shared.openSky.value=walk*sun;
    const lookout=smooth(51,68,z)*smooth(6,21,Math.abs(x+40)+Math.max(0,z-51));
    // When walking up the bridge the subject is the rose window. Keep
    // the nearby walkers' focus pull and ease back when looking sideways.
    const dz=z-keep.z+10;
    const court=outside?smooth(8,3,Math.abs(x-keep.x+10))*smooth(45,29,dz)*
      smooth(.52,.93,-forward.z)*smooth(-.28,.08,forward.y):0;
    const near=view.fishing?5:11.3+13.7*lookout+3.9*smooth(12,27,camera.position.y);
    const distance=mix(near,Math.max(near,dz+6.4),court);
    reach=mix(reach,distance,jump?1:1-Math.exp(-dt*2.1));
    framing.set(walk,mix(reach,1.95,proximity),sun,proximity);
  };
}

// Integrate light along the eye ray in the cached directional shadow map.
// The field is evaluated at quarter resolution, capped at the nearest
// visible surface. A roof intercepts sunlight but sky beyond it still glows.
const illumination=`
  uniform highp sampler2DShadow sunMap;
  uniform mat4 toLight;
  uniform vec3 sunView;
  void main(){
    vec3 ray=vec3((st-.5)/(px*zoom),-1.);
    float reach=min(37.,distanceAt(st));
    vec3 origin=toLight[3].xyz;
    vec3 stepRay=mat3(toLight)*ray*(reach/16.);
    float dither=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
    vec3 samplePos=origin+stepRay*dither;
    float clear=0.;
    vec2 size=vec2(textureSize(sunMap,0));
    for(int i=0;i<16;i++){
      vec2 center=(floor(samplePos.xy*size)+.5)/size;
      float onMap=step(max(abs(samplePos.x-.5),abs(samplePos.y-.5)),.499);
      clear+=mix(.78,texture(sunMap,vec3(center,samplePos.z-.000018)),onMap);
      samplePos+=stepRay;
    }
    float glare=pow(max(0.,dot(normalize(ray),sunView)),4.);
    gl_FragColor=vec4(clear/16.,glare,0.,1.);
  }
`;

export const aerial=`
  uniform sampler2D lightPath;
  vec3 streetColour(vec3 c,float z){
    float sun=streetLens.z,portrait=streetLens.w;
    // Short focal falloff for a face and a longer one for the street.
    float lens=1.-streetLens.y/max(z,.01);
    float fall=smoothstep(.0,.856,lens);
    float amount=streetLens.x*mix(mix(.47,.801,sun),.973,portrait)*fall;
    if(amount>.001){
      vec4 farColour=texture2D(backdrop,st);
      float valid=smoothstep(.005,.114,farColour.a);
      c=mix(c,farColour.rgb/max(.0001,farColour.a),amount*valid);
    }
    float daylight=streetLens.x*sun;
    if(daylight>.001){
      vec2 air=texture2D(lightPath,st).rg;
      float lengthInAir=1.-exp(-.039*min(37.,z));
      float far=smoothstep(5.,69.,z);
      float ground=1.-smoothstep(355.,605.,z);
      float mist=(.105*far+.013*lengthInAir)*ground;
      float beam=air.x*air.x*(.049+.118*air.y)*lengthInAir;
      vec3 clear=mix(c,vec3(.321,.508,.697),mist);
      clear+=vec3(1.,.696,.363)*beam;
      float luma=dot(clear,vec3(.27,.63,.10));
      float shade=1.-smoothstep(.047,.37,luma);
      clear*=mix(vec3(1.052,1.018,.972),vec3(.842,.956,1.087),shade);
      c=mix(c,clear,daylight);
    }
    return c;
  }
`;

export function airLight(renderer,shared,camera,cameraData,pass,uniforms){
  const path=new T.WebGLRenderTarget(1,1,{format:T.RGFormat,depthBuffer:false});
  const sunMap=shared.sunDepth,toLight=new T.Matrix4(),sunView=new V();
  uniforms.lightPath={value:path.texture};
  const quad=pass(cameraData+illumination,{...uniforms,sunMap,toLight:{value:toLight},sunView:{value:sunView}});
  const render=(w,h,eye)=>{
    const shadow=shared.dayShadow.value;
    if(!shadow?.map)return;
    toLight.multiplyMatrices(shadow.matrix,eye.matrixWorld);
    sunView.copy(shared.sunDir.value).transformDirection(eye.matrixWorldInverse);
    path.setSize(Math.ceil(w/4),Math.ceil(h/4));
    renderer.setRenderTarget(path);renderer.render(quad,camera);
  };
  render.prepare=()=>renderer.compile(quad,camera);
  return render;
}
