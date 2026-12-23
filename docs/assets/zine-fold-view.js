/* Draws ZineFold poses with WebGL2. No library. One canvas, one sheet, one soft shadow on the floor. */
(function (root) {
  "use strict";
  const Z = root.ZineFold;
  const SHEET_VS = `#version 300 es
in vec3 pos; in vec3 nor; in vec2 uv; uniform mat4 vp; uniform float side; out vec2 v; out vec3 n; out vec3 w;
void main(){ vec3 p = pos + nor*0.0022; v=uv; n=nor*side; w=p; gl_Position=vp*vec4(p,1.0); }`;
  const SHEET_FS = `#version 300 es
precision highp float; in vec2 v; in vec3 n; in vec3 w; uniform sampler2D art; uniform float side; uniform vec3 back; uniform vec3 light;
uniform vec4 marks; uniform vec3 cutInk; uniform float H; out vec4 o;
/* marks: crease strength long, half, quarter; cut progress (below 0 hides the guide) */
float line(float d, float wd){ float f=fwidth(d); return 1.0-smoothstep(wd, wd+f*1.5, abs(d)); }
void main(){
  vec3 c = side>0.0 ? texture(art, v).rgb : back;
  float x=v.x*4.0, y=(1.0-v.y)*2.0*H;
  float cr = max(line(y-H,0.003)*marks.x, max(line(x-2.0,0.003)*marks.y, max(line(x-1.0,0.003),line(x-3.0,0.003))*marks.z));
  c = mix(c, c*0.72, cr);
  if(marks.w>=0.0){ float in2=step(1.0,x)*step(x,3.0); float reach=abs(x-2.0);
    float dash=step(0.5, fract(x*12.0)); float done=step(1.0-marks.w, 1.0-reach)*step(0.001,marks.w);
    c = mix(c, cutInk, line(y-H, 0.008)*in2*max(dash,done)); }
  float l = 0.87 + 0.15*max(dot(normalize(n), light),0.0) - 0.10*max(-dot(normalize(n), light),0.0);
  o = vec4(min(c*l,1.0),1.0); }`;
  const FLAT_VS = `#version 300 es
in vec3 pos; uniform mat4 vp; void main(){ gl_Position=vp*vec4(pos,1.0); }`;
  const FLAT_FS = `#version 300 es
precision mediump float; out vec4 o; void main(){ o=vec4(1.0); }`;
  const FLOOR_VS = `#version 300 es
in vec2 pos; uniform mat4 vp; uniform vec4 area; uniform float y; out vec2 v; void main(){ v=pos; gl_Position=vp*vec4(mix(area.x,area.z,pos.x), y, mix(area.y,area.w,pos.y),1.0); }`;
  const FLOOR_FS = `#version 300 es
precision highp float; in vec2 v; uniform sampler2D sh; uniform vec4 ink; out vec4 o;
void main(){ float s=0.0, t=0.0; for(int i=0;i<80;i++){ float r=sqrt((float(i)+0.5)/80.0), a=float(i)*2.39996; vec2 d=vec2(cos(a),sin(a))*r*0.045; float k=1.0-r*0.6; s+=texture(sh,v+d).r*k; t+=k; } o=vec4(ink.rgb, ink.a*s/t); }`;

  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
  const persp = (fov, asp, n, f) => { const t = 1 / Math.tan(fov / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); };
  const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function look(eye, at) {
    const z = norm([eye[0] - at[0], eye[1] - at[1], eye[2] - at[2]]), x = norm(cross([0, 1, 0], z)), y = cross(z, x);
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
  }
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

  /* Where the camera goes for each step: turn (yaw), height (pitch), look-at point, half-width that must fit. */
  const SHOTS = {
    start: [0.0, 0.10, [2, 1, 0], 2.45, 1.2], long: [-0.42, 0.34, [2, 1, 0], 2.7, 1.3], half: [-0.40, 0.30, [1.7, 1, -0.1], 2.5, 1.2],
    quarter: [-0.40, 0.30, [1.45, 1, -0.2], 2.0, 1.25], cut: [-0.16, 0.18, [1, 1, 0], 1.7, 1.3], refold: [-0.36, 0.32, [2, 0.9, 0], 2.6, 1.3],
    push: [-0.30, 0.72, [2, 0.5, 0], 2.35, 1.35], wrap: [-0.34, 0.60, [2, 0.5, 0], 2.1, 1.3], read: [-0.18, 0.36, [2, 0.5, 0.1], 1.45, 0.85],
  };
  const FOV = 0.46;

  class View {
    constructor(canvas, opt) {
      const gl = canvas.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: !!opt.keep });
      if (!gl) throw new Error("webgl2");
      this.gl = gl; this.canvas = canvas; this.H = opt.H; this.opt = opt; this.yaw = 0; this.pitch = 0;
      this.sheet = this.program(SHEET_VS, SHEET_FS); this.flat = this.program(FLAT_VS, FLAT_FS); this.floor = this.program(FLOOR_VS, FLOOR_FS);
      this.vbo = gl.createBuffer(); this.fvbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.fvbo); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]), gl.STATIC_DRAW);
      this.tex = gl.createTexture(); this.setArt(opt.art);
      this.shTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.shTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      this.fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.shTex, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    program(vs, fs) {
      const gl = this.gl, p = gl.createProgram();
      for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
      gl.linkProgram(p); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
      return { p, u, a: (n) => gl.getAttribLocation(p, n) };
    }
    setArt(c) {
      const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      const e = gl.getExtension("EXT_texture_filter_anisotropic"); if (e) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    }
    /* step index, t 0..1. The camera glides from the previous step's shot during the first part of the step. */
    draw(step, t) {
      const gl = this.gl, H = this.H, st = Z.stateAt(step, t), pose = Z.pose(st, H), W = this.canvas.width, Hc = this.canvas.height, asp = W / Hc;
      const A = SHOTS[Z.STEPS[Math.max(0, step - 1)].id], B = SHOTS[Z.STEPS[step].id], k = step === 0 ? 1 : Z.ease(Math.min(1, t / 0.35)), m = (a, b) => a + (b - a) * k;
      const yaw = m(A[0], B[0]) + this.yaw, pitch = Math.min(1.45, Math.max(-0.2, m(A[1], B[1]) + this.pitch));
      const at = A[2].map((v, i) => m(v, B[2][i]) * (i === 1 ? H : 1)), halfW = m(A[3], B[3]), halfH = m(A[4], B[4]) * H;
      const dist = Math.max(halfH / Math.tan(FOV / 2), halfW / (Math.tan(FOV / 2) * asp)) * (this.opt.zoom || 1);
      const eye = [at[0] + dist * Math.sin(yaw) * Math.cos(pitch), at[1] + dist * Math.sin(pitch), at[2] + dist * Math.cos(yaw) * Math.cos(pitch)];
      const vp = mul(persp(FOV, asp, dist * 0.2, dist * 4), look(eye, at)), light = norm([-0.45, 0.75, 0.62]);
      const data = [], sh = [], floorY = -0.03; let bx = [1e9, 1e9, -1e9, -1e9];
      for (const c of Z.CELLS) {
        const q = pose[c], n = norm(cross(q[1].map((v, i) => v - q[0][i]), q[3].map((v, i) => v - q[0][i]))), col = +c[1] - 1, top = c[0] === "t";
        const uv = [[col / 4, top ? 0.5 : 1], [(col + 1) / 4, top ? 0.5 : 1], [(col + 1) / 4, top ? 0 : 0.5], [col / 4, top ? 0 : 0.5]];
        for (const i of [0, 1, 2, 0, 2, 3]) {
          data.push(...q[i], ...n, ...uv[i]);
          const d = q[i][1] - floorY, X = q[i][0] + d * 0.16, Zz = q[i][2] - d * 0.30; sh.push(X, 0, Zz);
          bx = [Math.min(bx[0], X), Math.min(bx[1], Zz), Math.max(bx[2], X), Math.max(bx[3], Zz)];
        }
      }
      bx = [bx[0] - 0.6, bx[1] - 0.6, bx[2] + 0.6, bx[3] + 0.6];
      gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.viewport(0, 0, 256, 256); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(this.flat.p); gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(sh), gl.DYNAMIC_DRAW);
      let a = this.flat.a("pos"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 3, gl.FLOAT, false, 0, 0);
      /* A thin sheet seen edge-on casts almost no area, so widen it with a few small offsets. */
      const sx = 2 / (bx[2] - bx[0]), sz = 2 / (bx[3] - bx[1]);
      for (let i = 0; i < 8; i++) { const w = 0.05, ox = Math.cos(i * 0.785) * w, oz = Math.sin(i * 0.785) * w;
        gl.uniformMatrix4fv(this.flat.u.vp, false, new Float32Array([sx, 0, 0, 0, 0, 0, 0, 0, 0, sz, 0, 0, -1 - (bx[0] - ox) * sx, -1 - (bx[1] - oz) * sz, 0, 1])); gl.drawArrays(gl.TRIANGLES, 0, 48); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, Hc); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(this.floor.p); gl.bindBuffer(gl.ARRAY_BUFFER, this.fvbo); a = this.floor.a("pos"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      gl.bindTexture(gl.TEXTURE_2D, this.shTex); gl.uniformMatrix4fv(this.floor.u.vp, false, vp); gl.uniform4f(this.floor.u.area, ...bx); gl.uniform1f(this.floor.u.y, floorY);
      gl.uniform4f(this.floor.u.ink, ...rgb(this.opt.shadow || "#000000"), this.opt.shadowAlpha == null ? 0.3 : this.opt.shadowAlpha); if (pitch > 0) gl.drawArrays(gl.TRIANGLES, 0, 6);
      gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
      const S = this.sheet; gl.useProgram(S.p); gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW);
      for (const [n, s, o] of [["pos", 3, 0], ["nor", 3, 12], ["uv", 2, 24]]) { a = S.a(n); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, s, gl.FLOAT, false, 32, o); }
      gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.uniformMatrix4fv(S.u.vp, false, vp); gl.uniform3f(S.u.light, ...light); gl.uniform1f(S.u.H, H);
      gl.uniform3f(S.u.back, ...rgb(this.opt.back || "#fbfaf7")); gl.uniform3f(S.u.cutInk, ...rgb(this.opt.cut || "#d0021b"));
      const id = Z.STEPS[step].id, past = (s) => step > Z.STEPS.findIndex((x) => x.id === s) ? 1 : 0;
      gl.uniform4f(S.u.marks, Math.max(past("long"), id === "long" && t > 0.33 ? 1 : 0), Math.max(past("half"), id === "half" ? t : 0), Math.max(past("quarter"), id === "quarter" && t > 0.33 ? 1 : 0), id === "cut" ? st.cut : id === "refold" ? (t < 0.5 ? 1 : 1) : -1);
      for (const side of [1, -1]) { gl.cullFace(side > 0 ? gl.BACK : gl.FRONT); gl.uniform1f(S.u.side, side); gl.drawArrays(gl.TRIANGLES, 0, 48); }
    }
  }
  root.ZineView = View;
})(window);
