/* ck-niveaux.js — Les Boîtes de Didi (π Pi, F7 « Le Cube en kit ») : outils communs des niveaux et pack de 6e (G2 Espace).
   Notions et écritures reprises du cours de 6e G2 (programme 2025) : polyèdre, faces, arêtes, sommets, pavé droit, cube,
   prisme droit, cylindre, pyramide, cône, boule ; assemblages de cubes (dénombrer, vues de face, de dessus, de gauche, de droite) ;
   patron d'un cube (6 carrés, faces opposées jamais côte à côte).
   Chaque question q : { kind: 'choix' | 'nombre' | 'toucher', intro, math, aide, bravo, scene, chips | ok + diag, data (pour les tests) }. */
(function () {
  'use strict';
  var C = window.CK3, ri = C.ri, pick = C.pick, melange = C.melange, pile = C.pile;
  var NB = ' ';

  /* ---------- écritures ---------- */
  function nb(x) {                                          // écriture française d'un décimal (6 décimales au plus), espaces fines
    var neg = x < 0; x = Math.abs(Math.round(x * 1e6) / 1e6);
    var s = x.toFixed(6).replace(/0+$/, '').replace(/\.$/, ''), p = s.split('.'), e = p[0];
    if (e.length >= 4) e = e.replace(/\B(?=(\d{3})+(?!\d))/g, NB);
    return (neg ? '−' : '') + e + (p[1] ? ',' + p[1] : '');
  }
  function lire(s) {                                         // saisie de l'élève → nombre (ou NaN)
    s = String(s || '').replace(/[\s  ]/g, '').replace(',', '.').replace('−', '-').replace(/\.$/, '');
    if (!/^-?\d+(\.\d+)?$/.test(s) && !/^-?\.\d+$/.test(s)) return NaN;
    return parseFloat(s);
  }
  function egal(a, b) { return isFinite(a) && Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b)); }
  function r6(x) { return Math.round(x * 1e6) / 1e6; }
  function arrondi(x, n) { var k = Math.pow(10, n); return Math.round(x * k) / k; }
  function loinDuMilieu(x, n) { var k = Math.pow(10, n), f = x * k - Math.floor(x * k); return Math.abs(f - 0.5) > 1e-4; }
  function frac(a, b) { return '<span class="ck-frac"><span>' + a + '</span><span>' + b + '</span></span>'; }
  function pgcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a; }
  function cm(x, u) { return nb(x) + NB + (u || 'cm'); }
  var PRENOMS = ['Amina', 'Nia', 'Zara', 'Ayana', 'Kofi', 'Malik', 'Tano', 'Idris', 'Léa', 'Sofia', 'Emma', 'Ana', 'Lucas', 'Hugo', 'Leo', 'Marco',
    'Mei', 'Yuki', 'Aiko', 'Priya', 'Arjun', 'Kenji', 'Ravi', 'Hiro', 'Luna', 'Maya', 'Isabel', 'Paloma', 'Diego', 'Mateo', 'Santiago', 'Noah',
    'Leilani', 'Yasmin', 'Nour', 'Kalani', 'Omar', 'Tane', 'Karim', 'Sami'];
  function choixPuces(bonne, autres, why) {                  // puces mélangées, la bonne marquée
    var t = [{ h: bonne, ok: true }].concat(autres.map(function (a) { return { h: a, ok: false, why: why ? why(a) : '' }; }));
    return melange(t);
  }
  function maillageData(m) { return { V: m.V.map(function (p) { return p.map(r6); }), F: m.F.map(function (f) { return f.v.slice(); }) }; }

  /* ---------- solides au hasard ---------- */
  var NOMS = { pave: 'Pavé droit', cube: 'Cube', prisme: 'Prisme droit', cylindre: 'Cylindre', pyramide: 'Pyramide', cone: 'Cône', boule: 'Boule' };
  var UN = { pave: 'Un pavé droit', cube: 'Un cube', prisme: 'Un prisme droit', cylindre: 'Un cylindre', pyramide: 'Une pyramide', cone: 'Un cône', boule: 'Une boule' };
  var CAR = {
    pave: 'six faces qui sont des rectangles', cube: 'six faces qui sont des carrés',
    prisme: 'deux bases parallèles et superposables (des polygones) et des faces latérales qui sont des rectangles',
    cylindre: 'deux bases qui sont des disques parallèles de même rayon', pyramide: 'une base (un polygone) et des faces latérales triangulaires qui ont un sommet commun',
    cone: 'une base qui est un disque, et un sommet', boule: 'une surface arrondie, sans face plate&#8239;: tous ses points sont à la même distance du centre, ou moins'
  };
  function basePoly(n, irr) {                                // polygone convexe (sens direct) de n côtés, rayon ≈ 1
    if (!irr) return C.regulier(n, 1.05, Math.PI / 2 + (n === 4 ? Math.PI / 4 : 0));
    for (var essai = 0; essai < 200; essai++) {
      var angs = [], i; for (i = 0; i < n; i++) angs.push((i + 0.25 + C.hasard() * 0.5) * 2 * Math.PI / n);
      var t = angs.map(function (a) { var r = 0.85 + C.hasard() * 0.3; return [r * Math.cos(a), -r * Math.sin(a)]; });
      if (convexe(t)) return t;
    }
    return C.regulier(n, 1.05, 0.3);
  }
  function convexe(t) { var s = 0, n = t.length; for (var i = 0; i < n; i++) { var a = t[i], b = t[(i + 1) % n], c = t[(i + 2) % n], z = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]); if (Math.abs(z) < 0.05) return false; if (!s) s = Math.sign(z); else if (Math.sign(z) !== s) return false; } return true; }
  function solide(type, opt) {
    opt = opt || {};
    var m, n = opt.n || ri(3, 6);
    if (type === 'pave') { var dims = melange([pick([2.6, 3, 3.2]), pick([1.1, 1.3]), pick([1.7, 2])]); m = C.pave(dims[0], dims[1], dims[2]); }
    else if (type === 'cube') m = C.pave(2, 2, 2);
    else if (type === 'prisme') { m = C.prisme(basePoly(n, n === 4 || pile()).map(function (p) { return [p[0] * 1.2, p[1] * 1.2]; }), pick([1.6, 2.2, 2.6]), opt.couche !== undefined ? opt.couche : pile()); }
    else if (type === 'pyramide') { var b = basePoly(n, pile()).map(function (p) { return [p[0] * 1.3, p[1] * 1.3]; }); m = C.pyramide(b, [0.1 * (C.hasard() - 0.5), pick([2, 2.4, 2.8]), 0.1 * (C.hasard() - 0.5)]); }
    else if (type === 'cylindre') m = C.cylindre(pick([0.9, 1.1]), pick([1.8, 2.4, 2.8]));
    else if (type === 'cone') m = C.cone(pick([1, 1.2]), pick([2.2, 2.6]));
    if (m) m = C.centrer(m);
    return m;
  }
  function objSolide(type, m) { return type === 'boule' ? [{ boule: 1.4, cercles: [{ c: [0, 0, 0], u: [1, 0, 0], v: [0, 0, 1], r: 1.4, cls: 'ck-cercle--leger' }] }] : [{ mesh: m }]; }
  function sceneSolide(objs, extra) { var s = { type: 'solide', objs: objs, cam: [-0.62, 0.42], tourne: true }; for (var k in extra) s[k] = extra[k]; return s; }

  /* ---------- assemblages de cubes ---------- */
  function hauteursAuHasard(W, D, hmax, mini) {
    for (var e = 0; e < 400; e++) {
      var h = [], tot = 0, x, j;
      for (x = 0; x < W; x++) { h.push([]); for (j = 0; j < D; j++) { var v = C.hasard() < 0.18 ? 0 : ri(1, hmax); h[x].push(v); tot += v; } }
      var colOK = h.every(function (c) { return c.some(function (v) { return v > 0; }); });
      var rgOK = true; for (j = 0; j < D; j++) if (!h.some(function (c) { return c[j] > 0; })) rgOK = false;
      if (colOK && rgOK && tot >= mini && Math.max.apply(null, h.map(function (c) { return Math.max.apply(null, c); })) >= 2) return h;
    }
    return [[1, 2], [2, 1]];
  }
  function cubesDe(h) { var t = []; h.forEach(function (c, x) { c.forEach(function (v, j) { for (var k = 0; k < v; k++) t.push([x, k, -j - 1]); }); }); return t; }
  function objsAssemblage(h, devant) {
    var W = h.length, D = h[0].length, Hm = Math.max.apply(null, h.map(function (c) { return Math.max.apply(null, c); }));
    var off = [-W / 2, -Hm / 2, D / 2], y0 = -Hm / 2 - 0.02;
    var o = [{ poly3: [[-W / 2 - 0.35, y0, D / 2 + 0.35], [W / 2 + 0.35, y0, D / 2 + 0.35], [W / 2 + 0.35, y0, -D / 2 - 0.35], [-W / 2 - 0.35, y0, -D / 2 - 0.35]], cls: 'ck-sol' }];
    if (devant) o.push({ poly3: [[-0.45, y0, D / 2 + 0.55], [0.45, y0, D / 2 + 0.55], [0, y0, D / 2 + 1.25]], cls: 'ck-fleche-sol' }, { txt3: [0, y0, D / 2 + 1.25], t: 'devant', cls: 'ck-lbl ck-lbl--devant', dy: 6, haut: true });
    o.push({ cubes: cubesDe(h), off: off });
    return o;
  }
  /* vues : lignes du haut vers le bas, colonnes de gauche à droite ('1' = carré) */
  function vue(h, quoi) {
    var W = h.length, D = h[0].length, Hm = Math.max.apply(null, h.map(function (c) { return Math.max.apply(null, c); })), L = [], k, x, j, s;
    if (quoi === 'dessus') { for (j = D - 1; j >= 0; j--) { s = ''; for (x = 0; x < W; x++) s += h[x][j] > 0 ? '1' : '0'; L.push(s); } return L; }
    for (k = Hm - 1; k >= 0; k--) {
      s = '';
      if (quoi === 'face') for (x = 0; x < W; x++) s += Math.max.apply(null, h[x]) > k ? '1' : '0';
      else if (quoi === 'gauche') for (j = D - 1; j >= 0; j--) s += Math.max.apply(null, h.map(function (c) { return c[j]; })) > k ? '1' : '0';
      else for (j = 0; j < D; j++) s += Math.max.apply(null, h.map(function (c) { return c[j]; })) > k ? '1' : '0';
      L.push(s);
    }
    return L;
  }
  function miroir(L) { return L.map(function (s) { return s.split('').reverse().join(''); }); }
  function svgVue(L) {
    var R = L.length, Cn = L[0].length, u = 18, w = Cn * u + 8, hh = R * u + 8, s = '<svg class="ck-vue" viewBox="0 0 ' + w + ' ' + hh + '" width="' + Math.min(120, w * 1.4) + '" aria-hidden="true">';
    L.forEach(function (row, r) { row.split('').forEach(function (c, k) { s += '<rect x="' + (4 + k * u) + '" y="' + (4 + r * u) + '" width="' + u + '" height="' + u + '" class="' + (c === '1' ? 'ck-vue__c' : 'ck-vue__v') + '"/>'; }); });
    return s + '</svg>';
  }
  function decrireVue(L) { return L.join(';'); }

  /* ---------- patrons de cube ---------- */
  function hexValide() { return C.pick(C.hexas().oui); }
  function hexInvalide() {
    var H = C.hexas().non, plausibles = H.filter(function (cs) { return !C.bloc22(cs); });
    return C.hasard() < 0.85 ? pick(plausibles) : pick(H);
  }
  function aligne5(cs) { var S = {}; cs.forEach(function (c) { S[c[0] + ',' + c[1]] = 1; }); return cs.some(function (c) { var h = true, v = true; for (var k = 1; k < 5; k++) { if (!S[(c[0] + k) + ',' + c[1]]) h = false; if (!S[c[0] + ',' + (c[1] + k)]) v = false; } return h || v; }); }
  function voisinsCase(cs, k) { var c = cs[k]; return cs.map(function (o, i) { return Math.abs(o[0] - c[0]) + Math.abs(o[1] - c[1]) === 1 ? i : -1; }).filter(function (i) { return i >= 0; }); }

  /* ======================= NIVEAUX ======================= */
  var N = {};

  /* 1 · Reconnaître les solides */
  N[1] = { t: 'Reconnaître les solides', g: function () {
    var type = pick(['pave', 'cube', 'prisme', 'prisme', 'cylindre', 'pyramide', 'pyramide', 'cone', 'boule']), m = solide(type);
    var data = { niv: 1, type: type, maillage: m ? maillageData(m) : null };
    var scene = sceneSolide(objSolide(type, m));
    if (C.hasard() < 0.3) {
      var poly = ['pave', 'cube', 'prisme', 'pyramide'].indexOf(type) >= 0; data.q = 'polyedre';
      return { kind: 'choix', data: data, scene: scene, intro: 'Fais tourner le solide du bout du doigt.', math: 'Ce solide est-il un polyèdre&#8239;?',
        aide: 'Un <b>polyèdre</b> est un solide dont <b>toutes</b> les faces sont des polygones (des faces plates avec des côtés droits).',
        bravo: poly ? 'Toutes ses faces sont des polygones&#8239;: c’est un polyèdre.' : 'Il a une partie arrondie&#8239;: ce n’est pas un polyèdre.',
        chips: [{ h: 'Oui', ok: poly, why: poly ? '' : 'Ce solide a une surface arrondie, qui n’est pas un polygone&#8239;: ce n’est pas un polyèdre. Le cylindre, le cône et la boule ne sont pas des polyèdres.' },
          { h: 'Non', ok: !poly, why: !poly ? '' : 'Toutes ses faces sont des polygones, reliées par des arêtes&#8239;: c’est un polyèdre.' }] };
    }
    var exclus = { cube: ['pave', 'prisme'], pave: ['prisme'] }[type] || [];
    var autres = melange(Object.keys(NOMS).filter(function (k) { return k !== type && exclus.indexOf(k) < 0; })).slice(0, 3);
    data.q = 'nom';
    return { kind: 'choix', data: data, scene: scene, intro: 'Fais tourner le solide du bout du doigt.', math: 'Quel est le nom de ce solide&#8239;?',
      aide: 'Compte les bases et regarde leur forme&#8239;: deux bases parallèles (prisme, cylindre) ou une seule base et un sommet (pyramide, cône)&#8239;?',
      bravo: UN[type] + ' a ' + CAR[type] + '.',
      chips: melange([{ h: NOMS[type], ok: true }].concat(autres.map(function (k) { return { h: NOMS[k], ok: false, why: UN[k] + ' a ' + CAR[k] + '. Ce solide a ' + CAR[type] + '&#8239;: c’est ' + UN[type].toLowerCase() + '.' }; }))) };
  } };

  /* 2 · Faces, arêtes, sommets */
  N[2] = { t: 'Faces, arêtes et sommets', g: function () {
    var type = pick(['pave', 'cube', 'prisme', 'prisme', 'pyramide', 'pyramide']), n = ri(3, 6), m = solide(type, { n: n });
    var quoi = pick(['faces', 'aretes', 'sommets']), F = m.F.length, A = m.E.length, S = m.V.length, rep = { faces: F, aretes: A, sommets: S }[quoi];
    var mot = { faces: 'faces', aretes: 'arêtes', sommets: 'sommets' }[quoi];
    var cpt;
    if (type === 'pave' || type === 'cube') cpt = { faces: '2 faces devant et derrière, 2 sur les côtés, 2 dessus et dessous&#8239;: 6 faces', aretes: '4 arêtes devant, 4 derrière et 4 fuyantes&#8239;: 12 arêtes', sommets: '4 sommets devant et 4 derrière&#8239;: 8 sommets' }[quoi];
    else if (type === 'prisme') cpt = { faces: 'les 2 bases (des polygones à ' + n + ' côtés) et ' + n + ' faces latérales&#8239;: 2 + ' + n + ' = ' + F + ' faces', aretes: n + ' arêtes autour d’une base, ' + n + ' autour de l’autre et ' + n + ' arêtes latérales&#8239;: ' + n + ' + ' + n + ' + ' + n + ' = ' + A + ' arêtes', sommets: n + ' sommets sur chaque base&#8239;: ' + n + ' + ' + n + ' = ' + S + ' sommets' }[quoi];
    else cpt = { faces: 'la base (un polygone à ' + n + ' côtés) et ' + n + ' faces latérales triangulaires&#8239;: 1 + ' + n + ' = ' + F + ' faces', aretes: n + ' arêtes autour de la base et ' + n + ' arêtes qui montent au sommet&#8239;: ' + n + ' + ' + n + ' = ' + A + ' arêtes', sommets: n + ' sommets sur la base et le sommet de la pyramide&#8239;: ' + n + ' + 1 = ' + S + ' sommets' }[quoi];
    var nom = type === 'prisme' ? 'ce prisme droit' : type === 'pyramide' ? 'cette pyramide' : type === 'cube' ? 'ce cube' : 'ce pavé droit';
    return { kind: 'nombre', data: { niv: 2, type: type, quoi: quoi, maillage: maillageData(m) }, scene: sceneSolide([{ mesh: m }]),
      intro: 'Fais tourner le solide&#8239;: les arêtes cachées sont en pointillés.', math: 'Combien ' + nom + ' a-t-il de <b>' + mot + '</b>&#8239;?',
      unite: mot, attendu: String(rep),
      aide: { faces: 'Les <b>faces</b> sont les polygones qui forment le solide.', aretes: 'Une <b>arête</b> est un segment où deux faces se rejoignent.', sommets: 'Les <b>sommets</b> sont les points où les arêtes se rejoignent.' }[quoi] + ' Compte avec méthode&#8239;: d’abord autour d’une base, puis le reste.',
      bravo: 'On compte ' + cpt + '.',
      ok: function (s) { return egal(lire(s), rep); },
      diag: function (s) { return 'Il faut compter ' + cpt + '.' + (quoi === 'aretes' && egal(lire(s), F) ? ' Attention&#8239;: tu as compté les faces, pas les arêtes.' : '') + (quoi !== 'aretes' && egal(lire(s), A) ? ' Attention&#8239;: tu as compté les arêtes.' : ''); } };
  } };

  /* 3 · Compter les cubes */
  N[3] = { t: 'Compter les cubes', g: function () {
    var h, plein = C.hasard() < 0.3, W, D, Hh;
    if (plein) { W = ri(3, 5); D = ri(2, 3); Hh = ri(2, 3); h = []; for (var x = 0; x < W; x++) { h.push([]); for (var j = 0; j < D; j++) h[x].push(Hh); } }
    else h = hauteursAuHasard(ri(3, 4), ri(2, 3), 3, 7);
    var tot = h.reduce(function (s, c) { return s + c.reduce(function (a, b) { return a + b; }, 0); }, 0);
    var D_ = h[0].length, rangs = [];
    for (var jj = 0; jj < D_; jj++) rangs.push(h.map(function (c) { return c[jj]; }));
    var detail = plein ? 'Une couche contient ' + W + ' × ' + D + ' = ' + (W * D) + ' cubes et il y a ' + Hh + ' couches&#8239;: ' + (W * D) + ' × ' + Hh + ' = ' + tot + ' cubes.'
      : rangs.map(function (r, k) { return (k === 0 ? 'rang de devant' : k === D_ - 1 ? 'rang du fond' : 'rang du milieu') + '&#8239;: ' + r.join(' + ') + ' = ' + r.reduce(function (a, b) { return a + b; }, 0); }).join('&#8239;; ') + '. Total&#8239;: ' + tot + ' cubes.';
    return { kind: 'nombre', data: { niv: 3, hauteurs: h, plein: plein }, scene: sceneSolide(objsAssemblage(h, false), { cam: [-0.55, 0.5] }),
      intro: plein ? 'Ce pavé est plein&#8239;: il est rempli de petits cubes.' : 'Chaque cube est posé sur le sol ou sur un autre cube&#8239;: aucun trou n’est caché.',
      math: 'Combien de cubes forment cet assemblage&#8239;?', unite: 'cubes', attendu: String(tot),
      aide: plein ? 'Compte les cubes d’une couche (longueur × largeur), puis multiplie par le nombre de couches.' : 'Fais tourner l’assemblage et compte <b>colonne par colonne</b>&#8239;: la hauteur de chaque pile, sans oublier les cubes cachés dessous.',
      bravo: detail, ok: function (s) { return egal(lire(s), tot); }, diag: function () { return detail; } };
  } };

  /* 4 · Les vues */
  N[4] = { t: 'Vues de face, de dessus, de côté', g: function () {
    var h, quoi, L, cand, e;
    for (e = 0; e < 200; e++) {
      h = hauteursAuHasard(ri(2, 4), ri(2, 3), 3, 5); quoi = pick(['face', 'dessus', 'gauche', 'droite']); L = vue(h, quoi);
      var pool = [];
      ['face', 'dessus', 'gauche', 'droite'].forEach(function (v) { if (v !== quoi) pool.push({ L: vue(h, v), v: v }); });
      pool.push({ L: miroir(L), v: 'miroir' });
      var vus = {}; vus[decrireVue(L)] = 1; cand = [];
      melange(pool).forEach(function (p) { var k = decrireVue(p.L); if (!vus[k] && cand.length < 3) { vus[k] = 1; cand.push(p); } });
      if (cand.length === 3 && L.join('').indexOf('0') >= 0) break;
    }
    var NOMV = { face: 'de face', dessus: 'de dessus', gauche: 'de gauche', droite: 'de droite', miroir: 'retournée comme dans un miroir' };
    var why = function (p) {
      if (p.v === 'miroir') return 'Ce dessin est la bonne vue retournée comme dans un miroir&#8239;: la gauche et la droite sont échangées. ' + (quoi === 'gauche' ? 'Vu de gauche, le fond de l’assemblage est à gauche du dessin.' : quoi === 'droite' ? 'Vu de droite, le fond de l’assemblage est à droite du dessin.' : quoi === 'dessus' ? 'Vu de dessus, le devant est en bas du dessin.' : 'Vu de face, la gauche de l’assemblage reste à gauche.');
      return 'Ce dessin est la vue ' + NOMV[p.v] + ', pas la vue ' + NOMV[quoi] + '.';
    };
    var chips = melange([{ svg: svgVue(L), h: 'Vue ' + NOMV[quoi], ok: true, data: decrireVue(L) }].concat(cand.map(function (p) { return { svg: svgVue(p.L), h: 'Autre dessin', ok: false, why: why(p), data: decrireVue(p.L) }; })));
    return { kind: 'choix', data: { niv: 4, hauteurs: h, vue: quoi }, scene: sceneSolide(objsAssemblage(h, true), { cam: [-0.5, 0.45] }), chips: chips, grille: true,
      intro: 'Fais tourner l’assemblage. La flèche montre le devant.', math: 'Quelle est la vue <b>' + NOMV[quoi] + '</b> de cet assemblage&#8239;?',
      aide: 'Regarde l’assemblage bien en face, ' + { face: 'depuis le devant', dessus: 'depuis le haut (le devant en bas du dessin)', gauche: 'depuis sa gauche (le fond se retrouve à gauche du dessin)', droite: 'depuis sa droite (le fond se retrouve à droite du dessin)' }[quoi] + '. Chaque cube visible devient un carré.',
      bravo: 'Chaque cube visible ' + NOMV[quoi] + ' devient un carré.' };
  } };

  /* 5 · Patron ou pas */
  N[5] = { t: 'Patron de cube ou pas&#8239;?', g: function () {
    var oui = pile(), cs = C.transformer(oui ? hexValide() : hexInvalide(), ri(0, 3), pile()), r = C.plierCases(cs);
    var pourquoi = C.bloc22(cs) ? 'Quatre carrés réunis en carré ne peuvent pas se plier&#8239;: sur un cube, trois faces seulement se rejoignent en un sommet.'
      : aligne5(cs) ? 'Cinq carrés alignés ne se replient pas en cube&#8239;: le cinquième revient sur le premier.' : 'En pliant, deux carrés arrivent sur la même face du cube (en rouge) et une face reste ouverte.';
    return { kind: 'choix', data: { niv: 5, cases: cs }, scene: { type: 'patron', net: C.netCases(cs), cases: cs, plierApres: true, collisions: r.doubles || [] },
      intro: 'Imagine qu’on plie ces 6 carrés le long de leurs côtés.', math: 'Cette figure est-elle un patron de cube&#8239;?',
      aide: 'Choisis un carré pour le fond et replie les autres autour, dans ta tête. Deux faces opposées du cube ne sont jamais côte à côte sur le patron.',
      bravo: oui ? 'Les 6 carrés se replient sur les 6 faces du cube sans se superposer. Regarde le pliage&#8239;!' : pourquoi + ' Regarde le pliage.',
      chips: [{ h: 'Oui', ok: r.ok, why: r.ok ? '' : pourquoi + ' Regarde le pliage.' }, { h: 'Non', ok: !r.ok, why: !r.ok ? '' : 'Plie-le&#8239;: les 6 carrés vont bien sur les 6 faces du cube, sans se superposer. Regarde le pliage.' }] };
  } };

  /* 6 · Faces opposées */
  N[6] = { t: 'Les faces opposées', g: function () {
    var cs = C.transformer(hexValide(), ri(0, 3), pile()), r = C.plierCases(cs), k = ri(0, 5);
    var fk = r.faces[k].split(',').map(Number), opp = -1;
    // centre du cube plié = moyenne des centres des faces ; la face opposée est la symétrique par rapport à ce centre
    var cen = [0, 0, 0]; r.faces.forEach(function (f) { var p = f.split(',').map(Number); cen = [cen[0] + p[0] / 6, cen[1] + p[1] / 6, cen[2] + p[2] / 6]; });
    r.faces.forEach(function (f, i) { var p = f.split(',').map(Number); if (Math.abs(p[0] + fk[0] - 2 * cen[0]) < 1e-6 && Math.abs(p[1] + fk[1] - 2 * cen[1]) < 1e-6 && Math.abs(p[2] + fk[2] - 2 * cen[2]) < 1e-6 && i !== k) opp = i; });
    var vois = voisinsCase(cs, k);
    return { kind: 'toucher', data: { niv: 6, cases: cs, marque: k }, scene: { type: 'patron', net: C.netCases(cs), cases: cs, plierApres: true, marque: k, cibles: 'faces', exclure: [k], duo: [k, opp] },
      intro: 'Didi plie ce patron pour fabriquer une boîte en forme de cube.', math: 'Touche la face qui sera <b>opposée</b> à la face marquée d’une étoile, puis valide.',
      aide: 'Deux faces opposées ne sont jamais côte à côte sur le patron. Pense à une bande de trois carrés&#8239;: le premier et le troisième deviennent opposés.',
      bravo: 'Une fois plié, ces deux faces se font face, comme le dessus et le dessous d’une boîte.',
      ok: function (sel) { return sel.length === 1 && sel[0] === opp; }, attendu: opp,
      diag: function (sel) { var t = sel[0]; return (vois.indexOf(t) >= 0 ? 'Cette face est côte à côte avec la face étoilée&#8239;: sur le cube, elles ont une arête commune, elles ne sont pas opposées.' : 'Une fois le patron plié, cette face touche la face étoilée par une arête&#8239;: elles sont voisines, pas opposées.') + ' La bonne face est en vert&#8239;: regarde le pliage.'; } };
  } };

  /* 7 · Compléter le patron */
  N[7] = { t: 'Compléter un patron de cube', g: function () {
    var cs, k, reste, slots, bons, e;
    for (e = 0; e < 300; e++) {
      cs = C.transformer(hexValide(), ri(0, 3), pile()); k = ri(0, 5);
      reste = cs.filter(function (c, i) { return i !== k; });
      if (!C.connexe(reste)) continue;
      var S = {}; reste.forEach(function (c) { S[c[0] + ',' + c[1]] = 1; }); slots = []; var vu = {};
      reste.forEach(function (c) { [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (dd) { var n = [c[0] + dd[0], c[1] + dd[1]], key = n[0] + ',' + n[1]; if (!S[key] && !vu[key]) { vu[key] = 1; slots.push(n); } }); });
      bons = slots.map(function (s, i) { return C.plierCases(reste.concat([s])).ok ? i : -1; }).filter(function (i) { return i >= 0; });
      if (bons.length >= 1 && bons.length < slots.length && slots.length <= 12) break;
    }
    var mx = Math.min.apply(null, reste.concat(slots).map(function (c) { return c[0]; })), my = Math.min.apply(null, reste.concat(slots).map(function (c) { return c[1]; }));
    reste = reste.map(function (c) { return [c[0] - mx, c[1] - my]; }); slots = slots.map(function (c) { return [c[0] - mx, c[1] - my]; });
    return { kind: 'toucher', data: { niv: 7, cases: reste, emplacements: slots }, scene: { type: 'patron', net: C.netCases(reste), cases: reste, emplacements: slots, cibles: 'emplacements', plierApres: true },
      intro: 'Il manque une face à ce patron de cube.', math: 'Touche un emplacement en pointillés où ajouter le 6<sup>e</sup> carré pour obtenir un patron de cube, puis valide.',
      aide: 'Plie dans ta tête les 5 carrés&#8239;: quelle face du cube reste ouverte&#8239;? Le carré manquant doit venir la fermer.',
      bravo: 'Avec ce carré, les 6 faces du cube sont là, sans superposition.',
      ok: function (sel) { return sel.length === 1 && bons.indexOf(sel[0]) >= 0; }, attendu: bons,
      diag: function () { return 'À cet endroit, le nouveau carré arrive sur une face déjà prise (en rouge)&#8239;: la boîte reste ouverte. ' + (bons.length > 1 ? 'Les bons emplacements sont en vert.' : 'Le bon emplacement est en vert.'); } };
  } };

  window.CKN = {
    nb: nb, lire: lire, egal: egal, r6: r6, arrondi: arrondi, loinDuMilieu: loinDuMilieu, frac: frac, pgcd: pgcd, cm: cm, NB: NB, PRENOMS: PRENOMS,
    choixPuces: choixPuces, maillageData: maillageData, basePoly: basePoly, convexe: convexe, solide: solide, objSolide: objSolide, sceneSolide: sceneSolide,
    hexValide: hexValide, hexInvalide: hexInvalide, svgVue: svgVue, NOMS: NOMS, UN: UN, CAR: CAR
  };
  window.CK_NIVEAUX = N;
  window.CK_PACKS = [
    { classe: '6e', ch: 'G2', titre: 'Espace', url: '/6e/g2/', niv: [1, 2, 3, 4, 5, 6, 7], ami: 'didi' }
  ];
}());
