// Den grå verden og alt, der tegner den. Alle mål er i meter. Stregerne på kasserne er en meter fra hinanden.
const HOEJ = 1.85; // Anders' højde

// ---------- Kasserne: [midte x, midte z, bredde, dybde, højde, bund] ----------
const KASSER = [
  // mure hele vejen rundt
  [0, -20.5, 42, 1, 4], [0, 20.5, 42, 1, 4], [-20.5, 0, 1, 40, 4], [20.5, 0, 1, 40, 4],
  // trappe op til en platform, en smal bro og en platform mere
  ...Array.from({ length: 10 }, (_, i) => [6 + i * 0.35, -8, 0.35, 3, 0.2 * (i + 1)]),
  [11.3, -8, 3.9, 5, 2], [11.3, -1.75, 0.6, 7.5, 0.25, 1.75], [11.3, 4, 4, 4, 2],
  // kasser i forskellige højder
  [4, 5, 1.2, 1.2, 0.5], [6, 6.5, 1.4, 1.4, 1], [8, 5, 1.2, 1.2, 1.5], [3, 9, 2.4, 1, 0.8], [-2, 12, 1, 1, 1],
  // spring fra klods til klods
  [-6, 14, 2, 2, 0.8], [-9.5, 14, 1.6, 1.6, 1.2], [-13, 14, 1.6, 1.6, 1.7], [-16.5, 13, 2.4, 2.4, 2.2], [-16.5, 8.5, 1.6, 1.6, 1.4],
  // lav tunnel, man skal dukke sig i
  [-8, -5, 5, 0.6, 1.45], [-8, -2.6, 5, 0.6, 1.45], [-8, -3.8, 5, 3, 0.4, 1.45],
  // søjler at løbe slalom imellem
  ...[0, 1, 2, 3].map(i => [-14 + i * 3, -13 + (i % 2) * 1.5, 0.8, 0.8, 3.4]),
].map(([x, z, b, d, h, y = 0]) => ({ x0: x - b / 2, x1: x + b / 2, z0: z - d / 2, z1: z + d / 2, y0: y, y1: y + h }));

// ---------- Sammenstød ----------
const RAD = 0.26, KANT = 1e-4;
const ramt = (x, y, z, h) => KASSER.find(k => x > k.x0 - RAD && x < k.x1 + RAD && z > k.z0 - RAD && z < k.z1 + RAD && y < k.y1 - KANT && y + h > k.y0 + KANT);
// Højden af det, man står på eller falder ned på
const gulv = (x, y, z) => KASSER.reduce((m, k) => x > k.x0 - RAD && x < k.x1 + RAD && z > k.z0 - RAD && z < k.z1 + RAD && k.y1 <= y + KANT ? Math.max(m, k.y1) : m, 0);
const iKasse = (x, y, z, r) => y < r || KASSER.some(k => x > k.x0 - r && x < k.x1 + r && z > k.z0 - r && z < k.z1 + r && y > k.y0 - r && y < k.y1 + r);

