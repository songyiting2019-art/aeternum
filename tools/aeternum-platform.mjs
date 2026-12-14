// Reusable globe and its isolated example. Paths are relative to src/.
import {writeFileSync, readFileSync, statSync, mkdirSync, copyFileSync, readdirSync} from 'node:fs';
import {dirname, join, resolve, relative, sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../', import.meta.url));
const src=join(root,'src');
const three='vendor/three.module.min.js';
const runtime=readdirSync(join(src,'runtime')).filter(n=>n.endsWith('.js')).map(n=>'runtime/'+n);
export const core=[
  // Building and drawing: batches, cached shapes, culling, shadows, worker packets.
  ...runtime,'atelier.js','math.js','chamfer.js','batch-areas.js','polyline.js','mirror-plane.js','ripples.js',
  // The glass globe: sky, glass, foot, weather, day and night, its two brass dials.
  'globe.js','globe-size.js','movement.js','chimes.js','look/brass.js','look/carving.js',
  'look/dial-enamel.js','look/dial-inlay.js','look/dial-register.js','look/dial-signs.js','look/snowstorm.js',
  // Sun, sky light and shadow filtering for the finished look (art.illuminate).
  'look/daylight.js',
  // Hands on the globe: magnifier zoom, touch stick, shaking the phone.
  'zoom.js','touch.js','motion.js',
  // The smallest world that runs on the platform alone.
  'platform-demo.js','platform-demo.html'
];

function verify(){
  const allowed=new Set([...core.map(f=>'src/'+f),three]);
  for(const path of allowed){
    const file=join(root,path);
    if(!statSync(file).isFile())throw Error('Missing file: '+path);
    if(path===three)continue;
    const source=readFileSync(file,'utf8');
    const imports=/(?:\bfrom\s*|\bimport\s*(?:\(\s*)?|\bnew URL\(\s*|\bsrc\s*=\s*)['"]([^'"]+)['"]/g;
    for(const [,url] of source.matchAll(imports)){
      const target=relative(root,resolve(dirname(file),url)).split(sep).join('/');
      if(!url.startsWith('.')||!allowed.has(target))throw Error(path+' -> '+url+' is outside the platform');
    }
  }
  return allowed;
}

function exportPlatform(target){
  if(!target)throw Error('Expected an empty output directory');
  const files=verify();
  const dest=resolve(target);
  mkdirSync(dest,{recursive:true});
  if(readdirSync(dest).length)throw Error('Destination is not empty: '+dest);
  for(const path of [...files,'vendor/three.LICENSE.txt','LICENSE']){
    const file=join(dest,path);
    mkdirSync(dirname(file),{recursive:true});
    copyFileSync(join(root,path),file);
  }
  const page=readFileSync(join(src,'platform-demo.html'),'utf8');
  writeFileSync(join(dest,'index.html'),page.replace('./platform-demo.js','./src/platform-demo.js'),{flag:'wx'});
  console.log('Platform exported to '+dest);
}

if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [mode,arg]=process.argv.slice(2);
  if(mode==='check'){
    verify();
    console.log(core.length+' platform files verified');
  }else if(mode==='export')exportPlatform(arg);
  else throw Error('Usage: check | export <empty directory>');
}
