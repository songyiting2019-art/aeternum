import {T,mat} from './atelier.js';
import {engrave} from './look/prints.js';

// Reserve these four panels with the station signs, before the atlas is
// uploaded. Entering the bakery must not upload the whole canvas again.
export const bakerySigns=['麦香圆包','黄油可颂','莓果奶油挞','可可樱桃挞'];
export const bakeryInk='#442623';

// One atlas for the street and both stations. One draw per group of signs.
function lettering(){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=2048;
  const pen=canvas.getContext('2d');
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  const paint=new T.MeshBasicMaterial({map:texture,vertexColors:true});
  const used=new Map();
  function panel(label,colour){
    const key=label+colour;
    if(used.has(key))return used.get(key);
    // Four cells (58, 59, 62, 63) belong to the engravings.
    const n=used.size+(mat.print&&used.size>=58?2:0),x=n%4*512,y=Math.floor(n/4)*128;
    if(mat.print&&used.size>=60)throw Error('Sign atlas exhausted');
    if(y>=2048)throw Error('Sign atlas exhausted');
    pen.fillStyle=colour;pen.fillRect(x,y,512,128);
    pen.strokeStyle='#d9ae67';pen.lineWidth=5;
    pen.strokeRect(x+8,y+8,496,112);
    pen.lineWidth=1.5;pen.strokeRect(x+15,y+15,482,98);
    pen.fillStyle='#ffdfaa';pen.textAlign='center';pen.textBaseline='middle';
    pen.font='bold 71px "Songti SC",STSong,serif';
    pen.fillText(label,x+256,y+69,439);
    const uv=[[2,126],[510,126],[510,2],[2,2]].map(([u,v])=>[(u+x)/2048,1-(v+y)/2048]);
    used.set(key,uv);texture.needsUpdate=true;
    return uv;
  }
  if(mat.print){
    engrave(pen);
    mat.print.map=texture;
  }
  if(mat.art)for(const label of bakerySigns)panel(label,bakeryInk);
  return {paint,panel};
}
export function enamel(b,x,y,z,w,h,label,colour='#194241',reverse=false){
  const {paint,panel}=mat.signs??=lettering();
  const l=x+(reverse?.5:-.5)*w,r=2*x-l,t=y+h/2,u=y-h/2;
  b.face([[l,u,z],[r,u,z],[r,t,z],[l,t,z]],0xffffff,paint,panel(label,colour));
}
