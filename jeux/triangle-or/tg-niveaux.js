/* tg-niveaux.js — Le Triangle d’or (π Pi, famille F8) : les 17 niveaux, rangés par chapitre.
   Chaque générateur rend une question :
     { kind: 'saisie' | 'choix', intro, math (consigne), fig (figure du chantier), champs | chips, calc (touches de la calculatrice),
       aide (coup de pouce), bravo (explication quand c'est juste), diag(rep) (explication de l'erreur) }.
   Notions et écritures EXACTES des cours de Pi (BO n° 10 du 5 mars 2026) :
     4e D3 : hypoténuse, égalité de Pythagore BC² = AB² + AC², calcul d'une longueur (racine carrée seulement pour finir le calcul,
        valeur exacte ou arrondi au millimètre), réciproque et contraposée, cercle circonscrit (milieu de l'hypoténuse).
     4e D4 : médiatrice, hauteur, médiane, bissectrice ; les trois théorèmes de la droite des milieux. Pas de Thalès en 4e.
     3e D3 : côté adjacent, côté opposé, hypoténuse ; cos, sin, tan ; calcul d'une longueur (arrondi au millimètre) et d'un angle
        (arrondi au degré, touches cos⁻¹, sin⁻¹, tan⁻¹) ; angles aigus complémentaires ; rappel de l'égalité de Pythagore.
     3e D4 : théorème de Thalès (triangles emboîtés, papillon), réciproque (même ordre des points), contraposée. */
