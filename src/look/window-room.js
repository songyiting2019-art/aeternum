import {viewVolume,publishInstances} from '../runtime/visibility.js';
import {detailLayer} from '../batch-areas.js';
import {T,Batch,mat,TAU} from '../atelier.js';

// A room is a real little stage behind the masonry. All the windows share
// two sets of curtains and furniture, with separate light levels per address.
// Local X and Y are in window widths and heights. Z is in metres.
const linen=0xffe4bf,lace=0xfff2db,oak=0x743a24,brass=0xcf9642;
const halo=new T.Color(2.6,1.34,.42);
function curtain(b,sign,side){
  const rows=[-.535,-.478,-.28,-.189,-.158,-.131,.17,.424,.549];
  const gather=[.202,.191,.125,.089,.089,.099,.198,.275,.29];
  const point=(i,k)=>{
    const across=k/16,angle=across*TAU*3;
    const x=sign*(.529-gather[i]*across);
    const hem=i?0:.033*Math.sin(angle+.2);
    const z=-.159-.043*Math.cos(angle)+.03*Math.cos((i-4)*1.32)+.023*across;
    return [x,rows[i]+hem,z];
  };
  const tint=side===1?linen:0xffdcc0;
  for(let i=0;i<rows.length-1;i++)for(let k=0;k<16;k++){
    const f=[point(i,k),point(i+1,k),point(i+1,k+1),point(i,k+1)];
    if(sign<0)f.reverse();
    b.face(f,i===3||i===4?brass:k>14||i===0?lace:tint,mat.room);
  }
  b.cyl(sign*.452,-.18,-.117,.006,.004,.11,brass,mat.room,6);
  b.cyl(sign*.452,-.255,-.117,.01,.022,.057,brass,mat.room,8);
}
function furniture(style){
  const side=1;
  const b=new Batch(),m=mat.room;
  for(const s of [-1,1])curtain(b,s,side);
  const x=side*.177,z=-.689;
  b.box(0,-.424,z,.97,.053,.47,oak,m);
  if(style!==2){
  b.cyl(x,-.376,z,.087,.095,.034,brass,m,16);
  b.cyl(x,-.276,z,.012,.026,.224,brass,m,12);
  b.oval(x,-.322,z,.056,.068,.056,0x895031,m);
  b.cyl(x,-.156,z,.086,.151,.153,halo,m,22);
  for(const [r,y] of [[.154,-.233],[.088,-.078]])b.cyl(x,y,z,r,r,.009,brass,m,22);
  b.oval(x,-.073,z,.012,.018,.012,brass,m);
  }else{
    b.oval(x,-.315,z,.121,.091,.111,0x276d65,m,null,12);
    b.cyl(x,-.231,z,.073,.044,.111,0x226453,m,14);
    b.cyl(x,-.181,z,.073,.073,.017,brass,m,14);
    for(let j=0;j<9;j++){
      const a=j*2.4,dx=Math.cos(a),dz=Math.sin(a);
      const tip=new T.Vector3(x+.143*dx,-.048+(j%4)*.041,z+.103*dz);
      b.beam(new T.Vector3(x,-.218,z),tip,.005,0x396833,m,5);
      b.oval(x+.099*dx,-.115+j*.007,z+.084*dz,.014,.093,.032,
        j%2?0x7c9451:0x365b36,m,[0,-a,-.886],7);
      b.oval(...tip.toArray(),.043,.04,.041,j%3?0xff8c64:0xfcd582,m,null,9);
    }
  }
  // A stack of books on the table, with different bindings.
  for(let i=0;i<3;i++){
    const xx=-side*(.211+.012*i),y=-.383+i*.042;
    const a=[0,.097*i,0];
    b.box(xx,y,z,.247-i*.029,.041,.217,[0x326152,0x93312d,0xc68535][i],m,a);
    b.box(xx,y,z+.004,.229-i*.029,.029,.221,0xd1b478,m,a);
  }
  if(style===0){
  // Slightly offset frame and a narrow shelf on the back wall.
  for(const [depth,w,h,c] of [[0,.478,.397,oak],[.02,.416,.342,brass],[.034,.365,.294,0x405758]]){
    b.box(-side*.17,.151,-1.401+depth,w,h,.033,c,m);
  }
  }else if(style===1){
    for(let k=0;k<2;k++){
      const y=.023+k*.37;
      b.box(.109,y,-1.235,.94,.033,.287,oak,m);
      for(let i=0;i<9;i++){
        const h=.146+.036*((i*7+k)%5);
        b.box(.499-i*.069,y+.014+h*.5,-1.247,.064,h,.203,
          [0xa25b39,0x234849,0x674023,0xc39a63,0x69343c][(i+2*k)%5],m);
      }
    }
  }else{
    b.box(-.19,.227,-1.368,.496,.046,.161,oak,m);
    for(const i of [-1,0,1])b.cyl(-.19+.124*i,.343,-1.349,.018,.047,.181,i===0?0x517c95:0xc98c3e,m,8);
  }
  b.box(0,-.157,-1.376,1.26,.029,.079,oak,m);
  return b.build(new T.Group(),false).children[0].geometry;
}
const vertex=`
varying vec3 p,albedo,N;
varying vec2 place;
#include <clipping_planes_pars_vertex>
void main(){
  p=position;
  #ifdef DRESS
    p.y+=smoothstep(-.425,-.275,position.y)*(1.-smoothstep(.0,.55,position.y))*.109;
  #endif
  N=normal;
  albedo=color;
  place=instanceColor.rg;
  vec3 local=vec3(p.x*place.y,p.y,p.z);
  vec4 mvPosition=modelViewMatrix*instanceMatrix*vec4(local,1.);
  gl_Position=projectionMatrix*mvPosition;
  // The real, walkable rooms take over before their window recesses can
  // touch the eye. Keep the warm proxy at the distance of the outer ball.
  if(distance(cameraPosition.xz,(modelMatrix*instanceMatrix[3]).xz)<16.0)gl_Position=vec4(2.,2.,2.,1.);
  #include <clipping_planes_vertex>
}`;
const interior=`
varying vec3 p,albedo,N;
varying vec2 place;
uniform float day;
void main(){
  #include <clipping_planes_fragment>
  vec3 lamp=vec3(.177,-.046,-.689);
  vec3 L=lamp-p;
  float f=(1.-smoothstep(.49,.96,day))*.928+.072;
  float on=place.x*f;
  float lambert=.56+.44*dot(normalize(L),normalize(N));
  vec3 ambiance=vec3(.54,.64,.85)*(.031+.469*day*day)*(.47+.53*max(.0,N.z));
  float folds=.58+.42*max(0.,dot(N,vec3(.57,.03,.82)));
  float contact=smoothstep(-.63,-.31,p.y)*(.43+.57*smoothstep(0.,.16,.57-abs(p.x)));
  float sun=day*smoothstep(-.76,-.23,p.z)*.125;
  float pool=.094/(.024+dot(L,L));
  vec3 c=albedo*(ambiance+vec3(1.,.46,.128)*((.23+.87*lambert+pool*1.88)*on+sun));
  c*=folds*mix(.21,1.,contact);
  #ifndef DRESS
    float vignette=max(.0,1.-1.71*length(p.xy));
    float pattern=pow(abs(cos(p.x*61.+p.z*51.)),6.);
    vec3 roomTone=vec3(.873,.537,.29)*(.774+.118*pattern);
    c=roomTone*(vec3(.06,.101,.158)*(.22+day)+vec3(1.,.425,.119)*on*(.277+3.47*pool));
    c*=.49+.51*smoothstep(-.64,-.36,p.y);
    c+=vec3(1.,.51,.157)*vignette*on*.283;
  #endif
  if(albedo.r>1.25){
    float ribs=.91+.09*cos(atan(L.x,L.z)*22.);
    c=vec3(1.,.675,.378)*(.097*day+ribs*on*(2.5+3.73*smoothstep(-.016,.055,L.y)));
  }
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`;

