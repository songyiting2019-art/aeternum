import {T,mat,PI,random} from '../atelier.js';
import {manuscript} from './manuscript.js';

const gilt=0xce8a37,oxblood=0x672325;
const width=.544,depth=.354;

// Most leaves are compressed together. The very fine lines need to
// survive minification without hundreds of flickering coplanar strips.
function cutEdges(){
  const page=document.createElement('canvas'),rng=random(57123);
  const w=page.width=1024,h=page.height=256;
  const c=page.getContext('2d');
  const wash=c.createLinearGradient(0,0,0,h);
  for(const [v,tint] of [[0,'#cf9c63'],[.075,'#ffe2a8'],[.37,'#edc789'],[.89,'#e2b77f'],[1,'#995837']]){
    wash.addColorStop(v,tint);
  }
  c.fillStyle=wash;c.fillRect(0,0,w,h);
  for(let j=0;j<83;j++){
    const ink=j%7===0;
    const y=(j+rng()*.55)*h/83,phase=rng()*6;
    for(const light of [false,true]){
      c.strokeStyle=light?'#fffbda':'#582710';
      c.globalAlpha=ink?.7:rng()*.34+.2;
      c.lineWidth=light?.91:ink?2.1:1.02;
      c.beginPath();
      for(let x=0;x<=w;x+=12){
        const d=y+.9*Math.sin(x*.012+phase)+.48*Math.cos(x*.021+j)+rng()*.53;
        c.lineTo(x,d-(light?1.19:0));
      }
      c.stroke();
    }
  }
  c.globalAlpha=1;
  for(let i=0;i<3927;i++){
    c.fillStyle=i&1?'#ffefd83a':'#5b2a0b2d';
    c.fillRect(w*rng(),h*rng(),1+rng()*17,.5+rng());
  }
  const map=new T.CanvasTexture(page);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  return new T.MeshStandardMaterial({map,vertexColors:true,roughness:.94});
}

// The gutter is shared. Each section above it has more camber and is
// pulled a little farther back from the edge of the cover.
function leaf(side,t,v,k){
  const arch=.047*(1-(1-t)**11)+.032*Math.sin(PI*t)-.023*t*t;
  const ripple=.0031*Math.sin(4*v+t*2)+.0023*Math.cos(8*v+side*t*3);
  const section=.0026*Math.sin(k*PI*4)+.0014*Math.cos(29*k+v);
  const x=side*t*(width-.012*k+section+.002*v*k);
  const y=.034+k*(.069+arch+ripple+.004*side*t);
  const z=v*(depth+.006*(1-k)+.0017*Math.sin(k*27+t*4))+.002*k*t*side;
  return [x,y,z];
}

// Loose leaves are real surfaces. Curl is concentrated at the unsewn
// corners so a fine, warm shadow remains between the top two leaves.
function loose(side,t,v,sheet,underside=0){
  const p=leaf(side,t,v,1);
  const corner=t**6*((1-side*v)*.5)**5;
  const lift=.0033+.0017*t**3+.0075*corner+.0019*(t*v)**2;
  p[0]-=side*sheet*(.001*t+.003*corner);
  p[1]+=lift*sheet-underside;
  p[2]-=.0012*sheet*v*t;
  return p;
}

// Smooth normals for the broad curves. Each fore-edge still has a sharp
// crease where it meets the page. Batch.part bakes the local transform.
function patch(b,n,m,sample,reverse,material,tint=0xffffff){
  const xyz=[],uv=[],indices=[];
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
    const [p,s,t]=sample(i/n,j/m);
    xyz.push(...p);
    if(material.map)uv.push(s,t);
    if(i&&j){
      const k=j*(n+1)+i,a=k-n-2;
      if(reverse)indices.push(a,k,a+1,a,k-1,k);
      else indices.push(a,a+1,k,a,k,k-1);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  if(material.map)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);g.computeVertexNormals();
  b.part(g,material,tint,0,0,0,1,1,1,null,[1,1]);
}
function pages(b,side,edges,ink){
  const n=34,m=22;
  for(const end of [-1,1]){
    patch(b,n,15,(t,k)=>[leaf(side,t,end,k),t,k],side!==end,edges);
  }
  patch(b,m,15,(u,k)=>[leaf(side,1,u*2-1,k),u,k],side>0,edges);
  // Close the block under the loose sheets. Only the uppermost leaf
  // carries the illuminated text. Dark paper in the cleft casts a fine line.
  patch(b,n,m,(t,u)=>[leaf(side,t,2*u-1,1)],side>0,mat.plain,0xa77646);
  for(let sheet=1;sheet<=2;sheet++){
    const top=sheet===2;
    const at=(t,u,low=0)=>loose(side,t,u*2-1,sheet,low*.00183);
    patch(b,n,m,(t,u)=>[at(t,u),.5+side*.5*t,1-u],side>0,top?ink:mat.plain,top?0xffffff:0xeac588);
    patch(b,n,m,(t,u)=>[at(t,u,1)],side<0,mat.plain,0xa0693b);
    const edge=top?0xffe9b8:0xf9d498;
    for(const end of [0,1])patch(b,n,1,(t,k)=>[at(t,end,1-k)],side!==(2*end-1),mat.plain,edge);
    patch(b,m,1,(u,k)=>[at(1,u,1-k)],side>0,mat.plain,edge);
  }
}

