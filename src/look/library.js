import {T,V,mat,PI,TAU} from '../atelier.js';
import {archRing} from '../vault.js';
import {drapes} from './cloth.js';
import {turned} from './carving.js';
import {compass} from './heraldry.js';

const oak=0x663721,ebony=0x391f21,walnut=0x884c27,blue=0x214155,blood=0x8a2432;
const bronze=0xb57937,gilt=0xefbd68,glass=0x4d9399;
const hoop=new T.TorusGeometry(1,.046,5,36);
const amber=new T.Color(2.34,1.204,.323);

// A brass orrery between the timber braces. Keep the same ten points of
// light on the ring, collecting the pendants and links in the room batch.
export function chandelier(b){
  const x=-10,z=-16.4;
  const hub=(y,profile,c)=>turned(b,x,y,z,profile,c,mat.brass,16);
  hub(15.092,[[-.304,.121],[-.199,.17],[-.123,.32],[-.078,.443],[.048,.447]],bronze);
  b.cyl(x,13.029,z,.049,.081,3.761,bronze,mat.brass,10);
  hub(13.502,[[-.29,.063],[-.162,.119],[-.102,.267],[.023,.284],[.065,.173],[.291,.061]],gilt);
  hub(11.108,[[-.441,.012],[-.217,.177],[-.157,.127],[-.045,.25],[.058,.317],[.118,.219],[.363,.069]],gilt);
  for(const [y,r,h,tint] of [[11.512,1.671,.041,gilt],[11.631,1.657,.054,bronze],[11.688,1.663,.032,gilt],
      [12.99,.646,.023,gilt],[11.776,.599,.022,gilt]]){
    b.part(hoop,mat.brass,tint,x,y,z,r,r,h/.046,[PI/2,0,0]);
  }
  b.cyl(x,11.571,z,1.66,1.68,.119,blue,mat.wood,40,null,true);
  for(const angle of [0,-.733,.893]){
    b.part(hoop,mat.brass,gilt,x,11.852,z,.633,.633,.472,[.44,angle,angle*.51]);
  }
  b.oval(x,11.87,z,.386,.368,.386,0x215372,mat.porcelain,null,20);
  for(let j=0;j<10;j++){
    const a=j*TAU/10;
    const pt=(r,y,angle=a)=>new V(x+r*Math.sin(angle),y,z+r*Math.cos(angle));
    const p=pt(1.66,11.6);
    if(j%2===0){
      b.beam(pt(0,13.542),pt(.609,12.991),.025,gilt,mat.brass);
      b.beam(pt(.609,12.991),p,.024,bronze,mat.brass);
      b.oval(...pt(.609,12.991).toArray(),.071,.127,.071,gilt,mat.brass);
    }
    b.beam(pt(.168,11.017),pt(1.042,11.124),.036,bronze,mat.brass,7);
    b.beam(pt(1.042,11.124),p,.036,gilt,mat.brass,7);
    const q=pt(1.65,11.644,a+PI/10);
    b.beam(p,q,.019,gilt,mat.brass);
    b.box(q.x,11.57,q.z,.131,.131,.124,gilt,mat.brass,[0,a+PI/10,PI/4]);
    const drop=j%2?.196:.311;
    b.cyl(q.x,11.39,q.z,.024,.017,.257,gilt,mat.brass,6);
    b.cyl(q.x,11.279-drop*.5,q.z,.089,.011,drop,glass,mat.porcelain,6);
    turned(b,p.x,11.722,p.z,[[-.144,.063],[-.071,.131],[-.014,.192],[.029,.196],[.058,.112]],gilt,mat.brass,10);
    b.cyl(p.x,11.943,p.z,.093,.142,.341,amber,mat.lit,10);
    b.cyl(p.x,12.127,p.z,.106,.124,.053,gilt,mat.brass,10);
    b.cyl(p.x,12.214,p.z,.019,.113,.137,bronze,mat.brass,10);
  }
}

