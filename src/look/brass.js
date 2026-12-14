import {T,PI,TAU,mat,Batch} from '../atelier.js';
import {mountDrop} from '../globe-size.js';
import {pitch,tracks,bandRadius} from '../movement.js';
import {turned} from './carving.js';
import {enamel,faceUV} from './dial-enamel.js';
import {inlay} from './dial-inlay.js';
import {register} from './dial-register.js';

const light=0xffdf96,gold=0xf2b559,alloy=0xb97432,shadow=0x512413;
const stations=Math.round(TAU/pitch),segments=stations*20;
const r=bandRadius,flat=[PI/2,0,0];
const lathe=(profile,n)=>new T.LatheGeometry(profile.map(([y,x])=>new T.Vector2(x,y)),n);

function plate(b,i,finish){
  const {uv}=faceUV(i);
  const g=new T.CylinderGeometry(r,r,10.05,segments,1,true,-pitch/2);
  const attr=g.attributes.uv;
  for(let k=0;k<attr.count;k++)attr.setXY(k,...uv(attr.getX(k)*stations,attr.getY(k)));
  b.part(g,finish,0xffffff,0,tracks[i].y,0,1,1,1,null,[1,1]);
}

function dome(i,k){
  // All six paintings share a single slightly domed cut. An elliptical
  // brass lip covers the joint between the enamel and its recessed seat.
  const {inset}=faceUV(i);
  const g=lathe([[.109,1],[.229,.96],[.317,.81],[.391,.54],[.427,0]],48);
  const {uv,position}=g.attributes;
  for(let j=0;j<uv.count;j++)uv.setXY(j,...inset(k,position.getX(j),-position.getZ(j)));
  return g;
}
const collar=lathe([[-.29,1.094],[.01,1.092],[.09,1.061],[.19,1.034],[.205,1.012],[.146,.98]],48);
const recess=lathe([[-.34,1.157],[-.132,1.145],[.049,1.082]],48);
function medallion(b,painting,finish,metal){
  const w=4.8,h=4.54;
  b.part(recess,metal,shadow,0,0,0,w,1,h*1.02,flat);
  b.part(collar,metal,light,0,0,0,w,1,h,flat);
  b.part(painting,finish,0xffffff,0,0,0,w,1,h,flat,[1,1]);
}

// Recess a slotted screw between two fluted half-columns. The groove
// shadows stay attached as the band moves through the reading-room light.
const capital=new T.LatheGeometry([[-.6,.82],[-.36,.95],[-.16,1.38],[.22,1.33],[.45,1.04],[.54,.81]]
  .map(([y,x])=>new T.Vector2(x,y)),12,-PI/2,PI);
const axle=new T.CylinderGeometry(1,1,1,12,1,true,-PI/2,PI);
const socket=lathe([[-.1,1.32],[.19,1.31],[.37,1.11],[.38,.78],[.26,.66]],20);
const screw=lathe([[.28,.73],[.45,.74],[.587,.61],[.612,0]],20);
function thumbpiece(b,metal,k){
  b.part(axle,metal,alloy,0,0,-.023,1,8.62,.34);
  for(const sign of [-1,1]){
    b.part(capital,metal,light,0,sign*4.31,-.032,1,1,.365,sign<0?[0,0,PI]:null);
    for(let n=-3;n<=3;n++){
      const x=n*.287,d=.308-.198*x*x;
      const a=[x-.144,sign*3.83,d-.077],u=[x,sign*3.83,d+.114],v=[x+.144,sign*3.83,d-.077];
      const low=p=>[p[0],sign*1.54*Math.sqrt(1.20**2-p[0]**2),p[2]*.68];
      const flank=(p,q,c)=>{
        const face=[low(p),low(q),q,p];
        b.face(sign<0?face.reverse():face,c,metal);
      };
      flank(a,u,gold);flank(u,v,alloy);
    }
  }
  b.part(socket,metal,gold,0,0,0,1,1,1.54,flat);
  b.part(screw,metal,light,0,0,0,1,1,1.54,flat);
  b.box(0,0,.614,1.22,.175,.022,shadow,metal,[0,0,Math.sin(k*82.1+.55)*.93],0);
}
function drum(base,i,finish,metal){
  const b=new Batch(),{y,key,symbols}=tracks[i];
  plate(b,i,finish);
  const paintings=symbols.map((_,j)=>dome(i,j));
  for(let k=0;k<stations;k++){
    const a=k*pitch,m=a+pitch/2;
    b.at((r+.031)*Math.sin(a),y,(r+.031)*Math.cos(a),a);
    medallion(b,paintings[k%paintings.length],finish,metal);
    b.at(r*Math.sin(m),y,r*Math.cos(m),m);
    thumbpiece(b,metal,k+3*i);
  }
  b.at();
  for(const s of [-1,1]){
    const profile=[[4.68,0],[4.98,.18],[5.11,.39],[5.36,.42],[5.52,.27],[5.59,-.3]];
    if(s<0)profile.reverse();
    turned(b,0,y,0,profile.map(([h,d])=>[s*h,r+d]),light,metal,segments);
  }
  const part=b.build(base,false);part.name=key;
  return part;
}

