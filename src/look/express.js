// Close-up fittings for the bridge. Dimensions are in railway.js coordinates.
// Passenger wheels and drivers use the original four axle centres and gauge.
import {T,PI,TAU,mat,Batch} from '../atelier.js';
import {carriageLength} from '../rail-line.js';

const xs=[-2.26,-.76,.76,2.26],sides=[-1,1];
const ink=0x222836,slate=0x465569,wine=0x8b2026,red=0xb33324,copper=0xb97740;
const gold=0xe9aa53,cream=0xffda92,bright=0xcbd2cc,patina=0x1b4648;
const turn=[0,0,PI/2],face=[PI/2,0,0];
const radius=.72,throwR=.275;
function finish(metalness,roughness){
  const m=new T.MeshStandardMaterial({vertexColors:true,metalness,roughness});
  // Two broad, coloured highlights from the sky above the cutting and the
  // warm sandstone parapet. Their positions follow the actual surface normals.
  m.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 eyeDir=normalize(vViewPosition);
      vec3 rayDir=inverseTransformDirection(reflect(-eyeDir,normal),viewMatrix);
      vec3 skyColor=vec3(.54,.745,1.)*smoothstep(.025,.67,rayDir.y);
      float rim=pow(1.-clamp(dot(eyeDir,normal),0.,1.),4.);
      float strip=exp(-pow(abs(rayDir.y-.37)*9.,2.));
      float soft=exp(-pow(abs(rayDir.y+.43)*5.3,2.));
      vec3 base=mix(vec3(.042),diffuseColor.rgb,metalnessFactor);
      vec3 sheen=mix(base,vec3(.88),.48*rim);
      outgoingLight+=sheen*(skyColor*.68+vec3(.259,.216,.196)+
        vec3(1.,.772,.532)*(strip*.94+soft*.39));
      #include <opaque_fragment>
    `);
  };
  return m;
}
const metal=finish(.765,.288);
export const enamel=finish(.179,.275);
const ring=(b,color,x,y,z,points,rotation=face,n=64)=>{
  const surface=new T.LatheGeometry(points.map(([h,r])=>new T.Vector2(r,h)),n);
  b.part(surface,metal,color,x,y,z,1,1,1,rotation);
};
function head(b,x,y,z,r,a,colour=cream){
  b.cyl(x,y,z,r*.91,r,.52*r,colour,metal,16,face);
  b.box(x,y,z+r*.26,1.57*r,.19*r,.053*r,ink,metal,[0,0,a],0);
}
function valance(b,engine){
  b.box(0,.975,0,6.45,.85,1.443,ink,metal,null,.036);
  for(const x of xs)b.cyl(x,engine?radius:.52,0,.106,.106,1.936,slate,metal,24,face);
  if(!engine)b.box(0,1.25,0,6.52,.412,2.76,wine,enamel,null,.031);
  for(const s of sides){
    b.at(0,0,0,s<0?PI:0);
    b.box(0,1.387,1.355,6.52,.177,.153,wine,enamel,null,.018);
    b.box(0,1.318,1.418,6.53,.032,.077,copper,metal,null,.008);
    b.box(0,1.468,1.446,6.612,.029,.049,gold,metal,null,.006);
    for(let i=-9;i<=9;i++)head(b,i*.347,1.391,1.437,.024,i*.75);
    b.at();
    for(const d of sides){
      b.cyl(3.446*s,.885,d*.964,.115,.138,.233,copper,metal,24,turn);
      b.cyl(3.566*s,.885,d*.964,.185,.185,.085,slate,metal,24,turn);
    }
  }
}
// Keep the bright central pane untouched. Each fold narrows at the tie.
function curtains(b,x){
  for(const s of sides){
    const point=(y,w,u)=>[x+s*(.548-w*u),y,1.549+.015*(.5+.5*Math.cos(5*PI*u))];
    for(let i=0;i<16;i++){
      const u=i/16,v=(i+1)/16;
      for(const [y,w,h,t] of [[2.256,.107,2.659,.047],[2.659,.047,3.241,.168]]){
        const p=[point(y,w,u),point(y,w,v),point(h,t,v),point(h,t,u)];
        const tint=new T.Color(1.015,.337,.116).multiplyScalar(.63+.26*Math.cos(5*PI*(u+v)/2)+.13*u);
        b.face(s>0?p.reverse():p,tint,mat.lit);
      }
    }
    b.box(x+.523*s,2.659,1.568,.085,.026,.015,gold,metal,null,.005);
    b.box(x+.562*s,2.926,1.559,.015,1.338,.018,copper,metal);
    head(b,x+.591*s,3.58,1.557,.023,.63*s);
    b.box(x,1.827+.126*s,1.529,1.096,.014,.014,gold,metal);
    b.box(x+.541*s,1.827,1.529,.014,.249,.014,gold,metal);
  }
  b.box(x,3.309,1.559,1.108,.016,.014,copper,metal);
  b.box(x,2.23,1.604,1.35,.023,.031,cream,metal,null,.006);
}
export function chassis(b,engine){
  valance(b,engine);
  if(!engine)return;
  // Piping and fasteners on the jacket, around the lamp and on the dome.
  for(const s of sides){
    b.at(0,0,0,s<0?PI:0);
    curtains(b,-2.12*s);
    for(const y of [1.692,1.829]){
      b.cyl(1.043*s,y,1.059,.043,.043,4.212,y<1.8?gold:copper,metal,18,turn);
      for(const u of [-.79,.66,2.644]){
        b.cyl(u*s,y,1.059,.062,.062,.073,slate,metal,18,turn);
        b.cyl(u*s,y,.914,.039,.054,.295,copper,metal,14,face);
      }
    }
    for(const u of [-.74,.927,2.681])head(b,u*s,2.627,1.275,.042,3*u);
    b.at();
  }
  for(const x of [.82,3.17]){
    for(const s of sides)b.cyl(x+s*.065,2.46,0,1.171,1.171,.018,gold,metal,64,turn,true);
    for(let i=0;i<24;i++){
      const a=i*TAU/24;
      b.oval(x,2.46+1.163*Math.sin(a),1.163*Math.cos(a),.025,.025,.025,cream,metal,null,12);
    }
  }
  for(let k=0;k<16;k++){
    const a=k*TAU/16;
    b.cyl(3.336,2.46+.796*Math.sin(a),.796*Math.cos(a),.044,.044,.032,gold,metal,8,turn);
  }
  ring(b,gold,3.338,2.46,0,[[-.02,.937],[.015,.933],[.028,.891],[.006,.875]],turn);
  b.cyl(.357,3.697,0,.395,.41,.039,cream,metal,40);
  b.cyl(-.528,3.687,0,.075,.104,.338,gold,metal,24);
  b.cyl(-.528,3.867,0,.113,.082,.081,copper,metal,24);
}

// The driving wheel is assembled in a local plane. The inside flange
// runs below the rail head, while the tread alone carries the car.
function wheel(b,s,engine){
  const r=engine?radius:.52;
  const turnOut=[s*PI/2,0,0];
  const disc=(x,y,z,d,w,c,n=32)=>b.cyl(x,y,s*z,d,d,w,c,metal,n,turnOut);
  const rim=(c,points)=>ring(b,c,0,0,0,points,turnOut,engine?72:36);
  rim(slate,[[.779,r-.11],[.779,r+.018],[.792,r+.032],[.817,r+.032],
    [.838,r],[1.073,r],[1.108,r-.031],[1.108,r-.108],[.779,r-.11]]);
  rim(gold,[[1.084,r-.016],[1.105,r-.027],[1.114,r-.036],[1.114,r-.062],
    [1.108,r-.07]]);
  rim(copper,[[1.107,r-.087],[1.115,r-.096],[1.104,r-.123],[.986,r-.13]]);
  const n=engine?12:10;
  for(let k=0;k<n;k++){
    const a=k*TAU/n,h=(r-.134)*.5+.105;
    const stick=(h,w,t,z,d,c,m)=>b.box(h*Math.sin(a),h*Math.cos(a),s*z,w,t,d,c,m,[0,0,-a],.014);
    stick(h,.075,r-.291,1.042,.128,engine?red:slate,enamel);
    if(engine){
      stick(h,.025,r-.333,1.109,.021,gold,metal);
      stick(r-.144,.115,.068,1.044,.132,wine,enamel);
      disc(Math.sin(a)*(r-.104),Math.cos(a)*(r-.104),1.119,.016,.018,cream,12);
    }
  }
  if(engine){
    // Cast counterbalance opposite the crank pin.
    const profile=[[1.087,.501],[1.101,.596],[1.144,.596],[1.146,.439],[1.092,.422]];
    const weight=new T.LatheGeometry(profile.map(([h,d])=>new T.Vector2(d,h)),24,
      (s>0?0:PI)-.935,1.87);
    b.part(weight,metal,patina,0,0,0,1,1,1,turnOut);
    for(const k of [-1,0,1])disc(Math.sin(k*.76)*.524,-Math.cos(k*.76)*.524,1.146,.023,.022,gold,14);
    b.box(0,.172,s*1.171,.172,.275,.143,wine,enamel,null,.031);
    disc(0,throwR,1.199,.136,.156,copper);
    disc(0,throwR,1.268,.085,.14,slate);
  }
  disc(0,0,1.044,.209,.202,wine);
  disc(0,0,1.132,.168,.094,gold);
  disc(0,0,1.19,.12,.052,ink);
  disc(0,0,1.223,.081,.061,cream,8);
  disc(0,0,1.256,.046,.015,copper,12);
}
function coupling(b,s){
  const z=1.353*s;
  for(let j=0;j<xs.length-1;j++){
    const x=(xs[j]+xs[j+1])/2,w=xs[j+1]-xs[j];
    b.box(x,0,z,w,.129,.094,copper,metal,null,.02);
    b.box(x,0,z+s*.044,w-.233,.082,.023,bright,metal,null,.009);
    b.box(x,0,z+s*.057,w-.363,.036,.012,patina,metal,null,.006);
  }
  for(const x of xs){
    for(const [r,h,d,c,n] of [[.163,0,.136,ink,36],[.145,.061,.047,gold,36],
        [.109,.088,.057,slate,36],[.078,.121,.041,cream,8],[.043,.14,.019,copper,24]])
      b.cyl(x,0,z+s*h,r,r,d,c,metal,n,face);
  }
}
// Bake the quarter turn into the right wheel. All four axles in a car
// share the same two meshes and the connecting rod follows the crank pins.
function axle(engine,make=wheel){
  const b=new Batch();
  make(b,-1,engine);
  b.basis.makeRotationZ(-PI/2);
  make(b,1,engine);
  return b.build(new T.Group(),false).children;
}
// A zoomed globe still resolves the motion of the spokes and side rods.
// Stamp their faces into one shared axle instead of drawing the cabin rig.
function roundel(b,s,x,y,z,r,c,n=12){
  b.face(Array.from({length:n},(_,i)=>[x+r*Math.cos(TAU*i/n),y+s*r*Math.sin(TAU*i/n),s*z]),c,metal);
}
function silhouette(b,s,engine){
  const r=engine?radius:.52,n=engine?10:8;
  b.cyl(0,0,s*.967,r,r,.31,slate,metal,16,face);
  roundel(b,s,0,0,1.127,r-.027,engine?gold:copper,16);
  roundel(b,s,0,0,1.133,r-.093,ink,16);
  for(let i=0;i<n;i++){
    const a=i*TAU/n,u=Math.cos(a),v=Math.sin(a);
    const point=(d,w)=>[d*u-w*v,s*(d*v+w*u),s*1.145];
    b.face([point(.12,-.055),point(r-.083,-.036),point(r-.083,.036),point(.12,.055)],engine?red:slate,metal);
  }
  roundel(b,s,0,0,1.16,.173,gold);
  roundel(b,s,0,0,1.17,.088,wine,8);
}
function runningGear(car,axles,engine,detail){
  const group=new T.Group();
  car.add(group);
  const wheels=axles.map(({geometry,material})=>{
    const m=new T.InstancedMesh(geometry,material,xs.length);
    m.receiveShadow=true;
    group.add(m);
    return m;
  });
  const rods=engine?sides.map(s=>{
    const b=new Batch();
    if(detail)coupling(b,s);
    else{
      b.box(0,0,s*1.279,2*xs.at(-1),.131,.083,bright,metal);
      for(const x of xs){
        roundel(b,s,x,0,1.33,.157,copper);
        roundel(b,s,x,0,1.34,.084,cream,8);
      }
    }
    return b.build(group,false);
  }):[];
  return {group,wheels,rods};
}
export function drive(train){
  const drivers=axle(true),coaches=axle(false);
  const engineFar=axle(true,silhouette),coachFar=axle(false,silhouette);
  const pose=new T.Matrix4();
  const rigs=train.map((car,i)=>{
    const near=runningGear(car,i?coaches:drivers,!i,true);
    const far=runningGear(car,i?coachFar:engineFar,!i,false);
    return {near,far,car,offset:i*carriageLength,r:i ? .52 : radius};
  });
  // A film exposure without a walking position always uses the full rig.
  return (distance,px,pz,inside)=>{
    for(const rig of rigs){
      const {near,far,car,offset,r}=rig;
      const p=car.position;
      near.group.visible=px===undefined||inside&&Math.hypot(px-p.x,pz-p.z)<(near.group.visible?43:39);
      far.group.visible=!near.group.visible;
      const active=near.group.visible?near:far;
      if(active.last===distance)continue;
      active.last=distance;
      const {wheels,rods}=active;
      const a=(distance-offset)/r;
      for(let i=0;i<xs.length;i++){
        pose.makeRotationZ(-a).setPosition(xs[i],r,0);
        for(const mesh of wheels)mesh.setMatrixAt(i,pose);
      }
      for(const mesh of wheels)mesh.instanceMatrix.needsUpdate=true;
      for(let i=0;i<rods.length;i++){
        const phase=a+i*PI/2;
        rods[i].position.set(throwR*Math.sin(phase),radius+throwR*Math.cos(phase),0);
      }
    }
  };
}
