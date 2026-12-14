// Preload and consumption share a single fetch and decode. A bitmap transfers
// to exactly one texture because its owner closes it after the GPU upload.
const staged=new Map();

async function read(url){
  const response=await fetch(url);
  if(!response.ok)throw new Error('HTTP '+response.status+' '+url);
  return createImageBitmap(await response.blob(),{
    imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'
  });
}

export function stageBitmap(url){
  // A failure can precede creation of the material. Keep it for the consumer
  // to retry or report, including when the request rejects immediately.
  if(!staged.has(url))staged.set(url,read(url).then(bitmap=>({bitmap}),error=>({error})));
}

export async function takeBitmap(url){
  const request=staged.get(url);
  if(!request)return read(url);
  staged.delete(url);
  const result=await request;
  if('error' in result)throw result.error;
  return result.bitmap;
}
