// A dial miniature is drawn in the plane of the enamel, with y down.
// The surrounding gold setting and its convex polished surface are meshes.
const honey='#ffd47a',pearl='#fff6d2',russet='#883518',pale='#e5ffff';
const tau=Math.PI*2;
function ramp(g,colors){
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
  return g;
}
function paints(c){
  const wash=(y,h,...colors)=>ramp(c.createLinearGradient(0,y,0,h),colors);
  const glow=(x,y,r,...colors)=>ramp(c.createRadialGradient(x,y,0,x,y,r),colors);
  function paint(p,fill,stroke,w){
    if(fill){c.fillStyle=fill;c.fill(p);}
    if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke(p);}
  }
  const path=(d,...ink)=>paint(new Path2D(d),...ink);
  function dot(x,y,r,...ink){
    const p=new Path2D();
    p.arc(x,y,r,0,tau);paint(p,...ink);
  }
  function star(x,y,r,ink=pearl){
    c.save();c.translate(x,y);c.scale(r,r);
    path('M0 -1.2 Q.08 -.11 .93 0 Q.08 .11 0 1.2 Q-.08 .11 -.93 0 Q-.08 -.11 0 -1.2Z',ink);
    c.restore();
  }
  return {c,wash,glow,path,dot,star};
}
function sun({c,glow,path,dot},x,y,r){
  c.save();c.translate(x,y);c.scale(r/44,r/44);
  dot(0,0,68,glow(0,0,68,'#ffac22ee','#f2852652','#d7760600'));
  // Each lance has a bright and a burnished face. The shorter rays curl
  // out from the same ring as the longer points of the compass.
  for(let j=0;j<8;j++){
    c.save();c.rotate(tau*j/8);
    const len=j%2?39:44;
    path('M-5 -22 L0 -'+len+' L5 -22 L0 -19 Z',honey,russet,1.5);
    path('M-5 -22 L0 -'+len+' V-19 Z',pearl);
    path('M0 -'+len+' L5 -22 L0 -19 Z','#ef862e');
    c.rotate(tau/16);
    path('M-4 -22 C-6 -29 4 -29 2 -36 C9 -29 2 -28 3 -22 Z','#ffbd4a',russet,1.1);
    path('M-3 -23 Q-3 -27 2 -31',null,pearl,1.6);
    dot(2,-39,1.75,honey);
    c.restore();
  }
  dot(0,0,23,glow(-6,-8,30,pearl,honey,'#c45c0b','#ffca55'),russet,1.7);
  dot(0,0,19,glow(-7,-10,31,'#ffffec','#ffeb84','#ffb121','#e95913'),'#fff2a1',2.3);
  path('M-15 1 C-14 -10 -9 -15 4 -15 Q-8 -13 -15 1','#fffdda');
  path('M-10 11 Q4 19 14 5 Q6 22 -10 11','#ffe77a');
  c.restore();
}

