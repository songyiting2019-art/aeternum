import {fixedInstances} from './runtime/visibility.js';
import {T,TAU,smooth,random,finish,Batch,mat} from './atelier.js';
import {lakeBed,shoreline} from './layout.js';
import {groundSampler,baseHeight,noise,laneAt} from './terrain.js';
import {elevation,planValley} from './valley-plan.js';
import {willowGate} from './promenade.js';
import {shoreFir} from './look/firs.js';
import {sculptGorges} from './gorges.js';

function land(parent,{pos,idx,columns}){
  // Dip only the submerged skirt. Keep the heights used by foundations,
  // the stream survey and the railway exactly as planned.
  const bottom=pos.slice();
  for(let i=0;i<pos.length;i+=3){
    const x=pos[i],y=pos[i+1],z=pos[i+2];
    if(y>-.35)continue;
    const r=Math.hypot(x,z),rim=smooth(129,147,r),under=smooth(-.35,-1.72,y);
    const depth=Math.max(rim,smooth(71,114,z)*.83)*under;
    const sand=lakeBed+1.49+noise(x*.14,z*.16)*1.29;
    bottom[i+1]=y*(1-depth)+sand*depth;
    // Turn the submerged edge down into the gravel, inside the curved
    // wall. A flat cut would slice across the stones in the side view.
    if(mat.art&&r>144){
      const lip=smooth(144,shoreline,r)*under;
      bottom[i+1]+=(lakeBed+.397-bottom[i+1])*lip;
    }
    if(r>148){
      const taper=mat.art?1.54/(shoreline-148):.293;
      const scale=(148+(r-148)*taper)/r;
      bottom[i]=x*scale;bottom[i+2]=z*scale;
    }
  }
  const geometry=new T.BufferGeometry(),col=new Float32Array(pos.length);
  geometry.setAttribute('position',new T.BufferAttribute(bottom,3));
  geometry.setIndex(new T.BufferAttribute(idx,1)); geometry.computeVertexNormals();
  const normals=geometry.getAttribute('normal');
  const band=new T.Color(),cold=new T.Color(0xb6c6dc);
  const c=new T.Color(), light=new T.Color(0xb0be59), shade=new T.Color(0x184638),
    rock=new T.Color(0x394761), pale=new T.Color(0xa4a598), ice=new T.Color(0xf8faff),
    sand=new T.Color(0xd8c593), under=new T.Color(0x3d8975);
  for(let i=0;i<pos.length;i+=3){
    const x=pos[i],y=pos[i+1],z=pos[i+2],ny=normals.getY(i/3);
    const a=noise(x*.33,z*.33),b=noise(x*.12,z*.12),grain=noise(x*1.5,z*1.5);
    c.copy(rock).lerp(pale,a*.6+grain*.33)
      .lerp(band.copy(shade).lerp(light,.61*b+.29*grain),smooth(.15,.81,ny)*smooth(49,26,y))
      .lerp(sand,smooth(2.6,.05,y)*.83).lerp(under,smooth(.2,-.9,y))
      .lerp(ice,smooth(50,60,y+(ny-.55)*31+a*8+b*7));
    if(y>.7&&y<32&&z> -49)c.lerp(sand,smooth(-.54,.83,laneAt(x,z)+grain*.55-.2)*.86);
    c.multiplyScalar(.66+.28*grain+.21*b);
    if(y>38)c.lerp(cold,.19*smooth(38,72,y));
    c.toArray(col,i);
  }
  geometry.setAttribute('color',new T.BufferAttribute(col,3));
  mat.art?.survey(columns,pos,bottom);
  const mesh=new T.Mesh(geometry,mat.terrain??finish({},true));
  mesh.receiveShadow=mesh.castShadow=true; parent.add(mesh);
  return groundSampler({pos,columns});
}

