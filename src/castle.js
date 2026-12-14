import {keepBridge} from './keep-bridge.js';
import {archRing,vault} from './vault.js';
import {pitched} from './roof.js';
import {T,V,PI,TAU,mat,Batch,glow,random} from './atelier.js';
import {keep,desk,tabletop} from './layout.js';
import {deskTop} from './reveal.js';
import {rug} from './look/embroidery.js';
import {chandelier,floorboards} from './look/library.js';

const ivory=0xf6e6c8, stone=0xd5c8ad, blue=0x334870, timber=0x643726, gold=0xd49a46,
  dark=0x281c1d, red=0x892331, iron=0x283038;
export {floorY} from './keep-bridge.js';

export function lamp(b,parent,x,y,z,s=1){
  if(mat.art){
    const id=mat.art.lightAt(b,x,y+1.398*s,z,Math.min(7.6,4.31*s+.68),parent.position);
    mat.art.standard(b,x,y,z,s,id);
    return;
  }
  b.cyl(x,y+.57*s,z,.047*s,.08*s,1.14*s,iron,mat.brass,8);
  for(const [l,w] of [[.05,.19],[.19,.11],[1.12,.2],[1.62,.26]]){
    b.cyl(x,y+l*s,z,w*s*.7,w*s,.1*s,gold,mat.brass,8);
  }
  b.cyl(x,y+1.38*s,z,.18*s,.14*s,.45*s,0xffdf84,mat.lit,6);
  b.cyl(x,y+1.78*s,z,.02*s,.28*s,.32*s,iron,mat.brass,6);
  for(let i=0;i<6;i++){
    b.cyl(x+.16*s*Math.sin(i*PI/3),y+1.38*s,z+.16*s*Math.cos(i*PI/3),.016*s,.018*s,.47*s,iron,mat.plain,5);
  }
  glow(parent,x,y+1.45*s,z+.04,1.9*s);
}
function tower(b,x,z,r,h,windows){
  const y=6.4+h;
  b.cyl(x,5.73+h/2,z,r,r*1.055,h+1.4,ivory,mat.stone,28);
  if(!mat.art)for(const [dy,w,th] of [[.08,1.15,.47],[-.54,1.13,.25],[-1.05,1.02,.27],[-5,1.04,.22],[-10,1.03,.3]]){
    b.cyl(x,y+dy,z,r*w,r*w,th,stone,mat.outdoor,28);
  }
  for(let j=0;j<14;j++){
    const a=j*TAU/14, sn=Math.sin(a),cs=Math.cos(a);
    if(!mat.art)b.box(x+sn*r,y-.68,z+cs*r,.32,.98,r*.2,stone,mat.outdoor,[0,a,0]);
    if(j%2===0)for(let k=0;k<Math.floor(h/5);k++){
      const l=y-3.1-k*5,dx=x+sn*(r+.035+.04*k),dz=z+cs*(r+.035+.04*k);
      if(mat.art){
        // Keep the recess against the tapered wall all the way to the base.
        const distance=r*(1+.055*(y-l)/(h+1.4));
        windows.push([x+sn*distance,l,z+cs*distance,a]);
        continue;
      }
      b.box(dx,l,dz,.82,2.27,.17,0x574b42,mat.plain,[0,a,0]);
      b.oval(dx,l+1.08,dz,.41,.48,.13,0x574b42,mat.plain,[0,a,0]);
      b.box(dx+sn*.1,l,dz+cs*.1,.49,1.86,.07,0xffcb72,mat.pane??mat.lit,[0,a,0]);
      b.box(dx+sn*.15,l+.38,dz+cs*.15,.57,.094,.08,dark,mat.plain,[0,a,0]);
      b.box(dx+sn*.1,l-1.15,dz+cs*.1,1.03,.15,.34,ivory,mat.outdoor,[0,a,0]);
    }
  }
  if(mat.art)return mat.art.turret(b,x,y,z,r);
  b.cyl(x,y+r*.32,z,r*.89,r*1.31,r*.67,blue,mat.roof,32);
  b.cyl(x,y+r*1.93,z,.09,r*.93,r*2.75,blue,mat.roof,32);
  b.cyl(x,y+.13,z,r*1.31,r*1.31,.16,gold,mat.brass,32);
  b.cyl(x,y+r*.59,z,r*.95,r*.95,.13,0x1d2b43,mat.plain,32);
  b.cyl(x,y+r*3.43,z,.04,.16,2.45,gold,mat.brass,8);
  b.oval(x,y+r*3.19,z,.34,.43,.34,gold,mat.brass);
  if(r>3){
    const tip=y+r*3.43+1;
    b.box(x+1.05,tip-.5,z,2.1,1.02,.05,red);
    b.box(x+2.82,tip-.68,z-.19,1.66,.81,.05,0xad2f3b,mat.plain,[0,.26,-.16]);
    b.box(x+.84,tip-.5,z+.04,.41,.41,.05,gold,mat.brass,[0,0,PI/4]);
  }
}
export function peakedRoof(b,x,y,z,w,h,d,c=blue){
  pitched(b,x,y,z,w,h,d,c,0x443f46,ivory);
  const shape=new T.Shape();
  shape.moveTo(-w/2,0);shape.lineTo(w/2,0);shape.lineTo(0,h);shape.closePath();
  const g=new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false});
  b.part(g,mat.stone,ivory,x,y,z-d/2,1,1,1,null,[.34,.34]);
}
function facade(b,world){
  const turrets=[[-21,-15,3.55,21],[1,-15,3.1,17],[-18.6,-25.6,4.62,34],
    [-6.7,-25.8,3.25,28.5],[-27,-22,2.23,14],[mat.art?-1.5:-1.02,-21,2.3,13],[-24,-9,1.7,12]];
  const windows=[];
  for(const v of turrets) tower(b,...v,windows);
  mat.art?.towerWindows(world,windows,turrets);
  b.box(-21,11,-20,12,13,8,stone,mat.stone);
  peakedRoof(b,-21,17.5,-20,12,6,8);
  mat.art?.joinKeep(b);
  b.box(-10,5.75,-16.5,15.8,1.4,13.9,stone,mat.inner);
  b.box(-10,10.95,-23,15.5,9.1,.7,ivory,mat.inner);
  b.box(-10,14,-10,15.5,3,.7,ivory,mat.inner);
  for(const s of [-1,1]){
    // Three open lights on each side and two real windows overlooking the bridge.
    const x=-10+7.42*s;
    for(const y of [7.05,14.25])b.box(x,y,-16.5,.65,y<8?1.15:2.5,13,ivory,mat.inner);
    for(let k=0;k<4;k++){
      const z=-10.5-4*k;
      b.box(x,10.25,z,.66,5.7,1.55,ivory,mat.inner);
      b.box(x+s*.41,10.5,z,.46,8.5,1.1,stone,mat.stone);
      b.box(x+s*.58,7.25,z,.64,1.5,1.56,stone,mat.stone);
      if(k===3)break;
      if(mat.art&&k>0){
        if(k===2)b.box(x,10.276,z-2,.572,5.496,2.64,0xad9479,mat.inner);
        else mat.art.niche(b,s,z-2);
        continue;
      }
      b.box(x,7.62,z-2,1,.16,2.69,stone,mat.outdoor);
      b.box(x,12.84,z-2,.8,.36,2.56,stone,mat.inner);
      for(const u of [-.54,.54])b.box(x,10.25,z-2+u,.21,5.3,.14,dark,mat.wood);
      b.box(x,11.55,z-2,.23,.16,2.6,dark,mat.wood);
    }
    for(const [u,w] of [[2.72,1.94],[6.82,1.92]]){
      b.box(-10+u*s,9.5,-10,w,6,.7,ivory,mat.inner);
    }
    const wx=-10+4.775*s;
    b.box(wx,7.05,-10,2.2,1.2,.7,ivory,mat.inner);
    b.box(wx,7.64,-10,2.56,.17,1.06,stone,mat.outdoor);
    b.box(wx,10,-10,.15,4.87,.24,dark,mat.wood);
    b.box(wx,11.26,-10,2.25,.13,.21,dark,mat.wood);
    b.box(-10+2.12*s,8.63,-9.6,.67,4.3,.69,stone,mat.stone);
    b.box(-10+1.88*s,8.596,-10.459,.255,4.196,.437,timber,mat.wood);
    for(const h of [.26,1.18,3.33,4.16])
      b.box(-10+1.895*s,6.51+h,-10.577,.286,.225,.269,iron,mat.brass);
    b.box(-10+2.12*s,6.8,-9.6,.93,.6,.96,ivory,mat.stone);
    b.box(-10+2.12*s,10.77,-9.6,.96,.28,.91,ivory,mat.outdoor);
    // Hanging standards and embroidered eight-pointed stars.
    if(mat.art)continue;
    const flag=-10+6.65*s;
    b.box(flag,11.59,-9.59,1.31,5.1,.08,red);
    b.box(flag,9.37,-9.59,.926,.926,.08,red,mat.plain,[0,0,PI*.25]);
    for(const a of [0,PI/4])b.box(flag,11.92,-9.53,.61,.61,.05,gold,mat.brass,[0,0,a]);
    b.box(flag,14.15,-9.54,1.7,.12,.17,gold,mat.brass);
    for(const edge of [-.56,.56])b.box(flag+edge,11.66,-9.53,.031,4.86,.052,gold,mat.brass);
  }
  vault(b,{x:-10,z:-10,half:1.75,width:.7,spring:10.71,rise:1.75,cap:()=>12.5,
    depth:.554,count:31,front:.384,back:.063,wall:ivory,m:mat.inner});
  // A rebate closes the light gap above the doors, on the outer side of
  // their swing. The leaves can fold completely back into the library.
  archRing(b,{x:-10,spring:10.71,half:1.661,rise:1.661,depth:.206,count:31},-10.356,-10.456);
  b.box(-10,15.42,-16.5,16.4,.41,13.9,stone,mat.outdoor);
  peakedRoof(b,-10,15.64,-16.5,16.35,9.2,13.53);
  if(mat.art)return mat.art.portal(b);
  for(let k=0;k<4;k++){
    b.cyl(-10,18.62,-9.64+k*.12,2.09-.235*k,2.09-.235*k,.23,
      [stone,0x514340,gold,0x245471][k],k===2?mat.brass:mat.plain,32,[PI/2,0,0]);
  }
  for(let j=0;j<12;j++){
    const a=j*PI/6;
    b.oval(-10+.85*Math.sin(a),18.62+.85*Math.cos(a),-9.05,.17,.43,.08,j%2?0xffd587:0x81d3e8,mat.lit,[0,0,-a]);
  }
  b.oval(-10,18.62,-9,.28,.28,.1,gold,mat.lit);
}
function gatePanel(b,x0,x1,halfDepth,color){
  const top=x=>4.2+Math.sqrt(Math.max(0,1.75**2-(1.75-Math.abs(x))**2));
  const lo=Math.min(x0,x1),hi=Math.max(x0,x1);
  const outline=[[lo,0],[hi,0]];
  const n=Math.ceil((hi-lo)/.25)*6;
  const a=Math.acos(1-Math.abs(lo)/1.75),c=Math.acos(1-Math.abs(hi)/1.75);
  for(let i=0;i<=n;i++){
    const x=Math.sign(x0+x1)*1.75*(1-Math.cos(c+(a-c)*i/n));
    outline.push([x,top(x)]);
  }
  const face=outline.map(([x,y])=>[x,y,halfDepth]);
  const bed=outline.map(([x,y])=>[x,y,-halfDepth]);
  const grain=outline.map(([x,y])=>[y/3,x/3]);
  b.face(face,color,mat.wood,grain);
  b.face(bed.slice().reverse(),color,mat.wood,grain.slice().reverse());
  for(let j=0;j<face.length;j++){
    const k=(j+1)%face.length;
    b.face([bed[j],bed[k],face[k],face[j]],color,mat.wood);
  }
}
function doors(parent){
  const leaves=[];
  for(const s of [-1,1]){
    const b=new Batch();
    // A recessed core closes the joints and each facing board is scribed
    // to the same arch as the reveal. The hinges clear the inside of the ring.
    gatePanel(b,0,-s*1.75,.078,dark);
    for(let j=0;j<7;j++)gatePanel(b,-s*(j*.25+.004),-s*((j+1)*.25-.004),.1,
      [0x743e2c,0x6a3828,0x78422f,0x693729][j%4]);
    for(const y of [.26,1.18,3.33,4.16]){
      b.cyl(0,y,0,.105,.105,.259,iron,mat.brass,12);
      b.cyl(0,y+.128,0,.084,.092,.037,gold,mat.brass,12);
    }
    for(const sign of [-1,1]){
      for(const y of [.26,1.18,3.33,4.16]){
        b.box(-.87*s,y,.12*sign,1.74,.159,.06,iron,mat.brass);
        for(let j=0;j<5;j++)b.oval(-s*(.18+.35*j),y,.16*sign,.038,.038,.026,gold,mat.brass);
      }
      b.box(-1.42*s,1.65,.13*sign,.28,.28,.12,gold,mat.brass,[0,0,PI/4]);
      b.part(new T.TorusGeometry(.125,.026,6,16),mat.brass,gold,-1.42*s,1.54,.236*sign);
    }
    mat.art?.gateIron(b,s);
    const leaf=b.build(parent,false);leaf.position.set(-10+1.75*s,6.51,-10.575);
    leaves.push(leaf);
  }
  return opening=>leaves.forEach((leaf,i)=>leaf.rotation.y=(1-2*i)*opening*PI*.498);
}
const bookColors=[0x983626,0x4d553c,0x204355,0x8f6431,0x73413f,0x66322b,0x294f46,0x252039];
function library(parent){
  const rnd=random(48);
  const b=new Batch();
  if(mat.art)floorboards(b);
  else{
    b.box(-10,6.472,-16.5,14.92,.055,13.2,0xba794f,mat.wood);
    for(let j=0;j<33;j++)b.box(-10,6.5,-10.3-j*.38,14.3,.01,.011,dark);
  }
  if(mat.weave)rug(b,-10,6.506,-15.654,3.26,10.46,red,1,3);
  else b.box(-10,6.514,-15.5,3.26,.022,10.9,red);
  if(!mat.art)for(const s of [-1,1]){
    for(const dx of [1.3,1.5]) b.box(-10+s*dx,6.53,-15.5,.058,.015,10.85,gold);
    for(let j=0;j<24;j++)b.box(-10+1.13*s,6.53,-10.3-j*.436,.13,.019,.13,0xb56736,mat.plain,[0,PI/4,0]);
  }
  for(let j=0;j<4;j++){
    const z=-10.54-j*4;
    for(const s of [-1,1]){
      b.box(-10+6.93*s,10.94,z,.52,8.97,.5,timber,mat.wood);
      b.box(-10+6.93*s,7,z,.65,1.1,.68,0x482922,mat.wood);
      b.box(-10+5.83*s,13.76,z,.36,3.3,.39,timber,mat.wood,[0,0,s*PI/4]);
    }
    b.box(-10,14.99,z,14.5,.45,.48,timber,mat.wood);
  }
  for(const dx of [-5.48,-2.74,0,2.74,5.48]){
    const x=-10+dx;
    b.box(x,9.65,-22.38,2.78,6.36,.24,dark,mat.wood);
    for(const s of [-1,1]) b.box(x+s*1.33,9.68,-22.11,.146,6.36,.63,timber,mat.wood);
    for(let j=0;j<10;j++){
      const y=6.85+j*.58;
      b.box(x,y,-22.12,2.76,.082,.6,timber,mat.wood);
      if(mat.art){mat.art.books(b,x,y,j);continue;}
      let left=-1.25;
      while(left<1.04){
        const w=.08+rnd()*.15,h=.27+rnd()*.235;
        const u=x+left+w/2;
        b.box(u,y+.045+h/2,-22.03,w,h,.32,bookColors[Math.floor(rnd()*8)]);
        b.box(u,y+.085,-21.867,w*.94,.018,.015,gold);
        if(rnd()>.32)b.box(u,y+h-.04,-21.867,w*.87,.027,.015,0xd8a25d);
        left+=w+.012;
      }
    }
    b.box(x,12.68,-22.15,2.78,.215,.81,timber,mat.wood);
  }
  // Reading desk and open folio.
  deskTop(b,timber);
  if(mat.art)mat.art.writingDesk(b);
  else{
    for(const s of [-1,1]){
      for(const z of [-20.94,-19.77])b.cyl(-10+s*1.91,6.9,z,.124,.087,.84,timber,mat.wood,8);
      b.box(-10+s*.24,7.509,-20.03,.475,.087,.66,0xffeac0,mat.plain,[0,0,s*.108]);
      for(let j=0;j<12;j++)b.box(-10+s*.24,7.556,-19.81-j*.04,.31+rnd()*.07,.006,.012,0x8b6849,mat.plain,[0,0,s*.108]);
    }
    for(let j=0;j<3;j++){
      const x=-11.54+.25*j;
      b.cyl(x,7.48,-20.15,.11,.13,.07,gold,mat.brass);
      b.cyl(x,7.63+.05*j,-20.15,.054,.064,.28+.1*j,ivory);
      b.oval(x,7.85+.1*j,-20.15,.05,.114,.05,0xffe68f,mat.lit);
    }
  }
  glow(parent,-11.24,7.98,-20.15,1.74);
  const candle=new T.PointLight(0xffa853,11,6); candle.position.set(-11.25,8.1,-20);parent.add(candle);
  // The globe itself is a live view of the town, composed in app.js.
  const shadow=new T.Mesh(new T.PlaneGeometry(1.862,1.862),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 st;void main(){float r=length(st-.5);gl_FragColor=vec4(.021,.008,.005,.84*smoothstep(.376,.385,r)*(1.-smoothstep(.337,.477,r)));}'
  }));
  shadow.rotation.x=-PI/2;
  shadow.position.set(desk.x-keep.x,tabletop+.006,desk.z-keep.z);
  parent.add(shadow);
  if(mat.art)chandelier(b);
  else{
    b.cyl(-10,13.56,-16.4,.03,.047,3.5,iron,mat.brass);
    b.part(new T.TorusGeometry(1.66,.084,8,40),mat.brass,gold,-10,11.6,-16.4,1,1,1,[PI*.5,0,0]);
    for(let j=0;j<10;j++){
      const x=-10+Math.sin(j*TAU/10)*1.66,z=-16.4+Math.cos(j*TAU/10)*1.66;
      if(j%2===0)b.beam(new V(-10,13.45,-16.4),new V(x,11.6,z),.026,gold,mat.brass);
      b.cyl(x,11.78,z,.056,.077,.38,ivory);
      b.oval(x,12.05,z,.068,.16,.068,0xffdc7e,mat.lit);
    }
  }
  const warm=new T.PointLight(0xffbc69,mat.art?27:76,16);warm.position.set(-10,11,-16.4);parent.add(warm);
  const wash=mat.art?mat.art.readingLight(b,parent):null;
  b.build(parent,false);
  return t=>{
    candle.intensity=(wash?4.77:11)+Math.sin(t*8)*.34+Math.sin(t*15)*.18;
    if(wash)wash(t);
  };
}
export function castleBridge(scene){
  const world=new T.Group();world.position.set(keep.x,keep.y,keep.z);scene.add(world);
  const b=new Batch();
  keepBridge(b,world,lamp);b.build(world);
}
export function* castle(scene){
  const world=new T.Group(); world.position.set(keep.x,keep.y,keep.z);scene.add(world);
  const b=new Batch();
  facade(b,world);
  for(const s of [-1,1])lamp(b,world,-10+2.84*s,6.5,-8.86,1.31);
  b.build(world);
  yield;
  const interior=new T.Group();world.add(interior);
  const light=library(interior), open=doors(world);
  const update=(t,opening,close)=>{
    interior.visible=close;open(opening);if(close)light(t);
  };
  update.interior=interior;
  return update;
}
