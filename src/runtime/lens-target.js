import * as T from '../../vendor/three.module.min.js';

export function lensTarget(renderer,main){
  // A full-size lens and the main eye render in sequence. Keep only
  // the resolved lens colour + depth while the main eye reuses its MSAA.
  const share=T.REVISION==='170'&&!renderer.extensions.has('WEBGL_multisampled_render_to_texture');
  function lensSize(target,w,h,full){
    const samples=full&&share?0:4;
    if(target.samples!==samples){
      if(target.width===w&&target.height===h)target.dispose();
      target.samples=samples;
    }
    target.setSize(w,h);
  }
  function lens(target,scene,eye){
    if(target.samples){
      renderer.setRenderTarget(target);
      renderer.render(scene,eye);
      renderer.setRenderTarget(null);
      return;
    }
    main.setSize(target.width,target.height);
    renderer.setRenderTarget(main);
    renderer.render(scene,eye);
    renderer.setRenderTarget(null);
    renderer.setRenderTarget(target);
    const gl=renderer.getContext(),{width:w,height:h}=target;
    // Three r170 resolves the multisample target at the end of render.
    // Use its state cache for the read binding as well as the draw binding.
    const src=renderer.properties.get(main).__webglFramebuffer;
    if(!src)throw Error('Missing resolved framebuffer');
    renderer.state.bindFramebuffer(gl.READ_FRAMEBUFFER,src);
    gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT,gl.NEAREST);
    renderer.state.bindFramebuffer(gl.READ_FRAMEBUFFER,null);
    renderer.setRenderTarget(null);
  }
  return {lensSize,lens};
}
