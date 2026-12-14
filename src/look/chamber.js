import {T,V,PI,mat} from '../atelier.js';
import {candles} from './candles.js';
import {clockKey} from './clock-key.js';
import {readingRoom} from './library.js';

const gold=0xe6ad55,bronze=0x965327,wood=0x412227,lead=0x293749;

// A pair of glazed lancets at the high end of the reading room.
// These are the bright shapes reflected in the globe, the inkpot and
// the gilt rims of the stand. The dark bars sit in front of the panes.
function lancet(b,sign,window){
  const save=b.basis.clone();
  b.at(-10+6.96*sign,8.527,-20.5,-sign*PI/2);
  const arch=x=>3.42+Math.sqrt(Math.max(0,1.15**2-x*x))*1.41;
  const glass=0xe1f6ff,edge=0x5fc4d2;
  for(let i=-16;i<16;i++){
    const a=i*1.15/16,c=(i+1)*1.15/16;
    const tint=new T.Color(i<-14||i>=14?edge:glass).multiplyScalar(sign>0?.295:.73);
    b.face([[a,.09,.025],[c,.09,.025],[c,arch(c),.025],[a,arch(a),.025]],tint,window);
    const pt=x=>new V(x,arch(x),.119);
    b.beam(pt(a),pt(c),.085,wood,mat.wood,8);
  }
  for(const x of [-1.16,-.572,0,.572,1.16]){
    const h=arch(x);
    b.box(x,h*.5,.104,Math.abs(x)>1?.168:.056,h,.114,lead,mat.wood);
    b.box(x,h*.5,.17,.023,h,.024,bronze,mat.brass);
  }
  for(const y of [.092,1.219,2.358,3.42])b.box(0,y,.113,2.35,.059,.124,wood,mat.wood);
  for(const dir of [-1,1])for(let i=-2;i<=2;i++){
    const x=i*.573,y=3.42+dir*.56;
    if(i<2)b.beam(new V(x,y,.131),new V(x+.573,3.42,.131),.014,lead,mat.brass,6);
  }
  // Lacquered leads and small panes of coloured glass interrupt the two
  // bright rectangles without changing the lights reflected at the desk.
  for(const s of [-1,1]){
    for(const y of [.65,1.79,2.91]){
      const x=.867*s;
      b.box(x,y,.081,.267,.267,.038,lead,mat.brass,[0,0,PI/4]);
      b.box(x,y,.104,.211,.211,.021,0x166990,window,[0,0,PI/4]);
    }
  }
  b.cyl(0,3.937,.167,.471,.471,.074,lead,mat.brass,24,[PI/2,0,0]);
  for(let i=0;i<8;i++){
    const a=i*PI/4;
    b.oval(.259*Math.sin(a),3.937+.259*Math.cos(a),.224,.065,.164,.034,
      i%2?0x973427:0x0d6492,window,[0,0,-a]);
  }
  b.oval(0,3.937,.222,.088,.088,.042,0xe0993b,window);
  b.box(0,.031,.017,2.623,.162,.504,0xd6bf9f,mat.dressed);
  b.basis.copy(save);
}
function tableInlay(b){
  const y=7.451,d=1.634;
  for(const inset of [.039,.057]){
    for(const sign of [-1,1]){
      b.box(-10,y,-20.36+sign*(d*.5-inset),4.476-2*inset,.002,.006,gold,mat.brass);
      b.box(-10+sign*(2.238-inset),y,-20.36,.006,.002,d-2*inset,gold,mat.brass);
    }
  }
  for(let k=0;k<26;k++){
    const x=-12.103+k*.168;
    b.box(x,7.371,-19.541,.025,.026,.007,gold,mat.brass,[0,0,PI*.25]);
  }
  clockKey(b);
}

export function readingLight(b,parent,shared){
  readingRoom(b);
  const panes=new T.MeshBasicMaterial({vertexColors:true});
  for(const s of [-1,1])lancet(b,s,panes);
  tableInlay(b);
  const glint=candles(b,parent,shared.windTime);
  const skylight=new T.PointLight(0xa7d6ff,36,10.3);
  skylight.position.set(-5.2,10.47,-19.37);
  const candle=new T.PointLight(0xffae52,1.24,3.24);
  candle.position.copy(glint.position);
  parent.add(skylight,candle);
  return time=>{
    const d=shared.day.value;
    glint.material.opacity=.61+.047*Math.sin(time*7.8)+.087*Math.sin(4.39*time);
    candle.intensity=.44+1.27*glint.material.opacity;
    panes.color.setRGB(.33+5.61*d,.58+6.484*d,1.25+7.753*d);
    skylight.intensity=7.1+43.5*d;
  };
}
