/* lg-outils.js — Le Funambule (π Pi, famille F1 « La Ligne graduée ») : outils communs.
   - Q : nombres rationnels exacts (numérateur, dénominateur entiers, dénominateur > 0, fraction irréductible).
   - Écritures françaises : virgule décimale, signe moins typographique (−), fractions empilées en HTML
     avec une barre « / » invisible pour les lecteurs d'écran (le texte d'un énoncé reste lisible : « 3/4 + 1/6 »).
   - Tirages : générateur pseudo-aléatoire réglable (graine) pour les tests.
   Aucune donnée n'est envoyée : rien ici ne touche au réseau. */
(function () {
  'use strict';
  function pgcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }
  function ppcm(a, b) { return Math.abs(a * b) / pgcd(a, b); }

  function Q(n, d) {
    if (!(this instanceof Q)) return new Q(n, d);
    if (d === undefined) d = 1;
    if (d === 0) throw new Error('dénominateur nul');
    if (!Number.isInteger(n) || !Number.isInteger(d)) throw new Error('Q : entiers attendus (' + n + ', ' + d + ')');
    if (d < 0) { n = -n; d = -d; }
    var g = pgcd(n, d); this.n = n / g; this.d = d / g;
    if (this.n === 0) this.n = 0;      // pas de −0
  }
  Q.prototype.add = function (b) { b = toQ(b); return Q(this.n * b.d + b.n * this.d, this.d * b.d); };
  Q.prototype.sub = function (b) { b = toQ(b); return Q(this.n * b.d - b.n * this.d, this.d * b.d); };
  Q.prototype.mul = function (b) { b = toQ(b); return Q(this.n * b.n, this.d * b.d); };
  Q.prototype.div = function (b) { b = toQ(b); if (b.n === 0) throw new Error('division par 0'); return Q(this.n * b.d, this.d * b.n); };
  Q.prototype.neg = function () { return Q(-this.n, this.d); };
  Q.prototype.inv = function () { return Q(this.d, this.n); };
  Q.prototype.cmp = function (b) { b = toQ(b); var x = this.n * b.d - b.n * this.d; return x < 0 ? -1 : x > 0 ? 1 : 0; };
  Q.prototype.eq = function (b) { b = toQ(b); return this.n === b.n && this.d === b.d; };
  Q.prototype.val = function () { return this.n / this.d; };
  Q.prototype.estEntier = function () { return this.d === 1; };
  Q.prototype.estDecimal = function () { var d = this.d; while (d % 2 === 0) d /= 2; while (d % 5 === 0) d /= 5; return d === 1; };
  Q.prototype.floorTo = function (w) { w = toQ(w); var k = Math.floor(this.div(w).val() + 1e-9); return w.mul(k); };
  Q.prototype.roundTo = function (w) { w = toQ(w); var k = Math.round(this.div(w).val()); return w.mul(k); };
  Q.prototype.toString = function () { return this.d === 1 ? String(this.n) : this.n + '/' + this.d; };
  function toQ(x) {
    if (x instanceof Q) return x;
    if (typeof x === 'number') { if (Number.isInteger(x)) return Q(x, 1); return dec(String(x)); }
    if (typeof x === 'string') return dec(x);
    throw new Error('toQ');
  }
  function dec(s) {                       // « 3,07 » ou « 3.07 » → 307/100 (exact)
    s = String(s).replace('−', '-').replace(',', '.').trim();
    var neg = s[0] === '-'; if (neg) s = s.slice(1);
    var p = s.split('.'), ent = p[0] || '0', fr = p[1] || '';
    var q = Q(parseInt(ent + fr, 10), Math.pow(10, fr.length));
    return neg ? q.neg() : q;
  }
  function p10(k) { return k >= 0 ? Q(Math.pow(10, k), 1) : Q(1, Math.pow(10, -k)); }

  /* ---------- écritures ---------- */
  var MOINS = '−';
  function grouper(s) { return s.length > 4 ? s.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : s; }
  function fmtD(q) {                      // écriture décimale exacte (le nombre doit être décimal)
    q = toQ(q);
    if (!q.estDecimal()) throw new Error('non décimal : ' + q);
    var neg = q.n < 0, n = Math.abs(q.n), d = q.d, k = 0;
    while (Math.pow(10, k) % d !== 0) k++;
    var num = n * (Math.pow(10, k) / d), s = String(num);
    if (k > 0) { while (s.length <= k) s = '0' + s; s = grouper(s.slice(0, s.length - k)) + ',' + s.slice(s.length - k); }
    else s = grouper(s);
    return (neg ? MOINS : '') + s;
  }
  function frH(num, den, opt) {           // fraction empilée ; opt.comp : numérateur/dénominateur composés (parenthèses lues)
    var c = opt && opt.comp, o = c ? '<span class="sr">(</span>' : '', f = c ? '<span class="sr">)</span>' : '';
    return '<span class="fr"><span class="fr-n">' + o + num + f + '</span><span class="sr">/</span><span class="fr-d">' + o + den + f + '</span></span>';
  }
  function nb(x) { return x < 0 ? MOINS + Math.abs(x) : String(x); }
  function qH(q, opt) {                   // un rationnel : entier, décimal ou fraction (signe devant)
    q = toQ(q); opt = opt || {};
    if (q.d === 1) return nb(q.n);
    if (opt.dec && q.estDecimal()) return fmtD(q);
    return (q.n < 0 ? MOINS : '') + frH(Math.abs(q.n), q.d);
  }
  function qT(q, opt) {                   // version texte (sans HTML)
    q = toQ(q); opt = opt || {};
    if (q.d === 1) return nb(q.n);
    if (opt.dec && q.estDecimal()) return fmtD(q);
    return (q.n < 0 ? MOINS : '') + Math.abs(q.n) + '/' + q.d;
  }
  function par(h, q) { return toQ(q).n < 0 ? '(' + h + ')' : h; }   // parenthèses autour d'un négatif dans un calcul
  function mixteH(q) {                    // 8/3 → 2 + 2/3 (q > 1, non entier)
    q = toQ(q); var e = Math.floor(q.val()), r = q.sub(e);
    return e + ' + ' + frH(r.n, r.d);
  }
  function mixteT(q) { q = toQ(q); var e = Math.floor(q.val()), r = q.sub(e); return e + ' + ' + r.n + '/' + r.d; }

  /* ---------- hasard (graine réglable pour les tests) ---------- */
  var graine = (Date.now() ^ 0x5bd1e995) >>> 0;
  function hasard() { graine = (graine + 0x6D2B79F5) >>> 0; var t = graine; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  function semer(s) { graine = (s >>> 0) || 1; }
  function ri(a, b) { return a + Math.floor(hasard() * (b - a + 1)); }
  function pick(t) { return t[Math.floor(hasard() * t.length)]; }
  function melange(t) { t = t.slice(); for (var i = t.length - 1; i > 0; i--) { var j = Math.floor(hasard() * (i + 1)), x = t[i]; t[i] = t[j]; t[j] = x; } return t; }
  function signe() { return hasard() < 0.5 ? -1 : 1; }

  /* Prénoms universels (coord/PRENOMS-UNIVERSELS.md) : filles et garçons de tous les continents. */
  var PRENOMS = ['Amina', 'Nia', 'Zara', 'Ayana', 'Kofi', 'Malik', 'Tano', 'Idris', 'Léa', 'Sofia', 'Emma', 'Ana', 'Lucas', 'Hugo', 'Leo', 'Marco',
    'Mei', 'Yuki', 'Aiko', 'Priya', 'Arjun', 'Kenji', 'Ravi', 'Hiro', 'Luna', 'Maya', 'Isabel', 'Paloma', 'Diego', 'Mateo', 'Santiago', 'Noah',
    'Leilani', 'Yasmin', 'Nour', 'Kalani', 'Omar', 'Tane', 'Karim', 'Sami'];
  var FILLES = { Amina: 1, Nia: 1, Zara: 1, Ayana: 1, 'Léa': 1, Sofia: 1, Emma: 1, Ana: 1, Mei: 1, Yuki: 1, Aiko: 1, Priya: 1, Luna: 1, Maya: 1, Isabel: 1, Paloma: 1, Leilani: 1, Yasmin: 1, Nour: 1, Kalani: 1 };
  function deuxPrenoms() {                // une fille et un garçon, continents différents
    var f, g;
    do { f = pick(PRENOMS); } while (!FILLES[f]);
    do { g = pick(PRENOMS); } while (FILLES[g] || Math.floor(PRENOMS.indexOf(g) / 8) === Math.floor(PRENOMS.indexOf(f) / 8));
    return hasard() < 0.5 ? [f, g] : [g, f];
  }

  window.LG = window.LG || {};
  var L = window.LG;
  L.Q = Q; L.toQ = toQ; L.dec = dec; L.p10 = p10; L.pgcd = pgcd; L.ppcm = ppcm;
  L.fmtD = fmtD; L.frH = frH; L.qH = qH; L.qT = qT; L.nb = nb; L.par = par; L.mixteH = mixteH; L.mixteT = mixteT; L.MOINS = MOINS;
  L.hasard = hasard; L.semer = semer; L.ri = ri; L.pick = pick; L.melange = melange; L.signe = signe;
  L.PRENOMS = PRENOMS; L.deuxPrenoms = deuxPrenoms;
}());
