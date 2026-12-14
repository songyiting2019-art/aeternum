import {V,mat,random} from '../atelier.js';
import {cream,brass,ink,oak,pine,ruby} from '../architecture.js';
import {turned} from './carving.js';
import {canister} from './interiors.js';

const gilded=0xeab96d,tea=0x712e20;
function plates(b,n){
  const trim=n%2?pine:ruby;
  for(let i=0;i<n;i++){
    const h=i*.043,u=.009*Math.sin(i*2.31);
    turned(b,u,h,0,[[0,.105],[.014,.131],[.035,.178],[.07,.206],[.076,.204],
      [.077,.195],[.046,.166],[.018,.107],[.018,.001]],cream,mat.porcelain,20);
    b.cyl(u,h+.07,0,.206,.206,.008,trim,mat.porcelain,20,null,true);
  }
}
function parcel(b,h,i){
  const paper=[0xe7b276,0xd39456,0xf8d6a0][i%3];
  b.box(0,h*.435,0,.288,h*.87,.225,paper,mat.plain,null,.037);
  b.box(0,h*.827,.038,.283,h*.246,.111,paper,mat.plain,[-.657,0,0],.012);
  b.box(0,h*.912,-.033,.287,h*.18,.101,paper,mat.plain,[.656,0,0],.014);
  b.box(0,h-.008,0,.314,.039,.059,0x976137,mat.wood);
  b.box(0,h*.457,.112,.213,.158,.008,cream);
  for(const dir of [-1,1]){
    b.oval(dir*.019,h*.473,.119,.017,.039,.009,tea,mat.wood,[0,0,.48],8);
    b.box(0,h*.457+.066*dir,.119,.188,.007,.008,tea);
  }
}
function recipes(b,i){
  const spines=[pine,ruby,0x475876,0xba793c];
  let left=-.22;
  for(let k=0;k<4;k++){
    const w=k===2?.148:.092,x=left+w/2,h=.339+.124*(.5+.5*Math.sin(i+k*3.72));
    b.box(x,h/2,0,w,h,.276,spines[(k+i)%4],mat.wood);
    b.box(x,h+.001,-.008,w-.021,.006,.232,cream);
    b.box(x,h*.693,.14,w-.026,.087,.008,tea,mat.wood);
    for(const y of [.047,.061,h*.713,h-.038])b.box(x,y,.141,w-.016,.008,.009,gilded,mat.brass);
    left+=w+.004;
  }
}

// Leave room to reach the sugar. Tea and spice jars are in small groups,
// the heavy china goes on the lowest boards and the herb vase sits above.
const left=[
  [['plates',.19,6],['plates',.69,4],['jar',1.26],['jar',1.661],['beans',2.398]],
  [['jar',.119],['jar',.488],['jar',.873],['beans',1.508],['beans',1.904],['beans',2.293]],
  [['books',.204],['jar',.804],['jar',1.184],['jar',1.549],['plates',2.278,5]],
  [['jar',.176],['jar',.551],['vase',1.414],['jar',2.03],['jar',2.433]]
];
const right=[
  [['beans',.153],['beans',.579],['jar',1.181],['plates',1.909,7],['plates',2.378,5]],
  [['jar',.136],['jar',.554],['plates',1.203,4],['jar',1.988],['jar',2.404]],
  [['jar',.114],['jar',.498],['beans',1.261],['beans',1.635],['books',2.306]],
  [['vase',.294],['books',1.01],['jar',1.57],['jar',1.948],['jar',2.367]]
];
export function shelf(b,s,row,y){
  const saved=b.basis.clone();
  const start=(s<0?21:97)+row*7,rng=random(start*13381);
  const positions=(s<0?left:right)[row];
  for(const [i,[item,x,n]] of positions.entries()){
    const id=start+i;
    b.at(s*(1.931+x),y+.053,-9.364+(rng()-.5)*.194,(rng()-.5)*.497);
    mat.art.footshade(b,0,0,0,.423);
    if(item==='jar')canister(b,0,0,0,.246+.205*rng(),id);
    else if(item==='vase')mat.art.posy(b,0,0,0,id);
    else if(item==='plates')plates(b,n);
    else if(item==='beans')parcel(b,.296+.162*rng(),id);
    else recipes(b,id);
  }
  b.basis.copy(saved);
}

// The burr comes up through the hopper and into a cranked handle. The
// copper-edged drawer, side rails and chute are separate rounded pieces.
export function mill(b){
  const saved=b.basis.clone();
  b.at(-2.994,1.278,-7.97,.367);
  mat.art.footshade(b,0,0,0,1.16,.995);
  for(const [h,w,c] of [[.045,.703,oak],[.259,.619,0x87412b],[.489,.706,oak]]){
    b.box(0,h,0,w,h===.259?.388:.083,w*.887,c,mat.wood);
  }
  for(const h of [.079,.46])b.box(0,h,0,.707,.018,.623,gilded,mat.brass);
  b.box(0,.246,.267,.548,.293,.063,0x54251b,mat.wood);
  b.box(0,.247,.296,.461,.224,.039,0xa35432,mat.burl);
  b.oval(0,.244,.367,.063,.064,.078,gilded,mat.brass,null,12);
  for(const s of [-1,1]){
    for(const k of [-1,1])b.box(.299*s,.268,.248*k,.049,.384,.063,brass,mat.brass);
    b.oval(s*.186,.244,.318,.018,.018,.013,gilded,mat.brass);
  }
  turned(b,0,.527,0,[[0,.154],[.054,.174],[.14,.108],[.209,.22],[.342,.289],
    [.371,.292],[.371,.276],[.293,.251],[.206,.189],[.174,.001]],brass,mat.brass,28);
  b.cyl(0,.826,0,.244,.181,.062,0x342022,mat.wood,24);
  for(let j=1;j<=42;j++){
    const a=j*2.399,r=.032*Math.sqrt(j);
    b.oval(r*Math.sin(a),.876-r*.086,r*Math.cos(a),.022,.02,.044,j%2?0x59281d:0x3b231a,mat.wood,[.17,a*2,0],7);
  }
  b.cyl(0,.936,0,.027,.048,.277,ink,mat.brass,12);
  b.cyl(0,.929,0,.074,.061,.092,gilded,mat.brass,16);
  b.beam(new V(0,1.046,0),new V(-.192,1.127,.061),.034,gilded,mat.brass,12);
  b.beam(new V(-.192,1.127,.061),new V(-.453,1.129,.134),.031,gilded,mat.brass,12);
  b.cyl(-.453,1.179,.134,.028,.03,.131,brass,mat.brass,12);
  b.oval(-.453,1.25,.134,.071,.107,.071,oak,mat.burl,null,14);
  b.at(-3.807,1.278,-7.748,-.166);
  mat.art.footshade(b,0,0,0,.493,.46);
  parcel(b,.491,17);
  b.basis.copy(saved);
}
