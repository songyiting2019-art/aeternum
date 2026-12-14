// Match the builder's grain direction and phase for all six panels.
export const mapBoxes=wood=>shader=>{
  shader.vertexShader='attribute vec4 boxUV;\n'+shader.vertexShader
    .replace('#include <uv_vertex>',`
      #include <uv_vertex>
      vec2 scale=vec2(abs(normal.x)>.8?boxUV.z:boxUV.x,abs(normal.y)>.8?boxUV.z:boxUV.y);
      vec2 siteUV=uv*scale;
      ${wood?'if(scale.x<scale.y)siteUV=vec2(siteUV.y,-siteUV.x);siteUV+=boxUV.w;':''}
      vMapUv=siteUV;
      #ifdef USE_NORMALMAP
        vNormalMapUv=siteUV;
      #endif
    `)
    .replace('faceUV=uv;', 'faceUV=siteUV;')
    .replace('vec4 sitePoint=vec4(position,1.);','vec4 sitePoint=vec4(transformed,1.);');
};
