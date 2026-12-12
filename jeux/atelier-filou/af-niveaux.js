/* af-niveaux.js — L'Atelier de Filou : les niveaux, rangés par chapitre (pack) et par classe.
   Chaque pack ne mobilise QUE les notions et le vocabulaire de son cours :
     6e G1 (programme de 6e 2025) : milieu, symétrique d'un point par rapport à une droite, médiatrice (équidistance),
       cercle, triangles rectangle et isocèle, rectangle, carré, axes de symétrie ;
     5e B2, B3, B4, B5 ; 4e D2 ; 3e D2 (cycle 4 2026, BO n° 10 du 5 mars 2026) : symétrie axiale sur quadrillage (axe en diagonale),
       demi-tour, centre de symétrie ; angles alternes-internes et correspondants, parallèles ; hauteurs, médianes, cercle circonscrit ;
       parallélogrammes et parallélogrammes particuliers ; translation (4e) ; vecteurs égaux, opposé, nul, somme, Chasles (3e).
     Aucune rotation (hors programme du collège 2026).
   Une question est un objet :
     kind     'placer' (déplacer des points sur la planche) | 'choix' (puces)
     intro    petite phrase d'ambiance ; math : la consigne mathématique (dans <span id="af-math">, relue par les tests)
     fig      { pts:[{nom,p}], droites:[{nom,a,b,cls}], segs:[{a,b,cls}], polys:[{noms|pts,cls}], vecs:[{a,b,nom}], angles:[{s,a,b,cls,num}], cercles:[{c,r2}] }
              (segs et polys peuvent citer des points mobiles : ils suivent le doigt)
     mobiles  noms des points à déplacer ; sol : une solution { nom: [x, y] } ; ok(pos) ; diag(pos) : explication d'une réponse fausse
     apres    figure ajoutée après la réponse (traits de construction) ; chips [{h, ok, why}] ; aide : rappel du cours. */
