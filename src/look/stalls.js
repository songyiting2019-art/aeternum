import {T,V,mat,PI,random} from '../atelier.js';
import {oak,brass,cream,flowers} from '../architecture.js';
import {ground} from '../layout.js';
import {strap} from './carving.js';

function shade(b,tint){
  for(const side of [-1,1]){
    const hem=side*1.274;
    b.cyl(0,2.446,hem,.039,.039,4.722,oak,mat.wood,8,[0,0,PI/2]);
    for(let j=-6;j<=6;j++){
      const x=j*.362,c=j%2===0?tint:cream;
      const pt=(d,t)=>[x+d*.181,3.14-.682*t-.113*Math.sin(t*PI),side*1.336*t];
      for(let i=0;i<6;i++){
        const x0=i/6,x1=(i+1)/6;
        const sheet=[pt(-1,x0),pt(-1,x1),pt(1,x1),pt(1,x0)];
        if(side<0)sheet.reverse();
        b.face(sheet,c,mat.outdoor);
        b.face(sheet.reverse().map(([u,v,w])=>[u,v-.008,w]),c,mat.outdoor);
      }
      const edge=[pt(1,1),pt(-1,1)];
      for(let i=0;i<=8;i++){
        const a=i*PI/8;
        edge.push([x-.181*Math.cos(a),2.364-.127*Math.sin(a),side*1.336]);
      }
      if(side<0)edge.reverse();
      b.face(edge,c,mat.outdoor);
      b.face(edge.reverse().map(([u,v,w])=>[u,v,w-.015*side]),c,mat.outdoor);
    }
  }
  b.cyl(0,3.125,0,.055,.056,4.82,oak,mat.wood,9,[0,0,PI/2]);
  for(const s of [-1,1]){
    const u=s*2.17;
    b.cyl(u,1.535,0,.073,.096,3.07,oak,mat.wood,12);
    b.cyl(u,3.157,0,.061,.1,.237,brass,mat.brass,12);
    b.oval(u,3.287,0,.066,.06,.066,brass,mat.brass);
    for(const z of [-1,1]){
      const rail=t=>new V(u,3.086-.682*t-.113*Math.sin(t*PI),z*1.336*t);
      for(let i=0;i<6;i++)b.beam(rail(i/6),rail((i+1)/6),.045,oak,mat.wood,8);
      b.beam(new V(u,1.988,0),rail(.73),.041,oak,mat.wood,8);
    }
    for(const y of [1.268,1.992,2.927])b.cyl(u,y,0,.092,.092,.075,brass,mat.brass,12);
  }
}
const crates=[[0xb82c28,0xdf5120],[0xf5ae34,0xfdce45],[0x8daa39,0xbcd454],[0xf37421,0xff9e2c],[0x82305b,0x612a4b]];
function fruit(b,x,j,rng){
  b.box(x,1.167,0,.767,.151,1.477,oak,mat.wood);
  for(const s of [-1,1]){
    for(const y of [1.201,1.331]){
      b.box(x,y,.738*s,.771,.109,.027,0xc18846,mat.wood);
      b.box(x+.367*s,y,0,.029,.12,1.457,0xb26f38,mat.wood);
    }
    for(const k of [-1,1]){
      b.box(x+.329*k,1.259,s*.711,.053,.262,.05,oak,mat.wood);
      b.cyl(x+.333*k,1.329,s*.755,.015,.018,.012,brass,mat.brass,7,[PI/2,0,0]);
    }
  }
  for(let n=0;n<18;n++){
    const u=x+(n%3-1)*.229+(rng()-.5)*.032,z=(Math.floor(n/3)-2.5)*.232;
    const size=.113+rng()*.019,stretch=j===2?1.29:1;
    const y=1.34+size*(stretch-1)+.066*rng();
    const c=new T.Color(crates[j][0]).lerp(new T.Color(crates[j][1]),rng());
    b.oval(u,y,z,size,size*.985*stretch,size,c,mat.outdoor,[0,rng()*6,.153*rng()],9);
    if(j<4&&j!==1){
      const h=y+.117*stretch;
      b.cyl(u,h,z,.009,.013,.081,oak,mat.wood,5,[0,0,.25]);
      if(n%3)b.oval(u+.046,h+.018,z,.068,.016,.031,n%2?0x65952c:0x384828,mat.outdoor,[0,.4-n*.09,.259],6);
    }
  }
}
export function stand(b,x,z,angle,color){
  const rng=random(x<22?556:1934);
  b.at(x,ground,z,angle);
  shade(b,color);
  b.box(0,.531,0,4.189,.953,1.762,oak,mat.wood);
  for(const s of [-1,1]){
    const u=2.073*s;
    b.box(u,.567,0,.153,1.144,1.823,oak,mat.wood);
    b.box(0,.172,.902*s,4.321,.112,.097,oak,mat.wood);
    for(let j=-7;j<=7;j++){
      b.box(j*.272,.566,.897*s,.265,.735,.041,
        j%2?color:new T.Color(color).multiplyScalar(.824),mat.wood);
    }
    for(const z of [-.836,.836]){
      b.box(u,.491,z,.159,.981,.16,oak,mat.wood);
      b.box(u,.075,z,.169,.161,.173,0x354248,mat.brass);
    }
    flowers(b,1.061*s,.727,1.024,2.028);
    strap(b,u,.61,.928,.163);
  }
  b.box(0,1.036,0,4.473,.14,1.914,0xa1613a,mat.wood);
  b.box(0,1.073,.96,4.511,.021,.026,brass,mat.brass);
  for(let j=0;j<5;j++)fruit(b,(j-2)*.805,j,rng);
  b.at();
}
