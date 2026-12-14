import {lamps} from './promenade.js';
import {T,V,PI,TAU,Batch,mat,glow,clamp,random} from './atelier.js';
import {oak,ink,cream,brass,pine,ruby,dial} from './architecture.js';
import {shops,street,streetY,streetHouses,garlands} from './layout.js';
import {cafeCounter,clockCounter} from './details.js';

function lettering(parent,label,color){
  const panel=document.createElement('canvas');
  panel.width=1024;panel.height=192;
  const pen=panel.getContext('2d');
  pen.fillStyle='#'+color.toString(16).padStart(6,'0');
  pen.fillRect(0,0,1024,192);
  pen.strokeStyle='#e6b764';pen.lineWidth=7;pen.strokeRect(9,9,1006,174);
  pen.lineWidth=2;pen.strokeRect(18,18,988,156);
  pen.fillStyle='#ffe5af';pen.font='bold 86px Georgia, serif';pen.textAlign='center';
  pen.fillText('✦  '+label+'  ✦',512,125);
  const tex=new T.CanvasTexture(panel);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const sign=new T.Mesh(new T.PlaneGeometry(4.86,.92),new T.MeshBasicMaterial({map:tex}));
  sign.position.set(0,4.29,.5);parent.add(sign);
}
function lanterns(parent){
  const cable=new Batch(), bulbs=new Batch(), stars=new T.Group();parent.add(stars);
  for(const z of garlands){
    const ground=streetY(z),ends=[];
    const spread=z>=52?5.34:4.62;
    for(const side of [-1,1]){
      const shop=shops.find(s=>s.sign===side&&Math.abs(z-s.z)<5.2);
      const house=streetHouses.find(s=>s.porch.sign===side&&Math.abs(z-s.z)<s.w/2);
      const wall=shop?Math.abs(shop.x-street):house?.porch.out;
      const u=street+side*spread,y=wall?(shop??house).y+4.54:ground+6.07;
      ends.push(y);
      if(wall){
        const x=street+side*(wall-.03);
        cable.box(x,y,z,.142,.62,.177,ink,mat.brass);
        cable.beam(new V(x,y,z),new V(u,y,z),.049,ink,mat.brass);
        cable.beam(new V(x,y-.27,z),new V(u+side*.25,y,z),.029,ink,mat.brass);
      }else{
        cable.cyl(u,(ground+y)*.5,z,.077,.104,y-ground,oak,mat.wood,8);
        cable.cyl(u,ground+.165,z,.135,.157,.34,brass,mat.brass,8);
      }
      cable.oval(u,y+.065,z,.11,.136,.11,brass,mat.brass);
    }
    const at=i=>ends[0]+(ends[1]-ends[0])*i/20-.0081*i*(20-i);
    for(let i=0;i<=20;i++){
      const x=street+(i-10)*spread/10,y=at(i);
      if(i<20)cable.beam(new V(x,y,z),new V(x+spread/10,at(i+1),z),.018,ink);
      if(i%2!==0||i===0||i===20)continue;
      cable.cyl(x,y-.08,z,.051,.068,.22,oak,mat.plain,6);
      bulbs.oval(x,y-.29,z,.137,.196,.137,i%4?0xffeeb4:0xffb340,mat.lit,null,7);
      if(mat.art&&i%6===4)mat.art.lightAt(bulbs,x,y-.29,z,6.38,null,'wire',12.8);
      if(!mat.art&&i%8===2)glow(stars,x,y-.29,z,1.38,0xffb041);
    }
  }
  // Follow the actual lamp posts, leaving both the landing and bridge clear.
  for(const line of lamps)for(let j=1;j<line.length;j++){
    const [start,from]=line[j-1],[end,to]=line[j];
    const length=Math.hypot(end-start,to-from),n=Math.ceil(length/1.34)*2;
    let prev;
    for(let k=0;k<=n;k++){
      const u=k/n,height=5.665-Math.min(.263,.021*length)*4*u*(1-u);
      const pt=new V(start+(end-start)*u,height,from+(to-from)*u);
      if(k)cable.beam(prev,pt,.015,ink);
      if(k%2){
        cable.cyl(pt.x,pt.y-.032,pt.z,.038,.054,.081,brass,mat.brass,8);
        if(mat.art&&k%4===1)mat.art.lightAt(bulbs,pt.x,pt.y-.118,pt.z,4.54,null,'wire',7.9);
        bulbs.oval(pt.x,pt.y-.118,pt.z,.079,.096,.079,k%4===1?0xffe295:0xffac48,mat.lit,null,10);
      }
      prev=pt;
    }
    if(!mat.art)glow(stars,(start+end)/2,5.32,(from+to)/2,2.34,0xffba47);
  }
  cable.build(parent);bulbs.build(stars,false);
  return stars;
}
function gear(parent,x,y,z,r,n,dark=false){
  const b=new Batch(),c=dark?0xbc7139:0xe9ad48;
  b.part(new T.TorusGeometry(.78*r,.116*r,7,36),mat.brass,c,0,0,0);
  b.cyl(0,0,0,.26*r,.26*r,.24,brass,mat.brass,20,[PI/2,0,0]);
  b.cyl(0,0,.161,.108*r,.108*r,.18,ink,mat.brass,16,[PI/2,0,0]);
  for(let i=0;i<n;i++){
    const a=i*TAU/n;
    b.box(Math.sin(a)*r*.903,Math.cos(a)*r*.903,0,2.46*r/n,.185*r,.153,c,mat.brass,[0,0,-a]);
    if(i%3===0)b.box(Math.sin(a)*r*.445,Math.cos(a)*r*.445,0,r*.105,r*.66,.106,c,mat.brass,[0,0,-a]);
  }
  const wheel=b.build(parent,false);wheel.position.set(x,y,z);return wheel;
}
function paintedClock(b,parent){
  dial(b,0,3.16,-9.51,.795);
  const runModel=clockCounter(b,parent);
  const gears=[gear(parent,-.72,1.94,-8.08,.679,24),gear(parent,.269,1.765,-8.08,.42,15,true),gear(parent,.926,1.984,-8.08,.332,12)];
  const phase=[0,.07,.2];
  for(const g of gears){
    b.cyl(g.position.x,(1.26+g.position.y)/2,-8.29,.078,.12,g.position.y-1.26,ink);
    b.cyl(g.position.x,g.position.y,-8.18,.078,.078,.33,ink,mat.brass,12,[PI/2,0,0]);
  }
  return {runModel,drive(distance){
    gears.forEach((g,i)=>g.rotation.z=distance/42*[3,-4.8,6][i]+phase[i]);
  }};
}
function stool(b,x,z){
  if(mat.art)return mat.art.stool(b,x,z);
  b.cyl(x,.51,z,.482,.446,.17,ruby,mat.wood,16);
  b.cyl(x,.385,z,.484,.471,.094,brass,mat.brass,16);
  for(const s of [-1,1])for(const k of [-1,1])b.cyl(x+s*.27,.22,z+k*.27,.048,.058,.42,oak,mat.wood,6);
}
function tea(b,x,y,z){
  if(mat.art)return mat.art.cup(b,x,y,z);
  b.cyl(x,y+.03,z,.25,.186,.04,cream,mat.plain,22);
  b.cyl(x,y+.163,z,.167,.093,.245,cream,mat.plain,22);
  b.cyl(x,y+.29,z,.14,.14,.012,0x411d16,mat.plain,22);
  b.part(new T.TorusGeometry(.073,.022,6,14),mat.porcelain??mat.plain,cream,x+.169,y+.17,z);
}
function room(parent,isCafe){
  const b=new Batch(), c=isCafe?ruby:pine, rnd=random(1127);
  const dark=0x37201c;
  mat.art?.paneling(b,c);
  b.box(0,.037,-4.52,3.39,.03,7,c);
  for(const s of [-1,1]){
    b.box(s*1.54,.057,-4.53,.048,.019,6.86,brass);
    b.box(s*4.95,.61,-5,.21,1.23,9.64,c,mat.wood);
    b.box(s*4.89,1.24,-5,.36,.11,9.68,oak,mat.wood);
    for(let j=0;j<4;j++){
      b.box(s*4.94,2.14,-1-j*2.62,.33,4.32,.24,oak,mat.wood);
      if(s===1){
        if(j===2)b.box(-1.51,4.21,-1-j*2.62,6.98,.26,.23,oak,mat.wood);
        else b.box(0,4.21,-1-j*2.62,10,.26,.23,oak,mat.wood);
      }
    }
    for(const z of [-2.5,-5.43]){
      if(s===1&&z<-4)continue;
      const x=s*3.41;
      if(mat.art)mat.art.table(b,x,z,c);
      else{
        b.cyl(x,.53,z,.102,.22,1,oak,mat.wood,12);
        b.cyl(x,.113,z,.45,.5,.16,c,mat.wood,18);
        b.cyl(x,1.039,z,.93,.91,.133,0xab6738,mat.wood,24);
        b.cyl(x,.96,z,.92,.92,.06,brass,mat.brass,24);
      }
      const gap=mat.art?.933:1.11;
      stool(b,x+.12,z-gap);stool(b,x-.12,z+gap);
      if(isCafe){
        tea(b,x+.22,1.11,z-.42);tea(b,x-.2,1.11,z+.37);
        if(mat.art)mat.art.posy(b,x+.175,1.106,z,x+z);
        else{
          b.cyl(x+.31,1.26,z,.089,.16,.323,pine,mat.brass,10);
          for(let j=0;j<6;j++)b.oval(x+.32+(rnd()-.5)*.33,1.58+rnd()*.23,z+.15*rnd(),.1,.13,.12,j%2?0xef7854:0xffcf61);
        }
      }else{
        if(mat.art)mat.art.footshade(b,x,1.107,z,1.479);
        b.cyl(x,1.169,z,.49,.49,.113,brass,mat.brass,22);
        b.cyl(x,1.245,z,.41,.41,.07,cream,mat.porcelain??mat.plain,mat.art?32:22);
        for(let k=0;k<4;k++)b.box(x,1.297,z,.031,.024,.81,ink,mat.plain,[0,k*PI/4,0]);
      }
    }
    if(isCafe)for(let j=0;j<4;j++){
      const y=1.35+j*.64;
      b.box(s*3.24,y,-9.38,2.85,.104,.69,oak,mat.wood);
      if(mat.art){mat.art.shelf(b,s,j,y);continue;}
      for(let i=0;i<7;i++){
        const x=s*(1.99+.395*i),h=.26+.27*rnd();
        b.cyl(x,y+.07+h/2,-9.28,.119,.161,h,[c,brass,pine,ruby,dark][i%5],mat.brass,10);
        b.cyl(x,y+.088+h,-9.28,.144,.14,.066,brass,mat.brass,10);
        b.cyl(x,y+.05+h*.48,-9.28,.144,.148,h*.4,cream,mat.plain,10);
      }
    }
  }
  b.box(0,.57,-7.93,8.25,1.1,1.09,c,mat.wood);
  b.box(0,1.18,-7.94,8.59,.19,1.33,0x8b4a28,mat.burl??mat.wood);
  if(mat.art){
    b.box(0,1.171,-7.268,8.55,.019,.029,brass,mat.brass);
    if(isCafe)for(const x of [-3.24,3.24])for(let j=0;j<4;j++){
      b.box(x,1.366+j*.64,-9.023,2.833,.022,.021,brass,mat.brass);
    }
  }
  for(const y of [.16,1.063]) b.box(0,y,-7.35,8.24,.046,.062,brass,mat.brass);
  for(let k=-3;k<=3;k++){
    b.box(k*1.14,.603,-7.375,.99,.67,.064,oak,mat.wood);
    b.box(k*1.14,.603,-7.31,.91,.598,.084,c,mat.wood);
    b.box(k*1.14,.603,-7.25,.155,.155,.047,brass,mat.brass,[0,0,PI/4]);
  }
  for(let k=-1;k<=1;k++){
    const x=k*2.51;
    if(k===1)continue;
    if(mat.art){
      b.cyl(x,4.256,-6,.187,.143,.044,brass,mat.brass,24);
      b.cyl(x,3.811,-6,.063,.057,.133,brass,mat.brass,20);
    }
    b.cyl(x,3.89,-6,.024,.024,.86,ink);
    b.cyl(x,3.53,-6,.073,.388,.44,brass,mat.brass,mat.art?36:15);
    if(mat.art){
      b.cyl(x,3.325,-6,.396,.414,.047,pine,mat.plain,36);
      b.cyl(x,3.289,-6,.415,.42,.024,brass,mat.brass,36);
      b.cyl(x,3.753,-6,.069,.09,.128,brass,mat.brass,18);
    }
    b.oval(x,3.28,-6,.215,.226,.215,0xffdc83,mat.lit,null,mat.art?22:8);
    glow(parent,x,3.27,-6,1.42);
  }
  let animate=()=>{};
  if(isCafe){
    const fairy=cafeCounter(b,parent);
    mat.art?.mill(b);
    const cups=mat.art?[[-2.21,-8.058,-.67],[-1.391,-7.672,1.965],[.839,-7.642,-.559],[1.63,-8.002,2.717]]:
      [-2.1,-.91,.91,1.86].map(x=>[x,-7.78,0]);
    for(const [x,z,a] of cups){
      b.at(x,1.28,z,a);tea(b,0,0,0);b.at();
    }
    for(let i=0;i<3;i++){
      if(mat.art){
        mat.art.pot(b,2.36+i*.53,1.277,-8.176,i);
        continue;
      }
      b.cyl(2.36+i*.53,1.73,-8,.196,.191,.89,brass,mat.brass,14);
      b.oval(2.36+i*.53,2.15,-8,.212,.194,.212,brass,mat.brass);
    }
    const steam=new T.Group();parent.add(steam);
    for(let j=0;j<12;j++)glow(steam,0,0,0,.24,0xfff9e5);
    animate=(t,state)=>{
      fairy.visible=state.lamps;
      light.intensity=state.lamps?37:25;
      steam.children.forEach((p,i)=>{
      const f=(t*.502+i*.137)%1;
      const [x,z]=cups[i%4];
      p.position.set(x+Math.sin(f*9)*.061,1.58+f*.91,z);
      p.material.opacity=.36*(1-f);
      });
    };
  }else{
    b.box(0,2.41,-9.69,3.78,3.56,.2,pine,mat.wood);
    const {runModel,drive}=mat.art?mat.art.regulators(b,parent):paintedClock(b,parent);
    animate=(t,state)=>{
      runModel(state.track,t);
      drive(state.track);
    };
  }
  b.build(parent,false);
  const light=new T.PointLight(0xffba71,30,10);light.position.set(0,3.5,-5.9);parent.add(light);
  return animate;
}
function glazedLeaf(frame,s,paint){
  const x=s*.54;
  frame.box(x,.582,0,1.08,1.137,.172,paint,mat.wood);
  frame.box(x,2.706,0,1.08,.337,.172,paint,mat.wood);
  for(const k of [-1,1]){
    frame.box(x+.44*k,1.84,0,.201,1.41,.172,paint,mat.wood);
    frame.box(x+.355*k,1.84,0,.054,1.462,.203,oak,mat.wood);
    frame.box(x,1.84+.707*k,0,.703,.051,.203,oak,mat.wood);
    frame.box(x,.601,k*.094,.78,.798,.037,oak,mat.wood);
    frame.box(x,.601,k*.117,.713,.722,.037,paint,mat.wood);
    frame.box(s*.939,1.143,k*.098,.079,.338,.025,brass,mat.brass);
  }
  frame.face([[x-.34,1.14,0],[x+.34,1.14,0],[x+.34,2.54,0],[x-.34,2.54,0]],0xffffff,mat.glaze);
}
export function workshops(parent){
  const stars=lanterns(parent);
  const each=shops.map(({x,y,z,sign,id})=>{
    const pivot=new T.Group(), interior=new T.Group(), isCafe=id==='cafe', b=new Batch();
    pivot.position.set(x,y,z);pivot.rotation.y=-sign*PI/2;
    parent.add(pivot);pivot.add(interior);
    lettering(pivot,isCafe?'CAFÉ DU LAC':'HORLOGER',isCafe?ruby:pine);
    b.box(0,4.29,.29,5.02,1.04,.28,brass,mat.brass);
    if(!isCafe)dial(b,0,6.02,.51,1.2);
    // A 1.88 m double door in the wider masonry opening. Hide the
    // running clearance behind the stops on the street side. When open
    // the free edges must stay within the 1.01 m entrance recess.
    const hinge=mat.art?.94:1.084;
    if(mat.art){
      const color=isCafe?ruby:pine;
      for(const s of [-1,1]){
        b.box(s*1.071,1.447,-.07,.073,2.852,.323,color,mat.wood);
        b.box(s*1.014,1.447,.146,.208,2.852,.089,oak,mat.wood);
        b.box(s*1.013,1.447,.197,.136,2.855,.025,color,mat.wood);
        b.box(s*.949,1.447,.214,.018,2.812,.019,brass,mat.brass);
        for(const h of [.387,1.41,2.554]){
          b.cyl(s*1.023,h,-.096,.024,.024,.21,brass,mat.brass,10);
          b.cyl(s*1.023,h+.106,-.096,.028,.028,.026,brass,mat.brass,10);
        }
      }
      b.box(0,2.849,.138,2.174,.096,.169,oak,mat.wood);
      b.box(0,2.818,.229,1.927,.018,.022,brass,mat.brass);
    }
    b.build(pivot,false);
    const animate=room(interior,isCafe);
    const doors=[-1,1].map(s=>{
      const frame=new Batch();
      if(mat.art)glazedLeaf(frame,s,isCafe?ruby:pine);
      else{
        frame.box(s*.54,1.443,0,1.08,2.86,.152,isCafe?ruby:pine,mat.wood);
        frame.box(s*.54,1.84,0,.786,1.54,.167,0x784626,mat.wood);
        frame.box(s*.54,1.84,0,.66,1.4,.188,0xc5af7d,mat.pane??mat.brass);
      }
      frame.box(s*.54,1.84,0,.048,1.4,.195,oak);
      frame.box(s*.54,2.03,0,.69,.047,.198,oak);
      for(const k of [-1,1]){
        if(mat.art){
          frame.cyl(s*.94,1.14,.115*k,.033,.033,.032,brass,mat.brass,10,[PI/2,0,0]);
          frame.oval(s*.94,1.14,.135*k,.065,.055,.025,brass,mat.brass,null,12);
          frame.box(s*.94,1.061,.116*k,.017,.047,.012,ink,mat.plain);
        }else frame.oval(s*.94,1.14,.135*k,.075,.081,.091,brass,mat.brass);
      }
      const leaf=frame.build(pivot,false);
      leaf.position.x=-s*hinge;
      if(mat.art){leaf.position.y=.032;leaf.scale.set(hinge/1.084,.986,1);}
      return leaf;
    });
    return (t,state,px,pz,inside)=>{
      const dist=Math.hypot(x-px,z-pz);
      interior.visible=inside&&dist<27;
      if(interior.visible)animate(t,state);
      const angle=inside?clamp((5-dist)/3,0,1)*PI*.5:0;
      doors[0].rotation.y=-angle;doors[1].rotation.y=angle;
    };
  });
  return (t,state,x,z,inside)=>{
    stars.visible=state.lamps;
    each.forEach(update=>update(t,state,x,z,inside));
  };
}
