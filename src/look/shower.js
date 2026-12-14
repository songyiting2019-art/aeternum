import {T,smooth} from '../atelier.js';
import {detailLayer} from '../batch-areas.js';

// Individual shutter streaks with the wind falling across the bridge.
// The two lattices of impact points and their phases are also sampled in
// bridge-glaze.js. Their rebound and circular waves start at the same instant.
const seed=`
  float rainSeed(vec2 x) {
    vec3 p=fract(x.xyx*.1031);
    p+=dot(p,p.yzx+33.33);
    return fract((p.x+p.y)*p.z);
  }
  float grade(float z){return 12.27+.12*clamp(-z,0.,24.);}
`;
const drops=seed+`
  uniform float tick,amount,pixels;
  varying vec2 st;
  varying float alpha;
  void main(){
    st=position.xy;
    vec2 m=vec2(float(gl_InstanceID),15.8);
    vec2 a=vec2(rainSeed(m+9.4),rainSeed(m-3.3));
    float r=rainSeed(m+2.),s=rainSeed(m+1.);
    float phase=fract(rainSeed(m)+tick*(.434+.237*s));
    vec3 p=vec3(-49.+a.x*16.+phase*2.,0.,-30.81+a.y*33.);
    p.y=grade(p.z)+(1.-phase)*16.;
    vec4 mv=viewMatrix*vec4(p,1.);
    float z=-mv.z;
    vec3 drip=vec3(-.125,1.,-.037)*(.024+.024*s);
    mv.xyz+=mat3(viewMatrix)*drip*st.y;
    float blur=.00152+.00092*s+max(.0,2.5-z)*.00263;
    float width=max(blur,1.2*z/pixels);
    mv.x+=width*st.x;
    float range=smoothstep(.61,2.46,z)*(1.-smoothstep(12.,32.,z));
    alpha=amount*(.151+.91*r*r)*range*min(1.,.0038/width);
    gl_Position=projectionMatrix*mv;
  }`;
const glimmer=seed+`
  uniform float tick,amount,pixels;
  varying float alpha;
  void main(){
    vec2 cell=position.xy;
    float scale=position.z<.5?1.8:2.8;
    float rate=position.z<.5?1.463:2.04;
    float translate=position.z<.5?1.47:-2.85;
    float a=rainSeed(cell);
    float life=fract(a+tick*rate);
    vec2 c=.23+.54*vec2(rainSeed(cell+17.9),rainSeed(cell+52.1));
    vec2 xz=(cell+c)/scale-translate;
    float grain=float(gl_VertexID%4);
    float t=life/rate;
    float energy=rainSeed(cell+grain*.1);
    float spin=rainSeed(cell+.318)*6.28+grain*1.57;
    float y=t*(.33+.56*energy-4.905*t);
    xz+=vec2(cos(spin),sin(spin))*t*(.11+.29*energy);
    vec3 p=vec3(xz.x,grade(xz.y)+y,xz.y);
    vec4 mv=viewMatrix*vec4(p,1.);
    float z=-mv.z;
    gl_Position=projectionMatrix*mv;
    if(y<.0||xz.y>0.||xz.y< -23.8||abs(xz.x+40.)>1.97)gl_Position.w=-1.;
    float width=(.0011+.0032*energy)*pixels/max(.38,z);
    gl_PointSize=clamp(width,1.32,7.);
    alpha=amount*smoothstep(0.,.01,y)*(.14+.38*energy)*min(1.,width/1.32)*(1.-smoothstep(3.,8.,z));
  }`;

export function bridgeRain(scene,height){
  const live=height===undefined;
  const group=new T.Group();
  const uniforms={tick:{value:0},amount:{value:0},pixels:{value:height??1}};
  const options={transparent:true,blending:T.AdditiveBlending,uniforms,depthWrite:false};
  const quad=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2));
  quad.instanceCount=live?(matchMedia('(pointer:fine)').matches?8200:4600):23000;
  const tails=new T.Mesh(quad,new T.ShaderMaterial({
    ...options,vertexShader:drops,fragmentShader:`
      varying vec2 st;
      varying float alpha;
      void main(){
        float a=exp(-6.*st.x*st.x)*(1.-st.y*st.y)*alpha;
        gl_FragColor=vec4(.71,.83,1.,a);
      }`}));
  const cells=[];
  for(let k=0;k<2;k++){
    const scale=k===0?1.8:2.8,offset=k===0?1.47:-2.85;
    for(let x=Math.floor((-42+offset)*scale);x<=(-38+offset)*scale;x++)
      for(let z=Math.floor((-24+offset)*scale);z<=offset*scale;z++)
        for(let i=0;i<4;i++)cells.push(x,z,k);
  }
  const points=new T.BufferGeometry();
  points.setAttribute('position',new T.Float32BufferAttribute(cells,3));
  const beads=new T.Points(points,new T.ShaderMaterial({
    ...options,vertexShader:glimmer,fragmentShader:`
      varying float alpha;
      void main(){
        float a=alpha*(1.-smoothstep(.07,.5,length(gl_PointCoord-.5)));
        gl_FragColor=vec4(.86,.92,1.,a);
      }`}));
  tails.frustumCulled=beads.frustumCulled=false;
  tails.renderOrder=beads.renderOrder=7;
  group.name='Bridge rain';
  group.visible=false;
  group.add(beads,tails);scene.add(group);
  if(live){
    beads.layers.set(detailLayer);tails.layers.set(detailLayer);
    const pixels=new T.Vector2();
    beads.onBeforeRender=tails.onBeforeRender=renderer=>{
      uniforms.pixels.value=renderer.getDrawingBufferSize(pixels).y;
    };
  }
  return (t,wet)=>{
    group.visible=wet>.01;
    uniforms.tick.value=t;uniforms.amount.value=wet;
  };
}

// Fade the extra close rain out under the portico and at the street.
// Its simulation time continues while it is out of sight.
export function localRain(scene,shared){
  const draw=bridgeRain(scene);
  return (t,{x,z,travel,riding,house},climate)=>{
    const outside=travel>.998&&!riding&&!house&&climate===1;
    const amount=outside?shared.rain.value*smooth(-31,-29,z)*(1-smooth(2,7,z))*
      (1-smooth(3,7,Math.abs(x+40))):0;
    draw(t,amount);
  };
}
