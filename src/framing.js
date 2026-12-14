import {V,PI,clamp,mix,smooth} from './atelier.js';
import {shops,street,desk,centerY,radius,keep,belfryY,miniScale,tableView} from './layout.js';
import {zone,altitude} from './paths.js';
import {homeById,homes,landmarks,addresses} from './addresses.js';
import {lookout} from './hillside.js';
import {junctions,stations} from './districts.js';
import {globeZoom} from './zoom.js';

export const shortest=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const walkingFov=aspect=>clamp(68+24*(1-aspect),65,86);
export const home={heading:.095,tilt:tableView.tilt,zoom:1};
export const dockEntry={x:street,z:69,yaw:0,pitch:.087};

// The point picked on the glass can be a roof or a doorway. The visitor
// starts outside, facing it. Keep the indoor addresses for walking in town.
export function globeLandings(){
  const square={x:21,z:49,yaw:0,pitch:.32};
  return [
    {...dockEntry,center:[street,3,65]},
    {x:street,z:43,yaw:-1.03,pitch:.11,center:[-50,shops[0].y+6,39]},
    {x:street,z:32,yaw:1.03,pitch:.11,center:[-29,shops[1].y+7,27]},
    {...square,center:[22,belfryY+15,25]},
    ...landmarks.map(p=>{
      const center=[p.x,altitude(p.x,p.z)+2.7,p.z];
      if(p.id==='tower')return {...square,center};
      const station=stations.find(s=>s.id===p.id);
      if(station){
        // Step back far enough to see the facade. At the east stop the
        // approach runs across the hillside before turning up the steps.
        const west=station.id==='westStation';
        const {x,z}=west?junctions.get('stationSteps'):station.at(-12.6,16.15);
        const ahead=west?p:station.at(0,13);
        return {x,z,yaw:Math.atan2(ahead.x-x,z-ahead.z),pitch:west?.34:.136,center};
      }
      return {...p,center};
    }),
    {...lookout,center:[lookout.x,lookout.y,lookout.z]},
    {x:street,z:-4,yaw:0,pitch:.23,center:[-42,keep.y+20,-37]}
  ];
}

const distance=558;
const frameRadius=1.084*radius/Math.sqrt(distance**2-radius**2);
function orbit(camera,heading,tilt,zoom,fov){
  camera.position.set(distance*Math.sin(heading)*Math.cos(tilt),
    centerY+distance*Math.sin(tilt),distance*Math.cos(heading)*Math.cos(tilt));
  camera.rotation.set(-tilt,heading,0,'YXZ');
  camera.fov=2*Math.atan(Math.tan(fov*PI/360)/zoom)*180/PI;
  camera.updateProjectionMatrix();
}
export function frameMiniature(camera,x,z,loop){
  // Looking from the side of the reading table reveals the side of the town.
  const offset=Math.atan2(x-desk.x,Math.max(.4,z-desk.z))*(1-smooth(0,.64,loop));
  orbit(camera,home.heading+offset,home.tilt,1,2*Math.atan(frameRadius)*180/PI);
}
export const orbSize=1.31;
export const orbCenter=new V(desk.x,desk.y,desk.z);

