// 3D mannequin demos. Poses come from the same 2D keyframes the app already uses
// (side view, 140×100 box, floor at y=88); this file lifts them into 3D, adds depth
// for left/right limbs, rebuilds the equipment and renders with one shared WebGL renderer.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

const FIG = window.FIG;
if (FIG && !FIG.REDUCE) start();

function start() {
  let probe;
  try { probe = new THREE.WebGLRenderer({antialias: true, alpha: true, preserveDrawingBuffer: true}); } catch (e) { return; }
  const css = getComputedStyle(document.documentElement);
  const col = (v, d) => (css.getPropertyValue(v) || '').trim() || d;

  /* ---------- renderers: one for thumbnails, one for large stages ---------- */
  const mk = (w, h, shadow) => {
    const r = shadow === 'probe' ? probe : new THREE.WebGLRenderer({antialias: true, alpha: true, preserveDrawingBuffer: true});
    r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    r.setSize(w, h, false);
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    return r;
  };
  const R = {thumb: mk(320, 228, 'probe'), big: mk(720, 514)};
  R.thumb.domElement.style.display = 'none';

  /* ---------- scene ---------- */
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb2cbcc, 1.25));
  const key = new THREE.DirectionalLight(0xffffff, 2.1);
  key.position.set(2.5, 6, 4.5); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 6; key.shadow.bias = -0.0008;
  Object.assign(key.shadow.camera, {left: -5, right: 5, top: 5, bottom: -5, near: 0.5, far: 20});
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0xbfeff2, 0.9); rim.position.set(-4, 3, -3); scene.add(rim);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({opacity: 0.16}));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(3.4, 64), new THREE.MeshBasicMaterial({color: 0x000000, transparent: true, opacity: 0.04}));
  disc.rotation.x = -Math.PI / 2; disc.position.y = 0.002; scene.add(disc);

  /* ---------- materials ---------- */
  // Satin finish like a jointed artist's mannequin: warm limbs, teal-grey joints
  const M = {
    skin: new THREE.MeshPhysicalMaterial({color: 0xd9a77f, roughness: 0.55, sheen: 0.4, sheenColor: 0xffd9c0, sheenRoughness: 0.6}),
    shirt: new THREE.MeshPhysicalMaterial({color: 0x1d8a95, roughness: 0.8, sheen: 0.6, sheenColor: 0x9fe3e8}),
    shorts: new THREE.MeshPhysicalMaterial({color: 0x26343b, roughness: 0.85, sheen: 0.4, sheenColor: 0x6b7f88}),
    hair: new THREE.MeshPhysicalMaterial({color: 0x3a2a20, roughness: 0.7, sheen: 0.5, sheenColor: 0x8a6a50}),
    shoe: new THREE.MeshPhysicalMaterial({color: 0xf1f3f4, roughness: 0.5, clearcoat: 0.3}),
    pad: new THREE.MeshStandardMaterial({color: 0x2f4c51, roughness: 0.7}),
    steel: new THREE.MeshStandardMaterial({color: 0x9aa0ad, roughness: 0.3, metalness: 0.85}),
    iron: new THREE.MeshStandardMaterial({color: 0x1197a3, roughness: 0.38, metalness: 0.2}),
    mat: new THREE.MeshStandardMaterial({color: 0x5fd0d8, roughness: 0.9, transparent: true, opacity: 0.3}),
    wood: new THREE.MeshStandardMaterial({color: 0xcbb89c, roughness: 0.8}),
    bag: new THREE.MeshStandardMaterial({color: 0x3d4a5c, roughness: 0.85})
  };
  const sh = m => { m.castShadow = true; m.receiveShadow = true; return m; };
  key.shadow.mapSize.set(2048, 2048);

  /* ---------- rig ---------- */
  const UP = new THREE.Vector3(0, 1, 0), tmp = new THREE.Vector3();
  const seg = (r0, r1, mat, sx = 1, sz = 1, k = 1.3) => { const g = new THREE.CylinderGeometry(r1 * k, r0 * k, 1, 24, 1); const m = sh(new THREE.Mesh(g, mat)); m.userData.s = [sx, sz]; scene.add(m); return m; };
  const ball = (r, mat, sx = 1, sy = 1, sz = 1, k = 1.28) => { const m = sh(new THREE.Mesh(new THREE.SphereGeometry(r * k, 28, 20), mat)); m.scale.set(sx, sy, sz); scene.add(m); return m; };
  const ell = mat => { const m = sh(new THREE.Mesh(new THREE.SphereGeometry(1, 36, 24), mat)); scene.add(m); return m; };
  const shoe = () => { const g = new THREE.CapsuleGeometry(0.068, 0.2, 8, 16); g.scale(1, 1, 1.25); const m = sh(new THREE.Mesh(g, M.shoe)); scene.add(m); return m; };
  const rig = {
    head: ell(M.skin), hair: ell(M.hair), nose: ell(M.skin), ears: [ell(M.skin), ell(M.skin)], neck: seg(0.075, 0.07, M.skin),
    yoke: ell(M.shirt), chest: ell(M.shirt), belly: ell(M.shirt), pelvis: ell(M.shorts),
    sleeve: [seg(0.118, 0.106, M.shirt), seg(0.118, 0.106, M.shirt)], ua: [seg(0.1, 0.082, M.skin), seg(0.1, 0.082, M.skin)], fa: [seg(0.076, 0.056, M.skin), seg(0.076, 0.056, M.skin)],
    th: [seg(0.165, 0.14, M.shorts), seg(0.165, 0.14, M.shorts)], thl: [seg(0.122, 0.104, M.skin), seg(0.122, 0.104, M.skin)], sn: [seg(0.104, 0.068, M.skin), seg(0.104, 0.068, M.skin)],
    sJ: [ball(0.1, M.shirt), ball(0.1, M.shirt)], eJ: [ball(0.068, M.skin), ball(0.068, M.skin)], hand: [ell(M.skin), ell(M.skin)],
    hipJ: [ball(0.12, M.shorts), ball(0.12, M.shorts)], kJ: [ball(0.085, M.skin), ball(0.085, M.skin)], aJ: [ball(0.058, M.skin), ball(0.058, M.skin)],
    foot: [shoe(), shoe()]
  };
  const place = (m, a, b) => {
    tmp.subVectors(b, a); const len = Math.max(0.001, tmp.length());
    m.position.addVectors(a, b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(UP, tmp.divideScalar(len));
    m.scale.set(m.userData.s[0], len, m.userData.s[1]);
  };
  // ellipsoid spanning a→b: depth along the body's front, width across the shoulders (z)
  const placeEll = (m, a, b, depth, width, grow = 1) => {
    tmp.subVectors(b, a); const len = Math.max(0.001, tmp.length());
    m.position.addVectors(a, b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(UP, tmp.divideScalar(len));
    m.scale.set(depth, len / 2 * grow, width);
  };
  const V = (p, z = 0) => new THREE.Vector3((p[0] - 70) / 20, (88 - p[1]) / 20, z);
  const SW = 0.42, HW = 0.19;
  // Which way the body faces is fixed per exercise (sign f), so feet and face never flip mid-rep.
  function facing(frames) {
    let sum = 0, arm = 0;
    frames.forEach(P => {
      const a = V(P.p);
      [['ka', 'fa'], ['kb', 'fb']].forEach(([k, f]) => { const b = V(P[f]), c = V(P[k]); sum += (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x); });
      arm += (V(P.ha).x - V(P.s).x) + (V(P.hb).x - V(P.s).x);
    });
    if (Math.abs(sum) > 0.08) return Math.sign(sum);
    return arm < 0 ? -1 : 1;
  }
  const n2 = new THREE.Vector3(), fw3 = new THREE.Vector3();
  function pose(P, f) {
    const S = V(P.s), Pp = V(P.p), H = V(P.h);
    const C = P.c ? V(P.c) : S.clone().add(Pp).multiplyScalar(0.5);
    const Mid = S.clone().multiplyScalar(0.25).add(C.clone().multiplyScalar(0.5)).add(Pp.clone().multiplyScalar(0.25));
    // chest normal: perpendicular to the spine, on the front side
    const u = new THREE.Vector3().subVectors(S, Pp).normalize();
    n2.set(u.y * f, -u.x * f, 0);
    // torso: rib cage, waist, pelvis as overlapping ellipsoids
    const chestTop = S.clone().addScaledVector(u, 0.06), chestBot = S.clone().lerp(Mid, 1.15);
    placeEll(rig.chest, chestBot, chestTop, 0.25, 0.42, 1.08);
    rig.yoke.position.copy(S).addScaledVector(u, -0.05); rig.yoke.quaternion.copy(rig.chest.quaternion); rig.yoke.scale.set(0.18, 0.14, 0.54);
    rig.chest.position.addScaledVector(n2, 0.03);
    placeEll(rig.belly, Pp.clone().lerp(Mid, 0.25), Mid.clone().lerp(S, 0.1), 0.2, 0.34, 1.15);
    placeEll(rig.pelvis, Pp.clone().addScaledVector(u, -0.12), Pp.clone().addScaledVector(u, 0.14), 0.22, 0.35, 1.1);
    // neck and head: hair at the back, nose shows which way the face points
    const neckTop = H.clone().lerp(S, 0.5);
    place(rig.neck, S, neckTop);
    const hu = new THREE.Vector3().subVectors(H, S).normalize();
    rig.head.position.copy(H); rig.head.quaternion.setFromUnitVectors(UP, hu); rig.head.scale.set(0.235, 0.28, 0.215);
    const hn = new THREE.Vector3(hu.y * f, -hu.x * f, 0);
    rig.hair.position.copy(H).addScaledVector(hn, -0.035).addScaledVector(hu, 0.05);
    rig.hair.quaternion.copy(rig.head.quaternion); rig.hair.scale.set(0.228, 0.255, 0.225);
    rig.nose.position.copy(H).addScaledVector(hn, 0.225).addScaledVector(hu, -0.01);
    rig.nose.quaternion.copy(rig.head.quaternion); rig.nose.scale.set(0.035, 0.05, 0.03);
    rig.ears.forEach((e, i) => { e.position.copy(H); e.position.z = (i ? -1 : 1) * 0.215; e.quaternion.copy(rig.head.quaternion); e.scale.set(0.045, 0.065, 0.025); });
    // arms
    [['ea', 'ha', SW], ['eb', 'hb', -SW]].forEach(([e, h, z], i) => {
      const s = S.clone(); s.z = z * 0.95; s.addScaledVector(u, -0.04);
      const E = V(P[e], z * 0.97), Hh = V(P[h], z * 0.93);
      rig.sJ[i].position.copy(s); rig.eJ[i].position.copy(E);
      const sl = s.clone().lerp(E, 0.42); place(rig.sleeve[i], s, sl); place(rig.ua[i], sl.clone().lerp(s, 0.05), E); place(rig.fa[i], E, Hh);
      const fd = new THREE.Vector3().subVectors(Hh, E).normalize();
      rig.hand[i].position.copy(Hh).addScaledVector(fd, 0.05); rig.hand[i].quaternion.setFromUnitVectors(UP, fd); rig.hand[i].scale.set(0.08, 0.115, 0.06);
    });
    // legs; feet near the floor sit flat, others point perpendicular to the shin
    [['ka', 'fa'], ['kb', 'fb']].forEach(([k, fk], i) => {
      const z = i ? -HW : HW, hp = Pp.clone(); hp.z = z;
      const K = V(P[k], z), F = V(P[fk], z);
      rig.hipJ[i].position.copy(hp); rig.kJ[i].position.copy(K); rig.aJ[i].position.copy(F);
      const mid = hp.clone().lerp(K, 0.55); place(rig.th[i], hp, mid); place(rig.thl[i], mid.clone().lerp(hp, 0.04), K); place(rig.sn[i], K, F);
      const d = new THREE.Vector3(F.x - K.x, F.y - K.y, 0).normalize();
      if (F.y < 0.22 && Math.abs(d.y) > 0.35) fw3.set(f, 0, 0);              // planted: flat on the floor
      else fw3.set(-d.y * f, d.x * f, 0).normalize();                       // in the air: perpendicular to the shin
      const ft = rig.foot[i];
      ft.position.set(F.x + fw3.x * 0.1, Math.max(0.07, F.y + fw3.y * 0.1 - 0.02), z);
      ft.quaternion.setFromUnitVectors(UP, fw3);
    });
  }

  /* ---------- equipment ---------- */
  const dumbbell = () => {
    const g = new THREE.Group();
    const bar = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 12), M.steel)); bar.rotation.x = Math.PI / 2; g.add(bar);
    [-0.17, 0.17].forEach(z => { const pl = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.09, 6), M.iron)); pl.rotation.x = Math.PI / 2; pl.position.z = z; g.add(pl); });
    return g;
  };
  const kettlebell = () => {
    const g = new THREE.Group();
    const b = sh(new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 16), M.iron)); b.position.y = -0.12; g.add(b);
    const hd = sh(new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.025, 10, 24, Math.PI), M.iron)); hd.position.y = 0.0; hd.rotation.y = Math.PI / 2; g.add(hd);
    return g;
  };
  const backpack = () => { const m = sh(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.38, 0.2), M.bag)); return m; };
  const num = (s, a) => { const m = s.match(new RegExp(a + '="([-\\d.]+)"')); return m ? +m[1] : 0; };
  function staticPiece(str, g) {
    if (/<polyline/.test(str)) {
      const pts = str.match(/points="([^"]+)"/)[1].trim().split(/\s+/).map(p => p.split(',').map(Number));
      for (let i = 0; i < pts.length - 1; i++) {
        const a = V(pts[i]), b = V(pts[i + 1]), len = a.distanceTo(b) + 0.22;
        const m = sh(new THREE.Mesh(new THREE.BoxGeometry(len, 0.17, 0.62), M.pad)); m.receiveShadow = true;
        m.position.addVectors(a, b).multiplyScalar(0.5); m.position.y -= 0.03;
        m.rotation.z = Math.atan2(b.y - a.y, b.x - a.x); g.add(m);
      }
    } else if (/<line/.test(str)) {
      const sw = num(str, 'stroke-width'); if (sw <= 1.5) return; // floor line
      const a = V([num(str, 'x1'), num(str, 'y1')]), b = V([num(str, 'x2'), num(str, 'y2')]);
      const zs = sw >= 3 ? [0] : [-0.22, 0.22];
      zs.forEach(z => { const m = seg(sw >= 3 ? 0.05 : 0.032, sw >= 3 ? 0.05 : 0.032, M.steel, 1, 1, 1); scene.remove(m); const A = a.clone(), B = b.clone(); A.z = B.z = z; place(m, A, B); g.add(m); });
    } else if (/<rect/.test(str)) {
      const x = num(str, 'x'), y = num(str, 'y'), w = num(str, 'width'), h = num(str, 'height');
      if (y >= 87) { const m = new THREE.Mesh(new THREE.BoxGeometry(w / 20, 0.025, 1.3), M.mat); m.position.set((x + w / 2 - 70) / 20, 0.013, 0); m.receiveShadow = true; g.add(m); }
      else { const m = sh(new THREE.Mesh(new THREE.BoxGeometry(w / 20, h / 20, 1.6), M.wood)); m.position.set((x + w / 2 - 70) / 20, (88 - y - h / 2) / 20, -0.4); g.add(m); }
    } else if (/<circle/.test(str)) {
      const c = V([num(str, 'cx'), num(str, 'cy')]), r = num(str, 'r') / 20;
      const m = sh(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.55, 20), M.pad)); m.rotation.x = Math.PI / 2; m.position.copy(c); g.add(m);
    }
  }
  const CACHE = new Map();
  function kit(x) {
    if (CACHE.has(x._aid)) return CACHE.get(x._aid);
    const g = new THREE.Group(), dyn = [];
    const s = x.s, e = x.e || x.s;
    s.forEach((it, i) => {
      if (typeof it === 'string') staticPiece(it, g);
      else if (it.k === 'db' || it.k === 'kb' || it.k === 'bag') {
        const b = e[i] && e[i].k === it.k ? e[i] : it;
        const objs = it.k === 'db' ? [dumbbell(), dumbbell()] : [it.k === 'kb' ? kettlebell() : backpack()];
        objs.forEach(o => g.add(o));
        dyn.push({k: it.k, a: it, b, objs});
      }
    });
    // framing: bounding box of both key poses plus equipment
    const box = new THREE.Box3().setFromObject(g);
    [s, e].forEach(fr => fr.forEach(it => { if (it && it.k === 'fig') Object.keys(it.P).forEach(k => { const v = V(it.P[k]); box.expandByPoint(v.clone().setZ(0.5)); box.expandByPoint(v.clone().setZ(-0.5)); }); }));
    box.expandByPoint(new THREE.Vector3(box.min.x, 0, 0));
    const ctr = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
    const figA = s.find(q => q && q.k === 'fig'), figB = e.find(q => q && q.k === 'fig');
    const k = {g, dyn, ctr, size, figA, figB, face: facing([figA.P, (figB || figA).P])};
    CACHE.set(x._aid, k); return k;
  }
  const lerp = (a, b, t) => a + (b - a) * t, lp = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
  const PK = ['h','s','p','ea','ha','eb','hb','ka','fa','kb','fb'];
  function frame(x, t) {
    const K = kit(x);
    t = t * t * (3 - 2 * t); // ease in and out like a real rep
    const A = K.figA.P, B = (K.figB || K.figA).P, P = {};
    PK.forEach(q => { P[q] = lp(A[q], B[q], t); });
    if (A.c || B.c) { const mid = Q => [(Q.s[0] + Q.p[0]) / 2, (Q.s[1] + Q.p[1]) / 2]; P.c = lp(A.c || mid(A), B.c || mid(B), t); }
    pose(P, K.face);
    K.dyn.forEach(d => {
      const pos = [lerp(d.a.x, d.b.x, t), lerp(d.a.y, d.b.y, t)];
      const near = [['ha', SW * 0.92], ['hb', -SW * 0.92]].filter(([h]) => Math.hypot(P[h][0] - pos[0], P[h][1] - pos[1]) < 8);
      if (d.k === 'db') {
        const zs = near.length ? near.map(n => n[1]) : [0];
        d.objs.forEach((o, i) => { o.visible = i < zs.length; if (o.visible) o.position.copy(V(pos, zs[i])); });
      } else {
        const z = d.k === 'kb' ? 0 : (near[0] ? near[0][1] : 0);
        d.objs[0].position.copy(V(pos, z));
      }
    });
    return K;
  }

  /* ---------- cameras ---------- */
  const cam = new THREE.PerspectiveCamera(30, 1.4, 0.1, 60);
  function aim(K, yaw, aspect, tight) {
    const elev = 0.2, fov = cam.fov * Math.PI / 180;
    const w = Math.max(K.size.x, 1.6), h = Math.max(K.size.y, 1.6);
    const effW = Math.abs(Math.cos(yaw)) * w + Math.abs(Math.sin(yaw)) * 1.3;
    const dist = Math.max(h / 2 / Math.tan(fov / 2), effW / 2 / Math.tan(fov / 2) / aspect) * (tight ? 1.18 : 1.3) + 1.2;
    cam.aspect = aspect;
    cam.position.set(K.ctr.x + Math.sin(yaw) * dist, K.ctr.y + Math.sin(elev) * dist, Math.cos(yaw) * dist);
    cam.lookAt(K.ctr.x, K.ctr.y, 0); cam.updateProjectionMatrix();
    key.target.position.set(K.ctr.x, 0, 0); key.position.set(K.ctr.x + 2.5, 6, 4.5);
    disc.position.x = K.ctr.x;
  }

  /* ---------- stages ---------- */
  const stages = new Set(), vis = new Set();
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) vis.add(e.target); else vis.delete(e.target); }), {rootMargin: '80px'});
  function adopt(el) {
    if (el.dataset.m3 || !FIG.AREG[el.dataset.a]) return;
    el.dataset.m3 = '1';
    const c = document.createElement('canvas'); c.className = 'm3c'; el.prepend(c);
    el._c = c; el._ctx = c.getContext('2d'); el._yaw = -0.62; el._auto = true; el._t0 = performance.now() * Math.random();
    if (el.classList.contains('big')) {
      let sx = null, sy = 0, y0 = 0;
      c.style.touchAction = 'pan-y';
      c.addEventListener('pointerdown', ev => { sx = ev.clientX; sy = ev.clientY; y0 = el._yaw; el._auto = false; c.setPointerCapture(ev.pointerId); });
      c.addEventListener('pointermove', ev => { if (sx == null) return; el._yaw = y0 + (ev.clientX - sx) / 120; });
      const up = () => { sx = null; clearTimeout(el._rt); el._rt = setTimeout(() => { el._auto = true; }, 5000); };
      c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    }
    stages.add(el); io.observe(el);
  }
  const scan = root => (root.querySelectorAll ? root.querySelectorAll('.stage[data-a]') : []).forEach(adopt);
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) { if (n.matches && n.matches('.stage[data-a]')) adopt(n); scan(n); } }))).observe(document.body, {childList: true, subtree: true});
  scan(document);
  document.documentElement.classList.add('m3d');

  let lastThumb = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    const doThumbs = now - lastThumb > 33; if (doThumbs) lastThumb = now;
    vis.forEach(el => {
      if (!el.isConnected) { vis.delete(el); stages.delete(el); return; }
      const big = el.classList.contains('big'); if (!big && !doThumbs) return;
      const x = FIG.AREG[el.dataset.a]; if (!x || !x.s) return;
      const r = big ? R.big : R.thumb, cw = el.clientWidth, ch = el.clientHeight; if (!cw || !ch) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (el._c.width !== Math.round(cw * dpr)) { el._c.width = Math.round(cw * dpr); el._c.height = Math.round(ch * dpr); }
      if (big && el._auto) el._yaw += 0.0035;
      const yaw = big ? el._yaw : -0.62 + Math.sin((now + el._t0) / 2400) * 0.22;
      const t = FIG.phaseT(now);
      scene.children.forEach(o => { if (o.userData.kit) o.visible = false; });
      const K = frame(x, t);
      if (!K.g.parent) { K.g.userData.kit = true; scene.add(K.g); }
      K.g.visible = true;
      const sz = r.getSize(new THREE.Vector2());
      aim(K, yaw, sz.x / sz.y, !big);
      r.render(scene, cam);
      const ctx = el._ctx; ctx.clearRect(0, 0, el._c.width, el._c.height);
      // cover-fit the render into the stage
      const ra = sz.x / sz.y, ca = el._c.width / el._c.height;
      let w = el._c.width, h = el._c.height, ox = 0, oy = 0;
      if (ra > ca) { w = h * ra; ox = (el._c.width - w) / 2; } else { h = w / ra; oy = (el._c.height - h) / 2; }
      ctx.drawImage(r.domElement, ox, oy, w, h);
    });
  }
  requestAnimationFrame(loop);
}
