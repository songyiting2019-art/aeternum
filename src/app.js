import {stageShapes} from './runtime/shape-instances.js';
import {mapBoxes} from './look/box-map.js';
import {cullInstances} from './runtime/visibility.js';
import {shareShadowDepth} from './runtime/shadow-filter.js';
import {bindPrograms} from './runtime/programs.js';
import {releaseScratch} from './runtime/mesh-buffer.js';
import {takePlan,finishLoading,buildInSteps} from './prepare.js';
import {detailLayer,distantAreas,levelFor} from './batch-areas.js';
import {T,smooth,painted,assemble,buildNow} from './atelier.js';
import {globe} from './globe.js';
import {valley} from './valley.js';
import {planValley} from './valley-plan.js';
import {castle,castleBridge} from './castle.js';
import {advanceTrain} from './rail-line.js';
import {town} from './town.js';
import {water} from './water.js';
import {controls} from './walk.js';
import {sailboat} from './sailing.js';
import {frameMiniature,orbSize} from './framing.js';
import {tableLift,carriageHeight} from './reveal.js';
import {movement} from './movement.js';
import {updateWatch,watchLength} from './nightwatch.js';
import {precipitationCover} from './shelter.js';
import {desk,paintedOrbY} from './layout.js';

const canvas=document.querySelector('#view'), status=document.querySelector('#status');

