import {shoal} from './shoal.js';
import {T,V,random,TAU,mat} from './atelier.js';
import {lakeSurface,surfaceVertex,glassWater} from './swell.js';
import {cutMirror} from './mirror-plane.js';
import {surfaceMarks,marksForLake} from './water-marks.js';
import {shoreline} from './layout.js';

const waves=`
float hash(vec2 p) {
  vec3 p3=fract(vec3(p.xyx)*.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
  vec2 i=floor(p),u=fract(p);
  u=u*u*(3.-2.*u);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
}`;
const colorOut=`
#include <tonemapping_fragment>
#include <colorspace_fragment>
`;
export function water(world,state){
  const time={value:0}, day={value:1}, rain={value:0};
  const target=new T.WebGLRenderTarget(512,512,{type:T.UnsignedByteType,
    depthTexture:mat.art?new T.DepthTexture(512,512):null});
  const mirrorEye=new T.Vector4(0,0,0,0);
  const reflectionCamera=new T.PerspectiveCamera(), projection=new T.Matrix4();
  const surface=lakeSurface();
  const lake=new T.Mesh(surface.far,new T.ShaderMaterial({
    uniforms:{clock:time,day,rain,inside:{value:0},mirror:{value:target.texture},projection:{value:projection},
      mirrorEye:{value:mirrorEye},mirrorDepth:{value:target.depthTexture}},
    vertexShader:surfaceVertex,
    fragmentShader:`varying vec3 pos,swell;
    uniform float clock,day,rain;
    uniform mat4 projection;
    uniform sampler2D mirror;
    ${waves}
    ${surfaceMarks}
    void main(){
      vec2 p=pos.xz;
      float t=clock;
      float a=noise(p*vec2(.38,1.68)+vec2(t*.52,t*.39));
      float b=noise(p*vec2(.91,5.)-vec2(t*.83,t*.33));
      float depth=length((p-vec2(0,107))*vec2(.63,1.));
      float shore=smoothstep(19.,55.,depth+4.8*a);
      float source=length(p-vec2(63,-41));
      float bubbles=1.-smoothstep(2.,8.2,source-a-b);
      float wave=a*.63+b*.37-.5;
      float drops=0.;
      if(rain>.01){
        vec2 cell=floor(p*2.);
        float d=length(fract(p*2.)-.5), u=fract(1.62*t+hash(cell)*15.);
        drops=rain*(1.-u)*smoothstep(.045,.0,abs(d-u*.5));
        wave+=.25*drops;
      }
      vec3 view=normalize(cameraPosition-pos);
      vec4 clip=projection*vec4(pos,1.);
      vec2 uv=clip.xy/clip.w*.5+.5;
      uv+=vec2(b-.5,wave)*vec2(.007,.035)*(1.+rain)-swell.yz*vec2(.044,.079);
      vec3 refl=texture2D(mirror,clamp(uv,.002,.998)).rgb;
      vec3 normal=normalize(vec3(-swell.y,1.,-swell.z));
      float fresnel=.23+.52*pow(1.-clamp(dot(view,normal),.0,1.),3.);
      vec3 water=mix(vec3(.005,.097,.16),vec3(.024,.44,.43),shore);
      vec3 c=mix(water*(.15+.85*day)*(1.+.8*wave),refl,fresnel);
      c+=vec3(.4,.94,1.)*(.15+.85*day)*(smoothstep(.331,.52,wave)+drops*.5);
      c+=vec3(.63,.85,.9)*(.5+a*.5)*bubbles*(.16+.84*day);
      c+=vec3(.73,.93,1.)*(.21+.71*day)*disturb(p,wave).z;
      gl_FragColor=vec4(c,1.);
      ${colorOut}
    }`
  }));
  lake.name='rolling lake';
  const updateMarks=marksForLake(lake.material.uniforms,state);
  world.add(lake);
  const basin=new T.Group();world.add(basin);
  const waterTime={clock:time,day,rain};
  const tide=mat.art?.submerged(basin,waterTime,colorOut);
  glassWater(basin,waterTime,waves,colorOut,tide?.glass);
  shoal(basin,waterTime,colorOut,tide);
  // Paint the lake after the banks. At eye level the vertex shader
  // extends the horizon beyond the miniature's bounding circle.
  if(mat.art){lake.renderOrder=7;lake.frustumCulled=false;}
  const lightWater=mat.art?.tintWater(lake.material,waves,colorOut,mat.art.sockets,world);
  reflectionCamera.userData.reflection=true;
  if(mat.art)mat.art.cascade(world,waterTime);
  else paintedFalls(world,time,day);
  const film=!!mat.art;
  // Read the previous visibility result only when it is already available.
  // When houses hide every water sample, keep the mirror until we turn or
  // the first uncovered pixel appears. We still shade all visible ripples.
  let frame=0,eye=null,pending=false,query=null,waterInView=true,testing=false;
  if(film){
    lake.onBeforeRender=(renderer,scene,camera)=>{
      if(camera!==eye||pending||waterInView&&frame%9!==1)return;
      const gl=renderer.getContext();
      query??=gl.createQuery();
      if(!query)return;
      gl.beginQuery(gl.ANY_SAMPLES_PASSED,query);
      testing=true;
    };
    lake.onAfterRender=renderer=>{
      if(!testing)return;
      const gl=renderer.getContext();
      gl.endQuery(gl.ANY_SAMPLES_PASSED);testing=false;pending=true;
    };
  }
  const lastEye=new V(900,0,0),lastRay=new V();
  const direction=new V(),cut=new T.Plane(new V(0,1,0),-.04);
  return function update(t,light,wet,renderer,scene,camera,enclosure,force){
    time.value=t;day.value=light;rain.value=wet;
    updateMarks(t);
    if(!frame&&film){
      if(renderer.extensions.has('EXT_color_buffer_float'))target.texture.type=T.HalfFloatType;
      if(matchMedia('(pointer:fine)').matches)target.setSize(800,576);
    }
    eye=camera;
    basin.visible=camera.position.y>0&&camera.position.lengthSq()>160*160&&lake.material.uniforms.inside.value<.89;
    if(pending){
      const gl=renderer.getContext();
      if(gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE)){
        waterInView=gl.getQueryParameter(query,gl.QUERY_RESULT);
        pending=false;
      }
    }
    camera.getWorldDirection(direction);
    // The mirror is sampled with its saved projection. A two metre motion
    // near the quay matters, the same motion from several hundred metres
    // away does not. Bound parallax by the distance to the nearest shore.
    // The regular refresh is still at most three frames apart while visible.
    const gap=camera.position.length()-shoreline;
    const allowance=Math.max(2.5,.17*gap);
    const largeStep=lastEye.distanceToSquared(camera.position)>allowance*allowance||
      lastRay.dot(direction)<(gap>0?.991:.996);
    // A cheaper silhouette keeps the visibility query alive in streets
    // behind the quay. Restore the full surface on a turn or at first sight.
    const far=basin.visible&&camera.projectionMatrix.elements[5]<4.58;
    lake.geometry=far||(!waterInView&&!force&&!largeStep)?surface.far:surface.fine;
    lightWater?.(renderer,camera,waterInView||force||largeStep);
    mirrorEye.set(0,0,0,0);
    if((frame++%3!==0||!waterInView)&&!force&&!largeStep){
      if(film&&lastEye.distanceToSquared(camera.position)>.001){
        const {x,y,z}=camera.position;
        mirrorEye.set(x,-y,z,1).applyMatrix4(projection);
      }
      return;
    }
    lastRay.copy(direction);lastEye.copy(camera.position);
    reflectionCamera.projectionMatrix.copy(camera.projectionMatrix);
    // The reflected up vector reverses the horizontal axis. Mirror a
    // pointer-centred crop too, with a margin for ripples and moving eyes.
    const p=reflectionCamera.projectionMatrix.elements;
    p[0]*=.927;p[5]*=.927;p[8]*=-.927;p[9]*=.927;
    reflectionCamera.position.copy(camera.position);reflectionCamera.position.y*=-1;
    direction.y*=-1;
    reflectionCamera.up.set(0,-1,0);
    reflectionCamera.lookAt(direction.add(reflectionCamera.position));
    reflectionCamera.updateMatrixWorld();
    if(!cutMirror(reflectionCamera,cut))return;
    projection.multiplyMatrices(reflectionCamera.projectionMatrix,reflectionCamera.matrixWorldInverse);
    const submerged=basin.visible;basin.visible=false;
    lake.visible=false; const visible=enclosure.visible;enclosure.visible=false;
    renderer.setRenderTarget(target);renderer.render(scene,reflectionCamera);renderer.setRenderTarget(null);
    enclosure.visible=visible; lake.visible=true;basin.visible=submerged;
  };
}

