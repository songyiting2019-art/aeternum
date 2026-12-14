import {mix,clamp,smooth} from './math.js';
import {keeperAt} from './nightwatch.js';
import {altitude} from './paths.js';

const PI=Math.PI;
const stand=(x,z,yaw)=>()=>({x,z,yaw,y:altitude(x,z),speed:0,step:0,raise:0});
function stroll(x1,z1,x2,z2,pace,phase,pause=3.5){
  const d=Math.hypot(x2-x1,z2-z1),leg=d/pace+.29,time=leg+pause;
  const yaw=Math.atan2(x2-x1,z2-z1);
  return t=>{
    const clock=(t+phase)%(2*time),u=clock%time,back=clock>=time;
    const x=clamp(u,0,leg);
    const speed=clamp(Math.min(x,leg-x)/.29,0,1);
    const step=pace*(x<.29?.5*x*x/.29:x>leg-.29?leg-.29-.5*(leg-x)**2/.29:x-.145);
    const a=back?1-step/d:step/d;
    const px=mix(x1,x2,a),pz=mix(z1,z2,a);
    return {x:px,z:pz,y:altitude(px,pz),yaw:yaw+PI*(+back+smooth(time-.85,time-.035,u)),
      speed,step,raise:0};
  };
}
export const neighbours=[
  // Occupation, clothes, scarf, hair, size, daily route, accessories.
  ['baker',0x547278,0xb43327,0x643323,1.012,stand(-44.14,38.161,.284),{talk:1,beard:0x814637}],
  ['straw',0x52836a,0xc74432,0x7b3926,.926,stand(-43.98,39.819,-2.986),{talk:2,basket:true}],
  ['bonnet',0xa83842,0xffd590,0x642931,.961,stroll(-41.67,43.22,-41.67,22.48,1.038,6.48),{basket:true}],
  ['cap',0x366786,0xe9a333,0x462822,.781,stroll(-38.38,51.83,-38.38,35.63,1.226,5.28)],
  ['cap',0x963c2e,0xf0b647,0xd4ba8b,.957,stroll(-39.46,13.32,-39.46,-19.07,1.279,17.4),{beard:0xead3ae}],
  ['straw',0x4d6694,0xdd8337,0x875039,.967,stroll(-35.46,59.36,-24.16,56.43,.997,1.74),{basket:true}],
  ['cap',0x52612d,0xb54221,0x4e3027,1.036,stand(-48.06,59.017,.682),{beard:0x633729}],
  ['bonnet',0xad443b,0x306166,0x754323,.982,stroll(-9.61,46.391,11.51,46.15,1.27,4.64)],
  ['cap',0x2c5759,0xd99453,0x35262b,1.02,stroll(19.41,46.62,28.97,46.62,1.097,2.63),{basket:true}],
  ['straw',0x53698e,0xae3923,0x533627,.897,stand(23.99,41.93,-2.375),{talk:1}],
  ['bonnet',0xc79234,0xad4032,0x5c311c,.701,stand(23.12,41.36,.891),{talk:2}],
  ['cap',0x995636,0x6e2922,0x452529,.956,stroll(33.39,65.23,44.94,71.43,.984,2.86)],
  ['bonnet',0x375f8a,0xc03642,0x923b15,.803,stroll(-64.48,50.49,-50.77,55.81,1.41,4.03)],
  ['cap',0xa14528,0xbb8837,0xbdac91,1.007,stroll(-47.47,32.76,-53.88,32.76,.785,7.61),{beard:0xf4dcc1}]
].map(([hat,coat,trim,hair,size,route,extra],i)=>({hat,coat,trim,hair,size,route,
  skin:[0xe4a674,0xf8bc86,0xb16b4a,0xf6b08b,0xe89871][i%5],...extra}));

export const lighter={hat:'keeper',coat:0x18485d,trim:0xb82f20,hair:0xcbab82,
  beard:0xffe4c2,skin:0xdd9766,size:1,route:keeperAt};


