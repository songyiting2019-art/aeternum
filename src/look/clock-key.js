import {T,V,PI,TAU,mat,random} from '../atelier.js';

const gold=0xe6ad55,silk=[0xbf1f32,0xe13939,0x99112a],across=[0,0,-PI/2];

// A fine diagonal grain along each strand, filtered out at phone scale.
// Share one tiny swatch across the plies, hitch and fringe.
function filament(b){
  const n=64,data=new Uint8Array(n*n*4),rnd=random(713);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x*TAU/n,v=y*TAU/n;
    const grain=11*v+3*u+.24*Math.sin(u-2*v);
    const value=Math.min(255,196+33*Math.cos(grain)+14*Math.cos(19*v+4*u)+22*rnd());
    data.set([value,value,value,255],4*(y*n+x));
  }
  const map=new T.DataTexture(data,n,n);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;map.anisotropy=4;map.needsUpdate=true;
  const satin=new T.MeshStandardMaterial({map,vertexColors:true,roughness:.46});
  return (points,steps,r,color)=>{
    const line=new T.CatmullRomCurve3(points);
    line.arcLengthDivisions=Math.max(24,steps*2);
    const tube=new T.TubeGeometry(line,steps,r,steps>12?8:5);
    b.part(tube,satin,color,0,0,0,1,1,1,null,[line.getLength()/.038,1]);
  };
}

function cord(b){
  const thread=filament(b);
  // Two turns through the bow. The silk underneath props up this end of the key.
  for(const side of [-1,1]){
    const wrap=[new V(.1,.015,side*.003)];
    for(let i=0;i<=12;i++){
      const a=PI*(.24+1.52*i/12);
      wrap.push(new V(.064+.016*Math.cos(a),.023+.016*Math.sin(a),side*.005));
    }
    wrap.push(new V(.1,.012,side*.003));
    thread(wrap,22,.0052,side>0?silk[1]:silk[0]);
  }
  b.cyl(.096,.015,0,.012,.012,.016,0x9e5325,mat.brass,16,across);
  for(const x of [.089,.103])b.cyl(x,.015,0,.0135,.0135,.0035,gold,mat.brass,16,across);

  // Transport the three plies along a single curve so the twist keeps
  // the same pitch through both bends. All of it is baked into the desk.
  const line=new T.CatmullRomCurve3([
    new V(.099,.015,0),new V(.123,.011,-.004),new V(.151,.0095,-.029),
    new V(.167,.0095,-.086),new V(.184,.0095,-.151),new V(.214,.0095,-.18),
    new V(.26,.0095,-.181),new V(.326,.0095,-.162),new V(.374,.011,-.18),
    new V(.403,.0185,-.22)
  ]);
  const steps=96,path=line.getSpacedPoints(steps),frame=line.computeFrenetFrames(steps,false);
  for(let i=0;i<=steps;i+=4)mat.art.footshade(b,path[i].x,0,path[i].z,.043);
  silk.forEach((color,k)=>{
    const ply=path.map((p,i)=>{
      const a=TAU*(k/3+8*i/steps);
      return p.clone().addScaledVector(frame.normals[i],.0045*Math.cos(a))
        .addScaledVector(frame.binormals[i],.0045*Math.sin(a));
    });
    thread(ply,steps,.0047,color);
  });
  b.basis.multiply(new T.Matrix4().makeRotationY(1.08).setPosition(.403,0,-.22));
  tassel(b,thread);
}

function tassel(b,thread){
  mat.art.footshade(b,.055,0,0,.19,.079);
  b.oval(-.01,.0185,0,.016,.015,.015,silk[0],mat.plain,null,12);
  b.cyl(.007,.0185,0,.017,.013,.025,0xa96027,mat.brass,16,across);
  for(const [x,r] of [[-.004,.015],[.012,.018],[.02,.0185]]){
    b.cyl(x,.0185,0,r,r,.004,gold,mat.brass,16,across);
  }
  // The strands fan out on the wood, with slightly staggered ends.
  for(let j=0;j<2;j++)for(let i=-5;i<=5;i++){
    const u=(i+.4*j)/5,len=.124-.011*u*u+.005*Math.sin(4*i+2*j);
    const h=.0035+j*.005;
    thread([new V(.017,.015+j*.007,u*.012),new V(.039,h+.003,u*.019),
      new V(.076,h,u*.03-.004),new V(len,h,u*.036-.016+.002*Math.cos(i))],
      8,.0035,silk[(i+6+j)%3]);
  }
}

export function clockKey(b){
  const save=b.basis.clone();
  // The bow sits inside the inlay and the bit clears the brass foot.
  b.at(-7.933,7.449,-20.017,1);
  const flat=b.basis.clone();
  mat.art.footshade(b,0,0,0,.18);
  mat.art.footshade(b,-.211,0,-.066,.133,.107);
  for(let i=0;i<6;i++)mat.art.footshade(b,-.061-.033*i,0,-.034-.01*i,.067);
  b.basis.multiply(new T.Matrix4().makeRotationZ(.029).setPosition(0,.021,0));
  b.part(new T.TorusGeometry(.064,.011,7,27),mat.brass,gold,0,0,0,1,1,1,[PI/2,0,0]);
  b.beam(new V(-.052,0,-.031),new V(-.26,0,-.092),.013,gold,mat.brass,12);
  for(let i=0;i<3;i++)b.box(-.238+i*.023,-.001,-.059+i*.007,.014,.018,.053,gold,mat.brass,[0,-.287,0]);
  b.basis.copy(flat);
  cord(b);
  b.basis.copy(save);
}
