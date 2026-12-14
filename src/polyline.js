// Plain 2D polyline helpers. Points are [x,z] pairs.

// Cut an edge that runs along +X to the stretch between l and r.
export function sliceEdge(edge,l,r){
  const result=[];
  for(let i=1;i<edge.length;i++){
    const [x,z]=edge[i-1],[u,v]=edge[i];
    if(u<=l||x>=r)continue;
    const at=a=>[a,z+(v-z)*(a-x)/(u-x)];
    if(!result.length)result.push(at(Math.max(l,x)));
    result.push(at(Math.min(r,u)));
  }
  return result;
}

// Move every point sideways by d. At a bend the two offset lines meet
// in one shared point instead of crossing.
export function offset(edge,d){
  const normals=edge.slice(1).map(([u,v],i)=>{
    const [x,z]=edge[i],len=Math.hypot(u-x,v-z);
    return [(z-v)/len,(u-x)/len];
  });
  return edge.map(([x,z],i)=>{
    const [a,b]=normals[Math.max(0,i-1)],[c,e]=normals[Math.min(i,normals.length-1)];
    const k=d/(1+a*c+b*e);
    return [x+(a+c)*k,z+(b+e)*k];
  });
}
