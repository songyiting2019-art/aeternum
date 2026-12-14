// The watchmaker's parts are drawn in millimetres. Convert at the mounting
// points, so a fillet and the brushed finish have the same size on every part.
import {T,PI} from '../atelier.js';

export const gold=0xedb357,light=0xffd584,bronze=0xab672e,steel=0x344354,black=0x191e2a;
export const wine=0x941d26,vermilion=0xb92e2c,oxblood=0x55161c;
export const face=[PI/2,0,0],along=[0,0,-PI/2];

function finish(metalness,roughness,turned){
  const m=new T.MeshStandardMaterial({vertexColors:true,metalness,roughness});
  m.customProgramCacheKey=()=>'clock/'+metalness+'/'+Number(turned);
  m.onBeforeCompile=s=>{
    const varying='varying vec3 stock,radial;\n';
    s.vertexShader=varying+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nstock=position;radial=mat3(modelMatrix)*vec3(position.xy,0.);');
    // Keep the machining marks attached to each rotating blank. Fade the
    // signal where adjacent pixels span more than half a groove.
    s.fragmentShader=varying+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      float u=${turned?'length(stock.xy)':'dot(stock,vec3(.127,1.,.41))'};
      float fine=sin(6.7*u+.32*sin(.79*u))*(1.-smoothstep(.14,.52,fwidth(u)));
      float broad=sin(1.46*u+.73*sin(.421*u))*(1.-smoothstep(.54,2.12,fwidth(u)));
      float tool=(fine*.036+broad*.019)*(${turned?'1.':'.38'});
      tool*=.67+.31*sin(stock.x*.128+stock.z*.38);
      roughnessFactor+=tool;
      diffuseColor.rgb*=1.+tool*.19;
    `).replace('#include <opaque_fragment>',`
      // The town probe is outdoors. Add the two long, soft reflections of
      // the shop skylight and the warm light above the workbench locally.
      vec3 eye=normalize(vViewPosition);
      vec3 r=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
      float fres=pow(1.-clamp(dot(eye,normal),0.,1.),4.);
      float top=exp(-pow(abs(r.y-.61)*7.,2.)) * smoothstep(-.4,.8,-r.x);
      float side=exp(-pow(abs(r.z+.49)*11.,2.)) * smoothstep(-.15,.69,-r.x);
      float sky=pow(max(0.,r.y),3.);
      vec3 base=mix(vec3(.04),diffuseColor.rgb,metalnessFactor);
      vec3 spec=mix(base,vec3(.89),fres*.53);
      outgoingLight+=spec*(vec3(1.,.772,.53)*top*1.68
          +vec3(.64,.81,1.)*(.94*side+.34*sky)+vec3(.138,.111,.094));
      ${turned?`
        // A turned face reflects a strip of light most strongly across the
        // circular grain. Use the shaft's radial direction in world space.
        vec3 spoke=radial/max(length(radial),.0001);
        vec3 n=inverseTransformDirection(normal,viewMatrix);
        float across=abs(dot(spoke,normalize(vec3(-.52,.85,.37)-r)));
        float cool=abs(dot(spoke,normalize(vec3(-.91,.19,-.53)-r)));
        float cut=smoothstep(.86,.995,abs(n.x));
        float grain=sin(.41*u+.34*sin(u*.13))*(1.-smoothstep(1.,4.,fwidth(u)));
        float band=pow(across,6.)+pow(across,36.)*.41;
        vec3 reflection=vec3(1.,.89,.72)*band*.89+vec3(.53,.74,1.)*pow(cool,12.)*.41;
        vec3 brushed=outgoingLight*vec3(.44,.451,.413)+spec*(reflection+.084);
        brushed*=1.+grain*.012+tool*.63;
        outgoingLight=mix(outgoingLight,brushed,cut);
      `:''}
      #include <opaque_fragment>
    `);
  };
  return m;
}
export function finishes(){
  return {metal:finish(.73,.298,false),wheel:finish(.741,.322,true),lacquer:finish(.13,.269,false)};
}

export function mount(parent,name,x,y,z){
  const g=new T.Group();parent.add(g);g.name=name;
  g.position.set(x,y,z);g.scale.setScalar(.001);
  return g;
}

// Profiles list [axial station, radius], from back to front on the outside.
export function spin(b,m,c,x,y,z,profile,n=32,rotation=face){
  const geo=new T.LatheGeometry(profile.map(([h,r])=>new T.Vector2(r,h)),n);
  b.part(geo,m,c,x,y,z,1,1,1,rotation);
}

export function screw(b,m,x,y,z,r,angle,c=light){
  b.cyl(x,y,z,r*.87,r,r*.46,c,m,14,face);
  b.box(x,y,z+r*.23,1.53*r,.213*r,.048*r,black,m,[0,0,angle]);
}
