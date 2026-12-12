/* assets/pi-activites.js — page /activites/ de π Pi : onglets de classe (6e / 5e / 4e / 3e) et filtre par outil.
   Classe mémorisée sur l'appareil (localStorage « pi-activites-classe », sinon « pi-jeux-classe » de la salle de jeux).
   Rien n'est envoyé. Sans JavaScript, toutes les classes restent affichées l'une sous l'autre. */
(function () {
  'use strict';
  var d = document;
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  var onglets = [].slice.call(d.querySelectorAll('[data-pa-classe]')), barre = d.querySelector('[data-pa-onglets]'), filtre = d.querySelector('[data-pa-filtre]');
  var panneaux = {}; [].forEach.call(d.querySelectorAll('[data-pa-panneau]'), function (p) { panneaux[p.getAttribute('data-pa-panneau')] = p; });
  if (!barre || !onglets.length) return;
  var outil = 'tous', classe = null;
  function appliquerFiltre() {
    Object.keys(panneaux).forEach(function (k) {
      var p = panneaux[k], vus = 0;
      [].forEach.call(p.querySelectorAll('[data-pa-chapitre]'), function (s) {
        var n = 0;
        [].forEach.call(s.querySelectorAll('[data-pa-outil]'), function (a) { var ok = outil === 'tous' || a.getAttribute('data-pa-outil') === outil; a.hidden = !ok; if (ok) n++; });
        s.hidden = n === 0; vus += n;
      });
      var aucun = p.querySelector('[data-pa-aucun]'); if (aucun) aucun.hidden = vus > 0 || !p.querySelector('[data-pa-chapitre]');
    });
  }
  function choisir(c, focus) {
    if (!panneaux[c]) return;
    classe = c; lsSet('pi-activites-classe', c);
    onglets.forEach(function (b) { var on = b.getAttribute('data-pa-classe') === c; b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); });
    Object.keys(panneaux).forEach(function (k) { panneaux[k].hidden = k !== c; });
  }
  barre.hidden = false; if (filtre) filtre.hidden = false;
  d.documentElement.classList.add('pa-js');
  onglets.forEach(function (b, i) {
    b.addEventListener('click', function () { choisir(b.getAttribute('data-pa-classe')); });
    b.addEventListener('keydown', function (e) {
      var k = e.key, j = k === 'ArrowRight' ? i + 1 : k === 'ArrowLeft' ? i - 1 : k === 'Home' ? 0 : k === 'End' ? onglets.length - 1 : null;
      if (j === null) return; e.preventDefault(); j = (j + onglets.length) % onglets.length; choisir(onglets[j].getAttribute('data-pa-classe'), true);
    });
  });
  if (filtre) [].forEach.call(filtre.querySelectorAll('[data-pa-f]'), function (b) {
    b.addEventListener('click', function () {
      outil = b.getAttribute('data-pa-f');
      [].forEach.call(filtre.querySelectorAll('[data-pa-f]'), function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      appliquerFiltre();
    });
  });
  var depart = lsGet('pi-activites-classe') || lsGet('pi-jeux-classe');
  choisir(panneaux[depart] ? depart : onglets[0].getAttribute('data-pa-classe'));
})();
