import {T,PI} from './atelier.js';
import {stations} from './districts.js';
import {stationNotice} from './rail-line.js';

// The hall board and the indicator above the opposite bench share one
// small face. Nothing is repainted while the train is out of this view.
export function indicators(parent){
  const boards=stations.map((s,index)=>{
    const canvas=document.createElement('canvas');
    canvas.width=512;canvas.height=112;
    const pen=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const ink=new T.MeshBasicMaterial({map});
    const group=new T.Group();
    group.name='indicator-'+s.id;
    group.position.set(s.x,s.deck,s.z);group.rotation.y=s.yaw;
    const k=index?-1:1;
    function sign(x,y,z,angle,width){
      const mesh=new T.Mesh(new T.PlaneGeometry(width,width*.197),ink);
      mesh.rotation.y=angle;mesh.position.set(x,y,z);
      group.add(mesh);
    }
    sign(-k*4.14,2.003,7.601,k*PI/2,2.389);
    sign(0,2.882,-3.437,0,3.125);
    group.visible=false;
    parent.add(group);
    let last='';
    return (head,near)=>{
      group.visible=near;
      if(!near)return;
      const [text,tone]=stationNotice(head,index);
      if(text===last)return;
      last=text;
      pen.fillStyle='#0e151d';pen.fillRect(0,0,512,112);
      pen.lineWidth=3;pen.strokeStyle='#ae8954';pen.strokeRect(3,3,506,106);
      const n=text.length,w=486/n;
      pen.textAlign='center';pen.textBaseline='middle';
      pen.font='bold 67px "Songti SC",STSong,serif';
      for(let j=0;j<n;j++){
        const x=13+w*j;
        pen.fillStyle='#383d3d';pen.fillRect(x+2,11,w-4,45);
        pen.fillStyle='#262d2f';pen.fillRect(x+2,56,w-4,45);
        pen.fillStyle=tone;pen.fillText(text[j],x+w/2,61,w-.5);
      }
      pen.fillStyle='rgba(0,0,0,.34)';pen.fillRect(12,55,488,2);
      map.needsUpdate=true;
    };
  });
  return (state,x,z,inside)=>{
    for(let i=0;i<boards.length;i++){
      const s=stations[i];
      boards[i](state,inside&&Math.hypot(x-s.x,z-s.z)<39);
    }
  };
}
