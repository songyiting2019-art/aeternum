import {waveField} from './ripples.js';
import {T,TAU} from './atelier.js';
import {shoreline,radius,centerY,lakeBed} from './layout.js';

// The same directional waves run through the whole lake. The last row of
// the surface and the top row against the glass share vertices and phase.
// Return height above the still water plane and both spatial derivatives.
const field=`
  const float edgeRadius=${shoreline.toFixed(6)};
  const float innerRadius=${radius.toFixed(4)};
  const float originY=${centerY.toFixed(4)};
  float radial(float y){return sqrt(innerRadius*innerRadius-(y-originY)*(y-originY));}
${waveField}`;
const count=576;
function rings(n,get){
  const p=[],indices=[];
  for(let i=0;i<=n;i++){
    const [r,h]=get(i);
    for(let j=0;j<count;j++){
      const a=TAU*j/count;
      p.push(r*Math.sin(a),h,r*Math.cos(a));
      if(!i)continue;
      const q=i*count+j,k=i*count+(j+1)%count;
      indices.push(q-count,q,k,k,k-count,q-count);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(indices);
  return g;
}
export function lakeSurface(){
  const fine=rings(108,i=>[shoreline*i/108,0]),indices=[];
  // Reuse the same vertices on both meshes. The outer boundary keeps
  // all 576 samples in either view, so no air can show along the glass.
  for(let i=2;i<=108;i+=2)for(let j=0;j<count;j+=2){
    const a=i*count+j,c=i*count+(j+2)%count,b=a-2*count,d=c-2*count;
    if(i===108)indices.push(b,a,a+1,b,a+1,c);
    else indices.push(b,a,c);
    if(i>2)indices.push(c,d,b);
  }
  const far=new T.BufferGeometry();
  far.setAttribute('position',fine.attributes.position);far.setIndex(indices);
  return {fine,far};
}
export const surfaceVertex=`
  uniform float clock,rain,inside;
  varying vec3 pos,swell;
  ${field}
  void main(){
    float r=length(position.xz);
    vec2 p=position.xz;
    float openLake=smoothstep(.18,.89,inside);
    if(r>edgeRadius-.1)p*=1.+2.696*openLake;
    // In town only, the final annulus reaches the horizon. Do not
    // interpolate one wave's slope for 400 metres along a triangle.
    // Fine ripples still run in world space in the fragment shader.
    float horizon=openLake*smoothstep(edgeRadius-11.,edgeRadius-3.2,r);
    swell=wavesAt(p,clock,rain)*(1.-horizon);
    p*=1.+smoothstep(edgeRadius-2.,edgeRadius,r)*(radial(swell.x)/edgeRadius-1.);
    pos=vec3(p.x,swell.x,p.y);
    gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
  }`;

export function glassWater(parent,uniforms,noise,output,glaze){
  const shell=rings(16,i=>{
    const y=lakeBed*i/16;
    return [Math.sqrt(radius*radius-(centerY-y)**2),y];
  });
  const wall=new T.Mesh(shell,new T.ShaderMaterial({
    uniforms,depthWrite:false,transparent:true,
    vertexShader:`
      uniform float clock,rain;
      varying vec3 point;
      varying float sub;
      ${field}
      void main(){
        vec2 n=normalize(position.xz);
        float h=wavesAt(n*edgeRadius,clock,rain).x;
        float y=position.y+h*(1.-smoothstep(0.,3.4,-position.y));
        point=vec3(n.x*radial(y),y,n.y*radial(y));
        sub=h-y;
        gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
      }`,
    fragmentShader:glaze??`
      uniform float clock,day;
      varying vec3 point;
      varying float sub;
      ${noise}
      void main(){
        vec3 v=normalize(cameraPosition-point);
        float face=clamp(dot(v,normalize(point-vec3(0.,${centerY.toFixed(2)},0.))),0.,1.);
        float t=clock,d=clamp(sub/${(-lakeBed).toFixed(2)},0.,1.);
        vec2 flow=(point.xz+sub*vec2(.38,.57))*.233;
        float a=noise(flow+vec2(.33,-.27)*t);
        float b=noise(flow.yx*.76+vec2(.24,.28)*t+1.45*a);
        float rays=noise(point.xz*.062+vec2(.03,-.04)*t+sub*.019);
        float caustic=pow(1.-abs(2.*b-1.),7.)*(.32+.68*rays);
        float light=.51+.91*rays+.39*a;
        vec3 c=mix(vec3(.039,.514,.581),vec3(.002,.077,.151),smoothstep(0.,.87,d));
        c*=light*(.221+.779*day);
        c+=vec3(.59,.94,.97)*(.22+.78*day)*caustic*.43*exp(-sub*.172);
        float foam=1.-smoothstep(.029,.43+fwidth(sub)*.49,sub);
        c+=vec3(.63,1.,.91)*(.34+.75*day)*foam*(.57+.81*b);
        float extinction=.29+.31*d+.36*pow(1.-face,2.)+.26*foam;
        gl_FragColor=vec4(c,clamp(extinction,0.,.99));
        ${output}
      }`
  }));
  wall.name='submerged glass';
  wall.renderOrder=8;parent.add(wall);
}
