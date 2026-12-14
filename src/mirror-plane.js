import {T} from './atelier.js';

const plane=new T.Plane(),row=new T.Vector4(),corner=new T.Vector4();

// Replace just the mirror camera's near clip plane with the reflecting
// surface. Opaque and transparent objects on the far side are clipped
// together, with no per-fragment discard in the main camera. The image
// coordinates and the projected texture keep the same X, Y and W.
export function cutMirror(camera,worldPlane){
  const matrix=camera.projectionMatrix;
  plane.copy(worldPlane).applyMatrix4(camera.matrixWorldInverse);
  const n=plane.normal;
  row.set(n.x,n.y,n.z,plane.constant);
  const inverse=camera.projectionMatrixInverse.copy(matrix).invert();
  // The most distant corner on the kept side stays on the far plane.
  corner.set(n.x>=0?1:-1,n.y>=0?1:-1,1,1).applyMatrix4(inverse);
  const extent=corner.dot(row);
  if(extent<.0001)return false;
  row.multiplyScalar(2/extent);
  const p=matrix.elements;
  p[2]=row.x;p[6]=row.y;p[10]=row.z+1;p[14]=row.w;
  inverse.copy(matrix).invert();
  return true;
}
