import {T} from '../atelier.js';
import {shallows,submergedFish} from './shallows.js';
import {cascade} from './cascade.js';
import {submerged} from './submerged.js';
import {bedUV} from './landscape.js';
import {waterLight,waterTex,waterShadow} from './water-light.js';
import {soundings,bankDistance} from './soundings.js';
import {haze} from './daylight.js';
import {brokenSun} from './air.js';
import {lakeLamps,harbourLight} from './lake-lamps.js';
import {surfaceMarks} from '../water-marks.js';

export function lakeFinish(shared,atlas){
  const bottom=shared.bottom={value:null},sun=waterLight(shared,atlas);
  function survey(columns,positions,bed){
    bottom.value=soundings(columns,positions,bed);
  }
  function tintWater(material,waves,out,sockets,world){
    // The hull rotates as well as rising with the lake. Transform each
    // water sample back into the actual vessel's local coordinates.
    const boats=world.children.filter(child=>child.userData.keel);
    const inverse=boats.map(()=>new T.Matrix4());
    Object.assign(material.uniforms,shared.liquid,{bottom,inside:shared.inside,storm:shared.storm,
      cliffMap:shared.cliffMap,waterline:{value:bankDistance(world)},keels:{value:inverse}});
    material.fragmentShader=lake(waves,out,boats.length);
    const school=shallows(material.uniforms,shared.preparePass);
    const lamps=lakeLamps(material.uniforms,sockets,shared);
    return (renderer,camera,visible)=>{
      sun();
      for(let i=0;i<boats.length;i++)inverse[i].copy(boats[i].matrix).invert();
      school(renderer,camera,visible);
      lamps(renderer,camera,visible);
    };
  }
  return {survey,tintWater,
    cascade:(world,uniforms)=>cascade(world,uniforms,shared),
    submerged:(basin,uniforms,out)=>submerged(basin,uniforms,out,shared)};

}

const motion=`
  // Crossfade two parcels at half-period intervals. No rewind at the
  // end of an advection cycle and no stationary crease at a fork.
  vec4 channel(vec2 p,vec2 velocity,float t){
    float u=fract(.345*t),v=fract(u+.5);
    vec2 scale=vec2(.432,.244);
    vec4 a=waveSample((p-(u-.5)*velocity*2.76)*scale);
    vec4 b=waveSample((p-(v-.5)*velocity*2.76)*scale+vec2(.317,.774));
    return mix(a,b,abs(2.*u-1.));
  }

  vec3 rainfall(vec2 p,float t,float pixel){
    vec2 cell=floor(p),offset=fract(p)-.5;
    float dt=t*1.34+hash(cell)*34.;
    float u=fract(dt);
    vec2 seed=cell+floor(dt)*vec2(5.1,1.737);
    vec2 r=offset-.39*(vec2(hash(seed+.17),hash(seed+.741))-.5);
    float d=length(r),front=d-u*.319;
    float amp=smoothstep(.31,.71,hash(seed+.58))*(1.-u)*smoothstep(.0,.063,u)*(1.-smoothstep(.26,.301,d));
    float outwave=front/max(.012,.008+.51*pixel);
    float rim=exp(-outwave*outwave)*amp;
    float tail=sin(145.*front)*exp(-abs(27.*front))*amp;
    return vec3(r/max(.001,d)*(tail+.28*rim),rim);
  }
`;

// Refract into the depth survey. Correct the first intersection with the
// bed a second time. A rising bank changes the path through water, even
// for two adjacent pixels at the same height.
const refraction=`
  float bedDepth(vec2 p){return max(0.,textureLod(bottom,bedUV(p),0.).g*24.-3.);}
  vec3 throughWater(vec2 p,vec3 view,vec3 n,float depth,float sun,float flow,float clarity){
    vec3 ray=refract(-view,n,.7519);
    float y=max(.38,-ray.y);
    float dist=depth/y;
    vec3 base=mix(vec3(.0058,.123,.183),vec3(.009,.184,.164),flow);
    vec3 exposure=mix(vec3(.127,.273,.43),vec3(.882,1.,1.04),day);
    vec3 lighting=exposure*mix(vec3(.48,.64,.78),vec3(1.07,1.12,1.13),sun);
    vec3 water=base*lighting;
    float far=1.-smoothstep(5.4,10.4,dist);
    if(far*clarity<.002)return water;
    vec2 hit=p+ray.xz*dist;
    float next=bedDepth(hit)/y;
    dist=mix(dist,next,clamp(.75-.14*abs(dist-next),.23,.67));
    hit=p+ray.xz*dist;
    vec3 rock=texture2D(cliffMap,hit*.195).rgb;
    vec3 grit=texture2D(cliffMap,hit*.711).rgb;
    float fleck=dot(grit,vec3(1.43,3.15,1.1));
    float sand=dot(rock,vec3(1.38,3.14,1.64));
    vec3 sediment=mix(vec3(.278,.29,.221),vec3(.61,.519,.328),smoothstep(.6,1.2,sand));
    sediment*=clamp((.546+.48*fleck)*sand,.21,2.31);
    float caustic=caustics((hit+sunDir.xz*dist*.659)*.141,clock*.748);
    vec3 floorLight=exposure*(vec3(.217,.318,.39)+vec3(1.07,.94,.68)*sun*(.338+.48*caustic));
    vec3 transmit=exp(-vec3(.703,.335,.277)*dist);
    vec3 bottomLight=sediment*floorLight;
    vec3 bed=mix(water,bottomLight,transmit*far*clarity);
    return shoalLight(bed,p,ray.xz/y,hit,sun,dist);
  }`;

