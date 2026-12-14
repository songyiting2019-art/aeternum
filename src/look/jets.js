import {T,V,TAU} from '../atelier.js';

// The parameter along an arc is flight time, not height. It increases
// on both sides of the summit, as do the travelling ripples on its skin.
const flight=`
  uniform float time;
  uniform vec3 at;
  attribute vec4 stream,path;
  varying vec3 w;
  #include <clipping_planes_pars_vertex>
  vec3 centerAt(float u){
    vec2 p=stream.xy*mix(path.x,path.z,u);
    return vec3(p.x,mix(path.y,path.w,u)+stream.z*u*(1.-u),p.y);
  }
`;
const vertex=flight+`
  varying vec3 norm;
  varying vec3 parcel;
  void main(){
    float u=position.z;
    float travel=sqrt(2.*stream.z/9.81);
    float age=travel*u-time;
    float phase=age*32.+stream.w*67.;
    vec2 vel=vec2(path.z-path.x,path.w-path.y+stream.z*(1.-2.*u));
    vec3 dir=vec3(stream.x*vel.x,vel.y,stream.y*vel.x);
    vec3 tangent=normalize(dir);
    vec3 side=vec3(-stream.y,0.,stream.x);
    vec3 normalAxis=cross(tangent,side);
    vec3 radial=side*position.x+normalAxis*position.y;
    float pulse=sin(phase+1.074*sin(phase*.314))+.536*sin(2.014*phase+.61*position.y);
    float travelNoise=sin(phase*2.13+stream.w+.943*sin(phase*.561));
    float width=mix(.030,.036,stream.w)*sqrt(1.37/max(.67,length(vel)));
    float breakup=smoothstep(.427,1.,u);
    width*=max(.34,1.+(.048+.302*breakup)*pulse+.091*travelNoise);
    float twist=sin(phase*.81+.76*sin(phase*.587));
    vec3 center=centerAt(u)+.0086*u*u*(side*twist+normalAxis*travelNoise);
    w=at+center+width*radial;
    norm=normalize(radial+tangent*(pulse*.118+travelNoise*(.112+.292*breakup))
                  +side*(.192*twist+.101*travelNoise));
    parcel=vec3(u,phase,breakup);
    vec4 mvPosition=viewMatrix*vec4(w,1.);
    gl_Position=projectionMatrix*mvPosition;
    #include <clipping_planes_vertex>
  }
`;
const fragment=`
  uniform float day,storm;
  uniform vec3 sunDir;
  uniform samplerCube townProbe;
  varying vec3 w,norm,parcel;
  #include <clipping_planes_pars_fragment>
  void main(){
    #include <clipping_planes_fragment>
    vec3 view=normalize(cameraPosition-w),n=normalize(norm);
    float phase=parcel.y;
    float streak=sin(phase*1.971+dot(n,vec3(7.11,4.31,4.66))+sin(1.16*phase));
    n=normalize(n+.067*streak);
    float facing=clamp(abs(dot(view,n)),0.,1.);
    float rim=pow(1.-facing,2.4);
    vec3 r=reflect(-view,n);
    vec3 reflectance=textureLod(townProbe,r,1.319).rgb;
    vec3 through=textureLod(townProbe,refract(-view,n,.7519),1.62).rgb;
    float froth=parcel.z*smoothstep(.03,.72,streak)*.633;
    float sky=smoothstep(.053,.497,r.y);
    float shine=pow(max(dot(r,sunDir),0.),58.);
    vec3 tint=mix(vec3(.191,.307,.514),vec3(1.,.974,.923),day);
    vec3 c=mix(vec3(.073,.273,.356)*(.32+.71*day)+.37*through,reflectance,.298+.587*rim);
    c+=tint*(.196+rim*.634+sky*.489+froth+.091*streak);
    c+=vec3(1.,.839,.569)*shine*6.2*day*(1.-.86*storm);
    float a=.322+.427*rim+.21*sky+.14*streak+.41*froth;
    gl_FragColor=vec4(c,clamp(a,.18,.96));
    #include <colorspace_fragment>
  }
`;

