/* Būvkomplekts: ģeometrijas veidotājs, kopīgie materiāli un daļiņas.
   Katrs modelis salikts no daudziem gabaliem, bet zīmējas vienā izsaukumā. Gabalu salikšanos un sabrukšanu
   rēķina videokarte (atribūts aC = gabala centrs + secība), tāpēc animācijas neko nemaksā procesoram. */
const Kit = (() => {
  const TAU = Math.PI * 2;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const colCache = {};
  const lin = h => colCache[h] || (colCache[h] = new THREE.Color(h).convertSRGBToLinear());
  let seed = 1;
  const srnd = s => { seed = s >>> 0 || 1; };
  const rnd = (a = 0, b = 1) => { seed = (seed * 1664525 + 1013904223) >>> 0; return a + (seed / 4294967296) * (b - a); };
  const clamp01 = v => Math.min(1, Math.max(0, v));
  const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = {
    out: t => 1 - Math.pow(1 - t, 3), out5: t => 1 - Math.pow(1 - t, 5),
    io: t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
    sine: t => 0.5 - Math.cos(Math.PI * t) / 2
  };

  /* ---------- Kopīgie uniformi ---------- */
  const G = {
    uTime: { value: 0 },
    uFC: { value: new THREE.Vector4(0, 0, 6, 12) },   // izgaišana papīrā: centrs x, z, sākums, beigas
    uPaper: { value: new THREE.Color('#E6EBE4') },    // sRGB, bez pārvēršanas (three r147 miglu jauc pēc kodēšanas)
    uCloud: { value: null }, uCloudK: { value: 0.22 }
  };
  const C = THREE.ShaderChunk;
  C.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vFW;\n#endif';
  C.fog_vertex = `#ifdef USE_FOG
    vec4 fw4 = vec4(transformed, 1.0);
    #ifdef USE_INSTANCING
      fw4 = instanceMatrix * fw4;
    #endif
    vFW = (modelMatrix * fw4).xyz;
  #endif`;
  C.fog_pars_fragment = '#ifdef USE_FOG\nuniform vec3 fogColor;\nuniform vec4 uFC;\nvarying vec3 vFW;\n#endif';
  C.fog_fragment = '#ifdef USE_FOG\ngl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, smoothstep(uFC.z, uFC.w, distance(vFW.xz, uFC.xy)));\n#endif';

  /* ---------- Ģeometrijas ---------- */
  const geoCache = new Map();
  function cached(key, make) {
    let g = geoCache.get(key);
    if (!g) { g = make(); if (g.index) g = g.toNonIndexed(); g.computeBoundingBox(); geoCache.set(key, g); }
    return g;
  }
  function tris(list, flat = true) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(list, 3));
    if (flat) g.computeVertexNormals();
    return g;
  }
  // kaste ar noslīpinātām malām – malas noķer gaismu, un modelis izskatās pēc īsta maketa
  function chamfer(w, h, d, b) {
    const s = [w / 2, h / 2, d / 2], out = [];
    const v = (sg, ax) => [0, 1, 2].map(i => sg[i] * (s[i] - (i === ax ? 0 : b)));
    const tri = (a, bb, c) => {
      const n = new THREE.Vector3().subVectors(new THREE.Vector3(...bb), new THREE.Vector3(...a)).cross(new THREE.Vector3().subVectors(new THREE.Vector3(...c), new THREE.Vector3(...a)));
      const m = (a[0] + bb[0] + c[0]) * n.x + (a[1] + bb[1] + c[1]) * n.y + (a[2] + bb[2] + c[2]) * n.z;
      if (m < 0) out.push(...a, ...c, ...bb); else out.push(...a, ...bb, ...c);
    };
    const quad = (a, bb, c, dd) => { tri(a, bb, c); tri(a, c, dd); };
    for (let ax = 0; ax < 3; ax++) for (const q of [-1, 1]) {
      const [i, j] = [0, 1, 2].filter(k => k !== ax), g = (p, r) => { const sg = [0, 0, 0]; sg[ax] = q; sg[i] = p; sg[j] = r; return v(sg, ax); };
      quad(g(-1, -1), g(1, -1), g(1, 1), g(-1, 1));
    }
    for (let e = 0; e < 3; e++) {
      const [i, j] = [0, 1, 2].filter(k => k !== e);
      for (const p of [-1, 1]) for (const r of [-1, 1]) {
        const mk = (z, ax) => { const sg = [0, 0, 0]; sg[e] = z; sg[i] = p; sg[j] = r; return v(sg, ax); };
        quad(mk(-1, i), mk(1, i), mk(1, j), mk(-1, j));
      }
    }
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) tri(v([x, y, z], 0), v([x, y, z], 1), v([x, y, z], 2));
    return tris(out);
  }
  const K3 = v => Math.round(v * 1000);
  const GEO = {
    box: (w, h, d) => cached(`b${K3(w)},${K3(h)},${K3(d)}`, () => {
      const m = Math.min(w, h, d);
      return m < 0.022 ? new THREE.BoxGeometry(w, h, d) : chamfer(w, h, d, Math.min(m * 0.14, 0.012));
    }),
    cyl: (r1, r2, h, n) => cached(`c${K3(r1)},${K3(r2)},${K3(h)},${n}`, () => new THREE.CylinderGeometry(r2, r1, h, n, 1)),
    sph: (r, n) => cached(`s${K3(r)},${n}`, () => new THREE.SphereGeometry(r, n, Math.ceil(n * 0.7))),
    ico: (r, d, j) => cached(`i${K3(r)},${d},${j}`, () => {   // nelīdzens akmens vai lapotne
      let g = new THREE.IcosahedronGeometry(r, d); const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + (Math.sin(x / r * 5.1 + j) * Math.cos(z / r * 4.3 + j * 2) + Math.sin(y / r * 6.7 + j * 3)) * 0.09;
        p.setXYZ(i, x * k, y * k, z * k);
      }
      if (d > 1) { g.computeVertexNormals(); const q = g.attributes.normal; for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i).normalize(), n = new THREE.Vector3().fromBufferAttribute(q, i).lerp(v, 0.55).normalize(); q.setXYZ(i, n.x, n.y, n.z); } }
      else g.computeVertexNormals();
      return g;
    }),
    // divslīpju jumts: platums pa x, garums pa z, kore pa z
    gable: (w, h, d) => cached(`g${K3(w)},${K3(h)},${K3(d)}`, () => {
      const a = w / 2, b = d / 2, y0 = -h / 2, y1 = h / 2;
      const A = [-a, y0, -b], B = [a, y0, -b], T = [0, y1, -b], A2 = [-a, y0, b], B2 = [a, y0, b], T2 = [0, y1, b];
      return tris([].concat(A, T, B, A2, B2, T2, A, A2, T2, A, T2, T, B, T, T2, B, T2, B2, A, B, B2, A, B2, A2));
    }),
    hip: (w, h, d, k) => cached(`h${K3(w)},${K3(h)},${K3(d)},${K3(k)}`, () => {   // četrslīpju jumts; k – kores garums
      const a = w / 2, b = d / 2, y0 = -h / 2, y1 = h / 2, r = k / 2;
      const p = w > d ? [[-r, y1, 0], [r, y1, 0]] : [[0, y1, -r], [0, y1, r]];
      const c = [[-a, y0, -b], [a, y0, -b], [a, y0, b], [-a, y0, b]];
      const l = [];
      const q = (...v) => { for (let i = 1; i < v.length - 1; i++) l.push(...v[0], ...v[i], ...v[i + 1]); };
      if (w > d) { q(c[3], c[2], p[1], p[0]); q(c[1], c[0], p[0], p[1]); q(c[2], c[1], p[1]); q(c[0], c[3], p[0]); }
      else { q(c[2], c[1], p[0], p[1]); q(c[0], c[3], p[1], p[0]); q(c[3], c[2], p[1]); q(c[1], c[0], p[0]); }
      return tris(l);
    }),
    tor: (r, t, n) => cached(`t${K3(r)},${K3(t)},${n}`, () => new THREE.TorusGeometry(r, t, 8, n)),
    lathe: (pts, n) => cached('l' + n + pts.map(p => K3(p[0]) + ',' + K3(p[1])).join(';'), () => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n)),
    // bura / izliekts audums: plāns, abpusējs
    sail: (w, h, b) => cached(`v${K3(w)},${K3(h)},${K3(b)}`, () => {
      const l = [], nx = 8, ny = 6, f = (i, j, s) => { const u = i / nx - 0.5, v = j / ny; return [u * w * (1 - v * 0.12), (v - 0.5) * h, Math.cos(u * Math.PI) * Math.sin(v * Math.PI * 0.86 + 0.2) * b + s * 0.004]; };
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        l.push(...f(i, j, 1), ...f(i + 1, j, 1), ...f(i + 1, j + 1, 1), ...f(i, j, 1), ...f(i + 1, j + 1, 1), ...f(i, j + 1, 1));
        l.push(...f(i, j, -1), ...f(i + 1, j + 1, -1), ...f(i + 1, j, -1), ...f(i, j, -1), ...f(i, j + 1, -1), ...f(i + 1, j + 1, -1));
      }
      return tris(l);
    }),
    // izspiests daudzstūris (x, y), biezums pa z
    ext: (pts, d) => cached('e' + K3(d) + pts.map(p => K3(p[0]) + ',' + K3(p[1])).join(';'), () => {
      const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
      return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2);
    }),
    // guļošs izspiests daudzstūris (x, z), augstums pa y
    slab: (pts, h) => cached('f' + K3(h) + pts.map(p => K3(p[0]) + ',' + K3(p[1])).join(';'), () => new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], -p[1]))), { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2)),
    // pussfēra / kupols
    dome: (r, n) => cached(`d${K3(r)},${n}`, () => new THREE.SphereGeometry(r, n, Math.ceil(n / 3), 0, TAU, 0, Math.PI / 2))
  };

  /* ---------- Veidotājs ---------- */
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _v = new THREE.Vector3(), _n = new THREE.Matrix3();
  class Builder {
    constructor(s = 7) { this.pos = []; this.nor = []; this.col = []; this.cen = []; this.met = []; this.stack = [new THREE.Matrix4()]; this.o0 = 0; this.o1 = 1; this.jit = 0.05; this.s = s; srnd(s); this.free = []; }
    get M() { return this.stack[this.stack.length - 1]; }
    // apakšgrupa ar savu novietojumu
    at(x, y, z, ry, fn, s = 1) {
      _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, ry || 0, 0)), _s.set(s, s, s));
      this.stack.push(this.M.clone().multiply(_m)); fn(this); this.stack.pop(); return this;
    }
    tilt(x, y, z, rx, ry, rz, fn, s = 1) {
      _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(s, s, s));
      this.stack.push(this.M.clone().multiply(_m)); fn(this); this.stack.pop(); return this;
    }
    // kad šie gabali salikties: no a līdz b (0..1)
    when(a, b, fn) { const o = [this.o0, this.o1]; this.o0 = a; this.o1 = b; fn(this); [this.o0, this.o1] = o; return this; }
    // y – gabala apakša; o: ry, rx, rz, m (0 matēts, 1 metāls, 2 spīd), sx/sy/sz, c0 (centrēts pa y)
    add(geo, color, x = 0, y = 0, z = 0, o = {}) {
      const bb = geo.boundingBox || (geo.computeBoundingBox(), geo.boundingBox), sy = o.sy || 1;
      _m.compose(_p.set(x, o.mid ? y : y - bb.min.y * sy, z), _q.setFromEuler(_e.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), _s.set(o.sx || 1, sy, o.sz || 1));
      const M = this.M.clone().multiply(_m), N = _n.getNormalMatrix(M), P = geo.attributes.position, R = geo.attributes.normal;
      bb.getCenter(_v).applyMatrix4(M);
      const c = lin(color), j = 1 + (rnd() - 0.5) * 2 * (o.j ?? this.jit), m = o.m || 0, cx = _v.x, cy = _v.y, cz = _v.z, r = rnd(), g = o.g;
      for (let i = 0; i < P.count; i++) {
        _v.fromBufferAttribute(P, i); const ly = (_v.y - bb.min.y) / (bb.max.y - bb.min.y || 1);
        _v.applyMatrix4(M); this.pos.push(_v.x, _v.y, _v.z);
        _v.fromBufferAttribute(R, i).applyMatrix3(N).normalize(); this.nor.push(_v.x, _v.y, _v.z);
        const k = j * (g ? lerp(g[0], g[1], ly) : 1);
        this.col.push(c.r * k, c.g * k, c.b * k);
        this.cen.push(cx, cy, cz, r); this.met.push(m);
      }
      this.free.push([P.count, this.o0, this.o1]);
      return this;
    }
    box(w, h, d, c, x, y, z, o) { return this.add(GEO.box(w, h, d), c, x, y, z, o); }
    cyl(r, h, c, x, y, z, o = {}) { return this.add(GEO.cyl(r, o.r2 ?? r, h, o.n || 16), c, x, y, z, o); }
    cone(r, h, c, x, y, z, o = {}) { return this.add(GEO.cyl(r, o.r2 || 0.0001, h, o.n || 16), c, x, y, z, o); }
    sph(r, c, x, y, z, o = {}) { return this.add(GEO.sph(r, o.n || 14), c, x, y, z, o); }
    ico(r, c, x, y, z, o = {}) { return this.add(GEO.ico(r, o.d ?? 1, o.k ?? Math.floor(rnd(0, 6))), c, x, y, z, o); }
    gable(w, h, d, c, x, y, z, o) { return this.add(GEO.gable(w, h, d), c, x, y, z, o); }
    hip(w, h, d, k, c, x, y, z, o) { return this.add(GEO.hip(w, h, d, k), c, x, y, z, o); }
    tor(r, t, c, x, y, z, o = {}) { return this.add(GEO.tor(r, t, o.n || 32), c, x, y, z, o); }
    lathe(p, c, x, y, z, o = {}) { return this.add(GEO.lathe(p, o.n || 24), c, x, y, z, o); }
    sail(w, h, b, c, x, y, z, o) { return this.add(GEO.sail(w, h, b), c, x, y, z, o); }
    ext(p, d, c, x, y, z, o) { return this.add(GEO.ext(p, d), c, x, y, z, o); }
    slab(p, h, c, x, y, z, o) { return this.add(GEO.slab(p, h), c, x, y, z, o); }
    dome(r, c, x, y, z, o = {}) { return this.add(GEO.dome(r, o.n || 20), c, x, y, z, o); }
    // stienis starp diviem punktiem
    rod(a, b, r, c, o = {}) {
      const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length();
      _q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
      const M = new THREE.Matrix4().compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), _q.clone(), new THREE.Vector3(1, 1, 1));
      this.stack.push(this.M.clone().multiply(M)); this.add(GEO.cyl(r, o.r2 ?? r, L, o.n || 8), c, 0, 0, 0, { ...o, mid: 1 }); this.stack.pop(); return this;
    }
    // aptumšo pie zemes (mīksta ēna spraugās), sakārto gabalus pēc augstuma
    geometry(ao = 0.09) {
      let H = 0.001; for (let i = 1; i < this.cen.length; i += 4) H = Math.max(H, this.cen[i]);
      let v = 0;
      for (const [n, a, b] of this.free) {
        const o = a + (b - a) * clamp01(clamp01(this.cen[v * 4 + 1] / H) * 0.78 + this.cen[v * 4 + 3] * 0.22);
        for (let i = 0; i < n; i++, v++) {
          this.cen[v * 4 + 3] = o;
          if (this.met[v] < 1.5) { const k = lerp(0.72, 1, smooth(-0.01, ao, this.pos[v * 3 + 1])); this.col[v * 3] *= k; this.col[v * 3 + 1] *= k; this.col[v * 3 + 2] *= k; }
        }
      }
      const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n);
      g.setAttribute('position', F(this.pos, 3)); g.setAttribute('normal', F(this.nor, 3)); g.setAttribute('color', F(this.col, 3));
      g.setAttribute('aC', F(this.cen, 4)); g.setAttribute('aM', F(this.met, 1));
      g.computeBoundingSphere(); g.boundingSphere.radius += 0.3;
      return g;
    }
  }

  /* ---------- Modeļu materiāls ---------- */
  const PIECE_PARS = `#include <common>
    attribute vec4 aC; attribute float aM; varying float vM;
    uniform float uBuild, uBreak; uniform vec4 uBrk;
    float h1(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
    mat3 rotA(vec3 a, float t) { float c = cos(t), s = sin(t), o = 1.0 - c; a = normalize(a);
      return mat3(o*a.x*a.x+c, o*a.x*a.y+a.z*s, o*a.z*a.x-a.y*s, o*a.x*a.y-a.z*s, o*a.y*a.y+c, o*a.y*a.z+a.x*s, o*a.z*a.x+a.y*s, o*a.y*a.z-a.x*s, o*a.z*a.z+c); }`;
  const PIECE = `
    vM = aM;
    float bt = clamp((uBuild * 1.32 - aC.w) / 0.32, 0.0, 1.0);
    float be = 1.0 - pow(1.0 - bt, 4.0);
    vec3 transformed = aC.xyz + (position - aC.xyz) * be;
    transformed.y += (1.0 - be) * (0.22 + 0.2 * aC.w);
    if (uBreak > 0.0) {
      float bd = distance(aC.xyz, uBrk.xyz) / uBrk.w, r = h1(aC.xyz);
      if (bd < 1.0) {
        float t = max(0.0, uBreak - bd * 0.55 - r * 0.25);
        vec3 dir = normalize(aC.xyz - uBrk.xyz + vec3(r - 0.5, 0.25, fract(r * 7.0) - 0.5) * 0.35);
        float fl = 0.02 + r * 0.03, y = aC.y + (dir.y * 0.9 + 0.5) * t - 2.6 * t * t;
        float st = y < fl ? 1.0 : 0.0, tt = min(t, 0.75);
        vec3 c = vec3(aC.x + dir.x * tt * 0.75, max(y, min(fl, aC.y)), aC.z + dir.z * tt * 0.75);
        if (t > 0.0) transformed = c + rotA(vec3(r, 0.4, 1.0 - r) - 0.3, tt * (3.0 + r * 5.0)) * (position - aC.xyz);
      }
    }`;
  let envMap = null;
  function material(u) {
    const mk = (m, depth) => {
      m.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, u, { uFC: G.uFC });
        sh.vertexShader = sh.vertexShader.replace('#include <common>', PIECE_PARS).replace('#include <begin_vertex>', PIECE);
        if (!depth) sh.fragmentShader = sh.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying float vM;')
          .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, 0.3, clamp(vM, 0.0, 1.0) * step(vM, 1.5));')
          .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vM > 0.5 && vM < 1.5 ? 0.5 : 0.0;')
          .replace('#include <emissivemap_fragment>', 'if (vM > 1.5) totalEmissiveRadiance += diffuseColor.rgb * 0.9;');
      };
      m.customProgramCacheKey = () => depth ? 'piece-d' : 'piece';
      return m;
    };
    return [mk(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.84, envMap, envMapIntensity: 0.55 })),
      mk(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), true)];
  }
  const pieceU = () => ({ uBuild: { value: 1 }, uBreak: { value: 0 }, uBrk: { value: new THREE.Vector4(0, 0, 0, 1) } });
  function mesh(geo, u = pieceU()) {
    const [m, d] = material(u), o = new THREE.Mesh(geo, m);
    o.customDepthMaterial = d; o.castShadow = o.receiveShadow = true; o.userData.u = u;
    return o;
  }

  /* ---------- Ūdens (paliktņiem, upēm, ezeriem) ---------- */
  const WATER_GLSL = `
    uniform float uTime;
    vec2 wv(vec2 p, float t) {
      vec2 g = vec2(0.0); p += sin(p.yx * 0.9 + 1.3) * 0.6;
      g += vec2(1.0, 0.3) * cos(dot(p, vec2(9.0, 2.7)) + t * 1.1);
      g += vec2(-0.4, 1.0) * cos(dot(p, vec2(-5.1, 12.7)) + t * 1.4) * 0.8;
      g += vec2(0.8, -0.9) * cos(dot(p, vec2(17.0, -19.0)) + t * 1.9) * 0.6;
      p += sin(p.yx * 1.7 + t * 0.3) * 0.35;
      g += vec2(-1.0, -0.6) * cos(dot(p, vec2(-31.0, -18.0)) + t * 2.6) * 0.45;
      return g;
    }`;
  function water(color = '#6FA3B4', o = {}) {
    const m = new THREE.MeshStandardMaterial({ color: lin(color), roughness: 0.3, metalness: 0, envMap, envMapIntensity: 0.42, ...o.mat });
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, { uTime: G.uTime, uFC: G.uFC });
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + WATER_GLSL)
        .replace('#include <normal_fragment_maps>', `vec2 wg = wv(vFW.xz * ${(o.scale || 6).toFixed(1)}, uTime);
          normal = normalize(normal + (viewMatrix * vec4(wg.x, 0.0, wg.y, 0.0)).xyz * ${(o.amp || 0.07).toFixed(3)});`)
        .replace('#include <color_fragment>', `diffuseColor.rgb *= 0.97 + 0.03 * wv(vFW.xz * ${(o.scale || 6).toFixed(1)} * 0.6, uTime * 0.7).x;`);
    };
    m.customProgramCacheKey = () => 'water' + (o.scale || 6) + '_' + (o.amp || 0.07);
    return m;
  }

  /* ---------- Karogi: audums vējā, rēķina videokarte ---------- */
  const FLAGS = {
    lv: [['#9D2235', 2], ['#F6F3EA', 1], ['#9D2235', 2]], se: 'cross:#1F5A99:#F2C230', pl: [['#F6F3EA', 1], ['#C8374A', 1]],
    ru: [['#F6F3EA', 1], ['#2C4C8C', 1], ['#C23A3A', 1]], de: [['#26272B', 1], ['#F6F3EA', 1], ['#C23A3A', 1]],
    red: [['#B8242F', 1]], lt: [['#E8B93A', 1], ['#2F6B46', 1], ['#B23A3E', 1]], ee: [['#3F78B5', 1], ['#26272B', 1], ['#F6F3EA', 1]],
    order: 'cross:#F6F3EA:#26272B', kurz: [['#9D2235', 1], ['#F6F3EA', 1]], liv: [['#2F6B46', 2], ['#F6F3EA', 1], ['#2C5C9A', 2]],
    eu: 'stars', nato: 'nato', riga: 'cross:#F6F3EA:#9D2235', white: [['#F2EEE2', 1]], gold: [['#C79A3E', 1]]
  };
  const flagTex = {};
  function flagTexture(k) {
    if (flagTex[k]) return flagTex[k];
    const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d'), f = FLAGS[k] || FLAGS.lv;
    if (Array.isArray(f)) { const s = f.reduce((a, b) => a + b[1], 0); let y = 0; f.forEach(([col, h]) => { x.fillStyle = col; x.fillRect(0, y / s * 64, 128, h / s * 64 + 1); y += h; }); }
    else if (f.startsWith('cross')) { const [, a, b] = f.split(':'); x.fillStyle = a; x.fillRect(0, 0, 128, 64); x.fillStyle = b; x.fillRect(0, 26, 128, 12); x.fillRect(38, 0, 12, 64); }
    else if (f === 'stars') { x.fillStyle = '#24458F'; x.fillRect(0, 0, 128, 64); x.fillStyle = '#F2C230'; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; x.beginPath(); for (let j = 0; j < 10; j++) { const r = j % 2 ? 1.5 : 4, q = a * 0 + j / 10 * TAU - Math.PI / 2; x.lineTo(64 + Math.cos(a) * 21 + Math.cos(q) * r, 32 + Math.sin(a) * 21 + Math.sin(q) * r); } x.fill(); } }
    else { x.fillStyle = '#1E4078'; x.fillRect(0, 0, 128, 64); x.fillStyle = '#F6F3EA'; x.translate(64, 32); for (let i = 0; i < 4; i++) { x.rotate(Math.PI / 2); x.beginPath(); x.moveTo(-5, -5); x.lineTo(0, -24); x.lineTo(5, -5); x.lineTo(0, 0); x.fill(); } }
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
    return (flagTex[k] = t);
  }
  const flagGeo = (() => { const g = new THREE.PlaneGeometry(1, 1, 16, 6); g.translate(0.5, 0, 0); g.userData.shared = true; return g; })();
  function flag(kind, w = 0.3, h = 0.16) {
    const m = new THREE.MeshStandardMaterial({ map: flagTexture(kind), side: THREE.DoubleSide, roughness: 0.75 });
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, { uTime: G.uTime, uFC: G.uFC });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying float vFold;')
        .replace('#include <begin_vertex>', `vec3 transformed = position;
          float fp = (modelMatrix[3].x + modelMatrix[3].z) * 9.0, fk = position.x * 8.0 - uTime * 4.2 + fp;
          float fa = position.x * 0.24;
          transformed.z += sin(fk + position.y * 1.4) * fa * 0.55; transformed.y += cos(fk * 0.6) * fa * 0.16 - position.x * position.x * 0.12;
          vFold = cos(fk + position.y * 1.4) * min(1.0, position.x * 2.0);`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFold;')
        .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= 0.9 + 0.16 * vFold;');
    };
    m.customProgramCacheKey = () => 'flag';
    const o = new THREE.Mesh(flagGeo, m); o.scale.set(w, h, w); o.castShadow = true; return o;
  }

  /* ---------- Daļiņas: dūmi, uguns, sniegs, dzirksteles, salūts ----------
     Viss aprēķins ir ēnotājā; no laika un nejaušiem skaitļiem. */
  const PVS = `
    attribute vec4 aR; attribute vec4 aR2;
    uniform float uT, uLife, uPx, uGrav, uShot, uN, uAlpha; uniform vec3 uAt, uSpread, uVel, uVelR; uniform vec2 uSize; uniform float uMode; uniform float uScale;
    varying float vA; varying float vK; varying float vR; varying vec3 vW;
    void main() {
      float cyc = uT / uLife + (uMode > 1.5 ? 0.0 : aR.w), id = 0.0;
      if (uMode > 1.5) { id = floor(aR.w * uN); cyc = uT / uLife + id / uN; }        // salūts: grupas pa vienam uzliesmojumam
      float k = uShot > 0.5 ? clamp((uT - aR.w * uShot) / uLife, 0.0, 1.0) : fract(cyc), run = floor(cyc);
      vec3 p = uAt + (aR.xyz - 0.5) * 2.0 * uSpread;
      float t = k * uLife;
      if (uMode > 1.5) {
        vec3 c = vec3(fract(sin((id + run * 7.0) * 12.9) * 4375.5), fract(sin((id + run * 3.0) * 78.2) * 1437.3), fract(sin((id + run * 5.0) * 37.7) * 9517.1));
        p = uAt + (c - 0.5) * 2.0 * uSpread;
        float th = aR.x * 6.2832, ph = acos(aR.y * 2.0 - 1.0); vec3 d = vec3(sin(ph) * cos(th), cos(ph), sin(ph) * sin(th));
        p += d * uVel.x * (1.0 - pow(1.0 - k, 3.0)) * (0.75 + 0.25 * aR.z); p.y -= k * k * uGrav;
      } else {
        p += (uVel + (aR2.xyz - 0.5) * 2.0 * uVelR) * t; p.y -= 0.5 * uGrav * t * t;
        if (uMode > 0.5) { p.x += sin(t * 2.0 + aR.x * 30.0) * 0.05; p.z += cos(t * 1.7 + aR.y * 30.0) * 0.05; }
      }
      if (uGrav > 0.0 && uMode < 0.5) p.y = max(p.y, 0.015);
      vA = uAlpha * smoothstep(0.0, 0.08, k) * (1.0 - smoothstep(uMode > 1.5 ? 0.35 : 0.5, 1.0, k)); if (uShot > 0.5 && k <= 0.0) vA = 0.0;
      vK = k; vR = aR2.w;
      vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz;
      vec4 mv = viewMatrix * w; gl_Position = projectionMatrix * mv;
      gl_PointSize = mix(uSize.x, uSize.y, k) * (0.7 + 0.6 * aR2.w) * uScale * uPx * projectionMatrix[1][1] / -mv.z;
    }`;
  const PFS = `
    uniform vec3 uC0, uC1; uniform vec3 uPaper; uniform vec4 uFC; uniform float uSoft;
    varying float vA; varying float vK; varying float vR; varying vec3 vW;
    void main() {
      float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard;
      float a = vA * (1.0 - smoothstep(uSoft, 1.0, r));
      vec3 c = mix(uC0, uC1, clamp(vK + (vR - 0.5) * 0.3, 0.0, 1.0));
      gl_FragColor = vec4(c, a * (1.0 - smoothstep(uFC.z, uFC.w, distance(vW.xz, uFC.xy))));
    }`;
  const PX = { value: 1000 };
  function particles(o) {
    const n = o.n || 40, g = new THREE.BufferGeometry(), a = new Float32Array(n * 4), b = new Float32Array(n * 4);
    for (let i = 0; i < n * 4; i++) { a[i] = Math.random(); b[i] = Math.random(); }
    for (let i = 0; i < n; i++) a[i * 4 + 3] = (i + 0.5) / n;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('aR', new THREE.BufferAttribute(a, 4)); g.setAttribute('aR2', new THREE.BufferAttribute(b, 4));
    const v = a => new THREE.Vector3(...(Array.isArray(a) ? a : [a, a, a])), u = {
      uT: { value: 0 }, uLife: { value: o.life || 2 }, uPx: PX, uGrav: { value: o.grav || 0 }, uShot: { value: o.shot || 0 }, uN: { value: o.groups || 4 }, uAlpha: { value: o.alpha ?? 0.8 },
      uAt: { value: v(o.at || 0) }, uSpread: { value: v(o.spread ?? 0.03) }, uVel: { value: v(o.vel || 0) }, uVelR: { value: v(o.velR ?? 0.05) },
      uSize: { value: new THREE.Vector2(o.s0 ?? 0.05, o.s1 ?? o.s0 ?? 0.05) }, uMode: { value: o.mode || 0 }, uScale: { value: 1 },
      uC0: { value: new THREE.Color(o.c0 || '#FFFFFF') }, uC1: { value: new THREE.Color(o.c1 || o.c0 || '#FFFFFF') }, uPaper: G.uPaper, uFC: G.uFC, uSoft: { value: o.soft ?? 0.1 }
    };
    const m = new THREE.ShaderMaterial({ vertexShader: PVS, fragmentShader: PFS, uniforms: u, transparent: true, depthWrite: false, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending });
    const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 6; p.userData.u = u;
    return p;
  }

  /* ---------- Vide atspīdumiem: maiga studija ---------- */
  function studio(renderer) {
    const s = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer);
    const sky = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide,
      vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying vec3 p; void main(){ float h = normalize(p).y; vec3 c = mix(vec3(0.62,0.66,0.6), vec3(0.72,0.82,0.86), smoothstep(-0.1,0.5,h)); c = mix(vec3(0.3,0.32,0.26), c, smoothstep(-0.25,0.02,h)); gl_FragColor = vec4(c, 1.0); }' }));
    s.add(sky);
    const lamp = (x, y, z, w, h, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k * 0.96, k * 0.88), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    lamp(-5, 6, 3, 4, 3, 7); lamp(6, 4, -2, 2, 5, 3);
    envMap = pm.fromScene(s, 0.03).texture; pm.dispose(); return envMap;
  }

  return { TAU, reduced, lin, rnd, srnd, clamp01, smooth, lerp, ease, G, GEO, PX, Builder, mesh, material, pieceU, water, WATER_GLSL, flag, particles, studio, get env() { return envMap; } };
})();
