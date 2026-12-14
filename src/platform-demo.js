// 水晶球平台的最小场景：只用平台文件，球里没有山谷。
// 换一个世界时，从这里起步：把 placeholder() 换成你的场景。
import {T,TAU,painted,assemble,Batch,mat} from './atelier.js';
import {globe} from './globe.js';
import {movement,tracks} from './movement.js';
import {centerY} from './globe-size.js';

// A stand-in world: one round meadow and a few houses around a tower.
function placeholder(world){
  const b=new Batch();
  b.cyl(0,-1.5,0,150,150,3,0x7f9a63,mat.outdoor,96);
  for(let i=0;i<9;i++){
    const a=i*TAU/9,x=Math.sin(a)*42,z=Math.cos(a)*42;
    b.box(x,4,z,9,8,7,0xd8cbb4,mat.stone,[0,a,0]);
    b.box(x,9.5,z,10,3,8,0x8c4a3a,mat.roof,[0,a,0]);
  }
  b.cyl(0,14,0,6,7,28,0xcfc3ac,mat.stone,24);
  b.cyl(0,31,0,.2,7.5,8,0x5a6b7d,mat.roof,24);
  b.build(world);
}

const canvas=document.querySelector('#view');
const renderer=new T.WebGLRenderer({canvas,antialias:true});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
const camera=new T.PerspectiveCamera(40,1,.5,2000);
const state={phase:0,climate:0,evening:0};
const dials=movement(state);
const {scene,shell}=assemble(painted(),()=>{
  const scene=new T.Scene(),world=new T.Group();scene.add(world);
  const shell=globe(scene,world);
  placeholder(world);
  return {scene,shell};
});

// Outside: orbit the glass. Inside: stand on the meadow.
let travel=0,yaw=.1,switched=true;
function place(){
  if(travel){
    camera.position.set(Math.sin(yaw)*95,7,Math.cos(yaw)*95);
    camera.lookAt(0,16,0);
  }else{
    camera.position.set(Math.sin(yaw)*560,centerY+170,Math.cos(yaw)*560);
    camera.lookAt(0,centerY-20,0);
  }
}
let drag=null;
canvas.addEventListener('pointerdown',e=>{drag=e.clientX;canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener('pointermove',e=>{if(drag===null)return;yaw-=(e.clientX-drag)*.005;drag=e.clientX;});
canvas.addEventListener('pointerup',()=>{drag=null;});
const label=(id,i)=>{document.querySelector('#'+id).textContent=tracks[i].labels[state[tracks[i].key]];};
document.querySelector('#time').onclick=()=>{dials.set(0,state.phase+1);label('time',0);};
document.querySelector('#weather').onclick=()=>{dials.set(1,state.climate+1);label('weather',1);};
document.querySelector('#inside').onclick=e=>{
  travel=travel?0:1;switched=true;
  e.target.textContent=travel?'回到球外':'进入球内';
};

function fit(){
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.setSize(innerWidth,innerHeight,false);
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
}
addEventListener('resize',fit);fit();
let last=performance.now(),t=0;
function frame(now){
  const dt=Math.min(.085,Math.max(0,(now-last)*.001));last=now;t+=dt;
  dials.tick(dt);
  place();
  shell.update(t,dt,travel,state,switched);switched=false;
  renderer.render(scene,camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
