/* mx-jeu.js — Le Mixeur de Moka (π Pi) : moteur du jeu.
   - Trois sortes de questions : « saisie » (cases à remplir avec le pavé numérique ou le clavier : le tableau se remplit en direct),
     « doser » (curseurs : le bol du mixeur et le tableau se remplissent pendant que tu glisses), « choix » (réponses à toucher).
   - Conventions de la salle de jeux de Pi : ?classe=6e (sinon classe mémorisée « pi-jeux-classe »), ?niveaux=1-3,5, ?niveau=N.
     Médailles PAR CLASSE : fiche « le-mixeur@6e » du passeport des jeux (clé « sigma-passeport-v1 » ; « Mon téléphone » →
     localStorage, sinon sessionStorage). Bronze, Argent, Or, Platine (les plus rapides).
   - Sons originaux synthétisés (Web Audio), coupables (localStorage « mixeur-sons »). Thème jour / nuit de Pi (« pi-theme »).
     Rien n'est envoyé sur le réseau. */
(function () {
  'use strict';
  var M = window.MX, Q = M.Q, D = M.fmtD;
  var SLUG = 'le-mixeur', TITRE = 'Le Mixeur de Moka', NQ = 5, SEUIL = 0.7;
  var d = document, $ = function (id) { return d.getElementById(id); };
  var CLASSES = ['6e', '5e', '4e', '3e'], CLS_CSS = { '6e': 'pi--sixieme', '5e': 'pi--cinquieme', '4e': 'pi--quatrieme', '3e': 'pi--troisieme' };
  var TIERS = [
    { id: 'bronze', nom: 'Bronze', nq: 8, min: 6, coul: '#d98b4a' },
    { id: 'argent', nom: 'Argent', nq: 10, min: 9, coul: '#b9c3cf' },
    { id: 'or', nom: 'Or', nq: 12, min: 11, coul: '#f3c623' },
    { id: 'platine', nom: 'Platine', nq: 10, min: 9, coul: '#9fe6e0', chrono: 360 }
  ];
  var BRAVO = ['Bravo&#8239;!', 'Juste dosé&#8239;!', 'Moka se régale&#8239;!', 'Pile la bonne dose&#8239;!', 'Bien calculé&#8239;!', 'Super, continue&#8239;!', 'Recette réussie&#8239;!', 'Exact&#8239;!'];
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
  var AC = window.AudioContext || window.webkitAudioContext, actx = null, sortie = null, sonsOn = lsGet('mixeur-sons') !== '0', dernierToc = 0;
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
  function majSons() { var b = $('mx-sons'); b.setAttribute('aria-pressed', sonsOn ? 'true' : 'false'); b.title = sonsOn ? 'Couper les sons' : 'Activer les sons'; }
  $('mx-sons').addEventListener('click', function () { sonsOn = !sonsOn; lsSet('mixeur-sons', sonsOn ? '1' : '0'); majSons(); if (sonsOn) SON.puce(); });
  majSons();

  /* ======================= thème jour / nuit (clé de Pi) ======================= */
  function theme() { return d.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }
  function majTheme() {
    var t = theme(), b = $('mx-theme');
    b.setAttribute('aria-pressed', t === 'dark' ? 'true' : 'false'); b.title = t === 'dark' ? 'Revenir au mode jour' : 'Passer au mode nuit';
    var mt = d.querySelector('meta[name="theme-color"]'); if (mt) mt.content = t === 'dark' ? '#16132b' : '#fff8ec';
  }
  $('mx-theme').addEventListener('click', function () { var t = theme() === 'dark' ? 'light' : 'dark'; lsSet('pi-theme', t); d.documentElement.setAttribute('data-theme', t); majTheme(); });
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
  function ami(nom, w) { return '<img class="mx-ami" src="/assets/amis/' + nom + '.svg" alt="" width="' + w + '" height="' + Math.round(w * 260 / 240) + '">'; }

  /* ======================= scène : tableau, repère, bol ======================= */
  function valTxt(id) {                                    // valeur affichée d'une case (saisie) ou d'un curseur
    if (S.q.kind === 'saisie') return S.txt[id] ? S.txt[id] : '';
    var c = curseur(id); return c ? D(S.vals[id]) : '';
  }
  function curseur(id) { return (S.q.curseurs || []).filter(function (c) { return c.id === id; })[0]; }
  function champDef(id) { return (S.q.champs || []).filter(function (c) { return c.id === id; })[0]; }
  function celluleH(c) {
    if (typeof c === 'string') return { h: c, cls: 'mx-c-fixe', data: '' };
    if (c.champ) { var t = valTxt(c.champ); return { h: t ? t.replace('.', ',') : '<span class="mx-c-q">?</span>', cls: 'mx-c-champ' + (c.champ === S.champ && !S.fini ? ' est-actif' : '') + (t ? ' est-rempli' : '') + (S.fini && S.justes ? (S.justes[c.champ] ? ' est-juste' : ' est-faux') : ''), data: ' data-champ="' + c.champ + '"' }; }
    if (c.curseur) return { h: valTxt(c.curseur), cls: 'mx-c-curseur' + (S.fini && S.justes ? (S.justes[c.curseur] ? ' est-juste' : ' est-faux') : ''), data: ' data-curseur="' + c.curseur + '"' };
    if (c.cible) return { h: c.cible, cls: 'mx-c-cible', data: ' data-cible="1"' };
    if (c.live) { var v = S.vals[c.live]; return { h: v ? c.fmt(v.mul(c.x)) : '', cls: 'mx-c-live', data: ' data-live="1"' }; }
    return { h: '', cls: '', data: '' };
  }
  function dessinerTab() {
    var T = S.q.tab, box = $('mx-tab');
    if (!T) { box.hidden = true; box.innerHTML = ''; return; }
    var h = '<table class="mx-table' + (S.q.sansTete ? ' mx-table--nue' : '') + (S.q.totalCol ? ' mx-table--total' : '') + '"><tbody>';
    T.forEach(function (L, i) {
      h += '<tr>' + (S.q.sansTete ? '' : '<th scope="row">' + L.tete + '</th>');
      L.cells.forEach(function (c) { var C = celluleH(c); h += '<td class="' + C.cls + '"' + C.data + '>' + C.h + '</td>'; });
      h += '</tr>';
    });
    h += '</tbody></table>';
    box.innerHTML = h; box.hidden = false;
  }
  function el(tag, at, txt) { var e = d.createElementNS(NS, tag); for (var k in at) if (at[k] !== undefined && at[k] !== null) e.setAttribute(k, at[k]); if (txt !== undefined) e.textContent = txt; return e; }
  function dessinerGraphe() {
    var G = S.q.graph, svg = $('mx-graph');
    if (!G) { svg.setAttribute('hidden', ''); svg.innerHTML = ''; return; }
    svg.removeAttribute('hidden'); svg.innerHTML = '';
    var W = 320, H = 230, x0 = 40, y0 = 196, gw = 262, gh = 168, sx = gw / G.xmax, ypas = G.ypas || (G.ymax > 40 ? 10 : G.ymax > 20 ? 5 : 2), sy = gh / G.ymax;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    var gr = el('g', { class: 'mx-g-grille' }), s = '';
    for (var x = 0; x <= G.xmax; x++) s += 'M' + (x0 + x * sx) + ' ' + y0 + 'V' + (y0 - gh);
    for (var y = 0; y <= G.ymax; y += ypas) s += 'M' + x0 + ' ' + (y0 - y * sy) + 'H' + (x0 + gw);
    gr.appendChild(el('path', { d: s })); svg.appendChild(gr);
    svg.appendChild(el('path', { class: 'mx-g-axe', d: 'M' + x0 + ' ' + (y0 + 4) + 'V' + (y0 - gh - 10) + 'M' + (x0 - 4) + ' ' + y0 + 'H' + (x0 + gw + 10) }));
    svg.appendChild(el('path', { class: 'mx-g-fl', d: 'M' + (x0 - 4) + ' ' + (y0 - gh - 4) + 'L' + x0 + ' ' + (y0 - gh - 12) + 'L' + (x0 + 4) + ' ' + (y0 - gh - 4) + 'M' + (x0 + gw + 4) + ' ' + (y0 - 4) + 'L' + (x0 + gw + 12) + ' ' + y0 + 'L' + (x0 + gw + 4) + ' ' + (y0 + 4) }));
    var pasx = G.xmax > 12 ? 2 : 1;
    for (x = 0; x <= G.xmax; x += pasx) svg.appendChild(el('text', { x: x0 + x * sx, y: y0 + 15, class: 'mx-g-nb' }, String(x)));
    for (y = ypas; y <= G.ymax; y += ypas) svg.appendChild(el('text', { x: x0 - 6, y: y0 - y * sy + 4, class: 'mx-g-nb mx-g-nb--y' }, String(y)));
    svg.appendChild(el('text', { x: x0 + gw + 6, y: y0 + 29, class: 'mx-g-lab mx-g-lab--x' }, G.xlab));
    svg.appendChild(el('text', { x: x0 + 4, y: 12, class: 'mx-g-lab' }, G.ylab));
    if (G.lier) svg.appendChild(el('polyline', { class: 'mx-g-courbe', points: G.pts.map(function (p) { return (x0 + p[0] * sx) + ',' + (y0 - p[1] * sy); }).join(' ') }));
    G.pts.forEach(function (p) { svg.appendChild(el('circle', { class: 'mx-g-pt', cx: x0 + p[0] * sx, cy: y0 - p[1] * sy, r: 4.6, 'data-x': p[0], 'data-y': p[1] })); });
  }
  function dessinerBol() {
    var box = $('mx-bol'), cs = (S.q.curseurs || []).filter(function (c) { return c.ingr; });
    if (!cs.length) { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;
    var tot = cs.reduce(function (s, c) { return s + c.max.val(); }, 0) * 0.75, h = 0;
    var s = '<svg viewBox="0 0 160 190" aria-hidden="true"><defs><clipPath id="mx-bol-clip"><path d="M30 30 L130 30 L118 150 L42 150 Z"/></clipPath></defs>';
    s += '<g clip-path="url(#mx-bol-clip)">';
    cs.forEach(function (c, i) {
      var v = S.vals[c.id] ? S.vals[c.id].val() : 0, hh = 120 * v / tot;
      s += '<rect class="mx-couche" x="20" y="' + (150 - h - hh).toFixed(2) + '" width="120" height="' + hh.toFixed(2) + '" fill="' + COUL[i % COUL.length] + '"/>';
      h += hh;
    });
    s += '</g><path class="mx-bol-verre" d="M30 30 L130 30 L118 150 L42 150 Z"/><path class="mx-bol-anse" d="M130 50 Q156 54 150 90 Q146 112 124 118"/>';
    s += '<g class="mx-lames' + (S.mixe ? ' est-mixe' : '') + '"><path d="M64 142 L96 142 M80 132 L80 150"/></g>';
    s += '<rect class="mx-bol-socle" x="34" y="150" width="92" height="30" rx="8"/><circle class="mx-bol-bouton" cx="80" cy="165" r="6"/><path class="mx-bol-couv" d="M26 24 H134 V31 H26 Z"/></svg>';
    s += '<ul class="mx-legende">' + cs.map(function (c, i) { return '<li><span style="background:' + COUL[i % COUL.length] + '"></span>' + c.label + '</li>'; }).join('') + '</ul>';
    box.innerHTML = s;
  }
  function dessinerScene() {
    dessinerTab(); dessinerGraphe(); dessinerBol();
    var vide = !S.q.tab && !S.q.graph && !(S.q.curseurs || []).some(function (c) { return c.ingr; });
    $('mx-scene').hidden = vide; d.querySelector('.mx-jeu').classList.toggle('est-sans-scene', vide);
  }

  /* ======================= saisie : cases et pavé numérique ======================= */
  function dessinerChamps() {
    var box = $('mx-champs');
    if (S.q.kind !== 'saisie') { box.hidden = true; box.innerHTML = ''; $('mx-pave').hidden = true; return; }
    box.hidden = false; $('mx-pave').hidden = !!S.fini;
    box.innerHTML = S.q.champs.map(function (c) {
      var t = S.txt[c.id] || '', et = S.fini ? (S.justes[c.id] ? ' est-juste' : ' est-faux') : c.id === S.champ ? ' est-actif' : '';
      return '<div class="mx-ligne-champ"><span class="mx-lab" id="mx-lab-' + c.id + '">' + c.label + '</span><span class="mx-boite-champ"><button type="button" class="mx-champ' + et + '" data-id="' + c.id + '" aria-labelledby="mx-lab-' + c.id + '" aria-describedby="mx-val-' + c.id + '"' + (S.fini ? ' disabled' : '') + '><span id="mx-val-' + c.id + '">' + (t ? t.replace('.', ',') : '<span class="mx-vide">…</span>') + '</span></button>' + (c.unite ? '<span class="mx-unite">' + c.unite + '</span>' : '') + '</span></div>';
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
  $('mx-champs').addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.mx-champ'); if (b) { audio(); choisirChamp(b.getAttribute('data-id')); } });
  $('mx-tab').addEventListener('click', function (e) { var c = e.target.closest && e.target.closest('[data-champ]'); if (c && S.q && S.q.kind === 'saisie' && !S.fini) choisirChamp(c.getAttribute('data-champ')); });
  $('mx-pave').addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-k]'); if (!b) return; audio(); taper(b.getAttribute('data-k')); });
  d.addEventListener('keydown', function (e) {
    if (!S.q || $('ecran-jeu').hidden || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!$('mx-fete').hidden || !$('mx-appareil').hidden) return;
    if (S.fini) return;
    if (S.q.kind === 'saisie') {
      if (/^\d$/.test(e.key)) { e.preventDefault(); taper(e.key); }
      else if (e.key === ',' || e.key === '.') { e.preventDefault(); taper(','); }
      else if (e.key === 'Backspace') { e.preventDefault(); taper('eff'); }
      else if (e.key === 'Enter' && !(e.target && e.target.tagName === 'BUTTON' && e.target.id !== 'mx-valider' && !e.target.classList.contains('mx-champ'))) { e.preventDefault(); valider(); }
      else if (e.key === 'Tab' && S.q.champs.length > 1 && e.target && e.target.classList && e.target.classList.contains('mx-champ')) {
        var ids = S.q.champs.map(function (c) { return c.id; }), i = ids.indexOf(S.champ), j = i + (e.shiftKey ? -1 : 1);
        if (j >= 0 && j < ids.length) { e.preventDefault(); choisirChamp(ids[j]); var b = d.querySelector('.mx-champ[data-id="' + ids[j] + '"]'); if (b) b.focus(); }
      }
    }
  });

  /* ======================= doser : curseurs ======================= */
  function idx(c, v) { return Math.round(v.sub(c.min).div(c.pas).val()); }
  function dessinerCurseurs() {
    var box = $('mx-curseurs');
    if (S.q.kind !== 'doser') { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;
    box.innerHTML = S.q.curseurs.map(function (c, i) {
      var n = idx(c, c.max), v = S.vals[c.id], et = S.fini ? (S.justes[c.id] ? ' est-juste' : ' est-faux') : '';
      return '<div class="mx-curseur' + et + '" style="--c:' + (c.ingr ? COUL[i % COUL.length] : 'var(--jaune)') + '"><label class="mx-c-lab" for="mx-r-' + c.id + '">' + c.label + '</label>' +
        '<div class="mx-c-ligne"><button type="button" class="mx-pm" data-pm="-1" data-id="' + c.id + '" aria-label="' + c.label + ' : moins"' + (S.fini ? ' disabled' : '') + '>−</button>' +
        '<input type="range" id="mx-r-' + c.id + '" data-id="' + c.id + '" min="0" max="' + n + '" step="1" value="' + idx(c, v) + '" aria-valuetext="' + (c.prefixe ? c.prefixe + ' ' : '') + D(v) + (c.unite ? ' ' + c.unite : '') + '"' + (S.fini ? ' disabled' : '') + '>' +
        '<button type="button" class="mx-pm" data-pm="1" data-id="' + c.id + '" aria-label="' + c.label + ' : plus"' + (S.fini ? ' disabled' : '') + '>+</button>' +
        '<output class="mx-c-val" id="mx-o-' + c.id + '" for="mx-r-' + c.id + '">' + (c.prefixe ? c.prefixe + '&#8239;' : '') + D(v) + (c.unite ? '&nbsp;' + c.unite : '') + '</output></div></div>';
    }).join('');
  }
  function regler(id, i) {
    var c = curseur(id), n = idx(c, c.max); i = Math.max(0, Math.min(n, i));
    var v = c.min.add(c.pas.mul(i)); if (S.vals[id] && S.vals[id].eq(v)) return;
    S.vals[id] = v; SON.goutte(i / n);
    var o = $('mx-o-' + id); if (o) o.innerHTML = (c.prefixe ? c.prefixe + '&#8239;' : '') + D(v) + (c.unite ? '&nbsp;' + c.unite : '');
    var r = $('mx-r-' + id); if (r) { if (+r.value !== i) r.value = i; r.setAttribute('aria-valuetext', (c.prefixe ? c.prefixe + ' ' : '') + D(v) + (c.unite ? ' ' + c.unite : '')); }
    dessinerTab(); dessinerBol();
  }
  $('mx-curseurs').addEventListener('input', function (e) { if (e.target.type === 'range' && !S.fini) { audio(); regler(e.target.getAttribute('data-id'), +e.target.value); } });
  $('mx-curseurs').addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-pm]'); if (!b || S.fini) return; audio();
    var id = b.getAttribute('data-id'), c = curseur(id); regler(id, idx(c, S.vals[id]) + (+b.getAttribute('data-pm')));
  });

  /* ======================= questions ======================= */
  var CONT = $('mx-retour-q');
  function genere(n) { var q = M.NIVEAUX[n].g(); q.niveau = n; return q; }
  function lireRep(q, brut) {                              // réponses de l'élève (rationnels exacts, ou null)
    var r = {};
    if (q.kind === 'saisie') q.champs.forEach(function (c) { var t = brut ? brut[c.id] : S.txt[c.id]; r[c.id] = t === undefined || t === null || t === '' ? null : M.dec(String(t)); });
    if (q.kind === 'doser') q.curseurs.forEach(function (c) { var v = brut ? brut[c.id] : S.vals[c.id]; r[c.id] = v === undefined || v === null ? null : M.toQ(typeof v === 'string' ? M.dec(v) : v); });
    return r;
  }
  function justes(q, r) {
    var j = {};
    (q.champs || q.curseurs || []).forEach(function (c) {
      var v = r[c.id], ok = !!(v && v.eq(c.sol));
      if (ok && q.kind === 'doser') { var i = v.sub(c.min).div(c.pas); ok = i.estEntier() && v.cmp(c.min) >= 0 && v.cmp(c.max) <= 0; }
      j[c.id] = ok;
    });
    return j;
  }
  function estJuste(q, r) { var j = justes(q, r); return Object.keys(j).every(function (k) { return j[k]; }); }
  function montrer(q) {
    S.q = q; S.fini = false; S.justes = null; S.txt = {}; S.vals = {}; S.mixe = false;
    S.champ = q.kind === 'saisie' ? q.champs[0].id : null;
    (q.curseurs || []).forEach(function (c) { S.vals[c.id] = c.depart; });
    $('mx-consigne').innerHTML = (q.intro ? '<p class="mx-intro">' + q.intro + '</p>' : '') + '<p class="mx-math-p" id="mx-math">' + q.math + '</p>';
    $('mx-aide').hidden = true; $('mx-aide-btn').setAttribute('aria-expanded', 'false'); $('mx-aide').innerHTML = '<p>' + (q.aide || '') + '</p>';
    CONT.hidden = true; CONT.innerHTML = '';
    var choix = q.kind === 'choix';
    $('mx-choix').innerHTML = ''; $('mx-choix').hidden = !choix;
    if (choix) q.chips.forEach(function (c, i) {
      var b = d.createElement('button'); b.type = 'button'; b.className = 'mx-puce'; b.innerHTML = c.h; b.setAttribute('data-i', i);
      b.addEventListener('click', function () { repondrePuce(i); }); $('mx-choix').appendChild(b);
    });
    $('mx-valider').hidden = choix; $('mx-aide-btn').hidden = !q.aide; $('mx-actions').hidden = false;
    dessinerScene(); dessinerChamps(); dessinerCurseurs();
  }
  function bonneRep(q) {
    if (q.kind === 'saisie') return q.champs.map(function (c) { return c.label + '&#8239;: <b>' + D(c.sol) + (c.unite ? '&nbsp;' + c.unite : '') + '</b>'; }).join('<br>');
    return q.curseurs.map(function (c) { return c.label + '&#8239;: <b>' + (c.prefixe ? c.prefixe + '&#8239;' : '') + D(c.sol) + (c.unite ? '&nbsp;' + c.unite : '') + '</b>'; }).join('<br>');
  }
  function valider() {
    var q = S.q; if (!q || S.fini || q.kind === 'choix') return;
    var r = lireRep(q);
    if (q.kind === 'saisie') {
      var vide = q.champs.filter(function (c) { return !S.txt[c.id]; })[0];
      if (vide) { choisirChamp(vide.id); $('mx-annonce').textContent = 'Remplis la case « ' + vide.label.replace(/<[^>]+>/g, '').replace(/&[^;]+;/g, ' ') + ' ».'; var b = d.querySelector('.mx-champ[data-id="' + vide.id + '"]'); if (b) { b.classList.add('est-secoue'); setTimeout(function () { b.classList.remove('est-secoue'); }, 500); } return; }
    }
    S.justes = justes(q, r); var ok = estJuste(q, r);
    S.fini = true; if (ok && (q.curseurs || []).some(function (c) { return c.ingr; })) S.mixe = true;
    dessinerScene(); dessinerChamps(); dessinerCurseurs();
    finQuestion(ok, ok ? (q.bravo || '') : (q.diag ? q.diag(r) : ''), ok ? '' : bonneRep(q));
  }
  function repondrePuce(i) {
    var q = S.q; if (!q || S.fini) return;
    audio(); S.fini = true;
    var c = q.chips[i], bs = $('mx-choix').querySelectorAll('.mx-puce');
    [].forEach.call(bs, function (b, j) { b.disabled = true; if (q.chips[j].ok) b.classList.add('est-juste'); if (j === i && !c.ok) b.classList.add('est-faux'); });
    finQuestion(c.ok, c.ok ? (q.bravo || '') : (c.why || q.bravo || ''), c.ok ? '' : 'La bonne réponse est en vert.');
  }
  function finQuestion(ok, expli, rep) {
    var P = S.partie; P.res.push(ok); if (ok) P.bons++;
    (ok ? SON.ok : SON.ko)();
    var pack = M.PACKS.filter(function (p) { return p.niv.indexOf(S.q.niveau) >= 0; })[0];
    var titre = ok ? BRAVO[Math.floor(Math.random() * BRAVO.length)] : PRESQUE[Math.floor(Math.random() * PRESQUE.length)];
    CONT.className = 'mx-retour-q ' + (ok ? 'est-ok' : 'est-ko');
    CONT.innerHTML = '<div class="mx-rq-ami">' + ami(pack ? pack.ami : 'moka', 56) + '</div><div class="mx-rq-txt"><p class="mx-rq-t">' + titre + '</p>' +
      (expli ? '<p>' + expli + '</p>' : '') + (rep ? '<p class="mx-rq-rep">' + rep + '</p>' : '') +
      (!ok ? '<p class="mx-rq-enc">Chaque erreur t’apprend quelque chose&#8239;: tu vas y arriver.</p>' : '') +
      '<button type="button" class="mx-btn mx-btn--go" id="mx-suite">' + (P.i + 1 >= P.nq ? 'Voir mon bilan' : 'Question suivante') + '</button></div>';
    CONT.hidden = false; $('mx-valider').hidden = true; $('mx-aide-btn').hidden = true; $('mx-aide').hidden = true; $('mx-actions').hidden = true;
    majProgres();
    $('mx-suite').addEventListener('click', suivante);
    setTimeout(function () { var b = $('mx-suite'); if (b) { b.focus({ preventScroll: true }); CONT.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }, 30);
  }
  $('mx-valider').addEventListener('click', function () { audio(); valider(); });
  $('mx-aide-btn').addEventListener('click', function () { var a = $('mx-aide'), o = a.hidden; a.hidden = !o; this.setAttribute('aria-expanded', o ? 'true' : 'false'); });

  /* ======================= parties : niveaux et épreuves ======================= */
  function ecran(id) { ['ecran-accueil', 'ecran-jeu', 'ecran-bilan'].forEach(function (e) { $(e).hidden = e !== id; }); window.scrollTo(0, 0); }
  function majProgres() {
    var P = S.partie, h = '';
    for (var i = 0; i < P.nq; i++) h += '<span class="mx-pas' + (i < P.res.length ? (P.res[i] ? ' est-ok' : ' est-ko') : i === P.i ? ' est-cours' : '') + '"></span>';
    $('mx-progres').innerHTML = h;
  }
  function niveauTitre(n) { return 'Niveau ' + n + ' · ' + M.NIVEAUX[n].t; }
  function lancerNiveau(n) {
    S.partie = { mode: 'niveau', niveau: n, nq: NQ, i: 0, bons: 0, res: [] };
    $('mx-niv').innerHTML = niveauTitre(n); $('mx-chrono').hidden = true;
    ecran('ecran-jeu'); majProgres(); montrer(genere(n));
    try { history.replaceState(null, '', majURL(n)); } catch (e) { /* rien */ }
  }
  function majURL(n) { var p = new URLSearchParams(location.search); p.set('classe', S.classe); if (n) p.set('niveau', n); else p.delete('niveau'); return location.pathname + '?' + p.toString(); }
  var chronoT = null;
  function lancerEpreuve(tid) {
    var T = TIERS.filter(function (t) { return t.id === tid; })[0], niv = nivsClasse(S.classe), suite = [];
    while (suite.length < T.nq) suite = suite.concat(M.melange(niv));
    S.partie = { mode: 'epreuve', tier: T, nq: T.nq, i: 0, bons: 0, res: [], suite: suite.slice(0, T.nq), t0: Date.now() };
    $('mx-niv').textContent = 'Épreuve ' + T.nom + ' · ' + S.classe;
    ecran('ecran-jeu'); majProgres(); montrer(genere(S.partie.suite[0]));
    clearInterval(chronoT);
    if (T.chrono) {
      $('mx-chrono').hidden = false;
      var tic = function () {
        var r = Math.max(0, T.chrono - Math.floor((Date.now() - S.partie.t0) / 1000));
        $('mx-chrono').textContent = Math.floor(r / 60) + ':' + ('0' + r % 60).slice(-2);
        $('mx-chrono').classList.toggle('est-urgent', r <= 30);
        if (r <= 0) { clearInterval(chronoT); S.partie.horsTemps = true; bilan(); }
      };
      tic(); chronoT = setInterval(tic, 500);
    } else $('mx-chrono').hidden = true;
  }
  function suivante() {
    var P = S.partie; P.i++;
    if (P.i >= P.nq) { bilan(); return; }
    majProgres(); montrer(genere(P.mode === 'niveau' ? P.niveau : P.suite[P.i]));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  $('mx-quitter').addEventListener('click', function () { clearInterval(chronoT); S.partie = null; S.q = null; accueil(); });

  function etoiles(et, cls) { return [1, 2, 3].map(function (i) { return '<span class="' + cls + (i <= et ? ' est-on' : '') + '" style="--i:' + i + '">★</span>'; }).join(''); }
  function bilan() {
    clearInterval(chronoT);
    var P = S.partie, pct = P.bons / P.nq, p = passeport(), r = fiche(p, S.classe), h = '', nouvelle = null;
    if (P.mode === 'niveau') {
      var et = pct >= 1 ? 3 : pct >= 0.8 ? 2 : pct >= SEUIL ? 1 : 0;
      r.levels[P.niveau] = Math.max(r.levels[P.niveau] || 0, et); r.pct[P.niveau] = Math.max(r.pct[P.niveau] || 0, Math.round(pct * 1000) / 1000);
      sauver(p);
      var tous = nivsClasse(S.classe).every(function (n) { return nivOK(r, n); });
      var msg = et === 3 ? 'Sans une seule erreur&#8239;! Moka est épatée.' : et >= 1 ? 'Niveau réussi, bravo&#8239;! Vise les 3 étoiles.' : 'Il faut 70&nbsp;% de bonnes réponses pour réussir le niveau (4 sur 5). Relis le coup de pouce et retente ta chance&#8239;: tu progresses à chaque essai.';
      var vis = visibles(), ix = vis.indexOf(P.niveau), suiv = ix >= 0 && ix < vis.length - 1 ? vis[ix + 1] : null;
      h += '<div class="mx-bilan mx-carte"><div class="mx-bilan__nomi">' + nomiImg(nomiN(), 104) + '</div><h2>' + niveauTitre(P.niveau) + '</h2>';
      h += '<p class="mx-etoiles" aria-label="' + et + ' étoile' + (et > 1 ? 's' : '') + ' sur 3">' + etoiles(et, 'mx-et') + '</p>';
      h += '<p class="mx-score"><b>' + P.bons + '</b> bonne' + (P.bons > 1 ? 's' : '') + ' réponse' + (P.bons > 1 ? 's' : '') + ' sur ' + P.nq + '</p><p>' + msg + '</p>';
      if (tous && !medaille(r, 'bronze')) h += '<p class="mx-annonce">Tous tes niveaux de ' + S.classe + ' sont réussis&#8239;: l’<b>épreuve Bronze</b> est ouverte&#8239;!</p>';
      h += '<div class="mx-bilan__btns"><button type="button" class="mx-btn" data-rejouer="' + P.niveau + '">Rejouer</button>';
      if (suiv) h += '<button type="button" class="mx-btn mx-btn--go" data-niveau="' + suiv + '">Niveau suivant</button>';
      else if (tous && !medaille(r, 'bronze')) h += '<button type="button" class="mx-btn mx-btn--go" data-epreuve="bronze">Tenter le Bronze</button>';
      else if (!tous && filtreActif()) h += '<a class="mx-btn mx-btn--go" href="?classe=' + S.classe + '">Tous les niveaux de ' + S.classe + '</a>';   // lien de chapitre : les médailles demandent tous les niveaux de la classe
      h += '<button type="button" class="mx-btn mx-btn--ghost" data-accueil="1">Tous les niveaux</button></div></div>';
      $('ecran-bilan').innerHTML = h; ecran('ecran-bilan');
      [].forEach.call(d.querySelectorAll('.mx-et.est-on'), function (e, i) { setTimeout(function () { SON.etoile(i); }, 250 + i * 220); });
    } else {
      var T = P.tier, temps = Math.round((Date.now() - P.t0) / 1000), reussi = P.bons >= T.min && !P.horsTemps;
      var f = r.finals[T.id] || { best: 0, total: T.nq, acquis: false };
      f.best = Math.max(f.best || 0, P.bons); f.last = P.bons; f.total = T.nq;
      if (reussi && !f.acquis) { f.acquis = true; f.date = new Date().toISOString().slice(0, 10); nouvelle = T; }
      r.finals[T.id] = f; if (T.id === 'argent') r.final = f; sauver(p);
      h += '<div class="mx-bilan mx-carte"><div class="mx-bilan__med">' + medailleSVG(T, reussi) + '</div><h2>Épreuve ' + T.nom + '</h2>';
      h += '<p class="mx-score"><b>' + P.bons + '</b> sur ' + T.nq + (T.chrono ? ' · ' + (P.horsTemps ? 'temps écoulé' : temps + ' s') : '') + '</p>';
      h += '<p>' + (reussi ? 'Médaille ' + T.nom + ' décrochée en ' + S.classe + '&#8239;! Elle est rangée dans ton passeport.' : 'Il fallait ' + T.min + ' bonnes réponses' + (T.chrono ? ' en moins de ' + T.chrono / 60 + ' minutes' : '') + '. Entraîne-toi encore un peu sur les niveaux, puis retente&#8239;: tu en es capable.') + '</p>';
      h += '<div class="mx-bilan__btns"><button type="button" class="mx-btn" data-epreuve="' + T.id + '">Retenter</button><button type="button" class="mx-btn mx-btn--go" data-accueil="1">Mes médailles</button></div></div>';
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
    return '<svg class="mx-med' + (on ? ' est-on' : '') + '" viewBox="0 0 120 140" width="110" height="128" aria-hidden="true"><path d="M38 4h18l10 30H48z" fill="#ff8fa5" stroke="#1d1b3a" stroke-width="3" stroke-linejoin="round"/><path d="M82 4H64L54 34h18z" fill="#3aa9dd" stroke="#1d1b3a" stroke-width="3" stroke-linejoin="round"/>' +
      '<circle cx="60" cy="84" r="44" fill="' + (on ? T.coul : '#cfc9ec') + '" stroke="#1d1b3a" stroke-width="4"/>' +
      '<path d="M42 66 H78 L74 104 H46 Z" fill="#fff8ec" fill-opacity=".75" stroke="#1d1b3a" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<path d="M44.5 88 H75.5 L74 104 H46 Z" fill="#ff8fa5" stroke="none"/><path d="M43.4 78 H76.6 L75.5 88 H44.5 Z" fill="#ffd34d" stroke="none"/>' +
      '<path d="M42 66 H78 L74 104 H46 Z" fill="none" stroke="#1d1b3a" stroke-width="3.2" stroke-linejoin="round"/><rect x="44" y="104" width="32" height="10" rx="3" fill="#1d1b3a"/></svg>';
  }
  function feter(T) {
    var f = $('mx-fete'), conf = '';
    for (var i = 0; i < 26; i++) conf += '<span class="mx-confetti" style="--x:' + Math.round(Math.random() * 100) + ';--d:' + (Math.random() * 0.8).toFixed(2) + 's;--c:' + ['#ff5c7a', '#ffd34d', '#3fbf7f', '#3aa9dd', '#9b6cf0', '#f28b3c'][i % 6] + '"></span>';
    f.innerHTML = '<div class="mx-fete__boite">' + conf + medailleSVG(T, true) + '<p class="mx-fete__t">Médaille ' + T.nom + '&#8239;!</p><p>' + TITRE + ' · ' + S.classe + '</p><button type="button" class="mx-btn mx-btn--go" id="mx-fete-ok">Génial&#8239;!</button></div>';
    f.hidden = false; SON.fanfare();
    var b = $('mx-fete-ok'); b.focus(); b.addEventListener('click', function () { f.hidden = true; });
  }

  /* ======================= accueil ======================= */
  function heroSVG() {
    var s = '<svg viewBox="0 0 300 170" aria-hidden="true">';
    s += '<rect x="150" y="26" width="140" height="92" rx="12" class="mx-h-carte"/>';
    s += '<path d="M150 56 H290 M150 87 H290 M196 26 V118 M243 26 V118" class="mx-h-traits"/>';
    s += '<text x="219" y="47" class="mx-h-t">2</text><text x="266" y="47" class="mx-h-t">6</text><text x="219" y="78" class="mx-h-t">150</text><text x="266" y="78" class="mx-h-t mx-h-t--ok">450</text><text x="219" y="109" class="mx-h-t">1</text><text x="266" y="109" class="mx-h-t mx-h-t--ok">3</text>';
    s += '<circle cx="173" cy="41" r="7" fill="#8fd3ff" class="mx-h-pt"/><circle cx="173" cy="72" r="7" fill="#ffd34d" class="mx-h-pt"/><circle cx="173" cy="103" r="7" fill="#ff8fa5" class="mx-h-pt"/>';
    s += '<g transform="translate(18 14)"><path d="M14 18 L106 18 L95 118 L25 118 Z" class="mx-h-verre"/>';
    s += '<path d="M21 78 L99 78 L95 118 L25 118 Z" fill="#ff8fa5"/><path d="M18 52 L102 52 L99 78 L21 78 Z" fill="#ffd34d"/><path d="M14 18 L106 18 L95 118 L25 118 Z" class="mx-h-bord"/>';
    s += '<path d="M106 34 Q130 38 125 70 Q121 90 101 96" class="mx-h-bord" fill="none"/><rect x="18" y="118" width="84" height="26" rx="8" class="mx-h-socle"/><path d="M8 10 H112 V19 H8 Z" class="mx-h-socle"/></g>';
    s += '<g class="mx-h-nomi" transform="translate(132 164) scale(.34) translate(-60 -136)">' + nomiSVG(nomiN()) + '</g></svg>';
    return s;
  }
  function accueil() {
    clearInterval(chronoT);
    d.body.className = 'mx ' + CLS_CSS[S.classe];
    $('mx-marque-classe').textContent = ' · ' + S.classe;
    $('mx-hero-scene').innerHTML = heroSVG();
    var dispo = CLASSES.filter(function (c) { return nivsClasse(c).length; });
    $('mx-classes').style.gridTemplateColumns = 'repeat(' + dispo.length + ', 1fr)';
    $('mx-classes').innerHTML = dispo.map(function (c) { return '<button type="button" role="tab" class="mx-classe ' + CLS_CSS[c] + '" aria-selected="' + (c === S.classe) + '" tabindex="' + (c === S.classe ? 0 : -1) + '" data-c="' + c + '">' + c + '</button>'; }).join('');
    var r = lire(S.classe), vis = visibles(), h = '';
    if (filtreActif()) h += '<p class="mx-filtre">Les niveaux de ton chapitre. Les médailles portent sur tous les niveaux de ' + S.classe + '&#8239;: <a href="?classe=' + S.classe + '">voir tous les niveaux de ta classe</a></p>';
    M.PACKS.filter(function (p) { return p.classe === S.classe; }).forEach(function (p) {
      var niv = p.niv.filter(function (n) { return vis.indexOf(n) >= 0; }); if (!niv.length) return;
      h += '<section class="mx-pack mx-carte" aria-label="Chapitre ' + p.ch + '"><div class="mx-pack__tete">' + ami(p.ami, 52) + '<div><p class="mx-pack__ch">' + S.classe + ' · ' + p.ch + '</p><h2>' + p.titre + '</h2><a class="mx-pack__cours" href="' + p.url + '">Revoir le cours</a></div></div><ul class="mx-niveaux">';
      niv.forEach(function (n) {
        var et = r.levels && r.levels[n] || 0, pc = r.pct && r.pct[n];
        h += '<li><button type="button" class="mx-niveau' + (nivOK(r, n) ? ' est-ok' : '') + '" data-niveau="' + n + '"><span class="mx-niveau__n">' + n + '</span><span class="mx-niveau__t">' + M.NIVEAUX[n].t +
          (typeof pc === 'number' ? '<small>Record&#8239;: ' + Math.round(pc * 100) + '&nbsp;%</small>' : '<small>Pas encore joué</small>') + '</span><span class="mx-niveau__et" aria-label="' + et + ' étoile' + (et > 1 ? 's' : '') + ' sur 3">' + etoiles(et, '') + '</span></button></li>';
      });
      h += '</ul></section>';
    });
    var tous = nivsClasse(S.classe).every(function (n) { return nivOK(r, n); }), nbOk = nivsClasse(S.classe).filter(function (n) { return nivOK(r, n); }).length;
    h += '<section class="mx-epreuves mx-carte" aria-labelledby="mx-ep-t"><h2 id="mx-ep-t">Les médailles de ' + S.classe + '</h2><p class="mx-ep-aide">Réussis chaque niveau de ' + S.classe + ' (4 bonnes réponses sur 5) pour ouvrir l’épreuve Bronze. Chaque médaille ouvre la suivante&#8239;; la Platine est pour les plus rapides&#8239;!</p>';
    if (!tous) h += '<p class="mx-ep-prog">' + nbOk + ' niveau' + (nbOk > 1 ? 'x' : '') + ' réussi' + (nbOk > 1 ? 's' : '') + ' sur ' + nivsClasse(S.classe).length + '.' + (filtreActif() ? ' Les médailles de ' + S.classe + ' demandent aussi les niveaux de tes autres chapitres&#8239;: <a href="?classe=' + S.classe + '">joue tous les niveaux de ' + S.classe + '</a>.' : '') + '</p>';
    h += '<ul class="mx-meds">';
    TIERS.forEach(function (T, i) {
      var acq = medaille(r, T.id), ouvert = i === 0 ? tous : medaille(r, TIERS[i - 1].id), f = r.finals && r.finals[T.id];
      h += '<li class="mx-medl' + (acq ? ' est-acquise' : '') + '">' + medailleSVG(T, acq) + '<div><b>' + T.nom + '</b><small>' + T.nq + ' questions, ' + T.min + ' bonnes' + (T.chrono ? ' en ' + T.chrono / 60 + ' min' : '') + (f ? ' · record ' + f.best + '/' + f.total : '') + '</small></div>' +
        (ouvert ? '<button type="button" class="mx-btn ' + (acq ? 'mx-btn--ghost' : 'mx-btn--go') + '" data-epreuve="' + T.id + '">' + (acq ? 'Rejouer' : 'Tenter') + '</button>' : '<span class="mx-cadenas" role="img" aria-label="Verrouillée"><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="3" fill="currentColor"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2.4"/></svg></span>') + '</li>';
    });
    h += '</ul>' + (window.SigmaProg && SigmaProg.openCode ? '<p class="mx-code"><button type="button" class="mx-btn mx-btn--ghost" data-code="1">Mon code de progression</button></p>' : '') + '</section>';   // code de progression des jeux de Pi (sigma-progression.js)
    h += '<details class="mx-carte mx-regles"><summary>Comment jouer&#8239;?</summary><ul>' +
      '<li><b>Cases à remplir</b>&#8239;: touche une case, puis tape ta réponse sur le pavé (ou au clavier). Le tableau se remplit en même temps.</li>' +
      '<li><b>Curseurs</b>&#8239;: glisse-les du bout du doigt, ou utilise − et + pour régler finement. Le bol du mixeur et le tableau se remplissent.</li>' +
      '<li><b>Réponses à choisir</b>&#8239;: touche la bonne. Chaque erreur est expliquée, avec la méthode du cours.</li>' +
      '<li>Ta progression reste sur cet appareil. Rien n’est envoyé sur Internet.</li></ul></details>';
    $('mx-accueil-corps').innerHTML = h;
    ecran('ecran-accueil');
  }
  $('mx-classes').addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-c]'); if (!b) return;
    S.classe = b.getAttribute('data-c'); lsSet('pi-jeux-classe', S.classe); S.classeDonnee = false;
    try { history.replaceState(null, '', location.pathname + '?classe=' + S.classe); } catch (er) { /* rien */ }
    accueil(); var nb = d.querySelector('.mx-classe[aria-selected="true"]'); if (nb) nb.focus();
  });
  $('mx-classes').addEventListener('keydown', function (e) {
    var dispo = CLASSES.filter(function (c) { return nivsClasse(c).length; }), i = dispo.indexOf(S.classe), j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : null; if (j === null) return;
    e.preventDefault(); j = (j + dispo.length) % dispo.length; var b = d.querySelector('.mx-classe[data-c="' + dispo[j] + '"]'); if (b) b.click();
  });
  $('mx-accueil-corps').addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button'); if (!b) return;
    audio();
    if (b.hasAttribute('data-niveau')) lancerNiveau(+b.getAttribute('data-niveau'));
    else if (b.hasAttribute('data-epreuve')) lancerEpreuve(b.getAttribute('data-epreuve'));
    else if (b.hasAttribute('data-code') && window.SigmaProg) SigmaProg.openCode(function () { accueil(); });
  });

  /* ======================= appareil (premier lancement) ======================= */
  function demanderAppareil(ensuite) {
    var v = $('mx-appareil');
    v.innerHTML = '<div class="mx-dialogue mx-carte">' + nomiImg(nomiN(), 70) + '<h2 id="mx-app-t">Sur quel appareil joues-tu&#8239;?</h2><p>Nomi range tes étoiles et tes médailles sur l’appareil, sans compte et sans rien envoyer.</p>' +
      '<button type="button" class="mx-app" data-m="perso"><b>Mon téléphone</b><small>Ma progression est gardée.</small></button>' +
      '<button type="button" class="mx-app" data-m="lycee"><b>Ordinateur du collège</b><small>Tout s’efface quand je ferme le navigateur.</small></button></div>';
    v.hidden = false; v.querySelector('.mx-app').focus();
    v.onclick = function (e) { var b = e.target.closest && e.target.closest('[data-m]'); if (!b) return; lsSet('sigma-appareil', b.getAttribute('data-m')); v.hidden = true; v.innerHTML = ''; if (ensuite) ensuite(); };
  }

  /* ======================= démarrage ======================= */
  function demarrer() { accueil(); var n = URLP && parseInt(URLP.get('niveau'), 10); if (n && visibles().indexOf(n) >= 0) lancerNiveau(n); }
  if (!appareil() && !window.__MX_TEST) demanderAppareil(demarrer); else demarrer();

  /* ======================= accès pour les tests automatiques (aucun effet sur le jeu) ======================= */
  function infoDe(q) {
    return { kind: q.kind, niveau: q.niveau, champs: q.champs ? q.champs.map(function (c) { return c.id; }) : null,
      curseurs: q.curseurs ? q.curseurs.map(function (c) { return { id: c.id, min: D(c.min), max: D(c.max), pas: D(c.pas), depart: D(c.depart) }; }) : null,
      chips: q.chips ? q.chips.map(function (c) { return { ok: !!c.ok, h: c.h }; }) : null };
  }
  window.__MX = {
    etat: function () { return { classe: S.classe, ecran: ['ecran-accueil', 'ecran-jeu', 'ecran-bilan'].filter(function (e) { return !$(e).hidden; })[0], partie: S.partie ? { mode: S.partie.mode, i: S.partie.i, nq: S.partie.nq, bons: S.partie.bons } : null, fini: S.fini, kind: S.q && S.q.kind, niveau: S.q && S.q.niveau, visibles: visibles(), champ: S.champ, txt: JSON.parse(JSON.stringify(S.txt)), vals: Object.keys(S.vals).reduce(function (o, k) { o[k] = D(S.vals[k]); return o; }, {}) }; },
    tirage: function (n, graine) { if (graine) M.semer(graine); S.partie = { mode: 'test', nq: 99, i: 0, bons: 0, res: [] }; ecran('ecran-jeu'); var q = genere(n); montrer(q); return infoDe(q); },
    essais: function (liste) { var q = S.q; return liste.map(function (rep) { try { return estJuste(q, lireRep(q, rep)); } catch (e) { return 'erreur ' + e.message; } }); },
    diag: function (rep) { return S.q && S.q.diag ? S.q.diag(lireRep(S.q, rep)) : ''; },
    courante: function () { return S.q ? infoDe(S.q) : null; },
    accueil: accueil
  };
}());
