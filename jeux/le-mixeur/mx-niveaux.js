/* mx-niveaux.js — Le Mixeur de Moka (π Pi, famille F6) : les 20 niveaux, rangés par chapitre.
   Chaque générateur rend une question :
     { kind: 'saisie' | 'doser' | 'choix', intro, math (consigne), tab (tableau), graph (repère), champs | curseurs | chips,
       aide (coup de pouce), bravo (explication quand c'est juste), diag(rep) (explication de l'erreur) }.
   Notions et écritures EXACTES des cours de Pi :
     6e P1 (programme 2025) : fois plus / fois moins, définition, quotients égaux, coefficient, passage par l'unité, linéarité,
        tableau de proportionnalité, échelle 1/n (plan → réalité). Pas de « produit en croix » (non enseigné en 6e).
     5e D1 (BO n° 10 du 5 mars 2026) : reconnaître, quatre procédures, pourcentages (appliquer, calculer), échelle, vitesse moyenne,
        points alignés avec l'origine.
     5e D2 : « en fonction de », formule → tableau de valeurs, produire une formule, lire un graphique, proportionnalité et graphique.
     4e B1 : quatrième proportionnelle (produits en croix), ratio a:b, partage proportionnel, pourcentages de tête et calculés,
        coefficient multiplicateur (augmentation, diminution : sens direct seulement, aucun pourcentage d'évolution à retrouver). */
