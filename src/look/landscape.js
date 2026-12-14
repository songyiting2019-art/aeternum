import {shoreline} from '../layout.js';

// Use the same shoreline in the water pass and in reflected light on
// the rocks. Invert the square-to-disc parametrisation of the ground.
export const bedUV=`
  vec2 bedUV(vec2 p){
    vec2 w=p/${shoreline.toFixed(5)};
    vec2 ab=vec2(2.)+w*w-w.yx*w.yx;
    vec2 span=vec2(textureSize(bottom,0));
    return .5+.25*(1.-1./span)*(sqrt(max(ab+2.828427*w,vec2(0.)))-sqrt(max(ab-2.828427*w,vec2(0.))));
  }
`;

// Use rock on upright slopes, grass on the flatter slopes, and a snow
// boundary interrupted by cracks in the actual rock. Keep the trail colours.
export function alpine(fragment){
  return `uniform sampler2D cliffMap,cliffNormal,grassMap,grassNormal,bottom;
    ${bedUV}
  `+fragment.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 weight=pow(abs(upward),vec3(4.));
    weight/=max(dot(weight,vec3(1.)),.001);
    vec3 q=world*.058;
    vec2 east=q.zy+vec2(.14*q.y,.31*q.z);
    vec2 south=q.xy+vec2(-.2*q.y,.24*q.x);
    vec2 bed=world.xz*.089;
    vec3 rock=texture2D(cliffMap,east).rgb*weight.x+texture2D(cliffMap,south).rgb*weight.z+
      texture2D(cliffMap,q.xz).rgb*weight.y;
    vec3 lawn=texture2D(grassMap,bed).rgb;
    // Two scales of hand-sized chips cut across the strata. Use the
    // same world space on the outcrops and the hillside under them.
    float nearDetail=1.-smoothstep(19.,76.,length(world-cameraPosition));
    vec2 cut=vec2(world.x+world.z*.642,world.y+world.z*.221-world.x*.137)*.434;
    vec2 blades=mat2(.817,.577,-.577,.817)*bed*8.3;
    float flake=clamp(dot(texture2D(cliffMap,cut).rgb,vec3(1.5,3.,1.6)),.21,1.96);
    float fine=clamp(dot(texture2D(grassMap,blades).rgb,vec3(3.1,4.2,.3)),.18,1.92);
    float line=clamp(dot(rock,vec3(1.5,3.0,1.6)),.18,1.85);
    float growth=clamp(dot(lawn,vec3(3.1,4.2,.3)),.19,1.7);
    float face=smoothstep(.31,.69,upward.y);
    float moss=smoothstep(.16,.536,(.938-line)*.6+.431*(growth-.69)+.22*(fine-.94)+.44*face);
    moss*=smoothstep(.71,2.91,world.y)*(1.-smoothstep(26.,41.,world.y));
    float steep=max(1.-smoothstep(.32,.79,upward.y),smoothstep(27.,55.,world.y));
    float ridge=smoothstep(27.,78.,world.y);
    float snowline=smoothstep(49.,65.,world.y+(upward.y-.52)*42.+(line-1.)*17.);
    snowline*=smoothstep(.055,.4,upward.y+.13*(line-.58))*smoothstep(34.,44.,world.y);
    vec3 lichen=diffuseColor.rgb*vec3(.75,.96,1.13)*(.37+.76*growth);
    vec3 granite=mix(vec3(.138,.132,.159),vec3(.185,.212,.266),ridge)*line;
    lichen=mix(lichen,vec3(.091,.158,.035)*(growth+.086),.21*moss);
    lichen*=mix(vec3(1.),vec3(.946,1.03,.903)*(.512+.63*fine),nearDetail);
    granite*=mix(1.,.58+.467*flake,nearDetail);
    float seam=smoothstep(1.17,1.78,flake+.35*(growth-.68));
    granite=mix(granite,vec3(.306,.239,.15)*line,seam*.29*nearDetail);
    granite=mix(granite,vec3(.091,.143,.037)*(.53+.48*fine)*line,moss*.81);
    vec3 alpineSnow=mix(vec3(.57,.677,.845),vec3(1.1,1.17,1.24),smoothstep(.5,1.53,line));
    diffuseColor.rgb=mix(lichen,mix(granite,alpineSnow,snowline),steep);
    diffuseColor.rgb*=.56+.44*smoothstep(.025,1.74,world.y);
  `).replace('#include <normal_fragment_maps>',`
    vec2 e=texture2D(cliffNormal,east).rg*2.-1.;
    vec2 s=texture2D(cliffNormal,south).rg*2.-1.;
    vec2 g=texture2D(grassNormal,bed).rg*2.-1.;
    vec3 chips=vec3(e.y*.17,e.y,e.x)*weight.x+vec3(s.x,s.y,s.y*.17)*weight.z;
    vec2 cracks=texture2D(cliffNormal,cut).rg*2.-1.;
    vec2 tufts=texture2D(grassNormal,blades).rg*2.-1.;
    vec3 grit=vec3(cracks.x*upward.z,cracks.y,-cracks.x*upward.x);
    vec3 grain=mix(vec3(g.x,0.,g.y)*.57+vec3(tufts.x,0.,tufts.y)*.619*nearDetail,
      chips*1.2+grit*.768*nearDetail,steep);
    normal=normalize(normal+mat3(viewMatrix)*grain*(1.-snowline*.43));
  `);
}
export const rockLight=`
  // A wide, cool return from the water seen by each rock face. Sample
  // the low frequencies of the depth survey in the outward direction.
  // Keep the rock ribs and fissures legible within a cast shadow.
  float lowRock=steep*(1.-smoothstep(9.,26.,world.y));
  vec2 reach=world.xz+normalize(upward.xz+vec2(.0001))*clamp(3.+world.y*.38,3.,8.);
  float lake=textureLod(bottom,bedUV(reach),2.67).r;
  float openFace=smoothstep(.08,.72,lake)*lowRock;
  float waterAngle=1.-smoothstep(-.65,.91,upward.y);
  vec3 waterLight=skyEnergy*vec3(.092,.407,.513)*(.47+.86*lake);
  outgoingLight+=diffuseColor.rgb*openFace*waterAngle*waterLight;
  float valleyHaze=smoothstep(22.,90.,world.y);
  outgoingLight+=vec3(.032,.068,.133)*valleyHaze*(.3+.65*day);
`;
