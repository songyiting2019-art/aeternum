import {clamp,random} from '../math.js';
const TAU=2*Math.PI;

// A small seamless height field per weave. The GPU filters both the
// relief and the colour down to a single texel for distant walkers.
// R/G = tangent slope, B = dyed fibre, A = loose fibres / surface wear.
export const weaveSize=128;
export function weavePixels(){
  const size=weaveSize;
  const length=size*size,pixels=new Uint8Array(4*length*4);
  const rnd=random(62137),height=new Float32Array(length);
  const byte=v=>Math.round(255*clamp(v,0,1));
  const grain=(i,j)=>height[(i+size)%size+size*((j+size)%size)];
  function sheet(id,contrast,relief,surface){
    for(let i=0;i<length;i++){
      const u=(i%size+.5)/size,v=(Math.floor(i/size)+.5)/size;
      const loose=rnd()-.5;
      const h=surface(u,v)+loose*.113;
      height[i]=h;
      const k=4*(length*id+i);
      pixels[k+2]=byte(.5+contrast*h+loose*.214);
      pixels[k+3]=byte(.5+loose*.7+h*.14);
    }
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const k=4*(length*id+x+y*size);
      pixels[k]=byte(.5+relief*(grain(x-1,y)-grain(x+1,y)));
      pixels[k+1]=byte(.5+relief*(grain(x,y-1)-grain(x,y+1)));
    }
  }
  const cosine=t=>Math.cos(t*TAU);
  // Alternate the direction of the bias every few warp threads.
  sheet(0,.43,.354,(u,v)=>{
    const bias=Math.abs((u*4)%1-.5);
    return .38*cosine(16*v+bias*4)+.15*cosine(32*u)+.095*cosine(v*32)
      +.158*cosine(2*u)+.059*cosine(4*v+u*3);
  });
  // Two curving legs of each stockinette stitch. The short fibres
  // spiral around each strand, with a shadow underneath the loop.
  sheet(1,.52,.478,(u,v)=>{
    const x=(u*6)%1-.5,y=v*7;
    const reach=Math.abs(x),bend=y-2.44*reach+.064*cosine(u*6);
    const loop=cosine(bend),strand=cosine(6*bend-17*reach);
    const cross=Math.min(1,Math.min(reach*17,(.5-reach)*11));
    return (.47*loop+.59+.135*strand+.057*cosine(12*u))*cross-.514;
  });
  // A leather grain follows the ridges between irregular closed cells.
  const n=12,seed=Array.from({length:n*n},()=>[rnd()*.86,rnd()*.86,rnd()]);
  sheet(2,.467,.219,(u,v)=>{
    let first=4,second=4,fleck=0;
    const x=u*n+.097*cosine(v*8),y=v*n+.052*cosine(11*u);
    const a=Math.floor(x),b=Math.floor(y);
    for(let j=b-1;j<=b+1;j++)for(let i=a-1;i<=a+1;i++){
      const cell=seed[(i+n)%n+(j+n)%n*n];
      const d=(i+cell[0]-x)**2+(j+cell[1]-y)**2;
      if(d<first){second=first;first=d;fleck=cell[2];}
      else if(d<second)second=d;
    }
    return .16+.314*(fleck-.5)-.25*first-.439*Math.exp((first-second)*14)
      +.066*cosine(3*v+cosine(3*u));
  });
  sheet(3,.427,.28,(u,v)=>{
    const warp=cosine(16*u),weft=cosine(16*v);
    const over=.5+.5*cosine(8*u)*cosine(8*v);
    return .55*(warp*over+weft*(1-over))+.16*(warp+weft)-.124;
  });
  return pixels;
}