function paintedFalls(world,time,day){
  const fallMat=new T.ShaderMaterial({
    uniforms:{clock:time,day},transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`varying vec2 st;uniform float clock;
      void main(){
        st=uv;
        vec3 p=position;
        p.z+=sin(uv.x*65.+uv.y*9.+clock*2.)*.1;
        p.x+=sin(uv.y*12.+clock+uv.x*8.)*.07;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`varying vec2 st;
    uniform float clock,day;
    ${waves}
    void main(){
      vec2 p=vec2(st.x,sqrt(1.01-st.y));
      float flow=noise(vec2(p.x*18.,p.y*6.-clock*4.));
      float foam=noise(vec2(p.x*53.,p.y*7.-clock*8.));
      float stripes=noise(vec2(p.x*21.,clock*.45));
      float alpha=smoothstep(.0,.1,min(p.x,1.-p.x)+foam*.04)*(.34+.33*stripes+.36*flow);
      vec3 tint=mix(vec3(.13,.47,.57),vec3(.94,1.,1.),clamp(foam*.6+flow*.54+stripes*.26,0.,1.));
      gl_FragColor=vec4(tint*(.14+day),alpha);
      ${colorOut}
    }`
  });
  for(let layer=0;layer<2;layer++){
    const geo=new T.PlaneGeometry(1,1,40,42),p=geo.attributes.position;
    for(let i=0;i<p.count;i++){
      const t=1-geo.attributes.uv.getY(i), u=p.getX(i);
      p.setXYZ(i,63+u*(11.2+t*3.7-layer*2.95)-layer*1.4,35-36*t*t,
        -55+Math.sqrt(t)*14.5+layer*.85+Math.cos(23*u)*.32);
    }
    world.add(new T.Mesh(geo,fallMat));
  }
  const rnd=random(583), mist=new T.BufferGeometry(), cloud=[];
  for(let i=0;i<280;i++)cloud.push(rnd()*TAU,rnd(),rnd());
  mist.setAttribute('position',new T.Float32BufferAttribute(cloud,3));
  const spray=new T.Points(mist,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{clock:time,day},
    vertexShader:`uniform float clock;varying float opacity;
    void main(){
      float age=fract(position.y+clock*(.52+.42*position.z));
      float r=1.8+age*6.;
      vec3 p=vec3(63.+r*cos(position.x),.65+age*(2.+position.z*5.),-41.+r*sin(position.x));
      vec4 mv=modelViewMatrix*vec4(p,1.);
      gl_PointSize=clamp((1.+age)*1450./-mv.z,2.,96.);
      gl_Position=projectionMatrix*mv;
      opacity=(1.-age)*.24;
    }`,
    fragmentShader:`varying float opacity;uniform float day;
    void main(){gl_FragColor=vec4(vec3(.81,.94,.98)*(.26+.74*day),opacity*(1.-smoothstep(.0,.5,length(gl_PointCoord-.5))));}`
  }));
  spray.frustumCulled=false;world.add(spray);
}
