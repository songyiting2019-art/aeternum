import {areaIndex} from './runtime/area-index.js';

// Convex footprints are split along X. Grid buckets keep the exact line
// clipping affordable even when hundreds of small rooms share a graph.
export function decompose(paths,corners,y,id){
  const cuts=[...new Set(corners.map(p=>p.x))].sort((a,b)=>a-b);
  for(let i=1;i<cuts.length;i++){
    const x=cuts[i-1],end=cuts[i],mid=(x+end)/2;
    if(end-x<1e-8)continue;
    const bounds=[];
    for(let k=0;k<corners.length;k++){
      const a=corners[k],b=corners[(k+1)%corners.length];
      if((a.x-mid)*(b.x-mid)>=0)continue;
      const slope=(b.z-a.z)/(b.x-a.x);
      bounds.push({z:a.z+(x-a.x)*slope,slope});
    }
    const [n,s]=bounds.sort((a,b)=>a.z-b.z+(a.slope-b.slope)*(mid-x));
    paths.push([x,end,n.z,s.z,n.slope,s.slope,y,id]);
  }
}
export function navigator(paths,obstacles,points){
  const size=8,mesh=areaIndex(size),bins=areaIndex(size),waypoints=[];
  const {cell}=mesh;
  for(const [l,r,n,s,a=0,b=a,y,id] of paths){
    const p={l,r,n,s,a,b,y,id,stamp:-1};
    const lo=Math.min(n,n+(r-l)*a),hi=Math.max(s,s+(r-l)*b);
    mesh.addBounds(p,l-.0001,r+.0001,lo-.0001,hi+.0001);
  }
  mesh.compact();
  function on(p,x,z){
    return x>=p.l-1e-8&&x<=p.r+1e-8&&z>=p.n+(x-p.l)*p.a-1e-8&&z<=p.s+(x-p.l)*p.b+1e-8;
  }
  function valid(x,z){
    for(const p of mesh.at(x,z))if(on(p,x,z)){
      for(const [a,b,r] of obstacles)if((x-a)**2+(z-b)**2<r*r)return false;
      return true;
    }
    return false;
  }
  function floor(x,z){
    const list=mesh.at(x,z);
    for(let i=list.length-1;i>=0;i--){
      const p=list[i];
      if(p.y!==undefined&&on(p,x,z))return p;
    }
  }
  let stamp=0;
  // Clip the segment against each trapezoid; together they must cover
  // the whole line. Sampling only the middle would miss narrow door posts.
  function clear(a,b){
    const dx=b.x-a.x,dz=b.z-a.z,len=dx*dx+dz*dz;
    if(len<1e-10)return true;
    for(const [x,z,r] of obstacles){
      const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/len));
      if((a.x+t*dx-x)**2+(a.z+t*dz-z)**2<r*r)return false;
    }
    const hits=[];
    stamp++;
    const i0=cell(Math.min(a.x,b.x)),i1=cell(Math.max(a.x,b.x));
    const j0=cell(Math.min(a.z,b.z)),j1=cell(Math.max(a.z,b.z));
    for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
      for(const p of mesh.bucket(i,j)){
        if(p.stamp===stamp)continue;
        p.stamp=stamp;
        if(!dx&&(a.x<p.l-1e-8||a.x>p.r+1e-8))continue;
        let from=dx?Math.max(0,((dx>0?p.l:p.r)-a.x)/dx):0;
        let to=dx?Math.min(1,((dx>0?p.r:p.l)-a.x)/dx):1;
        if(to<from-1e-9)continue;
        const n=a.z-p.n-(a.x-p.l)*p.a,vn=dz-dx*p.a;
        const s=p.s+(a.x-p.l)*p.b-a.z,vs=dx*p.b-dz;
        if(Math.abs(vn)<1e-9&&n< -1e-8||Math.abs(vs)<1e-9&&s< -1e-8)continue;
        if(vn>1e-9)from=Math.max(from,-n/vn);
        if(vn< -1e-9)to=Math.min(to,-n/vn);
        if(vs>1e-9)from=Math.max(from,-s/vs);
        if(vs< -1e-9)to=Math.min(to,-s/vs);
        if(to>=from-1e-9)hits.push([from,to]);
      }
    }
    hits.sort((u,v)=>u[0]-v[0]);
    let end=0;
    for(const [lo,hi] of hits){
      if(lo>end+1e-8)return false;
      end=Math.max(end,hi);
      if(end>=1-1e-8)return true;
    }
    return false;
  }
  function nearby(p,r,visit){
    const i=cell(p.x),j=cell(p.z);
    for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++){
      for(const q of bins.bucket(i+dx,j+dz)){
        const d2=(p.x-q.x)**2+(p.z-q.z)**2;
        if(d2<(r*size)**2&&clear(p,q))visit(q,Math.sqrt(d2));
      }
    }
  }
  for(const {x,z} of points){
    if(!valid(x,z))continue;
    const p={x,z,edges:[],index:waypoints.length};
    nearby(p,3,(q,d)=>{p.edges.push([q,d]);q.edges.push([p,d]);});
    waypoints.push(p);bins.add(p,0);
  }
  bins.compact();
  // Cache the reverse tree for the selected address, including the cost
  // of entering from each visible corner. Tapped points are not retained.
  let cached=null;
  const cost=new Float64Array(waypoints.length),via=new Int32Array(cost.length);
  function target(end){
    if(cached?.x===end.x&&cached?.z===end.z)return;
    cost.fill(Infinity);via.fill(-1);
    const open=new Set();
    nearby(end,3,(q,d)=>{cost[q.index]=d;open.add(q);});
    while(open.size){
      let best=Infinity,p;
      for(const q of open)if(cost[q.index]<best){p=q;best=cost[p.index];}
      open.delete(p);
      for(const [q,d] of p.edges)if(best+d<cost[q.index]){
        cost[q.index]=best+d;via[q.index]=p.index;open.add(q);
      }
    }
    cached={x:end.x,z:end.z};
  }
  function route(start,end){
    if(!valid(end.x,end.z)||!valid(start.x,start.z))return [];
    if(Math.abs(start.x-end.x)+Math.abs(start.z-end.z)<32&&clear(start,end))return [end];
    target(end);
    let node=-1,min=Infinity;
    nearby(start,2,(q,d)=>{
      if(cost[q.index]+d<min){min=cost[q.index]+d;node=q.index;}
    });
    if(node<0)return [];
    const path=[];
    for(;node>=0;node=via[node]){
      const {x,z}=waypoints[node];
      path.push({x,z});
    }
    path.push(end);
    // Suppress collinear and nearly collinear survey marks when the
    // entire shortcut fits inside the walkable area.
    const result=[];
    let p=start;
    for(let i=0;i<path.length;i++){
      while(i+1<path.length&&clear(p,path[i+1]))i++;
      p=path[i];result.push(p);
    }
    return result;
  }
  return {floor,valid,clear,route};
}
