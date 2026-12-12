/* lg-packs.js — Le Funambule : les niveaux, rangés par chapitre (pack) et par classe.
   Chaque pack ne mobilise QUE les notions et les écritures de son cours :
     6e N1, N2 : programme de 6e 2025 (demi-droite graduée, nombres positifs, aucune lettre) ;
     5e A1, A3 ; 4e A3 ; 3e A3 : cycle 4 2026 (BO n° 10 du 5 mars 2026).
   Une question est un objet :
     kind     placer | encadrer | arrondir | lire | comparer | choix | machine
     consigne HTML de la consigne ; la partie mathématique est dans <span id="lg-math"> (texte lisible : « 3/4 + 1/6 »)
     verif    { type, … } : ce que vérifient les tests (valeur, entre, encadrer, arrondir, comparer, ranger, egal, nommer, lire, irred, reste)
     ligne    { mode: 'dec' | 'part', demi, n, choisir, u, labels, vue: [min, max], zoom }
     cible    nombre visé (Q) ; w (largeur de la nacelle), p (précision de l'arrondi), a, b (bornes d'un intercalage)
     chips    [{ h, ok, why }] pour les questions à choix ; diag(x, ctx) : explication d'une réponse fausse sur la droite
     expr     arbre de calcul (machine) ; aide : rappel du cours (« Coup de pouce »). */
