import {clamp,random} from '../math.js';
const TAU=2*Math.PI;
export const waveSize=256;

// A periodic spectrum, sampled several times at different angles, scales
// and phase velocities. Store both derivatives of the *same* height field.
// Bend a grid of light rays through it to find where rays crowd together
// on the bed. The last channel is that light density, not a foam texture.
export function wavePixels(){
  const n=waveSize,mask=n-1,total=n*n,rand=random(5257);
  const data=new Uint8Array(total*4),height=new Float32Array(total);
  const irradiance=new Float32Array(total),rays=new Float32Array(total*2);
  const index=(x,y)=>(x&mask)+n*(y&mask);
  const sine=new Float64Array(n);
  for(let i=0;i<29;i++){
    const a=rand()*TAU,d=3.8+rand()**1.6*14;
    const u=Math.round(Math.cos(a)*d),v=Math.round(Math.sin(a)*d);
    const phase=rand()*TAU,weight=(.62+.5*rand())/d;
    // Integer frequencies only visit n distinct phases on this torus.
    for(let k=0;k<n;k++)sine[k]=Math.sin(k*TAU/n+phase)*weight;
    for(let y=0,j=0;y<n;y++)for(let x=0;x<n;x++,j++){
      height[j]+=sine[(u*x+v*y)&mask];
    }
  }
  for(let y=0,j=0;y<n;y++)for(let x=0;x<n;x++,j++){
    const dx=(height[index(x+1,y)]-height[index(x-1,y)])*6.45;
    const dz=(height[index(x,y+1)]-height[index(x,y-1)])*6.45;
    data[j*4]=clamp(128+dx*127,0,255);
    data[j*4+1]=clamp(128+dz*127,0,255);
    data[j*4+2]=clamp(128+height[j]*94,0,255);
    rays[j*2]=dx*11;rays[j*2+1]=dz*11;
  }
  for(let y=0,j=0;y<n;y++)for(let x=0;x<n;x++,j++){
    const right=index(x+1,y)*2,down=index(x,y+1)*2;
    for(let v=0;v<1;v+=.5)for(let u=0;u<1;u+=.5){
      const sx=x+u+(1-u-v)*rays[2*j]+u*rays[right]+v*rays[down];
      const sy=y+v+(1-u-v)*rays[2*j+1]+u*rays[right+1]+v*rays[down+1];
      const i=Math.floor(sx),k=Math.floor(sy),a=sx-i,b=sy-k;
      irradiance[index(i,k)]+=(1-a)*(1-b);
      irradiance[index(i+1,k)]+=a*(1-b);
      irradiance[index(i,k+1)]+=(1-a)*b;
      irradiance[index(i+1,k+1)]+=a*b;
    }
  }
  for(let i=0;i<total;i++)data[i*4+3]=Math.min(255,irradiance[i]*16);
  return data;
}
