import {T} from '../atelier.js';
import {tracks} from '../movement.js';
import {miniature} from './dial-signs.js';

const width=1536,height=1024,scaleHeight=224,cellHeight=288;
const tau=Math.PI*2,pearl='#fffddd';
function graduation(c,lower){
  const stroke=(d,ink,w)=>{
    c.lineWidth=w;c.strokeStyle=ink;c.stroke(new Path2D(d));
  };
  const fill=(d,ink)=>{c.fillStyle=ink;c.fill(new Path2D(d));};
  const dot=(x,y,r,ink)=>{
    c.fillStyle=ink;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
  };
  const field=c.createLinearGradient(0,-54,0,54);
  const colors=lower?['#020f19','#084354','#107284','#0a5062','#031529']:
    ['#050e20','#112858','#26528a','#162c59','#060f27'];
  colors.forEach((color,i)=>field.addColorStop(i/4,color));
  c.fillStyle=field;c.fillRect(-360,-54,720,108);
  // Cut two families of overlapping engine-turned curves in the foil
  // below the translucent cobalt / peacock ground.
  for(let x=-432;x<439;x+=9){
    for(const s of [-1,1]){
      c.beginPath();c.moveTo(x,-54);c.bezierCurveTo(x+s*64,-23,x+s*64,23,x,54);
      c.strokeStyle='#06143475';c.lineWidth=2.6;c.stroke();
      c.strokeStyle='#77cfdb4e';c.lineWidth=1;c.stroke();
    }
  }
  const shade=c.createLinearGradient(0,-54,0,54);
  for(const [p,v] of [[0,.88],[.15,.17],[.52,0],[.8,.15],[1,.88]])shade.addColorStop(p,'rgba(4,6,23,'+v+')');
  c.fillStyle=shade;c.fillRect(-360,-54,720,108);
  // Mirror the two chapters towards the outside edges of the stand.
  if(lower)c.scale(1,-1);
  c.lineCap='round';c.lineJoin='round';
  const gold=c.createLinearGradient(0,-48,0,40);
  ['#bd6c29','#ffdb78','#ffe4a1','#b56926','#ffcb58'].forEach((col,i)=>gold.addColorStop(i/4,col));
  for(const s of [-1,1]){
    c.save();c.scale(s,1);
    // Each detent sounds five teeth, with eight fine divisions per tooth.
    stroke('M64 -45 H359 M77 43 H359','#e3a951',1.45);
    for(let j=5;j<20;j++){
      const x=j*18,h=j%8===0?24:j%4===0?16:j%2===0?11:7;
      const d='M'+x+' -45v'+h;
      stroke(d,'#080a17',j%4?4.1:7);
      stroke(d,gold,j%4?2.45:4.6);
      if(j%8===0){
        fill('M'+x+' -13l-5 -7 5 -8 5 8Z','#ffdda1');
        fill('M'+x+' -17l-2 -3 2 -4 2 4Z','#ac5d21');
      }
      dot(x,36,j%4?1.55:3.4,j%4?'#eca448':'#ffe8a1');
    }
    // The horizon is engraved twice. The top ring carries a star map,
    // while the curls on the lower ring follow the currents in the lake.
    stroke('M87 20 Q129 37 192 8 T322 7','#081636',4);
    stroke('M87 18 Q129 35 192 6 T322 5',gold,1.65);
    if(!lower){
      stroke('M81 -18 Q125 -2 190 10 T336 -8','#d59c56',1.35);
      for(const [x,y,r] of [[121,-2,3],[178,12,3.4],[201,-11,2.6],[248,14,3],[281,11,2],[309,-7,2.6]]){
        dot(x,y,r+1.6,'#132043');dot(x,y,r,'#ffde8c');
      }
      for(const [x,y,r] of [[144,5,11],[216,3,23],[288,3,11]]){
        c.save();c.translate(x,y);c.scale(r/20,r/20);
        fill('M0 -24 L6 -6 L22 0 L6 6 L0 24 L-6 6 L-22 0 L-6 -6Z','#061732');
        for(let j=0;j<4;j++){
          c.rotate(tau/4);
          fill('M-4.7 -4.7 L0 -20 V0Z','#fff8ce');
          fill('M4.7 -4.7 L0 -20 V0Z','#df8c3f');
          fill('M2 -2 L10 -10 L5 -1Z','#ffc556');
        }
        dot(0,0,3,pearl);c.restore();
      }
    }else{
      stroke('M96 -7 C137 -23 155 14 179 14 C203 14 193 -11 183 -4 Q178 1 186 4 M210 8 Q252 -30 289 4 T343 2','#ffd484',2.3);
      stroke('M108 -1 C149 -4 159 24 187 21 M255 -16 Q293 -10 298 14 T339 21','#72cfdb',1.25);
      fill('M127 -10 Q158 -22 177 6 Q161 -9 127 -10 M235 -10 Q256 4 283 -1 Q260 13 235 -10',gold);
      for(const x of [134,210,286]){
        dot(x,12,3.6,'#196b82');dot(x-1,12,2.6,'#c5f4f3');
      }
      c.save();c.translate(216,4);c.scale(1,-1);
      fill('M0 -22 C3 -11 14 -6 12 4 A12 12 0 0 1 -12 4 C-14 -6 -3 -11 0 -22','#edbd6d');
      fill('M0 -15 Q-19 8 0 13 Q19 8 0 -15','#2aacc1');
      fill('M0 -14 Q-13 3 -4 7Z','#eeffff');c.restore();
    }
    fill('M78 -26 Q106 -20 113 0 Q103 20 78 25 Q94 2 78 -26',gold);
    fill('M85 -17 Q102 -10 105 0 Q102 10 85 17Z','#0b2847');
    dot(101,0,3.4,'#ffdc8d');
    c.restore();
  }
}

