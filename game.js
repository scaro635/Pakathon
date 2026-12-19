/* Le Pakathon — le vrai jeu. Une seule page : l'écran TV tient la partie, chaque téléphone est une manette.
   Sans téléphone connecté, tout se joue sur la TV (les choix s'affichent dans un panneau à droite). */
(function () {
  'use strict';

  /* ================= outils ================= */
  var app = document.getElementById('app');
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  /* attentes du déroulé : elles se figent pendant la pause, et une partie abandonnée (EP change) ne repart jamais */
  var EP = 0, paused = false, pausedAt = 0, waits = [], wLast = Date.now();
  function wait(ms, fn) { var w = { left: ms, fn: fn, ep: EP }; waits.push(w); return w; }
  setInterval(function () {
    var now = Date.now(), dt = now - wLast; wLast = now; if (paused) return;
    var due = []; waits = waits.filter(function (w) { if (w.ep !== EP || w.dead) return false; w.left -= dt; if (w.left <= 0) { due.push(w); return false; } return true; });
    due.forEach(function (w) { w.fn(); });
  }, 40);
  function sleep(ms) { return new Promise(function (r) { wait(ms, r); }); }
  function guard(res) { var ep = EP; return function (v) { if (ep === EP) res(v); }; }
  function gate(p) { var ep = EP; return p.then(function (v) { return ep === EP ? v : new Promise(function () {}); }); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function d6() { return 1 + rnd(6); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function el(html) { var d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstChild; }
  function loadScript(src) { return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src + (window.PAKA_V ? '?v=' + window.PAKA_V : ''); s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }

  /* ================= données du jeu ================= */
  var ROSTER = [['Raphael', '#FF3E8A'], ['Bilal', '#2ECC71'], ['Julien', '#4DA3FF'], ['Lancelot', '#FFD36B'], ['Oscar', '#A8ABC4'], ['Ael', '#FF9F43'], ['Yohan', '#3EE6E0']];
  var GUEST_COLORS = ['#B98CFF', '#FF6B6B', '#7BE36B', '#F5C518', '#FF8FD1', '#6BE3FF'];
  var GUEST_FACES = ['😎', '🤠', '👽', '🐸', '🦁', '🤡'];
  var TYPES = ['depart', 'bleu', 'bleu', 'rouge', 'bleu', 'surprise', 'bleu', 'rouge', 'bleu', 'epicerie', 'bleu', 'surprise', 'bleu', 'rouge', 'bleu', 'surprise', 'rouge', 'bleu', 'epicerie', 'bleu', 'bleu', 'rouge', 'surprise', 'bleu', 'bleu', 'rouge', 'bleu', 'epicerie', 'bleu', 'bleu', 'rouge', 'surprise', 'bleu', 'bleu', 'rouge', 'bleu', 'epicerie', 'bleu', 'bleu', 'surprise', 'rouge', 'bleu', 'bleu', 'bleu', 'epicerie', 'bleu', 'rouge', 'surprise', 'bleu', 'arrivee'];
  var SHOPS = { 9: { k: 'clichy', name: 'Épicerie de Clichy', price: 6 }, 18: { k: 'villiers', name: 'Épicerie Villiers', price: 8 }, 27: { k: 'viete', name: 'Épicerie Viète', price: 10 }, 36: { k: 'etoile', name: 'Épicerie Étoile', price: 12 }, 44: { k: 'luxe', name: 'Épicerie de luxe', price: 15 } };
  var END = 49, HALF = 24, MAXR = 12, START_CANS = 15, PACKS = 3;
  var HAPPY = Math.ceil(MAXR / 2); // happy hour : boissons à moitié prix pendant ce tour
  function price(k) { var d = DRINKS[k][2]; return G.round === HAPPY && !G.quick ? Math.ceil(d / 2) : d; }
  var DRINKS = { pinte: ['🍺 Double Pinte', 'tu lances 2 dés', 5], pastis: ['🥃 Pastis', 'tu choisis ton chiffre', 8], mojito: ['🍹 Mojito', 'tu échanges ta place', 12] };
  var MYST = {
    Raphael: { bonus: 'charles', defi: 'perruque', malus: 'afida' },
    Bilal: { bonus: 'djschneck', defi: 'tour', malus: 'police' },
    Lancelot: { bonus: 'chienfou', defi: 'top100', malus: 'sanglier' },
    Yohan: { bonus: 'youssef', defi: 'pona', malus: 'baby' },
    Oscar: { bonus: 'boubou', defi: 'check', malus: 'tentatrices' },
    Julien: { bonus: 'ronfle', defi: 'pieds', malus: 'pool' },
    Ael: { bonus: 'cloche', malus: 'banc', defi: 'pfut' }
  };
  var MYST_MUSIC = { charles: ['appear', 'charles', true], afida: ['ask', 'afida', true], cameleon: ['cham', 'bilalcam', true], police: ['siren', 'police', false], ronfle: ['sleep', 'ronfle', true], chienfou: ['bark', 'chien', true], fomo: ['buzz', 'fomo', true], boubou: ['robe', 'boubou', false], youssef: ['invoke', 'youssef', true], baby: ['scoot', 'baby', true, 0.9], pool: ['buzz', 'canard', true] };
  var MYST_SND = { ruben: 'chime', pucker: 'chime', nope: 'shout', smack: 'clink', safe: 'sad', duck: 'morph', cham: 'morph', pick: 'stamp', run: 'whoosh', gain: 'plus', siren: 'siren', stop: 'shout', protest: 'mumble', drive: 'engine', drop: 'can', leave: 'engine', buzz: 'buzz', go: 'shout', splash: 'splash', tiny: 'sad', announce: 'shout', bite0: 'bark', robe: 'invoke', mamie: 'chime', circle: 'chime', cam: 'siren', flee: 'engine', talk: 'chime', car: 'engine', shout: 'honk', wig: 'right', win: 'fanfare', lose: 'malus', ring: 'ring', taxi: 'honk', appear: 'chime', love: 'chime', scoot: 'honk', grab: 'shout', chase: 'whoosh' };
  var DEFI = {
    tour: ['Ish ish', ['Fais le tour de la maison avec une balle de ping-pong au pied.', 'En disant « ish ish » et en te léchant les babines.']],
    lisse: ['Trop lisse', ['Les autres lancent un sujet.', 'Oscar doit prendre position, clairement.']],
    pfut: ['Subathon', ['Ael doit regarder le subathon pendant tout le prochain tour.', 'Le groupe valide une fois le tour terminé.']],
    traquenard: ['Tournage traquenard', ['Reproduis la scène de la vidéo devant le groupe.', 'Vidéo à venir : en attendant, le groupe choisit la scène.']]
  };
  var GAMES = [['schlass', 'Le Suédois'], ['cook', 'Cook chaos'], ['dingo', 'Ael Dingo'], ['cri', 'Le Cri'], ['pronos', 'Pablo Pronos'], ['raciste', 'Blind Test raciste'], ['unpop', 'Unpopular Opinion'], ['piscine', 'Pool party'], ['galop', 'Galop 1'], ['ticket', 'Black Jack à gratter']];
  var QUIZ = [
    ['Ta réaction aux blagues racistes', 'Elles peuvent te faire rire ou sourire.', 'Elles ne te font jamais ni rire ni sourire.'],
    ['Ton groupe de five', 'Que des blancs qui font bien les choses.', 'Il est constitué de plein de gens différents, des ish ish et des renois bien mafé bien thieb.'],
    ['Tes relations amoureuses', 'Ce qui n\'est pas de la même couleur que toi : swipe à gauche.', 'Tu es souvent attiré par des personnes de couleur de peau différente.'],
    ['Dans une soirée', 'Tu préfères te retrouver parmi les tiens au Canon Français.', 'Tu te sens très à l\'aise avec des gens d\'une couleur de peau différente, même s\'ils ne mangent pas de porc.'],
    ['Les civilisations', 'Certaines cultures ou civilisations sont moins évoluées que d\'autres.', 'Toutes les civilisations sont équivalentes en termes d\'évolution.'],
    ['Quand tu décris quelqu\'un', 'Tu utilises parfois des stéréotypes raciaux (« le chinetoque là », « le noir là »).', 'Tu n\'utilises jamais de stéréotypes raciaux.'],
    ['Les médias', 'Tu t\'informes en consultant toutes les sources à disposition.', 'Tu es team Baba et tu aimes bien Pascal Praud, de toute façon on peut plus rien dire.'],
    ['Les enfants', 'Ta fille sort avec un Noir et tu es dégoûté de la vie.', 'Ta fille sort avec un Noir et il n\'y a aucun souci pour toi.'],
    ['L\'ère du « wokisme »', 'Ils abusent de mettre des personnes de couleur à toutes les sauces au cinéma.', 'C\'est normal de voir des nains noirs dans le Seigneur des Anneaux.'],
    ['Mbappé ou Yohan : lequel est Yohan ?', 'Celui de gauche', 'Celui de droite', 'mbappe']
  ];
  var CRI = [
    { who: 'Lancelot devant Eva Royant', key: 'lancelot', secs: 16, delay: 4.6, ask: 'Écoute la TV (une seule écoute) : Eva lui dit bonjour, que lui répond Lancelot en chinois ?', opts: ['Tu m\'as pas dit bonjour hier', 'Trop fraîche aujourd\'hui, je te mets à 9 sur ta propre échelle', 'On fait ça vite et on dort', 'MAIS NON EVA EN CORÉE ??'], ok: 2 },
    { who: 'La Daronne de Raph', key: 'daronne', secs: 30, delay: 4.4, ask: 'Écoute la TV (une seule écoute) : qu\'est-ce qu\'elle dit ?', opts: ['Rentre à la maison vermine', 'Pas de poker, pas de fumette à la maison, je t\'avais dit quoi', 'Mattéo invite des potes à la maison ce soir, fais-toi petit', 'Shani a cramé la cuisine'], ok: 2 }
  ];
  var COOK_OK = [['🌽', 'Maïs'], ['🐟', 'Thon'], ['🌭', 'Saucisse'], ['🥚', 'Œuf'], ['🍞', 'Tartine'], ['🫗', 'Sauce soja'], ['🥫', 'Mayonnaise']];
  var COOK_KO = [['🍅', 'Ketchup'], ['🍍', 'Ananas'], ['🍫', 'Nutella'], ['🐠', 'Sardine'], ['🧀', 'Fromage'], ['🥒', 'Cornichon'], ['🫙', 'El Mordjene'], ['🫓', 'Msemen']];
  var ODDS = [['FC Circoncis', 2.2], ['Nul', 3.3], ['FC Prépuce', 2.7]];

  function faceUrl(p) { return p && !p.guest ? 'mii/' + p.n.toLowerCase() + '.svg' : null; }
  function av(p, cls) {
    if (!p) return '<span class="av ' + (cls || '') + '">?</span>';
    var u = faceUrl(p);
    return '<span class="av ' + (cls || '') + '" style="border-color:' + esc(p.c) + ';background-color:' + esc(p.c) + '33">' + (u ? '<img src="' + u + '" alt="">' : esc(p.f || '🙂')) + '</span>';
  }

  /* ================= salle temps réel (TV ↔ téléphones) ================= */
  // Sur claude.ai : claude.use("room"). En local (test) : BroadcastChannel entre onglets, même interface.
  function localRoom() {
    if (!window.BroadcastChannel) return null;
    var bc = new BroadcastChannel('pakathon'), me = 'loc' + Math.random().toString(36).slice(2, 9), subs = {}, peers = {}, peerSubs = [];
    function deliver(m, mine) { (subs[m.topic] || []).forEach(function (f) { f({ topic: m.topic, data: m.data, peer: m.peer, isMe: mine, sameTab: mine, kind: 'viewer', guest: false, by: null }); }); }
    bc.onmessage = function (e) {
      var m = e.data; if (m.hb) { var isNew = !peers[m.peer]; peers[m.peer] = Date.now(); if (isNew) peerSubs.forEach(function (f) { f({ joined: [{ peer: m.peer }], left: [] }); }); return; }
      deliver(m, false);
    };
    setInterval(function () {
      bc.postMessage({ hb: 1, peer: me }); var now = Date.now();
      Object.keys(peers).forEach(function (k) { if (now - peers[k] > 6000) { delete peers[k]; peerSubs.forEach(function (f) { f({ joined: [], left: [{ peer: k }] }); }); } });
    }, 2000);
    bc.postMessage({ hb: 1, peer: me });
    return {
      emit: function (topic, data) { var m = { topic: topic, data: data, peer: me }; bc.postMessage(m); deliver(m, true); return Promise.resolve(); },
      on: function (topic, f) { (subs[topic] = subs[topic] || []).push(f); return function () {}; },
      onPeers: function (f) { peerSubs.push(f); return function () {}; },
      connected: function () { return true; }
    };
  }

  /* Version site (GitHub Pages) : connexion directe TV ↔ téléphones avec PeerJS, code à 4 lettres */
  var NET = window.PAKA_NET === 'peer';
  function readCode() { var h = (location.hash || '').replace('#', '').toUpperCase(); return /^[A-Z]{4}$/.test(h) ? h : null; }
  function peerRoom(role, code) {
    if (!window.Peer) return null;
    var subs = {}, peerSubs = [], opts = window.PAKA_PEER_OPTS || { debug: 0 };
    function deliver(topic, data, peer, mine) { (subs[topic] || []).forEach(function (f) { f({ topic: topic, data: data, peer: peer, isMe: mine, sameTab: mine }); }); }
    function fire(ch) { peerSubs.forEach(function (f) { f(ch); }); }
    var api = { code: code, status: 'connexion', on: function (t, f) { (subs[t] = subs[t] || []).push(f); return function () {}; }, onPeers: function (f) { peerSubs.push(f); return function () {}; }, connected: function () { return api.status === 'ok'; } };
    function setStatus(s) { api.status = s; if (api.onStatus) api.onStatus(s); }
    if (role === 'tv') {
      var conns = {}, seen = {}, tries = 0, peer;
      var start = function () {
        peer = new window.Peer('pakathon-' + api.code.toLowerCase(), opts);
        peer.on('open', function () { setStatus('ok'); try { localStorage.setItem('paka-code', api.code); } catch (e) {} });
        peer.on('disconnected', function () { setStatus('connexion'); setTimeout(function () { try { peer.reconnect(); } catch (e) {} }, 1500); });
        peer.on('error', function (e) {
          if (e && e.type === 'unavailable-id') { try { peer.destroy(); } catch (x) {} tries++; if (tries > 2) { api.code = newCode(); tries = 0; } setTimeout(start, 2500); }
          else if (e && (e.type === 'network' || e.type === 'server-error' || e.type === 'socket-error')) setStatus('hors ligne');
        });
        peer.on('connection', function (c) {
          c.on('open', function () { conns[c.peer] = c; seen[c.peer] = Date.now(); fire({ joined: [{ peer: c.peer }], left: [] }); });
          c.on('data', function (m) { seen[c.peer] = Date.now(); if (!m || m.ping) return; deliver(m.topic, m.data, c.peer, false); });
          var gone = function () { if (conns[c.peer] === c) { delete conns[c.peer]; fire({ joined: [], left: [{ peer: c.peer }] }); } };
          c.on('close', gone); c.on('error', gone);
        });
      };
      setInterval(function () { var now = Date.now(); Object.keys(conns).forEach(function (k) { if (now - (seen[k] || 0) > 12000) { try { conns[k].close(); } catch (e) {} delete conns[k]; fire({ joined: [], left: [{ peer: k }] }); } }); }, 3000);
      api.emit = function (topic, data) { var m = { topic: topic, data: data }; Object.keys(conns).forEach(function (k) { try { conns[k].send(m); } catch (e) {} }); deliver(topic, data, 'tv', true); return Promise.resolve(); };
      start();
    } else {
      var me = null, conn = null, queue = [], ph0;
      var connect = function () {
        if (!ph0 || ph0.destroyed) return;
        conn = ph0.connect('pakathon-' + code.toLowerCase(), { reliable: true });
        conn.on('open', function () { setStatus('ok'); var q = queue; queue = []; q.forEach(function (m) { conn.send(m); }); });
        conn.on('data', function (m) { if (m && m.topic) deliver(m.topic, m.data, 'tv', false); });
        var retry = function () { if (api.status !== 'retry') { setStatus('retry'); setTimeout(function () { setStatus('connexion'); connect(); }, 2000); } };
        conn.on('close', retry); conn.on('error', retry);
      };
      ph0 = new window.Peer(opts);
      ph0.on('open', function (id) { me = id; connect(); });
      ph0.on('disconnected', function () { setTimeout(function () { try { ph0.reconnect(); } catch (e) {} }, 1500); });
      ph0.on('error', function (e) { if (e && e.type === 'peer-unavailable') { setStatus('pas de TV'); setTimeout(connect, 3000); } });
      setInterval(function () { if (conn && conn.open) try { conn.send({ ping: 1 }); } catch (e) {} }, 3000);
      api.emit = function (topic, data) { var m = { topic: topic, data: data }; if (conn && conn.open) conn.send(m); else queue.push(m); deliver(topic, data, me, true); return Promise.resolve(); };
    }
    return api;
  }
  function newCode() { var A = 'ABCDEFGHJKLMNPQRSTUVWXYZ', c = ''; for (var i = 0; i < 4; i++) c += A[Math.floor(Math.random() * A.length)]; return c; }
  var roomP = null;
  function getRoom(role) {
    if (roomP) return roomP;
    if (NET) {
      var code = role === 'tv' ? (function () { try { return localStorage.getItem('paka-code'); } catch (e) { return null; } })() || newCode() : ph.code;
      roomP = Promise.resolve(peerRoom(role, code));
    } else if (window.claude && typeof window.claude.use === 'function') roomP = window.claude.use('room').catch(function () { return null; });
    else roomP = Promise.resolve(localRoom());
    return roomP;
  }

  /* ================= écran d'accueil : choix du rôle ================= */
  function home() {
    app.innerHTML = '<div class="home"><div class="tag">PARIS · LA NUIT</div><h1>PAKATHON</h1>' +
      '<div class="row"><button class="big" id="bTv">📺 Écran TV</button><button class="big alt" id="bPh">📱 Ma manette</button></div>' +
      '<div class="note">La TV affiche la partie. Chacun ouvre ce même lien sur son téléphone et choisit « Ma manette ». ' +
      'Sans téléphone, tout se joue sur la TV.</div></div>';
    document.getElementById('bTv').onclick = startTV;
    document.getElementById('bPh').onclick = startPhone;
  }

  /* =====================================================================
     ÉCRAN TV (hôte : il tient toute la partie)
     ===================================================================== */
  var G = null, room = null, roomOK = false, pend = {}, kSeq = 0, sSeq = 0, dirty = false, panelSig = '';
  var tvEl, stageEl, ovEl, hudEl, panelEl, topEl, toastEl;

  function newState() {
    var games = {}; GAMES.forEach(function (g) { games[g[0]] = true; });
    return { phase: 'lobby', players: [], order: [], round: 0, cur: null, view: { k: 'lobby' }, msg: 'La partie va commencer',
      opts: { games: games, cheat: false, guest: false, guestName: '', guestColor: GUEST_COLORS[0], guestFace: GUEST_FACES[0] },
      claims: {}, prompts: {}, tester: false, winner: null };
  }
  function P(id) { for (var i = 0; i < G.players.length; i++) if (G.players[i].id === id) return G.players[i]; return null; }
  // tous les persos possibles (salle d'attente) ; lobbyPlayers = seulement ceux qui jouent ce soir
  function rosterAll() {
    var l = ROSTER.map(function (r) { return { id: r[0], n: r[0], c: r[1] }; });
    if (G.opts.guest) l.push({ id: 'guest', n: G.opts.guestName || 'Invité', c: G.opts.guestColor, f: G.opts.guestFace, guest: true });
    return l;
  }
  function lobbyPlayers() { var off = G.opts.off || {}; return rosterAll().filter(function (p) { return !off[p.id]; }); }
  function players() { return G.phase === 'lobby' ? lobbyPlayers() : G.players; }

  async function startTV() {
    G = newState();
    window.__paka = function () { return G; }; // aide aux tests
    app.innerHTML = '<div id="tv"><div id="stage"></div><div id="ov"></div><div id="top"></div><div id="hud"></div><div id="panel"></div><div id="toasts"></div><button id="pz" class="pzb" title="Pause">⏸</button><div id="pause"></div></div>';
    tvEl = document.getElementById('tv'); stageEl = document.getElementById('stage'); ovEl = document.getElementById('ov'); hudEl = document.getElementById('hud');
    panelEl = document.getElementById('panel'); topEl = document.getElementById('top'); toastEl = document.getElementById('toasts');
    fit(); window.addEventListener('resize', fit);
    ovEl.addEventListener('click', function (e) { if (e.target && e.target.id === 'again') restart(); });
    document.getElementById('pz').onclick = function () { setPause(!paused); };
    document.getElementById('pause').addEventListener('click', function (e) { var id = e.target && e.target.closest('button') && e.target.closest('button').id; if (id === 'pzGo') setPause(false); else if (id === 'pzMenu') backToMenu(); });
    window.addEventListener('keydown', function (e) { if ((e.key === 'Escape' || e.key === 'p') && G && G.phase === 'game') setPause(!paused); });
    ovEl.innerHTML = '<div class="center"><div class="h2">Chargement…</div></div>';
    try { await loadScript('js/sfx.js'); if (window.PakaSFX) window.PakaSFX.unlock(); } catch (e) {}
    music('menu', false, 0.8);
    loadScript('js/three.min.js').then(function () { return loadScript('js/board3d.js'); }).then(function () { return loadScript('js/minis3d.js'); }).then(function () { mount3d({ players: [] }); }).catch(function (e) { console.error(e); });
    setInterval(tick, 250);
    changed();
    room = await getRoom('tv');
    if (room && NET) room.onStatus = function () { changed(); };
    if (room) {
      roomOK = true;
      room.on('input', onInput);
      room.on('join', onJoin);
      room.on('leave', function (m) { releasePeer(m.peer); });
      if (room.onPeers) room.onPeers(function (ch) { (ch.left || []).forEach(function (p) { releasePeer(p.peer); }); if (ch.joined && ch.joined.length) broadcast(); });
      setInterval(broadcast, 2500);
      broadcast();
    }
    changed();
  }
  function fit() {
    var w = window.innerWidth, h = window.innerHeight, W = Math.min(w, h * 16 / 9), H = W * 9 / 16;
    tvEl.style.width = W + 'px'; tvEl.style.height = H + 'px'; tvEl.style.fontSize = (W / 80) + 'px';
  }

  /* ---------- son ---------- */
  var curMusic = null, loaded = {};
  function sfx(n, d, a) { try { if (window.PakaSFX) window.PakaSFX.play(n, d, a); } catch (e) {} }
  function needMusic(k) { if (!loaded[k]) loaded[k] = loadScript('music/' + k + '.js').catch(function () {}); return gate(loaded[k]); }
  function music(k, once, vol) { curMusic = k; needMusic(k).then(function () { if (curMusic === k && window.PakaSFX) window.PakaSFX.music(k, once, vol); }); }
  function stopMusic() { curMusic = null; if (window.PakaSFX) window.PakaSFX.stopMusic(); }
  function clip(k, vol) { needMusic(k).then(function () { if (window.PakaSFX && window.PakaSFX.clip) window.PakaSFX.clip(k, vol); }); }
  var quatreT = 0;
  function tourMusic() { if (Date.now() < quatreT) return; if (curMusic !== 'tour') music('tour', false, 0.35); }
  // quelqu'un fait 4 aux dés : le son passe 7 s, puis la musique du plateau reprend
  function quatre() {
    if (curMusic === 'quatre') stopMusic(); // deux 4 d'affilée : le son repart du début
    quatreT = Date.now() + 7000; music('quatre', true, 1);
    setTimeout(function () { if ((curMusic === 'quatre' || !curMusic) && G.phase === 'game' && Date.now() >= quatreT) { curMusic = null; tourMusic(); } }, 7100);
  }

  /* ---------- 3D ---------- */
  var board = null;
  function faces() { var f = {}; ROSTER.forEach(function (r) { f[r[0]] = 'mii/' + r[0].toLowerCase() + '.svg'; }); return f; }
  function bp(p, cell) { return { name: p.n, color: p.c, cell: cell == null ? p.pos : cell }; }
  function mount3d(opts) {
    if (!window.PakaBoard) return;
    if (board) { try { board.dispose(); } catch (e) {} board = null; }
    stageEl.innerHTML = ''; var cv = document.createElement('canvas'); cv.width = 1280; cv.height = 720; stageEl.appendChild(cv);
    opts.width = 1280; opts.height = 720; opts.faces = opts.faces || faces();
    try { board = opts.mode === 'schlass' ? window.PakaBoard.mountSchlass(cv, opts) : opts.mode === 'kart' ? window.PakaBoard.mountKart(cv, opts) : opts.mode === 'mini' ? (window.PakaBoard.mountMini ? window.PakaBoard.mountMini(cv, opts) : null) : window.PakaBoard.mount(cv, opts); } catch (e) { console.error(e); }
  }
  function showBoard(cur) { mount3d({ players: G.players.map(function (p) { return bp(p); }), current: cur ? cur.n : null }); }
  /* scène 3D d'un mini-jeu : elle suit G.view à chaque rendu */
  function mini3d(kind) { var pl = G.players.map(function (p) { return { id: p.id, name: p.n, color: p.c }; }); if (kind === 'schlass') mount3d({ mode: 'schlass', live: true, players: pl, onEvent: schlassSfx }); else mount3d({ mode: 'mini', kind: kind, players: pl, onEvent: kind === 'cri' || kind === 'galop' ? function (n) { sfx(n); } : undefined }); }
  function schlassSfx(n) { if (n === 'pee') sfx('splash'); else if (n === 'laugh') sfx('event'); else if (n === 'angry') sfx('shout'); else if (n === 'run') sfx('whoosh'); else if (n.indexOf('poof') === 0) sfx('whoosh'); else if (n.indexOf('stab') === 0) clip('stab', 1); else if (n === 'win') sfx('fanfare'); }
  function clear3d() { if (board) { try { board.dispose(); } catch (e) {} board = null; } stageEl.innerHTML = ''; }

  /* ---------- diffusion vers les téléphones ---------- */
  function changed() { if (!dirty) { dirty = true; requestAnimationFrame(function () { dirty = false; render(); broadcast(); }); } }
  function broadcast() {
    if (!room || !roomOK) return;
    var pq = [], pr = {};
    Object.keys(G.prompts).forEach(function (id) { if (id === '_tv') return; var s = G.prompts[id], i = pq.indexOf(s); if (i < 0) { pq.push(s); i = pq.length - 1; } pr[id] = i; });
    var pl = players().map(function (p) { return [p.id, p.n, p.c, p.cans || 0, p.packs || 0, p.pos || 0, p.f || '']; });
    var st = { s: ++sSeq, ph: G.phase, m: G.msg, r: G.round, cur: G.cur, pl: pl, cl: G.claims, pq: pq, pr: pr, gu: G.opts.guest ? 1 : 0 };
    if (JSON.stringify(st).length > 3900) st.m = '';
    room.emit('state', st).catch(function (e) { if (e && e.code === 'not_permitted') { roomOK = false; toast('Seul un éditeur de l\'artefact peut piloter les manettes : tout se joue sur la TV.', 'moins'); } });
  }
  function releasePeer(peer) { var ch = false; Object.keys(G.claims).forEach(function (k) { if (G.claims[k] === peer) { delete G.claims[k]; ch = true; } }); if (ch) changed(); }
  function onJoin(m) {
    var d = m.data || {}, id = String(d.p || '');
    if (!players().some(function (p) { return p.id === id; })) return;
    if (G.claims[id] && G.claims[id] !== m.peer) return;
    releasePeer(m.peer);
    G.claims[id] = m.peer;
    if (id === 'guest' && G.phase === 'lobby') {
      if (d.name) G.opts.guestName = String(d.name).replace(/[<>]/g, '').slice(0, 14);
      if (GUEST_COLORS.indexOf(d.color) >= 0) G.opts.guestColor = d.color;
      if (GUEST_FACES.indexOf(d.face) >= 0) G.opts.guestFace = d.face;
    }
    changed();
  }
  function onInput(m) {
    var d = m.data || {}, id = String(d.p || '');
    if (G.claims[id] !== m.peer) return;
    if (d.v && typeof d.v === 'object' && d.v.jx != null) { boatInput(id, d.v); return; }
    answer(id, d.k, clean(d.v));
  }
  function clean(v) {
    if (typeof v === 'number' && isFinite(v)) return v;
    if (typeof v === 'string') return v.slice(0, 200);
    if (v && typeof v === 'object') return { ms: +v.ms || 999999, err: +v.err || 0 };
    return null;
  }

  /* ---------- demandes aux joueurs (téléphone ou panneau TV) ---------- */
  function ask(id, spec) {
    if (!spec.k) spec.k = ++kSeq;
    G.prompts[id] = spec; changed();
    return new Promise(function (res) { pend[id + ':' + spec.k] = res; });
  }
  function answer(id, k, v) {
    var key = id + ':' + k, res = pend[key]; if (!res) return;
    delete pend[key]; if (G.prompts[id] && G.prompts[id].k === k) delete G.prompts[id];
    changed(); res(v);
  }
  function cancel(id) { var s = G.prompts[id]; if (s) answer(id, s.k, undefined); }
  function askT(id, spec, ms, def) {
    var p = ask(id, spec), t = wait(ms, function () { answer(id, spec.k, typeof def === 'function' ? def() : def); });
    return p.then(function (v) { t.dead = true; return v; });
  }
  // même question à plusieurs joueurs en même temps ; onEach est appelé à chaque réponse
  function askAll(ids, spec, ms, def, onEach) {
    spec.k = ++kSeq;
    return Promise.all(ids.map(function (id) {
      return askT(id, spec, ms, function () { return typeof def === 'function' ? def(id) : def; }).then(function (v) { if (onEach) onEach(id, v); return v; });
    }));
  }
  // le premier qui répond décide (TV comprise)
  function askAny(ids, spec) {
    spec.k = ++kSeq;
    return new Promise(function (res) {
      var done = false;
      ids.forEach(function (id) { ask(id, spec).then(function (v) { if (done || v === undefined) return; done = true; ids.forEach(function (o) { if (o !== id) cancel(o); }); res({ by: id, v: v }); }); });
    });
  }

  /* ---------- canettes, effets, toasts ---------- */
  function toast(txt, cls) {
    var t = el('<div class="toast ' + (cls || '') + '">' + txt + '</div>'); toastEl.appendChild(t);
    setTimeout(function () { t.remove(); }, 4200);
  }
  function addCans(p, d, why, pay, quiet) {
    if (!d) return;
    if (d < 0) d = -Math.min(p.cans, -d);
    p.cans += d; changed();
    // un achat (boisson, pack) : pas de bruit de perte, pas de gorgée à boire
    if (pay && d < 0) { toast(av(p) + ' <b>' + esc(p.n) + ' ' + d + ' 🥫</b>' + (why ? ' · ' + esc(why) : ''), 'plus'); return; }
    if (d > 0) { sfx('plus'); toast(av(p) + ' <b>' + esc(p.n) + ' +' + d + ' 🥫</b>' + (why ? ' · ' + esc(why) : '') + '<br><span class="muted">→ distribue ' + d + ' gorgée' + (d > 1 ? 's' : '') + '</span>', 'plus'); }
    else if (d < 0) { if (!quiet) sfx('perte'); toast(av(p) + ' <b>' + esc(p.n) + ' ' + d + ' 🥫</b>' + (why ? ' · ' + esc(why) : '') + '<br><span class="muted">→ boit ' + (-d) + ' gorgée' + (d < -1 ? 's' : '') + '</span>', 'moins'); }
  }
  function steal(from, to, n, why) { n = Math.min(n, from.cans); if (n <= 0) return 0; addCans(from, -n, why); addCans(to, n, why); return n; }

  /* ---------- rendu TV ---------- */
  function render() {
    if (!G) return;
    var V = VIEWS[G.view.k] || VIEWS.none;
    ovEl.innerHTML = V(G.view);
    if (board && board.sync && MINI_K[G.view.k]) { try { board.sync(G.view); } catch (e) { console.error(e); } }
    if (G.view.k === 'lobby') bindLobby();
    if (G.view.k === 'mystmenu') bindMystMenu();
    if (G.view.k === 'rules') { var rg = ovEl.querySelector('#rgo'); if (rg) rg.onclick = function () { if (rulesGo) rulesGo(); }; }
    // barre du haut
    topEl.innerHTML = G.phase === 'game' && !G.quick ? '<span class="pill">Tour ' + G.round + ' / ' + MAXR + '</span>' + (G.round === HAPPY ? '<span class="pill" style="color:#FFD36B">🍻 Happy hour · boissons −50 %</span>' : '') + (G.round === MAXR ? '<span class="pill" style="color:#FF4D5E">Dernier tour !</span>' : '') +
      '<span class="pill" style="color:#3EE6E0">' + (roomOK ? '📱 manettes actives' : '📺 tout sur la TV') + '</span>' : '';
    // joueurs
    hudEl.innerHTML = G.phase === 'game' && !(G.view && G.view.k === 'reveal') ? G.players.map(function (p) {
      return '<div class="chip' + (G.cur === p.id ? ' on' : '') + '">' + av(p) + '<span><b>' + esc(p.n) + '</b><br>🥫 ' + p.cans + ' · 📦 ' + p.packs + '/' + PACKS + ' · case ' + p.pos + '</span>' + (G.claims[p.id] ? ' 📱' : '') + '</div>';
    }).join('') : '';
    renderPanel();
    var pz = document.getElementById('pz'), pe = document.getElementById('pause');
    if (pz) { pz.style.display = G.phase === 'game' ? '' : 'none'; pz.textContent = paused ? '▶' : '⏸'; }
    if (pe) {
      var want = paused && G.phase === 'game' ? 1 : 0;
      if (pe.getAttribute('data-on') !== String(want)) {
        pe.setAttribute('data-on', want);
        pe.innerHTML = want ? '<div class="center dim"><div class="card" style="text-align:center"><div class="h1">Pause</div><div class="sub">Les chronos sont arrêtés.</div>' +
          '<div style="display:flex;flex-direction:column;gap:.7em;margin-top:1.2em"><button class="big act" id="pzGo">▶ Reprendre</button><button class="btn act" id="pzMenu" style="font-size:1.1em">🏠 Retour au menu</button></div>' +
          '<div class="sub muted" style="margin-top:.8em;font-size:.85em">Retour au menu : la partie en cours est perdue.</div></div></div>' : '';
      }
    }
  }
  function tick() {
    if (paused) return;
    var now = Date.now();
    document.querySelectorAll('.tmr[data-u]').forEach(function (e) { e.textContent = Math.max(0, Math.ceil((+e.getAttribute('data-u') - now) / 1000)) + ' s'; });
  }
  // panneau des choix pour ceux qui n'ont pas de téléphone (+ l'arbitre TV)
  var panelBuilt = {};
  function renderPanel() {
    var ids = Object.keys(G.prompts).filter(function (id) { return id === '_tv' || !G.claims[id]; });
    ['cook', 'ticket'].forEach(function (tt) { var one = ids.filter(function (id) { return G.prompts[id].t === tt; }); if (one.length > 1) ids = ids.filter(function (id) { return G.prompts[id].t !== tt || id === one[0]; }); });
    var sig = ids.map(function (id) { return id + ':' + G.prompts[id].k; }).join('|');
    if (sig === panelSig) return; panelSig = sig;
    tvEl.classList.toggle('haspanel', ids.length > 0);
    var keep = {}; ids.forEach(function (id) { var k = id + ':' + G.prompts[id].k; keep[k] = panelBuilt[k]; });
    Object.keys(panelBuilt).forEach(function (k) { if (!keep[k] && panelBuilt[k].destroy) panelBuilt[k].destroy(); });
    panelBuilt = {}; panelEl.innerHTML = '';
    ids.forEach(function (id) {
      var key = id + ':' + G.prompts[id].k, node = keep[key];
      if (!node) {
        var p = id === '_tv' ? null : P(id) || lobbyPlayers().filter(function (q) { return q.id === id; })[0];
        node = el('<div class="pcard"><div class="who">' + (p ? av(p) + esc(p.n) : '📺 Le groupe décide') + (p ? ' <small>sur la TV</small>' : '') + '</div></div>');
        node.appendChild(buildPrompt(G.prompts[id], function (v) { answer(id, G.prompts[id] && G.prompts[id].k, v); }, true));
      }
      panelBuilt[key] = node; panelEl.appendChild(node);
    });
  }

  /* ---------- vues TV ---------- */
  function fullCard(inner, dim) { return '<div class="center' + (dim === false ? '' : ' dim') + '"><div class="card">' + inner + '</div></div>'; }
  var VIEWS = {
    none: function () { return ''; },
    board: function (v) {
      var p = P(v.who); if (!p) return '';
      return '<div style="position:absolute;left:50%;top:1em;transform:translateX(-50%);display:flex;align-items:center;gap:.6em" class="pill">' + av(p) + ' Au tour de ' + esc(p.n) + (v.note ? ' · ' + esc(v.note) : '') + '</div>';
    },
    card: function (v) {
      var p = v.who ? P(v.who) : null;
      return fullCard((p ? '<div style="display:flex;justify-content:center;margin-bottom:.4em;font-size:2em">' + av(p) + '</div>' : '') +
        (v.icon ? '<div style="font-size:4em">' + v.icon + '</div>' : '') +
        '<div class="h1" style="color:' + (v.color || '#FFD36B') + '">' + esc(v.title) + '</div>' + (v.sub ? '<div class="sub" style="margin-top:.4em">' + v.sub + '</div>' : ''), v.dim);
    },
    dice: function (v) {
      var p = P(v.who);
      return fullCard('<div class="sub">' + esc(p ? p.n : '') + (v.note ? ' · ' + esc(v.note) : '') + '</div><div class="dice" style="margin:.5em 0">' +
        v.vals.map(function (n) { return '<div class="die' + (n === 3 ? ' three' : '') + '">' + n + '</div>'; }).join('') + '</div>' +
        (v.vals.length > 1 ? '<div class="h2">= ' + v.vals.reduce(function (a, b) { return a + b; }, 0) + '</div>' : ''), false);
    },
    roulette: function (v) {
      return fullCard('<div class="h2" style="margin-bottom:.6em">' + esc(v.title) + '</div><div class="wheel">' + v.items.map(function (it, i) { return '<div class="' + (i === v.on ? 'on' : '') + '">' + esc(it) + '</div>'; }).join('') + '</div>');
    },
    order: function (v) {
      return fullCard('<div class="h2">Qui commence ?</div><div class="sub">Chacun lance son dé</div><div class="rowc" style="margin-top:1em">' + G.players.map(function (p) {
        var r = v.rolls[p.id]; return '<div style="display:flex;flex-direction:column;align-items:center;gap:.3em">' + av(p) + '<b>' + esc(p.n) + '</b><div class="die" style="font-size:1.2em;' + (r ? '' : 'opacity:.25') + '">' + (r || '?') + '</div></div>';
      }).join('') + '</div>' + (v.done ? '<div class="sub" style="margin-top:1em">Ordre : ' + G.order.map(function (id) { return esc(P(id).n); }).join(' → ') + '</div>' : ''));
    },
    defi: function (v) {
      var p = P(v.who);
      return fullCard('<div class="pill" style="display:inline-block;color:#FF9F43;margin-bottom:.6em">Défi IRL · à faire en vrai</div><div class="rowc">' + av(p) + '<b class="h2">' + esc(p.n) + '</b></div>' +
        '<div class="h1" style="color:#FF9F43;margin:.3em 0">' + esc(v.title) + '</div>' + v.lines.map(function (l, i) { return '<div class="sub">' + (i + 1) + '. ' + esc(l) + '</div>'; }).join('') +
        (v.url ? (function () { var qr = ''; try { var q = window.qrcode(0, 'M'); q.addData(v.url); q.make(); qr = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); } catch (e) {} return '<div style="margin:.8em auto 0;display:flex;flex-direction:column;align-items:center;gap:.4em">' + (qr ? '<div style="width:9em;height:9em;background:#fff;border-radius:12px;padding:.3em">' + qr + '</div>' : '') + '<div class="sub" style="color:#3EE6E0;font-size:.95em">' + esc(v.url.replace('https://www.', '')) + '</div></div>'; })() : '') +
        (v.until ? '<div class="h2" style="margin-top:.6em;color:#FFD36B">⏱' + timer(v).replace(' · ', ' ') + '</div>' : '') +
        (v.voted ? '<div class="sub" style="margin-top:.8em;color:#3EE6E0">' + v.voted.length + ' / ' + v.n + ' ont noté sur leur téléphone</div>' : '<div class="sub muted" style="margin-top:.8em">Le groupe valide · raté = ' + (v.culsec ? '<b style="color:#FFD36B">cul sec 🍺</b>' : '−3 canettes') + '</div>'));
    },
    shop: function (v) {
      var p = P(v.who);
      return '<div style="position:absolute;left:1.5em;top:4em;width:26em" class="card"><div class="h2" style="color:#9BE36B">' + esc(v.name) + '</div><div class="sub">1 pack = <b>' + v.price + ' canettes</b></div>' +
        '<div class="sub" style="margin-top:.4em">' + esc(p.n) + ' a ' + p.cans + ' 🥫 et ' + p.packs + ' / ' + PACKS + ' 📦</div>' + (v.res ? '<div class="h2" style="margin-top:.4em;color:' + (v.res === 'buy' ? '#7BE36B' : '#A8ABC4') + '">' + (v.res === 'buy' ? '+1 pack !' : 'Il passe') + '</div>' : '') + '</div>';
    },
    eden: function (v) {
      var p = P(v.who);
      return fullCard('<div style="font-size:5em">🍑</div><div class="h1" style="color:#FF4D5E;font-size:5em">3 QUEUES !</div><div class="sub">Eden débarque · ' + esc(p.n) + ' −' + (3 * v.n) + ' canettes</div>');
    },
    results: function (v) {
      return fullCard('<div class="h2" style="margin-bottom:.6em">' + esc(v.title) + '</div><div class="grid" style="text-align:left">' + v.rows.map(function (r, i) {
        var p = P(r[0]); return '<div style="display:flex;align-items:center;gap:.7em;font-size:1.2em"><b class="bun" style="width:1.6em;color:' + (i === 0 ? '#FFD36B' : '#8A8DA8') + '">' + (i + 1) + '</b>' + av(p) + '<b style="min-width:7em">' + esc(p.n) + '</b><span class="muted">' + esc(r[1]) + '</span>' + (r[2] ? '<b style="margin-left:auto;color:#7BE36B">' + esc(r[2]) + '</b>' : '') + '</div>';
      }).join('') + '</div>');
    },
    reveal: function (v) {
      var row = function (id) { var q = P(id), place = v.n - (v.shown.length - v.shown.indexOf(id)) + 1;
        return '<div style="display:flex;align-items:center;gap:.7em;font-size:' + (v.duel ? '.95em' : '1.15em') + ';padding:' + (v.duel ? '0' : '.2em') + ' .4em"><b class="bun" style="width:2em;color:#8A8DA8">' + place + 'e</b>' + av(q) + '<b style="min-width:7em">' + esc(q.n) + '</b><span class="muted">' + rankStats(q) + '</span></div>'; };
      var duel = v.duel ? '<div style="display:flex;gap:2.5em;justify-content:center;margin:.6em 0 .9em">' + v.duel.map(function (id) { var q = P(id);
        return '<div style="text-align:center;font-size:1.6em">' + av(q) + '<div><b>' + esc(q.n) + '</b></div><div style="font-size:1.2em;color:#FFD36B">?</div></div>'; }).join('<div class="h1" style="align-self:center;color:#FF3E8A">VS</div>') + '</div>' : '';
      return fullCard('<div class="pill" style="display:inline-block">Classement final</div><div class="h1" style="color:#FFD36B">' + esc(v.title) + '</div>' +
        '<div class="h2" style="min-height:1.3em;color:' + (v.wait ? '#8A8DA8' : '#fff') + '">' + v.sub + '</div>' + duel +
        (v.shown.length ? '<div style="display:flex;flex-direction:column;gap:.15em;margin-top:.6em;text-align:left;max-width:34em;margin-left:auto;margin-right:auto">' + v.shown.map(row).join('') + '</div>' : ''));
    },
    ticket: function (v) {
      if (v.phase === 'scratch') return fullCard('<div style="font-size:3.5em;line-height:1">🃏</div><div class="h1" style="color:#FFD36B">Grattez !</div><div class="sub">Chacun gratte son ticket sur son téléphone' + (v.mult > 1 ? ' · gains ×2' : '') + ' · <b class="tmr" data-u="' + v.until + '">60 s</b></div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:.5em;justify-content:center;margin-top:.8em">' + ids().map(function (id) { var q = P(id), ok = v.done.indexOf(id) >= 0; return '<div class="chip' + (ok ? ' on' : '') + '">' + av(q) + esc(q.n) + (ok ? ' ✓' : ' …') + '</div>'; }).join('') + '</div>');
      var q = P(v.who), t = v.tk, card = function (c) { var red = /[♥♦]/.test(c); return '<span style="display:inline-block;background:#FFF;color:' + (red ? '#D8213B' : '#111') + ';border-radius:.25em;padding:.05em .3em;margin:0 .1em;font-weight:900">' + esc(c) + '</span>'; };
      var bank = v.shown >= 0 ? '<div style="font-size:1.6em">' + t.bc.map(card).join('') + ' <b style="color:#FFD36B">' + t.B + '</b></div>' : '<div style="font-size:1.6em;color:#8A8DA8">? ?</div>';
      var hands = t.hands.map(function (h, i) { var on = v.shown > i, col = !on ? '#2A2D48' : h.pack ? '#3EE6E0' : h.win ? '#2ECC71' : h.near ? '#FF9F43' : '#3A2D3A';
        var tag = !on ? '' : h.pack ? '💎 JACKPOT : UN PACK !' : h.win ? (h.v === 21 ? '21 ! +' + h.g * 2 * v.mult + ' 🥫' : '+' + h.g * v.mult + ' 🥫') : h.near ? (h.v === t.B ? 'PRESQUE ! égalité' : 'PRESQUE !') : 'perdu';
        return '<div style="background:' + col + ';border-radius:.6em;padding:.5em .6em;min-width:9em;text-align:center"><div class="muted" style="font-size:.8em">Jeu ' + (i + 1) + '</div>' +
          (on ? '<div style="font-size:1.25em">' + h.c.map(card).join('') + ' <b>' + h.v + '</b></div>' : '<div style="font-size:1.25em;color:#8A8DA8">? ?</div>') +
          '<div style="font-weight:900;min-height:1.3em">' + tag + '</div><div class="muted" style="font-size:.8em">' + (h.pack ? '💎' : '🥫 ' + h.g * v.mult) + '</div></div>'; }).join('');
      return fullCard('<div class="pill" style="display:inline-block">Black Jack à gratter · ticket ' + (v.i + 1) + ' / ' + v.n + '</div><div style="display:flex;align-items:center;gap:.6em;justify-content:center;margin:.3em 0;font-size:1.4em">' + av(q) + '<b>' + esc(q.n) + '</b></div>' +
        '<div class="sub">BANQUE</div>' + bank + '<div style="display:flex;gap:.6em;justify-content:center;margin-top:.7em">' + hands + '</div>' +
        (v.total != null ? '<div class="h2" style="margin-top:.6em;color:' + (v.jack ? '#3EE6E0' : v.total ? '#7BE36B' : '#FF4D5E') + '">' + (v.jack ? '💎 UN PACK' + (v.total ? ' + ' + v.total + ' 🥫' : '') : v.total ? '+' + v.total + ' 🥫' : 'Rien… 🍺') + '</div>' : ''));
    },
    end: function (v) {
      if (!v.win) return fullCard('<div style="font-size:4em">🌅</div><div class="h1" style="color:#FF4D5E">Tout le monde perd</div><div class="sub">Personne n\'a joué.</div>' + (v.btn ? '<div style="margin-top:1em"><button class="btn y act" id="again">Rejouer</button></div>' : ''));
      var p = P(v.win);
      return '<div style="position:absolute;left:50%;top:1.2em;transform:translateX(-50%);text-align:center"><div class="pill" style="display:inline-block">' + (v.pts ? 'Personne chez Dybala · victoire au classement' : 'Fin du Pakathon') + '</div><div class="h1" style="color:#FFD36B;text-shadow:0 0 30px #FFD36B">' + esc(p.n).toUpperCase() + ' GAGNE !</div></div>' +
        '<div style="position:absolute;left:0;right:0;bottom:1em;display:flex;gap:.5em;justify-content:center;flex-wrap:wrap">' + v.rank.map(function (id, i) { var q = P(id); return '<div class="chip' + (i === 0 ? ' on' : '') + '"><b>' + (i + 1) + '</b>' + av(q) + esc(q.n) + ' · 📦 ' + q.packs + ' · 🏆 ' + (q.mw || 0) + ' · 🥫 ' + q.cans + '</div>'; }).join('') +
        (v.btn ? '<button class="btn y act" id="again">Rejouer</button>' : '') + '</div>';
    },
    rules: function (v) {
      var R = v.R, gain = R[2] || '1er +5 🥫 · 2e +3 · 3e +1 (ex aequo = même gain)';
      return fullCard('<div style="font-size:4em;line-height:1">' + R[0] + '</div><div class="h1" style="color:#FFD36B;font-size:3.2em">' + esc(v.g[1]) + '</div>' +
        '<div style="text-align:left;margin:.8em auto;max-width:34em;display:flex;flex-direction:column;gap:.45em">' + R[1].map(function (t, i) { return '<div class="sub" style="font-size:1.2em"><b style="color:#FF3E8A">' + (i + 1) + '.</b> ' + esc(t) + '</div>'; }).join('') + '</div>' +
        '<div class="sub" style="color:#7BE36B">' + esc(gain) + '</div>' +
        (v.go ? '<div class="h2" style="margin-top:.6em;color:#FF3E8A">C\'est parti !</div>' :
          '<div class="rowc" style="margin-top:.8em;gap:.6em">' + G.players.filter(function (p) { return G.claims[p.id]; }).map(function (p) { return '<span style="opacity:' + (v.ready.indexOf(p.id) >= 0 ? 1 : .3) + '">' + av(p) + '</span>'; }).join('') + '</div>' +
          '<div style="margin-top:.8em"><button class="btn act" id="rgo">▶ On y va' + timer(v) + '</button></div>'));
    },
    lobby: function () { return lobbyHTML(); },
    mystmenu: function () { return mystMenuHTML(); }
  };
  ['dingo', 'schlass', 'quiz', 'unpop', 'cri', 'cook', 'pronos', 'piscine', 'galop'].forEach(function (k) { VIEWS[k] = function (v) { return MG_VIEWS[k](v); }; });
  VIEWS.duo = function (v) { return hud('<span style="color:' + (v.color || '#FFD36B') + '">' + v.title + '</span>', '', v.sub ? hudBottom('<div class="sub sh">' + v.sub + '</div>') : ''); };

  /* ---------- salle d'attente ---------- */
  /* code de la partie + QR code (version site) */
  function netBox() {
    if (!NET || !room) return '';
    var url = location.origin + location.pathname + '#' + room.code, qr = '';
    try { var q = window.qrcode(0, 'M'); q.addData(url); q.make(); qr = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); } catch (e) {}
    var st = room.status === 'ok' ? '' : '<div class="sub" style="color:#FF9F43">' + (room.status === 'hors ligne' ? 'Pas de connexion internet : les téléphones ne peuvent pas rejoindre' : 'Connexion au serveur…') + '</div>';
    return '<div style="display:flex;gap:1em;align-items:center;margin:.3em 0"><div class="qr" style="width:6.2em;height:6.2em;background:#fff;border-radius:.5em;padding:.3em">' + qr + '</div>' +
      '<div><div class="sub">Code de la partie</div><div class="bun" style="font-size:3.2em;letter-spacing:.12em;color:#FFD36B;line-height:1">' + esc(room.code) + '</div>' + st + '</div></div>';
  }
  function lobbyHTML() {
    var l = lobbyPlayers(), o = G.opts;
    return '<div class="lobby"><div style="display:flex;flex-direction:column;gap:1em">' +
      '<div><div class="h1" style="color:#FF3E8A;text-shadow:0 0 20px #FF3E8A">PAKATHON</div><div class="sub">' + (NET && room ? 'Scannez le QR code, ou tapez le code sur le site, puis choisissez votre perso.' : roomOK ? 'Ouvrez ce lien sur vos téléphones et touchez <b>« Ma manette »</b>, puis votre perso.' : 'Mode TV : tout se joue ici, les choix s\'affichent à droite.') + '</div></div>' +
      '<div class="slots">' + rosterAll().map(function (p) { var c = !!G.claims[p.id], off = !!(G.opts.off || {})[p.id]; return '<div class="slot act' + (c ? ' ph' : '') + (off ? ' off' : '') + '" data-pl="' + esc(p.id) + '" title="Toucher pour ajouter ou retirer">' + av(p) + '<b>' + esc(p.n) + '</b><span class="muted" style="font-size:.85em">' + (off ? '✖ absent' : c ? '📱 connecté' : '📺 sur la TV') + '</span></div>'; }).join('') + '</div>' +
      '<div class="muted" style="font-size:.85em;margin-top:-.4em">Touchez un perso pour le retirer de la partie (absent ce soir) · ' + l.length + ' joueurs</div>' +
      '<div class="sub muted" style="font-size:1em">But : 3 packs pris dans les épiceries sur la route, puis arriver chez Dybala. Après 12 tours, si personne n\'y est arrivé : le plus de packs gagne (égalité : le plus de mini-jeux gagnés, puis le plus de canettes).' + (window.PAKA_V ? ' <span style="opacity:.5">· version ' + window.PAKA_V.replace(/^(..)(..)(..)(..)$/, '$2/$1 $3h$4') + '</span>' : '') + '</div>' +
      '<div style="display:flex;gap:.6em;flex-wrap:wrap;align-items:center"><button class="big act" id="go" style="font-size:1.6em">▶ Lancer la partie</button><button class="btn act" id="mm" style="font-size:1.15em">❔ Cases mystère</button></div></div>' +
      '<div style="display:flex;flex-direction:column;gap:.7em;overflow:auto">' + netBox() +
      '<div class="h2" style="font-size:1.3em">Mini-jeux de la roulette</div><div class="muted" style="font-size:.85em">▶ = partie rapide sur ce seul mini-jeu</div><div class="grid" style="grid-template-columns:1fr 1fr">' +
      GAMES.map(function (g) { return '<div style="display:flex;gap:.4em"><div class="tog act' + (o.games[g[0]] ? ' on' : '') + '" data-g="' + g[0] + '" style="flex:1"><span class="box"></span>' + esc(g[1]) + '</div><button class="btn c act" data-play="' + g[0] + '" title="Partie rapide : seulement ce mini-jeu">▶</button></div>'; }).join('') +
      '</div>' +
      '<div class="h2" style="font-size:1.3em;margin-top:.4em">Options</div>' +
      // triche retirée pour l'instant
      '<div class="tog act' + (o.guest ? ' on' : '') + '" id="tGuest"><span class="box"></span>8e joueur invité</div>' +
      (o.guest ? '<div class="rowc act" style="justify-content:flex-start"><input type="text" id="gName" maxlength="14" placeholder="Prénom de l\'invité" value="' + esc(o.guestName) + '" style="width:12em">' +
        GUEST_COLORS.map(function (c) { return '<button class="act" data-gc="' + c + '" style="width:1.8em;height:1.8em;border-radius:50%;background:' + c + ';border:3px solid ' + (c === o.guestColor ? '#fff' : 'transparent') + '"></button>'; }).join('') +
        GUEST_FACES.map(function (f) { return '<button class="act" data-gf="' + f + '" style="font-size:1.4em;background:none;opacity:' + (f === o.guestFace ? 1 : .4) + '">' + f + '</button>'; }).join('') + '</div>' : '') +
      '</div></div>';
  }
  function bindLobby() {
    var q = function (s) { return ovEl.querySelector(s); };
    q('#mm').onclick = function () { G.view = { k: 'mystmenu' }; changed(); };
    q('#go').onclick = function () { if (lobbyPlayers().length < 2) { toast('Il faut au moins 2 joueurs'); return; } startGame(); };
    ovEl.querySelectorAll('[data-pl]').forEach(function (e) {
      e.onclick = function () { var id = e.getAttribute('data-pl'), off = G.opts.off = G.opts.off || {};
        if (!off[id] && lobbyPlayers().length <= 2) { toast('Il faut au moins 2 joueurs'); return; }
        off[id] = !off[id]; if (off[id]) delete G.claims[id]; changed(); };
    });
    ovEl.querySelectorAll('[data-g]').forEach(function (e) {
      e.onclick = function () { var g = e.getAttribute('data-g'), on = Object.keys(G.opts.games).filter(function (k) { return G.opts.games[k]; }).length;
        if (G.opts.games[g] && on <= 2) { toast('Il faut garder au moins 2 mini-jeux'); return; } G.opts.games[g] = !G.opts.games[g]; changed(); };
    });
    ovEl.querySelectorAll('[data-play]').forEach(function (e) { e.onclick = function () { if (lobbyPlayers().length < 2) { toast('Il faut au moins 2 joueurs'); return; } quickGame(e.getAttribute('data-play')); }; });
    q('#tGuest').onclick = function () { G.opts.guest = !G.opts.guest; if (!G.opts.guest) delete G.claims.guest; changed(); };
    var gn = q('#gName'); if (gn) { gn.oninput = function () { G.opts.guestName = gn.value.replace(/[<>]/g, '').slice(0, 14); broadcastSoon(); }; gn.onblur = function () { changed(); }; }
    ovEl.querySelectorAll('[data-gc]').forEach(function (e) { e.onclick = function () { G.opts.guestColor = e.getAttribute('data-gc'); changed(); }; });
    ovEl.querySelectorAll('[data-gf]').forEach(function (e) { e.onclick = function () { G.opts.guestFace = e.getAttribute('data-gf'); changed(); }; });
  }
  var bsT = null; function broadcastSoon() { clearTimeout(bsT); bsT = setTimeout(broadcast, 300); }

  /* =====================================================================
     DÉROULÉ DE LA PARTIE
     ===================================================================== */
  async function startGame() {
    if (G.phase !== 'lobby') return;
    if (window.PakaSFX) window.PakaSFX.unlock();
    G.players = lobbyPlayers().map(function (p) { return Object.assign(p, { cans: START_CANS, packs: 0, pos: 0, mw: 0, moj: false, cheat: false }); });
    G.phase = 'game'; G.round = 0; G.view = { k: 'none' }; G.bag = []; G.onceDone = {}; G.lastMini = null;
    stopMusic(); needMusic('tour');
    try {
      await orderPhase();
      for (var r = 1; r <= MAXR && !G.winner; r++) {
        G.round = r; changed();
        if (r === HAPPY) { G.view = { k: 'card', icon: '🍻', title: 'Happy hour !', sub: 'Pendant ce tour, toutes les boissons du frigo sont à moitié prix.', color: '#FFD36B' }; changed(); sfx('event'); await sleep(3000); }
        if (r === MAXR) { G.view = { k: 'card', icon: '⏰', title: 'Dernier tour !', sub: 'Personne chez Dybala à la fin ? Le plus de packs gagne.<br>Égalité : le plus de mini-jeux gagnés, puis le plus de canettes.<br>Le mini-jeu de ce tour rapporte le DOUBLE de canettes.', color: '#FF4D5E' }; changed(); sfx('event'); await sleep(2600); }
        for (var i = 0; i < G.order.length && !G.winner; i++) await playTurn(P(G.order[i]));
        if (!G.winner) await miniGame();
      }
      await endGame();
    } catch (e) {
      console.error(e);
      G.view = { k: 'card', icon: '💥', title: 'Oups', sub: esc(e && e.message || e), color: '#FF4D5E' }; changed();
    }
  }

  // partie rapide : un seul mini-jeu, puis retour à la salle d'attente
  /* ---------- écran « Cases mystère » : voir chaque scénario, depuis la salle d'attente ---------- */
  var MYST_NAMES = { charles: 'Charles Traiteur', perruque: 'Mets une perruque', afida: 'Le taxi d\'Alicante', djschneck: 'DJ Schneck', tour: 'Ish ish', police: 'Contrôle de police',
    chienfou: 'Chien fou', top100: 'Top 100 PH', sanglier: 'Le serpent sanglier', youssef: 'Youssef', pona: 'Pona Nini', baby: 'Alexia',
    boubou: 'Le boubou magique', check: 'Check humide', tentatrices: 'Le bisou de Ruben', ronfle: 'Les bruits de bouche', traquenard: 'Tournage traquenard', pool: 'La pool party', pieds: 'Le dégustateur',
    cloche: 'La cloche', pfut: 'Subathon', banc: 'Le réveil à Barcelone' };
  var DUO_NAMES = ['💆 Le salon de massage', '💸 Le prêt éternel', '⚽ Pas de passe', '🌴 Juan-les-Pins', '🦆 Le 2v2', '🐇 Un lapin !', '🥊 Le combat des darons'];
  function mystMenuHTML() {
    var KIND = [['bonus', '🎁 Bonus', '#7BE36B'], ['defi', '🎯 Défi', '#FFD36B'], ['malus', '💀 Malus', '#FF4D5E']];
    var cards = ROSTER.map(function (r) { var d = MYST[r[0]] || {}, p = { id: r[0], n: r[0], c: r[1] };
      return '<div class="slot" style="align-items:stretch;text-align:left;gap:.45em"><div style="display:flex;align-items:center;gap:.6em">' + av(p) + '<b style="font-size:1.2em">' + esc(r[0]) + '</b></div>' +
        KIND.map(function (k) { var ev = d[k[0]]; return ev ? '<button class="btn act" data-mv="' + r[0] + '|' + ev + '" style="text-align:left"><span style="color:' + k[2] + '">' + k[1] + '</span> · ' + esc(MYST_NAMES[ev] || ev) + '</button>' : ''; }).join('') + '</div>'; }).join('');
    var duos = DUOS.map(function (d, i) { return '<button class="btn act" data-dv="' + i + '" style="text-align:left;font-size:.74em;padding:.22em .5em;line-height:1.15">' + esc(DUO_NAMES[i] || '') + ' <span class="muted">· ' + esc(d.a) + ' + ' + esc(d.b) + '</span></button>'; }).join('') +
      '<button class="btn act" data-ed="1" style="text-align:left;font-size:.74em;padding:.22em .5em;line-height:1.15">🍑 Eden · 3 queues <span class="muted">· 3 joueurs sur la même case</span></button>';
    return '<div class="lobby" style="grid-template-columns:1fr;overflow:auto;align-content:start">' +
      '<div style="display:flex;align-items:center;gap:1em"><button class="btn act" id="mmBack">← Retour</button><div class="h1" style="font-size:2.2em;color:#FFD36B">❔ Cases mystère</div><div class="muted">Touchez un scénario pour le voir. Rien ne compte : on revient ici après.</div></div>' +
      '<div class="grid" style="grid-template-columns:repeat(4,1fr);gap:.8em">' + cards +
      '<div class="slot" style="align-items:stretch;text-align:left;gap:.3em"><b style="font-size:1em">👥 Cases à deux (et à trois)</b>' + duos + '</div></div></div>';
  }
  function bindMystMenu() {
    var b = ovEl.querySelector('#mmBack'); if (b) b.onclick = function () { G.view = { k: 'lobby' }; changed(); };
    ovEl.querySelectorAll('[data-mv]').forEach(function (e) { e.onclick = function () { var v = e.getAttribute('data-mv').split('|'); previewMyst('m', v[0], v[1]); }; });
    ovEl.querySelectorAll('[data-dv]').forEach(function (e) { e.onclick = function () { previewMyst('d', +e.getAttribute('data-dv')); }; });
    ovEl.querySelectorAll('[data-ed]').forEach(function (e) { e.onclick = function () { previewMyst('e'); }; });
  }
  async function previewMyst(kind, a, ev) {
    if (G.phase !== 'lobby') return;
    if (window.PakaSFX) window.PakaSFX.unlock();
    G.players = rosterAll().filter(function (q) { return !q.guest; }).map(function (q) { return Object.assign(q, { cans: START_CANS, packs: 0, pos: 15, cheat: false }); });
    G.phase = 'game'; G.round = 1; G.quick = true; stopMusic(); clear3d();
    try {
      if (kind === 'm') await mystEvent(P(a), ev);
      else if (kind === 'd') { var d = DUOS[a]; await d.run(P(d.a), P(d.b)); await sleep(1500); }
      else { G.edenR = null; await edenCheck(G.players[0]); }
    } catch (e) { console.error(e); }
    restart(); G.view = { k: 'mystmenu' }; changed();
  }

  async function quickGame(g) {
    if (G.phase !== 'lobby') return;
    if (window.PakaSFX) window.PakaSFX.unlock();
    G.players = lobbyPlayers().map(function (p) { return Object.assign(p, { cans: START_CANS, packs: 0, pos: 0, mw: 0, moj: false, cheat: false }); });
    G.phase = 'game'; G.round = 1; G.quick = true; stopMusic(); clear3d();
    try { await runMini(GAMES.filter(function (x) { return x[0] === g; })[0]); } catch (e) { console.error(e); }
    restart();
  }

  async function orderPhase() {
    G.msg = 'Qui commence ? Lance ton dé'; G.view = { k: 'order', rolls: {} }; changed();
    var ids = G.players.map(function (p) { return p.id; });
    await askAll(ids, { t: 'choice', title: 'Qui commence ?', sub: 'Le plus gros score commence', opts: [['roll', '🎲 Lancer le dé', 0, 1]] }, 30000, 'roll', function (id) {
      G.view.rolls[id] = d6(); sfx('dice'); changed();
    });
    G.order = ids.slice().sort(function (a, b) { return (G.view.rolls[b] - G.view.rolls[a]) || (ids.indexOf(a) - ids.indexOf(b)); });
    G.view.done = true; changed(); sfx('fanfare');
    await sleep(3200);
  }

  async function playTurn(p) {
    G.cur = p.id; G.msg = 'Au tour de ' + p.n;
    showBoard(p); tourMusic();
    G.view = { k: 'board', who: p.id }; changed();
    await sleep(800);
    if (p.skip > 0) {
      p.skip--; G.view = { k: 'card', icon: '⛔', title: p.n + ' passe son tour', sub: 'Toujours bloqué par ' + esc(p.skipWhy || 'un truc') + '.', color: '#FF9F43' }; changed(); sfx('malus');
      await sleep(2800); return;
    }
    var o = [['roll', '🎲 Lancer le dé', 0, 1]];
    Object.keys(DRINKS).forEach(function (k) { var d = DRINKS[k]; var used = k === 'mojito' && p.moj; o.push([k, d[0] + ' · ' + d[1] + (k === 'mojito' ? (used ? ' (déjà pris)' : ' (1 par partie)') : ''), p.cans < price(k) || used ? 1 : 0, 0, '−' + price(k) + ' 🥫' + (price(k) < d[2] ? ' 🍻' : '')]); });
    if (G.opts.cheat && !p.cheat) o.push(['pipe', '🎲 Dé pipé · tu choisis ton chiffre (triche)', 0, 0, '1 fois']);
    var v = await askT(p.id, { t: 'choice', title: 'À toi !', sub: G.round === HAPPY ? '🍻 HAPPY HOUR : boissons à moitié prix ce tour !' : 'Lance ton dé, ou passe au frigo avant (une boisson par tour).', opts: o }, 90000, 'roll');
    var dice = [], note = '';
    if (v === 'pinte') { addCans(p, -price('pinte'), 'Double Pinte', true); dice = [d6(), d6()]; note = 'Double Pinte'; }
    else if (v === 'pastis') { addCans(p, -price('pastis'), 'Pastis', true); var n = await askT(p.id, numPick('Pastis : choisis ton chiffre'), 30000, d6); dice = [n]; note = 'Pastis'; }
    else if (v === 'mojito') {
      if (p.moj) { dice = [d6()]; } else { p.moj = true; addCans(p, -price('mojito'), 'Mojito', true);
      var others = G.players.filter(function (q) { return q.id !== p.id; });
      var t = await askT(p.id, { t: 'choice', title: 'Mojito : avec qui tu échanges ta place ?', opts: others.map(function (q) { return [q.id, q.n + ' · case ' + q.pos]; }) }, 30000, function () { return others[rnd(others.length)].id; });
      var tq = P(t); if (tq) { var x = p.pos; p.pos = tq.pos; tq.pos = x; sfx('whoosh'); toast('🍹 ' + esc(p.n) + ' et ' + esc(tq.n) + ' échangent leur place'); showBoard(p); changed(); await sleep(1500); }
      dice = [d6()]; note = 'Mojito'; }
    } else if (v === 'pipe') {
      p.cheat = true;
      var c = await askT(p.id, numPick('Dé pipé : choisis ton chiffre'), 30000, d6);
      G.view = { k: 'card', icon: '🎲', title: p.n + ' lance son dé…', sub: 'Quelqu\'un a vu quelque chose ? <b class="tmr" data-u="' + (Date.now() + 5000) + '">5 s</b>', dim: false }; changed();
      var watchers = ['_tv'].concat(G.players.filter(function (q) { return q.id !== p.id; }).map(function (q) { return q.id; }));
      var seen = await Promise.race([askAny(watchers, { t: 'choice', title: p.n + ' triche peut-être…', sub: 'Tu l\'as vu ?', opts: [['seen', '👀 Je l\'ai vu !', 0, 1]] }), sleep(5000).then(function () { return null; })]);
      watchers.forEach(cancel);
      if (seen) { var by = seen.by === '_tv' ? 'le groupe' : P(seen.by).n; G.view = { k: 'card', icon: '🚨', title: 'Grillé !', sub: esc(by) + ' l\'a vu · ' + esc(p.n) + ' −3 canettes', color: '#FF4D5E' }; changed(); addCans(p, -3, 'triche grillée'); await sleep(2200); dice = [d6()]; }
      else { dice = [c]; note = 'pas vu pas pris'; }
    } else dice = [d6()];
    dice = dice.map(Number); // un chiffre choisi au téléphone (Pastis) peut arriver sous forme de texte
    G.view = { k: 'dice', who: p.id, vals: dice, note: note }; changed(); sfx('dice');
    // un 4 : le dé reste affiché pendant les 7 s du son, puis le jeu reprend
    if (dice.indexOf(4) >= 0) { quatre(); await sleep(7000); } else await sleep(1900);
    await move(p, dice.reduce(function (a, b) { return a + b; }, 0));
    G.view = { k: 'board', who: p.id }; showBoard(p); tourMusic(); changed();
    await sleep(1400);
  }
  function numPick(title) { return { t: 'choice', title: title, opts: [1, 2, 3, 4, 5, 6].map(function (n) { return [n, String(n)]; }), cols: 3 }; }

  /* Eden : quand 3 joueurs (ou plus) se retrouvent sur la même case, une fois par tour au maximum */
  async function edenCheck(p) {
    var grp = G.players.filter(function (q) { return q.pos === p.pos; });
    if (p.pos <= 0 || p.pos >= END || grp.length < 3 || G.edenR === G.round) return;
    G.edenR = G.round;
    grp = [p].concat(grp.filter(function (q) { return q !== p; }));
    var names = grp.map(function (q) { return esc(q.n); }), list = names.slice(0, -1).join(', ') + ' et ' + names[names.length - 1];
    stopMusic(); var done, endP = new Promise(function (r) { done = guard(r); });
    G.view = { k: 'duo', title: '🍑 Eden · 3 queues', sub: '', color: '#FF4D5E' };
    mount3d({ mode: 'mini', kind: 'duo', duo: 'ed', players: grp.map(function (q) { return { id: q.id, name: q.n, color: q.c }; }), onEvent: function (e) { if (e === 'end') done(); else if (e !== 'ready') sfx(e); } });
    changed(); wait(30000, function () { done(); });
    sfx('dice'); await needMusic('eden');
    if (window.PakaSFX) window.PakaSFX.music('eden', true, 1.1);
    await endP; stopMusic();
    grp.forEach(function (q) { addCans(q, -3, 'Eden'); }); await sleep(1200);
    G.view = { k: 'board', who: p.id }; showBoard(p); changed();
    tourMusic();
  }

  /* ---------- déplacement ---------- */
  function street(p, from, k) {
    return new Promise(function (res) {
      res = guard(res);
      if (k <= 0 || !window.PakaBoard) { res(); return; }
      var done = false, fin = function () { if (!done) { done = true; setTimeout(res, 650); } };
      mount3d({ mode: 'street', current: p.n, from: from, steps: [k], players: G.players.map(function (q) { return bp(q, q.id === p.id ? from : q.pos); }),
        onHop: function () { sfx('hop'); }, onLand: function (t, last) { if (last) fin(); else sfx('tick'); } });
      setTimeout(fin, 1600 + k * 800);
    });
  }
  async function move(p, n) {
    G.view = { k: 'none' }; changed();
    var target = Math.min(END, p.pos + n);
    while (p.pos < target) {
      var stop = target; Object.keys(SHOPS).forEach(function (s) { s = +s; if (s > p.pos && s < stop) stop = s; });
      await street(p, p.pos, stop - p.pos); p.pos = stop; changed();
      if (SHOPS[stop]) await shopVisit(p, stop);
    }
    if (p.pos >= END) return arrive(p);
    await land(p);
  }
  async function shopVisit(p, cell) {
    var s = SHOPS[cell];
    if (s.k === 'luxe') mount3d({ mode: 'luxe', current: p.n, players: [bp(p, END)], onLuxe: function (e) { if (e === 'open') sfx('hatch'); else if (e === 'pack') { sfx('clink'); sfx('can', 0.2); } } });
    else mount3d({ mode: 'shop', shop: s.k, player: { name: p.n, color: p.c }, face: faceUrl(p), onEvent: function (e) { if (e === 'door') sfx('chime'); else if (e === 'fridge') sfx('fridge'); } });
    G.view = { k: 'shop', who: p.id, name: s.name, price: s.price }; changed();
    var v = 'pass';
    if (p.packs < PACKS && p.cans >= s.price) v = await askT(p.id, { t: 'choice', title: s.name, sub: '1 pack = ' + s.price + ' canettes. Tu as ' + p.cans + ' 🥫 et ' + p.packs + '/' + PACKS + ' 📦.', opts: [['buy', '📦 Acheter un pack', 0, 1, '−' + s.price + ' 🥫'], ['pass', 'Passer']] }, 45000, 'pass');
    else await sleep(1600);
    if (v === 'buy') { p.packs++; addCans(p, -s.price, 'pack acheté', true); sfx('clink'); sfx('coins', 0.2, 3); toast('📦 ' + esc(p.n) + ' a ' + p.packs + ' / ' + PACKS + ' packs', 'plus'); }
    G.view.res = v; changed(); await sleep(1800);
  }
  async function land(p) {
    var t = TYPES[p.pos];
    showBoard(p); G.view = { k: 'board', who: p.id }; changed();
    if (t === 'bleu') addCans(p, 2, 'case bleue');
    else if (t === 'rouge') addCans(p, -1, 'case rouge');
    else if (t === 'surprise') await mystery(p);
    await testerCheck(p);
    await edenCheck(p);
  }
  /* ---------- duos sur la même case (une fois par partie chacun) ---------- */
  var DUOS = [
    { a: 'Lancelot', b: 'Raphael', run: async function (L, R) {
      var h = duoScene('lr', L, R, '💆 Ils ont voulu tester quelque chose', 'Lancelot et Raphael sur la même case : direction le salon de massage. 10 cases en arrière pour les deux.', '#FF4D5E');
      needMusic('massage'); // l'audio (10 s) démarre quand ils entrent au salon
      await h.end; stopMusic(); await backFx([L, R], 10, 'Le salon de massage'); } },
    { a: 'Raphael', b: 'Yohan', run: async function (A, B) {
      var h = duoScene('ry', A, B, '💸 Le prêt éternel', 'Raphael et Yohan font un shi fu mi. Le perdant « prête » 3 canettes à l\'autre… et ne les reverra jamais.', '#FFD36B');
      await h.ready; var r = await chifoumi(A, B, 'Shi fu mi : qui prête ?', h);
      G.view.sub = esc(r[0].n) + ' promet de rembourser lundi. Il ne le fera jamais.'; changed();
      await h.end; steal(r[1], r[0], 3, 'prêt jamais remboursé'); } },
    { a: 'Yohan', b: 'Bilal', run: async function (A, B) {
      var h = duoScene('yb', A, B, '⚽ Pas de passe', 'Yohan fait des jongles, Bilal lui demande la balle… Yohan ne la passera jamais. Bloqués pendant un tour.', '#FF9F43');
      await h.end; block([A, B], 'les jongles de Yohan'); } },
    { a: 'Bilal', b: 'Ael', run: async function (A, B) {
      var h = duoScene('ba', A, B, '🌴 Juan-les-Pins', '', '#B98CFF');
      await h.end; addCans(A, -3, 'le taulard de Juan-les-Pins'); addCans(B, -3, 'le taulard de Juan-les-Pins'); } },
    { a: 'Ael', b: 'Oscar', run: async function (A, B) {
      needMusic('canard');
      var h = duoScene('ao', A, B, '🦆 Le 2v2', 'Emma (la meuf d\'Ael) et Elisa (la meuf d\'Oscar) les appellent au café : ils se transforment en canards pour y aller. 2v2, bloqués pendant un tour.', '#FF3E8A');
      await h.end; block([A, B], 'le 2v2 avec Emma et Elisa'); } },
    { a: 'Oscar', b: 'Julien', run: async function (A, B) {
      var h = duoScene('oj', A, B, '🐇 Un lapin !', 'Un lapin passe à côté d\'Oscar et Julien. Ils le poursuivent : 6 cases en arrière pour les deux.', '#7BE36B');
      await h.end; await backFx([A, B], 6, 'Le lapin les a emmenés loin'); } },
    { a: 'Julien', b: 'Lancelot', run: async function (A, B) {
      var h = duoScene('jl', A, B, '🥊 Le combat des darons', '', '#4DA3FF');
      await h.ready; var r = await chifoumi(A, B, 'Shi fu mi : quel daron gagne le combat ?', h, ['Philippe', 'Marc']);
      G.view.sub = (r[0] === A ? 'Philippe' : 'Marc') + ' gagne le combat : ' + esc(r[0].n) + ' prend 1 canette à ' + esc(r[1].n) + '.'; changed();
      await h.end; steal(r[1], r[0], 1, 'combat des darons'); } }
  ];
  /* scène 3D d'un duo : ready = place au shi fu mi, end = animation finie */
  function duoScene(code, A, B, title, sub, color) {
    var h = {}, r1, r2;
    h.ready = new Promise(function (r) { r1 = guard(r); }); h.end = new Promise(function (r) { r2 = guard(r); });
    G.view = { k: 'duo', title: title, sub: '', color: color }; // pas de texte en bas : on ne spoile pas la scène
    mount3d({ mode: 'mini', kind: 'duo', duo: code, players: [{ id: A.id, name: A.n, color: A.c }, { id: B.id, name: B.n, color: B.c }], onEvent: function (n) { if (n === 'ready') r1(); else if (n === 'end') r2(); else if (n === 'massage') music('massage', true, 1); else if (n === 'canard') music('canard', true, 1); else sfx(n); } });
    changed(); wait(14000, function () { r1(); }); wait(40000, function () { r2(); });
    return h;
  }
  function block(list, why) { list.forEach(function (q) { q.skip = 1; q.skipWhy = why; }); sfx('malus'); }
  var BEATS = { p: 'c', f: 'p', c: 'f' }, SFM = { p: '✊ Pierre', f: '✋ Feuille', c: '✌️ Ciseaux' };
  async function chifoumi(A, B, title, h, names) {
    var nA = names ? names[0] : A.n, nB = names ? names[1] : B.n;
    for (var round = 0; round < 3; round++) {
      var ch = {};
      G.view.sfm = null; G.view.sub = esc(A.n) + ' contre ' + esc(B.n) + (names ? ' (pour ' + nA + ' et ' + nB + ')' : '') + (round ? ' · égalité, on rejoue !' : '') + '<br>Choisissez en secret sur vos téléphones'; changed();
      await askAll([A.id, B.id], { t: 'choice', title: title, sub: 'Pierre, feuille ou ciseaux ?', opts: [['p', SFM.p], ['f', SFM.f], ['c', SFM.c]], cols: 3 }, 20000, function () { return 'pfc'[rnd(3)]; }, function (id, v) { ch[id] = BEATS[v] ? v : 'pfc'[rnd(3)]; });
      ['p', 'f', 'c'].indexOf(ch[A.id]) < 0 && (ch[A.id] = 'pfc'[rnd(3)]); ['p', 'f', 'c'].indexOf(ch[B.id]) < 0 && (ch[B.id] = 'pfc'[rnd(3)]);
      var last = round === 2 && ch[A.id] === ch[B.id];
      if (last) ch[B.id] = BEATS[ch[A.id]] ? (rnd(2) ? BEATS[ch[A.id]] : BEATS[BEATS[ch[A.id]]]) : ch[B.id];
      G.view.sfm = { a: ch[A.id], b: ch[B.id], r: round + '-' + Date.now() };
      G.view.sub = esc(A.n) + ' : ' + SFM[ch[A.id]] + ' · ' + esc(B.n) + ' : ' + SFM[ch[B.id]]; changed();
      if (ch[A.id] !== ch[B.id]) return BEATS[ch[A.id]] === ch[B.id] ? [A, B] : [B, A];
      await sleep(3600);
    }
    return rnd(2) ? [A, B] : [B, A];
  }
  async function testerCheck(p) {
    G.duos = G.duos || {};
    for (var i = 0; i < DUOS.length; i++) {
      var d = DUOS[i], A = P(d.a), B = P(d.b), key = d.a + '+' + d.b;
      if (G.duos[key] || !A || !B || (p !== A && p !== B) || A.pos !== B.pos || A.pos === 0) continue;
      G.duos[key] = true; stopMusic();
      await d.run(A, B);
      showBoard(p); tourMusic(); changed();
    }
  }
  async function arrive(p) {
    stopMusic();
    if (p.packs >= PACKS) {
      G.winner = p.id; mount3d({ mode: 'island', current: p.n, players: [bp(p, END)], onBoom: function () { sfx('boom'); } });
      G.view = { k: 'card', icon: '🏝️', title: 'Chez Dybala avec ' + p.packs + ' packs !', sub: esc(p.n) + ' gagne le Pakathon', dim: false }; changed(); sfx('fanfare');
      await sleep(7000); return;
    }
    G.view = { k: 'card', icon: '⛴️', title: 'Pas assez de packs', sub: esc(p.n) + ' n\'a que ' + p.packs + ' / ' + PACKS + ' packs : le bateau le ramène à la moitié du plateau.', color: '#FF4D5E', dim: false }; changed();
    await new Promise(function (res) {
      res = guard(res);
      var done = false, fin = function () { if (!done) { done = true; res(); } };
      mount3d({ mode: 'boat', current: p.n, players: [bp(p, 48)], onBoat: function (n) { if (n === 'nope') sfx('wrong'); else if (n === 'horn') sfx('honk'); else if (n === 'jump' || n === 'jump2') sfx('whoosh'); else if (n === 'back') fin(); } });
      setTimeout(fin, 16000);
    });
    p.pos = HALF; changed();
  }

  /* ---------- cases mystère ---------- */
  /* Hortense écrit à Julien avant qu'il se transforme en canard */
  async function hortenseMsg(p) {
    G.view = { k: 'card', icon: '📱', title: 'Nouveau message', sub: '<div style="display:inline-block;text-align:left;background:#F2EFE6;color:#07080F;border-radius:18px 18px 18px 4px;padding:.7em 1.1em;margin-top:.4em;font-size:1.25em;max-width:24em"><b style="color:#FF3E8A">Hortense 💦</b><br>Tu me rejoins dans la piscine ? 🏊‍♀️</div>', dim: false }; changed();
    sfx('buzz');
    // 2 s : ensuite la scène démarre
    if (G.claims[p.id]) await askT(p.id, { t: 'choice', title: '📱 Hortense 💦', sub: 'Tu me rejoins dans la piscine ? 🏊‍♀️', opts: [['ok', 'J\'arrive 🦆', 0, 1]] }, 2000, 'ok');
    else await sleep(2000);
    G.view = { k: 'none' }; changed(); // le message disparaît, la scène prend tout l'écran
  }
  function myst3d(p, ev, other, part) {
    return new Promise(function (res) {
      var ep0 = EP; res = guard(res);
      if (!window.PakaBoard) { res(); return; }
      var mm = MYST_MUSIC[ev], done = false, fin = function () { if (!done) { done = true; if (ep0 === EP) stopMusic(); res(); } };
      if (mm) needMusic(mm[1]);
      // les animations sont cadrées sur la case 11 : on les joue toujours là (cinématique)
      var pl = [bp(p, 11)]; if (other) pl.push(bp(other, 12));
      mount3d({ mode: 'mystery', event: ev, cell: 11, current: p.n, players: pl, mstart: part && part.from, mstop: part && part.to, onMyst: function (n) {
        if (n === 'end') { fin(); return; }
        if (MYST_SND[n]) sfx(MYST_SND[n]);
        if (mm && n === mm[0]) { curMusic = mm[1]; needMusic(mm[1]).then(function () { if (!done && window.PakaSFX) window.PakaSFX.music(mm[1], mm[2], mm[3]); }); }
      } });
      setTimeout(fin, 45000);
    });
  }
  /* écran de résultat bien visible après un malus (recul) ou un bonus (canettes, cases) */
  function names(ps) { return ps.map(function (q) { return q.n; }).join(' et '); }
  async function backFx(ps, n, why, cans) {
    ps.forEach(function (q) { q.pos = Math.max(0, q.pos - n); });
    var pl = ps.length > 1;
    G.view = { k: 'card', icon: '⏪', title: names(ps) + (pl ? ' reculent' : ' recule') + ' de ' + n + ' cases', color: '#FF4D5E', dim: true,
      sub: esc(why) + (cans ? '<br><b>' + (pl ? 'Chacun ' : '') + '−' + cans + ' 🥫</b>' : '') + '<br>' + ps.map(function (q) { return esc(q.n) + ' → case ' + q.pos; }).join(' · ') };
    changed(); clip('recul', 1.1); // le son du recul (2 s)
    if (cans) ps.forEach(function (q) { addCans(q, -cans, why, false, true); }); // pas de son négatif par-dessus le son du recul
    await sleep(3200);
  }
  async function gainFx(p, n, why, from) {
    if (from) n = Math.min(n, from.cans); // on ne prend que ce que l'autre a
    if (n <= 0) { G.view = { k: 'card', icon: '🥫', title: from.n + ' n\'a plus une canette', sub: esc(why) + '<br>' + esc(p.n) + ' repart les mains vides.', dim: true }; changed(); await sleep(2800); return; }
    G.view = { k: 'card', icon: '🥫', title: p.n + ' gagne ' + n + ' canettes', color: '#7BE36B', dim: true,
      sub: esc(why) + (from ? '<br><span class="muted">prises à ' + esc(from.n) + '</span>' : '') };
    changed();
    if (from) steal(from, p, n, why); else addCans(p, n, why);
    await sleep(3200);
  }
  async function validate(p, title, culsec) {
    var ids = ['_tv'].concat(G.players.filter(function (q) { return q.id !== p.id; }).map(function (q) { return q.id; }));
    var r = await askAny(ids, { t: 'choice', title: title, sub: 'Le groupe décide', opts: [['ok', '✅ C\'est bon', 0, 0], ['ko', culsec ? '❌ Raté · cul sec 🍺' : '❌ Raté · −3']] });
    if (r.v === 'ko') {
      if (culsec) { G.view = { k: 'card', icon: '🍺', title: 'CUL SEC, ' + p.n + ' !', sub: 'Défi raté : ton verre, d\'une traite, en vrai.', color: '#FFD36B', dim: true }; changed(); sfx('malus'); await sleep(3500); }
      else addCans(p, -3, 'défi raté');
    } else { sfx('right'); toast('✅ ' + esc(p.n) + ' a réussi son défi', 'plus'); }
    await sleep(1200);
  }
  async function mystery(p) {
    var deck = MYST[p.n];
    if (!deck) { sfx('mystery'); G.view = { k: 'card', icon: '❔', title: 'Case mystère', sub: 'Il ne se passe rien pour ' + esc(p.n) + '.', dim: false }; changed(); await sleep(2200); return; }
    stopMusic(); sfx('mystery');
    var kinds = ['bonus', 'malus', 'defi'].filter(function (k) { return deck[k]; }), NAMES = { bonus: 'Bonus', malus: 'Malus', defi: 'Défi' }, kind = rnd(kinds.length);
    await spin('Case mystère de ' + p.n, kinds.map(function (k) { return NAMES[k]; }), kind);
    var ev = deck[kinds[kind]];
    await mystEvent(p, ev);
  }
  async function mystEvent(p, ev) {
    G.view = { k: 'none' }; changed();
    var others = G.players.filter(function (q) { return q.id !== p.id; });
    switch (ev) {
      case 'charles': await myst3d(p, ev); await gainFx(p, 6, 'Charles Traiteur régale'); break;
      case 'perruque': {
        /* 1. la voiture arrive : « mets une perruque » · 2. l'écran du défi, en vrai · 3. l'animation où il la met */
        await myst3d(p, ev, null, { to: 4.6 });
        var Vp = { k: 'defi', who: p.id, title: 'Mets une perruque', lines: ['Raph a 15 secondes pour mettre un truc sur sa tête, en vrai.', 'Perruque, casquette, bonnet, slip… tout ce qui traîne.', 'Le groupe valide à la fin.'], until: Date.now() + 15000 };
        G.view = Vp; changed(); sfx('countdown');
        var goP, doneP = new Promise(function (r) { goP = guard(r); }); wait(15000, function () { goP(); });
        if (G.claims[p.id]) askT(p.id, { t: 'choice', title: '🎩 Mets une perruque !', sub: 'Mets un truc sur ta tête, en vrai, puis appuie.', opts: [['ok', '✅ C\'est sur ma tête', 0, 1]] }, 15000, 'ok').then(function () { goP(); });
        await doneP;
        await myst3d(p, ev, null, { from: 5.3, to: 10.9 }); tourMusic();
        await validate(p, 'Raphael a mis un truc sur sa tête à temps ?'); break;
      }
      case 'afida': {
        /* sortie de boîte à Alicante : Raph donne tout à Afida et Turner pour leur taxi */
        var dnA, dPA = new Promise(function (r) { dnA = guard(r); }); needMusic('afida');
        stopMusic(); G.view = { k: 'duo', title: '💸 Le taxi d\'Alicante', sub: '', color: '#FF6FB1' };
        mount3d({ mode: 'mini', kind: 'duo', duo: 'af', players: [{ id: p.id, name: p.n, color: p.c }], onEvent: function (e) { if (e === 'end') dnA(); else if (e === 'ask') music('afida', true, 1); else if (e !== 'ready') sfx(e); } });
        changed(); wait(30000, function () { dnA(); });
        await dPA; stopMusic(); await backFx([p], 6, 'Le taxi d\'Alicante', 4); break;
      }
      case 'djschneck': {
        /* DJ Schneck mixe sur sa case, ses fans l'emportent 3 cases plus loin (même son que l'ancien caméléon) */
        var dnD, dPD = new Promise(function (r) { dnD = guard(r); }); needMusic('bilalcam');
        stopMusic(); G.view = { k: 'duo', title: '🎧 DJ Schneck', sub: '', color: '#2ECC71' };
        mount3d({ mode: 'mini', kind: 'duo', duo: 'dj', players: [{ id: p.id, name: p.n, color: p.c }], onEvent: function (e) { if (e === 'end') dnD(); else if (e === 'dj') music('bilalcam', true, 1); else if (e !== 'ready') sfx(e); } });
        changed(); wait(30000, function () { dnD(); });
        await dPD; stopMusic(); p.pos = Math.min(END - 1, p.pos + 3); G.view = { k: 'card', icon: '⏩', title: p.n + ' avance de 3 cases', sub: 'Ses fans l\'ont porté jusqu\'à la case ' + p.pos, color: '#7BE36B', dim: true }; changed(); sfx('plus'); await sleep(3200); break;
      }
      case 'police': await myst3d(p, ev); await backFx([p], 6, 'Contrôle de police', 1); break;
      case 'chienfou': {
        var rich = others.slice().sort(function (a, b) { return b.cans - a.cans; })[0];
        var tid = await askT(p.id, { t: 'choice', title: 'Chien fou : qui tu croques ?', sub: 'Tu lui prends jusqu\'à 5 canettes.', opts: others.map(function (q) { return [q.id, q.n + ' · ' + q.cans + ' 🥫']; }) }, 25000, rich.id);
        var tq = P(tid) || rich; await myst3d(p, ev, tq); await gainFx(p, 5, 'Chien fou a croqué ' + tq.n, tq); break;
      }
      case 'fomo': await myst3d(p, ev); await backFx([p], 6, 'FOMO', 1); break;
      case 'sanglier': {
        /* de nuit en forêt, Lancelot percute le serpent sanglier (vue depuis la banquette arrière) */
        var dnS, dPS = new Promise(function (r) { dnS = guard(r); }); needMusic('sanglier');
        stopMusic(); G.view = { k: 'duo', title: '🐗 Le serpent sanglier', sub: '', color: '#7BE36B' };
        mount3d({ mode: 'mini', kind: 'duo', duo: 'sg', players: [{ id: p.id, name: p.n, color: p.c }], onEvent: function (e) { if (e === 'end') dnS(); else if (e === 'sgm') music('sanglier', true, 1.8); else if (e === 'hit') {} else if (e !== 'ready') sfx(e); } });
        changed(); wait(30000, function () { dnS(); });
        await dPS; stopMusic(); await backFx([p], 6, 'Le serpent sanglier', 3); break;
      }
      case 'youssef': await myst3d(p, ev); await gainFx(p, 5, 'Youssef'); break;
      case 'baby': await myst3d(p, ev); await backFx([p], 6, 'Sa baby est partie', 1); break;
      case 'boubou': await myst3d(p, ev); await gainFx(p, 5, 'Le boubou magique'); break;
      case 'tentatrices': await myst3d(p, ev); await backFx([p], 6, 'Le bisou de Ruben', 1); break;
      case 'ronfle': {
        var near = others.slice().sort(function (a, b) { return Math.abs(a.pos - p.pos) - Math.abs(b.pos - p.pos); })[0];
        G.view = { k: 'duo', title: '😴 Julien ronfle', sub: 'Les bruits de bouche de Julien lui rapportent des canettes 🥫', color: '#7BE36B' }; changed();
        await myst3d(p, ev, near); await gainFx(p, 5, 'Les bruits de bouche de Julien lui rapportent des canettes', near); break;
      }
      case 'pool': await hortenseMsg(p); await myst3d(p, ev); await backFx([p], 6, 'La pool party', 1); break;
      case 'check': {
        /* Check humide : Oscar checke tout le monde, chacun note la moiteur sur son téléphone */
        tourMusic();
        var MOIST = [[1, '🏜️ 1 · Sec comme le désert'], [2, '🙂 2 · Ça passe'], [3, '😐 3 · Un peu moite'], [4, '😖 4 · Bien humide'], [5, '💦 5 · Une piscine']];
        var votes = {}, Vc = { k: 'defi', who: p.id, title: 'Check humide', lines: ['Oscar fait un check ou serre la main de chaque joueur.', 'Chacun note la moiteur de ses mains sur son téléphone, de 1 à 5.', 'Moyenne au-dessus de 3 : raté, −3 canettes.'], voted: [], n: others.length };
        G.view = Vc; changed();
        await askAll(others.map(function (q) { return q.id; }), { t: 'choice', title: '🤝 Check humide', sub: 'Une fois le check fait : les mains d\'Oscar, c\'était comment ?', opts: MOIST.map(function (m) { return [m[0], m[1]]; }) }, 90000, null, function (id, v) { if (v != null) { votes[id] = +v; Vc.voted.push(id); changed(); } });
        var ks = Object.keys(votes), avg = ks.length ? ks.reduce(function (a, k) { return a + votes[k]; }, 0) / ks.length : 0, fail = avg > 3;
        G.view = { k: 'card', icon: fail ? '💦' : '🤝', title: 'Moiteur : ' + avg.toFixed(1).replace('.', ',') + ' / 5', color: fail ? '#FF4D5E' : '#7BE36B', dim: true,
          sub: ks.map(function (k) { return esc(P(k).n) + ' : ' + votes[k]; }).join(' · ') + '<br><b>' + (fail ? 'Trop moite ! Oscar −3 canettes' : 'Ça passe, Oscar s\'en sort') + '</b>' }; changed();
        if (fail) addCans(p, -3, 'check humide'); else { sfx('right'); toast('✅ ' + esc(p.n) + ' a réussi son défi', 'plus'); }
        await sleep(4500); break;
      }
      case 'banc': {
        /* Ael s'endort sur sa case et se réveille sur un banc, entouré de crackheads */
        var dnB, dPB = new Promise(function (r) { dnB = guard(r); });
        stopMusic(); G.view = { k: 'duo', title: '😴 Le réveil d\'Ael', sub: '', color: '#B98CFF' };
        mount3d({ mode: 'mini', kind: 'duo', duo: 'sl', players: [{ id: p.id, name: p.n, color: p.c }], onEvent: function (e) { if (e === 'end') dnB(); else if (e !== 'ready') sfx(e); } });
        changed(); wait(30000, function () { dnB(); });
        await dPB; await backFx([p], 6, 'Les crackheads du banc lui ont piqué sa thune', 3); break;
      }
      case 'cloche': {
        /* Ael sonne la cloche pour des capotes : il choisit qui lui en apporte */
        G.view = { k: 'card', icon: '🔔', title: 'La cloche d\'Ael', sub: 'Ael a besoin de capotes. Qui va lui en apporter ?', dim: true }; changed();
        var bid = await askT(p.id, { t: 'choice', title: '🔔 Qui t\'apporte les capotes ?', sub: 'Il te donne 3 canettes en plus des capotes.', opts: others.map(function (q) { return [q.id, q.n]; }) }, 30000, others[rnd(others.length)].id);
        var bq = P(bid) || others[rnd(others.length)], dn, dP = new Promise(function (r) { dn = guard(r); });
        stopMusic(); G.view = { k: 'duo', title: '🔔 La cloche d\'Ael', sub: '', color: '#FF9F43' };
        mount3d({ mode: 'mini', kind: 'duo', duo: 'cl', players: [{ id: p.id, name: p.n, color: p.c }, { id: bq.id, name: bq.n, color: bq.c }], onEvent: function (e) { if (e === 'end') dn(); else if (e !== 'ready') sfx(e); } });
        changed(); wait(30000, function () { dn(); });
        await dP; await gainFx(p, 3, 'La cloche d\'Ael : ' + bq.n + ' a apporté les capotes', bq); break;
      }
      case 'pieds': {
        tourMusic();
        G.view = { k: 'card', icon: '🔢', title: 'Un chiffre, Julien', sub: 'Entre 0 et 60. Tu sauras après à quoi il sert.', dim: true }; changed();
        var nj = await askT(p.id, { t: 'num', title: 'Choisis un chiffre', sub: 'Entre 0 et 60. Tu sauras après à quoi il sert.', min: 0, max: 60, step: 5, def: 30 }, 60000, 30);
        nj = Math.max(0, Math.min(60, Math.round(+nj) || 0));
        var rk = players().slice().sort(function (x, y) { return (x.packs - y.packs) || (x.cans - y.cans); });
        var vic = rk[0] && rk[0].id === p.id ? rk[1] : rk[0];
        var vn = vic ? vic.n : 'quelqu\'un';
        G.view = { k: 'defi', who: p.id, culsec: true, title: 'Le dégustateur 🧦', lines: ['Il a choisi ' + nj + ' : il doit renifler les chaussettes de ' + vn + ' pendant ' + nj + ' seconde' + (nj > 1 ? 's' : '') + '.', 'Le dernier au classement (packs puis canettes). Si c\'est Julien, l\'avant-dernier.', 'Sans grimacer : à la moindre grimace, c\'est raté.'] }; changed();
        await validate(p, 'Julien a tenu ses ' + nj + ' s sans grimacer ?', true); break;
      }
      case 'pona': {
        tourMusic();
        G.view = { k: 'card', icon: '🔢', title: 'Un chiffre, Yohan', sub: 'Entre 0 et 20. Tu sauras après à quoi il sert.', dim: true }; changed();
        var np = await askT(p.id, { t: 'num', title: 'Choisis un chiffre', sub: 'Entre 0 et 20. Tu sauras après à quoi il sert.', min: 0, max: 20, step: 1, def: 15 }, 60000, 15);
        np = Math.max(0, Math.min(20, Math.round(+np) || 0));
        G.view = { k: 'defi', who: p.id, culsec: true, title: 'Pona Nini', lines: ['Il a choisi ' + np + ' : il doit écouter Pona Nini (Tiakola) ' + (20 - np) + ' fois en entier, dans son casque.', 'Sans l\'enlever et sans zapper, même pendant la partie.', 'Le groupe valide une fois qu\'il a fini.'] }; changed();
        await validate(p, 'Yohan a écouté Pona Nini ' + (20 - np) + ' fois en entier ?', true); break;
      }
      case 'top100': {
        tourMusic();
        G.view = { k: 'card', icon: '🔢', title: 'Un chiffre, Lancelot', sub: 'Entre 0 et 100. Tu sauras après à quoi il sert.', dim: true }; changed();
        var n = await askT(p.id, { t: 'num', title: 'Choisis un chiffre', sub: 'Entre 0 et 100. Tu sauras après à quoi il sert.', min: 0, max: 100, step: 5, def: 70 }, 60000, 70);
        n = Math.max(0, Math.min(100, +n || 0));
        G.view = { k: 'defi', who: p.id, culsec: true, title: 'Top 100 PH', lines: ['Il a choisi ' + n + ' : il doit citer ' + (100 - n) + ' artistes du top 100 PH.', 'À voix haute, un par un, sans regarder son téléphone.', 'Le groupe compte.'] }; changed();
        await validate(p, 'Lancelot a cité ses ' + (100 - n) + ' artistes ?', true); break;
      }
      default: {
        var d = DEFI[ev]; tourMusic();
        G.view = { k: 'defi', who: p.id, title: d[0], lines: d[1], url: d[2] }; changed();
        await validate(p, 'Défi « ' + d[0] + ' » réussi ?');
      }
    }
    showBoard(p); tourMusic(); changed();
  }
  async function spin(title, items, pick) {
    var n = items.length, total = n * 3 + pick;
    for (var i = 0; i <= total; i++) { G.view = { k: 'roulette', title: title, items: items, on: i % n }; changed(); sfx('tick'); await sleep(60 + Math.pow(i / total, 3) * 320); }
    sfx('event'); await sleep(1200);
  }

  /* ---------- mini-jeu de fin de tour ---------- */
  var ONCE = ['unpop', 'raciste'];
  async function miniGame() {
    stopMusic(); G.cur = null; clear3d();
    var on = GAMES.filter(function (g) { return G.opts.games[g[0]]; });
    // Unpopular Opinion et Blind Test raciste : une seule fois par partie
    G.onceDone = G.onceDone || {};
    var left = on.filter(function (g) { return !(ONCE.indexOf(g[0]) >= 0 && G.onceDone[g[0]]); }); if (left.length) on = left;
    // pas deux fois le même : on tire dans un sac, rempli de nouveau quand tout est passé
    G.bag = (G.bag || []).filter(function (k) { return on.some(function (g) { return g[0] === k; }); });
    if (!G.bag.length) { G.bag = shuffle(on.map(function (g) { return g[0]; })); if (G.bag.length > 1 && G.bag[0] === G.lastMini) G.bag.push(G.bag.shift()); }
    var want = G.bag.shift(); G.lastMini = want; if (ONCE.indexOf(want) >= 0) G.onceDone[want] = true;
    var pick = Math.max(0, on.map(function (g) { return g[0]; }).indexOf(want));
    await spin('Mini-jeu du tour', on.map(function (g) { return g[1]; }), pick);
    await runMini(on[pick]);
  }
  /* écran des règles avant chaque mini-jeu */
  var RULES = {
    schlass: ['🔪', ['Lancelot fait pipi du toit… le Suédois monte avec son schlass.', '3 manches : sur ton téléphone, cache-toi derrière une des 4 portes.', 'Le Suédois ouvre une porte au hasard : ceux qui sont derrière sont schlassés.'], 'Survivants : +5 🥫'],
    ticket: ['🃏', ['Chacun reçoit son ticket à gratter sur son téléphone : gratte avec le doigt.', 'Gratte la BANQUE puis tes 4 jeux. Un jeu plus fort que la banque te rapporte le gain écrit dessous.', 'Un 21 double le gain. Très rare : un 💎 qui rapporte un pack entier.', 'Ceux qui ne gagnent rien : cul sec 🍺'], 'Gains : ceux de ton ticket (×2 au dernier tour)'],
    cook: ['🍳', ['Reproduis le plat affiché sur la TV.', 'La recette (7 ingrédients) est sur la TV et en haut de ton téléphone : retrouve-les parmi les 15.', 'Chasse les cafards, méfie-toi du rat. Chaque erreur = +3 s.', 'Le plus rapide à servir gagne.'], null],
    dingo: ['🥃', ['Chacun son tour, donne 1, 2 ou 3 shots à Ael.', 'Celui qui le fait vomir est éliminé.', '4 manches : ceux encore debout à la fin gagnent.'], null],
    cri: ['📢', ['Un audio passe UNE SEULE FOIS sur la TV : écoute bien !', 'Choisis sur ton téléphone ce qui est dit, parmi 4 réponses.', 'Bonne réponse : +2 points, le plus rapide : +1 en plus. 2 manches.'], null],
    galop: ['🏇', ['Une course, 5 concurrents, chacun avec sa cote.', 'Mise tes canettes sur UN concurrent depuis ton téléphone.', 'S\'il gagne : ta mise × sa cote. Sinon, ta mise est perdue.']],
    pronos: ['⚽', ['Au City de Saint-Jacques : FC Circoncis contre FC Prépuce.', 'Mise tes canettes sur un résultat, avec sa cote.', 'Bon prono = ta mise × la cote. Tu peux changer ta mise jusqu\'au coup d\'envoi.'], 'Gain : mise × cote'],
    raciste: ['🎤', ['10 questions, deux réponses : A ou B.', 'Réponds sur ton téléphone avant la fin du chrono.', 'Tu marques un point si tu es du côté de la majorité.'], null],
    unpop: ['🙊', ['Écris une opinion impopulaire : elle reste anonyme.', 'Ensuite, pour chaque opinion : d\'accord ou pas d\'accord ?', '1 point à chaque fois que tu es du même avis que la majorité.'], null],
    piscine: ['🚣', ['Chacun pilote sa barque avec le joystick de son téléphone.', 'FONCER : charge une barque pour la jeter à l\'eau.', 'Au bout de 45 s, des vagues arrivent. Le dernier à flot gagne.'], null]
  };
  async function rulesIntro(g) {
    var R = RULES[g[0]]; if (!R) return;
    stopMusic(); clear3d();
    var V = { k: 'rules', g: g, R: R, ready: [], until: Date.now() + 20000 }; G.view = V; changed(); sfx('event');
    var go, done = new Promise(function (r) { go = guard(r); }); rulesGo = function () { go(); };
    var cl = ids().filter(function (id) { return G.claims[id]; });
    if (cl.length) askAll(cl, { t: 'choice', title: g[1], sub: 'Lis les règles sur la TV.', opts: [['ok', '✅ C\'est compris !', 0, 1]] }, 20000, 'ok', function (id) { V.ready.push(id); changed(); }).then(function () { go(); });
    wait(20000, function () { go(); });
    await done; rulesGo = null; cl.forEach(cancel);
    V.until = 0; V.go = true; changed(); sfx('countdown'); await sleep(1200);
  }
  var rulesGo = null;
  /* Blind Test : à la réponse, les sons tournent d'une question à l'autre : « réponse B », jingle de 2 s, son de 8,6 s */
  var QUIZ_REP = [['repb', 1, 7200], ['bt2', 0.9, 3500], ['bt3', 0.8, 9200]];
  async function runMini(g) {
    G.msg = g[1];
    await rulesIntro(g);
    var res = await MG[g[0]]();
    stopMusic();
    if (res && res.rank) {
      var x2 = G.round === MAXR && !G.quick, gains = res.nogain ? [0, 0, 0] : x2 ? [10, 6, 2] : [5, 3, 1];
      // ex aequo : même place, donc même gain (3 premiers à égalité = 3 × 5)
      var place = function (id, i) { if (!res.val) return i; var v = res.val(id); return res.rank.filter(function (o) { return res.val(o) > v; }).length; };
      res.rank.forEach(function (id, i) { var gg = gains[place(id, i)]; if (gg) addCans(P(id), gg, g[1]); if (!G.quick && place(id, i) === 0) P(id).mw = (P(id).mw || 0) + 1; });
      G.view = { k: 'results', title: g[1] + ' · résultats' + (x2 ? ' · GAINS ×2' : ''), rows: res.rank.map(function (id, i) { var gg = gains[place(id, i)]; return [id, res.label ? res.label(id) : '', res.won ? res.won(id) : gg ? '+' + gg + ' 🥫' : '']; }) };
    } else if (res && res.rows) G.view = { k: 'results', title: g[1] + ' · résultats', rows: res.rows };
    changed(); sfx('podium');
    await sleep(5500);
    G.msg = '';
  }
  function ids() { return G.players.map(function (p) { return p.id; }); }
  function rankBy(score, desc) { return ids().sort(function (a, b) { return desc === false ? score(a) - score(b) : score(b) - score(a); }); }

  var MG = {}, MINI_K = { galop: 1, piscine: 1, dingo: 1, schlass: 1, quiz: 1, unpop: 1, cri: 1, cook: 1, pronos: 1, duo: 1 };
  /* --- La Piscine d'Hortense : arène de barques pilotées en direct --- */
  function boatInput(id, v) {
    if (!board || !board.input) return;
    var x = Math.max(-1, Math.min(1, +v.jx || 0)), y = Math.max(-1, Math.min(1, +v.jy || 0));
    board.input(id, { x: x, y: y, b: !!v.b });
  }
  function poolSfx(n) { if (n === 'c3' || n === 'c2' || n === 'c1') sfx('tick'); else if (n === 'go') sfx('buzzer'); else if (n === 'hit') sfx('boom'); else if (n === 'out') sfx('splash'); else if (n === 'boost') sfx('whoosh'); else if (n === 'wave') sfx('event'); else if (n === 'win') sfx('fanfare'); }
  MG.piscine = async function () {
    var V = { k: 'piscine', count: '', msg: '', alive: ids(), out: [], left: 0 }, endRes = null, endP;
    function botsMap() { var b = {}; ids().forEach(function (id) { if (!G.claims[id]) b[id] = 1; }); return b; }
    endP = new Promise(function (res) {
      mount3d({ mode: 'kart', live: true, players: G.players.map(function (p) { return { id: p.id, name: p.n, color: p.c }; }), bots: botsMap(), onEvent: poolSfx,
        onArena: function (r) { var sig = r.count + '|' + r.msg + '|' + r.alive.length + '|' + r.left + '|' + r.wave; if (sig !== V.sig) { V.sig = sig; V.count = r.count; V.msg = r.msg; V.alive = r.alive; V.out = r.out; V.left = r.left; V.wave = r.wave; changed(); } },
        onOut: function (id) { cancel(id); },
        onEnd: function (r) { endRes = r; res(); } });
    });
    G.view = V; changed(); music('piscine', false, 0.4);
    var spec = { t: 'boat', title: 'Ta barque', k: ++kSeq };
    var claimed = ids().filter(function (id) { return G.claims[id]; });
    claimed.forEach(function (id) { G.prompts[id] = Object.assign({}, spec); }); changed();
    var bt = setInterval(function () { if (board && board.setBots) board.setBots(botsMap()); }, 1000);
    var safety = new Promise(function (res) { wait(95000, res); });
    await Promise.race([endP, safety]);
    clearInterval(bt);
    ids().forEach(function (id) { if (G.prompts[id] && G.prompts[id].t === 'boat') delete G.prompts[id]; }); changed();
    await sleep(3500);
    var r = endRes || { alive: V.alive, out: V.out };
    var rank = r.alive.slice().concat(r.out.slice().reverse());
    ids().forEach(function (id) { if (rank.indexOf(id) < 0) rank.push(id); });
    var j = P('julien') ? 'julien' : null; if (!j) G.players.forEach(function (p) { if (p.n === 'Julien') j = p.id; });
    if (j) addCans(P(j), 1, 'Pool party (c\'est son histoire)');
    return { rank: rank, val: function (id) { return r.alive.indexOf(id) >= 0 ? 1000 : r.out.indexOf(id); }, label: function (id) { return r.alive.indexOf(id) >= 0 ? (r.alive.length > 1 ? 'encore à flot' : 'dernier à flot') : 'à l\'eau'; } };
  };
  /* --- Ael Dingo --- */
  MG.dingo = async function () {
    var alive = shuffle(ids()), out = [], total = 0, lim = 11 + rnd(4), turn = 0, manche = 1;
    var V = { k: 'dingo', alive: alive, out: out, total: 0, stage: 0, manche: 1 }; mini3d('dingo'); G.view = V; changed();
    while (alive.length > 1 && manche <= 4) {
      var id = alive[turn % alive.length]; V.cur = id; V.last = null; changed();
      var n = await askT(id, { t: 'choice', title: 'Combien de shots pour Ael ?', sub: 'Celui qui le fait vomir est éliminé.', opts: [[1, '🥃 1 shot'], [2, '🥃🥃 2 shots'], [3, '🥃🥃🥃 3 shots']], cols: 3 }, 25000, 1);
      n = Math.max(1, Math.min(3, +n || 1));
      for (var i = 0; i < n; i++) { total++; V.total = total; V.stage = total >= lim ? 5 : total >= lim - 1 ? 4 : total >= lim - 3 ? 3 : total >= lim - 5 ? 2 : total >= lim - 8 ? 1 : 0; sfx('gulp'); changed(); await sleep(650); if (total >= lim) break; }
      V.last = { id: id, n: n };
      if (total >= lim) {
        sfx('splash'); sfx('perte', 0.3); V.vomit = id; changed(); await sleep(3200);
        out.unshift(id); alive.splice(alive.indexOf(id), 1); V.vomit = null; total = 0; lim = 11 + rnd(4); V.total = 0; V.stage = 0; manche++; V.manche = Math.min(4, manche);
        turn = turn % Math.max(1, alive.length);
      } else { turn++; await sleep(700); }
      changed();
    }
    V.cur = null; V.done = true; changed(); sfx('fanfare'); await sleep(2500);
    return { rank: alive.concat(out), val: function (id) { return alive.indexOf(id) >= 0 ? 1000 : -out.indexOf(id); }, label: function (id) { return alive.indexOf(id) >= 0 ? (alive.length > 1 ? 'toujours debout' : 'dernier debout') : 'a fait vomir Ael'; } };
  };
  /* --- Le Suédois --- */
  MG.schlass = async function () {
    needMusic('stab'); var alive = ids(), V = { k: 'schlass', round: 1, alive: alive, doors: null, sw: null, intro: true }; mini3d('schlass'); G.view = V; changed();
    await sleep(7600); V.intro = false;
    for (var r = 1; r <= 3 && alive.length; r++) {
      V.round = r; V.doors = null; V.sw = null; V.voted = []; V.until = Date.now() + 15000; changed();
      music('portes', true, 0.9);
      var ch = {};
      await askAll(alive.slice(), { t: 'choice', title: 'Manche ' + r + ' : derrière quelle porte tu te caches ?', sub: 'Le Suédois arrive avec son schlass.', opts: [[1, '🚪 Porte 1'], [2, '🚪 Porte 2'], [3, '🚪 Porte 3'], [4, '🚪 Porte 4']], cols: 2 }, 15000, function () { return 1 + rnd(4); }, function (id, v) { ch[id] = Math.max(1, Math.min(4, +v || 1)); V.voted.push(id); changed(); });
      if (curMusic === 'portes') stopMusic();
      V.doors = ch; V.until = 0; changed(); await sleep(3300);
      var sw = 1 + rnd(4); V.sw = sw; changed(); await sleep(1400);
      V.hit = alive.filter(function (id) { return ch[id] === sw; });
      alive = alive.filter(function (id) { return ch[id] !== sw; }); V.alive = alive; changed();
      await sleep(2400); V.hit = [];
      if (!alive.length) break;
    }
    V.doors = null; V.sw = null; V.end = true; changed(); await sleep(3500);
    var rows = ids().map(function (id) { var ok = alive.indexOf(id) >= 0; if (ok) addCans(P(id), 5, 'Le Suédois'); return [id, ok ? 'survivant' : 'schlassé', ok ? '+5 🥫' : '']; });
    rows.sort(function (a, b) { return (b[2] ? 1 : 0) - (a[2] ? 1 : 0); });
    return { rows: rows };
  };
  /* --- Blind Test raciste --- */
  MG.raciste = async function () {
    var score = {}; ids().forEach(function (id) { score[id] = 0; }); mini3d('quiz');
    for (var i = 0; i < QUIZ.length; i++) {
      var q = QUIZ[i], V = { k: 'quiz', i: i, q: q, voted: [], reveal: null, score: score, until: Date.now() + 15000 }; G.view = V; changed(); music('seconds', false, 0.5);
      if (q[3] === 'mbappe') { V.yo = rnd(2) ? 'A' : 'B'; needMusic('mbappe'); }
      var ans = {};
      await askAll(ids(), { t: 'choice', title: q[3] ? q[0] : 'Question ' + (10 - i) + ' · ' + q[0], opts: [['A', 'A · ' + q[1]], ['B', 'B · ' + q[2]]] }, 15000, null, function (id, v) { if (v) { ans[id] = v; V.voted.push(id); changed(); } });
      var A = Object.keys(ans).filter(function (id) { return ans[id] === 'A'; }), B = Object.keys(ans).filter(function (id) { return ans[id] === 'B'; });
      if (V.yo) {
        /* Mbappé ou Yohan : bonne réponse +1, mauvaise −2 (et pas de réponse = raté aussi) */
        var good = V.yo === 'A' ? A : B, bad = ids().filter(function (id) { return good.indexOf(id) < 0; });
        good.forEach(function (id) { score[id]++; }); bad.forEach(function (id) { score[id] -= 2; });
        V.reveal = { A: A, B: B, bad: bad }; V.until = 0; stopMusic(); changed();
        if (bad.length) { if (window.PakaSFX) window.PakaSFX.music('mbappe', true, 1); await sleep(4200); } else { sfx('right'); await sleep(3500); }
        stopMusic(); continue;
      }
      var win = A.length > B.length ? A : B.length > A.length ? B : A.concat(B);
      win.forEach(function (id) { score[id]++; });
      V.reveal = { A: A, B: B }; V.until = 0; stopMusic(); changed();
      var rs = QUIZ_REP[i % QUIZ_REP.length];
      if (rs[0] === 'repb' && !B.length) { sfx('right'); await sleep(3500); }
      else { await needMusic(rs[0]); if (window.PakaSFX) window.PakaSFX.music(rs[0], true, rs[1]); await sleep(rs[2]); }
      stopMusic();
    }
    return { rank: rankBy(function (id) { return score[id]; }), val: function (id) { return score[id]; }, label: function (id) { return score[id] + ' pt' + (score[id] > 1 ? 's' : ''); } };
  };
  /* --- Unpopular Opinion --- */
  /* --- Black Jack à gratter : la banque contre 4 jeux, gratté au doigt sur le téléphone --- */
  var TK_GAINS = [1, 2, 2, 3, 3, 5];
  function tkRnd(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function tkCards(v) {
    var suit = function () { return '♠♥♦♣'[tkRnd(0, 3)]; }, lab = function (c) { return c === 11 ? 'A' : c === 10 ? ['10', 'V', 'D', 'R'][tkRnd(0, 3)] : String(c); };
    if (v === 21) return ['A' + suit(), ['10', 'V', 'D', 'R'][tkRnd(0, 3)] + suit()];
    var lo = Math.max(2, v - 11), hi = Math.min(11, v - 2), c1 = tkRnd(lo, hi), c2 = v - c1;
    return [lab(c1) + suit(), lab(c2) + suit()];
  }
  function makeTicket() {
    var B = tkRnd(15, 20), hands = [];
    for (var i = 0; i < 4; i++) {
      var r = Math.random(), v;
      if (r < 0.4) v = Math.random() < 0.5 ? B : B - 1;          // presque gagné, souvent
      else if (r < 0.65) v = tkRnd(B + 1, 21);                    // gagné
      else v = tkRnd(Math.max(4, B - 8), B - 2);                  // perdu
      hands.push({ v: v, g: TK_GAINS[tkRnd(0, TK_GAINS.length - 1)] });
    }
    if (Math.random() < 0.05) { var j = tkRnd(0, 3); hands[j].v = 21; hands[j].pack = true; } // jackpot rare
    hands.forEach(function (h) { h.c = tkCards(h.v); h.win = h.v > B; h.near = !h.win && h.v >= B - 1; });
    return { B: B, bc: tkCards(B), hands: hands };
  }
  function tkTotal(tk, mult) { var t = 0; tk.hands.forEach(function (h) { if (h.win && !h.pack) t += h.g * (h.v === 21 ? 2 : 1) * mult; }); return t; }
  MG.ticket = async function () {
    var mult = G.round === MAXR && !G.quick ? 2 : 1, tk = {}, done = [];
    ids().forEach(function (id) { tk[id] = makeTicket(); });
    var V = { k: 'ticket', phase: 'scratch', done: done, until: Date.now() + 60000, mult: mult }; G.view = V; changed(); music('pmu', false, 0.45);
    await Promise.all(ids().map(function (id) { return askT(id, { t: 'ticket', tk: tk[id], mult: mult, title: 'Ton ticket' }, 60000, 'auto').then(function () { if (done.indexOf(id) < 0) done.push(id); sfx('can'); changed(); }); }));
    stopMusic();
    var order = shuffle(ids().slice()), won = {}, jack = {};
    for (var i = 0; i < order.length; i++) {
      var id = order[i], t = tk[id];
      V = { k: 'ticket', phase: 'reveal', who: id, tk: t, shown: -1, i: i, n: order.length, mult: mult }; G.view = V; changed(); sfx('tick'); await sleep(1300);
      V.shown = 0; changed(); sfx('stamp'); await sleep(1100); // la banque
      for (var h = 0; h < 4; h++) {
        V.shown = h + 1; changed(); var hd = t.hands[h];
        if (hd.pack) { sfx('fanfare'); await sleep(2600); }
        else if (hd.win) { sfx(hd.v === 21 ? 'coins' : 'right'); await sleep(1100); }
        else if (hd.near) { sfx('sad'); await sleep(1300); }
        else { sfx('tick'); await sleep(700); }
      }
      won[id] = tkTotal(t, mult); jack[id] = t.hands.some(function (x) { return x.pack; });
      V.total = won[id]; V.jack = jack[id]; changed(); await sleep(1800);
    }
    var cul = [];
    ids().forEach(function (id) { var p = P(id);
      if (won[id]) addCans(p, won[id], 'Black Jack à gratter', true);
      if (jack[id]) { if (p.packs < PACKS) { p.packs++; toast('💎 ' + esc(p.n) + ' gagne un pack ! ' + p.packs + ' / ' + PACKS + ' 📦', 'plus'); } else addCans(p, 10, 'jackpot', true); }
      if (!won[id] && !jack[id]) cul.push(p.n); });
    changed();
    if (cul.length) { G.view = { k: 'card', icon: '🍺', title: 'CUL SEC !', sub: esc(cul.join(', ')) + ' : rien gagné, ton verre d\'une traite, en vrai.', color: '#FFD36B', dim: true }; changed(); sfx('malus'); await sleep(4000); }
    var val = function (id) { return won[id] + (jack[id] ? 100 : 0); };
    return { nogain: true, rank: rankBy(val), val: val, label: function (id) { return jack[id] ? '💎 un pack' + (won[id] ? ' + ' + won[id] + ' 🥫' : '') : won[id] ? won[id] + ' 🥫 gagnées' : 'rien'; },
      won: function (id) { return won[id] ? '+' + won[id] + ' 🥫' : jack[id] ? '💎' : '🍺'; } };
  };
  MG.unpop = async function () {
    var txt = {}, V = { k: 'unpop', phase: 'write', voted: [], until: Date.now() + 45000 }; mini3d('unpop'); G.view = V; changed(); music('seconds', false, 0.5);
    await askAll(ids(), { t: 'text', title: 'Ton unpopular opinion', sub: 'Anonyme jusqu\'à la fin du vote. 1 point à chaque fois que tu es du même avis que la majorité.', max: 140 }, 45000, '', function (id, v) { if (v && String(v).trim()) txt[id] = String(v).trim().slice(0, 140); V.voted.push(id); changed(); });
    var score = {}; ids().forEach(function (id) { score[id] = 0; });
    var order = shuffle(Object.keys(txt));
    for (var i = 0; i < order.length; i++) {
      var a = order[i], voters = ids().filter(function (id) { return id !== a; }), yes = [], no = [];
      V = { k: 'unpop', phase: 'vote', text: txt[a], i: i, n: order.length, voted: [], until: Date.now() + 15000 }; G.view = V; changed(); if (curMusic !== 'seconds') music('seconds', false, 0.5);
      await askAll(voters, { t: 'choice', title: '« ' + txt[a] + ' »', sub: 'Tu es d\'accord ?', opts: [['y', '👍 D\'accord'], ['n', '👎 Pas d\'accord']], cols: 2 }, 15000, null, function (id, v) { if (v === 'y') yes.push(id); else if (v === 'n') no.push(id); if (v) { V.voted.push(id); changed(); } });
      // 1 point pour chaque joueur du même avis que la majorité (l'auteur est d'accord avec lui-même)
      var maj = yes.length > no.length ? yes : no.length > yes.length ? no : null;
      if (maj) { maj.forEach(function (id) { score[id]++; }); if (maj === yes) score[a]++; }
      stopMusic(); V.maj = maj === yes ? 'y' : maj === no ? 'n' : null; V.phase = 'reveal'; V.author = a; V.yes = yes; V.no = no; V.until = 0; changed(); sfx('right');
      await sleep(4000);
    }
    stopMusic();
    if (!order.length) { G.view = { k: 'card', title: 'Personne n\'a rien écrit', icon: '🤐' }; changed(); await sleep(2500); }
    return { rank: rankBy(function (id) { return score[id]; }), val: function (id) { return score[id]; }, label: function (id) { return score[id] + ' pt' + (score[id] > 1 ? 's' : ''); } };
  };
  /* --- Le Cri --- */
  MG.cri = async function () {
    var score = {}; ids().forEach(function (id) { score[id] = 0; }); mini3d('cri');
    for (var r = 0; r < CRI.length; r++) {
      var c = CRI[r], dl = (c.delay || 0) * 1000, ans = {};
      await needMusic(c.key);
      var t0 = Date.now(), V = { k: 'cri', r: r, c: c, voted: [], reveal: null, score: score, until: t0 + dl + (c.secs + 12) * 1000 }; G.view = V; changed();
      /* la scène se joue d'abord, l'audio part quand Lancelot panique / quand Raph décroche */
      (function (V0) { setTimeout(function () { if (G.view === V0 && !V0.reveal && window.PakaSFX) { curMusic = c.key; window.PakaSFX.music(c.key, true, 1.1); } }, dl); })(V);
      await askAll(ids(), { t: 'choice', title: 'Manche ' + (r + 1) + ' · ' + c.who, sub: c.ask, opts: c.opts.map(function (o, i) { return [i, 'ABCD'[i] + ' · ' + o]; }) }, dl + (c.secs + 12) * 1000, null, function (id, v) { if (v != null) { ans[id] = [+v, Date.now() - t0]; V.voted.push(id); changed(); } });
      stopMusic();
      var good = Object.keys(ans).filter(function (id) { return ans[id][0] === c.ok; }).sort(function (a, b) { return ans[a][1] - ans[b][1]; });
      good.forEach(function (id, i) { score[id] += 2 + (i === 0 ? 1 : 0); });
      V.reveal = ans; V.until = 0; changed(); sfx('right'); await sleep(4500);
    }
    return { rank: rankBy(function (id) { return score[id]; }), val: function (id) { return score[id]; }, label: function (id) { return score[id] + ' pt' + (score[id] > 1 ? 's' : ''); } };
  };
  /* --- Cook chaos --- */
  MG.cook = async function () {
    var res = {}, V = { k: 'cook', done: [], until: Date.now() + 120000 }; mini3d('cook'); G.view = V; changed();
    music('cook', false, 0.35);
    await askAll(ids(), { t: 'cook' }, 120000, null, function (id, v) { if (v && v.ms) { res[id] = v.ms + v.err * 3000; V.done.push([id, res[id], v.err]); sfx('can'); if (V.done.length === 1) sfx('fanfare'); } else V.done.push([id, 0, 0]); changed(); });
    stopMusic();
    var rank = rankBy(function (id) { return res[id] || 1e9; }, false);
    return { rank: rank, val: function (id) { return res[id] ? -res[id] : -1e12; }, label: function (id) { return res[id] ? (res[id] / 1000).toFixed(1) + ' s' : 'pas servi'; } };
  };
  /* --- Galop 1 : 4 Bilal à cheval, une mise par joueur, chaque cheval a la même chance --- */
  var RIDERS = [
    { k: 'shark', n: 'Shark Bilal', d: 'Le financier', o: 2.2 },
    { k: 'dj', n: 'DJ Schneck', d: 'La teinture blonde', o: 2.8 },
    { k: 'ousmane', n: 'Ousmane Chihuailaf', d: 'La daronne', o: 3.5 },
    { k: 'gary', n: 'Gary Sanchez', d: 'Le SDF', o: 4.5 },
    { k: 'lalbi', n: 'Lalbi', d: 'Bilal à l\'envers', o: 6 }
  ];
  MG.galop = async function () {
    var rid = shuffle(RIDERS); // les 5 courent, dans un ordre de couloirs au hasard
    var bets = {}, V = { k: 'galop', phase: 'bet', riders: rid, bets: bets, voted: [], until: Date.now() + 60000, seed: 1 + rnd(9999) };
    mini3d('galop'); G.view = V; changed(); stopMusic(); needMusic('galop1'); // pas de musique pendant les paris
    function left() { return V.until - Date.now(); }
    function seen(id) { if (V.voted.indexOf(id) < 0) V.voted.push(id); changed(); }
    var opts = rid.map(function (r, i) { return [i, r.n + ' · cote ' + String(r.o).replace('.', ',')]; });
    await Promise.all(ids().map(async function (id) {
      var p = P(id);
      if (p.cans <= 0) { seen(id); return; }
      while (left() > 800) {
        var prev = bets[id];
        var o = +(await askT(id, { t: 'choice', title: prev ? 'Modifier ta mise : quel cavalier ?' : 'Galop 1 : sur qui tu mises ?', sub: 'Une seule mise. Gain = mise × cote, arrondi au-dessus.', opts: opts.concat([[-1, prev ? 'Annuler ma mise' : 'Je ne mise pas']]) }, left(), prev ? prev[0] : -1));
        if (!(o >= 0)) { delete bets[id]; seen(id); break; }
        if (left() <= 800) { if (!prev) bets[id] = [o, Math.min(3, p.cans)]; seen(id); break; }
        var def = prev ? Math.min(prev[1], p.cans) : Math.min(3, p.cans);
        var st = await askT(id, { t: 'num', title: 'Ta mise sur ' + rid[o].n, sub: 'Tu as ' + p.cans + ' canettes.', min: 1, max: p.cans, step: 1, def: def }, left(), def);
        bets[id] = [o, Math.max(1, Math.min(p.cans, Math.round(+st || def)))]; seen(id);
        if (left() <= 800) break;
        var b = bets[id];
        var c = await askT(id, { t: 'choice', title: 'Ta mise : ' + b[1] + ' 🥫 sur ' + rid[b[0]].n, sub: 'Tu peux la modifier jusqu\'au départ.', opts: [['ok', '✅ C\'est bon'], ['edit', '✏️ Modifier ma mise']], cols: 2 }, left(), 'ok');
        if (c !== 'edit') break;
      }
    }));
    Object.keys(bets).forEach(function (id) { var p = P(id), b = bets[id]; b[1] = Math.max(1, Math.min(p.cans, b[1])); p.cans -= b[1]; });
    /* présentation façon 100 m à la télé : gros plan sur chaque cavalier */
    V.until = 0; V.phase = 'intro';
    /* le son de la course démarre 8 s avant le départ : à sa 8e seconde, les chevaux partent */
    for (var i = 0; i < rid.length; i++) {
      V.i = i; changed(); sfx('event');
      if (i === rid.length - 3) { await sleep(1000); music('galop1', true, 1); await sleep(2000); } else await sleep(3000);
    }
    /* la course : chaque cheval a la même chance de gagner */
    V.win = rnd(rid.length); V.phase = 'race'; V.i = -1; changed();
    await sleep(19500);
    V.phase = 'end'; changed(); stopMusic(); sfx('fanfare'); await sleep(4200);
    var w = rid[V.win];
    var rows = ids().map(function (id) {
      var b = bets[id]; if (!b) return [id, 'pas misé', ''];
      if (b[0] === V.win) { var g = Math.ceil(b[1] * w.o); addCans(P(id), g, 'Galop 1'); return [id, b[1] + ' sur ' + rid[b[0]].n, '+' + g + ' 🥫']; }
      return [id, b[1] + ' sur ' + rid[b[0]].n, 'perdu'];
    });
    rows.sort(function (a, b) { return (parseInt(b[2].slice(1)) || 0) - (parseInt(a[2].slice(1)) || 0); });
    return { rows: rows };
  };
  /* --- Pablo Pronos --- */
  MG.pronos = async function () {
    var bets = {}, V = { k: 'pronos', phase: 'bet', bets: bets, voted: [], until: Date.now() + 60000 }; mini3d('pronos'); G.view = V; changed();
    music('pmu', false, 0.5);
    /* phase de mise : chacun peut modifier sa mise jusqu'au coup d'envoi ; les canettes ne partent qu'à ce moment-là, sans bruitage */
    function left() { return V.until - Date.now(); }
    function seen(id) { if (V.voted.indexOf(id) < 0) V.voted.push(id); changed(); }
    var oddsOpts = ODDS.map(function (o, i) { return [i, o[0] + ' · cote ' + String(o[1]).replace('.', ',')]; });
    await Promise.all(ids().map(async function (id) {
      var p = P(id);
      if (p.cans <= 0) { seen(id); return; }
      while (left() > 800) {
        var prev = bets[id];
        var o = +(await askT(id, { t: 'choice', title: prev ? 'Modifier ta mise : quel prono ?' : 'FC Circoncis – FC Prépuce : ton prono ?', sub: 'Gain = mise × cote, arrondi au-dessus. Tu peux changer jusqu\'au coup d\'envoi.', opts: oddsOpts.concat([[-1, prev ? 'Annuler ma mise' : 'Je ne mise pas']]) }, left(), prev ? prev[0] : -1));
        if (!(o >= 0)) { delete bets[id]; seen(id); break; }
        if (left() <= 800) { if (!prev) bets[id] = [o, Math.min(3, p.cans)]; seen(id); break; }
        var def = prev ? Math.min(prev[1], p.cans) : Math.min(3, p.cans);
        var st = await askT(id, { t: 'num', title: 'Ta mise sur ' + ODDS[o][0], sub: 'Tu as ' + p.cans + ' canettes.', min: 1, max: p.cans, step: 1, def: def }, left(), def);
        bets[id] = [o, Math.max(1, Math.min(p.cans, Math.round(+st || def)))]; seen(id);
        if (left() <= 800) break;
        var b = bets[id];
        var c = await askT(id, { t: 'choice', title: 'Ta mise : ' + b[1] + ' 🥫 sur ' + ODDS[b[0]][0], sub: 'Tu peux la modifier jusqu\'au coup d\'envoi.', opts: [['ok', '✅ C\'est bon'], ['edit', '✏️ Modifier ma mise']], cols: 2 }, left(), 'ok');
        if (c !== 'edit') break;
      }
    }));
    Object.keys(bets).forEach(function (id) { var p = P(id), b = bets[id]; b[1] = Math.max(1, Math.min(p.cans, b[1])); p.cans -= b[1]; });
    V.phase = 'match'; V.min = 0; V.sp = 0; V.so = 0; V.until = 0; changed(); sfx('buzzer');
    for (var m = 1; m <= 90; m++) {
      V.min = m; V.banner = null;
      var team = Math.random() < 0.018 ? 'PSG' : Math.random() < 0.015 ? 'OM' : null;
      if (team) {
        if (team === 'PSG') V.sp++; else V.so++;
        V.banner = 'BUT DU ' + (team === 'PSG' ? 'FC CIRCONCIS' : 'FC PRÉPUCE') + ' !'; changed();
        stopMusic(); await needMusic('but'); if (window.PakaSFX) window.PakaSFX.music('but', true, 1.1);
        await sleep(2500);
        if (Math.random() < 0.25) { V.banner = 'VAR · vérification…'; changed(); await sleep(1800); if (team === 'PSG') V.sp--; else V.so--; V.banner = 'BUT ANNULÉ · hors-jeu'; changed(); sfx('wrong'); await sleep(1500); }
        else await sleep(2800);
        V.banner = null; music('pmu', false, 0.5);
      }
      changed(); await sleep(1000);
    }
    var res = V.sp > V.so ? 0 : V.sp === V.so ? 1 : 2;
    V.phase = 'end'; V.res = res; changed(); sfx('buzzer'); await sleep(2500);
    var rows = ids().map(function (id) {
      var b = bets[id]; if (!b) return [id, 'pas misé', ''];
      if (b[0] === res) { var g = Math.ceil(b[1] * ODDS[res][1]); addCans(P(id), g, 'Pablo Pronos'); return [id, b[1] + ' sur ' + ODDS[b[0]][0], '+' + g + ' 🥫']; }
      return [id, b[1] + ' sur ' + ODDS[b[0]][0], 'perdu'];
    });
    rows.sort(function (a, b) { return (parseInt(b[2].slice(1)) || 0) - (parseInt(a[2].slice(1)) || 0); });
    return { rows: rows };
  };

  /* ---------- vues des mini-jeux ---------- */
  function votedRow(v, list) { return '<div class="rowc" style="margin-top:.6em">' + (list || G.players.map(function (p) { return p.id; })).map(function (id) { var p = P(id), ok = v.voted && v.voted.indexOf(id) >= 0; return '<span style="opacity:' + (ok ? 1 : .3) + '">' + av(p) + '</span>'; }).join('') + '</div>'; }
  function timer(v) { return v.until ? ' · <b class="tmr" data-u="' + v.until + '">' + Math.max(0, Math.ceil((v.until - Date.now()) / 1000)) + ' s</b>' : ''; }
  var STAGES = ['Ael est frais', '👀 Regard vitreux', '🗣️ « Mon reuf… mon reuf… »', '🥴 Il marche de travers et tombe partout', '😤 « Nique ta mère ! »', '🤮 BEURK !'];
  /* les mini-jeux se jouent en 3D : ici, seulement l'habillage par-dessus la scène */
  function hud(title, sub, inner) { return '<div class="hud3"><div class="hud3t"><div class="pill">' + title + '</div>' + (sub ? '<div class="h2 sh">' + sub + '</div>' : '') + '</div>' + (inner || '') + '</div>'; }
  function hudBottom(html) { return '<div class="hud3b">' + html + '</div>'; }
  var MG_VIEWS = {
    dingo: function (v) {
      var cur = P(v.cur), st = v.vomit ? 5 : v.stage;
      return hud('Ael Dingo · manche ' + v.manche + ' / 4', '', '<div class="hud3r card"><div class="bun" style="font-size:2.4em;color:#FFD36B">🥃 ' + v.total + '</div><div class="sub">shots cette manche</div></div>' +
        hudBottom('<div class="h2 sh" style="color:' + (st >= 4 ? '#FF4D5E' : '#FFD36B') + '">' + (v.done ? 'Dernier debout !' : STAGES[st]) + '</div>' +
          (v.vomit ? '<div class="sub sh">' + esc(P(v.vomit).n) + ' a donné le shot de trop : éliminé !</div>' : cur ? '<div class="sub sh">' + (v.last ? '+' + v.last.n + ' 🥃 par ' + esc(P(v.last.id).n) + ' · ' : '') + 'au tour de <b>' + esc(cur.n) + '</b></div>' : '')));
    },
    piscine: function (v) {
      var top = v.count ? '<div class="bun sh" style="position:absolute;left:0;right:0;top:38%;text-align:center;font-size:6em;color:#FFD36B">' + esc(v.count) + '</div>' : '';
      var sub = v.msg ? esc(v.msg) : v.wave ? 'Les vagues poussent tout le monde dehors !' : 'Charge les autres pour les jeter à l\'eau';
      return hud('Pool party · ' + v.alive.length + ' barque' + (v.alive.length > 1 ? 's' : '') + (v.left ? ' · ' + (v.wave ? 'fin' : 'vagues') + ' dans ' + v.left + ' s' : ''), sub,
        top + hudBottom('<div class="rowc">' + G.players.map(function (p) { var ok = v.alive.indexOf(p.id) >= 0; return '<span style="opacity:' + (ok ? 1 : .3) + '">' + av(p) + '</span>'; }).join('') + '</div><div class="sub sh" style="font-size:.85em">' + (Object.keys(G.claims).length < G.players.length ? 'Les joueurs sans téléphone sont pilotés par la TV' : 'Pilote ta barque avec ton téléphone') + '</div>'));
    },
    schlass: function (v) {
      if (v.intro) return hud('Le Suédois', '');
      var msg = v.end ? 'Les survivants : ' + (v.alive.length ? v.alive.map(function (id) { return esc(P(id).n); }).join(', ') : 'personne !') : v.sw ? 'Le Suédois frappe à la porte ' + v.sw + ' !' : v.doors ? 'Le Suédois monte l\'escalier…' : 'Cachez-vous derrière une porte !';
      return hud('Le Suédois · manche ' + v.round + ' / 3' + timer(v), msg, (v.doors || v.end ? '' : hudBottom(votedRow(v, v.alive))));
    },
    quiz: function (v) {
      var q = v.q, R = v.reveal;
      if (v.yo) {
        var face = function (k) {
          var yo = v.yo === k, col = k === 'A' ? '#4DA3FF' : '#FF3E8A';
          return '<div class="card" style="display:flex;flex-direction:column;align-items:center;gap:.3em;padding:.8em 1.4em;border-color:' + col + '"><b class="bun" style="color:' + col + ';font-size:1.6em">' + k + '</b>' +
            '<img src="mii/' + (yo ? 'yohan' : 'mbappe') + '.svg" style="width:11em;height:11em;border-radius:50%;background:#1A1D33">' +
            (R ? '<div class="h2" style="color:' + (yo ? '#7BE36B' : '#FFD36B') + '">' + (yo ? 'Yohan' : 'Mbappé') + '</div>' : '<div class="h2">' + (k === 'A' ? 'À gauche' : 'À droite') + '</div>') + '</div>';
        };
        var badN = R ? R.bad.map(function (id) { return P(id) ? P(id).n : id; }) : [];
        return hud('Mbappé ou Yohan' + timer(v), 'Lequel est Yohan ?',
          '<div style="position:absolute;top:5.5em;left:50%;transform:translateX(-50%);display:flex;gap:4em;align-items:center">' + face('A') + face('B') + '</div>' +
          hudBottom(R ? (badN.length ? '<div class="h2 sh" style="color:#FF4D5E">Raciste détecté : ' + esc(badN.join(', ')) + ' · −2 points</div>' : '<div class="h2 sh" style="color:#7BE36B">Personne ne les a confondus 👏</div>') + '<div class="sub sh">Bonne réponse : +1 point</div>'
            : '<div class="sub sh">' + v.voted.length + ' / ' + G.players.length + ' ont voté · mauvaise réponse = −2 points</div>'));
      }
      function opt(k, txt, list) { return '<div class="card qopt" style="border-color:' + (k === 'A' ? '#4DA3FF' : '#FF3E8A') + '"><b class="bun" style="color:' + (k === 'A' ? '#4DA3FF' : '#FF3E8A') + ';font-size:1.6em">' + k + '</b> ' + esc(txt) + (R ? '<div class="bun" style="margin-top:.3em">' + list.length + ' vote' + (list.length > 1 ? 's' : '') + '</div>' : '') + '</div>'; }
      return hud('Blind Test raciste · question ' + (10 - v.i) + timer(v), esc(q[0]),
        '<div class="hud3b" style="flex-direction:row;align-items:flex-end;justify-content:space-between">' + opt('A', q[1], R ? R.A : []) + (R ? '' : '<div class="sub sh" style="align-self:center">' + v.voted.length + ' / ' + G.players.length + ' ont voté</div>') + opt('B', q[2], R ? R.B : []) + '</div>');
    },
    unpop: function (v) {
      if (v.phase === 'write') return hud('Unpopular Opinion' + timer(v), 'Écrivez votre opinion', hudBottom('<div class="sub sh">Sur vos téléphones · anonyme jusqu\'au vote</div>' + votedRow(v)));
      var a = P(v.author);
      return hud('Unpopular Opinion · ' + (v.i + 1) + ' / ' + v.n + timer(v), '', '<div class="card" style="position:absolute;top:4.2em;left:50%;transform:translateX(-50%);max-width:60%"><div class="h2" style="line-height:1.3">« ' + esc(v.text) + ' »</div></div>' +
        hudBottom(v.phase === 'reveal' ? '<div class="h2 sh">C\'était ' + esc(a.n) + ' !</div><div class="sub sh">👍 ' + v.yes.length + ' d\'accord · 👎 ' + v.no.length + ' pas d\'accord</div><div class="sub sh" style="color:#FFD36B">' + (v.maj ? '+1 point pour ceux qui ont voté ' + (v.maj === 'y' ? '👍' : '👎') : 'Égalité : personne ne marque') + '</div>' : '<div class="sub sh">' + v.voted.length + ' ont voté · auteur caché</div>'));
    },
    cri: function (v) {
      var c = v.c, R = v.reveal;
      return hud('Le Cri · manche ' + (v.r + 1) + ' / 2' + timer(v), esc(c.who) + (R ? '' : ' · une seule écoute'),
        '<div class="hud3b"><div class="hud3g">' + c.opts.map(function (o, i) {
          var n = R ? Object.keys(R).filter(function (id) { return R[id][0] === i; }).length : 0;
          return '<div class="card" style="max-width:none;padding:.5em .8em;text-align:left;border-color:' + (R && i === c.ok ? '#7BE36B' : '#2A2D48') + '"><b class="bun">' + 'ABCD'[i] + '</b> ' + esc(o) + (R ? ' · <b>' + n + '</b>' : '') + '</div>';
        }).join('') + '</div>' + (R ? '' : '<div class="sub sh">' + v.voted.length + ' / ' + G.players.length + ' ont répondu · réponses cachées</div>') + '</div>');
    },
    cook: function (v) {
      var recette = '<div class="card" style="position:absolute;left:1.2em;top:18.6em;max-width:15em;padding:.5em .9em;text-align:left"><div class="bun" style="color:#FFD36B;font-size:1em;margin-bottom:.2em">🍳 La recette</div>' +
        COOK_OK.map(function (x) { return '<div class="sub" style="font-size:.95em;margin:.05em 0">' + x[0] + ' ' + esc(x[1]) + '</div>'; }).join('') + '</div>';
      return hud('Cook chaos' + timer(v), 'Reproduisez le plat', recette + hudBottom('<div class="sub sh">Sur vos téléphones · 7 ingrédients · chaque erreur = +3 s · chassez les cafards, le rat mange vos ingrédients</div>'));
    },
    galop: function (v) {
      var R = v.riders || [];
      function who(i) { return Object.keys(v.bets || {}).filter(function (id) { return v.bets[id][0] === i && P(id); }).map(function (id) { return av(P(id)); }).join(''); }
      var cards = '<div class="rowc">' + R.map(function (r, i) { var hl = (v.phase === 'end' && i === v.win) || (v.phase === 'intro' && i === v.i); return '<div class="card" style="padding:.35em .9em;border-color:' + (hl ? '#7BE36B' : '#2A2D48') + '"><b class="bun">' + esc(r.n) + '</b> · ' + String(r.o).replace('.', ',') + '</div>'; }).join('') + '</div>';
      if (v.phase === 'bet') return hud('Galop 1' + timer(v), 'Faites vos jeux', hudBottom(cards + '<div class="sub sh">Une seule mise par personne · gain = mise × cote</div>' + votedRow(v)));
      if (v.phase === 'intro') { var r = R[v.i] || {}; return hud('Galop 1 · présentation des concurrents', '', hudBottom('<div class="card" style="text-align:left;display:inline-block;padding:.5em 1.2em;border-color:#FFD36B"><div class="sub">Couloir ' + (v.i + 1) + ' · cote ' + String(r.o || '').replace('.', ',') + '</div><div class="bun" style="font-size:2.2em;color:#FFD36B">' + esc(r.n || '') + '</div><div class="sub">' + esc(r.d || '') + (who(v.i) ? ' · ses parieurs : ' + who(v.i) : ' · personne n\'a misé sur lui') + '</div></div>')); }
      if (v.phase === 'race') return hud('Galop 1 · la course', '', hudBottom(cards));
      var wr = R[v.win] || {}; return hud('Galop 1 · 🏁 ' + esc(wr.n || '') + ' gagne !', '', hudBottom(cards));
    },
    pronos: function (v) {
      var odds = '<div class="rowc">' + ODDS.map(function (o, i) { var lead = v.phase !== 'bet' && ((i === 0 && v.sp > v.so) || (i === 1 && v.sp === v.so) || (i === 2 && v.so > v.sp)); return '<div class="card" style="padding:.4em 1em;border-color:' + (lead ? '#7BE36B' : '#2A2D48') + '"><b class="bun">' + o[0] + '</b> · ' + String(o[1]).replace('.', ',') + '</div>'; }).join('') + '</div>';
      if (v.phase === 'bet') return hud('Pablo Pronos · FC Circoncis – FC Prépuce' + timer(v), 'Faites vos jeux', hudBottom(odds + '<div class="sub sh">On mise ses canettes · gain = mise × cote</div>'));
      return hud('Pablo Pronos · City de Saint-Jacques · ' + (v.phase === 'end' ? 'FIN DU MATCH' : v.min + '\''), '', '<div class="score3 bun">FC Circoncis ' + v.sp + ' – ' + v.so + ' FC Prépuce</div>' + hudBottom(odds));
    }
  };

  /* classement final : les places se dévoilent une par une, de la dernière à la 3e, puis le duel des deux derniers */
  function rankStats(p) { return '📦 ' + p.packs + ' · 🏆 ' + (p.mw || 0) + ' · 🥫 ' + p.cans; }
  async function revealRanks(rank) {
    var n = rank.length; if (n < 2) return;
    G.cur = null; G.msg = 'Classement final… regardez la TV';
    G.view = { k: 'reveal', shown: [], n: n, title: 'Le classement final', sub: 'Les places se dévoilent… en commençant par la fin.' }; changed(); sfx('event'); await sleep(3200);
    for (var i = n - 1; i >= 2; i--) {
      G.view = { k: 'reveal', shown: rank.slice(i + 1), n: n, title: (i + 1) + 'e place…', sub: '🥁', wait: true }; changed(); sfx('tick'); await sleep(700); sfx('tick'); await sleep(700); sfx('tick'); await sleep(900);
      G.view = { k: 'reveal', shown: rank.slice(i), n: n, title: (i + 1) + 'e place', sub: esc(P(rank[i]).n) }; changed(); sfx(i === n - 1 ? 'sad' : 'stamp'); await sleep(i === n - 1 ? 2800 : 2200);
    }
    var A = P(rank[0]), B = P(rank[1]);
    var duo = [A, B].sort(function () { return Math.random() - 0.5; });
    G.view = { k: 'reveal', shown: rank.slice(2), n: n, duel: duo.map(function (q) { return q.id; }), title: 'Plus que deux…', sub: 'L\'un des deux gagne le Pakathon' }; changed(); sfx('event'); await sleep(3500);
    G.view.sub = '🥁 Et le vainqueur est…'; changed();
    for (var t = 0; t < 8; t++) { sfx('tick'); await sleep(380 - t * 25); }
    await sleep(600);
  }
  async function endGame() {
    stopMusic(); G.cur = null;
    var rank = ids().sort(function (a, b) { var A = P(a), B = P(b); return (b === G.winner) - (a === G.winner) || B.packs - A.packs || (B.mw || 0) - (A.mw || 0) || B.cans - A.cans; });
    var byPoints = !G.winner && rank.length > 0; if (byPoints) G.winner = rank[0];
    clear3d(); await revealRanks(rank);
    if (G.winner) mount3d({ mode: 'finale', players: [], ranking: rank.map(function (id) { var p = P(id); return { name: p.n, color: p.c }; }), onBoom: function () { sfx('boom'); } });
    else clear3d();
    G.phase = 'end'; G.msg = G.winner ? P(G.winner).n + ' gagne le Pakathon !' : 'Tout le monde perd'; G.view = { k: 'end', win: G.winner, rank: rank, btn: true, pts: byPoints };
    sfx('fanfare'); changed();
  }
  /* ---------- pause ---------- */
  function setPause(on) {
    if (!G || G.phase !== 'game' || paused === on) return;
    paused = on;
    if (on) { pausedAt = Date.now(); sfx('tick'); }
    else { var d = Date.now() - pausedAt; if (G.view && G.view.until) G.view.until += d; sfx('right'); }
    changed();
  }
  function backToMenu() {
    EP++; paused = false; waits = []; pend = {};
    restart(); toast('Partie arrêtée · retour à la salle d\'attente');
  }
  function restart() { var claims = G.claims, opts = G.opts; G = newState(); G.claims = claims; G.opts = opts; clear3d(); mount3d({ players: [] }); music('menu', false, 0.8); changed(); }

  /* =====================================================================
     DEMANDES : affichage commun (téléphone et panneau TV)
     ===================================================================== */
  function buildPrompt(spec, send, compact) {
    var box = document.createElement('div'); box.style.display = 'flex'; box.style.flexDirection = 'column'; box.style.gap = '10px';
    if (spec.t === 'cook') return cookGame(send);
    if (spec.t === 'ticket') return ticketGame(spec, send, compact);
    if (spec.t === 'boat') return boatPad(send, compact);
    if (spec.title) box.appendChild(el('<div class="ptitle"' + (compact ? ' style="font-size:16px"' : '') + '>' + esc(spec.title) + '</div>'));
    if (spec.sub && !compact) box.appendChild(el('<div class="psub">' + esc(spec.sub) + '</div>'));
    var sent = false;
    function go(v) { if (sent) return; sent = true; box.querySelectorAll('button,input,textarea').forEach(function (b) { b.disabled = true; }); box.appendChild(el('<div class="psub" style="color:#7BE36B">✓ C\'est envoyé</div>')); send(v); }
    if (spec.t === 'choice') {
      var g = el('<div class="opts"></div>'); if (spec.cols) g.style.gridTemplateColumns = 'repeat(' + spec.cols + ',1fr)';
      spec.opts.forEach(function (o) {
        var b = el('<button class="opt' + (o[3] ? ' hl' : '') + '"' + (compact ? ' style="min-height:40px;font-size:14px;padding:8px 10px"' : '') + '>' + esc(o[1]) + (o[4] ? '<span class="pr">' + esc(o[4]) + '</span>' : '') + '</button>');
        if (o[2]) b.disabled = true; b.onclick = function () { go(o[0]); }; g.appendChild(b);
      });
      box.appendChild(g);
    } else if (spec.t === 'num') {
      var val = spec.def, nb = el('<div class="numbox"><button>−</button><b>' + val + '</b><button>+</button></div>'), bs = nb.querySelectorAll('button');
      var upd = function (d) { val = Math.max(spec.min, Math.min(spec.max, val + d)); nb.querySelector('b').textContent = val; };
      bs[0].onclick = function () { upd(-spec.step); }; bs[1].onclick = function () { upd(spec.step); };
      box.appendChild(nb);
      var ok = el('<button class="opt hl">Valider</button>'); ok.onclick = function () { go(val); }; box.appendChild(ok);
    } else if (spec.t === 'text') {
      var ta = el('<textarea rows="3" maxlength="' + (spec.max || 140) + '" placeholder="Écris ici…"></textarea>'); box.appendChild(ta);
      var ok2 = el('<button class="opt hl">Envoyer</button>'); ok2.onclick = function () { if (ta.value.trim()) go(ta.value.trim()); }; box.appendChild(ok2);
    }
    return box;
  }

  /* manette de barque : joystick + coup de rame */
  function boatPad(send, compact) {
    var box = el('<div class="boatpad"><div class="ptitle" style="font-size:20px">Ta barque</div><div class="psub">Glisse le rond pour ramer, puis FONCE sur les autres pour les jeter à l\'eau.</div><div class="joy"><div class="knob"></div></div><button class="opt hl fonce">💥 FONCER !</button></div>');
    var joy = box.querySelector('.joy'), knob = box.querySelector('.knob'), fb = box.querySelector('.fonce');
    var cur = { jx: 0, jy: 0, b: 0 }, lastS = '', lastT = 0, done = false, ready = Date.now(), touchId = null;
    var trail = null;
    function push(force) { var s = cur.jx + ',' + cur.jy + ',' + cur.b, now = Date.now(); if (s === lastS && !force) return; if (!force && now - lastT < 90) { if (!trail) trail = setTimeout(function () { trail = null; if (!done) push(); }, 95); return; } lastS = s; lastT = now; send({ jx: cur.jx, jy: cur.jy, b: cur.b }); }
    function setJ(cx, cy) { var r = joy.getBoundingClientRect(), R = r.width / 2, dx = (cx - r.left - R) / R, dy = (cy - r.top - R) / R, L = Math.hypot(dx, dy); if (L > 1) { dx /= L; dy /= L; } cur.jx = Math.round(dx * 10) / 10; cur.jy = Math.round(dy * 10) / 10; knob.style.transform = 'translate(' + (dx * R * 0.7) + 'px,' + (dy * R * 0.7) + 'px)'; push(); }
    function rel() { cur.jx = cur.jy = 0; knob.style.transform = ''; push(true); }
    joy.addEventListener('pointerdown', function (e) { touchId = e.pointerId; try { joy.setPointerCapture(e.pointerId); } catch (x) {} setJ(e.clientX, e.clientY); e.preventDefault(); });
    joy.addEventListener('pointermove', function (e) { if (e.pointerId === touchId) setJ(e.clientX, e.clientY); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { joy.addEventListener(n, function (e) { if (e.pointerId === touchId) { touchId = null; rel(); } }); });
    function charge() { var q = Math.min(1, (Date.now() - ready) / 2600); fb.disabled = q < 1; fb.textContent = q < 1 ? 'Recharge… ' + Math.round(q * 100) + ' %' : '💥 FONCER !'; }
    fb.onclick = function () { if (fb.disabled) return; cur.b = 1; push(true); cur.b = 0; ready = Date.now(); charge(); setTimeout(function () { push(true); }, 150); };
    var tm = setInterval(function () { if (!done) charge(); }, 200);
    box.destroy = function () { done = true; clearInterval(tm); };
    if (compact) { box.querySelector('.psub').textContent = 'Glisse le rond, puis FONCE.'; }
    return box;
  }

  /* Cook chaos sur la manette : 15 ingrédients, cafards à chasser, rat qui mange un ingrédient */
  function ticketGame(spec, send, compact) {
    var t = spec.tk, mult = spec.mult || 1, sent = false, left = 5;
    var cardH = function (c) { var red = /[♥♦]/.test(c); return '<span class="tkc" style="color:' + (red ? '#D8213B' : '#111') + '">' + esc(c) + '</span>'; };
    var zone = function (inner, cls) { return '<div class="tkz ' + (cls || '') + '"><div class="tki">' + inner + '</div><canvas></canvas></div>'; };
    var hands = t.hands.map(function (h, i) { return zone('<div class="tkn">Jeu ' + (i + 1) + '</div><div>' + h.c.map(cardH).join('') + '</div><b class="tkv">' + h.v + '</b><div class="tkg">' + (h.pack ? '💎 1 PACK' : '🥫 ' + h.g * mult) + '</div>'); }).join('');
    var box = el('<div class="tk"' + (compact ? ' style="transform:scale(.8);transform-origin:top center"' : '') + '><div class="tkt">BLACK JACK <small>à gratter</small></div>' +
      '<div class="tkr">Un jeu plus fort que la BANQUE = tu gagnes son gain. 21 = gain ×2.</div>' + zone('<div class="tkn">BANQUE</div><div>' + t.bc.map(cardH).join('') + '</div><b class="tkv">' + t.B + '</b>', 'bank') +
      '<div class="tkh">' + hands + '</div><div class="tkm psub">Gratte avec le doigt</div></div>');
    var msg = box.querySelector('.tkm');
    function finish() {
      if (sent) return; sent = true;
      var tot = 0, jack = false; t.hands.forEach(function (h) { if (h.pack) jack = true; else if (h.win) tot += h.g * (h.v === 21 ? 2 : 1) * mult; });
      msg.innerHTML = '<b style="color:' + (jack ? '#3EE6E0' : tot ? '#7BE36B' : '#FF4D5E') + ';font-size:18px">' + (jack ? '💎 JACKPOT : UN PACK !' : tot ? 'Gagné : +' + tot + ' 🥫' : 'Perdu… 🍺') + '</b><br>Regarde la TV';
      setTimeout(function () { send({ done: 1 }); }, 900);
    }
    box.querySelectorAll('.tkz').forEach(function (z) {
      var cv = z.querySelector('canvas'), g = null, down = false, cleared = false, n = 0, lx = null, ly = null;
      function setup() { var r = z.getBoundingClientRect(); if (!r.width) { requestAnimationFrame(setup); return; } cv.width = Math.round(r.width); cv.height = Math.round(r.height); g = cv.getContext('2d');
        var gr = g.createLinearGradient(0, 0, cv.width, cv.height); gr.addColorStop(0, '#B8BCC8'); gr.addColorStop(0.5, '#E4E7EE'); gr.addColorStop(1, '#9EA3B0'); g.fillStyle = gr; g.fillRect(0, 0, cv.width, cv.height);
        g.fillStyle = 'rgba(60,64,80,.55)'; g.font = '900 ' + Math.max(12, Math.round(cv.height / 5)) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('GRATTE', cv.width / 2, cv.height / 2); }
      requestAnimationFrame(setup);
      function reveal() { if (cleared) return; cleared = true; cv.style.transition = 'opacity .3s'; cv.style.opacity = 0; setTimeout(function () { cv.style.display = 'none'; }, 320); left--; if (left <= 0) finish(); }
      function scratch(e) { if (!g || cleared) return; var r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * cv.width / r.width, y = (e.clientY - r.top) * cv.height / r.height;
        var rad = Math.max(16, cv.height / 5); g.globalCompositeOperation = 'destination-out'; g.lineCap = 'round'; g.lineWidth = rad * 2;
        g.beginPath(); if (lx == null) { g.arc(x, y, rad, 0, 6.3); g.fill(); } else { g.moveTo(lx, ly); g.lineTo(x, y); g.stroke(); } lx = x; ly = y;
        if (++n % 4 === 0) { var d = g.getImageData(0, 0, cv.width, cv.height).data, c = 0, tot = 0; for (var i = 3; i < d.length; i += 64) { tot++; if (d[i] < 40) c++; } if (c / tot > 0.45) reveal(); } }
      cv.addEventListener('pointerdown', function (e) { down = true; try { cv.setPointerCapture(e.pointerId); } catch (x) {} scratch(e); e.preventDefault(); });
      cv.addEventListener('pointermove', function (e) { if (down) { scratch(e); e.preventDefault(); } });
      cv.addEventListener('pointerup', function () { down = false; lx = null; }); cv.addEventListener('pointercancel', function () { down = false; lx = null; });
    });
    return box;
  }
  function cookGame(send) {
    var all = shuffle(COOK_OK.map(function (x) { return [x[0], x[1], 1]; }).concat(COOK_KO.map(function (x) { return [x[0], x[1], 0]; })));
    var inBowl = {}, err = 0, roaches = 0, t0 = Date.now(), done = false, timers = [];
    var box = el('<div class="cook"><div class="ptitle" style="font-size:20px">Reproduis le plat de la TV</div><div class="rec" style="display:flex;flex-wrap:wrap;gap:4px;margin:4px 0 2px">' + COOK_OK.map(function (x) { return '<span data-r="' + x[0] + '" style="font-size:12px;padding:2px 7px;border-radius:10px;background:#2A2D48;color:#F2EFE6">' + x[0] + ' ' + esc(x[1]) + '</span>'; }).join('') + '</div><div class="psub" data-m></div><div class="bowl"></div><div class="ings"></div><button class="opt hl" data-s>Servir !</button></div>');
    var bowl = box.querySelector('.bowl'), ings = box.querySelector('.ings'), msg = box.querySelector('[data-m]'), serve = box.querySelector('[data-s]');
    function count() { return Object.keys(inBowl).length; }
    function upd() {
      bowl.querySelectorAll('.e').forEach(function (e) { e.remove(); });
      Object.keys(inBowl).forEach(function (k) { var s = document.createElement('span'); s.className = 'e'; s.textContent = k; bowl.appendChild(s); });
      ings.querySelectorAll('.ing').forEach(function (b) { var k = b.getAttribute('data-k'); b.classList.toggle('in', !!inBowl[k]); });
      box.querySelectorAll('[data-r]').forEach(function (r) { var on = !!inBowl[r.getAttribute('data-r')]; r.style.background = on ? '#2ECC71' : '#2A2D48'; r.style.color = on ? '#04210F' : '#F2EFE6'; });
      serve.disabled = count() < 7 || roaches > 0;
      serve.textContent = roaches > 0 ? 'Retire les cafards d\'abord' : count() < 7 ? count() + ' / 7 ingrédients' : 'Servir !';
      if (!msg.textContent || msg.getAttribute('data-auto')) { msg.setAttribute('data-auto', 1); msg.textContent = 'Erreurs : ' + err + ' (+' + (err * 3) + ' s)'; }
    }
    all.forEach(function (x) {
      var b = el('<button class="ing" data-k="' + x[0] + '"><span>' + x[0] + '</span>' + esc(x[1]) + '</button>');
      b.onclick = function () {
        if (done) return;
        if (!x[2]) { err++; b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); try { if (navigator.vibrate) navigator.vibrate(80); } catch (e) {} }
        else { inBowl[x[0]] = 1; b.classList.remove('eaten'); }
        upd();
      };
      ings.appendChild(b);
    });
    function roach() {
      if (done || roaches >= 4) return; roaches++;
      var r = el('<span class="roach">🪳</span>'); r.style.left = (10 + rnd(75)) + '%'; r.style.top = (10 + rnd(60)) + '%';
      r.onclick = function (e) { e.stopPropagation(); r.remove(); roaches--; upd(); };
      bowl.appendChild(r); upd();
    }
    function rat() {
      if (done) return; var ks = Object.keys(inBowl); if (!ks.length) return;
      var k = ks[rnd(ks.length)]; delete inBowl[k];
      var r = el('<span class="rat">🐀</span>'); bowl.appendChild(r); setTimeout(function () { r.remove(); }, 1700);
      var b = ings.querySelector('[data-k="' + k + '"]'); if (b) b.classList.add('eaten');
      upd();
    }
    timers.push(setInterval(roach, 3300), setInterval(rat, 9000));
    serve.onclick = function () { if (done || count() < 7 || roaches) return; done = true; timers.forEach(clearInterval); serve.disabled = true; serve.textContent = '✓ Servi en ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s'; send({ ms: Date.now() - t0, err: err }); };
    box.destroy = function () { done = true; timers.forEach(clearInterval); };
    upd();
    return box;
  }

  /* =====================================================================
     MANETTE (téléphone)
     ===================================================================== */
  var ph = { st: null, me: null, myPeer: null, pick: null, built: null, room: null };
  async function startPhone() {
    try { ph.pick = localStorage.getItem('paka-me'); } catch (e) {}
    app.innerHTML = '<div class="phone"><div class="pbody"><div class="wait"><span class="big2">Connexion…</span>Recherche de l\'écran TV</div></div></div>';
    if (NET && !ph.code) { ph.code = readCode(); if (!ph.code) { askCode(); return; } }
    ph.room = await getRoom('ph');
    if (ph.room && NET) ph.room.onStatus = function (s) { if (!ph.st) renderPhone(); };
    if (!ph.room) { app.innerHTML = '<div class="phone"><div class="pbody"><div class="wait"><span class="big2">Pas de connexion</span>Cette page n\'arrive pas à rejoindre la partie. Demandez au propriétaire de partager l\'artefact avec vous (accès « Contributeur » ou plus), ou jouez sur la TV.</div></div></div>'; return; }
    ph.room.on('state', function (m) { ph.st = m.data; renderPhone(); });
    ph.room.on('join', function (m) { if (m.isMe && m.sameTab) ph.myPeer = m.peer; });
    renderPhone();
  }
  function phonePlayers() { return (ph.st && ph.st.pl || []).map(function (a) { return { id: a[0], n: a[1], c: a[2], cans: a[3], packs: a[4], pos: a[5], f: a[6], guest: a[0] === 'guest' }; }); }
  function join(id, extra) { ph.me = id; try { localStorage.setItem('paka-me', id); } catch (e) {} ph.room.emit('join', Object.assign({ p: id }, extra || {})).catch(function (e) { toastPh('Impossible de rejoindre : demandez un accès « Contributeur » à l\'artefact.'); }); renderPhone(); }
  function toastPh(t) { var b = app.querySelector('.pbody'); if (b) b.insertBefore(el('<div class="psub" style="color:#FF4D5E">' + esc(t) + '</div>'), b.firstChild); }
  function renderPhone() {
    var st = ph.st;
    if (!st) {
      var ns = NET && ph.room ? ph.room.status : '', msg = NET ? (ns === 'pas de TV' ? 'Aucune TV avec le code <b>' + esc(ph.code) + '</b>. Vérifie le code sur la TV.<br><button class="opt" id="ccg" style="margin-top:16px;justify-content:center">Changer de code</button>' : 'Connexion à la TV (code <b>' + esc(ph.code) + '</b>)…') : 'Ouvrez ce même lien sur la TV et touchez « Écran TV ».';
      app.innerHTML = '<div class="phone"><div class="pbody"><div class="wait"><span class="big2">En attente de la TV</span>' + msg + '</div></div></div>'; ph.built = null;
      var cc = document.getElementById('ccg'); if (cc) cc.onclick = function () { location.hash = ''; location.reload(); };
      return;
    }
    var pls = phonePlayers(), mine = ph.me && st.cl[ph.me] && (!ph.myPeer || st.cl[ph.me] === ph.myPeer);
    if (!mine) {
      // reprise automatique après rechargement
      if (ph.pick && !ph.me && pls.some(function (p) { return p.id === ph.pick; }) && !st.cl[ph.pick]) { join(ph.pick); return; }
      // place libérée (téléphone en veille, coupure) : on la reprend tout seul
      if (ph.me && !st.cl[ph.me] && pls.some(function (p) { return p.id === ph.me; })) { if (!ph.rj || Date.now() - ph.rj > 3000) { ph.rj = Date.now(); join(ph.me); } return; }
      ph.built = null;
      var psig = JSON.stringify([st.cl, st.gu, st.ph, pls.map(function (p) { return p.n + p.c + p.f; }), ph.myPeer]);
      if (ph.pickSig === psig && app.querySelector('.pick')) return; ph.pickSig = psig;
      var html = '<div class="phone"><div class="phead"><span class="nm">Choisis ton perso</span></div><div class="pbody"><div class="pick">' + pls.map(function (p) {
        var taken = st.cl[p.id] && st.cl[p.id] !== ph.myPeer;
        return '<button data-id="' + esc(p.id) + '"' + (taken ? ' disabled' : '') + '>' + av(p) + esc(p.n) + (taken ? '<small>déjà pris</small>' : '') + '</button>';
      }).join('') + '</div>' + (st.gu && !st.cl.guest && st.ph === 'lobby' ? '<div class="psub">8e joueur : touche « ' + esc(pls.filter(function (p) { return p.guest; })[0].n) + ' », puis personnalise-le.</div>' : '') + '</div></div>';
      app.innerHTML = html;
      app.querySelectorAll('[data-id]').forEach(function (b) { b.onclick = function () { var id = b.getAttribute('data-id'); if (id === 'guest' && st.ph === 'lobby') guestForm(); else join(id); }; });
      return;
    }
    ph.pickSig = null;
    var me = pls.filter(function (p) { return p.id === ph.me; })[0];
    var spec = st.pr && st.pr[ph.me] != null ? st.pq[st.pr[ph.me]] : null;
    var head = '<div class="phead">' + av(me) + '<span class="nm">' + esc(me.n) + '</span><span class="st">' + (st.ph === 'lobby' ? 'Prêt !' : '🥫 ' + me.cans + ' · 📦 ' + me.packs + '/3<br>case ' + me.pos + (st.r ? ' · tour ' + st.r : '')) + '</span></div>';
    var key = spec ? spec.k : 'w:' + st.m + ':' + st.cur + ':' + st.ph + ':' + me.cans + ':' + me.packs + ':' + me.pos;
    if (ph.built && ph.built.key === key) { var hd = app.querySelector('.phead'); if (hd) hd.outerHTML = head; return; }
    if (ph.built && ph.built.node && ph.built.node.destroy) ph.built.node.destroy();
    app.innerHTML = '<div class="phone">' + head + '<div class="pbody"></div></div>';
    var body = app.querySelector('.pbody'), node;
    if (spec) node = buildPrompt(spec, function (v) { ph.room.emit('input', { p: ph.me, k: spec.k, v: v }).catch(function () { toastPh('Envoi impossible : accès « Contributeur » requis.'); }); }, false);
    else {
      var cur = pls.filter(function (p) { return p.id === st.cur; })[0];
      node = el('<div class="wait"><span class="big2">' + esc(st.ph === 'lobby' ? 'Tu es dans la partie' : st.m || 'Regarde la TV') + '</span>' + (st.ph === 'lobby' ? 'La partie commence quand la TV lance.' : cur && cur.id !== ph.me ? 'Au tour de ' + esc(cur.n) : 'Regarde la TV') + '</div>');
      if (st.ph === 'lobby') { var ch = el('<button class="opt" style="margin-top:20px;justify-content:center">Changer de perso</button>'); ch.onclick = function () { ph.room.emit('leave', {}); ph.me = null; ph.pick = null; try { localStorage.removeItem('paka-me'); } catch (e) {} renderPhone(); }; node.appendChild(ch); }
    }
    body.appendChild(node); ph.built = { key: key, node: node };
  }
  function guestForm() {
    var col = GUEST_COLORS[0], face = GUEST_FACES[0];
    app.innerHTML = '<div class="phone"><div class="phead"><span class="nm">Crée ton perso</span></div><div class="pbody"><div class="ptitle">Ton prénom</div><input type="text" maxlength="14" id="gn" placeholder="Prénom">' +
      '<div class="ptitle">Ta couleur</div><div class="rowc" id="gc">' + GUEST_COLORS.map(function (c) { return '<button data-c="' + c + '" style="width:44px;height:44px;border-radius:50%;background:' + c + ';border:3px solid ' + (c === col ? '#fff' : 'transparent') + '"></button>'; }).join('') + '</div>' +
      '<div class="ptitle">Ta tête</div><div class="rowc" id="gf">' + GUEST_FACES.map(function (f) { return '<button data-f="' + f + '" style="font-size:34px;background:none;opacity:' + (f === face ? 1 : .4) + '">' + f + '</button>'; }).join('') + '</div>' +
      '<button class="opt hl" id="gok">Rejoindre la partie</button></div></div>';
    app.querySelectorAll('[data-c]').forEach(function (b) { b.onclick = function () { col = b.getAttribute('data-c'); app.querySelectorAll('[data-c]').forEach(function (x) { x.style.borderColor = x === b ? '#fff' : 'transparent'; }); }; });
    app.querySelectorAll('[data-f]').forEach(function (b) { b.onclick = function () { face = b.getAttribute('data-f'); app.querySelectorAll('[data-f]').forEach(function (x) { x.style.opacity = x === b ? 1 : .4; }); }; });
    document.getElementById('gok').onclick = function () { var n = document.getElementById('gn').value.trim(); if (!n) return; join('guest', { name: n, color: col, face: face }); };
  }

  /* saisie du code sur le téléphone (version site) */
  function askCode() {
    var last = ''; try { last = localStorage.getItem('paka-phcode') || ''; } catch (e) {}
    app.innerHTML = '<div class="phone"><div class="pbody"><div class="wait"><span class="big2">Code de la partie</span>Le code à 4 lettres est affiché sur la TV.' +
      '<input id="cin" maxlength="4" autocomplete="off" autocapitalize="characters" value="' + esc(last) + '" style="margin-top:16px;font:800 36px Bungee,sans-serif;letter-spacing:.3em;text-align:center;text-transform:uppercase;width:100%">' +
      '<button class="opt hl" id="cgo" style="margin-top:12px;justify-content:center">Rejoindre</button></div></div></div>';
    var go = function () { var v = document.getElementById('cin').value.toUpperCase().replace(/[^A-Z]/g, ''); if (v.length !== 4) return; ph.code = v; try { localStorage.setItem('paka-phcode', v); } catch (e) {} location.hash = v; startPhone(); };
    document.getElementById('cgo').onclick = go; document.getElementById('cin').onkeydown = function (e) { if (e.key === 'Enter') go(); };
  }

  if (NET && readCode()) startPhone(); else home();
})();
