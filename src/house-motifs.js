import {T,V,mat,TAU,PI} from './atelier.js';

const gold=0xdba54e,cream=0xffdfb6,ruby=0x932f2e,honey=0xffbf65;
const brass=0x88633b,walnut=0x4b281f,ink=0x172a41,leaf=0x286058;
const hoop=new T.TorusGeometry(1,.034,6,27);

// The rooms upstairs belong to the people who work downstairs. Give
// each family its own embroidered panel, with a local motif.
export function tapestry(b,trade,c){
  function thread(x,y,w,h,paint,angle=0,z=.071){
    b.box(x,1.951+y,z,w,h,.016,paint,mat.plain,[0,0,angle]);
  }
  const night=trade==='stars'||trade==='ink';
  const ground=night?ink:trade==='wash'?0x426490:trade==='music'?cream:c;
  b.box(0,1.951,.025,1.603,1.129,.05,ground,mat.wood);
  for(const s of [-1,1]){
    thread(.762*s,0,.017,1,gold);
    for(let k=0;k<14;k++)thread((k-6.5)*.105,.439*s,.046,.034,gold);
  }
  if(trade==='music'){
    for(let j=-2;j<=2;j++)thread(0,j*.103,1.304,.013,walnut);
    for(let i=0;i<6;i++){
      const x=(i-2.5)*.213,y=.0515*[0,2,1,-2,-3,-1][i];
      b.oval(x,y+1.951,.105,.067,.041,.021,ruby,mat.plain,[0,0,.266]);
      thread(x+.054,y+.11,.013,.241,ruby,0,.093);
      if(i%2===1)thread(x-.053,y+.232,.233,.042,ruby,Math.atan([0,2,-1,-3,-1,2][i]*.0515/.213),.097);
    }
  }else if(trade==='stars'||trade==='ink'){
    const count=trade==='stars'?7:5;
    for(let i=0;i<count;i++){
      const x=(i-(count-1)/2)*1.226/(count-1);
      const r=trade==='stars'?.081:.094;
      if(trade==='stars'){
        b.oval(x,1.961,.097,r,r,.012,cream,mat.plain,null,16);
        if(i!==3)b.oval(x+Math.sign(i-3)*.043*(4-Math.abs(i-3)),1.961,.119,r,r,.014,ground,mat.plain,null,16);
      }else{
        const a=(i-2)*.217;
        b.oval(x,1.992,.1,.069,.242,.021,i%2?gold:cream,mat.plain,[0,0,a],11);
        thread(x+.021*a,-.068,.018,.503,ruby,a,.142);
      }
      for(const s of [-1,1])thread(x+.016,.306*s,.05,.05,gold,PI/4);
    }
  }else if(['host','wash','art','lodge'].includes(trade)){
    const dawn=trade==='art'||trade==='lodge';
    b.oval(dawn?.384:-.422,2.16,.103,.121,.121,.018,dawn?honey:cream,mat.plain,null,20);
    for(let j=-2;j<=2;j++){
      const x=j*.221,y=1.919+(j%2?.116:.294),z=.126+.003*j;
      if(dawn){
        b.face([[x-.247,1.766,z],[x+.247,1.766,z],[x,y,z]],j%2?ink:leaf,mat.plain);
        b.face([[x-.071,y-.112,z+.007],[x+.071,y-.112,z+.007],[x,y,z+.007]],cream,mat.plain);
      }else{
        const span=j%2?.157:.138;
        thread(x, y-2.037,.124,span,cream,0,.123);
        b.face([[x-.091,y-.011,z],[x+.091,y-.011,z],[x,y+.085,z]],ruby,mat.plain);
        thread(x, y-2.024,.047,.061,honey,0,.149);
      }
    }
    for(let j=0;j<3;j++)thread(0,-.182-.063*j,1.33-j*.161,.044,j===1?cream:gold,0,.15);
  }else{
    for(let j=-2;j<=2;j++){
      const x=j*.274;
      b.oval(x,1.932,.121,.092,.09,.027,cream);
      for(const s of [-1,1]){
        b.oval(x+s*.066,2.003,.124,.039,.039,.025,cream);
        b.oval(x+s*.036,1.941,.153,.012,.012,.013,ink);
        thread(x,.258*s,.086,.086,gold,PI/4);
      }
      b.oval(x,1.894,.154,.015,.011,.012,ruby);
    }
  }
}

export function customPendant(b,h,k,i,c){
  const job=h.rooms[k],low=!!k;
  const span=low?.453:.916;
  const bot=-span;
  if(['stars','archive','signal','map','light','draft'].includes(job)){
    b.cyl(0,bot/2,0,.024,.024,span,brass,mat.brass,9);
    b.oval(0,bot,0,.193,.198,.193,honey,mat.lit,null,14);
    for(let j=0;j<3;j++)b.part(hoop,mat.brass,j===2?brass:gold,0,bot,0,.416,.416,.87,[PI/2+.337*j,(i+j)*1.131,.688*j]);
    for(let j=0;j<5;j++){
      const a=TAU*j/5;
      b.oval(.416*Math.sin(a),bot,.416*Math.cos(a),.047,.047,.047,j%2?gold:c,mat.brass);
    }
  }else if(['nursery','toys','floral','sunroom','scent','herbal','honey','art'].includes(job)){
    b.cyl(0,bot/2,0,.022,.022,span,brass,mat.brass,8);
    b.cyl(0,bot+.081,0,.146,.227,.129,leaf,mat.wood,10);
    b.oval(0,bot-.146,0,.211,.162,.211,honey,mat.lit,null,16);
    for(let j=0;j<8;j++){
      const a=TAU*j/8;
      b.oval(.266*Math.sin(a),bot-.046,.266*Math.cos(a),.119,.083,.238,j%2?cream:c,mat.plain,[.472,a,0],10);
    }
  }else if(['twin','sleep','tailor','hat','read','books','tea','music','roast','supper'].includes(job)&&i%3!==1){
    const r=i%2?.414:.329;
    b.cyl(0,bot/2,0,.036,.036,span,gold,mat.brass,10);
    b.cyl(0,bot+.091,0,.088,.196,.197,walnut,mat.wood,12);
    b.cyl(0,bot-.068,0,.191,r,.26,i%2?0x25635b:0x813927,mat.wood,16);
    b.cyl(0,bot-.203,0,r+.012,r+.018,.044,gold,mat.brass,16);
    b.oval(0,bot-.192,0,r*.932,.146,r*.932,cream,mat.lit,null,16);
    for(let j=0;j<6;j++){
      const a=TAU*j/6,x=Math.sin(a),z=Math.cos(a);
      b.beam(new V(.194*x,bot+.065,.194*z),new V(r*x,bot-.209,r*z),.012,gold,mat.brass,7);
    }
  }else return false;
  b.cyl(0,-.046,0,.19,.119,.086,c,mat.wood,12);
  return true;
}
