import {T,PI,TAU,mat} from '../atelier.js';
import {gold,light,bronze,black,wine,face,spin,screw} from './clock-metal.js';

// One shared enamel transfer for the five clocks. Only print and engine
// turning live on the face. Hands, crystal seats and bezels are separate.
function transfer(){
  const c=document.createElement('canvas');c.width=c.height=1024;
  const g=c.getContext('2d'),ink='#302633',sepia='#a56731';
  g.translate(512,512);
  const cream=g.createRadialGradient(-45,-95,13,0,0,511);
  for(const [r,col] of [[0,'#fff5d4'],[.63,'#ffe6b5'],[.67,'#d5a667'],[.679,'#ffe1ac'],
    [.77,'#fff2ce'],[.94,'#ffe8bb'],[.983,'#dbac74'],[1,'#935f34']])cream.addColorStop(r,col);
  g.fillStyle=cream;g.fillRect(-512,-512,1024,1024);
  function circle(r,w,color){
    g.strokeStyle=color;g.lineWidth=w;g.beginPath();g.arc(0,0,r,0,TAU);g.stroke();
  }
  for(const r of [484,449,349])circle(r,3,ink);
  for(const r of [490,441,356,335,323,304,93,82])circle(r,2.7,sepia);
  const hours=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
  g.textAlign='center';g.textBaseline='middle';
  for(let i=0;i<60;i++){
    g.save();g.rotate(TAU*i/60);
    const hour=i%5===0;
    g.fillStyle=ink;g.fillRect(hour?-5:-2,-484,hour?10:4,35);
    if(hour){
      g.fillStyle=i===0?'#8b2c1d':ink;
      g.font='bold 78px "Times New Roman",serif';g.fillText(hours[i/5],0,-393,165);
      g.fillStyle=sepia;
      g.beginPath();g.moveTo(0,-312);g.lineTo(-7,-293);g.lineTo(0,-261);g.lineTo(7,-293);g.fill();
    }else g.fillRect(-1.3,-331,2.6,8);
    g.restore();
  }
  // Fine rose-engine loops around the chapter ring.
  g.strokeStyle='#ba843d9c';g.lineWidth=1.4;
  for(let k=0;k<9;k++){
    g.beginPath();
    for(let j=0;j<=720;j++){
      const a=TAU*j/720,r=279+20*Math.sin(24*a+TAU*k/9);
      g.lineTo(r*Math.cos(a),r*Math.sin(a));
    }
    g.stroke();
  }
  g.fillStyle='#6b3523';g.font='bold 32px Georgia,serif';
  g.fillText('A E T E R N U M',0,-156,255);
  for(const sign of [-1,1]){
    g.fillRect(52*sign,161,72*sign,2.5);
    g.save();g.translate(0,161);g.rotate(sign*PI/4);g.fillRect(-13,-13,26,26);g.restore();
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return new T.MeshBasicMaterial({map,color:0xfff4ea,vertexColors:true});
}

function hand(b,angle,length,depth,width){
  const ink=0x1a2333,m=mat.brass;
  const saved=b.basis.clone();
  b.basis.multiply(new T.Matrix4().makeRotationZ(-angle));
  const eye=length*.723;
  b.box(0,(eye-.056)*.5-.067,depth,width,eye+.078,.015,ink,m,null,.005);
  b.box(0,(eye-.08)*.5,depth+.008,.007,eye-.08,.003,gold,m);
  b.part(new T.TorusGeometry(.061,.015,8,32),m,ink,0,eye,depth);
  b.part(new T.TorusGeometry(.052,.004,6,32),m,light,0,eye,depth+.009);
  for(const s of [-1,1]){
    const points=[[0,eye+.054,depth+.007],[s*width*.57,eye+.068,depth],[0,length,depth+.007]];
    b.face(s<0?points.reverse():points,ink,m);
  }
  b.cyl(0,-.145,depth,.039,.04,.019,ink,m,24,face);
  b.cyl(0,-.145,depth+.01,.017,.019,.005,gold,m,16,face);
  b.basis.copy(saved);
}

const plate=new T.CircleGeometry(1,112);
export function clockFaces(){
  const enamel=transfer();
  return (b,x,y,z,r,paint,time=605)=>{
    const m=mat.brass,n=r>.7?128:72;
    const saved=b.basis.clone();
    b.basis.makeScale(r,r,r).setPosition(x,y,z);
    b.cyl(0,0,-.013,1,1.013,.189,paint,mat.wood,n,face);
    spin(b,m,gold,0,0,0,[[-.038,1.004],[.001,1.025],[.036,1.022],[.061,.984],
      [.07,.936],[.083,.922],[.085,.876],[.069,.851]],n);
    spin(b,m,black,0,0,0,[[.065,.982],[.075,.975],[.076,.937],[.071,.929]],n);
    spin(b,m,light,0,0,0,[[.081,.91],[.106,.904],[.12,.892],[.12,.878],[.108,.866],[.083,.849]],n);
    for(let j=0;j<24;j++){
      const a=TAU*j/24;
      b.oval(.957*Math.cos(a),.957*Math.sin(a),.078,.01,.01,.008,gold,m,null,8);
    }
    b.part(plate,enamel,0xffffff,0,0,.088,.868,.868,1,null,[1,1]);
    hand(b,time*TAU/720,.507,.112,.061);
    hand(b,time*TAU/60,.776,.139,.034);
    b.cyl(0,0,.143,.074,.085,.039,bronze,m,36,face);
    b.cyl(0,0,.166,.055,.063,.018,gold,m,36,face);
    b.oval(0,0,.174,.038,.038,.014,wine,mat.porcelain,null,20);
    b.basis.copy(saved);
  };
}

// Cast corner ornaments in the four spandrels of the centre case.
export function surround(b){
  const m=mat.brass;
  for(const s of [-1,1]){
    b.box(s*1.684,3.133,-9.563,.017,1.723,.027,gold,m);
    for(const y of [2.343,3.965]){
      b.box(s*1.132,y,-9.564,.971,.013,.028,gold,m);
      b.box(s*1.618,y,-9.53,.046,.046,.019,bronze,m,[0,0,PI/4]);
    }
    for(const v of [-1,1]){
      const x=1.273*s,y=3.154+.438*v;
      b.box(x,y,-9.553,.325,.325,.104,0x512b23,mat.wood,[0,0,PI/4],.011);
      b.box(x,y,-9.493,.298,.298,.035,gold,m,[0,0,PI/4],.008);
      b.box(x,y,-9.472,.267,.267,.022,0x123437,mat.porcelain,[0,0,PI/4],.006);
      for(let k=0;k<8;k++){
        const a=k*PI/4,d=k%2?.073:.094;
        b.oval(x+Math.cos(a)*d,y+Math.sin(a)*d,-9.454,d*.66,.023,.016,k%2?bronze:gold,m,[0,0,a],12);
      }
      b.cyl(x,y,-9.451,.049,.056,.039,bronze,m,24,face);
      screw(b,m,x,y,-9.432,.034,v*.72);
    }
  }
}
