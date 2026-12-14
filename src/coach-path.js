import {boardingCar,carPose,carCount,carriageLength} from './rail-line.js';
import {clamp,mix} from './math.js';

export const names=['','邮政车','湖畔快车','观景车','松林茶座'];
export const centre=index=>(boardingCar-index)*carriageLength;
export const aisleEnd=centre(carCount-1)-2.462,aisleFront=centre(1)+2.468;
export const coachAt=u=>clamp(boardingCar-Math.round(u/carriageLength),1,carCount-1);
export const vestibule=3.148;
const gap=carriageLength-2*vestibule;
const angle=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;

// Use the same rotation order as the car mesh. Each body rests on its
// two axles, so the centre line of a coach is a chord, not a tangent.
export function cabinPoint(car,u,v,height=1.58){
  const c=Math.cos(car.pitch),s=Math.sin(car.pitch),x=c*u-s*height;
  return {x:car.x+x*Math.cos(car.yaw)+v*Math.sin(car.yaw),
    y:car.y+u*s+c*height,z:car.z-x*Math.sin(car.yaw)+v*Math.cos(car.yaw)};
}

// A distance along the aisle is measured from the boarding door towards
// the engine. Only the concertina between each pair of rigid cars bends.
export function aislePoint(head,u,v=0,height=1.58){
  const index=coachAt(u),p=carPose(head,index),dx=u-centre(index);
  if(Math.abs(dx)<=vestibule)return {...cabinPoint(p,dx,v,height),index,yaw:p.yaw};
  const s=Math.sign(dx),q=carPose(head,index-s),t=(Math.abs(dx)-vestibule)/gap;
  const a=cabinPoint(p,vestibule*s,v,height),b=cabinPoint(q,-vestibule*s,v,height);
  return {x:mix(a.x,b.x,t),z:mix(a.z,b.z,t),y:mix(a.y,b.y,t),index,yaw:angle(p.yaw,q.yaw,t)};
}
