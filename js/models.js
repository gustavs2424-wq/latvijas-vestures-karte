/* Modeļi: katra funkcija saliek vienu lietu ar Kit.Builder. Mērogs: aina ir aplis ar rādiusu 1, cilvēks ~0,15 augsts. */
const M = (() => {
  const { TAU, rnd, lerp } = Kit;
  const P = {
    stone: '#D6CFBC', stoneD: '#A9A18C', stoneG: '#A7A9A1', brick: '#B0604A', brickD: '#8E4836', plaster: '#EFE8D8', sandst: '#DDB98A',
    roof: '#A34F3B', roofD: '#4C5451', copper: '#7DA391', wood: '#8F6641', woodD: '#5E4430', woodL: '#BE9160', iron: '#3D4241', steel: '#8B918F',
    brass: '#C79A3E', gold: '#D9AE4C', grass: '#7D9355', moss: '#66804A', snow: '#EEF1EF', skin: '#E4C09D', amber: '#E09A2E', paper: '#F5EEDC',
    red: '#B8283E', ink: '#26302B', forest: '#2F5A41', water: '#6FA3B4', thatch: '#B79A62', linen: '#E9E0CB', glass: '#5F7F86', olive: '#6A7148', grey: '#7A8078'
  };

  /* ---------- Cilvēki: galda spēles figūriņas ---------- */
  function person(b, x, z, o = {}) {
    const s = o.s || 1, c = o.c || P.linen, y = o.y || 0;
    b.at(x, y, z, o.ry || 0, () => {
      b.lathe([[0.0001, 0], [0.034, 0], [0.036, 0.008], [0.03, 0.03], [0.024, 0.07], [0.027, 0.092], [0.02, 0.105], [0.0001, 0.108]], c, 0, 0, 0, { n: 14, g: [0.82, 1.06] });
      if (o.skirt) b.lathe([[0.0001, 0.006], [0.044, 0.006], [0.028, 0.06], [0.0001, 0.06]], o.skirt, 0, 0.004, 0, { n: 14 });
      if (o.belt) b.cyl(0.0275, 0.009, o.belt, 0, 0.056, 0, { n: 14 });
      b.sph(0.021, o.skin || P.skin, 0, 0.104, 0, { n: 12 });
      const h = o.hat;
      if (h === 'cap') { b.cyl(0.021, 0.012, o.hc || P.olive, 0, 0.134, 0, { n: 14, r2: 0.024 }); b.cyl(0.018, 0.003, P.ink, 0, 0.133, 0.012, { n: 10 }); }
      else if (h === 'helm') b.dome(0.0235, o.hc || P.steel, 0, 0.123, 0, { n: 14, m: o.hc ? 0 : 1 });
      else if (h === 'knight') { b.cyl(0.0235, 0.036, P.steel, 0, 0.108, 0, { n: 14, m: 1 }); b.box(0.03, 0.004, 0.006, P.ink, 0, 0.128, 0.021); }
      else if (h === 'cone') b.cone(0.0235, 0.034, o.hc || P.steel, 0, 0.126, 0, { n: 14, m: o.hc ? 0 : 1 });
      else if (h === 'fur') b.sph(0.025, o.hc || P.woodD, 0, 0.113, -0.003, { n: 10, sy: 0.8 });
      else if (h === 'top') { b.cyl(0.028, 0.004, P.ink, 0, 0.136, 0, { n: 14 }); b.cyl(0.018, 0.03, P.ink, 0, 0.138, 0, { n: 14 }); }
      else if (h === 'kerchief') b.sph(0.0245, o.hc || P.linen, 0, 0.105, -0.005, { n: 12 });
      else if (h === 'wreath') b.tor(0.02, 0.0055, o.hc || P.forest, 0, 0.128, 0, { rx: Math.PI / 2, n: 14, mid: 1 });
      else if (h === 'hair') b.sph(0.0225, o.hc || P.woodD, 0, 0.11, -0.005, { n: 10 });
      const a = o.arm;
      if (a === 'spear') b.rod([0.036, 0, 0.012], [0.036, 0.215, 0.012], 0.0032, P.wood).cone(0.007, 0.024, P.steel, 0.036, 0.212, 0.012, { n: 6, m: 1 });
      else if (a === 'sword') b.box(0.006, 0.085, 0.0025, P.steel, 0.036, 0.066, 0.02, { m: 1 }).box(0.022, 0.004, 0.006, P.brass, 0.036, 0.064, 0.02, { m: 1 });
      else if (a === 'rifle') b.rod([0.03, 0.05, 0.022], [0.034, 0.175, -0.004], 0.0036, P.woodD).rod([0.0335, 0.15, 0.0], [0.036, 0.2, -0.01], 0.0016, P.iron, { m: 1 });
      else if (a === 'staff') b.rod([0.036, 0, 0.012], [0.036, 0.17, 0.012], 0.003, P.wood);
      else if (a === 'torch') b.rod([0.034, 0.055, 0.02], [0.04, 0.14, 0.03], 0.004, P.wood).cone(0.009, 0.026, '#F2A33C', 0.0405, 0.138, 0.031, { n: 8, m: 2 });
      if (o.shield) b.cyl(0.03, 0.006, o.shield, -0.026, 0.045, 0.022, { rx: Math.PI / 2, n: 16, mid: 1 }).sph(0.008, P.brass, -0.026, 0.045, 0.026, { n: 8, m: 1, mid: 1 });
    }, s);
  }
  function crowd(b, n, x0, x1, z0, z1, cols, o = {}) {
    const rows = Math.max(1, Math.round(Math.sqrt(n * Math.abs(z1 - z0) / Math.max(0.01, Math.abs(x1 - x0))))), per = Math.ceil(n / rows);
    let k = 0;
    for (let r = 0; r < rows; r++) for (let i = 0; i < per && k < n; i++, k++) {
      const x = lerp(x0, x1, (i + 0.5 + (r % 2) * 0.4 - 0.2) / per) + rnd(-0.012, 0.012), z = lerp(z0, z1, rows > 1 ? r / (rows - 1) : 0.5) + rnd(-0.01, 0.01);
      person(b, x, z, { c: cols[Math.floor(rnd(0, cols.length))], ry: (o.ry || 0) + rnd(-0.3, 0.3), s: rnd(0.92, 1.05), hat: o.hats ? o.hats[Math.floor(rnd(0, o.hats.length))] : 'hair', hc: o.hc, arm: o.arm, y: o.y });
    }
  }
  function horse(b, x, z, ry, c = '#6B4B33', rider) {
    b.at(x, 0, z, ry, () => {
      for (const [i, j] of [[-0.035, -0.016], [-0.035, 0.016], [0.035, -0.016], [0.035, 0.016]]) b.cyl(0.006, 0.062, c, i, 0, j, { n: 8, r2: 0.009 });
      b.sph(0.032, c, -0.022, 0.052, 0, { sx: 1.1 }).sph(0.031, c, 0.024, 0.054, 0, { sx: 1.1 }).cyl(0.03, 0.05, c, 0, 0.083, 0, { rz: Math.PI / 2, mid: 1, n: 14 });
      b.rod([0.04, 0.09, 0], [0.072, 0.142, 0], 0.019, c, { r2: 0.012 }).sph(0.015, c, 0.086, 0.128, 0, { sx: 1.7, rz: -0.5 });
      b.box(0.034, 0.045, 0.004, P.ink, 0.045, 0.108, 0, { rz: 0.95 }).rod([-0.056, 0.095, 0], [-0.074, 0.045, 0], 0.007, P.ink);
      if (rider) { b.box(0.05, 0.01, 0.055, rider.cloth || P.linen, 0, 0.108, 0); b.at(-0.004, 0.105, 0, Math.PI / 2, () => person(b, 0, 0, { ...rider, s: 0.85 })); if (rider.lance) b.rod([-0.04, 0.16, 0.03], [0.2, 0.175, 0.03], 0.0036, P.woodL).cone(0.007, 0.02, P.steel, 0.205, 0.165, 0.03, { rz: -Math.PI / 2, n: 6, m: 1 }); }
    });
  }

  /* ---------- Koki ---------- */
  function spruce(b, x, z, h = 0.34, o = {}) {
    const y = o.y || 0, c = o.c || '#3F6A45', n = 5;
    b.cyl(h * 0.035, h * 0.2, P.woodD, x, y, z, { n: 7 });
    for (let i = 0; i < n; i++) { const k = i / n, r = h * lerp(0.27, 0.1, k);
      b.cone(r, h * lerp(0.36, 0.28, k), o.snow && i % 2 ? P.snow : c, x, y + h * (0.12 + k * 0.66), z, { n: 9, ry: rnd(0, 6), g: [0.62, 1.12], r2: 0.001 }); }
  }
  function pine(b, x, z, h = 0.42, o = {}) {
    const y = o.y || 0; b.cyl(h * 0.03, h * 0.72, '#A9714B', x, y, z, { n: 7, r2: h * 0.018 });
    for (let i = 0; i < 4; i++) b.ico(h * rnd(0.13, 0.17), o.c || '#4B7350', x + rnd(-1, 1) * h * 0.1, y + h * (0.6 + i * 0.08), z + rnd(-1, 1) * h * 0.1, { sy: 0.62, d: 2, g: [0.65, 1.12] });
  }
  function oak(b, x, z, h = 0.34, o = {}) {
    const y = o.y || 0, c = o.c || '#7B9A4E'; b.cyl(h * 0.055, h * 0.42, o.birch ? '#E4E0D3' : P.wood, x, y, z, { n: 8, r2: h * 0.03 });
    const k = o.birch ? 0.75 : 1;
    b.ico(h * 0.25 * k, c, x, y + h * 0.42, z, { d: 2, g: [0.66, 1.1], sy: o.birch ? 1.35 : 0.95 });
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + rnd(0, 1); b.ico(h * rnd(0.15, 0.19) * k, c, x + Math.cos(a) * h * 0.17 * k, y + h * rnd(0.36, 0.55), z + Math.sin(a) * h * 0.17 * k, { d: 2, g: [0.66, 1.1] }); }
  }
  const birch = (b, x, z, h, o = {}) => oak(b, x, z, h, { c: '#9DB45C', birch: 1, ...o });
  const rock = (b, x, z, r, c = P.stoneG, y = 0) => b.ico(r, c, x, y - r * 0.35, z, { d: 1, sy: 0.75, ry: rnd(0, 6) });

  /* ---------- Mūri un torņi ---------- */
  function wall(b, x0, z0, x1, z1, h, d = 0.07, c = P.stone, o = {}) {
    const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(-(z1 - z0), x1 - x0), ch = o.ch || 0.062, rows = Math.max(1, Math.round(h / ch)), bw = o.bw || 0.12, y0 = o.y || 0;
    b.at(x0, y0, z0, a, () => {
      for (let r = 0; r < rows; r++) { const n = Math.max(1, Math.round(L / bw)), w = L / n, off = r % 2 ? 0.5 : 0;
        for (let i = 0; i < n + (off ? 1 : 0); i++) { const s = Math.max(0, (i - off) * w), e = Math.min(L, (i + 1 - off) * w); if (e - s < 0.005) continue; if (o.gap && (s + e) / 2 > o.gap[0] && (s + e) / 2 < o.gap[1] && r * ch < o.gap[2]) continue; b.box(e - s, h / rows, d, c, (s + e) / 2, r * h / rows, 0); } }
      if (o.cren !== false) { const n = Math.round(L / 0.075); for (let i = 0; i < n; i++) b.box(0.036, 0.034, d * 0.9, c, (i + 0.5) * L / n, h, 0); }
      if (o.roof) b.gable(d * 1.7, 0.05, L, o.roof, L / 2, h, 0, { ry: Math.PI / 2 });
    });
  }
  function tower(b, x, z, r, h, c = P.stone, o = {}) {
    const y = o.y || 0, rows = Math.max(2, Math.round(h / 0.085)), n = o.sq ? 4 : 22;
    for (let i = 0; i < rows; i++) o.sq ? b.box(r * 2, h / rows, r * 2, c, x, y + i * h / rows, z, { j: 0.07 }) : b.cyl(r * (1 + 0.05 * (1 - i / rows)), h / rows, c, x, y + i * h / rows, z, { n, j: 0.07, r2: r * (1 + 0.05 * (1 - (i + 1) / rows)) });
    const q = o.sq ? r + 0.001 : r * 1.015;
    for (let i = 0; i < 2; i++) for (const a of [0.3, 2.0, 3.6]) { const yy = y + h * (0.38 + i * 0.3), aa = o.sq ? Math.round(a / (Math.PI / 2)) * Math.PI / 2 : a; b.box(0.014, 0.036, 0.006, P.ink, x + Math.sin(aa) * q, yy, z + Math.cos(aa) * q, { ry: aa }); }
    if (o.cren !== false) {
      o.sq ? b.box(r * 2.16, 0.026, r * 2.16, c, x, y + h, z) : b.cyl(r * 1.06, 0.03, c, x, y + h, z, { n, r2: r * 1.14 });
      const m = o.sq ? 12 : Math.max(8, Math.round(r * 90));
      for (let i = 0; i < m; i++) { let px, pz, a = i / m * TAU; if (o.sq) { const s = Math.floor(i / 3), t = ((i % 3) - 1) * r * 0.86; [px, pz] = [[t, r], [r, t], [t, -r], [-r, t]][s]; a = s % 2 ? Math.PI / 2 : 0; } else { px = Math.sin(a) * r * 1.02; pz = Math.cos(a) * r * 1.02; } b.box(0.03, 0.032, 0.022, c, x + px, y + h + 0.026, z + pz, { ry: a }); }
    }
    if (o.roof) o.sq ? b.hip(r * 2.36, o.rh || r * 2, r * 2.36, 0, o.roof, x, y + h + 0.02, z) : b.cone(r * 1.26, o.rh || r * 2.3, o.roof, x, y + h + 0.03, z, { n: 24 });
    if (o.roof) b.cyl(0.004, 0.05, P.brass, x, y + h + (o.rh || r * (o.sq ? 2 : 2.3)) + 0.02, z, { n: 6, m: 1 });
  }
  function gate(b, x, z, w, h, d, c, o = {}) {
    b.at(x, o.y || 0, z, o.ry || 0, () => {
      b.box(w * 0.28, h, d, c, -w * 0.36, 0, 0).box(w * 0.28, h, d, c, w * 0.36, 0, 0).box(w, h * 0.3, d, c, 0, h * 0.72, 0).box(w * 0.45, h * 0.72, d * 0.3, P.woodD, 0, 0, 0);
      if (o.roof) b.gable(w * 1.12, h * 0.4, d * 1.15, o.roof, 0, h * 1.02, 0);
    });
  }

  /* ---------- Mājas ---------- */
  function windows(b, w, h, z, nx, ny, o = {}) {   // logu režģis uz priekšējās sienas
    const ww = o.w || Math.min(0.026, w / nx * 0.5), wh = o.h || Math.min(0.04, h / ny * 0.55);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = ((i + 0.5) / nx - 0.5) * w * 0.92, y = (o.y || 0) + (j + 0.5) / ny * h - wh / 2;
      b.box(ww + 0.009, wh + 0.009, 0.006, o.f || P.paper, x, y - 0.0045, z); b.box(ww, wh, 0.006, o.c || P.glass, x, y, z + 0.0025, { j: 0.12, m: o.lit ? 2 : 0 }); }
  }
  function house(b, x, z, w = 0.2, d = 0.16, h = 0.1, o = {}) {
    b.at(x, o.y || 0, z, o.ry || 0, () => {
      const wc = o.wall || P.plaster, rc = o.roof || P.roof, rh = o.rh || d * 0.62;
      b.box(w * 1.03, 0.014, d * 1.03, P.stoneD, 0, 0, 0); b.box(w, h, d, wc, 0, 0.012, 0);
      if (o.log) for (let i = 1; i < 5; i++) b.box(w * 1.02, 0.004, d * 1.02, P.woodD, 0, 0.012 + h * i / 5, 0);
      if (o.tim) { for (const i of [-0.5, -0.17, 0.17, 0.5]) b.box(0.01, h, d * 1.015, P.woodD, i * w * 0.98, 0.012, 0); b.box(w * 1.01, 0.01, d * 1.015, P.woodD, 0, h * 0.55, 0); }
      b.gable(d * 1.0, rh * 0.96, w * 0.985, wc, 0, h + 0.012, 0, { ry: Math.PI / 2 });
      for (const s of [-1, 1]) b.box(w * 1.12, 0.014, Math.hypot(d / 2, rh) * 1.12, rc, 0, h + 0.012 + rh * 0.47, s * d * 0.262, { rx: s * Math.atan2(rh, d / 2), mid: 1 });
      b.box(w * 1.12, 0.01, 0.014, rc, 0, h + rh + 0.008, 0);
      if (o.chim !== 0) b.box(0.024, 0.06, 0.024, P.brickD, w * 0.24, h + rh * 0.72, -d * 0.06);
      const n = o.win ?? 3; if (n) windows(b, w, h, d / 2, n, o.fl || 1, { y: 0.012, c: o.wc, lit: o.lit });
      if (o.door !== 0) b.box(0.032, Math.min(0.062, h * 0.8), 0.008, P.woodD, n % 2 ? 0 : 0, 0.012, d / 2 + 0.003);
    });
  }
  function townhouse(b, x, z, w = 0.12, d = 0.16, h = 0.24, o = {}) {   // Hanzas nams ar pakāpienu zelmini
    b.at(x, o.y || 0, z, o.ry || 0, () => {
      const c = o.wall || P.brick, rh = w * 1.05;
      b.box(w, h, d, c, 0, 0, 0).gable(w * 0.98, rh, d * 0.96, o.roof || P.roof, 0, h, 0);
      for (let i = 0; i < 4; i++) b.box(w * (1 - i * 0.24), rh / 4 + 0.012, 0.014, c, 0, h + i * rh / 4, d / 2 - 0.004);
      windows(b, w, h * 0.72, d / 2, 2, o.fl || 3, { y: h * 0.24 }); b.box(0.036, 0.056, 0.01, P.woodD, 0, 0, d / 2 + 0.002).box(0.022, 0.03, 0.01, P.glass, 0, h + 0.02, d / 2 + 0.004);
    });
  }
  function block(b, x, z, w, d, h, o = {}) {
    b.at(x, 0, z, o.ry || 0, () => { b.box(w, h, d, o.c || '#D3D0C4', 0, 0, 0).box(w * 1.02, 0.012, d * 1.04, P.stoneD, 0, h, 0); windows(b, w, h, d / 2, Math.round(w / 0.04), Math.round(h / 0.05), { w: 0.02, h: 0.024 }); });
  }
  // klasicisma ēka: kolonnas, frontons, logi
  function classic(b, x, z, o = {}) {
    const w = o.w || 0.9, d = o.d || 0.36, h = o.h || 0.32, c = o.c || P.plaster, t = o.trim || P.paper, pw = o.pw || w * 0.36, fl = o.fl || 2;
    b.at(x, o.y || 0, z, o.ry || 0, () => {
      b.box(w * 1.03, 0.035, d * 1.05, P.stoneD, 0, 0, 0).box(w, h, d, c, 0, 0.035, 0).box(w * 1.03, 0.02, d * 1.06, t, 0, h + 0.03, 0);
      o.flat ? b.box(w * 0.96, 0.03, d * 0.92, o.roof || P.roofD, 0, h + 0.05, 0) : b.hip(w * 1.02, o.rh || 0.11, d * 1.04, w * 0.72, o.roof || P.copper, 0, h + 0.048, 0);
      const side = (w - pw) / 2, n = o.nx || Math.max(2, Math.round(side / 0.085));
      for (const s of [-1, 1]) b.at(s * (pw + side) / 2, 0, 0, 0, () => windows(b, side, h, d / 2, n, fl, { y: 0.035, w: 0.03, h: h / fl * 0.52 }));
      b.box(pw, 0.03, 0.14, P.stoneD, 0, 0, d / 2 + 0.06).box(pw * 1.06, 0.014, 0.2, P.stoneD, 0, 0, d / 2 + 0.07);
      windows(b, pw, h, d / 2 + 0.002, 3, fl, { y: 0.035, w: 0.034, h: h / fl * 0.55 });
      const nc = o.cols ?? 4; for (let i = 0; i < nc; i++) { const cx = ((i + 0.5) / nc - 0.5) * pw * 1.0; b.box(0.034, 0.012, 0.034, t, cx, 0.03, d / 2 + 0.09).cyl(0.0135, h - 0.024, t, cx, 0.042, d / 2 + 0.09, { n: 14, r2: 0.0115 }).box(0.034, 0.012, 0.034, t, cx, h + 0.016, d / 2 + 0.09); }
      b.box(pw * 1.06, 0.03, 0.14, t, 0, h + 0.028, d / 2 + 0.055).ext([[-pw * 0.55, 0], [pw * 0.55, 0], [0, pw * 0.22]], 0.13, t, 0, h + 0.058, d / 2 + 0.055);
      if (o.dome) b.cyl(0.1, 0.07, c, 0, h + 0.1, 0, { n: 20 }).dome(0.105, o.dome, 0, h + 0.17, 0).cyl(0.012, 0.05, P.brass, 0, h + 0.27, 0, { n: 8, m: 1 });
      if (o.tower) { b.box(0.15, 0.24, 0.15, c, 0, h + 0.06, 0).box(0.17, 0.014, 0.17, t, 0, h + 0.3, 0); b.cyl(0.036, 0.006, t, 0, h + 0.21, 0.077, { rx: Math.PI / 2, mid: 1 }).dome(0.075, P.copper, 0, h + 0.31, 0, { sy: 1.2 }).cyl(0.02, 0.05, c, 0, h + 0.39, 0, { n: 8 }).cone(0.026, 0.1, P.copper, 0, h + 0.44, 0, { n: 8 }); }
    });
  }

  /* ---------- Baznīcas ---------- */
  function church(b, x, z, o = {}) {
    const w = o.w || 0.26, l = o.l || 0.44, h = o.h || 0.22, c = o.c || P.stone, r = o.roof || P.roof, tw = o.tw || w * 0.62, th = o.th || h * 1.9;
    b.at(x, o.y || 0, z, o.ry || 0, () => {       // tornis priekšā (z+)
      for (let i = 0; i < 4; i++) b.box(w, h / 4, l, c, 0, i * h / 4, -tw / 2);
      b.gable(w * 1.12, w * 0.72, l * 1.02, r, 0, h, -tw / 2);
      b.cyl(w * 0.44, h * 0.86, c, 0, 0, -l / 2 - tw / 2, { n: 16 }).cone(w * 0.48, w * 0.44, r, 0, h * 0.86, -l / 2 - tw / 2, { n: 16 });
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const zz = -tw / 2 + ((i + 0.5) / 4 - 0.5) * l * 0.92; b.box(0.008, h * 0.5, 0.028, P.glass, s * w / 2, h * 0.28, zz).box(0.03, h * 0.78, 0.018, c, s * (w / 2 + 0.008), 0, zz + l * 0.11); }
      const n = 6, tz = l / 2 - tw * 0.1; for (let i = 0; i < n; i++) b.box(tw, th / n, tw, c, 0, i * th / n, tz);
      b.box(tw * 1.08, 0.014, tw * 1.08, P.paper, 0, th, tz); b.box(tw * 0.36, h * 0.46, 0.012, P.woodD, 0, 0, tz + tw / 2 + 0.001);
      for (const a of [0, Math.PI / 2, -Math.PI / 2]) for (const s of [-1, 1]) b.at(0, 0, tz, a, () => b.box(tw * 0.17, th * 0.15, 0.008, P.ink, s * tw * 0.2, th * 0.76, tw / 2));
      if (o.spire === 'baroque') { b.lathe([[tw * 0.55, 0], [tw * 0.6, 0.02], [tw * 0.42, 0.07], [tw * 0.3, 0.09], [tw * 0.3, 0.13], [tw * 0.38, 0.15], [tw * 0.24, 0.2], [tw * 0.13, 0.22], [tw * 0.13, 0.25], [tw * 0.17, 0.265], [0.004, 0.4]], P.copper, 0, th + 0.012, tz, { n: 8, ry: TAU / 16 }); b.sph(0.012, P.gold, 0, th + 0.4, tz, { m: 1 }); }
      else if (o.spire !== 0) { b.cone(tw * 0.72, o.sh || tw * 2.6, o.sc || r, 0, th + 0.012, tz, { n: 8, ry: TAU / 16 }); }
      const ty = th + (o.spire === 'baroque' ? 0.43 : o.spire === 0 ? 0 : (o.sh || tw * 2.6)); if (o.cross !== 0) b.box(0.005, 0.05, 0.005, P.gold, 0, ty, tz, { m: 1 }).box(0.026, 0.005, 0.005, P.gold, 0, ty + 0.03, tz, { m: 1 });
    });
  }
  function onion(b, x, y, z, r, c = P.gold) { b.cyl(r * 0.62, r * 1.1, P.sandst, x, y, z, { n: 14 }); b.lathe([[r * 0.62, 0], [r * 0.95, r * 0.35], [r, r * 0.7], [r * 0.72, r * 1.25], [r * 0.25, r * 1.7], [0.002, r * 2.3]], c, x, y + r * 1.1, z, { n: 20, m: 1 }); b.box(0.005, r * 0.9, 0.005, P.gold, x, y + r * 3.3, z, { m: 1 }).box(r * 0.5, 0.005, 0.005, P.gold, x, y + r * 3.85, z, { m: 1 }); }

  /* ---------- Koka laiki ---------- */
  const tent = (b, x, z, r = 0.13, h = 0.2, c = '#C9A878') => { b.cone(r, h, c, x, 0, z, { n: 9, g: [0.8, 1.1] }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; b.rod([x + Math.cos(a) * r * 1.02, 0, z + Math.sin(a) * r * 1.02], [x - Math.cos(a) * 0.022, h * 1.16, z - Math.sin(a) * 0.022], 0.0045, P.woodD); } b.ext([[-0.03, 0], [0.03, 0], [0, 0.09]], 0.01, P.ink, x, 0, z + r * 0.8, { rx: -0.52 }); };
  function hut(b, x, z, w = 0.2, d = 0.15, o = {}) {   // guļbūve ar salmu jumtu
    b.at(x, o.y || 0, z, o.ry || 0, () => {
      const n = 6, t = 0.02; for (let i = 0; i < n; i++) { for (const s of [-1, 1]) { b.cyl(t / 2, w * 1.12, P.wood, 0, t * (i + 0.5), s * d / 2, { rz: Math.PI / 2, n: 7, mid: 1, j: 0.12 }).cyl(t / 2, d * 1.12, P.wood, s * w / 2, t * (i + 0.9), 0, { rx: Math.PI / 2, n: 7, mid: 1, j: 0.12 }); } }
      b.box(w * 0.96, n * t, d * 0.94, P.woodD, 0, 0, 0).gable(d, d * 0.6, w * 0.98, P.wood, 0, n * t, 0, { ry: Math.PI / 2 });
      const rh = d * 0.75, L = Math.hypot(d * 0.65, rh); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.box(w * 1.22, 0.02, L / 2.6, o.roof || P.thatch, 0, n * t + rh * (0.78 - i * 0.33), s * d * (0.13 + i * 0.22), { rx: s * Math.atan2(rh, d * 0.65), mid: 1, j: 0.09 });
      b.box(0.038, 0.075, 0.01, P.ink, 0, 0.005, d / 2 + 0.012);
    });
  }
  function palisade(b, pts, h = 0.13, c = P.wood, y = () => 0) {
    for (let i = 0; i < pts.length - 1; i++) { const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.026));
      for (let k = 0; k < n; k++) { const x = lerp(x0, x1, k / n), z = lerp(z0, z1, k / n), hh = h * rnd(0.92, 1.08); b.cyl(0.012, hh, c, x, y(x, z), z, { n: 7, j: 0.12 }).cone(0.012, 0.02, P.woodL, x, y(x, z) + hh, z, { n: 7 }); } }
  }
  const ring = (r, a0 = 0, a1 = TAU, n = 24, x = 0, z = 0, kz = 1) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return [x + Math.cos(a) * r, z + Math.sin(a) * r * kz]; });
  function mound(b, x, z, r, h, c = P.grass, top = 0.55) { b.lathe([[0.0001, h], [r * top, h], [r * (top + 0.06), h * 0.96], [r * 0.82, h * 0.42], [r * 0.94, h * 0.1], [r, 0]].reverse(), c, x, 0, z, { n: 40, g: [0.82, 1.08] }); }
  function hillfort(b, x, z, r, h, o = {}) {
    mound(b, x, z, r, h, o.c); const R = r * 0.55;
    palisade(b, ring(R, o.a0 ?? 0.5 * Math.PI + 0.3, (o.a0 ?? 0.5 * Math.PI + 0.3) + TAU - 0.6, 26, x, z), 0.11, P.wood, () => h);
    b.at(x, h, z + R, 0, () => { for (const s of [-1, 1]) for (const q of [-0.03, 0.03]) b.cyl(0.011, 0.23, P.woodD, s * 0.05, 0, q, { n: 7 }); b.box(0.14, 0.014, 0.1, P.wood, 0, 0.15, 0).box(0.14, 0.05, 0.008, P.wood, 0, 0.16, 0.045); b.hip(0.17, 0.07, 0.13, 0.05, P.thatch, 0, 0.24, 0); });
    if (o.hall !== 0) hut(b, x - R * 0.25, z - R * 0.3, 0.22, 0.14, { y: h, ry: 0.2 }); if (o.hut2) hut(b, x + R * 0.48, z - R * 0.05, 0.14, 0.11, { y: h, ry: -0.7 });
  }

  /* ---------- Kuģi (garums pa x, priekšgals +x) ---------- */
  function hull(b, L, B, D, c, o = {}) {
    const n = 18, rows = o.rows || 5, sheer = o.sheer ?? 0.35, full = o.full || 2.4, y0 = o.y || 0;
    const pt = (i, v, s) => { const t = i / n * 2 - 1, a = Math.abs(t), e = t > 0 ? full : (o.stern || full), w = Math.max(0.03, 1 - Math.pow(a, e)); return [t * L / 2 * (0.86 + 0.14 * v), y0 + D * v * (1 + sheer * a * a) + D * (o.keel || 0) * a * a * (1 - v), s * B / 2 * w * Math.pow(v, o.v || 0.42)]; };
    for (let r = 0; r < rows; r++) for (const s of [-1, 1]) {
      const l = [], v0 = r / rows, v1 = (r + 1) / rows;
      for (let i = 0; i < n; i++) { const A = pt(i, v0, s), Bq = pt(i + 1, v0, s), Cq = pt(i + 1, v1, s), E = pt(i, v1, s); s > 0 ? l.push(...A, ...Bq, ...Cq, ...A, ...Cq, ...E) : l.push(...A, ...Cq, ...Bq, ...A, ...E, ...Cq); s > 0 ? l.push(...A, ...Cq, ...Bq, ...A, ...E, ...Cq) : l.push(...A, ...Bq, ...Cq, ...A, ...Cq, ...E); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(l, 3)); g.computeVertexNormals();
      const col = o.bands && o.bands[r] ? o.bands[r] : c; b.add(g, col, 0, g.boundingBox ? 0 : (g.computeBoundingBox(), g.boundingBox.min.y), 0, { j: 0.07 });
    }
    const l = [], dv = o.deck ?? 0.8; for (let i = 0; i < n; i++) { const A = pt(i, dv, -0.97), Bq = pt(i + 1, dv, -0.97), Cq = pt(i + 1, dv, 0.97), E = pt(i, dv, 0.97); l.push(...A, ...Cq, ...Bq, ...A, ...E, ...Cq); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(l, 3)); g.computeVertexNormals(); g.computeBoundingBox(); b.add(g, o.dc || P.woodL, 0, g.boundingBox.min.y, 0);
  }
  function mast(b, x, y, h, o = {}) {
    b.cyl(0.011, h, P.wood, x, y, 0, { n: 8, r2: 0.006 });
    (o.sails || []).forEach(([sy, w, sh, col], i) => { b.rod([x + 0.008, y + sy + sh / 2, -w / 2], [x + 0.008, y + sy + sh / 2, w / 2], 0.005, P.woodD); b.sail(w, sh, 0.09 * w / 0.3, col || P.linen, x + 0.014, y + sy, 0, { ry: Math.PI / 2, mid: 1 }); });
    if (o.nest) b.cyl(0.02, 0.026, P.woodD, x, y + h * 0.82, 0, { n: 10, r2: 0.028 });
  }
  function cog(b, o = {}) {
    hull(b, 0.62, 0.24, 0.15, P.wood, { sheer: 0.45, full: 2.2 }); mast(b, 0, 0.1, 0.52, { sails: [[0.31, 0.36, 0.26, o.sail || P.linen]], nest: 1 });
    b.box(0.13, 0.05, 0.16, P.woodD, -0.23, 0.18, 0).box(0.09, 0.04, 0.12, P.woodD, 0.25, 0.19, 0); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.box(0.016, 0.022, 0.01, P.woodD, -0.28 + i * 0.034, 0.23, s * 0.075);
    if (!o.empty) { b.cyl(0.026, 0.045, P.woodL, 0.09, 0.125, 0.04, { n: 12 }).cyl(0.026, 0.045, P.woodL, 0.1, 0.125, -0.03, { n: 12 }).box(0.05, 0.04, 0.05, P.thatch, -0.08, 0.125, 0.04); person(b, -0.22, 0, { y: 0.23, c: P.red, s: 0.7 }); }
    if (o.mark) b.box(0.004, 0.13, 0.03, P.red, 0.086, 0.34, 0).box(0.004, 0.03, 0.13, P.red, 0.086, 0.39, 0);
  }
  function longship(b) {
    hull(b, 0.72, 0.17, 0.09, P.wood, { sheer: 1.1, full: 2, rows: 4 });
    for (const s of [-1, 1]) { b.rod([s * 0.34, 0.12, 0], [s * 0.39, 0.25, 0], 0.013, P.woodD, { r2: 0.008 }); b.sph(0.017, P.woodD, s * 0.385, 0.24, 0, { sx: 1.5 }); }
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) b.cyl(0.028, 0.007, i % 2 ? P.red : P.gold, -0.21 + i * 0.07, 0.1, s * (0.086 - Math.abs(i - 3) * 0.003), { rx: Math.PI / 2, mid: 1, n: 14 });
    for (let i = 0; i < 5; i++) person(b, -0.18 + i * 0.09, i % 2 ? 0.02 : -0.02, { y: 0.055, c: ['#6E7F6A', '#8C5A46', '#7A7F8A'][i % 3], hat: 'cone', s: 0.75, ry: Math.PI / 2 });
    mast(b, 0, 0.05, 0.44, { sails: [[0.28, 0.34, 0.24, '#B8483E']] }); for (let i = -1; i < 2; i++) b.box(0.004, 0.2, 0.034, P.linen, 0.083 - Math.abs(i) * 0.022, 0.24, i * 0.095);
  }
  function galleon(b, o = {}) {
    hull(b, 0.8, 0.27, 0.2, P.wood, { sheer: 0.4, full: 2.3, rows: 6, bands: { 3: P.gold, 4: '#7B3A33' } });
    b.box(0.2, 0.07, 0.2, P.wood, -0.27, 0.22, 0).box(0.13, 0.06, 0.17, '#7B3A33', -0.31, 0.29, 0).box(0.13, 0.05, 0.17, P.wood, 0.25, 0.21, 0); windows(b, 0.1, 0.05, 0.086, 3, 1, { y: 0.3, c: P.gold });
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) b.box(0.022, 0.02, 0.01, P.ink, -0.2 + i * 0.066, 0.115, s * (0.125 - Math.abs(i - 3) * 0.0025)).cyl(0.007, 0.034, P.iron, -0.2 + i * 0.066, 0.125, s * 0.138, { rx: Math.PI / 2, mid: 1, n: 8, m: 1 });
    const s = o.sail || P.linen; mast(b, 0.21, 0.18, 0.5, { sails: [[0.17, 0.26, 0.17, s], [0.35, 0.2, 0.13, s]] }); mast(b, -0.01, 0.16, 0.62, { sails: [[0.2, 0.32, 0.21, s], [0.41, 0.25, 0.15, s]], nest: 1 }); mast(b, -0.23, 0.26, 0.42, { sails: [[0.18, 0.22, 0.17, s]] });
    b.rod([0.36, 0.24, 0], [0.54, 0.34, 0], 0.008, P.woodD);
  }
  function steamer(b, o = {}) {
    const c = o.c || '#2E3634', w = o.w || P.paper; hull(b, 0.92, 0.22, 0.16, c, { sheer: 0.18, full: 3.4, rows: 5, v: 0.24, bands: { 0: '#8A3B34', 1: '#8A3B34', 4: w }, deck: 0.86 });
    b.box(0.44, 0.06, 0.14, w, -0.04, 0.14, 0).box(0.26, 0.05, 0.11, w, 0.0, 0.2, 0).box(0.09, 0.05, 0.13, w, 0.11, 0.25, 0); b.at(-0.04, 0.14, 0, 0, () => windows(b, 0.44, 0.06, 0.07, 9, 1, { w: 0.018, h: 0.018 })); b.at(0.11, 0.25, 0, 0, () => windows(b, 0.09, 0.05, 0.065, 3, 1, { w: 0.02, h: 0.022 }));
    for (let i = 0; i < (o.f || 1); i++) b.cyl(0.03, 0.17, o.fc || P.ink, -0.06 - i * 0.12, 0.25, 0, { n: 16, r2: 0.028, rz: 0.06 }).cyl(0.031, 0.03, o.band || P.red, -0.066 - i * 0.12, 0.34, 0, { n: 16, rz: 0.06 });
    mast(b, 0.32, 0.13, 0.4); mast(b, -0.34, 0.13, 0.34); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.sph(0.02, P.linen, -0.17 + i * 0.07, 0.2, s * 0.074, { sx: 1.7, sy: 0.6 });
    if (o.guns) for (const x of [0.25, -0.27]) b.box(0.07, 0.03, 0.06, P.steel, x, 0.14, 0).rod([x, 0.16, 0.012], [x + (x > 0 ? 0.13 : -0.13), 0.175, 0.012], 0.006, P.steel).rod([x, 0.16, -0.012], [x + (x > 0 ? 0.13 : -0.13), 0.175, -0.012], 0.006, P.steel);
  }
  function rowboat(b, o = {}) {
    hull(b, o.L || 0.36, 0.13, 0.065, o.c || P.wood, { rows: 3, sheer: 0.4, full: 2.2, deck: 0.45 }); for (const x of [-0.08, 0.02, 0.1]) b.box(0.02, 0.008, 0.11, P.woodL, x, 0.05, 0);
    if (o.oars) for (const s of [-1, 1]) b.rod([-0.02, 0.07, s * 0.05], [-0.06, 0.02, s * 0.17], 0.004, P.woodL);
    (o.people || []).forEach((p, i, a) => person(b, lerp(-0.11, 0.1, a.length > 1 ? i / (a.length - 1) : 0.5), i % 2 ? 0.018 : -0.018, { y: 0.028, s: 0.72, ry: Math.PI / 2, ...p }));
    if (o.sail) mast(b, 0.03, 0.03, 0.3, { sails: [[0.18, 0.2, 0.18, o.sail]] });
  }

  /* ---------- Dzelzceļš un tehnika ---------- */
  function rails(b, x0, x1, z, o = {}) { const n = Math.round((x1 - x0) / 0.055); b.box(x1 - x0, 0.012, 0.19, P.stoneD, (x0 + x1) / 2, 0, z); for (let i = 0; i < n; i++) b.box(0.02, 0.01, 0.16, P.woodD, lerp(x0, x1, (i + 0.5) / n), 0.01, z); for (const s of [-1, 1]) b.box(x1 - x0, 0.012, 0.008, P.steel, (x0 + x1) / 2, 0.02, z + s * 0.05, { m: 1 }); }
  const wheel = (b, x, y, z, r, c = P.iron) => b.cyl(r, 0.012, c, x, y, z, { rx: Math.PI / 2, mid: 1, n: 16 }).cyl(r * 0.4, 0.016, P.steel, x, y, z, { rx: Math.PI / 2, mid: 1, n: 10 });
  function loco(b, x, y, z, o = {}) {
    const c = o.c || '#24453A';
    b.at(x, y, z, 0, () => {
      b.box(0.36, 0.022, 0.12, P.ink, 0, 0.045, 0); for (const s of [-1, 1]) { for (const i of [-0.1, -0.02, 0.06]) wheel(b, i, 0.036, s * 0.056, 0.036, '#7F2F33'); wheel(b, 0.14, 0.022, s * 0.056, 0.022, '#7F2F33'); b.box(0.18, 0.008, 0.006, P.steel, -0.02, 0.034, s * 0.066, { m: 1 }); }
      b.cyl(0.048, 0.24, c, 0.05, 0.118, 0, { rz: Math.PI / 2, mid: 1, n: 20 }); for (const i of [-0.04, 0.04, 0.12]) b.cyl(0.0495, 0.007, P.brass, i, 0.118, 0, { rz: Math.PI / 2, mid: 1, n: 20, m: 1 });
      b.cyl(0.05, 0.02, P.ink, 0.175, 0.118, 0, { rz: Math.PI / 2, mid: 1, n: 20 }).cyl(0.016, 0.09, P.ink, 0.13, 0.155, 0, { n: 14, r2: 0.022 }).dome(0.022, P.brass, 0.05, 0.16, 0, { m: 1 }).cyl(0.01, 0.03, P.brass, 0.0, 0.158, 0, { m: 1, n: 10 }).cyl(0.012, 0.014, '#F6D37A', 0.188, 0.165, 0, { rz: Math.PI / 2, mid: 1, m: 2, n: 12 });
      b.box(0.11, 0.13, 0.124, c, -0.125, 0.065, 0).box(0.13, 0.012, 0.142, P.ink, -0.125, 0.195, 0); for (const s of [-1, 1]) b.box(0.05, 0.045, 0.004, '#E9C988', -0.125, 0.135, s * 0.063); b.ext([[0, 0], [0.05, 0], [0, 0.04]], 0.11, '#7F2F33', 0.18, 0.018, 0);
    });
  }
  function wagon(b, x, y, z, o = {}) {
    b.at(x, y, z, 0, () => {
      const L = o.L || 0.27; b.box(L, 0.016, 0.11, P.ink, 0, 0.04, 0); for (const s of [-1, 1]) for (const i of [-L * 0.33, L * 0.33]) wheel(b, i, 0.026, s * 0.055, 0.024);
      if (o.coach) { b.box(L, 0.1, 0.115, o.c || '#24453A', 0, 0.055, 0).box(L * 0.99, 0.008, 0.118, P.brass, 0, 0.082, 0); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) b.box(0.026, 0.034, 0.004, '#E9C988', ((i + 0.5) / 6 - 0.5) * L * 0.94, 0.103, s * 0.058); b.cyl(0.066, L * 1.03, P.stoneG, 0, 0.152, 0, { rz: Math.PI / 2, mid: 1, n: 20, sx: 0.42 }); }
      else if (o.flat) { b.box(L, 0.012, 0.115, P.wood, 0, 0.055, 0); if (o.logs) for (const [q, r] of [[-0.03, 0], [0.003, 0], [0.035, 0], [-0.014, 0.027], [0.018, 0.027]]) b.cyl(0.016, L * 0.92, P.woodL, 0, 0.083 + r, q, { rz: Math.PI / 2, mid: 1, n: 10 }); }
      else { const c = o.c || '#7C4438'; for (let i = 0; i < 5; i++) b.box(L, 0.022, 0.115, c, 0, 0.055 + i * 0.0225, 0, { j: 0.09 }); for (const s of [-1, 1]) { b.box(0.07, 0.1, 0.006, P.woodD, 0, 0.058, s * 0.059); b.box(0.036, 0.018, 0.005, P.ink, -L * 0.36, 0.138, s * 0.059).box(0.036, 0.018, 0.005, P.ink, L * 0.36, 0.138, s * 0.059); for (const i of [-1, 1]) b.box(0.008, 0.112, 0.006, P.iron, i * L * 0.49, 0.055, s * 0.058); } b.cyl(0.066, L * 1.04, P.grey, 0, 0.163, 0, { rz: Math.PI / 2, mid: 1, n: 20, sx: 0.4 }); }
    });
  }
  function tank(b, x, z, ry, c = '#5E6A45', o = {}) {
    b.at(x, 0, z, ry, () => {
      for (const s of [-1, 1]) { b.box(0.27, 0.05, 0.04, P.iron, 0, 0.008, s * 0.07).cyl(0.025, 0.04, P.iron, 0.135, 0.033, s * 0.07, { rx: Math.PI / 2, mid: 1 }).cyl(0.025, 0.04, P.iron, -0.135, 0.033, s * 0.07, { rx: Math.PI / 2, mid: 1 }); for (let i = 0; i < 5; i++) b.cyl(0.02, 0.046, c, -0.1 + i * 0.05, 0.028, s * 0.07, { rx: Math.PI / 2, mid: 1, n: 14 }); b.box(0.3, 0.008, 0.05, c, 0, 0.062, s * 0.07); }
      b.box(0.27, 0.045, 0.1, c, -0.005, 0.03, 0).ext([[-0.13, 0], [0.15, 0], [0.09, 0.034], [-0.12, 0.034]], 0.13, c, 0, 0.066, 0);
      b.lathe([[0.0001, 0.05], [0.036, 0.05], [0.054, 0.036], [0.062, 0], [0.0001, 0]].reverse(), c, 0.005, 0.1, 0, { n: 18 }).cyl(0.018, 0.012, c, -0.01, 0.148, 0.012, { n: 12 }).rod([0.05, 0.126, 0], [0.24, 0.135, 0], 0.0085, c).cyl(0.011, 0.025, P.iron, 0.24, 0.135, 0, { rz: Math.PI / 2, mid: 1, n: 10 });
      if (o.star) b.cyl(0.013, 0.003, P.red, 0.0, 0.125, 0.058, { rx: Math.PI / 2 - 0.35, mid: 1, n: 5 });
    });
  }
  function truck(b, x, z, ry, c = P.olive, o = {}) {
    b.at(x, 0, z, ry, () => { for (const s of [-1, 1]) for (const i of [-0.1, -0.04, 0.1]) wheel(b, i, 0.026, s * 0.05, 0.026, P.ink); b.box(0.3, 0.018, 0.09, P.iron, 0, 0.032, 0).box(0.07, 0.045, 0.08, c, 0.125, 0.045, 0).box(0.07, 0.085, 0.1, c, 0.06, 0.045, 0).box(0.006, 0.034, 0.08, P.glass, 0.096, 0.09, 0); for (const s of [-1, 1]) b.box(0.036, 0.032, 0.004, P.glass, 0.062, 0.088, s * 0.05);
      if (o.logs) for (let i = 0; i < 6; i++) b.cyl(0.017, 0.19, P.woodL, -0.075, 0.066 + Math.floor(i / 3) * 0.03, -0.034 + (i % 3) * 0.034, { rz: Math.PI / 2, mid: 1, n: 10 });
      else { b.box(0.17, 0.034, 0.11, c, -0.07, 0.05, 0); if (o.cover !== 0) b.cyl(0.056, 0.17, o.cc || '#7F8560', -0.07, 0.09, 0, { rz: Math.PI / 2, mid: 1, n: 18, sx: 1.1 }); } });
  }
  function armored(b, x, z, ry, c = P.olive) { b.at(x, 0, z, ry, () => { for (const s of [-1, 1]) for (const i of [-0.08, 0.08]) wheel(b, i, 0.028, s * 0.052, 0.028, P.ink); b.ext([[-0.13, 0], [0.13, 0], [0.13, 0.03], [0.06, 0.045], [0.04, 0.08], [-0.1, 0.08], [-0.13, 0.05]], 0.1, c, 0, 0.034, 0).cyl(0.036, 0.034, c, -0.03, 0.113, 0, { n: 16, r2: 0.03 }).rod([0, 0.13, 0], [0.08, 0.133, 0], 0.005, P.iron); }); }
  function cannon(b, x, z, ry, s = 1) { b.at(x, 0, z, ry, () => { for (const q of [-1, 1]) { b.tor(0.042, 0.006, P.woodD, -0.01, 0.046, q * 0.036, { n: 20, mid: 1 }); for (let i = 0; i < 4; i++) b.box(0.08, 0.006, 0.006, P.wood, -0.01, 0.046, q * 0.036, { rz: i * Math.PI / 4, mid: 1 }); } b.rod([0, 0.05, 0], [-0.15, 0.01, 0], 0.011, P.wood).tilt(0.0, 0.066, 0, 0, 0, 0.12, () => b.lathe([[0.0001, -0.07], [0.021, -0.07], [0.023, -0.05], [0.017, 0.05], [0.0145, 0.1], [0.019, 0.112], [0.019, 0.12], [0.009, 0.12], [0.009, 0.11], [0.0001, 0.11]], '#5B5A4A', 0.02, 0, 0, { rz: -Math.PI / 2, mid: 0, n: 16, m: 1 })); }, s); }

  /* ---------- Priekšmeti ---------- */
  function book(b, x, y, z, s = 1, o = {}) {   // atvērta grāmata
    b.at(x, y, z, o.ry || 0, () => {
      b.box(0.74, 0.02, 0.5, o.c || '#7B2F2F', 0, 0, 0).box(0.05, 0.03, 0.5, o.c || '#7B2F2F', 0, 0, 0);
      for (const q of [-1, 1]) for (let i = 0; i < 5; i++) { const pts = []; for (let k = 0; k <= 10; k++) { const t = k / 10; pts.push([q * t * (0.35 - i * 0.004), 0.02 + i * 0.011 + Math.sin(Math.min(1, t * 1.7) * Math.PI * 0.8) * 0.04 * (0.5 + i * 0.12)]); } const p2 = pts.slice().reverse().map(([a, c]) => [a, Math.max(0.018, c - 0.013)]); b.ext(pts.concat(p2), 0.46, P.paper, 0, Math.min(...p2.map(p => p[1])), 0, { j: 0.02 }); }
      for (const q of [-1, 1]) for (let i = 0; i < 9; i++) if (!(o.pic && q < 0 && i < 6)) b.box(i % 4 === 3 ? 0.14 : 0.21, 0.002, 0.009, '#5B5348', q * 0.19 - (i % 4 === 3 ? 0.035 : 0), 0.102, -0.17 + i * 0.042, { rz: -q * 0.1 });
      if (o.pic) b.box(0.2, 0.002, 0.2, o.pic, -0.19, 0.103, -0.07, { rz: 0.1 }); b.box(0.02, 0.002, 0.56, P.red, 0.01, 0.075, 0.03);
    }, s);
  }
  function stackBooks(b, x, z, list, o = {}) { let y = o.y || 0; list.forEach(([w, h, d, c], i) => { const r = (i % 2 ? -1 : 1) * rnd(0.04, 0.2); b.at(x, y, z, r, () => { b.box(w, h * 0.16, d, c, 0, 0, 0).box(w, h * 0.16, d, c, 0, h * 0.84, 0).box(w * 0.95, h * 0.68, d * 0.95, P.paper, -w * 0.01, h * 0.16, 0).box(0.014, h, d, c, w / 2, 0, 0).box(0.004, h * 0.16, d * 0.5, P.gold, w / 2 + 0.007, h * 0.42, 0, { m: 1 }); }); y += h; }); return y; }
  function scroll(b, x, y, z, s = 1, o = {}) {   // izritināts dokuments ar zīmogu
    b.at(x, y, z, o.ry || 0, () => b.tilt(0, 0, 0, o.rx ?? -0.95, 0, 0, () => {
      b.box(0.56, 0.72, 0.012, P.paper, 0, 0.02, 0, { j: 0.01 }); for (const yy of [0.01, 0.75]) b.cyl(0.03, 0.6, P.paper, 0, yy, 0.012, { rz: Math.PI / 2, mid: 1 }).cyl(0.014, 0.74, P.wood, 0, yy, 0.012, { rz: Math.PI / 2, mid: 1 }).sph(0.024, P.brass, -0.38, yy, 0.012, { mid: 1, m: 1 }).sph(0.024, P.brass, 0.38, yy, 0.012, { mid: 1, m: 1 });
      b.box(0.24, 0.028, 0.004, o.head || P.red, 0, 0.62, 0.008); for (let i = 0; i < 9; i++) b.box(i % 4 === 3 ? 0.28 : 0.42, 0.01, 0.003, '#6B6152', i % 4 === 3 ? -0.07 : 0, 0.56 - i * 0.036, 0.008);
      (o.seals || [P.red]).forEach((c, i, a) => { const sx = (i - (a.length - 1) / 2) * 0.17; b.box(0.02, 0.09, 0.004, c, sx - 0.012, 0.05, 0.008, { rz: 0.15 }).box(0.02, 0.09, 0.004, c, sx + 0.012, 0.05, 0.008, { rz: -0.15 }).cyl(0.05, 0.016, c, sx, 0.14, 0.014, { rx: Math.PI / 2, mid: 1, n: 24 }).tor(0.036, 0.005, c, sx, 0.14, 0.022, { mid: 1, n: 24 }); });
    }), s);
  }
  function crown(b, x, y, z, s = 1) { b.at(x, y, z, 0, () => { b.lathe([[0.2, 0], [0.215, 0.01], [0.215, 0.07], [0.2, 0.08], [0.19, 0.07], [0.19, 0.01], [0.2, 0]], P.gold, 0, 0, 0, { n: 40, m: 1 }).dome(0.185, '#7B2233', 0, 0.06, 0, { sy: 1.05 }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, X = Math.sin(a), Z = Math.cos(a); b.sph(0.017, i % 2 ? '#3E7A62' : P.red, X * 0.214, 0.026, Z * 0.214, { n: 10 }).cone(0.024, 0.1, P.gold, X * 0.208, 0.075, Z * 0.208, { n: 6, m: 1 }).sph(0.014, '#F3EEE0', X * 0.208, 0.17, Z * 0.208, { n: 10 }); if (i % 2 === 0) for (let k = 0; k < 8; k++) { const q = k / 8 * Math.PI / 2, q2 = (k + 1) / 8 * Math.PI / 2; b.rod([X * Math.cos(q) * 0.2, 0.08 + Math.sin(q) * 0.2, Z * Math.cos(q) * 0.2], [X * Math.cos(q2) * 0.2, 0.08 + Math.sin(q2) * 0.2, Z * Math.cos(q2) * 0.2], 0.01, P.gold, { m: 1 }); } } b.sph(0.03, P.gold, 0, 0.27, 0, { m: 1 }).box(0.012, 0.07, 0.012, P.gold, 0, 0.325, 0, { m: 1 }).box(0.045, 0.012, 0.012, P.gold, 0, 0.352, 0, { m: 1 }); }, s); }
  function table(b, x, z, w, d, o = {}) { b.at(x, 0, z, o.ry || 0, () => { const h = o.h || 0.085; o.round ? b.cyl(w / 2, 0.014, o.c || P.wood, 0, h, 0, { n: 32 }).cyl(0.03, h, P.woodD, 0, 0, 0, { r2: 0.022 }) : b.box(w, 0.014, d, o.c || P.wood, 0, h, 0); if (!o.round) for (const s of [-1, 1]) for (const q of [-1, 1]) b.box(0.014, h, 0.014, P.woodD, s * w * 0.45, 0, q * d * 0.4); if (o.cloth) b.box(w * 1.02, h * 0.7, d * 1.03, o.cloth, 0, h * 0.35, 0); }); }
  function press(b) {
    for (const s of [-1, 1]) b.box(0.07, 0.72, 0.09, P.wood, s * 0.23, 0.04, 0).box(0.09, 0.05, 0.5, P.woodD, s * 0.23, 0, 0);
    b.box(0.62, 0.08, 0.13, P.wood, 0, 0.74, 0).box(0.56, 0.07, 0.11, P.wood, 0, 0.56, 0).box(0.42, 0.05, 0.62, P.wood, 0, 0.24, 0.06).box(0.4, 0.05, 0.1, P.woodD, 0, 0.14, 0).box(0.36, 0.024, 0.44, P.stoneG, 0, 0.29, 0.1).box(0.32, 0.01, 0.38, P.iron, 0, 0.312, 0.1);
    b.cyl(0.03, 0.2, P.steel, 0, 0.4, 0, { m: 1 }); for (let i = 0; i < 5; i++) b.tor(0.032, 0.006, P.steel, 0, 0.46 + i * 0.024, 0, { rx: Math.PI / 2 + 0.12, mid: 1, n: 18, m: 1 }); b.box(0.3, 0.05, 0.24, P.woodD, 0, 0.385, 0).rod([-0.02, 0.5, 0], [0.34, 0.5, 0.18], 0.012, P.woodL).sph(0.022, P.woodL, 0.35, 0.48, 0.185);
  }
  const candle = (b, x, z, h = 0.09, y = 0, r = 0.013) => { b.cyl(r, h, P.paper, x, y, z, { n: 12 }).lathe([[0.0001, 0], [0.007, 0.007], [0.0075, 0.013], [0.004, 0.025], [0.0005, 0.036]], '#FFC65C', x, y + h + 0.004, z, { n: 10, m: 2, sx: r / 0.013, sz: r / 0.013, sy: r / 0.013 }); };
  function campfire(b, x, z, s = 1) { b.at(x, 0, z, 0, () => { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; rock(b, Math.cos(a) * 0.055, Math.sin(a) * 0.055, 0.017); } for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; b.rod([Math.cos(a) * 0.045, 0.006, Math.sin(a) * 0.045], [-Math.cos(a) * 0.012, 0.055, -Math.sin(a) * 0.012], 0.007, P.woodD); } }, s); }
  const pole = (b, x, z, h = 0.5, y = 0, c = P.paper) => b.cyl(0.02, 0.015, P.stoneD, x, y, z).cyl(0.0065, h, c, x, y, z, { n: 10, r2: 0.0045 }).sph(0.011, P.brass, x, y + h - 0.003, z, { m: 1, n: 10 });
  function barrel(b, x, z, s = 1, y = 0) { b.at(x, y, z, 0, () => b.lathe([[0.0001, 0], [0.023, 0], [0.028, 0.025], [0.023, 0.05], [0.0001, 0.05]], P.woodL, 0, 0, 0, { n: 14 }).cyl(0.0268, 0.004, P.iron, 0, 0.012, 0).cyl(0.0268, 0.004, P.iron, 0, 0.034, 0), s); }
  const sandbags = (b, x, z, n, ry = 0, rows = 3) => b.at(x, 0, z, ry, () => { for (let r = 0; r < rows; r++) for (let i = 0; i < n - (r % 2); i++) b.sph(0.024, '#C2AF86', (i - (n - 1 - (r % 2)) / 2) * 0.05, r * 0.022, 0, { sx: 1.25, sy: 0.62, n: 10, j: 0.1 }); });
  function wire(b, x0, x1, z) { const n = Math.round((x1 - x0) / 0.12); for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n); b.rod([x - 0.02, 0, z - 0.02], [x + 0.02, 0.075, z + 0.02], 0.004, P.woodD).rod([x + 0.02, 0, z - 0.02], [x - 0.02, 0.075, z + 0.02], 0.004, P.woodD); if (i < n) for (const h of [0.03, 0.055]) b.rod([x, h, z], [lerp(x0, x1, (i + 1) / n), h, z], 0.0016, P.iron); } }
  const fence = (b, x0, z0, x1, z1) => { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.07); for (let i = 0; i <= n; i++) b.box(0.01, 0.05, 0.01, P.wood, lerp(x0, x1, i / n), 0, lerp(z0, z1, i / n)); for (const h of [0.02, 0.038]) b.rod([x0, h, z0], [x1, h, z1], 0.0036, P.woodL); };
  function bridge(b, x0, x1, z, o = {}) {   // mūra arku tilts pa x
    const n = o.n || 5, L = x1 - x0, w = L / n, h = o.h || 0.16, c = o.c || P.brick, d = o.d || 0.13;
    for (let i = 0; i < n; i++) { const pts = [[-w / 2, 0], [-w / 2, h], [w / 2, h], [w / 2, 0], [w * 0.38, 0]]; for (let k = 0; k <= 10; k++) { const a = k / 10 * Math.PI; pts.push([Math.cos(a) * w * 0.38, 0.02 + Math.sin(a) * (h - 0.05)]); } pts.push([-w * 0.38, 0]); b.ext(pts, d, c, x0 + (i + 0.5) * w, 0, z); b.box(0.05, 0.035, d * 1.25, P.stoneD, x0 + i * w, 0, z); }
    b.box(L, 0.012, d * 1.05, P.stone, (x0 + x1) / 2, h, z); for (const s of [-1, 1]) b.box(L, 0.03, 0.012, c, (x0 + x1) / 2, h + 0.01, z + s * d * 0.5);
  }
  function lighthouse(b, x, z, h = 0.6, o = {}) { const n = 6; for (let i = 0; i < n; i++) b.cyl(lerp(0.075, 0.048, i / n), h / n, i % 2 ? (o.c || P.red) : P.paper, x, i * h / n, z, { r2: lerp(0.075, 0.048, (i + 1) / n), n: 24, j: 0.01 }); b.cyl(0.066, 0.012, P.ink, x, h, z).cyl(0.034, 0.055, '#FFE3A0', x, h + 0.012, z, { m: 2 }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; b.cyl(0.0025, 0.03, P.ink, x + Math.cos(a) * 0.06, h + 0.01, z + Math.sin(a) * 0.06, { n: 5 }); } b.dome(0.045, P.red, x, h + 0.067, z).sph(0.008, P.brass, x, h + 0.108, z, { m: 1 }); }
  function stage(b, x, z, w, o = {}) {   // dziesmu svētku estrāde ar kāpnēm
    b.at(x, 0, z, 0, () => { const rows = o.rows || 6; for (let r = 0; r < rows; r++) b.box(w * (0.72 + r * 0.05), 0.035 * (r + 1), 0.075, P.woodL, 0, 0, -r * 0.075); const D = rows * 0.075, H = o.h || 0.5; const pts = [], in_ = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI; pts.push([Math.cos(a) * w * 0.56, Math.sin(a) * H]); in_.push([Math.cos(a) * w * 0.53, Math.sin(a) * (H - 0.03)]); }
      for (let k = 0; k < 5; k++) b.ext(pts.concat(in_.reverse()), 0.03, k % 2 ? P.paper : P.wood, 0, 0, -D * 0.25 - k * D * 0.2), in_.reverse(); });
  }
  function dam(b, x0, x1, z, h, o = {}) { const n = o.n || 6, w = (x1 - x0) / n; for (let i = 0; i <= n; i++) b.box(0.045, h * 1.12, 0.24, P.stone, x0 + i * w, 0, z).box(0.05, 0.05, 0.06, P.stoneD, x0 + i * w, h * 1.12, z - 0.05); for (let i = 0; i < n; i++) b.box(w - 0.045, h * 0.86, 0.05, P.steel, x0 + (i + 0.5) * w, 0, z - 0.06); b.box(x1 - x0 + 0.05, 0.022, 0.12, P.stoneD, (x0 + x1) / 2, h * 1.02, z + 0.03); for (const s of [-0.03, 0.09]) b.box(x1 - x0, 0.004, 0.004, P.iron, (x0 + x1) / 2, h * 1.02 + 0.05, z + s); }
  function starfort(b, x, z, r, o = {}) {   // bastionu cietoksnis
    const p = (R, k) => { const l = []; const n = o.n || 6; for (let i = 0; i < n; i++) { const a = i / n * TAU + 0.26, q = TAU / n; l.push([Math.cos(a - q * 0.24) * R * 0.72, Math.sin(a - q * 0.24) * R * 0.72], [Math.cos(a - q * 0.17) * R * 0.9, Math.sin(a - q * 0.17) * R * 0.9], [Math.cos(a) * R, Math.sin(a) * R], [Math.cos(a + q * 0.17) * R * 0.9, Math.sin(a + q * 0.17) * R * 0.9], [Math.cos(a + q * 0.24) * R * 0.72, Math.sin(a + q * 0.24) * R * 0.72]); } return l; };
    b.slab(p(r), 0.07, P.brick, x, 0, z).slab(p(r * 0.93), 0.09, P.moss, x, 0, z).slab(p(r * 0.7), 0.096, '#CDBE9C', x, 0, z);
  }
  function monument(b, x, z, s = 1) {   // Brīvības piemineklis
    b.at(x, 0, z, 0, () => {
      const g = '#C9C3B4', r = '#B7A28C'; b.cyl(0.3, 0.02, P.stoneD, 0, 0, 0, { n: 40 }).cyl(0.25, 0.02, g, 0, 0.02, 0, { n: 40 }).box(0.3, 0.07, 0.3, g, 0, 0.04, 0).box(0.24, 0.05, 0.24, r, 0, 0.11, 0).box(0.17, 0.1, 0.17, r, 0, 0.16, 0);
      for (const a of [0, 1, 2, 3]) b.at(0, 0, 0, a * Math.PI / 2, () => { for (const q of [-0.055, 0, 0.055]) person(b, q, 0.125, { y: 0.11, c: g, skin: g, s: 0.75 + (q ? 0 : 0.2) }); });
      b.box(0.1, 0.06, 0.1, g, 0, 0.26, 0); for (let i = 0; i < 7; i++) b.box(lerp(0.066, 0.042, i / 7), 0.075, lerp(0.066, 0.042, i / 7), '#D8D2C3', 0, 0.32 + i * 0.075, 0); b.box(0.055, 0.016, 0.055, g, 0, 0.845, 0);
      const c = P.copper; b.lathe([[0.0001, 0], [0.026, 0], [0.018, 0.05], [0.016, 0.075], [0.019, 0.092], [0.009, 0.105], [0.0001, 0.106]], c, 0, 0.861, 0, { n: 14 }).sph(0.0125, c, 0, 0.965, 0); for (const q of [-1, 1]) b.rod([q * 0.014, 0.948, 0], [q * 0.024, 1.0, 0], 0.005, c).rod([q * 0.024, 1.0, 0], [q * 0.012, 1.045, 0.004], 0.0045, c); for (const q of [-0.015, 0, 0.015]) b.ico(0.011, P.gold, q, 1.045 + (q ? 0 : 0.008), 0.004, { m: 1, d: 0 });
    }, s);
  }
  function dish(b, r, o = {}) {   // antenas šķīvis, vērsts +z
    b.lathe(Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [Math.max(0.0001, r * t), r * 0.32 * t * t]; }).concat(Array.from({ length: 9 }, (_, i) => { const t = 1 - i / 8; return [Math.max(0.0001, r * t), r * 0.32 * t * t - 0.014]; })), P.paper, 0, 0, 0, { rx: Math.PI / 2, n: 40, mid: 1 });
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.rod([Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2, -0.05], [Math.cos(a) * r * 0.97, Math.sin(a) * r * 0.97, r * 0.27], 0.006, P.steel); } b.tor(r * 0.62, 0.006, P.steel, 0, 0, r * 0.08, { mid: 1, n: 40 });
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.5; b.rod([Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7, r * 0.16], [0, 0, r * 0.78], 0.007, P.steel); } b.cyl(0.035, 0.07, P.stoneG, 0, 0, r * 0.78, { rx: Math.PI / 2, mid: 1 });
  }
  function deer(b, x, z, ry, c = '#9A6C45', s = 1) { b.at(x, 0, z, ry, () => { for (const [i, j] of [[-0.03, -0.011], [-0.03, 0.011], [0.03, -0.011], [0.03, 0.011]]) b.cyl(0.004, 0.065, c, i, 0, j, { n: 6 }); b.sph(0.024, c, 0, 0.058, 0, { sx: 1.75 }).rod([0.034, 0.085, 0], [0.056, 0.128, 0], 0.011, c, { r2: 0.008 }).sph(0.011, c, 0.066, 0.122, 0, { sx: 1.6 }); for (const q of [-1, 1]) b.rod([0.057, 0.138, q * 0.005], [0.042, 0.185, q * 0.028], 0.0026, P.linen).rod([0.05, 0.16, q * 0.016], [0.072, 0.188, q * 0.022], 0.0022, P.linen).rod([0.046, 0.172, q * 0.022], [0.03, 0.2, q * 0.018], 0.0022, P.linen); }, s); }
  function stork(b, x, z, ry, y = 0) { b.at(x, y, z, ry, () => { for (const q of [-1, 1]) b.cyl(0.0024, 0.06, P.red, 0, 0, q * 0.007, { n: 5 }); b.sph(0.018, P.paper, 0, 0.054, 0, { sx: 1.6 }).sph(0.014, P.ink, -0.022, 0.056, 0, { sx: 1.4, sy: 0.7 }).rod([0.02, 0.078, 0], [0.034, 0.12, 0], 0.005, P.paper).sph(0.0085, P.paper, 0.036, 0.115, 0).rod([0.042, 0.123, 0], [0.078, 0.112, 0], 0.0026, P.red); }); }
  return { P, person, crowd, horse, spruce, pine, oak, birch, rock, wall, tower, gate, windows, house, townhouse, block, classic, church, onion, tent, hut, palisade, ring, mound, hillfort, hull, mast, cog, longship, galleon, steamer, rowboat, rails, loco, wagon, tank, truck, armored, cannon, book, stackBooks, scroll, crown, table, press, candle, campfire, pole, barrel, sandbags, wire, fence, bridge, lighthouse, stage, dam, starfort, monument, dish, deer, stork, wheel };
})();