// Glass has its own specular layer. As the viewer turns, reflections travel
// across the mullions independently of the linen, lamps and shelves.
const glazingVertex=`
  varying vec3 vNormalW,world;
  #include <clipping_planes_pars_vertex>
  void main(){
    world=(modelMatrix*vec4(position,1.)).xyz;
    vNormalW=normalize(mat3(modelMatrix)*normal);
    vec4 mvPosition=viewMatrix*vec4(world,1.);
    gl_Position=projectionMatrix*mvPosition;
    #include <clipping_planes_vertex>
  }`;
const glazingFragment=`
varying vec3 vNormalW,world;
uniform float day;
uniform samplerCube townProbe;
#include <clipping_planes_pars_fragment>
void main(){
  #include <clipping_planes_fragment>
  vec3 V=normalize(cameraPosition-world),N=normalize(vNormalW)*(gl_FrontFacing?1.:-1.);
  vec3 R=reflect(-V,N);
  float f=clamp(dot(N,V),0.,1.);
  // Slight waviness in the hand-blown panes displaces the actual roofs
  // and clouds sampled from the street. The linen remains behind the glass.
  R.y+=.013*sin(world.x*4.+world.y*7.1)+.008*cos(world.z*17.);
  vec3 refl=textureLod(townProbe,R,1.037).rgb;
  float fresnel=.082+.64*pow(1.-f,4.);
  gl_FragColor=vec4(refl*vec3(.84,.949,1.),min(.8,fresnel+.092*day));
  #include <colorspace_fragment>
}`;