(function () {
  'use strict';
  var L = window.LG, Q = L.Q, toQ = L.toQ, dec = L.dec, fmtD = L.fmtD, frH = L.frH, qH = L.qH, qT = L.qT, nb = L.nb,
    ri = L.ri, pick = L.pick, melange = L.melange, hasard = L.hasard, M = L.MOINS;
  var LETTRES = 'ABCDEFGHJKMNPRST';
  function lettre() { return LETTRES[ri(0, LETTRES.length - 1)]; }
  function m(h) { return '<span id="lg-math">' + h + '</span>'; }
  function q1(x) { return toQ(x); }
  function D(s) { return dec(s); }
  function fq(a, b) { return Q(a, b); }
  function cote(x, t) { return x.cmp(t) > 0 ? 'trop à droite' : 'trop à gauche'; }
  function dH(q) { return fmtD(q); }
  function rangs(q) {                    // 3,07 → « 3 unités, 0 dixième et 7 centièmes »
    var s = fmtD(q).replace(/ /g, ''), p = s.split(','), e = p[0], f = p[1] || '', t = [];
    var nomsU = +e > 1 ? e + ' unités' : e + ' unité';
    t.push(nomsU);
    var R = ['dixième', 'centième', 'millième'];
    for (var i = 0; i < f.length; i++) t.push(f[i] + ' ' + R[i] + (+f[i] > 1 ? 's' : ''));
    return t.length > 1 ? t.slice(0, -1).join(', ') + ' et ' + t[t.length - 1] : t[0];
  }
  function sansDoublon(chips) {           // une seule puce par valeur (les tests le vérifient aussi)
    var vu = {}, o = [];
    chips.forEach(function (c) { var k = c.k; if (!vu[k]) { vu[k] = 1; o.push(c); } });
    return o;
  }
  function chipsDe(bon, faux, n) {
    var o = sansDoublon([bon].concat(faux)).slice(0, n || 4);
    return melange(o);
  }
  var SIGNES = [{ h: '&lt;', t: '<' }, { h: '=', t: '=' }, { h: '&gt;', t: '>' }];
  function chipsComp(x, y, why) {
    var c = x.cmp(y), bon = c < 0 ? '<' : c > 0 ? '>' : '=';
    return SIGNES.map(function (s) { return { h: s.h, ok: s.t === bon, why: s.t === bon ? '' : why, k: s.t }; });
  }
  function signeT(x, y) { var c = x.cmp(y); return c < 0 ? '&lt;' : c > 0 ? '&gt;' : '='; }
  function vueAutour(vals, marge) {
    var a = Math.min.apply(null, vals), b = Math.max.apply(null, vals), e = Math.max(b - a, 0.5) * (marge || 0.35);
    return [a - e, b + e];
  }

  /* ---------- arbres de calcul (machine à priorités) ---------- */
  var PRIO = { '+': 1, '−': 1, '×': 2, '÷': 2 };
  function F(v) { return { v: toQ(v) }; }
  function O(op, a, b, par) {             // parenthèses ajoutées d'office là où l'écriture l'exige
    if (typeof a !== 'object' || a.v === undefined && !a.op) a = F(a);
    if (typeof b !== 'object' || b.v === undefined && !b.op) b = F(b);
    if (a.op && PRIO[a.op] < PRIO[op]) a.par = a.par || '(';
    if (b.op && (PRIO[b.op] < PRIO[op] || (PRIO[b.op] === PRIO[op] && (op === '−' || op === '÷')))) b.par = b.par || '(';
    return { op: op, a: a, b: b, par: par || null };
  }
  function calc(n) {
    if (!n.op) return n.v;
    var a = calc(n.a), b = calc(n.b);
    return n.op === '+' ? a.add(b) : n.op === '−' ? a.sub(b) : n.op === '×' ? a.mul(b) : a.div(b);
  }
  function tousPositifs(n) { if (!n.op) return n.v.n >= 0; return calc(n).n >= 0 && tousPositifs(n.a) && tousPositifs(n.b); }
  function denMax(n) { if (!n.op) return n.v.d; return Math.max(calc(n).d, denMax(n.a), denMax(n.b)); }
  L.F = F; L.O = O; L.calc = calc;

  /* ---------- diagnostics communs ---------- */
  function diagDec(t, nomPt) {
    return function (x, c) {
      if (c.s && !t.div(c.s).estEntier()) {
        var r = t.d >= 1000 ? 'les millièmes' : t.d >= 100 ? 'les centièmes' : t.d >= 10 ? 'les dixièmes' : 'les unités';
        return 'Nomi ne peut s’arrêter que sur une graduation visible. Pour placer ' + dH(t) + ', <b>zoome</b> (bouton + ou deux doigts) jusqu’à voir ' + r + '.';
      }
      if (x.eq(t.mul(10))) return 'Tu as placé ' + dH(x) + ' : c’est 10 fois trop grand. ' + dH(t) + ', c’est ' + rangs(t) + '.';
      if (x.eq(t.div(10))) return 'Tu as placé ' + dH(x) + ' : c’est 10 fois trop petit. ' + dH(t) + ', c’est ' + rangs(t) + '.';
      var ec = x.sub(t); if (ec.n < 0) ec = ec.neg();
      return 'Tu as placé ' + nomPt + ' en ' + dH(x) + ' : c’est ' + cote(x, t) + ', de ' + dH(ec) + '. ' +
        (t.estEntier() ? dH(t) + ' tombe sur une graduation des unités.' : dH(t) + ', c’est ' + rangs(t) + ' : repère d’abord les unités, puis avance rang par rang.');
    };
  }
  function cap(h) { return /^[a-zé]/.test(h) ? h.charAt(0).toUpperCase() + h.slice(1) : h; }
  function diagFrac(t, ecrit) {          // placement d'un rationnel avec partage de l'unité
    return function (x, c) {
      var n = c.n || 1;
      if (!t.mul(n).estEntier()) return 'Avec un partage de l’unité en <b>' + n + '</b>, aucune graduation ne tombe sur ' + ecrit + '. ' +
        'Partage l’unité en <b>' + t.d + '</b> parts égales (ou ' + 2 * t.d + ', ' + 3 * t.d + '…), puis compte les parts depuis 0.';
      if (x.eq(t.neg()) && t.n !== 0) return 'Attention au signe : tu as placé ' + qH(x) + '. Le nombre cherché est ' + (t.n < 0 ? 'négatif : il est à gauche de 0.' : 'positif : il est à droite de 0.');
      var k = x.mul(n).n, kk = t.mul(n).n;
      return 'Tu es à ' + qH(x) + ' : ' + Math.abs(k) + ' part' + (Math.abs(k) > 1 ? 's' : '') + ' de ' + frH(1, n) + (k < 0 ? ' à gauche de 0' : '') + '. ' +
        cap(ecrit) + ' = ' + qH(t) + (n !== t.d ? ' = ' + (kk < 0 ? M : '') + frH(Math.abs(kk), n) : '') + ' : il faut ' + Math.abs(kk) + ' part' + (Math.abs(kk) > 1 ? 's' : '') + (kk < 0 ? ' à gauche de 0.' : ' depuis 0.');
    };
  }
  function lignePart(choisir, demi, vue, n) { return { mode: 'part', choisir: !!choisir, demi: !!demi, n: n || 1, vue: vue }; }

  /* ======================= 6e N1 — Nombres entiers et décimaux ======================= */
  var AIDE_DEMI = 'Sur une demi-droite graduée, l’origine correspond à 0 et les graduations sont régulières. Pour lire ou placer une abscisse, je regarde combien d’intervalles il y a entre deux graduations connues : j’en déduis la valeur d’un intervalle.';

  function n1Lire() {
    var P = lettre(), typ = pick([1, 1, 1, 2, 2, 3]), a, u, n, k, t, labels, vue, faux = [];
    if (typ === 1) {
      n = pick([2, 4, 5, 5, 10]); do { k = ri(1, 3 * n - 1); } while (k % n === 0);
      t = fq(k, n); labels = [Q(0), Q(1)]; vue = [-0.15, 3.25]; u = Q(1);
      if (n !== 10) faux.push({ v: fq(k, 10), why: 'Tu as compté 0,1 par intervalle. Ici, entre 0 et 1, il y a <b>' + n + '</b> intervalles : un intervalle vaut ' + dH(fq(1, n)) + '.' });
      else faux.push({ v: fq(k, 100), why: 'Entre 0 et 1, il y a 10 intervalles : chacun vaut un dixième (0,1), pas un centième.' });
      faux.push({ v: fq(k + 1, n), why: 'Compte les <b>intervalles</b> depuis 0, pas les traits : ' + P + ' est à ' + k + ' intervalle' + (k > 1 ? 's' : '') + ' de 0.' });
      if (k > 1) faux.push({ v: fq(k - 1, n), why: 'Il manque un intervalle : compte-les un par un depuis 0, le point ' + P + ' est à ' + k + ' intervalles.' });
      faux.push({ v: fq(k, n).add(1), why: 'Repère d’abord entre quelles graduations écrites se trouve ' + P + '.' });
    } else if (typ === 2) {
      a = ri(1, 15); n = 10; k = ri(1, 9); u = Q(1);
      t = Q(a).add(fq(k, 10)); labels = [Q(a), Q(a + 1)]; vue = [a - 0.25, a + 1.25];
      faux.push({ v: Q(a).add(fq(k, 100)), why: 'Entre ' + a + ' et ' + (a + 1) + ', l’unité est partagée en 10 : un intervalle vaut un <b>dixième</b> (0,1).' });
      faux.push({ v: Q(a).add(fq(k + 1, 10)), why: 'Compte les intervalles depuis ' + a + ', pas les traits : ' + P + ' est à ' + k + ' intervalle' + (k > 1 ? 's' : '') + ' de ' + a + '.' });
      if (k > 1) faux.push({ v: Q(a).add(fq(k - 1, 10)), why: 'Il manque un intervalle : compte-les un par un depuis ' + a + '.' });
      faux.push({ v: Q(a + 1).add(fq(k, 10)), why: P + ' est entre ' + a + ' et ' + (a + 1) + ' : sa partie entière est ' + a + '.' });
    } else {
      var mm = ri(1, 99); a = fq(mm, 10); u = fq(1, 10); n = 10; k = ri(1, 9);
      t = a.add(fq(k, 100)); labels = [a, a.add(fq(1, 10))]; vue = [a.val() - 0.025, a.val() + 0.125];
      faux.push({ v: a.add(fq(k, 10)), why: 'Entre ' + dH(a) + ' et ' + dH(labels[1]) + ', il y a un dixième, partagé en 10 : un intervalle vaut un <b>centième</b> (0,01).' });
      faux.push({ v: a.add(fq(k + 1, 100)), why: 'Compte les intervalles depuis ' + dH(a) + ', pas les traits.' });
      if (k > 1) faux.push({ v: a.add(fq(k - 1, 100)), why: 'Il manque un intervalle : compte-les un par un depuis ' + dH(a) + '.' });
    }
    var bon = { h: P + '(' + dH(t) + ')', ok: true, k: t.toString() };
    var fx = faux.filter(function (f) { return f.v.n >= 0 && !f.v.eq(t); }).map(function (f) { return { h: P + '(' + dH(f.v) + ')', ok: false, why: f.why, k: f.v.toString() }; });
    return { kind: 'lire', verif: { type: 'lire' }, pt: P,
      consigne: 'Quelle est l’abscisse du point <b>' + P + '</b>&#8239;?' + m(''),
      ligne: { mode: 'part', demi: true, u: u, n: n, labels: labels, vue: vue, zoom: false }, cible: t,
      chips: chipsDe(bon, melange(fx).slice(0, 3)), aide: AIDE_DEMI };
  }

  function n1Placer() {
    var typ = pick([1, 1, 2, 2, 3, 4]), t;
    if (typ === 1) t = D(ri(0, 19) + ',' + ri(1, 9));
    else if (typ === 2) { var e = ri(0, 9), c = ri(0, 9), dd = ri(1, 9); t = D(e + ',' + c + dd); }
    else if (typ === 3) t = hasard() < 0.5 ? D('0,0' + ri(1, 9)) : D('0,' + ri(1, 9));
    else t = D(ri(1, 9) + ',' + ri(1, 9) + ri(1, 9));
    var P = lettre(), vmax = t.val() > 10 ? 21 : 10.5;
    return { kind: 'placer', verif: { type: 'valeur' }, pt: P,
      consigne: 'Place le point <b>' + P + '</b> d’abscisse ' + m(dH(t)) + ' sur la demi-droite graduée.',
      ligne: { mode: 'dec', demi: true, vue: [-0.3, vmax] }, cible: t, diag: diagDec(t, P),
      aide: AIDE_DEMI + ' Zoome pour voir apparaître les dixièmes, puis les centièmes.' };
  }

  function n1Comparer() {
    if (hasard() < 0.3) return n1Ranger();
    var typ = ri(1, 5), e = ri(1, 25), x, y, xs, ys;
    if (typ === 1) { var d1 = ri(1, 9); x = D(e + ',' + d1); y = D(e + ',' + (d1 - 1) + ri(1, 9)); }
    else if (typ === 2) { var a = ri(0, 7); x = D(e + ',' + a + ri(0, 9) + ri(1, 9)); y = D(e + ',' + (a + 1) + ri(1, 9)); }
    else if (typ === 3) { var b = ri(1, 8), c = ri(3, 9); x = D(e + ',' + b + c); y = D(e + ',' + b + (c - ri(1, c - 1)) + ri(1, 9)); }
    else if (typ === 4) { var f = ri(1, 9); x = D(e + ',' + f); xs = dH(x); ys = xs + '0'; y = x; }
    else { x = D((e) + ',' + ri(1, 9) + ri(1, 9)); y = D((e + 1) + ',' + ri(1, 9)); }
    if (hasard() < 0.5 && typ !== 4) { var z = x; x = y; y = z; }
    xs = xs || dH(x); ys = ys || dH(y);
    var lg = Math.max((xs.split(',')[1] || '').length, (ys.split(',')[1] || '').length);
    function pad(s) { var p = s.split(','); var f2 = p[1] || ''; while (f2.length < lg) f2 += '0'; return p[0] + ',' + f2; }
    var why = 'Compare les chiffres de même rang en partant de la gauche. Avec des zéros à droite : ' + pad(xs) + ' et ' + pad(ys) +
      ', donc ' + xs + ' ' + signeT(x, y) + ' ' + ys + '.';
    return { kind: 'comparer', verif: { type: 'comparer' },
      consigne: 'Compare ces deux nombres.' + '<span class="lg-comp">' + m(xs + ' <span class="lg-trou">?</span> ' + ys) + '</span>',
      chips: chipsComp(x, y, why), apres: { points: [{ v: x, lab: xs }, { v: y, lab: ys }], ligne: { mode: 'dec', demi: true, vue: vueAutour([x.val(), y.val()], 0.6) } },
      aide: 'Pour comparer deux nombres décimaux, je compare les chiffres de même rang, en partant de la gauche ; je peux ajouter des zéros à droite pour que les parties décimales aient le même nombre de chiffres.' };
  }
  function n1Ranger() {
    var e = ri(1, 9), vals = [], s = {};
    while (vals.length < 4) {
      var f = pick([String(ri(1, 9)), '0' + ri(1, 9), String(ri(1, 9)) + ri(1, 9), '0' + ri(0, 9) + ri(1, 9)]);
      var q = D(e + ',' + f); if (!s[q.toString()]) { s[q.toString()] = 1; vals.push(q); }
    }
    var cr = hasard() < 0.5, ordre = vals.slice().sort(function (a, b) { return cr ? a.cmp(b) : b.cmp(a); });
    var sep = cr ? ' &lt; ' : ' &gt; ', sepK = cr ? '<' : '>';
    function ch(t) { return t.map(dH).join(sep); }
    var parLongueur = vals.slice().sort(function (a, b) {          // piège : partie décimale lue comme un entier
      var fa = +dH(a).split(',')[1], fb = +dH(b).split(',')[1]; return cr ? fa - fb : fb - fa; });
    var unEchange = ordre.slice(); var i = ri(0, 2); var z = unEchange[i]; unEchange[i] = unEchange[i + 1]; unEchange[i + 1] = z;
    var why = 'Compare chiffre par chiffre : ' + vals.map(dH).join(' ; ') + ' ont la même partie entière, regarde d’abord les dixièmes, puis les centièmes. Le bon rangement : ' + ch(ordre) + '.';
    var bon = { h: ch(ordre), ok: true, k: ordre.join(sepK) };
    var fx = [parLongueur, unEchange, ordre.slice().reverse()].map(function (t) { return { h: ch(t), ok: false, why: why, k: t.join(sepK) }; });
    return { kind: 'choix', verif: { type: 'ranger', ordre: cr ? 'croissant' : 'décroissant' },
      consigne: 'Range dans l’ordre <b>' + (cr ? 'croissant' : 'décroissant') + '</b>&#8239;: ' + m(vals.map(dH).join(' ; ')),
      chips: chipsDe(bon, fx, 3), apres: { points: vals.map(function (v) { return { v: v, lab: dH(v) }; }), ligne: { mode: 'dec', demi: true, vue: vueAutour(vals.map(function (v) { return v.val(); }), 0.3) } },
      aide: 'Ranger dans l’ordre croissant, c’est ranger du plus petit au plus grand (on sépare par &lt;) ; dans l’ordre décroissant, du plus grand au plus petit (on sépare par &gt;).' };
  }

  function n1Encadrer() {
    if (hasard() < 0.4) return n1Intercaler();
    var w = hasard() < 0.5 ? Q(1) : fq(1, 10), e = ri(0, 18), v;
    if (w.eq(1)) v = D(e + ',' + pick([String(ri(1, 9)), String(ri(1, 9)) + ri(1, 9), '0' + ri(1, 9)]));
    else v = D(e + ',' + ri(0, 9) + pick([String(ri(1, 9)), ri(0, 9) + '' + ri(1, 9)]));
    var bas = v.floorTo(w), haut = bas.add(w), nom = w.eq(1) ? 'deux nombres entiers consécutifs' : 'deux dixièmes consécutifs';
    var vue = w.eq(1) ? [-0.3, 21] : [Math.max(-0.3, e - 2), e + 3];
    return { kind: 'encadrer', verif: { type: 'encadrer', w: fmtD(w) }, w: w,
      consigne: 'Encadre ' + m(dH(v)) + ' entre ' + nom + '&#8239;: glisse la nacelle de Nomi.',
      ligne: { mode: 'dec', demi: true, vue: vue }, cible: v,
      diag: function (x) {
        return dH(v) + ' est entre ' + dH(bas) + ' et ' + dH(haut) + ' : ' + dH(bas) + ' &lt; ' + dH(v) + ' &lt; ' + dH(haut) + '. Ta nacelle allait de ' + dH(x) + ' à ' + dH(x.add(w)) + '.';
      },
      aide: 'Encadrer un nombre, c’est trouver deux nombres : l’un inférieur et l’autre supérieur au nombre donné. Par exemple 2 &lt; 2,2 &lt; 3.' };
  }
  function n1Intercaler() {
    var e = ri(0, 15), a, b;
    if (hasard() < 0.5) { var d = ri(0, 6); a = D(e + ',' + d); b = a.add(fq(ri(2, 3), 10)); }
    else { var d2 = ri(0, 8); a = D(e + ',' + d2); b = a.add(fq(1, 10)); }
    return { kind: 'placer', verif: { type: 'entre' }, a: a, b: b, pt: 'C',
      consigne: 'Intercale un nombre ' + m('entre ' + dH(a) + ' et ' + dH(b)) + '&#8239;: place le point <b>C</b> strictement entre les deux.',
      ligne: { mode: 'dec', demi: true, vue: [Math.max(-0.3, e - 3), e + 4] }, cible: a.add(b).div(2),
      diag: function (x, c) {
        if (x.cmp(a) <= 0) return dH(x) + ' n’est pas plus grand que ' + dH(a) + '. Cherche un nombre plus grand que ' + dH(a) + ' et plus petit que ' + dH(b) + (b.sub(a).eq(fq(1, 10)) ? ' : zoome pour voir les centièmes (par exemple ' + dH(a.add(fq(5, 100))) + ').' : '.');
        return dH(x) + ' n’est pas plus petit que ' + dH(b) + '. Cherche un nombre compris entre ' + dH(a) + ' et ' + dH(b) + (b.sub(a).eq(fq(1, 10)) ? ' : zoome pour voir les centièmes.' : '.');
      },
      aide: 'Intercaler un nombre entre deux nombres, c’est trouver un nombre compris entre ces deux nombres. Entre 4,5 et 4,6, il y a par exemple 4,55 : pense aux centièmes.' };
  }

  function n1Arrondir() {
    var p = pick([Q(1), fq(1, 10), fq(1, 10), fq(1, 100)]), v, ecrit, t;
    var nonDec = hasard() < 0.25;
    if (nonDec) {
      v = pick([fq(1, 3), fq(2, 3), fq(4, 3), fq(5, 3), fq(7, 3)]); if (p.eq(1)) p = fq(1, 10);
      ecrit = frH(v.n, v.d);
    } else {
      do {
        var e = ri(0, 19);
        v = D(e + ',' + ri(0, 9) + ri(0, 9) + ri(1, 9));
      } while (v.div(p).estEntier() || v.sub(v.floorTo(p)).mul(2).eq(p));
      ecrit = dH(v);
    }
    t = v.roundTo(p);
    var bas = v.floorTo(p), haut = bas.add(p), mil = bas.add(haut).div(2);
    var nomP = p.eq(1) ? 'à l’unité' : p.eq(fq(1, 10)) ? 'au dixième' : 'au centième';
    var vue = [v.val() - 3 * p.val(), v.val() + 3 * p.val()];
    return { kind: 'arrondir', verif: { type: 'arrondir', p: fmtD(p) }, p: p, fantome: v,
      consigne: 'Arrondis ' + m(ecrit) + ' <b>' + nomP + '</b>&#8239;: amène Nomi sur la graduation la plus proche.',
      ligne: { mode: 'dec', demi: true, vue: vue }, cible: t,
      diag: function (x) {
        var s = (nonDec ? ecrit + ' = ' + dH(v.floorTo(fq(1, 1000))) + '… ' : ecrit + ' ') + 'est entre ' + dH(bas) + ' et ' + dH(haut) + ' ; le milieu est ' + dH(mil) + '. ';
        s += ecrit + ' est ' + (v.cmp(mil) < 0 ? 'avant' : 'après') + ' le milieu : il est plus proche de ' + dH(t) + '. Donc ' + ecrit + ' ≈ ' + dH(t) + '.';
        return s;
      },
      aide: 'Donner un arrondi d’un nombre, c’est écrire, avec la précision demandée, le nombre le plus proche. Je regarde entre quelles graduations il se trouve et s’il est avant ou après le milieu. Exemple : 4,647 ≈ 4,6.' };
  }

  /* ======================= 6e N2 — Fractions ======================= */
  var AIDE_FRAC = 'Pour placer a/b sur une demi-droite graduée, je partage l’unité en b parts égales, puis je compte a parts à partir de 0.';
  function fracChip(q, P, mixte) { var h = mixte && q.val() > 1 && !q.estEntier() ? L.mixteH(q) : frH(q.n, q.d); return P ? P + '(' + h + ')' : h; }
  function fracBrute(a, b) { return { h: frH(a, b), q: fq(a, b) }; }

  function n2Lire() {
    var P = lettre(), n = pick([2, 3, 4, 5, 6, 8, 10]), k; do { k = ri(1, 3 * n - 1); } while (k % n === 0);
    var t = fq(k, n), mixte = k > n && hasard() < 0.3;
    var bon = { h: P + '(' + (mixte ? L.mixteH(t) : frH(k, n)) + ')', ok: true, k: t.toString() }, fx = [];
    function f(a, b, why) { if (b > 1 && a > 0) { var q = fq(a, b); if (!q.eq(t)) fx.push({ h: P + '(' + frH(a, b) + ')', ok: false, why: why, k: q.toString() }); } }
    if (n > 2) f(k, n - 1, 'Tu as compté les traits entre 0 et 1 (il y en a ' + (n - 1) + ') : l’unité est partagée en <b>' + n + '</b> parts égales, une part vaut ' + frH(1, n) + '.');
    f(k + 1, n, 'Compte les <b>parts</b> (les intervalles) depuis 0, pas les traits : ' + P + ' est à ' + k + (k > 1 ? ' parts' : ' part') + ' de 0.');
    f(k - 1, n, 'Il manque une part : compte les intervalles un par un depuis 0.');
    f(n, k, 'Le dénominateur dit en combien de parts l’unité est partagée (ici ' + n + ') ; le numérateur compte les parts depuis 0 (ici ' + k + ').');
    return { kind: 'lire', verif: { type: 'lire' }, pt: P,
      consigne: 'Quelle est l’abscisse du point <b>' + P + '</b>&#8239;?' + m(''),
      ligne: { mode: 'part', demi: true, n: n, labels: 'entiers', vue: [-0.15, 3.25], zoom: false }, cible: t,
      chips: chipsDe(bon, melange(fx).slice(0, 3)), aide: AIDE_FRAC };
  }
  function n2Placer() {
    var b = pick([2, 3, 4, 5, 6, 8, 10]), a; do { a = ri(1, 3 * b + b - 1); } while (a % b === 0 || a / b > 3.9);
    var t = fq(a, b), typ = hasard(), ecrit;
    if (typ < 0.25 && a > b) ecrit = L.mixteH(t);
    else if (typ < 0.4) ecrit = a + ' ÷ ' + b;
    else ecrit = frH(a, b);
    var P = lettre();
    return { kind: 'placer', verif: { type: 'valeur' }, pt: P,
      consigne: 'Place le point <b>' + P + '</b> d’abscisse ' + m(ecrit) + '. Choisis d’abord le partage de l’unité.',
      ligne: lignePart(true, true, [-0.2, 4.3]), cible: t, diag: diagFrac(t, ecrit),
      aide: AIDE_FRAC + ' Le quotient a ÷ b s’écrit a/b. Une fraction peut s’écrire comme un entier plus une fraction inférieure à 1 : 8/3 = 2 + 2/3.' };
  }
  function n2Encadrer() {
    if (hasard() < 0.5) return n2Egal();
    var b = pick([2, 3, 4, 5, 6, 7, 8]), grand = hasard() < 0.3, a;
    do { a = ri(b + 1, grand ? 40 * b : 12 * b); } while (a % b === 0 || a / b > (grand ? 40 : 12));
    var v = fq(a, b), e = Math.floor(v.val()), r = a - b * e;
    return { kind: 'encadrer', verif: { type: 'encadrer', w: '1' }, w: Q(1),
      consigne: 'Encadre ' + m(frH(a, b)) + ' entre <b>deux nombres entiers consécutifs</b>&#8239;: glisse la nacelle.',
      ligne: { mode: 'part', demi: true, n: 1, vue: [-0.5, grand ? 45 : 13.5] }, cible: v,
      diag: function (x) {
        return a + ' = ' + b + ' × ' + e + ' + ' + r + ', donc ' + frH(a, b) + ' = ' + e + ' + ' + frH(r, b) + ' : ' + e + ' &lt; ' + frH(a, b) + ' &lt; ' + (e + 1) + '. Ta nacelle allait de ' + qH(x) + ' à ' + qH(x.add(1)) + '.';
      },
      aide: 'Toute fraction se décompose en un entier plus une fraction inférieure à 1 : 8/3 = 2 + 2/3. Elle est alors encadrée par deux entiers consécutifs : 2 &lt; 8/3 &lt; 3.' };
  }
  function n2Egal() {
    if (hasard() < 0.4) {
      var c = pick([[1, 4, '0,25'], [1, 2, '0,5'], [3, 4, '0,75'], [3, 2, '1,5'], [5, 2, '2,5'], [4, 2, '2'], [ri(1, 9), 10, null], [ri(11, 99), 100, null]]);
      var t = fq(c[0], c[1]), bonT = c[2] || dH(t);
      var fx = [{ h: c[0] + ',' + c[1], why: 'La barre de fraction n’est pas une virgule : ' + frH(c[0], c[1]) + ' = ' + c[0] + ' ÷ ' + c[1] + ' = ' + bonT + '.' },
        { h: dH(fq(c[0], c[1]).mul(10)), why: frH(c[0], c[1]) + ' = ' + c[0] + ' ÷ ' + c[1] + ' = ' + bonT + '.' },
        { h: dH(fq(c[1], 1).div(Math.max(c[0], 1)).floorTo(fq(1, 100))), why: 'Attention au sens : ' + frH(c[0], c[1]) + ' = ' + c[0] + ' ÷ ' + c[1] + ', pas ' + c[1] + ' ÷ ' + c[0] + '.' }];
      var chips = [{ h: bonT, ok: true, k: t.toString() }];
      fx.forEach(function (f) { var q = dec(f.h); if (!q.eq(t)) chips.push({ h: f.h, ok: false, why: f.why, k: q.toString() }); });
      return { kind: 'choix', verif: { type: 'egal' },
        consigne: 'Quelle est l’écriture décimale de ' + m(frH(c[0], c[1])) + '&#8239;?',
        chips: chipsDe(chips[0], chips.slice(1)), apres: { points: [{ v: t, lab: frH(c[0], c[1]) + ' = ' + bonT }], ligne: { mode: 'part', demi: true, n: c[1] <= 10 ? c[1] : 10, vue: vueAutour([t.val()], 2) } },
        aide: 'À connaître : 1/4 = 0,25 ; 1/2 = 0,5 ; 3/4 = 0,75 ; 3/2 = 1,5. Une fraction est le quotient de son numérateur par son dénominateur.' };
    }
    var b = pick([2, 3, 4, 5, 6]), a; do { a = ri(1, 2 * b); } while (L.pgcd(a, b) !== 1);
    var k = ri(2, 5), t2 = fq(a, b), haut = hasard() < 0.5;
    var bonH = frH(a * k, b * k);
    var faux = [{ q: fq(a, b * k), h: frH(a, b * k), why: 'Tu as multiplié seulement le dénominateur. Il faut multiplier le numérateur <b>et</b> le dénominateur par le même nombre.' },
      { q: fq(a + k, b + k), h: frH(a + k, b + k), why: 'Ajouter le même nombre en haut et en bas change la fraction. On <b>multiplie</b> (ou on divise) les deux par le même nombre.' },
      { q: fq(a * k, b), h: frH(a * k, b), why: 'Tu as multiplié seulement le numérateur : la fraction devient ' + k + ' fois plus grande.' },
      { q: fq(b * k, a * k), h: frH(b * k, a * k), why: 'Numérateur et dénominateur sont inversés.' }];
    var bon = { h: bonH, ok: true, k: 'b' };
    var fx2 = faux.filter(function (f) { return !f.q.eq(t2); }).map(function (f) { return { h: f.h, ok: false, why: f.why, k: f.q.toString() + 'x' }; });
    return { kind: 'choix', verif: { type: 'egal' },
      consigne: 'Quelle fraction est égale à ' + m(frH(a, b)) + '&#8239;?',
      chips: chipsDe(bon, melange(fx2).slice(0, 3)), apres: { points: [{ v: t2, lab: frH(a, b) + ' = ' + bonH }], ligne: { mode: 'part', demi: true, n: b * k, vue: vueAutour([t2.val()], 1.5) } },
      aide: 'La valeur d’un quotient ne change pas quand on multiplie ou divise son numérateur et son dénominateur par un même nombre non nul : 2/3 = 14/21.' };
  }
  function n2Calc() {
    if (hasard() < 0.5) {
      var typ = ri(1, 4), x, y, why;
      if (typ === 1) { var b = ri(3, 12), a1 = ri(1, 2 * b), a2; do { a2 = ri(1, 2 * b); } while (a2 === a1); x = fq(a1, b); y = fq(a2, b); why = 'Même dénominateur : les fractions sont rangées dans l’ordre de leurs numérateurs.'; x._h = frH(a1, b); y._h = frH(a2, b); }
      else if (typ === 2) { var nn = ri(2, 20), d1 = ri(2, 21), d2; do { d2 = ri(2, 21); } while (d2 === d1); x = fq(nn, d1); y = fq(nn, d2); x._h = frH(nn, d1); y._h = frH(nn, d2); why = 'Même numérateur : les fractions sont rangées dans l’ordre <b>inverse</b> de leurs dénominateurs (une part est plus grande quand on partage en moins de parts).'; }
      else if (typ === 3) { var bb = ri(2, 9), dd = bb * pick([2, 3]), aa = ri(1, 2 * bb), cc; do { cc = ri(1, 2 * dd); } while (L.pgcd(cc, dd) === dd); x = fq(aa, bb); y = fq(cc, dd); x._h = frH(aa, bb); y._h = frH(cc, dd); why = 'Écris les deux fractions avec le même dénominateur ' + dd + ' : ' + frH(aa, bb) + ' = ' + frH(aa * dd / bb, dd) + ', puis compare les numérateurs.'; }
      else { var p1 = ri(2, 9), q1v = ri(p1 + 1, p1 + 9), p2 = ri(3, 9), q2 = ri(2, p2 - 1); x = fq(p1, q1v); y = fq(p2, q2); x._h = frH(p1, q1v); y._h = frH(p2, q2); why = 'Compare à 1 : ' + frH(p1, q1v) + ' &lt; 1 (numérateur plus petit que le dénominateur) et ' + frH(p2, q2) + ' &gt; 1.'; }
      if (hasard() < 0.5) { var z = x; x = y; y = z; }
      var c = x.cmp(y);
      return { kind: 'comparer', verif: { type: 'comparer' },
        consigne: 'Compare ces deux fractions.' + '<span class="lg-comp">' + m(x._h + ' <span class="lg-trou">?</span> ' + y._h) + '</span>',
        chips: chipsComp(x, y, why + ' Donc ' + x._h + ' ' + (c < 0 ? '&lt;' : c > 0 ? '&gt;' : '=') + ' ' + y._h + '.'),
        apres: { points: [{ v: x, lab: x._h }, { v: y, lab: y._h }], ligne: { mode: 'part', demi: true, n: L.ppcm(x.d, y.d) <= 40 ? L.ppcm(x.d, y.d) : 1, vue: vueAutour([x.val(), y.val()], 0.6) } },
        aide: 'Même dénominateur : on compare les numérateurs. Même numérateur : ordre inverse des dénominateurs. Sinon, on écrit les fractions avec le même dénominateur.' };
    }
    var t, ecrit, typ2 = ri(1, 5), b2 = pick([3, 4, 5, 6, 7, 8, 9, 10]), A, B, piege = null;
    if (typ2 === 1) { A = ri(1, 2 * b2); B = ri(1, 2 * b2); t = fq(A + B, b2); ecrit = frH(A, b2) + ' + ' + frH(B, b2); piege = fq(A + B, 2 * b2); }
    else if (typ2 === 2) { A = ri(2, 3 * b2); B = ri(1, A - 1); t = fq(A - B, b2); ecrit = frH(A, b2) + ' − ' + frH(B, b2); }
    else if (typ2 === 3) { var bs = pick([2, 3, 4, 5]), k = pick([2, 3]), d = bs * k; A = ri(1, 2 * bs); B = ri(1, 2 * d); t = fq(A, bs).add(fq(B, d)); ecrit = frH(A, bs) + ' + ' + frH(B, d); piege = fq(A + B, bs + d); }
    else if (typ2 === 4) { A = ri(1, b2 - 1); t = Q(1).sub(fq(A, b2)); ecrit = '1 − ' + frH(A, b2); }
    else { var e = ri(1, 3); A = ri(1, b2 - 1); t = Q(e).add(fq(A, b2)); ecrit = e + ' + ' + frH(A, b2); }
    if (t.val() > 4 || t.n <= 0) return n2Calc();
    var dg = diagFrac(t, ecrit);
    return { kind: 'placer', verif: { type: 'valeur' }, pt: 'S',
      consigne: 'Calcule ' + m(ecrit) + ' et place le résultat sur la demi-droite.',
      ligne: lignePart(true, true, [-0.2, 4.3]), cible: t,
      diag: function (x, c) { if (piege && x.eq(piege)) return 'On n’additionne <b>jamais</b> les dénominateurs ! On écrit les fractions avec le même dénominateur, on additionne les numérateurs et on garde le dénominateur : ' + ecrit + ' = ' + qH(t) + '.'; return dg(x, c); },
      aide: 'Même dénominateur : on additionne (ou on soustrait) les numérateurs et on garde le dénominateur : 3/7 + 5/7 = 8/7. Sinon, on écrit d’abord les fractions avec le même dénominateur.' };
  }

  /* ======================= 5e A1 — Opérations (machine à priorités) ======================= */
  var AIDE_PRIO = 'Dans une expression, on effectue d’abord les calculs entre parenthèses (ou crochets) les plus intérieurs, puis les multiplications et les divisions de gauche à droite, enfin les additions et les soustractions de gauche à droite.';
  function machineDec(expr, aide) {
    var t = calc(expr), vmax = Math.max(10, Math.ceil(t.val() * 1.6 / 10) * 10);
    return { kind: 'machine', verif: { type: 'valeur', machine: 1 }, expr: expr, cible: t, pt: 'R', dec: true,
      consigne: 'Touche les opérations dans le bon ordre, puis place le résultat.',
      ligne: { mode: 'dec', demi: true, vue: [-0.3, vmax] }, diag: diagDec(t, 'R'), aide: aide || AIDE_PRIO };
  }
  function a1Machine() {
    var e, T = ri(1, 10), a = ri(2, 20), b = ri(2, 9), c = ri(2, 9), d = ri(2, 9);
    switch (T) {
      case 1: e = O('+', a, O('×', b, c)); break;
      case 2: e = O('+', O('×', b, c), a); break;
      case 3: e = O('×', O('+', a, b), c); break;
      case 4: e = O('−', b * c + ri(1, 20), O('×', b, c)); break;
      case 5: e = O('+', a, O('÷', b * c, c)); break;
      case 6: e = O('+', O('−', a + b, b + ri(0, 5)), c); break;
      case 7: e = O('−', O('×', b + 3, c + 2), O('×', b, c)); break;
      case 8: { var som = c * ri(2, 9), a8 = ri(1, som - 1); e = O('÷', O('+', a8, som - a8), c); break; }
      case 9: e = O('×', O('÷', b * c, b), d); break;
      default: e = O('−', a + b + c + ri(0, 9), O('+', b, c));
    }
    if (!tousPositifs(e) || !calc(e).estEntier()) return a1Machine();
    return machineDec(e);
  }
  function a1Expert() {
    if (hasard() < 0.35) return a1Nommer();
    var e, T = ri(1, 6);
    if (T === 1) { var bb = pick(['0,25', '0,5', '1,5', '2,5']), cc = pick([2, 4]), dd = ri(1, 5), pr = D(bb).mul(cc).add(dd), aa = Math.ceil(pr.val()) + ri(1, 6); e = O('×', O('−', aa, O('+', O('×', D(bb), cc), dd), '['), ri(2, 9)); if (e.a.par) e.a.par = '['; }
    else if (T === 2) { var x = ri(12, 30), y = ri(2, 8), z = ri(1, 5); e = O('+', O('−', x, O('+', y, z)), ri(2, 9)); }
    else if (T === 3) { var cdiv = pick([2, 4, 5, 10]), qv = fq(ri(11, 49), 10), bq = fq(ri(1, 29), 10), aq = bq.add(qv.mul(cdiv)); e = O('÷', O('−', aq, bq), cdiv); }
    else if (T === 4) { var u = fq(ri(11, 39), 10), w = Q(Math.ceil(u.val()) + ri(u.estEntier() ? 1 : 0, 2)).sub(u); e = O('×', pick([D('2,5'), D('1,5'), Q(3), Q(4)]), O('+', u, w)); }
    else if (T === 5) { e = O('+', fq(ri(11, 49), 10), O('×', fq(ri(2, 9), 10), ri(2, 9))); }
    else { var a5 = ri(2, 9), b5 = ri(2, 9), c5 = ri(2, 6); e = O('−', O('×', O('+', a5, b5), c5), ri(1, (a5 + b5) * c5 - 1)); }
    if (!tousPositifs(e)) return a1Expert();
    var t = calc(e); if (t.d > 100) return a1Expert();
    return machineDec(e);
  }
  function a1Nommer() {
    var T = ri(1, 6), a = D(ri(2, 15) + ',' + ri(1, 9)), b = D(ri(1, 9) + ',' + ri(1, 9)), c = ri(2, 9), e, rep;
    if (T === 1) { e = O('+', a, O('×', b, c)); rep = 'une somme'; }
    else if (T === 2) { e = O('×', O('−', a.add(b), b), c); rep = 'un produit'; }
    else if (T === 3) { e = O('−', a.add(Q(c).mul(b)), O('×', b, c)); rep = 'une différence'; }
    else if (T === 4) { e = O('÷', O('+', a, b), c); rep = 'un quotient'; }
    else if (T === 5) { e = O('+', O('×', c, a), b); rep = 'une somme'; }
    else { e = O('×', c, O('+', a, b)); rep = 'un produit'; }
    var nomOp = { 'une somme': 'une addition', 'une différence': 'une soustraction', 'un produit': 'une multiplication', 'un quotient': 'une division' };
    var tous = ['une somme', 'une différence', 'un produit', 'un quotient'];
    var why = 'On cherche la <b>dernière</b> opération effectuée en respectant les priorités. Ici, c’est ' + nomOp[rep] + ' : l’expression est ' + rep + '.';
    return { kind: 'choix', verif: { type: 'nommer' }, expr: e,
      consigne: 'Cette expression est-elle une somme, une différence, un produit ou un quotient&#8239;?' + '<span class="lg-comp">' + m(L.exprH(e, true)) + '</span>',
      chips: tous.map(function (t) { return { h: t, ok: t === rep, why: t === rep ? '' : why, k: t }; }),
      aide: 'Une expression est une somme si la dernière opération effectuée est une addition ; un produit si c’est une multiplication. Les priorités disent quelle opération est la dernière.' };
  }

  /* ======================= 5e A3 — Fractions ======================= */
  function a3Lire() {
    var P = lettre(), n = pick([2, 3, 4, 10]), k; do { k = ri(1, 3 * n - 1); } while (k % n === 0);
    var t = fq(k, n), formes = ['frac'];
    if (k > n) formes.push('mixte');
    if (n !== 3) formes.push('dec', 'pct');
    var forme = pick(formes);
    function ecr(q) {
      if (forme === 'dec' && q.estDecimal()) return dH(q);
      if (forme === 'pct' && q.mul(100).estEntier()) return nb(q.mul(100).n) + '&#8239;%';
      if (forme === 'mixte' && q.val() > 1 && !q.estEntier()) return L.mixteH(q);
      return q.estEntier() ? nb(q.n) : frH(q.n, q.d);
    }
    var bon = { h: P + '(' + (forme === 'frac' ? frH(k, n) : ecr(t)) + ')', ok: true, k: t.toString() }, fx = [];
    function f(q, why) { if (q.n > 0 && !q.eq(t) && !((forme === 'dec' || forme === 'pct') && ecr(q).indexOf('class="fr"') >= 0)) fx.push({ h: P + '(' + ecr(q) + ')', ok: false, why: why, k: q.toString() }); }
    if (n > 2) f(fq(k, n - 1), 'Tu as compté les traits entre 0 et 1 : l’unité est partagée en <b>' + n + '</b>, chaque graduation vaut ' + frH(1, n) + '.');
    f(fq(k + 1, n), 'Compte les intervalles depuis 0, pas les traits : ' + P + ' est à ' + k + (k > 1 ? ' graduations' : ' graduation') + ' de 0.');
    f(fq(k - 1, n), 'Il manque une graduation : compte-les une par une depuis 0.');
    f(fq(k, n).add(1), 'Repère d’abord entre quels entiers se trouve ' + P + '.');
    f(fq(n, k), 'Le dénominateur donne le partage de l’unité (ici ' + n + ').');
    return { kind: 'lire', verif: { type: 'lire' }, pt: P,
      consigne: 'Quelle est l’abscisse du point <b>' + P + '</b>&#8239;?' + m(''),
      ligne: { mode: 'part', demi: true, n: n, labels: 'entiers', vue: [-0.15, 3.25], zoom: false }, cible: t,
      chips: chipsDe(bon, melange(fx).slice(0, 3)),
      aide: 'Si l’unité est partagée en 4, chaque graduation vaut 1/4 : le point situé 5 graduations après 0 a pour abscisse 5/4 = 1 + 1/4 = 1,25 = 125 %.' };
  }
  function a3Comparer() {
    var typ = ri(1, 6), x, y, why;
    function fr(a, b) { var q = fq(a, b); q._h = frH(a, b); return q; }
    if (typ === 1) { var b = ri(3, 15), a1 = ri(1, 2 * b), a2; do { a2 = ri(1, 2 * b); } while (a2 === a1); x = fr(a1, b); y = fr(a2, b); why = 'Même dénominateur : la plus grande fraction est celle qui a le plus grand numérateur.'; }
    else if (typ === 2) { var nn = ri(2, 20), d1 = ri(2, 25), d2; do { d2 = ri(2, 25); } while (d2 === d1); x = fr(nn, d1); y = fr(nn, d2); why = 'Même numérateur : la plus grande fraction est celle qui a le plus petit dénominateur.'; }
    else if (typ === 3) { var p = ri(2, 9), q = ri(p + 1, p + 8), r = ri(3, 12), s = ri(2, r - 1); x = fr(p, q); y = fr(r, s); why = 'Compare à 1 : ' + x._h + ' &lt; 1 et ' + y._h + ' &gt; 1.'; }
    else if (typ === 4) { var d = pick([5, 7, 9, 11]), lo = ri(1, (d - 1) / 2), dd = pick([6, 8, 10, 12]), hi = ri(dd / 2 + 1, dd - 1); x = fr(lo, d); y = fr(hi, dd); why = 'Compare à 1/2 : la moitié de ' + d + ' est ' + dH(fq(d, 2)) + ', donc ' + x._h + ' &lt; 1/2 ; la moitié de ' + dd + ' est ' + dd / 2 + ', donc ' + y._h + ' &gt; 1/2.'; }
    else if (typ === 5) { var dA = pick([4, 6, 8, 9, 10, 12, 15, 18]), dB; do { dB = pick([4, 6, 8, 9, 10, 12, 15, 18]); } while (dB === dA || L.ppcm(dA, dB) > 60); var nA = ri(1, 2 * dA), nB; do { nB = ri(1, 2 * dB); } while (fq(nA, dA).eq(fq(nB, dB))); x = fr(nA, dA); y = fr(nB, dB); var mc = L.ppcm(dA, dB); why = mc + ' est un multiple commun de ' + dA + ' et ' + dB + ' : ' + x._h + ' = ' + frH(nA * mc / dA, mc) + ' et ' + y._h + ' = ' + frH(nB * mc / dB, mc) + '. On compare les numérateurs.'; }
    else { var a0 = ri(1, 6), b0 = ri(a0 + 1, 9), k0 = ri(2, 5); x = fr(a0, b0); y = fr(a0 * k0, b0 * k0); why = frH(a0 * k0, b0 * k0) + ' = ' + frH(a0 + ' × ' + k0, b0 + ' × ' + k0, { comp: true }) + ' : les deux fractions sont égales.'; }
    if (hasard() < 0.5) { var z = x; x = y; y = z; }
    var c = x.cmp(y), sg = c < 0 ? '&lt;' : c > 0 ? '&gt;' : '=';
    var mc2 = L.ppcm(x.d, y.d);
    return { kind: 'comparer', verif: { type: 'comparer' },
      consigne: 'Compare ces deux fractions.' + '<span class="lg-comp">' + m(x._h + ' <span class="lg-trou">?</span> ' + y._h) + '</span>',
      chips: chipsComp(x, y, why + ' Donc ' + x._h + ' ' + sg + ' ' + y._h + '.'),
      apres: { points: [{ v: x, lab: x._h }, { v: y, lab: y._h }], ligne: { mode: 'part', demi: true, n: mc2 <= 40 ? mc2 : 1, vue: vueAutour([x.val(), y.val()], 0.6) } },
      aide: 'Même dénominateur : on compare les numérateurs. Même numérateur : la plus grande fraction a le plus petit dénominateur. On peut comparer à 1 ou à 1/2, ou écrire les fractions avec un dénominateur commun.' };
  }
  function a3Calc() {
    var t, ecrit, piege = null, typ = ri(1, 5);
    if (typ <= 2) {
      var b, d; do { b = ri(2, 10); d = ri(2, 10); } while (b === d || L.ppcm(b, d) > 24);
      var a = ri(1, 2 * b), c = ri(1, 2 * d), X = fq(a, b), Y = fq(c, d);
      if (typ === 1) { t = X.add(Y); ecrit = frH(a, b) + ' + ' + frH(c, d); piege = fq(a + c, b + d); }
      else { if (X.cmp(Y) < 0) { var z = X; X = Y; Y = z; var za = a; a = c; c = za; var zb = b; b = d; d = zb; } t = X.sub(Y); ecrit = frH(a, b) + ' − ' + frH(c, d); piege = (a - c > 0 && b !== d) ? fq(a - c, Math.abs(b - d) || 1) : null; }
    } else if (typ === 3) { var e = ri(1, 3), b3 = ri(2, 9), a3 = ri(1, b3 - 1); t = Q(e).add(fq(a3, b3)); ecrit = e + ' + ' + frH(a3, b3); piege = fq(e + a3, b3); }
    else if (typ === 4) { var b4 = ri(2, 9), a4 = ri(1, b4 - 1); t = Q(1).sub(fq(a4, b4)); ecrit = '1 − ' + frH(a4, b4); }
    else { var b5 = ri(2, 6), k = pick([2, 3, 4]), a5, c5; do { a5 = ri(1, 2 * b5); } while (a5 % b5 === 0); do { c5 = ri(1, b5 * k); } while (c5 % k === 0); t = fq(a5, b5).sub(fq(c5, b5 * k)); ecrit = frH(a5, b5) + ' − ' + frH(c5, b5 * k); }
    if (t.n <= 0 || t.val() > 4 || t.d > 24) return a3Calc();
    var dg = diagFrac(t, ecrit);
    return { kind: 'placer', verif: { type: 'valeur' }, pt: 'S',
      consigne: 'Calcule ' + m(ecrit) + ' et place le résultat. Choisis le bon partage de l’unité.',
      ligne: lignePart(true, true, [-0.2, 4.3]), cible: t,
      diag: function (x, cc) {
        if (piege && x.eq(piege) && !piege.eq(t)) return 'On n’additionne (ni ne soustrait) <b>jamais</b> les dénominateurs ! On écrit les fractions avec un même dénominateur (un multiple commun), puis on calcule les numérateurs : ' + ecrit + ' = ' + qH(t) + '.';
        return dg(x, cc);
      },
      aide: 'Pour additionner ou soustraire des fractions, on les écrit avec un même dénominateur (un multiple commun), puis on additionne ou on soustrait les numérateurs et on garde le dénominateur. Un entier s’écrit aussi en fraction : 3 = 21/7.' };
  }

  /* ======================= 4e A3 et 3e A3 — Nombres rationnels ======================= */
  var AIDE_RAT = 'Un quotient de deux nombres de même signe est positif ; de signes contraires, il est négatif. L’opposé de a/b est −a/b ; l’inverse de a/b est b/a (leur produit vaut 1).';
  function rat(maxD) { var d = ri(2, maxD || 8), n; do { n = ri(1, 3 * d); } while (n % d === 0 || n / d > 3.8); return fq(n * L.signe(), d); }
  function lignePleine() { return { mode: 'part', choisir: true, demi: false, n: 1, vue: [-4.6, 4.6] }; }
  function ecritSigne(q) {               // −5/3, 5/−3, −5/−3… : une écriture fractionnaire de même valeur (ou de signe à trouver)
    var a = Math.abs(q.n), b = q.d, s = q.n < 0, f = ri(1, 3);
    if (!s) return f === 1 ? frH(a, b) : f === 2 ? frH(M + a, M + b) : M + frH(a, M + b);
    return f === 1 ? M + frH(a, b) : f === 2 ? frH(a, M + b) : frH(M + a, b);
  }
  function placerRat(t, ecrit, aide, extraDiag, verif) {
    var dg = diagFrac(t, ecrit);
    return { kind: 'placer', verif: verif || { type: 'valeur' }, pt: 'R',
      consigne: 'Place ' + m(ecrit) + ' sur la droite graduée. Choisis d’abord le partage de l’unité.',
      ligne: lignePleine(), cible: t,
      diag: function (x, c) { var s = extraDiag && extraDiag(x, c); return s || dg(x, c); }, aide: aide };
  }
  function r4Signe() {
    var t = rat(8), typ = ri(1, 3), ecrit, v;
    if (typ === 1) { ecrit = ecritSigne(t); v = t; }
    else if (typ === 2) { ecrit = 'l’opposé de ' + qH(t); v = t.neg(); }
    else { ecrit = 'l’opposé de ' + ecritSigne(t); v = t.neg(); }
    return placerRat(v, ecrit, AIDE_RAT, function (x) {
      if (x.eq(v.neg())) return typ === 1 ? 'Attention au signe : compte les signes moins. Deux signes moins se compensent ; un seul rend le nombre négatif. Ici, le nombre est ' + (v.n < 0 ? 'négatif.' : 'positif.') : 'L’opposé d’un nombre est le nombre de signe contraire, à la même distance de 0 : l’opposé de ' + qH(t) + ' est ' + qH(v) + '.';
    });
  }
  function borne(q) { return q.d <= 12 && Math.abs(q.val()) <= 4 && q.n !== 0; }
  function r4Mul() {
    var X, Y, t, ecrit, typ = ri(1, 3);
    for (var g = 0; g < 200; g++) {
      if (typ === 3) { X = fq(ri(1, 5), ri(2, 6)); Y = fq(ri(1, 6), ri(2, 8)); if (X.val() >= 1 || Y.val() >= 1) continue; }
      else if (typ === 2) { X = Q(ri(2, 6) * L.signe()); Y = rat(9); }
      else { X = fq(ri(1, 9) * L.signe(), ri(2, 9)); Y = fq(ri(1, 9) * L.signe(), ri(2, 9)); if (X.estEntier() || Y.estEntier()) continue; }
      t = X.mul(Y); if (borne(t)) break;
    }
    if (typ === 3) ecrit = 'les ' + frH(X.n, X.d) + ' de ' + frH(Y.n, Y.d);
    else ecrit = L.par(qH(X), X) + ' × ' + L.par(qH(Y), Y);
    return placerRat(t, ecrit, 'Pour multiplier deux fractions, on multiplie les numérateurs entre eux et les dénominateurs entre eux. On cherche d’abord le signe, puis on simplifie avant de calculer. Prendre une fraction d’un nombre, c’est multiplier.', function (x) {
      if (x.eq(t.neg())) return 'Attention au signe du produit : ' + (t.n < 0 ? 'un seul facteur négatif, le produit est négatif.' : 'deux facteurs de même signe, le produit est positif.');
      if (x.eq(X.add(Y))) return 'Tu as additionné. Pour multiplier : numérateurs entre eux, dénominateurs entre eux. ' + ecrit + ' = ' + qH(t) + '.';
    });
  }
  function r4Div() {
    var X, Y, t, ecrit, typ = ri(1, 3);
    for (var g = 0; g < 200; g++) {
      if (typ === 1) { X = rat(8); t = X.inv(); if (borne(t) && Math.abs(X.n) > 1) break; }
      else if (typ === 2) { X = Q(ri(2, 8) * L.signe()); t = X.inv(); break; }
      else { X = fq(ri(1, 9) * L.signe(), ri(2, 9)); Y = fq(ri(1, 9) * L.signe(), ri(2, 9)); if (X.estEntier() || Y.estEntier()) continue; t = X.div(Y); if (borne(t)) break; }
    }
    if (typ <= 2) ecrit = 'l’inverse de ' + qH(X);
    else ecrit = L.par(qH(X), X) + ' ÷ ' + L.par(qH(Y), Y);
    return placerRat(t, ecrit, 'Deux nombres sont inverses quand leur produit vaut 1 : l’inverse de a/b est b/a. Diviser par un nombre non nul revient à multiplier par son inverse : a/b ÷ c/d = a/b × d/c.', function (x) {
      if (typ <= 2 && x.eq(X.neg())) return 'Tu as placé l’<b>opposé</b> de ' + qH(X) + '. L’inverse est le nombre qui, multiplié par ' + qH(X) + ', donne 1 : c’est ' + qH(t) + ' (même signe).';
      if (typ <= 2 && x.eq(t.neg())) return 'L’inverse garde le même signe : ' + qH(X) + ' × ' + L.par(qH(t), t) + ' = 1.';
      if (typ === 3 && x.eq(t.neg())) return 'Attention au signe du quotient : ' + (t.n < 0 ? 'signes contraires, il est négatif.' : 'même signe, il est positif.');
      if (typ === 3 && x.eq(X.mul(Y))) return 'Tu as multiplié par ' + qH(Y) + '. Diviser par ' + qH(Y) + ', c’est multiplier par son inverse ' + qH(Y.inv()) + '.';
    });
  }
  function machineRat(neg) {
    var e, T = ri(1, 4);
    for (var g = 0; g < 400; g++) {
      var a = fq(ri(1, 5), ri(2, 6)), b = fq(ri(1, 5), ri(2, 6)), c = fq(ri(1, 9), ri(2, 9));
      if (neg && hasard() < 0.5) a = a.neg();
      if (T === 1) e = O('×', O('−', a, b), c);
      else if (T === 2) e = O('−', a, O('×', b, c));
      else if (T === 3) e = O('÷', O('+', a, b), c);
      else e = O('+', a, O('×', b, ri(2, 5)));
      var t = calc(e);
      if (borne(t) && denMax(e) <= 36 && !a.estEntier() && !b.estEntier() && !c.estEntier()) break;
    }
    return { kind: 'machine', verif: { type: 'valeur', machine: 1 }, expr: e, cible: calc(e), pt: 'R',
      consigne: 'Touche les opérations dans le bon ordre, puis place le résultat.',
      ligne: lignePleine(), diag: diagFrac(calc(e), 'le résultat'),
      aide: 'Les priorités opératoires sont les mêmes qu’avec les nombres décimaux : parenthèses, puis multiplications et divisions, enfin additions et soustractions.' };
  }
  function r4Prio() { return machineRat(false); }

  function r3Irred() {
    var s, r, k, t;
    do { s = ri(2, 12); r = ri(1, 3 * s); } while (L.pgcd(r, s) !== 1 || r / s > 3.8);
    if (hasard() < 0.3) r = -r;
    t = fq(r, s); k = pick([2, 3, 4, 5, 6, 7, 9]);
    var N = r * k, Dn = s * k, ecrit, typ = ri(1, 3);
    function decoupe(x) {             // x = u × v avec u, v > 1 si possible
      var ax = Math.abs(x), dv = []; for (var i = 2; i < ax; i++) if (ax % i === 0) dv.push(i);
      if (!dv.length) return null; var u = pick(dv); return [u, ax / u];
    }
    if (typ === 1) {
      if (N < 0 && hasard() < 0.5) ecrit = frH(Math.abs(N), M + Dn); else ecrit = frH(nb(N), Dn);
    } else {
      var dn = decoupe(N), dd = decoupe(Dn);
      if (!dn || !dd) ecrit = frH(nb(N), Dn);
      else ecrit = (N < 0 ? M : '') + frH(dn[0] + ' × ' + dn[1], dd[0] + ' × ' + dd[1], { comp: true });
    }
    return { kind: 'placer', verif: { type: 'irred' }, pt: 'R',
      consigne: 'Place ' + m(ecrit) + ' en partageant l’unité <b>le moins possible</b>&#8239;: rends d’abord la fraction irréductible.',
      ligne: lignePleine(), cible: t, irred: true,
      diag: function (x, c) {
        if (x.eq(t) && c.n !== s) return 'Le point est bien placé, mais ton partage en ' + c.n + ' n’est pas le plus petit : la fraction irréductible est ' + qH(t) + ' (on a divisé en haut et en bas par ' + k + '). Partage l’unité en ' + s + '.';
        return diagFrac(t, ecrit)(x, c);
      },
      aide: 'Une fraction est irréductible quand son numérateur et son dénominateur n’ont pas d’autre diviseur commun que 1. On écrit numérateur et dénominateur en produits de facteurs, puis on supprime les facteurs communs.' };
  }
  function r3Ops() {
    var X, Y, t, op, typ = ri(1, 5);
    if (typ === 5) {
      do { X = rat(8); } while (Math.abs(X.n) === 1 && hasard() < 0.7);
      var inv = X.inv(); if (!borne(inv)) return r3Ops();
      return placerRat(inv, 'l’inverse de ' + qH(X), AIDE_RAT, function (x) { if (x.eq(X.neg())) return 'Tu as placé l’opposé. L’inverse de ' + qH(X) + ' est ' + qH(inv) + ' : leur produit vaut 1.'; });
    }
    op = ['+', '−', '×', '÷'][typ - 1];
    for (var g = 0; g < 300; g++) {
      X = fq(ri(1, 9) * L.signe(), ri(2, 9)); Y = fq(ri(1, 9) * L.signe(), ri(2, 9));
      if (X.estEntier() || Y.estEntier()) continue;
      t = op === '+' ? X.add(Y) : op === '−' ? X.sub(Y) : op === '×' ? X.mul(Y) : X.div(Y);
      if (borne(t)) break;
    }
    var ecrit = qH(X) + ' ' + op + ' ' + L.par(qH(Y), Y);
    return placerRat(t, ecrit, 'Addition, soustraction : même dénominateur (le plus petit multiple commun). Multiplication : numérateurs entre eux, dénominateurs entre eux. Division : multiplier par l’inverse. Le signe d’abord !', function (x) {
      if (x.eq(t.neg())) return 'Attention au signe : ' + ecrit + ' est ' + (t.n < 0 ? 'négatif' : 'positif') + '.';
      if ((op === '+' || op === '−') && x.eq(fq(op === '+' ? X.n + Y.n : X.n - Y.n, X.d + Y.d))) return 'On n’additionne jamais les dénominateurs : on réduit d’abord au même dénominateur.';
    });
  }
  function r3Prio() {
    if (hasard() < 0.6) return machineRat(true);
    var f1, f2, f3, t, trois = hasard() < 0.35, N = L.deuxPrenoms();
    for (var g = 0; g < 300; g++) {
      f1 = fq(1, ri(2, 8)); f2 = fq(ri(1, 3), ri(3, 10)); f3 = fq(1, ri(2, 9));
      t = Q(1).sub(f1).sub(f2); if (trois) t = t.sub(f3);
      if (t.n > 0 && t.d <= 40 && f1.d !== f2.d) break;
    }
    var txt = trois ? 'Dans une salle d’étude, ' + frH(f1.n, f1.d) + ' des élèves font des mathématiques, ' + frH(f2.n, f2.d) + ' font de l’histoire et ' + frH(f3.n, f3.d) + ' de l’allemand. Les autres dessinent. Quelle part des élèves dessine&#8239;?'
      : N[0] + ' mange ' + frH(f1.n, f1.d) + ' d’un gâteau, ' + N[1] + ' en mange ' + frH(f2.n, f2.d) + '. Quelle part du gâteau reste-t-il&#8239;?';
    var dg = diagFrac(t, 'la part restante');
    return { kind: 'placer', verif: { type: 'reste' }, pt: 'R',
      consigne: m(txt) + ' Place-la sur la droite.', ligne: { mode: 'part', choisir: true, demi: false, n: 1, vue: [-1.3, 1.3] }, cible: t,
      diag: function (x, c) {
        var ex = '1 − ' + frH(f1.n, f1.d) + ' − ' + frH(f2.n, f2.d) + (trois ? ' − ' + frH(f3.n, f3.d) : '') + ' = ' + qH(t);
        if (x.eq(Q(1).sub(t))) return 'Tu as placé la part <b>déjà prise</b>. Le reste, c’est le tout (1) moins les parts : ' + ex + '.';
        return dg(x, c) + ' (' + ex + ')';
      },
      aide: 'Le tout vaut 1. La part qui reste, c’est 1 moins la somme des parts, toutes écrites avec le même dénominateur.' };
  }

  /* ======================= catalogue ======================= */
  var N = [
    null,
    { id: 1, pack: '6e-n1', t: 'Lire une abscisse', g: n1Lire },
    { id: 2, pack: '6e-n1', t: 'Placer un décimal', g: n1Placer },
    { id: 3, pack: '6e-n1', t: 'Comparer et ranger', g: n1Comparer },
    { id: 4, pack: '6e-n1', t: 'Encadrer, intercaler', g: n1Encadrer },
    { id: 5, pack: '6e-n1', t: 'Arrondir', g: n1Arrondir },
    { id: 6, pack: '6e-n2', t: 'Lire une fraction', g: n2Lire },
    { id: 7, pack: '6e-n2', t: 'Placer une fraction', g: n2Placer },
    { id: 8, pack: '6e-n2', t: 'Encadrer, fractions égales', g: n2Encadrer },
    { id: 9, pack: '6e-n2', t: 'Comparer, additionner', g: n2Calc },
    { id: 10, pack: '5e-a1', t: 'La machine à priorités', g: a1Machine },
    { id: 11, pack: '5e-a1', t: 'Machine experte', g: a1Expert },
    { id: 12, pack: '5e-a3', t: 'Lire et écrire autrement', g: a3Lire },
    { id: 13, pack: '5e-a3', t: 'Comparer des fractions', g: a3Comparer },
    { id: 14, pack: '5e-a3', t: 'Additionner, soustraire', g: a3Calc },
    { id: 15, pack: '4e-a3', t: 'Signe et opposé', g: r4Signe },
    { id: 16, pack: '4e-a3', t: 'Multiplier', g: r4Mul },
    { id: 17, pack: '4e-a3', t: 'Inverse et division', g: r4Div },
    { id: 18, pack: '4e-a3', t: 'Priorités avec fractions', g: r4Prio },
    { id: 19, pack: '3e-a3', t: 'Fraction irréductible', g: r3Irred },
    { id: 20, pack: '3e-a3', t: 'Les quatre opérations', g: r3Ops },
    { id: 21, pack: '3e-a3', t: 'Priorités et problèmes', g: r3Prio }
  ];
  var PACKS = [
    { id: '6e-n1', classe: '6e', ch: 'N1', titre: 'Nombres entiers et décimaux', url: '/6e/n1/', ami: 'tikou', niv: [1, 2, 3, 4, 5] },
    { id: '6e-n2', classe: '6e', ch: 'N2', titre: 'Fractions', url: '/6e/n2/', ami: 'moka', niv: [6, 7, 8, 9] },
    { id: '5e-a1', classe: '5e', ch: 'A1', titre: 'Opérations', url: '/5e/a1/', ami: 'tikou', niv: [10, 11] },
    { id: '5e-a3', classe: '5e', ch: 'A3', titre: 'Fractions', url: '/5e/a3/', ami: 'moka', niv: [12, 13, 14] },
    { id: '4e-a3', classe: '4e', ch: 'A3', titre: 'Nombres rationnels', url: '/4e/a3/', ami: 'moka', niv: [15, 16, 17, 18] },
    { id: '3e-a3', classe: '3e', ch: 'A3', titre: 'Nombres rationnels', url: '/3e/a3/', ami: 'moka', niv: [19, 20, 21] }
  ];
  L.NIVEAUX = N; L.PACKS = PACKS;
}());
