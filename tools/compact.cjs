// Encode the rounded Blender export as exact signed deltas. Validate the
// decoder at build time. This also keeps the material groups in source order.
const assert=require('node:assert/strict');
function restore(encoded,stride,scale){
  const raw=atob(encoded),output=[];
  for(let i=0;i<raw.length;){
    let n=0,shift=0,byte;
    do{byte=raw.charCodeAt(i++);n|=(byte&127)<<shift;shift+=7;}while(byte&128);
    const prev=output[output.length-stride]??0;
    output.push(prev+((n>>>1)^-(n&1)));
  }
  return scale===1?output:output.map(n=>n/scale);
}
function encode(values,stride=1,scale=1){
  const bytes=[];
  values.forEach((value,i)=>{
    const n=Math.round(value*scale)-Math.round((values[i-stride]??0)*scale);
    let delta=((n<<1)^(n>>31))>>>0;
    while(delta>=128){bytes.push((delta&127)|128);delta>>>=7;}
    bytes.push(delta);
  });
  const encoded=Buffer.from(bytes).toString('base64');
  assert.deepEqual(restore(encoded,stride,scale),values.map(v=>v||0));
  return 'restore('+JSON.stringify(encoded)+','+stride+','+scale+')';
}
function compactCrown(text){
  const data=JSON.parse(text.split('export default ')[1].trim().replace(/;$/,''));
  return [restore.toString(),'export default {vertices:',encode(data.vertices,3,1e4),
    ',indices:[',data.indices.map(v=>encode(v)).join(','),'],colors:',JSON.stringify(data.colors),'};'].join('');
}

module.exports={compactCrown};