// Tiered sprays of branches with an irregular, serrated silhouette.
function fir(){
  const p=[],colors=[],r=random(215);
  const tri=(a,b,c,f)=>{p.push(...a,...b,...c);for(let j=0;j<3;j++)colors.push(f,f,f);};
  for(let l=0;l<5;l++){
    const radius=(1-l*.164)*.261, y=.13+l*.162;
    const prev=[];
    for(let i=0;i<14;i++){
      const t=i*TAU/14+l*1.74, w=radius*(i%2?.54:.76+r()*.27);
      prev.push([w*Math.sin(t),y+r()*.043+(i%2?.097:0),w*Math.cos(t)]);
    }
    for(let i=0;i<14;i++){
      const v=prev[i],w=prev[(i+1)%14];
      tri(v,w,[0,y+.36-.02*l,0],(.67+.154*l)*(.71+.5*r()));
      tri(w,v,[0,y+.035,0],.22);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals(); return geo;
}

// Repeated boulders and trunks used to duplicate tens of thousands of
// vertices. Store only their transforms, in the same order as the forest.
function standing(parent,geometry,material,items,place){
  const mesh=new T.InstancedMesh(geometry,material,items.length);
  const o=new T.Object3D(),color=new T.Color();
  items.forEach((item,i)=>{
    const tint=place(o,item);
    o.updateMatrix();
    mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,color.setHex(tint));
  });
  mesh.castShadow=mesh.receiveShadow=true;
  parent.add(fixedInstances(mesh));
  return mesh;
}

function woods(parent,surface,{grove,rocks}){
  const out=new Batch(),rock=mat.art?.crag()??new T.IcosahedronGeometry(1,0);
  if(mat.art){
    // Preserve the original flat per-rock tint and the snow landing map.
    rock.deleteAttribute('color');
    const boulders=standing(parent,rock,mat.terrain,rocks,(o,[c,x,y,z,w,h,d,r])=>{
      o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(...r,'YXZ');
      return c;
    });
    boulders.userData.collectSnow=true;
  }else for(const item of rocks)out.part(rock,mat.outdoor,...item);
  // The tall fir next to the willow steps is seen from under its branches.
  if(mat.art)grove=grove.filter(tree=>{
    if(tree.h<6||Math.hypot(tree.x-willowGate.x,tree.z-willowGate.z)>6)return true;
    shoreFir(out,parent,tree);
    return false;
  });
  if(mat.art){
    const bole=new T.CylinderGeometry(.014/.029,1,1,5);
    standing(parent,bole,mat.plain,grove,(o,{x,y,z,h})=>{
      o.position.set(x,y+.12*h-.45,z);o.scale.set(h*.029,h*.5+2,h*.029);
      return 0x553120;
    });
    const count=grove.length;
    mat.art.saplings(grove,surface);
    for(const t of grove.slice(count)){
      out.cyl(t.x,t.y+.063*t.h-.21,t.z,t.h*.014,t.h*.032,t.h*.53+1.73,0x4b3424,mat.wood,6);
    }
  }else for(const {x,y,z,h} of grove)out.cyl(x,y+.12*h-.45,z,h*.014,h*.029,.5*h+2,0x553120,mat.plain,5);
  const mesh=new T.InstancedMesh(mat.art?.needleSprays()??fir(),mat.fir??finish({},true),grove.length);
  const temp=new T.Object3D(), color=new T.Color();
  grove.forEach(({x,y,z,h,tint,angle},i)=>{
    // A fir at the exposed edge of a wood has a narrower crown than
    // one at the water. Vary the habit without widening its clearance.
    const width=mat.art?h*(.693+.307*noise(.719*x,.74*z)):h;
    const depth=mat.art?h*(.781+.219*noise(.511*z,.412*x)):h;
    temp.position.set(x,y-Math.min(.85,.075*h),z);
    temp.scale.set(width,h,depth);temp.rotation.y=angle;temp.updateMatrix();
    mesh.setMatrixAt(i,temp.matrix);mesh.setColorAt(i,color.setHex(tint));
  });
  mesh.castShadow=mesh.receiveShadow=true;parent.add(fixedInstances(mesh,.14));
  out.build(parent);
}
export function valley(parent,buildings,unbuilt,prepared=null){
  if(unbuilt){
    const terrain=elevation(baseHeight);
    if(mat.art)sculptGorges(terrain);
    land(unbuilt,terrain);
  }
  const plan=prepared??planValley(!!mat.art);
  const surface=land(buildings,plan.mesh);
  woods(buildings,surface,plan);
  return surface;
}
