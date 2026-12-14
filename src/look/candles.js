import {T,TAU,mat,glow,random} from '../atelier.js';
import {turned} from './carving.js';

// One surface per taper, including the hollow pool of wax around the wick.
// A rivulet narrows down the shaft and ends in a round bead. The melted
// lip and the drips share vertices so there are no separate white blobs.
function beeswax(b,x,y,z,h,seed){
  const rng=random(seed*331+7121),n=64;
  const rivulets=Array.from({length:7},(_,i)=>[i*TAU/7+rng()*.591,
    (.137+rng()**2*.732)*Math.min(.233,h*.89),.103+rng()*.123]);
  const pos=[],index=[];
  const square=x=>x*x;
  let rows=0;
  function ring(at){
    for(let i=0;i<n;i++){
      const a=i*TAU/n;
      const lip=.0044*Math.sin(seed+a*3)+.0027*Math.sin(a*7-seed);
      const [r,v]=at(a,lip);
      pos.push(r*Math.sin(a),v,r*Math.cos(a));
      if(rows){
        const k=rows*n+i,l=rows*n+(i+1)%n;
        index.push(k-n,l-n,k,k,l-n,l);
      }
    }
    rows++;
  }
  ring(()=>[.066,0]);
  const run=Math.min(h-.019,.216);
  for(let j=0;j<=34;j++){
    const t=j/34,d=run*(1-t);
    ring((a,lip)=>{
      let r=.068+.0011*Math.cos(a*3+seed)+.0014*Math.sin(5*a+19*d);
      for(const [angle,length,w] of rivulets){
        if(d>length+.029)continue;
        const bead=Math.exp(-square((d-length)/.013));
        const width=w*(.57+.46*bead+.81*Math.exp(-d*29));
        const across=2*Math.sin((a-angle+Math.sin(d*30)*.042)*.5);
        const lift=Math.exp(-square(across/width)-square(Math.max(0,d-length)/.011));
        r+=lift*(.006+.0057*bead+.0027*Math.exp(-44*d));
      }
      return [r,h-d-.011+lip*t];
    });
  }
  ring((a,l)=>[.069,h-.003+l]);
  ring((a,l)=>[.064+.002*Math.sin(4*a),h+.001+l]);
  ring((a,l)=>[.055,h-.002+l*.78]);
  ring(()=>[.042,h-.013]);
  ring(()=>[.004,h-.014]);
  const body=new T.BufferGeometry();
  body.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  body.setIndex(index);body.computeVertexNormals();
  // Candlelight through the thin lip of wax, falling off into the shaft.
  const start=b.buffer(mat.plain).c.length;
  b.part(body,mat.plain,0xffe1ac,x,y,z);
  const colors=b.buffer(mat.plain).c;
  for(let i=0;i<pos.length;i+=3){
    const hot=Math.exp(-Math.max(0,h-pos[i+1])*24);
    colors[start+i]*=1+.236*hot;
    colors[start+i+1]*=1+.094*hot;
    colors[start+i+2]*=1-.356*hot;
  }
  // A meniscus at the wick and a darker rim where the pool meets the wax.
  const pool=new T.LatheGeometry([[.043,.002],[.039,.0008],[.031,.0003],[.013,.0004],[.006,.001],[0,.0014]]
    .map(([r,d])=>new T.Vector2(r,d)),48);
  const offset=b.buffer(mat.lit).c.length;
  b.part(pool,mat.lit,new T.Color(2.58,1.09,.258),x,y+h-.012,z);
  const liquid=b.buffer(mat.lit).c;
  for(let i=0;i<pool.attributes.uv.count;i++){
    const t=pool.attributes.uv.getY(i);
    const edge=.28+.94*Math.sin(t*Math.PI);
    for(let k=0;k<3;k++)liquid[offset+i*3+k]*=edge;
  }
  wick(b,x,y+h,z,seed);
}

