import {mat,PI,TAU,random} from '../atelier.js';

// Four cells in the bottom right of the existing sign sheet. Leave
// borders around the ink so downsampling cannot pick up a neighbour.
const left=1024,top=1792;
const box=i=>[left+i*248+5,top+6,i===3?269:238,i===3?138:165];
export function plateUV(i,u,v){
  const [x,y,w,h]=box(i);
  return [(x+2+(w-4)*u)/2048,1-(y+2+(h-4)*(1-v))/2048];
}
export function print(b,x,y,z,w,h,i){
  const uv=(u,v)=>plateUV(i%3,u,v);
  b.face([[x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z]],
    0xfff7ea,mat.print,[uv(0,0),uv(1,0),uv(1,1),uv(0,1)]);
}

export function engrave(g){
  const rng=random(1832);
  function poly(c,...p){
    g.fillStyle=c;g.beginPath();g.moveTo(p[0],p[1]);
    for(let j=2;j<p.length;j+=2)g.lineTo(p[j],p[j+1]);
    g.fill();
  }
  function wash(a,b,y,t){
    const f=g.createLinearGradient(0,y,0,t);
    f.addColorStop(0,a);f.addColorStop(1,b);return f;
  }
  const disc=(c,x,y,r)=>{
    g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=c;g.fill();
  };
  const fill=(c,...args)=>{g.fillStyle=c;g.fillRect(...args);};
  const cream='#fff4bf',ink='#142538';
  for(let i=0;i<4;i++){
    const [x,y,w,h]=box(i);
    g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();
    if(i===3){
      // A fictitious archipelago with ocean soundings and gilt coasts.
      fill(wash('#14304c','#236d83',0,114),0,0,w,h);
      for(let j=0;j<28;j++){
        const a=rng()*w,b=19+103*rng(),r=3+21*rng()**2;
        g.beginPath();
        for(let k=0;k<48;k++){
          const t=TAU*k/48,d=r*(.802+.524*rng()+.273*Math.sin(t*4+j)+.172*Math.sin(t*7));
          g.lineTo(a+Math.sin(t)*d*1.28,b+Math.cos(t)*d);
        }
        g.fillStyle=wash('#edc978','#a9632e',b-r,b+r);g.fill();
        g.strokeStyle='#ffe8a9';g.lineWidth=.812;g.stroke();
      }
      for(let k=0;k<550;k++)fill('#ffdf985a',rng()*w,rng()*h,rng()*2.6,.649);
      for(let k=0;k<w;k++)for(const s of [0,h])fill('#fbedd1',k,s,1,(s?-1:1)*(5+4*rng()+3*Math.sin(k*.19)));
      g.restore();continue;
    }
    const night=i===2,day=i===1,sky=night?'#122247':day?'#3381a1':'#9b485b';
    const shore=night?'#c09b93':day?'#ffebba':'#ffba64',sun=day?64:162;
    fill(wash(sky,shore,0,89),0,0,w,h);
    for(let j=0;j<69;j++)fill('#ffe9bc93',w*rng(),74*rng(),night?1:42*rng(),.5+rng());
    disc(cream,sun,38,night?16:19);
    for(let j=0;j<5;j++){
      const x=21+39*j,y=13+j%2*12+rng()*22;
      poly(night?'#646490':'#bc8882',x-71,91,x,y,x+67,93);
      poly(night?'#384266':'#73566a',x+5,92,x,y,x+67,93);
      poly(night?'#c4cbe8':'#ffebc3',x-29,y+27,x,y,x+26,y+22,x+5,y+12,x+3,y+24,x-7,y+13);
    }
    for(let j=0;j<56;j++){
      const x=j*4.6,y=70+7*Math.sin(.064*x)+6*Math.cos(x*.033+i)-13*rng();
      poly('#364359',x-22,96,x,y,x+36,96);
    }
    const water=night?'#24446a':day?'#287e86':'#a0564e';
    fill(wash(shore,water,84,146),0,86,w,90);
    for(let j=0;j<333;j++){
      const y=86+76*rng(),x=w*rng(),shine=Math.abs(x-sun)<(y-61)*.44;
      fill(shine?'#fff4baac':j%2?'#ffe6b36a':'#2b324f59',x,y,.7+rng()*19,.5+rng());
    }
    if(!i){
      fill('#5f3937',0,86,139,9);
      for(let j=0;j<9;j++){
        const x=15*j,y=46+8*rng()+3*j;
        fill(j%3?cream:'#de8857',x,y,16,90-y);fill('#9f4933',x+11,y,6,90-y);
        poly('#682535',x-3,y,x+7,y-14,x+18,y);
        for(let a=y+3;a<=84;a+=6)for(const u of [x+3,x+8])fill(ink,u,a,2,4);
      }
      fill('#f6c28a',55,32,14,55);poly(ink,52,33,62,6,72,33);
      disc(ink,62,41,5);disc(cream,62,41,3.7);
    }else if(day){
      for(let j=0;j<6;j++){
        const x=11+j*45;
        g.strokeStyle='#593744';g.lineWidth=6;g.beginPath();g.arc(x,88,21,PI,TAU);g.stroke();
        fill('#673934',x+18,68,8,35);fill('#dfa35f',x+18,71,2.6,31);
      }
      fill('#693932',0,62,w,6);fill('#ecb861',0,62,w,2);
      for(let k=0;k<4;k++){
        const x=79+k*20;fill('#b43620',x,53,19,9);fill(ink,x,52,19,2);
        for(let j=0;j<3;j++)fill(cream,x+3+j*5,55,3,3);
      }
      fill(ink,159,48,4,12);fill(ink,155,56,13,6);
      for(let k=0;k<20;k++)disc('#fae7ca66',161-k*3.5,45-4.6*Math.sqrt(k),3+k*.315);
    }else{
      const x=119;
      poly(cream,x,63,x,127,x-44,127);
      poly('#cd5143',x+3,72,x+3,127,x+31,127);
      poly(ink,x-53,130,x+38,130,x+28,138,x-42,138);
      fill('#f5c67b',x-52,131,88,2);
    }
    for(const s of [0,w])for(let j=0;j<15;j++){
      const x=s+(s?-1:1)*j*4,y=12+3*j+52*rng(),t=125+2*j;
      fill(ink,x,y,1.5,t-y);
      for(let k=y;k<t;k+=5){
        const a=(k-y)*.179+3;
        poly(k%3<1?'#23404b':ink,x,k,x-a*rng(),k+23,x+a,k+20);
      }
      fill(ink,x-7,t,15,62);
    }
    for(let j=0;j<1250;j++)fill(j%2?'#ffffbd1b':'#2d12372b',rng()*w,rng()*h,2*rng(),1);
    g.restore();
  }
}
