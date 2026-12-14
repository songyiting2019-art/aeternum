// One directed circuit. The footpath runs from the east platform to
// the west platform. The train closes the circuit, the castle is a spur.
import {junctions,decks,stations} from './districts.js';
import {wrap} from './rail-line.js';
import {street,desk} from './layout.js';
import {turns} from './hillside.js';
import {clear,route,valid} from './paths.js';
import {mix} from './math.js';

const [willow,baths]=decks;
const [foot,coast]=turns;
const [east,west]=stations;
const boarding={...west.platform,yaw:-west.yaw,pitch:.012};
const mark=p=>typeof p==='string'?junctions.get(p):Array.isArray(p)?{x:p[0],z:p[1]}:p;
const streets=[
  // Walk out of the opposite hall. Take the lake-facing side of the
  // viewing terrace on the way back towards the ridge and the clock.
  east.platform,east.at(0,5.62),east.at(.32,8.15),east.at(0,10.45),'eastStation',
  [85.84,3.73],[85.84,11.65],[85.84,16.89],[85.84,25.72],[85.84,33.26],
  [75.64,33.39],[70.63,33.21],[69.48,34.04],[70.88,34.62],[75.51,34.04],
  [85.02,34.1],[85.55,25.72],[85.54,16.63],'fir','pines','spruce','loom',
  'violet','rose','ridge',[20.94,1.76],'turn','ink','maple','fig',
  [29.54,32.76],[26.44,32.78],[22,33.18],[19.14,34.46],[18.806,38],
  [19.06,41.62],[20.98,45.47],[21.93,53.23],
  // Follow the inside edge of the embankment to the baths. The way home
  // stays by the water, with the western shoreline in view.
  [31,62.08],[42,69.03],[55,66.47],[65,56.98],[69,52.1],foot,coast,
  // Pass along the third step, behind the keeper at the water’s edge.
  'beachGate',[95.63,52.02],[95.63,66.62],[95.63,78.18],
  [baths.x-2.59,80.42],[baths.x-2.44,baths.z+8.47],[baths.x+2.64,baths.z+8.47],
  [baths.x+2.87,80.75],[95.39,80.26],[94.57,78.18],[94.57,66.62],[94.57,52.48],
  [86.35,52.48],foot,[69,52.1],[65,59],[55,69],[42,72],[31,65],[22,55.81],
  [14,49.31],[6,45.93],[-6,45.93],[-16,54.55],[-25,55.68],[-35.1,54.23],
  // Take the lake side of the pier first. Turn between the last two pairs
  // of mooring posts and pass the original landing on the way back.
  [street+1.37,55.26],[street+1.37,61],[street+1.37,79.76],
  [street+1.24,81.05],[street+.51,81.64],[street-.34,81.17],[street-.54,79.88],
  // Leave the pier for the willow, saving the shops for the climb home.
  [street,72],[street,69],[street,59],[street-.57,54.32],
  [-44.51,54.21],[-57.9,49.74],[-65.69,47.66],
  [willow.x+.39,54],[willow.x+.39,69.07],[willow.x+2.12,70.53],
  [willow.x+1.61,willow.z+5.35],[willow.x-1.88,willow.z+5.35],[willow.x-2.14,70.53],
  [willow.x-.39,69.07],[willow.x-.39,50.18],
  // Climb past the mill, cross the viaduct and enter through the ticket hall.
  // Keep right of the lamplighter walking down from the west side.
  [-70.6,44.28],[-78.32,37.19],[-90.3,37.09],[-107.04,37.09],[-107.04,21.94],
  [-95.54,21.94],[-95.54,5.5],[-95.54,-26.54],[-90.23,-26.54],
  [-90.23,-32.36],'stationSteps',west.at(-.47,13.56),
  west.at(-.43,10.45),west.at(-.39,8.15),west.at(0,5.62),boarding
].map(mark);

const climb=[
  [street+1.12,51],[street+.87,39],[street+1.15,24],
  [street+.96,8],[street+1.13,-17],[street+.39,-25],[street+.15,-29],
  [street+.09,-33.82]
].map(mark);

export const distance=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
export const between=(a,b,t)=>({x:mix(a.x,b.x,t),z:mix(a.z,b.z,t)});

// Inscribe bends rather than fitting a spline through the corners. A wall
// or railing can be only a few centimetres outside a connecting path.
function fillet(a,p,b,margin){
  const before=distance(a,p),after=distance(p,b);
  for(let r=Math.min(3.65,.44*before,.44*after);r>.12;r*=.64){
    const l=between(p,a,r/before),h=between(p,b,r/after);
    const part=[l],count=Math.ceil(r*2.5)+1;
    for(let i=1;i<count;i++){
      const t=i/count;
      part.push(between(between(l,p,t),between(p,h,t),t));
    }
    part.push(h);
    if(part.some(q=>!valid(q.x+margin,q.z)||!valid(q.x-margin,q.z)||
        !valid(q.x,q.z+margin)||!valid(q.x,q.z-margin)))continue;
    // Even at 2× a slow frame can span a corner. Keep the chord across
    // neighbouring samples on the pavement as well as the curve itself.
    if(part.every((q,i)=>(!i||clear(part[i-1],q))&&(i<2||clear(part[i-2],q))))return part;
  }
  return [p];
}
export function rounded(points,margin=.121){
  return points.flatMap((p,i)=>i&&i+1<points.length?fillet(points[i-1],p,points[i+1],margin):[p]);
}

export function measure(points){
  let length=0;
  const segments=[];
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],d=distance(a,b);
    if(d<1e-8)continue;
    if(!clear(a,b))throw Error('游览路线在此处中断 '+JSON.stringify([a,b]));
    segments.push({a,b,start:length,end:length+d});length+=d;
  }
  return {segments,length};
}

let circuit;
export function itinerary(){
  if(!circuit){
    const walk=measure(rounded(streets,.17));
    circuit={...walk,boarding,alighting:east.platform,railLength:wrap(east.stop-west.stop)};
  }
  return circuit;
}

// Only after the visitor gets back to the exact point where they joined
// do we take the short street route to the shops and the castle bridge.
const end={x:desk.x,z:desk.z+2.73,yaw:0,pitch:-.13};
export function castleWalk(p,goal=end){
  const link=route(p,climb[0]);
  if(!link.length)throw Error('工匠街不可到达');
  const points=rounded([p,...link,...climb.slice(1)]);
  // Leave the final segment independent of the viewport until entering
  // the study. A rotation can then reframe just the steps to the desk.
  return measure([...points,goal]);
}
