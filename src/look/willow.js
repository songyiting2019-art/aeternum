import {T,V,TAU,mat,mix,random,smooth} from '../atelier.js';
import {willowTree} from '../districts.js';
import {limb} from './limb.js';

// Four shoots share a texture. The two sides of a blade fold away from
// the pale vein, with a little yellow along the rim where light gets through.
function willowMap(){
  const r=random(3029),canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=512;
  const g=canvas.getContext('2d');
  function blade(x,y,side,span,length,width){
    g.save();g.translate(x,y);g.scale(side*span,length);
    const shade=g.createLinearGradient(0,0,1,.32);
    for(const [t,c] of [[0,'#878059'],[.36,'#eaeab9'],[.74,'#c4d398'],[1,'#fffbbe']])shade.addColorStop(t,c);
    const bend=.31+.44*r(),belly=.51+.24*r();
    g.beginPath();
    g.moveTo(0,0);g.bezierCurveTo(belly,bend-width,1,.71-width,1,1);
    g.bezierCurveTo(.76,.78+width,.54,bend+width,0,0);
    g.fillStyle=shade;g.fill();
    g.strokeStyle='#fcf6ac';g.lineWidth=.012;g.stroke();
    g.beginPath();g.moveTo(0,0);g.bezierCurveTo(belly,bend,.93,.75,1,1);
    g.strokeStyle='#fffbd9';g.lineWidth=.013;g.stroke();
    g.bezierCurveTo(.76,.78+width,.54,bend+width,0,0);
    g.fillStyle='rgba(77,98,70,.42)';g.fill();g.restore();
  }
  for(let j=0;j<4;j++){
    const x=128+j*256;
    g.beginPath();g.moveTo(x,0);g.lineTo(x,512);
    g.strokeStyle='#a79954';g.lineWidth=6.2;g.stroke();
    for(let i=12;i>=0;i--){
      const y=i*32+6+r()*15,side=(i+j)%2?1:-1;
      const span=(63+51*r())*(1-.27*smooth(7,13,i));
      blade(x,y,side,span,Math.min(502-y,88+99*r()),.19+.093*r());
    }
  }
  const tex=new T.CanvasTexture(canvas);
  tex.anisotropy=4;tex.wrapT=T.RepeatWrapping;
  return tex;
}
function leaves(){
  const base=mat.spray??mat.outdoor;
  const m=base.clone();
  m.map=willowMap();m.alphaTest=.30;m.alphaToCoverage=true;m.side=T.DoubleSide;
  // Keep the town's leaf lighting and weather. Long shoots also swing
  // from their attachment, with a delayed wave travelling down each stem.
  if(mat.spray){
    m.customProgramCacheKey=()=>base.customProgramCacheKey()+'/willow';
    m.onBeforeCompile=(shader,renderer)=>{
      shader.vertexShader='attribute float flex;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        float ripple=dot(world,vec3(.64,.57,.33))-windTime*1.67;
        world+=flex*(.13+.079*rain)*vec3(sin(ripple),.1*cos(2.*ripple),.53*cos(.85*ripple));
        #include <project_vertex>`);
      base.onBeforeCompile(shader,renderer);
    };
  }else{
    m.onBeforeCompile=base.onBeforeCompile;
    m.customProgramCacheKey=base.customProgramCacheKey;
  }
  return m;
}
function foliage(b,parent){
  const r=random(8154),p=[],n=[],uv=[],c=[],flex=[],f=[];
  const shade=[0x639747,0x83a847,0x417d47,0x81a446,0x518b4b,0x69a155];
  const tint=new T.Color(),out=new V(),edge=new V(),normal=new V(),spot=new V();
  function shoot(start,a,reach,rise,drop){
    const dx=Math.cos(a),dz=Math.sin(a),turn=r()*TAU;
    const bend=.46+r()*.87,roll=r()*3.5-1.75;
    const half=.194+r()*.084;
    const colour=shade[Math.floor(r()*shade.length)];
    const brightness=.48+.34*r()+.27*smooth(4.1,7.9,start.y);
    const chart=Math.floor(r()*4);
    // Knock out the lower part of the arch over the staircase.
    const x=start.x+dx*reach,z=start.z+dz*reach;
    const bottom=mix(.79,4.7,smooth(-3.4,-1.77,x)*smooth(.04,-2,z))
      +.42*r();
    drop=Math.min(drop,Math.max(.49,start.y+rise-bottom));
    const steps=Math.ceil((reach+rise+drop)/.66)+1;
    for(let i=0;i<=steps;i++){
      const t=i/steps,arch=1-(1-t)**4,fall=t*t*(2-t);
      const wobble=t*(.08*Math.sin(turn+7*t)+.061*Math.sin(a+11*t));
      const u=reach*arch+Math.sin(a*8)*.29*t*t;
      const y=start.y+rise*arch-drop*fall;
      out.set(start.x+dx*u-dz*wobble,y,start.z+dz*u+dx*wobble);
      const angle=turn+roll*t+.24*Math.sin(12*t+a);
      const w=half*(1-.57*smooth(.65,1,t));
      edge.set(Math.cos(angle),.27*Math.sin(t*9+a),Math.sin(angle)).multiplyScalar(w);
      const light=brightness*(.61+.46*arch+.17*Math.sin(5*t+turn));
      tint.setHex(colour).multiplyScalar(light);
      const k=p.length/3;
      for(let j=-1;j<=1;j++){
        spot.copy(out).addScaledVector(edge,j);
        spot.y-=Math.abs(j)*(.086-.047*t);
        spot.x-=Math.abs(j)*edge.z*.31;spot.z+=Math.abs(j)*edge.x*.31;
        normal.set(dx*bend+j*edge.x*4,.42+.49*Math.cos(t*2.61)+r()*.27,dz*bend+j*edge.z*4).normalize();
        p.push(spot.x,spot.y,spot.z);n.push(normal.x,normal.y,normal.z);
        c.push(tint.r*(.93+.31*t),tint.g,tint.b*(1-.27*t));
        flex.push(fall*(.18+.19*drop));
        uv.push((chart+.5+j*.5)/4,1-i);
      }
      if(i===steps)break;
      // Two folded panels share a rib down the centre of the strand.
      const next=k+3;
      f.push(k,k+1,next+1,k,next+1,next,k+1,k+2,next+2,k+1,next+2,next+1);
    }
  }
  function install(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
    g.setAttribute('color',new T.Float32BufferAttribute(c,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setAttribute('flex',new T.Float32BufferAttribute(flex,1));
    g.setIndex(f);g.computeBoundingSphere();g.boundingSphere.radius+=.42;
    const mesh=new T.Mesh(g,leaves());
    mesh.applyMatrix4(b.basis);mesh.name='willow leaves';
    mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);
  }
  return {shoot,install};
}

export function willow(b,parent,groundAt){
  const r=random(92012),{shoot,install}=foliage(b,parent);
  const offset=(p,a,d,h)=>new V(p.x+d*Math.cos(a),p.y+h,p.z+d*Math.sin(a));
  function wood(points,radii,sides,colour){
    limb(b,points,radii,sides,r(),colour);
    return new T.CatmullRomCurve3(points);
  }
  const deck=new V().setFromMatrixPosition(b.basis);
  function bank(x,z,h){
    return new V(x,groundAt(x+deck.x,z+deck.z)-deck.y+h,z);
  }
  const foot=bank(willowTree.x-deck.x,willowTree.z-deck.z,0);
  const stem=wood([foot.clone().add(new V(0,-.68,0)),foot,new V(-4.42,1.7,-5.91),
    new V(-4.12,2.74,-5.78),new V(-4.23,3.46,-5.71),new V(-4.8,4.54,-5.79),
    new V(-5.05,5.8,-6.11),new V(-4.85,6.87,-5.79),new V(-4.61,7.55,-5.89)],
    [.8,.78,.73,.61,.48,.42,.413,.41,.376,.34,.302,.276,.218,.16,.12,.08,.035],22,0x74533a);
  for(let j=0;j<8;j++){
    const a=j*TAU/8+.24*r(),d=.91+r()*.63;
    const low=(t,h)=>{
      const p=offset(foot,a+.23*Math.sin(t*5+j),t*d,0);
      return bank(p.x,p.z,h);
    };
    wood([stem.getPoint(.26),low(.36,.35),low(.64,.074),low(.87,0),low(1,-.18)],
      [.26,.25,.217,.167,.147,.097,.062,.04,.023],10,0x69503c);
  }
  // Broad lower arms lean over the water. Each upper tier forks higher
  // on the same trunk and reaches less far, leaving windows through the crown.
  for(let i=0;i<11;i++){
    const a=i*2.39996+.83+.25*r(),s=i%2?1:-1;
    const start=stem.getPoint(.36+.053*i);
    const span=3.43-i*.184+r()*.48;
    const lift=5.44+.244*i+.59*r()-start.y;
    const w=.269-.018*i;
    const arm=wood([start,offset(start,a+s*.29,.23*span,.39*lift),
      offset(start,a+s*.061,.54*span,.64*lift),
      offset(start,a-s*.091,.76*span,.92*lift),offset(start,a,span,lift)],
      [1,.91,.83,.72,.63,.54,.462,.4,.32,.257,.166,.095,.039].map(v=>v*w),11,0x694732);
    for(let j=0;j<5;j++){
      const from=arm.getPoint(.32+.169*j);
      const theta=a+(j===4?0:(j%2?1:-1)*(.61+r()*.68));
      const d=.68+r()*.62,h=.36+.51*r();
      const twig=wood([from,offset(from,theta-.21,.31*d,.83*h),
        offset(from,theta+.04,.68*d,h),offset(from,theta,d,h*.67)],
        [.065,.047,.036,.024,.018,.01,.004].map(v=>v*(1.05-.11*j)),6,0x69502c);
      for(let k=0;k<11;k++){
        const t=(k+r())/11,angle=theta+(k%2?1:-1)*(1-t)*1.6+.68*(r()-.5);
        const fall=.86+r()*1.74+t*t*(1+r()*2.34);
        shoot(twig.getPoint(t),angle,.29+r()*.78,.17+.46*r(),fall);
      }
    }
  }
  for(let i=0;i<68;i++)shoot(stem.getPoint(.83+.17*r()),TAU*r(),.57+1.61*r(),.4+.61*r(),1+2*r());
  install();
  if(mat.art){
    const flowers=mat.art.plants.flowers(11);
    for(let j=0;j<108;j++){
      const a=r()*TAU,d=.72+1.74*r();
      const p=offset(foot,a,d,0);
      if(p.x> -2.6||Math.cos(5*a+d*1.74)<-.41)continue;
      const y=bank(p.x,p.z,-.06).y;
      if(y>-.14)flowers(b,p.x,y,p.z,.28);
    }
  }
}
