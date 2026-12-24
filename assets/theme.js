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

  /* sideways swipes */
  const swipe = (el, go) => {
    let x = null; let y;
    el.addEventListener('pointerdown', (e) => { x = e.clientX; y = e.clientY; });
    addEventListener('pointerup', (e) => { if (x === null) return; const dx = e.clientX - x; const dy = e.clientY - y; x = null; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) { el.dataset.swiped = '1'; setTimeout(() => delete el.dataset.swiped, 50); go(dx < 0 ? 1 : -1); } });
    addEventListener('pointercancel', () => { x = null; });
    el.addEventListener('click', (e) => { if (el.dataset.swiped) { e.preventDefault(); e.stopPropagation(); } }, true);
    el.addEventListener('dragstart', (e) => e.preventDefault());
  };

  /* the color wardrobe */
  $$('[data-wardrobe]').forEach((w) => {
    const looks = $$('[data-look]', w); const dots = $$('[data-to-look]', w); let at = 0;
    const paint = () => { const s = getComputedStyle(looks[at]); const on = s.getPropertyValue('--on').trim(); w.style.setProperty('--stage', s.getPropertyValue('--stage')); w.style.setProperty('--on', on); root.style.setProperty('--over', s.getPropertyValue('--stage')); root.style.setProperty('--over-on', on); if (root.dataset.over) root.dataset.over = tone(); };
    const tone = () => (getComputedStyle(looks[at]).getPropertyValue('--on').trim() === '#fff' ? 'light' : 'dark');
    const go = (i) => { at = (i + looks.length) % looks.length; looks.forEach((l, k) => { l.classList.toggle('is-on', k === at); }); dots.forEach((d, k) => d.setAttribute('aria-pressed', String(k === at))); [at + 1, at - 1].forEach((k) => $$('img[loading=lazy]', looks[(k + looks.length) % looks.length]).forEach((im) => { im.loading = 'eager'; })); paint(); };
    if (!looks.length) return;
    dots.forEach((d, i) => d.addEventListener('click', () => go(i)));
    swipe(w, (n) => go(at + n)); go(0);
    new IntersectionObserver(([x]) => { if (x.isIntersecting) root.dataset.over = tone(); else delete root.dataset.over; }, { rootMargin: '-76px 0px 0px' }).observe(w);
  });

  /* the rail: pieces swing with the speed of the slide */
  $$('[data-rail]').forEach((r) => {
    const box = $('[data-rail-scroll]', r); const items = $$('[data-hang]', r).map((el, i) => ({ el, a: 0, v: 0, k: 0.052 + (i % 4) * 0.006 }));
    let last = box.scrollLeft; let run = false; let push = 0;
    const tick = () => {
      const now = box.scrollLeft; push = push * 0.6 + (now - last) * 0.4; last = now; let live = Math.abs(push) > 0.05;
      for (const it of items) { it.v += Math.max(-1.1, Math.min(1.1, push * 0.008)) - it.a * it.k; it.v *= 0.945; it.a = Math.max(-1.6, Math.min(1.6, it.a + it.v)); if (Math.abs(it.a) > 0.03 || Math.abs(it.v) > 0.03) live = true; it.el.style.setProperty('--sway', `${it.a.toFixed(2)}deg`); }
      if (live) requestAnimationFrame(tick); else run = false;
    };
    const wake = () => { if (!run && !calm.matches) { run = true; requestAnimationFrame(tick); } };
    box.addEventListener('scroll', wake, { passive: true });
    $$('[data-rail-go]', r).forEach((b) => b.addEventListener('click', () => { const s = Number(b.dataset.railGo) * (document.dir === 'rtl' ? -1 : 1); box.scrollBy({ left: s * box.clientWidth * 0.6, behavior: calm.matches ? 'auto' : 'smooth' }); }));
    /* mouse drag; touch uses the phone's own scrolling */
    let from = null; let start; let moved = 0; let speed = 0; let px;
    box.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' || e.button) return; from = e.clientX; px = from; start = box.scrollLeft; moved = 0; speed = 0; });
    addEventListener('pointermove', (e) => { if (from === null) return; moved = Math.max(moved, Math.abs(e.clientX - from)); if (moved > 4) box.classList.add('is-held'); speed = speed * 0.6 + (px - e.clientX) * 0.4; px = e.clientX; box.scrollLeft = start + from - e.clientX; });
    addEventListener('pointerup', () => { if (from === null) return; from = null; box.classList.remove('is-held'); const glide = () => { if (Math.abs(speed) < 0.4 || from !== null) return; box.scrollLeft += speed; speed *= 0.94; requestAnimationFrame(glide); }; if (!calm.matches) glide(); });
    box.addEventListener('click', (e) => { if (moved > 6) { e.preventDefault(); e.stopPropagation(); moved = 0; } }, true);
    box.addEventListener('dragstart', (e) => e.preventDefault());
  });

  /* try the look */
  $$('[data-lineup]').forEach((l) => {
    const people = $$('[data-person]', l); const panels = $$('[data-inlook]', l); const n = people.length; let at = 0; if (!n) return;
    const go = (i, tell) => {
      at = (i + n) % n;
      people.forEach((p, k) => {
        let d = k - at; if (d > n / 2) d -= n; if (d < -n / 2) d += n; const a = Math.abs(d);
        p.style.cssText = `--d:${Math.sign(d) * (a - 0.06 * a * a)};--a:${Math.min(a, 3)};--z:${a};--o:${a > 2 ? 0 : [1, 0.42, 0.16][a]}`;
        p.tabIndex = k === at ? 0 : -1; p.setAttribute('aria-pressed', String(k === at)); p.style.pointerEvents = a > 2 ? 'none' : '';
      });
      panels.forEach((p, k) => p.classList.toggle('is-on', k === at));
      $('[data-lineup-count]', l).textContent = `${at + 1} / ${n}`;
      if (tell) say($('.mini__name', panels[at]).textContent.trim());
    };
    people.forEach((p, i) => p.addEventListener('click', () => { if (i === at) $('[data-quick]', panels[at])?.click(); else go(i, true); }));
    $$('[data-step]', l).forEach((b) => b.addEventListener('click', () => go(at + Number(b.dataset.step), true)));
    const stage = $('[data-stage]', l);
    stage.addEventListener('keydown', (e) => { const s = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (s) { e.preventDefault(); go(at + s, true); people[at].focus({ preventScroll: true }); } });
    swipe(stage, (s) => go(at + s, true)); go(0);
  });

  /* product photos */
  const shots = $('[data-shots]');
  if (shots) {
    const thumbs = $$('[data-thumbs] a');
    thumbs.forEach((a, i) => a.addEventListener('click', (e) => { e.preventDefault(); shots.scrollTo({ left: shots.children[i].offsetLeft - shots.children[0].offsetLeft, behavior: calm.matches ? 'auto' : 'smooth' }); }));
    new Set([...shots.children]).forEach((s) => new IntersectionObserver(([x]) => { if (x.isIntersecting) thumbs.forEach((t, k) => { if (shots.children[k] === s) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current'); }); }, { root: shots, threshold: 0.6 }).observe(s));
  }
  $$('[data-related]').forEach((r) => new IntersectionObserver(async ([x], o) => {
    if (!x.isIntersecting) return; o.disconnect();
    try { const t = await (await fetch(r.dataset.url)).text(); const got = new DOMParser().parseFromString(t, 'text/html').querySelector('[data-related]'); if (got) r.replaceChildren(...got.children); } catch { /* no suggestions */ }
  }, { rootMargin: '400px' }).observe(r));
})();
