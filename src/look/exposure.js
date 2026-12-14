import {houses} from '../settlement.js';

// Every building has four unique islands in a light atlas. Reserve margins
// around each projection so adjacent rows stay separate in the mip chain.
// The bake and the browser share this projection even for the two shops.
export const pages={cols:13,rows:Math.ceil(houses.length*4/13),width:12,height:18,foot:.5};
export const groundPlan={left:-128,near:-64,width:256,depth:160};
export const sheets=houses.flatMap(({x,y,z,sin,cos,w,d,levels,seed})=>{
  const gable=w*(.38+.055*(seed%4));
  return [[sin,cos,d,w],[cos,-sin,w,d],[-sin,-cos,d,w],[-cos,sin,w,d]].map(([nx,nz,depth,width],i)=>{
    const rise=i%2?0:gable;
    return {x:x+nx*depth/2,y,z:z+nz*depth/2,nx,nz,width,height:levels*3.42+1.18,rise};
  });
});

// All plaster receives light in its own wall plane. Reconstruct the
// tiling coordinates separately in the shader, keeping grain in metres.
export function project(out,index,first){
  const {p,n,uv}=out,{cols,rows,width,height,foot}=pages;
  for(let k=first;k<p.length/3;k++){
    const j=k*3;
    let face=4*index,best=-Infinity;
    for(let i=0;i<4;i++){
      const s=sheets[index*4+i];
      const facing=n[j]*s.nx+n[j+2]*s.nz;
      const d=Math.abs((p[j]-s.x)*s.nx+(p[j+2]-s.z)*s.nz);
      const score=facing-d*1.214;
      if(score>best){best=score;face=index*4+i;}
    }
    const s=sheets[face],u=(p[j]-s.x)*s.nz-(p[j+2]-s.z)*s.nx;
    uv[k*2]=(face%cols+.5+u/width)/cols;
    uv[k*2+1]=(Math.floor(face/cols)+(p[j+1]-s.y+foot)/height)/rows;
  }
}

export function readExposure(shader){
  return shader.replace('#include <uv_vertex>',`
    #include <uv_vertex>
    vMapUv=vec2(dot(position.xz,vec2(normal.z,-normal.x)),position.y)*.406;
    vNormalMapUv=vMapUv;
  `);
}
export function sunlight(load){
  const read=name=>({value:load(name)});
  return {eaves:read('eaves'),lanes:read('lanes'),wallReturn:read('return-walls'),
    landReturn:read('return-land'),margins:read('margins')};
}
// Shadowing accumulates on the receiver. Project the occlusion upwards
// along the wall so the sill (including its two brackets) feeds runoff.
// The same vertical grain breaks up the wash and the line of rising damp.
const limewash=`
  vec2 wallUV=vec2(dot(world.xz,vec2(upward.z,-upward.x)),world.y);
  float wallY=fract(faceUV.y*${pages.rows}.)*${pages.height}.-${pages.foot};
  float fibre=texture2D(map,wallUV*vec2(.91,.106)).r;
  float flakes=texture2D(map,wallUV*1.563).g;
  float cloud=texture2D(map,mat2(.184,.121,-.121,.184)*wallUV).r;
  vec2 bleed=vec2((fibre-.25)*.115,.43+1.89*fibre+.44*(flakes-.28))/vec2(${pages.cols*pages.width}.,${pages.rows*pages.height}.);
  float upper=texture2D(eaves,atlas+bleed*.235).r;
  float remote=texture2D(eaves,atlas+bleed*.615).r;
  float tail=texture2D(eaves,atlas+bleed*1.171).r;
  float drip=max(0.,visible-min(upper,min(remote+.095,tail+.17)));
  float hairline=texture2D(map,wallUV*vec2(2.725,.109)+.067*cloud).r;
  float stream=smoothstep(.089,.384,.569-fibre+.111*(.28-flakes)+.42*(.25-hairline));
  vec2 side=vec2(.0018,0.);
  float ends=abs(upper-texture2D(eaves,atlas+side+bleed*.235).r)+abs(upper-texture2D(eaves,atlas-side+bleed*.235).r);
  float runs=smoothstep(.017,.356,drip)*stream*(.384+1.147*smoothstep(.047,.27,ends))*(1.-smoothstep(14.,16.,wallY));
  float dark=1.-visible;
  float dirt=(1.-smoothstep(.245,1.57,wallY+(cloud-.28)*2.97+fibre*.46))*(.46+1.17*dark);
  float lichen=smoothstep(.391,.799,dirt+dark*.34+2.08*(flakes-.307)+.59*(cloud-.262));
  float chalk=clamp(1.+(cloud-.277)*.96+(flakes-.28)*.51,.69,1.341);
  diffuseColor.rgb*=mix(vec3(.866,.793,.691),vec3(1.089,1.062,1.04),smoothstep(.12,.386,cloud))*chalk;
  diffuseColor.rgb*=exp(-vec3(.631,.59,.503)*(dirt*.58+runs*.587+dark*.182));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.113,.162,.048)*(.55+1.28*fibre),lichen*.731);
  roughnessFactor=clamp(roughnessFactor-.27*rain*(dirt+runs)+.16*(flakes-.28),.38,.99);
`;
function joint(name){
  if(name==='terrain')return `
    float shoulder=smoothstep(.07,.91,margin.b+.32*(.92-fine))*(1.-steep)*strength;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.244,.139,.057)*growth,shoulder*.712);
  `;
  const tile=name==='dressed';
  return `
    vec2 grainUV=mix(vec2(world.x*.89+world.z,world.y),
      world.xz,smoothstep(.43,.95,abs(upward.y)));
    grainUV+=.113*sin(grainUV.yx*3.3);
    float seed=texture2D(map,grainUV*.463).g;
    float grit=texture2D(map,grainUV*2.35+seed*.081).r;
    float joints=${tile?'step(120.,faceUV.x)*(1.-smoothstep(.035,.66,faceUV.y))':'0.'};
    float low=1.-smoothstep(.02,.54,heightGap+1.19*(seed-.24));
    float shelter=1.-smoothstep(.29,.831,visible);
    float crevice=clamp(low*(1.-max(.0,upward.y))*.52+.57*joints+1.43*(1.-visible),0.,1.);
    float soil=margin.r*(1.-smoothstep(.13,.69,heightGap));
    float staining=smoothstep(.066,.881,crevice+.55*soil+1.13*(grit-.277))*groundMask;
    float moss=smoothstep(.513,1.19,staining*.35+soil*.414+.43*crevice+(grit-.24)*2.);
    float line=smoothstep(.115,.577,soil*.703+.39*(1.-visible));
    float habitat=clamp(soil*.891+crevice*.925,0.,1.);
    float cracks=texture2D(map,grainUV*vec2(1.24,.73)+.11*grit).r;
    float broken=smoothstep(.148,.386,.422-cracks+.09*sin(world.z*3.51+world.x));
    float garden=clamp(.68*soil+line*.64+shelter*.261,0.,1.);
    moss=max(moss,smoothstep(.564,1.17,broken*.431+joints*.657+garden*.56+
      low*.38*(1.-max(.0,upward.y)))*(.24+.76*garden));
    diffuseColor.rgb*=mix(vec3(1.),vec3(.557,.517,.423),staining*.71);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.077,.139,.025)*(.29+2.46*seed),moss*.842*habitat*groundMask);
    ${tile?`
      if(faceUV.x>120.){
        float rubbed=smoothstep(.584,.991,faceUV.y+grit*.165);
        roughnessFactor=mix(.934,.294+.262*grit,rubbed);
        diffuseColor.rgb*=.711+1.011*grit+.047*rubbed;
        diffuseColor.rgb*=mix(vec3(.967,.919,.857),vec3(1.048,1.029,.983),rubbed);
      }
    `:''}
  `;
}

