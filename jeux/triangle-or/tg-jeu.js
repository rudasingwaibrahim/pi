/* tg-jeu.js — Le Triangle d’or (π Pi) : moteur du jeu.
   - Un chantier : la figure (triangle rectangle, triangles emboîtés, papillon, droites remarquables) est tracée d’après l’énoncé
     d’après les longueurs de l’énoncé ; « ? » marque ce que l’on cherche.
   - Deux sortes de questions : « saisie » (cases à remplir avec le pavé numérique ou le clavier) et « choix » (réponses à toucher).
   - Calculatrice du chantier intégrée (comme celle du cours) : x², √ en 4e, cos, sin, tan et leurs touches inverses en 3e (degrés).
   - Conventions de la salle de jeux de Pi : ?classe=4e (sinon classe mémorisée « pi-jeux-classe »), ?niveaux=1-3,5, ?niveau=N.
     Médailles PAR CLASSE : fiche « triangle-or@4e » du passeport des jeux (clé « sigma-passeport-v1 » ; « Mon téléphone » →
     localStorage, sinon sessionStorage). Bronze, Argent, Or, Platine (les plus rapides).
   - Sons originaux synthétisés (Web Audio), coupables (localStorage « triangle-sons »). Thème jour / nuit de Pi (« pi-theme »).
     Rien n'est envoyé sur le réseau. */
