(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const base = window.anaqa.root.replace(/\/$/, '');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const say = (text) => { const p = $('[data-say]'); p.textContent = ''; setTimeout(() => { p.textContent = text; }, 60); };

  /* dialogs */
  const show = (d) => { if (d && !d.open) d.showModal(); };
  document.addEventListener('click', (e) => {
    const open = e.target.closest('[data-open]');
    if (open && !e.metaKey && !e.ctrlKey) { e.preventDefault(); show(document.getElementById(open.dataset.open)); return; }
    if (e.target.closest('[data-close]')) { e.target.closest('dialog').close(); return; }
    if (e.target.matches('dialog.sheet')) { const b = e.target.getBoundingClientRect(); if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) e.target.close(); }
    $$('details[data-menu][open]').forEach((d) => { if (!d.contains(e.target)) d.open = false; });
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') $$('details[data-menu][open]').forEach((d) => { d.open = false; $('summary', d).focus(); }); });
  document.addEventListener('change', (e) => { if (e.target.matches('[data-autosubmit]')) e.target.form.submit(); });

  /* choose a size without leaving the page */
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-quick]');
    if (!b || e.metaKey || e.ctrlKey || e.defaultPrevented) return;
    e.preventDefault();
    const url = b.dataset.quick.split('?')[0];
    b.setAttribute('aria-busy', 'true');
    try {
      const r = await fetch(`${url}?section_id=quick-view`);
      if (!r.ok) throw r;
      const part = new DOMParser().parseFromString(await r.text(), 'text/html').querySelector('.quick');
      if (!part) throw r;
      const d = $('#quick'); $('[data-quick-body]', d).replaceChildren(part); show(d);
    } catch { location.href = url; }
    b.removeAttribute('aria-busy');
  });

  /* cart */
  function putCart(html) {
    const next = new DOMParser().parseFromString(html, 'text/html').querySelector('[data-cart-body]');
    $('[data-cart-body]').replaceWith(next);
    const c = $('[data-cart-count]'); c.textContent = next.dataset.count; c.hidden = next.dataset.count === '0';
  }
  const post = async (path, body) => {
    const r = await fetch(`${base}/${path}`, { method: 'POST', headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' }, body });
    const data = await r.json(); if (!r.ok) throw new Error(data.description || data.message || ''); return data;
  };
  document.addEventListener('submit', async (e) => {
    const form = e.target.closest('[data-buy]'); if (!form) return;
    e.preventDefault();
    const err = $('[data-buy-error]', form); const btn = $('[type=submit]', form); err.hidden = true; btn.classList.add('is-busy');
    try {
      const body = new FormData(form); body.append('sections', 'cart-drawer');
      const data = await post('cart/add.js', body);
      putCart(data.sections['cart-drawer']); $('#quick').close(); show($('#cart')); say(window.anaqa.added);
    } catch (x) { err.textContent = x.message || window.anaqa.failed; err.hidden = false; }
    btn.classList.remove('is-busy');
  });
  document.addEventListener('invalid', (e) => {
    const form = e.target.closest?.('[data-buy]'); if (!form) return;
    e.preventDefault(); const err = $('[data-buy-error]', form); err.textContent = window.anaqa.choose; err.hidden = false;
    $('input:not(:disabled)[type=radio],select', form)?.focus({ preventScroll: true });
  }, true);
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-line]'); if (!b) return;
    const box = $('[data-cart-body]'); box.classList.add('is-busy');
    try {
      const body = new FormData(); body.append('line', b.dataset.line); body.append('quantity', b.dataset.to); body.append('sections', 'cart-drawer');
      const data = await post('cart/change.js', body); putCart(data.sections['cart-drawer']); $('[data-cart-body] button').focus();
    } catch (x) { box.classList.remove('is-busy'); const p = $('[data-cart-error]'); p.textContent = x.message || window.anaqa.failed; p.hidden = false; }
  });

  /* a chosen size: price, size table row, bar at the bottom */
  document.addEventListener('change', (e) => {
    const form = e.target.closest('[data-buy]'); if (!form || e.target.name !== 'id') return;
    $('[data-buy-error]', form).hidden = true;
    const piece = form.closest('[data-piece]'); if (!piece) return;
    const name = e.target.nextElementSibling?.textContent.trim();
    $$('.chart tr[data-size]', piece).forEach((r) => r.classList.toggle('is-on', r.dataset.size === name));
    const add = $('[data-bar-add]'); if (add) { add.textContent = `${add.dataset.add}${name ? ` · ${name}` : ''}`; if (e.target.dataset.price) $('[data-bar-price]').textContent = e.target.dataset.price; }
  });
  document.addEventListener('click', (e) => { const a = e.target.closest('[data-open-fold]'); const f = a && $(a.getAttribute('href')); if (f) { e.preventDefault(); f.open = true; f.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' }); $('summary', f).focus({ preventScroll: true }); } });
  const bar = $('[data-buybar]');
  if (bar) {
    const form = $('[data-piece] [data-buy]');
    new IntersectionObserver(([x]) => { const on = !x.isIntersecting; bar.classList.toggle('is-on', on); bar.inert = !on; bar.setAttribute('aria-hidden', String(!on)); }).observe($('[type=submit]', form));
    $('[data-bar-add]').addEventListener('click', () => { if (!form.checkValidity()) { form.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' }); } form.requestSubmit(); });
  }

  /* with or without hijab */
  const setModel = (m) => { root.dataset.model = m; try { localStorage.setItem('anaqa-model', m); } catch { /* storage is off */ } $$('[data-model-switch] input').forEach((i) => { i.checked = i.value === m; }); };
  $$('[data-model-switch]').forEach((f) => f.addEventListener('change', (e) => setModel(e.target.value)));
  setModel(root.dataset.model);
  $$('[data-model-link]').forEach((a) => a.addEventListener('click', () => setModel(a.dataset.modelLink)));

  /* the top line gets a soft ground once the first screen is behind it */
  let was = scrollY; const past = () => { const first = $('.studio,.stage__scene,.stage__photo'); const b = document.body.classList; const y = scrollY; const out = !first || first.getBoundingClientRect().bottom < 90; b.toggle('is-past', out); if (Math.abs(y - was) > 6 || !out) { b.toggle('is-down', out && y > was && y > 160); was = y; } };
  addEventListener('scroll', past, { passive: true }); past();

  /* the studio: silk opens on a row of women; scrolling lifts them onto a spiral stair; silk closes again */
  const read = (els) => els.filter((e) => e.dataset.src).map((e) => ({ el: e, src: e.dataset.src, tint: (e.dataset.tint || '1 1 1').split(' ').map(Number) }));
  $$('[data-studio]').forEach((box) => {
    const flat = () => box.classList.add('is-flat'); const cast = read($$('[data-one]', box)); const n = cast.length;
    const all = $$('[data-one]', box); const outfits = $$('[data-outfit]', box); if (n < 3 || !window.AnaqaStudio) { flat(); return; }
    const panel = cast.map((c) => outfits[all.indexOf(c.el)]); const canvas = $('canvas', box); let scene; let at = 0; let near = false; let lead = -1; let k = 0; let stair = false; let opened = false;
    const dots = $$('[data-dot]', box); const wrap = (i) => ((i % n) + n) % n;
    try { scene = window.AnaqaStudio(canvas, cast, { calm: calm.matches, flip: document.dir === 'rtl', lost: flat, after: (S, rects) => {
      const c = rects.find((q) => Math.abs(q.d) < 0.5); dots.forEach((d, i) => { const show = near && !stair && c && S.near > 0.8 && (i === 0 || $('.outfit__piece--also', panel[lead])); d.classList.toggle('is-on', Boolean(show)); if (show) { d.style.left = `${(c.x + c.w * (i ? 0.62 : 0.6)) * 100}%`; d.style.top = `${(c.y + c.h * (i ? 0.66 : 0.31)) * 100}%`; } });
    } }); } catch { scene = null; }
    if (!scene) { flat(); return; }
    box.classList.add('is-live');
    const name = (i, tell) => { i = wrap(i); if (i === lead) return; lead = i; all.forEach((a) => a.classList.toggle('is-on', a === cast[i].el)); $('[data-studio-now]', box).textContent = i + 1; if (tell) say($('h2', cast[i].el).textContent.trim()); if (near) outfit(); };
    const outfit = () => { box.classList.toggle('is-near', near); panel.forEach((p, i) => { const on = near && i === lead; p.classList.toggle('is-on', on); p.inert = !on; }); };
    const go = (i, tell) => { at = i; scene.set({ at, drag: 0 }); name(at, tell); };
    const see = (v) => { if (near === v) return; near = v; scene.set({ near: v ? 1 : 0 }); outfit(); if (v) $('[data-leave]', panel[lead]).focus({ preventScroll: true }); else if (box.contains(document.activeElement)) $('[data-see]', cast[lead].el).focus({ preventScroll: true }); };
    const quick = (i) => { const b = document.createElement('button'); b.dataset.quick = $('h2 a', cast[wrap(i)].el).getAttribute('href'); b.hidden = true; box.append(b); b.click(); b.remove(); };
    /* where the page is scrolled to decides the scene */
    const place = () => {
      const r = box.getBoundingClientRect(); const h = canvas.clientHeight || innerHeight; const y = Math.max(0, -r.top) / h; const span = 0.42; const end = 0.75 + (n - 1) * span;
      stair = y > 0.2; k = Math.min(n - 1, Math.max(0, (y - 0.7) / span)); { const f = k % 1; const q = Math.min(1, Math.max(0, (f - 0.22) / 0.56)); k = Math.floor(k) + q * q * (3 - 2 * q); } if (y > 0.12 && near) see(false);
      const shut = Math.min(1, Math.max(0, (y - end - 0.15) / 0.75)); const mark = opened ? 1 - shut : 0;
      scene.set({ stair: Math.min(1, Math.max(0, (y - 0.04) / 0.62)), step: at + k, open: mark });
      box.classList.toggle('is-stair', stair); box.classList.toggle('is-end', shut > 0.72); if (stair) name(Math.round(at + k)); else name(at);
    };
    addEventListener('scroll', place, { passive: true }); addEventListener('resize', place);
    name(0); place();
    const order = cast.map((_, i) => i).sort((a, b) => Math.min(a, n - a) - Math.min(b, n - b));
    const first = Promise.all(order.slice(0, 5).map(scene.load)); first.then(() => order.slice(5).forEach(scene.load));
    const late = -box.getBoundingClientRect().top > innerHeight * 0.3; const begin = () => { if (opened) return; opened = true; scene.set({ slow: !late && !calm.matches }); if (calm.matches || late) scene.now.open = 1; place(); box.classList.remove('is-closed'); setTimeout(() => scene.set({ slow: false }), 4200); };
    Promise.race([Promise.all([first, new Promise((f) => { setTimeout(f, calm.matches || late ? 0 : 900); })]), new Promise((f) => { setTimeout(f, 5000); })]).then(begin);
    new IntersectionObserver(([x]) => scene.play(x.isIntersecting)).observe(box);
    /* hands */
    $$('[data-walk]', box).forEach((b) => b.addEventListener('click', () => go(at + Number(b.dataset.walk), true)));
    box.addEventListener('click', (e) => { if (e.target.closest('[data-see]')) { if (stair) quick(lead); else see(true); } if (e.target.closest('[data-leave]')) see(false); if (e.target.closest('[data-dot="0"]')) $('.buy input:not(:disabled),.buy button', panel[lead])?.focus(); if (e.target.closest('[data-dot="1"]')) $('[data-quick]', panel[lead])?.click(); });
    box.addEventListener('keydown', (e) => { if (e.key === 'Escape' && near) see(false); });
    let x0 = null; let y0; let moved = 0; let t0;
    canvas.addEventListener('pointerdown', (e) => { x0 = e.clientX; y0 = e.clientY; moved = 0; t0 = e.timeStamp; });
    addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse') { const r = canvas.getBoundingClientRect(); scene.set({ px: ((e.clientX - r.left) / r.width - 0.5) * 2, py: ((e.clientY - r.top) / r.height - 0.5) * 2 }); if (e.target === canvas) canvas.style.cursor = scene.hit((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height) ? 'pointer' : ''; }
      if (x0 === null || stair) return; const dx = e.clientX - x0; moved = Math.max(moved, Math.abs(dx), Math.abs(e.clientY - y0)); if (moved > 6 && !near) { scene.set({ drag: -dx / (canvas.clientWidth * (innerWidth < 760 ? 0.42 : 0.17)) }); name(Math.round(at + scene.goal.drag)); }
    });
    const drop = (e) => { if (x0 === null) return; const dx = e.clientX - x0; const quickly = Math.abs(dx) > 30 && e.timeStamp - t0 < 260; x0 = null; const d = scene.goal.drag; if (near) { if (Math.abs(dx) > 45) go(at + (dx < 0 ? 1 : -1), true); return; } go(at + (Math.round(d) || (quickly ? Math.sign(-dx) : 0)), moved > 6); };
    addEventListener('pointerup', drop); addEventListener('pointercancel', () => { x0 = null; scene.set({ drag: 0 }); });
    canvas.addEventListener('click', (e) => {
      if (moved > 6) return; const r = canvas.getBoundingClientRect(); const h = scene.hit((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
      if (stair) { if (h) quick(h.i); return; } if (!h) { see(false); return; } const d = Math.round(h.d); if (d) go(at + d, true); else see(!near);
    });
    canvas.addEventListener('dragstart', (e) => e.preventDefault());
  });

  /* one piece on her own, at the top of her page */
  $$('[data-stage]').forEach((box) => {
    const c = $('canvas', box); let scene; try { scene = window.AnaqaStudio?.(c, read([box]), { calm: calm.matches, flip: document.dir === 'rtl', lost: () => box.classList.remove('is-live') }); } catch { scene = null; } if (!scene) return;
    scene.set({ open: 1, near: 1 }); scene.now.open = 1; scene.now.near = calm.matches ? 1 : 0;
    scene.load(0).then((ok) => { if (!ok) return; box.classList.add('is-live'); new IntersectionObserver(([x]) => scene.play(x.isIntersecting)).observe(box); });
    addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') scene.set({ px: (e.clientX / innerWidth - 0.5) * 2, py: (e.clientY / innerHeight - 0.5) * 2 }); });
  });

  /* one tweed, two ways: pull the line across */
  $$('[data-ways]').forEach((w) => {
    const tabs = $$('[data-way-tab]', w); const pairs = $$('[data-way]', w);
    tabs.forEach((t, i) => t.addEventListener('click', () => { tabs.forEach((x, k) => x.setAttribute('aria-pressed', String(k === i))); pairs.forEach((p, k) => p.classList.toggle('is-on', k === i)); }));
    $$('[data-duel]', w).forEach((d) => d.addEventListener('input', () => { const f = d.closest('.duel__photos'); f.style.animation = 'none'; f.style.setProperty('--cut', `${d.value}%`); }));
    if (!calm.matches) new IntersectionObserver(([x], o) => { if (x.isIntersecting) { o.disconnect(); w.classList.add('is-seen'); } }, { threshold: 0.4 }).observe($('.duels__stage', w));
  });

  /* the orbit turns only while it is on screen */
  $$('[data-orbit]').forEach((o) => new IntersectionObserver(([x]) => o.classList.toggle('is-on', x.isIntersecting)).observe(o));

  /* product photos: count them on a phone */
  const shots = $('[data-shots]'); const now = $('[data-shot-now]');
  if (shots && now) [...shots.children].forEach((s, i) => new IntersectionObserver(([x]) => { if (x.isIntersecting) now.textContent = i + 1; }, { root: shots, threshold: 0.6 }).observe(s));
  $$('[data-related]').forEach((r) => new IntersectionObserver(async ([x], o) => {
    if (!x.isIntersecting) return; o.disconnect();
    try { const t = await (await fetch(r.dataset.url)).text(); const got = new DOMParser().parseFromString(t, 'text/html').querySelector('[data-related]'); if (got) r.replaceChildren(...got.children); } catch { /* no suggestions */ }
  }, { rootMargin: '400px' }).observe(r));
})();
