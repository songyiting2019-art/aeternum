// Build local runtime textures from the original Poly Haven CC0 maps.
// Run once with node tools/build-aeternum-materials.mjs. Needs curl & cwebp.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const archive=fileURLToPath(new URL('../.cache/polyhaven/',import.meta.url));
const output=fileURLToPath(new URL('../finish/',import.meta.url));
for(const dir of [archive,output])mkdirSync(dir,{recursive:true});
const sets=[
  ['walnut','european_walnut_veneer_04',1024],
  ['burl','natural_walnut_veneer',1024],
  ['cobbles','cobblestone_floor_08',1024],
  ['masonry','stone_wall_05',768],
  ['slate','roof_slates_02',768],
  ['lime','plaster_grey_04',512],
  ['cliff','rock_face_03',768],
  ['grass','aerial_grass_rock',512]
];
function fetchData(url){
  return execFileSync('curl',['-fLsS','--max-time','45','--retry','2','--proto','=https',
    '-A','AeternumLocalArtPreview/1.0',url],{maxBuffer:8*1024*1024});
}
const license='https://polyhaven.com/license';
for(const [name,id,size] of sets){
  if(process.argv.length>2&&!process.argv.slice(2).includes(name))continue;
  const index=archive+id+'.json';
  if(!existsSync(index)){
    const files=JSON.parse(fetchData('https://api.polyhaven.com/files/'+id));
    const maps={diff:files.Diffuse['1k'].jpg,nor:files.nor_gl['1k'].jpg};
    if(!['grass','cliff','lime'].includes(name))maps.arm=files.arm['1k'].jpg;
    writeFileSync(index,JSON.stringify({name,source:'https://polyhaven.com/a/'+id,license,maps},null,2)+'\n');
  }
  for(const [kind,{url,md5}] of Object.entries(JSON.parse(readFileSync(index)).maps)){
    if(new URL(url).hostname!=='dl.polyhaven.org')throw Error('Invalid download host');
    const file=archive+url.split('/').pop(), dst=output+name+'-'+kind+'.webp';
    const data=existsSync(file)?readFileSync(file):fetchData(url);
    if(createHash('md5').update(data).digest('hex')!==md5)throw Error('Checksum mismatch '+file);
    if(!existsSync(file))writeFileSync(file,data);
    const n=kind==='arm'?512:size;
    execFileSync('cwebp',['-quiet','-q',kind==='nor'? '91':'84','-sharp_yuv','-m','6',
      '-resize',String(n),String(n),file,'-o',dst]);
    console.log(name,kind,readFileSync(dst).length);
  }
}
