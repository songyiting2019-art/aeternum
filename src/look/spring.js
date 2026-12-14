import {T,V,TAU,mat,random,Batch} from '../atelier.js';
import {turned} from './carving.js';
import {basins,outlets,pools} from './basins.js';
import {jets,spray} from './jets.js';

export function fountain(parent,center,shared){
  const {x,y,z}=center,b=new Batch();
  b.at(x,y,z);
  const stone=0xd8ba96,base=0xb89b80,gold=0xc79851,patina=0x2f635c;
  const capital=(profile,color,m=mat.dressed)=>turned(b,0,0,0,profile,color,m,64);
  capital([[.01,2.835],[.036,2.877],[.166,2.877],[.204,2.841],[.211,2.49],[.227,2.44],
    [.261,2.42],[.279,2.456],[.303,2.452],[.32,2.413],[.35,2.36],[.52,2.285]],base);
  capital([[.465,2.316],[.501,2.344],[.531,2.332],[.583,2.415],[.723,2.44],
    [.747,2.404],[.777,2.441],[.812,2.455],[.861,2.422],[.879,2.386],[.881,2.228],
    [.834,2.183],[.681,2.184],[.657,2.16],[.647,.001]],stone);
  capital([[.697,2.437],[.711,2.446],[.732,2.447],[.736,2.411]],gold,mat.brass);
  capital([[.632,.597],[.861,.592],[.883,.559],[.909,.501],[1.083,.328],[1.149,.283],
    [1.244,.277],[1.251,.356],[1.326,.372],[1.364,.334],[1.417,.391],[1.529,.696],
    [1.664,1.105],[1.77,1.271],[1.856,1.309],[1.883,1.329],[1.964,1.332],
    [2.014,1.311],[2.015,1.236],[1.94,1.206],[1.894,.001]],stone);
  capital([[1.806,1.287],[1.829,1.335],[1.879,1.337],[1.901,1.342],
    [1.919,1.35],[1.936,1.341],[1.959,1.322]],gold,mat.brass);
  capital([[1.91,.292],[2.101,.343],[2.16,.235],[2.336,.199],[2.41,.136],[2.604,.13],
    [2.689,.251],[2.741,.489],[2.829,.683],[2.957,.784],[3.017,.79],[3.041,.728],[3.023,.001]],patina,mat.plain);
  capital([[2.943,.746],[2.971,.813],[3.034,.806],[3.059,.779],[3.048,.713]],gold,mat.brass);
  capital([[3.013,.158],[3.104,.226],[3.205,.294],[3.321,.266],[3.377,.17],[3.388,.099],
    [3.441,.118],[3.474,.101],[3.529,.001]],gold,mat.brass);
  const uniforms={...shared.liquid,time:{value:0},day:shared.day,storm:shared.storm,
    at:{value:new V(x,y,z)},townProbe:shared.townProbe,cliffMap:shared.cliffMap};
  const flow=[],paths=[];
  const rnd=random(129),up=new V(0,1,0);
  for(let i=0;i<outlets;i++){
    const a=i*TAU/outlets,u=Math.cos(a),v=Math.sin(a);
    b.oval(2.425*u,.639,2.425*v,.077,.071,.077,gold,mat.brass,null,12);
    // Slim bronze ribs follow the turned profiles, between the outlets.
    for(const points of [
      [[.387,1.416],[.694,1.524],[1.111,1.658],[1.272,1.764],[1.304,1.813]],
      [[.207,2.635],[.262,2.68],[.487,2.734],[.69,2.821],[.786,2.948]]
    ]){
      const t=a+TAU/(2*outlets);
      let last;
      for(const [r,h] of points){
        const point=new V(r*Math.cos(t),h,r*Math.sin(t));
        if(last)b.beam(last,point,.015,gold,mat.brass,8);
        last=point;
      }
    }
    for(const {mouth,height,hit,level,lift} of basins){
      const k=lift+(rnd()-.5)*.19;
      const tangent=new V(u*(hit-mouth),level-height+k,v*(hit-mouth)).normalize();
      const q=new T.Quaternion().setFromUnitVectors(up,tangent);
      const o=new V(mouth*u,height,mouth*v);
      const start=o.clone().addScaledVector(tangent,-.059);
      b.oval(...start.toArray(),.079,.079,.079,patina,mat.plain,null,18);
      b.cyl(...o.toArray(),.053,.069,.074,gold,mat.brass,20,q);
      b.cyl(...o.clone().addScaledVector(tangent,-.018).toArray(),.076,.079,.026,0xc6904e,mat.brass,20,q);
      b.cyl(...o.clone().addScaledVector(tangent,.031).toArray(),.063,.063,.014,0xf4bf6c,mat.brass,20,q);
      b.cyl(...o.addScaledVector(tangent,.038).toArray(),.043,.043,.004,0x352d2a,mat.brass,14,q);
      paths.push(mouth,height,hit,level);
      flow.push(u,v,k,rnd());
    }
  }
  b.build(parent);
  pools(parent,uniforms);
  jets(parent,uniforms,flow,paths);
  spray(parent,uniforms,flow,paths,rnd);
  return t=>{uniforms.time.value=t;};
}