function sunset({c,wash,glow,path,dot,star}){
  c.fillStyle=wash(-50,25,'#24245a','#882e67','#ec5b46','#ffb54c');c.fillRect(-110,-56,220,71);
  dot(0,7,71,glow(0,7,71,'#ffed81','#ff7235cc','#f4573800'));
  for(let i=-5;i<=5;i++){
    c.save();c.translate(0,12);c.rotate(i*.255);
    const h=i%2?-42:-52;
    path('M-2 -30 L0 '+h+' L2 -30Z','#ffe887');
    dot(0,h-1,1.2,pearl);c.restore();
  }
  dot(0,12,27,wash(-14,11,'#ffffdd','#ffeb87','#ffae37'),pearl,1.65);
  for(const sign of [-1,1]){
    c.save();c.scale(sign,1);
    star(54,-20,5);star(69,-9,2.6);
    path('M31 -5 Q47 -8 71 -6 Q55 -5 31 -5 M36 -1 Q48 -4 56 -2Z','#ffc473');
    c.restore();
  }
  path('M-99 14 L-85 -4 L-72 1 L-53 -9 L-29 6 L-19 3 L-7 13 L15 9 L37 -6 L55 1 L67 -13 L95 7 L95 19 H-99Z','#83365a','#fec47b',1.3);
  path('M-100 22 L-84 3 L-64 -2 L-39 12 L-32 8 L-15 15 L23 13 L45 3 L51 6 L69 -5 L97 6 V23Z','#2e2656','#ee8457',1.7);
  c.fillStyle=wash(13,51,'#ca596a','#493064','#251e4c');c.fillRect(-104,13,208,47);
  path('M-77 13 H77 M-64 20 H-37 M44 19 H62 M-59 29 H-31 M29 27 H51',null,'#ffbd78',1.6);
  path('M-39 13 H41 L23 17 H-28Z M-19 20 L29 19 L12 24 H-25Z M-17 27 L22 26 L10 31 H-14Z M-9 34 H12 L4 37 H-13Z M-5 40 H6 L1 43Z',wash(13,43,pearl,'#ffdb64','#ff8352'));
  path('M-106 -6 L-71 9 L-46 17 L-67 21 L-100 16 M96 0 L66 11 L37 13 L57 17 L96 19','#171f40');
}

function crescent({c,wash,glow,path,dot,star}){
  dot(-12,2,67,glow(-12,2,67,'#659df9','#5550b778','#37359c00'));
  path('M-82 3 Q-53 -34 -3 -30 T77 18 M-73 20 Q-3 35 66 -23',null,'#9fa2f788',1);
  path('M-1 -37 A38 38 0 1 0 27 26 C-8 35 -27 -10 -1 -37Z',
    wash(-36,40,'#fff1a7','#fffbde','#b5deff','#fff1a7'),'#dc943b',2.8);
  path('M-1 -37 C-43 -23 -34 37 20 31 C-31 51 -63 -18 -1 -37','#fffef2');
  path('M-5 -30 C-25 -13 -15 25 19 27 C-13 31 -31 -10 -5 -30','#dbac56');
  for(const [x,y,r] of [[-28,-7,3.6],[-24,1,1.8],[-15,20,3],[-8,25,1.4]])dot(x,y,r,'#80ade560');
  c.save();c.translate(25,-7);c.rotate(.21);
  for(let i=0;i<4;i++){
    c.rotate(tau/4);
    path('M-4 0 L0 -19 L4 0 L0 4Z',honey,'#b96b32',1.1);
    path('M-4 0 L0 -19 V0Z',pearl);
    path('M3 -3 L11 -11 L6 -2Z',honey);
  }
  dot(0,0,4,pearl);c.restore();
  star(47,12,6);star(54,-21,4);star(1,-23,3.6);
}

