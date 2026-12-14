import {T,TAU,random} from '../atelier.js';
import {trout,swim} from './trout.js';

// Render only the small school below the visitor. The lake samples the
// fish and their shadows along two different refracted paths. No separate
// translucent plane, no second copy of the buildings or the landscape.
export function shallows(uniforms,preparePass){
  const crossing=uniforms.crossing={value:new T.Vector4()};
  const map=uniforms.fingerlings={value:null};
  const material=new T.ShaderMaterial({
    uniforms:{clock:uniforms.clock,crossing,sunDir:uniforms.sunDir},
    side:T.DoubleSide,vertexColors:true,
    vertexShader:`
      uniform float clock;
      uniform vec4 crossing;
      attribute vec4 route;
      varying vec3 body,n;
      ${swim}
      void main(){
        float beat=clock*(5.36+.592*route.y)+route.z*37.;
        float phase=route.x+.161*clock+.074*sin(beat*.194);
        vec2 axes=mix(vec2(3.29,4.13),vec2(1.524,4.541),crossing.z)+route.z;
        vec2 centre=axes*vec2(cos(phase),sin(phase));
        vec2 tangent=normalize(axes*vec2(-sin(phase),cos(phase)));
        mat2 basis=mat2(tangent,vec2(-tangent.y,tangent.x));
        vec3 p=spine(position,beat)*route.y;
        p.xz=centre+basis*p.xz;
        p.y+=.137*sin(beat*.389);
        n=normal;n.xz=basis*n.xz;
        body=scales(position,normal,color,route.w);
        gl_Position=vec4(p.xz/7.,-p.y,1.);
      }
    `,
    fragmentShader:`
      uniform vec3 sunDir;
      varying vec3 body,n;
      void main(){
        float light=.56+.44*max(.0,dot(normalize(n),sunDir));
        gl_FragColor=vec4(body*light*vec3(1.03,.893,.747),1.);
      }
    `
  });
  const g=trout(material);
  const lane=[],rnd=random(4631);
  for(let i=0;i<9;i++){
    const phase=i===8?TAU*.12:2.14+.198*i;
    const offset=((i%2===0?-1:1)*(.189+rnd()*.613));
    lane.push(phase,.24+.147*rnd(),offset,i%3===2?.097:.69+.268*rnd());
  }
  g.setAttribute('route',new T.InstancedBufferAttribute(new Float32Array(lane),4));
  g.instanceCount=lane.length/4;
  const mesh=new T.Mesh(g,material);
  mesh.frustumCulled=false;
  preparePass(mesh);
  const n=matchMedia('(pointer:fine)').matches?512:320;
  const target=new T.WebGLRenderTarget(n,n,{samples:2});
  return (renderer,eye,visible)=>{
    crossing.value.w=0;
    if(!visible||eye.position.y>21)return;
    const {x,z}=eye.position;
    const river=Math.hypot(x+1.58,z-33.22);
    const pier=Math.hypot(x+31.733,z-71.09);
    const d=Math.min(river,pier);
    if(d>=22.5)return;
    if(river<pier)crossing.value.set(-1.58,33.22,1,1);
    else crossing.value.set(-31.733,71.09,0,1);
    crossing.value.w=1-T.MathUtils.smoothstep(d,14,22.5);
    const previous=renderer.getRenderTarget();
    renderer.setRenderTarget(target);renderer.render(mesh,eye);
    renderer.setRenderTarget(previous);
    map.value=target.texture;
  };
}

export const submergedFish=`
  uniform sampler2D fingerlings;
  uniform vec4 crossing;
  vec3 shoalLight(vec3 bed,vec2 p,vec2 ray,vec2 hit,float sun,float dist){
    if(crossing.w<.001||distance(p,crossing.xy)>9.5)return bed;
    vec2 fishUV=.5+(p+ray*.974-crossing.xy)/14.;
    vec2 shadowUV=.5+(hit+sunDir.xz*max(.0,dist-.974)*.827-crossing.xy)/14.;
    vec4 fish=texture2D(fingerlings,fishUV);
    float shade=texture2D(fingerlings,shadowUV).a;
    vec3 dark=bed*(1.-shade*.369*sun*crossing.w);
    float lens=caustics((p+sunDir.xz*.59)*.184,clock*.737);
    vec3 transmission=vec3(.108,.193,.243)+vec3(.72,.746,.641)*day;
    vec3 colour=fish.rgb*vec3(1.097,.89,.736)*transmission*(.325+(.579+.357*lens)*sun);
    colour+=fish.a*vec3(.012,.064,.082)*transmission;
    return mix(dark,dark*(1.-fish.a*.759)+colour*.704,crossing.w);
  }
`;
