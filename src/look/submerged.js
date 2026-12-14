import {T,TAU,random} from '../atelier.js';
import {centerY,radius} from '../layout.js';
import {schools} from './trout.js';
import {waterTex} from './water-light.js';

// Measure the distance from the actual point to the inside of the glass
// along the viewing ray. The outside of the sphere has a separate optical
// pass in crystal.js. Never fog the library, the brass foot or the air.
const medium=`
  const vec3 centre=vec3(0.,${centerY.toFixed(2)},0.);
  const float R=${radius.toFixed(4)};
  float shaft(vec3 p){
    vec2 uv=p.xz-.772*sunDir.xz*p.y;
    uv+=vec2(.106,.211)*sin(uv.x*.423+uv.y*.314+clock*.58)*sin(.369*p.y);
    vec4 a=waveSample(uv*.0087+.0051*clock);
    vec4 b=waveSample(uv*.032-.008*clock+.031*a.rg);
    float source=.44*a.z+.706*a.y+.589*b.r+.141*b.z;
    return smoothstep(.06,.91,source)*(.47+.534*smoothstep(.15,.96,b.a));
  }
  vec3 waterColour(vec3 p){
    float depth=smoothstep(.0,18.73,-p.y);
    vec3 upper=mix(vec3(.019,.153,.268),vec3(.019,.336,.371),day);
    vec3 lower=mix(vec3(.006,.018,.061),vec3(.006,.038,.106),day);
    float wave=waveSample(p.xz*.012+.019*clock).z;
    return mix(upper,lower,pow(depth,.662))*(.856+.314*wave+.326*shaft(p));
  }
  vec3 submerge(vec3 color,vec3 p){
    vec3 ray=normalize(cameraPosition-p);
    vec3 d=p-centre;
    float b=dot(d,ray);
    float path=max(.0,sqrt(max(.0,b*b+R*R-dot(d,d)))-b);
    float light=(.28+.72*day)*(1.-.56*storm);
    float depth=max(0.,-p.y);
    vec3 incident=exp(-vec3(.042,.029,.021)*depth)*(.809+.558*shaft(p));
    vec3 clear=color*incident*light;
    vec3 attenuation=exp(-vec3(.077,.073,.062)*path*(1.+.035*path));
    // Beyond the front few metres, integrate the same column of water
    // regardless of which distant foundation happens to stop the ray.
    vec3 nearWater=p+ray*max(0.,path-8.7);
    vec3 behind=waterColour(nearWater)*(.53+.471*day);
    return mix(behind,clear,attenuation);
  }
`;

const volume=`
  uniform float clock,day,storm;
  uniform vec3 sunDir;
  ${waterTex}
  ${medium}
`;

export function wetTerrain(fragment){
  return fragment.replace('void main() {',`
    uniform float storm;
    ${medium.replaceAll('clock','tideTime')}
    void main() {
  `).replace('#include <opaque_fragment>',`
    if(world.y<-.14&&length(cameraPosition)>160.){
      vec3 submerged=submerge(outgoingLight*.723,world);
      outgoingLight=mix(outgoingLight,submerged,smoothstep(.14,.47,-world.y));
    }
    #include <opaque_fragment>
  `);
}

