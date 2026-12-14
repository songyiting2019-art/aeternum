import {T,V,PI,clamp,smooth} from '../atelier.js';
import {altitude} from '../paths.js';

const up=new V(0,1,0),knee=new V(0,0,1),normal=new V(),elbow=new V();
const dir=new V(),axis=new V(),bend=new V(),start=new V(),joint=new V(),end=new V();
const point=new V(),tip=new V(),tipDir=new V();
const thighLength=.322,taperLength=.96;
const right=new V(1,0,0),seam=new V(),across=new V(),basis=new T.Matrix4();
function fit(bone,a,b){
  axis.subVectors(b,a);
  bone.position.copy(a);
  bone.scale.y=axis.length();
  // The limbs swing through -Y. The shortest rotation from +Y can
  // flip around that axis at mid-stride. Keep the seam pointing sideways.
  axis.normalize();
  across.crossVectors(right,axis).normalize();
  seam.crossVectors(axis,across);
  bone.quaternion.setFromRotationMatrix(basis.makeBasis(seam,axis,across));
}
function solve(a,b,length,pole){
  dir.subVectors(b,a);
  const d=dir.length();
  dir.normalize();
  bend.copy(pole).addScaledVector(dir,-pole.dot(dir)).normalize();
  joint.lerpVectors(a,b,.5).addScaledVector(bend,Math.sqrt(Math.max(.0001,length*length-d*d*.25)));
}

// Front/back extent of the padded leg at the height of a horizontal seam.
// Maximise signed depth over a capsule swept from the hip to the knee,
// or from the boot to the knee. Include the boot cuff in both bounds.
function extent(a,b,y,sign){
  const r=.108,h=y-a.y,dy=b.y-a.y,dz=(b.z-a.z)*sign;
  const at=clamp((h+Math.sign(dy)*r*dz/Math.hypot(dy,dz))/dy,0,1);
  const gap=h-at*dy;
  if(Math.abs(gap)>r)return 0;
  return a.z*sign+dz*at+Math.sqrt(Math.max(0,r*r-gap*gap));
}
function drape({cloth,legs,body},stride){
  for(const {y,r,bone} of cloth){
    const height=body.position.y+y;
    const fullness=y/cloth[0].y;
    // A small bias towards the advancing knee keeps the skirt round even
    // before it touches the leg. Ease the transition into the stretched pose.
    let front=r+.023*fullness,back=r;
    for(const {thigh,foot,calf} of legs){
      const k=joint.set(0,calf.scale.y,0).applyQuaternion(calf.quaternion).add(foot.position);
      const cover=1/Math.sqrt(1-(.15/r)**2);
      const fore=Math.max(extent(thigh.position,k,height,1),extent(foot.position,k,height,1))*cover;
      const rear=Math.max(extent(thigh.position,k,height,-1),extent(foot.position,k,height,-1))*cover;
      front+=.5*(fore-front+Math.hypot(fore-front,.04));
      back+=.5*(rear-back+Math.hypot(rear-back,.04));
    }
    bone.position.set(body.position.x*(.78-.48*fullness),height-y,(front-back)*.5);
    bone.scale.z=(front+back)/(2*r);
    bone.rotation.y=.078*stride*fullness;
  }
}

