import {V,PI,mat} from '../atelier.js';
const oak=0x8e4927,ebony=0x412522,pin=0xe0a34b,linen=0xffdd9d,teal=0x225264,red=0xab3326;

function canvas(b,side){
  const at=(u,v)=>{
    const f=u*(1-v),span=side>0?1.024:.842;
    const puff=Math.sin(Math.PI*u)*Math.sin(2.35*v+.791)*(1-v);
    return [-.105+side*(span*f+.045),.736+v*(side>0?1.043:1.157)+f*.034,
      .053+.174*puff];
  };
  const line=[0,.063,.327,.648,.946,1];
  for(let i=0;i<7;i++)for(let j=1;j<line.length;j++){
    const a=i/7,c=(i+1)/7,u=line[j-1],w=line[j];
    const face=[at(u,a),at(w,a),at(w,c),at(u,c)];
    if(i===6)face.pop();
    const trim=j===1||j===5||i===0;
    b.face(side>0?face:face.reverse(),trim?(side>0?0xe6af62:0x802620):side>0?linen:red,mat.sails);
  }
  b.beam(new V(...at(0,0)),new V(...at(1,0)),.017,oak,mat.wood,6);
}

export function boatModel(b,sail){
  // Flared sides between a narrow keel and the stepped gunwale.
  const rib=t=>{
    const x=t*2-1,h=.427+.114*x*x+.033*x;
    const width=.308*Math.sin(Math.PI*t)**.702*(1-.113*x);
    return (s,k)=>[x*(.827+.249*k),.111+(h-.111)*k,s*width*(.27+.75*Math.sqrt(k))];
  };
  const bands=[[.372,red],[.487,linen],[.785,teal],[.832,pin],[1,ebony],[1.053,oak]];
  for(let j=0;j<16;j++){
    const a=rib(j/16),c=rib((j+1)/16);
    const deck=[a(-1,1),a(1,1),c(1,1),c(-1,1)];
    if(!j)deck.shift();
    if(j===15)deck.pop();
    b.face(deck,0xb77b43,mat.wood);
    for(const s of [-1,1]){
      let k=0;
      for(const [height,tint] of bands){
        const panel=[a(s,k),c(s,k),c(s,height),a(s,height)];
        b.face(s>0?panel:panel.reverse(),tint,mat.wood);
        k=height;
      }
      b.beam(new V(...a(s,1.053)),new V(...c(s,1.053)),.014,pin,mat.brass,5,true);
    }
  }
  b.box(0,.108,0,1.621,.058,.063,ebony,mat.wood);
  for(const s of [-1,1]){
    b.box(s*.51,.087,0,.137,.174,.479,ebony,mat.wood);
    for(const a of [-1,1])b.box(s*.51,.173,a*.19,.094,.211,.075,pin,mat.brass,[a*.33,0,0]);
  }
  if(!sail){
    for(const x of [-.454,.024,.478])b.box(x,.493,0,.148,.047,.474,oak,mat.wood);
    for(const s of [-1,1]){
      b.beam(new V(-.841,.551,s*.241),new V(.697,.786,s*.241),.023,pin,mat.brass,7);
      b.oval(.787,.801,s*.241,.204,.068,.028,oak,mat.wood,[0,0,.179],12);
    }
    return;
  }
  b.cyl(-.105,1.251,0,.019,.036,1.621,oak,mat.wood);
  b.box(.336,.538,0,.416,.149,.374,linen,mat.wood);
  b.box(.336,.626,0,.47,.051,.46,teal,mat.wood);
  for(const s of [-1,1]){
    canvas(b,s);
    for(const x of [.216,.336,.456])b.box(x,.549,s*.197,.075,.074,.026,teal,mat.wood);
    for(let j=0;j<5;j++){
      const [x,y,z]=rib(.268+j*.106)(s,.641);
      b.cyl(x,y,z,.046,.044,.029,pin,mat.brass,9,[PI/2,0,0]);
      b.cyl(x,y,z+.019*s,.027,.027,.017,ebony,mat.wood,9,[PI/2,0,0]);
    }
    for(const x of [-.946,.969]){
      b.beam(new V(-.105,1.932,0),new V(x,.568,s*.115),.006,linen,mat.wood,5,true);
    }
  }
  b.face([[-.104,1.905,0],[-.104,2.102,0],[.341,2.047,.077],[.25,1.983,.062]],red,mat.sails);
}