function lake(waves,out,boats){
  return `
    varying vec3 pos,swell;
    uniform vec3 sunDir;
    uniform float clock,day,rain,inside,storm;
    uniform mat4 projection;
    uniform vec4 mirrorEye;
    uniform sampler2D mirrorDepth;
    uniform sampler2D mirror,bottom,waterline,cliffMap;
    ${boats?'uniform mat4 keels['+boats+'];':''}
    ${haze}
    ${waves}
    ${surfaceMarks}
    ${bedUV}
    ${waterTex}
    ${waterShadow}
    ${brokenSun}
    ${harbourLight}
    ${motion}
    ${submergedFish}
    ${refraction}

    void main(){
      vec2 p=pos.xz;
      float t=clock;
      vec3 view=normalize(cameraPosition-pos);
      float span=length(p);
      float pixel=length(fwidth(p));
      float fine=1.-smoothstep(.064,.581,pixel);
      vec4 survey=textureLod(bottom,bedUV(p),0.);
      float basin=smoothstep(130.,149.,span);
      float depth=mix(max(.047,survey.g*24.-3.+swell.x),18.,basin);
      vec2 velocity=(survey.ba*255.-128.)/127.*(1.-basin);
      float river=smoothstep(.011,.538,length(velocity));
      vec2 bankUV=(p+vec2(120.,54.))/vec2(240.,160.);
      float bank=texture2D(waterline,bankUV).r;
      vec2 border=min(bankUV,1.-bankUV);
      bank*=smoothstep(.0,.01,min(border.x,border.y));
      float hull=0.,wake=0.;
      ${boats?`for(int i=0;i<${boats};i++){
        vec3 local=(keels[i]*vec4(pos,1.)).xyz;
        float u=local.z/3.76;
        float beam=1.404*pow(max(0.,1.-u*u),.718)*(1.-.146*u);
        float h=.951+.395*u*u+.074*u-local.y;
        float r=abs(local.x)-beam*clamp(.86-.68*(h-.926),.14,.97);
        float gap=length(vec2(max(0.,r),max(0.,abs(local.z)-3.71)));
        hull=max(hull,1.-smoothstep(.02,1.63,gap));
        wake=max(wake,(.13+.87*pow(.5+.5*sin(22.*gap-4.73*t+u),3.))*(1.-smoothstep(.0,.84,gap)));
      }`:''}

      mat2 wind=mat2(.867,.498,-.498,.867);
      vec2 drift=wind*p;
      vec4 longWave=waveSample(drift*vec2(.063,.146)-vec2(.018,.067)*t);
      vec4 crossWave=waveSample(p*.226+longWave.xy*.025-vec2(.158,-.044)*t);
      vec4 grit=waveSample(drift*vec2(.521,.789)+crossWave.xy*.039+vec2(-.074,.239)*t);
      vec4 current=vec4(0.);
      if(river>.001)current=channel(p+.095*longWave.xy,velocity,t);
      float rough=.79+.34*longWave.z+.43*storm;
      vec2 slope=-swell.yz+((longWave.xy*vec2(.046,.12)+grit.xy*.037*fine)*wind
                  +crossWave.xy*.058)*rough;
      slope=mix(slope,.44*slope+.137*current.xy,river);
      float wave=.479*longWave.z+.289*crossWave.z+grit.z*.187*fine+.233*river*current.z;
      float streak=smoothstep(.39,.91,current.z+.339*crossWave.z+.32*grit.z);
      vec3 drops=vec3(0.);
      if(rain>.001&&pixel<.091){
        drops=(rainfall(p*1.7,t,pixel*1.7)+rainfall(p*2.56+.57,t*1.11,pixel*2.56))
              *rain*(1.-smoothstep(.016,.091,pixel));
        slope+=drops.xy*.184;
      }
      vec3 marks=disturb(p,wave);
      slope+=marks.xy;
      vec3 N=normalize(vec3(slope.x,1.,slope.y));
      vec3 R=reflect(-view,N);
      float NdotV=clamp(dot(view,N),0.,1.);
      vec3 flatR=vec3(-view.x,view.y,-view.z);
      // Project the reflected ray into the same oblique camera that
      // rendered the quay, so rotating the view also rotates distortion.
      vec4 clip=projection*vec4(pos,1.);
      vec4 bend=projection*vec4((R-flatR)*min(14.,.229*abs(clip.w)),0.);
      vec2 uv=clip.xy/clip.w;
      vec2 delta=(clip.xy+bend.xy)/max(.01,abs(clip.w+bend.w))-uv;
      uv=.5+.5*uv+clamp(.5*delta,vec2(-.034),vec2(.034))*(1.-.81*max(bank,hull));
      // On intervening frames, intersect the current reflected ray with
      // the last depth field. In homogeneous coordinates the point lies
      // on q - t*eye, so z = depth*w gives t without a matrix inverse.
      if(mirrorEye.z!=0.){
        vec2 start=(uv*2.-1.)*clip.w;
        for(int pass=0;pass<2;pass++){
          float d=texture2D(mirrorDepth,uv).r*2.-1.;
          float dist=min(-.001,mirrorEye.z-d*mirrorEye.w);
          float t=clamp((clip.z-d*clip.w)/dist,0.,1.);
          uv=.5+.5*(start-t*mirrorEye.xy)/max(.001,clip.w-t*mirrorEye.w);
        }
      }
      vec3 reflected=texture2D(mirror,clamp(uv,.002,.998)).rgb;
      float lit=litAt(pos)*sunshine(pos)*(1.-.86*storm);
      float sun=lit*(1.-.74*hull);
      float fresnel=.081+.709*pow(1.-NdotV,3.42);
      fresnel+=.081*river+.024*rough;
      float clarity=(1.-smoothstep(.268,1.942,pixel))*(1.-.34*storm);
      vec3 body=throughWater(p,view,N,depth,sun,river,clarity);
      body*=1.+wave*.143;
      body*=1.-.54*hull-.31*bank;
      vec3 c=mix(body,reflected,fresnel);
      float spec=max(0.,dot(R,sunDir));
      float sparkle=pow(spec,869.)*9.2+pow(spec,118.)*.81+pow(spec,18.)*.135;
      vec3 tint=mix(vec3(.73,.829,1.),vec3(1.,.581,.258),smoothstep(.08,.43,day));
      tint=mix(tint,vec3(1.,.868,.593),smoothstep(.52,1.,day));
      c+=tint*sun*sparkle*(.102+day*.91);
      float edge=bank+wave*.147+.06*grit.z;
      float fringe=.68*smoothstep(.741,1.038,edge)+.25*smoothstep(.411,.972,edge);
      float bubbles=smoothstep(.22,.643,grit.z+.43*crossWave.z);
      float ripple=fringe*(.152+.867*bubbles)+wake*(.134+.59*bubbles);
      float foam=river*streak*(.058+.64*bank+.19*bubbles);
      float source=length((p-vec2(62.,-41.))*vec2(.58,1.));
      float rollers=sin(5.11*source-4.3*t+.93*longWave.z);
      foam+=(1.-smoothstep(1.36,6.92,source-wave*2.4-.342*rollers))*(.51+bubbles*.54+.42*wave+.126*rollers);
      vec3 white=vec3(.719,.943,1.)*(.134+day*.89)*(.344+.737*sun);
      c+=white*(foam+ripple+.195*drops.z);
      c+=vec3(.71,.936,1.)*(.168+.47*day+.23*sun)*marks.z;
      c+=lanterns(p,slope,wave*.83,crossWave.z*.691,grit.z*.743,fine);
      float distant=smoothstep(167.,419.,span)*smoothstep(.26,.89,inside);
      c=mix(c,horizonLight(day,storm),distant);
      gl_FragColor=vec4(c,1.);
      ${out}
    }`;
}
