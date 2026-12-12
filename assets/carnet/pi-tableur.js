/* ═══════════════════════════════════════════════════════════════════
   π Pi — tableur des carnets (outil « tableur », sections [data-tableur]).
   Un vrai petit tableur, à la française (comme LibreOffice Calc ou Excel en français) :
   - une cellule contient un nombre (virgule décimale), un texte, ou une formule qui commence par « = » ;
   - références A1, $A$1, plages B2:F2 ; opérations + − * / ^ & ; comparaisons = <> < > <= >= ; séparateur d'arguments « ; » ;
   - fonctions : SOMME, MOYENNE, MEDIANE, MIN, MAX, NB, NBVAL, NB.SI, ARRONDI, ENT, ABS, RACINE, PUISSANCE, MOD,
     SI, ET, OU, NON, PI, ALEA, ALEA.ENTRE.BORNES (accents et minuscules acceptés : médiane, moyenne…) ;
   - recopie d'une formule vers le bas ou vers la droite (références relatives décalées, $ bloque) ;
   - erreurs affichées comme dans un tableur : #DIV/0!, #NOM?, #REF!, #VALEUR!, #CIRC! (référence circulaire) ;
   - graphique (tableur-grapheur) : diagramme en barres, graphique cartésien (courbe) ou nuage de points, à partir d'une plage
     d'abscisses (ou d'étiquettes) et d'une ou plusieurs plages d'ordonnées ; gardé avec la feuille (clé « _graphe »).
   Feuille de départ : champ « cellules » du bloc ({ "A1": "mois", "B2": "60457", … }), « colonnes » et « lignes ».
   État : la feuille entière (JSON { ref: contenu }) dans le champ [data-pi-code], enregistrée par le carnet.
   Rien n'est envoyé : tout se calcule sur l'appareil.
   API : window.PiTableur.calculer(cellules) → { ref: valeur } ; tableauHTML(json, bloc) → tableau HTML échappé (fichier rendu).
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var doc = document;
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function lettre(c) { var s = ''; c++; while (c > 0) { var m = (c - 1) % 26; s = String.fromCharCode(65 + m) + s; c = Math.floor((c - 1) / 26); } return s; }
  function colDe(l) { var c = 0; for (var i = 0; i < l.length; i++) c = c * 26 + (l.charCodeAt(i) - 64); return c - 1; }
  function ref(c, l) { return lettre(c) + (l + 1); }
  function lireRef(r) { var m = /^\$?([A-Z]{1,2})\$?(\d{1,4})$/.exec(r); return m ? { c: colDe(m[1]), l: +m[2] - 1 } : null; }
  function Err(code) { this.code = code; }
  Err.prototype.toString = function () { return this.code; };

  /* ── Formules : analyse ───────────────────────────────────────────── */
  function jetons(f) {
    var t = [], i = 0, m;
    while (i < f.length) {
      var r = f.slice(i), c = f[i];
      if (/\s/.test(c)) { i++; continue; }
      if ((m = /^"((?:[^"]|"")*)"/.exec(r))) { t.push({ k: 's', v: m[1].replace(/""/g, '"') }); i += m[0].length; continue; }
      if ((m = /^(\$?[A-Za-z]{1,2}\$?\d{1,4})\s*:\s*(\$?[A-Za-z]{1,2}\$?\d{1,4})/.exec(r))) { t.push({ k: 'plage', a: m[1].toUpperCase(), b: m[2].toUpperCase() }); i += m[0].length; continue; }
      if ((m = /^([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ0-9.]*)\s*\(/.exec(r))) { t.push({ k: 'fn', v: m[1] }); i += m[0].length; continue; }
      if ((m = /^\$?[A-Za-z]{1,2}\$?\d{1,4}(?![\w(])/.exec(r))) { t.push({ k: 'ref', v: m[0].toUpperCase() }); i += m[0].length; continue; }
      if ((m = /^\d+(?:,\d+)?(?:[eE][+-]?\d+)?/.exec(r)) || (m = /^\d*\.\d+/.exec(r))) { t.push({ k: 'n', v: parseFloat(m[0].replace(',', '.')) }); i += m[0].length; continue; }
      if ((m = /^(<=|>=|<>|[-+*/^&=<>();%])/.exec(r))) { t.push({ k: 'op', v: m[1] }); i += m[0].length; continue; }
      if ((m = /^[A-Za-zÀ-ÿ_]+/.exec(r))) { t.push({ k: 'nom', v: m[0] }); i += m[0].length; continue; }
      throw new Err('#NOM?');
    }
    return t;
  }
  function analyser(f) {
    var t = jetons(f), p = 0;
    function est(v) { return t[p] && t[p].k === 'op' && t[p].v === v; }
    function prendre(v) { if (!est(v)) throw new Err('#NOM?'); p++; }
    function cmp() { var a = cat(); while (t[p] && t[p].k === 'op' && /^(=|<>|<|>|<=|>=)$/.test(t[p].v)) { var o = t[p++].v; a = { k: 'bin', o: o, a: a, b: cat() }; } return a; }
    function cat() { var a = add(); while (est('&')) { p++; a = { k: 'bin', o: '&', a: a, b: add() }; } return a; }
    function add() { var a = mul(); while (est('+') || est('-')) { var o = t[p++].v; a = { k: 'bin', o: o, a: a, b: mul() }; } return a; }
    function mul() { var a = pw(); while (est('*') || est('/')) { var o = t[p++].v; a = { k: 'bin', o: o, a: a, b: pw() }; } return a; }
    function pw() { var a = un(); while (est('^')) { p++; a = { k: 'bin', o: '^', a: a, b: un() }; } return a; }
    function un() { if (est('-')) { p++; return { k: 'neg', a: un() }; } if (est('+')) { p++; return un(); } return pct(); }
    function pct() { var a = prim(); while (est('%')) { p++; a = { k: 'bin', o: '/', a: a, b: { k: 'n', v: 100 } }; } return a; }
    function prim() {
      var x = t[p];
      if (!x) throw new Err('#NOM?');
      if (x.k === 'n' || x.k === 's') { p++; return x; }
      if (x.k === 'ref') { p++; return x; }
      if (x.k === 'plage') { p++; return x; }
      if (x.k === 'fn') {
        p++; var args = [];
        if (!est(')')) { args.push(cmp()); while (est(';')) { p++; args.push(cmp()); } }
        prendre(')'); return { k: 'fn', v: x.v, args: args };
      }
      if (x.k === 'nom') { p++; var n = x.v.toUpperCase(); if (n === 'VRAI') return { k: 'b', v: true }; if (n === 'FAUX') return { k: 'b', v: false }; throw new Err('#NOM?'); }
      if (est('(')) { p++; var e = cmp(); prendre(')'); return e; }
      throw new Err('#NOM?');
    }
    var res = cmp();
    if (p < t.length) throw new Err('#NOM?');
    return res;
  }

  /* ── Calcul ───────────────────────────────────────────────────────── */
  function nomFn(v) { return v.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase(); }
  function brutVersValeur(s) {
    s = String(s == null ? '' : s);
    if (s.trim() === '') return null;
    var n = s.trim().replace(/\s/g, '').replace(/ | /g, '');
    if (/^-?\d+(?:,\d+)?$/.test(n) || /^-?\d*\.\d+$/.test(n)) return parseFloat(n.replace(',', '.'));
    if (/^-?\d+(?:,\d+)?%$/.test(n)) return parseFloat(n.replace(',', '.')) / 100;
    return s;
  }
  function Feuille(cellules) { this.c = cellules || {}; this.memo = {}; this.encours = {}; }
  Feuille.prototype.val = function (r) {
    if (r in this.memo) return this.memo[r];
    var s = this.c[r], v;
    if (s == null || String(s) === '') v = null;
    else if (String(s).charAt(0) === '=') {
      if (this.encours[r]) return new Err('#CIRC!');
      this.encours[r] = true;
      try { v = this.eval(analyser(String(s).slice(1))); if (Array.isArray(v)) v = v.length ? v[0] : null; if (v == null) v = 0; }
      catch (e) { v = e instanceof Err ? e : new Err('#VALEUR!'); }
      delete this.encours[r];
      if (typeof v === 'number' && !isFinite(v)) v = new Err(isNaN(v) ? '#VALEUR!' : '#DIV/0!');
    } else v = brutVersValeur(s);
    this.memo[r] = v; return v;
  };
  Feuille.prototype.plage = function (a, b) {
    var A = lireRef(a), B = lireRef(b); if (!A || !B) throw new Err('#REF!');
    var out = [];
    for (var l = Math.min(A.l, B.l); l <= Math.max(A.l, B.l); l++) for (var c = Math.min(A.c, B.c); c <= Math.max(A.c, B.c); c++) out.push(this.val(ref(c, l)));
    return out;
  };
  function num(v) {
    if (v instanceof Err) throw v;
    if (v == null) return 0;
    if (typeof v === 'number') return v;
    if (typeof v === 'boolean') return v ? 1 : 0;
    var x = brutVersValeur(v); if (typeof x === 'number') return x;
    throw new Err('#VALEUR!');
  }
  function bool(v) { if (v instanceof Err) throw v; if (typeof v === 'boolean') return v; return num(v) !== 0; }
  function texte(v) { if (v instanceof Err) throw v; if (v == null) return ''; if (typeof v === 'number') return fmt(v); if (typeof v === 'boolean') return v ? 'VRAI' : 'FAUX'; return String(v); }
  Feuille.prototype.eval = function (n) {
    var self = this;
    switch (n.k) {
      case 'n': return n.v;
      case 's': return n.v;
      case 'b': return n.v;
      case 'ref': { if (!lireRef(n.v)) throw new Err('#REF!'); var v = this.val(n.v.replace(/\$/g, '')); if (v instanceof Err) throw v; return v; }
      case 'plage': return this.plage(n.a.replace(/\$/g, ''), n.b.replace(/\$/g, ''));
      case 'neg': return -num(this.eval(n.a));
      case 'bin': {
        var a = this.eval(n.a), b = this.eval(n.b);
        if (Array.isArray(a)) a = a[0]; if (Array.isArray(b)) b = b[0];
        switch (n.o) {
          case '+': return num(a) + num(b);
          case '-': return num(a) - num(b);
          case '*': return num(a) * num(b);
          case '/': { var d = num(b); if (d === 0) throw new Err('#DIV/0!'); return num(a) / d; }
          case '^': return Math.pow(num(a), num(b));
          case '&': return texte(a) + texte(b);
          default: {
            var x = a == null ? 0 : a, y = b == null ? 0 : b, c;
            if (typeof x === 'number' && typeof y === 'number') c = x - y; else { x = texte(x).toLowerCase(); y = texte(y).toLowerCase(); c = x < y ? -1 : x > y ? 1 : 0; }
            return { '=': c === 0, '<>': c !== 0, '<': c < 0, '>': c > 0, '<=': c <= 0, '>=': c >= 0 }[n.o];
          }
        }
      }
      case 'fn': return this.fn(nomFn(n.v), n.args);
    }
    void self; throw new Err('#NOM?');
  };
  Feuille.prototype.liste = function (args) {
    var out = [], self = this;
    args.forEach(function (a) {
      var v = self.eval(a);
      if (Array.isArray(v)) v.forEach(function (x) { if (x instanceof Err) throw x; if (typeof x === 'number') out.push(x); });
      else if (v != null && v !== '') out.push(num(v));
    });
    return out;
  };
  Feuille.prototype.fn = function (f, args) {
    var self = this, L, a = function (i) { return self.eval(args[i]); };
    function nbArgs(min, max) { if (args.length < min || args.length > max) throw new Err('#VALEUR!'); }
    switch (f) {
      case 'SOMME': return this.liste(args).reduce(function (s, x) { return s + x; }, 0);
      case 'MOYENNE': L = this.liste(args); if (!L.length) throw new Err('#DIV/0!'); return L.reduce(function (s, x) { return s + x; }, 0) / L.length;
      case 'MEDIANE': L = this.liste(args).sort(function (x, y) { return x - y; }); if (!L.length) throw new Err('#VALEUR!'); var m = L.length >> 1; return L.length % 2 ? L[m] : (L[m - 1] + L[m]) / 2;
      case 'MIN': L = this.liste(args); return L.length ? Math.min.apply(null, L) : 0;
      case 'MAX': L = this.liste(args); return L.length ? Math.max.apply(null, L) : 0;
      case 'NB': return this.liste(args).length;
      case 'NBVAL': { var k = 0; args.forEach(function (x) { var v = self.eval(x); (Array.isArray(v) ? v : [v]).forEach(function (y) { if (y != null && y !== '') k++; }); }); return k; }
      case 'NB.SI': {
        nbArgs(2, 2); var vals = a(0), crit = a(1); vals = Array.isArray(vals) ? vals : [vals];
        var mm = /^(<=|>=|<>|<|>|=)?(.*)$/.exec(texte(crit)), op = mm[1] || '=', cv = brutVersValeur(mm[2]);
        return vals.filter(function (v) {
          if (v == null) return false;
          var c = (typeof v === 'number' && typeof cv === 'number') ? v - cv : (texte(v).toLowerCase() < texte(cv).toLowerCase() ? -1 : texte(v).toLowerCase() > texte(cv).toLowerCase() ? 1 : 0);
          return { '=': c === 0, '<>': c !== 0, '<': c < 0, '>': c > 0, '<=': c <= 0, '>=': c >= 0 }[op];
        }).length;
      }
      case 'ARRONDI': { nbArgs(1, 2); var x = num(a(0)), n = args.length > 1 ? Math.trunc(num(a(1))) : 0, p = Math.pow(10, n); var r = Math.round(Math.abs(x) * p + 1e-9) / p; return x < 0 ? -r : r; }
      case 'ENT': nbArgs(1, 1); return Math.floor(num(a(0)));
      case 'ABS': nbArgs(1, 1); return Math.abs(num(a(0)));
      case 'RACINE': { nbArgs(1, 1); var q = num(a(0)); if (q < 0) throw new Err('#NOMBRE!'); return Math.sqrt(q); }
      case 'PUISSANCE': nbArgs(2, 2); return Math.pow(num(a(0)), num(a(1)));
      case 'MOD': { nbArgs(2, 2); var u = num(a(0)), v = num(a(1)); if (v === 0) throw new Err('#DIV/0!'); return u - v * Math.floor(u / v); }
      case 'PI': nbArgs(0, 0); return Math.PI;
      case 'SI': { nbArgs(2, 3); return bool(a(0)) ? a(1) : (args.length > 2 ? a(2) : false); }
      case 'ET': return args.every(function (_, i) { return bool(a(i)); });
      case 'OU': return args.some(function (_, i) { return bool(a(i)); });
      case 'NON': nbArgs(1, 1); return !bool(a(0));
      case 'ALEA': nbArgs(0, 0); return Math.random();
      case 'ALEA.ENTRE.BORNES': { nbArgs(2, 2); var lo = Math.ceil(num(a(0))), hi = Math.floor(num(a(1))); if (hi < lo) throw new Err('#NOMBRE!'); return lo + Math.floor(Math.random() * (hi - lo + 1)); }
    }
    throw new Err('#NOM?');
  };
  /* valeurs affichées à l'élève, par feuille (clé : contenu de la feuille) : le fichier rendu reprend exactement
     les tirages ALEA que l'élève a vus, au lieu de les refaire */
  var VUES = {};
  function cleFeuille(c) { return JSON.stringify(Object.keys(c || {}).filter(function (k) { return lireRef(k); }).sort().map(function (k) { return [k, String(c[k])]; })); }
  function calculer(cellules) { var F = new Feuille(cellules), out = {}; Object.keys(cellules || {}).forEach(function (r) { if (lireRef(r)) out[r] = F.val(r); }); return out; }

  function fmt(v) {
    if (v == null) return '';
    if (v instanceof Err) return v.code;
    if (typeof v === 'boolean') return v ? 'VRAI' : 'FAUX';
    if (typeof v === 'number') {
      if (Number.isInteger(v) && Math.abs(v) < 1e15) return entier(v);
      var a = Math.abs(v);
      if (a !== 0 && (a < 1e-6 || a >= 1e15)) return v.toExponential(6).replace('.', ',').replace(/0+e/, 'e');
      var s = String(parseFloat(v.toPrecision(12)));
      var parts = s.split('.'); return entier(+parts[0], v < 0 && +parts[0] === 0) + (parts[1] ? ',' + parts[1] : '');
    }
    return String(v);
  }
  function entier(n, neg0) { var s = String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); return (n < 0 || neg0 ? '-' : '') + s; }

  /* recopie : décale les références relatives d'une formule */
  function decaler(f, dc, dl) {
    if (String(f).charAt(0) !== '=') return f;
    return '=' + String(f).slice(1).replace(/"(?:[^"]|"")*"|(?<![A-Za-z0-9_.])(\$?)([A-Za-z]{1,2})(\$?)(\d{1,4})(?![\w(])/g, function (tout, d1, col, d2, lig) {
      if (col === undefined) return tout;
      var c = colDe(col.toUpperCase()), l = +lig - 1;
      if (!d1) c += dc; if (!d2) l += dl;
      if (c < 0 || l < 0) return '#REF!';
      return d1 + lettre(c) + d2 + (l + 1);
    });
  }

  /* ── Graphique (SVG) ──────────────────────────────────────────────── */
  var COUL = ['#c2264a', '#1f6fd6', '#08795a', '#9a5b00', '#6b3fd1'];
  function cellulesPlage(p) {
    var m = /^\s*\$?([A-Za-z]{1,2})\$?(\d{1,4})\s*:\s*\$?([A-Za-z]{1,2})\$?(\d{1,4})\s*$/.exec(p || '');
    if (!m) return null;
    var a = { c: colDe(m[1].toUpperCase()), l: +m[2] - 1 }, b = { c: colDe(m[3].toUpperCase()), l: +m[4] - 1 }, out = [];
    if (a.l === b.l) for (var c = Math.min(a.c, b.c); c <= Math.max(a.c, b.c); c++) out.push(ref(c, a.l));
    else if (a.c === b.c) for (var l = Math.min(a.l, b.l); l <= Math.max(a.l, b.l); l++) out.push(ref(a.c, l));
    else return null;
    return { refs: out, ligne: a.l === b.l, debut: a.l === b.l ? { c: Math.min(a.c, b.c), l: a.l } : { c: a.c, l: Math.min(a.l, b.l) } };
  }
  function graduations(min, max) {
    if (min === max) { min -= 1; max += 1; }
    var brut = (max - min) / 6, p = Math.pow(10, Math.floor(Math.log10(brut))), pas = [1, 2, 2.5, 5, 10].map(function (k) { return k * p; }).filter(function (x) { return x >= brut; })[0];
    var a = Math.floor(min / pas) * pas, b = Math.ceil(max / pas) * pas, t = [];
    for (var v = a; v <= b + pas / 2; v += pas) t.push(Math.round(v * 1e9) / 1e9);
    return t;
  }
  /* g : { type: barres | courbe | points, x: "B1:H1", y: "B2:H2 ; B3:H3" } ; renvoie le SVG ou un message d'erreur */
  function grapheSVG(cells, g) {
    if (!g || !g.y) return { err: 'Indique au moins une plage d\'ordonnées, par exemple B2:H2.' };
    var F = new Feuille(cells), vu = VUES[cleFeuille(cells)]; if (vu) F.memo = Object.assign({}, vu);
    var X = g.x ? cellulesPlage(g.x) : null;
    if (g.x && !X) return { err: 'Plage des abscisses incorrecte : écris par exemple B1:H1 (une ligne ou une colonne).' };
    var series = [];
    String(g.y).split(/[;]/).forEach(function (p) {
      if (!p.trim()) return;
      var Y = cellulesPlage(p); if (!Y) { series.err = 'Plage d\'ordonnées incorrecte : « ' + p.trim() + ' ».'; return; }
      var nomRef = Y.ligne ? (Y.debut.c > 0 ? ref(Y.debut.c - 1, Y.debut.l) : null) : (Y.debut.l > 0 ? ref(Y.debut.c, Y.debut.l - 1) : null);
      var nom = nomRef ? fmt(F.val(nomRef)) : '';
      series.push({ nom: nom || p.trim().toUpperCase(), v: Y.refs.map(function (r) { var v = F.val(r); return typeof v === 'number' ? v : null; }) });
    });
    if (series.err) return { err: series.err };
    if (!series.length) return { err: 'Indique au moins une plage d\'ordonnées.' };
    var n = Math.max.apply(null, series.map(function (s) { return s.v.length; }));
    var xs = X ? X.refs.map(function (r) { return F.val(r); }) : [];
    var type = g.type || 'barres', numX = type !== 'barres' && xs.length && xs.every(function (v) { return typeof v === 'number'; });
    var tous = []; series.forEach(function (s) { s.v.forEach(function (v) { if (v != null) tous.push(v); }); });
    if (!tous.length) return { err: 'Les cellules des ordonnées ne contiennent aucun nombre.' };
    var ymin = Math.min.apply(null, tous), ymax = Math.max.apply(null, tous);
    if (type === 'barres') { ymin = Math.min(0, ymin); ymax = Math.max(0, ymax); }
    var ty = graduations(ymin, ymax); ymin = ty[0]; ymax = ty[ty.length - 1];
    var W = 640, H = 380, g0 = 58, d0 = 16, h0 = 20, b0 = 70, pw = W - g0 - d0, ph = H - h0 - b0;
    var sy = function (v) { return h0 + ph - (v - ymin) / (ymax - ymin) * ph; };
    var tx = numX ? graduations(Math.min.apply(null, xs), Math.max.apply(null, xs)) : null;
    var sx = numX ? function (v) { return g0 + (v - tx[0]) / (tx[tx.length - 1] - tx[0]) * pw; } : function (i) { return g0 + (i + .5) * pw / n; };
    var h = ['<svg class="tb-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Graphique de la feuille de calcul" xmlns="http://www.w3.org/2000/svg" font-family="Nunito, system-ui, sans-serif" font-size="14">',
      '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="#fff"/>'];
    ty.forEach(function (v) { var y = sy(v).toFixed(1); h.push('<line x1="' + g0 + '" x2="' + (W - d0) + '" y1="' + y + '" y2="' + y + '" stroke="#e3def0"/><text x="' + (g0 - 6) + '" y="' + y + '" dy="4" text-anchor="end" fill="#3d3a5c">' + esc(fmt(v)) + '</text>'); });
    if (numX) tx.forEach(function (v) { var x = sx(v).toFixed(1); h.push('<line x1="' + x + '" x2="' + x + '" y1="' + h0 + '" y2="' + (h0 + ph) + '" stroke="#f0ecf8"/><text x="' + x + '" y="' + (h0 + ph + 18) + '" text-anchor="middle" fill="#3d3a5c">' + esc(fmt(v)) + '</text>'); });
    else for (var i = 0; i < n; i++) h.push('<text x="' + sx(i).toFixed(1) + '" y="' + (h0 + ph + 18) + '" text-anchor="middle" fill="#3d3a5c">' + esc(xs[i] != null ? fmt(xs[i]) : String(i + 1)) + '</text>');
    /* titre de l'axe des abscisses : la cellule à gauche (plage en ligne) ou au-dessus (plage en colonne) de la plage X */
    if (X) { var tr = X.ligne ? (X.debut.c > 0 ? ref(X.debut.c - 1, X.debut.l) : null) : (X.debut.l > 0 ? ref(X.debut.c, X.debut.l - 1) : null), tt = tr ? fmt(F.val(tr)) : '';
      if (tt) h.push('<text x="' + (W - d0) + '" y="' + (h0 + ph + 38) + '" text-anchor="end" fill="#1d1b3a" font-weight="700">' + esc(String(tt).slice(0, 40)) + '</text>'); }
    var y0 = sy(Math.max(ymin, Math.min(0, ymax)));
    h.push('<line x1="' + g0 + '" x2="' + (W - d0) + '" y1="' + y0.toFixed(1) + '" y2="' + y0.toFixed(1) + '" stroke="#1d1b3a" stroke-width="1.5"/><line x1="' + g0 + '" x2="' + g0 + '" y1="' + h0 + '" y2="' + (h0 + ph) + '" stroke="#1d1b3a" stroke-width="1.5"/>');
    series.forEach(function (s, k) {
      var c = COUL[k % COUL.length];
      if (type === 'barres') {
        var bw = pw / n * .72 / series.length;
        s.v.forEach(function (v, i) { if (v == null) return; var x = sx(i) - pw / n * .36 + k * bw, y = sy(Math.max(v, 0)), hh = Math.abs(sy(v) - sy(0)); h.push('<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + (bw - 2).toFixed(1) + '" height="' + hh.toFixed(1) + '" fill="' + c + '"><title>' + esc(s.nom + ' : ' + fmt(v)) + '</title></rect>'); });
      } else {
        var pts = []; s.v.forEach(function (v, i) { if (v == null) return; var x = numX ? sx(xs[i]) : sx(i); if (numX && typeof xs[i] !== 'number') return; pts.push([x, sy(v), v]); });
        if (numX) pts.sort(function (a, b) { return a[0] - b[0]; });
        if (type === 'courbe' && pts.length > 1) h.push('<polyline fill="none" stroke="' + c + '" stroke-width="2.5" points="' + pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ') + '"/>');
        pts.forEach(function (p) { h.push('<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="4" fill="' + c + '"><title>' + esc(s.nom + ' : ' + fmt(p[2])) + '</title></circle>'); });
      }
      h.push('<rect x="' + (g0 + 8 + k * 150) + '" y="' + (H - 18) + '" width="14" height="10" fill="' + c + '"/><text x="' + (g0 + 28 + k * 150) + '" y="' + (H - 9) + '" fill="#1d1b3a">' + esc(String(s.nom).slice(0, 18)) + '</text>');
    });
    h.push('</svg>');
    return { svg: h.join('') };
  }

  /* ── Interface ─────────────────────────────────────────────────────── */
  function lireJSON(s) { try { var o = JSON.parse(s || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function Tableur(sec) {
    var self = this;
    this.sec = sec;
    this.ta = sec.querySelector('[data-pi-code]');
    var b = {}; try { b = JSON.parse(sec.querySelector('script[type="application/json"]').textContent); } catch (e) {}
    this.bloc = b;
    this.nc = Math.max(3, Math.min(26, +b.colonnes || 8)); this.nl = Math.max(3, Math.min(1100, +b.lignes || 12));
    this.grille = sec.querySelector('[data-tb-grille]');
    this.saisie = sec.querySelector('[data-tb-saisie]');
    this.lab = sec.querySelector('[data-tb-ref]');
    this.etat = sec.querySelector('[data-tb-etat]');
    this.jusque = sec.querySelector('[data-tb-jusque]');
    this.sel = { c: 1, l: 1 };
    this.voirFormules = false;
    this.lire();
    this.construire();
    this.selectionner(1, 1, false);
    sec.querySelectorAll('[data-tb-act]').forEach(function (bt) { bt.addEventListener('click', function () { self[bt.getAttribute('data-tb-act')](); }); });
    this.ta.addEventListener('pi-restaure', function () { self.lire(); self.peindre(); self.selectionner(self.sel.c, self.sel.l, false); });
    this.saisie.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); self.valider(); self.selectionner(self.sel.c, Math.min(self.nl - 1, self.sel.l + (e.shiftKey ? -1 : 1)), true); }
      else if (e.key === 'Tab' && !e.shiftKey && self.saisie.value !== self.brut(self.sel)) { e.preventDefault(); self.valider(); self.selectionner(Math.min(self.nc - 1, self.sel.c + 1), self.sel.l, true); }
      else if (e.key === 'Escape') { e.preventDefault(); self.saisie.value = self.brut(self.sel); self.focusCellule(); }
    });
    this.saisie.addEventListener('input', function () { self.sec.classList.add('is-saisie'); });
    this.gZone = sec.querySelector('[data-tb-graphe]');
    if (this.gZone) {
      this.gType = sec.querySelector('[data-tb-g-type]'); this.gX = sec.querySelector('[data-tb-g-x]'); this.gY = sec.querySelector('[data-tb-g-y]');
      this.gSortie = sec.querySelector('[data-tb-g-sortie]');
      this.majGrapheChamps();
      this.ta.addEventListener('pi-restaure', function () { self.majGrapheChamps(); });
    }
  }
  Tableur.prototype.majGrapheChamps = function () {
    var g = this.cells._graphe;
    if (g && typeof g === 'object') { this.gType.value = g.type || 'barres'; this.gX.value = g.x || ''; this.gY.value = g.y || ''; this.dessinerGraphe(); }
    else { this.gType.value = 'barres'; this.gX.value = ''; this.gY.value = ''; this.gSortie.innerHTML = ''; this.gSortie.hidden = true; }
  };
  Tableur.prototype.graphe = function () {
    var g = { type: this.gType.value, x: this.gX.value.trim().toUpperCase(), y: this.gY.value.trim().toUpperCase() };
    this.cells._graphe = g; this.ecrire(); this.dessinerGraphe(true);
  };
  Tableur.prototype.sansGraphe = function () { delete this.cells._graphe; this.ecrire(); this.gSortie.innerHTML = ''; this.gSortie.hidden = true; this.dire('Graphique effacé.', 'ok'); };
  Tableur.prototype.dessinerGraphe = function (annonce) {
    if (!this.gSortie || !this.cells._graphe) return;
    var r = grapheSVG(this.cells, this.cells._graphe);
    this.gSortie.hidden = false;
    if (r.err) { this.gSortie.innerHTML = '<p class="tb-etat tb-etat--err">' + esc(r.err) + '</p>'; if (annonce) this.dire(r.err, 'err'); return; }
    this.gSortie.innerHTML = r.svg;
    if (annonce) this.dire('Graphique tracé. Il se met à jour quand tu modifies la feuille.', 'ok');
  };
  Tableur.prototype.lire = function () { this.cells = lireJSON(this.ta.value); };
  Tableur.prototype.ecrire = function () {
    var o = {}, self = this; Object.keys(this.cells).sort().forEach(function (k) { if (self.cells[k] !== '' && self.cells[k] != null) o[k] = self.cells[k]; });   /* « _graphe » : réglages du graphique */
    var v = JSON.stringify(o);
    if (v !== this.ta.value) { this.ta.value = v; this.ta.dispatchEvent(new Event('input', { bubbles: true })); }
  };
  Tableur.prototype.brut = function (p) { var v = this.cells[ref(p.c, p.l)]; return v == null ? '' : String(v); };
  Tableur.prototype.construire = function () {
    var self = this, h = ['<thead><tr><th class="tb-coin" scope="col"><span class="pi-sr">Lignes et colonnes</span></th>'];
    for (var c = 0; c < this.nc; c++) h.push('<th scope="col">' + lettre(c) + '</th>');
    h.push('</tr></thead><tbody>');
    for (var l = 0; l < this.nl; l++) {
      h.push('<tr><th scope="row">' + (l + 1) + '</th>');
      for (var c2 = 0; c2 < this.nc; c2++) h.push('<td data-r="' + ref(c2, l) + '" data-c="' + c2 + '" data-l="' + l + '" tabindex="-1"></td>');
      h.push('</tr>');
    }
    h.push('</tbody>');
    this.grille.innerHTML = h.join('');
    this.grille.setAttribute('role', 'grid');
    this.grille.addEventListener('click', function (e) { var td = e.target.closest('td[data-r]'); if (td) self.selectionner(+td.getAttribute('data-c'), +td.getAttribute('data-l'), true); });
    this.grille.addEventListener('dblclick', function (e) { var td = e.target.closest('td[data-r]'); if (td) { self.saisie.focus(); self.saisie.select(); } });
    this.grille.addEventListener('keydown', function (e) {
      var s = self.sel, k = e.key;
      var dep = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[k];   /* Tab sort de la grille (un seul arrêt de tabulation) */
      if (dep) { e.preventDefault(); self.selectionner(Math.max(0, Math.min(self.nc - 1, s.c + dep[0])), Math.max(0, Math.min(self.nl - 1, s.l + dep[1])), true); return; }
      if (k === 'Enter' || k === 'F2') { e.preventDefault(); self.saisie.focus(); var n = self.saisie.value.length; self.saisie.setSelectionRange(n, n); return; }
      if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); self.effacer(); return; }
      if (k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); self.saisie.value = k; self.saisie.focus(); self.saisie.setSelectionRange(1, 1); }
    });
    this.peindre();
  };
  Tableur.prototype.peindre = function () {
    var F = new Feuille(this.cells), self = this;
    this.F = F;
    if (this.gSortie && this.cells._graphe && !this.enGraphe) { this.enGraphe = true; try { this.dessinerGraphe(); } finally { this.enGraphe = false; } }
    this.valeurs = F;
    Array.prototype.forEach.call(this.grille.querySelectorAll('td[data-r]'), function (td) {
      var r = td.getAttribute('data-r'), brut = self.cells[r], v = F.val(r), f = brut != null && String(brut).charAt(0) === '=';
      td.textContent = self.voirFormules && f ? brut : fmt(v);
      td.className = (typeof v === 'number' ? 'tb-num' : '') + (v instanceof Err ? ' tb-err' : '') + (f ? ' tb-f' : '');
      td.setAttribute('aria-label', r + (brut == null || brut === '' ? ', vide' : ' : ' + fmt(v) + (f ? ', formule ' + brut : '')));
    });
    VUES[cleFeuille(this.cells)] = F.memo;
  };
  Tableur.prototype.selectionner = function (c, l, focus) {
    var prec = this.grille.querySelector('td.is-sel'); if (prec) { prec.classList.remove('is-sel'); prec.tabIndex = -1; prec.removeAttribute('aria-selected'); }
    this.sel = { c: c, l: l };
    var td = this.grille.querySelector('td[data-c="' + c + '"][data-l="' + l + '"]');
    td.classList.add('is-sel'); td.tabIndex = 0; td.setAttribute('aria-selected', 'true');
    this.lab.textContent = ref(c, l);
    this.saisie.value = this.brut(this.sel);
    this.sec.classList.remove('is-saisie');
    var v = this.valeurs.val(ref(c, l)), brut = this.brut(this.sel);
    this.dire(brut.charAt(0) === '=' ? ref(c, l) + ' contient la formule ' + brut + ' ; elle affiche ' + fmt(v) + '.' : '');
    if (this.jusque && !this.jusque.matches(':focus')) this.jusque.placeholder = String(this.derniereLigne(c));
    if (focus) td.focus({ preventScroll: false });
    if (td.scrollIntoView && focus) td.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };
  Tableur.prototype.focusCellule = function () { var td = this.grille.querySelector('td.is-sel'); if (td) td.focus(); };
  Tableur.prototype.dire = function (t, cls) { if (this.etat) { this.etat.textContent = t; this.etat.className = 'tb-etat' + (cls ? ' tb-etat--' + cls : ''); } };
  Tableur.prototype.valider = function () {
    var r = ref(this.sel.c, this.sel.l), v = this.saisie.value;
    if (/^=/.test(v)) { try { analyser(v.slice(1)); } catch (e) { /* la formule est gardée : la cellule affichera l'erreur, comme dans un tableur */ } }
    if (v === '') delete this.cells[r]; else this.cells[r] = v;
    this.ecrire(); this.peindre();
    this.sec.classList.remove('is-saisie');
    var val = this.valeurs.val(r);
    if (val instanceof Err) this.dire(r + ' affiche ' + val.code + ' : ' + ({ '#DIV/0!': 'division par zéro.', '#NOM?': 'formule mal écrite ou fonction inconnue (vérifie l\'orthographe, les « ; » et les parenthèses).', '#REF!': 'référence hors de la feuille.', '#VALEUR!': 'un calcul porte sur du texte.', '#CIRC!': 'la formule utilise sa propre cellule (référence circulaire).', '#NOMBRE!': 'calcul impossible.' }[val.code] || ''), 'err');
  };
  Tableur.prototype.effacer = function () { delete this.cells[ref(this.sel.c, this.sel.l)]; this.ecrire(); this.peindre(); this.selectionner(this.sel.c, this.sel.l, true); };
  Tableur.prototype.derniereLigne = function (c) {
    var der = this.sel.l;
    for (var l = this.sel.l + 1; l < this.nl; l++) {
      var g = c > 0 ? this.cells[ref(c - 1, l)] : null, d = c < this.nc - 1 ? this.cells[ref(c + 1, l)] : null;
      if ((g != null && g !== '') || (d != null && d !== '')) der = l; else break;
    }
    return der + 1;
  };
  Tableur.prototype.recopier = function () { this.recopie('bas'); };
  Tableur.prototype.droite = function () { this.recopie('droite'); };
  Tableur.prototype.recopie = function (sens) {
    var s = this.sel, src = this.brut(s);
    if (!src) { this.dire('Choisis d\'abord la cellule à recopier (elle doit contenir une formule ou une valeur).', 'err'); return; }
    var champ = this.jusque, v = champ ? champ.value.trim().toUpperCase() : '';
    var fin, n = 0;
    if (sens === 'bas') {
      fin = /^\d+$/.test(v) ? +v - 1 : this.derniereLigne(s.c) - 1;
      if (fin <= s.l) fin = s.l + 1;
      fin = Math.min(this.nl - 1, fin);
      for (var l = s.l + 1; l <= fin; l++) { this.cells[ref(s.c, l)] = decaler(src, 0, l - s.l); n++; }
      this.dire('Formule de ' + ref(s.c, s.l) + ' recopiée vers le bas jusqu\'à ' + ref(s.c, fin) + ' (' + n + ' cellule' + (n > 1 ? 's' : '') + ').', 'ok');
    } else {
      fin = /^[A-Z]{1,2}$/.test(v) ? colDe(v) : this.nc - 1;
      if (fin <= s.c) fin = s.c + 1;
      fin = Math.min(this.nc - 1, fin);
      for (var c = s.c + 1; c <= fin; c++) { this.cells[ref(c, s.l)] = decaler(src, c - s.c, 0); n++; }
      this.dire('Formule de ' + ref(s.c, s.l) + ' recopiée vers la droite jusqu\'à ' + ref(fin, s.l) + ' (' + n + ' cellule' + (n > 1 ? 's' : '') + ').', 'ok');
    }
    this.ecrire(); this.peindre(); this.selectionner(s.c, s.l, false);
  };
  Tableur.prototype.formules = function () {
    this.voirFormules = !this.voirFormules; this.peindre();
    var b = this.sec.querySelector('[data-tb-act="formules"]'); if (b) b.setAttribute('aria-pressed', this.voirFormules ? 'true' : 'false');
  };
  Tableur.prototype.alea = function () { this.peindre(); this.selectionner(this.sel.c, this.sel.l, false); this.dire('Nouveaux tirages : les cellules qui utilisent ALEA ont été recalculées.', 'ok'); };
  Tableur.prototype.reset = function () { this.ta.value = this.ta.defaultValue; this.ta.dispatchEvent(new Event('input', { bubbles: true })); this.lire(); if (this.gZone) this.majGrapheChamps(); this.peindre(); this.selectionner(this.sel.c, this.sel.l, false); this.dire('Feuille de départ rétablie.', 'ok'); };

  /* tableau HTML de la feuille, pour le fichier rendu et la vue du professeur (tout est échappé) */
  function tableauHTML(json, bloc) {
    var cells = typeof json === 'string' ? (json ? lireJSON(json) : (bloc && bloc.cellules) || {}) : json || {};
    var F = new Feuille(cells), nc = 0, nl = 0, vu = VUES[cleFeuille(cells)];
    if (vu) F.memo = Object.assign({}, vu);
    Object.keys(cells).forEach(function (r) { var p = lireRef(r); if (p) { nc = Math.max(nc, p.c + 1); nl = Math.max(nl, p.l + 1); } });
    if (!nc) return '<p>(feuille vide)</p>';
    var h = ['<table><thead><tr><th></th>'];
    for (var c = 0; c < nc; c++) h.push('<th>' + lettre(c) + '</th>');
    h.push('</tr></thead><tbody>');
    var formules = [];
    for (var l = 0; l < nl; l++) {
      h.push('<tr><th>' + (l + 1) + '</th>');
      for (var c2 = 0; c2 < nc; c2++) { var r = ref(c2, l), b = cells[r]; if (b != null && String(b).charAt(0) === '=') formules.push(r + ' : ' + b); h.push('<td>' + esc(fmt(F.val(r))) + '</td>'); }
      h.push('</tr>');
    }
    h.push('</tbody></table>');
    if (formules.length) h.push('<p><b>Formules saisies :</b></p><pre>' + esc(formules.join('\n')) + '</pre>');
    if (formules.some(function (f) { return /ALEA/i.test(f); })) h.push(vu ? '<p><i>Cette feuille contient des tirages au hasard (ALEA) : les nombres ci-dessus sont ceux que l’élève voyait au moment du rendu.</i></p>' : '<p><i>Cette feuille contient des tirages au hasard (ALEA) : ils ont été refaits pour cet affichage, les nombres peuvent différer de ceux que l’élève a notés.</i></p>');
    if (cells._graphe && typeof cells._graphe === 'object') { var gr = grapheSVG(cells, cells._graphe); h.push('<p><b>Graphique</b> (' + esc([cells._graphe.type, cells._graphe.x, cells._graphe.y].filter(Boolean).join(' · ')) + ')</p>' + (gr.svg || '<p>' + esc(gr.err) + '</p>')); }
    return h.join('');
  }

  window.PiTableur = { calculer: function (c) { var o = calculer(c); Object.keys(o).forEach(function (k) { if (o[k] instanceof Err) o[k] = o[k].code; }); return o; }, format: fmt, decaler: decaler, tableauHTML: tableauHTML };
  function demarrer() { Array.prototype.forEach.call(doc.querySelectorAll('[data-tableur]'), function (s) { if (!s.__tb) s.__tb = new Tableur(s); }); }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', demarrer); else demarrer();
})();
