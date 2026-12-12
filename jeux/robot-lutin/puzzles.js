/* jeux/robot-lutin/puzzles.js — π Pi : les puzzles de « Boulon, le robot-lutin » (famille F5).
   Repère de la scène : celui du lutin du carnet (pi-lutin.js) : x de −240 à 240, y de −180 à 180, en pas ;
   direction 90 = vers la droite, 0 = vers le haut, −90 = vers la gauche, 180 = vers le bas.
   Les cases du jardin mesurent 40 pas ; leurs centres ont des coordonnées multiples de 40 (x de −200 à 200, y de −160 à 160).

   Un puzzle :
     n, titre, notion (mot du cours), consigne, astuce
     depart {x, y, dir} · base [x, y] (dalle d'arrivée, facultative) · lanternes [[x, y]…] (toutes à allumer en passant)
     buissons [[x, y]…] · couloir [[x, y]…] (sommets d'un chemin : haie automatique tout autour)
     modele [[x1, y1, x2, y2]…] (dessin à reproduire avec le stylo, ni plus ni moins)
     question : bloc « demander … et attendre » posé d'avance (non compté) ; tests [{ reponse, depart, base, dire, modele }…]
     palette : blocs proposés · o : options des champs (angles, rep = variables utilisables dans un champ nombre, vars, cond = termes
       de gauche d'une condition, compose = et / ou / non, phrases pour « dire », defs = nom du bloc à définir)
     prerempli : script de départ (puzzles « Répare… ») · exige : blocs obligatoires
     solution : solution de Kamé, écrite avec les mots exacts des blocs (même syntaxe que le carnet) ; cible : son nombre de blocs ;
     max : nombre de blocs autorisé ; par : temps (s) visé pour la médaille de Platine.
   Programmes officiels : 6e (arrêté du 10 avril 2025), cycle 4 (arrêté du 18 février 2026, BO n° 10 du 5 mars 2026) ;
   cours des chapitres 6e I1, 5e E1, 4e E1, 3e E1 de Pi. Aucun bloc hors du cours de la classe. */
