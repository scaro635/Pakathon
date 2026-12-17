/* Le Pakathon — plateau 3D low-poly (Three.js r128). PakaBoard.mount(canvas, options) */
(function () {
  'use strict';
  function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var WP = [[700, 70], [610, 150], [560, 250], [470, 320], [340, 262], [240, 170], [200, 280], [170, 380], [185, 440], [180, 514]];
  var TYPES = ['depart', 'bleu', 'bleu', 'rouge', 'bleu', 'surprise', 'bleu', 'rouge', 'bleu', 'epicerie', 'bleu', 'surprise', 'bleu', 'rouge', 'bleu', 'surprise', 'rouge', 'bleu', 'epicerie', 'bleu', 'bleu', 'rouge', 'surprise', 'bleu', 'bleu', 'rouge', 'bleu', 'epicerie', 'bleu', 'bleu', 'rouge', 'surprise', 'bleu', 'bleu', 'rouge', 'bleu', 'epicerie', 'bleu', 'bleu', 'surprise', 'rouge', 'bleu', 'bleu', 'bleu', 'epicerie', 'bleu', 'rouge', 'surprise', 'bleu', 'arrivee'];
  var LOOK = { depart: ['#F2EFE6', 'GO'], bleu: ['#3EE6E0', '+2'], rouge: ['#FF4D5E', '−1'], surprise: ['#FF3E8A', '?'], epicerie: ['#7BE36B', 'PACK'], arrivee: ['#FFD36B', 'FIN'] };
  var SEINE = [[1400, 430], [830, 410], [560, 420], [300, 470], [0, 580], [-500, 740]];
  var STREETS = [[[0, 110], [800, 40]], [[0, 240], [520, 200]], [[420, 0], [330, 560]], [[120, 0], [60, 330]], [[600, 0], [800, 260]], [[560, 560], [800, 470]]];
  function W(p) { return [(p[0] - 400) / 20, (p[1] - 280) / 20]; }
  function dseg(x, z, a, b) {
    var dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz, t = L ? ((x - a[0]) * dx + (z - a[1]) * dz) / L : 0;
    t = Math.max(0, Math.min(1, t)); var ex = a[0] + dx * t - x, ez = a[1] + dz * t - z; return Math.sqrt(ex * ex + ez * ez);
  }
  function dpoly(x, z, P) { var m = 1e9; for (var i = 0; i < P.length - 1; i++) m = Math.min(m, dseg(x, z, P[i], P[i + 1])); return m; }

  /* ---------- personnages style Mii ---------- */
  var MII_TRAITS = {
    Yohan: { skin: '#A87350', hair: '#17110E', hs: 'buzz', mouth: 'neutral', must: true },
    Bilal: { skin: '#C08A5E', hair: '#15100E', hs: 'swept', mouth: 'grin' },
    Oscar: { skin: '#F0C8AA', hair: '#3A2A20', hs: 'fringe', mouth: 'neutral', must: true, beard: 'goatee' },
    Lancelot: { skin: '#EDBC9C', hair: '#3B2618', hs: 'side', mouth: 'smile', must: true, beard: 'full' },
    Ael: { skin: '#F2CBB0', hair: '#2A1C14', hs: 'swept', mouth: 'neutral', must: true, beard: 'stubble' },
    Julien: { skin: '#F3C6AE', hair: '#6B4A30', hs: 'fringe', mouth: 'smile' },
    Raphael: { skin: '#EFC4A4', hair: '#2A1C14', hs: 'curly', mouth: 'grin', beard: 'chin' }
  };
  function buildMii(T, grad, o) {
    o = o || {};
    function col(c) { return new T.Color(c); }
    function M(c, x) { var p = { color: col(c), gradientMap: grad }; for (var k in (x || {})) p[k] = x[k]; return new T.MeshToonMaterial(p); }
    function part(geo, mat, x, y, z, par, sx, sy, sz) { var m = new T.Mesh(geo, mat); m.position.set(x, y, z); if (sx) m.scale.set(sx, sy, sz); m.castShadow = true; par.add(m); return m; }
    var g = new T.Group(), R = 0.25;
    var skinC = col(o.skin || '#E8B894'), skinM = M(skinC), noseM = M(skinC.clone().multiplyScalar(0.9)), shirtM = M(o.shirt || '#3EE6E0'), pantsM = M(o.pants || '#2B3350'), shoeM = M(o.shoes || '#F2F2F2'), hairM = M(o.hair || '#2A1C14', { side: T.DoubleSide });
    if (o.glow) { shirtM.emissive = col(o.shirt); shirtM.emissiveIntensity = 0.12; }
    var legs = [-1, 1].map(function (s) {
      var p = new T.Group(); p.position.set(0.075 * s, 0.42, 0); g.add(p);
      part(new T.CylinderGeometry(0.062, 0.055, 0.36, 12), pantsM, 0, -0.18, 0, p);
      part(new T.SphereGeometry(0.068, 12, 8), shoeM, 0, -0.375, 0.035, p, 1, 0.62, 1.45);
      return p;
    });
    part(new T.SphereGeometry(0.16, 16, 10), pantsM, 0, 0.42, 0, g, 1, 0.5, 0.78);
    part(new T.CylinderGeometry(0.148, 0.16, 0.3, 18), shirtM, 0, 0.57, 0, g, 1, 1, 0.78);
    part(new T.SphereGeometry(0.15, 16, 10), shirtM, 0, 0.71, 0, g, 1.08, 0.5, 0.8);
    var arms = [-1, 1].map(function (s) {
      var p = new T.Group(); p.position.set(0.185 * s, 0.7, 0); p.rotation.z = 0.1 * s; g.add(p);
      part(new T.SphereGeometry(0.058, 10, 8), shirtM, 0, 0, 0, p);
      part(new T.CylinderGeometry(0.052, 0.045, 0.3, 10), shirtM, 0, -0.15, 0, p);
      part(new T.SphereGeometry(0.05, 10, 8), skinM, 0, -0.32, 0, p);
      return p;
    });
    part(new T.CylinderGeometry(0.05, 0.055, 0.1, 10), skinM, 0, 0.78, 0, g);
    var hd = new T.Group(); hd.position.y = 1.0; g.add(hd);
    var SX = 0.95, SY = 1.04, SZ = 0.93;
    var skull = part(new T.SphereGeometry(R, 28, 20), skinM, 0, 0, 0, hd, SX, SY, SZ);
    [-1, 1].forEach(function (s) { part(new T.SphereGeometry(0.058, 10, 8), skinM, s * R * SX * 0.97, -0.02, -0.01, hd, 0.5, 1, 0.8); });
    part(new T.SphereGeometry(0.036, 10, 8), noseM, 0, -0.035, R * SZ + 0.008, hd, 1, 1.1, 1);
    /* visage dessiné, plaqué sur l'avant du crâne */
    var P0 = Math.PI / 2 - 0.95, PL = 1.9, T0 = 0.72, TL = 2.0, S = 512;
    function C(x, y) { var th = Math.acos(Math.max(-1, Math.min(1, y / R))), st = Math.sin(th) || 1e-3, ph = Math.acos(Math.max(-1, Math.min(1, -x / (R * st)))); return [(ph - P0) / PL * S, (th - T0) / TL * S]; }
    var cv = document.createElement('canvas'); cv.width = cv.height = S; var c = cv.getContext('2d');
    var hairCss = '#' + col(o.hair || '#2A1C14').getHexString(), browCss = hairCss;
    function poly(pts, fill, alpha) { c.globalAlpha = alpha == null ? 1 : alpha; c.fillStyle = fill; c.beginPath(); pts.forEach(function (q, i) { var p = C(q[0], q[1]); if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); c.globalAlpha = 1; }
    function jaw(top, alpha, fill) { var pts = [], k; for (k = 0; k <= 16; k++) { var a = -1.25 + 2.5 * k / 16; pts.push([Math.sin(a) * 0.235, top - (1 - Math.cos(a)) * 0.0]); } for (k = 16; k >= 0; k--) { var b = -1.3 + 2.6 * k / 16; pts.push([Math.sin(b) * 0.2, -0.245 + (1 - Math.cos(b)) * 0.12]); } poly(pts, fill || hairCss, alpha); }
    if (o.beard === 'full') jaw(-0.035, 0.95);
    if (o.beard === 'stubble') jaw(-0.04, 0.28);
    [-1, 1].forEach(function (s) { var p = C(s * 0.13, -0.065); c.globalAlpha = 0.16; c.fillStyle = '#FF6A7A'; c.beginPath(); c.ellipse(p[0], p[1], 30, 18, 0, 0, 6.3); c.fill(); c.globalAlpha = 1; });
    if (o.beard === 'goatee') { poly([[-0.07, -0.135], [0.07, -0.135], [0.05, -0.205], [0, -0.225], [-0.05, -0.205]], hairCss, 0.95); }
    if (o.beard === 'chin') { poly([[-0.045, -0.175], [0.045, -0.175], [0.03, -0.215], [0, -0.225], [-0.03, -0.215]], hairCss, 0.9); }
    [-1, 1].forEach(function (s) {
      var e = C(s * 0.085, 0.0);
      c.fillStyle = '#FFFFFF'; c.beginPath(); c.ellipse(e[0], e[1], 40, 30, 0, 0, 6.3); c.fill();
      c.fillStyle = o.iris || '#4A2E1E'; c.beginPath(); c.arc(e[0] + s * -3, e[1] + 2, 24, 0, 6.3); c.fill();
      c.fillStyle = '#0B0B10'; c.beginPath(); c.arc(e[0] + s * -3, e[1] + 2, 13, 0, 6.3); c.fill();
      c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(e[0] + s * -3 - 8, e[1] - 7, 7, 0, 6.3); c.fill();
      c.strokeStyle = '#1A1010'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.ellipse(e[0], e[1], 40, 30, 0, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
      if (o.female) { c.lineWidth = 5; [0, 1, 2].forEach(function (k) { var a = Math.PI * (s > 0 ? 1.75 + k * 0.08 : 1.25 - k * 0.08); c.beginPath(); c.moveTo(e[0] + Math.cos(a) * 40, e[1] + Math.sin(a) * 30); c.lineTo(e[0] + Math.cos(a) * 54, e[1] + Math.sin(a) * 42); c.stroke(); }); }
      var b0 = C(s * 0.045, 0.072), b1 = C(s * 0.13, 0.078);
      c.strokeStyle = browCss; c.lineWidth = o.female ? 8 : 15; c.beginPath(); c.moveTo(b0[0], b0[1]); c.quadraticCurveTo((b0[0] + b1[0]) / 2, Math.min(b0[1], b1[1]) - 10, b1[0], b1[1]); c.stroke();
    });
    if (o.must) poly([[-0.075, -0.07], [0, -0.06], [0.075, -0.07], [0.065, -0.093], [0, -0.083], [-0.065, -0.093]], hairCss, 0.95);
    var m0 = C(-0.06, -0.115), m1 = C(0.06, -0.115), mc = C(0, -0.13), mouth = o.mouth || 'smile';
    c.lineCap = 'round';
    if (mouth === 'grin') {
      c.fillStyle = '#7A1F2A'; c.beginPath(); c.moveTo(m0[0], m0[1]); c.quadraticCurveTo(mc[0], mc[1] + 46, m1[0], m1[1]); c.closePath(); c.fill();
      c.save(); c.clip(); c.fillStyle = '#FFFFFF'; c.fillRect(m0[0], m0[1] - 4, m1[0] - m0[0], 14); c.restore();
    } else {
      c.strokeStyle = o.lips ? '#' + col(o.lips).getHexString() : '#7A3A2E'; c.lineWidth = o.lips ? 11 : 7; c.beginPath(); c.moveTo(m0[0] + 8, m0[1]); c.quadraticCurveTo(mc[0], mc[1] + (mouth === 'smile' ? 26 : 6), m1[0] - 8, m1[1]); c.stroke();
    }
    var tex = new T.CanvasTexture(cv); tex.anisotropy = 4;
    var dec = new T.Mesh(new T.SphereGeometry(R * 1.008, 36, 28, P0, PL, T0, TL), new T.MeshToonMaterial({ map: tex, transparent: true, gradientMap: grad, depthWrite: false }));
    skull.add(dec);
    /* cheveux */
    var hs = o.hs || (o.hair ? 'short' : 'none');
    if (hs !== 'none') {
      var capT = hs === 'fringe' ? 1.3 : hs === 'buzz' ? 1.12 : hs === 'long' ? 1.25 : 1.2, capR = hs === 'buzz' ? 1.03 : hs === 'curly' ? 1.09 : 1.065;
      var cap = part(new T.SphereGeometry(R * capR, 28, 16, 0, Math.PI * 2, 0, capT), hairM, 0, 0, 0, hd, SX, SY, SZ); cap.rotation.x = hs === 'fringe' ? 0.1 : -0.22;
      part(new T.SphereGeometry(R * (capR - 0.015), 24, 16, Math.PI * 1.5 - 1.25, 2.5, 0.3, hs === 'long' ? 2.4 : 1.8), hairM, 0, 0, 0, hd, SX, SY, SZ);
      if (hs === 'swept') part(new T.SphereGeometry(0.14, 14, 10), hairM, 0.01, 0.2, 0.1, hd, 1.45, 0.62, 1.05).rotation.x = -0.45;
      if (hs === 'side') { part(new T.SphereGeometry(0.13, 14, 10), hairM, -0.07, 0.205, 0.09, hd, 1.4, 0.55, 1.1).rotation.z = 0.25; }
      if (hs === 'fringe') part(new T.SphereGeometry(0.12, 14, 10), hairM, 0.02, 0.15, 0.165, hd, 1.7, 0.5, 0.6).rotation.z = -0.12;
      if (hs === 'curly') for (var k = 0; k < 16; k++) { var th = 0.15 + (k % 3) * 0.38, ph = k * 2.4; part(new T.SphereGeometry(0.075, 8, 6), hairM, Math.sin(th) * Math.cos(ph) * R * 1.05, Math.cos(th) * R * 1.08 + 0.02, Math.sin(th) * Math.sin(ph) * R * 1.0 - 0.01, hd); }
      if (hs === 'long') part(new T.CylinderGeometry(R * 1.0, R * 1.22, 0.5, 18, 1, true, Math.PI * 0.32, Math.PI * 1.36), hairM, 0, -0.2, -0.01, hd);
    }
    g.userData = { arm: arms[0], armL: arms[1], legs: legs, head: hd, shirtMat: shirtM, skinMat: skinM, hairMat: hairM, amp: 0, ph: Math.random() * 6 };
    return g;
  }
  function miiStep(miis, cam, dt, _mv) {
    miis.forEach(function (m) {
      var ud = m.userData; if (!m.parent) return;
      m.getWorldPosition(_mv); if (!ud.lp) ud.lp = _mv.clone();
      var dx = _mv.x - ud.lp.x, dz = _mv.z - ud.lp.z; ud.lp.copy(_mv);
      var sp = Math.min(8, Math.hypot(dx, dz) / Math.max(dt, 1e-3));
      ud.amp += (Math.min(1, sp / 2.2) - ud.amp) * Math.min(1, dt * 8); ud.ph += dt * (2.5 + sp * 4);
      var w = Math.sin(ud.ph) * ud.amp;
      ud.legs[0].rotation.x = w * 0.85; ud.legs[1].rotation.x = -w * 0.85; ud.armL.rotation.x = w * 0.8; ud.arm.rotation.x = -w * 0.8;
      ud.head.rotation.z = Math.sin(ud.ph * 0.35) * 0.05 * (1 - ud.amp);
      if (ud.auto) {
        var want = sp > 0.4 ? Math.atan2(dx, dz) : Math.atan2(cam.position.x - _mv.x, cam.position.z - _mv.z);
        var d = want - (m.parent.rotation.y + m.rotation.y); d = Math.atan2(Math.sin(d), Math.cos(d));
        m.rotation.y += d * Math.min(1, dt * (sp > 0.4 ? 10 : 4));
      }
    });
  }


  function mount(canvas, opt) {
    var T = window.THREE; if (!T || !canvas) return null;
    opt = opt || {};
    if (opt.mode === 'shop') return mountShop(canvas, opt);
    var finaleMode = opt.mode === 'finale', luxeMode = opt.mode === 'luxe', islandMode = opt.mode === 'island' || finaleMode, mystMode = opt.mode === 'mystery', boatMode = opt.mode === 'boat', street = opt.mode === 'street' || luxeMode || islandMode || mystMode || boatMode, faces = opt.faces || {}, players = opt.players || [], current = opt.current;
    var Wd = opt.width || 1280, Ht = opt.height || 720, alive = true, raf = 0;
    var renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(Wd, Ht, false);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    var scene = new T.Scene();
    scene.fog = street ? new T.Fog(0x1b1e48, 16, 52) : new T.Fog(0x1b1e48, 48, 96);
    var cam = new T.PerspectiveCamera(luxeMode ? 42 : islandMode ? 40 : mystMode || boatMode ? 46 : street ? 52 : 33, Wd / Ht, 0.1, 300);
    if (islandMode && !finaleMode) cam.setViewOffset(Wd, Ht, -Wd * 0.16, 0, Wd, Ht);

    var grad = new T.DataTexture(new Uint8Array([95, 175, 255]), 3, 1, T.LuminanceFormat);
    grad.minFilter = grad.magFilter = T.NearestFilter; grad.needsUpdate = true;
    var MC = {};
    function toon(c, e, ei) { var k = c + '|' + (e || '') + '|' + ei; if (!MC[k]) MC[k] = new T.MeshToonMaterial({ color: c, gradientMap: grad, emissive: e || 0, emissiveIntensity: ei == null ? 1 : ei }); return MC[k]; }
    function add(g, m, x, y, z, par) { var o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; (par || scene).add(o); return o; }
    function ctex(w, h, draw) { var c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); var t = new T.CanvasTexture(c); t.anisotropy = 4; return t; }
    function flat(g) { g = g.toNonIndexed(); g.computeVertexNormals(); return g; }
    function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

    /* ---------- lumières ---------- */
    scene.add(new T.HemisphereLight(0x8090ff, 0x2a1830, 0.75));
    scene.add(new T.AmbientLight(0x404070, 0.35));
    var moon = new T.DirectionalLight(0xc4d0ff, 0.85);
    moon.position.set(-18, 34, -14); moon.castShadow = true;
    moon.shadow.mapSize.set(2048, 2048);
    var sc = moon.shadow.camera; sc.left = -34; sc.right = 34; sc.top = 30; sc.bottom = -30; sc.near = 1; sc.far = 90;
    moon.shadow.bias = -0.0006;
    scene.add(moon); scene.add(moon.target);

    /* ---------- tracé ---------- */
    var wp = WP.map(W), segs = [], total = 0;
    for (var i = 0; i < wp.length - 1; i++) {
      var dx = wp[i + 1][0] - wp[i][0], dz = wp[i + 1][1] - wp[i][1], len = Math.sqrt(dx * dx + dz * dz);
      segs.push({ a: wp[i], dx: dx, dz: dz, len: len, s: total }); total += len;
    }
    function at(d) {
      for (var k = 0; k < segs.length; k++) { var s = segs[k]; if (d <= s.s + s.len || k === segs.length - 1) { var t = (d - s.s) / s.len; return { x: s.a[0] + s.dx * t, z: s.a[1] + s.dz * t, tx: s.dx / s.len, tz: s.dz / s.len }; } }
    }
    var N = TYPES.length, cellD = [], pts = [];
    for (var n = 0; n < N; n++) { cellD.push(total * n / (N - 1)); pts.push(at(cellD[n])); }
    var seine = SEINE.map(W);
    var streets = STREETS.map(function (s) {
      var a = s[0].slice(), b = s[1].slice(), ux = b[0] - a[0], uy = b[1] - a[1], L = Math.sqrt(ux * ux + uy * uy); ux /= L; uy /= L;
      function edge(p) { return p[0] <= 0 || p[0] >= 800 || p[1] <= 0 || p[1] >= 560; }
      if (edge(a)) { a[0] -= ux * 500; a[1] -= uy * 500; }
      if (edge(b)) { b[0] += ux * 500; b[1] += uy * 500; }
      return [W(a), W(b)];
    });

    function ribbon(P, w, y, h, m, joints) {
      for (var k = 0; k < P.length - 1; k++) {
        var a = P[k], b = P[k + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.sqrt(dx * dx + dz * dz);
        var o = add(new T.BoxGeometry(L, h, w), m, (a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2); o.rotation.y = -Math.atan2(dz, dx); o.castShadow = false;
      }
      if (joints) P.forEach(function (p) { var c = add(new T.CylinderGeometry(w / 2, w / 2, h, 24), m, p[0], y, p[1]); c.castShadow = false; });
    }
    var ground = add(new T.PlaneGeometry(220, 160), toon(0x262a46), 0, 0, 0); ground.rotation.x = -Math.PI / 2; ground.castShadow = false;
    streets.forEach(function (s) { ribbon(s, 1.25, 0.02, 0.04, toon(0x30354f)); });
    ribbon(seine, 3.6, 0.025, 0.05, toon(0x9a8f78));
    var water = new T.MeshPhongMaterial({ color: 0x1d4f8c, emissive: 0x0b1d44, specular: 0x4a3a28, shininess: 30 });
    ribbon(seine, 2.8, 0.045, 0.05, water, true);
    ribbon(wp, 2.7, 0.04, 0.08, toon(0x777b90), true);
    ribbon(wp, 1.75, 0.08, 0.08, toon(0x3a4060), true);
    // pointillés du parcours
    var dashM = toon(0xffb35c, 0xff9f43, 0.6);
    for (var d0 = 0.5; d0 < total; d0 += 0.9) { var q = at(d0), dd = add(new T.BoxGeometry(0.4, 0.02, 0.07), dashM, q.x, 0.125, q.z); dd.rotation.y = -Math.atan2(q.tz, q.tx); dd.castShadow = false; }

    /* ---------- zones réservées ---------- */
    var res = [];
    function reserve(x, z, hw, hd) { res.push([x, z, hw, hd]); }
    function free(x, z, hw, hd, pad) {
      for (var k = 0; k < res.length; k++) { var r = res[k]; if (Math.abs(x - r[0]) < hw + r[2] + pad && Math.abs(z - r[1]) < hd + r[3] + pad) return false; }
      return true;
    }
    function clear(x, z, hw, hd, route, str, sei) {
      var P = [[x, z], [x - hw, z - hd], [x + hw, z - hd], [x - hw, z + hd], [x + hw, z + hd], [x - hw, z], [x + hw, z], [x, z - hd], [x, z + hd]];
      for (var k = 0; k < P.length; k++) {
        if (dpoly(P[k][0], P[k][1], wp) < route) return false;
        if (dpoly(P[k][0], P[k][1], seine) < sei) return false;
        for (var s = 0; s < streets.length; s++) if (dpoly(P[k][0], P[k][1], streets[s]) < str) return false;
      }
      return true;
    }
    function side(k, off) { var p = pts[k]; return [p.x - p.tz * off, p.z + p.tx * off]; }

    /* ---------- immeubles haussmanniens ---------- */
    var STONE = ['#C9B892', '#BBA983', '#D3C29C'];
    var AWN = ['#B3263A', '#1E6B48', '#22305F', '#8C2F6B'];
    function facade(k, seed) {
      var R = rng(seed), lit = [], cols = 4, floors = 5;
      for (var f = 0; f < floors; f++) for (var c = 0; c < cols; c++) lit.push(R() < 0.42);
      var awn = AWN[seed % AWN.length];
      function draw(g, w, h, emis) {
        var st = STONE[k];
        g.fillStyle = emis ? '#000' : st; g.fillRect(0, 0, w, h);
        if (!emis) {
          g.fillStyle = 'rgba(80,60,30,0.10)'; for (var y = 0; y < h; y += 14) g.fillRect(0, y, w, 2);
          g.fillStyle = 'rgba(60,45,25,0.35)'; g.fillRect(0, 0, w, 16); g.fillRect(0, 16, w, 4);
        }
        var top = 26, gy = h * 0.8, fh = (gy - top) / floors;
        for (var f = 0; f < floors; f++) for (var c = 0; c < cols; c++) {
          var x = c * (w / cols) + w / cols * 0.24, ww = w / cols * 0.52, y0 = top + f * fh + fh * 0.16, hh = fh * 0.66, L = lit[f * cols + c];
          if (!emis) { g.fillStyle = 'rgba(255,250,235,0.35)'; g.fillRect(x - 3, y0 - 4, ww + 6, hh + 6); }
          if (L) { var gr = g.createLinearGradient(0, y0, 0, y0 + hh); gr.addColorStop(0, '#FFE2A0'); gr.addColorStop(1, '#F2A74B'); g.fillStyle = gr; }
          else g.fillStyle = emis ? '#000' : '#2A3146';
          g.fillRect(x, y0, ww, hh);
          if (!emis) { g.fillStyle = 'rgba(40,30,20,0.55)'; g.fillRect(x + ww / 2 - 1, y0, 2, hh); g.fillRect(x, y0 + hh * 0.4, ww, 2); }
          if (!emis && (f === 1 || f === 4)) { g.fillStyle = '#1D1F26'; g.fillRect(0, y0 + hh - 2, w, 5); for (var b = 0; b < w; b += 7) g.fillRect(b, y0 + hh - 12, 2, 12); }
        }
        // rez-de-chaussée commerçant
        if (!emis) { g.fillStyle = '#3B2A1E'; g.fillRect(0, gy, w, h - gy); }
        for (var s = 0; s < 2; s++) {
          var sx = s * w / 2 + 10, sw = w / 2 - 20;
          g.fillStyle = (s + seed) % 3 === 0 ? (emis ? '#000' : '#1B1E28') : '#FFC670';
          g.fillRect(sx, gy + 22, sw, h - gy - 26);
          if (!emis) { for (var a = 0; a < sw; a += 12) { g.fillStyle = (a / 12) % 2 ? awn : '#EDE6D6'; g.fillRect(sx + a, gy + 6, 12, 14); } }
        }
      }
      return { map: ctex(256, 512, function (g, w, h) { draw(g, w, h, false); }), em: ctex(256, 512, function (g, w, h) { draw(g, w, h, true); }) };
    }
    var FAC = []; for (var fk = 0; fk < 6; fk++) FAC.push(facade(fk % 3, 11 + fk * 7));
    var mansTex = (function () {
      function draw(g, w, h, emis) {
        g.fillStyle = emis ? '#000' : '#5F6B7E'; g.fillRect(0, 0, w, h);
        if (!emis) { g.fillStyle = 'rgba(255,255,255,0.10)'; for (var x = 0; x < w; x += 10) g.fillRect(x, 0, 2, h); }
        for (var d = 0; d < 3; d++) { var x0 = 20 + d * 82; if (!emis) { g.fillStyle = '#D9CDB0'; g.fillRect(x0 - 5, 18, 42, 40); } g.fillStyle = d === 1 ? '#FFD58A' : (emis ? '#000' : '#232A3C'); g.fillRect(x0, 24, 32, 30); }
      }
      return { map: ctex(256, 80, function (g, w, h) { draw(g, w, h, false); }), em: ctex(256, 80, function (g, w, h) { draw(g, w, h, true); }) };
    })();
    var mansMat = new T.MeshToonMaterial({ map: mansTex.map, emissiveMap: mansTex.em, emissive: 0xffffff, emissiveIntensity: 0.8, gradientMap: grad });
    var chimM = toon(0xA8664C), roofTop = toon(0x3A4352);
    var MANS = new T.CylinderGeometry(0.7071 * 0.68, 0.7071, 0.75, 4, 1); MANS.rotateY(Math.PI / 4); MANS = flat(MANS);
    var facMats = {};
    function facMat(v, rep) {
      var key = v + '|' + rep; if (facMats[key]) return facMats[key];
      var m = FAC[v].map.clone(), e = FAC[v].em.clone(); [m, e].forEach(function (t) { t.wrapS = T.RepeatWrapping; t.repeat.set(rep, 1); t.needsUpdate = true; });
      return (facMats[key] = new T.MeshToonMaterial({ map: m, emissiveMap: e, emissive: 0xffffff, emissiveIntensity: 1, gradientMap: grad }));
    }
    function hauss(x, z, w, d, h, seed) {
      var v = seed % 6, rw = Math.max(1, Math.round(w / 1.4)), rd = Math.max(1, Math.round(d / 1.4));
      var fw = facMat(v, rw), fd = facMat(v, rd);
      add(new T.BoxGeometry(w, h, d), [fd, fd, roofTop, roofTop, fw, fw], x, h / 2, z);
      var mm = add(MANS, [mansMat, roofTop, roofTop], x, h + 0.375, z); mm.scale.set(w + 0.14, 1, d + 0.14);
      var R = rng(seed * 13 + 5);
      for (var c = 0; c < 2; c++) add(new T.BoxGeometry(0.22, 0.42, 0.3), chimM, x + (c ? 1 : -1) * w * (0.18 + R() * 0.15), h + 0.85, z + (R() - 0.5) * d * 0.3);
      add(new T.BoxGeometry(w + 0.2, 0.08, d + 0.2), toon(0xE8DCC0), x, h * 0.8 + 0.02, z);
      reserve(x, z, w / 2, d / 2);
    }

    /* Lycée Carnot (brique + pierre, verrière) */
    (function () {
      var x = 16.8, z = -2.75, w = 5.6, d = 3.5, h = 2.1;
      function draw(g, W2, H2, emis) {
        g.fillStyle = emis ? '#000' : '#8E3B2E'; g.fillRect(0, 0, W2, H2);
        if (!emis) { g.fillStyle = 'rgba(0,0,0,0.12)'; for (var y = 0; y < H2; y += 8) g.fillRect(0, y, W2, 1); g.fillStyle = '#DCCFB2'; g.fillRect(0, 0, W2, 18); g.fillRect(0, H2 * 0.5, W2, 8); g.fillRect(0, H2 - 16, W2, 16); }
        for (var r = 0; r < 2; r++) for (var c = 0; c < 8; c++) { var x0 = 10 + c * 31, y0 = 30 + r * (H2 * 0.45); g.fillStyle = (c + r) % 3 ? '#FFE2A0' : (emis ? '#000' : '#2A2F40'); g.fillRect(x0, y0, 18, H2 * 0.3); }
      }
      var m = new T.MeshToonMaterial({ map: ctex(256, 128, function (g, a, b) { draw(g, a, b, false); }), emissiveMap: ctex(256, 128, function (g, a, b) { draw(g, a, b, true); }), emissive: 0xffffff, emissiveIntensity: 0.9, gradientMap: grad });
      add(new T.BoxGeometry(w, h, d), [m, m, toon(0x6E2C22), m, m, m], x, h / 2, z);
      var glass = new T.MeshPhongMaterial({ color: 0x9fdcef, emissive: 0x2a6d8c, emissiveIntensity: 0.45, transparent: true, opacity: 0.8, shininess: 120 });
      var gg = new T.CylinderGeometry(0.01, d * 0.62, w - 0.4, 3, 1); gg.rotateZ(Math.PI / 2);
      var ro = add(gg, glass, x, h + 0.3, z); ro.scale.set(1, 0.55, 0.8);
      reserve(x, z, w / 2, d / 2);
    })();

    /* Parking */
    (function () {
      var x = 15.5, z = 1.6, w = 6.6, d = 3.6;
      var pm = new T.MeshToonMaterial({ gradientMap: grad, map: ctex(256, 140, function (g, a, b) { g.fillStyle = '#23262F'; g.fillRect(0, 0, a, b); g.strokeStyle = '#E9E4D4'; g.lineWidth = 3; for (var i = 0; i <= 7; i++) { var px = 8 + i * 34; g.beginPath(); g.moveTo(px, 4); g.lineTo(px, 52); g.moveTo(px, 88); g.lineTo(px, 136); g.stroke(); } g.fillStyle = '#2D6BFF'; g.font = 'bold 26px sans-serif'; g.fillText('P', a / 2 - 8, b / 2 + 9); }) });
      var p = add(new T.BoxGeometry(w, 0.06, d), [toon(0x23262f), toon(0x23262f), pm, toon(0x23262f), toon(0x23262f), toon(0x23262f)], x, 0.03, z); p.castShadow = false;
      [[-2.6, -1, 0xFF4D5E], [-1.25, -1, 0xE9E4D4], [1.4, -1, 0x4DA3FF], [-1.9, 1, 0xFFD36B], [0.75, 1, 0x2ECC71]].forEach(function (c) { car(x + c[0], z + c[1], c[2]); });
      reserve(x, z, w / 2, d / 2);
    })();
    function car(x, z, col) {
      var g = new T.Group(); g.position.set(x, 0, z); scene.add(g);
      add(new T.BoxGeometry(0.62, 0.26, 1.15), toon(col), 0, 0.24, 0, g);
      add(new T.BoxGeometry(0.54, 0.22, 0.6), toon(0x1a2232, 0x223355, 0.4), 0, 0.47, -0.05, g);
      [[-0.3, -0.36], [0.3, -0.36], [-0.3, 0.36], [0.3, 0.36]].forEach(function (w) { var wh = add(new T.CylinderGeometry(0.12, 0.12, 0.08, 10), toon(0x111111), w[0], 0.12, w[1], g); wh.rotation.z = Math.PI / 2; });
      add(new T.BoxGeometry(0.5, 0.06, 0.02), toon(0xffffff, 0xfff1c0, 1), 0, 0.27, 0.58, g);
      return g;
    }

    /* Parc du Trocadéro + fontaines au pied de l'arrivée */
    (function () {
      var e = { x: -14.1, z: 6.7 };
      var pk = add(new T.CylinderGeometry(1, 1, 0.05, 40), toon(0x2D6A3E), e.x - 0.4, 0.035, e.z + 1.6); pk.scale.set(2.6, 1, 1.6); pk.castShadow = false;
      var fm = new T.MeshPhongMaterial({ color: 0x5ff0ff, emissive: 0x2bb8d6, emissiveIntensity: 0.9, shininess: 100 });
      [-1.5, 0.7].forEach(function (o) { add(new T.CylinderGeometry(0.5, 0.55, 0.12, 20), toon(0xd8cdb4), e.x + o, 0.09, e.z + 1.7); add(new T.CylinderGeometry(0.42, 0.42, 0.04, 20), fm, e.x + o, 0.16, e.z + 1.7); add(new T.ConeGeometry(0.08, 0.7, 8), fm, e.x + o, 0.5, e.z + 1.7); });
      reserve(e.x - 0.4, e.z + 1.6, 2.7, 1.7);
    })();

    var labels = [];
    /* l'îlot de Dybala, au milieu de la Seine entre le Trocadéro et la tour Eiffel */
    var isle = (function () {
      var c = pts[N - 1], a = seine[3], b = seine[4], ry = -Math.atan2(b[1] - a[1], b[0] - a[0]);
      var g = new T.Group(); g.position.set(c.x, 0, c.z); g.rotation.y = ry; scene.add(g);
      var q = add(new T.CylinderGeometry(1, 1, 0.05, 48), toon(0x9a8f78), 0, 0.025, 0, g); q.scale.set(4.4, 1, 2.85); q.castShadow = false;
      var wa = add(new T.CylinderGeometry(1, 1, 0.05, 48), water, 0, 0.05, 0, g); wa.scale.set(4.1, 1, 2.55); wa.castShadow = false;
      var qu = add(new T.CylinderGeometry(1, 1.05, 0.22, 40), toon(0xB8AD94), 0, 0.12, 0, g); qu.scale.set(2.75, 1, 1.3);
      var gr = add(new T.CylinderGeometry(1, 1, 0.06, 40), toon(0x2F7A44), 0, 0.25, 0, g); gr.scale.set(2.55, 1, 1.13); gr.receiveShadow = true;
      // la boutique de Dybala
      var sh = new T.Group(); sh.position.set(-1.55, 0.25, -0.1); sh.rotation.y = (islandMode ? Math.atan2(a[0] - b[0], a[1] - b[1]) : 0) - ry; sh.scale.setScalar(1.3); g.add(sh);
      add(new T.BoxGeometry(1.05, 0.85, 0.8), toon(0x1B2A55), 0, 0.42, 0, sh);
      add(new T.BoxGeometry(1.15, 0.08, 0.9), toon(0xFFD36B, 0xFFB000, 0.6), 0, 0.88, 0, sh);
      add(new T.BoxGeometry(0.42, 0.6, 0.04), toon(0xFFF2D0, 0xFFE2A0, 1), -0.18, 0.3, 0.41, sh);
      add(new T.BoxGeometry(0.32, 0.3, 0.04), toon(0xFFF2D0, 0xFFE2A0, 0.8), 0.28, 0.45, 0.41, sh);
      labels.push({ text: 'CHEZ DYBALA', parent: sh, x: 0, y: 1.08, z: 0.2, h: 0.28, maxW: 1.5, kind: 'neon', col: '#FFD36B' });
      // guirlande + palmiers
      var bulbs = [];
      for (var i = 0; i < 14; i++) { var an = i / 14 * Math.PI * 2, bm = add(new T.SphereGeometry(0.05, 8, 6), new T.MeshBasicMaterial({ color: [0xFFD36B, 0xFF3E8A, 0x3EE6E0][i % 3] }), Math.cos(an) * 2.5, 0.42, Math.sin(an) * 1.1, g); bulbs.push(bm); }
      [[1.4, 0.5], [1.7, -0.45], [-0.9, -0.7]].forEach(function (pp) {
        var tr = add(new T.CylinderGeometry(0.04, 0.06, 0.9, 6), toon(0x7A5A3A), pp[0], 0.7, pp[1], g); tr.rotation.z = 0.12;
        for (var f = 0; f < 5; f++) { var lf = add(new T.ConeGeometry(0.08, 0.6, 4), toon(0x3FA34D), pp[0] + 0.05, 1.15, pp[1], g); lf.rotation.set(Math.PI / 2 - 0.5, f * 1.256, 0, 'YXZ'); }
      });
      var gl = new T.PointLight(0xffc860, 1.4, 6, 2); gl.position.set(-1.2, 1.6, 0.6); g.add(gl);
      reserve(c.x, c.z, 2.0, 2.0);
      return { g: g, bulbs: bulbs, c: c, sh: sh };
    })();
    /* le pont vers l'îlot */
    (function () {
      var a = pts[N - 5], b = pts[N - 1], dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz), ry = -Math.atan2(dz, dx);
      var g = new T.Group(); g.position.set((a.x + b.x) / 2, 0, (a.z + b.z) / 2); g.rotation.y = ry; scene.add(g);
      add(new T.BoxGeometry(L, 0.1, 1.5), toon(0x8E8676), 0, 0.12, 0, g);
      [-0.72, 0.72].forEach(function (zz) { add(new T.BoxGeometry(L, 0.16, 0.06), toon(0xD8CDB4), 0, 0.3, zz, g); for (var k = 0; k < 5; k++) add(new T.CylinderGeometry(0.03, 0.03, 0.4, 6), toon(0xFFD36B, 0xFFB000, 0.5), -L / 2 + (k + 0.5) * L / 5, 0.38, zz, g); });
    })();

    /* Tour Eiffel (rive gauche, en face du Trocadéro) */
    var tower = new T.Group(); scene.add(tower);
    (function () {
      var tx = -14.4, tz = 16.5; reserve(tx, tz, 1.3, 1.3);
      tower.position.set(tx, 0, tz); tower.scale.setScalar(0.82);
      var gold = new T.MeshToonMaterial({ color: 0x9a6424, emissive: 0xFF9F2A, emissiveIntensity: 0.55, gradientMap: grad });
      var line = new T.LineBasicMaterial({ color: 0xFFD36B });
      function stage(r0, r1, h, y) {
        var g = new T.CylinderGeometry(r1, r0, h, 4, 3, true); g.rotateY(Math.PI / 4);
        var m = add(g, gold, 0, y + h / 2, 0, tower); m.material.side = T.DoubleSide;
        var l = new T.LineSegments(new T.EdgesGeometry(new T.CylinderGeometry(r1 * 1.02, r0 * 1.02, h, 4, 3), 1), line); l.geometry.rotateY(Math.PI / 4); l.position.y = y + h / 2; tower.add(l);
      }
      // quatre pieds
      for (var k = 0; k < 4; k++) {
        var sx = k & 1 ? 1 : -1, sz = k & 2 ? 1 : -1;
        var leg = add(new T.BoxGeometry(0.3, 3.3, 0.3), gold, sx * 1.1, 1.5, sz * 1.1, tower);
        leg.rotation.z = sx * 0.3; leg.rotation.x = -sz * 0.3;
      }
      [[0, 1.05, 0], [0, -1.05, 0], [1.05, 0, 1], [-1.05, 0, 1]].forEach(function (q) { var ac = add(new T.TorusGeometry(0.72, 0.07, 6, 16, Math.PI), gold, q[0], 1.9, q[1], tower); if (q[2]) ac.rotation.y = Math.PI / 2; });
      add(new T.BoxGeometry(2.3, 0.22, 2.3), gold, 0, 2.9, 0, tower);
      stage(0.95, 0.5, 2.6, 3.0);
      add(new T.BoxGeometry(1.25, 0.16, 1.25), gold, 0, 5.65, 0, tower);
      stage(0.5, 0.12, 3.4, 5.7);
      add(new T.CylinderGeometry(0.03, 0.06, 1.1, 6), gold, 0, 9.6, 0, tower);
      var beacon = add(new T.SphereGeometry(0.14, 10, 8), new T.MeshBasicMaterial({ color: 0xFFF2C0 }), 0, 10.2, 0, tower);
      tower.userData.beacon = beacon;
      var tl = new T.PointLight(0xffb347, 1.6, 14, 2); tl.position.set(0, 3, 0); tower.add(tl);
      // scintillement
      var sp = [], R = rng(77); for (var i = 0; i < 90; i++) { var yy = R() * 9.4, rad = 1.6 * Math.pow(1 - yy / 10, 1.6) + 0.1, an = R() * 6.283; sp.push(Math.cos(an) * rad, yy + 0.3, Math.sin(an) * rad); }
      var sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3));
      var spark = new T.Points(sg, new T.PointsMaterial({ color: 0xffffff, size: 0.16, transparent: true, opacity: 0.9 }));
      tower.add(spark); tower.userData.spark = spark;
      reserve(tx, tz, 2.6, 2.6);
    })();

    /* Épiceries, lieux mythiques, pharmacie */
    // enseigne posée sur la façade qui regarde le parcours
    function boxSign(x, z, w, d, y, o) {
      var best = 1e9, bp = null; pts.forEach(function (p) { var dd = Math.hypot(p.x - x, p.z - z); if (dd < best) { best = dd; bp = p; } });
      var vx = bp.x - x, vz = bp.z - z;
      if (Math.abs(vx) > Math.abs(vz)) { o.x = x + (vx > 0 ? 1 : -1) * (w / 2 + 0.02); o.z = z; o.ry = vx > 0 ? Math.PI / 2 : -Math.PI / 2; o.maxW = d * 0.9; }
      else { o.x = x; o.z = z + (vz > 0 ? 1 : -1) * (d / 2 + 0.02); o.ry = vz > 0 ? 0 : Math.PI; o.maxW = w * 0.9; }
      o.y = y; labels.push(o);
    }
    function shop(k, off, col, name, kind, fg) {
      var p = side(k, off), g = new T.Group(), w = 1.9; g.position.set(p[0], 0, p[1]); scene.add(g);
      g.rotation.y = -Math.atan2(pts[k].tz, pts[k].tx) + (off > 0 ? Math.PI : 0);
      add(new T.BoxGeometry(w, 1.3, 1.4), toon(0x3a2d26), 0, 0.65, 0, g);
      add(new T.BoxGeometry(w * 0.8, 0.55, 0.05), toon(0xFFC670, 0xFFB050, 0.9), 0, 0.42, 0.71, g);
      add(new T.BoxGeometry(w + 0.1, 0.12, 0.5), toon(col, col, 0.45), 0, 0.85, 0.85, g);
      reserve(p[0], p[1], 1.2, 1.2);
      labels.push({ text: name, parent: g, x: 0, y: 1.1, z: 0.72, h: 0.3, maxW: w * 0.95, kind: kind || 'neon', col: col, fg: fg });
    }
    shop(9, -2.4, '#07080F', '\u271a PHARMACIE', 'plate', '#2ECC71');
    /* les épiceries-étapes du Pakathon */
    var flick = [];
    function packTex(gold) {
      return ctex(128, 96, function (g, w, h) {
        g.fillStyle = gold ? '#C9A24A' : '#E8E2D0'; g.fillRect(0, 0, w, h);
        g.fillStyle = gold ? '#15151C' : '#1F3E86'; g.fillRect(0, h * 0.3, w, h * 0.4);
        g.fillStyle = gold ? '#FFE9A8' : '#FFFFFF'; g.font = 'bold 22px Bungee, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(gold ? 'L\u00c9GENDE' : 'PACK', w / 2, h / 2 + 1);
        g.fillStyle = 'rgba(0,0,0,0.25)'; for (var i = 1; i < 3; i++) g.fillRect(i * w / 3 - 1, 0, 2, h * 0.3);
      });
    }
    function vitrineTex(v) {
      return ctex(256, 160, function (g, w, h) {
        g.fillStyle = v.miteuse ? '#C9A85A' : '#FFE2A0'; g.fillRect(0, 0, w, h);
        for (var r = 0; r < 3; r++) {
          g.fillStyle = '#5A3A22'; g.fillRect(0, 44 + r * 50, w, 5);
          for (var c = 0; c < 7; c++) { var cols = ['#3EE6E0', '#FF3E8A', '#7BE36B', '#FFD36B', '#8FB4FF']; g.fillStyle = cols[(c + r * 2) % cols.length]; g.fillRect(10 + c * 35, 14 + r * 50, 24, 30); }
        }
        if (v.miteuse) { g.fillStyle = 'rgba(60,50,30,0.35)'; g.fillRect(0, 0, w, h); }
      });
    }
    function stripes(a, b) { var t = ctex(128, 32, function (g, w, h) { for (var i = 0; i < 8; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(i * 16, 0, 16, h); } }); return new T.MeshToonMaterial({ map: t, gradientMap: grad }); }
    function epicerie(k, off, v) {
      var p = side(k, off), g = new T.Group(), w = 2.8, h = 2.0, d = 2.3; g.position.set(p[0], 0, p[1]); g.scale.setScalar(0.7); scene.add(g);
      g.rotation.y = -Math.atan2(pts[k].tz, pts[k].tx) + (off > 0 ? Math.PI : 0);
      var wl = toon(v.wall), tr = toon(v.trim);
      var fs = facMat(v.miteuse ? 3 : 1, 2); add(new T.BoxGeometry(w, h, d), [fs, fs, roofTop, wl, wl, fs], 0, h / 2, 0, g);
      add(new T.BoxGeometry(w + 0.14, 0.14, d + 0.14), [tr, tr, roofTop, tr, tr, tr], 0, h + 0.07, 0, g);
      add(new T.BoxGeometry(0.78, 1.3, 0.05), toon(0xFFF2D0, 0xFFE2A0, v.miteuse ? 0.55 : 0.95), 0.62, 0.65, d / 2 + 0.01, g);
      var vt = vitrineTex(v);
      add(new T.BoxGeometry(1.25, 0.8, 0.05), new T.MeshToonMaterial({ map: vt, emissiveMap: vt, emissive: 0xffffff, emissiveIntensity: v.miteuse ? 0.45 : 0.8, gradientMap: grad }), -0.55, 0.78, d / 2 + 0.01, g);
      var aw = add(new T.BoxGeometry(w + 0.1, 0.08, 0.62), [toon(v.awn[0]), toon(v.awn[0]), stripes(v.awn[0], v.awn[1]), toon(v.awn[0]), toon(v.awn[0]), toon(v.awn[0])], 0, 1.45, d / 2 + 0.3, g); aw.rotation.x = 0.22;
      labels.push({ text: v.name, parent: g, x: 0, y: 1.76, z: d / 2 + 0.02, h: 0.3, maxW: w * 0.95, kind: v.kind || 'neon', col: v.col, fg: v.fg, flicker: v.miteuse });
      // vitrine de stock : packs posés devant
      for (var s2 = 0; s2 < (v.stock || 2); s2++) add(new T.BoxGeometry(0.3, 0.22, 0.2), new T.MeshToonMaterial({ map: packTex(false), gradientMap: grad }), -0.95 + s2 * 0.4, 0.11, d / 2 + 0.25, g);
      if (v.miteuse) {
        var rid = ctex(64, 64, function (g2, a, b) { g2.fillStyle = '#7C808A'; g2.fillRect(0, 0, a, b); g2.fillStyle = '#5E626B'; for (var y = 0; y < b; y += 8) g2.fillRect(0, y, a, 3); g2.fillStyle = '#B0306A'; g2.font = 'bold 20px sans-serif'; g2.fillText('PKT', 6, 40); });
        add(new T.BoxGeometry(1.3, 0.5, 0.06), new T.MeshToonMaterial({ map: rid, gradientMap: grad }), -0.55, 0.98, d / 2 + 0.05, g);
        [[1.3, 0.18], [1.05, 0.14]].forEach(function (q) { add(flat(new T.IcosahedronGeometry(q[1], 0)), toon(0x111216), q[0], q[1], d / 2 + 0.35, g); });
        add(new T.CylinderGeometry(0.16, 0.14, 0.42, 8), toon(0x2C5A3A), -1.45, 0.21, d / 2 + 0.3, g);
      }
      if (v.chic) { [-1.38, 1.38].forEach(function (x) { add(new T.CylinderGeometry(0.07, 0.07, 1.9, 10), toon(0xC9A24A, 0x7a5a10, 0.3), x, 0.95, d / 2 + 0.06, g); }); }
      reserve(p[0], p[1], 1.3, 1.3);
      return g;
    }
    epicerie(9, -2.2, { name: '\u00c9PICERIE DE CLICHY', wall: 0x56614F, trim: 0x2E302E, awn: ['#6B7A55', '#B9B29A'], col: '#9BE36B', miteuse: true, stock: 2 });
    epicerie(18, -2.2, { name: '\u00c9PICERIE VILLIERS', wall: 0x7A3B2E, trim: 0xE8DCC0, awn: ['#1E6B48', '#EDE6D6'], col: '#7BE36B', stock: 2 });
    epicerie(27, -2.2, { name: '\u00c9PICERIE VI\u00c8TE', wall: 0x2D4F7A, trim: 0xE8DCC0, awn: ['#B3263A', '#EDE6D6'], col: '#3EE6E0', stock: 1 });
    epicerie(36, 2.3, { name: '\u00c9PICERIE \u00c9TOILE', wall: 0x1F3B2C, trim: 0xC9A24A, awn: ['#1F3B2C', '#C9A24A'], col: '#1F3B2C', fg: '#E8C66A', kind: 'plate', chic: true, stock: 2 });
    // Les Marches
    (function () {
      var p = side(6, 2.5), g = new T.Group(); g.position.set(p[0], 0, p[1]); scene.add(g); g.rotation.y = -Math.atan2(pts[6].tz, pts[6].tx) + Math.PI;
      for (var s = 0; s < 6; s++) add(new T.BoxGeometry(2.2, 0.16, 1.5 - s * 0.24), toon(0xD9CEB4), 0, 0.08 + s * 0.16, -s * 0.12, g);
      add(new T.BoxGeometry(2.4, 1.32, 0.25), toon(0xC9BC9E), 0, 0.66, -0.95, g);
      reserve(p[0], p[1], 1.3, 1.3);
      labels.push({ text: 'LES MARCHES', parent: g, x: 0, y: 1.12, z: -0.81, h: 0.28, maxW: 2.2, kind: 'engraved', col: '#C99BFF' });
    })();
    // Bar le James et O'Sullivans
    function bar(k, off, col, name, front) {
      var p = side(k, off), g = new T.Group(); g.position.set(p[0], 0, p[1]); scene.add(g);
      g.rotation.y = -Math.atan2(pts[k].tz, pts[k].tx) + (off > 0 ? Math.PI : 0);
      add(new T.BoxGeometry(2.1, 1.7, 1.6), toon(front), 0, 0.85, 0, g);
      add(new T.BoxGeometry(1.6, 0.6, 0.05), toon(0xFFC670, 0xFFB050, 1), 0, 0.5, 0.81, g);
      add(new T.CylinderGeometry(0.16, 0.16, 0.24, 10), toon(0x6b4b2a), 0.85, 0.12, 1.1, g);
      reserve(p[0], p[1], 1.3, 1.3);
      labels.push({ text: name, parent: g, x: 0, y: 1.3, z: 0.82, h: 0.4, maxW: 2.0, kind: 'pill', col: col });
    }
    bar(11, 2.5, '#FFD36B', 'BAR LE JAMES', 0x2b2440);
    bar(20, -2.5, '#7BE36B', 'O\u2019SULLIVANS', 0x1f4a2c);
    // l'épicerie de luxe (tapis rouge, porte en or, on ne rentre pas : tout passe par la trappe)
    var luxe = (function () {
      var k = 44, off = -2.6, p = side(k, off), g = new T.Group(), w = 3.6, h = 3.3, d = 2.6; g.position.set(p[0], 0, p[1]); g.scale.setScalar(luxeMode ? 1 : 0.75); scene.add(g);
      g.rotation.y = -Math.atan2(pts[k].tz, pts[k].tx);
      var marble = ctex(128, 128, function (g2, a, b) { g2.fillStyle = '#16161D'; g2.fillRect(0, 0, a, b); g2.strokeStyle = 'rgba(200,190,170,0.18)'; g2.lineWidth = 2; for (var i = 0; i < 6; i++) { g2.beginPath(); g2.moveTo(0, i * 24 + 6); g2.bezierCurveTo(40, i * 24 - 10, 80, i * 24 + 30, 128, i * 24 + 4); g2.stroke(); } });
      var mm = new T.MeshToonMaterial({ map: marble, gradientMap: grad });
      add(new T.BoxGeometry(w, h, d), [mm, mm, roofTop, mm, mm, mm], 0, h / 2, 0, g);
      var gold = new T.MeshToonMaterial({ color: 0xC9A24A, emissive: 0xB07A10, emissiveIntensity: 0.3, gradientMap: grad });
      add(new T.BoxGeometry(w + 0.16, 0.16, d + 0.16), [gold, gold, roofTop, gold, gold, gold], 0, h + 0.08, 0, g);
      add(new T.BoxGeometry(w + 0.04, 0.08, 0.06), gold, 0, 2.3, d / 2 + 0.02, g);
      [-0.78, 0.78].forEach(function (x) { add(new T.CylinderGeometry(0.11, 0.13, 2.2, 14), gold, x - 0.35, 1.1, d / 2 + 0.12, g); });
      add(new T.BoxGeometry(1.0, 1.95, 0.08), gold, -0.35, 0.98, d / 2 + 0.03, g);
      add(new T.SphereGeometry(0.05, 10, 8), toon(0xFFF2C0, 0xFFE08A, 1), -0.05, 1.0, d / 2 + 0.1, g);
      // la trappe
      add(new T.BoxGeometry(0.62, 0.56, 0.06), gold, 1.15, 1.05, d / 2 + 0.03, g);
      add(new T.BoxGeometry(0.5, 0.44, 0.02), toon(0xFFE7B0, 0xFFD58A, 1), 1.15, 1.05, d / 2 + 0.04, g);
      var hinge = new T.Group(); hinge.position.set(1.15, 1.27, d / 2 + 0.07); g.add(hinge);
      add(new T.BoxGeometry(0.5, 0.44, 0.04), toon(0x26262E), 0, -0.22, 0, hinge);
      add(new T.BoxGeometry(0.08, 0.03, 0.04), gold, 0, -0.38, 0.03, hinge);
      // tapis rouge + poteaux
      var cp = add(new T.BoxGeometry(1.3, 0.03, 3.0), toon(0xD0163A, 0x600010, 0.6), -0.35, 0.15 / g.scale.y, d / 2 + 1.5, g); cp.castShadow = false;
      [0.4, 1.4, 2.4].forEach(function (z) { [-1.1, 0.4].forEach(function (x) { add(new T.CylinderGeometry(0.04, 0.06, 0.62, 8), gold, x, 0.31, d / 2 + z, g); add(new T.SphereGeometry(0.06, 8, 6), gold, x, 0.65, d / 2 + z, g); }); });
      [-1.1, 0.4].forEach(function (x) { var rope = add(new T.CylinderGeometry(0.025, 0.025, 2.0, 6), toon(0xB3122E), x, 0.52, d / 2 + 1.4, g); rope.rotation.x = Math.PI / 2; });
      var lp = new T.PointLight(0xffc860, 0.7, 6, 2); lp.position.set(0.3, 2.2, d / 2 + 1.2); g.add(lp);
      labels.push({ text: '\u00c9PICERIE FINE', parent: g, x: 0, y: 2.75, z: d / 2 + 0.02, h: 0.34, maxW: w * 0.92, kind: 'plate', col: '#16161D', fg: '#E8C66A' });
      var pk = add(new T.BoxGeometry(0.42, 0.3, 0.28), new T.MeshToonMaterial({ map: packTex(true), emissive: 0xFFC040, emissiveIntensity: 0.35, gradientMap: grad }), 1.15, 1.05, d / 2 - 0.2, g); pk.visible = false;
      reserve(p[0], p[1], 1.6, 1.6);
      return { g: g, hinge: hinge, pack: pk, d: d };
    })();
    boxSign(16.8, -2.75, 5.6, 3.5, 1.72, { text: 'LYC\u00c9E CARNOT', h: 0.3, kind: 'plate', col: '#DCCFB2', fg: '#8E3B2E' });

    /* bâtiments placés à la main (repris de l'ancien plateau) + remplissage */
    [[745, 120, 45, 40], [530, 30, 60, 40], [440, 100, 70, 50], [440, 205, 50, 40], [340, 150, 55, 45], [290, 40, 60, 50], [140, 60, 60, 50], [40, 180, 55, 60], [70, 310, 45, 45], [350, 470, 60, 45], [250, 490, 50, 40], [600, 20, 50, 35], [220, 40, 45, 40]].forEach(function (b, k) {
      var c = W([b[0] + b[2] / 2, b[1] + b[3] / 2]), w = b[2] / 20 * 1.15, d = b[3] / 20 * 1.15;
      if (free(c[0], c[1], w / 2, d / 2, 0.3) && clear(c[0], c[1], w / 2, d / 2, 1.75, 0.7, 2.1)) hauss(c[0], c[1], w, d, 2.7 + (k * 7 % 5) * 0.1, k + 3);
    });
    (function () {
      var R = rng(2026), seed = 40;
      for (var gz = -24; gz <= 17; gz += 3.3) for (var gx = -34; gx <= 36; gx += 3.5) {
        var w = 2.4 + R() * 0.9, d = 2.2 + R() * 0.8, x = gx + (R() - 0.5) * 0.6, z = gz + (R() - 0.5) * 0.5;
        if (!free(x, z, w / 2, d / 2, 0.35)) continue;
        if (!clear(x, z, w / 2, d / 2, 2.25, 0.75, 2.2)) continue;
        hauss(x, z, w, d, 2.6 + R() * 0.45, seed++);
      }
    })();

    /* arbres et lampadaires le long du parcours */
    var leafM = [toon(0x2F7A45), toon(0x3B8C4E), toon(0x286B3C)], trunkM = toon(0x5a3b26), poleM = toon(0x1d2029);
    var halo = ctex(64, 64, function (g) { var r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,214,140,1)'); r.addColorStop(0.35, 'rgba(255,170,80,0.45)'); r.addColorStop(1, 'rgba(255,150,60,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
    var haloM = new T.SpriteMaterial({ map: halo, transparent: true, depthWrite: false, blending: T.AdditiveBlending });
    var trees = [];
    function tree(x, z, s) {
      var tr = add(new T.CylinderGeometry(0.06, 0.09, 0.6, 6), trunkM, x, 0.3, z);
      var f = add(flat(new T.IcosahedronGeometry(0.46 * s, 0)), leafM[Math.floor(Math.abs(x * 7 + z * 3)) % 3], x, 0.95 * s + 0.2, z); f.rotation.y = x; trees.push([tr, f]);
    }
    var lampN = 0;
    function lamp(x, z) {
      add(new T.CylinderGeometry(0.035, 0.05, 1.35, 6), poleM, x, 0.68, z);
      add(new T.BoxGeometry(0.16, 0.2, 0.16), new T.MeshBasicMaterial({ color: 0xFFE0A0 }), x, 1.42, z);
      add(new T.ConeGeometry(0.14, 0.12, 4), poleM, x, 1.58, z);
      var h = new T.Sprite(haloM); h.position.set(x, 1.42, z); h.scale.set(1.1, 1.1, 1); scene.add(h);
      if (lampN++ % 2 === 0 && lampN < 18) { var L = new T.PointLight(0xffa857, 1.25, 5.5, 2); L.position.set(x, 1.5, z); scene.add(L); }
    }
    for (var td = 0.9, ti = 0; td < total - 0.5; td += 2.05, ti++) {
      var a = at(td), sd = ti % 2 ? 1 : -1, ox = -a.tz * 1.62 * sd, oz = a.tx * 1.62 * sd;
      var tx2 = a.x + ox, tz2 = a.z + oz;
      if (free(tx2, tz2, 0.3, 0.3, 0.1) && dpoly(tx2, tz2, seine) > 2.2) tree(tx2, tz2, 0.9 + (ti % 3) * 0.08);
      var lx = a.x - ox * 0.8, lz = a.z - oz * 0.8;
      if (ti % 2 === 0 && free(lx, lz, 0.15, 0.15, 0.1)) lamp(lx, lz);
    }
    // rangée d'arbres devant Carnot
    for (var c4 = 0; c4 < 4; c4++) tree(14.6 + c4 * 1.45, -0.55, 0.85);

    /* cases */
    var labelTex = {};
    function cellTex(type) {
      if (labelTex[type]) return labelTex[type];
      var L = LOOK[type];
      return (labelTex[type] = ctex(256, 256, function (g) {
        g.fillStyle = L[0]; g.beginPath(); g.arc(128, 128, 128, 0, 6.3); g.fill();
        g.strokeStyle = 'rgba(255,255,255,0.65)'; g.lineWidth = 10; g.beginPath(); g.arc(128, 128, 104, 0, 6.3); g.stroke();
        g.fillStyle = '#07080F'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = (L[1].length > 2 ? '78px' : '120px') + ' Bungee, Impact, sans-serif'; g.fillText(L[1], 128, 136);
      }));
    }
    var cellObjs = [];
    pts.forEach(function (p, i) {
      var type = TYPES[i], big = type === 'depart' || type === 'arrivee', r = big ? 0.62 : 0.43, col = new T.Color(LOOK[type][0]);
      var side2 = new T.MeshToonMaterial({ color: col.clone().multiplyScalar(0.7), emissive: col, emissiveIntensity: 0.35, gradientMap: grad });
      var cyl = add(new T.CylinderGeometry(r, r * 1.06, 0.26, 32), side2, p.x, 0.25, p.z);
      var top = new T.Mesh(new T.CircleGeometry(r * 0.99, 32), new T.MeshToonMaterial({ map: cellTex(type), emissive: col, emissiveIntensity: 0.22, gradientMap: grad }));
      var phi = street ? Math.atan2(-p.tx, -p.tz) : 0;
      top.rotation.set(-Math.PI / 2, 0, phi); top.position.set(p.x, 0.385, p.z); top.receiveShadow = true; scene.add(top);
      var ring = new T.Mesh(new T.RingGeometry(r * 1.05, r * 1.4, 40), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.28, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2; ring.position.set(p.x, 0.13, p.z); scene.add(ring);
      if (luxeMode && Math.hypot(p.x - luxe.g.position.x, p.z - luxe.g.position.z) < 4.2) cyl.visible = top.visible = ring.visible = false;
      cellObjs.push({ cyl: cyl, ring: ring });
    });

    /* enseignes sur les façades */
    function sign(o) {
      var fs = 46, pad = 18, cv = document.createElement('canvas'), g = cv.getContext('2d');
      var font = fs + 'px Bungee, Impact, sans-serif';
      g.font = font; var tw = Math.ceil(g.measureText(o.text).width);
      cv.width = tw + pad * 2 + 16; cv.height = fs + pad * 2 + 16; g = cv.getContext('2d'); g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
      var w = cv.width - 16, h = cv.height - 16, x = 8, y = 8, cx = cv.width / 2, cy = cv.height / 2 + 3;
      if (o.kind === 'neon') {
        g.fillStyle = '#0B0C16'; rr(g, x, y, w, h, 12); g.fill();
        g.shadowColor = o.col; g.shadowBlur = 18; g.strokeStyle = o.col; g.lineWidth = 4; rr(g, x + 4, y + 4, w - 8, h - 8, 10); g.stroke();
        g.fillStyle = o.col; g.fillText(o.text, cx, cy);
      } else if (o.kind === 'plate') {
        g.fillStyle = o.col; rr(g, x, y, w, h, 10); g.fill(); g.strokeStyle = o.fg; g.lineWidth = 4; rr(g, x + 5, y + 5, w - 10, h - 10, 7); g.stroke();
        g.fillStyle = o.fg; g.fillText(o.text, cx, cy);
      } else if (o.kind === 'engraved') {
        g.fillStyle = '#C9BC9E'; g.fillRect(0, 0, cv.width, cv.height);
        g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillText(o.text, cx + 2, cy + 2);
        g.fillStyle = '#4A3F2E'; g.fillText(o.text, cx, cy);
      } else {
        g.fillStyle = o.col; rr(g, x, y, w, h, h / 2 - 2); g.fill();
        g.fillStyle = '#07080F'; g.fillText(o.text, cx, cy);
      }
      var t = new T.CanvasTexture(cv); t.anisotropy = 8;
      var hh = o.h, ww = hh * cv.width / cv.height;
      if (o.maxW && ww > o.maxW) { hh *= o.maxW / ww; ww = o.maxW; }
      var m = new T.Mesh(new T.PlaneGeometry(ww, hh), o.kind === 'engraved' ? new T.MeshToonMaterial({ map: t, gradientMap: grad }) : new T.MeshBasicMaterial({ map: t, transparent: true }));
      m.position.set(o.x, o.y, o.z); m.rotation.y = o.ry || 0; (o.parent || scene).add(m); if (o.flicker) flick.push(m);
      return m;
    }
    function drawLabels() { labels.forEach(sign); mtex.forEach(function (r) { r(); }); }
    var fontsDone = false;
    function fontsReady() { if (fontsDone || !alive) return; fontsDone = true; drawLabels(); }
    if (document.fonts && document.fonts.load) {
      Promise.all([document.fonts.load('46px Bungee')]).then(fontsReady, fontsReady);
      setTimeout(fontsReady, 2500);
    } else fontsReady();

    /* personnages Mii : animation des membres et orientation */
    var miis = [], _mv = new T.Vector3();
    function mii(o, auto) { var m = buildMii(T, grad, o); m.userData.auto = !!auto; miis.push(m); return m; }
    function miiTick(dt) { miiStep(miis, cam, dt, _mv); }

    /* pions */
    var pawns = [], seen = {};
    function faceTex(pl) {
      var cv = document.createElement('canvas'); cv.width = cv.height = 256; var g = cv.getContext('2d'), t = new T.CanvasTexture(cv);
      function base() {
        g.clearRect(0, 0, 256, 256);
        g.fillStyle = '#F2EFE6'; g.beginPath(); g.arc(128, 128, 126, 0, 6.3); g.fill();
        g.fillStyle = pl.color; g.beginPath(); g.arc(128, 128, 116, 0, 6.3); g.fill();
      }
      base(); g.fillStyle = '#07080F'; g.font = '120px Bungee, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(pl.name[0], 128, 136); t.needsUpdate = true;
      var url = faces[pl.name];
      if (url) { var im = new Image(); im.onload = function () { if (!alive) return; base(); g.save(); g.beginPath(); g.arc(128, 128, 104, 0, 6.3); g.clip(); g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, 256, 256); g.drawImage(im, 8, 6, 240, 240); g.restore(); t.needsUpdate = true; }; im.src = url; }
      return t;
    }
    players.forEach(function (pl) {
      var p = pts[pl.cell], n = seen[pl.cell] || 0; seen[pl.cell] = n + 1;
      var off = n ? (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 0.55 : 0;
      var g = new T.Group(); g.position.set(p.x - p.tz * off, 0.38, p.z + p.tx * off); scene.add(g);
      var col = new T.Color(pl.color);
      var disc = new T.Mesh(new T.CylinderGeometry(0.2, 0.22, 0.03, 24), new T.MeshBasicMaterial({ color: col })); disc.position.y = 0.015; g.add(disc);
      var tr = {}, src = MII_TRAITS[pl.name] || {}; for (var tk in src) tr[tk] = src[tk]; tr.shirt = pl.color; tr.glow = true;
      var head = mii(tr, true); head.scale.setScalar(street ? 1.0 : 1.75); g.add(head);
      g.userData.shirtMat = head.userData.shirtMat; g.userData.skinMat = head.userData.skinMat; g.userData.mii = head; g.userData.disc = disc;
      var me = pl.name === current, item = { g: g, pl: pl, me: me, head: head, base: g.position.clone() };
      if (me) {
        var rg = new T.Mesh(new T.RingGeometry(0.36, 0.5, 32), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9, depthWrite: false }));
        rg.rotation.x = -Math.PI / 2; rg.position.y = 0.02; g.add(rg); item.ring = rg;
        var pl2 = new T.PointLight(col, 1.2, 3.5, 2); pl2.position.y = 1; g.add(pl2);
        var ar = new T.Mesh(new T.ConeGeometry(0.14, 0.26, 4), new T.MeshBasicMaterial({ color: 0xFFD36B })); ar.rotation.x = Math.PI; ar.position.y = 1.7; g.add(ar); item.arrow = ar;
      }
      pawns.push(item);
    });

    /* bateau-mouche sur la Seine */
    var boat = new T.Group(); scene.add(boat); boat.visible = false; // réservé au retour à mi-plateau
    (function () {
      var hullW = toon(0xF2EFE6), hullB = toon(0x1F3E86);
      add(new T.BoxGeometry(2.0, 0.24, 0.78), hullW, -0.1, 0.15, 0, boat);
      var bow = add(new T.CylinderGeometry(0.39, 0.39, 0.24, 3, 1), hullW, 0.9, 0.15, 0, boat); bow.scale.set(1.15, 1, 1); bow.rotation.y = Math.PI / 6 + Math.PI / 2;
      add(new T.BoxGeometry(2.02, 0.07, 0.8), hullB, -0.1, 0.07, 0, boat);
      var bow2 = add(new T.CylinderGeometry(0.4, 0.4, 0.07, 3, 1), hullB, 0.9, 0.07, 0, boat); bow2.scale.set(1.15, 1, 1); bow2.rotation.y = Math.PI / 6 + Math.PI / 2;
      var winT = ctex(256, 32, function (g, w, h) { g.fillStyle = '#1B2350'; g.fillRect(0, 0, w, h); for (var k = 0; k < 10; k++) { g.fillStyle = k % 3 === 1 ? '#FFE7A0' : '#FFD58A'; g.fillRect(k * 25.6 + 3, 5, 19, h - 10); } });
      var winM = new T.MeshToonMaterial({ map: winT, emissive: 0xFFC060, emissiveMap: winT, emissiveIntensity: 0.9, gradientMap: grad });
      add(new T.BoxGeometry(1.5, 0.3, 0.6), [hullW, hullW, hullW, hullW, winM, winM], -0.25, 0.42, 0, boat);
      add(new T.BoxGeometry(1.6, 0.05, 0.68), hullB, -0.25, 0.6, 0, boat);
      add(new T.CylinderGeometry(0.015, 0.015, 0.5, 6), toon(0xCCCCCC), -1.05, 0.5, 0, boat);
      add(new T.BoxGeometry(0.02, 0.14, 0.22), toon(0x2B4BD8), -1.05, 0.68, 0.11, boat); add(new T.BoxGeometry(0.02, 0.14, 0.22), toon(0xE0243A), -1.05, 0.68, -0.11, boat);
      var bl = new T.PointLight(0xffd58a, 1.1, 4, 2); bl.position.set(0, 0.8, 0); boat.add(bl);
      var sL = 0; for (var k = 0; k < seine.length - 1; k++) sL += Math.hypot(seine[k + 1][0] - seine[k][0], seine[k + 1][1] - seine[k][1]);
      boat.userData.len = sL;
    })();
    function seineAt(d) {
      for (var k = 0; k < seine.length - 1; k++) { var a = seine[k], b = seine[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= L || k === seine.length - 2) { var t = Math.min(1, d / L); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[1] - a[1], b[0] - a[0])]; } d -= L; }
    }

    /* étoiles */
    (function () {
      var sp = [], R = rng(9); for (var i = 0; i < 500; i++) { var a = R() * 6.283, e = 0.15 + R() * 1.2, r = 120; sp.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r - 20); }
      var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(sp, 3));
      scene.add(new T.Points(g, new T.PointsMaterial({ color: 0xdfe4ff, size: 0.7, fog: false })));
    })();

    /* feu d'artifice au-dessus de l'îlot (mode island) */
    var fw = [];
    if (islandMode) for (var fi = 0; fi < 5; fi++) {
      var fg = new T.BufferGeometry(), pos = new Float32Array(60 * 3); fg.setAttribute('position', new T.BufferAttribute(pos, 3));
      var fm = new T.PointsMaterial({ color: [0xFFD36B, 0xFF3E8A, 0x3EE6E0, 0x7BE36B, 0xFFFFFF][fi], size: 0.42, transparent: true, depthWrite: false, fog: false });
      var pt = new T.Points(fg, fm); scene.add(pt);
      var dirs = []; for (var di = 0; di < 60; di++) { var u1 = Math.random() * 2 - 1, th = Math.random() * 6.283, r1 = Math.sqrt(1 - u1 * u1); dirs.push([r1 * Math.cos(th), u1, r1 * Math.sin(th)]); }
      fw.push({ pt: pt, pos: pos, dirs: dirs, t0: fi * 0.55, c: null });
    }
    /* ---------- fin de partie (mode finale) : le vainqueur sur l'îlot, les autres sur les marches ---------- */
    var fin = null;
    if (finaleMode) (function () {
      var C0 = isle.c, sa0 = seine[3], sb0 = seine[4], bs = Math.atan2(sa0[0] - sb0[0], sa0[1] - sb0[1]);
      var g = new T.Group(); g.position.set(C0.x, 0, C0.z); g.rotation.y = bs; scene.add(g);
      var stone = toon(0xEDE3CC), edge = toon(0xC9BC9C), carpet = toon(0xC0283A, 0x5A0010, 0.25), gold = toon(0xE8C66A, 0xB08A2E, 0.5);
      var H = 1.35, NS = 3, SD = 0.62;
      if (isle.sh) { g.add(isle.sh); isle.sh.position.set(0, H, -1.05); isle.sh.rotation.set(0, 0, 0); isle.sh.scale.setScalar(1.25); }
      add(new T.BoxGeometry(2.3, H, 1.5), stone, 0, H / 2, -0.55, g);
      add(new T.BoxGeometry(2.36, 0.08, 1.56), gold, 0, H + 0.02, -0.55, g);
      add(new T.BoxGeometry(0.8, 0.02, 1.5), carpet, 0, H + 0.065, -0.55, g);
      var tops = [];
      for (var k = 0; k < NS; k++) {
        var hk = H - (k + 1) * (H - 0.16) / NS, zc = 0.2 + SD / 2 + k * SD, wk = 2.9 + k * 0.3;
        add(new T.BoxGeometry(wk, hk, SD), k % 2 ? stone : edge, 0, hk / 2, zc, g);
        add(new T.BoxGeometry(0.8, 0.02, SD), carpet, 0, hk + 0.01, zc, g);
        tops.push({ y: hk, z: zc });
      }
      [-1, 1].forEach(function (sx) { for (var q = 0; q < 4; q++) { var tz = q === 0 ? -0.55 : tops[q - 1].z, ty = q === 0 ? H : tops[Math.min(NS - 1, q - 1)].y; add(new T.CylinderGeometry(0.06, 0.06, 0.7, 8), gold, sx * (1.3 + q * 0.16), ty + 0.35, tz, g); add(new T.SphereGeometry(0.12, 10, 8), new T.MeshBasicMaterial({ color: 0xFFD36B }), sx * (1.3 + q * 0.16), ty + 0.75, tz, g); } });
      g.updateMatrixWorld(true);
      var R0 = opt.ranking || [], people = [];
      R0.forEach(function (r, i) {
        var m = mii(Object.assign({}, MII_TRAITS[r.name] || {}, { shirt: r.color }), false); m.scale.setScalar(i ? 0.95 : 1.15);
        var lp = i === 0 ? new T.Vector3(0, H + 0.08, -0.45) : new T.Vector3((i % 2 ? -0.72 : 0.72), tops[Math.floor((i - 1) / 2)].y, tops[Math.floor((i - 1) / 2)].z);
        var wp = g.localToWorld(lp.clone()); m.position.copy(wp); scene.add(m);
        if (i === 0) m.rotation.y = bs;
        if (i) labels.push({ text: (i + 1) + ' · ' + r.name.toUpperCase(), parent: m, x: 0, y: i ? 1.38 : -0.08, z: 0.45, h: i ? 0.24 : 0.3, maxW: 1.6, kind: 'pill', col: i ? r.color : '#FFD36B' });
        people.push({ m: m, base: wp.y, i: i });
      });
      var trophy = new T.Group(); scene.add(trophy);
      add(new T.BoxGeometry(0.62, 0.4, 0.42), gold, 0, 0, 0, trophy);
      for (var c2 = 0; c2 < 6; c2++) add(new T.CylinderGeometry(0.08, 0.08, 0.08, 12), toon(0xFFF2D0, 0xFFE2A0, 0.8), -0.2 + (c2 % 3) * 0.2, 0.24, c2 < 3 ? -0.1 : 0.1, trophy);
      fin = { bs: bs, people: people, trophy: trophy, tick: function (t) {
        people.forEach(function (p) {
          var ud = p.m.userData; p.m.rotation.y = Math.atan2(cam.position.x - p.m.position.x, cam.position.z - p.m.position.z);
          if (p.i === 0) { var j = Math.abs(Math.sin(t * 3.4)); p.m.position.y = p.base + j * 0.4; ud.arm.rotation.z = -2.7 + Math.sin(t * 6.8) * 0.3; ud.armL.rotation.z = 2.7 - Math.sin(t * 6.8) * 0.3; trophy.position.set(p.m.position.x, p.m.position.y + 1.5 + Math.sin(t * 2) * 0.05, p.m.position.z); trophy.rotation.y = t * 1.4; }
          else if (p.i === 1) { ud.arm.rotation.z = -0.9 + Math.sin(t * 9) * 0.35; ud.armL.rotation.z = 0.9 - Math.sin(t * 9) * 0.35; }
          else if (p.i === R0.length - 1) { ud.head.rotation.x = 0.35; }
        });
      } };
    })();
    /* ---------- cases mystère (mode mystery) ---------- */
    var mtex = [], myst = null;
    function dynTex(w, h, draw) { var cv = document.createElement('canvas'); cv.width = w; cv.height = h; var tx0 = new T.CanvasTexture(cv); function re() { var g = cv.getContext('2d'); g.clearRect(0, 0, w, h); draw(g, w, h); tx0.needsUpdate = true; } re(); mtex.push(re); return tx0; }
    function fitFont(g, text, max, fs) { g.font = fs + 'px Bungee, Impact, sans-serif'; while (g.measureText(text).width > max && fs > 14) { fs -= 2; g.font = fs + 'px Bungee, Impact, sans-serif'; } }
    function bubble(text, col) {
      var s = new T.Sprite(new T.SpriteMaterial({ map: dynTex(640, 170, function (g, w, h) {
        g.fillStyle = col || '#F2EFE6'; rr(g, 6, 6, w - 12, h - 44, 30); g.fill(); g.beginPath(); g.moveTo(w / 2 - 26, h - 40); g.lineTo(w / 2, h - 4); g.lineTo(w / 2 + 26, h - 40); g.fill();
        g.fillStyle = '#07080F'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitFont(g, text, w - 60, 46); g.fillText(text, w / 2, (h - 38) / 2 + 4);
      }), transparent: true, depthTest: false }));
      s.scale.set(3.3, 0.88, 1); s.renderOrder = 10; s.visible = false; scene.add(s); return s;
    }
    function tag(text, col) {
      var s = new T.Sprite(new T.SpriteMaterial({ map: dynTex(512, 80, function (g, w, h) { g.fillStyle = 'rgba(7,8,15,0.78)'; rr(g, 4, 6, w - 8, h - 12, 30); g.fill(); g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; fitFont(g, text, w - 40, 36); g.fillText(text, w / 2, h / 2 + 2); }), transparent: true, depthTest: false }));
      s.scale.set(1.75, 0.27, 1); s.renderOrder = 9; return s;
    }
    function person(o) {
      var g = new T.Group(); scene.add(g);
      var m = mii({ skin: o.skin, hair: o.hair, hs: o.hs || (o.long ? 'long' : o.hair ? 'short' : 'none'), shirt: o.body, pants: o.pants || 0x23263A, lips: o.lips, female: !!o.long, mouth: o.mouth || 'smile', beard: o.beard, must: o.must });
      m.scale.setScalar(0.86); g.add(m);
      var hd = m.userData.head;
      if (o.toque) { add(new T.CylinderGeometry(0.2, 0.22, 0.26, 14), toon(0xFFFFFF), 0, 0.28, -0.02, hd); add(new T.SphereGeometry(0.25, 14, 10), toon(0xFFFFFF), 0, 0.45, -0.02, hd).scale.set(1, 0.75, 1); }
      if (o.apron) add(new T.BoxGeometry(0.3, 0.38, 0.04), toon(0xF6F2E8), 0, 0.5, 0.135, m);
      var lb = tag(o.label, o.labelCol || '#FFD36B'); lb.position.y = o.toque ? 1.75 : 1.42; g.add(lb); g.userData.tag = lb;
      g.userData.arm = m.userData.arm; g.userData.mii = m;
      return g;
    }
    /* retour en bateau vers la moitié du plateau (mode boat) */
    var bInfo = null;
    if (boatMode) bInfo = (function () {
      function near(x, z) { var best = 0, bd = 1e9; for (var d = 0; d <= boat.userData.len; d += 0.05) { var q = seineAt(d), dd = Math.hypot(q[0] - x, q[1] - z); if (dd < bd) { bd = dd; best = d; } } return best; }
      var pA = pts[N - 2], pB = pts[Math.floor((N - 1) / 2)], dI = near(isle.c.x, isle.c.z), dB = near(pB.x, pB.z), dir = dB < dI ? -1 : 1, dA = dI + dir * 5.4;
      var bN = bubble('QUE 2 PACKS ?!', '#FF8C96'), bD = bubble('PAS 3 PACKS ? RETOUR À LA MOITIÉ !', '#E8C66A'), bH = bubble('ALLEZ, MONTE !', '#9FE8FF'), bE = bubble('CASE 24… ON REPART.', '#FF8C96');
      var cap = person({ body: 0x1F3E86, skin: 0xE0B48C, hair: 0xD8D8D8, beard: 'full', label: ' ' }); cap.remove(cap.userData.tag); boat.add(cap); cap.position.set(-0.55, 0.59, 0); cap.scale.setScalar(0.62); boat.scale.setScalar(1.5); cap.rotation.y = Math.PI / 2;
      add(new T.CylinderGeometry(0.2, 0.22, 0.1, 14), toon(0xFFFFFF), 0, 1.0, 0, cap.userData.mii); add(new T.CylinderGeometry(0.23, 0.23, 0.03, 14), toon(0x111833), 0, 0.96, 0.05, cap.userData.mii);
      var foam = [0, 1, 2, 3, 4].map(function () { var m = new T.Mesh(new T.CircleGeometry(0.35, 16), new T.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; scene.add(m); return m; });
      return { pA: pA, pB: pB, dA: dA, dB: dB, dir: dir, bN: bN, bD: bD, bH: bH, bE: bE, cap: cap, foam: foam };
    })();

    if (mystMode) myst = (function () {
      var c = opt.cell != null ? opt.cell : 11, P = pts[c], tx = P.tx, tz = P.tz, nx = -tz, nz = tx;
      function W3(al, sd, y) { return new T.Vector3(P.x + tx * al + nx * sd, y || 0, P.z + tz * al + nz * sd); }
      function lane(d, sd) { var a = at(d); return { x: a.x - a.tz * sd, z: a.z + a.tx * sd, tx: a.tx, tz: a.tz }; }
      function face(o, dx, dz) { o.rotation.y = Math.atan2(dx, dz); }
      var camEye = W3(-3.6, 1.2, 2.1), camAt = W3(0.7, -0.3, 0.95);
      var cans = [];
      for (var i = 0; i < 8; i++) { var cg = new T.Group(); add(new T.CylinderGeometry(0.08, 0.08, 0.22, 12), toon(i % 2 ? 0xD8D8E8 : 0xE23B3B, i % 2 ? 0 : 0x400000, 0.4), 0, 0, 0, cg); add(new T.CylinderGeometry(0.065, 0.08, 0.03, 12), toon(0xC0C0C8), 0, 0.12, 0, cg); cg.visible = false; scene.add(cg); cans.push(cg); }
      function fly(cg, a, b, q, h) { cg.visible = q > 0 && q < 1; if (!cg.visible) return; cg.position.lerpVectors(a, b, q); cg.position.y += Math.sin(q * Math.PI) * (h || 1.1); cg.rotation.set(q * 9, q * 5, 0); }
      function E(q) { q = Math.max(0, Math.min(1, q)); return q * q * (3 - 2 * q); }
      var ringM = new T.MeshBasicMaterial({ color: 0xFFD36B, transparent: true, depthWrite: false }), spark = new T.Mesh(new T.RingGeometry(0.3, 0.42, 32), ringM); spark.rotation.x = -Math.PI / 2; spark.visible = false; scene.add(spark);
      var ev = opt.event || 'charles', S = { c: c, eye: camEye, at: ev === 'charles' ? W3(0.9, 0.2, 1.1) : ev === 'perruque' ? W3(0.6, -0.55, 0.95) : camAt };
      if (ev === 'charles') {
        var ch = person({ body: 0xF6F2E8, skin: 0xE0B48C, toque: true, apron: true, label: 'CHARLES TRAITEUR', labelCol: '#FFD36B' }), chPos = W3(1.5, 0.8); ch.scale.setScalar(1.3);
        var bC = bubble('RAPHAËL MON FRÈRE ! VIENS LÀ !'), bC2 = bubble('C’EST CADEAU, LA VÉRITÉ !');
        S.L = 13.6;
        S.update = function (u, t, lp, mev, me) {
          mev('appear', 0.3); mev('talk', 1.2); mev('gain', 5.0);
          var y = u < 0.3 ? -1.8 : u < 1.1 ? -1.8 + 1.8 * E((u - 0.3) / 0.8) : u < 8 ? 0 : -1.8 * E((u - 8) / 0.7);
          ch.position.set(chPos.x, y, chPos.z); face(ch, S.eye.x - chPos.x, S.eye.z - chPos.z); ch.rotation.y += -0.5;
          ch.userData.arm.rotation.z = u > 1.2 && u < 5 ? -1.2 + Math.sin(t * 9) * 0.25 : u > 5 && u < 8 ? -2.6 + Math.sin(t * 7) * 0.5 : 0;
          spark.visible = u > 0.3 && u < 1.5; if (spark.visible) { var k = (u - 0.3) / 1.2; spark.position.set(chPos.x, 0.06, chPos.z); spark.scale.setScalar(1 + k * 3); ringM.opacity = 1 - k; }
          bC.visible = u > 1.2 && u < 3.0; bC.position.set(chPos.x, 2.6, chPos.z); bC2.visible = u > 3.0 && u < 5.6; bC2.position.set(chPos.x, 2.6, chPos.z); ch.userData.tag.visible = !bC.visible && !bC2.visible;
          var hand = new T.Vector3(chPos.x, 0.75, chPos.z), head = me.position.clone(); head.y = 1.35;
          for (var j = 0; j < 6; j++) { var s0 = 1.9 + j * 0.45; if (u > s0 + 0.7) mev('can' + j, s0 + 0.7); fly(cans[j], hand, head, (u - s0) / 0.7); }
          me.position.y = 0.38 + (u > 5 && u < 7.8 ? Math.abs(Math.sin(t * 6)) * 0.35 : 0);
        };
      } else if (ev === 'perruque') {
        var car1 = car(0, 0, 0x7A2BD8); car1.scale.setScalar(1.7);
        var dl = new T.PointLight(0xFF3E8A, 1.2, 3, 2); dl.position.set(0, -0.05, 0); car1.add(dl);
        var bS = bubble('METS UNE PERRUQUE, JE T\u2019ENCULE !', '#FFD36B'), bW = bubble('AH OUAIS, L\u00c0 T\u2019ES BEAU !'), bL = bubble('TROP TARD, RAPH !', '#FF8C96');
        var wig = new T.Group(), wm = toon(0xF3C94B, 0x6a4a00, 0.25); scene.add(wig); wig.scale.setScalar(0.85);
        add(flat(new T.IcosahedronGeometry(0.34, 1)), wm, 0, 0, 0, wig).scale.set(1.15, 0.55, 1.15);
        for (var k = 0; k < 9; k++) { var a2 = 1.0 + k / 8 * 4.28; add(new T.CylinderGeometry(0.07, 0.03, 0.55, 6), wm, Math.sin(a2) * 0.36, -0.3, Math.cos(a2) * 0.36, wig); }
        S.L = 11;
        S.update = function (u, t, lp, mev, me) {
          var win = lp % 2 === 0;
          mev('car', 0); mev('shout', 2.0); ['c5', 'c4', 'c3', 'c2', 'c1'].forEach(function (n, j) { mev(n, 2.6 + j); }); mev(win ? 'wig' : 'nowig', win ? 6.0 : 6.1); mev(win ? 'win' : 'lose', 7.6); mev('leave', 8.8);
          var al = u < 1.8 ? -9 + 9.4 * (1 - Math.pow(1 - u / 1.8, 3)) : u < 8.8 ? 0.4 : 0.4 + Math.pow(u - 8.8, 2) * 3.2;
          var cp = W3(al, -1.3); car1.position.set(cp.x, u > 1.8 && u < 8.8 ? Math.abs(Math.sin(t * 5)) * 0.08 : 0, cp.z); face(car1, tx, tz);
          var bx = cp.x * 0.3 + me.position.x * 0.7, bz = cp.z * 0.3 + me.position.z * 0.7; bS.visible = u > 2.0 && u < 5.2; bS.position.set(bx, 2.45, bz);
          bW.visible = win && u > 7.7 && u < 9.2; bW.position.set(bx, 2.45, bz);
          bL.visible = !win && u > 7.7 && u < 9.2; bL.position.set(bx, 2.45, bz);
          var wy = u < 5.4 ? 6 : u < 6.0 ? 6 - (6 - 1.6) * E((u - 5.4) / 0.6) : 1.6; face(wig, S.eye.x - me.position.x, S.eye.z - me.position.z);
          wig.visible = win && u > 5.4; wig.position.set(me.position.x, wy + (u > 6 ? Math.abs(Math.sin(t * 6)) * 0.05 : 0), me.position.z);
          var head = me.position.clone(); head.y = 1.35; var win2 = new T.Vector3(cp.x, 0.9, cp.z);
          for (var j = 0; j < 3; j++) { var s0 = 7.8 + j * 0.3; if (!win) { if (u > s0 + 0.6) mev('loss' + j, s0 + 0.6); fly(cans[j], head, win2, (u - s0) / 0.6, 0.8); } else cans[j].visible = false; }
          me.position.y = 0.38 + (win && u > 7.6 && u < 9 ? Math.abs(Math.sin(t * 6)) * 0.3 : u > 2.6 && u < 7.6 ? Math.abs(Math.sin(t * 12)) * 0.05 : 0);
        };
      } else if (ev === 'chienfou') {
        var opp = pawns.filter(function (q) { return !q.me; })[0];
        /* le doberman : Lancelot se transforme vraiment */
        var dog = new T.Group(); scene.add(dog); dog.visible = false;
        var dkM = toon(0x1A1412), tanM = toon(0xB0652A), colM = toon(0xFFD36B, 0x806000, 0.3), dLegs = [], jaw, dTail, dEars = [];
        (function () {
          var body = add(new T.SphereGeometry(0.22, 18, 12), dkM, 0, 0.5, 0, dog); body.scale.set(0.85, 0.82, 1.75);
          add(new T.SphereGeometry(0.2, 16, 12), dkM, 0, 0.56, 0.26, dog).scale.set(0.9, 1, 1);
          add(new T.SphereGeometry(0.13, 12, 8), tanM, 0, 0.5, 0.4, dog).scale.set(0.9, 0.9, 0.5);
          var neck = add(new T.CylinderGeometry(0.1, 0.13, 0.3, 12), dkM, 0, 0.72, 0.38, dog); neck.rotation.x = 0.6;
          add(new T.TorusGeometry(0.12, 0.025, 6, 18), colM, 0, 0.74, 0.4, dog).rotation.x = Math.PI / 2 + 0.6;
          var hd = new T.Group(); hd.position.set(0, 0.9, 0.5); dog.add(hd);
          add(new T.SphereGeometry(0.15, 16, 12), dkM, 0, 0, 0, hd).scale.set(0.95, 0.95, 1.05);
          add(new T.BoxGeometry(0.15, 0.12, 0.24), dkM, 0, -0.04, 0.17, hd);
          add(new T.BoxGeometry(0.13, 0.06, 0.2), tanM, 0, -0.08, 0.18, hd);
          add(new T.SphereGeometry(0.04, 8, 6), toon(0x080808), 0, 0.0, 0.3, hd);
          jaw = new T.Group(); jaw.position.set(0, -0.1, 0.08); hd.add(jaw); add(new T.BoxGeometry(0.12, 0.04, 0.2), tanM, 0, 0, 0.09, jaw); add(new T.BoxGeometry(0.08, 0.015, 0.12), toon(0xD04060), 0, 0.025, 0.08, jaw);
          [-1, 1].forEach(function (s2) {
            add(new T.SphereGeometry(0.03, 8, 6), toon(0xFFFFFF), s2 * 0.065, 0.04, 0.12, hd); add(new T.SphereGeometry(0.018, 6, 4), toon(0x2A1A10), s2 * 0.065, 0.04, 0.145, hd);
            add(new T.SphereGeometry(0.025, 6, 4), tanM, s2 * 0.06, 0.09, 0.11, hd);
            var e = add(new T.ConeGeometry(0.055, 0.2, 8), dkM, s2 * 0.09, 0.17, -0.02, hd); e.rotation.z = -s2 * 0.25; dEars.push(e);
          });
          var tuft = add(new T.SphereGeometry(0.07, 10, 8), toon(0x3B2618), 0, 0.13, 0.02, hd); tuft.scale.set(1.4, 0.6, 1.2);
          dog.userData.head = hd;
          [[-0.11, 0.24], [0.11, 0.24], [-0.11, -0.26], [0.11, -0.26]].forEach(function (q) {
            var lg = new T.Group(); lg.position.set(q[0], 0.46, q[1]); dog.add(lg);
            add(new T.CylinderGeometry(0.05, 0.04, 0.42, 8), dkM, 0, -0.21, 0, lg); add(new T.SphereGeometry(0.05, 8, 6), tanM, 0, -0.43, 0.02, lg).scale.set(1, 0.6, 1.3);
            dLegs.push(lg);
          });
          dTail = new T.Group(); dTail.position.set(0, 0.62, -0.36); dog.add(dTail); add(new T.CylinderGeometry(0.03, 0.02, 0.22, 6), dkM, 0, 0.1, 0, dTail); dTail.rotation.x = -0.5;
        })();
        var puffM = new T.MeshBasicMaterial({ color: 0xF2EFE6, transparent: true, depthWrite: false }), puffs = [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { var m = new T.Mesh(new T.SphereGeometry(0.22, 10, 8), puffM); scene.add(m); m.userData.a = i / 8 * Math.PI * 2; m.visible = false; return m; });
        S.L = 16.4;
        var bA = bubble('ATTENTION… JE ME TRANSFORME EN CHIEN FOU !', '#FFD36B');
        var bW = bubble('WOUF ! WOUF !', '#FFD36B'), bO = bubble('EH ! MES CANETTES !', '#8CF0B0');
        var dH = cellD[c], dO = cellD[Math.min(N - 1, c + 1)], oP = opp ? opp.base.clone() : at(dO), legs = [];
        S.eye = W3((dO - dH) * 0.5, -5.4, 3.9); S.at = W3((dO - dH) * 0.5, 0, 0.9);
        var dogUpd = function (u, t, lp, mev, me) {
          mev('bark', 0.1); mev('run', 1.2); for (var j = 0; j < 5; j++) mev('bite' + j, 3.2 + j * 0.3 + 0.55); mev('back', 4.9); mev('gain', 6.9);
          var isDog = u > 0.8 && u < 7.2, goBack = u >= 4.9;
          var d = dH;
          if (u > 1.2 && u < 3.0) d = dH + (dO - 0.95 - dH) * E((u - 1.2) / 1.8);
          else if (u >= 3.0 && u < 4.9) d = dO - 0.95;
          else if (u >= 4.9 && u < 6.7) d = dO - 0.95 - (dO - 0.95 - dH) * E((u - 4.9) / 1.8);
          var a = at(d), run = (u > 1.2 && u < 3.0) || (u > 4.9 && u < 6.7);
          me.position.set(a.x, 0.38 + (!isDog && u > 6.9 && u < 12.6 ? Math.abs(Math.sin(t * 6)) * 0.3 : 0), a.z);
          me.visible = !isDog; dog.visible = isDog;
          var yaw = Math.atan2(at(dO).x - at(dH).x, at(dO).z - at(dH).z) + (goBack ? Math.PI : 0);
          if (u > 3.0 && u < 4.9) yaw = Math.atan2(oP.x - a.x, oP.z - a.z);
          if (u < 1.2 || u > 6.7) yaw = Math.atan2(S.eye.x - a.x, S.eye.z - a.z);
          dog.position.set(a.x, 0.38 + (run ? Math.abs(Math.sin(t * 14)) * 0.12 : 0), a.z); dog.rotation.y = yaw;
          dLegs.forEach(function (l, i) { l.rotation.x = run ? Math.sin(t * 16 + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.75 : 0; });
          dTail.rotation.z = Math.sin(t * 22) * 0.7;
          var barking = u < 1.4 || (u > 3.1 && u < 4.8); jaw.rotation.x = barking ? Math.max(0, Math.sin(t * 18)) * 0.5 : 0;
          dog.userData.head.rotation.x = u > 3.2 && u < 4.8 ? Math.sin(t * 12) * 0.25 + 0.2 : 0;
          dEars.forEach(function (e, i) { e.rotation.x = run ? -0.4 : 0; });
          var pf = u > 0.6 && u < 1.3 ? (u - 0.6) / 0.7 : u > 7.0 && u < 7.7 ? (u - 7.0) / 0.7 : -1;
          puffs.forEach(function (m, i) { m.visible = pf >= 0; if (pf < 0) return; var r = 0.2 + pf * 0.7; m.position.set(a.x + Math.cos(m.userData.a) * r, 0.7 + Math.sin(m.userData.a * 2) * 0.25 + pf * 0.3, a.z + Math.sin(m.userData.a) * r); m.scale.setScalar(0.6 + pf * 1.2); });
          puffM.opacity = pf < 0 ? 0 : 1 - pf;
          bW.visible = u < 1.4 || (u > 3.1 && u < 3.9); bW.position.set(a.x, 2.1, a.z);
          if (opp) { opp.g.position.x = oP.x + (u > 3.1 && u < 4.9 ? Math.sin(t * 40) * 0.05 : 0); bO.visible = u > 3.3 && u < 5.2; var mA = at((dH + dO) / 2); bO.position.set(oP.x * 0.55 + mA.x * 0.45, 2.15, oP.z * 0.55 + mA.z * 0.45); } else bO.visible = false;
          var from = new T.Vector3(oP.x, 1.0, oP.z), to = me.position.clone(); to.y = 1.2;
          for (var j2 = 0; j2 < 5; j2++) fly(cans[j2], from, to, (u - (3.2 + j2 * 0.3)) / 0.55, 0.6);
        };
        S.update = function (u, t, lp, mev, me) {
          var A = 1.8, noop = function () {};
          if (u < A) {
            dogUpd(0, t, lp, noop, me); bW.visible = false; bO.visible = false;
            mev('announce', 0.15);
            var ah = at(dH); me.position.set(ah.x + Math.sin(t * 30) * 0.02, 0.38 + Math.abs(Math.sin(t * 5)) * 0.12, ah.z);
            bA.visible = true; bA.position.set(ah.x, 2.2, ah.z);
            return;
          }
          bA.visible = false;
          dogUpd(u - A, t, lp, function (n, tm) { mev(n, tm + A); }, me);
        };
      } else if (ev === 'fomo') {
        var c3f = Math.max(0, c - 6), dC2 = cellD[c], d3f = cellD[c3f];
        var ph = new T.Sprite(new T.SpriteMaterial({ map: dynTex(120, 200, function (g, w, h) { g.fillStyle = '#15172A'; g.beginPath(); g.roundRect(8, 8, w - 16, h - 16, 18); g.fill(); g.strokeStyle = '#B48CFF'; g.lineWidth = 6; g.stroke(); g.fillStyle = '#B48CFF'; g.beginPath(); g.roundRect(22, 40, w - 44, 70, 10); g.fill(); g.fillStyle = '#07080F'; g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.fillText('1', w / 2, 88); g.fillStyle = '#F2EFE6'; g.font = '40px sans-serif'; g.fillText('♪', w / 2, 160); }), transparent: true, depthTest: false }));
        ph.scale.set(0.42, 0.7, 1); scene.add(ph);
        var bGo = bubble('UNE RAVE MANGA ?! J’Y VAIS !', '#B48CFF'), bNo = bubble('Y A PERSONNE ?!', '#FF8C96');
        var weed = new T.Group(); add(new T.IcosahedronGeometry(0.22, 0), new T.MeshToonMaterial({ color: 0x9A7A4A, gradientMap: grad, wireframe: true }), 0, 0.22, 0, weed); add(new T.IcosahedronGeometry(0.15, 0), toon(0x7A5A30), 0, 0.22, 0, weed); scene.add(weed);
        S.L = 11;
        S.update = function (u, t, lp, mev, me) {
          mev('buzz', 0.3); mev('go', 2.9); mev('run', 3.4); for (var bk = 1; bk <= 6; bk++) mev('back' + bk, 4.4 + 2.0 * (bk - 1) / 5); mev('drop', 4.9); mev('empty', 7.0);
          var d = u < 3.4 ? dC2 : u < 6.6 ? dC2 - (dC2 - d3f) * ((u - 3.4) / 3.2) : d3f, a = at(d);
          var hop = u > 3.4 && u < 6.6 ? Math.abs(Math.sin((u - 3.4) / 3.2 * Math.PI * 3)) * 0.6 : 0;
          me.position.set(a.x + (u > 0.3 && u < 2.9 ? Math.sin(t * 50) * 0.03 : 0), 0.38 + hop, a.z);
          me.rotation.y = u > 6.9 && u < 9.5 ? Math.sin((u - 6.9) * 3) * 0.9 : 0;
          ph.visible = u > 0.3 && u < 3.0; ph.position.set(a.x + Math.sin(t * 60) * 0.03, 2.05, a.z);
          bGo.visible = u > 2.9 && u < 4.4; bGo.position.set(a.x, 2.3, a.z);
          bNo.visible = u > 7.0 && u < 10.3; bNo.position.set(a.x, 2.3, a.z);
          var head = me.position.clone(); head.y = 1.2; var gr = at(cellD[Math.max(0, c - 1)] + 0.2); fly(cans[0], head, new T.Vector3(gr.x, 0.15, gr.z), (u - 4.9) / 0.5, 0.4);
          if (u > 5.4 && u < 10.8) { cans[0].visible = true; cans[0].position.set(gr.x, 0.12, gr.z); cans[0].rotation.set(Math.PI / 2, 0, 0.4); }
          weed.visible = u > 7.2 && u < 10.6; var wq = (u - 7.2) / 3.4, wa = at(d3f), ox = -wa.tz, oz = wa.tx;
          weed.position.set(wa.x + ox * (3 - wq * 6) + wa.tx * 0.9, 0, wa.z + oz * (3 - wq * 6) + wa.tz * 0.9); weed.rotation.x = -wq * 18;
          var fa = at(d);
          S.eye = new T.Vector3(fa.x - fa.tx * 4.4 + (-fa.tz) * 2.4, 2.6, fa.z - fa.tz * 4.4 + fa.tx * 2.4);
          S.at = new T.Vector3(fa.x + fa.tx * 0.3, 1.0, fa.z + fa.tz * 0.3);
        };
      } else if (ev === 'cameleon') {
        var dC0 = cellD[c], dF = cellD[Math.min(N - 1, c + 3)];
        var flags = [
          { n: 'ANGLAIS', col: 0x1F3A8A, draw: function (g, x, y, w, h) { g.fillStyle = '#1F3A8A'; g.fillRect(x, y, w, h); g.strokeStyle = '#FFFFFF'; g.lineWidth = h * 0.22; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y + h); g.moveTo(x + w, y); g.lineTo(x, y + h); g.stroke(); g.strokeStyle = '#D21F3C'; g.lineWidth = h * 0.08; g.stroke(); g.fillStyle = '#FFFFFF'; g.fillRect(x + w * 0.4, y, w * 0.2, h); g.fillRect(x, y + h * 0.36, w, h * 0.28); g.fillStyle = '#D21F3C'; g.fillRect(x + w * 0.45, y, w * 0.1, h); g.fillRect(x, y + h * 0.42, w, h * 0.16); } },
          { n: 'FRANÇAIS', col: 0x2B4BD8, draw: function (g, x, y, w, h) { g.fillStyle = '#1F3FBF'; g.fillRect(x, y, w / 3, h); g.fillStyle = '#FFFFFF'; g.fillRect(x + w / 3, y, w / 3, h); g.fillStyle = '#E0243A'; g.fillRect(x + 2 * w / 3, y, w / 3, h); } },
          { n: 'CHILIEN', col: 0xD52B1E, draw: function (g, x, y, w, h) { g.fillStyle = '#FFFFFF'; g.fillRect(x, y, w, h / 2); g.fillStyle = '#D52B1E'; g.fillRect(x, y + h / 2, w, h / 2); g.fillStyle = '#0039A6'; g.fillRect(x, y, w / 3, h / 2); g.fillStyle = '#FFFFFF'; g.font = (h * 0.36) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('★', x + w / 6, y + h / 4 + 2); } },
          { n: 'ALGÉRIEN', col: 0x006233, draw: function (g, x, y, w, h) { g.fillStyle = '#006233'; g.fillRect(x, y, w / 2, h); g.fillStyle = '#FFFFFF'; g.fillRect(x + w / 2, y, w / 2, h); g.fillStyle = '#D21034'; g.beginPath(); g.arc(x + w / 2, y + h / 2, h * 0.28, 0, 6.3); g.fill(); g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(x + w / 2 + h * 0.08, y + h / 2, h * 0.23, 0, 6.3); g.fill(); g.fillStyle = '#D21034'; g.font = (h * 0.26) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('★', x + w / 2 + h * 0.15, y + h / 2 + 1); } }
        ];
        var pass = flags.map(function (f) {
          var sp = new T.Sprite(new T.SpriteMaterial({ map: dynTex(200, 260, function (g, w, h) { g.fillStyle = '#3A1D10'; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 14); g.fill(); g.strokeStyle = '#D9B24A'; g.lineWidth = 4; g.stroke(); g.fillStyle = '#D9B24A'; g.font = 'bold 20px sans-serif'; g.textAlign = 'center'; g.fillText('PASSEPORT', w / 2, 44); f.draw(g, 30, 66, w - 60, 96); g.strokeStyle = '#07080F'; g.lineWidth = 2; g.strokeRect(30, 66, w - 60, 96); g.fillStyle = '#F2EFE6'; fitFont(g, f.n, w - 30, 30); g.fillText(f.n, w / 2, 210); }), transparent: true, depthTest: false }));
          sp.scale.set(0.62, 0.8, 1); sp.renderOrder = 8; scene.add(sp); return sp;
        });
        var stamp = new T.Sprite(new T.SpriteMaterial({ map: dynTex(256, 110, function (g, w, h) { g.strokeStyle = '#2ECC71'; g.lineWidth = 8; g.beginPath(); g.roundRect(8, 8, w - 16, h - 16, 12); g.stroke(); g.fillStyle = '#2ECC71'; fitFont(g, 'VALIDÉ', w - 40, 54); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('VALIDÉ', w / 2, h / 2 + 2); }), transparent: true, depthTest: false }));
        stamp.scale.set(0.7, 0.3, 1); stamp.renderOrder = 9; scene.add(stamp);
        var bC = bubble('CAMÉLÉON INTERNATIONAL !', '#8CF0B0'), bF = bubble('WESH ! LET’S GO, VAMOS, YALLAH… J’AVANCE !', '#8CF0B0');
        var tailG = new T.Group(), tailM = new T.MeshToonMaterial({ color: 0x2ECC71, gradientMap: grad }), tail = new T.Mesh(new T.TorusGeometry(0.17, 0.05, 8, 20, Math.PI * 1.6), tailM); tail.castShadow = true; tailG.add(tail); tail.rotation.y = Math.PI / 2; tailG.position.set(0, 0.3, -0.32); scene.add(tailG);
        var eyes = [-0.09, 0.09].map(function (x) { var e = new T.Mesh(new T.SphereGeometry(0.12, 12, 10), toon(0x8FE36B)); var pu = new T.Mesh(new T.SphereGeometry(0.06, 8, 6), toon(0x07080F)); pu.position.z = 0.09; e.add(pu); scene.add(e); e.userData.x = x; return e; });
        var cur = new T.Color(), green = new T.Color(0x2ECC71), cols = flags.map(function (f) { return new T.Color(f.col); });
        S.L = 11;
        S.update = function (u, t, lp, mev, me) {
          var sm = me.userData.shirtMat, skm = me.userData.skinMat;
          if (!me.userData.oc) { me.userData.oc = sm.color.clone(); me.userData.osk = skm.color.clone(); }
          mev('cham', 0.3); for (var k = 0; k < 4; k++) mev('pass' + k, 1.5 + k * 0.7); mev('pick', 4.6); mev('run', 5.4); mev('fwd1', 6.1); mev('fwd2', 6.8); mev('fwd3', 7.5); mev('gain', 7.9);
          var cham = u > 0.3 && u < 10.4, sel = u < 1.5 ? -1 : Math.min(3, Math.floor((u - 1.5) / 0.7));
          if (u > 4.6) sel = 2;
          if (!cham) cur.copy(me.userData.oc); else if (sel < 0) cur.copy(me.userData.oc).lerp(green, Math.min(1, (u - 0.3) / 0.6)); else cur.copy(cols[sel]).lerp(green, 0.25);
          sm.color.copy(cur); skm.color.copy(me.userData.osk).lerp(green, cham ? 0.65 : 0); tailM.color.copy(cur);
          var d = u < 5.4 ? dC0 : u < 7.8 ? dC0 + (dF - dC0) * E((u - 5.4) / 2.4) : dF, a = at(d);
          var hop = u > 5.4 && u < 7.8 ? Math.abs(Math.sin((u - 5.4) / 2.4 * Math.PI * 3)) * 0.5 : 0;
          me.position.set(a.x, 0.38 + hop, a.z);
          tailG.visible = cham; tailG.position.set(a.x - a.tx * 0.3, 0.55 + hop, a.z - a.tz * 0.3); face(tailG, a.tx, a.tz); tail.rotation.z = Math.sin(t * 3) * 0.3;
          var ex = -a.tz, ez = a.tx;
          eyes.forEach(function (e, i) { e.visible = cham; var sw = Math.sin(t * (i ? 3.1 : 2.3)) * 0.8; var tcx = S.eye.x - a.x, tcz = S.eye.z - a.z, tcl = Math.hypot(tcx, tcz) || 1; e.position.set(a.x + ex * e.userData.x * 3.2 + tcx / tcl * 0.15, 1.5 + hop, a.z + ez * e.userData.x * 3.2 + tcz / tcl * 0.15); e.rotation.set(0, Math.atan2(S.eye.x - e.position.x, S.eye.z - e.position.z) + sw, 0); });
          bC.visible = u > 0.3 && u < 1.5; bC.position.set(a.x, 2.35, a.z);
          pass.forEach(function (sp, k) {
            var t0 = 1.5 + k * 0.7, on = u > t0 && u < 5.2 && (k === 2 || u < 4.6), q = E((u - t0) / 0.3), ang = (k - 1.5) * 0.55;
            sp.visible = on; var rx = a.z - S.eye.z, rz = -(a.x - S.eye.x), rl = Math.hypot(rx, rz) || 1, off = u > 4.6 ? 0 : (k - 1.5) * 0.72;
            sp.position.set(a.x - rx / rl * off, 2.25, a.z - rz / rl * off);
            var big = k === sel && u < 4.6 ? 1.2 : u > 4.6 ? 1.15 : 0.9; sp.scale.set(0.62 * big * q, 0.8 * big * q, 1);
          });
          stamp.visible = u > 4.6 && u < 5.3; var sq = E((u - 4.6) / 0.2); stamp.scale.set(0.9 * (2 - sq), 0.39 * (2 - sq), 1); stamp.position.set(a.x, 2.15, a.z);
          bF.visible = u > 7.9 && u < 10.2; bF.position.set(a.x, 2.35, a.z);
          var fa = at(u < 5.4 ? dC0 : d);
          S.eye = new T.Vector3(fa.x - fa.tx * 3.4 + (-fa.tz) * 2.0, 2.3, fa.z - fa.tz * 3.4 + fa.tx * 2.0);
          S.at = new T.Vector3(fa.x + fa.tx * 0.3, 1.3, fa.z + fa.tz * 0.3);
        };
      } else if (ev === 'police') {
        var dCp = cellD[c], d3p = cellD[Math.max(0, c - 6)];
        var van = car(0, 0, 0xF2F4F8); van.scale.set(1.9, 2.3, 2.1);
        add(new T.BoxGeometry(0.64, 0.06, 1.17), toon(0x1F4FD8), 0, 0.27, 0, van);
        var gyro = [[-0.12, 0x1F6BFF], [0.12, 0xFF2B3A]].map(function (q) { return add(new T.BoxGeometry(0.16, 0.07, 0.1), toon(q[1], q[1], 0.3), q[0], 0.62, -0.05, van); });
        var glL = new T.PointLight(0x2B6BFF, 0, 4, 2); glL.position.set(0, 0.9, 0); van.add(glL);
        var polT = dynTex(256, 64, function (g, w, h) { g.fillStyle = '#1F4FD8'; g.fillRect(0, 0, w, h); g.fillStyle = '#FFFFFF'; g.font = 'bold 44px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('POLICE', w / 2, h / 2 + 2); });
        [-1, 1].forEach(function (sd) { var pl = new T.Mesh(new T.PlaneGeometry(0.8, 0.2), new T.MeshBasicMaterial({ map: polT })); pl.position.set(sd * 0.315, 0.4, 0); pl.rotation.y = sd * Math.PI / 2; pl.scale.set(1 / 1.9 * 1.9 * 0.7, 1 / 2.3 * 2.3 * 0.7, 1); van.add(pl); });
        var bCt = bubble('CONTRÔLE ! TES PAPIERS !', '#7FA8FF'), bR = bubble('MAIS J’AI RIEN FAIT, MOI !', '#8CF0B0'), bT = bubble('TOUJOURS MOI…', '#8CF0B0');
        S.L = 12;
        S.update = function (u, t, lp, mev, me) {
          mev('siren', 0.2); mev('stop', 2.0); mev('protest', 3.2); mev('board', 4.8); mev('drive', 5.4); for (var bk = 1; bk <= 6; bk++) mev('back' + bk, 6.3 + 1.8 * (bk - 1) / 5); mev('out', 8.6); mev('drop', 9.2); mev('leave', 10.2);
          var vd;
          if (u < 0.2) vd = dCp + 12; else if (u < 1.9) vd = dCp + 0.5 + 9 * Math.pow(1 - (u - 0.2) / 1.7, 3); else if (u < 5.4) vd = dCp + 0.5; else if (u < 8.4) vd = dCp + 0.5 - (dCp - d3p + 0.9) * E((u - 5.4) / 3.0); else if (u < 10.2) vd = d3p - 0.4; else vd = d3p - 0.4 - Math.pow(u - 10.2, 2) * 3;
          var vp = lane(vd, -1.25); van.visible = u > 0.15; van.position.set(vp.x, 0, vp.z); face(van, -vp.tx, -vp.tz);
          var bl = Math.sin(t * 14) > 0; gyro[0].material = bl ? toon(0x1F6BFF, 0x1F6BFF, 1) : toon(0x0A1A40); gyro[1].material = bl ? toon(0x501018) : toon(0xFF2B3A, 0xFF2B3A, 1); glL.color.setHex(bl ? 0x2B6BFF : 0xFF2B3A); glL.intensity = u > 0.2 ? 2.2 : 0;
          var pc = at(dCp), p3 = at(d3p), inside = u > 5.3 && u < 8.6;
          if (u < 4.8) me.position.set(pc.x + (u > 3.2 && u < 4.6 ? Math.sin(t * 30) * 0.03 : 0), 0.38 + (u > 3.2 && u < 4.6 ? Math.abs(Math.sin(t * 9)) * 0.15 : 0), pc.z);
          else if (u < 5.3) { var q = E((u - 4.8) / 0.5); me.position.set(pc.x + (vp.x - pc.x) * q, 0.38 + Math.sin(q * Math.PI) * 0.5, pc.z + (vp.z - pc.z) * q); }
          else if (u < 8.6) me.position.set(vp.x, 0.38, vp.z);
          else { var q3 = E((u - 8.6) / 0.4); me.position.set(vp.x + (p3.x - vp.x) * q3, 0.38 + Math.sin(q3 * Math.PI) * 0.4, vp.z + (p3.z - vp.z) * q3); }
          me.visible = !inside; me.scale.setScalar(u > 4.8 && u < 5.3 ? 1 - E((u - 4.8) / 0.5) * 0.7 : 1);
          var mid = new T.Vector3((vp.x + me.position.x) / 2, 2.4, (vp.z + me.position.z) / 2);
          bCt.visible = u > 2.0 && u < 3.3; bCt.position.copy(mid);
          bR.visible = u > 3.3 && u < 4.8; bR.position.set(pc.x, 2.3, pc.z);
          bT.visible = u > 9.4 && u < 11.6; bT.position.set((p3.x + S.at.x) / 2, 2.15, (p3.z + S.at.z) / 2);
          var head = me.position.clone(); head.y = 1.2; var gr = at(d3p + 0.45); fly(cans[0], head, new T.Vector3(gr.x, 0.15, gr.z), (u - 9.2) / 0.5, 0.5);
          if (u > 9.7) { cans[0].visible = true; cans[0].position.set(gr.x, 0.12, gr.z); cans[0].rotation.set(Math.PI / 2, 0, 0.6); }
          var fd = u < 5.4 ? dCp : u < 8.6 ? vd : d3p, fa = at(fd);
          var drv = u > 5.3 && u < 8.9, side = drv ? 1.3 : 0.5, far = drv ? 1.5 : 1.15;
          S.eye = new T.Vector3(fa.x - fa.tx * 4.6 * far + (-fa.tz) * 2.8 * far, 2.6 * far, fa.z - fa.tz * 4.6 * far + fa.tx * 2.8 * far);
          S.at = new T.Vector3(fa.x + fa.tx * 0.4 + fa.tz * side, 0.95, fa.z + fa.tz * 0.4 - fa.tx * side);
        };
      } else if (ev === 'youssef') {
        var yo = person({ body: 0x1B1D2E, skin: 0xA8714A, hair: 0x1A0E08, label: 'YOUSSEF', labelCol: '#3EE6E0' }), yPos = W3(1.5, 0.8); yo.scale.setScalar(1.3);
        add(new T.BoxGeometry(0.15, 0.36, 0.05), toon(0xF2EFE6), 0, 0.42, 0.19, yo); add(new T.BoxGeometry(0.055, 0.28, 0.03), toon(0xC8102E), 0, 0.44, 0.22, yo); var chain = add(new T.TorusGeometry(0.14, 0.016, 6, 20), toon(0xFFC93C), 0, 0.64, 0.06, yo); chain.rotation.x = 1.25;
        var yhd = yo.userData.mii.userData.head, lockM = toon(0x24160C), tipM = toon(0x6B4526), ringM2 = toon(0xFFC93C), locks = [];
        add(new T.SphereGeometry(0.27, 20, 14, 0, Math.PI * 2, 0, 1.35), lockM, 0, 0.0, -0.01, yhd).scale.set(0.98, 1.06, 0.98);
        [[0.35, 12, 0.62], [0.8, 17, 0.6], [1.2, 19, 0.52]].forEach(function (row, ri) {
          for (var li = 0; li < row[1]; li++) {
            var ph = (ri === 0 ? 0 : 0.42) * Math.PI + li / (row[1] - 1) * (ri === 0 ? 2 : 1.16) * Math.PI; if (ri === 0 && li === row[1] - 1) continue;
            var th = row[0], dir = new T.Vector3(Math.sin(th) * Math.sin(ph), Math.cos(th), Math.sin(th) * Math.cos(ph));
            if (dir.z > 0.55 && dir.y < 0.75) continue;
            var lg = new T.Group(); lg.position.copy(dir).multiplyScalar(0.255); lg.position.y *= 1.04; yhd.add(lg);
            var hang = new T.Vector3(dir.x * 0.75, -1, dir.z * 0.75 - (ri === 0 ? 0.45 : 0.1)).normalize();
            lg.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), hang);
            var L = row[2] + ((li * 37) % 7) * 0.015, nb = 7;
            for (var bi = 0; bi < nb; bi++) { var bead = add(new T.SphereGeometry(0.024, 6, 5), bi === nb - 1 ? tipM : lockM, 0, -L * (bi + 0.5) / nb, 0, lg); bead.scale.set(1, 2.2, 1); bead.castShadow = false; }
            if ((li + ri) % 5 === 2) add(new T.CylinderGeometry(0.028, 0.028, 0.035, 8), ringM2, 0, -L * 0.55, 0, lg);
            lg.userData.ph = li * 0.7 + ri; locks.push(lg);
          }
        });
        var pack = new T.Group(); add(new T.BoxGeometry(0.46, 0.3, 0.32), toon(0xE23B3B), 0, 0, 0, pack); add(new T.BoxGeometry(0.47, 0.06, 0.33), toon(0xF2EFE6), 0, 0.06, 0, pack); yo.add(pack); pack.position.set(0, 0.52, 0.3);
        var circM = new T.MeshBasicMaterial({ color: 0xB48CFF, transparent: true, depthWrite: false }), circ = new T.Mesh(new T.RingGeometry(0.55, 0.7, 40), circM); circ.rotation.x = -Math.PI / 2; scene.add(circ);
        var rays = [0, 1, 2, 3, 4, 5].map(function (i) { var r = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 2.2, 6), new T.MeshBasicMaterial({ color: 0xD9C4FF, transparent: true, opacity: 0.7 })); scene.add(r); r.userData.a = i / 6 * Math.PI * 2; return r; });
        var bY = bubble('ME VOILÀ MON BABY !', '#3EE6E0'), bI = bubble('ALLÔ DOUDOU !', '#3EE6E0');
        S.L = 10;
        S.update = function (u, t, lp, mev, me) {
          mev('invoke', 0.2); mev('appear', 1.4); mev('talk', 2.4); mev('gain', 6.4);
          var cOn = u > 0.2 && u < 2.6; circ.visible = cOn; circ.position.set(yPos.x, 0.05, yPos.z); circ.rotation.z = t * 2; circM.opacity = u < 2.0 ? 1 : 1 - (u - 2.0) / 0.6; circ.scale.setScalar(1 + Math.sin(t * 6) * 0.08);
          rays.forEach(function (r) { r.visible = u > 1.0 && u < 2.2; var a = r.userData.a + t; r.position.set(yPos.x + Math.cos(a) * 0.62, 1.1, yPos.z + Math.sin(a) * 0.62); });
          bI.visible = u > 0.2 && u < 1.4; bI.position.set((me.position.x + yPos.x) / 2, 2.2, (me.position.z + yPos.z) / 2);
          var y = u < 1.4 ? -2.2 : u < 2.2 ? -2.2 + 2.2 * E((u - 1.4) / 0.8) : u < 9 ? 0 : -2.2 * E((u - 9) / 0.7);
          yo.position.set(yPos.x, y, yPos.z); face(yo, S.eye.x - yPos.x, S.eye.z - yPos.z);
          locks.forEach(function (lg) { lg.rotation.x += 0; lg.children.forEach(function (b, bi) { b.position.x = Math.sin(t * 2.2 + lg.userData.ph) * 0.012 * bi; }); }); yo.rotation.y += u > 1.4 && u < 2.2 ? (1 - E((u - 1.4) / 0.8)) * 6 : 0;
          pack.visible = u < 6.2;
          yo.userData.arm.rotation.z = u > 2.4 && u < 6.2 ? -1.2 + Math.sin(t * 9) * 0.3 : u > 6.2 && u < 9 ? -2.6 + Math.sin(t * 7) * 0.5 : 0;
          bY.visible = u > 2.4 && u < 5.6; bY.position.set(yPos.x, 2.6, yPos.z); yo.userData.tag.visible = !bY.visible;
          var hand = new T.Vector3(yPos.x, 1.0, yPos.z), head = me.position.clone(); head.y = 1.35;
          for (var j = 0; j < 5; j++) { var s0 = 2.9 + j * 0.55; if (u > s0 + 0.7) mev('can' + j, s0 + 0.7); fly(cans[j], hand, head, (u - s0) / 0.7); }
          me.position.y = 0.38 + (u > 6.4 && u < 8.8 ? Math.abs(Math.sin(t * 6)) * 0.35 : 0);
          S.at = W3(0.9, 0.2, 1.2);
        };
      } else if (ev === 'baby') {
        var dCy = cellD[c], d3y = cellD[Math.max(0, c - 6)];
        var bb = person({ body: 0xFF5FA8, skin: 0xF6DCCB, hair: 0xF0D27A, long: true, lips: 0xD0163A, label: 'ALEXIA', labelCol: '#FF8CC4' }); bb.scale.setScalar(1.2);
        var rv = person({ body: 0x2A2D48, skin: 0x5A3A26, hair: 0x111111, label: 'UN AUTRE GARS', labelCol: '#FF8C96' }); rv.scale.setScalar(1.15);
        rv.remove(rv.userData.tag); // seule Alexia garde son nom
        var sco = new T.Group(); scene.add(sco);
        add(new T.BoxGeometry(0.34, 0.22, 1.0), toon(0xE23B3B), 0, 0.34, 0, sco); add(new T.BoxGeometry(0.3, 0.12, 0.5), toon(0x15172A), 0, 0.5, -0.15, sco); add(new T.CylinderGeometry(0.03, 0.03, 0.6, 6), toon(0x888888), 0, 0.68, 0.42, sco);
        [-0.42, 0.42].forEach(function (z) { var w = add(new T.CylinderGeometry(0.17, 0.17, 0.1, 14), toon(0x111111), 0, 0.17, z, sco); w.rotation.z = Math.PI / 2; });
        sco.scale.setScalar(1.3);
        var hearts = [0, 1, 2].map(function () { var sp = new T.Sprite(new T.SpriteMaterial({ map: dynTex(96, 96, function (g, w, h) { g.fillStyle = '#FF3E8A'; g.font = '80px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('♥', w / 2, h / 2 + 4); }), transparent: true, depthTest: false })); sp.scale.set(0.35, 0.35, 1); scene.add(sp); return sp; });
        var cloud = new T.Group(); [[-0.2, 0, 0.18], [0.05, 0.06, 0.22], [0.28, 0, 0.17]].forEach(function (q) { add(new T.SphereGeometry(q[2], 12, 10), toon(0x5A5D78), q[0], q[1], 0, cloud); }); scene.add(cloud);
        var drops = [0, 1, 2, 3, 4].map(function (i) { var d = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 0.16, 4), new T.MeshBasicMaterial({ color: 0x7FB8FF })); scene.add(d); d.userData.o = i; return d; });
        var bR = bubble('ELLE VIENT AVEC MOI !', '#FF8C96'), bM = bubble('MA BABY !!', '#3EE6E0'), bV = bubble('ELLE EST PARTIE AVEC UN AUTRE RENOI…', '#3EE6E0');
        S.L = 12;
        S.update = function (u, t, lp, mev, me) {
          mev('love', 0.2); mev('scoot', 1.4); mev('grab', 2.7); mev('flee', 3.6); mev('chase', 4.0); for (var bk = 1; bk <= 6; bk++) mev('back' + bk, 5.0 + 2.0 * (bk - 1) / 5); mev('drop', 7.6); mev('sad', 8.0);
          var bH = W3(0.3, 0.9); bb.visible = u < 3.0;
          var sd, run = u > 3.6;
          if (u < 1.4) sd = dCy + 10; else if (u < 2.5) sd = dCy + 0.6 + 8 * Math.pow(1 - (u - 1.4) / 1.1, 3); else if (u < 3.6) sd = dCy + 0.6; else sd = dCy + 0.6 - (u - 3.6) * 2.6;
          var sp = lane(sd, 1.0); sco.visible = u > 1.3 && sd > d3y - 6; sco.position.set(sp.x, 0, sp.z); face(sco, -sp.tx, -sp.tz);
          rv.visible = sco.visible; rv.position.set(sp.x, 0.42, sp.z); face(rv, -sp.tx, -sp.tz); rv.scale.setScalar(1.0);
          if (u < 2.7) { bb.position.set(bH.x, 0, bH.z); face(bb, S.eye.x - bH.x, S.eye.z - bH.z); }
          else if (u < 3.0) { var q = E((u - 2.7) / 0.3); bb.position.set(bH.x + (sp.x - bH.x) * q, Math.sin(q * Math.PI) * 0.4, bH.z + (sp.z - bH.z) * q); }
          var bb2 = u > 3.0 && sco.visible; if (bb2) { bb.visible = true; bb.position.set(sp.x - sp.tx * -0.45, 0.42, sp.z - sp.tz * -0.45); face(bb, -sp.tx, -sp.tz); }
          hearts.forEach(function (h, i) { var k = (t * 0.6 + i / 3) % 1; h.visible = u > 0.2 && u < 1.6; h.position.set((me.position.x + bH.x) / 2 + Math.sin(k * 6 + i) * 0.3, 1.5 + k, (me.position.z + bH.z) / 2); h.material.opacity = 1 - k; });
          bR.visible = u > 2.5 && u < 3.8; bR.position.set(sp.x, 2.3, sp.z);
          var d = u < 4.0 ? dCy : u < 7.3 ? dCy - (dCy - d3y) * ((u - 4.0) / 3.3) : d3y, a = at(d);
          var hop = u > 4.0 && u < 7.3 ? Math.abs(Math.sin((u - 4.0) / 3.3 * Math.PI * 3)) * 0.6 : 0;
          me.position.set(a.x, 0.38 + hop, a.z);
          bM.visible = u > 3.9 && u < 6.0; bM.position.set(a.x, 2.3, a.z);
          bV.visible = false;
          cloud.visible = u > 9.5; cloud.position.set(a.x, 1.95, a.z);
          drops.forEach(function (dd) { dd.visible = cloud.visible; var k = (t * 1.6 + dd.userData.o / 5) % 1; dd.position.set(a.x - 0.3 + dd.userData.o * 0.15, 1.85 - k * 0.6, a.z); });
          var head = me.position.clone(); head.y = 1.2; var gr = at(d3y + 0.45); fly(cans[0], head, new T.Vector3(gr.x, 0.15, gr.z), (u - 7.6) / 0.5, 0.5);
          if (u > 8.1) { cans[0].visible = true; cans[0].position.set(gr.x, 0.12, gr.z); cans[0].rotation.set(Math.PI / 2, 0, 0.6); }
          var fa = at(u < 4.0 ? dCy : d), far = u > 3.6 && u < 7.4 ? 1.3 : 1;
          S.eye = new T.Vector3(fa.x - fa.tx * 4.4 * far + (-fa.tz) * 2.6 * far, 2.5 * far, fa.z - fa.tz * 4.4 * far + fa.tx * 2.6 * far);
          S.at = new T.Vector3(fa.x + fa.tx * 0.3, 1.0, fa.z + fa.tz * 0.3);
        };
      } else if (ev === 'ronfle') {
        var opp = pawns.filter(function (q) { return !q.me; })[0];
        var dH = cellD[c], dO = cellD[Math.min(N - 1, c + 1)], oP = opp ? opp.base.clone() : at(dO);
        var zs = [0, 1, 2].map(function (i) { var sp = new T.Sprite(new T.SpriteMaterial({ map: dynTex(96, 96, function (g, w, h) { g.fillStyle = '#B9D8FF'; g.font = 'bold 76px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Z', w / 2, h / 2 + 4); }), transparent: true, depthTest: false })); scene.add(sp); return sp; });
        var waves = [0, 1, 2].map(function () { var m = new T.MeshBasicMaterial({ color: 0x9FE8FF, transparent: true, depthWrite: false, depthTest: false, side: T.DoubleSide, blending: T.AdditiveBlending }), r = new T.Mesh(new T.RingGeometry(0.7, 1.0, 48), m); r.rotation.x = -Math.PI / 2; scene.add(r); return r; });
        var bS = { position: new T.Vector3() }, bO = { position: new T.Vector3() }, bW = { position: new T.Vector3() };
        /* le lit de Julien */
        var bed = new T.Group(); scene.add(bed); var wood = toon(0x8A5A34), bedP = at(dH - 0.55);
        add(new T.BoxGeometry(0.8, 0.22, 1.75), wood, 0, 0.2, 0, bed);
        add(new T.BoxGeometry(0.84, 0.62, 0.08), wood, 0, 0.42, -0.9, bed); add(new T.BoxGeometry(0.84, 0.36, 0.08), wood, 0, 0.29, 0.9, bed);
        [[-0.37, -0.85], [0.37, -0.85], [-0.37, 0.85], [0.37, 0.85]].forEach(function (q) { add(new T.CylinderGeometry(0.04, 0.04, 0.1, 6), wood, q[0], 0.05, q[1], bed); });
        add(new T.BoxGeometry(0.74, 0.12, 1.68), toon(0xF2EFE6), 0, 0.37, 0, bed);
        add(new T.BoxGeometry(0.52, 0.12, 0.34), toon(0xFFFFFF), 0, 0.49, -0.42, bed);
        var duvetTex = dynTex(128, 256, function (g, w, h) { g.fillStyle = '#3B6FD8'; g.fillRect(0, 0, w, h); g.fillStyle = '#FFD36B'; for (var y = 10; y < h; y += 40) for (var x = 10; x < w; x += 40) { g.beginPath(); g.arc(x + ((y / 40) % 2) * 20, y, 5, 0, 6.3); g.fill(); } g.fillStyle = '#F2EFE6'; g.fillRect(0, 0, w, 18); });
        var duvet = add(new T.BoxGeometry(0.8, 0.36, 1.0), new T.MeshToonMaterial({ map: duvetTex, gradientMap: grad }), 0, 0.58, 0.38, bed);
        bed.position.set(bedP.x, 0.3, bedP.z); bed.rotation.y = Math.atan2(bedP.tx, bedP.tz); bed.visible = false;
        S.L = 10;
        S.eye = W3((dO - dH) * 0.5, -5.6, 4.0); S.at = W3((dO - dH) * 0.5, 0, 0.9);
        S.update = function (u, t, lp, mev, me) {
          mev('sleep', 0.2); mev('mouth', 1.9); mev('wave0', 2.4); mev('wave1', 3.0); mev('wave2', 3.6); for (var j = 0; j < 5; j++) mev('can' + j, 3.8 + j * 0.35 + 0.6); mev('wake', 6.6); mev('gain', 7.2);
          var asleep = u > 0.7 && u < 6.6, mm = me.userData.mii;
          var bk = u < 0.2 ? 0 : u < 0.7 ? E((u - 0.2) / 0.5) : u < 6.8 ? 1 : 1 - E((u - 6.8) / 0.5); bed.visible = bk > 0.01; bed.scale.set(1, Math.max(0.01, bk), 1);
          duvet.scale.y = 1 + (asleep ? Math.sin(t * 3) * 0.05 : 0);
          me.rotation.order = 'YXZ'; mm.userData.auto = !asleep; if (me.userData.disc) me.userData.disc.visible = !asleep;
          if (asleep) {
            mm.rotation.set(0, 0, 0); me.rotation.set(-Math.PI / 2, bed.rotation.y, 0); me.scale.setScalar(1);
            var fw = new T.Vector3(bedP.tx, 0, bedP.tz); me.position.set(bedP.x + fw.x * 0.85, 0.95, bedP.z + fw.z * 0.85);
            mm.userData.head.rotation.set(0, 0, Math.sin(t * 1.6) * 0.15);
          } else {
            me.rotation.set(0, 0, 0); me.scale.setScalar(1);
            var cH = at(dH); me.position.set(cH.x, 0.38 + (u > 6.6 && u < 7.0 ? Math.sin((u - 6.6) / 0.4 * Math.PI) * 0.5 : u > 7.2 && u < 9 ? Math.abs(Math.sin(t * 6)) * 0.3 : 0), cH.z);
          }
          zs.forEach(function (z, i) { var k = (t * 0.45 + i / 3) % 1; z.visible = asleep; z.position.set(bedP.x - bedP.tx * 0.25 + k * 0.4, 1.4 + k * 1.1, bedP.z - bedP.tz * 0.25); z.scale.setScalar(0.25 + k * 0.3); z.material.opacity = 1 - k; });
          bS.visible = u > 1.9 && u < 4.2; bS.position.set(me.position.x, 2.35, me.position.z);
          waves.forEach(function (w, i) { var s0 = 2.4 + i * 0.6, k = (u - s0) / 1.4; w.visible = k > 0 && k < 1; w.position.set(me.position.x, 0.5, me.position.z); w.scale.setScalar(0.4 + k * 4.5); w.material.opacity = 0.9 * (1 - k); });
          if (opp) { var hit = u > 2.8 && u < 5.8; opp.g.position.x = oP.x + (hit ? Math.sin(t * 45) * 0.07 : 0); opp.g.rotation.z = hit ? Math.sin(t * 30) * 0.15 : 0; bO.visible = u > 4.0 && u < 6.0; bO.position.set(oP.x, 2.2, oP.z); } else bO.visible = false;
          bW.visible = u > 6.7 && u < 9.5; bW.position.set(me.position.x, 2.3, me.position.z);
          var from = new T.Vector3(oP.x, 1.0, oP.z), to = me.position.clone(); to.y = 1.1;
          for (var j2 = 0; j2 < 5; j2++) fly(cans[j2], from, to, (u - (3.8 + j2 * 0.35)) / 0.6, 0.9);
        };
      } else if (ev === 'pool') {
        var dCp = cellD[c], d3p = cellD[Math.max(0, c - 6)], pl = lane(d3p, 1.05);
        var pool = new T.Group(); scene.add(pool); pool.position.set(pl.x, 0, pl.z);
        add(new T.CylinderGeometry(0.42, 0.42, 0.22, 28), toon(0xF2F4F8), 0, 0.11, 0, pool);
        var wM = new T.MeshBasicMaterial({ color: 0x3FC8FF }), wat = add(new T.CylinderGeometry(0.36, 0.36, 0.02, 28), wM, 0, 0.215, 0, pool);
        var duck = new T.Group(); add(new T.SphereGeometry(0.07, 10, 8), toon(0xFFD23F), 0, 0, 0, duck); add(new T.SphereGeometry(0.045, 10, 8), toon(0xFFD23F), 0.05, 0.06, 0, duck); add(new T.ConeGeometry(0.02, 0.05, 6), toon(0xFF8A1F), 0.1, 0.06, 0, duck).rotation.z = -Math.PI / 2; pool.add(duck);
        var sign = new T.Sprite(new T.SpriteMaterial({ map: dynTex(256, 96, function (g, w, h) { g.fillStyle = '#FF5FA8'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('POOL PARTY', w / 2, h / 2 + 2); }), transparent: true })); sign.scale.set(0.9, 0.34, 1); sign.position.set(0, 0.85, 0); pool.add(sign);
        var drops = [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { var d = new T.Mesh(new T.SphereGeometry(0.04, 6, 5), new T.MeshBasicMaterial({ color: 0x9FE4FF })); scene.add(d); d.userData.a = i / 8 * Math.PI * 2; return d; });
        /* Julien se transforme en canard */
        var bd = new T.Group(), yel = toon(0xFFD23F), yel2 = toon(0xF2B81F), org = toon(0xFF8A1F);
        add(new T.SphereGeometry(0.4, 16, 12), yel, 0, 0.35, 0, bd).scale.set(1, 0.75, 1.25);
        add(new T.SphereGeometry(0.24, 16, 12), yel, 0, 0.8, 0.3, bd);
        add(new T.SphereGeometry(0.12, 12, 8), org, 0, 0.75, 0.56, bd).scale.set(1.3, 0.45, 1.6);
        [-1, 1].forEach(function (sd) { add(new T.SphereGeometry(0.045, 8, 6), toon(0x111116), sd * 0.12, 0.88, 0.48, bd); });
        var wings = [-1, 1].map(function (sd) { var w = new T.Group(); w.position.set(sd * 0.36, 0.45, 0); bd.add(w); add(new T.SphereGeometry(0.2, 10, 8), yel2, 0, -0.05, -0.05, w).scale.set(0.35, 0.8, 1.3); return w; });
        add(new T.ConeGeometry(0.12, 0.3, 8), yel, 0, 0.5, -0.55, bd).rotation.x = -2.2;
        add(new T.TorusGeometry(0.17, 0.045, 8, 20), toon(0x4DA3FF), 0, 0.6, 0.22, bd).rotation.x = Math.PI / 2 - 0.3;
        bd.visible = false; var bdOn = false;
        var bG = { position: new T.Vector3() }, bT = { position: new T.Vector3() };
        S.L = 11;
        S.update = function (u, t, lp, mev, me) {
          mev('buzz', 0.3); mev('duck', 1.9); mev('go', 2.0); mev('run', 2.4); for (var bk = 1; bk <= 6; bk++) mev('back' + bk, 3.3 + 1.8 * (bk - 1) / 5); mev('jump', 5.5); mev('splash', 6.1); mev('drop', 6.8); mev('tiny', 7.2);
          var d = u < 2.4 ? dCp : u < 5.1 ? dCp - (dCp - d3p) * ((u - 2.4) / 2.7) : d3p, a = at(d), hop = u > 2.4 && u < 5.1 ? Math.abs(Math.sin((u - 2.4) / 2.7 * Math.PI * 3)) * 0.6 : 0;
          var x = a.x, z = a.z, y = 0.38 + hop;
          if (u > 5.5) { var q = Math.min(1, (u - 5.5) / 0.6); x = a.x + (pl.x - a.x) * q; z = a.z + (pl.z - a.z) * q; y = u < 6.1 ? 0.38 + Math.sin(q * Math.PI) * 1.1 + (0.12 - 0.38) * q : 0.12 + Math.sin(t * 3) * 0.02; }
          me.position.set(x, y, z); me.scale.setScalar(1);
          me.rotation.z = u > 1.0 && u < 2.0 ? Math.sin(t * 40) * 0.08 : 0;
          var hd0 = me.userData.mii;
          if (!bdOn && hd0) { var bb = new T.Box3().setFromObject(hd0), hh = Math.max(0.2, bb.max.y - bb.min.y); bd.scale.setScalar(hh * 0.52 / me.scale.y); me.add(bd); bdOn = true; }
          var tk = Math.max(0, Math.min(1, (u - 1.9) / 0.35));
          if (hd0) { hd0.visible = tk < 1; if (!hd0.userData.s0) hd0.userData.s0 = hd0.scale.x; hd0.scale.setScalar(hd0.userData.s0 * Math.max(0.001, 1 - tk)); }
          bd.visible = tk > 0; if (bdOn) { var b0 = bd.userData.s0 || (bd.userData.s0 = bd.scale.x), el = tk < 1 ? tk * (1 + Math.sin(tk * Math.PI) * 0.4) : 1; bd.scale.setScalar(b0 * Math.max(0.001, el)); }
          wings.forEach(function (w, i) { w.rotation.z = (i ? -1 : 1) * (u > 2.4 && u < 6.1 ? 0.4 + Math.sin(t * 22) * 0.5 : u >= 6.1 ? 0.15 + Math.sin(t * 4) * 0.1 : 0.1); });
          if (u > 2.4 && u < 5.1) bd.rotation.z = Math.sin(t * 16) * 0.12; else bd.rotation.z = 0;
          duck.position.set(Math.cos(t * 0.8) * 0.22, 0.25, Math.sin(t * 0.8) * 0.22);
          drops.forEach(function (dr) { var k = (u - 6.1) / 0.8; dr.visible = k > 0 && k < 1; dr.position.set(pl.x + Math.cos(dr.userData.a) * 0.6 * k, 0.3 + Math.sin(k * Math.PI) * 0.8, pl.z + Math.sin(dr.userData.a) * 0.6 * k); });
          bG.visible = u > 2.0 && u < 4.4; bG.position.set(x, 2.3, z);
          bT.visible = u > 7.2 && u < 10.5; bT.position.set(pl.x, 1.95, pl.z);
          var head = me.position.clone(); head.y += 0.8; fly(cans[0], head, new T.Vector3(pl.x + 0.15, 0.24, pl.z), (u - 6.8) / 0.45, 0.4);
          if (u > 7.25) { cans[0].visible = true; cans[0].position.set(pl.x + 0.15, 0.24 + Math.sin(t * 3) * 0.02, pl.z); cans[0].rotation.set(Math.PI / 2, 0, t * 0.5); }
          var fa = at(u < 2.4 ? dCp : d), far = u > 2.4 && u < 5.3 ? 1.3 : u > 5.3 ? 1.2 : 1;
          S.eye = new T.Vector3(fa.x - fa.tx * 4.4 * far + (-fa.tz) * 2.6 * far, 2.5 * far, fa.z - fa.tz * 4.4 * far + fa.tx * 2.6 * far);
          S.at = new T.Vector3(fa.x + fa.tx * 0.3 + (u > 5.3 ? (pl.x - fa.x) * 0.5 : 0), 0.8, fa.z + fa.tz * 0.3 + (u > 5.3 ? (pl.z - fa.z) * 0.5 : 0));
        };
      } else if (ev === 'boubou') {
        var bTex = dynTex(256, 256, function (g, w, h) { g.fillStyle = '#2C3E9E'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(150,170,255,0.35)'; g.lineWidth = 3; for (var y = 0; y < h; y += 32) for (var x = 0; x < w; x += 32) { g.beginPath(); g.arc(x + 16, y + 16, 9, 0, 6.3); g.stroke(); } g.fillStyle = '#E8C66A'; g.fillRect(0, h - 22, w, 8); g.fillRect(0, h - 10, w, 3); });
        var embTex = dynTex(128, 160, function (g, w, h) { g.strokeStyle = '#E8C66A'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(14, 0); g.lineTo(w / 2, 70); g.lineTo(w - 14, 0); g.stroke(); for (var k = 0; k < 6; k++) { g.beginPath(); g.arc(w / 2, 86 + k * 12, 10 - k, 0, 6.3); g.stroke(); } g.beginPath(); g.moveTo(30, 20); g.quadraticCurveTo(w / 2, 110, w - 30, 20); g.stroke(); });
        var boubou = null, gm = person({ body: 0x7B2FBE, skin: 0xF2D3B8, label: ' ' }), gPos = W3(1.5, 0.8); gm.scale.setScalar(1.25); gm.remove(gm.userData.tag);
        var wrapM = new T.MeshToonMaterial({ map: dynTex(128, 128, function (g, w, h) { g.fillStyle = '#FF8A1F'; g.fillRect(0, 0, w, h); g.fillStyle = '#FFE14D'; for (var i = 0; i < 6; i++) g.fillRect(0, i * 22 + 6, w, 8); }), gradientMap: grad });
        var wrap = add(new T.SphereGeometry(0.235, 16, 12, 0, 6.3, 0, 1.45), wrapM, 0, 0.87, -0.02, gm); wrap.rotation.x = -0.3; wrap.scale.set(1, 1.3, 1); var knot = add(new T.SphereGeometry(0.12, 10, 8), wrapM, 0, 1.16, -0.06, gm); knot.scale.set(1.6, 0.8, 1);
        var crate = new T.Group(); add(new T.BoxGeometry(0.42, 0.26, 0.3), toon(0xF2EFE6), 0, 0, 0, crate); add(new T.BoxGeometry(0.43, 0.07, 0.31), toon(0x1E8E5A), 0, 0.05, 0, crate); gm.add(crate); crate.position.set(0, 0.5, 0.28);
        var sparks = [0, 1, 2, 3, 4, 5].map(function (i) { var sp = new T.Mesh(new T.OctahedronGeometry(0.06), new T.MeshBasicMaterial({ color: 0xFFE14D })); scene.add(sp); sp.userData.a = i / 6 * Math.PI * 2; return sp; });
        var b1 = bubble('MON BOUBOU MAGIQUE !', '#A8ABC4'), b2 = bubble('NA NGA DEF, MON PETIT ? MAMIE EST LÀ !', '#FF8A1F'), b3 = bubble('TIENS, NAANAL SAMA DOOM, C’EST MAMIE QUI RÉGALE !', '#FF8A1F'), b4 = bubble('JËRËJËF, MAMIE !', '#A8ABC4');
        S.L = 11;
        S.update = function (u, t, lp, mev, me) {
          var om = me.userData.mii;
          if (!boubou) {
            boubou = new T.Group(); om.add(boubou);
            var rM = new T.MeshToonMaterial({ map: bTex, gradientMap: grad, side: T.DoubleSide }), gM = toon(0xE8C66A, 0x806000, 0.25);
            var robe = add(new T.CylinderGeometry(0.2, 0.31, 0.74, 24, 1, true), rM, 0, 0.42, 0, boubou); robe.scale.z = 0.8;
            add(new T.SphereGeometry(0.205, 20, 10, 0, Math.PI * 2, 0, 1.3), rM, 0, 0.72, 0, boubou).scale.set(1.12, 0.45, 0.82);
            [-1, 1].forEach(function (s2) {
              var sl = add(new T.CylinderGeometry(0.06, 0.2, 0.42, 16, 1, true), rM, s2 * 0.3, 0.6, 0, boubou); sl.rotation.z = s2 * 1.05; sl.scale.z = 0.55;
            });
            var emb = new T.Mesh(new T.PlaneGeometry(0.2, 0.25), new T.MeshToonMaterial({ map: embTex, transparent: true, gradientMap: grad })); emb.position.set(0, 0.62, 0.137); boubou.add(emb);
            add(new T.TorusGeometry(0.06, 0.012, 6, 18), gM, 0, 0.775, 0.02, boubou).rotation.x = Math.PI / 2;
            var kufi = add(new T.CylinderGeometry(0.2, 0.21, 0.13, 20), rM, 0, 1.22, -0.01, boubou); add(new T.TorusGeometry(0.205, 0.014, 6, 24), gM, 0, 1.16, -0.01, boubou).rotation.x = Math.PI / 2;
          }
          mev('robe', 0.4); mev('mamie', 2.0); mev('talk', 2.9); mev('talk2', 4.2); for (var j = 0; j < 5; j++) mev('can' + j, 4.4 + j * 0.5 + 0.7); mev('merci', 7.6); mev('gain', 7.8);
          var k = Math.max(0, Math.min(1, (u - 0.4) / 0.9)), ke = E(k); boubou.visible = u > 0.4;
          boubou.position.y = (1 - ke) * 1.6; boubou.scale.set(0.7 + 0.3 * ke, 1, 0.7 + 0.3 * ke); boubou.rotation.y = (1 - ke) * 3;
          var spread = u > 0.6 ? Math.min(1, (u - 0.6) / 0.6) : 0; om.userData.arm.rotation.z = -0.1 - spread * 0.95; om.userData.armL.rotation.z = 0.1 + spread * 0.95;
          sparks.forEach(function (sp) { sp.visible = u > 0.4 && u < 1.6; var a = sp.userData.a + t * 3; sp.position.set(me.position.x + Math.cos(a) * 0.6, 0.6 + (u - 0.4) * 0.8, me.position.z + Math.sin(a) * 0.6); sp.rotation.y = t * 4; });
          b1.visible = u > 0.5 && u < 2.0; b1.position.set(me.position.x, 2.3, me.position.z);
          var y = u < 2.0 ? -2.2 : u < 2.8 ? -2.2 + 2.2 * E((u - 2.0) / 0.8) : u < 9.6 ? 0 : -2.2 * E((u - 9.6) / 0.7);
          gm.position.set(gPos.x, y, gPos.z); face(gm, S.eye.x - gPos.x, S.eye.z - gPos.z);
          crate.visible = u < 6.8;
          gm.userData.arm.rotation.z = u > 2.9 && u < 4.4 ? -0.9 + Math.sin(t * 6) * 0.4 : u > 4.4 && u < 7.4 ? -2.4 + Math.sin(t * 7) * 0.4 : 0;
          b2.visible = u > 2.9 && u < 4.2; b2.position.set(gPos.x, 2.5, gPos.z);
          b3.visible = u > 4.2 && u < 7.4; b3.position.set(gPos.x, 2.5, gPos.z);
          b4.visible = u > 7.6 && u < 10.2; b4.position.set(me.position.x, 2.3, me.position.z);
          var hand = new T.Vector3(gPos.x, 0.9, gPos.z), head = me.position.clone(); head.y = 1.3;
          for (var j2 = 0; j2 < 5; j2++) fly(cans[j2], hand, head, (u - (4.4 + j2 * 0.5)) / 0.7);
          me.position.y = 0.38 + (u > 7.8 && u < 9.6 ? Math.abs(Math.sin(t * 6)) * 0.3 : 0);
          S.at = W3(0.9, 0.2, 1.2);
        };
      } else if (ev === 'tentatrices') {
        /* Ruben veut faire un bisou sur le front d'Oscar : Oscar recule de 6 cases, Ruben le rattrape */
        var dCt = cellD[c], d3t = cellD[Math.max(0, c - 6)];
        var rub = person({ body: 0xE0457B, skin: 0xE8B894, hair: 0x1A120C, hs: 'short', beard: 'stubble', mouth: 'grin', label: 'RUBEN', labelCol: '#FF8CC4' }); rub.scale.setScalar(1.05);
        var kiss = new T.Sprite(new T.SpriteMaterial({ map: dynTex(96, 96, function (g, w, h) { g.font = '72px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('\uD83D\uDC8B', w / 2, h / 2 + 4); }), transparent: true, depthTest: false })); kiss.scale.set(0.34, 0.34, 1); kiss.renderOrder = 9; scene.add(kiss);
        var hearts = [0, 1, 2].map(function () { var sp = new T.Sprite(new T.SpriteMaterial({ map: dynTex(96, 96, function (g, w, h) { g.fillStyle = '#FF3E8A'; g.font = '80px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('\u2665', w / 2, h / 2 + 4); }), transparent: true, depthTest: false })); sp.scale.set(0.22, 0.22, 1); scene.add(sp); return sp; });
        var bA = bubble('OSCAR ! UN BISOU SUR LE FRONT !', '#FF8CC4'), bC = bubble('NON RUBEN, LAISSE-MOI !', '#A8ABC4'), bK = bubble('SMACK !', '#FF8CC4'), bF = bubble('…', '#A8ABC4');
        S.L = 11;
        S.update = function (u, t, lp, mev, me) {
          mev('ruben', 0.3); mev('pucker', 1.4); mev('nope', 2.6); mev('run', 3.4); for (var bk = 1; bk <= 6; bk++) mev('back' + bk, 4.3 + 1.8 * (bk - 1) / 5); mev('smack', 6.9); mev('drop', 7.3); mev('safe', 7.8);
          var d = u < 3.4 ? dCt : u < 6.1 ? dCt - (dCt - d3t) * ((u - 3.4) / 2.7) : d3t, a = at(d), hop = u > 3.4 && u < 6.1 ? Math.abs(Math.sin((u - 3.4) / 2.7 * Math.PI * 3)) * 0.6 : 0;
          me.position.set(a.x, 0.38 + hop, a.z);
          me.rotation.z = u > 2.6 && u < 3.4 ? Math.sin(t * 40) * 0.08 : u > 7.0 && u < 7.8 ? Math.sin(t * 30) * 0.05 : 0;
          /* Ruben arrive, colle Oscar puis le poursuit et le rattrape */
          var rd;
          if (u < 2.6) rd = dCt + 0.6 + Math.max(0, 1 - u / 2.4) * 3.2;
          else if (u < 3.6) rd = dCt + 0.6;
          else if (u < 6.3) rd = d + 0.95;
          else rd = d3t + 0.95 - Math.min(1, (u - 6.3) / 0.5) * 0.6;
          var rb = lane(rd, 0.05), walk = u < 2.4 || (u > 3.6 && u < 6.8);
          rub.position.set(rb.x, walk ? Math.abs(Math.sin(t * 9)) * 0.12 : 0, rb.z); face(rub, a.x - rb.x, a.z - rb.z);
          rub.userData.arm.rotation.z = walk ? Math.sin(t * 9) * 0.5 - 0.3 : (u > 1.4 && u < 3.4) || (u > 6.6 && u < 7.4) ? -2.2 : -0.3;
          var rh = rub.userData.mii.userData.head; rh.rotation.x = u > 6.7 && u < 7.4 ? 0.35 : 0;
          hearts.forEach(function (h, i) { var on = (u > 1.0 && u < 3.4) || (u > 6.3 && u < 7.6); h.visible = on; var k = (t * 0.8 + i / 3) % 1; h.position.set(rb.x + Math.sin(t * 2 + i * 2) * 0.25, 1.4 + k * 0.9, rb.z); h.material.opacity = 1 - k; });
          kiss.visible = u > 6.9 && u < 10.5; kiss.position.set(a.x, 1.38, a.z); kiss.scale.setScalar(u < 7.2 ? 0.34 + Math.sin((u - 6.9) / 0.3 * Math.PI) * 0.2 : 0.34);
          bA.visible = u > 1.3 && u < 3.0; bA.position.set(rb.x, 2.25, rb.z);
          bC.visible = u > 2.6 && u < 4.6; bC.position.set(a.x + a.tz * 0.8, 2.2, a.z - a.tx * 0.8);
          bK.visible = u > 6.9 && u < 7.9; bK.position.set(rb.x, 2.25, rb.z);
          bF.visible = u > 7.9 && u < 10.5; bF.position.set(a.x, 2.3, a.z);
          var hd = me.position.clone(); hd.y = 1.2; var gr = at(d3t + 0.45); fly(cans[0], hd, new T.Vector3(gr.x, 0.15, gr.z), (u - 7.3) / 0.5, 0.5);
          if (u > 7.8) { cans[0].visible = true; cans[0].position.set(gr.x, 0.12, gr.z); cans[0].rotation.set(Math.PI / 2, 0, 0.6); }
          var fa = at(u < 3.4 ? dCt : d), far = u > 3.4 && u < 6.3 ? 1.35 : 1.15;
          S.eye = new T.Vector3(fa.x - fa.tx * 4.4 * far + (-fa.tz) * 2.6 * far, 2.6 * far, fa.z - fa.tz * 4.4 * far + fa.tx * 2.6 * far);
          S.at = new T.Vector3(fa.x + fa.tx * 0.3, 0.95, fa.z + fa.tz * 0.3);
        };
      } else {
        var taxi = car(0, 0, 0xF5C518); taxi.scale.setScalar(1.75);
        var sg = new T.Mesh(new T.BoxGeometry(0.26, 0.09, 0.12), new T.MeshToonMaterial({ gradientMap: grad, map: ctex(128, 48, function (g, w, h) { g.fillStyle = '#FFF4C0'; g.fillRect(0, 0, w, h); g.fillStyle = '#07080F'; g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TAXI', w / 2, h / 2 + 2); }), emissive: 0xFFE070, emissiveIntensity: 0.8 })); sg.position.set(0, 0.63, -0.05); taxi.add(sg);
        var af = person({ body: 0xFF5FA8, skin: 0xF2C9A8, hair: 0xF7E08A, long: true, lips: 0xD0163A, label: 'AFIDA TURNER', labelCol: '#FF8CC4' });
        var phone = new T.Sprite(new T.SpriteMaterial({ map: dynTex(256, 256, function (g, w, h) { g.fillStyle = '#FF3E8A'; rr(g, 40, 14, 176, 228, 34); g.fill(); g.fillStyle = '#15172A'; rr(g, 58, 44, 140, 150, 14); g.fill(); g.fillStyle = '#FF8CC4'; g.font = '30px Bungee, Impact, sans-serif'; g.textAlign = 'center'; g.fillText('AFIDA', w / 2, 112); g.fillStyle = '#7BE36B'; g.beginPath(); g.arc(w / 2, 152, 22, 0, 6.3); g.fill(); g.fillStyle = '#F2EFE6'; g.fillText('\u260E', w / 2, 164); }), transparent: true, depthTest: false }));
        phone.scale.set(1.1, 1.1, 1); phone.renderOrder = 9; scene.add(phone);
        var bA = bubble('RAPH ! COMMANDE-MOI UN TAXI !', '#FF8CC4'), bP = bubble('MERCI MON CHOU, TU PAIES ?', '#FF8CC4');
        var c3 = Math.max(0, c - 6), dC = cellD[c], d3 = cellD[c3];
        S.L = 12.5;
        S.update = function (u, t, lp, mev, me) {
          mev('ring', 0.1); mev('ask', 1.0); mev('afida', 2.2); mev('taxi', 2.4); mev('board', 4.0); mev('drive', 4.4); for (var bk = 1; bk <= 6; bk++) mev('back' + bk, 5.4 + 1.9 * (bk - 1) / 5); mev('out', 7.8); mev('leave', 10.6);
          phone.visible = u < 1.0; phone.position.set(P.x + Math.sin(t * 45) * 0.04, 2.45, P.z);
          bA.visible = u > 1.0 && u < 2.6; bA.position.set(P.x, 2.5, P.z);
          var td, tdir = -1;
          if (u < 2.4) td = dC + 12; else if (u < 3.6) td = dC + 0.4 + 9 * Math.pow(1 - (u - 2.4) / 1.2, 3); else if (u < 4.4) td = dC + 0.4; else if (u < 7.6) td = dC + 0.4 - (dC - d3 + 0.4 + 0.4) * E((u - 4.4) / 3.2); else if (u < 10.6) td = d3 - 0.4; else td = d3 - 0.4 - Math.pow(u - 10.6, 2) * 3;
          var lp2 = lane(td, -1.2); taxi.visible = u > 2.3; taxi.position.set(lp2.x, 0, lp2.z); face(taxi, -lp2.tx, -lp2.tz);
          var afHome = W3(1.5, 0.8); af.scale.setScalar(1.3);
          var inside = u > 4.3 && u < 7.8;
          var y = u < 2.2 ? -1.8 : u < 2.8 ? -1.8 + 1.8 * E((u - 2.2) / 0.6) : 0;
          if (u < 3.8) { af.position.set(afHome.x, y, afHome.z); af.scale.setScalar(1.3); }
          else if (u < 4.3) { var q = E((u - 3.8) / 0.5); af.position.set(afHome.x + (lp2.x - afHome.x) * q, Math.sin(q * Math.PI) * 0.5, afHome.z + (lp2.z - afHome.z) * q); af.scale.setScalar(1.3 * (1 - q * 0.8)); }
          af.visible = u < 4.3; face(af, S.eye.x - af.position.x, S.eye.z - af.position.z);
          af.userData.arm.rotation.z = u > 2.8 && u < 3.8 ? -2.4 + Math.sin(t * 8) * 0.5 : 0;
          var pc = at(dC), p3 = at(d3);
          if (u < 3.8) me.position.set(pc.x, 0.38, pc.z);
          else if (u < 4.3) { var q2 = E((u - 3.8) / 0.5); me.position.set(pc.x + (lp2.x - pc.x) * q2, 0.38 + Math.sin(q2 * Math.PI) * 0.5, pc.z + (lp2.z - pc.z) * q2); }
          else if (u < 7.8) me.position.set(lp2.x, 0.38, lp2.z);
          else { var q3 = E((u - 7.8) / 0.4); me.position.set(lp2.x + (p3.x - lp2.x) * q3, 0.38 + Math.sin(q3 * Math.PI) * 0.4, lp2.z + (p3.z - lp2.z) * q3); }
          me.visible = !inside; me.scale.setScalar(u > 3.8 && u < 4.3 ? 1 - E((u - 3.8) / 0.5) * 0.7 : 1);
          bP.visible = u > 8.0 && u < 10.4; bP.position.set(lp2.x * 0.4 + p3.x * 0.6, 2.45, lp2.z * 0.4 + p3.z * 0.6);
          var head = me.position.clone(), win3 = new T.Vector3(lp2.x, 0.9, lp2.z); head.y = 1.35;
          for (var j = 0; j < 4; j++) { var s0 = 8.3 + j * 0.4; if (u > s0 + 0.6) mev('pay' + j, s0 + 0.6); fly(cans[j], head, win3, (u - s0) / 0.6, 0.8); }
          var fd = u < 4.4 ? dC : u < 7.8 ? td : d3, fa = at(fd);
          S.eye = new T.Vector3(fa.x - fa.tx * 4.4 + (-fa.tz) * 2.7, 2.5, fa.z - fa.tz * 4.4 + fa.tx * 2.7);
          S.at = new T.Vector3(fa.x + fa.tx * 0.4 + fa.tz * 0.5, 0.9, fa.z + fa.tz * 0.4 - fa.tx * 0.5);
        };
      }
      return S;
    })();

    /* caméra + animation */
    var from = opt.from != null ? opt.from : 15, stepsList = [].concat(opt.steps || 4), steps = stepsList[0], mover = pawns.filter(function (p) { return p.me; })[0];
    var camPos = new T.Vector3(), camLook = new T.Vector3(), t0 = performance.now(), first = true;
    function trackPoint(d) { var a = at(Math.max(0, Math.min(total, d))); return a; }
    function frame(now) {
      if (!alive) return;
      var t = (now - t0) / 1000, fdt = Math.min(0.1, (now - (frame.lt || now)) / 1000); frame.lt = now;
      tower.userData.spark.material.opacity = 0.55 + 0.45 * Math.abs(Math.sin(t * 7.3));
      tower.userData.beacon.scale.setScalar(1 + 0.3 * Math.sin(t * 4));
      water.emissiveIntensity = 0.9 + 0.15 * Math.sin(t * 1.3);
      var bp = seineAt(boat.userData.len * 0.42 + ((t * 0.9) % (boat.userData.len * 0.3)));
      boat.position.set(bp[0], 0.02, bp[1]); boat.rotation.y = -bp[2];
      cellObjs.forEach(function (c, i) { c.ring.material.opacity = 0.22 + 0.1 * Math.sin(t * 2 + i * 0.6); });
      pawns.forEach(function (p, i) {
        if (p.me && street) return;
        p.g.position.y = p.base.y + (p.me ? Math.abs(Math.sin(t * 3.2)) * 0.28 : Math.abs(Math.sin(t * 1.4 + i)) * 0.03);
      });
      if (mover) { if (mover.ring) mover.ring.rotation.z = t; if (mover.arrow) { mover.arrow.position.y = 1.75 + Math.sin(t * 4) * 0.08; mover.arrow.rotation.y = t * 2; } }
      miiTick(fdt);
      flick.forEach(function (m) { m.material.opacity = (Math.sin(t * 23) > 0.6 || Math.sin(t * 3.1) > 0.92) ? 0.25 : 1; });
      if (islandMode) {
        var C = isle.c, sa = seine[3], sb = seine[4], base = Math.atan2(sa[0] - sb[0], sa[1] - sb[1]), ang = base + Math.sin(t * 0.18) * 0.32, R = 9.5;
        cam.position.set(C.x + Math.sin(ang) * R, 3.6 + Math.sin(t * 0.5) * 0.25, C.z + Math.cos(ang) * R); cam.lookAt(C.x, 1.3, C.z);
        if (fin) { var fa = fin.bs + Math.sin(t * 0.2) * 0.12; cam.position.set(C.x + Math.sin(fa) * 6.9, 2.9 + Math.sin(t * 0.5) * 0.1, C.z + Math.cos(fa) * 6.9); cam.lookAt(C.x + Math.sin(fin.bs) * 0.7, 1.62, C.z + Math.cos(fin.bs) * 0.7); fin.tick(t); }
        if (mover) mover.g.position.y = 0.38 + Math.abs(Math.sin(t * 3.2)) * 0.45;
        isle.bulbs.forEach(function (b, i) { b.visible = Math.sin(t * 6 + i) > -0.3; });
        fw.forEach(function (f, i) {
          var age = (t - f.t0) % 2.75; if (age < 0) { f.pt.visible = false; return; }
          if (!f.c || age < f.last) { f.c = [C.x + (Math.random() - 0.5) * 7, 3.4 + Math.random() * 1.6, C.z + (Math.random() - 0.5) * 3 - 1.5]; if (opt.onBoom && age < f.last) opt.onBoom(i); }
          f.last = age; f.pt.visible = true;
          var sp = 2.4 * (1 - Math.exp(-age * 2.2)); for (var j = 0; j < 60; j++) { f.pos[j * 3] = f.c[0] + f.dirs[j][0] * sp; f.pos[j * 3 + 1] = f.c[1] + f.dirs[j][1] * sp - age * age * 0.35; f.pos[j * 3 + 2] = f.c[2] + f.dirs[j][2] * sp; }
          f.pt.geometry.attributes.position.needsUpdate = true; f.pt.material.opacity = Math.max(0, 1 - age / 2.2);
        });
      } else if (boatMode && mover && bInfo) {
        var E = function (q) { q = Math.max(0, Math.min(1, q)); return q * q * (3 - 2 * q); };
        var BL = 15, bu = t % BL, blp = Math.floor(t / BL), Bi = bInfo, mg = mover.g;
        if (blp !== frame.bloop) { frame.bloop = blp; frame.bev = {}; first = true; }
        var bev = function (n, a2) { if (bu >= a2 && !frame.bev[n]) { frame.bev[n] = 1; if (opt.onBoat) opt.onBoat(n); } };
        bev('nope', 0.3); bev('horn', 1.8); bev('jump', 3.6); bev('sail', 4.6); bev('jump2', 10.8); bev('land', 11.6); bev('back', 12.2);
        if (mover.ring) mover.ring.visible = false; if (mover.arrow) mover.arrow.visible = false;
        var dBoat = bu < 1.6 ? Bi.dA - Bi.dir * 7 : bu < 3.4 ? Bi.dA - Bi.dir * 7 * (1 - E((bu - 1.6) / 1.8)) : bu < 4.6 ? Bi.dA : bu < 10.6 ? Bi.dA + (Bi.dB - Bi.dA) * E((bu - 4.6) / 6) : Bi.dB + (Bi.dB - Bi.dA) * 0.25 * E((bu - 11.6) / 3) * (bu > 11.6 ? 1 : 0);
        dBoat = Math.max(0, Math.min(boat.userData.len, dBoat));
        var bp2 = seineAt(dBoat), head = Bi.dir < 0 ? Math.PI : 0; boat.visible = bu > 1.4 && bu < 14.6;
        boat.position.set(bp2[0], 0.02 + Math.sin(t * 2.2) * 0.03, bp2[1]); boat.rotation.set(Math.sin(t * 1.7) * 0.02, -bp2[2] + head, 0); boat.updateMatrixWorld(true);
        var deck = boat.localToWorld(new T.Vector3(0.75, 0.27, 0)), hx = Math.cos(bp2[2]) * Bi.dir, hz = Math.sin(bp2[2]) * Bi.dir, nx = -hz, nz = hx; if (nz < 0) { nx = -nx; nz = -nz; }
        var A = new T.Vector3(Bi.pA.x, 0.38, Bi.pA.z), Bc = new T.Vector3(Bi.pB.x, 0.38, Bi.pB.z), pos;
        function arc(a, b, q, h) { var v = a.clone().lerp(b, q); v.y += Math.sin(q * Math.PI) * h; return v; }
        if (bu < 3.6) pos = A; else if (bu < 4.5) pos = arc(A, deck, E((bu - 3.6) / 0.9), 1.4); else if (bu < 10.8) pos = deck; else if (bu < 11.6) pos = arc(deck, Bc, E((bu - 10.8) / 0.8), 1.3); else pos = Bc;
        mg.position.copy(pos); if (bu > 11.6 && bu < 12.2) mg.position.y += Math.sin((bu - 11.6) / 0.6 * Math.PI) * 0.15;
        mg.visible = true; mg.rotation.set(0, 0, 0);
        Bi.cap.userData.arm.rotation.z = bu > 1.8 && bu < 3.6 ? -2.4 + Math.sin(t * 7) * 0.4 : 0;
        Bi.bN.visible = bu > 0.3 && bu < 1.8; Bi.bN.position.set(A.x, 2.2, A.z);
        Bi.bD.visible = bu > 1.0 && bu < 3.4; Bi.bD.position.set(isle.c.x, 3.1, isle.c.z);
        Bi.bH.visible = bu > 2.4 && bu < 4.2; Bi.bH.position.set(deck.x - hx * 1.4, 2.2, deck.z - hz * 1.4);
        Bi.bE.visible = bu > 12.0 && bu < 14.8; Bi.bE.position.set(Bc.x, 2.2, Bc.z);
        var moving = (bu > 1.6 && bu < 3.4) || (bu > 4.6 && bu < 10.6) || bu > 11.6;
        Bi.foam.forEach(function (f, i) { var k = ((t * 0.8 + i / 5) % 1); var bk = seineAt(Math.max(0, Math.min(boat.userData.len, dBoat - Bi.dir * (1.4 + k * 2.2)))); f.visible = boat.visible && moving; f.position.set(bk[0], 0.09, bk[1]); f.scale.setScalar(0.6 + k * 1.6); f.material.opacity = 0.55 * (1 - k); });
        var look, eye;
        if (bu < 4.0) { look = new T.Vector3((A.x + deck.x) / 2, 0.9, (A.z + deck.z) / 2); eye = look.clone().add(new T.Vector3(hx * 7 + nx * 1.6, 4.2, hz * 7 + nz * 1.6)); }
        else if (bu < 10.9) { look = new T.Vector3(bp2[0], 0.9, bp2[1]); eye = look.clone().add(new T.Vector3(-hx * 4.6 + nx * 3.4, 2.9, -hz * 4.6 + nz * 3.4)); }
        else { look = new T.Vector3(Bc.x, 1.3, Bc.z); var lx = Bc.x - deck.x, lz = Bc.z - deck.z, ll = Math.hypot(lx, lz) || 1; eye = look.clone().add(new T.Vector3(-lx / ll * 4.6 - hx * 1.4, 4.4, -lz / ll * 4.6 - hz * 1.4)); }
        if (first) { camPos.copy(eye); camLook.copy(look); first = false; } else { camPos.lerp(eye, 0.06); camLook.lerp(look, 0.08); }
        cam.position.copy(camPos); cam.lookAt(camLook);
      } else if (mystMode && myst && mover) {
        if (frame.mt0 === undefined) frame.mt0 = t; var ML = myst.L, mtt = t - frame.mt0 + (opt.mstart || 0);
        /* une scène peut être jouée en morceaux : de mstart à mstop */
        if (opt.mstop && mtt >= opt.mstop) { if (!frame.mstopped) { frame.mstopped = 1; if (opt.onMyst) opt.onMyst('end', 0); } mtt = opt.mstop - 0.001; }
        var mu = mtt % ML, mlp = Math.floor(mtt / ML);
        if (mlp !== frame.mloop) { if (frame.mloop !== undefined && opt.onMyst) opt.onMyst('end', frame.mloop); frame.mloop = mlp; frame.mev = {}; first = true; mover.g.visible = true; mover.g.scale.setScalar(1); mover.g.rotation.set(0, 0, 0); }
        var mev = function (n, at2) { if (mu >= at2 && !frame.mev[n]) { frame.mev[n] = 1; if (opt.onMyst && !(opt.mstart && at2 < opt.mstart)) opt.onMyst(n, mlp); } };
        if (mover.ring) mover.ring.visible = false; if (mover.arrow) mover.arrow.visible = false;
        myst.update(mu, t, mlp, mev, mover.g);
        if (first) { camPos.copy(myst.eye); camLook.copy(myst.at); first = false; } else { camPos.lerp(myst.eye, 0.07); camLook.lerp(myst.at, 0.09); }
        cam.position.copy(camPos); cam.lookAt(camLook);
        var sx = camLook.x - camPos.x, sz = camLook.z - camPos.z, sl = sx * sx + sz * sz || 1;
        trees.forEach(function (tr) { var px = tr[1].position.x - camPos.x, pz = tr[1].position.z - camPos.z, q = Math.max(0, Math.min(1, (px * sx + pz * sz) / sl)), dd = Math.hypot(px - sx * q, pz - sz * q); var v = Math.hypot(px, pz) > 2.6 && !(q > 0.05 && q < 0.98 && dd < 1.3); tr[0].visible = tr[1].visible = v; });
      } else if (luxeMode) {
        var LU = 7, lu = t % LU, lp2 = Math.floor(t / LU), G = luxe.g, dd = luxe.d;
        if (lp2 !== frame.lloop) { frame.lloop = lp2; frame.lev = {}; }
        function ev(n, at2) { if (lu >= at2 && !frame.lev[n]) { frame.lev[n] = 1; if (opt.onLuxe) opt.onLuxe(n); } }
        ev('open', 1); ev('pack', 1.9); ev('win', 3.4);
        var op = lu < 1 ? 0 : lu < 1.8 ? (lu - 1) / 0.8 : lu < 5.6 ? 1 : lu < 6.4 ? 1 - (lu - 5.6) / 0.8 : 0;
        luxe.hinge.rotation.x = -1.35 * op;
        var mv = mover ? mover.g : null, front = new T.Vector3(2.25, 0, dd / 2 + 0.7);
        if (mv) { var wpos = G.localToWorld(front.clone()); mv.position.set(wpos.x, Math.abs(Math.sin(t * 3)) * (lu > 3.4 && lu < 5.6 ? 0.25 : 0.04), wpos.z); }
        var pk2 = luxe.pack;
        if (lu < 1.8 || lu > 6.4) pk2.visible = false;
        else {
          pk2.visible = true;
          var q2 = Math.min(1, (lu - 1.8) / 1.4), loc;
          if (q2 < 0.55) loc = new T.Vector3(1.15, 1.05, dd / 2 - 0.2 + (q2 / 0.55) * 0.55);
          else { var r2 = (q2 - 0.55) / 0.45; loc = new T.Vector3(1.15 + 1.1 * r2, 1.05 + Math.sin(r2 * Math.PI) * 0.45, dd / 2 + 0.35 + r2 * 0.35); }
          if (lu > 3.2 && mv) { var hp = mv.position.clone(); hp.y += 1.75; G.worldToLocal(hp); loc = hp; }
          pk2.position.copy(loc); pk2.rotation.y = lu > 3.2 ? t * 2 : 0;
        }
        var cpos = G.localToWorld(new T.Vector3(-1.5, 2.1, dd / 2 + 7.4)), clook = G.localToWorld(new T.Vector3(-0.45, 1.3, dd / 2 + 0.6));
        cam.position.set(cpos.x + Math.sin(t * 0.4) * 0.15, cpos.y, cpos.z); cam.lookAt(clook);
      } else if (street && mover) {
        var L = 6.4, u = t % L, loop = Math.floor(t / L); if (loop !== frame.loop) { frame.loop = loop; first = true; } steps = stepsList[loop % stepsList.length]; if (loop !== frame.sloop) { frame.sloop = loop; if (opt.onLoop) opt.onLoop(steps, TYPES[from + steps]); }
        var hop = 0.75, k = Math.max(0, Math.min(steps, (u - 0.6) / hop)), i0 = Math.floor(k), f = k - i0;
        if (i0 >= steps) { i0 = steps; f = 0; }
        var hopIdx = u < 0.6 ? -1 : i0;
        if (hopIdx !== frame.hopIdx) {
          if (frame.hopIdx != null && frame.hopIdx >= 0 && hopIdx > frame.hopIdx && opt.onLand) opt.onLand(TYPES[from + hopIdx], hopIdx >= steps);
          if (hopIdx >= 0 && hopIdx < steps && opt.onHop) opt.onHop();
          frame.hopIdx = hopIdx;
        }
        var dA = cellD[from + i0], dB = cellD[Math.min(N - 1, from + i0 + 1)], d = i0 >= steps ? dA : dA + (dB - dA) * f;
        var a = trackPoint(d), up = i0 >= steps ? Math.abs(Math.sin((u - 0.6 - steps * hop) * 3.2)) * 0.18 : Math.sin(f * Math.PI) * 0.75;
        mover.g.position.set(a.x, 0.38 + up, a.z);
        var la = trackPoint(d + 3.6), bk = trackPoint(d - 4.6);
        var tp = new T.Vector3(bk.x, 3.9, bk.z), tl = new T.Vector3(la.x, 0.4, la.z);
        if (first) { camPos.copy(tp); camLook.copy(tl); first = false; } else { camPos.lerp(tp, 0.06); camLook.lerp(tl, 0.08); }
        cam.position.copy(camPos); cam.lookAt(camLook);
        trees.forEach(function (tr) { var v = Math.hypot(tr[1].position.x - camPos.x, tr[1].position.z - camPos.z) > 2.6; tr[0].visible = tr[1].visible = v; });
      } else {
        var CP = [0.6, 33, 32.5], LK = [-1.4, 0, 3.9];
        cam.position.set(CP[0] + Math.sin(t * 0.18) * 1.4, CP[1], CP[2] + Math.cos(t * 0.18) * 0.7);
        cam.lookAt(LK[0], LK[1], LK[2]);
      }
      renderer.render(scene, cam);
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return {
      dispose: function () {
        alive = false; cancelAnimationFrame(raf);
        scene.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(function (m) { if (m.map) m.map.dispose(); if (m.emissiveMap) m.emissiveMap.dispose(); m.dispose(); }); });
        renderer.dispose();
      }
    };
  }
  /* ---------- intérieur d'épicerie (plan : frigo au fond, escalier fond-droite, bonbons à droite, caisse à gauche de l'entrée) ---------- */
  var SHOPS = {
    clichy: { name: 'ÉPICERIE DE CLICHY', wall: 0x6E7563, floor: ['#8A8670', '#6F6B58'], trim: 0x2E302E, awn: ['#6B7A55', '#B9B29A'], neon: '#9BE36B', light: 0xd8f0c0, li: 0.9, miteuse: true, stock: 5 },
    villiers: { name: 'ÉPICERIE VILLIERS', wall: 0xE9DCC2, floor: ['#E6E1D3', '#B9B2A0'], trim: 0x7A3B2E, awn: ['#1E6B48', '#EDE6D6'], neon: '#7BE36B', light: 0xfff0d8, li: 1.25, stock: 7 },
    viete: { name: 'ÉPICERIE VIÈTE', wall: 0xD6E2EE, floor: ['#DADFE6', '#8E9AB0'], trim: 0x2D4F7A, awn: ['#B3263A', '#EDE6D6'], neon: '#3EE6E0', light: 0xeaf4ff, li: 1.25, stock: 1 },
    etoile: { name: 'ÉPICERIE ÉTOILE', wall: 0x22382B, floor: ['#7A5232', '#5E3E24'], trim: 0xC9A24A, awn: ['#1F3B2C', '#C9A24A'], neon: '#E8C66A', light: 0xffe2b0, li: 1.15, chic: true, stock: 6 }
  };
  function mountShop(canvas, opt) {
    var T = window.THREE, V = SHOPS[opt.shop] || SHOPS.clichy;
    var Wd = opt.width || 1280, Ht = opt.height || 720, alive = true, raf = 0;
    var renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(Wd, Ht, false);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    var scene = new T.Scene(); scene.background = new T.Color(0x14163a); scene.fog = new T.Fog(0x14163a, 14, 30);
    var cam = new T.PerspectiveCamera(50, Wd / Ht, 0.05, 80);
    var grad = new T.DataTexture(new Uint8Array([110, 185, 255]), 3, 1, T.LuminanceFormat); grad.minFilter = grad.magFilter = T.NearestFilter; grad.needsUpdate = true;
    var MC = {};
    function toon(c, e, ei) { var k = c + '|' + (e || '') + '|' + ei; if (!MC[k]) MC[k] = new T.MeshToonMaterial({ color: c, gradientMap: grad, emissive: e || 0, emissiveIntensity: ei == null ? 1 : ei }); return MC[k]; }
    function tm(t, e, ei) { return new T.MeshToonMaterial({ map: t, gradientMap: grad, emissiveMap: e ? t : null, emissive: e ? 0xffffff : 0, emissiveIntensity: ei == null ? 1 : ei }); }
    function add(g, m, x, y, z, par) { var o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; (par || scene).add(o); return o; }
    function box(w, h, d, m, x, y, z, par) { return add(new T.BoxGeometry(w, h, d), m, x, y, z, par); }
    function ctex(w, h, draw) { var c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); var t = new T.CanvasTexture(c); t.anisotropy = 4; return t; }
    var PK = ['#FF3E8A', '#3EE6E0', '#FFD36B', '#7BE36B'];
    function packTex(c) { return ctex(96, 64, function (g, w, h) { g.fillStyle = c; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(0, h * 0.62, w, h * 0.38); g.fillStyle = '#fff'; g.font = 'bold 18px Bungee, Impact, sans-serif'; g.textAlign = 'center'; g.fillText('PACK', w / 2, h * 0.5); }); }
    var packMats = PK.map(function (c) { return tm(packTex(c)); });

    /* lumières */
    scene.add(new T.HemisphereLight(0x9aa6ff, 0x302020, 0.55));
    var amb = new T.AmbientLight(V.light, 0.35); scene.add(amb);
    var ceil = []; [[-1.4, 1.6], [1.0, 1.6], [-1.0, -1.6], [1.4, -1.6]].forEach(function (p, i) {
      var l = new T.PointLight(V.light, V.li, 9, 1.6); l.position.set(p[0], 2.75, p[1]); if (i === 0) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); } scene.add(l); ceil.push(l);
    });
    var street = new T.PointLight(0xffb060, 1.0, 10, 2); street.position.set(2.6, 3.4, 7.2); scene.add(street);

    /* sol, murs, plafond */
    var tiles = ctex(256, 256, function (g, w, h) { for (var y = 0; y < 8; y++) for (var x = 0; x < 8; x++) { g.fillStyle = V.floor[(x + y) % 2]; g.fillRect(x * 32, y * 32, 32, 32); } if (V.miteuse) { g.fillStyle = 'rgba(40,30,10,0.25)'; for (var i = 0; i < 14; i++) { g.beginPath(); g.arc((i * 73) % 256, (i * 151) % 256, 6 + (i % 4) * 5, 0, 6.3); g.fill(); } } });
    tiles.wrapS = tiles.wrapT = T.RepeatWrapping;
    // sol percé à l'arrière droite : la trémie de l'escalier qui descend au sous-sol (x 1.6..3.75, z -3.8..-0.6)
    [[-3.75, 1.6, -3.8, 3.8], [1.6, 3.75, -0.6, 3.8]].forEach(function (r) {
      var w = r[1] - r[0], d = r[3] - r[2], tt = tiles.clone(); tt.needsUpdate = true; tt.repeat.set(w / 3.75, d / 3.8);
      var fl = add(new T.PlaneGeometry(w, d), tm(tt), (r[0] + r[1]) / 2, 0, (r[2] + r[3]) / 2); fl.rotation.x = -Math.PI / 2; fl.castShadow = false;
    });
    var walk = add(new T.PlaneGeometry(14, 10), toon(0x3b3f58), 0, -0.01, 8.8); walk.rotation.x = -Math.PI / 2;
    var road = add(new T.PlaneGeometry(30, 8), toon(0x24273a), 0, -0.02, 16); road.rotation.x = -Math.PI / 2;
    var wm = toon(V.wall), H = 3.0;
    box(7.7, H, 0.1, wm, 0, H / 2, -3.85);
    box(0.1, H, 7.7, wm, -3.85, H / 2, 0); box(0.1, H, 7.7, wm, 3.85, H / 2, 0);
    box(7.7, 0.1, 7.7, toon(V.miteuse ? 0x8E8C80 : 0xF2EEE4), 0, H + 0.05, 0);
    // façade avant (porte x -1.1..1.2, vitrine à droite)
    var fm = toon(V.trim);
    box(2.65, H, 0.18, fm, -2.45, H / 2, 3.85);
    box(2.55, 0.9, 0.18, fm, 2.5, 0.45, 3.85); box(2.55, 0.5, 0.18, fm, 2.5, H - 0.25, 3.85);
    box(2.3, 0.65, 0.18, fm, 0.05, H - 0.32, 3.85);
    var glass = new T.MeshPhongMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.18, shininess: 80 });
    add(new T.BoxGeometry(2.4, 1.6, 0.04), glass, 2.5, 1.7, 3.85).castShadow = false;
    box(3.9 + 3.9, 1.6, 0.2, fm, 0, H + 0.8, 3.85);
    // enseigne + store
    var sg = ctex(1024, 160, function (g, w, h) { g.fillStyle = V.chic ? '#1F3B2C' : '#101220'; g.fillRect(0, 0, w, h); g.font = '84px Bungee, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = V.neon; g.shadowBlur = 24; g.fillStyle = V.neon; g.fillText(V.name, w / 2, h / 2 + 4); });
    var signM = tm(sg, true, 1); var sgm = add(new T.PlaneGeometry(6.4, 1.0), signM, 0, H + 0.82, 3.96);
    var awT = ctex(128, 32, function (g, w, h) { for (var i = 0; i < 8; i++) { g.fillStyle = i % 2 ? V.awn[1] : V.awn[0]; g.fillRect(i * 16, 0, 16, h); } }); awT.wrapS = T.RepeatWrapping; awT.repeat.set(3, 1);
    var aw = add(new T.BoxGeometry(7.6, 0.06, 1.3), tm(awT), 0, H - 0.05, 4.55); aw.rotation.x = 0.28;
    if (V.miteuse) { // rideau à moitié baissé + sacs
      var rid = ctex(128, 64, function (g, w, h) { g.fillStyle = '#7C808A'; g.fillRect(0, 0, w, h); g.fillStyle = '#5E626B'; for (var y = 0; y < h; y += 8) g.fillRect(0, y, w, 3); g.fillStyle = '#B0306A'; g.font = 'bold 26px sans-serif'; g.fillText('PKT ★', 14, 44); });
      box(2.45, 0.7, 0.06, tm(rid), 2.5, 2.15, 3.98);
      [[3.2, 4.6], [3.6, 4.9], [-3.3, 4.7]].forEach(function (q) { add(new T.IcosahedronGeometry(0.28, 0).toNonIndexed(), toon(0x111216), q[0], 0.25, q[1]); });
    }
    if (V.chic) { [-1.2, 1.3].forEach(function (x) { add(new T.CylinderGeometry(0.08, 0.08, H, 12), toon(0xC9A24A, 0x7a5a10, 0.35), x, H / 2, 3.97); }); }
    // tubes néon au plafond
    var tubes = []; [[-1.2, 1.6], [1.2, 1.6], [-1.2, -1.6], [1.2, -1.6]].forEach(function (p) { tubes.push(box(1.6, 0.06, 0.12, toon(0xffffff, V.light, 1), p[0], H - 0.04, p[1])); });

    /* frigo du fond : x -3.2..1.4, z -3.8..-2.9 */
    var fw = 4.6, fx = -0.9, fz = -3.35;
    box(fw + 0.1, 2.35, 0.9, toon(0xE8E8EE), fx, 1.175, fz);
    var fr = ctex(512, 256, function (g, w, h) {
      g.fillStyle = '#CFEFFF'; g.fillRect(0, 0, w, h);
      var shelves = 4, n = 0; for (var s = 0; s < shelves; s++) {
        g.fillStyle = '#9AB'; g.fillRect(0, (s + 1) * h / shelves - 6, w, 6);
        for (var c = 0; c < 8; c++) { if (n++ >= V.stock * 4) continue; g.fillStyle = PK[(c + s) % 4]; g.fillRect(14 + c * 62, s * h / shelves + 14, 48, h / shelves - 26); g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(14 + c * 62, s * h / shelves + 20, 48, 6); }
      }
      g.fillStyle = 'rgba(255,255,255,0.15)'; for (var d = 1; d < 4; d++) g.fillRect(d * w / 4 - 3, 0, 6, h);
    });
    add(new T.PlaneGeometry(fw - 0.2, 2.0), tm(fr, true, V.miteuse ? 0.55 : 0.9), fx, 1.12, fz + 0.46);
    for (var d = 0; d <= 4; d++) box(0.06, 2.1, 0.06, toon(0xB8BCC8), fx - fw / 2 + 0.1 + d * (fw - 0.2) / 4, 1.12, fz + 0.48);
    var ftop = ctex(512, 64, function (g, w, h) { g.fillStyle = '#1F2E6B'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '34px Bungee, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BIÈRES FRAÎCHES', w / 2, h / 2 + 2); });
    add(new T.PlaneGeometry(fw, 0.32), tm(ftop, true, 0.8), fx, 2.2, fz + 0.47);

    /* escalier : x 1.6..3.75, z -3.8..-0.6, il DESCEND vers le fond (sous-sol) */
    var stM = toon(V.chic ? 0x8B6A4E : 0xA89F90, 0x2a2018, 0.6), pitM = toon(0x2A2630);
    var riser = toon(V.chic ? 0x3A2614 : 0x4A4540), nose = toon(0xFFD36B, 0xFFB000, 0.7);
    for (var s = 0; s < 9; s++) { var top = -0.3 * (s + 1); box(2.1, 3.0 + top, 0.36, [riser, riser, stM, riser, riser, riser], 2.67, (top - 3.0) / 2, -0.78 - s * 0.34); box(2.1, 0.05, 0.07, nose, 2.67, top + 0.02, -0.63 - s * 0.34); }
    box(0.08, 3.0, 3.25, pitM, 1.56, -1.5, -2.2); box(0.08, 3.0, 3.25, pitM, 3.78, -1.5, -2.2); box(2.2, 0.08, 3.25, pitM, 2.67, -3.0, -2.2); box(2.2, 3.0, 0.08, pitM, 2.67, -1.5, -3.82);
    var under = new T.PointLight(0xffa860, 1.6, 6, 1.5); under.position.set(2.7, -0.6, -1.6); scene.add(under);
    [-0.7, -2.0, -3.3].forEach(function (z) { box(0.05, 1.0, 0.05, toon(0x333333), 1.58, 0.5, z); });
    box(0.06, 0.06, 2.75, toon(0x333333), 1.58, 1.0, -2.0);
    var esc = ctex(256, 96, function (g, w, h) { g.fillStyle = '#0B0D18'; g.fillRect(0, 0, w, h); g.fillStyle = '#FFD36B'; g.font = '28px Bungee, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SOUS-SOL', w / 2, h * 0.36); g.font = '20px Bungee, Impact, sans-serif'; g.fillStyle = '#FF4D5E'; g.fillText('\u2193 PRIV\u00c9', w / 2, h * 0.74); });
    var ep = add(new T.PlaneGeometry(0.9, 0.34), tm(esc, true, 0.7), 2.67, 1.9, -3.79);

    /* bonbons : x 2.1..3.7, z -0.1..3.6 */
    box(1.4, 1.7, 3.5, toon(0x5A3A22), 3.0, 0.85, 1.75);
    var bb = ['#FF3E8A', '#FFD36B', '#7BE36B', '#3EE6E0', '#B57BFF', '#FF8A3E'];
    for (var r = 0; r < 3; r++) for (var c = 0; c < 7; c++) { var j = add(new T.CylinderGeometry(0.17, 0.17, 0.32, 10), new T.MeshToonMaterial({ color: bb[(r * 3 + c) % 6], gradientMap: grad, emissive: bb[(r * 3 + c) % 6], emissiveIntensity: 0.25 }), 2.3, 0.45 + r * 0.5, 0.25 + c * 0.47); }
    var bon = ctex(256, 64, function (g, w, h) { g.fillStyle = '#FF3E8A'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '34px Bungee, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BONBONS', w / 2, h / 2 + 2); });
    var bp = add(new T.PlaneGeometry(1.3, 0.32), tm(bon, true, 0.7), 2.28, 1.95, 1.75); bp.rotation.y = -Math.PI / 2;

    /* caisse : x -2.3..-1.3, z 0..3.3 */
    box(1.0, 1.05, 3.3, toon(V.chic ? 0x2A2A30 : 0xB98A5A), -1.8, 0.525, 1.65);
    box(1.1, 0.06, 3.4, toon(V.chic ? 0xC9A24A : 0xE7E2D6), -1.8, 1.08, 1.65);
    box(0.36, 0.26, 0.4, toon(0x22242E), -1.95, 1.24, 2.4);
    var scr = box(0.3, 0.18, 0.03, toon(0x3EE6E0, 0x3EE6E0, 0.8), -1.95, 1.48, 2.2); scr.rotation.x = -0.3;
    for (var k = 0; k < 4; k++) add(new T.BoxGeometry(0.14, 0.2, 0.06), toon([0xFF3E8A, 0xFFD36B, 0x7BE36B, 0x3EE6E0][k]), -1.45, 1.21, 0.4 + k * 0.18);
    // caissier
    var cash = new T.Group(); cash.position.set(-3.0, 0, 1.4); scene.add(cash);
    var cm = buildMii(T, grad, { skin: '#C98E62', hair: '#1A1A1A', hs: 'buzz', must: true, mouth: 'neutral', shirt: V.chic ? '#15151C' : '#2F6B4A' }); cm.scale.setScalar(1.3); cm.rotation.y = Math.PI / 2; cash.add(cm);
    if (V.chic) add(new T.BoxGeometry(0.16, 0.06, 0.05), toon(0xC9A24A), 0, 0.76, 0.13, cm);
    var head = cm.userData.head;

    /* cartons (miteuse) */
    if (V.miteuse) [[-3.2, -2.2], [-2.8, -2.4], [-3.25, -1.7]].forEach(function (q, i) { box(0.55, 0.45, 0.5, toon(0xA27B4A), q[0], 0.225 + (i === 1 ? 0.45 : 0), q[1]).rotation.y = i * 0.3; });

    /* pion du joueur */
    var pl = opt.player || { name: 'Raphael', color: '#FF8A3E' }, col = new T.Color(pl.color);
    var pawn = new T.Group(); scene.add(pawn); var shopMiis = [], _smv = new T.Vector3();
    var ptr = {}, psrc = MII_TRAITS[pl.name] || {}; for (var pk in psrc) ptr[pk] = psrc[pk]; ptr.shirt = pl.color;
    var pm = buildMii(T, grad, ptr); pm.userData.auto = true; pm.scale.setScalar(1.15); pawn.add(pm); shopMiis.push(pm);
    var pack = box(0.5, 0.34, 0.32, packMats[0], 0, -5, 0); pack.visible = false;

    /* chronologie (12 s) */
    var CAM = [[0, [0.6, 2.3, 12.0], [0, 1.7, 3.8]], [2.5, [0.5, 2.3, 7.6], [0, 1.2, 0]], [3.6, [1.2, 2.4, 5.2], [-2.6, 1.2, 1.0]], [5.0, [0.3, 2.3, -0.9], [2.8, -1.5, -2.7]], [6.3, [0.6, 2.4, 2.6], [-0.9, 1.1, -3.3]], [7.8, [0.6, 2.4, 2.6], [-0.9, 1.4, -1.8]], [9.4, [1.6, 2.3, 0.4], [-2.0, 1.1, 1.8]], [12, [1.5, 2.35, 0.5], [-2.0, 1.15, 1.8]]];
    var PAWN = [[0, [0, 8.6]], [2.5, [0, 3.8]], [4.0, [-0.2, 2.2]], [6.0, [-0.9, -2.1]], [7.8, [-0.9, -2.0]], [9.4, [-0.75, 2.5]], [12, [-0.75, 2.5]]];
    function ease(x) { return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }
    function keys(K, u) { for (var i = 0; i < K.length - 1; i++) if (u <= K[i + 1][0]) { var f = ease((u - K[i][0]) / (K[i + 1][0] - K[i][0])); return [i, f]; } return [K.length - 2, 1]; }
    function lerpA(a, b, f) { return a.map(function (v, i) { return v + (b[i] - v) * f; }); }
    var EV = [['door', 2.1], ['fridge', 6.1], ['pack', 7.3], ['pay', 10.0], ['done', 11.2]], fired = {}, lastLoop = -1, t0 = performance.now();
    function frame(now) {
      if (!alive) return;
      var t = (now - t0) / 1000, L = 12, u = t % L, lp = Math.floor(t / L);
      if (lp !== lastLoop) { lastLoop = lp; fired = {}; }
      EV.forEach(function (e) { if (u >= e[1] && !fired[e[0]]) { fired[e[0]] = 1; if (opt.onEvent) opt.onEvent(e[0]); } });
      var kc = keys(CAM, u), cp = lerpA(CAM[kc[0]][1], CAM[kc[0] + 1][1], kc[1]), cl = lerpA(CAM[kc[0]][2], CAM[kc[0] + 1][2], kc[1]);
      cam.position.set(cp[0] + Math.sin(t * 1.7) * 0.02, cp[1] + Math.abs(Math.sin(t * 3.4)) * 0.03, cp[2]); cam.lookAt(cl[0], cl[1], cl[2]);
      var kp = keys(PAWN, u), pp = lerpA(PAWN[kp[0]][1], PAWN[kp[0] + 1][1], kp[1]), moving = kp[1] > 0 && kp[1] < 1;
      pawn.position.set(pp[0], moving ? Math.abs(Math.sin(t * 9)) * 0.12 : 0, pp[1]);
      var hp = new T.Vector3(pp[0], 1.7, pp[1]);
      if (u < 6.2) pack.visible = false;
      else {
        pack.visible = true; var src = new T.Vector3(-0.6, 1.3, -2.95), cnt = new T.Vector3(-1.7, 1.28, 2.0), p;
        if (u < 7.3) { var q = (u - 6.2) / 1.1; p = src.clone().lerp(hp, q); p.y += Math.sin(q * Math.PI) * 0.6; }
        else if (u < 9.4) p = hp;
        else if (u < 9.8) { var q2 = (u - 9.4) / 0.4; p = hp.clone().lerp(cnt, q2); }
        else if (u < 10.9) p = cnt;
        else { var q3 = Math.min(1, (u - 10.9) / 0.4); p = cnt.clone().lerp(hp, q3); }
        pack.position.copy(p); pack.rotation.y = (u > 7.3 && u < 9.4) || u > 11.3 ? t * 2 : -0.2;
      }
      var fl2 = V.miteuse && (Math.sin(t * 19) > 0.7 || Math.sin(t * 2.3) > 0.95) ? 0.25 : 1;
      ceil[1].intensity = V.li * fl2; tubes[1].material.emissiveIntensity = fl2;
      signM.emissiveIntensity = V.miteuse ? (Math.sin(t * 13) > 0.8 ? 0.2 : 1) : 1;
      var sdt = Math.min(0.1, (now - (frame.lt || now)) / 1000); frame.lt = now; miiStep(shopMiis.concat([cm]), cam, sdt, _smv);
      head.position.y = 1.0 + (u > 9.8 && u < 10.6 ? Math.abs(Math.sin(t * 10)) * 0.06 : 0);
      renderer.render(scene, cam);
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return { dispose: function () { alive = false; cancelAnimationFrame(raf); scene.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(function (m) { if (m.map) m.map.dispose(); m.dispose(); }); }); renderer.dispose(); } };
  }

  /* ---------- Mini-jeu « La Piscine d'Hortense » : arène de barques, vue 3D fixe ---------- */
  function mountKart(canvas, opt) {
    var T = window.THREE, Wd = opt.width || 1280, Ht = opt.height || 720, alive = true, raf = 0;
    var renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(Wd, Ht, false);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    var scene = new T.Scene(); scene.background = new T.Color(0x151a44); scene.fog = new T.Fog(0x151a44, 30, 60);
    var cam = new T.PerspectiveCamera(44, Wd / Ht, 0.05, 200);
    cam.position.set(0, 12.5, 12.2); cam.lookAt(0, -0.4, 0.6);
    var grad = new T.DataTexture(new Uint8Array([110, 185, 255]), 3, 1, T.LuminanceFormat); grad.minFilter = grad.magFilter = T.NearestFilter; grad.needsUpdate = true;
    var MC = {};
    function toon(c, e, ei) { var k = c + '|' + (e || '') + '|' + ei; if (!MC[k]) MC[k] = new T.MeshToonMaterial({ color: c, gradientMap: grad, emissive: e || 0, emissiveIntensity: ei == null ? 1 : ei }); return MC[k]; }
    function basic(c, o) { return new T.MeshBasicMaterial({ color: c, transparent: o != null, opacity: o == null ? 1 : o, depthWrite: o == null }); }
    function add(g, m, x, y, z, par) { var o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; (par || scene).add(o); return o; }
    function ctex(w, h, draw) { var c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); var t = new T.CanvasTexture(c); t.anisotropy = 4; return t; }
    function E(q) { q = Math.max(0, Math.min(1, q)); return q * q * (3 - 2 * q); }

    scene.add(new T.HemisphereLight(0xa8b4ff, 0x2a3020, 0.72));
    var sun = new T.DirectionalLight(0xffe0c0, 0.75); sun.position.set(10, 20, 8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    var sc = sun.shadow.camera; sc.left = -16; sc.right = 16; sc.top = 14; sc.bottom = -14; sc.far = 60; scene.add(sun);
    var poolL = new T.PointLight(0x58c8ff, 1.3, 16, 2); poolL.position.set(0, 1.5, 0); scene.add(poolL);

    var grassT = ctex(256, 256, function (g, w, h) { for (var i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#2A6235' : '#33743F'; g.fillRect(0, i * 32, w, 32); } });
    grassT.wrapS = grassT.wrapT = T.RepeatWrapping; grassT.repeat.set(10, 10);
    var ground = add(new T.PlaneGeometry(120, 120), new T.MeshToonMaterial({ map: grassT, gradientMap: grad }), 0, 0, 0); ground.rotation.x = -Math.PI / 2; ground.castShadow = false;
    var deck = add(new T.PlaneGeometry(19, 14), toon(0xE9DCC6), 0, 0.01, 0); deck.rotation.x = -Math.PI / 2; deck.castShadow = false;

    /* la piscine */
    var PW = 13, PD = 8.4, rimM = toon(0xFF8CC4);
    [[0, PD / 2 + 0.3, PW + 1.2, 0.6], [0, -PD / 2 - 0.3, PW + 1.2, 0.6], [PW / 2 + 0.3, 0, 0.6, PD], [-PW / 2 - 0.3, 0, 0.6, PD]].forEach(function (r) { add(new T.BoxGeometry(r[2], 0.32, r[3]), rimM, r[0], 0.16, r[1]); });
    var waterT = ctex(256, 256, function (c, w, h) { c.fillStyle = '#3FA8FF'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,0.32)'; c.lineWidth = 3; for (var k = 0; k < 14; k++) { c.beginPath(); var y = (k / 14) * h + 6; c.moveTo(0, y); c.bezierCurveTo(w * 0.3, y - 14, w * 0.6, y + 14, w, y); c.stroke(); } });
    waterT.wrapS = waterT.wrapT = T.RepeatWrapping; waterT.repeat.set(2.4, 1.5);
    var water = add(new T.PlaneGeometry(PW, PD), new T.MeshBasicMaterial({ map: waterT }), 0, 0.12, 0); water.rotation.x = -Math.PI / 2; water.castShadow = false;
    /* Hortense au milieu, sur sa bouée */
    var ring = add(new T.TorusGeometry(0.85, 0.28, 12, 28), toon(0xFFD36B), 0, 0.2, 0); ring.rotation.x = Math.PI / 2;
    var hor = buildMii(T, grad, { skin: '#F3CDB3', hair: '#3A2214', hs: 'long', mouth: 'smile', female: true, shirt: '#FF6FB1', pants: '#FF6FB1', lips: '#D94F78' });
    hor.position.set(0, -0.32, 0); hor.scale.setScalar(1.15); scene.add(hor);
    /* son nom au-dessus d'elle */
    var horTag = new T.Sprite(new T.SpriteMaterial({ map: ctex(512, 128, function (g, w, h) { g.fillStyle = 'rgba(7,8,15,0.72)'; g.beginPath(); g.roundRect ? g.roundRect(56, 22, w - 112, h - 44, 40) : g.rect(56, 22, w - 112, h - 44); g.fill(); g.font = '900 64px Bungee, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#FF8CC4'; g.fillText('HORTENSE', w / 2, h / 2 + 3); }), transparent: true, depthTest: false }));
    horTag.scale.set(2.6, 0.65, 1); horTag.position.set(0, 2.25, 0); horTag.renderOrder = 10; scene.add(horTag);
    var HR = 1.25;
    var splashes = []; for (var sp = 0; sp < 6; sp++) { var sm = new T.Mesh(new T.RingGeometry(0.35, 0.5, 28), basic(0xffffff, 0.7)); sm.rotation.x = -Math.PI / 2; sm.position.y = 0.15; sm.visible = false; scene.add(sm); splashes.push({ m: sm, t: -9 }); }
    function splash(x, z, t) { var s0 = splashes.shift(); s0.m.position.set(x, 0.15, z); s0.t = t; splashes.push(s0); }
    var drops = []; for (var d = 0; d < 24; d++) { var dm = new T.Mesh(new T.SphereGeometry(0.07, 6, 4), basic(0xBFE8FF, 0.9)); dm.visible = false; scene.add(dm); drops.push({ m: dm, t: -9, v: new T.Vector3(), p: new T.Vector3() }); }
    function spray(x, z, t, n) { for (var k = 0; k < n; k++) { var dd = drops.shift(); dd.t = t; dd.p.set(x, 0.2, z); dd.v.set((Math.random() - 0.5) * 3, 2 + Math.random() * 2.5, (Math.random() - 0.5) * 3); drops.push(dd); } }

    /* Oscar sur le transat, surveillé par la caméra */
    var tr = new T.Group(); scene.add(tr); tr.position.set(-8.6, 0, -2.2); tr.rotation.y = 1.1;
    add(new T.BoxGeometry(1.9, 0.1, 0.7), toon(0xF2EFE6), 0, 0.42, 0, tr); var back = add(new T.BoxGeometry(0.1, 0.8, 0.7), toon(0x4DA3FF), -0.9, 0.75, 0, tr); back.rotation.z = -0.5;
    [[-0.8, -0.28], [-0.8, 0.28], [0.8, -0.28], [0.8, 0.28]].forEach(function (q) { add(new T.CylinderGeometry(0.03, 0.03, 0.4, 6), toon(0xCCCCCC), q[0], 0.2, q[1], tr); });
    var osc = buildMii(T, grad, Object.assign({}, MII_TRAITS.Oscar, { shirt: '#A8ABC4' })); osc.position.set(-0.1, 0.46, 0); osc.rotation.set(0, Math.PI / 2, 0); osc.scale.setScalar(0.9); tr.add(osc);
    osc.userData.legs.forEach(function (l) { l.rotation.x = -1.4; });
    var pole = new T.Group(); scene.add(pole); pole.position.set(-8.9, 0, -5.0);
    add(new T.CylinderGeometry(0.06, 0.06, 3.2, 8), toon(0x9AA0B4), 0, 1.6, 0, pole);
    add(new T.BoxGeometry(0.6, 0.3, 0.3), toon(0x2A2D48), 0.2, 3.2, 0, pole); var lens = add(new T.CylinderGeometry(0.1, 0.12, 0.16, 12), toon(0x111111), 0.55, 3.2, 0, pole); lens.rotation.z = Math.PI / 2;
    var red = new T.Mesh(new T.SphereGeometry(0.08, 10, 8), basic(0xff2030)); red.position.set(0.2, 3.42, 0.16); pole.add(red);
    pole.rotation.y = -Math.atan2(tr.position.z - pole.position.z, tr.position.x - pole.position.x);

    /* décor */
    function palm(x, z, h) { var g = new T.Group(); g.position.set(x, 0, z); scene.add(g); for (var i = 0; i < 6; i++) add(new T.CylinderGeometry(0.17 - i * 0.012, 0.2 - i * 0.012, h / 6, 8), toon(0x8A5A34), Math.sin(i * 0.4) * 0.1, h / 12 + i * h / 6, 0, g); for (var j = 0; j < 7; j++) { var lf = add(new T.BoxGeometry(1.9, 0.05, 0.45), toon(0x3FA34D), 0, h, 0, g); lf.geometry.translate(0.95, 0, 0); lf.rotation.y = j / 7 * Math.PI * 2; lf.rotation.z = -0.35; } }
    palm(-11.5, 3.5, 5); palm(11.5, -5, 5.4); palm(10.8, 4.2, 4.6); palm(-11, -7.5, 5);
    add(new T.BoxGeometry(22, 6, 4), toon(0xEDE0CF), 0, 3, -11.8); add(new T.BoxGeometry(23, 0.5, 5), toon(0xB8574A), 0, 6.2, -11.8);
    for (var w = 0; w < 6; w++) add(new T.PlaneGeometry(1.6, 1.8), basic(0xFFD58A), -7.5 + w * 3, 3.2, -9.78);
    var bulbs = []; for (var b2 = 0; b2 < 30; b2++) { var bx = -11 + b2 * 0.76, by = 5.3 - Math.sin(b2 / 29 * Math.PI) * 1.3; var bl = new T.Mesh(new T.SphereGeometry(0.1, 8, 6), basic([0xFFD36B, 0xFF6FB1, 0x3EE6E0][b2 % 3])); bl.position.set(bx, by, -9.6); scene.add(bl); bulbs.push(bl); }
    [[-7.6, 5.6], [7.6, 5.6], [-7.6, -5.4], [7.6, -5.4]].forEach(function (q) { add(new T.CylinderGeometry(0.4, 0.5, 0.6, 12), toon(0xD9784A), q[0], 0.3, q[1]); add(new T.SphereGeometry(0.6, 10, 8), toon(0x3FA34D), q[0], 0.95, q[1]); });

    /* barques */
    var PL = [['Julien', '#4DA3FF', -3.8, -2.2], ['Bilal', '#2ECC71', 0, -3.0], ['Lancelot', '#FFD36B', 3.8, -2.2], ['Ael', '#FF9F43', 3.8, 2.2], ['Raphael', '#FF3E8A', 0, 3.0], ['Yohan', '#3EE6E0', -3.8, 2.2]];
    if (opt.live && opt.players && opt.players.length) {
      var NP = opt.players.length;
      PL = opt.players.map(function (q, i) { var an = -Math.PI / 2 + i * 2 * Math.PI / NP; return [q.name, q.color, Math.cos(an) * 4.4, Math.sin(an) * 2.75, q.id]; });
      if (opt.players.some(function (q) { return q.name === 'Oscar'; })) tr.visible = false;
    }
    var boats = PL.map(function (r) {
      var g = new T.Group(); scene.add(g); var c = new T.Color(r[1]).getHex(), wood = toon(0x8A5A34), body = toon(c);
      add(new T.BoxGeometry(1.25, 0.26, 0.74), body, -0.08, 0.2, 0, g);
      var bow = add(new T.CylinderGeometry(0.37, 0.37, 0.26, 3, 1), body, 0.62, 0.2, 0, g); bow.rotation.y = Math.PI / 6 + Math.PI / 2; bow.scale.set(1.25, 1, 1);
      add(new T.BoxGeometry(1.15, 0.06, 0.58), wood, -0.06, 0.3, 0, g);
      add(new T.BoxGeometry(0.2, 0.1, 0.62), wood, -0.1, 0.36, 0, g);
      add(new T.BoxGeometry(1.3, 0.05, 0.08), toon(0xF2EFE6), -0.05, 0.34, 0.37, g); add(new T.BoxGeometry(1.3, 0.05, 0.08), toon(0xF2EFE6), -0.05, 0.34, -0.37, g);
      var m = buildMii(T, grad, Object.assign({}, MII_TRAITS[r[0]] || { skin: '#E0B48A', hair: '#2B1B12' }, { shirt: r[1] })); m.scale.setScalar(0.62); m.position.set(-0.12, 0.3, 0); m.rotation.y = -Math.PI / 2; g.add(m);
      m.userData.legs.forEach(function (l) { l.rotation.x = -1.45; });
      var oars = [-1, 1].map(function (s) { var pv = new T.Group(); pv.position.set(0.05, 0.42, s * 0.38); g.add(pv); var o = add(new T.CylinderGeometry(0.03, 0.03, 1.3, 6), wood, 0, 0, s * 0.55, pv); o.rotation.x = Math.PI / 2 - s * 0.35; add(new T.BoxGeometry(0.06, 0.24, 0.12), wood, 0, -0.2, s * 1.15, pv); return pv; });
      return { id: r[4] || r[0], name: r[0], col: r[1], g: g, mii: m, oars: oars, home: new T.Vector2(r[2], r[3]), p: new T.Vector2(r[2], r[3]), v: new T.Vector2(), yaw: Math.atan2(r[3], -r[2]), out: false, pushed: false };
    });
    var BR = 0.62;
    /* scénario : chaque attaque = un attaquant fonce sur une victime et l'éjecte de la piscine */
    var LOOP = 23, GO = 2.4, PLAN = [['Bilal', 'Raphael', 3.4], ['Lancelot', 'Yohan', 6.6], ['Ael', 'Bilal', 9.8], ['Julien', 'Lancelot', 13.0], ['Julien', 'Ael', 16.4]];
    function B(n) { for (var i = 0; i < boats.length; i++) if (boats[i].name === n) return boats[i]; }
    function outDir(b) { var dx = PW / 2 - Math.abs(b.p.x), dz = PD / 2 - Math.abs(b.p.y); return dx < dz * 1.6 ? new T.Vector2(Math.sign(b.p.x) || 1, 0) : new T.Vector2(0, Math.sign(b.p.y) || 1); }
    function reset() { boats.forEach(function (b) { b.p.copy(b.home); b.v.set(0, 0); b.out = false; b.pushed = false; b.outT = 0; b.yaw = Math.atan2(b.home.y, -b.home.x); b.g.visible = true; }); }
    reset();
    if (opt.live) return liveArena();
    var last = {}, lastT = null, t0 = performance.now(), frameN = 0, msg = '';
    function ev(n) { if (!last[n]) { last[n] = 1; if (opt.onEvent) opt.onEvent(n); } }
    function frame(now) {
      if (!alive) return;
      var t = (now - t0) / 1000, u = t % LOOP, lp = Math.floor(t / LOOP);
      if (lp !== frame.lp) { frame.lp = lp; last = {}; reset(); lastT = null; msg = ''; }
      var dt = lastT == null ? 0 : Math.min(0.05, u - lastT); lastT = u;
      if (u > 0.4) ev('c3'); if (u > 1.1) ev('c2'); if (u > 1.8) ev('c1'); if (u > GO) ev('go');
      var count = u < 0.4 ? '' : u < 1.1 ? '3' : u < 1.8 ? '2' : u < GO ? '1' : u < GO + 0.8 ? 'GO !' : '';
      /* pilotage */
      var att = null; PLAN.forEach(function (pl) { if (u > pl[2] - 1.4 && u < pl[2] + 1.6 && !B(pl[1]).out) att = pl; });
      boats.forEach(function (b, i) {
        if (b.out) return;
        var acc = new T.Vector2();
        if (u > GO && !b.pushed) {
          if (att && b.name === att[0]) {
            var vic = B(att[1]), od = outDir(vic), aim = vic.p.clone().sub(od.clone().multiplyScalar(u < att[2] ? 1.6 : -0.5));
            var to = aim.sub(b.p), L = to.length(); if (L > 0.01) acc.add(to.multiplyScalar((u < att[2] ? 3.2 : 9) / L));
          } else if (!(att && b.name === att[1] && u > att[2] - 0.5)) {
            var ang = t * 0.45 + i * 1.05, R = 3.0 + Math.sin(t * 0.7 + i) * 0.5, tgt = new T.Vector2(Math.cos(ang) * R * 1.35, Math.sin(ang) * R * 0.8);
            var to2 = tgt.sub(b.p), L2 = to2.length(); if (L2 > 0.01) acc.add(to2.multiplyScalar(1.6 / L2));
          }
          /* bords : on évite de tomber tout seul */
          if (!b.pushed) { if (b.p.x > PW / 2 - 1.2) acc.x -= 4; if (b.p.x < -PW / 2 + 1.2) acc.x += 4; if (b.p.y > PD / 2 - 1.2) acc.y -= 4; if (b.p.y < -PD / 2 + 1.2) acc.y += 4; }
        }
        b.v.add(acc.multiplyScalar(dt)); b.v.multiplyScalar(b.pushed ? 0.995 : 0.975); var sp = b.v.length(), mx = b.pushed ? 7 : (att && b.name === att[0] && u > att[2] ? 5.5 : 2.2); if (sp > mx) b.v.multiplyScalar(mx / sp);
      });
      /* collisions entre barques et avec la bouée d'Hortense */
      for (var a = 0; a < boats.length; a++) {
        var A = boats[a]; if (A.out) continue;
        var dh = A.p.clone(); var lh = dh.length(); if (lh < HR + BR) { dh.multiplyScalar(1 / (lh || 1)); A.p.copy(dh.clone().multiplyScalar(HR + BR)); var vn = A.v.dot(dh); if (vn < 0) A.v.sub(dh.multiplyScalar(vn * 1.6)); }
        for (var c2 = a + 1; c2 < boats.length; c2++) {
          var C = boats[c2]; if (C.out) continue;
          var dd = C.p.clone().sub(A.p), l = dd.length();
          if (l < BR * 2 && l > 0.001) {
            dd.multiplyScalar(1 / l); var ov = BR * 2 - l; A.p.sub(dd.clone().multiplyScalar(ov / 2)); C.p.add(dd.clone().multiplyScalar(ov / 2));
            var rel = C.v.clone().sub(A.v).dot(dd);
            if (rel < 0) { A.v.add(dd.clone().multiplyScalar(rel * 0.9)); C.v.sub(dd.clone().multiplyScalar(rel * 0.9)); }
            if (att && u > att[2] - 0.3) {
              var vic2 = B(att[1]), at2 = B(att[0]);
              if ((A === vic2 && C === at2) || (C === vic2 && A === at2)) { if (!vic2.pushed) { vic2.pushed = true; vic2.v.copy(outDir(vic2).multiplyScalar(6.5)); at2.v.multiplyScalar(0.25); spray(vic2.p.x, vic2.p.y, u, 8); ev('hit_' + vic2.name); } }
            }
          }
        }
      }
      /* forcer la poussée si l'attaquant n'a pas touché à temps */
      PLAN.forEach(function (pl) { var vv = B(pl[1]); if (u > pl[2] + 1.4 && !vv.pushed && !vv.out) { vv.pushed = true; vv.v.copy(outDir(vv).multiplyScalar(6.5)); ev('hit_' + vv.name); } });
      /* déplacements, sortie de piscine */
      boats.forEach(function (b) {
        if (!b.out) {
          b.p.add(b.v.clone().multiplyScalar(dt));
          if (Math.abs(b.p.x) > PW / 2 - 0.15 || Math.abs(b.p.y) > PD / 2 - 0.15) {
            if (b.pushed) { b.out = true; b.outT = u; b.outFrom = b.p.clone(); b.outDir = outDir(b); splash(b.p.x, b.p.y, u); spray(b.p.x, b.p.y, u, 10); ev('out_' + b.name); msg = b.name.toUpperCase() + ' EST DEHORS !'; frame.msgT = u; }
            else { b.p.x = Math.max(-PW / 2 + 0.2, Math.min(PW / 2 - 0.2, b.p.x)); b.p.y = Math.max(-PD / 2 + 0.2, Math.min(PD / 2 - 0.2, b.p.y)); b.v.multiplyScalar(-0.3); }
          }
          var spd = b.v.length(); if (spd > 0.15) { var ty = Math.atan2(-b.v.y, b.v.x), dy = ty - b.yaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; b.yaw += dy * Math.min(1, dt * 6); }
          b.g.position.set(b.p.x, 0.02 + Math.sin(t * 2.2 + b.home.x) * 0.04, b.p.y); b.g.rotation.set(Math.sin(t * 1.8 + b.home.y) * 0.05, b.yaw, (b.pushed ? 0.25 : 0) + Math.sin(t * 2 + b.home.x) * 0.04);
          var row = u > GO ? Math.sin(t * (spd > 2.5 ? 14 : 8) + b.home.x) : 0; b.oars.forEach(function (o, k) { o.rotation.y = row * 0.6 * (k ? 1 : -1); o.rotation.x = (k ? -1 : 1) * (0.15 + Math.max(0, row) * 0.2); });
        } else {
          var q = Math.min(1, (u - b.outT) / 0.9), land = b.outFrom.clone().add(b.outDir.clone().multiplyScalar(2.3));
          var pp = b.outFrom.clone().lerp(land, q);
          b.g.position.set(pp.x, Math.sin(q * Math.PI) * 2.0 + q * 0.32, pp.y); b.g.rotation.set(0, b.yaw, q * Math.PI);
          if (q >= 1) b.g.rotation.z = Math.PI;
        }
      });
      var aliveN = boats.filter(function (b) { return !b.out; });
      if (aliveN.length === 1 && u > PLAN[PLAN.length - 1][2]) { var wn = aliveN[0]; ev('win'); msg = wn.name.toUpperCase() + ' GAGNE !'; frame.msgT = u; var to3 = new T.Vector2(-wn.p.x, -wn.p.y); if (to3.length() > HR + BR + 0.2) wn.v.add(to3.normalize().multiplyScalar(dt * 2)); if (wn.mii.userData.arm) { wn.mii.userData.arm.rotation.z = -2.5 + Math.sin(t * 9) * 0.4; wn.mii.userData.armL.rotation.z = 2.5 - Math.sin(t * 9) * 0.4; } }
      else boats.forEach(function (b) { if (b.mii.userData.arm) { b.mii.userData.arm.rotation.z = -0.2; b.mii.userData.armL.rotation.z = 0.2; b.mii.userData.arm.rotation.x = b.mii.userData.armL.rotation.x = -0.9; } });
      /* Hortense regarde l'action */
      hor.rotation.y = Math.sin(t * 0.6) * 1.2; hor.position.y = -0.32 + Math.sin(t * 1.5) * 0.03; ring.position.y = 0.2 + Math.sin(t * 1.5) * 0.03;
      if (hor.userData.arm) hor.userData.arm.rotation.z = aliveN.length === 1 && u > PLAN[PLAN.length - 1][2] ? -2.4 + Math.sin(t * 7) * 0.4 : -0.35;
      splashes.forEach(function (s0) { var a2 = (u - s0.t) / 1.2; s0.m.visible = a2 >= 0 && a2 < 1; if (s0.m.visible) { s0.m.scale.setScalar(0.6 + a2 * 4); s0.m.material.opacity = 0.8 * (1 - a2); } });
      drops.forEach(function (d0) { var a3 = u - d0.t; d0.m.visible = a3 >= 0 && a3 < 1.1; if (d0.m.visible) d0.m.position.set(d0.p.x + d0.v.x * a3, d0.p.y + d0.v.y * a3 - 4.9 * a3 * a3, d0.p.z + d0.v.z * a3); });
      waterT.offset.x = t * 0.03; waterT.offset.y = Math.sin(t * 0.5) * 0.02;
      red.visible = Math.sin(t * 6) > 0; bulbs.forEach(function (b, i) { b.visible = Math.sin(t * 3 + i) > -0.7; });
      if (u > (frame.msgT || 0) + 1.8 && !/GAGNE/.test(msg)) msg = '';
      if (opt.onArena && (frameN++ % 5 === 0)) opt.onArena({ count: count, msg: msg, alive: aliveN.map(function (b) { return b.name; }), out: boats.filter(function (b) { return b.out; }).sort(function (x, y) { return y.outT - x.outT; }).map(function (b) { return b.name; }) });
      renderer.render(scene, cam);
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return { dispose: function () { alive = false; cancelAnimationFrame(raf); scene.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(function (m) { if (m.map) m.map.dispose(); m.dispose(); }); }); renderer.dispose(); } };
    /* ---- mode en direct : les joueurs pilotent depuis leur téléphone ---- */
    function liveArena() {
      var GO = 3.2, WAVE = 45, END = 80, inp = {}, bots = opt.bots || {}, order = [], done = false, msg = '', msgT = 0, fn = 0, t0 = performance.now(), lastN = null;
      var fired = {};
      function ev(n, once) { if (once) { if (fired[n]) return; fired[n] = 1; } if (opt.onEvent) opt.onEvent(n); }
      boats.forEach(function (b) { b.gauge = 1; b.ramT = 0; b.stunT = 0; b.lastHit = null; b.aimT = 0; b.tgt = null; });
      function say(m, t) { msg = m; msgT = t; }
      function ctrl(b, t, dt) {
        var i = inp[b.id];
        if (!bots[b.id] && i) return { x: i.x, y: i.y, boost: i.b };
        /* petit robot pour les joueurs sans téléphone */
        b.aimT -= dt;
        if (!b.tgt || b.tgt.out || b.aimT <= 0) { var best = null, bd = 1e9; boats.forEach(function (o) { if (o === b || o.out) return; var d = o.p.distanceTo(b.p) + Math.random() * 3; if (d < bd) { bd = d; best = o; } }); b.tgt = best; b.aimT = 2 + Math.random() * 2; }
        if (!b.tgt) return { x: 0, y: 0 };
        var to = b.tgt.p.clone().sub(b.p), L = to.length() || 1; to.multiplyScalar(1 / L);
        var x = to.x * 0.8, y = to.y * 0.8;
        if (Math.abs(b.p.x) > PW / 2 - 1.5) x -= Math.sign(b.p.x) * 0.9; if (Math.abs(b.p.y) > PD / 2 - 1.3) y -= Math.sign(b.p.y) * 0.9;
        return { x: x, y: y, boost: L < 2.8 && b.gauge >= 1 && Math.random() < dt * 1.5 };
      }
      function hit(att, vic, dir, u) {
        vic.v.copy(dir.clone().multiplyScalar(7.2)); vic.stunT = 1.0; vic.lastHit = att.name; att.v.multiplyScalar(0.3); att.ramT = 0;
        spray(vic.p.x, vic.p.y, u, 8); ev('hit');
        say(att.name.toUpperCase() + ' CHARGE ' + vic.name.toUpperCase() + ' !', u);
      }
      function frame(now) {
        if (!alive) return;
        var u = (now - t0) / 1000, t = u, dt = lastN == null ? 0 : Math.min(0.05, u - lastN); lastN = u;
        if (u > 0.5) ev('c3', 1); if (u > 1.4) ev('c2', 1); if (u > 2.3) ev('c1', 1); if (u > GO) ev('go', 1);
        var count = u < 0.5 ? '' : u < 1.4 ? '3' : u < 2.3 ? '2' : u < GO ? '1' : u < GO + 0.8 ? 'GO !' : '';
        var wave = !done && u > WAVE, play = u > GO && !done;
        if (wave) { ev('wave', 1); if (!fired.waveMsg) { fired.waveMsg = 1; say('HORTENSE FAIT DES VAGUES !', u); } }
        boats.forEach(function (b) {
          if (b.out) return;
          b.gauge = Math.min(1, b.gauge + dt / 2.6); b.ramT = Math.max(0, b.ramT - dt); b.stunT = Math.max(0, b.stunT - dt);
          if (!play) { b.v.multiplyScalar(0.9); return; }
          var c = ctrl(b, t, dt), acc = new T.Vector2(c.x || 0, c.y || 0); if (acc.length() > 1) acc.normalize();
          if (b.stunT <= 0) b.v.add(acc.clone().multiplyScalar(7 * dt));
          if (c.boost && b.gauge >= 1 && b.stunT <= 0) {
            var dir = acc.length() > 0.2 ? acc.clone().normalize() : new T.Vector2(Math.cos(b.yaw), -Math.sin(b.yaw));
            b.v.copy(dir.multiplyScalar(7.5)); b.ramT = 0.55; b.gauge = 0; ev('boost');
          }
          if (wave) { var od = b.p.clone(), lo = od.length() || 1; b.v.add(od.multiplyScalar(dt * (0.9 + (u - WAVE) * 0.06) / lo)); }
          b.v.multiplyScalar(b.stunT > 0 || b.ramT > 0 ? 0.99 : 0.965);
          var sp = b.v.length(), mx = b.stunT > 0 ? 8 : b.ramT > 0 ? 7.5 : 2.9; if (sp > mx) b.v.multiplyScalar(mx / sp);
        });
        for (var a = 0; a < boats.length; a++) {
          var A = boats[a]; if (A.out) continue;
          var dh = A.p.clone(), lh = dh.length(); if (lh < HR + BR) { dh.multiplyScalar(1 / (lh || 1)); A.p.copy(dh.clone().multiplyScalar(HR + BR)); var vn = A.v.dot(dh); if (vn < 0) A.v.sub(dh.multiplyScalar(vn * 1.6)); }
          for (var c2 = a + 1; c2 < boats.length; c2++) {
            var C = boats[c2]; if (C.out) continue;
            var dd = C.p.clone().sub(A.p), l = dd.length();
            if (l < BR * 2 && l > 0.001) {
              dd.multiplyScalar(1 / l); var ov = BR * 2 - l; A.p.sub(dd.clone().multiplyScalar(ov / 2)); C.p.add(dd.clone().multiplyScalar(ov / 2));
              var aR = A.ramT > 0 && A.v.dot(dd) > 1.5, cR = C.ramT > 0 && C.v.dot(dd) < -1.5;
              if (aR && !cR) hit(A, C, dd, u);
              else if (cR && !aR) hit(C, A, dd.clone().negate(), u);
              else { var rel = C.v.clone().sub(A.v).dot(dd); if (rel < 0) { A.v.add(dd.clone().multiplyScalar(rel * 0.9)); C.v.sub(dd.clone().multiplyScalar(rel * 0.9)); if (aR && cR) { A.stunT = C.stunT = 0.5; A.ramT = C.ramT = 0; ev('hit'); } else if (rel < -1) ev('bump'); } }
            }
          }
        }
        boats.forEach(function (b) {
          if (!b.out) {
            b.p.add(b.v.clone().multiplyScalar(dt));
            if (Math.abs(b.p.x) > PW / 2 - 0.15 || Math.abs(b.p.y) > PD / 2 - 0.15) {
              if (b.stunT > 0 || wave || b.v.length() > 5) {
                b.out = true; b.outT = u; b.outFrom = b.p.clone(); b.outDir = outDir(b); order.push(b.id);
                splash(b.p.x, b.p.y, u); spray(b.p.x, b.p.y, u, 10); ev('out');
                say(b.name.toUpperCase() + ' EST À L\'EAU !' + (b.lastHit && b.stunT > 0 ? ' (merci ' + b.lastHit + ')' : ''), u);
                if (opt.onOut) opt.onOut(b.id);
              } else { b.p.x = Math.max(-PW / 2 + 0.2, Math.min(PW / 2 - 0.2, b.p.x)); b.p.y = Math.max(-PD / 2 + 0.2, Math.min(PD / 2 - 0.2, b.p.y)); b.v.multiplyScalar(-0.3); }
            }
            var spd = b.v.length(); if (spd > 0.15) { var ty = Math.atan2(-b.v.y, b.v.x), dy = ty - b.yaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; b.yaw += dy * Math.min(1, dt * 6); }
            b.g.position.set(b.p.x, 0.02 + Math.sin(t * 2.2 + b.home.x) * 0.04, b.p.y); b.g.rotation.set(Math.sin(t * 1.8 + b.home.y) * 0.05 + (wave ? Math.sin(t * 4 + b.home.x) * 0.08 : 0), b.yaw, (b.stunT > 0 ? 0.3 : 0) + Math.sin(t * 2 + b.home.x) * 0.04);
            var row = play ? Math.sin(t * (spd > 2.5 ? 14 : 8) + b.home.x) : 0; b.oars.forEach(function (o, k) { o.rotation.y = row * 0.6 * (k ? 1 : -1); o.rotation.x = (k ? -1 : 1) * (0.15 + Math.max(0, row) * 0.2); });
            if (b.mii.userData.arm) { b.mii.userData.arm.rotation.z = done ? -2.5 + Math.sin(t * 9) * 0.4 : -0.2; b.mii.userData.armL.rotation.z = done ? 2.5 - Math.sin(t * 9) * 0.4 : 0.2; if (!done) b.mii.userData.arm.rotation.x = b.mii.userData.armL.rotation.x = -0.9; }
          } else {
            var q = Math.min(1, (u - b.outT) / 0.9), land = b.outFrom.clone().add(b.outDir.clone().multiplyScalar(2.3)), pp = b.outFrom.clone().lerp(land, q);
            b.g.position.set(pp.x, Math.sin(q * Math.PI) * 2.0 + q * 0.32, pp.y); b.g.rotation.set(0, b.yaw, q * Math.PI);
          }
        });
        var aliveB = boats.filter(function (b) { return !b.out; });
        if (!done && u > GO && (aliveB.length <= 1 || u > END)) {
          done = true; ev('win'); say(aliveB.length === 1 ? aliveB[0].name.toUpperCase() + ' GAGNE !' : aliveB.length ? 'TEMPS ÉCOULÉ !' : 'TOUT LE MONDE À L\'EAU !', u); msgT = 1e9;
          if (opt.onEnd) opt.onEnd({ alive: aliveB.map(function (b) { return b.id; }), out: order.slice() });
        }
        hor.rotation.y = Math.sin(t * 0.6) * 1.2; hor.position.y = -0.32 + Math.sin(t * (wave ? 4 : 1.5)) * (wave ? 0.1 : 0.03); ring.position.y = hor.position.y + 0.52;
        if (hor.userData.arm) hor.userData.arm.rotation.z = wave || done ? -2.4 + Math.sin(t * 7) * 0.4 : -0.35;
        splashes.forEach(function (s0) { var a2 = (u - s0.t) / 1.2; s0.m.visible = a2 >= 0 && a2 < 1; if (s0.m.visible) { s0.m.scale.setScalar(0.6 + a2 * 4); s0.m.material.opacity = 0.8 * (1 - a2); } });
        drops.forEach(function (d0) { var a3 = u - d0.t; d0.m.visible = a3 >= 0 && a3 < 1.1; if (d0.m.visible) d0.m.position.set(d0.p.x + d0.v.x * a3, d0.p.y + d0.v.y * a3 - 4.9 * a3 * a3, d0.p.z + d0.v.z * a3); });
        waterT.offset.x = t * (wave ? 0.12 : 0.03); waterT.offset.y = Math.sin(t * (wave ? 2 : 0.5)) * (wave ? 0.08 : 0.02);
        red.visible = Math.sin(t * 6) > 0; bulbs.forEach(function (b, i) { b.visible = Math.sin(t * 3 + i) > -0.7; });
        if (u > msgT + 2) msg = '';
        if (opt.onArena && (fn++ % 6 === 0)) opt.onArena({ count: count, msg: msg, wave: wave, left: play ? Math.max(0, Math.ceil((wave ? END : WAVE) - u)) : 0, alive: aliveB.map(function (b) { return b.id; }), out: order.slice(), gauge: boats.reduce(function (o, b) { o[b.id] = b.gauge; return o; }, {}) });
        renderer.render(scene, cam);
        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);
      return {
        sync: function () {},
        input: function (id, v) { inp[id] = v; },
        setBots: function (bb) { bots = bb || {}; },
        dispose: function () { alive = false; cancelAnimationFrame(raf); scene.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(function (m) { if (m.map) m.map.dispose(); m.dispose(); }); }); renderer.dispose(); }
      };
    }
  }
  /* ---------- Mini-jeu « Pipi schlass » : intro immeuble puis couloir à portes ---------- */
  function mountSchlass(canvas, opt) {
    var T = window.THREE, Wd = opt.width || 1280, Ht = opt.height || 720, alive = true, raf = 0;
    var renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(Wd, Ht, false);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    var scene = new T.Scene(); scene.background = new T.Color(0x111633); scene.fog = new T.Fog(0x111633, 40, 90);
    var cam = new T.PerspectiveCamera(46, Wd / Ht, 0.05, 300);
    var grad = new T.DataTexture(new Uint8Array([110, 185, 255]), 3, 1, T.LuminanceFormat); grad.minFilter = grad.magFilter = T.NearestFilter; grad.needsUpdate = true;
    var MC = {};
    function toon(c) { if (!MC[c]) MC[c] = new T.MeshToonMaterial({ color: c, gradientMap: grad }); return MC[c]; }
    function basic(c, o) { return new T.MeshBasicMaterial({ color: c, transparent: o != null, opacity: o == null ? 1 : o, depthWrite: o == null }); }
    function add(g, m, x, y, z, par) { var o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; (par || scene).add(o); return o; }
    function ctex(w, h, draw) { var c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); var t = new T.CanvasTexture(c); t.anisotropy = 4; return t; }
    function E(q) { q = Math.max(0, Math.min(1, q)); return q * q * (3 - 2 * q); }
    function L(a, b, q) { return a + (b - a) * q; }
    function sprite(txt, col, w) { var CW = txt.length > 4 ? 640 : 256; var tx = ctex(CW, 128, function (g, W, H) { g.font = '900 92px Bungee, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 14; g.strokeStyle = '#07080F'; g.strokeText(txt, W / 2, H / 2 + 6); g.fillStyle = col; g.fillText(txt, W / 2, H / 2 + 6); }); var sp = new T.Sprite(new T.SpriteMaterial({ map: tx, depthTest: false })); sp.scale.set(w, w * 128 / CW, 1); sp.renderOrder = 9; scene.add(sp); return sp; }

    scene.add(new T.HemisphereLight(0xa8b4ff, 0x30283a, 0.75));
    var sun = new T.DirectionalLight(0xffe6c8, 0.7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    var sc = sun.shadow.camera; sc.left = -14; sc.right = 14; sc.top = 14; sc.bottom = -14; sc.far = 80; scene.add(sun); scene.add(sun.target);

    /* ===== Décor 1 : la rue et l'immeuble ===== */
    var ground = add(new T.PlaneGeometry(80, 60), toon(0x2B2F45), 0, 0, 0); ground.rotation.x = -Math.PI / 2; ground.castShadow = false;
    var walk = add(new T.BoxGeometry(30, 0.16, 4), toon(0x8C8FA3), 0, 0.08, 5.5); walk.castShadow = false;
    for (var lm = 0; lm < 8; lm++) add(new T.BoxGeometry(1.4, 0.02, 0.18), basic(0xF2EFE6), -12 + lm * 3.6, 0.01, 10.5);
    var BW = 8, BH = 14, BD = 6;
    add(new T.BoxGeometry(BW, BH, BD), toon(0xC9A27E), 0, BH / 2, 0);
    add(new T.BoxGeometry(BW + 0.4, 0.5, BD + 0.4), toon(0x8E6B50), 0, BH + 0.25, 0);
    for (var wy = 0; wy < 6; wy++) for (var wx = 0; wx < 4; wx++) { var lit = (wx * 7 + wy * 3) % 5 < 3; add(new T.PlaneGeometry(1.1, 1.3), basic(lit ? 0xFFD58A : 0x2A2D48), -2.7 + wx * 1.8, 3.4 + wy * 1.8, BD / 2 + 0.01).castShadow = false; }
    add(new T.PlaneGeometry(1.5, 2.4), basic(0x3A2418), 1.8, 1.36, BD / 2 + 0.02).castShadow = false;
    var lamp = new T.PointLight(0xffc070, 1.2, 14, 2); lamp.position.set(5, 4.5, 6); scene.add(lamp);
    add(new T.CylinderGeometry(0.08, 0.1, 4.6, 8), toon(0x3A3D5C), 5.6, 2.3, 6.6); add(new T.SphereGeometry(0.3, 10, 8), basic(0xFFE0A0), 5.3, 4.6, 6.6);
    /* Lancelot sur le toit */
    var lan = buildMii(T, grad, Object.assign({}, MII_TRAITS.Lancelot, { shirt: '#FFD36B' })); lan.position.set(-1.6, BH + 0.5, BD / 2 - 0.25); scene.add(lan);
    var swS = buildMii(T, grad, { skin: '#F2D2B8', hair: '#D9B26A', hs: 'side', mouth: 'neutral', beard: 'stubble', shirt: '#006AA7', pants: '#2B3350' });
    function cross(m) { add(new T.BoxGeometry(0.2, 0.045, 0.01), basic(0xFECC02), 0, 0.66, 0.145, m).castShadow = false; add(new T.BoxGeometry(0.045, 0.2, 0.01), basic(0xFECC02), -0.035, 0.66, 0.145, m).castShadow = false; }
    cross(swS); swS.scale.setScalar(1.15); scene.add(swS);
    var STREET = new T.Vector3(-1.6, 0.16, BD / 2 + 3.6);
    var drops = []; for (var d = 0; d < 46; d++) { var dm = new T.Mesh(new T.SphereGeometry(0.07, 6, 5), basic(0xF5E04A)); scene.add(dm); drops.push(dm); }
    var puddle = add(new T.CircleGeometry(0.9, 24), basic(0xF5E04A, 0.75), STREET.x, 0.18, STREET.z + 0.2); puddle.rotation.x = -Math.PI / 2; puddle.castShadow = false;
    var bang = sprite('!!', '#FF4D5E', 1.6);
    var laugh = sprite('HAHA', '#FFD36B', 2.0);

    /* ===== Décor 2 : le dernier étage, couloir + 4 pièces (murs bas façon maquette) ===== */
    var X0 = 70, Z0 = 0, DOORS = [-6, -2, 2, 6];
    function fadd(g, m, x, y, z) { return add(g, m, X0 + x, y, Z0 + z); }
    var fl = fadd(new T.PlaneGeometry(18, 9), toon(0x6B4A3A), 0, 0.01, -0.6); fl.rotation.x = -Math.PI / 2; fl.castShadow = false;
    var cor = fadd(new T.PlaneGeometry(17, 2.8), toon(0x8C2F3A), 0, 0.02, 1.35); cor.rotation.x = -Math.PI / 2; cor.castShadow = false;
    var roomCols = [0x5A6B9A, 0x4F8A6B, 0x9A6B5A, 0x7A5A9A];
    DOORS.forEach(function (dx, i) { var rf = fadd(new T.PlaneGeometry(3.85, 3.85), toon(roomCols[i]), dx, 0.02, -2.0); rf.rotation.x = -Math.PI / 2; rf.castShadow = false; });
    var WH = 1.35, wallM = toon(0xEDE0CF), trimM = toon(0xB8574A);
    fadd(new T.BoxGeometry(16.3, WH, 0.15), wallM, 0, WH / 2, -4.0);
    [-8, -4, 0, 4, 8].forEach(function (x) { fadd(new T.BoxGeometry(0.15, WH, 4.0), wallM, x, WH / 2, -2.0); });
    [-8, -4, 0, 4, 8].forEach(function (x, i) {
      if (i < 4) { var a = x, b = DOORS[i] - 0.6; fadd(new T.BoxGeometry(b - a, WH, 0.15), wallM, (a + b) / 2, WH / 2, 0); }
      if (i > 0) { var a2 = DOORS[i - 1] + 0.6, b2 = x; fadd(new T.BoxGeometry(b2 - a2, WH, 0.15), wallM, (a2 + b2) / 2, WH / 2, 0); }
    });
    fadd(new T.BoxGeometry(16.3, 0.08, 0.2), trimM, 0, WH, 0);
    var doors = DOORS.map(function (dx, i) {
      var pv = new T.Group(); pv.position.set(X0 + dx - 0.6, 0, Z0); scene.add(pv);
      var pn = add(new T.BoxGeometry(1.2, WH - 0.05, 0.08), toon(0x8A5A34), 0.6, (WH - 0.05) / 2, 0, pv);
      add(new T.SphereGeometry(0.05, 8, 6), toon(0xFFD36B), 1.05, 0.65, 0.07, pv);
      var num = sprite(String(i + 1), '#FFD36B', 1.1); num.position.set(X0 + dx, WH + 0.75, Z0 + 0.1);
      return { pv: pv, pn: pn, x: dx };
    });
    var bulbs = []; for (var b = 0; b < 4; b++) { var bl = new T.PointLight(0xffd8a0, 0.5, 8, 2); bl.position.set(X0 + DOORS[b], 3, Z0 - 2); scene.add(bl); bulbs.push(bl); }

    /* joueurs */
    var NAMES = ['Yohan', 'Bilal', 'Oscar', 'Lancelot', 'Ael', 'Julien', 'Raphael'];
    var COL = { Yohan: '#3EE6E0', Bilal: '#2ECC71', Oscar: '#A8ABC4', Lancelot: '#FFD36B', Ael: '#FF9F43', Julien: '#4DA3FF', Raphael: '#FF3E8A' };
    var P = NAMES.map(function (n, i) {
      var m = buildMii(T, grad, Object.assign({}, MII_TRAITS[n], { shirt: COL[n] })); m.userData.auto = true; scene.add(m);
      var stars = new T.Group(); m.add(stars); stars.position.y = 1.18; stars.visible = false;
      for (var k = 0; k < 5; k++) { var st = new T.Mesh(new T.OctahedronGeometry(0.06), basic(0xFFE14D)); st.position.set(Math.cos(k / 5 * 6.28) * 0.24, 0, Math.sin(k / 5 * 6.28) * 0.24); stars.add(st); }
      return { name: n, m: m, stars: stars, start: new T.Vector2(-4.8 + i * 1.6, 1.7) };
    });
    var sw = buildMii(T, grad, { skin: '#F2D2B8', hair: '#D9B26A', hs: 'side', mouth: 'neutral', beard: 'stubble', shirt: '#006AA7', pants: '#2B3350' });
    cross(sw); sw.scale.setScalar(1.2); scene.add(sw);
    var knife = new T.Group(); sw.userData.arm.add(knife); knife.position.set(0, -0.36, 0.02);
    add(new T.BoxGeometry(0.05, 0.12, 0.06), toon(0x2A1C14), 0, -0.03, 0, knife); add(new T.BoxGeometry(0.02, 0.26, 0.07), toon(0xDDE3EE), 0, -0.21, 0.01, knife);
    var puffs = []; for (var pf = 0; pf < 10; pf++) { var pm = new T.Mesh(new T.SphereGeometry(0.3, 10, 8), basic(0xffffff, 0.8)); pm.visible = false; scene.add(pm); puffs.push(pm); }
    var stabFx = sprite('SCHLASS !', '#FF4D5E', 4.2);

    /* ===== mode « vrai jeu » : la scène suit les vrais choix des joueurs ===== */
    if (opt.live) {
      P.forEach(function (p) { scene.remove(p.m); });
      function tagS(txt, col) { var c = document.createElement('canvas'), g = c.getContext('2d'); g.font = '900 64px Bungee, Impact, sans-serif'; var w = Math.ceil(g.measureText(txt).width) + 30; c.width = w; c.height = 90; g.font = '900 64px Bungee, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 12; g.strokeStyle = '#07080F'; g.lineJoin = 'round'; g.strokeText(txt, w / 2, 48); g.fillStyle = col; g.fillText(txt, w / 2, 48); var tx = new T.CanvasTexture(c); var sp = new T.Sprite(new T.SpriteMaterial({ map: tx, depthTest: false, transparent: true })); sp.scale.set(0.3 * w / 90, 0.3, 1); sp.renderOrder = 9; scene.add(sp); return sp; }
      var NP = (opt.players || []).length, SP = Math.min(1.6, 13 / Math.max(1, NP));
      var LP = (opt.players || []).map(function (pl, i) {
        var tr = {}, src = MII_TRAITS[pl.name] || {}; for (var k in src) tr[k] = src[k]; tr.shirt = pl.color;
        var m = buildMii(T, grad, tr); m.userData.auto = true; scene.add(m); m.visible = false;
        var st = new T.Group(); m.add(st); st.position.y = 1.18; st.visible = false;
        for (var k2 = 0; k2 < 5; k2++) { var o = new T.Mesh(new T.OctahedronGeometry(0.06), basic(0xFFE14D)); o.position.set(Math.cos(k2 / 5 * 6.28) * 0.24, 0, Math.sin(k2 / 5 * 6.28) * 0.24); st.add(o); }
        var home = new T.Vector2((i - (NP - 1) / 2) * SP, 1.7);
        return { id: pl.id, m: m, stars: st, tag: tagS(pl.name, pl.color), home: home, pos: home.clone(), door: null, pts: null, walkT: 0, dead: false, hitT: -1 };
      });
      var LV = {}, roundT = -1, swT = -1, swDoor = null, endT = -1, lastDoorsKey = '', lastRound = 0, startT = performance.now();
      function liveSync(v) {
        LV = v;
        var key = v.doors ? JSON.stringify(v.doors) : '';
        if (v.round !== lastRound) { lastRound = v.round; }
        if (key !== lastDoorsKey) {
          lastDoorsKey = key;
          if (v.doors) {
            /* chacun file vers sa porte */
            var groups = [[], [], [], []];
            LP.forEach(function (p) { if (!p.dead && v.doors[p.id]) groups[v.doors[p.id] - 1].push(p); });
            groups.forEach(function (gr, d) { gr.forEach(function (p, k) { var tgt = slot(d, k, gr.length); p.pts = path(p.pos.clone(), tgt, p.door, d); p.door = d; p.pos = tgt; p.walkT = 0; }); });
            roundT = 0; swT = -1; swDoor = null;
          } else {
            /* nouvelle manche : les survivants ressortent dans le couloir */
            LP.forEach(function (p) { if (p.dead) return; if (p.door != null) { p.pts = [p.pos.clone(), new T.Vector2(DOORS[p.door], -0.5), new T.Vector2(DOORS[p.door], 0.9), p.home.clone()]; } else p.pts = [p.pos.clone(), p.home.clone()]; p.pos = p.home.clone(); p.door = null; p.walkT = 0; });
            roundT = -1; swT = -1; swDoor = null;
          }
        }
        if (v.sw && swDoor == null && v.doors) { swDoor = v.sw - 1; swT = 0; LP.forEach(function (p) { if (!p.dead && p.door === swDoor) p.hitT = 0; }); }
        if (v.end && endT < 0) {
          endT = 0; var surv = LP.filter(function (p) { return !p.dead && p.hitT < 0; });
          surv.forEach(function (p, si) { var tgt = new T.Vector2((si - (surv.length - 1) / 2) * 1.3, 1.5); p.pts = p.door != null ? [p.pos.clone(), new T.Vector2(DOORS[p.door], -0.5), new T.Vector2(DOORS[p.door], 0.9), tgt] : [p.pos.clone(), tgt]; p.pos = tgt; p.door = null; p.walkT = 0; });
        }
      }
      var lastNow2 = null, allLive = LP.map(function (p) { return p.m; }).concat([sw]);
      function liveFrame(now) {
        if (!alive) return;
        var dt = lastNow2 == null ? 0.016 : Math.max(0.001, Math.min(0.05, (now - lastNow2) / 1000)); lastNow2 = now;
        var u = (now - startT) / 1000;
        bang.visible = laugh.visible = stabFx.visible = false;
        if (u < INTRO) {
          /* intro de la maquette : Lancelot fait pipi depuis le toit, le Suédois monte */
          sun.position.set(10, 24, 14); sun.target.position.set(0, 0, 3);
          lan.userData.arm.rotation.x = lan.userData.armL.rotation.x = -0.5; lan.userData.arm.rotation.z = -0.25; lan.userData.armL.rotation.z = 0.25;
          var peeOn = u > 0.6 && u < 3.8;
          if (u > 0.6) ev('pee');
          var p0 = new T.Vector3(lan.position.x, lan.position.y + 0.42, lan.position.z + 0.22), p1 = new T.Vector3(STREET.x, STREET.y + 1.25, STREET.z - 0.05);
          drops.forEach(function (dm, i) { var q = ((u * 0.9 + i / drops.length) % 1); dm.visible = peeOn && (u - 0.6) > q * 1.1; dm.position.set(L(p0.x, p1.x, q), L(p0.y, p1.y, q * q) + Math.sin(q * Math.PI) * 0.6, L(p0.z, p1.z, Math.sqrt(q))); });
          puddle.visible = u > 1.6; puddle.scale.setScalar(Math.min(1, (u - 1.6) / 1.6) + 0.01);
          if (u > 3.9) { laugh.visible = u < 6.2; laugh.position.set(lan.position.x, lan.position.y + 1.9, lan.position.z); lan.userData.head.rotation.x = Math.sin(u * 18) * 0.12; ev('laugh'); }
          swS.visible = true;
          if (u < 3.8) { swS.position.copy(STREET); swS.rotation.y = 0.5; swS.userData.head.rotation.x = u > 1.2 ? -0.1 : 0; }
          else if (u < 4.9) { swS.position.copy(STREET); swS.rotation.y = Math.PI; swS.userData.head.rotation.x = -0.7; swS.userData.arm.rotation.z = -2.6 + Math.sin(u * 20) * 0.3; bang.visible = true; bang.position.set(STREET.x, STREET.y + 2.2, STREET.z); ev('angry'); }
          else { var q2 = E((u - 4.9) / 1.4); swS.userData.head.rotation.x = 0; swS.userData.arm.rotation.z = 0; swS.position.set(L(STREET.x, 1.8, q2), STREET.y, L(STREET.z, BD / 2 + 0.2, q2)); swS.visible = u < 6.4; ev('run'); }
          miiStep([swS], cam, dt, _mv);
          if (u < 3.8) setCam(17, 10.5, 22, -1.5, 8.6, 3);
          else if (u < 4.9) setCam(4.5, 2.2, 13, STREET.x, 1.6, STREET.z);
          else { var q3 = E((u - 4.9) / 2.2); setCam(L(4.5, 9, q3), L(2.2, 10, q3), L(13, 16, q3), 0, L(1.6, 12, q3), 2); }
          LP.forEach(function (p) { p.m.visible = false; p.tag.visible = false; }); sw.visible = false;
        } else {
          swS.visible = false; drops.forEach(function (dm) { dm.visible = false; });
          sun.position.set(X0 + 6, 18, 10); sun.target.position.set(X0, 0, -1);
          setCam(X0 + 1.3, 12.6, Z0 + 10.2, X0 + 1.3, 0, Z0 - 1.4);
          if (roundT >= 0) roundT += dt; if (swT >= 0) swT += dt; if (endT >= 0) endT += dt;
          /* portes : ouvertes au choix, fermées une fois tout le monde caché, rouvertes après le coup */
          var open = 1;
          if (roundT >= 0 && endT < 0) open = roundT < 2.6 ? 1 : roundT < 3.0 ? 1 - E((roundT - 2.6) / 0.4) : 0;
          if (swT > 2.9) open = E((swT - 2.9) / 0.5);
          doors.forEach(function (d0, i) { var shake = (i === swDoor && swT > 0.2 && swT < 0.8) ? Math.sin(swT * 60) * 0.06 : 0; d0.pv.rotation.y = -1.7 * open + shake; });
          LP.forEach(function (p, i) {
            var m = p.m; m.visible = !p.dead; p.tag.visible = !p.dead; if (p.dead) return;
            p.walkT += dt; var pos = p.pts ? along(p.pts, E(p.walkT / 2.4)) : p.pos;
            m.position.set(X0 + pos.x, 0, Z0 + pos.y); m.rotation.x = 0; m.scale.setScalar(1); p.stars.visible = false; m.userData.auto = true;
            m.userData.arm.rotation.z = -0.15; m.userData.armL.rotation.z = 0.15;
            if (p.hitT >= 0) {
              p.hitT += dt; var h = p.hitT - 0.6; m.userData.auto = false;
              if (h > 0) { m.position.y = Math.max(0, Math.sin(Math.min(1, h / 0.5) * Math.PI) * 0.5); m.rotation.x = -1.45 * E((h - 0.2) / 0.5); m.position.y += 0.12 * E((h - 0.2) / 0.5); p.stars.visible = h > 0.5; p.stars.rotation.y = u * 5; ev('hit_' + p.id + lastRound); }
              if (h > 1.8) m.scale.setScalar(Math.max(0.001, 1 - (h - 1.8) / 0.6));
              if (h > 2.4) { p.dead = true; m.visible = false; p.tag.visible = false; }
            }
            if (endT > 2.2) { m.position.y = Math.abs(Math.sin(u * 7 + i)) * 0.35; m.userData.arm.rotation.z = -2.6; m.userData.armL.rotation.z = 2.6; m.userData.auto = false; m.rotation.y = 0; }
            p.tag.position.set(m.position.x, m.position.y + 1.55, m.position.z);
          });
          /* le Suédois */
          var appear = swT >= 0 && swT < 3.0 && swDoor != null;
          sw.visible = appear; sw.userData.auto = false;
          if (appear) {
            var sx = X0 + DOORS[swDoor];
            sw.position.set(sx + 0.15, 0, Z0 + 0.75); sw.rotation.y = Math.PI + 0.35;
            var hk = swT - 0.3, thrust = hk > 0 && hk < 0.9 ? Math.sin(Math.min(1, hk / 0.9) * Math.PI) : 0;
            sw.userData.arm.rotation.x = -0.4 - thrust * 1.3; sw.userData.arm.rotation.z = 0;
            ev('poof_' + lastRound);
            if (swT > 0.6) { ev('stab_' + lastRound); stabFx.visible = swT < 1.8; stabFx.position.set(sx, 2.7, Z0 + 0.4); }
            if (swT > 1.8) sw.userData.head.rotation.z = Math.sin(u * 16) * 0.12;
          }
          puffs.forEach(function (pm, k) {
            var a = swT >= 0 && swT < 0.7 ? swT : (swT > 3.0 && swT < 3.7 ? swT - 3.0 : -1);
            pm.visible = a >= 0 && swDoor != null; if (!pm.visible) return;
            var sx2 = X0 + DOORS[swDoor], ang = k / puffs.length * 6.28; pm.position.set(sx2 + Math.cos(ang) * (0.3 + a * 1.2), 0.5 + (k % 3) * 0.3 + a * 0.6, Z0 + 0.75 + Math.sin(ang) * (0.3 + a * 0.8)); pm.scale.setScalar(0.6 + a); pm.material.opacity = 0.85 * (1 - a / 0.7);
          });
          if (endT > 2.2) ev('win');
          miiStep(allLive.filter(function (m) { return m.visible && m.userData.auto; }), cam, dt, _mv);
        }
        renderer.render(scene, cam);
        raf = requestAnimationFrame(liveFrame);
      }
      var last = {}, _mv = new T.Vector3();
      function ev(n) { if (!last[n]) { last[n] = 1; if (opt.onEvent) opt.onEvent(n); } }
      function setCam(ex, ey, ez, lx, ly, lz) { cam.position.set(ex, ey, ez); cam.lookAt(lx, ly, lz); }
      var INTRO = 7.4;
      raf = requestAnimationFrame(liveFrame);
      return { sync: liveSync, dispose: function () { alive = false; cancelAnimationFrame(raf); scene.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(function (m) { if (m.map) m.map.dispose(); m.dispose(); }); }); renderer.dispose(); } };
    }

    /* scénario : porte choisie par chacun à chaque manche, et porte du Suédois */
    var ROUNDS = [
      { pick: { Yohan: 0, Bilal: 2, Oscar: 1, Lancelot: 3, Ael: 2, Julien: 0, Raphael: 1 }, sw: 2 },
      { pick: { Yohan: 3, Oscar: 0, Lancelot: 1, Julien: 2, Raphael: 3 }, sw: 3 },
      { pick: { Oscar: 2, Lancelot: 0, Julien: 1 }, sw: 0 }
    ];
    var INTRO = 7.4, RL = 7.5, END = INTRO + RL * 3, LOOP = END + 4.6;
    function slot(door, k, n) { return new T.Vector2(DOORS[door] + (k - (n - 1) / 2) * 0.62, -2.3 + (k % 2) * 0.55); }
    /* positions de chaque joueur à la fin de chaque manche */
    var hist = P.map(function () { return []; }), outAt = {};
    ROUNDS.forEach(function (R, r) {
      var groups = [[], [], [], []];
      NAMES.forEach(function (n) { if (n in R.pick) groups[R.pick[n]].push(n); });
      NAMES.forEach(function (n, i) { if (n in R.pick) { var gi = R.pick[n]; hist[i][r] = slot(gi, groups[gi].indexOf(n), groups[gi].length); if (gi === R.sw) outAt[n] = r; } });
    });
    function path(a, b, fromDoor, toDoor) {
      var pts = [a.clone()];
      if (fromDoor != null) { pts.push(new T.Vector2(DOORS[fromDoor], -0.5)); pts.push(new T.Vector2(DOORS[fromDoor], 0.9)); }
      if (fromDoor !== toDoor || fromDoor == null) { pts.push(new T.Vector2(DOORS[toDoor], 0.9)); pts.push(new T.Vector2(DOORS[toDoor], -0.5)); }
      pts.push(b.clone()); return pts;
    }
    function along(pts, f) { var tot = 0, seg = []; for (var i = 1; i < pts.length; i++) { var l = pts[i].distanceTo(pts[i - 1]); seg.push(l); tot += l; } var d = f * tot; for (var j = 0; j < seg.length; j++) { if (d <= seg[j] || j === seg.length - 1) return pts[j].clone().lerp(pts[j + 1], seg[j] ? Math.min(1, d / seg[j]) : 1); d -= seg[j]; } return pts[pts.length - 1].clone(); }
    function doorOf(n, r) { return r >= 0 && ROUNDS[r] && (n in ROUNDS[r].pick) ? ROUNDS[r].pick[n] : null; }

    var last = {}, lastT = null, t0 = performance.now(), frameN = 0, _mv = new T.Vector3(), allM = P.map(function (p) { return p.m; }).concat([sw]);
    function ev(n) { if (!last[n]) { last[n] = 1; if (opt.onEvent) opt.onEvent(n); } }
    function setCam(ex, ey, ez, lx, ly, lz) { cam.position.set(ex, ey, ez); cam.lookAt(lx, ly, lz); }
    function frame(now) {
      if (!alive) return;
      var t = (now - t0) / 1000, u = t % LOOP, lp = Math.floor(t / LOOP);
      if (lp !== frame.lp) { frame.lp = lp; last = {}; lastT = null; }
      var dt = lastT == null ? 0.016 : Math.max(0.001, Math.min(0.05, u - lastT)); lastT = u;
      var st = { phase: '', round: 0, msg: '', count: '', alive: [], out: [] };
      bang.visible = laugh.visible = stabFx.visible = false;
      if (u < INTRO) {
        /* ---- intro : Lancelot fait pipi depuis le toit ---- */
        st.phase = 'intro';
        sun.position.set(10, 24, 14); sun.target.position.set(0, 0, 3);
        lan.rotation.set(0, 0, 0); lan.userData.legs.forEach(function (l) { l.rotation.x = 0; });
        lan.userData.arm.rotation.x = lan.userData.armL.rotation.x = -0.5; lan.userData.arm.rotation.z = -0.25; lan.userData.armL.rotation.z = 0.25;
        var peeOn = u > 0.6 && u < 3.8;
        if (u > 0.6) ev('pee');
        var p0 = new T.Vector3(lan.position.x, lan.position.y + 0.42, lan.position.z + 0.22), p1 = new T.Vector3(STREET.x, STREET.y + 1.25, STREET.z - 0.05);
        drops.forEach(function (dm, i) { var q = ((u * 0.9 + i / drops.length) % 1); dm.visible = peeOn && (u - 0.6) > q * 1.1; dm.position.set(L(p0.x, p1.x, q), L(p0.y, p1.y, q * q) + Math.sin(q * Math.PI) * 0.6, L(p0.z, p1.z, Math.sqrt(q))); });
        puddle.visible = u > 1.6; puddle.scale.setScalar(Math.min(1, (u - 1.6) / 1.6) + 0.01);
        if (u > 3.9) { laugh.visible = u < 6.2; laugh.position.set(lan.position.x, lan.position.y + 1.9, lan.position.z); lan.userData.head.rotation.x = Math.sin(u * 18) * 0.12; ev('laugh'); }
        /* le Suédois : trempé, il lève la tête, crie, puis fonce dans l'immeuble */
        swS.visible = true;
        if (u < 3.8) { swS.position.copy(STREET); swS.rotation.y = 0.5; swS.userData.head.rotation.x = u > 1.2 ? -0.1 : 0; }
        else if (u < 4.9) { swS.position.copy(STREET); swS.rotation.y = Math.PI; swS.userData.head.rotation.x = -0.7; swS.userData.arm.rotation.z = -2.6 + Math.sin(u * 20) * 0.3; bang.visible = true; bang.position.set(STREET.x, STREET.y + 2.2, STREET.z); ev('angry'); }
        else { var q2 = E((u - 4.9) / 1.4); swS.userData.head.rotation.x = 0; swS.userData.arm.rotation.z = 0; swS.position.set(L(STREET.x, 1.8, q2), STREET.y, L(STREET.z, BD / 2 + 0.2, q2)); swS.visible = u < 6.4; ev('run'); }
        miiStep([swS], cam, dt, _mv);
        if (u < 3.8) setCam(17, 10.5, 22, -1.5, 8.6, 3);
        else if (u < 4.9) setCam(4.5, 2.2, 13, STREET.x, 1.6, STREET.z);
        else { var q3 = E((u - 4.9) / 2.2); setCam(L(4.5, 9, q3), L(2.2, 10, q3), L(13, 16, q3), 0, L(1.6, 12, q3), 2); }
        st.msg = u < 3.8 ? '' : u < 4.9 ? 'Le Suédois a tout pris…' : 'Il monte au dernier étage !';
        P.forEach(function (p) { p.m.visible = false; }); sw.visible = false;
      } else {
        /* ---- jeu : 3 manches dans le couloir ---- */
        swS.visible = false; drops.forEach(function (dm) { dm.visible = false; });
        sun.position.set(X0 + 6, 18, 10); sun.target.position.set(X0, 0, -1);
        setCam(X0 + 1.3, 12.6, Z0 + 10.2, X0 + 1.3, 0, Z0 - 1.4);
        var r = Math.min(2, Math.floor((u - INTRO) / RL)), ru = u - INTRO - r * RL, ending = u >= END;
        if (ending) { r = 3; ru = u - END; }
        st.phase = ending ? 'end' : 'round'; st.round = Math.min(3, r + 1);
        /* portes : ouvertes pendant qu'on court, fermées pendant l'attaque */
        doors.forEach(function (d0, i) {
          var open = ending ? 1 : ru < 2.8 ? 1 : ru < 3.2 ? 1 - E((ru - 2.8) / 0.4) : ru < 6.6 ? 0 : E((ru - 6.6) / 0.5);
          var shake = (!ending && i === ROUNDS[r].sw && ru > 4.0 && ru < 4.6) ? Math.sin(ru * 60) * 0.06 : 0;
          d0.pv.rotation.y = -1.7 * open + shake;
        });
        if (!ending) {
          if (ru < 3.2) { st.msg = 'Cachez-vous derrière une porte !'; st.count = ru < 0.8 ? '' : ru < 1.6 ? '3' : ru < 2.4 ? '2' : '1'; if (ru > 0.8) ev('c3_' + r); if (ru > 1.6) ev('c2_' + r); if (ru > 2.4) ev('c1_' + r); }
          else if (ru < 4.4) st.msg = 'Le Suédois arrive…';
          else st.msg = 'Porte ' + (ROUNDS[r].sw + 1) + ' : coup de schlass !';
        } else st.msg = '';
        P.forEach(function (p, i) {
          var o = outAt[p.name], m = p.m;
          var deadBefore = o != null && o < r, hitNow = !ending && o === r;
          m.visible = !deadBefore;
          if (deadBefore) return;
          var prevPos = r === 0 ? p.start : hist[i][r - 1], prevDoor = r === 0 ? null : doorOf(p.name, r - 1);
          var tgt, tgtDoor;
          if (ending) { var surv = NAMES.filter(function (n) { return outAt[n] == null; }), si = surv.indexOf(p.name); tgt = new T.Vector2(DOORS[prevDoor] + (si - (surv.length - 1) / 2) * 1.3, 1.5); tgtDoor = null; }
          else { tgt = hist[i][r]; tgtDoor = doorOf(p.name, r); }
          var pos;
          if (ending) { var pts = [prevPos.clone(), new T.Vector2(DOORS[prevDoor], -0.5), new T.Vector2(DOORS[prevDoor], 0.9), tgt]; pos = along(pts, E(ru / 1.8)); }
          else pos = along(path(prevPos, tgt, prevDoor, tgtDoor), E((ru - 0.2) / 2.5));
          m.position.set(X0 + pos.x, 0, Z0 + pos.y); m.rotation.x = 0; m.scale.setScalar(1); p.stars.visible = false; m.userData.auto = true;
          m.userData.arm.rotation.z = -0.15; m.userData.armL.rotation.z = 0.15;
          if (hitNow && ru > 4.4) {
            var h = ru - 4.4; m.userData.auto = false;
            m.position.y = Math.max(0, Math.sin(Math.min(1, h / 0.5) * Math.PI) * 0.5);
            m.rotation.x = -1.45 * E((h - 0.2) / 0.5); m.position.y += 0.12 * E((h - 0.2) / 0.5);
            p.stars.visible = h > 0.5; p.stars.rotation.y = u * 5;
            if (h > 1.6) m.scale.setScalar(Math.max(0.001, 1 - (h - 1.6) / 0.6));
            ev('hit_' + p.name);
          }
          if (ending && ru > 1.8) { m.position.y = Math.abs(Math.sin(u * 7 + i)) * 0.35; m.userData.arm.rotation.z = -2.6; m.userData.armL.rotation.z = 2.6; m.userData.auto = false; m.rotation.y = 0; }
        });
        /* le Suédois */
        if (!ending) {
          var sd = ROUNDS[r].sw, sx = X0 + DOORS[sd], appear = ru > 3.4 && ru < 6.5;
          sw.visible = appear; sw.userData.auto = false;
          if (appear) {
            sw.position.set(sx + 0.15, 0, Z0 + 0.75); sw.rotation.y = Math.PI + 0.35;
            var hk = ru - 3.9, thrust = hk > 0 && hk < 0.9 ? Math.sin(Math.min(1, hk / 0.9) * Math.PI) : 0;
            sw.userData.arm.rotation.x = -0.4 - thrust * 1.3; sw.userData.arm.rotation.z = 0;
            if (ru > 3.4) ev('poof_' + r);
            if (ru > 4.2) { ev('stab_' + r); stabFx.visible = ru < 5.4; stabFx.position.set(sx, 2.7, Z0 + 0.4); }
            if (ru > 5.4) { sw.userData.head.rotation.z = Math.sin(u * 16) * 0.12; }
          }
          puffs.forEach(function (pm, k) {
            var tA = ru - 3.4, tB = ru - 6.4, a = tA > 0 && tA < 0.7 ? tA : (tB > 0 && tB < 0.7 ? tB : -1);
            pm.visible = a >= 0; if (a < 0) return;
            var ang = k / puffs.length * 6.28; pm.position.set(sx + Math.cos(ang) * (0.3 + a * 1.2), 0.5 + (k % 3) * 0.3 + a * 0.6, Z0 + 0.75 + Math.sin(ang) * (0.3 + a * 0.8)); pm.scale.setScalar(0.6 + a); pm.material.opacity = 0.85 * (1 - a / 0.7);
          });
          if (ru > 6.4) ev('poofout_' + r);
        } else { sw.visible = false; puffs.forEach(function (pm) { pm.visible = false; }); if (ru > 1.8) ev('win'); }
        miiStep(allM.filter(function (m) { return m.visible && m.userData.auto; }), cam, dt, _mv);
        NAMES.forEach(function (n) { var o = outAt[n]; if (o != null && (o < r || (o === r && !ending && ru > 4.4) || ending)) st.out.push(n); else st.alive.push(n); });
        st.out.sort(function (a, b) { return outAt[b] - outAt[a]; });
      }
      if (u < INTRO) st.alive = NAMES.slice();
      if (opt.onState && (frameN++ % 5 === 0)) opt.onState(st);
      renderer.render(scene, cam);
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return { dispose: function () { alive = false; cancelAnimationFrame(raf); scene.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(function (m) { if (m.map) m.map.dispose(); m.dispose(); }); }); renderer.dispose(); } };
  }

  window.PakaBoard = { mount: mount, mountKart: mountKart, mountSchlass: mountSchlass, _kit: { buildMii: buildMii, MII_TRAITS: MII_TRAITS, miiStep: miiStep } };
})();
