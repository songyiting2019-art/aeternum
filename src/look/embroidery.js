import {T,PI,TAU,mat} from '../atelier.js';

// One mirrored quarter per design. The three channels are coverage of
// the ground yarn, ochre and blue-green stitch, not display colours.
export function samplers(){
  const canvas=document.createElement('canvas'),n=192,r=n-5;
  canvas.width=canvas.height=2*n;
  const g=canvas.getContext('2d');
  const ink='#360815',field='#e80000',rust='#ab4606',blue='#1428ca',straw='#09b72c',silk='#29f57c';
  function pen(c,w){
    if(w){g.lineWidth=w;g.strokeStyle=c;g.stroke();}
    else{g.fillStyle=c;g.fill();}
  }
  function point(x,y,r,c,w=0){
    g.beginPath();g.arc(x,y,r,0,TAU);pen(c,w);
  }
  function petal(x,y,w,h,a,c){
    g.beginPath();g.ellipse(x,y,w,h,a,0,TAU);pen(c);
  }
  function star(x,y,r,s,count,c,tilt=0){
    g.beginPath();
    for(let k=0;k<2*count;k++){
      const a=k*PI/count+tilt,d=k%2?s:r;
      g.lineTo(x+d*Math.cos(a),y+d*Math.sin(a));
    }
    g.closePath();pen(c);
  }
  function wreath(radius,count,width,floral){
    for(let j=0;j<=count/4;j++){
      const a=j*TAU/count,x=radius*Math.cos(a),y=radius*Math.sin(a);
      g.save();g.translate(x,y);g.rotate(a);g.scale(width,width);
      if(floral){
        for(const s of [-1,1]){
          petal(0,s*10,6,2.1,-s*.57,blue);
          petal(-3,s*9,3,1.34,s*.65,straw);
        }
        star(0,0,8,5.2,8,j%2?rust:straw);
        point(0,0,3,ink);point(0,0,1.64,silk);
      }else{
        star(0,0,9,5,4,straw);
        star(0,0,6,2.6,4,j%2?blue:ink);
        point(0,0,1.95,silk);
      }
      g.restore();
    }
  }
  function border(round){
    const band=(s,w,c)=>{
      if(round)point(0,0,s,c,w);
      else{g.beginPath();g.rect(-s,-s,2*s,2*s);pen(c,w);}
    };
    band(167,34,ink);band(184,1.87,straw);band(179,2.11,rust);
    band(154,1.65,blue);band(151,2.18,straw);band(145,1.36,ink);
    if(round){wreath(166.5,40,.84,true);return;}
    for(let i=0;i<=10;i++)for(let side=0;side<2;side++){
      g.save();if(side)g.transform(0,1,1,0,0,0);g.translate(166.5,16.65*i);
      star(0,0,8.9,5.41,i%2?4:8,i%2?blue:straw);
      point(0,0,2.68,i%2?straw:ink);
      for(const s of [-1,1])petal(s*7.84,7.8,3.69,1.6,-s*.587,silk);
      g.restore();
    }
  }
  for(let style=0;style<4;style++){
    const round=style>1,floral=style%2===0,count=floral?12:8;
    g.save();g.translate(n*(style%2),n*Math.floor(style/2));
    g.beginPath();g.rect(0,0,n,n);g.clip();g.translate(2,2);
    g.fillStyle=field;g.fillRect(-3,-3,n+2,n+2);
    border(round);
    if(!round){
      for(const [s,c] of [[69,ink],[65,straw],[61,blue],[51,ink],[45,rust]]){
        star(145,145,s,s*.59,8,c,Math.PI/8);
      }
      star(133,133,18,11,8,straw);
      point(133,133,6.5,blue);
    }
    const scale=round?1:.845;
    g.scale(scale,scale);
    // An alpine rosette, or an eight-pointed rose with a stepped edge.
    for(const [size,tint] of [[121,ink],[117,straw],[113,blue],[108,ink],[98,rust],[94,field]]){
      star(0,0,size,size*(floral?.804:.636),count,tint);
    }
    wreath(131,floral?28:32,1.1,floral);
    wreath(86,16,.914,!floral);
    for(let j=0;j<=count/4;j++){
      const a=TAU*j/count;
      g.save();g.rotate(a);
      if(floral){
        petal(48,0,26,11,0,ink);petal(49,0,23,9,0,straw);
        petal(46,0,21,5.3,0,blue);petal(53,0,12,1.6,0,silk);
      }else{
        star(51,0,24,10,4,ink);star(51,0,20,6.3,4,straw);
        star(51,0,11,2.73,4,blue);
      }
      point(106,0,3.14,silk);g.restore();
    }
    for(const [size,tint] of [[37,ink],[33,silk],[27,blue],[21,ink],[16,straw]])star(0,0,size,size*.681,8,tint);
    point(0,0,6.48,ink);point(0,0,3.55,silk);
    g.restore();
  }
  const tex=new T.CanvasTexture(canvas);
  tex.flipY=false;tex.anisotropy=4;
  return tex;
}