function coffers(b){
  for(let j=0;j<3;j++){
    const z=-12.54-j*4;
    for(const side of [-1,0,1]){
      const x=-10+side*4.487,w=side?4.017:4.593;
      b.box(x,15.134,z,w,.14,3.75,side?0x533436:blue,mat.wood);
      for(const s of [-1,1]){
        b.box(x,14.951,z+s*1.679,w,.191,.208,walnut,mat.wood);
        b.box(x,15.014,z+s*1.482,w-.537,.088,.057,bronze,mat.brass);
        b.box(x+s*(w*.5-.11),14.956,z,.222,.232,3.541,oak,mat.wood);
        b.box(x+s*(w*.5-.321),15.014,z,.055,.083,3.017,bronze,mat.brass);
        for(const dir of [-1,1]){
          b.box(x+s*(w*.5-.593),14.976,z+dir*1.207,.789,.079,.062,bronze,mat.brass,[0,s*dir*PI/4,0]);
        }
      }
      const r=side?.524:.876;
      b.part(hoop,mat.brass,bronze,x,15.034,z,r,r,.56,[PI/2,0,0]);
      for(let k=0;k<8;k++){
        const a=k*PI/4;
        b.box(x+.664*r*Math.sin(a),15.023,z+.664*r*Math.cos(a),r*.104,.066,r*.459,
          k%2?walnut:gilt,mat.brass,[0,a,0]);
      }
    }
  }
  for(let j=0;j<4;j++){
    const z=-10.54-j*4;
    b.box(-10,14.731,z,13.58,.11,.501,ebony,mat.wood);
    b.box(-10,14.703,z,13.598,.053,.539,bronze,mat.brass);
    for(const side of [-1,1]){
      const x=-10+6.831*side;
      for(const [y,w,h,c,m] of [[7.51,.756,.178,walnut,mat.wood],[7.639,.681,.073,bronze,mat.brass],
        [12.37,.616,.14,bronze,mat.brass],[12.521,.786,.214,walnut,mat.wood],[12.678,.832,.105,ebony,mat.wood]]){
        b.box(x,y,z,w,h,w,c,m);
      }
      for(const s of [-1,1])b.box(x-side*.174,9.967,z+s*.159,.149,4.687,.052,walnut,mat.wood);
      b.box(x-side*.192,11.945,z,.14,.246,.246,gilt,mat.brass,[PI/4,0,0]);
    }
  }
}

