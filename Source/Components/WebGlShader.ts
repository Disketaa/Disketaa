type LinkedShader = {
  program: WebGLProgram;
  uniforms: Map<string, WebGLUniformLocation | null>;
};

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS) as boolean) return shader;
  gl.deleteShader(shader);
  return null;
}

function allocateProgram(gl: WebGL2RenderingContext): WebGLProgram | null {
  return gl.createProgram();
}

export function linkWebGlShader(
  gl: WebGL2RenderingContext,
  vertexSource: string,
  fragmentSource: string,
): LinkedShader | null {
  const vertex = compile(gl, gl.VERTEX_SHADER, vertexSource);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentSource);
  const program = allocateProgram(gl);
  if (!vertex || !fragment || !program) {
    if (vertex) gl.deleteShader(vertex);
    if (fragment) gl.deleteShader(fragment);
    if (program) gl.deleteProgram(program);
    return null;
  }
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!(gl.getProgramParameter(program, gl.LINK_STATUS) as boolean)) {
    gl.deleteProgram(program);
    return null;
  }
  const uniforms = new Map<string, WebGLUniformLocation | null>();
  const total = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) as number;
  for (let i = 0; i < total; i += 1) {
    const info = gl.getActiveUniform(program, i);
    if (info) {
      uniforms.set(info.name.replace(/\[0\]$/, ''), gl.getUniformLocation(program, info.name));
    }
  }
  return { program, uniforms };
}
