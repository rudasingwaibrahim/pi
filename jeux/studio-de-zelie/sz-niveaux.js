/* sz-niveaux.js — Le Studio de Zélie : les 11 niveaux, rangés par chapitre.
   6e D1 « Gestion des données » (programme de 6e 2025) : tableau simple et à double entrée (construire, lire, filtrer, compléter),
   lire un diagramme en barres (« en bâtons » dans le cahier), lire un diagramme circulaire
   dans des cas de lecture immédiate (moitié, quart, tiers…), lire une courbe, choisir la représentation (comparer, répartition, évolution).
   5e C1 « Statistiques » (cycle 4 2026) : construire un diagramme en barres (niveau 5, placé en 5e : le cours de 6e ne fait que lire
   les diagrammes), effectifs et fréquences (fraction, décimal, pourcentage), construire un diagramme circulaire
   (angle = p/100 × 360°), construire un graphique cartésien, moyenne simple (somme des données ÷ effectif total). Aucune moyenne
   pondérée, aucune lettre ni symbole de somme : le cours n'en a pas. */
(function () {
  'use strict';
  var P = window.PJ, Q = P.Q, fmt = P.fmt, ri = P.ri, pick = P.pick, melange = P.melange, tirer = P.tirer, m = P.m, SZ = window.SZ, f1 = SZ.f1, esc = SZ.esc;
  function nb(s) { return P.lireNb(s); }
  function vaut(s, q) { var x = nb(s); return !!(x && !x.pi && x.q.eq(Q.prototype.isPrototypeOf(q) ? q : P.toQ(q))); }
  function sol(h, calc) { return 'La réponse&#8239;: <b>' + h + '</b>' + (calc ? '. ' + calc : '.'); }
  function somme(t) { return t.reduce(function (a, b) { return a + b; }, 0); }
  var FIN = P.FIN;
  function de(qui) { return /^[aeéèiouyh]/i.test(qui) ? 'd’' + qui : 'de ' + qui; }   // « d’élèves », « de familles »

  var THEMES = [
    { car: 'Sport', titre: 'le sport préféré de chaque élève', cats: ['football', 'basket', 'natation', 'judo', 'danse', 'tennis'], qui: 'élèves' },
    { car: 'Fruit', titre: 'le fruit préféré de chaque élève', cats: ['pomme', 'banane', 'mangue', 'orange', 'poire', 'kiwi'], qui: 'élèves' },
    { car: 'Transport', titre: 'comment chaque élève vient au collège', cats: ['à pied', 'vélo', 'bus', 'voiture', 'train'], qui: 'élèves' },
    { car: 'Animal', titre: 'l’animal de compagnie de chaque famille', cats: ['chat', 'chien', 'poisson', 'lapin', 'oiseau'], qui: 'familles' },
    { car: 'Couleur', titre: 'la couleur préférée de chaque élève', cats: ['bleu', 'rouge', 'vert', 'jaune', 'violet'], qui: 'élèves', sansGraphe: true }   // les couleurs du dessin contrediraient les noms
  ];
  var THEMES_G = THEMES.filter(function (T) { return !T.sansGraphe; });

  /* ======================= 6e D1 ======================= */
  function n1() {                                  // relevé → tableau des effectifs
    var lettres = P.hasard() < 0.35, T = pick(THEMES), cats = lettres ? ['A', 'B', 'C', 'D', 'E'] : tirer(T.cats, ri(3, 4));
    var N = ri(12, 20), serie = [], i;
    do { serie = []; for (i = 0; i < N; i++) serie.push(pick(cats)); } while (cats.some(function (c) { return serie.indexOf(c) < 0; }));
    var eff = cats.map(function (c) { return serie.filter(function (x) { return x === c; }).length; });
    return {
      type: 'releve', w: 'releve', serie: serie, valeurs: cats, caractere: lettres ? 'Lettre' : T.car,
      titreSerie: lettres ? 'Les lettres obtenues au dernier devoir (A à E)&#8239;:' : 'On a relevé ' + T.titre + '&#8239;:',
      consigne: ['Compte les données et complète le tableau des effectifs avec les boutons + et −, sans oublier le total.'],
      aide: 'L’<b>effectif</b> d’une valeur est le nombre de fois qu’elle apparaît. Barre chaque donnée quand tu l’as comptée. Contrôle&#8239;: le total est le nombre de données (' + N + ' ici, si tu les comptes toutes).',
      verifier: function (r) {
        var faux = cats.filter(function (c, k) { return r.eff[k] !== eff[k]; });
        if (!faux.length && r.total === N) return { ok: true };
        if (!faux.length) return { ok: false, why: 'Les effectifs sont justes, mais le total est la somme des effectifs&#8239;: ' + eff.join(' + ') + ' = ' + N + '.' };
        return { ok: false, why: 'Recompte ' + faux.map(function (c) { return '«&#8239;' + esc(c) + '&#8239;» (il y en a ' + eff[cats.indexOf(c)] + ')'; }).join(', ') + '. Barre chaque donnée comptée pour ne pas en oublier.' };
      },
      solution: sol(cats.map(function (c, k) { return esc(c) + '&#8239;: ' + eff[k]; }).join(', ') + ', total ' + N, eff.join(' + ') + ' = ' + N)
    };
  }

  function eur(v) { return fmt(v) + (!v.estEntier() && v.mul(10).estEntier() ? '0' : '') + '&nbsp;€'; }   // 7 € ou 7,50 € (prix)
  function notes5() {                              // 5 élèves, 2 devoirs : notes sur 20 (demi-points)
    var noms = P.prenoms(5), d1 = [], d2 = [];
    noms.forEach(function () { d1.push(Q(ri(12, 40), 2)); d2.push(Q(ri(12, 40), 2)); });
    return { noms: noms, d: [d1, d2] };
  }
  function n2() {                                  // lire un tableau, filtrer
    var k = pick(['case', 'case', 'max', 'multi', 'tarif']);
    if (k === 'tarif') {
      var lieux = pick([['Musée', 'Zoo'], ['Piscine', 'Patinoire'], ['Cinéma', 'Théâtre']]), lig = ['Adulte', 'Enfant de 5 à 16 ans', 'Tarif réduit'];
      var t = lig.map(function () { var a = Q(ri(4, 18), 2), b = Q(ri(4, 14), 2); return [a, b, a.add(b).sub(Q(ri(1, 4), 2))]; });
      var i = ri(0, 2), j = ri(1, 3), qui = ['un adulte', 'un enfant de 10 ans', 'une personne au tarif réduit'][i], ou = j === 3 ? 'pour le billet «&#8239;' + lieux[0] + ' + ' + lieux[1] + '&#8239;»' : 'au ' + lieux[j - 1].toLowerCase();
      if (j < 3 && /^[AEIOU]/i.test(lieux[j - 1])) ou = 'à l’' + lieux[j - 1].toLowerCase();
      if (j < 3 && lieux[j - 1] === 'Piscine') ou = 'à la piscine'; if (j < 3 && lieux[j - 1] === 'Patinoire') ou = 'à la patinoire';
      var tab = { tete: ['Entrée', lieux[0], lieux[1], lieux[0] + ' + ' + lieux[1]], lignes: lig.map(function (l, a) { return [l].concat(t[a].map(eur)); }) };
      return {
        type: 'tab-tarif', w: 'tableau', mode: 'case', tab: tab, bons: [i + ',' + j], titreTab: 'Tarifs d’entrée',
        consigne: ['Touche la case qui donne le prix ' + ou + ' pour ' + qui + '.'],
        aide: 'Repère la <b>ligne</b> (qui paie) et la <b>colonne</b> (quelle entrée)&#8239;: la réponse est dans la case où elles se croisent.',
        verifier: function (r) { var s = r.sel[0]; if (s === i + ',' + j) return { ok: true }; var a = s.split(','); return { ok: false, why: (+a[0] !== i ? 'Tu n’es pas sur la bonne ligne&#8239;: cherche la ligne «&#8239;' + lig[i] + '&#8239;». ' : '') + (+a[1] !== j ? 'Tu n’es pas dans la bonne colonne&#8239;: cherche la colonne «&#8239;' + tab.tete[j] + '&#8239;».' : '') }; },
        solution: sol(eur(t[i][j - 1]), 'ligne «&#8239;' + lig[i] + '&#8239;», colonne «&#8239;' + tab.tete[j] + '&#8239;»')
      };
    }
    var D, tabN, lab = ['Devoir 1', 'Devoir 2'];
    for (var e = 0; e < 100; e++) {
      D = notes5();
      var mx = D.d[1].reduce(function (a, b) { return a.cmp(b) > 0 ? a : b; });
      if (D.d[1].filter(function (x) { return x.eq(mx); }).length === 1) break;
    }
    tabN = { tete: [''].concat(D.noms), lignes: lab.map(function (l, a) { return [l].concat(D.d[a].map(function (v) { return fmt(v); })); }) };
    if (k === 'case') {
      var ii = ri(0, 1), jj = ri(1, 5);
      return {
        type: 'tab-case', w: 'tableau', mode: 'case', tab: tabN, bons: [ii + ',' + jj], titreTab: 'Notes sur 20',
        consigne: ['Touche la case qui donne la note de ' + m(D.noms[jj - 1]) + ' au ' + m(lab[ii].toLowerCase()) + '.'],
        aide: 'Repère la colonne de ' + D.noms[jj - 1] + ' et la ligne «&#8239;' + lab[ii] + '&#8239;»&#8239;: la note est dans la case où elles se croisent.',
        verifier: function (r) { if (r.sel[0] === ii + ',' + jj) return { ok: true }; var a = r.sel[0].split(','); return { ok: false, why: +a[1] !== jj ? 'Ce n’est pas la colonne de ' + D.noms[jj - 1] + '.' + (+a[0] !== ii ? ' Et vérifie aussi la ligne.' : '') : 'Bonne colonne, mais ce n’est pas la ligne «&#8239;' + lab[ii] + '&#8239;».' }; },
        solution: sol(fmt(D.d[ii][jj - 1]), D.noms[jj - 1] + ', ' + lab[ii].toLowerCase())
      };
    }
    if (k === 'max') {
      var best = 0; D.d[1].forEach(function (v, a) { if (v.cmp(D.d[1][best]) > 0) best = a; });
      return {
        type: 'tab-max', w: 'tableau', mode: 'entete', axe: 'col', tab: tabN, bons: ['c' + (best + 1)], titreTab: 'Notes sur 20',
        consigne: ['Qui a eu la meilleure note au ' + m('devoir 2') + '&#8239;? Touche son prénom.'],
        aide: 'Parcours <b>toute</b> la ligne «&#8239;Devoir 2&#8239;» et garde la plus grande note.',
        verifier: function (r) { var j = +r.sel[0].slice(1); if (j === best + 1) return { ok: true }; return { ok: false, why: D.noms[j - 1] + ' a eu ' + fmt(D.d[1][j - 1]) + ' au devoir 2, mais ' + D.noms[best] + ' a eu ' + fmt(D.d[1][best]) + '. Compare toutes les notes de la ligne.' + (D.d[0][j - 1].cmp(D.d[0].reduce(function (a, b) { return a.cmp(b) > 0 ? a : b; })) === 0 ? ' (Attention&#8239;: tu as peut-être lu le devoir 1.)' : '') }; },
        solution: sol(D.noms[best], 'avec ' + fmt(D.d[1][best]))
      };
    }
    var row = ri(0, 1), seuil, bons;
    for (var e2 = 0; e2 < 60; e2++) {
      seuil = ri(10, 15); bons = [];
      D.d[row].forEach(function (v, a) { if (v.cmp(Q(seuil)) > 0) bons.push(row + ',' + (a + 1)); });
      if (bons.length >= 1 && bons.length <= 4 && D.d[row].every(function (v) { return !v.eq(Q(seuil)); })) break;
      D = notes5(); tabN = { tete: [''].concat(D.noms), lignes: lab.map(function (l, a) { return [l].concat(D.d[a].map(function (v) { return fmt(v); })); }) };
    }
    bons.sort();
    return {
      type: 'tab-filtre', w: 'tableau', mode: 'multi', tab: tabN, bons: bons, titreTab: 'Notes sur 20',
      consigne: ['Touche toutes les notes <b>supérieures à ' + seuil + '</b> au ' + m(lab[row].toLowerCase()) + '.'],
      aide: 'Parcours <b>toutes</b> les cases de la ligne «&#8239;' + lab[row] + '&#8239;» et garde seulement celles qui dépassent ' + seuil + '.',
      verifier: function (r) {
        var s = r.sel.slice().sort();
        if (s.join('|') === bons.join('|')) return { ok: true };
        var autre = s.filter(function (x) { return +x.split(',')[0] !== row; });
        if (autre.length) return { ok: false, why: 'Tu as touché des notes de l’autre devoir. Reste sur la ligne «&#8239;' + lab[row] + '&#8239;».' };
        var manque = bons.filter(function (x) { return s.indexOf(x) < 0; }).length, trop = s.filter(function (x) { return bons.indexOf(x) < 0; }).length;
        return { ok: false, why: (manque ? 'Il manque ' + manque + ' note' + (manque > 1 ? 's' : '') + ' plus grande' + (manque > 1 ? 's' : '') + ' que ' + seuil + '. ' : '') + (trop ? 'Tu as touché ' + trop + ' note' + (trop > 1 ? 's' : '') + ' qui ne dépasse' + (trop > 1 ? 'nt' : '') + ' pas ' + seuil + '.' : '') };
      },
      solution: sol(bons.map(function (x) { var a = x.split(','); return D.noms[a[1] - 1] + ' (' + fmt(D.d[row][a[1] - 1]) + ')'; }).join(', '))
    };
  }

  var DOUBLES = [
    { lig: ['Externes', 'Demi-pensionnaires'], col: ['Filles', 'Garçons'], titre: 'Élèves de la classe' },
    { lig: ['Pratiquent un sport', 'Ne pratiquent pas de sport'], col: ['Filles', 'Garçons'], titre: 'Élèves de 6e' },
    { lig: ['Ont un animal', 'N’ont pas d’animal'], col: ['6e A', '6e B'], titre: 'Enquête dans deux classes' }
  ];
  function resoudre(g) {                           // g : 3 × 3 (dernière ligne et colonne = totaux), null = inconnu ; propagation
    var ch = true;
    while (ch) {
      ch = false;
      for (var i = 0; i < 3; i++) {
        var L = g[i], nul = [0, 1, 2].filter(function (j) { return L[j] === null; });
        if (nul.length === 1) { var j = nul[0]; L[j] = j === 2 ? L[0] + L[1] : L[2] - L[1 - j]; ch = true; }
        var C = [g[0][i], g[1][i], g[2][i]], nc = [0, 1, 2].filter(function (a) { return C[a] === null; });
        if (nc.length === 1) { var a = nc[0]; g[a][i] = a === 2 ? C[0] + C[1] : C[2] - C[1 - a]; ch = true; }
      }
    }
    return g.every(function (l) { return l.every(function (x) { return x !== null; }); });
  }
  function n3() {                                  // compléter un tableau à double entrée
    var T = pick(DOUBLES), a = ri(2, 15), b = ri(2, 15), c = ri(2, 15), d = ri(2, 15);
    var G = [[a, b, a + b], [c, d, c + d], [a + c, b + d, a + b + c + d]], trous, essai = 0;
    do { trous = tirer([[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]], ri(2, 3)); var g = G.map(function (l) { return l.slice(); }); trous.forEach(function (t) { g[t[0]][t[1]] = null; }); essai++; if (resoudre(g)) break; } while (essai < 200);
    trous.sort(function (x, y) { return x[0] - y[0] || x[1] - y[1]; });
    var noms = ['①', '②', '③'], tab = { tete: [''].concat(T.col, ['Total']), lignes: [] };
    [T.lig[0], T.lig[1], 'Total'].forEach(function (l, i) { tab.lignes.push([l].concat([0, 1, 2].map(function (j) { var k = -1; trous.forEach(function (t, z) { if (t[0] === i && t[1] === j) k = z; }); return k >= 0 ? '<span class="sz-trou">' + noms[k] + '</span>' : String(G[i][j]); }))); });
    var champs = trous.map(function (t, z) { return { id: 'v' + z, avant: 'case ' + noms[z], court: true, label: 'Nombre de la case ' + (z + 1) }; });
    var ab = trous.map(function (t) { return G[t[0]][t[1]]; });
    return {
      type: 'double-entree', w: 'pave', fig: '<div class="pj-carte sz-carte"><p class="sz-titre">' + T.titre + '</p>' + SZ.tableH(tab, { cls: 'sz-tab--double' }) + '</div>', champs: champs,
      consigne: ['Complète ce tableau à double entrée&#8239;: trouve le nombre des cases ' + noms.slice(0, trous.length).join(', ').replace(/, ([^,]*)$/, ' et $1') + '.'],
      aide: 'Dans chaque ligne, la case «&#8239;Total&#8239;» est la somme des deux autres&#8239;; de même dans chaque colonne. La case en bas à droite est l’effectif total.',
      verifier: function (r) {
        var bad = trous.map(function (t, z) { return vaut(r['v' + z], Q(ab[z])) ? null : noms[z]; }).filter(Boolean);
        if (!bad.length) return { ok: true };
        return { ok: false, why: 'À revoir&#8239;: ' + bad.join(', ') + '. Utilise une ligne ou une colonne où il ne manque qu’un nombre&#8239;: total = somme des deux cases, et une case = total − l’autre case.' };
      },
      solution: sol(trous.map(function (t, z) { return noms[z] + ' = ' + ab[z]; }).join('&#8239;; '))
    };
  }

  function donneesBarres() {
    var T = pick(THEMES_G), cats = tirer(T.cats, ri(4, 5)), echelle = pick([1, 2, 5, 10]), vals;
    for (var e = 0; e < 100; e++) {
      vals = cats.map(function () { return ri(1, 9) * echelle; });
      var mx = Math.max.apply(null, vals);
      if (vals.filter(function (v) { return v === mx; }).length === 1 && new Set(vals).size >= cats.length - 1) break;
    }
    var vmax0 = Math.max.apply(null, vals), vmax = Math.max(10 * echelle, Math.ceil((vmax0 + echelle) / (2 * echelle)) * 2 * echelle);
    return { T: T, cats: cats, vals: vals, vmax: vmax, pas: echelle, lab: echelle * 2 };
  }
  function n4() {                                  // lire un diagramme en barres
    var D = donneesBarres(), k = pick(['val', 'val', 'max', 'diff', 'total']), q = { cats: D.cats, vals: D.vals, vmax: D.vmax, pas: D.pas, lab: D.lab, titreY: 'Nombre ' + de(D.T.qui) };
    var unite = D.T.qui;
    if (k === 'max') {
      var mx = D.vals.indexOf(Math.max.apply(null, D.vals));
      return Object.assign(q, {
        type: 'barres-max', w: 'barres', mode: 'lire', bon: mx,
        consigne: ['Ce diagramme montre ' + D.T.titre + '. Touche la barre de la catégorie qui a le <b>plus grand effectif</b>.'],
        aide: 'Dans un diagramme en barres, la hauteur des barres est proportionnelle aux effectifs&#8239;: la plus haute barre a le plus grand effectif.',
        verifier: function (r) { return r.sel === mx ? { ok: true } : { ok: false, why: '«&#8239;' + esc(D.cats[r.sel]) + '&#8239;» a ' + D.vals[r.sel] + ' ' + unite + ', mais «&#8239;' + esc(D.cats[mx]) + '&#8239;» en a ' + D.vals[mx] + '&#8239;: sa barre est la plus haute.' }; },
        solution: sol(esc(D.cats[mx]), D.vals[mx] + ' ' + unite)
      });
    }
    var i = ri(0, D.cats.length - 1), j; do { j = ri(0, D.cats.length - 1); } while (j === i || D.vals[j] === D.vals[i]);
    if (D.vals[j] > D.vals[i]) { var t = i; i = j; j = t; }
    var rep, cons, calc, piege;
    if (k === 'val') { rep = D.vals[i]; cons = 'Combien ' + de(unite) + ' ont répondu «&#8239;' + esc(D.cats[i]) + '&#8239;»&#8239;?'; calc = 'le haut de la barre «&#8239;' + esc(D.cats[i]) + '&#8239;» est à la graduation ' + rep; }
    else if (k === 'diff') { rep = D.vals[i] - D.vals[j]; cons = 'Combien ' + de(unite) + ' de plus ont répondu «&#8239;' + esc(D.cats[i]) + '&#8239;» que «&#8239;' + esc(D.cats[j]) + '&#8239;»&#8239;?'; calc = D.vals[i] + ' − ' + D.vals[j] + ' = ' + rep; }
    else { rep = somme(D.vals); cons = 'Combien ' + de(unite) + ' ont répondu en tout&#8239;?'; calc = D.vals.join(' + ') + ' = ' + rep; }
    return Object.assign(q, {
      type: 'barres-' + k, w: 'barres', mode: 'lire', pave: { champs: [{ id: 'v', avant: '', apres: unite }] },
      consigne: ['Ce diagramme montre ' + D.T.titre + '. ' + cons],
      aide: 'Pars du haut de la barre et suis la ligne horizontale jusqu’à l’axe vertical. Une graduation vaut ' + D.pas + ' (les nombres sont écrits toutes les ' + 2 + ' graduations).',
      verifier: function (r) {
        if (vaut(r.v, Q(rep))) return { ok: true };
        var x = nb(r.v);
        if (x && k === 'diff' && x.q.eq(Q(D.vals[i] + D.vals[j]))) return { ok: false, why: '«&#8239;Combien de plus&#8239;» se calcule par une <b>soustraction</b>&#8239;: ' + D.vals[i] + ' − ' + D.vals[j] + '.' };
        if (x && k === 'val' && D.pas > 1 && D.vals.map(function (v) { return v / D.pas; }).indexOf(x.q.val()) === i) return { ok: false, why: 'Tu as compté les graduations, mais une graduation vaut ' + D.pas + ', pas 1&#8239;: lis le nombre écrit sur l’axe.' };
        return { ok: false, why: 'Lis chaque barre sur l’axe vertical (une graduation vaut ' + D.pas + ')&#8239;: ' + D.cats.map(function (c, z) { return esc(c) + '&#8239;: ' + D.vals[z]; }).join(', ') + '.' };
      },
      solution: sol(rep + ' ' + unite, calc)
    });
  }
  function n5() {                                  // construire un diagramme en barres
    var D = donneesBarres(), dep = D.cats.map(function () { return 0; });
    var tab = { tete: [D.T.car].concat(D.cats.map(esc)), lignes: [['Effectif'].concat(D.vals.map(String))] };
    return {
      type: 'barres-construire', w: 'barres', mode: 'construire', cats: D.cats, vals: D.vals, depart: dep, vmax: D.vmax, pas: D.pas, lab: D.lab, titreY: 'Nombre ' + de(D.T.qui),
      tabH: '<div class="pj-carte sz-carte">' + SZ.tableH(tab) + '</div>',
      consigne: ['Construis le diagramme en barres de ce tableau&#8239;: fais monter chaque barre à la bonne hauteur.'],
      aide: 'La hauteur de chaque barre est proportionnelle à l’effectif. Une graduation de l’axe vaut ' + D.pas + '&#8239;: une barre d’effectif ' + D.vals[0] + ' monte de ' + D.vals[0] / D.pas + ' graduation' + (D.vals[0] / D.pas > 1 ? 's' : '') + '.',
      verifier: function (r) {
        var bad = D.cats.filter(function (c, i) { return Math.abs(r.vals[i] - D.vals[i]) > 1e-9; });
        if (!bad.length) return { ok: true };
        return { ok: false, why: 'À corriger&#8239;: ' + bad.map(function (c) { var i = D.cats.indexOf(c); return '«&#8239;' + esc(c) + '&#8239;» (ta barre est à ' + fmt(Q(Math.round(r.vals[i] * 1000), 1000)) + ', il faut ' + D.vals[i] + ')'; }).join(', ') + '. Lis bien l’axe&#8239;: une graduation vaut ' + D.pas + '.' };
      },
      solution: sol(D.cats.map(function (c, i) { return esc(c) + '&#8239;: ' + D.vals[i]; }).join(', '), 'les traits verts montrent les bonnes hauteurs')
    };
  }

  var PARTS = { 4: 'le quart', 2: 'la moitié', 3: 'le tiers', 6: P.frH(1, 6), 8: P.frH(1, 8) };
  function n6() {                                  // lire un diagramme circulaire (lecture immédiate)
    var T = pick(THEMES_G), par = pick([8, 12]), cats, parts, N, e;
    for (e = 0; e < 200; e++) {
      cats = tirer(T.cats, ri(3, 4)); parts = []; var rest = par;
      for (var i = 0; i < cats.length - 1; i++) { var p = ri(1, rest - (cats.length - 1 - i)); parts.push(p); rest -= p; }
      parts.push(rest);
      if (parts.every(function (p) { return p >= 1; }) && new Set(parts).size === parts.length) break;
    }
    N = pick(par === 8 ? [24, 32, 40, 48, 16] : [24, 36, 48, 60, 72]);
    var angles = parts.map(function (p) { return p * 360 / par; }), k = pick(['eff', 'eff', 'part', 'quel']);
    var fig = '<div class="sz-cam-boite">' + SZ.plan(360, 250, SZ.camembertSVG(cats, angles, { cx: 125, cy: 125, r: 105, graduer: 360 / par }) + SZ.legende(cats, 250, 60), 'pj-plan--libre', 'role="img" aria-label="Diagramme circulaire"') + '</div>';
    var i0 = ri(0, cats.length - 1), effI = N * parts[i0] / par;
    if (k === 'part') {
      var simples = cats.map(function (c, z) { var f = Q(parts[z], par); return f.n === 1 && PARTS[f.d] ? z : -1; }).filter(function (z) { return z >= 0; });
      if (simples.length) {
        var z = pick(simples), f = Q(parts[z], par), items = ['la moitié', 'le quart', 'le tiers', PARTS[8], PARTS[6]].filter(function (x, a, t) { return t.indexOf(x) === a; }), bon = items.indexOf(PARTS[f.d]);
        items = items.slice(0, 4); if (bon >= 4) { items[3] = PARTS[f.d]; bon = 3; }
        return {
          type: 'cam-part', w: 'choix', fig: fig, items: items.map(function (x) { return { h: x }; }), bon: bon,
          consigne: ['Ce diagramme montre ' + T.titre + '. Quelle part des ' + T.qui + ' a répondu «&#8239;' + esc(cats[z]) + '&#8239;»&#8239;?'],
          aide: 'Les petits traits sur le bord partagent le disque en ' + par + ' parts égales. Compte combien de parts occupe le secteur.',
          verifier: function (a) { return a === bon ? { ok: true } : { ok: false, why: 'Le secteur «&#8239;' + esc(cats[z]) + '&#8239;» occupe ' + parts[z] + ' part' + (parts[z] > 1 ? 's' : '') + ' sur ' + par + '&#8239;: c’est ' + PARTS[f.d] + ' du disque (' + angles[z] + '° sur 360°).' }; },
          solution: sol(PARTS[f.d])
        };
      }
      k = 'eff';
    }
    if (k === 'quel') {
      var eff = parts.map(function (p) { return N * p / par; }), autres = [];
      for (e = 0; e < 50 && autres.length < 2; e++) { var pp = melange(parts); if (pp.join() !== parts.join() && autres.every(function (o) { return o.join() !== pp.join(); })) autres.push(pp); }
      if (autres.length < 2) autres.push(parts.slice().reverse());
      var opts = melange([parts].concat(autres)), bonQ = opts.indexOf(parts);
      var tab = { tete: [T.car].concat(cats.map(esc)), lignes: [['Effectif'].concat(eff.map(String))] };
      return {
        type: 'cam-quel', w: 'choix', fig: '<div class="pj-carte sz-carte">' + SZ.tableH(tab) + '</div>' + '<p class="sz-legende-l">' + cats.map(function (c, z) { return '<span><i style="background:' + SZ.COUL[z] + '"></i>' + esc(c) + '</span>'; }).join('') + '</p>',
        items: opts.map(function (pp, z) { return { h: '<svg viewBox="0 0 120 120" width="96" height="96" class="sz-mini" data-fig="' + z + '" aria-label="Diagramme ' + (z + 1) + '">' + SZ.camembertSVG(cats, pp.map(function (p) { return p * 360 / par; }), { cx: 60, cy: 60, r: 54 }) + '</svg>' }; }), bon: bonQ,
        consigne: ['Quel diagramme circulaire correspond à ce tableau&#8239;?'],
        aide: 'Les angles sont proportionnels aux effectifs&#8239;: le plus grand effectif a le plus grand secteur, et un effectif deux fois plus grand a un secteur deux fois plus grand.',
        verifier: function (a) { return a === bonQ ? { ok: true } : { ok: false, why: 'Dans ce diagramme, les secteurs ne sont pas rangés comme les effectifs. «&#8239;' + esc(cats[eff.indexOf(Math.max.apply(null, eff))]) + '&#8239;» a le plus grand effectif&#8239;: son secteur doit être le plus grand.' }; },
        solution: sol('le diagramme ' + (bonQ + 1))
      };
    }
    return {
      type: 'cam-eff', w: 'pave', fig: fig, avant: '', apres: T.qui,
      consigne: ['On a interrogé ' + m(N + ' ' + T.qui) + '. Ce diagramme montre ' + T.titre + '. Combien ' + de(T.qui) + ' ont répondu «&#8239;' + esc(cats[i0]) + '&#8239;»&#8239;?'],
      aide: 'Les petits traits sur le bord partagent le disque en ' + par + ' parts égales&#8239;: une part représente ' + N + ' ÷ ' + par + ' = ' + N / par + ' ' + T.qui + '. Compte les parts du secteur.',
      verifier: function (r) {
        if (vaut(r.v, Q(effI))) return { ok: true };
        var x = nb(r.v);
        if (x && x.q.eq(Q(parts[i0]))) return { ok: false, why: 'Tu as compté les parts (' + parts[i0] + '), mais chaque part représente ' + N / par + ' ' + T.qui + '&#8239;: ' + parts[i0] + ' × ' + N / par + '.' };
        return { ok: false, why: 'Le secteur occupe ' + parts[i0] + ' part' + (parts[i0] > 1 ? 's' : '') + ' sur ' + par + '&#8239;; une part = ' + N + ' ÷ ' + par + ' = ' + N / par + ' ' + T.qui + '.' };
      },
      solution: sol(effI + ' ' + T.qui, parts[i0] + ' × ' + N / par + ' = ' + effI)
    };
  }

  var COURBES = [
    { titreY: 'Température (°C)', titreX: 'heure', xs: [8, 10, 12, 14, 16, 18], ymax: 30, ypas: 2, ylab: 10, u: '&nbsp;°C', quoi: 'la température', a: 'à ', apresX: '&nbsp;h', mini: 8, maxi: 28, nom: 'la température d’une journée' },
    { titreY: 'Hauteur (cm)', titreX: 'semaine', xs: [0, 1, 2, 3, 4, 5, 6], ymax: 40, ypas: 2, ylab: 10, u: '&nbsp;cm', quoi: 'la hauteur de la plante', a: 'à la semaine ', apresX: '', mini: 2, maxi: 36, nom: 'la hauteur d’une plante semaine après semaine', croit: true },
    { titreY: 'Visiteurs', titreX: 'jour', xs: [1, 2, 3, 4, 5, 6, 7], ymax: 100, ypas: 5, ylab: 20, u: ' visiteurs', quoi: 'le nombre de visiteurs', masc: true, a: 'le jour ', apresX: '', mini: 10, maxi: 95, nom: 'le nombre de visiteurs d’une exposition chaque jour' }
  ];
  var CHOIX_REP = [
    ['Pour montrer l’<b>évolution</b> de la température au cours d’une journée', 2], ['Pour montrer comment évolue la taille d’un bébé mois après mois', 2],
    ['Pour <b>comparer</b> le nombre de livres lus par chaque élève', 0], ['Pour comparer les ventes de cinq parfums de glace', 0],
    ['Pour voir la <b>répartition</b> des élèves entre externes et demi-pensionnaires', 1], ['Pour montrer comment se partage le temps d’une journée entre sommeil, école et loisirs', 1]
  ];
  var REP_NOMS = ['un diagramme en barres', 'un diagramme circulaire', 'un graphique (une courbe)'];
  function serieCourbe(C) {
    var ys = [], e;
    for (e = 0; e < 100; e++) {
      ys = []; var y = ri(C.mini, C.mini + Math.round((C.maxi - C.mini) / 3));
      C.xs.forEach(function () { ys.push(Math.min(C.maxi, Math.max(C.mini, Math.round(y / C.ypas) * C.ypas))); y += (C.croit ? ri(1, 7) : ri(-6, 9)) * (C.maxi - C.mini) / 26; });
      if (C.croit) ys.sort(function (a, b) { return a - b; });
      var mx = Math.max.apply(null, ys);
      if (ys.filter(function (v) { return v === mx; }).length === 1) break;
    }
    return ys;
  }
  function n7() {                                  // lire une courbe, choisir la représentation
    var k = pick(['val', 'val', 'max', 'multi', 'evol', 'choix']);
    if (k === 'choix') {
      var c = pick(CHOIX_REP);
      return {
        type: 'representation', w: 'choix', items: REP_NOMS.map(function (x) { return { h: x }; }), bon: c[1], une: true,
        consigne: [c[0] + ', quelle représentation choisir&#8239;?'],
        aide: 'Un diagramme en barres permet de <b>comparer</b>. Un diagramme circulaire montre une <b>répartition</b> (un partage). Un graphique montre une <b>évolution</b> au fil du temps.',
        verifier: function (i) { return i === c[1] ? { ok: true } : { ok: false, why: ['Le diagramme en barres sert à comparer des quantités.', 'Le diagramme circulaire sert à voir comment un tout se partage.', 'Le graphique sert à voir une évolution au fil du temps.'][i] + ' Ici, il faut ' + REP_NOMS[c[1]] + '.' }; },
        solution: sol(REP_NOMS[c[1]])
      };
    }
    var C = pick(COURBES), ys = serieCourbe(C), pts = C.xs.map(function (x, i) { return [x, ys[i]]; });
    var base = { titreY: C.titreY, titreX: C.titreX, xmin: C.xs[0], xmax: C.xs[C.xs.length - 1], xpas: C.xs[1] - C.xs[0], ymax: C.ymax, ypas: C.ypas, ylab: C.ylab, pts: pts };
    var debut = 'Ce graphique montre ' + C.nom + '. ';
    if (k === 'val') {
      var i = ri(0, C.xs.length - 1);
      return Object.assign(base, {
        type: 'courbe-val', w: 'courbe', mode: 'lire', pave: { champs: [{ id: 'v', avant: '', apres: C.u.replace('&nbsp;', ' ').trim() }] },
        consigne: [debut + (C.masc ? 'Quel était ' : 'Quelle était ') + C.quoi + ' ' + C.a + C.xs[i] + C.apresX + '&#8239;?'],
        aide: 'Pars de ' + C.xs[i] + ' sur l’axe horizontal, monte jusqu’au point, puis lis la valeur sur l’axe vertical. Une graduation vaut ' + C.ypas + '.',
        verifier: function (r) { if (vaut(r.v, Q(ys[i]))) return { ok: true }; return { ok: false, why: 'Au-dessus de ' + C.xs[i] + ', le point est à la hauteur ' + ys[i] + ' (une graduation vaut ' + C.ypas + ', les nombres sont écrits tous les ' + C.ylab + ').' }; },
        solution: sol(ys[i] + C.u)
      });
    }
    if (k === 'max') {
      var mx = ys.indexOf(Math.max.apply(null, ys));
      return Object.assign(base, {
        type: 'courbe-max', w: 'courbe', mode: 'point', bon: mx,
        consigne: [debut + 'Touche le point où ' + C.quoi + ' est ' + (C.masc ? 'le plus grand' : 'la plus grande') + '.'],
        aide: 'Cherche le point le plus haut de la courbe.',
        verifier: function (r) { return r.sel[0] === C.xs[mx] ? { ok: true } : { ok: false, why: 'Le point le plus haut est au-dessus de ' + C.xs[mx] + C.apresX + ' (' + ys[mx] + C.u + ').' }; },
        solution: sol(C.a + C.xs[mx] + C.apresX, ys[mx] + C.u)
      });
    }
    if (k === 'multi') {
      var seuil, bons, cand = [];
      [C.ylab / 2, C.ypas, 1].forEach(function (p) {
        if (cand.length) return;
        for (var v = p; v < C.ymax; v += p) { var b = C.xs.filter(function (x, z) { return ys[z] > v; }); if (ys.indexOf(v) < 0 && b.length >= 1 && b.length < C.xs.length) cand.push(v); }
      });
      seuil = pick(cand); bons = C.xs.filter(function (x, z) { return ys[z] > seuil; });
      return Object.assign(base, {
        type: 'courbe-filtre', w: 'courbe', mode: 'multi', bons: bons,
        consigne: [debut + 'Touche tous les points où ' + C.quoi + ' est <b>' + (C.masc ? 'supérieur' : 'supérieure') + ' à ' + seuil + C.u + '</b>.'],
        aide: 'Repère la valeur ' + seuil + ' sur l’axe vertical et imagine une ligne horizontale&#8239;: garde les points situés au-dessus.',
        verifier: function (r) { if (r.sel.join() === bons.join()) return { ok: true }; return { ok: false, why: 'Les points au-dessus de la ligne ' + seuil + ' sont ceux ' + bons.map(function (x) { return C.a.replace(/^à /, 'de ').replace(/^à la /, 'de la ').replace(/^le /, 'du ') + x + C.apresX; }).join(', ') + '. ' + (r.sel.length > bons.length ? 'Tu en as touché qui sont en dessous.' : 'Il t’en manque.') }; },
        solution: sol(bons.map(function (x) { return C.a + x + C.apresX; }).join(', '))
      });
    }
    var a, b, sens = null;
    for (var e3 = 0; e3 < 60 && sens === null; e3++) {
      a = ri(0, C.xs.length - 3); b = a + ri(1, 2);
      var mont = true, desc = true; for (var z = a; z < b; z++) { if (ys[z + 1] <= ys[z]) mont = false; if (ys[z + 1] >= ys[z]) desc = false; }
      sens = mont ? 0 : desc ? 1 : null;
    }
    if (sens === null) { a = 0; b = 1; sens = ys[1] > ys[0] ? 0 : ys[1] < ys[0] ? 1 : 2; }
    var its = ['augmente', 'diminue', 'reste la même'];
    return Object.assign(base, {
      type: 'courbe-evol', w: 'choix', fig: SZ.plan(360, 240, SZ.courbeSVG(base, pts, { ligne: true }), 'sz-plan-graph pj-plan--libre'), items: its.map(function (x) { return { h: x }; }), bon: sens, une: true,
      consigne: [debut + 'Entre ' + C.xs[a] + C.apresX + ' et ' + C.xs[b] + C.apresX + ', ' + C.quoi + '…'],
      aide: 'Si la courbe monte, la grandeur augmente&#8239;; si elle descend, elle diminue.',
      verifier: function (i) { return i === sens ? { ok: true } : { ok: false, why: 'Entre ' + C.xs[a] + ' et ' + C.xs[b] + ', la courbe ' + ['monte', 'descend', 'reste à la même hauteur'][sens] + '&#8239;: ' + C.quoi + ' ' + its[sens] + '.' }; },
      solution: sol(its[sens])
    });
  }

  /* ======================= 5e C1 ======================= */
  function n8() {                                  // effectifs et fréquences
    var T = pick(THEMES), cats = tirer(T.cats, ri(3, 4)), N = pick([20, 25, 40, 50, 80, 100, 200, 250]), eff, e;
    for (e = 0; e < 300; e++) {
      eff = []; var rest = N;
      for (var i = 0; i < cats.length - 1; i++) { var v = ri(1, Math.max(1, Math.floor(rest * 0.6))); eff.push(v); rest -= v; }
      eff.push(rest); if (eff.every(function (v) { return v > 0; })) break;
    }
    var k = pick(['frac', 'dec', 'pct', 'pct', 'manque']), i0 = ri(0, cats.length - 1), f = Q(eff[i0], N);
    var tabV = eff.map(String), tete = [T.car].concat(cats.map(esc), ['Total']);
    if (k === 'manque') tabV[i0] = '<span class="sz-trou">?</span>';
    var tab = { tete: tete, lignes: [['Effectif'].concat(tabV, [String(N)])] };
    var fig = '<div class="pj-carte sz-carte"><p class="sz-titre">' + T.titre.charAt(0).toUpperCase() + T.titre.slice(1) + '</p>' + SZ.tableH(tab) + '</div>';
    var nom = '«&#8239;' + esc(cats[i0]) + '&#8239;»';
    if (k === 'manque') {
      var autres = eff.filter(function (x, z) { return z !== i0; });
      return {
        type: 'freq-manque', w: 'pave', fig: fig, avant: 'Effectif =', apres: '',
        consigne: ['Quel est l’effectif de ' + nom + '&#8239;?'],
        aide: 'L’effectif total est la somme de tous les effectifs. Retire du total la somme des effectifs connus.',
        verifier: function (r) { if (vaut(r.v, Q(eff[i0]))) return { ok: true }; return { ok: false, why: N + ' − (' + autres.join(' + ') + ') = ' + N + ' − ' + somme(autres) + ' = ' + eff[i0] + '.' }; },
        solution: sol(String(eff[i0]), N + ' − ' + somme(autres) + ' = ' + eff[i0])
      };
    }
    if (k === 'frac') {
      return {
        type: 'freq-frac', w: 'pave', fig: fig, champs: [{ id: 'n', avant: 'Fréquence =', court: true, label: 'Numérateur' }, { id: 'd', avant: '/', court: true, label: 'Dénominateur' }],
        consigne: ['Quelle est la fréquence de ' + nom + '&#8239;? Écris-la sous forme d’une <b>fraction</b>.'],
        aide: 'Fréquence = effectif de la valeur ÷ effectif total, écrite en fraction&#8239;: effectif de la valeur au numérateur, effectif total au dénominateur.',
        verifier: function (r) {
          var a = nb(r.n), b = nb(r.d); if (!a || !b || b.q.n === 0) return { ok: false, why: 'Écris un numérateur et un dénominateur (non nul).' };
          if (a.q.div(b.q).eq(f)) return { ok: true };
          if (b.q.div(a.q).eq(f)) return { ok: false, why: 'Tu as inversé le quotient&#8239;: c’est l’effectif de la valeur (' + eff[i0] + ') <b>divisé par</b> l’effectif total (' + N + ').' };
          return { ok: false, why: 'Fréquence = ' + eff[i0] + ' ÷ ' + N + ', soit la fraction ' + eff[i0] + '/' + N + '.' };
        },
        solution: sol(eff[i0] + '/' + N + (f.d !== N ? ' = ' + f.n + '/' + f.d : ''))
      };
    }
    var pct = f.mul(100);
    return {
      type: k === 'dec' ? 'freq-dec' : 'freq-pct', w: 'pave', fig: fig, avant: 'Fréquence =', apres: k === 'pct' ? '%' : '',
      consigne: ['Quelle est la fréquence de ' + nom + '&#8239;? Écris-la ' + (k === 'dec' ? 'sous forme d’un <b>nombre décimal</b>.' : 'en <b>pourcentage</b>.')],
      aide: 'Fréquence = effectif de la valeur ÷ effectif total = ' + eff[i0] + ' ÷ ' + N + '.' + (k === 'pct' ? ' Pour un pourcentage, multiplie ensuite par 100.' : ''),
      verifier: function (r) {
        var x = nb(r.v); if (!x) return { ok: false, why: 'Écris un nombre.' };
        if (x.q.eq(k === 'dec' ? f : pct)) return { ok: true };
        if (k === 'dec' && x.q.eq(pct)) return { ok: false, why: 'C’est le pourcentage (' + fmt(pct) + '&nbsp;%). Sous forme décimale, la fréquence est entre 0 et 1&#8239;: ' + fmt(f) + '.' };
        if (k === 'pct' && x.q.eq(f)) return { ok: false, why: fmt(f) + ' est la fréquence décimale. En pourcentage, multiplie par 100.' };
        if (x.q.eq(Q(N, eff[i0])) || (k === 'pct' && x.q.eq(Q(N * 100, eff[i0])))) return { ok: false, why: 'Tu as inversé&#8239;: c’est l’effectif (' + eff[i0] + ') divisé par l’effectif total (' + N + ').' };
        return { ok: false, why: eff[i0] + ' ÷ ' + N + ' = ' + fmt(f) + (k === 'pct' ? ', soit ' + fmt(pct) + '&nbsp;%' : '') + '.' };
      },
      solution: sol(k === 'dec' ? fmt(f) : fmt(pct) + '&nbsp;%', eff[i0] + ' ÷ ' + N + ' = ' + fmt(f))
    };
  }

  function n9() {                                  // construire un diagramme circulaire
    var T = pick(THEMES_G), cats = tirer(T.cats, ri(3, 4)), enPct = P.hasard() < 0.5, vals, N, angles, e;
    for (e = 0; e < 300; e++) {
      if (enPct) { vals = []; var rest = 20; for (var i = 0; i < cats.length - 1; i++) { var p = ri(1, rest - (cats.length - 1 - i)); vals.push(p * 5); rest -= p; } vals.push(rest * 5); N = 100; }
      else { N = pick([12, 18, 20, 24, 30, 36, 40, 45, 60]); vals = []; var r2 = N; for (var j = 0; j < cats.length - 1; j++) { var v = ri(1, r2 - (cats.length - 1 - j)); vals.push(v); r2 -= v; } vals.push(r2); }
      angles = vals.map(function (v) { return v * 360 / N; });
      if (angles.every(function (a) { return a >= 18 && Number.isInteger(a); }) && new Set(vals).size === vals.length) break;
    }
    var tab = { tete: [T.car].concat(cats.map(esc), ['Total']), lignes: [[enPct ? 'Pourcentage' : 'Effectif'].concat(vals.map(function (v) { return v + (enPct ? '&nbsp;%' : ''); }), [enPct ? '100&nbsp;%' : String(N)])] };
    return {
      type: 'cam-construire', w: 'camembert', cats: cats, vals: vals, N: N,
      tabH: '<div class="pj-carte sz-carte">' + SZ.tableH(tab) + '</div>',
      consigne: ['Construis le diagramme circulaire de ce tableau&#8239;: fais tourner chaque rayon sur le rapporteur (au doigt, puis ± 1° pour ajuster).'],
      aide: 'L’angle d’un secteur est proportionnel ' + (enPct ? 'au pourcentage&#8239;: 100&nbsp;% correspond à 360°, donc l’angle vaut p ÷ 100 × 360 (par exemple 25&nbsp;% → 90°).' : 'à l’effectif&#8239;: l’effectif total ' + N + ' correspond à 360°, donc l’angle vaut effectif × 360 ÷ ' + N + '.') + ' Les secteurs se suivent dans l’ordre du tableau, en partant du haut.',
      verifier: function (r) {
        var bad = cats.filter(function (c, i) { return r.angles[i] !== angles[i]; });
        if (!bad.length) return { ok: true };
        if (enPct && cats.every(function (c, i) { return r.angles[i] === vals[i] || i === cats.length - 1; })) return { ok: false, why: 'Un pourcentage n’est pas un angle&#8239;: un secteur de ' + vals[0] + '&nbsp;% mesure ' + vals[0] / 100 + ' × 360 = ' + angles[0] + '°, et non ' + vals[0] + '°.' };
        return { ok: false, why: 'À corriger&#8239;: ' + bad.map(function (c) { var i = cats.indexOf(c); return esc(c) + ' (' + r.angles[i] + '° au lieu de ' + angles[i] + '°)'; }).join(', ') + '. ' + (enPct ? 'Angle = p ÷ 100 × 360.' : 'Angle = effectif × 360 ÷ ' + N + '.') };
      },
      solution: sol(cats.map(function (c, i) { return esc(c) + '&#8239;: ' + angles[i] + '°'; }).join(', '), enPct ? vals[0] + ' ÷ 100 × 360 = ' + angles[0] + ', etc.' : vals[0] + ' × 360 ÷ ' + N + ' = ' + angles[0] + ', etc.')
    };
  }

  function n10() {                                 // construire un graphique cartésien
    if (P.hasard() < 0.25) return n7choix5e();
    var C = pick(COURBES), ys = serieCourbe(C);
    var tab = { tete: [C.titreX.charAt(0).toUpperCase() + C.titreX.slice(1)].concat(C.xs.map(String)), lignes: [[C.titreY].concat(ys.map(String))] };
    return {
      type: 'courbe-placer', w: 'courbe', mode: 'placer', titreY: C.titreY, titreX: C.titreX, xmin: C.xs[0], xmax: C.xs[C.xs.length - 1], xpas: C.xs[1] - C.xs[0], ymax: C.ymax, ypas: C.ypas, ylab: C.ylab, xs: C.xs, ys: ys,
      tabH: '<div class="pj-carte sz-carte">' + SZ.tableH(tab, { cls: 'sz-tab--large' }) + '</div>',
      consigne: ['Représente ce tableau par un graphique&#8239;: place un point pour chaque colonne.'],
      aide: 'Pour chaque colonne&#8239;: pars de la valeur sur l’axe horizontal, monte jusqu’à la valeur lue sur l’axe vertical (une graduation vaut ' + C.ypas + '), et touche ce croisement.',
      verifier: function (r) {
        var bad = C.xs.filter(function (x, i) { return r.ys[i] !== ys[i]; });
        if (!bad.length) return { ok: true };
        var inv = C.xs.every(function (x, i) { return r.ys[i] === ys[ys.length - 1 - i]; });
        return { ok: false, why: inv ? 'Tes points sont dans l’ordre inverse&#8239;: l’axe horizontal se lit de gauche à droite.' : 'Point(s) mal placé(s) pour ' + C.titreX + ' ' + bad.join(', ') + '. Une graduation verticale vaut ' + C.ypas + '.' };
      },
      solution: sol('les points ' + C.xs.map(function (x, i) { return '(' + x + '&#8239;; ' + ys[i] + ')'; }).join(' '), 'ils sont entourés en vert')
    };
  }
  function n7choix5e() { var q = n7(); while (q.type !== 'representation') q = n7(); return q; }

  var MOYS = [
    { nom: 'le temps passé devant un écran chaque jour (en minutes)', cats: ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'], min: 30, max: 140, u: 'min', titreY: 'Minutes' },
    { nom: 'les notes obtenues à ses contrôles', cats: ['C1', 'C2', 'C3', 'C4', 'C5', 'C6'], min: 6, max: 20, u: '', titreY: 'Note' },
    { nom: 'le nombre de pages lues chaque jour', cats: ['lun', 'mar', 'mer', 'jeu', 'ven'], min: 5, max: 60, u: 'pages', titreY: 'Pages' },
    { nom: 'la température relevée chaque midi (en °C)', cats: ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'], min: 12, max: 34, u: '°C', titreY: '°C' }
  ];
  function n11() {                                 // la moyenne
    var M = pick(MOYS), n = ri(4, M.cats.length), vals, S, moy, e;
    for (e = 0; e < 400; e++) { vals = []; for (var i = 0; i < n; i++) vals.push(ri(M.min, M.max)); S = somme(vals); moy = Q(S, n); if (moy.mul(10).estEntier()) break; }   // moyenne au dixième près exacte : la ligne avance de 0,1 en 0,1
    var qui = P.prenom(), cats = M.cats.slice(0, n), liste = vals.join('&#8239;; ');
    var vmax = Math.ceil((Math.max.apply(null, vals) + 1) / (M.max > 50 ? 20 : M.max > 25 ? 10 : 5)) * (M.max > 50 ? 20 : M.max > 25 ? 10 : 5), pas = M.max > 50 ? 10 : M.max > 25 ? 5 : 2;
    var k = pick(['ligne', 'ligne', 'calcul', 'extreme']);
    var debut = qui + ' a noté ' + M.nom + '&#8239;: ' + m(liste) + '.';
    if (k === 'extreme') {
      var imax = vals.indexOf(Math.max.apply(null, vals)), reste = vals.filter(function (v, z) { return z !== imax; }), m2 = Q(somme(reste), n - 1), c = m2.cmp(moy), bon = c < 0 ? 1 : c > 0 ? 0 : 2, its = ['elle augmente', 'elle diminue', 'elle ne change pas'];
      return {
        type: 'moyenne-extreme', w: 'choix', items: its.map(function (x) { return { h: x }; }), bon: bon, une: true,
        consigne: [debut, 'Si on retire la plus grande valeur (' + vals[imax] + '), que devient la moyenne&#8239;?'],
        aide: 'Une valeur plus grande que la moyenne la «&#8239;tire vers le haut&#8239;». Si on l’enlève…',
        verifier: function (i) { return i === bon ? { ok: true } : { ok: false, why: 'La moyenne passe de ' + fmt(moy) + ' à ' + (m2.estDecimal() && m2.d <= 100 ? fmt(m2) : 'environ ' + fmt(P.arrondi(m2.val(), 1))) + '&#8239;: ' + vals[imax] + ' est plus grand que la moyenne, il la tirait vers le haut.' }; },
        solution: sol(its[bon])
      };
    }
    if (k === 'calcul') {
      return {
        type: 'moyenne-calcul', w: 'pave', avant: 'Moyenne =', apres: M.u,
        consigne: [debut, 'Calcule la moyenne de cette série.'],
        aide: 'Moyenne = somme de toutes les données ÷ effectif total (le nombre de données, ici ' + n + ').',
        verifier: function (r) {
          if (vaut(r.v, moy)) return { ok: true };
          var x = nb(r.v);
          if (x && x.q.eq(Q(S))) return { ok: false, why: 'C’est la somme des données&#8239;: il reste à la diviser par l’effectif total (' + n + ').' };
          return { ok: false, why: 'Somme&#8239;: ' + vals.join(' + ') + ' = ' + S + '. Puis ' + S + ' ÷ ' + n + '.' };
        },
        solution: sol(fmt(moy) + (M.u ? '&nbsp;' + M.u : ''), S + ' ÷ ' + n + ' = ' + fmt(moy))
      };
    }
    return {
      type: 'moyenne-ligne', w: 'moyenne', vals: vals, cats: cats, vmax: vmax, pas: pas, lab: pas * 2, titreY: M.titreY, m0: 0,
      consigne: [debut, 'Fais glisser la ligne rouge à la hauteur de la <b>moyenne</b>&#8239;: ce qui dépasse doit pouvoir remplir exactement ce qui manque.'],
      aide: 'Moyenne = somme des données ÷ effectif total. Ici, ' + vals.join(' + ') + ' = … puis ÷ ' + n + '. Les boutons ± 1 et ± 0,1 règlent la ligne finement.',
      verifier: function (r) {
        if (vaut(r.m, moy)) return { ok: true };
        var x = nb(r.m);
        return { ok: false, why: 'Ta ligne est à ' + r.m + '. La moyenne est ' + S + ' ÷ ' + n + ' = ' + fmt(moy) + '&#8239;: ' + (x && x.q.cmp(moy) > 0 ? 'ta ligne est trop haute, les parties qui manquent sont plus grandes que celles qui dépassent.' : 'ta ligne est trop basse, ce qui dépasse est plus grand que ce qui manque.') };
      },
      solution: sol(fmt(moy), vals.join(' + ') + ' = ' + S + '&#8239;; ' + S + ' ÷ ' + n + ' = ' + fmt(moy))
    };
  }

  SZ.NIVEAUX = {
    1: { t: 'Compter et ranger dans un tableau', g: n1 }, 2: { t: 'Lire un tableau, filtrer', g: n2 }, 3: { t: 'Compléter un tableau à double entrée', g: n3 },
    4: { t: 'Lire un diagramme en barres', g: n4 }, 5: { t: 'Construire un diagramme en barres', g: n5 }, 6: { t: 'Lire un diagramme circulaire', g: n6 },
    7: { t: 'Lire une courbe, choisir le graphique', g: n7 },
    8: { t: 'Effectifs et fréquences', g: n8 }, 9: { t: 'Construire un diagramme circulaire', g: n9 }, 10: { t: 'Construire un graphique', g: n10 }, 11: { t: 'La moyenne', g: n11 }
  };
  SZ.PACKS = [
    { classe: '6e', ch: 'D1', titre: 'Gestion des données', url: '/6e/d1/', ami: 'zelie', niv: [1, 2, 3, 4, 6, 7] },
    { classe: '5e', ch: 'C1', titre: 'Statistiques', url: '/5e/c1/', ami: 'zelie', niv: [5, 8, 9, 10, 11] }   // construire un diagramme en barres : 5e C1 (« Représenter … diagramme en barres »), pas 6e D1
  ];
}());
