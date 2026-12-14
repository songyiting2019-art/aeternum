// Three's compile() schedules GPU linking. WebGL's first uniform/attribute
// lookup can still wait for the entire command queue when the program first
// becomes visible. Resolve these bindings before the animation clock starts.
export function* bindPrograms(renderer){
  for(const program of renderer.info.programs){
    program.getUniforms();
    program.getAttributes();
    yield;
  }
}