export function deskPose(aspect=innerWidth/innerHeight,height=innerHeight){
  const a=tableView.heading(aspect);
  const closest=2.29-.47*(1-smooth(396,640,height));
  const d=clamp(1.006/aspect,closest,3.9);
  return {x:desk.x+d*Math.sin(a),z:desk.z+d*Math.cos(a),yaw:-a,pitch:-Math.atan(.36/d)};
}
export function startingPose(id){
  const placesToView={
    ...Object.fromEntries([...landmarks,...homes.map(h=>h.goal)].map(p=>[p.id,p])),
    westSteps:{...stations[1].at(0,18),yaw:-stations[1].yaw,pitch:.37},
    eastSteps:{...stations[0].at(-9,16),yaw:.96-stations[0].yaw,pitch:.147},
    watch:{x:-41.37,z:59.85,yaw:-.378,pitch:-.103},
    willow:{x:-66.1,z:53.97,yaw:innerWidth<innerHeight?-2.59:-2.68,pitch:.141},
    square:{x:27.68,z:45.7,yaw:-1.12,pitch:innerHeight<500?-.166:-.108},
    // Same place as the end of the walk, before or after the reveal.
    compass:deskPose(),study:deskPose(),
    dock:dockEntry,
    // Each detail view starts on the normal walking surface.
    portrait:{x:-47.14,z:59.676,yaw:-.944,pitch:-.324},
    baker:innerWidth<1.3*innerHeight?{x:-42.97,z:39.28,yaw:-.844,pitch:-.287}:
      {x:-42.34,z:38.986,yaw:-1.58,pitch:innerHeight<500?-.229:-.32},
    satchel:{x:-48.94,z:58.46,yaw:2.135,pitch:innerWidth<innerHeight?-.497:-.613},
    jetty:{x:street+1.82,z:75,yaw:.665,pitch:-.907},
    skiff:{x:street-1.87,z:79,yaw:-1.173,pitch:innerWidth<innerHeight?-.123:-.319},
    minnows:{x:street+1.79,z:72.68,yaw:1.282,pitch:-.81},
    harbour:{x:street+1.6,z:72,yaw:innerWidth<innerHeight?1.254:1.438,pitch:-.075},
    stream:{x:.86,z:43.09,yaw:-.077,pitch:-.187},
    basin:{x:19.78,z:40.22,yaw:.759,pitch:innerHeight<500?-.382:-.252},
    spring:innerWidth<innerHeight?{x:20.2,z:44.2,yaw:.283,pitch:-.037}:
      innerHeight<500?{x:19.56,z:42.89,yaw:.463,pitch:.024}:{x:18.57,z:41.08,yaw:.839,pitch:-.018},
    glassSteps:{x:59.1,z:63.1,yaw:innerWidth<innerHeight?-.82:-.99,pitch:-.365},
    pierLight:{x:street+1.4,z:70.4,yaw:1.253,pitch:-.316},
    plumSmoke:{x:-107.08,z:29.72,yaw:2.89,pitch:.135},
    street:{x:street+1.15,z:51.25,yaw:innerWidth<innerHeight?-.276:-.354,pitch:.157},
    terrace:{x:street,z:16.4,yaw:-1.21,pitch:.135},
    alley:{x:street-.74,z:18.43,yaw:-1.57,pitch:.125},
    front:{x:street+.9,z:31,yaw:-1.1,pitch:.105},
    plaza:{x:24.68,z:41.6,yaw:1.2,pitch:.09},
    quaybridge:{x:-9.35,z:44.9,yaw:.957,pitch:-.164},
    river:{x:8.83,z:44.38,yaw:-.927,pitch:-.194},
    rise:{x:68.28,z:53.77,yaw:1.023,pitch:.09},
    hilldoor:{x:71.35,z:34.59,yaw:0,pitch:-.132},
    lakeside:{x:-11,z:47,yaw:-.396,pitch:-.172},
    // Foot of the orchard steps, facing the railway past the clock house.
    shore:{x:-10.273265662522416,z:49.5339745327708,yaw:.239,pitch:.208},
    forecourt:{x:street,z:10.31,yaw:0,pitch:.136},
    castle:{x:street,z:innerWidth<innerHeight?1.68:-3.06,yaw:0,pitch:innerWidth<innerHeight?.361:.391},
    library:{x:street,z:-31.39,yaw:0,pitch:innerWidth<innerHeight?.092:.215},
    bridge:{x:street,z:-7,yaw:0,pitch:-.092},
    belfry:{x:22,z:34.58,yaw:0,pitch:.138},
    passage:{x:-43.47,z:7.14,yaw:-1.574,pitch:-.069},
    cafe:{x:shops[0].x-2.83,z:39,yaw:-PI/2,pitch:.078},
    window:{x:street+.8,z:43,yaw:-1.02,pitch:.115}
  };
  return Object.hasOwn(placesToView,id)?placesToView[id]:null;
}

