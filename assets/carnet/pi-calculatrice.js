/* ═══════════════════════════════════════════════════════════════════
   π Pi — calculatrice des carnets (outil « calculatrice », sections [data-calc]).
   Une calculatrice de collège, dans la page : clavier à l'écran (et clavier de l'ordinateur), virgule décimale,
   priorités opératoires, parenthèses, puissances (^ et ²), racine carrée √, π, « rép » (résultat précédent),
   et, si le carnet le demande (bloc « trigo: true »), sin, cos, tan et leurs réciproques, en degrés.
   L'historique des calculs (expression = résultat) fait partie du travail de l'élève : il est enregistré par le carnet
   (champ [data-pi-code], JSON { h: [[expression, résultat], …] }) et lisible dans le fichier rendu au professeur.
   Rien n'est envoyé : tout se calcule sur l'appareil.
   API : window.PiCalculatrice.calculer(texte, rep) → nombre (lève une erreur lisible) ; format(nombre) ; historiqueHTML(json).
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var doc = document;
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function Err(m) { this.message = m; }
  var DEG = Math.PI / 180;
  var FN = {
    sin: function (x) { return arr(Math.sin(x * DEG)); }, cos: function (x) { return arr(Math.cos(x * DEG)); }, tan: function (x) { if (Math.abs(((x % 180) + 180) % 180 - 90) < 1e-12) throw new Err('Hors domaine : tan(90°) n\'existe pas.'); return arr(Math.tan(x * DEG)); },
    asin: function (x) { if (x < -1 || x > 1) throw new Err('Hors domaine : sin⁻¹ demande un nombre entre −1 et 1.'); return Math.asin(x) / DEG; },
    acos: function (x) { if (x < -1 || x > 1) throw new Err('Hors domaine : cos⁻¹ demande un nombre entre −1 et 1.'); return Math.acos(x) / DEG; },
    atan: function (x) { return Math.atan(x) / DEG; },
    rac: function (x) { if (x < 0) throw new Err('Hors domaine : pas de racine carrée d\'un nombre négatif.'); return Math.sqrt(x); }
  };
  function arr(v) { return Math.abs(v) < 1e-13 ? 0 : Math.round(v * 1e13) / 1e13; }

  /* expression (écriture de la calculatrice) → nombre */
  function calculer(src, rep) {
    var s = String(src || '').replace(/\s+/g, '').replace(/×|\*/g, '*').replace(/÷|:/g, '/').replace(/[−–]/g, '-')
      .replace(/sin⁻¹|arcsin|asin/gi, 'A').replace(/cos⁻¹|arccos|acos/gi, 'B').replace(/tan⁻¹|arctan|atan/gi, 'C')
      .replace(/sin/gi, 'S').replace(/cos/gi, 'O').replace(/tan/gi, 'T').replace(/√|racine/gi, 'R').replace(/π|pi/gi, 'P').replace(/rép|rep|ans/gi, 'Q');
    if (!s) throw new Err('Écris un calcul.');
    var t = [], i = 0, m;
    while (i < s.length) {
      var r = s.slice(i);
      if ((m = /^\d+(?:[.,]\d+)?|^[.,]\d+/.exec(r))) { t.push({ k: 'n', v: parseFloat(m[0].replace(',', '.')) }); i += m[0].length; if (/^[.,]/.test(s.slice(i))) throw new Err('Erreur de syntaxe : un nombre ne peut avoir qu\'une virgule.'); continue; }
      var c = s[i];
      if ('+-*/^()²%'.indexOf(c) >= 0) { t.push({ k: c }); i++; continue; }
      if ('ABCSOTR'.indexOf(c) >= 0) { t.push({ k: 'f', v: { A: 'asin', B: 'acos', C: 'atan', S: 'sin', O: 'cos', T: 'tan', R: 'rac' }[c] }); i++; continue; }
      if (c === 'P') { t.push({ k: 'n', v: Math.PI }); i++; continue; }
      if (c === 'Q') { if (rep == null) throw new Err('« rép » : aucun résultat précédent.'); t.push({ k: 'n', v: rep }); i++; continue; }
      throw new Err('Erreur de syntaxe : « ' + c + ' » inattendu.');
    }
    /* multiplication implicite : 2π, 3(4+1), 2√9, (1+2)(3+4), π2 */
    var u = [];
    t.forEach(function (x, k) {
      var p = u[u.length - 1];
      if (p && (p.k === 'n' || p.k === ')' || p.k === '²' || p.k === '%') && (x.k === 'n' || x.k === '(' || x.k === 'f')) u.push({ k: '*' });
      u.push(x);
    });
    var p = 0;
    function voir() { return u[p] && u[p].k; }
    function add() { var a = mul(); while (voir() === '+' || voir() === '-') { var o = u[p++].k, b = mul(); a = o === '+' ? a + b : a - b; } return a; }
    function mul() { var a = un(); while (voir() === '*' || voir() === '/') { var o = u[p++].k, b = un(); if (o === '/' && b === 0) throw new Err('Division par zéro : calcul impossible.'); a = o === '*' ? a * b : a / b; } return a; }
    function un() { if (voir() === '-') { p++; return -un(); } if (voir() === '+') { p++; return un(); } return pw(); }
    function pw() { var a = post(); if (voir() === '^') { p++; var b = un(); a = Math.pow(a, b); if (isNaN(a)) throw new Err('Hors domaine : puissance impossible.'); } return a; }
    function post() { var a = prim(); while (voir() === '²' || voir() === '%') { a = u[p++].k === '²' ? a * a : a / 100; } return a; }
    function prim() {
      var x = u[p];
      if (!x) throw new Err('Erreur de syntaxe : calcul incomplet.');
      if (x.k === 'n') { p++; return x.v; }
      if (x.k === '(') { p++; var v = add(); if (voir() !== ')') { if (p >= u.length) return v; throw new Err('Erreur de syntaxe : parenthèse.'); } p++; return v; }
      if (x.k === 'f') { p++; var a = voir() === '(' ? prim() : post(); return FN[x.v](a); }
      throw new Err('Erreur de syntaxe : « ' + x.k + ' » mal placé.');
    }
    var res = add();
    if (p < u.length) throw new Err('Erreur de syntaxe : ' + (u[p].k === ')' ? 'parenthèse en trop.' : 'vérifie ton calcul.'));
    if (!isFinite(res)) throw new Err('Dépassement de capacité.');
    return res;
  }
  /* affichage : 10 chiffres significatifs, virgule, écriture scientifique pour les très grands et très petits nombres */
  function format(v) {
    if (v === 0) return '0';
    var a = Math.abs(v);
    if (a >= 1e12 || a < 1e-9) {
      var e = Math.floor(Math.log10(a)), m = v / Math.pow(10, e);
      m = parseFloat(m.toPrecision(10)); if (Math.abs(m) >= 10) { m /= 10; e++; }
      return (String(m).replace('.', ',') + '×10^' + e).replace(/^-/, '−');
    }
    var s = String(parseFloat(v.toPrecision(10)));
    if (/e/.test(s)) s = v.toFixed(10).replace(/0+$/, '');
    var p = s.split('.');
    return (p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + (p[1] ? ',' + p[1] : '')).replace(/^-/, '−');
  }
  function lire(json) { try { var o = JSON.parse(json || '{}'); return o && Array.isArray(o.h) ? o : { h: [] }; } catch (e) { return { h: [] }; } }
  function historiqueHTML(json) {
    var h = lire(json).h;
    if (!h.length) return '<p>(aucun calcul)</p>';
    return '<pre>' + h.map(function (x) { return esc(String(x[0])) + ' = ' + esc(String(x[1])); }).join('\n') + '</pre>';
  }

  /* ── Interface ─────────────────────────────────────────────────────── */
  function Calc(sec) {
    var self = this;
    this.sec = sec; this.ta = sec.querySelector('[data-pi-code]');
    this.inp = sec.querySelector('[data-calc-saisie]'); this.res = sec.querySelector('[data-calc-res]'); this.hist = sec.querySelector('[data-calc-hist]');
    this.etat = lire(this.ta.value); this.rep = null;
    if (window.matchMedia && matchMedia('(hover: none) and (pointer: coarse)').matches) this.inp.setAttribute('inputmode', 'none');
    sec.querySelectorAll('[data-calc-k]').forEach(function (b) {
      b.addEventListener('click', function () { self.touche(b.getAttribute('data-calc-k')); });
    });
    this.inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); self.exe(); } });
    this.hist.addEventListener('click', function (e) { var li = e.target.closest('[data-calc-reprendre]'); if (li) { self.inserer(li.getAttribute('data-calc-reprendre')); } });
    this.ta.addEventListener('pi-restaure', function () { self.etat = lire(self.ta.value); self.peindre(); });
    this.peindre();
  }
  Calc.prototype.inserer = function (t) {
    var i = this.inp, a = i.selectionStart == null ? i.value.length : i.selectionStart, b = i.selectionEnd == null ? a : i.selectionEnd;
    i.value = i.value.slice(0, a) + t + i.value.slice(b);
    var n = a + t.length; try { i.setSelectionRange(n, n); } catch (e) {}
    this.res.textContent = ''; this.res.className = 'calc-res';
  };
  Calc.prototype.touche = function (k) {
    var i = this.inp;
    if (k === 'EXE') return this.exe();
    if (k === 'AC') { i.value = ''; this.res.textContent = ''; return; }
    if (k === 'DEL') { var a = i.selectionStart == null ? i.value.length : i.selectionStart; if (a > 0) { i.value = i.value.slice(0, a - 1) + i.value.slice(a); try { i.setSelectionRange(a - 1, a - 1); } catch (e) {} } return; }
    /* après un résultat, un opérateur enchaîne sur « rép » */
    if (this.vientDeCalculer && /^[+\-×÷^²]$/.test(k) && !i.value) this.inserer('rép');
    this.vientDeCalculer = false;
    this.inserer(k);
  };
  Calc.prototype.exe = function () {
    var e = this.inp.value.trim();
    if (!e) return;
    try {
      var v = calculer(e, this.rep), f = format(v);
      this.rep = v; this.res.textContent = '= ' + f; this.res.className = 'calc-res calc-res--ok';
      this.etat.h.push([e, f]); if (this.etat.h.length > 80) this.etat.h.shift();
      this.ecrire(); this.peindre(); this.inp.value = ''; this.vientDeCalculer = true;
    } catch (x) {
      this.res.textContent = x.message || 'Erreur'; this.res.className = 'calc-res calc-res--err';
    }
  };
  Calc.prototype.ecrire = function () { this.ta.value = JSON.stringify(this.etat); this.ta.dispatchEvent(new Event('input', { bubbles: true })); };
  Calc.prototype.effacerHistorique = function () { this.etat = { h: [] }; this.ecrire(); this.peindre(); };
  Calc.prototype.peindre = function () {
    var h = this.etat.h;
    this.hist.innerHTML = h.length ? h.map(function (x) {
      return '<li><span class="calc-h-e">' + esc(x[0]) + '</span> <button type="button" class="calc-h-r" data-calc-reprendre="' + esc(x[1].replace(/ /g, '').replace(/×10\^(-?\d+)/, '×10^($1)')) + '" aria-label="Reprendre le résultat ' + esc(x[1]) + '">= ' + esc(x[1]) + '</button></li>';
    }).join('') : '<li class="calc-h-vide">Tes calculs s’afficheront ici : ils font partie de ton travail.</li>';
    this.hist.scrollTop = this.hist.scrollHeight;
  };

  window.PiCalculatrice = { calculer: calculer, format: format, historiqueHTML: historiqueHTML };
  function demarrer() {
    Array.prototype.forEach.call(doc.querySelectorAll('[data-calc]'), function (s) {
      if (s.__calc) return; s.__calc = new Calc(s);
      var b = s.querySelector('[data-calc-vider]'); if (b) b.addEventListener('click', function () { s.__calc.effacerHistorique(); });
    });
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', demarrer); else demarrer();
})();
