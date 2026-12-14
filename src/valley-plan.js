import {nearRoad,willowTree} from './districts.js';
import {areaIndex} from './runtime/area-index.js';
import {sculptGorges} from './gorges.js';
import {hillside} from './hillside.js';
import {smooth,mix,random} from './math.js';
import {quayZ,quayWidth} from './layout.js';
import {houses,setback,terrainVertex,clearOfGardens} from './settlement.js';
import {trackDistance,tunnels,railPose} from './rail-line.js';
import {groundMesh,groundSampler,relief,baseHeight,noise,laneAt} from './terrain.js';
const TAU=Math.PI*2;

// Cover the open rail cutting with a separate, continuous mountain surface.
// Side skirts descend outside the masonry, leaving a hollow bore between them.
function cover(pos,idx,start,end){
  const rows=Math.ceil(end-start),cols=22;
  for(let j=0;j<=rows;j++){
    const s=mix(start,end,j/rows),p=railPose(s);
    const ramp=smooth(0,10,Math.min(s-start,end-s));
    for(let i=0;i<=cols;i++){
      const d=i-cols/2,edge=Math.abs(d),k=pos.length/3;
      const x=p.x+Math.sin(p.yaw)*d,z=p.z+Math.cos(p.yaw)*d;
      const raw=relief(x,z),rim=baseHeight(x,z)-.45;
      const crown=1.7+2.35*noise(x*.19,z*.19)+1.85*noise(x*.28,z*.31);
      const crest=Math.max(p.y+7.2+crown-.13*edge*edge,raw);
      const roof=mix(p.y+7.39,crest,ramp);
      const flank=smooth(4.65,mix(5.65,10.65,ramp),edge);
      pos.push(x,mix(roof,rim,flank),z);
      if(i&&j)idx.push(k-cols-2,k-cols-1,k,k-cols-2,k,k-1);
    }
  }
}

export function elevation(sample){
  const {pos,idx,columns}=groundMesh(sample);
  for(const span of tunnels)cover(pos,idx,...span);
  return {pos:new Float32Array(pos),idx:new Uint32Array(idx),columns};
}

