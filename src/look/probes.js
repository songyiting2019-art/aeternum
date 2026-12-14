import {T} from '../atelier.js';
import {desk,street,streetY} from '../layout.js';
import {patrol} from '../nightwatch.js';

// Shoot the street from the workshop crossing and the library from the
// centre of the desk globe. No probe can sample the target it writes.
export function reflectionProbes(renderer,scene,globeView,shared){
  const hdr=renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float');
  const pmrem=hdr?new T.PMREMGenerator(renderer):null;
  const side=matchMedia('(pointer:fine)').matches?256:128;
  const target=()=>new T.WebGLCubeRenderTarget(side,{
    type:hdr?T.HalfFloatType:T.UnsignedByteType,generateMipmaps:true,
    minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter
  });
  function make(x,y,z){
    const cube=target(),lens=new T.CubeCamera(.046,310,cube);
    lens.position.set(x,y,z);
    // Initialize a filtered map before the first capture: the shadow pass,
    // probe and regular eye can all use the same compiled Standard shader.
    cube.clear(renderer,true,true,true);
    const filtered=pmrem?.fromCubemap(cube.texture);
    for(const face of lens.children)face.userData.reflection=true;
    return {cube,lens,filtered,live:{value:cube.texture},code:'',next:''};
  }
  const town=make(street,streetY(39)+2.76,39.6);
  const room=make(desk.x,desk.y,desk.z);
  // Never leave a frozen person, flake or moving pool of light in a pane.
  const transient=[scene.getObjectByName('townsfolk'),scene.getObjectByName('plaza flock'),
    scene.getObjectByName('loose snow'),globeView.weather];
  let spare,job=null,index=0,skyAge=0,shopAge=0;
  let sinceCapture=0;
  function use(indoor){
    const probe=indoor?room:town;
    scene.environment=probe.filtered?.texture??null;
    scene.environmentIntensity=indoor?.807:.751;
    shared.townProbe.value=probe.live.value;
  }
  function capture(probe,initial,switchRoom){
    switchRoom(probe===room);
    shared.townProbe.value=null;
    scene.environmentIntensity=0;
    if(initial){
      probe.lens.update(renderer,scene);
      if(pmrem)pmrem.fromCubemap(probe.cube.texture,probe.filtered);
      probe.code=probe.next;
      return;
    }
    // Update just one face per frame into a spare cube. The original
    // six views remain intact until even the roughness levels are ready.
    if(!spare)spare=target();
    const previous=renderer.getRenderTarget();
    renderer.setRenderTarget(spare,index);
    spare.texture.generateMipmaps=index===5;
    renderer.render(scene,probe.lens.children[index++]);
    renderer.setRenderTarget(previous);
  }
  function update(state,dt,travel,switchRoom,mirrorDue=false){
    // The room and polished metal also see the last light fade.
    const dusk=state.phase===1?Math.round(shared.day.value*18):0;
    const sky=state.phase+'/'+state.climate+'/'+dusk;
    let count=0;
    if(state.phase===1)while(count<patrol.length&&state.evening>=patrol[count].ignite+.36)count++;
    const streetCode=sky+'/'+Number(state.lamps)+'/'+count;
    if(room.next!==sky){room.next=sky;skyAge=0;job=null;}
    if(town.next!==streetCode){town.next=streetCode;shopAge=0;if(job===town)job=null;}
    skyAge+=dt;shopAge+=dt;sinceCapture+=dt;
    const initial=!town.code;
    if(!initial&&!job){
      if(skyAge<1.11)return;
      if(room.code!==room.next)job=room;
      else if(town.code!==town.next&&shopAge>.116)job=town;
      else return;
      index=0;
    }
    // Leave a frame between cube faces at 60 Hz. An active wet mirror
    // gets priority, but cannot starve the cube on a slower display.
    if(!initial&&sinceCapture<(mirrorDue?.049:.025))return;
    sinceCapture=0;
    if(job&&index===6){
      if(pmrem)pmrem.fromCubemap(spare.texture,job.filtered);
      const old=job.cube;
      job.cube=job.lens.renderTarget=spare;
      job.live.value=spare.texture;
      job.code=job.next;
      job=null;spare=old;
      return;
    }
    const visible=transient.map(o=>o.visible);
    const hand=shared.movingLight.value.w,shade=shared.walkerWeight.value,cloud=shared.openSky.value;
    transient.forEach(o=>o.visible=false);
    shared.movingLight.value.w=shared.walkerWeight.value=shared.openSky.value=0;
    globeView.view(1);
    if(initial){
      capture(town,true,switchRoom);
      capture(room,true,switchRoom);
    }else capture(job,false,switchRoom);
    switchRoom(false);
    use(false);
    globeView.view(travel);
    transient.forEach((o,i)=>o.visible=visible[i]);
    shared.movingLight.value.w=hand;
    shared.walkerWeight.value=shade;
    shared.openSky.value=cloud;
  }
  use(false);
  return {use,update,room:room.live};
}
