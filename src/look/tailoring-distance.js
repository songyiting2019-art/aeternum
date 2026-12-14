import {T} from '../atelier.js';

// Distant wool, buttons and faces share their full-resolution vertices,
// weights and seam coordinates with the close view. Only a compact second
// index is needed. Merge rings within a part, never across a material seam.
const simplified=new WeakMap();
export function distantPart(geo){
  if(simplified.has(geo))return simplified.get(geo);
  const p=geo.parameters;
  const snap=(i,n,max)=>{
    if(n<=max)return i;
    return Math.round(Math.round(i*max/n)*n/max);
  };
  let reduce;
  if(geo.type==='SphereGeometry'||geo.type==='TorusGeometry'){
    const w=p.widthSegments??p.tubularSegments,h=p.heightSegments??p.radialSegments;
    reduce=i=>snap(Math.floor(i/(w+1)),h,6)*(w+1)+snap(i%(w+1),w,10);
  }else if(geo.type==='LatheGeometry'){
    const rows=p.points.length;
    reduce=i=>snap(Math.floor(i/rows),p.segments,16)*rows+i%rows;
  }else return null;
  const indices=geo.index.array,low=[];
  for(let i=0;i<indices.length;i+=3){
    const a=reduce(indices[i]),b=reduce(indices[i+1]),c=reduce(indices[i+2]);
    if(a!==b&&b!==c&&a!==c)low.push(a,b,c);
  }
  const result=low.length<indices.length?new Uint16Array(low):null;
  simplified.set(geo,result);
  return result;
}
export function silhouette(original,parts){
  const g=new T.BufferGeometry();
  for(const [id,attr] of Object.entries(original.attributes))g.setAttribute(id,attr);
  const full=original.index.array;
  const size=parts.reduce((sum,p)=>sum+p.low.length-(p.end-p.start),full.length);
  const reduced=new full.constructor(size);
  let read=0,write=0;
  for(const {start,end,base,low} of parts){
    reduced.set(full.subarray(read,start),write);write+=start-read;
    for(const v of low)reduced[write++]=base+v;
    read=end;
  }
  reduced.set(full.subarray(read),write);
  g.setIndex(new T.BufferAttribute(reduced,1));
  return g;
}
