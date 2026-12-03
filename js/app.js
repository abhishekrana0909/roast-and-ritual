/* Roast & Ritual: a dark coffee house. GSAP + ScrollTrigger + Lenis. */
(() => {
  const D = window.RR;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const G = window.gsap, hasG = !!G && !!window.ScrollTrigger;
  if (hasG) G.registerPlugin(ScrollTrigger);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const state = { lenis: null };
  try { history.scrollRestoration = 'manual'; } catch (e) {}

  /* ---------- smooth scroll ---------- */
  if (hasG && window.Lenis && !reduce) {
    const lenis = new Lenis({ lerp: 0.1 });
    state.lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    G.ticker.add(t => lenis.raf(t * 1000));
    G.ticker.lagSmoothing(0);
  }
  const scrollToEl = (el, immediate) => {
    const off = el.id === 'top' ? 0 : -70;
    if (state.lenis) state.lenis.scrollTo(el, { immediate: !!immediate, offset: off, duration: 1.4 });
    else scrollTo({ top: el.getBoundingClientRect().top + scrollY + off, behavior: immediate || reduce ? 'auto' : 'smooth' });
  };
  const lock = on => { if (state.lenis) (on ? state.lenis.stop() : state.lenis.start()); document.documentElement.style.overflow = on ? 'hidden' : ''; };

  /* ---------- data ---------- */
  const all = [];
  Object.entries(D.recipes).forEach(([kind, groups]) => Object.entries(groups).forEach(([g, list]) => list.forEach(r => all.push({ ...r, kind, g }))));
  const byId = id => all.find(r => r.id === id);
  const kindOf = id => id[0] === 'c' ? 'cold' : id[0] === 's' ? 'snack' : 'hot';
  const countOf = k => k === 'pairs' ? D.pairs.length : D.recipes[k].a.length + D.recipes[k].b.length;
  const counts = { origins: D.regions.length, coffees: countOf('hot') + countOf('cold'), snacks: countOf('snacks') };
  $$('[data-n]').forEach(e => e.textContent = counts[e.dataset.n] != null ? counts[e.dataset.n] : countOf(e.dataset.n));
  const tagFor = (kind, g) => g === 'a' ? (kind === 'snacks' ? 'No oven needed' : 'No machine needed') : (kind === 'snacks' ? 'Oven or microwave' : 'Machine or equipment');

  /* ---------- header: paper strip once you scroll ---------- */
  const nav = $('#nav'), toTop = $('#toTop'), tpFill = $('#tpFill'), RING = 2 * Math.PI * 27;
  const onScroll = () => {
    nav.classList.toggle('stuck', scrollY > 40);
    const max = document.documentElement.scrollHeight - innerHeight, p = max > 0 ? clamp(scrollY / max, 0, 1) : 0;
    tpFill.style.strokeDashoffset = (RING * (1 - p)).toFixed(2);
    toTop.classList.toggle('show', scrollY > innerHeight * .6);
  };
  toTop.addEventListener('click', () => {
    history.replaceState(null, '', location.pathname);
    if (state.lenis) state.lenis.scrollTo(0, { duration: 1.6 }); else scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  });
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------- origins: tabs, details, the 3D globe ---------- */
  const ogTabs = $('#ogTabs'), ogInfo = $('#ogInfo');
  ogTabs.innerHTML = D.regions.map((r, i) => `<button role="tab" data-i="${i}" aria-selected="false">${r.name}</button>`).join('');
  let ogIdx = -1;
  const showRegion = (i, quiet) => {
    if (i === ogIdx) return; ogIdx = i; window.RR_ogIndex = i;
    const r = D.regions[i];
    $$('button', ogTabs).forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-selected', String(k === i)); });
    const bar = (l, v) => `<div class="bar"><span>${l}</span><div><i data-w="${v * 20}"></i></div></div>`;
    ogInfo.innerHTML = `<h3 class="og-name">${r.name}</h3><p class="og-tag">${r.tag}</p><p class="og-text">${r.text}</p>
      <div class="chips">${r.notes.map(n => `<span>${n}</span>`).join('')}</div>
      <dl class="og-meta"><div><dt>Altitude</dt><dd>${r.alt}</dd></div><div><dt>Process</dt><dd>${r.process}</dd></div><div><dt>Best for</dt><dd>${r.best}</dd></div></dl>
      <div class="bars">${bar('Acidity', r.bars.acidity)}${bar('Body', r.bars.body)}${bar('Sweetness', r.bars.sweetness)}</div>
      <div class="og-coffees"><p>Coffees from ${r.name}</p>${r.coffees.map(id => { const c = byId(id); return c ? `<button class="og-c" data-id="${id}"><span>${c.name}</span><small>${c.time}</small></button>` : ''; }).join('')}</div>`;
    requestAnimationFrame(() => requestAnimationFrame(() => $$('.bar i', ogInfo).forEach(b => b.style.width = b.dataset.w + '%')));
    if (hasG && !reduce && !quiet) G.fromTo(ogInfo.children, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: .6, stagger: .04, ease: 'power3.out', overwrite: true });
    dispatchEvent(new CustomEvent('rr-og', { detail: i }));
  };
  ogTabs.addEventListener('click', e => { const b = e.target.closest('button'); if (b) showRegion(+b.dataset.i); });
  ogInfo.addEventListener('click', e => { const b = e.target.closest('.og-c'); if (b) openModal([b.dataset.id]); });
  showRegion(0, true);

  /* ---------- the menu: one big photo per list, the list in a glass panel over it ---------- */
  const MENU = {
    hot: { title: 'Hot coffee', img: 'm-hot', pos: '50% 62%', alt: 'A glass of espresso on a dark wooden table', cap: 'Start with what is in your kitchen, or bring out the machine.', labels: ['No machine', 'With machine'] },
    cold: { title: 'Cold coffee', img: 'm-cold', pos: '50% 48%', alt: 'Two glasses of iced coffee on wooden coasters with coffee beans', cap: 'Jar shakes, whipped foam, slow cold brew and espresso on ice.', labels: ['No machine', 'With machine'] },
    snacks: { title: 'Snacks', img: 'm-snacks', pos: '50% 68%', alt: 'A stack of chocolate chip cookies on a dark plate', cap: 'Vegetarian and egg-free, made on a tawa or in an oven.', labels: ['No oven', 'Oven or microwave'] },
    pairs: { title: 'Perfect pairs', img: 'm-pairs', pos: '55% 80%', alt: 'A cup of black coffee and a pastry in a beam of light on a dark table', cap: 'A coffee and a bite that belong together.' }
  };
  const mnTabs = $('#mnTabs'), mnSeg = $('#mnSeg'), mnL = $('#mnL'), mnImg = $('#mnImg'), mnCap = $('#mnCap'), mnTitle = $('#mnTitle'), mnKick = $('#mnKick'), mnStage = $('#mnStage');
  let mKey = 'hot', mGrp = 'a';
  const gearIc = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 6h8v4.5A2.5 2.5 0 0 1 8.5 13h-3A2.5 2.5 0 0 1 3 10.5zM11 7h1.2a1.8 1.8 0 0 1 0 3.6H11M5 2.5v1.6M8 2.5v1.6"/></svg>';
  const item = (attrs, name, time, gear, desc) => `<li><button class="mn-item" ${attrs}><span class="mn-row"><span class="mn-name">${name}</span><span class="mn-dots"></span><span class="mn-time">${time}</span></span><span class="mn-gear">${gearIc}${gear}</span><span class="mn-desc">${desc}</span></button></li>`;
  const renderMenu = animate => {
    const m = MENU[mKey];
    let rows;
    if (mKey === 'pairs') rows = D.pairs.map((p, i) => { const c = byId(p.coffee), s = byId(p.snack); return item(`data-pair="${i}"`, `${c.name} <i>+</i> ${s.name}`, c.time, c.gear, p.why); });
    else rows = D.recipes[mKey][mGrp].map(r => item(`data-id="${r.id}"`, r.name, r.time, r.gear, r.desc));
    mnL.innerHTML = rows.join('');
    mnSeg.innerHTML = m.labels ? m.labels.map((l, i) => { const g = 'ab'[i]; return `<button type="button" data-g="${g}" class="${mGrp === g ? 'on' : ''}" aria-pressed="${mGrp === g}">${l}<small>${D.recipes[mKey][g].length}</small></button>`; }).join('') : '';
    mnTitle.textContent = m.title;
    mnKick.textContent = m.labels ? (mGrp === 'a' ? m.labels[0] : m.labels[1]) : `${D.pairs.length} pairings`;
    mnCap.textContent = m.cap;
    const src = `images/dk/${m.img}.webp`;
    if (!mnImg.src.endsWith(src)) {
      mnImg.style.opacity = 0;
      const im = new Image(); im.onload = im.onerror = () => { mnImg.src = src; mnImg.alt = m.alt; mnImg.style.objectPosition = m.pos; mnImg.style.opacity = 1; }; im.src = src;
    } else mnImg.style.objectPosition = m.pos;
    if (animate && hasG && !reduce) {
      G.fromTo($$('.mn-item', mnStage), { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: .6, stagger: .03, ease: 'power3.out' });
      G.fromTo($$('.mn-over > *', mnStage), { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: .7, stagger: .06, ease: 'power3.out' });
    }
  };
  const setTab = (k, animate) => {
    if (!MENU[k]) return; mKey = k; mGrp = 'a';
    $$('button', mnTabs).forEach(b => { const on = b.dataset.k === k; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); });
    renderMenu(animate);
  };
  mnTabs.addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.dataset.k !== mKey) { setTab(b.dataset.k, true); history.replaceState(null, '', '#recipes-' + b.dataset.k); } });
  mnSeg.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.dataset.g === mGrp) return; mGrp = b.dataset.g; renderMenu(true); });
  mnL.addEventListener('click', e => {
    const b = e.target.closest('.mn-item'); if (!b) return;
    if (b.dataset.id) openModal([b.dataset.id]);
    else { const p = D.pairs[+b.dataset.pair]; openModal([p.coffee, p.snack], p); }
  });
  setTab('hot', false);

  /* ---------- recipe sheet with timers ---------- */
  const modal = $('#modal'), mCard = $('#mCard');
  let lastFocus = null, timers = [];
  const fmt = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const normSteps = r => r.steps.map(s => Array.isArray(s) ? { t: s[0], s: s[1] } : { t: s, s: 0 });
  const block = r => {
    const k = kindOf(r.id), steps = normSteps(r), timed = steps.some(s => s.s > 0);
    return `<section class="rblock" data-rid="${r.id}"><p class="r-k">${k === 'snack' ? 'Snack' : k === 'cold' ? 'Cold coffee' : 'Hot coffee'}</p>
      <h3 class="rname">${r.name}</h3><div class="rmeta"><span>${r.time}</span><span>${tagFor(r.kind, r.g)}</span><span>${r.gear}</span></div>
      <h4>Ingredients</h4><ul class="ing">${r.ing.map(x => `<li>${x}</li>`).join('')}</ul>
      <h4>Method</h4><ol>${steps.map(s => `<li>${s.t}</li>`).join('')}</ol>
      ${timed ? `<div class="m-timer"><div class="tt">00:00</div><div class="tmsg"></div><button data-t="start">Start timer</button><button data-t="reset">Reset</button></div>` : ''}</section>`;
  };
  const initTimer = (el, r) => {
    const box = $('.m-timer', el); if (!box) return;
    const steps = normSteps(r), lis = $$('ol li', el);
    const segs = steps.map((s, i) => ({ ...s, i })).filter(s => s.s > 0), total = segs.reduce((a, s) => a + s.s, 0);
    const tt = $('.tt', box), msg = $('.tmsg', box), bS = $('[data-t=start]', box), bR = $('[data-t=reset]', box);
    let run = false, t0 = 0, el0 = 0, raf = 0, seg = -1;
    const reset = () => { cancelAnimationFrame(raf); run = false; el0 = 0; seg = -1; bS.textContent = 'Start timer'; tt.textContent = fmt(total); msg.textContent = 'Press start and follow the steps.'; lis.forEach(l => l.className = ''); };
    const tick = now => {
      if (!run) return;
      el0 = (now - t0) / 1000; let acc = 0, k = segs.length;
      for (let j = 0; j < segs.length; j++) { if (el0 < acc + segs[j].s) { k = j; break; } acc += segs[j].s; }
      if (k >= segs.length) { run = false; tt.textContent = '00:00'; msg.textContent = 'Ready. Enjoy!'; bS.textContent = 'Again'; lis.forEach(l => l.className = 'done'); return; }
      if (k !== seg) { seg = k; msg.textContent = segs[k].t; lis.forEach((l, j) => l.className = j === segs[k].i ? 'act' : (j < segs[k].i ? 'done' : '')); }
      tt.textContent = fmt(Math.ceil(segs[k].s - (el0 - acc))); raf = requestAnimationFrame(tick);
    };
    bS.addEventListener('click', () => {
      if (run) { run = false; cancelAnimationFrame(raf); bS.textContent = 'Resume'; return; }
      if (bS.textContent === 'Again') reset();
      t0 = performance.now() - el0 * 1000; run = true; bS.textContent = 'Pause'; raf = requestAnimationFrame(tick);
    });
    bR.addEventListener('click', reset); reset();
    timers.push(() => { run = false; cancelAnimationFrame(raf); });
  };
  function openModal(ids, pair) {
    const rs = ids.map(byId).filter(Boolean); if (!rs.length) return;
    lastFocus = document.activeElement; timers = [];
    mCard.innerHTML = `<button class="close" aria-label="Close">✕</button>` +
      (rs.length > 1 ? `<div class="m-head"><p class="r-k">Perfect pair</p><h3 style="margin-top:10px">${rs[0].name} <i>+</i> ${rs[1].name}</h3><p class="m-why">${pair.why}</p></div><div style="height:34px"></div>` : '') +
      rs.map(block).join('');
    $$('.rblock', mCard).forEach((el, i) => initTimer(el, rs[i]));
    mCard.scrollTop = 0; modal.classList.add('open'); modal.setAttribute('aria-hidden', 'false'); lock(true); $('.close', mCard).focus();
  }
  const closeModal = () => { timers.forEach(f => f()); timers = []; modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true'); lock(false); if (lastFocus) lastFocus.focus(); };
  modal.addEventListener('click', e => { if (e.target === modal || e.target.closest('.close')) closeModal(); });

  /* ---------- science facts and photo credits ---------- */
  $('#facts').innerHTML = D.facts.map(([a, b]) => `<div class="rv"><b>${a}</b><span>${b}</span></div>`).join('');
  $('#creditList').innerHTML = (Array.isArray(window.RR_CREDITS) ? window.RR_CREDITS : []).map(([k, t, a, u]) => `<li>${k}: <a href="${u}" target="_blank" rel="noopener">${t}</a> by ${a}, via Pexels</li>`).join('');

  /* ---------- links: scroll, or open a menu list ---------- */
  const menuOv = $('#menuOv'), navBtn = $('#navBtn');
  function closeMenu() { if (!menuOv.classList.contains('open')) return; menuOv.classList.remove('open'); menuOv.setAttribute('aria-hidden', 'true'); navBtn.setAttribute('aria-expanded', 'false'); lock(false); }
  navBtn.addEventListener('click', () => { const open = !menuOv.classList.contains('open'); menuOv.classList.toggle('open', open); menuOv.setAttribute('aria-hidden', String(!open)); navBtn.setAttribute('aria-expanded', String(open)); lock(open); });
  addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (modal.classList.contains('open')) closeModal(); else closeMenu(); });
  const go = t => {
    if (t.startsWith('tab:')) { const k = t.slice(4); setTab(k, true); history.replaceState(null, '', '#recipes-' + k); return scrollToEl($('#recipes')); }
    history.replaceState(null, '', t === '#top' ? location.pathname : t);
    const el = $(t); if (el) scrollToEl(el);
  };
  document.addEventListener('click', e => { const a = e.target.closest('[data-go]'); if (!a) return; e.preventDefault(); const wasOpen = menuOv.classList.contains('open'); closeMenu(); if (wasOpen) setTimeout(() => go(a.dataset.go), 60); else go(a.dataset.go); });
  /* opened from a link such as #recipes-cold or #origins: jump there and show what is on screen */
  {
    const m = /^#recipes-(hot|cold|snacks|pairs)$/.exec(location.hash);
    const target = m ? $('#recipes') : (/^#[a-z]+$/.test(location.hash) && location.hash !== '#top' ? $(location.hash) : null);
    if (m) setTab(m[1], false);
    if (target) addEventListener('load', () => {
      try { scrollToEl(target, true); } catch (e) { scrollTo(0, target.getBoundingClientRect().top + scrollY - 70); }
      if (hasG && !reduce) setTimeout(() => {
        const seen = $$('.rv').filter(el => !el._rv && el.getBoundingClientRect().top < innerHeight * .95); seen.forEach(e => e._rv = 1);
        G.to(seen, { opacity: 1, y: 0, duration: .9, stagger: .06, ease: 'power3.out', overwrite: true });
        if (target.id === 'recipes') G.fromTo($$('.mn-item', mnStage), { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: .6, stagger: .03, ease: 'power3.out' });
      }, 120);
    });
  }

  /* ---------- no animation library: show everything ---------- */
  if (!hasG) { document.documentElement.classList.remove('js'); $$('#molSvg .bonds path').forEach(p => p.style.strokeDashoffset = 0); return; }
  if (reduce) { G.set('.rv', { opacity: 1 }); return; }

  /* ---------- hero: the lights come up ---------- */
  const intro = G.timeline({ defaults: { ease: 'power3.out' }, delay: .1 });
  intro.from('.hero-img', { scale: 1.16, opacity: 0, duration: 2.4, ease: 'expo.out' }, 0)
    .from('.h-eye', { y: 20, opacity: 0, duration: 1 }, .45)
    .from('.h-title .ln', { y: 46, opacity: 0, letterSpacing: '.34em', duration: 1.5, stagger: .14, ease: 'expo.out' }, .5)
    .from('.h-copy .divider i', { scaleX: 0, duration: 1.1, ease: 'power2.inOut' }, .95)
    .from('.h-copy .divider svg', { scale: 0, rotation: -120, duration: .9, ease: 'back.out(2)' }, 1.05)
    .from('.h-sub, .h-cta', { y: 24, opacity: 0, duration: 1, stagger: .12 }, 1.15)
    .from('.h-scroll', { opacity: 0, duration: 1 }, 1.6);
  /* the photograph answers the pointer */
  if (fine) {
    const movers = $$('.hero .pm').map(el => ({ d: +el.dataset.d, x: G.quickTo(el, 'x', { duration: 1.1, ease: 'power3.out' }), y: G.quickTo(el, 'y', { duration: 1.1, ease: 'power3.out' }) }));
    $('#hero').addEventListener('pointermove', e => {
      const nx = e.clientX / innerWidth - .5, ny = e.clientY / innerHeight - .5;
      movers.forEach(m => { m.x(nx * m.d); m.y(ny * m.d); });
    });
  }
  /* scroll: the photograph sinks, the words lift away */
  const hs = { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true };
  G.to('.h-bg', { yPercent: 14, ease: 'none', scrollTrigger: hs });
  G.to('.h-copy', { yPercent: 18, opacity: .15, ease: 'none', scrollTrigger: { ...hs, end: 'bottom 20%' } });

  /* ---------- quiet reveals ---------- */
  G.set('.rv', { y: 40 });
  /* no `once` here: killing many triggers in one big jump (a #link on load) breaks ScrollTrigger */
  ScrollTrigger.batch('.rv', { start: 'top 88%', onEnter: els => { els = els.filter(e => !e._rv); els.forEach(e => e._rv = 1); if (els.length) G.to(els, { opacity: 1, y: 0, duration: 1.1, stagger: .1, ease: 'power3.out', overwrite: true }); } });
  /* every section divider draws itself */
  $$('main .divider').forEach(d => {
    if (d.closest('.h-copy')) return;
    G.timeline({ scrollTrigger: { trigger: d, start: 'top 90%', toggleActions: 'play none none none' } })
      .from($$('i', d), { scaleX: 0, duration: 1.1, ease: 'power2.inOut' }, .15)
      .from($('svg', d), { scale: 0, rotation: -120, duration: .9, ease: 'back.out(2)' }, .3);
  });

  /* ---------- photo bands: slow parallax ---------- */
  $$('.band').forEach(b => G.fromTo($('.bn-img', b), { yPercent: -9 }, { yPercent: 9, ease: 'none', scrollTrigger: { trigger: b, start: 'top bottom', end: 'bottom top', scrub: true } }));

  /* ---------- menu: the big photo settles as you scroll, the list rises in ---------- */
  G.fromTo('#mnImg', { scale: 1.14 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.mn-bg', start: 'top bottom', end: 'bottom 40%', scrub: true } });
  let mnShown = false;
  ScrollTrigger.create({ trigger: '.mn-panel', start: 'top 88%', onEnter: () => !mnShown && (mnShown = true) && G.fromTo($$('.mn-item', mnStage), { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: .7, stagger: .035, ease: 'power3.out' }) });

  /* ---------- science: the caffeine molecule draws as you scroll ---------- */
  const bonds = $$('#molSvg .bonds path'), atoms = $$('#molSvg .atoms text'), molName = $('#molName'), molFormula = $('#molFormula');
  bonds.forEach(p => { p._L = p.getTotalLength(); p.style.strokeDasharray = p._L; p.style.strokeDashoffset = p._L; });
  const molRender = p => {
    const n = bonds.length;
    bonds.forEach((b, i) => { const t = clamp((p * (n + 2) - i) / 2, 0, 1); b.style.strokeDashoffset = b._L * (1 - t); });
    atoms.forEach((a, i) => a.style.opacity = clamp((p - .35) * 2.4 - i * .05, 0, 1));
    molFormula.style.opacity = clamp((p - .85) * 7, 0, 1);
    molName.textContent = p < .04 ? 'Scroll to build the molecule' : p < .98 ? 'Building caffeine…' : 'Caffeine';
  };
  molRender(0);
  ScrollTrigger.create({ trigger: '.sc-grid', start: 'top 80%', end: 'top 25%', scrub: .2, onUpdate: s => molRender(s.progress) });

  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
  addEventListener('load', () => ScrollTrigger.refresh());
})();