function binding(b){
  b.cyl(0,.033,0,.031,.031,.764,oxblood,mat.plain,24,[PI/2,0,0]);
  for(const s of [-1,1]){
    b.box(s*.291,.018,0,.558,.031,.767,oxblood,mat.plain,null,.006);
    b.box(s*.291,.018,s*.001,.556,.006,.7675,0x9d4227,mat.plain,null,.0011);
    for(const x of [.551,.56])b.box(s*x,.0337,0,.0027,.0013,.734,gilt,mat.brass);
    for(const end of [-1,1]){
      b.box(s*.286,.0337,end*.372,.534,.0014,.003,gilt,mat.brass);
      for(const y of [.011,.024])b.box(s*.295,y,end*.3836,.529,.0016,.0014,gilt,mat.brass);
      // Folded brass on the head and tail of the leather board.
      b.box(s*.531,.018,end*.383,.08,.033,.006,gilt,mat.brass,null,.0019);
      b.box(s*.568,.018,end*.349,.006,.033,.07,gilt,mat.brass,null,.0019);
      b.box(s*.556,.034,end*.366,.029,.004,.036,0xda9d4d,mat.brass,null,.001);
      b.oval(s*.558,.038,end*.37,.005,.0026,.005,gilt,mat.brass);
    }
    for(const y of [.011,.024])b.box(s*.57,y,0,.0017,.0017,.62,gilt,mat.brass);
  }
}
function ribbon(b){
  // Run the ribbon over the leaf, around its tail and down onto the
  // desktop. The two fine woven selvedges follow exactly the same fold.
  const rows=[];
  for(let j=0;j<=22;j++){
    const v=2*j/22-1;
    rows.push(u=>{
      const p=loose(1,.044+.025*u+.008*v,v,2);
      p[1]+=.0015;return p;
    });
  }
  const last=rows.at(-1);
  for(const [x,y,z] of [[.029,.001,.363],[.031,.005,.374],[.034,.022,.384],[.037,.065,.39],
    [.041,.099,.396],[.047,.118,.408],[.06,.13,.437],[.085,.13,.487]]){
    rows.push(u=>[x+u*.013,y>=.13?.005:Math.max(.006,last(u)[1]-y),z-u*.004*Math.min(1,(z-.36)*10)]);
  }
  rows.push(u=>[.099+u*.013,.005,.516-.014*(1-Math.abs(u))-u*.005]);
  const cords=[-1,-.91,-.81,-.71,.72,.81,.91,1];
  for(let j=1;j<rows.length;j++)for(let i=1;i<cords.length;i++){
    const a=cords[i-1],c=cords[i],start=rows[j-1],end=rows[j];
    const edge=i===2||i===6,base=i===4?0x9e1d28:0x721923;
    b.face([start(a),end(a),end(c),start(c)],edge?0xd4a053:base,mat.plain);
  }
}
export function folio(b){
  const x=-10.154,z=-20.088,h=7.45,save=b.basis.clone();
  mat.art.footshade(b,x,h,z,1.552,1.06);
  b.basis.multiply(new T.Matrix4().makeTranslation(x,h,z));
  binding(b);
  const ink=manuscript(),edges=cutEdges();
  for(const s of [-1,1])pages(b,s,edges,ink);
  ribbon(b);
  b.basis.copy(save);
}
