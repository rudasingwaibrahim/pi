/* tg-outils.js — Le Triangle d’or (π Pi, famille F8 « Le Triangle d’or ») : outils communs.
   - Q : nombres rationnels exacts (aucun calcul approché : 0,1 + 0,2 vaut bien 0,3).
   - Écritures françaises : virgule décimale, espace fine entre les milliers, prix à deux décimales (4,80 €),
     fractions empilées en HTML avec une barre « / » invisible pour les lecteurs d'écran.
   - Tirages : générateur pseudo-aléatoire réglable (graine) pour les tests.
   Rien ici ne touche au réseau. */
(function () {
  'use strict';
  function pgcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }
  function Q(n, d) {
    if (!(this instanceof Q)) return new Q(n, d);
    if (d === undefined) d = 1;
    if (d === 0) throw new Error('dénominateur nul');
    if (!Number.isInteger(n) || !Number.isInteger(d)) throw new Error('Q : entiers attendus (' + n + ', ' + d + ')');
    if (d < 0) { n = -n; d = -d; }
    var g = pgcd(n, d); this.n = n / g; this.d = d / g; if (this.n === 0) this.n = 0;
  }
  Q.prototype.add = function (b) { b = toQ(b); return Q(this.n * b.d + b.n * this.d, this.d * b.d); };
  Q.prototype.sub = function (b) { b = toQ(b); return Q(this.n * b.d - b.n * this.d, this.d * b.d); };
  Q.prototype.mul = function (b) { b = toQ(b); return Q(this.n * b.n, this.d * b.d); };
  Q.prototype.div = function (b) { b = toQ(b); if (b.n === 0) throw new Error('division par 0'); return Q(this.n * b.d, this.d * b.n); };
  Q.prototype.cmp = function (b) { b = toQ(b); var x = this.n * b.d - b.n * this.d; return x < 0 ? -1 : x > 0 ? 1 : 0; };
  Q.prototype.eq = function (b) { if (b === null || b === undefined) return false; b = toQ(b); return this.n === b.n && this.d === b.d; };
  Q.prototype.val = function () { return this.n / this.d; };
  Q.prototype.estEntier = function () { return this.d === 1; };
  Q.prototype.estDecimal = function () { var d = this.d; while (d % 2 === 0) d /= 2; while (d % 5 === 0) d /= 5; return d === 1; };
  Q.prototype.nbDec = function () { if (!this.estDecimal()) return 99; var k = 0; while (Math.pow(10, k) % this.d !== 0) k++; return k; };
  Q.prototype.toString = function () { return this.d === 1 ? String(this.n) : this.n + '/' + this.d; };
  function toQ(x) {
    if (x instanceof Q) return x;
    if (typeof x === 'number') { if (Number.isInteger(x)) return Q(x, 1); return dec(String(x)); }
    if (typeof x === 'string') return dec(x);
    throw new Error('toQ');
  }
  function dec(s) {                               // « 3,07 » ou « 3.07 » → 307/100 (exact) ; null si illisible
    s = String(s).replace(/[\s  ]/g, '').replace('−', '-').replace(',', '.');
    if (!/^-?(\d+\.?\d*|\.\d+)$/.test(s)) return null;
    var neg = s[0] === '-'; if (neg) s = s.slice(1);
    var p = s.split('.'), ent = p[0] || '0', fr = p[1] || '';
    var q = Q(parseInt(ent + fr, 10), Math.pow(10, fr.length));
    return neg ? Q(-q.n, q.d) : q;
  }
  /* ---------- écritures ---------- */
  function grouper(s) { return s.length > 3 ? s.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : s; }
  function fmtD(q) {                               // écriture décimale exacte
    q = toQ(q);
    if (!q.estDecimal()) throw new Error('non décimal : ' + q);
    var neg = q.n < 0, n = Math.abs(q.n), k = q.nbDec(), num = n * (Math.pow(10, k) / q.d), s = String(num);
    if (k > 0) { while (s.length <= k) s = '0' + s; s = grouper(s.slice(0, s.length - k)) + ',' + s.slice(s.length - k); }
    else s = grouper(s);
    return (neg ? '−' : '') + s;
  }
  function fmtE(q) {                               // un prix : entier, ou deux décimales (4,80)
    q = toQ(q); if (q.estEntier()) return fmtD(q);
    var s = fmtD(q); if (q.nbDec() === 1) s += '0'; return s;
  }
  function frH(num, den) { return '<span class="fr"><span class="fr-n">' + num + '</span><span class="sr">/</span><span class="fr-d">' + den + '</span></span>'; }
  function echH(E) { return frH(1, fmtD(E)); }   // échelle 1/E

  /* ---------- hasard (graine réglable pour les tests) ---------- */
  var graine = (Date.now() ^ 0x5bd1e995) >>> 0;
  function hasard() { graine = (graine + 0x6D2B79F5) >>> 0; var t = graine; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  function semer(s) { graine = (s >>> 0) || 1; }
  function ri(a, b) { return a + Math.floor(hasard() * (b - a + 1)); }
  function pick(t) { return t[Math.floor(hasard() * t.length)]; }
  function melange(t) { t = t.slice(); for (var i = t.length - 1; i > 0; i--) { var j = Math.floor(hasard() * (i + 1)), x = t[i]; t[i] = t[j]; t[j] = x; } return t; }

  /* Prénoms universels (coord/PRENOMS-UNIVERSELS.md) : filles et garçons de tous les continents. */
  var PRENOMS = ['Amina', 'Nia', 'Zara', 'Ayana', 'Kofi', 'Malik', 'Tano', 'Idris', 'Léa', 'Sofia', 'Emma', 'Ana', 'Lucas', 'Hugo', 'Leo', 'Marco',
    'Mei', 'Yuki', 'Aiko', 'Priya', 'Arjun', 'Kenji', 'Ravi', 'Hiro', 'Luna', 'Maya', 'Isabel', 'Paloma', 'Diego', 'Mateo', 'Santiago', 'Noah',
    'Leilani', 'Yasmin', 'Nour', 'Kalani', 'Omar', 'Tane', 'Karim', 'Sami'];
  var FILLES = { Amina: 1, Nia: 1, Zara: 1, Ayana: 1, 'Léa': 1, Sofia: 1, Emma: 1, Ana: 1, Mei: 1, Yuki: 1, Aiko: 1, Priya: 1, Luna: 1, Maya: 1, Isabel: 1, Paloma: 1, Leilani: 1, Yasmin: 1, Nour: 1, Kalani: 1 };
  function prenom() { return pick(PRENOMS); }
  function deuxPrenoms() {                         // une fille et un garçon, continents différents
    var f, g;
    do { f = pick(PRENOMS); } while (!FILLES[f]);
    do { g = pick(PRENOMS); } while (FILLES[g] || Math.floor(PRENOMS.indexOf(g) / 8) === Math.floor(PRENOMS.indexOf(f) / 8));
    return hasard() < 0.5 ? [f, g] : [g, f];
  }
  function estFille(p) { return !!FILLES[p]; }


  /* ---------- racines carrées et arrondis (Pythagore, trigonométrie) ---------- */
  function isqrt(n) { if (n < 0) return null; var r = Math.round(Math.sqrt(n)); while (r * r > n) r--; while ((r + 1) * (r + 1) <= n) r++; return r * r === n ? r : null; }
  function racineExacte(q) {                       // racine carrée exacte d'un rationnel, ou null
    q = toQ(q); var a = isqrt(q.n), b = isqrt(q.d); return a === null || b === null ? null : Q(a, b);
  }
  function arrondi(v, k) { var p = Math.pow(10, k); return Q(Math.round(v * p + 1e-9), p); }   // v réel → décimal à k chiffres
  function loinDuBord(v, k) { var p = Math.pow(10, k), f = v * p - Math.floor(v * p); return Math.abs(f - 0.5) > 0.03; }
  function rad(a) { return a * Math.PI / 180; }
  function deg(a) { return a * 180 / Math.PI; }
  var EXTRA = { isqrt: isqrt, racineExacte: racineExacte, arrondi: arrondi, loinDuBord: loinDuBord, rad: rad, deg: deg };

  window.TG = window.TG || {};
  var M = window.TG;
  M.Q = Q; M.toQ = toQ; M.dec = dec; M.pgcd = pgcd;
  M.fmtD = fmtD; M.fmtE = fmtE; M.frH = frH; M.echH = echH;
  M.hasard = hasard; M.semer = semer; M.ri = ri; M.pick = pick; M.melange = melange;
  for (var k in EXTRA) M[k] = EXTRA[k];
  M.PRENOMS = PRENOMS; M.prenom = prenom; M.deuxPrenoms = deuxPrenoms; M.estFille = estFille;
}());
