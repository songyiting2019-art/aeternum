import {T,V,random} from '../atelier.js';
import {waterTex,waterShadow} from './water-light.js';
import {torrent} from './gully.js';
import {cataract} from '../gorges.js';

// The lip starts inside the rock. Each filament has a horizontal launch
// speed, then drops under gravity. Use elapsed flight time for all of the
// breakup, so the same streak accelerates as it approaches the pool.
const fallVertex=`
  varying vec2 flow;
  varying vec3 w;
  uniform float clock,layer;
  void main(){
    float u=uv.x,v=1.-uv.y,x=u-.5;
    float age=2.658*v-clock;
    float rib=cos(x*43.11)+.591*sin(x*67.72+.971*layer);
    float wake=sin(4.275*age+x*36.56+.628*sin(8.*age-x*9.));
    if(layer<0.){
      flow=vec2(u,uv.y-clock);
      w=position;
      w.xz+=.154*sin(5.28*flow.y+32.81*x)*vec2(.46,-1.);
      gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
      return;
    }
    float lip=33.17+.23*rib;
    float launch=15.649+.817*layer+.462*rib;
    w=vec3(63.+x*(10.89+4.29*v-1.43*layer)-.616*layer+.167*v*wake,
           lip-34.617*v*v,
           -56.194+v*launch+.231*v*wake+.149*layer);
    flow=vec2(u,age);
    gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
  }`;

const fallFragment=`
  varying vec3 w;
  varying vec2 flow;
  uniform float layer,day,storm,clock;
  uniform vec3 sunDir;
  ${waterTex}
  ${waterShadow}
  void main(){
    float u=flow.x,t=flow.y;
    if(layer<0.){
      vec4 drift=waveSample(w.xz*.213+vec2(.036*t,-.277*t));
      t+=.057*drift.g;
      u+=.017*drift.b+.009*drift.r;
    }
    float plunge=clamp(1.-w.y*.03,0.,1.);
    vec4 ribs=waveSample(vec2(u*.476+layer*.31,clock*.013));
    vec4 a=waveSample(vec2(u*1.47,t*.136)+.027*ribs.xy);
    vec4 b=waveSample(vec2(u*4.85,t*.489)+a.xy*.016);
    vec4 grit=waveSample(vec2(u*14.75,t*1.62)+b.xy*.024);
    float cut=min(u,1.-u)+.03*ribs.r+.019*a.b+.017*b.g;
    float border=smoothstep(.007,.138,cut);
    float vein=.891*ribs.b+.416*a.r+.358*b.r+.172*grit.r;
    float flowRate=smoothstep(-.616,.56,vein);
    float mist=smoothstep(.648,1.,plunge)*(.59+.38*grit.b);
    float mass=clamp(.249+.77*flowRate+.168*mist,0.,1.);
    float lit=litAt(w)*(.92-.743*storm);
    float facing=smoothstep(.01,.74,dot(normalize(cameraPosition-w),sunDir));
    vec3 dark=vec3(.047,.228,.285)*(.55+.58*lit);
    vec3 white=mix(vec3(.391,.62,.737),vec3(1.039,1.116,1.134),lit);
    float bubbles=smoothstep(-.21,.678,.59*a.b+.61*b.b+.371*grit.b+.479*flowRate+.26*mist);
    float silk=clamp(.051+.634*bubbles+.262*plunge+.172*mist,.0,1.);
    vec3 c=mix(dark,white,silk)*(.842+.146*grit.b+.207*b.r);
    if(layer<0.){
      // Air entrained by each impact breaks up the darker strands
      // before the water spills over the following rock shelf.
      float dz=min(abs(w.y-25.7),abs(w.y-11.47));
      float froth=1.-smoothstep(.05,1.52,min(dz,w.y+.729)+.57*a.g+.26*b.r);
      c=mix(c,white,.126+.19*plunge+froth*.39);
      c+=vec3(.077,.118,.129)*froth*(.76+.71*grit.r);
      mass=mix(mass,1.,.125+.39*froth);
    }
    c+=vec3(.861,.891,.942)*(.166*facing+.198*grit.a*flowRate)*lit;
    float alpha=border*mass*mix(.953,.679,max(layer,0.));
    if(alpha<.052)discard;
    gl_FragColor=vec4(c*(.174+.864*day),alpha);
    #include <colorspace_fragment>
  }
`;

