import {smooth} from './math.js';

// Wavenumber, frequency, phase, amplitude and a much longer cross-wave.
// Use the same equation on the CPU for the boats and tackle as on the GPU.
const trains=[
  [.198,.457,1.164,0,.169,.134,-.072,.553,1.752],
  [-.592,.195,1.635,.52,.107,.078,.133,-.313,1.371],
  [.534,1.058,2.167,1.65,.051,-.208,.254,-.641,1.167],
  [-1.142,1.316,2.653,1.037,.032,-.349,-.16,.437,1.47]
];
export function waterLevel(x,z,t,rain){
  let h=0;
  for(const [u,v,w,phase,amplitude,a,b,speed,spread] of trains){
    h+=Math.sin(x*u+z*v-w*t-phase+spread*Math.sin(x*a+z*b-speed*t))*amplitude;
  }
  const wind=Math.max(smooth(37,119,z+Math.abs(x)*.136),smooth(127,151,Math.hypot(x,z)));
  const bank=.334+.666*smooth(3,22,Math.hypot(x-95,z-87));
  // Breakwaters and the sheltered mouth of the river cut down the
  // displacement at the mooring posts. Preserve the exposed outer rim.
  const reach=Math.max(z,Math.hypot(x,z)-37);
  return h*(.189+.811*wind)*(1+rain*.481)*bank*(.208+.792*smooth(64,103,reach));
}
export function rockHull(g,startX,startZ,startAngle,scale){
  g.rotation.order='YXZ';
  return (t,rain,vessel)=>{
    const x=vessel?.x??startX,z=vessel?.z??startZ,angle=vessel?.angle??startAngle;
    const dx=Math.cos(angle),dz=-Math.sin(angle);
    const sample=(u,v)=>waterLevel(x+scale*(u*dx-v*dz),z+scale*(u*dz+v*dx),t,rain);
    const bow=sample(0,2.49),stern=sample(0,-2.49),left=sample(-1,0),right=sample(1,0);
    g.position.set(x,.4*sample(0,0)+.15*(bow+stern+left+right),z);
    const speed=vessel?.speed??0,heel=(vessel?.turn??0)*speed*.011;
    g.rotation.set((stern-bow)/scale*.149-.0021*speed,angle+.021*Math.cos(t*.484+z),
      (right-left)/scale*.286+heel);
  };
}
const packet=trains.map(t=>{
  const [u,v,w,phase,h,a,b,speed,spread]=t.map(n=>n.toFixed(4));
  return `    a+=${h}*oscillator(p,vec2(${u},${v}),t*${w}+${phase},vec2(${a},${b}),t*${speed},${spread});`;
}).join('\n');
export const waveField=`
  vec3 oscillator(vec2 p,vec2 k,float a,vec2 l,float b,float c){
    float side=dot(p,l)-b;
    float phase=dot(p,k)-a+c*sin(side);
    return vec3(sin(phase),cos(phase)*(k+c*cos(side)*l));
  }
  vec3 wavesAt(vec2 p,float t,float rain){
    vec3 a=vec3(0.);
${packet}
    float wind=max(smoothstep(37.,119.,p.y+abs(p.x)*.136),smoothstep(127.,151.,length(p)));
    float bank=.334+.666*smoothstep(3.,22.,length(p-vec2(95.,87.)));
    float reach=max(p.y,length(p)-37.);
    return a*(.189+.811*wind)*(1.+rain*.481)*bank*(.208+.792*smoothstep(64.,103.,reach));
  }`;
