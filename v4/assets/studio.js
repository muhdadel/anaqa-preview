/* Anaqa studio: a small WebGL2 scene written for this theme. No library.
   Women cut out of Anaqa's own photos stand in a white studio, then on a spiral stair. Silk opens and closes it. */
(() => {
  const V = `#version 300 es
  precision highp float;layout(location=0) in vec2 a;uniform mat4 vp;uniform vec3 pos;uniform float yaw,mode,bend;uniform vec2 size;out vec2 uv;
  void main(){vec2 q=a*1.24-.12;uv=q;float x=(q.x-.5);vec3 l=vec3(x*size.x,q.y*size.y,bend*size.x*(1.-min(1.,4.*x*x)));
  if(mode>1.5){l.z=0.;}
  float c=cos(yaw),s=sin(yaw);vec3 w=vec3(l.x*c+l.z*s,l.y,-l.x*s+l.z*c);
  if(mode>1.5){w=vec3(w.x+l.y*.34,.003,w.z-l.y*.95);}else if(mode>.5)w.y=-w.y;
  gl_Position=vp*vec4(w+pos,1.);}`;
  const F = `#version 300 es
  precision highp float;in vec2 uv;uniform sampler2D t;uniform float mode,blur,alpha,fog,asp,roof;uniform vec3 air;out vec4 o;
  const vec2 P[12]=vec2[](vec2(.0,.0),vec2(.53,.12),vec2(-.31,.45),vec2(-.42,-.36),vec2(.28,-.51),vec2(.12,.86),vec2(.82,.48),vec2(.93,-.28),vec2(.1,-.95),vec2(-.72,-.7),vec2(-.96,.1),vec2(-.6,.78));
  vec4 g(vec2 p,float l){vec2 e=smoothstep(vec2(-.002),vec2(.004),p)*smoothstep(vec2(1.002),vec2(.996),p);return textureLod(t,vec2(p.x,1.-p.y),l)*e.x*e.y;}
  void main(){float b=blur;if(mode>1.5)b+=.004+uv.y*.05;else if(mode>.5)b+=.003+uv.y*.05;
  vec4 c;if(b<.0012){vec2 e=smoothstep(vec2(-.001),vec2(.002),uv)*smoothstep(vec2(1.001),vec2(.998),uv);c=texture(t,vec2(uv.x,1.-uv.y),-.4)*e.x*e.y;}
  else{float l=max(0.,log2(b*1300.*.62));c=vec4(0);for(int i=0;i<12;i++)c+=g(uv+P[i]*b*vec2(asp,1.),l);c/=12.;}
  if(mode>1.5){o=vec4(vec3(.10,.09,.10),1.)*c.a*alpha*.34*(1.-smoothstep(.0,1.,uv.y)*.85);return;}
  float k=alpha*smoothstep(roof,roof*.86,gl_FragCoord.y);if(mode>.5)k*=.26*(1.-smoothstep(.0,.5,uv.y));
  c.rgb=mix(c.rgb,air*c.a,fog);o=c*k;}`;
  const BV = `#version 300 es
  precision highp float;layout(location=0) in vec2 a;out vec2 v;void main(){v=a;gl_Position=vec4(a*2.-1.,0.,1.);}`;
  const NOISE = `float h1(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
  float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}`;
  const BF = `#version 300 es
  precision highp float;in vec2 v;uniform vec2 res;uniform float hor,m,time,sway;uniform vec3 tint;out vec4 o;${NOISE}
  float leaf(vec2 p,float a){float c=cos(a),s=sin(a);p=mat2(c,-s,s,c)*p;float w=.042*sin(clamp(p.x,0.,1.)*3.14159);return p.x>0.&&p.x<1.?smoothstep(.022,-.022,abs(p.y+.12*p.x*p.x)-w):0.;}
  void main(){float asp=res.x/res.y;vec2 p=vec2((v.x-.5)*asp,v.y);
  vec3 wall=mix(vec3(.905,.905,.91),vec3(.985,.984,.98),smoothstep(1.25,.05,length((p-vec2(-.18,.62))*vec2(.72,1.))));
  vec3 floorc=mix(vec3(.93,.93,.932),vec3(.985),smoothstep(1.1,.0,length((p-vec2(0.,.12))*vec2(.6,1.6))));
  float f=smoothstep(hor+.13,hor-.10,v.y)*(1.-m);vec3 c=mix(wall,floorc,f);c-=.035*exp(-pow((v.y-hor)/.09,2.))*(1.-m);
  float g=0.;vec2 q=(p-vec2(min(asp*.42,.62),1.12));q+=vec2(sin(time*.35)*.012,cos(time*.27)*.010)+sway*.02;
  for(int i=0;i<9;i++){float a=3.05+float(i)*.21+sin(time*.4+float(i))*.012;g=max(g,leaf(q*1.05*(1.+.08*sin(float(i)*2.)),a));}
  float win=smoothstep(.0,.35,v.y-hor)*(1.-.4*m);c-=vec3(.062,.058,.050)*g*win;
  c=mix(c,c*mix(vec3(1.),tint*1.03,.72),.72);c+=(h1(gl_FragCoord.xy)-.5)/255.;o=vec4(c,1.);}`;
  const DV = `#version 300 es
  precision highp float;layout(location=0) in vec3 a;uniform mat4 vp;uniform vec3 pos,eye;uniform float r;out vec3 n;out vec3 l;out vec3 e;
  void main(){l=a;n=a.z>.5?vec3(0,1,0):vec3(a.x,0,a.y);vec3 w=vec3(a.x*r,(a.z>.5?0.:a.z*.2204-.11),a.y*r)+pos;e=eye-w;gl_Position=vp*vec4(w,1.);}`;
  const DF = `#version 300 es
  precision highp float;in vec3 n;in vec3 l;in vec3 e;uniform float alpha,fog,roof;uniform vec3 air;out vec4 o;
  void main(){if(n.y<.5&&dot(n,e)<0.)discard;vec3 c;if(n.y>.5){float d=length(l.xy);float s=exp(-pow(length((l.xy-vec2(.10,-.05))*vec2(1.5,3.)),2.)*2.2);c=mix(vec3(.995),vec3(.93),smoothstep(-.9,.9,l.x*.6-l.y*.3));c*=1.-.36*s;c+=.03*smoothstep(.96,1.,d);}
  else{float k=dot(normalize(n),normalize(vec3(-.65,.2,.75)));c=mix(vec3(.70,.70,.715),vec3(.955),smoothstep(-.6,.9,k));}
  c=mix(c,air,fog);o=vec4(c,1.)*alpha*smoothstep(roof,roof*.86,gl_FragCoord.y);}`;
  const SF = `#version 300 es
  precision highp float;in vec2 v;uniform vec2 res;uniform float open,time,px;uniform vec3 silk;out vec4 o;${NOISE}
  float fold(vec2 p,float g){float w=.5*sin(p.x*2.1+p.y*1.3+1.)+.34*sin(p.x*4.7-p.y*1.9+2.6+time*.09)+.2*sin(p.x*7.9+p.y*2.7-time*.07);
  float a=sin(p.x*12.+w*3.+p.y*.8+time*.2)*.55+sin(p.x*25.+w*4.4-p.y*1.2-time*.14)*.2+sin(p.x*47.+w*5.+p.y*.7)*.05;return a*g;}
  void main(){float asp=res.x/res.y;float x=v.x-.5;float sd=x<0.?-1.:1.;float ax=abs(x)*2.;float y=v.y;
  float e=clamp(open,0.,1.);float lag=pow(1.-y,1.6)*.30*sin(e*3.14159)+.018*sin(y*7.+time*.8)*sin(e*3.14159);
  float edge=e*1.25-lag;float d=ax-edge;if(d<-.09){o=vec4(0);return;}
  float w=max(.02,1.-edge);float u=(ax-edge)/w;
  float gather=1.+e*2.6;vec2 p=vec2(sd*(u*(1.-e*.12)*.5+.0)*max(asp,.62)*1.15+.35,y);p.x+=(px*.012)*sin(y*3.+u*2.);
  float s=.0016;float hx=(fold(p+vec2(s,0),1.)-fold(p-vec2(s,0),1.))/(2.*s);float hy=(fold(p+vec2(0,s),1.)-fold(p-vec2(0,s),1.))/(2.*s);float h=fold(p,1.);
  vec3 n=normalize(vec3(-hx*.085*gather*.6,-hy*.10,1.));vec3 L=normalize(vec3(-.55+px*.25,.45,.72));vec3 H=normalize(L+vec3(0,0,1));
  float df=dot(n,L)*.5+.5;float sp=pow(max(dot(n,H),0.),22.);vec3 T=normalize(cross(n,vec3(0,1,0)));float an=pow(sqrt(max(0.,1.-pow(dot(T,H),2.))),60.);
  float rim=pow(1.-n.z,2.);vec3 c=mix(silk*silk*silk*.62,silk,smoothstep(.05,.95,df*df*(.86+.24*h)*1.1));c+=mix(silk,vec3(1.),.42)*(sp*.26+an*.13)+silk*rim*.22;
  c*=mix(.80,1.06,smoothstep(0.,.8,y));c+=(h1(gl_FragCoord.xy)-.5)/200.;
  float aa=2.5/res.x;float al=smoothstep(-aa,aa,d);if(e<.004)al=1.;c*=mix(.72,1.,smoothstep(0.,.03,d+(e<.004?1.:0.)));
  float sh=(1.-al)*.24*smoothstep(-.09,0.,d)*smoothstep(0.,.08,e);o=vec4(c*al,al+sh);}`;

  const mix = (a, b, t) => a + (b - a) * t;
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };

  window.AnaqaStudio = function studio(canvas, pieces, opt = {}) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' });
    if (!gl) return null;
    const prog = (v, f) => {
      const p = gl.createProgram();
      [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([k, s]) => { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); });
      gl.linkProgram(p); const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i += 1) { const a = gl.getActiveUniform(p, i).name; u[a] = gl.getUniformLocation(p, a); }
      return { p, u };
    };
    let fig; let bg; let disc; let silk; let quad; let round; let grid;
    const mesh = (data, size) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, size, gl.FLOAT, false, 0, 0); return { v, n: data.length / size }; };
    const build = () => {
      fig = prog(V, F); bg = prog(BV, BF); disc = prog(DV, DF); silk = prog(BV, SF);
      quad = mesh([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1], 2);
      const g = []; const C = 14; const R = 6; for (let i = 0; i < C; i += 1) for (let j = 0; j < R; j += 1) { const a = i / C; const b = (i + 1) / C; const c = j / R; const d = (j + 1) / R; g.push(a, c, b, c, a, d, a, d, b, c, b, d); } grid = mesh(g, 2);
      const d = []; const S = 72; for (let i = 0; i < S; i += 1) { const a = i / S * 6.28319; const b = (i + 1) / S * 6.28319; const [x, y, X, Y] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)]; d.push(x, y, 0, X, Y, 0, x, y, .499, x, y, .499, X, Y, 0, X, Y, .499); } const side = d.length / 3; for (let i = 0; i < S; i += 1) { const a = i / S * 6.28319; const b = (i + 1) / S * 6.28319; d.push(0, 0, 1, Math.cos(b), Math.sin(b), 1, Math.cos(a), Math.sin(a), 1); } round = mesh(d, 3); round.side = side;
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    };
    build();
    const N = pieces.length; const side = opt.flip ? -1 : 1;
    const tex = pieces.map(() => null);
    const load = (i) => new Promise((ok) => {
      const im = new Image(); im.crossOrigin = 'anonymous'; im.onerror = () => ok(false);
      im.onload = async () => {
        try { await im.decode(); } catch { /* draws anyway */ }
        const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        tex[i] = { t, asp: im.naturalWidth / im.naturalHeight, born: S.time }; ok(true);
      };
      im.src = pieces[i].src;
    });

    /* what the page asks for, and where the scene is now */
    const S = { at: 0, near: 0, stair: 0, step: 0, open: 0, px: 0, py: 0, time: 0, drag: 0 };
    const G = { ...S }; const tint = [1, 1, 1]; let W = 1; let H = 1; let rects = []; let vp = null;
    let sharp = 2; let slow = 0; let seen = 0; /* a slow phone gets a softer picture, not a slow one */
    const pace = (ms) => { if (ms > 200) return; seen += 1; slow += ms; if (seen < 50) return; if (slow / seen > 27 && sharp > .8) { sharp = Math.max(.75, Math.min(sharp, devicePixelRatio || 1) * .72); size(); } seen = 0; slow = 0; };
    const size = () => { const r = canvas.getBoundingClientRect(); const k = Math.min(devicePixelRatio || 1, r.width > 1500 ? 1.5 : 2, sharp); W = Math.max(1, Math.round(r.width * k)); H = Math.max(1, Math.round(r.height * k)); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } };
    const cam = (ex, ey, ez, tx, ty, tz, fov, sx, sy) => {
      let [fx, fy, fz] = [tx - ex, ty - ey, tz - ez]; let l = Math.hypot(fx, fy, fz); fx /= l; fy /= l; fz /= l;
      let [rx, rz] = [-fz, fx]; l = Math.hypot(rx, rz); rx /= l; rz /= l; const [ux, uy, uz] = [-rz * fy, rz * fx - rx * fz, rx * fy];
      const f = 1 / Math.tan(fov / 2); const a = W / H; const n = .1; const F2 = 60; const A = (F2 + n) / (n - F2); const B = 2 * F2 * n / (n - F2);
      const v = [rx, ux, -fx, 0, 0, uy, -fy, 0, rz, uz, -fz, 0, -(rx * ex + rz * ez), -(ux * ex + uy * ey + uz * ez), fx * ex + fy * ey + fz * ez, 1];
      const p = [f / a, 0, 0, 0, 0, f, 0, 0, sx, sy, A, -1, 0, 0, B, 0]; const m = new Float32Array(16);
      for (let c = 0; c < 4; c += 1) for (let r = 0; r < 4; r += 1) m[c * 4 + r] = p[r] * v[c * 4] + p[4 + r] * v[c * 4 + 1] + p[8 + r] * v[c * 4 + 2] + p[12 + r] * v[c * 4 + 3];
      return m;
    };
    const put = (m, x, y, z) => { const w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w, (m[1] * x + m[5] * y + m[9] * z + m[13]) / w, w]; };

    const draw = (dt) => {
      const calm = opt.calm; const e = (k) => (calm ? 1 : 1 - Math.exp(-dt * k));
      S.time += calm ? 0 : dt;
      const at = G.at + G.drag; S.at += (at - S.at) * e(4.2); S.near += (G.near - S.near) * e(3.6); S.stair += (G.stair - S.stair) * e(7); S.step += (G.step - S.step) * e(6); S.open += (G.open - S.open) * e(G.slow ? 1.5 : 7); S.px += (G.px - S.px) * e(2.5); S.py += (G.py - S.py) * e(2.5);
      const m = ss(0, 1, S.stair); const tall = H > W; const nr = S.near * (1 - m);
      const who = ((Math.round(m > .5 ? S.step : S.at) % N) + N) % N; const to = pieces[who].tint || [1, 1, 1]; for (let i = 0; i < 3; i += 1) tint[i] += (to[i] - tint[i]) * e(2.2);
      const air = [.945 * mix(1, tint[0], .12), .945 * mix(1, tint[1], .12), .948 * mix(1, tint[2], .12)];
      /* camera */
      const dist = tall ? mix(mix(6.6, 5.4, nr), 8.2, m) : mix(mix(6.3, 5.15, nr), 7.0, m);
      const ex = S.px * mix(.5, .35, m); const ey = mix(mix(1.02, 1.0, nr), 1.75, m) - S.py * .16;
      const shift = tall ? 0 : mix(mix(0, -.30, nr), .40, m); const lift = tall ? mix(mix(.12, .32, nr), .22, m) : mix(mix(.05, .02, nr), .02, m);
      vp = cam(ex, ey, dist, 0, .86, 0, tall ? .50 : .40, -shift * side, -lift);
      const hz = put(vp, 0, 0, -7)[1] * .5 + .5;
      gl.viewport(0, 0, W, H); gl.useProgram(bg.p); gl.uniform2f(bg.u.res, W, H); gl.uniform1f(bg.u.hor, hz); gl.uniform1f(bg.u.m, m); gl.uniform1f(bg.u.time, S.time); gl.uniform1f(bg.u.sway, S.px); gl.uniform3fv(bg.u.tint, tint); gl.bindVertexArray(quad.v); gl.drawArrays(gl.TRIANGLES, 0, 6);
      /* where everyone stands */
      const list = pieces.map((p, i) => {
        let d = ((i - S.at) % N + N) % N; if (d > N / 2) d -= N; const a = Math.abs(d);
        const gap = tall ? .82 : 1.02; const lx = Math.sign(d) * (Math.pow(a, .88) * gap * (1 + nr * .9) + Math.min(a, 1) * .06); const lz = -Math.pow(a, 1.15) * .74 - nr * Math.min(a, 1) * 2.2; const la = ss(tall ? 4.2 : 5.4, tall ? 3.2 : 4.4, a) * (1 - nr * Math.min(1, a * 1.1) * .94);
        let q = ((i - S.step) % N + N) % N; if (q > N / 2) q -= N; const w = q * .80; const R = 2.0; const sx = Math.sin(w) * R * side; const sz = Math.cos(w) * R - R; const sy = q * .62 - .42 * ss(0, 1, -q); const sa = ss(5.4, 3.4, Math.abs(q));
        const k = ss(0, 1, cl(m * 1.7 - Math.min(a, 5) * .13)); const arc = Math.sin(k * Math.PI) * .30;
        const x = mix(lx, sx, k); const y = mix(0, sy, k) + arc; const z = mix(lz, sz, k); const depth = mix(a, Math.abs(sz) * 1.35, k);
        return { i, x, y, z, k, a: mix(la, sa, k), depth, d, yaw: mix(cl(-lx * .10, -.35, .35), cl(Math.sin(w) * .35 * side, -.4, .4), k) + S.px * .05 };
      }).filter((f) => tex[f.i] && f.a > .01).sort((p, q) => p.z - q.z);
      rects = []; const roof = H * mix(1.4, .985, m);
      const h = 1.72; const setFig = (f, mode, alpha) => {
        const t = tex[f.i]; gl.uniform1f(fig.u.mode, mode); gl.uniform1f(fig.u.roof, roof); gl.uniform3f(fig.u.pos, f.x, f.y, f.z); gl.uniform1f(fig.u.yaw, f.yaw); gl.uniform2f(fig.u.size, h * t.asp, h); gl.uniform1f(fig.u.bend, .16);
        const far = cl(f.depth - .55, 0, 6); gl.uniform1f(fig.u.blur, Math.min(.016, far * far * .0011 + far * .0016)); gl.uniform1f(fig.u.asp, 1 / t.asp); gl.uniform1f(fig.u.fog, cl(far * .13, 0, .62)); gl.uniform1f(fig.u.alpha, alpha * f.a * ss(0, .7, S.time - t.born + (calm ? 1 : 0))); gl.uniform3fv(fig.u.air, air); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.drawArrays(gl.TRIANGLES, 0, grid.n);
      };
      gl.useProgram(fig.p); gl.uniformMatrix4fv(fig.u.vp, false, vp); gl.bindVertexArray(grid.v);
      if (m < .98) { list.forEach((f) => setFig(f, 1, (1 - f.k) * ss(.5, 0, f.y))); list.forEach((f) => setFig(f, 2, (1 - f.k) * ss(.5, 0, f.y))); }
      list.forEach((f) => {
        if (f.k > .02) { gl.useProgram(disc.p); gl.uniformMatrix4fv(disc.u.vp, false, vp); gl.uniform3f(disc.u.pos, f.x, f.y, f.z); gl.uniform1f(disc.u.roof, roof); gl.uniform3f(disc.u.eye, ex, ey, dist); gl.uniform1f(disc.u.r, .66 * ss(.1, .9, f.k)); gl.uniform1f(disc.u.alpha, f.a); gl.uniform1f(disc.u.fog, cl((f.depth - .6) * .2, 0, .8)); gl.uniform3fv(disc.u.air, air); gl.bindVertexArray(round.v); gl.drawArrays(gl.TRIANGLES, 0, round.side); gl.drawArrays(gl.TRIANGLES, round.side, round.n - round.side); }
        gl.useProgram(fig.p); gl.uniformMatrix4fv(fig.u.vp, false, vp); gl.bindVertexArray(grid.v); setFig(f, 0, 1);
        const t = tex[f.i]; const lo = put(vp, f.x - h * t.asp / 2, f.y, f.z); const hi = put(vp, f.x + h * t.asp / 2, f.y + h, f.z);
        if (f.a > .3) rects.push({ i: f.i, d: f.d, x: (lo[0] + 1) / 2, w: (hi[0] - lo[0]) / 2, y: (1 - hi[1]) / 2, h: (hi[1] - lo[1]) / 2, z: f.z });
      });
      if (S.open < .995) { gl.useProgram(silk.p); gl.uniform2f(silk.u.res, W, H); gl.uniform1f(silk.u.open, S.open < .002 ? 0 : S.open); gl.uniform1f(silk.u.time, S.time); gl.uniform1f(silk.u.px, S.px); gl.uniform3fv(silk.u.silk, opt.silk || [.90, .865, .83]); gl.bindVertexArray(quad.v); gl.drawArrays(gl.TRIANGLES, 0, 6); }
      if (opt.after) opt.after(S, rects);
    };
    let on = false; let last = 0; let raf = 0; const beat = (t) => { raf = 0; pace(t - last); const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; draw(dt); if (on) raf = requestAnimationFrame(beat); };
    new ResizeObserver(() => { size(); if (!on || opt.calm) draw(.016); }).observe(canvas); size();
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); on = false; if (opt.lost) opt.lost(); });
    return { set: (o) => { Object.assign(G, o); if (opt.calm) draw(.016); }, goal: G, now: S, load, play: (v) => { if (v === on) return; on = v && !opt.calm; if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(beat); } if (opt.calm) draw(.016); }, draw, hit: (x, y) => [...rects].sort((a, b) => b.z - a.z).find((r) => x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h), rects: () => rects };
  };
})();
