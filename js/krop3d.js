// Tegner en 3D-figur med skelet (WebGL, ingen biblioteker, virker også ved dobbeltklik på filen).
// Figuren kigger mod +x, y er op, og +z er figurens højre side.
const Q = {
  ax: (x, y, z, a) => { const s = Math.sin(a / 2); return [x * s, y * s, z * s, Math.cos(a / 2)]; },
  mul: (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]],
  rot: (q, v) => { const [x, y, z, w] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a]; },
  slerp: (a, b, t) => { let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = d < 0 ? -1 : 1; const o = a.map((v, i) => v * (1 - t) + b[i] * s * t), l = Math.hypot(...o); return o.map(v => v / l); },
};
const bytes = s => { const r = atob(s), u = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) u[i] = r.charCodeAt(i); return u; };

class Krop3D {
  constructor(canvas, M) {
    this.M = M; this.canvas = canvas; this.ready = false;
    const gl = this.gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true });
    const vs = `attribute vec3 p; attribute vec3 nr; attribute vec2 uv; attribute vec4 j; attribute vec4 w; uniform vec4 B[${M.navne.length * 3}]; uniform mat4 V; varying vec2 u; varying vec3 n; varying vec3 q;
      void main() { vec4 a = vec4(0.), b = vec4(0.), c = vec4(0.);
        for (int k = 0; k < 4; k++) { int i = int((k == 0 ? j.x : k == 1 ? j.y : k == 2 ? j.z : j.w) + .5) * 3; float s = k == 0 ? w.x : k == 1 ? w.y : k == 2 ? w.z : w.w; a += B[i] * s; b += B[i + 1] * s; c += B[i + 2] * s; }
        vec4 v = vec4(p * ${(32767 / 32000).toFixed(6)}, 1.); q = vec3(dot(a, v), dot(b, v), dot(c, v)); n = vec3(dot(a.xyz, nr), dot(b.xyz, nr), dot(c.xyz, nr)); u = uv; gl_Position = V * vec4(q, 1.); }`;
    // Varmt hovedlys oppefra, blødt himmellys og et koldt kantlys bagfra, som i banerne
    const fs = `precision highp float; varying vec2 u; varying vec3 n; varying vec3 q; uniform sampler2D T; uniform vec3 E;
      void main() { vec3 N = normalize(n), D = normalize(E - q), a = pow(texture2D(T, u).rgb, vec3(2.2));
        float k = max(0., dot(N, normalize(vec3(.45, .75, .55)) * vec3(1., 1., E.z > 0. ? 1. : -1.)) * .8 + .2), s = .5 + .5 * N.y, r = pow(1. - max(0., dot(N, D)), 3.);
        vec3 c = a * (vec3(1.85, 1.62, 1.38) * k + mix(vec3(.2, .18, .17), vec3(.56, .56, .6), s)) + vec3(.36, .4, .5) * r * (.06 + .14 * s);
        c *= smoothstep(-.25, .35, q.y) * .35 + .65; gl_FragColor = vec4(pow(c / (1. + c * .25), vec3(1. / 2.2)), 1.); }`;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; };
    const pr = this.pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, bytes(M.v), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, bytes(M.i), gl.STATIC_DRAW);
    for (const [name, size, type, norm, off] of [['p', 3, gl.SHORT, true, 0], ['nr', 3, gl.BYTE, true, 8], ['uv', 2, gl.UNSIGNED_SHORT, true, 12], ['j', 4, gl.UNSIGNED_BYTE, false, 16], ['w', 4, gl.UNSIGNED_BYTE, true, 20]]) { const l = gl.getAttribLocation(pr, name); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, type, norm, 24, off); }
    this.uB = gl.getUniformLocation(pr, 'B'); this.uV = gl.getUniformLocation(pr, 'V'); this.uE = gl.getUniformLocation(pr, 'E');
    const im = new Image(); im.onload = () => { gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); this.ready = true; }; im.src = 'data:image/jpeg;base64,' + M.t;
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); this.B = new Float32Array(M.navne.length * 12);
  }
  // R: { knogle: drejning }. Hver drejning er i forhold til T-stillingen og følger forælderen. Returnerer leddenes plads
  solve(R, root = [0, 0, 0]) {
    const { far, led, navne } = this.M, D = [], P = [];
    navne.forEach((k, i) => {
      const f = far[i], q = R[k] || [0, 0, 0, 1];
      if (f < 0) { D[i] = q; P[i] = led[i].map((v, a) => v + root[a]); } else { D[i] = Q.mul(D[f], q); const o = Q.rot(D[f], led[i].map((v, a) => v - led[f][a])); P[i] = P[f].map((v, a) => v + o[a]); }
    });
    this.D = D; this.P = P; return P;
  }
  // Et punkt på figuren, som sidder fast på en knogle
  point(k, v) { const i = this.M.navne.indexOf(k), o = Q.rot(this.D[i], v.map((q, a) => q - this.M.led[i][a])); return this.P[i].map((q, a) => q + o[a]); }
  draw(eye, look, fov = 0.32, n1 = 0) { // n1: tegn kun i et kvadrat på så mange punkter
    const { gl, D, P, B, M } = this; if (!this.ready) return;
    D.forEach((q, i) => { const X = Q.rot(q, [1, 0, 0]), Y = Q.rot(q, [0, 1, 0]), Z = Q.rot(q, [0, 0, 1]), o = Q.rot(q, M.led[i]); for (let a = 0; a < 3; a++) B.set([X[a], Y[a], Z[a], P[i][a] - o[a]], i * 12 + a * 4); });
    const n = v => { const l = Math.hypot(...v); return v.map(q => q / l); }, cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const z = n(eye.map((v, i) => v - look[i])), x = n(cr([0, 1, 0], z)), y = cr(z, x), f = 1 / Math.tan(fov / 2), as = n1 ? 1 : this.canvas.width / this.canvas.height, N = 0.5, F = 30, a = (F + N) / (N - F), b = 2 * F * N / (N - F);
    const r = [x, y, z].map(v => [...v, -dt(v, eye)]), V = new Float32Array(16);
    for (let c = 0; c < 4; c++) { V[c * 4] = r[0][c] * f / as; V[c * 4 + 1] = r[1][c] * f; V[c * 4 + 2] = r[2][c] * a + (c === 3 ? b : 0); V[c * 4 + 3] = -r[2][c]; }
    gl.viewport(0, 0, n1 || this.canvas.width, n1 || this.canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform4fv(this.uB, B); gl.uniformMatrix4fv(this.uV, false, V); gl.uniform3fv(this.uE, eye); gl.drawElements(gl.TRIANGLES, M.ni, gl.UNSIGNED_SHORT, 0);
  }
}
