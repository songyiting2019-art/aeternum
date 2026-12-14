import {rockHull} from '../ripples.js';
import {T,V,PI,TAU,mat,Batch} from '../atelier.js';

const rope=0xc8975f,oak=0x904a29,rail=0x693829,brass=0xdb9d49,cream=0xffe1ac;
const tar=0x23313a,oxblood=0xa3332b;
const round=(b,x,y,z,r,d,colour,m,rot=[PI/2,0,0])=>
  b.part(new T.TorusGeometry(r,d,6,20),m,colour,x,y,z,1,1,1,rot);
const cord=(b,a,d,r=.013,c=rope,m=mat.plain)=>b.beam(new V(...a),new V(...d),r,c,m,7);
const side=(b,points,c,m,s)=>b.face(s>0?points:points.reverse(),c,m);

// The same linen as the aprons, cut in the local frame of the rig.
// Its rolled edges and seam stitches follow the taper all the way up.
export function sailcloth(shader,fragment){
  shader.vertexShader=shader.vertexShader.replace('faceUV=uv;',
    'faceUV=abs(normal.z)>.816?vec2(position.x+10.,position.y):position.zy;');
  return 'uniform highp sampler2DArray textiles;\n'+fragment
    .replace('#include <normal_fragment_maps>',`
      vec2 warp=faceUV;
      float fore=step(0.,warp.x);
      float span=mix(2.95,3.194,fore);
      float tack=mix(1.896,1.726,fore);
      float luff=abs(warp.x)-.147;
      float cut=warp.y-tack-mix(.162,.098,fore)*luff/span;
      float leech=span*(1.-cut/(mix(8.28,7.635,fore)-tack))-luff;
      float margin=min(min(luff,leech),cut);
      if(warp.x>6.)margin=1.;
      vec4 fibre=texture(textiles,vec3(warp*vec2(3.17,3.35),3.))-.5;
      vec4 wear=texture(textiles,vec3(warp*.792,2.))-.5;
      float broad=sin(26.38*cut+sin(7.44*luff)+2.9*luff);
      float crease=sin(38.*luff+3.*cut+.94*broad)*exp(-max(.0,cut)*2.54);
      float hem=1.-smoothstep(.045,.062,margin);
      float stitch=1.-smoothstep(.001,.005,abs(margin-.036));
      vec3 across=normalize(cross(normal,viewMatrix[1].xyz));
      vec3 lengthwise=cross(across,normal);
      float nearCloth=1.-smoothstep(10.,39.,length(vViewPosition));
      float roll=.149*crease+.036*broad+.34*fibre.x;
      normal=normalize(normal+(roll*across+(.333*fibre.y+.036*broad)*lengthwise)*nearCloth);
      diffuseColor.rgb*=.992+nearCloth*(.526*fibre.b+.236*wear.b
        +.046*broad+.052*crease-.251*hem+.306*stitch);
    `)
    .replace('#include <opaque_fragment>',`
      vec3 ray=normalize(world-cameraPosition);
      float transmitted=smoothstep(.18,.98,dot(ray,sunDir));
      float thin=.095+.562*transmitted*transmitted;
      outgoingLight+=diffuseColor.rgb*vec3(1.21,.892,.553)*thin*day*(1.-.826*hem)*(1.-.64*rain);
      #include <opaque_fragment>
    `);
}

// Carvel planking, sheer rising to the stem, curled gunwale and open
// cockpit. Coordinates run from stern (-Z) to bow (+Z).
const beam=u=>1.404*Math.pow(Math.max(0,1-u*u),.718)*(1-.146*u);
const shear=u=>.951+.395*u*u+.074*u;
function shell(b,paint){
  const length=3.76,n=36;
  const bands=[[-1.71,.16,tar],[-1.2,.671,oxblood],[-.936,.856,tar],
    [-.777,.923,paint],[-.571,.966,paint],[-.361,.99,cream],[-.278,.997,paint],
    [-.078,1,paint],[-.044,1.008,brass],[.036,1.015,rail]];
  for(const s of [-1,1])for(let i=0;i<n;i++){
    const u=2*i/n-1,v=2*(i+1)/n-1;
    const point=(t,y,w)=>[s*beam(t)*w,shear(t)+y,length*t];
    for(let k=1;k<bands.length;k++){
      const [a,w]=bands[k-1],[d,q,c]=bands[k];
      side(b,[point(u,a,w),point(u,d,q),point(v,d,q),point(v,a,w)],c,c===brass?mat.brass:mat.wood,s);
    }
    for(const [y,w,r,c] of [[-.342,.995,.029,brass],[.058,1.02,.058,oak]]){
      cord(b,point(u,y,w),point(v,y,w),r,c,c===brass?mat.brass:mat.wood);
    }
    const deck=(t,w)=>[s*beam(t)*w,.708+Math.pow(t,4)*.497,t*length];
    side(b,[point(u,.036,1.015),deck(u,.86),deck(v,.86),point(v,.036,1.015)],rail,mat.wood,s);
    for(let j=0;j<5;j++){
      const w=.172*j;
      const board=[deck(u,w),deck(v,w),deck(v,w+.172),deck(u,w+.172)];
      if(i===0)board.pop();else if(i===n-1)board.splice(1,1);
      side(b,board,j%2?0xbc7746:0xa86339,mat.wood,s);
    }
    if(i%2){
      const p=point(u,-.166,1.001);
      b.oval(...p,.024,.023,.026,brass,mat.brass);
    }
    if((i===12||i===25)&&s===1){
      const t=point(u,0,1.04);
      b.oval(t[0]+.08,t[1]-.306,t[2],.128,.36,.131,cream,mat.plain,[.11,0,.13],10);
      cord(b,point(u,.1,.91),[t[0]+.138,t[1]-.156,t[2]],.017);
    }
  }
  for(const z of [-2.28,-1.42,.98,1.92]){
    const w=1.92*beam(z/length),y=shear(z/length)-.014;
    b.box(0,y,z,w,.061,.338,oak,mat.wood);
    for(const s of [-1,1]){
      b.cyl(s*w*.41,y+.031,z,.031,.038,.012,brass,mat.brass,8);
      b.box(s*w*.38,y-.138,z,.067,.28,.207,rail,mat.wood);
    }
  }
  for(const s of [-1,1])cord(b,[0,.094,s*3.46],[0,1.639+s*.107,s*3.806],.085,rail,mat.wood);
  for(let i=0;i<4;i++)round(b,.616,.741+.033*i,-.747,.246-i*.009,.026,rope,mat.plain);
  for(const z of [-1.914,-.593]){
    const x=-.723,y=.729;
    b.cyl(x,y+.231,z,.226,.233,.462,oak,mat.wood,14);
    for(const d of [.045,.392])b.cyl(x,y+d,z,.241,.241,.049,tar,mat.brass,14);
    b.oval(x,y+.47,z,.037,.019,.037,rail,mat.wood);
  }
}

