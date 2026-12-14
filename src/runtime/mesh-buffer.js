// Recycle construction storage across buildings, never the GPU arrays.
// Keep coordinates in double precision until the last plane intersection.
// UVs and colours have the precision of their final float attributes.
const bins=new Map();
let pooled=0;
export function releaseScratch(){
  bins.clear();
  pooled=0;
}
function release(array){
  const bytes=array.byteLength;
  if(!bytes||bytes>4194304||pooled+bytes>16777216)return;
  let bin=bins.get(bytes);
  if(!bin)bins.set(bytes,bin=[]);
  if(bin.length<6){bin.push(array.buffer);pooled+=bytes;}
}
function grow(data,capacity){
  // Share small power-of-two slabs. Round larger requests to fixed blocks
  // to avoid doubling several multi-megabyte arrays at the same vertex.
  const size=capacity<65536?2**Math.ceil(Math.log2(capacity)):Math.ceil(capacity/16384)*16384;
  const buffer=bins.get(size*data.BYTES_PER_ELEMENT)?.pop();
  if(buffer)pooled-=buffer.byteLength;
  if(!buffer&&data.byteLength>=32768&&data.buffer.transfer){
    return new data.constructor(data.buffer.transfer(size*data.BYTES_PER_ELEMENT));
  }
  const next=new data.constructor(buffer??size);
  next.set(data);
  release(data);
  return next;
}
export class MeshBuffer {
  vertices=0;
  elements=0;
  mapped=0;
  positions=new Float64Array(0);
  normals=new Float32Array(0);
  colors=new Float32Array(0);
  texcoords=new Float32Array(0);
  indices=new Uint32Array(0);
  reserve(vertices,elements,mapped){
    const end=this.vertices+vertices;
    if(end*3>this.positions.length){
      const cap=Math.max(end*3,this.positions.length*1.4,192);
      this.positions=grow(this.positions,cap);
      this.normals=grow(this.normals,cap);
      this.colors=grow(this.colors,cap);
    }
    if(mapped&&this.mapped+vertices*2>this.texcoords.length){
      this.texcoords=grow(this.texcoords,Math.max(this.mapped+vertices*2,this.texcoords.length*1.4,128));
    }
    if(this.elements+elements>this.indices.length){
      this.indices=grow(this.indices,Math.max(this.elements+elements,this.indices.length*1.4,192));
    }
  }
  release(){
    release(this.positions);release(this.normals);release(this.colors);
    release(this.texcoords);release(this.indices);
  }
  // Views are valid until the next append. Callers editing existing vertices
  // can still access a tightly sized array, with no copy of the backing data.
  get p(){return this.positions.subarray(0,this.vertices*3);}
  get n(){return this.normals.subarray(0,this.vertices*3);}
  get c(){return this.colors.subarray(0,this.vertices*3);}
  get uv(){return this.texcoords.subarray(0,this.mapped);}
  get i(){return this.indices.subarray(0,this.elements);}
  split(a,b,f){
    this.reserve(1,0,this.mapped>0);
    const at=this.vertices++;
    for(const data of [this.positions,this.normals,this.colors,this.texcoords]){
      const width=data===this.texcoords?2:3;
      if(width===2&&!this.mapped)continue;
      for(let j=0;j<width;j++)data[at*width+j]=data[a*width+j]*(1-f)+data[b*width+j]*f;
    }
    if(this.mapped)this.mapped+=2;
    return at;
  }
  replaceIndices(values){
    this.elements=0;
    this.reserve(0,values.length,false);
    this.indices.set(values);
    this.elements=values.length;
  }
}