// At the scale of the desk a mullion can cover a lamp completely.
// Integrate the brightest part of each lit window over its pixel, with
// the same orientation and address-specific brightness as the room.
function distantWindows(parent,rooms,shared){
  const pos=[],axis=[],glow=[];
  rooms.forEach(({m,level,side},i)=>{
    const e=m.elements;
    const shade=.3+.7*(.5+.5*Math.sin(e[12]*3.51+e[13]*1.21+e[14]*31.77));
    pos.push(e[12]+side*.169*e[0]+.276*e[8],e[13]-.114,e[14]+side*.169*e[2]+.276*e[10]);
    axis.push(e[8],e[10]);glow.push(shade*level);
  });
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('axis',new T.Float32BufferAttribute(axis,2));
  geo.setAttribute('glow',new T.Float32BufferAttribute(glow,1));
  const uniforms={day:shared.day,height:{value:1}};
  const m=new T.ShaderMaterial({uniforms,depthWrite:false,transparent:true,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,
    blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
    vertexShader:`attribute vec2 axis;
    attribute float glow;
    uniform float day,height;
    varying float flux;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*p;
      float px=.5*height*projectionMatrix[1][1]/max(.02,-p.z);
      float facing=dot(normalize(cameraPosition-position).xz,axis);
      flux=glow*glow*smoothstep(.086,.639,facing)*(1.-smoothstep(.46,.884,day));
      flux*=1.-smoothstep(3.63,8.17,px);
      gl_PointSize=clamp(height*.0146,6.,26.);
      if(flux<.039)gl_Position.w=-1.;
    }`,
    fragmentShader:`varying float flux;
    void main(){
      vec2 q=gl_PointCoord*2.-1.;
      float rr=dot(q,q);
      vec3 c=vec3(1.,.351,.047)*(.169*exp(-rr*5.2)+1.89*exp(-rr*34.));
      gl_FragColor=vec4(c*flux,1.);
    }`});
  const lights=new T.Points(geo,m),vp=new T.Vector4();
  lights.renderOrder=5;
  lights.onBeforeRender=renderer=>{uniforms.height.value=renderer.getCurrentViewport(vp).w;};
  parent.add(lights);
}