// Finish with the existing linen and wool fields. Negative U identifies
// plain upholstery. Positive U stores the motif number every two units.
export function embroider(fragment){
  return 'uniform highp sampler2DArray textiles;\n'+fragment.replace('#include <map_fragment>','')
    .replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 q=faceUV;
    float motif=floor((q.x+.15)*.5);
    float plain=1.-step(0.,q.x);
    q.x-=motif*2.;
    vec2 cell=vec2(mod(motif,2.),floor(motif*.5));
    vec2 st=abs(fract(q)*2.-1.);
    vec3 dye=texture2D(map,.5*cell+(vec2(2.)+187.*st)/384.).rgb;
    dye=mix(dye,vec3(1.,0.,0.),plain);
    vec3 thread=vec3(.764,.406,.134)*dye.g+vec3(.063,.221,.204)*dye.b;
    thread+=vec3(.273,.281,.149)*dye.g*dye.b;
    vec2 weave=mix(q*vec2(13.,16.),faceUV*6.,plain);
    vec4 yarn=texture(textiles,vec3(weave,3.))-.5;
    vec4 wool=texture(textiles,vec3(weave*.286,1.))-.5;
    float hem=plain*(1.-smoothstep(.003,.011,abs(faceUV.y-.052)));
    vec3 cloth=mix(diffuseColor.rgb*dye.r+thread*.71,vec3(.815,.471,.177),.64*hem);
    diffuseColor.rgb=cloth*(.891+.64*yarn.b+.37*wool.b+.22*wool.a);
  `);
}

export function rug(b,x,y,z,w,d,c,style,repeats=1){
  const round=style>1,edge=[],uv=[];
  const corner=(u,v)=>{
    edge.push([x+w*u,y+.024,z+d*v]);
    uv.push([2*style+.5+u,(.5+v)*repeats]);
  };
  if(round){
    b.cyl(x,y+.011,z,w/2,w/2,.022,c,mat.plain,48,null,true);
    for(let i=0;i<48;i++)corner(.5*Math.sin(i*TAU/48),.5*Math.cos(i*TAU/48));
  }else{
    b.box(x,y+.011,z,w,.022,d,c,mat.plain);
    corner(-.5,-.5);corner(-.5,.5);corner(.5,.5);corner(.5,-.5);
    const n=Math.ceil(w/.062);
    for(const s of [-1,1])for(let i=0;i<n;i++){
      const u=x+w*((i+.5)/n-.5),v=z+s*d*.5;
      const t=v+s*(.074+.016*Math.sin(i*13.69));
      const fringe=[[u-.021,y+.015,v],[u-.011,y+.004,t],[u+.014,y+.004,t],[u+.021,y+.015,v]];
      b.face(s>0?fringe:fringe.reverse(),i%3?0xddb680:0xb8894c,mat.plain);
    }
  }
  b.face(edge,c,mat.weave,uv);
}
