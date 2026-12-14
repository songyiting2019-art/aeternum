import {T} from '../atelier.js';

// Sub-pixel sources would otherwise disappear between samples in a distant
// view. Keep a small core and a much wider, fainter aureole, both depth tested.
const vertex=`
  attribute float lampID;
  uniform sampler2D townLight;
  uniform float screenHeight;
  varying vec3 radiance;
  varying float reach,farView;
  void main(){
    int id=int(lampID);
    vec4 src=texelFetch(townLight,ivec2(id,0),0);
    vec4 flux=texelFetch(townLight,ivec2(id,1),0);
    vec4 eye=viewMatrix*vec4(src.xyz,1.);
    float size=position.x;
    float pixels=.5*screenHeight*projectionMatrix[1][1]/max(.05,-eye.z);
    float width=size*pixels;
    float tiny=smoothstep(1.21,3.33,size);
    float minimum=(13.8+tiny*14.8)*clamp(screenHeight/872.,.62,2.6);
    minimum*=mix(.685,1.,smoothstep(6.,18.,src.z));
    float span=max(minimum,width);
    farView=1.-smoothstep(7.,29.,width*min(1.,896./screenHeight));
    reach=min(1.,194./span);
    // Stay immediately in front of the burner instead of clipping its core.
    eye.xyz-=normalize(eye.xyz)*min(.34,size*.126);
    gl_Position=projectionMatrix*eye;
    gl_PointSize=span*reach;
    radiance=vec3(1.,.387,.069)*flux.a*position.y*(1.+farView*.98);
    if(flux.a<.002||eye.z>-.15)gl_Position.w=-1.;
  }
`;
const fragment=`
  varying vec3 radiance;
  varying float reach,farView;
  void main(){
    vec2 q=gl_PointCoord-.5;
    float r=length(q)*2.,d=r*r;
    float soft=exp(-d*4.8)*.112+exp(-d*19.)*.316;
    float core=exp(-d*72.)*(.58+farView*5.13);
    float rays=exp(-min(abs(q.x),abs(q.y))*133.-r*4.74);
    vec3 tint=mix(vec3(1.),vec3(1.,1.26,1.78),min(1.,core*.41));
    gl_FragColor=vec4(radiance*tint*(soft+core+rays*.206)*(1.-smoothstep(.64,1.,r)),1.);
  }
`;

const base={transparent:true,depthWrite:false,blending:T.CustomBlending,
  blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor};
export function glimmers(parent,sockets,shared){
  const uniforms={townLight:shared.townLight,screenHeight:{value:1}};
  const geo=new T.BufferGeometry(),pos=[],ids=[];
  for(const {kind,index,radius} of sockets){
    if(kind==='window')continue;
    const wire=kind==='wire',porch=kind==='porch';
    pos.push(wire?1.15:porch?1.61:radius*.62,wire?.36:porch?.542:1,0);
    ids.push(index);
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('lampID',new T.Float32BufferAttribute(ids,1));
  const halos=new T.Points(geo,new T.ShaderMaterial({...base,uniforms,vertexShader:vertex,fragmentShader:fragment}));
  const viewport=new T.Vector4();
  halos.onBeforeRender=renderer=>{uniforms.screenHeight.value=renderer.getCurrentViewport(viewport).w;};
  halos.renderOrder=6;halos.frustumCulled=false;parent.add(halos);
  return (night,fairy)=>{
    halos.visible=night>.001||fairy>.001;
  };
}