(function () {
  'use strict';
  var M = window.TG, Q = M.Q, D = M.fmtD;
  var SLUG = 'triangle-or', TITRE = 'Le Triangle d’or', NQ = 5, SEUIL = 0.7;
  var d = document, $ = function (id) { return d.getElementById(id); };
  var CLASSES = ['6e', '5e', '4e', '3e'], CLS_CSS = { '6e': 'pi--sixieme', '5e': 'pi--cinquieme', '4e': 'pi--quatrieme', '3e': 'pi--troisieme' };
  var TIERS = [
    { id: 'bronze', nom: 'Bronze', nq: 8, min: 6, coul: '#d98b4a' },
    { id: 'argent', nom: 'Argent', nq: 10, min: 9, coul: '#b9c3cf' },
    { id: 'or', nom: 'Or', nq: 12, min: 11, coul: '#f3c623' },
    { id: 'platine', nom: 'Platine', nq: 10, min: 9, coul: '#9fe6e0', chrono: 420 }
  ];
  var BRAVO = ['Bravo&#8239;!', 'Du travail d’orfèvre&#8239;!', 'La poutre tombe pile&#8239;!', 'Chantier validé&#8239;!', 'Bien calculé&#8239;!', 'Super, continue&#8239;!', 'Solide comme un triangle&#8239;!', 'Exact&#8239;!'];
  var PRESQUE = ['Presque&#8239;!', 'Pas tout à fait…', 'On y est presque&#8239;!', 'Bonne idée, mais…'];
  var NS = 'http://www.w3.org/2000/svg';
  var COUL = ['#ffd34d', '#ff8fa5', '#8fd3ff', '#9be3b4', '#c6adff'];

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
  var S = { classe: null, partie: null, q: null, txt: {}, vals: {}, champ: null, fini: false };
  function nivsClasse(c) { return M.PACKS.filter(function (p) { return p.classe === c; }).reduce(function (a, p) { return a.concat(p.niv); }, []); }
  function parse(s) {
    var o = []; String(s || '').split(',').forEach(function (p) { var m = /^\s*(\d+)\s*(?:-\s*(\d+))?\s*$/.exec(p); if (!m) return; var a = +m[1], b = m[2] ? +m[2] : a; for (var k = Math.min(a, b); k <= Math.max(a, b) && k < 100; k++) o.push(k); });
    return o;
  }
  var URLP = null; try { URLP = new URLSearchParams(location.search); } catch (e) { /* vieux navigateur */ }
  (function () {
    var cu = URLP && URLP.get('classe'), mem = lsGet('pi-jeux-classe');
    var dispo = CLASSES.filter(function (c) { return nivsClasse(c).length; });
    S.classe = dispo.indexOf(cu) >= 0 ? cu : dispo.indexOf(mem) >= 0 ? mem : dispo[0];
    S.classeDonnee = dispo.indexOf(cu) >= 0;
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
  var AC = window.AudioContext || window.webkitAudioContext, actx = null, sortie = null, sonsOn = lsGet('triangle-sons') !== '0', dernierToc = 0;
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
    goutte: function (v) { var n = Date.now(); if (n - dernierToc < 45) return; dernierToc = n; var f = 420 + 500 * (v || 0.5); note(f, 0, 0.07, 'sine', 0.07, f * 1.6); },
    touche: function () { note(880, 0, 0.04, 'triangle', 0.06, 660); },
    efface: function () { note(500, 0, 0.06, 'triangle', 0.06, 300); },
    ok: function () { note(160, 0, 0.5, 'sawtooth', 0.035, 420); [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) { note(f, 0.1 + i * 0.07, 0.24, 'sine', 0.14); note(f * 2, 0.12 + i * 0.07, 0.1, 'triangle', 0.035); }); },
    ko: function () { note(311, 0, 0.18, 'triangle', 0.12, 294); note(233, 0.16, 0.3, 'sine', 0.12, 208); },
    puce: function () { note(700, 0, 0.07, 'triangle', 0.1, 940); },
    fanfare: function () {
      [[392, 0], [523.25, 0.1], [659.25, 0.2], [783.99, 0.32], [659.25, 0.46], [783.99, 0.56]].forEach(function (x) { note(x[0], x[1], 0.24, 'triangle', 0.15); });
      [392, 523.25, 659.25, 783.99].forEach(function (f) { note(f, 0.74, 1, 'sine', 0.08); });
    },
    etoile: function (i) { note(940 + i * 210, 0, 0.2, 'sine', 0.13, 1300 + i * 240); }
  };
  function majSons() { var b = $('tg-sons'); b.setAttribute('aria-pressed', sonsOn ? 'true' : 'false'); b.title = sonsOn ? 'Couper les sons' : 'Activer les sons'; }
  $('tg-sons').addEventListener('click', function () { sonsOn = !sonsOn; lsSet('triangle-sons', sonsOn ? '1' : '0'); majSons(); if (sonsOn) SON.puce(); });
  majSons();

  /* ======================= thème jour / nuit (clé de Pi) ======================= */
  function theme() { return d.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }
  function majTheme() {
    var t = theme(), b = $('tg-theme');
    b.setAttribute('aria-pressed', t === 'dark' ? 'true' : 'false'); b.title = t === 'dark' ? 'Revenir au mode jour' : 'Passer au mode nuit';
    var mt = d.querySelector('meta[name="theme-color"]'); if (mt) mt.content = t === 'dark' ? '#16132b' : '#fff8ec';
  }
  $('tg-theme').addEventListener('click', function () { var t = theme() === 'dark' ? 'light' : 'dark'; lsSet('pi-theme', t); d.documentElement.setAttribute('data-theme', t); majTheme(); });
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
  function ami(nom, w) { return '<img class="tg-ami" src="/assets/amis/' + nom + '.svg" alt="" width="' + w + '" height="' + Math.round(w * 260 / 240) + '">'; }

  /* ======================= le chantier : figure tracée d'après l'énoncé ======================= */
  var COUL = ['#ffd34d', '#ff8fa5', '#8fd3ff'];
  function el(tag, at, txt) { var e = d.createElementNS(NS, tag); for (var k in at) if (at[k] !== undefined && at[k] !== null) e.setAttribute(k, at[k]); if (txt !== undefined) e.textContent = txt; return e; }
  function f2(x) { return (Math.round(x * 100) / 100).toString(); }
  var VW = 320, VH = 236;
  function dessinerScene() {
    var F = S.q.fig, svg = $('tg-fig'), box = $('tg-scene');
    d.querySelector('.tg-jeu').classList.toggle('est-sans-scene', !F);
    if (!F) { box.hidden = true; svg.innerHTML = ''; return; }
    box.hidden = false; svg.innerHTML = ''; svg.setAttribute('viewBox', '0 0 ' + VW + ' ' + VH);
    var P = F.P, noms = Object.keys(P), xs = [], ys = [];
    noms.forEach(function (n) { xs.push(P[n][0]); ys.push(P[n][1]); });
    if (F.cercleHyp) { var c0 = [(P[F.cercleHyp[0]][0] + P[F.cercleHyp[1]][0]) / 2, (P[F.cercleHyp[0]][1] + P[F.cercleHyp[1]][1]) / 2], r0 = Math.hypot(P[F.cercleHyp[0]][0] - c0[0], P[F.cercleHyp[0]][1] - c0[1]); xs.push(c0[0] - r0, c0[0] + r0); ys.push(c0[1] - r0, c0[1] + r0); }
    var mnx = Math.min.apply(null, xs), mxx = Math.max.apply(null, xs), mny = Math.min.apply(null, ys), mxy = Math.max.apply(null, ys);
    var mg = 36, w = Math.max(mxx - mnx, 1e-6), h = Math.max(mxy - mny, 1e-6), k = Math.min((VW - 2 * mg) / w, (VH - 2 * mg) / h);
    var ox = (VW - k * w) / 2, oy = (VH - k * h) / 2;
    var E = function (p) { return [ox + (p[0] - mnx) * k, VH - oy - (p[1] - mny) * k]; };
    var Pe = {}; noms.forEach(function (n) { Pe[n] = E(P[n]); });
    var pt = function (x) { return typeof x === 'string' ? Pe[x] : E(x); };
    var cg = [0, 0]; noms.forEach(function (n) { cg[0] += Pe[n][0] / noms.length; cg[1] += Pe[n][1] / noms.length; });
    var g = el('g', { class: 'tg-g' }); svg.appendChild(g);
    // décor du chantier
    if (F.decor) {
      var m0 = Pe.mur, pd = Pe.pied, ht = Pe.haut, sx = pd[0] > m0[0] ? 1 : -1, sy = ht[1] < m0[1] ? -1 : 1;
      g.appendChild(el('rect', { class: 'tg-sol', x: Math.min(m0[0] - sx * 30, pd[0] + sx * 30), y: m0[1], width: Math.abs(pd[0] - m0[0]) + 60, height: 10 }));
      var mx0 = sx > 0 ? m0[0] - 16 : m0[0], mur = el('g', { class: 'tg-mur' });
      mur.appendChild(el('rect', { x: mx0, y: Math.min(ht[1], m0[1]) - 14, width: 16, height: Math.abs(m0[1] - ht[1]) + 14 }));
      for (var yb = Math.min(ht[1], m0[1]) - 14; yb < m0[1] - 2; yb += 12) mur.appendChild(el('path', { d: 'M' + mx0 + ' ' + f2(yb) + 'h16' + (Math.round(yb) % 24 < 12 ? 'M' + f2(mx0 + 8) + ' ' + f2(yb) + 'v12' : '') }));
      g.appendChild(mur);
      if (F.decor === 'echelle') {
        var L = Math.hypot(ht[0] - pd[0], ht[1] - pd[1]), ux = (ht[0] - pd[0]) / L, uy = (ht[1] - pd[1]) / L, nx = -uy * 5, ny = ux * 5, ech = el('g', { class: 'tg-echelle' });
        ech.appendChild(el('path', { d: 'M' + f2(pd[0] + nx) + ' ' + f2(pd[1] + ny) + 'L' + f2(ht[0] + nx) + ' ' + f2(ht[1] + ny) + 'M' + f2(pd[0] - nx) + ' ' + f2(pd[1] - ny) + 'L' + f2(ht[0] - nx) + ' ' + f2(ht[1] - ny) }));
        var bar = ''; for (var t = 12; t < L - 6; t += 14) bar += 'M' + f2(pd[0] + ux * t + nx) + ' ' + f2(pd[1] + uy * t + ny) + 'L' + f2(pd[0] + ux * t - nx) + ' ' + f2(pd[1] + uy * t - ny);
        ech.appendChild(el('path', { d: bar, class: 'tg-barreaux' })); g.appendChild(ech);
      }
    }
    (F.polys || []).forEach(function (pl) { g.appendChild(el('polygon', { class: 'tg-poly' + (F.decor ? ' tg-poly--trait' : '') + (S.pose ? ' est-pose' : ''), points: pl.map(function (n) { return f2(Pe[n][0]) + ',' + f2(Pe[n][1]); }).join(' ') })); });
    if (F.cercleHyp) {
      var a1 = Pe[F.cercleHyp[0]], b1 = Pe[F.cercleHyp[1]], cc = [(a1[0] + b1[0]) / 2, (a1[1] + b1[1]) / 2];
      g.appendChild(el('circle', { class: 'tg-cercle', cx: f2(cc[0]), cy: f2(cc[1]), r: f2(Math.hypot(a1[0] - cc[0], a1[1] - cc[1])) }));
    }
    (F.segs || []).forEach(function (sg) { var a = pt(sg[0]), b = pt(sg[1]); g.appendChild(el('line', { class: 'tg-seg' + (sg[2] ? ' tg-seg--' + sg[2] : ''), x1: f2(a[0]), y1: f2(a[1]), x2: f2(b[0]), y2: f2(b[1]) })); });
    (F.lignes || []).forEach(function (lg) {
      var a = pt(lg[0]), b = pt(lg[1]), dx = b[0] - a[0], dy = b[1] - a[1], ts = [];
      [[0, VW], [0, VH]].forEach(function (lim, axe) { var dd = axe ? dy : dx, o = axe ? a[1] : a[0]; if (Math.abs(dd) > 1e-9) lim.forEach(function (L2) { ts.push((L2 - o) / dd); }); });
      var ok = ts.filter(function (t) { var x = a[0] + t * dx, y = a[1] + t * dy; return x >= -0.5 && x <= VW + 0.5 && y >= -0.5 && y <= VH + 0.5; }).sort(function (p, q2) { return p - q2; });
      var p1 = [a[0] + ok[0] * dx, a[1] + ok[0] * dy], p2 = [a[0] + ok[ok.length - 1] * dx, a[1] + ok[ok.length - 1] * dy];
      g.appendChild(el('line', { class: 'tg-ligne', x1: f2(p1[0]), y1: f2(p1[1]), x2: f2(p2[0]), y2: f2(p2[1]), 'data-a': lg[0].join(','), 'data-b': lg[1].join(',') }));
      var hautP = p1[1] < p2[1] ? p1 : p2; g.appendChild(el('text', { class: 'tg-lbl tg-lbl--d', x: f2(Math.max(18, Math.min(VW - 18, hautP[0] + 14))), y: f2(Math.max(14, hautP[1] + 14)) }, lg[2]));
    });
    function carre(v, p, q2) {
      var u1 = [p[0] - v[0], p[1] - v[1]], u2 = [q2[0] - v[0], q2[1] - v[1]], l1 = Math.hypot(u1[0], u1[1]), l2 = Math.hypot(u2[0], u2[1]), s2 = 10;
      u1 = [u1[0] / l1 * s2, u1[1] / l1 * s2]; u2 = [u2[0] / l2 * s2, u2[1] / l2 * s2];
      g.appendChild(el('path', { class: 'tg-droit', d: 'M' + f2(v[0] + u1[0]) + ' ' + f2(v[1] + u1[1]) + 'L' + f2(v[0] + u1[0] + u2[0]) + ' ' + f2(v[1] + u1[1] + u2[1]) + 'L' + f2(v[0] + u2[0]) + ' ' + f2(v[1] + u2[1]) }));
    }
    (F.droit || []).forEach(function (dr) { carre(Pe[dr[0]], Pe[dr[1]], Pe[dr[2]]); });
    (F.droitXY || []).forEach(function (dr) { carre(E(dr[0]), E(dr[1]), E(dr[2])); });
    function arcA(v, t1, t2, R) { var dt = t2 - t1; while (dt <= -Math.PI) dt += 2 * Math.PI; while (dt > Math.PI) dt -= 2 * Math.PI; return { d: 'M' + f2(v[0] + R * Math.cos(t1)) + ' ' + f2(v[1] + R * Math.sin(t1)) + 'A' + R + ' ' + R + ' 0 0 ' + (dt > 0 ? 1 : 0) + ' ' + f2(v[0] + R * Math.cos(t1 + dt)) + ' ' + f2(v[1] + R * Math.sin(t1 + dt)), mil: t1 + dt / 2, dt: dt }; }
    (F.angles || []).forEach(function (an) {
      var v = Pe[an[0]], t1 = Math.atan2(Pe[an[1]][1] - v[1], Pe[an[1]][0] - v[0]), t2 = Math.atan2(Pe[an[2]][1] - v[1], Pe[an[2]][0] - v[0]), A = arcA(v, t1, t2, 22);
      g.appendChild(el('path', { class: 'tg-arc', d: 'M' + f2(v[0]) + ' ' + f2(v[1]) + 'L' + A.d.slice(1) + 'Z' }));
      if (an[3]) g.appendChild(el('text', { class: 'tg-lbl tg-lbl--ang' + (an[3] === '?' ? ' tg-lbl--q' : ''), x: f2(v[0] + 40 * Math.cos(A.mil)), y: f2(v[1] + 40 * Math.sin(A.mil) + 5) }, an[3]));
    });
    (F.egaux || []).forEach(function (eg) {
      var v = Pe[eg[0]], t1 = Math.atan2(Pe[eg[1]][1] - v[1], Pe[eg[1]][0] - v[0]), t2 = Math.atan2(Pe[eg[2]][1] - v[1], Pe[eg[2]][0] - v[0]), A = arcA(v, t1, t2, 26);
      [[t1, A.mil], [A.mil, t1 + A.dt]].forEach(function (z) { var B2 = arcA(v, z[0], z[1], 26); g.appendChild(el('path', { class: 'tg-arc tg-arc--egal', d: B2.d })); var tm = B2.mil; g.appendChild(el('path', { class: 'tg-code', d: 'M' + f2(v[0] + 21 * Math.cos(tm)) + ' ' + f2(v[1] + 21 * Math.sin(tm)) + 'L' + f2(v[0] + 31 * Math.cos(tm)) + ' ' + f2(v[1] + 31 * Math.sin(tm)) })); });
    });
    (F.ticks || []).forEach(function (tk) {
      var a = pt(tk[0]), b = pt(tk[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-u[1], u[0]], dd = '';
      for (var i = 0; i < tk[2]; i++) { var o = (i - (tk[2] - 1) / 2) * 5; dd += 'M' + f2(m[0] + u[0] * o + n[0] * 6) + ' ' + f2(m[1] + u[1] * o + n[1] * 6) + 'L' + f2(m[0] + u[0] * o - n[0] * 6) + ' ' + f2(m[1] + u[1] * o - n[1] * 6); }
      g.appendChild(el('path', { class: 'tg-code', d: dd }));
    });
    var ref = null;
    (F.paral || []).forEach(function (pr) {
      var a = pt(pr[0]), b = pt(pr[1]), L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
      if (!ref) ref = u; else if (u[0] * ref[0] + u[1] * ref[1] < 0) u = [-u[0], -u[1]];
      var m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n = [-u[1], u[0]], dd = '';
      [-3, 3].forEach(function (o) { var c = [m[0] + u[0] * o, m[1] + u[1] * o]; dd += 'M' + f2(c[0] - u[0] * 5 + n[0] * 5) + ' ' + f2(c[1] - u[1] * 5 + n[1] * 5) + 'L' + f2(c[0]) + ' ' + f2(c[1]) + 'L' + f2(c[0] - u[0] * 5 - n[0] * 5) + ' ' + f2(c[1] - u[1] * 5 - n[1] * 5); });
      g.appendChild(el('path', { class: 'tg-code tg-code--par', d: dd }));
    });
    (F.cotes || []).forEach(function (ct) {
      var a = Pe[ct[0]], b = Pe[ct[1]], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L];
      if ((m[0] + n[0] - cg[0]) * n[0] + (m[1] + n[1] - cg[1]) * n[1] < 0) n = [-n[0], -n[1]];
      var q2 = ct[3] === 'q', t = q2 && S.q.kind === 'saisie' && S.txt.a ? S.txt.a + (S.q.champs[0].unite === '°' ? '°' : ' ' + S.q.champs[0].unite) : ct[2].replace(/&nbsp;/g, ' ');
      var x = m[0] + n[0] * (F.decor ? 22 : 19), y = m[1] + n[1] * 17 + 5;
      g.appendChild(el('text', { class: 'tg-lbl tg-cote' + (q2 ? ' tg-lbl--q' : ''), x: f2(Math.max(24, Math.min(VW - 24, x))), y: f2(Math.max(12, Math.min(VH - 4, y))), 'data-q': q2 ? '1' : null }, t));
    });
    if (!F.anonymes) noms.forEach(function (n) {
      var p = Pe[n], v = [p[0] - cg[0], p[1] - cg[1]], L = Math.hypot(v[0], v[1]) || 1;
      g.appendChild(el('circle', { class: 'tg-pt', cx: f2(p[0]), cy: f2(p[1]), r: 2.6, 'data-nom': n, 'data-x': P[n][0], 'data-y': P[n][1] }));
      g.appendChild(el('text', { class: 'tg-lbl tg-lbl--pt', x: f2(p[0] + v[0] / L * 14), y: f2(p[1] + v[1] / L * 14 + 5) }, n));
    });
    if (S.pose) svg.classList.add('est-pose'); else svg.classList.remove('est-pose');
  }
  function dessinerTab() { if (S.q && S.q.fig && S.q.kind === 'saisie') dessinerScene(); }
  /* ======================= saisie : cases et pavé numérique ======================= */
  function dessinerChamps() {
    var box = $('tg-champs');
    if (S.q.kind !== 'saisie') { box.hidden = true; box.innerHTML = ''; $('tg-pave').hidden = true; return; }
    box.hidden = false; $('tg-pave').hidden = !!S.fini;
    box.innerHTML = S.q.champs.map(function (c) {
      var t = S.txt[c.id] || '', et = S.fini ? (S.justes[c.id] ? ' est-juste' : ' est-faux') : c.id === S.champ ? ' est-actif' : '';
      return '<div class="tg-ligne-champ"><span class="tg-lab" id="tg-lab-' + c.id + '">' + c.label + '</span><span class="tg-boite-champ"><button type="button" class="tg-champ' + et + '" data-id="' + c.id + '" aria-labelledby="tg-lab-' + c.id + '" aria-describedby="tg-val-' + c.id + '"' + (S.fini ? ' disabled' : '') + '><span id="tg-val-' + c.id + '">' + (t ? t.replace('.', ',') : '<span class="tg-vide">…</span>') + '</span></button>' + (c.unite ? '<span class="tg-unite">' + c.unite + '</span>' : '') + '</span></div>';
    }).join('');
  }
  function taper(k) {
    if (!S.q || S.fini || S.q.kind !== 'saisie' || !S.champ) return;
    var t = S.txt[S.champ] || '';
    if (k === 'eff') { t = t.slice(0, -1); SON.efface(); }
    else if (k === ',') { if (t.indexOf(',') < 0 && t.length < 10) t = (t || '0') + ','; SON.touche(); }
    else if (/^\d$/.test(k)) { if (t.replace(',', '').length < 9) t = (t === '0' ? '' : t) + k; SON.touche(); }
    S.txt[S.champ] = t; dessinerChamps(); dessinerTab();
  }
  function choisirChamp(id) { S.champ = id; dessinerChamps(); dessinerTab(); }
  $('tg-champs').addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.tg-champ'); if (b) { audio(); choisirChamp(b.getAttribute('data-id')); } });
  $('tg-pave').addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-k]'); if (!b) return; audio(); taper(b.getAttribute('data-k')); });
  d.addEventListener('keydown', function (e) {
    if (!S.q || $('ecran-jeu').hidden || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!$('tg-fete').hidden || !$('tg-appareil').hidden) return;
    if (S.fini) return;
    if (S.q.kind === 'saisie') {
      if (/^\d$/.test(e.key)) { e.preventDefault(); taper(e.key); }
      else if (e.key === ',' || e.key === '.') { e.preventDefault(); taper(','); }
      else if (e.key === 'Backspace') { e.preventDefault(); taper('eff'); }
      else if (e.key === 'Enter' && !(e.target && e.target.tagName === 'BUTTON' && e.target.id !== 'tg-valider' && !e.target.classList.contains('tg-champ'))) { e.preventDefault(); valider(); }
      else if (e.key === 'Tab' && S.q.champs.length > 1 && e.target && e.target.classList && e.target.classList.contains('tg-champ')) {
        var ids = S.q.champs.map(function (c) { return c.id; }), i = ids.indexOf(S.champ), j = i + (e.shiftKey ? -1 : 1);
        if (j >= 0 && j < ids.length) { e.preventDefault(); choisirChamp(ids[j]); var b = d.querySelector('.tg-champ[data-id="' + ids[j] + '"]'); if (b) b.focus(); }
      }
    }
  });

  /* ======================= calculatrice du chantier (degrés) ======================= */
  var CALC = { expr: [], res: '', ouverte: false };
  var TOUCHES = {
    base: [['7', '8', '9', '÷'], ['4', '5', '6', '×'], ['1', '2', '3', '−'], ['0', ',', '(', ')'], ['C', '⌫', '+', '=']],
    pyth: [['x²', '√', '(', ')'], ['7', '8', '9', '÷'], ['4', '5', '6', '×'], ['1', '2', '3', '−'], ['0', ',', 'C', '⌫'], ['+', '=']],
    trigo: [['cos', 'sin', 'tan', 'x²'], ['cos⁻¹', 'sin⁻¹', 'tan⁻¹', '√'], ['7', '8', '9', '÷'], ['4', '5', '6', '×'], ['1', '2', '3', '−'], ['0', ',', '(', ')'], ['C', '⌫', '+', '=']]
  };
  function calcPreparer() {
    var mode = S.q && S.q.calc, b = $('tg-calc-btn');
    b.hidden = !mode || S.fini; CALC.expr = []; CALC.res = '';
    if (!mode) { $('tg-calc').hidden = true; return; }
    $('tg-calc').hidden = !CALC.ouverte; b.setAttribute('aria-expanded', CALC.ouverte ? 'true' : 'false');
    var T = TOUCHES[mode] || TOUCHES.base;
    $('tg-calc-touches').innerHTML = T.map(function (l) { return l.map(function (t) { return '<button type="button" class="tg-ct' + (/^\d$|^,$/.test(t) ? '' : ' tg-ct--op') + (t === '=' ? ' tg-ct--egal' : '') + '" data-t="' + t + '"' + (t === '⌫' ? ' aria-label="Effacer"' : t === 'C' ? ' aria-label="Tout effacer"' : '') + '>' + t + '</button>'; }).join(''); }).join('');
    calcAfficher();
  }
  function calcAfficher() { $('tg-calc-expr').textContent = CALC.expr.join('') || '0'; $('tg-calc-res').textContent = CALC.res ? '= ' + CALC.res : ''; $('tg-calc-copie').disabled = !CALC.res || CALC.res === 'Erreur' || !S.q || S.q.kind !== 'saisie' || S.fini; }
  function calcTouche(t) {
    var E = CALC.expr, last = E[E.length - 1];
    if (t === 'C') { CALC.expr = []; CALC.res = ''; }
    else if (t === '⌫') { if (last && /^[\d,]+$/.test(last) && last.length > 1) E[E.length - 1] = last.slice(0, -1); else E.pop(); CALC.res = ''; }
    else if (t === '=') { CALC.res = calcEval(E); }
    else {
      if (CALC.res && CALC.res !== 'Erreur' && /^[+−×÷]$|^x²$/.test(t) && !E.length) E.push(CALC.res);
      if (/^[\d,]$/.test(t)) { if (last && /^[\d,]+$/.test(last)) { if (!(t === ',' && last.indexOf(',') >= 0)) E[E.length - 1] = last + t; } else E.push(t === ',' ? '0,' : t); }
      else if (t === 'x²') E.push('²');
      else if (t === '√' || /^(cos|sin|tan)/.test(t)) E.push(t + '(');
      else E.push(t);
      CALC.res = '';
    }
    SON.touche(); calcAfficher();
  }
  function calcEval(E) {
    var i = 0, R = function (x) { return x * Math.PI / 180; }, Dg = function (x) { return x * 180 / Math.PI; };
    function prim() {
      var t = E[i];
      if (t === undefined) throw new Error('fin');
      if (/^[\d,]+$/.test(t)) { i++; return parseFloat(t.replace(',', '.')); }
      if (t === '(' || /\($/.test(t)) {
        i++; var v = expr(); if (E[i] === ')') i++;
        var f = { 'cos(': function (x) { return Math.cos(R(x)); }, 'sin(': function (x) { return Math.sin(R(x)); }, 'tan(': function (x) { return Math.tan(R(x)); },
          'cos⁻¹(': function (x) { if (x < -1 || x > 1) throw new Error('dom'); return Dg(Math.acos(x)); }, 'sin⁻¹(': function (x) { if (x < -1 || x > 1) throw new Error('dom'); return Dg(Math.asin(x)); }, 'tan⁻¹(': function (x) { return Dg(Math.atan(x)); },
          '√(': function (x) { if (x < 0) throw new Error('dom'); return Math.sqrt(x); } }[t];
        return f ? f(v) : v;
      }
      if (t === '−') { i++; return -puis(); }
      throw new Error('jeton');
    }
    function puis() { var v = prim(); while (E[i] === '²') { i++; v = v * v; } return v; }
    function terme() { var v = puis(); while (E[i] === '×' || E[i] === '÷') { var o = E[i++], w = puis(); if (o === '÷' && w === 0) throw new Error('0'); v = o === '×' ? v * w : v / w; } return v; }
    function expr() { var v = terme(); while (E[i] === '+' || E[i] === '−') { var o = E[i++], w = terme(); v = o === '+' ? v + w : v - w; } return v; }
    try {
      var v = expr(); if (i < E.length) throw new Error('reste');
      if (!isFinite(v)) return 'Erreur';
      var s = (Math.round(v * 1e6) / 1e6).toString(); if (s.indexOf('e') >= 0) return 'Erreur';
      return s.replace('-', '−').replace('.', ',');
    } catch (e) { return 'Erreur'; }
  }
  $('tg-calc-touches').addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-t]'); if (b) { audio(); calcTouche(b.getAttribute('data-t')); } });
  $('tg-calc-btn').addEventListener('click', function () { CALC.ouverte = !CALC.ouverte; $('tg-calc').hidden = !CALC.ouverte; this.setAttribute('aria-expanded', CALC.ouverte ? 'true' : 'false'); if (CALC.ouverte) $('tg-calc').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
  $('tg-calc-copie').addEventListener('click', function () {
    if (!CALC.res || CALC.res === 'Erreur' || !S.q || S.q.kind !== 'saisie' || S.fini || !S.champ) return;
    var t = CALC.res.replace('−', ''), p = t.split(','); if (p[1]) t = p[0] + ',' + p[1].slice(0, Math.max(0, 8 - p[0].length));
    S.txt[S.champ] = t; SON.touche(); dessinerChamps(); dessinerTab();
  });
  /* ======================= questions ======================= */
  var CONT = $('tg-retour-q');
  function genere(n) { var q = M.NIVEAUX[n].g(); q.niveau = n; return q; }
  function lireRep(q, brut) {                              // réponses de l'élève (rationnels exacts, ou null)
    var r = {};
    if (q.kind === 'saisie') q.champs.forEach(function (c) { var t = brut ? brut[c.id] : S.txt[c.id]; r[c.id] = t === undefined || t === null || t === '' ? null : M.dec(String(t)); });
    return r;
  }
  function justes(q, r) {
    var j = {};
    (q.champs || []).forEach(function (c) { var v = r[c.id]; j[c.id] = !!(v && v.eq(c.sol)); });
    return j;
  }
  function estJuste(q, r) { var j = justes(q, r); return Object.keys(j).every(function (k) { return j[k]; }); }
  function montrer(q) {
    S.q = q; S.fini = false; S.justes = null; S.txt = {}; S.vals = {}; S.pose = false;
    S.champ = q.kind === 'saisie' ? q.champs[0].id : null;
    $('tg-consigne').innerHTML = (q.intro ? '<p class="tg-intro">' + q.intro + '</p>' : '') + '<p class="tg-math-p" id="tg-math">' + q.math + '</p>';
    $('tg-aide').hidden = true; $('tg-aide-btn').setAttribute('aria-expanded', 'false'); $('tg-aide').innerHTML = '<p>' + (q.aide || '') + '</p>';
    CONT.hidden = true; CONT.innerHTML = '';
    var choix = q.kind === 'choix';
    $('tg-choix').innerHTML = ''; $('tg-choix').hidden = !choix;
    if (choix) q.chips.forEach(function (c, i) {
      var b = d.createElement('button'); b.type = 'button'; b.className = 'tg-puce'; b.innerHTML = c.h; b.setAttribute('data-i', i);
      b.addEventListener('click', function () { repondrePuce(i); }); $('tg-choix').appendChild(b);
    });
    $('tg-valider').hidden = choix; $('tg-aide-btn').hidden = !q.aide; $('tg-actions').hidden = false;
    dessinerScene(); dessinerChamps(); calcPreparer();
  }
  function bonneRep(q) {
    return q.champs.map(function (c) { return c.label + '&#8239;: <b>' + D(c.sol) + (c.unite ? (c.unite === '°' ? '' : '&nbsp;') + c.unite : '') + '</b>'; }).join('<br>');
  }
  function valider() {
    var q = S.q; if (!q || S.fini || q.kind === 'choix') return;
    var r = lireRep(q);
    if (q.kind === 'saisie') {
      var vide = q.champs.filter(function (c) { return !S.txt[c.id]; })[0];
      if (vide) { choisirChamp(vide.id); $('tg-annonce').textContent = 'Remplis la case « ' + vide.label.replace(/<[^>]+>/g, '').replace(/&[^;]+;/g, ' ') + ' ».'; var b = d.querySelector('.tg-champ[data-id="' + vide.id + '"]'); if (b) { b.classList.add('est-secoue'); setTimeout(function () { b.classList.remove('est-secoue'); }, 500); } return; }
    }
    S.justes = justes(q, r); var ok = estJuste(q, r);
    S.fini = true; if (ok) S.pose = true;
    dessinerScene(); dessinerChamps(); calcPreparer();
    finQuestion(ok, ok ? (q.bravo || '') : (q.diag ? q.diag(r) : ''), ok ? '' : bonneRep(q));
  }
  function repondrePuce(i) {
    var q = S.q; if (!q || S.fini) return;
    audio(); S.fini = true;
    var c = q.chips[i], bs = $('tg-choix').querySelectorAll('.tg-puce');
    [].forEach.call(bs, function (b, j) { b.disabled = true; if (q.chips[j].ok) b.classList.add('est-juste'); if (j === i && !c.ok) b.classList.add('est-faux'); });
    if (c.ok) { S.pose = true; dessinerScene(); }
    calcPreparer();
    finQuestion(c.ok, c.ok ? (q.bravo || '') : (c.why || q.bravo || ''), c.ok ? '' : 'La bonne réponse est en vert.');
  }
  function finQuestion(ok, expli, rep) {
    var P = S.partie; P.res.push(ok); if (ok) P.bons++;
    (ok ? SON.ok : SON.ko)();
    var pack = M.PACKS.filter(function (p) { return p.niv.indexOf(S.q.niveau) >= 0; })[0];
    var titre = ok ? BRAVO[Math.floor(Math.random() * BRAVO.length)] : PRESQUE[Math.floor(Math.random() * PRESQUE.length)];
    CONT.className = 'tg-retour-q ' + (ok ? 'est-ok' : 'est-ko');
    CONT.innerHTML = '<div class="tg-rq-ami">' + ami(pack ? pack.ami : 'filou', 56) + '</div><div class="tg-rq-txt"><p class="tg-rq-t">' + titre + '</p>' +
      (expli ? '<p>' + expli + '</p>' : '') + (rep ? '<p class="tg-rq-rep">' + rep + '</p>' : '') +
      (!ok ? '<p class="tg-rq-enc">Chaque erreur t’apprend quelque chose&#8239;: tu vas y arriver.</p>' : '') +
      '<button type="button" class="tg-btn tg-btn--go" id="tg-suite">' + (P.i + 1 >= P.nq ? 'Voir mon bilan' : 'Question suivante') + '</button></div>';
    CONT.hidden = false; $('tg-valider').hidden = true; $('tg-aide-btn').hidden = true; $('tg-aide').hidden = true; $('tg-actions').hidden = true;
    majProgres();
    $('tg-suite').addEventListener('click', suivante);
    setTimeout(function () { var b = $('tg-suite'); if (b) { b.focus({ preventScroll: true }); CONT.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }, 30);
  }
  $('tg-valider').addEventListener('click', function () { audio(); valider(); });
  $('tg-aide-btn').addEventListener('click', function () { var a = $('tg-aide'), o = a.hidden; a.hidden = !o; this.setAttribute('aria-expanded', o ? 'true' : 'false'); });

  /* ======================= parties : niveaux et épreuves ======================= */
  function ecran(id) { ['ecran-accueil', 'ecran-jeu', 'ecran-bilan'].forEach(function (e) { $(e).hidden = e !== id; }); window.scrollTo(0, 0); }
  function majProgres() {
    var P = S.partie, h = '';
    for (var i = 0; i < P.nq; i++) h += '<span class="tg-pas' + (i < P.res.length ? (P.res[i] ? ' est-ok' : ' est-ko') : i === P.i ? ' est-cours' : '') + '"></span>';
    $('tg-progres').innerHTML = h;
  }
  function niveauTitre(n) { return 'Niveau ' + n + ' · ' + M.NIVEAUX[n].t; }
  function lancerNiveau(n) {
    S.partie = { mode: 'niveau', niveau: n, nq: NQ, i: 0, bons: 0, res: [] };
    $('tg-niv').innerHTML = niveauTitre(n); $('tg-chrono').hidden = true;
    ecran('ecran-jeu'); majProgres(); montrer(genere(n));
    try { history.replaceState(null, '', majURL(n)); } catch (e) { /* rien */ }
  }
  function majURL(n) { var p = new URLSearchParams(location.search); p.set('classe', S.classe); if (n) p.set('niveau', n); else p.delete('niveau'); return location.pathname + '?' + p.toString(); }
  var chronoT = null;
  function lancerEpreuve(tid) {
    var T = TIERS.filter(function (t) { return t.id === tid; })[0], niv = nivsClasse(S.classe), suite = [];
    while (suite.length < T.nq) suite = suite.concat(M.melange(niv));
    S.partie = { mode: 'epreuve', tier: T, nq: T.nq, i: 0, bons: 0, res: [], suite: suite.slice(0, T.nq), t0: Date.now() };
    $('tg-niv').textContent = 'Épreuve ' + T.nom + ' · ' + S.classe;
    ecran('ecran-jeu'); majProgres(); montrer(genere(S.partie.suite[0]));
    clearInterval(chronoT);
    if (T.chrono) {
      $('tg-chrono').hidden = false;
      var tic = function () {
        var r = Math.max(0, T.chrono - Math.floor((Date.now() - S.partie.t0) / 1000));
        $('tg-chrono').textContent = Math.floor(r / 60) + ':' + ('0' + r % 60).slice(-2);
        $('tg-chrono').classList.toggle('est-urgent', r <= 30);
        if (r <= 0) { clearInterval(chronoT); S.partie.horsTemps = true; bilan(); }
      };
      tic(); chronoT = setInterval(tic, 500);
    } else $('tg-chrono').hidden = true;
  }
  function suivante() {
    var P = S.partie; P.i++;
    if (P.i >= P.nq) { bilan(); return; }
    majProgres(); montrer(genere(P.mode === 'niveau' ? P.niveau : P.suite[P.i]));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  $('tg-quitter').addEventListener('click', function () { clearInterval(chronoT); S.partie = null; S.q = null; accueil(); });

  function etoiles(et, cls) { return [1, 2, 3].map(function (i) { return '<span class="' + cls + (i <= et ? ' est-on' : '') + '" style="--i:' + i + '">★</span>'; }).join(''); }
  function bilan() {
    clearInterval(chronoT);
    var P = S.partie, pct = P.bons / P.nq, p = passeport(), r = fiche(p, S.classe), h = '', nouvelle = null;
    if (P.mode === 'niveau') {
      var et = pct >= 1 ? 3 : pct >= 0.8 ? 2 : pct >= SEUIL ? 1 : 0;
      r.levels[P.niveau] = Math.max(r.levels[P.niveau] || 0, et); r.pct[P.niveau] = Math.max(r.pct[P.niveau] || 0, Math.round(pct * 1000) / 1000);
      sauver(p);
      var tous = nivsClasse(S.classe).every(function (n) { return nivOK(r, n); });
      var msg = et === 3 ? 'Sans une seule erreur&#8239;! Tout le chantier applaudit.' : et >= 1 ? 'Niveau réussi, bravo&#8239;! Vise les 3 étoiles.' : 'Il faut 70&nbsp;% de bonnes réponses pour réussir le niveau (4 sur 5). Relis le coup de pouce et retente ta chance&#8239;: tu progresses à chaque essai.';
      var vis = visibles(), ix = vis.indexOf(P.niveau), suiv = ix >= 0 && ix < vis.length - 1 ? vis[ix + 1] : null;
      h += '<div class="tg-bilan tg-carte"><div class="tg-bilan__nomi">' + nomiImg(nomiN(), 104) + '</div><h2>' + niveauTitre(P.niveau) + '</h2>';
      h += '<p class="tg-etoiles" aria-label="' + et + ' étoile' + (et > 1 ? 's' : '') + ' sur 3">' + etoiles(et, 'tg-et') + '</p>';
      h += '<p class="tg-score"><b>' + P.bons + '</b> bonne' + (P.bons > 1 ? 's' : '') + ' réponse' + (P.bons > 1 ? 's' : '') + ' sur ' + P.nq + '</p><p>' + msg + '</p>';
      if (tous && !medaille(r, 'bronze')) h += '<p class="tg-annonce">Tous tes niveaux de ' + S.classe + ' sont réussis&#8239;: l’<b>épreuve Bronze</b> est ouverte&#8239;!</p>';
      h += '<div class="tg-bilan__btns"><button type="button" class="tg-btn" data-rejouer="' + P.niveau + '">Rejouer</button>';
      if (suiv) h += '<button type="button" class="tg-btn tg-btn--go" data-niveau="' + suiv + '">Niveau suivant</button>';
      else if (tous && !medaille(r, 'bronze')) h += '<button type="button" class="tg-btn tg-btn--go" data-epreuve="bronze">Tenter le Bronze</button>';
      else if (!tous && filtreActif()) h += '<a class="tg-btn tg-btn--go" href="?classe=' + S.classe + '">Tous les niveaux de ' + S.classe + '</a>';   // lien de chapitre : les médailles demandent tous les niveaux de la classe
      h += '<button type="button" class="tg-btn tg-btn--ghost" data-accueil="1">Tous les niveaux</button></div></div>';
      $('ecran-bilan').innerHTML = h; ecran('ecran-bilan');
      [].forEach.call(d.querySelectorAll('.tg-et.est-on'), function (e, i) { setTimeout(function () { SON.etoile(i); }, 250 + i * 220); });
    } else {
      var T = P.tier, temps = Math.round((Date.now() - P.t0) / 1000), reussi = P.bons >= T.min && !P.horsTemps;
      var f = r.finals[T.id] || { best: 0, total: T.nq, acquis: false };
      f.best = Math.max(f.best || 0, P.bons); f.last = P.bons; f.total = T.nq;
      if (reussi && !f.acquis) { f.acquis = true; f.date = new Date().toISOString().slice(0, 10); nouvelle = T; }
      r.finals[T.id] = f; if (T.id === 'argent') r.final = f; sauver(p);
      h += '<div class="tg-bilan tg-carte"><div class="tg-bilan__med">' + medailleSVG(T, reussi) + '</div><h2>Épreuve ' + T.nom + '</h2>';
      h += '<p class="tg-score"><b>' + P.bons + '</b> sur ' + T.nq + (T.chrono ? ' · ' + (P.horsTemps ? 'temps écoulé' : temps + ' s') : '') + '</p>';
      h += '<p>' + (reussi ? 'Médaille ' + T.nom + ' décrochée en ' + S.classe + '&#8239;! Elle est rangée dans ton passeport.' : 'Il fallait ' + T.min + ' bonnes réponses' + (T.chrono ? ' en moins de ' + T.chrono / 60 + ' minutes' : '') + '. Entraîne-toi encore un peu sur les niveaux, puis retente&#8239;: tu en es capable.') + '</p>';
      h += '<div class="tg-bilan__btns"><button type="button" class="tg-btn" data-epreuve="' + T.id + '">Retenter</button><button type="button" class="tg-btn tg-btn--go" data-accueil="1">Mes médailles</button></div></div>';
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
    return '<svg class="tg-med' + (on ? ' est-on' : '') + '" viewBox="0 0 120 140" width="110" height="128" aria-hidden="true"><path d="M38 4h18l10 30H48z" fill="#9b6cf0" stroke="#1d1b3a" stroke-width="3" stroke-linejoin="round"/><path d="M82 4H64L54 34h18z" fill="#f28b3c" stroke="#1d1b3a" stroke-width="3" stroke-linejoin="round"/>' +
      '<circle cx="60" cy="84" r="44" fill="' + (on ? T.coul : '#cfc9ec') + '" stroke="#1d1b3a" stroke-width="4"/>' +
      '<path d="M38 106 H84 V62 Z" fill="#fff8ec" fill-opacity=".8" stroke="#1d1b3a" stroke-width="3.4" stroke-linejoin="round"/><path d="M75 106 V97 H84" fill="none" stroke="#1d1b3a" stroke-width="2.6"/>' +
      '<path d="M38 106 L84 62" stroke="#ff5c7a" stroke-width="3.4" stroke-linecap="round"/></svg>';
  }
  function feter(T) {
    var f = $('tg-fete'), conf = '';
    for (var i = 0; i < 26; i++) conf += '<span class="tg-confetti" style="--x:' + Math.round(Math.random() * 100) + ';--d:' + (Math.random() * 0.8).toFixed(2) + 's;--c:' + ['#ff5c7a', '#ffd34d', '#3fbf7f', '#3aa9dd', '#9b6cf0', '#f28b3c'][i % 6] + '"></span>';
    f.innerHTML = '<div class="tg-fete__boite">' + conf + medailleSVG(T, true) + '<p class="tg-fete__t">Médaille ' + T.nom + '&#8239;!</p><p>' + TITRE + ' · ' + S.classe + '</p><button type="button" class="tg-btn tg-btn--go" id="tg-fete-ok">Génial&#8239;!</button></div>';
    f.hidden = false; SON.fanfare();
    var b = $('tg-fete-ok'); b.focus(); b.addEventListener('click', function () { f.hidden = true; });
  }

  /* ======================= accueil ======================= */
  function heroSVG() {
    var s = '<svg viewBox="0 0 300 170" aria-hidden="true">';
    s += '<rect x="6" y="150" width="288" height="12" rx="4" class="tg-h-sol"/>';
    s += '<path d="M40 150 V20 M40 20 H250 M40 44 L64 20 M220 20 V48" class="tg-h-grue"/><rect x="28" y="140" width="24" height="10" class="tg-h-grue-pied"/>';
    s += '<path d="M220 48 V66" class="tg-h-cable"/>';
    s += '<path d="M150 150 H262 V66 Z" class="tg-h-tri"/><path d="M250 150 V138 H262" class="tg-h-droit"/>';
    s += '<path d="M150 150 L262 66" class="tg-h-hyp"/><circle cx="220" cy="66" r="4" class="tg-h-crochet"/>';
    s += '<text x="206" y="166" class="tg-h-t">4</text><text x="274" y="112" class="tg-h-t">3</text><text x="196" y="100" class="tg-h-t tg-h-t--ok">5</text>';
    s += '<g class="tg-h-nomi" transform="translate(96 152) scale(.4) translate(-60 -136)">' + nomiSVG(nomiN()) + '</g></svg>';
    return s;
  }
  function accueil() {
    clearInterval(chronoT);
    d.body.className = 'tg ' + CLS_CSS[S.classe];
    $('tg-marque-classe').textContent = ' · ' + S.classe;
    $('tg-hero-scene').innerHTML = heroSVG();
    var dispo = CLASSES.filter(function (c) { return nivsClasse(c).length; });
    $('tg-classes').style.gridTemplateColumns = 'repeat(' + dispo.length + ', 1fr)';
    $('tg-classes').innerHTML = dispo.map(function (c) { return '<button type="button" role="tab" class="tg-classe ' + CLS_CSS[c] + '" aria-selected="' + (c === S.classe) + '" tabindex="' + (c === S.classe ? 0 : -1) + '" data-c="' + c + '">' + c + '</button>'; }).join('');
    var r = lire(S.classe), vis = visibles(), h = '';
    if (filtreActif()) h += '<p class="tg-filtre">Les niveaux de ton chapitre. Les médailles portent sur tous les niveaux de ' + S.classe + '&#8239;: <a href="?classe=' + S.classe + '">voir tous les niveaux de ta classe</a></p>';
    M.PACKS.filter(function (p) { return p.classe === S.classe; }).forEach(function (p) {
      var niv = p.niv.filter(function (n) { return vis.indexOf(n) >= 0; }); if (!niv.length) return;
      h += '<section class="tg-pack tg-carte" aria-label="Chapitre ' + p.ch + '"><div class="tg-pack__tete">' + ami(p.ami, 52) + '<div><p class="tg-pack__ch">' + S.classe + ' · ' + p.ch + '</p><h2>' + p.titre + '</h2><a class="tg-pack__cours" href="' + p.url + '">Revoir le cours</a></div></div><ul class="tg-niveaux">';
      niv.forEach(function (n) {
        var et = r.levels && r.levels[n] || 0, pc = r.pct && r.pct[n];
        h += '<li><button type="button" class="tg-niveau' + (nivOK(r, n) ? ' est-ok' : '') + '" data-niveau="' + n + '"><span class="tg-niveau__n">' + n + '</span><span class="tg-niveau__t">' + M.NIVEAUX[n].t +
          (typeof pc === 'number' ? '<small>Record&#8239;: ' + Math.round(pc * 100) + '&nbsp;%</small>' : '<small>Pas encore joué</small>') + '</span><span class="tg-niveau__et" aria-label="' + et + ' étoile' + (et > 1 ? 's' : '') + ' sur 3">' + etoiles(et, '') + '</span></button></li>';
      });
      h += '</ul></section>';
    });
    var tous = nivsClasse(S.classe).every(function (n) { return nivOK(r, n); }), nbOk = nivsClasse(S.classe).filter(function (n) { return nivOK(r, n); }).length;
    h += '<section class="tg-epreuves tg-carte" aria-labelledby="tg-ep-t"><h2 id="tg-ep-t">Les médailles de ' + S.classe + '</h2><p class="tg-ep-aide">Réussis chaque niveau de ' + S.classe + ' (4 bonnes réponses sur 5) pour ouvrir l’épreuve Bronze. Chaque médaille ouvre la suivante&#8239;; la Platine est pour les plus rapides&#8239;!</p>';
    if (!tous) h += '<p class="tg-ep-prog">' + nbOk + ' niveau' + (nbOk > 1 ? 'x' : '') + ' réussi' + (nbOk > 1 ? 's' : '') + ' sur ' + nivsClasse(S.classe).length + '.' + (filtreActif() ? ' Les médailles de ' + S.classe + ' demandent aussi les niveaux de tes autres chapitres&#8239;: <a href="?classe=' + S.classe + '">joue tous les niveaux de ' + S.classe + '</a>.' : '') + '</p>';
    h += '<ul class="tg-meds">';
    TIERS.forEach(function (T, i) {
      var acq = medaille(r, T.id), ouvert = i === 0 ? tous : medaille(r, TIERS[i - 1].id), f = r.finals && r.finals[T.id];
      h += '<li class="tg-medl' + (acq ? ' est-acquise' : '') + '">' + medailleSVG(T, acq) + '<div><b>' + T.nom + '</b><small>' + T.nq + ' questions, ' + T.min + ' bonnes' + (T.chrono ? ' en ' + T.chrono / 60 + ' min' : '') + (f ? ' · record ' + f.best + '/' + f.total : '') + '</small></div>' +
        (ouvert ? '<button type="button" class="tg-btn ' + (acq ? 'tg-btn--ghost' : 'tg-btn--go') + '" data-epreuve="' + T.id + '">' + (acq ? 'Rejouer' : 'Tenter') + '</button>' : '<span class="tg-cadenas" role="img" aria-label="Verrouillée"><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="3" fill="currentColor"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2.4"/></svg></span>') + '</li>';
    });
    h += '</ul>' + (window.SigmaProg && SigmaProg.openCode ? '<p class="tg-code"><button type="button" class="tg-btn tg-btn--ghost" data-code="1">Mon code de progression</button></p>' : '') + '</section>';   // code de progression des jeux de Pi (sigma-progression.js)
    h += '<details class="tg-carte tg-regles"><summary>Comment jouer&#8239;?</summary><ul>' +
      '<li><b>La figure du chantier</b> est tracée d’après l’énoncé&#8239;; « ? » marque ce que tu cherches.</li>' +
      '<li><b>Cases à remplir</b>&#8239;: touche une case, puis tape ta réponse sur le pavé (ou au clavier). Respecte l’arrondi demandé.</li>' +
      '<li><b>Calculatrice</b>&#8239;: comme celle du cours (x², √, et en 3e cos, sin, tan et leurs touches inverses, en degrés). « Mettre dans la case » recopie le résultat&#8239;: arrondis-le ensuite.</li>' +
      '<li><b>Réponses à choisir</b>&#8239;: touche la bonne. Chaque erreur est expliquée, avec la méthode du cours.</li>' +
      '<li>Ta progression reste sur cet appareil. Rien n’est envoyé sur Internet.</li></ul></details>';
    $('tg-accueil-corps').innerHTML = h;
    ecran('ecran-accueil');
  }
  $('tg-classes').addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-c]'); if (!b) return;
    S.classe = b.getAttribute('data-c'); lsSet('pi-jeux-classe', S.classe); S.classeDonnee = false;
    try { history.replaceState(null, '', location.pathname + '?classe=' + S.classe); } catch (er) { /* rien */ }
    accueil(); var nb = d.querySelector('.tg-classe[aria-selected="true"]'); if (nb) nb.focus();
  });
  $('tg-classes').addEventListener('keydown', function (e) {
    var dispo = CLASSES.filter(function (c) { return nivsClasse(c).length; }), i = dispo.indexOf(S.classe), j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : null; if (j === null) return;
    e.preventDefault(); j = (j + dispo.length) % dispo.length; var b = d.querySelector('.tg-classe[data-c="' + dispo[j] + '"]'); if (b) b.click();
  });
  $('tg-accueil-corps').addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button'); if (!b) return;
    audio();
    if (b.hasAttribute('data-niveau')) lancerNiveau(+b.getAttribute('data-niveau'));
    else if (b.hasAttribute('data-epreuve')) lancerEpreuve(b.getAttribute('data-epreuve'));
    else if (b.hasAttribute('data-code') && window.SigmaProg) SigmaProg.openCode(function () { accueil(); });
  });

  /* ======================= appareil (premier lancement) ======================= */
  function demanderAppareil(ensuite) {
    var v = $('tg-appareil');
    v.innerHTML = '<div class="tg-dialogue tg-carte">' + nomiImg(nomiN(), 70) + '<h2 id="tg-app-t">Sur quel appareil joues-tu&#8239;?</h2><p>Nomi range tes étoiles et tes médailles sur l’appareil, sans compte et sans rien envoyer.</p>' +
      '<button type="button" class="tg-app" data-m="perso"><b>Mon téléphone</b><small>Ma progression est gardée.</small></button>' +
      '<button type="button" class="tg-app" data-m="lycee"><b>Ordinateur du collège</b><small>Tout s’efface quand je ferme le navigateur.</small></button></div>';
    v.hidden = false; v.querySelector('.tg-app').focus();
    v.onclick = function (e) { var b = e.target.closest && e.target.closest('[data-m]'); if (!b) return; lsSet('sigma-appareil', b.getAttribute('data-m')); v.hidden = true; v.innerHTML = ''; if (ensuite) ensuite(); };
  }

  /* ======================= démarrage ======================= */
  function demarrer() { accueil(); var n = URLP && parseInt(URLP.get('niveau'), 10); if (n && visibles().indexOf(n) >= 0) lancerNiveau(n); }
  if (!appareil() && !window.__TG_TEST) demanderAppareil(demarrer); else demarrer();

  /* ======================= accès pour les tests automatiques (aucun effet sur le jeu) ======================= */
  function infoDe(q) {
    return { kind: q.kind, niveau: q.niveau, champs: q.champs ? q.champs.map(function (c) { return c.id; }) : null,
      chips: q.chips ? q.chips.map(function (c) { return { ok: !!c.ok, h: c.h }; }) : null };
  }
  window.__TG = {
    etat: function () { return { classe: S.classe, ecran: ['ecran-accueil', 'ecran-jeu', 'ecran-bilan'].filter(function (e) { return !$(e).hidden; })[0], partie: S.partie ? { mode: S.partie.mode, i: S.partie.i, nq: S.partie.nq, bons: S.partie.bons } : null, fini: S.fini, kind: S.q && S.q.kind, niveau: S.q && S.q.niveau, visibles: visibles(), champ: S.champ, txt: JSON.parse(JSON.stringify(S.txt)), calc: CALC.expr.join(''), calcRes: CALC.res }; },
    tirage: function (n, graine) { if (graine) M.semer(graine); S.partie = { mode: 'test', nq: 99, i: 0, bons: 0, res: [] }; ecran('ecran-jeu'); var q = genere(n); montrer(q); return infoDe(q); },
    essais: function (liste) { var q = S.q; return liste.map(function (rep) { try { return estJuste(q, lireRep(q, rep)); } catch (e) { return 'erreur ' + e.message; } }); },
    diag: function (rep) { return S.q && S.q.diag ? S.q.diag(lireRep(S.q, rep)) : ''; },
    courante: function () { return S.q ? infoDe(S.q) : null; },
    accueil: accueil
  };
}());
