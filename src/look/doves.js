import {T,V,PI,mat,Batch,smooth} from '../atelier.js';

// Forward is -Z. The roots of the flight feathers stay at the shoulder
// as the folded wing opens out from beside the tail.
export function doves(parent,count){
  const b=new Batch();
  const chalk=0xfff8e8,silver=0xd2d6df,pearl=0xebe9e4,coral=0xd27754;
  const plumes=(x,y,z,w,h,d,c,r=null,n=10)=>b.oval(x,y,z,w,h,d,c,mat.plain,r,n);
  const bound=new T.Sphere(new V(21.5,3.31,42.68),4.87);
  const group=new T.Group();group.name='plaza flock';parent.add(group);
  const flock=[];
  function instances(name,n=count){
    const sample=b.build(new T.Group(),false).children[0];
    const mesh=new T.InstancedMesh(sample.geometry,sample.material,n);
    mesh.name=name;
    mesh.receiveShadow=sample.material===mat.plain;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.boundingSphere=bound;
    group.add(mesh);flock.push(mesh);
    return mesh;
  }

  plumes(0,.153,.013,.103,.104,.222,pearl,[-.087,0,0],14);
  plumes(0,.189,-.103,.097,.122,.111,chalk,[.22,0,0],14);
  for(let i=-2;i<=2;i++){
    const angle=i*.123;
    plumes(.172*Math.sin(angle),.176,.221-.008*Math.abs(i),.031,.012,.153,
      i%2?pearl:silver,[-.21,angle,0],8);
  }
  for(const s of [-1,1]){
    const ankle=new V(.041*s,.015,.012);
    b.beam(ankle,new V(.039*s,.119,.033),.0082,coral);
    for(const k of [-1,0,1])b.beam(ankle,new V(ankle.x+k*.03,.006,-.062+.024*Math.abs(k)),.0055,coral,5);
    b.beam(ankle,new V(ankle.x,.007,.051),.0053,coral,5);
  }
  const bodies=instances('doves');
  // Short overlapping rows blend into the warm white breast.
  plumes(0,.047,-.015,.076,.079,.076,0xc3d8d5,[.248,0,0],12);
  plumes(0,.067,-.02,.073,.076,.074,pearl,[.212,0,0],12);
  plumes(0,.108,-.049,.078,.074,.085,chalk,null,16);
  b.cyl(0,.102,-.151,.002,.022,.069,coral,mat.plain,9,[-PI/2-.135,0,0]);
  plumes(0,.116,-.133,.017,.012,.024,0xffd7ae,null,8);
  for(const s of [-1,1]){
    plumes(s*.068,.117,-.083,.011,.018,.017,0xb97242,null,8);
    plumes(s*.072,.117,-.084,.011,.014,.014,0x251c2a,null,10);
    plumes(s*.081,.123,-.088,.0036,.0036,.0036,0xffffff,null,6);
  }
  const heads=instances('dove heads');
  for(let i=-3;i<=3;i++){
    const angle=.097*i;
    plumes(.27*Math.sin(angle),-.006-.0018*i*i,.297-.0082*i*i,.039,.013,.261,
      i%2?0xe5e4e2:silver,[.062,angle,0],8);
  }
  for(let i=-2;i<=2;i++){
    plumes(.032*i,.012,.176-.007*i*i,.044,.023,.183,
      i%2?chalk:pearl,[-.029,.091*i,0],8);
  }
  plumes(0,.018,.096,.133,.048,.146,chalk,null,12);
  const wings=instances('folding wings',2*count);
  mat.art.footshade(b,0,0,.012,.543,.684);
  const shades=instances('dove contact');
  const part=new T.Object3D();
  function mount(mesh,index,model){
    part.updateMatrix();
    mesh.setMatrixAt(index,part.matrix.premultiply(model));
  }
  return {
    pose(i,bird,t,offset,fly,rise,stroke){
      bodies.setMatrixAt(i,bird.matrix);
      const idle=1-fly,beat=t*2.07+offset*6.342;
      const peck=Math.max(0,Math.sin(beat)*Math.cos(beat*.437))**5;
      part.position.set(0,.206,-.114-.034*fly);
      part.rotation.set((.039*Math.sin(beat)-1.31*peck)*idle-.384*fly,
        idle*(.315*Math.sin(beat*.782)+.127*Math.cos(beat*1.7)),0,'YXZ');
      part.scale.setScalar(1);
      mount(heads,i,bird.matrix);
      // Lift the folded primaries clear of the paving before fanning out.
      const flap=fly*stroke-1.147*(1-smooth(0,.42,fly));
      for(const s of [-1,1]){
        part.position.set(.088*s,.193,-.074);
        part.rotation.set(-.097*idle,s*fly*1.485,s*flap,'ZXY');
        part.scale.set(.617+.383*fly,1,.701+.299*fly);
        mount(wings,2*i+(s+1)/2,bird.matrix);
      }
      if(rise<.063){
        part.position.copy(bird.position);part.position.y=3.029;
        part.rotation.set(0,bird.rotation.y,0);
        part.scale.setScalar(1.27*(1-rise/.063));part.updateMatrix();
        shades.setMatrixAt(i,part.matrix);
      }else shades.setMatrixAt(i,part.matrix.makeScale(0,0,0));
    },
    finish(grounded){
      for(const mesh of flock){
        mesh.frustumCulled=grounded;
        mesh.instanceMatrix.needsUpdate=true;
      }
    }
  };
}
