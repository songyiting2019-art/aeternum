import {T,V,PI,Batch,mat,glow} from './atelier.js';
import {lineLength,carCount} from './rail-line.js';
import {oak,cream,pine,brass,ink,ruby,dial} from './architecture.js';

// Small, painted menu in the lake café. The lamp switch changes the scene both
// here and in the street, so a player inside gets immediate visual feedback.
export function cafeCounter(b,parent){
  const panel=document.createElement('canvas');
  panel.width=768;panel.height=476;
  const g=panel.getContext('2d');
  g.fillStyle='#183a37';g.fillRect(0,0,768,476);
  g.strokeStyle='#d69c55';g.lineWidth=7;g.strokeRect(12,12,744,452);
  g.lineWidth=2;g.strokeRect(24,24,720,428);
  g.textAlign='center';g.fillStyle='#ffe9be';g.font='italic bold 78px Georgia,serif';
  g.fillText('Café du Lac',384,121);
  g.strokeStyle='#fff1c3';g.lineWidth=6;g.lineCap='round';g.beginPath();
  g.moveTo(304,247);g.bezierCurveTo(312,348,448,348,458,247);g.closePath();g.stroke();
  g.beginPath();g.ellipse(381,244,78,13,0,0,PI*2);g.stroke();
  g.beginPath();g.ellipse(382,330,117,11,0,0,PI*2);g.stroke();
  g.beginPath();g.arc(464,268,22,-2,1.92);g.stroke();
  for(let j=-1;j<=1;j++){
    const x=382+29*j;
    g.beginPath();g.moveTo(x,218);g.bezierCurveTo(x+27,192,x-24,181,x+6,154+Math.abs(j)*18);g.stroke();
  }
  g.fillStyle='#f3bf76';g.font='35px Georgia,serif';g.fillText('✦   •   ✦',174,275);g.fillText('✦   •   ✦',594,275);
  g.fillStyle='#ffebc6';g.font='italic 39px Georgia,serif';g.fillText('Café  ·  Chocolat  ·  Croissant',384,415);
  const tex=new T.CanvasTexture(panel);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const menu=new T.Mesh(new T.PlaneGeometry(3.36,2.08),new T.MeshBasicMaterial({map:tex}));
  menu.position.set(0,2.77,-9.589);parent.add(menu);
  b.box(0,2.77,-9.7,3.56,2.25,.19,oak,mat.wood);
  const fairy=new T.Group(),bulbs=new Batch();parent.add(fairy);
  for(let i=-8;i<=8;i++){
    const x=i*.243,y=3.891+.0047*i*i;
    b.box(x,y,-9.04,.248,.019,.021,oak,mat.wood,[0,0,.038*i]);
    b.cyl(x,y-.055,-9.04,.021,.023,.105,brass,mat.brass,5);
    bulbs.oval(x,y-.129,-9.04,.047,.057,.048,0xffec8f,mat.lit);
    if(i%2===0)glow(fairy,x,y-.135,-9,.48);
  }
  bulbs.build(fairy,false);
  b.cyl(0,1.323,-7.79,.454,.418,.083,cream,mat.plain,26);
  for(const [cx,cz,dy] of [[-.123,-7.64,0],[.136,-7.91,.05]]){
    for(let k=-3;k<=3;k++){
      const a=.39*k;
      b.oval(cx+Math.sin(a)*.242,1.42+dy,cz-.141*Math.cos(a),.089,.087-.013*Math.abs(k),.146-.026*Math.abs(k),k%2?0xe78731:0xffab47,mat.plain,[0,-a,0]);
    }
  }
  return fairy;
}
export function clockCounter(b,parent){
  for(const s of [-1,1]){
    for(let k=0;k<2;k++){
      const x=s*(2.37+k*1.42);
      b.box(x,2.46,-9.52,1.23,2.68,.41,oak,mat.wood);
      b.box(x,2.17,-9.26,1,1.42,.2,pine,mat.wood);
      dial(b,x,3.08,-9.15,.574,k?ink:ruby);
      b.box(x,2.11,-9.058,.042,.77,.064,brass,mat.brass);
      b.cyl(x,1.763,-9,.186,.186,.119,brass,mat.brass,20,[PI/2,0,0]);
      for(const side of [-1,1])b.box(x+side*.324,3.928,-9.38,.87,.145,.81,0xb5733f,mat.wood,[0,0,-side*.49]);
    }
  }
  // A four-to-one gear drives the tabletop oval from the outdoor railway.
  const oval=new T.Path(),r=.36,w=1.23,z=-8.87;
  oval.moveTo(-w,r);oval.lineTo(w,r);oval.absarc(w,0,r,PI/2,-PI/2,true);
  oval.lineTo(-w,-r);oval.absarc(-w,0,r,-PI/2,-1.5*PI,true);
  b.box(0,2.181,z,3.49,.111,1.04,brass,mat.brass);
  const ties=oval.getSpacedPoints(80).map(p=>new V(p.x,2.24,p.y+z));
  for(let j=1;j<ties.length;j++)b.beam(ties[j-1],ties[j],.017,ink);
  const cars=Array.from({length:carCount},(_,i)=>{
    const little=new Batch();
    little.box(0,.161,0,.296,.173,.18,ruby);
    little.box(0,.258,0,.318,.037,.203,ink);
    for(const s of [-1,1]){
      for(let j=-1;j<=1;j++)little.box(j*.094,.18,s*.093,.055,.071,.017,cream,mat.lit);
      for(const k of [-1,1])little.cyl(k*.092,.058,s*.073,.052,.052,.04,ink,mat.brass,12,[PI/2,0,0]);
    }
    if(!i)little.cyl(.091,.312,0,.045,.033,.107,ink);
    return little.build(parent,false);
  });
  const gap=.45/oval.getLength();
  return distance=>{
    cars.forEach((car,i)=>{
      const u=(1+4*distance/lineLength-i*gap)%1,p=oval.getPoint(u),dir=oval.getTangent(u);
      car.position.set(p.x,2.24,p.y+z);
      car.rotation.y=Math.atan2(-dir.y,dir.x);
    });
  };
}
