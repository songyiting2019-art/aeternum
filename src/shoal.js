import {T,TAU,random,Batch} from './atelier.js';
import {lakeBed,radius,centerY} from './layout.js';

// Both the shoals and the foreground leaves are deformed in world space.
// Separate them from the mirror pass and from the weather/snow receivers.
function underWater(uniforms,attributes,move,output){
  return new T.ShaderMaterial({
    vertexColors:true,side:T.DoubleSide,uniforms,
    vertexShader:`
      uniform float clock;
      varying vec3 shade;
      ${attributes}
      void main(){
        vec3 p=position,tint=color;
        ${move}
        float shaft=sin(p.x*.58+p.y*.17+p.z*.61+clock*.61+1.72*sin(.46*p.z-.41*clock));
        float light=.88+max(0.,normal.y)*.281+.26*shaft*shaft;
        shade=light*tint;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader:`
      varying vec3 shade;
      uniform float day;
      void main(){
        gl_FragColor=vec4(shade*vec3(.94,1.,1.16)*(.236+.764*day),1.);
        ${output}
      }
    `
  });
}

function fish(parent,uniforms,output,rnd){
  const school=underWater(uniforms,'attribute vec4 run; attribute vec4 band;',`
    float a=run.x+clock*band.x;
    float beat=clock*5.17+run.w;
    float r=run.z+.81*sin(beat*.132+run.x);
    p.z+=(.043+.34*pow(max(.0,-p.x),2.))*sin(beat+2.6*p.x);
    p.xz*=sign(band.x);
    p*=band.z;
    p.z+=r;p.y+=run.y+.48*sin(beat*.214);
    p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz;
    tint*=mix(vec3(1.46,1.36,.95),vec3(1.93,.36,.098),band.y*color.r);
    tint=mix(vec3(.028,.142,.179),tint,band.w);
  `,output);
  const b=new Batch();
  b.oval(.099,0,0,.916,.357,.219,0xffd791,school,null,10);
  b.oval(.177,-.129,0,.732,.239,.224,0xffefc6,school,null,9);
  b.face([[.24,.221,0],[-.335,.624,0],[-.51,.214,0]],0xe59d53,school);
  for(const s of [-1,1]){
    b.face([[-.469,0,0],[-1.188,.531*s,0],[-1.05,0,0]],0xffac50,school);
    b.face([[.461,0,.21*s],[-.146,-.409,.384*s],[-.133,.036,.266*s]],0xffbd62,school);
    b.oval(.749,.063,.161*s,.077,.077,.052,0x151713,school);
  }
  const {geometry:base}=b.build(new T.Group(),false).children[0];
  const g=new T.InstancedBufferGeometry();
  g.setIndex(base.index);
  for(const [name,data] of Object.entries(base.attributes))g.setAttribute(name,data);
  const run=[],band=[];
  for(let i=0;i<17;i++){
    const centre=(i+.132+rnd()*.33)*TAU/17;
    const speed=(.007+.007*rnd())*(i%3===1?-1:1);
    const depth=4.2+5.69*rnd(),n=4+Math.floor(5*rnd()),copper=i%4===0;
    const size=copper?1.27:.979;
    for(let j=0;j<n;j++){
      const y=-depth+rnd()*3.94-1.97;
      run.push(centre-j*.021*Math.sign(speed),y,142.3+rnd()*6.05,rnd()*TAU);
      band.push(speed,copper||rnd()<.17?1:.084,size*(.653+rnd()*.663),.482+.474*rnd());
    }
  }
  g.setAttribute('run',new T.InstancedBufferAttribute(new Float32Array(run),4));
  g.setAttribute('band',new T.InstancedBufferAttribute(new Float32Array(band),4));
  g.instanceCount=run.length/4;
  const shoal=new T.Mesh(g,school);shoal.name='trout';
  shoal.frustumCulled=false;parent.add(shoal);
}

export function shoal(parent,uniforms,output,tide){
  const rnd=random(28595),b=new Batch();
  const stones=tide?.stones??underWater(uniforms,'','tint*=.747;',output);
  const weed=tide?.weed??underWater(uniforms,'',`
    float wave=sin(clock*1.37+p.y*.457+p.z*.381+p.x*.26);
    p.xz+=vec2(.79,.57)*wave*smoothstep(-16.,-8.,p.y);
  `,output);
  const mineral=[0x245264,0x234555,0x627578,0x51696e,0x3d7072,0x977449,0x294556];
  const greens=[0x13554f,0x51804b,0x226751,0x31634f,0x488c76,0x367e64];
  b.cyl(0,lakeBed+.14,0,149.64,149.57,.853,0x304e4c,stones,180);
  const rock=new T.IcosahedronGeometry(1,0);
  if(tide){
    const drift=random(342);
    for(let i=0;i<1592;i++){
      const angle=(i+drift())*TAU/1592;
      const r=148.36+.867*drift(),size=.119+.429*drift()**2;
      b.part(rock,stones,mineral[Math.floor(drift()*7)],r*Math.sin(angle),lakeBed+.614,r*Math.cos(angle),
        size*1.384,size*.781,size*.796,[.47*drift(),angle,.782*drift()]);
    }
  }
  for(let i=0;i<174;i++){
    const a=i*TAU/174,v=146.3+rnd()*2.77;
    b.at(v*Math.sin(a),lakeBed+1.781,v*Math.cos(a),a);
    const rise=.74+rnd()**2*3.26;
    for(let j=0;j<9;j++){
      const w=.336+rise*rnd()*.759;
      b.part(rock,stones,mineral[Math.floor(rnd()*7)],rnd()*7.9-3.95,.68*rnd(),-.34-rnd()*2.87,
        w,w*(.328+.496*rnd()),w*.668,[.156*rnd(),rnd(),rnd()*.78]);
    }
    if(rnd()<.51)continue;
    const h=2.73+rnd()**2*7.15;
    for(let j=-5;j<=5;j++){
      const length=h*(.556+.474*rnd()),base=j*.195+3.1*rnd(),c=greens[(i+j+6)%6];
      const z=-.883-rnd()*2.44;
      const blade=(t,s)=>[base+j*.61*t+Math.sin(t*6.24+j)*.27+.334*s*(1.07-t*t),
        length*t,z-.34*Math.sin(t*5.4+j)+s*.045];
      for(let k=0;k<6;k++){
        const t=k/6,q=(k+1)/6;
        b.face([blade(t,-1),blade(t,1),blade(q,1),blade(q,-1)],c,weed);
      }
    }
  }
  if(tide){
    // Trim only the outermost tips to the curved wall. A constant
    // horizontal cut misses deep stones and the underside of the bed.
    const p=b.buffer(stones).p,limit=(radius-.052)**2;
    for(let i=0;i<p.length;i+=3){
      const r2=p[i]*p[i]+p[i+2]*p[i+2],w2=limit-(p[i+1]-centerY)**2;
      if(r2<=w2)continue;
      const k=Math.sqrt(w2/r2);
      p[i]*=k;p[i+2]*=k;
    }
  }
  const bed=b.build(parent,false);
  if(tide)bed.children.find(m=>m.material===stones).name='lake gravel';
  if(!tide)fish(parent,uniforms,output,rnd);
}
