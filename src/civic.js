import {street,curb,streetY,ground,squareHouses} from './layout.js';
import {landEdge,sliceEdge} from './promenade.js';
import {mix,clamp} from './math.js';

export const bellStairs={x:22,foot:32.058,top:4.44,width:7.04,steps:8,run:.296,rise:.18};
export function bellLevel(z){
  const {foot,run,rise,steps}=bellStairs;
  return ground+rise*clamp((foot-z)/run,0,steps);
}

// The piazza meets the two house aprons and follows the inner survey of
// the quay. Short sides around the market return into the same kerb.
const [west,east]=squareHouses;
const apronZ=west.z+west.d/2+west.porch.out;
const apronX=east.x-east.d/2-east.porch.out;
const left=west.x-west.w/2-.065,right=west.x+west.w/2+.065;
const north=east.z-east.w/2-.065,south=east.z+east.w/2+.065;
const bank=sliceEdge(landEdge,11.8,26.3);
const turnBank=sliceEdge(landEdge,right,22)[0];
export const westWalk=[[left,apronZ],[left,35.75],[11.8,35.75],bank[0]];
export const eastWalk=[bank.at(-1),[31.1,51.24],[33.85,51.24],[33.85,south]];
export const plaza=[
  [[left,apronZ],[11.8,apronZ],[11.8,35.75],[left,35.75]],
  [[11.8,apronZ],[14,apronZ],bank[1],bank[0]],
  [[14,apronZ],[right,apronZ],turnBank,bank[1]],
  [[right,27.98],[22,27.98],bank[2],turnBank],
  [[22,27.98],[26.3,27.98],bank[3],bank[2]],
  [[26.3,27.98],[apronX,27.98],[apronX,south],[26.3,south]],
  [[apronX,27.98],[33.85,27.98],[33.85,north],[apronX,north]],
  [[26.3,south],[31.1,south],eastWalk[1],eastWalk[0]],
  [[31.1,south],[33.85,south],eastWalk[2],eastWalk[1]]
];

// Side lane to the cottage just above the western flight. The mouth takes
// the crossfall of the street and settles to a level path at the corner.
export const laneWest={x:-57.79,turn:-47.13,end:street-curb,n:6.12,s:8.135,y:11.73};
export function laneLevel(x,z){
  const {turn,end,y}=laneWest;
  return mix(y,streetY(z),clamp((x-turn)/(end-turn),0,1));
}
