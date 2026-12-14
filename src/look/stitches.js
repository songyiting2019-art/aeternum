import {T} from '../atelier.js';
import {cloth,cutOrigin} from './patterns.js';

const kinds=Object.entries(cloth).map(([k,i])=>'const int '+k.toUpperCase()+'='+i+';').join('\n');
const varying=`
  varying vec4 cutPoint;
  varying vec3 seamPos;
`;
const relief=`
  uniform highp sampler2DArray textiles;
  ${kinds}
  float stitch(float u,float v,float width){
    vec2 q=vec2(u*.5,v)*100.;
    float footprint=max(fwidth(q.x),fwidth(q.y)*.28);
    float d=length(vec2(fract(q.x)-.5,q.y*1.94));
    return (1.-smoothstep(width-.128,width+.091,d))*(1.-smoothstep(.35,1.16,footprint));
  }
  // Derive the cloth frame *after* skinning. The rolled sleeve keeps
  // the same grain when the hand turns over or holds up a basket.
  mat3 fibres(vec3 point,vec3 n,vec2 uv){
    vec2 a=dFdx(uv),b=dFdy(uv);
    vec3 u=cross(dFdy(point),n),v=cross(n,dFdx(point));
    vec3 x=u*a.x+v*b.x,y=u*a.y+v*b.y;
    float w=inversesqrt(max(1.e-23,max(dot(x,x),dot(y,y))));
    return mat3(x*w,y*w,n);
  }
`;
const stitches=`
  int kind=int(cutPoint.z+.5);
  vec2 measure=cutPoint.xy;
  float edge=cutPoint.w;
  bool coat=kind==COAT||kind==SKIRT||kind==TWILL||kind==CAP||kind==SLEEVE;
  bool knit=kind==SCARF||kind==WOOL;
  bool linen=kind==LINEN||kind==APRON;
  bool hide=kind>=LEATHER&&kind<=SLING;
  bool skin=kind==CHEEK||kind==SKIN;
  bool hat=kind==STRAW;
  bool nap=coat||knit||linen||kind==FRINGE;
  float distanceFade=1.-smoothstep(3.6,12.,length(vViewPosition));
  vec2 weave=measure;
  if(kind==SCARF)weave.y*=.897;
  if(kind==CAP)weave.y*=1.57;
  if(hat)weave*=vec2(.57,1.34);
  float layer=knit?1.:hide?2.:linen||hat?3.:0.;
  vec2 spacing=knit?vec2(.132,.147):hide?vec2(.173):hat?vec2(.19,.128):vec2(.144,.132);
  vec4 grain=texture(textiles,vec3(weave/spacing,layer))-.5;
  vec4 fleck=texture(textiles,vec3(weave*vec2(2.97,6.277)+.064*grain.xy,2.))-.5;
  vec2 slope=vec2(0.);
  float seam=0.,thread=0.,cavity=1.;
  if(nap||hat||hide){
    float ridge=grain.b;
    float tooth=grain.a;
    float variation=ridge*(knit?.974:hide?.63:.79)+tooth*.244+fleck.b*.43;
    diffuseColor.rgb*=max(vec3(.22),1.+variation*vec3(.938,1.,1.097));
    roughnessFactor=hide?clamp(.417-.746*ridge+.284*tooth,.233,.695):knit?.963:hat?.75:.875;
    slope=grain.xy*(knit?1.254:hide?.863:.583)+fleck.xy*.142;
    if(kind==COAT||kind==SKIRT){
      float front=smoothstep(.078,.145,seamPos.z);
      float opening=abs(seamPos.x-.006);
      float turn=abs(opening-.013);
      seam=(1.-smoothstep(.001,.006,opening))*front;
      thread=stitch(measure.y,turn,.318)*front;
      if(kind==COAT){
        float row=fract((measure.y-.192)/.072+.5)-.5;
        float button=length(vec2(abs(seamPos.x)-.059,row*.072));
        cavity-=front*.43*(1.-smoothstep(.006,.029,button));
        cavity*=.624+.376*smoothstep(.139,.218,measure.y);
        cavity*=1.-smoothstep(.421,.562,measure.y)*.465;
      }else{
        float pleat=sin(weave.x*42.8+.94*sin(weave.y*9.))+sin(weave.x*81.+weave.y*2.)*.44;
        float hem=1.-smoothstep(-.26,.096,measure.y);
        slope.x+=.203*pleat*hem;
        cavity*=.974+.077*pleat*hem;
        thread+=stitch(measure.x,edge-.048,.368);
      }
    }else if(kind==SLEEVE){
      float pinch=1.-smoothstep(.0,.49,abs(seamPos.y-.684));
      float crease=weave.y*71.2+2.35*sin(weave.x*22.77+weave.y*8.5);
      float roll=sin(crease)+.421*sin(crease*1.691);
      slope.y+=.155*roll*pinch;
      cavity+=.084*pinch*roll;
    }else if(kind==APRON){
      float pleat=sin(measure.x*59.+.72*sin(8.*measure.y));
      slope.x+=.133*pleat;
      cavity+=.064*pleat;
      float hem=.451-measure.y;
      edge=min(hem,edge);
      seam=1.-smoothstep(.001,.007,abs(edge-.011));
      thread=stitch(hem>edge?measure.y:measure.x,edge-.017,.328);
      float stripe=min(abs(hem-.038),abs(hem-.048)*1.74);
      float aa=max(.001,fwidth(hem));
      float wine=(1.-smoothstep(.002,.003+aa,stripe))*smoothstep(.01,.019,edge);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.63,.124,.097),wine*distanceFade);
    }else if(kind==BAG||kind==SLING||(kind==WOOL&&edge!=1.)){
      float along=measure.y;
      if(kind!=SLING){
        vec2 margins=floor(vec2(edge*64.+.001,mod(floor(edge*16384.+.5),256.)))*.001-abs(measure);
        edge=min(margins.x,margins.y);
        along=margins.x<margins.y?measure.y:measure.x;
      }
      thread=stitch(along,edge-.009,.389);
      seam=1.-smoothstep(.001,.004,abs(edge-.005));
    }else if((kind==CUFF||kind==LEATHER)&&edge<.99){
      edge=edge==0.?1.:min(measure.y,edge-measure.y);
      thread=stitch(measure.x,edge-.008,.363);
      seam=1.-smoothstep(.001,.005,abs(edge-.004));
    }
    if(kind==SCARF){
      // A narrow row of cream stitches follows the rolled collar.
      vec2 row=weave/spacing*vec2(6.,7.);
      float turn=abs(fract(row.x*.25)-.5)*4.;
      float motif=abs(row.y-10.28-(turn-.99)*.596);
      float mark=1.-smoothstep(.19,.41,motif);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.94,.654,.324)*(.657+ridge),mark*.748);
    }
    if(hide){
      diffuseColor.rgb*=vec3(1.236,1.151,.946);
      diffuseColor.rgb+=vec3(.102,.047,.018)*(1.-smoothstep(.0,.008,edge))*(.714+fleck.a);
    }
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.913,.569,.247),thread*(hide?.943:.582)*distanceFade);
    diffuseColor.rgb*=max(.33,cavity-.486*seam*distanceFade);
  }else if(kind==METAL){
    metalnessFactor=.714;roughnessFactor=.274+.124*grain.a;
    diffuseColor.rgb*=1.174;
  }else if(kind==HAIR){
    // The parting meanders around the head and closes at the UV seam.
    // One lock carries several finer strands, each fading below a pixel.
    float az=measure.x*6.283185,y=measure.y;
    float locks=max(4.,floor(edge*15.+.5));
    float arc=az*locks+1.66*sin(az*3.+y*16.)+.67*sin(az*5.-y*31.);
    float tuft=arc*3.+1.08*sin(arc+y*9.);
    float strand=arc*11.+1.83*sin(tuft-y*11.);
    float body=1.-smoothstep(.79,3.14,fwidth(arc));
    float mid=1.-smoothstep(.79,3.14,fwidth(tuft));
    float fine=1.-smoothstep(.79,3.14,fwidth(strand));
    slope.x=.159*sin(arc)*body+.084*sin(tuft)*mid+.061*sin(strand)*fine;
    diffuseColor.rgb*=1.047+.173*cos(arc)*body+.093*cos(tuft)*mid+.17*cos(strand)*fine+.162*fleck.b;
    roughnessFactor=.654-.063*cos(arc)*body;
  }else if(skin){
    if(kind==CHEEK){
      vec2 d=(vec2(abs(seamPos.x),seamPos.y)-vec2(.124,.077))/vec2(.054,.035);
      float blush=exp(-dot(d,d))*smoothstep(.034,.12,seamPos.z);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.159,.079),.569*blush);
      diffuseColor.rgb*=1.-.26*smoothstep(.179,.263,seamPos.y);
      float nose=length((seamPos.xy-vec2(0.,.073))*vec2(1.,1.57));
      diffuseColor.rgb*=1.-.189*(1.-smoothstep(.024,.05,nose))*step(.129,seamPos.z);
    }
    roughnessFactor=.767;
    slope=vec2(grain.a,fleck.a)*.034;
    diffuseColor.rgb*=1.+.057*grain.a;
  }else if(kind==EYE){roughnessFactor=.195;}
  mat3 clothFrame=fibres(-vViewPosition,normal,weave);
  normal=normalize(normal+clothFrame*vec3(slope*distanceFade,0.));
`;
const finish=`
  vec3 eyeRay=normalize(vViewPosition);
  float grazing=1.-clamp(dot(eyeRay,normal),0.,1.);
  float rim=grazing*grazing;
  vec3 warm=vec3(1.,.758,.474)*(.19+.81*day);
  float sunEdge=smoothstep(-.33,.747,dot(upward,sunDir));
  if(nap||kind==HAIR||hat){
    float fuzz=(knit?.48:kind==HAIR?.173:.266)*(.91+grain.a*.419);
    outgoingLight+=sqrt(diffuseColor.rgb)*rim*warm*fuzz*(.398+.93*sunEdge);
    outgoingLight+=diffuseColor.rgb*vec3(.082,.092,.117)*(.24+.76*day);
  }
  if(skin){
    outgoingLight+=diffuseColor.rgb*vec3(.137,.104,.096)*(.289+.711*day);
    outgoingLight+=vec3(.212,.056,.022)*rim*(.36+.64*sunEdge)*(.19+.81*day);
  }
  if(hide)outgoingLight+=warm*rim*(.031+.128*sunEdge);
`;
export function stitchShader(shader,fragment){
  // For a stretched bone the position matrix is not a normal matrix.
  // The three cross products give the inverse transpose up to scale.
  const skin=T.ShaderChunk.skinnormal_vertex.replace(
    'objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;',`
      mat3 bone=mat3(skinMatrix);
      objectNormal=normalize(mat3(cross(bone[1],bone[2]),cross(bone[2],bone[0]),
        cross(bone[0],bone[1]))*objectNormal);`);
  shader.vertexShader=varying+'attribute vec4 cut;\n'+shader.vertexShader
    .replace('#include <skinnormal_vertex>',skin)
    .replace('#include <begin_vertex>',`
      #include <begin_vertex>
      cutPoint=vec4(cut.xy/16384.-${cutOrigin.toFixed(1)},cut.z,cut.w/16384.);
      seamPos=position;
    `);
  return varying+relief+fragment
    .replace('#include <normal_fragment_maps>',stitches)
    .replace('#include <opaque_fragment>',finish+'\n#include <opaque_fragment>');
}
