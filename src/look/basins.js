import {T,PI,Batch} from '../atelier.js';
import {waterTex,waterShadow} from './water-light.js';
import {brokenSun} from './air.js';

export const basins=[
  {radius:2.194,level:.789,mouth:1.321,height:1.999,hit:1.966,lift:2.38},
  {radius:1.216,level:1.973,mouth:.289,height:3.277,hit:1.076,lift:3.697}
];
export const outlets=12;

const stonePool=`
  // Lay the tesserae in concentric courses. Each course has a whole
  // number of stones, including across the seam at minus pi.
  float cell(vec2 p){return fract(54.1684*fract(dot(p,vec2(.06917,.47832))));}
  vec3 lining(vec2 p,float limit){
    float radius=length(p),r=radius/.071;
    float theta=atan(p.y,p.x)/6.2831853+.5;
    float count=max(1.,floor((floor(r)+.5)*6.283185));
    vec2 tile=vec2(r,theta*count+fract(floor(r)*.55133));
    float id=cell(floor(tile));
    vec2 edge=abs(fract(tile)-.5);
    float mortar=smoothstep(.41,.499,max(edge.x,edge.y));
    vec3 glaze=mix(vec3(.019,.147,.17),vec3(.111,.39,.341),id);
    float strip=abs((limit-radius)-.32);
    if(strip<.044)glaze=mix(vec3(.417,.346,.125),vec3(.285,.198,.089),step(.46,id));
    else if(strip<.108)glaze*=vec3(.531,.546,.695);
    float grit=dot(texture2D(cliffMap,p*.74).rgb,vec3(1.86,3.32,1.35));
    return mix(glaze,vec3(.146,.216,.179),mortar*.79)*(.623+.377*grit);
  }
`;

const pool=`
  varying vec3 P;
  uniform vec3 at,sunDir;
  uniform samplerCube townProbe;
  uniform sampler2D cliffMap;
  uniform float day,time,storm;
  #include <clipping_planes_pars_fragment>
  ${waterTex}
  ${waterShadow}
  ${brokenSun}
  ${stonePool}

  vec3 sceneReflection(vec3 r,float top,vec2 p,float lit){
    vec3 street=textureLod(townProbe,r,1.17).rgb;
    // Nearby stone stem and the shadowed underside of the bowl above.
    // The distant cube sees neither at the correct position.
    float dy=max(.018,r.y);
    float cap=length(p+r.xz*(mix(1.019,.953,top)/dy));
    float stem=length(p+r.xz*clamp(-dot(p,r.xz)/max(.001,dot(r.xz,r.xz)),0.,.44/dy));
    float wide=mix(1.32,.787,top),rad=mix(.524,.304,top);
    float shade=1.-smoothstep(wide-.06,wide+.01,cap);
    float post=1.-smoothstep(rad-.04,rad+.079,stem);
    vec3 wall=mix(vec3(.176,.134,.093),vec3(.044,.092,.086),top);
    float gold=1.-smoothstep(.018,.083,abs(wide-cap));
    wall+=vec3(.97,.53,.168)*gold*(.3+lit*.94);
    return mix(street,wall*(.137+.756*day),max(post,shade));
  }
  void main(){
    #include <clipping_planes_fragment>
    vec3 point=at+P,view=normalize(cameraPosition-point);
    float top=step(1.,P.y),radius=length(P.xz);
    float limit=mix(${basins[0].radius},${basins[1].radius},top);
    float hit=mix(${basins[0].hit},${basins[1].hit},top);
    const float stepAngle=6.28318531/${outlets}.;
    float theta=atan(P.z,P.x);
    float center=floor(theta/stepAngle+.5)*stepAngle;
    vec4 broad=waveSample(P.xz*.471+time*vec2(.047,.098));
    vec4 spray=waveSample(P.xz*1.793+time*vec2(-.162,.278)+.051*broad.xy);
    vec2 slope=.056*broad.rg+.026*spray.rg;
    float nearest=5.;
    for(int i=-1;i<=1;i++){
      float a=center+float(i)*stepAngle;
      vec2 delta=P.xz-hit*vec2(cos(a),sin(a));
      float d=length(delta);
      nearest=min(nearest,d);
      float phase=57.*d-18.1*time+.53*sin(7.*a+time*4.)+.391*broad.z;
      float strength=(1.-smoothstep(.038,mix(1.11,.737,top),d))/(1.+3.6*d);
      slope+=delta*(strength/max(.029,d))*(.202*sin(phase)+.092*sin(phase*1.473+a*3.));
    }
    float foam=1.-smoothstep(.036,.184,nearest+.049*spray.b+.033*broad.r);
    float boil=smoothstep(.026,.393,spray.r+.318*broad.b);
    slope+=.42*foam*spray.xy;
    vec3 n=normalize(vec3(slope.x,1.,slope.y));
    vec3 r=reflect(-view,n);
    float facing=clamp(dot(n,view),0.,1.);
    float depth=mix(.136,.079,top);
    vec3 ray=refract(-view,n,.7519);
    vec2 stone=P.xz+depth*ray.xz/max(-ray.y,.39);
    float sun=litAt(point)*sunshine(point)*(1.-.81*storm);
    float shadow=1.-smoothstep(.002,.177,min(limit-radius,radius-mix(.592,.329,top)));
    float rays=caustics(stone*.466+sunDir.xz*depth,time*1.02);
    vec3 direct=vec3(1.02,.932,.697)*(.463+.651*rays)*sun*day;
    vec3 ambient=mix(vec3(.176,.232,.363),vec3(.421,.527,.619),day);
    vec3 base=lining(stone,limit)*(direct+ambient)*(.96-.61*shadow);
    vec3 reflection=sceneReflection(r,top,P.xz,sun);
    float fresnel=.168+.718*pow(1.-facing,3.45);
    vec3 c=mix(base,reflection,fresnel);
    float spark=pow(max(0.,dot(r,sunDir)),291.);
    c+=vec3(1.,.838,.526)*spark*sun*(.32+5.15*day);
    c+=vec3(.677,.91,1.036)*foam*(.178+.943*boil+.44*spray.a)*(.175+.693*day)*(1.+sun);
    c+=vec3(.352,.145,.036)*(.27+.311*broad.z)*(1.-day)*smoothstep(.64,.987,radius/limit);
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }
`;

export function pools(parent,uniforms){
  const liquid=new T.ShaderMaterial({
    uniforms,clipping:true,side:T.DoubleSide,
    vertexShader:`
      uniform vec3 at;
      varying vec3 P;
      #include <clipping_planes_pars_vertex>
      void main(){
        P=position-at;
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <clipping_planes_vertex>
      }`,
    fragmentShader:pool
  });
  const b=new Batch();
  b.at(...uniforms.at.value.toArray());
  for(const {radius,level} of basins){
    b.part(new T.CircleGeometry(radius,80),liquid,0x000000,0,level,0,1,1,1,[-PI/2,0,0]);
  }
  const group=b.build(parent,false);
  group.children[0].name='spring basins';
}
