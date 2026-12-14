// Three interlocking cut gears. The pitch circles determine the shafts, tooth
// profiles and velocity ratios together. All dimensions here are in mm.
import {T,Batch,PI,TAU,mat} from '../atelier.js';
import {gold,light,bronze,black,steel,wine,spin,screw,face,mount} from './clock-metal.js';
import {turned} from './carving.js';

const moduleSize=51.8,pressure=25*PI/180;
export const pitchUnit=moduleSize*.5;
const involute=a=>Math.tan(a)-a;
export const wheels=[
  {n:24,x:-720,y:1974,color:gold,arms:6},
  {n:15,x:0,y:1765,color:0xd48246,arms:5},
  {n:12,x:0,y:1984,color:0xf9c767,arms:4}
];
for(const [i,g] of wheels.entries()){
  g.pitch=g.n*moduleSize*.5;
  g.speed=(i===1?-1:1)*24/g.n/14;
  g.phase=0;
  if(i===0)continue;
  const p=wheels[i-1],dy=g.y-p.y;
  g.x=p.x+Math.sqrt((g.pitch+p.pitch)**2-dy*dy);
  // A tooth centre at zero faces right. At the line of centres the sum
  // of both gears' fractional tooth angles must be half an interval.
  const a=Math.atan2(dy,g.x-p.x);
  g.phase=(a+PI+((a-p.phase)*p.n-PI)/g.n)%(TAU/g.n);
}

export function cutTeeth({pitch:r,n,samples=5}){
  const root=r-moduleSize*1.21,tip=r+moduleSize*.965,base=r*Math.cos(pressure);
  const half=PI/(2*n)+involute(pressure)-1.3/r;
  const edge=radius=>half-involute(Math.acos(Math.min(1,base/radius)));
  const flank=[[root,edge(root)+4/r]];
  for(let i=0;i<=samples;i++){
    const foot=Math.max(base,root+4);
    const a=foot+(tip-foot)*i/samples;
    flank.push([a,edge(a)]);
  }
  const path=[];
  for(let i=0;i<n;i++){
    const a=i*TAU/n;
    const point=(d,t)=>path.push([Math.cos(a+t)*d,Math.sin(a+t)*d]);
    point(root,-PI/n);
    for(const [d,t] of flank)point(d,-t);
    for(let k=flank.length-1;k>=0;k--)point(...flank[k]);
  }
  return path;
}

function blank(b,m,g){
  const points=cutTeeth(g),inner=g.pitch-1.66*moduleSize;
  const rings=points.map(([x,y],i)=>{
    const unit=(u,v)=>[u/Math.hypot(u,v),v/Math.hypot(u,v)];
    const [a,d]=points[(i+points.length-1)%points.length],[u,v]=points[(i+1)%points.length];
    const [ax,ay]=unit(d-y,x-a),[bx,by]=unit(y-v,u-x);
    const cut=4.04/(1+ax*bx+ay*by);
    const j=x+(ax+bx)*cut,k=y+(ay+by)*cut,h=inner/Math.hypot(x,y);
    return [[h*x,h*y,-40],[j,k,-40],[x,y,-36],[x,y,36],[j,k,40],[h*x,h*y,40]];
  });
  for(let i=0;i<rings.length;i++){
    const here=rings[i],next=rings[(i+1)%rings.length];
    for(let k=0;k<5;k++)b.face([here[k],next[k],next[k+1],here[k+1]],k===3?light:k===2?0xaa662e:g.color,m);
  }
  // An inset, turned rim overlaps the inside of the toothed blank.
  const r=inner+4,w=g.pitch*.165;
  spin(b,m,g.color,0,0,0,[[-40,r-w+4],[-40,r],[-35,r+2],[39,r+2],[45,r-3],
    [45,r-w+5],[39,r-w],[-35,r-w],[-40,r-w+4]],g.n*6);
  for(const [d,col] of [[r-w*.13,light],[r-w*.84,bronze]]){
    spin(b,m,col,0,0,0,[[44,d+3],[47,d+1.3],[47,d-1.3],[44,d-3]],g.n*6);
  }
  const inset=r-w*.5;
  spin(b,m,0x774221,0,0,0,[[44,inset+3],[45.6,inset+2],[45.6,inset-2],[44,inset-3]],g.n*6);
  for(let i=0;i<g.n;i++){
    const a=i*TAU/g.n,x=inset*Math.cos(a),y=inset*Math.sin(a);
    if(i%(g.n/g.arms)===0){
      b.cyl(x,y,46,w*.205,w*.226,4,bronze,m,20,face);
      screw(b,m,x,y,50,w*.152,a*2.341,light);
    }else{
      b.box(x,y,47,w*.093,w*.093,3,light,m,[0,0,a+PI/4],.7);
    }
  }
}

