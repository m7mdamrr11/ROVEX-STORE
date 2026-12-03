/* ==========================================================
   ROVEX — storefront logic (vanilla JS)
   Cart · bundle pricing · product detail · order form · WhatsApp
   ========================================================== */
(() => {
  'use strict';

  /* ---------------- CONFIG (edit these) ---------------- */
  const CONFIG = {
    whatsapp: '201000836212',          // +20 10 00836212 (country code + number, digits only)
    storageKey: 'rovex_cart_v1',
    maxUnits: 12,
    list: 1400,                        // original price per piece (before discount)
    offers: { 1: 1200, 2: 2200, 3: 3000 } // discounted EGP price for 1 / 2 / 3 tracksuits
  };

  const SIZES = ['M', 'L', 'XL', 'XXL'];

  // ONE product, three colors. Each color gets its own card.
  // Photos: drop files next to index.html using these names. Missing photos show a placeholder tinted in the color's shade.
  const PRODUCT = {
    id: 'rovex-tracksuit',
    name: 'ROVEX Tracksuit',
    desc: 'The ROVEX tracksuit. Clean lines, a relaxed athletic fit and a soft, structured feel built for everyday movement. Choose your shade and your size.',
    colors: [
      { name: 'Black',         hex: '#0A0A0A', ink: 'rgba(255,255,255,.16)', full: 'black.png', details: ['b1.jpeg', 'b2.jpeg', 'b3.jpeg'] },
      { name: 'Light Gray',    hex: '#C8C8CB', ink: 'rgba(0,0,0,.16)',       full: 'lightgrayy.png', details: ['l2.png', 'l1.png', 'l3.png'] },
      { name: 'Charcoal Gray', hex: '#3A3B3E', ink: 'rgba(255,255,255,.16)', full: 'Charcoal Gray.png', details: ['c1.jpeg', 'c2.jpeg', 'c3.jpeg'] }
    ]
  };
  const PRODUCTS = [PRODUCT];
  // Captions for the three detail images shown under the full photo (edit freely)
  const DETAIL_LABELS = ['Close-up 01', 'Close-up 02', 'Close-up 03'];

  const FEATURES = ['Premium quality fabric', 'Comfortable, modern fit', 'Jacket + pants set', 'Sizes M, L, XL, XXL'];

  // Sample policy answers — confirm these match your real policies
  const FAQS = [
    { q: 'How do I choose my size?', a: 'ROVEX tracksuits come in M, L, XL and XXL with a relaxed athletic fit. If you are between two sizes, we recommend going up for extra comfort. Message us on WhatsApp if you need help choosing.' },
    { q: 'How long does shipping take?', a: 'We deliver across all Egyptian governorates. Delivery time and shipping fee are confirmed with you on WhatsApp when we finalize your order.' },
    { q: 'What payment methods are available?', a: 'We confirm payment details with you on WhatsApp when we finalize your order. Cash on delivery is available.' },
    { q: 'What is your return and exchange policy?', a: 'If the size is not right, contact us after receiving your order and we will help with an exchange according to our exchange policy.' },
    { q: 'How do I place an order?', a: 'Choose your tracksuits and offer, fill in the order form and tap Confirm Order. Your order opens in WhatsApp and we complete it with you from there.' },
    { q: 'Can I mix colors and sizes in an offer?', a: 'Yes. In the order form you choose the color and size for each tracksuit separately, and the bundle price is applied automatically.' }
  ];

  const GOVERNORATES = ['Cairo', 'Giza', 'Alexandria', 'Qalyubia', 'Port Said', 'Suez', 'Dakahlia', 'Sharqia', 'Gharbia', 'Monufia', 'Beheira', 'Kafr El Sheikh', 'Damietta', 'Ismailia', 'Fayoum', 'Beni Suef', 'Minya', 'Assiut', 'Sohag', 'Qena', 'Luxor', 'Aswan', 'Red Sea', 'New Valley', 'Matrouh', 'North Sinai', 'South Sinai'];

  /* ---------------- Helpers ---------------- */
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const fmt = n => n.toLocaleString('en-US') + ' EGP';
  const byId = id => PRODUCTS.find(p => p.id === id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const scrollToEl = sel => { const el = $(sel); if (el) el.scrollIntoView({ behavior: 'smooth' }); };
  const media = (src, alt, extra = '') =>
    `<i class="fa-solid fa-shirt ph-icon"></i><img src="${esc(src)}" alt="${esc(alt)}" ${extra} onerror="this.remove()">`;

  /** Bundle pricing: every full set of 3 = 3,000; leftover 2 = 2,200; leftover 1 = 1,200 (original price 1,400 each) */
  function priceFor(n) {
    const o = CONFIG.offers;
    const threes = Math.floor(n / 3), rem = n % 3;
    return threes * o[3] + (rem === 2 ? o[2] : rem === 1 ? o[1] : 0);
  }
  const fullPrice = n => n * CONFIG.list;
  /** Before/after price markup: crossed-out original + discounted price */
  const priceHTML = n => `<s class="was">${fmt(fullPrice(n))}</s><b class="now">${fmt(priceFor(n))}</b>`;

  // Small style block for the before/after prices (move to style.css if you prefer)
  (() => {
    const st = document.createElement('style');
    st.textContent = `
      .was{color:#8a8a8a;text-decoration:line-through;text-decoration-thickness:1.5px;font-weight:500;font-size:.78em;line-height:1.2;white-space:nowrap}
      .now{font-weight:inherit;color:inherit;white-space:nowrap}
      .price,.pd-price{display:flex;flex-direction:column;align-items:flex-end;gap:2px}
      .pd-price{align-items:flex-start}
      .pick span{display:flex;flex-direction:column;align-items:center;gap:2px}
      .o-was{display:block;margin-bottom:2px}
      .o-was .was{font-size:1rem}
      .disc-badge{display:inline-block;margin-top:4px;padding:2px 8px;border-radius:999px;background:#c62828;color:#fff;font-size:.68rem;font-weight:700;letter-spacing:.04em}
    `;
    document.head.appendChild(st);
  })();
  const offerLabel = n => ({ 1: 'One Tracksuit', 2: 'Two Tracksuits', 3: 'Three Tracksuits' }[n] || `${n} Tracksuits (bundle pricing)`);

  /* ---------------- State ---------------- */
  // cart = one entry per tracksuit unit: { pid, color, size }
  let cart = loadCart();
  const cardSel = Object.fromEntries(PRODUCT.colors.map(c => [c.name, ''])); // selected size per color card
  let detail = { color: PRODUCT.colors[0].name, size: '', qty: 1, img: 0 };

  function validUnit(u) {
    const p = u && byId(u.pid);
    return !!p && p.colors.some(c => c.name === u.color) && (u.size === '' || SIZES.includes(u.size));
  }
  function loadCart() {
    try {
      const d = JSON.parse(localStorage.getItem(CONFIG.storageKey));
      return Array.isArray(d) ? d.filter(validUnit).slice(0, CONFIG.maxUnits) : [];
    } catch { return []; }
  }
  function saveCart() { try { localStorage.setItem(CONFIG.storageKey, JSON.stringify(cart)); } catch { /* storage unavailable */ } }

  /* ---------------- Cart operations ---------------- */
  function addUnits(pid, color, size, qty) {
    const room = CONFIG.maxUnits - cart.length;
    if (room <= 0) return toast(`Maximum ${CONFIG.maxUnits} tracksuits per order`), false;
    const n = Math.min(qty, room);
    for (let i = 0; i < n; i++) cart.push({ pid, color, size });
    commit();
    if (n < qty) toast(`Only ${n} added — maximum ${CONFIG.maxUnits} per order`);
    return true;
  }
  function setCount(n) {
    n = Math.max(0, Math.min(CONFIG.maxUnits, n));
    if (n < cart.length) cart = cart.slice(0, n);
    while (cart.length < n) {
      const last = cart[cart.length - 1] || { pid: PRODUCTS[0].id, color: PRODUCTS[0].colors[0].name };
      cart.push({ pid: last.pid, color: last.color, size: '' });
    }
    commit();
  }
  const key = u => `${u.pid}|${u.color}|${u.size}`;

  /** Re-render everything that depends on the cart */
  function commit({ rows = true } = {}) {
    saveCart();
    renderBadge();
    renderDrawer();
    renderOrderSummary(rows);
    renderSticky();
  }

  /* ---------------- Toast ---------------- */
  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
  }

  /* ---------------- Reveal on scroll ---------------- */
  const revealIO = 'IntersectionObserver' in window
    ? new IntersectionObserver(entries => entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('in'); revealIO.unobserve(e.target); }
      }), { threshold: .12, rootMargin: '0px 0px -40px 0px' })
    : null;
  function observeReveal(root = document) {
    $$('.reveal:not(.in)', root).forEach(el => revealIO ? revealIO.observe(el) : el.classList.add('in'));
  }

  /* ---------------- Featured collection (one card per color) ---------------- */
  const grid = $('#productGrid');
  const P = PRODUCT;
  const colorOf = name => P.colors.find(c => c.name === name) || P.colors[0];
  const tint = c => `style="--c:${c.hex};--ink:${c.ink}"`;
  const mediaFor = (c, src = c.full, alt = '', extra = '') => media(src, alt || `${P.name} — ${c.name}`, extra);

  function swatchesHTML(active) {
    return P.colors.map(c =>
      `<button type="button" class="sw ${c.name === active ? 'on' : ''}" data-color="${esc(c.name)}" style="--c:${c.hex}" aria-label="${esc(c.name)}" title="${esc(c.name)}"></button>`
    ).join('');
  }
  const sizesHTML = active => SIZES.map(s => `<button type="button" class="sz ${s === active ? 'on' : ''}" data-size="${s}">${s}</button>`).join('');

  function renderGrid() {
    grid.innerHTML = P.colors.map(c => `
      <article class="card reveal" data-color="${esc(c.name)}">
        <button type="button" class="card-media media tint" ${tint(c)} data-a="details" aria-label="View ${esc(c.name)} details">
          ${mediaFor(c, c.full, `${P.name} in ${c.name}`, 'loading="lazy"')}
        </button>
        <div class="card-body">
          <div class="card-top">
            <div>
              <span class="eyebrow-sm">${esc(P.name)}</span>
              <h3><span class="chip" style="--c:${c.hex}"></span>${esc(c.name)}</h3>
            </div>
            <span class="price">${priceHTML(1)}</span>
          </div>
          <div class="sizes" role="group" aria-label="Select size">${sizesHTML(cardSel[c.name])}</div>
          <button type="button" class="btn btn-primary btn-block" data-a="add"><i class="fa-solid fa-bag-shopping"></i> Add to Cart</button>
        </div>
      </article>`).join('');
    observeReveal(grid);
  }

  grid.addEventListener('click', e => {
    const card = e.target.closest('.card');
    if (!card) return;
    const cname = card.dataset.color;

    const sz = e.target.closest('.sz');
    if (sz) {
      cardSel[cname] = cardSel[cname] === sz.dataset.size ? '' : sz.dataset.size;
      $$('.sz', card).forEach(b => b.classList.toggle('on', b.dataset.size === cardSel[cname]));
      return;
    }
    const act = e.target.closest('[data-a]')?.dataset.a;
    if (act === 'details') {
      detail = { color: cname, size: cardSel[cname], qty: 1, img: 0 };
      renderDetail();
      scrollToEl('#product');
    }
    if (act === 'add') {
      if (!cardSel[cname]) {
        const box = $('.sizes', card);
        box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake');
        return toast('Please select a size first');
      }
      if (addUnits(P.id, cname, cardSel[cname], 1)) { pulseBadge(); toast(`${cname} tracksuit added to your bag`); }
    }
  });

  /* ---------------- Product detail ---------------- */
  const detailEl = $('#detail');

  function renderDetail() {
    const c = colorOf(detail.color);
    detailEl.innerHTML = `
      <div class="pd-grid">
        <div class="pd-gallery">
          <button type="button" class="pd-main media tint" ${tint(c)} data-lb="0" aria-label="Zoom full photo">
            ${mediaFor(c, c.full, `${P.name} — ${c.name}, full look`)}
            <span class="cap">Full look</span>
            <span class="zoom"><i class="fa-solid fa-expand"></i></span>
          </button>
          <div class="pd-details">
            ${c.details.map((src, i) => `
            <button type="button" class="pd-detail media tint" ${tint(c)} data-lb="${i + 1}" aria-label="Zoom ${DETAIL_LABELS[i]}">
              ${media(src, `${P.name} — ${c.name}, ${DETAIL_LABELS[i]}`)}
              <span class="cap">${DETAIL_LABELS[i]}</span>
            </button>`).join('')}
          </div>
        </div>
        <div class="pd-info">
          <div>
            <p class="eyebrow">The ROVEX Tracksuit</p>
            <h3>${esc(c.name)}</h3>
          </div>
          <p class="pd-price">${priceHTML(1)}<span class="disc-badge">SAVE ${fmt(fullPrice(1) - priceFor(1))}</span></p>
          <p class="pd-desc">${esc(P.desc)}</p>
          <div class="opt">
            <span class="label">Color — <b>${esc(c.name)}</b></span>
            <div class="swatches">${swatchesHTML(c.name)}</div>
          </div>
          <div class="opt">
            <span class="label">Size</span>
            <div class="sizes" id="pdSizes">${sizesHTML(detail.size)}</div>
            <a class="help-link" href="https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent('Hi ROVEX, I need help choosing my size.')}" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp"></i> Not sure about your size? Ask us on WhatsApp</a>
          </div>
          <div class="opt">
            <span class="label">Quantity</span>
            <div class="stepper">
              <button type="button" data-a="dminus" aria-label="Decrease"><i class="fa-solid fa-minus"></i></button>
              <output>${detail.qty}</output>
              <button type="button" data-a="dplus" aria-label="Increase"><i class="fa-solid fa-plus"></i></button>
            </div>
          </div>
          <button type="button" class="btn btn-primary btn-block btn-lg" data-a="dadd"><i class="fa-solid fa-bag-shopping"></i> Add to Cart — ${fmt(priceFor(detail.qty))}</button>
          <ul class="feats">${FEATURES.map(f => `<li><i class="fa-solid fa-square"></i>${f}</li>`).join('')}</ul>
        </div>
      </div>`;
  }

  detailEl.addEventListener('click', e => {
    const lbEl = e.target.closest('[data-lb]');
    if (lbEl) { if (lbEl.querySelector('img')) openLB(+lbEl.dataset.lb); return; }
    const sw = e.target.closest('.sw');
    if (sw) { detail.color = sw.dataset.color; detail.img = 0; return renderDetail(); }
    const sz = e.target.closest('.sz');
    if (sz) { detail.size = detail.size === sz.dataset.size ? '' : sz.dataset.size; return renderDetail(); }
    const act = e.target.closest('[data-a]')?.dataset.a;
    if (act === 'dminus') { detail.qty = Math.max(1, detail.qty - 1); renderDetail(); }
    if (act === 'dplus') { detail.qty = Math.min(CONFIG.maxUnits, detail.qty + 1); renderDetail(); }
    if (act === 'dadd') {
      if (!detail.size) {
        const box = $('#pdSizes');
        box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake');
        return toast('Please select a size first');
      }
      if (addUnits(P.id, detail.color, detail.size, detail.qty)) {
        pulseBadge();
        toast(`${detail.qty} × ${detail.color} tracksuit added to your bag`);
      }
    }
  });

  /* ---------------- Offers ---------------- */
  function renderOffers() {
    const o = CONFIG.offers;
    const cards = [
      { n: 1, title: 'One Tracksuit', perks: ['Choose any color', 'Choose your size'] },
      { n: 2, title: 'Two Tracksuits', perks: ['Mix colors & sizes', 'Better price per piece'] },
      { n: 3, title: 'Three Tracksuits', perks: ['Mix colors & sizes', 'Lowest price per piece', 'The complete rotation'], best: true }
    ];
    $('#offerGrid').innerHTML = cards.map(c => {
      const save = fullPrice(c.n) - o[c.n];
      const per = Math.round(o[c.n] / c.n);
      return `
      <article class="offer reveal ${c.best ? 'best' : ''}">
        ${c.best ? '<span class="ribbon">Best Value</span>' : ''}
        <span class="pieces">0${c.n}</span>
        <h3>${c.title}</h3>
        <div>
          <span class="o-was"><s class="was">${fullPrice(c.n).toLocaleString('en-US')} EGP</s></span>
          <div class="o-price">${o[c.n].toLocaleString('en-US')}<small>EGP</small></div>
          <p class="o-per">${per.toLocaleString('en-US')} EGP per tracksuit</p>
        </div>
        ${save > 0 ? `<span class="o-save">Save ${save.toLocaleString('en-US')} EGP</span>` : ''}
        <ul>${c.perks.map(x => `<li><i class="fa-solid fa-check"></i>${x}</li>`).join('')}</ul>
        <button type="button" class="btn btn-primary btn-block" data-offer="${c.n}">Choose This Offer</button>
      </article>`;
    }).join('');
    observeReveal($('#offerGrid'));
  }
  $('#offerGrid').addEventListener('click', e => {
    const b = e.target.closest('[data-offer]');
    if (!b) return;
    setCount(+b.dataset.offer);
    toast(`${offerLabel(+b.dataset.offer)} selected`);
    scrollToEl('#order');
  });

  /* ---------------- FAQ ---------------- */
  function renderFaq() {
    const list = $('#faqList');
    list.innerHTML = FAQS.map((f, i) => `
      <div class="faq-item reveal">
        <button type="button" class="faq-q" aria-expanded="false" aria-controls="faq-a-${i}">${esc(f.q)}<i class="fa-solid fa-plus"></i></button>
        <div class="faq-a" id="faq-a-${i}"><div><p>${esc(f.a)}</p></div></div>
      </div>`).join('');
    list.addEventListener('click', e => {
      const btn = e.target.closest('.faq-q');
      if (!btn) return;
      const item = btn.parentElement, open = !item.classList.contains('open');
      $$('.faq-item.open', list).forEach(x => { x.classList.remove('open'); $('.faq-q', x).setAttribute('aria-expanded', 'false'); });
      item.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', String(open));
    });
    observeReveal(list);
  }

  /* ---------------- Cart badge & drawer ---------------- */
  function renderBadge() {
    const b = $('#cartBadge');
    b.textContent = cart.length;
    b.classList.toggle('show', cart.length > 0);
  }
  function pulseBadge() {
    const b = $('#cartBadge');
    b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
  }

  function totals(n) {
    const total = priceFor(n), sub = fullPrice(n);
    return { total, sub, save: sub - total };
  }

  function renderDrawer() {
    const body = $('#drawerBody'), foot = $('#drawerFoot');
    $('#drawerCount').textContent = cart.length ? `(${cart.length})` : '';
    if (!cart.length) {
      body.innerHTML = `<div class="drawer-empty"><div><i class="fa-solid fa-bag-shopping"></i><p>Your bag is empty.</p><a href="#collection" class="btn btn-ghost" data-close>Browse Collection</a></div></div>`;
      foot.hidden = true;
      return;
    }
    foot.hidden = false;
    const groups = new Map();
    cart.forEach(u => { const k = key(u); groups.set(k, { u, n: (groups.get(k)?.n || 0) + 1 }); });
    body.innerHTML = [...groups.entries()].map(([k, g]) => {
      const p = byId(g.u.pid);
      return `
      <div class="d-item" data-key="${esc(k)}">
        <div class="d-thumb media tint" ${tint(colorOf(g.u.color))}>${mediaFor(colorOf(g.u.color))}</div>
        <div class="d-info">
          <h4>${esc(p.name)}</h4>
          <small>${esc(g.u.color)} · ${g.u.size ? esc(g.u.size) : 'Size not selected'}</small>
          <div class="stepper">
            <button type="button" data-a="dec" aria-label="Decrease"><i class="fa-solid fa-minus"></i></button>
            <output>${g.n}</output>
            <button type="button" data-a="inc" aria-label="Increase"><i class="fa-solid fa-plus"></i></button>
          </div>
        </div>
        <button type="button" class="d-remove" data-a="del" aria-label="Remove"><i class="fa-regular fa-trash-can"></i></button>
      </div>`;
    }).join('');
    const t = totals(cart.length);
    $('#dSub').textContent = fmt(t.sub);
    $('#dSaveRow').hidden = t.save <= 0;
    $('#dSave').textContent = '− ' + fmt(t.save);
    $('#dTotal').textContent = fmt(t.total);
  }

  $('#drawerBody').addEventListener('click', e => {
    if (e.target.closest('[data-close]')) return closeDrawer();
    const item = e.target.closest('.d-item');
    const act = e.target.closest('[data-a]')?.dataset.a;
    if (!item || !act) return;
    const k = item.dataset.key;
    const idx = cart.map(key).lastIndexOf(k);
    if (act === 'inc') {
      if (cart.length >= CONFIG.maxUnits) return toast(`Maximum ${CONFIG.maxUnits} tracksuits per order`);
      cart.splice(idx + 1, 0, { ...cart[idx] });
    }
    if (act === 'dec' && idx > -1) cart.splice(idx, 1);
    if (act === 'del') cart = cart.filter(u => key(u) !== k);
    commit();
  });

  function openDrawer() { document.body.classList.add('drawer-open'); $('#drawer').setAttribute('aria-hidden', 'false'); }
  function closeDrawer() { document.body.classList.remove('drawer-open'); $('#drawer').setAttribute('aria-hidden', 'true'); }
  $('#cartBtn').addEventListener('click', openDrawer);
  $('#drawerClose').addEventListener('click', closeDrawer);
  $('#overlay').addEventListener('click', closeDrawer);
  $('#checkoutBtn').addEventListener('click', () => { closeDrawer(); scrollToEl('#order'); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeDrawer(); closeNav(); } });

  /* ---------------- Order form ---------------- */
  const form = $('#orderForm');
  const rowsEl = $('#unitRows');

  function renderOfferPicks() {
    const o = CONFIG.offers;
    $('#offerPicks').innerHTML = [1, 2, 3].map(n => `
      <button type="button" class="pick ${cart.length === n ? 'on' : ''}" data-n="${n}" aria-pressed="${cart.length === n}">
        ${n === 3 ? '<span class="mini">Best value</span>' : ''}
        <b>${offerLabel(n)}</b>
        <span><s class="was">${fmt(fullPrice(n))}</s><b class="now">${fmt(o[n])}</b></span>
      </button>`).join('');
  }

  function renderUnitRows() {
    if (!cart.length) {
      rowsEl.innerHTML = '<div class="units-empty">Select an offer above (or add tracksuits to your bag) to choose colors and sizes.</div>';
      return;
    }
    rowsEl.innerHTML = cart.map((u, i) => {
      const p = byId(u.pid);
      return `
      <div class="unit" data-i="${i}">
        <span class="unit-n">${String(i + 1).padStart(2, '0')}</span>
        <select data-f="color" aria-label="Tracksuit ${i + 1} color">${P.colors.map(c => `<option ${c.name === u.color ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
        <select data-f="size" aria-label="Tracksuit ${i + 1} size"><option value="">Size</option>${SIZES.map(s => `<option ${s === u.size ? 'selected' : ''}>${s}</option>`).join('')}</select>
      </div>`;
    }).join('');
  }

  function renderOrderSummary(rows = true) {
    renderOfferPicks();
    $('#orderQtyVal').textContent = cart.length;
    if (rows) renderUnitRows();
    const n = cart.length, t = totals(n);
    $('#sumOffer').textContent = n ? offerLabel(n) : 'No items yet';
    $('#sumLines').innerHTML = cart.map((u, i) =>
      `<li><span>${i + 1}. ${esc(byId(u.pid).name)} — ${esc(u.color)} / ${u.size || '—'}</span><span>${fmt(CONFIG.list)}</span></li>`).join('');
    $('#sumSub').textContent = fmt(t.sub);
    $('#sumSaveRow').hidden = t.save <= 0;
    $('#sumSave').textContent = '− ' + fmt(t.save);
    $('#sumTotal').textContent = fmt(t.total);
  }

  $('#offerPicks').addEventListener('click', e => {
    const b = e.target.closest('.pick');
    if (b) setCount(+b.dataset.n);
  });
  $('#orderQty').addEventListener('click', e => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'plus') {
      if (cart.length >= CONFIG.maxUnits) return toast(`Maximum ${CONFIG.maxUnits} tracksuits per order`);
      setCount(cart.length + 1);
    }
    if (a === 'minus' && cart.length > 1) setCount(cart.length - 1);
  });

  rowsEl.addEventListener('change', e => {
    const sel = e.target.closest('select[data-f]');
    if (!sel) return;
    const i = +sel.closest('.unit').dataset.i, f = sel.dataset.f, u = cart[i];
    u[f] = sel.value;
    sel.classList.remove('invalid');
    if (f === 'pid') u.color = byId(u.pid).colors[0].name;
    $('#unitsError').textContent = '';
    commit({ rows: f === 'pid' }); // only rebuild rows when the product (and thus its colors) changed
  });

  // Governorate list
  $('#fGov').innerHTML = '<option value="">Select governorate</option>' + GOVERNORATES.map(g => `<option>${g}</option>`).join('');

  // Clear field errors while typing
  form.addEventListener('input', e => {
    const f = e.target.closest('.field');
    if (f) { f.classList.remove('error'); const er = $('.field-error', f); if (er) er.textContent = ''; }
  });

  function normPhone(v) {
    let d = v.replace(/\D/g, '');
    if (d.startsWith('0020')) d = '0' + d.slice(4);
    else if (d.startsWith('20') && d.length === 12) d = '0' + d.slice(2);
    return d;
  }
  function setError(input, msg) {
    const f = input.closest('.field');
    f.classList.add('error');
    $('.field-error', f).textContent = msg;
  }

  function validate() {
    let firstBad = null;
    const bad = (el, msg) => { setError(el, msg); firstBad = firstBad || el; };

    const name = $('#fName'), phone = $('#fPhone'), gov = $('#fGov'), addr = $('#fAddress');
    if (name.value.trim().length < 3) bad(name, 'Please enter your full name.');
    if (!/^01[0125]\d{8}$/.test(normPhone(phone.value))) bad(phone, 'Enter a valid Egyptian mobile number (e.g. 01012345678).');
    if (!gov.value) bad(gov, 'Please select your governorate.');
    if (addr.value.trim().length < 10) bad(addr, 'Please enter your detailed address.');

    const err = $('#unitsError');
    err.textContent = '';
    if (!cart.length) {
      err.textContent = 'Please choose an offer or add at least one tracksuit.';
      firstBad = firstBad || $('#offerPicks');
    } else {
      const missing = $$('.unit', rowsEl).filter(r => !cart[+r.dataset.i].size);
      missing.forEach(r => $('select[data-f="size"]', r).classList.add('invalid'));
      if (missing.length) {
        err.textContent = 'Please select a size for every tracksuit.';
        firstBad = firstBad || missing[0];
      }
    }
    if (firstBad) firstBad.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return !firstBad;
  }

  function buildWhatsAppURL() {
    const n = cart.length, t = totals(n);
    const lines = [
      '*New ROVEX Order*',
      '',
      `Name: ${$('#fName').value.trim()}`,
      `Phone: ${normPhone($('#fPhone').value)}`,
      `Governorate: ${$('#fGov').value}`,
      `Address: ${$('#fAddress').value.trim()}`,
      '',
      `*Items (${n}):*`,
      ...cart.map((u, i) => `${i + 1}. ${byId(u.pid).name} — ${u.color} — Size ${u.size}`),
      '',
      `Offer: ${offerLabel(n)}`,
      `Original price: ${fmt(t.sub)}`,
      t.save > 0 ? `Discount: − ${fmt(t.save)}` : null,
      `*Total: ${fmt(t.total)}*`
    ];
    const notes = $('#fNotes').value.trim();
    if (notes) lines.push('', `Notes: ${notes}`);
    return `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(lines.filter(l => l !== null).join('\n'))}`;
  }

  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!validate()) return;
    const url = buildWhatsAppURL();
    const w = window.open(url, '_blank', 'noopener');
    if (!w) window.location.href = url; // popup blocked fallback

    $('#resendLink').href = url;
    $('#orderGrid').hidden = true;
    $('#orderSuccess').hidden = false;
    cart = [];
    commit();
    form.reset();
    $('#orderSuccess').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  $('#backToShop').addEventListener('click', () => {
    $('#orderSuccess').hidden = true;
    $('#orderGrid').hidden = false;
    scrollToEl('#collection');
  });

  /* ---------------- Lightbox (full photo + detail photos) ---------------- */
  const lb = $('#lightbox'), lbImg = $('#lbImg');
  let lbList = [], lbIdx = 0;
  function showLB() {
    const c = colorOf(detail.color);
    lbImg.src = lbList[lbIdx];
    lbImg.alt = lbIdx === 0 ? `${P.name} — ${c.name}, full look` : `${P.name} — ${c.name}, ${DETAIL_LABELS[lbIdx - 1]}`;
    $('#lbCount').textContent = `${lbIdx + 1} / ${lbList.length}`;
  }
  function openLB(i) {
    const c = colorOf(detail.color);
    lbList = [c.full, ...c.details];
    lbIdx = i;
    showLB();
    lb.hidden = false;
    document.body.classList.add('lb-open');
  }
  function closeLB() { lb.hidden = true; document.body.classList.remove('lb-open'); lbImg.removeAttribute('src'); }
  const stepLB = d => { lbIdx = (lbIdx + d + lbList.length) % lbList.length; showLB(); };
  $('#lbClose').addEventListener('click', closeLB);
  $('#lbPrev').addEventListener('click', () => stepLB(-1));
  $('#lbNext').addEventListener('click', () => stepLB(1));
  lb.addEventListener('click', e => { if (e.target === lb) closeLB(); });
  document.addEventListener('keydown', e => {
    if (lb.hidden) return;
    if (e.key === 'Escape') closeLB();
    if (e.key === 'ArrowLeft') stepLB(-1);
    if (e.key === 'ArrowRight') stepLB(1);
  });

  /* ---------------- Sticky mobile order bar ---------------- */
  function renderSticky() {
    const n = cart.length;
    $('#stickyText').textContent = n ? `Order Now · ${n} item${n > 1 ? 's' : ''}` : 'Order Now';
    $('#stickyTotal').textContent = n ? fmt(priceFor(n)) : `from ${fmt(CONFIG.offers[1])}`;
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([en]) => $('#stickyOrder').classList.toggle('hide', en.isIntersecting), { threshold: .08 })
      .observe($('#order'));
  }
  // clicking the sticky bar with an empty cart preselects one tracksuit so the form is never blank
  $('#stickyOrder').addEventListener('click', () => { if (!cart.length) setCount(1); });

  /* ---------------- Header & nav ---------------- */
  const header = $('#header');
  const progress = $('#progress');
  const onScroll = () => {
    header.classList.toggle('scrolled', window.scrollY > 40);
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`;
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const burger = $('#burger');
  function closeNav() { document.body.classList.remove('nav-open'); burger.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); }
  burger.addEventListener('click', () => {
    const open = document.body.classList.toggle('nav-open');
    burger.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', String(open));
  });
  $$('#nav a').forEach(a => a.addEventListener('click', closeNav));

  /* ---------------- Init ---------------- */
  $('#footWa').href = `https://wa.me/${CONFIG.whatsapp}`;
  $('#year').textContent = new Date().getFullYear();
  renderGrid();
  renderDetail();
  renderOffers();
  renderFaq();
  commit();
  observeReveal();
})();ذ