// The braid curls into the hot side of the flame. Its outer threads
// glow just below the burnt end, visible through the unlit centre.
function wick(b,x,y,z,seed){
  const curl=seed%2?-.009:.011,reach=.029+.0027*Math.sin(seed*4);
  const path=new T.CubicBezierCurve3(new T.Vector3(0,-.014,0),
    new T.Vector3(-.18*curl,.01,0),new T.Vector3(curl*.045,reach+.002,.003),
    new T.Vector3(curl,reach,-.48*curl+.002*Math.sin(seed*5)));
  const thread=new T.TubeGeometry(path,32,.00319,14),{uv}=thread.attributes;
  const start=b.buffer(mat.lit).c.length;
  b.part(thread,mat.lit,0x22100b,x,y,z);
  const colors=b.buffer(mat.lit).c;
  for(let i=0;i<uv.count;i++){
    const s=uv.getX(i);
    const twist=Math.cos(TAU*(uv.getY(i)*3+s*6));
    const d=(s-.783)/.135,heat=Math.exp(-d*d)*(1+.24*twist);
    colors[start+i*3]+=1.43*heat;
    colors[start+i*3+1]+=.14*heat*heat;
    colors[start+i*3+2]+=.009*heat;
  }
  const p=path.v3;
  b.oval(x+p.x,y+p.y,z+p.z,.00324,.00324,.00324,0x521909,mat.lit);
}

// Each ring surrounds the luminous gas, including its faint outer edge.
// Approximate the optical path with the chord through each section.
// Keep depth for the study lens, even where the wick shows through.
function lightWicks(parent,time,wicks){
  const contour=Array.from({length:57},(_,i)=>{
    const y=.5-.5*Math.cos(Math.PI*i/56);
    const r=.192*Math.sqrt(1-Math.exp(-10*y))*(1-y)**.777;
    return new T.Vector2(r,y);
  });
  const shape=new T.LatheGeometry(contour,36);
  // The swept tip can leave the undeformed lathe during a gust.
  shape.boundingSphere=new T.Sphere(new T.Vector3(0,.5,0),.65);
  const flame=new T.ShaderMaterial({
    transparent:true,depthWrite:true,premultipliedAlpha:true,
    uniforms:{time},vertexShader:`
      uniform float time;
      varying vec2 radial,sight;
      varying float level,pulse;
      void main(){
        vec3 p=position;
        float h=p.y,id=float(gl_InstanceID);
        radial=p.xz/max(.00001,length(p.xz));
        level=h;
        // A common draught, with faster eddies travelling from foot to
        // tip at slightly different rates. The foot stays on the wick.
        float t=time*(1.+.054*id)+id*3.41;
        float draft=sin(3.17*time-1.3*h+.49*id);
        float wave=sin(7.13*t-4.7*h+.7*sin(2.7*t));
        float ripple=sin(14.3*t-9.6*h+wave);
        pulse=.55*sin(5.3*t-2.7*h)+.3*wave+.15*ripple;
        float lean=h*h;
        p.xz*=1.-.058*pulse+.044*h*ripple;
        p.x+=lean*(.081*draft+.062*wave+.023*ripple)+.019*h*sin(4.6*t-5.1*h);
        p.z+=lean*(.058*sin(4.9*t-2.3*h)+.033*cos(8.4*t-5.*h));
        p.y+=lean*(.083*pulse+.015*draft);
        mat4 mv=modelViewMatrix*instanceMatrix;
        vec4 v=mv*vec4(p,1.);
        sight=(transpose(mat3(mv))*(-v.xyz)).xz;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      varying vec2 radial,sight;
      varying float level,pulse;
      void main(){
        vec2 eye=sight/max(.00001,length(sight));
        float across=dot(radial,vec2(eye.y,-eye.x));
        float side=abs(across);
        float facing=sqrt(max(.0,1.-1.94*side*side));
        float rim=1.-smoothstep(.46,.961,side);
        float tip=smoothstep(.57,1.,level);
        // The film colour pass grades this incandescent layer separately.
        float core=(1.-smoothstep(.037,.655,abs(across+.093*pulse)))*(1.-tip);
        vec3 heat=mix(vec3(1.94,.47,.015),vec3(7.1,5.4,1.53),core*facing);
        float up=smoothstep(.06,.26,level);
        vec3 light=mix(vec3(.39,.157,.136),heat,up);
        // Hot soot surrounds a darker, tapering pocket of fuel vapour.
        // See through the blue reaction zone to the glowing wick.
        float cone=level+.244*side*side+.016*pulse;
        float burn=smoothstep(.189,.349,cone);
        float foot=level-.047*side*side;
        float blue=smoothstep(.011,.098,foot)*(1.-smoothstep(.117,.223,foot));
        float cup=1.-smoothstep(.066,.18,foot);
        float band=blue*mix(.267+.532*cup,1.,smoothstep(.12,.66,side));
        vec3 gold=mix(vec3(2.28,.804,.012),vec3(8.3,7.82,3.16),core*core);
        light=mix(light,gold,.62)*(1.+.108*pulse);
        light*=mix(vec3(1.),vec3(1.,.83,.37),max(smoothstep(.31,.84,side),.54*tip));
        light=mix(vec3(.102,.021,.011),light,burn);
        light+=band*vec3(.055,.31,.96);
        float alpha=rim*smoothstep(.015,.106,level)*(1.-smoothstep(.788,1.,level));
        alpha*=min(1.,.092+.142*blue+.812*band+1.32*burn);
        if(alpha<.015)discard;
        // The lens dims the bookcase behind the desk. Preserve that
        // falloff in the transparent fringe as it takes foreground depth.
        float absorption=.48*smoothstep(.048,.21,level)*smoothstep(.17,.74,side+burn);
        gl_FragColor=vec4(light*alpha,mix(absorption,1.,alpha));
        #include <colorspace_fragment>
      }`
  });
  const lights=new T.InstancedMesh(shape,flame,wicks.length);
  wicks.forEach(([x,y,z,h],k)=>{
    lights.setMatrixAt(k,new T.Matrix4().makeScale(h,h,h).setPosition(x,y-.004,z));
  });
  // Draw after the additive glows so they cannot wash out the blue base.
  lights.renderOrder=1;
  lights.name='desk candlelight';
  parent.add(lights);
}

