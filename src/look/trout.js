import {T,TAU,random,Batch} from '../atelier.js';

// One fusiform body for the distant and near schools. The narrow tail
// stock and both lobes bend with the spine. The eyes stay rigid.
export function trout(material){
  const b=new Batch();
  const points=[[-.872,.025],[-.761,.093],[-.555,.168],[-.249,.277],[.06,.339],
    [.339,.327],[.566,.274],[.754,.205],[.877,.112],[.943,.033],[.944,.001]];
  const form=new T.LatheGeometry(points.map(([x,r])=>new T.Vector2(r,x)),12);
  form.rotateZ(-Math.PI/2);form.scale(1,1,.622);
  b.part(form,material,0xffffff,0,0,0);
  const fin=(pts,shade=0xffa35a)=>b.face(pts,shade,material);
  fin([[.215,.269,0],[-.267,.52,0],[-.402,.428,0],[-.36,.19,0]],0xe29152);
  fin([[-.211,-.213,0],[-.444,-.394,0],[-.49,-.122,0]]);
  for(const s of [-1,1]){
    fin([[-.727,.089*s,0],[-1.217,.412*s,0],[-1.121,.117*s,0],[-.999,0,0],[-.731,0,0]],0xfb8037);
    fin([[.409,-.033,.15*s],[.218,-.093,.291*s],[-.156,-.349,.426*s],
      [-.078,-.115,.245*s],[.365,.003,.177*s]]);
    b.oval(.671,.074,.132*s,.081,.083,.029,0xf9b342,material,null,9);
    b.oval(.686,.084,.153*s,.051,.048,.024,0x121423,material,null,9);
    b.oval(.711,.106,.172*s,.014,.014,.012,0xb1deec,material,null,6);
  }
  const {geometry}=b.build(new T.Group(),false).children[0];
  const g=new T.InstancedBufferGeometry();
  g.setIndex(geometry.index);
  for(const [id,attr] of Object.entries(geometry.attributes))g.setAttribute(id,attr);
  return g;
}

export const swim=`
  vec3 spine(vec3 p,float beat){
    float t=max(0.,.78-p.x);
    p.z+=sin(beat+2.266*p.x)*t*t*.113;
    p.y+=cos(beat+.87*p.x)*.041*t;
    return p;
  }
  vec3 scales(vec3 point,vec3 normalAt,vec3 tint,float type){
    vec3 skin=mix(vec3(.228,.573,.61),vec3(1.384,.276,.051),type);
    if(tint.b>.928){
      float y=normalAt.y;
      float stripe=1.-smoothstep(.005,.147,abs(point.y-.012-.021*sin(point.x*5.)));
      float marks=smoothstep(.31,.74,cos(point.x*26.1+sin(point.y*6.32)*1.3));
      vec3 coat=mix(vec3(1.16,.935,.547),skin,smoothstep(-.94,-.38,y));
      coat=mix(coat,skin*vec3(.317,.367,.382),smoothstep(.096,.931,y)*(.61+.268*marks));
      return coat+stripe*vec3(.398,.241,.114);
    }
    return tint*mix(vec3(.328,.687,.91),vec3(1.116,.768,.509),type);
  }
`;

export function schools(parent,uniforms,light,output){
  const program=new T.ShaderMaterial({
    vertexColors:true,side:T.DoubleSide,uniforms,
    vertexShader:`
      attribute vec4 run,band;
      uniform float clock;
      varying vec3 world,upward,tone;
      ${swim}
      void main(){
        float t=clock;
        float beat=t*(4.26+band.w)+run.w;
        float a=run.x+t*band.x+.0061*sin(beat*.196)+.006*sin(2.55*run.w+.56*t);
        float radius=run.z+.74*sin(beat*.224)+.432*cos(beat*.561);
        vec3 p=spine(position,beat);
        float turn=a+.197*cos(beat*.22)+.128*sin(beat*.47);
        mat2 yaw=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*sign(band.x);
        float dive=.127*sin(beat*.419+run.w);
        mat2 pitch=mat2(cos(dive),sin(dive),-sin(dive),cos(dive));
        p.xy=pitch*p.xy;
        p.xz=yaw*p.xz;
        world=vec3(radius*sin(a),run.y+.569*sin(beat*.178),radius*cos(a))+p*band.z;
        upward=normal;
        upward.xy=pitch*upward.xy;upward.xz=yaw*upward.xz;
        tone=scales(position,normal,color,band.y);
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }
    `,
    fragmentShader:`
      varying vec3 world,upward,tone;
      ${light}
      void main(){
        vec3 n=normalize(upward);
        vec3 view=normalize(cameraPosition-world);
        vec3 ray=normalize(vec3(.68*sunDir.x,1.,.68*sunDir.z));
        float silver=pow(max(.0,dot(reflect(-view,n),ray)),22.);
        float rim=pow(1.-clamp(abs(dot(view,n)),0.,1.),3.);
        float band=caustics(world.xz*.153+world.y*.059,clock*.56);
        float side=.326+.638*max(.0,dot(n,ray))+.413*band;
        vec3 c=tone*side*vec3(1.67,1.53,1.367)+vec3(1.,.821,.507)*(silver*1.592+.262*rim);
        gl_FragColor=vec4(submerge(c,world),1.);
        ${output}
      }
    `
  });
  const g=trout(program);
  const run=[],band=[],rnd=random(1747);
  // Schools occupy different depths, move in both directions and pass
  // one another. Keep a clearance to the curved glass even at a tail beat.
  for(const [groups,distance,size] of [[13,147,1.23],[9,142,.91],[9,136,.687]]){
    for(let i=0;i<groups;i++){
      const centre=TAU*(i+(rnd()-.5)*.67)/groups;
      const speed=(.0067+.0063*rnd())*(i%3===1?-1:1);
      const depth=4.46+7.24*rnd();
      const count=3+Math.floor(6*rnd());
      const copper=i%3===0||rnd()<.27;
      for(let j=0;j<count;j++){
        const dx=(j%2?1:-1)*(.387+1.529*rnd());
        const y=-depth+dx;
        const radius=distance+2.84*(rnd()-.5);
        const phase=centre-(j*.018*size+rnd()*.011)*Math.sign(speed);
        run.push(phase,y,radius,TAU*rnd());
        band.push(speed,copper?.779+.212*rnd():.23*rnd(),size*(j===0?1.44:.776+.407*rnd()),1.432*rnd());
      }
    }
  }
  const attr=a=>new T.InstancedBufferAttribute(new Float32Array(a),4);
  g.setAttribute('run',attr(run));g.setAttribute('band',attr(band));
  g.instanceCount=run.length/4;
  const mesh=new T.Mesh(g,program);
  mesh.name='trout';mesh.frustumCulled=false;
  parent.add(mesh);
}
