export const clamp=(value,lo,hi)=>Math.max(lo,Math.min(hi,value));
export const mix=(a,b,t)=>(1-t)*a+t*b;
export const smooth = (a,b,x) => { const u=clamp((x-a)/(b-a),0,1); return u*u*(3-2*u); };
export function random(seed) {
  return () => { seed = (Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296; };
}
