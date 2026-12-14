import {V,PI,Batch,mat} from '../atelier.js';
import {clockFaces,surround} from './watch-face.js';
import {turned} from './carving.js';
import {finishes} from './clock-metal.js';
import {modelRailway} from './model-track.js';
import {escapement} from './pinions.js';

const oak=0x70442c,brass=0xcf9541,iron=0x253441;
const cases=[
  [-3.94,3.071,.563,.642,0x264d50,8*60+41],
  [-2.465,3.154,.495,.813,0x88332b,4*60+23],
  [2.465,3.031,.517,.593,0x315863,2*60+53],
  [3.94,3.137,.536,.749,0x573626,7*60+9]
];

function cabinet(b,parent,item,index,dial){
  const [x,y,r,length,paint,time]=item;
  const sill=y-r-length-.39;
  b.box(x,(3.769+sill)/2,-9.529,1.246,3.769-sill,.377,oak,mat.wood);
  b.box(x,(3.691+sill)/2,-9.318,1.135,3.69-sill,.115,paint,mat.wood);
  b.box(x,y-r-length*.5-.126,-9.248,.79,length+.242,.046,0x292124,mat.wood);
  b.box(x,y-r-length*.5-.097,-9.215,.701,length+.136,.036,iron,mat.brass);
  for(const side of [-1,1]){
    const u=x+.506*side;
    turned(b,u,sill,-9.162,[[.045,.137],[.132,.129],[.185,.081],
      [y-r-sill-.135,.067],[y-r-sill-.078,.111],[y-r-sill,.106]],oak,mat.wood,14);
    for(const v of [sill+.156,y-r-.12])b.cyl(u,v,-9.162,.094,.103,.041,brass,mat.brass,14);
    const k=x+side*.28;
    b.cyl(k,y-r-.226,-9.153,.008,.008,.556,brass,mat.brass,6);
    b.cyl(k,y-r-.498,-9.153,.042,.041,.208,brass,mat.brass,12);
  }
  for(const s of [-1,1]){
    const u=x+.506*s;
    for(const h of [sill+.223,y-r-.184])b.cyl(u,h,-9.162,.085,.09,.024,brass,mat.brass,18);
    b.box(x+.368*s,(y-r+sill)*.5,-9.181,.013,y-r-sill,.012,brass,mat.brass);
    b.box(x+s*.552,3.128,-9.227,.019,1.112,.022,brass,mat.brass);
  }
  for(const v of [sill,y-r-.041,3.773]){
    b.box(x,v,-9.302,1.332,.129,.713,paint,mat.wood);
    b.box(x,v+.046,-8.941,1.363,.034,.046,brass,mat.brass);
    b.box(x,v-.076,-9.29,1.248,.048,.531,oak,mat.wood);
  }
  if(index===0||index===3){
    for(const s of [-1,1]){
      b.box(x+s*.317,3.936,-9.288,.735,.118,.771,oak,mat.wood,[0,0,-s*.427]);
      b.box(x+s*.317,3.951,-8.896,.74,.038,.036,brass,mat.brass,[0,0,-s*.427]);
    }
    b.oval(x,3.945,-9.113,.071,.098,.071,brass,mat.brass,null,12);
  }else{
    // Only the arch above the header projects beyond its backing.
    // A full disc here would obscure the upper part of the dial.
    const crown=(r,z,c,m)=>{
      const fan=[[x-r,3.79,z],[x+r,3.79,z]];
      for(let i=1;i<16;i++)fan.push([x+r*Math.cos(i*PI/16),3.79+r*Math.sin(i*PI/16),z]);
      b.face(fan,c,m);
      for(let i=1;i<fan.length;i++){
        const p=fan[i],q=fan[(i+1)%fan.length];
        b.face([q,p,[p[0],p[1],-9.567],[q[0],q[1],-9.567]],c,m);
      }
    };
    crown(.343,-9.067,paint,mat.wood);
    crown(.271,-9.038,brass,mat.brass);
    crown(.209,-9.019,oak,mat.wood);
    b.oval(x,3.924,-9.017,.047,.055,.042,brass,mat.brass);
    for(const s of [-1,1])b.oval(x+s*.542,3.884,-9.285,.077,.129,.077,brass,mat.brass);
  }
  dial(b,x,y,-9.081,r,paint,time);
  const weight=new Batch();
  weight.cyl(0,-length*.5,0,.014,.018,length,brass,mat.brass,9);
  for(const [rad,z,c] of [[.176,0,brass],[.147,.05,paint],[.111,.073,brass]])
    weight.cyl(0,-length,z,rad,rad,.046,c,mat.brass,20,[PI/2,0,0]);
  weight.oval(0,-length,.101,.101,.101,.044,brass,mat.brass,null,24);
  weight.box(0,-length,.148,.063,.063,.014,iron,mat.brass,[0,0,PI/4]);
  weight.oval(0,-length,.161,.025,.025,.015,0xc22e20,mat.porcelain);
  for(let j=0;j<12;j++){
    const a=j*PI/6;
    weight.box(Math.cos(a)*.129,-length+Math.sin(a)*.129,.077,.021,.009,.007,brass,mat.brass,[0,0,a]);
  }
  const group=weight.build(parent,false);
  group.position.set(x,y-r-.094,-9.077);
  return t=>group.rotation.z=.161*Math.sin(t*Math.sqrt(9.81/length)+index*2.3);
}
export function regulators(b,parent){
  const dial=clockFaces();
  const swings=cases.map((item,i)=>cabinet(b,parent,item,i,dial));
  for(const s of [-1,1]){
    // The tabletop railway is mounted on two triangular shelf brackets.
    const x=s*1.37;
    b.box(x,1.769,-9.474,.127,.776,.294,oak,mat.wood);
    b.box(x,2.051,-8.993,.156,.161,1.239,oak,mat.wood);
    b.beam(new V(x,1.496,-9.406),new V(x,2.024,-8.581),.082,brass,mat.brass,10);
    b.box(s*1.745,3.094,-9.516,.094,2.01,.123,oak,mat.wood);
    b.box(s*1.657,3.053,-9.504,.022,1.843,.075,brass,mat.brass);
  }
  for(const z of [-7.339,-7.37,-8.466]){
    b.box(0,1.276,z,8.428,.003,.008,brass,mat.brass);
  }
  // Inlaid diamonds line up with the drawer pulls below.
  for(let j=-3;j<=3;j++){
    const x=j*1.14;
    b.box(x,1.278,-7.473,.076,.003,.076,brass,mat.brass,[0,PI/4,0]);
    b.box(x,1.28,-7.473,.051,.003,.051,iron,mat.brass,[0,PI/4,0]);
    for(const s of [-1,1])
      b.box(x+.31*s,1.278,-7.473,.454,.003,.008,brass,mat.brass);
  }
  surround(b);
  b.box(0,4.044,-9.531,3.677,.107,.221,oak,mat.wood);
  const finish=finishes(),move=modelRailway(b,parent,finish);
  dial(b,0,3.16,-9.51,.795,iron);
  return {
    drive:escapement(parent,finish),
    runModel(distance,t){
      move(distance);
      for(const swing of swings)swing(t);
    }
  };
}
