import {T,V,random} from '../atelier.js';

// Repeat a small volume of independent currents. Hardware interpolation
// keeps the rising eddies continuous in space and between frames.
let currents;
function currentMap(){
  if(currents)return currents;
  const r=random(53775),size=32;
  const data=Uint8Array.from({length:size**3*4},()=>r()*256);
  currents=new T.Data3DTexture(data,size,size,size);
  currents.magFilter=currents.minFilter=T.LinearFilter;
  currents.wrapS=currents.wrapT=currents.wrapR=T.RepeatWrapping;
  currents.needsUpdate=true;
  return currents;
}

const vertexShader=`
  uniform float time;
  uniform sampler2D townLight;
  attribute vec3 burner;
  varying vec3 point,eye,viewZ;
  varying vec4 clip;
  varying vec4 flow;
  void main(){
    float level=1.;
    if(burner.x>0.)level=texelFetch(townLight,ivec2(int(burner.x),1),0).a;
    if(level<.002){gl_Position=vec4(2.,2.,2.,1.);return;}
    float growth=smoothstep(.0,.94,level);
    float scale=mix(.13,1.,growth);
    // Catch at the edge nearest the torch, then spread over the fuel.
    point=position;
    vec3 p=position*scale;
    p.xz+=burner.yz*(1.-growth);
    mat4 mv=modelViewMatrix*instanceMatrix;
    float size=projectionMatrix[1][1]*length(mv[0].xyz)*scale/max(.01,-mv[3].z);
    flow=vec4(burner.x*4.73,time*(burner.x<0.?1.24:1.),burner.x>0.?growth:0.,size);
    vec4 v=mv*vec4(p,1.);
    mat3 axes=transpose(mat3(mv))*scale;
    eye=axes*(-v.xyz)/dot(axes[0],axes[0]);
    viewZ=axes[2];
    gl_Position=projectionMatrix*v;
    clip=vec4(gl_Position.zw,projectionMatrix[2].zw);
  }`;

