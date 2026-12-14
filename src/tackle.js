import {V,T,Batch,PI,TAU,mat} from './atelier.js';
import {waterLevel} from './ripples.js';
import {trout,swim} from './look/trout.js';
import {tacklePose} from './fishing.js';

// Hinge the whole rod at its rest. There is only one set of lines on
// the deck, whether observed from the path or playing at the water.
function rod(parent,base,s){
  const foot=new V(3.698*s,.419,7.222).applyMatrix4(base);
  const end=new V(2.41*s,1.041,10.75).applyMatrix4(base);
  const delta=end.clone().sub(foot),length=delta.length();
  const yaw=Math.atan2(delta.x,delta.z),pitch=Math.asin(delta.y/length);
  const b=new Batch();
  const root=new V(),tip=new V(0,0,length);
  b.beam(root,tip,.023,0xb66b35,mat.wood,9);
  b.beam(root,new V(0,0,.851),.052,0x784027,mat.wood,10);
  b.cyl(0,.043,.424,.104,.104,.127,0xbc853b,mat.brass,16,[0,0,PI/2]);
  for(const off of [.013,.794,1.264,2.051,2.82,length-.047]){
    b.cyl(0,0,off,off<.85?.055:.028,off<.85?.055:.028,.039,0xd09c58,mat.brass,10,[PI/2,0,0]);
  }
  const pole=b.build(parent,false);
  pole.position.copy(foot);
  pole.rotation.order='YXZ';
  const start=new V(),float=new V(),dir=new V(),up=new V(0,1,0);
  const cork=new Batch();
  // A pale tip and dark waterline keep the dip legible at dusk.
  const enamel=new T.MeshStandardMaterial({vertexColors:true,roughness:.34,emissive:0x35120b});
  cork.oval(0,.003,0,.068,.175,.068,0xe9361c,enamel,null,16);
  cork.cyl(0,.067,0,.07,.071,.059,0xffedbd,enamel);
  cork.cyl(0,-.034,0,.071,.069,.024,0x28232b,mat.plain);
  cork.cyl(0,.18,0,.014,.014,.09,0xfee9ad,mat.lit,10);
  cork.oval(0,.23,0,.023,.023,.023,0xffbf4d,mat.lit);
  const bob=cork.build(parent,false);
  const thread=new T.Mesh(new T.CylinderGeometry(.0055,.0055,1,6),
    new T.MeshBasicMaterial({color:0xf1dec2,transparent:true,opacity:.76}));
  parent.add(thread);
  return (t,rain,pose)=>{
    const {x,z,lift,depth}=pose;
    pole.rotation.set(-pitch-.49*lift,yaw,0,'YXZ');
    start.copy(tip).applyQuaternion(pole.quaternion).add(foot);
    const h=waterLevel(x,z,t,rain);
    float.set(x,.071+(1-lift)*h+lift*1.63-depth,z);
    bob.position.copy(float);
    bob.rotation.z=.046*Math.sin(t*2.76)*(1-lift)+.274*depth*s;
    dir.subVectors(start,float);
    thread.position.lerpVectors(float,start,.5);
    thread.scale.y=dir.length();thread.quaternion.setFromUnitVectors(up,dir.normalize());
    return float;
  };
}

