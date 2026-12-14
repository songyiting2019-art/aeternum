import {PI,V,mat} from '../atelier.js';

const walnut=0x73361c,ebony=0x281918,amber=0xbc6429,gold=0xd4a351,ivory=0xffdea3;
const outline=[[.104,.091],[.121,.186],[.171,.266],[.232,.312],[.314,.339],
  [.396,.326],[.451,.294],[.491,.232],[.509,.255],[.524,.211],[.568,.174],
  [.641,.164],[.689,.189],[.728,.238],[.739,.207],[.798,.252],[.868,.273],
  [.94,.254],[1.003,.19],[1.053,.117],[1.082,.049]];
const face=(b,p,c,m=mat.wood)=>b.face(p,c,m);

// Sweep an arched soundboard between the bouts. The purfling and ribs
// follow the corners at the waist instead of crossing the sound holes.
export function cello(b){
  const rib=(h,r,u,front)=>[r*u,h,front?.083+.061*(1-u*u):-.088];
  for(let j=1;j<outline.length;j++){
    const [y,w]=outline[j-1],[h,r]=outline[j];
    const at=(u,front=true)=>[rib(y,w,u,front),rib(h,r,u,front)];
    const edge=[-1,-.942,-.901,-.51,0,.51,.901,.942,1];
    for(let n=1;n<edge.length;n++){
      const [a,d]=at(edge[n-1]),[p,q]=at(edge[n]);
      face(b,[a,p,q,d],n===2||n===7?ebony:n===1||n===8?0xd6934b:amber);
    }
    for(const s of [-1,1]){
      const [a,d]=at(s),[p,q]=at(s,false);
      const side=[a,p,q,d];
      face(b,s>0?side:side.reverse(),walnut);
    }
    const [a,d]=at(-1,false),[p,q]=at(1,false);
    face(b,[p,a,d,q],walnut);
  }
  b.box(0,.114,.019,.178,.02,.202,walnut,mat.wood);
  b.box(0,1.414,.055,.094,.798,.138,walnut,mat.wood);
  face(b,[[-.085,.764,.157],[.085,.764,.157],[.041,1.821,.142],[-.041,1.821,.142]],ebony);
  face(b,[[-.034,.131,.159],[.034,.131,.159],[.072,.349,.174],[-.072,.349,.174]],ebony);
  for(const s of [-1,1]){
    const hole=[[.182,.405],[.206,.417],[.199,.443],[.165,.465],[.123,.586],[.095,.646],[.076,.632]];
    let last;
    for(const [x,y] of hole){
      const p=new V(x*s,y,.152-.031*(x/.21)**2);
      if(last)b.beam(last,p,.011,ebony,mat.wood,6);
      last=p;
    }
    for(const [x,y] of [hole[0],hole.at(-1)])b.oval(s*x,y,.142,.019,.019,.013,ebony);
    b.box(.135*s,.522,.147,.059,.013,.021,ebony,mat.wood,[0,0,s*.36]);
    b.box(s*.063,.486,.17,.032,.064,.038,ivory,mat.wood);
    for(const y of [1.653,1.759]){
      b.cyl(.064*s,y,.044,.014,.015,.093,gold,mat.brass,7,[0,0,PI/2]);
      b.oval(.12*s,y,.043,.032,.044,.026,ebony,mat.wood);
    }
    b.box(s*.197,.069,0,.091,.138,.346,walnut,mat.wood);
    b.box(s*.197,.137,.108,.094,.077,.112,ebony,mat.wood);
  }
  b.box(0,.502,.186,.178,.059,.04,ivory,mat.wood);
  b.box(0,1.793,.142,.089,.027,.019,ivory,mat.wood);
  for(let j=-1.5;j<=1.5;j++){
    const foot=new V(.028*j,.321,.182),bridge=new V(.029*j,.51,.211);
    b.beam(foot,bridge,.0037,gold,mat.brass,5);
    b.beam(bridge,new V(.019*j,1.812,.163),.0036,ivory,mat.brass,5);
  }
  b.cyl(0,1.866,.072,.084,.079,.116,amber,mat.wood,14,[0,0,PI/2]);
  b.oval(0,1.901,.102,.056,.061,.059,walnut,mat.wood,null,12);
  for(const [x,c,r] of [[.463,ebony,.018],[.507,ivory,.007]]){
    b.beam(new V(x,.028,.047),new V(x+.317,1.821,.047),r,c,mat.wood,7);
  }
  b.box(.507,.151,.051,.069,.147,.072,ebony,mat.wood,[0,0,-.178]);
  b.box(.806,1.804,.048,.077,.044,.045,ebony,mat.wood,[0,0,-.178]);
}
