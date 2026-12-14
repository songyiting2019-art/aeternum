import {T,V,TAU,mat} from '../atelier.js';

// A sweep with a wandering centre line, taper and buttress flutes. The
// longitudinal UV follows arc length rather than stretching around an elbow.
export function limb(batch,points,radii,segments,grain,col){
  const curve=new T.CatmullRomCurve3(points);
  const rings=radii.length-1;
  // The ring positions use spline parameters, so the tangents must use
  // the same parameters. Parallel transport avoids kinks at short knots.
  const vertices=[],uv=[],indices=[];
  const N=new V(),B=new V(),turn=new T.Quaternion();
  let length=0,last,previous;
  for(let i=0;i<=rings;i++){
    const mid=curve.getPoint(i/rings),tangent=curve.getTangent(i/rings);
    if(previous)N.applyQuaternion(turn.setFromUnitVectors(previous,tangent));
    else N.crossVectors(tangent,Math.abs(tangent.x)>.85?new V(0,0,1):new V(1,0,0)).normalize();
    B.crossVectors(tangent,N).normalize();
    previous=tangent;
    // The first ring of a fork is entirely inside its parent. Taper the
    // socket before the branch flares out, including at small twig joins.
    const radius=i===0&&segments<18?.107*radii[i]:radii[i];
    if(last)length+=mid.distanceTo(last);
    last=mid;
    for(let j=0;j<=segments;j++){
      const a=TAU*j/segments,b=a+.24*i/rings;
      const lobe=1+.091*Math.cos(5*a+grain)+.076*Math.sin(3*b-grain)+.032*Math.sin(8*b+2*grain+i*.79);
      const p=mid.clone().addScaledVector(N,Math.cos(b)*radius*lobe)
        .addScaledVector(B,Math.sin(b)*radius*lobe);
      vertices.push(...p.toArray());uv.push(j/segments*1.6+grain,length*.15+grain);
      const k=vertices.length/3-1;
      if(i&&j)indices.push(k-segments-2,k-segments-1,k,k-segments-2,k,k-1);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);geo.computeVertexNormals();
  // The UV repeats around the limb. Blend the two normals at that seam.
  const n=geo.attributes.normal;
  for(let j=0;j<=rings;j++){
    const k=j*(segments+1);
    N.fromBufferAttribute(n,k).add(B.fromBufferAttribute(n,k+segments)).normalize();
    n.setXYZ(k,N.x,N.y,N.z);n.setXYZ(k+segments,N.x,N.y,N.z);
  }
  batch.part(geo,mat.bark??mat.wood,col,0,0,0,1,1,1,null,[1,1]);
}
