/* kit.js — socle commun des jeux de π Pi à manipuler (Pitou mesure tout, Le Studio de Zélie).
   - Outils : nombres rationnels exacts (Q), écritures françaises (virgule, espaces fines des milliers, signe ×), hasard réglable (tests),
     prénoms universels (coord/PRENOMS-UNIVERSELS.md), pavé numérique tactile (virgule, π, unités), puces de choix.
   - Déroulé : accueil par classe (packs = chapitres), niveaux de 6 questions (70 % pour réussir, 1 à 3 étoiles), épreuves Bronze,
     Argent, Or et Platine (chronométrée) PAR CLASSE, rangées sous « <slug>@<classe> » dans le passeport des jeux de Pi
     (clé « sigma-passeport-v1 » ; « Mon téléphone » → localStorage, sinon sessionStorage).
   - Conventions de la salle de jeux de Pi : ?classe=6e (sinon classe mémorisée « pi-jeux-classe »), ?niveaux=1-3,5 (niveaux affichés,
     lien d'un chapitre), ?niveau=N (ouvre le niveau N).
   - Sons originaux synthétisés (Web Audio), coupables ; thème jour / nuit partagé avec Pi (« pi-theme »). Rien n'est envoyé. */
(function () {
  'use strict';
  /* ======================= nombres exacts ======================= */
  function pgcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }
  function Q(n, d) {
    if (!(this instanceof Q)) return new Q(n, d);
    if (d === undefined) d = 1;
    if (d === 0) throw new Error('dénominateur nul');
    if (!Number.isInteger(n) || !Number.isInteger(d)) throw new Error('Q : entiers attendus (' + n + ', ' + d + ')');
    if (d < 0) { n = -n; d = -d; }
    var g = pgcd(n, d); this.n = n / g; this.d = d / g; if (this.n === 0) this.n = 0;
  }
  Q.prototype.add = function (b) { b = toQ(b); return Q(this.n * b.d + b.n * this.d, this.d * b.d); };
  Q.prototype.sub = function (b) { b = toQ(b); return Q(this.n * b.d - b.n * this.d, this.d * b.d); };
  Q.prototype.mul = function (b) { b = toQ(b); return Q(this.n * b.n, this.d * b.d); };
  Q.prototype.div = function (b) { b = toQ(b); if (b.n === 0) throw new Error('division par 0'); return Q(this.n * b.d, this.d * b.n); };
  Q.prototype.cmp = function (b) { b = toQ(b); var x = this.n * b.d - b.n * this.d; return x < 0 ? -1 : x > 0 ? 1 : 0; };
  Q.prototype.eq = function (b) { b = toQ(b); return this.n === b.n && this.d === b.d; };
  Q.prototype.val = function () { return this.n / this.d; };
  Q.prototype.estEntier = function () { return this.d === 1; };
  Q.prototype.estDecimal = function () { var d = this.d; while (d % 2 === 0) d /= 2; while (d % 5 === 0) d /= 5; return d === 1; };
  Q.prototype.toString = function () { return this.d === 1 ? String(this.n) : this.n + '/' + this.d; };
  function toQ(x) {
    if (x instanceof Q) return x;
    if (typeof x === 'number') { if (Number.isInteger(x)) return Q(x, 1); return dec(String(x)); }
    if (typeof x === 'string') return dec(x);
    throw new Error('toQ');
  }
  function dec(s) {                       // « 3,07 » ou « 3.07 » → 307/100 (exact)
    s = String(s).replace(/[\s  ]/g, '').replace('−', '-').replace(',', '.');
    var neg = s[0] === '-'; if (neg) s = s.slice(1);
    var p = s.split('.'), ent = p[0] || '0', fr = p[1] || '';
    var q = Q(parseInt(ent + fr, 10), Math.pow(10, fr.length));
    return neg ? Q(-q.n, q.d) : q;
  }
  var FIN = ' ';                     // espace fine insécable (milliers, avant « : » et « ! »)
  function grouper(s) { return s.length > 3 ? s.replace(/\B(?=(\d{3})+(?!\d))/g, FIN) : s; }
  function fmt(q) {                       // écriture décimale exacte (nombre décimal attendu)
    q = toQ(q);
    if (!q.estDecimal()) throw new Error('non décimal : ' + q);
    var neg = q.n < 0, n = Math.abs(q.n), d = q.d, k = 0;
    while (Math.pow(10, k) % d !== 0) k++;
    var num = n * (Math.pow(10, k) / d), s = String(num);
    if (k > 0) { while (s.length <= k) s = '0' + s; s = grouper(s.slice(0, s.length - k)) + ',' + s.slice(s.length - k); }
    else s = grouper(s);
    return (neg ? '−' : '') + s;
  }
  function arrondi(x, k) {                // arrondi décimal de x (nombre JS) à 10^-k près → Q exact
    var p = Math.pow(10, k), v = Math.round(x * p + (x >= 0 ? 1e-9 : -1e-9));
    return Q(v, p);
  }
  function presDuMilieu(x, k) {           // vrai si x est trop près d'un cas « 5 » pour un arrondi sûr
    var p = Math.pow(10, k), f = x * p - Math.floor(x * p);
    return Math.abs(f - 0.5) < 0.02;
  }
  function frH(n, d) { return '<span class="fr"><span class="fr-n">' + n + '</span><span class="sr">/</span><span class="fr-d">' + d + '</span></span>'; }
  function m(h) { return '<span class="pj-m">' + h + '</span>'; }

  /* ======================= hasard (graine réglable) ======================= */
  var graine = (Date.now() ^ 0x5bd1e995) >>> 0;
  function hasard() { graine = (graine + 0x6D2B79F5) >>> 0; var t = graine; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  function semer(s) { graine = (s >>> 0) || 1; }
  function ri(a, b) { return a + Math.floor(hasard() * (b - a + 1)); }
  function pick(t) { return t[Math.floor(hasard() * t.length)]; }
  function melange(t) { t = t.slice(); for (var i = t.length - 1; i > 0; i--) { var j = Math.floor(hasard() * (i + 1)), x = t[i]; t[i] = t[j]; t[j] = x; } return t; }
  function tirer(t, k) { return melange(t).slice(0, k); }

  /* Prénoms universels (coord/PRENOMS-UNIVERSELS.md) : 5 groupes (continents) de 4 filles et 4 garçons. */
  var GROUPES = [
    [['Amina', 'Nia', 'Zara', 'Ayana'], ['Kofi', 'Malik', 'Tano', 'Idris']],
    [['Léa', 'Sofia', 'Emma', 'Ana'], ['Lucas', 'Hugo', 'Leo', 'Marco']],
    [['Mei', 'Yuki', 'Aiko', 'Priya'], ['Arjun', 'Kenji', 'Ravi', 'Hiro']],
    [['Luna', 'Maya', 'Isabel', 'Paloma'], ['Diego', 'Mateo', 'Santiago', 'Noah']],
    [['Leilani', 'Yasmin', 'Nour', 'Kalani'], ['Omar', 'Tane', 'Karim', 'Sami']]
  ];
  function prenoms(k) {                   // k prénoms distincts : filles et garçons alternés, continents tous différents si k ≤ 5
    var g = melange([0, 1, 2, 3, 4]), o = [], f = hasard() < 0.5 ? 0 : 1;
    for (var i = 0; i < k; i++) { var G = GROUPES[g[i % 5]]; var sexe = (i + f) % 2; var nom; do { nom = pick(G[sexe]); } while (o.indexOf(nom) >= 0); o.push(nom); }
    return o;
  }
  function prenom() { return prenoms(1)[0]; }
  var FILLES = {}; GROUPES.forEach(function (G) { G[0].forEach(function (n) { FILLES[n] = 1; }); });
  function elle(n) { return FILLES[n] ? 'elle' : 'il'; }

  /* lecture d'un nombre tapé au pavé : « 12,5 », « 6π », « π », « 10,89π » → { q: Q, pi: bool } ou null */
  function lireNb(s) {
    s = String(s || '').replace(/\s/g, '');
    if (!s) return null;
    var pi = /π$/.test(s); if (pi) s = s.slice(0, -1);
    if (pi && s === '') return { q: Q(1), pi: true };
    if (!/^\d+(,\d+)?$/.test(s)) return null;
    return { q: dec(s), pi: pi };
  }

  /* ======================= pavé numérique ======================= */
  function pave(el, o) {
    o = o || {};
    var champs = o.champs || [{ id: 'v', apres: '' }], actif = 0, val = {}, unite = null, h = '';
    champs.forEach(function (c) { val[c.id] = ''; });
    h += '<div class="pj-pave" role="group" aria-label="Pavé numérique"><div class="pj-champs">';
    champs.forEach(function (c, i) {
      h += '<span class="pj-ch">' + (c.avant ? '<span>' + c.avant + '</span>' : '') + '<button type="button" class="pj-champ' + (c.court ? ' pj-champ--court' : '') + '" data-c="' + i + '" aria-pressed="' + (i === 0) + '" aria-label="' + (c.label || 'Réponse') + '"></button>' + (c.apres ? '<span>' + c.apres + '</span>' : '') + '</span>';
    });
    h += '</div>';
    if (o.unites) h += '<div class="pj-unites" role="group" aria-label="Unité"><span>Unité&#8239;:</span>' + o.unites.map(function (u) { return '<button type="button" class="pj-unite" data-u="' + u + '" aria-pressed="false">' + u + '</button>'; }).join('') + '</div>';
    var T = ['7', '8', '9', 'x', '4', '5', '6', o.pi ? 'π' : '', '1', '2', '3', '', o.virgule === false ? '' : ',', '0', '', ''];
    h += '<div class="pj-touches">' + T.map(function (k) {
      if (k === 'x') return '<button type="button" class="pj-touche pj-touche--x" data-k="x" aria-label="Effacer">⌫</button>';
      if (!k) return '<span></span>';
      return '<button type="button" class="pj-touche' + (k === 'π' ? ' pj-touche--pi' : '') + '" data-k="' + k + '"' + (k === ',' ? ' aria-label="virgule"' : '') + '>' + k + '</button>';
    }).join('') + '</div></div>';
    el.innerHTML = h;
    var boites = el.querySelectorAll('.pj-champ');
    function maj() {
      [].forEach.call(boites, function (b, i) { b.textContent = val[champs[i].id]; b.setAttribute('aria-pressed', i === actif ? 'true' : 'false'); });
      if (o.change) o.change();
    }
    el.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('button'); if (!b || el.classList.contains('est-fige')) return;
      if (b.hasAttribute('data-c')) { actif = +b.getAttribute('data-c'); maj(); return; }
      if (b.hasAttribute('data-u')) { unite = b.getAttribute('data-u'); [].forEach.call(el.querySelectorAll('.pj-unite'), function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); if (o.change) o.change(); return; }
      var k = b.getAttribute('data-k'), c = champs[actif].id, s = val[c];
      if (k === 'x') s = s.slice(0, -1);
      else if (s.length < (champs[actif].max || 11) && !/π$/.test(s)) {
        if (k === ',') { if (s.indexOf(',') < 0) s = (s || '0') + ','; }
        else if (k === 'π') s += 'π';
        else s = (s === '0' ? '' : s) + k;
      }
      val[c] = s; if (o.son) o.son();
      if (k !== 'x' && k !== ',' && champs[actif].auto && s.length >= champs[actif].auto && actif < champs.length - 1) actif++;
      maj();
    });
    maj();
    return {
      lire: function () {
        var r = {}, ok = true;
        champs.forEach(function (c) { var x = lireNb(val[c.id]); if (!x && !c.facultatif) ok = false; r[c.id] = val[c.id]; });
        if (o.unites) { if (!unite) ok = false; r.unite = unite; }
        return ok ? r : null;
      },
      figer: function () { el.classList.add('est-fige'); },
      champ: function (i) { actif = i; maj(); }
    };
  }

  /* puces de choix (une seule réponse, ou plusieurs avec o.multi) */
  function puces(el, items, o) {
    o = o || {}; var sel = o.multi ? {} : null;
    el.innerHTML = '<div class="pj-choix' + (o.une ? ' pj-choix--1' : '') + '" role="group" aria-label="Réponses">' + items.map(function (it, i) {
      return '<button type="button" class="pj-puce" data-i="' + i + '" aria-pressed="false">' + it.h + '</button>';
    }).join('') + '</div>';
    el.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('.pj-puce'); if (!b || el.classList.contains('est-fige')) return;
      var i = +b.getAttribute('data-i');
      if (o.multi) { sel[i] = !sel[i]; b.setAttribute('aria-pressed', sel[i] ? 'true' : 'false'); }
      else { sel = i; [].forEach.call(el.querySelectorAll('.pj-puce'), function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); }
      if (o.son) o.son(); if (o.change) o.change();
    });
    return {
      lire: function () { if (o.multi) { var t = Object.keys(sel).filter(function (k) { return sel[k]; }).map(Number).sort(function (a, b) { return a - b; }); return t; } return sel === null ? null : sel; },
      figer: function (bons) {
        el.classList.add('est-fige');
        [].forEach.call(el.querySelectorAll('.pj-puce'), function (b, i) { b.disabled = true; var choisi = b.getAttribute('aria-pressed') === 'true'; if (bons.indexOf(i) >= 0) b.classList.add('est-juste'); else if (choisi) b.classList.add('est-faux'); });
      }
    };
  }

  /* glisser au doigt : appelle f(x, y, phase) en coordonnées du SVG (viewBox), phase = 'debut' | 'bouge' | 'fin' */
  function glisser(svg, f, test) {
    var actif = null;
    function pt(e) {                         // matrice de l'écran : juste même quand le dessin est réduit avec des bandes vides
      var m = svg.getScreenCTM(); if (m) { var p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; p = p.matrixTransform(m.inverse()); return { x: p.x, y: p.y }; }
      var r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal; return { x: vb.x + (e.clientX - r.left) * vb.width / r.width, y: vb.y + (e.clientY - r.top) * vb.height / r.height };
    }
    svg.addEventListener('pointerdown', function (e) {
      var p = pt(e); if (test && !test(p, e)) return;
      actif = e.pointerId; try { svg.setPointerCapture(e.pointerId); } catch (er) { /* rien */ }
      f(p.x, p.y, 'debut', e); e.preventDefault();
    });
    svg.addEventListener('pointermove', function (e) { if (e.pointerId !== actif) return; var p = pt(e); f(p.x, p.y, 'bouge', e); });
    function fin(e) { if (e.pointerId !== actif) return; actif = null; var p = pt(e); f(p.x, p.y, 'fin', e); }
    svg.addEventListener('pointerup', fin); svg.addEventListener('pointercancel', fin);
  }

  window.PJ = {
    Q: Q, toQ: toQ, dec: dec, fmt: fmt, arrondi: arrondi, presDuMilieu: presDuMilieu, frH: frH, m: m, FIN: FIN, pgcd: pgcd,
    hasard: hasard, semer: semer, ri: ri, pick: pick, melange: melange, tirer: tirer, prenoms: prenoms, prenom: prenom, elle: elle,
    lireNb: lireNb, pave: pave, puces: puces, glisser: glisser
  };

  /* ======================= le jeu ======================= */
  PJ.jeu = function (CFG) {
    var SLUG = CFG.slug, TITRE = CFG.titre, NQ = 6, SEUIL = 0.7;
    var d = document, $ = function (id) { return d.getElementById(id); };
    var CLASSES = CFG.classes, CLS_CSS = { '6e': 'pi--sixieme', '5e': 'pi--cinquieme', '4e': 'pi--quatrieme', '3e': 'pi--troisieme' };
    var TIERS = [
      { id: 'bronze', nom: 'Bronze', nq: 10, min: 8, coul: '#d98b4a' },
      { id: 'argent', nom: 'Argent', nq: 10, min: 9, coul: '#b9c3cf' },
      { id: 'or', nom: 'Or', nq: 12, min: 11, coul: '#f3c623' },
      { id: 'platine', nom: 'Platine', nq: 10, min: 9, coul: '#9fe6e0', chrono: CFG.chronoPlatine || 300 }
    ];
    var BRAVO = CFG.bravo || ['Bravo&#8239;!', 'Exact&#8239;!', 'Bien vu&#8239;!', 'Super, continue&#8239;!', 'Parfait&#8239;!'];
    var PRESQUE = ['Presque&#8239;!', 'Pas tout à fait…', 'On y est presque&#8239;!', 'Bonne idée, mais…'];

    /* ---------- stockage ---------- */
    function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* stockage indisponible */ } }
    function appareil() { var a = lsGet('sigma-appareil'); return a === 'perso' || a === 'lycee' ? a : null; }
    function store() { try { return appareil() === 'perso' ? localStorage : sessionStorage; } catch (e) { return null; } }
    function passeport() { try { var p = JSON.parse(store().getItem('sigma-passeport-v1')); return p && p.games ? p : { games: {} }; } catch (e) { return { games: {} }; } }
    function sauver(p) { try { store().setItem('sigma-passeport-v1', JSON.stringify(p)); } catch (e) { /* rien */ } }
    function cle(c) { return SLUG + '@' + (c || S.classe); }
    function fiche(p, c) { var k = cle(c), r = p.games[k]; if (!r) r = p.games[k] = { title: TITRE + ' (' + (c || S.classe) + ')', levels: {}, pct: {}, finals: {} }; r.levels = r.levels || {}; r.pct = r.pct || {}; r.finals = r.finals || {}; return r; }
    function lire(c) { return passeport().games[cle(c)] || { levels: {}, pct: {}, finals: {} }; }
    function nivOK(r, n) { var pc = r.pct && r.pct[n]; return typeof pc === 'number' && pc >= SEUIL - 1e-9; }
    function medaille(r, t) { var f = r.finals && r.finals[t]; return !!(f && f.acquis); }

    /* ---------- état, adresse ---------- */
    var S = { classe: null, partie: null, q: null, fini: false };
    function nivsClasse(c) { return CFG.packs.filter(function (p) { return p.classe === c; }).reduce(function (a, p) { return a.concat(p.niv); }, []); }
    function parse(s) {
      var o = []; String(s || '').split(',').forEach(function (p) { var r = /^\s*(\d+)\s*(?:-\s*(\d+))?\s*$/.exec(p); if (!r) return; var a = +r[1], b = r[2] ? +r[2] : a; for (var k = Math.min(a, b); k <= Math.max(a, b) && k < 100; k++) o.push(k); });
      return o;
    }
    var URLP = null; try { URLP = new URLSearchParams(location.search); } catch (e) { /* vieux navigateur */ }
    (function () {
      var cu = URLP && URLP.get('classe'), mem = lsGet('pi-jeux-classe');
      S.classe = CLASSES.indexOf(cu) >= 0 ? cu : CLASSES.indexOf(mem) >= 0 ? mem : CLASSES[0];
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

    /* ---------- sons (Web Audio, originaux) ---------- */
    var AC = window.AudioContext || window.webkitAudioContext, actx = null, sortie = null, cleSons = SLUG + '-sons', sonsOn = lsGet(cleSons) !== '0', dernierTic = 0;
    function audio() {
      if (!AC || !sonsOn) return null;
      try { if (!actx) { actx = new AC(); sortie = actx.createGain(); sortie.gain.value = 0.5; sortie.connect(actx.destination); } if (actx.state === 'suspended') actx.resume(); } catch (e) { return null; }
      return actx;
    }
    function note(f, t, dur, type, vol, f2) {
      var c = audio(); if (!c) return;
      var o = c.createOscillator(), g = c.createGain(), t0 = c.currentTime + (t || 0);
      o.type = type || 'triangle'; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(sortie); o.start(t0); o.stop(t0 + dur + 0.05);
    }
    var G = CFG.gamme || [523.25, 659.25, 783.99, 1046.5];
    var SON = {
      tic: function () { var n = Date.now(); if (n - dernierTic < 40) return; dernierTic = n; note(CFG.ticF || 1500, 0, 0.03, 'square', 0.03); },
      touche: function () { note(760, 0, 0.05, 'triangle', 0.08, 900); },
      ok: function () { G.forEach(function (f, i) { note(f, i * 0.07, 0.22, 'triangle', 0.15); }); },
      ko: function () { note(392, 0, 0.16, 'sine', 0.15, 360); note(300, 0.15, 0.28, 'sine', 0.13, 250); },
      pop: function () { note(880, 0, 0.09, 'triangle', 0.13, 1320); },
      clac: function () { note(240, 0, 0.06, 'square', 0.05, 180); note(1200, 0.02, 0.05, 'triangle', 0.05); },
      fanfare: function () {
        [[G[0] * 0.75, 0], [G[0], 0.12], [G[1], 0.24], [G[2], 0.36], [G[1], 0.52], [G[2], 0.62]].forEach(function (x) { note(x[0], x[1], 0.22, 'triangle', 0.16); });
        G.forEach(function (f) { note(f, 0.8, 0.9, 'sine', 0.08); });
      },
      etoile: function (i) { note(880 + i * 220, 0, 0.18, 'triangle', 0.13, 1200 + i * 260); }
    };
    function majSons() { var b = $('pj-sons'); b.setAttribute('aria-pressed', sonsOn ? 'true' : 'false'); b.title = sonsOn ? 'Couper les sons' : 'Activer les sons'; }
    $('pj-sons').addEventListener('click', function () { sonsOn = !sonsOn; lsSet(cleSons, sonsOn ? '1' : '0'); majSons(); if (sonsOn) SON.pop(); });
    majSons();

    /* ---------- thème jour / nuit ---------- */
    function theme() { return d.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }
    function majTheme() {
      var t = theme(), b = $('pj-theme');
      b.setAttribute('aria-pressed', t === 'dark' ? 'true' : 'false'); b.title = t === 'dark' ? 'Revenir au mode jour' : 'Passer au mode nuit';
      var mt = d.querySelector('meta[name="theme-color"]'); if (mt) mt.content = t === 'dark' ? '#16132b' : '#fff8ec';
    }
    $('pj-theme').addEventListener('click', function () { var t = theme() === 'dark' ? 'light' : 'dark'; lsSet('pi-theme', t); d.documentElement.setAttribute('data-theme', t); majTheme(); });
    majTheme();

    /* ---------- Nomi (compagnon de Pi) ---------- */
    function nomiSVG(n, acc) {               // n = 1 (6e) … 4 (3e) : Nomi grandit et garde ses accessoires ; acc = accessoire du jeu (SVG)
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
      if (acc) s += acc;
      return s + '</g>';
    }
    function nomiN() { return ['6e', '5e', '4e', '3e'].indexOf(S.classe) + 1; }
    function nomiImg(w, acc) { return '<svg class="nomi" viewBox="0 0 120 140" width="' + w + '" height="' + Math.round(w * 140 / 120) + '" aria-hidden="true" focusable="false">' + nomiSVG(nomiN(), acc === undefined ? CFG.accessoire : acc) + '</svg>'; }
    function ami(nom, w) { return '<img class="pj-ami" src="/assets/amis/' + nom + '.svg" alt="" width="' + w + '" height="' + Math.round(w * 1.08) + '">'; }

    /* ---------- questions ---------- */
    var CONT = $('pj-retour-q'), W = null;
    function genere(n) { var q = CFG.niveaux[n].g(); q.niveau = n; return q; }
    function peutValider() { var ok = false; try { ok = !S.fini && !!W && W.lire() !== null; } catch (e) { ok = false; /* manipulation en cours de construction */ } $('pj-valider').disabled = !ok; }
    function montrer(q) {
      S.q = q; S.fini = false;
      $('pj-consigne').innerHTML = (Array.isArray(q.consigne) ? q.consigne : [q.consigne]).map(function (p) { return '<p>' + p + '</p>'; }).join('');
      $('pj-aide').hidden = true; $('pj-aide-btn').setAttribute('aria-expanded', 'false'); $('pj-aide').innerHTML = '<p>' + (q.aide || '') + '</p>'; $('pj-aide-btn').hidden = !q.aide;
      CONT.hidden = true; CONT.innerHTML = '';
      ['pj-figure', 'pj-saisie'].forEach(function (id) { var e = $(id), n = e.cloneNode(false); n.className = id; e.parentNode.replaceChild(n, e); });   // zones neuves : aucun écouteur de la question précédente
      var fig = $('pj-figure'), sai = $('pj-saisie');
      $('pj-valider').hidden = false; $('pj-valider').parentNode.hidden = false;
      W = CFG.widgets[q.w];
      W.monter(q, { fig: fig, saisie: sai, change: peutValider, son: SON, audio: audio, theme: theme, ami: ami });
      fig.parentNode.classList.toggle('pj-zone--seule', !sai.innerHTML.trim());
      peutValider();
    }
    function valider(repForcee) {
      var q = S.q; if (!q || S.fini) return;
      var rep = repForcee !== undefined ? repForcee : W.lire(); if (rep === null) return;
      var res = q.verifier(rep) || { ok: false };
      S.fini = true;
      if (W.figer) W.figer(q, rep, res);
      [].forEach.call(d.querySelectorAll('#pj-saisie .pj-pave, #pj-saisie, #pj-figure'), function (e) { e.classList.add('est-fige'); });
      finQuestion(res.ok, res.ok ? (res.bravo || '') : (res.why || ''), res.ok ? '' : (q.solution || ''));
    }
    function finQuestion(ok, expli, sol) {
      var P = S.partie; P.res.push(ok); if (ok) P.bons++;
      (ok ? SON.ok : SON.ko)();
      var pack = CFG.packs.filter(function (p) { return p.niv.indexOf(S.q.niveau) >= 0; })[0];
      var titre = ok ? BRAVO[Math.floor(Math.random() * BRAVO.length)] : PRESQUE[Math.floor(Math.random() * PRESQUE.length)];
      CONT.className = 'pj-retour-q ' + (ok ? 'est-ok' : 'est-ko');
      CONT.innerHTML = '<div class="pj-rq-ami">' + ami(pack ? pack.ami : CFG.amiDefaut, 58) + '</div><div class="pj-rq-txt"><p class="pj-rq-t">' + titre + '</p>' +
        (expli ? '<p class="pj-rq-why">' + expli + '</p>' : '') + (sol ? '<p class="pj-rq-rep">' + sol + '</p>' : '') +
        (!ok ? '<p class="pj-rq-enc">Chaque erreur t’apprend quelque chose&#8239;: tu vas y arriver.</p>' : '') +
        '<button type="button" class="pj-btn pj-btn--go" id="pj-suite">' + (P.i + 1 >= P.nq ? 'Voir mon bilan' : 'Question suivante') + '</button></div>';
      CONT.hidden = false; $('pj-valider').hidden = true; $('pj-valider').parentNode.hidden = true; $('pj-aide-btn').hidden = true; $('pj-aide').hidden = true;
      majProgres();
      $('pj-suite').addEventListener('click', suivante);
      setTimeout(function () { var b = $('pj-suite'); if (b) { b.focus({ preventScroll: true }); CONT.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }, 30);
    }
    $('pj-valider').addEventListener('click', function () { audio(); valider(); });
    $('pj-aide-btn').addEventListener('click', function () { var a = $('pj-aide'), o = a.hidden; a.hidden = !o; this.setAttribute('aria-expanded', o ? 'true' : 'false'); });

    /* ---------- parties ---------- */
    function ecran(id) { ['ecran-accueil', 'ecran-jeu', 'ecran-bilan'].forEach(function (e) { $(e).hidden = e !== id; }); window.scrollTo(0, 0); }
    function majProgres() {
      var P = S.partie, h = '';
      for (var i = 0; i < P.nq; i++) h += '<span class="pj-pas' + (i < P.res.length ? (P.res[i] ? ' est-ok' : ' est-ko') : i === P.i ? ' est-cours' : '') + '"></span>';
      $('pj-progres').innerHTML = h;
    }
    function niveauTitre(n) { return 'Niveau ' + n + ' · ' + CFG.niveaux[n].t; }
    function lancerNiveau(n) {
      S.partie = { mode: 'niveau', niveau: n, nq: NQ, i: 0, bons: 0, res: [] };
      $('pj-niv').textContent = niveauTitre(n); $('pj-chrono').hidden = true;
      ecran('ecran-jeu'); majProgres(); montrer(genere(n));
      try { history.replaceState(null, '', majURL(n)); } catch (e) { /* rien */ }
    }
    function majURL(n) { var p = new URLSearchParams(location.search); p.set('classe', S.classe); if (n) p.set('niveau', n); else p.delete('niveau'); return location.pathname + '?' + p.toString(); }
    var chronoT = null;
    function lancerEpreuve(tid) {
      var T = TIERS.filter(function (t) { return t.id === tid; })[0], niv = nivsClasse(S.classe), suite = [];
      while (suite.length < T.nq) suite = suite.concat(melange(niv));
      S.partie = { mode: 'epreuve', tier: T, nq: T.nq, i: 0, bons: 0, res: [], suite: suite.slice(0, T.nq), t0: Date.now() };
      $('pj-niv').textContent = 'Épreuve ' + T.nom + ' · ' + S.classe;
      ecran('ecran-jeu'); majProgres(); montrer(genere(S.partie.suite[0]));
      clearInterval(chronoT);
      if (T.chrono) {
        $('pj-chrono').hidden = false;
        var tic = function () {
          var r = Math.max(0, T.chrono - Math.floor((Date.now() - S.partie.t0) / 1000));
          $('pj-chrono').textContent = Math.floor(r / 60) + ':' + ('0' + r % 60).slice(-2);
          $('pj-chrono').classList.toggle('est-urgent', r <= 30);
          if (r <= 0) { clearInterval(chronoT); S.partie.horsTemps = true; bilan(); }
        };
        tic(); chronoT = setInterval(tic, 500);
      } else $('pj-chrono').hidden = true;
    }
    function suivante() {
      var P = S.partie; P.i++;
      if (P.i >= P.nq) { bilan(); return; }
      majProgres(); montrer(genere(P.mode === 'epreuve' ? P.suite[P.i] : P.niveau));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    $('pj-quitter').addEventListener('click', function () { clearInterval(chronoT); S.partie = null; S.q = null; accueil(); });

    function etoilesH(et, cls) { return [1, 2, 3].map(function (i) { return '<span class="' + cls + (i <= et ? ' est-on' : '') + '" style="--i:' + i + '">★</span>'; }).join(''); }
    function bilan() {
      clearInterval(chronoT);
      var P = S.partie, pct = P.bons / P.nq, p = passeport(), r = fiche(p, S.classe), h = '', nouvelle = null;
      if (P.mode === 'niveau') {
        var et = pct >= 1 ? 3 : pct >= 0.8 ? 2 : pct >= SEUIL ? 1 : 0;
        r.levels[P.niveau] = Math.max(r.levels[P.niveau] || 0, et); r.pct[P.niveau] = Math.max(r.pct[P.niveau] || 0, Math.round(pct * 1000) / 1000);
        sauver(p);
        var tous = nivsClasse(S.classe).every(function (n) { return nivOK(r, n); });
        var msg = et === 3 ? 'Sans une seule erreur&#8239;! ' + CFG.bravoNiveau : et >= 1 ? 'Niveau réussi, bravo&#8239;! Vise les 3 étoiles.' : 'Il faut 70&nbsp;% de bonnes réponses pour réussir le niveau. Relis le coup de pouce et retente ta chance&#8239;: tu progresses à chaque essai.';
        var vis = visibles(), idx = vis.indexOf(P.niveau), suiv = idx >= 0 && idx < vis.length - 1 ? vis[idx + 1] : null;
        h += '<div class="pj-bilan pj-carte"><div class="pj-bilan__nomi">' + nomiImg(110) + '</div><h2>' + niveauTitre(P.niveau) + '</h2>';
        h += '<p class="pj-etoiles" aria-label="' + et + ' étoile' + (et > 1 ? 's' : '') + ' sur 3">' + etoilesH(et, 'pj-et') + '</p>';
        h += '<p class="pj-score"><b>' + P.bons + '</b> bonne' + (P.bons > 1 ? 's' : '') + ' réponse' + (P.bons > 1 ? 's' : '') + ' sur ' + P.nq + '</p><p>' + msg + '</p>';
        if (tous && !medaille(r, 'bronze')) h += '<p class="pj-annonce">Tous tes niveaux de ' + S.classe + ' sont réussis&#8239;: l’<b>épreuve Bronze</b> est ouverte&#8239;!</p>';
        h += '<div class="pj-bilan__btns"><button type="button" class="pj-btn" data-rejouer="' + P.niveau + '">Rejouer</button>';
        if (suiv) h += '<button type="button" class="pj-btn pj-btn--go" data-niveau="' + suiv + '">Niveau suivant</button>';
        else if (tous && !medaille(r, 'bronze')) h += '<button type="button" class="pj-btn pj-btn--go" data-epreuve="bronze">Tenter le Bronze</button>';
        else if (!tous && filtreActif()) h += '<a class="pj-btn pj-btn--go" href="?classe=' + S.classe + '">Tous les niveaux de ' + S.classe + '</a>';
        h += '<button type="button" class="pj-btn pj-btn--ghost" data-accueil="1">Tous les niveaux</button></div></div>';
        $('ecran-bilan').innerHTML = h; ecran('ecran-bilan');
        [].forEach.call(d.querySelectorAll('.pj-et.est-on'), function (e, i) { setTimeout(function () { SON.etoile(i); }, 250 + i * 220); });
      } else {
        var T = P.tier, temps = Math.round((Date.now() - P.t0) / 1000), reussi = P.bons >= T.min && !P.horsTemps;
        var f = r.finals[T.id] || { best: 0, total: T.nq, acquis: false };
        f.best = Math.max(f.best || 0, P.bons); f.last = P.bons; f.total = T.nq;
        if (reussi && !f.acquis) { f.acquis = true; f.date = new Date().toISOString().slice(0, 10); nouvelle = T; }
        r.finals[T.id] = f; if (T.id === 'argent') r.final = f; sauver(p);
        h += '<div class="pj-bilan pj-carte"><div class="pj-bilan__med">' + medailleSVG(T, reussi) + '</div><h2>Épreuve ' + T.nom + '</h2>';
        h += '<p class="pj-score"><b>' + P.bons + '</b> sur ' + T.nq + (T.chrono ? ' · ' + (P.horsTemps ? 'temps écoulé' : temps + ' s') : '') + '</p>';
        h += '<p>' + (reussi ? 'Médaille ' + T.nom + ' décrochée en ' + S.classe + '&#8239;! Elle est rangée dans ton passeport.' : 'Il fallait ' + T.min + ' bonnes réponses' + (T.chrono ? ' en moins de ' + T.chrono / 60 + ' minutes' : '') + '. Entraîne-toi encore un peu sur les niveaux, puis retente&#8239;: tu en es capable.') + '</p>';
        h += '<div class="pj-bilan__btns"><button type="button" class="pj-btn" data-epreuve="' + T.id + '">Retenter</button><button type="button" class="pj-btn pj-btn--go" data-accueil="1">Mes médailles</button></div></div>';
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
      return '<svg class="pj-med' + (on ? ' est-on' : '') + '" viewBox="0 0 120 140" width="110" height="128" aria-hidden="true"><path d="M38 4h18l10 30H48z" fill="#ff5c7a" stroke="#1d1b3a" stroke-width="3" stroke-linejoin="round"/><path d="M82 4H64L54 34h18z" fill="#3d5af1" stroke="#1d1b3a" stroke-width="3" stroke-linejoin="round"/>' +
        '<circle cx="60" cy="84" r="44" fill="' + (on ? T.coul : '#cfc9ec') + '" stroke="#1d1b3a" stroke-width="4"/><circle cx="60" cy="84" r="33" fill="none" stroke="#1d1b3a" stroke-opacity=".35" stroke-width="3" stroke-dasharray="4 5"/>' +
        CFG.motifMedaille + '</svg>';
    }
    function feter(T) {
      var f = $('pj-fete'), conf = '';
      for (var i = 0; i < 26; i++) conf += '<span class="pj-confetti" style="--x:' + Math.round(Math.random() * 100) + ';--d:' + (Math.random() * 0.8).toFixed(2) + 's;--c:' + ['#ff5c7a', '#ffd34d', '#3fbf7f', '#3aa9dd', '#9b6cf0', '#f28b3c'][i % 6] + '"></span>';
      f.innerHTML = '<div class="pj-fete__boite">' + conf + medailleSVG(T, true) + '<p class="pj-fete__t">Médaille ' + T.nom + '&#8239;!</p><p>' + TITRE + ' · ' + S.classe + '</p><button type="button" class="pj-btn pj-btn--go" id="pj-fete-ok">Génial&#8239;!</button></div>';
      f.hidden = false; SON.fanfare();
      var b = $('pj-fete-ok'); b.focus(); b.addEventListener('click', function () { f.hidden = true; });
    }

    /* ---------- accueil ---------- */
    function accueil() {
      clearInterval(chronoT);
      d.body.className = 'pj ' + (CFG.corps || '') + ' ' + CLS_CSS[S.classe];
      $('pj-marque-classe').textContent = ' · ' + S.classe;
      $('pj-hero-scene').innerHTML = CFG.hero(nomiSVG(nomiN(), CFG.accessoire));
      var cl = $('pj-classes'); cl.style.setProperty('--nc', CLASSES.length);
      cl.innerHTML = CLASSES.map(function (c) { return '<button type="button" role="tab" class="pj-classe ' + CLS_CSS[c] + '" aria-selected="' + (c === S.classe) + '" tabindex="' + (c === S.classe ? 0 : -1) + '" data-c="' + c + '">' + c + '</button>'; }).join('');
      var r = lire(S.classe), vis = visibles(), h = '';
      if (filtreActif()) h += '<p class="pj-filtre">Les niveaux de ton chapitre. <a href="?classe=' + S.classe + '">Voir tous les niveaux de ' + S.classe + '</a></p>';
      CFG.packs.filter(function (p) { return p.classe === S.classe; }).forEach(function (p) {
        var niv = p.niv.filter(function (n) { return vis.indexOf(n) >= 0; }); if (!niv.length) return;
        h += '<section class="pj-pack pj-carte" aria-label="Chapitre ' + p.ch + '"><div class="pj-pack__tete">' + ami(p.ami, 54) + '<div><p class="pj-pack__ch">' + S.classe + ' · ' + p.ch + '</p><h2>' + p.titre + '</h2><a class="pj-pack__cours" href="' + p.url + '">Revoir le cours</a></div></div><ul class="pj-niveaux">';
        niv.forEach(function (n) {
          var et = r.levels && r.levels[n] || 0, pc = r.pct && r.pct[n];
          h += '<li><button type="button" class="pj-niveau' + (nivOK(r, n) ? ' est-ok' : '') + '" data-niveau="' + n + '"><span class="pj-niveau__n">' + n + '</span><span class="pj-niveau__t">' + CFG.niveaux[n].t +
            (typeof pc === 'number' ? '<small>Record&#8239;: ' + Math.round(pc * 100) + '&nbsp;%</small>' : '<small>Pas encore joué</small>') + '</span><span class="pj-niveau__et" aria-label="' + et + ' étoile' + (et > 1 ? 's' : '') + ' sur 3">' +
            [1, 2, 3].map(function (i) { return '<span class="' + (i <= et ? 'est-on' : '') + '">★</span>'; }).join('') + '</span></button></li>';
        });
        h += '</ul></section>';
      });
      var N = nivsClasse(S.classe), tous = N.every(function (n) { return nivOK(r, n); }), nbOk = N.filter(function (n) { return nivOK(r, n); }).length;
      h += '<section class="pj-epreuves pj-carte" aria-labelledby="pj-ep-t"><h2 id="pj-ep-t">Les médailles de ' + S.classe + '</h2><p class="pj-ep-aide">Réussis chaque niveau de ' + S.classe + ' (70&nbsp;% de bonnes réponses) pour ouvrir l’épreuve Bronze. Chaque médaille ouvre la suivante&#8239;; la Platine est pour les plus rapides&#8239;!</p>';
      if (!tous) h += '<p class="pj-ep-prog">' + nbOk + ' niveau' + (nbOk > 1 ? 'x' : '') + ' réussi' + (nbOk > 1 ? 's' : '') + ' sur ' + N.length + '.' + (filtreActif() ? ' Les médailles de ' + S.classe + ' demandent aussi les niveaux des autres chapitres&#8239;: <a href="?classe=' + S.classe + '">joue tous les niveaux de ' + S.classe + '</a>.' : '') + '</p>';
      h += '<ul class="pj-meds">';
      TIERS.forEach(function (T, i) {
        var acq = medaille(r, T.id), ouvert = i === 0 ? tous : medaille(r, TIERS[i - 1].id), f = r.finals && r.finals[T.id];
        h += '<li class="pj-medl' + (acq ? ' est-acquise' : '') + '">' + medailleSVG(T, acq) + '<div><b>' + T.nom + '</b><small>' + T.nq + ' questions, ' + T.min + ' bonnes' + (T.chrono ? ' en ' + T.chrono / 60 + ' min' : '') + (f ? ' · record ' + f.best + '/' + f.total : '') + '</small></div>' +
          (ouvert ? '<button type="button" class="pj-btn ' + (acq ? 'pj-btn--ghost' : 'pj-btn--go') + '" data-epreuve="' + T.id + '">' + (acq ? 'Rejouer' : 'Tenter') + '</button>' : '<span class="pj-cadenas" role="img" aria-label="Verrouillée"><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="3" fill="currentColor"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2.4"/></svg></span>') + '</li>';
      });
      h += '</ul>' + (window.SigmaProg && SigmaProg.openCode ? '<p class="pj-code"><button type="button" class="pj-btn pj-btn--ghost" data-code="1">Mon code de progression</button></p>' : '') + '</section>';
      h += '<details class="pj-carte pj-regles"><summary>Comment jouer&#8239;?</summary><ul>' + CFG.regles + '<li>Ta progression reste sur cet appareil. Rien n’est envoyé sur Internet.</li></ul></details>';
      $('pj-accueil-corps').innerHTML = h;
      ecran('ecran-accueil');
    }
    $('pj-classes').addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-c]'); if (!b) return;
      S.classe = b.getAttribute('data-c'); lsSet('pi-jeux-classe', S.classe); S.classeDonnee = false;
      try { history.replaceState(null, '', location.pathname + '?classe=' + S.classe); } catch (er) { /* rien */ }
      accueil(); var nb = d.querySelector('.pj-classe[aria-selected="true"]'); if (nb) nb.focus();
    });
    $('pj-classes').addEventListener('keydown', function (e) {
      var i = CLASSES.indexOf(S.classe), j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : null; if (j === null) return;
      e.preventDefault(); j = (j + CLASSES.length) % CLASSES.length; var b = d.querySelector('.pj-classe[data-c="' + CLASSES[j] + '"]'); if (b) b.click();
    });
    $('pj-accueil-corps').addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('button'); if (!b) return;
      audio();
      if (b.hasAttribute('data-niveau')) lancerNiveau(+b.getAttribute('data-niveau'));
      else if (b.hasAttribute('data-epreuve')) lancerEpreuve(b.getAttribute('data-epreuve'));
      else if (b.hasAttribute('data-code') && window.SigmaProg) SigmaProg.openCode(function () { accueil(); });
    });

    /* ---------- appareil (premier lancement) ---------- */
    function demanderAppareil(ensuite) {
      var v = $('pj-appareil');
      v.innerHTML = '<div class="pj-dialogue pj-carte">' + nomiImg(70) + '<h2 id="pj-app-t">Sur quel appareil joues-tu&#8239;?</h2><p>Nomi range tes étoiles et tes médailles sur l’appareil, sans compte et sans rien envoyer.</p>' +
        '<button type="button" class="pj-app" data-m="perso"><b>Mon téléphone</b><small>Ma progression est gardée.</small></button>' +
        '<button type="button" class="pj-app" data-m="lycee"><b>Ordinateur du collège</b><small>Tout s’efface quand je ferme le navigateur.</small></button></div>';
      v.hidden = false; v.querySelector('.pj-app').focus();
      v.onclick = function (e) { var b = e.target.closest && e.target.closest('[data-m]'); if (!b) return; lsSet('sigma-appareil', b.getAttribute('data-m')); v.hidden = true; v.innerHTML = ''; if (ensuite) ensuite(); };
    }
    function demarrer() {
      accueil();
      var n = URLP && parseInt(URLP.get('niveau'), 10);
      if (n && visibles().indexOf(n) >= 0) lancerNiveau(n);
    }
    if (!appareil() && !window.__PJ_TEST) demanderAppareil(demarrer); else demarrer();

    /* ---------- accès pour les tests automatiques (aucun effet sur le jeu) ---------- */
    window.__PJ = {
      etat: function () { return { classe: S.classe, ecran: ['ecran-accueil', 'ecran-jeu', 'ecran-bilan'].filter(function (e) { return !$(e).hidden; })[0], partie: S.partie ? { mode: S.partie.mode, i: S.partie.i, nq: S.partie.nq, bons: S.partie.bons } : null, fini: S.fini, type: S.q && S.q.type, niveau: S.q && S.q.niveau, visibles: visibles(), classes: CLASSES, niveaux: nivsClasse(S.classe) }; },
      tirage: function (n, g) { if (g) semer(g); S.partie = { mode: 'test', nq: 99, i: 0, bons: 0, res: [] }; ecran('ecran-jeu'); var q = genere(n); montrer(q); return __PJ.courante(); },
      courante: function () { var q = S.q; return q ? { type: q.type, niveau: q.niveau, w: q.w, info: q.info || null } : null; },
      accepte: function (rep) { return !!(S.q.verifier(rep) || {}).ok; },
      repondre: function (rep) { valider(rep); },
      lireRep: function () { return W ? W.lire() : null; },
      classesDe: function () { return CFG.packs.map(function (p) { return { classe: p.classe, ch: p.ch, niv: p.niv }; }); },
      accueil: accueil
    };
  };
}());
