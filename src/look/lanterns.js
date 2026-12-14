import {T,V,smooth} from '../atelier.js';
import {lightGrid,lightBounds} from '../runtime/light-grid.js';
import {allStops,quayPartner} from '../nightwatch.js';
import {glimmers} from './glimmers.js';
import {flames} from './flames.js';

// One row for position/range, one for radiant colour/ignition and one for
// the hood normal and one for the nearest passing pedestrian. Socket, wet specular, halo and lake read the same row.
// A tile owns a short list of IDs, so overlapping lanterns add smoothly.
const step=2;
export function lampsForTown(shared,uniformLimit=0){
  const sockets=[];
  shared.townLight={value:null};shared.tiles={value:null};shared.tileWidth={value:0};
  shared.movingLight={value:new T.Vector4()};
  shared.sternLight={value:new T.Vector4()};
  function lightAt(b,u,v,w,radius,at=null,kind='standard',intensity=0){
    const p=new V(u,v,w).applyMatrix4(b.basis);
    if(at)p.add(at);
    const face=new V(0,0,1).transformDirection(b.basis);
    const stop=kind==='standard'&&allStops.find(a=>Math.abs(a.lamp-p.x)<.01&&Math.abs((a.lampZ??a.z)-p.z)<.01);
    const index=sockets.length+1;
    const porch=kind==='porch',string=kind==='wire';
    const power=intensity||(porch?9.8:string?4.55:radius*radius*1.152);
    const partner=kind==='standard'&&quayPartner(p);
    sockets.push({index,p,radius,kind,face,stop,partner,power});
    // Batch colours over 1 retain float precision and don't require a
    // material for every switch. Zero is the end-of-list sentinel.
    return new T.Color().setRGB(index,0,0);
  }
  function install(world){
    const stern=sockets.find(s=>s.mobile);
    const local=sockets.filter(s=>!s.mobile),n=sockets.length+1;
    const padding=s=>s.kind==='boat'?.63:0;
    const bounds=lightBounds(local,step,padding);
    const {texture,stride}=lightGrid(local,bounds,padding);
    shared.lightBounds={value:new T.Vector4(bounds.west,bounds.north,bounds.cols,bounds.rows)};
    shared.tiles.value=texture;shared.tileWidth.value=stride;
    const data=new Float32Array(n*16);
    // Load positions from shader constants where they fit. Keep space
    // for the material, shadows and scene lights. Both paths use the same
    // live array, including moving boats and the stern lantern.
    if(n+256<=uniformLimit)shared.lampPositions={value:data.subarray(0,n*4)};
    const table=new T.DataTexture(data,n,4,T.RGBAFormat,T.FloatType);
    shared.townLight.value=table;
    for(const {p,index:i,radius,power,kind,face} of sockets){
      const glass=kind==='porch'||kind==='window';
      const warm=kind==='wire'?.498:kind==='window'?.346:.383;
      data.set([p.x,p.y,p.z,radius],4*i);
      data.set([power,power*warm,power*.087,0],4*(n+i));
      data.set([face.x,face.z,+glass,kind==='porch'?.92:1.28],4*(2*n+i));
    }
    table.needsUpdate=true;
    const radiance=glimmers(world,sockets,shared);
    const fires=flames(shared,sockets.filter(s=>s.bowl));
    fires.name='street fires';
    world.add(fires);
    return (state,t,keeper)=>{
      const night=1-smooth(.47,.974,shared.day.value);
      fires.visible=night>.001;
      if(stern)shared.sternLight.value.set(stern.p.x,stern.p.z,stern.radius,stern.index);
      const hand=shared.movingLight.value;
      if(keeper&&state.phase===1)hand.set(keeper.x,keeper.y,keeper.z,night);
      else hand.w=0;
      let changed=false;
      for(const {index:i,stop,partner,kind,p} of sockets){
        const k=(n+i)*4+3;
        let level=night;
        if(kind==='boat'){
          data.set([p.x,p.y,p.z],4*i);
          if(level>0||shared.fairy.value>.001)changed=true;
        }
        if(kind==='wire')level=shared.fairy.value*(.23+night*.81);
        else if(kind==='window')level*=.76+shared.fairy.value*.24;
        else if(stop||partner){
          const age=state.evening-(stop||partner).ignite-(partner?.209:0);
          if(state.phase===1)level*=smooth(-.069,.25,age)*(1+.54*Math.exp(-Math.max(age,0)*2.6));
        }else if(state.phase===1&&kind!=='porch'){
          // The market on the far side opens earlier in the evening.
          const delay=.007*Math.abs(p.x+40)+.012*Math.abs(p.z-56);
          level*=.75+.25*smooth(delay,delay+.91,state.evening);
        }
        // Soft local occlusion below a lamp. The closest passer-by is a
        // short vertical capsule, only evaluated on nearby receivers.
        const occlusion=(n*3+i)*4;
        let closest=null,d2=17.64;
        if(level>.01&&p.y<23)for(const walker of shared.walkers.value){
          const d=p.distanceToSquared(walker.position);
          if(d<d2){d2=d;closest=walker;}
        }
        if(closest){
          const q=closest.position;
          if(data[occlusion]!==Math.fround(q.x)||data[occlusion+2]!==Math.fround(q.z)||!data[occlusion+3]){
            data.set([q.x,q.y,q.z,closest.scale.y],occlusion);changed=true;
          }
        }else if(data[occlusion+3]){
          data[occlusion+3]=0;changed=true;
        }
        // A soft pulse on the ironwork, cobbles and water follows the
        // rising flame. Keep the ignition clock and the other lights steady.
        if(stop&&level>0){
          const beat=6.7*shared.windTime.value+i*4.73;
          level*=1+.036*Math.sin(beat)+.017*Math.sin(beat*2.17);
        }
        level=Math.round(level*2048)/2048;
        if(data[k]!==level){changed=true;data[k]=level;}
      }
      if(changed)table.needsUpdate=true;
      radiance(night,shared.fairy.value);
    };
  }
  return {lightAt,lights:install,sockets};
}

