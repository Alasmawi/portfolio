import { FIELD, FRAG, PAINT, VERT } from './cosmicShader';

const UNIFORMS = ['uRes', 'uScale', 'uTime', 'uScroll', 'uB', 'uK', 'uCard', 'uCardR', 'uRed', 'uFlood', 'uKey', 'uKeyOn', 'uLayer', 'uComets', 'uNav', 'uPtr', 'uIntro', 'uIT', 'uHero', 'uName', 'uFade', 'uGrow', 'uGrowLook', 'uField'];
const FIELD_SCALE = 1 / 3; // field pixels per CSS pixel: the finest noise is ~20px

function program(gl, frag) {
  const sh = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.error('cosmic shader:', gl.getShaderInfoLog(s));
      return null;
    }
    return s;
  };
  const vs = sh(gl.VERTEX_SHADER, VERT);
  const fs = sh(gl.FRAGMENT_SHADER, frag);
  if (!vs || !fs) return null;
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.bindAttribLocation(prog, 0, 'a');
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  const U = {};
  for (const k of UNIFORMS) U[k] = gl.getUniformLocation(prog, k);
  return { prog, U };
}

// One canvas running the cosmic shader, or null where WebGL is missing.
// `cloud`: draw in two passes, the soft field small and the sharp part at full
// size (see cosmicShader). `paint(cssWidth, set)` draws a frame; `set(gl, U)`
// fills the uniforms and is called once per pass.
export function makeGL(canvas, { cloud = false } = {}) {
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
  if (!gl || gl.isContextLost()) return null;
  const main = program(gl, cloud ? PAINT : FRAG);
  const soft = cloud ? program(gl, FIELD) : null;
  if (!main || (cloud && !soft)) return null;
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.clearColor(0, 0, 0, 0);

  let fbo = null;
  let fw = 0;
  let fh = 0;
  if (cloud) {
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
    fbo = gl.createFramebuffer();
  }

  const pass = ({ prog, U }, target, W, H, scale, set) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.viewport(0, 0, W, H);
    gl.useProgram(prog);
    gl.uniform2f(U.uRes, W, H);
    gl.uniform1f(U.uScale, scale);
    set(gl, U);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  const paint = (w, set) => {
    const { width: W, height: H } = canvas;
    if (cloud) {
      const W2 = Math.max(1, Math.round(w * FIELD_SCALE));
      const H2 = Math.max(1, Math.round((W2 * H) / W));
      if (W2 !== fw || H2 !== fh) {
        fw = W2;
        fh = H2;
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, fw, fh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, gl.getParameter(gl.TEXTURE_BINDING_2D), 0);
      }
      pass(soft, fbo, fw, fh, fw / w, set);
    }
    pass(main, null, W, H, W / w, set);
  };
  // Hands the memory back. The canvas cannot draw again.
  const release = () => {
    canvas.width = canvas.height = 1;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
  return { gl, canvas, paint, release };
}