function crossing(b,m,g){
  const r=g.pitch,hub=.223*r,end=.85*r-1.61*moduleSize;
  // The flared shoulders narrow into two curved fillets on each spoke.
  const outline=new T.Shape(),w=.062*r;
  outline.moveTo(hub*.68,-w*1.83);
  outline.bezierCurveTo(hub+w,-.49*w,end-w,-.46*w,end+5,-1.66*w);
  outline.lineTo(end+5,1.66*w);
  outline.bezierCurveTo(end-w,.46*w,hub+w,.49*w,hub*.68,w*1.83);
  outline.closePath();
  const spoke=new T.ExtrudeGeometry(outline,{depth:43,bevelThickness:5,bevelSize:4,bevelSegments:2,curveSegments:9});
  for(let j=0;j<g.arms;j++){
    const a=j*TAU/g.arms;
    b.part(spoke,m,g.color,0,0,-21,1,1,1,[0,0,a]);
    b.basis.makeRotationZ(a);
    const start=hub+w*.2,stop=end-w*.28,mid=(start+stop)/2;
    b.box(mid,0,26,stop-start,w*.58,3,bronze,m,null,1);
    b.box(mid,0,27.5,stop-start-5,w*.32,2,light,m,null,.6);
    for(const x of [start,stop])b.cyl(x,0,28,w*.3,w*.36,4,g.color,m,12,face);
    b.at();
  }
  spin(b,m,g.color,0,0,0,[[-65,0],[-65,hub*.76],[-49,hub*.91],[-43,hub],
    [31,hub],[41,hub*1.07],[50,hub*1.07],[56,hub],[56,0]],64);
  spin(b,m,steel,0,0,0,[[55,.91*hub],[61,.89*hub],[61,.47*hub],[54,.45*hub]],56);
  spin(b,m,light,0,0,0,[[54,.65*hub],[65,.61*hub],[67,.55*hub],[59,.49*hub]],56);
  for(let k=0;k<g.arms;k++){
    const a=(k+.5)*TAU/g.arms;
    screw(b,m,hub*.765*Math.cos(a),hub*.765*Math.sin(a),63,hub*.078,a+.47,g.color);
  }
}

function bearing(b,m,g){
  const {x,y,pitch:r}=g,h=y-1275;
  const z=-177;
  turned(b,x,1275,z,[[15,96],[19,101],[23,100],[31,87],[43,79],[58,73],[66,55],
    [h-106,36],[h-92,51],[h-82,54],[h-64,36],[h,38]],steel,m,32);
  for(const [v,a] of [[23,98],[61,72],[h-89,55]])
    b.cyl(x,1275+v,z,a-2,a,8,gold,m,32);
  for(let i=0;i<8;i++){
    const a=i*PI/4;
    b.cyl(x+Math.sin(a)*83,1304,z+Math.cos(a)*83,6,7,6,light,m,6);
  }
  b.cyl(x,y,z,65,65,109,steel,m,36,face);
  b.cyl(x,y,z+52,59,66,13,bronze,m,36,face);
  const hub=r*.223;
  b.cyl(x,y,-18,hub*.41,hub*.41,208,black,m,32,face);
  spin(b,m,light,x,y,0,[[60,hub*.53],[67,hub*.548],[75,hub*.49],[76,hub*.404],[69,hub*.36]],48);
  b.cyl(x,y,79,hub*.395,hub*.408,13,steel,m,24,face);
  spin(b,m,gold,x,y,0,[[82,hub*.35],[89,hub*.33],[92,hub*.29],[93,hub*.22],[88,hub*.2]],40);
  b.oval(x,y,89,hub*.235,hub*.235,hub*.103,wine,mat.porcelain,null,28);
  mat.art.footshade(b,x,1291.5,z,290,268);
}

export function escapement(parent,finish){
  const frame=mount(parent,'clock movement',0,0,-8.08);
  const fixed=new Batch();
  // A single bedplate locates all three bearings. The large wheel
  // sweeps in front of it, with its tooth tips still above the worktop.
  fixed.box(100,1279,-176,2005,14,243,black,finish.metal,null,6);
  fixed.box(100,1286,-176,1981,5,235,bronze,finish.metal,null,1.8);
  fixed.box(100,1289,-176,1966,4,228,steel,finish.metal,null,1.3);
  for(const side of [-1,1]){
    const x=100+side*981;
    fixed.cyl(x,1279.4,-176,121,121,14,black,finish.metal,36);
    fixed.cyl(x,1286.4,-176,117,117,5,bronze,finish.metal,36);
    fixed.cyl(x,1289.4,-176,114,114,4,steel,finish.metal,36);
    fixed.cyl(x,1294,-176,25,25,8,gold,finish.metal,24);
    fixed.cyl(x,1303,-176,17,17,11,black,finish.metal,6);
  }
  const rotors=wheels.map(g=>{
    const b=new Batch();
    blank(b,finish.wheel,g);
    crossing(b,finish.wheel,g);
    bearing(fixed,finish.metal,g);
    const rotor=b.build(frame,false);
    rotor.name=g.n+' teeth';rotor.position.set(g.x,g.y,0);
    return rotor;
  });
  fixed.build(frame,false);
  return distance=>{
    for(let i=0;i<rotors.length;i++)rotors[i].rotation.z=wheels[i].phase+distance*wheels[i].speed;
  };
}
