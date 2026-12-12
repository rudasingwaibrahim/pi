/* ck-jeu.js — Les Boîtes de Didi (π Pi, famille F7 « Le Cube en kit ») : moteur du jeu.
   - Scènes : solide en 3D que l'on fait tourner au doigt (ou aux flèches du clavier), patron à plier et déplier (animation),
     dessin en perspective cavalière (arêtes à toucher), petites illustrations.
   - Réponses : puces (texte ou dessin), pavé numérique (avec π si besoin), toucher des faces, des emplacements ou des arêtes.
   - Conventions de la salle de jeux de Pi : ?classe=6e (sinon classe mémorisée « pi-jeux-classe »), ?niveaux=1-3,5, ?niveau=N.
     Médailles PAR CLASSE : fiche « boites-de-didi@6e » du passeport des jeux (clé « sigma-passeport-v1 » ; « Mon téléphone » →
     localStorage, sinon sessionStorage). Bronze, Argent, Or, Platine (les plus rapides).
   - Sons originaux synthétisés (Web Audio), coupables (localStorage « didi-sons »). Thème jour / nuit de Pi (« pi-theme »).
     Rien n'est envoyé sur le réseau. */
(function () {
  'use strict';
  var C = window.CK3, K = window.CKN, NIV = window.CK_NIVEAUX, PACKS = window.CK_PACKS;
  var SLUG = 'boites-de-didi', TITRE = 'Les Boîtes de Didi', NQ = 5, SEUIL = 0.7;
  var d = document, $ = function (id) { return d.getElementById(id); }, el = C.el, f2 = C.f2, NB = K.NB;
  var CLASSES = ['6e', '5e', '4e', '3e'], CLS_CSS = { '6e': 'pi--sixieme', '5e': 'pi--cinquieme', '4e': 'pi--quatrieme', '3e': 'pi--troisieme' };
  var TIERS = [
    { id: 'bronze', nom: 'Bronze', nq: 8, min: 6, coul: '#d98b4a' },
    { id: 'argent', nom: 'Argent', nq: 10, min: 9, coul: '#b9c3cf' },
    { id: 'or', nom: 'Or', nq: 12, min: 11, coul: '#f3c623' },
    { id: 'platine', nom: 'Platine', nq: 10, min: 9, coul: '#9fe6e0', chrono: 360 }
  ];
  var BRAVO = ['Bravo&#8239;!', 'Bien plié&#8239;!', 'Exact&#8239;!', 'Didi applaudit des ailes&#8239;!', 'Bien vu&#8239;!', 'Super, continue&#8239;!', 'Tu vois dans l’espace&#8239;!', 'Parfait&#8239;!'];
  var PRESQUE = ['Presque&#8239;!', 'Pas tout à fait…', 'On y est presque&#8239;!', 'Bonne idée, mais…'];
  var VB = [-56, -46, 112, 92];

  /* ======================= stockage ======================= */
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* stockage indisponible */ } }
  function appareil() { var m = lsGet('sigma-appareil'); return m === 'perso' || m === 'lycee' ? m : null; }
  function store() { try { return appareil() === 'perso' ? localStorage : sessionStorage; } catch (e) { return null; } }
  function passeport() { try { var p = JSON.parse(store().getItem('sigma-passeport-v1')); return p && p.games ? p : { games: {} }; } catch (e) { return { games: {} }; } }
  function sauver(p) { try { store().setItem('sigma-passeport-v1', JSON.stringify(p)); } catch (e) { /* rien */ } }
  function cle(c) { return SLUG + '@' + (c || S.classe); }
  function fiche(p, c) { var k = cle(c), r = p.games[k]; if (!r) r = p.games[k] = { title: TITRE + ' (' + (c || S.classe) + ')', levels: {}, pct: {}, finals: {} }; r.levels = r.levels || {}; r.pct = r.pct || {}; r.finals = r.finals || {}; return r; }
  function lire(c) { return passeport().games[cle(c)] || { levels: {}, pct: {}, finals: {} }; }
  function nivOK(r, n) { var pc = r.pct && r.pct[n]; return typeof pc === 'number' && pc >= SEUIL - 1e-9; }
  function medaille(r, t) { var f = r.finals && r.finals[t]; return !!(f && f.acquis); }

  /* ======================= état ======================= */
  var S = { classe: null, partie: null, q: null, fini: false, sel: [], saisie: '', cam: [-0.6, 0.4], pli: 0, anim: null };
  function nivsClasse(c) { return PACKS.filter(function (p) { return p.classe === c; }).reduce(function (a, p) { return a.concat(p.niv); }, []); }
  function parse(s) {
    var o = []; String(s || '').split(',').forEach(function (p) { var m = /^\s*(\d+)\s*(?:-\s*(\d+))?\s*$/.exec(p); if (!m) return; var a = +m[1], b = m[2] ? +m[2] : a; for (var k = Math.min(a, b); k <= Math.max(a, b) && k < 100; k++) o.push(k); });
    return o;
  }
  var URLP = null; try { URLP = new URLSearchParams(location.search); } catch (e) { /* vieux navigateur */ }
  (function () {
    var cu = URLP && URLP.get('classe'), mem = lsGet('pi-jeux-classe');
    S.classe = CLASSES.indexOf(cu) >= 0 ? cu : CLASSES.indexOf(mem) >= 0 ? mem : '6e';
    S.classeDonnee = CLASSES.indexOf(cu) >= 0;
    var f = URLP && URLP.get('niveaux') ? parse(URLP.get('niveaux')) : null;
    S.filtreBrut = f && f.length ? f : null;
  }());
  function visibles() {
    var A = nivsClasse(S.classe);
    if (S.filtreBrut && S.classeDonnee) { var v = A.filter(function (n) { return S.filtreBrut.indexOf(n) >= 0; }); if (v.length) return v; }
    return A;
  }
  function filtreActif() { return visibles().length < nivsClasse(S.classe).length; }

  /* ======================= sons (Web Audio, originaux) ======================= */
  var AC = window.AudioContext || window.webkitAudioContext, actx = null, sortie = null, sonsOn = lsGet('didi-sons') !== '0', dernierTic = 0;
  function audio() {
    if (!AC || !sonsOn) return null;
    try {
      if (!actx) { actx = new AC(); sortie = actx.createGain(); sortie.gain.value = 0.5; sortie.connect(actx.destination); }
      if (actx.state === 'suspended') actx.resume();
    } catch (e) { return null; }
    return actx;
  }
  function note(f, t, dur, type, vol, f2_) {
    var c = audio(); if (!c) return;
    var o = c.createOscillator(), g = c.createGain(), t0 = c.currentTime + (t || 0);
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0); if (f2_) o.frequency.exponentialRampToValueAtTime(f2_, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(sortie); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  var SON = {
    tic: function () { var n = Date.now(); if (n - dernierTic < 70) return; dernierTic = n; note(660 + Math.random() * 90, 0, 0.04, 'triangle', 0.035, 520); },
    touche: function () { note(880, 0, 0.06, 'square', 0.04, 990); },
    pli: function () { [0, 0.12, 0.24, 0.36].forEach(function (t, i) { note(240 + i * 60, t, 0.1, 'triangle', 0.08, 180 + i * 60); }); note(1046.5, 0.5, 0.18, 'sine', 0.1); },
    ok: function () { [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) { note(f, i * 0.06, 0.22, 'triangle', 0.13); note(f * 1.5, i * 0.06 + 0.03, 0.1, 'sine', 0.04); }); },
    ko: function () { note(294, 0, 0.16, 'sawtooth', 0.06, 262); note(220, 0.15, 0.32, 'triangle', 0.12, 196); },
    puce: function () { note(700, 0, 0.06, 'triangle', 0.09, 900); },
    fanfare: function () {
      [[392, 0], [523.25, 0.1], [659.25, 0.2], [783.99, 0.3], [659.25, 0.44], [783.99, 0.54], [1046.5, 0.66]].forEach(function (x) { note(x[0], x[1], 0.22, 'triangle', 0.14); });
      [523.25, 659.25, 783.99].forEach(function (f) { note(f, 0.86, 1.1, 'sine', 0.07); });
    },
    etoile: function (i) { note(880 + i * 220, 0, 0.2, 'sine', 0.12, 1250 + i * 260); }
  };
  function majSons() { var b = $('ck-sons'); b.setAttribute('aria-pressed', sonsOn ? 'true' : 'false'); b.title = sonsOn ? 'Couper les sons' : 'Activer les sons'; }
  $('ck-sons').addEventListener('click', function () { sonsOn = !sonsOn; lsSet('didi-sons', sonsOn ? '1' : '0'); majSons(); if (sonsOn) SON.puce(); });
  majSons();

  /* ======================= thème jour / nuit (clé de Pi) ======================= */
  function theme() { return d.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }
  function majTheme() {
    var t = theme(), b = $('ck-theme');
    b.setAttribute('aria-pressed', t === 'dark' ? 'true' : 'false'); b.title = t === 'dark' ? 'Revenir au mode jour' : 'Passer au mode nuit';
    var mt = d.querySelector('meta[name="theme-color"]'); if (mt) mt.content = t === 'dark' ? '#16132b' : '#fff8ec';
  }
  $('ck-theme').addEventListener('click', function () { var t = theme() === 'dark' ? 'light' : 'dark'; lsSet('pi-theme', t); d.documentElement.setAttribute('data-theme', t); majTheme(); if (S.q) dessiner(); });
  majTheme();

  /* ======================= Nomi (compagnon de Pi) et les amis ======================= */
  function nomiSVG(n) {
    var k = [0, 0.8, 0.87, 0.94, 1][n] || 0.8, s = '<g transform="translate(60 136) scale(' + k + ') translate(-60 -136)">';
    if (n >= 4) s += '<path class="nomi__cape" d="M34 62 Q60 54 86 62 L110 128 Q60 140 10 128 Z"/>';
    s += '<ellipse class="nomi__pied" cx="45" cy="131" rx="11" ry="5.5"/><ellipse class="nomi__pied" cx="75" cy="131" rx="11" ry="5.5"/>';
    s += '<path class="nomi__bras" d="M19 92 Q7 88 9 99 Q12 106 21 102 Z"/><path class="nomi__bras" d="M100 86 Q112 72 116 79 Q119 86 104 98 Z"/>';
    s += '<path class="nomi__antenne" d="M60 36 Q57 24 63 15" fill="none"/><path class="nomi__etoile" d="M64 4 l2.6 5.3 5.8 .8 -4.2 4.1 1 5.8 -5.2-2.7 -5.2 2.7 1-5.8 -4.2-4.1 5.8-.8 Z"/>';
    s += '<path class="nomi__corps" d="M60 34 C91 34 104 60 104 88 C104 117 86 132 60 132 C34 132 16 117 16 88 C16 60 29 34 60 34 Z"/>';
    s += '<path class="nomi__ventre" d="M60 92 C78 92 88 104 86 116 C83 126 72 130 60 130 C48 130 37 126 34 116 C32 104 42 92 60 92 Z"/>';
    s += '<ellipse class="nomi__oeil" cx="45" cy="74" rx="9.5" ry="11.5"/><ellipse class="nomi__oeil" cx="75" cy="74" rx="9.5" ry="11.5"/>';
    s += '<circle class="nomi__pupille" cx="47" cy="76" r="5.6"/><circle class="nomi__pupille" cx="77" cy="76" r="5.6"/><circle class="nomi__reflet" cx="49" cy="73" r="2"/><circle class="nomi__reflet" cx="79" cy="73" r="2"/>';
    s += '<ellipse class="nomi__joue" cx="33" cy="90" rx="6" ry="3.6"/><ellipse class="nomi__joue" cx="87" cy="90" rx="6" ry="3.6"/><path class="nomi__bouche" d="M52 92 Q60 100 68 92" fill="none"/>';
    if (n >= 3) s += '<g class="nomi__lunettes" fill="none"><circle cx="45" cy="74" r="13.5"/><circle cx="75" cy="74" r="13.5"/><path d="M58.5 72 Q60 69.5 61.5 72"/></g>';
    if (n >= 2) s += '<path class="nomi__echarpe" d="M24 104 Q60 116 96 104 L98 113 Q60 126 22 113 Z"/><path class="nomi__echarpe" d="M78 112 L90 112 L94 132 L82 130 Z"/>';
    if (n >= 4) s += '<path class="nomi__badge" d="M60 101 l2.4 4.9 5.4 .8 -3.9 3.8 .9 5.3 -4.8-2.5 -4.8 2.5 .9-5.3 -3.9-3.8 5.4-.8 Z"/>';
    return s + '</g>';
  }
  function nomiN() { return CLASSES.indexOf(S.classe) + 1; }
  function nomiImg(n, w) { return '<svg class="nomi" viewBox="0 0 120 140" width="' + w + '" height="' + Math.round(w * 140 / 120) + '" aria-hidden="true" focusable="false">' + nomiSVG(n) + '</svg>'; }
  function ami(nom, w) { return '<img class="ck-ami" src="/assets/amis/' + nom + '.svg" alt="" width="' + w + '" height="' + Math.round(w * 1.08) + '">'; }

  /* ======================= la scène ======================= */
  var svg = $('ck-svg'), scene = $('ck-scene');
  svg.setAttribute('viewBox', VB.join(' '));
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function stopAnim() { if (S.anim) { cancelAnimationFrame(S.anim); S.anim = null; } }
  function dessiner() {
    var q = S.q; svg.innerHTML = ''; if (!q) return;
    var sc = S.vue || q.scene, g = el('g', { class: 'ck-g' });
    $('ck-html-scene').hidden = true; svg.style.display = '';
    if (sc.type === 'solide') dessinerSolide(g, sc);
    else if (sc.type === 'patron') dessinerPatron(g, sc);
    else if (sc.type === 'cav') dessinerCav(g, sc);
    else if (sc.type === 'disque') dessinerDisque(g);
    else if (sc.type === 'tableau') { svg.style.display = 'none'; $('ck-html-scene').hidden = false; $('ck-html-scene').innerHTML = tableauConv(); }
    svg.appendChild(g);
  }
  function dessinerSolide(g, sc) {
    var objs = sc.anime ? sc.anime(((performance.now() - (S.t0anim || 0)) % sc.periode) / sc.periode) : sc.objs;
    var R = sc.R || sc.echelleR || C.rayon(objs), ech = 40 / R;
    C.dessiner(g, objs, C.camera(S.cam[0], S.cam[1]), ech);
  }
  /* --- patrons --- */
  function pointEgal(a, b) { return Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6; }
  function memeSeg(a, b, p, q) { return (pointEgal(a, p) && pointEgal(b, q)) || (pointEgal(a, q) && pointEgal(b, p)); }
  function dessinerPatron(g, sc) {
    var net = sc.netCourant || sc.net, t = S.pli, F = C.plier(net, t), T = F.T;
    if (!sc.ech) {                                            // échelle fixée sur le patron à plat
      var F0 = C.plier(net, 0), b0 = C.boite(F0), w = b0.hi[0] - b0.lo[0] + (sc.emplacements ? 2 : 0), h = b0.hi[2] - b0.lo[2] + (sc.emplacements ? 2 : 0);
      sc.ech = Math.min(100 / Math.max(w, 0.1), 82 / Math.max(h, 0.1), 26);
    }
    var bx = C.boite(F);
    if (sc.emplacements && t === 0) { var pts = sc.cases.concat(sc.emplacements), lo = [Math.min.apply(null, pts.map(function (c) { return c[0]; })), Math.min.apply(null, pts.map(function (c) { return c[1]; }))], hi = [Math.max.apply(null, pts.map(function (c) { return c[0]; })) + 1, Math.max.apply(null, pts.map(function (c) { return c[1]; })) + 1]; bx = { c: [(lo[0] + hi[0]) / 2, 0, (lo[1] + hi[1]) / 2] }; }
    var cam = C.camera(S.camPli[0], S.camPli[1]), ech = sc.ech, cen = bx.c;
    var P = function (p) { var q = C.proj(cam, C.sub(p, cen)); return [q[0] * ech, q[1] * ech, q[2]]; };
    // emplacements (patron à compléter)
    if (sc.emplacements && t < 0.02) sc.emplacements.forEach(function (c, i) {
      var poly = [[c[0], 0, c[1]], [c[0] + 1, 0, c[1]], [c[0] + 1, 0, c[1] + 1], [c[0], 0, c[1] + 1]].map(P);
      var cls = 'ck-empl' + (S.sel.indexOf(i) >= 0 ? ' est-choisi' : '') + (S.fini && S.q.attendu && S.q.attendu.indexOf(i) >= 0 ? ' est-juste' : '');
      g.appendChild(el('polygon', { points: C.pts2(poly), class: cls, 'data-cible': i, tabindex: S.fini ? null : 0, role: 'button', 'aria-label': 'Emplacement ' + (i + 1) }));
    });
    var faces = F.map(function (pts, i) { var Q = pts.map(P), z = 0; Q.forEach(function (q) { z += q[2]; }); return { i: i, Q: Q, z: z / Q.length, pts: pts }; });
    faces.sort(function (a, b) { return a.z - b.z; });
    var cam0 = cam, coll = S.fini && t > 0.98 ? (sc.collisionsCourantes || []) : [];
    faces.forEach(function (fa) {
      var f = net.faces[fa.i], n = C.normale(fa.pts), sh = C.ombre(n.map(function (x) { return Math.abs(x); }).map(function (x, k) { return k === 1 ? x : x * 0.6; }));
      var cible = sc.cibles === 'faces' && f.cell !== undefined && (sc.exclure || []).indexOf(f.cell) < 0 && t < 0.02;
      var cls = 'ck-pface' + (f.lisse ? ' ck-pface--lisse' : '') + (cible ? ' ck-cible' : '') + (cible && S.sel.indexOf(f.cell) >= 0 ? ' est-choisi' : '');
      if (sc.duo && S.fini && f.cell !== undefined && sc.duo.indexOf(f.cell) >= 0) cls += ' est-duo';
      if (f.cell !== undefined && coll.indexOf(f.cell) >= 0) cls += ' est-collision';
      var gcol = f.g || 'c'; if (sc.marque !== undefined && f.cell === sc.marque) gcol = 'f';
      var at = { points: C.pts2(fa.Q), class: cls, style: 'fill:' + C.couleur(gcol, sh) + (f.lisse ? ';stroke:' + C.couleur(gcol, sh) : '') };
      if (cible) { at['data-cible'] = f.cell; at.tabindex = S.fini ? null : 0; at.role = 'button'; at['aria-label'] = 'Face ' + (f.cell + 1); }
      g.appendChild(el('polygon', at));
      if (sc.marque !== undefined && f.cell === sc.marque) { var c = [0, 0]; fa.Q.forEach(function (q) { c[0] += q[0] / fa.Q.length; c[1] += q[1] / fa.Q.length; }); g.appendChild(el('path', { d: etoile(c[0], c[1], ech * 0.3), class: 'ck-etoile' })); }
      if (f.lisse) {                                          // bords d'une surface « lisse » (cylindre) sans les plis internes
        for (var k = 0; k < f.p.length; k++) {
          var a = f.p[k], b = f.p[(k + 1) % f.p.length], interne = false;
          net.faces.forEach(function (o, j) { if (o.lisse && j !== fa.i && ((net.par[j] === fa.i && memeSeg(a, b, net.ch[j][0], net.ch[j][1])) || (net.par[fa.i] === j && memeSeg(a, b, net.ch[fa.i][0], net.ch[fa.i][1])))) interne = true; });
          if (!interne) g.appendChild(el('line', { x1: f2(fa.Q[k][0]), y1: f2(fa.Q[k][1]), x2: f2(fa.Q[(k + 1) % f.p.length][0]), y2: f2(fa.Q[(k + 1) % f.p.length][1]), class: 'ck-pbord' }));
        }
      }
    });
    var segP = function (o) { return o.seg.map(function (p) { return P(C.mApp(T[o.f], C.vers3(p))); }); };
    if (sc.aretes && t < 0.02) sc.aretes.forEach(function (o) {
      var s2 = segP(o), on = S.sel.indexOf(o.id) >= 0;
      var gg = el('g', { class: 'ck-arete-c' + (on ? ' est-choisi' : ''), 'data-cible': o.id, tabindex: S.fini ? null : 0, role: 'button', 'aria-label': 'Côté' });
      gg.appendChild(el('line', { x1: f2(s2[0][0]), y1: f2(s2[0][1]), x2: f2(s2[1][0]), y2: f2(s2[1][1]), class: 'ck-arete-c__zone' }));
      gg.appendChild(el('line', { x1: f2(s2[0][0]), y1: f2(s2[0][1]), x2: f2(s2[1][0]), y2: f2(s2[1][1]), class: 'ck-arete-c__trait' }));
      g.appendChild(gg);
    });
    if (sc.marqueSeg && (t < 0.02 || !S.fini)) { var m2 = segP(sc.marqueSeg); g.appendChild(el('line', { x1: f2(m2[0][0]), y1: f2(m2[0][1]), x2: f2(m2[1][0]), y2: f2(m2[1][1]), class: 'ck-arete-marque' })); }
    if (sc.duoSeg && S.fini) sc.duoSeg.forEach(function (o) { var s3 = segP(o); g.appendChild(el('line', { x1: f2(s3[0][0]), y1: f2(s3[0][1]), x2: f2(s3[1][0]), y2: f2(s3[1][1]), class: 'ck-arete-duo' })); });
  }
  function etoile(x, y, r) { var s = ''; for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; s += (i ? 'L' : 'M') + f2(x + rr * Math.cos(a)) + ' ' + f2(y + rr * Math.sin(a)); } return s + 'Z'; }
  /* --- perspective cavalière --- */
  function dessinerCav(g, sc) {
    var m = sc.mesh, Q = m.V.map(C.cav), lo = [1e9, 1e9], hi = [-1e9, -1e9];
    Q.forEach(function (q) { lo = [Math.min(lo[0], q[0]), Math.min(lo[1], q[1])]; hi = [Math.max(hi[0], q[0]), Math.max(hi[1], q[1])]; });
    var ech = Math.min(84 / (hi[0] - lo[0]), 68 / (hi[1] - lo[1])), cx = (lo[0] + hi[0]) / 2, cy = (lo[1] + hi[1]) / 2;
    var P = function (q) { return [(q[0] - cx) * ech, (q[1] - cy) * ech]; }, Q2 = Q.map(P), cache = C.cavCachees(m);
    m.F.forEach(function (f) { if (C.cavVisible(f.n)) g.appendChild(el('polygon', { points: C.pts2(f.v.map(function (k) { return Q2[k]; })), class: 'ck-face', style: 'fill:' + C.couleur(f.g, C.ombre(f.n)) })); });
    m.E.forEach(function (e, i) {
      var a = Q2[e.a], b = Q2[e.b], cachee = cache.indexOf(e) >= 0, choisi = S.sel.indexOf(i) >= 0;
      var pointille = sc.toutesPleines ? choisi : cachee;
      var cls = 'ck-cav-arete' + (pointille ? ' est-pointille' : '') + (S.fini && sc.toutesPleines ? (cachee ? ' est-juste' : choisi ? ' est-faux' : '') : '');
      var gg = el('g', { class: cls + (sc.cibles === 'aretes' ? ' ck-cible-a' : ''), 'data-cible': sc.cibles === 'aretes' ? i : null, tabindex: sc.cibles === 'aretes' && !S.fini ? 0 : null, role: sc.cibles === 'aretes' ? 'button' : null, 'aria-label': sc.cibles === 'aretes' ? 'Arête [' + sc.lab[e.a] + sc.lab[e.b] + ']' : null, 'aria-pressed': sc.cibles === 'aretes' ? String(choisi) : null });
      if (sc.cibles === 'aretes') gg.appendChild(el('line', { x1: f2(a[0]), y1: f2(a[1]), x2: f2(b[0]), y2: f2(b[1]), class: 'ck-arete-c__zone' }));
      gg.appendChild(el('line', { x1: f2(a[0]), y1: f2(a[1]), x2: f2(b[0]), y2: f2(b[1]), class: 'ck-cav-trait' }));
      g.appendChild(gg);
    });
    var c2 = [0, 0]; Q2.forEach(function (q) { c2[0] += q[0] / Q2.length; c2[1] += q[1] / Q2.length; });
    sc.lab.forEach(function (nom, k) { var q = Q2[k], dx = q[0] - c2[0], dy = q[1] - c2[1], L = Math.hypot(dx, dy) || 1; g.appendChild(el('text', { x: f2(q[0] + dx / L * 5), y: f2(q[1] + dy / L * 5 + 1.9), class: 'ck-lbl' }, nom)); });
    (sc.cotes || []).forEach(function (ct) { var a = Q2[ct[0]], b = Q2[ct[1]], M = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], dx = M[0] - c2[0], dy = M[1] - c2[1], L = Math.hypot(dx, dy) || 1; g.appendChild(el('text', { x: f2(M[0] + dx / L * 6), y: f2(M[1] + dy / L * 6 + 1.6), class: 'ck-lbl ck-lbl--cote' }, ct[2] + NB + 'cm')); });
  }
  function dessinerDisque(g) {
    g.appendChild(el('circle', { cx: 0, cy: 0, r: 34, class: 'ck-disque' }));
    g.appendChild(el('line', { x1: 0, y1: 0, x2: 34, y2: 0, class: 'ck-rayon' }));
    g.appendChild(el('circle', { cx: 0, cy: 0, r: 1.3, class: 'ck-pt' }));
    g.appendChild(el('text', { x: 17, y: -3, class: 'ck-lbl' }, 'r'));
  }
  function tableauConv() {
    return '<table class="ck-conv"><caption>Tableau de conversion</caption><thead><tr><th>m³</th><th colspan="3">dm³</th><th colspan="3">cm³</th></tr></thead><tbody><tr><td>kL</td><td>hL</td><td>daL</td><td>L</td><td>dL</td><td>cL</td><td>mL</td></tr></tbody></table>';
  }
  /* --- tourner au doigt --- */
  var drag = null;
  function peutTourner() { var sc = S.vue || (S.q && S.q.scene); if (!sc) return false; if (sc.type === 'solide') return !!sc.tourne; if (sc.type === 'patron') return S.pli > 0.5; return false; }
  function tourner(dx, dy) {
    var sc = S.vue || S.q.scene, cam = sc.type === 'patron' ? S.camPli : S.cam, mn = sc.tangageMin !== undefined ? sc.tangageMin : -1.35;
    cam[0] += dx; cam[1] = Math.max(mn, Math.min(1.45, cam[1] + dy)); if (!S.anim) dessiner(); SON.tic();
  }
  scene.addEventListener('pointerdown', function (e) {
    audio();
    var cib = e.target.closest && e.target.closest('[data-cible]');
    if (cib && cib.classList.contains('ck-cible-a')) cib = arretePlusProche(e.clientX, e.clientY) || cib;
    if (cib && S.q && !S.fini && S.q.kind === 'toucher') { e.preventDefault(); toucher(cib.getAttribute('data-cible')); return; }
    if (!peutTourner()) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    try { scene.setPointerCapture(e.pointerId); } catch (er) { /* rien */ }
    scene.classList.add('est-tourne'); e.preventDefault();
  });
  scene.addEventListener('pointermove', function (e) {
    if (!drag || drag.id !== e.pointerId) return;
    var w = scene.getBoundingClientRect().width || 300, k = 3.2 / w;
    tourner((e.clientX - drag.x) * k, (e.clientY - drag.y) * k); drag.x = e.clientX; drag.y = e.clientY; e.preventDefault();
  });
  function finDrag(e) { if (drag && drag.id === e.pointerId) { drag = null; scene.classList.remove('est-tourne'); } }
  scene.addEventListener('pointerup', finDrag); scene.addEventListener('pointercancel', finDrag);
  scene.addEventListener('keydown', function (e) {
    if (!S.q) return;
    var cib = e.target.closest && e.target.closest('[data-cible]');
    if (cib && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); if (!S.fini && S.q.kind === 'toucher') toucher(cib.getAttribute('data-cible')); return; }
    if (!peutTourner()) return;
    var dd = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.12], ArrowDown: [0, 0.12] }[e.key];
    if (dd) { e.preventDefault(); tourner(dd[0], dd[1]); }
  });
  function arretePlusProche(x, y) {                           // l'arête du dessin la plus proche du doigt (zones qui se chevauchent)
    var m = svg.getScreenCTM(); if (!m) return null;
    var best = null, bd = 1e9, pt = svg.createSVGPoint();
    [].forEach.call(svg.querySelectorAll('.ck-cible-a'), function (g) {
      var l = g.querySelector('.ck-cav-trait'); if (!l) return;
      var e = ['x1', 'y1', 'x2', 'y2'].map(function (k) { return +l.getAttribute(k); });
      pt.x = e[0]; pt.y = e[1]; var a = pt.matrixTransform(m); pt.x = e[2]; pt.y = e[3]; var b = pt.matrixTransform(m);
      var dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / L2));
      var dd = Math.hypot(a.x + t * dx - x, a.y + t * dy - y);
      if (dd < bd) { bd = dd; best = g; }
    });
    return best;
  }
  function toucher(id) {
    var q = S.q, v = isNaN(+id) ? id : +id, i = S.sel.indexOf(v);
    if (q.multi) { if (i >= 0) S.sel.splice(i, 1); else S.sel.push(v); }
    else S.sel = i >= 0 ? [] : [v];
    SON.touche(); dessiner(); majValider();
    var foc = svg.querySelector('[data-cible="' + id + '"]'); if (foc && d.activeElement && d.activeElement.closest && d.activeElement.closest('#ck-scene')) foc.focus({ preventScroll: true });
  }
  /* --- animation : plier, déplier --- */
  function plierAnim(versT, duree, fin) {
    stopAnim();
    var t0 = performance.now(), dep = S.pli, camDep = S.camPli.slice(), camFin = versT > 0.5 ? [-0.62, 0.62] : [0, Math.PI / 2];
    SON.pli();
    function pas(now) {
      var u = Math.min(1, (now - t0) / duree), e = ease(u);
      S.pli = dep + (versT - dep) * e;
      S.camPli = [camDep[0] + (camFin[0] - camDep[0]) * Math.min(1, e * 1.4), camDep[1] + (camFin[1] - camDep[1]) * Math.min(1, e * 1.4)];
      dessiner();
      if (u < 1) S.anim = requestAnimationFrame(pas); else { S.anim = null; if (fin) fin(); majPlier(); }
    }
    S.anim = requestAnimationFrame(pas);
  }
  function animerScene() {                                   // scène animée en boucle (cône de révolution)
    stopAnim(); var sc = S.q.scene; if (sc.type !== 'solide' || !sc.anime) return;
    S.t0anim = performance.now();
    var reduit = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    function pas() { dessiner(); if (!reduit && S.q && S.q.scene === sc && !S.vue) S.anim = requestAnimationFrame(pas); else S.anim = null; }
    S.anim = requestAnimationFrame(pas);
  }
  function majPlier() {
    var b = $('ck-plier'), sc = S.vue || (S.q && S.q.scene); if (!b) return;
    var ok = S.fini && sc && sc.type === 'patron';
    b.hidden = !ok; if (ok) b.textContent = S.pli > 0.5 ? 'Déplier' : 'Replier';
  }
  $('ck-plier').addEventListener('click', function () { audio(); plierAnim(S.pli > 0.5 ? 0 : 1, 1400); });

  /* ======================= puces, pavé numérique ======================= */
  function miniNets(chips) {                                  // dessins de patrons à la même échelle
    var nets = chips.map(function (c) { return c.patronCases ? C.netCases(c.patronCases) : c.patronNet; }), w = 0.1, h = 0.1;
    var boites = nets.map(function (n) { if (!n) return null; var b = C.boite(C.plier(n, 0)); w = Math.max(w, b.hi[0] - b.lo[0]); h = Math.max(h, b.hi[2] - b.lo[2]); return b; });
    return nets.map(function (n, i) {
      if (!n) return null;
      var b = boites[i], cx = (b.lo[0] + b.hi[0]) / 2, cz = (b.lo[2] + b.hi[2]) / 2, m = Math.max(w, h) * 0.06, s = '';
      n.faces.forEach(function (f) { s += '<polygon points="' + f.p.map(function (p) { return f2(p[0] - cx) + ',' + f2(p[1] - cz); }).join(' ') + '" class="ck-mini-f"' + (f.lisse ? ' style="stroke:none"' : '') + '/>'; });
      return '<svg class="ck-minipat" viewBox="' + f2(-w / 2 - m) + ' ' + f2(-h / 2 - m) + ' ' + f2(w + 2 * m) + ' ' + f2(h + 2 * m) + '" aria-hidden="true" style="--sw:' + f2(Math.max(w, h) * 0.012) + '">' + s + '</svg>';
    });
  }
  function majValider() {
    var q = S.q, b = $('ck-valider'); if (!q) return;
    if (q.kind === 'nombre') b.disabled = !S.saisie;
    else if (q.kind === 'toucher') b.disabled = !S.sel.length;
  }
  function majSaisie() {
    $('ck-val').textContent = S.saisie ? S.saisie.replace('.', ',') : '';
    $('ck-champ').classList.toggle('est-vide', !S.saisie);
    majValider();
  }
  function taper(k) {
    if (!S.q || S.fini || S.q.kind !== 'nombre') return;
    if (k === 'eff') S.saisie = S.saisie.slice(0, -1);
    else if (k === ',') { if (S.saisie.indexOf(',') < 0) S.saisie = (S.saisie || '0') + ','; }
    else if (S.saisie.length < 10) S.saisie = (S.saisie === '0' ? '' : S.saisie) + k;
    SON.touche(); majSaisie();
  }
  $('ck-pave').addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-k]'); if (b) { audio(); taper(b.getAttribute('data-k')); } });
  d.addEventListener('keydown', function (e) {
    if (!S.q || $('ecran-jeu').hidden) return;
    if (S.fini) { if (e.key === 'Enter' && $('ck-suite') && d.activeElement !== $('ck-suite')) { e.preventDefault(); $('ck-suite').click(); } return; }
    if (S.q.kind !== 'nombre') return;
    if (/^[0-9]$/.test(e.key)) { e.preventDefault(); taper(e.key); }
    else if (e.key === ',' || e.key === '.') { e.preventDefault(); taper(','); }
    else if (e.key === 'Backspace') { e.preventDefault(); taper('eff'); }
    else if (e.key === 'Enter' && S.saisie) { e.preventDefault(); valider(); }
  });

  /* ======================= questions ======================= */
  var CONT = $('ck-retour-q');
  function genere(n) {
    var q = NIV[n].g(); q.niveau = n;
    q.bravo = unPi(q.bravo);                                   // « π » plutôt que « 1π » dans tous les textes
    if (q.chips) q.chips.forEach(function (c) { c.h = unPi(c.h); if (c.why) c.why = unPi(c.why); });
    if (q.diag) { var dg = q.diag; q.diag = function (r) { return unPi(dg(r)); }; }
    return q;
  }
  function montrer(q) {
    stopAnim();
    S.q = q; S.fini = false; S.sel = []; S.saisie = ''; S.vue = null; S.pli = 0; S.camPli = [0, Math.PI / 2];
    S.cam = (q.scene && q.scene.cam || [-0.6, 0.4]).slice();
    if (q.scene && q.scene.type === 'patron') { q.scene.ech = null; q.scene.netCourant = null; q.scene.collisionsCourantes = null; }
    $('ck-consigne').innerHTML = (q.intro ? '<p class="ck-intro">' + q.intro + '</p>' : '') + '<p class="ck-math-p" id="ck-math">' + q.math + '</p>';
    $('ck-aide').hidden = true; $('ck-aide-btn').setAttribute('aria-expanded', 'false'); $('ck-aide').innerHTML = '<p>' + (q.aide || '') + '</p>';
    CONT.hidden = true; CONT.innerHTML = '';
    var choix = q.kind === 'choix', nombre = q.kind === 'nombre';
    var ch = $('ck-choix'); ch.innerHTML = ''; ch.hidden = !choix; ch.className = 'ck-choix' + (q.grille ? ' ck-choix--grille' : '') + (q.long ? ' ck-choix--long' : '') + (q.chips && q.chips.length === 3 ? ' ck-choix--trois' : '') + (q.chips && q.chips.length === 2 ? ' ck-choix--deux' : '');
    if (choix) {
      var minis = miniNets(q.chips);
      q.chips.forEach(function (c, i) {
        var b = d.createElement('button'); b.type = 'button'; b.className = 'ck-puce' + (c.svg || minis[i] ? ' ck-puce--dessin' : ''); b.setAttribute('data-i', i);
        if (c.data) b.setAttribute('data-v', c.data);
        b.innerHTML = c.svg || minis[i] ? (c.svg || minis[i]) + '<span class="ck-sr">Dessin ' + 'ABCD'[i] + '</span><span class="ck-puce__n" aria-hidden="true">' + 'ABCD'[i] + '</span>' : unPi(c.h);
        b.addEventListener('click', function () { repondrePuce(i); }); ch.appendChild(b);
      });
    }
    $('ck-saisie').hidden = !nombre;
    if (nombre) { $('ck-pi').hidden = !q.pi; $('ck-unite').textContent = q.unite ? NB + q.unite : ''; $('ck-calc').hidden = !q.calculatrice; majSaisie(); }
    $('ck-actions').hidden = false;
    $('ck-valider').hidden = choix; $('ck-aide-btn').hidden = !q.aide; $('ck-plier').hidden = true;
    majValider();
    var sc = q.scene || { type: 'aucune' };
    scene.className = 'ck-scene ck-scene--' + sc.type + (sc.tourne ? ' est-tournable' : '') + (q.kind === 'toucher' ? ' est-touchable' : '');
    $('ck-scene-aide').textContent = q.kind === 'toucher' ? (sc.type === 'cav' ? 'Touche une arête pour la passer en pointillés (touche-la encore pour revenir).' : 'Touche ta réponse sur le dessin, puis valide.') : sc.tourne ? 'Fais tourner le solide avec ton doigt (ou les flèches du clavier).' : '';
    scene.setAttribute('aria-label', sc.type === 'solide' ? 'Solide en 3D à faire tourner' : sc.type === 'patron' ? 'Patron' : sc.type === 'cav' ? 'Dessin en perspective cavalière' : 'Illustration');
    dessiner();
    if (sc.anime) animerScene();
  }
  function valider() {
    var q = S.q; if (!q || S.fini) return;
    var rep = q.kind === 'nombre' ? S.saisie : S.sel.slice(), ok = !!q.ok(rep);
    S.fini = true;
    var expli = ok ? (q.bravo || '') : q.diag ? q.diag(rep) : '';
    var bonne = '';
    if (q.kind === 'nombre' && !ok) bonne = 'La bonne réponse&#8239;: ' + (q.attendu === '1' && q.pi ? '' : q.attendu) + (q.pi ? 'π' : '') + (q.unite ? NB + q.unite : '') + '.';
    if (q.kind === 'toucher' && !ok) bonne = q.multi ? 'Les arêtes cachées sont en vert.' : '';
    finQuestion(ok, expli, bonne, rep);
  }
  function repondrePuce(i) {
    var q = S.q; if (!q || S.fini) return;
    audio(); S.fini = true;
    var c = q.chips[i], bs = $('ck-choix').querySelectorAll('.ck-puce');
    [].forEach.call(bs, function (b, j) { b.disabled = true; if (q.chips[j].ok) b.classList.add('est-juste'); if (j === i && !c.ok) b.classList.add('est-faux'); });
    finQuestion(c.ok, c.ok ? (q.bravo || '') : c.why, c.ok ? '' : 'La bonne réponse est en vert.');
  }
  function apresReponse(rep) {                               // pliage, déroulé du cylindre, etc.
    var q = S.q, sc = q.scene;
    if (sc.type === 'patron' && sc.plierApres) {
      if (sc.emplacements) {
        var choix = rep && rep.length ? sc.emplacements[rep[0]] : sc.emplacements[q.attendu[0]], cs = sc.cases.concat([choix]), r = C.plierCases(cs);
        sc.netCourant = C.netCases(cs); sc.collisionsCourantes = r.doubles || []; sc.ech = null;
        var nouv = cs.length - 1; sc.netCourant.faces.forEach(function (f) { if (f.cell === nouv) f.g = r.ok ? 'd' : 'f'; });
      } else if (sc.collisions) sc.collisionsCourantes = sc.collisions;
      setTimeout(function () { if (S.q === q) plierAnim(1, 1900); }, 650);
    } else if (sc.apres && sc.apres.net) {
      stopAnim();
      S.vue = { type: 'patron', net: sc.apres.net }; S.pli = 1; S.camPli = [-0.62, 0.62];
      setTimeout(function () { if (S.q === q) plierAnim(0, 2200); }, 700);
    } else if (sc.type === 'cav' || sc.type === 'patron') dessiner();
  }
  function unPi(t) { return String(t === undefined || t === null ? '' : t).replace(/(^|[^\d,\u202f])1π/g, '$1π'); }   // « π » plutôt que « 1π »
  function finQuestion(ok, expli, rep, brut) {
    expli = unPi(expli); rep = unPi(rep);
    var P = S.partie; P.res.push(ok); if (ok) P.bons++;
    (ok ? SON.ok : SON.ko)();
    apresReponse(brut);
    var pack = PACKS.filter(function (p) { return p.niv.indexOf(S.q.niveau) >= 0; })[0];
    var titre = ok ? BRAVO[Math.floor(Math.random() * BRAVO.length)] : PRESQUE[Math.floor(Math.random() * PRESQUE.length)];
    CONT.className = 'ck-retour-q ' + (ok ? 'est-ok' : 'est-ko');
    CONT.innerHTML = '<div class="ck-rq-ami">' + ami(pack ? pack.ami : 'didi', 56) + '</div><div class="ck-rq-txt"><p class="ck-rq-t">' + titre + '</p>' +
      (expli ? '<p>' + expli + '</p>' : '') + (rep ? '<p class="ck-rq-rep">' + rep + '</p>' : '') +
      (!ok ? '<p class="ck-rq-enc">Chaque erreur t’apprend quelque chose&#8239;: tu vas y arriver.</p>' : '') +
      '<button type="button" class="ck-btn ck-btn--go" id="ck-suite">' + (P.i + 1 >= P.nq ? 'Voir mon bilan' : 'Question suivante') + '</button></div>';
    CONT.hidden = false; $('ck-valider').hidden = true; $('ck-aide-btn').hidden = true; $('ck-aide').hidden = true; $('ck-actions').hidden = true;
    majProgres(); majPlier();
    $('ck-suite').addEventListener('click', suivante);
    setTimeout(function () { var b = $('ck-suite'); if (b) { b.focus({ preventScroll: true }); CONT.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }, 30);
  }
  $('ck-valider').addEventListener('click', function () { audio(); valider(); });
  $('ck-aide-btn').addEventListener('click', function () { var a = $('ck-aide'), o = a.hidden; a.hidden = !o; this.setAttribute('aria-expanded', o ? 'true' : 'false'); });

  /* ======================= parties : niveaux et épreuves ======================= */
  function ecran(id) { ['ecran-accueil', 'ecran-jeu', 'ecran-bilan'].forEach(function (e) { $(e).hidden = e !== id; }); if (id !== 'ecran-jeu') stopAnim(); if (id !== 'ecran-accueil') clearInterval(heroT); window.scrollTo(0, 0); }
  function majProgres() {
    var P = S.partie, h = '';
    for (var i = 0; i < P.nq; i++) h += '<span class="ck-pas' + (i < P.res.length ? (P.res[i] ? ' est-ok' : ' est-ko') : i === P.i ? ' est-cours' : '') + '"></span>';
    $('ck-progres').innerHTML = h;
  }
  function niveauTitre(n) { return 'Niveau ' + n + ' · ' + NIV[n].t; }
  function lancerNiveau(n) {
    S.partie = { mode: 'niveau', niveau: n, nq: NQ, i: 0, bons: 0, res: [] };
    $('ck-niv').innerHTML = niveauTitre(n); $('ck-chrono').hidden = true;
    ecran('ecran-jeu'); majProgres(); montrer(genere(n));
    try { history.replaceState(null, '', majURL(n)); } catch (e) { /* rien */ }
  }
  function majURL(n) { var p = new URLSearchParams(location.search); p.set('classe', S.classe); if (n) p.set('niveau', n); else p.delete('niveau'); return location.pathname + '?' + p.toString(); }
  var chronoT = null;
  function lancerEpreuve(tid) {
    var T = TIERS.filter(function (t) { return t.id === tid; })[0], niv = nivsClasse(S.classe), suite = [];
    while (suite.length < T.nq) suite = suite.concat(C.melange(niv));
    S.partie = { mode: 'epreuve', tier: T, nq: T.nq, i: 0, bons: 0, res: [], suite: suite.slice(0, T.nq), t0: Date.now() };
    $('ck-niv').textContent = 'Épreuve ' + T.nom + ' · ' + S.classe;
    ecran('ecran-jeu'); majProgres(); montrer(genere(S.partie.suite[0]));
    clearInterval(chronoT);
    if (T.chrono) {
      $('ck-chrono').hidden = false;
      var tic = function () {
        var r = Math.max(0, T.chrono - Math.floor((Date.now() - S.partie.t0) / 1000));
        $('ck-chrono').textContent = Math.floor(r / 60) + ':' + ('0' + r % 60).slice(-2);
        $('ck-chrono').classList.toggle('est-urgent', r <= 30);
        if (r <= 0) { clearInterval(chronoT); S.partie.horsTemps = true; bilan(); }
      };
      tic(); chronoT = setInterval(tic, 500);
    } else $('ck-chrono').hidden = true;
  }
  function suivante() {
    var P = S.partie; P.i++;
    if (P.i >= P.nq) { bilan(); return; }
    majProgres(); montrer(genere(P.mode === 'niveau' ? P.niveau : P.suite[P.i]));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  $('ck-quitter').addEventListener('click', function () { clearInterval(chronoT); stopAnim(); S.partie = null; S.q = null; accueil(); });
  function etoiles(et, cls) { return [1, 2, 3].map(function (i) { return '<span class="' + cls + (i <= et ? ' est-on' : '') + '" style="--i:' + i + '">★</span>'; }).join(''); }
  function bilan() {
    clearInterval(chronoT); stopAnim();
    var P = S.partie, pct = P.bons / P.nq, p = passeport(), r = fiche(p, S.classe), h = '', nouvelle = null;
    if (P.mode === 'niveau') {
      var et = pct >= 1 ? 3 : pct >= 0.8 ? 2 : pct >= SEUIL ? 1 : 0;
      r.levels[P.niveau] = Math.max(r.levels[P.niveau] || 0, et); r.pct[P.niveau] = Math.max(r.pct[P.niveau] || 0, Math.round(pct * 1000) / 1000);
      sauver(p);
      var tous = nivsClasse(S.classe).every(function (n) { return nivOK(r, n); });
      var msg = et === 3 ? 'Sans une seule erreur&#8239;! Didi est épaté.' : et >= 1 ? 'Niveau réussi, bravo&#8239;! Vise les 3 étoiles.' : 'Il faut 4 bonnes réponses sur 5 pour réussir le niveau. Relis le coup de pouce et retente ta chance&#8239;: tu progresses à chaque essai.';
      var vis = visibles(), idx = vis.indexOf(P.niveau), suiv = idx >= 0 && idx < vis.length - 1 ? vis[idx + 1] : null;
      h += '<div class="ck-bilan ck-carte"><div class="ck-bilan__nomi">' + nomiImg(nomiN(), 104) + '</div><h2>' + niveauTitre(P.niveau) + '</h2>';
      h += '<p class="ck-etoiles" aria-label="' + et + ' étoile' + (et > 1 ? 's' : '') + ' sur 3">' + etoiles(et, 'ck-et') + '</p>';
      h += '<p class="ck-score"><b>' + P.bons + '</b> bonne' + (P.bons > 1 ? 's' : '') + ' réponse' + (P.bons > 1 ? 's' : '') + ' sur ' + P.nq + '</p><p>' + msg + '</p>';
      if (tous && !medaille(r, 'bronze')) h += '<p class="ck-annonce">Tous tes niveaux de ' + S.classe + ' sont réussis&#8239;: l’<b>épreuve Bronze</b> est ouverte&#8239;!</p>';
      h += '<div class="ck-bilan__btns"><button type="button" class="ck-btn" data-rejouer="' + P.niveau + '">Rejouer</button>';
      if (suiv) h += '<button type="button" class="ck-btn ck-btn--go" data-niveau="' + suiv + '">Niveau suivant</button>';
      else if (tous && !medaille(r, 'bronze')) h += '<button type="button" class="ck-btn ck-btn--go" data-epreuve="bronze">Tenter le Bronze</button>';
      else if (!tous && filtreActif()) h += '<a class="ck-btn ck-btn--go" href="?classe=' + S.classe + '">Tous les niveaux de ' + S.classe + '</a>';
      h += '<button type="button" class="ck-btn ck-btn--ghost" data-accueil="1">Tous les niveaux</button></div></div>';
      $('ecran-bilan').innerHTML = h; ecran('ecran-bilan');
      [].forEach.call(d.querySelectorAll('.ck-et.est-on'), function (e, i) { setTimeout(function () { SON.etoile(i); }, 250 + i * 220); });
    } else {
      var T = P.tier, temps = Math.round((Date.now() - P.t0) / 1000), reussi = P.bons >= T.min && !P.horsTemps;
      var f = r.finals[T.id] || { best: 0, total: T.nq, acquis: false };
      f.best = Math.max(f.best || 0, P.bons); f.last = P.bons; f.total = T.nq;
      if (reussi && !f.acquis) { f.acquis = true; f.date = new Date().toISOString().slice(0, 10); nouvelle = T; }
      r.finals[T.id] = f; if (T.id === 'argent') r.final = f; sauver(p);
      h += '<div class="ck-bilan ck-carte"><div class="ck-bilan__med">' + medailleSVG(T, reussi) + '</div><h2>Épreuve ' + T.nom + '</h2>';
      h += '<p class="ck-score"><b>' + P.bons + '</b> sur ' + T.nq + (T.chrono ? ' · ' + (P.horsTemps ? 'temps écoulé' : temps + ' s') : '') + '</p>';
      h += '<p>' + (reussi ? 'Médaille ' + T.nom + ' décrochée en ' + S.classe + '&#8239;! Elle est rangée dans ton passeport.' : 'Il fallait ' + T.min + ' bonnes réponses' + (T.chrono ? ' en moins de ' + T.chrono / 60 + ' minutes' : '') + '. Entraîne-toi sur les niveaux et retente&#8239;: tu en es capable.') + '</p>';
      h += '<div class="ck-bilan__btns"><button type="button" class="ck-btn" data-epreuve="' + T.id + '">Retenter</button><button type="button" class="ck-btn ck-btn--go" data-accueil="1">Mes médailles</button></div></div>';
      $('ecran-bilan').innerHTML = h; ecran('ecran-bilan');
      if (nouvelle) feter(nouvelle);
    }
  }
  $('ecran-bilan').addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-rejouer')) lancerNiveau(+b.getAttribute('data-rejouer'));
    else if (b.hasAttribute('data-niveau')) lancerNiveau(+b.getAttribute('data-niveau'));
    else if (b.hasAttribute('data-epreuve')) lancerEpreuve(b.getAttribute('data-epreuve'));
    else accueil();
  });
  function medailleSVG(T, on) {
    return '<svg class="ck-med' + (on ? ' est-on' : '') + '" viewBox="0 0 120 140" width="110" height="128" aria-hidden="true"><path d="M38 4h18l10 30H48z" fill="#3aa9dd" stroke="#1d1b3a" stroke-width="3" stroke-linejoin="round"/><path d="M82 4H64L54 34h18z" fill="#ff5c7a" stroke="#1d1b3a" stroke-width="3" stroke-linejoin="round"/>' +
      '<circle cx="60" cy="84" r="44" fill="' + (on ? T.coul : '#cfc9ec') + '" stroke="#1d1b3a" stroke-width="4"/>' +
      '<path d="M60 60 L82 72 L82 98 L60 110 L38 98 L38 72 Z" fill="#fff8ec" fill-opacity=".75" stroke="#1d1b3a" stroke-width="3.2" stroke-linejoin="round"/><path d="M38 72 L60 84 L82 72 M60 84 V110" fill="none" stroke="#1d1b3a" stroke-width="3" stroke-linejoin="round"/></svg>';
  }
  function feter(T) {
    var f = $('ck-fete'), conf = '';
    for (var i = 0; i < 26; i++) conf += '<span class="ck-confetti" style="--x:' + Math.round(Math.random() * 100) + ';--d:' + (Math.random() * 0.8).toFixed(2) + 's;--c:' + ['#ff5c7a', '#ffd34d', '#3fbf7f', '#3aa9dd', '#9b6cf0', '#f28b3c'][i % 6] + '"></span>';
    f.innerHTML = '<div class="ck-fete__boite">' + conf + medailleSVG(T, true) + '<p class="ck-fete__t">Médaille ' + T.nom + '&#8239;!</p><p>' + TITRE + ' · ' + S.classe + '</p><button type="button" class="ck-btn ck-btn--go" id="ck-fete-ok">Génial&#8239;!</button></div>';
    f.hidden = false; SON.fanfare();
    var b = $('ck-fete-ok'); b.focus(); b.addEventListener('click', function () { f.hidden = true; });
  }

  /* ======================= accueil ======================= */
  var heroT = null;
  function heroSVG() { return '<svg viewBox="-56 -40 112 80" aria-hidden="true" id="ck-hero-svg"></svg>'; }
  function animerHero() {                                     // un cube qui se plie et se déplie doucement
    clearInterval(heroT);
    var s = $('ck-hero-svg'); if (!s) return;
    var net = C.netCases([[1, 0], [0, 1], [1, 1], [2, 1], [3, 1], [1, 2]]), t0 = Date.now(), reduit = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    function pas() {
      if (!$('ck-hero-svg')) { clearInterval(heroT); return; }
      var u = reduit ? 0.62 : ((Date.now() - t0) % 7000) / 7000, t = u < 0.15 ? 0 : u < 0.45 ? ease((u - 0.15) / 0.3) : u < 0.7 ? 1 : u < 0.95 ? 1 - ease((u - 0.7) / 0.25) : 0;
      var F = C.plier(net, t), cam = C.camera(-0.6 + 0.9 * t * Math.sin(u * 6.28) * 0.3, Math.PI / 2 - (Math.PI / 2 - 0.55) * Math.min(1, t * 1.3)), bx = C.boite(F), ech = 16;
      var g = '', faces = F.map(function (pts, i) { var Q = pts.map(function (p) { var q = C.proj(cam, C.sub(p, bx.c)); return [q[0] * ech, q[1] * ech, q[2]]; }), z = 0; Q.forEach(function (q) { z += q[2]; }); return { Q: Q, z: z, i: i, n: C.normale(pts) }; }).sort(function (a, b) { return a.z - b.z; });
      faces.forEach(function (f) { g += '<polygon points="' + C.pts2(f.Q) + '" class="ck-pface" style="fill:' + C.couleur(['c', 'a', 'b', 'd', 'e', 'f'][f.i], C.ombre(f.n.map(Math.abs))) + '"/>'; });
      s.innerHTML = g;
      if (reduit) clearInterval(heroT);
    }
    pas(); heroT = setInterval(pas, 50);
  }
  function accueil() {
    clearInterval(chronoT); stopAnim();
    d.body.className = 'ck ' + CLS_CSS[S.classe];
    $('ck-marque-classe').textContent = ' · ' + S.classe;
    $('ck-hero-scene').innerHTML = heroSVG() + '<div class="ck-hero__didi">' + ami('didi', 70) + '</div>'; animerHero();
    $('ck-classes').innerHTML = CLASSES.map(function (c) { return '<button type="button" role="tab" class="ck-classe ' + CLS_CSS[c] + '" aria-selected="' + (c === S.classe) + '" tabindex="' + (c === S.classe ? 0 : -1) + '" data-c="' + c + '">' + c + '</button>'; }).join('');
    var r = lire(S.classe), vis = visibles(), h = '';
    if (filtreActif()) h += '<p class="ck-filtre">Les niveaux de ton chapitre. <a href="?classe=' + S.classe + '">Voir tous les niveaux de ' + S.classe + '</a></p>';
    PACKS.filter(function (p) { return p.classe === S.classe; }).forEach(function (p) {
      var niv = p.niv.filter(function (n) { return vis.indexOf(n) >= 0; }); if (!niv.length) return;
      h += '<section class="ck-pack ck-carte" aria-label="Chapitre ' + p.ch + '"><div class="ck-pack__tete">' + ami(p.ami, 52) + '<div><p class="ck-pack__ch">' + S.classe + ' · ' + p.ch + '</p><h2>' + p.titre + '</h2><a class="ck-pack__cours" href="' + p.url + '">Revoir le cours</a></div></div><ul class="ck-niveaux">';
      niv.forEach(function (n) {
        var et = r.levels && r.levels[n] || 0, pc = r.pct && r.pct[n];
        h += '<li><button type="button" class="ck-niveau' + (nivOK(r, n) ? ' est-ok' : '') + '" data-niveau="' + n + '"><span class="ck-niveau__n">' + n + '</span><span class="ck-niveau__t">' + NIV[n].t +
          (typeof pc === 'number' ? '<small>Record&#8239;: ' + Math.round(pc * 100) + '&nbsp;%</small>' : '<small>Pas encore joué</small>') + '</span><span class="ck-niveau__et" aria-label="' + et + ' étoile' + (et > 1 ? 's' : '') + ' sur 3">' + etoiles(et, '') + '</span></button></li>';
      });
      h += '</ul></section>';
    });
    var tous = nivsClasse(S.classe).every(function (n) { return nivOK(r, n); }), nbOk = nivsClasse(S.classe).filter(function (n) { return nivOK(r, n); }).length;
    h += '<section class="ck-epreuves ck-carte" aria-labelledby="ck-ep-t"><h2 id="ck-ep-t">Les médailles de ' + S.classe + '</h2><p class="ck-ep-aide">Réussis chaque niveau de ' + S.classe + ' (4 bonnes réponses sur 5) pour ouvrir l’épreuve Bronze. Chaque médaille ouvre la suivante.</p>';
    if (!tous) h += '<p class="ck-ep-prog">' + nbOk + ' niveau' + (nbOk > 1 ? 'x' : '') + ' réussi' + (nbOk > 1 ? 's' : '') + ' sur ' + nivsClasse(S.classe).length + '.' + (filtreActif() ? ' Les médailles de ' + S.classe + ' demandent aussi les niveaux de tes autres chapitres&#8239;: <a href="?classe=' + S.classe + '">joue tous les niveaux de ' + S.classe + '</a>.' : '') + '</p>';
    h += '<ul class="ck-meds">';
    TIERS.forEach(function (T, i) {
      var acq = medaille(r, T.id), ouvert = i === 0 ? tous : medaille(r, TIERS[i - 1].id), f = r.finals && r.finals[T.id];
      h += '<li class="ck-medl' + (acq ? ' est-acquise' : '') + '">' + medailleSVG(T, acq) + '<div><b>' + T.nom + '</b><small>' + T.nq + ' questions, ' + T.min + ' bonnes' + (T.chrono ? ' en ' + T.chrono / 60 + ' min' : '') + (f ? ' · record ' + f.best + '/' + T.nq : '') + '</small></div>' +
        (ouvert ? '<button type="button" class="ck-btn ' + (acq ? 'ck-btn--ghost' : 'ck-btn--go') + '" data-epreuve="' + T.id + '">' + (acq ? 'Rejouer' : 'Tenter') + '</button>' : '<span class="ck-cadenas" role="img" aria-label="Verrouillée"><svg viewBox="0 0 24 24" width="22" height="22"><rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2.4"/></svg></span>') + '</li>';
    });
    h += '</ul>' + (window.SigmaProg && SigmaProg.openCode ? '<p class="ck-code"><button type="button" class="ck-btn ck-btn--ghost" data-code="1">Mon code de progression</button></p>' : '') + '</section>';   // code de progression des jeux de Pi (sigma-progression.js)
    h += '<details class="ck-carte ck-regles"><summary>Comment jouer&#8239;?</summary><ul>' +
      '<li>Fais <b>tourner les solides</b> en glissant le doigt dessus (ou avec les flèches du clavier)&#8239;: les arêtes cachées sont en pointillés.</li>' +
      '<li>Sur un <b>patron</b>, touche la face ou l’emplacement demandé&#8239;; après ta réponse, Didi plie le patron pour vérifier.</li>' +
      '<li>Pour un nombre, utilise le <b>pavé numérique</b> (ou ton clavier). Pour une valeur exacte, écris seulement le nombre devant π.</li>' +
      '<li>Ta progression reste sur cet appareil. Rien n’est envoyé sur Internet.</li></ul></details>';
    $('ck-accueil-corps').innerHTML = h;
    ecran('ecran-accueil');
  }
  $('ck-classes').addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-c]'); if (!b) return;
    S.classe = b.getAttribute('data-c'); lsSet('pi-jeux-classe', S.classe); S.classeDonnee = false;
    try { history.replaceState(null, '', location.pathname + '?classe=' + S.classe); } catch (er) { /* rien */ }
    accueil(); var nb = d.querySelector('.ck-classe[aria-selected="true"]'); if (nb) nb.focus();
  });
  $('ck-classes').addEventListener('keydown', function (e) {
    var i = CLASSES.indexOf(S.classe), j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : null; if (j === null) return;
    e.preventDefault(); j = (j + 4) % 4; var b = d.querySelector('.ck-classe[data-c="' + CLASSES[j] + '"]'); if (b) b.click();
  });
  $('ck-accueil-corps').addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button'); if (!b) return;
    audio();
    if (b.hasAttribute('data-niveau')) lancerNiveau(+b.getAttribute('data-niveau'));
    else if (b.hasAttribute('data-epreuve')) lancerEpreuve(b.getAttribute('data-epreuve'));
    else if (b.hasAttribute('data-code') && window.SigmaProg) SigmaProg.openCode(function () { accueil(); });
  });

  /* ======================= appareil (premier lancement) ======================= */
  function demanderAppareil(ensuite) {
    var v = $('ck-appareil');
    v.innerHTML = '<div class="ck-dialogue ck-carte">' + nomiImg(nomiN(), 70) + '<h2 id="ck-app-t">Sur quel appareil joues-tu&#8239;?</h2><p>Nomi range tes étoiles et tes médailles sur l’appareil, sans compte et sans rien envoyer.</p>' +
      '<button type="button" class="ck-app" data-m="perso"><b>Mon téléphone</b><small>Ma progression est gardée.</small></button>' +
      '<button type="button" class="ck-app" data-m="lycee"><b>Ordinateur du collège</b><small>Tout s’efface quand je ferme le navigateur.</small></button></div>';
    v.hidden = false; v.querySelector('.ck-app').focus();
    v.onclick = function (e) { var b = e.target.closest && e.target.closest('[data-m]'); if (!b) return; lsSet('sigma-appareil', b.getAttribute('data-m')); v.hidden = true; v.innerHTML = ''; if (ensuite) ensuite(); };
  }

  /* ======================= démarrage ======================= */
  function demarrer() { accueil(); var n = URLP && parseInt(URLP.get('niveau'), 10); if (n && visibles().indexOf(n) >= 0) lancerNiveau(n); }
  if (!appareil() && !window.__CK_TEST) demanderAppareil(demarrer); else demarrer();

  /* ======================= accès pour les tests automatiques (aucun effet sur le jeu) ======================= */
  function infoDe(q) {
    var cib = [].map.call(svg.querySelectorAll('[data-cible]'), function (e) { return e.getAttribute('data-cible'); });
    return { kind: q.kind, niveau: q.niveau, data: q.data, attendu: q.attendu === undefined ? null : q.attendu, pi: !!q.pi, unite: q.unite || null, multi: !!q.multi,
      chips: q.chips ? q.chips.map(function (c) { return { ok: !!c.ok, h: c.h, data: c.data || null, why: c.why || '' }; }) : null, bravo: q.bravo || '', sr: [].map.call(d.querySelectorAll('#ck-choix .ck-sr'), function (e) { return e.textContent; }), cibles: cib, consigne: $('ck-consigne').textContent, aide: $('ck-aide').textContent };
  }
  window.__CK = {
    etat: function () { return { classe: S.classe, ecran: ['ecran-accueil', 'ecran-jeu', 'ecran-bilan'].filter(function (e) { return !$(e).hidden; })[0], partie: S.partie ? { mode: S.partie.mode, i: S.partie.i, nq: S.partie.nq, bons: S.partie.bons } : null, fini: S.fini, niveau: S.q ? S.q.niveau : null, visibles: visibles(), sel: S.sel.slice(), saisie: S.saisie, cam: S.cam.slice(), pli: S.pli }; },
    tirage: function (n, graine) { if (graine) C.semer(graine); S.partie = { mode: 'test', nq: 99, i: 0, bons: 0, res: [] }; ecran('ecran-jeu'); var q = genere(n); montrer(q); return infoDe(q); },
    essais: function (liste) { var q = S.q; return liste.map(function (r) { try { return !!q.ok(r); } catch (e) { return 'erreur ' + e.message; } }); },
    diag: function (r) { return S.q && S.q.diag ? S.q.diag(r) : ''; },
    courante: function () { return S.q ? infoDe(S.q) : null; },
    stop: stopAnim, accueil: accueil
  };
}());