// A broken treeline with fingers running downhill, isolated copses and open
// sight lines from the west inlet and across the lake. Radii are independent.
const groves=[
  [-107,-74,42,24,1],[-117,-49,24,21,.85],[-80,-61,31,18,1],[-69,-44,13,16,.61],
  [-134,6,11,21,.59],[-121,37,17,12,.6],[-99,58,11,10,.33],[-71,60,9,8,.59],[-76,9,10,14,.55],
  [-57,-72,30,14,.8],[-32,-72,23,15,.98],[-11,-49,15,32,1],
  [12,-41,28,13,.86],[29,-64,22,25,1],[41,-88,21,37,1],
  [-49,-119,48,22,.91],[-84,-110,21,18,1],[3,-129,36,20,.84],[57,-121,22,23,1],
  [88,-80,17,27,1],[99,-50,33,18,1],[124,-31,21,33,.72],[116,-9,19,23,.95],
  [129,21,13,10,.7],[89,16,10,13,.48],[104,58,14,7,.44],[102,81,11,15,.65],
  [84,89,8,7,.68],[84,61,8,9,.39],[76,36,8,17,.51],[47,-10,16,11,.53],[23,4,11,11,.47],
  [-68,37,12,9,.33],[-25,5,10,8,.35],[-57,27,6,9,.23]
];
function canopy(x,z){
  const u=x+12*(noise(x*.066,z*.06)-.5),v=z+14*(noise(x*.039-3,z*.086)-.5);
  let weight=0;
  for(const [cx,cz,rx,rz,scale] of groves){
    if(Math.abs(u-cx)>rx||Math.abs(v-cz)>rz)continue;
    const d=((u-cx)/rx)**2+((v-cz)/rz)**2;
    weight=Math.max(weight,scale*smooth(1,.12,d));
  }
  return weight;
}
function woods(surface,detailed){
  const rnd=random(12762),trees=[],rocks=[];
  const stands=areaIndex(6);
  const maxHeight=(4.4+14.6)*(.4+.76*Math.max(...groves.map(g=>g[4])));
  const spacing=(a,b)=>.115*(a+b)+.38;
  const palette=[0x163f39,0x23553e,0x245246,0x366548,0x4b7451,0x3c6442,0x668553];
  const gold=detailed?[0x946726,0xb28c34,0x9a5625,0xbe8637,0x844823]:[0xc6752c,0xf6ae36,0xd25924,0xe69c28,0xb94821];
  for(let i=0;i<32800;i++){
    const x=rnd()*294-147,z=rnd()*248-147;
    if(x*x+z*z>146**2)continue;
    if((x>-67&&x< -18&&z<-21&&z>-57)||(Math.abs(x+40)<9&&z>-27&&z<65)
       ||(x>9&&x<36&&z>14&&z<58)||(x>51&&x<76&&z<-33&&z>-61)
       ||trackDistance(x,z)<6.2||hillside(x,z)?.distance<2.5)continue;
    const bank=quayZ(x);
    if(bank!==null&&z>bank-quayWidth-2.4&&(x>=-55||z<bank+quayWidth+2))continue;
    const weight=canopy(x,z);
    if(weight<.05&&rnd()>.14)continue;
    const y=surface(x,z);
    if(y<-.8||y>51||laneAt(x,z)>-.68)continue;
    if(houses.some(h=>Math.abs(x-h.x)<12&&Math.abs(z-h.z)<12&&setback(h,x,z)<2.5))continue;
    if(y<1.16||y>26&&noise(.08*x,.16*z)>.63&&rnd()<.17){
      const sz=(y<2?1.65:1.77)*(.38+1.28*rnd());
      rocks.push([[0x535b63,0x777573,0x807b6f,0x686359][i%4],
        x,y-.68,z,sz,sz*(.32+rnd()*.77),sz*.82,[rnd(),rnd()*3,rnd()]]);continue;
    }
    if(weight<.04||rnd()>weight*1.38||Math.abs(surface(x+.7,z)-surface(x-.7,z))>1.85||
        Math.abs(surface(x,z+.7)-surface(x,z-.7))>1.85)continue;
    let h=(4.4+14.6*rnd())*(.4+.76*weight)*smooth(48,25,y);
    if(z>-35||x< -63)h*=.77;
    if(z>-55&&z<5&&x< -65)h*=.53;
    if(z>0&&x>95)h*=.62;
    if(z>72)h*=.77;
    if(h<2.2||stands.at(x,z).some(t=>(x-t.x)**2+(z-t.z)**2<spacing(h,t.h)**2))continue;
    const autumn=noise(x*.051,z*.055)>.63&&rnd()>.39;
    const list=autumn?gold:palette,tint=list[Math.floor(rnd()*list.length)];
    const tree={x,y,z,h,tint};
    stands.add(tree,spacing(h,maxHeight));
    trees.push(tree);
  }
  // Make room for crowns as well as roots. Cull after distributing trees so
  // moving one garden wall will not reshuffle the distant forest.
  const grove=trees.filter(t=>{
    const {x,y,z,h}=t,r=h*.198+.31;
    t.angle=rnd()*TAU;
    return (x-willowTree.x)**2+(z-willowTree.z)**2>2.56**2&&clearOfGardens(x,z,r);
  });
  // Outcrops framing the falls.
  for(const side of [-1,1])for(let i=0;i<36;i++){
    const x=63+side*(6.1+rnd()*10), y=rnd()*28, z=-49.8+rnd()*1.85;
    rocks.push([i%2?0x656574:0x8b887c,x,y,z,1.8+rnd()*3.4,3+rnd()*6,1.45+rnd()*2.76,[.06,rnd(),0]]);
  }

  return {grove,rocks:rocks.filter(([,x,,z,w])=>!nearRoad(x,z,1.47*w+.21))};
}

// This exact computation is also used in the light baker, in the fallback
// for browsers without worker support, and when switching to the old palette.
export function planValley(detailed=true){
  const mesh=elevation(terrainVertex);
  const forest=woods(groundSampler(mesh),detailed);
  if(detailed)sculptGorges(mesh,forest);
  return {mesh,...forest};
}
