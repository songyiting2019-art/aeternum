import {T,V,snow} from '../atelier.js';
import {filterEnvironment,sharedMapUV} from '../runtime/environment.js';
import {project,readExposure,sunlight,contact} from './exposure.js';
import {dial,standard} from './hardware.js';
import {pantiles} from './tiles.js';
import {pave} from './pavers.js';
import {nursery} from './nursery.js';
import {borders,crag} from './banks.js';
import {createWindows} from './window-room.js';
import {artHome} from './homes.js';
import {lampsForTown,lightField,illuminateStreet} from './lanterns.js';
import {rainFilm,reflectionData,wetPavement} from './wet-street.js';
import {shadowReceivers} from './shadows.js';
import {surfaceMaps,textiles,waveAtlas} from './maps.js';
import {stitchShader} from './stitches.js';
import {samplers,embroider} from './embroidery.js';
import {villagers} from './villagers.js';
import {skiff,sailcloth} from './skiff.js';
import {snowstorm} from './snowstorm.js';
import {brassFoot} from './brass.js';
import {deskGlobe} from './desk-globe.js';
import {reflectionProbes} from './probes.js';
import {walkingLens} from './air.js';
import {compositor} from './grade.js';
import {lightRig,roomLights} from './daylight.js';
import {shelf,mill} from './pantry.js';
import {footshade,stool,table,cup,posy,paneling,pot} from './interiors.js';
import {regulators} from './regulators.js';
import {compartment,livery} from './coach.js';
import {chassis,drive,enamel} from './express.js';
import {localRain} from './shower.js';
import {portal,belfry,scrollwork} from './tracery.js';
import {gateIron} from './heraldry.js';
import {joinKeep,turret,towerWindows,niche} from './keep.js';
import {readingLight} from './chamber.js';
import {books,writingDesk} from './scriptorium.js';
import {stand} from './stalls.js';
import {fountain} from './spring.js';
import {doves} from './doves.js';
import {vapour} from './vapour.js';
import {wetTerrain} from './submerged.js';
import {tideMark} from './water-light.js';
import {lakeFinish} from './lake.js';
import {alpine,rockLight} from './landscape.js';
import {paintHouse} from './paint.js';
import {needles,needleSprays,saplings} from './firs.js';
import {leafCloud,sprigMap,trunk} from './orchard.js';
import {board,mooring,floorboard,deckUV,deckFinish,deckCrease} from './jetty.js';
import {garden,shutters,shopTrim} from './craft.js';