// The constellation above the stacks and the inner lintel echo the
// compass rose on the outside. All the books remain individual volumes.
function galleries(b,z,angle){
  b.at(-10,13.806,z,angle);
  b.box(0,0,0,10.481,1.841,.196,blue,mat.wood);
  for(const s of [-1,1]){
    b.box(0,.887*s,.116,10.822,.159,.263,walnut,mat.wood);
    b.box(0,.777*s,.156,10.523,.036,.109,gilt,mat.brass);
    for(let j=0;j<15;j++){
      const x=s*(1.048+j*.279);
      b.box(x,.594,.143,.089,.089,.064,bronze,mat.brass,[0,0,PI/4]);
      b.box(x,-.592,.143,.069,.069,.061,bronze,mat.brass,[0,0,PI/4]);
    }
    let last;
    for(const [u,h,r] of [[1,.04,.083],[1.393,-.229,.053],[1.94,.315,.087],[2.392,.086,.05],
      [2.849,-.297,.118],[3.563,.191,.059],[3.943,-.038,.075],[4.61,.264,.108],[4.891,-.12,.045]]){
      const p=new V(s*u,h*s,.148);
      if(last)b.beam(last,p,.016,bronze,mat.brass,5);
      b.oval(p.x,p.y,.153,r,r,.052,gilt,mat.brass);
      last=p;
    }
  }
  b.cyl(0,0,.19,.918,.961,.205,ebony,mat.wood,32,[PI/2,0,0]);
  b.part(hoop,mat.brass,gilt,0,0,.304,.853,.853,1.05);
  compass(b,0,0,.329,.754);
  b.at();
}
function stacks(b){
  for(const [y,h,d,c] of [[6.695,.281,.321,ebony],[6.836,.064,.284,bronze],
    [12.663,.142,.292,oak],[12.763,.047,.299,bronze],[12.85,.141,.371,walnut]]){
    b.box(-10,y,-21.92,13.74,h,d,c,c===bronze?mat.brass:mat.wood);
  }
  for(let j=0;j<6;j++){
    const x=-10+(j-2.5)*2.74;
    b.box(x,9.714,-21.767,.164,5.743,.136,walnut,mat.wood);
    b.box(x,9.714,-21.691,.032,5.743,.022,bronze,mat.brass);
    for(const y of [7.017,12.426]){
      b.box(x,y,-21.719,.269,.41,.231,ebony,mat.wood);
      b.box(x,y,-21.585,.131,.131,.052,gilt,mat.brass,[0,0,PI/4]);
    }
  }
  // The ladder rolls on a rail; the shoes stay inside the shelf recess.
  b.cyl(-10,12.579,-21.479,.036,.036,13.334,bronze,mat.brass,10,[0,0,PI/2]);
  const x=-14.784;
  for(const s of [-1,1]){
    const u=x+s*.409;
    b.box(u,9.547,-21.631,.096,5.984,.112,walnut,mat.wood,[-.027,0,0]);
    b.cyl(u,6.609,-21.552,.108,.108,.122,bronze,mat.brass,10,[0,0,PI/2]);
    b.cyl(u,12.58,-21.478,.085,.085,.164,gilt,mat.brass,10,[0,0,PI/2]);
    b.box(u,12.468,-21.567,.124,.333,.135,bronze,mat.brass,[.748,0,0]);
  }
  for(let i=0;i<15;i++)b.box(x,6.884+i*.37,-21.557-i*.01,.812,.064,.149,walnut,mat.wood);
}
function windows(b){
  for(const side of [-1,1]){
    for(let k=0;k<3;k++){
      const back=k===2,h=back?1.937:1.046;
      b.at(-10+7.081*side,6.5,-12.5-4*k,-side*PI/2);
      b.box(0,h*.5,.061,3.483,h,.179,ebony,mat.wood);
      for(let j=-1;j<=1;j++){
        b.box(j*1.082,h*.489,.156,1.016,h-.229,.09,walnut,mat.wood);
        b.box(j*1.082,h*.489,.204,.899,h-.352,.046,blue,mat.wood);
        b.box(j*1.082,h*.489,.247,.182,.182,.049,bronze,mat.brass,[0,0,PI/4]);
      }
      b.box(0,h-.006,.18,3.415,.135,.341,oak,mat.wood);
      b.box(0,h-.096,.249,3.337,.039,.172,gilt,mat.brass);
      if(k===1)continue;
      drapes(b,0,back?7.123:6.638,.289,3.08,back?5.087:5.416,.761,blood);
    }
    b.at(-10+4.775*side,6.5,-10.421,PI);
    b.box(0,.441,.046,3.355,.841,.14,oak,mat.wood);
    for(const u of [-1.072,0,1.072]){
      b.box(u,.441,.141,.988,.713,.073,ebony,mat.wood);
      b.box(u,.441,.189,.833,.568,.068,blue,mat.wood);
      b.box(u,.441,.226,.161,.161,.034,bronze,mat.brass,[0,0,PI/4]);
    }
    b.box(0,.899,.066,3.526,.125,.177,ebony,mat.wood);
    drapes(b,0,6.186,.174,3.042,5.184,.717,blood);
  }
  b.at(-10,0,-10.456,PI);
  archRing(b,{x:0,half:1.762,spring:10.71,rise:1.751,count:25,depth:.38},-.041,.158);
  b.at();
}
export function readingRoom(b){
  coffers(b);
  galleries(b,-22.304,0);
  galleries(b,-10.596,PI);
  stacks(b);
  windows(b);
}

export function floorboards(b){
  b.box(-10,6.454,-16.5,14.92,.067,13.2,0x281c1d,mat.wood);
  for(let j=0;j<33;j++){
    const n=4,len=14.3/n;
    const start=-17.15-(j%3)*1.167;
    for(let i=0;i<=n;i++){
      const u=Math.max(-17.15,start+i*len),v=Math.min(-2.85,start+(i+1)*len);
      if(v-u<.016)continue;
      const tint=[0x975c38,0xb16d44,0x98552f,0xad6334,0xa56038][(i*12+j*8+i*j)%5];
      const l=u+.004,r=v-.004,z=-10.363-j*.38,top=6.5;
      const phase=(.185*(u+v)+.49*z+4.731)%1;
      const end=phase+(r-l)/3;
      b.face([[l,top,z+.187],[r,top,z+.187],[r,top,z-.187],[l,top,z-.187]],tint,mat.wood,
        [[phase,phase],[end,phase],[end,phase+.125],[phase,phase+.125]]);
    }
  }
}
