import {T,V,TAU,random,clamp,smooth} from '../atelier.js';
import {radius,centerY,miniScale,footY} from '../globe-size.js';

// A top-down depth buffer for the falling flakes. Rasterise the actual
// ridges, slopes, bridges and quays once, without reading back the GPU.
// Skip foliage, lamps and loose props so a wisp can't perch in mid-air.
const size=512,k=size/(2*radius),half=size*.5;
function* landingMap(world,materials){
  const floor=new Float32Array(size*size);
  const receivers=new Set(['terrain','stone','paving','roof','dressed','deck','wood'].map(key=>materials[key]));
  const a=new V(),b=new V(),c=new V();
  function corner(p,i,out,m){
    const x=p[i*3],y=p[i*3+1],z=p[i*3+2];
    if(m){
      out.x=(m[0]*x+m[4]*y+m[8]*z+m[12])*k+half-.5;
      out.y=m[1]*x+m[5]*y+m[9]*z+m[13];
      out.z=(m[2]*x+m[6]*y+m[10]*z+m[14])*k+half-.5;
    }else{
      out.x=x*k+half-.5;out.y=y;out.z=z*k+half-.5;
    }
  }
  // Only one camera-independent height field. Work in short groups,
  // including for a single large mesh like the mountain.
  const surfaces=[];
  world.updateMatrixWorld();
  world.traverseVisible(obj=>{
    if(!obj.isMesh||!obj.castShadow||!receivers.has(obj.material))return;
    if(!obj.isInstancedMesh||obj.userData.collectSnow)surfaces.push(obj);
  });
  const identity=new T.Matrix4();
  function raster(matrix,p,ix,start,end){
    const m=matrix.equals(identity)?null:matrix.elements;
    const vertices=p.array;
    for(let i=start;i<end;i+=3){
      corner(vertices,ix?ix[i]:i,a,m);
      corner(vertices,ix?ix[i+1]:i+1,b,m);
      corner(vertices,ix?ix[i+2]:i+2,c,m);
      const bx=b.x-a.x,bz=b.z-a.z,cx=c.x-a.x,cz=c.z-a.z,det=bx*cz-bz*cx;
      if(det>=-.019||Math.max(a.y,b.y,c.y)<0)continue;
      const x0=Math.max(0,Math.ceil(Math.min(a.x,b.x,c.x))),x1=Math.min(size-1,Math.max(a.x,b.x,c.x));
      const z0=Math.max(0,Math.ceil(Math.min(a.z,b.z,c.z))),z1=Math.min(size-1,Math.max(a.z,b.z,c.z));
      for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
        const u=((x-a.x)*cz-(z-a.z)*cx)/det,v=((z-a.z)*bx-(x-a.x)*bz)/det;
        if(u<-.0001||v<-.0001||u+v>1.0001)continue;
        const h=a.y+u*(b.y-a.y)+v*(c.y-a.y);
        const at=z*size+x;
        floor[at]=Math.max(floor[at],h);
      }
    }
  }
  let budget=0;
  const chunk=3*16384;
  const transform=new T.Matrix4();
  for(const obj of surfaces){
    const geo=obj.geometry,p=geo.attributes.position,ix=geo.index?.array;
    const count=geo.userData.tiers?.[0]??ix?.length??p.count;
    // Survey opted-in instances before any per-camera culling takes place.
    for(let k=0;k<(obj.isInstancedMesh?obj.count:1);k++){
      if(obj.isInstancedMesh){
        obj.getMatrixAt(k,transform);
        transform.premultiply(obj.matrixWorld);
      }
      for(let i=0;i<count;i+=chunk){
        const end=Math.min(count,i+chunk);
        raster(obj.isInstancedMesh?transform:obj.matrixWorld,p,ix,i,end);
        budget+=end-i;
        if(budget>=chunk){budget=0;yield;}
      }
    }
  }
  return (x,z)=>floor[Math.floor(z*k+half)*size+Math.floor(x*k+half)]+.117;
}

