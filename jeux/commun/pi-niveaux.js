/* jeux/commun/pi-niveaux.js — π Pi : niveaux jouables dans la copie d'un jeu de Sigma Arcade servie par Pi.
   Fichier généré par /home/claude/coord/pi-jeux-sync.py (source : coord/pi-jeux-src/pi-niveaux.js). Ne pas modifier dans le dépôt Pi.
   Réglage posé par la page du jeu, avant ce script :
     window.PI_JEU = { jeu, base (0 ou 1), niveaux: [n…] (vide = tous), classes: { "5e": [n…], … }, natif, cacher: [{ sel, sauf: ["3e"] }] }
   - Classe active : ?classe=5e dans l'adresse, sinon la classe choisie sur la page Jeux (localStorage « pi-jeux-classe »),
     si le jeu la propose ; sinon aucune (tous les niveaux de collège du jeu).
   - Niveaux comptés (épreuves, médailles) : ceux de la classe active, sinon tous les niveaux de collège du jeu.
     Médailles rangées sous « <jeu>@<classe> » dans le passeport (une médaille de 5e n'est pas une médaille de 3e).
   - Niveaux affichés : les niveaux comptés, réduits encore par ?niveaux=1-3,5 (lien d'un chapitre). ?niveau=N ouvre le niveau N.
   - Onglets annexes (Au tableau, Les pièges, Labo…) : retirés quand ils montrent d'autres niveaux (liste « cacher » de _data/jeux.yml).
   - Aucune donnée envoyée : tout reste dans le navigateur. */
(function () {
  'use strict';
  var C = window.PI_JEU || {}, TOUS = (C.niveaux || []).slice(), base = C.base === 1 ? 1 : 0, CL = C.classes || {};
  function parse(s) {
    var o = [];
    String(s || '').split(',').forEach(function (p) {
      var m = /^\s*(\d+)\s*(?:-\s*(\d+))?\s*$/.exec(p); if (!m) return;
      var a = +m[1], b = m[2] ? +m[2] : a; for (var k = Math.min(a, b); k <= Math.max(a, b) && k < 100; k++) o.push(k);
    });
    return o;
  }
  var q = null; try { q = new URLSearchParams(location.search); } catch (e) {}
  var cu = q && q.get('classe'), mem = null; try { mem = localStorage.getItem('pi-jeux-classe'); } catch (e) {}
  var classe = cu && CL[cu] ? cu : (mem && CL[mem] ? mem : null);
  var actif = TOUS.length > 0;
  var A = classe ? CL[classe].slice() : TOUS.slice();
  var V = A.slice();
  if (q && q.get('niveaux')) { var w = parse(q.get('niveaux')).filter(function (n) { return !actif || A.indexOf(n) >= 0; }); if (w.length) V = w; }
  A.sort(function (x, y) { return x - y; }); V.sort(function (x, y) { return x - y; });
  function okA(n) { return !actif || A.indexOf(+n) >= 0; }          // niveau compté pour les épreuves et les médailles
  function okV(n) { return !actif || V.indexOf(+n) >= 0; }          // niveau affiché
  function next(n) { for (var i = 0; i < V.length; i++) if (V[i] > n) return V[i]; return null; }
  function lvOf(b) { var v = b.getAttribute('data-l'); if (!/^\d+$/.test(v || '')) return null; return +v + (base === 0 ? 1 : 0); }
  var SEL = '#lv button[data-l],#lvls button[data-l],#tb-l button[data-l]';
  function btn(n) { var bs = document.querySelectorAll(SEL); for (var i = 0; i < bs.length; i++) if (lvOf(bs[i]) === n) return bs[i]; return null; }
  function go(n) { var b = n && btn(n); if (b) b.click(); return !!b; }
  var CACHE = (C.cacher || []).filter(function (c) { return !(c.sauf && classe && c.sauf.indexOf(classe) >= 0); }).map(function (c) { return c.sel; }).join(',');
  function masquer(e) { if (!e.hidden) { e.hidden = true; e.setAttribute('aria-hidden', 'true'); if (e.tabIndex >= 0 || e.tagName === 'BUTTON') e.tabIndex = -1; } }
  var busy = false;
  function apply() {
    if (busy) return; busy = true;
    var redirect = null;
    if (actif) {
      var bs = document.querySelectorAll(SEL);
      for (var i = 0; i < bs.length; i++) {
        var b = bs[i], n = lvOf(b); if (n === null) continue;
        if (!okV(n)) { masquer(b); if (b.getAttribute('aria-pressed') === 'true') redirect = next(n) || V[0]; }
      }
      [].forEach.call(document.querySelectorAll('#lv .grp'), function (g) {   // titre de groupe sans niveau affiché dessous (Cartographe)
        for (var x = g.nextElementSibling; x && !x.classList.contains('grp'); x = x.nextElementSibling) if (x.tagName === 'BUTTON' && !x.hidden && /^\d+$/.test(x.getAttribute('data-l') || '')) return;
        masquer(g);
      });
    }
    if (CACHE) [].forEach.call(document.querySelectorAll(CACHE), function (e) {
      masquer(e);
      if (e.getAttribute('aria-selected') === 'true' || e.getAttribute('aria-pressed') === 'true') {    // onglet retiré mais ouvert : retour au premier onglet visible
        var t = e.parentNode && [].filter.call(e.parentNode.querySelectorAll('[role="tab"],button[data-l]'), function (x) { return !x.hidden; })[0];
        if (t) setTimeout(function () { t.click(); }, 0);
      }
    });
    busy = false;
    if (redirect) setTimeout(function () { go(redirect); }, 0);
  }
  window.PiNiveaux = {
    actif: actif, okA: okA, okV: okV, next: next, go: go, classe: classe, jeu: C.jeu,
    cle: actif && classe ? C.jeu + '@' + classe : C.jeu,
    liste: function () { return V.slice(); }, medailles: function () { return A.slice(); }, filtre: !!(q && q.get('niveaux'))
  };
  function start() {
    apply();
    if (actif || CACHE) {
      var mo = new MutationObserver(function () { apply(); });
      mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-pressed', 'aria-selected'] });
    }
    var n = q && parseInt(q.get('niveau'), 10);
    if (n && okV(n) && !C.natif) setTimeout(function () { go(n); }, 60);
  }
  if (document.readyState === 'complete') start(); else window.addEventListener('load', start);
}());
