import {T,V,PI,smooth} from '../atelier.js';
import {desk,centerY,miniScale,tableView,shellRadius,keep} from '../layout.js';
import {desktopLayer,keepLayer} from '../batch-areas.js';
import {home} from '../framing.js';
import {cutGlass} from './crystal.js';

// Keep the walnut foot and the dial register on the desk. Only the
// glass turns in its seat. Looking down still reveals the back of town.
const up=new V(0,1,0),centre=new V(0,centerY,0),anchor=new V(desk.x,desk.y,desk.z);
export function deskGlobe(renderer,scene,globe,probes,art,library,dials){
  const {enclosure,sky}=globe;
  const rocking=new T.Quaternion(),angles=new T.Euler();
  const hdr=renderer.extensions.has('EXT_color_buffer_float');
  const target=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1),
    type:hdr?T.HalfFloatType:T.UnsignedByteType,samples:4});
  const ball=new T.Group();
  enclosure.add(ball);
  const setGlass=cutGlass(ball,probes.room,target,art.shared);
  // A desk shot looks into solid bookcases. The lake and all mountains
  // already appear through the lens. Don't draw the valley behind the wall.
  const include=o=>o.layers.enable(desktopLayer);
  library.parent.traverse(o=>o.layers.enable(keepLayer));
  library.traverse(include);enclosure.traverse(include);include(sky);
  scene.traverse(o=>{if(o.isLight)include(o);});
  const eye=new T.PerspectiveCamera(),town=new T.PerspectiveCamera();
  const frustum=new T.Frustum(),clip=new T.Matrix4();
  const bounds=new T.Sphere(anchor,.866);
  function inFrame(camera){
    camera.updateMatrixWorld();
    clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    return frustum.setFromProjectionMatrix(clip).intersectsSphere(bounds);
  }
  // At the back of the room there are no openings to the valley.
  // Test the outermost rays so wide displays still see the front windows.
  function facingShelves(){
    if(eye.position.z>keep.z-14.07)return false;
    const m=eye.matrixWorld.elements,p=eye.projectionMatrix.elements;
    return m[10]>Math.abs(m[2]/p[0])+Math.abs(m[6]/p[5]);
  }
  // The back bookcases are solid down to the floor. Drop the external
  // masonry only if all four corner rays meet that rectangle or the
  // floor in front of it. Oblique views can still see the window bays.
  const ray=new V();
  function behindBooks(){
    const p=eye.position,dz=keep.z-22.38-p.z;
    if(dz>=0||p.z>keep.z-10.65||Math.abs(p.x-keep.x+10)>6.8||
       p.y<=keep.y+6.5||p.y>=keep.y+14.94)return false;
    for(let x=-1;x<=1;x+=2)for(let y=-1;y<=1;y+=2){
      ray.set(x,y,0).unproject(eye).sub(p);
      if(ray.z>=0)return false;
      const t=dz/ray.z;
      if(Math.abs(p.x+ray.x*t-keep.x+10)>6.8||p.y+ray.y*t>keep.y+12.65)return false;
    }
    return true;
  }
  const viewport=new T.Vector2(),spin=new T.Quaternion(),relative=new V(),inverse=new T.Quaternion();
  enclosure.scale.setScalar(miniScale);
  function place(camera,orbiting,motion,deskTurn=0){
    const heading=tableView.heading(camera.aspect);
    if(orbiting){
      const rel=relative.subVectors(camera.position,centre);
      const az=Math.atan2(rel.x,rel.z);
      // Keep the desktop response near centre. On narrow screens the
      // book needs more travel than the candle to come into view.
      const swing=Math.sin(deskTurn*PI/2);
      const extra=tableView.portrait(camera.aspect)*(swing>0?.16:.06);
      const glance=swing*(.221+extra*Math.abs(swing));
      spin.setFromAxisAngle(up,heading+glance-az);
      // Shake the snow with a short twist in the socket. Fade it away
      // on approach so the walk-in camera meets the same town bearing.
      const twist=motion?motion.roll*smooth(shellRadius*1.15,shellRadius*1.65,rel.length()):0;
      ball.rotation.y=glance-az-twist;
      eye.copy(camera,false);
      eye.position.copy(rel).applyQuaternion(spin).multiplyScalar(miniScale).add(anchor);
      eye.quaternion.premultiply(spin);
      eye.near=.018;eye.far=210;eye.updateProjectionMatrix();
      eye.updateMatrixWorld();
    }else{
      ball.rotation.y=-home.heading;
      eye.copy(camera,false);eye.updateMatrixWorld();
    }
    enclosure.quaternion.setFromAxisAngle(up,heading);
    enclosure.position.copy(anchor);
    if(motion&&!orbiting){
      enclosure.quaternion.premultiply(rocking.setFromEuler(angles.set(motion.pitch,0,motion.roll)));
      enclosure.position.add(motion.shift);
    }
    enclosure.position.sub(relative.copy(centre).applyQuaternion(enclosure.quaternion).multiplyScalar(miniScale));
    dials.display(eye,enclosure,globe.mount);
    enclosure.updateMatrixWorld();
    inverse.multiplyQuaternions(enclosure.quaternion,ball.quaternion).invert();
    town.position.subVectors(eye.position,enclosure.position).applyQuaternion(inverse).multiplyScalar(1/miniScale);
    return town.position.distanceTo(centre);
  }
  function frame(dist,orbiting,loop){
    renderer.getDrawingBufferSize(viewport);
    const proj=eye.projectionMatrix.elements[5];
    const ratio=dist>shellRadius?proj*shellRadius/Math.sqrt(dist*dist-shellRadius*shellRadius):Infinity;
    town.near=Math.max(.07,dist-shellRadius-6);
    town.far=Math.max(720,dist+326);
    if(ratio<1.15&&dist>shellRadius*1.31){
      // Off-axis views in the library use the complete sphere, not a crop
      // of the main viewport. Reuse a square target while turning the desk.
      const scale=orbiting||loop>.0?Math.min(1.,1.46*viewport.x/viewport.y):.637;
      const span=Math.max(512,Math.min(1440,Math.ceil(viewport.y*scale/64)*64));
      art.compose.lensSize(target,span,span,false);
      if(town.view?.enabled)town.clearViewOffset();
      town.aspect=1;
      town.fov=2*Math.atan(1.069*shellRadius/Math.sqrt(dist*dist-shellRadius*shellRadius))*180/PI;
      town.lookAt(centre);
    }else{
      // Looking through a small part of the shell needs full screen detail.
      art.compose.lensSize(target,viewport.x,viewport.y,true);
      town.quaternion.copy(eye.quaternion).premultiply(inverse);
      town.view=eye.view?{...eye.view}:null;
      town.aspect=eye.aspect;town.fov=eye.fov;
    }
    town.updateProjectionMatrix();
    town.updateMatrixWorld();
  }
  return (camera,view,reflection,interior,motion,wet)=>{
    const {travel,x,z,loop}=view;
    const close=!view.riding&&travel===1&&z<-27.3&&Math.abs(x-desk.x)<10&&camera.position.distanceTo(anchor)<18;
    const outside=travel<1&&camera.position.distanceTo(centre)>shellRadius*1.104;
    const hall=!view.riding&&travel>.7&&z<-10&&z>-46&&Math.abs(x-desk.x)<10;
    const glass=outside||close&&inFrame(camera);
    if(glass){
      const dist=place(camera,outside,motion,view.deskTurn);
      const entering=outside?1-smooth(shellRadius*1.107,shellRadius*1.815,dist):0;
      frame(dist,outside,loop);
      globe.view(entering*travel);
      interior(false);probes.use(false);
      reflection(town);
      sky.visible=entering>.002;
      sky.material.uniforms.skyStrength.value=entering;
      art.compose.lens(target,scene,town);
      sky.visible=true;
      sky.material.uniforms.skyStrength.value=1;
      globe.view(1);
      enclosure.visible=true;
      setGlass(town,entering);
      interior(true);
      probes.use(true);
      const focus=outside?smooth(1.46,2.19,dist*miniScale):loop?smooth(.06,.98,loop):0;
      if(outside||facingShelves()){
        eye.layers.set(desktopLayer);
        if(!behindBooks())eye.layers.enable(keepLayer);
      }
      art.compose(scene,eye,1,{focus,distance:dist*miniScale,z:anchor.z});
      enclosure.visible=false;
    }else{
      // The lens may hold a multisampled full-screen colour/depth pair.
      // Release it for the walk, never for a short turn beside the desk.
      // On the way back reserve it ahead of the first visible glass frame.
      if(travel===1&&!hall&&target.width>1)target.setSize(1,1);
      else if(travel>0&&travel<1&&view.arriving===false&&target.width===1){
        renderer.getDrawingBufferSize(viewport);
        art.compose.lensSize(target,viewport.x,viewport.y,true);
        renderer.initRenderTarget(target);
      }
      dials.hide();enclosure.visible=false;
      interior(hall);probes.use(hall);
      if(!hall)reflection(camera);
      if(!hall||z>-31)wet();
      art.compose(scene,camera,travel);
    }
  };
}
