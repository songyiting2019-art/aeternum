// Broad phase for static footprints on the horizontal plane. Preserve
// insertion order for ties, weighted sums and seeded placement decisions.
export function areaIndex(size){
  if(!Number.isFinite(size)||size<=0)throw new RangeError('Invalid spatial cell size');
  const rows=new Map(),empty=Object.freeze([]);
  const cell=x=>Math.floor(x/size);
  let slots=null,leftEdge=Infinity,top=Infinity,width=0,height=0;
  function add(item,radius,depth=radius){
    addBounds(item,item.x-radius,item.x+radius,item.z-depth,item.z+depth);
  }
  function addBounds(item,x0,x1,z0,z1){
    const left=cell(x0),right=cell(x1),lo=cell(z0),hi=cell(z1);
    slots=null;
    for(let i=left;i<=right;i++){
      if(!rows.has(i))rows.set(i,new Map());
      const row=rows.get(i);
      for(let j=lo;j<=hi;j++){
        if(!row.has(j))row.set(j,[]);
        row.get(j).push(item);
      }
    }
  }
  // Hot static areas get one indexed read. Derive the stride from the
  // occupied cells. For distant islands the sparse rows are cheaper.
  function compact(){
    if(!rows.size||slots)return;
    let right=-Infinity,bottom=-Infinity,n=0;
    for(const [x,row] of rows){
      leftEdge=Math.min(x,leftEdge);right=Math.max(x,right);
      for(const z of row.keys()){
        top=Math.min(z,top);bottom=Math.max(z,bottom);n++;
      }
    }
    width=right-leftEdge+1;height=bottom-top+1;
    if(!n||width*height>n*4)return;
    slots=new Array(width*height).fill(empty);
    for(const [x,row] of rows)for(const [z,list] of row)
      slots[(z-top)*width+x-leftEdge]=list;
  }
  function bucket(i,j){
    if(!slots)return rows.get(i)?.get(j)??empty;
    const x=i-leftEdge,z=j-top;
    return x>=0&&x<width&&z>=0&&z<height?slots[z*width+x]:empty;
  }
  const at=(x,z)=>bucket(cell(x),cell(z));
  return {add,addBounds,at,bucket,cell,compact};
}
