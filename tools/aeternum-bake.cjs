// With the local server running, use node tools/aeternum-bake.cjs output/light [samples].
// Builds the real scene offscreen with no renderer, no second modelling file.
// The only output shipped to the site is visibility and indirect light atlases.
const {chromium}=require('playwright');
const fs=require('node:fs');
const {resolve,join}=require('node:path');
const {execFileSync}=require('node:child_process');
const {strict:assert}=require('node:assert');
const root=resolve(__dirname,'..'),dir=resolve(process.argv[2]||'output/light');
const samples=Number(process.argv[3]||64);
assert(Number.isInteger(samples)&&samples>=4&&samples<=512);
fs.mkdirSync(dir,{recursive:true});
async function survey(){
  const [{T,assemble,buildNow},{palette},{town},{valley},{castle,castleBridge}]=await Promise.all(
    ['atelier','look/materials','town','valley','castle'].map(f=>import('./'+f+'.js')));
  const materials=await palette({extensions:{has(){return true;}}},{baking:true});
  const scene=new T.Group();
  assemble(materials,()=>{
    const buildings=new T.Group();scene.add(buildings);
    const land=valley(scene,buildings,null);
    castleBridge(scene);buildNow(castle(buildings));buildNow(town(scene,buildings,land));
  });
  scene.updateMatrixWorld();
  const names=new Map(Object.entries(materials).map(([k,v])=>[v,k]));
  const matrix=new T.Matrix4(),local=new T.Matrix4(),points=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
  const a=new T.Vector3(),b=new T.Vector3(),lo=new T.Vector3(),hi=new T.Vector3();
  const clump=new T.IcosahedronGeometry(.746,0);
  const chunks=[];
  let piece=new Float32Array(13*20480),n=0,count=0;
  const tint=new T.Color(),instance=new T.Color();
  function emit(tag){
    const [p,q,r]=points;
    lo.copy(p).min(q).min(r);hi.copy(p).max(q).max(r);
    if(hi.y<-.42||lo.y>52||hi.x< -135||lo.x>134||lo.z>102||hi.z< -71)return;
    // Reject tiny metalwork. Windows, gutters and the first step still cast.
    a.subVectors(q,p).cross(b.subVectors(r,p));
    if(a.lengthSq()<(tag===0?.000008:.00000002))return;
    if(n===piece.length){chunks.push(piece);piece=new Float32Array(13*20480);n=0;}
    for(const v of points){piece[n++]=v.x;piece[n++]=v.y;piece[n++]=v.z;}
    piece[n++]=tag;
    piece[n++]=tint.r;piece[n++]=tint.g;piece[n++]=tint.b;
    count++;
  }
  scene.traverseVisible(o=>{
    if(!o.isMesh||!o.castShadow)return;
    const key=names.get(o.material);
    if(!key||['room','lit','socket','glaze','pane','sails'].includes(key))return;
    const tag=key==='terrain'?1:key==='paving'?2:key==='dressed'?3:key==='spray'?4:0;
    const geo=key==='spray'?clump:o.geometry;
    const pos=geo.attributes.position,ix=geo.index?.array;
    const colors=geo.attributes.color;
    // The appended silhouette for a distant pass occupies the same
    // space as the near mesh. Only survey the original triangles.
    const end=geo.userData.tiers?.[1]??Math.min(geo.drawRange.count,ix?ix.length:pos.count);
    for(let j=0;j<(o.isInstancedMesh?o.count:1);j++){
      matrix.copy(o.matrixWorld);
      if(o.isInstancedMesh){o.getMatrixAt(j,local);matrix.multiply(local);}
      if(o.instanceColor)o.getColorAt(j,instance);
      else instance.set(0xffffff);
      for(let i=0;i<end;i+=3){
        if(colors)tint.fromBufferAttribute(colors,ix?ix[i]:i);
        else tint.copy(o.material.color||instance);
        if(colors||o.material.color)tint.multiply(instance);
        for(let k=0;k<3;k++)points[k].fromBufferAttribute(pos,ix?ix[i+k]:i+k).applyMatrix4(matrix);
        emit(tag);
      }
    }
  });
  chunks.push(piece.slice(0,n));
  window.readPiece=i=>{
    const bytes=new Uint8Array(chunks[i].buffer);
    const s=[];
    for(let j=0;j<bytes.length;j+=16384)s.push(String.fromCharCode(...bytes.subarray(j,j+16384)));
    return btoa(s.join(''));
  };
  return {length:chunks.length,count};
}
async function collect(file){
  const origin='http://127.0.0.1:'+Number(process.env.PORT||8127)+'/src/';
  const b=await chromium.launch({headless:true});
  const c=await b.newContext();
  try{
    const p=await c.newPage();
    await p.route(origin+'bake.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>山城采光</title>'}));
    await p.goto(origin+'bake.html');
    const {count,length}=await p.evaluate(survey);
    console.log('Casting from',count,'triangles');
    const fd=fs.openSync(file,'w');
    try{
      for(let i=0;i<length;i++){
        const data=Buffer.from(await p.evaluate(j=>window.readPiece(j),i),'base64');
        fs.writeFileSync(fd,data);
      }
    }finally{fs.closeSync(fd);}
    assert.equal(fs.statSync(file).size,count*52);
  }finally{await c.close();await b.close();}
}
async function run(){
  const {sheets,pages,groundPlan}=await import('../src/look/exposure.js');
  const {cols,rows,width,height,foot}=pages;
  const records=[[cols,rows,width,height,foot,sheets.length],Object.values(groundPlan),
    ...sheets.map(s=>[s.x,s.y,s.z,s.nx,s.nz,s.width,s.height,s.rise])];
  fs.writeFileSync(join(dir,'survey.txt'),records.map(a=>a.join(' ')).join('\n'));
  const geo=join(dir,'triangles.bin');
  if(!process.env.REUSE_BAKE)await collect(geo);
  const binary=join(dir,'light-bake');
  execFileSync('clang++',['-std=c++17','-O3','-ffast-math',join(__dirname,'aeternum-light.cpp'),'-o',binary],{stdio:'inherit'});
  execFileSync(binary,[String(samples)],{cwd:dir,stdio:'inherit'});
  for(const name of ['eaves','lanes','return-walls','return-land','margins']){
    const target=join(dir,name+'.webp');
    execFileSync('cwebp',['-q',name.startsWith('return-')?'84':'91','-m','6','-quiet',join(dir,name+'.ppm'),'-o',target]);
    console.log(name,fs.statSync(target).size,'bytes');
    if(process.env.INSTALL_LIGHT==='yes')fs.copyFileSync(target,join(root,'finish',name+'.webp'));
  }
}
run().catch(e=>{console.error(e);process.exitCode=1;});