function casework(b,metal){
  // Underside, glass seat and two centres are also used in the desk view.
  // Keep all four datums independent of the decorative turning.
  const walnut=0x7f3824;
  const turn=(color,profile,material=metal)=>turned(b,0,0,0,profile,color,material,segments);
  turn(walnut,[[-36.7,0],[-36.7,58.35],[-36.3,59.5],[-35.6,60.42],[-35.13,60.73],
    [-33.73,60.75],[-31.65,58.67],[-30.38,57.89],
    [-29.8,56.35],[-6.94,56.35],[-6.44,57.51],[-5.79,58.12],[-5.19,58.08],
    [-4.61,57.79],[-4.15,57.23],[-4.1,0]],mat.burl);
  turn(shadow,[[-36.55,58.51],[-36.2,59.73],[-35.9,60.09],[-35.56,60.4],[-35.28,60.28]]);
  turn(gold,[[-35.82,60.06],[-35.41,60.61],[-35.15,60.84],[-34.83,60.91],[-34.57,60.8],[-34.45,60.56]]);
  turn(light,[[-34.32,60.63],[-34.14,60.81],[-33.94,60.66]]);
  turn(alloy,[[-31.78,58.55],[-31.42,58.63],[-31.06,58.28],[-30.88,58.05]]);
  turn(gold,[[-31.02,57.99],[-30.89,58.35],[-30.44,58.51],[-30.06,58.35],[-29.89,57.69]]);
  turn(alloy,[[-19.58,56.93],[-19.14,58.11],[-18.88,58.38],[-18.30,58.38],[-18.06,58.1],[-17.61,56.85]]);
  turn(light,[[-18.92,58.31],[-18.75,58.54],[-18.51,58.57],[-18.29,58.31]]);
  turn(gold,[[-7.57,57.26],[-7.26,58.08],[-6.94,58.33],[-6.57,58.28],[-6.23,57.88]]);
  turn(light,[[-6.32,57.7],[-6.11,58.06],[-5.97,58.08],[-5.84,57.95]]);
  turn(gold,[[-4.47,57.42],[-4.27,57.56],[-4.05,57.33],[-4.02,56.36]]);
  turn(shadow,[[-4.13,56.47],[-3.99,56.66],[-3.7,55.54],[-4.1,55.14]]);
}

export function brassFoot(enclosure){
  const base=new T.Group();
  base.name='escapement';
  base.scale.set(2.76,1.74,2.76);base.position.y=2.7-mountDrop;
  enclosure.add(base);
  const finish=enamel(base),b=new Batch();
  const metal=new T.MeshStandardMaterial({vertexColors:true,roughness:.209,metalness:.76});
  metal.customProgramCacheKey=()=>'aeternum/gilt';
  metal.onBeforeCompile=shader=>{
    // Hairlines from turning the brass fade before they can shimmer.
    shader.vertexShader='varying float groove;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      groove=position.y*38.+dot(position.xz,vec2(.24,-.381));
    `);
    shader.fragmentShader='varying float groove;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      float resolved=1.-smoothstep(1.,3.1,fwidth(groove));
      float tooth=resolved*(sin(groove)+.48*sin(1.73*groove)+.23*sin(2.41*groove));
      roughnessFactor+=.022*tooth;
      diffuseColor.rgb*=1.+.054*tooth;
    `).replace('#include <emissivemap_fragment>',`
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(.168,.137,.09);
    `);
  };
  casework(b,metal);inlay(b,segments);
  const catches=register(base,b,metal);
  b.build(base,false);
  return {base,bands:tracks.map((_,i)=>drum(base,i,finish,metal)),catches};
}
