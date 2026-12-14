import {T} from './atelier.js';
import {tacklePose} from './fishing.js';
import {maxSpeed} from './sailing.js';

// The wake lives in the water. Leave a short history at the stern so
// the foam already shed continues to spread when the boat turns or stops.
const count=10,interval=.28;
export function marksForLake(uniforms,state){
  const strike=new T.Vector4(0,0,-1,0);
  const wake=Array.from({length:count},()=>new T.Vector4(0,0,-5,0));
  const active={value:0};
  Object.assign(uniforms,{strike:{value:strike},wakeLine:{value:wake},wakeOn:active});
  let last=-5;
  return t=>{
    const {fishing,boat}=state;
    if(fishing){
      const {x,z}=tacklePose(fishing.side);
      const {ring,splash}=tacklePose(fishing.side,fishing);
      strike.set(x,z,ring,splash);
    }else strike.z=-1;
    const {x,z,angle,speed}=boat;
    if(!boat.aboard&&boat.moored>=0){
      if(active.value)for(const p of wake)p.w=0;
      active.value=0;
      return;
    }
    const quick=Math.abs(speed)/maxSpeed,sign=Math.sign(speed);
    const dx=Math.sin(angle)*sign,dz=Math.cos(angle)*sign;
    const bow=wake[0],stern=wake[1];
    bow.set(x+4.8*dx,z+4.8*dz,t,quick);
    stern.set(x-3.36*dx,z-3.36*dz,t,quick);
    if(t-last>=interval){
      for(let i=count-1;i>2;i--)wake[i].copy(wake[i-1]);
      wake[2].copy(stern);
      last=t;
    }
    active.value=+wake.some(p=>p.w>.025&&t-p.z<2);
  };
}

export const surfaceMarks=`
  uniform vec4 strike,wakeLine[${count}];
  uniform float wakeOn;
  vec3 disturb(vec2 p,float grain){
    vec3 result=vec3(0.);
    float age=strike.z;
    if(age>=0.&&age<1.26){
      vec2 d=p-strike.xy;
      float r=length(d);
      float u=r-.083-1.18*age+.027*grain;
      float pulse=exp(-abs(u)*29.)+.58*exp(-abs(u+.211)*34.)+.31*exp(-abs(u+.417)*42.);
      float strength=(1.-smoothstep(.34,1.26,age))*(.6+.55*strike.w);
      float front=pulse*strength*smoothstep(.012,.121,r);
      result=vec3(front*d/max(.01,r)*.4,front*(.77+.31*grain));
    }
    if(wakeOn<.5||distance(p,wakeLine[1].xy)>29.)return result;
    float nearest=1.e4,speed=0.,along=0.,elapsed=0.;
    vec2 offset=vec2(0.);
    for(int i=1;i<${count};i++){
      vec4 a=wakeLine[i-1],b=wakeLine[i];
      vec2 seg=b.xy-a.xy;
      float l2=dot(seg,seg);
      if(l2<.0001||l2>84.||max(a.w,b.w)<.025)continue;
      float u=clamp(dot(p-a.xy,seg)/l2,0.,1.);
      vec2 delta=p-mix(a.xy,b.xy,u);
      float d=dot(delta,delta);
      if(d<nearest){
        nearest=d;
        offset=delta;
        elapsed=clock-mix(a.z,b.z,u);
        speed=mix(a.w,b.w,u);
        along=i==1?u:1.;
      }
    }
    if(nearest>50.||elapsed>=2.)return result;
    float fade=smoothstep(.03,.81,speed)*(1.-smoothstep(.18,2.,elapsed));
    float r=sqrt(nearest);
    float across=.56+2.07*smoothstep(.0,.86,along)+elapsed*1.61;
    float edge=r-across+grain*.36;
    float crest=exp(-abs(edge)*3.6)+.52*exp(-abs(edge+.65)*5.7);
    float swirl=noise(p*vec2(3.7,2.9)+clock*.35)*.73+grain*.6;
    float foam=(crest*(.46+.69*swirl)+.38*smoothstep(.12,.8,swirl)
      *(1.-smoothstep(.1,across,r))*smoothstep(.68,1.,along))*fade;
    return result+vec3(offset/max(.1,r)*crest*.16*fade,foam);
  }
`;
