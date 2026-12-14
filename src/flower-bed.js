import {T,TAU,random,mat,finish} from './atelier.js';

// Broad leaves with a folded midrib. The shared shapes are indexed once
// and transformed into the existing façade batch in the planter's frame.
function shape(points,indices){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setIndex(indices);g.computeVertexNormals();
  return g;
}
const blade=shape([
  0,0,0, -.89,.47,.28, 0,.52,.28, .89,.47,.28,
  -.72,.99,.64, 0,.88,.65, .72,.99,.64, 0,.74,1
],[0,1,2,0,2,3,1,4,5,1,5,2,2,5,6,2,6,3,4,7,5,5,7,6]);
const petals=[],faces=[];
for(let k=0;k<5;k++){
  const a=k*TAU/5,c=Math.cos(a),s=Math.sin(a),i=petals.length/3;
  for(const [u,v,h] of [[0,.04,0],[-.45,.61,.28],[-.26,.98,.43],[.22,1,.36],[.46,.57,.21],[0,.61,.074]])
    petals.push(u*c+v*s,h,v*c-u*s);
  for(let j=0;j<5;j++)faces.push(i+5,i+j,i+(j+1)%5);
}
const cup=shape(petals,faces),pollen=new T.IcosahedronGeometry(1,0);
const leaves=[0x346044,0x63934c,0x456d39,0x7b9b51,0x377064,0x82a562];
const colours=[
  [0xf45b67,0xff9294,0xffdbc4,0xef6566],
  [0xe06080,0xeac7eb,0xffb3a4,0xe38ab1],
  [0xf48050,0xffca82,0xffe8bd,0xf5986d]
];
const paintedLeaves=finish({side:T.DoubleSide},true);

export function flowerBed(b,x,y,near,far,width,seed,spacing=.307,inset=0){
  const depth=far-near;
  const rows=Math.max(1,Math.round(depth/(spacing*1.18))),cols=Math.ceil(width/spacing);
  const plant=flowers(seed),rand=random(seed+7121);
  b.box(x,y-.229,(near+far)*.5,width,.458,depth,0x483125,mat.outdoor);
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const u=x+(width-2*inset)*((i+.28+rand()*.44)/cols-.5);
    const v=near+inset+(depth-2*inset)*(j+.35+rand()*.33)/rows;
    plant(b,u,y,v,1-j/rows);
  }
}
export function flowers(seed){
  if(mat.art)return mat.art.plants.flowers(seed);
  const rand=random(seed),m=mat.leaf??paintedLeaves;
  const palette=colours[Math.abs(seed)%colours.length];
  return (b,u,y,v,height)=>{
    const a=rand()*TAU,h=.125+rand()*.092+.111*height;
    for(let k=0;k<7;k++){
      const r=.163+.128*rand(),angle=a+k*2.4;
      const shade=leaves[(k+Math.floor(rand()*3))%leaves.length];
      b.part(blade,m,shade,u,y-.01,v,r*.41,h*(.55+k*.081),r*(1.14-k*.077),[rand()*.56-.25,angle,rand()*.35-.175]);
    }
    if(rand()<.34)return;
    const stem=h*(1.06+.53*rand()),r=.05+.043*rand(),theta=.47+rand()*.87;
    b.cyl(u,y+stem*.5,v,.006,.009,stem,0x497340,m,5,null,true);
    const yaw=rand()*1.94-.97;
    b.part(cup,m,palette[Math.floor(rand()*4)],u,y+stem,v,r,r,r,[theta,yaw,rand()*TAU]);
    b.part(pollen,m,0xffbd3d,u+Math.sin(yaw)*Math.sin(theta)*r*.19,
      y+stem+Math.cos(theta)*r*.19,v+Math.cos(yaw)*Math.sin(theta)*r*.19,r*.271,r*.263,r*.247);
  };
}
