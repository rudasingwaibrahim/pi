/* lg-jeu.js — Le Funambule (π Pi) : moteur du jeu.
   - Droite graduée zoomable dessinée en SVG : mode « dec » (graduations décimales qui apparaissent au zoom : unités, dixièmes,
     centièmes, millièmes) et mode « part » (l'unité partagée en n parts, n imposé ou choisi par l'élève).
   - Commandes : glisser au doigt (ou à la souris) sur la droite, toucher pour placer ; zoom par boutons, pincement à deux doigts,
     molette ; flèches du clavier (graduation par graduation), + et − (zoom), Entrée (valider).
   - Conventions de la salle de jeux de Pi : ?classe=6e (sinon classe mémorisée « pi-jeux-classe »), ?niveaux=1-3,5 (niveaux
     affichés, lien d'un chapitre), ?niveau=N (ouvre le niveau N). Médailles PAR CLASSE : fiche « le-funambule@6e » du passeport
     des jeux (clé « sigma-passeport-v1 », même règle de stockage que les autres jeux : « Mon téléphone » → localStorage,
     sinon sessionStorage). Bronze, Argent, Or, et Platine pour les plus rapides.
   - Sons originaux synthétisés (Web Audio), coupables (localStorage « funambule-sons »). Thème jour / nuit partagé avec Pi
     (localStorage « pi-theme »). Rien n'est envoyé sur le réseau. */
