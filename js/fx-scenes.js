/* Blender modeļi + uzlabota horeogrāfija notikumu ainām.
   Katra ainas veidotāja šeit aizstāj procedurālo versiju no fx.js / fx-more.js, bet tikai tad, ja modeļi ir ielādēti
   (citādi tiek izmantots vecais kods – use() ietinums). Modeļi: Projekts/blender/. */
FX.extend(H => {
  const { TAU, lin, rnd, dotTex, canvasTex, M, B, mesh, ground, Debris, v3, flashAt, sparks, smoke, dust, waveCloth, BUILD } = H;
  const MD = Models;
  const UP = v3(0, 1, 0);

  /* ---------- palīgi ---------- */
  const use = (type, names, fn) => { const old = BUILD[type]; BUILD[type] = fx => (MD.ready && names.every(MD.has) ? fn(fx) : old(fx)); };
  const every = (fx, sec, fn) => { let acc = rnd(0, sec); fx.ticks.push((t, dt) => { acc += dt; if (acc >= sec) { acc -= sec; fn(t); } }); };
  const tick = (fx, fn) => fx.ticks.push(fn);
  const glow = (color, size, opacity = 1) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex(), color: lin(color), transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    s.scale.setScalar(size); s.renderOrder = 7; return s;
  };
  // ievieto modeļa klonu ainā; mixer tiek atjaunināts kopā ar ainu
  function place(fx, name, o = {}) {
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
  const pop = (fx, obj, delay = 0, s = 1, ease = 'back.out(2)', dur = 0.6) => { obj.scale.setScalar(0.001); return fx.tl(gsap.to(obj.scale, { x: s, y: s, z: s, duration: dur, delay, ease })); };
  const PCOL = ['#3E4A5A', '#6A4A3A', '#2F3E34', '#5A5A60', '#7A2E36', '#4A5A6E'];
  // cilvēks: kind m/f/s; skatās uz (tx,tz)
  function person(fx, kind, x, z, cloth, o = {}) {
    const name = kind === 'f' ? 'person_f' : kind === 's' ? 'soldier' : 'person_m';
    const colors = { cloth, cloth2: o.cloth2 || '#E9E2D0', pants: o.pants || '#3A342E', hat: o.hat || '#2E2A26', hair: o.hair || ['#6A4A2E', '#3A2A1E', '#B89A5A'][Math.floor(Math.random() * 3)] };
    const m = place(fx, name, { pos: [x, 0.02, z], colors, clip: o.clip || 'idle', speed: o.speed || 1, offset: o.offset, s: o.s });
    if (o.look) m.group.rotation.y = Math.atan2(o.look[0] - x, o.look[1] - z);
    return m;
  }
  function stripesTex(list, w = 128, h = 64) {
    return canvasTex(w, h, g => { let y = 0; const sum = list.reduce((a, b) => a + b[1], 0); list.forEach(([c, f]) => { g.fillStyle = c; g.fillRect(0, y, w, h * f / sum + 1); y += h * f / sum; }); });
  }
  const LV = [['#9E3039', 2], ['#FFFFFF', 1], ['#9E3039', 2]];
  // karoga auduma vilnis (JS), uz Blender mastu / enkura
  function cloth(fx, parent, x, y, z, list, w = 0.36, h = 0.18) {
    const c = mesh(new THREE.PlaneGeometry(w, h, 14, 5).translate(w / 2, -h / 2, 0), M('#ffffff', { map: stripesTex(list), side: THREE.DoubleSide, flatShading: false, roughness: 0.85 }), parent, x, y, z);
    const base = c.geometry.attributes.position.array.slice();
    tick(fx, t => waveCloth(c, base, t + x * 3, 0.028 * (w / 0.36)));
    return c;
  }
  function water(fx, color = '#4E86A8', r = 0.95, shore = null) {
    const hex = '#' + new THREE.Color(color).getHexString();
    const m = mesh(new THREE.CircleGeometry(r, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({
      map: canvasTex(128, 128, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, hex); gr.addColorStop(0.8, hex); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); }),
      transparent: true, roughness: 0.6, depthWrite: false }), fx.root, 0, 0.03, 0);
    m.castShadow = false; m.renderOrder = 5;
    if (shore) m.position.set(0, 0.046, shore);
    fx.tl(gsap.fromTo(m.scale, { x: 0.01, z: 0.01 }, { x: shore ? 0.9 : 1, z: shore ? 0.45 : 1, duration: 1.1, ease: 'power3.out' }));
    return m;
  }
  function wake(fx, obj, sec = 0.12, back = 0.4) {
    every(fx, sec, () => { const b = v3(-back, 0, 0).applyAxisAngle(UP, obj.rotation.y);
      fx.P.emit({ x: obj.position.x + b.x, y: 0.05, z: obj.position.z + b.z, vx: rnd(-0.05, 0.05), vy: 0.02, life: 1.2, size: 0.06, grow: 2, color: '#FFFFFF', alpha: 0.7 }); });
  }
  function snow(fx, rate = 0.03) { every(fx, rate, () => fx.P.emit({ x: rnd(-0.9, 0.9), y: 1.3, z: rnd(-0.7, 0.7), vy: -0.22, vx: 0.04, sway: 0.15, life: 5.5, size: rnd(0.025, 0.045), color: '#FFFFFF', alpha: 0.95, fadeIn: 0.05, floor: 0.03 })); }
  function trees(fx, n, kind = 'tree_spruce', rMin = 0.7, rMax = 0.95, back = true) {
    for (let i = 0; i < n; i++) {
      const a = (back ? Math.PI * (1.1 + 0.8 * (i / Math.max(1, n - 1))) : rnd(0, TAU)), r = rnd(rMin, rMax);
      const t = place(fx, Math.random() < 0.3 && kind === 'tree_spruce' ? 'tree_birch' : kind, { pos: [Math.cos(a) * r, 0.02, Math.sin(a) * r * 0.85], ry: rnd(0, TAU), s: rnd(0.8, 1.15) });
      pop(fx, t.group, 0.2 + i * 0.1, t.group.scale.x, 'back.out(1.7)', 0.8);
    }
  }
  function brickify(inst, skip) {
    const list = inst.pieces('p_');
    list.forEach(m => { m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox; m.userData = { h: bb.max.y - bb.min.y, home: m.position.clone() }; });
    return list;
  }
  const flagAt = (fx, inst, list = LV, w = 0.26, h = 0.13) => {
    const a = inst.node('anchor_flag'); if (!a) return null;
    const g = new THREE.Group(); g.position.set(a.position.x, a.position.y - h * 1.5, a.position.z); fx.root.add(g);
    const c = cloth(fx, g, 0.004, h * 1.5, 0, list, w, h); g.scale.setScalar(0.001); return { g, c };
  };

  /* ---------- pilis / koka cietoksnis / pils ---------- */
  function buildModel(fx, name, grd) {
    ground(fx.root, grd);
    const inst = place(fx, name);
    const pieces = brickify(inst);
    pieces.sort((a, b) => a.userData.home.y - b.userData.home.y || a.userData.home.x - b.userData.home.x);
    const tl = fx.tl(gsap.timeline({ delay: 0.25 }));
    const roofs = pieces.filter(m => /roof|kroof|cupola/.test(m.name));
    pieces.forEach((m, i) => {
      if (roofs.includes(m)) return;
      const h = m.userData.home, t0 = i * 0.045;
      m.position.y = h.y + 0.9 + Math.random() * 0.3; m.scale.setScalar(0.001);
      tl.to(m.scale, { x: 1, y: 1, z: 1, duration: 0.25, ease: 'back.out(2)' }, t0)
        .to(m.position, { y: h.y, duration: 0.6, ease: 'bounce.out' }, t0);
      if (i % 5 === 0) tl.call(() => dust(fx.P, h, 2, name === 'fort_wood' ? '#9A8460' : '#BDB09A'), null, t0 + 0.35);
    });
    const tEnd = pieces.length * 0.045 + 0.6;
    roofs.forEach((m, i) => {
      const h = m.userData.home; m.position.y = h.y + 1.2; m.scale.setScalar(0.001);
      tl.to(m.scale, { x: 1, y: 1, z: 1, duration: 0.3 }, tEnd + i * 0.12).to(m.position, { y: h.y, duration: 0.7, ease: 'bounce.out' }, tEnd + i * 0.12)
        .call(() => dust(fx.P, h, 3, '#BDB09A'), null, tEnd + 0.5 + i * 0.12);
    });
    const fl = flagAt(fx, inst);
    if (fl) tl.to(fl.g.scale, { x: 1, y: 1, z: 1, duration: 0.7, ease: 'back.out(2)' }, tEnd + roofs.length * 0.12 + 0.4);
    tl.timeScale(1.0);
    return { inst, pieces, tl };
  }
  use('build', ['castle_stone'], fx => { buildModel(fx, 'castle_stone', '#7F8C57'); trees(fx, 6); });
  use('buildWood', ['fort_wood'], fx => { buildModel(fx, 'fort_wood', '#7C8650'); trees(fx, 6); });
  use('buildPalace', ['palace_build'], fx => buildModel(fx, 'palace_build', '#86935C'));

  use('siege', ['castle_stone'], fx => {
    ground(fx.root, '#7C8452');
    const inst = place(fx, 'castle_stone'), bricks = brickify(inst);
    const D = Debris(); fx.parts.push(D);
    const fires = [], tl = fx.tl(gsap.timeline());
    bricks.forEach((m, i) => { m.scale.setScalar(0.001); tl.to(m.scale, { x: 1, y: 1, z: 1, duration: 0.4, ease: 'back.out(2)' }, i * 0.018); });
    // pilij pretī – ielenčotāju nometne ar ugunskuru un teltīm
    place(fx, 'tent', { pos: [-1.35, 0.02, 0.5], s: 1.6, ry: 0.5 }); place(fx, 'tent', { pos: [-1.5, 0.02, 0.1], s: 1.4, ry: 0.2 });
    place(fx, 'cannon', { pos: [-1.1, 0.02, 0.8], ry: -0.2, s: 1.3 });
    const targets = [v3(-0.5, 0.36, 0.5), v3(0.28, 0.24, 0.5), v3(-0.12, 0.5, -0.18)];
    targets.forEach((T, k) => {
      tl.call(() => {
        const S = v3(-1.0, 0.3, 0.8), ball = new THREE.Group();
        mesh(new THREE.SphereGeometry(0.05, 10, 8), B('#FFB347'), ball).castShadow = false;
        const g = glow('#FF8A2A', 0.4); ball.add(g); fx.root.add(ball);
        flashAt(fx, S, 0.6, '#FFC070'); smoke(fx.P, S, 5, { color: '#D8D4CC', alpha: 0.7 });
        const o = { u: 0 };
        fx.tl(gsap.to(o, { u: 1, duration: 1.0, ease: 'none', onUpdate: () => {
          ball.position.lerpVectors(S, T, o.u); ball.position.y += Math.sin(Math.PI * o.u) * 0.7;
          if (Math.random() < 0.7) fx.P.emit({ x: ball.position.x, y: ball.position.y, z: ball.position.z, vy: 0.1, life: 0.9, size: 0.1, grow: 2, color: '#5E5852', alpha: 0.45 });
        }, onComplete: () => {
          fx.root.remove(ball);
          flashAt(fx, T, 1.3, '#FFC070'); sparks(fx.P, T, 26, '#FFB060', 2.6); smoke(fx.P, T, 8, { color: '#57524C' });
          bricks.forEach(m => { if (m.position.distanceTo(T) < 0.33 && !m.userData.flying) { const v = m.position.clone().sub(T).setY(0).normalize().multiplyScalar(rnd(0.7, 1.5)); v.y = rnd(0.8, 1.6); D.add(m, v, v3(rnd(-8, 8), rnd(-4, 4), rnd(-8, 8))); } });
          fires.push(T.clone());
        } }));
      }, null, 1.0 + k * 1.4);
    });
    tl.call(() => bricks.forEach(m => { if (m.userData.flying) return; fx.tl(gsap.delayedCall(Math.random() * 0.7, () => D.add(m, v3(rnd(-0.4, 0.4), rnd(0, 0.4), rnd(-0.2, 0.5)), v3(rnd(-4, 4), 0, rnd(-4, 4))))); }), null, 5.6);
    tl.call(() => dust(fx.P, v3(0, 0.05, 0), 14, '#9F968A'), null, 5.9);
    let acc = 0;
    fx.idle = (t, dt) => { acc += dt; if (acc > 0.07) { acc = 0; fires.forEach(p => {
      fx.P.emit({ x: p.x + rnd(-0.04, 0.04), y: p.y, z: p.z + rnd(-0.04, 0.04), vy: rnd(0.3, 0.6), life: rnd(0.35, 0.6), size: rnd(0.1, 0.16), grow: -0.6, color: Math.random() < 0.5 ? '#FF9A3A' : '#FFD06A', add: true });
      if (Math.random() < 0.35) fx.P.emit({ x: p.x, y: p.y + 0.1, z: p.z, vy: rnd(0.25, 0.4), drag: 0.3, life: rnd(2.2, 3.2), size: 0.14, grow: 3, color: '#4E4A46', alpha: 0.5, fadeIn: 0.2 }); }); } };
  });

  use('demolish', ['radar'], fx => {
    ground(fx.root, '#7E8460');
    const D = Debris(); fx.parts.push(D);
    const inst = place(fx, 'radar'), blocks = brickify(inst);
    const tl = fx.tl(gsap.timeline({ delay: 1.6 }));
    blocks.forEach(m => { m.userData.row = Math.round((m.userData.home.y - 0.1) / 0.205); });
    inst.group.scale.y = 0.001; fx.tl(gsap.to(inst.group.scale, { y: 1, duration: 1.2, ease: 'power2.out' }));
    [[-0.3, 0.32], [0.32, 0.3], [0, 0.34]].forEach(([x, z], i) => tl.call(() => { const p = v3(x, 0.12, z); flashAt(fx, p, 0.9, '#FFD9A0'); sparks(fx.P, p, 14, '#FFC070', 1.8); smoke(fx.P, p, 4, { color: '#8A857E' }); }, null, i * 0.2));
    tl.call(() => {
      blocks.forEach(m => fx.tl(gsap.delayedCall(Math.max(0, m.userData.row) * 0.04, () =>
        D.add(m, v3(-m.position.x * rnd(0.3, 1.2) + rnd(-0.3, 0.3), rnd(-0.2, 0.1), -m.position.z * rnd(0.3, 1.2) + rnd(-0.3, 0.3)), v3(rnd(-3, 3), rnd(-2, 2), rnd(-3, 3))))));
      for (let i = 0; i < 26; i++) { const a = Math.random() * TAU, r = rnd(0, 0.35);
        fx.P.emit({ x: Math.cos(a) * r, y: rnd(0.05, 0.6), z: Math.sin(a) * r, vx: Math.cos(a) * rnd(0.3, 0.8), vy: rnd(0.05, 0.3), vz: Math.sin(a) * rnd(0.3, 0.8), drag: 1.1, life: rnd(2.5, 4), size: rnd(0.25, 0.4), grow: 2.4, color: '#A7A096', alpha: 0.7, fadeIn: 0.1 }); }
    }, null, 0.9);
    tl.call(() => dust(fx.P, v3(0, 0.05, 0), 18, '#ADA59A'), null, 2.0);
  });

  /* ---------- karogs, cilvēki ---------- */
  use('flag', ['flagpole', 'person_m'], fx => {
    ground(fx.root, '#7F8C57');
    place(fx, 'flagpole');
    const c = cloth(fx, fx.root, 0.012, 0.32, 0, LV, 0.66, 0.33);
    const tl = fx.tl(gsap.timeline({ delay: 0.5 }));
    tl.to(c.position, { y: 1.5, duration: 3.4, ease: 'power2.inOut' });
    for (let i = 0; i < 11; i++) {
      const a = Math.PI * 0.12 + (i / 10) * Math.PI * 0.76 + rnd(-0.04, 0.04), r = 0.58 + rnd(-0.06, 0.1), k = i % 3;
      const p = person(fx, k === 0 ? 'f' : k === 1 ? 's' : 'm', Math.cos(a) * r, Math.sin(a) * r * 0.9, PCOL[i % 6], { look: [0, 0], clip: 'idle', cloth2: '#E9E2D0' });
      p.group.scale.setScalar(0.001);
      tl.to(p.group.scale, { x: 1, y: 1, z: 1, duration: 0.5, ease: 'back.out(2)' }, 0.1 + i * 0.1);
      tl.call(() => { p.stop('idle'); p.play('cheer', { speed: 0.8 }); }, null, 3.3 + i * 0.05);   // karogam sasniedzot virsotni – gavilē
    }
    trees(fx, 4);
  });

  use('battle', ['sword', 'shield_red', 'shield_white', 'soldier'], fx => {
    ground(fx.root, '#8A8F5A');
    const sw = dir => { const pv = new THREE.Group(); pv.position.set(dir * 0.42, 0.3, 0.05); pv.scale.setScalar(1.25); fx.root.add(pv); pv.add(MD.make('sword').group); return pv; };
    const L = sw(-1), R = sw(1);
    const s1 = place(fx, 'shield_red', { pos: [-0.55, 0.05, 0.42] }); s1.group.rotation.set(-1.2, 0, 0.3);
    const s2 = place(fx, 'shield_white', { pos: [0.6, 0.05, 0.38] }); s2.group.rotation.set(-1.25, 0, -0.4);
    [[-0.8, -0.35, '#8E2A35', 0.8], [0.85, -0.3, '#4E5A3E', -0.8], [-0.35, -0.55, '#4E5A3E', 0.4], [0.4, -0.55, '#8E2A35', -0.4]].forEach(([x, z, c, ry], i) => {
      const p = person(fx, 's', x, z, c, { look: [0, 0.2], clip: 'cheer', speed: 0.7 + 0.1 * i });
      pop(fx, p.group, 0.2 + i * 0.15, 1);
    });
    L.rotation.z = 0.4; R.rotation.z = -0.4;
    const tl = fx.tl(gsap.timeline({ repeat: -1, delay: 0.5 }));
    const hit = () => { const p = v3(0, 0.3 + 0.62 * Math.cos(0.72) + rnd(-0.03, 0.03), 0.06); sparks(fx.P, p, 22); flashAt(fx, p, 0.8); dust(fx.P, v3(rnd(-0.3, 0.3), 0.04, rnd(-0.1, 0.3)), 3); };
    tl.to(L.rotation, { z: 0.95, duration: 0.5, ease: 'power2.out' }, 0).to(R.rotation, { z: -0.95, duration: 0.5, ease: 'power2.out' }, 0)
      .to(L.position, { x: -0.52, duration: 0.5, ease: 'power2.out' }, 0).to(R.position, { x: 0.52, duration: 0.5, ease: 'power2.out' }, 0)
      .to(L.rotation, { z: -0.72, duration: 0.15, ease: 'power3.in' }, 0.55).to(R.rotation, { z: 0.72, duration: 0.15, ease: 'power3.in' }, 0.55)
      .to([L.position, R.position], { x: i => (i ? 0.36 : -0.36), duration: 0.15, ease: 'power3.in' }, 0.55)
      .call(hit, null, 0.7)
      .to(L.rotation, { z: -0.35, duration: 0.45, ease: 'back.out(2.5)' }, 0.7).to(R.rotation, { z: 0.35, duration: 0.45, ease: 'back.out(2.5)' }, 0.7)
      .to([L.position, R.position], { x: i => (i ? 0.42 : -0.42), duration: 0.45, ease: 'power2.out' }, 0.7).to({}, { duration: 0.35 });
    fx.idle = t => { L.position.y = 0.3 + Math.sin(t * 2) * 0.01; R.position.y = 0.3 + Math.cos(t * 2) * 0.01; };
  });

  /* ---------- kuģi ---------- */
  function sailTo(fx, inst, name) { const a = inst.play('sail', { speed: 1 }); return a; }
  use('boat', ['cog'], fx => {
    const w = water(fx, '#4E86A8');
    const ship = place(fx, 'cog', { clip: 'sail' });
    const fl = ship.node('anchor_flag'); cloth(fx, ship.group, fl.position.x, fl.position.y, fl.position.z, [['#B3263A', 1], ['#FFFFFF', 1]], 0.2, 0.1);
    ship.group.scale.setScalar(0.001); fx.tl(gsap.to(ship.group.scale, { x: 0.95, y: 0.95, z: 0.95, duration: 1.0, delay: 0.3, ease: 'back.out(1.6)' }));
    const rings = []; for (let i = 0; i < 4; i++) { const r = mesh(new THREE.RingGeometry(0.9, 1, 40).rotateX(-Math.PI / 2), B('#FFFFFF', { transparent: true, opacity: 0, depthWrite: false }), fx.root, 0, 0.045, 0); r.castShadow = false; r.renderOrder = 6; rings.push({ r, t: i * 0.9 }); }
    const g = ship.group;
    fx.idle = (t, dt) => {
      const a = t * 0.45; g.position.set(Math.cos(a) * 0.45, 0.03 + Math.sin(t * 2.1) * 0.012, Math.sin(a) * 0.45);
      g.rotation.set(Math.sin(t * 1.7) * 0.03, -a - Math.PI / 2, Math.sin(t * 1.3) * 0.06);
      rings.forEach(o => { o.t += dt; if (o.t > 3.6) { o.t = 0; o.r.position.set(g.position.x, 0.045, g.position.z); } const k = o.t / 3.6; o.r.scale.setScalar(0.05 + k * 0.25); o.r.material.opacity = 0.5 * (1 - k); });
    };
    wake(fx, g, 0.1, 0.45);
  });

  use('voyage', ['galleon'], fx => {
    water(fx, '#3F8AB0');
    const isl = new THREE.Group(); isl.position.set(0.5, 0, -0.35); fx.root.add(isl);
    mesh(new THREE.SphereGeometry(0.32, 16, 8, 0, TAU, 0, Math.PI / 2).scale(1, 0.32, 1), M('#E3CF98', { flatShading: false }), isl, 0, 0.02, 0);
    [[-0.08, 0.02], [0.1, -0.05], [0.02, 0.1]].forEach(([x, z], i) => { const p = place(fx, 'tree_oak', { parent: isl, pos: [x, 0.08, z], s: 0.55 - i * 0.04, ry: i }); });
    mesh(new THREE.ConeGeometry(0.1, 0.12, 5), M('#7A6A58'), isl, 0.18, 0.1, 0.12);
    const ship = place(fx, 'galleon', { clip: 'sail', s: 0.8 });
    const a = ship.node('anchor_flag'); cloth(fx, ship.group, a.position.x, a.position.y, a.position.z, [['#B3263A', 1], ['#FFFFFF', 1]], 0.16, 0.08);
    const path = new THREE.CatmullRomCurve3([v3(-0.8, 0.03, 0.5), v3(-0.35, 0.03, 0.33), v3(0.02, 0.03, 0.08), v3(0.12, 0.03, -0.18)]);
    const st = { u: 0 }; fx.tl(gsap.to(st, { u: 1, duration: 7.5, ease: 'power1.inOut', repeat: -1, repeatDelay: 1.2 }));
    const g = ship.group;
    tick(fx, t => { const p = path.getPointAt(st.u), d = path.getTangentAt(st.u); g.position.set(p.x, 0.03 + Math.sin(t * 2) * 0.01, p.z); g.rotation.set(Math.sin(t * 1.6) * 0.03, Math.atan2(-d.z, d.x), Math.sin(t * 1.3) * 0.05); });
    wake(fx, g, 0.14, 0.38);
  });

  use('steamship', ['steamship'], fx => {
    water(fx, '#3F7AA0');
    const ship = place(fx, 'steamship', { s: 0.001 }), g = ship.group;
    const fl = ship.node('anchor_flag'); cloth(fx, g, fl.position.x, fl.position.y - 0.02, fl.position.z, LV, 0.16, 0.08);
    fx.tl(gsap.to(g.scale, { x: 0.9, y: 0.9, z: 0.9, duration: 1.0, delay: 0.3, ease: 'back.out(1.6)' }));
    const sm = ship.node('anchor_smoke'), tmp = v3(0, 0, 0);
    tick(fx, t => { const a = t * 0.3; g.position.set(Math.cos(a) * 0.42, 0.03 + Math.sin(t * 1.8) * 0.01, Math.sin(a) * 0.42); g.rotation.set(Math.sin(t * 1.5) * 0.02, -a - Math.PI / 2, Math.sin(t * 1.1) * 0.04); });
    every(fx, 0.12, () => { sm.getWorldPosition(tmp); fx.root.worldToLocal(tmp); fx.P.emit({ x: tmp.x, y: tmp.y + 0.05, z: tmp.z, vx: rnd(-0.03, 0.03), vy: 0.22, drag: 0.4, life: 2.6, size: 0.08, grow: 3, color: '#3E3A38', alpha: 0.6, fadeIn: 0.1 }); });
    wake(fx, g, 0.12, 0.45);
  });

  use('nightBoats', ['rowboat', 'person_m'], fx => {
    water(fx, '#1E3A55');
    const moon = glow('#E8EEF8', 0.5, 0.9); moon.position.set(-0.55, 1.1, -0.7); fx.root.add(moon);
    mesh(new THREE.CircleGeometry(0.07, 24), B('#F4F6FA'), fx.root, -0.55, 1.1, -0.7).castShadow = false;
    for (let i = 0; i < 14; i++) { const s = glow('#FFFFFF', rnd(0.03, 0.06), rnd(0.5, 1)); s.position.set(rnd(-0.9, 0.9), rnd(0.8, 1.3), rnd(-0.8, -0.5)); fx.root.add(s); }
    const boats = [];
    [[-0.2, 0.3, 0], [0.25, 0.45, 2], [0.0, 0.6, 4]].forEach(([x, z, d]) => {
      const b = place(fx, 'rowboat', { clip: 'row', s: 0.8, colors: { hull: '#3A2E26' } });
      for (const px of [-0.08, 0.1]) { const p = person(fx, 'm', px, 0, '#2A2A2E', { clip: 'idle', parent: null }); fx.root.remove(p.group); b.group.add(p.group); p.group.position.set(px, 0.07, 0); p.group.rotation.y = Math.PI / 2; p.group.scale.setScalar(0.7); }
      const l = glow('#FFC060', 0.5, 0.9); l.position.set(0.3, 0.3, 0); b.group.add(l);
      boats.push({ b: b.group, x, z, d });
    });
    tick(fx, t => boats.forEach((o, i) => { const u = ((t + o.d) * 0.05) % 1; o.b.position.set(o.x - u * 0.3, 0.03 + Math.sin(t * 2 + i) * 0.012, o.z - u * 1.3);
      o.b.rotation.set(Math.sin(t * 1.7 + i) * 0.05, Math.PI / 2 + 0.2, Math.sin(t * 1.3 + i) * 0.08); o.b.visible = u < 0.95; }));
    boats.forEach(o => wake(fx, o.b, 0.2, -0.01));
  });

  use('lighthouse', ['lighthouse', 'sloop', 'fisher_house'], fx => {
    ground(fx.root, '#D9C79A'); water(fx, '#4E86A8', 0.95, -0.5);
    const lh = place(fx, 'lighthouse', { pos: [-0.35, 0.02, 0.1] });
    pop(fx, lh.group, 0.2, 1, 'back.out(1.4)', 0.9);
    const beam = new THREE.Group(); beam.position.set(-0.35, 0.92, 0.1); fx.root.add(beam);
    beam.add(new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.8, 16, 1, true).rotateZ(Math.PI / 2).translate(0.4, 0, 0), new THREE.MeshBasicMaterial({ color: lin('#FFF0B0'), transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })));
    beam.add(glow('#FFE090', 0.4));
    place(fx, 'fisher_house', { pos: [0.05, 0.02, 0.5], ry: 0.1 });
    const ship = place(fx, 'sloop', { clip: 'sail', s: 0.7 });
    tick(fx, t => { beam.rotation.y = t * 1.2; const u = (t * 0.05) % 1; ship.group.position.set(-0.4 + u * 1.2, 0.02 + Math.sin(t * 2) * 0.01, -0.6 + Math.sin(u * Math.PI) * 0.08); ship.group.rotation.z = Math.sin(t * 1.4) * 0.04; });
    wake(fx, ship.group, 0.18, 0.25);
  });

  use('livhouse', ['fisher_house', 'rowboat'], fx => {
    ground(fx.root, '#C9BC8E'); water(fx, '#4E86A8', 0.95, -0.5);
    const h = place(fx, 'fisher_house', { pos: [-0.15, 0.02, 0.05], s: 1.0 }); pop(fx, h.group, 0.3, 1, 'back.out(1.6)');
    const fp = mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.6, 6), M('#E8E6E0', { flatShading: false }), fx.root, 0.4, 0.32, 0.05);
    const c = cloth(fx, fx.root, 0.41, 0.6, 0.05, [['#2E7D4A', 2], ['#FFFFFF', 1], ['#3A78B8', 2]], 0.3, 0.15);
    fx.tl(gsap.from(c.position, { y: 0.15, duration: 2.6, delay: 0.8, ease: 'power2.inOut' }));
    place(fx, 'rowboat', { pos: [0.3, 0.02, -0.3], ry: 0.5, s: 0.9, clip: 'row', speed: 0.2 });
    for (let i = 0; i < 3; i++) mesh(new THREE.BoxGeometry(0.015, 0.22, 0.015), M('#6B4A2E'), fx.root, -0.6 + i * 0.16, 0.11, -0.25);
    const net = mesh(new THREE.PlaneGeometry(0.34, 0.16, 8, 4), new THREE.MeshStandardMaterial({ color: lin('#4A4A40'), wireframe: true }), fx.root, -0.44, 0.13, -0.25); net.castShadow = false;
    tick(fx, t => { net.rotation.x = Math.sin(t * 1.5) * 0.08; });
    person(fx, 'm', 0.15, 0.42, '#3A5A6A', { look: [0.3, -1], clip: 'idle' });
  });

  /* ---------- cilvēku ainas ---------- */
  use('notes', ['person_f', 'person_m'], fx => {
    ground(fx.root, '#86935C');
    const cl = ['#9E3039', '#2F5A3A', '#9E3039', '#3A4E7A', '#9E3039', '#2F5A3A'], choir = [];
    mesh(new THREE.BoxGeometry(1.2, 0.05, 0.5), M('#8C6642'), fx.root, 0, 0.045, 0.12);
    for (let i = 0; i < 8; i++) {
      const row = i < 4 ? 0 : 1, k = i % 4, x = -0.42 + k * 0.28 + row * 0.14, z = 0.2 - row * 0.2;
      const p = person(fx, i % 2 ? 'm' : 'f', x, z, cl[i % 6], { clip: 'idle', speed: 1.8, cloth2: '#F2ECDD', s: 1.15 }); p.group.position.y = 0.07 + row * 0.0;
      pop(fx, p.group, 0.2 + i * 0.1, 1.15); choir.push(p);
    }
    const nt = [0, 1].map(k => canvasTex(64, 64, g => { g.fillStyle = k ? '#9E3039' : '#1E2E24'; g.strokeStyle = g.fillStyle; g.lineWidth = 5; g.beginPath(); g.ellipse(22, 46, 11, 8, -0.4, 0, TAU); g.fill(); g.beginPath(); g.moveTo(32, 44); g.lineTo(32, 8); g.stroke(); g.beginPath(); g.moveTo(32, 8); g.quadraticCurveTo(46, 16, 48, 30); g.stroke(); }));
    every(fx, 0.4, () => fx.P.emit({ map: nt[Math.random() < 0.3 ? 1 : 0], x: rnd(-0.4, 0.4), y: 0.6, z: rnd(-0.05, 0.2), vy: rnd(0.22, 0.32), sway: 0.25, life: 3.4, size: rnd(0.14, 0.2), grow: 0.3, color: '#ffffff', alpha: 1, fadeIn: 0.12 }));
    trees(fx, 5, 'tree_birch');
  });

  use('dance', ['person_f', 'person_m'], fx => {
    ground(fx.root, '#86935C');
    const ring = new THREE.Group(); fx.root.add(ring);
    ['#C8302E', '#E07A20', '#C8302E', '#D8A020', '#C8302E', '#E07A20', '#B02848', '#D8A020'].forEach((c, i) => {
      const a = (i / 8) * TAU, p = person(fx, 'f', Math.cos(a) * 0.45, Math.sin(a) * 0.45, c, { clip: 'dance', speed: 1.1, cloth2: '#FFFFFF', hat: '#C9B23C', s: 1.2 });
      fx.root.remove(p.group); ring.add(p.group); p.group.rotation.y = -a + Math.PI / 2 + 0.6; pop(fx, p.group, 0.2 + i * 0.08, 1.2);
    });
    const piper = person(fx, 'm', 0, 0, '#2F3E34', { clip: 'idle', s: 1.25 });
    tick(fx, t => { ring.rotation.y = t * 0.6; ring.children.forEach(ch => { ch.rotation.y -= 0; }); });
    const note = canvasTex(64, 64, g => { g.fillStyle = '#9E3039'; g.strokeStyle = g.fillStyle; g.lineWidth = 5; g.beginPath(); g.ellipse(22, 46, 11, 8, -0.4, 0, TAU); g.fill(); g.beginPath(); g.moveTo(32, 44); g.lineTo(32, 8); g.stroke(); });
    every(fx, 0.5, () => fx.P.emit({ map: note, x: rnd(-0.1, 0.1), y: 0.5, z: 0, vy: 0.25, sway: 0.25, life: 3, size: 0.13, color: '#ffffff', alpha: 1 }));
  });

  use('crowdFlags', ['person_m', 'podium'], fx => {
    ground(fx.root, '#8A8E70');
    place(fx, 'podium', { pos: [0, 0.02, -0.5] });
    const sp = person(fx, 'm', 0, -0.5, '#3A3A3E', { clip: 'cheer', speed: 0.5 }); sp.group.position.y = 0.13;
    cloth(fx, fx.root, 0.32, 0.5, -0.55, LV, 0.3, 0.15); mesh(new THREE.CylinderGeometry(0.008, 0.009, 0.5, 6), M('#E8E6E0'), fx.root, 0.31, 0.27, -0.55);
    const tex = stripesTex(LV, 32, 16);
    for (let i = 0; i < 24; i++) {
      const a = Math.PI * 0.08 + (i / 23) * Math.PI * 0.84, r = 0.38 + (i % 3) * 0.14 + rnd(-0.03, 0.03);
      const p = person(fx, i % 3 === 0 ? 'f' : i % 5 === 0 ? 's' : 'm', Math.cos(a) * r, -0.45 + Math.sin(a) * r, PCOL[i % 6], { look: [0, -0.5], clip: 'cheer', speed: rnd(0.6, 1.0) });
      const arm = p.node('arm_R');
      if (arm && i % 2 === 0) { const st = new THREE.Group(); st.position.set(0, -0.12, 0); arm.add(st);
        mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.16, 4), M('#ddd'), st, 0, 0.08, 0);
        const fl = mesh(new THREE.PlaneGeometry(0.1, 0.05), M('#fff', { map: tex, side: THREE.DoubleSide }), st, 0.05, 0.14, 0); fl.castShadow = false; }
      pop(fx, p.group, 0.2 + i * 0.05);
    }
  });

  use('chain', ['person_m'], fx => {
    ground(fx.root, '#7F8C57');
    const road = mesh(new THREE.PlaneGeometry(2.0, 0.22).rotateX(-Math.PI / 2), M('#8E8A80', { flatShading: false }), fx.root, 0, 0.024, 0); road.rotation.y = 0.35; road.castShadow = false;
    const dir = v3(Math.cos(0.35), 0, -Math.sin(0.35)), side = v3(Math.sin(0.35), 0, Math.cos(0.35)).multiplyScalar(0.16);
    for (let i = 0; i < 15; i++) {
      const p = dir.clone().multiplyScalar(-0.84 + i * 0.12).add(side);
      const f = person(fx, i % 3 === 1 ? 'f' : 'm', p.x, p.z, PCOL[i % 6], { clip: 'link', speed: 1, cloth2: '#E9E2D0', s: 0.001 });
      f.group.rotation.y = Math.atan2(side.x, side.z);
      fx.tl(gsap.to(f.group.scale, { x: 1, y: 1, z: 1, duration: 0.45, delay: 0.3 + i * 0.16, ease: 'back.out(2)' }));
      if (i % 2 === 0) { const c = glow('#FFB050', 0.12, 0); c.position.set(p.x + side.x * 0.4, 0.06, p.z + side.z * 0.4); fx.root.add(c); fx.tl(gsap.to(c.material, { opacity: 0.9, duration: 0.5, delay: 3 + i * 0.1 })); }
    }
    const ends = [dir.clone().multiplyScalar(-0.95).add(side), dir.clone().add(side).add(v3(0, 0, -0.14)), dir.clone().multiplyScalar(0.95).add(side)];
    [[['#0072CE', 1], ['#000000', 1], ['#FFFFFF', 1]], LV, [['#FDB913', 1], ['#006A44', 1], ['#C1272D', 1]]].forEach((l, k) => {
      mesh(new THREE.CylinderGeometry(0.008, 0.009, 0.5, 6), M('#E8E6E0'), fx.root, ends[k].x, 0.27, ends[k].z); cloth(fx, fx.root, ends[k].x + 0.008, 0.5, ends[k].z, l, 0.2, 0.12); });
  });

  use('march', ['soldier', 'farmhouse', 'tree_spruce'], fx => {
    const winter = fx.e.id === 'latgale-1920';
    ground(fx.root, winter ? '#E8ECEE' : '#7F8C57');
    const road = mesh(new THREE.PlaneGeometry(1.9, 0.26).rotateX(-Math.PI / 2), M(winter ? '#C9CDD0' : '#9C9078', { flatShading: false }), fx.root, 0, 0.025, 0.1); road.castShadow = false;
    const col = new THREE.Group(); fx.root.add(col);
    for (let r = 0; r < 5; r++) for (let c = 0; c < 2; c++) {
      const s = person(fx, 's', 0, 0, winter ? '#6E6A5A' : '#5A6248', { clip: 'walk', speed: 1.0, offset: (c * 0.5 + r * 0.13) % 1, hat: winter ? '#5A5A50' : '#4E5A3E' });
      fx.root.remove(s.group); col.add(s.group); s.group.position.set(-r * 0.16, 0.02, c * 0.12 - 0.06); s.group.rotation.y = Math.PI / 2;
    }
    mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.36, 5), M('#E8E6E0'), col, 0.14, 0.2, 0); cloth(fx, col, 0.146, 0.36, 0, LV, 0.22, 0.11);
    const st = { x: -0.9 }; fx.tl(gsap.fromTo(st, { x: -0.6 }, { x: 1.2, duration: 9, ease: 'none', repeat: -1 }));
    tick(fx, () => { col.position.set(st.x, 0, 0.1); col.visible = st.x < 1.05; });
    if (winter) { snow(fx, 0.035); trees(fx, 7, 'tree_spruce_snow'); }
    else { place(fx, 'farmhouse', { pos: [0.15, 0.02, -0.45] }); trees(fx, 5); }
  });

  use('strike', ['factory', 'person_m'], fx => {
    ground(fx.root, '#8A8670');
    place(fx, 'factory', { pos: [-0.05, 0.02, -0.55] });
    every(fx, 0.18, () => fx.P.emit({ x: 0.2, y: 0.84, z: -0.55, vx: 0.06, vy: 0.22, drag: 0.3, life: 3, size: 0.1, grow: 3, color: '#5E5A56', alpha: 0.55, fadeIn: 0.15 }));
    const curve = new THREE.CatmullRomCurve3(Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * TAU; return v3(Math.cos(a) * 0.6, 0, Math.sin(a) * 0.32 + 0.15); }), true);
    const walkers = [];
    for (let i = 0; i < 12; i++) {
      const f = person(fx, 'm', 0, 0, ['#3E3A34', '#4A4038', '#2F2F33'][i % 3], { clip: 'walk', speed: 0.9, cloth2: '#B3263A', hat: '#2A2622' });
      if (i % 4 === 0) { const arm = f.node('arm_R'); const st = new THREE.Group(); arm.add(st); mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.3, 4), M('#ddd'), st, 0, 0.1, 0); const fl = mesh(new THREE.PlaneGeometry(0.16, 0.1), M('#B3263A', { side: THREE.DoubleSide, flatShading: false }), st, 0.08, 0.2, 0); fl.castShadow = false; }
      walkers.push(f.group);
    }
    const st = { s: 0 }; fx.tl(gsap.to(st, { s: 1, duration: 1.5 })); let u = 0;
    tick(fx, (t, dt) => { u = (u + dt * 0.035 * st.s) % 1; walkers.forEach((f, i) => { const k = (u + i / 12) % 1, p = curve.getPointAt(k), d = curve.getTangentAt(k); f.position.set(p.x, 0.02, p.z); f.rotation.y = Math.atan2(d.x, d.z); f.visible = st.s > i / 12; }); });
  });

  /* ---------- transports un tehnika ---------- */
  function railbed(fx, ang, len = 1.9, z = 0.05) {
    for (let i = -12; i <= 12; i++) { const p = v3(Math.cos(ang), 0, -Math.sin(ang)).multiplyScalar(i * 0.075); const s = mesh(new THREE.BoxGeometry(0.025, 0.01, 0.12), M('#4A3E34'), fx.root, p.x, 0.03, p.z + z); s.rotation.y = ang; s.castShadow = false; }
    [-0.035, 0.035].forEach(o => { const r = mesh(new THREE.BoxGeometry(len, 0.01, 0.01), M('#555'), fx.root, 0, 0.04, z + o); r.rotation.y = ang; r.castShadow = false; });
  }
  use('wagons', ['loco_black', 'wagon_box'], fx => {
    const winter = fx.e.id === 'deportacijas-1949';
    ground(fx.root, winter ? '#DDE2E4' : '#6E7A54');
    const ang = Math.atan2(0.55, 1), dir = v3(1, 0, -0.55).normalize();
    railbed(fx, ang);
    const train = new THREE.Group(); train.rotation.y = ang; fx.root.add(train);
    const loco = place(fx, 'loco_black', { parent: train, pos: [0.36, 0, 0], clip: 'roll', speed: 0.6 }); const cars = [loco];
    for (let i = 0; i < 4; i++) cars.push(place(fx, 'wagon_box', { parent: train, pos: [0.1 - i * 0.26, 0, 0], clip: 'roll', speed: 0.6, ry: i % 2 ? 0 : 0 }));
    const mats = []; train.traverse(o => { if (o.material) { o.material = o.material.clone(); o.material.userData.shared = false; o.material.transparent = true; mats.push(o.material); } });
    const st = { s: -0.6 }; fx.tl(gsap.fromTo(st, { s: -0.6 }, { s: 1.3, duration: 14, ease: 'none', repeat: -1 }));
    const sm = loco.node('anchor_smoke'), tmp = v3(0, 0, 0);
    tick(fx, () => { const p = dir.clone().multiplyScalar(st.s); train.position.set(p.x, 0, p.z + 0.05); const a = Math.max(0, Math.min(1, (1.25 - st.s) / 0.35)) * Math.min(1, (st.s + 0.6) / 0.2); mats.forEach(m => { m.opacity = a; }); });
    every(fx, 0.22, () => { sm.getWorldPosition(tmp); fx.root.worldToLocal(tmp); fx.P.emit({ x: tmp.x, y: tmp.y + 0.03, z: tmp.z, vx: -0.05, vy: 0.18, drag: 0.4, life: 2.4, size: 0.08, grow: 3, color: '#8E8C88', alpha: 0.5, fadeIn: 0.1 }); });
    person(fx, 'm', 0.45, 0.42, '#3A3A3E', { look: [0, 0], clip: 'idle' });
    const c = new THREE.Group(); c.position.set(0.58, 0.02, 0.5); fx.root.add(c);
    mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.12, 10), M('#F1E8D4', { flatShading: false }), c, 0, 0.06, 0);
    const fl = glow('#FFAA40', 0.2, 0.8); fl.position.y = 0.15; c.add(fl); tick(fx, t => { fl.material.opacity = 0.65 + Math.sin(t * 13) * 0.15; });
    if (winter) { snow(fx, 0.03); trees(fx, 5, 'tree_spruce_snow'); } else trees(fx, 5);
  });

  use('train', ['loco_narrow', 'wagon_coach', 'tree_spruce'], fx => {
    ground(fx.root, '#7F8C57');
    const curve = new THREE.CatmullRomCurve3(Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * TAU; return v3(Math.cos(a) * 0.62, 0.04, Math.sin(a) * 0.36); }), true);
    mesh(new THREE.TubeGeometry(curve, 120, 0.012, 4, true), M('#4A3E36'), fx.root).castShadow = false;
    for (let i = 0; i < 48; i++) { const p = curve.getPointAt(i / 48), d = curve.getTangentAt(i / 48), s = mesh(new THREE.BoxGeometry(0.02, 0.01, 0.08), M('#6B5340'), fx.root, p.x, 0.03, p.z); s.rotation.y = Math.atan2(-d.z, d.x); s.castShadow = false; }
    const cars = [place(fx, 'loco_narrow', { clip: 'roll', speed: 0 }), place(fx, 'wagon_coach', { clip: 'roll', speed: 0, colors: { body: '#3E6B4A' } }), place(fx, 'wagon_coach', { clip: 'roll', speed: 0, colors: { body: '#6E5A3A' } })];
    trees(fx, 7, 'tree_spruce', 0.78, 0.98, false);
    const st = { s: 0 }; fx.tl(gsap.to(st, { s: 1, duration: 2, ease: 'power2.inOut' }));
    const sm = cars[0].node('anchor_smoke'), tmp = v3(0, 0, 0); let u = 0, acc = 0;
    fx.idle = (t, dt) => {
      u = (u + dt * 0.09 * st.s) % 1; cars.forEach((c, i) => { const k = (u - i * 0.085 + 1) % 1, p = curve.getPointAt(k), d = curve.getTangentAt(k); c.group.position.set(p.x, 0.02, p.z); c.group.rotation.y = Math.atan2(-d.z, d.x); c.mixer && c.actions.roll && (c.actions.roll.timeScale = 4 * st.s); });
      acc += dt; if (acc > 0.15 && st.s > 0.3) { acc = 0; sm.getWorldPosition(tmp); fx.root.worldToLocal(tmp); fx.P.emit({ x: tmp.x, y: tmp.y + 0.03, z: tmp.z, vx: rnd(-0.03, 0.03), vy: 0.25, drag: 0.4, life: 2, size: 0.07, grow: 3, color: '#E8E6E0', alpha: 0.8, fadeIn: 0.1 }); }
    };
  });

  use('armoredTrain', ['loco_armored', 'armored_car'], fx => {
    ground(fx.root, '#7E8456'); railbed(fx, 0, 1.8, 0);
    const train = new THREE.Group(); fx.root.add(train);
    const loco = place(fx, 'loco_armored', { parent: train, pos: [0.3, 0, 0], clip: 'roll', speed: 1 });
    const car = place(fx, 'armored_car', { parent: train, pos: [-0.12, 0, 0], clip: 'roll', speed: 1 });
    const fl = car.node('anchor_flag'); cloth(fx, car.group, fl.position.x, fl.position.y, fl.position.z, LV, 0.12, 0.06);
    const st = { x: -0.5 }; fx.tl(gsap.to(st, { x: 0.5, duration: 4, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
    const barrel = car.node('turret'), muz = car.node('anchor_muzzle'), tmp = v3(0, 0, 0), sm = loco.node('anchor_smoke');
    tick(fx, t => { train.position.x = st.x; barrel.rotation.y = Math.sin(t * 0.7) * 0.5 + 0.6; });
    every(fx, 1.4, () => { muz.getWorldPosition(tmp); fx.root.worldToLocal(tmp); flashAt(fx, tmp, 0.5, '#FFC070'); smoke(fx.P, tmp, 3, { color: '#CFCAC0', alpha: 0.6 });
      const T = v3(rnd(-0.7, 0.7), 0.04, rnd(-0.75, -0.4)); fx.tl(gsap.delayedCall(0.4, () => { flashAt(fx, T, 0.6, '#FFB060'); dust(fx.P, T, 7, '#8A7A60'); sparks(fx.P, T, 8, '#FFB060', 1.2); })); });
    every(fx, 0.2, () => { sm.getWorldPosition(tmp); fx.root.worldToLocal(tmp); fx.P.emit({ x: tmp.x, y: tmp.y + 0.03, z: tmp.z, vy: 0.2, drag: 0.4, life: 2, size: 0.07, grow: 3, color: '#4E4A46', alpha: 0.6, fadeIn: 0.1 }); });
    trees(fx, 5);
  });

  use('tanks', ['tank', 'tree_spruce'], fx => {
    const oc = fx.e.id === 'okupacija-1940';
    ground(fx.root, '#7A7E56');
    const T = [[0.15, 0], [-0.25, 2.5]].map(([z, delay]) => { const t = place(fx, 'tank', { clip: 'drive', speed: 1.5, colors: { armor: oc ? '#5E6448' : '#4E5642' }, s: 1.2 }); return { t, z, delay, x: -1 }; });
    const tmp = v3(0, 0, 0);
    tick(fx, (tm, dt) => T.forEach(o => {
      if (tm < o.delay) { o.t.group.visible = false; return; }
      o.t.group.visible = true; o.x += dt * 0.18; if (o.x > 1.1) o.x = -1.1;
      o.t.group.position.set(o.x, 0.01 + Math.sin(tm * 20) * 0.002, o.z); o.t.node('turret').rotation.y = Math.sin(tm * 0.5 + o.z * 5) * 0.6;
      if (Math.random() < dt * 8) dust(fx.P, v3(o.x - 0.25, 0.04, o.z), 1, '#A0927A');
    }));
    every(fx, 1.3, () => { const o = T[Math.floor(Math.random() * 2)]; if (!o.t.group.visible) return; o.t.node('anchor_muzzle').getWorldPosition(tmp); fx.root.worldToLocal(tmp); flashAt(fx, tmp, 0.55, '#FFC070'); smoke(fx.P, tmp, 3, { color: '#BDB8AE', alpha: 0.6 });
      if (fx.e.id === 'kurzeme-1944') { const p = v3(rnd(-0.8, 0.8), 0.05, rnd(-0.8, -0.4)); fx.tl(gsap.delayedCall(0.35, () => { flashAt(fx, p, 0.7, '#FFB060'); dust(fx.P, p, 8, '#6E6050'); })); } });
    trees(fx, 7);
  });

  use('cannons', ['cannon', 'bastion', 'soldier'], fx => {
    ground(fx.root, '#7E8456');
    const D = Debris(); fx.parts.push(D);
    const wall = place(fx, 'bastion'), bricks = brickify(wall);
    bricks.forEach((m, i) => { m.scale.setScalar(0.001); fx.tl(gsap.to(m.scale, { x: 1, y: 1, z: 1, duration: 0.4, delay: i * 0.015, ease: 'back.out(2)' })); });
    const a = wall.node('anchor_flag'); const flg = new THREE.Group(); flg.position.set(a.position.x, a.position.y - 0.15, a.position.z); fx.root.add(flg);
    cloth(fx, flg, 0.004, 0.15, 0, fx.e.id === 'bermontiade-1919' ? LV : [['#FFFFFF', 1], ['#C8202E', 1]], 0.2, 0.1);
    const guns = [];
    [-0.42, 0, 0.42].forEach(x => {
      const g = place(fx, 'cannon', { pos: [x, 0.02, 0.45], ry: Math.PI / 2, s: 1.2 });
      g.group.scale.setScalar(0.001); fx.tl(gsap.to(g.group.scale, { x: 1.2, y: 1.2, z: 1.2, duration: 0.6, delay: 0.5 + x * 0.3 + 0.2, ease: 'back.out(2)' }));
      guns.push({ g, x, barrel: g.node('barrel') });
      person(fx, 's', x + 0.17, 0.42, '#3A4E7A', { look: [x, -0.5], clip: 'idle', hat: '#2E2A26', pants: '#2A2A30' });
    });
    let n = 0; const tmp = v3(0, 0, 0);
    every(fx, 1.1, () => {
      const G = guns[n++ % 3]; G.g.node('anchor_muzzle').getWorldPosition(tmp); fx.root.worldToLocal(tmp); const muzzle = tmp.clone();
      fx.tl(gsap.fromTo(G.g.group.position, { z: 0.54 }, { z: 0.45, duration: 0.7, ease: 'power2.out' }));
      fx.tl(gsap.fromTo(G.barrel.rotation, { z: 0.12 }, { z: 0, duration: 0.7, ease: 'power2.out' }));
      flashAt(fx, muzzle, 0.6, '#FFC070'); smoke(fx.P, muzzle, 5, { color: '#D8D4CC', alpha: 0.7 });
      const Tg = v3(rnd(-0.35, 0.4), rnd(0.1, 0.35), -0.5), ball = mesh(new THREE.SphereGeometry(0.025, 8, 6), M('#222'), fx.root); ball.castShadow = false; const o = { u: 0 };
      fx.tl(gsap.to(o, { u: 1, duration: 0.55, ease: 'none', onUpdate: () => { ball.position.lerpVectors(muzzle, Tg, o.u); ball.position.y += Math.sin(Math.PI * o.u) * 0.35; },
        onComplete: () => { fx.root.remove(ball); flashAt(fx, Tg, 0.7, '#FFB060'); sparks(fx.P, Tg, 12, '#FFB060', 1.4); dust(fx.P, Tg, 4, '#B8AE9C');
          bricks.forEach(m => { if (!m.userData.flying && m.position.distanceTo(Tg) < 0.18) D.add(m, v3(rnd(-0.5, 0.5), rnd(0.4, 1), rnd(0.1, 0.6)), v3(rnd(-6, 6), rnd(-3, 3), rnd(-6, 6))); }); } }));
    });
  });

  use('joust', ['knight'], fx => {
    ground(fx.root, '#8A8F5A');
    mesh(new THREE.BoxGeometry(1.6, 0.04, 0.02), M('#7A5232'), fx.root, 0, 0.14, 0);
    for (let i = 0; i < 6; i++) mesh(new THREE.BoxGeometry(0.025, 0.14, 0.025), M('#6B4A2E'), fx.root, -0.75 + i * 0.3, 0.07, 0);
    const mk = (z, colors, ry) => place(fx, 'knight', { colors, clip: 'gallop', speed: 1.1, s: 1.15 });
    const A = mk(0.12, { horse: '#4A3424', cloth: '#F2F0EA', cloth2: '#F2F0EA' }), K = mk(-0.12, { horse: '#D8D0C0', cloth: '#B3263A', cloth2: '#B3263A' });
    const st = { u: 0 }; fx.tl(gsap.to(st, { u: 1, duration: 3.2, ease: 'power1.in', repeat: -1, repeatDelay: 0.9 }));
    let hit = false;
    tick(fx, t => {
      const x = -0.85 + st.u * 1.7;
      A.group.position.set(x, 0, 0.14); A.group.rotation.y = 0; K.group.position.set(-x, 0, -0.14); K.group.rotation.y = Math.PI;
      if (st.u > 0.48 && st.u < 0.52 && !hit) { hit = true; const p = v3(0, 0.45, 0); flashAt(fx, p, 0.9); sparks(fx.P, p, 26, '#FFD27A', 2.2); for (let i = 0; i < 10; i++) fx.P.emit({ x: 0, y: 0.45, z: 0, vx: rnd(-0.8, 0.8), vy: rnd(0.3, 1.0), vz: rnd(-0.5, 0.5), g: -3, life: 1, size: 0.035, color: '#C9A87A', floor: 0.03 }); }
      if (st.u < 0.1) hit = false;
      if (Math.random() < 0.3) dust(fx.P, v3(x - 0.2, 0.03, 0.14), 1, '#B9A98A');
    });
    trees(fx, 5);
  });

  /* ---------- ēkas un priekšmeti ---------- */
  use('bells', ['church'], fx => {
    ground(fx.root, '#7F8C57');
    const ch = place(fx, 'church'); pop(fx, ch.group, 0.2, 1, 'back.out(1.3)', 1.0);
    const bell = ch.node('bell'), rings = [];
    for (let i = 0; i < 4; i++) { const r = mesh(new THREE.TorusGeometry(0.2, 0.006, 6, 40), B('#FFF4D0', { transparent: true, opacity: 0, depthWrite: false }), fx.root, 0.3, 0.86, 0.06); r.castShadow = false; rings.push({ r, t: 9 }); }
    let ri = 0, last = 0;
    tick(fx, (t, dt) => { const s = Math.sin(t * 2.6); bell.rotation.x = s * 0.7; if (Math.sign(s) !== last) { last = Math.sign(s); rings[ri++ % 4].t = 0; }
      rings.forEach(o => { o.t += dt; const k = Math.min(1, o.t / 1.8); o.r.scale.setScalar(0.3 + k * 3.2); o.r.material.opacity = 0.7 * (1 - k); }); });
    trees(fx, 5, 'tree_oak');
  });

  use('basilica', ['basilica', 'person_f'], fx => {
    ground(fx.root, '#86935C');
    const b = place(fx, 'basilica', { pos: [0, 0.02, -0.25] }); b.group.scale.set(1, 0.001, 1); fx.tl(gsap.to(b.group.scale, { y: 1, duration: 1.6, delay: 0.3, ease: 'power3.out' }));
    for (let i = 0; i < 12; i++) { const a = Math.PI * 0.15 + (i / 11) * Math.PI * 0.7, r = 0.55 + (i % 2) * 0.12;
      const p = person(fx, i % 2 ? 'f' : 'm', Math.cos(a) * r, Math.sin(a) * r * 0.8, ['#E8E2D4', '#3E4A5A', '#6A4A3A', '#2F3E34'][i % 4], { look: [0, -0.25], clip: 'idle', cloth2: '#F2ECDD' }); pop(fx, p.group, 1.6 + i * 0.1); }
    every(fx, 0.12, t => { if (t > 2) fx.P.emit({ x: rnd(-0.3, 0.3), y: rnd(0.9, 1.1), z: rnd(-0.4, -0.1), vy: rnd(0.05, 0.15), life: 1.6, size: 0.03, color: '#FFE6A0', add: true }); });
  });

  use('manorFire', ['manor', 'person_m'], fx => {
    ground(fx.root, '#7E8456');
    const m = place(fx, 'manor', { pos: [0, 0.02, -0.1] }), roof = m.node('roof'), fires = [];
    [[-0.3, 0.42], [0.25, 0.4], [0, 0.5], [-0.38, 0.2], [0.36, 0.2]].forEach(([x, y], i) => fx.tl(gsap.delayedCall(1 + i * 0.7, () => { fires.push(v3(x, y, -0.1)); flashAt(fx, v3(x, y, -0.05), 0.5, '#FFB060'); })));
    fx.tl(gsap.delayedCall(5, () => { roof.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.userData.shared = false; o.material.color.copy(lin('#2E2A26')); } });
      fx.tl(gsap.to(roof.position, { y: 0.22, duration: 0.7, ease: 'power3.in', onComplete: () => { sparks(fx.P, v3(0, 0.35, -0.1), 40, '#FFB060', 1.6); dust(fx.P, v3(0, 0.3, -0.1), 10, '#6E655C'); } })); fx.tl(gsap.to(roof.rotation, { z: 0.12, duration: 0.7 })); }));
    every(fx, 0.06, () => fires.forEach(p => { fx.P.emit({ x: p.x + rnd(-0.05, 0.05), y: p.y, z: p.z + rnd(-0.05, 0.05), vy: rnd(0.35, 0.65), life: rnd(0.4, 0.65), size: rnd(0.12, 0.18), grow: -0.6, color: Math.random() < 0.5 ? '#FF8A2A' : '#FFD06A', add: true });
      if (Math.random() < 0.3) fx.P.emit({ x: p.x, y: p.y + 0.15, z: p.z, vx: rnd(0, 0.08), vy: rnd(0.25, 0.4), drag: 0.3, life: 3, size: 0.14, grow: 3, color: '#3E3A36', alpha: 0.55, fadeIn: 0.2 }); }));
    [[-0.65, 0.45], [0.66, 0.4], [0.5, 0.62]].forEach(([x, z]) => person(fx, 'm', x, z, '#4A4038', { look: [0, 0], clip: 'cheer', speed: 0.6, hat: '#2A2622' }));
    trees(fx, 4, 'tree_oak');
  });

  use('crown', ['crown', 'podium'], fx => {
    ground(fx.root, '#7F8C57');
    mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.3, 12), M('#D8D0C0'), fx.root, 0, 0.17, 0);
    mesh(new THREE.BoxGeometry(0.34, 0.07, 0.34), M('#8E2A35', { flatShading: false }), fx.root, 0, 0.355, 0);
    const c = place(fx, 'crown', { pos: [0, 1.4, 0] }); c.group.scale.setScalar(1.2);
    fx.tl(gsap.to(c.group.position, { y: 0.4, duration: 2.8, delay: 0.5, ease: 'power3.inOut', onComplete: () => { flashAt(fx, v3(0, 0.5, 0), 0.9, '#FFE6A0'); sparks(fx.P, v3(0, 0.5, 0), 26, '#FFE08A', 1.4); } }));
    [[-0.62, [['#B3263A', 1], ['#FFFFFF', 1]]], [0.58, [['#FFFFFF', 1], ['#2F5A9E', 1]]]].forEach(([x, l]) => { mesh(new THREE.CylinderGeometry(0.008, 0.009, 0.7, 6), M('#E8E6E0'), fx.root, x, 0.37, -0.1); cloth(fx, fx.root, x + 0.008, 0.7, -0.1, l, 0.3, 0.16); });
    tick(fx, t => { c.group.rotation.y = t * 0.6; });
    every(fx, 0.12, () => { const a = rnd(0, TAU); fx.P.emit({ x: Math.cos(a) * 0.25, y: c.group.position.y + 0.1, z: Math.sin(a) * 0.25, vy: rnd(0.1, 0.3), life: 1.4, size: rnd(0.025, 0.045), color: '#FFD87A', add: true }); });
  });

  use('dish', ['dish'], fx => {
    ground(fx.root, '#7F8C57');
    const d = place(fx, 'dish'), turn = d.node('turn'), tilt = d.node('tilt'), rings = [];
    for (let i = 0; i < 3; i++) { const r = mesh(new THREE.RingGeometry(0.16, 0.19, 32).rotateX(-Math.PI / 2), B('#B3263A', { transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }), turn, 0, 0.5, 0); r.castShadow = false; rings.push({ r, t: i * 0.7 }); }
    d.group.scale.y = 0.001; fx.tl(gsap.to(d.group.scale, { y: 1, duration: 1.1, ease: 'back.out(1.5)' }));
    tilt.rotation.x = 0.2; fx.tl(gsap.to(tilt.rotation, { x: 0.75, duration: 3, delay: 0.8, ease: 'power2.inOut', yoyo: true, repeat: -1, repeatDelay: 1.5 }));
    fx.idle = (t, dt) => { turn.rotation.y = t * 0.25; rings.forEach(o => { o.t += dt; if (o.t > 2.1) o.t = 0; const k = o.t / 2.1; o.r.position.y = 0.6 + k * 0.9; o.r.scale.setScalar(1 + k * 2.2); o.r.material.opacity = 0.8 * (1 - k); }); };
    trees(fx, 5);
  });

  use('cabinet', ['cabinet', 'person_m'], fx => {
    ground(fx.root, '#8A7A60');
    const c = place(fx, 'cabinet', { pos: [0, 0.02, -0.05] }); const dr = [];
    c.root.traverse(o => { if (/^drawer_\d_\d$/.test(o.name)) dr.push(o); });
    const card = canvasTex(64, 40, g => { g.fillStyle = '#F4ECD8'; g.fillRect(0, 0, 64, 40); g.strokeStyle = 'rgba(60,40,25,.8)'; g.lineWidth = 2; for (let y = 8; y < 36; y += 7) { g.beginPath(); g.moveTo(6, y); g.lineTo(58, y); g.stroke(); } });
    every(fx, 0.45, () => { const d = dr[Math.floor(Math.random() * dr.length)], y0 = d.position.y; if (d.userData.busy) return; d.userData.busy = 1;
      fx.tl(gsap.timeline({ onComplete: () => { d.userData.busy = 0; } }).to(d.position, { z: d.position.z - 0.1, duration: 0.35, ease: 'power2.out' }).to(d.position, { z: d.position.z, duration: 0.5, ease: 'power2.inOut' }, '+=0.9'));
      fx.P.emit({ map: card, x: d.position.x, y: y0 + 0.04, z: 0.18, vx: rnd(-0.12, 0.12), vy: rnd(0.25, 0.4), vz: rnd(0.05, 0.15), sway: 0.25, drag: 0.4, life: 3.6, size: 0.12, color: '#ffffff', alpha: 1, fadeIn: 0.1 }); });
    person(fx, 'f', 0.55, 0.3, '#9E3039', { look: [0, 0], clip: 'idle', cloth2: '#F2ECDD' });
    place(fx, 'bench', { pos: [-0.55, 0.02, 0.3], s: 2 });
  });

  use('press', ['press', 'person_m'], fx => {
    ground(fx.root, '#8A7A60');
    const p = place(fx, 'press'), screw = p.node('screw'), platen = p.node('platen');
    const pageTex = canvasTex(128, 96, g => { g.fillStyle = '#F4ECD8'; g.fillRect(0, 0, 128, 96); g.strokeStyle = 'rgba(70,45,25,.75)'; g.lineWidth = 2; for (let y = 12; y < 84; y += 7) { g.beginPath(); g.moveTo(10, y); g.lineTo(60 + Math.random() * 56, y); g.stroke(); } });
    let stackH = 0;
    const doPress = () => { fx.tl(gsap.timeline().to(platen.position, { y: 0.34, duration: 0.5, ease: 'power2.in' }).to(screw.rotation, { y: '+=' + Math.PI, duration: 0.5 }, 0)
      .call(() => { dust(fx.P, v3(0, 0.33, 0.12), 3, '#E9DFC8');
        const pg = mesh(new THREE.PlaneGeometry(0.3, 0.22).rotateX(-Math.PI / 2), M('#ffffff', { map: pageTex, side: THREE.DoubleSide }), fx.root, 0, 0.32, 0); pg.castShadow = false;
        const to = v3(0.55, 0.03 + stackH, 0.25); stackH += 0.012; const o = { u: 0 }, from = pg.position.clone();
        fx.tl(gsap.to(o, { u: 1, duration: 0.9, ease: 'power2.inOut', onUpdate: () => { pg.position.lerpVectors(from, to, o.u); pg.position.y += Math.sin(Math.PI * o.u) * 0.35; pg.rotation.z = Math.sin(Math.PI * o.u) * 0.6; } })); })
      .to(platen.position, { y: 0.5, duration: 0.6, ease: 'power2.out' }, '+=0.15')); };
    every(fx, 1.7, () => { if (stackH < 0.22) doPress(); });
    person(fx, 'm', -0.45, 0.2, '#3E3A34', { look: [0, 0], clip: 'idle' });
  });

  use('campfire', ['campfire', 'person_m'], fx => {
    ground(fx.root, '#7C8650'); place(fx, 'campfire');
    const pool = mesh(new THREE.CircleGeometry(0.75, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: dotTex(), color: lin('#FF9A40'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), fx.root, 0, 0.03, 0); pool.castShadow = false;
    [[-0.5, 0.1, '#6A5A44'], [0.48, 0.16, '#5A4A3A'], [0.05, -0.5, '#4A4038']].forEach(([x, z, c], i) => { const p = person(fx, i === 1 ? 'f' : 'm', x, z, c, { look: [0, 0], clip: 'idle', speed: 0.6, s: 1.1 }); pop(fx, p.group, 0.4 + i * 0.3, 1.1); });
    const on = { k: 0 }; fx.tl(gsap.to(on, { k: 1, duration: 1.6, delay: 0.3 })); let acc = 0;
    fx.idle = (t, dt) => { pool.material.opacity = (0.32 + Math.sin(t * 9) * 0.05) * on.k; acc += dt;
      if (acc > 0.035 && on.k > 0.05) { acc = 0; fx.P.emit({ x: rnd(-0.06, 0.06), y: 0.12, z: rnd(-0.06, 0.06), vy: rnd(0.45, 0.8) * on.k, life: rnd(0.35, 0.6), size: rnd(0.12, 0.2) * on.k, grow: -0.7, color: Math.random() < 0.5 ? '#FF8A2A' : '#FFD06A', add: true });
        if (Math.random() < 0.15) fx.P.emit({ x: 0, y: 0.25, z: 0, vx: rnd(-0.2, 0.2), vy: rnd(0.6, 1.0), vz: rnd(-0.2, 0.2), life: 1.4, size: 0.025, color: '#FFC070', add: true, sway: 0.3 });
        if (Math.random() < 0.18) fx.P.emit({ x: 0, y: 0.4, z: 0, vx: rnd(-0.05, 0.05), vy: 0.3, drag: 0.3, life: 3, size: 0.12, grow: 3, color: '#6E6A64', alpha: 0.35, fadeIn: 0.2 }); } };
    trees(fx, 5);
  });

  use('candle', ['candle'], fx => {
    ground(fx.root, '#7A8458'); place(fx, 'candle');
    const flames = [];
    [[-0.22, -0.05, 0.3], [0.02, -0.05, 0.38], [0.24, -0.05, 0.26], [-0.06, 0.12, 0.17], [0.14, 0.12, 0.25]].forEach(([x, z, y], i) => {
      const fl = new THREE.Group(); fl.position.set(x, y + 0.035, z); fx.root.add(fl);
      mesh(new THREE.ConeGeometry(0.018, 0.06, 8), B('#FFC861'), fl).castShadow = false; fl.add(glow('#FFAA40', 0.3, 0.8)); fl.scale.setScalar(0.001); flames.push(fl);
      fx.tl(gsap.to(fl.scale, { x: 1, y: 1, z: 1, duration: 0.5, delay: 0.6 + i * 0.5, ease: 'back.out(3)' }));
    });
    const pool = mesh(new THREE.CircleGeometry(0.7, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: dotTex(), color: lin('#FFB060'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), fx.root, 0, 0.03, 0); pool.castShadow = false;
    fx.tl(gsap.to(pool.material, { opacity: 0.35, duration: 3, delay: 0.6 }));
    fx.idle = t => flames.forEach((f, i) => { if (f.scale.x > 0.9) { f.scale.y = 1 + Math.sin(t * 17 + i * 3) * 0.12 + Math.sin(t * 7.3 + i) * 0.08; f.children[1].material.opacity = 0.65 + Math.sin(t * 11 + i) * 0.15; } });
  });

  use('grow', ['tree_spruce', 'tree_birch', 'tree_oak'], fx => {
    ground(fx.root, '#7A8C50'); const ts = [];
    for (let i = 0; i < 14; i++) {
      const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * 0.75, k = Math.random(), nm = k < 0.5 ? 'tree_spruce' : k < 0.8 ? 'tree_birch' : 'tree_oak';
      const t = place(fx, nm, { pos: [Math.cos(a) * r, 0.02, Math.sin(a) * r * 0.8], ry: rnd(0, TAU) }); const sc = rnd(0.8, 1.3);
      t.group.scale.setScalar(0.001); fx.tl(gsap.to(t.group.scale, { x: sc, y: sc, z: sc, duration: 1.4, delay: 0.3 + i * 0.2, ease: 'elastic.out(1, 0.5)' })); ts.push(t.group);
    }
    let acc = 0;
    fx.idle = (t, dt) => { ts.forEach((g, i) => { g.rotation.z = Math.sin(t * 1.4 + i) * 0.035; }); acc += dt; if (acc > 0.3) { acc = 0; fx.P.emit({ x: rnd(-0.6, 0.6), y: rnd(0.3, 0.7), z: rnd(-0.4, 0.4), vy: -0.08, vx: 0.05, sway: 0.2, life: 3, size: 0.035, color: Math.random() < 0.5 ? '#8DB04A' : '#C8B848', alpha: 1 }); } };
  });

  use('flood', ['staburags', 'tree_spruce'], fx => {
    ground(fx.root, '#7F8C57');
    const cliff = place(fx, 'staburags', { pos: [0.1, 0, -0.05] }); trees(fx, 5);
    const w = mesh(new THREE.CircleGeometry(0.98, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (g, s) => { const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); gr.addColorStop(0, '#5A92B4'); gr.addColorStop(0.82, '#4E86A8'); gr.addColorStop(1, 'rgba(78,134,168,0)'); g.fillStyle = gr; g.fillRect(0, 0, s, s); }), transparent: true, roughness: 0.6, depthWrite: false }), fx.root, 0, 0.05, 0);
    w.castShadow = false; w.renderOrder = 5; w.scale.setScalar(0.001);
    const lv = { k: 0 }; fx.tl(gsap.to(w.scale, { x: 1, y: 1, z: 1, duration: 2.2, delay: 1.0, ease: 'power2.out' })); fx.tl(gsap.to(lv, { k: 1, duration: 6, delay: 1.6, ease: 'power1.inOut' }));
    let acc = 0;
    fx.idle = (t, dt) => { cliff.group.position.y = -0.72 * lv.k; cliff.group.rotation.z = Math.sin(t * 0.8) * 0.01 * lv.k; acc += dt;
      if (acc > 0.2 && lv.k > 0.02 && lv.k < 0.98) { acc = 0; const a = rnd(0, TAU); fx.P.emit({ x: 0.1 + Math.cos(a) * 0.3, y: 0.06, z: -0.05 + Math.sin(a) * 0.3, vx: Math.cos(a) * 0.05, vz: Math.sin(a) * 0.05, vy: 0.02, life: 1.4, size: 0.08, grow: 2.5, color: '#FFFFFF', alpha: 0.6 }); } };
  });

  use('trenches', ['soldier', 'sandbags', 'wire_post', 'tree_spruce_snow'], fx => {
    ground(fx.root, '#E8ECEE');
    const dirt = M('#6E5A44');
    const zig = [[-0.8, 0.1], [-0.45, 0.25], [-0.15, 0.05], [0.2, 0.22], [0.5, 0.02], [0.8, 0.18]];
    for (let i = 0; i < zig.length - 1; i++) {
      const [x1, z1] = zig[i], [x2, z2] = zig[i + 1], len = Math.hypot(x2 - x1, z2 - z1), a = Math.atan2(z2 - z1, x2 - x1);
      const t = mesh(new THREE.BoxGeometry(len + 0.06, 0.03, 0.12), dirt, fx.root, (x1 + x2) / 2, 0.025, (z1 + z2) / 2); t.rotation.y = -a;
      for (let k = 0; k < 3; k++) place(fx, 'sandbags', { pos: [x1 + (x2 - x1) * (k + 0.5) / 3, 0.02, z1 + (z2 - z1) * (k + 0.5) / 3 - 0.09], ry: -a, s: 1.1 });
    }
    for (let i = 0; i < 8; i++) place(fx, 'wire_post', { pos: [-0.75 + i * 0.21, 0.02, -0.25], s: 1.0 });
    [[-0.45, 0.25], [-0.15, 0.08], [0.2, 0.25], [0.5, 0.05]].forEach(([x, z], i) => { const p = person(fx, 's', x, z + 0.02, '#5A6248', { look: [x, -3], clip: 'idle', speed: 0.7 }); pop(fx, p.group, 0.3 + i * 0.2); });
    trees(fx, 6, 'tree_spruce_snow');
    every(fx, 1.6, () => { const x0 = rnd(-0.5, 0.5), fl = glow('#FFF4D0', 0.12); fl.position.set(x0, 0.2, -0.4); fx.root.add(fl);
      fx.tl(gsap.timeline({ onComplete: () => fx.root.remove(fl) }).to(fl.position, { y: 1.1, x: x0 + 0.1, duration: 1.2, ease: 'power2.out' }).to(fl.position, { y: 0.5, x: x0 + 0.3, duration: 3, ease: 'none' }).to(fl.material, { opacity: 0, duration: 0.8 }, '-=0.8')); });
    every(fx, 0.7, () => flashAt(fx, v3(rnd(-0.9, 0.9), 0.08, -0.85), rnd(0.2, 0.4), '#FF9A50'));
    snow(fx, 0.03);
  });

  use('sparkle', ['farmhouse'], fx => {
    ground(fx.root, '#7F8C57');
    const ring = mesh(new THREE.TorusGeometry(0.5, 0.012, 6, 64).rotateX(Math.PI / 2), B('#E2B85A'), fx.root, 0, 0.25, 0); ring.castShadow = false;
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, h = place(fx, 'farmhouse', { pos: [Math.cos(a) * 0.55, 0.02, Math.sin(a) * 0.55], ry: -a + Math.PI / 2 }); pop(fx, h.group, 0.3 + i * 0.12, 0.45, 'back.out(2)'); }
    let acc = 0; fx.idle = (t, dt) => { ring.rotation.y = t * 0.5; ring.position.y = 0.3 + Math.sin(t * 1.5) * 0.05; acc += dt; if (acc > 0.08) { acc = 0; const a = rnd(0, TAU); fx.P.emit({ x: Math.cos(a) * 0.5, y: 0.25, z: Math.sin(a) * 0.5, vy: rnd(0.2, 0.45), life: 1.6, size: rnd(0.03, 0.06), color: '#FFD87A', add: true }); } };
  });
  return {};
});