// Only the original painted study uses a sprite. The finished study
// renders the actual mounted glass via deskGlobe.
function paintedMiniature(renderer,scene,globeView){
  const target=new T.WebGLRenderTarget(512,512);
  target.texture.colorSpace=T.SRGBColorSpace;
  const outside=new T.PerspectiveCamera(40,1,32,1100);
  const sphere=new T.Sprite(new T.SpriteMaterial({
    map:target.texture,transparent:true,depthWrite:false,fog:false
  }));
  sphere.position.set(desk.x,paintedOrbY,desk.z);sphere.scale.setScalar(orbSize);
  sphere.renderOrder=99;scene.add(sphere);
  const curtain=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    transparent:true,depthTest:false,depthWrite:false,uniforms:{fade:{value:0}},
    vertexShader:'varying vec2 st; void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`varying vec2 st; uniform float fade;
      void main(){
        float r=distance(st,vec2(.48,.56));
        vec3 c=mix(vec3(.165,.29,.35),vec3(.023,.062,.098),smoothstep(0.,.65,r));
        gl_FragColor=vec4(c,fade);
      }`
  }));
  curtain.frustumCulled=false;curtain.renderOrder=98;scene.add(curtain);
  let tick=0;
  return ({x,z,travel,loop,reveal},updateReflection,force)=>{
    const height=carriageHeight(reveal);
    const close=height>0&&travel===1&&z<-29&&Math.abs(x-desk.x)<9;
    curtain.visible=loop>.54;
    curtain.material.uniforms.fade.value=smooth(.54,.97,loop);
    if(!close){sphere.visible=false;tick=0;return;}
    if(tick++%5===0||loop>.3||force){
      sphere.visible=false;curtain.visible=false;globeView.view(0);
      frameMiniature(outside,x,z,loop);
      updateReflection(outside);
      renderer.setRenderTarget(target);renderer.render(scene,outside);renderer.setRenderTarget(null);
      globeView.view(travel);curtain.visible=loop>.54;
    }
    sphere.position.y=paintedOrbY-1.43*(1-height);
    sphere.visible=true;
  };
}
const query=new URLSearchParams(location.search);
function* buildWorld(renderer,materials,survey,plan,camera,dials,state){
  const scene=new T.Scene(),world=new T.Group();scene.add(world);
  const globeView=globe(scene,world,{cover:precipitationCover(),
    evening:state=>.198*smooth(0,watchLength,state.evening)});
  const buildings=new T.Group();world.add(buildings);
  // Camera motion never moves these three root transforms. Animated
  // descendants still update independently in each render pass.
  scene.matrixAutoUpdate=world.matrixAutoUpdate=buildings.matrixAutoUpdate=false;
  const unbuilt=survey?new T.Group():null;
  if(unbuilt)world.add(unbuilt);
  yield;
  // Bridge, keep and study have their own foundations. Build them while
  // the worker computes the terrain, then join before placing trees or boats.
  castleBridge(world);
  yield;
  const house=yield* castle(buildings);
  yield;
  if(materials.art)yield* materials.art.upload(renderer,false);
  if(plan?.then)yield plan.then(value=>{plan=value;});
  plan??=planValley(!!materials.art);
  materials.art?.patterns(plan);
  const groundAt=valley(world,buildings,unbuilt,plan);
  state.boat??=sailboat(groundAt,plan);
  yield;
  const city=yield* town(world,buildings,groundAt,plan);
  yield;
  if(materials.art)yield* materials.art.upload(renderer,false);
  const reflect=water(world,state);
  yield;
  const updateStreet=materials.art?.lights(world);
  const people=materials.art?.villagers(renderer,world,materials.art.shared,materials.art.sockets);
  yield;
  const shake=materials.art?.snowstorm(world,materials);
  const updateInterior=materials.art?.roomLights(scene);
  const probes=materials.art?.reflectionProbes(renderer,scene,globeView,materials.art.shared);
  const wet=materials.art?.wetPavement(renderer,scene,materials.art.shared);
  const rain=materials.art?.localRain(world,materials.art.shared);
  const lift=tableLift(house.interior);
  const glass=materials.art?.deskGlobe(renderer,scene,globeView,probes,materials.art,house.interior,dials);
  const miniature=glass?null:paintedMiniature(renderer,scene,globeView);
  const toggle=document.querySelector('#layers');
  function showTown(show){
    buildings.visible=show;unbuilt.visible=!show;
    toggle.textContent=show?'只看地形和铁路':'放上房子和树林';
    toggle.setAttribute('aria-pressed',String(show));
    globeView.invalidate();
  }
  if(survey){
    showTown(false);toggle.hidden=false;
    toggle.onclick=()=>showTown(!buildings.visible);
  }
  if(materials.art){
    yield;
    releaseScratch();
    const batches=[],finishBatches=[];
    scene.traverse(o=>{if(o.geometry?.userData.shapes)batches.push(o);});
    for(const mesh of batches){
      finishBatches.push(stageShapes(mesh,mapBoxes(mesh.material===materials.wood),levelFor));
      yield;
    }
    shareShadowDepth(scene,materials.art.shared.sunDepth);
    yield* materials.art.upload(renderer,false);
    materials.art.compose.prepare(scene,camera);
    yield;
    // Link shaders while the CPU works. Survey the original world-space
    // vertices before packing them. None of these meshes are drawn yet.
    yield* shake.prepare();
    for(const finish of finishBatches){
      finish();
      yield;
    }
    cullInstances(scene,distantAreas(scene));
    yield* materials.art.upload(renderer);
    yield* bindPrograms(renderer);
  }
  return (camera,view,state,t,dt,switched)=>{
    const {travel,opening,x,z}=view;
    if(survey&&travel>0&&!buildings.visible)showTown(true);
    if(wet){
      materials.art.shared.pondStrength.value=0;
      materials.art.shared.puddle.value=null;
    }
    const light=globeView.update(t,dt,travel,state,switched);
    const study=travel>.7&&z<-10&&z>-46&&Math.abs(x-desk.x)<10&&!state.riding;
    if(!probes)house(t,opening,study);
    rain?.(t,view,state.climate);
    city(t,state,x,z,travel>.75,view.arriving,view.preparing);
    const motion=lift(view,shake?.(state,t,dt));
    const flame=people?.(state,t,camera,travel);
    updateStreet?.(state,t,flame);
    materials.art?.walkingLens(camera,view,dt,switched);
    if(probes){
      probes.update(state,dt,travel,library=>{
        house(t,opening,library);
        updateInterior(state,library);
      },wet.pending(t));
      probes.use(study);
      house(t,opening,study);
      updateInterior(state,study);
    }
    materials.art?.nearWindows(camera);
    materials.art?.nearPlants(camera);
    materials.art?.nearPavers(camera,view);
    materials.art?.nearRoofs(camera);
    const rainfall=materials.art?.shared.rain.value??Number(state.climate===1);
    const updateReflection=eye=>reflect(t,light,rainfall,renderer,scene,eye,globeView.enclosure,switched);
    if(glass&&lift.concealed){
      // The room still uses its regular probes and candlelight. There is
      // no town reflection pass or invisible dial to pick at the doorway.
      if(z>-31)wet(camera,view,t);
      dials.hide();materials.art.compose(scene,camera,travel);
    }else if(glass){
      glass(camera,view,updateReflection,library=>{
        house(t,opening,library);
        updateInterior(state,library);
      },motion,()=>wet(camera,view,t));
    }else{
      if(travel!==1||z>=-29)updateReflection(camera);
      miniature(view,updateReflection,switched);
      renderer.render(scene,camera);
    }
  };
}
async function init(){
  const survey=query.get('view')==='base';
  const detailed=!survey&&query.get('look')!=='painted';
  // The final pass is a single fullscreen quad. The HDR scene and glass
  // already resolve their own MSAA. Only the direct painted view needs it here.
  const antialias=!detailed||query.get('compare')==='1';
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias,powerPreference:'high-performance'});
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  // Query device limits before any shader work is in flight.
  renderer.capabilities.getMaxAnisotropy();
  const camera=new T.PerspectiveCamera(40,1,.09,1100);
  const state={shakes:0,evening:0,phase:0,climate:0,lamps:false,wound:true,track:32,atStation:-1,dwell:0,door:0,flight:20};
  if(detailed)camera.layers.enable(detailLayer);
  let width,height,ratio;
  function fit(){
    const w=innerWidth,h=innerHeight;
    const scale=Math.min(devicePixelRatio,2,Math.sqrt(2150000/(w*h)));
    if(width===w&&height===h&&ratio===scale)return;
    width=w;height=h;ratio=scale;
    renderer.setDrawingBufferSize(w,h,scale);
    camera.aspect=w/h;camera.updateProjectionMatrix();
  }
  fit();
  const dials=movement(state);
  const make=(m,plan)=>buildWorld(renderer,m,survey,plan,camera,dials,state);
  function comparison(){
    const materials=painted();
    return assemble(materials,()=>buildNow(make(materials)));
  }
  let film=null;
  if(detailed){
    const {palette}=await import('./look/materials.js');
    const plan=takePlan();
    const finish=palette(renderer);
    const stages=make(finish,plan);
    const next=()=>stages.next();
    film=await buildInSteps(()=>assemble(finish,next));
  }
  let original=detailed?null:comparison(),draw=film||original,switched=true;
  if(detailed)document.body.classList.add('film');
  const journey=controls(canvas,camera,state,dials);
  if(detailed&&query.get('compare')==='1'){
    const compare=document.createElement('button');
    compare.id='compare';compare.textContent='看基础材质';
    document.querySelector('main').append(compare);
    compare.onclick=()=>{
      // Both looks use the same clock, camera, switches and path. Allocate
      // the painted scene only if the visitor requests a comparison.
      if(!original)original=comparison();
      draw=draw===film?original:film;
      switched=true;
      compare.textContent=draw===film?'看基础材质':'看完整材质';
      document.body.classList.toggle('film',draw===film);
      journey.labels();
    };
  }
  function resize(){
    fit();
    journey.resize(width,height);
  }
  addEventListener('resize',resize);resize();
  canvas.addEventListener('webglcontextlost',ev=>{
    ev.preventDefault();status.textContent='画面暂时中断，正在恢复…';
  });
  canvas.addEventListener('webglcontextrestored',()=>location.reload());
  let last=performance.now(),t=0;
  function render(now){
    const dt=Math.min(.085,Math.max(0,(now-last)*.001));last=now;t+=dt;
    dials.tick(dt);
    updateWatch(state,dt);
    advanceTrain(state,dt);
    const view=journey.update(dt,t);
    state.flight=Math.min(20,state.flight+dt);
    draw(camera,view,state,t,dt,switched);
    switched=false;
    requestAnimationFrame(render);
  }
  render(last);finishLoading();
}
init().catch(err=>{
  finishLoading(err);
  console.error(err);
});
