import {T} from '../atelier.js';

// Soft density in the billow's own frame. Wind stretches the same mesh
// as it rises, and the oldest wisps fade out before the age wraps.
export function vapour(mesh){
  const {material,geometry}=mesh;
  const age=new T.InstancedBufferAttribute(new Float32Array(mesh.count),1);
  geometry.setAttribute('age',age);
  material.onBeforeCompile=s=>{
    s.vertexShader='attribute float age; varying vec3 wisp; varying float life;\n'+
      s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      wisp=normalMatrix*normalize(position);
      life=age;
    `);
    s.fragmentShader='varying vec3 wisp; varying float life;\n'+
      s.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 uv=wisp.xy;
      bool throat=life<0.;
      float twist=max(0.,life)*11.+uv.y*5.;
      float spiral=sin(twist+uv.x*2.)+.48*sin(uv.x*13.-twist*1.81);
      uv+=(throat?.021:.093)*vec2(spiral,cos(twist+uv.x*8.));
      float envelope=pow(max(0.,1.-dot(uv,uv)),2.25);
      float swirl=cos(uv.y*7.+5.*uv.x+spiral+life*17.);
      float lace=sin(uv.y*19.+spiral+life*12.)*sin(uv.x*18.-twist*2.);
      float density=throat?1.45:smoothstep(.0,.049,life)*(1.-smoothstep(.168,.95,life));
      diffuseColor.a*=envelope*(.93+.34*swirl+.17*lace)*density;
      #include <opaque_fragment>
    `);
  };
  return (index,time)=>{
    age.setX(index,time);
    if(!index)age.needsUpdate=true;
  };
}