export function framing(canvas,camera,startView){
  let {heading,tilt}=home,fov=40,footFov=68,avail=0;
  let deskTurn=0,turnRate=.006;
  const target=new V(),zooming=globeZoom(canvas);
  function reset(){
    ({heading,tilt}=home);deskTurn=0;zooming.fit(avail,home.zoom);
  }
  function save(){
    const a=heading,b=tilt,c=deskTurn;
    return ()=>{heading=a;tilt=b;deskTurn=c;};
  }
  function turn(dx,dy){
    const speed=1/Math.max(1,zooming.current.zoom)**.72;
    const delta=-dx*turnRate*speed;
    // The globe can spin freely. The eye stops at either end of the desk
    // and follows a reverse stroke immediately, even after several turns.
    deskTurn=clamp(deskTurn+delta/(PI/2),-1,1);
    heading+=delta;tilt=clamp(tilt+dy*.004*speed,.035,1.18);
  }
  function resize(w,h){
    let {zoom,offsetX,offsetY}=zooming.current;
    const film=document.body.classList.contains('film');
    const portrait=film?tableView.portrait(w/h):0;
    // A single stroke across three fifths of a phone reaches either end.
    turnRate=mix(.006,PI/(1.2*w),portrait);
    // Leave room for the book and the tall candle at both ends of a
    // portrait swipe. Fit once on resize so the globe never pulses on drag.
    const widthScale=film?mix(.794,.615,portrait):.963;
    // Preserve the part of the globe under the centre as the browser
    // bars fold away or the phone rotates, including the gorge close-up.
    const before=avail;
    avail=Math.min(w*widthScale,h*.794);
    if(before){offsetX*=avail/before;offsetY*=avail/before;}
    if(startView==='shoal'){
      heading=.08;tilt=.035;zoom=6;
      offsetY=avail*zoom*.148;
    }else if(startView==='waterline'){
      heading=.08;tilt=.035;zoom=clamp(w*1.32/avail,1.56,3.83);
      offsetY=avail*zoom*.104;
    }else if(startView==='west'){
      heading=-PI/2;tilt=.035;zoom=clamp(w*.92/avail,1,2.48);
    }else if(startView==='viaduct'){
      heading=2.837;tilt=.205;zoom=8;
      offsetY=avail*zoom*.118;
    }else if(startView==='base'){
      heading=-.24;tilt=.77;zoom=clamp(w*.94/avail,1,1.42);
    }
    startView=null;
    zooming.fit(avail,zoom,offsetY,offsetX);
    fov=2*Math.atan(frameRadius*h/avail)*180/PI;
    footFov=walkingFov(w/h);
  }
  function landing(pt){
    if(zooming.current.zoom<=1.2)return dockEntry;
    let best=.31*Math.min(innerWidth,innerHeight),spot=dockEntry;
    for(const e of globeLandings()){
      const p=target.set(...e.center).project(camera);
      const diff=Math.hypot((pt.x-p.x)*innerWidth,(pt.y-p.y)*innerHeight);
      if(diff<best){spot=e;best=diff;}
    }
    return spot;
  }
  function approach(loop,focus){
    const f=smooth(0,1,loop),u=smooth(0,.6,loop);
    const film=document.body.classList.contains('film');
    if(film){
      // The last frame is the first orbit, expressed in library metres.
      // Approach on an arc to keep the lens out of the table and globe.
      const {tilt}=tableView,heading=tableView.heading(camera.aspect);
      const from=focus.position,dx=from.x-desk.x,dz=from.z-desk.z;
      const angle=Math.atan2(dx,dz);
      const az=angle+shortest(heading-angle)*f;
      const d=mix(Math.hypot(dx,dz),distance*miniScale*Math.cos(tilt),f);
      camera.position.set(desk.x+d*Math.sin(az),
        mix(from.y,desk.y+distance*miniScale*Math.sin(tilt),f)+.103*Math.sin(f*PI),desk.z+d*Math.cos(az));
      camera.fov=mix(footFov,fov,f);
      camera.near=mix(.09,.018,f);camera.updateProjectionMatrix();
    }else{
      const gap=orbSize*Math.tan(fov*PI/360)/(2*frameRadius*Math.tan(footFov*PI/360));
      target.copy(orbCenter);target.z+=gap;
      camera.position.copy(focus.position).lerp(target,f);
    }
    const aim=Math.atan2(desk.x-camera.position.x,camera.position.z-desk.z);
    const rise=Math.atan2(orbCenter.y-camera.position.y,Math.hypot(camera.position.z-desk.z,desk.x-camera.position.x));
    camera.rotation.set(mix(focus.pitch,rise,u),-(focus.yaw+shortest(aim-focus.yaw)*u),0,'YXZ');
  }
  function place(walking,travel,targetEntry,x,z,yaw,pitch,y,lens=footFov){
    if(travel===1){
      if(camera.view?.enabled)camera.clearViewOffset();
      camera.position.set(x,(y??altitude(x,z))+1.65,z);
      camera.rotation.set(pitch,-yaw,0,'YXZ');
      if(camera.fov!==lens||camera.near!==.09){camera.near=.09;camera.fov=lens;camera.updateProjectionMatrix();}
    }else{
      // Respond to the double tap immediately, and meet the original
      // approach before the near plane crosses the glass.
      const {zoom,offsetX,offsetY}=zooming.current;
      const u=smooth(0,.55,travel);
      const v=smooth(.18,1,travel)+.054*smooth(0,.264,travel)*(1-smooth(.26,.68,travel));
      camera.near=mix(32,.09,smooth(.26,.8,travel));
      const az=shortest(heading)*(1-u);
      orbit(camera,az,mix(tilt,.29,u),mix(zoom,1,u),fov);
      if(offsetX||offsetY)camera.setViewOffset(innerWidth,innerHeight,offsetX*(1-u),offsetY*(1-u),innerWidth,innerHeight);
      else if(camera.view?.enabled)camera.clearViewOffset();
      if(travel>0){
        const {x,z,yaw,pitch}=targetEntry;
        target.set(x,(targetEntry.y??altitude(x,z))+1.65,z);
        camera.position.lerp(target,v);
        camera.position.x=mix(camera.position.x,x,smooth(.41,.84,travel));
        camera.position.y+=Math.sin(v*PI)*5;
        const turn=smooth(.79,1,travel);
        camera.rotation.set(mix(camera.rotation.x,pitch,turn),az-shortest(yaw)*turn,0,'YXZ');
        camera.fov=mix(camera.fov,footFov,smooth(.24,.93,travel));camera.updateProjectionMatrix();
        // Fade through the ceiling only when leaving an enclosed room.
        if(!walking&&(targetEntry.enclosed||homeById.has(zone(x,z))||['study','tower','westStation','eastStation'].includes(zone(x,z)))){
          canvas.style.opacity=String(1-smooth(.53,.74,travel)*smooth(.999,.956,travel));
        }
      }
    }
  }
  return {resize,reset,save,turn,zooming,landing,approach,place,
    get heading(){return heading;},get deskTurn(){return deskTurn;}};
}

export function addressView(p){
  if(p.id!=='westStation'&&p.id!=='eastStation')return p;
  // On a narrow phone, frame the ticket window instead of the blank
  // pier in the gap between the booking hatch and the station sign.
  const shift=.56*smooth(1.314,.632,innerWidth/innerHeight);
  return {...p,yaw:p.yaw+(p.id==='westStation'?-shift:shift)};
}

export function arrivalView(id,end){
  const address=addresses.find(a=>a.id===id);
  if(address?.yaw!=null)return addressView(address);
  if(id==='study')return end;
  if(id==='lookout')return lookout;
  const shop=shops.find(s=>s.id===id);
  return {yaw:shop?shop.sign*PI/2:0,pitch:shop?.078:id==='square'?.32:.085};
}