function rigging(b,paint,cloth){
  b.cyl(0,4.831,0,.051,.116,8.32,oak,mat.wood,12);
  for(const a of [.918,1.26,1.64,4.7,7.482,8.38,8.848]){
    const w=.128-a*.007;
    b.cyl(0,a,0,w,w,.089,brass,mat.brass);
  }
  b.oval(0,9.018,0,.087,.121,.087,brass,mat.brass);
  for(const s of [-1,1]){
    const high=s>0?7.635:8.28,low=s>0?1.726:1.896;
    const stretch=s>0?3.194:2.95,slack=s>0?.353:.64;
    const foot=(u,v)=>[Math.sin(u*PI)*slack*(1-v)+.018*s,
      low+(high-low)*v+u*(.13-.032*s)*(1-v),s*(.147+u*(1-v)*stretch)];
    const edge=(u,v)=>new V(...foot(u,v));
    const rows=[0,.046,.067,.111,.213,.329,.446,.561,.676,.791,.906,.999];
    for(let j=1;j<rows.length;j++){
      const a=rows[j-1],d=rows[j];
      const colour=j===2?paint:j===3?0xc87844:j%2?0xf6dfb9:0xffebce;
      for(let k=0;k<12;k++){
        const l=k/12,r=(k+1)/12;
        b.face([foot(l,a),foot(r,a),foot(r,d),foot(l,d)],colour,cloth);
        if(j>3&&j<11)b.beam(edge(l,a),edge(r,a),.0068,0xbd9864,mat.plain,5);
      }
      cord(b,foot(1,a),foot(1,d),.019,rope);
      cord(b,foot(0,a),foot(0,d),.023,rope);
      if(j%2)round(b,0,low+a*(high-low),0,.15,.018,brass,mat.brass);
    }
    const tack=foot(1,0);
    cord(b,[0,low-.021,0],tack,.059,oak,mat.wood);
    cord(b,[0,8.424,0],[0,1.556,3.746*s],.021,tar);
    cord(b,tack,[0,1.495,3.71*s],.022);
    cord(b,[0,6.958,0],[s*1.37,1.007,-.764],.022,tar);
  }
  const flag=(t,side)=>[1.637*t,8.715+.343*(1.-.98*t)*side+.102*Math.sin(7*t),.112*Math.sin(7.81*t)];
  for(let i=0;i<12;i++){
    const u=i/12,v=(i+1)/12;
    b.face([flag(u,-1),flag(v,-1),flag(v,1),flag(u,1)],i===2?cream:oxblood,cloth);
  }
}

// Place and update the real light in the same rotating coordinate system
// as the stern lantern. Only the moored boats use fixed lighting tiles.
export function skiff(parent,x,z,scale,angle,paint,mobile){
  const b=new Batch();
  shell(b,paint);rigging(b,paint,mat.sails);
  const at=new V(.645,1.95,-2.47);
  const start=at.clone().multiplyScalar(scale).applyAxisAngle(new V(0,1,0),angle).add(new V(x,0,z));
  const id=mat.art.lightAt(b,...start.toArray(),4.82,null,'boat',9.81),source=mat.art.sockets[id.r-1].p;
  mat.art.sockets[id.r-1].mobile=mobile;
  const {x:u,y:v,z:w}=at;
  b.cyl(u,1.391,w,.031,.044,.872,oak,mat.wood,8);
  b.cyl(u,v,w,.127,.117,.317,id,mat.socket,8);
  for(const h of [-.169,.161])b.cyl(u,v+h,w,.155,.155,.043,brass,mat.brass,8);
  b.cyl(u,v+.255,w,.046,.18,.152,tar,mat.brass,8);
  round(b,u,v+.389,w,.069,.016,brass,mat.brass,[0,0,0]);
  for(let i=0;i<4;i++){
    const a=TAU*i/4;
    b.cyl(u+.126*Math.sin(a),v,w+.126*Math.cos(a),.011,.011,.329,rail,mat.brass,6);
  }
  const hull=b.build(parent,false);
  hull.userData.keel=true;
  hull.position.set(x,0,z);hull.rotation.order='YXZ';hull.scale.setScalar(scale);
  const bob=rockHull(hull,x,z,angle,scale);
  return (t,rain,vessel)=>{
    bob(t,rain,vessel);
    hull.updateMatrix();
    source.copy(at).applyMatrix4(hull.matrix);
  };
}
