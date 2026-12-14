import {T,PI,TAU,mat,smooth} from '../atelier.js';

// The folds are cut once in local coordinates. Keep shared normals along
// the ribs instead of stacking closed cylinders for each curtain and seam.
const pieces=new Map();
function cut(name,columns,rows,point,reverse=false){
  if(pieces.has(name))return pieces.get(name);
  const p=[],uv=[],ix=[];
  for(let i=0;i<=rows;i++)for(let j=0;j<=columns;j++){
    const a=p.length/3,[x,y,z,u,v]=point(j/columns,i/rows);
    p.push(x,y,z);uv.push(u,v);
    if(i&&j)ix.push(a-columns-2,a-columns-1,a,a-columns-2,a,a-1);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(reverse?ix.reverse():ix);
  g.computeVertexNormals();
  pieces.set(name,g);
  return g;
}
const brass=0xd4a355;
export function drapes(b,x,top,z,span,h,w,c,tie=brass,simple=false){
  const r=w*.062;
  b.cyl(x,top,z,r*.76,r*.76,span+w*.62,brass,mat.brass,8,[0,0,PI/2]);
  for(const s of [-1,1]){
    const u=x+s*span*.5;
    const cloth=cut('drape'+s,16,8,(a,v)=>{
      const gather=smooth(.03,.432,v)*smooth(1.07,.451,v);
      const open=1-gather*.57;
      const wave=Math.cos(TAU*(a*3.57+.124*(v-.4)));
      const edge=.031*Math.sin(a*TAU*2.57)*(1-smooth(0,.28,v));
      const reach=open*(.853+.293*v);
      return [s*(.145+(a-.873)*reach-.113*v),v-1+edge+.024*Math.sin(a*PI)*(1-v),
        open*(.124*wave+.026)+.104*Math.sin(v*PI),a-1.1,v];
    },s<0);
    b.part(cloth,mat.weave,c,u,top-.034*w,z,w,h,w,null,[1,1]);
    const at=u-s*.041*w,y=top-h*.618;
    b.oval(at,y,z+.094*w,.269*w,.084*w,.194*w,tie,mat.brass,null,10);
    b.oval(at-s*w*.093,y,z+.278*w,.082*w,.081*w,.046*w,brass,mat.brass);
    if(simple)continue;
    b.oval(u+s*.319*w,top,z,r*2,r*2,r*2,brass,mat.brass);
    const cord=at-s*.132*w;
    b.cyl(cord,y-w*.167,z+.274*w,w*.018,w*.014,w*.339,brass,mat.brass,6);
    b.cyl(cord,y-w*.427,z+.274*w,w*.031,w*.094,w*.214,0xe5ac55,mat.plain,8);
    for(let i=0;i<4;i++)b.cyl(u-s*w*(i*.291+.013),top,z,r,r,w*.143,brass,mat.brass,7);
  }
}

export function cushion(b,x,y,z,w,h,d,c,angle,style=-1){
  for(const s of [-1,1]){
    const key='cushion'+s+'/'+style;
    const pad=cut(key,8,8,(u,v)=>{
      const a=2*u-1,k=2*v-1;
      const sag=(1-a*a)*(1-k*k);
      const ripple=Math.cos(a*11+k*7)*Math.cos(k*6-a*3.1);
      const fill=.5*Math.pow(Math.max(0,sag),.32)*(1+.07*ripple*(1-sag));
      const pinch=style<0?0:.117*Math.exp(-37*(a*a+k*k));
      return [a*(.466+.034*k*k),k*(.467+.033*a*a),s*(fill-pinch),
        (style<0?-1.16:2*style)+u,v];
    },s<0);
    b.part(pad,mat.weave,c,x,y,z,w,h,d,angle,[1,1]);
  }
}

// The quilt turns over the visible edge, above the solid mattress.
export function coverlet(b,side,d,c,i){
  const cloth=cut('cover'+i%2,18,14,(u,v)=>{
    const x=2*u-1,t=2*v-1;
    const w=.062*Math.pow(Math.max(0,1-x*x),.356);
    const fold=.009*Math.sin(49*u+Math.sin(v*7))*(.26+.74*t*t);
    return [x*.5,.046+w-.251*smooth(.875,1,v)+fold,
      .5*t+.031*Math.sin(PI*v),2*(i%2)+u,v];
  },true);
  const x=-side*.269;
  b.part(cloth,mat.weave,c,x,.659,0,1.69,1,d+.089,null,[1,1]);
  b.box(x,.697,0,1.665,.08,d-.052,c,mat.plain,null,.036);
  cushion(b,side*.826,.757,0,.521,.819,.298,0xffdeb2,[-PI/2+.111,.107,-.076*side]);
}
