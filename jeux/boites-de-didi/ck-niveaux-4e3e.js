/* ck-niveaux-4e3e.js — Les Boîtes de Didi : packs de 4e (D6 Espace) et de 3e (D6 Espace), programme 2026 (BO n° 10 du 5 mars 2026).
   4e (cours D6) : reconnaître pyramide et cône de révolution, base d'un prisme en perspective cavalière, faces et arêtes parallèles ou
   sécantes, nature des faces d'une pyramide (raisonner sur le solide réel), patron d'une pyramide (les arêtes qui se collent ont la même
   longueur), cône obtenu en faisant tourner un triangle rectangle autour d'un côté de l'angle droit, vues du cône (seules vues du chapitre).
   Les volumes de 4e sont au chapitre C (autre jeu) : aucun volume ici. Pas de formule d'Euler.
   3e (cours D6) : nature des faces et de la base d'une pyramide inscrite dans un cube, patrons de pyramides inscrites dans un cube,
   sphère et boule (grand cercle, diamètre), sections (pavé parallèlement à une face, cylindre parallèlement ou perpendiculairement à son
   axe, sphère et boule), volumes 𝒱 = 𝓑 × h ÷ 3, 𝒱 = π × r² × h ÷ 3, 𝒱 = 4/3 × π × r³, solides composés. Pas d'aire de la sphère,
   pas de section de cône ou de pyramide, pas de section de cube non parallèle à une face. */