const glass=`
  varying vec3 point;
  varying float sub;
  ${volume}
  void main(){
    vec3 v=normalize(cameraPosition-point);
    float face=clamp(dot(v,normalize(point-centre)),0.,1.);
    float depth=clamp(sub/19.86,0.,1.);
    float light=(.21+.84*day)*(1.-.64*storm);
    // A shallow refracted fan near the surface. Integrate over a short
    // segment so that the shafts keep a soft core as the glass turns.
    vec3 ray=refract(-v,normalize(point-centre),.752);
    float streak=0.;
    for(int i=0;i<5;i++)streak+=shaft(point+ray*(float(i)*.628));
    streak*=.2;
    vec4 rain=waveSample(point.xz*.061+clock*.018);
    vec3 c=waterColour(point)*(.719+.342*rain.r);
    float edge=1.-smoothstep(.01,.216+.294*fwidth(sub),sub);
    float skim=1.-smoothstep(.32,2.33,sub+.317*rain.b);
    vec3 sky=mix(vec3(.317,.689,.987),vec3(.362,1.16,1.12),day);
    float ripple=caustics(point.xz*.04+sub*.059,.66*clock);
    c+=sky*(.152+.889*streak)*exp(-.123*sub);
    c+=sky*(.279+.296*ripple)*skim;
    c+=vec3(.557,.923,.972)*(.923+.412*rain.z)*edge;
    c*=light;
    float opacity=.154+.106*depth+.143*streak+.42*pow(1.-face,2.)+.201*skim+.332*edge;
    gl_FragColor=vec4(c,clamp(opacity,.0,.964));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

function substrate(uniforms,output,plant){
  return new T.ShaderMaterial({
    uniforms,vertexColors:true,side:T.DoubleSide,
    vertexShader:`
      uniform float clock;
      varying vec3 world,tone,upward;
      void main(){
        world=position;
        tone=color;upward=normal;
        ${plant?`
          float height=smoothstep(-17.6,-8.64,world.y);
          float pulse=dot(world,vec3(.27,.791,.157))+1.739*clock;
          world.xz+=height*(vec2(.691,.731)*sin(pulse)+vec2(.373,-.312)*sin(.61*pulse-clock));
          tone*=vec3(.748,1.217,.827)*(.361+height*1.042);`:''}
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }
    `,
    fragmentShader:`
      varying vec3 world,tone,upward;
      ${volume}
      void main(){
        float glow=caustics(.129*world.xz+.049*world.y,clock*.49);
        float sun=max(.0,dot(normalize(upward),sunDir));
        float light=.487+sun*.653+.491*glow;
        gl_FragColor=vec4(submerge(tone*light,world),1.);
        ${output}
      }
    `
  });
}

function bubbles(parent,uniforms,output){
  const rnd=random(406);
  const g=new T.InstancedBufferGeometry(),list=[];
  // The glass is narrowest where the bubbles form. Reserve room for the
  // whole lateral drift, the largest bubble and the spread of its column.
  const release=-17.34;
  const outer=Math.sqrt(radius**2-(release-centerY)**2)-.68;
  for(let i=0;i<65;i++){
    const a=TAU*(i+rnd())/65,r=143+(outer-143-1.634)*rnd();
    const n=5+Math.floor(rnd()*9);
    for(let j=0;j<n;j++){
      list.push(a+(rnd()-.5)*.017,r+1.634*rnd(),rnd(),.034+.112*rnd()**2);
    }
  }
  g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
  g.setIndex([0,1,2,0,2,3]);
  g.setAttribute('bubble',new T.InstancedBufferAttribute(new Float32Array(list),4));
  g.instanceCount=list.length/4;
  const mat=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      uniform float clock;
      attribute vec4 bubble;
      varying vec2 st;
      varying float glow;
      void main(){
        float age=fract(bubble.z+clock*(.041+.376*bubble.w));
        float t=clock*1.475+age*11.+bubble.x;
        float r=bubble.y+.38*sin(1.313*t);
        float a=bubble.x+.0031*cos(t)+.006*age;
        vec3 p=vec3(r*sin(a),mix(${release},-.4,age),r*cos(a));
        vec4 eye=viewMatrix*vec4(p,1.);
        float radius=bubble.w*(1.+age*.521);
        st=position.xy;
        eye.xy+=st*radius;
        gl_Position=projectionMatrix*eye;
        glow=smoothstep(.0,.19,age)*(1.-smoothstep(.876,1.,age));
      }`,
    fragmentShader:`
      uniform float day;
      varying float glow;
      varying vec2 st;
      void main(){
        float d=dot(st,st);
        if(d>=1.)discard;
        vec2 p=st-vec2(-.27,.39);
        float spot=exp(-dot(p,p)*11.);
        float line=exp(-18.*abs(d-.72));
        vec3 c=vec3(.386,.93,1.061)*(.534+1.26*line+spot*3.51);
        gl_FragColor=vec4(c*(.449+.577*day),glow*(.231+.344*line+.515*spot));
        ${output}
      }`
  });
  const mesh=new T.Mesh(g,mat);
  mesh.name='rising bubbles';mesh.frustumCulled=false;
  mesh.renderOrder=6;parent.add(mesh);
}

export function submerged(parent,uniforms,output,shared){
  Object.assign(uniforms,{waveMap:shared.liquid.waveMap,sunDir:shared.sunDir,storm:shared.storm});
  schools(parent,uniforms,volume,output);
  bubbles(parent,uniforms,output);
  return {glass,stones:substrate(uniforms,output,false),weed:substrate(uniforms,output,true)};
}