function catchFish(parent){
  const uniforms={beat:{value:0},species:{value:0},light:{value:1}};
  const shader=new T.ShaderMaterial({
    side:T.DoubleSide,vertexColors:true,uniforms,
    vertexShader:`
      uniform float beat;
      varying vec3 point,tint,skinNormal,upward;
      ${swim}
      void main(){
        vec3 p=spine(position,beat);
        p.x-=.944;
        p.y+=.095*sin(beat)*p.x*p.x;
        point=position;tint=color;skinNormal=normal;
        upward=normalize(mat3(modelMatrix)*normal);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 point,tint,skinNormal,upward;
      uniform float light,species;
      ${swim}
      void main(){
        vec3 n=normalize(upward);
        vec3 local=normalize(skinNormal);
        vec3 tone=scales(point,local,tint,species);
        float key=max(.0,dot(n,normalize(vec3(-.57,.69,-.48))));
        float rim=pow(max(0.,1.-abs(n.z)),3.);
        float flash=pow(max(0.,dot(n,normalize(vec3(-.34,.26,-.92)))),32.);
        if(tint.b>.928){
          // A staggered scale pattern follows the flexing body. A darker
          // back, little bronze spots and a curved gill cover near the eye.
          vec2 uv=point.xy*vec2(19.,25.);
          uv.x+=.5*mod(floor(uv.y),2.);
          vec2 cell=fract(uv)-.5;
          float arc=1.-smoothstep(.034,.147,abs(cell.x+.22-1.12*cell.y*cell.y));
          float body=1.-smoothstep(.39,.546,point.x);
          float mark=fract(sin(dot(floor(uv),vec2(15.3,43.7)))*183.93);
          float dotMask=step(.876,mark)*(1.-smoothstep(.18,.43,length(cell)));
          float gill=point.x-.455-1.87*point.y*point.y;
          float lid=(1.-smoothstep(.003,.019,abs(gill)))*(1.-smoothstep(.12,.22,abs(point.y)));
          float side=smoothstep(-.17,.53,local.y);
          tone*=1.-.49*body*side*dotMask-.44*lid-.13*body*arc;
          tone+=vec3(.38,.56,.67)*arc*body*(.18+flash);
          tone+=vec3(.59,.21,.05)*exp(-abs(gill-.026)*34.)*(1.-smoothstep(.06,.23,abs(point.y)));
        }
        vec3 c=tone*(.47+.87*key)+vec3(.52,.74,.95)*(.26*rim+.56*flash);
        gl_FragColor=vec4(c*light,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const shape=trout(shader);shape.instanceCount=1;
  const fish=new T.Mesh(shape,shader);
  fish.visible=false;fish.frustumCulled=false;
  const drop=new T.Mesh(new T.CylinderGeometry(.004,.004,.322,5),new T.MeshBasicMaterial({color:0xf1dbc2}));
  drop.visible=false;parent.add(fish,drop);
  return (cast,bob,phase)=>{
    fish.visible=drop.visible=!!bob;
    if(!bob)return;
    const u=cast.since,beat=u*10.52,twist=.32+.68*Math.exp(-u*.845);
    uniforms.beat.value=beat;
    uniforms.species.value=cast.colour;
    uniforms.light.value=[1.18,.95,.64][phase];
    drop.position.copy(bob);drop.position.y-=.246;
    fish.position.copy(bob);fish.position.y-=.407;
    fish.scale.setScalar(.439+.056*cast.colour);
    fish.rotation.set(.08*Math.sin(beat),.19+.29*Math.sin(beat*.47),
      PI/2-.32*cast.side-.417*twist*Math.sin(beat*.674),'YXZ');
  };
}

// A handful of ballistic droplets, launched at the spot where the line
// leaves the surface. Reuse their geometry on every cast.
function droplets(parent){
  const material=new T.MeshBasicMaterial({color:0xd6f6ff,transparent:true,opacity:.84,depthWrite:false});
  const drops=new T.InstancedMesh(new T.SphereGeometry(1,6,4),material,22);
  const p=new T.Object3D();
  drops.visible=false;drops.frustumCulled=false;parent.add(drops);
  return (t,rain,pose)=>{
    drops.visible=!!pose&&pose.ring>=0&&pose.ring<.75;
    if(!drops.visible)return;
    const {x,z,ring:u,splash}=pose,level=waterLevel(x,z,t-u,rain);
    for(let i=0;i<drops.count;i++){
      const a=TAU*.618*i,d=(.45+.23*(i%6))*u*splash;
      const v=splash*(1.55+.319*(i%7));
      const size=(.008+.004*(i%4))*(1-u/.75);
      p.position.set(x+d*Math.cos(a),level+.052+u*(v-4.91*u),z+d*Math.sin(a));
      p.scale.set(size,size*(1+Math.abs(v-u*9.82)*.56),size);
      p.updateMatrix();drops.setMatrixAt(i,p.matrix);
    }
    drops.instanceMatrix.needsUpdate=true;
  };
}

export function tackle(parent,base){
  const rods=[rod(parent,base,-1),rod(parent,base,1)];
  const catchAt=catchFish(parent),spray=droplets(parent);
  return (t,rain,cast,phase)=>{
    let line=null,impact=null;
    for(let i=0;i<2;i++){
      const side=i*2-1,pose=tacklePose(side,cast);
      const bob=rods[i](t,rain,pose);
      if(cast?.side===side){
        impact={...tacklePose(side),ring:pose.ring,splash:pose.splash};
        if(cast.phase==='caught'&&pose.lift>.19)line=bob;
      }
    }
    catchAt(cast,line,phase);spray(t,rain,impact);
  };
}
