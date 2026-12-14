import {T,TAU,PI,mat,Batch,snow,clamp,mix,smooth,random} from './atelier.js';

import {radius,centerY,mountDrop} from './globe-size.js';

// Without a cover from the world inside, rain and snow fall everywhere.
const open={glsl:'bool sheltered(vec3 p){return false;}',uniforms:{},update(){}};

function pedestal(parent){
  const base=new T.Group();
  base.scale.set(2.76,1.74,2.76);
  base.position.y=2.7-mountDrop;parent.add(base);
  const b=new Batch(), brass=0xb78041, walnut=0x703827, steel=0x162f38;
  const ring=(y,r,w,c=brass,m=mat.brass)=>b.part(new T.TorusGeometry(r,w,10,160),m,c,0,y,0,1,1,1,[PI/2,0,0]);
  for(const [y,t,d,h,c,m] of [
    [-9,55.4,55,10,walnut,mat.burl??mat.wood],[-14.5,56,57,1.9,brass,mat.brass],
    [-17,57,55,3,walnut,mat.burl??mat.wood],[-19,55,56,2,brass,mat.brass],[-23.8,56,56,8,steel,mat.plain],
    [-28.8,56,59,2.3,brass,mat.brass],[-31.6,59,61,4.1,walnut,mat.burl??mat.wood],
    [-34.2,61,60,1.5,0x392018,mat.wood],[-35.7,59,58,2,steel,mat.plain]
  ])b.cyl(0,y,0,t,d,h,c,m,160);
  for(const [y,r,w] of [[-4.45,55.41,.18],[-5.6,55.42,.079],[-11.95,55.17,.13],[-13,56,.55],[-15.7,57,.37],[-18.9,56,.68],[-20.8,56,.19],[-26.5,56,.17],
    [-28.2,57.6,.45],[-30.1,59.4,.45],[-33.6,61,.38],[-35.1,60,.38]])ring(y,r,w);
  // A rolled collar seats the extended glass wall against the walnut.
  ring(-4.13,55.61,.392);ring(-4.91,55.48,.112);
  for(let i=0;i<144;i++){
    const a=i*TAU/144, x=Math.sin(a),z=Math.cos(a);
    const box=(r,y,w,h,angle=0,c=brass)=>b.box(x*r,y,z*r,w,h,.32,c,mat.brass,[0,a,angle]);
    if(i%6===0){
      box(56,-23.7,2.52,2.52,PI/4);
      box(56.18,-23.7,1.59,1.59,PI/4,steel);
      box(56.4,-23.7,.67,.67,PI/4,0xffc576);
      box(56.25,-23.7,7,.14);
    }else{
      box(56,-21.86,.18,i%3?.88:1.66);box(56,-25.54,.18,i%3?.88:1.66);
    }
    b.oval(x*58,-30,z*58,.4,.4,.4,brass,mat.brass,null,6);
  }
  b.build(base,false);
}

