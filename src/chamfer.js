// Six inset panels, twelve edge strips and eight triangular corners.
// The strips share the panel normals, so light rolls continuously through
// the cut. Width is in metres and does not grow with the length of a beam.
export function bevelIndices(box){
  const {position:p,normal:n}=box.attributes,indices=[...box.index.array];
  const corners=Array.from({length:8},()=>[]),points=[];
  for(let i=0;i<p.count;i++){
    const id=Number(p.getX(i)>0)+2*Number(p.getY(i)>0)+4*Number(p.getZ(i)>0);
    const axis=n.getX(i)?0:n.getY(i)?1:2;
    corners[id][axis]=i;
    // A reference cut supplies the winding, independent of aspect ratio.
    points.push([p.getX(i)+n.getX(i)*.1,p.getY(i)+n.getY(i)*.1,p.getZ(i)+n.getZ(i)*.1]);
  }
  function triangle(i,j,k){
    const [x,y,z]=points[i],[a,b,c]=points[j],[u,v,w]=points[k];
    const out=x*(b*w-c*v)+y*(c*u-a*w)+z*(a*v-b*u);
    if(out>0)indices.push(i,j,k);
    else indices.push(i,k,j);
  }
  corners.forEach((c,id)=>{
    triangle(...c);
    for(let d=0;d<3;d++){
      if(id&(1<<d))continue;
      const next=corners[id|(1<<d)],a=(d+1)%3,b=(d+2)%3;
      triangle(c[a],c[b],next[a]);triangle(next[b],next[a],c[b]);
    }
  });
  return new Uint16Array(indices);
}