// During stance the foot travels backwards exactly as far as the pelvis
// travels forwards. Swing has a short toe-off and a soft heel strike.
function footfall(legs,phase,stride,speed,sway,hip,gx,gz){
  for(const {side,foot} of legs){
    const a=phase+(side===1?0:PI);
    const u=.5+Math.asin(Math.sin(a))/PI;
    const arc=Math.max(0,Math.cos(a))*speed;
    const along=(Math.cos(a)>0?smooth(0,1,u):u)-.5;
    const x=.111*side,z=stride*along*speed;
    const y=.106+.089*arc*arc+gx*x+gz*z;
    foot.position.set(x,y,z);
    foot.rotation.set(-Math.atan(gz)-.34*arc*along+.056*arc,.068*side,Math.atan(gx));
    const reach=Math.sqrt((2*thighLength-.002)**2-z*z-(x-.102*side-sway)**2);
    // Lower the hip on long downhill steps rather than stretching the boot.
    const limit=y+.016+reach;
    hip=.5*(hip+limit-Math.hypot(hip-limit,.014));
  }
  return hip;
}
function carry(staff,p,height,swing,flame){
  const {x,y,z,yaw,speed,raise,collared}=p,sy=Math.sin(yaw),cy=Math.cos(yaw);
  tip.set(.37+.053*swing,height+1.131-.064*speed,.432-.053*swing);
  if(collared){
    const dx=collared.x-x,dz=collared.z-z;
    point.set(dx*cy-dz*sy,collared.y-y-.013,dx*sy+dz*cy-.228);
    tip.lerp(point,raise);
    // Lift outside the bowl, reaching over its rim only at the top.
    tip.z-=.36*raise*(1-raise);
  }
  end.set(.328,height+.192+.019*swing,.328-.061*swing).lerp(point.set(.207,1.29,.414),raise);
  tipDir.subVectors(tip,end).normalize();
  end.copy(tip).addScaledVector(tipDir,-taperLength);
  staff.position.copy(end);
  staff.quaternion.setFromUnitVectors(up,tipDir);
  flame.set(x+tip.x*cy+tip.z*sy,y+.013+tip.y,z-tip.x*sy+tip.z*cy);
}
function arms(puppet,p,chat,phase,swing,flame){
  const {body,staff,carrier,legs,cloth}=puppet,height=body.position.y;
  for(const {side,arm,sleeve,hand} of legs){
    start.set(.186*side,.455,.009).applyQuaternion(body.quaternion).add(body.position);
    const bag=side===-1&&cloth[0].y>-.24;
    if(side===1&&chat){
      end.set(.272-.112*chat,height+.071+chat*.265,.211+.147*chat);
    }else if(side===-1&&carrier){
      end.set(-.492,height+.083+.009*swing,.066+swing*.087);
      carrier.position.copy(end);carrier.rotation.x=-.094*swing;
      carrier.rotation.z=-.053;
    }else if(side===1&&staff){
      carry(staff,p,height,swing,flame);
    }else{
      // A free arm is a pendulum, not an IK target. The shoulder leads,
      // the loose forearm follows and the hand traces an unbroken arc.
      const lift=-.18-.397*side*swing;
      const fore=.194-.45*side*p.speed*Math.sin(phase-.27);
      const reach=bag?.128:.119;
      const length=Math.sqrt(.267**2-reach**2);
      joint.set(side*reach,-length*Math.cos(lift),length*Math.sin(lift)).add(start);
      end.set(.055*side,-.249*Math.cos(fore),.249*Math.sin(fore)).add(joint);
      fit(arm,start,joint);fit(sleeve,joint,end);
      hand.position.copy(end);hand.rotation.x=-fore*.64;
      continue;
    }
    elbow.set(.61*side,-.84,-.84);
    solve(start,end,.274,elbow);
    fit(arm,start,joint);fit(sleeve,joint,end);
    hand.position.copy(end);
  }
}

export function pose(puppet,spec,p,t,i,flame){
  const {body,face,eyes,legs,staff,mesh,cloth}=puppet;
  const {x,y,z,yaw,speed,step,raise}=p;
  const s=spec.size,sy=Math.sin(yaw),cy=Math.cos(yaw);
  const stride=staff?.668:cloth[0].y<-.24?.548:.589;
  const phase=step*PI/(s*stride),swing=Math.sin(phase)*speed;
  const cycle=t*(2.21+i*.109)+i*4.982;
  const chat=spec.talk?.5+.5*Math.sin(cycle*.47):0;
  const sx=(altitude(x+.19,z)-altitude(x-.19,z))/.38;
  const sz=(altitude(x,z+.19)-altitude(x,z-.19))/.38;
  const gx=clamp(cy*sx-sy*sz,-.37,.37),gz=clamp(sy*sx+cy*sz,-.37,.37);
  normal.set(-gx,1,-gz).normalize();
  const sway=-.017*speed*Math.cos(phase);
  const rest=.735+.019*speed*Math.cos(phase*2)+.006*Math.sin(cycle)+.018*raise;
  const height=footfall(legs,phase,stride,speed,sway,rest,gx,gz);
  mesh.position.set(x,y+.013,z);mesh.scale.setScalar(s);mesh.rotation.y=yaw;
  body.position.set(sway,height,raise*.036);
  body.rotation.set(.027+.055*speed,.116*swing,-.94*sway-.041*chat,'YXZ');
  for(const {side,thigh,calf,foot} of legs){
    start.set(.102*side+sway,height-.016,.019*side*swing);
    solve(start,foot.position,thighLength,knee);
    fit(thigh,start,joint);fit(calf,foot.position,joint);
  }
  drape(puppet,swing);
  arms(puppet,p,chat,phase,swing,flame);
  const headTurn=.168*Math.sin(cycle*.641)+.13*Math.sin(cycle*.351);
  face.position.set(sway*1.14,height+.586,.025+raise*.088+.03*speed);
  face.rotation.set(.041+.039*Math.sin(cycle)-.61*raise+.045*chat*Math.sin(2.1*cycle),
    headTurn+.047*swing-.187*raise,.095*chat-.018*swing,'YXZ');
  const blink=(t+i*1.47)%(3.672+.053*i);
  eyes.position.set(0,.139,0).applyQuaternion(face.quaternion).add(face.position);
  eyes.quaternion.copy(face.quaternion);
  eyes.scale.y=.141+.859*smooth(.013,.107,Math.abs(blink-.167));
  puppet.shade.quaternion.setFromUnitVectors(up,normal);
}