(function () {
  'use strict';
  var L = window.LG, Q = L.Q, toQ = L.toQ, fmtD = L.fmtD, frH = L.frH, qH = L.qH, M = L.MOINS;
  var SLUG = 'le-funambule', TITRE = 'Le Funambule', NQ = 6, SEUIL = 0.7;
  var d = document, $ = function (id) { return d.getElementById(id); };
  var CLASSES = ['6e', '5e', '4e', '3e'], CLS_CSS = { '6e': 'pi--sixieme', '5e': 'pi--cinquieme', '4e': 'pi--quatrieme', '3e': 'pi--troisieme' };
  var TIERS = [
    { id: 'bronze', nom: 'Bronze', nq: 10, min: 8, coul: '#d98b4a' },
    { id: 'argent', nom: 'Argent', nq: 10, min: 9, coul: '#b9c3cf' },
    { id: 'or', nom: 'Or', nq: 12, min: 11, coul: '#f3c623' },
    { id: 'platine', nom: 'Platine', nq: 10, min: 9, coul: '#9fe6e0', chrono: 180 }
  ];
  var BRAVO = ['Bravo&#8239;!', 'Pile dessus&#8239;!', 'Quel équilibre&#8239;!', 'Tu gères la ligne&#8239;!', 'Super, continue&#8239;!', 'Parfait&#8239;!', 'Nomi applaudit&#8239;!', 'Bien vu&#8239;!'];
  var PRESQUE = ['Presque&#8239;!', 'Pas tout à fait…', 'On y est presque&#8239;!', 'Bonne idée, mais…'];

  /* ======================= stockage ======================= */
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* stockage indisponible */ } }
  function appareil() { var m = lsGet('sigma-appareil'); return m === 'perso' || m === 'lycee' ? m : null; }
  function store() { try { return appareil() === 'perso' ? localStorage : sessionStorage; } catch (e) { return null; } }
  function passeport() { try { var p = JSON.parse(store().getItem('sigma-passeport-v1')); return p && p.games ? p : { games: {} }; } catch (e) { return { games: {} }; } }
  function sauver(p) { try { store().setItem('sigma-passeport-v1', JSON.stringify(p)); } catch (e) { /* rien */ } }
  function cle(c) { return SLUG + '@' + (c || S.classe); }
  function fiche(p, c) { var k = cle(c); var r = p.games[k]; if (!r) r = p.games[k] = { title: TITRE + ' (' + (c || S.classe) + ')', levels: {}, pct: {}, finals: {} }; r.levels = r.levels || {}; r.pct = r.pct || {}; r.finals = r.finals || {}; return r; }
  function lire(c) { var r = passeport().games[cle(c)]; return r || { levels: {}, pct: {}, finals: {} }; }
  function nivOK(r, n) { var pc = r.pct && r.pct[n]; return typeof pc === 'number' && pc >= SEUIL - 1e-9; }
  function medaille(r, t) { var f = r.finals && r.finals[t]; return !!(f && f.acquis); }

  /* ======================= état ======================= */
  var S = { classe: null, filtre: null, partie: null, q: null, actif: false, fini: false };
  function nivsClasse(c) { return L.PACKS.filter(function (p) { return p.classe === c; }).reduce(function (a, p) { return a.concat(p.niv); }, []); }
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
  var AC = window.AudioContext || window.webkitAudioContext, actx = null, sortie = null, sonsOn = lsGet('funambule-sons') !== '0', dernierTic = 0;
  function audio() {
    if (!AC || !sonsOn) return null;
    try {
      if (!actx) { actx = new AC(); sortie = actx.createGain(); sortie.gain.value = 0.55; sortie.connect(actx.destination); }
      if (actx.state === 'suspended') actx.resume();
    } catch (e) { return null; }
    return actx;
  }
  function note(f, t, dur, type, vol, f2) {
    var c = audio(); if (!c) return;
    var o = c.createOscillator(), g = c.createGain(), t0 = c.currentTime + (t || 0);
    o.type = type || 'triangle'; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(sortie); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  var SON = {
    tic: function () { var n = Date.now(); if (n - dernierTic < 45) return; dernierTic = n; note(1650, 0, 0.035, 'square', 0.035); },
    zoom: function (dedans) { note(dedans ? 320 : 640, 0, 0.18, 'sine', 0.09, dedans ? 720 : 300); },
    ok: function () { [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) { note(f, i * 0.075, 0.22, 'triangle', 0.16); }); },
    ko: function () { note(392, 0, 0.16, 'sine', 0.15, 370); note(311, 0.15, 0.28, 'sine', 0.14, 262); },
    pop: function () { note(880, 0, 0.09, 'triangle', 0.14, 1320); },
    oups: function () { note(220, 0, 0.14, 'square', 0.05, 196); },
    fanfare: function () {
      [[392, 0], [523.25, 0.12], [659.25, 0.24], [783.99, 0.36], [659.25, 0.52], [783.99, 0.62]].forEach(function (x) { note(x[0], x[1], 0.22, 'triangle', 0.17); });
      [523.25, 659.25, 783.99, 1046.5].forEach(function (f) { note(f, 0.8, 0.9, 'sine', 0.09); });
    },
    etoile: function (i) { note(880 + i * 220, 0, 0.18, 'triangle', 0.14, 1200 + i * 260); }
  };
  function majSons() { var b = $('lg-sons'); b.setAttribute('aria-pressed', sonsOn ? 'true' : 'false'); b.title = sonsOn ? 'Couper les sons' : 'Activer les sons'; }
  $('lg-sons').addEventListener('click', function () { sonsOn = !sonsOn; lsSet('funambule-sons', sonsOn ? '1' : '0'); majSons(); if (sonsOn) SON.pop(); });
  majSons();

  /* ======================= thème jour / nuit (clé de Pi) ======================= */
  function theme() { return d.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }
  function majTheme() {
    var t = theme(), b = $('lg-theme');
    b.setAttribute('aria-pressed', t === 'dark' ? 'true' : 'false'); b.title = t === 'dark' ? 'Revenir au mode jour' : 'Passer au mode nuit';
    var mt = d.querySelector('meta[name="theme-color"]'); if (mt) mt.content = t === 'dark' ? '#16132b' : '#fff8ec';
  }
  $('lg-theme').addEventListener('click', function () {
    var t = theme() === 'dark' ? 'light' : 'dark'; lsSet('pi-theme', t); d.documentElement.setAttribute('data-theme', t); majTheme(); if (S.q) dessiner();
  });
  majTheme();

  /* ======================= Nomi (compagnon de Pi), en funambule ======================= */
  function nomiSVG(n, perche) {           // n = 1 (6e) … 4 (3e) : Nomi grandit et garde ses accessoires
    var k = [0, 0.8, 0.87, 0.94, 1][n] || 0.8, s = '';
    s += '<g transform="translate(60 136) scale(' + k + ') translate(-60 -136)">';
    if (n >= 4) s += '<path class="nomi__cape" d="M34 62 Q60 54 86 62 L110 128 Q60 140 10 128 Z"/>';
    s += '<ellipse class="nomi__pied" cx="45" cy="131" rx="11" ry="5.5"/><ellipse class="nomi__pied" cx="75" cy="131" rx="11" ry="5.5"/>';
    s += perche ? '<path class="nomi__bras" d="M19 92 Q4 84 2 92 Q4 100 21 102 Z"/><path class="nomi__bras" d="M101 92 Q116 84 118 92 Q116 100 99 102 Z"/>'
      : '<path class="nomi__bras" d="M19 92 Q7 88 9 99 Q12 106 21 102 Z"/><path class="nomi__bras nomi__bras--salut" d="M100 86 Q112 72 116 79 Q119 86 104 98 Z"/>';
    s += '<path class="nomi__antenne" d="M60 36 Q57 24 63 15" fill="none"/><path class="nomi__etoile" d="M64 4 l2.6 5.3 5.8 .8 -4.2 4.1 1 5.8 -5.2-2.7 -5.2 2.7 1-5.8 -4.2-4.1 5.8-.8 Z"/>';
    s += '<path class="nomi__corps" d="M60 34 C91 34 104 60 104 88 C104 117 86 132 60 132 C34 132 16 117 16 88 C16 60 29 34 60 34 Z"/>';
    s += '<path class="nomi__ventre" d="M60 92 C78 92 88 104 86 116 C83 126 72 130 60 130 C48 130 37 126 34 116 C32 104 42 92 60 92 Z"/>';
    s += '<ellipse class="nomi__oeil" cx="45" cy="74" rx="9.5" ry="11.5"/><ellipse class="nomi__oeil" cx="75" cy="74" rx="9.5" ry="11.5"/>';
    s += '<circle class="nomi__pupille" cx="47" cy="76" r="5.6"/><circle class="nomi__pupille" cx="77" cy="76" r="5.6"/><circle class="nomi__reflet" cx="49" cy="73" r="2"/><circle class="nomi__reflet" cx="79" cy="73" r="2"/>';
    s += '<ellipse class="nomi__joue" cx="33" cy="90" rx="6" ry="3.6"/><ellipse class="nomi__joue" cx="87" cy="90" rx="6" ry="3.6"/><path class="nomi__bouche" d="M52 92 Q60 100 68 92" fill="none"/>';
    if (n >= 3) s += '<g class="nomi__lunettes" fill="none"><circle cx="45" cy="74" r="13.5"/><circle cx="75" cy="74" r="13.5"/><path d="M58.5 72 Q60 69.5 61.5 72"/></g>';
    if (n >= 2) s += '<path class="nomi__echarpe" d="M24 104 Q60 116 96 104 L98 113 Q60 126 22 113 Z"/><path class="nomi__echarpe" d="M78 112 L90 112 L94 132 L82 130 Z"/>';
    if (n >= 4) s += '<path class="nomi__badge" d="M60 101 l2.4 4.9 5.4 .8 -3.9 3.8 .9 5.3 -4.8-2.5 -4.8 2.5 .9-5.3 -3.9-3.8 5.4-.8 Z"/>';
    s += '</g>';
    return s;
  }
  function nomiN() { return CLASSES.indexOf(S.classe) + 1; }
  function nomiImg(n, w) { return '<svg class="nomi" viewBox="0 0 120 140" width="' + w + '" height="' + Math.round(w * 140 / 120) + '" aria-hidden="true" focusable="false">' + nomiSVG(n, false) + '</svg>'; }
  function ami(nom, w) { return '<img class="lg-ami" src="/assets/amis/' + nom + '.svg" alt="" width="' + w + '" height="' + Math.round(w * 1.08) + '">'; }

  /* ======================= la droite graduée ======================= */
  var V = { c: 1, ppu: 40, W: 360, H: 210 };
  var G = null;                                  // réglage de la droite de la question
  var C = { x: Q(0) };                           // position de Nomi (ou bord gauche de la nacelle)
  var marques = [];                              // points affichés après la réponse
  var svg = $('lg-svg'), scene = $('lg-scene');
  function vx(v) { return V.W / 2 + (v - V.c) * V.ppu; }
  function xv(x) { return V.c + (x - V.W / 2) / V.ppu; }
  function p10(k) { return L.p10(k); }
  function yCorde() { return Math.round(V.H * 0.6); }
  function limites() {
    if (G.mode === 'dec') return [1.2, 32000];
    var u = (G.u || Q(1)).val(); return [6 / u, 6000 / u];
  }
  function borner() {
    var lim = limites(); V.ppu = Math.min(lim[1], Math.max(lim[0], V.ppu));
    if (G.demi) { var cmin = (V.W / 2 - 24) / V.ppu; if (V.c < cmin) V.c = cmin; }
    else V.c = Math.max(-80, V.c);
    V.c = Math.min(V.c, 1500);
  }
  function grain() {                             // pas d'accrochage de Nomi (Q)
    if (G.kind === 'encadrer') return S.q.w;
    if (G.kind === 'arrondir') return S.q.p;
    if (G.mode === 'part') return (G.u || Q(1)).div(G.n);
    var k = -3; while (Math.pow(10, k) * V.ppu < 12 && k < 4) k++;
    return p10(k);
  }
  function accroche(x) {                         // x écran → valeur accrochée
    var g = grain(), v = xv(x);
    if (G.kind === 'encadrer') v -= g.val() / 2;
    var k = Math.round(v / g.val()), q = g.mul(k);
    if (G.demi && q.n < 0) q = Q(0);
    return q;
  }
  function mesurer() {
    var r = scene.getBoundingClientRect(); V.W = Math.max(200, Math.round(r.width)); V.H = Math.max(150, Math.round(r.height));
    svg.setAttribute('viewBox', '0 0 ' + V.W + ' ' + V.H); svg.setAttribute('width', V.W); svg.setAttribute('height', V.H);
  }
  function txtNb(q) { return q.d === 1 ? L.nb(q.n) : fmtD(q); }
  function graduations() {
    var o = { petits: [], moyens: [], grands: [], labels: [] }, a = xv(-10), b = xv(V.W + 10);
    if (G.demi) a = Math.max(a, 0);
    if (G.mode === 'dec') {
      var km = -3; while (Math.pow(10, km) * V.ppu < 12) km++;
      var kL = km; while (Math.pow(10, kL) * V.ppu < 60) kL++;
      var Lpx = Math.pow(10, kL) * V.ppu, lab = p10(kL);
      if (Lpx >= 300) lab = lab.div(5); else if (Lpx >= 150) lab = lab.div(2);
      var pas = p10(km), j0 = Math.ceil(a / pas.val() - 1e-9), j1 = Math.floor(b / pas.val() + 1e-9), r = Math.pow(10, kL - km);
      for (var j = j0; j <= j1 && j - j0 < 900; j++) {
        var v = pas.mul(j), x = vx(v.val());
        if (j % r === 0) o.grands.push(x); else if (j % 10 === 0 || (r === 10 && j % 5 === 0)) o.moyens.push(x); else o.petits.push(x);
      }
      var l0 = Math.ceil(a / lab.val() - 1e-9), l1 = Math.floor(b / lab.val() + 1e-9);
      for (var l = l0; l <= l1 && l - l0 < 60; l++) { var lv = lab.mul(l); o.labels.push({ x: vx(lv.val()), t: txtNb(lv) }); }
    } else {
      var u = G.u || Q(1), n = G.n || 1, pp = u.div(n), px = pp.val() * V.ppu;
      var i0 = Math.ceil(a / pp.val() - 1e-9), i1 = Math.floor(b / pp.val() + 1e-9);
      if (px >= 4 || n === 1) for (var i = i0; i <= i1 && i - i0 < 1500; i++) { var xx = vx(pp.mul(i).val()); if (i % n === 0) o.grands.push(xx); else o.petits.push(xx); }
      else { var u0 = Math.ceil(a / u.val() - 1e-9), u1 = Math.floor(b / u.val() + 1e-9); for (var uu = u0; uu <= u1; uu++) o.grands.push(vx(u.mul(uu).val())); o.dense = true; }
      if (Array.isArray(G.labels)) G.labels.forEach(function (q) { var x2 = vx(q.val()); if (x2 > -30 && x2 < V.W + 30) o.labels.push({ x: x2, t: txtNb(q) }); });
      else {
        var pasL = [1, 2, 5, 10, 20, 50, 100].map(function (k) { return u.mul(k); }).filter(function (s) { return s.val() * V.ppu >= 34; })[0] || u.mul(100);
        var m0 = Math.ceil(a / pasL.val() - 1e-9), m1 = Math.floor(b / pasL.val() + 1e-9);
        for (var mm = m0; mm <= m1 && mm - m0 < 80; mm++) { var q2 = pasL.mul(mm); o.labels.push({ x: vx(q2.val()), t: txtNb(q2) }); }
      }
    }
    return o;
  }
  function chemin(xs, y1, y2) { var s = ''; xs.forEach(function (x) { s += 'M' + x.toFixed(1) + ' ' + y1 + 'V' + y2; }); return s; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function etiquette(x, y, h, cls) {           // étiquette HTML (fractions empilées) posée dans le SVG
    var w = 150; return '<foreignObject x="' + (x - w / 2).toFixed(1) + '" y="' + (y - 46) + '" width="' + w + '" height="46" class="lg-fo ' + (cls || '') + '"><div xmlns="http://www.w3.org/1999/xhtml" class="lg-etq">' + h + '</div></foreignObject>';
  }
  var tilt = 0, dernierX = null;
  function dessiner() {
    if (!G) return;
    mesurer(); borner();
    var y = yCorde(), g = graduations(), s = '';
    var x0 = G.demi ? Math.max(vx(0), -20) : -20;
    // nacelle (encadrement)
    if (G.kind === 'encadrer' && S.actif !== 'cache') {
      var xa = vx(C.x.val()), xb = vx(C.x.add(S.q.w).val());
      s += '<rect class="lg-nacelle" x="' + xa.toFixed(1) + '" y="' + (y - 30) + '" width="' + Math.max(2, xb - xa).toFixed(1) + '" height="44" rx="10"/>';
    }
    s += '<path class="lg-corde-ombre" d="M' + x0.toFixed(1) + ' ' + (y + 3) + 'H' + (V.W - 14) + '"/>';
    s += '<path class="lg-corde" d="M' + x0.toFixed(1) + ' ' + y + 'H' + (V.W - 14) + '"/>';
    s += '<path class="lg-fleche" d="M' + (V.W - 16) + ' ' + (y - 8) + 'L' + (V.W - 2) + ' ' + y + 'L' + (V.W - 16) + ' ' + (y + 8) + 'Z"/>';
    s += '<path class="lg-t lg-t--p" d="' + chemin(g.petits, y - 6, y + 6) + '"/>';
    s += '<path class="lg-t lg-t--m" d="' + chemin(g.moyens, y - 9, y + 9) + '"/>';
    s += '<path class="lg-t lg-t--g" d="' + chemin(g.grands, y - 13, y + 13) + '"/>';
    if (G.demi && vx(0) > -10) s += '<circle class="lg-origine" cx="' + vx(0).toFixed(1) + '" cy="' + y + '" r="4.5"/>';
    g.labels.forEach(function (l) { if (l.x > V.W - 16 || l.x < 4) return; s += '<text class="lbl" x="' + l.x.toFixed(1) + '" y="' + (y + 34) + '">' + esc(l.t) + '</text>'; });
    if (g.dense && G.mode === 'part' && G.n > 1) s += '<text class="lg-indice" x="' + (V.W / 2) + '" y="' + (V.H - 8) + '">Zoome pour voir les ' + G.n + ' parts de chaque unité</text>';
    // fantôme (arrondi)
    if (S.q && S.q.fantome) { var xf = vx(S.q.fantome.val()); s += '<g class="lg-fantome"><path d="M' + xf.toFixed(1) + ' ' + (y - 24) + 'V' + (y + 4) + '"/><circle cx="' + xf.toFixed(1) + '" cy="' + (y - 28) + '" r="5"/></g>'; }
    // marques (après réponse, comparaisons)
    marques.forEach(function (mk, i) {
      var xm = vx(mk.v.val()); if (xm < -40 || xm > V.W + 40) return;
      if (mk.type === 'ok') s += '<g class="lg-m-ok"><path d="M' + xm.toFixed(1) + ' ' + (y - 4) + 'l-7 -12h14z"/><circle cx="' + xm.toFixed(1) + '" cy="' + y + '" r="5.5"/></g>';
      else if (mk.type === 'ko') s += '<g class="lg-m-ko"><path d="M' + (xm - 6).toFixed(1) + ' ' + (y - 6) + 'l12 12M' + (xm + 6).toFixed(1) + ' ' + (y - 6) + 'l-12 12"/></g>';
      else if (mk.type === 'borne') s += '<g class="lg-m-borne"><path d="M' + xm.toFixed(1) + ' ' + (y + 14) + 'V' + (y - 34) + '"/><path d="M' + xm.toFixed(1) + ' ' + (y - 34) + 'h14l-4 5 4 5h-14z"/></g>';
      else s += '<g class="lg-m-pt"><circle cx="' + xm.toFixed(1) + '" cy="' + y + '" r="6"/></g>';
      if (mk.lab) s += etiquette(xm, y - 16 - (mk.haut ? 40 : (i % 2) * 34), mk.lab, mk.type === 'ko' ? 'lg-fo--ko' : mk.type === 'ok' ? 'lg-fo--ok' : '');
    });
    // point à lire
    if (G.kind === 'lire') { var xp = vx(S.q.cible.val()); s += '<circle id="lg-pt" class="lg-pt" cx="' + xp.toFixed(2) + '" cy="' + y + '" r="6.5"/><text class="lg-pt-nom" x="' + xp.toFixed(1) + '" y="' + (y - 16) + '">' + esc(S.q.pt) + '</text>'; }
    // Nomi funambule
    if (G.kind !== 'lire' && !S.cacheNomi) {
      var xn = G.kind === 'encadrer' ? vx(C.x.add(S.q.w.div(2)).val()) : vx(C.x.val());
      var sc = V.H < 190 ? 0.4 : 0.48;
      s += '<g class="lg-nomi' + (S.actif ? ' est-actif' : '') + '" transform="translate(' + xn.toFixed(1) + ' ' + (y - 1) + ')">';
      s += '<g style="transform: rotate(' + tilt.toFixed(1) + 'deg)"><g transform="scale(' + sc + ') translate(-60 -134)">';
      s += '<path class="lg-perche" d="M-58 96 Q60 108 178 96"/><circle class="lg-perche-b" cx="-58" cy="96" r="7"/><circle class="lg-perche-b" cx="178" cy="96" r="7"/>';
      s += nomiSVG(nomiN(), true) + '</g></g>';
      if (G.kind !== 'encadrer') s += '<path class="lg-pointe" d="M0 4 l-5 9 h10 z"/>';
      s += '</g>';
    }
    scene.setAttribute('aria-valuetext', G.kind === 'lire' ? 'Point ' + S.q.pt : G.kind === 'encadrer' ? 'Nacelle de ' + L.qT(C.x, { dec: true }) + ' à ' + L.qT(C.x.add(S.q.w), { dec: true }) : 'Nomi est en ' + L.qT(C.x, { dec: G.mode === 'dec' }));
    svg.innerHTML = s;
  }
  function vueDe(vue) {
    mesurer(); var a = vue[0], b = vue[1]; V.c = (a + b) / 2; V.ppu = V.W / Math.max(1e-6, b - a);
    if (G.demi && a <= 0) V.c = (V.W / 2 - 24) / V.ppu;
    borner();
  }
  function zoomer(f, xEcran) {
    if (!G || G.zoom === false) return;
    var x = xEcran === undefined ? (function () { var xc = vx(C.x.val()); return xc > 10 && xc < V.W - 10 ? xc : V.W / 2; }()) : xEcran;
    var v = xv(x), lim = limites(), p = Math.min(lim[1], Math.max(lim[0], V.ppu * f));
    if (p === V.ppu) return;
    V.ppu = p; V.c = v - (x - V.W / 2) / V.ppu; dessiner();
  }
  function decaler(sens) { if (!G || G.zoom === false) return; V.c += sens * 0.35 * V.W / V.ppu; dessiner(); }
  function poser(x) {
    if (!S.actif || S.fini) return;
    var q = accroche(x);
    if (!q.eq(C.x)) { C.x = q; SON.tic(); }
    if (dernierX !== null) tilt = Math.max(-14, Math.min(14, tilt * 0.6 + (x - dernierX) * 0.9));
    dernierX = x; dessiner();
  }
  /* pointeurs : un doigt glisse Nomi, deux doigts zooment */
  var ptrs = {}, pinch = null, glisse = false, bordT = null;
  function pos(e) { var r = scene.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function nbPtrs() { return Object.keys(ptrs).length; }
  scene.addEventListener('pointerdown', function (e) {
    audio();
    try { scene.setPointerCapture(e.pointerId); } catch (er) { /* rien */ }
    ptrs[e.pointerId] = pos(e);
    if (nbPtrs() === 2 && G && G.zoom !== false) {
      var k = Object.keys(ptrs), a = ptrs[k[0]], b = ptrs[k[1]], mx = (a.x + b.x) / 2;
      pinch = { d0: Math.max(20, Math.abs(a.x - b.x)), p0: V.ppu, v: xv(mx) }; glisse = false;
    } else if (nbPtrs() === 1) { glisse = true; dernierX = null; poser(ptrs[e.pointerId].x); }
    e.preventDefault();
  });
  scene.addEventListener('pointermove', function (e) {
    if (!ptrs[e.pointerId]) return;
    ptrs[e.pointerId] = pos(e);
    if (pinch && nbPtrs() >= 2) {
      var k = Object.keys(ptrs), a = ptrs[k[0]], b = ptrs[k[1]], dd = Math.max(20, Math.abs(a.x - b.x)), mx = (a.x + b.x) / 2, lim = limites();
      V.ppu = Math.min(lim[1], Math.max(lim[0], pinch.p0 * dd / pinch.d0)); V.c = pinch.v - (mx - V.W / 2) / V.ppu; dessiner();
    } else if (glisse) { poser(ptrs[e.pointerId].x); bord(ptrs[e.pointerId].x); }
  });
  function fin(e) {
    delete ptrs[e.pointerId];
    if (nbPtrs() < 2) pinch = null;
    if (nbPtrs() === 0) { glisse = false; tilt = 0; dernierX = null; clearInterval(bordT); bordT = null; if (G) dessiner(); }
  }
  scene.addEventListener('pointerup', fin); scene.addEventListener('pointercancel', fin); scene.addEventListener('lostpointercapture', fin);
  function bord(x) {                              // défilement automatique quand Nomi touche un bord
    clearInterval(bordT); bordT = null;
    if (!S.actif || !G || G.zoom === false) return;
    var sens = x < 26 ? -1 : x > V.W - 26 ? 1 : 0; if (!sens) return;
    bordT = setInterval(function () { if (!glisse) { clearInterval(bordT); return; } V.c += sens * 7 / V.ppu; borner(); poser(x); }, 30);
  }
  scene.addEventListener('wheel', function (e) { if (!G || G.zoom === false) return; e.preventDefault(); var p = pos(e); zoomer(e.deltaY < 0 ? 1.25 : 0.8, p.x); }, { passive: false });
  scene.addEventListener('keydown', function (e) {
    if (!G) return;
    var k = e.key;
    if ((k === 'ArrowRight' || k === 'ArrowLeft') && S.actif && !S.fini) {
      e.preventDefault(); var g = grain(); C.x = C.x.add(k === 'ArrowRight' ? g : g.neg()); if (G.demi && C.x.n < 0) C.x = Q(0);
      C.x = C.x.roundTo(g); var xc = vx(C.x.val()); if (xc < 20 || xc > V.W - 20) V.c = C.x.val(); SON.tic(); dessiner();
    } else if (k === '+' || k === '=' || k === 'PageUp') { e.preventDefault(); zoomer(2); SON.zoom(true); }
    else if (k === '-' || k === 'PageDown') { e.preventDefault(); zoomer(0.5); SON.zoom(false); }
    else if (k === 'Enter' && !$('lg-valider').disabled && S.actif) { e.preventDefault(); valider(); }
  });
  $('lg-plus').addEventListener('click', function () { audio(); zoomer(2); SON.zoom(true); });
  $('lg-moins').addEventListener('click', function () { audio(); zoomer(0.5); SON.zoom(false); });
  $('lg-gauche').addEventListener('click', function () { decaler(-1); });
  $('lg-droite').addEventListener('click', function () { decaler(1); });
  /* partage de l'unité */
  function majPartage(n) {
    n = Math.max(1, Math.min(60, Math.round(+n) || 1)); G.n = n; $('lg-p-n').value = n;
    $('lg-partage-t').innerHTML = n === 1 ? 'Partage l’unité&#8239;: <b>pas de partage</b>' : 'Unité partagée en <b>' + n + '</b>&#8239;: une part = ' + frH(1, n);
    if (S.actif) { C.x = C.x.roundTo((G.u || Q(1)).div(n)); }
    dessiner();
  }
  $('lg-p-moins').addEventListener('click', function () { if (S.actif) { majPartage(G.n - 1); SON.tic(); } });
  $('lg-p-plus').addEventListener('click', function () { if (S.actif) { majPartage(G.n + 1); SON.tic(); } });
  $('lg-p-n').addEventListener('change', function () { if (S.actif) majPartage(this.value); });
  $('lg-p-n').addEventListener('input', function () { if (S.actif && this.value !== '') majPartage(this.value); });
  window.addEventListener('resize', function () { if (G) dessiner(); });

  /* ======================= machine à priorités ======================= */
  var PRIO = { '+': 1, '−': 1, '×': 2, '÷': 2 };
  function exprH(e, btn, dec) {
    var id = 0, ids = [];
    function rec(n, droite) {
      if (!n.op) { var h = qH(n.v, { dec: !!dec }); if (droite && n.v.n < 0) h = '(' + h + ')'; return '<span class="lg-nb' + (n.frais ? ' est-frais' : '') + '">' + h + '</span>'; }
      var o = n.par === '[' ? '[' : '(', f = n.par === '[' ? ']' : ')';
      var gauche = rec(n.a, false), me = id++; ids[me] = n; n._id = me;
      var op = btn ? '<button type="button" class="lg-op" data-op="' + me + '">' + n.op + '</button>' : ' ' + n.op + ' ';
      var s = gauche + op + rec(n.b, true);
      return n.par ? '<span class="lg-par">' + o + '</span>' + s + '<span class="lg-par">' + f + '</span>' : s;
    }
    var h = rec(e, false); exprH.ids = ids; return h;
  }
  L.exprH = function (e, dec) { return exprH(e, false, dec); };
  function pret(n) { return n.op && !n.a.op && !n.b.op; }
  function remplacer(rac, cible, feuille) { if (rac === cible) return feuille; if (rac.op) { rac.a = remplacer(rac.a, cible, feuille); rac.b = remplacer(rac.b, cible, feuille); } return rac; }
  function raison(n) {
    var k = [n.a, n.b].filter(function (x) { return x.op; });
    function aPar(x) { return x.op && (x.par || aPar(x.a) || aPar(x.b)); }
    if (k.some(function (x) { return aPar(x); })) return 'D’abord les calculs entre parenthèses (ou crochets), en commençant par les plus intérieurs.';
    if (k.some(function (x) { return PRIO[x.op] > PRIO[n.op]; })) return 'La multiplication et la division passent <b>avant</b> l’addition et la soustraction.';
    return 'Ces opérations ont la même priorité&#8239;: on calcule <b>de gauche à droite</b>.';
  }
  function clone(n) { return n.op ? { op: n.op, a: clone(n.a), b: clone(n.b), par: n.par } : { v: n.v }; }
  function machineRendu(msg) {
    var mx = S.mx, box = $('lg-machine');
    if (!mx.arbre.op) {
      box.innerHTML = '<p class="lg-mx-t">Résultat de la machine</p><p class="lg-mx-expr lg-mx-fin">' + exprH(mx.arbre, false, S.q.dec) + '</p><p class="lg-mx-msg">' + (msg || 'Place ce résultat sur la droite.') + '</p>';
      return;
    }
    box.innerHTML = '<p class="lg-mx-t">Machine à priorités&#8239;: touche l’opération à faire en premier</p><p class="lg-mx-expr">' + exprH(mx.arbre, true, S.q.dec) + '</p><p class="lg-mx-msg" aria-live="polite">' + (msg || '') + '</p>';
  }
  $('lg-machine').addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.lg-op'); if (!b || !S.mx || S.fini) return;
    audio();
    var n = exprH.ids[+b.getAttribute('data-op')];
    if (!n) return;
    if (!pret(n)) {
      S.mx.fautes++; SON.oups();
      var msg = '<span class="lg-mx-ko">' + raison(n) + '</span>';
      machineRendu(msg);
      [].forEach.call($('lg-machine').querySelectorAll('.lg-op'), function (x) { var nn = exprH.ids[+x.getAttribute('data-op')]; if (pret(nn)) x.classList.add('est-indice'); if (nn === n) x.classList.add('est-faux'); });
      return;
    }
    var v = L.calc(n), f = { v: v, frais: true };
    (function nettoie(r) { if (!r.op) { r.frais = false; return; } nettoie(r.a); nettoie(r.b); }(S.mx.arbre));
    S.mx.arbre = remplacer(S.mx.arbre, n, f);
    SON.pop();
    if (!S.mx.arbre.op) {
      machineRendu(S.mx.fautes ? 'Calcul terminé. Place maintenant ce résultat sur la droite.' : 'Bien joué, priorités respectées&#8239;! Place maintenant ce résultat sur la droite.');
      S.actif = true; $('lg-scene-boite').classList.remove('est-attente'); $('lg-valider').disabled = false; dessiner();
    } else machineRendu('');
  });

  /* ======================= questions ======================= */
  var CONT = $('lg-retour-q');
  function genere(n) { var Nv = L.NIVEAUX[n]; var q = Nv.g(); q.niveau = n; return q; }
  function montrer(q) {
    S.q = q; S.fini = false; marques = []; S.cacheNomi = false; tilt = 0;
    var k = q.kind;
    $('lg-consigne').innerHTML = '<p>' + q.consigne + '</p>';
    $('lg-aide').hidden = true; $('lg-aide-btn').setAttribute('aria-expanded', 'false'); $('lg-aide').innerHTML = '<p>' + (q.aide || '') + '</p>';
    CONT.hidden = true; CONT.innerHTML = '';
    var avecLigne = !!q.ligne, choix = k === 'lire' || k === 'comparer' || k === 'choix';
    $('lg-choix').innerHTML = ''; $('lg-choix').hidden = !choix;
    if (choix) q.chips.forEach(function (c, i) {
      var b = d.createElement('button'); b.type = 'button'; b.className = 'lg-puce'; b.innerHTML = c.h; b.setAttribute('data-i', i);
      b.addEventListener('click', function () { repondrePuce(i); }); $('lg-choix').appendChild(b);
    });
    $('lg-machine').hidden = k !== 'machine';
    var boite = $('lg-scene-boite');
    boite.hidden = !avecLigne; boite.classList.toggle('est-attente', k === 'machine');
    $('lg-valider').hidden = choix; $('lg-valider').disabled = k === 'machine';
    $('lg-aide-btn').hidden = !q.aide;
    if (avecLigne) {
      G = { mode: q.ligne.mode, demi: q.ligne.demi, n: q.ligne.n || 1, u: q.ligne.u ? toQ(q.ligne.u) : Q(1), labels: q.ligne.labels || null,
        choisir: !!q.ligne.choisir, zoom: q.ligne.zoom !== false, kind: k };
      $('lg-zoom').hidden = !G.zoom; $('lg-partage').hidden = !G.choisir; $('lg-outils').hidden = !G.zoom && !G.choisir;
      vueDe(q.ligne.vue);
      S.actif = k !== 'lire' && k !== 'machine';
      depart(q);
      if (G.choisir) majPartage(1); else dessiner();
    } else { G = null; svg.innerHTML = ''; S.actif = false; }
    if (k === 'machine') { S.mx = { arbre: clone(q.expr), fautes: 0 }; machineRendu(''); }
    else S.mx = null;
    scene.setAttribute('aria-label', k === 'lire' ? 'Droite graduée avec le point ' + q.pt : 'Droite graduée : glisse Nomi, puis valide');
  }
  function depart(q) {                             // position de départ de Nomi : loin de la réponse
    var a = xv(V.W * 0.16), g = grain();
    if (q.kind === 'encadrer') a -= g.val() / 2;
    var x = g.mul(Math.round(a / g.val()));
    if (G.demi && x.n < 0) x = Q(0);
    if (q.cible && q.kind !== 'encadrer' && x.eq(q.cible)) x = x.add(g);
    if (q.kind === 'encadrer' && q.cible && x.eq(q.cible.floorTo(q.w))) x = x.add(g.mul(2));
    if (!G.demi && q.kind === 'placer' && G.mode === 'part') x = Q(0);
    C.x = x;
  }
  function accepte(q, x, ctx) {
    var t = q.verif.type;
    if (q.kind === 'encadrer') return x.eq(q.cible.floorTo(q.w));
    if (q.kind === 'arrondir') return x.eq(q.cible);
    if (t === 'entre') return x.cmp(q.a) > 0 && x.cmp(q.b) < 0;
    if (t === 'irred') return x.eq(q.cible) && ctx.n === q.cible.d;
    return x.eq(q.cible);
  }
  function txtRep(q) {
    if (q.kind === 'encadrer') { var b = q.cible.floorTo(q.w); return qH(b, { dec: true }) + ' &lt; ' + document.getElementById('lg-math').innerHTML + ' &lt; ' + qH(b.add(q.w), { dec: true }); }
    if (q.verif.type === 'entre') return 'un nombre entre ' + fmtD(q.a) + ' et ' + fmtD(q.b) + ', par exemple ' + fmtD(q.a.add(q.b).div(2));
    return qH(q.cible, { dec: G && G.mode === 'dec' });
  }
  function valider() {
    var q = S.q; if (!q || S.fini || !S.actif) return;
    var x = C.x, ctx = { n: G.n, s: grain() };
    var ok = accepte(q, x, ctx);
    S.fini = true; S.actif = false;
    var dec = G.mode === 'dec';
    if (q.kind === 'encadrer') { marques.push({ v: q.cible, type: 'ok', lab: $('lg-math').innerHTML, haut: true }); }
    else if (q.verif.type === 'entre') { marques.push({ v: q.a, type: 'borne', lab: fmtD(q.a) }, { v: q.b, type: 'borne', lab: fmtD(q.b) }); if (!ok) marques.push({ v: x, type: 'ko', lab: qH(x, { dec: true }), haut: true }); else marques.push({ v: x, type: 'ok', lab: qH(x, { dec: true }), haut: true }); }
    else {
      if (q.fantome) marques.push({ v: q.fantome, type: 'pt' });
      marques.push({ v: q.cible, type: 'ok', lab: qH(q.cible, { dec: dec }), haut: !ok });
      if (!ok && !x.eq(q.cible)) marques.push({ v: x, type: 'ko', lab: qH(x, { dec: dec }) });
    }
    if (!ok || q.kind === 'encadrer') S.cacheNomi = !ok;
    var mxOk = !S.mx || S.mx.fautes === 0;
    var expli = ok ? '' : q.diag ? q.diag(x, ctx) : '';
    if (ok && !mxOk) expli = 'Le point est bien placé, mais attention à l’ordre des opérations dans la machine.';
    // garder la réponse et la position visibles
    var vals = marques.map(function (mk) { return mk.v.val(); }), mn = Math.min.apply(null, vals), mxx = Math.max.apply(null, vals);
    if (vx(mn) < 30 || vx(mxx) > V.W - 30) { if ((mxx - mn) * V.ppu > V.W - 80) V.ppu = (V.W - 80) / Math.max(1e-6, mxx - mn); V.c = (mn + mxx) / 2; }
    dessiner();
    finQuestion(ok && mxOk, expli, ok ? '' : 'La réponse&#8239;: <b>' + txtRep(q) + '</b>.');
  }
  function repondrePuce(i) {
    var q = S.q; if (!q || S.fini) return;
    audio(); S.fini = true;
    var c = q.chips[i], bs = $('lg-choix').querySelectorAll('.lg-puce');
    [].forEach.call(bs, function (b, j) { b.disabled = true; if (q.chips[j].ok) b.classList.add('est-juste'); if (j === i && !c.ok) b.classList.add('est-faux'); });
    if (q.kind === 'lire') { marques.push({ v: q.cible, type: 'ok', lab: q.chips.filter(function (x) { return x.ok; })[0].h.replace(/^[A-Z]\(|\)$/g, ''), haut: true }); dessiner(); }
    if (q.apres) {
      var A = q.apres; G = { mode: A.ligne.mode, demi: A.ligne.demi, n: A.ligne.n || 1, u: Q(1), labels: null, choisir: false, zoom: true, kind: 'apres' };
      $('lg-scene-boite').hidden = false; $('lg-zoom').hidden = false; $('lg-partage').hidden = true; $('lg-outils').hidden = false;
      S.cacheNomi = true; vueDe(A.ligne.vue);
      marques = A.points.map(function (p) { return { v: p.v, type: 'pt', lab: p.lab }; });
      dessiner();
    }
    finQuestion(c.ok, c.ok ? '' : c.why, c.ok ? '' : 'La bonne réponse est en vert.');
  }
  function finQuestion(ok, expli, rep) {
    var P = S.partie; P.res.push(ok); if (ok) P.bons++;
    (ok ? SON.ok : SON.ko)();
    var pack = L.PACKS.filter(function (p) { return p.niv.indexOf(S.q.niveau) >= 0; })[0];
    var titre = ok ? BRAVO[Math.floor(Math.random() * BRAVO.length)] : PRESQUE[Math.floor(Math.random() * PRESQUE.length)];
    CONT.className = 'lg-retour-q ' + (ok ? 'est-ok' : 'est-ko');
    CONT.innerHTML = '<div class="lg-rq-ami">' + ami(pack ? pack.ami : 'tikou', 58) + '</div><div class="lg-rq-txt"><p class="lg-rq-t">' + titre + '</p>' +
      (expli ? '<p>' + expli + '</p>' : '') + (rep ? '<p class="lg-rq-rep">' + rep + '</p>' : '') +
      (!ok ? '<p class="lg-rq-enc">Chaque erreur t’apprend quelque chose&#8239;: tu vas y arriver.</p>' : '') +
      '<button type="button" class="lg-btn lg-btn--go" id="lg-suite">' + (P.i + 1 >= P.nq ? 'Voir mon bilan' : 'Question suivante') + '</button></div>';
    CONT.hidden = false; $('lg-valider').hidden = true; $('lg-aide-btn').hidden = true; $('lg-aide').hidden = true;
    majProgres();
    $('lg-suite').addEventListener('click', suivante);
    setTimeout(function () { var b = $('lg-suite'); if (b) { b.focus({ preventScroll: true }); CONT.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }, 30);
  }
  $('lg-valider').addEventListener('click', function () { audio(); valider(); });
  $('lg-aide-btn').addEventListener('click', function () { var a = $('lg-aide'), o = a.hidden; a.hidden = !o; this.setAttribute('aria-expanded', o ? 'true' : 'false'); });

  /* ======================= parties : niveaux et épreuves ======================= */
  function ecran(id) { ['ecran-accueil', 'ecran-jeu', 'ecran-bilan'].forEach(function (e) { $(e).hidden = e !== id; }); window.scrollTo(0, 0); }
  function majProgres() {
    var P = S.partie, h = '';
    for (var i = 0; i < P.nq; i++) h += '<span class="lg-pas' + (i < P.res.length ? (P.res[i] ? ' est-ok' : ' est-ko') : i === P.i ? ' est-cours' : '') + '"></span>';
    $('lg-progres').innerHTML = h;
  }
  function niveauTitre(n) { return 'Niveau ' + n + ' · ' + L.NIVEAUX[n].t; }
  function lancerNiveau(n) {
    S.partie = { mode: 'niveau', niveau: n, nq: NQ, i: 0, bons: 0, res: [] };
    $('lg-niv').textContent = niveauTitre(n); $('lg-chrono').hidden = true;
    ecran('ecran-jeu'); majProgres(); montrer(genere(n));
    try { history.replaceState(null, '', majURL(n)); } catch (e) { /* rien */ }
  }
  function majURL(n) {
    var p = new URLSearchParams(location.search); p.set('classe', S.classe); if (n) p.set('niveau', n); else p.delete('niveau');
    return location.pathname + '?' + p.toString();
  }
  var chronoT = null;
  function lancerEpreuve(tid) {
    var T = TIERS.filter(function (t) { return t.id === tid; })[0], niv = nivsClasse(S.classe), suite = [];
    while (suite.length < T.nq) suite = suite.concat(L.melange(niv));
    S.partie = { mode: 'epreuve', tier: T, nq: T.nq, i: 0, bons: 0, res: [], suite: suite.slice(0, T.nq), t0: Date.now() };
    $('lg-niv').textContent = 'Épreuve ' + T.nom + ' · ' + S.classe;
    ecran('ecran-jeu'); majProgres(); montrer(genere(S.partie.suite[0]));
    clearInterval(chronoT);
    if (T.chrono) {
      $('lg-chrono').hidden = false;
      var tic = function () {
        var r = Math.max(0, T.chrono - Math.floor((Date.now() - S.partie.t0) / 1000));
        $('lg-chrono').textContent = Math.floor(r / 60) + ':' + ('0' + r % 60).slice(-2);
        $('lg-chrono').classList.toggle('est-urgent', r <= 20);
        if (r <= 0) { clearInterval(chronoT); S.partie.horsTemps = true; bilan(); }
      };
      tic(); chronoT = setInterval(tic, 500);
    } else $('lg-chrono').hidden = true;
  }
  function suivante() {
    var P = S.partie; P.i++;
    if (P.i >= P.nq) { bilan(); return; }
    majProgres();
    montrer(genere(P.mode === 'niveau' ? P.niveau : P.suite[P.i]));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  $('lg-quitter').addEventListener('click', function () { clearInterval(chronoT); S.partie = null; S.q = null; G = null; accueil(); });

  function bilan() {
    clearInterval(chronoT);
    var P = S.partie, pct = P.bons / P.nq, p = passeport(), r = fiche(p, S.classe), h = '', nouvelle = null;
    if (P.mode === 'niveau') {
      var et = pct >= 1 ? 3 : pct >= 0.8 ? 2 : pct >= SEUIL ? 1 : 0;
      r.levels[P.niveau] = Math.max(r.levels[P.niveau] || 0, et); r.pct[P.niveau] = Math.max(r.pct[P.niveau] || 0, Math.round(pct * 1000) / 1000);
      sauver(p);
      var tous = nivsClasse(S.classe).every(function (n) { return nivOK(r, n); });
      var msg = et === 3 ? 'Sans une seule chute&#8239;! Nomi te salue.' : et >= 1 ? 'Niveau réussi, bravo&#8239;! Vise les 3 étoiles.' : 'Il faut 70&nbsp;% de bonnes réponses pour réussir le niveau. Relis le coup de pouce et retente ta chance&#8239;: tu progresses à chaque essai.';
      var vis = visibles(), idx = vis.indexOf(P.niveau), suiv = idx >= 0 && idx < vis.length - 1 ? vis[idx + 1] : null;
      h += '<div class="lg-bilan lg-carte"><div class="lg-bilan__nomi">' + nomiImg(nomiN(), 110) + '</div><h2>' + niveauTitre(P.niveau) + '</h2>';
      h += '<p class="lg-etoiles" aria-label="' + et + ' étoile' + (et > 1 ? 's' : '') + ' sur 3">' + [1, 2, 3].map(function (i) { return '<span class="lg-et' + (i <= et ? ' est-on' : '') + '" style="--i:' + i + '">★</span>'; }).join('') + '</p>';
      h += '<p class="lg-score"><b>' + P.bons + '</b> bonne' + (P.bons > 1 ? 's' : '') + ' réponse' + (P.bons > 1 ? 's' : '') + ' sur ' + P.nq + '</p><p>' + msg + '</p>';
      if (tous && !medaille(r, 'bronze')) h += '<p class="lg-annonce">Tous tes niveaux de ' + S.classe + ' sont réussis&#8239;: l’<b>épreuve Bronze</b> est ouverte&#8239;!</p>';
      h += '<div class="lg-bilan__btns"><button type="button" class="lg-btn" data-rejouer="' + P.niveau + '">Rejouer</button>';
      if (suiv) h += '<button type="button" class="lg-btn lg-btn--go" data-niveau="' + suiv + '">Niveau suivant</button>';
      else if (tous && !medaille(r, 'bronze')) h += '<button type="button" class="lg-btn lg-btn--go" data-epreuve="bronze">Tenter le Bronze</button>';
      else if (!tous && filtreActif()) h += '<a class="lg-btn lg-btn--go" href="?classe=' + S.classe + '">Tous les niveaux de ' + S.classe + '</a>';   // lien de chapitre : les médailles demandent tous les niveaux de la classe
      h += '<button type="button" class="lg-btn lg-btn--ghost" data-accueil="1">Tous les niveaux</button></div></div>';
      $('ecran-bilan').innerHTML = h; ecran('ecran-bilan');
      [].forEach.call(d.querySelectorAll('.lg-et.est-on'), function (e, i) { setTimeout(function () { SON.etoile(i); }, 250 + i * 220); });
    } else {
      var T = P.tier, temps = Math.round((Date.now() - P.t0) / 1000), reussi = P.bons >= T.min && !P.horsTemps;
      var f = r.finals[T.id] || { best: 0, total: T.nq, acquis: false };
      f.best = Math.max(f.best || 0, P.bons); f.last = P.bons; f.total = T.nq;
      if (reussi && !f.acquis) { f.acquis = true; f.date = new Date().toISOString().slice(0, 10); nouvelle = T; }
      r.finals[T.id] = f; if (T.id === 'argent') r.final = f; sauver(p);
      h += '<div class="lg-bilan lg-carte"><div class="lg-bilan__med">' + medailleSVG(T, reussi) + '</div><h2>Épreuve ' + T.nom + '</h2>';
      h += '<p class="lg-score"><b>' + P.bons + '</b> sur ' + T.nq + (T.chrono ? ' · ' + (P.horsTemps ? 'temps écoulé' : temps + ' s') : '') + '</p>';
      h += '<p>' + (reussi ? 'Médaille ' + T.nom + ' décrochée en ' + S.classe + '&#8239;! Elle est rangée dans ton passeport.' : 'Il fallait ' + T.min + ' bonnes réponses' + (T.chrono ? ' en moins de ' + T.chrono / 60 + ' minutes' : '') + '. Entraîne-toi encore un peu sur les niveaux, puis retente&#8239;: tu en es capable.') + '</p>';
      h += '<div class="lg-bilan__btns"><button type="button" class="lg-btn" data-epreuve="' + T.id + '">Retenter</button><button type="button" class="lg-btn lg-btn--go" data-accueil="1">Mes médailles</button></div></div>';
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
    return '<svg class="lg-med' + (on ? ' est-on' : '') + '" viewBox="0 0 120 140" width="110" height="128" aria-hidden="true"><path d="M38 4h18l10 30H48z" fill="#ff5c7a" stroke="#1d1b3a" stroke-width="3" stroke-linejoin="round"/><path d="M82 4H64L54 34h18z" fill="#3d5af1" stroke="#1d1b3a" stroke-width="3" stroke-linejoin="round"/>' +
      '<circle cx="60" cy="84" r="44" fill="' + (on ? T.coul : '#cfc9ec') + '" stroke="#1d1b3a" stroke-width="4"/><circle cx="60" cy="84" r="33" fill="none" stroke="#1d1b3a" stroke-opacity=".35" stroke-width="3" stroke-dasharray="4 5"/>' +
      '<path d="M30 92 H90" stroke="#1d1b3a" stroke-width="3.5" stroke-linecap="round"/><path d="M38 86v12M50 88v8M60 85v14M70 88v8M82 86v12" stroke="#1d1b3a" stroke-width="2.6" stroke-linecap="round"/>' +
      '<circle cx="60" cy="70" r="9" fill="#fff8ec" stroke="#1d1b3a" stroke-width="3"/><path d="M60 79v8" stroke="#1d1b3a" stroke-width="3"/></svg>';
  }
  function feter(T) {
    var f = $('lg-fete'), conf = '';
    for (var i = 0; i < 26; i++) conf += '<span class="lg-confetti" style="--x:' + Math.round(Math.random() * 100) + ';--d:' + (Math.random() * 0.8).toFixed(2) + 's;--c:' + ['#ff5c7a', '#ffd34d', '#3fbf7f', '#3aa9dd', '#9b6cf0', '#f28b3c'][i % 6] + '"></span>';
    f.innerHTML = '<div class="lg-fete__boite">' + conf + medailleSVG(T, true) + '<p class="lg-fete__t">Médaille ' + T.nom + '&#8239;!</p><p>' + TITRE + ' · ' + S.classe + '</p><button type="button" class="lg-btn lg-btn--go" id="lg-fete-ok">Génial&#8239;!</button></div>';
    f.hidden = false; SON.fanfare();
    var b = $('lg-fete-ok'); b.focus(); b.addEventListener('click', function () { f.hidden = true; });
  }

  /* ======================= accueil ======================= */
  function accueil() {
    clearInterval(chronoT);
    d.body.className = 'lg ' + CLS_CSS[S.classe];
    $('lg-marque-classe').textContent = ' · ' + S.classe;
    $('lg-hero-scene').innerHTML = '<svg viewBox="0 0 260 150" aria-hidden="true"><path class="lg-h-corde" d="M6 108 H254"/><path class="lg-h-t" d="M26 100v16M76 100v16M126 100v16M176 100v16M226 100v16M51 104v8M101 104v8M151 104v8M201 104v8"/>' +
      '<text class="lg-h-l" x="26" y="136">0</text><text class="lg-h-l" x="126" y="136">1</text><text class="lg-h-l" x="226" y="136">2</text>' +
      '<g class="lg-h-nomi" transform="translate(151 107)"><g transform="scale(.6) translate(-60 -134)"><path class="lg-perche" d="M-58 96 Q60 108 178 96"/><circle class="lg-perche-b" cx="-58" cy="96" r="7"/><circle class="lg-perche-b" cx="178" cy="96" r="7"/>' + nomiSVG(nomiN(), true) + '</g></g></svg>';
    var cl = $('lg-classes');
    cl.innerHTML = CLASSES.map(function (c) { return '<button type="button" role="tab" class="lg-classe ' + CLS_CSS[c] + '" aria-selected="' + (c === S.classe) + '" tabindex="' + (c === S.classe ? 0 : -1) + '" data-c="' + c + '">' + c + '</button>'; }).join('');
    var r = lire(S.classe), vis = visibles(), h = '';
    if (filtreActif()) h += '<p class="lg-filtre">Les niveaux de ton chapitre. <a href="?classe=' + S.classe + '">Voir tous les niveaux de ' + S.classe + '</a></p>';
    L.PACKS.filter(function (p) { return p.classe === S.classe; }).forEach(function (p) {
      var niv = p.niv.filter(function (n) { return vis.indexOf(n) >= 0; }); if (!niv.length) return;
      h += '<section class="lg-pack lg-carte" aria-label="Chapitre ' + p.ch + '"><div class="lg-pack__tete">' + ami(p.ami, 54) + '<div><p class="lg-pack__ch">' + S.classe + ' · ' + p.ch + '</p><h2>' + p.titre + '</h2><a class="lg-pack__cours" href="' + p.url + '">Revoir le cours</a></div></div><ul class="lg-niveaux">';
      niv.forEach(function (n) {
        var et = r.levels && r.levels[n] || 0, pc = r.pct && r.pct[n];
        h += '<li><button type="button" class="lg-niveau' + (nivOK(r, n) ? ' est-ok' : '') + '" data-niveau="' + n + '"><span class="lg-niveau__n">' + n + '</span><span class="lg-niveau__t">' + L.NIVEAUX[n].t +
          (typeof pc === 'number' ? '<small>Record&#8239;: ' + Math.round(pc * 100) + '&nbsp;%</small>' : '<small>Pas encore joué</small>') + '</span><span class="lg-niveau__et" aria-label="' + et + ' étoile' + (et > 1 ? 's' : '') + ' sur 3">' +
          [1, 2, 3].map(function (i) { return '<span class="' + (i <= et ? 'est-on' : '') + '">★</span>'; }).join('') + '</span></button></li>';
      });
      h += '</ul></section>';
    });
    // épreuves
    var tous = nivsClasse(S.classe).every(function (n) { return nivOK(r, n); }), nbOk = nivsClasse(S.classe).filter(function (n) { return nivOK(r, n); }).length;
    h += '<section class="lg-epreuves lg-carte" aria-labelledby="lg-ep-t"><h2 id="lg-ep-t">Les médailles de ' + S.classe + '</h2><p class="lg-ep-aide">Réussis chaque niveau de ' + S.classe + ' (70&nbsp;% de bonnes réponses) pour ouvrir l’épreuve Bronze. Chaque médaille ouvre la suivante&#8239;; la Platine est pour les plus rapides&#8239;!</p>';
    if (!tous) h += '<p class="lg-ep-prog">' + nbOk + ' niveau' + (nbOk > 1 ? 'x' : '') + ' réussi' + (nbOk > 1 ? 's' : '') + ' sur ' + nivsClasse(S.classe).length + '.' + (filtreActif() ? ' Les médailles de ' + S.classe + ' demandent aussi les niveaux de ton autre chapitre&#8239;: <a href="?classe=' + S.classe + '">joue tous les niveaux de ' + S.classe + '</a>.' : '') + '</p>';
    h += '<ul class="lg-meds">';
    TIERS.forEach(function (T, i) {
      var acq = medaille(r, T.id), ouvert = i === 0 ? tous : medaille(r, TIERS[i - 1].id), f = r.finals && r.finals[T.id];
      h += '<li class="lg-medl' + (acq ? ' est-acquise' : '') + '">' + medailleSVG(T, acq) + '<div><b>' + T.nom + '</b><small>' + T.nq + ' questions, ' + T.min + ' bonnes' + (T.chrono ? ' en ' + T.chrono / 60 + ' min' : '') + (f ? ' · record ' + f.best + '/' + f.total : '') + '</small></div>' +
        (ouvert ? '<button type="button" class="lg-btn ' + (acq ? 'lg-btn--ghost' : 'lg-btn--go') + '" data-epreuve="' + T.id + '">' + (acq ? 'Rejouer' : 'Tenter') + '</button>' : '<span class="lg-cadenas" role="img" aria-label="Verrouillée"><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="3" fill="currentColor"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2.4"/></svg></span>') + '</li>';
    });
    h += '</ul>' + (window.SigmaProg && SigmaProg.openCode ? '<p class="lg-code"><button type="button" class="lg-btn lg-btn--ghost" data-code="1">Mon code de progression</button></p>' : '') + '</section>';   // code de progression des jeux de Pi (sigma-progression.js)
    h += '<details class="lg-carte lg-regles"><summary>Comment jouer&#8239;?</summary><ul>' +
      '<li><b>Glisse</b> ton doigt sur la droite&#8239;: Nomi s’arrête sur les graduations. Touche un endroit pour l’y poser.</li>' +
      '<li><b>Zoome</b> avec les boutons + et −, en pinçant à deux doigts ou avec la molette&#8239;: les dixièmes, puis les centièmes apparaissent. ‹ et › font glisser la droite.</li>' +
      '<li>Pour une fraction, <b>partage l’unité</b> avec le compteur «&#8239;Partage&#8239;», puis compte les parts depuis 0.</li>' +
      '<li>Au clavier&#8239;: flèches pour avancer d’une graduation, + et − pour zoomer, Entrée pour valider.</li>' +
      '<li>Ta progression reste sur cet appareil. Rien n’est envoyé sur Internet.</li></ul></details>';
    $('lg-accueil-corps').innerHTML = h;
    ecran('ecran-accueil');
  }
  $('lg-classes').addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-c]'); if (!b) return;
    S.classe = b.getAttribute('data-c'); lsSet('pi-jeux-classe', S.classe);
    S.classeDonnee = false;
    try { history.replaceState(null, '', location.pathname + '?classe=' + S.classe); } catch (er) { /* rien */ }
    accueil(); var nb = d.querySelector('.lg-classe[aria-selected="true"]'); if (nb) nb.focus();
  });
  $('lg-classes').addEventListener('keydown', function (e) {
    var i = CLASSES.indexOf(S.classe), j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : null; if (j === null) return;
    e.preventDefault(); j = (j + 4) % 4; var b = d.querySelector('.lg-classe[data-c="' + CLASSES[j] + '"]'); if (b) b.click();
  });
  $('lg-accueil-corps').addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button'); if (!b) return;
    audio();
    if (b.hasAttribute('data-niveau')) lancerNiveau(+b.getAttribute('data-niveau'));
    else if (b.hasAttribute('data-epreuve')) lancerEpreuve(b.getAttribute('data-epreuve'));
    else if (b.hasAttribute('data-code') && window.SigmaProg) SigmaProg.openCode(function () { accueil(); });
  });

  /* ======================= appareil (premier lancement) ======================= */
  function demanderAppareil(ensuite) {
    var v = $('lg-appareil');
    v.innerHTML = '<div class="lg-dialogue lg-carte">' + nomiImg(nomiN(), 70) + '<h2 id="lg-app-t">Sur quel appareil joues-tu&#8239;?</h2><p>Nomi range tes étoiles et tes médailles sur l’appareil, sans compte et sans rien envoyer.</p>' +
      '<button type="button" class="lg-app" data-m="perso"><b>Mon téléphone</b><small>Ma progression est gardée.</small></button>' +
      '<button type="button" class="lg-app" data-m="lycee"><b>Ordinateur du collège</b><small>Tout s’efface quand je ferme le navigateur.</small></button></div>';
    v.hidden = false; v.querySelector('.lg-app').focus();
    v.onclick = function (e) {
      var b = e.target.closest && e.target.closest('[data-m]'); if (!b) return;
      lsSet('sigma-appareil', b.getAttribute('data-m')); v.hidden = true; v.innerHTML = ''; if (ensuite) ensuite();
    };
  }

  /* ======================= démarrage ======================= */
  function demarrer() {
    accueil();
    var n = URLP && parseInt(URLP.get('niveau'), 10);
    if (n && visibles().indexOf(n) >= 0) lancerNiveau(n);
  }
  if (!appareil() && !window.__LG_TEST) demanderAppareil(demarrer); else demarrer();

  /* ======================= accès pour les tests automatiques (aucun effet sur le jeu) ======================= */
  function infoDe(q) {
    return { kind: q.kind, niveau: q.niveau, verif: q.verif, cible: q.cible ? q.cible.toString() : null, w: q.w ? q.w.toString() : null, p: q.p ? q.p.toString() : null,
      a: q.a ? q.a.toString() : null, b: q.b ? q.b.toString() : null, pt: q.pt || null,
      ligne: q.ligne ? { mode: q.ligne.mode, demi: !!q.ligne.demi, n: q.ligne.n || 1, choisir: !!q.ligne.choisir } : null,
      chips: q.chips ? q.chips.map(function (c) { return { ok: !!c.ok }; }) : null, fantome: q.fantome ? q.fantome.toString() : null };
  }
  window.__LG = {
    etat: function () { return { classe: S.classe, ecran: ['ecran-accueil', 'ecran-jeu', 'ecran-bilan'].filter(function (e) { return !$(e).hidden; })[0], partie: S.partie ? { mode: S.partie.mode, i: S.partie.i, nq: S.partie.nq, bons: S.partie.bons } : null, actif: S.actif, fini: S.fini, kind: S.q && S.q.kind, niveau: S.q && S.q.niveau, visibles: visibles() }; },
    vue: function () { return G ? { c: V.c, ppu: V.ppu, W: V.W, grain: grain().toString(), n: G.n, x: C.x.toString(), min: xv(0), max: xv(V.W), demi: !!G.demi, mode: G.mode } : null; },
    clientX: function (s) { var r = scene.getBoundingClientRect(); return { x: r.left + vx(L.dec(String(s)).val()), y: r.top + yCorde() }; },
    clientXq: function (n, dd) { var r = scene.getBoundingClientRect(); return { x: r.left + vx(n / dd), y: r.top + yCorde() }; },
    tirage: function (n, graine) {                 // une question du niveau n, affichée comme en jeu (pour vérifier son exactitude)
      if (graine) L.semer(graine);
      S.partie = { mode: 'test', nq: 99, i: 0, bons: 0, res: [] }; ecran('ecran-jeu');
      var q = genere(n); montrer(q); return infoDe(q);
    },
    courante: function () { return S.q ? infoDe(S.q) : null; },
    accueil: accueil
  };
}());