const vertex=`
  attribute float seed,fading;
  uniform float clock,height,day,fade;
  varying vec3 tint;
  varying float brightness,star;
  void main(){
    vec4 view=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*view;
    float dist=max(.01,-view.z);
    float farView=smoothstep(74.,290.,length(cameraPosition));
    float scale=mix(.103,.878,farView);
    float spin=clock*(2.57+seed*2.78)+seed*321.;
    float facet=.5+.5*cos(spin);
    float size=(.37+.93*fract(seed*59.))*(.78+.22*facet);
    float glint=smoothstep(.962,1.,facet);
    float glimmer=step(.936,seed);
    float flake=height*projectionMatrix[1][1]*scale*size/dist;
    gl_PointSize=clamp(max(mix(1.57,1.44,farView),flake)*(1.+glint*(.29+glimmer*.961)),1.,18.);
    tint=mix(vec3(.87,1.046,1.267),vec3(1.67,1.034,.389),glimmer);
    tint*=(.68+.36*day)*(.833+.393*facet+glint*(.94+glimmer*3.7));
    brightness=fading*fade*(.48+.31*facet)*smoothstep(.65,2.91,dist);
    star=glimmer*glint;
    if(brightness<.01)gl_Position.w=-1.;
  }`;
const fragment=`
  varying vec3 tint;
  varying float brightness,star;
  void main(){
    vec2 p=abs(gl_PointCoord-.5)*2.;
    float r=length(p);
    float a=1.-smoothstep(.17,.98,r);
    float ray=exp(-min(p.x,p.y)*9.)*(1.-smoothstep(.0,1.,r));
    gl_FragColor=vec4(tint,brightness*mix(a,min(1.,ray*1.6+.98*a*a),star));
  }`;

