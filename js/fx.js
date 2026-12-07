/* Notikumu animācijas kartē (Three.js + GSAP).
   Kad kamera pielido pie notikuma, blakus staram parādās maza 3D aina:
   cīņā krustojas zobeni, aplenkumā lido ugunslodes un brūk pils, celtniecībā pils tiek uzmūrēta,
   valsts notikumos tiek uzvilkts karogs, kultūrā skan dziesmas utt.
   Visi izmēri ir "vietējās vienībās": aina ir ~2 vienības plata, un scene.js to samazina. */
const FX = (() => {
  const TAU = Math.PI * 2;
  const lin = h => new THREE.Color(h).convertSRGBToLinear();
  const rnd = (a, b) => a + Math.random() * (b - a);

  // kurš notikums kādu animāciju saņem
  // (fx-more.js pievieno vēl daudzas animācijas – gandrīz katram notikumam sava)
  const BY_ID = {
    siege: ['jersika-1209', 'cesis-1577', 'riga-1710', 'zemgali-1290'],
    build: ['riga-1201', 'koknese-1209', 'turaida-1214', 'bauska-1443', 'sigulda-1207', 'dinaburga-1275', 'ventspils-1290'],
    buildWood: ['araisi', 'daugmale', 'grobina', 'ludza'],
    buildPalace: ['rundale-1736'],
    demolish: ['skrunda-1995'],
    flag: ['valka-1917', 'rezekne-1917'],
    fireworks: ['proklamesana-1918', 'neatkariba-1991', 'simtgade-2018'],
    scroll: ['kurzeme-1795', 'rlb-1868', 'mernieki-1879', 'valka-1435', 'altmarka-1629', 'miera-ligums-1920'],
    book: ['satversme-1922', 'lacplesis-1888', 'petrina-1775', 'politehnikums-1862', 'universitate-1919', 'gaismas-pils-2014'],
    press: ['bibele-1689', 'avizes-1822'],
    crown: ['hercogiste-1561'],
    chains: ['dzimtbusana-1817'],
    bells: ['reformacija-1522', 'ikskile-1185', 'doms-1211'],
    cabinet: ['dainas-1894'],
    boat: ['hanza-1282'],
    voyage: ['kolonijas-1651'],
    steamship: ['saratov-1919', 'karosta-1890'],
    nightBoats: ['laivas-1944'],
    lighthouse: ['ainazi-1864'],
    livhouse: ['mazirbe-1939'],
    notes: ['dziesmu-svetki-1873', 'dikli-1864', 'dziesmu-svetki-2003', 'lielais-dzintars-2015'],
    dance: ['suiti-2009'],
    candle: ['litene-1941', 'salaspils-1941', 'rumbula-1941'],
    wagons: ['deportacijas-1941', 'deportacijas-1949'],
    campfire: ['zvejnieki', 'barikades-1991', 'laukskola', 'sarnate'],
    amber: ['abora'],
    battle: ['durbe-1260'],
    joust: ['ergeme-1560'],
    cannons: ['zviedri-1621', 'bermontiade-1919', 'daugavpils-1810'],
    strike: ['revolucija-1905'],
    manorFire: ['tukums-1905'],
    trenches: ['ziemassvetku-kaujas-1916', 'naves-sala-1916'],
    armoredTrain: ['cesu-kaujas-1919'],
    march: ['latgale-1920', 'apversums-1934', 'strelnieki-1915'],
    tanks: ['okupacija-1940', 'kurzeme-1944'],
    crowdFlags: ['ltf-1988', 'brivibas-piemineklis-1935', 'helsinki-86', 'daugavpils-hes-1987'],
    chain: ['baltijas-cels-1989'],
    vote: ['deklaracija-1990'],
    stars: ['es-nato-2004', 'sengena-2007', 'eiro-2014'],
    grow: ['gauja-np-1973', 'kemeri-1997'],
    dish: ['irbene-1994', 'tv-tornis-1986'],
    flood: ['staburags-1966', 'kegums-1939', 'rigas-hes-1974'],
    train: ['banitis-1903', 'dzelzcels-1861'],
    basilica: ['aglona-1993'],
    waterfall: ['kuldiga-2023', 'kuldiga-tilts-1874']
  };
  // šīs ainas notiek uz ūdens (scene.js tās novieto jūrā vai ezerā)
  const WET = ['boat', 'voyage', 'steamship', 'nightBoats'];
  const FALLBACK = { war: 'battle', city: 'build', state: 'flag', culture: 'notes', repress: 'candle' };
  function typeFor(e) {
    for (const k in BY_ID) if (BY_ID[k].includes(e.id) && BUILD[k]) return k;
    return FALLBACK[e.cat] || 'sparkle';
  }
  const isWet = type => WET.includes(type);

  /* ---------- Palīgi ---------- */
  let DOT = null;
  function dotTex() {
    if (DOT) return DOT;
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return (DOT = new THREE.CanvasTexture(c));
  }
  function canvasTex(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t;
  }
  const M = (hex, o = {}) => new THREE.MeshStandardMaterial({ color: lin(hex), roughness: 0.78, metalness: 0, flatShading: true, ...o });
  const B = (hex, o = {}) => new THREE.MeshBasicMaterial({ color: lin(hex), toneMapped: false, ...o });
  function mesh(geo, mat, parent, x = 0, y = 0, z = 0) {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
    m.castShadow = true; m.receiveShadow = true;
    if (parent) parent.add(m);
    return m;
  }
  function ground(root, hex = '#7F8C57', r = 0.92) {
    const g = mesh(new THREE.CylinderGeometry(r, r + 0.04, 0.04, 40), M(hex, { flatShading: false, roughness: 1 }), root, 0, 0.0, 0);
    // apakšas disks ir paslēpts – ainas stāv tieši uz kartes zemes
    g.castShadow = false; g.visible = false; return g;
  }

  // vienkāršas daļiņas (dzirksteles, dūmi, putekļi, liesmas, notis)
  function Particles(parent) {
    const list = [];
    return {
      emit(o) {
        const mat = new THREE.SpriteMaterial({ map: o.map || dotTex(), color: lin(o.color || '#ffffff'), transparent: true, depthWrite: false,
          blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending, opacity: 0, toneMapped: !o.add });
        const s = new THREE.Sprite(mat); s.position.set(o.x || 0, o.y || 0, o.z || 0); s.scale.setScalar(o.size || 0.1);
        s.renderOrder = 6; parent.add(s);
        list.push({ s, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, life: 0, max: o.life || 1, size: o.size || 0.1, grow: o.grow || 0,
          g: o.g || 0, drag: o.drag || 0, a0: o.alpha ?? 1, fadeIn: o.fadeIn || 0.08, sway: o.sway || 0, ph: Math.random() * TAU, floor: o.floor ?? -9 });
      },
      update(dt) {
        for (let i = list.length - 1; i >= 0; i--) {
          const p = list[i]; p.life += dt;
          const k = p.life / p.max;
          if (k >= 1) { parent.remove(p.s); p.s.material.dispose(); list.splice(i, 1); continue; }
          p.vy += p.g * dt;
          const d = Math.max(0, 1 - p.drag * dt); p.vx *= d; p.vy *= d; p.vz *= d;
          p.s.position.x += (p.vx + Math.sin(p.life * 3 + p.ph) * p.sway) * dt;
          p.s.position.y += p.vy * dt; p.s.position.z += p.vz * dt;
          if (p.s.position.y < p.floor) { p.s.position.y = p.floor; p.vy *= -0.3; p.vx *= 0.5; p.vz *= 0.5; }
          p.s.scale.setScalar(p.size * (1 + p.grow * k));
          p.s.material.opacity = p.a0 * Math.min(1, k / p.fadeIn) * (1 - k);
        }
      }
    };
  }
  // krītoši ķieģeļi ar vienkāršu fiziku (gravitācija, atsitiens no zemes)
  function Debris() {
    const L = [];
    return {
      add(m, v, w) { if (m.userData.flying) return; m.userData.flying = true; L.push({ m, v, w }); },
      update(dt) {
        L.forEach(d => {
          if (d.rest) return;
          d.v.y -= 3.4 * dt;
          d.m.position.addScaledVector(d.v, dt);
          d.m.rotation.x += d.w.x * dt; d.m.rotation.y += d.w.y * dt; d.m.rotation.z += d.w.z * dt;
          const hh = (d.m.userData.h || 0.08) * 0.5 + 0.02;
          if (d.m.position.y < hh) {
            d.m.position.y = hh; d.v.y *= -0.3; d.v.x *= 0.5; d.v.z *= 0.5; d.w.multiplyScalar(0.45);
            if (Math.abs(d.v.y) < 0.12) d.rest = true;
          }
        });
      }
    };
  }
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

  // mazs cilvēciņš (koris, pūlis)
  function figure(parent, x, z, cloth, opts = {}) {
    const g = new THREE.Group(); g.position.set(x, 0.02, z); parent.add(g);
    mesh(new THREE.ConeGeometry(0.07, 0.22, 8), M(cloth), g, 0, 0.11, 0);
    mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.08, 8), M(opts.shirt || '#F1ECE0'), g, 0, 0.22, 0);
    mesh(new THREE.SphereGeometry(0.04, 10, 8), M('#E5BE98', { flatShading: false }), g, 0, 0.3, 0);
    if (opts.wreath) { const w = mesh(new THREE.TorusGeometry(0.038, 0.011, 6, 14), M('#C9B23C'), g, 0, 0.33, 0); w.rotation.x = Math.PI / 2; }
    if (opts.hat) mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.04, 8), M(opts.hat), g, 0, 0.345, 0);
    return g;
  }
  function flashAt(fx, p, size = 0.9, color = '#FFE0A0') {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex(), color: lin(color), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    s.position.copy(p); s.renderOrder = 7; fx.root.add(s);
    fx.tl(gsap.fromTo(s.scale, { x: size * 0.2, y: size * 0.2 }, { x: size, y: size, duration: 0.25, ease: 'expo.out' }));
    fx.tl(gsap.fromTo(s.material, { opacity: 1 }, { opacity: 0, duration: 0.45, ease: 'power2.in', onComplete: () => fx.root.remove(s) }));
  }
  function sparks(P, p, n = 18, color = '#FFD27A', speed = 2.2) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, e = rnd(-0.2, 1.1), s = speed * rnd(0.5, 1);
      P.emit({ x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * Math.cos(e) * s, vy: Math.sin(e) * s, vz: Math.sin(a) * Math.cos(e) * s,
        g: -5, life: rnd(0.35, 0.7), size: rnd(0.03, 0.06), color, add: true, fadeIn: 0.01 });
    }
  }
  function smoke(P, p, n = 6, o = {}) {
    for (let i = 0; i < n; i++) P.emit({ x: p.x + rnd(-0.08, 0.08), y: p.y + rnd(0, 0.05), z: p.z + rnd(-0.08, 0.08),
      vx: rnd(-0.12, 0.12), vy: rnd(0.15, 0.4), vz: rnd(-0.12, 0.12), drag: 0.6, life: rnd(1.6, 2.8), size: rnd(0.15, 0.25), grow: 2.6,
      color: o.color || '#6F6A64', alpha: o.alpha ?? 0.55, fadeIn: 0.15 });
  }
  function dust(P, p, n = 5, color = '#B9A98A') {
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU;
      P.emit({ x: p.x, y: Math.max(0.04, p.y - 0.03), z: p.z, vx: Math.cos(a) * rnd(0.2, 0.5), vy: rnd(0.02, 0.15), vz: Math.sin(a) * rnd(0.2, 0.5),
        drag: 2.2, life: rnd(0.8, 1.4), size: rnd(0.08, 0.14), grow: 1.8, color, alpha: 0.6, fadeIn: 0.05 }); }
  }

  /* ---------- Pils no ķieģeļiem (celtniecībai un aplenkumam) ---------- */
  const PAL = {
    stone: { wall: '#BFB4A0', wall2: '#ACA08B', roof: '#A4473A', ground: '#7F8C57' },
    wood: { wall: '#8C6642', wall2: '#7A5636', roof: '#5E4A36', ground: '#7C8650' },
    palace: { wall: '#E8CF95', wall2: '#DDC386', roof: '#7A6658', ground: '#86935C' }
  };
  function castle(root, palName) {
    const P = PAL[palName], wallA = M(P.wall), wallB = M(P.wall2), roof = M(P.roof), dark = M('#3A322B');
    const bricks = [];
    const add = (geo, mat, x, y, z, h) => { const m = mesh(geo, mat, root, x, y, z); m.userData = { h, home: m.position.clone() }; bricks.push(m); return m; };
    const S = 0.5, T = 0.1, rh = 0.1, seg = 5, L = 1 / seg;
    for (let side = 0; side < 4; side++) for (let r = 0; r < 3; r++) for (let i = 0; i < seg; i++) {
      if (side === 0 && r < 2 && i === 2) continue;           // vārti
      const u = -S + L * (i + 0.5), along = side < 2;
      const x = along ? u : (side === 2 ? -S : S), z = along ? (side === 0 ? S : -S) : u;
      add(new THREE.BoxGeometry(along ? L * 0.97 : T, rh * 0.96, along ? T : L * 0.97), (r + i) % 2 ? wallA : wallB, x, rh * (r + 0.5), z, rh);
    }
    for (let side = 0; side < 4; side++) for (const i of [0, 2, 4]) {    // zobi
      const u = -S + L * (i + 0.5), along = side < 2;
      const x = along ? u : (side === 2 ? -S : S), z = along ? (side === 0 ? S : -S) : u;
      add(new THREE.BoxGeometry(along ? L * 0.55 : T * 1.02, 0.07, along ? T * 1.02 : L * 0.55), wallA, x, rh * 3 + 0.035, z, 0.07);
    }
    const g = add(new THREE.BoxGeometry(L * 0.92, rh * 1.9, 0.03), dark, 0, rh * 0.95, S + 0.02, rh * 1.9);   // vārtu durvis
    g.castShadow = false;
    const towerRows = palName === 'palace' ? 3 : 4;
    for (const [x, z] of [[-S, -S], [S, -S], [-S, S], [S, S]]) {
      for (let r = 0; r < towerRows; r++) add(new THREE.CylinderGeometry(0.13, 0.14, 0.096, 10), r % 2 ? wallA : wallB, x, 0.1 * (r + 0.5), z, 0.1);
      add(new THREE.ConeGeometry(0.18, 0.26, 10), roof, x, 0.1 * towerRows + 0.13, z, 0.26);
    }
    for (let r = 0; r < 5; r++) add(new THREE.BoxGeometry(0.36, 0.096, 0.3), r % 2 ? wallA : wallB, -0.06, 0.1 * (r + 0.5), -0.14, 0.1);
    add(new THREE.ConeGeometry(0.3, 0.28, 4).rotateY(Math.PI / 4), roof, -0.06, 0.5 + 0.14, -0.14, 0.28);
    return bricks;
  }
  function pennant(root, x, y, z) {
    const g = new THREE.Group(); g.position.set(x, y, z); root.add(g);
    mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.22, 5), M('#3B332C'), g, 0, 0.11, 0);
    const f = mesh(new THREE.PlaneGeometry(0.14, 0.07, 6, 1).translate(0.07, 0, 0), M('#9E3039', { side: THREE.DoubleSide, flatShading: false }), g, 0, 0.18, 0);
    g.scale.setScalar(0.001);
    return { g, f, base: f.geometry.attributes.position.array.slice() };
  }
  function waveCloth(cloth, base, t, amp, k = 9, sp = 5) {
    const p = cloth.geometry.attributes.position, a = p.array, w = cloth.geometry.parameters.width;
    for (let i = 0; i < a.length; i += 3) {
      const x = base[i] , u = Math.max(0, x / w);
      a[i + 2] = base[i + 2] + Math.sin(x * k / w * 1.6 - t * sp) * amp * u + Math.sin(base[i + 1] * 12 - t * 3) * amp * 0.25 * u;
    }
    p.needsUpdate = true; cloth.geometry.computeVertexNormals();
  }

  /* ---------- Animāciju veidotāji ---------- */
  const BUILD = {
    // divi zobeni sitas viens pret otru, pie katra sitiena – dzirksteles un zibsnis
    battle(fx) {
      ground(fx.root, '#8A8F5A');
      const steel = M('#D9DEE3', { metalness: 0.65, roughness: 0.28, flatShading: false }), gold = M('#C9A045', { metalness: 0.6, roughness: 0.35 }), grip = M('#4A3020');
      const bladeShape = new THREE.Shape();
      bladeShape.moveTo(-0.035, 0); bladeShape.lineTo(0.035, 0); bladeShape.lineTo(0.03, 0.78); bladeShape.lineTo(0, 0.9); bladeShape.lineTo(-0.03, 0.78); bladeShape.closePath();
      const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.014, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 1 }).translate(0, 0, -0.007);
      function sword(dir) {
        const pivot = new THREE.Group(); pivot.position.set(dir * 0.42, 0.3, 0.05); pivot.scale.setScalar(1.25); fx.root.add(pivot);
        const s = new THREE.Group(); pivot.add(s);
        mesh(bladeGeo, steel, s, 0, 0.11, 0);
        mesh(new THREE.BoxGeometry(0.26, 0.035, 0.05), gold, s, 0, 0.1, 0);
        mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.16, 8), grip, s, 0, 0.01, 0);
        mesh(new THREE.SphereGeometry(0.032, 10, 8), gold, s, 0, -0.08, 0);
        return pivot;
      }
      const L = sword(-1), R = sword(1);
      // vairogi uz zemes kā cīņas vieta
      const shieldGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.025, 16);
      const sh1 = mesh(shieldGeo, M('#8E2A35'), fx.root, -0.55, 0.05, 0.42); sh1.rotation.set(1.2, 0, 0.3);
      const sh2 = mesh(shieldGeo, M('#E7E2D4'), fx.root, 0.6, 0.05, 0.38); sh2.rotation.set(1.25, 0, -0.4);
      L.rotation.z = 0.4; R.rotation.z = -0.4;
      const tl = fx.tl(gsap.timeline({ repeat: -1, delay: 0.3 }));
      const hit = () => {
        const p = v3(0, 0.3 + 0.62 * Math.cos(0.72) + rnd(-0.03, 0.03), 0.06);
        sparks(fx.P, p, 22); flashAt(fx, p, 0.8); dust(fx.P, v3(rnd(-0.3, 0.3), 0.04, rnd(-0.1, 0.3)), 3);
      };
      tl.to(L.rotation, { z: 0.85, duration: 0.45, ease: 'power2.out' }, 0)
        .to(R.rotation, { z: -0.85, duration: 0.45, ease: 'power2.out' }, 0)
        .to(L.position, { x: -0.5, duration: 0.45, ease: 'power2.out' }, 0)
        .to(R.position, { x: 0.5, duration: 0.45, ease: 'power2.out' }, 0)
        .to(L.rotation, { z: -0.72, duration: 0.17, ease: 'power3.in' }, 0.5)
        .to(R.rotation, { z: 0.72, duration: 0.17, ease: 'power3.in' }, 0.5)
        .to([L.position, R.position], { x: (i) => (i ? 0.36 : -0.36), duration: 0.17, ease: 'power3.in' }, 0.5)
        .call(hit, null, 0.67)
        .to(L.rotation, { z: -0.35, duration: 0.4, ease: 'back.out(2.5)' }, 0.67)
        .to(R.rotation, { z: 0.35, duration: 0.4, ease: 'back.out(2.5)' }, 0.67)
        .to([L.position, R.position], { x: (i) => (i ? 0.42 : -0.42), duration: 0.4, ease: 'power2.out' }, 0.67)
        .to({}, { duration: 0.35 });
      fx.idle = t => { L.position.y = 0.3 + Math.sin(t * 2) * 0.01; R.position.y = 0.3 + Math.cos(t * 2) * 0.01; };
    },

    // pils tiek uzmūrēta ķieģelis pa ķieģelim
    build(fx, pal = 'stone') {
      ground(fx.root, PAL[pal].ground);
      const bricks = castle(fx.root, pal);
      bricks.sort((a, b) => a.userData.home.y - b.userData.home.y || a.userData.home.x - b.userData.home.x);
      const tl = fx.tl(gsap.timeline({ delay: 0.2 }));
      bricks.forEach((m, i) => {
        const h = m.userData.home, t0 = i * 0.022;
        m.position.y = h.y + 1.1 + Math.random() * 0.3; m.scale.setScalar(0.001);
        tl.to(m.scale, { x: 1, y: 1, z: 1, duration: 0.15 }, t0)
          .to(m.position, { y: h.y, duration: 0.55, ease: 'bounce.out' }, t0);
        if (i % 7 === 0) tl.call(() => dust(fx.P, h, 2, pal === 'wood' ? '#9A8460' : '#BDB09A'), null, t0 + 0.3);
      });
      const pn = pennant(fx.root, -0.06, 0.78, -0.14);
      tl.to(pn.g.scale, { x: 1, y: 1, z: 1, duration: 0.6, ease: 'back.out(2)' }, '+=0.1');
      fx.idle = t => waveCloth(pn.f, pn.base, t, 0.012);
    },
    buildWood(fx) { BUILD.build(fx, 'wood'); },
    buildPalace(fx) { BUILD.build(fx, 'palace'); },

    // aplenkums: ugunslodes trāpa pilij, ķieģeļi lido, pils sabrūk un dūmo
    siege(fx) {
      ground(fx.root, '#7C8452');
      const bricks = castle(fx.root, 'stone');
      const D = Debris(); fx.parts.push(D);
      const fires = [];
      const tl = fx.tl(gsap.timeline());
      bricks.forEach((m, i) => { m.scale.setScalar(0.001); tl.to(m.scale, { x: 1, y: 1, z: 1, duration: 0.35, ease: 'back.out(2)' }, i * 0.006); });
      const targets = [v3(-0.5, 0.36, 0.5), v3(0.28, 0.24, 0.5), v3(-0.06, 0.48, -0.14)];
      const balls = [];
      targets.forEach((T, k) => {
        tl.call(() => {
          const S = v3(-2.1, 1.3, 1.1), ball = new THREE.Group();
          mesh(new THREE.SphereGeometry(0.05, 10, 8), B('#FFB347'), ball).castShadow = false;
          const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex(), color: lin('#FF8A2A'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
          glow.scale.setScalar(0.4); ball.add(glow); fx.root.add(ball);
          const o = { u: 0 }; balls.push(ball);
          fx.tl(gsap.to(o, { u: 1, duration: 0.95, ease: 'none', onUpdate: () => {
            ball.position.lerpVectors(S, T, o.u); ball.position.y += Math.sin(Math.PI * o.u) * 0.75;
            if (Math.random() < 0.7) fx.P.emit({ x: ball.position.x, y: ball.position.y, z: ball.position.z, vy: 0.1, life: 0.9, size: 0.1, grow: 2, color: '#5E5852', alpha: 0.45 });
          }, onComplete: () => {
            fx.root.remove(ball);
            flashAt(fx, T, 1.3, '#FFC070'); sparks(fx.P, T, 26, '#FFB060', 2.6); smoke(fx.P, T, 8, { color: '#57524C' });
            bricks.forEach(m => {
              const d = m.position.distanceTo(T);
              if (d < 0.3 && !m.userData.flying) {
                const v = m.position.clone().sub(T).setY(0).normalize().multiplyScalar(rnd(0.7, 1.5)); v.y = rnd(0.8, 1.6);
                D.add(m, v, v3(rnd(-8, 8), rnd(-4, 4), rnd(-8, 8)));
              }
            });
            fires.push(T.clone());
          } }));
        }, null, 0.9 + k * 1.35);
      });
      // galīgā sagrūšana
      tl.call(() => bricks.forEach(m => {
        if (m.userData.flying || m.userData.home.y < 0.14) return;
        fx.tl(gsap.delayedCall(Math.random() * 0.6, () => D.add(m, v3(rnd(-0.4, 0.4), rnd(0, 0.4), rnd(-0.2, 0.5)), v3(rnd(-4, 4), 0, rnd(-4, 4)))));
      }), null, 5.3);
      tl.call(() => dust(fx.P, v3(0, 0.05, 0), 14, '#9F968A'), null, 5.6);
      let acc = 0;
      fx.idle = (t, dt) => {
        acc += dt;
        if (acc > 0.07) {
          acc = 0;
          fires.forEach(p => {
            fx.P.emit({ x: p.x + rnd(-0.04, 0.04), y: p.y, z: p.z + rnd(-0.04, 0.04), vy: rnd(0.3, 0.6), life: rnd(0.35, 0.6), size: rnd(0.1, 0.16), grow: -0.6, color: Math.random() < 0.5 ? '#FF9A3A' : '#FFD06A', add: true });
            if (Math.random() < 0.35) fx.P.emit({ x: p.x, y: p.y + 0.1, z: p.z, vx: rnd(-0.05, 0.05), vy: rnd(0.25, 0.4), drag: 0.3, life: rnd(2.2, 3.2), size: 0.14, grow: 3, color: '#4E4A46', alpha: 0.5, fadeIn: 0.2 });
          });
        }
      };
    },

    // padomju radara ēka tiek uzspridzināta un sabrūk putekļos
    demolish(fx) {
      ground(fx.root, '#7E8460');
      const D = Debris(); fx.parts.push(D);
      const light = M('#BDBAB2'), stripe = M('#76736D'), blocks = [];
      for (let r = 0; r < 8; r++) for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) {
        const m = mesh(new THREE.BoxGeometry(0.2, 0.17, 0.2), r % 2 ? stripe : light, fx.root, i * 0.205, 0.09 + r * 0.175, k * 0.205);
        m.userData = { h: 0.17, home: m.position.clone(), row: r }; blocks.push(m);
      }
      const ant = mesh(new THREE.CylinderGeometry(0.01, 0.015, 0.4, 5), M('#555'), fx.root, 0.1, 1.6, 0.1); ant.userData = { h: 0.05, row: 9 }; blocks.push(ant);
      const tl = fx.tl(gsap.timeline({ delay: 1.2 }));
      [[-0.3, 0.32], [0.32, 0.3], [0, 0.34]].forEach(([x, z], i) => tl.call(() => { const p = v3(x, 0.12, z); flashAt(fx, p, 0.9, '#FFD9A0'); sparks(fx.P, p, 14, '#FFC070', 1.8); smoke(fx.P, p, 4, { color: '#8A857E' }); }, null, i * 0.18));
      tl.call(() => {
        blocks.forEach(m => fx.tl(gsap.delayedCall((m.userData.row || 0) * 0.025, () =>
          D.add(m, v3(-m.position.x * rnd(0.3, 1.2) + rnd(-0.3, 0.3), rnd(-0.2, 0.1), -m.position.z * rnd(0.3, 1.2) + rnd(-0.3, 0.3)), v3(rnd(-3, 3), rnd(-2, 2), rnd(-3, 3))))));
        for (let i = 0; i < 26; i++) { const a = Math.random() * TAU, r = rnd(0, 0.35);
          fx.P.emit({ x: Math.cos(a) * r, y: rnd(0.05, 0.6), z: Math.sin(a) * r, vx: Math.cos(a) * rnd(0.3, 0.8), vy: rnd(0.05, 0.3), vz: Math.sin(a) * rnd(0.3, 0.8),
            drag: 1.1, life: rnd(2.5, 4), size: rnd(0.25, 0.4), grow: 2.4, color: '#A7A096', alpha: 0.7, fadeIn: 0.1 }); }
      }, null, 0.8);
      tl.call(() => dust(fx.P, v3(0, 0.05, 0), 18, '#ADA59A'), null, 1.6);
    },

    // karogs tiek uzvilkts mastā, apkārt sanāk cilvēki
    flag(fx) {
      ground(fx.root, '#7F8C57');
      mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.08, 16), M('#B9B2A4'), fx.root, 0, 0.06, 0);
      mesh(new THREE.CylinderGeometry(0.012, 0.014, 1.45, 8), M('#E8E6E0', { flatShading: false }), fx.root, 0, 0.8, 0);
      mesh(new THREE.SphereGeometry(0.028, 10, 8), M('#C9A045', { metalness: 0.5 }), fx.root, 0, 1.54, 0);
      const tex = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#9E3039'; g.fillRect(0, 0, w, h); g.fillStyle = '#FFFFFF'; g.fillRect(0, h * 0.4, w, h * 0.2); });
      const cloth = mesh(new THREE.PlaneGeometry(0.66, 0.33, 22, 8).translate(0.33, -0.165, 0), M('#ffffff', { map: tex, side: THREE.DoubleSide, flatShading: false, roughness: 0.9 }), fx.root, 0.012, 0.32, 0);
      const base = cloth.geometry.attributes.position.array.slice();
      const tl = fx.tl(gsap.timeline({ delay: 0.4 }));
      tl.to(cloth.position, { y: 1.5, duration: 3.2, ease: 'power2.inOut' });
      const crowd = [];
      const cols = ['#3E4A5A', '#6A4A3A', '#2F3E34', '#5A5A60', '#7A2E36', '#4A5A6E'];
      for (let i = 0; i < 9; i++) {
        const a = Math.PI * 0.15 + (i / 8) * Math.PI * 0.7 + rnd(-0.05, 0.05), r = 0.55 + rnd(-0.06, 0.08);
        const f = figure(fx.root, Math.cos(a) * r, Math.sin(a) * r * 0.9, cols[i % cols.length]);
        f.lookAt(0, 0.02, 0); f.scale.setScalar(0.001); crowd.push(f);
        tl.to(f.scale, { x: 1, y: 1, z: 1, duration: 0.5, ease: 'back.out(2)' }, 0.2 + i * 0.12);
      }
      fx.idle = t => { waveCloth(cloth, base, t, 0.05); crowd.forEach((f, i) => { f.position.y = 0.02 + Math.max(0, Math.sin(t * 3 + i)) * 0.012; }); };
    },

    // dokuments (līgums, likums, grāmata) atritinās un saņem zīmogu
    scroll(fx) {
      ground(fx.root, '#7F8C57');
      const W = 0.8, Hh = 0.62;
      const tex = canvasTex(512, 400, (g, w, h) => {
        const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#F1E3C2'); gr.addColorStop(1, '#E2CDA0');
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
        g.strokeStyle = 'rgba(70,45,25,.75)'; g.lineWidth = 3; g.lineCap = 'round';
        for (let y = 60; y < h - 70; y += 26) { let x = 50; g.beginPath(); g.moveTo(x, y);
          while (x < w - 60) { const seg = 10 + Math.random() * 30; g.lineTo(x + seg, y + (Math.random() - 0.5) * 3); x += seg + (Math.random() < 0.2 ? 14 : 0); g.moveTo(x, y); }
          g.stroke(); }
        g.font = 'bold 44px serif'; g.fillStyle = 'rgba(90,40,25,.85)'; g.fillRect(50, 24, 160, 6);
      });
      const doc = new THREE.Group(); doc.position.set(0, 1.0, 0.05); fx.root.add(doc);
      const sheetGeo = new THREE.PlaneGeometry(W, Hh, 1, 10).translate(0, -Hh / 2, 0);
      const sheet = mesh(sheetGeo, M('#ffffff', { map: tex, side: THREE.DoubleSide, flatShading: false, roughness: 0.95 }), doc);
      sheet.scale.y = 0.001;
      const rodM = M('#6B4A2E');
      mesh(new THREE.CylinderGeometry(0.03, 0.03, W + 0.12, 10).rotateZ(Math.PI / 2), rodM, doc, 0, 0, 0.01);
      const rod2 = mesh(new THREE.CylinderGeometry(0.035, 0.035, W + 0.12, 10).rotateZ(Math.PI / 2), rodM, doc, 0, 0, 0.01);
      const seal = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 18).rotateX(Math.PI / 2), M('#A3212F', { flatShading: false, roughness: 0.5 }), doc, 0.22, -Hh + 0.14, 0.03);
      seal.scale.setScalar(0.001);
      const tl = fx.tl(gsap.timeline({ delay: 0.4 }));
      tl.from(doc.position, { y: 0.4, duration: 0.8, ease: 'power3.out' })
        .to(sheet.scale, { y: 1, duration: 1.6, ease: 'power2.inOut', onUpdate: () => { rod2.position.y = -Hh * sheet.scale.y; } })
        .fromTo(seal.position, { z: 0.6 }, { z: 0.03, duration: 0.5, ease: 'power3.in' }, '+=0.2')
        .to(seal.scale, { x: 1, y: 1, z: 1, duration: 0.2 }, '<')
        .call(() => { const p = new THREE.Vector3(); seal.getWorldPosition(p); fx.root.worldToLocal(p); sparks(fx.P, p, 12, '#FFE6A0', 1.2); flashAt(fx, p, 0.5); });
      fx.idle = t => { doc.rotation.y = Math.sin(t * 0.6) * 0.12; };
    },

    // kuģis riņķo pa ūdeni, aiz tā viļņi
    boat(fx) {
      const water = mesh(new THREE.CircleGeometry(0.95, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({
        map: canvasTex(128, 128, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
          gr.addColorStop(0, '#5D93B5'); gr.addColorStop(0.8, '#4E86A8'); gr.addColorStop(1, 'rgba(78,134,168,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); }),
        transparent: true, roughness: 0.75, metalness: 0, depthWrite: false }), fx.root, 0, 0.03, 0);
      water.castShadow = false; water.renderOrder = 5;
      const boat = new THREE.Group(); fx.root.add(boat);
      const prof = new THREE.Shape();
      prof.moveTo(-0.42, 0.14); prof.lineTo(0.48, 0.14); prof.quadraticCurveTo(0.4, 0.02, 0.26, 0); prof.lineTo(-0.3, 0); prof.quadraticCurveTo(-0.42, 0.04, -0.42, 0.14);
      const hull = new THREE.ExtrudeGeometry(prof, { depth: 0.2, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -0.1);
      const hp = hull.attributes.position;
      for (let i = 0; i < hp.count; i++) { const x = hp.getX(i), k = Math.min(1, Math.abs(x) / 0.48); hp.setZ(i, hp.getZ(i) * (1 - Math.pow(k, 3) * 0.85) * (0.75 + hp.getY(i) * 1.8)); }
      hull.computeVertexNormals();
      mesh(hull, M('#7A5232'), boat, 0, 0, 0);
      mesh(new THREE.BoxGeometry(0.82, 0.015, 0.16), M('#A27B52'), boat, 0.02, 0.14, 0);
      mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.7, 6), M('#5B3E26'), boat, 0, 0.48, 0);
      const sailTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#F2ECDD'; g.fillRect(0, 0, w, h); g.fillStyle = '#9E3039'; g.fillRect(0, h * 0.42, w, h * 0.18); });
      const sail = mesh(new THREE.PlaneGeometry(0.42, 0.4, 8, 4), M('#ffffff', { map: sailTex, side: THREE.DoubleSide, flatShading: false }), boat, 0, 0.5, 0);
      sail.rotation.y = Math.PI / 2;
      const sp = sail.geometry.attributes.position; for (let i = 0; i < sp.count; i++) { const x = sp.getX(i) / 0.21; sp.setZ(i, (1 - x * x) * 0.06); }
      sail.geometry.computeVertexNormals();
      const rings = [];
      for (let i = 0; i < 4; i++) {
        const r = mesh(new THREE.RingGeometry(0.9, 1, 40).rotateX(-Math.PI / 2), B('#FFFFFF', { transparent: true, opacity: 0, depthWrite: false }), fx.root, 0, 0.045, 0);
        r.castShadow = false; r.renderOrder = 6; rings.push({ r, t: i * 0.9 });
      }
      boat.scale.setScalar(0.001);
      fx.tl(gsap.to(boat.scale, { x: 1, y: 1, z: 1, duration: 0.9, delay: 0.3, ease: 'back.out(1.6)' }));
      fx.tl(gsap.from(water.scale, { x: 0.01, z: 0.01, duration: 1.0, ease: 'power3.out' }));
      let acc = 0;
      fx.idle = (t, dt) => {
        const a = t * 0.45;
        boat.position.set(Math.cos(a) * 0.45, 0.03 + Math.sin(t * 2.1) * 0.012, Math.sin(a) * 0.45);
        boat.rotation.set(Math.sin(t * 1.7) * 0.03, -a - Math.PI / 2, Math.sin(t * 1.3) * 0.07);
        rings.forEach(o => { o.t += dt; if (o.t > 3.6) { o.t = 0; o.r.position.set(boat.position.x, 0.045, boat.position.z); }
          const k = o.t / 3.6; o.r.scale.setScalar(0.05 + k * 0.25); o.r.material.opacity = 0.5 * (1 - k); });
        acc += dt;
        if (acc > 0.12) { acc = 0; const back = v3(0.4, 0, 0).applyAxisAngle(v3(0, 1, 0), boat.rotation.y);
          fx.P.emit({ x: boat.position.x + back.x * -1, y: 0.05, z: boat.position.z + back.z * -1, vx: rnd(-0.05, 0.05), vy: 0.02, life: 1.2, size: 0.06, grow: 2, color: '#FFFFFF', alpha: 0.7 }); }
      };
    },

    // tautas tērpos ģērbts koris dzied, gaisā paceļas notis
    notes(fx) {
      ground(fx.root, '#86935C');
      const cloths = ['#9E3039', '#2F5A3A', '#9E3039', '#3A4E7A', '#9E3039', '#2F5A3A'];
      const choir = [];
      for (let i = 0; i < 6; i++) {
        const a = Math.PI * 0.25 + (i / 5) * Math.PI * 0.5, r = 0.36 + (i % 2) * 0.16;
        const f = figure(fx.root, Math.cos(a) * r - 0.0, -Math.sin(a) * r * 0.5 + 0.18, cloths[i], { wreath: i % 2 === 0, hat: i % 2 ? '#2E2A26' : null });
        f.rotation.y = 0; f.scale.setScalar(0.001); choir.push(f);
        fx.tl(gsap.to(f.scale, { x: 1.2, y: 1.2, z: 1.2, duration: 0.6, delay: 0.2 + i * 0.1, ease: 'back.out(2)' }));
      }
      const noteTex = [0, 1].map(k => canvasTex(64, 64, (g) => {
        g.fillStyle = k ? '#9E3039' : '#1E2E24'; g.strokeStyle = g.fillStyle; g.lineWidth = 5;
        g.beginPath(); g.ellipse(22, 46, 11, 8, -0.4, 0, TAU); g.fill();
        g.beginPath(); g.moveTo(32, 44); g.lineTo(32, 8); g.stroke();
        g.beginPath(); g.moveTo(32, 8); g.quadraticCurveTo(46, 16, 48, 30); g.stroke();
      }));
      let acc = 0;
      fx.idle = (t, dt) => {
        choir.forEach((f, i) => { f.position.y = 0.02 + Math.abs(Math.sin(t * 3.2 + i * 0.7)) * 0.02; });
        acc += dt;
        if (acc > 0.42) {
          acc = 0;
          fx.P.emit({ map: noteTex[Math.random() < 0.3 ? 1 : 0], x: rnd(-0.4, 0.4), y: 0.5, z: rnd(-0.05, 0.2), vy: rnd(0.22, 0.32), sway: 0.25,
            life: 3.4, size: rnd(0.14, 0.2), grow: 0.3, color: '#ffffff', alpha: 1, fadeIn: 0.12 });
        }
      };
    },

    // atmiņas sveces – iedegas pa vienai un mirgo
    candle(fx) {
      ground(fx.root, '#7A8458');
      mesh(new THREE.BoxGeometry(0.9, 0.08, 0.36), M('#8C8A84'), fx.root, 0, 0.06, -0.05);
      const flames = [];
      [[-0.22, 0.2], [0.02, 0.28], [0.24, 0.16], [-0.06, 0.12], [0.14, 0.22]].forEach(([x, h], i) => {
        const z = i > 2 ? 0.12 : -0.05, y0 = i > 2 ? 0.02 : 0.1;
        mesh(new THREE.CylinderGeometry(0.035, 0.035, h, 12), M('#F1E8D4', { flatShading: false }), fx.root, x, y0 + h / 2, z);
        const fl = new THREE.Group(); fl.position.set(x, y0 + h + 0.035, z); fx.root.add(fl);
        mesh(new THREE.ConeGeometry(0.018, 0.06, 8), B('#FFC861'), fl).castShadow = false;
        const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex(), color: lin('#FFAA40'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, opacity: 0.8 }));
        glow.scale.setScalar(0.3); fl.add(glow);
        fl.scale.setScalar(0.001); flames.push(fl);
        fx.tl(gsap.to(fl.scale, { x: 1, y: 1, z: 1, duration: 0.5, delay: 0.6 + i * 0.5, ease: 'back.out(3)' }));
      });
      const pool = mesh(new THREE.CircleGeometry(0.7, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: dotTex(), color: lin('#FFB060'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), fx.root, 0, 0.03, 0);
      pool.castShadow = false;
      fx.tl(gsap.to(pool.material, { opacity: 0.35, duration: 3, delay: 0.6 }));
      // ziedi pie sveču
      for (let i = 0; i < 7; i++) mesh(new THREE.SphereGeometry(0.025, 6, 5), M(i % 2 ? '#B3263A' : '#F2EFE6'), fx.root, rnd(-0.4, 0.4), 0.04, rnd(0.22, 0.38));
      fx.idle = t => flames.forEach((f, i) => { if (f.scale.x > 0.9) { f.scale.y = 1 + Math.sin(t * 17 + i * 3) * 0.12 + Math.sin(t * 7.3 + i) * 0.08; f.children[1].material.opacity = 0.65 + Math.sin(t * 11 + i) * 0.15; } });
    },

    // ugunskurs (senās apmetnes, barikāžu ugunskuri)
    campfire(fx) {
      ground(fx.root, '#7C8650');
      const log = M('#6B4A2E');
      for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU, l = mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.42, 6), log, fx.root, Math.cos(a) * 0.08, 0.15, Math.sin(a) * 0.08); l.rotation.set(Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55); }
      for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; mesh(new THREE.DodecahedronGeometry(0.05, 0), M('#8E8A82'), fx.root, Math.cos(a) * 0.26, 0.04, Math.sin(a) * 0.26); }
      const pool = mesh(new THREE.CircleGeometry(0.75, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: dotTex(), color: lin('#FF9A40'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), fx.root, 0, 0.03, 0);
      pool.castShadow = false;
      const figs = [figure(fx.root, -0.48, 0.1, '#6A5A44'), figure(fx.root, 0.46, 0.16, '#5A4A3A'), figure(fx.root, 0.05, -0.5, '#4A4038')];
      figs.forEach(f => { f.lookAt(0, 0.02, 0); f.scale.setScalar(1.15); });
      const on = { k: 0 };
      fx.tl(gsap.to(on, { k: 1, duration: 1.6, delay: 0.3 }));
      let acc = 0;
      fx.idle = (t, dt) => {
        pool.material.opacity = (0.32 + Math.sin(t * 9) * 0.05) * on.k;
        acc += dt;
        if (acc > 0.035 && on.k > 0.05) {
          acc = 0;
          fx.P.emit({ x: rnd(-0.06, 0.06), y: 0.12, z: rnd(-0.06, 0.06), vy: rnd(0.45, 0.8) * on.k, life: rnd(0.35, 0.6), size: rnd(0.12, 0.2) * on.k, grow: -0.7, color: Math.random() < 0.5 ? '#FF8A2A' : '#FFD06A', add: true });
          if (Math.random() < 0.15) fx.P.emit({ x: 0, y: 0.25, z: 0, vx: rnd(-0.2, 0.2), vy: rnd(0.6, 1.0), vz: rnd(-0.2, 0.2), life: 1.4, size: 0.025, color: '#FFC070', add: true, sway: 0.3 });
          if (Math.random() < 0.18) fx.P.emit({ x: 0, y: 0.4, z: 0, vx: rnd(-0.05, 0.05), vy: 0.3, drag: 0.3, life: 3, size: 0.12, grow: 3, color: '#6E6A64', alpha: 0.35, fadeIn: 0.2 });
        }
      };
    },

    // mežs izaug (nacionālais parks)
    grow(fx) {
      ground(fx.root, '#7A8C50');
      const trees = [];
      for (let i = 0; i < 11; i++) {
        const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * 0.7, g = new THREE.Group();
        g.position.set(Math.cos(a) * r, 0.02, Math.sin(a) * r * 0.8); fx.root.add(g);
        const spruce = Math.random() < 0.6, h = rnd(0.35, 0.6);
        mesh(new THREE.CylinderGeometry(0.02, 0.03, h * 0.35, 5), M('#5A4330'), g, 0, h * 0.17, 0);
        if (spruce) { mesh(new THREE.ConeGeometry(h * 0.32, h * 0.65, 7), M('#2F5534'), g, 0, h * 0.55, 0); mesh(new THREE.ConeGeometry(h * 0.22, h * 0.45, 7), M('#36603A'), g, 0, h * 0.82, 0); }
        else mesh(new THREE.IcosahedronGeometry(h * 0.3, 0), M('#5F8A40'), g, 0, h * 0.6, 0);
        g.scale.setScalar(0.001); trees.push(g);
        fx.tl(gsap.to(g.scale, { x: 1, y: 1, z: 1, duration: 1.2, delay: 0.3 + i * 0.22, ease: 'elastic.out(1, 0.5)' }));
      }
      let acc = 0;
      fx.idle = (t, dt) => {
        trees.forEach((g, i) => { g.rotation.z = Math.sin(t * 1.4 + i) * 0.04; });
        acc += dt;
        if (acc > 0.3) { acc = 0; fx.P.emit({ x: rnd(-0.6, 0.6), y: rnd(0.3, 0.6), z: rnd(-0.4, 0.4), vy: -0.08, vx: 0.05, sway: 0.2, life: 3, size: 0.035, color: Math.random() < 0.5 ? '#8DB04A' : '#C8B848', alpha: 1 }); }
      };
    },

    // radioteleskops griežas un raida signālu
    dish(fx) {
      ground(fx.root, '#7F8C57');
      const white = M('#ECEBE6', { flatShading: false }), grey = M('#9C9A94');
      mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.12, 12), grey, fx.root, 0, 0.08, 0);
      const turn = new THREE.Group(); turn.position.y = 0.14; fx.root.add(turn);
      mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.5, 8), white, turn, 0, 0.25, 0);
      const tilt = new THREE.Group(); tilt.position.y = 0.55; turn.add(tilt);
      const pts = []; for (let i = 0; i <= 12; i++) { const r = (i / 12) * 0.5; pts.push(new THREE.Vector2(r, r * r * 0.9)); }
      const dishM = mesh(new THREE.LatheGeometry(pts, 36), M('#F4F3EF', { side: THREE.DoubleSide, flatShading: false, roughness: 0.4 }), tilt, 0, 0, 0);
      for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU, A = v3(Math.cos(a) * 0.3, 0.08, Math.sin(a) * 0.3), F = v3(0, 0.46, 0), dir = F.clone().sub(A);
        const leg = mesh(new THREE.CylinderGeometry(0.006, 0.006, dir.length(), 4), grey, tilt); leg.position.copy(A).add(F).multiplyScalar(0.5); leg.quaternion.setFromUnitVectors(v3(0, 1, 0), dir.normalize()); }
      mesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), grey, tilt, 0, 0.46, 0);
      const rings = [];
      for (let i = 0; i < 3; i++) {
        const r = mesh(new THREE.RingGeometry(0.16, 0.19, 32).rotateX(-Math.PI / 2), B('#B3263A', { transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }), tilt, 0, 0.5, 0);
        r.castShadow = false; rings.push({ r, t: i * 0.7 });
      }
      tilt.rotation.x = -0.2;
      fx.tl(gsap.from(turn.scale, { y: 0.001, duration: 1, ease: 'back.out(1.5)' }));
      fx.tl(gsap.to(tilt.rotation, { x: -0.75, duration: 3, delay: 0.8, ease: 'power2.inOut', yoyo: true, repeat: -1, repeatDelay: 1.5 }));
      fx.idle = (t, dt) => {
        turn.rotation.y = t * 0.25;
        rings.forEach(o => { o.t += dt; if (o.t > 2.1) o.t = 0; const k = o.t / 2.1; o.r.position.y = 0.5 + k * 0.9; o.r.scale.setScalar(1 + k * 2.2); o.r.material.opacity = 0.8 * (1 - k); });
      };
    },

    // Staburags: ūdens līmenis kāpj un appludina klinti
    flood(fx) {
      ground(fx.root, '#7F8C57');
      const cliff = new THREE.Group(); fx.root.add(cliff);
      mesh(new THREE.CylinderGeometry(0.26, 0.38, 0.5, 9), M('#D8CBA8'), cliff, 0.1, 0.25, -0.05);
      mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.05, 9), M('#5E7F45'), cliff, 0.1, 0.52, -0.05);
      for (let i = 0; i < 4; i++) mesh(new THREE.ConeGeometry(0.05, 0.16, 6), M('#2F5534'), cliff, 0.02 + i * 0.06, 0.62, -0.08 + (i % 2) * 0.08);
      // ūdenskrātuve: ūdens pamazām pārklāj apkārtni, klints grimst
      const water = mesh(new THREE.CircleGeometry(0.98, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({
        map: canvasTex(128, 128, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
          gr.addColorStop(0, '#5A92B4'); gr.addColorStop(0.82, '#4E86A8'); gr.addColorStop(1, 'rgba(78,134,168,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); }),
        transparent: true, roughness: 0.6, depthWrite: false }), fx.root, 0, 0.05, 0);
      water.castShadow = false; water.renderOrder = 5; water.scale.setScalar(0.001);
      const lv = { k: 0 };
      fx.tl(gsap.to(water.scale, { x: 1, y: 1, z: 1, duration: 2.2, delay: 1.0, ease: 'power2.out' }));
      fx.tl(gsap.to(lv, { k: 1, duration: 6, delay: 1.6, ease: 'power1.inOut' }));
      let acc = 0;
      fx.idle = (t, dt) => {
        cliff.position.y = -0.62 * lv.k; cliff.rotation.z = Math.sin(t * 0.8) * 0.01 * lv.k;
        acc += dt;
        if (acc > 0.2 && lv.k > 0.02 && lv.k < 0.98) { acc = 0; const a = rnd(0, TAU); fx.P.emit({ x: 0.1 + Math.cos(a) * 0.3, y: 0.06, z: -0.05 + Math.sin(a) * 0.3, vx: Math.cos(a) * 0.05, vz: Math.sin(a) * 0.05, vy: 0.02, life: 1.4, size: 0.08, grow: 2.5, color: '#FFFFFF', alpha: 0.6 }); }
      };
    },

    // šaursliežu bānītis brauc pa loku un pūš dūmus
    train(fx) {
      ground(fx.root, '#7F8C57');
      const curve = new THREE.CatmullRomCurve3(Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * TAU; return v3(Math.cos(a) * 0.62, 0.04, Math.sin(a) * 0.36); }), true);
      mesh(new THREE.TubeGeometry(curve, 120, 0.012, 4, true), M('#4A3E36'), fx.root).castShadow = false;
      for (let i = 0; i < 48; i++) { const p = curve.getPointAt(i / 48), d = curve.getTangentAt(i / 48), s = mesh(new THREE.BoxGeometry(0.02, 0.01, 0.08), M('#6B5340'), fx.root, p.x, 0.03, p.z); s.rotation.y = Math.atan2(-d.z, d.x); s.castShadow = false; }
      const cars = [];
      const loco = new THREE.Group(); fx.root.add(loco);
      mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.18, 10).rotateZ(Math.PI / 2), M('#2B2B2E'), loco, 0.03, 0.1, 0);
      mesh(new THREE.BoxGeometry(0.08, 0.1, 0.09), M('#7A2E36'), loco, -0.08, 0.12, 0);
      const chim = mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.06, 6), M('#2B2B2E'), loco, 0.09, 0.17, 0);
      mesh(new THREE.BoxGeometry(0.24, 0.03, 0.08), M('#3A3A3A'), loco, 0, 0.055, 0);
      cars.push(loco);
      ['#3E6B4A', '#6E5A3A'].forEach(c => { const w = new THREE.Group(); fx.root.add(w); mesh(new THREE.BoxGeometry(0.2, 0.09, 0.085), M(c), w, 0, 0.11, 0); mesh(new THREE.BoxGeometry(0.22, 0.015, 0.095), M('#3A3A3A'), w, 0, 0.165, 0); cars.push(w); });
      const tmp = new THREE.Vector3(), st = { s: 0 };
      fx.tl(gsap.to(st, { s: 1, duration: 2, ease: 'power2.inOut' }));
      let u = 0, acc = 0;
      fx.idle = (t, dt) => {
        u = (u + dt * 0.09 * st.s) % 1;
        cars.forEach((c, i) => { const k = (u - i * 0.075 + 1) % 1, p = curve.getPointAt(k), d = curve.getTangentAt(k); c.position.set(p.x, 0.02, p.z); c.rotation.y = Math.atan2(-d.z, d.x); });
        acc += dt;
        if (acc > 0.16 && st.s > 0.3) { acc = 0; chim.getWorldPosition(tmp); fx.root.worldToLocal(tmp);
          fx.P.emit({ x: tmp.x, y: tmp.y + 0.03, z: tmp.z, vx: rnd(-0.03, 0.03), vy: 0.25, drag: 0.4, life: 2, size: 0.07, grow: 3, color: '#E8E6E0', alpha: 0.8, fadeIn: 0.1 }); }
      };
    },

    // zelta dzirksteles (UNESCO, citi kultūras notikumi)
    sparkle(fx) {
      ground(fx.root, '#7F8C57');
      const ring = mesh(new THREE.TorusGeometry(0.5, 0.012, 6, 64).rotateX(Math.PI / 2), B('#E2B85A'), fx.root, 0, 0.25, 0); ring.castShadow = false;
      const houses = [];
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU, g = new THREE.Group(); g.position.set(Math.cos(a) * 0.3, 0.02, Math.sin(a) * 0.3); g.rotation.y = -a; fx.root.add(g);
        mesh(new THREE.BoxGeometry(0.1, 0.09, 0.12), M('#EDE6D6'), g, 0, 0.045, 0);
        mesh(new THREE.ConeGeometry(0.09, 0.08, 4).rotateY(Math.PI / 4), M('#A4533A'), g, 0, 0.13, 0);
        g.scale.setScalar(0.001); houses.push(g);
        fx.tl(gsap.to(g.scale, { x: 1.4, y: 1.4, z: 1.4, duration: 0.6, delay: 0.3 + i * 0.12, ease: 'back.out(2)' }));
      }
      let acc = 0;
      fx.idle = (t, dt) => {
        ring.rotation.y = t * 0.5; ring.position.y = 0.3 + Math.sin(t * 1.5) * 0.05;
        acc += dt;
        if (acc > 0.08) { acc = 0; const a = rnd(0, TAU); fx.P.emit({ x: Math.cos(a) * 0.5, y: 0.25, z: Math.sin(a) * 0.5, vy: rnd(0.2, 0.45), life: 1.6, size: rnd(0.03, 0.06), color: '#FFD87A', add: true }); }
      };
    }
  };

  /* ---------- Publiskā daļa ---------- */
  function create(type, e) {
    const root = new THREE.Group();
    const tweens = [];
    const fx = {
      root, parts: [], idle: null, ticks: [], time: 0, e: e || {},
      tl(tw) { tweens.push(tw); return tw; }
    };
    fx.P = Particles(root); fx.parts.push(fx.P);
    (BUILD[type] || BUILD.sparkle)(fx);
    return {
      group: root,
      update(dt) {
        fx.time += dt;
        fx.parts.forEach(p => p.update(dt));
        if (fx.idle) fx.idle(fx.time, dt);
        for (let i = 0; i < fx.ticks.length; i++) fx.ticks[i](fx.time, dt);
      },
      dispose() {
        tweens.forEach(tw => tw.kill());
        root.traverse(o => { if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => { if (m.userData && m.userData.shared) return; if (m.map && m.map !== DOT) m.map.dispose(); m.dispose(); }); });
        if (root.parent) root.parent.remove(root);
      }
    };
  }
  // fx-more.js ar šo pievieno jaunus veidotājus un saņem palīgfunkcijas
  const H = { TAU, lin, rnd, dotTex, canvasTex, M, B, mesh, ground, Particles, Debris, v3, figure, flashAt, sparks, smoke, dust, PAL, castle, pennant, waveCloth, BUILD };
  function extend(fn) { Object.assign(BUILD, fn(H)); }
  // fx-new.js: piešķir notikumiem jaunu animācijas veidu (izņem tos no vecā saraksta); wet – aina notiek uz ūdens
  function assign(type, ids, wet) {
    for (const k in BY_ID) BY_ID[k] = BY_ID[k].filter(id => !ids.includes(id));
    BY_ID[type] = (BY_ID[type] || []).concat(ids);
    if (wet && !WET.includes(type)) WET.push(type);
  }
  return { typeFor, create, isWet, extend, assign };
})();
