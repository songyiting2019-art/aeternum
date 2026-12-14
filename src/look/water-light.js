import {T} from '../atelier.js';

export function waterLight(shared,atlas){
  const uniforms=shared.liquid={
    waveMap:{value:atlas},sunDir:shared.sunDir,openSky:shared.openSky,
    waterShadow:shared.sunDepth,waterMatrix:{value:new T.Matrix4()},castLight:{value:0}
  };
  return ()=>{
    const sun=shared.dayShadow.value;
    if(!sun?.map)return;
    uniforms.waterMatrix.value=sun.matrix;
    uniforms.castLight.value=1;
  };
}

export const waterTex= `
  uniform sampler2D waveMap;
  vec4 waveSample(vec2 p){
    vec4 l=texture2D(waveMap,p);
    return vec4((l.rgb-128./255.)*2.,l.a);
  }
  float caustics(vec2 p,float t){
    vec4 a=waveSample(p+vec2(.028,.035)*t);
    vec4 b=waveSample(mat2(.786,-.511,.511,.786)*p-.046*a.rg-vec2(.047,.017)*t);
    float fold=1.63*(a.a+b.a)+.058;
    return fold*fold;
  }
`;

export const waterShadow=`
  uniform highp sampler2DShadow waterShadow;
  uniform mat4 waterMatrix;
  uniform float castLight;
  float lightTap(vec2 uv,float depth){
    vec2 size=vec2(textureSize(waterShadow,0));
    return texture(waterShadow,vec3((floor(uv*size)+.5)/size,depth-.000055));
  }
  float litAt(vec3 world){
    if(castLight<.5)return 1.;
    vec3 q=(waterMatrix*vec4(world,1.)).xyz;
    float edge=max(abs(q.x-.5),abs(q.y-.5));
    if(edge>.5)return 1.;
    vec2 d=1.13/vec2(textureSize(waterShadow,0));
    vec2 a=d*vec2(.87,.39),b=d*vec2(-.39,.87);
    float light=lightTap(q.xy+a,q.z)+lightTap(q.xy+b,q.z)
               +lightTap(q.xy-a,q.z)+lightTap(q.xy-b,q.z);
    return mix(.25*light,1.,smoothstep(.478,.5,edge));
  }
`;

// Dusty dry stone, a darker band repeatedly wetted by the swell and a
// moving return from the water below it. Restrict it to the lower quay.
export function tideMark(s,fragment,shared){
  s.uniforms.waveMap=shared.liquid.waveMap;
  s.uniforms.tideTime=shared.windTime;
  return waterTex+'uniform float tideTime;\n'+fragment.replace('#include <opaque_fragment>',`
    if(world.y<2.42&&world.y>-.6){
      vec2 uv=world.xz*.18+vec2(.071,.222)*world.y;
      vec4 film=waveSample(uv);
      float level=world.y+.104*film.b+.035*sin(world.x*13.55+world.z*17.74);
      float stain=1.-smoothstep(.261,.77,level);
      float edge=smoothstep(-.12,.34,level)*(1.-smoothstep(.25,1.98,level));
      float a=caustics(world.zy*vec2(.157,.241)+world.x*.052,tideTime*.618);
      float b=caustics(world.xy*vec2(.182,.211)+world.z*.047,tideTime*.664);
      float ray=mix(a,b,smoothstep(.176,.812,abs(upward.z)));
      vec3 glow=vec3(.277,.688,.793)*(.067+.928*day)*(.021+.053*ray);
      outgoingLight*=mix(vec3(1.),vec3(.36,.487,.502),stain*.88);
      outgoingLight+=glow*edge*max(.0,.96-abs(upward.y))*(1.-.71*rain);
    }
    #include <opaque_fragment>
  `);
}
