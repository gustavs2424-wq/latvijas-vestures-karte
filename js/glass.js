/* Šķidrā stikla lēcas.
   Katram stikla elementam uzzīmē "nobīdes karti" tieši tā izmērā: pie noapaļotās malas aizmugure tiek
   ievilkta uz iekšu (kā biezā stiklā), vidus paliek nemainīts. Krāsas (R, G, B) nobīdās mazliet atšķirīgi,
   tāpēc malā redzama viegla varavīksne. Strādā Hroma dzinējā (Chrome, Edge, Android); citur paliek matēts stikls. */
const Glass = (() => {
  const BIG = '.chapter-inner, .explore-inner, .story-glass';
  const SMALL = '.map-year, .lang, .btn--ghost, .zoom, .scrub, .story-close, .story-step button, .hero-hint';
  let defs = null, n = 0;
  const done = new WeakMap();

  function supported() {
    // telefonos lēcas izslēgtas: tās noslogo grafikas procesoru un ritināšana kļūst raustīga
    try { return !!(navigator.userAgentData && CSS.supports('backdrop-filter', 'url(#a)') && !matchMedia('(pointer: coarse)').matches); } catch (e) { return false; }
  }

  // nobīdes karte: R = x nobīde, G = y nobīde (0,5 = nekas)
  function mapURL(w, h, radius, ring) {
    const q = w * h > 160000 ? 0.5 : 1;            // lielām plātnēm puse izšķirtspējas pietiek
    const cw = Math.max(2, Math.round(w * q)), ch = Math.max(2, Math.round(h * q));
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const g = c.getContext('2d'), img = g.createImageData(cw, ch), d = img.data;
    const hw = w / 2, hh = h / 2, R = Math.min(radius, hw, hh);
    for (let j = 0; j < ch; j++) {
      const y = (j + 0.5) / q - hh;
      for (let i = 0; i < cw; i++) {
        const x = (i + 0.5) / q - hw;
        // attālums līdz noapaļotā taisnstūra malai un virziens uz āru
        const ax = Math.abs(x) - (hw - R), ay = Math.abs(y) - (hh - R);
        let nx, ny, dist;
        if (ax > 0 && ay > 0) { const l = Math.hypot(ax, ay) || 1; dist = R - l; nx = ax / l; ny = ay / l; }
        else if (ax > ay) { dist = R - ax; nx = 1; ny = 0; }
        else { dist = R - ay; nx = 0; ny = 1; }
        nx *= Math.sign(x) || 1; ny *= Math.sign(y) || 1;
        let k = dist < ring ? 1 - Math.max(0, dist) / ring : 0;
        k = k * k * (3 - 2 * k);                          // gluda pāreja
        const o = (j * cw + i) * 4;
        d[o] = 128 - nx * k * 127; d[o + 1] = 128 - ny * k * 127; d[o + 2] = 128; d[o + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    return c.toDataURL();
  }

  const NS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function filter(id, w, h, url, scale) {
    const f = el('filter', { id, x: 0, y: 0, width: w, height: h, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' });
    el('feImage', { href: url, x: 0, y: 0, width: w, height: h, preserveAspectRatio: 'none', result: 'm' }, f);
    const ch = [['r', '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0', 1], ['g', '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0', 0.9], ['b', '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0', 0.8]];
    ch.forEach(([c, m, s]) => {
      el('feDisplacementMap', { in: 'SourceGraphic', in2: 'm', scale: (scale * s).toFixed(1), xChannelSelector: 'R', yChannelSelector: 'G', result: 'd' + c }, f);
      el('feColorMatrix', { in: 'd' + c, type: 'matrix', values: m, result: c }, f);
    });
    el('feComposite', { in: 'r', in2: 'g', operator: 'arithmetic', k2: 1, k3: 1, result: 'rg' }, f);
    el('feComposite', { in: 'rg', in2: 'b', operator: 'arithmetic', k2: 1, k3: 1 }, f);
    return f;
  }

  function apply(node, big) {
    const r = node.getBoundingClientRect();
    const w = Math.round(node.offsetWidth || r.width), h = Math.round(node.offsetHeight || r.height);
    if (w < 8 || h < 8) return;
    const key = w + 'x' + h;
    const prev = done.get(node);
    if (prev && prev.key === key) return;
    const cs = getComputedStyle(node);
    const radius = Math.min(parseFloat(cs.borderTopLeftRadius) || 0, w / 2, h / 2);
    const ring = big ? Math.min(22, h / 4) : Math.max(5, Math.min(14, h * 0.42));
    const scale = big ? 46 : Math.min(30, h * 0.7);
    const id = prev ? prev.id : 'lg' + (++n);
    if (prev) prev.f.remove();
    const f = filter(id, w, h, mapURL(w, h, radius, ring), scale);
    defs.appendChild(f);
    done.set(node, { key, id, f });
    node.style.setProperty('--lens', `url(#${id})`);
    if (big) node.style.setProperty('--ring', Math.round(ring * 0.8) + 'px');
  }

  let ro = null;
  function scan() {
    document.querySelectorAll(BIG).forEach(e => { if (!done.has(e)) ro.observe(e); apply(e, true); });
    document.querySelectorAll(SMALL).forEach(e => { if (!done.has(e)) ro.observe(e); apply(e, false); });
  }
  function init() {
    if (!supported()) return;
    defs = document.querySelector('.lens-defs defs');
    if (!defs) return;
    document.documentElement.classList.add('lens');
    let t = 0;
    const dirty = new Set();
    ro = new ResizeObserver(entries => {
      entries.forEach(en => dirty.add(en.target));
      clearTimeout(t);
      t = setTimeout(() => { dirty.forEach(e => apply(e, e.matches(BIG))); dirty.clear(); }, 120);
    });
    scan();
    // pogas un paneļi var parādīties vēlāk (stāsts, izpēte, valodas maiņa)
    addEventListener('lvk-lang', () => setTimeout(scan, 50));
  }
  return { init, scan };
})();