(function () {
  'use strict';
  var A_ = window.AF, C = A_.COLS, R = A_.LIGNES,
    ri = A_.ri, pick = A_.pick, melange = A_.melange, pile = A_.pile, hasard = A_.hasard,
    add = A_.add, sub = A_.sub, mul = A_.mul, neg = A_.neg, eq = A_.eq, dot = A_.dot, det = A_.det, d2 = A_.d2, perp = A_.perp,
    reduit = A_.reduit, alignes = A_.alignes, surSegment = A_.surSegment, sym = A_.sym, trans = A_.trans, refl = A_.refl, reflEgal = A_.reflEgal,
    dedans = A_.dedans, tousDedans = A_.tousDedans, distincts = A_.distincts, aire2 = A_.aire2, deplT = A_.deplT, car = A_.car, PRENOMS = A_.PRENOMS;
  var P = '′';                                         // prime typographique : A′
  var HV = [[1, 0], [0, 1]], DIAG = [[1, 1], [1, -1]], OBL = [[2, 1], [1, 2], [2, -1], [1, -2], [3, 1], [1, 3], [3, -1], [1, -3]];

  function essayer(f) { for (var i = 0; i < 4000; i++) { var q = f(); if (q) return q; } throw new Error('tirage impossible'); }
  function pt(x, y) { return [x, y]; }
  function alea() { return [ri(1, C - 1), ri(1, R - 1)]; }
  function m(h) { return '<span id="af-math">' + h + '</span>'; }
  function vec(n) { return '<span class="vec">' + n + '</span>'; }
  function prenom() { return pick(PRENOMS); }
  function angleOK(u, w) { var s = Math.abs(det(u, w)) / Math.sqrt(dot(u, u) * dot(w, w)); return s >= 0.42; }  // au moins 25°
  function triangle(x0, x1, y0, y1) {
    var t = [pt(ri(x0, x1), ri(y0, y1)), pt(ri(x0, x1), ri(y0, y1)), pt(ri(x0, x1), ri(y0, y1))];
    if (!distincts(t) || Math.abs(aire2(t)) < 6) return null;
    if (d2(t[0], t[1]) < 4 || d2(t[1], t[2]) < 4 || d2(t[0], t[2]) < 4) return null;
    return t;
  }
  function quadri() {                                  // quadrilatère convexe (non croisé), côtés d'au moins 2 carreaux
    var t = [alea(), alea(), alea(), alea()]; if (!distincts(t)) return null;
    var s1 = det(sub(t[1], t[0]), sub(t[2], t[1]));
    for (var i = 0; i < 4; i++) { if (det(sub(t[(i + 1) % 4], t[i]), sub(t[(i + 2) % 4], t[(i + 1) % 4])) * s1 <= 0) return null; if (d2(t[i], t[(i + 1) % 4]) < 4) return null; }
    if (Math.abs(aire2(t)) < 10) return null;
    return t;
  }
  function ptsDe(noms, coords) { return noms.map(function (n, i) { return { nom: n, p: coords[i] }; }); }
  function surLigne(a, b, p) { return det(sub(b, a), sub(p, a)) === 0; }
  function cote(a, b, p) { var s = det(sub(b, a), sub(p, a)); return s > 0 ? 1 : s < 0 ? -1 : 0; }

  /* ======================= explications communes ======================= */
  function estHV(a, b) { return a[0] === b[0] || a[1] === b[1]; }
  function diagAxe(nA, A, nP, X, a, b, nomD) {
    nomD = nomD || '(d)';
    if (surLigne(a, b, A)) return 'Le point ' + nA + ' est sur la droite ' + nomD + '&#8239;: il est son propre symétrique, donc ' + nP + ' est au même endroit que ' + nA + '.';
    var sA = cote(a, b, A), sX = cote(a, b, X), u = sub(b, a);
    if (sX === 0) return nP + ' ne doit pas être sur la droite ' + nomD + '&#8239;: seuls les points de l’axe sont leur propre symétrique.';
    if (sX === sA) return nP + ' doit être de l’<b>autre côté</b> de la droite ' + nomD + ' que ' + nA + '.';
    if (dot(sub(X, A), u) !== 0) return 'Le segment [' + nA + nP + '] doit être <b>perpendiculaire</b> à ' + nomD + (estHV(a, b) ? '&#8239;: ' + nP + ' reste sur la même ligne du quadrillage que ' + nA + '.' : '&#8239;: sur le quadrillage, on suit la diagonale des carreaux qui coupe l’axe à angle droit.');
    var t = 'Bonne direction, mais ' + nA + ' et ' + nP + ' doivent être à la <b>même distance</b> de ' + nomD + '&#8239;: ' + nomD + ' est la médiatrice de [' + nA + nP + '].';
    if (estHV(a, b)) {
      var da = Math.abs(a[0] === b[0] ? A[0] - a[0] : A[1] - a[1]), dx = Math.abs(a[0] === b[0] ? X[0] - a[0] : X[1] - a[1]);
      t += ' ' + nA + ' est à ' + car(da) + ' de l’axe, ton point à ' + car(dx) + '.';
    }
    return t;
  }
  function diagCentre(nA, A, nP, X, nO, O) {
    var u = sub(O, A), w = sub(X, O);
    if (eq(O, A)) return nA + ' est le centre&#8239;: il est son propre symétrique.';
    if (det(u, w) === 0 && dot(u, w) > 0) return 'Bonne direction&#8239;! Mais ' + nO + ' doit être le <b>milieu</b> de [' + nA + nP + ']&#8239;: ' + nO + nP + ' doit être égal à ' + nO + nA + '.';
    if (X[1] === A[1] && X[0] === 2 * O[0] - A[0] || X[0] === A[0] && X[1] === 2 * O[1] - A[1]) return 'Ça, c’est un pliage (symétrie axiale)&#8239;! Le demi-tour fait passer de l’autre côté de ' + nO + ' <b>en ligne droite</b>.';
    return nO + ' doit être le <b>milieu</b> de [' + nA + nP + ']&#8239;: de ' + nA + ' à ' + nO + ', on fait ' + deplT(u) + '&#8239;; refais le même déplacement à partir de ' + nO + '.';
  }
  function diagTrans(nC, Cc, nD, X, phraseVec, v) {
    var w = sub(X, Cc);
    if (eq(w, neg(v))) return 'Tu as glissé dans le <b>mauvais sens</b>&#8239;: ' + phraseVec + '.';
    if (det(w, v) === 0 && dot(w, v) > 0) return 'Bonne direction et bon sens, mais pas la bonne <b>longueur</b>&#8239;: ' + nC + nD + ' doit être égal à la longueur de la flèche.';
    return 'La flèche fait ' + deplT(v) + '&#8239;: fais le <b>même déplacement</b> à partir de ' + nC + '.';
  }
  function premierFaux(noms, pos, sol) { for (var i = 0; i < noms.length; i++) if (!eq(pos[noms[i]], sol[noms[i]])) return noms[i]; return null; }
  function okSol(noms, sol) { return function (pos) { return noms.every(function (n) { return eq(pos[n], sol[n]); }); }; }

  /* axe vertical ou horizontal (axe complet) */
  function axeHV(vert) { if (vert) { var k = ri(4, 8); return { a: pt(k, 0), b: pt(k, R), k: k, vert: true }; } var j = ri(3, 7); return { a: pt(0, j), b: pt(C, j), k: j, vert: false }; }
  function axeDiag() {                                  // y = x + c ou y = −x + c, qui traverse bien la planche
    var s = pile() ? 1 : -1, c = s > 0 ? ri(-4, 2) : ri(8, 14);
    var p0 = s > 0 ? pt(0, c) : pt(0, c), p1 = s > 0 ? pt(C, C + c) : pt(C, c - C);
    return { a: p0, b: p1, diag: true };
  }

  /* ======================= 6e G1 ======================= */
  function n1() {                                       // milieu
    return essayer(function () {
      var A = alea(), dx = 2 * ri(-5, 5), dy = 2 * ri(-4, 4);
      if (hasard() < 0.35) { if (pile()) dx = 0; else dy = 0; }
      if (Math.abs(dx) + Math.abs(dy) < 4) return null;
      var B = add(A, pt(dx, dy)); if (!dedans(B)) return null;
      var I = pt(A[0] + dx / 2, A[1] + dy / 2), v = sub(B, A);
      return { kind: 'placer', math: m('Place le point I, milieu du segment [AB].'),
        fig: { pts: ptsDe(['A', 'B'], [A, B]), segs: [{ a: 'A', b: 'B' }] }, mobiles: ['I'], sol: { I: I },
        ok: function (s) { return eq(s.I, I); },
        diag: function (s) {
          var X = s.I;
          if (surSegment(X, A, B)) return 'I est bien sur le segment [AB], mais IA et IB ne sont pas égales&#8239;: I est plus près de ' + (d2(X, A) < d2(X, B) ? 'A' : 'B') + '.';
          return 'Le milieu est <b>sur</b> le segment [AB], à la même distance de A et de B. De A à B, on fait ' + deplT(v) + '&#8239;: la moitié, c’est ' + deplT(pt(v[0] / 2, v[1] / 2)) + '.';
        },
        aide: 'Le milieu I de [AB] est le point de [AB] tel que IA = IB. Compte les carreaux de A à B (horizontalement et verticalement), puis prends la moitié de chaque nombre.' };
    });
  }
  function symAxeQ(axe, figure, intro) {                // symétrique d'un point ou d'une figure par rapport à (d)
    var noms = figure.noms, img = noms.map(function (n) { return n + P; }), sol = {};
    figure.coords.forEach(function (p, i) { sol[img[i]] = refl(p, axe.a, axe.b); });
    var un = noms.length === 1;
    var fig = { pts: ptsDe(noms, figure.coords), droites: [{ nom: '(d)', a: axe.a, b: axe.b, cls: 'axe' }], segs: [], polys: [] };
    if (!un) { fig.polys.push({ noms: noms, cls: 'fig' }); fig.polys.push({ noms: img, cls: 'img' }); }
    return { kind: 'placer', intro: intro,
      math: m(un ? 'Place le point ' + img[0] + ', symétrique du point ' + noms[0] + ' par rapport à la droite (d).'
        : 'Construis la figure ' + img.join('') + ', symétrique de la figure ' + noms.join('') + ' par rapport à la droite (d).'),
      fig: fig, mobiles: img, sol: sol, ok: okSol(img, sol),
      diag: function (s) { var f = premierFaux(img, s, sol), i = img.indexOf(f); return (un ? '' : 'Regarde le point ' + f + '. ') + diagAxe(noms[i], figure.coords[i], f, s[f], axe.a, axe.b); },
      apres: { segs: noms.map(function (n, i) { return { pa: figure.coords[i], pb: sol[img[i]], cls: 'aide' }; }) },
      aide: axe.diag ? 'Sur quadrillage, quand l’axe suit la diagonale des carreaux, la perpendiculaire à l’axe suit l’<b>autre diagonale</b>&#8239;: compte les diagonales de carreaux jusqu’à l’axe, puis autant de l’autre côté.'
        : 'Le symétrique de A par rapport à (d) est le point A′ tel que (d) soit la médiatrice de [AA′]. Sur quadrillage&#8239;: compte les carreaux de A jusqu’à (d), perpendiculairement, puis autant de l’autre côté.' };
  }
  function n2() {
    return essayer(function () {
      var axe = axeHV(pile()), A = alea();
      if (hasard() < 0.12) { if (axe.vert) A[0] = axe.k; else A[1] = axe.k; }
      var Ap = refl(A, axe.a, axe.b); if (!dedans(Ap)) return null;
      if (!eq(A, Ap) && d2(A, Ap) < 4) return null;
      return symAxeQ(axe, { noms: ['A'], coords: [A] });
    });
  }
  function figureCote(axe, n) {                         // n sommets d'un même côté de l'axe (au plus un sur l'axe)
    var t = [], surAxe = 0;
    for (var i = 0; i < n; i++) {
      var p = alea(), s = cote(axe.a, axe.b, p);
      if (s === 0) surAxe++;
      t.push(p);
    }
    if (surAxe > 1) return null;
    var cs = t.map(function (p) { return cote(axe.a, axe.b, p); }).filter(function (s) { return s; });
    if (!cs.every(function (s) { return s === cs[0]; })) return null;
    if (!distincts(t) || Math.abs(aire2(t)) < 6) return null;
    for (var j = 0; j < n; j++) if (d2(t[j], t[(j + 1) % n]) < 4) return null;
    if (n === 4) {                                       // quadrilatère non croisé
      var s1 = det(sub(t[1], t[0]), sub(t[2], t[1])), ok = true;
      for (var k = 0; k < 4; k++) { var sk = det(sub(t[(k + 1) % 4], t[k]), sub(t[(k + 2) % 4], t[(k + 1) % 4])); if (sk * s1 <= 0) ok = false; }
      if (!ok) return null;
    }
    var im = t.map(function (p) { return refl(p, axe.a, axe.b); });
    if (!im.every(function (p) { return p && dedans(p); })) return null;
    return t;
  }
  var NOMS3 = [['A', 'B', 'C'], ['E', 'F', 'G'], ['R', 'S', 'T'], ['K', 'L', 'M']], NOMS4 = [['A', 'B', 'C', 'D'], ['E', 'F', 'G', 'H'], ['K', 'L', 'M', 'N']];
  var INTRO_MIROIR = [' a posé un miroir le long de la droite (d). Que voit-on dans le miroir&#8239;?', ' plie sa feuille le long de la droite (d) pour décalquer la figure.', ' a commencé un motif&#8239;: à toi de le compléter par symétrie.'];
  function n3() {
    var n = hasard() < 0.6 ? 3 : 4;
    return essayer(function () {
      var axe = axeHV(pile()), t = figureCote(axe, n); if (!t) return null;
      return symAxeQ(axe, { noms: pick(n === 3 ? NOMS3 : NOMS4), coords: t }, prenom() + pick(INTRO_MIROIR));
    });
  }
  function n4() {
    if (pile()) return essayer(function () {               // médiatrice
      var A = alea(), dx = 2 * ri(-4, 4), dy = 2 * ri(-3, 3); if (Math.abs(dx) + Math.abs(dy) < 4) return null;
      var B = add(A, pt(dx, dy)); if (!dedans(B)) return null;
      var M0 = pt(A[0] + dx / 2, A[1] + dy / 2), w = reduit(perp(pt(dx, dy))), autres = [];
      for (var k = -12; k <= 12; k++) { var X = add(M0, mul(w, k)); if (k && A_.dansPlanche(X)) autres.push(X); }
      if (autres.length < 2) return null;
      var solM = pick(autres);
      return { kind: 'placer', intro: 'Filou cherche un endroit pour planter un clou qui soit aussi loin de A que de B.',
        math: m('Place un point M, différent du milieu de [AB], à la même distance de A et de B.'),
        fig: { pts: ptsDe(['A', 'B'], [A, B]), segs: [{ a: 'A', b: 'B' }] }, mobiles: ['M'], sol: { M: solM },
        ok: function (s) { return d2(s.M, A) === d2(s.M, B) && !eq(s.M, M0); },
        diag: function (s) { if (eq(s.M, M0)) return 'C’est le milieu de [AB]&#8239;: il est bien à la même distance de A et de B, mais on t’en demande un <b>autre</b>.'; return 'M n’est pas à la même distance de A et de B. Les points à égale distance de A et de B sont sur la <b>médiatrice</b> de [AB]&#8239;: la droite perpendiculaire à [AB] qui passe par son milieu.'; },
        apres: { droites: [{ a: M0, b: add(M0, w), cls: 'aide' }] },
        aide: 'Propriété de la médiatrice&#8239;: si un point est sur la médiatrice de [AB], alors il est à la même distance de A et de B. Si un point est à la même distance de A et de B, alors il est sur la médiatrice de [AB] (la droite perpendiculaire à [AB] en son milieu).' };
    });
    return essayer(function () {                          // cercle
      var O = alea(), v = pick([[3, 4], [4, 3], [0, 3], [3, 0], [1, 2], [2, 1], [1, 3], [3, 1], [2, 3], [3, 2], [4, 0], [0, 4]]);
      v = pt(pile() ? v[0] : -v[0], pile() ? v[1] : -v[1]);
      var A = add(O, v); if (!dedans(A)) return null;
      var r2 = dot(v, v), autres = [];
      for (var x = 0; x <= C; x++) for (var y = 0; y <= R; y++) { var X = pt(x, y); if (d2(X, O) === r2 && !eq(X, A)) autres.push(X); }
      if (autres.length < 3) return null;
      return { kind: 'placer', intro: 'Filou a tendu un élastique en rond autour du clou O.',
        math: m('Place un point M du cercle de centre O qui passe par A, différent de A.'),
        fig: { pts: ptsDe(['O', 'A'], [O, A]), cercles: [{ c: O, r2: r2 }], segs: [{ a: 'O', b: 'A', cls: 'rayon' }] }, mobiles: ['M'], sol: { M: pick(autres) },
        ok: function (s) { return d2(s.M, O) === r2 && !eq(s.M, A); },
        diag: function (s) { if (eq(s.M, A)) return 'C’est le point A lui-même&#8239;: choisis un autre point du cercle.'; return 'OM doit être égal à OA, le rayon. De O à A, on fait ' + deplT(v) + '&#8239;: essaie un déplacement du même genre dans une autre direction (en échangeant ou en changeant les sens).'; },
        aide: 'Le cercle de centre O de rayon r est formé de <b>tous</b> les points situés à la distance r de O. Un point M est sur ce cercle quand OM = OA.' };
    });
  }
  function n5() {
    var t = pick(['rect-en', 'iso-en', 'rectangle', 'carre']);
    if (t === 'rect-en' || t === 'iso-en') return essayer(function () {
      var A = alea(), u = pick(HV.concat(OBL, DIAG)), k = ri(1, 3); if (u[0] * k > 6 || u[1] * k > 6) return null;
      u = mul(pt(pile() ? u[0] : -u[0], pile() ? u[1] : -u[1]), k); if (dot(u, u) < 4) return null;
      var B = add(A, u); if (!dedans(B)) return null;
      var sols = [];
      for (var x = 0; x <= C; x++) for (var y = 0; y <= R; y++) {
        var X = pt(x, y);
        if (t === 'rect-en' ? !eq(X, A) && dot(sub(X, A), u) === 0 : d2(X, A) === dot(u, u) && det(u, sub(X, A)) !== 0) sols.push(X);
      }
      if (sols.length < 2) return null;
      var okf = t === 'rect-en' ? function (s) { return !eq(s.C, A) && dot(sub(s.C, A), u) === 0; } : function (s) { return d2(s.C, A) === dot(u, u) && det(u, sub(s.C, A)) !== 0; };
      return { kind: 'placer', intro: prenom() + ' tend un élastique sur trois clous pour former un triangle.',
        math: m('Place le point C pour que le triangle ABC soit ' + (t === 'rect-en' ? 'rectangle' : 'isocèle') + ' en A.'),
        fig: { pts: ptsDe(['A', 'B'], [A, B]), polys: [{ noms: ['A', 'B', 'C'], cls: 'img' }] }, mobiles: ['C'], sol: { C: pick(sols) }, ok: okf,
        diag: t === 'rect-en' ? function (s) { if (eq(s.C, A)) return 'C ne peut pas être sur A.'; return 'L’angle en A n’est pas droit&#8239;: la droite (AC) doit être <b>perpendiculaire</b> à (AB). Vérifie avec le coin d’un carreau (ou ton équerre).'; }
          : function (s) { if (det(u, sub(s.C, A)) === 0 && d2(s.C, A) === dot(u, u)) return 'A, B et C sont alignés&#8239;: ce n’est pas un vrai triangle.'; return 'Un triangle isocèle en A a deux côtés égaux&#8239;: AC doit être égal à AB. De A à B, on fait ' + deplT(u) + '&#8239;: fais un déplacement de même longueur dans une autre direction.'; },
        aide: t === 'rect-en' ? 'Un triangle rectangle en A a un <b>angle droit</b> en A&#8239;: (AC) est perpendiculaire à (AB).' : 'Un triangle isocèle en A a <b>deux côtés égaux</b>&#8239;: AB = AC.' };
    });
    return essayer(function () {
      var B = alea(), u = pick(HV.concat(OBL, DIAG)), k = ri(1, 3); u = mul(pt(pile() ? u[0] : -u[0], pile() ? u[1] : -u[1]), k);
      if (Math.abs(u[0]) > 6 || Math.abs(u[1]) > 6 || dot(u, u) < 4) return null;
      var w = reduit(perp(u)), kk = t === 'carre' ? (pile() ? 1 : -1) * k * (dot(w, w) === dot(reduit(u), reduit(u)) ? 1 : 0) : (pile() ? 1 : -1) * ri(1, 3);
      if (!kk) return null;
      var v = t === 'carre' ? (pile() ? perp(u) : neg(perp(u))) : mul(w, kk);
      if (t === 'rectangle' && dot(v, v) === dot(u, u)) return null;
      var A = add(B, u), Cc = add(B, v), D = add(A, v);
      if (!tousDedans([A, Cc, D])) return null;
      var nom = t === 'carre' ? 'un carré' : 'un rectangle';
      return { kind: 'placer', intro: 'Filou a planté trois clous. Il en manque un pour finir la figure.',
        math: m('Place le point D pour que ABCD soit ' + nom + '.'),
        fig: { pts: ptsDe(['A', 'B', 'C'], [A, B, Cc]), segs: [{ a: 'A', b: 'B' }, { a: 'B', b: 'C' }], polys: [{ noms: ['A', 'B', 'C', 'D'], cls: 'img' }] },
        mobiles: ['D'], sol: { D: D }, ok: function (s) { return eq(s.D, D); },
        diag: function (s) { return 'ABCD doit avoir <b>quatre angles droits</b>' + (t === 'carre' ? ' et quatre côtés égaux' : '') + '&#8239;: (AD) perpendiculaire à (AB) et (CD) perpendiculaire à (CB). Astuce&#8239;: pour aller de A à D, fais le même déplacement que de B à C (' + deplT(v) + ').'; },
        aide: t === 'carre' ? 'Un carré a 4 angles droits et 4 côtés égaux.' : 'Un rectangle a 4 angles droits.' };
    });
  }
  /* ---- axes de symétrie d'un polygone (calcul du jeu : médiatrices des paires de sommets, en coordonnées doublées) ---- */
  function aretes(t) { return t.map(function (p, i) { return [p, t[(i + 1) % t.length]]; }); }
  function estAxe(t, a, b) {                            // a, b : deux points (doublés ou non, même échelle que t)
    if (eq(a, b)) return false;
    var E = aretes(t);
    return E.every(function (e) {
      var p = A_.reflQ(e[0], a, b), q = A_.reflQ(e[1], a, b);
      function egal(r, s) { return r[0] === s[0] * r[2] && r[1] === s[1] * r[2]; }
      return E.some(function (f) { return egal(p, f[0]) && egal(q, f[1]) || egal(p, f[1]) && egal(q, f[0]); });
    });
  }
  function axesDe(t) {
    var T = t.map(function (p) { return mul(p, 2); }), axes = [];   // coordonnées doublées : les milieux sont entiers
    for (var i = 0; i < T.length; i++) for (var j = i + 1; j < T.length; j++) {
      var mid = mul(add(T[i], T[j]), 0.5), b = add(mid, perp(sub(T[j], T[i])));
      if (!estAxe(T, mid, b)) continue;
      var deja = axes.some(function (L) { return det(sub(L[1], L[0]), sub(b, mid)) === 0 && det(sub(L[1], L[0]), sub(mid, L[0])) === 0; });
      if (!deja) axes.push([mid, b]);
    }
    return axes;
  }
  function figureSym(cat) {
    var x0, y0, w, h, t;
    if (cat === 'rect') { w = ri(2, 7); h = ri(2, 6); if (w === h) return null; x0 = ri(1, C - 1 - w); y0 = ri(1, R - 1 - h); return [pt(x0, y0), pt(x0 + w, y0), pt(x0 + w, y0 + h), pt(x0, y0 + h)]; }
    if (cat === 'carre') {
      if (pile()) { w = ri(2, 6); x0 = ri(1, C - 1 - w); y0 = ri(1, R - 1 - w); return [pt(x0, y0), pt(x0 + w, y0), pt(x0 + w, y0 + w), pt(x0, y0 + w)]; }
      var u = pick([[2, 1], [1, 2], [3, 1], [1, 3], [3, 2], [2, 3]]), p0 = alea(), q = add(p0, u), r = add(q, perp(u)), s = add(p0, perp(u)); t = [p0, q, r, s];
      return tousDedans(t) ? t : null;
    }
    if (cat === 'iso') {
      if (pile()) { var k = ri(2, C - 2), a = ri(1, 4), y1 = ri(1, R - 1), y2 = ri(1, R - 1); if (Math.abs(y1 - y2) < 2) return null; t = [pt(k, y1), pt(k + a, y2), pt(k - a, y2)]; if (pile()) t = t.map(function (p) { return pt(p[1] + 1, p[0] - 1); }); return tousDedans(t) ? t : null; }
      var O = alea(), aa = ri(-1, 4), bb = ri(1, 5); if (aa === bb || Math.abs(aa - bb) < 2) return null; var sg = pile() ? 1 : -1;
      t = [O, add(O, pt(aa * sg, bb * sg)), add(O, pt(bb * sg, aa * sg))]; return tousDedans(t) && Math.abs(aire2(t)) >= 4 ? t : null;
    }
    if (cat === 'cerf') { var kx = ri(3, C - 3), a2 = ri(1, 3), y0b = ri(1, 3), y1b = y0b + ri(1, 3), y2b = y1b + ri(1, 5); if (y1b - y0b === y2b - y1b || y2b > R - 1) return null; t = [pt(kx, y0b), pt(kx + a2, y1b), pt(kx, y2b), pt(kx - a2, y1b)]; return tousDedans(t) ? t : null; }
    if (cat === 'maison') { w = 2 * ri(1, 3); h = ri(3, 6); var r0 = ri(1, h - 2); x0 = ri(1, C - 1 - w); y0 = ri(1, R - 1 - h); t = [pt(x0, y0 + h), pt(x0 + w, y0 + h), pt(x0 + w, y0 + r0), pt(x0 + w / 2, y0), pt(x0, y0 + r0)]; return tousDedans(t) ? t : null; }
    if (cat === 'hexa') { w = ri(4, 8); h = 2 * ri(1, 2); x0 = ri(1, C - 1 - w); y0 = ri(1, R - 1 - h); var e = ri(1, Math.floor((w - 1) / 2)); return [pt(x0, y0 + h / 2), pt(x0 + e, y0), pt(x0 + w - e, y0), pt(x0 + w, y0 + h / 2), pt(x0 + w - e, y0 + h), pt(x0 + e, y0 + h)]; }
    if (cat === 'zero') { t = [alea(), alea(), alea(), alea()]; if (!distincts(t)) return null; var s1 = det(sub(t[1], t[0]), sub(t[2], t[1])); for (var i = 0; i < 4; i++) if (det(sub(t[(i + 1) % 4], t[i]), sub(t[(i + 2) % 4], t[(i + 1) % 4])) * s1 <= 0) return null; if (Math.abs(aire2(t)) < 16) return null; return t; }
    return null;
  }
  function n6() {
    if (hasard() < 0.62) return essayer(function () {      // tracer un axe
      var t = figureSym(pick(['rect', 'carre', 'iso', 'cerf', 'maison', 'hexa'])); if (!t) return null;
      var ax = axesDe(t).map(function (L) { return [mul(L[0], 0.5), mul(L[1], 0.5)]; });
      var bons = [];                                     // axes qui passent par au moins deux nœuds de la planche
      ax.forEach(function (L) {
        var nds = []; for (var x = 0; x <= C; x++) for (var y = 0; y <= R; y++) { var X = pt(x, y); if (det(sub(L[1], L[0]), sub(X, L[0])) === 0) nds.push(X); }
        if (nds.length >= 2) bons.push(nds);
      });
      if (!bons.length) return null;
      var nb = pick(bons), Pp = nb[0], Qq = nb[nb.length - 1];
      return { kind: 'placer', intro: 'Filou veut plier la figure pour que les deux moitiés se superposent exactement.',
        math: m('Déplace les points P et Q pour tracer un axe de symétrie de la figure.'),
        fig: { polys: [{ pts: t, cls: 'fig' }], ligneMobile: ['P', 'Q'] }, mobiles: ['P', 'Q'], sol: { P: Pp, Q: Qq },
        ok: function (s) { return !eq(s.P, s.Q) && estAxe(t, s.P, s.Q); },
        diag: function (s) {
          if (eq(s.P, s.Q)) return 'P et Q sont au même endroit&#8239;: écarte-les pour tracer une droite.';
          return 'Si on plie le long de ta droite, les deux parties ne se superposent pas. Cherche une droite qui coupe la figure en deux moitiés qui sont «&#8239;en miroir&#8239;».';
        },
        apres: { droites: ax.map(function (L) { return { a: L[0], b: L[1], cls: 'aide' }; }) },
        aide: 'Une figure a un axe de symétrie quand on peut la plier le long de cette droite et que les deux parties se superposent. Un carré en a 4, un rectangle 2, un triangle isocèle 1.' };
    });
    return essayer(function () {                          // compter les axes
      var cat = pick(['zero', 'iso', 'cerf', 'maison', 'rect', 'hexa', 'carre']), t = figureSym(cat); if (!t) return null;
      var nAx = axesDe(t).length;
      var why = { 0: 'Aucun pliage ne superpose les deux parties de cette figure.', 1: 'Il n’y a qu’un pliage qui marche.', 2: 'Il y a deux pliages qui marchent.', 3: 'Compte encore les pliages possibles.', 4: 'Il y a quatre pliages qui marchent&#8239;: les deux diagonales et les deux droites qui passent par les milieux des côtés opposés.' };
      return { kind: 'choix', intro: 'Filou a tendu un élastique sur ses clous.',
        math: m('Combien d’axes de symétrie a cette figure&#8239;?'),
        fig: { polys: [{ pts: t, cls: 'fig' }] },
        chips: [0, 1, 2, 3, 4].map(function (k) { return { h: String(k), ok: k === nAx, why: why[nAx] }; }),
        apres: { droites: axesDe(t).map(function (L) { return { a: mul(L[0], 0.5), b: mul(L[1], 0.5), cls: 'aide' }; }) },
        aide: 'Imagine que tu plies la figure&#8239;: un axe de symétrie est un pli pour lequel les deux parties se superposent. Pense aussi aux diagonales.' };
    });
  }

  /* ======================= 5e B2 ======================= */
  function n7() {
    var n4 = hasard() < 0.7 ? 3 : 4, un = pile();
    return essayer(function () {
      var axe = axeDiag();
      if (un) {
        var A = alea(), Ap = refl(A, axe.a, axe.b); if (!Ap || !dedans(Ap) || eq(A, Ap) || d2(A, Ap) < 4) return null;
        return symAxeQ(axe, { noms: ['A'], coords: [A] });
      }
      var t = figureCote(axe, n4); if (!t) return null;
      return symAxeQ(axe, { noms: pick(n4 === 3 ? NOMS3 : NOMS4), coords: t }, prenom() + pick(INTRO_MIROIR));
    });
  }
  function centreQ(noms, coords, nO, O, intro) {
    var img = noms.map(function (n) { return n + P; }), sol = {}, un = noms.length === 1;
    coords.forEach(function (p, i) { sol[img[i]] = sym(p, O); });
    var fig = { pts: ptsDe(noms, coords).concat([{ nom: nO, p: O, centre: true }]), polys: [] };
    if (!un) { fig.polys.push({ noms: noms, cls: 'fig' }); fig.polys.push({ noms: img, cls: 'img' }); }
    return { kind: 'placer', intro: intro,
      math: m(un ? 'Place le point ' + img[0] + ', symétrique du point ' + noms[0] + ' par rapport au point ' + nO + '.' : 'Construis la figure ' + img.join('') + ', symétrique de la figure ' + noms.join('') + ' par rapport au point ' + nO + '.'),
      fig: fig, mobiles: img, sol: sol, ok: okSol(img, sol),
      diag: function (s) { var f = premierFaux(img, s, sol), i = img.indexOf(f); return (un ? '' : 'Regarde le point ' + f + '. ') + diagCentre(noms[i], coords[i], f, s[f], nO, O); },
      apres: { segs: coords.map(function (p, i) { return { pa: p, pb: sol[img[i]], cls: 'aide' }; }) },
      aide: 'A′ est le symétrique de A par rapport au point O quand <b>O est le milieu de [AA′]</b> (un demi-tour autour de O). Sur quadrillage&#8239;: compte le déplacement de A vers O, puis refais-le à partir de O.' };
  }
  function n8() {
    return essayer(function () {
      var A = alea(), O = alea(), Ap = sym(A, O); if (!dedans(Ap) || d2(A, O) < 2) return null;
      if (hasard() < 0.3) {                               // « symétrique du point A par rapport au point C » (comme dans le cours)
        var q = centreQ(['A'], [A], 'C', O); q.mobiles = ['D']; q.sol = { D: Ap };
        q.math = m('Place le point D, symétrique du point A par rapport au point C.');
        q.ok = function (s) { return eq(s.D, Ap); }; q.diag = function (s) { return diagCentre('A', A, 'D', s.D, 'C', O); };
        q.apres = { segs: [{ pa: A, pb: Ap, cls: 'aide' }] };
        return q;
      }
      return centreQ(['A'], [A], 'O', O, 'Filou fait faire un demi-tour au clou A autour du clou O.');
    });
  }
  function n9() {
    var n = hasard() < 0.7 ? 3 : 4;
    return essayer(function () {
      var O = alea(), t = n === 3 ? triangle(1, C - 1, 1, R - 1) : quadri();
      if (!t) return null;
      var im = t.map(function (p) { return sym(p, O); });
      if (!tousDedans(im) || t.some(function (p) { return eq(p, O); })) return null;
      if (!distincts(t.concat(im, [O]))) return null;
      return centreQ(pick(n === 3 ? NOMS3 : NOMS4), t, 'O', O, prenom() + ' fait faire un demi-tour à toute la figure autour du clou O.');
    });
  }
  function n10() {
    if (pile()) return essayer(function () {               // centre de la symétrie qui transforme F en F′
      var O = alea(), t = triangle(1, C - 1, 1, R - 1); if (!t) return null;
      var im = t.map(function (p) { return sym(p, O); }); if (!tousDedans(im) || !distincts(t.concat(im))) return null;
      if (t.some(function (p) { return d2(p, O) < 2; })) return null;
      var noms = pick(NOMS3), img = noms.map(function (n) { return n + P; });
      return { kind: 'placer', intro: 'Filou a fait faire un demi-tour à la figure, mais il a oublié où était le centre.',
        math: m('Place le point O, centre de la symétrie qui transforme la figure ' + noms.join('') + ' en la figure ' + img.join('') + '.'),
        fig: { pts: ptsDe(noms, t).concat(ptsDe(img, im)), polys: [{ noms: noms, cls: 'fig' }, { noms: img, cls: 'fig2' }] }, mobiles: ['O'], sol: { O: O },
        ok: function (s) { return eq(s.O, O); },
        diag: function (s) { return 'Le centre O doit être le <b>milieu</b> de [' + noms[0] + img[0] + '], de [' + noms[1] + img[1] + '] et de [' + noms[2] + img[2] + ']. Ton point n’est le milieu d’aucun de ces segments.'; },
        apres: { segs: t.map(function (p, i) { return { pa: p, pb: im[i], cls: 'aide' }; }) },
        aide: 'Dans une symétrie de centre O, O est le milieu du segment qui joint chaque point à son image. Trace (dans ta tête) [AA′] et prends son milieu.' };
    });
    return essayer(function () {                          // centre de symétrie d'un parallélogramme
      var A = alea(), Cc = alea(); if ((A[0] + Cc[0]) % 2 || (A[1] + Cc[1]) % 2 || d2(A, Cc) < 9) return null;
      var B = alea(), D = sub(add(A, Cc), B); if (!dedans(D) || Math.abs(det(sub(B, A), sub(D, A))) < 6) return null;
      if (!distincts([A, B, Cc, D])) return null;
      var O = pt((A[0] + Cc[0]) / 2, (A[1] + Cc[1]) / 2);
      return { kind: 'placer', intro: 'Filou a tendu un élastique en forme de parallélogramme.',
        math: m('Place le point O, centre de symétrie du parallélogramme ABCD.'),
        fig: { pts: ptsDe(['A', 'B', 'C', 'D'], [A, B, Cc, D]), polys: [{ noms: ['A', 'B', 'C', 'D'], cls: 'fig' }] }, mobiles: ['O'], sol: { O: O },
        ok: function (s) { return eq(s.O, O); },
        diag: function (s) { return 'Le centre de symétrie d’un parallélogramme est le point d’intersection de ses <b>diagonales</b> [AC] et [BD]&#8239;: c’est leur milieu commun.'; },
        apres: { segs: [{ pa: A, pb: Cc, cls: 'aide' }, { pa: B, pb: D, cls: 'aide' }] },
        aide: 'Le point d’intersection des diagonales d’un parallélogramme est son centre de symétrie&#8239;: chaque sommet a pour symétrique le sommet opposé.' };
    });
  }

  /* ======================= 5e B3 : angles ======================= */
  function rayon(u, s) { return mul(u, s); }
  function deuxDroitesEtSecante(par) {
    var u1 = pick(HV.concat(DIAG, OBL.slice(0, 4))), u2 = par ? u1 : pick(HV.concat(DIAG, OBL.slice(0, 4)));
    if (!par && det(u1, u2) === 0) return null;
    var w = pick(HV.concat(DIAG, OBL.slice(0, 4))); w = pt(pile() ? w[0] : -w[0], w[1]);
    if (!angleOK(u1, w) || !angleOK(u2, w)) return null;
    var k = dot(w, w) === 1 ? ri(3, 4) : dot(w, w) === 2 ? ri(2, 3) : 2;
    var E = alea(), F = add(E, mul(w, k)); if (!dedans(F)) return null;
    if (!dedans(add(E, u1)) && !dedans(sub(E, u1))) return null;
    if (!par) {                                          // les deux droites ne doivent pas se couper sur la planche
      var dd = det(u1, u2), t = det(sub(F, E), u2) / dd, I = add(E, mul(u1, t));
      if (I[0] > -3 && I[0] < C + 3 && I[1] > -3 && I[1] < R + 3) return null;
    }
    if (E[0] < 2 || E[0] > C - 2 || F[0] < 2 || F[0] > C - 2 || E[1] < 2 || E[1] > R - 2 || F[1] < 2 || F[1] > R - 2) return null;
    return { u1: u1, u2: u2, w: w, E: E, F: F };
  }
  function secteur(S, u, su, w, sw) { return { s: S, a: add(S, rayon(u, su)), b: add(S, rayon(w, sw)), su: su, sw: sw }; }
  function nomPaire(c, x, y) {                          // nom de la paire (x en E, y en F) — calcul du jeu
    if (eq(x.s, y.s)) return (x.su === y.su || x.sw === y.sw) ? 'adjacents' : 'opposés par le sommet';
    var intE = x.sw === 1, intF = y.sw === -1;
    var cE = Math.sign(det(c.w, rayon(c.u1, x.su))), cF = Math.sign(det(c.w, rayon(c.u2, y.su)));
    if (intE && intF && cE !== cF) return 'alternes-internes';
    if (intE !== intF && cE === cF) return 'correspondants';
    return null;
  }
  var NOMS_ANG = ['alternes-internes', 'correspondants', 'opposés par le sommet', 'adjacents'];
  function droitesFig(c) {
    return [{ nom: '(d)', a: c.E, b: add(c.E, c.u1), cls: 'd' }, { nom: '(d' + P + ')', a: c.F, b: add(c.F, c.u2), cls: 'd' }, { nom: '(s)', a: c.E, b: c.F, cls: 's' }];
  }
  function n11() {
    return essayer(function () {
      var c = deuxDroitesEtSecante(pile()); if (!c) return null;
      var SE = [], SF = [];
      [1, -1].forEach(function (a) { [1, -1].forEach(function (b) { SE.push(secteur(c.E, c.u1, a, c.w, b)); SF.push(secteur(c.F, c.u2, a, c.w, b)); }); });
      var cible = pick(NOMS_ANG), paires = [];
      var tous = SE.concat(SF);
      for (var i = 0; i < tous.length; i++) for (var j = i + 1; j < tous.length; j++) {
        var x = tous[i], y = tous[j], nm;
        if (eq(x.s, y.s)) nm = nomPaire(c, x, y); else { var xe = eq(x.s, c.E) ? x : y, yf = xe === x ? y : x; nm = nomPaire(c, xe, yf); }
        if (nm === cible) paires.push([x, y]);
      }
      var pr = pick(paires);
      var why = {
        'alternes-internes': 'Les deux angles n’ont pas le même sommet, ils sont <b>entre</b> (d) et (d′) et <b>de part et d’autre</b> de la sécante&#8239;: ils sont alternes-internes.',
        'correspondants': 'Les deux angles n’ont pas le même sommet, un seul est entre (d) et (d′), et ils sont <b>du même côté</b> de la sécante&#8239;: ils sont correspondants.',
        'opposés par le sommet': 'Les deux angles ont le même sommet et leurs côtés sont dans le prolongement l’un de l’autre&#8239;: ils sont opposés par le sommet.',
        'adjacents': 'Les deux angles ont le même sommet et un côté commun, et ils sont de part et d’autre de ce côté&#8239;: ils sont adjacents (et ici supplémentaires).' };
      return { kind: 'choix', intro: 'Filou a tendu deux élastiques, (d) et (d′), et un troisième qui les coupe&#8239;: la sécante (s).',
        math: m('Comment s’appellent les deux angles colorés&#8239;?'),
        fig: { droites: droitesFig(c), angles: [{ s: pr[0].s, a: pr[0].a, b: pr[0].b, cls: 'a1' }, { s: pr[1].s, a: pr[1].a, b: pr[1].b, cls: 'a2' }], pts: [{ nom: 'E', p: c.E, petit: true }, { nom: 'F', p: c.F, petit: true }] },
        chips: NOMS_ANG.map(function (nm) { return { h: nm, ok: nm === cible, why: why[cible] }; }),
        aide: 'Alternes-internes&#8239;: sommets différents, tous deux entre les droites, de part et d’autre de la sécante. Correspondants&#8239;: sommets différents, un seul entre les droites, du même côté de la sécante.' };
    });
  }
  function n12() {
    var perpV = hasard() < 0.4;
    return essayer(function () {
      var w = pick(HV.concat(DIAG, OBL.slice(0, 4))), u = perpV ? reduit(perp(w)) : pick(HV.concat(DIAG, OBL));
      if (!perpV && !angleOK(u, w)) return null;
      var E = alea(), k = ri(2, 4), F = add(E, mul(w, k)); if (!dedans(F)) return null;
      var sols = []; for (var x = 0; x <= C; x++) for (var y = 0; y <= R; y++) { var X = pt(x, y); if (!eq(X, F) && (perpV ? dot(sub(X, F), w) === 0 : det(sub(X, F), u) === 0)) sols.push(X); }
      if (sols.length < 2) return null;
      var dr = [{ nom: '(d)', a: E, b: add(E, u), cls: 'd' }, { nom: '(s)', a: E, b: F, cls: 's' }];
      return { kind: 'placer', intro: perpV ? 'La droite (d) est perpendiculaire à la sécante (s).' : 'Filou veut tendre un élastique qui ne croisera jamais (d).',
        math: m('Place le point G pour que la droite (FG) soit ' + (perpV ? 'perpendiculaire à la droite (s).' : 'parallèle à la droite (d).')),
        fig: { droites: dr, pts: [{ nom: 'E', p: E, petit: true }, { nom: 'F', p: F }], ligneMobile: ['F', 'G'] }, mobiles: ['G'], sol: { G: pick(sols) },
        ok: perpV ? function (s) { return !eq(s.G, F) && dot(sub(s.G, F), w) === 0; } : function (s) { return !eq(s.G, F) && det(sub(s.G, F), u) === 0; },
        diag: function (s) {
          if (eq(s.G, F)) return 'G est sur F&#8239;: écarte-le pour tracer une droite.';
          if (perpV) return '(FG) n’est pas perpendiculaire à (s). Sur (s), on fait ' + deplT(w) + '&#8239;: pour la perpendiculaire, échange les deux nombres et inverse un des sens (' + deplT(perp(w)) + ').';
          return '(FG) n’est pas parallèle à (d)&#8239;: les angles correspondants formés avec (s) ne seraient pas égaux. Sur (d), on fait ' + deplT(u) + '&#8239;: garde exactement ce même déplacement à partir de F.';
        },
        bravo: perpV ? '(FG) et (d) sont toutes les deux perpendiculaires à (s)&#8239;: elles sont donc <b>parallèles</b> entre elles.' : 'Les angles correspondants en E et en F sont égaux&#8239;: les droites sont parallèles.',
        aide: perpV ? 'Si deux droites sont perpendiculaires à une même droite, alors elles sont parallèles entre elles.' : 'Si deux droites coupées par une sécante forment des angles correspondants égaux, elles sont parallèles. Sur quadrillage&#8239;: on garde exactement le même déplacement en carreaux.' };
    });
  }
  function n13() {
    return essayer(function () {
      var c = deuxDroitesEtSecante(true); if (!c) return null;
      var red = secteur(c.E, c.u1, pile() ? 1 : -1, c.w, pile() ? 1 : -1), demande = red.sw === 1 && pile() ? 'alterne-interne' : 'correspondant';
      var SF = melange([[1, 1], [1, -1], [-1, 1], [-1, -1]]).map(function (z, i) { var sct = secteur(c.F, c.u2, z[0], c.w, z[1]); sct.num = i + 1; return sct; });
      var bon = SF.filter(function (y) { return nomPaire(c, red, y) === (demande === 'alterne-interne' ? 'alternes-internes' : 'correspondants'); });
      if (bon.length !== 1) return null;
      var ang = [{ s: red.s, a: red.a, b: red.b, cls: 'a1' }].concat(SF.map(function (y) { return { s: y.s, a: y.a, b: y.b, cls: 'num', num: y.num }; }));
      return { kind: 'choix', intro: 'Les élastiques (d) et (d′) sont parallèles et la sécante (s) les coupe en E et en F.',
        math: m('Les droites (d) et (d′) sont parallèles. Quel angle de sommet F est ' + demande + ' avec l’angle rouge&#8239;?'),
        fig: { droites: droitesFig(c), angles: ang, pts: [{ nom: 'E', p: c.E, petit: true }, { nom: 'F', p: c.F, petit: true }] },
        chips: [1, 2, 3, 4].map(function (k) { return { h: 'Angle ' + k, ok: k === bon[0].num, why: demande === 'alterne-interne' ? 'L’angle alterne-interne est entre les deux droites, de l’autre côté de la sécante.' : 'L’angle correspondant est du même côté de la sécante et «&#8239;à la même place&#8239;» par rapport à sa droite.' }; }),
        bravo: 'Comme (d) et (d′) sont parallèles, ces deux angles ont <b>la même mesure</b>.',
        aide: 'Si deux droites parallèles sont coupées par une sécante, deux angles alternes-internes ont la même mesure, et deux angles correspondants aussi.' };
    });
  }

  /* ======================= 5e B4 : triangles ======================= */
  function n14() {
    return essayer(function () {
      var u = pick(HV.concat(DIAG, OBL.slice(0, 4))), p = reduit(perp(u)), H = alea();
      var k1 = ri(-4, 4), k2 = ri(-4, 4), mm = (pile() ? 1 : -1) * ri(1, dot(p, p) > 2 ? 2 : 4);
      if (!k1 || !k2 || k1 === k2) return null;
      var B = add(H, mul(u, k1)), Cc = add(H, mul(u, k2)), A = add(H, mul(p, mm));
      if (!tousDedans([A, B, Cc]) || d2(B, Cc) < 9) return null;
      var dehors = k1 * k2 > 0;
      if (dehors && hasard() < 0.5) return null;
      return { kind: 'placer', intro: 'Filou veut tendre l’élastique de la hauteur issue de A.',
        math: m('Place le point H sur la droite (BC) pour que la droite (AH) soit la hauteur issue de A du triangle ABC.'),
        fig: { pts: ptsDe(['A', 'B', 'C'], [A, B, Cc]), polys: [{ noms: ['A', 'B', 'C'], cls: 'fig' }], droites: [{ a: B, b: Cc, cls: 'prolong' }], segs: [{ a: 'A', b: 'H', cls: 'img' }] }, mobiles: ['H'], sol: { H: H },
        ok: function (s) { return eq(s.H, H); },
        diag: function (s) {
          var X = s.H;
          if (!surLigne(B, Cc, X)) return 'H doit être <b>sur la droite (BC)</b>' + (dehors ? ' (ici, sur son prolongement)' : '') + '.';
          if ((B[0] + Cc[0]) === 2 * X[0] && (B[1] + Cc[1]) === 2 * X[1]) return 'Ça, c’est le milieu de [BC]&#8239;: (AH) serait la médiane. La hauteur doit être <b>perpendiculaire</b> à (BC).';
          return '(AH) doit être <b>perpendiculaire</b> à (BC). Sur (BC), on fait ' + deplT(u) + '&#8239;; la perpendiculaire fait ' + deplT(p) + ' (ou l’inverse).';
        },
        aide: 'Une hauteur d’un triangle passe par un sommet et est perpendiculaire au côté opposé (ou à son prolongement).' };
    });
  }
  function n15() {
    return essayer(function () {
      var t = triangle(1, C - 1, 1, R - 1); if (!t) return null;
      var A = t[0], B = t[1], Cc = t[2]; if ((B[0] + Cc[0]) % 2 || (B[1] + Cc[1]) % 2) return null;
      var M = pt((B[0] + Cc[0]) / 2, (B[1] + Cc[1]) / 2);
      if (dot(sub(M, A), sub(Cc, B)) === 0) return null;           // médiane ≠ hauteur, pour bien distinguer
      return { kind: 'placer', intro: 'Filou veut couper le triangle en deux triangles de même aire.',
        math: m('Place le point M sur le côté [BC] pour que la droite (AM) soit la médiane issue de A du triangle ABC.'),
        fig: { pts: ptsDe(['A', 'B', 'C'], [A, B, Cc]), polys: [{ noms: ['A', 'B', 'C'], cls: 'fig' }], segs: [{ a: 'A', b: 'M', cls: 'img' }] }, mobiles: ['M'], sol: { M: M },
        ok: function (s) { return eq(s.M, M); },
        diag: function (s) {
          var X = s.M;
          if (surLigne(B, Cc, X) && dot(sub(X, A), sub(Cc, B)) === 0) return 'Ça, c’est la hauteur&#8239;! Une médiane passe par le <b>milieu</b> du côté opposé, elle n’est pas forcément perpendiculaire.';
          return 'La médiane issue de A passe par le <b>milieu du côté opposé</b> [BC]. De B à C, on fait ' + deplT(sub(Cc, B)) + '&#8239;: prends la moitié.';
        },
        bravo: 'La médiane partage le triangle en deux triangles de même aire.',
        aide: 'Une médiane d’un triangle est une droite qui passe par un sommet et par le milieu du côté opposé.' };
    });
  }
  function n16() {
    if (pile()) return essayer(function () {              // triangle rectangle
      var A = alea(), u = pick(HV.concat(DIAG, OBL.slice(0, 4))), k1 = (pile() ? 1 : -1) * ri(1, 4), k2 = (pile() ? 1 : -1) * ri(1, 4);
      var w = reduit(perp(u)), B = add(A, mul(u, k1)), Cc = add(A, mul(w, k2));
      if (!tousDedans([B, Cc]) || (B[0] + Cc[0]) % 2 || (B[1] + Cc[1]) % 2 || d2(A, B) < 4 || d2(A, Cc) < 4) return null;
      var O = pt((B[0] + Cc[0]) / 2, (B[1] + Cc[1]) / 2);
      return circQ(A, B, Cc, O, 'Le triangle ABC est rectangle en A.');
    });
    return essayer(function () {
      var O = alea(), r2 = pick([5, 10, 13, 25, 25, 17, 20]), pts = [];
      for (var x = 0; x <= C; x++) for (var y = 0; y <= R; y++) { var X = pt(x, y); if (d2(X, O) === r2 && dedans(X)) pts.push(X); }
      if (pts.length < 4) return null;
      var t = melange(pts).slice(0, 3); if (Math.abs(aire2(t)) < 8) return null;
      if (dot(sub(t[1], t[0]), sub(t[2], t[0])) === 0 || dot(sub(t[0], t[1]), sub(t[2], t[1])) === 0 || dot(sub(t[0], t[2]), sub(t[1], t[2])) === 0) return null;
      return circQ(t[0], t[1], t[2], O, 'Filou veut tendre un élastique en rond qui passe par les trois sommets.');
    });
  }
  function circQ(A, B, Cc, O, intro) {
    return { kind: 'placer', intro: intro,
      math: m('Place le point O, centre du cercle circonscrit au triangle ABC.'),
      fig: { pts: ptsDe(['A', 'B', 'C'], [A, B, Cc]), polys: [{ noms: ['A', 'B', 'C'], cls: 'fig' }] }, mobiles: ['O'], sol: { O: O },
      ok: function (s) { return eq(s.O, O); },
      diag: function (s) {
        var X = s.O, a = d2(X, A), b = d2(X, B), c = d2(X, Cc);
        if (dot(sub(B, A), sub(Cc, A)) === 0 && eq(X, A)) return 'Le centre n’est pas au sommet de l’angle droit&#8239;: dans un triangle rectangle, c’est le <b>milieu de l’hypoténuse</b>.';
        var t = 'O doit être à la <b>même distance</b> des trois sommets&#8239;: c’est le point où se coupent les <b>médiatrices</b> des côtés.';
        if (a === b) t += ' Ton point est bien sur la médiatrice de [AB], mais pas sur celle de [AC].';
        else if (a === c) t += ' Ton point est bien sur la médiatrice de [AC], mais pas sur celle de [AB].';
        else if (b === c) t += ' Ton point est bien sur la médiatrice de [BC], mais pas sur celle de [AB].';
        if (dot(sub(B, A), sub(Cc, A)) === 0) t += ' Astuce&#8239;: le triangle est rectangle en A.';
        return t;
      },
      apres: { cercles: [{ c: O, r2: d2(O, A), cls: 'aide' }], droites: [[A, B], [B, Cc], [A, Cc]].map(function (e) { var mm = A_.milieu(e[0], e[1]); return { a: mm, b: add(mm, perp(sub(e[1], e[0]))), cls: 'aide2' }; }) },
      aide: 'Les trois médiatrices d’un triangle se coupent au centre du cercle circonscrit. Dans un triangle rectangle, ce centre est le milieu de l’hypoténuse.' };
  }

  /* ======================= 5e B5 : parallélogrammes ======================= */
  function n17() {
    return essayer(function () {
      var t = triangle(1, C - 1, 1, R - 1); if (!t) return null;
      var A = t[0], B = t[1], Cc = t[2], D = sub(add(A, Cc), B); if (!dedans(D)) return null;
      return { kind: 'placer', intro: prenom() + ' a planté trois clous A, B et C, dans cet ordre.',
        math: m('Place le point D pour que ABCD soit un parallélogramme.'),
        fig: { pts: ptsDe(['A', 'B', 'C'], [A, B, Cc]), segs: [{ a: 'A', b: 'B' }, { a: 'B', b: 'C' }], polys: [{ noms: ['A', 'B', 'C', 'D'], cls: 'img' }] }, mobiles: ['D'], sol: { D: D },
        ok: function (s) { return eq(s.D, D); },
        diag: function (s) {
          var X = s.D;
          if (eq(X, sub(add(B, Cc), A)) || eq(X, sub(add(A, B), Cc))) return 'Tu as bien construit un parallélogramme, mais pas <b>ABCD</b>&#8239;: les sommets se suivent dans l’ordre A, B, C, D, donc D est le sommet <b>opposé à B</b>.';
          return 'Dans un parallélogramme, les côtés opposés [AD] et [BC] sont parallèles et de même longueur&#8239;: de B à C, on fait ' + deplT(sub(Cc, B)) + '&#8239;; fais pareil à partir de A.';
        },
        apres: { segs: [{ pa: A, pb: Cc, cls: 'aide' }, { pa: B, pb: D, cls: 'aide' }] },
        aide: 'Un parallélogramme a ses côtés opposés parallèles deux à deux. Ses côtés opposés ont la même longueur, et ses diagonales se coupent en leur milieu.' };
    });
  }
  function n18() {
    var v = pick(['centre', 'centre', 'losange', 'rectangle', 'carre']);
    if (v === 'centre') return essayer(function () {
      var A = alea(), B = alea(), O = alea(); if (!distincts([A, B, O]) || Math.abs(det(sub(B, A), sub(O, A))) < 3) return null;
      var Cc = sym(A, O), D = sym(B, O); if (!tousDedans([Cc, D])) return null;
      return { kind: 'placer', intro: 'Filou a planté le clou O au centre et deux sommets, A et B.',
        math: m('Place les points C et D pour que ABCD soit un parallélogramme de centre O.'),
        fig: { pts: ptsDe(['A', 'B'], [A, B]).concat([{ nom: 'O', p: O, centre: true }]), polys: [{ noms: ['A', 'B', 'C', 'D'], cls: 'img' }] }, mobiles: ['C', 'D'], sol: { C: Cc, D: D },
        ok: okSol(['C', 'D'], { C: Cc, D: D }),
        diag: function (s) {
          if (eq(s.C, D) && eq(s.D, Cc)) return 'Attention à l’ordre des lettres&#8239;: C est le sommet opposé à A, et D celui opposé à B.';
          var f = premierFaux(['C', 'D'], s, { C: Cc, D: D });
          return 'Les diagonales d’un parallélogramme se coupent en leur <b>milieu</b>&#8239;: O doit être le milieu de [' + (f === 'C' ? 'AC' : 'BD') + ']. ' + diagCentre(f === 'C' ? 'A' : 'B', f === 'C' ? A : B, f, s[f], 'O', O);
        },
        apres: { segs: [{ pa: A, pb: Cc, cls: 'aide' }, { pa: B, pb: D, cls: 'aide' }] },
        aide: 'Un quadrilatère dont les diagonales se coupent en leur milieu est un parallélogramme.' };
    });
    return essayer(function () {
      var B = alea(), u, w;
      if (v === 'losange') { var pr = pick([[[1, 2], [2, 1]], [[3, 4], [4, 3]], [[3, 4], [5, 0]], [[1, 3], [3, 1]], [[0, 5], [3, 4]], [[2, 3], [3, 2]], [[1, 2], [-1, 2]], [[2, 1], [2, -1]], [[3, 1], [1, 3]], [[0, 5], [4, 3]]]); u = pr[0]; w = pr[1]; }
      else { u = pick(HV.concat(DIAG, OBL.slice(0, 4))); var k = ri(1, 3); u = mul(u, k); w = perp(u); if (v === 'rectangle') { w = mul(reduit(perp(u)), ri(1, 4)); if (dot(w, w) === dot(u, u)) return null; } }
      if (pile()) u = neg(u); if (pile()) w = neg(w);
      if (v === 'losange' && dot(u, w) === 0) return null;
      if (Math.abs(det(u, w)) < 3) return null;
      var A = add(B, u), Cc = add(B, w), D = add(A, w); if (!tousDedans([A, Cc, D])) return null;
      var nom = { losange: 'un losange', rectangle: 'un rectangle', carre: 'un carré' }[v];
      return { kind: 'placer', intro: 'Filou veut un parallélogramme bien particulier.',
        math: m('Place le point D pour que ABCD soit ' + nom + '.'),
        fig: { pts: ptsDe(['A', 'B', 'C'], [A, B, Cc]), segs: [{ a: 'A', b: 'B' }, { a: 'B', b: 'C' }], polys: [{ noms: ['A', 'B', 'C', 'D'], cls: 'img' }] }, mobiles: ['D'], sol: { D: D },
        ok: function (s) { return eq(s.D, D); },
        diag: function (s) { return 'Un ' + (v === 'carre' ? 'carré' : v) + ' est un parallélogramme&#8239;: [AD] doit être parallèle à [BC] et de même longueur. De B à C, on fait ' + deplT(w) + '&#8239;; fais pareil à partir de A.'; },
        apres: { segs: [{ pa: A, pb: Cc, cls: 'aide' }, { pa: B, pb: D, cls: 'aide' }] },
        aide: v === 'losange' ? 'Un parallélogramme qui a deux côtés consécutifs de même longueur est un losange. Ici AB = BC&#8239;: il suffit de finir le parallélogramme.' : v === 'rectangle' ? 'Un parallélogramme qui a un angle droit est un rectangle. Ici l’angle en B est droit&#8239;: il suffit de finir le parallélogramme.' : 'Un carré est à la fois un rectangle et un losange&#8239;: ici l’angle en B est droit et AB = BC.' };
    });
  }
  var NATURES = ['Un carré', 'Un rectangle (pas un carré)', 'Un losange (pas un carré)', 'Un parallélogramme (ni rectangle ni losange)', 'Pas un parallélogramme'];
  function n19() {
    return essayer(function () {
      var cat = ri(0, 4), B = alea(), u, w;
      if (cat === 0) { u = pick([[3, 0], [0, 3], [2, 1], [1, 2], [3, 1], [1, 3], [2, 2], [4, 0], [3, 2]]); w = perp(u); }
      else if (cat === 1) { u = pick(HV.concat(DIAG, OBL.slice(0, 4))); u = mul(u, ri(1, 3)); w = mul(reduit(perp(u)), ri(1, 4)); if (dot(w, w) === dot(u, u)) return null; }
      else if (cat === 2) { var pr = pick([[[1, 2], [2, 1]], [[3, 4], [4, 3]], [[3, 4], [5, 0]], [[1, 3], [3, 1]], [[0, 5], [3, 4]], [[2, 3], [3, 2]], [[1, 2], [-1, 2]], [[2, 1], [2, -1]], [[0, 5], [4, 3]], [[1, 1], [1, -1]]]); u = pr[0]; w = pr[1]; if (dot(u, w) === 0) return null; }
      else { u = pt(ri(-4, 4), ri(-3, 3)); w = pt(ri(-4, 4), ri(-3, 3)); if (dot(u, w) === 0 || dot(u, u) === dot(w, w)) return null; }
      if (pile()) u = neg(u); if (Math.abs(det(u, w)) < 4) return null;
      var A = add(B, u), Cc = add(B, w), D = add(A, w);
      if (cat === 4) {                                    // on déplace D d'un clou : plus un parallélogramme
        var dd = pick([[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1]]); D = add(D, dd);
        var t4 = [A, B, Cc, D], s1 = det(sub(t4[1], t4[0]), sub(t4[2], t4[1]));
        for (var i = 0; i < 4; i++) if (det(sub(t4[(i + 1) % 4], t4[i]), sub(t4[(i + 2) % 4], t4[(i + 1) % 4])) * s1 <= 0) return null;
      }
      if (!tousDedans([A, B, Cc, D]) || !distincts([A, B, Cc, D])) return null;
      return { kind: 'choix', intro: 'Filou a tendu un élastique sur quatre clous. Compte bien les carreaux&#8239;!',
        math: m('Quelle est la nature du quadrilatère ABCD&#8239;?'),
        fig: { pts: ptsDe(['A', 'B', 'C', 'D'], [A, B, Cc, D]), polys: [{ noms: ['A', 'B', 'C', 'D'], cls: 'fig' }], segs: [{ a: 'A', b: 'C', cls: 'diag' }, { a: 'B', b: 'D', cls: 'diag' }] },
        chips: NATURES.map(function (h, i) { return { h: h, ok: i === cat, why: ['Ses diagonales ont le même milieu, la même longueur et sont perpendiculaires&#8239;: c’est un carré.', 'Ses diagonales ont le même milieu et la même longueur, mais ne sont pas perpendiculaires&#8239;: c’est un rectangle.', 'Ses diagonales ont le même milieu et sont perpendiculaires, mais n’ont pas la même longueur&#8239;: c’est un losange.', 'Ses diagonales ont le même milieu (ou&#8239;: ses côtés opposés sont parallèles), mais ce n’est ni un rectangle, ni un losange.', 'Ses diagonales n’ont pas le même milieu&#8239;: ses côtés opposés ne sont pas tous parallèles, ce n’est pas un parallélogramme.'][cat] }; }),
        aide: 'Regarde les diagonales&#8239;: même milieu → parallélogramme&#8239;; en plus même longueur → rectangle&#8239;; en plus perpendiculaires → losange&#8239;; les deux → carré.' };
    });
  }

  /* ======================= 4e D2 : translations ======================= */
  function transQ(noms, coords, A, B, mode, intro) {      // mode : 'AB' (translation qui transforme A en B) | 'vec' (translation de vecteur AB)
    var img = noms.map(function (n) { return n + P; }), sol = {}, un = noms.length === 1, v = sub(B, A);
    coords.forEach(function (p, i) { sol[img[i]] = add(p, v); });
    var phr = mode === 'vec' ? 'par la translation de vecteur ' + vec('AB') : 'par la translation qui transforme A en B';
    var fig = { pts: ptsDe(noms, coords).concat(ptsDe(['A', 'B'], [A, B])), vecs: [{ a: A, b: B }], polys: [] };
    if (!un) { fig.polys.push({ noms: noms, cls: 'fig' }); fig.polys.push({ noms: img, cls: 'img' }); }
    return { kind: 'placer', intro: intro,
      math: m(un ? 'Place le point ' + img[0] + ', image du point ' + noms[0] + ' ' + phr + '.' : 'Construis la figure ' + img.join('') + ', image de la figure ' + noms.join('') + ' ' + phr + '.'),
      fig: fig, mobiles: img, sol: sol, ok: okSol(img, sol),
      diag: function (s) { var f = premierFaux(img, s, sol), i = img.indexOf(f); return (un ? '' : 'Regarde le point ' + f + '. ') + diagTrans(noms[i], coords[i], f, s[f], 'la translation va de A vers B', v); },
      apres: { vecs: coords.map(function (p, i) { return { a: p, b: sol[img[i]], cls: 'aide' }; }) },
      aide: 'La translation qui transforme A en B fait glisser la figure dans la direction de (AB), dans le sens de A vers B, d’une longueur AB. Sur quadrillage&#8239;: compte les carreaux de A à B et fais le même déplacement à partir de chaque point.' };
  }
  function vecteurAlea() { var v = pt(ri(-5, 5), ri(-4, 4)); return Math.abs(v[0]) + Math.abs(v[1]) >= 2 ? v : null; }
  function n20() {
    return essayer(function () {
      var A = alea(), v = vecteurAlea(); if (!v) return null; var B = add(A, v), Cp = alea(), D = add(Cp, v);
      if (!tousDedans([B, D]) || !distincts([A, B, Cp, D])) return null;
      var q = transQ(['C'], [Cp], A, B, 'AB', 'Filou fait glisser le clou C, comme la flèche de A vers B.');
      q.mobiles = ['D']; q.sol = { D: D }; q.math = m('Place le point D, image du point C par la translation qui transforme A en B.');
      q.ok = function (s) { return eq(s.D, D); }; q.diag = function (s) { return diagTrans('C', Cp, 'D', s.D, 'la translation va de A vers B', v); };
      q.apres = { segs: [{ pa: A, pb: Cp, cls: 'aide' }, { pa: B, pb: D, cls: 'aide' }] };
      q.bravo = 'ABDC est un parallélogramme' + (alignes(A, B, Cp) ? ' (aplati, car C est sur la droite (AB))' : '') + '.';
      return q;
    });
  }
  function n21() {
    var n = hasard() < 0.7 ? 3 : 4;
    return essayer(function () {
      var A = alea(), v = vecteurAlea(); if (!v) return null; var B = add(A, v); if (!dedans(B)) return null;
      var t = n === 3 ? triangle(1, C - 1, 1, R - 1) : quadri(); if (!t) return null;
      var im = t.map(function (p) { return add(p, v); }); if (!tousDedans(im) || !distincts(t.concat(im, [A, B]))) return null;
      return transQ(pick(n === 3 ? [['E', 'F', 'G'], ['K', 'L', 'M'], ['R', 'S', 'T']] : [['E', 'F', 'G', 'H'], ['K', 'L', 'M', 'N']]), t, A, B, 'AB', prenom() + ' fait glisser toute la figure sans la tourner.');
    });
  }
  var TRANSFOS = ['Une symétrie axiale', 'Un demi-tour (symétrie centrale)', 'Une translation'];
  function n22() {
    return essayer(function () {
      var t = triangle(1, C - 1, 1, R - 1); if (!t) return null;
      if (d2(t[0], t[1]) === d2(t[0], t[2]) || d2(t[1], t[0]) === d2(t[1], t[2]) || d2(t[2], t[0]) === d2(t[2], t[1])) return null;
      var typ = ri(0, 2), im, aide;
      if (typ === 0) { var ax = pick([axeHV(true), axeHV(false), axeDiag()]); im = t.map(function (p) { return refl(p, ax.a, ax.b); }); aide = { droites: [{ a: ax.a, b: ax.b, cls: 'aide' }] }; if (t.some(function (p) { return surLigne(ax.a, ax.b, p); })) return null; }
      else if (typ === 1) { var O = alea(); im = t.map(function (p) { return sym(p, O); }); aide = { segs: t.map(function (p, i) { return { pa: p, pb: im[i], cls: 'aide' }; }) }; }
      else { var v = vecteurAlea(); if (!v) return null; im = t.map(function (p) { return add(p, v); }); aide = { vecs: t.map(function (p, i) { return { a: p, b: im[i], cls: 'aide' }; }) }; }
      if (!im.every(function (p) { return p && dedans(p); }) || !distincts(t.concat(im))) return null;
      var g1 = t.reduce(function (a, p) { return add(a, p); }, pt(0, 0)), g2 = im.reduce(function (a, p) { return add(a, p); }, pt(0, 0));
      if (d2(g1, g2) < 81) return null;                  // figures bien séparées (centres à plus de 3 carreaux)
      var noms = pick(NOMS3), img = noms.map(function (n) { return n + P; });
      var sg = noms.map(function (n) { return '[' + n + n + P + ']'; }).join(', ');
      var why = ['Les segments ' + sg + ' ont tous la même médiatrice&#8239;: c’est l’axe. La figure a été <b>retournée</b>, comme par un pliage.',
        'Les segments ' + sg + ' ont tous le même milieu&#8239;: c’est le centre du demi-tour.',
        'Tous les points ont glissé du même déplacement, sans tourner ni se retourner&#8239;: c’est une translation.'][typ];
      return { kind: 'choix', intro: 'Filou a transformé la figure ' + noms.join('') + '.',
        math: m('Par quelle transformation la figure ' + img.join('') + ' est-elle l’image de la figure ' + noms.join('') + '&#8239;?'),
        fig: { pts: ptsDe(noms, t).concat(ptsDe(img, im)), polys: [{ noms: noms, cls: 'fig' }, { noms: img, cls: 'fig2' }] },
        chips: TRANSFOS.map(function (h, i) { return { h: h, ok: i === typ, why: why }; }),
        apres: aide,
        aide: 'Translation&#8239;: tout glisse du même déplacement. Demi-tour&#8239;: les segments [AA′], [BB′], [CC′] ont le même milieu. Symétrie axiale&#8239;: la figure est retournée, comme dans un miroir.' };
    });
  }
  function n23() {
    return essayer(function () {
      var A = alea(), v1 = vecteurAlea(), v2 = vecteurAlea(); if (!v1 || !v2 || det(v1, v2) === 0) return null;
      var B = add(A, v1), Cc = add(B, v2), M = alea(), N = add(M, add(v1, v2));
      if (!tousDedans([B, Cc, N]) || !distincts([A, B, Cc, M, N]) || eq(add(M, v1), N) || !dedans(add(M, v1))) return null;
      return { kind: 'placer', intro: 'Filou fait glisser le clou M deux fois de suite.',
        math: m('On applique au point M la translation qui transforme A en B, puis celle qui transforme B en C. Place le point N obtenu.'),
        fig: { pts: ptsDe(['A', 'B', 'C', 'M'], [A, B, Cc, M]), vecs: [{ a: A, b: B }, { a: B, b: Cc }] }, mobiles: ['N'], sol: { N: N },
        ok: function (s) { return eq(s.N, N); },
        diag: function (s) {
          if (eq(s.N, add(M, v1))) return 'Tu n’as fait que la <b>première</b> translation. Continue avec celle qui transforme B en C.';
          if (eq(s.N, add(M, v2))) return 'Tu n’as fait que la <b>seconde</b> translation. Commence par celle qui transforme A en B.';
          return 'Enchaîner la translation qui transforme A en B puis celle qui transforme B en C revient à faire la translation qui transforme <b>A en C</b>&#8239;: ' + deplT(add(v1, v2)) + '.';
        },
        apres: { vecs: [{ a: M, b: add(M, v1), cls: 'aide' }, { a: add(M, v1), b: N, cls: 'aide' }, { a: A, b: Cc, cls: 'aide2' }] },
        aide: 'Faire la translation qui transforme A en B, puis celle qui transforme B en C, revient à faire la translation qui transforme A en C.' };
    });
  }

  /* ======================= 3e D2 : translations et vecteurs ======================= */
  function n24() {
    return essayer(function () {
      var A = alea(), v = vecteurAlea(); if (!v) return null; var B = add(A, v), Cp = alea(), D = add(Cp, v);
      if (!tousDedans([B, D]) || !distincts([A, B, Cp, D])) return null;
      return { kind: 'placer', intro: 'Deux flèches de même direction, même sens et même longueur&#8239;: des vecteurs égaux.',
        math: m('Place le point D pour que les vecteurs ' + vec('AB') + ' et ' + vec('CD') + ' soient égaux.'),
        fig: { pts: ptsDe(['A', 'B', 'C'], [A, B, Cp]), vecs: [{ a: A, b: B }], vecsMobiles: [['C', 'D']] }, mobiles: ['D'], sol: { D: D },
        ok: function (s) { return eq(s.D, D); },
        diag: function (s) { return diagTrans('C', Cp, 'D', s.D, 'le vecteur ' + vec('CD') + ' doit avoir le même sens que ' + vec('AB'), v); },
        bravo: 'ABDC est un parallélogramme' + (alignes(A, B, Cp) ? ' (aplati)' : '') + '&#8239;: c’est exactement dire que ' + vec('AB') + ' = ' + vec('CD') + '.',
        apres: { segs: [{ pa: A, pb: Cp, cls: 'aide' }, { pa: B, pb: D, cls: 'aide' }] },
        aide: vec('AB') + ' = ' + vec('CD') + ' signifie que la translation qui transforme A en B transforme C en D, c’est-à-dire que ABDC est un parallélogramme&#8239;: même direction, même sens, même longueur.' };
    });
  }
  function n25() {
    if (hasard() < 0.25) return essayer(function () {
      var A = alea(), B = alea(); if (d2(A, B) < 4) return null;
      return { kind: 'placer', intro: 'Un aller, puis un retour…',
        math: m('Place le point E pour que la somme des vecteurs ' + vec('AB') + ' et ' + vec('BE') + ' soit le vecteur nul.'),
        fig: { pts: ptsDe(['A', 'B'], [A, B]), vecs: [{ a: A, b: B }], vecsMobiles: [['B', 'E']] }, mobiles: ['E'], sol: { E: A },
        ok: function (s) { return eq(s.E, A); },
        diag: function (s) { return 'Relation de Chasles&#8239;: ' + vec('AB') + ' + ' + vec('BE') + ' = ' + vec('AE') + '. Pour que ce soit le vecteur nul, il faut ' + vec('AE') + ' = ' + vec('AA') + '&#8239;: E est en A.'; },
        aide: 'Relation de Chasles&#8239;: ' + vec('AB') + ' + ' + vec('BC') + ' = ' + vec('AC') + '. Le vecteur nul est ' + vec('AA') + '.' };
    });
    return essayer(function () {
      var A = alea(), v = vecteurAlea(); if (!v) return null; var B = add(A, v), Cp = alea(), D = sub(Cp, v);
      if (!tousDedans([B, D]) || !distincts([A, B, Cp, D])) return null;
      return { kind: 'placer', intro: 'Même direction, même longueur… mais sens contraire.',
        math: m('Place le point D pour que le vecteur ' + vec('CD') + ' soit l’opposé du vecteur ' + vec('AB') + '.'),
        fig: { pts: ptsDe(['A', 'B', 'C'], [A, B, Cp]), vecs: [{ a: A, b: B }], vecsMobiles: [['C', 'D']] }, mobiles: ['D'], sol: { D: D },
        ok: function (s) { return eq(s.D, D); },
        diag: function (s) {
          if (eq(s.D, add(Cp, v))) return 'Là, ' + vec('CD') + ' est <b>égal</b> à ' + vec('AB') + '. L’opposé a la même direction et la même longueur, mais le <b>sens contraire</b>.';
          return 'L’opposé de ' + vec('AB') + ' est ' + vec('BA') + '&#8239;: même direction, même longueur, sens contraire. De B à A, on fait ' + deplT(neg(v)) + '&#8239;: fais pareil à partir de C.';
        },
        aide: 'Le vecteur ' + vec('BA') + ' est l’opposé de ' + vec('AB') + '&#8239;: même direction, même longueur, sens contraire. On note ' + vec('BA') + ' = −' + vec('AB') + '.' };
    });
  }
  function n26() {
    if (pile()) return essayer(function () {
      var u = vecteurAlea(), v = vecteurAlea(); if (!u || !v || det(u, v) === 0) return null;
      var U0 = alea(), V0 = alea(), A = alea(), B = add(add(A, u), v);
      var tous = [U0, add(U0, u), V0, add(V0, v), A, B]; if (!tousDedans(tous) || !distincts(tous)) return null;
      if (!dedans(add(A, u)) && !dedans(add(A, v))) return null;
      return { kind: 'placer', intro: 'Deux glissements à la suite, c’est une seule translation&#8239;: celle de la somme.',
        math: m('Place le point B, image du point A par la translation de vecteur ' + vec('u') + ' + ' + vec('v') + '.'),
        fig: { pts: [{ nom: 'A', p: A }], vecs: [{ a: U0, b: add(U0, u), nom: 'u' }, { a: V0, b: add(V0, v), nom: 'v' }], vecsMobiles: [['A', 'B']] }, mobiles: ['B'], sol: { B: B },
        ok: function (s) { return eq(s.B, B); },
        diag: function (s) {
          if (eq(s.B, add(A, u))) return 'Tu n’as fait que la translation de vecteur ' + vec('u') + '&#8239;: enchaîne avec celle de vecteur ' + vec('v') + '.';
          if (eq(s.B, add(A, v))) return 'Tu n’as fait que la translation de vecteur ' + vec('v') + '&#8239;: il faut aussi celle de vecteur ' + vec('u') + '.';
          return 'Enchaîne les deux glissements&#8239;: ' + vec('u') + ' fait ' + deplT(u) + ', puis ' + vec('v') + ' fait ' + deplT(v) + '.';
        },
        apres: { vecs: [{ a: A, b: add(A, u), cls: 'aide' }, { a: add(A, u), b: B, cls: 'aide' }] },
        aide: 'Enchaîner la translation de vecteur ' + vec('u') + ' puis celle de vecteur ' + vec('v') + ' revient à faire une seule translation, de vecteur ' + vec('u') + ' + ' + vec('v') + '.' };
    });
    return essayer(function () {                          // AM = AB + CD
      var A = alea(), v1 = vecteurAlea(), v2 = vecteurAlea(); if (!v1 || !v2 || det(v1, v2) === 0) return null;
      var B = add(A, v1), Cp = alea(), D = add(Cp, v2), M = add(B, v2);
      var tous = [A, B, Cp, D, M]; if (!tousDedans(tous) || !distincts(tous)) return null;
      return { kind: 'placer', intro: 'Pour additionner deux vecteurs, on les met «&#8239;bout à bout&#8239;».',
        math: m('Place le point M pour que le vecteur ' + vec('AM') + ' soit égal à la somme des vecteurs ' + vec('AB') + ' et ' + vec('CD') + '.'),
        fig: { pts: ptsDe(['A', 'B', 'C', 'D'], [A, B, Cp, D]), vecs: [{ a: A, b: B }, { a: Cp, b: D }], vecsMobiles: [['A', 'M']] }, mobiles: ['M'], sol: { M: M },
        ok: function (s) { return eq(s.M, M); },
        diag: function (s) {
          if (eq(s.M, add(A, v2))) return 'Tu as seulement reporté ' + vec('CD') + ' à partir de A. Mets-le <b>au bout</b> de ' + vec('AB') + '&#8239;: à partir de B.';
          return 'Remplace ' + vec('CD') + ' par un vecteur égal qui part de B&#8239;: ' + vec('BM') + '. Alors ' + vec('AB') + ' + ' + vec('BM') + ' = ' + vec('AM') + ' (Chasles). ' + vec('CD') + ' fait ' + deplT(v2) + '.';
        },
        apres: { vecs: [{ a: B, b: M, cls: 'aide' }] },
        aide: 'Relation de Chasles&#8239;: ' + vec('AB') + ' + ' + vec('BM') + ' = ' + vec('AM') + '. Commence par remplacer ' + vec('CD') + ' par un vecteur égal qui part de B.' };
    });
  }
  function n27() {
    var typ = ri(0, 2), fig = pile();
    return essayer(function () {
      if (typ === 0) {
        var axe = pick([axeHV(true), axeHV(false), axeDiag()]);
        if (!fig) { var A0 = alea(), Ap = refl(A0, axe.a, axe.b); if (!Ap || !dedans(Ap) || eq(A0, Ap) || d2(A0, Ap) < 4) return null; return symAxeQ(axe, { noms: ['E'], coords: [A0] }); }
        var t = figureCote(axe, 3); return t ? symAxeQ(axe, { noms: pick(NOMS3.slice(1)), coords: t }) : null;
      }
      if (typ === 1) {
        var O = alea();
        if (!fig) { var E = alea(), Ep = sym(E, O); if (!dedans(Ep) || d2(E, O) < 2) return null; return centreQ(['E'], [E], 'O', O); }
        var t1 = triangle(1, C - 1, 1, R - 1); if (!t1) return null; var im = t1.map(function (p) { return sym(p, O); });
        if (!tousDedans(im) || !distincts(t1.concat(im, [O]))) return null; return centreQ(pick(NOMS3.slice(1)), t1, 'O', O);
      }
      var A = alea(), v = vecteurAlea(); if (!v) return null; var B = add(A, v); if (!dedans(B)) return null;
      if (!fig) { var E2 = alea(); if (!dedans(add(E2, v)) || !distincts([A, B, E2, add(E2, v)])) return null; return transQ(['E'], [E2], A, B, 'vec'); }
      var t2 = triangle(1, C - 1, 1, R - 1); if (!t2) return null; var im2 = t2.map(function (p) { return add(p, v); });
      if (!tousDedans(im2) || !distincts(t2.concat(im2, [A, B]))) return null; return transQ(pick([['E', 'F', 'G'], ['K', 'L', 'M'], ['R', 'S', 'T']]), t2, A, B, 'vec');
    });
  }

  var N = {
    1: { t: 'Le milieu', g: n1 }, 2: { t: 'Le symétrique d’un point', g: n2 }, 3: { t: 'Compléter par symétrie', g: n3 },
    4: { t: 'À la même distance', g: n4 }, 5: { t: 'Triangles, rectangles, carrés', g: n5 }, 6: { t: 'Les axes de symétrie', g: n6 },
    7: { t: 'L’axe en diagonale', g: n7 }, 8: { t: 'Le demi-tour', g: n8 }, 9: { t: 'Une figure fait demi-tour', g: n9 }, 10: { t: 'Trouver le centre', g: n10 },
    11: { t: 'Nommer les angles', g: n11 }, 12: { t: 'Tracer une parallèle', g: n12 }, 13: { t: 'Les angles égaux', g: n13 },
    14: { t: 'La hauteur', g: n14 }, 15: { t: 'La médiane', g: n15 }, 16: { t: 'Le cercle circonscrit', g: n16 },
    17: { t: 'Finir le parallélogramme', g: n17 }, 18: { t: 'Centre et parallélogrammes particuliers', g: n18 }, 19: { t: 'Quelle nature&#8239;?', g: n19 },
    20: { t: 'Glisser un point', g: n20 }, 21: { t: 'Glisser une figure', g: n21 }, 22: { t: 'Quelle transformation&#8239;?', g: n22 }, 23: { t: 'Deux glissements', g: n23 },
    24: { t: 'Vecteurs égaux', g: n24 }, 25: { t: 'Vecteur opposé, vecteur nul', g: n25 }, 26: { t: 'Somme de vecteurs', g: n26 }, 27: { t: 'Les trois transformations', g: n27 }
  };
  var PACKS = [
    { id: '6e-g1', classe: '6e', ch: 'G1', titre: 'Configurations planes', url: '/6e/g1/', ami: 'filou', niv: [1, 2, 3, 4, 5, 6] },
    { id: '5e-b2', classe: '5e', ch: 'B2', titre: 'Transformations géométriques', url: '/5e/b2/', ami: 'filou', niv: [7, 8, 9, 10] },
    { id: '5e-b3', classe: '5e', ch: 'B3', titre: 'Angles', url: '/5e/b3/', ami: 'lino', niv: [11, 12, 13] },
    { id: '5e-b4', classe: '5e', ch: 'B4', titre: 'Triangles', url: '/5e/b4/', ami: 'filou', niv: [14, 15, 16] },
    { id: '5e-b5', classe: '5e', ch: 'B5', titre: 'Parallélogrammes', url: '/5e/b5/', ami: 'filou', niv: [17, 18, 19] },
    { id: '4e-d2', classe: '4e', ch: 'D2', titre: 'Transformations et parallélogramme', url: '/4e/d2/', ami: 'filou', niv: [20, 21, 22, 23] },
    { id: '3e-d2', classe: '3e', ch: 'D2', titre: 'Translations et vecteurs', url: '/3e/d2/', ami: 'filou', niv: [24, 25, 26, 27] }
  ];
  A_.NIVEAUX = N; A_.PACKS = PACKS; A_.estAxe = estAxe; A_.axesDe = axesDe;
}());
