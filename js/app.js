/* Lapas loģika: valoda, ielāde, ritināšanas nodaļas, izpētes režīms, notikuma panelis. */
let LANG = (() => { try { return localStorage.getItem('lvk-lang') === 'en' ? 'en' : 'lv'; } catch (e) { return 'lv'; } })();
function tx(o) { return o[LANG] || o.lv; }

const STRINGS = {
  lv: {
    skip: 'Pāriet uz notikumu sarakstu', brand: 'Latvijas vēstures karte', navLabel: 'Galvenā navigācija',
    navEras: 'Laikmeti', navMap: 'Karte', navIndex: 'Visi notikumi', langLabel: 'Valoda', railLabel: 'Laikmeti',
    heroTitle: 'Latvijas vēsture, vieta pēc vietas.',
    heroHint: 'Velc karti, lai to pagrieztu un apskatītu tuvāk',
    heroScroll: 'Ritini, lai sāktu',
    exploreTitle: 'Izpēti pats.',
    exploreText: () => 'Pagriez, pietuvini un atver jebkuru notikumu.',
    exploreBtn: 'Atvērt karti', closeMap: 'Atpakaļ uz stāstu', clearMinis: 'Notīrīt pēdas',
    heroK: '100 notikumi · 9000 p.m.ē. – 2026',
    tourBtn: 'Kā lietot karti', tourSkip: 'Izlaist', prevEra: 'Iepriekšējais laikmets', nextEra: 'Nākamais laikmets',
    eraWord: 'Laikmets', allRange: '9000 p.m.ē. – mūsdienas', pickEra: 'Izvēlies laikmetu, lai redzētu tā notikumus.',
    evCount: n => `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'notikums' : 'notikumi'}`,
    tourMouse: [['Velc, lai grozītu', 'Turi peles pogu un velc karti'], ['Ritini, lai tuvinātu', 'Vai spied pogas + un −'], ['Izvēlies staru', 'Katrs sarkanais stars ir notikums']],
    tourTouch: [['Velc, lai grozītu', 'Velc karti ar vienu pirkstu'], ['Savelc, lai tuvinātu', 'Izmanto divus pirkstus'], ['Pieskaries staram', 'Katrs sarkanais stars ir notikums']],
    exploreHint: 'Velc – pagriezt. Labā poga vai Shift – pārvietot. Ritenis – tuvināt.',
    zoomLabel: 'Tālummaiņa', zoomIn: 'Pietuvināt', zoomOut: 'Attālināt', scrubLabel: 'Laikmeta filtrs', allEras: 'Visa Latvija',
    indexTitle: 'Visi notikumi', indexText: 'Tie paši notikumi, kas kartē, hronoloģiskā secībā. Izvēlies jebkuru, lai lasītu vairāk.',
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
    skip: 'Skip to the list of events', brand: 'Latvian History Map', navLabel: 'Main navigation',
    navEras: 'Eras', navMap: 'Map', navIndex: 'All events', langLabel: 'Language', railLabel: 'Eras',
    heroTitle: 'Latvian history, place by place.',
    heroHint: 'Drag the map to turn it and look closer',
    heroScroll: 'Scroll to begin',
    exploreTitle: 'Explore it yourself.',
    exploreText: () => 'Rotate, zoom and open any event.',
    exploreBtn: 'Open the map', closeMap: 'Back to the story', clearMinis: 'Clear traces',
    heroK: '100 events · 9000 BC – 2026',
    tourBtn: 'How to use the map', tourSkip: 'Skip', prevEra: 'Previous era', nextEra: 'Next era',
    eraWord: 'Era', allRange: '9000 BC – today', pickEra: 'Choose an era to see its events.',
    evCount: n => `${n} ${n === 1 ? 'event' : 'events'}`,
    tourMouse: [['Drag to turn', 'Hold the mouse button and drag the map'], ['Scroll to zoom', 'Or press the + and − buttons'], ['Choose a beam', 'Each red beam is an event']],
    tourTouch: [['Drag to turn', 'Drag the map with one finger'], ['Pinch to zoom', 'Use two fingers'], ['Tap a beam', 'Each red beam is an event']],
    exploreHint: 'Drag to rotate. Right button or Shift to move. Wheel to zoom.',
    zoomLabel: 'Zoom', zoomIn: 'Zoom in', zoomOut: 'Zoom out', scrubLabel: 'Era filter', allEras: 'All of Latvia',
    indexTitle: 'All events', indexText: 'The same events as on the map, in chronological order. Choose any of them to read more.',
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
}
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// pēdiņas virsraksta sākumā "karājas" ārpus teksta malas, lai burti sākas vienā līnijā ar pārējo tekstu (.hang site.css)
const OPEN_QUOTE = /^[„“"«‘‚]/;
const hang = s => { s = String(s); return OPEN_QUOTE.test(s) ? `<span class="hang">${esc(s[0])}</span>${esc(s.slice(1))}` : esc(s); };

const App = (() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sorted = eventsSorted();
  let webgl = true, exploring = false, openId = null, lastFocus = null;
  let view = { name: 'hero', i: null };   // kur atrodas stāsts
  let scrubEra = null, inIndex = false, menuEra = null;
  const touch = matchMedia('(hover: none)').matches;
  const pad2 = n => String(n).padStart(2, '0');

  /* ---------- Valoda ---------- */
  function applyI18n() {
    document.documentElement.lang = LANG;
    $$('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n, EVENTS.length); });
    $$('[data-i18n-aria]').forEach(el => el.setAttribute('aria-label', t(el.dataset.i18nAria)));
    $$('.lang button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === LANG)));
    document.title = t('brand');
  }
  function setLang(l) {
    if (l === LANG) return;
    LANG = l;
    try { localStorage.setItem('lvk-lang', l); } catch (e) {}
    applyI18n(); renderChapters(); renderIndex(); renderRail(); renderNav();
    if (tour) showTourStep();
    if (webgl) Scene.relabel();
    window.dispatchEvent(new Event('lvk-lang'));
    if (openId) { renderTime(); renderStory(openId, getEvent(openId)); }
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  }

  /* ---------- Saturs ---------- */
  function rangeHTML(era) {
    const a = era.from < 0 ? `${Math.abs(era.from)}<small>${t('bc')}</small>` : era.from;
    const b = era.to >= 2026 ? t('today') : era.to;
    return `<span>${a}</span><span>– ${b}</span>`;
  }
  function eraEvents(i) { return sorted.filter(e => e.era === i); }

  function buildChapters() {
    $('.chapters').innerHTML = ERAS.map((_, i) =>
      `<section class="chapter" id="era-${i}" data-era="${i}" aria-labelledby="era-${i}-title"><div class="chapter-inner"></div></section>`).join('');
    renderChapters();
  }
  function renderChapters() {
    ERAS.forEach((era, i) => {
      const list = eraEvents(i);
      $(`#era-${i} .chapter-inner`).innerHTML = `
        <p class="chapter-range" aria-hidden="true">${rangeHTML(era)}</p>
        <h2 class="chapter-title" id="era-${i}-title">${esc(tx(era))} <span class="sr">(${esc(tx(era.range))})</span></h2>
        <p class="chapter-intro">${esc(tx(era.intro))}</p>
        <ol class="chapter-list">${list.map(e => `
          <li><button type="button" class="ev" data-id="${e.id}"><span class="ev-year">${yearLabel(e, LANG)}</span><span class="ev-title">${hang(tx(e).title)}</span></button></li>`).join('')}
        </ol>`;
    });
  }
  function renderIndex() {
    $('.index-list').innerHTML = ERAS.map((era, i) => `
      <div class="index-era">
        <div class="index-era-head"><h3>${esc(tx(era))}</h3><span>${esc(tx(era.range))}</span></div>
        <ul>${eraEvents(i).map(e => `
          <li><button type="button" class="row" data-id="${e.id}">
            <span class="row-year">${yearLabel(e, LANG)}</span>
            <span class="row-title">${hang(tx(e).title)}</span>
            <span class="row-place">${esc(tx(e).place)}</span>
          </button></li>`).join('')}</ul>
      </div>`).join('');
  }
  function renderRail() {
    $('.rail').innerHTML = ERAS.map((era, i) =>
      `<button type="button" data-era="${i}" aria-label="${esc(tx(era))}" aria-current="${view.name === 'era' && view.i === i}"><span><em>${pad2(i + 1)}</em>${esc(tx(era))}</span></button>`).join('');
  }

  /* ---------- Laikmetu navigācija izpētes režīmā ----------
     Apakšā josla: mājas poga (visa Latvija), iepriekšējais / nākamais laikmets un pašreizējais nosaukums.
     Klikšķis uz nosaukuma atver izvēlni: kreisajā pusē laikmeti, labajā – izvēlētā laikmeta notikumi. */
  const eraName = i => i === null ? t('allEras') : tx(ERAS[i]);
  const eraRange = i => i === null ? t('allRange') : tx(ERAS[i].range);
  function renderNav() {
    $('.nav-cur-k').textContent = scrubEra === null ? t('evCount', EVENTS.length) : `${t('eraWord')} ${pad2(scrubEra + 1)} / ${pad2(ERAS.length)}`;
    $('.nav-cur-t').textContent = eraName(scrubEra);
    $('#navHome').setAttribute('aria-pressed', String(scrubEra === null));
    $('[data-era-step="-1"]').disabled = scrubEra === null;
    $('[data-era-step="1"]').disabled = scrubEra === ERAS.length - 1;
    $('.nav-eras').innerHTML = [null, ...ERAS.map((_, i) => i)].map(i => `
      <li><button type="button" class="nav-era" data-era="${i ?? ''}" aria-pressed="${i === scrubEra}">
        <span class="ne-n">${i === null ? '00' : pad2(i + 1)}</span><span class="ne-t">${esc(eraName(i))}</span><span class="ne-r">${esc(eraRange(i))}</span>
      </button></li>`).join('');
    renderNavEvents(menuEra);
  }
  function renderNavEvents(i) {
    menuEra = i;
    const col = $('.nav-col--ev');
    $$('.nav-era').forEach(b => b.classList.toggle('is-peek', (b.dataset.era === '' ? null : +b.dataset.era) === i));
    col.classList.toggle('is-empty', i === null);
    if (i === null) { $('.nav-ev-k').textContent = t('pickEra'); $('.nav-evs').innerHTML = ''; return; }
    const list = eraEvents(i);
    $('.nav-ev-k').textContent = `${tx(ERAS[i])} · ${t('evCount', list.length)}`;
    $('.nav-evs').innerHTML = list.map(e => `
      <li><button type="button" class="nav-ev" data-id="${e.id}"><span class="nv-y">${yearLabel(e, LANG)}</span><span class="nv-t">${hang(tx(e).title)}</span></button></li>`).join('');
  }
  const menuOpen = () => !$('#navMenu').hidden;
  function toggleMenu(on = !menuOpen()) {
    const m = $('#navMenu');
    if (on === menuOpen()) return;
    $('#navToggle').setAttribute('aria-expanded', String(on));
    document.body.classList.toggle('nav-open', on);
    if (on) {
      if (tour) endTour();
      menuEra = scrubEra; renderNav(); m.hidden = false;
      if (!reduced) {
        gsap.fromTo(m, { y: 16, opacity: 0, scale: 0.98 }, { y: 0, opacity: 1, scale: 1, duration: 0.55, ease: 'power3.out', overwrite: true });
        gsap.from('.nav-era', { y: 10, opacity: 0, duration: 0.5, stagger: 0.035, ease: 'power3.out', delay: 0.08 });
      }
      const cur = $('.nav-era[aria-pressed="true"]'); if (cur) cur.focus({ preventScroll: true });
    } else {
      m.hidden = true;
      if (m.contains(document.activeElement)) $('#navToggle').focus({ preventScroll: true });
    }
  }
  // izvēlas laikmetu: pritumšo pārējos starus, kamera pārlido, uz brīdi parādās laikmeta nosaukums
  function pickEra(i) {
    if (i === scrubEra) return;
    scrubEra = i; menuEra = i;
    renderNav();
    if (!webgl) return;
    Scene.setEra(i);
    Scene.glide(i === null ? 'overview' : 'era', i);
    eraCard(i);
  }
  function stepEra(dir) {
    const n = scrubEra === null ? (dir > 0 ? 0 : null) : scrubEra + dir;
    if (n === null || n < 0) return pickEra(null);
    if (n < ERAS.length) pickEra(n);
  }
  let cardTl = null;
  function eraCard(i) {
    const c = $('.era-card');
    c.innerHTML = `<span class="ec-k caps">${i === null ? t('evCount', EVENTS.length) : `${t('eraWord')} ${pad2(i + 1)}`}</span>
      <span class="ec-t">${esc(eraName(i))}</span><span class="ec-r caps">${esc(eraRange(i))}</span>`;
    if (cardTl) cardTl.kill();
    cardTl = gsap.timeline()
      .fromTo(c, { opacity: 0, y: reduced ? 0 : -12 }, { opacity: 1, y: 0, duration: reduced ? 0 : 0.9, ease: 'power3.out' })
      .from('.era-card .ec-t', { letterSpacing: reduced ? '-.03em' : '.02em', duration: reduced ? 0 : 1.6, ease: 'power3.out' }, 0)
      .to(c, { opacity: 0, duration: reduced ? 0 : 0.9, ease: 'power2.in' }, 2.8);
  }

  /* ---------- Pirmā reize kartē: secīgi padomi ekrāna vidū ---------- */
  const TOUR_KEY = 'lvk-tour';
  const TOUR_ICONS = [
    '<svg viewBox="0 0 48 48"><path d="M19 26V12.5a2.5 2.5 0 0 1 5 0V24m0-2.5a2.5 2.5 0 0 1 5 0V25m0-2a2.5 2.5 0 0 1 5 0v3m0-1.5a2.5 2.5 0 0 1 5 0V32c0 6-4 10-10 10h-2c-4 0-6.5-2-9-5.5L12 30a2.6 2.6 0 0 1 4.2-3L19 30"/><path d="M8 12h6M8 12l2.5-2.5M8 12l2.5 2.5M40 12h-6M40 12l-2.5-2.5M40 12l-2.5 2.5"/></svg>',
    '<svg viewBox="0 0 48 48"><rect x="15" y="7" width="18" height="30" rx="9"/><path d="M24 13v6"/><path d="M24 41v3M20 42l4 3 4-3"/></svg>',
    '<svg viewBox="0 0 48 48"><path d="M24 6v28"/><circle cx="24" cy="6" r="2.5"/><ellipse cx="24" cy="38" rx="11" ry="3.6"/><ellipse cx="24" cy="38" rx="4" ry="1.4"/></svg>'
  ];
  let tour = null;
  function startTour() {
    if (!exploring || openId) return;
    toggleMenu(false);
    tour = { i: 0, timer: 0 };
    $('.tour').hidden = false;
    document.body.classList.add('is-touring');
    showTourStep();
  }
  function showTourStep() {
    const steps = t(touch ? 'tourTouch' : 'tourMouse'), st = steps[tour.i];
    $('.tour-step').innerHTML = `<span class="tour-icon" aria-hidden="true">${TOUR_ICONS[tour.i]}</span>
      <span class="tour-t">${esc(st[0])}</span><span class="tour-line" aria-hidden="true"></span><span class="tour-s caps">${esc(st[1])}</span>
      <span class="tour-dots" aria-hidden="true">${steps.map((_, j) => `<i${j === tour.i ? ' class="is-on"' : ''}></i>`).join('')}</span>`;
    if (!reduced) gsap.timeline()
      .from('.tour-icon', { y: 14, opacity: 0, duration: 0.8, ease: 'power3.out' }, 0)
      .from('.tour-t', { y: 18, opacity: 0, duration: 0.9, ease: 'power3.out' }, 0.08)
      .from('.tour-line', { scaleY: 0, duration: 0.9, ease: 'power3.inOut' }, 0.2)
      .from('.tour-s, .tour-dots', { opacity: 0, duration: 0.7 }, 0.45);
    clearTimeout(tour.timer);
    tour.timer = setTimeout(nextTour, 4200);
  }
  function nextTour() {
    if (!tour) return;
    tour.i++;
    if (tour.i >= 3) return endTour();
    showTourStep();
  }
  function endTour() {
    if (!tour) return;
    clearTimeout(tour.timer); tour = null;
    try { localStorage.setItem(TOUR_KEY, '1'); } catch (e) {}
    document.body.classList.remove('is-touring');
    const el = $('.tour');
    gsap.to(el, { opacity: 0, duration: reduced ? 0 : 0.5, onComplete: () => { el.hidden = true; el.style.opacity = ''; } });
  }
  // padoms nomainās, tiklīdz lietotājs izdara to, ko tas saka
  function tourDid(i) { if (tour && tour.i === i) { clearTimeout(tour.timer); tour.timer = setTimeout(nextTour, 650); } }

  /* ---------- Notikuma stāsts ---------- */
  const COL10 = '0123456789'.split('').map(d => `<span>${d}</span>`).join('');
  function odoHTML(e) {
    const num = String(Math.abs(e.year));
    return num.split('').map(() => `<span class="odo"><span class="odo-col">${COL10}</span></span>`).join('') +
      (e.year < 0 ? `<span class="odo-sfx">${t('bc')}</span>` : '');
  }
  // gads "aizgriežas" no iepriekšējā notikuma gada uz jauno, kā mehānisks skaitītājs
  function rollYear(e, prev) {
    const cols = $$('.s-year .odo-col'), num = String(Math.abs(e.year)), to = num.split('').map(Number);
    const from = (prev ? String(Math.abs(prev.year)) : '').padStart(num.length, '0').slice(-num.length).split('').map(Number);
    cols.forEach((c, i) => {
      if (reduced) { gsap.set(c, { yPercent: -10 * to[i] }); return; }
      gsap.fromTo(c, { yPercent: -10 * from[i] }, { yPercent: -10 * to[i], duration: 1.3 + (cols.length - 1 - i) * 0.18, delay: 0.25, ease: 'power3.inOut' });
    });
  }
  function renderStory(id, prev) {
    const e = getEvent(id), d = tx(e), i = sorted.indexOf(e);
    const before = sorted[i - 1], after = sorted[i + 1];
    const words = d.title.split(' ').map((w, j) => `<span class="w${!j && OPEN_QUOTE.test(w) ? ' w--hang' : ''}"><span>${esc(w)}</span></span>`).join(' ');
    const date = d.date && d.date.trim() !== yearLabel(e, LANG).trim() ? `<span>${esc(d.date)}</span>` : '';
    $('.story-body').innerHTML = `
      <p class="s-year" aria-hidden="true">${odoHTML(e)}</p>
      <p class="s-meta"><span class="sr">${yearLabel(e, LANG)}</span>${date}
        <span><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5"/><path d="M8 0v4M8 12v4M0 8h4M12 8h4"/></svg>${t('coords', e.lat, e.lng)}</span></p>
      <p class="s-kicker caps">${esc(tx(CATEGORIES[e.cat]))}</p>
      <h2 class="s-title" id="storyTitle">${words}</h2>
      <p class="s-sum">${esc(d.summary)}</p>
      <div class="s-text"><span class="s-rule" aria-hidden="true"></span>${d.text.map(p => `<p>${esc(p)}</p>`).join('')}</div>
      <dl class="s-facts">
        <div><dt>${t('place')}</dt><dd>${esc(d.place)}</dd></div>
        ${d.people ? `<div><dt>${t('people')}</dt><dd>${esc(d.people)}</dd></div>` : ''}
        <div><dt>${t('era')}</dt><dd>${esc(tx(ERAS[e.era]))}</dd></div>
        <div><dt>${t('category')}</dt><dd>${esc(tx(CATEGORIES[e.cat]))}</dd></div>
      </dl>
      <div class="s-nav">
        ${before ? `<button type="button" class="s-btn s-btn--prev" data-id="${before.id}" title="${esc(tx(before).title)}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12 4l-6 6 6 6"/></svg><span>${t('prev')}<b>${esc(tx(before).title)}</b></span></button>` : '<span></span>'}
        ${after ? `<button type="button" class="s-btn s-btn--next" data-id="${after.id}" title="${esc(tx(after).title)}"><span>${t('next')}<b>${esc(tx(after).title)}</b></span><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 4l6 6-6 6"/></svg></button>` : '<span></span>'}
      </div>`;
    $('.story-count').textContent = `${pad2(i + 1)} / ${sorted.length}`;
    $('.story-era').textContent = tx(ERAS[e.era]);
    $('[data-step="-1"]').disabled = !before;
    $('[data-step="1"]').disabled = !after;
    $$('.story-time button').forEach(b => b.setAttribute('aria-current', String(b.dataset.id === id)));
    $('.story-panel').scrollTop = 0;

    rollYear(e, prev);
    if (reduced) return;
    gsap.timeline()
      .from('.s-meta, .s-kicker', { y: 10, opacity: 0, duration: 0.8, ease: 'power3.out' }, 0.45)
      .from('.s-title .w > span', { yPercent: 115, duration: 1.1, stagger: 0.06, ease: 'power4.out' }, 0.55)
      .from('.s-sum', { y: 16, opacity: 0, duration: 0.9, ease: 'power3.out' }, 0.9)
      .from('.s-rule', { scaleY: 0, duration: 1.4, ease: 'power3.inOut' }, 1.05)
      .from('.s-text p', { y: 14, opacity: 0, duration: 0.9, stagger: 0.14, ease: 'power3.out' }, 1.1)
      .from('.s-facts > div', { y: 10, opacity: 0, duration: 0.7, stagger: 0.07, ease: 'power3.out' }, 1.35)
      .from('.s-nav', { opacity: 0, duration: 0.8 }, 1.6);
  }
  function renderTime() {
    let html = '';
    sorted.forEach((e, i) => {
      const first = i === 0 || sorted[i - 1].era !== e.era;
      if (first && i) html += '<span class="gap" aria-hidden="true"></span>';
      const label = `${yearLabel(e, LANG)} ${tx(e).title}`;
      html += `<button type="button" data-id="${e.id}" data-label="${esc(label)}" aria-label="${esc(label)}"${first ? ' class="is-era"' : ''} aria-current="${e.id === openId}"></button>`;
    });
    $('.story-time').innerHTML = html;
  }

  // līnija no stara gala kartē līdz gadam tekstā
  const link = { on: false, raf: 0 };
  function drawLink() {
    link.raf = requestAnimationFrame(drawLink);
    if (!openId || !webgl) return;
    const p = Scene.screenOf(openId), path = $('.story-link path'), dot = $('.story-link circle');
    if (!p) return;
    const narrow = innerWidth <= 900, pr = $('.story-panel').getBoundingClientRect();
    let x2, y2, dpath;
    if (narrow) { x2 = p.x; y2 = pr.top; dpath = `M${p.x} ${p.y}L${x2} ${y2}`; }
    else {
      const yr = $('.s-year').getBoundingClientRect();
      x2 = yr.left - 8; y2 = Math.min(Math.max(yr.top + yr.height * 0.55, 90), innerHeight - 90);
      dpath = `M${p.x} ${p.y}L${x2 - 46} ${y2}L${x2} ${y2}`;
    }
    path.setAttribute('d', dpath);
    dot.setAttribute('cx', p.x); dot.setAttribute('cy', p.y);
    $('.story-link').style.visibility = p.vis && p.y < (narrow ? pr.top - 10 : innerHeight) ? '' : 'hidden';
  }
  // līnija un punkts pārklājas – tos rāda un slēpj kā vienu grupu (visu svg), nevis katru atsevišķi
  function showLink() {
    gsap.killTweensOf('.story-link');
    gsap.set('.story-link', { opacity: 1 });
    gsap.to('.story-link path', { strokeDashoffset: 0, duration: reduced ? 0 : 1.1, ease: 'power3.inOut', overwrite: 'auto' });
    gsap.to('.story-link circle', { opacity: 1, duration: reduced ? 0 : 0.4, overwrite: 'auto' });
  }
  function hideLink() {
    gsap.to('.story-link', { opacity: 0, duration: reduced ? 0 : 0.3, ease: 'power2.in', onComplete: () => {
      gsap.set('.story-link path', { strokeDashoffset: 1, overwrite: true });
      gsap.set('.story-link circle', { opacity: 0, overwrite: true });
    } });
  }

  function setInert(el, on) { if (on) el.setAttribute('inert', ''); else el.removeAttribute('inert'); }
  function openEvent(id) {
    const e = getEvent(id); if (!e) return;
    const prev = openId ? getEvent(openId) : null;
    toggleMenu(false); endTour();
    if (!openId) {
      lastFocus = document.activeElement;
      renderTime();
      const st = $('.story'); st.setAttribute('aria-hidden', 'false'); setInert(st, false);
      document.body.classList.add('has-story', 'is-locked');
      setInert($('main'), true); setInert($('.explore-ui'), true);
      setTimeout(() => $('.story-panel').focus({ preventScroll: true }), 60);
      if (!link.raf) drawLink();
    }
    openId = id;
    renderStory(id, prev);
    if (webgl) { hideLink(); Scene.cineFly(id); }
    try { history.replaceState(null, '', '#e-' + id); } catch (e) {}
  }
  function step(dir) {
    const i = sorted.findIndex(e => e.id === openId), n = sorted[i + dir];
    if (n) openEvent(n.id);
  }
  function closeEvent() {
    if (!openId) return;
    openId = null;
    const st = $('.story'); st.setAttribute('aria-hidden', 'true'); setInert(st, true);
    document.body.classList.remove('has-story');
    hideLink();
    cancelAnimationFrame(link.raf); link.raf = 0;
    if (exploring) setInert($('.explore-ui'), false);
    else { document.body.classList.remove('is-locked'); setInert($('main'), false); }
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    if (webgl) {
      Scene.endCine();
      if (exploring) Scene.setEra(scrubEra); else Scene.show(view.name, view.i);
    }
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
  }

  /* ---------- Izpētes režīms ---------- */
  function enterExplore(byDrag = false) {
    if (!webgl) return;
    if (openId) closeEvent();
    exploring = true;
    document.body.classList.add('is-exploring');
    $('.explore-ui').setAttribute('aria-hidden', 'false'); $('.explore-ui').removeAttribute('inert');
    $('main').setAttribute('inert', '');
    document.body.classList.add('is-locked');
    Scene.setExplore(true);
    // paliek tajā pašā laikmetā, kurā lietotājs bija, ritinot
    scrubEra = view.name === 'era' ? view.i : null; renderNav(); Scene.setEra(scrubEra);
    $('#closeMap').focus({ preventScroll: true, focusVisible: !byDrag });
    let seen = false; try { seen = !!localStorage.getItem(TOUR_KEY); } catch (e) {}
    if (!seen) setTimeout(() => { if (exploring && !openId && !tour) startTour(); }, reduced ? 0 : 900);
  }
  function exitExplore() {
    if (openId) closeEvent();
    toggleMenu(false); endTour();
    exploring = false;
    document.body.classList.remove('is-exploring');
    $('.explore-ui').setAttribute('aria-hidden', 'true'); $('.explore-ui').setAttribute('inert', '');
    $('main').removeAttribute('inert');
    Scene.setExplore(false);
    Scene.select(null);
    document.body.classList.remove('is-locked');
    Scene.show(view.name, view.i);
    $('#openMap').focus({ preventScroll: true });
  }

  /* ---------- Ritināšana ---------- */
  function goView(name, i = null) {
    if (view.name === name && view.i === i) return;
    view = { name, i };
    $$('.rail button').forEach(b => b.setAttribute('aria-current', String(name === 'era' && +b.dataset.era === i)));
    $('.rail').classList.toggle('is-hidden', name === 'hero' || inIndex);
    if (webgl && !exploring && !openId) Scene.show(name, i);
  }
  function scrollToEl(el) {
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  }
  function setupScroll() {
    ScrollTrigger.create({ trigger: '.hero', start: 'top top', end: 'bottom 55%', onEnterBack: () => goView('hero') });
    ERAS.forEach((_, i) => ScrollTrigger.create({
      trigger: `#era-${i}`, start: 'top 55%', end: 'bottom 55%',
      onToggle: s => { if (s.isActive) goView('era', i); }
    }));
    ScrollTrigger.create({ trigger: '.explore', start: 'top 55%', end: 'bottom 55%', onToggle: s => { if (s.isActive) goView('overview'); } });
    ScrollTrigger.create({ trigger: '.index', start: 'top 80px', end: 'max', onToggle: s => { inIndex = s.isActive; $('.top').classList.toggle('is-solid', s.isActive); $('.rail').classList.toggle('is-hidden', s.isActive || view.name === 'hero'); } });
  }

  /* ---------- Ielāde ---------- */
  function runLoader() {
    const num = $('.loader-num'), era = $('.loader-era'), bar = $('.loader-bar span');
    const o = { y: -9000 };
    const draw = () => {
      const y = Math.round(o.y);
      num.textContent = y < 0 ? Math.abs(y) : Math.max(1, y);
      era.textContent = y < 0 ? t('bc') : '';
    };
    return new Promise(res => {
      if (reduced) { o.y = 2026; draw(); setTimeout(res, 200); return; }
      gsap.timeline({ onComplete: res })
        .to(o, { y: 2026, duration: 2.6, ease: 'expo.inOut', onUpdate: draw }, 0)
        .to(bar, { scaleX: 1, duration: 2.6, ease: 'expo.inOut' }, 0);
    });
  }
  function reveal() {
    const loader = $('.loader');
    document.body.classList.remove('is-loading');
    if (reduced) { loader.remove(); return; }
    gsap.timeline()
      .to(loader, { yPercent: -100, duration: 1.3, ease: 'power4.inOut', onComplete: () => loader.remove() }, 0)
      .from('.hero-title', { y: 60, opacity: 0, duration: 1.6, ease: 'power4.out' }, 2.4)
      .from('.hero-k', { y: 16, opacity: 0, duration: 1.2, ease: 'power3.out' }, 2.3)
      .from('.hero-hint, .hero-cta, .hero-scroll', { y: 24, opacity: 0, duration: 1.2, stagger: 0.12, ease: 'power3.out' }, 2.8)
      .fromTo('.top', { opacity: 0 }, { opacity: 1, duration: 1, clearProps: 'opacity' }, 2.9);
  }

  /* ---------- Notikumi (events) ---------- */
  function bind() {
    document.addEventListener('click', ev => {
      const lang = ev.target.closest('.lang button');
      if (lang) return setLang(lang.dataset.lang);
      const st = ev.target.closest('[data-step]');
      if (st) return step(+st.dataset.step);
      const evBtn = ev.target.closest('[data-id]');
      if (evBtn) return openEvent(evBtn.dataset.id);
      const rail = ev.target.closest('.rail button');
      if (rail) return scrollToEl($(`#era-${rail.dataset.era}`));
      const ne = ev.target.closest('.nav-era');
      if (ne) return pickEra(ne.dataset.era === '' ? null : +ne.dataset.era);
      const es = ev.target.closest('[data-era-step]');
      if (es) return stepEra(+es.dataset.eraStep);
      const z = ev.target.closest('[data-zoom]');
      if (z) return Scene.zoom(+z.dataset.zoom);
      const a = ev.target.closest('a[href^="#"]');
      // "Karte" galvenē uzreiz atver brīvo kartes skatu
      if (a && a.closest('.top-nav') && a.getAttribute('href') === '#explore' && webgl) { ev.preventDefault(); return enterExplore(); }
      if (a && a.getAttribute('href').length > 1) {
        const el = $(a.getAttribute('href'));
        if (el) { ev.preventDefault(); scrollToEl(el); }
      }
    });
    $('#openMap').addEventListener('click', ev => enterExplore(ev.detail > 0));
    $('#heroMap').addEventListener('click', ev => enterExplore(ev.detail > 0));
    $('#navToggle').addEventListener('click', () => toggleMenu());
    $('#navClose').addEventListener('click', () => toggleMenu(false));
    $('#navHome').addEventListener('click', () => { pickEra(null); if (webgl && scrubEra === null) Scene.glide('overview'); });
    $('#tourBtn').addEventListener('click', () => (tour ? endTour() : startTour()));
    $('.tour-skip').addEventListener('click', endTour);
    // izvēlnē: pietuvojot laikmetam, labajā pusē parādās tā notikumi
    const peek = ev => { const b = ev.target.closest && ev.target.closest('.nav-era'); if (b) { const i = b.dataset.era === '' ? null : +b.dataset.era; if (i !== menuEra) renderNavEvents(i); } };
    $('.nav-eras').addEventListener('pointerover', peek);
    $('.nav-eras').addEventListener('focusin', peek);
    // klikšķis kartē aizver izvēlni; vilkšana un ritenis virza padomus uz priekšu
    const stage = $('.stage');
    stage.addEventListener('pointerdown', () => toggleMenu(false));
    stage.addEventListener('pointerup', () => tourDid(0));
    stage.addEventListener('wheel', () => tourDid(1), { passive: true });
    stage.addEventListener('touchstart', ev => { if (ev.touches.length > 1) tourDid(1); }, { passive: true });
    $$('[data-zoom]').forEach(b => b.addEventListener('click', () => tourDid(1)));
    $('#closeMap').addEventListener('click', exitExplore);
    $('#clearMinis').addEventListener('click', () => { if (webgl) Scene.clearMinis(); });   // apskatīto notikumu zīmes kartē
    $('.story-close').addEventListener('click', closeEvent);
    document.addEventListener('keydown', ev => {
      if (ev.key === 'Escape') { if (openId) closeEvent(); else if (menuOpen()) toggleMenu(false); else if (tour) endTour(); else if (exploring) exitExplore(); }
      // izpētes režīmā: bultas – iepriekšējais / nākamais laikmets, N – ziemeļi uz augšu
      const typing = ev.target.closest && ev.target.closest('input, textarea, .nav-menu');
      if (exploring && !openId && !typing && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
        if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') { ev.preventDefault(); stepEra(ev.key === 'ArrowLeft' ? -1 : 1); }
        if (ev.key === 'n' || ev.key === 'N') Scene.north();
      }
      if (openId && (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight')) { ev.preventDefault(); step(ev.key === 'ArrowLeft' ? -1 : 1); }
      if (ev.key === 'Tab' && openId) {   // fokuss paliek stāstā
        const f = $$('.story button:not(:disabled)'), first = f[0], last = f[f.length - 1];
        if (ev.shiftKey && (document.activeElement === first || document.activeElement === $('.story-panel'))) { ev.preventDefault(); last.focus(); }
        else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
      }
    });
    // šķidrais stikls: atspīdums seko pelei pa paneli vai pogu
    const GLASS = '.map-year, .lang, .chapter-inner, .explore-inner, .btn, .ctl-btn, .nav-bar, .ex-back, .story-close, .story-step button, .hero-hint';
    let glassEl = null;
    document.addEventListener('pointermove', ev => {
      if (ev.pointerType === 'touch') return;
      const g = ev.target.closest && ev.target.closest(GLASS);
      if (glassEl && glassEl !== g) { glassEl.style.removeProperty('--mx'); glassEl.style.removeProperty('--my'); }
      glassEl = g;
      if (!g) return;
      const r = g.getBoundingClientRect();
      g.style.setProperty('--mx', ((ev.clientX - r.left) / r.width * 100).toFixed(1) + '%');
      g.style.setProperty('--my', ((ev.clientY - r.top) / r.height * 100 - 40).toFixed(1) + '%');
    }, { passive: true });
    // saraksta vienums izgaismo staru kartē
    const hl = ev => { const b = ev.target.closest('.chapter .ev'); if (webgl && !exploring) Scene.highlight(b ? b.dataset.id : null); };
    document.addEventListener('pointerover', hl);
    document.addEventListener('focusin', hl);
  }

  async function start() {
    applyI18n(); buildChapters(); renderIndex(); renderRail(); renderNav();
    // gaismas laušana stikla malās strādā tikai Hroma dzinējā (Chrome, Edge)
    try { Glass.init(); } catch (e) { /* stikls bez lēcām */ }
    $('.rail').classList.add('is-hidden');
    gsap.registerPlugin(ScrollTrigger);

    try {
      if (!window.THREE || !window.WebGLRenderingContext) throw new Error('no three');
      Scene.init({ canvas: $('.stage'), labels: $('.map-labels'), tip: $('.map-tip') });
      Scene.onPick(id => openEvent(id));
      Scene.onFree(() => { if (!exploring && !openId) enterExplore(true); });
      Scene.onLand(id => { if (id === openId) showLink(); });
      // ainavas gads kartes stūrī: karte mainās līdz ar laiku
      let mapYear = 2026;
      const drawYear = () => { $('.map-year b').textContent = mapYear < 0 ? `${-mapYear} ${t('bc')}` : (LANG === 'lv' ? mapYear + '.' : String(mapYear)); };
      Scene.onYear(y => { mapYear = y; drawYear(); });
      $('.map-year').classList.add('is-ready');
      window.addEventListener('lvk-lang', drawYear);
    } catch (err) {
      webgl = false; document.body.classList.add('no-webgl');
      $('#openMap').hidden = true; $('#heroMap').hidden = true;
      $('.explore-text').textContent = t('noWebgl');
    }
    bind(); setupScroll();

    const fonts = document.fonts ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 2500))]) : Promise.resolve();
    await Promise.all([fonts, runLoader()]);
    document.body.classList.add('is-locked');
    reveal();
    if (webgl) Scene.intro();
    setTimeout(() => document.body.classList.remove('is-locked'), reduced ? 0 : 2600);

    const m = location.hash.match(/^#e[-\/](.+)$/);
    if (m && getEvent(m[1])) setTimeout(() => openEvent(m[1]), reduced ? 0 : 3400);
  }

  return { start };
})();
