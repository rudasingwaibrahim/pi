/* af-jeu.js — L'Atelier de Filou (π Pi) : moteur du jeu.
   - Planche à clous en SVG (viewBox en carreaux) : points fixes (croix), points mobiles (gros disques), droites, segments,
     figures, flèches (vecteurs), angles colorés, cercles. Les points mobiles s'accrochent aux clous.
   - Commandes : glisser au doigt ou à la souris, toucher un clou pour y poser le point choisi ; clavier : flèches, Espace, Entrée.
   - Conventions de la salle de jeux de Pi : ?classe=6e (sinon classe mémorisée « pi-jeux-classe »), ?niveaux=1-3,5, ?niveau=N.
     Médailles PAR CLASSE : fiche « atelier-filou@6e » du passeport des jeux (clé « sigma-passeport-v1 » ; « Mon téléphone » →
     localStorage, sinon sessionStorage). Bronze, Argent, Or, Platine (les plus rapides).
   - Sons originaux synthétisés (Web Audio), coupables (localStorage « atelier-sons »). Thème jour / nuit de Pi (« pi-theme »).
     Rien n'est envoyé sur le réseau. */
(function () {
  'use strict';
  var A_ = window.AF, COLS = A_.COLS, LIG = A_.LIGNES, eq = A_.eq;
  var SLUG = 'atelier-filou', TITRE = 'L’Atelier de Filou', NQ = 5, SEUIL = 0.7;
  var d = document, $ = function (id) { return d.getElementById(id); };
  var CLASSES = ['6e', '5e', '4e', '3e'], CLS_CSS = { '6e': 'pi--sixieme', '5e': 'pi--cinquieme', '4e': 'pi--quatrieme', '3e': 'pi--troisieme' };
  var TIERS = [
    { id: 'bronze', nom: 'Bronze', nq: 8, min: 6, coul: '#d98b4a' },
    { id: 'argent', nom: 'Argent', nq: 10, min: 9, coul: '#b9c3cf' },
    { id: 'or', nom: 'Or', nq: 12, min: 11, coul: '#f3c623' },
    { id: 'platine', nom: 'Platine', nq: 10, min: 9, coul: '#9fe6e0', chrono: 300 }
  ];
  var BRAVO = ['Bravo&#8239;!', 'Pile sur le bon clou&#8239;!', 'Construction parfaite&#8239;!', 'Filou applaudit&#8239;!', 'Bien vu&#8239;!', 'Super, continue&#8239;!', 'Précis comme une équerre&#8239;!', 'Exact&#8239;!'];
  var PRESQUE = ['Presque&#8239;!', 'Pas tout à fait…', 'On y est presque&#8239;!', 'Bonne idée, mais…'];
  var NS = 'http://www.w3.org/2000/svg';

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
  var S = { classe: null, partie: null, q: null, pos: {}, sel: null, fini: false };
  function nivsClasse(c) { return A_.PACKS.filter(function (p) { return p.classe === c; }).reduce(function (a, p) { return a.concat(p.niv); }, []); }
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
  var AC = window.AudioContext || window.webkitAudioContext, actx = null, sortie = null, sonsOn = lsGet('atelier-sons') !== '0', dernierToc = 0;
  function audio() {
    if (!AC || !sonsOn) return null;
    try {
      if (!actx) { actx = new AC(); sortie = actx.createGain(); sortie.gain.value = 0.5; sortie.connect(actx.destination); }
      if (actx.state === 'suspended') actx.resume();
    } catch (e) { return null; }
    return actx;
  }
  function note(f, t, dur, type, vol, f2) {
    var c = audio(); if (!c) return;
    var o = c.createOscillator(), g = c.createGain(), t0 = c.currentTime + (t || 0);
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(sortie); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  var SON = {
    toc: function () { var n = Date.now(); if (n - dernierToc < 40) return; dernierToc = n; note(1180, 0, 0.05, 'triangle', 0.06, 760); },
    prise: function () { note(520, 0, 0.08, 'sine', 0.1, 700); },
    pose: function () { note(300, 0, 0.16, 'triangle', 0.12, 180); note(900, 0.02, 0.06, 'sine', 0.05); },
    ok: function () { [587.33, 739.99, 880, 1174.66].forEach(function (f, i) { note(f, i * 0.07, 0.25, 'sine', 0.15); note(f * 2, i * 0.07 + 0.02, 0.12, 'triangle', 0.04); }); },
    ko: function () { note(330, 0, 0.18, 'triangle', 0.13, 300); note(247, 0.16, 0.3, 'sine', 0.13, 220); },
    puce: function () { note(760, 0, 0.07, 'triangle', 0.1, 980); },
    fanfare: function () {
      [[440, 0], [554.37, 0.1], [659.25, 0.2], [880, 0.32], [739.99, 0.46], [880, 0.56]].forEach(function (x) { note(x[0], x[1], 0.24, 'triangle', 0.15); });
      [440, 554.37, 659.25, 880].forEach(function (f) { note(f, 0.74, 1, 'sine', 0.08); });
    },
    etoile: function (i) { note(990 + i * 200, 0, 0.2, 'sine', 0.13, 1320 + i * 240); }
  };
  function majSons() { var b = $('af-sons'); b.setAttribute('aria-pressed', sonsOn ? 'true' : 'false'); b.title = sonsOn ? 'Couper les sons' : 'Activer les sons'; }
  $('af-sons').addEventListener('click', function () { sonsOn = !sonsOn; lsSet('atelier-sons', sonsOn ? '1' : '0'); majSons(); if (sonsOn) SON.puce(); });
  majSons();

  /* ======================= thème jour / nuit (clé de Pi) ======================= */
  function theme() { return d.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }
  function majTheme() {
    var t = theme(), b = $('af-theme');
    b.setAttribute('aria-pressed', t === 'dark' ? 'true' : 'false'); b.title = t === 'dark' ? 'Revenir au mode jour' : 'Passer au mode nuit';
    var mt = d.querySelector('meta[name="theme-color"]'); if (mt) mt.content = t === 'dark' ? '#16132b' : '#fff8ec';
  }
  $('af-theme').addEventListener('click', function () { var t = theme() === 'dark' ? 'light' : 'dark'; lsSet('pi-theme', t); d.documentElement.setAttribute('data-theme', t); majTheme(); });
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
  function ami(nom, w) { return '<img class="af-ami" src="/assets/amis/' + nom + '.svg" alt="" width="' + w + '" height="' + Math.round(w * 1.08) + '">'; }

  /* ======================= la planche à clous ======================= */
  var svg = $('af-svg'), planche = $('af-planche');
  var PAD = 0.8;
  svg.setAttribute('viewBox', (-PAD) + ' ' + (-PAD) + ' ' + (COLS + 2 * PAD) + ' ' + (LIG + 2 * PAD));
  function f2(x) { return (Math.round(x * 1000) / 1000).toString(); }
  function el(tag, at, txt) { var e = d.createElementNS(NS, tag); for (var k in at) if (at[k] !== undefined && at[k] !== null) e.setAttribute(k, at[k]); if (txt !== undefined) e.textContent = txt; return e; }
  function coord(nom) {                                    // position d'un point (fixe ou mobile) par son nom
    if (S.pos[nom]) return S.pos[nom];
    var f = S.q && S.q.fig && S.q.fig.pts ? S.q.fig.pts.filter(function (p) { return p.nom === nom; })[0] : null;
    return f ? f.p : null;
  }
  function clip(a, b) {                                     // droite (a, b) coupée au cadre de la planche
    var x0 = -0.45, y0 = -0.45, x1 = COLS + 0.45, y1 = LIG + 0.45, dx = b[0] - a[0], dy = b[1] - a[1], ts = [];
    if (dx) { [x0, x1].forEach(function (x) { var t = (x - a[0]) / dx, y = a[1] + t * dy; if (y >= y0 - 1e-9 && y <= y1 + 1e-9) ts.push(t); }); }
    if (dy) { [y0, y1].forEach(function (y) { var t = (y - a[1]) / dy, x = a[0] + t * dx; if (x >= x0 - 1e-9 && x <= x1 + 1e-9) ts.push(t); }); }
    if (ts.length < 2) return null;
    var tm = Math.min.apply(null, ts), tM = Math.max.apply(null, ts);
    return [[a[0] + tm * dx, a[1] + tm * dy], [a[0] + tM * dx, a[1] + tM * dy]];
  }
  function labelPos(p, autour, k) {                          // étiquette poussée loin des autres points
    k = k || 1;
    var dirs = [[0.42, -0.42], [-0.42, -0.42], [0.42, 0.5], [-0.42, 0.5], [0, -0.55], [0.55, 0.05], [-0.55, 0.05], [0, 0.65]].map(function (dd) { return [dd[0] * k, dd[1] * k]; }), best = dirs[0], bs = -1;
    dirs.forEach(function (dd) {
      var q = [p[0] + dd[0], p[1] + dd[1]], sc = 9;
      autour.forEach(function (o) { if (o === p) return; var dx = o[0] - q[0], dy = o[1] - q[1], dist = Math.sqrt(dx * dx + dy * dy); if (dist < sc) sc = dist; });
      if (q[0] < -0.5 || q[0] > COLS + 0.5 || q[1] < -0.4 || q[1] > LIG + 0.6) sc -= 5;
      if (sc > bs + 0.05) { bs = sc; best = dd; }
    });
    return [p[0] + best[0], p[1] + best[1] + 0.18];
  }
  function fleche(g, a, b, cls, nom, attrs) {
    var dx = b[0] - a[0], dy = b[1] - a[1], L = Math.sqrt(dx * dx + dy * dy); if (L < 1e-6) return;
    var ux = dx / L, uy = dy / L, h = Math.min(0.42, L * 0.45), bx = b[0] - ux * h, by = b[1] - uy * h;
    var at = { class: 'af-vec ' + (cls || '') }; for (var k in attrs) at[k] = attrs[k];
    var gg = el('g', at);
    gg.appendChild(el('path', { d: 'M' + f2(a[0]) + ' ' + f2(a[1]) + 'L' + f2(bx) + ' ' + f2(by), class: 'af-vec__trait' }));
    gg.appendChild(el('path', { d: 'M' + f2(b[0]) + ' ' + f2(b[1]) + 'L' + f2(bx - uy * h * 0.55) + ' ' + f2(by + ux * h * 0.55) + 'L' + f2(bx + uy * h * 0.55) + ' ' + f2(by - ux * h * 0.55) + 'Z', class: 'af-vec__tete' }));
    if (nom) {
      var mx = (a[0] + b[0]) / 2 - uy * 0.5, my = (a[1] + b[1]) / 2 + ux * 0.5 + 0.18;
      gg.appendChild(el('text', { x: f2(mx), y: f2(my), class: 'af-lbl af-lbl--vec' }, nom));
      gg.appendChild(el('path', { d: 'M' + f2(mx - 0.2) + ' ' + f2(my - 0.52) + 'h0.4m-0.12 -0.09l0.12 0.09l-0.12 0.09', class: 'af-vec__mini' }));
    }
    g.appendChild(gg);
  }
  function arc(s, a, b, R) {                                  // secteur angulaire (< 180°) de sommet s
    var t1 = Math.atan2(a[1] - s[1], a[0] - s[0]), t2 = Math.atan2(b[1] - s[1], b[0] - s[0]), dt = t2 - t1;
    while (dt <= -Math.PI) dt += 2 * Math.PI; while (dt > Math.PI) dt -= 2 * Math.PI;
    var p1 = [s[0] + R * Math.cos(t1), s[1] + R * Math.sin(t1)], p2 = [s[0] + R * Math.cos(t1 + dt), s[1] + R * Math.sin(t1 + dt)];
    return { d: 'M' + f2(s[0]) + ' ' + f2(s[1]) + 'L' + f2(p1[0]) + ' ' + f2(p1[1]) + 'A' + R + ' ' + R + ' 0 0 ' + (dt > 0 ? 1 : 0) + ' ' + f2(p2[0]) + ' ' + f2(p2[1]) + 'Z', mil: t1 + dt / 2 };
  }
  function dessinerFig(g, F, dyn) {
    if (!F) return;
    var autour = [];
    (F.pts || []).forEach(function (p) { autour.push(p.p); });
    Object.keys(S.pos).forEach(function (k) { autour.push(S.pos[k]); });
    (F.cercles || []).forEach(function (c) { g.appendChild(el('circle', { cx: c.c[0], cy: c.c[1], r: f2(Math.sqrt(c.r2)), class: 'af-cercle ' + (c.cls || ''), 'data-cx': c.c[0], 'data-cy': c.c[1], 'data-r2': c.r2 })); });
    (F.polys || []).forEach(function (pl) {
      var pts = pl.pts || pl.noms.map(coord); if (pts.some(function (p) { return !p; })) return;
      var at = { points: pts.map(function (p) { return p[0] + ',' + p[1]; }).join(' '), class: 'af-poly af-poly--' + (pl.cls || 'fig') };
      if (pl.pts) at['data-pts'] = pts.map(function (p) { return p[0] + ',' + p[1]; }).join(';');
      g.appendChild(el('polygon', at));
    });
    (F.droites || []).forEach(function (dr) {
      var c = clip(dr.a, dr.b); if (!c) return;
      g.appendChild(el('line', { x1: f2(c[0][0]), y1: f2(c[0][1]), x2: f2(c[1][0]), y2: f2(c[1][1]), class: 'af-droite af-droite--' + (dr.cls || 'd'),
        'data-nom': dr.nom || null, 'data-a': dr.a.join(','), 'data-b': dr.b.join(',') }));
      if (dr.nom) {                                         // nom près du bout le plus dégagé
        var e = c[1][1] < c[0][1] ? c[1] : c[0]; if (Math.abs(c[1][1] - c[0][1]) < 0.01) e = c[1][0] > c[0][0] ? c[1] : c[0];
        var ux = c[1][0] - c[0][0], uy = c[1][1] - c[0][1], L = Math.sqrt(ux * ux + uy * uy), sx = e === c[1] ? -1 : 1;
        var lx = e[0] + sx * ux / L * 0.9 + uy / L * 0.45, ly = e[1] + sx * uy / L * 0.9 - ux / L * 0.45 + 0.2;
        lx = Math.max(-0.35, Math.min(COLS + 0.35, lx)); ly = Math.max(0, Math.min(LIG + 0.4, ly));
        g.appendChild(el('text', { x: f2(lx), y: f2(ly), class: 'af-lbl af-lbl--droite' }, dr.nom));
      }
    });
    (F.ligneMobile ? [F.ligneMobile] : []).forEach(function (lm) {
      var a = coord(lm[0]), b = coord(lm[1]); if (!a || !b || eq(a, b)) return;
      var c = clip(a, b); if (c) g.appendChild(el('line', { x1: f2(c[0][0]), y1: f2(c[0][1]), x2: f2(c[1][0]), y2: f2(c[1][1]), class: 'af-droite af-droite--eleve' }));
    });
    (F.segs || []).forEach(function (sg) {
      var a = sg.pa || coord(sg.a), b = sg.pb || coord(sg.b); if (!a || !b) return;
      g.appendChild(el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], class: 'af-seg af-seg--' + (sg.cls || 'fig') }));
    });
    (F.angles || []).forEach(function (an) {
      var A = arc(an.s, an.a, an.b, an.cls === 'num' ? 0.7 : 0.9);
      var gg = el('g', { class: 'af-angle af-angle--' + an.cls, 'data-s': an.s.join(','), 'data-a': an.a.join(','), 'data-b': an.b.join(','), 'data-num': an.num || null });
      gg.appendChild(el('path', { d: A.d }));
      if (an.num) gg.appendChild(el('text', { x: f2(an.s[0] + 1.25 * Math.cos(A.mil)), y: f2(an.s[1] + 1.25 * Math.sin(A.mil) + 0.2), class: 'af-lbl af-lbl--num' }, String(an.num)));
      g.appendChild(gg);
    });
    (F.vecs || []).forEach(function (v) { fleche(g, v.a, v.b, v.cls, v.nom, { 'data-a': v.a.join(','), 'data-b': v.b.join(','), 'data-nom': v.nom || null }); });
    (F.vecsMobiles || []).forEach(function (v) { var a = coord(v[0]), b = coord(v[1]); if (a && b) fleche(g, a, b, 'af-vec--eleve'); });
    (F.pts || []).forEach(function (p) {
      var x = p.p[0], y = p.p[1], gg = el('g', { class: 'af-pt' + (p.centre ? ' af-pt--centre' : ''), 'data-nom': p.nom, 'data-x': x, 'data-y': y });
      var r = 0.2;
      gg.appendChild(el('path', { d: 'M' + (x - r) + ' ' + (y - r) + 'L' + (x + r) + ' ' + (y + r) + 'M' + (x + r) + ' ' + (y - r) + 'L' + (x - r) + ' ' + (y + r), class: 'af-croix' }));
      var lp = labelPos(p.p, autour);
      gg.appendChild(el('text', { x: f2(lp[0]), y: f2(lp[1]), class: 'af-lbl' + (p.petit ? ' af-lbl--petit' : '') }, p.nom));
      g.appendChild(gg);
    });
  }
  function dessiner() {
    var q = S.q; svg.innerHTML = '';
    var grille = el('g', { class: 'af-grille' }), s = '';
    for (var x = 0; x <= COLS; x++) s += 'M' + x + ' 0V' + LIG;
    for (var y = 0; y <= LIG; y++) s += 'M0 ' + y + 'H' + COLS;
    grille.appendChild(el('rect', { x: -PAD + 0.15, y: -PAD + 0.15, width: COLS + 2 * PAD - 0.3, height: LIG + 2 * PAD - 0.3, rx: 0.5, class: 'af-bois' }));
    grille.appendChild(el('path', { d: s, class: 'af-lignes' }));
    var clous = '';
    for (var cx = 0; cx <= COLS; cx++) for (var cy = 0; cy <= LIG; cy++) clous += 'M' + cx + ' ' + cy + 'h0.001';
    grille.appendChild(el('path', { d: clous, class: 'af-clous' }));
    svg.appendChild(grille);
    if (!q) return;
    var fig = el('g', { class: 'af-fig' }); dessinerFig(fig, q.fig); svg.appendChild(fig);
    if (S.fini && q.apres) { var ap = el('g', { class: 'af-apres' }); dessinerFig(ap, q.apres); svg.appendChild(ap); }
    if (S.fini && S.fantomes) S.fantomes.forEach(function (f) {
      var gg = el('g', { class: 'af-fantome' }); gg.appendChild(el('circle', { cx: f.p[0], cy: f.p[1], r: 0.36 }));
      gg.appendChild(el('text', { x: f2(f.p[0] + 0.5), y: f2(f.p[1] - 0.45), class: 'af-lbl af-lbl--ok' }, f.nom)); svg.appendChild(gg);
    });
    var mob = el('g', { class: 'af-mobiles' });
    (q.mobiles || []).forEach(function (nom) {
      var p = S.pos[nom]; if (!p) return;
      var etat = S.fini ? (S.justes && S.justes[nom] === false ? ' est-faux' : ' est-fige') : nom === S.sel ? ' est-choisi' : '';
      var gg = el('g', { class: 'af-mob' + etat, 'data-nom': nom, 'data-x': p[0], 'data-y': p[1] });
      gg.appendChild(el('circle', { cx: p[0], cy: p[1], r: 0.8, class: 'af-mob__zone' }));
      gg.appendChild(el('circle', { cx: p[0], cy: p[1], r: 0.52, class: 'af-mob__halo' }));
      gg.appendChild(el('circle', { cx: p[0], cy: p[1], r: 0.3, class: 'af-mob__pt' }));
      var autour = (q.fig.pts || []).map(function (f) { return f.p; }).concat(q.mobiles.filter(function (k) { return k !== nom; }).map(function (k) { return S.pos[k]; }));
      var lp = labelPos(p, autour, 1.5);
      gg.appendChild(el('text', { x: f2(lp[0]), y: f2(lp[1]), class: 'af-lbl af-lbl--mob' }, nom));
      mob.appendChild(gg);
    });
    svg.appendChild(mob);
  }
  /* pointeurs : glisser un point, ou toucher un clou pour y poser le point choisi */
  function versPlanche(e) {
    var m = svg.getScreenCTM(); if (!m) return null;
    var pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; var r = pt.matrixTransform(m.inverse());
    return [r.x, r.y];
  }
  function clou(p) { return [Math.max(0, Math.min(COLS, Math.round(p[0]))), Math.max(0, Math.min(LIG, Math.round(p[1])))]; }
  var drag = null;
  function bouger(nom, c) {
    if (!eq(S.pos[nom], c)) { S.pos[nom] = c; SON.toc(); dessiner(); annoncer(nom); }
  }
  function annoncer(nom) { var p = S.pos[nom]; $('af-annonce').textContent = 'Point ' + nom + ' : colonne ' + p[0] + ', ligne ' + p[1]; }
  planche.addEventListener('pointerdown', function (e) {
    audio();
    if (!S.q || S.fini || S.q.kind !== 'placer') return;
    var p = versPlanche(e); if (!p) return;
    var best = null, bd = 0.95;
    S.q.mobiles.forEach(function (nom) { var m = S.pos[nom], dd = Math.hypot(m[0] - p[0], m[1] - p[1]); if (dd < bd) { bd = dd; best = nom; } });
    if (best) { S.sel = best; SON.prise(); } else bouger(S.sel, clou(p));
    drag = { id: e.pointerId, nom: S.sel };
    try { planche.setPointerCapture(e.pointerId); } catch (er) { /* rien */ }
    dessiner(); e.preventDefault();
  });
  planche.addEventListener('pointermove', function (e) {
    if (!drag || drag.id !== e.pointerId) return;
    var p = versPlanche(e); if (p) bouger(drag.nom, clou(p));
    e.preventDefault();
  });
  function finDrag(e) { if (drag && drag.id === e.pointerId) { drag = null; SON.pose(); dessiner(); } }
  planche.addEventListener('pointerup', finDrag); planche.addEventListener('pointercancel', finDrag);
  planche.addEventListener('keydown', function (e) {
    if (!S.q || S.fini) return;
    if (e.key === 'Enter') { e.preventDefault(); if (S.q.kind === 'placer') valider(); return; }
    if (S.q.kind !== 'placer') return;
    var dirs = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (dirs[e.key]) { e.preventDefault(); var p = S.pos[S.sel]; bouger(S.sel, clou([p[0] + dirs[e.key][0], p[1] + dirs[e.key][1]])); }
    else if (e.key === ' ') { e.preventDefault(); var ms = S.q.mobiles, i = ms.indexOf(S.sel); S.sel = ms[(i + 1) % ms.length]; dessiner(); annoncer(S.sel); }
  });

  /* ======================= questions ======================= */
  var CONT = $('af-retour-q');
  function genere(n) { var q = A_.NIVEAUX[n].g(); q.niveau = n; return q; }
  function occupe(q) { var o = (q.fig.pts || []).map(function (p) { return p.p; }); return o; }
  function bord() {                                       // un clou du bord de la planche (la « réserve » des points)
    var k = A_.ri(0, 2 * (COLS + LIG) - 1);
    if (k <= COLS) return [k, LIG]; k -= COLS + 1;
    if (k < LIG) return [COLS, LIG - 1 - k]; k -= LIG;
    if (k < COLS) return [COLS - 1 - k, 0]; k -= COLS;
    return [0, Math.min(LIG - 1, k + 1)];
  }
  function departs(q) {                                    // positions de départ des points mobiles : loin des réponses
    var pris = occupe(q), pos = {};
    q.mobiles.forEach(function (nom, i) {
      for (var essai = 0; essai < 400; essai++) {
        var c = essai < 300 ? bord() : [A_.ri(0, COLS), A_.ri(0, LIG)];
        if (pris.some(function (p) { return eq(p, c); })) continue;
        if (q.sol[nom] && Math.abs(c[0] - q.sol[nom][0]) + Math.abs(c[1] - q.sol[nom][1]) < 3) continue;
        pos[nom] = c;
        if (i === q.mobiles.length - 1) { var tous = {}; q.mobiles.forEach(function (k) { tous[k] = pos[k]; }); if (q.ok(tous) && essai < 399) continue; }
        pris.push(c); break;
      }
      if (!pos[nom]) pos[nom] = [0, 0];
    });
    return pos;
  }
  function montrer(q) {
    S.q = q; S.fini = false; S.fantomes = null; S.justes = null;
    $('af-consigne').innerHTML = (q.intro ? '<p class="af-intro">' + q.intro + '</p>' : '') + '<p class="af-math-p">' + q.math + '</p>';
    $('af-aide').hidden = true; $('af-aide-btn').setAttribute('aria-expanded', 'false'); $('af-aide').innerHTML = '<p>' + (q.aide || '') + '</p>';
    CONT.hidden = true; CONT.innerHTML = '';
    var choix = q.kind === 'choix';
    $('af-choix').innerHTML = ''; $('af-choix').hidden = !choix;
    if (choix) q.chips.forEach(function (c, i) {
      var b = d.createElement('button'); b.type = 'button'; b.className = 'af-puce'; b.innerHTML = c.h; b.setAttribute('data-i', i);
      b.addEventListener('click', function () { repondrePuce(i); }); $('af-choix').appendChild(b);
    });
    $('af-valider').hidden = choix; $('af-aide-btn').hidden = !q.aide;
    S.pos = choix ? {} : departs(q); S.sel = choix ? null : q.mobiles[0];
    planche.classList.toggle('est-lecture', choix);
    planche.setAttribute('aria-label', choix ? 'Planche à clous (figure à observer)' : 'Planche à clous : déplace ' + (q.mobiles.length > 1 ? 'les points ' + q.mobiles.join(', ') : 'le point ' + q.mobiles[0]));
    $('af-planche-aide').hidden = choix;
    dessiner();
  }
  function valider() {
    var q = S.q; if (!q || S.fini || q.kind !== 'placer') return;
    var ok = !!q.ok(S.pos);
    S.fini = true;
    S.justes = {};
    var unique = q.mobiles.every(function (nom) { return q.sol[nom]; }) && q.ok(q.sol) && !(q.multi);
    if (!ok) {
      // points faux : ceux qui diffèrent de la solution quand elle est unique pour ce point
      q.mobiles.forEach(function (nom) { S.justes[nom] = eq(S.pos[nom], q.sol[nom]); });
      S.fantomes = q.mobiles.filter(function (nom) { return !S.justes[nom]; }).map(function (nom) { return { nom: nom, p: q.sol[nom] }; });
      if (!S.fantomes.length) q.mobiles.forEach(function (nom) { S.justes[nom] = false; });
    }
    var expli = ok ? (q.bravo || '') : q.diag ? q.diag(S.pos) : '';
    dessiner();
    var plusieurs = q.math.indexOf('Place un point') >= 0 || q.math.indexOf('pour que le triangle') >= 0 || q.math.indexOf('Déplace les points P et Q') >= 0 || q.math.indexOf('pour que la droite (FG)') >= 0;
    finQuestion(ok, expli, ok ? '' : (plusieurs ? 'Une bonne réponse possible est dessinée en vert.' : 'La bonne position est dessinée en vert.'));
  }
  function repondrePuce(i) {
    var q = S.q; if (!q || S.fini) return;
    audio(); S.fini = true;
    var c = q.chips[i], bs = $('af-choix').querySelectorAll('.af-puce');
    [].forEach.call(bs, function (b, j) { b.disabled = true; if (q.chips[j].ok) b.classList.add('est-juste'); if (j === i && !c.ok) b.classList.add('est-faux'); });
    dessiner();
    finQuestion(c.ok, c.ok ? (q.bravo || '') : c.why, c.ok ? '' : 'La bonne réponse est en vert.');
  }
  function finQuestion(ok, expli, rep) {
    var P = S.partie; P.res.push(ok); if (ok) P.bons++;
    (ok ? SON.ok : SON.ko)();
    var pack = A_.PACKS.filter(function (p) { return p.niv.indexOf(S.q.niveau) >= 0; })[0];
    var titre = ok ? BRAVO[Math.floor(Math.random() * BRAVO.length)] : PRESQUE[Math.floor(Math.random() * PRESQUE.length)];
    CONT.className = 'af-retour-q ' + (ok ? 'est-ok' : 'est-ko');
    CONT.innerHTML = '<div class="af-rq-ami">' + ami(pack ? pack.ami : 'filou', 56) + '</div><div class="af-rq-txt"><p class="af-rq-t">' + titre + '</p>' +
      (expli ? '<p>' + expli + '</p>' : '') + (rep ? '<p class="af-rq-rep">' + rep + '</p>' : '') +
      (!ok ? '<p class="af-rq-enc">Chaque erreur t’apprend quelque chose&#8239;: tu vas y arriver.</p>' : '') +
      '<button type="button" class="af-btn af-btn--go" id="af-suite">' + (P.i + 1 >= P.nq ? 'Voir mon bilan' : 'Question suivante') + '</button></div>';
    CONT.hidden = false; $('af-valider').hidden = true; $('af-aide-btn').hidden = true; $('af-aide').hidden = true;
    majProgres();
    $('af-suite').addEventListener('click', suivante);
    setTimeout(function () { var b = $('af-suite'); if (b) { b.focus({ preventScroll: true }); CONT.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }, 30);
  }
  $('af-valider').addEventListener('click', function () { audio(); valider(); });
  $('af-aide-btn').addEventListener('click', function () { var a = $('af-aide'), o = a.hidden; a.hidden = !o; this.setAttribute('aria-expanded', o ? 'true' : 'false'); });

  /* ======================= parties : niveaux et épreuves ======================= */
  function ecran(id) { ['ecran-accueil', 'ecran-jeu', 'ecran-bilan'].forEach(function (e) { $(e).hidden = e !== id; }); window.scrollTo(0, 0); }
  function majProgres() {
    var P = S.partie, h = '';
    for (var i = 0; i < P.nq; i++) h += '<span class="af-pas' + (i < P.res.length ? (P.res[i] ? ' est-ok' : ' est-ko') : i === P.i ? ' est-cours' : '') + '"></span>';
    $('af-progres').innerHTML = h;
  }
  function niveauTitre(n) { return 'Niveau ' + n + ' · ' + A_.NIVEAUX[n].t; }
  function lancerNiveau(n) {
    S.partie = { mode: 'niveau', niveau: n, nq: NQ, i: 0, bons: 0, res: [] };
    $('af-niv').innerHTML = niveauTitre(n); $('af-chrono').hidden = true;
    ecran('ecran-jeu'); majProgres(); montrer(genere(n));
    try { history.replaceState(null, '', majURL(n)); } catch (e) { /* rien */ }
  }
  function majURL(n) { var p = new URLSearchParams(location.search); p.set('classe', S.classe); if (n) p.set('niveau', n); else p.delete('niveau'); return location.pathname + '?' + p.toString(); }
  var chronoT = null;
  function lancerEpreuve(tid) {
    var T = TIERS.filter(function (t) { return t.id === tid; })[0], niv = nivsClasse(S.classe), suite = [];
    while (suite.length < T.nq) suite = suite.concat(A_.melange(niv));
    S.partie = { mode: 'epreuve', tier: T, nq: T.nq, i: 0, bons: 0, res: [], suite: suite.slice(0, T.nq), t0: Date.now() };
    $('af-niv').textContent = 'Épreuve ' + T.nom + ' · ' + S.classe;
    ecran('ecran-jeu'); majProgres(); montrer(genere(S.partie.suite[0]));
    clearInterval(chronoT);
    if (T.chrono) {
      $('af-chrono').hidden = false;
      var tic = function () {
        var r = Math.max(0, T.chrono - Math.floor((Date.now() - S.partie.t0) / 1000));
        $('af-chrono').textContent = Math.floor(r / 60) + ':' + ('0' + r % 60).slice(-2);
        $('af-chrono').classList.toggle('est-urgent', r <= 30);
        if (r <= 0) { clearInterval(chronoT); S.partie.horsTemps = true; bilan(); }
      };
      tic(); chronoT = setInterval(tic, 500);
    } else $('af-chrono').hidden = true;
  }
  function suivante() {
    var P = S.partie; P.i++;
    if (P.i >= P.nq) { bilan(); return; }
    majProgres(); montrer(genere(P.mode === 'niveau' ? P.niveau : P.suite[P.i]));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  $('af-quitter').addEventListener('click', function () { clearInterval(chronoT); S.partie = null; S.q = null; accueil(); });

  function etoiles(et, cls) { return [1, 2, 3].map(function (i) { return '<span class="' + cls + (i <= et ? ' est-on' : '') + '" style="--i:' + i + '">★</span>'; }).join(''); }
  function bilan() {
    clearInterval(chronoT);
    var P = S.partie, pct = P.bons / P.nq, p = passeport(), r = fiche(p, S.classe), h = '', nouvelle = null;
    if (P.mode === 'niveau') {
      var et = pct >= 1 ? 3 : pct >= 0.8 ? 2 : pct >= SEUIL ? 1 : 0;
      r.levels[P.niveau] = Math.max(r.levels[P.niveau] || 0, et); r.pct[P.niveau] = Math.max(r.pct[P.niveau] || 0, Math.round(pct * 1000) / 1000);
      sauver(p);
      var tous = nivsClasse(S.classe).every(function (n) { return nivOK(r, n); });
      var msg = et === 3 ? 'Sans une seule erreur&#8239;! Filou est épaté.' : et >= 1 ? 'Niveau réussi, bravo&#8239;! Vise les 3 étoiles.' : 'Il faut 70&nbsp;% de bonnes réponses pour réussir le niveau (4 sur 5). Relis le coup de pouce et retente ta chance&#8239;: tu progresses à chaque essai.';
      var vis = visibles(), idx = vis.indexOf(P.niveau), suiv = idx >= 0 && idx < vis.length - 1 ? vis[idx + 1] : null;
      h += '<div class="af-bilan af-carte"><div class="af-bilan__nomi">' + nomiImg(nomiN(), 104) + '</div><h2>' + niveauTitre(P.niveau) + '</h2>';
      h += '<p class="af-etoiles" aria-label="' + et + ' étoile' + (et > 1 ? 's' : '') + ' sur 3">' + etoiles(et, 'af-et') + '</p>';
      h += '<p class="af-score"><b>' + P.bons + '</b> bonne' + (P.bons > 1 ? 's' : '') + ' réponse' + (P.bons > 1 ? 's' : '') + ' sur ' + P.nq + '</p><p>' + msg + '</p>';
      if (tous && !medaille(r, 'bronze')) h += '<p class="af-annonce">Tous tes niveaux de ' + S.classe + ' sont réussis&#8239;: l’<b>épreuve Bronze</b> est ouverte&#8239;!</p>';
      h += '<div class="af-bilan__btns"><button type="button" class="af-btn" data-rejouer="' + P.niveau + '">Rejouer</button>';
      if (suiv) h += '<button type="button" class="af-btn af-btn--go" data-niveau="' + suiv + '">Niveau suivant</button>';
      else if (tous && !medaille(r, 'bronze')) h += '<button type="button" class="af-btn af-btn--go" data-epreuve="bronze">Tenter le Bronze</button>';
      else if (!tous && filtreActif()) h += '<a class="af-btn af-btn--go" href="?classe=' + S.classe + '">Tous les niveaux de ' + S.classe + '</a>';   // lien de chapitre : les médailles demandent tous les niveaux de la classe
      h += '<button type="button" class="af-btn af-btn--ghost" data-accueil="1">Tous les niveaux</button></div></div>';
      $('ecran-bilan').innerHTML = h; ecran('ecran-bilan');
      [].forEach.call(d.querySelectorAll('.af-et.est-on'), function (e, i) { setTimeout(function () { SON.etoile(i); }, 250 + i * 220); });
    } else {
      var T = P.tier, temps = Math.round((Date.now() - P.t0) / 1000), reussi = P.bons >= T.min && !P.horsTemps;
      var f = r.finals[T.id] || { best: 0, total: T.nq, acquis: false };
      f.best = Math.max(f.best || 0, P.bons); f.last = P.bons; f.total = T.nq;
      if (reussi && !f.acquis) { f.acquis = true; f.date = new Date().toISOString().slice(0, 10); nouvelle = T; }
      r.finals[T.id] = f; if (T.id === 'argent') r.final = f; sauver(p);
      h += '<div class="af-bilan af-carte"><div class="af-bilan__med">' + medailleSVG(T, reussi) + '</div><h2>Épreuve ' + T.nom + '</h2>';
      h += '<p class="af-score"><b>' + P.bons + '</b> sur ' + T.nq + (T.chrono ? ' · ' + (P.horsTemps ? 'temps écoulé' : temps + ' s') : '') + '</p>';
      h += '<p>' + (reussi ? 'Médaille ' + T.nom + ' décrochée en ' + S.classe + '&#8239;! Elle est rangée dans ton passeport.' : 'Il fallait ' + T.min + ' bonnes réponses' + (T.chrono ? ' en moins de ' + T.chrono / 60 + ' minutes' : '') + '. Entraîne-toi encore un peu sur les niveaux, puis retente&#8239;: tu en es capable.') + '</p>';
      h += '<div class="af-bilan__btns"><button type="button" class="af-btn" data-epreuve="' + T.id + '">Retenter</button><button type="button" class="af-btn af-btn--go" data-accueil="1">Mes médailles</button></div></div>';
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
    return '<svg class="af-med' + (on ? ' est-on' : '') + '" viewBox="0 0 120 140" width="110" height="128" aria-hidden="true"><path d="M38 4h18l10 30H48z" fill="#3fbf7f" stroke="#1d1b3a" stroke-width="3" stroke-linejoin="round"/><path d="M82 4H64L54 34h18z" fill="#9b6cf0" stroke="#1d1b3a" stroke-width="3" stroke-linejoin="round"/>' +
      '<circle cx="60" cy="84" r="44" fill="' + (on ? T.coul : '#cfc9ec') + '" stroke="#1d1b3a" stroke-width="4"/>' +
      '<g fill="#1d1b3a" opacity=".35"><circle cx="40" cy="64" r="2.4"/><circle cx="60" cy="64" r="2.4"/><circle cx="80" cy="64" r="2.4"/><circle cx="40" cy="84" r="2.4"/><circle cx="60" cy="84" r="2.4"/><circle cx="80" cy="84" r="2.4"/><circle cx="40" cy="104" r="2.4"/><circle cx="60" cy="104" r="2.4"/><circle cx="80" cy="104" r="2.4"/></g>' +
      '<path d="M40 104 L60 64 L80 104 Z" fill="#fff8ec" fill-opacity=".7" stroke="#1d1b3a" stroke-width="3.2" stroke-linejoin="round"/><path d="M60 58 V110" stroke="#ff5c7a" stroke-width="3" stroke-dasharray="5 4"/></svg>';
  }
  function feter(T) {
    var f = $('af-fete'), conf = '';
    for (var i = 0; i < 26; i++) conf += '<span class="af-confetti" style="--x:' + Math.round(Math.random() * 100) + ';--d:' + (Math.random() * 0.8).toFixed(2) + 's;--c:' + ['#ff5c7a', '#ffd34d', '#3fbf7f', '#3aa9dd', '#9b6cf0', '#f28b3c'][i % 6] + '"></span>';
    f.innerHTML = '<div class="af-fete__boite">' + conf + medailleSVG(T, true) + '<p class="af-fete__t">Médaille ' + T.nom + '&#8239;!</p><p>' + TITRE + ' · ' + S.classe + '</p><button type="button" class="af-btn af-btn--go" id="af-fete-ok">Génial&#8239;!</button></div>';
    f.hidden = false; SON.fanfare();
    var b = $('af-fete-ok'); b.focus(); b.addEventListener('click', function () { f.hidden = true; });
  }

  /* ======================= accueil ======================= */
  function heroSVG() {
    var s = '<svg viewBox="0 0 300 170" aria-hidden="true"><rect x="4" y="4" width="292" height="162" rx="18" class="af-h-bois"/>', i, j;
    for (i = 0; i < 11; i++) for (j = 0; j < 6; j++) s += '<circle cx="' + (30 + i * 24) + '" cy="' + (25 + j * 24) + '" r="2.6" class="af-h-clou"/>';
    s += '<path d="M150 14 V158" class="af-h-axe"/>';
    s += '<path d="M54 121 L102 49 L126 97 Z" class="af-h-fig"/><path d="M246 121 L198 49 L174 97 Z" class="af-h-img"/>';
    s += '<g class="af-h-nomi" transform="translate(272 160) scale(.36) translate(-60 -136)">' + nomiSVG(nomiN()) + '</g></svg>';
    return s;
  }
  function accueil() {
    clearInterval(chronoT);
    d.body.className = 'af ' + CLS_CSS[S.classe];
    $('af-marque-classe').textContent = ' · ' + S.classe;
    $('af-hero-scene').innerHTML = heroSVG();
    $('af-classes').innerHTML = CLASSES.map(function (c) { return '<button type="button" role="tab" class="af-classe ' + CLS_CSS[c] + '" aria-selected="' + (c === S.classe) + '" tabindex="' + (c === S.classe ? 0 : -1) + '" data-c="' + c + '">' + c + '</button>'; }).join('');
    var r = lire(S.classe), vis = visibles(), h = '';
    if (filtreActif()) h += '<p class="af-filtre">Les niveaux de ton chapitre. <a href="?classe=' + S.classe + '">Voir tous les niveaux de ' + S.classe + '</a></p>';
    A_.PACKS.filter(function (p) { return p.classe === S.classe; }).forEach(function (p) {
      var niv = p.niv.filter(function (n) { return vis.indexOf(n) >= 0; }); if (!niv.length) return;
      h += '<section class="af-pack af-carte" aria-label="Chapitre ' + p.ch + '"><div class="af-pack__tete">' + ami(p.ami, 52) + '<div><p class="af-pack__ch">' + S.classe + ' · ' + p.ch + '</p><h2>' + p.titre + '</h2><a class="af-pack__cours" href="' + p.url + '">Revoir le cours</a></div></div><ul class="af-niveaux">';
      niv.forEach(function (n) {
        var et = r.levels && r.levels[n] || 0, pc = r.pct && r.pct[n];
        h += '<li><button type="button" class="af-niveau' + (nivOK(r, n) ? ' est-ok' : '') + '" data-niveau="' + n + '"><span class="af-niveau__n">' + n + '</span><span class="af-niveau__t">' + A_.NIVEAUX[n].t +
          (typeof pc === 'number' ? '<small>Record&#8239;: ' + Math.round(pc * 100) + '&nbsp;%</small>' : '<small>Pas encore joué</small>') + '</span><span class="af-niveau__et" aria-label="' + et + ' étoile' + (et > 1 ? 's' : '') + ' sur 3">' + etoiles(et, '') + '</span></button></li>';
      });
      h += '</ul></section>';
    });
    var tous = nivsClasse(S.classe).every(function (n) { return nivOK(r, n); }), nbOk = nivsClasse(S.classe).filter(function (n) { return nivOK(r, n); }).length;
    h += '<section class="af-epreuves af-carte" aria-labelledby="af-ep-t"><h2 id="af-ep-t">Les médailles de ' + S.classe + '</h2><p class="af-ep-aide">Réussis chaque niveau de ' + S.classe + ' (4 bonnes réponses sur 5) pour ouvrir l’épreuve Bronze. Chaque médaille ouvre la suivante&#8239;; la Platine est pour les plus rapides&#8239;!</p>';
    if (!tous) h += '<p class="af-ep-prog">' + nbOk + ' niveau' + (nbOk > 1 ? 'x' : '') + ' réussi' + (nbOk > 1 ? 's' : '') + ' sur ' + nivsClasse(S.classe).length + '.' + (filtreActif() ? ' Les médailles de ' + S.classe + ' demandent aussi les niveaux de tes autres chapitres&#8239;: <a href="?classe=' + S.classe + '">joue tous les niveaux de ' + S.classe + '</a>.' : '') + '</p>';
    h += '<ul class="af-meds">';
    TIERS.forEach(function (T, i) {
      var acq = medaille(r, T.id), ouvert = i === 0 ? tous : medaille(r, TIERS[i - 1].id), f = r.finals && r.finals[T.id];
      h += '<li class="af-medl' + (acq ? ' est-acquise' : '') + '">' + medailleSVG(T, acq) + '<div><b>' + T.nom + '</b><small>' + T.nq + ' questions, ' + T.min + ' bonnes' + (T.chrono ? ' en ' + T.chrono / 60 + ' min' : '') + (f ? ' · record ' + f.best + '/' + f.total : '') + '</small></div>' +
        (ouvert ? '<button type="button" class="af-btn ' + (acq ? 'af-btn--ghost' : 'af-btn--go') + '" data-epreuve="' + T.id + '">' + (acq ? 'Rejouer' : 'Tenter') + '</button>' : '<span class="af-cadenas" role="img" aria-label="Verrouillée"><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="3" fill="currentColor"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2.4"/></svg></span>') + '</li>';
    });
    h += '</ul>' + (window.SigmaProg && SigmaProg.openCode ? '<p class="af-code"><button type="button" class="af-btn af-btn--ghost" data-code="1">Mon code de progression</button></p>' : '') + '</section>';   // code de progression des jeux de Pi (sigma-progression.js)
    h += '<details class="af-carte af-regles"><summary>Comment jouer&#8239;?</summary><ul>' +
      '<li>Les <b>points ronds</b> se déplacent&#8239;: glisse-les du bout du doigt, ils s’accrochent aux clous de la planche.</li>' +
      '<li>Tu peux aussi <b>toucher un clou</b>&#8239;: le point choisi (entouré) y saute. Touche un autre point rond pour le choisir.</li>' +
      '<li>Les <b>croix</b> sont les points de la figure&#8239;: ils ne bougent pas. Compte les carreaux comme sur ton cahier.</li>' +
      '<li>Au clavier&#8239;: flèches pour déplacer, Espace pour changer de point, Entrée pour valider.</li>' +
      '<li>Ta progression reste sur cet appareil. Rien n’est envoyé sur Internet.</li></ul></details>';
    $('af-accueil-corps').innerHTML = h;
    ecran('ecran-accueil');
  }
  $('af-classes').addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-c]'); if (!b) return;
    S.classe = b.getAttribute('data-c'); lsSet('pi-jeux-classe', S.classe); S.classeDonnee = false;
    try { history.replaceState(null, '', location.pathname + '?classe=' + S.classe); } catch (er) { /* rien */ }
    accueil(); var nb = d.querySelector('.af-classe[aria-selected="true"]'); if (nb) nb.focus();
  });
  $('af-classes').addEventListener('keydown', function (e) {
    var i = CLASSES.indexOf(S.classe), j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : null; if (j === null) return;
    e.preventDefault(); j = (j + 4) % 4; var b = d.querySelector('.af-classe[data-c="' + CLASSES[j] + '"]'); if (b) b.click();
  });
  $('af-accueil-corps').addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button'); if (!b) return;
    audio();
    if (b.hasAttribute('data-niveau')) lancerNiveau(+b.getAttribute('data-niveau'));
    else if (b.hasAttribute('data-epreuve')) lancerEpreuve(b.getAttribute('data-epreuve'));
    else if (b.hasAttribute('data-code') && window.SigmaProg) SigmaProg.openCode(function () { accueil(); });
  });

  /* ======================= appareil (premier lancement) ======================= */
  function demanderAppareil(ensuite) {
    var v = $('af-appareil');
    v.innerHTML = '<div class="af-dialogue af-carte">' + nomiImg(nomiN(), 70) + '<h2 id="af-app-t">Sur quel appareil joues-tu&#8239;?</h2><p>Nomi range tes étoiles et tes médailles sur l’appareil, sans compte et sans rien envoyer.</p>' +
      '<button type="button" class="af-app" data-m="perso"><b>Mon téléphone</b><small>Ma progression est gardée.</small></button>' +
      '<button type="button" class="af-app" data-m="lycee"><b>Ordinateur du collège</b><small>Tout s’efface quand je ferme le navigateur.</small></button></div>';
    v.hidden = false; v.querySelector('.af-app').focus();
    v.onclick = function (e) { var b = e.target.closest && e.target.closest('[data-m]'); if (!b) return; lsSet('sigma-appareil', b.getAttribute('data-m')); v.hidden = true; v.innerHTML = ''; if (ensuite) ensuite(); };
  }

  /* ======================= démarrage ======================= */
  function demarrer() { accueil(); var n = URLP && parseInt(URLP.get('niveau'), 10); if (n && visibles().indexOf(n) >= 0) lancerNiveau(n); }
  if (!appareil() && !window.__AF_TEST) demanderAppareil(demarrer); else demarrer();

  /* ======================= accès pour les tests automatiques (aucun effet sur le jeu) ======================= */
  function infoDe(q) { return { kind: q.kind, niveau: q.niveau, mobiles: q.mobiles || null, depart: JSON.parse(JSON.stringify(S.pos)), chips: q.chips ? q.chips.map(function (c) { return { ok: !!c.ok, h: c.h }; }) : null }; }
  window.__AF = {
    etat: function () { return { classe: S.classe, ecran: ['ecran-accueil', 'ecran-jeu', 'ecran-bilan'].filter(function (e) { return !$(e).hidden; })[0], partie: S.partie ? { mode: S.partie.mode, i: S.partie.i, nq: S.partie.nq, bons: S.partie.bons } : null, fini: S.fini, kind: S.q && S.q.kind, niveau: S.q && S.q.niveau, visibles: visibles(), sel: S.sel, pos: JSON.parse(JSON.stringify(S.pos)) }; },
    tirage: function (n, graine) { if (graine) A_.semer(graine); S.partie = { mode: 'test', nq: 99, i: 0, bons: 0, res: [] }; ecran('ecran-jeu'); var q = genere(n); montrer(q); return infoDe(q); },
    essais: function (liste) { var q = S.q; return liste.map(function (pos) { try { return !!q.ok(pos); } catch (e) { return 'erreur ' + e.message; } }); },
    diag: function (pos) { return S.q && S.q.diag ? S.q.diag(pos) : ''; },
    ecranXY: function (x, y) { var m = svg.getScreenCTM(), p = svg.createSVGPoint(); p.x = x; p.y = y; var r = p.matrixTransform(m); return { x: r.x, y: r.y }; },
    courante: function () { return S.q ? infoDe(S.q) : null; },
    accueil: accueil
  };
}());