export function candles(b,parent,time){
  const wicks=[],y=7.451,gold=0xe6ad55;
  for(let j=0;j<3;j++){
    const x=-11.585+.297*j,z=-20.192+(j===1?.08:0);
    mat.art.footshade(b,x,y,z,.436,.371);
    turned(b,x,y,z,[[0,.118],[.012,.137],[.04,.137],[.056,.102],
      [.082,.073],[.118,.041],[.141,.064],[.145,.098],[.164,.108],[.18,.071]],gold,mat.brass);
    const h=.18+j*.074;
    beeswax(b,x,y+.157,z,h,j);
    wicks.push([x,y+.157+h,z,.155+j*.007]);
  }
  const x=-7.974,z=-20.888;
  mat.art.footshade(b,x,y,z,.39);
  const stem=[[0,.128],[.014,.151],[.037,.148],[.048,.116],[.069,.11],[.104,.069],
    [.18,.038],[.217,.043],[.231,.066],[.247,.063],[.269,.035],[.42,.046],
    [.448,.092],[.481,.126],[.495,.135],[.506,.123],[.492,.072]];
  turned(b,x,y,z,stem,0x965327,mat.brass,32);
  for(const [h,r] of [[.039,.147],[.105,.071],[.231,.068],[.413,.057],[.497,.134]]){
    b.cyl(x,y+h,z,r,r,.012,gold,mat.brass,32);
  }
  const top=y+.96;
  beeswax(b,x,y+.49,z,.47,4);
  wicks.push([x,top,z,.191]);
  lightWicks(parent,time,wicks);
  return glow(parent,x,top+.087,z+.022,.87,0xc86621);
}