const blowback=`
  uniform float clock;
  attribute vec4 seed;
  varying vec2 st;
  varying float density,foam;
  void main(){
    foam=step(.188,seed.z);
    float u=fract(seed.w+clock*mix(.284,.886+.716*seed.z,foam));
    float h=mix(2.57+2.11*seed.y,.329+2.147*seed.y,foam);
    float lift=mix(u,4.*u*(1.-u),foam);
    float drift=u*mix(3.164,1.416,foam);
    vec3 p=vec3(62.7+seed.x*12.227+drift*sin(6.48*seed.y),
                .087+h*lift,-40.749+seed.y*1.57+drift);
    vec4 mv=modelViewMatrix*vec4(p,1.);
    st=position.xy;
    float size=mix((.486+u*1.457)*(1.+seed.w),.022+.113*seed.w*seed.w,foam);
    mv.xy+=st*size*length(modelMatrix[0].xyz);
    gl_Position=projectionMatrix*mv;
    density=(1.-smoothstep(.12,1.,u))*smoothstep(0.,.028,u);
  }
`;

export function cascade(parent,waterTime,shared){
  const common={...shared.liquid,...waterTime,storm:shared.storm};
  const sheet=new T.PlaneGeometry(1,1,100,48);
  sheet.boundingSphere=new T.Sphere(new V(63,16,-48),23);
  // Let the continuous inner sheet supply the depth of the falls. Otherwise
  // the contact pass traces dark outlines of the cliff through the foam.
  // The outer strands and spray can still overlap freely.
  for(let i=-1;i<2;i++){
    const mesh=new T.Mesh(i<0?torrent():sheet,new T.ShaderMaterial({
      uniforms:{...common,layer:{value:i}},vertexShader:fallVertex,fragmentShader:fallFragment,
      transparent:true,depthWrite:i<=0,side:T.DoubleSide,forceSinglePass:true
    }));
    mesh.name='falls '+i;
    mesh.renderOrder=i;parent.add(mesh);
  }
  const rnd=random(9143),seeds=[];
  for(let i=0;i<827;i++)seeds.push(rnd()-.5,rnd(),rnd(),rnd());
  const geo=new T.InstancedBufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
  geo.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(seeds),4));
  geo.instanceCount=seeds.length/4;
  geo.setIndex([0,1,2,0,2,3]);
  geo.boundingSphere=new T.Sphere(new V(63,2.74,-38.7),12);
  const mist=new T.Mesh(geo,new T.ShaderMaterial({
    uniforms:common,vertexShader:blowback,
    fragmentShader:`
      varying vec2 st;
      varying float density,foam;
      uniform float day;
      void main(){
        float d=dot(st,st);
        float alpha=mix(.074,.694,foam)*density*(1.-smoothstep(.01,.931,d));
        gl_FragColor=vec4(vec3(.777,.96,1.037)*(.138+.859*day),alpha);
        #include <colorspace_fragment>
      }
    `,transparent:true,depthWrite:false
  }));
  mist.name='falls spray';mist.renderOrder=2;parent.add(mist);
  // Two smaller splashes use the same static seed attributes and shader.
  const spray=new T.InstancedBufferGeometry();
  spray.setAttribute('position',geo.attributes.position);
  spray.setAttribute('seed',geo.attributes.seed);spray.setIndex(geo.index);
  spray.instanceCount=187;spray.boundingSphere=geo.boundingSphere;
  for(const [u,v,y,scale] of [[-1.84,-14.89,11.63,.357],[1.61,-7.31,.08,.48]]){
    const [x,z]=cataract.at(u,v);
    const foam=new T.Mesh(spray,mist.material);
    foam.rotation.y=cataract.p.yaw;foam.scale.setScalar(scale);
    foam.position.set(62.7,0,-40.749).applyQuaternion(foam.quaternion).multiplyScalar(-scale);
    foam.position.add(new V(x,y,z));
    foam.renderOrder=2;parent.add(foam);
  }
}
