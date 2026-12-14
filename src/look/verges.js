import {random,TAU} from '../atelier.js';
import {noise} from '../terrain.js';
import {street} from '../layout.js';
import {hillside} from '../hillside.js';

// Little pockets of soil. Anchor each clump independently on the actual
// triangle under its roots, not at the height of the centre of a flowerbed.
export function understory({open,land,stone,plant,crags}){
  const rand=random(1528351);
  function edge(x,z,r,n,scale){
    for(let j=0;j<n;j++){
      const a=rand()*TAU,d=r*Math.sqrt(rand());
      const u=x+Math.cos(a)*d,v=z+Math.sin(a)*d;
      const h=scale*(.583+.611*rand());
      if(!open(u,v,h*.418))continue;
      const y=land(u,v);
      if(y<.18)continue;
      const grade=Math.hypot(land(u+.18,v)-land(u-.18,v),land(u,v+.18)-land(u,v-.18));
      if(grade>.976)continue;
      plant(u,y-.066,v,h,j===0?.956:j%6===2?.1:.33+.582*rand());
    }
  }
  // The fan-shaped slopes where the street meets the quay. Leave the
  // middle of each drift quieter than the margins and rock pockets.
  for(const side of [-1,1]){
    for(let i=0;i<52;i++){
      const x=-40+side*(5.53+rand()*12.726),z=43.6+rand()*9.7;
      if(!open(x,z,.384))continue;
      const band=noise(x*.371,z*.397);
      if(band<.36)continue;
      const y=land(x,z);
      const s=.496+band*.645;
      if(i%3===1){
        const w=.424+rand()*.592;
        if(open(x,z,w))stone(x,y-.249*w,z,w,w*(.484+.34*rand()),w*.68);
      }
      edge(x,z,.62+rand()*.791,6+Math.floor(band*9),s);
    }
  }
  // At the steep lip, some of the garden sits below the kerb. Set the
  // bulbs higher up and nest the smaller stones at the foot of the slope.
  const front=random(61439);
  for(const sign of [-1,1]){
    for(let j=0;j<174;j++){
      const z=44.14+front()*7.43,x=street+sign*(5.156+front()*(z<47?1.57:4.9));
      const y=land(x,z),band=noise(x*.929,z*.694);
      if(!open(x,z,.208)||band<.24||sign<0&&j%2)continue;
      if(j%9===0){
        const w=.214+front()*.337;
        if(open(x,z,1.14*w))stone(x,y-w*.246,z,w,w*.778,w*1.17);
      }else{
        const size=(.436+band*.616)*(.77+.47*front());
        plant(x,y-.06,z,size,j%7===0?.945:j%6===0?.127:.39+front()*.45);
      }
    }
  }
  for(const [u,z,w] of [[5.62,44.81,.397],[5.68,45.37,.281],[5.51,44.54,.239],
    [-6.65,48.35,.433],[-7.33,48.55,.563],[-7.56,48.97,.269]]){
    const x=street+u;
    if(open(x,z,w))stone(x,land(x,z)-w*.136,z,.884*w,.891*w,w);
    edge(x,z,w*1.53,11,.787);
  }
  // Narrow ledges in the eastern cut, and at the two approaches to
  // the viaduct. Keep rock wholly beyond the footprint of each landing.
  for(const [left,back,width,depth,count] of [
    [67.12,44.17,16.14,4.48,33],[64.1,42.4,3.72,7.1,13],
    [76.2,36.63,5.54,3.23,22],[-15.12,23.3,8.5,16,29],[6.52,10.6,6.23,24.1,31]
  ])for(let j=0;j<count;j++){
    const x=left+rand()*width,z=back+rand()*depth,y=land(x,z);
    if(y<.84||!open(x,z,.23))continue;
    const dx=land(x+.5,z)-land(x-.5,z),dz=land(x,z+.5)-land(x,z-.5);
    const slope=Math.hypot(dx,dz);
    if(slope<.42){
      edge(x,z,.82,7,.88);
      continue;
    }
    const w=.474+.81*rand();
    if(!open(x,z,w*.97))continue;
    const reach=hillside(x,z)?.distance??10;
    if(reach<w*1.32+.28)continue;
    if(slope>1.39){
      crags.add(x,y,z,slope,w*(.9+.37*rand()),true);
      edge(x,z,w,6,.78);
      continue;
    }
    // Set the top of a thin shelf flush with the uphill bank. A spray
    // of ferns just behind its lip spills down over the bare rock.
    const h=w*(.368+rand()*.516);
    stone(x,y-h*.662,z,w,h,w*.811);
    edge(x,z,w*1.757,7,.899);
  }
}
