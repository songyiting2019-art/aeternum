import {T,random,PI,TAU} from '../atelier.js';
import {atlas} from './atlas.js';

const ruby='#80291e',ink='#321c16',teal='#174248',leaf='#476242',gold='#b18131',light='#ffe1a0';
function vellum(c){
  const rng=random(90215);
  c.fillStyle='#f5dcaa';c.fillRect(0,0,1024,672);
  for(let i=0;i<152;i++){
    const x=rng()*1024,y=rng()*672,r=14+rng()*86;
    const g=c.createRadialGradient(x,y,1,x,y,r);
    g.addColorStop(0,i%2?'#a86b2418':'#ffffdf4b');g.addColorStop(1,'#ddaf6f00');
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }
  for(let i=0;i<29485;i++){
    c.fillStyle=i%2?'#7e3c1728':'#fffede72';
    c.fillRect(rng()*1024,rng()*672,rng()*3+.4,.4+rng());
  }
  for(let i=0;i<1244;i++){
    c.beginPath();c.arc(rng()*1024,rng()*672,.29+3*rng()**7,0,TAU);
    c.fillStyle=i%2?'#ad571622':'#5b311514';c.fill();
  }
  const ends=c.createLinearGradient(0,0,0,672);
  for(const [t,col] of [[0,'#68371488'],[.043,'#b96f180b'],[.943,'#a2731400'],[1,'#8440147e']]){
    ends.addColorStop(t,col);
  }
  c.fillStyle=ends;c.fillRect(0,0,1024,672);
}

