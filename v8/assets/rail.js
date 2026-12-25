/* Anaqa rail, written for this theme. No library.
   Real photographs, exactly as they were taken, hang on a curved rail. Swipe to slide them; the one in the middle comes closer. */
(() => {
  const cl = (x, a, b) => Math.min(b, Math.max(a, x)); const mix = (a, b, t) => a + (b - a) * t; const DEG = 180 / Math.PI;
  window.AnaqaRail = (scene, prints, opt = {}) => {
    const calm = Boolean(opt.calm); const dir = opt.flip ? -1 : 1; const line = scene.querySelectorAll('path'); const svg = scene.querySelector('svg');
    const items = prints.map((el, i) => ({ el, slot: i, at: i, vis: 1, want: 1, open: 0, ov: 0, roll: 0, rv: 0, tw: 0, tv: 0, in: calm ? 1 : 0, wild: 0.8 + ((i * 7) % 5) / 10 }));
    const S = { pos: 0, vel: 0, to: 0, drag: false, live: true, age: 0 }; let N = items.length; let W = 1; let H = 1; let top = 0; let tall = 1; let step = 1; let far = 1; let big = 1; let bow = 20; let raf = 0; let last = 0; let was = -1;
    const rise = (x) => -((x / (W / 2)) ** 2) * (W < 960 ? 9 : 24);
    const size = () => {
      const r = scene.getBoundingClientRect(); W = r.width; H = r.height; const css = getComputedStyle(scene); top = parseFloat(css.getPropertyValue('--top')) * 16; const under = parseFloat(css.getPropertyValue('--under')) * 16; const small = W < 960; const hh = parseFloat(css.getPropertyValue('--hh')) || 0; bow = small ? 8 : 20;
      tall = Math.max(200, Math.min((H - top - under - 12) / (1 + hh), small ? W * 0.6 / 0.75 : 900)); step = tall * (small ? 0.85 : 0.88); far = tall * 3.1; big = parseFloat(css.getPropertyValue('--big')) || 1; scene.style.setProperty('--tall', `${tall}px`); scene.style.perspective = `${far}px`; scene.style.perspectiveOrigin = `50% ${top}px`;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`); const edge = rise(W * 0.55); line.forEach((p) => p.setAttribute('d', `M${-W * 0.05} ${top + edge}Q${W / 2} ${top - edge} ${W * 1.05} ${top + edge}`)); wake();
    };
    const off = (it) => { let q = it.at - S.pos; if (N > 9) { q = ((q % N) + N) % N; if (q > N / 2) q -= N; } return q; };
    const draw = () => {
      for (const it of items) {
        const q = off(it); let sp = 0; for (const o of items) if (o !== it && o.open > 0.001) sp += cl(q - off(o), -1, 1) * o.open * tall * (big - 1) * 0.36;
        const x = (q * step + sp + (1 - it.in) * W * 1.1 * (it.from || 1)) * dir; const show = Math.abs(x) < W * 0.5 + tall * 0.6 && it.vis > 0.02; it.el.style.visibility = show ? '' : 'hidden'; if (!show) continue;
        const yaw = -cl(x / (W / 2), -1.3, 1.3) * bow * (1 - it.open) + it.tw * DEG * (1 - it.open * 0.5);
        it.el.style.transform = `translate3d(${(W / 2 + x).toFixed(2)}px,${(top + rise(x) - (1 - it.vis) * H).toFixed(2)}px,${(it.open * tall * 0.02).toFixed(2)}px) rotateZ(${(it.roll * DEG).toFixed(3)}deg) rotateY(${yaw.toFixed(3)}deg) scale(${mix(1, big, it.open).toFixed(4)})`;
        it.el.style.zIndex = Math.round(200 + it.open * 100 - Math.abs(q));
      }
    };
    const near = () => { let b = null; for (const it of items) if (it.want && (!b || Math.abs(off(it)) < Math.abs(off(b)))) b = it; return b; };
    const tell = (c) => { const o = c && c.open > 0.5 ? items.indexOf(c) : -1; if (o !== was) { was = o; opt.change?.(o); } };
    const move = (dt) => {
      let busy = false; const v0 = S.vel; S.age += dt;
      if (!S.drag) { const a = (S.to - S.pos) * 60 - S.vel * 13.5; S.vel += a * dt; S.pos += S.vel * dt; if (Math.abs(S.to - S.pos) < 0.0008 && Math.abs(S.vel) < 0.004) { S.pos = S.to; S.vel = 0; } else busy = true; }
      const acc = cl((S.vel - v0) / dt * 0.13, -4.5, 4.5); const c = near(); const still = !S.drag && Math.abs(S.to - S.pos) < 0.42;
      for (const [i, it] of items.entries()) {
        let pushed = 0; if (it.in < 1) { it.from ||= off(it) < 0 ? -1 : 1; if (S.age > 0.05 + Math.min(Math.abs(off(it)), 5) * 0.05) { it.iv = (it.iv || 0) + ((1 - it.in) * 26 - (it.iv || 0) * 9.6) * dt; it.in += it.iv * dt; pushed = it.iv * it.from * -1; if (Math.abs(1 - it.in) < 0.002) it.in = 1; } busy = true; }
        const goal = it === c && still && it.in > 0.9 ? 1 : 0; it.ov += ((goal - it.open) * 48 - it.ov * 12.5) * dt; it.open = cl(it.open + it.ov * dt, 0, 1.03); it.vis += (it.want - it.vis) * Math.min(1, dt * 6); it.at += (it.slot - it.at) * Math.min(1, dt * 6);
        const push = acc + pushed * 0.7; it.rv += (-46 * it.roll - 3 * it.rv + push * dir * it.wild) * dt; it.roll = cl(it.roll + it.rv * dt, -0.24, 0.24); it.tv += (-26 * it.tw - 2.6 * it.tv - push * 0.9 * it.wild + it.ov * 0.4 * dir) * dt; it.tw = cl(it.tw + it.tv * dt, -0.4, 0.4);
        if (Math.abs(it.rv) + Math.abs(it.roll) + Math.abs(it.tv) + Math.abs(it.tw) + Math.abs(it.ov) > 0.004 || Math.abs(it.vis - it.want) > 0.01 || Math.abs(it.at - it.slot) > 0.004) busy = true;
      }
      tell(c); return busy;
    };
    const frame = (t) => {
      raf = 0; if (!S.live) return; let dt = cl((t - last) / 1000, 0.001, 0.05); last = t; let busy = false;
      if (calm) { if (!S.drag) S.pos = S.to; const c = near(); items.forEach((it) => { it.vis = it.want; it.at = it.slot; it.open = it === c && !S.drag ? 1 : 0; }); if (!S.drag) tell(c); }
      else while (dt > 0) { const h = Math.min(dt, 0.0125); busy = move(h) || busy; dt -= h; }
      draw(); if (busy || S.drag) wake();
    };
    const wake = () => { if (!raf && S.live) { raf = requestAnimationFrame(frame); if (performance.now() - last > 120) last = performance.now() - 16; } };
    const snap = (x) => { S.to = N > 9 ? Math.round(x) : cl(Math.round(x), 0, N - 1); };
    new ResizeObserver(size).observe(scene); scene.addEventListener('rail:size', size); size();
    return {
      go: (i) => { const it = items[i]; if (!it) return; snap(S.pos + off(it)); wake(); }, by: (d) => { snap(S.to + d); wake(); },
      grab: () => { S.drag = true; S.vel = 0; wake(); }, pull: (dx, dt) => { const d = -dx * dir / step; S.pos += d; const nv = mix(S.vel, d / Math.max(dt, 0.008), 0.5); const a = cl((nv - S.vel) * 0.13, -0.4, 0.4); items.forEach((it) => { it.rv += a * dir * it.wild; it.tv -= a * 0.8 * it.wild; }); S.vel = nv; S.to = S.pos; wake(); },
      drop: () => { S.drag = false; snap(S.pos + cl(S.vel * 0.22, -5, 5)); wake(); },
      only: (keep) => { let n = 0; const c = near(); items.forEach((it, i) => { it.want = !keep || keep.has(i) ? 1 : 0; if (it.want) { it.slot = n; if (it.vis < 0.1) it.at = n; n += 1; } }); N = Math.max(1, n); const f = c && c.want ? c : items.find((x) => x.want); items.forEach((it) => { if (it.want) it.at = it.slot; }); S.pos = f ? f.slot : 0; S.to = S.pos; S.vel = 2; wake(); },
      live: (v) => { S.live = v; if (v) { last = performance.now() - 16; wake(); } else { cancelAnimationFrame(raf); raf = 0; } }, state: S, items,
    };
  };
})();
