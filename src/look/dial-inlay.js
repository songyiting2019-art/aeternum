import {T,TAU} from '../atelier.js';
import {dialTexture} from './dial-enamel.js';

// The gilt maker's mark follows the sloping shoulder of the walnut. Keep
// the name in the middle of each third so the side views carry the leaves.
export function inlay(b,segments){
  const canvas=document.createElement('canvas'),w=3072,h=96;
  canvas.width=w;canvas.height=h;
  const c=canvas.getContext('2d');
  c.translate(w/2,h/2);
  const gold=c.createLinearGradient(0,-41,0,41);
  ['#ae541e','#fad48c','#fff1b2','#eab168','#955027'].forEach((v,i)=>gold.addColorStop(i*.25,v));
  function ornament(){
    c.textAlign='center';c.textBaseline='alphabetic';
    c.font='bold 81px Georgia, "Times New Roman", serif';
    const name='AETERNUM';
    for(let j=0;j<name.length;j++)c.fillText(name[j],(j-3.5)*68,28,49);
    for(const s of [-1,1]){
      c.save();c.scale(s,1);c.translate(-40,0);
      const fill=d=>c.fill(new Path2D(d));
      fill('M343 0 L362 -7 L369 -25 L376 -7 L395 0 L376 7 L369 25 L362 7Z');
      fill('M408 -2 L890 0 L408 2Z M1103 0 L1498 -2 V2Z');
      for(const t of [-1,1]){
        c.save();c.scale(1,t);
        for(let j=0;j<5;j++){
          c.save();c.translate(405+53*j,3);c.scale(1,1-j*.118);
          fill('M0 0 C14 13 19 30 69 30 Q45 17 44 14 Q30 3 0 0Z');
          c.restore();
        }
        fill('M862 1 Q923 -3 952 -28 Q935 4 862 4Z M1012 -28 Q1041 -3 1102 1 Q1029 4 1012 -28Z');
        fill('M944 0 L969 -8 L982 -33 L995 -8 L1020 0Z');
        c.restore();
      }
      c.beginPath();c.arc(838,0,7,0,TAU);c.fill();c.beginPath();c.arc(1126,0,7,0,TAU);c.fill();
      c.restore();
    }
  }
  c.fillStyle='#280d07';c.save();c.translate(0,4);ornament();c.restore();
  c.fillStyle=gold;ornament();
  const map=dialTexture(canvas);
  const foil=new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0x805729,
    transparent:true,depthWrite:false,metalness:.5,roughness:.31});
  const strip=new T.CylinderGeometry(58.793,60.793,2,segments,1,true,-TAU/6);
  b.part(strip,foil,0xffffff,0,-32.73,0,1,1,1,null,[3,1]);
}
