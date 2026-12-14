import {filteredDepth} from '../runtime/shadow-filter.js';
import {T,V,smooth,mix} from '../atelier.js';

// Water and sky meet at the same atmospheric colour beyond the pier.
export const haze=`
  vec3 horizonLight(float daylight,float storm){
    float noon=smoothstep(.46,1.,daylight),dusk=smoothstep(.045,.46,daylight);
    vec3 c=mix(vec3(.067,.105,.25),vec3(1.73,.699,.32),dusk);
    c=mix(c,vec3(.528,.727,.951),noon);
    return mix(c,vec3(.28,.37,.51)*(.2+.75*daylight)*.87,storm*.79);
  }`;

const skyLight=`
${haze}
uniform vec3 source;
varying vec3 localPos;
uniform float time,daylight,storm,inside,skyStrength;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noiseSky(vec2 p){
  vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
  return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
}
float mist(vec2 p){
  mat2 r=mat2(1.73,1.34,-1.34,1.73);
  float n=0.,a=.5;
  for(int i=0;i<6;i++){n+=noiseSky(p)*a;p=r*p+vec2(35.,91.);a*=.51;}
  return n;
}
// The walker's far atmosphere has two ridges. The nearer one shifts
// faster along the quay. Viewed from the desk this entire sky vanishes.
vec3 ridges(vec3 c,vec3 p,vec3 light,float twilight,float noon){
  if(p.y>.23||p.y<-.068)return c;
  vec2 bearing=normalize(p.xz);
  vec2 far=normalize(bearing+cameraPosition.xz/724.);
  vec2 near=normalize(bearing+cameraPosition.xz/392.);
  float view=smoothstep(-.82,-.12,bearing.y);
  float a=mist(far*6.381+7.341);
  float b=mist(near*4.72+2.475);
  float high=.026+.208*a*a+.021*noiseSky(far*91.);
  float low=.008+.112*b*b+.007*noiseSky(near*336.);
  float height=p.y+cameraPosition.y/724.;
  vec3 ridge=mix(vec3(.015,.027,.103),vec3(.219,.143,.292),twilight);
  ridge=mix(ridge,vec3(.224,.375,.597),noon);
  float back=smoothstep(-.18,.998,dot(bearing,normalize(source.xz)));
  float clarity=view*(1.-.69*storm)*(1.-.317*back);
  float veil=smoothstep(-.014,.096,height);
  vec3 distant=mix(light,ridge,clarity*(.287+.21*veil));
  vec3 colour=mix(c,distant,1.-smoothstep(high-.003,high+.002,height));
  float v=p.y+cameraPosition.y/392.;
  float wall=(1.-smoothstep(low-.0013,low+.0016,v))*clarity;
  colour=mix(colour,mix(light,ridge,.64+.2*smoothstep(.0,.067,v)),wall);
  return mix(light,colour,smoothstep(-.042,.001,p.y));
}
void main(){
  vec3 p=normalize(localPos);
  float h=smoothstep(-.065,1.,p.y);
  float day=smoothstep(.46,1.,daylight),twilight=smoothstep(.045,.46,daylight);
  float dusk=twilight-day;
  float sun=max(dot(p,source),0.);
  vec3 horizon=horizonLight(daylight,0.);
  vec3 zenith=mix(vec3(.006,.013,.068),vec3(.059,.124,.462),twilight);
  zenith=mix(zenith,vec3(.03,.147,.413),day);
  vec3 blue=mix(vec3(.024,.066,.19),vec3(.242,.251,.61),twilight);
  blue=mix(blue,vec3(.17,.462,.81),day);
  vec3 c=mix(mix(horizon,blue,smoothstep(.0,.48,p.y)),zenith,h);
  vec2 uv=p.xz/(.38+max(p.y,0.))*3.47+vec2(time*.006,.0);
  float field=mist(uv);
  float f=mist(uv+field*.65);
  float mask=smoothstep(.48-.135*storm,.69-.145*storm,f)*smoothstep(.002,.22,p.y+.05);
  vec3 shadow=mix(vec3(.028,.039,.10),vec3(.421,.174,.316),twilight);
  shadow=mix(shadow,vec3(.54,.64,.79),day);
  vec3 silver=mix(vec3(.1,.12,.24),vec3(2.28,.704,.30),twilight);
  silver=mix(silver,vec3(1.8,1.43,1.05),day);
  float rim=clamp(.19+3.3*(field-f)+.39*pow(sun,3.)+(1.-h)*.28,.0,1.);
  c=mix(c,mix(shadow,silver,rim),mask);
  vec3 sunColor=mix(vec3(.54,.72,1.),vec3(1.,.46,.21),twilight);
  sunColor=mix(sunColor,vec3(1.,.803,.56),day);
  c+=sunColor*(.45*pow(sun,7.)+.97*pow(sun,62.)+7.*smoothstep(.9988,.9997,sun))
     *(.135+.87*twilight)*(1.-mask*.75);
  vec2 stars=vec2(atan(p.z,p.x),p.y)*218.;
  c+=smoothstep(.984,1.,hash(floor(stars)))*(1.-smoothstep(.02,.32,length(fract(stars)-.5)))*(1.-twilight);
  c=mix(c,vec3(.28,.37,.51)*(.37+f)*(.2+.75*daylight),storm*.79);
  if(inside>.0)c=mix(c,ridges(c,p,horizonLight(daylight,storm),twilight,day),inside);

  float evening=smoothstep(.07,.217,daylight)*(1.-smoothstep(.47,.613,daylight))*(1.-.971*storm);
  float e=smoothstep(.136,.44,daylight);
  float angle=clamp(.52+.42*dot(normalize(source.xz),normalize(p.xz)),.0,1.);
  float level=smoothstep(-.128,.33,p.y+cameraPosition.y*.0011+.022*(field-.42));
  vec3 duskBlue=mix(vec3(.026,.047,.167),vec3(.242,.192,.426),e);
  vec3 ember=mix(vec3(.659,.235,.296),vec3(1.762,.517,.213),.44*e+.56*angle);
  vec3 gradient=mix(ember,duskBlue,level);
  float rimLight=smoothstep(.26,.736,field)*smoothstep(-.025,.122,p.y);
  vec3 gauze=mix(gradient,gradient*vec3(.83,.711,.884),rimLight);
  c=mix(c,mix(c*vec3(.74,.62,.86),gauze,.45),evening*smoothstep(-.052,.091,p.y));
  gl_FragColor=vec4(c*skyStrength,skyStrength);
  #include <colorspace_fragment>
}`;