export function manuscript(){
  const page=document.createElement('canvas');
  page.width=2048;page.height=1344;
  const c=page.getContext('2d');
  c.scale(2,2);c.lineJoin='round';c.lineCap='round';c.textAlign='center';
  function path(points,colour,width,fill){
    c.beginPath();
    for(const [x,y] of points)c.lineTo(x,y);
    if(fill){c.closePath();c.fillStyle=fill;c.fill();}
    c.lineWidth=width;c.strokeStyle=colour;c.stroke();
  }
  function word(x,y,run,size,colour=ink,style='italic',limit=365){
    c.fillStyle=colour;c.font=style+' '+size+'px Georgia, "Times New Roman", serif';
    c.fillText(run,x,y,limit);
  }
  function disc(x,y,r,fill,stroke,width=1){
    c.beginPath();c.arc(x,y,r,0,TAU);
    if(fill){c.fillStyle=fill;c.fill();}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
  }
  function rose(x,y,r,wind=false){
    c.save();c.translate(x,y);c.scale(r/20,r/20);
    disc(0,0,16,'#ebce8e',ink,1.2);disc(0,0,13,wind?teal:ruby,gold,1.6);
    for(let j=0;j<8;j++){
      c.rotate(PI/4);
      const length=j%2?22:13;
      path([[0,0],[-4,4],[0,length],[4,4]],ink,.78,j%2?gold:ruby);
      path([[0,0],[0,length],[4,4]],ink,.44,light);
      disc(-6.41,14,.8,ink);
    }
    disc(0,0,3.7,ink,light,.7);disc(0,0,2,gold);
    c.restore();
  }
  function flourish(x,y,angle,length,sign){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(1,sign);
    c.beginPath();c.moveTo(0,0);
    for(let i=0;i<4;i++){
      const w=length/4,u=w*i,k=(i%2?1:-1)*9;
      c.bezierCurveTo(u+w*.25,k,u+w*.72,k,u+w,0);
      c.bezierCurveTo(u+w*.35,k*.22,u+w*.397,-k*1.43,u+w*.791,-k*.655);
    }
    c.strokeStyle=gold;c.lineWidth=1.82;c.stroke();
    for(let j=0;j<10;j++){
      const u=length*(.03+j*.098),s=j%2?1:-1;
      const y=1.81*Math.sin(j*4.452);
      c.beginPath();c.moveTo(u,y);c.quadraticCurveTo(u+5,y+8*s,u+12,y+6*s);
      c.quadraticCurveTo(u+9,y+s,u,y);c.fillStyle=j%3?teal:leaf;
      c.fill();c.strokeStyle=ink;c.lineWidth=.61;c.stroke();
      disc(u,y-6*s,2.43,j%3?ruby:gold,ink,.66);
    }
    c.restore();
  }
  function frame(right){
    const shadow=c.createLinearGradient(0,0,512,0);
    for(const [t,tint] of [[0,right?'#3f160fca':'#953d184f'],[.073,'#792e060a'],
      [.91,'#713f0607'],[1,right?'#9339105f':'#411a0ec9']])shadow.addColorStop(t,tint);
    c.fillStyle=shadow;c.fillRect(0,0,512,672);
    for(const [a,w,tint] of [[26,.9,ruby],[34,1.6,ink],[37,4.7,gold],[40,1.5,teal],[55,1,ink],[58,1.5,ruby]]){
      c.strokeStyle=tint;c.lineWidth=w;c.strokeRect(a,a+3,512-2*a,666-2*a);
    }
    for(const sx of [1,-1])for(const sy of [1,-1]){
      c.save();c.translate(sx===1?0:512,sy===1?0:672);c.scale(sx,sy);
      flourish(67,46,0,124,1);flourish(46,67,PI/2,139,-1);
      path([[40,27],[69,44],[45,74],[23,43]],ink,1,gold);
      rose(45,46,26);disc(71,72,4,teal,gold,1.45);
      path([[76,60],[62,75],[60,94]],gold,2.2);
      c.restore();
    }
    for(const x of [47,465]){
      for(let j=0;j<7;j++){
        const y=223+j*37;
        path([[x,y],[x+4,y+12],[x,y+23],[x-4,y+12]],ink,1,j%2?ruby:teal);
        disc(x,y+12,1.8,light);disc(x,y+30,2.6,gold,ink,.8);
      }
    }
    for(const y of [48,624])for(let j=-3;j<=3;j++)disc(256+14*j,y,j===0?5:2.06,j%2?ruby:teal,gold,1.11);
  }
  function poem(){
    // A rubricated initial and a hanging lantern on the facing leaf.
    const a=96,b=100;
    c.fillStyle=teal;c.fillRect(a,b,67,71);
    for(const [u,w,tint] of [[0,3,ink],[3,2.3,gold],[6,.8,light]]){
      c.lineWidth=w;c.strokeStyle=tint;c.strokeRect(a+u,b+u,67-2*u,71-2*u);
    }
    for(const x of [a+12,a+55])for(const y of [b+12,b+59])disc(x,y,3,ruby,gold,1.04);
    word(129,157,'A',56,light,'italic bold');
    word(303,155,'eternum',63,ruby,'italic',244);
    path([[113,199],[399,199]],gold,1.2);rose(256,199,13);
    for(const [i,text] of [
      'At dusk the keeper takes his flame',
      'up through the cobbled lane.',
      'The lake lights up beneath his feet,',
      'a little town again.',
      'High in the keep a book lies open,',
      'its margins dusted white.',
      'A reader turns a globe of snow',
      'and wakes the lamps to light.'
    ].entries())word(256,240+i*35.3+24*Math.floor(i/4),text,19.3,i%4===0?ruby:ink,'italic bold');
    path([[227,377],[285,377]],gold,1.04);
    for(const x of [-1,0,1])disc(256+x*13,377,x===0?3.5:2,x?teal:ruby,gold,.78);
    for(const s of [-1,1])flourish(256+s*24,567,s===1?0:PI,99,s);
    path([[247,576],[243,551],[256,536],[269,551],[265,576]],ink,2,gold);
    path([[243,551],[269,551],[256,536]],ink,1.4,teal);
    path([[250,574],[246,554],[265,554],[263,574]],ink,1.2,light);
    path([[256,570],[252,565],[257,555],[260,564]],ruby,1.3,ruby);
    disc(256,533,3.71,null,ink,1.75);
  }
  function chart(){
    atlas(c,{path,disc});
    c.beginPath();c.roundRect(64,132,384,371,33);
    c.lineWidth=1.8;c.strokeStyle=gold;c.stroke();
    // A folded title scroll above the survey, compass and scale below.
    for(const s of [-1,1]){
      c.save();c.translate(256,91);c.scale(s,1);
      path([[103,13],[168,4],[151,27],[169,43],[92,56]],ink,1.4,gold);
      path([[92,56],[134,36],[131,10],[91,29]],ink,1.3,ruby);
      c.restore();
    }
    path([[120,78],[173,73],[254,71],[340,73],[391,78],[391,129],[322,123],
      [218,122],[120,129]],ink,1.34,'#f6dc9d');
    word(256,113,'The Valley',40,ruby,'italic bold');
    for(const x of [141,371])disc(x,100,4.48,teal,gold,1.5);
    for(const s of [-1,1]){
      c.save();c.translate(256,555);c.scale(s,1);
      path([[54,0],[154,0]],ink,1.2);
      for(let j=0;j<7;j++){
        c.fillStyle=j%2?light:teal;c.fillRect(56+j*14,-3,14,5);
        c.lineWidth=1;c.strokeStyle=ink;c.strokeRect(56+j*14,-3,14,5);
      }
      flourish(54,19,0,99,s);
      c.restore();
    }
    rose(256,555,38,true);
    word(256,514,'N',11,ink,'bold');word(256,605,'S',11,ink,'bold');
  }
  vellum(c);
  for(let i=0;i<2;i++){
    c.save();c.translate(512*i,0);frame(i);if(i)chart();else poem();c.restore();
  }
  const map=new T.CanvasTexture(page);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  return new T.MeshStandardMaterial({map,vertexColors:true,roughness:.91});
}
