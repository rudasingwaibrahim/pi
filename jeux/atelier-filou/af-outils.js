/* af-outils.js — L'Atelier de Filou (π Pi, famille F2 « L'Atelier des formes / Le Miroir ») : outils communs.
   - Planche à clous : nœuds entiers (x de 0 à COLS, y de 0 à LIGNES, y vers le bas comme à l'écran).
   - Géométrie exacte sur les entiers (vecteurs, produit scalaire, déterminant) ; les seules réflexions non entières
     (axe quelconque) passent par des fractions comparées en croix, sans arrondi.
   - Tirages : générateur pseudo-aléatoire réglable (graine) pour les tests.
   Aucune donnée n'est envoyée : rien ici ne touche au réseau. */
(function () {
  'use strict';
  var COLS = 12, LIGNES = 10;

  /* ---------- hasard (graine réglable) ---------- */
  var graine = (Date.now() ^ 0x2f6b9a1d) >>> 0;
  function hasard() { graine = (graine + 0x6D2B79F5) >>> 0; var t = graine; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  function semer(s) { graine = (s >>> 0) || 1; }
  function ri(a, b) { return a + Math.floor(hasard() * (b - a + 1)); }
  function pick(t) { return t[Math.floor(hasard() * t.length)]; }
  function melange(t) { t = t.slice(); for (var i = t.length - 1; i > 0; i--) { var j = Math.floor(hasard() * (i + 1)), x = t[i]; t[i] = t[j]; t[j] = x; } return t; }
  function pile() { return hasard() < 0.5; }

  /* ---------- vecteurs entiers ---------- */
  function add(a, b) { return [a[0] + b[0], a[1] + b[1]]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1]]; }
  function mul(a, k) { return [a[0] * k, a[1] * k]; }
  function neg(a) { return [-a[0], -a[1]]; }
  function eq(a, b) { return !!a && !!b && a[0] === b[0] && a[1] === b[1]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1]; }
  function det(a, b) { return a[0] * b[1] - a[1] * b[0]; }
  function d2(a, b) { var u = sub(a, b); return dot(u, u); }
  function perp(u) { return [-u[1], u[0]]; }
  function pgcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a; }
  function reduit(u) { var g = pgcd(u[0], u[1]) || 1; return [u[0] / g, u[1] / g]; }
  function alignes(a, b, c) { return det(sub(b, a), sub(c, a)) === 0; }
  function surSegment(p, a, b) { return alignes(a, b, p) && dot(sub(p, a), sub(p, b)) <= 0; }
  function milieu2(a, b) { return add(a, b); }            // 2 × milieu (entier)
  function milieu(a, b) { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }
  function sym(p, o) { return sub(mul(o, 2), p); }        // demi-tour de centre o
  function trans(p, a, b) { return add(p, sub(b, a)); }   // translation qui transforme a en b
  /* réflexion d'axe (a, b) : renvoie [nx, ny, den] (fraction commune) */
  function reflQ(p, a, b) {
    var u = sub(b, a), n = dot(u, u), w = sub(p, a), k = dot(w, u);
    // p' = a + 2 (w·u / u·u) u − w  ⇒  numérateurs sur n
    return [a[0] * n + 2 * k * u[0] - w[0] * n, a[1] * n + 2 * k * u[1] - w[1] * n, n];
  }
  function refl(p, a, b) {                                // image entière ou null
    var r = reflQ(p, a, b); if (r[0] % r[2] !== 0 || r[1] % r[2] !== 0) return null;
    return [r[0] / r[2], r[1] / r[2]];
  }
  function reflEgal(p, a, b, q) { var r = reflQ(p, a, b); return r[0] === q[0] * r[2] && r[1] === q[1] * r[2]; }
  function dansPlanche(p) { return p[0] >= 0 && p[0] <= COLS && p[1] >= 0 && p[1] <= LIGNES; }
  function dedans(p) { return p[0] >= 1 && p[0] <= COLS - 1 && p[1] >= 1 && p[1] <= LIGNES - 1; }
  function tousDedans(t) { return t.every(dedans); }
  function distincts(t) { for (var i = 0; i < t.length; i++) for (var j = i + 1; j < t.length; j++) if (eq(t[i], t[j])) return false; return true; }
  function aire2(t) { var s = 0; for (var i = 0; i < t.length; i++) s += det(t[i], t[(i + 1) % t.length]); return s; }

  /* ---------- déplacements écrits en carreaux ---------- */
  function car(n) { return n + ' carreau' + (n > 1 ? 'x' : ''); }
  function deplT(v) {
    var h = v[0] ? car(Math.abs(v[0])) + ' vers la ' + (v[0] > 0 ? 'droite' : 'gauche') : '',
      w = v[1] ? car(Math.abs(v[1])) + ' vers le ' + (v[1] > 0 ? 'bas' : 'haut') : '';
    if (h && w) return h + ' et ' + w;
    return h || w || 'aucun carreau';
  }

  /* Prénoms universels (coord/PRENOMS-UNIVERSELS.md). */
  var PRENOMS = ['Amina', 'Nia', 'Zara', 'Ayana', 'Kofi', 'Malik', 'Tano', 'Idris', 'Léa', 'Sofia', 'Emma', 'Ana', 'Lucas', 'Hugo', 'Leo', 'Marco',
    'Mei', 'Yuki', 'Aiko', 'Priya', 'Arjun', 'Kenji', 'Ravi', 'Hiro', 'Luna', 'Maya', 'Isabel', 'Paloma', 'Diego', 'Mateo', 'Santiago', 'Noah',
    'Leilani', 'Yasmin', 'Nour', 'Kalani', 'Omar', 'Tane', 'Karim', 'Sami'];

  window.AF = {
    COLS: COLS, LIGNES: LIGNES,
    hasard: hasard, semer: semer, ri: ri, pick: pick, melange: melange, pile: pile,
    add: add, sub: sub, mul: mul, neg: neg, eq: eq, dot: dot, det: det, d2: d2, perp: perp, pgcd: pgcd, reduit: reduit,
    alignes: alignes, surSegment: surSegment, milieu: milieu, milieu2: milieu2, sym: sym, trans: trans, refl: refl, reflQ: reflQ, reflEgal: reflEgal,
    dansPlanche: dansPlanche, dedans: dedans, tousDedans: tousDedans, distincts: distincts, aire2: aire2,
    car: car, deplT: deplT, PRENOMS: PRENOMS
  };
}());
