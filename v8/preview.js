/* Preview only, not part of the theme. Stands in for Shopify's cart, search and forms. */
(() => {
  const data = fetch('store.json').then((r) => r.json());
  let memory = '[]';
  const load = () => { try { return JSON.parse(localStorage.getItem('anaqa-cart-v1') || '[]'); } catch { return JSON.parse(memory); } };
  const save = (c) => { memory = JSON.stringify(c); try { localStorage.setItem('anaqa-cart-v1', memory); } catch { /* storage is off */ } };
  const parse = (h) => new DOMParser().parseFromString(h, 'text/html');
  const cash = (c) => `LE ${(c / 100).toLocaleString('en-US')}`;
  const total = (c, s) => c.reduce((n, l) => n + s.variants[l.id].price * l.quantity, 0);
  const drawer = (c, s) => {
    if (!c.length) return s.drawerEmpty;
    const d = parse(s.drawer);
    d.querySelector('[data-cart-body]').dataset.count = c.reduce((n, l) => n + l.quantity, 0);
    d.querySelector('.drawer__lines').innerHTML = c.map((l, i) => {
      const x = parse(s.variants[l.id].small); const [less, more] = x.querySelectorAll('[data-line]');
      less.dataset.line = more.dataset.line = i + 1; less.dataset.to = l.quantity - 1; more.dataset.to = l.quantity + 1;
      x.querySelector('.stepper span').textContent = l.quantity; x.querySelector('.line__row strong').textContent = cash(s.variants[l.id].price * l.quantity);
      return x.body.innerHTML;
    }).join('');
    d.querySelector('.drawer__total strong').textContent = cash(total(c, s));
    return d.body.innerHTML;
  };
  const real = window.fetch.bind(window);
  window.fetch = async (url, o) => {
    const m = /cart\/(add|change)\.js/.exec(String(url)); const s = await data; const part = s.parts[String(url).split('?')[0]];
    if (part) return new Response(part); if (!m) return real(url, o); const c = load(); const f = o.body;
    if (m[1] === 'add') { const id = String(f.get('id')); const l = c.find((x) => x.id === id); if (l) l.quantity += 1; else c.unshift({ id, quantity: 1 }); }
    else { const i = Number(f.get('line')) - 1; const n = Number(f.get('quantity')); if (n > 0) c[i].quantity = n; else c.splice(i, 1); }
    save(c); return new Response(JSON.stringify({ sections: { 'cart-drawer': drawer(c, s) } }), { headers: { 'content-type': 'application/json' } });
  };
  const count = (c) => { const n = c.reduce((a, l) => a + l.quantity, 0); const b = document.querySelector('[data-cart-count]'); if (b) { b.textContent = n; b.hidden = !n; } };
  const cartPage = (c, s) => {
    const main = document.querySelector('[data-preview-cart]'); if (!main) return;
    if (!c.length) { main.innerHTML = s.cartEmpty; return; }
    main.innerHTML = s.cart;
    main.querySelector('.cart__lines').innerHTML = c.map((l, i) => { const x = parse(s.variants[l.id].big); x.querySelector('.qty input').setAttribute('value', l.quantity); x.querySelector('.line__row strong').textContent = cash(s.variants[l.id].price * l.quantity); x.querySelector('.line__row a.link').dataset.previewRemove = i; return x.body.innerHTML; }).join('');
    main.querySelector('.drawer__total strong').textContent = cash(total(c, s));
  };
  const note = (text) => {
    let d = document.getElementById('preview-note');
    if (!d) { d = document.createElement('dialog'); d.id = 'preview-note'; d.style.cssText = 'margin:auto;max-width:24rem;padding:2rem;border:0;background:#fff;color:#1f151b'; d.innerHTML = '<p style="margin:0 0 1.25rem"></p><button class="btn" type="button">OK</button>'; d.querySelector('button').onclick = () => d.close(); document.body.append(d); }
    d.querySelector('p').textContent = text; d.showModal();
  };
  const cards = (list) => list.map((li) => ({ li, h: /product-([^"?]+)\.html/.exec(li.innerHTML)?.[1] }));
  const sortFilter = async (form) => {
    const s = await data; const ul = document.querySelector('main .cards'); const f = new FormData(form); const all = cards([...ul.children]);
    const stock = f.getAll('filter.v.availability'); const lo = Number(f.get('filter.v.price.gte') || 0) * 100; const hi = Number(f.get('filter.v.price.lte') || 1e7) * 100;
    all.forEach((x, i) => { x.li.dataset.first ??= i; const p = s.products[x.h]; x.li.style.display = ((!stock.length || stock.includes(p.available ? '1' : '0')) && p.price >= lo && p.price <= hi) ? '' : 'none'; });
    const by = { 'price-ascending': (a, b) => s.products[a.h].price - s.products[b.h].price, 'price-descending': (a, b) => s.products[b.h].price - s.products[a.h].price, 'title-ascending': (a, b) => s.products[a.h].title.localeCompare(s.products[b.h].title) }[f.get('sort_by')] || ((a, b) => a.li.dataset.first - b.li.dataset.first);
    all.sort(by).forEach((x) => ul.append(x.li)); form.querySelectorAll('details[open]').forEach((d) => { d.open = false; });
  };
  const search = async (form) => {
    const s = await data; const q = new FormData(form).get('q').trim(); if (!q) return;
    const all = parse(await (await real('collection-all.html')).text()).querySelector('main .cards'); all.classList.add('cards--all');
    cards([...all.children]).forEach((x) => { if (!`${s.products[x.h].title} ${x.h}`.toLowerCase().includes(q.toLowerCase())) x.li.remove(); });
    document.querySelector('.page-head h1').textContent = s.results.replace('{q}', q);
    const box = document.querySelector('[data-preview-results]') || Object.assign(document.createElement('div'), {}); box.dataset.previewResults = ''; form.closest('.wrap').append(box);
    if (all.children.length) box.replaceChildren(document.adoptNode(all)); else { const p = document.createElement('p'); p.className = 'empty'; p.textContent = s.none.replace('{q}', q); box.replaceChildren(p); }
  };
  HTMLFormElement.prototype.submit = function () { if (this.matches('.toolbar')) sortFilter(this); };
  addEventListener('submit', async (e) => {
    const f = e.target; if (f.matches('[data-buy]')) return; e.preventDefault(); e.stopPropagation();
    if (f.matches('.toolbar')) return sortFilter(f);
    if (f.matches('.searchbox')) return search(f);
    if (f.matches('form.cart') && e.submitter?.name === 'update') { const s = await data; const c = load(); f.querySelectorAll('.qty input').forEach((i, k) => { c[k].quantity = Number(i.value); }); const left = c.filter((l) => l.quantity > 0); save(left); cartPage(left, s); count(left); return; }
    note(f.matches('#contact') ? 'This is a preview, so the message was not sent. On the real store it goes to Anaqa.' : 'This is a preview, so ordering is off. On the real store this button opens Shopify\'s checkout.');
  }, true);
  addEventListener('click', async (e) => {
    const r = e.target.closest('[data-preview-remove]');
    if (r) { e.preventDefault(); const s = await data; const c = load(); c.splice(Number(r.dataset.previewRemove), 1); save(c); cartPage(c, s); count(c); return; }
    const a = e.target.closest('a[href]'); if (!a) return;
    if (a.matches('[href="#preview"]')) { e.preventDefault(); note('This page belongs to the real store, so it is not in the preview.'); return; }
    if (/^https?:/.test(a.getAttribute('href')) && window.parent !== window) { e.preventDefault(); window.parent.postMessage({ anaqaOpen: a.href }, '*'); }
  });
  addEventListener('DOMContentLoaded', async () => {
    const c = load(); count(c); const s = await data; cartPage(c, s);
    if (c.length) document.querySelector('[data-cart-body]').replaceWith(parse(drawer(c, s)).querySelector('[data-cart-body]'));
  });
})();

/* Preview only: compare the two hangers of v8 */
addEventListener('DOMContentLoaded', () => {
  const box = document.querySelector('[data-rail][data-hanger]'); if (!box) return;
  const css = document.createElement('style'); css.textContent = '.pick{position:absolute;z-index:3;top:4.45rem;right:calc(var(--side) - .3rem);display:flex;align-items:center;gap:.3rem;color:var(--soft);font-size:.875rem}.pick button{width:2rem;height:2rem;border:1px solid var(--hair);border-radius:50%;background:none;color:var(--ink);font:inherit}.pick [aria-pressed=true]{background:var(--ink);color:var(--page)}@media (min-width:60em){.pick{top:5.35rem;right:auto;left:50%;transform:translateX(-50%);font-size:1rem}}'; document.head.append(css);
  const pick = document.createElement('div'); pick.className = 'pick'; pick.setAttribute('role', 'group'); pick.setAttribute('aria-label', 'Hanger'); pick.innerHTML = '<span aria-hidden="true">Hanger</span><button type="button" data-h="gold" aria-label="Hanger 1, gold wire">1</button><button type="button" data-h="wood" aria-label="Hanger 2, wooden bar">2</button>'; box.append(pick);
  const set = (h) => { box.dataset.hanger = h; pick.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.h === h))); box.querySelector('[data-scene]').dispatchEvent(new Event('rail:size')); try { localStorage.setItem('anaqa-hanger', h); } catch { /* storage is off */ } };
  let was = 'gold'; try { was = localStorage.getItem('anaqa-hanger') || was; } catch { /* storage is off */ } set(was); pick.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) set(b.dataset.h); });
});
