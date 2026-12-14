import {T,V,smooth} from '../atelier.js';
import {street,streetY,ground} from '../layout.js';
import {altitude,zone} from '../paths.js';
import {bridgeGlaze,wetUniforms} from './bridge-glaze.js';
import {cutMirror} from '../mirror-plane.js';

// The flood plane follows the run of the pavement. Its render contains
// the actual facades, lanterns and walkers, with everything underneath
// clipped. At steps, walls and sharp changes of grade, fade to the probe.
export function reflectionData(){
  return {puddle:{value:null},wetPlane:{value:new T.Vector4()},
    wetProjection:{value:new T.Matrix4()},rippleTime:{value:0},pondStrength:{value:0}};
}

export function wetPavement(renderer,scene,shared){
  const mirror=new T.PerspectiveCamera();
  mirror.userData.reflection=true;
  const N=new V(),direction=new V(),at=new V(),origin=new V(),dims=new T.Vector2();
  const cut=new T.Plane();
  const hdr=renderer.extensions.has('EXT_color_buffer_float');
  const surface=new T.WebGLRenderTarget(1,1,{type:hdr?T.HalfFloatType:T.UnsignedByteType,
    minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true});
  let last=-1,lastZone=null;
  const due=time=>time-last>.043||last<0;
  const draw=(eye,view,time)=>{
    shared.puddle.value=null;shared.pondStrength.value=0;
    const {x,z,travel}=view;
    const rain=shared.rain.value;
    if(rain<.015||travel<.998||view.riding||view.house||eye.position.distanceToSquared(at.set(x,eye.position.y,z))>4)return;
    const here=zone(x,z);
    if(['study','cafe','clock','lookout','steps'].includes(here))return;
    const strength=smooth(.012,.86,rain);
    if(due(time)||lastZone!==here){
      renderer.getDrawingBufferSize(dims);
      const ratio=Math.min(.65,872/Math.max(dims.x,dims.y));
      surface.setSize(Math.round(dims.x*ratio),Math.round(dims.y*ratio));
      eye.getWorldDirection(direction);
      const fx=x+direction.x*3.57,fz=z+direction.z*3.57;
      if(here==='bridge'&&Math.min(z,fz)<0){
        // The uphill plane ends at the flat landing, in both directions.
        N.set(0,1,.12).normalize();at.set(fx,12.281-.12*fz,fz);
      }else if(here==='gate'){
        N.set(0,1,0);at.set(x,15.157,z);
      }else if(Math.abs(fx-street)<5.12&&fz<55&&fz>5.01){
        const front=streetY(fz+3.32),back=streetY(fz-3.32);
        N.set(0,1,(back-front)/6.64).normalize();
        at.set(fx,(front+back)*.5+.007,fz);
      }else{
        const h=here==='quay'||here==='square'?ground:altitude(x,z);
        N.set(0,1,0);
        at.set(x,h+.017,z);
      }
      const bottom=-at.dot(N);
      const height=eye.position.dot(N)+bottom;
      if(height<.146)return;
      mirror.position.copy(eye.position).addScaledVector(N,-2*height);
      mirror.up.set(0,1,0).applyQuaternion(eye.quaternion).reflect(N);
      mirror.lookAt(origin.copy(direction).reflect(N).add(mirror.position));
      mirror.projectionMatrix.copy(eye.projectionMatrix);
      mirror.updateMatrixWorld();
      cut.set(N,bottom-.022);
      if(!cutMirror(mirror,cut))return;
      last=time;lastZone=here;
      shared.wetPlane.value.set(N.x,N.y,N.z,bottom);
      shared.wetProjection.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
      renderer.setRenderTarget(surface);renderer.render(scene,mirror);renderer.setRenderTarget(null);
    }
    shared.puddle.value=surface.texture;
    shared.rippleTime.value=time;
    shared.pondStrength.value=strength;
  };
  // Let a recent street reflection reserve the next frame it needs.
  // Stop reserving slots as soon as the visitor leaves the wet ground.
  draw.pending=time=>shared.rain.value>=.015&&last>=0&&time-last<.16&&due(time);
  return draw;
}

export function rainFilm(shader,kind){
  const tile=kind==='dressed';
  if(kind==='stone'||tile){
    shader=bridgeGlaze+shader.replace('#include <opaque_fragment>',
      'outgoingLight=rainGlaze(outgoingLight,world,upward,normal,day);\n#include <opaque_fragment>');
    if(!tile)return wetUniforms+shader;
  }
  if(!tile&&kind!=='paving'&&kind!=='wood'&&kind!=='deck')return shader;
  return wetUniforms+`
    float wetHash(vec2 q){
      vec3 v=fract(q.xyx*.1031);
      v+=dot(v,v.yzx+33.33);
      return fract((v.x+v.y)*v.z);
    }
  `+shader.replace('#include <aomap_fragment>',`
    #include <aomap_fragment>
    float gap=dot(wetPlane,vec4(world,1.));
    float local=pondStrength*(1.-smoothstep(.082,.589,abs(gap)))*smoothstep(.66,.953,upward.y);
    if(local>.001${tile?'&&!onBridge(world,upward)':''}){
      vec3 dirWet=normalize(world-cameraPosition);
      float fall=1.-clamp(-dot(dirWet,wetPlane.xyz),0.,1.);
      vec4 projected=wetProjection*vec4(world-gap*wetPlane.xyz,1.);
      vec2 uvWet=projected.xy/max(.02,projected.w)*.5+.5;
      vec2 edgeWet=min(uvWet,1.-uvWet);
      float blend=local*smoothstep(.004,.087,min(edgeWet.x,edgeWet.y));
      // Rounded crowns polish first, grit between setts stays rough.
      float polish=${tile?'mix(.55,smoothstep(.225,.85,faceUV.y),step(120.,faceUV.x))':'.507'};
      float pits=textureLod(map,world.xz*.162,1.69).g;
      float pool=smoothstep(.11,.43,pits+.146*polish);
      vec3 groundN=mat3(viewMatrix)*wetPlane.xyz;
      vec2 distort=(normal-groundN).xy*(.094-.066*pool);
      vec2 cell=world.xz*2.46;
      vec2 d=fract(cell)-.5;
      float t=fract(rippleTime*1.51+wetHash(floor(cell)));
      float drop=(length(d)-.418*t)*28.;
      float ripple=sin(drop*.949)*exp(-abs(drop)*.31)*(1.-t);
      uvWet+=distort+d*ripple*.081;
      float lod=clamp(3.33-.89*pool-1.34*polish+.174*length(world-cameraPosition),.76,4.06);
      vec3 reflectedStreet=textureLod(puddle,clamp(uvWet,.002,.998),lod).rgb;
      float f0=.032+.926*pow(fall,4.36);
      float film=blend*(.39+.61*pool)*(.38+.62*polish);
      reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,reflectedStreet*f0,film);
      reflectedLight.indirectDiffuse*=1.-film*f0;
      reflectedLight.directDiffuse*=1.-film*f0;
    }
  `);
}