(function () {
  'use strict';
  var C = window.CK3, K = window.CKN, N = window.CK_NIVEAUX, ri = C.ri, pick = C.pick, melange = C.melange, pile = C.pile;
  var nb = K.nb, lire = K.lire, egal = K.egal, NB = K.NB, frac = K.frac;

  function mesh(V, faces, groupes) { return C.finir({ V: V.map(function (p) { return p.slice(); }), F: faces.map(function (f, i) { return { v: f.slice(), g: groupes ? groupes[i] : (i % 2 ? 'b' : 'c') }; }) }); }
  function lettres(n, debut) { return 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.slice(debut, debut + n).split(''); }

  /* ======================= 4e ======================= */
  var NOMS4 = { pyramide: 'Pyramide', cone: 'Cône de révolution', prisme: 'Prisme droit', cylindre: 'Cylindre de révolution', pave: 'Pavé droit' };
  var CAR4 = { pyramide: 'une base (un polygone) et des faces latérales triangulaires qui ont un sommet commun', cone: 'une base qui est un disque et un sommet', prisme: 'deux bases superposables et parallèles et des faces latérales rectangulaires', cylindre: 'deux bases qui sont des disques parallèles de même rayon', pave: 'six faces rectangulaires' };
  function prismeCouche(n, sens) {                           // prisme couché, bases à gauche et à droite
    var base;
    for (var e = 0; e < 100; e++) { base = K.basePoly(n, true).map(function (p) { return [p[0] * 1.3, p[1] * 1.3]; }); if (sansParalleles(base) && sansAngleDroit(base)) break; }
    var m = C.prisme(base, 3.2, true);
    m.V = m.V.map(function (p) { return [sens * p[2], p[1], -sens * p[0]]; });
    return C.finir(m);
  }
  function sansParalleles(b) { var n = b.length; for (var i = 0; i < n; i++) for (var j = i + 1; j < n; j++) { var u = [b[(i + 1) % n][0] - b[i][0], b[(i + 1) % n][1] - b[i][1]], v = [b[(j + 1) % n][0] - b[j][0], b[(j + 1) % n][1] - b[j][1]]; if (Math.abs(u[0] * v[1] - u[1] * v[0]) / (Math.hypot(u[0], u[1]) * Math.hypot(v[0], v[1])) < 0.12) return false; } return true; }
  function sansAngleDroit(b) { var n = b.length; for (var i = 0; i < n; i++) { var a = b[(i + n - 1) % n], c = b[i], d = b[(i + 1) % n], u = [a[0] - c[0], a[1] - c[1]], v = [d[0] - c[0], d[1] - c[1]]; if (Math.abs(u[0] * v[0] + u[1] * v[1]) / (Math.hypot(u[0], u[1]) * Math.hypot(v[0], v[1])) < 0.12) return false; } return true; }
  function nomFace(lab, f) { return f.map(function (i) { return lab[i]; }).join(''); }

  /* 15 · Reconnaître les solides et la base d'un prisme */
  N[15] = { t: 'Pyramides, cônes et prismes', g: function () {
    if (C.hasard() < 0.45) {
      var n = ri(3, 5), sens = pile() ? 1 : -1, m = prismeCouche(n, sens), lab = lettres(2 * n, 0);
      var base = m.F[0].v.slice().sort(function (a, b) { return a - b; }), lats = m.F.slice(2).map(function (f, i) { return [i, (i + 1) % n, n + (i + 1) % n, n + i]; });
      var bonne = nomFace(lab, base.slice(0, n));
      var ch = [{ h: bonne, ok: true }].concat(melange(lats).slice(0, 3).map(function (f) { return { h: nomFace(lab, f), ok: false, why: 'La face ' + nomFace(lab, f) + ' est un rectangle qui relie les deux bases&#8239;: c’est une face latérale. Les bases sont les deux faces superposables et parallèles, ' + nomFace(lab, base.slice(0, n)) + ' et ' + lab.slice(n).join('') + '.' }; }));
      return { kind: 'choix', data: { niv: 15, q: 'base', maillage: K.maillageData(m), lab: lab }, scene: { type: 'cav', mesh: m, lab: lab },
        intro: 'Ce prisme droit est couché&#8239;: sa base n’est pas «&#8239;en bas&#8239;».', math: 'Laquelle de ces faces est une <b>base</b> du prisme&#8239;?',
        aide: 'La base d’un prisme est la face dont la forme se répète parallèlement&#8239;: les deux bases sont superposables, les faces latérales sont des rectangles.',
        bravo: 'Les bases sont ' + bonne + ' et ' + lab.slice(n).join('') + '&#8239;: deux polygones superposables et parallèles.', chips: melange(ch) };
    }
    var type = pick(['pyramide', 'pyramide', 'cone', 'prisme', 'cylindre', 'pave']), nn = ri(3, 6), mm = K.solide(type === 'pave' ? 'pave' : type, { n: nn });
    if (type === 'pyramide' && C.hasard() < 0.4) {
      var cotes = { 3: 'un triangle', 4: 'un quadrilatère', 5: 'un pentagone', 6: 'un hexagone' };
      return { kind: 'choix', data: { niv: 15, q: 'basePyr', maillage: K.maillageData(mm) }, scene: K.sceneSolide([{ mesh: mm, teinte: mm.F.map(function (f) { return f.base ? 'd' : null; }) }]),
        intro: 'Fais tourner la pyramide. Sa base est en vert.', math: 'Quelle est la nature de la base de cette pyramide&#8239;?',
        aide: 'Compte les côtés de la base, ou bien les faces latérales&#8239;: chaque côté de la base porte une face latérale triangulaire.',
        bravo: 'Sa base a ' + nn + ' côtés&#8239;: c’est ' + cotes[nn] + '. Elle a donc ' + nn + ' faces latérales.',
        chips: melange([3, 4, 5, 6].map(function (k) { return { h: cotes[k], ok: k === nn, why: 'Compte les côtés de la base verte (ou les faces latérales)&#8239;: il y en a ' + nn + '.' }; })) };
    }
    var autres = melange(Object.keys(NOMS4).filter(function (k) { return k !== type && !(type === 'pave' && k === 'prisme'); })).slice(0, 3);
    return { kind: 'choix', data: { niv: 15, q: 'nom', type: type, maillage: K.maillageData(mm) }, scene: K.sceneSolide([{ mesh: mm }]),
      intro: 'Fais tourner le solide du bout du doigt.', math: 'Quel est ce solide&#8239;?', aide: 'Une base ou deux bases&#8239;? Des faces plates ou une surface arrondie&#8239;?',
      bravo: 'Il a ' + CAR4[type] + '.', chips: melange([{ h: NOMS4[type], ok: true }].concat(autres.map(function (k) { return { h: NOMS4[k], ok: false, why: NOMS4[k] + '&#8239;: ' + CAR4[k] + '. Ce solide a ' + CAR4[type] + '.' }; }))) };
  } };

  /* 16 · Vrai ou faux dans un prisme */
  N[16] = { t: 'Faces et arêtes d’un prisme', g: function () {
    var n = ri(3, 5), couche = pile(), base, e;
    for (e = 0; e < 200; e++) { base = K.basePoly(n, true).map(function (p) { return [p[0] * 1.4, p[1] * 1.4]; }); if (sansParalleles(base) && sansAngleDroit(base)) break; }
    var m = C.prisme(base, couche ? 3 : 2.6, couche), lab = lettres(2 * n, 0);
    var B1 = [], B2 = [], i; for (i = 0; i < n; i++) { B1.push(i); B2.push(n + i); }
    var lat = function (k) { return [k, (k + 1) % n, n + (k + 1) % n, n + k]; };
    var areteB = function (k, haut) { return haut ? [n + k, n + (k + 1) % n] : [k, (k + 1) % n]; }, areteL = function (k) { return [k, n + k]; };
    var nomA = function (a) { return '[' + lab[a[0]] + lab[a[1]] + ']'; }, nomF = function (f) { return nomFace(lab, f); };
    var t = pick(['facesPar', 'aretesPar', 'aretesPar', 'secantes', 'secantes', 'rect']), st, vrai, expl, k1 = ri(0, n - 1), k2 = (k1 + ri(1, n - 1)) % n, sorte;
    if (t === 'facesPar') {
      sorte = pick(['bases', 'baseLat', 'lats']);
      if (sorte === 'bases') { st = 'Les faces ' + nomF(B1) + ' et ' + nomF(B2) + ' sont parallèles.'; vrai = true; expl = 'Ce sont les deux bases du prisme&#8239;: elles sont parallèles.'; }
      else if (sorte === 'baseLat') { st = 'Les faces ' + nomF(pile() ? B1 : B2) + ' et ' + nomF(lat(k1)) + ' sont parallèles.'; vrai = false; expl = 'Une face latérale d’un prisme droit est perpendiculaire aux bases, pas parallèle.'; }
      else { st = 'Les faces ' + nomF(lat(k1)) + ' et ' + nomF(lat(k2)) + ' sont parallèles.'; vrai = false; expl = 'Ces deux faces latérales portent deux côtés de la base qui ne sont pas parallèles&#8239;: elles ne sont pas parallèles.'; }
    } else if (t === 'aretesPar') {
      sorte = pick(['lats', 'basHaut', 'base', 'baseLat']);
      if (sorte === 'lats') { st = 'Les arêtes ' + nomA(areteL(k1)) + ' et ' + nomA(areteL(k2)) + ' sont parallèles.'; vrai = true; expl = 'Ce sont deux arêtes latérales&#8239;: toutes les arêtes latérales d’un prisme droit sont parallèles (et de même longueur).'; }
      else if (sorte === 'basHaut') { st = 'Les arêtes ' + nomA(areteB(k1, false)) + ' et ' + nomA(areteB(k1, true)) + ' sont parallèles.'; vrai = true; expl = 'Elles sont les deux côtés opposés de la face latérale ' + nomF(lat(k1)) + ', qui est un rectangle&#8239;: elles sont parallèles.'; }
      else if (sorte === 'base') { st = 'Les arêtes ' + nomA(areteB(k1, false)) + ' et ' + nomA(areteB(k2, pile())) + ' sont parallèles.'; vrai = false; expl = 'Ces arêtes correspondent à deux côtés différents de la base, qui ne sont pas parallèles.'; }
      else { st = 'Les arêtes ' + nomA(areteB(k1, pile())) + ' et ' + nomA(areteL(k2)) + ' sont parallèles.'; vrai = false; expl = 'Une arête latérale est perpendiculaire aux bases&#8239;: elle n’est parallèle à aucune arête de base.'; }
    } else if (t === 'secantes') {
      var a1, a2;
      if (pile()) { a1 = areteB(k1, false); a2 = pile() ? areteL((k1 + 1) % n) : areteB((k1 + 1) % n, false); vrai = true; expl = 'Elles ont un point commun, le sommet ' + lab[(k1 + 1) % n] + '&#8239;: elles sont sécantes.'; }
      else {
        var opts = []; for (var k = 0; k < n; k++) { var cand = [areteL(k), areteB(k, true), areteB(k, false)]; cand.forEach(function (c) { if (c[0] !== areteB(k1, false)[0] && c[0] !== areteB(k1, false)[1] && c[1] !== areteB(k1, false)[0] && c[1] !== areteB(k1, false)[1]) opts.push(c); }); }
        a1 = areteB(k1, false); a2 = pick(opts); vrai = false; expl = 'Ces deux arêtes n’ont aucun point commun&#8239;: elles ne sont pas sécantes.';
      }
      if (pile()) { var tt = a1; a1 = a2; a2 = tt; }
      st = 'Les arêtes ' + nomA(a1) + ' et ' + nomA(a2) + ' sont sécantes.';
    } else {
      if (pile()) { var f = lat(k1); st = 'La face ' + nomF(f) + ' est un rectangle.'; vrai = true; expl = 'C’est une face latérale d’un prisme droit&#8239;: c’est un rectangle.'; }
      else { st = 'La face ' + nomF(pile() ? B1 : B2) + ' est un rectangle.'; vrai = false; expl = 'C’est une base du prisme&#8239;: ' + (n === 3 ? 'un triangle' : n === 4 ? 'un quadrilatère sans angle droit' : 'un pentagone') + ', pas un rectangle.'; }
    }
    return { kind: 'choix', data: { niv: 16, maillage: K.maillageData(m), lab: lab, enonce: st }, scene: { type: 'cav', mesh: m, lab: lab },
      intro: 'Voici un prisme droit ' + nomF(B1) + nomF(B2) + ' (bases ' + nomF(B1) + ' et ' + nomF(B2) + ').', math: 'Vrai ou faux&#8239;? ' + st,
      aide: 'Raisonne sur le solide réel, pas sur le dessin&#8239;: les bases sont parallèles, les arêtes latérales sont parallèles entre elles et perpendiculaires aux bases, les faces latérales sont des rectangles.',
      bravo: expl, chips: [{ h: 'Vrai', ok: vrai, why: expl }, { h: 'Faux', ok: !vrai, why: expl }] };
  } };

  /* pyramides dans un cube (4e et 3e) : cube d'arête 2 (coordonnées 0, 1, 2) */
  var CUBE_V = [[0, 0, 2], [2, 0, 2], [2, 2, 2], [0, 2, 2], [0, 0, 0], [2, 0, 0], [2, 2, 0], [0, 2, 0]];
  function d2(a, b) { var s = 0; for (var k = 0; k < 3; k++) s += (a[k] - b[k]) * (a[k] - b[k]); return s; }
  function vec(a, b) { return [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; }
  function pdt(u, v) { return u[0] * v[0] + u[1] * v[1] + u[2] * v[2]; }
  function vect(u, v) { return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; }
  function poolCube(avecMilieux) {
    var depart = pick([0, 4, 11, 15]), noms = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.slice(depart, depart + 8).split('');
    var P = CUBE_V.map(function (p, i) { return { nom: noms[i], p: p, cube: true }; });
    if (avecMilieux) {
      var reste = 'TIKWXZY'.split('').filter(function (c) { return noms.indexOf(c) < 0; }), ar = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
      var a = pick(ar), b; do { b = pick(ar); } while (b === a);
      P.push({ nom: reste[0], p: CUBE_V[a[0]].map(function (x, k) { return (x + CUBE_V[a[1]][k]) / 2; }), mil: [noms[a[0]], noms[a[1]]] });
      P.push({ nom: reste[1], p: CUBE_V[b[0]].map(function (x, k) { return (x + CUBE_V[b[1]][k]) / 2; }), mil: [noms[b[0]], noms[b[1]]] });
    }
    return { pts: P, noms: noms };
  }
  function natureTri(A, B, Cc) {                            // vérités sur le triangle (sommets {nom, p})
    var S = [A, B, Cc], out = { droit: null, iso: null, equi: false };
    var l = function (x, y) { return d2(x.p, y.p); };
    S.forEach(function (X, i) { var Y = S[(i + 1) % 3], Z = S[(i + 2) % 3]; if (pdt(vec(X.p, Y.p), vec(X.p, Z.p)) === 0) out.droit = X.nom; if (l(X, Y) === l(X, Z)) out.iso = out.iso || X.nom; });
    out.equi = l(A, B) === l(B, Cc) && l(B, Cc) === l(A, Cc);
    return out;
  }
  function vraiTri(stmt, A, B, Cc) {
    var S = [A, B, Cc], X = S.filter(function (s) { return s.nom === stmt.v; })[0], ok = false;
    var l = function (x, y) { return d2(x.p, y.p); };
    if (stmt.t === 'equi') return l(A, B) === l(B, Cc) && l(B, Cc) === l(A, Cc);
    var Y = S.filter(function (s) { return s !== X; })[0], Z = S.filter(function (s) { return s !== X; })[1];
    var droit = pdt(vec(X.p, Y.p), vec(X.p, Z.p)) === 0, iso = l(X, Y) === l(X, Z);
    if (stmt.t === 'rect') ok = droit; else if (stmt.t === 'iso') ok = iso; else if (stmt.t === 'rectIso') ok = droit && iso;
    return ok;
  }
  function texteTri(s) { return s.t === 'equi' ? 'équilatéral' : s.t === 'rect' ? 'rectangle en ' + s.v : s.t === 'iso' ? 'isocèle en ' + s.v : s.t === 'rectIso' ? 'rectangle isocèle en ' + s.v : 'n’est pas rectangle'; }
  function longueurs(pts) { var s = []; for (var i = 0; i < pts.length; i++) for (var j = i + 1; j < pts.length; j++) s.push(pts[i].nom + pts[j].nom + '² = ' + d2(pts[i].p, pts[j].p)); return s.join(', '); }
  function sceneCube(pool, pyr, faceTeinte, extra) {
    var cube = C.pave(2, 2, 2), objs = [{ mesh: cube, fil: true, cls: 'ck-cube-fil' }], off = [-1, -1, -1];
    var V = pyr.pts.map(function (q) { return C.add(q.p, off); }), m = mesh(V, pyr.faces, pyr.faces.map(function (f, i) { return i === faceTeinte ? 'f' : 'a'; }));
    objs.push({ mesh: m, cls: 'ck-pyr' });
    var labs = []; pool.pts.forEach(function (q) { if (q.cube || pyr.pts.indexOf(q) >= 0) labs.push(q); });
    labs.forEach(function (q) { var p = C.add(q.p, off), dir = C.unit(p.every(function (x) { return x === 0; }) ? [0, 1, 0] : p); objs.push({ txt3: C.add(p, C.mul(dir, 0.33)), t: q.nom, cls: 'ck-lbl' + (pyr.pts.indexOf(q) >= 0 ? ' ck-lbl--fort' : ''), dy: 1.8, haut: true }); if (!q.cube) objs.push({ poly3: [C.add(p, [-0.05, 0, 0]), C.add(p, [0.05, 0, 0]), C.add(p, [0, 0.07, 0])], cls: 'ck-pt3', haut: true }); });
    return { type: 'solide', objs: objs.concat(extra || []), cam: [-0.55, 0.42], tourne: true, echelleR: 1.95 };
  }
  function tetraAuHasard(pool, maxMil) {
    for (var e = 0; e < 500; e++) {
      var cand = melange(pool.pts).slice(0, 4);
      if (cand.filter(function (q) { return !q.cube; }).length > maxMil) continue;
      var u = vec(cand[0].p, cand[1].p), v = vec(cand[0].p, cand[2].p), w = vec(cand[0].p, cand[3].p);
      if (pdt(vect(u, v), w) === 0) continue;
      return { pts: cand, faces: [[0, 1, 2], [0, 1, 3], [0, 2, 3], [1, 2, 3]] };
    }
    return null;
  }

  /* 17 · Nature des faces d'une pyramide (4e) */
  N[17] = { t: 'Les faces d’une pyramide', g: function () {
    var pool, pyr, fi, F, nat, mode, e;
    for (e = 0; e < 400; e++) {
      pool = poolCube(C.hasard() < 0.5); pyr = tetraAuHasard(pool, 1); if (!pyr) continue;
      fi = ri(0, 3); F = pyr.faces[fi].map(function (i) { return pyr.pts[i]; }); nat = natureTri(F[0], F[1], F[2]);
      mode = nat.droit ? 'rect' : (nat.equi || nat.iso) ? 'iso' : pile() ? 'rect' : null;
      if (mode) break;
    }
    var noms = F.map(function (q) { return q.nom; }), tri = noms.join(''), sommetsPyr = pyr.pts.map(function (q) { return q.nom; }).join('');
    var chips, bonne, expl = 'Avec une arête du cube de 2' + NB + 'cm&#8239;: ' + longueurs(F) + '. ';
    if (mode === 'rect') {
      bonne = nat.droit ? 'rectangle en ' + nat.droit : 'n’est pas rectangle';
      if (nat.droit) { var X = F.filter(function (q) { return q.nom === nat.droit; })[0], YZ = F.filter(function (q) { return q !== X; }); expl += 'Comme ' + X.nom + YZ[0].nom + '² + ' + X.nom + YZ[1].nom + '² = ' + YZ[0].nom + YZ[1].nom + '², d’après la réciproque du théorème de Pythagore, le triangle est rectangle en ' + X.nom + '.'; }
      else expl += 'Le carré du plus long côté n’est pas égal à la somme des carrés des deux autres&#8239;: d’après la contraposée du théorème de Pythagore, le triangle n’est pas rectangle.';
      chips = noms.map(function (v) { return 'rectangle en ' + v; }).concat(['n’est pas rectangle']);
    } else {
      bonne = nat.equi ? 'équilatéral' : 'isocèle en ' + nat.iso;
      expl += nat.equi ? 'Les trois côtés ont la même longueur&#8239;: le triangle est équilatéral (ce sont trois diagonales de faces du cube).' : 'Les deux côtés issus de ' + nat.iso + ' ont la même longueur&#8239;: le triangle est isocèle en ' + nat.iso + '.';
      chips = nat.equi ? ['équilatéral'].concat(noms.map(function (v) { return 'rectangle en ' + v; })) : noms.map(function (v) { return 'isocèle en ' + v; }).concat(['équilatéral']);
    }
    return { kind: 'choix', data: { niv: 17, pts: pool.pts.map(function (q) { return { nom: q.nom, p: q.p }; }), pyr: sommetsPyr, face: tri, q: mode }, scene: sceneCube(pool, pyr, fi),
      intro: 'Dans ce cube, la pyramide ' + sommetsPyr + ' est en bleu' + (pool.pts.length > 8 ? ' (' + pool.pts.slice(8).map(function (q) { return q.nom + ' est le milieu de [' + q.mil.join('') + ']'; }).join('&#8239;; ') + ')' : '') + '. Fais tourner le cube.',
      math: mode === 'rect' ? 'Le triangle ' + tri + ' (face orange) est-il rectangle&#8239;? Si oui, en quel sommet&#8239;?' : 'Quelle est la nature du triangle ' + tri + ' (face orange)&#8239;?',
      aide: 'Raisonne sur le solide réel, pas sur le dessin&#8239;: les arêtes du cube issues d’un même sommet sont perpendiculaires, les diagonales des faces ont toutes la même longueur.',
      bravo: expl, chips: melange(chips.map(function (c) { return { h: 'Le triangle ' + tri + (c.indexOf('n’est') === 0 ? ' ' : ' est ') + c + '.', ok: c === bonne, why: expl }; })), long: true };
  } };

  /* pyramides : patrons en étoile (base + faces latérales collées sur les côtés de la base) */
  function pyrNet(base, apex) {
    var m = C.pyramide(base, apex), par = m.F.map(function (f, i) { return f.base ? -1 : 0; }), r = 0;
    for (var i = 0; i < m.F.length; i++) if (m.F[i].base) r = i;
    par = m.F.map(function (f, i) { return i === r ? -1 : r; });
    var net = C.deplier(m, par, r); net.mesh = m; return net;
  }
  function netDataPyr(net) { var d = K.netData(net); d.v = net.faces.map(function (f) { return f.v ? f.v.slice() : null; }); return d; }
  function miroirTri(net, i) {                               // la face latérale i retournée par rapport à la médiatrice de sa charnière
    var c = JSON.parse(JSON.stringify({ faces: net.faces.map(function (f) { return { p: f.p, g: f.g, v: f.v }; }), par: net.par, ch: net.ch, ang: net.ang })); c.sgn = [];
    var p = c.ch[i][0], q = c.ch[i][1], M = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], u = [q[0] - p[0], q[1] - p[1]], L = Math.hypot(u[0], u[1]); u = [u[0] / L, u[1] / L];
    c.faces[i].p = c.faces[i].p.map(function (pt) { var t = (pt[0] - M[0]) * u[0] + (pt[1] - M[1]) * u[1]; return [pt[0] - 2 * t * u[0], pt[1] - 2 * t * u[1]]; });
    return c;
  }
  function svgNetChip(net) { return { patronNet: net }; }

  /* 18 · Patron d'une pyramide (4e) */
  N[18] = { t: 'Patron d’une pyramide', g: function () {
    var carre = pile(), a = ri(3, 5), b = carre ? a : ri(2, 5), l, e;
    if (!carre && a === b) b = a - 1;
    var demiDiag2 = (a * a + b * b) / 4;
    l = ri(Math.ceil(Math.sqrt(demiDiag2) + 0.6), Math.ceil(Math.sqrt(demiDiag2)) + 3);
    var hh = Math.sqrt(l * l - demiDiag2), base = [[0, 0], [a, 0], [a, -b], [0, -b]], apex = [a / 2, hh, -b / 2];
    var net = pyrNet(base, apex), m = net.mesh, sc = 2.6 / Math.max(a, b, hh), mv = C.centrer(C.pyramide(base.map(function (p) { return [p[0] * sc, p[1] * sc]; }), C.mul(apex, sc)));
    var descr = 'une pyramide à base ' + (carre ? 'carrée de côté ' + a + NB + 'cm' : 'rectangulaire de ' + a + NB + 'cm sur ' + b + NB + 'cm') + ' dont les quatre arêtes latérales mesurent ' + l + NB + 'cm';
    var data = { niv: 18, base: base.map(function (p) { return [p[0], 0, p[1]]; }), apex: apex.map(K.r6), a: a, b: b, l: l };
    if (C.hasard() < 0.5) {
      // arête qui se colle sur l'arête rouge
      var n = 4, iApex = 4, lat = [], i;
      for (i = 1; i < net.faces.length; i++) lat.push(i);
      var cibles = [];
      lat.forEach(function (fi) { net.faces[fi].v.forEach(function (vi, k) { if (vi !== iApex) cibles.push({ id: fi + ':' + vi, f: fi, k: k, v: vi }); }); });
      var marque = pick(cibles), bonne = cibles.filter(function (c) { return c.f !== marque.f && c.v === marque.v; })[0];
      var segs = function (c) { var f = net.faces[c.f], ka = f.v.indexOf(iApex); return [f.p[c.k], f.p[ka]]; };
      data.q = 'colle'; data.net = netDataPyr(net); data.marque = marque.id; data.cibles = cibles.filter(function (c) { return c !== marque; }).map(function (c) { return { id: c.id, seg: segs(c).map(function (p) { return p.map(K.r6); }) }; });
      data.segMarque = segs(marque).map(function (p) { return p.map(K.r6); });
      return { kind: 'toucher', data: data, scene: { type: 'patron', net: net, cibles: 'aretes', aretes: cibles.filter(function (c) { return c !== marque; }).map(function (c) { return { id: c.id, f: c.f, seg: segs(c) }; }), marqueSeg: { f: marque.f, seg: segs(marque) }, plierApres: true, duoSeg: [{ f: marque.f, seg: segs(marque) }, { f: bonne.f, seg: segs(bonne) }] },
        intro: 'Voici un patron d’' + descr + '.', math: 'Touche le côté qui viendra se <b>coller</b> sur le côté rouge quand on pliera le patron, puis valide.',
        aide: 'Quand on plie, deux faces latérales voisines se collent le long d’une arête latérale. Les côtés qui se collent partent du même sommet de la base et ont la même longueur.',
        bravo: 'Ces deux côtés partent du même sommet de la base&#8239;: ils forment ensemble une arête latérale de la pyramide.',
        ok: function (sel) { return sel.length === 1 && sel[0] === bonne.id; }, attendu: bonne.id,
        diag: function () { return 'Le côté rouge part d’un sommet de la base&#8239;: il se colle au côté de la face voisine qui part du même sommet. Regarde le pliage&#8239;: les deux côtés en vert forment une arête latérale.'; } };
    }
    // choisir le bon patron
    var l2; do { l2 = l + pick([-2, 2, 3]); } while (l2 * l2 <= demiDiag2 + 0.5 || l2 === l);
    var autre = pyrNet(base, [a / 2, Math.sqrt(l2 * l2 - demiDiag2), -b / 2]);
    var faux = JSON.parse(JSON.stringify({ faces: net.faces.map(function (f) { return { p: f.p, g: f.g, v: f.v }; }), par: net.par, ch: net.ch, ang: net.ang })); faux.sgn = [];
    var k2 = ri(1, 4); faux.faces[k2].p = autre.faces[k2].p;   // une seule face latérale d'une autre pyramide
    data.q = 'patron';
    var ch = melange([{ net: net, ok: true }, { net: autre, ok: false, why: 'Ce patron se replie en une pyramide, mais ses arêtes latérales ne mesurent pas ' + l + NB + 'cm&#8239;: compare la longueur des côtés obliques.' },
      { net: faux, ok: false, why: 'Une des faces latérales n’a pas la bonne forme&#8239;: ses côtés ne mesurent pas ' + l + NB + 'cm, ils ne pourront pas se coller à ceux des faces voisines.' }]);
    return { kind: 'choix', data: data, grille: true, scene: { type: 'solide', objs: [{ mesh: mv }], cam: [-0.6, 0.4], tourne: true },
      intro: 'Voici ' + descr + '. Les patrons sont dessinés à la même échelle.', math: 'Lequel de ces dessins est un <b>patron de cette pyramide</b>&#8239;?',
      aide: 'Le patron est formé de la base et de quatre triangles isocèles collés sur ses côtés&#8239;; les arêtes latérales mesurent toutes ' + l + NB + 'cm.',
      bravo: 'Les quatre triangles ont deux côtés de ' + l + NB + 'cm, qui se collent deux à deux en pliant.',
      chips: ch.map(function (c) { return { patronNet: c.net, h: c.ok ? 'Patron de la pyramide' : 'Autre dessin', ok: c.ok, why: c.why || '', data: JSON.stringify(netDataPyr(c.net)) }; }) };
  } };

  /* 19 · Le cône de révolution */
  var TRIPLETS = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17], [12, 16, 20]];
  N[19] = { t: 'Le cône de révolution', g: function () {
    if (pile()) {
      var T = pick(TRIPLETS), sw = pile(), AB = sw ? T[1] : T[0], AC = sw ? T[0] : T[1], BC = T[2];
      var sc = 2.6 / Math.max(AB, AC), H = AB * sc, R = AC * sc;
      var anime = function (t) {
        var ang = t * 2 * Math.PI, cone = C.cone(R, H, 40); cone.V = cone.V.map(function (p) { return [p[0], p[1] - H / 2, p[2]]; }); C.finir(cone);
        var Cpt = [R * Math.cos(ang), -H / 2, R * Math.sin(-ang)], Apt = [0, -H / 2, 0], Bpt = [0, H / 2, 0];
        return [{ mesh: cone, cls: 'ck-fantome' }, { seg3: [[0, -H / 2 - 0.5, 0], [0, H / 2 + 0.5, 0]], cls: 'ck-axe' }, { poly3: [Apt, Bpt, Cpt], cls: 'ck-tri-tourne', haut: true },
          { txt3: Apt, t: 'A', dx: -4, dy: 5, haut: true }, { txt3: Bpt, t: 'B', dx: -4, dy: -2, haut: true }, { txt3: Cpt, t: 'C', dx: 3, dy: 5, haut: true }];
      };
      var bonne = 'Un cône de révolution de hauteur ' + AB + NB + 'cm et de rayon ' + AC + NB + 'cm';
      return { kind: 'choix', long: true, data: { niv: 19, q: 'revolution', AB: AB, AC: AC, BC: BC }, scene: { type: 'solide', anime: anime, periode: 4200, cam: [-0.3, 0.3], tourne: true, R: Math.hypot(H / 2 + 0.5, R) },
        intro: 'ABC est un triangle rectangle en A avec AB = ' + AB + NB + 'cm, AC = ' + AC + NB + 'cm et BC = ' + BC + NB + 'cm. On le fait tourner autour de la droite (AB).',
        math: 'Quel solide obtient-on&#8239;?', aide: 'Un cône de révolution est obtenu en faisant tourner un triangle rectangle autour d’un côté de l’angle droit. Le côté qui sert d’axe donne la hauteur, l’autre côté de l’angle droit donne le rayon de la base.',
        bravo: 'Le côté [AB] est l’axe&#8239;: c’est la hauteur. Le point C décrit le cercle de la base, de rayon AC.',
        chips: melange([{ h: bonne, ok: true },
          { h: 'Un cône de révolution de hauteur ' + AC + NB + 'cm et de rayon ' + AB + NB + 'cm', ok: false, why: 'On tourne autour de (AB)&#8239;: c’est [AB] qui reste fixe et donne la hauteur. AC est le rayon de la base.' },
          { h: 'Un cône de révolution de hauteur ' + BC + NB + 'cm et de rayon ' + AC + NB + 'cm', ok: false, why: '[BC] est l’hypoténuse&#8239;: elle n’est pas perpendiculaire à la base. La hauteur est le côté [AB], autour duquel on tourne.' },
          { h: 'Un cylindre de révolution de hauteur ' + AB + NB + 'cm et de rayon ' + AC + NB + 'cm', ok: false, why: 'En tournant, le sommet B reste sur l’axe&#8239;: le solide a un sommet et une seule base, c’est un cône.' }]) };
    }
    var r = ri(2, 5), h = ri(3, 7), quoi = pile() ? 'dessus' : 'face', cone;
    if (h === r) h = r + 1;
    cone = C.centrer(C.cone(1.3, 1.3 * h / r > 3.2 ? 3.2 : 1.3 * h / r));
    var forme = function (f, x, y) { return { svg: svgForme(f, x, y), data: f + ':' + x + (y !== undefined ? ':' + y : '') }; };
    var C1 = quoi === 'face' ? [['triangle', 2 * r, h, true], ['triangle', r, h, false, 'Le côté du bas du triangle est un diamètre de la base&#8239;: ' + 2 * r + NB + 'cm, pas le rayon.'], ['rectangle', 2 * r, h, false, 'Le cône se termine en pointe&#8239;: vu de face, c’est un triangle isocèle, pas un rectangle.'], ['disque', r, undefined, false, 'Le disque est la vue de dessus du cône.']]
      : [['disque', r, undefined, true], ['disque', h, undefined, false, 'Le rayon du disque vu de dessus est le rayon de la base, ' + r + NB + 'cm, pas la hauteur.'], ['triangle', 2 * r, h, false, 'Le triangle isocèle est la vue de face du cône.'], ['rectangle', 2 * r, h, false, 'Vu de dessus, le cône est un disque, pas un rectangle.']];
    return { kind: 'choix', data: { niv: 19, q: 'vue', vue: quoi, r: r, h: h }, scene: K.sceneSolide([{ mesh: cone }], { cam: [-0.4, 0.35] }), grille: true,
      intro: 'Un cône de révolution a pour rayon ' + r + NB + 'cm et pour hauteur ' + h + NB + 'cm (dessins en cm).', math: 'Quelle est sa <b>vue ' + (quoi === 'face' ? 'de face' : 'de dessus') + '</b>&#8239;?',
      aide: 'Un cône vu de dessus est un disque (son sommet est au centre)&#8239;; vu de face, c’est un triangle isocèle dont la base est un diamètre du disque.',
      bravo: quoi === 'face' ? 'Vu de face&#8239;: un triangle isocèle de base ' + 2 * r + NB + 'cm (un diamètre) et de hauteur ' + h + NB + 'cm.' : 'Vu de dessus&#8239;: un disque de rayon ' + r + NB + 'cm, avec le sommet du cône au centre.',
      chips: melange(C1.map(function (c) { var f = forme(c[0], c[1], c[2]); return { svg: f.svg, data: f.data, h: c[0], ok: c[3], why: c[4] || '' }; })) };
  } };
  function svgForme(f, x, y) {                               // petit dessin coté (1 cm = 9 unités)
    var u = 9, s, w, hh;
    if (f === 'disque') { w = 2 * x * u + 20; hh = w; s = '<circle cx="' + w / 2 + '" cy="' + hh / 2 + '" r="' + x * u + '" class="ck-forme"/><circle cx="' + w / 2 + '" cy="' + hh / 2 + '" r="1.8" class="ck-forme-pt"/><line x1="' + w / 2 + '" y1="' + hh / 2 + '" x2="' + (w / 2 + x * u) + '" y2="' + hh / 2 + '" class="ck-forme-r"/><text x="' + (w / 2 + x * u / 2) + '" y="' + (hh / 2 - 4) + '" class="ck-forme-t">' + x + '</text>'; }
    else if (f === 'triangle') { w = x * u + 26; hh = y * u + 22; s = '<polygon points="' + 13 + ',' + (hh - 12) + ' ' + (13 + x * u) + ',' + (hh - 12) + ' ' + (13 + x * u / 2) + ',' + (hh - 12 - y * u) + '" class="ck-forme"/><line x1="' + (13 + x * u / 2) + '" y1="' + (hh - 12) + '" x2="' + (13 + x * u / 2) + '" y2="' + (hh - 12 - y * u) + '" class="ck-forme-r"/><text x="' + (13 + x * u / 2) + '" y="' + (hh - 2) + '" class="ck-forme-t">' + x + '</text><text x="' + (17 + x * u / 2) + '" y="' + (hh - 12 - y * u / 2) + '" class="ck-forme-t" text-anchor="start">' + y + '</text>'; }
    else { w = x * u + 26; hh = y * u + 22; s = '<rect x="13" y="' + 6 + '" width="' + x * u + '" height="' + y * u + '" class="ck-forme"/><text x="' + (13 + x * u / 2) + '" y="' + (hh - 2) + '" class="ck-forme-t">' + x + '</text><text x="' + (x * u + 16) + '" y="' + (6 + y * u / 2) + '" class="ck-forme-t" text-anchor="start">' + y + '</text>'; }
    return '<svg class="ck-forme-svg" viewBox="-2 -2 ' + (w + 12) + ' ' + (hh + 4) + '" aria-hidden="true">' + s + '</svg>';
  }

  /* ======================= 3e ======================= */
  /* 20 · Nature des faces et de la base d'une pyramide dans un cube */
  function quadsPlans(pool) {                                 // quadrilatères convexes de 4 points du cube (dans l'ordre du tour)
    var P = pool.pts, out = [];
    for (var e = 0; e < 300 && out.length < 1; e++) {
      var c = melange(P).slice(0, 4);
      if (c.filter(function (q) { return !q.cube; }).length > 1) continue;
      var n = vect(vec(c[0].p, c[1].p), vec(c[0].p, c[2].p)); if (n.every(function (x) { return x === 0; })) continue;
      if (pdt(n, vec(c[0].p, c[3].p)) !== 0) continue;
      var ordre = ordonner(c, n); if (!ordre) continue;
      var apexes = P.filter(function (q) { return c.indexOf(q) < 0 && pdt(n, vec(c[0].p, q.p)) !== 0 && (q.cube || c.every(function (x) { return x.cube; })); });
      if (!apexes.length) continue;
      out.push({ base: ordre, apex: pick(apexes) });
    }
    return out[0];
  }
  function ordonner(c, n) {                                   // ordre convexe autour du centre ; null si trois points alignés
    var g = [0, 1, 2].map(function (k) { return (c[0].p[k] + c[1].p[k] + c[2].p[k] + c[3].p[k]) / 4; });
    var u = vec(g, c[0].p), v = vect(n, u);
    var t = c.map(function (q) { var w = vec(g, q.p); return { q: q, a: Math.atan2(pdt(w, v), pdt(w, u)) }; }).sort(function (a, b) { return a.a - b.a; }).map(function (x) { return x.q; });
    for (var i = 0; i < 4; i++) { var a = t[i].p, b = t[(i + 1) % 4].p, d = t[(i + 2) % 4].p, z = vect(vec(a, b), vec(b, d)); if (z.every(function (x) { return Math.abs(x) < 1e-9; })) return null; }
    return t;
  }
  function natureQuad(Q) {
    var l = [0, 1, 2, 3].map(function (i) { return d2(Q[i].p, Q[(i + 1) % 4].p); }), ang = [0, 1, 2, 3].map(function (i) { return pdt(vec(Q[i].p, Q[(i + 1) % 4].p), vec(Q[i].p, Q[(i + 3) % 4].p)) === 0; });
    var par = function (i, j) { return vect(vec(Q[i].p, Q[(i + 1) % 4].p), vec(Q[j].p, Q[(j + 1) % 4].p)).every(function (x) { return x === 0; }); };
    var parallelo = par(0, 2) && par(1, 3), losange = l[0] === l[1] && l[1] === l[2] && l[2] === l[3], rect = parallelo && ang.every(Boolean), trap = par(0, 2) || par(1, 3);
    return { carre: losange && rect, rectangle: rect, losange: losange, parallelogramme: parallelo, trapeze: trap };
  }
  N[20] = { t: 'Faces et base d’une pyramide', g: function () {
    var pool, e;
    if (C.hasard() < 0.4) {
      var qb;
      for (e = 0; e < 100; e++) { pool = poolCube(C.hasard() < 0.6); qb = quadsPlans(pool); if (qb) { var nq0 = natureQuad(qb.base); if (nq0.parallelogramme || nq0.trapeze) break; } }
      var Q = qb.base, nq = natureQuad(Q), ordreN = ['carre', 'rectangle', 'losange', 'parallelogramme', 'trapeze'], NOMQ = { carre: 'un carré', rectangle: 'un rectangle', losange: 'un losange', parallelogramme: 'un parallélogramme', trapeze: 'un trapèze' };
      var bonne = ordreN.filter(function (k) { return nq[k]; })[0], fausses = ordreN.filter(function (k) { return !nq[k]; });
      var pyrPts = Q.concat([qb.apex]), pyr = { pts: pyrPts, faces: [[0, 1, 2, 3], [0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]] };
      var nomB = Q.map(function (q) { return q.nom; }).join(''), expl = 'Avec une arête du cube de 2' + NB + 'cm&#8239;: ' + Q.map(function (q, i) { return q.nom + Q[(i + 1) % 4].nom + '² = ' + d2(q.p, Q[(i + 1) % 4].p); }).join(', ') + '. ' + { carre: 'Quatre côtés égaux et des angles droits&#8239;: c’est un carré.', rectangle: 'Les côtés opposés sont parallèles et de même longueur, et les angles sont droits (les arêtes du cube sont perpendiculaires aux faces)&#8239;: c’est un rectangle.', losange: 'Les quatre côtés ont la même longueur, mais les angles ne sont pas droits&#8239;: c’est un losange.', parallelogramme: 'Les côtés opposés sont parallèles deux à deux&#8239;: c’est un parallélogramme.', trapeze: 'Deux côtés seulement sont parallèles&#8239;: c’est un trapèze.' }[bonne];
      var mils = pool.pts.slice(8).filter(function (q) { return pyrPts.indexOf(q) >= 0; });
      return { kind: 'choix', data: { niv: 20, q: 'base', pts: pool.pts.map(function (q) { return { nom: q.nom, p: q.p }; }), base: nomB, apex: qb.apex.nom }, scene: sceneCube(pool, pyr, 0),
        intro: 'Dans ce cube, la pyramide ' + qb.apex.nom + nomB + ' a pour base ' + nomB + ' (en orange)' + (mils.length ? '&#8239;; ' + mils.map(function (q) { return q.nom + ' est le milieu de [' + q.mil.join('') + ']'; }).join('&#8239;; ') : '') + '.',
        math: 'Quelle est la nature la plus précise de la base ' + nomB + '&#8239;?', aide: 'Raisonne sur le solide réel&#8239;: longueurs des arêtes et des diagonales de faces du cube, arêtes perpendiculaires aux faces. Donne le nom le plus précis (un carré est aussi un rectangle).',
        bravo: expl, chips: melange([{ h: NOMQ[bonne], ok: true }].concat(melange(fausses).concat(melange(ordreN.filter(function (k) { return k !== bonne && nq[k]; }))).slice(0, 3).map(function (k) { return { h: NOMQ[k], ok: false, why: (nq[k] ? 'C’est vrai, mais ce n’est pas le nom le plus précis. ' : '') + expl }; }))) };
    }
    var pyr, fi, F, vrais, faux;
    for (e = 0; e < 500; e++) {
      pool = poolCube(C.hasard() < 0.5); pyr = tetraAuHasard(pool, 1); if (!pyr) continue;
      fi = ri(0, 3); F = pyr.faces[fi].map(function (i) { return pyr.pts[i]; });
      var st = [{ t: 'equi' }]; F.forEach(function (q) { st.push({ t: 'rectIso', v: q.nom }, { t: 'rect', v: q.nom }, { t: 'iso', v: q.nom }); });
      vrais = st.filter(function (s) { return vraiTri(s, F[0], F[1], F[2]); }); faux = st.filter(function (s) { return !vraiTri(s, F[0], F[1], F[2]); });
      if (vrais.length) break;
    }
    var prec = ['equi', 'rectIso', 'rect', 'iso'], best = vrais.sort(function (a, b) { return prec.indexOf(a.t) - prec.indexOf(b.t); })[0];
    var tri = F.map(function (q) { return q.nom; }).join(''), expl2 = 'Avec une arête du cube de 2' + NB + 'cm&#8239;: ' + longueurs(F) + '. ';
    if (best.t === 'equi') expl2 += 'Les trois côtés ont la même longueur&#8239;: le triangle est équilatéral.';
    else if (best.t === 'iso') expl2 += 'Les deux côtés issus de ' + best.v + ' ont la même longueur, et aucun angle n’est droit&#8239;: le triangle est isocèle en ' + best.v + '.';
    else { var X = F.filter(function (q) { return q.nom === best.v; })[0], YZ = F.filter(function (q) { return q !== X; }); expl2 += X.nom + YZ[0].nom + '² + ' + X.nom + YZ[1].nom + '² = ' + YZ[0].nom + YZ[1].nom + '²&#8239;: le triangle est rectangle en ' + X.nom + (best.t === 'rectIso' ? ', et ' + X.nom + YZ[0].nom + ' = ' + X.nom + YZ[1].nom + '&#8239;: il est rectangle isocèle en ' + X.nom : '') + '.'; }
    var dis = melange(faux).slice(0, 3);
    return { kind: 'choix', long: true, data: { niv: 20, q: 'face', pts: pool.pts.map(function (q) { return { nom: q.nom, p: q.p }; }), pyr: pyr.pts.map(function (q) { return q.nom; }).join(''), face: tri }, scene: sceneCube(pool, pyr, fi),
      intro: 'Dans ce cube, la pyramide ' + pyr.pts.map(function (q) { return q.nom; }).join('') + ' est en bleu' + (pyr.pts.some(function (q) { return !q.cube; }) ? ' (' + pyr.pts.filter(function (q) { return !q.cube; }).map(function (q) { return q.nom + ' est le milieu de [' + q.mil.join('') + ']'; }).join('&#8239;; ') + ')' : '') + '.',
      math: 'Quelle est la nature de sa face ' + tri + ' (en orange)&#8239;?', aide: 'Pour donner la nature d’une face, raisonne sur le solide réel (angles droits du cube, longueurs égales), pas sur le dessin.',
      bravo: expl2, chips: melange([{ h: 'Le triangle ' + tri + ' est ' + texteTri(best) + '.', ok: true }].concat(dis.map(function (s) { return { h: 'Le triangle ' + tri + ' est ' + texteTri(s) + '.', ok: false, why: expl2 }; }))) };
  } };

  /* 21 · Patrons de pyramides inscrites dans un cube */
  function pyrCube(type, a) {                                // base = face du dessous du cube d'arête a ; apex selon le type
    var base = [[0, 0], [a, 0], [a, -a], [0, -a]];
    var apex = { coin: [0, a, 0], centre: [a / 2, a, -a / 2], milieu: [a / 2, a, 0], coin2: [a, a, -a] }[type];
    return { base: base, apex: apex };
  }
  N[21] = { t: 'Patrons de pyramides dans un cube', g: function () {
    var a = 4, types = melange(['coin', 'centre', 'milieu']), t = types[0], P = pyrCube(t, a), net = pyrNet(P.base, P.apex), e;
    var autre = pyrNet(pyrCube(types[1], a).base, pyrCube(types[1], a).apex), faux = null, fauxWhy = 'Une des faces est retournée&#8239;: ses côtés obliques ne se collent pas aux côtés de même longueur des faces voisines.';
    for (e = 1; e < net.faces.length && !faux; e++) {
      var mf = miroirTri(net, e), f0 = net.faces[e].p, f1 = mf.faces[e].p;
      var dif = f0.some(function (p) { return !f1.some(function (q) { return Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-6; }); });
      if (dif && C.patronSansChevauchement(mf)) faux = mf;
    }
    if (!faux) { faux = pyrNet(pyrCube(types[2], a).base, pyrCube(types[2], a).apex); fauxWhy = 'Ce patron est celui d’une autre pyramide du cube (son sommet n’est pas au même endroit)&#8239;: compare les triangles avec ceux de la pyramide.'; }
    var off = [-a / 2, -a / 2, a / 2], sc = 2 / a;
    var V = P.base.map(function (p) { return C.mul(C.add([p[0], 0, p[1]], off), sc); }).concat([C.mul(C.add(P.apex, off), sc)]);
    var pyrM = mesh(V, [[0, 1, 2, 3], [0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]], ['a', 'b', 'c', 'b', 'c']);
    var desc = { coin: 'son sommet S est un sommet de la face du dessus du cube', centre: 'son sommet S est le centre de la face du dessus du cube', milieu: 'son sommet S est le milieu d’une arête de la face du dessus du cube' }[t];
    var ch = melange([{ net: net, ok: true }, { net: autre, ok: false, why: 'Ce patron est celui d’une autre pyramide du cube (son sommet n’est pas au même endroit)&#8239;: compare les triangles avec ceux de la pyramide.' },
      { net: faux, ok: false, why: fauxWhy }]);
    return { kind: 'choix', data: { niv: 21, base: P.base.map(function (p) { return [p[0], 0, p[1]]; }), apex: P.apex, a: a }, grille: true,
      scene: { type: 'solide', objs: [{ mesh: C.pave(2, 2, 2), fil: true, cls: 'ck-cube-fil' }, { mesh: pyrM, cls: 'ck-pyr' }, { txt3: C.add(V[4], [0, 0.32, 0]), t: 'S', cls: 'ck-lbl ck-lbl--fort', haut: true }], cam: [-0.55, 0.42], tourne: true, echelleR: 1.95 },
      intro: 'Cette pyramide a pour base la face du dessous d’un cube et ' + desc + '. Les patrons sont à la même échelle.', math: 'Lequel de ces dessins est un <b>patron de cette pyramide</b>&#8239;?',
      aide: t === 'centre' ? 'Ici, les quatre faces latérales sont des triangles isocèles superposables. Dans un patron, deux arêtes qui se collent ont la même longueur.' : 'Repère les faces latérales qui sont des triangles rectangles (elles sont dans les faces du cube). Dans un patron, deux arêtes qui se collent ont la même longueur.',
      bravo: 'Ses quatre triangles sont ceux de la pyramide, et les côtés qui se collent ont la même longueur.',
      chips: ch.map(function (c) { return { patronNet: c.net, h: c.ok ? 'Patron de la pyramide' : 'Autre dessin', ok: c.ok, why: c.why, data: JSON.stringify(netDataPyr(c.net)) }; }) };
  } };

  /* 22 · Sphère et boule */
  N[22] = { t: 'Sphère et boule', g: function () {
    var r = ri(2, 9), q = pick(['point', 'point', 'diametre', 'vf', 'vf']), scene = { type: 'solide', objs: [{ boule: 1.5, cercles: [{ c: [0, 0, 0], u: [1, 0, 0], v: [0, 0, 1], r: 1.5, cls: 'ck-cercle--a' }, { c: [0, 0, 0], u: [0, 1, 0], v: [0.8, 0, 0.6], r: 1.5, cls: 'ck-cercle--b' }], nomCentre: 'O' }], cam: [-0.4, 0.35], tourne: true };
    if (q === 'point') {
      var x = pick([r, r - 1, r + 1, r + 2, Math.max(0, r - 2), r]), pos = x === r ? 'sur' : x < r ? 'dans' : 'hors';
      var T = { sur: 'Sur la sphère', dans: 'À l’intérieur de la boule, mais pas sur la sphère', hors: 'En dehors de la boule' };
      var expl = 'OM = ' + x + NB + 'cm et le rayon est ' + r + NB + 'cm&#8239;: ' + (pos === 'sur' ? 'OM = r, donc M est sur la sphère (et dans la boule).' : pos === 'dans' ? 'OM < r, donc M est dans la boule, mais pas sur la sphère.' : 'OM > r, donc M n’est pas dans la boule.');
      return { kind: 'choix', long: true, data: { niv: 22, q: 'point', r: r, x: x }, scene: scene, intro: 'Une sphère a pour centre O et pour rayon ' + r + NB + 'cm.', math: 'Un point M est tel que OM = ' + x + NB + 'cm. Où est le point M&#8239;?',
        aide: 'La sphère est formée des points M tels que OM = r. La boule est formée des points M tels que OM ⩽ r&#8239;: c’est la sphère et tout son intérieur.',
        bravo: expl, chips: ['sur', 'dans', 'hors'].map(function (k) { return { h: T[k], ok: k === pos, why: expl }; }) };
    }
    if (q === 'diametre') {
      var D = 2 * r, sens = pile();
      var bonneV = sens ? r : D, opts = sens ? [r, D, D * 2, r + 1] : [D, r, D * 2, D + 1];
      opts = opts.filter(function (v, i) { return opts.indexOf(v) === i; });
      var expl2 = 'Un diamètre joint deux points de la sphère en passant par O&#8239;: il mesure 2 × r. ' + (sens ? 'Ici 2 × r = ' + D + NB + 'cm, donc r = ' + r + NB + 'cm.' : 'Ici AD = 2 × ' + r + ' = ' + D + NB + 'cm.');
      return { kind: 'choix', data: { niv: 22, q: 'diametre', r: r, sens: sens ? 'rayon' : 'diametre' }, scene: scene,
        intro: sens ? '[AD] est un diamètre d’une sphère de centre O, et AD = ' + D + NB + 'cm.' : 'Une sphère a pour centre O et pour rayon ' + r + NB + 'cm. A et D sont deux points de la sphère tels que O est le milieu de [AD].',
        math: sens ? 'Quel est le rayon d’un grand cercle de cette sphère&#8239;?' : 'Combien mesure [AD]&#8239;?', aide: 'Un grand cercle a pour centre O et pour rayon r. Un diamètre mesure 2r.', bravo: expl2,
        chips: melange(opts.map(function (v) { return { h: v + NB + 'cm', ok: v === bonneV, why: expl2 }; })) };
    }
    var S = pick([['Tous les points de la sphère sont à ' + r + NB + 'cm de O.', true, 'La sphère est formée des points M tels que OM = ' + r + NB + 'cm.'],
      ['Tous les points de la boule sont à ' + r + NB + 'cm de O.', false, 'La boule contient aussi l’intérieur&#8239;: ses points sont à ' + r + NB + 'cm de O ou moins.'],
      ['Un grand cercle de cette sphère a pour rayon ' + r + NB + 'cm.', true, 'Un grand cercle a pour centre O et pour rayon r = ' + r + NB + 'cm.'],
      ['Un diamètre de cette sphère mesure ' + r + NB + 'cm.', false, 'Un diamètre passe par O&#8239;: il mesure 2r = ' + 2 * r + NB + 'cm.'],
      ['Le centre O appartient à la sphère.', false, 'OO = 0, qui n’est pas égal au rayon&#8239;: O n’est pas sur la sphère (il est dans la boule).'],
      ['Le centre O appartient à la boule.', true, 'OO = 0 ⩽ r&#8239;: O est dans la boule.']]);
    return { kind: 'choix', data: { niv: 22, q: 'vf', r: r, enonce: S[0] }, scene: scene, intro: 'Une sphère et une boule ont pour centre O et pour rayon ' + r + NB + 'cm.', math: 'Vrai ou faux&#8239;? ' + S[0],
      aide: 'Sphère&#8239;: OM = r. Boule&#8239;: OM ⩽ r. Grand cercle&#8239;: centre O, rayon r. Diamètre&#8239;: 2r.', bravo: S[2], chips: [{ h: 'Vrai', ok: S[1], why: S[2] }, { h: 'Faux', ok: !S[1], why: S[2] }] };
  } };

  /* 23 · Sections */
  var TRIP2 = [[5, 3, 4], [5, 4, 3], [10, 6, 8], [10, 8, 6], [13, 5, 12], [13, 12, 5], [17, 8, 15], [25, 7, 24], [15, 9, 12], [15, 12, 9]];
  N[23] = { t: 'Sections de solides', g: function () {
    var q = pick(['pave', 'cylPerp', 'cylPar', 'sphere', 'sphere']), chips, bonne, expl, data, scene, intro, math;
    if (q === 'pave') {
      var d = melange([3, 4, 5, 6, 7, 8]).slice(0, 3), L = d[0], H = d[1], P = d[2], sc = 3.2 / Math.max(L, H, P), m = C.pave(L * sc, H * sc, P * sc), lab = lettres(8, 0);
      var face = pick(['avant', 'cote', 'dessous']), FN = { avant: 'ABCD', cote: 'BFGC', dessous: 'ABFE' }[face], dims = { avant: [L, H], cote: [P, H], dessous: [L, P] }[face];
      var t = C.hasard() * 0.5 + 0.25, x = L * sc / 2, y = H * sc / 2, z = P * sc / 2, poly;
      if (face === 'avant') { var zz = z - 2 * z * t; poly = [[-x, -y, zz], [x, -y, zz], [x, y, zz], [-x, y, zz]]; }
      else if (face === 'cote') { var xx = x - 2 * x * t; poly = [[xx, -y, z], [xx, -y, -z], [xx, y, -z], [xx, y, z]]; }
      else { var yy = -y + 2 * y * t; poly = [[-x, yy, z], [x, yy, z], [x, yy, -z], [-x, yy, -z]]; }
      bonne = 'Un rectangle de ' + dims[0] + NB + 'cm sur ' + dims[1] + NB + 'cm';
      var autresD = [[L, H], [P, H], [L, P]].filter(function (dd) { return !(dd[0] === dims[0] && dd[1] === dims[1]); });
      expl = 'La section d’un pavé droit par un plan parallèle à une face est un rectangle de mêmes dimensions que cette face&#8239;: ' + FN + ' mesure ' + dims[0] + NB + 'cm sur ' + dims[1] + NB + 'cm.';
      chips = [{ h: bonne, ok: true }].concat(autresD.map(function (dd) { return { h: 'Un rectangle de ' + dd[0] + NB + 'cm sur ' + dd[1] + NB + 'cm', ok: false, why: expl }; })).concat([{ h: 'Un triangle', ok: false, why: expl }]);
      data = { niv: 23, q: 'pave', L: L, H: H, P: P, face: FN };
      scene = { type: 'solide', objs: [{ mesh: m, lab: lab }, { poly3: poly, cls: 'ck-section', haut: true }, K.cote(m, 0, 1, L + NB + 'cm'), K.cote(m, 1, 2, H + NB + 'cm'), K.cote(m, 1, 5, P + NB + 'cm')], cam: [-0.6, 0.4], tourne: true };
      intro = 'Le pavé droit ABCDEFGH est coupé par un plan parallèle à la face ' + FN + '.'; math = 'Quelle est la section (en rouge)&#8239;?';
    } else if (q === 'cylPerp' || q === 'cylPar') {
      var r, h = ri(4, 12), dd2, c, T;
      if (q === 'cylPerp') { r = ri(2, 9); }
      else { T = pick(TRIP2.concat([[ri(2, 9), 0, 0]])); r = T[0]; dd2 = T[1]; c = T[0] && T[1] ? T[2] : r; if (!dd2) c = r; }
      var R3 = 1.2, H3 = Math.min(3.2, Math.max(1.2, R3 * h / r)), cyl = C.centrer(C.cylindre(R3, H3)), objs = [{ mesh: cyl }];
      if (q === 'cylPerp') {
        var yy2 = (C.hasard() - 0.5) * H3 * 0.5, circ = C.cercle3([0, yy2, 0], [1, 0, 0], [0, 0, 1], R3, 48);
        objs.push({ poly3: circ, cls: 'ck-section', haut: true });
        bonne = 'Un disque de rayon ' + r + NB + 'cm';
        expl = 'La section d’un cylindre par un plan perpendiculaire à son axe est un disque de même rayon que la base&#8239;: ' + r + NB + 'cm.';
        chips = [{ h: bonne, ok: true }, { h: 'Un disque de rayon ' + (2 * r) + NB + 'cm', ok: false, why: expl }, { h: 'Un rectangle de ' + h + NB + 'cm sur ' + (2 * r) + NB + 'cm', ok: false, why: 'Un rectangle est obtenu en coupant parallèlement à l’axe. ' + expl }, h !== r && h !== 2 * r ? { h: 'Un disque de rayon ' + h + NB + 'cm', ok: false, why: expl } : { h: 'Un rectangle de ' + h + NB + 'cm sur ' + r + NB + 'cm', ok: false, why: expl }];
        data = { niv: 23, q: 'cylPerp', r: r, h: h }; intro = 'Un cylindre de révolution a pour rayon ' + r + NB + 'cm et pour hauteur ' + h + NB + 'cm. On le coupe par un plan perpendiculaire à son axe.';
      } else {
        var dx = R3 * dd2 / r, cz = Math.sqrt(Math.max(0, R3 * R3 - dx * dx));
        objs.push({ poly3: [[dx, -H3 / 2, cz], [dx, -H3 / 2, -cz], [dx, H3 / 2, -cz], [dx, H3 / 2, cz]], cls: 'ck-section', haut: true });
        bonne = 'Un rectangle de ' + h + NB + 'cm sur ' + (2 * c) + NB + 'cm';
        expl = 'La section par un plan parallèle à l’axe est un rectangle dont un côté est la hauteur, ' + h + NB + 'cm. ' + (dd2 ? 'L’autre côté est une corde du disque de base&#8239;: avec l’égalité de Pythagore, la demi-corde mesure √(' + r + '² − ' + dd2 + '²) = √' + (r * r - dd2 * dd2) + ' = ' + c + NB + 'cm, donc la corde mesure ' + (2 * c) + NB + 'cm.' : 'Le plan passe par l’axe&#8239;: l’autre côté est un diamètre, ' + (2 * r) + NB + 'cm.');
        var alt = [[h, c], [h, 2 * r], [r, h], [h, r + dd2]].filter(function (p) { return !(p[0] === h && p[1] === 2 * c); });
        var vus = {}; alt = alt.filter(function (p) { var k = p.join('x'); if (vus[k]) return false; vus[k] = 1; return true; }).slice(0, 3);
        chips = [{ h: bonne, ok: true }].concat(alt.map(function (p) { return { h: 'Un rectangle de ' + p[0] + NB + 'cm sur ' + p[1] + NB + 'cm', ok: false, why: expl }; }));
        if (chips.length < 4) chips.push({ h: 'Un disque de rayon ' + r + NB + 'cm', ok: false, why: 'Un disque est obtenu en coupant perpendiculairement à l’axe. ' + expl });
        data = { niv: 23, q: 'cylPar', r: r, h: h, d: dd2 }; intro = 'Un cylindre de révolution a pour rayon ' + r + NB + 'cm et pour hauteur ' + h + NB + 'cm. On le coupe ' + (dd2 ? 'dans le sens de la hauteur, à ' + dd2 + NB + 'cm de son axe' : 'par un plan qui contient son axe') + '.';
      }
      math = 'Quelle est la section (en rouge)&#8239;?'; scene = { type: 'solide', objs: objs, cam: [-0.5, 0.4], tourne: true };
    } else {
      var T2 = pick(TRIP2.concat([[ri(3, 9), 0, 0], [6, 5, 'r11'], [4, 2, 'r12'], [7, 3, 'r40']])), rs = T2[0], ds = T2[1], cs = T2[2], boule = pile();
      var exact = typeof cs === 'number' ? (ds ? cs + NB + 'cm' : rs + NB + 'cm') : '√' + cs.slice(1) + NB + 'cm', rr = 1.5;
      var hh3 = rr * ds / rs, rc = Math.sqrt(Math.max(0, rr * rr - hh3 * hh3));
      var objs2 = [{ boule: rr, nomCentre: 'O', cercles: [{ c: [0, hh3, 0], u: [1, 0, 0], v: [0, 0, 1], r: rc, cls: 'ck-cercle--section' }] }, { poly3: C.cercle3([0, hh3, 0], [1, 0, 0], [0, 0, 1], rc, 48), cls: 'ck-section ck-section--sphere', haut: true }];
      var nomS = boule ? 'disque' : 'cercle', autreS = boule ? 'cercle' : 'disque';
      bonne = 'Un ' + nomS + ' de rayon ' + exact;
      expl = 'La section d’une ' + (boule ? 'boule' : 'sphère') + ' par un plan est un ' + nomS + '. ' + (ds ? 'Si M est un point du bord de la section et O’ son centre, OO’M est rectangle en O’&#8239;: O’M² = ' + rs + '² − ' + ds + '² = ' + (rs * rs - ds * ds) + ', donc O’M = ' + exact + '.' : 'Le plan passe par le centre&#8239;: ' + (boule ? 'c’est un disque de même rayon que la boule, ' : 'c’est un grand cercle, de rayon ') + rs + NB + 'cm.');
      var faux2 = [{ h: 'Un ' + autreS + ' de rayon ' + exact, why: 'La section d’une sphère est un cercle, celle d’une boule est un disque. ' + expl }];
      if (ds) faux2.push({ h: 'Un ' + nomS + ' de rayon ' + rs + NB + 'cm', why: 'Seul un plan qui passe par le centre donne un grand cercle, de rayon ' + rs + NB + 'cm. ' + expl }, { h: 'Un ' + nomS + ' de rayon ' + (rs - ds) + NB + 'cm', why: 'On ne soustrait pas les longueurs&#8239;: on utilise l’égalité de Pythagore. ' + expl });
      else faux2.push({ h: 'Un ' + nomS + ' de rayon ' + (2 * rs) + NB + 'cm', why: expl }, { h: 'Un ' + nomS + ' de rayon ' + Math.max(1, rs - 1) + NB + 'cm', why: expl });
      chips = [{ h: bonne, ok: true }].concat(faux2.map(function (f) { return { h: f.h, ok: false, why: f.why }; }));
      data = { niv: 23, q: 'sphere', r: rs, d: ds, boule: boule };
      scene = { type: 'solide', objs: objs2, cam: [-0.4, 0.38], tourne: true };
      intro = 'Une ' + (boule ? 'boule' : 'sphère') + ' de centre O et de rayon ' + rs + NB + 'cm est coupée par un plan ' + (ds ? 'situé à ' + ds + NB + 'cm de O' : 'qui passe par O') + '.'; math = 'Quelle est la section&#8239;?';
    }
    return { kind: 'choix', long: true, data: data, scene: scene, intro: intro, math: math,
      aide: 'Pavé coupé parallèlement à une face&#8239;: un rectangle de mêmes dimensions que cette face. Cylindre&#8239;: un disque (perpendiculairement à l’axe) ou un rectangle (parallèlement à l’axe). Sphère&#8239;: un cercle&#8239;; boule&#8239;: un disque.',
      bravo: expl, chips: melange(chips) };
  } };

  /* 24 · Volumes : pyramide, cône, boule */
  function distinctes(opts) {                                // garde la bonne et les 3 premières erreurs de valeurs différentes
    var vus = [], out = [];
    opts.forEach(function (o) { var v = o[0] / o[1]; if (out.length < 4 && !vus.some(function (w) { return Math.abs(w - v) < 1e-9; })) { vus.push(v); out.push(o); } });
    return out;
  }
  function fracTxt(n, d) { var g = K.pgcd(n, d); n /= g; d /= g; return d === 1 ? String(n) : frac(n, d); }
  N[24] = { t: 'Volumes : pyramide, cône, boule', g: function () {
    var q = pick(['pyr', 'pyr', 'cone', 'cone', 'boule', 'boule']), V, det, scene, data;
    if (q === 'pyr') {
      var bt = pick(['carre', 'rect', 'tri']), a = ri(2, 9), b = ri(2, 9), h = ri(2, 12), B, txtB, m;
      if (bt === 'carre') { B = a * a; txtB = 'la base est un carré de côté ' + a + NB + 'cm'; }
      else if (bt === 'rect') { if (a === b) b = a + 1; B = a * b; txtB = 'la base est un rectangle de ' + a + NB + 'cm sur ' + b + NB + 'cm'; }
      else { if ((a * b) % 2) b++; B = a * b / 2; txtB = 'la base est un triangle rectangle dont les côtés de l’angle droit mesurent ' + a + NB + 'cm et ' + b + NB + 'cm'; }
      var sc = 2.8 / Math.max(a, b, h), base = bt === 'tri' ? [[0, 0], [a * sc, 0], [0, -b * sc]] : [[0, 0], [a * sc, 0], [a * sc, -(bt === 'carre' ? a : b) * sc], [0, -(bt === 'carre' ? a : b) * sc]];
      var g = C.centre(base.map(function (p) { return [p[0], 0, p[1]]; }));
      m = C.centrer(C.pyramide(base, [g[0], h * sc, g[2]]));
      var N3 = B * h; data = { niv: 24, q: 'pyr', base: bt, a: a, b: b, h: h };
      det = '𝓑 = ' + nb(B) + NB + 'cm² et 𝒱 = 𝓑 × h ÷ 3 = ' + nb(B) + ' × ' + h + ' ÷ 3 = ' + (N3 % 3 === 0 ? nb(N3 / 3) : nb(N3) + '/3 ≈ ' + nb(K.arrondi(N3 / 3, 1))) + NB + 'cm³';
      scene = { type: 'solide', objs: [{ mesh: m }], cam: [-0.6, 0.35], tourne: true };
      var intro = 'Une pyramide a pour hauteur ' + h + NB + 'cm et ' + txtB + '.';
      if (N3 % 3 === 0) return { kind: 'nombre', data: data, scene: scene, intro: intro, math: 'Calcule son volume en cm³.', unite: 'cm³', attendu: nb(N3 / 3),
        aide: 'Pyramide&#8239;: 𝒱 = 𝓑 × h ÷ 3 (𝓑&#8239;: aire de la base, h&#8239;: hauteur).', bravo: det + '.', ok: function (s) { return egal(lire(s), N3 / 3); },
        diag: function (s) { var x = lire(s); return (egal(x, N3) ? 'Tu as oublié de diviser par 3. ' : '') + det + '.'; } };
      var opts = distinctes([[N3, 3, true], [N3, 1, false, 'Tu as oublié de diviser par 3&#8239;: c’est le volume du prisme qui a la même base et la même hauteur.'], [N3, 2, false, 'Pour une pyramide, on divise par 3, pas par 2.'], [N3 * 3, 1, false, 'On divise par 3, on ne multiplie pas.'], [N3 + 3, 3, false, 'On multiplie l’aire de la base par la hauteur.']]);
      return { kind: 'choix', data: data, scene: scene, intro: intro, math: 'Quel est son volume&#8239;?', aide: 'Pyramide&#8239;: 𝒱 = 𝓑 × h ÷ 3.', bravo: det + '.',
        chips: melange(opts.map(function (o) { return { h: fracTxt(o[0], o[1]) + NB + 'cm³' + (o[2] ? ' ≈ ' + nb(K.arrondi(o[0] / o[1], 1)) + NB + 'cm³' : ''), ok: o[2], why: (o[3] ? o[3] + ' ' : '') + det + '.', data: o[0] + '/' + o[1] }; })) };
    }
    if (q === 'cone') {
      var r = ri(1, 9), hc = ri(2, 12), k3 = r * r * hc, mc = C.centrer(C.cone(1.3, Math.min(3.2, Math.max(1, 1.3 * hc / r))));
      data = { niv: 24, q: 'cone', r: r, h: hc }; scene = { type: 'solide', objs: [{ mesh: mc }], cam: [-0.5, 0.35], tourne: true };
      det = '𝒱 = π × r² × h ÷ 3 = π × ' + r + '² × ' + hc + ' ÷ 3 = ' + (k3 % 3 === 0 ? nb(k3 / 3) + 'π' : k3 + 'π/3') + NB + 'cm³';
      var intro2 = 'Un cône de révolution a pour rayon ' + r + NB + 'cm et pour hauteur ' + hc + NB + 'cm.';
      if (k3 % 3 === 0) return { kind: 'nombre', pi: true, data: data, scene: scene, intro: intro2 + ' Valeur exacte&#8239;: écris le nombre devant π.', math: 'Calcule son volume exact.', unite: 'cm³', attendu: nb(k3 / 3),
        aide: 'Cône de révolution&#8239;: 𝒱 = π × r² × h ÷ 3.', bravo: det + '.', ok: function (s) { return egal(lire(s), k3 / 3); },
        diag: function (s) { var x = lire(s); return (egal(x, k3) ? 'Tu as oublié de diviser par 3. ' : egal(x, 4 * k3 / 3) ? 'Tu as pris le diamètre au lieu du rayon. ' : egal(x, 2 * r * hc / 3) ? 'r² = r × r, pas 2 × r. ' : '') + det + '.'; } };
      var optc = distinctes([[k3, 3, true], [k3, 1, false, 'Tu as oublié de diviser par 3&#8239;: c’est le volume du cylindre de même base et de même hauteur.'], [2 * r * hc, 3, false, 'r² = r × r, pas 2 × r.'], [4 * k3, 3, false, 'Tu as pris le diamètre au lieu du rayon.'], [k3, 2, false, 'Pour un cône, on divise par 3, pas par 2.'], [r * hc, 3, false, 'Il faut l’aire de la base, π × r², pas π × r.']]);
      return { kind: 'choix', data: data, scene: scene, intro: intro2, math: 'Quel est son volume exact&#8239;?', aide: 'Cône&#8239;: 𝒱 = π × r² × h ÷ 3.', bravo: det + '.',
        chips: melange(optc.map(function (o) { return { h: fracTxt(o[0], o[1]) + 'π' + NB + 'cm³', ok: o[2], why: (o[3] ? o[3] + ' ' : '') + det + '.', data: o[0] + '/' + o[1] + 'pi' }; })) };
    }
    var rb = ri(2, 9), k4 = 4 * rb * rb * rb, arr = C.hasard() < 0.3;
    data = { niv: 24, q: 'boule', r: rb, arrondi: arr }; scene = { type: 'solide', objs: [{ boule: 1.5, nomCentre: 'O', cercles: [{ c: [0, 0, 0], u: [1, 0, 0], v: [0, 0, 1], r: 1.5, cls: 'ck-cercle--a' }] }, { seg3: [[0, 0, 0], [1.5, 0, 0]], cls: 'ck-rayon', haut: true }], cam: [-0.4, 0.4], tourne: true };
    det = '𝒱 = 4/3 × π × ' + rb + '³ = ' + (k4 % 3 === 0 ? nb(k4 / 3) + 'π' : k4 + 'π/3');
    if (arr) {
      var Vb = 4 / 3 * Math.PI * rb * rb * rb; while (!K.loinDuMilieu(Vb, 1)) { rb = ri(2, 9); Vb = 4 / 3 * Math.PI * rb * rb * rb; k4 = 4 * rb * rb * rb; data.r = rb; det = '𝒱 = 4/3 × π × ' + rb + '³ = ' + (k4 % 3 === 0 ? nb(k4 / 3) + 'π' : k4 + 'π/3'); }
      var va = K.arrondi(Vb, 1); det += ' ≈ ' + nb(va) + NB + 'cm³';
      return { kind: 'nombre', data: data, scene: scene, calculatrice: true, intro: 'Une boule a pour rayon ' + rb + NB + 'cm. Utilise la touche π.', math: 'Calcule son volume arrondi au dixième de cm³.', unite: 'cm³', attendu: nb(va),
        aide: 'Boule de rayon r&#8239;: 𝒱 = 4/3 × π × r³. Garde π jusqu’au bout et arrondis à la fin.', bravo: det + '.', ok: function (s) { return egal(lire(s), va); },
        diag: function (s) { var x = lire(s); return (egal(x, K.arrondi(4 * Math.PI * rb * rb * rb, 1)) ? 'Tu as oublié de diviser par 3. ' : egal(x, K.arrondi(4 / 3 * Math.PI * rb * rb, 1)) ? 'Il faut r³ = r × r × r. ' : '') + det + '.'; } };
    }
    det += NB + 'cm³';
    if (k4 % 3 === 0) return { kind: 'nombre', pi: true, data: data, scene: scene, intro: 'Une boule a pour rayon ' + rb + NB + 'cm. Valeur exacte&#8239;: écris le nombre devant π.', math: 'Calcule son volume exact.', unite: 'cm³', attendu: nb(k4 / 3),
      aide: 'Boule de rayon r&#8239;: 𝒱 = 4/3 × π × r³.', bravo: det + '.', ok: function (s) { return egal(lire(s), k4 / 3); },
      diag: function (s) { var x = lire(s); return (egal(x, k4) ? 'Tu as oublié de diviser par 3. ' : egal(x, 4 * rb * rb / 3) ? 'Il faut r³ = r × r × r. ' : '') + det + '.'; } };
    var optb = distinctes([[k4, 3, true], [k4, 1, false, 'Tu as oublié de diviser par 3.'], [4 * rb * rb, 3, false, 'Il faut r³ = r × r × r, pas r².'], [rb * rb * rb, 3, false, 'Il manque le facteur 4&#8239;: 𝒱 = 4/3 × π × r³.'], [4 * rb * rb * rb, 2, false, 'On divise par 3, pas par 2.']]);
    return { kind: 'choix', data: data, scene: scene, intro: 'Une boule a pour rayon ' + rb + NB + 'cm.', math: 'Quel est son volume exact&#8239;?', aide: 'Boule&#8239;: 𝒱 = 4/3 × π × r³.', bravo: det + '.',
      chips: melange(optb.map(function (o) { return { h: fracTxt(o[0], o[1]) + 'π' + NB + 'cm³', ok: o[2], why: (o[3] ? o[3] + ' ' : '') + det + '.', data: o[0] + '/' + o[1] + 'pi' }; })) };
  } };

  /* 25 · Solides composés */
  N[25] = { t: 'Solides composés', g: function () {
    var t = pick(['fusee', 'silo', 'cornet', 'maison']), objs, k, det, data, intro, unite = 'cm³', pi = true, sc;
    if (t === 'fusee') {
      var r = ri(1, 5), h1 = ri(3, 10), h2 = 3 * ri(1, 3); k = r * r * h1 + r * r * h2 / 3;
      sc = 3.2 / (h1 + h2); var R = Math.min(1.2, r * sc * 1.6), Hc = h1 * sc * 1.2, Hk = h2 * sc * 1.2, base = -(Hc + Hk) / 2;
      var cyl = C.cylindre(R, Hc); cyl.V = cyl.V.map(function (p) { return [p[0], p[1] + base + Hc / 2, p[2]]; }); C.finir(cyl);
      var co = C.cone(R, Hk); co.V = co.V.map(function (p) { return [p[0], p[1] + base + Hc, p[2]]; }); C.finir(co);
      objs = [{ mesh: cyl }, { mesh: co }];
      det = 'Cylindre&#8239;: π × ' + r + '² × ' + h1 + ' = ' + (r * r * h1) + 'π. Cône&#8239;: π × ' + r + '² × ' + h2 + ' ÷ 3 = ' + (r * r * h2 / 3) + 'π. Total&#8239;: ' + nb(k) + 'π' + NB + 'cm³';
      data = { niv: 25, q: 'fusee', r: r, h1: h1, h2: h2 }; intro = 'Une fusée est formée d’un cylindre de rayon ' + r + NB + 'cm et de hauteur ' + h1 + NB + 'cm, surmonté d’un cône de même rayon et de hauteur ' + h2 + NB + 'cm.';
    } else if (t === 'silo' || t === 'cornet') {
      var rr = pick([3, 6]), hh = t === 'silo' ? ri(2, 10) : 3 * ri(1, 4); k = t === 'silo' ? rr * rr * hh + 2 * rr * rr * rr / 3 : rr * rr * hh / 3 + 2 * rr * rr * rr / 3;
      sc = 2.6 / (hh + rr); var R2 = rr * sc * 1.1, H2 = hh * sc * 1.1, b0 = -(H2 + R2) / 2;
      var bas = t === 'silo' ? C.cylindre(R2, H2) : C.cone(R2, H2);
      if (t === 'silo') bas.V = bas.V.map(function (p) { return [p[0], p[1] + b0 + H2 / 2, p[2]]; });
      else bas.V = bas.V.map(function (p) { return [p[0], -p[1] + b0 + H2, p[2]]; });
      C.finir(bas);
      var dem = demiBoule(R2); dem.V = dem.V.map(function (p) { return [p[0], p[1] + b0 + H2, p[2]]; }); C.finir(dem);
      objs = [{ mesh: bas }, { mesh: dem }];
      var vb = t === 'silo' ? 'Cylindre&#8239;: π × ' + rr + '² × ' + hh + ' = ' + (rr * rr * hh) + 'π' : 'Cône&#8239;: π × ' + rr + '² × ' + hh + ' ÷ 3 = ' + (rr * rr * hh / 3) + 'π';
      det = vb + '. Demi-boule&#8239;: 1/2 × 4/3 × π × ' + rr + '³ = ' + (2 * rr * rr * rr / 3) + 'π. Total&#8239;: ' + nb(k) + 'π' + NB + 'cm³';
      data = { niv: 25, q: t, r: rr, h: hh };
      intro = t === 'silo' ? 'Un silo est formé d’un cylindre de rayon ' + rr + NB + 'cm et de hauteur ' + hh + NB + 'cm, surmonté d’une demi-boule de même rayon.' : 'Une glace est formée d’un cône de rayon ' + rr + NB + 'cm et de hauteur ' + hh + NB + 'cm, surmonté d’une demi-boule de même rayon.';
    } else {
      pi = false; var a = pick([3, 6, 9, 4, 5]), hp = a % 3 ? 3 * ri(1, 3) : ri(2, 7), hb = ri(2, 8); k = a * a * hb + a * a * hp / 3;
      sc = 3 / Math.max(a, hb + hp); var A3 = a * sc, Hb = hb * sc, Hp = hp * sc, y0 = -(Hb + Hp) / 2;
      var pv = C.pave(A3, Hb, A3); pv.V = pv.V.map(function (p) { return [p[0], p[1] + y0 + Hb / 2, p[2]]; }); C.finir(pv);
      var py = C.pyramide([[-A3 / 2, A3 / 2], [A3 / 2, A3 / 2], [A3 / 2, -A3 / 2], [-A3 / 2, -A3 / 2]], [0, Hp, 0]); py.V = py.V.map(function (p) { return [p[0], p[1] + y0 + Hb, p[2]]; }); C.finir(py);
      objs = [{ mesh: pv }, { mesh: py }];
      det = 'Pavé&#8239;: ' + a + ' × ' + a + ' × ' + hb + ' = ' + (a * a * hb) + NB + 'cm³. Pyramide&#8239;: ' + a + ' × ' + a + ' × ' + hp + ' ÷ 3 = ' + (a * a * hp / 3) + NB + 'cm³. Total&#8239;: ' + nb(k) + NB + 'cm³';
      data = { niv: 25, q: 'maison', a: a, hb: hb, hp: hp };
      intro = 'Un abri est formé d’un pavé droit à base carrée de côté ' + a + NB + 'cm et de hauteur ' + hb + NB + 'cm, surmonté d’une pyramide de même base et de hauteur ' + hp + NB + 'cm.';
    }
    return { kind: 'nombre', pi: pi, data: data, scene: { type: 'solide', objs: objs, cam: [-0.5, 0.35], tourne: true, tangageMin: 0.08 },
      intro: intro, math: 'Calcule son volume' + (pi ? ' exact (écris le nombre devant π).' : ' en cm³.'), unite: unite, attendu: nb(k),
      aide: 'Pour un solide formé de plusieurs solides, j’additionne leurs volumes. Je garde π dans les calculs.', bravo: det + '.',
      ok: function (s) { return egal(lire(s), k); }, diag: function () { return det + '.'; } };
  } };
  function demiBoule(r) {
    var nLat = 6, nLon = 28, V = [], F = [], i, j;
    for (i = 0; i < nLat; i++) { var phi = (Math.PI / 2) * i / nLat; for (j = 0; j < nLon; j++) { var th = 2 * Math.PI * j / nLon; V.push([r * Math.cos(phi) * Math.cos(th), r * Math.sin(phi), -r * Math.cos(phi) * Math.sin(th)]); } }
    V.push([0, r, 0]); var pole = V.length - 1;
    for (i = 0; i < nLat - 1; i++) for (j = 0; j < nLon; j++) F.push({ v: [i * nLon + j, i * nLon + (j + 1) % nLon, (i + 1) * nLon + (j + 1) % nLon, (i + 1) * nLon + j], g: 'e', lisse: true });
    for (j = 0; j < nLon; j++) F.push({ v: [(nLat - 1) * nLon + j, (nLat - 1) * nLon + (j + 1) % nLon, pole], g: 'e', lisse: true });
    F.push({ v: V.slice(0, nLon).map(function (p, k) { return k; }), g: 'e' });
    return C.finir({ V: V, F: F });
  }

  window.CK_PACKS.push({ classe: '4e', ch: 'D6', titre: 'Espace', url: '/4e/d6/', niv: [15, 16, 17, 18, 19], ami: 'filou' });
  window.CK_PACKS.push({ classe: '3e', ch: 'D6', titre: 'Espace', url: '/3e/d6/', niv: [20, 21, 22, 23, 24, 25], ami: 'filou' });
}());
