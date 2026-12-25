/* Anaqa rail: a small WebGL2 scene written for this theme. No library.
   Clothes lifted out of Anaqa's own photos hang on a curved rail. Swipe to slide them; the one you choose turns to face you. */
(() => {
  const VS = `#version 300 es
  precision highp float;layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec2 t;layout(location=3) in float k;
  uniform mat4 vp;uniform vec3 pos;uniform vec4 m;uniform vec4 l;out vec3 N,W,B;out vec2 uv;out float K;out float Y;
  void main(){vec3 q=p;float d=max(0.,-q.y);q.x+=m.z*d*d;q.z+=m.w*d*d*.6;float a=m.x+m.z*d*.5;float c=cos(a),s=sin(a);vec3 w=vec3(q.x*c+q.z*s,q.y,-q.x*s+q.z*c);vec3 r=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);
  float e=cos(m.y),f=sin(m.y);w=vec3(w.x*e-w.y*f,w.x*f+w.y*e,w.z);w+=pos;W=w;N=r;B=n;uv=t;K=k;Y=d;
  if(l.w>.5)w+=l.xyz*((-.62-w.z)/l.z);gl_Position=vp*vec4(w,1.);}`;
  const FS = `#version 300 es
  precision highp float;in vec3 N,W,B;in vec2 uv;in float K,Y;uniform sampler2D t;uniform vec3 eye,mean;uniform vec4 l;uniform float alpha;out vec4 o;
  void main(){vec3 n=normalize(N),v=normalize(eye-W);
  float a=1.;vec3 c;if(K<.5){vec4 x=texture(t,uv);c=x.rgb;a=clamp((x.a-.5)/max(fwidth(x.a),.0001)+.5,0.,1.);}
  if(l.w>.5){if(a<.4)discard;o=vec4(1.);return;}
  if(K<.5){vec3 L=normalize(vec3(-.45,.55,.8));float now=.62+.5*max(dot(n,L),0.),was=.62+.5*max(dot(normalize(B),L),0.);
    if(dot(n,v)<0.){c=mean*(.30+.26*smoothstep(.34,.0,Y))+.012;}else c*=mix(1.,clamp(now/was,.5,1.12),.8);}
  else if(K<1.5){c=vec3(.60,.41,.26)*(.55+.6*max(dot(n,normalize(vec3(-.3,.9,.6))),0.))+pow(max(dot(reflect(-v,n),normalize(vec3(-.3,.9,.6))),0.),30.)*.25;}
  else{vec3 r=reflect(-v,n);float h=r.y*.5+.5;float e=smoothstep(.0,.35,h)*.38+smoothstep(.55,.62,h)*.34+smoothstep(.86,.95,h)*.3;c=vec3(.16+e)*vec3(.99,.985,.97)+.04*r.x;}
  o=vec4(c,a*alpha);}`;
  const QV = `#version 300 es
  precision highp float;layout(location=0) in vec2 a;out vec2 v;void main(){v=a;gl_Position=vec4(a*2.-1.,0.,1.);}`;
  const BL = `#version 300 es
  precision highp float;in vec2 v;uniform sampler2D t;uniform vec2 d;out vec4 o;void main(){float s=0.,w=0.;for(int i=-9;i<=9;i++){float g=exp(-float(i*i)/40.);s+=texture(t,v+d*float(i)).r*g;w+=g;}o=vec4(s/w);}`;
  const BG = `#version 300 es
  precision highp float;in vec2 v;uniform sampler2D t;uniform vec3 wall;uniform float asp,flat_;out vec4 o;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec2 p=vec2(v.x*asp,v.y);float g=smoothstep(-.3,1.3,v.y+.25*(1.-v.x));vec3 c=wall*mix(.955,1.012,g);
  float b=p.x*.55+p.y;float w=smoothstep(.62,.70,b)*smoothstep(1.02,.94,b)+smoothstep(1.10,1.17,b)*smoothstep(1.42,1.35,b);c+=.016*w;c*=1.-.21*texture(t,v).r*(1.-flat_*.4);c+=(h(gl_FragCoord.xy)-.5)/255.;o=vec4(c,1.);}`;
  const cl = (x, a, b) => Math.min(b, Math.max(a, x)); const mix = (a, b, t) => a + (b - a) * t; const ss = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const TOP = 0.115; const M = 18; const TAU = Math.PI * 2;

  /* ---- clothes: two fronts, a back and two sleeves, all from the outline of the photo ---- */
  const build = (g) => {
    const V = []; const I = []; const W = g.w; const H = g.hpx;
    const sheet = (rows, cols, at, kind, loop) => {
      const P = []; for (let i = 0; i < rows; i++) { P.push([]); for (let j = 0; j < cols; j++) P[i].push(at(i, j)); }
      const s = V.length / 9;
      for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
        const a = P[Math.max(i - 1, 0)][j]; const b = P[Math.min(i + 1, rows - 1)][j]; const c = P[i][loop ? (j - 1 + cols - 1) % (cols - 1) : Math.max(j - 1, 0)]; const d = P[i][loop ? (j + 1) % (cols - 1) : Math.min(j + 1, cols - 1)];
        const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]]; let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; n = n.map((x) => x / l); const q = P[i][j]; const o = q[5];
        if (n[0] * o[0] + n[1] * (o[2] || 0) + n[2] * o[1] < 0) n = n.map((x) => -x);
        V.push(q[0], q[1], q[2], ...n, q[3], q[4], kind);
      }
      for (let i = 0; i < rows - 1; i++) for (let j = 0; j < cols - 1; j++) { const a = s + i * cols + j; I.push(a, a + cols, a + 1, a + 1, a + cols, a + cols + 1); }
    };
    const px = (x) => x / g.unit; const R = g.body.length; const wide = Math.max(...g.body.map((r) => Math.max(r[2], r[4] || 0)));
    const D = Math.min(g.pants ? 0.075 : 0.098, wide * 0.5); const grow = g.sleeve ? 1.035 : 1;
    const depth = (y) => (g.pants ? D * (0.35 + 0.65 * ss(0, 0.2, y)) * mix(1, 0.6, ss(0.25, 1, y / g.h)) : D * Math.sqrt(ss(-0.02, 0.2, y) * 0.94 + 0.06));
    const edge = (y, sd) => { let i = 0; while (i < R - 2 && g.body[i + 1][0] < y) i++; const a = g.body[i]; const b = g.body[i + 1]; const t = cl((y - a[0]) / (b[0] - a[0] || 1), 0, 1); const k = g.full && sd > 0 ? 3 : 1; return [mix(a[k], b[k], t), mix(a[k + 1], b[k + 1], t)]; };
    for (const sd of [1, -1]) {
      const at = (back) => (i, j) => {
        const r = g.body[i]; const k = g.full && sd > 0 ? 3 : 1; const X = Math.max(r[k + 1] * grow, 0.012); const xo = back ? (g.pants ? r[k] : 0) : Math.min(r[k], X * 0.96); const th = mix(Math.asin(cl(xo / X, 0, 1)), Math.PI / 2, j / (M - 1)); const x = X * Math.sin(th); const c = Math.cos(th) ** 0.75; const d = depth(r[0]);
        const z = back ? -d * 0.8 * c : d * c; const u = back ? Math.max(x, r[k] + 0.006) : x; const f = back ? cl(r[k + 1] - 0.012 - (X - x) - d * 0.75 * c, r[k] + 0.012, r[k + 1] - 0.01) : cl(mix(x, xo + (X - xo) * (th - Math.asin(cl(xo / X, 0, 1))) / (Math.PI / 2 - Math.asin(cl(xo / X, 0, 1))), ss(0.55, 0.95, j / (M - 1)) * 0.75), 0, r[k + 1] - 0.012);
        return [x * sd, -TOP - r[0], z, ((g.full ? g.cx + px(f) * sd : px(f)) + 0.5) / W, (g.pad + px(r[0])) / H, [x * sd * 0.4, back ? -1 : 1]];
      };
      sheet(R, M, at(true), 0); sheet(R, M, at(false), 0);
      if (g.sleeve) {
        const C = 17; const r0 = g.sleeve[0];
        sheet(g.sleeve.length, C, (i, j) => {
          const r = g.sleeve[i]; const w = (r[2] - r[1]) / 2; const xc = (r[1] + r[2]) / 2; const y = r[0]; const [, xb] = edge(y, sd); const d = depth(y); const over = xc < xb * 0.93 ? d * Math.sqrt(1 - (xc / (xb * 1.04)) ** 2) + w * 0.55 : 0; const zc = Math.max(over, 0.022 * ss(r0[0], g.h, y) * (y - r0[0]) / 0.3);
          const a = TAU * j / (C - 1); const x = xc + w * Math.sin(a) * 1.02; return [x * sd, -TOP - y, zc + Math.min(w, 0.075) * 0.95 * Math.cos(a), (g.sx + px(cl(xc + w * (0.5 * Math.sin(a) + 0.5 * Math.asin(Math.sin(a)) / (Math.PI / 2)), r[1] + 0.007, r[2] - 0.009)) + 0.5) / W, (g.pad + px(y)) / H, [Math.sin(a) * sd, Math.cos(a)]];
        }, 0, true);
      }
    }
    if (g.lx) { /* the trousers of a suit, folded over the bar */
      const top = 0.2; const end = g.h + 0.12;
      sheet(10, 17, (i, j) => { const y = mix(top, end, i / 9); const a = TAU * j / 16; const x = 0.092 * Math.sin(a); return [x, -TOP - y, 0.024 * Math.cos(a) - 0.004, (g.lx + g.lw * (0.5 + 0.41 * Math.sin(a))) / W, (g.pad + 6 + (y - top) / (end - top) * (H - g.pad * 2 - 12)) / H, [Math.sin(a), Math.cos(a)]]; }, 0, true);
    }
    const tube = (pts, r, kind) => { const C = 9; sheet(pts.length, C, (i, j) => { const a = pts[Math.max(i - 1, 0)]; const b = pts[Math.min(i + 1, pts.length - 1)]; const t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const l = Math.hypot(...t) || 1; const u = [-t[1] / l, t[0] / l, 0]; const w = TAU * j / (C - 1); const c = Math.cos(w) * r; const s = Math.sin(w) * r; const p = pts[i]; return [p[0] + u[0] * c, p[1] + u[1] * c, p[2] + s, 0, 0, [u[0] * c, s, u[1] * c]]; }, kind, true); };
    const hook = []; for (let i = 0; i <= 14; i++) { const a = mix(-0.5, 3.5, i / 14); hook.push([0.0165 * Math.cos(a), 0.0165 * Math.sin(a) - 0.001, 0]); } hook.push([-0.012, -0.022, 0], [-0.002, -0.034, 0], [0, -0.05, 0], [0, -TOP - 0.02, 0]); tube(hook, 0.0021, 2);
    if (g.pants) { const w = g.body[1][2] + 0.02; tube([[-w, -TOP + 0.012, 0], [0, -TOP + 0.012, 0], [w, -TOP + 0.012, 0]], 0.004, 2); for (const x of [-w * 0.72, w * 0.72]) tube([[x, -TOP + 0.02, 0.012], [x, -TOP - 0.02, 0.038]], 0.011, 2); }
    else { const w = g.sleeve ? Math.min(wide * 0.86, 0.2) : Math.min(g.body[3][2] * 0.9, 0.16); const drop = 0.32; const p = []; for (let i = -10; i <= 10; i++) { const x = w * i / 10; p.push([x, -TOP - 0.018 - Math.abs(x) * drop - (x * x) * 0.6, -0.004]); } tube(p, 0.0095, 1); }
    return { v: new Float32Array(V), i: new Uint16Array(I) };
  };
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };

  window.AnaqaRail = (canvas, list, opt = {}) => {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' }); if (!gl) return null;
    const make = (v, f) => { const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(k); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
    const cloth = make(VS, FS); const blur = make(QV, BL); const back = make(QV, BG); const ani = gl.getExtension('EXT_texture_filter_anisotropic');
    const mesh = (d) => { const a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, d.v, gl.STATIC_DRAW); [[0, 3, 0], [1, 3, 12], [2, 2, 24], [3, 1, 32]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 36, o); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, d.i, gl.STATIC_DRAW); gl.bindVertexArray(null); return { a, n: d.i.length }; };
    const quad = gl.createVertexArray(); gl.bindVertexArray(quad); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
    const R = 2.5; const solo = Boolean(opt.solo); const calm = Boolean(opt.calm); const dir = opt.flip ? -1 : 1; let rise = 0.6;
    const on = (a) => [R * Math.sin(a), rise * a * a * (solo ? 0.2 : 1), -R * (1 - Math.cos(a))];
    const tubes = {}; const rail = () => tubes[rise] || (tubes[rise] = (() => { const V = []; const I = []; const n = 72; const C = 11; for (let i = 0; i <= n; i++) { const a = mix(-0.95, 0.95, i / n); const p = on(a); const f = [Math.cos(a), 0, -Math.sin(a)]; const s = [f[2] * -1, 0, f[0]]; for (let j = 0; j < C; j++) { const w = TAU * j / (C - 1); const nn = [s[0] * Math.cos(w), Math.sin(w), s[2] * Math.cos(w)]; V.push(p[0] + nn[0] * 0.0115, p[1] + nn[1] * 0.0115, p[2] + nn[2] * 0.0115, ...nn, 0, 0, 2); } } for (let i = 0; i < n; i++) for (let j = 0; j < C - 1; j++) { const a = i * C + j; I.push(a, a + C, a + 1, a + 1, a + C, a + C + 1); } return mesh({ v: new Float32Array(V), i: new Uint16Array(I) }); })());
    const blank = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, blank); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([200, 200, 200, 255]));
    const items = list.map((p, i) => ({ ...p, mesh: mesh(build(p.shape)), tex: null, slot: i, at: i, vis: 1, want: 1, open: 0, yaw: 0, roll: 0, rv: 0, bend: 0, bv: 0, tw: 0, tv: 0, in: calm || solo ? 1 : 0, wild: 0.8 + ((i * 7) % 5) / 10 }));
    let ready = 0; items.forEach((it, i) => { const im = new Image(); im.crossOrigin = 'anonymous'; im.decoding = 'async'; im.onload = () => { it.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, it.tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (ani) gl.texParameterf(gl.TEXTURE_2D, ani.TEXTURE_MAX_ANISOTROPY_EXT, 6); ready += 1; if (ready === Math.min(items.length, 5)) opt.ready?.(); wake(); }; setTimeout(() => { im.src = it.src; }, i < 4 || i > items.length - 4 ? 0 : 60 * i); });

    const S = { pos: solo ? 0 : 0, vel: 0, to: 0, drag: false, live: true, turn: solo && !calm ? -1.2 : 0, tv: 0, turnTo: 0, choose: true, cam: 0, age: 0 };
    let N = items.length; let W = 1; let H = 1; let A = 1; let sharp = 2; let fb = []; let vp; let eye; let unitPx = 1; let raf = 0; let last = 0; let was = -1;
    const target = (w, h) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, w, h, 0, gl.RED, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; };
    const size = () => { const r = canvas.getBoundingClientRect(); const k = Math.min(devicePixelRatio || 1, r.width > 1500 ? 1.5 : 2, sharp); W = Math.max(2, Math.round(r.width * k)); H = Math.max(2, Math.round(r.height * k)); canvas.width = W; canvas.height = H; A = W / H; fb.forEach((x) => { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); }); const h = 300; const w = Math.max(2, Math.round(h * A)); fb = [target(w, h), target(w, h)]; gl.bindFramebuffer(gl.FRAMEBUFFER, null); wake(); };
    const view = () => { const t = opt.view?.(W / H) || {}; const tall = A < 1; rise = tall ? 2.4 : 0.42; const hv = t.height || (tall ? 1.62 : 1.34); const f = 1 / Math.tan(0.24); const d = hv / 2 * f; const cy = (t.top ?? 0.2) * hv - hv / 2; eye = [t.x || 0, cy + 0.10, d]; const n = 0.2; const F = 12; const P = new Float32Array([f / A, 0, 0, 0, 0, f, 0, 0, 0, 0, -(F + n) / (F - n), -1, 0, 0, -2 * F * n / (F - n), 0]); const tl = 0.10 / d; const c = Math.cos(tl); const s = Math.sin(tl); const V = new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, -eye[0], -(c * eye[1] - s * eye[2]), -(s * eye[1] + c * eye[2]), 1]); vp = mul(P, V); unitPx = H / hv; };
    const step = () => (A < 1 ? 0.205 : 0.215);
    const off = (it) => { let q = it.at - S.pos; if (N > 9) { q = ((q % N) + N) % N; if (q > N / 2) q -= N; } return q; };
    const place = (it) => {
      const q = off(it); let sp = 0; for (const o of items) if (o !== it && o.open > 0.001) { const e = q - off(o); sp += cl(e * 1.6, -1, 1) * o.open * (A < 1 ? 0.175 : 0.2); } const come = (1 - it.in) * 2.6 * (it.from || 1);
      const a = (q * step() + sp + come) * dir / R; const p = on(a); p[2] += it.open * 0.17; p[1] += (1 - it.vis) * 1.6; it.xyz = p; it.q = q; it.face = mix(1.12 * dir, 0, it.open) + a * 0.5 + it.tw; return it;
    };
    const paint = (it, u) => { gl.uniform3fv(u.pos, it.xyz); gl.uniform4f(u.m, it.face + (solo ? S.turn : 0), it.roll, it.bend, 0); gl.uniform1f(u.alpha, 1); gl.uniform3fv(u.mean, it.shape.mean); gl.bindTexture(gl.TEXTURE_2D, it.tex); gl.bindVertexArray(it.mesh.a); gl.drawElements(gl.TRIANGLES, it.mesh.n, gl.UNSIGNED_SHORT, 0); };
    const scene = (sh) => { const u = cloth.u; gl.useProgram(cloth.p); gl.uniformMatrix4fv(u.vp, false, vp); gl.uniform3fv(u.eye, eye); gl.uniform4f(u.l, 0.36, -0.42, -0.9, sh); gl.uniform1i(u.t, 0); gl.uniform1f(u.alpha, 1);
      if (!opt.bare) { gl.uniform3f(u.pos, 0, 0, 0); gl.uniform4f(u.m, 0, 0, 0, 0); gl.bindTexture(gl.TEXTURE_2D, blank); const bar = rail(); gl.bindVertexArray(bar.a); gl.drawElements(gl.TRIANGLES, bar.n, gl.UNSIGNED_SHORT, 0); }
      for (const it of items) if (it.tex && it.vis > 0.02 && Math.abs(it.xyz[0]) < Math.max(1.1, A * 1.1)) paint(it, u); };
    const draw = () => {
      view(); items.forEach(place); gl.activeTexture(gl.TEXTURE0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb[0].f); gl.viewport(0, 0, fb[0].w, fb[0].h); gl.disable(gl.DEPTH_TEST); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); scene(1);
      gl.useProgram(blur.p); gl.uniform1i(blur.u.t, 0); gl.bindVertexArray(quad); for (const [i, x, y] of [[0, 1.5 / fb[0].w, 0], [1, 0, 1.5 / fb[0].h]]) { gl.bindFramebuffer(gl.FRAMEBUFFER, fb[1 - i].f); gl.bindTexture(gl.TEXTURE_2D, fb[i].t); gl.uniform2f(blur.u.d, x, y); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(back.p); gl.uniform1i(back.u.t, 0); gl.uniform3fv(back.u.wall, opt.wall || [0.925, 0.918, 0.908]); gl.uniform1f(back.u.asp, A); gl.uniform1f(back.u.flat_, opt.bare ? 1 : 0); gl.bindTexture(gl.TEXTURE_2D, fb[0].t); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); scene(0); gl.bindVertexArray(null);
    };
    const near = () => { let b = null; for (const it of items) if (it.want && (!b || Math.abs(off(it)) < Math.abs(off(b)))) b = it; return b; };
    const move = (dt) => {
      let busy = false; const v0 = S.vel; S.age += dt;
      if (solo) { if (!S.drag) { const a = (S.turnTo - S.turn) * 26 - S.tv * 7; S.tv += a * dt; S.turn += S.tv * dt; } busy = S.drag || Math.abs(S.tv) > 0.002 || Math.abs(S.turnTo - S.turn) > 0.002; }
      else if (!S.drag) { const a = (S.to - S.pos) * 60 - S.vel * 13.5; S.vel += a * dt; S.pos += S.vel * dt; if (Math.abs(S.to - S.pos) < 0.0008 && Math.abs(S.vel) < 0.004) { S.pos = S.to; S.vel = 0; } else busy = true; }
      const acc = cl((S.vel - v0) / dt * step(), -9, 9); const c = near(); const still = !S.drag && Math.abs(S.to - S.pos) < 0.42 && S.choose;
      for (const [i, it] of items.entries()) {
        if (it.in < 1 && it.tex && items[0].tex) { it.from ||= it !== items[0] && items[0].open > 0.05 && off(it) < 0 ? -1 : 1; const b = Math.max(0, S.age - 0.15 - i * 0.02); it.iv = (it.iv || 0) + ((1 - it.in) * 22 - (it.iv || 0) * 8.4) * dt; const p = it.in; if (b > 0) it.in = Math.min(1.02, it.in + it.iv * dt); it.pushed = (it.in - p) / dt; if (Math.abs(1 - it.in) < 0.002 && Math.abs(it.iv) < 0.02) it.in = 1; busy = true; }
        const goal = solo ? 1 : (it === c && still && it.want && it.in > 0.93 ? 1 : 0); it.ov = (it.ov || 0) + ((goal - it.open) * 48 - (it.ov || 0) * 11.5) * dt; it.open = cl(it.open + it.ov * dt, 0, 1.04); it.vis += (it.want - it.vis) * Math.min(1, dt * 6); it.at += (it.slot - it.at) * Math.min(1, dt * 6);
        const push = solo ? S.tv * 0.25 : acc + (it.iv ? ((it.pushed || 0) * 0.9) : 0);
        it.rv += (-46 * it.roll - 2.6 * it.rv + push * 1.15 * dir * it.wild + it.ov * 0.1) * dt; it.roll = cl(it.roll + it.rv * dt, -0.34, 0.34);
        it.bv += (-30 * (it.bend + it.roll * 0.55) - 3 * it.bv + push * 1.3 * dir) * dt; it.bend = cl(it.bend + it.bv * dt, -0.4, 0.4);
        it.tv += (-26 * it.tw - 2.4 * it.tv - push * 1.1 * it.wild + it.ov * 0.6 * dir) * dt; it.tw = cl(it.tw + it.tv * dt, -0.45, 0.45);
        if (Math.abs(it.rv) + Math.abs(it.roll) + Math.abs(it.bv) + Math.abs(it.tv) + Math.abs(it.tw) + Math.abs(it.ov) > 0.004 || Math.abs(it.vis - it.want) > 0.01 || Math.abs(it.at - it.slot) > 0.004) busy = true;
      }
      const o = c && c.open > 0.5 ? items.indexOf(c) : -1; if (o !== was) { was = o; opt.change?.(o); } return busy;
    };
    let slow = 0; let seen = 0; const pace = (ms) => { if (ms > 200) return; seen += 1; slow += ms; if (seen < 50) return; if (slow / seen > 27 && sharp > 0.8) { sharp = Math.max(0.75, Math.min(sharp, devicePixelRatio || 1) * 0.72); size(); } seen = 0; slow = 0; };
    const frame = (t) => { raf = 0; if (!S.live) return; pace(t - last); let dt = cl((t - last) / 1000, 0.001, 0.05); last = t; let busy = false; if (calm) { S.pos = S.drag ? S.pos : S.to; S.turn = S.drag ? S.turn : S.turnTo; items.forEach((it) => { it.in = 1; it.vis = it.want; it.at = it.slot; }); const c = near(); items.forEach((it) => { it.open = solo || (it === c && !S.drag) ? 1 : 0; }); const o = items.indexOf(c); if (o !== was && !S.drag) { was = o; opt.change?.(o); } } else { while (dt > 0) { const h = Math.min(dt, 0.0125); busy = move(h) || busy; dt -= h; } } draw(); if (busy || S.drag) wake(); };
    const wake = () => { if (!raf && S.live) { raf = requestAnimationFrame(frame); if (performance.now() - last > 120) last = performance.now() - 16; } };
    new ResizeObserver(size).observe(canvas); size();
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); S.live = false; opt.lost?.(); });
    const snap = (x) => { S.to = N > 9 ? Math.round(x) : cl(Math.round(x), 0, N - 1); };
    const api = {
      go: (i) => { const it = items[i]; if (!it) return; snap(S.pos + off(it)); wake(); }, by: (d) => { snap(S.to + d); wake(); },
      grab: () => { S.drag = true; S.vel = 0; wake(); }, pull: (dx, dt) => { if (solo) { const t = dx / unitPx * 2.6 * (canvas.width / canvas.getBoundingClientRect().width); S.turn = cl(S.turn + t, -1.35, 1.35); S.tv = t / Math.max(dt, 0.008); wake(); return; } const d = -dx * dir * (canvas.width / canvas.getBoundingClientRect().width) / unitPx / step(); S.pos += d; const v = d / Math.max(dt, 0.008); S.pv = S.vel; const nv = mix(S.vel, v, 0.5); const a = cl((nv - S.vel) * step() * 1.6, -0.9, 0.9); items.forEach((it) => { it.rv += a * 1.0 * dir * it.wild; it.bv += a * 1.2 * dir; it.tv -= a * 0.9 * it.wild; }); S.vel = nv; S.to = S.pos; wake(); },
      drop: () => { S.drag = false; if (solo) S.turnTo = Math.abs(S.turn) > 0.62 ? Math.sign(S.turn) * 1.08 : 0; else snap(S.pos + cl(S.vel * 0.22, -5, 5)); wake(); }, turn: (v) => { S.turnTo = v; wake(); }, side: () => S.turnTo,
      pick: (x, y) => { const r = canvas.getBoundingClientRect(); const cx = (x - r.left) / r.width * 2 - 1; const cy = 1 - (y - r.top) / r.height * 2; let b = -1; let bz = -9; items.forEach((it, i) => { if (!it.want || !it.xyz) return; const s = (p) => { const o = [0, 1, 3].map((k) => vp[k] * p[0] + vp[4 + k] * p[1] + vp[8 + k] * p[2] + vp[12 + k]); return [o[0] / o[2], o[1] / o[2]]; }; const h = it.shape.h + TOP; const w = mix(0.1, 0.24, it.open); const [l, t] = s([it.xyz[0] - w, it.xyz[1] + 0.05, it.xyz[2]]); const [q, d] = s([it.xyz[0] + w, it.xyz[1] - h - 0.04, it.xyz[2]]); if (cx > l && cx < q && cy < t && cy > d && it.xyz[2] + it.open > bz) { b = i; bz = it.xyz[2] + it.open; } }); return b; },
      only: (keep) => { let n = 0; const c = near(); items.forEach((it, i) => { it.want = !keep || keep.has(i) ? 1 : 0; if (it.want) { it.slot = n; if (!it.vis || it.vis < 0.1) it.at = n; n += 1; } }); N = Math.max(1, n); const f = c && c.want ? c : items.find((x) => x.want); items.forEach((it) => { if (it.want) it.at = it.slot; }); S.pos = f ? f.slot : 0; S.to = S.pos; S.vel = 3; wake(); },
      live: (v) => { S.live = v; if (v) { last = performance.now() - 16; wake(); } else { cancelAnimationFrame(raf); raf = 0; } }, wake, state: S, items,
      still: () => { items.forEach((it) => { it.in = 1; }); draw(); },
    };
    if (opt.keep) { /* used to photograph single pieces */ }
    return api;
  };
})();
