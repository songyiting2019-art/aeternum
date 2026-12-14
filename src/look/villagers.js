import {rounds} from '../rounds.js';
import {T,Batch,glow,mat,smooth} from '../atelier.js';
import {keeperAt,patrol} from '../nightwatch.js';
import {altitude,valid} from '../paths.js';
import {lighter,neighbours} from '../townsfolk.js';
import {movingShadows} from './shadows.js';
import {flames} from './flames.js';
import {tailor} from './wardrobe.js';

import {pose} from './gait.js';

// Sidestep into free pavement before the keeper (or the visitor) reaches
// a walker. Keep the shopper in her own lane and out of the flower beds.
function yieldWay(p,other,clearance){
  const dx=p.x-other.x,dz=p.z-other.z;
  const width=clearance*(1-smooth(.21,2.02,Math.hypot(dx,dz)));
  if(width<.001)return;
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw),sign=dx*c-dz*s<0?-1:1;
  for(const k of [sign,-sign]){
    const x=p.x+k*c*width,z=p.z-k*s*width;
    if(valid(x,z)){p.x=x;p.z=z;p.y=altitude(x,z);break;}
  }
}
// A few sparks rise from the near edge when the oil catches.
function embers(group){
  const geometry=new T.BufferGeometry(),seeds=[];
  for(let i=0;i<17;i++)seeds.push((i*.717)%1,(i*.38734)%1,(i*.5362)%1);
  geometry.setAttribute('position',new T.Float32BufferAttribute(seeds,3));
  const age={value:0},height={value:0},vp=new T.Vector4();
  const dust=new T.Points(geometry,new T.ShaderMaterial({
    uniforms:{age,height},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      uniform float age,height;
      varying float heat;
      void main(){
        float a=position.x*6.283,t=max(.0,age-.197*position.z);
        float life=t/(.37+position.y*.42);
        float dist=t*(.64+.39*position.z);
        vec3 p=vec3(cos(a)*dist+t*t*.372,(1.91+position.y*.73)*t-1.776*t*t,sin(a)*dist);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        heat=smoothstep(.0,.075,t)*(1.-smoothstep(.18,1.,life));
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(height*(.012+.027*position.z)/max(.05,-mv.z),1.,13.);
      }`,
    fragmentShader:`
      varying float heat;
      void main(){
        float r=length(gl_PointCoord-.5);
        gl_FragColor=vec4(5.7,1.71,.14,heat*(1.-smoothstep(.0,.485,r)));
      }`
  }));
  dust.frustumCulled=false;
  dust.onBeforeRender=renderer=>{height.value=renderer.getCurrentViewport(vp).w;};
  group.add(dust);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  return (active,stop,position,time)=>{
    dust.visible=!reduced&&active&&!!stop&&time>=stop.ignite&&time<stop.leave;
    if(!dust.visible)return;
    age.value=time-stop.ignite;
    dust.position.copy(position);dust.position.x-=stop.side*.18;
    if(stop.turn!=null)dust.position.z-=Math.cos(stop.turn)*.18;
  };
}

export function villagers(renderer,world,shared,sockets){
  const group=new T.Group();group.name='townsfolk';world.add(group);
  const routes=[{at:keeperAt,stops:patrol},...rounds];
  const specs=[lighter,{...lighter,coat:0x743932,trim:0xd39742},{...lighter,coat:0x233b60,trim:0x4f976f},...neighbours];
  const people=specs.map(spec=>{
    const puppet=tailor(group,spec);
    const b=new Batch();
    mat.art.footshade(b,0,.008,0,.84,.592);
    const shade=b.build(puppet.mesh,false);
    return {...puppet,shade};
  });
  const shadow=movingShadows(renderer,shared,people);
  const positions=[];
  shared.walkers={value:positions};
  const keepers=routes.map(({at,stops},i)=>{
    const sources=stops.map(stop=>sockets.find(s=>s.stop===stop).p);
    const fire=flames(shared,[{index:-1-i}]);
    const light=glow(group,0,0,0,1.11,0xff902e);
    fire.name=i?'wick'+i:'wick';group.add(fire);
    const ignite=embers(group);
    return {fire,light,ignite,stops,sources,at};
  });
  return (state,t,camera,travel)=>{
    positions.length=0;
    const watch=state.phase===1;
    let near=Infinity,closest=null;
    for(let i=0;i<people.length;i++){
      const keeper=keepers[i],puppet=people[i],spec=specs[i];
      const p=keeper?keeper.at(state.evening):spec.route(t);
      const dx=p.x-camera.position.x,dz=p.z-camera.position.z;
      if(keeper){
        keeper.position=p;p.collared=keeper.sources[p.index];
      }else if(p.speed){
        if(watch)for(const guide of keepers)yieldWay(p,guide.position,.87);
        if(dx*dx+dz*dz<6)yieldWay(p,camera.position,.91);
      }
      const dist2=(p.x-camera.position.x)**2+(p.z-camera.position.z)**2+(p.y+1.44-camera.position.y)**2;
      // A little hysteresis keeps a passing pedestrian from alternating
      // between silhouettes on the same step. No change to the skeleton.
      const range=puppet.mesh.geometry===puppet.far?16:19;
      puppet.mesh.geometry=dist2>range*range?puppet.far:puppet.near;
      puppet.mesh.visible=(!keeper||watch)&&dist2>.223;
      if(puppet.mesh.visible||keeper&&watch)pose(puppet,spec,p,t,i,keeper?.fire.position);
      if(puppet.mesh.visible)positions.push(puppet.mesh);
      if(!keeper)continue;
      const {fire,light,ignite,stops}=keeper,stop=stops[p.index];
      ignite(watch,stop,p.collared,state.evening);
      fire.visible=light.visible=watch;
      if(!watch)continue;
      light.position.copy(fire.position);
      light.position.y+=.103;
      const clock=shared.windTime.value;
      const flicker=1+.112*Math.sin(14.7*clock+i)+.083*Math.cos(22.8*clock);
      const flash=stop?Math.exp(-Math.abs(state.evening-stop.ignite)*8.4):0;
      light.material.opacity=.39*flicker+.21*flash;
      light.scale.setScalar(.87+flash*.94);
      if(dist2<near){near=dist2;closest=light.position;}
    }
    shadow(camera,travel);
    return closest;
  };
}
