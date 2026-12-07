/* Vēl notikumu animācijas – lai gandrīz katram notikumam ir sava aina.
   Izmanto fx.js palīgus (H). Aina ir ~2 vienības plata, +z ir pret skatītāju. */
FX.extend(H => {
  const { TAU, lin, rnd, dotTex, canvasTex, M, B, mesh, ground, Debris, v3, figure, flashAt, sparks, smoke, dust, waveCloth, BUILD } = H;
  const UP = v3(0, 1, 0);

  /* ---------- Palīgi ---------- */
  const every = (fx, sec, fn) => { let acc = rnd(0, sec); fx.ticks.push((t, dt) => { acc += dt; if (acc >= sec) { acc -= sec; fn(t); } }); };
  const tick = (fx, fn) => fx.ticks.push(fn);
  const glowSprite = (color, size, opacity = 1) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex(), color: lin(color), transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    s.scale.setScalar(size); s.renderOrder = 7; return s;
  };
  const pop = (fx, obj, delay = 0, s = 1, ease = 'back.out(2)') => { obj.scale.setScalar(0.001); fx.tl(gsap.to(obj.scale, { x: s, y: s, z: s, duration: 0.6, delay, ease })); };
  function stripes(list, w = 128, h = 64) {     // karogs ar horizontālām joslām: [[krāsa, daļa], ...]
    return canvasTex(w, h, (g) => { let y = 0; const sum = list.reduce((a, b) => a + b[1], 0); list.forEach(([c, f]) => { g.fillStyle = c; g.fillRect(0, y, w, h * f / sum + 1); y += h * f / sum; }); });
  }
  const LV = [['#9E3039', 2], ['#FFFFFF', 1], ['#9E3039', 2]];
  function flagOn(fx, parent, x, y, z, list, w = 0.36, h = 0.18, pole = true) {
    const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
    if (pole) mesh(new THREE.CylinderGeometry(0.008, 0.009, h * 4.2, 6), M('#E8E6E0', { flatShading: false }), g, 0, h * 2.1, 0);
    const cloth = mesh(new THREE.PlaneGeometry(w, h, 12, 4).translate(w / 2, -h / 2, 0), M('#ffffff', { map: stripes(list), side: THREE.DoubleSide, flatShading: false, roughness: 0.9 }), g, 0.008, pole ? h * 4.1 : 0, 0);
    const base = cloth.geometry.attributes.position.array.slice();
    tick(fx, t => waveCloth(cloth, base, t + x * 3, 0.025 * (w / 0.36)));
    return { g, cloth };
  }
  function house(parent, x, z, w, h, d, wall = '#EDE6D6', roof = '#A4533A', ry = 0) {
    const g = new THREE.Group(); g.position.set(x, 0.02, z); g.rotation.y = ry; parent.add(g);
    mesh(new THREE.BoxGeometry(w, h, d), M(wall), g, 0, h / 2, 0);
    const r = mesh(new THREE.CylinderGeometry(0.001, Math.max(w, d) * 0.62, h * 0.7, 4, 1).rotateY(Math.PI / 4), M(roof), g, 0, h + h * 0.35, 0);
    r.scale.set(w / Math.max(w, d) * 1.05, 1, d / Math.max(w, d) * 1.05);
    return g;
  }
  function soldier(parent, x, z, cloth = '#4E5A3E', o = {}) {
    const f = figure(parent, x, z, cloth, { shirt: o.shirt || cloth });
    mesh(new THREE.SphereGeometry(0.048, 10, 6, 0, TAU, 0, Math.PI / 2), M(o.helmet || '#3F4A36'), f, 0, 0.315, 0);
    if (o.rifle !== false) { const r = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.3, 4), M('#3A2E24'), f, 0.05, 0.26, 0); r.rotation.z = -0.25; }
    return f;
  }
  function water(fx, color = '#4E86A8', r = 0.95, rough = 0.7, shore = null) {
    const c = new THREE.Color(color), hex = '#' + c.getHexString();
    const m = mesh(new THREE.CircleGeometry(r, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({
      map: canvasTex(128, 128, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
        gr.addColorStop(0, hex); gr.addColorStop(0.8, hex); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); }),
      transparent: true, roughness: rough, metalness: 0, depthWrite: false }), fx.root, 0, 0.03, 0);
    m.castShadow = false; m.renderOrder = 5;
    const sx = shore ? 0.9 : 1, sz = shore ? 0.45 : 1;
    if (shore) m.position.set(0, 0.046, shore);
    fx.tl(gsap.fromTo(m.scale, { x: 0.01, z: 0.01 }, { x: sx, z: sz, duration: 1, ease: 'power3.out' }));
    return m;
  }
  function hull(parent, len = 0.9, col = '#7A5232', deck = '#A27B52') {
    const L = len / 2, prof = new THREE.Shape();
    prof.moveTo(-L * 0.93, 0.14); prof.lineTo(L * 1.07, 0.14); prof.quadraticCurveTo(L * 0.9, 0.02, L * 0.58, 0); prof.lineTo(-L * 0.66, 0); prof.quadraticCurveTo(-L * 0.93, 0.04, -L * 0.93, 0.14);
    const geo = new THREE.ExtrudeGeometry(prof, { depth: 0.2, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -0.1);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = Math.min(1, Math.abs(p.getX(i)) / (L * 1.07)); p.setZ(i, p.getZ(i) * (1 - Math.pow(k, 3) * 0.85) * (0.75 + p.getY(i) * 1.8)); }
    geo.computeVertexNormals();
    mesh(geo, M(col), parent);
    mesh(new THREE.BoxGeometry(len * 0.9, 0.015, 0.16), M(deck), parent, 0.02, 0.14, 0);
  }
  function wake(fx, obj, every_ = 0.12, back = 0.4) {
    every(fx, every_, () => { const b = v3(-back, 0, 0).applyAxisAngle(UP, obj.rotation.y);
      fx.P.emit({ x: obj.position.x + b.x, y: 0.05, z: obj.position.z + b.z, vx: rnd(-0.05, 0.05), vy: 0.02, life: 1.2, size: 0.06, grow: 2, color: '#FFFFFF', alpha: 0.7 }); });
  }
  function snow(fx, rate = 0.03) {
    every(fx, rate, () => fx.P.emit({ x: rnd(-0.9, 0.9), y: 1.3, z: rnd(-0.7, 0.7), vy: -0.22, vx: 0.04, sway: 0.15, life: 5.5, size: rnd(0.025, 0.045), color: '#FFFFFF', alpha: 0.95, fadeIn: 0.05, floor: 0.03 }));
  }
  function birds(fx, n = 5, color = '#FFFFFF', r = 0.6, y = 0.9) {
    const tex = canvasTex(64, 32, (g) => { g.strokeStyle = '#fff'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(4, 22); g.quadraticCurveTo(18, 4, 32, 18); g.quadraticCurveTo(46, 4, 60, 22); g.stroke(); });
    const list = [];
    for (let i = 0; i < n; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: lin(color), transparent: true, depthWrite: false })); s.scale.set(0.1, 0.05, 1); s.renderOrder = 6; fx.root.add(s);
      list.push({ s, a: (i / n) * TAU, rr: r * rnd(0.7, 1.1), yy: y + rnd(-0.1, 0.15), sp: rnd(0.5, 0.8) });
    }
    tick(fx, t => list.forEach((b, i) => { const a = b.a + t * b.sp; b.s.position.set(Math.cos(a) * b.rr, b.yy + Math.sin(t * 2 + i) * 0.04, Math.sin(a) * b.rr * 0.7); b.s.scale.y = 0.05 * (0.6 + 0.4 * Math.abs(Math.sin(t * 9 + i))); }));
    return list;
  }
  function burst(fx, p, colors, n = 34, speed = 1.1) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, e = Math.acos(rnd(-1, 1)) - Math.PI / 2, s = speed * rnd(0.7, 1);
      fx.P.emit({ x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * Math.cos(e) * s, vy: Math.sin(e) * s, vz: Math.sin(a) * Math.cos(e) * s, g: -0.9, drag: 1.2,
        life: rnd(1.1, 1.6), size: rnd(0.04, 0.06), color: colors[i % colors.length], add: true, fadeIn: 0.01 });
    }
  }
  function textTex(w, h, bg = '#F1E3C2', ink = 'rgba(70,45,25,.75)') {
    return canvasTex(w, h, (g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = ink; g.lineWidth = Math.max(2, w / 128); g.lineCap = 'round';
      for (let y = h * 0.14; y < h * 0.88; y += h * 0.075) { let x = w * 0.1; g.beginPath(); g.moveTo(x, y); while (x < w * 0.88) { const s = w * rnd(0.03, 0.1); g.lineTo(x + s, y); x += s + (Math.random() < 0.25 ? w * 0.04 : 0); g.moveTo(x, y); } g.stroke(); } });
  }
  function horse(parent, col = '#6B4A2E') {
    const g = new THREE.Group(); parent.add(g);
    const m = M(col);
    mesh(new THREE.BoxGeometry(0.34, 0.13, 0.12), m, g, 0, 0.27, 0);
    const neck = mesh(new THREE.BoxGeometry(0.08, 0.16, 0.08), m, g, 0.17, 0.36, 0); neck.rotation.z = -0.5;
    mesh(new THREE.BoxGeometry(0.13, 0.06, 0.07), m, g, 0.24, 0.43, 0);
    const legs = [];
    [[0.12, 0.04], [0.12, -0.04], [-0.12, 0.04], [-0.12, -0.04]].forEach(([x, z]) => { const l = new THREE.Group(); l.position.set(x, 0.22, z); g.add(l); mesh(new THREE.BoxGeometry(0.03, 0.2, 0.03), m, l, 0, -0.1, 0); legs.push(l); });
    const tail = mesh(new THREE.BoxGeometry(0.03, 0.14, 0.03), M('#2E2218'), g, -0.18, 0.26, 0); tail.rotation.z = 0.5;
    return { g, legs };
  }
  const gallop = (h, t, sp = 14) => h.legs.forEach((l, i) => { l.rotation.z = Math.sin(t * sp + (i < 2 ? 0 : Math.PI) + (i % 2) * 0.6) * 0.6; });

  return {
    /* ---- reformācija: baznīcas zvans šūpojas, skaņas viļņi ---- */
    bells(fx) {
      ground(fx.root, '#7F8C57');
      const wall = M('#D9CDB8'), roof = M('#4E5A52');
      mesh(new THREE.BoxGeometry(0.7, 0.42, 0.42), wall, fx.root, -0.12, 0.23, -0.1);
      mesh(new THREE.CylinderGeometry(0.001, 0.4, 0.26, 4, 1).rotateY(Math.PI / 4).scale(1.25, 1, 0.75), roof, fx.root, -0.12, 0.57, -0.1);
      mesh(new THREE.BoxGeometry(0.26, 0.9, 0.26), wall, fx.root, 0.3, 0.47, -0.1);
      mesh(new THREE.BoxGeometry(0.2, 0.18, 0.28), M('#3A332C'), fx.root, 0.3, 0.8, -0.1);
      mesh(new THREE.ConeGeometry(0.2, 0.62, 8), M('#3E6B5A', { metalness: 0.3 }), fx.root, 0.3, 1.24, -0.1);
      mesh(new THREE.SphereGeometry(0.03, 8, 6), M('#C9A045', { metalness: 0.6 }), fx.root, 0.3, 1.57, -0.1);
      for (let i = 0; i < 3; i++) mesh(new THREE.BoxGeometry(0.06, 0.12, 0.01), M('#4A5866'), fx.root, -0.32 + i * 0.2, 0.26, 0.115);
      const pts = []; for (let i = 0; i <= 10; i++) { const k = i / 10; pts.push(new THREE.Vector2(0.03 + Math.pow(k, 2.2) * 0.07, -k * 0.13)); }
      const bell = new THREE.Group(); bell.position.set(0.3, 0.86, 0.06); fx.root.add(bell);
      mesh(new THREE.LatheGeometry(pts, 18), M('#C9A045', { metalness: 0.7, roughness: 0.3, flatShading: false, side: THREE.DoubleSide }), bell);
      const rings = [];
      for (let i = 0; i < 4; i++) { const r = mesh(new THREE.TorusGeometry(0.2, 0.006, 6, 40), B('#FFF4D0', { transparent: true, opacity: 0, depthWrite: false }), fx.root, 0.3, 0.8, 0.06); r.castShadow = false; rings.push({ r, t: 9 }); }
      let ri = 0, last = 0;
      tick(fx, (t, dt) => {
        const s = Math.sin(t * 2.6); bell.rotation.x = s * 0.7;
        if (Math.sign(s) !== last) { last = Math.sign(s); const o = rings[ri++ % rings.length]; o.t = 0; }
        rings.forEach(o => { o.t += dt; const k = Math.min(1, o.t / 1.8); o.r.scale.setScalar(0.3 + k * 3.2); o.r.material.opacity = 0.7 * (1 - k); });
      });
      birds(fx, 6, '#F4F1E8', 0.75, 1.1);
    },

    /* ---- hercogiste: kronis nolaižas uz spilvena, abās pusēs karogi ---- */
    crown(fx) {
      ground(fx.root, '#7F8C57');
      mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.3, 12), M('#D8D0C0'), fx.root, 0, 0.17, 0);
      mesh(new THREE.BoxGeometry(0.34, 0.07, 0.34), M('#8E2A35', { flatShading: false }), fx.root, 0, 0.355, 0);
      const crown = new THREE.Group(); crown.position.y = 1.4; fx.root.add(crown);
      const gold = M('#D8B24A', { metalness: 0.75, roughness: 0.28, flatShading: false });
      mesh(new THREE.CylinderGeometry(0.13, 0.12, 0.08, 24, 1, true), gold, crown, 0, 0.04, 0).material.side = THREE.DoubleSide;
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU;
        mesh(new THREE.ConeGeometry(0.025, 0.09, 6), gold, crown, Math.cos(a) * 0.125, 0.12, Math.sin(a) * 0.125);
        mesh(new THREE.SphereGeometry(0.016, 8, 6), M(i % 2 ? '#B3263A' : '#2F6BA0', { roughness: 0.2, metalness: 0.2 }), crown, Math.cos(a) * 0.13, 0.04, Math.sin(a) * 0.13); }
      mesh(new THREE.SphereGeometry(0.03, 10, 8), gold, crown, 0, 0.2, 0);
      fx.tl(gsap.to(crown.position, { y: 0.39, duration: 2.6, delay: 0.5, ease: 'power2.inOut', onComplete: () => { flashAt(fx, v3(0, 0.5, 0), 0.9, '#FFE6A0'); sparks(fx.P, v3(0, 0.5, 0), 26, '#FFE08A', 1.4); } }));
      flagOn(fx, fx.root, -0.62, 0.02, -0.1, [['#B3263A', 1], ['#FFFFFF', 1]], 0.3, 0.16);
      flagOn(fx, fx.root, 0.58, 0.02, -0.1, [['#FFFFFF', 1], ['#2F5A9E', 1]], 0.3, 0.16);
      tick(fx, t => { crown.rotation.y = t * 0.6; });
      every(fx, 0.12, () => { const a = rnd(0, TAU); fx.P.emit({ x: Math.cos(a) * 0.25, y: crown.position.y + 0.1, z: Math.sin(a) * 0.25, vy: rnd(0.1, 0.3), life: 1.4, size: rnd(0.025, 0.045), color: '#FFD87A', add: true }); });
    },

    /* ---- lielgabali šauj uz cietokšņa mūri ---- */
    cannons(fx) {
      ground(fx.root, '#7E8456');
      const D = Debris(); fx.parts.push(D);
      const stone = [M('#BFB4A0'), M('#ACA08B')], bricks = [];
      for (let r = 0; r < 4; r++) for (let i = 0; i < 8; i++) {
        const m = mesh(new THREE.BoxGeometry(0.11, 0.09, 0.12), stone[(r + i) % 2], fx.root, -0.42 + i * 0.12 + (r % 2) * 0.03, 0.065 + r * 0.095, -0.55);
        m.userData = { h: 0.09 }; bricks.push(m);
      }
      mesh(new THREE.CylinderGeometry(0.12, 0.13, 0.5, 10), stone[0], fx.root, 0.55, 0.27, -0.55);
      mesh(new THREE.ConeGeometry(0.17, 0.22, 10), M('#A4473A'), fx.root, 0.55, 0.63, -0.55);
      const guns = [];
      [-0.42, 0, 0.42].forEach((x, i) => {
        const g = new THREE.Group(); g.position.set(x, 0.02, 0.45); fx.root.add(g);
        mesh(new THREE.BoxGeometry(0.12, 0.05, 0.2), M('#6B4A2E'), g, 0, 0.07, 0);
        [-1, 1].forEach(s => { const w = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 12).rotateZ(Math.PI / 2), M('#4A3020'), g, s * 0.07, 0.06, 0.02); w.castShadow = false; });
        const barrel = new THREE.Group(); barrel.position.set(0, 0.12, 0); barrel.rotation.x = -0.35; g.add(barrel);
        mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.28, 10).rotateX(Math.PI / 2), M('#2E2E30', { metalness: 0.6, roughness: 0.4 }), barrel, 0, 0, -0.08);
        guns.push({ g, barrel, x });
        soldier(fx.root, x + 0.15, 0.4, '#3A4E7A', { rifle: false, helmet: '#2E2A26' }).lookAt(x, 0.02, -0.5);
      });
      let n = 0;
      every(fx, 1.1, () => {
        const G = guns[n++ % 3], muzzle = v3(G.x, 0.2, 0.28);
        fx.tl(gsap.fromTo(G.g.position, { z: 0.53 }, { z: 0.45, duration: 0.6, ease: 'power2.out' }));
        flashAt(fx, muzzle, 0.6, '#FFC070'); smoke(fx.P, muzzle, 5, { color: '#D8D4CC', alpha: 0.7 });
        const T = v3(rnd(-0.35, 0.4), rnd(0.1, 0.35), -0.5), ball = mesh(new THREE.SphereGeometry(0.025, 8, 6), M('#222'), fx.root); ball.castShadow = false;
        const o = { u: 0 };
        fx.tl(gsap.to(o, { u: 1, duration: 0.55, ease: 'none', onUpdate: () => { ball.position.lerpVectors(muzzle, T, o.u); ball.position.y += Math.sin(Math.PI * o.u) * 0.35; },
          onComplete: () => { fx.root.remove(ball); flashAt(fx, T, 0.7, '#FFB060'); sparks(fx.P, T, 12, '#FFB060', 1.4); dust(fx.P, T, 4, '#B8AE9C');
            bricks.forEach(m => { if (!m.userData.flying && m.position.distanceTo(T) < 0.16) D.add(m, v3(rnd(-0.5, 0.5), rnd(0.4, 1), rnd(0.1, 0.6)), v3(rnd(-6, 6), rnd(-3, 3), rnd(-6, 6))); }); } }));
      });
      flagOn(fx, fx.root, 0.55, 0.74, -0.55, fx.e.id === 'bermontiade-1919' ? LV : [['#FFFFFF', 1], ['#C8202E', 1]], 0.2, 0.1);
    },

    /* ---- kolonijas: kuģis ar Kurzemes karogu kuģo uz palmu salu ---- */
    voyage(fx) {
      water(fx, '#3F8AB0');
      const isl = new THREE.Group(); isl.position.set(0.45, 0, -0.35); fx.root.add(isl);
      mesh(new THREE.SphereGeometry(0.3, 16, 8, 0, TAU, 0, Math.PI / 2).scale(1, 0.32, 1), M('#E3CF98', { flatShading: false }), isl, 0, 0.02, 0);
      [[-0.06, 0.02, -0.2], [0.1, -0.05, 0.25], [0.02, 0.1, 0.05]].forEach(([x, z, lean]) => {
        const p = new THREE.Group(); p.position.set(x, 0.08, z); p.rotation.z = lean; isl.add(p);
        mesh(new THREE.CylinderGeometry(0.01, 0.016, 0.34, 5), M('#7A5A3A'), p, 0, 0.17, 0);
        for (let i = 0; i < 6; i++) { const lf = mesh(new THREE.ConeGeometry(0.03, 0.2, 3).rotateZ(Math.PI / 2).translate(0.1, 0, 0), M('#3E8A3A'), p, 0, 0.34, 0); lf.rotation.set(0, (i / 6) * TAU, -0.45); }
      });
      const ship = new THREE.Group(); fx.root.add(ship); ship.scale.setScalar(0.75);
      hull(ship, 0.9, '#6B4428');
      mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.7, 6), M('#5B3E26'), ship, 0, 0.48, 0);
      const sail = mesh(new THREE.PlaneGeometry(0.4, 0.34, 6, 3), M('#F2ECDD', { side: THREE.DoubleSide, flatShading: false }), ship, 0, 0.5, 0); sail.rotation.y = Math.PI / 2;
      flagOn(fx, ship, 0, 0.84, 0, [['#B3263A', 1], ['#FFFFFF', 1]], 0.16, 0.08, false);
      const path = new THREE.CatmullRomCurve3([v3(-0.75, 0.03, 0.45), v3(-0.3, 0.03, 0.3), v3(0.05, 0.03, 0.05), v3(0.15, 0.03, -0.2)]);
      const st = { u: 0 };
      fx.tl(gsap.to(st, { u: 1, duration: 7, ease: 'power1.inOut', repeat: -1, repeatDelay: 1.2 }));
      tick(fx, t => { const p = path.getPointAt(st.u), d = path.getTangentAt(st.u); ship.position.set(p.x, 0.03 + Math.sin(t * 2) * 0.01, p.z); ship.rotation.set(Math.sin(t * 1.6) * 0.04, Math.atan2(-d.z, d.x), Math.sin(t * 1.3) * 0.05); });
      wake(fx, ship, 0.14, 0.32);
      birds(fx, 4, '#FFFFFF', 0.5, 0.75);
    },

    /* ---- Glika Bībele: spiedne iespiež lapas, tās krājas kaudzē ---- */
    press(fx) {
      ground(fx.root, '#8A7A60');
      const wood = M('#6B4A2E'), dark = M('#4A3020');
      [-0.22, 0.22].forEach(x => mesh(new THREE.BoxGeometry(0.06, 0.9, 0.08), wood, fx.root, x, 0.47, -0.05));
      mesh(new THREE.BoxGeometry(0.56, 0.08, 0.1), wood, fx.root, 0, 0.9, -0.05);
      mesh(new THREE.BoxGeometry(0.5, 0.06, 0.4), wood, fx.root, 0, 0.26, 0);
      mesh(new THREE.BoxGeometry(0.34, 0.03, 0.26), M('#2A2A2A'), fx.root, 0, 0.305, 0);
      const screw = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.4, 8), M('#8A8A88', { metalness: 0.6 }), fx.root, 0, 0.66, -0.02);
      const platen = mesh(new THREE.BoxGeometry(0.36, 0.05, 0.28), dark, fx.root, 0, 0.5, 0);
      const bar = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 6).rotateZ(Math.PI / 2), wood, fx.root, 0.1, 0.72, -0.02);
      const pageTex = textTex(128, 96);
      let stackH = 0;
      const press = () => {
        fx.tl(gsap.timeline()
          .to(platen.position, { y: 0.34, duration: 0.5, ease: 'power2.in' })
          .to(bar.rotation, { y: '+=' + Math.PI / 2, duration: 0.5 }, 0)
          .to(screw.rotation, { y: '+=' + Math.PI, duration: 0.5 }, 0)
          .call(() => {
            dust(fx.P, v3(0, 0.33, 0.12), 3, '#E9DFC8');
            const pg = mesh(new THREE.PlaneGeometry(0.3, 0.22).rotateX(-Math.PI / 2), M('#ffffff', { map: pageTex, side: THREE.DoubleSide }), fx.root, 0, 0.32, 0); pg.castShadow = false;
            const to = v3(0.55, 0.03 + stackH, 0.25); stackH += 0.012;
            const o = { u: 0 }, from = pg.position.clone();
            fx.tl(gsap.to(o, { u: 1, duration: 0.9, ease: 'power2.inOut', onUpdate: () => { pg.position.lerpVectors(from, to, o.u); pg.position.y += Math.sin(Math.PI * o.u) * 0.35; pg.rotation.z = Math.sin(Math.PI * o.u) * 0.6; pg.rotation.y = o.u * 0.3; } }));
          })
          .to(platen.position, { y: 0.5, duration: 0.6, ease: 'power2.out' }, '+=0.15'));
      };
      every(fx, 1.7, () => { if (stackH < 0.22) press(); });
      figure(fx.root, -0.42, 0.18, '#3E3A34', { hat: '#2E2A26' }).lookAt(0, 0.02, 0);
      const book = new THREE.Group(); book.position.set(-0.55, 0.02, -0.35); fx.root.add(book);
      mesh(new THREE.BoxGeometry(0.22, 0.07, 0.3), M('#5A2A22'), book, 0, 0.035, 0);
      mesh(new THREE.BoxGeometry(0.2, 0.06, 0.28), M('#EFE3C4'), book, 0.01, 0.04, 0);
      mesh(new THREE.BoxGeometry(0.06, 0.004, 0.06), M('#C9A045', { metalness: 0.6 }), book, 0, 0.073, 0);
    },

    /* ---- dzimtbūšanas atcelšana: važas pārplīst, putni aizlido ---- */
    chains(fx) {
      ground(fx.root, '#7F8C57');
      const D = Debris(); fx.parts.push(D);
      [-0.5, 0.5].forEach(x => mesh(new THREE.BoxGeometry(0.08, 0.5, 0.08), M('#6B4A2E'), fx.root, x, 0.27, 0));
      const links = [], steel = M('#5E5E62', { metalness: 0.7, roughness: 0.35, flatShading: false });
      for (let i = 0; i < 11; i++) { const l = mesh(new THREE.TorusGeometry(0.035, 0.011, 6, 12), steel, fx.root, -0.44 + i * 0.088, 0.36 - Math.sin((i / 10) * Math.PI) * 0.1, 0); l.rotation.y = i % 2 ? Math.PI / 2 : 0; l.userData.h = 0.06; links.push(l); }
      const man = figure(fx.root, 0, 0.32, '#7A6A50'); man.scale.set(1.2, 0.75, 1.2); man.lookAt(0, 0.02, 2);
      const tl = fx.tl(gsap.timeline({ delay: 1.2 }));
      tl.to(links.map(l => l.position), { y: '-=0.02', duration: 0.08, yoyo: true, repeat: 5 })
        .call(() => {
          const p = v3(0, 0.27, 0); flashAt(fx, p, 1.1, '#FFF2C0'); sparks(fx.P, p, 30, '#FFE6A0', 2);
          links.forEach((l, i) => D.add(l, v3((i - 5) * rnd(0.05, 0.1), rnd(0.5, 0.9), rnd(-0.15, 0.3)), v3(rnd(-8, 8), rnd(-8, 8), rnd(-8, 8))));
        })
        .to(man.scale, { x: 1.2, y: 1.25, z: 1.2, duration: 0.9, ease: 'back.out(2)' }, '+=0.3');
      const b = birds(fx, 7, '#FFFFFF', 0.7, 1.0); b.forEach(o => { o.s.visible = false; });
      tl.call(() => b.forEach(o => { o.s.visible = true; }), null, '-=0.4');
      every(fx, 0.25, t => { if (t > 3) fx.P.emit({ x: rnd(-0.5, 0.5), y: 0.05, z: rnd(-0.3, 0.4), vy: rnd(0.15, 0.3), sway: 0.1, life: 2, size: 0.03, color: '#FFE89A', add: true }); });
    },

    /* ---- dainu skapis: atveras atvilktnes, izlido dainu lapiņas ---- */
    cabinet(fx) {
      ground(fx.root, '#8A7A60');
      const g = new THREE.Group(); g.position.set(0, 0.02, -0.05); fx.root.add(g);
      mesh(new THREE.BoxGeometry(0.72, 0.9, 0.34), M('#5E3E26'), g, 0, 0.45, 0);
      mesh(new THREE.BoxGeometry(0.78, 0.05, 0.38), M('#4A3020'), g, 0, 0.92, 0);
      const drawers = [];
      for (let r = 0; r < 6; r++) for (let c = 0; c < 5; c++) {
        const d = new THREE.Group(); d.position.set(-0.28 + c * 0.14, 0.12 + r * 0.135, 0.12); g.add(d);
        mesh(new THREE.BoxGeometry(0.12, 0.115, 0.1), M((r + c) % 2 ? '#8C6642' : '#7E5A38'), d, 0, 0, 0);
        mesh(new THREE.SphereGeometry(0.009, 6, 4), M('#C9A045', { metalness: 0.6 }), d, 0, 0, 0.055);
        drawers.push(d);
      }
      const card = textTex(64, 40, '#F4ECD8', 'rgba(60,40,25,.8)');
      every(fx, 0.45, () => {
        const d = drawers[Math.floor(Math.random() * drawers.length)];
        fx.tl(gsap.timeline().to(d.position, { z: 0.22, duration: 0.35, ease: 'power2.out' }).to(d.position, { z: 0.12, duration: 0.5, ease: 'power2.inOut' }, '+=0.9'));
        const p = d.position.clone().add(g.position); p.z += 0.1;
        fx.P.emit({ map: card, x: p.x, y: p.y + 0.02, z: p.z + 0.1, vx: rnd(-0.12, 0.12), vy: rnd(0.25, 0.4), vz: rnd(0.05, 0.15), sway: 0.25, drag: 0.4, life: 3.6, size: 0.12, color: '#ffffff', alpha: 1, fadeIn: 0.1 });
      });
      figure(fx.root, 0.55, 0.3, '#3E3A34', { hat: '#2E2A26' }).lookAt(0, 0.02, 0);
    },

    /* ---- 1905: strādnieki soļo ar sarkaniem karogiem, fabrikas skurstenis kūp ---- */
    strike(fx) {
      ground(fx.root, '#8A8670');
      mesh(new THREE.BoxGeometry(0.6, 0.34, 0.3), M('#9C5A44'), fx.root, -0.2, 0.19, -0.55);
      for (let i = 0; i < 5; i++) mesh(new THREE.BoxGeometry(0.07, 0.1, 0.01), M('#E6C878', { emissive: lin('#6A5020') }), fx.root, -0.45 + i * 0.12, 0.22, -0.395);
      const chim = mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.8, 8), M('#8C4E3A'), fx.root, 0.25, 0.42, -0.55);
      every(fx, 0.18, () => fx.P.emit({ x: 0.25, y: 0.84, z: -0.55, vx: 0.06, vy: 0.22, drag: 0.3, life: 3, size: 0.1, grow: 3, color: '#5E5A56', alpha: 0.55, fadeIn: 0.15 }));
      const curve = new THREE.CatmullRomCurve3(Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * TAU; return v3(Math.cos(a) * 0.6, 0, Math.sin(a) * 0.32 + 0.15); }), true);
      const walkers = [];
      for (let i = 0; i < 12; i++) {
        const f = figure(fx.root, 0, 0, ['#3E3A34', '#4A4038', '#2F2F33'][i % 3], { hat: '#2A2622' });
        if (i % 4 === 0) { const fl = flagOn(fx, f, 0.06, 0.1, 0, [['#B3263A', 1]], 0.16, 0.1); fl.g.scale.setScalar(1.1); }
        walkers.push(f);
      }
      const st = { s: 0 }; fx.tl(gsap.to(st, { s: 1, duration: 1.5 }));
      let u = 0;
      tick(fx, (t, dt) => { u = (u + dt * 0.035 * st.s) % 1;
        walkers.forEach((f, i) => { const k = (u + i / 12) % 1, p = curve.getPointAt(k), d = curve.getTangentAt(k); f.position.set(p.x, 0.02 + Math.abs(Math.sin(t * 7 + i)) * 0.012, p.z); f.rotation.y = Math.atan2(d.x, d.z); }); });
    },

    /* ---- Tukuma sacelšanās: muiža aizdegas, jumts iebrūk ---- */
    manorFire(fx) {
      ground(fx.root, '#7E8456');
      const g = new THREE.Group(); g.position.set(0, 0.02, -0.1); fx.root.add(g);
      mesh(new THREE.BoxGeometry(0.9, 0.32, 0.36), M('#EDE6D6'), g, 0, 0.16, 0);
      for (let i = 0; i < 4; i++) mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 8), M('#F6F2EA', { flatShading: false }), g, -0.12 + i * 0.08, 0.15, 0.21);
      mesh(new THREE.CylinderGeometry(0.001, 0.2, 0.12, 3).rotateX(Math.PI / 2).rotateZ(Math.PI).scale(1.2, 1, 0.3), M('#F6F2EA'), g, 0, 0.36, 0.2);
      const roof = mesh(new THREE.CylinderGeometry(0.001, 0.6, 0.22, 4, 1).rotateY(Math.PI / 4).scale(1.1, 1, 0.48), M('#5E5048'), g, 0, 0.43, 0);
      for (let i = 0; i < 7; i++) mesh(new THREE.BoxGeometry(0.06, 0.1, 0.01), M('#2E3A44'), g, -0.36 + i * 0.12, 0.18, 0.182);
      const fires = [], burnt = M('#3A3530');
      [[-0.3, 0.42], [0.25, 0.4], [0, 0.5], [-0.38, 0.2], [0.36, 0.2]].forEach(([x, y], i) =>
        fx.tl(gsap.delayedCall(1 + i * 0.7, () => { fires.push(v3(x, y, -0.1)); flashAt(fx, v3(x, y, -0.05), 0.5, '#FFB060'); })));
      fx.tl(gsap.delayedCall(5, () => { roof.material = burnt; fx.tl(gsap.to(roof.position, { y: 0.26, duration: 0.6, ease: 'power3.in', onComplete: () => { sparks(fx.P, v3(0, 0.35, -0.1), 40, '#FFB060', 1.6); dust(fx.P, v3(0, 0.3, -0.1), 10, '#6E655C'); } })); fx.tl(gsap.to(roof.rotation, { z: 0.15, duration: 0.6 })); }));
      every(fx, 0.06, () => fires.forEach(p => {
        fx.P.emit({ x: p.x + rnd(-0.05, 0.05), y: p.y, z: p.z + rnd(-0.05, 0.05), vy: rnd(0.35, 0.65), life: rnd(0.4, 0.65), size: rnd(0.12, 0.18), grow: -0.6, color: Math.random() < 0.5 ? '#FF8A2A' : '#FFD06A', add: true });
        if (Math.random() < 0.3) fx.P.emit({ x: p.x, y: p.y + 0.15, z: p.z, vx: rnd(0, 0.08), vy: rnd(0.25, 0.4), drag: 0.3, life: 3, size: 0.14, grow: 3, color: '#3E3A36', alpha: 0.55, fadeIn: 0.2 });
      }));
      [[-0.6, 0.45], [0.62, 0.4], [0.5, 0.6]].forEach(([x, z]) => figure(fx.root, x, z, '#4A4038', { hat: '#2A2622' }).lookAt(0, 0.02, 0));
    },

    /* ---- Ziemassvētku kaujas: sniegotas tranšejas, raķetes, tāli zibšņi ---- */
    trenches(fx) {
      ground(fx.root, '#E8ECEE');
      const dirt = M('#6E5A44'), bag = M('#9C8E70');
      const zig = [[-0.8, 0.1], [-0.45, 0.25], [-0.15, 0.05], [0.2, 0.22], [0.5, 0.02], [0.8, 0.18]];
      for (let i = 0; i < zig.length - 1; i++) {
        const [x1, z1] = zig[i], [x2, z2] = zig[i + 1], len = Math.hypot(x2 - x1, z2 - z1), a = Math.atan2(z2 - z1, x2 - x1);
        const t = mesh(new THREE.BoxGeometry(len + 0.06, 0.03, 0.12), dirt, fx.root, (x1 + x2) / 2, 0.025, (z1 + z2) / 2); t.rotation.y = -a;
        for (let k = 0; k < 4; k++) { const s = mesh(new THREE.CapsuleGeometry ? new THREE.CapsuleGeometry(0.025, 0.05, 2, 6).rotateZ(Math.PI / 2) : new THREE.BoxGeometry(0.08, 0.04, 0.05), bag, fx.root, x1 + (x2 - x1) * (k + 0.5) / 4, 0.05, z1 + (z2 - z1) * (k + 0.5) / 4 - 0.08); s.rotation.y = -a; }
      }
      for (let i = 0; i < 7; i++) { const x = -0.7 + i * 0.23; mesh(new THREE.BoxGeometry(0.015, 0.14, 0.015), M('#4A3E30'), fx.root, x, 0.07, -0.25); }
      mesh(new THREE.BoxGeometry(1.4, 0.004, 0.004), M('#444'), fx.root, 0, 0.12, -0.25); mesh(new THREE.BoxGeometry(1.4, 0.004, 0.004), M('#444'), fx.root, 0, 0.07, -0.25);
      [[-0.45, 0.25], [-0.15, 0.08], [0.2, 0.25], [0.5, 0.05]].forEach(([x, z]) => soldier(fx.root, x, z + 0.02, '#5A6248', { helmet: '#4E5A3E' }).lookAt(x, 0.02, -3));
      every(fx, 1.6, () => {
        const fl = glowSprite('#FFF4D0', 0.12), x0 = rnd(-0.5, 0.5); fl.position.set(x0, 0.2, -0.4); fx.root.add(fl);
        const pt = new THREE.PointLight(0xfff0d0, 0, 0.9); fl.add(pt);
        fx.tl(gsap.timeline({ onComplete: () => fx.root.remove(fl) }).to(fl.position, { y: 1.1, x: x0 + 0.1, duration: 1.2, ease: 'power2.out' }).to(pt, { intensity: 0.35, duration: 0.3 }, 0.3)
          .to(fl.position, { y: 0.5, x: x0 + 0.3, duration: 3, ease: 'none' }).to(fl.material, { opacity: 0, duration: 0.8 }, '-=0.8'));
      });
      every(fx, 0.7, () => { const p = v3(rnd(-0.9, 0.9), 0.08, -0.85); flashAt(fx, p, rnd(0.2, 0.4), '#FF9A50'); });
      snow(fx, 0.03);
    },

    /* ---- Cēsu kaujas: bruņuvilciens brauc pa sliedēm un šauj ---- */
    armoredTrain(fx) {
      ground(fx.root, '#7E8456');
      for (const z of [-0.035, 0.035]) mesh(new THREE.BoxGeometry(1.8, 0.012, 0.012), M('#555'), fx.root, 0, 0.04, z).castShadow = false;
      for (let i = 0; i < 26; i++) mesh(new THREE.BoxGeometry(0.025, 0.01, 0.12), M('#5A4636'), fx.root, -0.88 + i * 0.07, 0.03, 0).castShadow = false;
      const train = new THREE.Group(); fx.root.add(train);
      const armor = M('#5C6650', { metalness: 0.3 }), dark = M('#2E322C');
      mesh(new THREE.BoxGeometry(0.34, 0.14, 0.13), armor, train, 0.2, 0.13, 0);
      mesh(new THREE.BoxGeometry(0.12, 0.08, 0.12), armor, train, 0.08, 0.24, 0);
      mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.06, 6), dark, train, 0.32, 0.23, 0);
      mesh(new THREE.BoxGeometry(0.36, 0.13, 0.13), armor, train, -0.2, 0.125, 0);
      const tur = new THREE.Group(); tur.position.set(-0.2, 0.22, 0); train.add(tur);
      mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.06, 10), armor, tur);
      const gun = mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.2, 6).rotateZ(Math.PI / 2).translate(0.1, 0, 0), dark, tur);
      for (let i = 0; i < 6; i++) mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.14, 10).rotateX(Math.PI / 2), dark, train, -0.33 + i * 0.13, 0.05, 0);
      flagOn(fx, train, -0.36, 0.19, 0, [['#9E3039', 2], ['#FFFFFF', 1], ['#9E3039', 2]], 0.12, 0.06);
      const st = { x: -0.5 };
      fx.tl(gsap.to(st, { x: 0.5, duration: 4, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
      tick(fx, t => { train.position.x = st.x; tur.rotation.y = Math.sin(t * 0.7) * 0.5 + 0.6; });
      const tmp = v3(0, 0, 0);
      every(fx, 1.4, () => {
        gun.localToWorld(tmp.set(0.2, 0, 0)); fx.root.worldToLocal(tmp);
        flashAt(fx, tmp, 0.5, '#FFC070'); smoke(fx.P, tmp, 3, { color: '#CFCAC0', alpha: 0.6 });
        const T = v3(rnd(-0.7, 0.7), 0.04, rnd(-0.75, -0.4));
        fx.tl(gsap.delayedCall(0.4, () => { flashAt(fx, T, 0.6, '#FFB060'); dust(fx.P, T, 7, '#8A7A60'); sparks(fx.P, T, 8, '#FFB060', 1.2); }));
      });
      every(fx, 0.2, () => { const p = v3(train.position.x + 0.32, 0.27, 0); fx.P.emit({ x: p.x, y: p.y, z: 0, vy: 0.2, drag: 0.4, life: 2, size: 0.07, grow: 3, color: '#4E4A46', alpha: 0.6, fadeIn: 0.1 }); });
    },

    /* ---- karavīru kolonna soļo (Latgales atbrīvošana – sniegā) ---- */
    march(fx) {
      const winter = fx.e.id === 'latgale-1920';
      ground(fx.root, winter ? '#E8ECEE' : '#7F8C57');
      const road = mesh(new THREE.PlaneGeometry(1.9, 0.26).rotateX(-Math.PI / 2), M(winter ? '#C9CDD0' : '#9C9078', { flatShading: false }), fx.root, 0, 0.025, 0.1); road.castShadow = false;
      const col = new THREE.Group(); fx.root.add(col);
      const men = [];
      for (let r = 0; r < 5; r++) for (let c = 0; c < 2; c++) { const s = soldier(col, -r * 0.16, c * 0.12 - 0.06, winter ? '#6E6A5A' : '#5A6248', { helmet: winter ? '#5A5A50' : '#4E5A3E' }); s.rotation.y = Math.PI / 2; men.push(s); }
      flagOn(fx, col, 0.14, 0.02, 0, LV, 0.22, 0.11);
      const st = { x: -0.9 };
      fx.tl(gsap.fromTo(st, { x: -0.6 }, { x: 1.2, duration: 9, ease: 'none', repeat: -1 }));
      tick(fx, t => { col.position.set(st.x, 0, 0.1); men.forEach((m, i) => { m.position.y = 0.02 + Math.abs(Math.sin(t * 6 + (i % 2) * Math.PI)) * 0.014; });
        const vis = st.x < 1.05; col.visible = vis; });
      if (winter) {
        snow(fx, 0.035);
        every(fx, 0.5, () => { const m = men[Math.floor(Math.random() * men.length)], p = v3(0, 0, 0); m.getWorldPosition(p); fx.root.worldToLocal(p); fx.P.emit({ x: p.x + 0.04, y: 0.3, z: p.z, vx: 0.06, vy: 0.03, life: 1, size: 0.04, grow: 2, color: '#FFFFFF', alpha: 0.5 }); });
        for (let i = 0; i < 6; i++) { const a = rnd(0, TAU), r = rnd(0.5, 0.85); const t = new THREE.Group(); t.position.set(Math.cos(a) * r, 0.02, Math.sin(a) * r * 0.7 - 0.2); fx.root.add(t);
          mesh(new THREE.ConeGeometry(0.08, 0.26, 6), M('#2F4A36'), t, 0, 0.15, 0); mesh(new THREE.ConeGeometry(0.06, 0.08, 6), M('#F4F6F8'), t, 0, 0.27, 0); }
      } else {
        house(fx.root, 0.15, -0.45, 0.5, 0.25, 0.26, '#E6DFCF', '#7A3A30');
        flagOn(fx, fx.root, 0.15, 0.45, -0.45, LV, 0.2, 0.1);
      }
    },

    /* ---- tanki brauc pāri laukam ---- */
    tanks(fx) {
      ground(fx.root, '#7A7E56');
      const olive = M(fx.e.id === 'okupacija-1940' ? '#5E6448' : '#4E5642', { metalness: 0.2 }), track = M('#2E2E2C');
      function tank(z, dir, delay) {
        const g = new THREE.Group(); fx.root.add(g);
        mesh(new THREE.BoxGeometry(0.36, 0.08, 0.2), olive, g, 0, 0.1, 0);
        [-0.095, 0.095].forEach(s => mesh(new THREE.BoxGeometry(0.4, 0.07, 0.05), track, g, 0, 0.055, s));
        const tur = new THREE.Group(); tur.position.y = 0.17; g.add(tur);
        mesh(new THREE.CylinderGeometry(0.07, 0.085, 0.07, 10), olive, tur);
        const barrel = mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.24, 6).rotateZ(Math.PI / 2).translate(0.15, 0, 0), track, tur);
        g.rotation.y = dir > 0 ? 0 : Math.PI;
        return { g, tur, barrel, z, dir, x: -1 * dir, delay };
      }
      const T = [tank(0.15, 1, 0), tank(-0.25, 1, 2.5)];
      if (fx.e.id === 'okupacija-1940') T.forEach(o => mesh(new THREE.CircleGeometry(0.03, 5).rotateY(Math.PI / 2), B('#C8202E'), o.tur, 0, 0, 0.0).position.set(0, 0.0, 0.088));
      tick(fx, (t, dt) => T.forEach(o => {
        if (t < o.delay) { o.g.visible = false; return; }
        o.g.visible = true; o.x += dt * 0.18 * o.dir; if (o.x > 1.1) o.x = -1.1;
        o.g.position.set(o.x, 0.005 + Math.sin(t * 20) * 0.002, o.z); o.tur.rotation.y = Math.sin(t * 0.5 + o.z * 5) * 0.6;
        if (Math.random() < dt * 8) dust(fx.P, v3(o.x - 0.2, 0.04, o.z), 1, '#A0927A');
      }));
      const tmp = v3(0, 0, 0);
      every(fx, 1.3, () => { const o = T[Math.floor(Math.random() * 2)]; if (!o.g.visible) return;
        o.barrel.localToWorld(tmp.set(0.27, 0, 0)); fx.root.worldToLocal(tmp); flashAt(fx, tmp, 0.55, '#FFC070'); smoke(fx.P, tmp, 3, { color: '#BDB8AE', alpha: 0.6 });
        if (fx.e.id === 'kurzeme-1944') { const p = v3(rnd(-0.8, 0.8), 0.05, rnd(-0.8, -0.4)); fx.tl(gsap.delayedCall(0.35, () => { flashAt(fx, p, 0.7, '#FFB060'); dust(fx.P, p, 8, '#6E6050'); })); } });
      for (let i = 0; i < 5; i++) { const a = rnd(0, TAU); mesh(new THREE.ConeGeometry(0.07, 0.22, 6), M('#2F5534'), fx.root, Math.cos(a) * 0.8, 0.13, Math.sin(a) * 0.5 - 0.3); }
    },

    /* ---- deportācijas: slēgti vagoni lēni aizbrauc miglā ---- */
    wagons(fx) {
      const winter = fx.e.id === 'deportacijas-1949';
      ground(fx.root, winter ? '#DDE2E4' : '#6E7A54');
      const dir = v3(1, 0, -0.55).normalize(), ang = Math.atan2(-dir.z, dir.x);
      for (let i = -12; i <= 12; i++) { const p = dir.clone().multiplyScalar(i * 0.075); const s = mesh(new THREE.BoxGeometry(0.025, 0.01, 0.12), M('#4A3E34'), fx.root, p.x, 0.03, p.z + 0.05); s.rotation.y = ang; s.castShadow = false; }
      [-0.035, 0.035].forEach(o => { const r = mesh(new THREE.BoxGeometry(1.9, 0.01, 0.01), M('#555'), fx.root, 0, 0.04, 0.05 + o); r.rotation.y = ang; r.castShadow = false; });
      const train = new THREE.Group(); train.rotation.y = ang; fx.root.add(train);
      const loco = new THREE.Group(); loco.position.x = 0.34; train.add(loco);
      mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.2, 10).rotateZ(Math.PI / 2), M('#222'), loco, 0.03, 0.11, 0);
      mesh(new THREE.BoxGeometry(0.09, 0.12, 0.1), M('#2A2A2A'), loco, -0.08, 0.13, 0);
      const chim = mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.06, 6), M('#222'), loco, 0.1, 0.18, 0);
      for (let i = 0; i < 4; i++) { const w = new THREE.Group(); w.position.x = 0.12 - i * 0.24; train.add(w);
        mesh(new THREE.BoxGeometry(0.21, 0.13, 0.1), M('#5A3A2A'), w, 0, 0.12, 0); mesh(new THREE.BoxGeometry(0.22, 0.02, 0.11), M('#3A2A20'), w, 0, 0.195, 0);
        mesh(new THREE.BoxGeometry(0.03, 0.02, 0.002), M('#1A1A1A'), w, 0.06, 0.16, 0.051); }
      const st = { s: -0.5 };
      fx.tl(gsap.fromTo(st, { s: -0.6 }, { s: 1.3, duration: 14, ease: 'none', repeat: -1 }));
      const mats = []; train.traverse(o => { if (o.material) { o.material = o.material.clone(); o.material.transparent = true; mats.push(o.material); } });
      tick(fx, () => { const p = dir.clone().multiplyScalar(st.s); train.position.set(p.x, 0, p.z + 0.05); const a = Math.max(0, Math.min(1, (1.25 - st.s) / 0.35)) * Math.min(1, (st.s + 0.6) / 0.2); mats.forEach(m => { m.opacity = a; }); });
      const tmp = v3(0, 0, 0);
      every(fx, 0.22, () => { chim.getWorldPosition(tmp); fx.root.worldToLocal(tmp); fx.P.emit({ x: tmp.x, y: tmp.y + 0.03, z: tmp.z, vx: -0.05, vy: 0.18, drag: 0.4, life: 2.4, size: 0.08, grow: 3, color: '#8E8C88', alpha: 0.5, fadeIn: 0.1 }); });
      const w = figure(fx.root, 0.45, 0.42, '#3A3A3E', { hat: '#2A2622' }); w.lookAt(0, 0.02, 0);
      const c = new THREE.Group(); c.position.set(0.58, 0.02, 0.5); fx.root.add(c);
      mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.12, 10), M('#F1E8D4', { flatShading: false }), c, 0, 0.06, 0);
      const fl = glowSprite('#FFAA40', 0.2, 0.8); fl.position.y = 0.15; c.add(fl);
      tick(fx, t => { fl.material.opacity = 0.65 + Math.sin(t * 13) * 0.15; });
      if (winter) snow(fx, 0.03);
      every(fx, 0.5, () => fx.P.emit({ x: rnd(0.3, 0.9), y: rnd(0.05, 0.2), z: rnd(-0.6, -0.2), vx: -0.02, life: 4, size: 0.4, grow: 1, color: winter ? '#F2F4F6' : '#D8DCD6', alpha: 0.35, fadeIn: 0.3 }));
    },

    /* ---- Tautas fronte: liels pūlis ar karodziņiem ---- */
    crowdFlags(fx) {
      ground(fx.root, '#8A8E70');
      mesh(new THREE.BoxGeometry(0.5, 0.1, 0.26), M('#6B4A2E'), fx.root, 0, 0.07, -0.5);
      const sp = figure(fx.root, 0, -0.5, '#3A3A3E'); sp.position.y = 0.12; sp.lookAt(0, 0.12, 2);
      flagOn(fx, fx.root, 0.3, 0.12, -0.55, LV, 0.3, 0.15);
      const tex = stripes(LV, 32, 16), crowd = [];
      for (let i = 0; i < 22; i++) {
        const a = Math.PI * 0.1 + (i / 21) * Math.PI * 0.8, r = 0.38 + (i % 3) * 0.14 + rnd(-0.03, 0.03);
        const f = figure(fx.root, Math.cos(a) * r, -0.45 + Math.sin(a) * r, ['#3E4A5A', '#6A4A3A', '#2F3E34', '#5A5A60', '#7A2E36', '#4A5A6E'][i % 6]);
        f.lookAt(0, 0.02, -0.5);
        if (i % 2 === 0) { const st = new THREE.Group(); st.position.set(0.05, 0.3, 0); f.add(st); mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.14, 4), M('#ddd'), st, 0, 0.07, 0);
          const fl = mesh(new THREE.PlaneGeometry(0.08, 0.04), M('#fff', { map: tex, side: THREE.DoubleSide }), st, 0.04, 0.12, 0); fl.castShadow = false; crowd.push({ f, st, i }); }
        else crowd.push({ f, i });
        pop(fx, f, 0.2 + i * 0.05);
      }
      tick(fx, t => crowd.forEach(o => { o.f.position.y = 0.02 + Math.max(0, Math.sin(t * 3 + o.i)) * 0.012; if (o.st) o.st.rotation.z = Math.sin(t * 5 + o.i) * 0.35; }));
    },

    /* ---- Baltijas ceļš: cilvēku ķēde sadodas rokās gar ceļu, svecītes ---- */
    chain(fx) {
      ground(fx.root, '#7F8C57');
      const road = mesh(new THREE.PlaneGeometry(2.0, 0.22).rotateX(-Math.PI / 2), M('#8E8A80', { flatShading: false }), fx.root, 0, 0.024, 0); road.rotation.y = 0.35; road.castShadow = false;
      const dir = v3(Math.cos(0.35), 0, -Math.sin(0.35)), side = v3(Math.sin(0.35), 0, Math.cos(0.35)).multiplyScalar(0.16);
      const cols = ['#3E4A5A', '#6A4A3A', '#2F3E34', '#5A5A60', '#7A2E36', '#4A5A6E', '#B07A3A'];
      const n = 15, people = [];
      for (let i = 0; i < n; i++) {
        const p = dir.clone().multiplyScalar(-0.84 + i * 0.12).add(side);
        const f = figure(fx.root, p.x, p.z, cols[i % cols.length]); f.lookAt(p.x + side.x * 5, 0.02, p.z + side.z * 5);
        f.scale.setScalar(0.001); people.push(f);
        fx.tl(gsap.to(f.scale, { x: 1, y: 1, z: 1, duration: 0.4, delay: 0.3 + i * 0.16, ease: 'back.out(2)' }));
        if (i > 0) {
          const q = dir.clone().multiplyScalar(-0.84 + (i - 0.5) * 0.12).add(side);
          const arm = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.11, 4).rotateZ(Math.PI / 2), M('#E5BE98'), fx.root, q.x, 0.2, q.z); arm.rotation.y = 0.35; arm.scale.setScalar(0.001);
          fx.tl(gsap.to(arm.scale, { x: 1, y: 1, z: 1, duration: 0.3, delay: 0.5 + i * 0.16 }));
        }
        if (i % 2 === 0) { const c = glowSprite('#FFB050', 0.12, 0); c.position.set(p.x + side.x * 0.4, 0.06, p.z + side.z * 0.4); fx.root.add(c); fx.tl(gsap.to(c.material, { opacity: 0.9, duration: 0.5, delay: 3 + i * 0.1 })); }
      }
      const ends = [dir.clone().multiplyScalar(-0.95).add(side), dir.clone().multiplyScalar(0).add(side).add(v3(0, 0, -0.12)), dir.clone().multiplyScalar(0.95).add(side)];
      flagOn(fx, fx.root, ends[0].x, 0.02, ends[0].z, [['#0072CE', 1], ['#000000', 1], ['#FFFFFF', 1]], 0.2, 0.12);
      flagOn(fx, fx.root, ends[1].x, 0.02, ends[1].z, LV, 0.2, 0.12);
      flagOn(fx, fx.root, ends[2].x, 0.02, ends[2].z, [['#FDB913', 1], ['#006A44', 1], ['#C1272D', 1]], 0.2, 0.12);
    },

    /* ---- neatkarības deklarācija: deputāti balso, tablo skaita līdz 138 ---- */
    vote(fx) {
      ground(fx.root, '#9C9284');
      const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
      const tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding;
      const draw = (n) => { const g = cv.getContext('2d'); g.fillStyle = '#16201A'; g.fillRect(0, 0, 256, 128); g.fillStyle = n >= 138 ? '#7CE08A' : '#E8E4D8'; g.font = 'bold 72px sans-serif'; g.textAlign = 'center'; g.fillText(String(n), 128, 92); tex.needsUpdate = true; };
      draw(0);
      const board = mesh(new THREE.PlaneGeometry(0.5, 0.25), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), fx.root, 0, 0.72, -0.6); board.castShadow = false;
      mesh(new THREE.BoxGeometry(0.56, 0.31, 0.03), M('#3A332C'), fx.root, 0, 0.72, -0.62);
      [-0.24, 0.24].forEach(x => mesh(new THREE.BoxGeometry(0.03, 0.6, 0.03), M('#3A332C'), fx.root, x, 0.3, -0.62));
      const arms = [];
      for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) {
        const a = Math.PI * 0.2 + (i / 6) * Math.PI * 0.6, rad = 0.45 + r * 0.17, x = Math.cos(a) * rad, z = Math.sin(a) * rad - 0.25;
        mesh(new THREE.BoxGeometry(0.1, 0.08, 0.06), M('#6B4A2E'), fx.root, x, 0.06, z - 0.07).lookAt(0, 0.06, -0.6);
        const f = figure(fx.root, x, z, ['#2F2F33', '#3E4A5A', '#4A4038'][(r + i) % 3]); f.lookAt(0, 0.02, -0.6);
        const arm = new THREE.Group(); arm.position.set(0.05, 0.24, 0); f.add(arm);
        mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.12, 4).translate(0, 0.06, 0), M('#E5BE98'), arm); arm.rotation.z = -2.6; arms.push(arm);
      }
      const st = { n: 0 };
      const tl = fx.tl(gsap.timeline({ delay: 1 }));
      arms.forEach((a, i) => tl.to(a.rotation, { z: -0.2, duration: 0.4, ease: 'back.out(2)' }, i * 0.08));
      tl.to(st, { n: 138, duration: arms.length * 0.08 + 0.6, ease: 'power1.out', onUpdate: () => draw(Math.round(st.n)), onComplete: () => { sparks(fx.P, v3(0, 0.72, -0.55), 30, '#9CF0A8', 1.4); } }, 0);
      flagOn(fx, fx.root, 0.42, 0.02, -0.62, LV, 0.26, 0.13);
    },

    /* ---- ES un NATO: zvaigžņu aplis sakārtojas, vidū Latvijas karogs ---- */
    stars(fx) {
      ground(fx.root, '#7F8C57');
      mesh(new THREE.CylinderGeometry(0.55, 0.58, 0.05, 40), M('#2B4C9B', { flatShading: false, roughness: 0.5 }), fx.root, 0, 0.045, 0);
      const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.022 : 0.055, a = Math.PI / 2 + (i / 10) * TAU; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
      const starGeo = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false }).translate(0, 0, -0.006);
      const gold = M('#F2C230', { metalness: 0.5, roughness: 0.3, emissive: lin('#5A4000') });
      const ring = new THREE.Group(); ring.position.y = 0.75; fx.root.add(ring);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU, st = mesh(starGeo, gold, ring); st.castShadow = false;
        const to = v3(Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0);
        st.position.set(rnd(-1.2, 1.2), rnd(-0.8, 0.6), rnd(-0.5, 0.8)); st.rotation.set(rnd(0, 6), rnd(0, 6), rnd(0, 6));
        fx.tl(gsap.to(st.position, { x: to.x, y: to.y, z: to.z, duration: 1.8, delay: 0.4 + i * 0.08, ease: 'power3.inOut' }));
        fx.tl(gsap.to(st.rotation, { x: 0, y: 0, z: 0, duration: 1.8, delay: 0.4 + i * 0.08, ease: 'power3.inOut' }));
      }
      const nato = new THREE.Shape(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 0.04 : 0.16, a = (i / 8) * TAU; i ? nato.lineTo(Math.cos(a) * r, Math.sin(a) * r) : nato.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
      const compass = mesh(new THREE.ExtrudeGeometry(nato, { depth: 0.015, bevelEnabled: false }).rotateX(-Math.PI / 2), M('#F4F6FA', { roughness: 0.4 }), fx.root, 0, 0.08, 0); compass.castShadow = false;
      flagOn(fx, fx.root, 0, 0.07, 0, LV, 0.3, 0.15);
      tick(fx, t => { ring.rotation.z = t * 0.15; ring.rotation.y = Math.sin(t * 0.4) * 0.25; compass.rotation.y = -t * 0.2; });
      every(fx, 0.1, t => { if (t < 2.5) return; const a = rnd(0, TAU); fx.P.emit({ x: Math.cos(a) * 0.4, y: 0.75 + Math.sin(a) * 0.4, z: 0, vy: 0.05, life: 1, size: 0.04, color: '#FFE070', add: true }); });
    },

    /* ---- Abora: dzintara gabaliņi paceļas un savienojas kaklarotā ---- */
    amber(fx) {
      ground(fx.root, '#D9C79A');
      water(fx, '#4E86A8', 0.95, 0.5, -0.5);
      const pts = []; for (let i = 0; i <= 8; i++) { const k = i / 8; pts.push(new THREE.Vector2(0.06 + Math.sin(k * Math.PI) * 0.07, k * 0.22)); }
      mesh(new THREE.LatheGeometry(pts, 14), M('#9A6A44', { flatShading: false }), fx.root, -0.5, 0.02, 0.2);
      const amberM = new THREE.MeshStandardMaterial({ color: lin('#E8902A'), emissive: lin('#7A3A00'), roughness: 0.25, transparent: true, opacity: 0.92, flatShading: true });
      const beads = [], ring = new THREE.Group(); ring.position.set(0.1, 0.55, 0); fx.root.add(ring);
      for (let i = 0; i < 14; i++) {
        const b = mesh(new THREE.IcosahedronGeometry(rnd(0.03, 0.045), 0), amberM, fx.root, rnd(-0.6, 0.7), 0.03, rnd(-0.3, 0.6));
        const a = (i / 14) * TAU, to = v3(0.1 + Math.cos(a) * 0.3, 0.55 + Math.sin(a) * 0.1, Math.sin(a) * 0.3);
        fx.tl(gsap.to(b.position, { x: to.x, y: to.y, z: to.z, duration: 2, delay: 0.5 + i * 0.12, ease: 'power2.inOut' }));
        beads.push({ b, a });
      }
      const cord = mesh(new THREE.TorusGeometry(0.3, 0.004, 4, 48).rotateX(Math.PI / 2), M('#5A3A20'), ring); cord.scale.setScalar(0.001);
      fx.tl(gsap.to(cord.scale, { x: 1, y: 1, z: 1, duration: 0.8, delay: 2.6 }));
      tick(fx, t => { if (t < 3) return; const r = (t - 3) * 0.5; beads.forEach(o => { const a = o.a + r; o.b.position.set(0.1 + Math.cos(a) * 0.3, 0.55 + Math.sin(t * 1.5) * 0.03, Math.sin(a) * 0.3); o.b.rotation.y = t + o.a; }); });
      every(fx, 0.12, t => { if (t < 2) return; const a = rnd(0, TAU); fx.P.emit({ x: 0.1 + Math.cos(a) * 0.3, y: 0.55, z: Math.sin(a) * 0.3, vy: 0.12, life: 1, size: 0.035, color: '#FFC060', add: true }); });
      figure(fx.root, -0.62, 0.45, '#8A6A44').lookAt(0, 0.02, 0);
    },

    /* ---- Ērģemes kauja: divi bruņinieki zirgos auļo viens pret otru ---- */
    joust(fx) {
      ground(fx.root, '#8A8F5A');
      mesh(new THREE.BoxGeometry(1.6, 0.04, 0.02), M('#7A5232'), fx.root, 0, 0.14, 0);
      for (let i = 0; i < 6; i++) mesh(new THREE.BoxGeometry(0.025, 0.14, 0.025), M('#6B4A2E'), fx.root, -0.75 + i * 0.3, 0.07, 0);
      function knight(col, z) {
        const h = horse(fx.root, col.horse); const r = new THREE.Group(); r.position.y = 0.33; h.g.add(r);
        mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.14, 8), M('#B8BCC2', { metalness: 0.7, roughness: 0.3 }), r, 0, 0.08, 0);
        mesh(new THREE.SphereGeometry(0.035, 8, 6), M('#B8BCC2', { metalness: 0.7, roughness: 0.3 }), r, 0, 0.18, 0);
        const lance = mesh(new THREE.ConeGeometry(0.012, 0.6, 6).rotateZ(-Math.PI / 2).translate(0.25, 0, 0), M(col.lance), r, 0, 0.08, 0.06);
        const sh = mesh(new THREE.BoxGeometry(0.02, 0.1, 0.08), M(col.shield), r, 0.02, 0.06, -0.06);
        const cloth = mesh(new THREE.BoxGeometry(0.3, 0.06, 0.13), M(col.shield), h.g, 0, 0.24, 0);
        return { h, z, lance, sh, cloth };
      }
      const A = knight({ horse: '#4A3424', lance: '#E7E2D4', shield: '#F2F0EA' }, 0.1), Bk = knight({ horse: '#D8D0C0', lance: '#C9A045', shield: '#B3263A' }, -0.1);
      const st = { u: 0 };
      fx.tl(gsap.to(st, { u: 1, duration: 3, ease: 'none', repeat: -1, repeatDelay: 0.8 }));
      let hit = false;
      tick(fx, t => {
        const x = -0.85 + st.u * 1.7;
        A.h.g.position.set(x, 0.0 + Math.abs(Math.sin(t * 14)) * 0.02, A.z); A.h.g.rotation.y = 0;
        Bk.h.g.position.set(-x, 0.0 + Math.abs(Math.sin(t * 14 + 1)) * 0.02, Bk.z); Bk.h.g.rotation.y = Math.PI;
        gallop(A.h, t); gallop(Bk.h, t + 0.3);
        if (st.u > 0.43 && st.u < 0.47 && !hit) { hit = true; const p = v3(0, 0.42, 0); flashAt(fx, p, 0.9); sparks(fx.P, p, 26, '#FFD27A', 2.2);
          for (let i = 0; i < 10; i++) fx.P.emit({ x: 0, y: 0.42, z: 0, vx: rnd(-0.8, 0.8), vy: rnd(0.3, 1.0), vz: rnd(-0.5, 0.5), g: -3, life: 1, size: 0.035, color: '#C9A87A', floor: 0.03 }); }
        if (st.u < 0.1) hit = false;
        if (Math.random() < 0.3) dust(fx.P, v3(x - 0.15, 0.03, A.z + 0.05), 1, '#B9A98A');
      });
      flagOn(fx, fx.root, -0.85, 0.02, -0.35, [['#FFFFFF', 2], ['#1A1A1A', 1], ['#FFFFFF', 2]], 0.18, 0.1);
      flagOn(fx, fx.root, 0.85, 0.02, -0.35, [['#B3263A', 1]], 0.18, 0.1);
    },

    /* ---- Ainažu jūrskola: bāka ar griežamu staru, garām kuģo burinieks ---- */
    lighthouse(fx) {
      ground(fx.root, '#D9C79A');
      water(fx, '#4E86A8', 0.95, 0.5, -0.5);
      const g = new THREE.Group(); g.position.set(-0.35, 0.02, 0.1); fx.root.add(g);
      for (let i = 0; i < 6; i++) mesh(new THREE.CylinderGeometry(0.1 - i * 0.008, 0.11 - i * 0.008, 0.14, 12), M(i % 2 ? '#F2EFE8' : '#B3263A', { flatShading: false }), g, 0, 0.07 + i * 0.14, 0);
      mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.1, 10), M('#FFF2C0', { emissive: lin('#FFD060'), transparent: true, opacity: 0.85 }), g, 0, 0.9, 0);
      mesh(new THREE.ConeGeometry(0.1, 0.12, 10), M('#2E2E30'), g, 0, 1.01, 0);
      const beam = new THREE.Group(); beam.position.y = 0.9; g.add(beam);
      const bm = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.8, 16, 1, true).rotateZ(Math.PI / 2).translate(0.4, 0, 0), new THREE.MeshBasicMaterial({ color: lin('#FFF0B0'), transparent: true, opacity: 0.09, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
      beam.add(bm); beam.add(glowSprite('#FFE090', 0.4));
      house(fx.root, 0.0, 0.45, 0.4, 0.2, 0.22, '#E6DFCF', '#7A3A30');
      const ship = new THREE.Group(); fx.root.add(ship); ship.scale.setScalar(0.5);
      hull(ship, 0.9, '#3A3A3E', '#8A7A60');
      mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.7, 6), M('#5B3E26'), ship, 0, 0.48, 0);
      const sail = mesh(new THREE.PlaneGeometry(0.4, 0.36), M('#F2ECDD', { side: THREE.DoubleSide }), ship, 0, 0.5, 0); sail.rotation.y = Math.PI / 2;
      tick(fx, t => { beam.rotation.y = t * 1.2; const u = (t * 0.05) % 1; ship.position.set(-0.4 + u * 1.2, 0.02 + Math.sin(t * 2) * 0.01, -0.6 + Math.sin(u * Math.PI) * 0.08); ship.rotation.z = Math.sin(t * 1.4) * 0.05; });
      wake(fx, ship, 0.18, 0.2);
      birds(fx, 4, '#FFFFFF', 0.55, 0.85);
    },

    /* ---- Lībiešu tautas nams: ēka, lībiešu karogs, laivas un tīkli krastā ---- */
    livhouse(fx) {
      ground(fx.root, '#C9BC8E');
      water(fx, '#4E86A8', 0.95, 0.5, -0.5);
      const h = house(fx.root, -0.15, 0.05, 0.56, 0.28, 0.3, '#E6DFCF', '#5E6A5A'); pop(fx, h, 0.3, 1, 'back.out(1.6)');
      for (let i = 0; i < 5; i++) mesh(new THREE.BoxGeometry(0.06, 0.08, 0.01), M('#3E5A6A'), fx.root, -0.37 + i * 0.11, 0.18, 0.205);
      const fl = flagOn(fx, fx.root, 0.4, 0.02, 0.05, [['#2E7D4A', 2], ['#FFFFFF', 1], ['#3A78B8', 2]], 0.3, 0.15);
      fx.tl(gsap.from(fl.cloth.position, { y: 0.2, duration: 2.6, delay: 0.8, ease: 'power2.inOut' }));
      const boat = new THREE.Group(); boat.position.set(0.25, 0.02, -0.3); boat.rotation.y = 0.5; boat.scale.setScalar(0.45); fx.root.add(boat); hull(boat, 0.9, '#6B4A2E');
      for (let i = 0; i < 3; i++) mesh(new THREE.BoxGeometry(0.015, 0.22, 0.015), M('#6B4A2E'), fx.root, -0.6 + i * 0.16, 0.11, -0.25);
      const net = mesh(new THREE.PlaneGeometry(0.34, 0.16, 8, 4), new THREE.MeshStandardMaterial({ color: lin('#4A4A40'), wireframe: true }), fx.root, -0.44, 0.13, -0.25); net.castShadow = false;
      tick(fx, t => { net.rotation.x = Math.sin(t * 1.5) * 0.08; });
      figure(fx.root, 0.15, 0.4, '#3A5A6A', { hat: '#2E2A26' }).lookAt(0, 0.02, -1);
      birds(fx, 3, '#FFFFFF', 0.5, 0.8);
    },

    /* ---- bēgļu laivas naktī dodas uz Zviedriju ---- */
    nightBoats(fx) {
      water(fx, '#1E3A55', 0.95, 0.5);
      const moon = glowSprite('#E8EEF8', 0.5, 0.9); moon.position.set(-0.55, 1.1, -0.7); fx.root.add(moon);
      const disc = mesh(new THREE.CircleGeometry(0.07, 24), B('#F4F6FA'), fx.root, -0.55, 1.1, -0.7); disc.castShadow = false;
      for (let i = 0; i < 14; i++) { const s = glowSprite('#FFFFFF', rnd(0.03, 0.06), rnd(0.5, 1)); s.position.set(rnd(-0.9, 0.9), rnd(0.8, 1.3), rnd(-0.8, -0.5)); fx.root.add(s); }
      const path = mesh(new THREE.PlaneGeometry(0.12, 1.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: dotTex(), color: lin('#C8D8F0'), transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), fx.root, -0.4, 0.04, -0.1);
      path.rotation.y = 0.25; path.castShadow = false;
      const boats = [];
      [[-0.2, 0.3, 0], [0.25, 0.45, 2], [0.0, 0.6, 4]].forEach(([x, z, d]) => {
        const b = new THREE.Group(); b.scale.setScalar(0.42); fx.root.add(b); hull(b, 0.9, '#3A2E26', '#4A3A2E');
        figure(b, -0.1, 0, '#2A2A2E'); figure(b, 0.12, 0, '#3A3030');
        const l = glowSprite('#FFC060', 0.5, 0.9); l.position.set(0.3, 0.35, 0); b.add(l);
        boats.push({ b, x, z, d });
      });
      tick(fx, t => boats.forEach((o, i) => { const u = ((t + o.d) * 0.05) % 1; o.b.position.set(o.x - u * 0.3, 0.03 + Math.sin(t * 2 + i) * 0.012, o.z - u * 1.3); o.b.rotation.set(Math.sin(t * 1.7 + i) * 0.05, Math.PI / 2 + 0.2, Math.sin(t * 1.3 + i) * 0.08);
        o.b.visible = u < 0.95; }));
      boats.forEach(o => wake(fx, o.b, 0.2, -0.01));
    },

    /* ---- tvaikonis „Saratov" ar Latvijas valdību ---- */
    steamship(fx) {
      water(fx, '#3F7AA0');
      const ship = new THREE.Group(); fx.root.add(ship);
      hull(ship, 1.0, '#2E2E32', '#B8A888');
      mesh(new THREE.BoxGeometry(0.4, 0.1, 0.14), M('#F2EFE8'), ship, 0, 0.2, 0);
      mesh(new THREE.BoxGeometry(0.18, 0.08, 0.12), M('#F2EFE8'), ship, 0.06, 0.29, 0);
      const fun = mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.2, 10), M('#2E2E32'), ship, -0.06, 0.36, 0);
      mesh(new THREE.CylinderGeometry(0.041, 0.041, 0.04, 10), M('#B3263A'), ship, -0.06, 0.4, 0);
      mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.4, 5), M('#3A332C'), ship, 0.3, 0.34, 0);
      flagOn(fx, ship, -0.44, 0.15, 0, LV, 0.16, 0.08);
      ship.scale.setScalar(0.85);
      fx.tl(gsap.from(ship.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 0.9, delay: 0.3, ease: 'back.out(1.6)' }));
      tick(fx, t => { const a = t * 0.3; ship.position.set(Math.cos(a) * 0.42, 0.03 + Math.sin(t * 1.8) * 0.01, Math.sin(a) * 0.42); ship.rotation.set(Math.sin(t * 1.5) * 0.02, -a - Math.PI / 2, Math.sin(t * 1.1) * 0.04); });
      const tmp = v3(0, 0, 0);
      every(fx, 0.12, () => { fun.getWorldPosition(tmp); fx.root.worldToLocal(tmp); fx.P.emit({ x: tmp.x, y: tmp.y + 0.1, z: tmp.z, vx: rnd(-0.03, 0.03), vy: 0.22, drag: 0.4, life: 2.6, size: 0.08, grow: 3, color: '#3E3A38', alpha: 0.6, fadeIn: 0.1 }); });
      wake(fx, ship, 0.12, 0.4);
      birds(fx, 4, '#FFFFFF', 0.6, 0.9);
    },

    /* ---- Aglona: bazilika ar diviem torņiem, svētceļnieki, baloži ---- */
    basilica(fx) {
      ground(fx.root, '#86935C');
      const g = new THREE.Group(); g.position.set(0, 0.02, -0.25); fx.root.add(g);
      const white = M('#F4F1EA'), roof = M('#6A7A72');
      mesh(new THREE.BoxGeometry(0.42, 0.42, 0.5), white, g, 0, 0.21, -0.1);
      mesh(new THREE.CylinderGeometry(0.001, 0.32, 0.18, 4).rotateY(Math.PI / 4).scale(0.95, 1, 1.15), roof, g, 0, 0.51, -0.1);
      [-0.24, 0.24].forEach(x => { mesh(new THREE.BoxGeometry(0.16, 0.78, 0.16), white, g, x, 0.39, 0.12);
        mesh(new THREE.SphereGeometry(0.08, 12, 8, 0, TAU, 0, Math.PI / 2), roof, g, x, 0.78, 0.12);
        mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.12, 8), roof, g, x, 0.9, 0.12);
        mesh(new THREE.BoxGeometry(0.008, 0.08, 0.008), M('#C9A045', { metalness: 0.6 }), g, x, 1.0, 0.12);
        mesh(new THREE.BoxGeometry(0.05, 0.008, 0.008), M('#C9A045', { metalness: 0.6 }), g, x, 1.01, 0.12); });
      mesh(new THREE.BoxGeometry(0.32, 0.5, 0.1), white, g, 0, 0.25, 0.15);
      mesh(new THREE.BoxGeometry(0.1, 0.18, 0.01), M('#4A3A2E'), g, 0, 0.09, 0.205);
      g.scale.set(1, 0.001, 1); fx.tl(gsap.to(g.scale, { y: 1, duration: 1.6, delay: 0.3, ease: 'power3.out' }));
      for (let i = 0; i < 12; i++) { const a = Math.PI * 0.15 + (i / 11) * Math.PI * 0.7, r = 0.5 + (i % 2) * 0.12;
        const f = figure(fx.root, Math.cos(a) * r, Math.sin(a) * r * 0.8, ['#E8E2D4', '#3E4A5A', '#6A4A3A', '#2F3E34'][i % 4]); f.lookAt(0, 0.02, -0.25); pop(fx, f, 1.6 + i * 0.1); }
      birds(fx, 8, '#FFFFFF', 0.55, 1.15);
      every(fx, 0.12, t => { if (t < 2) return; fx.P.emit({ x: rnd(-0.3, 0.3), y: rnd(0.9, 1.1), z: rnd(-0.2, 0.1), vy: rnd(0.05, 0.15), life: 1.6, size: 0.03, color: '#FFE6A0', add: true }); });
    },

    /* ---- Suitu kultūrtelpa: deju aplis ar krāšņiem brunčiem, vidū dūdinieks ---- */
    dance(fx) {
      ground(fx.root, '#86935C');
      const ring = new THREE.Group(); fx.root.add(ring);
      const skirts = ['#C8302E', '#E07A20', '#C8302E', '#D8A020', '#C8302E', '#E07A20', '#B02848', '#D8A020'];
      const dancers = [];
      skirts.forEach((c, i) => { const a = (i / 8) * TAU;
        const f = figure(ring, Math.cos(a) * 0.45, Math.sin(a) * 0.45, c, { wreath: true });
        mesh(new THREE.ConeGeometry(0.1, 0.14, 10, 1, true), M(c, { side: THREE.DoubleSide }), f, 0, 0.07, 0);
        dancers.push(f); pop(fx, f, 0.2 + i * 0.08, 1.15); });
      const piper = figure(fx.root, 0, 0, '#2F3E34', { hat: '#2E2A26' }); piper.scale.setScalar(1.15);
      mesh(new THREE.SphereGeometry(0.05, 8, 6), M('#6B4A2E'), piper, 0.06, 0.22, 0.03);
      [[0.1, 0.32, 0.4], [0.04, 0.3, -0.5]].forEach(([x, y, r]) => { const p = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.14, 4), M('#3A2A1A'), piper, x, y, 0.03); p.rotation.z = r; });
      tick(fx, t => { ring.rotation.y = t * 0.6; dancers.forEach((f, i) => { f.position.y = 0.02 + Math.abs(Math.sin(t * 5 + i)) * 0.03; f.rotation.y = -t * 0.6 + (i / 8) * TAU; }); piper.rotation.y = Math.sin(t) * 0.4; });
      const note = canvasTex(64, 64, (g) => { g.fillStyle = '#9E3039'; g.strokeStyle = g.fillStyle; g.lineWidth = 5; g.beginPath(); g.ellipse(22, 46, 11, 8, -0.4, 0, TAU); g.fill(); g.beginPath(); g.moveTo(32, 44); g.lineTo(32, 8); g.stroke(); });
      every(fx, 0.5, () => fx.P.emit({ map: note, x: rnd(-0.1, 0.1), y: 0.4, z: 0, vy: 0.25, sway: 0.25, life: 3, size: 0.13, color: '#ffffff', alpha: 1 }));
    },

    /* ---- Kuldīga: Ventas rumba – plats ūdenskritums, lidojošās zivis, ķieģeļu tilts ---- */
    waterfall(fx) {
      ground(fx.root, '#7F8C57');
      const wt = canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#6EA8C8'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2; for (let i = 0; i < 40; i++) { const x = Math.random() * w, y = Math.random() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 10 + Math.random() * 20); g.stroke(); } });
      wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(4, 1);
      const upper = mesh(new THREE.BoxGeometry(1.7, 0.16, 0.42), M('#5E8EAA', { roughness: 0.4, flatShading: false }), fx.root, 0, 0.08, -0.36); upper.castShadow = false;
      const fall = mesh(new THREE.PlaneGeometry(1.7, 0.16), new THREE.MeshStandardMaterial({ map: wt, transparent: true, opacity: 0.9, roughness: 0.3 }), fx.root, 0, 0.08, -0.148); fall.castShadow = false;
      const lower = mesh(new THREE.PlaneGeometry(1.5, 0.62).rotateX(-Math.PI / 2), M('#4E86A8', { roughness: 0.4, flatShading: false }), fx.root, 0, 0.026, 0.16); lower.castShadow = false;
      mesh(new THREE.BoxGeometry(1.7, 0.02, 0.04), M('#8A8070'), fx.root, 0, 0.16, -0.15);
      const brick = M('#A4533A');
      const bridge = new THREE.Group(); bridge.position.set(0, -0.06, 0.6); bridge.scale.set(0.8, 0.7, 0.7); fx.root.add(bridge);
      mesh(new THREE.BoxGeometry(1.7, 0.05, 0.12), brick, bridge, 0, 0.2, 0);
      for (let i = 0; i < 5; i++) mesh(new THREE.BoxGeometry(0.06, 0.18, 0.12), brick, bridge, -0.68 + i * 0.34, 0.1, 0);
      [[-0.55, -0.68], [-0.25, -0.72], [0.3, -0.7], [0.58, -0.64]].forEach(([x, z]) => house(fx.root, x, z, 0.16, 0.14, 0.14, '#EDE6D6', '#A4533A'));
      const fish = canvasTex(64, 32, (g) => { g.fillStyle = '#B8C4C8'; g.beginPath(); g.ellipse(28, 16, 20, 8, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(46, 16); g.lineTo(60, 6); g.lineTo(60, 26); g.fill(); });
      tick(fx, (t, dt) => { wt.offset.y -= dt * 1.2; });
      every(fx, 0.05, () => fx.P.emit({ x: rnd(-0.8, 0.8), y: 0.04, z: rnd(-0.12, -0.05), vx: rnd(-0.05, 0.05), vy: rnd(0.1, 0.2), vz: rnd(0, 0.15), drag: 1, life: 1.2, size: rnd(0.06, 0.1), grow: 1.5, color: '#FFFFFF', alpha: 0.6 }));
      every(fx, 0.7, () => { const x = rnd(-0.7, 0.7); fx.P.emit({ map: fish, x, y: 0.05, z: -0.05, vy: 1.1, vz: -0.3, g: -3, life: 0.75, size: 0.1, color: '#ffffff', alpha: 1, fadeIn: 0.05 }); });
      every(fx, 0.15, t => { if (t < 1) return; const a = rnd(0, TAU); fx.P.emit({ x: Math.cos(a) * 0.6, y: rnd(0.3, 0.5), z: Math.sin(a) * 0.4, vy: 0.15, life: 1.2, size: 0.035, color: '#FFD87A', add: true }); });
    },

    /* ---- grāmata atveras, lapas šķiras, burti paceļas gaisā ---- */
    book(fx) {
      ground(fx.root, '#7F8C57');
      mesh(new THREE.CylinderGeometry(0.06, 0.12, 0.4, 8), M('#6B4A2E'), fx.root, 0, 0.22, 0);
      const stand = new THREE.Group(); stand.position.set(0, 0.45, 0); stand.rotation.x = -0.5; fx.root.add(stand);
      mesh(new THREE.BoxGeometry(0.8, 0.03, 0.52), M('#5A2A22'), stand, 0, -0.015, 0);
      const pageTex = textTex(256, 192, '#F4ECD8');
      const L = mesh(new THREE.BoxGeometry(0.37, 0.025, 0.48), M('#F1E6CC'), stand, -0.19, 0.013, 0);
      const R = mesh(new THREE.BoxGeometry(0.37, 0.025, 0.48), M('#F1E6CC'), stand, 0.19, 0.013, 0);
      [L, R].forEach(p => { const top = mesh(new THREE.PlaneGeometry(0.34, 0.44).rotateX(-Math.PI / 2), M('#ffffff', { map: pageTex }), p, 0, 0.0135, 0); top.castShadow = false; });
      L.rotation.z = -1.4; L.position.x = 0; fx.tl(gsap.to(L.rotation, { z: 0, duration: 1.4, delay: 0.4, ease: 'power3.out' })); fx.tl(gsap.to(L.position, { x: -0.19, duration: 1.4, delay: 0.4, ease: 'power3.out' }));
      const flip = () => {
        const pv = new THREE.Group(); pv.position.y = 0.03; stand.add(pv);
        const pg = mesh(new THREE.PlaneGeometry(0.34, 0.44).rotateX(-Math.PI / 2).translate(0.17, 0, 0), M('#ffffff', { map: pageTex, side: THREE.DoubleSide }), pv); pg.castShadow = false;
        fx.tl(gsap.to(pv.rotation, { z: Math.PI, duration: 1.1, ease: 'power2.inOut', onComplete: () => stand.remove(pv) }));
      };
      every(fx, 1.8, t => { if (t > 2) flip(); });
      const glow = glowSprite('#FFE6A0', 0.5, 0); glow.position.set(0, 0.62, 0.05); fx.root.add(glow); fx.tl(gsap.to(glow.material, { opacity: 0.3, duration: 1, delay: 1.6 }));
      const letters = 'ABĀCČDEĒFGĢHIĪJKĶLĻMNŅOPRSŠTUŪVZŽ'.split('').map(ch => canvasTex(48, 48, (g) => { g.fillStyle = '#5A2A22'; g.font = 'bold 34px serif'; g.textAlign = 'center'; g.fillText(ch, 24, 36); }));
      every(fx, 0.25, t => { if (t < 2) return; fx.P.emit({ map: letters[Math.floor(Math.random() * letters.length)], x: rnd(-0.25, 0.25), y: 0.55, z: rnd(-0.05, 0.1), vy: rnd(0.2, 0.3), sway: 0.2, life: 2.6, size: 0.1, color: '#ffffff', alpha: 1 }); });
    },

    /* ---- karogs + salūts (proklamēšana, neatkarība) ---- */
    fireworks(fx) {
      BUILD.flag(fx);
      const cols = [['#FF4A5A', '#FFFFFF'], ['#FFD060', '#FFF4C0'], ['#C8303E', '#FFE0E4']];
      every(fx, 0.9, t => {
        if (t < 2) return;
        const x = rnd(-0.6, 0.6), z = rnd(-0.5, -0.1), top = v3(x, rnd(1.2, 1.6), z), c = cols[Math.floor(Math.random() * 3)];
        const r = glowSprite(c[0], 0.08); r.position.set(x * 0.6, 0.05, z); fx.root.add(r);
        fx.tl(gsap.to(r.position, { x, y: top.y, duration: 0.8, ease: 'power2.out', onUpdate: () => fx.P.emit({ x: r.position.x, y: r.position.y, z, vy: -0.1, life: 0.4, size: 0.03, color: '#FFD8A0', add: true }),
          onComplete: () => { fx.root.remove(r); burst(fx, top, c, 36, 0.9); flashAt(fx, top, 0.6, c[0]); } }));
      });
    }
  };
});
