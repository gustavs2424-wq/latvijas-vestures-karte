/* Jaunās notikumu animācijas (2026. g. decembris) – ~40 jauni veidi, lai notikumiem nebūtu vienādas ainas.
   Katrs veids ir piesaistīts konkrētiem notikumiem ar FX.assign(). Ja Blender modeļi nav ielādēti,
   cilvēki un koki tiek uzbūvēti no vienkāršām formām (aina darbojas arī bez models.js).
   Aina ir ~2 vienības plata, +z ir pret skatītāju, zeme ir y = 0.02. */
FX.extend(H => {
  const { TAU, lin, rnd, dotTex, canvasTex, M, B, mesh, ground, v3, figure, flashAt, sparks, smoke, dust, waveCloth } = H;
  const MD = typeof Models !== 'undefined' ? Models : null;
  const has = n => !!(MD && MD.ready && MD.has(n));
  const NEW = {};
  const def = (type, ids, fn, wet) => { NEW[type] = fn; FX.assign(type, ids, wet); };

  /* ---------- palīgi ---------- */
  const every = (fx, sec, fn) => { let acc = rnd(0, sec); fx.ticks.push((t, dt) => { acc += dt; if (acc >= sec) { acc -= sec; fn(t); } }); };
  const tick = (fx, fn) => fx.ticks.push(fn);
  const glow = (color, size, opacity = 1) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex(), color: lin(color), transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    s.scale.setScalar(size); s.renderOrder = 7; return s;
  };
  const pop = (fx, obj, delay = 0, s = 1, ease = 'back.out(2)', dur = 0.6) => { obj.scale.setScalar(0.001); return fx.tl(gsap.to(obj.scale, { x: s, y: s, z: s, duration: dur, delay, ease })); };
  const grp = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
  // kaste / cilindrs, kas stāv uz y (nevis centrā)
  const box = (p, w, h, d, col, x = 0, y = 0.02, z = 0, o) => mesh(new THREE.BoxGeometry(w, h, d), M(col, o), p, x, y + h / 2, z);
  const cyl = (p, rt, rb, h, col, x = 0, y = 0.02, z = 0, seg = 10, o) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), M(col, o), p, x, y + h / 2, z);
  // modeļa klons (vai null, ja modeļu nav)
  function place(fx, name, o = {}) {
    if (!has(name)) return null;
    const m = MD.make(name, { colors: o.colors });
    const p = o.pos || [0, 0, 0];
    m.group.position.set(p[0], p[1], p[2]);
    if (o.ry !== undefined) m.group.rotation.y = o.ry;
    if (o.s) m.group.scale.setScalar(o.s);
    (o.parent || fx.root).add(m.group);
    if (o.clip) m.play(o.clip, { speed: o.speed || 1, offset: o.offset });
    fx.parts.push({ update: dt => m.update(dt) });
    return m;
  }
  // cilvēks: modelis vai vienkārša figūra; atgriež grupu
  function person(fx, kind, x, z, cloth, o = {}) {
    const name = kind === 'f' ? 'person_f' : kind === 's' ? 'soldier' : 'person_m';
    let g;
    const m = place(fx, name, { parent: o.parent, pos: [x, 0.02, z], clip: o.clip || 'idle', speed: o.speed || 1, offset: o.offset, s: o.s,
      colors: { cloth, cloth2: o.cloth2 || '#E9E2D0', pants: o.pants || '#3A342E', hat: o.hat || '#2E2A26', hair: o.hair || ['#6A4A2E', '#3A2A1E', '#B89A5A'][Math.floor(Math.random() * 3)] } });
    if (m) g = m.group;
    else { g = figure(o.parent || fx.root, x, z, cloth, { shirt: o.cloth2, hat: o.hatFb }); if (o.s) g.scale.setScalar(o.s); }
    if (o.look) g.rotation.y = Math.atan2(o.look[0] - x, o.look[1] - z);
    return g;
  }
  // koki pa ainas malu
  function trees(fx, n, kind = 'tree_spruce', rMin = 0.72, rMax = 0.95, back = true, delay = 0.2) {
    for (let i = 0; i < n; i++) {
      const a = back ? Math.PI * (1.1 + 0.8 * (i / Math.max(1, n - 1))) : rnd(0, TAU), r = rnd(rMin, rMax);
      const x = Math.cos(a) * r, z = Math.sin(a) * r * 0.85;
      const k = kind === 'tree_spruce' && Math.random() < 0.3 ? 'tree_birch' : kind;
      let t = place(fx, k, { pos: [x, 0.02, z], ry: rnd(0, TAU), s: rnd(0.8, 1.15) });
      t = t ? t.group : null;
      if (!t) {
        t = grp(fx.root, x, 0.02, z);
        cyl(t, 0.012, 0.018, 0.14, k === 'tree_birch' ? '#E6E1D6' : '#5A4632', 0, 0, 0, 6);
        const leaf = k === 'tree_spruce' || k === 'tree_spruce_snow';
        mesh(leaf ? new THREE.ConeGeometry(0.11, 0.36, 7) : new THREE.IcosahedronGeometry(0.12, 0), M(leaf ? '#2F5A30' : '#4E8A3A'), t, 0, leaf ? 0.3 : 0.26, 0);
      }
      pop(fx, t, delay + i * 0.1, t.scale.x, 'back.out(1.7)', 0.8);
    }
  }
  function tex(list, w = 128, h = 64) {   // karogs ar horizontālām joslām
    return canvasTex(w, h, g => { let y = 0; const sum = list.reduce((a, b) => a + b[1], 0); list.forEach(([c, f]) => { g.fillStyle = c; g.fillRect(0, y, w, h * f / sum + 1); y += h * f / sum; }); });
  }
  const LV = [['#9E3039', 2], ['#FFFFFF', 1], ['#9E3039', 2]];
  const FLAGS = {
    lv: () => tex(LV),
    pl: () => tex([['#FFFFFF', 1], ['#DC143C', 1]]),
    red: () => tex([['#C8202E', 1]]),
    ru: () => tex([['#FFFFFF', 1], ['#1C3F94', 1], ['#D52B1E', 1]]),
    courland: () => tex([['#C8102E', 1], ['#FFFFFF', 1]]),
    se: () => canvasTex(128, 80, g => { g.fillStyle = '#1C5AA6'; g.fillRect(0, 0, 128, 80); g.fillStyle = '#F5C400'; g.fillRect(36, 0, 16, 80); g.fillRect(0, 32, 128, 16); }),
    order: () => canvasTex(128, 80, g => { g.fillStyle = '#F4F1E8'; g.fillRect(0, 0, 128, 80); g.fillStyle = '#B0202E'; g.fillRect(60, 12, 8, 58); g.fillRect(46, 24, 36, 7); g.fillRect(60, 2, 8, 10); }),
    eu: () => canvasTex(128, 84, g => { g.fillStyle = '#1F3F9A'; g.fillRect(0, 0, 128, 84); g.fillStyle = '#FFD617'; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.beginPath(); g.arc(64 + Math.cos(a) * 26, 42 + Math.sin(a) * 26, 4, 0, TAU); g.fill(); } }),
    white: () => tex([['#F4F1E8', 1]])
  };
  // karogs uz masta; atgriež { g, cloth }
  function flag(fx, parent, x, y, z, kind, w = 0.3, h = 0.16, poleH = 0.7) {
    const g = grp(parent, x, y, z);
    mesh(new THREE.CylinderGeometry(0.007, 0.008, poleH, 6), M('#E8E6E0', { flatShading: false }), g, 0, poleH / 2, 0);
    const c = mesh(new THREE.PlaneGeometry(w, h, 12, 4).translate(w / 2, -h / 2, 0), M('#ffffff', { map: (FLAGS[kind] || FLAGS.lv)(), side: THREE.DoubleSide, flatShading: false, roughness: 0.9 }), g, 0.008, poleH - 0.01, 0);
    const base = c.geometry.attributes.position.array.slice();
    tick(fx, t => waveCloth(c, base, t + x * 3, 0.025 * (w / 0.36)));
    return { g, cloth: c };
  }
  // ūdens disks (ezers / jūra); shore – krasta līnija z
  function water(fx, color = '#4E86A8', r = 0.95, shore = null) {
    const hex = '#' + new THREE.Color(color).getHexString();
    const m = mesh(new THREE.CircleGeometry(r, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({
      map: canvasTex(128, 128, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, hex); gr.addColorStop(0.8, hex); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); }),
      transparent: true, roughness: 0.6, depthWrite: false }), fx.root, 0, 0.03, 0);
    m.castShadow = false; m.renderOrder = 5;
    if (shore !== null) m.position.set(0, 0.032, shore);
    fx.tl(gsap.fromTo(m.scale, { x: 0.01, z: 0.01 }, { x: shore !== null ? 0.9 : 1, z: shore !== null ? 0.45 : 1, duration: 1.1, ease: 'power3.out' }));
    return m;
  }
  // upe – josla pāri ainai (z – vieta, w – platums)
  function river(fx, z = 0, w = 0.3, color = '#3F86B8', ang = 0) {
    const m = mesh(new THREE.PlaneGeometry(2.1, w, 1, 1).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({
      map: canvasTex(256, 64, (g, W, Hh) => { const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.12, color); gr.addColorStop(0.88, color); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, Hh); }),
      transparent: true, roughness: 0.5, depthWrite: false }), fx.root, 0, 0.025, z);
    m.rotation.y = ang; m.castShadow = false; m.renderOrder = 4;
    fx.tl(gsap.fromTo(m.scale, { x: 0.01 }, { x: 1, duration: 1.2, ease: 'power3.out' }));
    return m;
  }
  function house(parent, x, z, w, h, d, wall = '#EDE6D6', roof = '#A4533A', ry = 0) {
    const g = grp(parent, x, 0.02, z); g.rotation.y = ry;
    mesh(new THREE.BoxGeometry(w, h, d), M(wall), g, 0, h / 2, 0);
    const r = mesh(new THREE.CylinderGeometry(0.001, Math.max(w, d) * 0.62, h * 0.7, 4, 1).rotateY(Math.PI / 4), M(roof), g, 0, h + h * 0.35, 0);
    r.scale.set(w / Math.max(w, d) * 1.05, 1, d / Math.max(w, d) * 1.05);
    return g;
  }
  // klasiska ēka ar kolonnām (akadēmija, augstskola, Saeima)
  function classic(parent, x, z, w = 0.8, h = 0.26, d = 0.34, wall = '#EDE3CC', roof = '#7E8C86', cols = 6) {
    const g = grp(parent, x, 0.02, z);
    box(g, w, 0.03, d + 0.06, '#C9BFA8', 0, 0, 0.0);
    box(g, w * 0.94, h, d, wall, 0, 0.03, -0.02);
    for (let i = 0; i < cols; i++) cyl(g, 0.016, 0.018, h * 0.92, '#F4EEDF', -w * 0.3 + (w * 0.6) * i / (cols - 1), 0.03, d / 2 + 0.02, 8);
    const pedi = mesh(new THREE.CylinderGeometry(0.001, w * 0.36, 0.09, 3, 1).rotateX(Math.PI / 2).rotateZ(Math.PI), M(wall), g, 0, h + 0.075, d / 2 + 0.02);
    pedi.scale.set(1, 0.32, 0.25);
    box(g, w * 0.96, 0.03, d + 0.04, roof, 0, h + 0.03, 0);
    for (let i = 0; i < 4; i++) box(g, 0.05, 0.06, 0.012, '#FFE7A8', -w * 0.36 + i * w * 0.24, 0.1, d / 2 - 0.015, { emissive: lin('#6A5020') });
    return g;
  }
  let NOTE = null;
  const noteTex = () => NOTE || (NOTE = canvasTex(64, 64, g => { g.fillStyle = '#1E2A22'; g.font = 'bold 54px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('♪', 32, 34); }));
  const notes = (fx, x, y, z, sec = 0.4, spread = 0.4) => every(fx, sec, () => fx.P.emit({ map: noteTex(), x: x + rnd(-spread, spread), y, z: z + rnd(-0.1, 0.1), vy: rnd(0.2, 0.3), sway: 0.25, life: 3, size: rnd(0.12, 0.17), color: '#ffffff', alpha: 1, fadeIn: 0.12 }));
  // putni (V forma), lido pa loku
  function birds(fx, n = 5, col = '#2A2A2A', y = 0.9, r = 0.6, sp = 0.4) {
    const L = [];
    for (let i = 0; i < n; i++) {
      const b = grp(fx.root);
      const wing = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -0.05, 0.02, -0.03, 0, 0, -0.012, 0, 0, 0, 0.05, 0.02, -0.03, 0, 0, -0.012], 3));
      wing.computeVertexNormals();
      const w = mesh(wing, M(col, { side: THREE.DoubleSide }), b); w.castShadow = false;
      L.push({ b, w, ph: i * 0.6, rr: r + rnd(-0.1, 0.1), yy: y + rnd(-0.08, 0.08) });
    }
    tick(fx, t => L.forEach(o => { const a = t * sp + o.ph; o.b.position.set(Math.cos(a) * o.rr, o.yy + Math.sin(t * 2 + o.ph) * 0.03, Math.sin(a) * o.rr * 0.6); o.b.rotation.y = -a; o.w.scale.y = 0.4 + Math.abs(Math.sin(t * 8 + o.ph)) * 1.2; }));
  }
  // svece ar liesmu
  function candle(fx, parent, x, z, s = 1) {
    const g = grp(parent, x, 0.02, z); g.scale.setScalar(s);
    cyl(g, 0.012, 0.013, 0.05, '#F2EEE2', 0, 0, 0, 8);
    const f = glow('#FFC060', 0.07); f.position.set(0, 0.075, 0); g.add(f);
    tick(fx, t => { f.scale.setScalar(0.06 + Math.sin(t * 13 + x * 9) * 0.008 + Math.sin(t * 7.3) * 0.006); });
    return g;
  }
  // pārvieto objektu pa līkni ar ātrumu sp (cilpa)
  function walkPath(fx, obj, pts, sp = 0.08, off = 0, closed = true) {
    const c = new THREE.CatmullRomCurve3(pts.map(p => v3(p[0], 0.02, p[1])), closed);
    let u = off;
    tick(fx, (t, dt) => { u = closed ? (u + dt * sp) % 1 : Math.min(1, u + dt * sp); const p = c.getPointAt(u), d = c.getTangentAt(u); obj.position.set(p.x, obj.position.y, p.z); obj.rotation.y = Math.atan2(d.x, d.z); });
    return c;
  }
  // briedis / alnis (no formām)
  function deer(parent, x, z, col = '#7A5A3A') {
    const g = grp(parent, x, 0.02, z);
    box(g, 0.05, 0.06, 0.16, col, 0, 0.1, 0);
    [[-0.018, -0.06], [0.018, -0.06], [-0.018, 0.06], [0.018, 0.06]].forEach(([a, b]) => box(g, 0.012, 0.1, 0.012, col, a, 0, b));
    box(g, 0.035, 0.07, 0.04, col, 0, 0.15, 0.08);
    box(g, 0.03, 0.03, 0.05, col, 0, 0.2, 0.11);
    [-1, 1].forEach(sd => { const a = mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.08, 4), M('#D9CDB0'), g, sd * 0.02, 0.26, 0.1); a.rotation.z = sd * 0.5; });
    return g;
  }
  const spear = (parent, x, y, z, rot = 0.3) => { const s = mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.36, 4), M('#6A5236'), parent, x, y, z); s.rotation.z = rot; return s; };
  // zemes plankums (cita krāsa uz kartes zemes)
  function patch(fx, col, r = 0.6, x = 0, z = 0, sx = 1, sz = 1) {
    const m = mesh(new THREE.CircleGeometry(r, 32).rotateX(-Math.PI / 2), M(col, { flatShading: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1 }), fx.root, x, 0.022, z);
    m.scale.set(sx, 1, sz); m.castShadow = false; return m;
  }

  /* ================= AINAS ================= */

  // pirmie cilvēki pie Daugavas: mednieki ar šķēpiem un briedis, būda, dūmi
  def('hunters', ['laukskola'], fx => {
    ground(fx.root, '#7C8650'); river(fx, -0.55, 0.32);
    const hut = place(fx, 'hut', { pos: [-0.45, 0.02, -0.1], s: 0.7, ry: 0.4 });
    if (!hut) { const h = grp(fx.root, -0.45, 0.02, -0.1); mesh(new THREE.ConeGeometry(0.16, 0.22, 7), M('#7A6040'), h, 0, 0.11, 0); }
    every(fx, 0.25, () => fx.P.emit({ x: -0.45, y: 0.25, z: -0.1, vx: rnd(-0.02, 0.02), vy: 0.18, drag: 0.4, life: 2.6, size: 0.08, grow: 3, color: '#9A948C', alpha: 0.5 }));
    const d = deer(fx.root, 0.5, 0.1);
    const h1 = person(fx, 'm', 0.1, 0.3, '#6A5A40', { cloth2: '#8A7452', clip: 'walk', speed: 0.7 }), h2 = person(fx, 'm', -0.05, 0.1, '#5A4A34', { cloth2: '#7A6448', clip: 'walk', speed: 0.7 });
    spear(h1, 0.05, 0.25, 0); spear(h2, 0.05, 0.25, 0);
    const path = [[0.55, 0.15], [0.2, 0.45], [-0.3, 0.35], [-0.2, 0.0], [0.25, -0.1]];
    walkPath(fx, d, path, 0.045, 0.2); walkPath(fx, h1, path, 0.045, 0.08); walkPath(fx, h2, path, 0.045, 0.0);
    trees(fx, 6, 'tree_spruce', 0.75, 0.95, false);
  });

  // Sārnates purva ciems: būdas uz pāļiem ezera krastā, laiva, niedres
  def('pileDwelling', ['sarnate'], fx => {
    ground(fx.root, '#857F57'); water(fx, '#4E7E96', 0.95, -0.35);
    [[-0.4, -0.2], [0, -0.32], [0.38, -0.18]].forEach(([x, z], i) => {
      const g = grp(fx.root, x, 0, z);
      [[-0.07, -0.05], [0.07, -0.05], [-0.07, 0.05], [0.07, 0.05]].forEach(([a, b]) => cyl(g, 0.006, 0.007, 0.1, '#5A4632', a, 0.0, b, 5));
      box(g, 0.2, 0.015, 0.15, '#7A6040', 0, 0.1, 0);
      box(g, 0.16, 0.08, 0.12, '#8A7050', 0, 0.115, 0);
      mesh(new THREE.ConeGeometry(0.14, 0.12, 4).rotateY(Math.PI / 4), M('#A08A5A'), g, 0, 0.255, 0);
      pop(fx, g, 0.4 + i * 0.25);
      every(fx, 0.35, () => fx.P.emit({ x, y: 0.33, z, vy: 0.15, drag: 0.4, life: 2.4, size: 0.06, grow: 3, color: '#A8A29A', alpha: 0.45 }));
    });
    for (let i = 0; i < 26; i++) { const x = rnd(-0.85, 0.85), z = rnd(0.02, 0.18), r = mesh(new THREE.CylinderGeometry(0.003, 0.004, rnd(0.1, 0.18), 3), M('#9A8F4E'), fx.root, x, 0.08, z); r.castShadow = false; r.userData.ph = rnd(0, TAU); tick(fx, t => { r.rotation.z = Math.sin(t * 1.5 + r.userData.ph) * 0.15; }); }
    const boat = place(fx, 'rowboat', { pos: [0, 0.03, -0.6], s: 0.55, clip: 'row', speed: 0.5, colors: { hull: '#4A3A2A' } });
    const bg = boat ? boat.group : box(fx.root, 0.25, 0.04, 0.06, '#4A3A2A', 0, 0.03, -0.6);
    tick(fx, t => { bg.position.x = Math.sin(t * 0.25) * 0.55; bg.rotation.y = Math.cos(t * 0.25) > 0 ? Math.PI / 2 : -Math.PI / 2; });
    // zivju žāvētava
    const rack = grp(fx.root, 0.6, 0.02, 0.38); cyl(rack, 0.005, 0.005, 0.16, '#5A4632', -0.08); cyl(rack, 0.005, 0.005, 0.16, '#5A4632', 0.08);
    mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.18, 4).rotateZ(Math.PI / 2), M('#5A4632'), rack, 0, 0.17, 0);
    for (let i = 0; i < 4; i++) box(rack, 0.012, 0.05, 0.004, '#B8B0A0', -0.05 + i * 0.033, 0.1, 0);
  });

  // pirmā mūra baznīca Baltijā: baznīca izaug no akmeņiem, mūks, lībiešu būdas
  def('firstChurch', ['ikskile-1185'], fx => {
    ground(fx.root, '#7F8C57'); river(fx, -0.62, 0.28);
    const ch = place(fx, 'church', { pos: [0, 0.02, -0.15], s: 0.6 });
    const g = ch ? ch.group : (() => { const c = grp(fx.root, 0, 0.02, -0.15); box(c, 0.36, 0.24, 0.22, '#D8CCB2', 0, 0, 0); mesh(new THREE.CylinderGeometry(0.001, 0.2, 0.14, 4).rotateY(Math.PI / 4), M('#7A4A3A'), c, 0, 0.31, 0); return c; })();
    g.scale.y = 0.001;
    fx.tl(gsap.to(g.scale, { y: g.scale.x, duration: 4.5, delay: 0.6, ease: 'steps(9)' }));
    every(fx, 0.5, t => { if (t < 5.5) dust(fx.P, v3(rnd(-0.2, 0.2), 0.05, -0.15 + rnd(-0.1, 0.1)), 2, '#C8BCA4'); });
    for (let i = 0; i < 6; i++) box(fx.root, 0.06, 0.04, 0.05, '#BDB4A2', 0.32 + (i % 3) * 0.065, 0.02 + Math.floor(i / 3) * 0.04, 0.22);
    person(fx, 'm', -0.28, 0.2, '#5A4632', { cloth2: '#5A4632', look: [0, -0.15] });
    person(fx, 'm', 0.2, 0.28, '#7A6A4E', { clip: 'walk', speed: 0.5, look: [0.32, 0.22] });
    [[-0.62, 0.15], [0.62, -0.05], [-0.6, -0.3]].forEach(([x, z], i) => { const hh = place(fx, 'hut', { pos: [x, 0.02, z], s: 0.45, ry: i }); if (hh) pop(fx, hh.group, 0.2 + i * 0.2, 0.45); });
    trees(fx, 4, 'tree_oak');
  });

  // Rīgas Doms: liela baznīca, koka celtņa ritenis ceļ akmeni, zvani
  def('cathedral', ['doms-1211'], fx => {
    ground(fx.root, '#8A8E70');
    const ch = place(fx, 'church', { pos: [-0.12, 0.02, -0.2], s: 0.85 });
    if (!ch) { const c = grp(fx.root, -0.12, 0.02, -0.2); box(c, 0.6, 0.3, 0.28, '#CFC3A8'); box(c, 0.14, 0.7, 0.14, '#CFC3A8', 0.3); }
    // celtnis ar riteni
    const cr = grp(fx.root, 0.48, 0.02, 0.05);
    const mast = cyl(cr, 0.012, 0.014, 0.75, '#6A5236', 0, 0, 0, 6);
    const arm = mesh(new THREE.BoxGeometry(0.42, 0.02, 0.02), M('#6A5236'), cr, -0.15, 0.75, 0);
    const wheel = mesh(new THREE.TorusGeometry(0.1, 0.01, 6, 20), M('#7A5E3E'), cr, 0.1, 0.12, 0);
    const rope = mesh(new THREE.CylinderGeometry(0.002, 0.002, 1, 4), M('#3A3026'), cr, -0.34, 0.5, 0);
    const stone = box(cr, 0.06, 0.05, 0.06, '#BDB4A2', -0.34, 0.0, 0);
    const st = { y: 0.04 };
    fx.tl(gsap.to(st, { y: 0.62, duration: 3.2, repeat: -1, yoyo: true, repeatDelay: 0.6, ease: 'sine.inOut' }));
    tick(fx, () => { stone.position.y = st.y; const L = 0.74 - st.y - 0.05; rope.scale.y = Math.max(0.01, L); rope.position.y = st.y + 0.05 + L / 2; wheel.rotation.z = -st.y * 12; });
    person(fx, 'm', 0.62, 0.15, '#6A5A40', { clip: 'walk', speed: 0.3, look: [0.48, 0.12] });
    person(fx, 'm', 0.3, 0.32, '#4E4436', { look: [0.48, 0.0] });
    let ri = 0; every(fx, 1.1, () => { const r = mesh(new THREE.TorusGeometry(0.06, 0.006, 4, 24).rotateX(Math.PI / 2), B('#E2C27A', { transparent: true }), fx.root, -0.12 + 0.3, 0.75, -0.2); r.castShadow = false; ri++;
      fx.tl(gsap.to(r.scale, { x: 5, y: 5, z: 5, duration: 1.6, ease: 'power1.out' })); fx.tl(gsap.to(r.material, { opacity: 0, duration: 1.6, onComplete: () => fx.root.remove(r) })); });
  });

  // ordeņa bruņinieki atjāj un uzceļ pili; balts karogs ar sarkanu zobenu
  def('knightsArrive', ['sigulda-1207', 'dinaburga-1275'], fx => {
    ground(fx.root, '#7F8C57');
    const c = place(fx, 'castle_stone', { pos: [0.1, 0.02, -0.3], s: 0.62 });
    const cg = c ? c.group : (() => { const q = grp(fx.root, 0.1, 0.02, -0.3); box(q, 0.6, 0.3, 0.5, '#BFB4A0'); box(q, 0.16, 0.5, 0.16, '#ACA08B', 0.24, 0, -0.16); return q; })();
    cg.scale.y = 0.001; fx.tl(gsap.to(cg.scale, { y: cg.scale.x, duration: 2.6, delay: 2.6, ease: 'back.out(1.3)' }));
    fx.tl(gsap.delayedCall(2.8, () => dust(fx.P, v3(0.1, 0.05, -0.2), 8, '#BDB09A')));
    const f = flag(fx, fx.root, 0.42, 0.02, -0.5, 'order', 0.24, 0.15, 0.9); pop(fx, f.g, 5, 1);
    [0, 1].forEach(i => {
      const k = place(fx, 'knight', { colors: { cloth: '#F4F1E8', cloth2: '#B0202E' }, clip: 'gallop', speed: 1.1, s: 0.55 });
      const kg = k ? k.group : (() => { const q = grp(fx.root); box(q, 0.3, 0.12, 0.08, '#5A4632', 0, 0.08, 0); person(fx, 'm', 0, 0, '#F4F1E8', { parent: q }).position.y = 0.2; return q; })();
      const st = { x: -1.1 - i * 0.3 };
      fx.tl(gsap.to(st, { x: -0.25 - i * 0.22, duration: 3, delay: 0.2, ease: 'power2.out' }));
      tick(fx, t => { kg.position.set(st.x, 0.02, 0.32 + i * 0.16); kg.rotation.y = 0; });
      every(fx, 0.15, () => { if (st.x < -0.3 - i * 0.22) dust(fx.P, v3(st.x - 0.2, 0.03, 0.32 + i * 0.16), 1, '#B9A98A'); });
    });
    trees(fx, 6);
  });

  // Ventspils pils pie Ventas grīvas: kuģis piestāj, kaijas
  def('harborCastle', ['ventspils-1290'], fx => {
    ground(fx.root, '#C9BC8E'); water(fx, '#3F86B0', 0.95, 0.45);
    const c = place(fx, 'castle_stone', { pos: [-0.25, 0.02, -0.3], s: 0.55 });
    if (c) pop(fx, c.group, 0.3, 0.55, 'back.out(1.4)', 1); else box(fx.root, 0.5, 0.3, 0.4, '#BFB4A0', -0.25, 0.02, -0.3);
    box(fx.root, 0.5, 0.03, 0.08, '#6A5236', 0.35, 0.02, 0.22);   // piestātne
    const ship = place(fx, 'cog', { clip: 'sail', s: 0.45 });
    const sg = ship ? ship.group : box(fx.root, 0.4, 0.12, 0.14, '#7A5232', 0, 0.03, 0);
    const st = { x: 1.1 };
    fx.tl(gsap.to(st, { x: 0.35, duration: 5, delay: 0.5, ease: 'power2.out' }));
    tick(fx, t => { sg.position.set(st.x, 0.03 + Math.sin(t * 2) * 0.008, 0.48); sg.rotation.z = Math.sin(t * 1.4) * 0.03; });
    every(fx, 0.14, () => { if (st.x > 0.4) fx.P.emit({ x: st.x + 0.22, y: 0.05, z: 0.48, vx: 0.05, vy: 0.02, life: 1.2, size: 0.05, grow: 2, color: '#FFFFFF', alpha: 0.7 }); });
    person(fx, 'm', 0.2, 0.15, '#3E4A5A', { look: [0.4, 0.5] });
    birds(fx, 4, '#F4F4F0', 0.7, 0.55, 0.5);
  });

  // zemgaļi nodedzina savu pilskalnu un aiziet
  def('hillfortFire', ['zemgali-1290'], fx => {
    ground(fx.root, '#7C8452');
    const hill = place(fx, 'decor_hill', { pos: [-0.1, 0.0, -0.2], s: 0.42 });
    if (!hill) mesh(new THREE.SphereGeometry(0.4, 16, 8, 0, TAU, 0, Math.PI / 2), M('#6E8A44'), fx.root, -0.1, 0.0, -0.2).scale.y = 0.45;
    const fort = place(fx, 'fort_wood', { pos: [-0.1, 0.18, -0.2], s: 0.3 });
    const fires = [[-0.22, -0.28], [0.02, -0.12], [-0.12, -0.05], [0.05, -0.3]].map(([x, z]) => v3(x, 0.3, z));
    const burn = { k: 0 }; fx.tl(gsap.to(burn, { k: 1, duration: 2, delay: 1 }));
    every(fx, 0.06, () => { if (burn.k < 0.1) return; const p = fires[Math.floor(Math.random() * fires.length)];
      fx.P.emit({ x: p.x + rnd(-0.04, 0.04), y: p.y, z: p.z + rnd(-0.04, 0.04), vy: rnd(0.3, 0.55), life: rnd(0.4, 0.7), size: rnd(0.1, 0.16), grow: -0.5, color: Math.random() < 0.5 ? '#FF8A2A' : '#FFD06A', add: true }); });
    every(fx, 0.25, () => { if (burn.k > 0.5) smoke(fx.P, v3(-0.1, 0.4, -0.2), 1, { color: '#4E4A46', alpha: 0.5 }); });
    if (fort) fx.tl(gsap.to(fort.group.position, { y: 0.1, duration: 8, delay: 3, ease: 'power1.in' }));
    for (let i = 0; i < 4; i++) {
      const p = person(fx, i % 2 ? 'f' : 'm', 0.2, 0.2, ['#6A5A40', '#7A3A2E', '#4E5A3E', '#5A4A34'][i], { clip: 'walk', speed: 0.6 });
      const st = { u: -i * 0.12 }; fx.tl(gsap.to(st, { u: 1, duration: 9, delay: 1.5, ease: 'none' }));
      tick(fx, () => { const u = Math.max(0, st.u); p.position.set(0.15 + u * 0.75, 0.02, 0.15 + u * 0.35 + i * 0.05); p.rotation.y = Math.atan2(0.75, 0.35); p.visible = u < 0.98 && st.u > -0.01; });
    }
    trees(fx, 5, 'tree_oak');
  });

  // Livonijas landtāgs / Tautas padome Valkā: apaļais galds, zīmogi, karogi
  def('council', ['valka-1435', 'valka-1917'], fx => {
    ground(fx.root, '#86935C');
    const modern = fx.e.year > 1900;
    cyl(fx.root, 0.24, 0.24, 0.05, '#6A4A30', 0, 0.1, 0, 24); cyl(fx.root, 0.03, 0.05, 0.1, '#5A3E28', 0, 0.02, 0);
    const doc = box(fx.root, 0.12, 0.004, 0.09, '#F2ECDA', 0, 0.15, 0); doc.rotation.y = 0.3;
    const cols = modern ? ['#2E2A26', '#3A3E44', '#2E3A2E', '#4A3A30', '#3E3E3E', '#2E2A36'] : ['#F4F1E8', '#7A2E36', '#3E4A5A', '#6A4A3A', '#F4F1E8', '#4E3A5A'];
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; person(fx, 'm', Math.cos(a) * 0.36, Math.sin(a) * 0.3, cols[i], { look: [0, 0], clip: i % 2 ? 'vote' : 'idle', speed: 0.5 }); }
    for (let i = 0; i < 4; i++) { const s = mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.006, 12), M('#A8202E'), fx.root, -0.04 + i * 0.03, 0.156, 0.02); s.scale.setScalar(0.001);
      fx.tl(gsap.to(s.scale, { x: 1, y: 1, z: 1, duration: 0.3, delay: 1.5 + i * 0.6, ease: 'back.out(3)', onStart: () => sparks(fx.P, s.position, 5, '#FFD27A', 0.6) })); }
    if (modern) { const f = flag(fx, fx.root, -0.55, 0.02, -0.45, 'lv', 0.32, 0.16, 0.85); pop(fx, f.g, 4.2); }
    else ['order', 'white', 'courland'].forEach((k, i) => { const f = flag(fx, fx.root, -0.5 + i * 0.5, 0.02, -0.55, k, 0.2, 0.12, 0.7); pop(fx, f.g, 0.5 + i * 0.3); });
    trees(fx, 4, 'tree_oak');
  });

  // miera līgums: divas delegācijas pie galda, paraksts, rokasspiediens, robežlīnija zemē
  def('treaty', ['altmarka-1629', 'miera-ligums-1920'], fx => {
    ground(fx.root, '#86935C');
    const a1920 = fx.e.year > 1900, L = a1920 ? 'lv' : 'se', R = a1920 ? 'red' : 'pl';
    const pa = patch(fx, a1920 ? '#8A9A5E' : '#9AA068', 0.85, -0.45, 0, 0.55, 1), pb = patch(fx, '#7A8A50', 0.85, 0.45, 0, 0.55, 1);
    pa.material.transparent = pb.material.transparent = true; pa.material.opacity = pb.material.opacity = 0;
    fx.tl(gsap.to([pa.material, pb.material], { opacity: 0.7, duration: 1.5, delay: 4 }));
    const line = box(fx.root, 0.012, 0.006, 1.5, '#D42340', 0, 0.02, 0, { emissive: lin('#6A1020') }); line.scale.z = 0.001;
    fx.tl(gsap.to(line.scale, { z: 1, duration: 1.4, delay: 3.6, ease: 'power2.inOut' }));
    box(fx.root, 0.5, 0.02, 0.2, '#6A4A30', 0, 0.12, -0.1); cyl(fx.root, 0.015, 0.02, 0.12, '#5A3E28', -0.2, 0.02, -0.1); cyl(fx.root, 0.015, 0.02, 0.12, '#5A3E28', 0.2, 0.02, -0.1);
    const paper = box(fx.root, 0.12, 0.004, 0.09, '#F2ECDA', 0, 0.14, -0.1);
    const quill = mesh(new THREE.ConeGeometry(0.008, 0.09, 4), M('#F4F4F0'), fx.root, 0.03, 0.2, -0.1); quill.rotation.z = -0.5;
    tick(fx, t => { if (t > 1.5 && t < 3.5) { quill.position.x = Math.sin(t * 9) * 0.03; quill.position.z = -0.1 + Math.sin(t * 4) * 0.02; } });
    const p1 = person(fx, 'm', -0.45, 0.15, a1920 ? '#2E2A26' : '#2E3A6A', { look: [0, 0.15] }), p2 = person(fx, 'm', 0.45, 0.15, a1920 ? '#3A3A3E' : '#7A2E36', { look: [0, 0.15] });
    fx.tl(gsap.to(p1.position, { x: -0.1, duration: 1.2, delay: 3.4 })); fx.tl(gsap.to(p2.position, { x: 0.1, duration: 1.2, delay: 3.4 }));
    person(fx, 'm', -0.6, -0.15, a1920 ? '#3A3E44' : '#2E3A6A', { look: [0, 0] }); person(fx, 'm', 0.6, -0.15, a1920 ? '#4A3A30' : '#7A2E36', { look: [0, 0] });
    const f1 = flag(fx, fx.root, -0.7, 0.02, -0.45, L, 0.26, 0.15, 0.75), f2 = flag(fx, fx.root, 0.6, 0.02, -0.45, R, 0.26, 0.15, 0.75);
    pop(fx, f1.g, 0.4); pop(fx, f2.g, 0.6);
  });

  // Academia Petrina: ēka ar kolonnām un observatorijas tornīti, zvaigznes, studenti
  def('academy', ['petrina-1775'], fx => {
    ground(fx.root, '#86935C');
    const g = classic(fx.root, 0, -0.25, 0.8, 0.26, 0.32, '#EFE4CA', '#6E7C76'); pop(fx, g, 0.3, 1, 'back.out(1.4)', 0.9);
    const tw = grp(g, 0, 0.29, -0.02); box(tw, 0.14, 0.16, 0.14, '#EFE4CA', 0, 0, 0);
    const dome = mesh(new THREE.SphereGeometry(0.075, 14, 8, 0, TAU, 0, Math.PI / 2), M('#4E7A6A'), tw, 0, 0.16, 0);
    const slit = box(dome, 0.02, 0.06, 0.08, '#1E2A30', 0, 0.0, 0.03);
    const scope = mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.12, 6), M('#8A6A3A'), tw, 0, 0.23, 0.04); scope.rotation.x = -0.6;
    tick(fx, t => { dome.rotation.y = t * 0.3; scope.rotation.y = t * 0.3; });
    every(fx, 0.25, () => { const s = glow('#FFF4D0', 0.05); s.position.set(rnd(-0.9, 0.9), rnd(0.9, 1.3), rnd(-0.7, -0.2)); fx.root.add(s); fx.tl(gsap.fromTo(s.material, { opacity: 0 }, { opacity: 1, duration: 0.6, yoyo: true, repeat: 1, onComplete: () => fx.root.remove(s) })); });
    for (let i = 0; i < 4; i++) { const p = person(fx, i % 2 ? 'm' : 'm', 0, 0, ['#2E3A4A', '#4A3A30', '#3A4A3A', '#5A2E36'][i], { clip: 'walk', speed: 0.6 }); walkPath(fx, p, [[-0.6, 0.45], [0, 0.25], [0.6, 0.45], [0, 0.6]], 0.05, i / 4); }
    trees(fx, 5, 'tree_oak');
  });

  // "Latviešu Avīzes": avīzes lido no spiestuves uz zemnieku mājām
  def('newspaper', ['avizes-1822'], fx => {
    ground(fx.root, '#7F8C57');
    const pr = house(fx.root, 0, -0.2, 0.3, 0.18, 0.24, '#E8DFC8', '#7A4A3A'); pop(fx, pr, 0.2);
    const farms = [[-0.65, 0.2], [-0.35, 0.5], [0.4, 0.5], [0.68, 0.15]];
    farms.forEach(([x, z], i) => { const f = place(fx, 'farmhouse', { pos: [x, 0.02, z], s: 0.42, ry: Math.atan2(-x, -z) }); const fg = f ? f.group : house(fx.root, x, z, 0.2, 0.12, 0.14, '#C9B08A', '#6E5A3A', Math.atan2(-x, -z)); pop(fx, fg, 0.4 + i * 0.15, fg.scale.x); });
    let k = 0;
    every(fx, 0.7, () => {
      const [x, z] = farms[k++ % farms.length];
      const p = mesh(new THREE.PlaneGeometry(0.07, 0.05), M('#F2ECDA', { side: THREE.DoubleSide, map: canvasTex(32, 24, g => { g.fillStyle = '#F2ECDA'; g.fillRect(0, 0, 32, 24); g.fillStyle = '#2A2A2A'; g.fillRect(3, 3, 26, 4); for (let i = 0; i < 4; i++) g.fillRect(3, 10 + i * 3, i % 2 ? 12 : 26, 1); }) }), fx.root, 0, 0.3, -0.2);
      p.castShadow = false; const st = { u: 0 };
      fx.tl(gsap.to(st, { u: 1, duration: 1.6, ease: 'sine.inOut', onUpdate: () => { p.position.set(x * st.u, 0.3 + Math.sin(st.u * Math.PI) * 0.35, -0.2 + (z + 0.2) * st.u); p.rotation.set(st.u * 6, st.u * 3, 0); }, onComplete: () => fx.root.remove(p) }));
    });
    person(fx, 'm', 0.12, 0.0, '#3E3A34', { look: [0, -0.2] });
    trees(fx, 5, 'tree_birch');
  });

  // Daugavpils cietoksnis: zvaigznes formas valnis izaug, lielgabali, karavīri
  def('starFort', ['daugavpils-1810'], fx => {
    ground(fx.root, '#7E8456'); river(fx, 0.62, 0.3);
    const sh = new THREE.Shape(), n = 5;
    for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU - Math.PI / 2, r = i % 2 ? 0.36 : 0.56; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? sh.lineTo(x, y) : sh.moveTo(x, y); }
    const hole = new THREE.Path(); for (let i = 0; i <= 24; i++) { const a = -i / 24 * TAU; i ? hole.lineTo(Math.cos(a) * 0.28, Math.sin(a) * 0.28) : hole.moveTo(0.28, 0); } sh.holes.push(hole);
    const wall = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.09, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.03, bevelSegments: 1 }).rotateX(-Math.PI / 2), M('#6E8A48'), fx.root, 0, 0.02, -0.1);
    wall.scale.y = 0.001; fx.tl(gsap.to(wall.scale, { y: 1, duration: 2.4, delay: 0.3, ease: 'power2.out' }));
    for (let i = 0; i < 3; i++) { const b = box(fx.root, 0.14, 0.08, 0.1, '#D9CDB0', -0.12 + i * 0.12, 0.02, -0.1 + (i - 1) * 0.06); pop(fx, b, 2.2 + i * 0.2); }
    for (let i = 0; i < n; i++) { const a = i / n * TAU - Math.PI / 2, x = Math.cos(a) * 0.5, z = -0.1 + Math.sin(a) * 0.5;
      const c = place(fx, 'cannon', { pos: [x, 0.12, z], ry: -a + Math.PI / 2, s: 0.45 }); if (c) pop(fx, c.group, 2.6 + i * 0.15, 0.45); }
    every(fx, 2.2, t => { if (t < 3) return; const a = Math.floor(rnd(0, n)) / n * TAU - Math.PI / 2, p = v3(Math.cos(a) * 0.62, 0.16, -0.1 + Math.sin(a) * 0.62); flashAt(fx, p, 0.3, '#FFC070'); smoke(fx.P, p, 2, { color: '#D8D2C6', alpha: 0.6 }); });
    for (let i = 0; i < 6; i++) person(fx, 's', -0.15 + (i % 3) * 0.12, -0.12 + Math.floor(i / 3) * 0.12, '#2E3A4A', { clip: 'walk', speed: 0.5, s: 0.7 });
  });

  // Rīgas–Dinaburgas dzelzceļš: vilciens brauc pāri tiltam, telegrāfa stabi
  def('railway', ['dzelzcels-1861'], fx => {
    ground(fx.root, '#7F8C57'); river(fx, 0, 0.42, '#3F86B8', Math.PI / 2);
    const br = place(fx, 'bridge', { pos: [0, 0.02, 0.05], s: 1.0 });
    if (!br) { box(fx.root, 1.8, 0.03, 0.12, '#6A6A6A', 0, 0.12, 0.05); for (let i = -1; i <= 1; i++) box(fx.root, 0.05, 0.12, 0.1, '#8A8070', i * 0.2, 0.02, 0.05); }
    for (let i = 0; i < 9; i++) { const w = place(fx, 'wire_post', { pos: [-0.85 + i * 0.21, 0.02, -0.15] }); if (!w) cyl(fx.root, 0.005, 0.006, 0.16, '#5A4632', -0.85 + i * 0.21, 0.02, -0.15, 4); }
    const wire = mesh(new THREE.CylinderGeometry(0.0015, 0.0015, 1.7, 3).rotateZ(Math.PI / 2), M('#2A2A2A'), fx.root, 0, 0.17, -0.15); wire.castShadow = false;
    const train = grp(fx.root, 0, 0.16, 0.05);
    const loco = place(fx, 'loco_black', { parent: train, pos: [0.3, 0, 0], clip: 'roll', speed: 0.8 });
    if (!loco) { box(train, 0.2, 0.08, 0.08, '#2B2B2E', 0.3, 0, 0); }
    for (let i = 0; i < 3; i++) { const w = place(fx, 'wagon_coach', { parent: train, pos: [0.06 - i * 0.25, 0, 0], clip: 'roll', speed: 0.8, colors: { body: ['#3E6B4A', '#6E5A3A', '#2E4A6E'][i] } }); if (!w) box(train, 0.2, 0.08, 0.08, '#3E6B4A', 0.06 - i * 0.25, 0, 0); }
    const tmp = v3(0, 0, 0);
    tick(fx, (t) => { train.position.x = ((t * 0.18) % 2.6) - 1.3; train.visible = Math.abs(train.position.x) < 1.15; });
    every(fx, 0.15, () => { if (!train.visible) return; tmp.set(train.position.x + 0.38, 0.4, 0.05); fx.P.emit({ x: tmp.x, y: tmp.y, z: tmp.z, vx: -0.05, vy: 0.2, drag: 0.4, life: 2, size: 0.07, grow: 3, color: '#E8E6E0', alpha: 0.7 }); });
    trees(fx, 5);
  });

  // augstskola: ēka ar kolonnām, studenti iet iekšā, cepures lido gaisā
  def('university', ['politehnikums-1862', 'universitate-1919'], fx => {
    ground(fx.root, '#8A8E70');
    const g = classic(fx.root, 0, -0.3, 0.9, 0.3, 0.3, fx.e.year > 1900 ? '#D9B79A' : '#E8DCC2', '#5E6A64', 8); pop(fx, g, 0.3, 1, 'back.out(1.4)', 0.9);
    if (fx.e.year > 1900) { const f = flag(fx, g, 0.38, 0.33, 0, 'lv', 0.18, 0.09, 0.3); }
    const ppl = [];
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI, x = Math.cos(a) * 0.5, z = 0.15 + Math.sin(a) * 0.25; ppl.push(person(fx, i % 3 ? 'm' : 'f', x, z, ['#2E3A4A', '#4A3A30', '#3A4A3A', '#5A2E36'][i % 4], { look: [0, -0.3], clip: 'cheer', speed: 0.6, offset: i / 8 })); }
    every(fx, 2.5, t => { if (t < 1.5) return; ppl.forEach((p, i) => {
      const cap = grp(fx.root, p.position.x, 0.45, p.position.z); box(cap, 0.07, 0.006, 0.07, '#1E1E22', 0, 0, 0); cyl(cap, 0.025, 0.025, 0.02, '#1E1E22', 0, -0.02, 0);
      const st = { u: 0 }; fx.tl(gsap.to(st, { u: 1, duration: 1.6, delay: i * 0.04, ease: 'none', onUpdate: () => { cap.position.y = 0.45 + st.u * 0.6 - st.u * st.u * 0.6; cap.rotation.x = st.u * 8; cap.rotation.z = st.u * 5; }, onComplete: () => fx.root.remove(cap) }));
    }); });
    trees(fx, 4, 'tree_oak');
  });

  // Kuldīgas ķieģeļu tilts pār Ventu: velves uzbūvējas viena pēc otras, rumba, rati
  def('archBridge', ['kuldiga-tilts-1874'], fx => {
    ground(fx.root, '#7F8C57'); river(fx, 0.0, 0.5, '#3F86B8', Math.PI / 2);
    const fall = box(fx.root, 0.5, 0.03, 0.5, '#5A9AC0', 0, 0.0, 0.55, { transparent: true, opacity: 0.8 }); fall.rotation.y = Math.PI / 2;
    every(fx, 0.08, () => fx.P.emit({ x: rnd(-0.22, 0.22), y: 0.06, z: 0.32, vz: 0.15, vy: 0.05, life: 1, size: 0.07, grow: 2, color: '#FFFFFF', alpha: 0.7 }));
    const n = 7, span = 0.2, deck = [];
    for (let i = 0; i < n; i++) {
      const x = -0.6 + i * span, g = grp(fx.root, x, 0.02, -0.15);
      const arch = mesh(new THREE.TorusGeometry(span * 0.42, 0.025, 4, 12, Math.PI), M('#A8503A'), g, 0, 0.0, 0); arch.scale.z = 2.2;
      box(g, span * 1.02, 0.03, 0.11, '#9A4A36', 0, span * 0.42 + 0.01, 0);
      box(g, 0.04, span * 0.42, 0.11, '#A8503A', -span / 2, 0, 0);
      g.scale.setScalar(0.001); fx.tl(gsap.to(g.scale, { x: 1, y: 1, z: 1, duration: 0.5, delay: 0.5 + i * 0.35, ease: 'back.out(2)', onComplete: () => dust(fx.P, v3(x, 0.1, -0.15), 2, '#B88A6A') }));
      deck.push(g);
    }
    const cart = grp(fx.root, -0.8, 0.13, -0.15);
    box(cart, 0.1, 0.04, 0.06, '#7A5A3A', 0, 0.02, 0); [-1, 1].forEach(s => { const w = mesh(new THREE.TorusGeometry(0.02, 0.005, 4, 10), M('#3A2E24'), cart, 0, 0.02, s * 0.035); });
    const horse = box(cart, 0.1, 0.05, 0.03, '#5A3E28', 0.11, 0.04, 0);
    tick(fx, t => { if (t < 3.2) { cart.visible = false; return; } cart.visible = true; cart.position.x = -0.8 + ((t - 3.2) * 0.12) % 1.6; });
    trees(fx, 5, 'tree_oak');
  });

  // Karostas kara osta: kuģi piestātnē, Jūras katedrāle ar zelta kupoliem, jūrnieki
  def('navalBase', ['karosta-1890'], fx => {
    ground(fx.root, '#C9BC8E'); water(fx, '#3F7AA0', 0.95, 0.45);
    box(fx.root, 1.4, 0.04, 0.1, '#8A8A86', 0, 0.02, 0.15);
    const cat = grp(fx.root, -0.3, 0.02, -0.35);
    box(cat, 0.28, 0.2, 0.22, '#E8E0CC'); box(cat, 0.12, 0.3, 0.12, '#E8E0CC', 0, 0.0, 0);
    const gold = M('#E2B44A', { metalness: 0.5, roughness: 0.35, flatShading: false });
    [[0, 0.38, 0, 0.07], [-0.1, 0.25, -0.08, 0.045], [0.1, 0.25, -0.08, 0.045], [-0.1, 0.25, 0.08, 0.045], [0.1, 0.25, 0.08, 0.045]].forEach(([x, y, z, r]) => {
      const d = mesh(new THREE.SphereGeometry(r, 12, 8), gold, cat, x, y + 0.02, z); d.scale.y = 1.3; mesh(new THREE.ConeGeometry(r * 0.3, r * 1.2, 6), gold, cat, x, y + 0.02 + r * 1.6, z); });
    pop(fx, cat, 0.3);
    [[0.15, 0.45], [-0.55, 0.5]].forEach(([x, z], i) => {
      const s = place(fx, 'steamship', { pos: [x, 0.03, z], s: 0.55, colors: {} });
      const sg = s ? s.group : box(fx.root, 0.5, 0.1, 0.12, '#5A6068', x, 0.03, z);
      if (s) s.group.traverse(o => { if (o.isMesh && o.material && !o.material.userData.shared) o.material.color.offsetHSL(0, -0.6, -0.1); });
      tick(fx, t => { sg.position.y = 0.03 + Math.sin(t * 1.6 + i) * 0.006; sg.rotation.z = Math.sin(t * 1.2 + i) * 0.02; });
      every(fx, 0.2, () => fx.P.emit({ x: x + 0.05, y: 0.35, z, vx: 0.03, vy: 0.18, drag: 0.4, life: 2.4, size: 0.07, grow: 3, color: '#4E4A46', alpha: 0.5 }));
    });
    for (let i = 0; i < 5; i++) { const p = person(fx, 's', 0, 0, '#1E2A44', { clip: 'walk', speed: 0.8, cloth2: '#F4F4F0', s: 0.7 }); walkPath(fx, p, [[0.3, -0.05], [0.65, -0.2], [0.3, -0.35], [0.0, -0.15]], 0.06, i * 0.07); }
    birds(fx, 3, '#F4F4F0', 0.75, 0.6, 0.5);
  });

  // latviešu strēlnieki: rindas, karogs paceļas, tad dodas uz fronti
  def('oath', ['strelnieki-1915'], fx => {
    ground(fx.root, '#7E8456');
    const f = flag(fx, fx.root, -0.05, 0.02, -0.45, 'lv', 0.34, 0.17, 0.95); f.g.position.y = -0.7;
    fx.tl(gsap.to(f.g.position, { y: 0.02, duration: 2.2, delay: 0.6, ease: 'power2.out' }));
    const rows = grp(fx.root);
    const S = [];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) S.push(person(fx, 's', -0.4 + c * 0.16, -0.05 + r * 0.17, '#5E6448', { parent: rows, look: [-0.05, -0.45], s: 0.75, clip: 'idle' }));
    fx.tl(gsap.delayedCall(4.5, () => { S.forEach(s => { s.rotation.y = Math.PI / 2; }); }));
    tick(fx, t => { if (t > 4.5) rows.position.x = Math.min(0.9, (t - 4.5) * 0.08); });
    notes(fx, -0.05, 0.6, -0.4, 0.8, 0.2);
    trees(fx, 6, 'tree_birch');
  });

  // Nāves sala: saliņa Daugavā, ierakumi, sprādzieni
  def('deathIsland', ['naves-sala-1916'], fx => {
    ground(fx.root, '#7A7E56'); water(fx, '#4E7A90', 0.95);
    const isl = mesh(new THREE.CylinderGeometry(0.5, 0.56, 0.04, 28), M('#7A7452'), fx.root, 0, 0.02, 0); isl.scale.z = 0.7;
    const tr = new THREE.CatmullRomCurve3([v3(-0.4, 0.05, 0.05), v3(-0.2, 0.05, -0.05), v3(0, 0.05, 0.06), v3(0.2, 0.05, -0.04), v3(0.4, 0.05, 0.05)]);
    mesh(new THREE.TubeGeometry(tr, 40, 0.025, 4, false), M('#3E3428'), fx.root).scale.y = 0.4;
    for (let i = 0; i < 8; i++) { const p = tr.getPointAt(i / 7); const sb = place(fx, 'sandbags', { pos: [p.x, 0.04, p.z + 0.05], s: 0.4 }); if (!sb) box(fx.root, 0.08, 0.03, 0.03, '#B8A880', p.x, 0.04, p.z + 0.05); }
    for (let i = 0; i < 4; i++) { const p = tr.getPointAt(0.15 + i * 0.22); person(fx, 's', p.x, p.z - 0.02, '#5E6448', { s: 0.6, look: [p.x, -1] }); }
    for (let i = 0; i < 5; i++) { const t = grp(fx.root, rnd(-0.4, 0.4), 0.04, rnd(-0.3, -0.12)); cyl(t, 0.006, 0.01, rnd(0.08, 0.16), '#3A3430', 0, 0, 0, 5); }
    every(fx, 0.9, () => { const p = v3(rnd(-0.45, 0.45), 0.06, rnd(-0.32, 0.25)); flashAt(fx, p, 0.4, '#FFB060'); smoke(fx.P, p, 3, { color: '#5A544C', alpha: 0.6 }); dust(fx.P, p, 4, '#7A6A50'); });
  });

  // Brīvības piemineklis: kolonna izaug, Milda ar trim zvaigznēm, ziedi
  def('monument', ['brivibas-piemineklis-1935'], fx => {
    ground(fx.root, '#8A8E70');
    const g = grp(fx.root, 0, 0.02, -0.1);
    box(g, 0.34, 0.06, 0.34, '#B8B0A0', 0, 0, 0); box(g, 0.24, 0.16, 0.24, '#C8C0B0', 0, 0.06, 0);
    const col = mesh(new THREE.CylinderGeometry(0.035, 0.06, 0.8, 4).rotateY(Math.PI / 4), M('#D8D0BE'), g, 0, 0.22 + 0.4, 0);
    const top = grp(g, 0, 1.02, 0);
    const milda = person(fx, 'f', 0, 0, '#5E8A7A', { parent: top, cloth2: '#5E8A7A', hair: '#5E8A7A', hat: '#5E8A7A', clip: 'cheer', speed: 0, offset: 0.35, s: 0.45 });
    milda.position.y = 0;
    milda.traverse(o => { if (o.isMesh) { o.material = M('#5E9A86', { metalness: 0.4, roughness: 0.4 }); } });
    const stars = grp(top, 0, 0.24, 0);
    [-1, 0, 1].forEach(i => { const s = mesh(new THREE.OctahedronGeometry(0.022, 0), M('#E2B44A', { metalness: 0.6, roughness: 0.3, emissive: lin('#5A4010') }), stars, i * 0.04, 0, 0); s.scale.y = 0.5; });
    g.scale.y = 0.001; fx.tl(gsap.to(g.scale, { y: 1, duration: 2.6, delay: 0.3, ease: 'power3.out' }));
    tick(fx, t => { stars.rotation.y = Math.sin(t * 0.6) * 0.2; });
    every(fx, 0.5, () => fx.P.emit({ x: rnd(-0.05, 0.05), y: 1.3, z: -0.1, vy: rnd(0.05, 0.12), life: 1.4, size: 0.04, color: '#FFE6A0', add: true }));
    const fl = ['#D42340', '#F4F0E8', '#E8B030', '#C02040'];
    for (let i = 0; i < 18; i++) { const a = rnd(-0.9, 0.9) + Math.PI / 2, r = rnd(0.2, 0.26); const f = mesh(new THREE.SphereGeometry(0.014, 6, 4), M(fl[i % 4]), fx.root, Math.cos(a) * r, 0.03, -0.1 + Math.sin(a) * r); pop(fx, f, 3 + i * 0.12); }
    for (let i = 0; i < 4; i++) person(fx, i % 2 ? 'f' : 'm', -0.5 + i * 0.33, 0.45, ['#2E3A4A', '#7A2E36', '#3A4A3A', '#4A3A30'][i], { look: [0, -0.1] });
  });

  // HES: dambis ar vārtiem, ūdens krīt, pa vadiem skrien gaisma uz mājām
  def('dam', ['kegums-1939', 'rigas-hes-1974'], fx => {
    ground(fx.root, '#7F8C57');
    river(fx, -0.55, 0.62, '#3F7AA0').position.y = 0.05;   // ūdenskrātuve virs dambja
    river(fx, 0.18, 0.34);
    const dam = grp(fx.root, 0, 0.02, -0.18);
    box(dam, 1.5, 0.16, 0.12, fx.e.year > 1960 ? '#BDBAB2' : '#C8C0AE');
    const gates = [];
    for (let i = 0; i < 6; i++) { box(dam, 0.04, 0.24, 0.14, '#A8A49A', -0.6 + i * 0.24, 0, 0); gates.push(box(dam, 0.18, 0.08, 0.02, '#4E5A60', -0.48 + i * 0.24, 0.06, 0.07)); }
    box(dam, 0.36, 0.14, 0.14, '#D8D2C4', -0.5, 0.16, 0);
    gates.forEach((g, i) => fx.tl(gsap.to(g.position, { y: 0.18, duration: 1.2, delay: 1 + i * 0.2 })));
    every(fx, 0.05, t => { if (t < 1.3) return; const i = Math.floor(rnd(0, 6)); fx.P.emit({ x: -0.48 + i * 0.24 + rnd(-0.06, 0.06), y: 0.08, z: -0.08, vz: rnd(0.3, 0.5), vy: rnd(0, 0.08), g: -0.6, life: 1, size: rnd(0.06, 0.1), grow: 1.5, color: '#FFFFFF', alpha: 0.75 }); });
    const posts = [[-0.5, -0.05], [-0.6, 0.3], [-0.7, 0.52]], homes = [[-0.5, 0.62], [-0.8, 0.5], [-0.25, 0.66]];
    posts.forEach(([x, z]) => { cyl(fx.root, 0.006, 0.008, 0.28, '#6A6A6A', x, 0.02, z, 4); box(fx.root, 0.08, 0.008, 0.008, '#6A6A6A', x, 0.29, z); });
    const lights = homes.map(([x, z]) => { const h = house(fx.root, x, z, 0.12, 0.08, 0.1, '#E8DFC8', '#7A4A3A'); const w = glow('#FFD890', 0.08, 0); w.position.set(x, 0.08, z + 0.06); fx.root.add(w); return w; });
    const line = new THREE.CatmullRomCurve3(posts.map(([x, z]) => v3(x, 0.3, z)));
    every(fx, 0.5, t => { if (t < 2) return; const s = glow('#FFF0A0', 0.06); fx.root.add(s); const st = { u: 0 };
      fx.tl(gsap.to(st, { u: 1, duration: 1, ease: 'none', onUpdate: () => s.position.copy(line.getPointAt(st.u)), onComplete: () => { fx.root.remove(s); lights.forEach(l => { l.material.opacity = 1; }); } })); });
  });

  // Salaspils nometne: dzeloņstiepļu žogs un barakas pazūd, paliek piemiņas tēli
  def('barbedCamp', ['salaspils-1941'], fx => {
    ground(fx.root, '#8A8A78');
    const camp = grp(fx.root);
    for (let i = 0; i < 3; i++) box(camp, 0.5, 0.1, 0.14, '#6A6660', 0, 0.02, -0.4 + i * 0.22);
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, x = Math.cos(a) * 0.75, z = Math.sin(a) * 0.55; const w = place(fx, 'wire_post', { parent: camp, pos: [x, 0.02, z], ry: -a }); if (!w) cyl(camp, 0.005, 0.006, 0.16, '#5A4632', x, 0.02, z, 4); }
    [0.08, 0.13].forEach(y => { const r = mesh(new THREE.TorusGeometry(1, 0.002, 3, 64).rotateX(Math.PI / 2), M('#3A3A3A'), camp, 0, y, 0); r.scale.set(0.75, 1, 0.55); r.castShadow = false; });
    fx.tl(gsap.to(camp.position, { y: -0.3, duration: 2.5, delay: 4, ease: 'power2.in' }));
    // piemiņas vieta: garā betona sija un tēli
    const mem = grp(fx.root, 0, 0, 0); mem.scale.setScalar(0.001);
    box(mem, 0.9, 0.08, 0.14, '#BDB8AE', -0.1, 0.32, -0.45); box(mem, 0.08, 0.32, 0.12, '#BDB8AE', -0.5, 0.02, -0.45); box(mem, 0.08, 0.32, 0.12, '#BDB8AE', 0.3, 0.02, -0.45);
    [[-0.3, 0.05, 0.38, 0.3], [0.1, 0.0, 0.46, -0.2], [0.42, 0.15, 0.34, 0.6]].forEach(([x, z, h, r]) => { const f = grp(mem, x, 0.02, z); f.rotation.y = r; box(f, 0.12, h, 0.08, '#C8C2B6'); mesh(new THREE.SphereGeometry(0.05, 8, 6), M('#C8C2B6'), f, 0, h + 0.06, 0); });
    fx.tl(gsap.to(mem.scale, { x: 1, y: 1, z: 1, duration: 1.4, delay: 6.2, ease: 'power2.out' }));
    for (let i = 0; i < 5; i++) { const c = candle(fx, fx.root, -0.3 + i * 0.15, 0.4); pop(fx, c, 7 + i * 0.2); }
    every(fx, 0.04, () => fx.P.emit({ x: rnd(-0.9, 0.9), y: 1.2, z: rnd(-0.7, 0.6), vy: -0.2, sway: 0.15, life: 5.5, size: rnd(0.02, 0.04), color: '#FFFFFF', alpha: 0.9, fadeIn: 0.05, floor: 0.03 }));
    trees(fx, 4, 'tree_spruce_snow');
  });

  // Rumbulas mežs: priedes, piemiņas akmeņi, sveces, krītošas lapas
  def('stones', ['rumbula-1941'], fx => {
    ground(fx.root, '#6E7A54');
    trees(fx, 10, 'tree_spruce', 0.55, 0.95, false);
    const center = box(fx.root, 0.2, 0.22, 0.08, '#6E6E6A', 0, 0.02, -0.1); pop(fx, center, 0.5, 1, 'power2.out', 1.2);
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, r = rnd(0.22, 0.42); const s = mesh(new THREE.DodecahedronGeometry(rnd(0.025, 0.04), 0), M(['#7A7A74', '#8A8680', '#6A6A66'][i % 3]), fx.root, Math.cos(a) * r, 0.04, -0.1 + Math.sin(a) * r * 0.8); s.scale.y = 0.7; pop(fx, s, 1 + i * 0.12); }
    for (let i = 0; i < 7; i++) { const c = candle(fx, fx.root, -0.15 + i * 0.05, 0.02 + (i % 2) * 0.04, 0.8); pop(fx, c, 2.5 + i * 0.2, 0.8); }
    every(fx, 0.3, () => fx.P.emit({ x: rnd(-0.8, 0.8), y: 1.0, z: rnd(-0.6, 0.4), vy: -0.12, vx: 0.03, sway: 0.25, life: 7, size: rnd(0.025, 0.04), color: Math.random() < 0.5 ? '#C8A040' : '#A86A30', alpha: 0.9, fadeIn: 0.05, floor: 0.03 }));
  });

  // TV tornis: trīs kājas izaug, antena, signāla viļņi
  def('tower', ['tv-tornis-1986'], fx => {
    ground(fx.root, '#7F8C57'); river(fx, 0.55, 0.32);
    const tw = grp(fx.root, 0, 0.02, -0.15);
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU, leg = mesh(new THREE.CylinderGeometry(0.012, 0.03, 1.0, 6), M('#D8D4CC'), tw, Math.cos(a) * 0.08, 0.5, Math.sin(a) * 0.08); leg.rotation.set(Math.sin(a) * 0.1, 0, -Math.cos(a) * 0.1); }
    [0.35, 0.7].forEach(y => cyl(tw, 0.09, 0.09, 0.04, '#E8E4DC', 0, y, 0, 16));
    const ant = grp(tw, 0, 1.0, 0); for (let i = 0; i < 6; i++) cyl(ant, 0.012 - i * 0.0015, 0.014 - i * 0.0015, 0.08, i % 2 ? '#D42340' : '#F4F4F0', 0, i * 0.08, 0, 6);
    tw.scale.y = 0.001; fx.tl(gsap.to(tw.scale, { y: 1, duration: 3, delay: 0.3, ease: 'power2.out' }));
    const lamp = glow('#FF4040', 0.08); lamp.position.set(0, 1.5, -0.15); fx.root.add(lamp);
    tick(fx, t => { lamp.material.opacity = t > 3 ? (Math.sin(t * 4) > 0 ? 1 : 0.2) : 0; });
    every(fx, 0.8, t => { if (t < 3.2) return; const r = mesh(new THREE.TorusGeometry(0.1, 0.008, 4, 32).rotateX(Math.PI / 2), B('#9AD0F0', { transparent: true }), fx.root, 0, 1.3, -0.15); r.castShadow = false;
      fx.tl(gsap.to(r.scale, { x: 8, y: 8, z: 8, duration: 2.2, ease: 'power1.out' })); fx.tl(gsap.to(r.material, { opacity: 0, duration: 2.2, onComplete: () => fx.root.remove(r) })); });
    [[-0.6, 0.15], [0.6, 0.1], [-0.4, 0.35], [0.45, 0.35]].forEach(([x, z], i) => { const h = house(fx.root, x, z, 0.14, 0.18, 0.12, '#D8D2C4', '#6A6A6A'); cyl(h, 0.002, 0.002, 0.06, '#3A3A3A', 0, 0.24, 0, 3); pop(fx, h, 0.5 + i * 0.15); });
  });

  // "Helsinki-86": strādnieki Liepājā raksta vēstuli, tā aizlido pār jūru kā putns
  def('petition', ['helsinki-86'], fx => {
    ground(fx.root, '#C9BC8E'); water(fx, '#4E86A8', 0.95, -0.55);
    box(fx.root, 0.4, 0.02, 0.2, '#6A4A30', 0, 0.12, 0.15); cyl(fx.root, 0.015, 0.02, 0.12, '#5A3E28', -0.16, 0.02, 0.15); cyl(fx.root, 0.015, 0.02, 0.12, '#5A3E28', 0.16, 0.02, 0.15);
    [[-0.28, 0.2], [0.28, 0.2], [0, 0.38]].forEach(([x, z], i) => person(fx, 'm', x, z, ['#3A4A5A', '#4A3A30', '#2E3A2E'][i], { look: [0, 0.15], clip: 'vote', speed: 0.4 }));
    const fac = place(fx, 'factory', { pos: [0.55, 0.02, 0.0], s: 0.45 }); if (!fac) box(fx.root, 0.3, 0.2, 0.16, '#8A8070', 0.55, 0.02, 0);
    every(fx, 3, t => {
      const p = mesh(new THREE.PlaneGeometry(0.08, 0.06), M('#F4F0E4', { side: THREE.DoubleSide }), fx.root, 0, 0.14, 0.15); p.rotation.x = -Math.PI / 2; p.castShadow = false;
      const b = grp(fx.root, 0, 0.3, 0.1); b.visible = false;
      const wing = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -0.07, 0.02, -0.04, 0, 0, -0.02, 0, 0, 0, 0.07, 0.02, -0.04, 0, 0, -0.02], 3)); wing.computeVertexNormals();
      const w = mesh(wing, M('#FFFFFF', { side: THREE.DoubleSide }), b); w.castShadow = false;
      const st = { u: 0 };
      fx.tl(gsap.to(st, { u: 1, duration: 3, ease: 'power1.in', delay: 0.6, onStart: () => { p.visible = false; b.visible = true; },
        onUpdate: () => { b.position.set(st.u * 0.3, 0.2 + st.u * 0.9, 0.1 - st.u * 1.2); b.rotation.y = Math.PI; w.scale.y = 0.4 + Math.abs(Math.sin(st.u * 40)) * 1.2; },
        onComplete: () => { fx.root.remove(b); fx.root.remove(p); } }));
    });
  });

  // Ķemeru nacionālais parks: purvs ar laipu, priedītes, dzērves, skatu tornis
  def('bogWalk', ['kemeri-1997'], fx => {
    ground(fx.root, '#857F57');
    patch(fx, '#8A7E50', 0.9);
    for (let i = 0; i < 9; i++) { const m = mesh(new THREE.CircleGeometry(rnd(0.05, 0.12), 14).rotateX(-Math.PI / 2), M('#3E5A6A', { roughness: 0.3 }), fx.root, rnd(-0.75, 0.75), 0.025, rnd(-0.55, 0.5)); m.castShadow = false; m.scale.z = 0.7; }
    const path = [[-0.85, 0.4], [-0.45, 0.25], [-0.2, 0.42], [0.15, 0.2], [0.45, 0.32], [0.7, 0.05]];
    const curve = new THREE.CatmullRomCurve3(path.map(([x, z]) => v3(x, 0.04, z)));
    for (let i = 0; i < 40; i++) { const p = curve.getPointAt(i / 40), d = curve.getTangentAt(i / 40); const b = box(fx.root, 0.02, 0.008, 0.07, '#B08A5A', p.x, 0.035, p.z); b.rotation.y = Math.atan2(d.x, d.z) + Math.PI / 2; b.castShadow = false; pop(fx, b, 0.2 + i * 0.04); }
    const tw = grp(fx.root, 0.7, 0.02, -0.25);
    [[-0.04, -0.04], [0.04, -0.04], [-0.04, 0.04], [0.04, 0.04]].forEach(([a, b]) => cyl(tw, 0.006, 0.006, 0.4, '#8A6A40', a, 0, b, 4));
    box(tw, 0.14, 0.02, 0.14, '#9A7A4A', 0, 0.4, 0); box(tw, 0.14, 0.06, 0.005, '#9A7A4A', 0, 0.42, 0.07);
    pop(fx, tw, 1.5);
    for (let i = 0; i < 12; i++) { const t = grp(fx.root, rnd(-0.8, 0.8), 0.02, rnd(-0.6, 0.0)); cyl(t, 0.004, 0.006, 0.06, '#5A4632', 0, 0, 0, 4); mesh(new THREE.ConeGeometry(0.03, 0.09, 6), M('#3E6A34'), t, 0, 0.09, 0); pop(fx, t, 0.5 + i * 0.06); }
    const hiker = person(fx, 'f', 0, 0, '#3E6A8A', { clip: 'walk', speed: 0.6 }); walkPath(fx, hiker, path, 0.05, 0, false);
    birds(fx, 3, '#8A8A86', 0.8, 0.7, 0.3);
  });

  // Dziesmu svētki: liela estrāde ar kori tautastērpos, diriģents, notis
  def('choirStage', ['dziesmu-svetki-2003'], fx => {
    ground(fx.root, '#86935C');
    const shell = mesh(new THREE.SphereGeometry(0.7, 24, 10, Math.PI, Math.PI, 0, Math.PI / 2), M('#E8E4DA', { side: THREE.DoubleSide, flatShading: false }), fx.root, 0, 0.02, -0.25);
    shell.scale.set(1, 0.75, 0.6); pop(fx, shell, 0.2, 1, 'power3.out', 1);
    shell.scale.set(1, 0.75, 0.6);
    const cos = ['#9E3039', '#F2ECDD', '#3E5A3A', '#C9A040', '#F2ECDD'];
    for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { const a = Math.PI * (0.15 + 0.7 * i / 8), rr = 0.32 + r * 0.12;
      const p = person(fx, (i + r) % 2 ? 'f' : 'm', Math.cos(a) * rr, -0.25 - Math.sin(a) * rr * 0.6, cos[(i + r) % 5], { cloth2: '#F2ECDD', look: [0, 0.35], s: 0.55, clip: 'cheer', speed: 0.3, offset: i / 9 }); p.position.y = 0.02 + r * 0.04; }
    for (let r = 0; r < 3; r++) box(fx.root, 1.0 - r * 0.1, 0.04, 0.08, '#C8BCA4', 0, 0.0 + r * 0.04, -0.4 - r * 0.07);
    const cond = person(fx, 'm', 0, 0.3, '#1E1E22', { look: [0, -0.3], clip: 'cheer', speed: 0.8 });
    notes(fx, 0, 0.6, -0.35, 0.3, 0.5);
    const f = flag(fx, fx.root, -0.75, 0.02, -0.3, 'lv', 0.22, 0.11, 0.6); pop(fx, f.g, 1);
  });

  // "Lielais dzintars": dzintara krāsas koncertzāle pie jūras, gaismas impulsi un notis
  def('concertHall', ['lielais-dzintars-2015'], fx => {
    ground(fx.root, '#C9BC8E'); water(fx, '#4E86A8', 0.95, -0.6);
    const amber = new THREE.MeshPhysicalMaterial({ color: lin('#E8A030'), roughness: 0.15, metalness: 0, transmission: 0.3, transparent: true, opacity: 0.88, emissive: lin('#5A3008'), flatShading: true });
    const hall = grp(fx.root, 0, 0.02, -0.05);
    [[0, 0.32, 0.5, 0.36, 0, 0.12], [-0.28, 0.22, 0.3, 0.3, 0.15, -0.1], [0.3, 0.26, 0.32, 0.28, -0.1, 0.25]].forEach(([x, h, w, d, rz, ry]) => { const m = mesh(new THREE.BoxGeometry(w, h, d), amber, hall, x, h / 2, 0); m.rotation.set(0, ry, rz); });
    hall.scale.y = 0.001; fx.tl(gsap.to(hall.scale, { y: 1, duration: 2, delay: 0.3, ease: 'back.out(1.4)' }));
    const halo = glow('#FFB040', 1.0, 0); halo.position.set(0, 0.25, -0.05); fx.root.add(halo);
    tick(fx, t => { halo.material.opacity = t > 2 ? 0.18 + Math.sin(t * 2.2) * 0.1 : 0; amber.emissiveIntensity = 0.6 + Math.sin(t * 2.2) * 0.4; });
    notes(fx, 0, 0.55, -0.05, 0.35, 0.4);
    for (let i = 0; i < 5; i++) person(fx, i % 2 ? 'f' : 'm', -0.4 + i * 0.2, 0.45, ['#2E3A4A', '#7A2E36', '#3A4A3A', '#4A3A30', '#5A5A60'][i], { look: [0, -0.05], clip: 'walk', speed: 0.2 });
    birds(fx, 3, '#F4F4F0', 0.8, 0.7, 0.4);
  });

  // Šengena: robežas barjera paceļas, mašīnas brauc cauri, ES zvaigžņu aplis
  def('borderOpen', ['sengena-2007'], fx => {
    ground(fx.root, '#7F8C57');
    const road = box(fx.root, 2, 0.006, 0.26, '#5A5A5E', 0, 0.02, 0.1); road.castShadow = false;
    for (let i = 0; i < 9; i++) box(fx.root, 0.08, 0.002, 0.012, '#F4F4F0', -0.8 + i * 0.2, 0.026, 0.1).castShadow = false;
    const line = box(fx.root, 0.015, 0.004, 1.6, '#F4F4F0', 0, 0.02, 0); line.castShadow = false;
    const booth = box(fx.root, 0.12, 0.16, 0.12, '#D8D2C4', 0.08, 0.02, -0.12);
    const arm = grp(fx.root, -0.02, 0.1, -0.05); box(arm, 0.02, 0.02, 0.32, '#D42340', 0, -0.01, 0.16); cyl(fx.root, 0.012, 0.012, 0.1, '#3A3A3A', -0.02, 0.02, -0.05);
    fx.tl(gsap.to(arm.rotation, { x: -1.4, duration: 1.2, delay: 1.2, ease: 'power2.inOut' }));
    fx.tl(gsap.to(booth.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 0.6, delay: 3.5 }));
    const cars = ['#3E6AA0', '#C8C4BC', '#7A2E36'].map((c, i) => { const g = grp(fx.root, -1, 0.02, 0.05 + (i % 2) * 0.1); box(g, 0.14, 0.05, 0.07, c, 0, 0.012, 0); box(g, 0.08, 0.035, 0.065, '#B8D0E0', -0.01, 0.06, 0); return g; });
    tick(fx, t => cars.forEach((c, i) => { const u = t - 1.8 - i * 0.9; c.visible = u > 0; c.position.x = ((Math.max(0, u) * 0.3) % 2.2) - 1.1; c.position.z = i % 2 ? 0.17 : 0.05; if (i % 2) c.rotation.y = Math.PI; if (i % 2) c.position.x = -c.position.x; }));
    const ring = grp(fx.root, 0, 0.75, -0.3); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, s = mesh(new THREE.OctahedronGeometry(0.035, 0), B('#FFD617'), ring, Math.cos(a) * 0.28, Math.sin(a) * 0.28, 0); s.scale.z = 0.3; pop(fx, s, 3 + i * 0.08); }
    tick(fx, t => { ring.rotation.z = t * 0.2; });
    house(fx.root, -0.6, -0.4, 0.16, 0.12, 0.12, '#E8DFC8', '#A4533A'); house(fx.root, 0.6, -0.4, 0.16, 0.12, 0.12, '#E8DFC8', '#5E6A7A');
  });

  // eiro: liela eiro monēta ieripo, lata monēta aizripo, monētu kaudze aug
  def('coins', ['eiro-2014'], fx => {
    ground(fx.root, '#86935C');
    const face = (txt, bg, fg) => canvasTex(128, 128, g => { g.fillStyle = bg; g.beginPath(); g.arc(64, 64, 64, 0, TAU); g.fill(); g.strokeStyle = fg; g.lineWidth = 6; g.beginPath(); g.arc(64, 64, 52, 0, TAU); g.stroke(); g.fillStyle = fg; g.font = 'bold 56px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 64, 68); });
    const coin = (txt, r, rim, bg, fg) => { const g = grp(fx.root); const c = mesh(new THREE.CylinderGeometry(r, r, r * 0.16, 32).rotateX(Math.PI / 2), [M(rim, { metalness: 0.6, roughness: 0.35, flatShading: false }), M('#ffffff', { map: face(txt, bg, fg), metalness: 0.4, roughness: 0.4 }), M('#ffffff', { map: face(txt, bg, fg), metalness: 0.4, roughness: 0.4 })], g, 0, r, 0); return g; };
    const eu = coin('€', 0.22, '#C8A040', '#D8C080', '#6A5020'), ls = coin('Ls', 0.16, '#B8B8B4', '#D8D8D4', '#4A4A4A');
    const a = { x: -1.1 }, b = { x: 0.2 };
    fx.tl(gsap.to(a, { x: -0.15, duration: 2.4, delay: 0.4, ease: 'power2.out' }));
    fx.tl(gsap.to(b, { x: 1.2, duration: 2.4, delay: 0.4, ease: 'power2.in' }));
    tick(fx, () => { eu.position.set(a.x, 0.02, -0.15); eu.rotation.z = -a.x / 0.22; ls.position.set(b.x, 0.02, 0.15); ls.rotation.z = -b.x / 0.16; ls.visible = b.x < 1.15; });
    let n = 0;
    every(fx, 0.18, t => { if (t < 2.5 || n > 40) return; n++; const c = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.008, 14), M('#D8C080', { metalness: 0.6, roughness: 0.35, flatShading: false }), fx.root, 0.35 + rnd(-0.06, 0.06), 0.9, 0.3 + rnd(-0.05, 0.05));
      const y1 = 0.025 + n * 0.006; fx.tl(gsap.to(c.position, { y: y1, duration: 0.6, ease: 'bounce.out' })); c.rotation.set(rnd(-0.2, 0.2), rnd(0, TAU), rnd(-0.2, 0.2)); });
    const f = flag(fx, fx.root, -0.65, 0.02, -0.5, 'eu', 0.26, 0.17, 0.7); pop(fx, f.g, 1);
    const f2 = flag(fx, fx.root, -0.45, 0.02, -0.55, 'lv', 0.26, 0.13, 0.7); pop(fx, f2.g, 1.2);
  });

  // Gaismas pils: stikla "kalns", cilvēku ķēde padod grāmatas no vecās bibliotēkas
  def('bookChain', ['gaismas-pils-2014'], fx => {
    ground(fx.root, '#8A8E70'); river(fx, 0.55, 0.3);
    const sh = new THREE.Shape(); sh.moveTo(-0.35, 0); sh.lineTo(0.35, 0); sh.lineTo(0.05, 0.75); sh.lineTo(-0.02, 0.75); sh.lineTo(-0.35, 0);
    const lib = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false }).translate(0, 0, -0.15), new THREE.MeshPhysicalMaterial({ color: lin('#C8DCE8'), roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.85, flatShading: true }), fx.root, 0.45, 0.02, -0.25);
    lib.scale.y = 0.001; fx.tl(gsap.to(lib.scale, { y: 1, duration: 2, delay: 0.3, ease: 'power3.out' }));
    const lt = glow('#FFF4C0', 0.5, 0); lt.position.set(0.45, 0.8, -0.25); fx.root.add(lt); fx.tl(gsap.to(lt.material, { opacity: 0.8, duration: 1, delay: 2.4 }));
    house(fx.root, -0.62, -0.2, 0.22, 0.2, 0.18, '#D8C8A8', '#7A4A3A');
    const P = [];
    for (let i = 0; i < 8; i++) { const x = -0.48 + i * 0.12, z = -0.05 + Math.sin(i * 0.8) * 0.06; P.push([x, z]); person(fx, i % 2 ? 'f' : 'm', x, z + 0.06, ['#2E3A4A', '#7A2E36', '#3A4A3A', '#4A3A30', '#5A5A60', '#9E3039'][i % 6], { look: [x, -1], clip: 'link', speed: 0.5, s: 0.7 }); }
    const curve = new THREE.CatmullRomCurve3(P.map(([x, z]) => v3(x, 0.28, z)));
    every(fx, 0.35, () => { const b = box(fx.root, 0.04, 0.012, 0.03, ['#9E3039', '#3E5A7A', '#5A7A3E', '#C9A040'][Math.floor(rnd(0, 4))], 0, 0, 0); const st = { u: 0 };
      fx.tl(gsap.to(st, { u: 1, duration: 3, ease: 'none', onUpdate: () => { b.position.copy(curve.getPointAt(st.u)); b.position.y += Math.abs(Math.sin(st.u * 24)) * 0.03; }, onComplete: () => fx.root.remove(b) })); });
  });

  // simtgade: liels "100" no gaismas punktiem, cilvēki ar karogiem, salūts
  def('centenary', ['simtgade-2018'], fx => {
    ground(fx.root, '#7F8C57');
    const pts = []; const c = document.createElement('canvas'); c.width = 60; c.height = 24; const g = c.getContext('2d'); g.fillStyle = '#000'; g.font = 'bold 24px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('100', 30, 13);
    const d = g.getImageData(0, 0, 60, 24).data; for (let y = 0; y < 24; y += 2) for (let x = 0; x < 60; x += 2) if (d[(y * 60 + x) * 4 + 3] > 128) pts.push([x, y]);
    const sign = grp(fx.root, 0, 0.55, -0.35);
    pts.forEach(([x, y], i) => { const s = glow(i % 3 ? '#FFFFFF' : '#D42340', 0.06); s.position.set((x - 30) * 0.024, (12 - y) * 0.024, 0); sign.add(s); s.material.opacity = 0; fx.tl(gsap.to(s.material, { opacity: 1, duration: 0.4, delay: 0.5 + i * 0.012 })); });
    tick(fx, t => { sign.position.y = 0.55 + Math.sin(t * 1.2) * 0.02; });
    for (let i = 0; i < 6; i++) { const a = Math.PI * (0.1 + 0.8 * i / 5), x = Math.cos(a) * 0.55, z = 0.2 + Math.sin(a) * 0.25; const p = person(fx, i % 2 ? 'f' : 'm', x, z, ['#9E3039', '#F2ECDD', '#2E3A4A'][i % 3], { look: [0, -0.35], clip: 'cheer', speed: 0.7, offset: i / 6 }); const f = flag(fx, p, 0.08, 0.15, 0, 'lv', 0.12, 0.06, 0.28); }
    every(fx, 1.1, t => { if (t < 2) return; const p = v3(rnd(-0.7, 0.7), rnd(1.0, 1.4), rnd(-0.6, -0.2)); const col = Math.random() < 0.5 ? '#D42340' : '#FFFFFF';
      for (let i = 0; i < 26; i++) { const a = rnd(0, TAU), e = rnd(-1, 1), s = rnd(0.3, 0.55); fx.P.emit({ x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * Math.cos(e) * s, vy: Math.sin(e) * s, vz: Math.sin(a) * Math.cos(e) * s, g: -0.3, drag: 1, life: rnd(1, 1.6), size: 0.05, color: col, add: true, fadeIn: 0.01 }); } });
    for (let i = 0; i < 3; i++) { const t = place(fx, 'tree_oak', { pos: [-0.7 + i * 0.7, 0.02, 0.6], s: 0.5 }); if (t) pop(fx, t.group, 1 + i * 0.3, 0.5); }
  });

  // Rīgas dibināšana: Rīdzene, kuģis piestāj, mūris un mājas izaug
  def('cityFounding', ['riga-1201'], fx => {
    ground(fx.root, '#8A8E70'); river(fx, 0.55, 0.34);
    const ring = grp(fx.root, 0, 0.02, -0.15);
    for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, b = box(ring, 0.12, 0.09, 0.04, '#BFB4A0', Math.cos(a) * 0.48, 0, Math.sin(a) * 0.36); b.rotation.y = -a + Math.PI / 2; pop(fx, b, 0.3 + i * 0.06); }
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4; const t = cyl(ring, 0.04, 0.045, 0.16, '#B0A48E', Math.cos(a) * 0.48, 0, Math.sin(a) * 0.36, 8); mesh(new THREE.ConeGeometry(0.05, 0.08, 8), M('#A4473A'), t, 0, 0.12, 0); pop(fx, t, 1.6 + i * 0.1); }
    const spots = [[-0.2, -0.05], [0, -0.15], [0.2, -0.05], [-0.1, 0.12], [0.12, 0.1], [0.25, -0.22], [-0.25, -0.22]];
    spots.forEach(([x, z], i) => { const h = place(fx, 'townhouse', { parent: ring, pos: [x, 0, z], s: 0.65, ry: rnd(-0.2, 0.2) }); const hg = h ? h.group : house(ring, x, z, 0.1, 0.12, 0.09, '#E8DFC8', '#A4533A'); pop(fx, hg, 2.2 + i * 0.25, hg.scale.x); });
    const ch = cyl(ring, 0.03, 0.035, 0.3, '#CFC3A8', 0.0, 0.0, -0.02, 6); mesh(new THREE.ConeGeometry(0.04, 0.14, 6), M('#4E6E5A'), ch, 0, 0.22, 0); pop(fx, ch, 4);
    const cog = place(fx, 'cog', { clip: 'sail', s: 0.35 }); const cg = cog ? cog.group : box(fx.root, 0.3, 0.1, 0.1, '#7A5232', 0, 0.03, 0);
    const st = { x: 1.1 }; fx.tl(gsap.to(st, { x: 0.35, duration: 5, delay: 0.3, ease: 'power2.out' }));
    tick(fx, t => { cg.position.set(st.x, 0.03 + Math.sin(t * 2) * 0.008, 0.58); });
    person(fx, 'm', -0.55, 0.3, '#B0202E', { look: [0, 0], cloth2: '#F4F1E8' });
  });

  // "Mērnieku laiki": mērnieki ar trijkāji un mērlati sadala zemi gabalos
  def('surveyors', ['mernieki-1879'], fx => {
    ground(fx.root, '#7F8C57');
    const tri = grp(fx.root, -0.3, 0.02, 0.1);
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU, l = mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.22, 4), M('#6A5236'), tri, Math.cos(a) * 0.03, 0.1, Math.sin(a) * 0.03); l.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3); }
    const scope = mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.07, 6).rotateZ(Math.PI / 2), M('#C8A040', { metalness: 0.5 }), tri, 0, 0.22, 0);
    tick(fx, t => { scope.rotation.y = Math.sin(t * 0.4) * 0.8; });
    person(fx, 'm', -0.38, 0.18, '#3E3A34', { look: [-0.3, 0.1], hat: '#1E1E22' });
    const rod = grp(fx.root, 0.35, 0.02, -0.1); for (let i = 0; i < 6; i++) box(rod, 0.012, 0.05, 0.012, i % 2 ? '#D42340' : '#F4F4F0', 0, i * 0.05, 0);
    person(fx, 'm', 0.42, -0.05, '#5A4A34', { look: [-0.3, 0.1] });
    const st = { z: -0.1 }; fx.tl(gsap.to(st, { z: 0.3, duration: 3, repeat: -1, yoyo: true, ease: 'sine.inOut' }));
    tick(fx, () => { rod.position.z = st.z; });
    const lines = [[-0.9, -0.25, 0.9, -0.25], [-0.9, 0.35, 0.9, 0.35], [-0.05, -0.8, -0.05, 0.8], [0.55, -0.8, 0.55, 0.8]];
    lines.forEach(([x1, z1, x2, z2], i) => { const len = Math.hypot(x2 - x1, z2 - z1), l = box(fx.root, len, 0.006, 0.01, '#E8E0C8', (x1 + x2) / 2, 0.022, (z1 + z2) / 2); l.rotation.y = -Math.atan2(z2 - z1, x2 - x1); l.castShadow = false; l.scale.x = 0.001; fx.tl(gsap.to(l.scale, { x: 1, duration: 1.2, delay: 1 + i * 0.8 })); });
    ['#8A9A50', '#9AA05A', '#7A8A48', '#A8A868'].forEach((c, i) => { const p = patch(fx, c, 0.3, [-0.5, 0.25, -0.5, 0.25][i], [-0.55, -0.55, 0.62, 0.62][i], 1.2, 0.6); p.material.transparent = true; p.material.opacity = 0; fx.tl(gsap.to(p.material, { opacity: 0.8, duration: 1, delay: 4 + i * 0.3 })); });
    const f = place(fx, 'farmhouse', { pos: [0.25, 0.02, -0.55], s: 0.4 }); if (f) pop(fx, f.group, 0.4, 0.4);
    trees(fx, 4, 'tree_birch');
  });

  // Rīgas Latviešu biedrība: nams vakarā, logos iedegas gaisma, cilvēki nāk iekšā
  def('society', ['rlb-1868'], fx => {
    ground(fx.root, '#8A8E70');
    const g = grp(fx.root, 0, 0.02, -0.25); box(g, 0.7, 0.34, 0.28, '#D8C8A8'); mesh(new THREE.CylinderGeometry(0.001, 0.48, 0.18, 4).rotateY(Math.PI / 4), M('#6E4A3A'), g, 0, 0.43, 0).scale.set(1.05, 1, 0.6);
    const wins = [];
    for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { const w = box(g, 0.05, 0.08, 0.01, '#3A3A40', -0.27 + i * 0.108, 0.06 + r * 0.14, 0.141); wins.push(w); }
    wins.forEach((w, i) => fx.tl(gsap.delayedCall(1 + i * 0.25, () => { w.material = M('#FFD890', { emissive: lin('#C89040') }); })));
    box(g, 0.12, 0.14, 0.02, '#5A3E28', 0, 0, 0.145);
    for (let i = 0; i < 6; i++) { const p = person(fx, i % 2 ? 'f' : 'm', 0, 0, ['#2E3A4A', '#7A2E36', '#3A4A3A', '#4A3A30', '#5A5A60', '#3E3A34'][i], { clip: 'walk', speed: 0.6 });
      const st = { u: 0 }; fx.tl(gsap.to(st, { u: 1, duration: 4, delay: 0.5 + i * 0.8, repeat: -1, repeatDelay: 1.5, ease: 'none' }));
      const sx = i % 2 ? 0.8 : -0.8; tick(fx, () => { p.position.set(sx * (1 - st.u), 0.02, 0.4 - st.u * 0.5); p.rotation.y = Math.atan2(-sx, -0.5); p.visible = st.u < 0.97; }); }
    notes(fx, 0, 0.6, -0.2, 0.7, 0.25);
    [-0.55, 0.55].forEach(x => { cyl(fx.root, 0.006, 0.008, 0.3, '#2A2A2A', x, 0.02, 0.1, 6); const l = glow('#FFD890', 0.1); l.position.set(x, 0.34, 0.1); fx.root.add(l); });
  });

  // Kurzeme pievienota Krievijai: hercogistes karogs nolaižas, uzvelk impērijas karogu
  def('annex', ['kurzeme-1795'], fx => {
    ground(fx.root, '#86935C');
    const pal = place(fx, 'manor', { pos: [0, 0.02, -0.35], s: 0.9 }); if (!pal) classic(fx.root, 0, -0.35, 0.8, 0.24, 0.28, '#E8CF95', '#7A6658');
    const a = flag(fx, fx.root, -0.25, 0.02, 0.05, 'courland', 0.26, 0.14, 0.8), b = flag(fx, fx.root, 0.25, 0.02, 0.05, 'ru', 0.26, 0.14, 0.8);
    a.cloth.position.y = 0.79; b.cloth.position.y = 0.16;
    fx.tl(gsap.to(a.cloth.position, { y: 0.16, duration: 2.5, delay: 1, ease: 'power1.inOut' }));
    fx.tl(gsap.to(b.cloth.position, { y: 0.79, duration: 2.5, delay: 3.8, ease: 'power1.inOut' }));
    person(fx, 'm', -0.3, 0.2, '#7A2E36', { look: [-0.25, 0.05], cloth2: '#F2ECDD' });
    for (let i = 0; i < 4; i++) person(fx, 's', 0.1 + i * 0.12, 0.3, '#2E4A3A', { look: [0.25, 0.05], s: 0.7 });
    trees(fx, 4, 'tree_oak');
  });

  // Latgales kongress: delegāti zālē balso, runātājs, pacelts karogs
  def('congress', ['rezekne-1917'], fx => {
    ground(fx.root, '#8A8670');
    const pod = place(fx, 'podium', { pos: [0, 0.02, -0.45], s: 0.8 }); if (!pod) box(fx.root, 0.3, 0.14, 0.16, '#6A4A30', 0, 0.02, -0.45);
    person(fx, 'm', 0, -0.5, '#2E2A26', { look: [0, 0.5], clip: 'cheer', speed: 0.5 }).position.y = 0.17;
    for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) person(fx, (i + r) % 3 ? 'm' : 'f', -0.45 + i * 0.18, 0.0 + r * 0.18, ['#2E2A26', '#3A3E44', '#4A3A30', '#5A2E36', '#2E3A4A'][(i + r) % 5], { look: [0, -0.5], s: 0.75, clip: 'vote', speed: 0.6, offset: rnd(0, 1) });
    const f = flag(fx, fx.root, 0.55, 0.02, -0.5, 'lv', 0.3, 0.15, 0.85); f.g.position.y = -0.85; fx.tl(gsap.to(f.g.position, { y: 0.02, duration: 2.5, delay: 3, ease: 'power2.out' }));
    const f2 = flag(fx, fx.root, -0.55, 0.02, -0.5, 'white', 0.3, 0.15, 0.85);
  });

  // Ulmaņa apvērsums: nakts, bruņumašīna, sargi pie ēkas, prožektors, logi nodziest
  def('coup', ['apversums-1934'], fx => {
    ground(fx.root, '#5E6648');
    const g = classic(fx.root, 0, -0.35, 0.8, 0.26, 0.28, '#D8D0BE', '#5E6A64');
    const wins = []; g.traverse(o => { if (o.isMesh && o.material.emissive && o.material.emissive.r > 0.05) wins.push(o); });
    fx.tl(gsap.delayedCall(4, () => wins.forEach(w => { w.material = M('#2A2A30'); })));
    const car = place(fx, 'armored_car', { clip: 'roll', speed: 1, s: 0.75 }); const cg = car ? car.group : box(fx.root, 0.3, 0.14, 0.13, '#4E5642', 0, 0.02, 0);
    const st = { x: -1.1 }; fx.tl(gsap.to(st, { x: -0.25, duration: 3, delay: 0.3, ease: 'power2.out' }));
    tick(fx, () => { cg.position.set(st.x, 0.02, 0.15); });
    for (let i = 0; i < 4; i++) { const s = person(fx, 's', 0.1 + i * 0.15, 0.0, '#5E6448', { look: [0.1 + i * 0.15, 1], s: 0.7 }); s.visible = false; fx.tl(gsap.delayedCall(2 + i * 0.3, () => { s.visible = true; })); }
    const beam = mesh(new THREE.ConeGeometry(0.12, 0.8, 16, 1, true), new THREE.MeshBasicMaterial({ color: lin('#FFF4D0'), transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }), fx.root, 0.65, 0.75, 0.1);
    beam.castShadow = false; beam.geometry.translate(0, -0.4, 0); beam.position.set(0.6, 0.62, 0.0);
    cyl(fx.root, 0.008, 0.01, 0.6, '#2A2A2A', 0.6, 0.02, 0.0, 6);
    tick(fx, t => { beam.rotation.set(0.35 * Math.sin(t * 0.5), 0, -0.5 + Math.sin(t * 0.7) * 0.35); });
    every(fx, 0.25, () => { const s = glow('#FFFFFF', 0.03); s.position.set(rnd(-0.9, 0.9), rnd(0.9, 1.3), rnd(-0.7, -0.3)); fx.root.add(s); fx.tl(gsap.to(s.material, { opacity: 0, duration: 2, onComplete: () => fx.root.remove(s) })); });
  });

  // pirmie Dziesmu svētki Dikļos: muiža, koris tautastērpos, bērzi, notis
  def('manorChoir', ['dikli-1864'], fx => {
    ground(fx.root, '#86935C');
    const m = place(fx, 'manor', { pos: [0, 0.02, -0.45], s: 0.8 }); if (m) pop(fx, m.group, 0.2, 0.8); else classic(fx.root, 0, -0.45, 0.7, 0.2, 0.26, '#EFE6D2', '#6E5A4A');
    const cos = ['#9E3039', '#F2ECDD', '#3E5A3A', '#C9A040'];
    for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) person(fx, (i + r) % 2 ? 'f' : 'm', -0.38 + i * 0.15, -0.05 + r * 0.14, cos[(i + r) % 4], { cloth2: '#F2ECDD', look: [0, 0.6], s: 0.75, clip: 'cheer', speed: 0.3, offset: i / 6 });
    person(fx, 'm', 0, 0.45, '#2E2A26', { look: [0, -0.05], clip: 'cheer', speed: 0.8 });
    notes(fx, 0, 0.5, -0.0, 0.35, 0.4);
    trees(fx, 7, 'tree_birch', 0.7, 0.95, true);
  });

  // Litene: telšu nometne mežā, pienāk smagās mašīnas, teltis pazūd, paliek sveces
  def('tentCamp', ['litene-1941'], fx => {
    ground(fx.root, '#6E7A54');
    const tents = [];
    for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) { const x = -0.5 + i * 0.25, z = -0.3 + r * 0.25; const t = place(fx, 'tent', { pos: [x, 0.02, z], s: 0.75 }); const tg = t ? t.group : (() => { const q = grp(fx.root, x, 0.02, z); mesh(new THREE.ConeGeometry(0.08, 0.12, 4), M('#C8BC98'), q, 0, 0.06, 0); return q; })(); tents.push(tg); }
    for (let i = 0; i < 2; i++) { const tr = grp(fx.root, -1, 0.02, 0.35 + i * 0.12); box(tr, 0.2, 0.08, 0.08, '#4E5642', -0.03, 0.03, 0); box(tr, 0.07, 0.07, 0.08, '#3E4436', 0.11, 0.03, 0); const st = { x: -1.1 }; fx.tl(gsap.to(st, { x: -0.1 + i * 0.3, duration: 2.5, delay: 1 + i * 0.6, ease: 'power2.out' })); tick(fx, () => { tr.position.x = st.x; }); }
    tents.forEach((t, i) => fx.tl(gsap.to(t.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 0.6, delay: 5 + i * 0.12 })));
    for (let i = 0; i < 5; i++) { const c = candle(fx, fx.root, -0.4 + i * 0.2, -0.15, 0.9); pop(fx, c, 6.8 + i * 0.2, 0.9); }
    trees(fx, 9, 'tree_spruce', 0.62, 0.95, false);
  });

  // barikādes: betona bluķi, smagās mašīnas, ugunskuri ziemas naktī, karogs
  def('barricade', ['barikades-1991'], fx => {
    ground(fx.root, '#DDE2E4');
    for (let i = 0; i < 6; i++) { const b = box(fx.root, 0.14, 0.09, 0.1, '#B8B4AC', -0.5 + i * 0.2, 0.02, -0.05); b.rotation.y = rnd(-0.3, 0.3); pop(fx, b, 0.3 + i * 0.12); }
    [[-0.45, -0.32], [0.35, -0.3]].forEach(([x, z], i) => { const t = grp(fx.root, x, 0.02, z); t.rotation.y = i ? 0.3 : -0.2; box(t, 0.3, 0.12, 0.12, i ? '#5A7A4A' : '#7A6A4A', -0.05, 0.03, 0); box(t, 0.1, 0.1, 0.12, '#4E5A60', 0.16, 0.03, 0); pop(fx, t, 0.8 + i * 0.3); });
    for (let i = 0; i < 5; i++) { const l = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.3, 6).rotateZ(Math.PI / 2), M('#6A5236'), fx.root, rnd(-0.6, 0.6), 0.04, rnd(0.08, 0.18)); l.rotation.y = rnd(-0.4, 0.4); }
    [[-0.3, 0.35], [0.35, 0.38]].forEach(([x, z]) => { const c = place(fx, 'campfire', { pos: [x, 0.02, z], s: 0.35 }); if (!c) cyl(fx.root, 0.05, 0.06, 0.03, '#3A2E24', x, 0.02, z);
      every(fx, 0.06, () => fx.P.emit({ x: x + rnd(-0.03, 0.03), y: 0.08, z, vy: rnd(0.3, 0.5), life: rnd(0.4, 0.6), size: rnd(0.07, 0.11), grow: -0.5, color: Math.random() < 0.5 ? '#FF8A2A' : '#FFD06A', add: true }));
      for (let k = 0; k < 3; k++) { const a = k / 3 * TAU; person(fx, k % 2 ? 'f' : 'm', x + Math.cos(a) * 0.13, z + Math.sin(a) * 0.1, ['#3A3A40', '#4A3A30', '#2E3A4A'][k], { look: [x, z], s: 0.7 }); } });
    const f = flag(fx, fx.root, 0.65, 0.02, -0.15, 'lv', 0.26, 0.13, 0.7); pop(fx, f.g, 1.5);
    every(fx, 0.04, () => fx.P.emit({ x: rnd(-0.9, 0.9), y: 1.2, z: rnd(-0.7, 0.6), vy: -0.2, sway: 0.15, life: 5.5, size: rnd(0.02, 0.04), color: '#FFFFFF', alpha: 0.9, fadeIn: 0.05, floor: 0.03 }));
  });

  // Satversme: Saeimas nams, 100 vietas iedegas puslokā, uz pults atveras grāmata
  def('parliament', ['satversme-1922'], fx => {
    ground(fx.root, '#8A8E70');
    classic(fx.root, 0, -0.45, 0.9, 0.26, 0.24, '#E8DCC2', '#5E6A64', 8);
    const seats = [];
    for (let r = 0; r < 4; r++) { const n = 19 + r * 4; for (let i = 0; i < n && seats.length < 100; i++) { const a = Math.PI * (0.08 + 0.84 * i / (n - 1)), rr = 0.28 + r * 0.12;
      const s = mesh(new THREE.SphereGeometry(0.014, 6, 4), M('#5A5A5A'), fx.root, Math.cos(a) * rr, 0.04 + r * 0.01, 0.35 - Math.sin(a) * rr * 0.75); seats.push(s); } }
    seats.forEach((s, i) => fx.tl(gsap.delayedCall(0.8 + i * 0.03, () => { s.material = M(i % 7 === 0 ? '#D42340' : '#F2D07A', { emissive: lin('#806020') }); })));
    box(fx.root, 0.16, 0.12, 0.1, '#6A4A30', 0, 0.02, 0.38);
    const L = grp(fx.root, 0, 0.15, 0.38), R = grp(fx.root, 0, 0.15, 0.38);
    box(L, 0.08, 0.008, 0.11, '#9E3039', -0.04, 0, 0); box(R, 0.08, 0.008, 0.11, '#9E3039', 0.04, 0, 0);
    L.rotation.z = -1.4; R.rotation.z = 1.4;
    fx.tl(gsap.to([L.rotation, R.rotation], { z: 0, duration: 1.2, delay: 4.2, ease: 'power2.out', onStart: () => sparks(fx.P, v3(0, 0.2, 0.38), 12, '#FFE6A0', 0.8) }));
    const f = flag(fx, fx.root, 0.55, 0.02, -0.55, 'lv', 0.26, 0.13, 0.8); pop(fx, f.g, 0.5);
  });

  return NEW;
});