(function () {
  'use strict';
  var M = window.TG, Q = M.Q, ri = M.ri, pick = M.pick, melange = M.melange, D = M.fmtD, frH = M.frH;
  var LETTRES = 'ABCDEFGHJKLMNPRSTUVZ'.split('');

  /* ---------- écritures ---------- */
  function lettres(n) { return melange(LETTRES).slice(0, n); }
  function nomSeg(nomT, x, y) { return nomT.indexOf(x) < nomT.indexOf(y) ? x + y : y + x; }   // côté nommé dans l'ordre du triangle
  function ang(t) { return '<span class="ang">' + t + '</span>'; }
  function seg(s) { return '[' + s + ']'; }
  function cm(q, u) { return D(q) + '&nbsp;' + (u || 'cm'); }
  function chipsDe(l) { return melange(l); }
  function q(x) { return M.toQ(x); }
  var PREC = { cm: [1, 'arrondie au millimètre'], m: [2, 'arrondie au centimètre'] };

  /* ---------- figures (coordonnées réelles, dessinées à l'échelle par le moteur) ---------- */
  function orienter(P) {                                    // rotation d'un quart de tour et symétrie au hasard
    var k = ri(0, 3), s = M.hasard() < 0.5 ? -1 : 1, o = {};
    Object.keys(P).forEach(function (n) {
      var x = P[n][0] * s, y = P[n][1], t;
      for (var i = 0; i < k; i++) { t = x; x = -y; y = t; }
      o[n] = [x, y];
    });
    return o;
  }
  function triRect(R, V, W, a, b) { var P = {}; P[R] = [0, 0]; P[V] = [a, 0]; P[W] = [0, b]; return orienter(P); }
  function tri3(X, Y, Z, yz, xz, xy) {                      // triangle de côtés donnés (à l'échelle)
    var x = (xz * xz + xy * xy - yz * yz) / (2 * xy), y = Math.sqrt(Math.max(0, xz * xz - x * x)), P = {};
    P[X] = [0, 0]; P[Y] = [xy, 0]; P[Z] = [x, y]; return orienter(P);
  }

  /* ---------- Pythagore : longueurs exactes ou arrondies ---------- */
  var TRIPLETS = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29], [6, 8, 10], [9, 12, 15], [12, 16, 20]];
  var FACT = [Q(1), Q(2), Q(3), Q(1, 2), Q(3, 2), Q(1, 5), Q(3, 10), Q(2, 5), Q(6, 5), Q(4, 5)];
  function triplet(maxH) {
    var t, k, c;
    do { t = pick(TRIPLETS); k = pick(FACT); c = k.mul(t[2]); } while (c.cmp(maxH) > 0 || c.cmp(3) < 0);
    return [k.mul(t[0]), k.mul(t[1]), c];
  }
  function longueur(s, u) {                                 // √s : valeur exacte (décimale) ou arrondie
    var ex = M.racineExacte(s);
    if (ex && ex.estDecimal() && ex.nbDec() <= PREC[u][0]) return { sol: ex, exact: true, v: ex.val() };
    var v = Math.sqrt(s.val()); return { sol: M.arrondi(v, PREC[u][0]), exact: false, v: v };
  }
  function decimal1(a, b) { return Q(ri(a * 10, b * 10), 10); }

  /* ======================= 4e D3 ======================= */
  function egalitePyth(n) {
    var L = lettres(3), T = L.join(''), R = L[ri(0, 2)], o = L.filter(function (x) { return x !== R; });
    var h = nomSeg(T, o[0], o[1]), c1 = nomSeg(T, R, o[0]), c2 = nomSeg(T, R, o[1]);
    var F = { P: triRect(R, o[0], o[1], ri(3, 7), ri(2, 6)), polys: [L], droit: [[R, o[0], o[1]]] };
    if (n === 1) return { kind: 'choix', math: 'Le triangle ' + T + ' est rectangle en ' + R + '. Quelle est son hypoténuse&#8239;?', fig: F,
      chips: chipsDe([{ h: seg(h), ok: true }, { h: seg(c1), why: seg(c1) + ' est un côté de l’angle droit. L’hypoténuse est le côté opposé à l’angle droit&#8239;: ' + seg(h) + '.' }, { h: seg(c2), why: seg(c2) + ' touche le sommet de l’angle droit ' + R + '. L’hypoténuse est le côté opposé&#8239;: ' + seg(h) + '.' }]),
      aide: 'L’hypoténuse est le côté opposé à l’angle droit&#8239;: c’est le plus long côté, il ne passe pas par ' + R + '.', bravo: seg(h) + ' est opposé à l’angle droit en ' + R + '&#8239;: c’est l’hypoténuse.' };
    var ok = h + '² = ' + c1 + '² + ' + c2 + '²';
    return { kind: 'choix', math: 'Le triangle ' + T + ' est rectangle en ' + R + '. Quelle égalité de Pythagore est vraie&#8239;?', fig: F,
      chips: chipsDe([{ h: ok, ok: true }, { h: c1 + '² = ' + h + '² + ' + c2 + '²', why: 'Le carré <b>seul</b> est celui de l’hypoténuse ' + seg(h) + ', opposée à l’angle droit en ' + R + '&#8239;: ' + ok + '.' },
        { h: c2 + '² = ' + c1 + '² + ' + h + '²', why: 'L’hypoténuse ' + seg(h) + ' ne touche pas ' + R + '&#8239;; c’est son carré qui est égal à la somme des deux autres&#8239;: ' + ok + '.' },
        { h: h + ' = ' + c1 + ' + ' + c2, why: 'Le théorème de Pythagore porte sur les <b>carrés</b> des longueurs&#8239;: ' + ok + '.' }]),
      aide: 'Repère l’hypoténuse (le côté opposé à l’angle droit)&#8239;: son carré est égal à la somme des carrés des deux autres côtés.', bravo: 'L’hypoténuse est ' + seg(h) + '&#8239;: ' + ok + '.' };
  }
  function n1() { return egalitePyth(M.hasard() < 0.4 ? 1 : 2); }

  function n2() {                                          // calculer l'hypoténuse
    var echelle = M.hasard() < 0.3, u = echelle ? 'm' : 'cm', a, b, L, r;
    do {
      if (M.hasard() < 0.5) { var t = triplet(echelle ? Q(8) : Q(30)); a = t[0]; b = t[1]; }
      else { a = echelle ? decimal1(0.5, 2.5) : (M.hasard() < 0.5 ? Q(ri(2, 15)) : decimal1(2, 12)); b = echelle ? decimal1(2, 6) : (M.hasard() < 0.5 ? Q(ri(2, 15)) : decimal1(2, 12)); }
      r = longueur(a.mul(a).add(b.mul(b)), u);
    } while (a.eq(b) || (!r.exact && !M.loinDuBord(r.v, PREC[u][0])));
    var arr = r.exact ? '' : ', ' + PREC[u][1], s = a.mul(a).add(b.mul(b));
    var Lt = lettres(3), R = Lt[2], V = Lt[0], W = Lt[1], T = Lt.join(''), hyp = nomSeg(T, V, W);
    var base = { kind: 'saisie', calc: 'pyth', champs: [{ id: 'a', label: echelle ? 'Longueur de l’échelle' : hyp, unite: u, sol: r.sol }],
      aide: 'Le triangle est rectangle&#8239;: écris l’égalité de Pythagore avec l’hypoténuse seule d’un côté, puis termine avec la racine carrée.',
      bravo: (echelle ? 'L’échelle est l’hypoténuse&#8239;: ' : hyp + '² = ') + D(a) + '² + ' + D(b) + '² = ' + D(a.mul(a)) + ' + ' + D(b.mul(b)) + ' = ' + D(s) + ', donc la longueur est √' + D(s) + (r.exact ? ' = ' + cm(r.sol, u) : ' ≈ ' + cm(r.sol, u)) + '.',
      diag: function (rep) {
        var x = rep.a; if (!x) return 'Écris la longueur.';
        var p = 'D’après le théorème de Pythagore, le carré de l’hypoténuse vaut ' + D(a) + '² + ' + D(b) + '² = ' + D(s) + '. ';
        if (x.eq(a.add(b))) return 'Ce ne sont pas les longueurs qu’on additionne, mais leurs <b>carrés</b>. ' + p + 'Longueur&#8239;: √' + D(s) + (r.exact ? ' = ' : ' ≈ ') + cm(r.sol, u) + '.';
        if (x.eq(s)) return D(s) + ' est le <b>carré</b> de la longueur&#8239;: il reste à prendre la racine carrée, √' + D(s) + (r.exact ? ' = ' : ' ≈ ') + cm(r.sol, u) + '.';
        if (!r.exact && x.eq(Q(Math.floor(r.v * Math.pow(10, PREC[u][0])), Math.pow(10, PREC[u][0])))) return 'Presque&#8239;: √' + D(s) + ' ≈ ' + r.v.toFixed(4).replace('.', ',') + '… et l’arrondi ' + PREC[u][1].replace('arrondie ', '') + ' est ' + cm(r.sol, u) + ' (regarde le chiffre suivant).';
        return p + 'Longueur&#8239;: √' + D(s) + (r.exact ? ' = ' : ' ≈ ') + cm(r.sol, u) + '.';
      } };
    if (echelle) {
      base.math = 'Une échelle est posée contre un mur vertical, perpendiculaire au sol. Son pied est à ' + cm(a, 'm') + ' du mur et son sommet touche le mur à ' + cm(b, 'm') + ' de hauteur. Quelle est la longueur de l’échelle' + arr + '&#8239;?';
      base.fig = { P: { 'pied': [a.val(), 0], 'mur': [0, 0], 'haut': [0, b.val()] }, anonymes: true, decor: 'echelle', droit: [['mur', 'pied', 'haut']], cotes: [['mur', 'pied', cm(a, 'm')], ['mur', 'haut', cm(b, 'm')], ['pied', 'haut', '?', 'q']], polys: [['mur', 'pied', 'haut']] };
      return base;
    }
    base.math = T + ' est un triangle rectangle en ' + R + ' tel que ' + R + V + ' = ' + cm(a) + ' et ' + R + W + ' = ' + cm(b) + '. Calcule la longueur ' + hyp + arr + '.';
    base.fig = { P: triRect(R, V, W, a.val(), b.val()), polys: [Lt], droit: [[R, V, W]], cotes: [[R, V, cm(a)], [R, W, cm(b)], [V, W, '?', 'q']] };
    return base;
  }

  function n3() {                                          // calculer un côté de l'angle droit
    var echelle = M.hasard() < 0.3, u = echelle ? 'm' : 'cm', c, a, r;
    do {
      if (M.hasard() < 0.5) { var t = triplet(echelle ? Q(8) : Q(30)); c = t[2]; a = M.hasard() < 0.5 ? t[0] : t[1]; }
      else { c = echelle ? decimal1(3, 7) : decimal1(5, 16); a = echelle ? decimal1(0.6, 2.4) : decimal1(2, 12); }
      var s = c.mul(c).sub(a.mul(a));
      r = s.cmp(0) > 0 ? longueur(s, u) : null;
    } while (!r || c.sub(a).cmp(Q(1, 2)) < 0 || (!r.exact && !M.loinDuBord(r.v, PREC[u][0])));
    var arr = r.exact ? '' : ', ' + PREC[u][1], ss = c.mul(c).sub(a.mul(a));
    var Lt = lettres(3), R = Lt[1], V = Lt[0], W = Lt[2], T = Lt.join(''), hyp = nomSeg(T, V, W), cote = nomSeg(T, R, W);
    var base = { kind: 'saisie', calc: 'pyth', champs: [{ id: 'a', label: echelle ? 'Hauteur atteinte' : cote, unite: u, sol: r.sol }],
      aide: 'Écris l’égalité de Pythagore (l’hypoténuse seule d’un côté), remplace, puis isole le carré cherché par une soustraction.',
      bravo: D(c) + '² = ' + D(a) + '² + ?², donc ?² = ' + D(c.mul(c)) + ' − ' + D(a.mul(a)) + ' = ' + D(ss) + ' et la longueur est √' + D(ss) + (r.exact ? ' = ' : ' ≈ ') + cm(r.sol, u) + '.',
      diag: function (rep) {
        var x = rep.a; if (!x) return 'Écris la longueur.';
        var ad = longueur(c.mul(c).add(a.mul(a)), u);
        if (x.eq(ad.sol)) return 'Tu as additionné les carrés, comme pour calculer une hypoténuse. Ici l’hypoténuse est connue (' + cm(c, u) + ')&#8239;: on <b>soustrait</b>, ' + D(c.mul(c)) + ' − ' + D(a.mul(a)) + ' = ' + D(ss) + ', puis √' + D(ss) + (r.exact ? ' = ' : ' ≈ ') + cm(r.sol, u) + '.';
        if (x.eq(c.sub(a))) return 'On ne soustrait pas les longueurs mais leurs carrés&#8239;: ' + D(c.mul(c)) + ' − ' + D(a.mul(a)) + ' = ' + D(ss) + ', puis √' + D(ss) + (r.exact ? ' = ' : ' ≈ ') + cm(r.sol, u) + '.';
        if (x.eq(ss)) return D(ss) + ' est le carré de la longueur cherchée&#8239;: √' + D(ss) + (r.exact ? ' = ' : ' ≈ ') + cm(r.sol, u) + '.';
        return 'L’hypoténuse mesure ' + cm(c, u) + '&#8239;: ?² = ' + D(c.mul(c)) + ' − ' + D(a.mul(a)) + ' = ' + D(ss) + ', donc ? = √' + D(ss) + (r.exact ? ' = ' : ' ≈ ') + cm(r.sol, u) + '.';
      } };
    var bv = Math.sqrt(ss.val());
    if (echelle) {
      base.math = 'Une échelle de ' + cm(c, 'm') + ' est posée contre un mur vertical, perpendiculaire au sol. Son pied est à ' + cm(a, 'm') + ' du mur. À quelle hauteur l’échelle touche-t-elle le mur' + arr + '&#8239;?';
      base.fig = { P: { 'pied': [a.val(), 0], 'mur': [0, 0], 'haut': [0, bv] }, anonymes: true, decor: 'echelle', droit: [['mur', 'pied', 'haut']], cotes: [['mur', 'pied', cm(a, 'm')], ['mur', 'haut', '?', 'q'], ['pied', 'haut', cm(c, 'm')]], polys: [['mur', 'pied', 'haut']] };
      return base;
    }
    base.math = T + ' est un triangle rectangle en ' + R + ' tel que ' + hyp + ' = ' + cm(c) + ' et ' + nomSeg(T, R, V) + ' = ' + cm(a) + '. Calcule la longueur ' + cote + arr + '.';
    base.fig = { P: triRect(R, V, W, a.val(), bv), polys: [Lt], droit: [[R, V, W]], cotes: [[R, V, cm(a)], [R, W, '?', 'q'], [V, W, cm(c)]] };
    return base;
  }

  function n4() {                                          // le triangle est-il rectangle ?
    var t = triplet(Q(30)), rect = M.hasard() < 0.5, s = t.slice();
    if (!rect) { var i = ri(0, 2), d = s[i].estEntier() ? Q(1) : Q(1, 10); s[i] = M.hasard() < 0.5 ? s[i].add(d) : s[i].sub(d); }
    var Lt = lettres(3), T = Lt.join(''), V = Lt[ri(0, 2)], o = Lt.filter(function (x) { return x !== V; });
    // côté opposé à V : le plus long (si rectangle, l'angle droit est en V)
    var idx = s.map(function (x, k) { return k; }).sort(function (p, r) { return s[r].cmp(s[p]); });
    var Lg = s[idx[0]], l1 = s[idx[1]], l2 = s[idx[2]];
    var cotes = [[o[0], o[1], Lg], [V, o[0], l1], [V, o[1], l2]];
    var desord = melange(cotes);
    var ok = Lg.mul(Lg).eq(l1.mul(l1).add(l2.mul(l2)));
    var gd = nomSeg(T, o[0], o[1]);
    var P = tri3(V, o[0], o[1], Lg.val(), l2.val(), l1.val());
    var phr = desord.map(function (c) { return nomSeg(T, c[0], c[1]) + ' = ' + cm(c[2]); });
    var expli = 'Le plus long côté est ' + seg(gd) + '. D’une part ' + gd + '² = ' + D(Lg) + '² = ' + D(Lg.mul(Lg)) + '&#8239;; d’autre part ' + D(l1) + '² + ' + D(l2) + '² = ' + D(l1.mul(l1)) + ' + ' + D(l2.mul(l2)) + ' = ' + D(l1.mul(l1).add(l2.mul(l2))) + '. ' +
      (ok ? 'L’égalité est vraie&#8239;: d’après la réciproque du théorème de Pythagore, ' + T + ' est rectangle en ' + V + '.' : 'L’égalité est fausse&#8239;: d’après la contraposée du théorème de Pythagore, ' + T + ' n’est pas rectangle.');
    var chips = Lt.map(function (x) { return { h: 'Oui, il est rectangle en ' + x, ok: ok && x === V, why: expli }; });
    chips.push({ h: 'Non, il n’est pas rectangle', ok: !ok, why: expli });
    return { kind: 'choix', calc: 'pyth', math: T + ' est un triangle tel que ' + phr[0] + ', ' + phr[1] + ' et ' + phr[2] + '. Est-il rectangle&#8239;?',
      fig: { P: P, polys: [Lt], cotes: cotes.map(function (c) { return [c[0], c[1], cm(c[2])]; }) }, chips: chipsDe(chips),
      aide: 'Repère le plus long côté. Calcule séparément son carré et la somme des carrés des deux autres, puis compare.', bravo: expli };
  }

  function n5() {                                          // cercle circonscrit, angle droit sur un chantier
    var t = ri(0, 2), Lt = lettres(3), T = Lt.join(''), R = Lt[0], V = Lt[1], W = Lt[2], h = nomSeg(T, V, W);
    if (t === 0) {
      var F = { P: triRect(R, V, W, ri(3, 7), ri(2, 6)), polys: [Lt], droit: [[R, V, W]], cercleHyp: [V, W] };
      return { kind: 'choix', math: 'Le triangle ' + T + ' est rectangle en ' + R + '. Où se trouve le centre de son cercle circonscrit&#8239;?', fig: F,
        chips: chipsDe([{ h: 'Au milieu de ' + seg(h), ok: true }, { h: 'Au milieu de ' + seg(nomSeg(T, R, V)), why: 'Le centre du cercle circonscrit d’un triangle rectangle est le milieu de l’<b>hypoténuse</b> ' + seg(h) + '.' },
          { h: 'Au milieu de ' + seg(nomSeg(T, R, W)), why: 'Le centre est le milieu de l’hypoténuse ' + seg(h) + ', le côté opposé à l’angle droit.' }, { h: 'Au point ' + R, why: R + ' est sur le cercle, comme les deux autres sommets. Le centre est le milieu de l’hypoténuse ' + seg(h) + '.' }]),
        aide: 'Dans un triangle rectangle, l’hypoténuse est un diamètre du cercle circonscrit.', bravo: 'L’hypoténuse ' + seg(h) + ' est un diamètre&#8239;: le centre est son milieu.' };
    }
    if (t === 1) {
      var a, b, r;
      do { if (M.hasard() < 0.5) { var tr = triplet(Q(30)); a = tr[0]; b = tr[1]; } else { a = Q(ri(2, 12)); b = Q(ri(2, 12)); } r = longueur(a.mul(a).add(b.mul(b)), 'cm'); }
      while (a.eq(b) || !M.loinDuBord(r.v / 2, 1) || (r.exact && r.sol.div(2).nbDec() > 2));
      var ray = r.exact ? r.sol.div(2) : M.arrondi(r.v / 2, 1), ex = r.exact;
      return { kind: 'saisie', calc: 'pyth', math: 'Le triangle ' + T + ' est rectangle en ' + R + ', avec ' + R + V + ' = ' + cm(a) + ' et ' + R + W + ' = ' + cm(b) + '. Calcule le rayon de son cercle circonscrit' + (ex ? '' : ', arrondi au millimètre') + '.',
        fig: { P: triRect(R, V, W, a.val(), b.val()), polys: [Lt], droit: [[R, V, W]], cotes: [[R, V, cm(a)], [R, W, cm(b)]], cercleHyp: [V, W] },
        champs: [{ id: 'a', label: 'Rayon', unite: 'cm', sol: ray }],
        aide: 'Le rayon est la moitié de l’hypoténuse ' + seg(h) + '&#8239;: calcule d’abord ' + h + ' avec le théorème de Pythagore.',
        bravo: h + '² = ' + D(a) + '² + ' + D(b) + '² = ' + D(a.mul(a).add(b.mul(b))) + ', donc ' + h + (ex ? ' = ' + cm(r.sol) : ' ≈ ' + r.v.toFixed(3).replace('.', ',') + ' cm') + ' et le rayon vaut ' + h + ' ÷ 2 ' + (ex ? '= ' : '≈ ') + cm(ray) + '.',
        diag: function (rep) { var x = rep.a; if (x && (x.eq(r.sol) || x.eq(M.arrondi(r.v, 1)))) return 'C’est la longueur de l’hypoténuse, donc le <b>diamètre</b>. Le rayon en est la moitié&#8239;: ' + cm(ray) + '.'; return 'Hypoténuse&#8239;: √' + D(a.mul(a).add(b.mul(b))) + (ex ? ' = ' + cm(r.sol) : ' ≈ ' + r.v.toFixed(3).replace('.', ',') + ' cm') + '. Le rayon est la moitié&#8239;: ' + cm(ray) + '.'; } };
    }
    var p = M.prenom(), il = M.estFille(p) ? 'elle' : 'il', tri = pick([[60, 80, 100], [30, 40, 50], [90, 120, 150], [45, 60, 75], [50, 120, 130]]), rect = M.hasard() < 0.5;
    var c = rect ? tri[2] : tri[2] + pick([-2, -1, 1, 2]);
    var gauche = c * c, droite = tri[0] * tri[0] + tri[1] * tri[1];
    var expli = 'D’une part ' + c + '² = ' + D(Q(gauche)) + '&#8239;; d’autre part ' + tri[0] + '² + ' + tri[1] + '² = ' + D(Q(tri[0] * tri[0])) + ' + ' + D(Q(tri[1] * tri[1])) + ' = ' + D(Q(droite)) + '. ' + (rect ? 'Égalité vraie&#8239;: d’après la réciproque du théorème de Pythagore, le triangle est rectangle, le mur est perpendiculaire au sol.' : 'Égalité fausse&#8239;: d’après la contraposée du théorème de Pythagore, le triangle n’est pas rectangle, le mur n’est pas perpendiculaire au sol.');
    return { kind: 'choix', calc: 'pyth', math: 'Sur un chantier, ' + p + ' vérifie un mur. ' + il.charAt(0).toUpperCase() + il.slice(1) + ' marque un point sur le sol à ' + tri[0] + ' cm du pied du mur, un point sur le mur à ' + tri[1] + ' cm de hauteur, puis mesure ' + c + ' cm entre les deux marques. Le mur est-il perpendiculaire au sol&#8239;?',
      fig: { P: { 'pied': [tri[0], 0], 'mur': [0, 0], 'haut': [0, tri[1]] }, anonymes: true, decor: 'mur', cotes: [['mur', 'pied', tri[0] + ' cm'], ['mur', 'haut', tri[1] + ' cm'], ['pied', 'haut', c + ' cm']], polys: [['mur', 'pied', 'haut']] },
      chips: chipsDe([{ h: 'Oui&#8239;: le triangle est rectangle (réciproque du théorème de Pythagore)', ok: rect, why: expli }, { h: 'Non&#8239;: le triangle n’est pas rectangle (contraposée du théorème de Pythagore)', ok: !rect, why: expli }]),
      aide: 'Le plus long côté mesure ' + c + ' cm&#8239;: compare son carré à la somme des carrés des deux autres.', bravo: expli };
  }

  /* ======================= 4e D4 ======================= */
  function n6() {                                          // droites remarquables
    var B, C, A, ok;
    do {
      B = [0, 0]; C = [ri(8, 12), ri(-2, 2)]; A = [ri(2, 9), ri(5, 9)];
      var ab = Math.hypot(A[0] - B[0], A[1] - B[1]), ac = Math.hypot(A[0] - C[0], A[1] - C[1]);
      var dB = (A[0] - B[0]) * (C[0] - B[0]) + (A[1] - B[1]) * (C[1] - B[1]), dC = (A[0] - C[0]) * (B[0] - C[0]) + (A[1] - C[1]) * (B[1] - C[1]), dA = (B[0] - A[0]) * (C[0] - A[0]) + (B[1] - A[1]) * (C[1] - A[1]);
      ok = Math.abs(ab - ac) > 1 && dB > 4 && dC > 4 && dA > 4;
    } while (!ok);
    var Lt = lettres(3), V = Lt[0], X = Lt[1], Y = Lt[2], T = Lt.join(''), P = {}; P[V] = A; P[X] = B; P[Y] = C;
    var Mi = [(B[0] + C[0]) / 2, (B[1] + C[1]) / 2], u = [C[0] - B[0], C[1] - B[1]], L2 = u[0] * u[0] + u[1] * u[1];
    var tH = ((A[0] - B[0]) * u[0] + (A[1] - B[1]) * u[1]) / L2, H = [B[0] + tH * u[0], B[1] + tH * u[1]];
    var e1 = [(B[0] - A[0]) / Math.hypot(B[0] - A[0], B[1] - A[1]), (B[1] - A[1]) / Math.hypot(B[0] - A[0], B[1] - A[1])], e2 = [(C[0] - A[0]) / Math.hypot(C[0] - A[0], C[1] - A[1]), (C[1] - A[1]) / Math.hypot(C[0] - A[0], C[1] - A[1])];
    var type = pick(['mediatrice', 'hauteur', 'mediane', 'bissectrice']), Fg = { P: P, polys: [[V, X, Y]], lignes: [], ticks: [], droitXY: [], egaux: [] };
    if (type === 'mediatrice') { Fg.lignes.push([Mi, [Mi[0] - u[1], Mi[1] + u[0]], '(d)']); Fg.ticks.push([B, Mi, 1], [Mi, C, 1]); Fg.droitXY.push([Mi, C, [Mi[0] - u[1], Mi[1] + u[0]]]); }
    if (type === 'hauteur') { Fg.lignes.push([A, H, '(d)']); Fg.droitXY.push([H, C, A]); }
    if (type === 'mediane') { Fg.lignes.push([A, Mi, '(d)']); Fg.ticks.push([B, Mi, 2], [Mi, C, 2]); }
    if (type === 'bissectrice') { var w = [A[0] + e1[0] + e2[0], A[1] + e1[1] + e2[1]]; Fg.lignes.push([A, w, '(d)']); Fg.egaux.push([V, X, Y]); }
    var nomA = X + V + Y, cote = nomSeg(T, X, Y);
    var def = { mediatrice: 'la médiatrice de ' + seg(cote) + ' est perpendiculaire à ce côté en son milieu', hauteur: 'la hauteur issue de ' + V + ' passe par ' + V + ' et est perpendiculaire au côté opposé ' + seg(cote), mediane: 'la médiane issue de ' + V + ' passe par ' + V + ' et par le milieu du côté opposé ' + seg(cote), bissectrice: 'la bissectrice de l’angle ' + ang(nomA) + ' le partage en deux angles de même mesure' };
    var lu = { mediatrice: 'Les codages montrent un angle droit et deux longueurs égales sur ' + seg(cote) + '&#8239;: ', hauteur: 'Le codage montre un angle droit avec ' + seg(cote) + ', et (d) passe par ' + V + '&#8239;: ', mediane: '(d) passe par ' + V + ' et par le milieu de ' + seg(cote) + ' (deux longueurs égales codées)&#8239;: ', bissectrice: 'Les deux angles codés en ' + V + ' sont égaux&#8239;: ' };
    var txt = { mediatrice: 'La médiatrice de ' + seg(cote), hauteur: 'La hauteur issue de ' + V, mediane: 'La médiane issue de ' + V, bissectrice: 'La bissectrice de l’angle ' + ang(nomA) };
    var chips = Object.keys(txt).map(function (k) { return { h: txt[k], ok: k === type, why: lu[type] + def[type] + '. Ici, (d) est donc ' + txt[type].charAt(0).toLowerCase() + txt[type].slice(1) + '.' }; });
    return { kind: 'choix', math: 'Observe les codages de la figure. Quelle est la droite (d) dans le triangle ' + T + '&#8239;?', fig: Fg, chips: chipsDe(chips),
      aide: 'Médiatrice&#8239;: angle droit <b>et</b> milieu. Hauteur&#8239;: passe par un sommet, angle droit avec le côté opposé. Médiane&#8239;: passe par un sommet et le milieu du côté opposé. Bissectrice&#8239;: deux angles égaux.',
      bravo: lu[type] + def[type] + '.' };
  }

  function n7() {                                          // droite des milieux : calculer
    var t = ri(0, 2), L = lettres(5), A = L[0], B = L[1], C = L[2], I = L[3], J = L[4], T = A + B + C;
    var P = tri3(A, B, C, ri(7, 11), ri(5, 9), ri(5, 9)), mid = function (p, r) { return [(P[p][0] + P[r][0]) / 2, (P[p][1] + P[r][1]) / 2]; };
    var u = pick(['cm', 'mm']), val = function () { return u === 'mm' ? Q(ri(12, 99)) : decimal1(2, 14); };
    P[I] = mid(A, B); P[J] = mid(A, C);
    var F = { P: P, polys: [[A, B, C]], segs: [[I, J]], ticks: [[A, I, 1], [I, B, 1], [A, J, 2], [J, C, 2]] };
    if (t === 0) {
      var bc = val(), s = bc.div(2);
      F.cotes = [[B, C, cm(bc, u)], [I, J, '?', 'q']];
      return { kind: 'saisie', math: 'Dans le triangle ' + T + ', ' + I + ' est le milieu de ' + seg(A + B) + ' et ' + J + ' est le milieu de ' + seg(A + C) + '. On sait que ' + B + C + ' = ' + cm(bc, u) + '. Calcule ' + I + J + '.', fig: F,
        champs: [{ id: 'a', label: I + J, unite: u, sol: s }], aide: 'Le segment qui joint les milieux de deux côtés mesure la moitié du troisième côté.',
        bravo: seg(I + J) + ' joint les milieux de deux côtés&#8239;: d’après le théorème 2 de la droite des milieux, ' + I + J + ' = ' + frH(B + C, 2) + ' = ' + frH(D(bc), 2) + ' = ' + cm(s, u) + '.',
        diag: function (r) { var x = r.a; if (x && x.eq(bc.mul(2))) return 'C’est le contraire&#8239;: ' + I + J + ' est la <b>moitié</b> de ' + B + C + ', pas le double. ' + D(bc) + ' ÷ 2 = ' + cm(s, u) + '.'; return 'Théorème 2&#8239;: ' + I + J + ' = ' + frH(B + C, 2) + ' = ' + cm(s, u) + '.'; } };
    }
    if (t === 1) {
      var ij = val(), s2 = ij.mul(2);
      F.cotes = [[I, J, cm(ij, u)], [B, C, '?', 'q']];
      return { kind: 'saisie', math: 'Dans le triangle ' + T + ', ' + I + ' est le milieu de ' + seg(A + B) + ' et ' + J + ' est le milieu de ' + seg(A + C) + '. On sait que ' + I + J + ' = ' + cm(ij, u) + '. Calcule ' + B + C + '.', fig: F,
        champs: [{ id: 'a', label: B + C, unite: u, sol: s2 }], aide: 'Le segment qui joint les milieux de deux côtés mesure la moitié du troisième côté&#8239;: le troisième côté en est donc le double.',
        bravo: 'D’après le théorème 2, ' + I + J + ' = ' + frH(B + C, 2) + ', donc ' + B + C + ' = 2 × ' + D(ij) + ' = ' + cm(s2, u) + '.',
        diag: function (r) { var x = r.a; if (x && x.eq(ij.div(2))) return 'Ici, c’est ' + I + J + ' qui est la moitié de ' + B + C + '&#8239;: ' + B + C + ' = 2 × ' + D(ij) + ' = ' + cm(s2, u) + '.'; return B + C + ' = 2 × ' + I + J + ' = ' + cm(s2, u) + '.'; } };
    }
    var cd = val(), gi = val(), ei = cd.div(2), fd = gi.mul(2);
    F.ticks = [[A, I, 1], [I, B, 1]]; F.paral = [[I, J], [B, C]]; F.cotes = [[A, C, cm(cd, u)], [I, J, cm(gi, u)]];
    return { kind: 'saisie', math: 'Dans le triangle ' + T + ', ' + I + ' est le milieu de ' + seg(A + B) + ', ' + J + ' est un point de ' + seg(A + C) + ' et les droites (' + I + J + ') et (' + B + C + ') sont parallèles. On sait que ' + A + C + ' = ' + cm(cd, u) + ' et ' + I + J + ' = ' + cm(gi, u) + '. Calcule ' + A + J + ' et ' + B + C + '.', fig: F,
      champs: [{ id: 'a', label: A + J, unite: u, sol: ei }, { id: 'b', label: B + C, unite: u, sol: fd }],
      aide: 'Théorème 3&#8239;: une droite qui passe par le milieu d’un côté et qui est parallèle à un deuxième côté coupe le troisième en son milieu. Puis théorème 2.',
      bravo: 'D’après le théorème 3, ' + J + ' est le milieu de ' + seg(A + C) + '&#8239;: ' + A + J + ' = ' + D(cd) + ' ÷ 2 = ' + cm(ei, u) + '. Alors ' + seg(I + J) + ' joint deux milieux&#8239;: d’après le théorème 2, ' + B + C + ' = 2 × ' + D(gi) + ' = ' + cm(fd, u) + '.',
      diag: function () { return 'Théorème 3&#8239;: ' + J + ' est le milieu de ' + seg(A + C) + ', donc ' + A + J + ' = ' + cm(ei, u) + '. Théorème 2&#8239;: ' + I + J + ' = ' + frH(B + C, 2) + ', donc ' + B + C + ' = ' + cm(fd, u) + '.'; } };
  }

  function n8() {                                          // parallèles ? milieu ?
    var t = ri(0, 2), L = lettres(5), A = L[0], B = L[1], C = L[2], I = L[3], J = L[4], T = A + B + C;
    var P = tri3(A, B, C, ri(7, 11), ri(5, 9), ri(5, 9)), mid = function (p, r, k) { return [P[p][0] + (P[r][0] - P[p][0]) * k, P[p][1] + (P[r][1] - P[p][1]) * k]; };
    if (t === 0) {
      var ab = ri(3, 9) * 2, ac = ri(3, 9) * 2, deux = M.hasard() < 0.55, ai = ab / 2, aj = ac / 2;
      if (!deux) { if (M.hasard() < 0.5) ai = ab / 2 + pick([-1, 1]); else aj = ac / 2 + pick([-1, 1]); }
      P[I] = mid(A, B, ai / ab); P[J] = mid(A, C, aj / ac);
      var expl = deux ? A + I + ' = ' + ai + ' = ' + ab + ' ÷ 2 et ' + A + J + ' = ' + aj + ' = ' + ac + ' ÷ 2&#8239;: ' + I + ' et ' + J + ' sont les milieux de ' + seg(A + B) + ' et ' + seg(A + C) + '. D’après le théorème 1 de la droite des milieux, (' + I + J + ') et (' + B + C + ') sont parallèles.'
        : (ai * 2 !== ab ? A + I + ' = ' + ai + ' n’est pas la moitié de ' + A + B + ' = ' + ab : A + J + ' = ' + aj + ' n’est pas la moitié de ' + A + C + ' = ' + ac) + '&#8239;: ' + I + ' et ' + J + ' ne sont pas tous les deux des milieux, la droite des milieux ne permet pas de conclure.';
      return { kind: 'choix', math: 'Les points ' + A + ', ' + I + ', ' + B + ' sont alignés dans cet ordre, ainsi que les points ' + A + ', ' + J + ', ' + C + '. On sait que ' + A + I + ' = ' + ai + ' cm, ' + A + B + ' = ' + ab + ' cm, ' + A + J + ' = ' + aj + ' cm et ' + A + C + ' = ' + ac + ' cm. Que peut-on dire des droites (' + I + J + ') et (' + B + C + ')&#8239;?',
        fig: { P: P, polys: [[A, B, C]], segs: [[I, J]] },
        chips: chipsDe([{ h: '(' + I + J + ') et (' + B + C + ') sont parallèles&#8239;: ' + I + ' et ' + J + ' sont des milieux (théorème 1)', ok: deux, why: expl },
          { h: 'La droite des milieux ne permet pas de conclure&#8239;: ' + I + ' et ' + J + ' ne sont pas tous les deux des milieux', ok: !deux, why: expl },
          { h: '(' + I + J + ') et (' + B + C + ') sont perpendiculaires', ok: false, why: expl }]),
        aide: 'Vérifie si ' + I + ' est le milieu de ' + seg(A + B) + ' et si ' + J + ' est le milieu de ' + seg(A + C) + '.', bravo: expl };
    }
    if (t === 1) {
      P[I] = mid(A, B, 0.5); P[J] = mid(A, C, 0.5);
      var e = 'Dans le triangle ' + T + ', la droite passe par le milieu ' + I + ' de ' + seg(A + B) + ' et elle est parallèle à (' + B + C + ')&#8239;: d’après le théorème 3, elle coupe ' + seg(A + C) + ' en son milieu. ' + J + ' est le milieu de ' + seg(A + C) + '.';
      return { kind: 'choix', math: 'Dans le triangle ' + T + ', ' + I + ' est le milieu de ' + seg(A + B) + '. La droite parallèle à (' + B + C + ') qui passe par ' + I + ' coupe ' + seg(A + C) + ' en ' + J + '. Que peut-on dire du point ' + J + '&#8239;?',
        fig: { P: P, polys: [[A, B, C]], segs: [[I, J]], ticks: [[A, I, 1], [I, B, 1]], paral: [[I, J], [B, C]] },
        chips: chipsDe([{ h: J + ' est le milieu de ' + seg(A + C), ok: true }, { h: J + ' est le milieu de ' + seg(B + C), why: e }, { h: A + J + ' = ' + A + I, why: e }]),
        aide: 'Théorème 3&#8239;: une droite qui passe par le milieu d’un côté et qui est parallèle à un deuxième côté coupe le troisième côté en son milieu.', bravo: e };
    }
    P[I] = mid(A, B, 0.5); P[J] = mid(A, C, 0.5);
    var e2 = 'Dans le triangle ' + T + ', (' + I + J + ') passe par les milieux de deux côtés&#8239;: elle est parallèle au troisième côté (théorème 1) et ' + I + J + ' = ' + frH(B + C, 2) + ' (théorème 2).';
    return { kind: 'choix', math: 'Dans le triangle ' + T + ', ' + I + ' est le milieu de ' + seg(A + B) + ' et ' + J + ' est le milieu de ' + seg(A + C) + '. Que peut-on affirmer&#8239;?',
      fig: { P: P, polys: [[A, B, C]], segs: [[I, J]], ticks: [[A, I, 1], [I, B, 1], [A, J, 2], [J, C, 2]] },
      chips: chipsDe([{ h: '(' + I + J + ') et (' + B + C + ') sont parallèles et ' + I + J + ' = ' + B + C + ' ÷ 2', ok: true }, { h: '(' + I + J + ') et (' + B + C + ') sont perpendiculaires', why: e2 },
        { h: '(' + I + J + ') et (' + A + B + ') sont parallèles et ' + I + J + ' = ' + A + B + ' ÷ 2', why: e2 }, { h: I + J + ' = 2 × ' + B + C, why: e2 }]),
      aide: 'Les théorèmes 1 et 2 de la droite des milieux.', bravo: e2 };
  }

  /* ======================= 3e D3 ======================= */
  function triTrigo() {                                    // R angle droit, V sommet de l'angle étudié, W troisième sommet
    var L = lettres(3), T = L.join(''), R = L[ri(0, 2)], o = melange(L.filter(function (x) { return x !== R; })), V = o[0], W = o[1];
    return { L: L, T: T, R: R, V: V, W: W, adj: nomSeg(T, V, R), opp: nomSeg(T, R, W), hyp: nomSeg(T, V, W), angle: W + V + R };
  }
  function figTrigo(t, alpha, marque, cotes) {
    var a = Math.cos(M.rad(alpha)) * 6, b = Math.sin(M.rad(alpha)) * 6, F = { P: triRect(t.R, t.V, t.W, a, b), polys: [t.L], droit: [[t.R, t.V, t.W]], angles: [[t.V, t.W, t.R, marque]] };
    if (cotes) F.cotes = cotes; return F;
  }
  function n9() {                                          // adjacent, opposé, hypoténuse
    var t = triTrigo(), quoi = pick(['adjacent', 'opposé', 'hyp']), alpha = ri(25, 65);
    var bon = quoi === 'adjacent' ? t.adj : quoi === 'opposé' ? t.opp : t.hyp;
    var def = { adjacent: 'Le côté adjacent forme l’angle avec l’hypoténuse&#8239;: il touche le sommet ' + t.V + ' et l’angle droit. C’est ' + seg(t.adj) + '.', 'opposé': 'Le côté opposé ne touche pas le sommet ' + t.V + ' de l’angle&#8239;: c’est ' + seg(t.opp) + '.', hyp: 'L’hypoténuse est opposée à l’angle droit en ' + t.R + '&#8239;: c’est ' + seg(t.hyp) + '.' };
    return { kind: 'choix', math: 'Le triangle ' + t.T + ' est rectangle en ' + t.R + '. Pour l’angle ' + ang(t.angle) + ', quel est ' + (quoi === 'hyp' ? 'l’hypoténuse' : 'le côté ' + quoi) + '&#8239;?',
      fig: figTrigo(t, alpha, ''), chips: chipsDe([t.adj, t.opp, t.hyp].map(function (s) { return { h: seg(s), ok: s === bon, why: def[quoi] }; })),
      aide: 'Hypoténuse&#8239;: opposée à l’angle droit. Côté adjacent&#8239;: il forme l’angle avec l’hypoténuse. Côté opposé&#8239;: il ne touche pas le sommet de l’angle.', bravo: def[quoi] };
  }
  function n10() {                                         // écrire cos, sin, tan
    var t = triTrigo(), f = pick(['cos', 'sin', 'tan']), R = { cos: [t.adj, t.hyp], sin: [t.opp, t.hyp], tan: [t.opp, t.adj] };
    var e = function (g, r) { return g + '(' + ang(t.angle) + ') = ' + frH(r[0], r[1]); };
    var bonne = e(f, R[f]), vus = {}, chips = [];
    var cands = [[f, R[f], true], [f, [R[f][1], R[f][0]], false]].concat(['cos', 'sin', 'tan'].filter(function (g) { return g !== f; }).map(function (g) { return [g, R[f], false]; }));
    cands.forEach(function (c) { var h = e(c[0], c[1]); if (vus[h]) return; vus[h] = 1; chips.push({ h: h, ok: c[2], why: 'Pour l’angle ' + ang(t.angle) + '&#8239;: côté adjacent ' + seg(t.adj) + ', côté opposé ' + seg(t.opp) + ', hypoténuse ' + seg(t.hyp) + '. CAH-SOH-TOA&#8239;: ' + bonne + '.' }); });
    return { kind: 'choix', math: 'Le triangle ' + t.T + ' est rectangle en ' + t.R + '. Quelle égalité est vraie&#8239;?', fig: figTrigo(t, ri(25, 65), ''), chips: chipsDe(chips.slice(0, 4)),
      aide: 'cos = adjacent ÷ hypoténuse, sin = opposé ÷ hypoténuse, tan = opposé ÷ adjacent (CAH-SOH-TOA).', bravo: 'Côté ' + (f === 'cos' ? 'adjacent' : 'opposé') + ' ' + seg(R[f][0]) + ', ' + (f === 'tan' ? 'côté adjacent' : 'hypoténuse') + ' ' + seg(R[f][1]) + '&#8239;: ' + bonne + '.' };
  }
  function n11() {                                         // calculer une longueur
    var t = triTrigo(), alpha, conn, cher, val, v, sol, f, formule;
    var noms = { adj: t.adj, opp: t.opp, hyp: t.hyp };
    do {
      alpha = ri(20, 70); var paire = pick([['adj', 'hyp'], ['hyp', 'adj'], ['opp', 'hyp'], ['hyp', 'opp'], ['adj', 'opp'], ['opp', 'adj']]); conn = paire[0]; cher = paire[1];
      val = decimal1(2, 12); var c = Math.cos(M.rad(alpha)), s = Math.sin(M.rad(alpha)), ta = Math.tan(M.rad(alpha)), x = val.val();
      var tab = { 'adj>hyp': [x / c, 'cos', 'div'], 'hyp>adj': [x * c, 'cos', 'mul'], 'opp>hyp': [x / s, 'sin', 'div'], 'hyp>opp': [x * s, 'sin', 'mul'], 'adj>opp': [x * ta, 'tan', 'mul'], 'opp>adj': [x / ta, 'tan', 'div'] }[conn + '>' + cher];
      v = tab[0]; f = tab[1]; formule = tab[2];
    } while (!M.loinDuBord(v, 1) || v > 40 || v < 0.5);
    sol = M.arrondi(v, 1);
    var rap = { cos: [t.adj, t.hyp], sin: [t.opp, t.hyp], tan: [t.opp, t.adj] }[f];
    var eg = f + '(' + ang(t.angle) + ') = ' + frH(rap[0], rap[1]), num = function (n) { return n === noms[cher] ? noms[cher] : D(val); };
    var calc = noms[cher] + ' = ' + (formule === 'mul' ? D(val) + ' × ' + f + '(' + alpha + '°)' : frH(D(val), f + '(' + alpha + '°)'));
    var cotes = [[t.V, t.R, ''], [t.R, t.W, ''], [t.V, t.W, '']];
    var cle = function (n) { return n === 'adj' ? 0 : n === 'opp' ? 1 : 2; };
    cotes[cle(conn)][2] = cm(val); cotes[cle(cher)][2] = '?'; cotes[cle(cher)][3] = 'q';
    return { kind: 'saisie', calc: 'trigo', math: t.T + ' est un triangle rectangle en ' + t.R + ' tel que ' + noms[conn] + ' = ' + cm(val) + ' et ' + ang(t.angle) + ' = ' + alpha + '°. Calcule la longueur ' + noms[cher] + ', arrondie au millimètre.',
      fig: figTrigo(t, alpha, alpha + '°', cotes.filter(function (c) { return c[2]; })),
      champs: [{ id: 'a', label: noms[cher], unite: 'cm', sol: sol }],
      aide: 'Repère le côté connu et le côté cherché par rapport à l’angle ' + ang(t.angle) + ' (adjacent, opposé, hypoténuse), puis choisis cos, sin ou tan. Calculatrice en degrés.',
      bravo: seg(noms[cher]) + ' et ' + seg(noms[conn]) + '&#8239;: j’utilise ' + (f === 'cos' ? 'le cosinus' : f === 'sin' ? 'le sinus' : 'la tangente') + '. ' + eg + ', donc ' + calc + ' ≈ ' + cm(sol) + '.',
      diag: function (r) {
        var x = r.a, autre = formule === 'mul' ? val.val() / ({ cos: Math.cos, sin: Math.sin, tan: Math.tan })[f](M.rad(alpha)) : val.val() * ({ cos: Math.cos, sin: Math.sin, tan: Math.tan })[f](M.rad(alpha));
        var deb = x && x.eq(M.arrondi(autre, 1)) ? 'Tu as ' + (formule === 'mul' ? 'divisé au lieu de multiplier' : 'multiplié au lieu de diviser') + '. ' : x && x.eq(Q(Math.floor(v * 10), 10)) ? 'Attention à l’arrondi&#8239;: regarde le chiffre des centièmes. ' : '';
        return deb + 'Pour l’angle ' + ang(t.angle) + '&#8239;: ' + seg(noms[conn]) + ' est ' + (conn === 'hyp' ? 'l’hypoténuse' : 'le côté ' + (conn === 'adj' ? 'adjacent' : 'opposé')) + ' et ' + seg(noms[cher]) + ' ' + (cher === 'hyp' ? 'l’hypoténuse' : 'le côté ' + (cher === 'adj' ? 'adjacent' : 'opposé')) + '. ' + eg + ', donc ' + calc + ' ≈ ' + v.toFixed(3).replace('.', ',') + ' ≈ ' + cm(sol) + '.';
      } };
  }
  function n12() {                                         // calculer un angle
    var t = triTrigo(), paire, a, b, al;
    do {
      paire = pick([['adj', 'hyp', 'cos'], ['opp', 'hyp', 'sin'], ['opp', 'adj', 'tan']]); a = decimal1(2, 10); b = decimal1(2, 12);
      if (paire[1] === 'hyp' && b.cmp(a.add(Q(1, 2))) <= 0) { b = a.add(decimal1(0.5, 6)); }
      var x = a.val() / b.val();
      al = paire[2] === 'cos' ? M.deg(Math.acos(x)) : paire[2] === 'sin' ? M.deg(Math.asin(x)) : M.deg(Math.atan(x));
    } while (!M.loinDuBord(al, 0) || al < 5 || al > 85);
    var sol = M.arrondi(al, 0), noms = { adj: t.adj, opp: t.opp, hyp: t.hyp }, f = paire[2], inv = f + '⁻¹';
    var cotes = [[t.V, t.R, ''], [t.R, t.W, ''], [t.V, t.W, '']], cle = function (n) { return n === 'adj' ? 0 : n === 'opp' ? 1 : 2; };
    cotes[cle(paire[0])][2] = cm(a); cotes[cle(paire[1])][2] = cm(b);
    var eg = f + '(' + ang(t.angle) + ') = ' + frH(noms[paire[0]], noms[paire[1]]) + ' = ' + frH(D(a), D(b));
    return { kind: 'saisie', calc: 'trigo', math: t.T + ' est un triangle rectangle en ' + t.R + ' tel que ' + noms[paire[0]] + ' = ' + cm(a) + ' et ' + noms[paire[1]] + ' = ' + cm(b) + '. Calcule la mesure de l’angle ' + ang(t.angle) + ', arrondie au degré.',
      fig: figTrigo(t, al, '?', cotes.filter(function (c) { return c[2]; })),
      champs: [{ id: 'a', label: ang(t.angle), unite: '°', sol: sol }],
      aide: 'Les deux côtés connus te disent quel rapport utiliser (cos, sin ou tan). Calcule-le, puis utilise la touche ' + inv + ' de la calculatrice (en degrés).',
      bravo: eg + ', donc ' + ang(t.angle) + ' = ' + inv + '(' + frH(D(a), D(b)) + ') ≈ ' + D(sol) + '°.',
      diag: function (r) {
        var x = r.a, dd = x && x.eq(M.arrondi(90 - al, 0)) ? 'Tu as trouvé l’autre angle aigu (leur somme fait 90°). ' : '';
        return dd + 'Pour l’angle ' + ang(t.angle) + ', ' + seg(noms[paire[0]]) + ' est le côté ' + (paire[0] === 'adj' ? 'adjacent' : 'opposé') + ' et ' + seg(noms[paire[1]]) + ' ' + (paire[1] === 'hyp' ? 'l’hypoténuse' : 'le côté adjacent') + '&#8239;: ' + eg + ', donc l’angle vaut ' + inv + '(' + frH(D(a), D(b)) + ') ≈ ' + al.toFixed(2).replace('.', ',') + '° ≈ ' + D(sol) + '°.';
      } };
  }
  function n13() {                                         // choisir le rapport, angles complémentaires, rappel de Pythagore
    var k = ri(0, 2);
    if (k === 2) return egalitePyth(2);
    var t = triTrigo(), alpha = ri(15, 75);
    if (k === 1) {
      var autre = t.V + t.W + t.R, Wang = t.R + t.W + t.V, s = 90 - alpha;
      return { kind: 'saisie', math: 'Le triangle ' + t.T + ' est rectangle en ' + t.R + ' et l’angle ' + ang(t.angle) + ' mesure ' + alpha + '°. Quelle est la mesure de l’angle ' + ang(Wang) + '&#8239;?',
        fig: figTrigo(t, alpha, alpha + '°'), champs: [{ id: 'a', label: ang(Wang), unite: '°', sol: Q(s) }],
        aide: 'Dans un triangle rectangle, les deux angles aigus ont une somme de 90°.', bravo: ang(Wang) + ' = 90° − ' + alpha + '° = ' + s + '°.',
        diag: function (r) { var x = r.a; if (x && x.eq(180 - alpha)) return 'La somme des trois angles fait 180°, mais il y a aussi l’angle droit&#8239;: les deux angles aigus font 90° ensemble. 90° − ' + alpha + '° = ' + s + '°.'; return '90° − ' + alpha + '° = ' + s + '°.'; } };
    }
    var p = pick([['adj', 'hyp'], ['hyp', 'adj'], ['opp', 'hyp'], ['hyp', 'opp'], ['adj', 'opp'], ['opp', 'adj']]), noms = { adj: t.adj, opp: t.opp, hyp: t.hyp };
    var f = (p.indexOf('adj') >= 0 && p.indexOf('hyp') >= 0) ? 'cos' : (p.indexOf('opp') >= 0 && p.indexOf('hyp') >= 0) ? 'sin' : 'tan';
    var nomF = { cos: 'le cosinus', sin: 'le sinus', tan: 'la tangente' };
    var why = 'Pour l’angle ' + ang(t.angle) + '&#8239;: ' + seg(noms[p[0]]) + ' est ' + (p[0] === 'hyp' ? 'l’hypoténuse' : 'le côté ' + (p[0] === 'adj' ? 'adjacent' : 'opposé')) + ', ' + seg(noms[p[1]]) + ' est ' + (p[1] === 'hyp' ? 'l’hypoténuse' : 'le côté ' + (p[1] === 'adj' ? 'adjacent' : 'opposé')) + '. Le rapport qui les relie est ' + nomF[f] + '.';
    return { kind: 'choix', math: 'Le triangle ' + t.T + ' est rectangle en ' + t.R + '. On connaît l’angle ' + ang(t.angle) + ' et la longueur ' + noms[p[0]] + '&#8239;; on cherche la longueur ' + noms[p[1]] + '. Quel rapport utiliser&#8239;?',
      fig: figTrigo(t, alpha, ''), chips: ['cos', 'sin', 'tan'].map(function (g) { return { h: nomF[g].charAt(0).toUpperCase() + nomF[g].slice(1) + ' de l’angle ' + ang(t.angle), ok: g === f, why: why }; }),
      aide: 'CAH-SOH-TOA&#8239;: repère si les deux côtés sont l’adjacent, l’opposé ou l’hypoténuse.', bravo: why };
  }

  /* ======================= 3e D4 : Thalès ======================= */
  var RAPPORTS = [Q(1, 2), Q(1, 3), Q(2, 3), Q(3, 4), Q(2, 5), Q(3, 5), Q(4, 5), Q(3, 8), Q(5, 8), Q(5, 6), Q(4, 7), Q(3, 7)];
  function config(papillon) {
    var L = lettres(5), A = L[0], B = L[1], C = L[2], Mm = L[3], N = L[4];
    var P = tri3(A, B, C, ri(6, 10), ri(5, 9), ri(5, 9));
    return { A: A, B: B, C: C, M: Mm, N: N, P: P, pap: papillon };
  }
  function placer(c, k) {
    var s = c.pap ? -k : k, P = c.P;
    P[c.M] = [P[c.A][0] + s * (P[c.B][0] - P[c.A][0]), P[c.A][1] + s * (P[c.B][1] - P[c.A][1])];
    P[c.N] = [P[c.A][0] + s * (P[c.C][0] - P[c.A][0]), P[c.A][1] + s * (P[c.C][1] - P[c.A][1])];
  }
  function figThales(c) {
    var F = { P: c.P, segs: [[c.M, c.N, 'rouge'], [c.B, c.C, 'rouge']], paral: [[c.M, c.N], [c.B, c.C]] };
    if (c.pap) F.segs.push([c.B, c.M], [c.C, c.N]); else F.segs.push([c.A, c.B], [c.A, c.C]);
    return F;
  }
  function phraseConfig(c) {
    if (c.pap) return 'Les droites (' + c.B + c.M + ') et (' + c.C + c.N + ') se coupent en ' + c.A + ' et les droites (' + c.M + c.N + ') et (' + c.B + c.C + ') sont parallèles.';
    return 'Les points ' + c.A + ', ' + c.M + ', ' + c.B + ' sont alignés, ainsi que les points ' + c.A + ', ' + c.N + ', ' + c.C + ', et les droites (' + c.M + c.N + ') et (' + c.B + c.C + ') sont parallèles.';
  }
  function n14() {                                         // écrire les rapports
    var c = config(M.hasard() < 0.35); placer(c, c.pap ? 0.6 : 0.5);
    var A = c.A, a1 = A + c.M, b1 = A + c.B, a2 = A + c.N, b2 = A + c.C, a3 = c.M + c.N, b3 = c.B + c.C;
    var ok = frH(a1, b1) + ' = ' + frH(a2, b2) + ' = ' + frH(a3, b3);
    var w = [frH(a1, c.M + c.B) + ' = ' + frH(a2, c.N + c.C) + ' = ' + frH(a3, b3), frH(a1, b1) + ' = ' + frH(b2, a2) + ' = ' + frH(a3, b3), frH(b1, a1) + ' = ' + frH(a2, b2) + ' = ' + frH(a3, b3)];
    if (c.pap) w[0] = frH(a1, a2) + ' = ' + frH(b1, b2) + ' = ' + frH(a3, b3);
    var why = 'Les triangles ' + A + c.M + c.N + ' et ' + A + c.B + c.C + ' ont leurs côtés proportionnels&#8239;: chaque rapport s’écrit dans le même sens (côté du triangle ' + A + c.M + c.N + ' sur le côté correspondant du triangle ' + A + c.B + c.C + ')&#8239;: ' + ok + '.';
    return { kind: 'choix', math: phraseConfig(c) + ' Quelle égalité donne le théorème de Thalès&#8239;?', fig: figThales(c),
      chips: chipsDe([{ h: ok, ok: true }].concat(w.map(function (x) { return { h: x, why: why }; }))),
      aide: 'Repère les deux triangles ' + A + c.M + c.N + ' et ' + A + c.B + c.C + '&#8239;: écris « petit triangle sur grand triangle » avec des côtés qui se correspondent.', bravo: why };
  }
  function calculThales(pap) {
    var c = config(pap), k, big, small, sol, v, cherche, connus, idc, r;
    do {
      k = pap ? pick([Q(2, 5), Q(3, 5), Q(4, 5), Q(5, 4), Q(3, 2), Q(4, 3), Q(5, 6), Q(9, 5), Q(5, 9), Q(2, 3)]) : pick(RAPPORTS);
      big = [decimal1(4, 12), decimal1(4, 12), decimal1(4, 12)];
      small = big.map(function (x) { return x.mul(k); });
      var paireK = ri(0, 2), autres = [0, 1, 2].filter(function (i) { return i !== paireK; });
      idc = pick(autres); var autre = autres[0] === idc ? autres[1] : autres[0];
      var cs = M.hasard() < 0.5 ? 'small' : 'big';      // on cherche un côté du petit ou du grand triangle
      cherche = { i: idc, cote: cs };
      connus = [[paireK, 'small'], [paireK, 'big'], [idc, cs === 'small' ? 'big' : 'small'], [autre, M.hasard() < 0.5 ? 'small' : 'big']];
      var val = function (i, s) { return s === 'small' ? small[i] : big[i]; };
      v = val(idc, cs); r = connus.every(function (cn) { var x = val(cn[0], cn[1]); return x.estDecimal() && x.nbDec() <= 2; });
      var exact = v.estDecimal() && v.nbDec() <= 2;
      if (!exact) { sol = M.arrondi(v.val(), 1); r = r && M.loinDuBord(v.val(), 1); } else sol = v;
    } while (!r || connus.some(function (cn) { var x = cn[1] === 'small' ? small[cn[0]] : big[cn[0]]; return x.cmp(Q(1)) < 0 || x.cmp(Q(25)) > 0; }) || (function () { var s = big.map(function (x) { return x.val(); }).sort(function (a, b) { return a - b; }); return s[2] > s[0] + s[1] - 1; }()));
    c.P = tri3(c.A, c.B, c.C, big[2].val(), big[1].val(), big[0].val());
    placer(c, k.val());
    var A = c.A, nomS = [A + c.M, A + c.N, c.M + c.N], nomB = [A + c.B, A + c.C, c.B + c.C];
    var nm = function (i, s) { return s === 'small' ? nomS[i] : nomB[i]; }, vv = function (i, s) { return s === 'small' ? small[i] : big[i]; };
    var donnees = melange(connus).map(function (cn) { return nm(cn[0], cn[1]) + ' = ' + cm(vv(cn[0], cn[1])); });
    var exact = v.estDecimal() && v.nbDec() <= 2, x = nm(cherche.i, cherche.cote);
    var pk = connus[0][0], eg = frH(nomS[0], nomB[0]) + ' = ' + frH(nomS[1], nomB[1]) + ' = ' + frH(nomS[2], nomB[2]);
    var connuPartenaire = vv(cherche.i, cherche.cote === 'small' ? 'big' : 'small');
    var calc = cherche.cote === 'small' ? x + ' = ' + frH(D(connuPartenaire) + ' × ' + D(small[pk]), D(big[pk])) : x + ' = ' + frH(D(connuPartenaire) + ' × ' + D(big[pk]), D(small[pk]));
    var F = figThales(c);
    return { kind: 'saisie', calc: 'thales', math: phraseConfig(c) + ' On donne ' + donnees.slice(0, 3).join(', ') + ' et ' + donnees[3] + '. Calcule ' + x + (exact ? '' : ', arrondie au millimètre') + '.', fig: F,
      champs: [{ id: 'a', label: x, unite: 'cm', sol: sol }],
      aide: 'Écris l’égalité des trois rapports, remplace par les longueurs connues, choisis les deux rapports utiles (dont celui qui contient ' + x + ') et utilise les produits en croix.',
      bravo: 'D’après le théorème de Thalès&#8239;: ' + eg + '. Avec ' + frH(nomS[pk], nomB[pk]) + ' = ' + frH(D(small[pk]), D(big[pk])) + '&#8239;: ' + calc + (exact ? ' = ' : ' ≈ ') + cm(sol) + '.',
      diag: function (rep) {
        var y = rep.a, inv = cherche.cote === 'small' ? connuPartenaire.mul(big[pk]).div(small[pk]) : connuPartenaire.mul(small[pk]).div(big[pk]);
        var d0 = y && (y.eq(inv) || (inv.estDecimal() && inv.nbDec() <= 2 ? false : y.eq(M.arrondi(inv.val(), 1)))) ? 'Les rapports ont été écrits à l’envers&#8239;: chaque rapport doit être « côté du triangle ' + A + c.M + c.N + ' sur côté correspondant du triangle ' + A + c.B + c.C + ' ». ' : '';
        return d0 + eg + '&#8239;: ' + calc + (exact ? ' = ' : ' ≈ ') + cm(sol) + '.';
      } };
  }
  function n15() { return calculThales(false); }
  function n16() { return calculThales(true); }
  function n17() {                                         // réciproque, contraposée, ordre des points
    var c = config(false), A = c.A, piege = M.hasard() < 0.25, egal = piege || M.hasard() < 0.5;
    var ab = Q(ri(4, 15)), ac = Q(ri(4, 15)), k = pick(RAPPORTS), am = ab.mul(k), an = ac.mul(k);
    while (!am.estDecimal() || am.nbDec() > 1 || !an.estDecimal() || an.nbDec() > 1) { ab = Q(ri(4, 15)); ac = Q(ri(4, 15)); k = pick(RAPPORTS); am = ab.mul(k); an = ac.mul(k); }
    if (!egal) { an = an.add(M.hasard() < 0.5 ? Q(1, 2) : Q(-1, 2)); if (an.cmp(Q(1, 2)) < 0) an = an.add(1); }
    placer(c, k.val());
    if (piege) c.P[c.M] = [c.P[A][0] - (c.P[c.B][0] - c.P[A][0]) * k.val(), c.P[A][1] - (c.P[c.B][1] - c.P[A][1]) * k.val()];
    else if (!egal) c.P[c.N] = [c.P[A][0] + (c.P[c.C][0] - c.P[A][0]) * an.div(ac).val(), c.P[A][1] + (c.P[c.C][1] - c.P[A][1]) * an.div(ac).val()];
    var ordre = piege ? 'Les points ' + c.M + ', ' + A + ', ' + c.B + ' sont alignés dans cet ordre, et les points ' + A + ', ' + c.N + ', ' + c.C + ' sont alignés dans cet ordre.' : 'Les points ' + A + ', ' + c.M + ', ' + c.B + ' sont alignés dans cet ordre, ainsi que les points ' + A + ', ' + c.N + ', ' + c.C + '.';
    var r1 = frH(A + c.M, A + c.B) + ' = ' + frH(D(am), D(ab)), r2 = frH(A + c.N, A + c.C) + ' = ' + frH(D(an), D(ac));
    var eq = am.div(ab).eq(an.div(ac));
    var expl = 'Calcul séparé des rapports&#8239;: ' + r1 + (am.div(ab).estDecimal() && am.div(ab).nbDec() <= 3 ? ' = ' + D(am.div(ab)) : '') + ' et ' + r2 + (an.div(ac).estDecimal() && an.div(ac).nbDec() <= 3 ? ' = ' + D(an.div(ac)) : '') + '. ' +
      (piege ? 'Les rapports sont égaux, mais ' + c.M + ' et ' + c.N + ' ne sont pas du même côté de ' + A + '&#8239;: les points ne sont pas alignés dans le même ordre, donc (' + c.M + c.N + ') et (' + c.B + c.C + ') ne sont pas parallèles.'
        : eq ? 'Les rapports sont égaux et les points sont alignés dans le même ordre&#8239;: d’après la réciproque du théorème de Thalès, (' + c.M + c.N + ') et (' + c.B + c.C + ') sont parallèles.' : 'Les rapports sont différents&#8239;: d’après la contraposée du théorème de Thalès, (' + c.M + c.N + ') et (' + c.B + c.C + ') ne sont pas parallèles.');
    var juste = piege ? 2 : eq ? 0 : 1;
    var F = { P: c.P, segs: [[c.M, c.N], [c.B, c.C], [piege ? c.M : A, c.B], [A, c.C]] };
    return { kind: 'choix', calc: 'thales', math: ordre + ' On donne ' + A + c.M + ' = ' + cm(am) + ', ' + A + c.B + ' = ' + cm(ab) + ', ' + A + c.N + ' = ' + cm(an) + ' et ' + A + c.C + ' = ' + cm(ac) + '. Les droites (' + c.M + c.N + ') et (' + c.B + c.C + ') sont-elles parallèles&#8239;?', fig: F,
      chips: [{ h: 'Oui, d’après la réciproque du théorème de Thalès', ok: juste === 0, why: expl }, { h: 'Non, d’après la contraposée du théorème de Thalès', ok: juste === 1, why: expl }, { h: 'Non&#8239;: les points ne sont pas alignés dans le même ordre', ok: juste === 2, why: expl }],
      aide: 'Vérifie l’ordre des points, puis calcule séparément ' + frH(A + c.M, A + c.B) + ' et ' + frH(A + c.N, A + c.C) + ' et compare.', bravo: expl };
  }

  /* ======================= catalogue ======================= */
  M.NIVEAUX = {
    1: { t: 'Hypoténuse et égalité de Pythagore', g: n1 }, 2: { t: 'Calculer l’hypoténuse', g: n2 }, 3: { t: 'Calculer un côté de l’angle droit', g: n3 },
    4: { t: 'Le triangle est-il rectangle&#8239;?', g: n4 }, 5: { t: 'Cercle circonscrit et angle droit', g: n5 },
    6: { t: 'Les droites remarquables', g: n6 }, 7: { t: 'Droite des milieux&#8239;: calculer', g: n7 }, 8: { t: 'Droite des milieux&#8239;: démontrer', g: n8 },
    9: { t: 'Adjacent, opposé, hypoténuse', g: n9 }, 10: { t: 'Cosinus, sinus, tangente', g: n10 }, 11: { t: 'Calculer une longueur', g: n11 }, 12: { t: 'Calculer un angle', g: n12 }, 13: { t: 'Choisir le bon outil', g: n13 },
    14: { t: 'Écrire les rapports de Thalès', g: n14 }, 15: { t: 'Thalès&#8239;: triangles emboîtés', g: n15 }, 16: { t: 'Thalès&#8239;: le papillon', g: n16 }, 17: { t: 'Parallèles ou pas&#8239;?', g: n17 }
  };
  M.PACKS = [
    { classe: '4e', ch: 'D3', titre: 'Triangle rectangle', url: '/4e/d3/', ami: 'filou', niv: [1, 2, 3, 4, 5] },
    { classe: '4e', ch: 'D4', titre: 'Triangle et proportionnalité', url: '/4e/d4/', ami: 'filou', niv: [6, 7, 8] },
    { classe: '3e', ch: 'D3', titre: 'Triangle rectangle', url: '/3e/d3/', ami: 'lino', niv: [9, 10, 11, 12, 13] },
    { classe: '3e', ch: 'D4', titre: 'Triangle et proportionnalité', url: '/3e/d4/', ami: 'moka', niv: [14, 15, 16, 17] }
  ];
}());
