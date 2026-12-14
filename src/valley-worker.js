import {planValley} from './valley-plan.js';
import {weavePixels} from './look/textiles.js';
import {wavePixels} from './look/wave-field.js';

// The second stage uses the same height samples as the main thread. Start
// fetching its modules early without gating the small, critical first reply.
const pending=import('./district-worker.js').catch(error=>({error}));
const plan=planValley();
plan.weave=weavePixels();
plan.waves=wavePixels();
const ground={columns:plan.mesh.columns,pos:plan.mesh.pos.slice()};
self.postMessage({stage:'terrain',plan},
  [plan.mesh.pos.buffer,plan.mesh.idx.buffer,plan.weave.buffer,plan.waves.buffer]);
pending.then(({districtPacket,error})=>{
  if(error)throw error;
  const {packet,buffers}=districtPacket(ground);
  self.postMessage({stage:'district',packet},buffers);
}).catch(error=>self.postMessage({stage:'district',error:String(error)}));
