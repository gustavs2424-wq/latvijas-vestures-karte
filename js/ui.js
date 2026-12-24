/* Lapa: valoda, ritināšana, izpētes režīms, notikuma panelis, laika ass. */
let LANG = 'lv'; try { LANG = localStorage.getItem('lvk-lang') === 'en' ? 'en' : 'lv'; } catch (e) {}
const tx = o => o[LANG] || o.lv;
const STRINGS = {
  lv: {
    north: 'Pagriezt uz ziemeļiem',
    skip: 'Pāriet uz notikumu sarakstu', brand: 'Latvijas vēstures karte', navLabel: 'Galvenā navigācija',
    navEras: 'Laikmeti', navMap: 'Karte', navIndex: 'Visi notikumi', langLabel: 'Valoda', railLabel: 'Laikmeti',
    heroTitle: 'Latvijas vēsture, vieta pēc vietas.',
    heroHint: 'Velc karti, lai to pagrieztu un apskatītu tuvāk',
    heroScroll: 'Ritini, lai sāktu',
    exploreTitle: 'Izpēti pats.',
    exploreText: 'Pagriez, pietuvini un atver jebkuru notikumu.',
    exploreBtn: 'Atvērt karti', closeMap: 'Atpakaļ uz stāstu', clearMinis: 'Notīrīt pēdas',
    tourBtn: 'Kā lietot karti', tourSkip: 'Izlaist', prevEra: 'Iepriekšējais laikmets', nextEra: 'Nākamais laikmets',
    allRange: '9000 p.m.ē. – mūsdienas',
    tourMouse: [['Velc, lai grozītu', 'Turi peles pogu un velc karti'], ['Ritini, lai tuvinātu', 'Vai spied pogas + un −'], ['Izvēlies zīmi', 'Katra sarkanā zīme ir notikums']],
    tourTouch: [['Velc, lai grozītu', 'Velc karti ar vienu pirkstu'], ['Savelc, lai tuvinātu', 'Izmanto divus pirkstus'], ['Pieskaries zīmei', 'Katra sarkanā zīme ir notikums']],
    zoomLabel: 'Tālummaiņa', zoomIn: 'Pietuvināt', zoomOut: 'Attālināt', scrubLabel: 'Laikmeta filtrs', allEras: 'Visa Latvija',
    indexTitle: 'Visi notikumi',
    footAbout: 'Par projektu',
    footAboutText: 'Mācību projekts datorikā: Latvijas vēsture kartē.',
    footSources: 'Lasīt vairāk',
    footSourcesText: 'enciklopedija.lv un okupacijasmuzejs.lv',
    footMapData: 'Robežas: geoBoundaries (CC BY 4.0). Reljefs, upes un ezeri ir vienkāršoti. Mežu, lauku, pilsētu un piļu maiņa laikā ir aptuvena.',
    footAuthor: 'Autors', footYear: '9.b klase, 2026',
    close: 'Aizvērt', count: n => `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'notikums' : 'notikumi'} šajā laikmetā`,
    place: 'Vieta', people: 'Iesaistītie', category: 'Tēma', era: 'Laikmets',
    prev: 'Iepriekšējais', next: 'Nākamais', timeLabel: 'Laika ass', mapYear: 'Ainava ap',
    coords: (a, b) => `${a.toFixed(2).replace('.', ',')}° Z, ${b.toFixed(2).replace('.', ',')}° A`,
    bc: 'p.m.ē.', today: 'šodien', noWebgl: 'Šī pārlūkprogramma nevar parādīt 3D karti, taču visi notikumi ir pieejami sarakstā.'
  },
  en: {
    north: 'Turn north',
    skip: 'Skip to the list of events', brand: 'Latvian History Map', navLabel: 'Main navigation',
    navEras: 'Eras', navMap: 'Map', navIndex: 'All events', langLabel: 'Language', railLabel: 'Eras',
    heroTitle: 'Latvian history, place by place.',
    heroHint: 'Drag the map to turn it and look closer',
    heroScroll: 'Scroll to begin',
    exploreTitle: 'Explore it yourself.',
    exploreText: 'Rotate, zoom and open any event.',
    exploreBtn: 'Open the map', closeMap: 'Back to the story', clearMinis: 'Clear traces',
    tourBtn: 'How to use the map', tourSkip: 'Skip', prevEra: 'Previous era', nextEra: 'Next era',
    allRange: '9000 BC – today',
    tourMouse: [['Drag to turn', 'Hold the mouse button and drag the map'], ['Scroll to zoom', 'Or press the + and − buttons'], ['Choose a pin', 'Each red pin is an event']],
    tourTouch: [['Drag to turn', 'Drag the map with one finger'], ['Pinch to zoom', 'Use two fingers'], ['Tap a pin', 'Each red pin is an event']],
    zoomLabel: 'Zoom', zoomIn: 'Zoom in', zoomOut: 'Zoom out', scrubLabel: 'Era filter', allEras: 'All of Latvia',
    indexTitle: 'All events',
    footAbout: 'About',
    footAboutText: 'A school computing project: Latvian history on a map.',
    footSources: 'Read more',
    footSourcesText: 'enciklopedija.lv and okupacijasmuzejs.lv',
    footMapData: 'Borders: geoBoundaries (CC BY 4.0). Relief, rivers and lakes are simplified. Changes in forests, fields, towns and castles over time are approximate.',
    footAuthor: 'Author', footYear: 'grade 9b, 2026',
    close: 'Close', count: n => `${n} ${n === 1 ? 'event' : 'events'} in this era`,
    place: 'Place', people: 'People', category: 'Theme', era: 'Era',
    prev: 'Previous', next: 'Next', timeLabel: 'Timeline', mapYear: 'Landscape c.',
    coords: (a, b) => `${a.toFixed(2)}° N, ${b.toFixed(2)}° E`,
    bc: 'BC', today: 'today', noWebgl: 'This browser cannot show the 3D map, but every event is available in the list.'
  }
};
function t(key, ...args) {
  const v = STRINGS[LANG][key] ?? STRINGS.lv[key] ?? key;
  return typeof v === 'function' ? v(...args) : v;
}const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// pēdiņas virsraksta sākumā iznes ārpus teksta malas
const hang = s => /^[„“"«]/.test(s) ? `<span class="hang">${esc(s[0])}</span>${esc(s.slice(1))}` : esc(s);

const App = (() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], B = document.body.classList;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(hover: none)').matches;
  const sorted = eventsSorted(), eraEvents = i => sorted.filter(e => e.era === i), store = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch (e) { return null; } };
  let gl = true, openId = null, map = false, era = null, menuEra = 0, back = null, secs = [], at = null, view = '';

  /* ---------- Saturs un valoda ---------- */
  function render() {
    document.documentElement.lang = LANG; document.title = t('brand');
    $$('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); }); $$('[data-i18n-aria]').forEach(el => el.setAttribute('aria-label', t(el.dataset.i18nAria)));
    $$('.lang button').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === LANG));
    ERAS.forEach((e, i) => { $(`#era-${i} .chapter-in`).innerHTML = `<p class="chapter-range rise">${esc(tx(e.range))}</p><h2 class="chapter-title rise" id="era-${i}-t">${esc(tx(e))}</h2><p class="chapter-intro rise">${esc(tx(e.intro))}</p><ol class="rise">${eraEvents(i).map(v => `<li><button type="button" class="ev" data-id="${v.id}"><span class="ev-year">${yearLabel(v, LANG)}</span><span class="ev-title">${hang(tx(v).title)}</span></button></li>`).join('')}</ol>`; });
    $('.index-list').innerHTML = ERAS.map((e, i) => `<div class="index-era"><div class="index-era-head"><h3>${esc(tx(e))}</h3><span>${esc(tx(e.range))}</span></div><ul>${eraEvents(i).map(v => `<li><button type="button" class="row" data-id="${v.id}"><span class="row-year">${yearLabel(v, LANG)}</span><span class="row-title">${hang(tx(v).title)}</span><span class="row-place">${esc(tx(v).place)}</span></button></li>`).join('')}</ul></div>`).join('');
    $('.rail').innerHTML = ERAS.map((e, i) => `<button type="button" data-go="${i}" aria-label="${esc(tx(e))}"><span>${esc(tx(e))}</span></button>`).join('');
    renderMenu(); renderDock(); at = null; view = ''; measure();
  }
  function setLang(l) { if (l === LANG) return; LANG = l; store('lvk-lang', l); render(); if (gl) World.relabel(); if (openId) renderStory(getEvent(openId)); if (tour >= 0) showTour(); onScroll(); }

  /* ---------- Ritināšana: kura nodaļa un kurš notikums ir ekrāna vidū ---------- */
  function measure() { const y = scrollY; secs = $$('[data-view]').map(el => { const r = el.getBoundingClientRect(); return { el, a: r.top + y, b: r.bottom + y, v: el.dataset.view === 'era' ? ['era', +el.dataset.era] : [el.dataset.view] }; }); indexTop = $('#index').getBoundingClientRect().top + y; evs = $$('.ev').map(el => { const r = el.getBoundingClientRect(); return { el, y: r.top + y + r.height / 2, era: +el.closest('.chapter').dataset.era }; }); }
  let indexTop = 0, evs = [], queued = false;
  function onScroll() {
    queued = false; if (map || openId || !secs.length) return; const H = innerHeight, c = scrollY + H * 0.5, half = H * 0.36; let i = secs.findIndex(s => c < s.b); if (i < 0) i = secs.length - 1;
    let a = i, b = i, k = 0; const s = secs[i]; if (s.b - c < half && secs[i + 1]) { b = i + 1; k = (half - (s.b - c)) / (2 * half); } else if (c - s.a < half && i) { a = i - 1; k = 0.5 + (c - s.a) / (2 * half); }
    if (gl) { World.setOnStage(scrollY < indexTop - 2); World.scrollTo(secs[a].v, secs[b].v, k); }
    const n = scrollY > indexTop - H * 0.4 ? 'index' : s.v.join('-'); if (n !== view) { view = n; B.toggle('is-hero', n === 'hero'); B.toggle('is-over', n === 'overview'); B.toggle('is-index', n === 'index'); const e = s.v[0] === 'era' && n !== 'index' ? s.v[1] : null; $$('.rail button').forEach((r, j) => r.setAttribute('aria-current', j === e)); const nav = $$('.top-nav a'); [e !== null, n === 'overview', n === 'index'].forEach((on, j) => nav[j].setAttribute('aria-current', on)); if (gl && n !== 'index') { World.setEra(e, e === null ? 2026 : undefined); if (e === null) focusEv(null); } }
    if (s.v[0] === 'era') { const m = scrollY + H * (innerWidth > 900 ? 0.5 : 0.72); let best = null, bd = H * 0.3; for (const v of evs) { if (v.era !== s.v[1]) continue; const d = Math.abs(v.y - m); if (d < bd) { bd = d; best = v; } } focusEv(best && best.el, s.v[1]); } secs.forEach(x => { if (x.a < scrollY + H * 0.85 && x.b > scrollY) x.el.firstElementChild.classList.add('is-in'); });
  }
  let yearT;
  function focusEv(el, e) { const id = el ? el.dataset.id : e === undefined ? null : 'era' + e; if (id === at) return; $$('.ev.is-at').forEach(x => x.classList.remove('is-at')); at = id; if (el) el.classList.add('is-at'); if (!gl) return; World.setFocus(el ? id : null); clearTimeout(yearT); if (id) yearT = setTimeout(() => { if (!openId && !map) World.setYear(el ? getEvent(id).year : eraEvents(e)[0].year, 1.4); }, 260); }
  const want = () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } };

  /* ---------- Izpētes režīms ---------- */
  function sync() { const inMap = map && !openId; $('#ex').inert = !inMap; $('main').inert = $('.top').inert = $('.rail').inert = map || !!openId; $('#story').inert = !openId; $('.hud').inert = !!openId; B.toggle('is-map', map); B.toggle('is-story', !!openId); }
  function openMap() { if (!gl || map) return; map = true; back = document.activeElement; World.setOnStage(true); World.setFocus(null); sync(); setEra(null, false); World.setFree(true); $('#closeMap').focus({ preventScroll: true }); if (!store('lvk-tour')) setTimeout(() => { if (map && !openId) { tour = 0; showTour(); } }, 1600); }
  function closeMap() { if (!map) return; map = false; toggleMenu(false); endTour(false); sync(); view = ''; at = null; World.setFree(false); onScroll(); if (back && back.focus) back.focus({ preventScroll: true }); }
  function setEra(i, move = true) { era = i; renderDock(); World.setEra(i, i === null ? 2026 : ERAS[i].to > 2000 ? 2026 : eraEvents(i)[Math.floor(eraEvents(i).length / 2)].year); if (move) World.glide(i); if (i !== null) { menuEra = i; } renderMenu(); }
  function renderDock() { $('#dockCur b').textContent = era === null ? t('allEras') : tx(ERAS[era]); $('#dockCur small').textContent = era === null ? t('allRange') : tx(ERAS[era].range); }
  function renderMenu() {
    $('.menu-eras').innerHTML = ERAS.map((e, i) => `<li><button type="button" data-menu="${i}" aria-current="${i === menuEra}"><b>${esc(tx(e))}</b><small>${esc(tx(e.range))}</small></button></li>`).join('');
    const o = $('.menu-evs ol'); o.innerHTML = eraEvents(menuEra).map(v => `<li><button type="button" data-id="${v.id}"><b>${yearLabel(v, LANG)}</b><span>${hang(tx(v).title)}</span></button></li>`).join(''); o.parentNode.scrollTop = 0;
  }
  function toggleMenu(on = !$('#menu').classList.contains('is-open')) { const m = $('#menu'), was = m.classList.contains('is-open'); m.classList.toggle('is-open', on); m.inert = !on; $('#dockCur').setAttribute('aria-expanded', on); if (on) $('.menu-eras [aria-current=true]').focus({ preventScroll: true }); else if (was && map && !openId) $('#dockCur').focus({ preventScroll: true }); }
  let tour = -1, tourLock = false;
  function showTour() { const s = t(touch ? 'tourTouch' : 'tourMouse')[tour], p = $('#tour p'); $('#tour').hidden = false; p.innerHTML = `<b>${esc(s[0])}</b>${esc(s[1])}`; p.classList.remove('sw'); void p.offsetWidth; p.classList.add('sw'); }
  function did(n) { if (tour !== n || tourLock) return; tourLock = true; setTimeout(() => { tourLock = false; if (tour === n) { tour++; tour > 2 ? endTour() : showTour(); } }, 900); }
  function endTour(save = true) { tour = -1; $('#tour').hidden = true; if (save) store('lvk-tour', '1'); }

  /* ---------- Notikums ---------- */
  function open(id, push = true) {
    const e = getEvent(id); if (!e || id === openId) return; if (!openId) { if (!map) back = document.activeElement; toggleMenu(false); } if (tour >= 0) endTour(); openId = id; if (gl) { World.setOnStage(true); World.setFocus(null); World.setHover(null); World.open(id); } sync(); renderStory(e); seen.add(id); tick(id); $('.panel').focus({ preventScroll: true }); if (push) hash('#e-' + id);
  }
  function close() { if (!openId) return; const id = openId; openId = null; sync(); B.remove('is-night'); hash(location.pathname + location.search); if (gl) World.close(map); if (map) { $('#dockCur').focus({ preventScroll: true }); if (era !== null) World.setEra(era); } else { view = ''; at = null; onScroll(); const b = back && back.isConnected ? back : $(`.ev[data-id="${id}"]`); if (b && b.focus) b.focus({ preventScroll: true }); } }
  const hash = h => { try { history.replaceState(null, '', h); } catch (e) {} };   // ietvarā tas var būt aizliegts
  const go = d => { const i = sorted.findIndex(e => e.id === openId) + d; if (openId && sorted[i]) open(sorted[i].id); };
  function rollYear(e) {   // cipari ripo līdz jaunajam gadam
    const s = String(Math.abs(e.year)), el = $('.panel-year'), old = $$('.dg', el), n = s.length; if (old.length !== n) { el.innerHTML = s.split('').map(() => `<span class="dg"><i>${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => `<span>${d}</span>`).join('')}</i></span>`).join('') + '<small></small>'; void el.offsetWidth; }
    $$('.dg i', el).forEach((c, i) => { c.style.transitionDelay = i * 0.06 + 's'; c.style.transform = `translateY(${-s[i]}em)`; }); $('small', el).textContent = e.year < 0 ? t('bc') : '';
  }
  function renderStory(e) {
    const d = tx(e), i = sorted.indexOf(e), p = sorted[i - 1], n = sorted[i + 1], date = d.date && d.date.trim() !== yearLabel(e, LANG).trim() ? `<span>${esc(d.date)}</span>` : '';
    rollYear(e); $('.panel-era').textContent = tx(ERAS[e.era]); $('.panel-count').textContent = `${i + 1} / ${sorted.length}`; $('[data-step="-1"]').disabled = !p; $('[data-step="1"]').disabled = !n; $('.panel-scroll').scrollTop = 0;
    $('.panel-body').innerHTML = `<p class="s-meta"><span class="sr">${yearLabel(e, LANG)}</span>${date}<span class="co">${t('coords', e.lat, e.lng)}</span></p><h2 class="s-title" id="storyTitle">${hang(d.title)}</h2><p class="s-sum">${esc(d.summary)}</p><div class="s-text">${d.text.map(x => `<p>${esc(x)}</p>`).join('')}</div>
      <dl class="s-facts"><div><dt>${t('place')}</dt><dd>${esc(d.place)}</dd></div>${d.people ? `<div><dt>${t('people')}</dt><dd>${esc(d.people)}</dd></div>` : ''}<div><dt>${t('category')}</dt><dd>${esc(tx(CATEGORIES[e.cat]))}</dd></div></dl>
      <div class="s-nav">${p ? `<button type="button" data-id="${p.id}">${t('prev')}<b>${esc(tx(p).title)}</b></button>` : ''}${n ? `<button type="button" class="nx" data-id="${n.id}">${t('next')}<b>${esc(tx(n).title)}</b></button>` : ''}</div>`;
  }
  const seen = new Set(); try { JSON.parse(store('lvk-minis') || '[]').forEach(i => seen.add(i)); } catch (e) {}
  let bars = [];
  function buildTime() {
    const row = $('.time-row'), tip = $('.time-tip'); row.innerHTML = sorted.map((e, i) => `<button type="button" tabindex="-1" data-id="${e.id}" class="${i && sorted[i - 1].era !== e.era ? 'e' : ''}" aria-label="${esc(yearLabel(e, LANG) + ', ' + tx(e).title)}"><i></i></button>`).join(''); bars = $$('button', row);
    row.addEventListener('pointermove', v => { const r = row.getBoundingClientRect(), w = r.width / bars.length, m = (v.clientX - r.left) / w - 0.5; bars.forEach((b, i) => { const d = Math.abs(i - m); if (d < 9 || b.big) { b.big = d < 9; b.firstChild.style.setProperty('--s', (0.3 + 1.2 * Math.exp(-d * d / 9)).toFixed(2)); } }); const e = sorted[Math.max(0, Math.min(99, Math.round(m)))]; tip.innerHTML = `<b>${yearLabel(e, LANG)}</b>${esc(tx(e).title)}`; tip.classList.add('is-on'); tip.style.transform = `translateX(${Math.max(0, Math.min(r.width - tip.offsetWidth, v.clientX - r.left - tip.offsetWidth / 2))}px)`; });
    row.addEventListener('pointerleave', () => { bars.forEach(b => { b.big = false; b.firstChild.style.removeProperty('--s'); }); tip.classList.remove('is-on'); });
  }
  function tick(id) { bars.forEach(b => { b.setAttribute('aria-current', b.dataset.id === id); b.classList.toggle('seen', seen.has(b.dataset.id)); }); }

  /* ---------- Notikumu klausītāji ---------- */
  function bind() {
    addEventListener('scroll', want, { passive: true }); addEventListener('resize', () => { measure(); want(); }); if (document.fonts) document.fonts.ready.then(() => { measure(); want(); });
    document.addEventListener('click', v => {
      const b = v.target.closest('button, a'); if (!b) return; const d = b.dataset;
      if (d.id) open(d.id); else if (d.lang) setLang(d.lang); else if (d.go) $('#era-' + d.go).scrollIntoView(); else if (d.zoom) { World.zoom(+d.zoom); did(1); } else if (d.step) go(+d.step); else if (d.menu) { menuEra = +d.menu; setEra(menuEra); $(`[data-menu="${menuEra}"]`).focus(); }
      else if (d.eraStep) { const n = era === null ? (d.eraStep > 0 ? 0 : 5) : era + +d.eraStep; setEra(n < 0 || n > 5 ? null : n); }
      else ({ heroMap: openMap, openMap, closeMap, storyClose: close, dockCur: () => toggleMenu(), menuClose: () => toggleMenu(false), dockHome: () => { toggleMenu(false); setEra(null); }, clearMinis: () => { World.clearMinis(); seen.clear(); tick(openId); }, tourBtn: () => { tour = 0; showTour(); }, tourSkip: () => endTour(), compass: () => World.north() }[b.id] || (() => {}))();
    });
    for (const [n, on] of [['pointerover', true], ['pointerout', false]]) document.addEventListener(n, v => { const b = v.target.closest && v.target.closest('.ev, .menu-evs button'); if (b && gl && !openId) World.setHover(on ? b.dataset.id : null); });
    addEventListener('keydown', v => { if (v.ctrlKey || v.metaKey || v.altKey) return; if (v.key === 'Escape') { if (openId) close(); else if ($('#menu').classList.contains('is-open')) toggleMenu(false); else if (map) closeMap(); } else if (openId && v.key === 'ArrowRight') go(1); else if (openId && v.key === 'ArrowLeft') go(-1); else if (map && !openId && !$('#menu').contains(document.activeElement)) { if (v.key === 'ArrowRight') $('[data-era-step="1"]').click(); else if (v.key === 'ArrowLeft') $('[data-era-step="-1"]').click(); else if (v.key === '+' || v.key === '=') World.zoom(1); else if (v.key === '-') World.zoom(-1); else if (v.key.toLowerCase() === 'n') World.north(); } });
    addEventListener('hashchange', () => { const m = location.hash.match(/^#e-(.+)/); if (m) open(m[1], false); });
  }

  /* ---------- Sākums ---------- */
  async function start() {
    const link = location.hash.match(/^#e-(.+)/);
    $('.chapters').innerHTML = ERAS.map((_, i) => `<section class="chapter" id="era-${i}" data-view="era" data-era="${i}" aria-labelledby="era-${i}-t"><div class="chapter-in"></div></section>`).join('');
    render(); buildTime(); bind();
    // ielādes gads: rāda īsto gatavību, bet kustas vienmērīgi
    let goal = 0, shown = 0, run = true, lt = performance.now(); const num = $('#loadYear'), bc = $('#loadBc'), bar = $('.loader-bar i'), paint = () => { const y = Math.round(-9000 + 11026 * (1 - Math.pow(1 - shown, 1.6))); num.textContent = Math.abs(y); bc.textContent = y < 0 ? t('bc') : ''; bar.style.transform = `scaleX(${shown})`; };
    const spin = now => { shown += (goal - shown) * (1 - Math.exp(-(now - lt) / 170)); if (goal - shown < 0.004) shown = goal; lt = now; paint(); if (run) requestAnimationFrame(spin); }; requestAnimationFrame(spin);
    try {
      const c = document.createElement('canvas'); if (!window.THREE || !(c.getContext('webgl2') || c.getContext('webgl'))) throw new Error('webgl');
      const hud = $('#hudYear'), needle = $('#needle'); let ly = null, lth = null;
      await World.init({ canvas: $('#stage'), labels: $('#labels'), tip: $('#tip'), progress: k => { goal = k; }, year: y => { if (y !== ly) { ly = y; hud.textContent = y < 0 ? `${-y} ${t('bc')}` : y; } }, night: n => B.toggle('is-night', n), grab: openMap, pick: id => { did(2); open(id); }, empty: () => { if (map) toggleMenu(false); }, did, free: () => map || innerWidth <= 900 || view === 'overview' ? 0 : innerWidth * 0.42, floor: () => innerWidth <= 900 && !map && view !== 'hero' && view !== 'overview' ? innerHeight * 0.5 : innerHeight + 20,
        frame: c2 => { const a = Math.round(c2.th * 573) / 10; if (a !== lth) { lth = a; needle.setAttribute('transform', `rotate(${a})`); } } });
      await new Promise(r => { const w = () => shown >= 0.999 ? r() : setTimeout(w, 30); w(); });
    } catch (e) { if (e.message !== 'webgl') console.error(e); gl = false; document.body.classList.add('no-gl'); $('.hero-hint').removeAttribute('data-i18n'); $('.hero-hint').textContent = t('noWebgl'); }
    run = false; B.remove('is-loading'); measure(); onScroll(); if (gl) World.intro(); if (link) open(link[1], false);
  }
  start();
  return { open, close, openMap, closeMap, setLang, setEra, get gl() { return gl; } };
})();