const fragmentShader=`
  uniform highp sampler3D currents;
  varying vec3 point,eye,viewZ;
  varying vec4 clip;
  varying vec4 flow;

  vec4 eddy(vec3 q){
    return texture(currents,q/32.)*2.-1.;
  }
  float flame(vec3 p,vec3 drift,float beat){
    float h=p.y;
    // The lowest layer clings to the wick. Narrower sheets peel off
    // as they rise. The faster, finer current breaks up the edges.
    p.xz-=h*vec2(.056+.105*sin(beat-5.6*h),.093*cos(beat*.73-6.1*h));
    vec4 a=eddy(p*vec3(5.2,2.72,5.2)+drift);
    vec4 b=eddy(p.zxy*vec3(11.,11.,5.1)+drift.zxy*2.06+.86*a.xyz);
    vec4 c=eddy(p*vec3(25.,10.,25.)+drift*4.1+1.21*b.yzx);
    vec2 axis=p.xz+(.073+.119*h)*a.xz+.063*b.xz;
    float radius=length(axis);
    float height=h+.193*a.y+.12*b.y;
    float edge=.205-.226*height-radius;
    edge+=.116*a.w+.093*b.w+.069*c.w;
    float gas=smoothstep(-.018,.034,edge);
    gas*=.72+.28*smoothstep(.0,.11,edge)+.27*b.x+.19*c.y;
    float base=(1.-smoothstep(.047,.234,radius))*(1.-smoothstep(.058,.36,h));
    return max(base,gas)*smoothstep(.0,.095,h)*(1.-smoothstep(.84,1.21,h));
  }
  void main(){
    // Integrate towards the eye from the exit face, in burner space.
    // Both the street camera and the water reflection see the same fire.
    vec3 ray=normalize(eye);
    vec3 span=vec3(.48,.65,.48)-sign(ray)*(point-vec3(0.,.62,0.));
    span/=max(abs(ray),vec3(.00001));
    float width=min(length(eye),min(span.x,min(span.y,span.z)));
    float seed=flow.x,t=flow.y;
    float beat=6.7*t+seed;
    vec3 drift=vec3(.24*t+seed,-3.62*t+seed*.38,seed*.23-.14*t);
    // A distant torch may cover only a handful of pixels.
    float samples=clamp(6.+flow.w*35.,7.,19.);
    float stepSize=width/samples;
    float fuel=0.,depth=0.,core=0.;
    for(int i=0;i<19;i++){
      float d=(float(i)+.5)*stepSize;
      if(d>=width)break;
      vec3 p=point+ray*d;
      float density=flame(p,drift,beat);
      float w=density*stepSize;
      depth+=w*d;
      fuel+=w;
      core+=w*density*(1.-smoothstep(.09,.79,p.y));
    }
    // Warm gaps in the charcoal bed show through the foot of the flame.
    if(flow.z>0.&&abs(ray.y)>.0001){
      float d=(.046-point.y)/ray.y;
      vec3 q=point+d*ray;
      if(d>0.&&d<width&&length(q.xz)<.247){
        float ash=flow.z*(.118+.083*eddy(q*19.+seed).x)*(1.-smoothstep(.22,.247,length(q.xz)));
        depth+=ash*d;fuel+=ash;
      }
    }
    float heat=smoothstep(.075,.303,core);
    vec3 colour=mix(vec3(.87,.037,.001),vec3(1.36,.581,.003),smoothstep(.066,.185,fuel));
    colour=mix(colour,vec3(5.1,4.34,.77),heat*heat);
    float alpha=smoothstep(.005,.138,fuel);
    float distanceToFire=depth/max(.001,fuel);
    // Tiny drifting flecks ride the same updraft and fade before the top.
    // Test their closest approach along this ray, even in the mirror view.
    if(flow.w>.045&&alpha<.97){
      for(int i=0;i<5;i++){
        float clock=t*(.91+.067*float(i))+float(i)*.621+seed;
        float age=fract(clock),a=floor(clock)*2.4+float(i)*3.37;
        float radius=.16+.079*sin(a+4.*age)+.052*age;
        vec3 ember=vec3(radius*cos(a)+age*.113,.14+age*1.09,radius*sin(a+.93*age));
        vec3 q=ember-point;
        float d=dot(q,ray);
        vec3 gap=q-ray*d;
        gap.y*=.54;
        float spark=1.-smoothstep(.001,.008+.003*sin(a),length(gap));
        spark*=smoothstep(.12,.31,age)*(1.-smoothstep(.53,.995,age));
        if(spark>alpha){
          colour=vec3(4.6,1.58,.062);alpha=spark;distanceToFire=d;
        }
      }
    }
    if(alpha<.016)discard;
    // Depth-test at the gas itself. Keep the opaque wall depth underneath
    // for the street's contact shadows and focus pass.
    vec2 z=clip.xy+clip.zw*dot(viewZ,ray)*distanceToFire;
    gl_FragDepth=.5+.5*z.x/z.y;
    gl_FragColor=vec4(colour,alpha);
    #include <colorspace_fragment>
  }`;

// Positive IDs read the very same ignition as the street, halo and lake.
// Negative IDs are hand torches and hearths, each with its own phase.
// A room owns only its short list of burners. Rebuilding a household
// must not create another shader material or another volume texture.
const materials=new WeakMap();
export function flames(shared,sources){
  const geo=new T.BoxGeometry(.96,1.3,.96).translate(0,.62,0);
  if(!materials.has(shared))materials.set(shared,new T.ShaderMaterial({vertexShader,fragmentShader,
    transparent:true,depthWrite:false,side:T.BackSide,
    uniforms:{time:shared.windTime,townLight:shared.townLight,currents:{value:currentMap()}}}));
  const mesh=new T.InstancedMesh(geo,materials.get(shared),sources.length);
  const matrix=new T.Matrix4(),data=[];
  sources.forEach(({index,bowl,stop,p},i)=>{
    const scale=bowl?.453*bowl:.32;
    const base=bowl?new V(p.x,p.y-.114*bowl,p.z):new V(0,-.02,0);
    matrix.makeScale(scale,scale,scale).setPosition(base);
    mesh.setMatrixAt(i,matrix);
    const edge=stop?-.18/scale:0;
    data.push(index,edge*(stop?.side??0),stop?.turn==null?0:edge*Math.cos(stop.turn));
  });
  geo.setAttribute('burner',new T.InstancedBufferAttribute(new Float32Array(data),3));
  return mesh;
}
