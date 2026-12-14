import {distantPart,silhouette} from './tailoring-distance.js';
import {T,Batch,mat,PI,TAU,clamp} from '../atelier.js';

// Signed rest-space cuts include a skirt hem below the waist and over
// two metres around the widest skirt and hat. Pack the range [-1,3).
export const cutOrigin=1;

// These are surface codes in a single skinned draw. They do not depend
// on dye colour: a red scarf and a red coat have different structures.
export const cloth={
  twill:1,coat:2,skirt:3,linen:4,apron:5,scarf:6,wool:7,leather:8,
  cuff:9,shoe:10,bag:11,sling:12,metal:13,hair:14,cheek:15,skin:16,
  straw:17,eye:18,cap:19,sleeve:20,fringe:21
};

// Store the cut on the rest mesh in metres. Limb bones have unit length
// at bind time, so the sleeve and gaiter need their actual worn lengths.
// The fourth component measures the distance to an edge or a turned seam.
export class Costume extends Batch{
  constructor(){
    super();this.pattern=[];this.rounded=[];
  }
  mark(u,v,kind,edge=1){
    const x=Math.round(16384*(u+cutOrigin)),y=Math.round(16384*(v+cutOrigin));
    if(x<0||y<0||x>65535||y>65535)throw Error('Costume exceeds fabric coordinates');
    this.pattern.push(x,y,kind,Math.round(16384*clamp(edge,0,3.99)));
  }
  face(points,color,kind,uv){
    const out=this.buffer(mat.plain),start=out.p.length;
    super.face(points,color,mat.plain);
    if(start===out.p.length)return;
    for(let i=0;i<points.length;i++){
      const [u,v,edge]=uv[i];
      this.mark(u,v,kind,edge);
    }
  }
  part(g,kind,color,x,y,z,w=1,h=1,d=1,rotation=null,tile=null,cut=0){
    const out=this.buffer(mat.plain),start=out.i.length,base=out.p.length/3;
    super.part(g,mat.plain,color,x,y,z,w,h,d,rotation,tile,cut);
    const low=distantPart(g);
    if(low)this.rounded.push({start,end:out.i.length,base,low});
    if(typeof kind!=='number')kind=0;
    const {position:p,uv,normal}=g.attributes;
    const limb=kind===cloth.sleeve||kind===cloth.cuff;
    const sy=limb?.271:1;
    const ring=g.type==='LatheGeometry',box=g.type==='BoxGeometry';
    const barrel=g.type==='CylinderGeometry',width=PI*(w+d);
    for(let i=0;i<p.count;i++){
      let u=uv.getX(i),v=uv.getY(i),edge=1;
      if(kind===cloth.sling){
        edge=.026-Math.abs(u);
      }else if(ring){
        u*=tile[0]*2.6;v=p.getY(i)+y;
        edge=Math.abs(v-g.parameters.points[0].y-y);
      }else if(box){
        const span=Math.abs(normal.getX(i))>.5?d:w;
        const depth=Math.abs(normal.getY(i))>.5?d:h;
        // Box panels are cut symmetrically. Keep half the width in
        // each direction (millimetres) so all four edges can be piped.
        if(kind===cloth.bag||kind===cloth.wool){
          edge=(Math.round(span*500)*256+Math.round(depth*500))/16384;
          u=(u-.5)*span;v=(v-.5)*depth;
        }else{u*=span;v*=depth;}
      }else if(barrel){
        edge=Math.abs(normal.getY(i))>.99?0:h*sy;
        u*=TAU*w;v*=h*sy;
      }else if(g.type==='TorusGeometry'){
        u*=TAU*g.parameters.radius;v*=TAU*g.parameters.tube;
      }else{
        if(kind===cloth.hair)edge=width;
        else u*=width;
        v*=PI*(.5*h*sy+.25*(w+d));
      }
      this.mark(u,v,kind,edge);
    }
  }
  apply(geo){
    if(this.pattern.length!==geo.attributes.position.count*4)throw Error('Missing costume surface coordinates');
    geo.setAttribute('cut',new T.Uint16BufferAttribute(this.pattern,4));
    return silhouette(geo,this.rounded);
  }
}
