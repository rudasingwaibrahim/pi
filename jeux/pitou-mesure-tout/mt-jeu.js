/* mt-jeu.js — Pitou mesure tout (π Pi, famille F3 « Le Métreur junior ») : réglages du jeu, lancés par le socle commun (kit.js).
   Classes : 6e (M1, M2, M3, M4) et 4e (C). Le programme de 5e et de 3e n'a pas de chapitre de grandeurs couvert par ce jeu. */
(function () {
  'use strict';
  var MT = window.MT;
  var REGLE = '<g transform="rotate(-28 104 84)"><rect x="98" y="42" width="11" height="58" rx="2" fill="#ffd34d" stroke="#7a5a00" stroke-width="2"/><path d="M98 50h4M98 57h6M98 64h4M98 71h6M98 78h4M98 85h6M98 92h4" stroke="#7a5a00" stroke-width="1.5"/></g>';
  PJ.jeu({
    slug: 'pitou-mesure-tout', titre: 'Pitou mesure tout', corps: 'mt',
    classes: ['6e', '4e'], packs: MT.PACKS, niveaux: MT.NIVEAUX, widgets: MT.W, amiDefaut: 'pitou',
    accessoire: REGLE, chronoPlatine: 300, ticF: 1320, gamme: [493.88, 622.25, 739.99, 987.77],
    bravo: ['Bravo&#8239;!', 'Mesure parfaite&#8239;!', 'Pile la bonne longueur&#8239;!', 'Pitou est fier de toi&#8239;!', 'Exact, au millimètre&#8239;!', 'Super, continue&#8239;!', 'Bien calculé&#8239;!'],
    bravoNiveau: 'Pitou se met sur la pointe des pieds pour t’applaudir.',
    motifMedaille: '<rect x="28" y="76" width="64" height="18" rx="3" fill="#ffd34d" stroke="#1d1b3a" stroke-width="3"/><path d="M36 76v7M44 76v5M52 76v7M60 76v5M68 76v7M76 76v5M84 76v7" stroke="#1d1b3a" stroke-width="2.4" stroke-linecap="round"/><path d="M44 66 L60 50 L76 66" fill="none" stroke="#1d1b3a" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>',
    hero: function (nomi) {
      var t = ''; for (var i = 0; i <= 100; i++) { var x = 20 + i * 2.2, l = i % 10 === 0 ? 14 : i % 5 === 0 ? 9 : 5; t += 'M' + x.toFixed(1) + ' 112v' + l; }
      var n = ''; for (var c = 0; c <= 10; c++) n += '<text class="mt-h-n" x="' + (20 + c * 22) + '" y="140" text-anchor="middle">' + c + '</text>';
      return '<svg viewBox="0 0 260 160" aria-hidden="true"><rect class="mt-h-regle" x="10" y="112" width="240" height="38" rx="6"/><path class="mt-h-t" d="' + t + '"/>' + n +
        '<g class="mt-h-nomi" transform="translate(150 4) scale(.78)">' + nomi + '</g><path class="mt-h-fl" d="M20 100 H152"/><path class="mt-h-fl" d="M20 94v12M152 94v12"/><text class="mt-h-c" x="86" y="92" text-anchor="middle">6 cm</text></svg>';
    },
    regles: '<li><b>Fais glisser</b> du bout du doigt&#8239;: la règle, le ruban, le nombre dans le tableau de conversion, le coin du rectangle, les aiguilles de l’horloge, le niveau d’eau.</li>' +
      '<li><b>Touche</b> les côtés d’une figure pour en faire le tour, et les carreaux pour les cocher en comptant.</li>' +
      '<li>Réponds avec le <b>pavé</b>&#8239;: la virgule, la touche π pour une valeur exacte, et l’unité quand on te la demande.</li>' +
      '<li>Le <b>coup de pouce</b> rappelle la méthode du cours. Après chaque erreur, Pitou t’explique.</li>'
  });
}());
