import {T} from '../atelier.js';

// Splat the sources once into a plan of the harbour. Red is the long
// specular footprint, green the soft pool around the foot of a light.
// There is no second surface in the scene. The displaced water reads
// both fields at its own position and breaks them up with its own waves.
const plan=`
  vec2 lakeUV(vec2 p){return (p+vec2(144.,16.))/vec2(288.,160.);}
`;
const vertexShader=plan+`
  uniform sampler2D townLight;
  attribute vec2 lantern;
  varying vec2 offset;
  varying float focus,flux,limit;
  void main(){
    int id=int(lantern.x);
    vec3 src=texelFetch(townLight,ivec2(id,0),0).xyz;
    vec4 bulb=texelFetch(townLight,ivec2(id,1),0);
    flux=bulb.a*min(3.18,bulb.r*.062)*lantern.y;
    vec2 ray=cameraPosition.xz-src.xz;
    float len=max(.001,length(ray));
    vec2 dir=ray/len;
    focus=len*src.y/(max(0.,cameraPosition.y)+src.y);
    limit=min(63.,len*.98);
    float along=mix(-8.,limit,position.y);
    float width=max(2.8+max(0.,along)*.144,8.-max(0.,along)*.42);
    offset=vec2(position.x*width,along);
    vec2 world=src.xz+dir*along+vec2(dir.y,-dir.x)*offset.x;
    gl_Position=vec4(lakeUV(world)*2.-1.,0.,1.);
    if(flux<.001)gl_Position=vec4(2.,2.,0.,1.);
  }
`;
const fragmentShader=`
  varying vec2 offset;
  varying float focus,flux,limit;
  uniform float distant;
  void main(){
    float u=offset.x,v=offset.y;
    float width=.176+.033*max(0.,v)+.085*distant;
    float across=abs(u)/width;
    float away=abs(focus-v)/(2.41+.354*focus);
    float line=exp(-across*1.156-away*1.11-max(0.,v)*.025);
    line*=smoothstep(.04,1.05,v)*(1.-smoothstep(.73*limit,limit+.001,v));
    float r=dot(offset,offset);
    float pool=exp(-r*.087)*(1.-smoothstep(27.,62.,r));
    gl_FragColor=vec4(flux*vec2(line,pool)*.125,0.,1.);
  }
`;

export function lakeLamps(uniforms,sockets,shared){
  const map=uniforms.harbour={value:null};
  const enabled=uniforms.lamplight={value:0},distant=uniforms.farLight={value:0};
  const list=sockets.filter(({p,kind})=>p.z>28&&p.y<13&&kind!=='window');
  const geo=new T.InstancedBufferGeometry(),p=[],ix=[],sources=[];
  for(const [i,v] of [0,.12,.25,.45,1].entries()){
    const k=i*2;
    for(const side of [-1,1])p.push(side,v,0);
    if(i)ix.push(k-2,k,k+1,k-2,k+1,k-1);
  }
  for(const {index,kind} of list){
    const strength=kind==='wire'?.32:kind==='porch'?.44:kind==='boat'?1.72:1;
    sources.push(index,strength);
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setIndex(ix);
  geo.setAttribute('lantern',new T.InstancedBufferAttribute(new Float32Array(sources),2));
  geo.instanceCount=list.length;
  const field=new T.Mesh(geo,new T.ShaderMaterial({
    uniforms:{townLight:shared.townLight,distant},vertexShader,fragmentShader,
    transparent:true,side:T.DoubleSide,forceSinglePass:true,depthTest:false,
    depthWrite:false,blending:T.AdditiveBlending
  }));
  field.frustumCulled=false;
  shared.preparePass(field);
  const n=matchMedia('(pointer:fine)').matches?160:96;
  const target=new T.WebGLRenderTarget(9*n,5*n,{format:T.RGFormat,depthBuffer:false});
  return (renderer,eye,visible)=>{
    enabled.value=0;
    if(!visible||eye.position.y<=0||shared.day.value>=.974&&shared.fairy.value<.001)return;
    const previous=renderer.getRenderTarget();
    distant.value=T.MathUtils.smoothstep(eye.position.length(),113,321);
    renderer.setRenderTarget(target);renderer.render(field,eye);
    renderer.setRenderTarget(previous);
    map.value=target.texture;enabled.value=1;
  };
}

export const harbourLight=plan+`
  uniform float lamplight,farLight;
  uniform sampler2D harbour;
  vec3 lanterns(vec2 p,vec2 slope,float wave,float ripple,float grit,float fine){
    if(lamplight<.5)return vec3(0.);
    float edge=max(abs(p.x)/144.,abs(p.y-64.)/80.);
    if(edge>=1.)return vec3(0.);
    vec2 move=vec2(slope.x*4.1+wave*.51,slope.y*4.2+ripple*.382);
    vec2 field=texture2D(harbour,lakeUV(p+move*(.54+.63*fine))).rg*8.;
    float flash=smoothstep(.061,.409,wave*.63+ripple*.48+grit*.42);
    float broken=mix(.172,flash,fine);
    float path=field.x*mix(.056+broken*1.34,.22+broken*2.19,farLight);
    float pool=field.y*(.042+.022*wave)*(1.-.51*farLight);
    float glow=1.47*path+1.18*pool;
    glow=glow/(1.+.173*glow);
    return vec3(1.,.397,.084)*glow*(1.-smoothstep(.934,1.,edge));
  }
`;