// These two maps are generated once, never repainted. Release the 2D
// backing stores after upload. app.js reloads on WebGL context restoration.
export function dialTexture(canvas){
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping;map.anisotropy=4;
  map.onUpdate=()=>{
    canvas.width=canvas.height=1;
    map.onUpdate=null;
  };
  return map;
}

// One atlas for both cylinders and their six domed miniatures.
// A full turn repeats a section three times, including the sideways views.
export function enamel(base){
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=height;
  const c=canvas.getContext('2d',{alpha:false});
  function tile(x,y,w,h,sx,sy,draw){
    c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
    c.translate(x+w/2,y+h/2);c.scale(w/sx,h/sy);draw();c.restore();
  }
  tracks.forEach(({symbols},i)=>{
    tile(0,i*scaleHeight,width,scaleHeight,720,108,()=>graduation(c,i));
    symbols.forEach((kind,k)=>tile(k*width/3,2*scaleHeight+i*cellHeight,width/3,cellHeight,192,108,
      ()=>miniature(c,kind)));
  });
  const map=dialTexture(canvas);
  const m=new T.MeshStandardMaterial({map,roughness:.26,metalness:.16});
  m.customProgramCacheKey=()=>'aeternum/dial-enamel';
  m.onBeforeCompile=shader=>{
    // The case frame, unlike the viewpoint, stays registered even when
    // the visitor walks past the desk. Both bands use this same matrix.
    shader.uniforms.dialFrame={value:base.matrixWorld};
    shader.vertexShader='uniform mat4 dialFrame; varying float atIndex;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec3 axis=normalize((modelMatrix*vec4(position.x,0.,position.z,0.)).xyz);
        atIndex=dot(axis,normalize(dialFrame[2].xyz));
      `);
    shader.fragmentShader='varying float atIndex;\n'+
      shader.fragmentShader.replace('#include <metalnessmap_fragment>',`
      #include <metalnessmap_fragment>
      // Gilded lines in the scale take more of the library reflection.
      float miniature=1.-step(${1-2*scaleHeight/height},vMapUv.y);
      float gold=smoothstep(.04,.49,diffuseColor.r-diffuseColor.b);
      float centre=smoothstep(.91,.993,atIndex);
      float leaf=gold*(1.-miniature);
      metalnessFactor+=leaf*.47;
      roughnessFactor+=.083*leaf-.072*miniature;
      diffuseColor.rgb*=mix(.94,.768+.232*centre,miniature);
      totalEmissiveRadiance+=diffuseColor.rgb*mix(.19+.13*gold,.31+.52*centre,miniature);
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      // Put a lip on the gilding only where its width is resolvable.
      vec2 bevel=vec2(dFdx(leaf),dFdy(leaf));
      float fine=1.-smoothstep(.7,2.4,fwidth(vMapUv.x)*${width}.0);
      normal=normalize(normal-.365*vec3(bevel,0.)*fine);
    `);
  };
  return m;
}

export function faceUV(i){
  const uv=(u,v)=>[u,1-(i+1-v)*scaleHeight/height];
  const inset=(k,x,y)=>[(k+.5+x*92/192)/3,1-(2*scaleHeight+(i+.5-y*50/108)*cellHeight)/height];
  return {uv,inset};
}
