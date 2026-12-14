import * as T from '../../vendor/three.module.min.js';

// Align to whole steps in world space. Editing or translating a lighting
// layout never requires rebuilding a shader with new world coordinates.
export function lightBounds(list,step,padding=()=>0){
  if(!(step>0&&Number.isFinite(step)))throw new RangeError('Invalid light tile size');
  if(!list.length)return {west:0,north:0,cols:1,rows:1,step};
  let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
  for(const light of list){
    const {x,z}=light.p,r=light.radius+padding(light);
    x0=Math.min(x0,x-r);x1=Math.max(x1,x+r);
    z0=Math.min(z0,z-r);z1=Math.max(z1,z+r);
  }
  const i=Math.floor(x0/step),j=Math.floor(z0/step);
  return {west:i*step,north:j*step,step,
    cols:Math.max(1,Math.ceil(x1/step)-i),rows:Math.max(1,Math.ceil(z1/step)-j)};
}

// A tile includes every sphere of influence intersecting it, plus a
// conservative margin supplied by the caller for non-stationary sources.
// ID zero terminates the list. Fit the smallest unsigned element type.
export function lightGrid(list,{step,cols,rows,west,north},padding=()=>0){
  const cells=Array.from({length:cols*rows},()=>[]);
  for(const light of list){
    const {index,p,radius}=light;
    const gx=(p.x-west)/step,gz=(p.z-north)/step,r=(radius+padding(light))/step;
    for(let j=Math.max(0,Math.floor(gz-r));j<Math.min(rows,gz+r);j++){
      for(let i=Math.max(0,Math.floor(gx-r));i<Math.min(cols,gx+r);i++){
        const x=Math.max(0,Math.abs(i+.5-gx)-.5),z=Math.max(0,Math.abs(j+.5-gz)-.5);
        if(x*x+z*z<r*r)cells[j*cols+i].push(index);
      }
    }
  }
  // One component per lookup. Avoid dynamic indexing of an RGBA vector
  // inside the fragment loop and padding each cell to a multiple of four.
  const stride=cells.reduce((peak,cell)=>Math.max(peak,cell.length),1);
  const maximum=list.reduce((n,socket)=>Math.max(n,socket.index),0);
  const Index=maximum<256?Uint8Array:maximum<65536?Uint16Array:Uint32Array;
  const format=maximum<256?T.UnsignedByteType:maximum<65536?T.UnsignedShortType:T.UnsignedIntType;
  const data=new Index(cols*rows*stride);
  for(let i=0;i<cells.length;i++)data.set(cells[i],i*stride);
  const texture=new T.DataTexture(data,cols*stride,rows,T.RedIntegerFormat,format);
  texture.needsUpdate=true;
  return {texture,stride};
}