export function contact(fragment,name){
  const wall=name==='plaster',rock=name==='stone',land=name==='terrain';
  if(!wall&&!rock&&!land&&!['paving','dressed'].includes(name))return fragment;
  const {left,near,width,depth}=groundPlan;
  // The ground atlas stores just one height per XZ. Gate both lighting and
  // weathering by slope so a platform edge cannot streak down a wall.
  // Filter height and occlusion together over half a metre on masonry.
  // Otherwise single gaps between slabs leave black rings along the lip.
  const groundSample=map=>rock||name==='dressed'?
    `textureLod(${map},atlas,2.)`:`texture2D(${map},atlas)`;
  const sample=wall?`
    vec2 atlas=faceUV;
    float visible=texture2D(eaves,atlas).r;
    float strength=1.;
    ${limewash}
  `:`
    vec2 atlas=(world.xz-vec2(${left}.,${near}.))/vec2(${width}.,${depth}.);
    vec2 edgeGap=min(atlas,1.-atlas);
    float groundMask=smoothstep(.0,.036,min(edgeGap.x,edgeGap.y))*smoothstep(.10,.69,upward.y);
    vec3 margin=${groundSample('margins')}.rgb;
    float heightGap=abs(world.y-margin.g*42.);
    float strength=groundMask*(1.-smoothstep(.38,1.28,heightGap))*
      ${land?'1.':rock?'.56':'(.36+.64*smoothstep(.34,.94,upward.y))'};
    float visible=mix(1.,${groundSample('lanes')}.r,strength);
    ${joint(name)}
  `;
  const bounce=wall?'wallReturn':'landReturn';
  return `uniform sampler2D eaves,lanes,margins,${bounce};
    uniform vec3 skyEnergy,solarEnergy;
    `+fragment.replace('#include <normal_fragment_begin>',sample+'\n#include <normal_fragment_begin>')
    .replace('#include <aomap_fragment>',`
      #include <aomap_fragment>
      float skyAccess=.061+.939*visible*visible;
      vec2 chart=vec2(atlas.x,clamp(atlas.y,.005,.995)/3.);
      vec3 ambientReturn=texture2D(${bounce},chart).rgb;
      vec3 midday=texture2D(${bounce},chart+vec2(.0,1./3.)).rgb;
      vec3 sunset=texture2D(${bounce},chart+vec2(.0,2./3.)).rgb;
      vec3 beam=mix(sunset*sunset,midday*midday,smoothstep(.46,.995,day));
      vec3 bounce=.5*(ambientReturn*ambientReturn*skyEnergy+beam*solarEnergy);
      reflectedLight.indirectDiffuse*=skyAccess;
      reflectedLight.indirectDiffuse+=bounce*strength*diffuseColor.rgb;
      reflectedLight.directDiffuse*=.597+.403*visible;
      reflectedLight.indirectSpecular*=skyAccess;
      reflectedLight.directSpecular*=.48+.52*visible;
    `);
}
