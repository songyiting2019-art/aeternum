// Local replacement for the dry masonry on the bridge. The virtual eye
// looks into a true plane mirror, clipped to the incline of the flagstones.
export const wetUniforms=`
uniform sampler2D puddle;
uniform mat4 wetProjection;
uniform vec4 wetPlane;
uniform float pondStrength,rippleTime;
`;
export const bridgeGlaze=`
float rainSeed(vec2 x) {
    vec3 p=fract(x.xyx*.1031);
    p+=dot(p,p.yzx+33.33);
    return fract((p.x+p.y)*p.z);
}
float gravel(vec2 p) {
    vec2 g=floor(p),u=fract(p);
    u=u*u*(3.-2.*u);
    return mix(mix(rainSeed(g),rainSeed(g+vec2(1.,0.)),u.x),
               mix(rainSeed(g+vec2(0.,1.)),rainSeed(g+1.),u.x),u.y);
}
vec3 wavesAt(vec2 pos,float time,float scale,float rate) {
    vec2 uv=pos*scale,cell=floor(uv);
    float a=rainSeed(cell);
    float life=fract(a+time*rate);
    vec2 centre=.23+.54*vec2(rainSeed(cell+17.9),rainSeed(cell+52.1));
    vec2 d=fract(uv)-centre;
    float r=length(d);
    float delta=(r-.274*sqrt(life))*78.;
    float fade=smoothstep(.0,.062,life)*(1.-life)*(1.-smoothstep(.226,.28,r));
    float ripple=cos(delta)*exp(-abs(delta)*.37)*fade;
    return vec3(ripple*d/max(.001,r),ripple);
}
// The long, low-frequency tail of each actual parapet lantern under
// anisotropic ripples. Preserve the sharp head in the reflected photograph.
float glint(vec3 p,vec3 lamp,vec3 ray,vec2 rough) {
    vec3 l=lamp-p;
    float dist=max(length(l),.001);l/=dist;
    vec2 fall=vec2(ray.x-l.x,ray.y-l.y)+rough;
    fall*=vec2(1./(.019+.11/dist),1./(.094+.22/dist));
    return exp(-dot(fall,fall))*smoothstep(.01,.28,l.z*ray.z)/(1.+.024*dist);
}
bool onBridge(vec3 p,vec3 up){
    float level=12.27+.12*clamp(-p.z,0.,24.);
    return p.z<=1.&&p.z>=-31.15&&abs(p.x+40.)<6.5&&up.y>.8&&abs(level-p.y)<=.07;
}
vec3 rainGlaze(vec3 stone,vec3 p,vec3 up,vec3 n,float daylight) {
    if(pondStrength<.001||!onBridge(p,up))return stone;
    vec3 toP=p-cameraPosition;
    float dist=length(toP);
    vec3 eye=toP/dist;
    vec3 plane=normalize(vec3(0.,1.,.12*step(-24.,p.z)));
    vec3 witness=reflect(eye,plane);
    float grazing=1.+min(dot(eye,plane),0.);
    vec2 uv=p.xz;
    vec2 grit=vec2(gravel(uv*vec2(23.,59.)),gravel(uv*vec2(17.,47.)+11.))-.5;
    float density=gravel(uv*vec2(2.6,3.4))+.32*gravel(uv*12.7)+.194*grit.y;
    float pool=smoothstep(.43,.816,density);
    vec3 splash=wavesAt(uv+1.47,rippleTime,1.8,1.463)+wavesAt(uv-2.85,rippleTime,2.8,2.04)*.81;
    splash*=1.-smoothstep(3.,9.5,dist);
    vec2 relief=(n-(mat3(viewMatrix)*plane)).xy;
    vec2 scuff=relief*(.27-.21*pool)+grit*vec2(.013,.06);
    vec2 slopes=scuff+splash.xy*.09;
    float shine=0.;
    float glow=1.-smoothstep(.47,.974,daylight);
    if(glow>.001)for(int i=0;i<6;i++){
        float v=float(i),z=i==5?-29.86:-v*6.;
        float y=i==5?16.981:14.71+.72*v;
        float side=i==5?2.84:2.335;
        shine+=glint(p,vec3(-40.-side,y,z),witness,slopes);
        shine+=glint(p,vec3(-40.+side,y,z),witness,slopes);
    }
    vec4 projected=wetProjection*vec4(p-dot(wetPlane,vec4(p,1.))*wetPlane.xyz,1.);
    vec2 st=projected.xy/max(.02,projected.w)*.5+.5;
    vec2 margins=min(st,1.-st);
    float fov=smoothstep(0.,.047,min(margins.x,margins.y));
    fov*=1.-smoothstep(.09,.53,abs(dot(wetPlane,vec4(p,1.))));
    vec2 refractUV=st+slopes*vec2(.255,.359);
    float lod=1.42+2.*(1.-pool)+.094*dist;
    vec3 reflected=textureLod(puddle,clamp(refractUV,.002,.998),lod).rgb;
    vec3 raw=stone*mix(vec3(.59,.67,.77),vec3(.204,.376,.73),glow);
    vec3 sky=vec3(.031,.054,.097);
    float smoothness=.35+.56*pool;
    vec3 cloud=mix(sky,reflected*vec3(.6,.75,.96),.82*fov);
    vec3 wet=mix(raw,cloud,smoothness*(.26+.78*pow(grazing,3.)));
    wet+=vec3(.65,.77,1.)*(.23*max(splash.z,0.)+.014)*smoothness;
    wet+=vec3(1.,.477,.123)*glow*shine*(.28+.97*pool)*(.92+grit.x);
    return mix(stone,wet,smoothstep(.06,.82,pondStrength));
}
`;