const skyNoise=`
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float cloud(vec2 p){
  vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
  return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
}
`;
// The world inside may pass:
//   cover   {glsl, uniforms, update(state)}: GLSL defining
//           bool sheltered(vec3 p), so roofs keep rain and snow off.
//   evening (state)=>extra dimming while the evening lamps are lit.
export function globe(scene,world,{cover=open,evening}={}){
  const {art,lit}=mat;
  const enclosure=new T.Group();scene.add(enclosure);
  const mount=art?art.brassFoot(enclosure):pedestal(enclosure);
  const time={value:0}, daylight={value:1}, storm={value:0}, inside={value:0};
  const dome=art?null:new T.SphereGeometry(radius,128,72,0,TAU,0,Math.acos((-5-mountDrop-centerY)/radius));
  const sky=new T.Mesh(art?new T.SphereGeometry(200,40,24):dome,new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{time,daylight,storm,inside},
    vertexShader:`varying vec3 localPos;
    void main(){localPos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 localPos; uniform float time,daylight,storm,inside;
    ${skyNoise}
    void main(){
      vec3 n=normalize(localPos);
      vec3 dir=normalize(localPos+vec3(0.,26.,0.)-cameraPosition);
      vec3 p=mix(n,dir,inside);
      float h=smoothstep(-.04,.87,p.y);
      float sun=max(dot(p,normalize(vec3(-.72,.81,-.6))),0.);
      float dusk=1.-abs(2.*daylight-1.);
      vec3 top=mix(vec3(.016,.028,.107),vec3(.095,.40,.65),daylight);
      vec3 horizon=mix(vec3(.12,.22,.37),vec3(1.,.83,.6),daylight);
      horizon+=vec3(.28,-.095,-.19)*dusk; top+=vec3(.049,-.005,.095)*dusk;
      vec3 c=mix(horizon,top,h);
      c+=vec3(1.,.69,.4)*(pow(sun,8.)*.43+smoothstep(.997,.999,sun))*(.34+.66*daylight);
      vec2 uv=p.xz/(.31+max(p.y,0.))*3.2+vec2(time*.013,0.);
      float f=cloud(uv)*.48+cloud(uv*2.)*.31+cloud(uv*4.7)*.14+cloud(uv*11.)*.07;
      float mask=smoothstep(.56-storm*.14,.85,f)*smoothstep(.0,.3,p.y+.1);
      c=mix(c,mix(vec3(.15,.23,.37),vec3(1.,.973,.91),daylight),mask*.84);
      c=mix(c,vec3(.39,.47,.56)+.26*f,storm*(.43+.30*f));
      vec2 stars=vec2(atan(p.z,p.x),p.y)*185.;
      c+=smoothstep(.989,1.,hash(floor(stars)))*(1.-smoothstep(.0,.26,length(fract(stars)-.5)))*(1.-daylight);
      // Glancing light against the inside surface, visible only along a narrow arc.
      float facing=max(dot(dir,normalize(vec3(.65,.45,-.69))),0.);
      float edge=abs(dot(n,normalize(vec3(-.08,.87,.48)))-.237);
      float glint=(.25*exp(-edge*124.)+.49*exp(-edge*1450.))*pow(facing,7.);
      c+=inside*vec3(.72,.94,1.)*glint*(1.-storm*.8);
      gl_FragColor=sRGBTransferEOTF(vec4(c,1.));
      #include <colorspace_fragment>
    }`
  }));
  // With a far-plane sky, opaque roofs can reject the cloud shader first.
  sky.position.y=centerY;sky.renderOrder=art?9:-10;world.add(sky);
  if(!art){
    const glass=new T.Mesh(dome,new T.ShaderMaterial({
      uniforms:{inside},transparent:true,depthWrite:false,
      vertexShader:`varying vec3 n;varying vec3 eye;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        n=normalMatrix*normal;eye=-mv.xyz;
        gl_Position=projectionMatrix*mv;
      }`,
      fragmentShader:`varying vec3 n;varying vec3 eye;uniform float inside;
      void main(){
        vec3 v=normalize(eye), normal=normalize(n);
        float f=max(.0,dot(v,normal));
        vec3 r=reflect(-v,normal);
        float rim=pow(1.-f,3.);
        float a=pow(max(0.,dot(r,normalize(vec3(-.69,.77,.06)))),22.);
        float b=pow(max(0.,dot(r,normalize(vec3(.91,.55,-.64)))),11.);
        float gleam=smoothstep(.60,.84,a)*.24+.32*a+.21*b;
        gleam+=smoothstep(.785,.84,a)*.23+.16*exp(-abs(f-.43)*37.)*max(0.,normal.y);
        gleam+=.52*exp(-abs(f-.32)*80.)*smoothstep(.65,.94,normal.y);
        gleam+=.22*exp(-abs(f-.185)*99.)+.4*exp(-abs(f-.064)*144.);
        gleam+=.24*exp(-abs(r.x+.8)*38.)*smoothstep(.44,.72,r.y);
        vec3 c=mix(vec3(.44,.76,.9),vec3(1.,.99,.97),clamp(gleam*3.,0.,1.));
        gl_FragColor=sRGBTransferEOTF(vec4(c,(.013+rim*.71+gleam)*(1.-inside)));
        #include <colorspace_fragment>
      }`
    }));
    glass.position.y=centerY;glass.renderOrder=10;enclosure.add(glass);
  }
  const ambient=new T.HemisphereLight(0xfff5e9,0xa1adcb,1.44);
  const sun=new T.DirectionalLight(0xffe2ad,2.48);
  sun.position.set(-144,190,96);sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-150,right:150,bottom:-130,top:135,near:1,far:510});
  sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.125;sun.shadow.bias=-.00026;
  sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true;
  scene.add(ambient,sun);
  const rnd=random(375), particles=new T.BufferGeometry();
  const coords=[];
  for(let i=0;i<14500;i++){
    const r=Math.sqrt(rnd())*151, a=rnd()*TAU;
    coords.push(Math.cos(a)*r,rnd()*108,Math.sin(a)*r);
  }
  particles.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  const flurry={value:0};
  const weather=new T.Points(particles,new T.ShaderMaterial({
    uniforms:{time,flurry,storm,inside,...cover.uniforms},transparent:true,depthWrite:false,
    vertexShader:`uniform float time,flurry,inside;
    ${cover.glsl}
    void main(){
      vec3 p=position;
      p.y=mod(p.y-time*mix(43.,5.9,flurry),108.);
      p.x+=flurry*sin(1.6*time+p.z)*.72;
      vec4 mv=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*mv;
      if((inside<.5&&mod(float(gl_VertexID),6.)>.1)||p.y<0.1||sheltered(p)||length(p-vec3(0.,26.,0.))>155.)gl_Position.w=-1.;
      gl_PointSize=clamp(mix(614.,181.,flurry)/-mv.z,1.35,18.);
    }`,
    fragmentShader:`uniform float storm,flurry,inside;
    void main(){
      vec2 p=gl_PointCoord-.5;p.x*=mix(6.,1.,flurry);
      gl_FragColor=vec4(.86,.935,1.,(1.-smoothstep(.21,.5,length(p)))*storm*mix(.36,.72,flurry)*(.67+.33*inside));
    }`
  }));
  world.add(weather);
  const fog=new T.FogExp2(0xc1d7da,.00063);scene.fog=fog;
  const lighting=art?.illuminate({sky,sun,ambient,fog,scene,inside,time,daylight,storm,lit});
  const night=new T.Color(0x243756), clear=new T.Color(0xfff0d6), overcast=new T.Color(0xadbecd);
  let light=1,orbit=1;
  function view(travel){
    inside.value=travel;
    enclosure.visible=!art&&travel<.999;
    fog.density=art?mix(.00014,.00253+storm.value*.00285,travel):mix(.00032,.0052+storm.value*.002,travel);
  }
  return {enclosure,mount,view,sky,weather,invalidate(){sun.shadow.needsUpdate=true;},update(t,dt,travel,state,switched){
    const {phase,climate}=state;
    time.value=t;
    // Let the last warm light recede over the keeper's actual round.
    const fade=switched?1:1-Math.exp(-dt*2.65);
    const hour=[1,.46,.036][phase];
    const dimming=art&&phase===1&&evening ? evening(state) : 0;
    orbit=mix(orbit,hour,fade);
    light=mix(light,hour-dimming,fade);
    storm.value=mix(storm.value,climate?1:0,switched?1:1-Math.exp(-dt*2));
    daylight.value=light;
    if(climate)flurry.value=climate===2?1:0;
    snow.value=clamp(snow.value+dt*(climate===2?.097:-.046),0,1);
    weather.visible=storm.value>.01;
    if(weather.visible)cover.update(state);
    enclosure.visible=!art&&travel<.999;
    const dusk=1-Math.abs(2*light-1);
    ambient.intensity=(.79+light*.78)*(1-.25*storm.value);
    ambient.color.setRGB(.28+light*.66,.43+light*.51,.84+light*.16);
    sun.color.setRGB(1,.82-dusk*.42,.62-dusk*.405);
    sun.intensity=light*2.85*(1-storm.value*.82);
    lit.color.setScalar(1.0+.46*(1-light));
    fog.color.copy(night).lerp(clear,light).lerp(overcast,storm.value*.71);
    if(lighting)lighting(state,travel,dt,switched,orbit);
    view(travel);
    return light;
  }};
}
