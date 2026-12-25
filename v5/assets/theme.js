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
  let was = scrollY; const past = () => { const first = $('.rail,.stage__scene,.stage__photo'); const b = document.body.classList; const y = scrollY; const out = !first || first.getBoundingClientRect().bottom < 90; b.toggle('is-past', out || y > 90); if (Math.abs(y - was) > 6 || y < 90) { b.toggle('is-down', y > was && y > 90); was = y; } };
  addEventListener('scroll', past, { passive: true }); past();

  /* the rail: swipe to slide the clothes, and the one in the middle turns to face you */
  const shape = (e) => ({ el: e, src: e.dataset.src, shape: window.AnaqaHang?.[e.dataset.hang] });
  const hands = (canvas, rail, { tap, quick } = {}) => {
    let p = null; let x0 = 0; let far = 0; let side = false; let id;
    canvas.addEventListener('pointerdown', (e) => { if (e.button) return; p = [e.clientX, e.timeStamp]; x0 = e.clientX; far = 0; side = false; id = e.pointerId; });
    addEventListener('pointermove', (e) => { if (!p) { if (tap && e.target === canvas && e.pointerType === 'mouse') canvas.style.cursor = rail.pick(e.clientX, e.clientY) > -1 ? 'pointer' : ''; return; } if (e.pointerId !== id) return; far = Math.max(far, Math.abs(e.clientX - x0)); if (!side && far > 5) { side = true; p = [e.clientX, e.timeStamp]; rail.grab(); quick?.(); } if (side) { rail.pull(e.clientX - p[0], Math.max(0.004, (e.timeStamp - p[1]) / 1000)); p = [e.clientX, e.timeStamp]; } });
    const end = (e) => { if (!p || e.pointerId !== id) return; p = null; if (side) rail.drop(); }; addEventListener('pointerup', end); addEventListener('pointercancel', end);
    canvas.addEventListener('click', (e) => { if (far < 6) tap?.(rail.pick(e.clientX, e.clientY)); }); canvas.addEventListener('dragstart', (e) => e.preventDefault());
  };
  $$('[data-rail]').forEach((box) => {
    const flat = () => { box.classList.remove('is-live'); box.classList.add('is-flat'); $$('[data-tag]', box).forEach((t) => { t.inert = false; }); }; const canvas = $('canvas', box); const list = $$('[data-tag][data-hang]', box).map(shape).filter((x) => x.shape); let rail = null; let lead = -1; let told = false;
    const tags = $$('[data-tag]', box);
    const change = (i) => { lead = i; tags.forEach((t) => { const on = i > -1 && t === list[i].el; t.classList.toggle('is-on', on); t.inert = !on; }); if (i > -1 && told) { say($('h2', list[i].el).textContent.trim()); } told = false; };
    if (list.length > 3 && window.AnaqaRail) { box.classList.add('is-live'); try { rail = window.AnaqaRail(canvas, list, { calm: calm.matches, flip: document.dir === 'rtl', lost: flat, change, wall: [0.925, 0.918, 0.908], view: (a) => (a < 1 ? { height: Math.max(1.62, 0.96 / a), top: 0.235 } : { height: 1.74, top: 0.23 }) }); } catch { rail = null; } }
    if (!rail) { flat(); return; }
    tags.forEach((t) => { t.inert = true; });
    hands(canvas, rail, { tap: (i) => { if (i < 0) return; if (i === lead) location.href = $('h2 a', list[i].el).href; else { told = true; rail.go(i); } } });
    $$('[data-walk]', box).forEach((b) => b.addEventListener('click', () => { told = true; rail.by(Number(b.dataset.walk)); }));
    $$('[data-only]', box).forEach((b) => b.addEventListener('click', () => { $$('[data-only]', box).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); const k = b.dataset.only; told = true; const some = list.map((x, i) => (x.el.dataset.in.split(' ').includes(k) ? i : -1)).filter((i) => i > -1); rail.only(k ? new Set(some) : null); if (k && some.length < 9) rail.go(some[some.length >> 1]); }));
    $$('[data-only]', box).slice(1).forEach((b) => { if (list.filter((x) => x.el.dataset.in.split(' ').includes(b.dataset.only)).length < 3) b.hidden = true; });
    let wheel = 0; canvas.addEventListener('wheel', (e) => { if (Math.abs(e.deltaX) < Math.abs(e.deltaY) * 1.2) return; e.preventDefault(); wheel += e.deltaX; if (Math.abs(wheel) > 60) { rail.by(Math.sign(wheel) * (document.dir === 'rtl' ? -1 : 1)); wheel = 0; } }, { passive: false });
    new IntersectionObserver(([x]) => rail.live(x.isIntersecting)).observe(canvas);
  });

  /* one piece on its own hanger, at the top of its page: pull it round */
  $$('[data-stage]').forEach((box) => {
    const c = $('canvas', box); const one = shape(box); let rail = null; if (one.shape && window.AnaqaRail) try { rail = window.AnaqaRail(c, [one], { solo: true, calm: calm.matches, flip: document.dir === 'rtl', lost: () => box.classList.remove('is-live'), ready: () => box.classList.add('is-live'), wall: [0.925, 0.918, 0.908], view: (a) => { const tall = one.shape.h + (one.shape.lx ? 0.12 : 0) + 0.115; const wide = box.clientWidth > 900; return { height: Math.max(tall / (wide ? 0.72 : 0.69), 0.74 / a), top: wide ? 0.17 : 0.16, x: wide ? 0.21 * (document.dir === 'rtl' ? -1 : 1) * Math.max(tall / 0.72, 0.74 / a) * a / 1.6 * 1.05 : 0 }; } }); } catch { rail = null; }
    if (!rail) return; const b = $$('[data-face]', box); const mark = () => b.forEach((x) => x.setAttribute('aria-pressed', String((x.dataset.face === '1') === (Math.abs(rail.side()) > 0.1))));
    hands(c, rail); addEventListener('pointerup', () => setTimeout(mark, 0)); b.forEach((x) => x.addEventListener('click', () => { rail.turn(x.dataset.face === '1' ? 1.08 * (document.dir === 'rtl' ? -1 : 1) : 0); mark(); }));
    new IntersectionObserver(([x]) => rail.live(x.isIntersecting)).observe(box);
  });

  /* product photos: count them on a phone */
  const shots = $('[data-shots]'); const now = $('[data-shot-now]');
  if (shots && now) [...shots.children].forEach((s, i) => new IntersectionObserver(([x]) => { if (x.isIntersecting) now.textContent = i + 1; }, { root: shots, threshold: 0.6 }).observe(s));
  $$('[data-related]').forEach((r) => new IntersectionObserver(async ([x], o) => {
    if (!x.isIntersecting) return; o.disconnect();
    try { const t = await (await fetch(r.dataset.url)).text(); const got = new DOMParser().parseFromString(t, 'text/html').querySelector('[data-related]'); if (got) r.replaceChildren(...got.children); } catch { /* no suggestions */ }
  }, { rootMargin: '400px' }).observe(r));
})();
