/* ck-niveaux-5e.js — Les Boîtes de Didi : pack de 5e (B6 Représentation de l'espace, programme 2026, BO n° 10 du 5 mars 2026).
   Notions et écritures du cours : perspective cavalière (arêtes cachées en pointillés, face avant en vraie grandeur, fuyantes),
   patrons (pavé, cube, cylindre de révolution : rectangle dont une dimension est le périmètre d'un disque de base),
   𝒱 = L × l × h, 𝒱 = c × c × c, 𝒱 = aire d'une base × hauteur, 𝒜 = π × r × r, 𝒱 = π × r × r × h (valeur exacte avec π),
   unités de volume et de capacité (1 L = 1 dm³, 1 mL = 1 cm³). */
(function () {
  'use strict';
  var C = window.CK3, K = window.CKN, N = window.CK_NIVEAUX, ri = C.ri, pick = C.pick, melange = C.melange, pile = C.pile;
  var nb = K.nb, lire = K.lire, egal = K.egal, NB = K.NB;

  function cote(m, a, b, txt, pousse) {                     // texte posé près du milieu d'une arête, poussé hors du solide
    var M = C.mul(C.add(m.V[a], m.V[b]), 0.5), dir = C.unit(C.sub(M, m.c));
    return { txt3: C.add(M, C.mul(dir, pousse || 0.42)), t: txt, cls: 'ck-lbl ck-lbl--cote', dy: 1.6, haut: true };
  }
  function lettres(n, debut) { var L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.slice(debut || 0); return L.slice(0, n).split(''); }

  /* 8 · Perspective cavalière */
  function solideCav() {
    var t = pick(['pave', 'pave', 'cube', 'prismeC', 'prismeD']), m, lab;
    if (t === 'pave') { var d = melange([3.6, 2, 2.6]); m = C.pave(d[0] < 2.1 ? 3.2 : d[0], d[1], d[2]); if (Math.abs(m.dims[0] - m.dims[1]) < 0.1 && Math.abs(m.dims[1] - m.dims[2]) < 0.1) m = C.pave(3.6, 2, 2.6); lab = lettres(8); }
    else if (t === 'cube') { m = C.pave(2.8, 2.8, 2.8); lab = lettres(8); }
    else if (t === 'prismeC') { m = C.prisme(pick([[[-1.6, -1.1], [1.6, -1.1], [0, 1.3]], [[-1.6, -1.1], [1.6, -1.1], [-1.6, 1.3]], [[-1.6, -1.1], [1.6, -1.1], [0.6, 1.3]]]), pick([3, 3.6]), true); lab = lettres(6); }
    else { m = C.prisme(pick([[[-1.6, 1], [1.6, 1], [0.2, -1.3]], [[-1.6, 1.1], [1.6, 1.1], [-1.2, -1.2]]]), pick([2, 2.6]), false); lab = lettres(6); }
    return { t: t, m: m, lab: lab };
  }
  N[8] = { t: 'La perspective cavalière', g: function () {
    var S, cach, e;
    for (e = 0; e < 50; e++) { S = solideCav(); cach = C.cavCachees(S.m); if (cach.length) break; }
    var m = S.m, lab = S.lab, nom = function (ed) { return [lab[ed.a], lab[ed.b]].sort().join(''); };
    var noms = cach.map(nom).sort();
    if (C.hasard() < 0.55) {
      var ids = m.E.map(function (ed, i) { return i; });
      var cachIds = m.E.map(function (ed, i) { return cach.indexOf(ed) >= 0 ? i : -1; }).filter(function (i) { return i >= 0; });
      var solNom = S.t === 'pave' ? 'ce pavé droit' : S.t === 'cube' ? 'ce cube' : 'ce prisme droit';
      return { kind: 'toucher', data: { niv: 8, q: 'cachees', maillage: K.maillageData(m), lab: lab, k: C.CAV.k, alpha: C.CAV.alpha, aretes: m.E.map(function (ed) { return [ed.a, ed.b]; }) },
        scene: { type: 'cav', mesh: m, lab: lab, cibles: 'aretes', toutesPleines: true },
        intro: (pick(K.PRENOMS)) + ' a dessiné ' + solNom + ' en perspective cavalière, mais a oublié les pointillés.',
        math: 'Touche <b>toutes les arêtes cachées</b> pour les passer en pointillés, puis valide.', multi: true,
        aide: 'On regarde le solide de face, un peu d’en haut et de la droite (les fuyantes partent vers le haut à droite). Une arête est cachée si les deux faces qui la bordent sont à l’arrière.',
        bravo: 'Les arêtes cachées sont ' + noms.map(function (n) { return '[' + n + ']'; }).join(', ') + '&#8239;: on les dessine en pointillés.',
        ok: function (sel) { return sel.length === cachIds.length && cachIds.every(function (i) { return sel.indexOf(i) >= 0; }); }, attendu: cachIds,
        diag: function (sel) {
          var manque = cachIds.filter(function (i) { return sel.indexOf(i) < 0; }).map(function (i) { return '[' + nom(m.E[i]) + ']'; }),
            trop = sel.filter(function (i) { return cachIds.indexOf(i) < 0; }).map(function (i) { return '[' + nom(m.E[i]) + ']'; });
          return (manque.length ? 'Il manque ' + manque.join(', ') + '. ' : '') + (trop.length ? (trop.length > 1 ? 'Les arêtes ' + trop.join(', ') + ' se voient' : 'L’arête ' + trop[0] + ' se voit') + '&#8239;: elle' + (trop.length > 1 ? 's bordent' : ' borde') + ' une face visible. ' : '') + 'Les arêtes cachées sont ' + noms.map(function (n) { return '[' + n + ']'; }).join(', ') + '.';
        } };
    }
    // reconnaître le solide dessiné (cotes)
    var cotes = [], type = S.t === 'cube' ? 'cube' : S.t === 'pave' ? 'pave' : 'prisme';
    if (type !== 'prisme') { var L = Math.round(m.dims[0] * 1.25), H = Math.round(m.dims[1] * 1.25), P = Math.round(m.dims[2] * 1.25); if (type === 'pave' && (L === H || H === P || L === P)) { L = 5; H = 3; P = 4; } cotes = [[0, 1, L], [1, 2, H], [1, 5, P]]; }
    var ch = ['cube', 'pave', 'prisme', 'pyramide'].filter(function (k) { return k !== type; });
    var NOMS = K.NOMS, why = function (k) {
      if (k === 'cube') return type === 'prisme' ? 'Un cube a six faces carrées&#8239;; ici, les deux bases sont des triangles&#8239;: ce n’est pas un cube.' : 'Les trois longueurs indiquées ne sont pas égales&#8239;: ce n’est pas un cube.';
      if (k === 'pave') return type === 'cube' ? 'Les trois longueurs sont égales&#8239;: toutes les faces sont des carrés, c’est un cube. En perspective cavalière, les fuyantes sont raccourcies, c’est pour cela qu’il paraît moins profond.' : 'Ses deux bases sont des triangles&#8239;: ce n’est pas un pavé droit (six rectangles).';
      if (k === 'prisme') return 'Le pavé droit et le cube sont des prismes droits particuliers, mais on te demande le nom le plus précis.';
      return 'Une pyramide n’a qu’une base et des faces triangulaires qui se rejoignent en un sommet. Ici, il y a deux bases parallèles.';
    };
    return { kind: 'choix', data: { niv: 8, q: 'nom', type: type, cotes: cotes.map(function (c) { return c[2]; }), maillage: K.maillageData(m) }, scene: { type: 'cav', mesh: m, lab: lab, cotes: cotes },
      intro: 'Ce solide est dessiné en perspective cavalière' + (type === 'prisme' ? '.' : ' (longueurs en centimètres).'), math: 'Quel est le nom le plus précis de ce solide&#8239;?',
      aide: 'Regarde les bases et lis les longueurs&#8239;: en perspective cavalière, les fuyantes ne sont pas en vraie grandeur.',
      bravo: type === 'cube' ? 'Trois longueurs égales&#8239;: c’est un cube.' : type === 'pave' ? 'Six faces rectangulaires de dimensions différentes&#8239;: c’est un pavé droit.' : 'Deux bases triangulaires parallèles et des faces latérales rectangulaires&#8239;: c’est un prisme droit.',
      chips: melange([{ h: NOMS[type], ok: true }].concat(melange(ch).slice(0, 3).map(function (k) { return { h: NOMS[k], ok: false, why: why(k) }; }))) };
  } };

  /* 9 · Patron et solide */
  function netData(net) { return { faces: net.faces.map(function (f) { return f.p.map(function (p) { return [K.r6(p[0]), K.r6(p[1])]; }); }), par: net.par.slice(), ch: net.ch.map(function (c) { return c ? [[K.r6(c[0][0]), K.r6(c[0][1])], [K.r6(c[1][0]), K.r6(c[1][1])]] : null; }) }; }
  function netPave(L, H, P) {
    for (var e = 0; e < 60; e++) { var m = C.pave(L, H, P), r = ri(0, 5), net = C.deplier(m, C.arbreAuHasard(m, r), r); if (C.patronSansChevauchement(net)) return net; }
    return null;
  }
  function fausseFace(net, autreLong) {                      // une face « feuille » reçoit une mauvaise longueur
    var feuilles = net.faces.map(function (f, i) { return i; }).filter(function (i) { return i > 0 && net.par.indexOf(i) < 0; });
    for (var e = 0; e < 30; e++) {
      var i = pick(feuilles), ch = net.ch[i], p = ch[0], q = ch[1], f = net.faces[i].p;
      var c = [0, 0]; f.forEach(function (pt) { c[0] += pt[0] / f.length; c[1] += pt[1] / f.length; });
      var u = [q[0] - p[0], q[1] - p[1]], Lu = Math.hypot(u[0], u[1]), n = [-u[1] / Lu, u[0] / Lu];
      if ((c[0] - p[0]) * n[0] + (c[1] - p[1]) * n[1] < 0) n = [-n[0], -n[1]];
      var b = Math.max.apply(null, f.map(function (pt) { return (pt[0] - p[0]) * n[0] + (pt[1] - p[1]) * n[1]; }));
      var nb2 = autreLong.filter(function (x) { return Math.abs(x - b) > 0.4; }); if (!nb2.length) continue;
      var b2 = pick(nb2), copie = JSON.parse(JSON.stringify({ faces: net.faces.map(function (ff) { return { p: ff.p, g: ff.g }; }), par: net.par, ch: net.ch, ang: net.ang }));
      copie.faces[i].p = [p, q, [q[0] + n[0] * b2, q[1] + n[1] * b2], [p[0] + n[0] * b2, p[1] + n[1] * b2]]; copie.sgn = [];
      if (C.patronSansChevauchement(copie)) return copie;
    }
    return null;
  }
  N[9] = { t: 'Patron et solide', g: function () {
    if (C.hasard() < 0.35) {                                   // reconnaître un patron de cube
      var bon = C.transformer(K.hexValide(), ri(0, 3), pile()), f1 = C.transformer(K.hexInvalide(), ri(0, 3), pile()), f2;
      do { f2 = C.transformer(K.hexInvalide(), ri(0, 3), pile()); } while (C.canon(f2) === C.canon(f1));
      var ch = melange([{ cases: bon, ok: true }, { cases: f1, ok: false }, { cases: f2, ok: false }]);
      return { kind: 'choix', data: { niv: 9, q: 'cube' }, scene: { type: 'solide', objs: [{ mesh: C.pave(2, 2, 2) }], cam: [-0.62, 0.42], tourne: true }, grille: true,
        intro: 'Didi veut fabriquer cette boîte en forme de cube.', math: 'Lequel de ces dessins est un <b>patron du cube</b>&#8239;?',
        aide: 'Un patron de cube est formé de 6 carrés&#8239;; deux faces opposées ne sont jamais côte à côte. 6 carrés accolés ne forment pas toujours un patron.',
        bravo: 'Ses 6 carrés se replient sur les 6 faces du cube.',
        chips: ch.map(function (c) { return { patronCases: c.cases, h: c.ok ? 'Patron de cube' : 'Autre dessin', ok: c.ok, data: JSON.stringify(c.cases), why: 'En pliant ce dessin, deux carrés arrivent sur la même face&#8239;: ce n’est pas un patron de cube.' }; }) };
    }
    var dims, e;
    do { dims = melange([1, 2, 3, 4]).slice(0, 3); } while (false);
    var L = dims[0], H = dims[1], P = dims[2];
    var bonNet = netPave(L, H, P), autre;
    for (e = 0; e < 20; e++) { var k = ri(0, 2), dd = [L, H, P]; dd[k] = pick([1, 2, 3, 4, 5].filter(function (x) { return dd.indexOf(x) < 0; })); autre = netPave(dd[0], dd[1], dd[2]); if (autre) break; }
    var faux = fausseFace(bonNet, [1, 2, 3, 4, 5]) || fausseFace(netPave(L, H, P), [1, 2, 3, 4, 5]);
    var ch2 = melange([{ net: bonNet, ok: true }, { net: autre, ok: false, why: 'Ce patron se replie bien en pavé, mais ce n’est pas le même&#8239;: compare les longueurs des rectangles avec celles du pavé.' },
      { net: faux, ok: false, why: 'Un rectangle n’a pas la bonne taille&#8239;: une fois plié, ses côtés ne tombent pas sur ceux des faces voisines. Deux arêtes qui se collent doivent avoir la même longueur.' }]);
    var m = C.pave(L, H, P);
    return { kind: 'choix', data: { niv: 9, q: 'pave', dims: [L, H, P] }, grille: true,
      scene: { type: 'solide', objs: [{ mesh: m }, cote(m, 0, 1, L + NB + 'cm'), cote(m, 1, 2, H + NB + 'cm'), cote(m, 1, 5, P + NB + 'cm')], cam: [-0.62, 0.42], tourne: true },
      intro: 'Voici un pavé droit de ' + L + NB + 'cm sur ' + H + NB + 'cm sur ' + P + NB + 'cm. Les patrons sont dessinés à la même échelle.',
      math: 'Lequel de ces dessins est un <b>patron de ce pavé</b>&#8239;?',
      aide: 'Le patron doit contenir 6 rectangles, deux à deux identiques&#8239;: ' + L + ' × ' + H + ', ' + L + ' × ' + P + ' et ' + H + ' × ' + P + '. Les côtés qui se collent ont la même longueur.',
      bravo: 'Il contient bien deux rectangles ' + L + ' × ' + H + ', deux ' + L + ' × ' + P + ' et deux ' + H + ' × ' + P + ', bien placés.',
      chips: ch2.map(function (c) { return { patronNet: c.net, h: c.ok ? 'Patron du pavé' : 'Autre dessin', ok: c.ok, why: c.why || '', data: JSON.stringify(netData(c.net)) }; }) };
  } };

  /* 10 · Le patron du cylindre */
  function netCylindre(r, h) {
    var n = 24, m = C.cylindre(r, h, n), par = m.F.map(function () { return null; }), racine = 2;
    par[racine] = -1;
    for (var i = 1; i <= n / 2; i++) par[2 + i] = 2 + i - 1;
    for (i = n - 1; i > n / 2; i--) par[2 + i] = 2 + ((i + 1) % n);
    par[0] = racine; par[1] = racine;
    var net = C.deplier(m, par, racine), f0 = net.faces[0].p, a = Math.atan2(f0[1][1] - f0[0][1], f0[1][0] - f0[0][0]);
    var ca = Math.cos(-a), sa = Math.sin(-a), rot = function (p) { return [p[0] * ca - p[1] * sa, p[0] * sa + p[1] * ca]; };
    net.faces.forEach(function (f) { f.p = f.p.map(rot); });                 // la bande du cylindre bien horizontale
    net.ch = net.ch.map(function (c) { return c ? c.map(rot) : c; });
    return net;
  }
  N[10] = { t: 'Le patron du cylindre', g: function () {
    var r = pick([1, 1.5, 2, 2.5, 3, 4, 5]), h = ri(2, 9), per = 2 * Math.PI * r, e;
    while (Math.abs(h - 2 * r) < 0.01) h = ri(2, 9);
    var m = C.cylindre(1, h / r > 3 ? 3 : Math.max(0.8, h / r));
    var scene = { type: 'solide', objs: [{ mesh: C.centrer(m) }], cam: [-0.5, 0.35], tourne: true, apres: { net: netCylindre(1, Math.min(3, Math.max(0.8, h / r))), deplier: true } };
    if (C.hasard() < 0.4) {
      var v = K.arrondi(per, 1);
      for (e = 0; e < 20 && !K.loinDuMilieu(per, 1); e++) { r = pick([1, 1.5, 2, 2.5, 3, 4, 5]); per = 2 * Math.PI * r; v = K.arrondi(per, 1); }
      return { kind: 'nombre', data: { niv: 10, q: 'longueur', r: r, h: h }, scene: scene,
        intro: 'Un cylindre de révolution a pour hauteur ' + nb(h) + NB + 'cm et pour base un disque de rayon ' + nb(r) + NB + 'cm.',
        math: 'Une dimension du rectangle de son patron est la hauteur. Quelle est l’<b>autre dimension</b>, arrondie au dixième&#8239;?', unite: 'cm', attendu: nb(v), calculatrice: true,
        aide: 'La longueur du rectangle s’enroule autour du disque de base&#8239;: c’est le <b>périmètre</b> du disque, 2 × π × r. Utilise la touche π de la calculatrice.',
        bravo: 'Longueur = 2 × π × ' + nb(r) + ' ≈ ' + nb(v) + NB + 'cm.',
        ok: function (s) { return egal(lire(s), v); },
        diag: function (s) { var x = lire(s); return (egal(x, 2 * r) ? '2 × r est le diamètre&#8239;: ' : egal(x, K.arrondi(Math.PI * r * r, 1)) ? 'π × r × r est l’aire du disque, pas son périmètre. ' : egal(x, K.arrondi(Math.PI * r, 1)) ? 'π × r n’est que la moitié du tour. ' : '') + 'La longueur est le périmètre du disque&#8239;: 2 × π × ' + nb(r) + ' ≈ ' + nb(v) + NB + 'cm.'; } };
    }
    var t2 = nb(K.arrondi(per, 2));
    var bonne = nb(h) + NB + 'cm et 2 × π × ' + nb(r) + ' ≈ ' + t2 + NB + 'cm';
    var ch = [{ h: bonne, ok: true },
      { h: nb(h) + NB + 'cm et 2 × ' + nb(r) + ' = ' + nb(2 * r) + NB + 'cm', ok: false, why: '2 × ' + nb(r) + ' est le diamètre du disque. La longueur du rectangle fait le tour du disque&#8239;: c’est son périmètre, 2 × π × r.' },
      { h: nb(h) + NB + 'cm et π × ' + nb(r) + ' × ' + nb(r) + ' ≈ ' + nb(K.arrondi(Math.PI * r * r, 2)) + NB + 'cm', ok: false, why: 'π × r × r est l’aire du disque (une aire, en cm²), pas une longueur. La longueur du rectangle est le périmètre du disque.' },
      { h: nb(r) + NB + 'cm et ' + nb(h) + NB + 'cm', ok: false, why: 'Le rayon n’est pas un côté du rectangle&#8239;: ses côtés sont la hauteur du cylindre et le périmètre du disque de base.' }];
    return { kind: 'choix', data: { niv: 10, q: 'dimensions', r: r, h: h }, scene: scene, long: true,
      intro: 'Un cylindre de révolution a pour hauteur ' + nb(h) + NB + 'cm et pour base un disque de rayon ' + nb(r) + NB + 'cm.',
      math: 'Quelles sont les dimensions du <b>rectangle</b> de son patron&#8239;?',
      aide: 'Le patron d’un cylindre est formé de deux disques et d’un rectangle&#8239;: une dimension est la hauteur, l’autre est le <b>périmètre</b> d’un disque de base.',
      bravo: 'Une dimension est la hauteur, l’autre le périmètre du disque&#8239;: 2 × π × ' + nb(r) + ' ≈ ' + t2 + NB + 'cm. Regarde le cylindre se dérouler&#8239;!',
      chips: melange(ch) };
  } };

  /* 11 · Volume du pavé et du cube */
  N[11] = { t: 'Volume du pavé et du cube', g: function () {
    var v = pick(['cube', 'pave', 'pave', 'mixte']), u = pick(['cm', 'm', 'dm']), L, l, h, V, txt, m, objs, det, conv = '';
    if (v === 'cube') {
      var c = pick([2, 3, 4, 5, 6, 10, 1.5, 2.5, 0.5, 1.2]); V = c * c * c; m = C.pave(2.4, 2.4, 2.4);
      txt = 'un cube d’arête ' + nb(c) + NB + u; det = '𝒱 = c × c × c = ' + nb(c) + ' × ' + nb(c) + ' × ' + nb(c) + ' = ' + nb(V) + NB + u + '³';
      objs = [{ mesh: m }, cote(m, 0, 1, nb(c) + NB + u)];
      return fin({ niv: 11, q: 'cube', c: c, u: u });
    }
    L = ri(3, 12); l = ri(2, 8); h = pick([ri(2, 9), ri(2, 9), ri(2, 9) + 0.5]);
    if (L === l) L++;
    var sc = 3 / Math.max(L, l, h); m = C.pave(L * sc, h * sc, l * sc);
    if (v === 'pave') {
      V = L * l * h; txt = 'un pavé droit de longueur ' + nb(L) + NB + u + ', de largeur ' + nb(l) + NB + u + ' et de hauteur ' + nb(h) + NB + u;
      det = '𝒱 = L × l × h = ' + nb(L) + ' × ' + nb(l) + ' × ' + nb(h) + ' = ' + nb(V) + NB + u + '³';
      objs = [{ mesh: m }, cote(m, 0, 1, nb(L) + NB + u), cote(m, 1, 2, nb(h) + NB + u), cote(m, 1, 5, nb(l) + NB + u)];
      return fin({ niv: 11, q: 'pave', L: L, l: l, h: h, u: u });
    }
    u = 'cm'; h = ri(2, 9); var hmm = h * 10; V = L * l * h;
    m = C.pave(L * sc, h * sc, l * sc);
    txt = 'un pavé droit de longueur ' + nb(L) + NB + 'cm, de largeur ' + nb(l) + NB + 'cm et de hauteur ' + nb(hmm) + NB + 'mm';
    conv = 'Attention&#8239;: les dimensions doivent être dans la même unité. ' + nb(hmm) + NB + 'mm = ' + nb(h) + NB + 'cm. ';
    det = conv + '𝒱 = ' + nb(L) + ' × ' + nb(l) + ' × ' + nb(h) + ' = ' + nb(V) + NB + 'cm³';
    objs = [{ mesh: m }, cote(m, 0, 1, nb(L) + NB + 'cm'), cote(m, 1, 2, nb(hmm) + NB + 'mm'), cote(m, 1, 5, nb(l) + NB + 'cm')];
    return fin({ niv: 11, q: 'mixte', L: L, l: l, hmm: hmm, u: 'cm' });
    function fin(data) {
      return { kind: 'nombre', data: data, scene: { type: 'solide', objs: objs, cam: [-0.6, 0.4], tourne: true },
        intro: 'Didi remplit des boîtes.', math: 'Calcule le volume d’' + txt + ', en ' + u + '³.', unite: u + '³', attendu: nb(V),
        aide: v === 'cube' ? 'Volume d’un cube d’arête c&#8239;: 𝒱 = c × c × c.' : 'Volume d’un pavé droit&#8239;: 𝒱 = L × l × h, avec les trois dimensions dans la <b>même unité</b>.',
        bravo: det + '.', ok: function (s) { return egal(lire(s), V); },
        diag: function (s) { var x = lire(s); return (v === 'mixte' && egal(x, L * l * hmm) ? 'Tu as multiplié des centimètres par des millimètres. ' : '') + (egal(x, v === 'cube' ? 3 * data.c : L + l + h) ? 'On ne fait pas une somme&#8239;: on multiplie. ' : '') + (v === 'cube' && egal(x, data.c * data.c) ? 'c × c est l’aire d’une face&#8239;; il faut encore multiplier par c. ' : '') + det + '.'; } };
    }
  } };

  /* 12 · Volume du prisme droit */
  N[12] = { t: 'Volume du prisme droit', g: function () {
    var t = pick(['rect', 'tri', 'maison']), H = ri(3, 12), base, B, txtB, det, data, sc;
    if (t === 'rect') { var a = ri(2, 8), b = ri(2, 8); B = a * b / 2; sc = 2.6 / Math.max(a, b); base = [[0, 0], [a * sc, 0], [0, b * sc]]; txtB = 'la base est un triangle rectangle dont les côtés de l’angle droit mesurent ' + a + NB + 'cm et ' + b + NB + 'cm'; det = 'Aire de la base&#8239;: ' + a + ' × ' + b + ' ÷ 2 = ' + nb(B) + NB + 'cm²'; data = { niv: 12, base: 'rect', a: a, b: b, H: H }; }
    else if (t === 'tri') { var bb = ri(3, 10), ht = ri(2, 8), pos = C.hasard() * 0.8 + 0.1; B = bb * ht / 2; sc = 2.8 / Math.max(bb, ht); base = [[0, 0], [bb * sc, 0], [bb * sc * pos, ht * sc]]; txtB = 'la base est un triangle de côté ' + bb + NB + 'cm et de hauteur relative à ce côté ' + ht + NB + 'cm'; det = 'Aire de la base&#8239;: ' + bb + ' × ' + ht + ' ÷ 2 = ' + nb(B) + NB + 'cm²'; data = { niv: 12, base: 'tri', b: bb, ht: ht, H: H }; }
    else { var w = pick([4, 6, 8, 10]), hr = ri(3, 8), h2 = ri(2, 5); B = w * hr + w * h2 / 2; sc = 2.8 / Math.max(w, hr + h2); base = [[0, 0], [w * sc, 0], [w * sc, hr * sc], [w * sc / 2, (hr + h2) * sc], [0, hr * sc]]; txtB = 'la base est formée d’un rectangle de ' + w + NB + 'cm sur ' + hr + NB + 'cm surmonté d’un triangle de base ' + w + NB + 'cm et de hauteur ' + h2 + NB + 'cm'; det = 'Aire de la base&#8239;: ' + w + ' × ' + hr + ' + ' + w + ' × ' + h2 + ' ÷ 2 = ' + nb(w * hr) + ' + ' + nb(w * h2 / 2) + ' = ' + nb(B) + NB + 'cm²'; data = { niv: 12, base: 'maison', w: w, hr: hr, h2: h2, H: H }; }
    var V = B * H, m = C.centrer(C.prisme(base, Math.min(3.4, Math.max(1.2, H * sc)), true)), teinte = m.F.map(function (f) { return f.base ? 'd' : null; });
    det += '. 𝒱 = aire de la base × hauteur = ' + nb(B) + ' × ' + H + ' = ' + nb(V) + NB + 'cm³';
    return { kind: 'nombre', data: data, scene: { type: 'solide', objs: [{ mesh: m, teinte: teinte }], cam: [-0.75, 0.35], tourne: true },
      intro: 'Ce prisme droit a ses bases en vert. Sa hauteur (la distance entre les bases) mesure ' + H + NB + 'cm.', math: 'Dans ce prisme droit, ' + txtB + '. Calcule son volume en cm³.',
      unite: 'cm³', attendu: nb(V), aide: 'Pour un prisme droit&#8239;: 𝒱 = aire d’une base × hauteur. Commence par l’aire de la base (aire d’un triangle&#8239;: côté × hauteur ÷ 2).',
      bravo: det + '.', ok: function (s) { return egal(lire(s), V); },
      diag: function (s) { var x = lire(s); return (egal(x, 2 * V) && t !== 'maison' ? 'Tu as oublié de diviser par 2 pour l’aire du triangle. ' : egal(x, B) ? 'Tu as calculé l’aire de la base seulement&#8239;: multiplie par la hauteur. ' : '') + det + '.'; } };
  } };

  /* 13 · Aire du disque et volume du cylindre */
  N[13] = { t: 'Disque et cylindre (avec π)', g: function () {
    var q = pick(['aire', 'vol', 'vol', 'volArr']), r = pick([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 1.5, 2.5]), diam = C.hasard() < 0.3, h = ri(2, 12), e;
    var donne = diam ? 'de diamètre ' + nb(2 * r) + NB + 'cm' : 'de rayon ' + nb(r) + NB + 'cm', rr = diam ? 'Le rayon est la moitié du diamètre&#8239;: r = ' + nb(r) + NB + 'cm. ' : '';
    var m = C.centrer(C.cylindre(1.1, Math.min(3, Math.max(0.8, 1.1 * h / r))));
    var scene = { type: 'solide', objs: [{ mesh: m }], cam: [-0.5, 0.42], tourne: true };
    if (q === 'aire') {
      var k = r * r;
      return { kind: 'nombre', pi: true, data: { niv: 13, q: 'aire', r: r, diam: diam }, scene: { type: 'disque' },
        intro: 'Valeur exacte avec π&#8239;: écris seulement le nombre devant π.', math: 'Calcule l’aire exacte d’un disque ' + donne + '.', unite: 'cm²', attendu: nb(k),
        aide: 'Aire d’un disque de rayon r&#8239;: 𝒜 = π × r × r. La valeur exacte s’écrit avec π, par exemple 16π.',
        bravo: rr + '𝒜 = π × ' + nb(r) + ' × ' + nb(r) + ' = ' + nb(k) + 'π' + NB + 'cm².', ok: function (s) { return egal(lire(s), k); },
        diag: function (s) { var x = lire(s); return (egal(x, 2 * r) ? 'π × 2 × r est le périmètre, pas l’aire. ' : egal(x, 4 * r * r) && diam ? 'Tu as pris le diamètre au lieu du rayon. ' : '') + rr + '𝒜 = π × ' + nb(r) + ' × ' + nb(r) + ' = ' + nb(k) + 'π' + NB + 'cm².'; } };
    }
    var kv = r * r * h, det = rr + '𝒱 = π × r × r × h = π × ' + nb(r) + ' × ' + nb(r) + ' × ' + h + ' = ' + nb(kv) + 'π' + NB + 'cm³';
    if (q === 'vol') return { kind: 'nombre', pi: true, data: { niv: 13, q: 'vol', r: r, diam: diam, h: h }, scene: scene,
      intro: 'Valeur exacte avec π&#8239;: écris seulement le nombre devant π.', math: 'Calcule le volume exact d’un cylindre de révolution ' + donne + ' et de hauteur ' + h + NB + 'cm.', unite: 'cm³', attendu: nb(kv),
      aide: 'Cylindre&#8239;: 𝒱 = aire d’une base × hauteur = π × r × r × h.', bravo: det + '.', ok: function (s) { return egal(lire(s), kv); },
      diag: function (s) { var x = lire(s); return (egal(x, r * r) ? 'Tu as l’aire de la base&#8239;: multiplie encore par la hauteur. ' : egal(x, 4 * r * r * h) ? 'Tu as pris le diamètre au lieu du rayon. ' : egal(x, 2 * r * h) ? 'π × 2 × r est le périmètre du disque, pas son aire. ' : '') + det + '.'; } };
    var V = Math.PI * r * r * h;
    for (e = 0; e < 30 && !K.loinDuMilieu(V, 1); e++) { h = ri(2, 12); V = Math.PI * r * r * h; kv = r * r * h; }
    var va = K.arrondi(V, 1); det = rr + '𝒱 = π × ' + nb(r) + ' × ' + nb(r) + ' × ' + h + ' = ' + nb(r * r * h) + 'π ≈ ' + nb(va) + NB + 'cm³';
    return { kind: 'nombre', data: { niv: 13, q: 'volArr', r: r, diam: diam, h: h }, scene: scene, calculatrice: true,
      intro: 'Utilise la touche π de ta calculatrice.', math: 'Calcule le volume d’un cylindre de révolution ' + donne + ' et de hauteur ' + h + NB + 'cm, arrondi au dixième de cm³.', unite: 'cm³', attendu: nb(va),
      aide: '𝒱 = π × r × r × h. Calcule la valeur exacte, puis arrondis au dixième seulement à la fin.', bravo: det + '.', ok: function (s) { return egal(lire(s), va); },
      diag: function (s) { var x = lire(s); return (egal(x, K.arrondi(3.14 * r * r * h, 1)) ? 'Avec 3,14 on obtient une valeur moins précise&#8239;: utilise la touche π. ' : egal(x, K.arrondi(V, 0)) || egal(x, K.arrondi(V, 2)) ? 'Attention à l’arrondi au dixième (un chiffre après la virgule). ' : '') + det + '.'; } };
  } };

  /* 14 · Volumes et capacités */
  var U = { 'm³': 1e6, 'dm³': 1e3, 'cm³': 1, 'L': 1e3, 'dL': 100, 'cL': 10, 'mL': 1 };
  N[14] = { t: 'Unités de volume et de capacité', g: function () {
    if (C.hasard() < 0.3) {
      var L = pick([30, 40, 50, 60, 80]), l = pick([20, 25, 30, 40]), h = pick([20, 25, 30, 35, 40]), V = L * l * h, cap = V / 1000, sc = 3 / L, m = C.pave(L * sc, h * sc, l * sc);
      var det = '𝒱 = ' + L + ' × ' + l + ' × ' + h + ' = ' + nb(V) + NB + 'cm³ = ' + nb(cap) + NB + 'dm³ = ' + nb(cap) + NB + 'L';
      return { kind: 'nombre', data: { niv: 14, q: 'aqua', L: L, l: l, h: h }, scene: { type: 'solide', objs: [{ mesh: m, teinte: m.F.map(function () { return 'a'; }) }, cote(m, 0, 1, L + NB + 'cm'), cote(m, 1, 2, h + NB + 'cm'), cote(m, 1, 5, l + NB + 'cm')], cam: [-0.6, 0.35], tourne: true },
        intro: 'L’aquarium de ' + pick(K.PRENOMS) + ' est un pavé droit de ' + L + NB + 'cm sur ' + l + NB + 'cm sur ' + h + NB + 'cm.', math: 'Quelle est sa capacité, en litres&#8239;?', unite: 'L', attendu: nb(cap),
        aide: 'Calcule le volume en cm³, puis convertis&#8239;: 1' + NB + 'dm³ = 1' + NB + '000' + NB + 'cm³ et 1' + NB + 'L = 1' + NB + 'dm³.',
        bravo: det + '.', ok: function (s) { return egal(lire(s), cap); },
        diag: function (s) { var x = lire(s); return (egal(x, V) ? 'Ça, ce sont des cm³ (des millilitres)&#8239;: divise par 1' + NB + '000 pour avoir des litres. ' : egal(x, V / 100) || egal(x, V / 10) ? 'Entre cm³ et dm³, on divise par 1' + NB + '000. ' : '') + det + '.'; } };
    }
    var de, vers, v, res, e;
    for (e = 0; e < 200; e++) {
      de = pick(Object.keys(U)); vers = pick(Object.keys(U)); if (de === vers || U[de] === U[vers] && C.hasard() < 0.7) continue;
      v = pick([1, 2.5, 0.75, 12, 232.4, 56.78, 0.3, 1500, 45, 3.2, 0.06, 7, 250, 18.5]); res = K.r6(v * U[de] / U[vers]);
      if (res >= 0.001 && res <= 1e7 && Math.abs(res * 1e4 - Math.round(res * 1e4)) < 1e-6) break;
    }
    var cvt = function (a) { return U[a] >= 1000 ? (a === 'L' ? '1' + NB + 'L = 1' + NB + 'dm³' : '') : ''; };
    var det2 = nb(v) + NB + de + ' = ' + nb(res) + NB + vers + ' (car 1' + NB + de + ' = ' + nb(U[de] / U[vers]) + NB + vers + ')';
    return { kind: 'nombre', data: { niv: 14, q: 'conv', v: v, de: de, vers: vers }, scene: { type: 'tableau' },
      intro: 'Utilise le tableau de conversion.', math: 'Convertis&#8239;: ' + nb(v) + NB + de + ' = … ' + vers, unite: vers, attendu: nb(res),
      aide: 'Entre deux unités de volume voisines (m³, dm³, cm³), on multiplie ou on divise par 1' + NB + '000. Entre deux unités de capacité voisines, par 10. 1' + NB + 'L = 1' + NB + 'dm³ et 1' + NB + 'mL = 1' + NB + 'cm³.' + (cvt(de) ? '' : ''),
      bravo: det2 + '.', ok: function (s) { return egal(lire(s), res); },
      diag: function (s) { var x = lire(s); var f = U[de] / U[vers]; return (egal(x, v / f) ? 'Tu as converti dans le mauvais sens. ' : (egal(x * 10, res) || egal(x, res * 10)) && (de.indexOf('³') > 0) !== (vers.indexOf('³') > 0) ? 'Attention au passage entre litres et dm³&#8239;: 1' + NB + 'L = 1' + NB + 'dm³. ' : '') + det2 + '.'; } };
  } };

  window.CK_PACKS.push({ classe: '5e', ch: 'B6', titre: 'Représentation de l’espace', url: '/5e/b6/', niv: [8, 9, 10, 11, 12, 13, 14], ami: 'didi' });
  window.CKN.cote = cote; window.CKN.netData = netData; window.CKN.lettres = lettres;
}());