function cloud({c,wash,path},rain){
  c.save();c.translate(rain?0:11,rain?-4:23);
  if(rain)c.scale(.96,.90);
  const form='M-35 3 C-55 2 -53 -24 -33 -24 C-28 -34 -21 -34 -14 -33 C-5 -43 18 -42 24 -25 C45 -30 52 1 31 3 Q0 8 -35 3Z';
  path(form,null,'#442e32',5);
  path(form,wash(-40,5,...(rain?['#e7ffff','#8ebef0','#5180cd','#1b4293']:['#fffdea','#fffed7','#b8ebeb','#4b9fc6'])));
  path('M-47 -11 Q-38 -6 -29 -14 Q-27 -5 -7 -10 Q-2 -4 12 -12 Q26 -6 43 -15 Q38 4 25 3 L-35 3 Q-46 -1 -47 -11Z',rain?'#2b479d':'#98d7ee');
  path(form,null,rain?'#bdedff':'#ffdf97',2.8);
  path('M-32 -20 Q-20 -23 -20 -15 M-17 -25 C-7 -41 25 -35 17 -19 C13 -11 1 -13 4 -20 Q6 -24 10 -21 M23 -24 Q30 -13 21 -10',null,rain?'#d5faff':pearl,2.6);
  path('M-36 -16 Q-42 -14 -42 -9 M-30 -4 Q-18 -2 -15 -5 M30 -18 Q37 -18 37 -11',null,pale,2.2);
  c.restore();
}
function shower(p){
  const {c,path,dot,star}=p;
  cloud(p,true);
  for(const j of [-1,0,1]){
    c.save();c.translate(j*25,Math.abs(j)?4:8);c.rotate(.23);
    path('M0 0 C-3 9 -11 16 -8 23 C-5 32 9 30 9 20 C9 14 3 6 0 0Z','#3baaff','#c6fbff',2.2);
    path('M0 1 L-2 21 L-7 23 Q-10 18 0 1Z',pale);
    path('M0 1 L8 20 L-2 21Z','#83efff');
    path('M8 20 L-2 21 L1 28Z','#3584dc');
    dot(-3,17,2.1,'white');c.restore();
  }
  star(-56,-8,4);star(54,9,4);
}
function flake({c,path,glow,dot,star}){
  dot(0,0,63,glow(0,0,63,'#4376ce','#21679eb6','#13328400'));
  for(let i=0;i<6;i++){
    c.save();c.rotate(tau*i/6);
    path('M0 -46 L5 -37 L2.7 -32 V-12 L0 -6 L-2.7 -12 V-32 L-5 -37Z',pale,'#71d1ff',1.3);
    path('M0 -45 L4 -37 L1 -32 V-13 L0 -10Z','#55b2ff');
    for(const s of [-1,1]){
      c.save();c.scale(s,1);
      path('M1 -28 L12 -37 L11 -30 L2 -21 M1 -19 L14 -28 L11 -20 L1 -13',pale);
      path('M1 -23 L11 -32 L11 -30 L2 -21 M1 -15 L12 -23 L11 -20 L1 -13','#71cfff');
      path('M0 -15 L9 -16 L6 -10 L0 -7Z',s<0?'#99efff':pale);
      c.restore();
    }
    dot(16,-28,1.9,pale);c.restore();
  }
  dot(0,0,10,honey,'#815125',1.8);dot(0,0,7,'#318dd0',pearl,1.6);
  star(0,0,6);star(-55,1,6);star(55,-1,6);
}

const skies={
  sun:['#132955','#17629b','#132f66'],dusk:['#383270','#ff8450','#271347'],
  moon:['#121e50','#253d7b','#151c43'],fair:['#0b5883','#27a7ba','#0a415d'],
  rain:['#123058','#23618f','#081d45'],snow:['#13487b','#297cab','#122b58']
};
export function miniature(c,kind){
  const p=paints(c),{wash,star,glow,dot}=p;
  c.save();c.lineJoin=c.lineCap='round';
  c.fillStyle=wash(-50,50,...skies[kind]);c.fillRect(-110,-58,220,116);
  for(let i=0;i<70;i++){
    dot(Math.sin(353*i+51)*89,Math.sin(i*14.21)*45,i%3?.55:1.15,'#e8faff88');
  }
  if(kind==='sun')sun(p,0,0,42);
  if(kind==='dusk')sunset(p);
  if(kind==='moon')crescent(p);
  if(kind==='fair'){
    sun(p,-24,-11,32);cloud(p,false);
    p.path('M-52 28 Q-29 26 -11 31 H-45 M6 35 Q23 31 40 34 L22 36','#a4ffff');
    star(42,-22,6);
  }
  if(kind==='rain')shower(p);
  if(kind==='snow'){c.save();c.scale(.905,.905);flake(p);c.restore();}
  if(kind!=='dusk')for(const s of [-1,1]){
    star(s*66,s*7,4.6);star(s*54,-s*15,2.6);
  }
  // A hairline of reflected gold and a shadow on the inner enamel lip.
  c.scale(1.84,1);
  c.fillStyle=glow(0,0,51,'#07163200','#07163200','#07163200','#040d2738','#01081dbb');
  c.fillRect(-56,-58,112,116);
  dot(0,0,47.4,null,wash(-49,48,'#543531','#eaa24677','#ffe898b0'),.82);
  c.restore();
}
