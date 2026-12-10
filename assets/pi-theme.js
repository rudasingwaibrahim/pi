/* assets/pi-theme.js — π Pi : bouton soleil / lune (mode jour ou nuit).
   Même logique que Σ Sigma (attribut data-theme sur <html>, choix mémorisé), clé propre à Pi : localStorage « pi-theme ».
   - Le petit script en tête de _layouts/pi.html a déjà posé data-theme avant l'affichage (pas de flash).
   - Tant que l'élève n'a rien choisi, Pi suit le réglage de l'appareil, y compris s'il change pendant la visite.
   - Pendant la bascule, la classe « pi-bascule » adoucit le changement de couleurs (coupé si prefers-reduced-motion, voir pi-theme.css). */
(function () {
  'use strict';
  var d = document, html = d.documentElement, CLE = 'pi-theme', btn = d.getElementById('pi-theme');
  var sys = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function lire() { try { var t = localStorage.getItem(CLE); return t === 'light' || t === 'dark' ? t : null; } catch (e) { return null; } }
  function actuel() { return html.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }
  function poser(t, anime) {
    if (anime) {
      html.classList.add('pi-bascule');
      clearTimeout(poser.t); poser.t = setTimeout(function () { html.classList.remove('pi-bascule'); }, 650);
    }
    html.setAttribute('data-theme', t);
    [].forEach.call(d.querySelectorAll('meta[name="theme-color"]'), function (m) { m.content = t === 'dark' ? '#16132b' : '#fff8ec'; });
    if (btn) {
      btn.setAttribute('aria-pressed', t === 'dark' ? 'true' : 'false');
      btn.title = t === 'dark' ? 'Mode nuit activé : revenir au mode jour' : 'Mode jour activé : passer au mode nuit';
    }
    try { d.dispatchEvent(new CustomEvent('pi-theme', { detail: { theme: t } })); } catch (e) {}
  }
  poser(actuel(), false);
  if (btn) btn.addEventListener('click', function () {
    var t = actuel() === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(CLE, t); } catch (e) { /* stockage indisponible : le choix vaut pour cette page */ }
    poser(t, true);
  });
  function suivre(e) { if (!lire()) poser(e.matches ? 'dark' : 'light', true); }
  if (sys) { if (sys.addEventListener) sys.addEventListener('change', suivre); else if (sys.addListener) sys.addListener(suivre); }
  /* Autre onglet de Pi : même thème partout. */
  window.addEventListener('storage', function (e) { if (e.key === CLE) { var t = lire(); poser(t || (sys && sys.matches ? 'dark' : 'light'), true); } });
}());
