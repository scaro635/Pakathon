/* Le Pakathon — scènes 3D des mini-jeux. PakaBoard.mountMini(canvas, { kind, players:[{id,name,color}] }) → { sync(view), dispose() } */
(function () {
  if (!window.PakaBoard || !window.PakaBoard._kit) return;
  var K = window.PakaBoard._kit;
  function E(q) { q = Math.max(0, Math.min(1, q)); return q * q * (3 - 2 * q); }
  function L(a, b, q) { return a + (b - a) * q; }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

  /* ================= socle commun ================= */
  function base(canvas, opt) {
    var T = window.THREE, Wd = opt.width || 1280, Ht = opt.height || 720;
    var renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(Wd, Ht, false);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    var scene = new T.Scene(), cam = new T.PerspectiveCamera(45, Wd / Ht, 0.05, 300);
    var grad = new T.DataTexture(new Uint8Array([110, 185, 255]), 3, 1, T.LuminanceFormat); grad.minFilter = grad.magFilter = T.NearestFilter; grad.needsUpdate = true;
    var S = { T: T, renderer: renderer, scene: scene, cam: cam, grad: grad, actors: [], upd: [], t: 0, alive: true, _mv: new T.Vector3(), MC: {} };
    S.toon = function (c, e, ei) { var k = c + '|' + (e || '') + '|' + ei; if (!S.MC[k]) S.MC[k] = new T.MeshToonMaterial({ color: c, gradientMap: grad, emissive: e || 0, emissiveIntensity: ei == null ? 1 : ei }); return S.MC[k]; };
    S.basic = function (c, o) { return new T.MeshBasicMaterial({ color: c, transparent: o != null, opacity: o == null ? 1 : o, depthWrite: o == null }); };
    S.add = function (g, m, x, y, z, par) { var o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; (par || scene).add(o); return o; };
    S.ctex = function (w, h, draw) { var c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); var t = new T.CanvasTexture(c); t.anisotropy = 4; return t; };
    S.plane = function (w, h, mat, x, y, z, rx, par) { var o = S.add(new T.PlaneGeometry(w, h), mat, x, y, z, par); o.castShadow = false; if (rx) o.rotation.x = rx; return o; };
    /* étiquette texte (sprite) : o = { col, bg, h, font, stroke, maxW } — set(txt) pour la changer */
    S.label = function (txt, o) {
      o = o || {};
      var c = document.createElement('canvas'), g = c.getContext('2d'), tex = new T.CanvasTexture(c);
      var mat = new T.SpriteMaterial({ map: tex, transparent: true, depthTest: o.depthTest !== false, depthWrite: false });
      var sp = new T.Sprite(mat); sp.renderOrder = 10;
      sp.set = function (t) {
        t = String(t == null ? '' : t); if (sp._t === t) return sp; sp._t = t;
        var fs = 64, font = (o.font || '900 ' + fs + 'px Bungee, Impact, sans-serif');
        g.font = font; var lines = t.split('\n'), w = 8;
        lines.forEach(function (ln) { w = Math.max(w, g.measureText(ln).width); });
        var pad = o.bg ? 34 : 14, W = Math.ceil(w + pad * 2), H = Math.ceil(lines.length * fs * 1.15 + pad * 1.4);
        c.width = W; c.height = H; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
        if (o.bg) { g.fillStyle = o.bg; rr(g, 4, 4, W - 8, H - 8, Math.min(40, H / 2 - 4)); g.fill(); if (o.border) { g.lineWidth = 6; g.strokeStyle = o.border; g.stroke(); } }
        lines.forEach(function (ln, i) {
          var y = H / 2 + (i - (lines.length - 1) / 2) * fs * 1.15 + 4;
          if (!o.bg && o.stroke !== false) { g.lineWidth = 12; g.strokeStyle = '#07080F'; g.lineJoin = 'round'; g.strokeText(ln, W / 2, y); }
          g.fillStyle = o.col || '#F2EFE6'; g.fillText(ln, W / 2, y);
        });
        tex.needsUpdate = true;
        var h = (o.h || 0.4) * H / (fs * 1.15 + pad * 1.4); sp.scale.set(h * W / H, h, 1);
        if (o.maxW && sp.scale.x > o.maxW) sp.scale.multiplyScalar(o.maxW / sp.scale.x);
        return sp;
      };
      sp.set(txt); (o.par || scene).add(sp); return sp;
    };
    /* un perso (Mii) pour un joueur */
    S.actor = function (p, o) {
      o = o || {};
      var tr = {}, src = K.MII_TRAITS[p.name] || {}; for (var k in src) tr[k] = src[k]; tr.shirt = p.color || '#B98CFF';
      for (var k2 in (o.traits || {})) tr[k2] = o.traits[k2];
      var m = K.buildMii(T, grad, tr); m.userData.auto = true; scene.add(m);
      if (o.scale) m.scale.setScalar(o.scale);
      var a = { id: p.id, p: p, m: m, tgt: null, speed: o.speed || 3.2, face: null, pose: '', pt: 0, grey: false, by: 0 };
      if (o.tag !== false && p.name) { a.tag = S.label(p.name, { col: p.color || '#F2EFE6', h: 0.2, par: m }); a.tag.position.set(0, 1.42, 0); }
      a.orig = { shirt: m.userData.shirtMat.color.clone(), skin: m.userData.skinMat.color.clone() };
      a.setGrey = function (on) { if (a.grey === on) return; a.grey = on; m.userData.shirtMat.color.copy(a.orig.shirt); m.userData.skinMat.color.copy(a.orig.skin); if (on) { m.userData.shirtMat.color.lerp(new T.Color(0x555566), 0.75); m.userData.skinMat.color.lerp(new T.Color(0x777788), 0.5); } if (a.tag) a.tag.material.opacity = on ? 0.45 : 1; };
      a.go = function (x, z, face) { if (!a.tgt) a.tgt = new T.Vector3(); a.tgt.set(x, 0, z); a.face = face == null ? null : face; return a; };
      a.put = function (x, z, face) { m.position.set(x, m.position.y, z); a.go(x, z, face); if (face != null) m.rotation.y = face; m.userData.lp = null; return a; };
      S.actors.push(a); return a;
    };
    S.byId = function (id) { for (var i = 0; i < S.actors.length; i++) if (S.actors[i].id === id) return S.actors[i]; return null; };
    S.lights = function (o) {
      o = o || {};
      scene.add(new T.HemisphereLight(o.sky || 0xbfc8ff, o.ground || 0x3a2e3a, o.hemi == null ? 0.8 : o.hemi));
      var sun = new T.DirectionalLight(o.sun || 0xfff0dc, o.sunI == null ? 0.65 : o.sunI); sun.position.set(o.sx || 5, o.sy || 12, o.sz || 8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
      var sc = sun.shadow.camera; sc.left = -12; sc.right = 12; sc.top = 12; sc.bottom = -12; sc.far = 60; scene.add(sun); scene.add(sun.target);
      return sun;
    };
    function poseStep(a, dt) {
      var ud = a.m.userData, t = S.t + ud.ph;
      a.pt += dt;
      ud.arm.rotation.z = -0.1; ud.armL.rotation.z = 0.1;
      if (a.pose === 'cheer') { ud.arm.rotation.z = -2.7 + Math.sin(t * 9) * 0.2; ud.armL.rotation.z = 2.7 - Math.sin(t * 9) * 0.2; a.by = Math.abs(Math.sin(t * 7)) * 0.3; }
      else if (a.pose === 'raise') { ud.arm.rotation.z = -2.8; ud.arm.rotation.x = 0; a.by = 0; }
      else if (a.pose === 'phone') { ud.arm.rotation.x = -1.2; ud.armL.rotation.x = -1.2; ud.arm.rotation.z = 0.35; ud.armL.rotation.z = -0.35; ud.head.rotation.x = 0.35; a.by = 0; }
      else if (a.pose === 'stir') { ud.arm.rotation.x = -1.0 + Math.sin(t * 10) * 0.35; ud.arm.rotation.z = Math.cos(t * 10) * 0.3; ud.armL.rotation.x = -0.8; a.by = 0; }
      else if (a.pose === 'sad') { ud.head.rotation.x = 0.5; ud.arm.rotation.z = -0.05; ud.armL.rotation.z = 0.05; a.by = 0; }
      else if (a.pose === 'jump') { a.by = Math.abs(Math.sin(t * 8)) * 0.4; ud.arm.rotation.z = -2.4; ud.armL.rotation.z = 2.4; }
      else if (a.pose === 'think') { ud.arm.rotation.x = -2.0; ud.arm.rotation.z = 0.6; ud.head.rotation.z = 0.15; a.by = 0; }
      else { a.by = 0; if (!a.pose) ud.head.rotation.x = 0; }
      a.m.position.y = a.by + (a.ride || 0);
    }
    var lastNow = null, raf = 0, frameN = 0;
    function frame(now) {
      if (!S.alive) return;
      var dt = lastNow == null ? 0.016 : Math.max(0.001, Math.min(0.05, (now - lastNow) / 1000)); lastNow = now; S.t += dt; frameN++;
      var walkers = [];
      S.actors.forEach(function (a) {
        var m = a.m; if (!m.visible) return;
        var moving = false;
        if (a.tgt) {
          var dx = a.tgt.x - m.position.x, dz = a.tgt.z - m.position.z, d = Math.hypot(dx, dz);
          if (d > 0.02) { var st = Math.min(d, a.speed * dt); m.position.x += dx / d * st; m.position.z += dz / d * st; moving = true; }
        }
        m.userData.auto = moving || a.face == null;
        if (!moving && a.face != null) { var df = a.face - m.rotation.y; df = Math.atan2(Math.sin(df), Math.cos(df)); m.rotation.y += df * Math.min(1, dt * 6); }
        walkers.push(m);
      });
      K.miiStep(walkers, cam, dt, S._mv);
      S.actors.forEach(function (a) { if (a.m.visible && !(a.tgt && Math.hypot(a.m.position.x - a.tgt.x, a.m.position.z - a.tgt.z) > 0.05 && a.pose !== 'cheer')) poseStep(a, dt); else if (a.m.visible) { a.m.position.y = 0; a.m.userData.head.rotation.x = 0; } });
      S.upd.forEach(function (f) { f(dt, S.t); });
      renderer.render(scene, cam);
      raf = requestAnimationFrame(frame);
    }
    S.start = function () { raf = requestAnimationFrame(frame); };
    S.dispose = function () {
      S.alive = false; cancelAnimationFrame(raf);
      scene.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(function (m) { if (m.map) m.map.dispose(); m.dispose(); }); });
      renderer.dispose();
    };
    return S;
  }
  function lookAt(S, ex, ey, ez, lx, ly, lz) { S.cam.position.set(ex, ey, ez); S.cam.lookAt(lx, ly, lz); }
  function faceTo(fx, fz, tx, tz) { return Math.atan2(tx - fx, tz - fz); }
  function setOf(list) { var o = {}; (list || []).forEach(function (id) { o[id] = 1; }); return o; }

  /* ================= Ael Dingo : le bar ================= */
  function dingo(S, opt) {
    var T = S.T, scene = S.scene, add = S.add, toon = S.toon;
    scene.background = new T.Color(0x1a0f22); scene.fog = new T.Fog(0x1a0f22, 16, 34);
    S.lights({ sky: 0xffd9b0, ground: 0x2a1730, hemi: 0.7, sunI: 0.55, sx: 3, sy: 10, sz: 9 });
    var warm = new T.PointLight(0xffa860, 1.1, 12, 2); warm.position.set(0, 4, -0.5); scene.add(warm);
    var neonL = new T.PointLight(0xff3e8a, 0.8, 10, 2); neonL.position.set(0, 4.2, -3.2); scene.add(neonL);
    var planks = S.ctex(256, 256, function (g, w, h) { for (var i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#4A2E1C' : '#3E2616'; g.fillRect(0, i * 32, w, 32); g.fillStyle = '#2A190E'; g.fillRect(0, i * 32, w, 2); } });
    planks.wrapS = planks.wrapT = T.RepeatWrapping; planks.repeat.set(8, 6);
    S.plane(40, 30, new T.MeshToonMaterial({ map: planks, gradientMap: S.grad }), 0, 0, 0, -Math.PI / 2).receiveShadow = true;
    add(new T.BoxGeometry(22, 7, 0.3), toon(0x2A1730), 0, 3.5, -4.3);
    /* étagères et bouteilles */
    var bcols = [0x2ECC71, 0xFFD36B, 0xFF4D5E, 0x4DA3FF, 0xC97B3A, 0xE9E4D4, 0x7A3A9A];
    [1.7, 2.45, 3.2].forEach(function (y, r) {
      add(new T.BoxGeometry(9, 0.08, 0.45), toon(0x5B3A24), 0, y, -3.95);
      for (var i = 0; i < 16; i++) { var hh = 0.32 + ((i * 7 + r * 3) % 5) * 0.04, c = bcols[(i * 3 + r) % bcols.length]; var b = add(new T.CylinderGeometry(0.07, 0.09, hh, 10), toon(c, c, 0.25), -4.1 + i * 0.55, y + 0.04 + hh / 2, -3.95); add(new T.CylinderGeometry(0.03, 0.04, 0.12, 8), toon(c, c, 0.25), b.position.x, y + 0.1 + hh, -3.95); }
    });
    var neon = S.label('AEL DINGO', { col: '#FF9F43', h: 0.9 }); neon.position.set(0, 4.5, -4.0);
    /* comptoir */
    add(new T.BoxGeometry(7.4, 1.05, 0.9), toon(0x5B3A24), 0, 0.525, -2.3);
    add(new T.BoxGeometry(7.6, 0.08, 1.05), toon(0x9A6A3E), 0, 1.09, -2.3);
    for (var st = 0; st < 5; st++) { var sx = -3 + st * 1.5; if (Math.abs(sx) < 0.8) continue; add(new T.CylinderGeometry(0.22, 0.22, 0.06, 16), toon(0xB8574A), sx, 0.72, -1.45); add(new T.CylinderGeometry(0.04, 0.05, 0.7, 8), toon(0x3A3D5C), sx, 0.36, -1.45); }
    /* Ael */
    var ael = S.actor({ id: '__ael', name: 'Ael', color: '#FF9F43' }, { tag: false, scale: 1.45 });
    var aelP = opt.players.filter(function (p) { return p.name === 'Ael'; })[0];
    ael.put(0, -1.0, 0); ael.face = 0;
    var aud = ael.m.userData;
    /* verres sur le comptoir */
    var glassM = new T.MeshToonMaterial({ color: 0xFFB347, gradientMap: S.grad, transparent: true, opacity: 0.85, emissive: 0x7a4a00, emissiveIntensity: 0.4 });
    var glasses = []; for (var gi = 0; gi < 18; gi++) { var gx = gi < 9 ? -3.4 + gi * 0.32 : 0.85 + (gi - 9) * 0.32; var gm = add(new T.CylinderGeometry(0.075, 0.06, 0.17, 10), glassM, gx, 1.22, -2.05); gm.visible = false; glasses.push(gm); }
    /* étoiles, vomi, flaque, bulles */
    var stars = new T.Group(); aud.head.add(stars); stars.position.y = 0.3; stars.visible = false;
    for (var k = 0; k < 6; k++) { var sm = new T.Mesh(new T.OctahedronGeometry(0.06), S.basic(0xFFE14D)); sm.position.set(Math.cos(k / 6 * 6.28) * 0.32, 0, Math.sin(k / 6 * 6.28) * 0.32); stars.add(sm); }
    var puke = []; for (var pk = 0; pk < 44; pk++) { var pm = new T.Mesh(new T.SphereGeometry(0.06 + (pk % 3) * 0.02, 6, 5), S.basic([0x9BC53D, 0x7FA82A, 0xC8D94A][pk % 3])); pm.visible = false; scene.add(pm); puke.push(pm); }
    var puddle = S.plane(1.6, 1, S.basic(0x8DB534, 0.85), 0, 0.02, -0.1, -Math.PI / 2); puddle.visible = false;
    var bubble = S.label('', { bg: '#F2EFE6', col: '#07080F', h: 0.42, font: '900 64px Bungee, Impact, sans-serif', maxW: 3.6 }); bubble.position.set(1.7, 2.75, -0.8);
    var beurk = S.label('BEURK !', { col: '#9BC53D', h: 0.95 }); beurk.position.set(0, 3.1, -0.4); beurk.visible = false;
    var rage = S.label('💢', { h: 0.5, stroke: false }); rage.position.set(0.55, 2.35, -0.6); rage.visible = false;
    var plus = S.label('', { col: '#FFD36B', h: 0.5 }); plus.visible = false;
    /* joueurs */
    opt.players.forEach(function (p, i) { S.actor(p).put(-2.4 - i * 0.6, 1.5, 0); });
    var V = {}, lastTotal = 0, drinkT = 0, giveT = 0, vomT = -1, plusT = 0, lastManche = 1, cur = null;
    var BUB = ['', '…', 'Mon reuf… mon reuf…', 'Mon reuf… j’suis bien…', 'Nique ta mère !', ''];
    function layout() {
      var alive = (V.alive || []).filter(function (id) { return id !== cur; }), out = V.out || [];
      alive.forEach(function (id, i) { var a = S.byId(id); if (!a) return; var r = i < 4 ? 0 : 1, j = i % 4; a.go(-1.9 - j * 0.72 - r * 0.36, 1.45 - r * 1.15, 0.35); a.setGrey(false); if (a.pose !== 'cheer') a.pose = ''; });
      out.forEach(function (id, i) { var a = S.byId(id); if (!a) return; var r = i < 4 ? 0 : 1, j = i % 4; a.go(1.9 + j * 0.72 + r * 0.36, 1.45 - r * 1.15, -0.35); a.setGrey(true); a.pose = 'sad'; });
      if (cur) { var c = S.byId(cur); if (c) { c.go(-1.05, -0.55, Math.PI / 2); c.setGrey(false); } }
    }
    S.upd.push(function (dt, t) {
      var stg = V.vomit ? 5 : (V.stage || 0), m = ael.m;
      aud.arm.rotation.x = aud.armL.rotation.x = 0; aud.arm.rotation.z = -0.15; aud.armL.rotation.z = 0.15; aud.head.rotation.x = 0;
      var sway = [0.03, 0.08, 0.14, 0.2, 0.05, 0][stg], spd = [1.6, 1.8, 2.2, 1.6, 14, 1][stg];
      m.rotation.z = Math.sin(t * spd) * sway; m.rotation.x = 0; m.position.x = 0; m.position.y = 0;
      if (stg === 3) { var cyc = t % 4.2; if (cyc > 2.6 && cyc < 3.8) { var q = cyc < 3.0 ? E((cyc - 2.6) / 0.4) : cyc > 3.4 ? 1 - E((cyc - 3.4) / 0.4) : 1; m.rotation.z = 1.35 * q; m.position.x = 0.5 * q; m.position.y = 0.15 * q; } }
      if (stg === 4) { m.position.x = Math.sin(t * 40) * 0.03; aud.arm.rotation.z = -2.7 + Math.sin(t * 18) * 0.25; aud.head.rotation.z = Math.sin(t * 22) * 0.08; }
      aud.skinMat.emissive.setRGB(stg === 4 ? 0.45 : 0, stg === 5 ? 0.18 : 0, 0);
      if (drinkT > 0) { drinkT -= dt; aud.arm.rotation.x = -2.3; aud.arm.rotation.z = -0.3; aud.head.rotation.x = -0.3; }
      stars.visible = stg >= 2 && stg < 5; stars.rotation.y = t * (stg >= 3 ? 5 : 2.5);
      rage.visible = stg === 4; if (rage.visible) rage.scale.setScalar(0.5 + Math.abs(Math.sin(t * 8)) * 0.12);
      var bt = BUB[stg]; bubble.visible = !!bt && drinkT <= 0; bubble.set(bt);
      if (V.vomit) {
        if (vomT < 0) vomT = 0; vomT += dt;
        m.rotation.x = 0.45 * E(vomT / 0.4); aud.head.rotation.x = 0.12;
        var mouth = new T.Vector3(0, 1.62, -0.55);
        puke.forEach(function (pm, i) { var q2 = ((vomT * 1.3 + i / puke.length) % 1); pm.visible = vomT > 0.3 && vomT < 2.6; pm.position.set(mouth.x + Math.sin(i * 7.1) * 0.12 * q2, mouth.y - q2 * q2 * 1.6 + q2 * 0.25, mouth.z + q2 * 0.9); });
        puddle.visible = vomT > 0.6; puddle.scale.setScalar(Math.min(1, (vomT - 0.6) / 1.2) + 0.01);
        beurk.visible = vomT > 0.3 && vomT < 3.0; beurk.scale.setScalar(beurk.scale.y);
      } else { vomT = -1; puke.forEach(function (pm) { pm.visible = false; }); beurk.visible = false; }
      if (plusT > 0) { plusT -= dt; plus.visible = true; plus.position.y += dt * 0.5; plus.material.opacity = Math.min(1, plusT * 2); } else plus.visible = false;
      if (giveT > 0) { giveT -= dt; var c = S.byId(cur); if (c) c.pose = giveT > 0 ? 'raise' : ''; }
    });
    S.start();
    return {
      sync: function (v) {
        V = v; if (v.manche !== lastManche) { lastManche = v.manche; puddle.visible = false; }
        cur = v.vomit || v.cur;
        var tot = v.total || 0;
        glasses.forEach(function (g, i) { g.visible = i < tot; });
        if (tot > lastTotal) { drinkT = 0.55; giveT = 0.7; var c = S.byId(v.cur); if (c) { plus.set('+' + (v.last && v.last.id === v.cur ? v.last.n : tot - lastTotal) + ' 🥃'); plus.position.set(-1.05, 2.1, -0.55); plusT = 1.2; } }
        lastTotal = tot;
        layout();
        if (v.vomit) { var vm = S.byId(v.vomit); if (vm) { vm.pose = ''; vm.go(-1.4, 0.2, 0); } }
        if (v.done) (v.alive || []).forEach(function (id) { var a = S.byId(id); if (a) { a.go(0.9, 0.4, 0); a.pose = 'cheer'; } });
      },
      dispose: S.dispose
    };
  }

  /* ================= Cook Chaos : la cuisine crade ================= */
  function cook(S, opt) {
    var T = S.T, scene = S.scene, add = S.add, toon = S.toon;
    scene.background = new T.Color(0x1f1d12); scene.fog = new T.Fog(0x1f1d12, 18, 36);
    S.lights({ sky: 0xf4f0c8, ground: 0x3a3420, hemi: 0.5, sunI: 0.45, sx: -3, sy: 12, sz: 8 });
    var neonL = new T.PointLight(0xd8f0a0, 0.5, 14, 2); neonL.position.set(0, 5, 0); scene.add(neonL);
    var tiles = S.ctex(256, 256, function (g, w, h) { for (var y = 0; y < 8; y++) for (var x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? '#9A9276' : '#5E5844'; g.fillRect(x * 32, y * 32, 32, 32); } g.globalAlpha = 0.35; for (var i = 0; i < 26; i++) { g.fillStyle = ['#5A4A1A', '#3A2A10', '#6B5A2A'][i % 3]; g.beginPath(); g.ellipse((i * 97) % w, (i * 53) % h, 6 + i % 14, 4 + i % 9, i, 0, 6.3); g.fill(); } });
    tiles.wrapS = tiles.wrapT = T.RepeatWrapping; tiles.repeat.set(6, 5);
    S.plane(40, 30, new T.MeshToonMaterial({ map: tiles, gradientMap: S.grad }), 0, 0, 0, -Math.PI / 2).receiveShadow = true;
    var wallT = S.ctex(256, 256, function (g, w, h) { g.fillStyle = '#A8A286'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7A745C'; g.lineWidth = 3; for (var i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, h); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); } g.globalAlpha = 0.3; for (var k = 0; k < 14; k++) { g.fillStyle = k % 2 ? '#7A6A2A' : '#5A4A1A'; g.fillRect((k * 71) % w, (k * 37) % h, 8 + k % 20, 30 + k % 40); } });
    wallT.wrapS = wallT.wrapT = T.RepeatWrapping; wallT.repeat.set(7, 2.5);
    add(new T.BoxGeometry(24, 7, 0.3), new T.MeshToonMaterial({ map: wallT, gradientMap: S.grad }), 0, 3.5, -4.2);
    /* fourneaux et marmites qui fument */
    add(new T.BoxGeometry(8, 1.0, 1.1), toon(0x3A3D45), 0, 0.5, -3.4);
    add(new T.BoxGeometry(8.2, 0.08, 1.2), toon(0x8C8FA3), 0, 1.04, -3.4);
    var steam = [];
    [-3, -1, 1, 3].forEach(function (x, i) {
      add(new T.CylinderGeometry(0.42, 0.38, 0.5, 18), toon([0x9A9DAA, 0x6A5A4A, 0x9A9DAA, 0x5A3A2A][i]), x, 1.33, -3.4);
      add(new T.CylinderGeometry(0.4, 0.4, 0.02, 18), S.basic([0x7FA82A, 0xC97B3A, 0x8A6A2A, 0xD9C24A][i]), x, 1.58, -3.4);
      for (var s = 0; s < 4; s++) { var sm = new T.Mesh(new T.SphereGeometry(0.22, 8, 6), S.basic(0xffffff, 0.35)); scene.add(sm); steam.push({ m: sm, x: x, o: s / 4 + i * 0.13 }); }
    });
    /* la photo du plat, punaisée au mur */
    var frame = add(new T.BoxGeometry(2.3, 3.3, 0.08), toon(0xF2EFE6), -5.6, 2.9, -4.0); frame.rotation.z = 0.05;
    var photoM = new T.MeshBasicMaterial({ color: 0xffffff });
    new T.TextureLoader().load('plat.jpg', function (tx) { photoM.map = tx; photoM.needsUpdate = true; });
    var ph = S.plane(2.0, 3.0, photoM, 0, 0.1, 0.05, 0, frame);
    var tit = S.label('LE PLAT', { col: '#FF3E8A', h: 0.4 }); tit.position.set(-5.6, 4.8, -3.9);
    /* postes de cuisine */
    var n = opt.players.length, ST = {};
    opt.players.forEach(function (p, i) {
      var x = (i - (n - 1) / 2) * Math.min(1.45, 10 / Math.max(1, n)), z = -0.2 + Math.abs(i - (n - 1) / 2) * 0.12;
      add(new T.BoxGeometry(1.1, 0.55, 0.6), toon(0x5B5E6A), x, 0.275, z + 0.55);
      add(new T.BoxGeometry(1.16, 0.05, 0.66), toon(0x9A9EAA), x, 0.575, z + 0.55);
      var bowl = add(new T.CylinderGeometry(0.24, 0.16, 0.16, 16, 1, true), new T.MeshToonMaterial({ color: 0xC8CCD8, gradientMap: S.grad, side: T.DoubleSide }), x + 0.2, 0.68, z + 0.62);
      var stuff = add(new T.CylinderGeometry(0.22, 0.22, 0.02, 14), S.basic(0xE8C840), x + 0.2, 0.72, z + 0.62);
      var cloche = add(new T.SphereGeometry(0.28, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), toon(0xD8DCE8, 0x444444, 0.3), x + 0.2, 0.6, z + 0.62); cloche.visible = false;
      var a = S.actor(p); a.put(x, z - 0.15, 0); a.face = 0; a.pose = 'stir';
      var rank = S.label('', { col: '#C8E36B', h: 0.34 }); rank.position.set(x, 1.95, z); rank.visible = false;
      ST[p.id] = { a: a, x: x, z: z, stuff: stuff, cloche: cloche, rank: rank };
    });
    /* cafards et rat */
    var roachG = new T.SphereGeometry(0.09, 8, 6), roachM = toon(0x3A2414);
    var roaches = []; for (var r = 0; r < 12; r++) { var rm = add(roachG, roachM, 0, 0.04, 0); rm.scale.set(1.1, 0.7, 1.9); var ant = add(new T.BoxGeometry(0.01, 0.01, 0.14), toon(0x1A0E06), 0, 0.02, 0.12, rm); roaches.push({ m: rm, a: r * 1.7, cx: (r % 6 - 2.5) * 2.2, cz: r > 5 ? -3.0 : 1.6 + (r % 3) * 0.8, rad: 0.6 + (r % 4) * 0.25, sp: 1.2 + (r % 5) * 0.3, y: r > 5 ? 1.12 : 0.06 }); }
    var rat = new T.Group(); scene.add(rat);
    add(new T.SphereGeometry(0.22, 12, 8), toon(0x7A7A80), 0, 0.18, 0, rat).scale.set(0.8, 0.7, 1.4);
    add(new T.SphereGeometry(0.12, 10, 8), toon(0x8A8A90), 0, 0.24, 0.3, rat);
    [-1, 1].forEach(function (s) { add(new T.SphereGeometry(0.06, 8, 6), toon(0xE8A0A8), s * 0.08, 0.34, 0.26, rat); });
    var tail = add(new T.CylinderGeometry(0.015, 0.025, 0.5, 6), toon(0xE8A0A8), 0, 0.14, -0.5, rat); tail.rotation.x = 1.3;
    var V = {};
    S.upd.push(function (dt, t) {
      steam.forEach(function (s) { var q = (t * 0.35 + s.o) % 1; s.m.position.set(s.x + Math.sin(q * 6 + s.o * 9) * 0.15, 1.6 + q * 1.8, -3.4); s.m.scale.setScalar(0.5 + q * 1.2); s.m.material.opacity = 0.4 * (1 - q); });
      roaches.forEach(function (r) { r.a += dt * r.sp; var x = r.cx + Math.cos(r.a) * r.rad * 1.6, z = r.cz + Math.sin(r.a * 1.3) * r.rad; r.m.position.set(x, r.y, z); r.m.rotation.y = Math.atan2(-Math.sin(r.a) * r.rad * 1.6, Math.cos(r.a * 1.3) * r.rad * 1.3); });
      var cyc = t % 9, q = cyc / 3.2;
      rat.visible = cyc < 3.2;
      if (rat.visible) { var row = Math.floor(t / 9) % 2; rat.position.set(L(-7, 7, q) * (row ? -1 : 1), row ? 0.6 : 0, row ? 0.75 : 2.4); rat.rotation.y = row ? -Math.PI / 2 : Math.PI / 2; rat.position.y += Math.abs(Math.sin(t * 20)) * 0.04; }
    });
    S.start();
    return {
      sync: function (v) {
        V = v;
        (v.done || []).forEach(function (d, i) {
          var s = ST[d[0]]; if (!s) return;
          if (d[1]) { s.cloche.visible = true; s.stuff.visible = false; s.a.pose = i < 3 ? 'cheer' : 'raise'; s.rank.visible = true; s.rank.set((i + 1) + (i ? 'e' : 'er') + ' · ' + (d[1] / 1000).toFixed(1) + ' s'); }
          else { s.a.pose = 'sad'; s.a.setGrey(true); s.rank.visible = true; s.rank.set('pas servi'); s.rank.material.color.set('#FF8C96'); }
        });
      },
      dispose: S.dispose
    };
  }

  /* ================= Le Cri : la scène et les enceintes ================= */
  function cri(S, opt) {
    var T = S.T, scene = S.scene, add = S.add, toon = S.toon;
    scene.background = new T.Color(0x120c22); scene.fog = new T.Fog(0x120c22, 16, 34);
    S.lights({ sky: 0xc8b8ff, ground: 0x2a1a3a, hemi: 0.75, sunI: 0.5, sx: -4, sy: 10, sz: 9 });
    S.plane(40, 30, toon(0x221a35), 0, 0, 0, -Math.PI / 2).receiveShadow = true;
    /* scène */
    add(new T.CylinderGeometry(3.2, 3.4, 0.5, 40, 1, false, Math.PI, Math.PI), toon(0x3A2A55), -2.4, 0.25, -1.2);
    add(new T.BoxGeometry(6.8, 0.5, 0.6), toon(0x3A2A55), -2.4, 0.25, -1.2 - 0.1).visible = false;
    add(new T.BoxGeometry(9, 6, 0.3), toon(0x1A1230), -2.4, 3, -4.2);
    var spot = new T.SpotLight(0xffe0a0, 1.6, 16, 0.42, 0.5, 1.5); spot.position.set(-1, 7, 3); spot.target.position.set(-2.4, 0.5, -2.2); spot.castShadow = true; scene.add(spot); scene.add(spot.target);
    var cones = [];
    [-5.4, 0.6].forEach(function (x) {
      var g = new T.Group(); g.position.set(x, 0.5, -3.0); scene.add(g);
      add(new T.BoxGeometry(1.3, 2.4, 0.9), toon(0x15151C), 0, 1.2, 0, g);
      [0.65, 1.65].forEach(function (y, i) { var c = add(new T.CylinderGeometry(i ? 0.3 : 0.45, i ? 0.3 : 0.45, 0.06, 24), toon(0x2A2A35), 0, y, 0.46, g); c.rotation.x = Math.PI / 2; var d = add(new T.CylinderGeometry(0.12, 0.12, 0.08, 12), toon(0x8C8FA3), 0, y, 0.5, g); d.rotation.x = Math.PI / 2; cones.push(c); });
      cones.push(g);
    });
    var ev = function (n) { if (opt.onEvent) opt.onEvent(n); };
    function trOf(name, o) { var r = {}, m = K.MII_TRAITS[name] || {}; for (var k in m) r[k] = m[k]; for (var k2 in (o || {})) r[k2] = o[k2]; return r; }
    function bub(txt, col) { var l = S.label(txt, { bg: '#F2EFE6', col: col || '#07080F', h: 0.3, stroke: false, maxW: 3.4 }); l.visible = false; return l; }
    /* ---- décor 1 : la rue où Lancelot croise Eva Royant ---- */
    var X0 = 40;
    var pav = S.ctex(256, 256, function (g, w, h) { g.fillStyle = '#3A3F5C'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2B2F45'; g.lineWidth = 4; for (var i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); } });
    pav.wrapS = pav.wrapT = T.RepeatWrapping; pav.repeat.set(8, 4); S.plane(24, 12, new T.MeshToonMaterial({ map: pav, gradientMap: S.grad }), X0, 0.01, 0, -Math.PI / 2).receiveShadow = true;
    for (var bi = -3; bi <= 3; bi++) { var hg = 4 + ((bi + 3) * 7 % 3); add(new T.BoxGeometry(2.9, hg, 1.4), toon([0xC9B79A, 0xD8C8AA, 0xBFAE90][(bi + 3) % 3]), X0 + bi * 3, hg / 2, -4.2);
      for (var w = 0; w < 3; w++) for (var r0 = 0; r0 < hg - 1; r0++) S.plane(0.45, 0.6, toon(0x1F2850, (bi + r0 + w) % 4 === 0 ? 0xFFD36B : 0, 0.6), X0 + bi * 3 - 0.85 + w * 0.85, 1.1 + r0 * 1.05, -3.49); }
    add(new T.CylinderGeometry(0.05, 0.07, 3, 8), toon(0x2A2D48), X0 + 3.2, 1.5, -2.2); add(new T.SphereGeometry(0.18, 10, 8), toon(0xFFE7A0, 0xFFD36B, 0.9), X0 + 3.2, 3.05, -2.2);
    var stl = new T.PointLight(0xffd59a, 1.0, 10); stl.position.set(X0 + 1, 3, 2); scene.add(stl);
    var lan = S.actor({ id: '__lan', name: 'Lancelot', color: '#FFD36B' }, { traits: trOf('Lancelot', { shirt: '#FFD36B' }), speed: 1.5 });
    var eva = S.actor({ id: '__eva', name: 'Eva Royant', color: '#FF6FB1' }, { speed: 1.5, traits: { female: true, hair: '#2A1A12', hs: 'long', lips: '#C0405A', mouth: 'smile', skin: '#F0C8A8', shirt: '#FF6FB1', pants: '#2B3350' } });
    var bEva = bub('Bonjour Lancelot ! 😊', '#C0306A'), bLan = bub('…', '#07080F');
    var ZH = ['你好！我… 我…', '啊啊啊！对不起！', '我很好谢谢！你呢？', '我不知道！😰', '再见再见再见！'];
    var sweat = [0, 1, 2].map(function () { var l = S.label('💦', { h: 0.22, stroke: false, par: lan.m }); l.visible = false; return l; });
    /* ---- décor 2 : le grenier de Raph, la nuit, la play ---- */
    var X1 = -40;
    var wood = S.ctex(256, 256, function (g, w, h) { for (var i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#6B4A2E' : '#7A5634'; g.fillRect(0, i * 32, w, 32); } g.strokeStyle = '#4A321E'; g.lineWidth = 2; for (var j = 0; j < 8; j++) { g.beginPath(); g.moveTo((j * 71) % w, j * 32); g.lineTo((j * 71) % w, j * 32 + 32); g.stroke(); } });
    wood.wrapS = wood.wrapT = T.RepeatWrapping; wood.repeat.set(3, 3);
    S.plane(12, 10, new T.MeshToonMaterial({ map: wood, gradientMap: S.grad }), X1, 0.01, 0, -Math.PI / 2).receiveShadow = true;
    [-1, 1].forEach(function (sd) { var rf = add(new T.BoxGeometry(12, 0.12, 5.3), toon(0x5A3A22), X1, 3.3, sd * 2.3); rf.rotation.x = -sd * 0.51; });
    add(new T.BoxGeometry(12, 2.2, 0.2), toon(0x4A321E), X1, 1.1, -4.6); add(new T.BoxGeometry(12, 2.2, 0.2), toon(0x4A321E), X1, 1.1, 4.6);
    S.plane(0.9, 0.7, toon(0x1A2450, 0x334488, 0.5), X1 - 2.6, 1.5, -4.48); var moon = S.label('🌙', { h: 0.35, stroke: false }); moon.position.set(X1 - 2.6, 1.55, -4.35);
        /* canapé, télé, console */
    add(new T.BoxGeometry(3.6, 0.45, 1.0), toon(0x2E6B5A), X1, 0.23, 1.0); add(new T.BoxGeometry(3.6, 0.9, 0.3), toon(0x285E50), X1, 0.6, 1.5);
    [-1, 1].forEach(function (sd) { add(new T.BoxGeometry(0.3, 0.7, 1.0), toon(0x285E50), X1 + sd * 1.9, 0.35, 1.0); });
    add(new T.BoxGeometry(2.2, 0.5, 0.6), toon(0x2A2D48), X1, 0.25, -2.6);
    add(new T.BoxGeometry(2.4, 1.4, 0.12), toon(0x111116), X1, 1.25, -2.75);
    var scrM = new T.MeshBasicMaterial({ color: 0x3E7BFF }), scr = S.plane(2.2, 1.2, scrM, X1, 1.25, -2.68);
    var tvl = new T.PointLight(0x5A8CFF, 1.2, 7); tvl.position.set(X1, 1.3, -1.8); scene.add(tvl);
    add(new T.BoxGeometry(0.5, 0.1, 0.4), toon(0xF2EFE6), X1 + 0.6, 0.55, -2.55);
    var lamp1 = new T.PointLight(0xFFB060, 0.5, 6); lamp1.position.set(X1 + 3, 2.2, 0); scene.add(lamp1);
    var clock = S.label('23 h 47 · 🎮', { col: '#FFD36B', h: 0.3 }); clock.position.set(X1 + 2.4, 1.7, -4.3);
    var att = [['Lancelot', -1.1], ['Raphael', 0], ['Oscar', 1.1]].map(function (q) {
      var a = S.actor({ id: '__a' + q[0], name: q[0], color: '#F2EFE6' }, { traits: trOf(q[0]), tag: true }); a.put(X1 + q[1], 1.12, Math.PI); a.face = Math.PI; a.ride = 0.1; return a;
    });
    var raph = att[1];
    var phone = S.label('📞 APPEL ENTRANT\n👩 MAMAN DE RAPH', { col: '#F2EFE6', bg: '#1E8E4E', border: '#FFFFFF', h: 0.36, depthTest: false }); phone.visible = false;
    var phone2 = S.label('📞 MAMAN DE RAPH\nen ligne…', { col: '#F2EFE6', bg: '#1E8E4E', border: '#FFFFFF', h: 0.13, depthTest: false }); phone2.visible = false;
    var bR = bub('Allô maman ?'), bO = bub('😬', '#07080F'), bL = bub('Oh non…', '#07080F');
    var rings = []; for (var r = 0; r < 5; r++) { var rm = add(new T.TorusGeometry(0.4, 0.03, 6, 32), S.basic(0x3EE6E0, 0.7), 0, 0, 0); rm.castShadow = false; rm.visible = false; rings.push(rm); }
    var playT = 0, lastR = -1, fired = {};
    function once(k, f) { if (!fired[k]) { fired[k] = 1; f(); } }
    function cam(ex, ey, ez, lx, ly, lz, k) { var c = S.cam.position; k = k == null ? 1 : k; c.set(c.x + (ex - c.x) * k, c.y + (ey - c.y) * k, c.z + (ez - c.z) * k); S._lk = S._lk || new T.Vector3(); S._lk.set(S._lk.x + (lx - S._lk.x) * k, S._lk.y + (ly - S._lk.y) * k, S._lk.z + (lz - S._lk.z) * k); S.cam.lookAt(S._lk); }
    function ringsAt(p, on, t) { rings.forEach(function (rm, i) { var q = (t * 0.8 + i / rings.length) % 1; rm.visible = on; if (!on) return; rm.position.set(p.x, p.y, p.z); rm.lookAt(S.cam.position); rm.scale.setScalar(0.3 + q * 3); rm.material.opacity = 0.7 * (1 - q); }); }
    /* le public (pour les réponses) */
    var n = opt.players.length, marks = {};
    opt.players.forEach(function (p, i) {
      var row = i < 4 ? 0 : 1, j = row ? i - 4 : i, x = 1.3 + j * 1.05 + row * 0.5, z = 1.0 - row * 1.3;
      var a = S.actor(p); a.put(x, z, faceTo(x, z, -2.4, -1.6)); a.face = faceTo(x, z, -2.4, -1.6) * 0.6;
      var mk = S.label('', { col: '#F2EFE6', h: 0.42 }); mk.visible = false; mk.position.set(x, 1.95, z); marks[p.id] = mk;
    });
    var V = {}, playing = false;
    S.upd.push(function (dt, t) {
      var vi = V.r || 0;
      playing = !!V.until && !V.reveal;
      if (vi !== lastR) { lastR = vi; playT = 0; fired = {}; }
      if (!playing) {
        [bEva, bLan, bR, bO, bL, phone].forEach(function (l) { l.visible = false; }); sweat.forEach(function (l) { l.visible = false; }); ringsAt(null, false, t);
        if (V.reveal) { cam(1.2, 2.7, 7.8, 0.2, 1.3, -0.4, 1); }
        return;
      }
      playT += dt; var u = playT;
      if (vi === 0) {
        /* ---- Lancelot croise Eva ---- */
        once('s', function () { lan.put(X0 - 4.5, 0.6, Math.PI / 2); eva.put(X0 + 4.5, 0.6, -Math.PI / 2); lan.go(X0 - 0.55, 0.6, Math.PI / 2); eva.go(X0 + 0.55, 0.6, -Math.PI / 2); lan.pose = eva.pose = ''; lan.m.rotation.z = 0; });
        once('hi', function () {}); 
        if (u > 2.9) { eva.face = -Math.PI / 2 + 0.25; var ue = eva.m.userData; ue.arm.rotation.z = u < 5.2 ? -2.5 + Math.sin(t * 12) * 0.35 : -0.1; }
        bEva.visible = u > 2.9 && u < 5.4; bEva.position.set(eva.m.position.x, 2.0, eva.m.position.z);
        if (u > 3.0 && u < 3.1) once('chime', function () { ev('chime'); });
        var panic = u > 4.6; lan.tag.visible = eva.tag.visible = !panic;
        if (panic) {
          once('panic', function () { ev('shout'); });
          lan.face = 0.35; var ul = lan.m.userData;
          lan.m.rotation.z = Math.sin(t * 38) * 0.05; ul.head.rotation.x = Math.sin(t * 9) * 0.1;
          ul.arm.rotation.z = -1.6 + Math.sin(t * 11) * 0.7; ul.armL.rotation.z = 1.6 - Math.sin(t * 13) * 0.7;
          bLan.visible = true; bLan.set(ZH[Math.floor((u - 4.6) / 1.8) % ZH.length]); bLan.position.set(lan.m.position.x + 0.1, 1.62, lan.m.position.z + 0.3);
          sweat.forEach(function (l, i) { var k = (t * 1.3 + i / 3) % 1; l.visible = true; l.position.set((i - 1) * 0.28, 1.25 - k * 0.5, 0.25); l.material.opacity = 1 - k; });
          var hp = lan.m.position.clone(); hp.y = 1.0; ringsAt(hp, true, t);
          cam(X0 - 0.55 + 1.1, 1.35, 0.6 + 2.8, X0 - 0.55, 1.05, 0.6, Math.min(1, dt * 3));
        } else {
          bLan.visible = false; sweat.forEach(function (l) { l.visible = false; }); ringsAt(null, false, t);
          cam(X0, 2.0, 6.5, X0, 1.0, 0.2, u < 0.1 ? 1 : Math.min(1, dt * 2));
        }
      } else {
        /* ---- le grenier : la daronne appelle ---- */
        once('s', function () { att.forEach(function (a) { a.pose = 'phone'; a.face = Math.PI; if (a.tag) a.tag.visible = true; }); });
        scrM.color.setHSL((t * 0.15) % 1, 0.7, 0.5 + Math.sin(t * 7) * 0.08); tvl.color.copy(scrM.color);
        var ring = u > 1.8 && u < 4.4, ans = u >= 4.4;
        if (ring) { once('ring1', function () { ev('ring'); }); if (u > 3.0) once('ring2', function () { ev('ring'); }); }
        /* assis sur le canapé : cuisses à l'horizontale vers la télé */
        att.forEach(function (a) { a.m.userData.legs.forEach(function (lg) { lg.rotation.x = -1.45; lg.rotation.z = 0; }); });
        phone.visible = ring; phone2.visible = ans && u < 8;
        if (ring) phone.position.set(raph.m.position.x, 1.55 + Math.abs(Math.sin(t * 12)) * 0.06, raph.m.position.z - 0.5);
        phone2.position.set(raph.m.position.x + 0.5, 1.22, raph.m.position.z - 0.45);
        if (ans) {
          raph.pose = ''; var ur = raph.m.userData; ur.arm.rotation.z = -2.7; ur.arm.rotation.x = -0.4; ur.head.rotation.z = -0.12;
          att[0].pose = att[2].pose = ''; att[0].face = Math.PI + 0.6; att[2].face = Math.PI - 0.6;
          bR.visible = u < 6.4; bR.position.set(raph.m.position.x, 1.5, raph.m.position.z);
          bL.visible = u > 6.6 && u < 9; bL.position.set(att[0].m.position.x, 1.5, att[0].m.position.z);
          bO.visible = u > 7.4 && u < 10; bO.position.set(att[2].m.position.x, 1.5, att[2].m.position.z);
          var hp2 = raph.m.position.clone(); hp2.x -= 0.25; hp2.y = 1.0; ringsAt(hp2, true, t);
          cam(X1 + 0.5, 1.75, -2.0, X1 + 0.1, 0.75, 0.95, Math.min(1, dt * 2.5)); att.forEach(function (a) { if (a.tag) a.tag.visible = false; });
        } else {
          ringsAt(null, false, t);
          cam(X1 + 3.0, 1.9, -1.9, X1 - 0.2, 0.9, 0.4, u < 0.1 ? 1 : Math.min(1, dt * 2));
        }
      }
    });
    S.start();
    return {
      sync: function (v) {
        V = v; var R = v.reveal, voted = setOf(v.voted);
        S.actors.forEach(function (a) {
          if (a.id.indexOf('__') === 0) return; var mk = marks[a.id];
          if (R) { var ans = R[a.id]; if (ans) { var ok = ans[0] === v.c.ok; mk.set('ABCD'[ans[0]]); mk.material.color.set(ok ? '#7BE36B' : '#FF4D5E'); mk.visible = true; a.pose = ok ? 'jump' : 'sad'; } else { mk.visible = true; mk.set('…'); mk.material.color.set('#8A8DA8'); a.pose = 'sad'; } }
          else { mk.visible = !!voted[a.id]; mk.set('✓'); mk.material.color.set('#3EE6E0'); a.pose = voted[a.id] ? 'raise' : 'think'; }
        });
      },
      dispose: S.dispose
    };
  }

  /* ================= Pablo Pronos : le stade ================= */
  function pronos(S, opt) {
    var T = S.T, scene = S.scene, add = S.add, toon = S.toon;
    scene.background = new T.Color(0x0a1020); scene.fog = new T.Fog(0x0a1020, 30, 60);
    S.lights({ sky: 0xdfe8ff, ground: 0x1a3a22, hemi: 0.85, sunI: 0.7, sx: 4, sy: 16, sz: 6 });
    var PW = 16, PH = 10;
    /* city stade de Saint-Jacques : pelouse synthétique, bitume autour, grillages */
    var pitch = S.ctex(512, 320, function (g, w, h) {
      for (var i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#2C7F52' : '#31895A'; g.fillRect(i * w / 16, 0, w / 16, h); }
      for (var n = 0; n < 2500; n++) { g.fillStyle = 'rgba(255,255,255,' + (Math.random() * 0.05) + ')'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
      g.strokeStyle = '#F2EFE6'; g.lineWidth = 4; g.strokeRect(8, 8, w - 16, h - 16); g.beginPath(); g.moveTo(w / 2, 8); g.lineTo(w / 2, h - 8); g.stroke();
      g.beginPath(); g.arc(w / 2, h / 2, 40, 0, 6.3); g.stroke(); g.beginPath(); g.arc(8, h / 2, 70, -1.57, 1.57); g.stroke(); g.beginPath(); g.arc(w - 8, h / 2, 70, 1.57, 4.71); g.stroke();
    });
    var asph = S.ctex(256, 256, function (g, w, h) { g.fillStyle = '#3A3C46'; g.fillRect(0, 0, w, h); for (var n = 0; n < 1800; n++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,.18)' : 'rgba(255,255,255,.06)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } });
    asph.wrapS = asph.wrapT = T.RepeatWrapping; asph.repeat.set(10, 7);
    S.plane(60, 40, new T.MeshToonMaterial({ map: asph, gradientMap: S.grad }), 0, -0.01, 0, -Math.PI / 2).receiveShadow = true;
    S.plane(PW + 1, PH + 1, new T.MeshToonMaterial({ map: pitch, gradientMap: S.grad }), 0, 0.01, 0, -Math.PI / 2).receiveShadow = true;
    /* grillages (pas devant, pour garder la vue) */
    var mesh = S.ctex(128, 128, function (g, w, h) { g.strokeStyle = 'rgba(200,205,215,.85)'; g.lineWidth = 2; for (var d = -w; d < w * 2; d += 16) { g.beginPath(); g.moveTo(d, 0); g.lineTo(d + h, h); g.stroke(); g.beginPath(); g.moveTo(d, h); g.lineTo(d + h, 0); g.stroke(); } });
    mesh.wrapS = mesh.wrapT = T.RepeatWrapping;
    var FX = PW / 2 + 1.1, FZ = PH / 2 + 0.9, FH = 2.2, postG = toon(0x5C606E);
    var fence = function (len, x, z, ry) { var t = mesh.clone(); t.needsUpdate = true; t.repeat.set(len / 0.9, FH / 0.9);
      var f = S.plane(len, FH, new T.MeshBasicMaterial({ map: t, transparent: true, side: T.DoubleSide, depthWrite: false }), x, FH / 2, z); f.rotation.y = ry; };
    fence(PW + 2.2, 0, -FZ, 0); fence(PH + 1.8, -FX, 0, Math.PI / 2); fence(PH + 1.8, FX, 0, Math.PI / 2);
    for (var fx = -FX; fx <= FX + 0.01; fx += (2 * FX) / 8) add(new T.CylinderGeometry(0.05, 0.05, FH, 6), postG, fx, FH / 2, -FZ);
    [-FX, FX].forEach(function (x) { for (var fz = -FZ; fz <= FZ + 0.01; fz += (2 * FZ) / 5) add(new T.CylinderGeometry(0.05, 0.05, FH, 6), postG, x, FH / 2, fz); });
    /* petit muret devant */
    add(new T.BoxGeometry(PW + 2.2, 0.35, 0.12), toon(0x5C606E), 0, 0.17, FZ);
    /* cages */
    var netM = S.basic(0xF2EFE6, 0.35), postM = toon(0xF2EFE6);
    [-1, 1].forEach(function (s) {
      var x = s * (PW / 2 + 0.5);
      [-1.2, 1.2].forEach(function (z) { add(new T.CylinderGeometry(0.05, 0.05, 1.2, 8), postM, x, 0.6, z); });
      var cb = add(new T.CylinderGeometry(0.05, 0.05, 2.4, 8), postM, x, 1.2, 0); cb.rotation.x = Math.PI / 2;
      var nt = S.plane(2.4, 1.2, netM, x + s * 0.6, 0.6, 0); nt.rotation.y = Math.PI / 2;
    });
    /* les tribunes sont des boîtes de nuit : danseurs, néons, boule à facettes, lasers */
    var dance = S.ctex(256, 64, function (g, w, h) { g.fillStyle = '#0B0714'; g.fillRect(0, 0, w, h); for (var i = 0; i < 200; i++) { g.fillStyle = ['#FF3E8A', '#3EE6E0', '#B98CFF', '#FFD36B', '#F2EFE6'][i % 5]; var x = (i * 37) % w, y = (i * 13) % h; g.beginPath(); g.arc(x, y, 3, 0, 6.3); g.fill(); g.fillRect(x - 1, y + 2, 2, 5); } });
    dance.wrapS = T.RepeatWrapping; dance.repeat.set(4, 1);
    var danceM = new T.MeshBasicMaterial({ map: dance }), stands = [], neons = [];
    var NEON = [0xFF3E8A, 0x3EE6E0, 0xB98CFF, 0xFFD36B];
    var neon = function (geo, x, y, z) { var m = new T.MeshBasicMaterial({ color: NEON[neons.length % 4] }), o = add(geo, m, x, y, z); o.castShadow = false; neons.push(o); return o; };
    for (var k = 0; k < 4; k++) { var z0 = -(PH / 2 + 1.6 + k * 1.1), b = add(new T.BoxGeometry(PW + 8, 0.6, 1.2), danceM, 0, 0.3 + k * 0.6, z0); b.castShadow = false; stands.push(b);
      neon(new T.BoxGeometry(PW + 8, 0.06, 0.06), 0, 0.62 + k * 0.6, z0 + 0.62); }
    [-1, 1].forEach(function (s) { for (var k2 = 0; k2 < 3; k2++) { var x0 = s * (PW / 2 + 2.4 + k2 * 1.1), b2 = add(new T.BoxGeometry(1.2, 0.6, PH + 4), danceM, x0, 0.3 + k2 * 0.6, 0); b2.castShadow = false; stands.push(b2);
      neon(new T.BoxGeometry(0.06, 0.06, PH + 4), x0 - s * 0.62, 0.62 + k2 * 0.6, 0); } });
    /* façades des boîtes : murs sombres derrière les gradins, enseignes */
    add(new T.BoxGeometry(PW + 10, 5, 0.4), toon(0x15101F), 0, 2.5, -(PH / 2 + 6.3)).castShadow = false;
    [-1, 1].forEach(function (s) { add(new T.BoxGeometry(0.4, 4, PH + 6), toon(0x15101F), s * (PW / 2 + 5.8), 2, 0).castShadow = false; });
    /* bâches « City stade de Saint-Jacques » sur les grillages des côtés */
    var bache = S.ctex(1024, 160, function (g, w, h) { g.fillStyle = '#12233F'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3EE6E0'; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12);
      g.fillStyle = '#FFFFFF'; g.font = '900 66px Arial Black, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('CITY STADE DE SAINT-JACQUES', w / 2, h / 2 + 4); });
    [-1, 1].forEach(function (s) { var b = S.plane(PH - 1, (PH - 1) * 160 / 1024, new T.MeshBasicMaterial({ map: bache, side: T.DoubleSide }), s * (FX - 0.03), 1.15, 0);
      b.rotation.y = -s * Math.PI / 2; b.scale.x = 1; });
    [-1, 1].forEach(function (s) { var l = S.label(s < 0 ? '🪩 NIGHT CLUB' : '🍸 VIP BAR', { col: s < 0 ? '#FF3E8A' : '#FFD36B', h: 0.55 }); l.position.set(s * (PW / 2 + 3.6), 2.9, 1.5); });
    /* boule à facettes */
    var disco = add(new T.SphereGeometry(0.55, 14, 10), new T.MeshToonMaterial({ color: 0xE6ECF8, emissive: 0x8090B0, emissiveIntensity: 0.7, gradientMap: S.grad, flatShading: true }), -(PW / 2 + 3.2), 4.3, -2.5); disco.castShadow = false;
    add(new T.CylinderGeometry(0.02, 0.02, 1.4, 4), toon(0x8C8FA3), -(PW / 2 + 3.2), 5.4, -2.5).castShadow = false;
    /* lasers */
    var lasers = [];
    [[-7, -(PH / 2 + 5.5)], [7, -(PH / 2 + 5.5)], [-(PW / 2 + 5.4), -3], [PW / 2 + 5.4, 3]].forEach(function (q, i) {
      var g = new T.CylinderGeometry(0.03, 0.03, 14, 6); g.translate(0, 7, 0);
      var m = new T.MeshBasicMaterial({ color: NEON[i % 4], transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false });
      var l = add(g, m, q[0], 4.2, q[1]); l.castShadow = false; l.receiveShadow = false; lasers.push(l); });
    S.upd.push(function (dt, t) {
      neons.forEach(function (o, i) { o.material.color.setHex(NEON[(Math.floor(t * 2.2) + i) % 4]); });
      disco.rotation.y += dt * 1.2;
      lasers.forEach(function (l, i) { l.rotation.z = Math.sin(t * 1.3 + i * 1.7) * 0.9; l.rotation.x = Math.cos(t * 1.1 + i) * 0.5 + (i < 2 ? 0.6 : 0); l.material.color.setHex(NEON[(Math.floor(t * 1.5) + i) % 4]); });
      dance.offset.x = Math.sin(t * 6) * 0.004; dance.offset.y = Math.abs(Math.sin(t * 7)) * 0.03;
    });
    /* danseurs dans les tribunes-boîtes : petits bonshommes qui sautent */
    var dancers = [], SK = [0xF0C8AA, 0xC08A5E, 0x8A5A3A, 0xE8B894, 0x6B4A30], SH = [0xFF3E8A, 0x3EE6E0, 0xB98CFF, 0xFFD36B, 0xF2EFE6, 0x7BE36B];
    var dancer = function (x, y, z, i) { var g = new T.Group(); g.position.set(x, y, z);
      var b = add(new T.CylinderGeometry(0.13, 0.17, 0.42, 8), toon(SH[i % SH.length]), 0, 0.21, 0, g), h = add(new T.SphereGeometry(0.13, 10, 8), toon(SK[i % SK.length]), 0, 0.55, 0, g);
      var la = add(new T.BoxGeometry(0.06, 0.32, 0.06), toon(SK[i % SK.length]), -0.18, 0.45, 0, g), ra = add(new T.BoxGeometry(0.06, 0.32, 0.06), toon(SK[i % SK.length]), 0.18, 0.45, 0, g);
      [b, h, la, ra].forEach(function (o) { o.castShadow = false; }); scene.add(g); dancers.push({ g: g, y: y, la: la, ra: ra, ph: i * 1.37, sp: 5 + (i % 4) }); };
    var di = 0;
    for (var row = 0; row < 4; row++) for (var dx = -(PW / 2 + 3); dx <= PW / 2 + 3; dx += 1.5 + (row % 2) * 0.3) { if (row === 0 && Math.abs(dx + 10.1) < 1) continue; dancer(dx + (row % 2) * 0.7, 0.6 + row * 0.6, -(PH / 2 + 1.6 + row * 1.1), di++); }
    [-1, 1].forEach(function (s) { for (var row = 0; row < 3; row++) for (var dz = -(PH / 2 + 1); dz <= PH / 2 + 1; dz += 1.6) dancer(s * (PW / 2 + 2.4 + row * 1.1), 0.6 + row * 0.6, dz + (row % 2) * 0.6, di++); });
    S.upd.push(function (dt, t) { dancers.forEach(function (d) { var k = Math.sin(t * d.sp + d.ph); d.g.position.y = d.y + Math.abs(k) * 0.18; d.g.rotation.y = Math.sin(t * 1.3 + d.ph) * 0.6;
      d.la.rotation.z = 2.4 + k * 0.5; d.ra.rotation.z = -2.4 + k * 0.5; d.la.position.y = d.ra.position.y = 0.6; }); });
    /* dans les tribunes : Yohan et Youssef qui s'embrassent */
    var lovers = [S.actor({ id: '__kYohan', name: 'Yohan', color: '#3EE6E0' }, { tag: true, scale: 1.35 }), S.actor({ id: '__kYoussef', name: 'Youssef', color: '#3EE6E0' }, { tag: true, scale: 1.35, traits: { skin: '#A8714A', hair: '#1A0E08', hs: 'curly', shirt: '#1B1D2E', pants: '#1B1D2E' } })];
    lovers.forEach(function (a, i) { a.ride = 0.6; a.put(-10.4 + i * 0.5, -6.6, i ? -Math.PI / 2 : Math.PI / 2); a.face = i ? -Math.PI / 2 : Math.PI / 2; if (a.tag) a.tag.position.y = i ? 1.72 : 1.42; });
    var loveT = 0;
    S.upd.push(function (dt, t) {
      lovers.forEach(function (a, i) { var ud = a.m.userData; a.m.position.y = 0.6; ud.head.rotation.z = (i ? -1 : 1) * 0.25; ud.arm.rotation.x = -1.2; ud.armL.rotation.x = -1.2; ud.arm.rotation.z = 0.5; ud.armL.rotation.z = -0.5; a.m.rotation.z = (i ? -1 : 1) * Math.sin(t * 4) * 0.04; });
      loveT -= dt; if (loveT <= 0) { loveT = 1.1; var l = S.label(['❤️', '💋', '❤️'][Math.floor(t) % 3], { h: 0.4, stroke: false }); l.position.set(-10.15 + (Math.random() - 0.5) * 0.3, 2.5, -6.6); scene.add(l); var t0 = t; S.upd.push(function (d2, t2) { if (!l.parent) return; var k = t2 - t0; l.position.y = 2.3 + k * 0.5; l.material.opacity = Math.max(0, 1 - k / 1.6); if (k > 1.6) scene.remove(l); }); }
    });
    /* banc des potes, au bord du terrain */
    opt.players.forEach(function (p, i) { var x = (i - (opt.players.length - 1) / 2) * 1.1, a = S.actor(p, { scale: 1.1 }); a.put(x, PH / 2 + 1.4, Math.PI); a.face = Math.PI; a.tag.position.y = 1.5; });
    var betTag = {}; opt.players.forEach(function (p) { var a = S.byId(p.id), t = S.label('', { col: '#FFD36B', h: 0.26 }); t.position.set(a.m.position.x, 2.1, a.m.position.z); t.visible = false; betTag[p.id] = t; });
    /* les équipes */
    var GEN = [{ hs: 'buzz', skin: '#A87350' }, { hs: 'short', skin: '#F0C8AA' }, { hs: 'curly', skin: '#6B4A30' }, { hs: 'swept', skin: '#E8B894' }, { hs: 'fringe', skin: '#C08A5E' }];
    var FORM = [[-7.2, 0], [-4.5, -2.6], [-4.5, 2.6], [-1.8, -1.2], [-1.8, 1.4]];
    var teams = [{ name: 'CIRCONCIS', shirt: '#1B2F6B', pants: '#D8213B', dir: 1 }, { name: 'PREPUCE', shirt: '#F2F2F2', pants: '#3EB1E8', dir: -1 }];
    var foot = [];
    teams.forEach(function (tm, ti) { FORM.forEach(function (f, i) { var a = S.actor({ id: '__' + tm.name + i, name: '' }, { tag: false, scale: 0.85, speed: 4.2, traits: { skin: GEN[i].skin, hair: '#1A1410', hs: GEN[i].hs, mouth: 'neutral', shirt: tm.shirt, pants: tm.pants } }); var hx = f[0] * tm.dir, hz = f[1] * tm.dir; a.put(hx, hz); a.home = new T.Vector2(hx, hz); a.team = ti; foot.push(a); }); });
    var ball = add(new T.SphereGeometry(0.13, 14, 10), toon(0xFFFFFF), 0, 0.13, 0);
    var bv = new T.Vector3(), btgt = new T.Vector3(), holder = null, passT = 0, goalT = -1, goalSide = 0;
    var banner = S.label('', { col: '#FFD36B', h: 1.2, depthTest: false }); banner.visible = false;
    var V = {}, lastBanner = null;
    function kick() {
      var team = holder ? holder.team : Math.random() < 0.5 ? 0 : 1, mates = foot.filter(function (a) { return a.team === team && a !== holder; });
      var to = mates[Math.floor(Math.random() * mates.length)];
      btgt.set(to.m.position.x + teams[team].dir * 1.2, 0.13, to.m.position.z); holder = null; passT = 0;
      if (Math.random() < 0.3) { var opp = foot.filter(function (a) { return a.team !== team; }); var o = opp[Math.floor(Math.random() * opp.length)]; btgt.set(o.m.position.x, 0.13, o.m.position.z); }
    }
    S.upd.push(function (dt, t) {
      var match = V.phase === 'match' || V.phase === 'end';
      foot.forEach(function (a) { a.m.visible = match; }); ball.visible = match;
      if (!match) { var an = t * 0.12; lookAt(S, Math.sin(an) * 16, 9, Math.cos(an) * 16, 0, 0, 0); return; }
      if (goalT >= 0) {
        goalT += dt; var gx = goalSide * (PW / 2 + 0.9);
        ball.position.lerp(new T.Vector3(gx, 0.5, 0.2), Math.min(1, dt * 5));
        foot.forEach(function (a) { var sc = teams[a.team].dir === goalSide; a.pose = sc ? 'jump' : 'sad'; });
      } else {
        foot.forEach(function (a) { if (a.pose === 'jump' || a.pose === 'sad') a.pose = ''; });
        if (holder) { ball.position.set(holder.m.position.x + teams[holder.team].dir * 0.3, 0.13, holder.m.position.z); passT += dt; if (passT > 0.8) kick(); }
        else { var d = btgt.clone().sub(ball.position); if (d.length() < 0.15) { kick(); } else ball.position.add(d.setLength(Math.min(d.length(), dt * 7))); ball.rotation.x += dt * 10;
          var near = null, nd = 1e9; foot.forEach(function (a) { var dd = a.m.position.distanceTo(ball.position); if (dd < nd) { nd = dd; near = a; } }); if (nd < 0.35 && Math.random() < 0.08) { holder = near; passT = 0; } }
        foot.forEach(function (a) { var hx = a.home.x + (ball.position.x - a.home.x) * 0.35, hz = a.home.y + (ball.position.z - a.home.y) * 0.3; a.go(hx, hz); });
        var chasers = foot.slice().sort(function (p, q) { return p.m.position.distanceTo(ball.position) - q.m.position.distanceTo(ball.position); });
        [0, 1].forEach(function (tm) { var c = chasers.filter(function (a) { return a.team === tm; })[0]; if (c) c.go(ball.position.x, ball.position.z); });
      }
      lookAt(S, ball.position.x * 0.5, 8.5, 14, ball.position.x * 0.6, 0, 0.5);
      /* les potes : ils sautent si leur prono mène */
      var lead = V.sp > V.so ? 0 : V.sp === V.so ? 1 : 2;
      S.actors.forEach(function (a) { if (a.id.indexOf('__') === 0) return; var b = V.bets && V.bets[a.id]; a.pose = b ? (b[0] === lead ? 'cheer' : 'sad') : ''; });
      if (banner.visible) { banner.position.set(S.cam.position.x * 0.9, 4.2, 6); banner.scale.setScalar(banner.scale.y); }
    });
    S.start();
    return {
      sync: function (v) {
        V = v;
        Object.keys(betTag).forEach(function (id) { var b = v.bets && v.bets[id], t = betTag[id]; t.visible = !!b || (v.voted || []).indexOf(id) >= 0; t.set(b ? b[1] + ' 🥫 ' + ['CIRCONCIS', 'NUL', 'PRÉPUCE'][b[0]] : '✓'); });
        if (v.banner !== lastBanner) {
          lastBanner = v.banner; banner.visible = !!v.banner; if (v.banner) banner.set(v.banner.replace(' · ', '\n'));
          if (v.banner && v.banner.indexOf('BUT ') === 0) { goalSide = v.banner.indexOf('CIRCONCIS') > 0 ? 1 : -1; goalT = 0; holder = null; }
          else if (!v.banner || v.banner.indexOf('ANNUL') >= 0) { if (goalT >= 0) { goalT = -1; ball.position.set(0, 0.13, 0); btgt.set(0, 0.13, 0); } }
        }
      },
      dispose: S.dispose
    };
  }

  /* ================= Blind Test raciste : le plateau télé A / B ================= */
  function quiz(S, opt) {
    var T = S.T, scene = S.scene, add = S.add, toon = S.toon;
    scene.background = new T.Color(0x0c0a1c); scene.fog = new T.Fog(0x0c0a1c, 18, 36);
    S.lights({ sky: 0xd0c8ff, ground: 0x221a3a, hemi: 0.75, sunI: 0.5, sx: 0, sy: 12, sz: 9 });
    var grid = S.ctex(256, 256, function (g, w, h) { g.fillStyle = '#15122A'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3A2E6A'; g.lineWidth = 2; for (var i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, h); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); } });
    grid.wrapS = grid.wrapT = T.RepeatWrapping; grid.repeat.set(10, 8);
    S.plane(40, 30, new T.MeshToonMaterial({ map: grid, gradientMap: S.grad }), 0, 0, 0, -Math.PI / 2).receiveShadow = true;
    add(new T.BoxGeometry(20, 7, 0.3), toon(0x15122A), 0, 3.5, -4.5);
    var Z = [{ k: 'A', x: -3.1, col: 0x4DA3FF, css: '#4DA3FF' }, { k: 'B', x: 3.1, col: 0xFF3E8A, css: '#FF3E8A' }];
    Z.forEach(function (z) {
      z.disc = add(new T.CylinderGeometry(1.9, 1.9, 0.08, 40), toon(z.col, z.col, 0.35), z.x, 0.04, 0.3); z.disc.castShadow = false;
      z.ring = add(new T.TorusGeometry(1.95, 0.06, 6, 48), S.basic(z.col), z.x, 0.1, 0.3); z.ring.rotation.x = Math.PI / 2;
      var pan = add(new T.BoxGeometry(2.6, 2.6, 0.2), toon(0x1A1530, z.col, 0.15), z.x, 3.4, -4.25);
      var lt = S.label(z.k, { col: z.css, h: 2.0 }); lt.position.set(z.x, 3.4, -4.0);
      z.spot = new T.SpotLight(z.col, 0, 14, 0.38, 0.5, 1.2); z.spot.position.set(z.x, 7, 2.5); z.spot.target.position.set(z.x, 0, 0.3); scene.add(z.spot); scene.add(z.spot.target);
    });
    var sc = {};
    opt.players.forEach(function (p, i) { var a = S.actor(p); a.home = [((i % 4) - 1.5) * 0.75, 1.6 + Math.floor(i / 4) * 0.85]; a.put(a.home[0], a.home[1], 0); sc[p.id] = S.label('', { col: '#FFD36B', h: 0.24, par: a.m }); sc[p.id].position.set(0, 1.68, 0); });
    var V = {};
    S.upd.push(function (dt, t) { Z.forEach(function (z) { z.ring.scale.setScalar(1 + Math.sin(t * 3) * 0.02); }); });
    S.start();
    return {
      sync: function (v) {
        V = v; var R = v.reveal;
        var win = R ? (R.A.length > R.B.length ? 'A' : R.B.length > R.A.length ? 'B' : 'AB') : '';
        Z.forEach(function (z) { z.spot.intensity = R && win.indexOf(z.k) >= 0 ? 2.2 : 0; });
        S.actors.forEach(function (a) {
          var s = v.score ? v.score[a.id] : 0; if (sc[a.id]) sc[a.id].set(s ? s + ' pt' + (s > 1 ? 's' : '') : '');
          if (!R) { a.go(a.home[0], a.home[1], 0); a.pose = (v.voted || []).indexOf(a.id) >= 0 ? 'think' : ''; a.setGrey(false); return; }
          var k = R.A.indexOf(a.id) >= 0 ? 'A' : R.B.indexOf(a.id) >= 0 ? 'B' : '';
          if (!k) { a.go(a.home[0], a.home[1] + 1.2, 0); a.setGrey(true); a.pose = 'sad'; return; }
          var list = R[k], i = list.indexOf(a.id), z = Z[k === 'A' ? 0 : 1], ang = i / Math.max(1, list.length) * 6.28, rad = list.length > 1 ? 0.95 : 0;
          a.go(z.x + Math.cos(ang) * rad, 0.3 + Math.sin(ang) * rad * 0.7, 0); a.pose = win.indexOf(k) >= 0 ? 'cheer' : 'sad';
        });
      },
      dispose: S.dispose
    };
  }

  /* ================= Unpopular Opinion : le comedy club ================= */
  function unpop(S, opt) {
    var T = S.T, scene = S.scene, add = S.add, toon = S.toon;
    scene.background = new T.Color(0x140a10); scene.fog = new T.Fog(0x140a10, 16, 32);
    S.lights({ sky: 0xffd0c0, ground: 0x2a1418, hemi: 0.6, sunI: 0.4, sx: 6, sy: 10, sz: 8 });
    S.plane(40, 30, toon(0x2A1A1C), 0, 0, 0, -Math.PI / 2).receiveShadow = true;
    /* scène, rideau rouge, micro */
    add(new T.BoxGeometry(6, 0.5, 3.2), toon(0x3A2A22), -2.2, 0.25, -2.4);
    var curt = S.ctex(256, 128, function (g, w, h) { for (var i = 0; i < 16; i++) { var gr = g.createLinearGradient(i * 16, 0, i * 16 + 16, 0); gr.addColorStop(0, '#7A1020'); gr.addColorStop(0.5, '#C02838'); gr.addColorStop(1, '#7A1020'); g.fillStyle = gr; g.fillRect(i * 16, 0, 16, h); } });
    add(new T.BoxGeometry(7, 5.5, 0.2), new T.MeshToonMaterial({ map: curt, gradientMap: S.grad }), -2.2, 2.75, -4.0);
    var brick = S.ctex(128, 128, function (g, w, h) { g.fillStyle = '#5A2A22'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3A1A14'; g.lineWidth = 3; for (var y = 0; y < 8; y++) { g.beginPath(); g.moveTo(0, y * 16); g.lineTo(w, y * 16); g.stroke(); for (var x = 0; x < 4; x++) { var xx = x * 32 + (y % 2) * 16; g.beginPath(); g.moveTo(xx, y * 16); g.lineTo(xx, y * 16 + 16); g.stroke(); } } });
    brick.wrapS = brick.wrapT = T.RepeatWrapping; brick.repeat.set(6, 3);
    add(new T.BoxGeometry(24, 7, 0.3), new T.MeshToonMaterial({ map: brick, gradientMap: S.grad }), 0, 3.5, -4.3);
    var micX = -2.2, micZ = -1.6;
    add(new T.CylinderGeometry(0.03, 0.03, 1.4, 8), toon(0x2A2A30), micX + 0.35, 1.2, micZ + 0.25);
    add(new T.SphereGeometry(0.07, 10, 8), toon(0x8C8FA3), micX + 0.35, 1.95, micZ + 0.25);
    add(new T.CylinderGeometry(0.22, 0.25, 0.04, 16), toon(0x2A2A30), micX + 0.35, 0.52, micZ + 0.25);
    var spot = new T.SpotLight(0xfff0d0, 2.0, 14, 0.3, 0.5, 1.2); spot.position.set(micX + 1, 7, 2); spot.target.position.set(micX, 0.5, micZ); spot.castShadow = true; scene.add(spot); scene.add(spot.target);
    var neon = S.label('UNPOPULAR OPINION', { col: '#3EE6E0', h: 0.5 }); neon.position.set(-2.2, 5.0, -3.85);
    /* l'inconnu au micro */
    var anon = S.actor({ id: '__anon', name: '' }, { tag: false, scale: 1.1, traits: { skin: '#2A2A33', hair: '#111116', hs: 'buzz', shirt: '#22222A', pants: '#18181E', mouth: 'neutral' } });
    anon.put(micX, micZ, 0.4); anon.m.position.y = 0.5;
    var q = S.label('?', { col: '#FFD36B', h: 0.8 }); q.position.set(micX, 2.25, micZ + 0.3);
    var poof = []; for (var pf = 0; pf < 10; pf++) { var pm = new T.Mesh(new T.SphereGeometry(0.3, 10, 8), S.basic(0xffffff, 0.8)); pm.visible = false; scene.add(pm); poof.push(pm); }
    /* le public */
    var n = opt.players.length, thumbs = {};
    opt.players.forEach(function (p, i) {
      var row = i < 4 ? 0 : 1, j = row ? i - 4 : i, x = 1.2 + j * 1.05 + row * 0.5, z = 0.2 + row * 1.25;
      var a = S.actor(p); a.home = [x, z]; a.put(x, z, faceTo(x, z, micX, micZ) * 0.65);
      var th = S.label('', { h: 0.42, stroke: false }); th.visible = false; th.position.set(x, 1.95, z); thumbs[p.id] = th;
    });
    var V = {}, author = null, poofT = -1;
    S.upd.push(function (dt, t) {
      if (poofT >= 0) { poofT += dt; poof.forEach(function (pm, k) { var ang = k / poof.length * 6.28, a = poofT; pm.visible = a < 0.7; pm.position.set(micX + Math.cos(ang) * (0.3 + a * 1.2), 1.0 + (k % 3) * 0.3 + a * 0.6, micZ + Math.sin(ang) * (0.3 + a * 0.8)); pm.scale.setScalar(0.6 + a); pm.material.opacity = 0.85 * (1 - a / 0.7); }); }
      if (anon.m.visible) { anon.m.position.y = 0.5; anon.m.userData.arm.rotation.z = -0.9 + Math.sin(t * 2) * 0.3; }
      var au = author && S.byId(author); if (au && au.onStage) { au.m.position.y = 0.5 + (au.pose === 'cheer' ? au.by : 0); }
    });
    S.start();
    return {
      sync: function (v) {
        V = v;
        var rev = v.phase === 'reveal', yes = setOf(v.yes), no = setOf(v.no), voted = setOf(v.voted);
        if (rev && author !== v.author) { author = v.author; poofT = 0; }
        if (!rev && author) { var old = S.byId(author); if (old) { old.onStage = false; old.put(old.home[0], old.home[1], faceTo(old.home[0], old.home[1], micX, micZ) * 0.65); old.m.position.y = 0; } author = null; }
        anon.m.visible = q.visible = v.phase === 'vote';
        S.actors.forEach(function (a) {
          if (a.id.indexOf('__') === 0) return; var th = thumbs[a.id];
          if (v.phase === 'write') { a.pose = 'phone'; th.visible = !!voted[a.id]; th.set('✅'); return; }
          if (rev && a.id === v.author) { a.onStage = true; a.put(micX, micZ, 0.4); a.pose = yes && v.yes.length >= (v.no || []).length ? 'cheer' : 'sad'; th.visible = false; return; }
          if (rev) { th.visible = !!(yes[a.id] || no[a.id]); th.set(yes[a.id] ? '👍' : '👎'); a.pose = yes[a.id] ? 'raise' : no[a.id] ? 'sad' : ''; }
          else { th.visible = !!voted[a.id]; th.set('🤫'); a.pose = voted[a.id] ? '' : 'think'; }
        });
      },
      dispose: S.dispose
    };
  }


  /* ================= Duos sur la même case ================= */
  /* opt.duo : ry (Raph+Yohan) · yb (Yohan+Bilal) · ba (Bilal+Ael) · ao (Ael+Oscar) · oj (Oscar+Julien) · jl (Julien+Lancelot)
     opt.players = [A, B] · opt.onEvent(nom de bruitage | 'ready' | 'end') · opt.demo : shi fu mi joué tout seul et la scène tourne en boucle
     sync(v) : v.sfm = { a:'p|f|c', b:'p|f|c', r:manche } lance la révélation du shi fu mi */
  function duo(S, opt) {
    var T = S.T, scene = S.scene, add = S.add, toon = S.toon, kind = opt.duo, A0 = opt.players[0], B0 = opt.players[1];
    var ev = function (n) { try { if (opt.onEvent) opt.onEvent(n); } catch (e) {} };
    var tl = [], tt = 0, cam0 = null, camT = null, bubbles = [], fx = [];
    function at(t, f) { tl.push([t, f, false]); }
    function fire(dt) { tt += dt * (opt.ts || 1); tl.forEach(function (q) { if (!q[2] && tt >= q[0]) { q[2] = true; q[1](); } }); }
    function reset() { tt = 0; tl.forEach(function (q) { q[2] = false; }); }
    /* bulle de dialogue au-dessus d'un perso */
    function say(a, txt, dur, col) {
      bubbles.forEach(function (q) { if (q.isSay) q.life = 0; });
      var b = S.label(txt, { bg: '#F2EFE6', col: col || '#07080F', h: 0.33, stroke: false, par: a.m, maxW: 3.2 }); b.position.set(0, 1.78, 0); b.life = dur || 2.2; b.isSay = true; bubbles.push(b); return b;
    }
    function big(txt, col, y, dur, x, keep) { if (!keep) bubbles.forEach(function (q) { if (q.isBig) q.life = 0; }); var b = S.label(txt, { col: col || '#FFD36B', h: 0.62, depthTest: false }); b.position.set(x || 0, Math.min(y || 2.6, 2.6), 0.5); b.life = dur || 99; b.pop = 0; b.isBig = !keep; bubbles.push(b); return b; }
    S.upd.push(function (dt) {
      bubbles = bubbles.filter(function (b) {
        b.life -= dt; if (b.pop != null) { b.pop = Math.min(1, b.pop + dt * 4); var s = 0.6 + 0.4 * E(b.pop) + (b.pop < 1 ? 0.15 * Math.sin(b.pop * 9) : 0); if (!b.base) b.base = b.scale.clone(); b.scale.set(b.base.x * s, b.base.y * s, 1); }
        if (b.life <= 0) { if (b.parent) b.parent.remove(b); return false; } return true;
      });
      fx = fx.filter(function (f) { f.t += dt; var k = f.step(f.t, dt); if (!k) { f.objs.forEach(function (o) { if (o.parent) o.parent.remove(o); }); } return k; });
    });
    function clearAll() { bubbles.forEach(function (b) { if (b.parent) b.parent.remove(b); }); bubbles = []; fx.forEach(function (f) { f.objs.forEach(function (o) { if (o.parent) o.parent.remove(o); }); }); fx = []; }
    /* nuage de fumée (transformation, apparition) */
    function poof(x, y, z, col, n) {
      var objs = []; for (var i = 0; i < (n || 14); i++) { var m = new T.Mesh(new T.SphereGeometry(0.22 + Math.random() * 0.12, 10, 8), S.basic(col || 0xffffff, 0.85)); m.position.set(x, y, z); m.userData.v = new T.Vector3(Math.cos(i * 2.4) * 1.4, 0.4 + Math.random() * 1.2, Math.sin(i * 2.4) * 1.0); scene.add(m); objs.push(m); }
      fx.push({ t: 0, objs: objs, step: function (t, dt) { objs.forEach(function (m) { m.position.addScaledVector(m.userData.v, dt); m.userData.v.multiplyScalar(0.93); m.material.opacity = Math.max(0, 0.85 * (1 - t / 0.9)); m.scale.setScalar(1 + t * 1.5); }); return t < 0.9; } });
      ev('whoosh');
    }
    /* une canette qui vole d'un perso à l'autre (ou qui tombe et disparaît si to = null) */
    function can(from, to, delay) {
      var g = new T.Group(); add(new T.CylinderGeometry(0.08, 0.08, 0.24, 14), toon(0xD8DCE6), 0, 0, 0, g); add(new T.CylinderGeometry(0.081, 0.081, 0.13, 14), toon(0xE0303A), 0, 0, 0, g);
      g.visible = false; scene.add(g); var p0 = new T.Vector3(), p1 = new T.Vector3(), d0 = delay || 0;
      fx.push({ t: 0, objs: [g], step: function (t) {
        var q = (t - d0) / 0.85; if (q < 0) return true;
        if (!g.visible) { g.visible = true; ev('can'); }
        from.m.getWorldPosition(p0); p0.y += 1.2;
        if (to) { to.m.getWorldPosition(p1); p1.y += 1.0; g.position.lerpVectors(p0, p1, E(q)); g.position.y += Math.sin(Math.min(1, q) * Math.PI) * 1.3; }
        else { g.position.set(p0.x + q * 0.8, Math.max(0.1, p0.y + q * 1.2 - q * q * 3.2), p0.z + 0.4); g.children.forEach(function (c) { c.material.transparent = true; }); }
        g.rotation.z = q * 9; return q < (to ? 1 : 1.25);
      } });
    }
    function stars(a, dur) {
      var objs = [], n = 5; for (var i = 0; i < n; i++) { var s = S.label('★', { col: '#FFD36B', h: 0.22, stroke: false, par: a.m }); objs.push(s); }
      fx.push({ t: 0, objs: objs, step: function (t) { objs.forEach(function (s, i) { var ang = t * 4 + i / n * 6.28; s.position.set(Math.cos(ang) * 0.32, 1.42 + Math.sin(t * 6 + i) * 0.03, Math.sin(ang) * 0.32); }); return t < (dur || 3); } });
    }
    function npc(id, name, col, traits, o) { o = o || {}; var a = S.actor({ id: id, name: name, color: col }, { traits: traits, tag: o.tag, scale: o.scale, speed: o.speed }); if (o.tagTxt && a.tag) a.tag.set(o.tagTxt); return a; }
    /* poses en plus, appliquées après celles du socle */
    function xpose(a, k) { a.xp = k; a.xt = 0; }
    S.upd.push(function (dt, t) {
      S.actors.forEach(function (a) {
        if (!a.xp || !a.m.visible) return; a.xt += dt; var ud = a.m.userData;
        if (a.xp === 'wave') { ud.arm.rotation.z = -2.5 + Math.sin(a.xt * 12) * 0.35; ud.arm.rotation.x = 0; }
        else if (a.xp === 'pump') { var k = Math.min(3, a.xt / 0.45), ph = k % 1; ud.arm.rotation.x = k >= 3 ? -1.4 : -1.0 - Math.sin(ph * Math.PI) * 1.4; ud.arm.rotation.z = 0; }
        else if (a.xp === 'hand') { ud.arm.rotation.x = -1.4; ud.arm.rotation.z = 0; }
        else if (a.xp === 'beg') { ud.arm.rotation.x = -1.2; ud.armL.rotation.x = -1.2; ud.arm.rotation.z = 0.2; ud.armL.rotation.z = -0.2; ud.head.rotation.x = 0.2; }
        else if (a.xp === 'shout') { ud.arm.rotation.z = -2.2 + Math.sin(a.xt * 14) * 0.25; ud.armL.rotation.z = 2.2 - Math.sin(a.xt * 14) * 0.25; ud.head.rotation.x = -0.25; }
        else if (a.xp === 'punch') { ud.arm.rotation.x = -1.5 + Math.sin(a.xt * 22) * 0.6; ud.armL.rotation.x = -1.5 - Math.sin(a.xt * 22) * 0.6; }
        else if (a.xp === 'laugh') { ud.head.rotation.x = -0.35 + Math.sin(a.xt * 18) * 0.08; ud.arm.rotation.z = -0.5; ud.armL.rotation.z = 0.5; ud.arm.rotation.x = -0.9; ud.armL.rotation.x = -0.9; a.m.position.y = Math.abs(Math.sin(a.xt * 16)) * 0.06; }
        else if (a.xp === 'pant') { ud.head.rotation.x = 0.45 + Math.sin(a.xt * 9) * 0.08; ud.arm.rotation.x = -0.4; ud.armL.rotation.x = -0.4; }
        else if (a.xp === 'ko') { a.m.rotation.x = -Math.PI / 2 * E(a.xt * 3); a.m.position.y = 0.16 * E(a.xt * 3); }
        else if (a.xp === 'finger') { ud.arm.rotation.x = -1.85; ud.arm.rotation.z = 0.2; ud.armL.rotation.z = 0.15; ud.head.rotation.x = -0.1; }
        else if (a.xp === 'shock') { ud.arm.rotation.z = -0.9; ud.armL.rotation.z = 0.9; ud.head.rotation.x = -0.12; a.m.position.y = Math.abs(Math.sin(a.xt * 3)) < 0.2 ? 0.03 : 0; }
        else if (a.xp === 'holdhead') { ud.arm.rotation.x = -0.35; ud.armL.rotation.x = -0.35; ud.arm.rotation.z = -2.55; ud.armL.rotation.z = 2.55; ud.head.rotation.z = Math.sin(a.xt * 5) * 0.12; }
        else if (a.xp === 'kick') { ud.legs[1].rotation.x = -1.2 * Math.sin(Math.min(1, a.xt * 4) * Math.PI); }
      });
    });
    function stand(a) { a.xp = null; a.pose = ''; a.m.rotation.x = 0; a.m.position.y = 0; }
    /* mains du shi fu mi */
    var SF = { p: '✊', f: '✋', c: '✌️' }, BEAT = { p: 'c', f: 'p', c: 'f' };
    function hands(a, b, sa, sb, onDone, title) {
      var dl = [];
      [a, b].forEach(function (x) { stand(x); x.pose = ''; xpose(x, 'pump'); });
      ['SHI', 'FU', 'MI !'].forEach(function (w, i) { setTimeout(function () { if (!S.alive) return; dl.push(big(w, '#F2EFE6', 2.9, i < 2 ? 0.44 : 0.9)); ev('tick'); }, i * 450); });
      setTimeout(function () {
        if (!S.alive) return; ev('boom');
        bubbles.forEach(function (q) { if (q.isSay) q.life = 0; });
        var la = S.label(SF[sa], { h: 0.6, stroke: false, par: a.m }), lb = S.label(SF[sb], { h: 0.6, stroke: false, par: b.m });
        la.position.set(0, 2.0, 0); lb.position.set(0, 2.0, 0); la.life = lb.life = 3.2; la.isHand = lb.isHand = true; bubbles.push(la, lb);
        var w = sa === sb ? -1 : BEAT[sa] === sb ? 0 : 1;
        setTimeout(function () {
          if (!S.alive) return;
          if (w < 0) { big('ÉGALITÉ !', '#FFD36B', 2.9, 1.8); ev('wrong'); [a, b].forEach(function (x) { x.xp = 'hand'; }); }
          else { var W = w ? b : a, Lo = w ? a : b; big((title || W.p.name) + ' GAGNE !', '#7BE36B', 2.9, 2.0); ev('right'); stand(W); W.pose = 'cheer'; stand(Lo); Lo.pose = 'sad'; }
          if (onDone) onDone(w);
        }, 900);
      }, 1400);
    }
    /* sol : la case du plateau où ils se retrouvent */
    function tile(x, z, col, txt) {
      var g = new T.Group(); g.position.set(x, 0, z); scene.add(g);
      add(new T.CylinderGeometry(1.15, 1.25, 0.16, 6), toon(col || 0xFFD36B), 0, 0.08, 0, g).rotation.y = Math.PI / 6;
      add(new T.CylinderGeometry(0.95, 0.95, 0.02, 6), toon(0xF2EFE6), 0, 0.17, 0, g).rotation.y = Math.PI / 6;
      if (txt) { var l = S.label(txt, { col: '#07080F', h: 0.34, stroke: false, par: g }); l.position.set(0, 0.45, 0.9); }
      return g;
    }
    function ground(col, fog) { scene.background = new T.Color(fog); scene.fog = new T.Fog(fog, 14, 34); S.plane(60, 40, toon(col), 0, 0, 0, -Math.PI / 2).receiveShadow = true; }
    function tree(x, z, s) { s = s || 1; add(new T.CylinderGeometry(0.12 * s, 0.16 * s, 1.2 * s, 8), toon(0x6B4A2E), x, 0.6 * s, z); add(new T.SphereGeometry(0.75 * s, 12, 10), toon(0x3E9B4A), x, 1.6 * s, z); add(new T.SphereGeometry(0.5 * s, 10, 8), toon(0x4DB35A), x + 0.35 * s, 1.95 * s, z + 0.2); }
    function bush(x, z) { [[0, 0, 0.5], [0.45, 0.05, 0.4], [-0.4, 0.02, 0.38]].forEach(function (b) { add(new T.SphereGeometry(b[2], 10, 8), toon(0x3E9B4A), x + b[0], b[2] * 0.8, z + b[1]); }); }
    function lamp(x, z) { add(new T.CylinderGeometry(0.05, 0.07, 3, 8), toon(0x2A2D48), x, 1.5, z); var b = add(new T.SphereGeometry(0.18, 10, 8), toon(0xFFE7A0, 0xFFD36B, 0.9), x, 3.05, z); var l = new T.PointLight(0xffd59a, 0.7, 7); l.position.set(x, 2.9, z); scene.add(l); return b; }
    function street() {
      ground(0x2B2F45, 0x161A33); S.lights({ hemi: 0.75, sunI: 0.5 });
      var pav = S.ctex(256, 256, function (g, w, h) { g.fillStyle = '#3A3F5C'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2B2F45'; g.lineWidth = 4; for (var i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); } });
      pav.wrapS = pav.wrapT = T.RepeatWrapping; pav.repeat.set(10, 4); S.plane(30, 10, new T.MeshToonMaterial({ map: pav, gradientMap: S.grad }), 0, 0.01, -1, -Math.PI / 2).receiveShadow = true;
      for (var i = -3; i <= 3; i++) { var hgt = 4 + (i * 7 % 3 + 3) % 3; add(new T.BoxGeometry(2.9, hgt, 1.4), toon([0xC9B79A, 0xD8C8AA, 0xBFAE90][(i + 3) % 3]), i * 3, hgt / 2, -6.5);
        for (var w = 0; w < 3; w++) for (var r = 0; r < Math.floor(hgt) - 1; r++) S.plane(0.45, 0.6, toon(r === 0 && w === 1 ? 0x3A2A22 : 0x1F2850, (i + r + w) % 4 === 0 ? 0xFFD36B : 0, 0.6), i * 3 - 0.85 + w * 0.85, 1.1 + r * 1.05, -5.79); }
      lamp(-4.5, -3.5); lamp(4.5, -3.5);
    }
    var A, B, title = opt.title;
    function people() { A = S.actor(A0); B = S.actor(B0); }

    /* ---------- Raph + Yohan : le prêt éternel ---------- */
    if (kind === 'ry') {
      street(); tile(0, 0, 0xFFD36B, ''); people();
      var sfmOK = function () {};
      var start = function () {
        clearAll(); stand(A); stand(B); A.put(-3.5, 0.6, Math.PI / 2); B.put(3.5, 0.6, -Math.PI / 2); A.go(-0.75, 0.2, Math.PI / 2 - 0.5); B.go(0.75, 0.2, -Math.PI / 2 + 0.5); A.m.visible = B.m.visible = true;
      };
      at(0, start);
      at(1.6, function () { say(A, 'Allô, t\'es un lourd, rends ma thune 😤', 1.8); ev('chime'); });
      at(3.4, function () { say(B, 'Shi fu mi et je te rembourse plus tard 🤞', 2.2); });
      at(5.2, function () { A.pose = B.pose = 'think'; ev('ready'); S.waiting = true; if (opt.demo) setTimeout(function () { S.demoPick(); }, 1200); });
      S.after = function (w) {
        var W = w ? B : A, Lo = w ? A : B; S.waiting = false;
        setTimeout(function () {
          if (!S.alive) return; stand(W); stand(Lo); xpose(Lo, 'beg'); say(W, 'Je te rembourse lundi, promis 🤞', 2.4); ev('chime');
          can(Lo, W, 0.6); can(Lo, W, 1.0); can(Lo, W, 1.4);
          setTimeout(function () { if (!S.alive) return; stand(W); W.go(W.m.position.x < 0 ? -7.5 : 7.5, 1.2, null); W.speed = 2.2; ev('whoosh'); xpose(Lo, 'hand'); say(Lo, '… lundi ?', 2.6); }, 2900);
          setTimeout(function () { if (!S.alive) return; big('JAMAIS REMBOURSÉ 💸', '#FF4D5E', 2.9); ev('sad'); stand(Lo); Lo.pose = 'sad'; }, 4300);
          setTimeout(function () { ev('end'); if (opt.demo) S.replay(); }, 7600);
        }, 1600);
      };
    }

    /* ---------- Yohan + Bilal : les jongles et le doigt ---------- */
    if (kind === 'yb') {
      street(); tile(0, 0, 0xFF9F43, ''); people();
      var ballT = S.ctex(128, 64, function (g, w, h) { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; for (var i = 0; i < 9; i++) { g.beginPath(); g.arc((i * 37) % w, (i * 23) % h, 9, 0, 6.3); g.fill(); } });
      var ball = add(new T.SphereGeometry(0.11, 16, 12), new T.MeshToonMaterial({ map: ballT, gradientMap: S.grad }), 0, 0.2, 0);
      var udA = A.m.userData, udB = B.m.userData;
      /* le doigt de Yohan (main droite) */
      var finger = new T.Group(); udA.arm.add(finger); finger.visible = false;
      add(new T.SphereGeometry(0.062, 10, 8), udA.skinMat, 0, -0.33, 0, finger);
      add(new T.CylinderGeometry(0.02, 0.02, 0.14, 8), udA.skinMat, 0, -0.33, 0.1, finger).rotation.x = Math.PI / 2;
      add(new T.SphereGeometry(0.02, 8, 6), udA.skinMat, 0, -0.33, 0.17, finger);
      /* les yeux et les sourcils cartoon de Bilal */
      var toon2 = new T.Group(); udB.head.add(toon2); toon2.visible = false; var eyes = [], brows = [], stalks = [];
      [-1, 1].forEach(function (s) {
        var e = new T.Group(); e.position.set(s * 0.085, 0, 0.2); toon2.add(e);
        add(new T.SphereGeometry(0.085, 16, 12), toon(0xFFFFFF), 0, 0, 0, e); add(new T.SphereGeometry(0.038, 10, 8), toon(0x111116), 0, 0, 0.07, e);
        add(new T.SphereGeometry(0.012, 6, 4), S.basic(0xffffff), -0.012, 0.014, 0.105, e);
        var st = add(new T.CylinderGeometry(0.018, 0.018, 1, 8), toon(0xF2A0A0), s * 0.085, 0, 0.2, toon2); st.rotation.x = Math.PI / 2;
        var b = add(new T.BoxGeometry(0.12, 0.028, 0.03), toon(0x1A1210), s * 0.09, 0.1, 0.22, toon2); b.rotation.z = -s * 0.25;
        eyes.push(e); stalks.push(st); brows.push(b);
      });
      var jug = true, pop = 0, popOn = false, shot = 'wide', shotK = 1, camFrom = null;
      var SH = { wide: [[0, 2.0, 5.6], [0, 1.0, 0]], yo: [[-0.2, 1.45, 2.3], [-0.75, 1.32, 0]], bi: [[0.6, 1.4, 2.1], [0.95, 1.3, 0]] };
      var cp0 = new T.Vector3(), cl0 = new T.Vector3(0, 1, 0), cl = new T.Vector3(0, 1, 0);
      function cut(k) { shot = k; shotK = 0; cp0.copy(S.cam.position); cl0.copy(cl); }
      S.upd.push(function (dt, t) {
        /* jongles : la balle monte et redescend devant Yohan, une jambe puis l'autre */
        if (jug && A.xp !== 'finger') {
          var P = 0.62, u = (t % P) / P, n = Math.floor(t / P), ry = A.m.rotation.y, fx = Math.sin(ry), fz = Math.cos(ry);
          ball.position.set(A.m.position.x + fx * 0.26, 0.2 + 4 * u * (1 - u) * 0.9, A.m.position.z + fz * 0.26); ball.rotation.x += dt * 9;
          udA.legs[n % 2].rotation.x = -0.9 * Math.max(0, 1 - u * 4); udA.legs[(n + 1) % 2].rotation.x = 0;
        } else if (jug) { var ry2 = A.m.rotation.y; ball.position.set(A.m.position.x + Math.sin(ry2) * 0.26, 0.11, A.m.position.z + Math.cos(ry2) * 0.26); udA.legs[1].rotation.x = -0.25; }
        /* yeux qui sortent */
        pop += ((popOn ? 1 : 0) - pop) * Math.min(1, dt * (popOn ? 9 : 6)); toon2.visible = pop > 0.02;
        var wob = popOn ? Math.sin(t * 22) * 0.05 * pop : 0;
        eyes.forEach(function (e, i) { e.position.z = 0.2 + pop * 0.3; e.position.y = wob * (i ? 1 : -1); e.scale.setScalar(1 + pop * 0.45); });
        stalks.forEach(function (st) { st.scale.y = Math.max(0.001, pop * 0.3); st.position.z = 0.2 + pop * 0.15; }); if (B.tag) B.tag.visible = pop < 0.05;
        brows.forEach(function (b, i) { b.position.y = 0.1 + pop * 0.22 + Math.abs(wob) * 0.5; b.rotation.z = (i ? 1 : -1) * (-0.25 + pop * 0.6); });
        /* caméra : plan large ou gros plans */
        shotK = Math.min(1, shotK + dt * 2.6); var q = E(shotK), sh = SH[shot];
        S.cam.position.set(L(cp0.x, sh[0][0], q), L(cp0.y, sh[0][1], q), L(cp0.z, sh[0][2], q));
        cl.set(L(cl0.x, sh[1][0], q), L(cl0.y, sh[1][1], q), L(cl0.z, sh[1][2], q)); S.cam.lookAt(cl);
      });
      at(0, function () { clearAll(); stand(A); stand(B); jug = true; popOn = false; pop = 0; finger.visible = false; A.put(-0.85, 0.1, 0.55); B.put(0.95, 0.1, -0.45); shot = 'wide'; shotK = 1; cp0.set(0, 2.0, 5.6); cl0.set(0, 1, 0); });
      at(1.2, function () { ev('hop'); });
      at(2.0, function () { xpose(B, 'wave'); say(B, 'Yohan, passe-moi la balle !', 2.0); ev('chime'); });
      at(4.1, function () { xpose(B, 'beg'); say(B, 'Allez, une passe !', 1.6); });
      at(5.8, function () { cut('yo'); stand(B); A.go(A.m.position.x, A.m.position.z, 0.75); });
      at(6.4, function () { finger.visible = true; xpose(A, 'finger'); say(A, 'Suce ma bite.', 2.2); ev('shout'); });
      at(8.8, function () { cut('bi'); B.go(B.m.position.x, B.m.position.z, -0.35); });
      at(9.3, function () { popOn = true; xpose(B, 'shock'); ev('boom'); });
      at(11.6, function () { cut('wide'); });
      at(12.0, function () { popOn = false; finger.visible = false; stand(A); A.go(A.m.position.x, A.m.position.z, 0.55); xpose(B, 'holdhead'); say(B, '…', 1.6); });
      at(13.2, function () { big('BLOQUÉS UN TOUR 🔒', '#FF9F43', 2.6); ev('malus'); });
      at(16.4, function () { ev('end'); if (opt.demo) S.replay(); });
    }

    /* ---------- Bilal + Ael : Ael se transforme en Lucie Chapouillé ---------- */
    /* ---------- Bilal + Ael : Juan-les-Pins, le taulard bourré ---------- */
    if (kind === 'ba') {
      ground(0xD9C08A, 0x0E1430); S.lights({ hemi: 0.7, sunI: 0.45 });
      /* la mer, la lune et son reflet */
      S.plane(60, 14, toon(0x173A6B, 0x0A1A3A, 0.4), 0, 0.02, -11, -Math.PI / 2);
      var moon = add(new T.SphereGeometry(0.7, 16, 12), toon(0xFFF3C4, 0xFFE7A0, 0.9), 5, 5.2, -16);
      S.plane(0.8, 7, S.basic(0xFFE7A0, 0.25), 5, 0.04, -9, -Math.PI / 2);
      /* la promenade du bord de mer */
      S.plane(30, 3.2, toon(0x8C8FA3), 0, 0.03, 0.4, -Math.PI / 2).receiveShadow = true;
      add(new T.BoxGeometry(30, 0.35, 0.25), toon(0xE8E2D0), 0, 0.18, -1.3);
      lamp(-4.5, -1.0); lamp(4.5, -1.0);
      [[-3.2, -2.2], [2.6, -2.4], [6.5, -2.0]].forEach(function (q) { add(new T.CylinderGeometry(0.1, 0.14, 2.6, 8), toon(0x8A6A44), q[0], 1.3, q[1]); for (var f = 0; f < 6; f++) { var lf = add(new T.BoxGeometry(1.1, 0.04, 0.26), toon(0x3E9B4A), q[0], 2.6, q[1]); lf.rotation.y = f / 6 * Math.PI * 2; lf.rotation.z = 0.35; } });
      var sign = S.label('📍 JUAN-LES-PINS', { col: '#FFD36B', h: 0.48 }); sign.position.set(0, 2.75, -1.6);
      people();
      /* le taulard : tenue rayée noir et blanc */
      var tl0 = { shirt: '#F2EFE6', pants: '#F2EFE6', hair: '#2A2420', hs: 'buzz', skin: '#D8A888', mouth: 'grin', beard: true };
      var tau = npc('__taulard', '', '#F2EFE6', tl0, { tag: false });
      var stripe = toon(0x111116);
      [0.47, 0.55, 0.63].forEach(function (y) { var st = new T.Mesh(new T.CylinderGeometry(0.153, 0.157, 0.035, 18), stripe); st.position.y = y; st.scale.z = 0.79; tau.m.add(st); });
      tau.m.userData.legs.forEach(function (lg) { [-0.09, -0.2, -0.31].forEach(function (y) { var st = new T.Mesh(new T.CylinderGeometry(0.064, 0.064, 0.03, 10), stripe); st.position.y = y; lg.add(st); }); });
      var bottle = add(new T.CylinderGeometry(0.04, 0.05, 0.22, 8), toon(0x2E7D3A), 0, 0, 0); bottle.visible = false;
      var drunk = true, kick = -1, fly = -1, flyFrom = new T.Vector3(), flyTo = new T.Vector3(), down = false;
      S.upd.push(function (dt, t) {
        /* Ael titube, la bouteille à la main */
        if (drunk && !down) { B.m.rotation.z = Math.sin(t * 2.6) * 0.16; B.m.userData.head.rotation.z = Math.sin(t * 2.6 + 1) * 0.2; }
        var hand = B.m.userData.armL; bottle.visible = drunk && !down; if (bottle.visible) { var wp = new T.Vector3(0, -0.34, 0.04); hand.localToWorld(wp); bottle.position.copy(wp); }
        tau.m.rotation.z = kick < 0 ? Math.sin(t * 2.2 + 2) * 0.12 : 0;
        /* le coup de pied sauté du taulard */
        if (kick >= 0) {
          kick += dt; var k = Math.min(1, kick / 0.45), ud = tau.m.userData;
          tau.m.position.y = Math.sin(Math.min(1, kick / 0.7) * Math.PI) * 0.75;
          ud.legs[0].rotation.x = -1.9 * k; ud.legs[1].rotation.x = 0.4 * k; tau.m.rotation.x = -0.35 * k;
          if (kick > 0.9) { kick = -1; tau.m.position.y = 0; tau.m.rotation.x = 0; ud.legs[0].rotation.x = 0; ud.legs[1].rotation.x = 0; }
        }
        /* Bilal propulsé sur Ael */
        if (fly >= 0) {
          fly += dt; var q = Math.min(1, fly / 0.75);
          A.m.position.lerpVectors(flyFrom, flyTo, q); A.m.position.y = Math.sin(q * Math.PI) * 1.4; A.m.rotation.z = q * Math.PI * 3;
          if (q >= 1) { fly = -1; A.m.rotation.z = 0; }
        }
      });
      at(0, function () { clearAll(); stand(A); stand(B); stand(tau); drunk = true; down = false; kick = fly = -1; A.m.rotation.z = B.m.rotation.z = 0;
        B.put(-4.4, 0.5, Math.PI / 2); B.speed = 0.9; B.go(-1.7, 0.5, Math.PI / 2); A.put(0.5, 0.7, -0.2); tau.put(2.8, 0.1, -Math.PI / 2); tau.face = -Math.PI / 2; A.face = -0.2; });
      at(0.8, function () { say(B, 'hic… 🍾 JUAN-LES-PINS LA NUIIIT', 2.0); ev('chime'); });
      at(3.4, function () { B.face = Math.PI / 2; xpose(B, 'shout'); say(B, 'TOI, NIQUE BIEN TA MÈRE 🖕', 2.2, '#C0306A'); ev('shout'); });
      at(5.6, function () { stand(B); tau.speed = 2.6; tau.go(1.45, 0.65, -Math.PI / 2); });
      at(6.6, function () { xpose(tau, 'hand'); say(tau, 'C\'EST TOI QUI M\'AS PARLÉ ?? 😡', 1.8); ev('stamp'); A.face = Math.PI / 2; });
      at(8.2, function () { stand(tau); xpose(A, 'beg'); say(A, 'Hein ?', 1.0); });
      at(9.2, function () { stand(A); kick = 0; ev('whoosh'); });
      at(9.6, function () { var l = S.label('BAM 💥', { col: '#FF4D5E', h: 0.6, depthTest: false }); l.position.set(A.m.position.x, 1.5, A.m.position.z + 0.3); l.life = 1.0; l.pop = 0; bubbles.push(l); ev('boom');
        flyFrom.copy(A.m.position); flyTo.set(B.m.position.x + 0.35, 0, B.m.position.z); fly = 0; A.tgt = null; });
      at(10.35, function () { ev('boom'); down = true; drunk = false; B.m.rotation.z = 0; xpose(A, 'ko'); xpose(B, 'ko'); stars(A, 3.5); stars(B, 3.5); poof(B.m.position.x, 0.2, B.m.position.z + 0.5, 0xD9C08A, 4); });
      at(11.4, function () { xpose(tau, 'laugh'); say(tau, 'Hahaha 🍺', 1.6); });
      at(12.6, function () { [0, 0.3, 0.6].forEach(function (d) { can(A, null, d); can(B, null, d + 0.15); }); ev('perte'); });
      at(13.6, function () { big('−3 🥫 CHACUN', '#FF4D5E', 2.2, 99, 0, true); ev('malus'); stand(tau); tau.speed = 1.6; tau.go(8, 0.4, null); });
      at(16.0, function () { ev('end'); if (opt.demo) S.replay(); });
    }

    /* ---------- Ael + Oscar : Emma et Elisa au café, 2v2 au babyfoot ---------- */
    if (kind === 'ao') {
      street();
      /* terrasse de café */
      add(new T.BoxGeometry(8, 4.2, 0.4), toon(0x6A2A2A), 2.6, 2.1, -3.4);
      var awn = S.ctex(256, 64, function (g, w, h) { for (var i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#F2EFE6' : '#C0283A'; g.fillRect(i * 16, 0, 16, h); } });
      var aw = S.plane(8, 1.4, new T.MeshToonMaterial({ map: awn, gradientMap: S.grad, side: T.DoubleSide }), 2.6, 3.0, -2.75); aw.rotation.x = -0.7;
      var cafe = S.label('KOSY MONTMARTRE', { col: '#FFD36B', h: 0.45 }); cafe.position.set(2.6, 3.75, -3.1);
      S.plane(1.5, 2.2, toon(0xFFE7A0, 0xFFC860, 0.5), 0.6, 1.1, -3.18); S.plane(2.4, 1.4, toon(0xFFE7A0, 0xFFC860, 0.5), 3.8, 1.6, -3.18);
      [[5.3, -1.6], [5.6, 0.4]].forEach(function (p) { add(new T.CylinderGeometry(0.45, 0.45, 0.05, 16), toon(0xD8DCE6), p[0], 0.75, p[1]); add(new T.CylinderGeometry(0.05, 0.05, 0.75, 8), toon(0x2A2D48), p[0], 0.37, p[1]); add(new T.CylinderGeometry(0.06, 0.05, 0.1, 10), toon(0xF2EFE6), p[0] + 0.1, 0.83, p[1]); });
      /* babyfoot */
      var bf = new T.Group(); bf.position.set(2.6, 0, -0.9); scene.add(bf);
      add(new T.BoxGeometry(2.0, 0.25, 1.1), toon(0x7A4A2A), 0, 0.85, 0, bf); add(new T.BoxGeometry(1.8, 0.02, 0.95), toon(0x2F8A3E), 0, 0.98, 0, bf);
      [[-0.85, -0.45], [0.85, -0.45], [-0.85, 0.45], [0.85, 0.45]].forEach(function (p) { add(new T.BoxGeometry(0.1, 0.85, 0.1), toon(0x5A3A22), p[0], 0.42, p[1], bf); });
      var rods = [];
      [-0.6, -0.2, 0.2, 0.6].forEach(function (x, i) { var r = new T.Group(); r.position.set(x, 1.08, 0); bf.add(r); add(new T.CylinderGeometry(0.015, 0.015, 1.5, 6), toon(0xC8CCD8), 0, 0, 0, r).rotation.x = Math.PI / 2;
        [-0.25, 0.25].forEach(function (z) { add(new T.BoxGeometry(0.06, 0.16, 0.06), toon(i % 2 ? 0x4DA3FF : 0xFF3E8A), 0, -0.04, z, r); }); rods.push(r); });
      var bfBall = add(new T.SphereGeometry(0.04, 10, 8), toon(0xF2EFE6), 0, 1.02, 0, bf);
      tile(-1.9, 0.6, 0xFF3E8A, ''); people();
      var emma = npc('__emma', 'Emma', '#FF6FB1', { female: true, hair: '#3A2418', hs: 'long', lips: '#D0506A', shirt: '#FF6FB1', skin: '#EAC0A0' });
      var elisa = npc('__elisa', 'Elisa', '#FFB0D0', { female: true, hair: '#8A5A34', hs: 'long', lips: '#D0506A', shirt: '#B98CFF', skin: '#F0C8A8' });
      var play2 = false;
      /* Ael et Oscar se transforment en canards pour aller au café */
      function mkDuck(a) {
        var d = new T.Group(), yel = toon(0xFFD23F), yel2 = toon(0xF2B81F), org = toon(0xFF8A1F);
        add(new T.SphereGeometry(0.42, 16, 12), yel, 0, 0.42, 0, d).scale.set(1, 0.78, 1.25);
        add(new T.SphereGeometry(0.26, 16, 12), yel, 0, 0.92, 0.3, d);
        add(new T.SphereGeometry(0.13, 12, 8), org, 0, 0.86, 0.58, d).scale.set(1.3, 0.45, 1.6);
        [-1, 1].forEach(function (sd) { add(new T.SphereGeometry(0.05, 8, 6), toon(0x111116), sd * 0.13, 1.0, 0.5, d); });
        d.userData.w = [-1, 1].map(function (sd) { var w = new T.Group(); w.position.set(sd * 0.38, 0.52, 0); d.add(w); add(new T.SphereGeometry(0.21, 10, 8), yel2, 0, -0.05, -0.05, w).scale.set(0.35, 0.8, 1.3); return w; });
        add(new T.ConeGeometry(0.13, 0.32, 8), yel, 0, 0.58, -0.58, d).rotation.x = -2.2;
        [-0.15, 0.15].forEach(function (x) { add(new T.BoxGeometry(0.16, 0.03, 0.22), org, x, 0.02, 0.08, d); });
        d.visible = false; a.m.add(d); a.duck = d; return d;
      }
      function setDuck(a, on) { if (!!a.isDuck === on) return; a.isDuck = on; a.m.children.forEach(function (c) { if (c === a.duck) c.visible = on; else if (c !== a.tag && !c.isSay) { if (on) { c.userData.v0 = c.visible; c.visible = false; } else c.visible = c.userData.v0 !== false; } }); if (a.tag) a.tag.position.y = on ? 1.35 : 1.42; }
      S.upd.push(function (dt, t) { [A, B].forEach(function (a, i) { if (!a || !a.isDuck) return; var mv = a.tgt && a.m.position.distanceTo(a.tgt) > 0.05; a.duck.rotation.z = mv ? Math.sin(t * 14 + i) * 0.18 : 0; a.duck.position.y = mv ? Math.abs(Math.sin(t * 14 + i)) * 0.08 : 0; a.duck.userData.w.forEach(function (w, k) { w.rotation.z = (k ? -1 : 1) * (play2 ? 0.5 + Math.sin(t * 20) * 0.5 : mv ? 0.3 + Math.sin(t * 18) * 0.3 : 0.1); }); }); });
      S.upd.push(function (dt, t) { if (!play2) return; rods.forEach(function (r, i) { r.rotation.z = Math.sin(t * 11 + i) * 0.9; }); bfBall.position.x = Math.sin(t * 3.3) * 0.75; bfBall.position.z = Math.sin(t * 5.1) * 0.38; });
      mkDuck(A); mkDuck(B);
      at(0, function () { clearAll(); play2 = false; setDuck(A, false); setDuck(B, false); [A, B, emma, elisa].forEach(stand); A.put(-2.5, 0.8, 0.4); B.put(-1.3, 0.8, -0.4); emma.put(4.9, -1.0, -0.9); elisa.put(5.5, 0.9, -1.2); A.speed = B.speed = 2.0; });
      at(0.9, function () { xpose(emma, 'wave'); xpose(elisa, 'wave'); say(emma, 'Les gars, venez au café !', 2.0); ev('chime'); });
      at(2.4, function () { say(elisa, 'On fait un 2v2 !', 1.9); });
      at(3.6, function () { say(A, 'On arrive…', 1.4); xpose(A, 'shock'); xpose(B, 'shock'); });
      at(4.6, function () { [A, B].forEach(function (a) { poof(a.m.position.x, 0.8, a.m.position.z, 0xFFE14D, 10); }); ev('morph'); ev('canard'); });
      at(4.8, function () { stand(A); stand(B); setDuck(A, true); setDuck(B, true); });
      at(5.4, function () { say(A, 'COIN COIN 🦆', 1.6); });
      at(6.0, function () { say(B, 'COIN ! 🦆', 1.4); A.go(1.3, -0.4, Math.PI / 2); B.go(3.9, -0.4, -Math.PI / 2); stand(emma); stand(elisa); emma.go(1.3, -1.6, Math.PI / 2); elisa.go(3.9, -1.6, -Math.PI / 2); emma.speed = elisa.speed = 2; });
      at(8.2, function () { say(elisa, 'Trop mignons 😍', 1.6); });
      at(9.6, function () { play2 = true; [emma, elisa].forEach(function (x) { xpose(x, 'beg'); }); big('2 V 2', '#FF3E8A', 3.0, 3); ev('goal'); });
      at(11.4, function () { ev('goal'); say(emma, 'BUUUT !', 1.2); });
      at(12.0, function () { say(A, 'COIN COIN !!', 1.2); });
      at(13.2, function () { big('BLOQUÉS UN TOUR 🔒', '#FF9F43', 2.2, 99, 0, true); ev('malus'); });
      at(16.6, function () { ev('end'); if (opt.demo) S.replay(); });
    }

    /* ---------- Oscar + Julien : le lapin ---------- */
    if (kind === 'oj') {
      ground(0x3E8A3A, 0x1A3A2A); scene.background = new T.Color(0x9ED0FF); scene.fog = new T.Fog(0x9ED0FF, 18, 40); S.lights({ hemi: 0.9, sunI: 0.7, sky: 0xffffff });
      var path = S.ctex(64, 64, function (g) { g.fillStyle = '#C9A46A'; g.fillRect(0, 0, 64, 64); }); S.plane(40, 2.4, new T.MeshToonMaterial({ map: path, gradientMap: S.grad }), -6, 0.01, 0, -Math.PI / 2);
      var cells = []; for (var i = 0; i <= 7; i++) { var x = -i * 1.6; var g = tile(x, 0, i ? 0x4DA3FF : 0xFFD36B, ''); g.scale.setScalar(0.62); var nl = S.label(i ? '−' + i : 'ICI', { col: i ? '#F2EFE6' : '#07080F', h: 0.3, stroke: !!i }); nl.position.set(x, 0.35, 0.95); nl.visible = !i; cells.push(nl); }
      for (var tr = 0; tr < 12; tr++) tree(4 - tr * 1.9, -3.2 - (tr % 2) * 1.2, 0.9 + (tr % 3) * 0.15);
      bush(-11.6, 0.9);
      /* le lapin */
      var bun = new T.Group(); scene.add(bun); var wM = toon(0xF2EFE6), pM = toon(0xFFB0C0);
      add(new T.SphereGeometry(0.2, 12, 10), wM, 0, 0.2, 0, bun).scale.set(1, 0.85, 1.3); add(new T.SphereGeometry(0.13, 12, 10), wM, 0, 0.34, 0.2, bun);
      [-1, 1].forEach(function (s) { var e = add(new T.SphereGeometry(0.05, 8, 6), wM, s * 0.05, 0.54, 0.17, bun); e.scale.set(0.7, 2.6, 0.5); e.rotation.z = s * 0.15; add(new T.SphereGeometry(0.02, 6, 4), toon(0x111111), s * 0.06, 0.37, 0.32, bun); });
      add(new T.SphereGeometry(0.06, 8, 6), wM, 0, 0.24, -0.27, bun); add(new T.SphereGeometry(0.02, 6, 4), pM, 0, 0.33, 0.33, bun);
      bun.visible = false; people(); var bunX = 6, bunOn = false, chase = false, camX = 0, passed = 0;
      S.upd.push(function (dt, t) {
        if (bunOn) { bunX -= dt * 3.1; bun.position.set(bunX, Math.abs(Math.sin(t * 10)) * 0.35, 0.9); bun.rotation.y = -Math.PI / 2; if (bunX < -11.4) { bunOn = false; bun.visible = false; } }
        var mx = Math.min(A.m.position.x, B.m.position.x); camX += (Math.min(0, mx + 1.0) - camX) * Math.min(1, dt * 2.5); if (chase || passed) { var n = Math.min(6, Math.floor(-mx / 1.6 + 0.2)); while (passed < n) { passed++; cells[passed].visible = true; ev('hop'); } }
        S.cam.position.set(camX, 2.1, 5.8); S.cam.lookAt(camX - 0.6, 0.9, 0);
      });
      at(0, function () { clearAll(); chase = false; camX = 0; passed = 0; cells.forEach(function (c, i) { c.visible = !i; }); bunX = 6; bun.visible = false; bunOn = false; stand(A); stand(B); A.put(-0.5, -0.3, 0.3); B.put(0.6, 0.4, -0.3); A.speed = B.speed = 3.6; });
      at(1.0, function () { say(A, 'Tranquille la balade…', 1.6); });
      at(2.4, function () { bunOn = true; bun.visible = true; ev('hop'); });
      at(3.4, function () { say(B, 'UN LAPIN !!', 1.4); xpose(B, 'shout'); ev('shout'); });
      at(4.4, function () { stand(A); stand(B); chase = true; A.go(-9.6, -0.2); B.go(-9.0, 0.5); say(A, 'Attrape-le !', 1.4); ev('whoosh'); });
      at(7.6, function () { poof(-11.6, 0.4, 0.9, 0x4DB35A, 8); });
      at(8.0, function () { chase = false; xpose(A, 'pant'); xpose(B, 'pant'); say(B, 'Il est où ?!', 1.6); });
      at(9.6, function () { big('6 CASES EN ARRIÈRE', '#7BE36B', 2.7, 99, camX - 0.6); ev('malus'); stand(A); stand(B); A.pose = B.pose = 'sad'; });
      at(12.6, function () { ev('end'); if (opt.demo) S.replay(); });
    }

    /* ---------- Julien + Lancelot : les darons se battent ---------- */
    if (kind === 'jl') {
      /* le ring : chaque daron dans son coin, coaché par son fils */
      ground(0x1A1A24, 0x0A0A12); S.lights({ hemi: 0.85, sunI: 0.75, sx: 0, sy: 12, sz: 6 });
      var spot = new T.SpotLight(0xFFF3D0, 1.2, 20, 0.6, 0.5); spot.position.set(0, 9, 2); spot.target.position.set(0, 0, 0); scene.add(spot); scene.add(spot.target);
      add(new T.BoxGeometry(5.2, 0.5, 4.2), toon(0x2A3A6B), 0, 0.25, 0);
      S.plane(5.0, 4.0, toon(0xE8E2D0), 0, 0.51, 0, -Math.PI / 2).receiveShadow = true;
      var cornerC = [[-2.5, -2.0, 0xD8213B], [2.5, -2.0, 0x3A6FD8], [-2.5, 2.0, 0xD8213B], [2.5, 2.0, 0x3A6FD8]];
      cornerC.forEach(function (c) { add(new T.CylinderGeometry(0.07, 0.07, 1.4, 8), toon(c[2]), c[0], 1.2, c[1]); });
      [0.8, 1.1, 1.4].forEach(function (y, k) { var rc = toon([0xD8213B, 0xF2EFE6, 0x3A6FD8][k]);
        [-2.0, 2.0].forEach(function (z) { add(new T.BoxGeometry(5.0, 0.04, 0.04), rc, 0, y, z).castShadow = false; });
        [-2.5, 2.5].forEach(function (x) { add(new T.BoxGeometry(0.04, 0.04, 4.0), rc, x, y, 0).castShadow = false; }); });
      /* public dans le noir */
      var crowdT = S.ctex(256, 64, function (g, w, h) { g.fillStyle = '#0E0E18'; g.fillRect(0, 0, w, h); for (var i = 0; i < 200; i++) { g.fillStyle = ['#3A3F5C', '#5A4A3A', '#2A2D48', '#6B5A4A'][i % 4]; g.beginPath(); g.arc((i * 37) % w, (i * 13) % h, 4, 0, 6.3); g.fill(); } });
      crowdT.wrapS = T.RepeatWrapping; crowdT.repeat.set(4, 1);
      for (var kr = 0; kr < 4; kr++) add(new T.BoxGeometry(18, 0.6, 1.2), new T.MeshToonMaterial({ map: crowdT, gradientMap: S.grad }), 0, 0.3 + kr * 0.6, -(4.6 + kr * 1.1)).castShadow = false;
      var tit = S.label('🥊 LE COMBAT DES DARONS', { col: '#FFD36B', h: 0.5 }); tit.position.set(0, 3.4, -3.2);
      people();
      var phil = npc('__phil', 'Philippe', '#D8213B', { hair: '#B8B8C0', hs: 'short', beard: 'stubble', must: true, shirt: '#E8B894', pants: '#D8213B', skin: '#E8B894' }, { tagTxt: 'Philippe' });
      var marc = npc('__marc', 'Marc', '#3A6FD8', { hair: '#C8C8CC', hs: 'buzz', beard: 'full', shirt: '#E2AE88', pants: '#3A6FD8', skin: '#E2AE88' }, { tagTxt: 'Marc' });
      /* gants de boxe */
      [[phil, 0xD8213B], [marc, 0x3A6FD8]].forEach(function (q) { var ud = q[0].m.userData; [ud.arm, ud.armL].forEach(function (ar) { add(new T.SphereGeometry(0.1, 10, 8), toon(q[1]), 0, -0.34, 0.02, ar); }); });
      var bounce = false, kiss = false, hearts = [];
      S.upd.push(function (dt, t) {
        [phil, marc].forEach(function (d, i) {
          if (!d.m.visible) return; d.ride = 0.5;
          if (bounce && !d.xp) { d.m.position.y = 0.5 + Math.abs(Math.sin(t * 6 + i)) * 0.06; var ud = d.m.userData; ud.arm.rotation.x = -1.3; ud.armL.rotation.x = -1.3; ud.arm.rotation.z = 0.35; ud.armL.rotation.z = -0.35; }
        });
        if (kiss) { [A, B].forEach(function (s2, i) { var ud = s2.m.userData; ud.head.rotation.z = (i ? -1 : 1) * 0.25; ud.arm.rotation.x = -1.2; ud.armL.rotation.x = -1.2; ud.arm.rotation.z = 0.5; ud.armL.rotation.z = -0.5; s2.m.rotation.z = (i ? -1 : 1) * Math.sin(t * 4) * 0.04; }); }
      });
      at(0, function () { clearAll(); bounce = kiss = false; [A, B, phil, marc].forEach(stand); phil.m.visible = marc.m.visible = true; phil.ride = marc.ride = 0.5;
        phil.put(-1.7, 0.2, Math.PI / 2); marc.put(1.7, 0.2, -Math.PI / 2); A.put(-3.0, 0.9, Math.PI / 2 + 0.5); B.put(3.0, 0.9, -Math.PI / 2 - 0.5); A.m.rotation.z = B.m.rotation.z = 0; });
      at(0.6, function () { big('🔔 DING DING', '#FFD36B', 2.6, 1.4); ev('chime'); bounce = true; });
      at(1.8, function () { say(A, 'Garde ta droite papa !', 1.6); xpose(A, 'shout'); });
      at(3.2, function () { stand(A); say(B, 'Vas-y papa, défonce-le !', 1.6); xpose(B, 'shout'); });
      at(4.8, function () { stand(B); say(phil, 'Je vais te tordre comme une fajitas 🌯', 2.4); ev('shout'); });
      at(7.3, function () { say(marc, 'Je vais te boire comme mon IPA 🍺', 2.4); ev('shout'); });
      at(9.8, function () { A.pose = B.pose = 'phone'; ev('ready'); S.waiting = true; if (opt.demo) setTimeout(function () { S.demoPick(); }, 1200); });
      S.after = function (w) {
        var W = w ? marc : phil, Lo = w ? phil : marc; S.waiting = false;
        setTimeout(function () {
          if (!S.alive) return; bounce = false; stand(phil); stand(marc); stand(A); stand(B); phil.ride = marc.ride = 0.5;
          phil.go(-0.42, 0.2, Math.PI / 2); marc.go(0.42, 0.2, -Math.PI / 2); xpose(phil, 'punch'); xpose(marc, 'punch');
          ['POW !', 'BIM !', 'BAM !', 'PAF !'].forEach(function (wd, i) { setTimeout(function () { if (!S.alive) return; var l = S.label(wd, { col: '#FF4D5E', h: 0.5 }); l.position.set((Math.random() - 0.5) * 1.2, 1.9 + Math.random() * 0.5, 0.6); l.life = 0.7; l.pop = 0; bubbles.push(l); ev('boom'); }, 500 + i * 450); });
        }, 1400);
        setTimeout(function () {
          if (!S.alive) return; stand(W); stand(Lo); W.ride = Lo.ride = 0.5; W.put(w ? 0.3 : -0.3, 0.2, 0); Lo.put(w ? -1.4 : 1.4, 0.4, w ? Math.PI / 2 : -Math.PI / 2); xpose(Lo, 'ko'); stars(Lo, 5); W.pose = 'cheer';
          /* dans le fond, les deux fils… */ stand(A); stand(B); A.put(0.75, -2.75, Math.PI / 2); B.put(1.15, -2.75, -Math.PI / 2);
          big('K.O. !', '#FF4D5E', 2.7, 2.2); ev('fanfare');
          kiss = true; A.face = Math.PI / 2; B.face = -Math.PI / 2;
        }, 3600);
        setTimeout(function () { if (!S.alive) return; ['❤️', '💋', '❤️'].forEach(function (hz, i) { setTimeout(function () { if (!S.alive) return; var l = S.label(hz, { h: 0.4, stroke: false }); l.position.set(0.95 + (i - 1) * 0.3, 1.7 + i * 0.15, -2.75); l.life = 1.6; l.pop = 0; bubbles.push(l); ev('chime'); }, i * 450); }); }, 4300);
        setTimeout(function () { if (!S.alive) return; var sW = w ? B : A, sL = w ? A : B; can(sL, sW, 0); }, 6400);
        setTimeout(function () { ev('end'); if (opt.demo) S.replay(); }, 9200);
      };
    }

    /* immeuble / boutique posé devant la rue */
    function shop(x, z, w, h, d, col, sign, signCol) {
      var g = new T.Group(); g.position.set(x, 0, z); scene.add(g);
      add(new T.BoxGeometry(w, h, d), toon(col), 0, h / 2, 0, g);
      for (var i = 0; i < 3; i++) for (var r = 1; r < Math.floor(h) - 0.5; r++) S.plane(0.42, 0.55, toon(0x1F2850, (i + r) % 3 === 0 ? 0xFFD36B : 0, 0.6), -w / 2 + w * (i + 0.5) / 3, 1.0 + r * 0.95, d / 2 + 0.01, 0, g);
      var door = S.plane(0.8, 1.4, toon(0x3A2A22), 0, 0.7, d / 2 + 0.02, 0, g);
      if (sign) { var sg = S.label(sign, { col: signCol || '#FF6FB1', h: 0.46 }); sg.position.set(0, 1.8, d / 2 + 0.08); g.add(sg); g.userData.sign = sg; }
      g.userData.door = door; return g;
    }

    /* ---------- Eden : elle t'attire derrière un immeuble et te soutire tes canettes ---------- */
    if (kind === 'ed') {
      street(); tile(-2.2, 0.6, 0xFF4D5E, '');
      var grp = (opt.players || []).slice(0, 5).map(function (q) { return S.actor(q); }); A = grp[0];
      var bld = shop(2.6, -1.0, 3.0, 3.2, 1.6, 0xB98C6A, '', '');
      var eden = npc('__eden', 'Eden', '#C0283A', { female: true, hair: '#1A1010', hs: 'long', lips: '#C0283A', shirt: '#C0283A', skin: '#E8B894' });
      var shake = 0;
      S.upd.push(function (dt, t) { if (shake > 0) { shake -= dt; bld.rotation.z = Math.sin(t * 40) * 0.015; bld.position.x = 2.6 + Math.sin(t * 33) * 0.04; } else { bld.rotation.z = 0; bld.position.x = 2.6; } });
      function peach(x, y, d) { at(d, function () { var l = S.label('🍑', { h: 0.55, stroke: false }); l.position.set(x, y, -1.2); l.life = 1.6; l.pop = 0; bubbles.push(l); ev('boom'); }); }
      var spot = [[-2.2, 0.6], [-3.1, 1.3], [-1.3, 1.4], [-3.2, 0.0], [-1.2, -0.1]];
      function each(f) { grp.forEach(function (a, i) { f(a, i, i * 0.35); }); }
      at(0, function () { clearAll(); stand(eden); shake = 0; each(function (a, i) { stand(a); a.m.visible = true; a.put(spot[i][0], spot[i][1], 0.3); a.speed = 2.6; }); eden.put(4.5, 0.2, -0.6); eden.speed = 2.6; });
      at(0.8, function () { xpose(eden, 'wave'); say(eden, 'Psst… vous trois, venez derrière 😏', 2.4, '#C0306A'); ev('chime'); });
      at(2.8, function () { say(grp[0], 'Nous ??', 1.2); each(function (a) { xpose(a, 'shock'); }); });
      at(3.8, function () { each(function (a) { stand(a); }); eden.go(4.8, -2.5); each(function (a, i, d) { setTimeout(function () { if (S.alive) a.go(4.4, 0.5); }, d * 1000); }); });
      at(5.0, function () { eden.go(3.6, -2.8); });
      at(5.9, function () { each(function (a, i, d) { setTimeout(function () { if (S.alive) a.go(4.8, -2.4); }, d * 1000); }); });
      at(6.9, function () { each(function (a, i, d) { setTimeout(function () { if (S.alive) a.go(2.8 + (i % 2) * 0.5, -2.7 - (i > 1 ? 0.4 : 0)); }, d * 1000); }); });
      at(8.2, function () { shake = 3.0; big('3 QUEUES !', '#FF4D5E', 2.6, 2.8); ev('shout'); });
      peach(1.6, 3.6, 8.5); peach(2.7, 3.9, 9.1); peach(3.6, 3.5, 9.7);
      at(11.2, function () { eden.go(4.9, -1.9); each(function (a, i, d) { setTimeout(function () { if (S.alive) a.go(4.8, -2.4); }, d * 1000); }); });
      at(12.4, function () { eden.go(4.0, 0.2, -0.6); each(function (a, i, d) { setTimeout(function () { if (S.alive) a.go(4.4, 0.5); }, d * 1000); }); });
      at(13.6, function () { each(function (a, i, d) { setTimeout(function () { if (S.alive) { a.speed = 2.6; a.go(spot[i][0] + 0.6, spot[i][1], 0.4); } }, d * 1000); }); });
      at(15.6, function () { each(function (a) { stand(a); a.pose = 'sad'; }); xpose(eden, 'wave'); say(eden, 'Merci les bébés 💋', 2.0, '#C0306A'); each(function (a, i) { for (var k = 0; k < 3; k++) can(a, eden, i * 0.5 + k * 0.15); }); });
      at(17.6, function () { big('−3 🥫 CHACUN', '#FF4D5E', 2.3, 99, 0, true); ev('perte'); });
      at(20.0, function () { ev('end'); if (opt.demo) S.replay(); });
    }

    /* ---------- Lancelot + Raphael : le salon de massage ---------- */
    if (kind === 'lr') {
      street(); tile(-2.0, 0.6, 0xFF4D5E, ''); people();
      var spa = shop(2.6, -1.4, 3.4, 3.0, 1.6, 0x5A2A4A, 'SALON DE MASSAGE ✨', '#FF6FB1');
      var neon = new T.PointLight(0xff4fa8, 1.2, 6); neon.position.set(2.6, 1.9, 0.2); scene.add(neon);
      var inside = false, shake2 = 0;
      S.upd.push(function (dt, t) {
        neon.intensity = 0.9 + Math.sin(t * 9) * 0.3; if (spa.userData.sign) spa.userData.sign.visible = Math.sin(t * 5) > -0.8;
        if (shake2 > 0) { shake2 -= dt; spa.rotation.y = Math.sin(t * 30) * 0.02; } else spa.rotation.y = 0;
      });
      function blip(txt, x, d) { at(d, function () { var l = S.label(txt, { h: 0.6, stroke: false }); l.position.set(x, 3.0, -0.4); l.life = 1.5; l.pop = 0; bubbles.push(l); ev('chime'); }); }
      at(0, function () { clearAll(); stand(A); stand(B); A.m.visible = B.m.visible = true; shake2 = 0; A.put(-2.6, 0.6, 0.4); B.put(-1.4, 0.6, -0.4); A.speed = B.speed = 2.6;
        [A, B].forEach(function (x) { x.m.userData.shirtMat.color.copy(x.orig.shirt); }); });
      at(0.8, function () { say(A, 'Raph… on teste un truc ?', 2.0); });
      at(2.8, function () { say(B, 'Vas-y, on teste 😏', 1.8); });
      at(4.2, function () { A.go(2.3, 0.1); B.go(2.9, 0.1); ev('massage'); });
      at(6.6, function () { A.m.visible = B.m.visible = false; shake2 = 3.2; ev('whoosh'); });
      blip('💆‍♂️', 1.8, 7.0); blip('😳', 3.3, 7.8); blip('AÏE AÏE', 2.4, 8.6); blip('🫣', 3.0, 9.4);
      at(10.2, function () { [A, B].forEach(function (x) { x.m.userData.shirtMat.color.set(0xF2EFE6); x.m.visible = true; x.pose = 'sad'; }); A.put(2.3, 0.2, 0.3); B.put(2.9, 0.2, -0.3); say(B, '…on en parle jamais.', 2.2); });
      at(11.6, function () { stand(A); stand(B); A.go(-1.0, 0.8); B.go(0.0, 0.8); A.speed = B.speed = 1.2; });
      at(13.2, function () { A.pose = B.pose = 'sad'; big('−10 CASES', '#FF4D5E', 2.4, 99, 0, true); ev('malus'); });
      at(16.0, function () { ev('end'); if (opt.demo) S.replay(); });
    }

    /* ---------- Bilal : DJ Schneck mixe, ses fans l'emportent ---------- */
    if (kind === 'dj') {
      street(); tile(-1.0, 0.6, 0x2ECC71, ''); A = S.actor(A0);
      /* la table de mix */
      var deck = new T.Group(); deck.position.set(-1.0, 0, 0.95); scene.add(deck);
      add(new T.BoxGeometry(1.7, 0.9, 0.55), toon(0x15151C), 0, 0.45, 0, deck);
      var front = S.label('DJ SCHNECK', { col: '#3EE6E0', h: 0.16 }); deck.add(front); front.position.set(0, 0.5, 0.29);
      var discs = [-0.5, 0.5].map(function (x) { var g = new T.Group(); g.position.set(x, 0.92, 0); deck.add(g); add(new T.CylinderGeometry(0.24, 0.24, 0.03, 24), toon(0x0E0E12), 0, 0, 0, g); add(new T.BoxGeometry(0.06, 0.035, 0.2), toon(0xFF3E8A), 0.12, 0.005, 0, g); return g; });
      add(new T.BoxGeometry(0.34, 0.05, 0.3), toon(0x2A2D48), 0, 0.93, 0, deck);
      /* casque sur la tête de Bilal */
      var phones = new T.Group(); add(new T.TorusGeometry(0.27, 0.035, 8, 20, Math.PI), toon(0x111116), 0, 0, 0, phones); [-1, 1].forEach(function (sd) { add(new T.CylinderGeometry(0.09, 0.09, 0.08, 14), toon(0xFF3E8A), sd * 0.27, -0.02, 0, phones).rotation.z = Math.PI / 2; });
      A.m.add(phones); phones.position.set(0, 1.08, 0);
      var lights = [0xFF3E8A, 0x3EE6E0, 0xFFD36B].map(function (c, i) { var l = new T.PointLight(c, 0, 8); l.position.set(-3 + i * 2, 3, 2); scene.add(l); return l; });
      var FANS = [['#E8B894', '#3A2418', 'long', true, '#FF6FB1'], ['#C08A5E', '#15100E', 'buzz', false, '#4DA3FF'], ['#F0C8AA', '#8A5A34', 'long', true, '#B98CFF'], ['#A87350', '#17110E', 'curly', false, '#FFD36B'], ['#EAC0A0', '#2A1C14', 'fringe', false, '#FF9F43'], ['#D8B8A0', '#F3D36B', 'long', true, '#7BE36B']];
      var fans = FANS.map(function (f, i) { var a = npc('__fan' + i, '', '#ffffff', { skin: f[0], hair: f[1], hs: f[2], female: f[3], shirt: f[4], mouth: 'smile', lips: f[3] ? '#D0506A' : undefined }, { tag: false }); a.speed = 2.4; return a; });
      var FP = [[-3.2, 1.9], [-2.4, 2.4], [0.4, 2.4], [1.2, 1.9], [-3.0, 3.0], [1.0, 3.0]];
      var party = false, lifted = false, notes = 0;
      S.upd.push(function (dt, t) {
        discs.forEach(function (d) { d.rotation.y += dt * (party ? 6 : 0); });
        lights.forEach(function (l, i) { l.intensity = party ? 1.2 + Math.sin(t * 8 + i * 2) * 1.0 : 0; });
        if (party && !lifted) { var u = A.m.userData; u.arm.rotation.z = -1.3 + Math.sin(t * 9) * 0.25; u.arm.rotation.x = -0.8; u.armL.rotation.z = 2.4; u.head.rotation.x = Math.sin(t * 9) * 0.15; }
        if (lifted) { var cx = 0, cz = 0, live = fans.slice(0, 4); live.forEach(function (f) { cx += f.m.position.x; cz += f.m.position.z; }); cx /= live.length; cz /= live.length;
          A.m.position.set(cx, 1.55 + Math.sin(t * 6) * 0.08, cz); A.m.rotation.z = Math.PI / 2; A.m.rotation.y = 0; A.face = 0; live.forEach(function (f) { var u2 = f.m.userData; u2.arm.rotation.z = -2.9; u2.armL.rotation.z = 2.9; }); }
      });
      function note(d) { at(d, function () { var l = S.label(['🎵', '🎶', '🔊'][notes++ % 3], { h: 0.4, stroke: false }); l.position.set(-1.0 + (Math.random() - 0.5) * 1.6, 2.2 + Math.random() * 0.6, 0.9); l.life = 1.2; l.pop = 0; bubbles.push(l); }); }
      at(0, function () { clearAll(); stand(A); party = lifted = false; A.ride = 0; A.m.rotation.z = 0; A.put(-1.0, 0.45, 0); fans.forEach(function (f, i) { stand(f); f.m.visible = true; f.put(FP[i][0] - 4.5, FP[i][1], 0); f.speed = 3.2; }); });
      at(0.6, function () { say(A, 'Yo yo yo… DJ SCHNECK dans la place 🎧', 2.2); });
      at(2.4, function () { party = true; ev('dj'); fans.forEach(function (f, i) { f.go(FP[i][0], FP[i][1], Math.PI); }); });
      for (var nn = 0; nn < 10; nn++) note(2.8 + nn * 0.7);
      at(5.0, function () { fans.forEach(function (f) { f.pose = 'jump'; }); say(fans[0], 'DJ SCHNECK !! 😍', 1.8, '#C0306A'); });
      at(7.0, function () { say(fans[3], 'ENCORE UN SON !!', 1.6); });
      at(8.6, function () { fans.forEach(function (f) { stand(f); }); fans.slice(0, 4).forEach(function (f, i) { f.speed = 3.0; f.go(-1.9 + i * 0.55, 0.05 + (i % 2) * 0.3); }); say(A, 'Eh eh, doucement !', 1.4); });
      at(9.8, function () { lifted = true; ev('whoosh'); say(fans[1], 'ON L\'EMMÈNE !!', 1.6); });
      at(10.6, function () { fans.forEach(function (f, i) { f.speed = 2.2; f.go(6.5 + (i % 3) * 0.4, 0.3 + (i % 2) * 0.5, -Math.PI / 2); }); });
      at(13.2, function () { big('+3 CASES 🎧', '#7BE36B', 2.4, 99, 0, true); ev('plus'); });
      at(15.6, function () { ev('end'); if (opt.demo) S.replay(); });
    }

    /* ---------- Ael : il s'endort et se réveille sur un banc, entouré de crackheads ---------- */
    if (kind === 'sl') {
      street(); tile(0, 0.6, 0xFF4D5E, ''); A = S.actor(A0);
      var PX = 20;
      S.plane(14, 10, toon(0x2E4A2E), PX, 0.02, 0, -Math.PI / 2).receiveShadow = true;
      tree(PX - 4, -3, 1.1); tree(PX + 4.2, -2.6, 0.9); tree(PX + 5, 1.5, 1.0); bush(PX - 4.5, 1.6); lamp(PX - 2.4, -1.4);
      var bench = new T.Group(); bench.position.set(PX, 0, -0.2); scene.add(bench);
      var bw = toon(0x6B4A2E), bm = toon(0x2A2D48);
      add(new T.BoxGeometry(2.0, 0.08, 0.5), bw, 0, 0.5, 0, bench); add(new T.BoxGeometry(2.0, 0.4, 0.07), bw, 0, 0.8, -0.24, bench);
      [-0.85, 0.85].forEach(function (x) { add(new T.BoxGeometry(0.08, 0.5, 0.45), bm, x, 0.25, 0, bench); });
      var CR = [{ hair: '#4A4038', hs: 'curly', skin: '#D8B8A0', shirt: '#5A5A4A', pants: '#3A3A30', mouth: 'grin' }, { hair: '#2A2420', hs: 'buzz', skin: '#B08A6A', shirt: '#4A5560', pants: '#2E2E2E', mouth: 'neutral' }, { hair: '#6A5A48', hs: 'long', skin: '#E0C0A8', shirt: '#6A4A3A', pants: '#3A3028', mouth: 'grin' }];
      var crack = CR.map(function (tr, i) { var c = npc('__crack' + i, '', '#8C8FA3', tr, { tag: false }); c.speed = 1.2; c.m.visible = false; return c; });
      var CP = [[PX - 1.4, 0.6], [PX + 1.5, 0.5], [PX + 0.4, -1.2]];
      var zz = S.label('Z z z', { col: '#B98CFF', h: 0.32, stroke: false }); zz.visible = false; scene.add(zz);
      var black = S.label('… 4 h du matin …', { col: '#F2EFE6', h: 0.5, depthTest: false }); black.visible = false;
      var sleeping = false, sleepY = 0.28;
      S.upd.push(function (dt, t) {
        if (sleeping) { A.m.rotation.x = 0; A.m.rotation.y = 0; A.face = 0; A.m.rotation.z = Math.PI / 2; A.ride = sleepY; zz.visible = true; var k = (t * 0.5) % 1; zz.position.set(A.m.position.x - 0.8 + k * 0.4, sleepY + 0.5 + k * 0.7, A.m.position.z + 0.2); zz.material.opacity = 1 - k; }
        else { zz.visible = false; A.m.rotation.z = 0; }
        crack.forEach(function (c, i) { if (c.m.visible && !c.tgt) return; c.m.rotation.z = c.m.visible ? Math.sin(t * 2.2 + i) * 0.08 : 0; });
      });
      /* l'appart à Barcelone, avec tout le monde */
      var AX = -22;
      S.plane(10, 8, toon(0xB98A5E), AX, 0.02, -0.5, -Math.PI / 2).receiveShadow = true;
      add(new T.BoxGeometry(10, 3.4, 0.2), toon(0xE8DCC8), AX, 1.7, -3.6); add(new T.BoxGeometry(0.2, 3.4, 7), toon(0xDCCFB8), AX - 5, 1.7, -0.5);
      var door = add(new T.BoxGeometry(1.0, 2.1, 0.08), toon(0x7A4A2A), AX + 3.4, 1.05, -3.48);
      var sofa = new T.Group(); sofa.position.set(AX - 2.2, 0, -2.4); scene.add(sofa);
      add(new T.BoxGeometry(2.6, 0.45, 0.9), toon(0x4A5A8A), 0, 0.3, 0, sofa); add(new T.BoxGeometry(2.6, 0.6, 0.25), toon(0x3E4E7A), 0, 0.75, -0.35, sofa);
      add(new T.BoxGeometry(1.2, 0.08, 0.7), toon(0x6B4A2E), AX - 2.2, 0.45, -1.1); [[-0.5, -0.3], [0.5, -0.3], [-0.5, 0.3], [0.5, 0.3]].forEach(function (q) { add(new T.BoxGeometry(0.06, 0.42, 0.06), toon(0x6B4A2E), AX - 2.2 + q[0], 0.21, -1.1 + q[1]); });
      [0, 1, 2].forEach(function (k) { add(new T.CylinderGeometry(0.06, 0.06, 0.24, 8), toon([0x2ECC71, 0xD8213B, 0xF2C230][k]), AX - 2.5 + k * 0.3, 0.6, -1.1); });
      var apL = S.label('📍 BARCELONE · l\'appart', { col: '#FFD36B', h: 0.42 }); apL.position.set(AX, 3.0, -2.4);
      var FR = [['Raphael', '#FF3E8A'], ['Bilal', '#2ECC71'], ['Julien', '#4DA3FF'], ['Lancelot', '#FFD36B'], ['Oscar', '#A8ABC4'], ['Yohan', '#3EE6E0']];
      var FP = [[-3.0, -2.2], [-2.2, -2.2], [-1.4, -2.2], [0.2, -1.6], [1.2, -1.0], [-0.6, -0.4]];
      var fr = FR.map(function (f, i) { var a = S.actor({ id: '__f' + f[0], name: f[0], color: f[1] }); a.put(AX + FP[i][0], FP[i][1], 0); return a; });
      /* le taxi en bas de l'immeuble */
      var taxi = new T.Group(); scene.add(taxi);
      add(new T.BoxGeometry(2.2, 0.55, 1.05), toon(0xF2EFE6), 0, 0.5, 0, taxi); add(new T.BoxGeometry(1.25, 0.45, 0.98), toon(0xF2EFE6), -0.1, 0.98, 0, taxi);
      add(new T.BoxGeometry(2.21, 0.1, 1.06), toon(0xFFD36B), 0, 0.55, 0, taxi);
      [-0.4, 0.25].forEach(function (x) { S.plane(0.5, 0.32, toon(0x1F2850, 0x3A4A7A, 0.4), x - 0.1, 0.98, 0.5, 0, taxi); });
      [[-0.7, 0.52], [0.7, 0.52], [-0.7, -0.52], [0.7, -0.52]].forEach(function (q) { var wh = add(new T.CylinderGeometry(0.22, 0.22, 0.14, 14), toon(0x111116), q[0], 0.22, q[1], taxi); wh.rotation.x = Math.PI / 2; });
      var tsign = S.label('TAXI', { col: '#111', bg: '#FFD36B', h: 0.22, par: taxi }); tsign.position.set(-0.1, 1.38, 0);
      var drive = false, TX = 2.4;
      S.upd.push(function (dt) { if (drive) TX += dt * 4.5; taxi.position.set(TX, 0, 1.4); });
      at(0, function () { clearAll(); stand(A); sleeping = false; beat = false; drive = false; TX = 2.4; A.ride = 0; A.m.rotation.x = 0; A.m.rotation.z = 0; A.m.visible = true; A.speed = 1.6;
        A.put(AX + 0.6, -0.2, 0.2); fr.forEach(function (f, i) { stand(f); f.m.visible = true; f.put(AX + FP[i][0], FP[i][1], faceTo(AX + FP[i][0], FP[i][1], AX + 0.6, -0.2)); if (i < 3) f.ride = 0.1; });
        crack.forEach(function (c) { c.m.visible = false; }); black.visible = false; lookAt(S, AX + 0.4, 2.7, 5.4, AX, 1.0, -1.0); });
      /* Barcelone : palmiers et panneau */
      var bcn = S.label('📍 BARCELONE', { col: '#FFD36B', h: 0.5 }); bcn.position.set(0, 2.75, -1.5);
      [[-3.4, -1.6], [3.4, -1.4]].forEach(function (q) { add(new T.CylinderGeometry(0.1, 0.14, 2.6, 8), toon(0x8A6A44), q[0], 1.3, q[1]); for (var f = 0; f < 6; f++) { var lf = add(new T.BoxGeometry(1.1, 0.04, 0.26), toon(0x3E9B4A), q[0], 2.6, q[1]); lf.rotation.y = f / 6 * Math.PI * 2; lf.rotation.z = -0.35; lf.geometry.translate(0.5, 0, 0); } });
      var beat = false, pows = 0;
      S.upd.push(function (dt, t) { if (!beat) return; crack.forEach(function (c, i) { var u = c.m.userData; u.arm.rotation.z = -1.4 + Math.sin(t * 16 + i * 2) * 0.9; u.arm.rotation.x = -1.0; }); A.m.rotation.z = Math.sin(t * 22) * 0.12; });
      function pow(d) { at(d, function () { var l = S.label(['POW !', 'BAM !', 'PAF !', '💥'][pows++ % 4], { col: '#FF4D5E', h: 0.42 }); l.position.set(PX + (Math.random() - 0.5) * 1.2, 1.6 + Math.random() * 0.6, 0.5); l.life = 0.8; l.pop = 0; bubbles.push(l); ev('boom'); }); }
      at(1.0, function () { xpose(A, 'punch'); say(A, 'TOI TA MÈRE 🖕', 2.0, '#C0306A'); ev('shout'); fr.forEach(function (f) { xpose(f, 'shock'); }); });
      at(3.0, function () { stand(A); A.go(AX + 3.4, -3.0); });
      at(4.4, function () { A.m.visible = false; ev('door'); });
      at(4.9, function () { lookAt(S, 0.6, 2.2, 5.6, 0.6, 1.0, 0.6); A.m.visible = true; A.put(-2.6, -0.6, Math.PI / 2); A.speed = 1.8; A.go(TX - 0.2, 0.7); });
      at(5.6, function () { say(A, 'TAXI ! 🚕', 1.2); ev('honk'); });
      at(7.4, function () { A.m.visible = false; ev('door'); var l = S.label('Juste 5 minutes… 🥱', { bg: '#F2EFE6', col: '#07080F', h: 0.3, stroke: false }); l.position.set(TX, 2.1, 1.4); l.life = 1.6; bubbles.push(l); });
      at(8.6, function () { drive = true; ev('engine'); var z = S.label('Z z z', { col: '#B98CFF', h: 0.32, stroke: false }); z.position.set(TX + 0.3, 1.9, 1.4); z.life = 1.4; bubbles.push(z); });
      at(9.6, function () { black.visible = true; black.position.set(S.cam.position.x * 0.5, 1.4, 2.5); ev('whoosh'); });
      at(10.8, function () { black.visible = false; lookAt(S, PX + 0.5, 2.1, 5.4, PX, 0.8, -0.2); A.m.visible = true; sleepY = 0.82; sleeping = true; A.put(PX + 0.1, -0.1, 0);
        crack.forEach(function (c, i) { c.m.visible = true; c.put(CP[i][0], CP[i][1], faceTo(CP[i][0], CP[i][1], PX, -0.2)); }); });
      at(11.6, function () { say(crack[0], '¡Escúchame, cabrón! 🪙', 1.8); });
      at(13.2, function () { sleeping = false; A.ride = 0; A.m.rotation.x = 0; A.m.position.y = 0; A.put(PX, 0.35, 0); xpose(A, 'shock'); say(A, '…OÙ JE SUIS ??', 1.4, '#C0306A'); ev('shout'); });
      at(14.6, function () { stand(A); crack.forEach(function (c, i) { c.speed = 2.4; c.go(PX + [-0.6, 0.6, 0][i], [0.5, 0.5, -0.2][i]); }); });
      at(15.4, function () { beat = true; A.pose = 'sad'; stars(A, 3.4); }); pow(15.5); pow(16.0); pow(16.5); pow(17.0); pow(17.5); pow(18.0);
      at(18.6, function () { beat = false; A.m.rotation.z = 0; say(crack[1], 'Merci pour la thune 💸', 1.8); crack.forEach(function (c, i) { can(A, c, i * 0.3); }); });
      at(20.2, function () { big('−6 CASES · −3 🥫', '#FF4D5E', 2.4, 99, 0, true); ev('malus'); crack.forEach(function (c, i) { c.speed = 2.0; c.go(PX + 5 + i, 1.5); }); });
      at(22.6, function () { ev('end'); if (opt.demo) S.replay(); });
    }

    /* ---------- Raphael : sortie de boîte à Alicante, il donne tout à Afida et Turner pour leur taxi ---------- */
    if (kind === 'af') {
      street(); A = S.actor(A0);
      var club = shop(-2.4, -1.7, 3.4, 3.4, 1.6, 0x2A1A3A, '🪩 CLUB', '#FF6FB1');
      var alc = S.label('📍 ALICANTE', { col: '#FFD36B', h: 0.5 }); alc.position.set(0, 3.3, -1.5);
      var neon = new T.PointLight(0xFF6FB1, 1.2, 6); neon.position.set(-2.4, 2.2, -0.4); scene.add(neon);
      var vid = npc('__videur', '', '#151515', { hair: '#111', hs: 'buzz', skin: '#6B4A30', shirt: '#151515', pants: '#151515', mouth: 'neutral' }, { tag: false, scale: 1.25 });
      var afi = npc('__afida', 'Afida', '#FF6FB1', { female: true, hair: '#F3D36B', hs: 'long', lips: '#E0457B', shirt: '#FF6FB1', pants: '#FF6FB1', skin: '#E8B894', mouth: 'smile' });
      var tur = npc('__turner', 'Turner', '#C0283A', { female: true, hair: '#1A1010', hs: 'long', lips: '#C0283A', shirt: '#C0283A', pants: '#2A1A1A', skin: '#D8A888', mouth: 'smile' });
      /* le taxi */
      var taxi = new T.Group(); scene.add(taxi);
      add(new T.BoxGeometry(2.2, 0.55, 1.05), toon(0xF2EFE6), 0, 0.5, 0, taxi); add(new T.BoxGeometry(1.25, 0.45, 0.98), toon(0xF2EFE6), -0.1, 0.98, 0, taxi);
      add(new T.BoxGeometry(2.21, 0.1, 1.06), toon(0xD8213B), 0, 0.55, 0, taxi);
      [-0.4, 0.25].forEach(function (x) { S.plane(0.5, 0.32, toon(0x1F2850, 0x3A4A7A, 0.4), x - 0.1, 0.98, 0.5, 0, taxi); });
      [[-0.7, 0.52], [0.7, 0.52], [-0.7, -0.52], [0.7, -0.52]].forEach(function (q) { var wh = add(new T.CylinderGeometry(0.22, 0.22, 0.14, 14), toon(0x111116), q[0], 0.22, q[1], taxi); wh.rotation.x = Math.PI / 2; });
      var tsign = S.label('TAXI', { col: '#111', bg: '#FFD36B', h: 0.22, par: taxi }); tsign.position.set(-0.1, 1.38, 0);
      var black = S.label('… 5 h du matin …', { col: '#F2EFE6', h: 0.5, depthTest: false }); black.visible = false;
      var drunk = false, drive = false, TX = 2.6;
      S.upd.push(function (dt, t) {
        if (drunk) A.m.rotation.z = Math.sin(t * 2.6) * 0.12; else A.m.rotation.z = 0;
        if (drive) { TX += dt * 4.5; } taxi.position.set(TX, 0, 0.9);
      });
      function bills(d) { for (var i = 0; i < 9; i++) (function (i) { at(d + i * 0.16, function () { var l = S.label('💸', { h: 0.34, stroke: false }); var tg = i % 2 ? afi : tur; l.position.set(A.m.position.x, 1.3, A.m.position.z + 0.2); l.life = 1.0; l.pop = 0; bubbles.push(l); var x0 = A.m.position.x, x1 = tg.m.position.x, t0 = 0; fx.push({ t: 0, objs: [], step: function (tt) { var q = Math.min(1, tt / 0.8); l.position.set(x0 + (x1 - x0) * q, 1.3 + Math.sin(q * Math.PI) * 0.8, A.m.position.z + 0.2); return tt < 0.9; } }); if (i % 3 === 0) ev('can'); }); })(i); }
      at(0, function () { clearAll(); [A, afi, tur, vid].forEach(stand); drunk = drive = false; TX = 2.6; black.visible = true; black.position.set(0.4, 1.6, 2.5);
        A.put(-2.4, -0.6, 0.6); A.m.visible = false; vid.put(-1.2, -0.5, 0.4); afi.m.visible = tur.m.visible = true; afi.put(1.3, 0.5, -1.2); tur.put(1.9, 0.2, -1.2); A.speed = 1.4; });
      at(1.8, function () { black.visible = false; A.m.visible = true; drunk = true; A.go(-0.4, 0.6, 0.6); ev('whoosh'); });
      at(2.8, function () { say(A, 'HOLA CHICAS 😏', 1.6); ev('chime'); });
      at(4.6, function () { A.face = Math.PI / 2; xpose(afi, 'beg'); say(afi, 'Tu nous dépannes 10 € pour le taxi ? 🥺', 2.4, '#C0306A'); ev('ask'); });
      at(7.2, function () { stand(afi); xpose(A, 'hand'); say(A, '10 € ?? Tenez, prenez tout ! 💸', 2.0); });
      bills(7.6);
      at(8.0, function () { can(A, afi, 0); can(A, tur, 0.3); can(A, afi, 0.6); can(A, tur, 0.9); });
      at(9.8, function () { stand(A); xpose(afi, 'shock'); xpose(tur, 'shock'); say(tur, '…On demandait 10 € 😳', 1.8, '#C0306A'); });
      at(11.8, function () { stand(afi); stand(tur); afi.speed = tur.speed = 2.2; afi.go(TX - 0.3, 0.3); tur.go(TX + 0.4, 0.3); xpose(A, 'wave'); });
      at(12.9, function () { afi.m.visible = tur.m.visible = false; ev('door'); });
      at(13.3, function () { drive = true; ev('engine'); stand(A); });
      at(14.6, function () { A.pose = 'sad'; A.face = 0.2; say(A, 'Bon… je rentre à pied 🚶', 1.8); });
      at(16.6, function () { big('−6 CASES · −4 🥫', '#FF4D5E', 2.4, 99, 0, true); ev('malus'); });
      at(18.8, function () { ev('end'); if (opt.demo) S.replay(); });
    }

    /* ---------- Lancelot : la nuit en forêt, il percute le serpent sanglier (vue depuis la banquette arrière) ---------- */
    if (kind === 'sg') {
      A = S.actor(A0);
      scene.background = new T.Color(0x04070A); scene.fog = new T.Fog(0x04070A, 5, 30);
      S.lights({ hemi: 0.75, sunI: 0.25, sky: 0x8A9AD0, ground: 0x203020 });
      S.plane(80, 120, toon(0x0F1E14), 0, 0, -30, -Math.PI / 2);
      S.plane(4.4, 120, toon(0x2A2C33), 0, 0.01, -30, -Math.PI / 2);
      /* phares */
      var hl = new T.SpotLight(0xFFF0C0, 2.6, 34, 0.42, 0.55, 1.2); hl.position.set(0, 0.9, -1.8); hl.target.position.set(0, 0, -16); scene.add(hl); scene.add(hl.target);
      var dashL = new T.PointLight(0x5A7BFF, 0.5, 3); dashL.position.set(-0.3, 1.0, -0.8); scene.add(dashL);
      /* le décor défile : arbres et pointillés */
      var world = new T.Group(); scene.add(world);
      var pines = [];
      for (var i = 0; i < 26; i++) { var pg = new T.Group(), s2 = 0.9 + (i * 37 % 10) / 14;
        add(new T.CylinderGeometry(0.12, 0.16, 0.9, 6), toon(0x3A2A1C), 0, 0.45, 0, pg);
        add(new T.ConeGeometry(0.9, 1.8, 8), toon(0x183A24), 0, 1.5, 0, pg); add(new T.ConeGeometry(0.7, 1.4, 8), toon(0x1E4A2C), 0, 2.3, 0, pg);
        pg.scale.setScalar(s2); pg.position.set((i % 2 ? 1 : -1) * (3.2 + (i * 53 % 7) * 0.5), 0, -i * 2.4); world.add(pg); pines.push(pg); }
      var dashes = []; for (var k = 0; k < 14; k++) { var dm = add(new T.BoxGeometry(0.12, 0.02, 1.2), toon(0xE8E2C8), 0, 0.03, -k * 3, world); dashes.push(dm); }
      /* la voiture, vue de l'intérieur */
      var car = new T.Group(); scene.add(car);
      var dark = toon(0x16171E), red = toon(0x8E1F2A);
      add(new T.BoxGeometry(2.1, 0.38, 0.55), dark, 0, 0.86, -1.05, car);
      add(new T.BoxGeometry(2.1, 0.12, 1.5), red, 0, 0.8, -2.0, car);
      [-1, 1].forEach(function (sx) {
        add(new T.BoxGeometry(0.12, 0.6, 3.0), red, sx * 1.05, 0.72, 0.1, car);
        var pil = add(new T.BoxGeometry(0.08, 0.95, 0.08), dark, sx * 0.98, 1.4, -1.15, car); pil.rotation.x = -0.45;
        add(new T.BoxGeometry(0.7, 0.55, 0.16), toon(0x3A3B4A), sx * 0.42, 0.75, 0.32, car); });
      add(new T.BoxGeometry(2.1, 0.06, 2.8), dark, 0, 1.86, 0.1, car);
      var wheel = add(new T.TorusGeometry(0.2, 0.035, 8, 22), toon(0x0C0C10), -0.42, 1.1, -0.72, car); wheel.rotation.x = -0.35;
      var radio = S.label('📻 22:47', { col: '#7FB8FF', h: 0.08, stroke: false, par: car }); radio.position.set(0.1, 1.07, -0.8);
      /* le serpent sanglier : tête de sanglier, corps de serpent */
      var beast = new T.Group(); scene.add(beast);
      var fur = toon(0x5A3A22), scal = toon(0x3E5A2A), segs = [];
      var head = new T.Group(); beast.add(head);
      add(new T.SphereGeometry(0.55, 14, 12), fur, 0, 0.62, 0, head).scale.set(1, 0.9, 1.2);
      var sn = add(new T.CylinderGeometry(0.24, 0.3, 0.34, 12), toon(0xC98A7A), 0, 0.5, 0.62, head); sn.rotation.x = Math.PI / 2;
      [-0.1, 0.1].forEach(function (x) { add(new T.SphereGeometry(0.05, 6, 6), toon(0x2A1010), x, 0.52, 0.8, head); });
      [-0.24, 0.24].forEach(function (x) { var tu = add(new T.ConeGeometry(0.06, 0.34, 8), toon(0xF2EFE6), x, 0.5, 0.62, head); tu.rotation.set(-0.4, 0, x > 0 ? -0.5 : 0.5); tu.position.y = 0.62; });
      [-0.3, 0.3].forEach(function (x) { var ea = add(new T.ConeGeometry(0.14, 0.3, 6), fur, x, 1.08, -0.1, head); ea.rotation.z = x > 0 ? -0.4 : 0.4; });
      [-0.2, 0.2].forEach(function (x) { add(new T.SphereGeometry(0.08, 8, 6), toon(0xFF3A2A, 0xFF2A1A, 1), x, 0.82, 0.45, head); });
      for (var j = 0; j < 10; j++) { var sg2 = add(new T.SphereGeometry(0.42 - j * 0.03, 12, 10), j % 2 ? scal : toon(0x4E6E30), 0, 0.4, 0, beast); segs.push(sg2); }
      var crack = S.label('💥', { h: 0.3, stroke: false, depthTest: false }); crack.position.set(0.6, 1.4, -1.25); crack.visible = false; car.add(crack);
      /* dans cette scène, les textes sont des panneaux plats tournés vers la caméra */
      function flat(txt, col, h, x, y, z, dur) { var sp = S.label(txt, { col: col, h: h, depthTest: false }); scene.remove(sp);
        var m = new T.Mesh(new T.PlaneGeometry(sp.scale.x, sp.scale.y), new T.MeshBasicMaterial({ map: sp.material.map, transparent: true, depthTest: false, depthWrite: false, fog: false }));
        m.renderOrder = 12; m.position.set(x, y, z); m.lookAt(S.cam.position); scene.add(m); m.life = dur; m.pop = 0; bubbles.push(m); return m; }
      function line(txt, dur, col) { bubbles.forEach(function (q) { if (q.isLine) q.life = 0; }); var b = flat(txt, col || '#F2EFE6', 0.3, 0, 1.6, -3.4, dur); b.isLine = true; return b; }
      var V = 0, BZ = -40, BX = 0, hit = false, shake = 0, flyT = -1;
      S.upd.push(function (dt, t) {
        pines.forEach(function (p) { p.position.z += V * dt; if (p.position.z > 3) p.position.z -= 62; });
        dashes.forEach(function (d) { d.position.z += V * dt; if (d.position.z > 3) d.position.z -= 42; });
        if (!hit) BZ += V * dt;
        var ud = A.m.userData; ud.arm.rotation.x = ud.armL.rotation.x = -1.35; ud.arm.rotation.z = -0.25; ud.armL.rotation.z = 0.25;
        A.m.rotation.z = shake > 0 ? Math.sin(t * 40) * 0.08 * shake : 0;
        if (shake > 0) { shake = Math.max(0, shake - dt * 0.9); car.position.set(Math.sin(t * 47) * 0.05 * shake, Math.sin(t * 61) * 0.04 * shake, 0); } else car.position.set(0, 0, 0);
        wheel.rotation.z = Math.sin(t * 1.3) * 0.1 + (hit ? Math.sin(t * 30) * 0.4 * shake : 0);
        /* il ondule et traverse la route */
        head.position.set(BX, 0, BZ); head.rotation.y = flyT >= 0 ? 0 : 0.3 * Math.sin(t * 3);
        segs.forEach(function (s, j) { s.position.set(BX + 0.5 * (j + 1) * 0.45 + Math.sin(t * 5 - j * 0.7) * 0.35, 0.32 + Math.max(0, 0.1 - j * 0.01), BZ - 0.35 - j * 0.42); });
        if (flyT >= 0) { flyT += dt; var q = flyT; beast.position.set(-q * 2.2, Math.max(0, 4.5 * q - 6 * q * q), -q * 5); beast.rotation.set(-q * 3, q * 2, q * 4); }
      });
      at(0, function () { clearAll(); stand(A); V = 9; BZ = -60; BX = 0; hit = false; shake = 0; flyT = -1; beast.position.set(0, 0, 0); beast.rotation.set(0, 0, 0); crack.visible = false; beast.visible = false;
        A.put(-0.42, 0.05, Math.PI); A.ride = 0.12; A.m.userData.legs.forEach(function (l) { l.rotation.x = -1.45; }); A.speed = 0; ev('engine');
        flat('🌲 La forêt, de nuit…', '#B8D0FF', 0.45, 0, 1.7, -3.6, 2.4); if (A.tag) A.tag.visible = false; });
      at(2.6, function () { line('« Petite route tranquille 🎶 »', 2.2); });
      at(4.4, function () { beast.visible = true; BZ = -29.4; BX = 0.2; });
      at(4.6, function () { ev('sgm'); }); // la musique, 3 s avant le choc
      at(6.0, function () { line('« C\'EST QUOI ÇA ?! 😱 »', 1.6, '#FF8C96'); });
      at(7.6, function () { hit = true; V = 0; shake = 1.4; crack.visible = true; flyT = 0; ev('hit');
        flat('BAM !', '#FF4D5E', 0.6, 0, 1.7, -3.4, 1.2); });
      at(9.6, function () { flyT = -1; beast.position.set(0, 0, 0); beast.rotation.set(0, 0, Math.PI / 2); BZ = -6; BX = 0.6; head.rotation.y = 0.6;
        flat('🐗🐍 LE SERPENT SANGLIER', '#FFD36B', 0.32, 0.5, 1.2, -5.5, 2.6); });
      at(10.4, function () { line('« J\'ai tapé quoi là… 😳 »', 2.2); });
      at(12.8, function () { flat('−6 CASES · −3 🥫', '#FF4D5E', 0.5, 0, 1.7, -3.4, 99); ev('malus'); });
      at(15.0, function () { ev('end'); if (opt.demo) S.replay(); });
    }

    /* ---------- Ael : la cloche à capotes ---------- */
    if (kind === 'cl') {
      street(); tile(-1.6, 0.6, 0xFF9F43, ''); people();
      /* la cloche, sur un poteau à côté d'Ael */
      var post = new T.Group(); post.position.set(0.2, 0, 0.1); scene.add(post);
      add(new T.CylinderGeometry(0.06, 0.08, 2.6, 8), toon(0x6B4A2E), 0, 1.3, 0, post);
      add(new T.BoxGeometry(0.9, 0.08, 0.08), toon(0x6B4A2E), -0.35, 2.6, 0, post);
      var bell = new T.Group(); bell.position.set(-0.7, 2.56, 0); post.add(bell);
      var gold = toon(0xF2C230, 0xB08000, 0.25);
      add(new T.CylinderGeometry(0.12, 0.32, 0.42, 20, 1, true), gold, 0, -0.25, 0, bell).material.side = T.DoubleSide;
      add(new T.SphereGeometry(0.13, 14, 10), gold, 0, -0.05, 0, bell);
      add(new T.SphereGeometry(0.06, 8, 6), toon(0x8C6A20), 0, -0.48, 0, bell);
      var box = new T.Group(); add(new T.BoxGeometry(0.4, 0.26, 0.16), toon(0xFF3E8A), 0, 0, 0, box); var bl = S.label('CAPOTES', { col: '#fff', h: 0.09, stroke: false, par: box }); bl.position.set(0, 0, 0.09); box.visible = false; scene.add(box);
      var swing = 0, carry = false, given = false;
      S.upd.push(function (dt, t) {
        if (swing > 0) { swing -= dt; bell.rotation.z = Math.sin(t * 18) * 0.6 * Math.min(1, swing); } else bell.rotation.z *= 0.9;
        if (carry || given) { var w = given ? A : B; box.visible = true; box.position.set(w.m.position.x + 0.05, 1.0 + (given ? 0.25 : 0) + w.m.position.y, w.m.position.z + 0.35); box.rotation.y = t * (given ? 2 : 0); } else box.visible = false;
      });
      function ding(d) { at(d, function () { var l = S.label('🔔 DING !', { col: '#FFD36B', h: 0.4 }); l.position.set(-0.6 + Math.random() * 0.6, 3.2, 0.1); l.life = 1.0; l.pop = 0; bubbles.push(l); ev('bell'); swing = 1.2; }); }
      at(0, function () { clearAll(); stand(A); stand(B); carry = given = false; swing = 0; A.put(-0.9, 0.6, 0.4); B.put(-7.5, 1.6, Math.PI / 2); A.speed = 2.0; B.speed = 4.0; });
      at(0.7, function () { A.go(-0.45, 0.25, Math.PI / 2 + 0.6); });
      at(1.4, function () { xpose(A, 'wave'); A.m.userData.arm.rotation.z = -2.6; }); ding(1.5); ding(2.3); ding(3.1);
      at(3.4, function () { say(A, 'CAPOTES SVP !! 🔔', 2.2, '#C0306A'); xpose(A, 'beg'); });
      at(5.2, function () { say(A, (B0.name || '') + ', ramène-moi ça 🙏', 2.0); });
      at(6.6, function () { carry = true; B.go(-1.0, 1.4); ev('whoosh'); say(B, "J'ARRIVE !! 🏃", 1.6); });
      at(8.6, function () { B.face = 0; A.face = Math.PI; stand(A); B.go(-1.0, 1.4, Math.PI); });
      at(9.2, function () { carry = false; given = true; xpose(A, 'cheer'); A.pose = 'cheer'; say(A, 'MERCI FRÈRE 😏', 1.8); ev('right'); });
      at(10.6, function () { B.pose = 'sad'; [0, 0.2, 0.4].forEach(function (d) { can(B, A, d); }); });
      at(12.0, function () { big(String(B0.name || '').toUpperCase() + ' −3 🥫 · AEL +3', '#FFD36B', 2.3, 99, 0, true); ev('perte'); });
      at(14.5, function () { ev('end'); if (opt.demo) S.replay(); });
    }

    /* shi fu mi : révélation quand la TV reçoit les deux choix */
    var lastR = null, isSF = kind === 'ry' || kind === 'jl';
    function reveal(sf) {
      var a = kind === 'jl' ? S.byId('__phil') : A, b = kind === 'jl' ? S.byId('__marc') : B;
      var ttl = kind === 'jl' ? null : null;
      hands(a, b, sf.a, sf.b, function (w) { if (w < 0) { if (opt.demo) setTimeout(function () { stand(a); stand(b); a.pose = b.pose = 'think'; S.demoPick(); }, 1600); else setTimeout(function () { stand(a); stand(b); a.pose = b.pose = 'think'; }, 1600); } else S.after(w); }, ttl);
    }
    var demoN = 0;
    S.demoPick = function () { if (!S.alive) return; demoN++; var r = demoN % 3 === 1 ? { a: 'p', b: 'p' } : { a: 'pfc'[demoN % 3], b: 'pfc'[(demoN + 2) % 3] }; r.r = 'demo' + demoN; reveal(r); };
    S.replay = function () { setTimeout(function () { if (!S.alive) return; reset(); }, 400); };
    S.upd.push(function (dt) { fire(dt); });
    if (kind !== 'oj') { var cp = { ry: [0, 2.0, 5.6, 0, 1.0, 0], yb: [0, 2.0, 5.6, 0, 1.0, 0], ba: [0, 1.9, 5.4, 0, 1.0, 0], ao: [0.8, 2.5, 7.0, 0.9, 1.0, -0.8], ed: [1.2, 2.6, 7.6, 1.3, 1.2, -0.8], lr: [0.8, 2.6, 7.4, 1.0, 1.2, -0.8], cl: [-1.6, 2.2, 6.4, -1.2, 1.3, 0.2], af: [0, 2.2, 6.2, 0, 1.0, -0.6], sl: [0.6, 2.2, 5.6, 0, 1.0, 0.2], dj: [0.2, 2.3, 6.0, -0.4, 1.1, 0.8], jl: [0, 3.0, 6.4, 0, 0.8, -0.8], sg: [0.3, 1.72, 2.3, -0.1, 1.15, -10] }[kind]; lookAt(S, cp[0], cp[1], cp[2], cp[3], cp[4], cp[5]); }
    S.start();
    return {
      sync: function (v) {
        if (!isSF || !v || !v.sfm || v.sfm.r === lastR || !v.sfm.a || !v.sfm.b) return;
        lastR = v.sfm.r; reveal(v.sfm);
      },
      dispose: S.dispose
    };
  }

  /* ================= Galop 1 : l'hippodrome, 4 Bilal à cheval ================= */
  function galop(S, opt) {
    var T = S.T, scene = S.scene, add = S.add, toon = S.toon;
    scene.background = new T.Color(0x2A3A6B); scene.fog = new T.Fog(0x2A3A6B, 26, 60);
    S.lights({ sky: 0xdfe8ff, ground: 0x1a3a22, hemi: 0.85, sunI: 0.7, sx: 4, sy: 16, sz: 8 });
    var X0 = -13, X1 = 13, LANES = [-2.4, -1.2, 0, 1.2, 2.4];
    /* pelouse, piste en sable, lices blanches */
    S.plane(80, 50, toon(0x2F7A3A), 0, -0.01, 0, -Math.PI / 2).receiveShadow = true;
    S.plane(40, 6.2, toon(0xB98A5A), 0, 0.01, 0, -Math.PI / 2).receiveShadow = true;
    var rail = toon(0xF2EFE6);
    [-3.15, 3.15].forEach(function (z) { add(new T.BoxGeometry(40, 0.08, 0.08), rail, 0, 0.9, z); for (var x = -20; x <= 20; x += 2) add(new T.BoxGeometry(0.08, 0.9, 0.08), rail, x, 0.45, z); });
    LANES.slice(0, 4).forEach(function (z, i) { S.plane(40, 0.04, S.basic(0xE8D2B0, 0.5), 0, 0.02, (z + LANES[i + 1]) / 2, -Math.PI / 2); });
    /* ligne d'arrivée à damier + poteau */
    var chk = S.ctex(64, 256, function (g, w, h) { for (var y = 0; y < 16; y++) for (var x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#111' : '#fff'; g.fillRect(x * 16, y * 16, 16, 16); } });
    S.plane(0.6, 6.2, new T.MeshToonMaterial({ map: chk, gradientMap: S.grad }), X1, 0.025, 0, -Math.PI / 2);
    add(new T.CylinderGeometry(0.08, 0.08, 3.2, 8), toon(0xFF4D5E), X1, 1.6, -3.4);
    var arr = S.label('🏁 ARRIVÉE', { col: '#FFD36B', h: 0.5 }); arr.position.set(X1, 3.6, -3.4);
    /* stalles de départ */
    var gateM = toon(0x3A6FD8);
    LANES.forEach(function (z) { add(new T.BoxGeometry(1.2, 1.8, 0.08), gateM, X0 - 1.5, 0.9, z - 0.55); add(new T.BoxGeometry(1.2, 1.8, 0.08), gateM, X0 - 1.5, 0.9, z + 0.55); });
    add(new T.BoxGeometry(1.3, 0.2, 5.4), gateM, X0 - 1.5, 1.9, 0);
    /* tribunes pleines */
    var crowd = S.ctex(256, 64, function (g, w, h) { g.fillStyle = '#1A1E30'; g.fillRect(0, 0, w, h); for (var i = 0; i < 260; i++) { g.fillStyle = ['#1B2F6B', '#D8213B', '#F2EFE6', '#3EB1E8', '#FFD36B', '#2ECC71'][i % 6]; g.beginPath(); g.arc((i * 37) % w, (i * 13) % h, 3, 0, 6.3); g.fill(); } });
    crowd.wrapS = T.RepeatWrapping; crowd.repeat.set(6, 1);
    var crowdM = new T.MeshToonMaterial({ map: crowd, gradientMap: S.grad });
    for (var k = 0; k < 5; k++) { var b = add(new T.BoxGeometry(44, 0.6, 1.2), crowdM, 0, 0.3 + k * 0.6, -(5.2 + k * 1.1)); b.castShadow = false; }
    add(new T.BoxGeometry(44, 0.3, 7), toon(0x8C2030), 0, 3.6, -7.2).castShadow = false;
    var sign = S.label('🏇 HIPPODROME DE VINCENNES', { col: '#FFD36B', h: 0.55 }); sign.position.set(0, 4.3, -3.9);
    /* dans les tribunes : Raphael et Ael qui se pèchent */
    var kissers = [['Raphael', '#FF3E8A', 1.3, Math.PI / 2], ['Ael', '#FF9F43', 1.7, -Math.PI / 2]].map(function (q) { var a = S.actor({ id: '__k' + q[0], name: q[0], color: q[1] }, { tag: true }); a.ride = 1.2; a.put(q[2], -6.15, q[3]); a.face = q[3]; return a; });
    var kissT = 0;
    S.upd.push(function (dt, t) {
      kissers.forEach(function (a, i) { var ud = a.m.userData; a.m.position.y = 1.2; ud.head.rotation.z = (i ? -1 : 1) * 0.25; ud.arm.rotation.x = -1.2; ud.armL.rotation.x = -1.2; ud.arm.rotation.z = 0.5; ud.armL.rotation.z = -0.5; a.m.rotation.z = (i ? -1 : 1) * Math.sin(t * 4) * 0.04; });
      kissT -= dt; if (kissT <= 0) { kissT = 1.1; var l = S.label(['❤️', '💋', '❤️'][Math.floor(t) % 3], { h: 0.4, stroke: false }); l.position.set(1.5 + (Math.random() - 0.5) * 0.3, 2.9, -6.15); scene.add(l); var t0 = t; S.upd.push(function (d2, t2) { if (!l.parent) return; var k = t2 - t0; l.position.y = 2.9 + k * 0.5; l.material.opacity = Math.max(0, 1 - k / 1.6); if (k > 1.6) scene.remove(l); }); }
    });
    [[-16, -9], [16, -9], [-16, 9], [16, 9]].forEach(function (q) { add(new T.CylinderGeometry(0.12, 0.15, 9, 8), toon(0x8C8FA3), q[0], 4.5, q[1]); add(new T.BoxGeometry(1.4, 0.7, 0.2), toon(0xFFFFFF, 0xFFFFE0, 1), q[0], 9, q[1]).lookAt(0, 0, 0); });

    /* les 5 Bilal (4 courent) */
    var BASE = K.MII_TRAITS.Bilal || {};
    function tr(x) { var o = {}, k2; for (k2 in BASE) o[k2] = BASE[k2]; for (k2 in x) o[k2] = x[k2]; return o; }
    var LOOK = {
      shark: { t: tr({ shirt: '#1E2A44', pants: '#1E2A44', hs: 'swept', mouth: 'grin' }), horse: 0x2A1A10, col: '#3EB1E8' },
      gary: { t: tr({ shirt: '#6B5A3A', pants: '#4A4038', hs: 'curly', hair: '#2A2018', beard: 'full', mouth: 'neutral', shoes: '#4A3A2A' }), horse: 0x9A8A7A, col: '#C9A27A' },
      dj: { t: tr({ shirt: '#151515', pants: '#151515', hair: '#F3D36B', hs: 'swept' }), horse: 0xF2EFE6, col: '#FF6FB1' },
      ousmane: { t: tr({ female: true, hs: 'long', lips: '#C0306A', shirt: '#FF6FB1', pants: '#6B2A5A', mouth: 'smile' }), horse: 0x8A5A34, col: '#FF9FD0' },
      lalbi: { t: tr({ shirt: '#2ECC71', pants: '#1E3A2A' }), horse: 0x5A3A22, col: '#2ECC71' }
    };
    function buildHorse(c) {
      var horse = new T.Group(); scene.add(horse); var hsc = new T.Group(); hsc.scale.setScalar(0.62); horse.add(hsc);
      var hb = toon(c), hd = toon(0x2A1810), hl = [];
      add(new T.BoxGeometry(0.62, 0.55, 1.35), hb, 0, 0.95, 0, hsc);
      var neck = add(new T.BoxGeometry(0.34, 0.75, 0.38), hb, 0, 1.38, 0.62, hsc); neck.rotation.x = 0.55;
      var hh = add(new T.BoxGeometry(0.3, 0.32, 0.62), hb, 0, 1.72, 0.98, hsc); hh.rotation.x = 0.25;
      add(new T.BoxGeometry(0.08, 0.2, 0.5), hd, 0, 1.6, 0.5, hsc).rotation.x = 0.55;
      [-0.1, 0.1].forEach(function (x) { add(new T.ConeGeometry(0.06, 0.18, 6), hb, x, 1.96, 0.85, hsc); add(new T.SphereGeometry(0.04, 6, 6), toon(0x111111), x * 1.6, 1.8, 1.1, hsc); });
      var tail = add(new T.CylinderGeometry(0.06, 0.12, 0.7, 6), hd, 0, 0.95, -0.8, hsc); tail.rotation.x = -0.6;
      add(new T.BoxGeometry(0.66, 0.08, 0.6), toon(0xC0283A), 0, 1.26, -0.05, hsc);
      [[-0.2, 0.5], [0.2, 0.5], [-0.2, -0.5], [0.2, -0.5]].forEach(function (q) { var lg = new T.Group(); lg.position.set(q[0], 0.72, q[1]); hsc.add(lg); add(new T.BoxGeometry(0.14, 0.72, 0.14), hb, 0, -0.36, 0, lg); add(new T.BoxGeometry(0.16, 0.1, 0.17), hd, 0, -0.7, 0, lg); hl.push(lg); });
      return { g: horse, legs: hl, tail: tail };
    }
    function deco(k, a) {
      var hd = a.m.userData.head, blk = toon(0x111116);
      if (k === 'shark') { /* costume : cravate rouge, lunettes noires */
        var tie = add(new T.BoxGeometry(0.06, 0.24, 0.03), toon(0xD8213B), 0, 0.58, 0.125, a.m); tie.castShadow = false;
        add(new T.BoxGeometry(0.34, 0.07, 0.03), blk, 0, 0.04, 0.235, hd).castShadow = false;
      }
      if (k === 'gary') { /* bonnet usé */
        add(new T.CylinderGeometry(0.24, 0.26, 0.16, 16), toon(0x6A6A5A), 0, 0.19, -0.01, hd); add(new T.SphereGeometry(0.06, 8, 6), toon(0x8A7A6A), 0, 0.3, -0.01, hd);
      }
      if (k === 'dj') { /* casque rose */
        var band = add(new T.TorusGeometry(0.27, 0.025, 6, 20, Math.PI), toon(0xFF6FB1), 0, 0.02, 0, hd); band.castShadow = false;
        [-1, 1].forEach(function (s) { var cup = add(new T.CylinderGeometry(0.09, 0.09, 0.06, 12), toon(0xFF6FB1), s * 0.26, 0.0, 0, hd); cup.rotation.z = Math.PI / 2; });
      }
    }
    var riders = [], V = { phase: 'bet' }, built = false, raceT = -1, introI = -1, curves = null, sfxT = 0;
    function build(list) {
      built = true;
      list.forEach(function (r, i) {
        var L = LOOK[r.k] || LOOK.shark, h = buildHorse(L.horse);
        var a = S.actor({ id: '__r' + i, name: r.n, color: L.col }, { traits: L.t, tag: true }); a.tgt = null; a.face = null;
        deco(r.k, a);
        var lab = S.label('', { col: '#FFD36B', h: 0.32 }); lab.visible = false;
        riders.push({ r: r, k: r.k, a: a, h: h, x: X0, z: LANES[i], lab: lab, back: false });
      });
    }
    /* parcours de chaque cheval : une vitesse qui varie, avec l'événement de son cavalier ; le gagnant passe la ligne en premier */
    var EVT = {
      shark: [[0.34, 0.12, 0.12, '📉 LE CAC 40 CHUTE !!'], [0.46, 0.12, 1.7, '📈 ACHAT ACHAT ACHAT']],
      gary: [[0.4, 0.12, 0.08, '🪙 T\'as pas une pièce ?'], [0.52, 0.1, 1.6, '🍾 IL A EU SA PIÈCE']],
      dj: [[0.3, 0.12, 0.15, '🎧 IL MIXE EN PLEINE COURSE'], [0.42, 0.12, 1.8, '🙌 SES FANS LE POUSSENT']],
      ousmane: [[0.44, 0.09, -0.7, '📞 « Bilal, t\'es où ?? »'], [0.53, 0.1, 1.7, '💨 ELLE REPART']],
      lalbi: [[0.5, 0.1, 0.3, '🙃 IL VOIT RIEN À L\'ENVERS'], [0.62, 0.1, 1.5, '🔥 LALBI REVIENT']]
    };
    function makeCurves(win, seed) {
      var rnd = function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
      var times = riders.map(function (rd, i) { return i === win ? 16.5 : 0; });
      var rest = riders.map(function (rd, i) { return i; }).filter(function (i) { return i !== win; }).sort(function () { return rnd() - 0.5; });
      rest.forEach(function (i, j) { times[i] = j === 0 ? 16.5 + 0.35 + rnd() * 0.4 : 17.6 + j * 0.7 + rnd() * 0.6; });
      return riders.map(function (rd, i) {
        var N = 300, F = [0], sh = (rnd() - 0.5) * 0.12, ph = rnd() * 6, ev = [], acc = 0;
        for (var n = 1; n <= N; n++) { var u = n / N, s = 1 + 0.22 * Math.sin(u * 9 + ph) + 0.1 * Math.sin(u * 23 + ph * 2); ev.forEach(function (e) { if (u >= e[0] && u < e[0] + e[1]) s = e[2]; }); if (u < 0.06) s *= u / 0.06 + 0.2; acc += s; F.push(acc); }
        F = F.map(function (f) { return f / acc; });
        return { F: F, T: times[i], ev: ev };
      });
    }
    function prog(c, t) { var u = Math.max(0, Math.min(1, t / c.T)), f = u * 300, i = Math.floor(f), q = f - i; return i >= 300 ? 1 : c.F[i] + (c.F[i + 1] - c.F[i]) * q; }
    var camP = new T.Vector3(0, 9, 16), camL = new T.Vector3(0, 0.8, 0);
    function camTo(px, py, pz, lx, ly, lz, k) { camP.lerp(new T.Vector3(px, py, pz), k); camL.lerp(new T.Vector3(lx, ly, lz), k); S.cam.position.copy(camP); S.cam.lookAt(camL); }
    S.upd.push(function (dt, t) {
      if (!built) return;
      var racing = V.phase === 'race' || V.phase === 'end';
      if (racing && raceT < 0) { raceT = 0; curves = makeCurves(V.win || 0, V.seed || 7); if (opt.onEvent) opt.onEvent('buzzer'); }
      if (racing) raceT += dt;
      var lead = null;
      riders.forEach(function (rd, i) {
        var a = rd.a, x = X0, mv = false, wob = 0, lbl = '', back = false;
        if (racing) {
          var c = curves[i], u = raceT / c.T, p = prog(c, raceT), p2 = prog(c, raceT + 0.05);
          x = X0 + p * (X1 - X0 + 1.5); mv = u < 1.08 && Math.abs(p2 - p) > 1e-5; back = p2 < p;
          c.ev.forEach(function (e) { if (u >= e[0] - 0.02 && u < e[0] + e[1] + 0.06) lbl = e[3]; });
                    if (!lead || x > lead.x) lead = rd;
        }
        rd.x = x;
        var hg = rd.h.g; hg.position.set(x, mv ? Math.abs(Math.sin(t * 14 + i)) * 0.1 : 0, rd.z + wob); hg.rotation.y = back ? -Math.PI / 2 : Math.PI / 2;
        rd.h.legs.forEach(function (lg, j) { lg.rotation.x = mv ? Math.sin(t * 14 + (j % 2 ? 0 : Math.PI) + (j > 1 ? 1.2 : 0)) * 0.7 : Math.sin(t * 2 + j) * 0.05; });
        rd.h.tail.rotation.z = Math.sin(t * 6 + i) * 0.3;
        /* le cavalier sur la selle (Lalbi : la tête sur la selle, les pieds en l'air) */
        var m = a.m, ud = m.userData;
        m.position.set(x, hg.position.y + (rd.k === 'lalbi' ? 2.05 : 0.5), rd.z + wob); m.rotation.set(0, hg.rotation.y, rd.k === 'lalbi' ? Math.PI : 0);
        if (ud.legs && rd.k !== 'lalbi') ud.legs.forEach(function (l, kk) { l.rotation.x = -1.2; l.rotation.z = (kk ? 1 : -1) * 0.5; });
        var won = V.phase === 'end' && i === V.win;
        if (won) { ud.arm.rotation.z = -2.7 + Math.sin(t * 9) * 0.2; ud.armL.rotation.z = 2.7 - Math.sin(t * 9) * 0.2; }
        else if (V.phase === 'intro' && introI === i) { ud.arm.rotation.z = -2.5 + Math.sin(t * 12) * 0.35; }
        else if (mv) { ud.arm.rotation.x = -0.9 + Math.sin(t * 14) * 0.3; ud.armL.rotation.x = -0.9 + Math.sin(t * 14) * 0.3; }
        if (a.tag) { a.tag.visible = V.phase !== 'intro' || introI === i; a.tag.position.y = rd.k === 'lalbi' ? -0.4 : 1.42; }
        rd.lab.visible = !!lbl && V.phase === 'race'; if (lbl) { rd.lab.set(lbl); rd.lab.position.set(x, 1.95 + i * 0.3, rd.z); }
      });
      /* sabots */
      if (V.phase === 'race') { sfxT -= dt; if (sfxT <= 0 && opt.onEvent) { opt.onEvent('taps'); sfxT = 1.6; } }
      /* caméras */
      if (V.phase === 'bet' || !V.phase) camTo(X0 + 9, 6.5, 11, X0 + 3, 0.6, 0, Math.min(1, dt * 2));
      else if (V.phase === 'intro') {
        var rd0 = riders[Math.max(0, introI)]; if (rd0) camTo(rd0.x + 3.0, 1.6, rd0.z + 0.35, rd0.x, 1.2, rd0.z, Math.min(1, dt * 3));
      } else if (V.phase === 'race' && lead) { var lx = Math.min(X1 - 1, lead.x); camTo(lx + 1.2, 3.0, 7.2, lx - 0.8, 0.8, -0.3, Math.min(1, dt * 3)); }
      else if (V.phase === 'end') { var w = riders[V.win || 0]; if (w) camTo(w.x + 3.2, 1.9, w.z + 0.4, w.x, 1.2, w.z, Math.min(1, dt * 2)); }
    });
    S.start();
    return {
      sync: function (v) {
        V = v; if (!built && v.riders) build(v.riders);
        if (v.phase === 'intro' && v.i !== introI) introI = v.i;
      },
      dispose: S.dispose
    };
  }

  var KINDS = { dingo: dingo, cook: cook, cri: cri, pronos: pronos, quiz: quiz, unpop: unpop, duo: duo, galop: galop };
  function mountMini(canvas, opt) {
    var S = base(canvas, opt), f = KINDS[opt.kind];
    var api = f(S, opt);
    if (opt.kind !== 'pronos' && opt.kind !== 'duo' && opt.kind !== 'galop') {
      var cams = { dingo: [0, 2.6, 7.6, 0, 1.25, -0.6], cook: [0, 3.1, 7.8, -0.4, 0.9, -0.8], cri: [1.2, 2.7, 7.8, 0.2, 1.3, -0.4], quiz: [0, 3.6, 8.4, 0, 1.0, -0.2], unpop: [2.2, 2.9, 7.6, -0.2, 1.3, -0.8] }[opt.kind];
      lookAt(S, cams[0], cams[1], cams[2], cams[3], cams[4], cams[5]);
    }
    return api;
  }
  window.PakaBoard.mountMini = mountMini;
})();
