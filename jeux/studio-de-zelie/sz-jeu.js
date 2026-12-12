/* sz-jeu.js — Le Studio de Zélie (π Pi, famille F4 « La Fabrique de données ») : réglages du jeu, lancés par le socle commun (kit.js).
   Classes : 6e (D1 Gestion des données) et 5e (C1 Statistiques, en complément). */
(function () {
  'use strict';
  var SZ = window.SZ;
  var TABLEAU = '<g transform="translate(92 70) rotate(-8)"><rect x="0" y="0" width="30" height="26" rx="3" fill="#fff8ec" stroke="#7a5a00" stroke-width="2"/><rect x="5" y="14" width="5" height="9" fill="#3aa9dd"/><rect x="12.5" y="7" width="5" height="16" fill="#ff5c7a"/><rect x="20" y="11" width="5" height="12" fill="#3fbf7f"/></g>';
  PJ.jeu({
    slug: 'studio-de-zelie', titre: 'Le Studio de Zélie', corps: 'sz',
    classes: ['6e', '5e'], packs: SZ.PACKS, niveaux: SZ.NIVEAUX, widgets: SZ.W, amiDefaut: 'zelie',
    accessoire: TABLEAU, chronoPlatine: 300, ticF: 1180, gamme: [587.33, 739.99, 880, 1174.66],
    bravo: ['Bravo&#8239;!', 'Bien lu&#8239;!', 'Zélie l’a vu d’en haut&#8239;: c’est juste&#8239;!', 'Les données parlent&#8239;!', 'Exact&#8239;!', 'Super, continue&#8239;!', 'Parfait&#8239;!'],
    bravoNiveau: 'Zélie tend le cou pour t’applaudir.',
    motifMedaille: '<rect x="34" y="88" width="12" height="16" fill="#3aa9dd" stroke="#1d1b3a" stroke-width="2.5"/><rect x="54" y="68" width="12" height="36" fill="#ff5c7a" stroke="#1d1b3a" stroke-width="2.5"/><rect x="74" y="78" width="12" height="26" fill="#3fbf7f" stroke="#1d1b3a" stroke-width="2.5"/><path d="M30 104 H92" stroke="#1d1b3a" stroke-width="3" stroke-linecap="round"/>',
    hero: function (nomi) {
      var b = [[24, 46], [56, 78], [88, 30], [120, 62]], c = ['#3aa9dd', '#ff5c7a', '#ffd34d', '#3fbf7f'], s = '';
      b.forEach(function (x, i) { s += '<rect class="sz-h-b" x="' + x[0] + '" y="' + (140 - x[1]) + '" width="24" height="' + x[1] + '" fill="' + c[i] + '"/>'; });
      return '<svg viewBox="0 0 260 160" aria-hidden="true"><path class="sz-h-ax" d="M14 20V140H160"/>' + s +
        '<g class="sz-h-cam"><circle cx="212" cy="46" r="32" fill="#ffd34d"/><path d="M212 46V14A32 32 0 0 1 244 46Z" fill="#3aa9dd"/><path d="M212 46H244A32 32 0 0 1 212 78Z" fill="#ff5c7a"/></g>' +
        '<g class="sz-h-nomi" transform="translate(158 66) scale(.6)">' + nomi + '</g></svg>';
    },
    regles: '<li><b>Touche</b> les données pour les barrer, les cases d’un tableau pour répondre, les barres et les points d’un graphique.</li>' +
      '<li><b>Fais glisser</b> du bout du doigt&#8239;: le haut des barres, les rayons du diagramme circulaire sur le rapporteur, la ligne de la moyenne.</li>' +
      '<li>Réponds avec le <b>pavé</b> quand il faut un nombre. Les boutons ± règlent finement.</li>' +
      '<li>Le <b>coup de pouce</b> rappelle la méthode du cours. Après chaque erreur, Zélie t’explique.</li>'
  });
}());