export function createWindows(shared){
  const rooms=[[],[],[]],eye=new T.Vector3();
  const room=new T.ShaderMaterial({
    vertexColors:true,side:T.DoubleSide,clipping:true,defines:{DRESS:1},
    vertexShader:vertex,fragmentShader:'#include <clipping_planes_pars_fragment>\n'+interior,
    uniforms:{day:shared.day}
  });
  const backing=room.clone();
  backing.uniforms=room.uniforms;
  backing.defines={};
  const glaze=new T.ShaderMaterial({
    vertexShader:glazingVertex,fragmentShader:glazingFragment,
    uniforms:{day:shared.day,townProbe:shared.townProbe},clipping:true,side:T.DoubleSide,transparent:true,depthWrite:false
  });
  glaze.forceSinglePass=true;
  function register(b,x,y,z,w,h,style){
    const m=new T.Matrix4().makeScale(w,h,1).setPosition(x,y,z);
    m.premultiply(b.basis);
    const level=[1.18,1.036,1.14,1.31,1.,.227,1.33,.87,.321,1.28,1.14][style%11];
    rooms[style%3].push({m,level,side:style%2?1:-1});
    const l=x-w*.5,r=x+w*.5,t=y+h*.5,d=y-h*.5;
    b.face([[l,d,z],[r,d,z],[r,t,z],[l,t,z]],0xffffff,glaze);
  }
  function install(parent){
    const wall=new Batch(),all=rooms.flat(),light=new T.Color();
    const panel=(x,z)=>[x*.622,-.609,z];
    const ceiling=(x,z)=>[x*.622,.619,z];
    for(const s of [-1,1]){
      wall.face([panel(s,.0),panel(s,-1.453),ceiling(s,-1.453),ceiling(s,.0)],0xffffff,backing);
      const plane=s>0?ceiling:panel;
      wall.face([plane(-1,0),plane(-1,-1.453),plane(1,-1.453),plane(1,0)],0xffffff,backing);
    }
    wall.face([panel(-1,-1.453),panel(1,-1.453),ceiling(1,-1.453),ceiling(-1,-1.453)],0xffffff,backing);
    const shell=new T.InstancedMesh(wall.build(new T.Group(),false).children[0].geometry,backing,all.length);
    all.forEach(({m,level,side},i)=>{
      shell.setMatrixAt(i,m);shell.setColorAt(i,light.setRGB(level,side,0));
    });
    parent.add(shell);
    distantWindows(parent,all,shared);
    const groups=rooms.map((list,i)=>{
      const mesh=new T.InstancedMesh(furniture(i),room,list.length);
      mesh.layers.set(detailLayer);
      mesh.frustumCulled=false;
      mesh.setColorAt(0,new T.Color());
      parent.add(mesh);
      mesh.geometry.computeBoundingSphere();
      for(const item of list){
        item.bounds=mesh.geometry.boundingSphere.clone().applyMatrix4(item.m);
        item.bounds.radius+=.35;
      }
      return {list,mesh};
    });
    const volume=viewVolume(),previous=new T.Matrix4(),projection=new T.Matrix4();
    return camera=>{
      eye.copy(camera.position);
      const zoom=camera.projectionMatrix.elements[5];
      camera.updateMatrixWorld();
      if(previous.equals(camera.matrixWorld)&&projection.equals(camera.projectionMatrix))return;
      previous.copy(camera.matrixWorld);projection.copy(camera.projectionMatrix);
      const frustum=volume(camera);
      const radius=Math.min(78,21*zoom);
      for(const {list,mesh} of groups){
        let n=0;
        for(const {m,level,side,bounds} of list){
          if(!frustum.intersectsSphere(bounds))continue;
          const e=m.elements,x=eye.x-e[12],z=eye.z-e[14];
          if(x*x+z*z>radius*radius||x*e[8]+z*e[10]<-.38)continue;
          mesh.setMatrixAt(n,m);mesh.setColorAt(n++,light.setRGB(level,side,0));
        }
        mesh.visible=n>0;
        publishInstances(mesh,n);
      }
    };
  }
  return {room,glaze,register,install};
}