function streamMesh(parent,g,uniforms,flow,paths,material,name){
  const attr=a=>new T.InstancedBufferAttribute(new Float32Array(a),4);
  g.setAttribute('stream',attr(flow));g.setAttribute('path',attr(paths));
  g.instanceCount=flow.length/4;
  g.boundingSphere=new T.Sphere(uniforms.at.value.clone().add(new V(0,1.9,0)),2.75);
  const mesh=new T.Mesh(g,new T.ShaderMaterial({...material,uniforms,transparent:true,clipping:true}));
  mesh.name=name;parent.add(mesh);
}
export function jets(parent,uniforms,flow,paths){
  const g=new T.InstancedBufferGeometry(),p=[],ix=[],rows=56,sides=10;
  for(let j=0;j<=rows;j++)for(let i=0;i<sides;i++){
    const a=TAU*i/sides;
    p.push(Math.cos(a),Math.sin(a),j/rows);
    if(j===rows)continue;
    const u=j*sides+i,v=j*sides+(i+1)%sides;
    ix.push(u,v,v+sides,u,v+sides,u+sides);
  }
  g.setIndex(ix);g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  streamMesh(parent,g,uniforms,flow,paths,{vertexShader:vertex,fragmentShader:fragment},'spring jets');
}

// A few drops peel off the descending jet. The rest follow their own
// short ballistic arcs from its foot. Each glint occupies a fraction of a
// camera-facing quad, so distant spray fades rather than turning to grit.
const dropVertex=flight+`
  attribute vec4 spark;
  varying vec2 st;
  varying float strength;
  void main(){
    float seed=spark.x;
    float a=spark.y;
    vec2 side=vec2(cos(a),sin(a));
    float loft=.046+.193*spark.z*spark.z;
    float u=fract(seed+time*sqrt(9.81/(8.*loft)));
    vec3 p=centerAt(1.);
    float drift=.047+.177*spark.w;
    p.xz+=side*(.016+drift*u);
    p.y+=4.*loft*u*(1.-u)-.014*u;
    float stretch=abs(2.*u-1.);
    if(seed>.76){
      float t=fract(seed*7.+time*sqrt(9.81/(2.*stream.z))/.55);
      p=centerAt(.45+.55*t);
      p.xz+=side*(.013+.081*t*spark.z);
      strength=smoothstep(.0,.36,t);
      stretch=.32+1.75*t;
    }else strength=1.-smoothstep(.73,1.,u);
    w=at+p;
    vec4 mvPosition=viewMatrix*vec4(w,1.);
    st=position.xy;
    float size=.004+.0084*spark.w;
    mvPosition.xy+=st*size*vec2(1.,.869+stretch*1.184);
    gl_Position=projectionMatrix*mvPosition;
    #include <clipping_planes_vertex>
  }
`;
const dropFragment=`
  varying vec2 st;
  varying float strength;
  uniform float day;
  #include <clipping_planes_pars_fragment>
  void main(){
    #include <clipping_planes_fragment>
    float d=dot(st,st);
    if(d>=1.)discard;
    vec2 uv=st-vec2(-.197,.374);
    float spark=exp(-dot(uv,uv)*7.);
    vec3 c=mix(vec3(.26,.61,.74),vec3(1.4,1.73,1.88),d)+spark*vec3(3.42,3.26,2.66);
    gl_FragColor=vec4(c*(.147+.853*day),strength*(.527+.35*spark)*(1.-smoothstep(.761,1.,d)));
    #include <colorspace_fragment>
  }
`;
export function spray(parent,uniforms,flow,paths,rnd){
  const g=new T.InstancedBufferGeometry(),p=[],a=[],data=[];
  g.setIndex([0,1,2,0,2,3]);
  g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
  for(let i=0;i<paths.length;i+=4)for(let j=0;j<41;j++){
    p.push(...paths.slice(i,i+4));a.push(...flow.slice(i,i+4));
    data.push(rnd(),TAU*rnd(),rnd(),rnd());
  }
  g.setAttribute('spark',new T.InstancedBufferAttribute(new Float32Array(data),4));
  streamMesh(parent,g,uniforms,a,p,{vertexShader:dropVertex,fragmentShader:dropFragment,depthWrite:false},'spring spray');
}