(function () {
  'use strict';
  function carre(x, y, c, sens) {          // carré de côté c, départ (x ; y) vers la droite, tournant à gauche (sens 1) ou à droite (−1)
    var s = sens || 1; return [[x, y, x + c, y], [x + c, y, x + c, y + s * c], [x + c, y + s * c, x, y + s * c], [x, y + s * c, x, y]];
  }
  function rect(x, y, l, h) { return [[x, y, x + l, y], [x + l, y, x + l, y + h], [x + l, y + h, x, y + h], [x, y + h, x, y]]; }
  function chemin(pts) { var o = []; for (var i = 1; i < pts.length; i++) o.push([pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]]); return o; }
  function hexagone(x, y, c) {             // départ vers la droite, « tourner ↻ de 60 degrés » à chaque sommet
    var pts = [[x, y]], d = 90;
    for (var i = 0; i < 6; i++) { var a = (90 - d) * Math.PI / 180, p = pts[pts.length - 1]; pts.push([p[0] + c * Math.cos(a), p[1] + c * Math.sin(a)]); d += 60; }
    return chemin(pts);
  }
  function grenouille(x, y, c) {           // cours 6e I1 : Répéter 4 fois « Avancer, ↺, Avancer, ↻, Avancer, ↻ »
    var pts = [[x, y]], d = 90, seq = [0, -1, 0, 1, 0, 1];
    for (var k = 0; k < 4; k++) seq.forEach(function (s) {
      if (s === 0) { var a = (90 - d) * Math.PI / 180, p = pts[pts.length - 1]; pts.push([Math.round(p[0] + c * Math.cos(a)), Math.round(p[1] + c * Math.sin(a))]); }
      else d += 90 * s;
    });
    return chemin(pts);
  }
  function creneaux(x, y, c, n) {
    var pts = [[x, y]];
    for (var k = 0; k < n; k++) { var b = x + 2 * c * k; pts.push([b + c, y], [b + c, y + c], [b + 2 * c, y + c], [b + 2 * c, y]); }
    return chemin(pts);
  }
  function escalier(x, y, n) { var p = [[x, y]]; for (var k = 0; k < n; k++) { p.push([x + 40 * (k + 1), y + 40 * k], [x + 40 * (k + 1), y + 40 * (k + 1)]); } return p; }
  var DIRS = [90, 0, -90, 180];

  var PACKS = {
    /* ───────────── 6e · I1 Initiation informatique : séquence, déplacements absolus et relatifs, répéter ───────────── */
    '6e': {
      chapitre: 'I1 · Initiation informatique',
      intro: 'Séquences d’instructions, déplacements absolus et relatifs, et la boucle « répéter ».',
      puzzles: [
        { n: 1, titre: 'Premiers pas', notion: 'une instruction',
          consigne: 'Boulon doit rejoindre sa base, la dalle à damier. Une case du jardin mesure 40 pas.',
          astuce: 'Compte les cases entre Boulon et la base, puis multiplie par 40 : c’est le nombre de pas.',
          depart: { x: -120, y: 0, dir: 90 }, base: [40, 0], buissons: [[-120, 80], [80, -80], [160, 120]],
          palette: ['avancer'], o: {},
          solution: 'avancer de 160 pas', cible: 1, max: 3, par: 60 },
        { n: 2, titre: 'Le virage', notion: 'déplacement relatif',
          consigne: 'Allume la lanterne, puis rentre à la base. « Tourner » dépend de l’endroit où Boulon regarde.',
          astuce: 'Arrivé à la lanterne, Boulon regarde vers la droite : pour monter, il tourne d’un quart de tour vers la gauche (↺).',
          depart: { x: -160, y: -120, dir: 90 }, lanternes: [[0, -120]], base: [0, 80], buissons: [[-80, 40], [120, -40], [-200, 120]],
          palette: ['avancer', 'droite', 'gauche'], o: { angles: [90] },
          solution: 'avancer de 160 pas\ntourner ↺ de 90 degrés\navancer de 200 pas', cible: 3, max: 5, par: 75 },
        { n: 3, titre: 'La boussole', notion: 'déplacement absolu',
          consigne: '« S’orienter à » ne dépend pas de l’endroit où Boulon regarde : 90 vers la droite, 0 vers le haut, −90 vers la gauche, 180 vers le bas.',
          astuce: 'Descends d’abord jusqu’à la lanterne (s’orienter à 180), puis file vers la droite (s’orienter à 90).',
          depart: { x: -160, y: 120, dir: 90 }, lanternes: [[-160, -80]], base: [80, -80],
          buissons: [[-120, 120], [-80, 120], [-40, 120], [-80, 40], [0, 40], [0, 0], [-80, -160], [120, 40]],
          palette: ['orienter', 'avancer'], o: {},
          solution: 's\'orienter à 180\navancer de 200 pas\ns\'orienter à 90\navancer de 240 pas', cible: 4, max: 6, par: 90 },
        { n: 4, titre: 'Le labyrinthe', notion: 'séquence d’instructions',
          consigne: 'Suis l’allée entre les haies, allume les deux lanternes et rentre à la base. Attention : les instructions s’exécutent dans l’ordre !',
          astuce: 'Note sur un brouillon chaque morceau d’allée (combien de cases ?) et chaque virage (à droite ou à gauche ?).',
          depart: { x: -200, y: -160, dir: 90 }, couloir: [[-200, -160], [-120, -160], [-120, 0], [0, 0], [0, -80], [120, -80]],
          lanternes: [[-120, 0], [0, -80]], base: [120, -80],
          palette: ['avancer', 'droite', 'gauche'], o: { angles: [90] },
          solution: 'avancer de 80 pas\ntourner ↺ de 90 degrés\navancer de 160 pas\ntourner ↻ de 90 degrés\navancer de 120 pas\ntourner ↻ de 90 degrés\navancer de 80 pas\ntourner ↺ de 90 degrés\navancer de 120 pas',
          cible: 9, max: 11, par: 150 },
        { n: 5, titre: 'L’escalier', notion: 'répéter',
          consigne: 'Monte l’escalier marche par marche jusqu’à la base. Tu n’as que 7 blocs : la boucle « répéter … fois » va t’aider.',
          astuce: 'Une marche : avancer de 40 pas, tourner ↺, avancer de 40 pas, tourner ↻. Combien de marches ?',
          depart: { x: -200, y: -160, dir: 90 }, couloir: escalier(-200, -160, 5), lanternes: [[-120, -80], [-40, 0]], base: [0, 40],
          palette: ['avancer', 'droite', 'gauche', 'repeter'], o: { angles: [90] },
          solution: 'répéter 5 fois\n  avancer de 40 pas\n  tourner ↺ de 90 degrés\n  avancer de 40 pas\n  tourner ↻ de 90 degrés\nfin',
          cible: 5, max: 7, par: 120 },
        { n: 6, titre: 'Le carré de lumière', notion: 'répéter et stylo',
          consigne: 'Pose le stylo et trace le carré en pointillés, sans trait en trop. Côté : 3 cases.',
          astuce: 'Un côté, puis un quart de tour… quatre fois de suite. Le stylo se pose avant de partir.',
          depart: { x: -80, y: -80, dir: 90 }, modele: carre(-80, -80, 120, 1),
          palette: ['stylo', 'avancer', 'droite', 'gauche', 'repeter'], o: { angles: [90] },
          solution: 'stylo en position d\'écriture\nrépéter 4 fois\n  avancer de 120 pas\n  tourner ↺ de 90 degrés\nfin',
          cible: 4, max: 6, par: 90 },
        { n: 7, titre: 'Le motif de la grenouille', notion: 'répéter une séquence',
          consigne: 'Le motif du cours ! Trace le dessin en pointillés : un même morceau de chemin, répété. Une case : 40 pas.',
          astuce: 'Le morceau qui se répète : avancer, tourner ↺, avancer, tourner ↻, avancer, tourner ↻. Combien de fois pour revenir au départ ?',
          depart: { x: -40, y: 0, dir: 90 }, modele: grenouille(-40, 0, 40),
          palette: ['stylo', 'avancer', 'droite', 'gauche', 'repeter'], o: { angles: [90] },
          solution: 'stylo en position d\'écriture\nrépéter 4 fois\n  avancer de 40 pas\n  tourner ↺ de 90 degrés\n  avancer de 40 pas\n  tourner ↻ de 90 degrés\n  avancer de 40 pas\n  tourner ↻ de 90 degrés\nfin',
          cible: 8, max: 10, par: 150 },
        { n: 8, titre: 'Les créneaux', notion: 'répéter une séquence',
          consigne: 'Trace le mur du château avec ses quatre créneaux. Repère le morceau qui se répète !',
          astuce: 'Un créneau : avancer, tourner ↺, avancer, tourner ↻, avancer, tourner ↻, avancer, tourner ↺. Chaque trait mesure 40 pas.',
          depart: { x: -160, y: -40, dir: 90 }, modele: creneaux(-160, -40, 40, 4),
          palette: ['stylo', 'avancer', 'droite', 'gauche', 'repeter'], o: { angles: [90] },
          solution: 'stylo en position d\'écriture\nrépéter 4 fois\n  avancer de 40 pas\n  tourner ↺ de 90 degrés\n  avancer de 40 pas\n  tourner ↻ de 90 degrés\n  avancer de 40 pas\n  tourner ↻ de 90 degrés\n  avancer de 40 pas\n  tourner ↺ de 90 degrés\nfin',
          cible: 10, max: 12, par: 180 }
      ]
    },

    /* ───────────── 5e · E1 La pensée informatique : coordonnées, orientation, entrées et sorties, variables, répéter ───────────── */
    '5e': {
      chapitre: 'E1 · La pensée informatique',
      intro: 'Coordonnées de la scène, orientation, entrées et sorties, formules avec une variable, et la boucle « répéter ».',
      puzzles: [
        { n: 1, titre: 'Le saut de puce', notion: 'coordonnées',
          consigne: '« Aller à x: … y: … » fait sauter Boulon directement à un point de la scène. Allume la lanterne, puis saute sur la base. Touche la scène pour lire les coordonnées d’une case.',
          astuce: 'Lis d’abord l’abscisse x (horizontale), puis l’ordonnée (verticale). Le centre de la scène est le point (0 ; 0).',
          depart: { x: 0, y: 0, dir: 90 }, lanternes: [[120, 80]], base: [-80, -120], buissons: [[40, 40], [-40, -40], [80, -80], [-120, 80]],
          palette: ['aller'], o: {},
          solution: 'aller à x: 120 y: 80\naller à x: -80 y: -120', cible: 2, max: 3, par: 75 },
        { n: 2, titre: 'Les quatre coins', notion: 'coordonnées',
          consigne: 'Trois lanternes et la base aux quatre coins du jardin : un saut pour chacune !',
          astuce: 'À gauche du centre, x est négatif ; en dessous, y est négatif.',
          depart: { x: 0, y: 0, dir: 90 }, lanternes: [[-160, 120], [160, 120], [160, -120]], base: [-160, -120], buissons: [[0, 80], [0, -80], [-80, 0], [80, 0]],
          palette: ['aller'], o: {},
          solution: 'aller à x: -160 y: 120\naller à x: 160 y: 120\naller à x: 160 y: -120\naller à x: -160 y: -120', cible: 4, max: 5, par: 100 },
        { n: 3, titre: 'Les quatre directions', notion: 's’orienter',
          consigne: 'Cette fois, pas de saut : oriente Boulon puis fais-le avancer. 90 vers la droite, 0 vers le haut, −90 vers la gauche, 180 vers le bas.',
          astuce: 'Monte de 120 pas jusqu’à la lanterne, puis va vers la gauche de 160 pas.',
          depart: { x: 0, y: 0, dir: 90 }, lanternes: [[0, 120]], base: [-160, 120], buissons: [[40, 0], [-40, 40], [-80, 80], [-160, 40]],
          palette: ['orienter', 'avancer'], o: {},
          solution: 's\'orienter à 0\navancer de 120 pas\ns\'orienter à -90\navancer de 160 pas', cible: 4, max: 6, par: 90 },
        { n: 4, titre: 'Le carré à sa place', notion: 'coordonnées et répéter',
          consigne: 'Trace le carré en pointillés. Son coin en bas à gauche est le point (−160 ; −40). Pas de trait en trop !',
          astuce: 'Saute d’abord au coin (le stylo est relevé), pose le stylo, puis répète « avancer, tourner ↺ ».',
          depart: { x: 0, y: 0, dir: 90 }, modele: carre(-160, -40, 120, 1),
          palette: ['aller', 'stylo', 'avancer', 'droite', 'gauche', 'repeter'], o: { angles: [90] },
          solution: 'aller à x: -160 y: -40\nstylo en position d\'écriture\nrépéter 4 fois\n  avancer de 120 pas\n  tourner ↺ de 90 degrés\nfin',
          cible: 5, max: 7, par: 120 },
        { n: 5, titre: 'Le rectangle', notion: 'répéter',
          consigne: 'Trace le rectangle : 200 pas de long, 120 pas de haut. La boucle te fait gagner des blocs.',
          astuce: 'Un long côté, un quart de tour, un petit côté, un quart de tour : cette séquence revient 2 fois.',
          depart: { x: -120, y: -80, dir: 90 }, modele: rect(-120, -80, 200, 120),
          palette: ['stylo', 'avancer', 'droite', 'gauche', 'repeter'], o: { angles: [90] },
          solution: 'stylo en position d\'écriture\nrépéter 2 fois\n  avancer de 200 pas\n  tourner ↺ de 90 degrés\n  avancer de 120 pas\n  tourner ↺ de 90 degrés\nfin',
          cible: 6, max: 8, par: 120 },
        { n: 6, titre: 'Le code de la porte', notion: 'variable et formule',
          consigne: 'La porte demande un nombre. Programme de calcul : multiplier le nombre par 2, ajouter 5, multiplier le résultat par 4. Boulon doit dire le résultat, quel que soit le nombre choisi.',
          astuce: 'Range la réponse multipliée par 2 dans « ma variable », puis transforme « ma variable » étape par étape avant de la dire.',
          depart: { x: 0, y: -40, dir: 90 }, porte: [0, 40],
          question: 'Choisis un nombre.', tests: [{ reponse: '3', dire: '44' }, { reponse: '7', dire: '76' }, { reponse: '10', dire: '100' }, { reponse: '0', dire: '20' }],
          palette: ['mettre', 'dire'], o: { vars: ['ma variable'], termes: ['réponse', 'ma variable'], dire: ['ma variable', 'réponse'] },
          solution: 'mettre ma variable à réponse * 2\nmettre ma variable à ma variable + 5\nmettre ma variable à ma variable * 4\ndire ma variable',
          cible: 4, max: 6, par: 150 },
        { n: 7, titre: 'Combien de cases ?', notion: 'entrée et sortie',
          consigne: 'On répond à Boulon un nombre de cases (l’entrée) ; il doit avancer d’autant de cases (la sortie). Une case : 40 pas.',
          astuce: 'Le nombre de pas, c’est la réponse multipliée par 40 : range-le dans « ma variable », puis avance de « ma variable ».',
          depart: { x: -200, y: 0, dir: 90 }, buissons: [[-120, 80], [40, -80], [120, 80]],
          question: 'Combien de cases ?', tests: [{ reponse: '2', base: [-120, 0] }, { reponse: '5', base: [0, 0] }, { reponse: '7', base: [80, 0] }],
          palette: ['mettre', 'avancer'], o: { vars: ['ma variable'], termes: ['réponse', 'ma variable'], rep: ['ma variable'] },
          solution: 'mettre ma variable à réponse * 40\navancer de ma variable pas', cible: 2, max: 4, par: 90 },
        { n: 8, titre: 'Le carré sur mesure', notion: 'variable et répéter',
          consigne: 'On donne à Boulon la longueur du côté, en cases. Il doit tracer ce carré, quelle que soit la longueur choisie.',
          astuce: 'Calcule d’abord le côté en pas (réponse × 40) dans « ma variable », puis répète 4 fois « avancer de ma variable, tourner ↺ ».',
          depart: { x: -120, y: -120, dir: 90 },
          question: 'Côté du carré, en cases ?', tests: [{ reponse: '2', modele: carre(-120, -120, 80, 1) }, { reponse: '4', modele: carre(-120, -120, 160, 1) }, { reponse: '3', modele: carre(-120, -120, 120, 1) }],
          palette: ['mettre', 'stylo', 'avancer', 'droite', 'gauche', 'repeter'], o: { angles: [90], vars: ['ma variable'], termes: ['réponse', 'ma variable'], rep: ['ma variable'] },
          solution: 'mettre ma variable à réponse * 40\nstylo en position d\'écriture\nrépéter 4 fois\n  avancer de ma variable pas\n  tourner ↺ de 90 degrés\nfin',
          cible: 5, max: 7, par: 150 }
      ]
    },

    /* ───────────── 4e · E1 : conditions simples, instructions conditionnelles, variable, modifier un programme ───────────── */
    '4e': {
      chapitre: 'E1 · La pensée informatique',
      intro: 'Conditions simples, « si … alors … sinon … », variables, et programmes à réparer.',
      puzzles: [
        { n: 1, titre: 'Le mot de passe', notion: 'si … alors … sinon …',
          consigne: 'La porte pose une question. Si la réponse est 56, Boulon dit « Bravo ! », sinon il dit « Essaie encore ! ».',
          astuce: 'La condition « réponse = 56 » est vraie ou fausse : la partie « alors » ou la partie « sinon » est exécutée.',
          depart: { x: 0, y: -40, dir: 90 }, porte: [0, 40],
          question: 'Combien font 7 * 8 ?', tests: [{ reponse: '56', dire: 'Bravo !' }, { reponse: '54', dire: 'Essaie encore !' }, { reponse: '65', dire: 'Essaie encore !' }],
          palette: ['si', 'sinon', 'dire'], o: { cond: ['réponse'], phrases: ['Bravo !', 'Essaie encore !'] },
          solution: 'si réponse = 56 alors\n  dire Bravo !\nsinon\n  dire Essaie encore !\nfin', cible: 3, max: 4, par: 90 },
        { n: 2, titre: 'Les deux portes', notion: 'condition simple',
          consigne: 'Si le nombre choisi est plus grand que 10, Boulon passe la porte du haut ; sinon, celle du bas.',
          astuce: 'Choisis l’orientation dans le « si … alors … sinon … », puis un seul « avancer » après, pour les deux cas.',
          depart: { x: 0, y: 0, dir: 90 }, portes: [[0, 120], [0, -120]], buissons: [[-80, 120], [80, 120], [-80, -120], [80, -120]],
          question: 'Choisis un nombre.', tests: [{ reponse: '3', base: [0, -120] }, { reponse: '12', base: [0, 120] }, { reponse: '10', base: [0, -120] }, { reponse: '25', base: [0, 120] }],
          palette: ['si', 'sinon', 'orienter', 'avancer'], o: { cond: ['réponse'] },
          solution: 'si réponse > 10 alors\n  s\'orienter à 0\nsinon\n  s\'orienter à 180\nfin\navancer de 120 pas', cible: 4, max: 6, par: 120 },
        { n: 3, titre: 'Pair ou impair', notion: 'modulo',
          consigne: 'Un nombre pair envoie Boulon à droite, un nombre impair à gauche. Indice du cours : « modulo » donne le reste de la division euclidienne.',
          astuce: 'Un nombre est pair quand le reste de sa division par 2 vaut 0 : « réponse modulo 2 = 0 ».',
          depart: { x: 0, y: 0, dir: 0 }, portes: [[120, 0], [-120, 0]], buissons: [[0, 80], [0, -80], [120, 80], [-120, -80]],
          question: 'Choisis un nombre entier.', tests: [{ reponse: '7', base: [-120, 0] }, { reponse: '4', base: [120, 0] }, { reponse: '13', base: [-120, 0] }, { reponse: '10', base: [120, 0] }],
          palette: ['si', 'sinon', 'orienter', 'avancer'], o: { cond: ['réponse', 'réponse modulo 2'] },
          solution: 'si réponse modulo 2 = 0 alors\n  s\'orienter à 90\nsinon\n  s\'orienter à -90\nfin\navancer de 120 pas', cible: 4, max: 6, par: 120 },
        { n: 4, titre: 'Les trois portes', notion: 'deux conditions',
          consigne: 'Moins de 10 : porte de gauche. Exactement 10 : porte du haut. Plus de 10 : porte de droite.',
          astuce: 'Oriente d’abord Boulon vers le haut, puis corrige avec deux « si … alors » (un pour « < 10 », un pour « > 10 »).',
          depart: { x: 0, y: 0, dir: 90 }, portes: [[-120, 0], [0, 120], [120, 0]], buissons: [[0, -80], [-120, 80], [120, 80]],
          question: 'Choisis un nombre.', tests: [{ reponse: '4', base: [-120, 0] }, { reponse: '10', base: [0, 120] }, { reponse: '17', base: [120, 0] }, { reponse: '9', base: [-120, 0] }, { reponse: '11', base: [120, 0] }],
          palette: ['si', 'sinon', 'orienter', 'avancer'], o: { cond: ['réponse'] },
          solution: 's\'orienter à 0\nsi réponse < 10 alors\n  s\'orienter à -90\nfin\nsi réponse > 10 alors\n  s\'orienter à 90\nfin\navancer de 120 pas', cible: 6, max: 8, par: 180 },
        { n: 5, titre: 'La spirale', notion: 'variable qui change',
          consigne: 'Trace la spirale : chaque trait est plus long de 40 pas que le précédent. La variable « côté » va grandir pendant le programme.',
          astuce: 'Mets « côté » à 40 au début. Dans la boucle : avancer de côté, tourner ↺, ajouter 40 à côté.',
          depart: { x: 0, y: 0, dir: 90 }, modele: chemin([[0, 0], [40, 0], [40, 80], [-80, 80], [-80, -80], [120, -80], [120, 160]]),
          palette: ['mettre', 'ajouter', 'stylo', 'avancer', 'droite', 'gauche', 'repeter'], o: { angles: [90], vars: ['côté'], termes: ['côté'], rep: ['côté'] },
          solution: 'mettre côté à 40\nstylo en position d\'écriture\nrépéter 6 fois\n  avancer de côté pas\n  tourner ↺ de 90 degrés\n  ajouter 40 à côté\nfin',
          cible: 6, max: 8, par: 150 },
        { n: 6, titre: 'Répare la frise', notion: 'modifier un programme',
          consigne: 'Ce programme trace trois carrés, mais ils devraient être collés les uns aux autres. Modifie seulement ce qui est nécessaire !',
          astuce: 'Chaque carré mesure 40 pas : de combien faut-il décaler Boulon pour que le carré suivant touche le précédent ?',
          depart: { x: -80, y: 40, dir: 90 }, modele: [].concat(carre(-80, 40, 40, -1), carre(-40, 40, 40, -1), carre(0, 40, 40, -1)),
          prerempli: 'stylo en position d\'écriture\nrépéter 3 fois\n  répéter 4 fois\n    avancer de 40 pas\n    tourner ↻ de 90 degrés\n  fin\n  ajouter 55 à x\nfin',
          palette: ['stylo', 'avancer', 'droite', 'gauche', 'ajx', 'repeter'], o: { angles: [90] },
          solution: 'stylo en position d\'écriture\nrépéter 3 fois\n  répéter 4 fois\n    avancer de 40 pas\n    tourner ↻ de 90 degrés\n  fin\n  ajouter 40 à x\nfin',
          cible: 6, max: 6, par: 60 },
        { n: 7, titre: 'Répare le portail', notion: 'modifier une condition',
          consigne: 'Nouvelle règle : les nombres plus petits que 10 vont à DROITE, tous les autres à gauche. Le programme ne respecte pas la règle : répare-le.',
          astuce: 'Teste dans ta tête avec 4, puis avec 10 : quelle partie du « si … sinon » est exécutée ?',
          depart: { x: 0, y: 0, dir: 0 }, portes: [[120, 0], [-120, 0]], buissons: [[0, 80], [0, -80]],
          question: 'Choisis un nombre.', tests: [{ reponse: '4', base: [120, 0] }, { reponse: '15', base: [-120, 0] }, { reponse: '10', base: [-120, 0] }, { reponse: '9', base: [120, 0] }],
          prerempli: 'si réponse > 10 alors\n  s\'orienter à 90\nsinon\n  s\'orienter à -90\nfin\navancer de 120 pas',
          palette: ['si', 'sinon', 'orienter', 'avancer'], o: { cond: ['réponse'] },
          solution: 'si réponse < 10 alors\n  s\'orienter à 90\nsinon\n  s\'orienter à -90\nfin\navancer de 120 pas', cible: 4, max: 5, par: 60 },
        { n: 8, titre: 'Carré ou rectangle', notion: 'condition et boucles',
          consigne: 'Nombre pair : Boulon trace un carré de côté 80 pas. Nombre impair : un rectangle de 160 pas sur 40 pas. Les pointillés montrent le dessin attendu pour chaque essai.',
          astuce: 'Pose le stylo, puis « si réponse modulo 2 = 0 alors » : une boucle pour le carré dans « alors », une autre pour le rectangle dans « sinon ».',
          depart: { x: -80, y: -40, dir: 90 },
          question: 'Choisis un nombre entier.', tests: [{ reponse: '6', modele: carre(-80, -40, 80, 1) }, { reponse: '3', modele: rect(-80, -40, 160, 40) }, { reponse: '11', modele: rect(-80, -40, 160, 40) }, { reponse: '8', modele: carre(-80, -40, 80, 1) }],
          palette: ['si', 'sinon', 'stylo', 'avancer', 'droite', 'gauche', 'repeter'], o: { angles: [90], cond: ['réponse', 'réponse modulo 2'] },
          solution: 'stylo en position d\'écriture\nsi réponse modulo 2 = 0 alors\n  répéter 4 fois\n    avancer de 80 pas\n    tourner ↺ de 90 degrés\n  fin\nsinon\n  répéter 2 fois\n    avancer de 160 pas\n    tourner ↺ de 90 degrés\n    avancer de 40 pas\n    tourner ↺ de 90 degrés\n  fin\nfin',
          cible: 10, max: 12, par: 240 }
      ]
    },

    /* ───────────── 3e · E1 : conditions composées, boucle conditionnelle, variables, structurer (mes blocs) ───────────── */
    '3e': {
      chapitre: 'E1 · La pensée informatique',
      intro: 'Conditions composées (et, ou, non), boucle « répéter jusqu’à ce que », variables et blocs personnels.',
      puzzles: [
        { n: 1, titre: 'Jusqu’au mur', notion: 'boucle conditionnelle',
          consigne: 'Boulon part d’un endroit différent à chaque essai. Il doit avancer de case en case et s’arrêter sur la base, juste avant la haie.',
          astuce: '« Répéter jusqu’à ce que abscisse x = 160 » : la boucle s’arrête dès que la condition devient vraie, quel que soit le départ.',
          depart: { x: -200, y: 0, dir: 90 }, base: [160, 0], buissons: [[200, 40], [200, 0], [200, -40], [-80, 80], [40, -80]],
          tests: [{ depart: { x: -200, y: 0, dir: 90 } }, { depart: { x: -40, y: 0, dir: 90 } }, { depart: { x: 80, y: 0, dir: 90 } }],
          palette: ['jusqua', 'avancer'], o: { cond: ['abscisse x'] },
          solution: 'répéter jusqu\'à ce que abscisse x = 160\n  avancer de 40 pas\nfin', cible: 2, max: 3, par: 75 },
        { n: 2, titre: 'Le bon intervalle', notion: 'condition composée « et »',
          consigne: 'Si le nombre est à la fois plus grand que 0 ET plus petit que 10, Boulon passe la porte du haut ; sinon, celle du bas.',
          astuce: 'Une condition composée : « (réponse > 0) et (réponse < 10) » est vraie quand les deux sont vraies.',
          depart: { x: 0, y: 0, dir: 90 }, portes: [[0, 120], [0, -120]], buissons: [[-80, 120], [80, 120], [-80, -120], [80, -120]],
          question: 'Choisis un nombre.', tests: [{ reponse: '5', base: [0, 120] }, { reponse: '0', base: [0, -120] }, { reponse: '12', base: [0, -120] }, { reponse: '9', base: [0, 120] }, { reponse: '-3', base: [0, -120] }, { reponse: '10', base: [0, -120] }],
          palette: ['si', 'sinon', 'orienter', 'avancer'], o: { cond: ['réponse'], compose: true },
          solution: 'si (réponse > 0) et (réponse < 10) alors\n  s\'orienter à 0\nsinon\n  s\'orienter à 180\nfin\navancer de 120 pas', cible: 4, max: 6, par: 120 },
        { n: 3, titre: 'Hors limites', notion: 'condition composée « ou »',
          consigne: 'Un nombre plus petit que 0 OU plus grand que 100 est hors limites : porte de gauche. Les autres : porte de droite.',
          astuce: '« (réponse < 0) ou (réponse > 100) » est vraie quand au moins l’une des deux conditions est vraie.',
          depart: { x: 0, y: 0, dir: 0 }, portes: [[-120, 0], [120, 0]], buissons: [[0, 80], [0, -80]],
          question: 'Choisis un nombre.', tests: [{ reponse: '-5', base: [-120, 0] }, { reponse: '50', base: [120, 0] }, { reponse: '101', base: [-120, 0] }, { reponse: '0', base: [120, 0] }, { reponse: '100', base: [120, 0] }],
          palette: ['si', 'sinon', 'orienter', 'avancer'], o: { cond: ['réponse'], compose: true },
          solution: 'si (réponse < 0) ou (réponse > 100) alors\n  s\'orienter à -90\nsinon\n  s\'orienter à 90\nfin\navancer de 120 pas', cible: 4, max: 6, par: 120 },
        { n: 4, titre: 'Le compteur de cases', notion: 'variable et boucle conditionnelle',
          consigne: 'D’où qu’il parte, Boulon avance de case en case jusqu’à la base (abscisse 160), puis dit combien de cases il a parcourues.',
          astuce: 'Mets « cases » à 0 avant la boucle. Dans « répéter jusqu’à ce que abscisse x = 160 » : avancer de 40, ajouter 1 à cases. Après la boucle : dire cases.',
          depart: { x: -200, y: 0, dir: 90 }, base: [160, 0], buissons: [[200, 40], [200, 0], [200, -40], [-120, 80], [40, -80]],
          tests: [{ depart: { x: -200, y: 0, dir: 90 }, dire: '9' }, { depart: { x: -40, y: 0, dir: 90 }, dire: '5' }, { depart: { x: 80, y: 0, dir: 90 }, dire: '2' }],
          palette: ['mettre', 'ajouter', 'jusqua', 'avancer', 'dire'], o: { vars: ['cases'], termes: [], cond: ['abscisse x', 'cases'], dire: ['cases'], compose: true },
          solution: 'mettre cases à 0\nrépéter jusqu\'à ce que abscisse x = 160\n  avancer de 40 pas\n  ajouter 1 à cases\nfin\ndire cases',
          cible: 5, max: 7, par: 150 },
        { n: 5, titre: 'L’hexagone', notion: 'répéter',
          consigne: 'Trace l’hexagone régulier de côté 80 pas. Après 6 sommets, Boulon doit avoir fait un tour complet.',
          astuce: '6 virages identiques font un tour complet, soit 360 degrés : de combien de degrés tourne-t-il à chaque sommet ?',
          depart: { x: -40, y: 80, dir: 90 }, modele: hexagone(-40, 80, 80),
          palette: ['stylo', 'avancer', 'droite', 'gauche', 'repeter'], o: {},
          solution: 'stylo en position d\'écriture\nrépéter 6 fois\n  avancer de 80 pas\n  tourner ↻ de 60 degrés\nfin', cible: 4, max: 5, par: 90 },
        { n: 6, titre: 'Mon bloc Motif', notion: 'structurer : mes blocs',
          consigne: 'Crée le bloc « Motif » qui trace un carré de côté 40 pas puis relève le stylo. Utilise-le pour tracer la frise de 4 carrés espacés.',
          astuce: 'Sous « définir Motif » : stylo en position d’écriture, répéter 4 fois (avancer de 40, tourner ↻ de 90), relever le stylo. Script principal : répéter 4 fois (Motif, ajouter 80 à x).',
          depart: { x: -160, y: 40, dir: 90 }, modele: [].concat(carre(-160, 40, 40, -1), carre(-80, 40, 40, -1), carre(0, 40, 40, -1), carre(80, 40, 40, -1)),
          palette: ['appel', 'stylo', 'relever', 'avancer', 'droite', 'gauche', 'ajx', 'repeter'], o: { angles: [90], defs: 'Motif' }, exige: ['definir', 'appel'],
          solution: 'répéter 4 fois\n  Motif\n  ajouter 80 à x\nfin\ndéfinir Motif\n  stylo en position d\'écriture\n  répéter 4 fois\n    avancer de 40 pas\n    tourner ↻ de 90 degrés\n  fin\n  relever le stylo\nfin',
          cible: 9, max: 11, par: 240 },
        { n: 7, titre: 'Doubler jusqu’à dépasser', notion: 'variable et boucle conditionnelle',
          consigne: 'Boulon range le nombre choisi dans « ma variable ». Tant qu’elle ne dépasse pas 100, il la double et avance d’une case (40 pas). Il doit s’arrêter sur la base.',
          astuce: 'Mets « ma variable » à « réponse », puis : répéter jusqu’à ce que « ma variable > 100 » (mettre ma variable à ma variable * 2, avancer de 40).',
          depart: { x: -200, y: 0, dir: 90 }, buissons: [[-120, 80], [0, -80], [120, 80]],
          question: 'Choisis un nombre entier positif.', tests: [{ reponse: '7', base: [-40, 0] }, { reponse: '30', base: [-120, 0] }, { reponse: '60', base: [-160, 0] }, { reponse: '13', base: [-80, 0] }],
          palette: ['mettre', 'jusqua', 'avancer'], o: { vars: ['ma variable'], termes: ['réponse', 'ma variable'], cond: ['ma variable', 'réponse'], compose: true },
          solution: 'mettre ma variable à réponse\nrépéter jusqu\'à ce que ma variable > 100\n  mettre ma variable à ma variable * 2\n  avancer de 40 pas\nfin',
          cible: 4, max: 6, par: 180 },
        { n: 8, titre: 'L’escalier jusqu’au sommet', notion: 'boucle conditionnelle et « ou »',
          consigne: 'Boulon monte des marches (1 case à droite, 1 case en haut). Il s’arrête dès que son abscisse dépasse 100 OU qu’il a monté 4 marches. La base dépend du départ !',
          astuce: 'Compte les marches dans « marches ». Répéter jusqu’à ce que « (abscisse x > 100) ou (marches = 4) » : avancer de 40, tourner ↺, avancer de 40, tourner ↻, ajouter 1 à marches.',
          depart: { x: -200, y: -160, dir: 90 },
          tests: [{ depart: { x: -200, y: -160, dir: 90 }, base: [-40, 0] }, { depart: { x: 40, y: -160, dir: 90 }, base: [120, -80] }, { depart: { x: -120, y: -120, dir: 90 }, base: [40, 40] }],
          palette: ['mettre', 'ajouter', 'jusqua', 'avancer', 'droite', 'gauche'], o: { angles: [90], vars: ['marches'], termes: [], cond: ['abscisse x', 'marches'], compose: true },
          solution: 'mettre marches à 0\nrépéter jusqu\'à ce que (abscisse x > 100) ou (marches = 4)\n  avancer de 40 pas\n  tourner ↺ de 90 degrés\n  avancer de 40 pas\n  tourner ↻ de 90 degrés\n  ajouter 1 à marches\nfin',
          cible: 7, max: 9, par: 210 }
      ]
    }
  };
  window.RL_DONNEES = { packs: PACKS, dirs: DIRS };
}());
