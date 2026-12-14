// npm ci && npm run build. Only the assets in dist/ are deployed.
const fs=require('node:fs');
const path=require('node:path');
const zlib=require('node:zlib');
const crypto=require('node:crypto');
const assert=require('node:assert/strict');
const esbuild=require('esbuild');
const {compactCrown}=require('./compact.cjs');
const root=path.resolve(__dirname,'..');
const src=path.join(root,'src');
const out=path.join(root,'dist');
const digest=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const read=name=>fs.readFileSync(path.join(src,name),'utf8');

// Web maps are derived from the original materials, not the compressed
// authoring copies. A local material edit must invalidate its web map.
function textures(){
  const index=require('./textures/index.json');
  const assets={};
  for(const file of fs.readdirSync(path.join(root,'finish')).sort()){
    if(!/^[a-z-]+\.webp$/.test(file))continue;
    const name=path.basename(file,'.webp');
    const web=index[name];
    let bytes=fs.readFileSync(path.join(root,'finish',file));
    let ext='.webp';
    if(web && web.source===digest(bytes)){
      assert(web.file===name+'.avif'||web.file===file);
      bytes=fs.readFileSync(path.join(__dirname,'textures',web.file));
      ext=path.extname(web.file);
    }else if(web){
      console.warn('Changed material, serving the new original:',file);
    }
    assets[name]={url:'./finish/'+name+'-'+digest(bytes).slice(0,10)+ext,bytes};
  }
  for(const name of Object.keys(index))assert(assets[name],'Missing material '+name);
  assert(assets.margins,'Missing height map');
  return assets;
}
function rendererImports(){
  // Re-export precisely the static members referenced through atelier's
  // shared T namespace. Fail on computed access rather than dropping a type.
  const names=new Set();
  for(const name of fs.readdirSync(src,{recursive:true}).filter(n=>n.endsWith('.js'))){
    const body=read(name);
    assert(!/\bT\s*\[/.test(body),'Computed Three.js access in '+name);
    for(const m of body.matchAll(/\bT\.(\w+)/g))names.add(m[1]);
  }
  return [...names].sort().join(',');
}
function pack(map){
  const imports=rendererImports();
  return {
    name:'aeternum',
    setup(build){
      build.onResolve({filter:/\/vendor\/three\.module\.min\.js$/},args=>{
        if(args.namespace!=='three-exports')return {path:'renderer',namespace:'three-exports'};
      });
      build.onLoad({filter:/.*/,namespace:'three-exports'},()=>({
        contents:"export {"+imports+"} from '../vendor/three.module.min.js';",
        resolveDir:src
      }));
      build.onLoad({filter:/\/crown\.js$/},()=>({contents:compactCrown(read('crown.js'))}));
      build.onLoad({filter:/\/texture-url\.js$/},()=>({contents:
        'const files='+JSON.stringify(map)+';'+
        'export function textureURL(key){return new URL(files[key],import.meta.url)}'}));
      // Trigger fetches while the module graph and terrain are being prepared.
      // Loading a painted comparison or a layout survey never requests maps.
      build.onLoad({filter:/\/prepare\.js$/},()=>({resolveDir:src,contents:read('prepare.js')+'\n'+
        "import {textureURL} from './look/texture-url.js';"+
        "import {stageBitmap} from './runtime/bitmaps.js';"+
        "const q=new URLSearchParams(location.search);"+
        "if(q.get('view')!=='base'&&q.get('look')!=='painted'&&typeof createImageBitmap==='function'){"+
        "for(const key of "+JSON.stringify(Object.keys(map))+")stageBitmap(textureURL(key).href);}"}));
    }
  };
}
function summarize(files){
  let total=0,gzip=0,images=0;
  for(const [name,bytes] of files){
    total+=bytes.length;
    if(/\.(?:html|css|js)$/.test(name))gzip+=zlib.gzipSync(bytes,{level:9}).length;
    else{images+=bytes.length;gzip+=bytes.length;}
  }
  return {files:files.size,total,gzip,images};
}
async function run(){
  const assets=textures();
  const map=Object.fromEntries(Object.entries(assets).map(([name,a])=>[name,a.url]));
  const result=await esbuild.build({
    entryPoints:['app','prepare','valley-worker','paving-worker'].map(name=>path.join(src,name+'.js')),
    outdir:out,format:'esm',target:'es2021',charset:'utf8',legalComments:'inline',
    bundle:true,splitting:true,minify:true,write:false,plugins:[pack(map)]
  });
  const files=new Map(Object.values(assets).map(a=>[a.url,a.bytes]));
  const modules=[];
  for(const {path:dest,contents} of result.outputFiles){
    const url='./'+path.relative(out,dest);
    files.set(url,Buffer.from(contents));
    if(url!=='./valley-worker.js'&&url!=='./prepare.js')modules.push(url);
  }
  // Start the terrain worker's fetch alongside the renderer. Otherwise a
  // cold HTTP/1.1 connection pool can queue the worker behind all the maps.
  // prepare.js already has a module script in the head.
  modules.sort((a,b)=>files.get(b).length-files.get(a).length);
  assert(files.has('./valley-worker.js'));
  modules.unshift('./valley-worker.js');
  const preload=modules.map(url=>'<link rel="modulepreload" href="'+url+'">');
  const css=esbuild.transformSync(read('../style.css'),{loader:'css',minify:true,charset:'utf8'}).code.trim();
  const html=read('../index.html').replace(/<link rel="modulepreload"[^>]*>\s*/g,'')
    .replaceAll('src="./src/', 'src="./')
    .replace('<link rel="stylesheet" href="./style.css">',preload.join('')+'<style>'+css+'</style>')
    .replace(/>\s+</g,'><').trim();
  assert(html.includes('./prepare.js')&&html.includes('./app.js')&&html.includes('<style>'));
  files.set('./index.html',Buffer.from(html));
  const text=name=>fs.readFileSync(path.join(root,name),'utf8');
  const notice=text('NOTICE')
    .replace('See LICENSE.','').replace('vendor/three.module.min.js','bundled ES modules')
    .replace('vendor/three.LICENSE.txt','the Three.js license below')
    .replace('finish/<prefix>-{diff,nor,arm}.webp','finish/')
    .replace('resized and converted to WebP','optimized for delivery in AVIF or WebP');
  files.set('./NOTICE.txt',Buffer.from([notice,text('LICENSE'),text('vendor/three.LICENSE.txt')].join('\n')));
  // Never deploy files added outside the build, even when reusing dist/.
  const manifest=path.join(root,'.cache','web-files.json');
  const previous=fs.existsSync(manifest)?JSON.parse(fs.readFileSync(manifest,'utf8')):{};
  if(fs.existsSync(out)){
    assert(!fs.lstatSync(out).isSymbolicLink());
    for(const name of fs.readdirSync(out,{recursive:true})){
      const file=path.join(out,name);
      const stat=fs.lstatSync(file);
      if(stat.isDirectory()&&name==='finish')continue;
      assert(stat.isFile()&&previous['./'+name.split(path.sep).join('/')]===digest(fs.readFileSync(file)),
        'Unexpected or changed build file: '+name);
    }
  }
  for(const [name,bytes] of files){
    assert(/^\.\/(?:finish\/)?[a-zA-Z0-9_-]+\.(?:html|js|webp|avif|txt)$/.test(name),name);
    if(/\.(?:js|html)$/.test(name)){
      for(const [,url] of bytes.toString().matchAll(/['"](\.\/[a-zA-Z0-9./_-]+\.(?:js|avif|webp))['"]/g)){
        assert(files.has(url),'Unresolved '+url+' in '+name);
      }
    }
  }
  fs.mkdirSync(path.dirname(manifest),{recursive:true});
  fs.mkdirSync(path.join(out,'finish'),{recursive:true});
  for(const name of Object.keys(previous)){
    if(files.has(name)||!/^\.\/(?:finish\/)?[a-zA-Z0-9_.-]+$/.test(name))continue;
    const file=path.join(out,name);
    if(fs.existsSync(file))fs.unlinkSync(file);
  }
  for(const [name,data] of files)fs.writeFileSync(path.join(out,name),data);
  fs.writeFileSync(manifest,JSON.stringify(Object.fromEntries([...files].map(([name,b])=>[name,digest(b)]))));
  console.log(summarize(files));
}
run().catch(e=>{console.error(e);process.exitCode=1;});