const color=n=>new T.Color(n);
export function lightRig(shared,limit){
  return ({sky,sun,ambient,fog,daylight,storm,time,lit,inside})=>{
    shared.dayShadow.value=sun.shadow;
    shared.inside=inside;shared.storm=storm;
    shared.windTime=matchMedia('(prefers-reduced-motion: reduce)').matches?{value:0}:time;
    sky.material.fragmentShader=skyLight;
    sky.material.uniforms.source=shared.sunDir;
    sky.material.uniforms.skyStrength={value:1};
    // A distant directional sky only seen by the walker and reflections.
    // The desktop shot transmits the library right through the clear cap.
    sky.frustumCulled=false;
    sky.material.vertexShader=`varying vec3 localPos;
      void main(){
        localPos=position;
        vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position=clip.xyww;
      }`;
    const day=new V(-.74,1.23,.76).normalize(),set=new V(.995,.411,.266).normalize();
    const moon=new V(-.67,.63,-.56).normalize(),axis=new V();
    const source=shared.sunDir.value;
    sun.shadow.normalBias=.018;sun.shadow.bias=-.000013;
    // The oblique sun projects most of the valley into a shallow band.
    // Leave space above for the mountain and the copper tower lantern.
    const wide=matchMedia('(pointer:fine)').matches;
    sun.shadow.mapSize.set(wide?4608:3072,wide?3328:2048);
    shared.sunDepth.value=filteredDepth(sun.shadow,limit);
    Object.assign(sun.shadow.camera,{left:-132,right:132,bottom:-87,top:116,far:499});
    sun.shadow.camera.updateProjectionMatrix();
    const colors=[
      [ambient.color,0x859fff,0x8bb6ff,0xb7d3ff],
      [ambient.groundColor,0x725e99,0xe89963,0xffc194],
      [sun.color,0xadceff,0xffb663,0xffdfa6],
      [fog.color,0x334b97,0xab99c4,0x9cc3ec]
    ].map(([key,...c])=>[key,...c.map(color)]);
    const grey=color(0x9bafbf),cloud=color(0xf4f6ff),violet=color(0x705487);
    let step=-1;
    return (state,travel,dt,jump,orbit)=>{
      const d=daylight.value,r=storm.value,bright=smooth(.46,1,d),blue=smooth(.04,.46,d);
      shared.day.value=d;
      shared.rain.value=mix(shared.rain.value,Number(state.climate===1),jump?1:1-Math.exp(-2*dt));
      shared.fairy.value=mix(shared.fairy.value,Number(state.lamps),jump?1:1-Math.exp(-dt*6));
      // Keep the shadow map steady while the sunset fades. Only moving
      // the dial changes the direction, shared with the sky and water.
      const next=Math.round(orbit*22);
      if(step!==next){
        step=next;
        axis.copy(moon).lerp(set,smooth(.04,.46,next/22)).lerp(day,smooth(.46,1,next/22));
        source.copy(axis).normalize();
        const evening=1-smooth(.0,.31,Math.abs(next/22-.46));
        // Move the available texels to the town at sunset. The sun is
        // looking across the short axis of the valley at this hour.
        Object.assign(sun.shadow.camera,{
          left:-132+evening*29,right:132-evening*41,
          bottom:-87+evening*41,top:116-evening*37
        });
        sun.shadow.camera.updateProjectionMatrix();
        sun.position.copy(source).multiplyScalar(270);
        sun.shadow.needsUpdate=true;
      }
      for(const [target,night,dusk,noon] of colors)target.copy(night).lerp(dusk,blue).lerp(noon,bright);
      fog.color.lerp(grey,.56*r).multiplyScalar(1.-.28*r*(1.-d));
      ambient.intensity=(.631+blue*.141+.39*bright)*(.98+.06*r);
      sun.color.lerp(cloud,r*.87);
      sun.intensity=(1.558+blue*3.73-bright*.36)*(1.-.895*r);
      // The bake stores colour returned by a white sky and two unit suns.
      // Give each its current irradiance before the receiver is shaded.
      const late=smooth(.17,.26,d)*(1-smooth(.45,.59,d));
      sun.intensity*=1.-.636*late;
      ambient.intensity*=1.-.192*late;
      ambient.groundColor.lerp(violet,.452*late);
      shared.skyEnergy.value.copy(ambient.color).multiplyScalar(.72*ambient.intensity);
      shared.solarEnergy.value.copy(sun.color).multiplyScalar(sun.intensity*blue/Math.PI);
      lit.color.setRGB(1,.89+.09*d,.67+.21*d).multiplyScalar(.79+2.37*(1.-d));
    };
  };
}

// Lights parented to a hidden room would change the shader program every
// time the player crossed its boundary. Share four slots between the shops
// and the library (two candles, window light and chandelier).
export function roomLights(scene){
  const groups=[];
  scene.traverse(obj=>{
    if(obj.isPointLight){
      groups.push({source:obj,owner:obj.parent,library:obj.getWorldPosition(new V()).z<-27});
      obj.visible=false;
    }
  });
  const slots=Array.from({length:4},()=>new T.PointLight());
  scene.add(...slots);
  return (state,library=false)=>{
    for(const lamp of slots)lamp.intensity=0;
    let i=0;
    for(const {source,owner,library:inLibrary} of groups){
      if(!owner.visible||i===slots.length||(library&&!inLibrary))continue;
      const lamp=slots[i++];
      source.getWorldPosition(lamp.position);lamp.distance=source.distance;lamp.decay=source.decay;
      lamp.intensity=source.intensity;lamp.color.copy(source.color);
    }
  };
}
