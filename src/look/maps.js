import {T} from '../atelier.js';
import {textureURL} from './texture-url.js';
import {takeBitmap} from '../runtime/bitmaps.js';
import {weavePixels,weaveSize} from './textiles.js';
import {wavePixels,waveSize} from './wave-field.js';

// Material identities are needed to assemble meshes, pixel data is only
// needed to draw. Keep decoding off the critical path through town assembly.
const bitmapSupport=typeof createImageBitmap==='function';
const fallback=bitmapSupport?null:new T.ImageLoader();
const read=url=>bitmapSupport?takeBitmap(url):fallback.loadAsync(url);
async function decode(url){
  try{return await read(url);}
  catch(error){
    if(!(error instanceof TypeError||error?.type==='error'))throw error;
    console.warn('贴图连接中断，重试一次。',url,error);
    return read(url);
  }
}
export function surfaceMaps(baking){
  const pending=[],ready=[];
  let failed;
  function load(name,repeat=false,anisotropy=4){
    const texture=new T.Texture();
    texture.flipY=!bitmapSupport;
    if(repeat)texture.wrapS=texture.wrapT=T.RepeatWrapping;
    texture.anisotropy=anisotropy;
    if(!baking){
      const url=textureURL(name);
      pending.push(decode(url.href).then(image=>{
        texture.image=image;
        texture.needsUpdate=true;
        ready.push(texture);
      },error=>{failed??=error;}));
    }
    return texture;
  }
  function maps(name,packed=true){
    const map=load(name+'-diff',true);
    map.colorSpace=T.SRGBColorSpace;
    return {map,normalMap:load(name+'-nor',true),roughnessMap:packed?load(name+'-arm',true,2):null};
  }
  // Upload completed images between construction stages. The last call
  // waits for the rest. Never block an earlier stage on a remote image.
  function* upload(renderer,final=true){
    if(final)yield Promise.all(pending);
    if(failed)throw failed;
    while(ready.length){
      const texture=ready.pop();
      renderer.initTexture(texture);
      // Context restoration reloads the scene, so bitmaps are single-use.
      texture.image.close?.();
      yield;
    }
    if(final)pending.length=0;
  }
  return {load,maps,upload};
}

// Both maps are normally transferred from the terrain worker. Recreate the
// exact same fields here for browsers without workers.
export function textiles(pixels=weavePixels()){
  const size=weaveSize;
  const tex=new T.DataArrayTexture(pixels,size,size,4);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
  tex.generateMipmaps=true;tex.needsUpdate=true;
  return tex;
}

export function waveAtlas(data=wavePixels()){
  const n=waveSize;
  const map=new T.DataTexture(data,n,n,T.RGBAFormat);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}
