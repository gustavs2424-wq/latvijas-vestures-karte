/* Blender modeļu ielāde (js/models.js = base64 GLB, bez fetch – darbo file://).
   Models.make(nosaukums, {colors}) atgriež klonu ar savu AnimationMixer; Models.ready – kad viss ielādēts. */
const Models = (() => {
  const src = {};
  let ready = false, failed = false;
  const waiters = [];
  const lin = h => new THREE.Color(h).convertSRGBToLinear();
  const has = n => !!src[n];
  const whenReady = cb => { if (ready) cb(); else waiters.push(cb); };
  function b64(s) { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; }
  function finish() { ready = true; waiters.splice(0).forEach(cb => { try { cb(); } catch (e) { /* neviens modelis nedrīkst salauzt lapu */ } }); }
  function prep(g) {
    g.scene.traverse(o => {
      if (o.isMesh) {
        o.geometry.userData.shared = true; o.castShadow = true; o.receiveShadow = true;
        [].concat(o.material).forEach(m => { m.userData.shared = true; m.flatShading = false; if (m.metalness > 0.3) m.metalness = 0.3; });
      }
    });
  }
  // gzip → ArrayBuffer (DecompressionStream; ja nav atbalsta, palieku bez modeļiem un darbojas vecais kods)
  const gunzip = buf => new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  function load() {
    const data = window.MODELS_B64;
    if (!data || !THREE.GLTFLoader || typeof DecompressionStream === 'undefined') { failed = true; finish(); return; }
    const names = Object.keys(data); let left = names.length;
    const one = () => { if (--left === 0) finish(); };
    const loader = new THREE.GLTFLoader();
    names.forEach(k => {
      gunzip(b64(data[k])).then(ab => loader.parse(ab, '', g => { prep(g); src[k] = g; one(); }, () => one())).catch(() => one());
    });
  }

  /* klons: colors = { materiāla_nosaukums: '#hex' } */
  function make(name, o = {}) {
    const s = src[name]; if (!s) return null;
    const g = new THREE.Group(), m = s.scene.clone(true); g.add(m);
    if (o.colors) m.traverse(n => {
      if (!n.isMesh) return;
      const c = o.colors[n.material.name];
      if (c) { n.material = n.material.clone(); n.material.userData.shared = false; n.material.color.copy(lin(c)); }
    });
    if (o.shadow === false) m.traverse(n => { if (n.isMesh) n.castShadow = false; });
    const inst = {
      group: g, root: m, mixer: null, actions: {},
      node(n) { return m.getObjectByName(n); },
      // ieslēdz klipu; speed – ātrums, offset – sākuma fāze 0..1
      play(clip, p = {}) {
        const c = s.animations.find(a => a.name === clip); if (!c) return null;
        if (!inst.mixer) inst.mixer = new THREE.AnimationMixer(m);
        const a = inst.mixer.clipAction(c); a.timeScale = p.speed || 1; a.reset().play();
        a.time = (p.offset === undefined ? Math.random() : p.offset) * c.duration;
        if (p.weight !== undefined) a.setEffectiveWeight(p.weight);
        inst.actions[clip] = a; return a;
      },
      stop(clip) { if (inst.actions[clip]) inst.actions[clip].stop(); },
      update(dt) { if (inst.mixer) inst.mixer.update(dt); },
      // skaitļojamie gabali (pilij): bērni ar nosaukumu, kas sākas ar prefiksu
      pieces(prefix = 'p_') {
        const out = [];
        m.traverse(n => { if (n.isMesh && n.name.startsWith(prefix)) out.push(n); });
        return out;
      }
    };
    return inst;
  }
  // statisks klons bez mixer (dekoriem) – ar savienotu ģeometriju
  function stat(name) { const i = make(name); return i ? i.group : null; }

  const api = { make, stat, has, whenReady, get ready() { return ready; }, get failed() { return failed; }, load, lin, _src: src };
  return api;
})();
Models.load();