export const lightField=count=>`
uniform highp usampler2D tiles;
uniform vec4 lightBounds;
uniform sampler2D townLight;
uniform vec4 movingLight,sternLight;
${count?`uniform highp vec4 lampPositions[${count}];`:''}
vec4 lampPosition(int id){
  return ${count?'lampPositions[id]':'texelFetch(townLight,ivec2(id,0),0)'};
}
`;

// Both loops integrate exactly the same direct-light contribution. Keep
// moving lights out of the per-tile loop so its fetch pattern is fixed.
const illuminate=`
      vec3 L=src.xyz-world;
      float d2=dot(L,L);
      if(d2>src.w*src.w||dot(normalW,L)<=0.)continue;
      if(id>0){
        flux=texelFetch(townLight,ivec2(id,1),0);
        if(flux.a<.001)continue;
        cap=texelFetch(townLight,ivec2(id,2),0);
      }
      float inv=inversesqrt(max(d2,.0001));
      float hood=cap.z==0.?.131+.87*smoothstep(-.266,.815,L.y*inv):
        smoothstep(-.48,-.22,-dot(L.xz,cap.xy))*(.48+.52*smoothstep(.02,.58,L.y*inv));
      if(hood==0.)continue;
      float fall=1.-pow2(d2/(src.w*src.w));
      #ifdef CATCH_SHADOW
        if(id>0&&L.y>0.&&walkerWeight>0.){
          vec4 walker=texelFetch(townLight,ivec2(id,3),0);
          if(walker.w>.0&&world.y<walker.y+2.21*walker.w){
            vec2 offset=walker.xz-world.xz;
            float travel=clamp(dot(offset,L.xz)/max(.001,dot(L.xz,L.xz)),.0,1.);
            float y=(world.y+L.y*travel-walker.y)/walker.w;
            float radius=length(offset-travel*L.xz)/walker.w;
            float head=max(0.,y-1.59),foot=max(0.,.134-y);
            float clearance=length(vec2(radius,foot+head));
            float soft=.063+.316*travel;
            float shadow=1.-smoothstep(.172-soft,.236+soft,clearance);
            hood*=1.-.881*shadow*(1.-smoothstep(.3,.91,travel));
          }
        }
      #endif
      directLight.direction=mat3(viewMatrix)*(L*inv);
      directLight.visible=true;
      directLight.color=flux.rgb*(flux.w*hood*fall*fall/(cap.w+d2));
      RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
`;

// Insert after Three's light setup, where the physical BRDF and perturbed
// normal are available. The moving taper and the stern lantern are not
// tied to static tiles. In particular the stern can leave the town grid.
// The grid is immutable once installed. Use a constant loop range in GLSL,
// derived from its actual occupancy. A variable lower/upper bound penalizes
// even fragments that take the daylight branch on Metal.
export const illuminateStreet=stride=>`
  ivec2 tile=ivec2(floor((world.xz-lightBounds.xy)/${step}.));
  bool inTown=all(greaterThanEqual(tile,ivec2(0)))&&all(lessThan(tile,ivec2(lightBounds.zw)));
  bool byStern=all(lessThan(abs(world.xz-sternLight.xy),vec2(sternLight.z)));
  if((day<.991||fairy>.005)&&(inTown||byStern)){
    vec3 normalW=geometryNormal*mat3(viewMatrix);
    for(int j=-2;j<0;j++){
      vec4 src,flux,cap;
      int id=0;
      if(j==-2){
        if(!byStern)continue;
        id=int(sternLight.w);
        src=lampPosition(id);
      }else{
        if(movingLight.a<.001||any(greaterThan(abs(movingLight.xyz-world),vec3(3.8))))continue;
        src=vec4(movingLight.xyz,3.8);
        flux=vec4(11.8,4.16,.73,movingLight.a);
        cap=vec4(0.,0.,0.,.09);
      }
      ${illuminate}
    }
    if(inTown)for(int j=0;j<${stride};j++){
      int id=int(texelFetch(tiles,ivec2(tile.x*${stride}+j,tile.y),0).r);
      if(id==0)break;
      vec4 src=lampPosition(id),flux,cap;
      ${illuminate}
    }
  }
`;