// ---------- Regning med 4x4-tabeller ----------
const nrm = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); }, kryds = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], prik = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const gange = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
const kig = (e, t) => { const z = nrm(e.map((v, i) => v - t[i])), x = nrm(kryds([0, 1, 0], z)), y = kryds(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -prik(x, e), -prik(y, e), -prik(z, e), 1]; };
const linse = (fov, as, n, f) => { const k = 1 / Math.tan(fov / 2); return [k / as, 0, 0, 0, 0, k, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; };
const flad = (r, n, f) => [1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, 2 / (n - f), 0, 0, 0, (f + n) / (n - f), 1];

class Verden {
  constructor(canvas, M) {
    const gl = this.gl = canvas.getContext('webgl2', { antialias: true, alpha: false }); if (!gl) throw Error('Ingen WebGL2');
    this.M = M; this.canvas = canvas; this.klar = false; this.SOL = nrm([0.45, 0.85, 0.35]);
    const lys = `precision highp float; precision highp sampler2DShadow; uniform sampler2DShadow S; uniform mat4 L; uniform vec3 E, SOL; const vec3 HIMMEL = vec3(.5, .52, .56);
      float skygge(vec3 q, vec3 n) { vec4 a = L * vec4(q + n * .03, 1.); vec3 s = a.xyz * .5 + .5; if (s.x < .01 || s.y < .01 || s.x > .99 || s.y > .99) return 1.; float o = 0.;
        for (int i = -1; i < 2; i++) for (int j = -1; j < 2; j++) o += texture(S, vec3(s.xy + vec2(i, j) / 2048., s.z - .0012)); return o / 9.; }
      vec3 taage(vec3 c, vec3 q) { return mix(c, HIMMEL, smoothstep(14., 48., length(E - q)) * .75); }`;
    const fig = `#version 300 es
      layout(location=0) in vec3 p; layout(location=1) in vec3 nr; layout(location=2) in vec2 uv; layout(location=3) in vec4 j; layout(location=4) in vec4 w; uniform vec4 B[${M.navne.length * 3}]; uniform mat4 V; uniform vec4 T; out vec2 u; out vec3 n; out vec3 q;
      void main() { vec4 a = vec4(0.), b = vec4(0.), c = vec4(0.); for (int k = 0; k < 4; k++) { int i = int(j[k] + .5) * 3; a += B[i] * w[k]; b += B[i + 1] * w[k]; c += B[i + 2] * w[k]; }
        vec4 v = vec4(p * ${(32767 / 32000).toFixed(6)}, 1.); q = vec3(dot(a, v), dot(b, v), dot(c, v)) * T.w + T.xyz; n = vec3(dot(a.xyz, nr), dot(b.xyz, nr), dot(c.xyz, nr)); u = uv; gl_Position = V * vec4(q, 1.); }`;
    const kas = `#version 300 es
      layout(location=0) in vec3 p; layout(location=1) in vec3 nr; uniform mat4 V; out vec3 n; out vec3 q; void main() { q = p; n = nr; gl_Position = V * vec4(p, 1.); }`;
    this.pF = this.program(fig, `#version 300 es
      ${lys} uniform sampler2D T0; in vec2 u; in vec3 n; in vec3 q; out vec4 ud;
      void main() { vec3 N = normalize(n), D = normalize(E - q), a = pow(texture(T0, u).rgb, vec3(2.2)); float s = .5 + .5 * N.y, k = max(0., dot(N, SOL)) * skygge(q, N), r = pow(1. - max(0., dot(N, D)), 3.);
        vec3 c = a * (vec3(2.1, 1.95, 1.75) * k + mix(vec3(.32, .31, .3), vec3(.72, .74, .8), s)) + vec3(.4, .43, .5) * r * (.04 + .1 * s); ud = vec4(pow(taage(c / (1. + c * .25), q), vec3(1. / 2.2)), 1.); }`);
    this.pK = this.program(kas, `#version 300 es
      ${lys} uniform vec4 F; in vec3 n; in vec3 q; out vec4 ud;
      float streg(vec2 g, float b) { vec2 f = fwidth(g), d = abs(fract(g - .5) - .5) / max(f, vec2(1e-4)); return (1. - min(min(d.x, d.y) / b, 1.)) * clamp(1.4 - max(f.x, f.y) * 3., 0., 1.); }
      void main() { vec3 N = normalize(n), A = abs(N); vec2 g = A.y > .5 ? q.xz : A.x > .5 ? q.zy : q.xy; bool bund = q.y < .001;
        vec3 a = bund ? vec3(.2) : A.y > .5 ? vec3(.34) : vec3(.27); a *= 1. + .5 * streg(g, 1.2);
        float s = .5 + .5 * N.y, k = max(0., dot(N, SOL)) * skygge(q, N);
        if (A.y > .5 && q.y < F.y + .05) { float h = F.y - q.y; a *= 1. - .5 * exp(-dot(q.xz - F.xz, q.xz - F.xz) * 7.) / (1. + h * 1.5); }
        if (!bund && A.y < .5) a *= .75 + .25 * smoothstep(0., .5, q.y);
        vec3 c = a * (vec3(1.75, 1.66, 1.5) * k + mix(vec3(.4), vec3(.62, .65, .72), s)); ud = vec4(pow(taage(c, q), vec3(1. / 2.2)), 1.); }`);
    this.sF = this.program(fig, '#version 300 es\nprecision highp float; void main() {}'); this.sK = this.program(kas, '#version 300 es\nprecision highp float; void main() {}');
    // Anders
    this.vF = gl.createVertexArray(); gl.bindVertexArray(this.vF); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, bytes(M.v), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, bytes(M.i), gl.STATIC_DRAW);
    [[3, gl.SHORT, true, 0], [3, gl.BYTE, true, 8], [2, gl.UNSIGNED_SHORT, true, 12], [4, gl.UNSIGNED_BYTE, false, 16], [4, gl.UNSIGNED_BYTE, true, 20]].forEach(([size, type, norm, off], l) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, type, norm, 24, off); });
    // Kasserne og gulvet
    const V = [], flade = (o, a, b) => { const n = nrm(kryds(a, b)), p = (s, t) => o.map((v, i) => v + a[i] * s + b[i] * t); for (const q of [p(0, 0), p(1, 0), p(1, 1), p(0, 0), p(1, 1), p(0, 1)]) V.push(...q, ...n); };
    flade([-60, 0, 60], [120, 0, 0], [0, 0, -120]);
    for (const { x0, x1, y0, y1, z0, z1 } of KASSER) {
      const x = x1 - x0, y = y1 - y0, z = z1 - z0;
      flade([x0, y1, z1], [x, 0, 0], [0, 0, -z]); flade([x0, y0, z1], [x, 0, 0], [0, y, 0]); flade([x1, y0, z0], [-x, 0, 0], [0, y, 0]); flade([x1, y0, z1], [0, 0, -z], [0, y, 0]); flade([x0, y0, z0], [0, 0, z], [0, y, 0]);
      if (y0 > 0) flade([x0, y0, z0], [x, 0, 0], [0, 0, z]);
    }
    this.nK = V.length / 6; this.vK = gl.createVertexArray(); gl.bindVertexArray(this.vK); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW);
    for (const l of [0, 1]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 24, l * 12); }
    gl.bindVertexArray(null);
    // Skyggekortet: hvad solen kan se
    this.kort = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.kort); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 2048, 2048);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.kort, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const im = new Image(); im.onload = () => { gl.activeTexture(gl.TEXTURE0); this.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); this.klar = true; }; im.src = 'data:image/jpeg;base64,' + M.t;
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); this.B = new Float32Array(M.navne.length * 12);
  }
  program(v, f) {
    const gl = this.gl, p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[n] = gl.getUniformLocation(p, n); }
    return { p, u };
  }
  // S: { R, p } fra js/figur3d.js, pos: fødderne i verden, retning: vinklen, han kigger i
  stil(S, pos, retning) {
    const { M, B } = this, D = [], P = [], v = (a, b) => a.map((q, i) => q - b[i]), plus = (a, b) => a.map((q, i) => q + b[i]), y = Q.ax(0, 1, 0, -retning);
    M.navne.forEach((_, i) => { const f = M.far[i]; if (f < 0) { D[i] = Q.mul(y, S.R[i]); P[i] = Q.rot(y, plus(M.led[i], S.p)); } else { D[i] = Q.mul(D[f], S.R[i]); P[i] = plus(P[f], Q.rot(D[f], v(M.led[i], M.led[f]))); } });
    D.forEach((q, i) => { const X = Q.rot(q, [1, 0, 0]), Y = Q.rot(q, [0, 1, 0]), Z = Q.rot(q, [0, 0, 1]), o = Q.rot(q, M.led[i]); for (let a = 0; a < 3; a++) B.set([X[a], Y[a], Z[a], P[i][a] - o[a]], i * 12 + a * 4); });
    this.P = P; this.pos = pos;
  }
  tegn(oeje, maal, fov = 0.95) {
    if (!this.klar) return;
    const { gl, canvas, pos, SOL } = this, w = Math.round(innerWidth * Math.min(devicePixelRatio, 2)), h = Math.round(innerHeight * Math.min(devicePixelRatio, 2));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    // Skyggekortet følger Anders i hele trin, så kanterne ikke flimrer
    const trin = 32 / 2048 * 8, m = [Math.round(pos[0] / trin) * trin, 0, Math.round(pos[2] / trin) * trin], L = gange(flad(16, 1, 80), kig(m.map((v, i) => v + SOL[i] * 40), m));
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.viewport(0, 0, 2048, 2048); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); this.alt(this.sK, this.sF, L);
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.clearColor(0.73, 0.743, 0.768, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.kort); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex);
    this.alt(this.pK, this.pF, gange(linse(fov, w / h, 0.08, 120), kig(oeje, maal)), g => { gl.uniform1i(g.u.S, 1); gl.uniform1i(g.u.T0, 0); gl.uniformMatrix4fv(g.u.L, false, L); gl.uniform3fv(g.u.E, oeje); gl.uniform3fv(g.u.SOL, SOL); if (g.u.F) gl.uniform4f(g.u.F, ...pos, 0); }, Math.hypot(...oeje.map((v, i) => v - maal[i])) > 0.85); // helt tæt på vises han ikke, så man kan se noget
  }
  alt(K, F, V, fyld, mand = true) {
    const { gl, M, pos } = this;
    gl.useProgram(K.p); gl.uniformMatrix4fv(K.u.V, false, V); if (fyld) fyld(K); gl.bindVertexArray(this.vK); gl.drawArrays(gl.TRIANGLES, 0, this.nK);
    if (!mand) return;
    gl.useProgram(F.p); gl.uniformMatrix4fv(F.u.V, false, V); gl.uniform4f(F.u.T, ...pos, HOEJ); gl.uniform4fv(F.u.B, this.B); if (fyld) fyld(F); gl.bindVertexArray(this.vF); gl.drawElements(gl.TRIANGLES, M.ni, gl.UNSIGNED_SHORT, 0);
  }
}