export function snowstorm(world,materials){
  const count=matchMedia('(pointer:fine)').matches?5400:3560;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const positions=new Float32Array(count*3),speed=new Float32Array(count*3);
  const rnd=random(8297),seeds=Float32Array.from({length:count},()=>rnd());
  const cover=new Float32Array(count),geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage));
  geo.setAttribute('seed',new T.BufferAttribute(seeds,1));
  geo.setAttribute('fading',new T.BufferAttribute(cover,1).setUsage(T.DynamicDrawUsage));
  const uniforms={day:materials.art.shared.day,clock:{value:0},height:{value:0},fade:{value:1}};
  const flakes=new T.Points(geo,new T.ShaderMaterial({
    vertexShader:vertex,fragmentShader:fragment,uniforms,transparent:true,depthWrite:false
  }));
  const vp=new T.Vector4();
  flakes.onBeforeRender=renderer=>{uniforms.height.value=renderer.getCurrentViewport(vp).w;};
  flakes.name='loose snow';flakes.renderOrder=7;flakes.frustumCulled=false;flakes.visible=false;
  world.add(flakes);
  let land;
  const R=radius-1.44;
  let age=100,turn=1,serial=0,angle=0,angularSpeed=0,pitchSpeed=0;
  let force=1,visibleAtStart=0,dustAtStart=0;
  const motion={roll:0,pitch:0,shift:new V()};
  function scatter({shakeImpulse,shakeBearing}){
    force=Math.abs(shakeImpulse);
    turn=-Math.sign(shakeImpulse);
    // The glass follows the last stroke. Loose snow initially trails it
    // in screen space, even after spinning the town to the opposite bank.
    const dx=-18*shakeImpulse*Math.cos(shakeBearing),dz=18*shakeImpulse*Math.sin(shakeBearing);
    visibleAtStart=flakes.visible?uniforms.fade.value:0;
    dustAtStart=materials.art.shared.looseDust.value;
    if(!reduced){
      angularSpeed=clamp(angularSpeed*.36-2.64*shakeImpulse,-3.49,3.49);
      pitchSpeed=clamp(pitchSpeed*.41+.518*force,-.7,.7);
    }
    for(let i=0,j=0;i<count;i++,j+=3){
      const a=rnd()*TAU;
      if(!flakes.visible||cover[i]<.013){
        const r=Math.sqrt(rnd())*(i%5?143:92);
        positions[j]=r*Math.sin(a);positions[j+2]=r*Math.cos(a);
        positions[j+1]=land(positions[j],positions[j+2])+rnd()*.77;
      }
      const x=positions[j],z=positions[j+2],h=positions[j+1];
      const impulse=(18+rnd()*54)*force,carry=flakes.visible&&cover[i]===1?.284:0;
      speed[j]=speed[j]*carry+Math.cos(a)*impulse+turn*z*.32*force+dx;
      speed[j+2]=speed[j+2]*carry+Math.sin(a)*impulse-turn*x*.32*force+dz;
      speed[j+1]=speed[j+1]*carry+force*(24+169*rnd()**1.49)*(1-.0063*Math.min(113,h));
      cover[i]=1;
    }
    flakes.visible=true;age=0;
  }
  function advance(dt){
    const drag=Math.exp(-dt*1.28),swirl=Math.exp(-age*.265)*turn*force;
    for(let i=0,j=0;i<count;i++,j+=3){
      if(cover[i]<=0)continue;
      if(cover[i]<1){cover[i]=Math.max(0,cover[i]-dt*.39);continue;}
      let x=positions[j],y=positions[j+1],z=positions[j+2];
      const flow=y*.077+age*1.73+seeds[i]*13.72;
      const curl=.316*swirl;
      let u=speed[j]*drag+(1-drag)*(curl*z+6.1*Math.sin(flow+z*.048));
      let w=speed[j+2]*drag+(1-drag)*(-curl*x+5.15*Math.cos(flow+x*.069));
      let v=speed[j+1]*drag-(1-drag)*(5.67+seeds[i]*3.62+Math.sin(flow));
      x+=u*dt;z+=w*dt;y+=v*dt;
      const dy=y-centerY,d2=x*x+dy*dy+z*z;
      if(d2>R*R){
        // Glancing collisions slide along the inside, losing normal speed.
        const inv=1/Math.sqrt(d2),nx=x*inv,ny=dy*inv,nz=z*inv;
        const impulse=1.31*Math.max(0,nx*u+ny*v+nz*w);
        x=nx*R;y=centerY+ny*R;z=nz*R;
        u-=nx*impulse;v-=ny*impulse;w-=nz*impulse;
      }
      const floor=land(x,z);
      if(y<=floor){
        if(v<=0){cover[i]=.9999;u=v=w=0;}
        y=floor;
      }
      positions[j]=x;positions[j+1]=y;positions[j+2]=z;
      speed[j]=u;speed[j+1]=v;speed[j+2]=w;
    }
    age+=dt;
    angularSpeed-=(angle*284+angularSpeed*7.17)*dt;
    // Mechanical stops keep rapid repeated kicks within the desk.
    angle=clamp(angle+angularSpeed*dt,-.154,.154);
    pitchSpeed-=(motion.pitch*172+pitchSpeed*6.24)*dt;
    motion.pitch=clamp(motion.pitch+pitchSpeed*dt,-.039,.039);
  }
  const update=(state,t,dt)=>{
    if(state.shakes!==serial){serial=state.shakes;scatter(state);}
    if(!flakes.visible)return null;
    const n=Math.max(1,Math.ceil(dt*60));
    for(let j=0;j<n;j++)advance(dt/n);
    geo.attributes.position.needsUpdate=true;geo.attributes.fading.needsUpdate=true;
    uniforms.clock.value=t;
    // Keep an existing flurry visible throughout the next impulse.
    uniforms.fade.value=(visibleAtStart+(1-visibleAtStart)*smooth(0,.19,age))*(1-smooth(21,25,age));
    flakes.visible=age<25;
    materials.art.shared.looseDust.value=Math.max(dustAtStart*(1-smooth(0,.76,age)),
      .327*smooth(1.6,12,age)*(1-smooth(14.3,25,age)));
    if(reduced||age>1.83)return null;
    motion.roll=angle;
    const s=Math.hypot(Math.sin(angle),Math.cos(angle)*Math.sin(motion.pitch));
    const rise=miniScale*(166.2*s-(centerY-footY)*(1-Math.sqrt(1-s*s)));
    motion.shift.set(-.327*angle,rise,.17*motion.pitch);
    return motion;
  };
  update.prepare=function*(){land=yield* landingMap(world,materials);};
  return update;
}