const library=`
varying vec3 world,upward;
uniform float day,fairy,rain,uSnow,looseDust;
uniform vec3 sunDir;
uniform samplerCube townProbe;
`;
const windows=`
  vec2 glass=faceUV;
  float border=smoothstep(0.,.125,min(glass.x,1.-glass.x))*smoothstep(0.,.1,min(glass.y,1.-glass.y));
  vec3 v=normalize(vViewPosition), r=inverseTransformDirection(reflect(-v,normal),viewMatrix);
  float frostEdge=pow(1.-clamp(dot(normal,v),0.,1.),3.);
  float cool=step(diffuseColor.r,diffuseColor.b);
  float folds=sin(glass.x*49.+sin(glass.y*7.));
  float curtain=smoothstep(.22,.38,abs(glass.x-.5)+.05*folds+glass.y*.07);
  vec3 behind=mix(vec3(.038,.049,.069),vec3(.192,.138,.096)*(.8+folds*.2),curtain);
  float warmth=pow(max(0.,1.-day),1.37)*(1.-cool*.92);
  float shade=.74+.26*sin(world.y*.87+world.x*.28+world.z*.31);
  float fill=(.39+1.75*(1.-glass.y))*(1.-curtain*(.51+.14*folds))*shade;
  behind+=vec3(2.85,.979,.209)*warmth*fill*(1.-.38*cool);
  vec3 room=textureLod(townProbe,r,1.35).rgb;
  outgoingLight=mix(behind,room,.14+.52*frostEdge)*(.41+.59*border);
`;
// With MSAA a thin leaf can cover a sample but miss the pixel centre.
// Extrapolated colour or facing then produces HDR spikes that spread
// through the focus blur. Keep UV derivatives at the pixel centre.
function foliageSamples(source,chunk){
  return source.replace('varying vec3 world,upward;', 'centroid varying vec3 world,upward;')
    .replace('#include <'+chunk+'>',T.ShaderChunk[chunk].replaceAll('varying ', 'centroid varying '));
}
// The same gust reaches the bough, its leaves, and the flowers below.
function wind(source,spray){
  // Willow strands repeat their texture down the stem, past V = 0.
  const weight=spray?'(.43+.57*clamp(uv.y,0.,1.))':'smoothstep(.046,.696,abs(position.y))';
  return 'uniform float windTime,rain;\n'+source.replace('#include <project_vertex>',`
    float phase=dot(world.xz,vec2(.346,.178))-windTime*1.512;
    float sweep=sin(phase)+.327*sin(phase*1.743+world.y*1.257-windTime*.47);
    float flutter=sin(dot(world,vec3(1.681,2.41,.626))-windTime*3.881);
    float weight=${weight}*(.024+.016*rain);
    vec3 sway=vec3(sweep+.46*flutter,.197*flutter,.41*sweep-.14*flutter);
    world+=sway*weight;
    vec4 mvPosition=viewMatrix*vec4(world,1.);
    gl_Position=projectionMatrix*mvPosition;
  `);
}
const surfaces={
  // Physical sample brightness is removed separately from the town palette.
  // This keeps the hand-painted colours even on a grey slate or limestone map.
  deck:[.212,.55,.698],burl:[.212,1.16,.379],wood:[.27,1.06,.586],stone:[.064,.78,.91],paving:[.296,.95,.78],
  roof:[.27,1.07,.616],plaster:[.28,.78,.93],inner:[.064,.61,.93],
  lining:[.28,.29,.871],bark:[.153,1.18,.91],dressed:[.28,.894,.642]
};
function physical(name,tex,shared,exposed=false,opts={}){
  const [mid,amount,roughness]=surfaces[name]||[1,0,.78];
  const strength={deck:.854,lining:.209,bark:1.36,burl:.57,wood:.46,stone:.78,paving:.71,roof:.78,plaster:.42,inner:.5,dressed:.554}[name]||0;
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness,...tex,
    normalScale:new T.Vector2(strength,strength),...opts});
  const positions=()=>shared.lampPositions?shared.lampPositions.value.length/4:0;
  m.customProgramCacheKey=()=>'aeternum/'+name+'/'+shared.tileWidth.value+'/'+positions();
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,shared);
    s.vertexShader=`varying vec3 world,upward;
    varying vec2 faceUV;
    `+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      faceUV=uv;
      ${name==='deck'?deckUV:''}
      vec4 sitePoint=vec4(position,1.);
      #ifdef USE_INSTANCING
        sitePoint=instanceMatrix*sitePoint;
        ${name==='roof'?'faceUV.x+=256.;':''}
      #endif
      world=(modelMatrix*sitePoint).xyz;
      ${name==='dressed'?`
        // Setts are the only dressed stone with the whole-tile UV offset.
        // Let them settle into the mortar before the block leaves view.
        if(uv.x>120.){
          vMapUv=vec2(uv.x,.94*world.z);
          vNormalMapUv=vMapUv;
          float end=min(33.,18.*projectionMatrix[1][1]);
          transformed.y-=.024/length(modelMatrix[1].xyz)*smoothstep(end*.68,end*.95,distance(cameraPosition,world));
        }`:''}
      upward=inverseTransformDirection(transformedNormal,viewMatrix);
    `);
    if(name==='costume')s.vertexShader=s.vertexShader.replace('#include <skinning_vertex>',`#include <skinning_vertex>
      #ifdef USE_SKINNING
        world=(modelMatrix*vec4(transformed,1.)).xyz;
      #endif`);
    if(name==='plaster')s.vertexShader=readExposure(s.vertexShader);
    let fragment=library+lightField(positions())+'\nvarying vec2 faceUV;\n'+s.fragmentShader;
    if(name==='leaf'||name==='spray'){
      s.vertexShader=wind(foliageSamples(s.vertexShader,'color_pars_vertex'),name==='spray');
      fragment=foliageSamples(fragment,'color_pars_fragment');
    }
    if(name==='weave')fragment=embroider(fragment);
    else if(tex?.map&&name!=='spray')fragment=fragment.replace('#include <map_fragment>',`
      vec3 sampleColor=texture2D(map,vMapUv).rgb;
      float relief=dot(sampleColor,vec3(.29,.58,.13))/${mid};
      float detail=mix(1.,clamp(relief,.21,2.),${amount});
      diffuseColor.rgb*=vec3(detail)*mix(vec3(1.),sampleColor/max(.005,dot(sampleColor,vec3(.29,.58,.13))),.105);
    `);
    if(tex?.roughnessMap)fragment=fragment.replace('#include <roughnessmap_fragment>',`
      vec2 arm=texture2D(roughnessMap,vRoughnessMapUv).rg;
      diffuseColor.rgb*=.49+.51*arm.r;
      float roughnessFactor=roughness*(.52+.58*arm.g);
    `);
    if(name==='terrain')fragment=alpine(fragment);
    if(name==='socket')fragment=fragment.replace('#include <color_fragment>',`
      int socketIndex=int(vColor.r+.5);
      vec4 src=texelFetch(townLight,ivec2(socketIndex,0),0);
      vec4 bulb=texelFetch(townLight,ivec2(socketIndex,1),0);
      vec3 ray=normalize(world-cameraPosition);
      vec3 q=(world-src.xyz)/max(.16,.049*(src.w-.68));
      float wick=length((q-dot(ray,q)*ray)*vec3(1.,.72,1.));
      float body=exp(-1.36*wick*wick);
      diffuseColor.rgb=vec3(.116,.109,.075);
      totalEmissiveRadiance=(vec3(1.97,.617,.113)+vec3(8.5,4.88,1.51)*body)*bulb.a;
    `);
    if(name==='dressed'){
      fragment='uniform sampler2D grassMap,cliffMap,cliffNormal;\n'+fragment.replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        // Coarse minerals cut across the fine lime grain on thresholds,
        // stair treads and coping. Use the same tangents as the bevels.
        vec2 chipUV=mat2(2.37,-1.33,1.33,2.37)*vMapUv;
        float closeStone=(1.-smoothstep(11.,33.,distance(cameraPosition,world)))*(1.-dust);
        float slab=1.-step(120.,faceUV.x);
        float patina=clamp(dot(texture2D(cliffMap,chipUV).rgb,vec3(1.32,3.138,1.93)),.14,1.81)-1.;
        vec2 grainN=texture2D(cliffNormal,chipUV).rg*2.-1.;
        grainN=mat2(.872,.489,-.489,.872)*grainN;
        float pitted=mix(1.-smoothstep(.613,.974,faceUV.y),1.,slab);
        float pits=1.-smoothstep(-.79,-.337,patina);
        normal=normalize(normal+tbn*vec3(grainN,0.)*closeStone*(.117+.242*pitted+.181*pits));
        float vein=patina*(.217+.217*pitted)-pits*(.087+.268*pitted);
        diffuseColor.rgb*=1.+vein*closeStone*vec3(.88,.982,1.074);
      `);
    }
    fragment=contact(rainFilm(shadowReceivers(fragment,name),name),name);
    if(name==='spray'||name==='leaf')fragment=fragment.replace('#include <normal_fragment_maps>',
      '#include <normal_fragment_maps>\n if(!gl_FrontFacing) normal=-normal;');
    const snowTint=exposed?`
      float dust=smoothstep(.06,.81,max(uSnow,looseDust)*(upward.y+.1*sin(world.x*3.)*cos(world.z*3.8)+.08))*smoothstep(.04,.27,upward.y);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.776,.88,1.),dust);
      roughnessFactor=mix(roughnessFactor,.97,dust);
      float damp=rain*smoothstep(.06,.75,upward.y);
      roughnessFactor=mix(roughnessFactor,.174,damp);
      diffuseColor.rgb*=1.-damp*.22;
    `:'';
    fragment=fragment.replace('#include <normal_fragment_begin>',snowTint+(name==='deck'?deckFinish:'')+'\n#include <normal_fragment_begin>');
    const extras={
      deck:deckCrease,terrain:rockLight,
      pane:windows,
      paving:`
        float farRoad=smoothstep(14.,27.,distance(cameraPosition,world));
        outgoingLight*=.181+.546*farRoad;`,
      bark:`
        float knot=sin(faceUV.x*29.+3.*sin(faceUV.y*13.));
        float stria=sin(171.*faceUV.x+1.39*knot+5.*sin(faceUV.y*4.));
        float furrow=smoothstep(.33,.87,stria)*(.39+.32*knot);
        vec3 groove=texture2D(map,vMapUv*vec2(2.391,2.72)+vec2(.81,-.52)).rgb;
        float grain=clamp(dot(groove,vec3(2.,3.5,.9)),.24,1.69);
        outgoingLight*=(.934-.376*furrow)*mix(.49,1.295,grain*.735);
        float lichen=smoothstep(.53,.91,sin(19.*faceUV.x+faceUV.y*11.+knot*.43)*.44+grain*.44);
        outgoingLight=mix(outgoingLight,outgoingLight*vec3(.64,1.56,.576),lichen*.64);`,
      spray:`float rim=pow(max(dot(normalize(world-cameraPosition),sunDir),0.),2.);
        float upper=smoothstep(-.47,.93,upward.y);
        outgoingLight*=.63+.35*upper;
        outgoingLight+=diffuseColor.rgb*(.037+(.17+upper*.215+rim*.81)*smoothstep(.04,.55,day))
          *vec3(1.15,1.,.661);
        float curl=pow(max(.0,dot(upward,sunDir)),2.72)*smoothstep(.13,.463,day);
        outgoingLight+=diffuseColor.rgb*vec3(2.68,1.019,.223)*curl*(.65+rim);
        float edge=1.-clamp(dot(normalize(vViewPosition),normal),.0,1.);
        float glow=pow(edge,2.)*smoothstep(.01,.75,dot(upward,sunDir));
        outgoingLight+=diffuseColor.rgb*vec3(1.582,.913,.093)*glow*min(day*2.16,1.);`,
      leaf:`float backlight=pow(max(dot(normalize(world-cameraPosition),sunDir),0.),4.);
        outgoingLight+=diffuseColor.rgb*(.10+day*(.18+.6*backlight));`,
    };
    if(!['pane','socket','spray'].includes(name)){
      fragment=fragment.replace('#include <lights_fragment_end>',`
        ${illuminateStreet(shared.tileWidth.value)}
        #include <lights_fragment_end>
      `);
    }
    if(name==='costume')fragment=stitchShader(s,fragment);
    if(name==='sails')fragment=sailcloth(s,fragment);
    if(['terrain','stone','wood','dressed'].includes(name))fragment=tideMark(s,fragment,shared);
    if(name==='terrain')fragment=wetTerrain(fragment);
    fragment=filterEnvironment(fragment);
    if(tex?.map&&tex.normalMap&&name!=='terrain')fragment=sharedMapUV(fragment);
    s.fragmentShader=fragment.replace('#include <opaque_fragment>',`
      ${extras[name]||''}
      #include <opaque_fragment>
    `);
  };
  return m;
}

export function palette(renderer,{baking=false}={}){
  const {maps,load,upload}=surfaceMaps(baking);
  const sky=baking?{}:sunlight(load);
  const wood=maps('walnut'),stone=maps('masonry'),paving=maps('cobbles'),roof=maps('slate');
  const plaster=maps('lime',false),cliff=maps('cliff',false),grass=maps('grass',false),burl=maps('burl');
  const shared={textiles:{value:null},streetLens:{value:new T.Vector4()},openSky:{value:0},dayShadow:{value:null},...sky,...reflectionData(),townProbe:{value:null},skyEnergy:{value:new T.Color()},solarEnergy:{value:new T.Color()},
    sunDepth:{value:null},day:{value:1},rain:{value:0},fairy:{value:0},looseDust:{value:0},uSnow:snow,sunDir:{value:new V()},
    cliffMap:{value:cliff.map},cliffNormal:{value:cliff.normalMap},
    grassMap:{value:grass.map},grassNormal:{value:grass.normalMap}};
  const windows=createWindows(shared),plants=nursery(),tiles=pantiles();
  const art={upload,skiff,wetPavement,villagers,snowstorm,brassFoot,deskGlobe,reflectionProbes,compose:compositor(renderer,shared),walkingLens:walkingLens(shared),illuminate:lightRig(shared,renderer.capabilities?.maxTextureSize),...lakeFinish(shared,null),
    patterns(plan){
      if(baking)return;
      shared.textiles.value=textiles(plan.weave);
      shared.liquid.waveMap.value=waveAtlas(plan.waves);
    },
    footshade:footshade(),stool,table,cup,posy,paneling,shelf,mill,pot,books,writingDesk,readingLight:(b,p)=>readingLight(b,p,shared),joinKeep,turret,towerWindows,niche,portal,belfry,scrollwork,stand,fountain:(parent,center)=>fountain(parent,center,shared),
    ...lampsForTown(shared,renderer.capabilities?.maxFragmentUniforms),shared,doves,house:artHome,registerWindow:windows.register,
    installWindows(parent){art.nearWindows=windows.install(parent);},
    plants,crag,project,pave,dial,standard,compartment,livery,chassis,drive,enamel,localRain,regulators,tile:tiles.register,
    installPlants(parent,sample){
      borders(parent,sample,plants.verge);
      art.nearPlants=plants.install(parent);
      art.nearRoofs=tiles.install(parent);
    },
    paintHouse,leafCloud,trunk,needleSprays,saplings,roomLights,vapour,garden,shutters,board,mooring,floorboard,shopTrim,gateIron};
  shared.preparePass=art.compose.include;
  const make=(name,texture,sky,opts)=>physical(name,texture,shared,sky,opts);
  return {art,room:windows.room,glaze:windows.glaze,burl:make('burl',burl),deck:make('deck',burl,true),wood:make('wood',wood),stone:make('stone',stone,true),paving:make('paving',paving,true),
    dressed:make('dressed',plaster,true),lining:make('lining',plaster),
    inner:make('inner',stone),roof:make('roof',roof,true),plaster:make('plaster',plaster),
    costume:make('costume'),sails:make('sails',null,false,{side:T.DoubleSide,roughness:.94}),
    weave:make('weave',{map:samplers()},false,{roughness:.916}),print:make('print'),
    plain:make('plain'),outdoor:make('outdoor',null,true),terrain:make('terrain',null,true),
    brass:make('brass',null,false,{metalness:.826,roughness:.251}),
    porcelain:make('porcelain',null,false,{roughness:.205}),
    socket:make('socket',null,false,{roughness:.196}),pane:make('pane',null,false,{roughness:.18}),lit:new T.MeshBasicMaterial({vertexColors:true}),
    bark:make('bark',cliff),
    fir:make('spray',{map:needles()},true,{side:T.DoubleSide,roughness:.977,alphaTest:.319}),
    spray:make('spray',{map:sprigMap()},true,{side:T.DoubleSide,roughness:.84,alphaTest:.435,alphaToCoverage:true}),
    leaf:make('leaf',null,true,{side:T.DoubleSide,roughness:.91})};
}