(function () {
  'use strict';
  var M = window.MX, Q = M.Q, ri = M.ri, pick = M.pick, melange = M.melange, D = M.fmtD, E = M.fmtE, frH = M.frH;

  /* ---------- petits outils d'écriture ---------- */
  function q(x) { return M.toQ(x); }
  function ligne(tete, cells) { return { tete: tete, cells: cells }; }
  function champ(id) { return { champ: id }; }
  function fois(k) { return '×&#8239;' + k; }
  function chipsDe(liste) { return melange(liste); }
  var OBJETS = [['cahiers', 'cahier'], ['stylos', 'stylo'], ['baguettes', 'baguette'], ['crayons', 'crayon'], ['gommes', 'gomme'], ['classeurs', 'classeur'], ['ballons', 'ballon'], ['bougies', 'bougie']];
  function de(m) { return (/^[aeiouyhéè]/i.test(m) ? 'd’' : 'de ') + m; }
  var FRUITS = ['pommes', 'poires', 'tomates', 'cerises', 'carottes', 'abricots', 'oranges', 'prunes'];

  /* ======================= 6e P1 ======================= */
  var FOIS = { 2: 'deux', 3: 'trois', 4: 'quatre', 5: 'cinq', 6: 'six' };
  function n1() {                                           // fois plus, fois moins
    var t = ri(0, 2);
    if (t === 0) {
      var pr = M.deuxPrenoms(), obj = pick(['billes', 'cartes', 'timbres', 'autocollants', 'coquillages', 'perles']), k = ri(2, 6), plus = M.hasard() < 0.5;
      var n = plus ? ri(4, 60) : k * ri(3, 30), sol = plus ? n * k : n / k;
      return { kind: 'saisie', math: pr[0] + ' a ' + n + ' ' + obj + '. ' + pr[1] + ' en a ' + FOIS[k] + ' fois ' + (plus ? 'plus' : 'moins') + '. Combien de ' + obj + ' a ' + pr[1] + '&#8239;?',
        champs: [{ id: 'a', label: 'Nombre de ' + obj + ' de ' + pr[1], unite: '', sol: Q(sol) }],
        aide: '« ' + FOIS[k] + ' fois plus » se traduit par une multiplication par ' + k + '&#8239;; « ' + FOIS[k] + ' fois moins » par une division par ' + k + '.',
        bravo: FOIS[k].charAt(0).toUpperCase() + FOIS[k].slice(1) + ' fois ' + (plus ? 'plus' : 'moins') + '&#8239;: ' + n + (plus ? ' × ' : ' ÷ ') + k + ' = ' + sol + '.',
        diag: function (r) {
          var x = r.a; if (!x) return 'Écris un nombre dans la case.';
          if (x.eq(plus ? Q(n, k) : Q(n * k))) return 'Attention au sens&#8239;: « fois ' + (plus ? 'plus' : 'moins') + ' » se traduit par une ' + (plus ? 'multiplication' : 'division') + '. Ici ' + n + (plus ? ' × ' : ' ÷ ') + k + ' = ' + sol + '.';
          if (x.eq(n + k) || x.eq(n - k)) return '« Fois plus » ou « fois moins », ce n’est pas ajouter ni enlever ' + k + '&#8239;: on multiplie ou on divise par ' + k + '. Ici ' + n + (plus ? ' × ' : ' ÷ ') + k + ' = ' + sol + '.';
          return 'Le calcul à faire est ' + n + (plus ? ' × ' : ' ÷ ') + k + ' = ' + sol + '.';
        } };
    }
    if (t === 1) {
      var mots = [['le double', 2, 1], ['le triple', 3, 1], ['le quadruple', 4, 1], ['la moitié', 2, -1], ['le tiers', 3, -1], ['le quart', 4, -1]], m = pick(mots);
      var base = m[2] > 0 ? (M.hasard() < 0.7 ? Q(ri(6, 250)) : Q(ri(11, 199), 10)) : (M.hasard() < 0.7 ? Q(m[1] * ri(3, 60)) : Q(m[1] * ri(11, 99), 10));
      var s = m[2] > 0 ? base.mul(m[1]) : base.div(m[1]);
      return { kind: 'saisie', math: 'Combien vaut ' + m[0] + ' de ' + D(base) + '&#8239;?', champs: [{ id: 'a', label: m[0].charAt(0).toUpperCase() + m[0].slice(1) + ' de ' + D(base), unite: '', sol: s }],
        aide: 'Le double&#8239;: × 2, le triple&#8239;: × 3, le quadruple&#8239;: × 4. La moitié&#8239;: ÷ 2, le tiers&#8239;: ÷ 3, le quart&#8239;: ÷ 4.',
        bravo: m[0].charAt(0).toUpperCase() + m[0].slice(1) + ' de ' + D(base) + '&#8239;: ' + D(base) + (m[2] > 0 ? ' × ' : ' ÷ ') + m[1] + ' = ' + D(s) + '.',
        diag: function (r) {
          var x = r.a; if (!x) return 'Écris un nombre dans la case.';
          if (x.eq(m[2] > 0 ? base.div(m[1]) : base.mul(m[1]))) return 'Tu as fait l’opération inverse. ' + m[0].charAt(0).toUpperCase() + m[0].slice(1) + ', c’est ' + (m[2] > 0 ? 'multiplier' : 'diviser') + ' par ' + m[1] + '&#8239;: ' + D(base) + (m[2] > 0 ? ' × ' : ' ÷ ') + m[1] + ' = ' + D(s) + '.';
          return D(base) + (m[2] > 0 ? ' × ' : ' ÷ ') + m[1] + ' = ' + D(s) + '.';
        } };
    }
    var k2 = ri(2, 6), b = ri(5, 120), a = b * k2;
    return { kind: 'saisie', math: a + ' est combien de fois plus grand que ' + b + '&#8239;?', champs: [{ id: 'a', label: 'Nombre de fois', unite: 'fois', sol: Q(k2) }],
      aide: 'Cherche par quel nombre il faut multiplier ' + b + ' pour obtenir ' + a + '&#8239;: c’est le quotient ' + a + ' ÷ ' + b + '.',
      bravo: a + ' = ' + b + ' × ' + k2 + '&#8239;: ' + a + ' est ' + FOIS[k2] + ' fois plus grand que ' + b + ', et ' + b + ' est ' + FOIS[k2] + ' fois plus petit que ' + a + '.',
      diag: function (r) { var x = r.a; if (!x) return 'Écris un nombre dans la case.'; if (x.eq(a - b)) return 'Tu as calculé la différence ' + a + ' − ' + b + '. « Combien de fois plus », c’est une division&#8239;: ' + a + ' ÷ ' + b + ' = ' + k2 + '.'; return a + ' ÷ ' + b + ' = ' + k2 + ', car ' + b + ' × ' + k2 + ' = ' + a + '.'; } };
  }

  /* recettes : quantités pour N personnes et pour M personnes, toutes deux multiples du pas du curseur */
  var RECETTES = [
    { plat: 'une pâte à crêpes', ingr: [['Farine', 'g', 10, 5, 12], ['Lait', 'mL', 25, 4, 10], ['Œufs', '', 1, 1, 2]] },
    { plat: 'un gâteau au yaourt', ingr: [['Farine', 'g', 10, 6, 12], ['Sucre', 'g', 5, 6, 14], ['Œufs', '', 1, 1, 2]] },
    { plat: 'un smoothie', ingr: [['Bananes', '', 1, 1, 2], ['Lait', 'mL', 25, 4, 10], ['Fraises', 'g', 10, 4, 10]] },
    { plat: 'une compote', ingr: [['Pommes', 'g', 50, 3, 8], ['Sucre', 'g', 5, 2, 8], ['Eau', 'mL', 10, 2, 6]] },
    { plat: 'une salade de fruits', ingr: [['Mangues', '', 1, 1, 2], ['Raisin', 'g', 10, 3, 9], ['Jus d’orange', 'mL', 10, 3, 8]] }
  ];
  var PAIRES = [[4, 6], [6, 4], [4, 2], [2, 4], [4, 8], [8, 6], [6, 9], [3, 6], [6, 2], [2, 6], [8, 4], [4, 10], [6, 8], [8, 12], [6, 3], [10, 4]];
  function recette(nIngr) {
    var R = pick(RECETTES), P = pick(PAIRES), N = P[0], Mm = P[1], g = M.pgcd(N, Mm), ingr = [];
    melange(R.ingr).slice(0, nIngr).forEach(function (it) {
      var pas = it[2], j = ri(it[3], it[4]), w = pas * j, qN = w * N / g, qM = w * Mm / g;
      ingr.push({ nom: it[0], u: it[1], pas: pas, qN: qN, qM: qM, w: w });
    });
    return { R: R, N: N, M: Mm, g: g, ingr: ingr };
  }
  function uniteH(u) { return u ? ' (en ' + u + ')' : ''; }
  function n2() {                                          // adapter une recette : curseurs
    var r = recette(M.hasard() < 0.5 ? 2 : 3), N = r.N, Mm = r.M, g = r.g;
    var tab = [ligne('Nombre de personnes', [String(N), String(Mm)])];
    var curs = r.ingr.map(function (it, i) {
      var id = 'c' + i, max = Math.ceil(Math.max(it.qN, it.qM) * 1.6 / it.pas) * it.pas;
      if (max < it.qM + 3 * it.pas) max = it.qM + 3 * it.pas;
      tab.push(ligne(it.nom + uniteH(it.u), [D(Q(it.qN)), { curseur: id }]));
      return { id: id, label: it.nom, unite: it.u, min: Q(0), max: Q(max), pas: Q(it.pas), sol: Q(it.qM), depart: Q(it.qN), ingr: true };
    });
    var etape = function (it) { return it.nom + '&#8239;: pour ' + g + ' personne' + (g > 1 ? 's' : '') + ', ' + D(Q(it.qN)) + ' ÷ ' + (N / g) + ' = ' + D(Q(it.w)) + '&#8239;; pour ' + Mm + ' personnes, ' + D(Q(it.w)) + ' × ' + (Mm / g) + ' = ' + D(Q(it.qM)) + (it.u ? ' ' + it.u : '') + '.'; };
    return { kind: 'doser', math: 'Moka a une recette pour ' + N + ' personnes. Règle les curseurs pour préparer ' + r.R.plat + ' pour ' + Mm + ' personnes.', tab: tab, curseurs: curs,
      aide: g === N ? 'Passe de ' + N + ' à ' + Mm + ' personnes&#8239;: c’est ' + (Mm / N) + ' fois plus, donc chaque quantité est multipliée par ' + (Mm / N) + '.' : 'Calcule d’abord les quantités pour ' + g + ' personne' + (g > 1 ? 's' : '') + ' (' + (N / g) + ' fois moins que ' + N + '), puis pour ' + Mm + ' personnes (' + (Mm / g) + ' fois plus).',
      bravo: r.ingr.map(etape).join(' '),
      diag: function (rep) {
        var faux = r.ingr.filter(function (it, i) { return !(rep['c' + i] && rep['c' + i].eq(it.qM)); });
        var add = faux.filter(function (it, i) { var v = rep['c' + r.ingr.indexOf(it)]; return v && v.eq(it.qN + (Mm - N)); });
        var deb = add.length ? 'Tu as ajouté ou enlevé autant que de personnes en plus ou en moins&#8239;: en cuisine, les quantités sont proportionnelles au nombre de personnes, on multiplie ou on divise. ' : '';
        return deb + faux.map(etape).join(' ');
      } };
  }

  /* tableaux : proportionnels ou non */
  var CONTEXTES_T = [
    ['Masse de pommes (en kg)', 'Prix (en €)', 'prix'], ['Nombre de places', 'Prix (en €)', 'prix'], ['Nombre de roses', 'Prix (en €)', 'prix'],
    ['Nombre de cahiers', 'Prix (en €)', 'prix'], ['Nombre de séances', 'Tarif (en €)', 'prix'], ['Durée (en h)', 'Distance (en km)', 'dist'], ['Nombre de yaourts', 'Prix payé (en €)', 'prix']
  ];
  function tableauProp(ncol, decimaux) {
    var C = pick(CONTEXTES_T), xs = [];
    while (xs.length < ncol) { var x = ri(1, 16); if (xs.indexOf(x) < 0) xs.push(x); }
    xs.sort(function (a, b) { return a - b; });
    if (decimaux && M.hasard() < 0.5) xs = [ri(2, 4)].map(function (a) { var t = [a]; while (t.length < ncol) t.push(t[t.length - 1] * 2); return t; })[0];
    var k = C[2] === 'dist' ? Q(ri(4, 18) * 5) : (decimaux ? Q(ri(21, 95) * 5, 100) : Q(ri(11, 60), 10));
    var ys = xs.map(function (x) { return k.mul(x); }), prop = M.hasard() < 0.5, type = 'prop';
    if (!prop) {
      if (M.hasard() < 0.3 && C[2] === 'prix') { var b = Q(ri(2, 9)); ys = xs.map(function (x) { return k.mul(x).add(b); }); type = 'abo'; }
      else { var j = ri(1, ncol - 1), d = C[2] === 'dist' ? Q(5 * ri(1, 3)) : Q(ri(1, 6) * 10, 100); ys[j] = M.hasard() < 0.5 && ys[j].cmp(d) > 0 ? ys[j].sub(d) : ys[j].add(d); type = 'faux'; }
    }
    var fmt = C[2] === 'prix' ? E : D;
    return { C: C, xs: xs, ys: ys, k: k, prop: prop, type: type, fmt: fmt };
  }
  function qProp(ncol, decimaux) {
    var T = tableauProp(ncol, decimaux), xs = T.xs, ys = T.ys, fmt = T.fmt, k = T.k;
    var quot = xs.map(function (x, i) { return ys[i].div(x); });
    var q1 = quot[0].estDecimal() && quot[0].nbDec() <= 3 ? quot[0] : k.add(Q(1, 10)), txtQ = xs.map(function (x, i) { var qq = quot[i]; return fmt(ys[i]) + ' ÷ ' + x + ' = ' + (qq.estDecimal() && qq.nbDec() <= 3 ? D(qq) : 'environ ' + D(Q(Math.round(qq.val() * 1000), 1000))); }).join('&#8239;; ');
    var ok = T.prop ? 'Oui&#8239;: on multiplie toujours par ' + D(k) : 'Non&#8239;: ce n’est pas un tableau de proportionnalité';
    var chips = [{ h: ok, ok: true }];
    if (T.prop) {
      chips.push({ h: 'Non&#8239;: ce n’est pas un tableau de proportionnalité', why: 'Les quotients sont tous égaux&#8239;: ' + txtQ + '. C’est bien un tableau de proportionnalité, de coefficient ' + D(k) + '.' });
      chips.push({ h: 'Oui&#8239;: on divise toujours par ' + D(k), why: 'On passe de la 1re ligne à la 2e en <b>multipliant</b> par le coefficient&#8239;: ' + xs[0] + ' × ' + D(k) + ' = ' + fmt(ys[0]) + '.' });
    } else {
      chips.push({ h: 'Oui&#8239;: on multiplie toujours par ' + D(q1), why: 'Vérifie toutes les colonnes&#8239;: ' + txtQ + '. Un seul quotient différent suffit&#8239;: ce n’est pas un tableau de proportionnalité.' });
      chips.push({ h: 'Oui&#8239;: on divise toujours par ' + D(q1), why: 'On ne divise pas, et surtout les quotients ne sont pas tous égaux&#8239;: ' + txtQ + '.' });
    }
    var tab = [ligne(T.C[0], xs.map(String)), ligne(T.C[1], ys.map(fmt))];
    return { kind: 'choix', math: 'Ce tableau est-il un tableau de proportionnalité&#8239;?', tab: tab, chips: chipsDe(chips),
      aide: 'Divise chaque nombre de la 2e ligne par le nombre de la 1re ligne de la même colonne. Si tous les quotients sont égaux, c’est un tableau de proportionnalité.',
      bravo: 'Les quotients&#8239;: ' + txtQ + '. ' + (T.prop ? 'Ils sont tous égaux&#8239;: coefficient ' + D(k) + '.' : T.type === 'abo' ? 'Ils ne sont pas égaux (il y a un montant fixe en plus, comme un abonnement).' : 'Un quotient est différent&#8239;: pas de proportionnalité.') };
  }
  var SITUATIONS = [
    ['Le prix payé pour des pommes vendues au même prix le kilogramme est-il proportionnel à la masse achetée&#8239;?', true, 'Le prix au kilo est le coefficient&#8239;: 2 fois plus de pommes coûtent 2 fois plus cher.'],
    ['La pointure d’un enfant est-elle proportionnelle à son âge&#8239;?', false, 'La pointure ne double pas quand l’âge double&#8239;: à 22 ans, on ne chausse pas deux fois plus grand qu’à 11 ans.'],
    ['La taille d’une personne est-elle proportionnelle à son âge&#8239;?', false, 'On ne mesure pas deux fois plus à 20 ans qu’à 10 ans&#8239;: ce n’est pas une situation de proportionnalité.'],
    ['Le salaire, pour un même salaire horaire, est-il proportionnel au nombre d’heures travaillées&#8239;?', true, 'Le salaire horaire est le coefficient&#8239;: 3 fois plus d’heures, 3 fois plus d’argent.'],
    ['Le prix de cahiers identiques est-il proportionnel au nombre de cahiers achetés&#8239;?', true, 'Le prix unitaire est le coefficient&#8239;: on multiplie le nombre de cahiers par le prix d’un cahier.'],
    ['La masse d’un enfant est-elle proportionnelle à son âge&#8239;?', false, 'La masse ne double pas chaque fois que l’âge double&#8239;: pas de proportionnalité.'],
    ['Un club demande 10 € d’adhésion puis 3 € par séance. Le prix total est-il proportionnel au nombre de séances&#8239;?', false, 'À cause des 10 € d’adhésion, 2 séances (16 €) ne coûtent pas le double d’1 séance (13 €).']
  ];
  function qSituation() {
    var s = pick(SITUATIONS);
    return { kind: 'choix', math: s[0], chips: chipsDe([{ h: 'Oui, c’est une situation de proportionnalité', ok: s[1], why: s[2] }, { h: 'Non, ce n’est pas une situation de proportionnalité', ok: !s[1], why: s[2] }]),
      aide: 'Demande-toi&#8239;: si l’une des grandeurs double (ou triple), est-ce que l’autre double (ou triple) aussi&#8239;?', bravo: s[2] };
  }
  function n3() { return M.hasard() < 0.7 ? qProp(3, false) : qSituation(); }

  function n4() {                                          // curseur coefficient : la 2e ligne se remplit
    var C = pick([['Masse (en kg)', 'Prix (en €)', E], ['Prix initial (en €)', 'Réduction (en €)', E], ['Nombre de paquets', 'Masse (en kg)', D], ['Longueur (en m)', 'Prix (en €)', E]]);
    var k = C[1].indexOf('Réduction') === 0 ? Q(ri(1, 5), 10) : Q(ri(3, 50), 10), xs = [];
    while (xs.length < 4) { var x = M.hasard() < 0.75 ? Q(ri(2, 20)) : Q(ri(11, 95) * 5, 10); if (!xs.some(function (y) { return y.eq(x); })) xs.push(x); }
    xs.sort(function (a, b) { return a.cmp(b); });
    var j = ri(0, 3), y = k.mul(xs[j]);
    var cells = xs.map(function (x, i) { return i === j ? { cible: C[2](y) } : { live: 'k', x: x, fmt: C[2] }; });
    var dep; do { dep = Q(ri(1, 60), 10); } while (dep.eq(k));
    var pct = C[1].indexOf('Réduction') === 0;
    return { kind: 'doser', math: 'Glisse le curseur sur le coefficient de proportionnalité. La 2e ligne se remplit toute seule&#8239;: le coefficient doit donner la case connue.',
      tab: [ligne(C[0], xs.map(function (x) { return C[2] === E && C[0].indexOf('Prix') === 0 ? E(x) : D(x); })), ligne(C[1], cells)],
      curseurs: [{ id: 'k', label: 'Coefficient', prefixe: '×', unite: '', min: Q(1, 10), max: Q(6), pas: Q(1, 10), sol: k, depart: dep }],
      aide: 'Le coefficient est le quotient de la case connue par le nombre au-dessus&#8239;: ' + C[2](y) + ' ÷ ' + D(xs[j]) + '.',
      bravo: 'Coefficient&#8239;: ' + C[2](y) + ' ÷ ' + D(xs[j]) + ' = ' + D(k) + '. Toute la 2e ligne s’obtient en multipliant par ' + D(k) + (pct ? '&#8239;; multiplier par ' + D(k) + ' = ' + frH(k.mul(100).n, 100) + ', c’est prendre ' + k.mul(100).n + '&nbsp;% du prix.' : '.'),
      diag: function (r) {
        var v = r.k; if (!v) return 'Déplace le curseur.';
        if (v.eq(y.sub(xs[j]))) return 'Tu as calculé une différence (' + C[2](y) + ' − ' + D(xs[j]) + '). Le coefficient est un <b>quotient</b>&#8239;: ' + C[2](y) + ' ÷ ' + D(xs[j]) + ' = ' + D(k) + '.';
        return 'Avec × ' + D(v) + ', la case connue donnerait ' + D(xs[j]) + ' × ' + D(v) + ' = ' + C[2](xs[j].mul(v)) + ' au lieu de ' + C[2](y) + '. Le bon coefficient&#8239;: ' + C[2](y) + ' ÷ ' + D(xs[j]) + ' = ' + D(k) + '.';
      } };
  }

  function n5() {                                          // passage par l'unité, linéarité
    var t = ri(0, 2);
    if (t === 0) {
      var o = pick(OBJETS), a = pick([2, 3, 4, 5, 6, 8, 10]), u = Q(ri(15, 450), 100), b; do { b = ri(2, 20); } while (b === a);
      var pa = u.mul(a), pb = u.mul(b);
      return { kind: 'saisie', math: a + ' ' + o[0] + ' identiques coûtent ' + E(pa) + ' €. Combien coûtent ' + b + ' ' + o[0] + '&#8239;?',
        tab: [ligne('Nombre de ' + o[0], [String(a), '1', String(b)]), ligne('Prix (en €)', [E(pa), '', champ('a')])],
        champs: [{ id: 'a', label: 'Prix de ' + b + ' ' + o[0], unite: '€', sol: pb }],
        aide: 'Passe par l’unité&#8239;: combien coûte 1 ' + o[1] + '&#8239;? Puis multiplie par ' + b + '.',
        bravo: '1 ' + o[1] + '&#8239;: ' + E(pa) + ' ÷ ' + a + ' = ' + E(u) + ' €. ' + b + ' ' + o[0] + '&#8239;: ' + b + ' × ' + E(u) + ' = ' + E(pb) + ' €.',
        diag: function (r) {
          var x = r.a; if (!x) return 'Écris le prix dans la case.';
          if (x.eq(pa.add(b - a))) return 'Tu as ajouté ' + (b - a) + ' € parce qu’il y a ' + (b - a) + ' ' + o[0] + ' de plus&#8239;: en proportionnalité, on multiplie. 1 ' + o[1] + ' coûte ' + E(pa) + ' ÷ ' + a + ' = ' + E(u) + ' €, donc ' + b + ' ' + o[0] + ' coûtent ' + E(pb) + ' €.';
          if (x.eq(pa.mul(b))) return 'Tu as multiplié le prix de ' + a + ' ' + o[0] + ' par ' + b + '. Calcule d’abord le prix d’<b>un seul</b> ' + o[1] + '&#8239;: ' + E(pa) + ' ÷ ' + a + ' = ' + E(u) + ' €, puis ' + b + ' × ' + E(u) + ' = ' + E(pb) + ' €.';
          return '1 ' + o[1] + ' coûte ' + E(pa) + ' ÷ ' + a + ' = ' + E(u) + ' €, donc ' + b + ' ' + o[0] + ' coûtent ' + b + ' × ' + E(u) + ' = ' + E(pb) + ' €.';
        } };
    }
    if (t === 1) {
      var p = M.prenom(), f = pick(FRUITS), m = ri(2, 5), uk = Q(ri(24, 138) * 5, 100), tot = uk.mul(m);
      return { kind: 'saisie', math: p + ' a payé ' + E(tot) + ' € pour ' + m + ' kg ' + de(f) + '. Quel est le prix au kilogramme&#8239;?',
        tab: [ligne('Masse (en kg)', [String(m), '1']), ligne('Prix (en €)', [E(tot), champ('a')])],
        champs: [{ id: 'a', label: 'Prix d’un kilogramme', unite: '€', sol: uk }],
        aide: 'Pour 1 kg, c’est ' + m + ' fois moins que pour ' + m + ' kg&#8239;: on divise par ' + m + '.',
        bravo: 'Pour 1 kg (' + m + ' fois moins)&#8239;: ' + E(tot) + ' ÷ ' + m + ' = ' + E(uk) + ' €.',
        diag: function (r) { var x = r.a; if (!x) return 'Écris le prix dans la case.'; if (x.eq(tot.mul(m))) return 'Pour 1 kg, on paie moins que pour ' + m + ' kg&#8239;: il faut diviser. ' + E(tot) + ' ÷ ' + m + ' = ' + E(uk) + ' €.'; return E(tot) + ' ÷ ' + m + ' = ' + E(uk) + ' €.'; } };
    }
    var R = pick(RECETTES), P = pick(PAIRES), N = P[0], Mm = P[1], g = M.pgcd(N, Mm), it = pick(R.ingr.filter(function (x) { return x[1] === 'g'; }) .concat([['Farine', 'g', 10, 4, 12]]));
    var w = it[2] * ri(it[3], it[4]), qN = w * N / g, qM = w * Mm / g, nom = it[0].toLowerCase();
    return { kind: 'saisie', math: 'Pour ' + N + ' personnes, il faut ' + qN + ' g de ' + nom + '. Quelle masse de ' + nom + ' faut-il pour ' + Mm + ' personnes&#8239;?',
      tab: [ligne('Nombre de personnes', [String(N), String(Mm)]), ligne(it[0] + ' (en g)', [String(qN), champ('a')])],
      champs: [{ id: 'a', label: it[0] + ' pour ' + Mm + ' personnes', unite: 'g', sol: Q(qM) }],
      aide: 'Cherche d’abord la masse pour ' + g + ' personne' + (g > 1 ? 's' : '') + ', puis pour ' + Mm + ' personnes.',
      bravo: 'Pour ' + g + ' personne' + (g > 1 ? 's' : '') + '&#8239;: ' + qN + ' ÷ ' + (N / g) + ' = ' + w + ' g. Pour ' + Mm + '&#8239;: ' + w + ' × ' + (Mm / g) + ' = ' + qM + ' g.',
      diag: function (r) { var x = r.a; if (!x) return 'Écris la masse dans la case.'; if (x.eq(qN + Mm - N)) return 'On n’ajoute pas un gramme par personne&#8239;! La masse est proportionnelle au nombre de personnes&#8239;: ' + qN + ' ÷ ' + (N / g) + ' = ' + w + ' g pour ' + g + ', puis ' + w + ' × ' + (Mm / g) + ' = ' + qM + ' g.'; return 'Pour ' + g + '&#8239;: ' + qN + ' ÷ ' + (N / g) + ' = ' + w + ' g&#8239;; pour ' + Mm + '&#8239;: ' + w + ' × ' + (Mm / g) + ' = ' + qM + ' g.'; } };
  }

  var ECHELLES6 = [100, 200, 250, 500, 1000, 2000, 5000, 10000, 15000, 20000, 25000, 50000];
  function n6() {                                          // échelles (plan → réalité)
    var Ec = pick(ECHELLES6), l = M.hasard() < 0.25 ? Q(1) : (M.hasard() < 0.6 ? Q(ri(2, 25)) : Q(ri(11, 99), 10)), cm = l.mul(Ec), m = cm.div(100);
    var ll = l.eq(1) ? '1 cm sur le plan représente' : 'Sur le plan, une longueur mesure ' + D(l) + ' cm. Elle représente';
    return { kind: 'saisie', math: 'Un plan est à l’échelle ' + M.echH(Ec) + '. ' + ll + ' combien de centimètres en réalité, soit combien de mètres&#8239;?',
      champs: [{ id: 'a', label: 'En réalité, en centimètres', unite: 'cm', sol: cm }, { id: 'b', label: 'En réalité, en mètres', unite: 'm', sol: m }],
      aide: 'L’échelle ' + M.echH(Ec) + ' veut dire que 1 cm sur le plan représente ' + D(Q(Ec)) + ' cm en réalité. Pour passer des centimètres aux mètres, on divise par 100.',
      bravo: D(l) + ' × ' + D(Q(Ec)) + ' = ' + D(cm) + ' cm, soit ' + D(m) + ' m (on divise par 100).',
      diag: function (r) {
        var s = [];
        if (!(r.a && r.a.eq(cm))) s.push(r.a && r.a.eq(l.div(Ec)) ? 'En réalité, c’est plus grand que sur le plan&#8239;: on multiplie par ' + D(Q(Ec)) + ', on ne divise pas. ' : '');
        if (r.a && r.a.eq(cm) && r.b && !r.b.eq(m)) s.push(r.b.eq(cm.div(1000)) || r.b.eq(cm.mul(100)) || r.b.eq(cm.div(10)) ? 'Dans 1 m, il y a 100 cm&#8239;: on divise les centimètres par 100. ' : '');
        return s.join('') + D(l) + ' × ' + D(Q(Ec)) + ' = ' + D(cm) + ' cm, soit ' + D(cm) + ' ÷ 100 = ' + D(m) + ' m.';
      } };
  }

  /* ======================= 5e D1 ======================= */
  function n7() { return M.hasard() < 0.8 ? qProp(M.hasard() < 0.5 ? 3 : 4, true) : qSituation(); }

  function n8() {                                          // quatre procédures : linéarité
    var o = pick(OBJETS), u = Q(ri(30, 190) * 5, 100), n1v = ri(2, 6), n2v; do { n2v = ri(3, 9); } while (n2v === n1v || n2v === 2 * n1v);
    var cand = [[n1v + n2v, 'somme'], [Math.abs(n2v - n1v), 'diff'], [2 * n1v, 'd1'], [3 * n1v, 't1'], [2 * n2v, 'd2'], [n1v + 2 * n2v, 's2']].filter(function (c) { return c[0] > 0 && c[0] !== n1v && c[0] !== n2v; });
    var c1 = pick(cand), c2; do { c2 = pick(cand); } while (c2[0] === c1[0]);
    var p1 = u.mul(n1v), p2 = u.mul(n2v);
    var expl = function (c) {
      var a = c[0], pa = u.mul(a), lo = Math.min(n1v, n2v), hi = Math.max(n1v, n2v), plo = u.mul(lo), phi = u.mul(hi);
      if (c[1] === 'somme') return a + ' = ' + n1v + ' + ' + n2v + '&#8239;: ' + E(p1) + ' + ' + E(p2) + ' = ' + E(pa) + ' €.';
      if (c[1] === 'diff') return a + ' = ' + hi + ' − ' + lo + '&#8239;: ' + E(phi) + ' − ' + E(plo) + ' = ' + E(pa) + ' €.';
      if (c[1] === 'd1' || c[1] === 't1') return a + ' = ' + n1v + ' × ' + (a / n1v) + '&#8239;: ' + E(p1) + ' × ' + (a / n1v) + ' = ' + E(pa) + ' €.';
      if (c[1] === 'd2') return a + ' = ' + n2v + ' × 2&#8239;: ' + E(p2) + ' × 2 = ' + E(pa) + ' €.';
      return a + ' = ' + n1v + ' + ' + n2v + ' + ' + n2v + '&#8239;: ' + E(p1) + ' + ' + E(p2) + ' + ' + E(p2) + ' = ' + E(pa) + ' €.';
    };
    return { kind: 'saisie', math: 'Pour ' + E(p1) + ' €, on achète ' + n1v + ' ' + o[0] + '. Pour ' + E(p2) + ' €, on en achète ' + n2v + '. Le prix est proportionnel au nombre de ' + o[0] + '. Calcule le prix de ' + c1[0] + ' ' + o[0] + ' et le prix de ' + c2[0] + ' ' + o[0] + '.',
      tab: [ligne('Nombre de ' + o[0], [String(n1v), String(n2v), String(c1[0]), String(c2[0])]), ligne('Prix (en €)', [E(p1), E(p2), champ('a'), champ('b')])],
      champs: [{ id: 'a', label: 'Prix de ' + c1[0] + ' ' + o[0], unite: '€', sol: u.mul(c1[0]) }, { id: 'b', label: 'Prix de ' + c2[0] + ' ' + o[0], unite: '€', sol: u.mul(c2[0]) }],
      aide: 'Additionne ou soustrais des colonnes (linéarité additive), multiplie une colonne (linéarité multiplicative), ou passe par le prix d’un seul ' + o[1] + '.',
      bravo: expl(c1) + ' ' + expl(c2),
      diag: function (r) { return [[c1, r.a], [c2, r.b]].filter(function (z) { return !(z[1] && z[1].eq(u.mul(z[0][0]))); }).map(function (z) { return expl(z[0]); }).join(' ') + ' (Ou bien&#8239;: 1 ' + o[1] + ' coûte ' + E(p1) + ' ÷ ' + n1v + ' = ' + E(u) + ' €.)'; } };
  }

  function n9() {                                          // pourcentages
    var t = ri(0, 3);
    if (t === 0) {
      var V = 500 * ri(2, 18), tp = pick([10, 20, 25, 30, 40, 60, 70, 75, 80, 90]), s = V * tp / 100;
      return { kind: 'saisie', math: 'Une citerne de ' + D(Q(V)) + ' L est remplie d’eau à ' + tp + '&nbsp;%. Quelle quantité d’eau contient-elle&#8239;?',
        champs: [{ id: 'a', label: 'Quantité d’eau', unite: 'L', sol: Q(s) }],
        aide: 'Prendre ' + tp + '&nbsp;% d’une quantité, c’est la multiplier par ' + frH(tp, 100) + '.',
        bravo: frH(tp, 100) + ' × ' + D(Q(V)) + ' = ' + D(Q(s)) + ' L.',
        diag: function (r) { var x = r.a; if (!x) return 'Écris la quantité.'; if (x.eq(V - s)) return 'Tu as calculé ce qui manque pour la remplir. L’eau contenue, c’est ' + tp + '&nbsp;% de ' + D(Q(V)) + '&#8239;: ' + D(Q(s)) + ' L.'; if (x.eq(tp)) return tp + '&nbsp;% n’est pas une quantité de litres&#8239;: il faut calculer ' + frH(tp, 100) + ' × ' + D(Q(V)) + ' = ' + D(Q(s)) + ' L.'; return frH(tp, 100) + ' × ' + D(Q(V)) + ' = ' + D(Q(s)) + ' L.'; } };
    }
    if (t === 1) {
      var N = 20 * ri(10, 40), tq = 5 * ri(1, 19), p = N * tq / 100;
      return { kind: 'saisie', math: 'Un collège de ' + N + ' élèves compte ' + p + ' demi-pensionnaires. Quel pourcentage des élèves sont demi-pensionnaires&#8239;?',
        champs: [{ id: 'a', label: 'Pourcentage de demi-pensionnaires', unite: '%', sol: Q(tq) }],
        aide: 'Calcule la proportion ' + frH(p, N) + ', puis écris-la avec le dénominateur 100.',
        bravo: frH(p, N) + ' = ' + D(Q(tq, 100)) + ' = ' + frH(tq, 100) + '&#8239;: ' + tq + '&nbsp;% des élèves.',
        diag: function (r) { var x = r.a; if (!x) return 'Écris le pourcentage.'; if (x.eq(Q(tq, 100))) return 'Tu as trouvé la proportion ' + D(Q(tq, 100)) + '&#8239;: en pourcentage, c’est ' + frH(tq, 100) + ', soit ' + tq + '&nbsp;%.'; return frH(p, N) + ' = ' + D(Q(tq, 100)) + ' = ' + frH(tq, 100) + '&#8239;: ' + tq + '&nbsp;%.'; } };
    }
    if (t === 2) {
      var P = ri(4, 80) * 5, tr = pick([10, 15, 20, 25, 30, 40]), rab = Q(P * tr, 100), np = Q(P).sub(rab);
      return { kind: 'saisie', math: 'Un article coûte ' + P + ' €. Le commerçant accorde un rabais de ' + tr + '&nbsp;%. Calcule le montant du rabais, puis le nouveau prix.',
        champs: [{ id: 'a', label: 'Montant du rabais', unite: '€', sol: rab }, { id: 'b', label: 'Nouveau prix', unite: '€', sol: np }],
        aide: 'Rabais&#8239;: ' + frH(tr, 100) + ' × ' + P + '. Nouveau prix&#8239;: ' + P + ' − rabais.',
        bravo: 'Rabais&#8239;: ' + frH(tr, 100) + ' × ' + P + ' = ' + E(rab) + ' €. Nouveau prix&#8239;: ' + P + ' − ' + E(rab) + ' = ' + E(np) + ' €.',
        diag: function (r) { var s = ''; if (r.a && r.a.eq(tr)) s = 'Le rabais n’est pas de ' + tr + ' €, mais de ' + tr + '&nbsp;% du prix. '; if (r.b && r.b.eq(P - tr)) s += 'On n’enlève pas ' + tr + ' €&#8239;: on enlève ' + tr + '&nbsp;% de ' + P + ' €. '; return s + 'Rabais&#8239;: ' + frH(tr, 100) + ' × ' + P + ' = ' + E(rab) + ' €&#8239;; nouveau prix&#8239;: ' + P + ' − ' + E(rab) + ' = ' + E(np) + ' €.'; } };
    }
    var Nf = pick([20, 25, 50, 200, 400, 500]), tf = Nf === 25 ? 4 * ri(1, 24) : Nf === 20 ? 5 * ri(1, 19) : Nf === 50 ? 2 * ri(1, 49) : Nf === 200 ? ri(1, 99) : Nf === 400 ? ri(1, 99) : ri(1, 99), pf = Nf * tf / 100;
    if (!Number.isInteger(pf)) { tf = 25; pf = Nf / 4; }
    return { kind: 'saisie', math: 'Dans un village, ' + pf + ' foyers sur ' + Nf + ' utilisent des panneaux solaires. Quel pourcentage des foyers cela représente-t-il&#8239;?',
      champs: [{ id: 'a', label: 'Pourcentage des foyers', unite: '%', sol: Q(tf) }],
      aide: 'Un pourcentage, c’est une proportion ramenée à 100&#8239;: ' + pf + ' sur ' + Nf + ', c’est combien sur 100&#8239;?',
      bravo: Nf > 100 ? 'On divise par ' + (Nf / 100) + ' pour passer de ' + Nf + ' à 100&#8239;: ' + pf + ' ÷ ' + (Nf / 100) + ' = ' + tf + '. Donc ' + tf + '&nbsp;%.' : 'On multiplie par ' + (100 / Nf) + ' pour passer de ' + Nf + ' à 100&#8239;: ' + pf + ' × ' + (100 / Nf) + ' = ' + tf + '. Donc ' + tf + '&nbsp;%.',
      diag: function (r) { var x = r.a; if (!x) return 'Écris le pourcentage.'; if (x.eq(pf)) return pf + ' foyers sur ' + Nf + ', ce n’est pas ' + pf + ' sur 100. Ramène à 100&#8239;: ' + tf + '&nbsp;%.'; return pf + ' sur ' + Nf + ', c’est ' + tf + ' sur 100&#8239;: ' + tf + '&nbsp;%.'; } };
  }

  var DUREES = [['15 min', Q(1, 4)], ['30 min', Q(1, 2)], ['45 min', Q(3, 4)], ['20 min', Q(1, 3)], ['1 h 30 min', Q(3, 2)], ['2 h', Q(2)], ['3 h', Q(3)], ['2 h 30 min', Q(5, 2)], ['1 h 15 min', Q(5, 4)]];
  function n10() {                                         // échelles et vitesses
    var t = ri(0, 3);
    if (t === 0) {
      var Ec, L, s; do { Ec = pick([50, 100, 200, 250, 500]); L = ri(3, 40); s = Q(L * 100, Ec); } while (s.nbDec() > 1);
      return { kind: 'saisie', math: 'Une salle mesure ' + L + ' m de long. On la dessine sur un plan à l’échelle ' + M.echH(Ec) + '. Quelle est sa longueur sur le plan, en centimètres&#8239;?',
        champs: [{ id: 'a', label: 'Longueur sur le plan', unite: 'cm', sol: s }],
        aide: 'Convertis d’abord en centimètres&#8239;: ' + L + ' m = ' + D(Q(L * 100)) + ' cm. Sur le plan, c’est ' + Ec + ' fois plus petit.',
        bravo: L + ' m = ' + D(Q(L * 100)) + ' cm et ' + D(Q(L * 100)) + ' ÷ ' + Ec + ' = ' + D(s) + ' cm.',
        diag: function (r) { var x = r.a; if (!x) return 'Écris la longueur.'; if (x.eq(Q(L, Ec))) return 'Les deux longueurs doivent être dans la même unité&#8239;: convertis ' + L + ' m en centimètres avant de diviser. ' + D(Q(L * 100)) + ' ÷ ' + Ec + ' = ' + D(s) + ' cm.'; return L + ' m = ' + D(Q(L * 100)) + ' cm et ' + D(Q(L * 100)) + ' ÷ ' + Ec + ' = ' + D(s) + ' cm.'; } };
    }
    if (t === 1) {
      var Ek = pick([25000, 50000, 100000, 200000]), l = Q(ri(2, 30)), km = l.mul(Ek).div(100000);
      if (km.nbDec() > 2) l = Q(ri(1, 9) * 2);
      km = l.mul(Ek).div(100000);
      return { kind: 'saisie', math: 'Sur une carte à l’échelle ' + M.echH(Ek) + ', deux villages sont à ' + D(l) + ' cm l’un de l’autre. Quelle est la distance réelle, en kilomètres&#8239;?',
        champs: [{ id: 'a', label: 'Distance réelle', unite: 'km', sol: km }],
        aide: '1 cm sur la carte représente ' + D(Q(Ek)) + ' cm, soit ' + D(Q(Ek, 100000)) + ' km. Dans 1 km, il y a 100 000 cm.',
        bravo: D(l) + ' × ' + D(Q(Ek)) + ' = ' + D(l.mul(Ek)) + ' cm, soit ' + D(km) + ' km.',
        diag: function (r) { var x = r.a; if (!x) return 'Écris la distance.'; if (x.eq(l.mul(Ek))) return 'Ta réponse est en centimètres. 1 km = 100 000 cm&#8239;: ' + D(l.mul(Ek)) + ' cm = ' + D(km) + ' km.'; return D(l) + ' × ' + D(Q(Ek)) + ' = ' + D(l.mul(Ek)) + ' cm = ' + D(km) + ' km.'; } };
    }
    var du, v, dist; do { du = pick(DUREES); v = Q(4 * ri(3, 25)); dist = v.mul(du[1]); } while (!dist.estEntier());
    if (t === 2) {
      return { kind: 'saisie', math: 'Un cycliste roule à vitesse constante, à ' + D(v) + ' km/h, pendant ' + du[0] + '. Quelle distance parcourt-il&#8239;?',
        champs: [{ id: 'a', label: 'Distance parcourue', unite: 'km', sol: dist }],
        aide: 'À vitesse constante, la distance est proportionnelle à la durée&#8239;: distance = durée × vitesse. En 1 h, il parcourt ' + D(v) + ' km.',
        bravo: du[0] + ' = ' + (du[1].estEntier() ? du[1].n + ' h' : frH(du[1].n, du[1].d) + ' h') + '&#8239;: ' + D(v) + ' × ' + (du[1].estEntier() ? du[1].n : frH(du[1].n, du[1].d)) + ' = ' + D(dist) + ' km.',
        diag: function (r) { var x = r.a; if (!x) return 'Écris la distance.'; return 'En 1 h, il parcourt ' + D(v) + ' km. ' + du[0] + ', c’est ' + (du[1].estEntier() ? du[1].n + ' h' : frH(du[1].n, du[1].d) + ' h') + '&#8239;: ' + D(v) + ' × ' + (du[1].estEntier() ? du[1].n : frH(du[1].n, du[1].d)) + ' = ' + D(dist) + ' km.'; } };
    }
    return { kind: 'saisie', math: 'Un train parcourt ' + D(dist) + ' km en ' + du[0] + ' à vitesse constante. Quelle est sa vitesse moyenne, en km/h&#8239;?',
      champs: [{ id: 'a', label: 'Vitesse moyenne', unite: 'km/h', sol: v }],
      aide: 'La vitesse en km/h, c’est la distance parcourue en 1 heure&#8239;: vitesse = distance ÷ durée (durée en heures).',
      bravo: (function () { var mn = du[1].mul(60).n, g = M.pgcd(mn, 60), nb = mn / g, d1 = dist.div(nb), avant = mn > 60 && g !== 60 ? du[0] + ' = ' + mn + ' min. ' : '';
        return avant + (g === 60 ? 'En 1 h&#8239;: ' + D(dist) + ' ÷ ' + nb + ' = ' + D(v) + ' km/h.' : (nb === 1 ? 'En ' + g + ' min, il parcourt ' + D(dist) + ' km' : 'En ' + g + ' min&#8239;: ' + D(dist) + ' ÷ ' + nb + ' = ' + D(d1) + ' km') + '&#8239;; en 1 h (' + (60 / g) + ' × ' + g + ' min)&#8239;: ' + D(d1) + ' × ' + (60 / g) + ' = ' + D(v) + ' km/h.'); }()),
      diag: function (r) { var x = r.a; if (!x) return 'Écris la vitesse.'; if (x.eq(dist)) return 'C’est la distance parcourue en ' + du[0] + ', pas en 1 heure. Ramène à 1 h&#8239;: ' + D(v) + ' km/h.'; return 'Ramène à 1 h&#8239;: ' + D(dist) + ' km en ' + du[0] + ', c’est ' + D(v) + ' km en 1 h.'; } };
  }

  /* repères : points à coordonnées entières sur un quadrillage */
  var REPERES = [['durée (min)', 'distance (km)'], ['masse (kg)', 'prix (€)'], ['nombre de séances', 'prix (€)'], ['volume (L)', 'masse (kg)']];
  function qGraphe() {
    var R = pick(REPERES), type = pick(['prop', 'affine', 'courbe']), xs = [], pts;
    while (xs.length < 4) { var x = ri(1, 10); if (xs.indexOf(x) < 0) xs.push(x); }
    xs.sort(function (a, b) { return a - b; });
    if (type === 'prop') { var k = ri(1, 4); if (M.hasard() < 0.4) xs = xs.slice(0, 3).concat([0]); pts = xs.map(function (x) { return [x, k * x]; }); }
    else if (type === 'affine') { var k2 = ri(1, 3), b = ri(2, 6); pts = xs.map(function (x) { return [x, k2 * x + b]; }); }
    else { var ys; do { xs = [ri(1, 3), ri(4, 5), ri(6, 7), ri(8, 10)]; ys = xs.map(function (x) { return Math.round(x * x / 3); }); } while (ys[1] * (xs[2] - xs[0]) === ys[0] * (xs[2] - xs[1]) + ys[2] * (xs[1] - xs[0])); pts = xs.map(function (x, i) { return [x, ys[i]]; }); }
    pts.sort(function (a, b) { return a[0] - b[0]; });
    var ymax = Math.max.apply(null, pts.map(function (p) { return p[1]; }));
    var oks = { prop: 'Oui&#8239;: les points sont alignés avec l’origine du repère', affine: 'Non&#8239;: ils sont alignés, mais pas avec l’origine', courbe: 'Non&#8239;: les points ne sont pas alignés' };
    var why = { prop: 'Les points sont sur une droite qui passe par l’origine&#8239;: c’est une situation de proportionnalité.', affine: 'Les points sont alignés, mais la droite ne passe pas par l’origine (pour 0, on n’a pas 0)&#8239;: ce n’est pas une situation de proportionnalité.', courbe: 'Les points ne sont pas sur une même droite&#8239;: ce n’est pas une situation de proportionnalité.' };
    var chips = Object.keys(oks).map(function (t) { return { h: oks[t], ok: t === type, why: why[type] }; });
    return { kind: 'choix', math: 'Ce graphique peut-il représenter une situation de proportionnalité&#8239;?', graph: { pts: pts, xmax: 10, ymax: Math.max(10, Math.ceil(ymax / 5) * 5), xlab: R[0], ylab: R[1] },
      chips: chipsDe(chips), aide: 'Deux grandeurs proportionnelles sont représentées par des points alignés sur une droite qui passe par l’origine du repère.', bravo: why[type] };
  }
  function n11() { return qGraphe(); }

  /* ======================= 5e D2 ======================= */
  function formule() {
    var t = ri(0, 3);
    if (t === 0) { var k = Q(ri(3, 16) * 5, 10), f = pick(FRUITS); return { t: t, f: function (x) { return k.mul(x); }, txt: 'y = ' + D(k) + ' × x', lx: 'Masse x (en kg)', ly: 'Prix y (en €)', fy: E, intro: 'On note x la masse ' + de(f) + ' achetée (en kg) et y le prix à payer (en €).', v: 'y', l: 'x', k: k }; }
    if (t === 1) return { t: t, f: function (x) { return q(x).mul(4); }, txt: 'P = 4 × c', lx: 'Côté c (en cm)', ly: 'Périmètre P (en cm)', fy: D, intro: 'Le périmètre P d’un carré s’exprime en fonction de la longueur c de son côté.', v: 'P', l: 'c' };
    if (t === 2) return { t: t, f: function (x) { return q(x).mul(x); }, txt: 'A = c × c', lx: 'Côté c (en cm)', ly: 'Aire A (en cm²)', fy: D, intro: 'L’aire A d’un carré s’exprime en fonction de la longueur c de son côté.', v: 'A', l: 'c' };
    var kk = Q(ri(2, 9)), b = Q(ri(5, 20));
    return { t: t, f: function (x) { return kk.mul(x).add(b); }, txt: 'y = ' + D(kk) + ' × x + ' + D(b), lx: 'Nombre de séances x', ly: 'Prix y (en €)', fy: E, intro: 'Un club demande ' + D(b) + ' € d’inscription, puis ' + D(kk) + ' € par séance. On note x le nombre de séances et y le prix à payer (en €).', v: 'y', l: 'x' };
  }
  function n12() {                                         // formule → tableau de valeurs
    var F = formule(), xs = [];
    while (xs.length < 4) { var x = F.t === 0 && M.hasard() < 0.3 ? Q(ri(11, 49), 10) : Q(ri(1, F.t === 2 ? 12 : 15)); if (!xs.some(function (y) { return y.eq(x); })) xs.push(x); }
    xs.sort(function (a, b) { return a.cmp(b); });
    var ia = ri(0, 3), ib; do { ib = ri(0, 3); } while (ib === ia);
    var idx = [Math.min(ia, ib), Math.max(ia, ib)];
    var cells = xs.map(function (x, i) { return i === idx[0] ? champ('a') : i === idx[1] ? champ('b') : F.fy(F.f(x)); });
    var ch = idx.map(function (i, j) { return { id: j ? 'b' : 'a', label: F.v + ' pour ' + F.l + ' = ' + D(xs[i]), unite: '', sol: F.f(xs[i]) }; });
    var calc = function (i) { var x = D(xs[i]); return F.t === 0 ? D(F.k) + ' × ' + x : F.t === 1 ? '4 × ' + x : F.t === 2 ? x + ' × ' + x : F.txt.split('= ')[1].replace('x', x); };
    return { kind: 'saisie', intro: F.intro, math: 'Avec la formule ' + F.txt + ', complète le tableau de valeurs.',
      tab: [ligne(F.lx, xs.map(D)), ligne(F.ly, cells)], champs: ch,
      aide: 'Je remplace la lettre ' + F.l + ' par chaque valeur choisie, puis j’effectue le calcul' + (F.t === 3 ? ' (la multiplication d’abord, puis l’addition).' : '.'),
      bravo: idx.map(function (i) { return F.v + ' = ' + calc(i) + ' = ' + F.fy(F.f(xs[i])); }).join('&#8239;; ') + '.',
      diag: function (r) { return idx.map(function (i, j) { var v = r[j ? 'b' : 'a'], s = F.fy(F.f(xs[i])); if (F.t === 2 && v && v.eq(xs[i].mul(2))) return 'c × c, ce n’est pas 2 × c&#8239;: ' + calc(i) + ' = ' + s + '.'; return F.v + ' = ' + calc(i) + ' = ' + s + '.'; }).join(' '); } };
  }
  function n13() {                                         // produire une formule
    var t = ri(0, 2);
    if (t === 0) {
      var k = Q(ri(3, 16) * 5, 10), f = pick(FRUITS), kd = D(k);
      return { kind: 'choix', math: 'Un kilogramme ' + de(f) + ' coûte ' + E(k) + ' €. On note x la masse achetée (en kg) et y le prix à payer (en €). Quelle formule donne y en fonction de x&#8239;?',
        chips: chipsDe([{ h: 'y = ' + kd + ' × x', ok: true }, { h: 'y = x + ' + kd, why: 'Chaque kilogramme coûte ' + E(k) + ' €&#8239;: on multiplie la masse par ' + kd + ', on n’ajoute pas.' }, { h: 'y = x ÷ ' + kd, why: 'Plus on achète, plus on paie&#8239;: on multiplie la masse par ' + kd + '.' }, { h: 'x = ' + kd + ' × y', why: 'C’est y (le prix) qui s’exprime en fonction de x (la masse)&#8239;: y = ' + kd + ' × x.' }]),
        aide: 'Calcule le prix pour 1 kg, 2 kg, 3 kg… Quelle opération fais-tu à chaque fois sur la masse&#8239;?', bravo: 'Le prix est la masse multipliée par ' + kd + '&#8239;: y = ' + kd + ' × x.' };
    }
    if (t === 1) {
      var l = ri(2, 9);
      return { kind: 'choix', math: 'Un rectangle a une largeur de ' + l + ' cm et une longueur de x cm. Quelle formule donne son périmètre P (en cm) en fonction de x&#8239;?',
        chips: chipsDe([{ h: 'P = 2 × x + ' + (2 * l), ok: true }, { h: 'P = x + ' + l, why: 'Le périmètre fait le tour du rectangle&#8239;: deux longueurs et deux largeurs, x + x + ' + l + ' + ' + l + ' = 2 × x + ' + (2 * l) + '.' }, { h: 'P = ' + l + ' × x', why: l + ' × x est l’aire du rectangle, pas son périmètre. Le périmètre&#8239;: 2 × x + ' + (2 * l) + '.' }, { h: 'P = 2 × x + ' + l, why: 'Il y a deux largeurs&#8239;: x + x + ' + l + ' + ' + l + ' = 2 × x + ' + (2 * l) + '.' }]),
        aide: 'Le périmètre est la longueur du tour&#8239;: additionne les quatre côtés.', bravo: 'P = x + x + ' + l + ' + ' + l + ' = 2 × x + ' + (2 * l) + '.' };
    }
    var forms = [], k3 = ri(2, 6), b3 = ri(1, 9), c3 = ri(2, 9), typ = ri(0, 2), xs = [1, 2, 3, 5].map(function (x) { return x + (typ === 2 ? 0 : ri(0, 1) * 0); });
    var F3 = [['y = ' + k3 + ' × x', function (x) { return k3 * x; }], ['y = x + ' + c3, function (x) { return x + c3; }], ['y = x × x', function (x) { return x * x; }], ['y = ' + k3 + ' × x + ' + b3, function (x) { return k3 * x + b3; }]];
    var bon = F3[[0, 1, 2, 3][ri(0, 3)]];
    var ys = xs.map(bon[1]);
    F3.forEach(function (f) { var i = 0; while (i < xs.length - 1 && f[1](xs[i]) === ys[i]) i++; forms.push({ h: f[0], ok: f === bon, why: 'Teste la formule sur une colonne&#8239;: pour x = ' + xs[i] + ', ' + f[0] + ' donne ' + f[1](xs[i]) + ', mais le tableau indique ' + ys[i] + '.' }); });
    forms = forms.filter(function (f) { return f.ok || xs.some(function (x, i) { return F3.filter(function (g) { return g[0] === f.h; })[0][1](x) !== ys[i]; }); });
    return { kind: 'choix', math: 'Quelle formule permet de calculer y en fonction de x dans ce tableau de valeurs&#8239;?', tab: [ligne('x', xs.map(String)), ligne('y', ys.map(String))],
      chips: chipsDe(forms), aide: 'Remplace x par les valeurs du tableau dans chaque formule&#8239;: la bonne formule marche pour <b>toutes</b> les colonnes.', bravo: 'La formule ' + bon[0] + ' marche pour toutes les colonnes&#8239;: ' + xs.map(function (x, i) { return x + ' → ' + ys[i]; }).join(', ') + '.' };
  }
  function n14() {                                         // lire un graphique
    var t = ri(0, 2), pts, lab;
    if (t === 0) { var k = ri(2, 5); pts = [0, 1, 2, 3, 4, 5, 6].map(function (x) { return [x, k * x]; }); lab = ['masse (kg)', 'prix (€)']; }
    else if (t === 1) { var k2 = ri(1, 3), b = ri(2, 8); pts = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(function (x) { return [x, k2 * x + b]; }); lab = ['nombre de séances', 'prix (€)']; }
    else { pts = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(function (x) { return [x, x * x]; }); lab = ['côté (cm)', 'aire (cm²)']; }
    var ymax = Math.max.apply(null, pts.map(function (p) { return p[1]; }));
    var st = ymax > 40 ? 10 : 5;
    var lisibles = pts.slice(1).filter(function (p) { return p[1] % st === 0; });   // ordonnée sur une ligne graduée
    var P = pick(lisibles.length ? lisibles : pts.slice(1)), sens = lisibles.length ? M.hasard() < 0.6 : false;
    return { kind: 'saisie', math: sens ? 'Lis sur le graphique&#8239;: quelle est la valeur de y quand x = ' + P[0] + '&#8239;?' : 'Lis sur le graphique&#8239;: pour quelle valeur de x a-t-on y = ' + P[1] + '&#8239;?',
      graph: { pts: pts, xmax: pts[pts.length - 1][0] + 1, ymax: Math.ceil(ymax / st) * st + (ymax % st === 0 ? st : 0), xlab: 'x : ' + lab[0], ylab: 'y : ' + lab[1], lier: true, ypas: st },
      champs: [{ id: 'a', label: sens ? 'y pour x = ' + P[0] : 'x pour y = ' + P[1], unite: '', sol: Q(sens ? P[1] : P[0]) }],
      aide: sens ? 'Pars de ' + P[0] + ' sur l’axe horizontal, monte jusqu’au point, puis va vers l’axe vertical.' : 'Pars de ' + P[1] + ' sur l’axe vertical, va jusqu’au point, puis descends vers l’axe horizontal.',
      bravo: 'Le point de coordonnées (' + P[0] + '&#8239;; ' + P[1] + ')&#8239;: ' + (sens ? 'pour x = ' + P[0] + ', y = ' + P[1] : 'y = ' + P[1] + ' pour x = ' + P[0]) + '.',
      diag: function (r) { var x = r.a; if (!x) return 'Écris un nombre.'; if (x.eq(sens ? P[0] : P[1])) return 'Tu as relu le nombre de la question. ' + (sens ? 'L’abscisse est ' + P[0] + '&#8239;; l’ordonnée (axe vertical) est ' + P[1] + '.' : 'L’ordonnée est ' + P[1] + '&#8239;; l’abscisse (axe horizontal) est ' + P[0] + '.'); return 'Le point de coordonnées (' + P[0] + '&#8239;; ' + P[1] + ') est sur le graphique&#8239;: la réponse est ' + (sens ? P[1] : P[0]) + '.'; } };
  }
  function n15() {                                         // proportionnel ou pas ?
    var t = ri(0, 2);
    if (t === 2) return qGraphe();
    if (t === 1) return qProp(4, true);
    var F = pick([['y = ' + D(Q(ri(3, 45) * 5, 10)) + ' × x', true], ['y = ' + ri(2, 9) + ' × x + ' + ri(1, 9), false], ['A = c × c', false], ['P = 4 × c', true], ['y = x + ' + ri(2, 9), false]]);
    var v = F[0].charAt(0), l = F[0].indexOf('c') > 0 ? 'c' : 'x';
    var why = F[1] ? 'On obtient ' + v + ' en multipliant toujours ' + l + ' par le même nombre&#8239;: c’est une situation de proportionnalité.' : 'On n’obtient pas ' + v + ' en multipliant ' + l + ' par un même nombre&#8239;: ' + (F[0].indexOf('c × c') > 0 ? 'pour c = 2, A = 4 et pour c = 3, A = 9 (4 ÷ 2 ≠ 9 ÷ 3).' : 'il y a un nombre ajouté, donc pour ' + l + ' = 0 on n’a pas 0.');
    return { kind: 'choix', math: 'Avec la formule ' + F[0] + ', la grandeur ' + v + ' est-elle proportionnelle à ' + l + '&#8239;?',
      chips: chipsDe([{ h: 'Oui&#8239;: on multiplie toujours ' + l + ' par le même nombre', ok: F[1], why: why }, { h: 'Non&#8239;: on ne multiplie pas ' + l + ' par un même nombre', ok: !F[1], why: why }, { h: 'Oui, car ' + v + ' augmente quand ' + l + ' augmente', ok: false, why: 'Augmenter ensemble ne suffit pas&#8239;! ' + why }]),
      aide: 'Proportionnel veut dire&#8239;: ' + v + ' s’obtient en multipliant ' + l + ' par un même nombre.', bravo: why };
  }

  /* ======================= 4e B1 ======================= */
  function n16() {                                         // quatrième proportionnelle
    var t = ri(0, 2);
    if (t === 0) {
      var a, b, c, x;
      do { a = ri(2, 60); b = M.hasard() < 0.5 ? ri(2, 900) : Q(ri(11, 999), 10); c = ri(2, 99); x = q(b).mul(c).div(a); } while (!x.estDecimal() || x.nbDec() > 2 || c === a);
      var pos = ri(0, 3), vals = [Q(a), q(b), Q(c), x], noms = ['a', 'b', 'c', 'd'];
      var cells = vals.map(function (v, i) { return i === pos ? champ('a') : D(v); });
      var sol = vals[pos], ab = [D(vals[0]), D(vals[1]), D(vals[2]), D(vals[3])];
      var form = pos === 3 ? frH(ab[1] + ' × ' + ab[2], ab[0]) : pos === 2 ? frH(ab[0] + ' × ' + ab[3], ab[1]) : pos === 1 ? frH(ab[0] + ' × ' + ab[3], ab[2]) : frH(ab[1] + ' × ' + ab[2], ab[3]);
      return { kind: 'saisie', math: 'Ce tableau est un tableau de proportionnalité. Calcule le nombre manquant.', tab: [ligne('', [cells[0], cells[1]]), ligne('', [cells[2], cells[3]])], sansTete: true,
        champs: [{ id: 'a', label: 'Nombre manquant', unite: '', sol: sol }],
        aide: 'Produits en croix&#8239;: dans le tableau, le produit des nombres d’une diagonale est égal au produit des nombres de l’autre diagonale.',
        bravo: 'Produits en croix&#8239;: nombre manquant = ' + form + ' = ' + D(sol) + '.',
        diag: function (r) { var v = r.a; if (!v) return 'Écris le nombre.'; return 'Les produits en croix sont égaux, donc le nombre manquant vaut ' + form + ' = ' + D(sol) + '.'; } };
    }
    if (t === 1) {
      var fl = pick(['jonquilles', 'roses', 'tulipes', 'marguerites']), n1v = ri(3, 9), n2v, u = Q(ri(30, 250), 100), p1;
      do { n2v = ri(3, 15); } while (n2v === n1v);
      p1 = u.mul(n1v);
      return { kind: 'saisie', math: 'Un bouquet de ' + n1v + ' ' + fl + ' coûte ' + E(p1) + ' €. Le prix est proportionnel au nombre de fleurs. Combien coûte un bouquet de ' + n2v + ' ' + fl + '&#8239;?',
        tab: [ligne('Nombre de ' + fl, [String(n1v), String(n2v)]), ligne('Prix (en €)', [E(p1), champ('a')])],
        champs: [{ id: 'a', label: 'Prix du bouquet de ' + n2v + ' ' + fl, unite: '€', sol: u.mul(n2v) }],
        aide: 'Quatrième proportionnelle&#8239;: ' + n1v + ' × x = ' + n2v + ' × ' + E(p1) + '.',
        bravo: n1v + ' × x = ' + n2v + ' × ' + E(p1) + ', donc x = ' + frH(n2v + ' × ' + E(p1), n1v) + ' = ' + E(u.mul(n2v)) + ' €.',
        diag: function (r) { var v = r.a; if (!v) return 'Écris le prix.'; if (v.eq(p1.mul(n1v).div(n2v))) return 'Les produits en croix ont été mal placés&#8239;: ' + n1v + ' × x = ' + n2v + ' × ' + E(p1) + ', donc x = ' + frH(n2v + ' × ' + E(p1), n1v) + ' = ' + E(u.mul(n2v)) + ' €.'; return 'x = ' + frH(n2v + ' × ' + E(p1), n1v) + ' = ' + E(u.mul(n2v)) + ' €.'; } };
    }
    var cL = Q(ri(35, 85), 10), dkm = 10 * ri(5, 60), s = cL.mul(dkm).div(100);
    return { kind: 'saisie', math: 'Une voiture consomme en moyenne ' + D(cL) + ' L d’essence pour 100 km. Quelle quantité d’essence, en litres, faut-il pour parcourir ' + dkm + ' km&#8239;? Donne la valeur exacte.',
      tab: [ligne('Distance (en km)', ['100', String(dkm)]), ligne('Essence (en L)', [D(cL), champ('a')])],
      champs: [{ id: 'a', label: 'Essence pour ' + dkm + ' km', unite: 'L', sol: s }],
      aide: 'La consommation en L pour 100 km est une grandeur quotient&#8239;: x = ' + frH(dkm + ' × ' + D(cL), 100) + '.',
      bravo: 'x = ' + frH(dkm + ' × ' + D(cL), 100) + ' = ' + D(s) + ' L.',
      diag: function (r) { var v = r.a; if (!v) return 'Écris la quantité.'; return 'x = ' + frH(dkm + ' × ' + D(cL), 100) + ' = ' + D(s) + ' L.'; } };
  }

  var ANIMAUX = [['ours', 'loups'], ['zèbres', 'girafes'], ['flamants', 'hérons'], ['tortues', 'lézards'], ['chamois', 'bouquetins']];
  function ratioAB() { var a, b; do { a = ri(1, 5); b = ri(1, 12); } while (a === b || M.pgcd(a, b) !== 1); return [a, b]; }
  function n17() {                                         // ratio
    var t = ri(0, 2), r = ratioAB(), a = r[0], b = r[1];
    if (t === 0) {
      var an = pick(ANIMAUX), nb = b * ri(3, 60), na = nb / b * a;
      return { kind: 'saisie', math: 'Dans une réserve, les ' + an[0] + ' et les ' + an[1] + ' sont dans le ratio ' + a + ':' + b + '. On a compté ' + nb + ' ' + an[1] + '. Combien y a-t-il ' + (/^[aeiouyéèh]/.test(an[0]) && an[0] !== 'hérons' ? 'd’' : 'de ') + an[0] + '&#8239;?',
        champs: [{ id: 'a', label: 'Nombre de ' + an[0], unite: '', sol: Q(na) }],
        aide: 'Ratio ' + a + ':' + b + '&#8239;: pour ' + b + ' ' + an[1] + ', il y a ' + a + ' ' + an[0] + '. Combien de « paquets » de ' + b + ' ' + an[1] + ' dans ' + nb + '&#8239;?',
        bravo: nb + ' ÷ ' + b + ' = ' + (nb / b) + ' paquets, et ' + (nb / b) + ' × ' + a + ' = ' + na + ' ' + an[0] + '.',
        diag: function (rr) { var v = rr.a; if (!v) return 'Écris le nombre.'; if (v.eq(nb * b / a)) return 'Le ratio ' + an[0] + ':' + an[1] + ' = ' + a + ':' + b + ' se lit dans l’ordre&#8239;: ' + a + ' ' + an[0] + ' pour ' + b + ' ' + an[1] + '. ' + nb + ' ÷ ' + b + ' × ' + a + ' = ' + na + '.'; return nb + ' ÷ ' + b + ' × ' + a + ' = ' + na + ' ' + an[0] + '.'; } };
    }
    if (t === 1) {
      var nf = a * ri(2, 15), ng = nf / a * b;
      return { kind: 'saisie', math: 'Dans un club, le ratio filles:garçons est ' + a + ':' + b + '. Il y a ' + nf + ' filles. Combien y a-t-il de garçons&#8239;?',
        champs: [{ id: 'a', label: 'Nombre de garçons', unite: '', sol: Q(ng) }],
        aide: 'Ratio ' + a + ':' + b + '&#8239;: ' + a + ' fille' + (a > 1 ? 's' : '') + ' pour ' + b + ' garçon' + (b > 1 ? 's' : '') + '.',
        bravo: nf + ' ÷ ' + a + ' = ' + (nf / a) + ', et ' + (nf / a) + ' × ' + b + ' = ' + ng + ' garçons.',
        diag: function (rr) { var v = rr.a; if (!v) return 'Écris le nombre.'; return 'Il y a ' + a + ' fille' + (a > 1 ? 's' : '') + ' pour ' + b + ' garçon' + (b > 1 ? 's' : '') + '&#8239;: ' + nf + ' ÷ ' + a + ' × ' + b + ' = ' + ng + '.'; } };
    }
    var pas = 10, s = pas * a * ri(2, 12), e = s / a * b, max = Math.ceil(e * 1.7 / 50) * 50; if (max < e + 50) max = e + 50;
    return { kind: 'doser', math: 'Moka prépare une boisson&#8239;: sirop et eau dans le ratio sirop:eau = ' + a + ':' + b + '. Elle a versé ' + s + ' mL de sirop. Règle le curseur de l’eau.',
      tab: [ligne('Sirop (en mL)', [String(a), String(s)]), ligne('Eau (en mL)', [String(b), { curseur: 'e' }])],
      curseurs: [{ id: 'e', label: 'Eau', unite: 'mL', min: Q(0), max: Q(max), pas: Q(pas), sol: Q(e), depart: Q(s), ingr: true }],
      aide: 'Ratio ' + a + ':' + b + '&#8239;: les quantités de sirop et d’eau sont proportionnelles à ' + a + ' et ' + b + '.',
      bravo: s + ' ÷ ' + a + ' = ' + (s / a) + ', puis ' + (s / a) + ' × ' + b + ' = ' + e + ' mL d’eau.',
      diag: function (rr) { var v = rr.e; return (v && v.eq(s + b - a) ? 'Un ratio n’est pas un écart&#8239;: les quantités sont proportionnelles. ' : '') + s + ' ÷ ' + a + ' × ' + b + ' = ' + e + ' mL d’eau.'; } };
  }
  function n18() {                                         // partage proportionnel
    if (M.hasard() < 0.5) {
      var pr = M.deuxPrenoms(), r = ratioAB(), a = r[0], b = r[1], u = 20 * ri(2, 30), m1 = a * u, m2 = b * u, part = 100 * ri(2, 60), V = (a + b) * part;
      return { kind: 'saisie', math: pr[0] + ' met ' + D(Q(m1)) + ' € et ' + pr[1] + ' met ' + D(Q(m2)) + ' € pour acheter un objet d’art. Ils le revendent ' + D(Q(V)) + ' € et partagent cette somme proportionnellement à leur mise. Quelle somme reçoit chacun&#8239;?',
        champs: [{ id: 'a', label: 'Somme reçue par ' + pr[0], unite: '€', sol: Q(a * part) }, { id: 'b', label: 'Somme reçue par ' + pr[1], unite: '€', sol: Q(b * part) }],
        aide: 'Les mises sont dans le ratio ' + D(Q(m1)) + ':' + D(Q(m2)) + ', c’est-à-dire ' + a + ':' + b + '. Partage ' + D(Q(V)) + ' € en ' + (a + b) + ' parts égales.',
        bravo: 'Ratio ' + D(Q(m1)) + ':' + D(Q(m2)) + ' = ' + a + ':' + b + ' (' + (a + b) + ' parts). Une part&#8239;: ' + D(Q(V)) + ' ÷ ' + (a + b) + ' = ' + D(Q(part)) + ' €. ' + pr[0] + '&#8239;: ' + a + ' × ' + D(Q(part)) + ' = ' + D(Q(a * part)) + ' €&#8239;; ' + pr[1] + '&#8239;: ' + b + ' × ' + D(Q(part)) + ' = ' + D(Q(b * part)) + ' €.',
        diag: function (rr) { var s = rr.a && rr.b && rr.a.eq(V / 2) ? 'Partager proportionnellement, ce n’est pas partager en deux moitiés égales. ' : ''; return s + 'Ratio ' + a + ':' + b + '&#8239;: ' + (a + b) + ' parts de ' + D(Q(V)) + ' ÷ ' + (a + b) + ' = ' + D(Q(part)) + ' €. ' + pr[0] + ' reçoit ' + D(Q(a * part)) + ' € et ' + pr[1] + ' ' + D(Q(b * part)) + ' €.'; } };
    }
    var trois = M.hasard() < 0.35, rs, fr = melange(['mangue', 'orange', 'ananas', 'pomme', 'fraise']);
    do { rs = trois ? [ri(1, 4), ri(1, 4), ri(1, 4)] : ratioAB(); } while (rs.reduce(function (s, x) { return s + x; }, 0) > 10 || (trois && rs[0] === rs[1] && rs[1] === rs[2]));
    var S = rs.reduce(function (s, x) { return s + x; }, 0), pas = 10, part2 = pas * ri(2, 12), T = S * part2;
    var curs = rs.map(function (x, i) { return { id: 'c' + i, label: 'Jus ' + de(fr[i]), unite: 'mL', min: Q(0), max: Q(T), pas: Q(pas), sol: Q(x * part2), depart: Q(Math.round(T / rs.length / pas) * pas === x * part2 ? 0 : Math.round(T / rs.length / pas) * pas), ingr: true }; });
    return { kind: 'doser', math: 'Moka mixe ' + D(Q(T)) + ' mL de jus ' + fr.slice(0, rs.length).map(de).join(', ').replace(/, ([^,]*)$/, ' et $1') + ' dans le ratio ' + rs.join(':') + '. Règle les curseurs.',
      tab: [ligne('Jus', fr.slice(0, rs.length).concat(['total'])), ligne('Ratio', rs.map(String).concat([String(S)])), ligne('Volume (en mL)', curs.map(function (c) { return { curseur: c.id }; }).concat([D(Q(T))]))], totalCol: true,
      curseurs: curs,
      aide: 'Partager dans le ratio ' + rs.join(':') + ', c’est diviser ' + D(Q(T)) + ' mL en ' + S + ' parts égales.',
      bravo: 'Une part&#8239;: ' + D(Q(T)) + ' ÷ ' + S + ' = ' + part2 + ' mL. ' + rs.map(function (x, i) { return 'Jus ' + de(fr[i]) + '&#8239;: ' + x + ' × ' + part2 + ' = ' + (x * part2) + ' mL'; }).join('&#8239;; ') + '.',
      diag: function () { return 'Le total ' + D(Q(T)) + ' mL se partage en ' + rs.join(' + ') + ' = ' + S + ' parts de ' + part2 + ' mL&#8239;: ' + rs.map(function (x, i) { return fr[i] + ' ' + (x * part2) + ' mL'; }).join(', ') + '.'; } };
  }
  function n19() {                                         // calculer avec des pourcentages
    var t = ri(0, 3);
    if (t === 0) {
      var a = pick([100, 50, 25, 10, 1]), c = a === 25 ? 4 * ri(3, 60) : a === 50 ? 2 * ri(3, 150) : a === 1 ? 100 * ri(2, 40) : a === 10 ? 10 * ri(2, 90) : ri(12, 900), s = Q(a * c, 100);
      var mot = { 100: 'la quantité entière', 50: 'la moitié', 25: 'le quart', 10: 'le dixième', 1: 'le centième' }[a];
      return { kind: 'saisie', math: 'Calcule de tête&#8239;: ' + a + '&nbsp;% de ' + D(Q(c)) + '.', champs: [{ id: 'a', label: a + '&nbsp;% de ' + D(Q(c)), unite: '', sol: s }],
        aide: '100&nbsp;%, c’est tout&#8239;; 50&nbsp;%, la moitié&#8239;; 25&nbsp;%, le quart&#8239;; 10&nbsp;%, le dixième&#8239;; 1&nbsp;%, le centième.',
        bravo: a + '&nbsp;% de ' + D(Q(c)) + ', c’est ' + mot + '&#8239;: ' + D(s) + '.', diag: function () { return a + '&nbsp;%, c’est ' + mot + '&#8239;: ' + D(s) + '.'; } };
    }
    if (t === 1) {
      var a2 = pick([20, 30, 5, 75, 15, 40]), c2 = 20 * ri(2, 40), s2 = Q(a2 * c2, 100);
      return { kind: 'saisie', math: 'Complète&#8239;: ' + a2 + '&nbsp;% de ' + c2 + ' = …', champs: [{ id: 'a', label: a2 + '&nbsp;% de ' + c2, unite: '', sol: s2 }],
        aide: 'Passe par 10&nbsp;% (le dixième) ou par 1&nbsp;% (le centième)&#8239;: 10&nbsp;% de ' + c2 + ' = ' + D(Q(c2, 10)) + '.',
        bravo: frH(a2, 100) + ' × ' + c2 + ' = ' + D(s2) + '.', diag: function () { return frH(a2, 100) + ' × ' + c2 + ' = ' + D(s2) + ' (par exemple&#8239;: 10&nbsp;% de ' + c2 + ' = ' + D(Q(c2, 10)) + ').'; } };
    }
    if (t === 2) {
      var T = pick([200, 400, 500, 1000, 2000]), tp = ri(1, 19) * 5, p = T * tp / 100;
      return { kind: 'saisie', math: 'Complète&#8239;: ' + D(Q(p)) + ' = ' + frH('…', 100) + ' × ' + D(Q(T)) + '.', champs: [{ id: 'a', label: 'Nombre manquant', unite: '', sol: Q(tp) }],
        aide: 'Cherche quel pourcentage de ' + D(Q(T)) + ' donne ' + D(Q(p)) + '&#8239;: ' + frH(D(Q(p)), D(Q(T))) + ' × 100.',
        bravo: frH(D(Q(p)), D(Q(T))) + ' × 100 = ' + tp + '&#8239;: ' + D(Q(p)) + ' = ' + frH(tp, 100) + ' × ' + D(Q(T)) + '.', diag: function () { return frH(D(Q(p)), D(Q(T))) + ' × 100 = ' + tp + '.'; } };
    }
    var Tv = 40 * ri(5, 30), sens = M.hasard() < 0.5, tv, pv;
    do { tv = Q(ri(1, 79) * 25, 100); pv = tv.mul(Tv).div(100); } while (!pv.estEntier());
    if (sens) return { kind: 'saisie', math: 'Lors d’une élection, ' + D(Q(Tv)) + ' votes ont été exprimés. Un candidat a obtenu ' + pv.n + ' voix. Quel pourcentage des votes exprimés a-t-il obtenu&#8239;?',
      champs: [{ id: 'a', label: 'Pourcentage des votes', unite: '%', sol: tv }], aide: 'Pour exprimer une part p d’un total T en pourcentage, calcule ' + frH('p', 'T') + ' × 100.',
      bravo: frH(pv.n, Tv) + ' × 100 = ' + D(tv) + '&#8239;: ' + D(tv) + '&nbsp;% des voix.', diag: function (r) { var v = r.a; if (v && v.eq(tv.div(100))) return 'C’est la proportion&#8239;: multiplie par 100 pour avoir le pourcentage, ' + D(tv) + '&nbsp;%.'; return frH(pv.n, Tv) + ' × 100 = ' + D(tv) + '&nbsp;%.'; } };
    return { kind: 'saisie', math: 'Lors d’une élection, ' + D(Q(Tv)) + ' votes ont été exprimés. Une candidate a obtenu ' + D(tv) + '&nbsp;% des voix. Combien de personnes ont voté pour elle&#8239;?',
      champs: [{ id: 'a', label: 'Nombre de voix', unite: '', sol: pv }], aide: 'Prendre t&nbsp;% de Q, c’est calculer ' + frH('t', 100) + ' × Q.',
      bravo: frH(D(tv), 100) + ' × ' + D(Q(Tv)) + ' = ' + D(tv.div(100)) + ' × ' + D(Q(Tv)) + ' = ' + pv.n + ' personnes.', diag: function () { return frH(D(tv), 100) + ' × ' + D(Q(Tv)) + ' = ' + pv.n + '.'; } };
  }
  function n20() {                                         // coefficient multiplicateur (sens direct)
    var t = ri(0, 2), aug = M.hasard() < 0.5, tp = pick([2, 3, 5, 7, 8, 10, 12, 15, 20, 25, 30, 35, 40, 60, 75]), co = aug ? Q(100 + tp, 100) : Q(100 - tp, 100);
    var verbe = aug ? 'Augmenter' : 'Diminuer';
    if (t === 0) return { kind: 'saisie', math: verbe + ' une quantité de ' + tp + '&nbsp;%, c’est la multiplier par quel nombre&#8239;?', champs: [{ id: 'a', label: 'Coefficient multiplicateur', unite: '', sol: co }],
      aide: aug ? 'Augmenter de t&nbsp;%, c’est multiplier par 1 + ' + frH('t', 100) + '.' : 'Diminuer de t&nbsp;%, c’est multiplier par 1 − ' + frH('t', 100) + '.',
      bravo: '1 ' + (aug ? '+' : '−') + ' ' + frH(tp, 100) + ' = 1 ' + (aug ? '+' : '−') + ' ' + D(Q(tp, 100)) + ' = ' + D(co) + '.',
      diag: function (r) { var v = r.a; if (v && v.eq(Q(tp, 100))) return D(Q(tp, 100)) + ' donne seulement ' + tp + '&nbsp;% de la quantité. Pour ' + (aug ? 'l’augmenter' : 'la diminuer') + ', on multiplie par 1 ' + (aug ? '+' : '−') + ' ' + D(Q(tp, 100)) + ' = ' + D(co) + '.'; if (v && v.eq(aug ? Q(100 - tp, 100) : Q(100 + tp, 100))) return 'Attention au sens&#8239;: ' + (aug ? 'une augmentation donne un coefficient plus grand que 1' : 'une diminution donne un coefficient plus petit que 1') + '&#8239;: ' + D(co) + '.'; return '1 ' + (aug ? '+' : '−') + ' ' + D(Q(tp, 100)) + ' = ' + D(co) + '.'; } };
    if (t === 1) {
      var P = ri(4, 90) * 5, np = co.mul(P), obj = pick(['un vélo', 'un casque', 'une trottinette', 'un sac', 'une lampe', 'un jeu de société']);
      return { kind: 'saisie', math: aug ? 'Le prix d’' + obj + ', ' + P + ' €, augmente de ' + tp + '&nbsp;%. Quel est le nouveau prix&#8239;?' : 'Le prix d’' + obj + ', ' + P + ' €, baisse de ' + tp + '&nbsp;% pendant les soldes. Quel est le nouveau prix&#8239;?',
        champs: [{ id: 'a', label: 'Nouveau prix', unite: '€', sol: np }],
        aide: 'Coefficient multiplicateur&#8239;: 1 ' + (aug ? '+' : '−') + ' ' + D(Q(tp, 100)) + ' = ' + D(co) + '.',
        bravo: 'Coefficient&#8239;: ' + D(co) + '. Nouveau prix&#8239;: ' + D(co) + ' × ' + P + ' = ' + E(np) + ' €.',
        diag: function (r) { var v = r.a; if (v && v.eq(aug ? P + tp : P - tp)) return 'On n’ajoute ou n’enlève pas ' + tp + ' €&#8239;: on multiplie par le coefficient ' + D(co) + '. ' + D(co) + ' × ' + P + ' = ' + E(np) + ' €.'; if (v && v.eq(Q(tp * P, 100))) return 'C’est le montant de ' + (aug ? 'l’augmentation' : 'la baisse') + ', pas le nouveau prix&#8239;: ' + D(co) + ' × ' + P + ' = ' + E(np) + ' €.'; return D(co) + ' × ' + P + ' = ' + E(np) + ' €.'; } };
    }
    if (tp === 50) tp = 40;
    var cands = [[co, true], [aug ? Q(100 - tp, 100) : Q(100 + tp, 100), false], [Q(tp, 100), false], [Q(1 + tp), false]], vu = {}, chips = [];
    cands.forEach(function (c) { var k = c[0].toString(); if (vu[k]) return; vu[k] = 1; chips.push({ h: D(c[0]), ok: c[1], why: verbe + ' de ' + tp + '&nbsp;%, c’est multiplier par 1 ' + (aug ? '+' : '−') + ' ' + D(Q(tp, 100)) + ' = ' + D(co) + '.' }); });
    return { kind: 'choix', math: 'Par quel nombre multiplie-t-on une quantité pour la ' + (aug ? 'augmenter' : 'diminuer') + ' de ' + tp + '&nbsp;%&#8239;?', chips: chipsDe(chips),
      aide: aug ? 'Augmentation&#8239;: coefficient plus grand que 1.' : 'Diminution&#8239;: coefficient plus petit que 1.', bravo: '1 ' + (aug ? '+' : '−') + ' ' + D(Q(tp, 100)) + ' = ' + D(co) + '.' };
  }

  /* ======================= catalogue ======================= */
  M.NIVEAUX = {
    1: { t: 'Fois plus, fois moins', g: n1 }, 2: { t: 'Adapter une recette', g: n2 }, 3: { t: 'Proportionnel ou pas&#8239;?', g: n3 },
    4: { t: 'Le curseur coefficient', g: n4 }, 5: { t: 'Passer par l’unité', g: n5 }, 6: { t: 'Les échelles', g: n6 },
    7: { t: 'Reconnaître la proportionnalité', g: n7 }, 8: { t: 'Quatre procédures', g: n8 }, 9: { t: 'Pourcentages', g: n9 },
    10: { t: 'Échelles et vitesses', g: n10 }, 11: { t: 'Proportionnalité et graphique', g: n11 },
    12: { t: 'De la formule au tableau', g: n12 }, 13: { t: 'Produire une formule', g: n13 }, 14: { t: 'Lire un graphique', g: n14 }, 15: { t: 'Proportionnel ou pas&#8239;?', g: n15 },
    16: { t: 'Quatrième proportionnelle', g: n16 }, 17: { t: 'Ratio', g: n17 }, 18: { t: 'Partage proportionnel', g: n18 }, 19: { t: 'Calculer avec des pourcentages', g: n19 }, 20: { t: 'Coefficient multiplicateur', g: n20 }
  };
  M.PACKS = [
    { classe: '6e', ch: 'P1', titre: 'Proportionnalité', url: '/6e/p1/', ami: 'moka', niv: [1, 2, 3, 4, 5, 6] },
    { classe: '5e', ch: 'D1', titre: 'Proportionnalité', url: '/5e/d1/', ami: 'moka', niv: [7, 8, 9, 10, 11] },
    { classe: '5e', ch: 'D2', titre: 'Fonctions', url: '/5e/d2/', ami: 'zelie', niv: [12, 13, 14, 15] },
    { classe: '4e', ch: 'B1', titre: 'Proportionnalité', url: '/4e/b1/', ami: 'moka', niv: [16, 17, 18, 19, 20] }
  ];
}());
