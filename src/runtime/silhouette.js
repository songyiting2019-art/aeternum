// Construct one alternate index stream for small projected parts. A ring
// is decimated along its own axes, retaining its seam, end points and caps.
// A bevel collapses to the *closed* uncut box, not six disjoint panels.
const simple=new WeakMap();

function ring(source,count,min){
  const n=Math.max(min,Math.round(count*.5));
  for(let i=0;i<=count;i++)source.push(Math.round(Math.round(i*n/count)*count/n));
}

export function reduced(geometry){
  const {type,parameters:p,index}=geometry;
  if(!index||!p)return null;
  const ids=[],u=[],v=[];
  if(type==='CylinderGeometry'&&p.heightSegments===1){
    ring(u,p.radialSegments,5);
    const row=u.length;
    for(let j=0;j<2;j++)for(const i of u)ids.push(i+j*row);
    // Capped cylinders use the shared centre layout from the mesh builder.
    const stride=row+1;
    if((geometry.attributes.position.count-ids.length)%stride)return null;
    while(ids.length<geometry.attributes.position.count){
      ids.push(ids.length);
      const start=ids.length;
      for(const i of u)ids.push(i+start);
    }
  }else{
    if(type==='SphereGeometry'){
      ring(u,p.widthSegments,6);ring(v,p.heightSegments,4);
    }else if(type==='TorusGeometry'){
      ring(u,p.tubularSegments,8);ring(v,p.radialSegments,4);
    }else if(type==='TubeGeometry'){
      ring(u,p.radialSegments,4);ring(v,p.tubularSegments,6);
    }else return null;
    if(u.length*v.length!==geometry.attributes.position.count)return null;
    for(const j of v)for(const i of u)ids.push(j*u.length+i);
  }
  const out=[],src=index.array;
  for(let i=0;i<src.length;i+=3){
    const a=ids[src[i]],b=ids[src[i+1]],c=ids[src[i+2]];
    if(a!==b&&b!==c&&a!==c)out.push(a,b,c);
  }
  return out.length&&out.length<index.count?new Uint32Array(out):null;
}

export function silhouette(area,base,start,geometry,transform,bevel){
  const {positions}=area;
  let index;
  if(bevel){
    const pos=geometry.attributes.position.array,m=transform.elements;
    // Place the six complete faces in a tail of the same vertex buffer.
    const first=positions.length/3;
    for(let i=0;i<pos.length;i+=3){
      const x=pos[i],y=pos[i+1],z=pos[i+2];
      positions.push(m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]);
    }
    area.panels.push(base,geometry.attributes.position.count);
    area.swaps.set(start,{base:first,tail:true,index:geometry.index.array});
    return;
  }
  if(!simple.has(geometry))simple.set(geometry,reduced(geometry));
  index=simple.get(geometry);
  if(index)area.swaps.set(start,{base,index});
}

// Duplicate only face attributes where an inset side needs a new corner.
// Everything else, including the rings, references the original vertices.
export function extendPanels(data,size,area,position){
  if(position){data.set(area.positions,area.count*3);return;}
  let offset=area.count*size;
  for(let i=0;i<area.panels.length;i+=2){
    const base=area.panels[i]*size,n=area.panels[i+1]*size;
    data.copyWithin(offset,base,base+n);
    offset+=n;
  }
}
