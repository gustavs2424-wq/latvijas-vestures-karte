/* Karte: jūra, kaimiņzemes, Latvija ar mežiem, laukiem, pilsētām un pilīm, notikumu zīmes, kamera un gaisma.
   Ātrums: zemes krāsa tiek uzzīmēta tekstūrā tikai tad, kad mainās gads; ēnas pārzīmē tikai tad, kad kaut kas kustas;
   koki, mājas un zīmes ir instances; izšķirtspēja pati pielāgojas datoram. */
const World = (() => {
  const { TAU, G, lin, clamp01, smooth, lerp, ease, reduced, Builder } = Kit;
  const LON0 = 24.6, LAT0 = 56.88, K = 2.2, COS = Math.cos(LAT0 * Math.PI / 180), TOP = 0.1, FOV = 27;
  const proj = (lon, lat) => [(lon - LON0) * COS * K, -(lat - LAT0) * K];
  const BOX = [...proj(20.85, 58.13), ...proj(28.36, 55.62)];             // Latvijas taisnstūris: x0, z0, x1, z1
  const REG = [-13, -9, 13, 9];                                           // jūras un kaimiņzemju apgabals
  const low = matchMedia('(max-width: 760px)').matches || (navigator.hardwareConcurrency || 8) <= 2;
  const q = new URLSearchParams(location.search).get('q');
  const TREES = q === 'low' || low ? 4600 : 12500, BAKE = q === 'low' ? [1024, 640] : low ? [2048, 1280] : [3072, 1920];

  let renderer, scene, camera, canvas, cb = {}, W = 1, H = 1, sun, hemi, slabTop, sea, pins, labels = [], land, wmask, onStage = true, ready = false;
  const U = { uCover: { value: 0.52 }, uYear: { value: 2026 }, uHole: { value: [new THREE.Vector3(0, 0, -0.1), new THREE.Vector3(0, 0, -0.1)] }, uGrow: { value: reduced ? 1 : 0 }, uCity: { value: new Array(CITIES.length).fill(0) }, uPinK: { value: 1 } };
  const base = m => { m.onBeforeCompile = sh => { sh.uniforms.uFC = G.uFC; }; m.customProgramCacheKey = () => 'base'; return m; };

  /* ---------- Troksnis ---------- */
  const h12 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const vn = (x, y) => { const a = Math.floor(x), b = Math.floor(y), u = smooth(0, 1, x - a), v = smooth(0, 1, y - b); return lerp(lerp(h12(a, b), h12(a + 1, b), u), lerp(h12(a, b + 1), h12(a + 1, b + 1), u), v); };
  const fbm = (x, y) => vn(x, y) * 0.53 + vn(x * 2.03, y * 2.03) * 0.27 + vn(x * 4.1, y * 4.1) * 0.13 + vn(x * 8.3, y * 8.3) * 0.07;
  const gauss = (lon, lat, x, y, sx, sy) => Math.exp(-(((lon - x) / sx) ** 2 + ((lat - y) / sy) ** 2));

  /* ---------- Attāluma lauki ---------- */
  function raster(w, h, box, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true });
    const P = ([lon, lat]) => { const [a, b] = proj(lon, lat); return [(a - box[0]) / (box[2] - box[0]) * w, (b - box[1]) / (box[3] - box[1]) * h]; };
    x.fillStyle = x.strokeStyle = '#fff'; x.lineJoin = x.lineCap = 'round'; draw(x, P, w / (box[2] - box[0]));
    const d = x.getImageData(0, 0, w, h).data, o = new Uint8Array(w * h); for (let i = 0; i < o.length; i++) o[i] = d[i * 4 + 3]; return o;
  }
  const poly = (x, P, pts) => { pts.forEach((p, i) => { const [a, b] = P(p); i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.closePath(); };
  function edt(mask, w, h, inv) {   // precīzs Eiklīda attālums līdz tuvākajam punktam ārpus maskas
    const INF = 1e9, n = Math.max(w, h), f = new Float32Array(n), v = new Int32Array(n), z = new Float32Array(n + 1), g = new Float32Array(w * h);
    for (let i = 0; i < g.length; i++) g[i] = (mask[i] > 127) !== inv ? INF : 0;
    const run = (len, o, s) => {
      let k = 0; for (let i = 0; i < len; i++) f[i] = g[o + i * s]; v[0] = 0; z[0] = -INF; z[1] = INF;
      for (let i = 1; i < len; i++) { let t; do { const r = v[k]; t = (f[i] + i * i - f[r] - r * r) / (2 * i - 2 * r); } while (t <= z[k] && --k > -1); k++; v[k] = i; z[k] = t; z[k + 1] = INF; }
      k = 0; for (let i = 0; i < len; i++) { while (z[k + 1] < i) k++; const r = v[k]; g[o + i * s] = (i - r) * (i - r) + f[r]; }
    };
    for (let x = 0; x < w; x++) run(h, x, w); for (let y = 0; y < h; y++) run(w, y * w, 1);
    for (let i = 0; i < g.length; i++) g[i] = Math.sqrt(g[i]); return g;
  }
  const SW = 1040, SH = 720; let sdf, sdfTex;
  function buildSdf() {
    const all = raster(SW, SH, REG, (x, P) => { NEIGHBOURS.forEach(rings => { x.beginPath(); rings.forEach(r => poly(x, P, r)); x.fill('evenodd'); }); x.beginPath(); poly(x, P, LATVIA_OUTLINE); x.fill(); });
    const lv = raster(SW, SH, REG, (x, P) => { x.beginPath(); poly(x, P, LATVIA_OUTLINE); x.fill(); });
    const bd = raster(SW, SH, REG, (x, P) => { x.lineWidth = 1.5; BORDERS.forEach(l => { x.beginPath(); l.forEach((p, i) => { const [a, b] = P(p); i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.stroke(); }); });
    const px = (REG[2] - REG[0]) / SW, sg = (m) => { const a = edt(m, SW, SH, false), b = edt(m, SW, SH, true); for (let i = 0; i < a.length; i++) a[i] = (a[i] - b[i]) * px; return a; };
    const A = sg(all), L = sg(lv), half = THREE.DataUtils.toHalfFloat, d = new Uint16Array(SW * SH * 4);
    for (let i = 0; i < A.length; i++) { d[i * 4] = half(A[i]); d[i * 4 + 1] = half(L[i]); d[i * 4 + 2] = half(bd[i] / 255); d[i * 4 + 3] = half(1); }
    sdfTex = new THREE.DataTexture(d, SW, SH, THREE.RGBAFormat, THREE.HalfFloatType); sdfTex.minFilter = sdfTex.magFilter = THREE.LinearFilter; sdfTex.needsUpdate = true; sdf = { A, L };
  }
  const sdfAt = (arr, x, z) => { const i = Math.round((x - REG[0]) / (REG[2] - REG[0]) * SW - 0.5), j = Math.round((z - REG[1]) / (REG[3] - REG[1]) * SH - 0.5); return i < 0 || j < 0 || i >= SW || j >= SH ? -9 : arr[j * SW + i]; };
  const inside = (x, z) => sdfAt(sdf.L, x, z) > 0;

  /* ---------- Zemes dati: meža vērtējums, lauki, smiltis, purvi ---------- */
  const MW = 520, MH = 340, WW = 1560, WH = 1020;
  const cityXZ = CITIES.map(([lon, lat]) => proj(lon, lat));
  function buildLandData() {
    wmask = raster(WW, WH, BOX, (x, P, s) => { LAKES.forEach(([, l]) => { x.beginPath(); poly(x, P, l); x.fill(); x.lineWidth = 0.012 * s; x.stroke(); }); RIVERS.forEach(([, w, l]) => { x.lineWidth = Math.max(2, w * 2.6 * s); x.beginPath(); l.forEach((p, i) => { const [a, b] = P(p); i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.stroke(); }); });
    const d = new Uint8Array(MW * MH * 4), F = new Float32Array(MW * MH), inn = [];
    for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) {
      const x = lerp(BOX[0], BOX[2], (i + 0.5) / MW), z = lerp(BOX[1], BOX[3], (j + 0.5) / MH), lon = x / (COS * K) + LON0, lat = -z / K + LAT0, k = j * MW + i;
      let f = fbm(lon * 6.5 + 11, lat * 11 + 4) * 0.62 + vn(lon * 30, lat * 52) * 0.12;
      for (const [a, b, sx, sy, c] of COVER) f += c * gauss(lon, lat, a, b, sx, sy);
      const coast = sdfAt(sdf.A, x, z), sand = coast < 0.03 ? 1 - smooth(0.006, 0.028, coast) : 0; f += 0.3 * (1 - smooth(0.02, 0.1, coast)) * (1 - sand) - sand;
      cityXZ.forEach(([cx, cz], c) => { const r = CITIES[c][2], dd = Math.hypot(x - cx, z - cz); if (dd < r * 2.4) f -= 0.3 * (1 - smooth(r * 0.9, r * 2.4, dd)); });
      let bog = 0; for (const [a, b, sx, sy] of BOGS) bog = Math.max(bog, gauss(lon, lat, a, b, sx, sy)); f -= bog * 0.5;
      const farm = 0.3 + 0.55 * gauss(lon, lat, 23.95, 56.55, 0.95, 0.24) + 0.25 * gauss(lon, lat, 22.55, 56.62, 0.35, 0.15) + 0.2 * gauss(lon, lat, 25.35, 57.4, 0.45, 0.2) + 0.18 * gauss(lon, lat, 26.3, 56.05, 0.45, 0.15);
      F[k] = f; if (inside(x, z)) inn.push(f); d[k * 4 + 1] = clamp01(farm) * 255; d[k * 4 + 2] = sand * 255; d[k * 4 + 3] = clamp01(bog) * 255;
    }
    const S = Float32Array.from(inn).sort(), rank = f => { let a = 0, b = S.length; while (a < b) { const m = (a + b) >> 1; S[m] < f ? a = m + 1 : b = m; } return a / S.length; };
    const pct = new Float32Array(MW * MH); for (let k = 0; k < F.length; k++) { pct[k] = rank(F[k]); d[k * 4] = pct[k] * 255; }
    const t = new THREE.DataTexture(d, MW, MH, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
    land = { tex: t, pct, d };
  }
  const landAt = (x, z) => { const i = Math.floor((x - BOX[0]) / (BOX[2] - BOX[0]) * MW), j = Math.floor((z - BOX[1]) / (BOX[3] - BOX[1]) * MH); return i < 0 || j < 0 || i >= MW || j >= MH ? -1 : j * MW + i; };
  const wet = (x, z) => { const i = Math.floor((x - BOX[0]) / (BOX[2] - BOX[0]) * WW), j = Math.floor((z - BOX[1]) / (BOX[3] - BOX[1]) * WH); return i >= 0 && j >= 0 && i < WW && j < WH && wmask[j * WW + i] > 60; };

  /* ---------- Laiks: pilsētu izmērs un lauku raksts pēc gada ---------- */
  function keyAt(keys, y) { if (y <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (y <= keys[i][0]) return lerp(keys[i - 1][1], keys[i][1], (y - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])); return keys[keys.length - 1][1]; }
  const cityKeys = ([, , , f, kind]) => kind === 'riga' ? [[1199, 0], [1201, 0.1], [1600, 0.17], [1800, 0.26], [1914, 0.62], [1990, 1]] : kind === 'mod' ? [[f, 0], [Math.min(f + 40, 1985), 0.35], [1990, 1]] : kind === 'sov' ? [[f, 0], [f + 15, 0.5], [1990, 1]] : [[f - 1, 0], [f, 0.2], [1700, 0.3], [1850, 0.38], [1914, 0.55], [1990, 1]];
  const FIELDS = [[-9e3, 0.05, 1.1, 0], [1200, 0.052, 3, 0.75], [1840, 0.044, 1.4, 0.9], [1945, 0.135, 1.25, 1], [1992, 0.085, 1.5, 1]];

  /* ---------- Zemes tekstūra (zīmē videokarte, vienreiz katram gadam) ---------- */
  const BAKE_FS = `
    precision highp float; varying vec2 vUv;
    uniform sampler2D uMap, uSdf; uniform vec4 uBox, uReg; uniform float uCov, uSeed; uniform vec3 uField; uniform vec4 uCityP[${CITIES.length}];
    float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    vec2 h2(vec2 p) { return vec2(h(p), h(p + 17.3)); }
    float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    float fb(vec2 p) { return n(p) * 0.5 + n(p * 2.1 + 3.0) * 0.27 + n(p * 4.3 + 7.0) * 0.15 + n(p * 8.7) * 0.08; }
    vec3 c(float r, float g, float b) { return pow(vec3(r, g, b) / 255.0, vec3(2.2)); }
    vec3 crop(float k) { return k < 0.18 ? c(196., 189., 120.) : k < 0.36 ? c(184., 184., 108.) : k < 0.55 ? c(152., 174., 94.) : k < 0.7 ? c(206., 199., 134.) : k < 0.88 ? c(136., 162., 88.) : c(178., 166., 108.); }
    void main() {
      vec2 p = mix(uBox.xy, uBox.zw, vec2(vUv.x, vUv.y));
      vec4 m = texture2D(uMap, vUv); vec2 suv = (p - uReg.xy) / (uReg.zw - uReg.xy); vec3 sd = texture2D(uSdf, suv).rgb;
      float big = fb(p * 1.7 + 4.0), mid = fb(p * 9.0), fine = fb(p * 60.0);
      vec3 col = mix(c(139., 163., 97.), c(166., 180., 116.), smoothstep(0.3, 0.7, mid)); col = mix(col, c(120., 148., 86.), smoothstep(0.45, 0.8, fine) * 0.5);
      // lauki: parceles ar arkla vagām
      float a = 0.35 + floor(big * 5.0) * 0.5; mat2 R = mat2(cos(a), -sin(a), sin(a), cos(a)); vec2 g = R * p + (vec2(n(p * 5.0), n(p * 5.0 + 9.0)) - 0.5) * 0.05; g /= uField.x * vec2(uField.y, 1.0);
      vec2 gi = floor(g), gf = fract(g), id = vec2(0.0); float d1 = 9.0, d2 = 9.0;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)), r = o + 0.5 + (h2(gi + o + uSeed) - 0.5) * 0.72 - gf; float d = max(abs(r.x), abs(r.y)); if (d < d1) { d2 = d1; d1 = d; id = gi + o; } else if (d < d2) d2 = d; }
      float hid = h(id + 3.1 + uSeed), fm = uField.z * smoothstep(0.62, 0.5, h(id + 8.7) * 0.8 - m.g * 0.55 + 0.32);
      vec3 fc = crop(hid); float fa = h(id + 1.7) * 3.14; fc *= 1.0 + 0.045 * sin(dot(p, vec2(cos(fa), sin(fa))) * 420.0); fc *= 0.92 + 0.16 * mid;
      col = mix(col, fc, fm); col = mix(col, c(104., 132., 74.), fm * (1.0 - smoothstep(0.02, 0.07, d2 - d1)) * 0.75);
      // purvi
      float bog = smoothstep(0.35, 0.75, m.a + (mid - 0.5) * 0.5); col = mix(col, mix(c(166., 152., 98.), c(134., 138., 88.), fine), bog); col = mix(col, c(98., 134., 140.), bog * smoothstep(0.63, 0.67, fb(p * 34.0 + 2.0)));
      // mežs
      float fo = smoothstep(1.0 - uCov - 0.012, 1.0 - uCov + 0.03, m.r + (n(p * 42.0) - 0.5) * 0.045); col = mix(col, mix(c(74., 104., 66.), c(92., 122., 76.), mid * 0.6 + fine * 0.5), fo * 0.94);
      col *= 1.0 - 0.2 * fo * (1.0 - smoothstep(0.0, 0.05, m.r - (1.0 - uCov)));
      // pilsētas
      for (int i = 0; i < ${CITIES.length}; i++) { vec4 q = uCityP[i]; if (q.z < 0.002) continue; float d = distance(p, q.xy); float k = 1.0 - smoothstep(q.z * 0.62, q.z * 1.06, d + (n(p * 26.0) - 0.5) * q.z * 0.55); if (k > 0.0) { vec2 s = mat2(cos(q.w), -sin(q.w), sin(q.w), cos(q.w)) * (p - q.xy) / 0.026; vec2 e = abs(fract(s) - 0.5); float st = smoothstep(0.4, 0.45, max(e.x, e.y)); col = mix(col, mix(c(196., 190., 168.), c(226., 220., 204.), st), k * 0.9); } }
      col = mix(col, c(228., 214., 174.), smoothstep(0.25, 0.8, m.b));
      // maigs reljefs: gaisma no kreisās puses
      float e = 0.02, hh = fb(p * 1.7 + 4.0) + fb(p * 5.0) * 0.35, hx = fb((p + vec2(e, 0)) * 1.7 + 4.0) + fb((p + vec2(e, 0)) * 5.0) * 0.35, hz = fb((p + vec2(0, e)) * 1.7 + 4.0) + fb((p + vec2(0, e)) * 5.0) * 0.35;
      col *= clamp(1.0 + ((hx - hh) * 1.0 + (hz - hh) * 0.6) / e * 0.13, 0.82, 1.16);
      col = mix(col, c(236., 232., 214.), (1.0 - smoothstep(0.0, 0.018, sd.g)) * 0.55);
      gl_FragColor = vec4(col, 1.0);
    }`;
  let bake = null; const mixU = { tA: { value: null }, tB: { value: null }, uMix: { value: 0 } };
  function buildBake() {
    const rt = () => { const r = new THREE.WebGLRenderTarget(BAKE[0], BAKE[1], { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, encoding: THREE.sRGBEncoding, anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()) }); return r; };
    const mat = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: BAKE_FS, depthTest: false, depthWrite: false,
      uniforms: { uMap: { value: land.tex }, uSdf: { value: sdfTex }, uBox: { value: new THREE.Vector4(...BOX) }, uReg: { value: new THREE.Vector4(...REG) }, uCov: { value: 0.5 }, uSeed: { value: 0 }, uField: { value: new THREE.Vector3() }, uCityP: { value: CITIES.map(() => new THREE.Vector4()) } } });
    const s = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false; s.add(quad);
    bake = { a: rt(), b: rt(), scene: s, cam: new THREE.Camera(), mat, job: null };
    mixU.tA.value = bake.a.texture; mixU.tB.value = bake.b.texture;
  }
  const BANDS = 6;
  function bakeBand(rt, i, n) { const y0 = Math.floor(rt.height * i / n), y1 = Math.floor(rt.height * (i + 1) / n); rt.texture.generateMipmaps = i === n - 1; rt.scissorTest = true; rt.scissor.set(0, y0, rt.width, y1 - y0); rt.viewport.set(0, 0, rt.width, rt.height); renderer.setRenderTarget(rt); const s = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false; const ac = renderer.autoClear; renderer.autoClear = false; renderer.render(bake.scene, bake.cam); renderer.autoClear = ac; renderer.shadowMap.enabled = s; renderer.setRenderTarget(null); }
  function bakeYear(y) {
    const u = bake.mat.uniforms, f = FIELDS.filter(k => y >= k[0]).pop(); u.uCov.value = keyAt(COVER_KEYS, y); u.uField.value.set(f[1], f[2], f[3]); u.uSeed.value = f[1] * 100;
    CITIES.forEach((c, i) => u.uCityP.value[i].set(cityXZ[i][0], cityXZ[i][1], c[2] * keyAt(cityKeys(c), y), i * 0.7));
  }
  const year = { v: 2026, from: 2026, to: 2026, t: 1, d: 1 };
  function applyYear(y) { year.v = y; U.uYear.value = y; U.uCover.value = keyAt(COVER_KEYS, y); CITIES.forEach((c, i) => { U.uCity.value[i] = keyAt(cityKeys(c), y); }); minis.forEach(m => m.set(y)); shadowDirty = 2; if (cb.year) cb.year(Math.round(y)); }
  // gads mainās: jauno tekstūru sagatavo pa joslām dažos kadros, tad abas mīksti sapludina
  function setYear(y, d = 2.2) {
    if (y === year.to) return; Object.assign(year, { from: year.v, to: y, t: 0, d: reduced ? 0.01 : d });
    bake.job = { y, i: 0 };
  }
  function stepYear(dt) {
    const j = bake.job;
    if (j) {
      if (j.i === 0) { if (mixU.uMix.value > 0 && mixU.uMix.value < 1) { mixU.uMix.value = Math.min(1, mixU.uMix.value + dt * 4); } if (mixU.uMix.value === 1) { [bake.a, bake.b] = [bake.b, bake.a]; mixU.tA.value = bake.a.texture; mixU.tB.value = bake.b.texture; mixU.uMix.value = 0; } if (mixU.uMix.value === 0) { bakeYear(j.y); bakeBand(bake.b, j.i++, BANDS); } }
      else { bakeBand(bake.b, j.i++, BANDS); if (j.i >= BANDS) { bake.job = null; mixU.uMix.value = 1e-4; } }
    } else if (mixU.uMix.value > 0 && mixU.uMix.value < 1) mixU.uMix.value = Math.min(1, mixU.uMix.value + dt / Math.max(0.3, year.d * 0.75));
    if (year.t < 1) { year.t = Math.min(1, year.t + dt / year.d); const k = ease.sine(year.t); applyYear(Math.abs(year.to - year.from) > 1500 ? year.from + (year.to - year.from) * (year.to > year.from ? ease.out(k) : k * k * k) : lerp(year.from, year.to, k)); }
  }

  /* ---------- Latvijas plāksne, jūra, upes ---------- */
  function buildGround() {
    const pts = LATVIA_OUTLINE.map(([a, b]) => { const [x, z] = proj(a, b); return new THREE.Vector2(x, -z); }), g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: TOP, bevelEnabled: false, curveSegments: 1 }).rotateX(-Math.PI / 2);
    const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - BOX[0]) / (BOX[2] - BOX[0]), (p.getZ(i) - BOX[1]) / (BOX[3] - BOX[1]));
    const top = new THREE.MeshStandardMaterial({ map: bake.a.texture, roughness: 0.96 }); top.defines = {};
    top.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, mixU, { uFC: G.uFC, uTime: G.uTime, uNoise: { value: noiseTex }, uCloudK: G.uCloudK });
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tA, tB, uNoise; uniform float uMix, uTime, uCloudK;')
        .replace('#include <map_fragment>', `
          float nw = texture2D(uNoise, vUv * vec2(5.0, 3.1)).r, mk = smoothstep(0.0, 1.0, clamp(uMix * 1.6 - nw * 0.6, 0.0, 1.0));
          vec3 lc = mix(texture2D(tA, vUv).rgb, texture2D(tB, vUv).rgb, mk);
          lc *= 0.93 + 0.14 * texture2D(uNoise, vFW.xz * 2.6).g;
          float cl = texture2D(uNoise, vFW.xz * 0.055 + vec2(uTime * 0.0032, uTime * 0.0012)).b; lc *= 1.0 - uCloudK * smoothstep(0.52, 0.7, cl);
          diffuseColor.rgb = lc;`);
    };
    const side = base(new THREE.MeshStandardMaterial({ map: sideTexture(), roughness: 0.9 }));
    const suv = []; { const idx = g.groups.find(k => k.materialIndex === 1), n = g.attributes.normal; for (let i = idx.start; i < idx.start + idx.count; i++) { uv.setXY(i, (p.getX(i) * Math.abs(n.getZ(i)) + p.getZ(i) * Math.abs(n.getX(i))) * 0.8, p.getY(i) / TOP); } }
    slabTop = new THREE.Mesh(g, [top, side]); slabTop.castShadow = slabTop.receiveShadow = true; scene.add(slabTop);

    const m = new THREE.MeshStandardMaterial({ roughness: 0.34, envMap: Kit.env, envMapIntensity: 0.3 });
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, { uFC: G.uFC, uTime: G.uTime, uSdf: { value: sdfTex }, uNoise: { value: noiseTex }, uReg: { value: new THREE.Vector4(...REG) } });
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uSdf, uNoise; uniform vec4 uReg; float gSea;\n' + Kit.WATER_GLSL + `
        float tw(vec2 p) { return texture2D(uNoise, p).g; }`)
        .replace('#include <color_fragment>', `
          vec2 wp = vFW.xz; vec4 sd = texture2D(uSdf, (wp - uReg.xy) / (uReg.zw - uReg.xy)); float ld = sd.r, aa = fwidth(ld) + 0.002; gSea = 1.0 - smoothstep(-aa, aa, ld);
          float dp = max(0.0, -ld);
          vec3 seaC = mix(vec3(0.33, 0.52, 0.53), vec3(0.165, 0.325, 0.39), smoothstep(0.0, 0.7, dp)); seaC = mix(seaC, vec3(0.115, 0.25, 0.325), smoothstep(0.6, 2.6, dp));
          float nn = tw(wp * 0.35 + uTime * 0.004) - 0.5; seaC *= 1.0 + nn * 0.14;
          float ct = dp / 0.3 + nn * 0.35, cl2 = abs(fract(ct - 0.5) - 0.5) / fwidth(ct); seaC += (1.0 - smoothstep(0.4, 1.4, cl2)) * 0.035 * (1.0 - smoothstep(0.5, 1.5, dp)) * step(0.1, dp);
          float fw = sin(dp * 95.0 - uTime * 0.9 + nn * 9.0); seaC = mix(seaC, vec3(0.93, 0.95, 0.92), smoothstep(0.55, 0.95, fw) * (1.0 - smoothstep(0.015, 0.1, dp)) * 0.55); seaC = mix(seaC, vec3(0.95, 0.96, 0.93), (1.0 - smoothstep(0.0, 0.016, dp)) * 0.65);
          vec3 lan = vec3(0.565, 0.59, 0.515) * (0.94 + 0.12 * tw(wp * 0.22)); lan = mix(lan, vec3(0.36, 0.4, 0.33), smoothstep(0.2, 0.8, sd.b) * 0.5); lan = mix(vec3(0.7, 0.7, 0.62), lan, smoothstep(0.0, 0.04, ld));
          diffuseColor.rgb = mix(lan, seaC, gSea); diffuseColor.rgb *= 0.78 + 0.22 * smoothstep(-0.13, 0.0, -sd.g - 0.0) * 1.0 + 0.0;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.95, roughness, gSea);')
        .replace('#include <normal_fragment_maps>', 'vec2 wg = wv(vFW.xz * 4.2, uTime * 0.8) + wv(vFW.xz * 1.6 + 3.0, uTime * 0.5); normal = normalize(normal + (viewMatrix * vec4(wg.x, 0.0, wg.y, 0.0)).xyz * 0.032 * gSea);');
    };
    sea = new THREE.Mesh(new THREE.PlaneGeometry(REG[2] - REG[0], REG[3] - REG[1]).rotateX(-Math.PI / 2), m); sea.receiveShadow = true; scene.add(sea);

    // upes un ezeri
    const pos = [], idx = [], add = (g2) => { const o = pos.length / 3, a = g2.attributes.position; for (let i = 0; i < a.count; i++) pos.push(a.getX(i), 0, a.getZ(i)); for (let i = 0; i < g2.index.count; i++) idx.push(o + g2.index.getX(i)); };
    LAKES.forEach(([, l]) => { const c = new THREE.CatmullRomCurve3(l.slice(0, -1).map(([a, b]) => { const [x, z] = proj(a, b); return new THREE.Vector3(x, 0, z); }), true), s = new THREE.Shape(c.getPoints(l.length * 3).map(v => new THREE.Vector2(v.x, -v.z))); add(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2)); });
    RIVERS.forEach(([, w, l]) => ribbon(l, w * 0.95, pos, idx));
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rg.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); rg.setIndex(idx);
    const rv = new THREE.Mesh(rg, Kit.water('#4F8AA3', { scale: 9, amp: 0.05, mat: { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 } })); rv.position.y = TOP + 0.0012; rv.receiveShadow = true; scene.add(rv);

    // ceļi un dzelzceļi ar atklāšanas gadu
    const rp = [], ri = [], ry = [], line = (y, l, w, k) => { const n0 = rp.length / 3; ribbon(l, w, rp, ri, 6); for (let i = n0; i < rp.length / 3; i++) ry.push(y, k); };
    ROADS.forEach(([, y, main, l]) => line(y, l, main ? 0.0085 : 0.006, 0)); RAILS.forEach(([y, l]) => line(y, l, 0.0055, 1));
    const og = new THREE.BufferGeometry(); og.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); og.setAttribute('aY', new THREE.Float32BufferAttribute(ry, 2)); og.setIndex(ri);
    const om = new THREE.Mesh(og, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, uniforms: { uYear: U.uYear, uFC: G.uFC, uDim: dim },
      vertexShader: 'attribute vec2 aY; uniform float uYear; varying float vA, vK; varying vec3 vW; void main(){ vK = aY.y; vA = smoothstep(aY.x - 4.0, aY.x + 6.0, uYear); vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }',
      fragmentShader: 'uniform vec4 uFC; uniform float uDim; varying float vA, vK; varying vec3 vW; void main(){ float a = vA * (1.0 - smoothstep(uFC.z, uFC.w, distance(vW.xz, uFC.xy))) * mix(0.8, 0.65, vK) * (1.0 - smoothstep(9.0, 20.0, distance(cameraPosition, vW)) * 0.6); if (a < 0.01) discard; gl_FragColor = vec4(mix(vec3(0.93, 0.9, 0.82), vec3(0.3, 0.28, 0.25), vK) * uDim, a); }' }));
    om.position.y = TOP + 0.0016; om.renderOrder = 1; scene.add(om);
  }
  const dim = { value: 1 };
  function ribbon(l, w, pos, idx, sub = 4) {
    const c = new THREE.CatmullRomCurve3(l.map(([a, b]) => { const [x, z] = proj(a, b); return new THREE.Vector3(x, 0, z); }), false, 'centripetal'), n = l.length * sub; let o = pos.length / 3, prev = false;
    for (let i = 0; i <= n; i++) { const p = c.getPoint(i / n), t = c.getTangent(i / n), k = w * (sub === 4 ? lerp(0.55, 1.15, i / n) : 1) / 2, on = sdfAt(sdf.L, p.x, p.z) > -0.004; pos.push(p.x - t.z * k, 0, p.z + t.x * k, p.x + t.z * k, 0, p.z - t.x * k); if (i && on && prev) idx.push(o - 2, o - 1, o, o - 1, o + 1, o); prev = on; o += 2; }
  }
  function sideTexture() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#CDBF9F'; x.fillRect(0, 0, 256, 64);
    [[0, 5, '#8A8F5C'], [5, 9, '#8C7452'], [14, 14, '#B79B70'], [28, 16, '#CFB98E'], [44, 20, '#E2D6B8']].forEach(([y, h, col]) => { x.fillStyle = col; x.fillRect(0, y, 256, h); });
    const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t;
  }
  let noiseTex;
  function buildNoise() {   // vienmērīgi atkārtojams troksnis trijos mērogos
    const n = 256, d = new Uint8Array(n * n * 4), T = (x, y, p) => { const a = Math.floor(x), b = Math.floor(y), u = smooth(0, 1, x - a), v = smooth(0, 1, y - b), h = (i, j) => h12((i % p + p) % p + p * 3.1, (j % p + p) % p); return lerp(lerp(h(a, b), h(a + 1, b), u), lerp(h(a, b + 1), h(a + 1, b + 1), u), v); };
    const F = (i, j, p) => T(i / n * p, j / n * p, p) * 0.5 + T(i / n * p * 2, j / n * p * 2, p * 2) * 0.27 + T(i / n * p * 4, j / n * p * 4, p * 4) * 0.15 + T(i / n * p * 8, j / n * p * 8, p * 8) * 0.08;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = (j * n + i) * 4; d[k] = T(i / n * 12, j / n * 12, 12) * 255; d[k + 1] = F(i, j, 8) * 255; d[k + 2] = F(i, j, 5) * 255; d[k + 3] = 255; }
    noiseTex = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); noiseTex.wrapS = noiseTex.wrapT = THREE.RepeatWrapping; noiseTex.minFilter = THREE.LinearMipmapLinearFilter; noiseTex.magFilter = THREE.LinearFilter; noiseTex.generateMipmaps = true; noiseTex.needsUpdate = true;
  }

  /* ---------- Koki un mājas ---------- */
  function lite(fn) { const b = new Builder(3); fn(b); const g = b.geometry(0.3); g.deleteAttribute('aC'); g.deleteAttribute('aM'); return g; }
  const INST_PARS = '#include <common>\nattribute vec4 aT; uniform float uCover, uGrow, uTime, uYear; uniform vec3 uHole[2]; uniform float uCity[' + CITIES.length + '];';
  function instMat(kind) {
    const body = kind === 'tree' ? `float s = smoothstep(aT.x, aT.x + 0.02, uCover); if (aT.y >= 0.0) s *= 1.0 - smoothstep(aT.z - 0.05, aT.z + 0.02, uCity[int(aT.y + 0.5)]);`
      : 'float s = smoothstep(aT.z - 0.02, aT.z + 0.02, uCity[int(aT.y + 0.5)]) * smoothstep(aT.x - 3.0, aT.x + 6.0, uYear);';
    const code = `vec2 ip = instanceMatrix[3].xz; ${body}
      s *= smoothstep(uHole[0].z, uHole[0].z + 0.07, distance(ip, uHole[0].xy)) * smoothstep(uHole[1].z, uHole[1].z + 0.07, distance(ip, uHole[1].xy)); float gw = clamp(uGrow * 2.4 - distance(ip, vec2(-0.6, 0.0)) * 0.3, 0.0, 1.0); s *= gw * (2.0 - gw) * (1.0 + 0.35 * sin(gw * 3.14159) * (1.0 - gw));
      vec3 transformed = position * s;
      ${kind === 'tree' ? 'float wy = position.y * position.y; transformed.x += (sin(uTime * 1.4 + ip.x * 9.0 + ip.y * 6.0) * 0.045 + sin(uTime * 2.7 + ip.x * 31.0) * 0.02) * wy * s;' : ''}`;
    const mk = (m, dep) => { m.onBeforeCompile = sh => { Object.assign(sh.uniforms, { uCover: U.uCover, uYear: U.uYear, uGrow: U.uGrow, uHole: U.uHole, uCity: U.uCity, uTime: G.uTime, uFC: G.uFC, uNoise: { value: noiseTex }, uCloudK: G.uCloudK }); sh.vertexShader = sh.vertexShader.replace('#include <common>', INST_PARS).replace('#include <begin_vertex>', code);
      if (!dep) sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uNoise; uniform float uTime, uCloudK;').replace('#include <color_fragment>', '#include <color_fragment>\nfloat cl = texture2D(uNoise, vFW.xz * 0.055 + vec2(uTime * 0.0032, uTime * 0.0012)).b; diffuseColor.rgb *= 1.0 - uCloudK * smoothstep(0.52, 0.7, cl);'); };
      m.customProgramCacheKey = () => 'inst-' + kind + (dep ? 'd' : ''); return m; };
    return [mk(new THREE.MeshLambertMaterial({ vertexColors: true })), mk(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), true)];
  }
  const chunks = [];
  function instances(geo, mats, list, far) {   // far – vienkāršāks modelis skatam no augšas
    if (!list.length) return; const g = geo.clone(), m = new THREE.InstancedMesh(g, mats[0], list.length), t = new Float32Array(list.length * 4), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), c = new THREE.Color(); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    list.forEach((o, i) => { M.compose(new THREE.Vector3(o.x, TOP, o.z), Q.setFromAxisAngle(Y, o.r), new THREE.Vector3(o.s * (o.w || 1), o.s * (o.h || 1), o.s * (o.w || 1))); m.setMatrixAt(i, M); t.set(o.t, i * 4); m.setColorAt(i, c.setRGB(...o.c)); x0 = Math.min(x0, o.x); x1 = Math.max(x1, o.x); z0 = Math.min(z0, o.z); z1 = Math.max(z1, o.z); });
    g.setAttribute('aT', new THREE.InstancedBufferAttribute(t, 4)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3((x0 + x1) / 2, TOP, (z0 + z1) / 2), Math.hypot(x1 - x0, z1 - z0) / 2 + 0.1);
    m.customDepthMaterial = mats[1]; m.castShadow = true; m.receiveShadow = true; scene.add(m);
    let lo = null; if (far) { lo = far.clone(); lo.setAttribute('aT', g.attributes.aT); lo.boundingSphere = g.boundingSphere; } chunks.push({ m, hi: g, lo, c: g.boundingSphere.center, r: g.boundingSphere.radius });
  }
  function buildTrees() {
    const geos = [lite(b => { b.jit = 0; b.cyl(0.05, 0.2, '#6B4B33', 0, 0, 0, { n: 5 }); [[0.27, 0.42, 0.13], [0.21, 0.38, 0.38], [0.14, 0.38, 0.62]].forEach(([r, h, y]) => b.cone(r, h, '#4E7A50', 0, y, 0, { n: 7, g: [0.62, 1.15], r2: 0.004 })); }),
      lite(b => { b.jit = 0; b.cyl(0.035, 0.6, '#B07A52', 0, 0, 0, { n: 5 }); b.ico(0.2, '#5C8757', 0, 0.52, 0, { d: 1, sy: 0.72, k: 1, g: [0.68, 1.15] }).ico(0.15, '#5C8757', 0.08, 0.76, 0.03, { d: 1, sy: 0.72, k: 2, g: [0.75, 1.2] }); }),
      lite(b => { b.jit = 0; b.cyl(0.04, 0.4, '#C9C1AE', 0, 0, 0, { n: 5 }); b.ico(0.26, '#7DA054', 0, 0.3, 0, { d: 1, sy: 1.25, k: 3, g: [0.66, 1.14] }); })];
    const far = [lite(b => { b.jit = 0; b.cone(0.27, 0.62, '#4E7A50', 0, 0.1, 0, { n: 5, g: [0.62, 1.05] }).cone(0.18, 0.5, '#4E7A50', 0, 0.5, 0, { n: 5, g: [0.7, 1.15], r2: 0.004 }); }),
      lite(b => { b.jit = 0; b.cyl(0.04, 0.6, '#B07A52', 0, 0, 0, { n: 3 }); b.ico(0.23, '#5C8757', 0.02, 0.54, 0, { d: 0, sy: 0.9, k: 1, g: [0.68, 1.15] }); }), lite(b => { b.jit = 0; b.cyl(0.04, 0.35, '#C9C1AE', 0, 0, 0, { n: 3 }); b.ico(0.27, '#7DA054', 0, 0.28, 0, { d: 0, sy: 1.25, k: 3, g: [0.66, 1.14] }); })];
    const mats = instMat('tree'), cells = new Map(), stepG = Math.sqrt(9 * 5.4 * 0.62 / TREES) * 0.93; let n = 0;
    for (let z = BOX[1]; z < BOX[3]; z += stepG) for (let x = BOX[0]; x < BOX[2]; x += stepG) {
      const px = x + (h12(x * 3, z * 7) - 0.5) * stepG * 1.1, pz = z + (h12(x * 5 + 2, z * 3 + 1) - 0.5) * stepG * 1.1; if (sdfAt(sdf.L, px, pz) < 0.022 || wet(px, pz)) continue;
      const k = landAt(px, pz); if (k < 0 || land.d[k * 4 + 2] > 60) continue; const r1 = h12(px * 91, pz * 57), thr = 1 - land.pct[k] + (r1 - 0.5) * 0.05; if (thr > 0.87) continue;
      const bog = land.d[k * 4 + 3] / 255; if (bog > 0.5 && r1 > 0.25) continue;
      let ci = -1, cf = 0; cityXZ.forEach(([cx, cz], c) => { const f = Math.hypot(px - cx, pz - cz) / CITIES[c][2]; if (f < 1.05) { ci = c; cf = f; } });
      const coast = 1 - smooth(0.05, 0.3, sdfAt(sdf.A, px, pz)), s = vn(px * 2.2 + 5, pz * 2.2), kind = coast * 0.5 + s * 0.7 > 0.62 ? 1 : h12(px * 13, pz * 17) + s * 0.4 > 0.72 ? 2 : 0, v = 0.86 + h12(px * 7, pz * 11) * 0.28, wm = vn(px * 4, pz * 4) * 0.16;
      const key = Math.floor((px + 5) / 1.2) + ',' + Math.floor((pz + 3) / 1.2) + ',' + kind; if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push({ x: px, z: pz, r: r1 * 6.28, s: (0.052 + h12(px * 31, pz * 71) * 0.026) * (kind === 1 ? 1.12 : kind === 2 ? 0.9 : 1), w: 0.9 + r1 * 0.25, c: [v * (0.96 + wm), v, v * (1 - wm)], t: [thr, ci, cf, 0] }); n++;
    }
    cells.forEach((l, k) => instances(geos[+k.split(',')[2]], mats, l, far[+k.split(',')[2]])); return n;
  }
  function buildTowns() {
    const mk = (wall, roof, h, rh, w = 1, d = 0.8) => lite(b => { b.jit = 0; b.add(new THREE.BoxGeometry(w, h, d).toNonIndexed(), wall, 0, 0, 0); b.gable(d * 1.12, rh, w * 1.08, roof, 0, h, 0, { ry: Math.PI / 2 }); });
    const g = [mk('#EFE6D2', '#B45B43', 0.6, 0.5), mk('#E2C69A', '#A34E3A', 1.15, 0.6, 0.7, 0.8), lite(b => { b.jit = 0; b.add(new THREE.BoxGeometry(1.7, 1.5, 0.6).toNonIndexed(), '#D8D5CA', 0, 0, 0); b.add(new THREE.BoxGeometry(1.74, 0.08, 0.64).toNonIndexed(), '#A7A498', 0, 1.5, 0); })];
    const mats = instMat('town'), L = [[], [], []];
    CITIES.forEach(([, , r, , kind], c) => {
      const [cx, cz] = cityXZ[c], n = Math.round(kind === 'riga' ? 430 : 10 + r * r * 13000), a = c * 0.7;
      for (let i = 0; i < n; i++) { const f = Math.sqrt((i + 0.5) / n), th = i * 2.39996, x = cx + Math.cos(th) * r * f * 0.94, z = cz + Math.sin(th) * r * f * 0.94; if (sdfAt(sdf.L, x, z) < 0.012 || wet(x, z)) continue; const q1 = h12(i, c), blk = (kind === 'sov' || f > 0.55) && q1 > 0.6, old = f < 0.35, k = blk ? 2 : old && q1 < 0.6 ? 1 : 0, v = 0.9 + q1 * 0.16;
        L[k].push({ x, z, r: -a + Math.round(q1 * 3) * Math.PI / 2 + (q1 - 0.5) * 0.2, s: k === 2 ? 0.0155 : 0.0175 + h12(c, i) * 0.005, c: [v, v * (0.96 + 0.04 * h12(i, 3)), v * 0.97], t: [blk ? 1958 : -9999, c, f, 0] }); }
    });
    // viensētas laukos
    const farm = L[0]; for (let i = 0; i < 420; i++) { const x = lerp(BOX[0], BOX[2], h12(i, 5.5)), z = lerp(BOX[1], BOX[3], h12(i, 9.1)), k = landAt(x, z); if (sdfAt(sdf.L, x, z) < 0.05 || wet(x, z) || land.pct[k] > 0.45 || land.d[k * 4 + 3] > 80) continue; farm.push({ x, z, r: h12(i, 2) * 6, s: 0.014, c: [0.95, 0.95, 0.92], t: [1100 + h12(i, 7) * 700, 0, -1, 0] }); }
    L.forEach((l, k) => instances(g[k], mats, l));
  }
  // pilis, pilskalni, baznīcas un ievērojamas ēkas – visas vienā zīmējumā, katra ar saviem gadiem
  function buildLandmarks() {
    const { P } = M, geos = {}, G2 = (k, f) => geos[k] || (geos[k] = lite(f)), out = { position: [], normal: [], color: [], aO: [] };
    const put = (g, lon, lat, s, r, from, to, dx = 0, dz = 0) => { const [x0, z0] = proj(lon, lat), x = x0 + dx, z = z0 + dz, c = Math.cos(r), sn = Math.sin(r), p = g.attributes.position, n = g.attributes.normal, l = g.attributes.color; for (let i = 0; i < p.count; i++) { const a = p.getX(i) * s, b = p.getZ(i) * s, u = n.getX(i), v = n.getZ(i); out.position.push(x + a * c + b * sn, TOP + p.getY(i) * s, z - a * sn + b * c); out.normal.push(u * c + v * sn, n.getY(i), -u * sn + v * c); out.color.push(l.getX(i), l.getY(i), l.getZ(i)); out.aO.push(x, z, from, to); } };
    const castle = c => b => { [[-0.36, 0.36], [0.36, 0.36], [0.36, -0.36], [-0.36, -0.36]].forEach(([x, z], i) => b.cyl(0.13, i === 3 ? 0.62 : 0.42, c, x, 0, z, { n: 12 }).cone(0.17, 0.26, P.roof, x, i === 3 ? 0.62 : 0.42, z, { n: 12 })); b.box(0.72, 0.27, 0.09, c, 0, 0, 0.36).box(0.72, 0.27, 0.09, c, 0, 0, -0.36).box(0.09, 0.27, 0.72, c, -0.36, 0, 0).box(0.09, 0.27, 0.72, c, 0.36, 0, 0).box(0.44, 0.32, 0.2, c, 0, 0, -0.2).gable(0.24, 0.16, 0.46, P.roof, 0, 0.32, -0.2, { ry: Math.PI / 2 }); };
    const ruin = b => { [[-0.36, 0.36, 0.3], [0.36, 0.36, 0.14], [0.36, -0.36, 0.36], [-0.36, -0.36, 0.2]].forEach(([x, z, h]) => b.cyl(0.12, h, P.stoneD, x, 0, z, { n: 10 })); b.box(0.4, 0.16, 0.08, P.stoneD, -0.14, 0, 0.36).box(0.08, 0.2, 0.5, P.stoneD, 0.36, 0, 0).box(0.3, 0.1, 0.08, P.stoneD, 0.1, 0, -0.36); };
    const hill = b => { M.mound(b, 0, 0, 0.62, 0.24, '#8FA35E'); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; b.box(0.09, 0.15, 0.05, P.wood, Math.cos(a) * 0.33, 0.24, Math.sin(a) * 0.33, { ry: -a + Math.PI / 2 }); } b.box(0.28, 0.12, 0.2, P.woodL, 0, 0.24, 0).gable(0.24, 0.13, 0.32, P.thatch, 0, 0.36, 0, { ry: Math.PI / 2 }); };
    FORTS.forEach(([lon, lat, k, f, t], i) => { const br = [24.85, 26.7].includes(lon), r = i * 1.3; if (k === 'hill') put(G2('hill', hill), lon, lat, 0.075, r, f, t); else if (k === 'castle') { put(G2(br ? 'cb' : 'cs', castle(br ? P.brick : P.stone)), lon, lat, 0.075, r, f, t); if (t < 3000) put(G2('ruin', ruin), lon, lat, 0.075, r, t + 2, 9999); } else put(G2('pal', b => { b.box(0.9, 0.28, 0.24, '#E8C98B', 0, 0, -0.24).hip(0.94, 0.13, 0.28, 0.7, P.roof, 0, 0.28, -0.24); for (const s of [-1, 1]) b.box(0.22, 0.28, 0.5, '#E8C98B', s * 0.4, 0, 0.1).hip(0.26, 0.13, 0.54, 0.3, P.roof, s * 0.4, 0.28, 0.1); }), lon, lat, 0.085, 0.3, f, t); });
    const ch = (c, sc) => b => M.church(b, 0, 0, { w: 0.3, l: 0.5, h: 0.26, tw: 0.2, th: 0.5, sh: 0.5, c, sc });
    put(G2('dom', ch(P.brick, P.copper)), 24.105, 56.95, 0.075, -0.5, 1211, 9999, 0.02, -0.02); put(G2('chw', ch(P.paper, P.roof)), 26.53, 55.875, 0.055, 0.4, 1650, 9999, 0.03, -0.03); put(geos.chw, 21.03, 56.51, 0.055, 0.2, 1587, 9999, 0.02, 0.01); put(geos.chw, 27.33, 56.51, 0.05, -0.3, 1685, 9999, -0.02, 0.02); put(geos.chw, 25.42, 57.54, 0.05, 0.6, 1283, 9999, 0.02, 0.02); put(geos.chw, 23.72, 56.65, 0.05, 0.1, 1573, 9999, 0.03, 0.02); put(geos.chw, 27.004, 56.132, 0.06, 0.2, 1780, 9999);
    put(G2('tv', b => { for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; b.rod([Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22], [0, 0.5, 0], 0.035, P.paper); } b.cyl(0.035, 1.1, P.paper, 0, 0.3, 0, { n: 8 }).cyl(0.09, 0.08, P.steel, 0, 0.62, 0, { n: 12 }).cyl(0.014, 0.35, P.red, 0, 1.4, 0, { n: 6 }); }), 24.137, 56.924, 0.11, 0, 1986, 9999, 0.02, 0.04);
    put(G2('lib', b => b.ext([[-0.6, 0], [0.4, 0], [0.4, 0.15], [0.12, 0.66], [0.02, 0.5], [-0.2, 0.2], [-0.6, 0.14]], 0.3, '#A9BCC0', 0, 0, 0)), 24.087, 56.949, 0.085, 0.4, 2014, 9999, -0.045, 0.045);
    const g = new THREE.BufferGeometry(); for (const k in out) g.setAttribute(k, new THREE.Float32BufferAttribute(out[k], k === 'aO' ? 4 : 3));
    const code = '#include <begin_vertex>\nfloat s = smoothstep(aO.z - 2.0, aO.z + 5.0, uYear) * (1.0 - smoothstep(aO.w - 2.0, aO.w + 3.0, uYear)) * smoothstep(0.55, 1.0, uGrow) * smoothstep(uHole[0].z, uHole[0].z + 0.07, distance(aO.xy, uHole[0].xy)) * smoothstep(uHole[1].z, uHole[1].z + 0.07, distance(aO.xy, uHole[1].xy)); vec3 lc = vec3(aO.x, ' + TOP.toFixed(3) + ', aO.y); transformed = lc + (position - lc) * s;';
    const mk = (m, dep) => { m.onBeforeCompile = sh => { Object.assign(sh.uniforms, { uYear: U.uYear, uGrow: U.uGrow, uHole: U.uHole, uFC: G.uFC }); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aO; uniform float uYear, uGrow; uniform vec3 uHole[2];').replace('#include <begin_vertex>', code); }; m.customProgramCacheKey = () => 'mark' + (dep ? 'd' : ''); return m; };
    const m = new THREE.Mesh(g, mk(new THREE.MeshLambertMaterial({ vertexColors: true }))); m.customDepthMaterial = mk(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), true); m.castShadow = m.receiveShadow = true; scene.add(m);
  }

  /* ---------- Notikumu zīmes ---------- */
  let P0 = []; const N = EVENTS.length;
  function layoutPins() {
    P0 = eventsSorted().map((e, i) => { const [x, z] = proj(e.lng, e.lat); return { e, i, x, z, ox: x, oz: z, h: 0.2 + h12(i, 4) * 0.1, lit: 0, tl: 1, hot: 0, th: 0, gone: 0, tg: 0, y: TOP }; });
    for (let it = 0; it < 160; it++) { for (let a = 0; a < N; a++) for (let b = a + 1; b < N; b++) { const p = P0[a], r = P0[b]; let dx = r.x - p.x, dz = r.z - p.z, d = Math.hypot(dx, dz); if (d < 1e-4) { dx = Math.cos(b * 2.4) * 1e-3; dz = Math.sin(b * 2.4) * 1e-3; d = 1e-3; } const m = 0.082; if (d < m) { const k = (m - d) / d * 0.3; p.x -= dx * k; p.z -= dz * k; r.x += dx * k; r.z += dz * k; } } P0.forEach(p => { p.x += (p.ox - p.x) * 0.012; p.z += (p.oz - p.z) * 0.012; }); }
    P0.forEach(p => { p.y = inside(p.x, p.z) ? TOP : 0; });
  }
  let aS, aV;
  function buildPins() {
    const mk = (geo, mat) => { const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; g.setAttribute('position', geo.attributes.position); g.setAttribute('normal', geo.attributes.normal); g.instanceCount = N; g.setAttribute('aP', aP); g.setAttribute('aS', aS); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; scene.add(m); return m; };
    const aP = new THREE.InstancedBufferAttribute(new Float32Array(P0.flatMap(p => [p.x, p.y, p.z, p.h])), 4); aS = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); aS.setUsage(THREE.DynamicDrawUsage);
    const VS = `attribute vec4 aP, aS; uniform float uPinK, uGrow; varying vec3 vN, vW; varying vec4 vS; varying float vY;
      vec3 pin(out float gr) { float d = clamp(uGrow * 3.0 - 2.0 + (aP.x + 4.5) * -0.05 + 0.2, 0.0, 1.0); gr = aS.x * (1.0 - aS.z) * (1.0 - pow(1.0 - d, 3.0)); return vec3(aP.x, aP.y, aP.z); }`;
    const FS = `uniform vec3 uSun; uniform vec4 uFC; uniform vec3 uPaper; varying vec3 vN, vW; varying vec4 vS; varying float vY;`;
    const uni = () => ({ uPinK: U.uPinK, uGrow: U.uGrow, uFC: G.uFC, uPaper: G.uPaper, uSun: { value: new THREE.Vector3(-0.5, 0.75, 0.45).normalize() } });
    const stem = mk(new THREE.CylinderGeometry(1, 1, 1, 8, 1, true).translate(0, 0.5, 0), new THREE.ShaderMaterial({ uniforms: uni(), vertexShader: VS + `
      void main() { float g; vec3 b = pin(g); float h = aP.w * (0.55 + 0.45 * uPinK) * (1.0 + aS.y * 0.55) * g; vec3 p = b + vec3(position.x * 0.0034 * uPinK * (1.0 + aS.y * 0.4), position.y * h, position.z * 0.0034 * uPinK * (1.0 + aS.y * 0.4)) * step(0.001, g); vS = aS; vY = position.y; vN = normal; vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      fragmentShader: FS + 'void main(){ vec3 c = mix(vec3(0.60, 0.13, 0.19), vec3(0.80, 0.17, 0.26), vY); c = mix(c, uPaper, smoothstep(uFC.z, uFC.w, distance(vW.xz, uFC.xy))); gl_FragColor = vec4(c, 1.0); }' }));
    const bead = mk(new THREE.SphereGeometry(1, 20, 14), new THREE.ShaderMaterial({ uniforms: uni(), vertexShader: VS + `
      void main() { float g; vec3 b = pin(g); float h = aP.w * (0.55 + 0.45 * uPinK) * (1.0 + aS.y * 0.55) * g, r = 0.0175 * uPinK * g * (1.0 + aS.y * 0.6); vec3 p = b + vec3(0.0, h + r * 0.6, 0.0) + position * r; vS = aS; vN = normal; vY = 0.0; vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      fragmentShader: FS + `void main(){ vec3 n = normalize(vN), v = normalize(cameraPosition - vW); float d = max(0.0, dot(n, uSun)), s = pow(max(0.0, dot(n, normalize(uSun + v))), 60.0), f = pow(1.0 - max(0.0, dot(n, v)), 3.0);
        vec3 a = mix(vec3(0.83, 0.135, 0.245), vec3(0.79, 0.61, 0.29), vS.w); vec3 c = a * (0.66 + 0.42 * d) + s * 0.7 + f * 0.12; c = mix(c, uPaper, smoothstep(uFC.z, uFC.w, distance(vW.xz, uFC.xy))); gl_FragColor = vec4(c, 1.0); }` }));
    const ring = mk(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...uni(), uTime: G.uTime }, vertexShader: VS + ` varying vec2 vQ; void main() { float g; vec3 b = pin(g); vQ = position.xz; vec3 p = b + vec3(0.0, 0.003, 0.0) + position * 0.085 * (0.6 + 0.4 * uPinK) * step(0.01, g) * (0.45 + 0.55 * aS.y); vS = aS; vS.x *= g; vN = normal; vY = 0.0; vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      fragmentShader: FS + ` uniform float uTime; varying vec2 vQ; void main(){ float r = length(vQ), e = fwidth(r) * 1.2, k = fract(uTime * 0.45); float dot0 = 1.0 - smoothstep(0.16, 0.16 + e, r), w = (1.0 - smoothstep(e, e * 2.2, abs(r - 0.2 - k * 0.76))) * (1.0 - k) * vS.y; float a = max(dot0 * 0.85, w) * vS.x * (1.0 - smoothstep(uFC.z, uFC.w, distance(vW.xz, uFC.xy))); if (a < 0.01) discard; gl_FragColor = vec4(mix(vec3(1.0, 0.985, 0.95), vec3(0.83, 0.135, 0.245), w * 0.3), a); }` }));
    stem.renderOrder = 2; bead.renderOrder = 3; ring.renderOrder = 2; pins = [stem, bead, ring];
  }
  const v3 = new THREE.Vector3();
  const pinTop = p => v3.set(p.x, p.y + p.h * (0.55 + 0.45 * U.uPinK.value) * (1 + p.hot * 0.55) * p.lit, p.z);
  function toScreen(v) { v.project(camera); return { x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * H, z: v.z }; }
  function pick(mx, my, r = 20) {
    let best = null, bd = r; for (const p of P0) { if (p.lit < 0.5 || p.tl < 0.5 || p.gone > 0.5) continue; const a = toScreen(pinTop(p)), b = toScreen(v3.set(p.x, p.y, p.z)); const dx = b.x - a.x, dy = b.y - a.y, k = clamp01(((mx - a.x) * dx + (my - a.y) * dy) / (dx * dx + dy * dy + 1e-3)), d = Math.hypot(mx - a.x - dx * k, my - a.y - dy * k) + k * 9; if (d < bd) { bd = d; best = p; } } return best;
  }

  /* ---------- Apskatīto notikumu mazās zīmes ---------- */
  const minis = [], KEY = 'lvk-minis'; let miniMat = null, miniQ = [];
  const seen = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } };
  function markSeen(id) { const s = seen(); if (!s.includes(id)) { s.push(id); try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} } if (!minis.find(m => m.id === id)) miniQ.push(id); }
  function makeMini(id) {
    const p = P0.find(k => k.e.id === id); if (!p || minis.find(m => m.id === id)) return; if (!miniMat) miniMat = Kit.material(Kit.pieceU());
    const g = new THREE.Group(), body = new THREE.Mesh(Scenes.statics(id), miniMat[0]); body.customDepthMaterial = miniMat[1]; body.castShadow = body.receiveShadow = true;
    const war = p.e.cat === 'war', disc = new THREE.Mesh(new THREE.CircleGeometry(1.06, 40).rotateX(-Math.PI / 2), base(new THREE.MeshLambertMaterial({ color: lin('#8BA160') }))); disc.position.y = 0.006; disc.receiveShadow = true; g.add(body, disc); g.position.set(p.x, p.y, p.z); g.scale.setScalar(0.001); scene.add(g);
    const c0 = lin('#5B4C3B'), c1 = lin('#8BA160'), m = { id, g, p, k: 0, on: 0, set(y) { m.on = y >= p.e.year - 1 ? 1 : 0; const age = clamp01((y - p.e.year) / 30); disc.material.color.copy(war ? c0 : c1).lerp(c1, war ? age : 1); } }; m.set(year.v); minis.push(m); aV = true;
  }
  function clearMinis() { try { localStorage.removeItem(KEY); } catch (e) {} miniQ = []; minis.splice(0).forEach(m => { scene.remove(m.g); m.g.children.forEach(o => o.geometry.dispose()); }); shadowDirty = 2; }

  /* ---------- Dzīvība: mākoņi, putni, buras ---------- */
  const life = []; let clouds;
  function buildLife() {
    const cg = lite(b => { b.jit = 0; [[0, 0, 0, 0.3], [0.3, -0.03, 0.05, 0.23], [-0.3, -0.04, 0.02, 0.22], [0.13, 0.1, -0.09, 0.23], [-0.13, 0.07, 0.1, 0.22], [0.52, -0.09, 0, 0.14], [-0.5, -0.1, 0.03, 0.14]].forEach(([x, y, z, r]) => b.sph(r, '#FFFFFF', x, y - r, z, { n: 18, sy: 0.72, g: [0.86, 1.04] })); });
    const mat = base(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: lin('#8E9A98'), emissiveIntensity: 0.75 })); clouds = new THREE.Group(); scene.add(clouds);
    [[-2.7, -2.9, 0.9], [0.2, -3.5, 1.2], [3.5, -3.1, 0.95], [6.6, -1.4, 0.9], [3.2, 4.1, 1.05], [-0.6, 3.6, 0.9]].forEach(([x, z, s], i) => { const m = new THREE.Mesh(cg, mat); m.scale.set(s * 0.8, s * 0.55, s * 0.62); m.userData = { x, z, s, y: 0.95 + (i % 3) * 0.14, f: i * 2.1 }; clouds.add(m); });
    const bm = Kit.material(Kit.pieceU()), bb = new Builder(5); M.rowboat(bb, { sail: M.P.linen }); const bg = bb.geometry();
    [[-3.75, -0.9, 0.5], [-1.1, -1.75, 0.42], [-1.75, -1.35, 0.3], [-4.7, 0.9, 0.55], [-3.1, -2.3, 0.6]].forEach(([x, z, r], i) => { const m = new THREE.Mesh(bg, bm[0]); m.customDepthMaterial = bm[1]; m.scale.setScalar(0.34); scene.add(m); life.push(t => { const a = t * 0.028 * (i % 2 ? -1 : 1) + i * 2, d = i % 2 ? -1 : 1; m.position.set(x + Math.cos(a) * r, 0.004, z + Math.sin(a) * r * 0.7); m.rotation.set(Math.sin(t * 1.1 + i) * 0.05, -a - d * Math.PI / 2, Math.sin(t * 0.9 + i) * 0.05); }); });
    const wing = s => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.012, s * 0.055, 0.004, -0.004, 0, 0, -0.012], 3)); return g; }, wm = new THREE.MeshBasicMaterial({ color: '#4A5650', side: THREE.DoubleSide, fog: false });
    for (let f = 0; f < 2; f++) for (let i = 0; i < 5; i++) { const o = new THREE.Group(), w = [-1, 1].map(s => new THREE.Mesh(wing(s), wm)); o.add(...w); scene.add(o); const r = f ? 2.2 : 3, dx = (i - 2) * 0.09, dz = Math.abs(i - 2) * 0.08; life.push(t => { const a = t * (f ? 0.05 : -0.04) + f * 2 - (f ? 1 : -1) * dz / r; o.position.set(Math.cos(a) * (r + dx) + (f ? 1 : -0.8), 0.75 + f * 0.15 + Math.sin(t * 0.7 + i) * 0.02, Math.sin(a) * (r + dx) * 0.62); o.rotation.y = -a + (f ? Math.PI : 0); const fl = Math.sin(t * 6 + i * 1.3) * 0.5 * (0.6 + 0.4 * Math.sin(t * 0.8 + i)); w[0].rotation.z = -fl; w[1].rotation.z = fl; o.visible = !story.on; }); }
  }

  /* ---------- Gaisma un noskaņa ---------- */
  const MOOD = { day: ['#E6EBE4', '#FFF1DA', 0.78, '#E9F1F2', 0.46], old: ['#E9EAE0', '#FFE9C6', 0.8, '#EEF0E4', 0.44], war: ['#E3E7E3', '#F6EDDF', 0.72, '#E1E9EC', 0.47], cold: ['#DCE2E1', '#E6ECEF', 0.62, '#DDE7EC', 0.5], night: ['#16261F', '#BFD0E6', 0.36, '#6F8890', 0.36] };
  const ERA_MOOD = ['old', 'old', 'day', 'day', 'cold', 'day']; const mood = { paper: new THREE.Color(MOOD.day[0]), sun: new THREE.Color(MOOD.day[1]), si: 0.78, hc: new THREE.Color(MOOD.day[3]), hi: 0.46 }; let moodGoal = MOOD.day; const tc = new THREE.Color();
  let lastPaper = '';
  function stepMood(dt) {
    const k = 1 - Math.exp(-dt * 2.4), g = moodGoal; mood.paper.lerp(tc.set(g[0]), k); mood.sun.lerp(tc.set(g[1]), k); mood.hc.lerp(tc.set(g[3]), k); mood.si = lerp(mood.si, g[2], k); mood.hi = lerp(mood.hi, g[4], k);
    G.uPaper.value.copy(mood.paper); scene.fog.color.copy(mood.paper); renderer.setClearColor(mood.paper, 1); sun.color.copy(mood.sun); sun.intensity = mood.si; hemi.color.copy(mood.hc); hemi.intensity = mood.hi; dim.value = clamp01((mood.si + mood.hi) / 1.2);
    const s = mood.paper.getStyle(); if (s !== lastPaper) { lastPaper = s; document.documentElement.style.setProperty('--sky', s); }
  }
  let shadowDirty = 3; const box = { x: 0, z: 0, r: 0 };
  function shadowBox(x, z, r) { if (box.x === x && box.z === z && box.r === r) return; Object.assign(box, { x, z, r }); const c = sun.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = 24; c.updateProjectionMatrix(); sun.position.set(x - 4.6, 8.2, z + 4.2); sun.target.position.set(x, 0, z); sun.target.updateMatrixWorld(); sun.shadow.normalBias = r > 2 ? 0.008 : 0.0016; sun.shadow.bias = -0.0002; shadowDirty = 2; }

  /* ---------- Kamera ----------
     cur – pašreizējais skats, goal – mērķis. Ritinot un velkot cur mīksti seko mērķim; lidojumā iet pa loku. */
  const cur = { x: 0, z: 0, d: 24, phi: 0.5, th: -0.6, sx: 0, sy: 0 }, goal = { ...cur }, KEYS = Object.keys(cur); let fly = null, mode = 'scroll', lam = 3.4, orbitT = 0; const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  const wide = () => W > 900;
  const fit = (w, frac) => w / (2 * Math.tan(FOV * Math.PI / 360) * (W / H) * frac);
  const fitH = (h, frac) => h / (2 * Math.tan(FOV * Math.PI / 360) * frac);
  function eraCenter(i) { const l = P0.filter(p => p.e.era === i), x = l.reduce((s, p) => s + p.x, 0) / l.length, z = l.reduce((s, p) => s + p.z, 0) / l.length; return [x, z]; }
  function preset(name, i) {
    const w = wide();
    if (name === 'hero') return w ? { x: 0.1, z: 0.15, d: Math.max(fit(8.9, 0.6), fitH(5.6, 0.86)), phi: 0.86, th: -0.2, sx: 0.33, sy: -0.02 } : { x: 0.1, z: 0, d: fit(8.8, 1.0), phi: 0.74, th: -0.12, sx: 0, sy: -0.34 };
    if (name === 'era') { const [cx, cz] = eraCenter(i), s = i % 2 ? 1 : -1; return w ? { x: cx * 0.5 + 0.1, z: cz * 0.4 + 0.1, d: Math.max(fit(8.9, 0.63), fitH(5.6, 0.92)), phi: 0.8 + (i % 3) * 0.06, th: s * (0.2 + (i % 3) * 0.06), sx: 0.32, sy: 0 } : { x: cx * 0.6, z: cz * 0.5, d: fit(8.8, 1.45), phi: 0.72, th: s * 0.14, sx: 0, sy: 0.4 }; }
    return { x: 0.1, z: 0.1, d: Math.max(fit(8.9, w ? 0.74 : 1.05), fitH(5.6, w ? 0.72 : 0.5)), phi: 0.62, th: 0, sx: 0, sy: w ? 0.02 : 0 };
  }
  function place() {
    const th = cur.th + mouse.sx * 0.05 * (mode === 'free' ? 0.3 : 1), phi = clamp(cur.phi + mouse.sy * 0.02, 0.12, 1.36), s = Math.sin(phi), y0 = story.on ? story.y : 0.05;
    camera.position.set(cur.x + Math.sin(th) * s * cur.d, y0 + Math.cos(phi) * cur.d, cur.z + Math.cos(th) * s * cur.d); camera.lookAt(cur.x, y0, cur.z); camera.near = Math.max(0.05, cur.d * 0.12); camera.far = cur.d + 26; camera.updateProjectionMatrix(); camera.projectionMatrix.elements[8] = -cur.sx; camera.projectionMatrix.elements[9] = -cur.sy; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); camera.updateMatrixWorld();
    U.uPinK.value = clamp(cur.d / 13, 0.32, 1.5) * (wide() ? 1 : 0.8);
  }
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  function flyTo(g, dur = 2.2, done, hop = 0) { Object.assign(goal, g); const dth = goal.th - cur.th; goal.th = cur.th + Math.atan2(Math.sin(dth), Math.cos(dth)); if (reduced) { Object.assign(cur, goal); fly = null; if (done) done(); return; } fly = { a: { ...cur }, t: 0, d: dur, done, hop }; }
  function stepCam(dt) {
    mouse.sx += (mouse.x - mouse.sx) * (1 - Math.exp(-dt * 2.5)); mouse.sy += (mouse.y - mouse.sy) * (1 - Math.exp(-dt * 2.5));
    if (fly) { fly.t = Math.min(1, fly.t + dt / fly.d); const k = ease.io(fly.t), kl = ease.io(Math.min(1, fly.t * 1.12)); for (const n of KEYS) cur[n] = n === 'd' ? Math.exp(lerp(Math.log(fly.a.d), Math.log(goal.d), k)) * (1 + fly.hop * Math.sin(Math.PI * k)) : lerp(fly.a[n], goal[n], n === 'x' || n === 'z' ? kl : k); if (fly.t >= 1) { const f = fly; fly = null; orbitT = 0; if (f.done) f.done(); } }
    else { if (story.on && !story.touched && !reduced) { orbitT += dt; goal.th = story.th + Math.sin(orbitT * 0.16) * 0.42; } const k = 1 - Math.exp(-dt * lam); for (const n of KEYS) cur[n] += (goal[n] - cur[n]) * k; }
    place();
  }
  /* ---------- Skati no lapas ---------- */
  let views = null;
  function scrollTo(a, b, t) {   // divi blakus skati un pāreja starp tiem
    views = [a, b, t]; if (mode !== 'scroll' || story.on) return; const A = preset(...a), B = preset(...b), k = ease.sine(clamp01(t)); for (const n of KEYS) goal[n] = lerp(A[n], B[n], k);
    if (focus && wide()) { const p = P0.find(q2 => q2.e.id === focus); if (p) { goal.x = lerp(goal.x, p.x, 0.3); goal.z = lerp(goal.z, p.z, 0.3); goal.d *= 0.93; } }
  }
  let era = null, focus = null, hover = null;
  function setEra(i, y) { era = i; P0.forEach(p => { p.tl = i === null || p.e.era === i ? 1 : 0; }); if (y !== undefined) setYear(y); if (!story.on) moodGoal = MOOD[i === null ? 'day' : ERA_MOOD[i]]; }
  function setFocus(id) { if (focus === id) return; focus = id; if (views) scrollTo(...views); }

  /* ---------- Notikuma aina ---------- */
  const story = { spawn: null, on: false, id: null, y: 0.05, th: 0, touched: false }, SC = 0.27; let scn = null; const dying = [];
  const fade = { x: 0, z: 0, a: 5.2, b: 9.6 }, fadeGoal = { ...fade };
  function dropScene() { if (scn) { scn.leave(); dying.push(scn); scn = null; } }
  // nākamo un iepriekšējo ainu uzbūvē jau laikus, kad dators ir brīvs
  const stock = new Map(), take = id => { const s = stock.get(id) || Scenes.create(id); stock.delete(id); return s; };
  function prepare(i) { const near = [i + 1, i - 1].map(k => P0[k] && P0[k].e.id).filter(Boolean); stock.forEach((s, id) => { if (!near.includes(id)) { s.dispose(); stock.delete(id); } }); const idle = window.requestIdleCallback || (f => setTimeout(f, 200)); near.forEach(id => idle(() => { if (story.on && P0[i].e.id === story.id && !stock.has(id)) stock.set(id, Scenes.create(id)); })); }
  function open(id) {
    const p = P0.find(k => k.e.id === id); if (!p) return; const first = !story.on, far = Math.hypot(p.x - cur.x, p.z - cur.z); dropScene();
    Object.assign(story, { on: true, id, y: p.y + 0.055, touched: false, th: first ? cur.th * 0.5 : cur.th + (p.x > cur.x ? 0.5 : -0.5) }); if (Math.abs(story.th) > 1.2) story.th *= 0.4; mode = 'free'; lam = 5;
    P0.forEach(k => { k.tg = k === p || Math.hypot(k.x - p.x, k.z - p.z) < 0.42 ? 1 : 0; k.tl = era === null || k.e.era === p.e.era ? 1 : 0; }); setYear(p.e.year, 1.8);
    const w = wide(), g = { x: p.x, z: p.z, d: w ? Math.max(fitH(0.72, 0.6), fit(0.6, 0.38)) : fitH(0.62, 0.4) * Math.max(1, 0.56 / (W / H)), phi: 1.02, th: story.th, sx: w ? -0.4 : 0, sy: w ? -0.04 : 0.5 };
    const dur = clamp(1.7 + Math.min(1, far * 0.25), 1.7, 2.6); if (hole.r > 0) { Object.assign(holeB, hole, { to: -0.1 }); hole.r = -0.1; } Object.assign(hole, { x: p.x, z: p.z, to: 0.31 }); flyTo(g, dur, () => prepare(p.i), first ? 0 : Math.min(0.9, far * 0.55));
    const s = take(id); const spawn = () => { if (story.id !== id) { s.dispose(); return; } s.group.position.set(p.x, p.y + 0.012, p.z); s.group.rotation.y = story.th; s.setScale(SC); s.group.traverse(o => { if (o.isMesh) o.frustumCulled = false; }); scene.add(s.group); scn = s; scn.p = p; moodGoal = MOOD[s.night ? 'night' : ERA_MOOD[p.e.era]]; if (cb.night) cb.night(s.night); };
    story.spawn = null; if (reduced) spawn(); else story.spawn = spawn;
    Object.assign(fadeGoal, { x: p.x, z: p.z, a: 0.55, b: 2.3 }); markSeen(id);
  }
  function close(free) {
    if (!story.on) return; story.on = false; story.id = null; story.spawn = null; dropScene(); hole.to = -0.1; P0.forEach(k => { k.tg = 0; }); setEra(era); Object.assign(fadeGoal, { x: 0, z: 0, a: 5.2, b: 9.6 }); if (cb.night) cb.night(false);
    if (free) { mode = 'free'; lam = 7; flyTo({ d: Math.max(5, fit(8.9, 1.9)), phi: 0.75, sx: 0, sy: 0 }, 1.7); } else { mode = 'scroll'; lam = 3.4; if (views) { const v = views; scrollTo(...v); flyTo({ ...goal }, 1.9); } }
  }
  const hole = { x: 0, z: 0, r: -0.1, to: -0.1 }, holeB = { ...hole };   // vieta ainai: koki un mājas tur pieplok zemei
  function setFree(on, i = null) { if (on) { mode = 'free'; lam = 7; flyTo(preset(i === null ? 'overview' : 'free-era', i), 1.8); if (i !== null) glide(i); } else { mode = 'scroll'; lam = 3.4; if (views) { scrollTo(...views); flyTo({ ...goal }, 1.7); } } }
  function glide(i) { if (i === null) return flyTo(preset('overview'), 1.8); const [cx, cz] = eraCenter(i), g = preset('overview'); flyTo({ ...g, x: cx * 0.6, z: cz * 0.6, d: g.d * 0.82, phi: 0.78, th: (i % 2 ? 1 : -1) * 0.2 }, 1.9); }
  const zoom = k => { fly = null; goal.d = clamp(goal.d * (k > 0 ? 0.68 : 1.47), story.on ? 0.9 : 1.5, story.on ? 3.2 : preset('overview').d * 1.35); if (story.on) story.touched = true; };
  const north = () => { fly = null; goal.th = Math.round(goal.th / TAU) * TAU; };

  /* ---------- Pele un pirksti ---------- */
  function ground(mx, my) { const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(mx / W * 2 - 1, 1 - my / H * 2), camera); const k = (TOP - r.ray.origin.y) / r.ray.direction.y; return k > 0 ? r.ray.at(Math.min(k, 60), new THREE.Vector3()) : null; }
  const pan = (dx, dy) => { const s = 2 * Math.tan(FOV * Math.PI / 360) * cur.d / H, c = Math.cos(cur.th), n = Math.sin(cur.th); goal.x = clamp(goal.x - (dx * c + dy * n / Math.max(0.35, Math.cos(cur.phi))) * s, -4.8, 4.8); goal.z = clamp(goal.z - (-dx * n + dy * c / Math.max(0.35, Math.cos(cur.phi))) * s, -3, 3); };
  function bindInput() {
    const ptr = new Map(); let moved = 0, pinch = 0, mid = null, start = null;
    const at = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    canvas.addEventListener('pointerdown', e => { ptr.set(e.pointerId, at(e)); moved = 0; start = [...at(e), e.pointerType, e.button === 2 || e.shiftKey]; if (mode === 'free') { try { canvas.setPointerCapture(e.pointerId); } catch (x) {} } });
    canvas.addEventListener('pointermove', e => {
      const p = at(e), o = ptr.get(e.pointerId);
      if (!o) { if (e.pointerType === 'mouse') { const h = story.on ? null : pick(...p); setHover(h ? h.e.id : null, true); } return; }
      const dx = p[0] - o[0], dy = p[1] - o[1]; ptr.set(e.pointerId, p); moved += Math.abs(dx) + Math.abs(dy);
      if (mode !== 'free') { if (start && start[2] === 'mouse' && moved > 9 && cb.grab) cb.grab(); return; }
      if (moved < 4) return; if (fly && !story.on) { fly = null; Object.assign(goal, cur); }
      if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (pinch) goal.d = clamp(goal.d * pinch / d, story.on ? 0.9 : 1.5, story.on ? 3.4 : preset('overview').d * 1.35); if (mid && !story.on) pan(m[0] - mid[0], m[1] - mid[1]); pinch = d; mid = m; if (cb.did) cb.did(1); return; }
      if (story.on) { story.touched = true; fly = null; }
      if (start[3] && !story.on) pan(dx, dy); else { goal.th -= dx * 0.0052; goal.phi = clamp(goal.phi - dy * 0.0036, story.on ? 0.55 : 0.16, 1.28); } canvas.classList.add('is-grabbing'); if (cb.did) cb.did(0);
    });
    const up = e => { const had = ptr.delete(e.pointerId); pinch = 0; mid = null; canvas.classList.remove('is-grabbing'); if (had && moved < 6 && e.type === 'pointerup' && !story.on) { const h = pick(...at(e), e.pointerType === 'mouse' ? 20 : 30); if (h && cb.pick) cb.pick(h.e.id); else if (cb.empty) cb.empty(); } };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('pointerleave', () => setHover(null, true)); canvas.addEventListener('contextmenu', e => { if (mode === 'free') e.preventDefault(); });
    canvas.addEventListener('wheel', e => { if (mode !== 'free') return; e.preventDefault(); if (fly && !story.on) { fly = null; Object.assign(goal, cur); } const f = Math.exp(clamp(e.deltaY * (e.deltaMode ? 24 : 1), -140, 140) * 0.0016), d0 = goal.d; goal.d = clamp(goal.d * f, story.on ? 0.9 : 1.5, story.on ? 3.2 : preset('overview').d * 1.35); if (!story.on) { const g = ground(...at(e)); if (g) { const k = 1 - goal.d / d0; goal.x = clamp(goal.x + (g.x - goal.x) * k, -4.8, 4.8); goal.z = clamp(goal.z + (g.z - goal.z) * k, -3, 3); } } else story.touched = true; if (cb.did) cb.did(1); }, { passive: false });
    addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !ptr.size) { mouse.x = e.clientX / W * 2 - 1; mouse.y = e.clientY / H * 2 - 1; } }, { passive: true });
  }
  function setHover(id, own) { if (hover === id) return; hover = id; if (own) canvas.style.cursor = id ? 'pointer' : ''; }

  /* ---------- Vietu nosaukumi ---------- */
  let layer, tip;
  function buildLabels() { layer.textContent = ''; labels = PLACES.map(p => { const el = document.createElement('span'); el.className = 'pl pl--' + p.kind; el.textContent = tx(p); layer.appendChild(el); const [x, z] = proj(p.lon, p.lat); return { p, el, x, z, y: p.kind === 'city' || p.kind === 'town' ? TOP : 0, a: -1, w: 0 }; }); labels.forEach(l => { l.w = l.el.offsetWidth; }); }
  function stepLabels() {
    const used = []; const show = U.uGrow.value > 0.9; const t = hover || (story.on ? null : focus), tp = t && P0.find(p => p.e.id === t);
    if (tp && tp.lit > 0.4 && tp.hot > 0.2) { const s = toScreen(pinTop(tp)); if (tip.dataset.id !== t + LANG) { tip.dataset.id = t + LANG; tip.innerHTML = `<b>${yearLabel(tp.e, LANG)}</b>${esc(tx(tp.e).title)}`; tip.w = tip.offsetWidth; } const tw = tip.w || 160, x = clamp(s.x, tw / 2 + 12, W - tw / 2 - 12); tip.style.transform = `translate3d(${x.toFixed(1)}px,${(s.y - 16).toFixed(1)}px,0) translate(-50%,-100%)`; tip.classList.add('is-on'); used.push([x - tw / 2, s.y - 52, tw, 60]); } else tip.classList.remove('is-on');
    for (const l of labels) {
      const k = l.p.kind, near = cur.d < 7.5; let on = show && !story.on && (k !== 'town' || near) ? 1 : 0; let s;
      if (on) { s = toScreen(v3.set(l.x, l.y, l.z)); if (s.z > 1 || s.x < -60 || s.x > W + 60 || s.y < 40 || s.y > (cb.floor ? cb.floor() : H + 20)) on = 0; if (on && cb.free && s.x - l.w / 2 < cb.free()) on = 0; if (on) { const c = k === 'city' || k === 'town', r = [s.x - (c ? 6 : l.w / 2), s.y - 10, l.w + 12, 20]; for (const u of used) if (r[0] < u[0] + u[2] && r[0] + r[2] > u[0] && r[1] < u[1] + u[3] && r[1] + r[3] > u[1]) { on = 0; break; } if (on) used.push(r); } }
      if (on) l.el.style.transform = `translate3d(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px,0)`; if (on !== l.a) { l.a = on; l.el.classList.toggle('is-on', !!on); }
    }
  }

  /* ---------- Kadrs ---------- */
  let last = 0, T = 0, acc = 0, cnt = 0, pr = 1, prMax = 1, introT = -1, calm = 0;
  function govern(ms) {   // ja kadri kļūst lēni, vispirms samazina izšķirtspēju
    if (ms <= 0 || ms > 250) return; acc += ms; if (++cnt < 45) return; const a = acc / cnt; acc = cnt = 0; if (a > 21 && pr > 0.7) { pr = Math.max(0.7, pr * (a > 34 ? 0.72 : 0.86)); calm = 0; resize(); } else if (a < 12 && pr < prMax && ++calm > 6) { pr = Math.min(prMax, pr * 1.08); calm = 0; resize(); }
  }
  function tick(now) {
    requestAnimationFrame(tick); if (!ready) return; const raw = now - last; last = now; if (!onStage || document.hidden) return; govern(raw); step(Math.min(0.05, Math.max(0, raw / 1000))); renderer.render(scene, camera);
  }
  function step(dt) {
    T += dt; G.uTime.value = T; if (introT >= 0 && introT < 1) { introT = Math.min(1, introT + dt / 2.6); U.uGrow.value = ease.sine(introT); shadowDirty = 2; }
    stepYear(dt); stepCam(dt); stepMood(dt);
    const kf = 1 - Math.exp(-dt * (story.on ? 2.2 : 1.7)); for (const n of ['x', 'z']) fade[n] = lerp(fade[n], fadeGoal[n], 1 - Math.exp(-dt * 4)); fade.a = lerp(fade.a, fadeGoal.a, kf); fade.b = lerp(fade.b, fadeGoal.b, kf); G.uFC.value.set(fade.x, fade.z, fade.a, fade.b);
    [hole, holeB].forEach((h, i) => { if (Math.abs(h.r - h.to) > 0.001) { h.r += (h.to - h.r) * (1 - Math.exp(-dt * 4)); shadowDirty = 2; } U.uHole.value[i].set(h.x, h.z, h.r); });
    const kp = 1 - Math.exp(-dt * 6), kh = 1 - Math.exp(-dt * 9), s = aS.array, vis = seen2; P0.forEach((p, i) => { const hot = p.e.id === hover || (!story.on && p.e.id === focus) ? 1 : 0; p.lit += (p.tl - p.lit) * kp; p.hot += (hot - p.hot) * kh; p.gone += (p.tg - p.gone) * kp; s[i * 4] = p.lit; s[i * 4 + 1] = p.hot; s[i * 4 + 2] = p.gone; s[i * 4 + 3] = vis.has(p.e.id) ? 1 : 0; }); aS.needsUpdate = true;
    if (story.spawn && (!fly || fly.t > 0.46)) { const f = story.spawn; story.spawn = null; f(); }
    if (scn) scn.update(dt); for (let i = dying.length - 1; i >= 0; i--) { dying[i].update(dt); if (dying[i].done) { dying[i].dispose(); dying.splice(i, 1); } }
    for (const m of minis) { const to = m.on && !(story.on && Math.hypot(m.p.x - hole.x, m.p.z - hole.z) < 0.4) ? 1 : 0; if (Math.abs(m.k - to) > 0.002) { m.k += (to - m.k) * (1 - Math.exp(-dt * 5)); m.g.scale.setScalar(0.036 * m.k + 1e-4); m.g.visible = m.k > 0.01; shadowDirty = 2; } }
    if (miniQ.length && !story.on && !fly && introT !== 0 && U.uGrow.value > 0.99) makeMini(miniQ.shift());
    if (!reduced) for (const f of life) f(T); clouds.children.forEach(m => { const u = m.userData, k = smooth(5.5, 9, cur.d) * smooth(0.4, 0.9, U.uGrow.value) * (story.on ? 0 : 1); u.k = lerp(u.k || 0, k, 1 - Math.exp(-dt * 3)); m.visible = u.k > 0.02; m.position.set(u.x + Math.sin(T * 0.02 + u.f) * 0.7, u.y + Math.sin(T * 0.2 + u.f) * 0.02, u.z + Math.cos(T * 0.016 + u.f) * 0.2); m.scale.set(u.s * 0.8 * u.k, u.s * 0.55 * u.k, u.s * 0.62 * u.k); });
    // tālumā koki vienkāršāki; ko pilnībā sedz migla, to nezīmē
    const near = cur.d < 6.5; for (const c of chunks) { if (c.lo) { const g = near && Math.hypot(c.c.x - cur.x, c.c.z - cur.z) - c.r < Math.max(0.35, cur.d * 0.3) ? c.hi : c.lo; if (c.m.geometry !== g) c.m.geometry = g; } c.m.visible = Math.hypot(c.c.x - fade.x, c.c.z - fade.z) - c.r < fade.b; }
    if (story.on) shadowBox(fadeGoal.x, fadeGoal.z, 0.95); else shadowBox(0, 0, 4.9);
    renderer.shadowMap.needsUpdate = shadowDirty > 0 || !!scn || dying.length > 0; if (shadowDirty > 0) shadowDirty--;
    stepLabels(); if (cb.frame) cb.frame(cur);
  }
  const seen2 = { has: id => miniSet.has(id) }, miniSet = new Set();
  function resize() { W = innerWidth; H = canvas.clientHeight || innerHeight; renderer.setPixelRatio(pr); renderer.setSize(W, H, false); camera.aspect = W / H; Kit.PX.value = H * pr / 2; if (views && mode === 'scroll') scrollTo(...views); }

  /* ---------- Sākums: pa soļiem, lai ielādes skaitītājs neapstājas ---------- */
  async function init(o) {
    cb = o; canvas = o.canvas; layer = o.labels; tip = o.tip; const pause = () => new Promise(r => { const c = new MessageChannel(); requestAnimationFrame(() => { c.port1.onmessage = r; c.port2.postMessage(0); }); });
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); renderer.outputEncoding = THREE.sRGBEncoding; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
    prMax = q === 'low' ? 1 : Math.min(devicePixelRatio || 1, low ? 1.75 : 2); pr = prMax; scene = new THREE.Scene(); scene.fog = new THREE.Fog('#E6EBE4', 1, 2); camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 90); Kit.studio(renderer);
    sun = new THREE.DirectionalLight('#FFF1DA', 0.78); sun.castShadow = true; const sm = low || q === 'low' ? 1536 : 3072; sun.shadow.mapSize.set(sm, sm); sun.shadow.radius = 2.4; hemi = new THREE.HemisphereLight('#E9F1F2', '#A39C80', 0.46); scene.add(sun, sun.target, hemi);
    const steps = [buildNoise, buildSdf, buildLandData, buildBake, () => { bakeYear(2026); for (let i = 0; i < BANDS; i++) bakeBand(bake.a, i, BANDS); }, buildGround, buildTrees, buildTowns, buildLandmarks, layoutPins, buildPins, buildLife, buildLabels];
    for (let i = 0; i < steps.length; i++) { await pause(); steps[i](); if (o.progress) o.progress((i + 1) / (steps.length + 1)); }
    seen().forEach(id => { miniSet.add(id); miniQ.push(id); }); resize(); addEventListener('resize', resize); bindInput(); applyYear(2026); Object.assign(cur, preset('hero'), { d: preset('hero').d * 1.25, th: -0.75, phi: 0.6 }); Object.assign(goal, preset('hero')); views = [['hero'], ['hero'], 0];
    await pause(); const warm = ['riga-1201', 'barikades-1991', 'zvejnieki'].map(id => { const s = Scenes.create(id, { instant: true }); s.group.position.set(0, 0.2, 0); s.group.traverse(o2 => { o2.frustumCulled = false; }); scene.add(s.group); s.update(0.1); return s; }); shadowBox(0, 0, 4.9); place(); renderer.shadowMap.needsUpdate = true; renderer.compile(scene, camera); renderer.render(scene, camera); warm.forEach(s => { scene.remove(s.group); s.dispose(); }); if (o.progress) o.progress(1);
    ready = true; last = performance.now(); requestAnimationFrame(tick);
  }
  function intro() { if (reduced) { U.uGrow.value = 1; introT = 1; Object.assign(cur, goal); return; } introT = 0; flyTo(preset('hero'), 3.2); }
  const openSeen = id => { miniSet.add(id); };
  return { init, intro, scrollTo, setEra, setFocus, setHover: id => setHover(id), setFree, glide, zoom, north, open: id => { openSeen(id); open(id); }, close, clearMinis: () => { miniSet.clear(); clearMinis(); }, setYear, relabel: buildLabels, setOnStage: v => { onStage = v; }, get theta() { return cur.th; }, get isFree() { return mode === 'free'; }, _dbg: { step, get renderer() { return renderer; }, get scene() { return scene; }, get camera() { return camera; }, cur, goal, U, P: () => P0, stop: () => { ready = false; }, render: () => renderer.render(scene, camera) } };
})();
