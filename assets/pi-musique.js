/* assets/pi-musique.js — π Pi : musique d'ambiance et petits sons des quiz, 100 % originaux, fabriqués en direct par Web Audio.
   Aucun fichier audio, aucune musique existante : une mélodie de boîte à musique, des accords doux, une basse et un léger
   « tic » de percussion sont composés au fil de l'eau (grilles d'accords tirées au hasard, motifs répétés puis variés,
   changements de tonalité), à faible volume.
   - Bouton ♪ de l'en-tête (#pi-musique, aria-pressed) : COUPÉE par défaut. Choix mémorisé (localStorage « pi-musique »).
     Règles d'autoplay : rien ne démarre sans un geste de l'élève. Si la musique était allumée lors de la visite précédente,
     le bouton reste « allumé » et la musique reprend au premier clic ou à la première touche dans la page.
   - Pause automatique quand l'onglet est caché (AudioContext suspendu), reprise au retour.
   - Sons des quiz : bouton #pi-sons (localStorage « pi-sons »). Joués seulement si ce bouton est allumé (indépendant de la musique).
     Les quiz n'en dépendent pas : ils envoient l'événement document « pi-son » ({ detail: { type: 'ok' | 'ko' | 'bravo' } }),
     émis par assets/pi.js (quiz de Nomi) et assets/pi-quiz.js (entraînement interactif) ; sans ce fichier, rien ne change.
   - window.PiMusique.etat() : état lisible (tests). */
(function () {
  'use strict';
  var d = document, AC = window.AudioContext || window.webkitAudioContext;
  var bMus = d.getElementById('pi-musique'), bSons = d.getElementById('pi-sons');
  function lire(k) { try { return localStorage.getItem(k) === '1'; } catch (e) { return false; } }
  function ecrire(k, v) { try { localStorage.setItem(k, v ? '1' : '0'); } catch (e) { /* stockage indisponible */ } }
  var musique = lire('pi-musique'), sons = lire('pi-sons');
  var ctx = null, sortie, busMus, busSfx, echo, bruit, minuterie = null, attente = false;

  function maj() {
    if (bMus) { bMus.setAttribute('aria-pressed', musique ? 'true' : 'false'); bMus.title = musique ? 'Couper la musique' : 'Mettre une musique douce'; }
    if (bSons) { bSons.setAttribute('aria-pressed', sons ? 'true' : 'false'); bSons.title = sons ? 'Couper les sons des quiz' : 'Activer les sons des quiz (réussite, erreur)'; }
  }
  if (!AC) { if (bMus) bMus.hidden = true; if (bSons) bSons.hidden = true; return; }

  /* ---------- Chaîne audio ---------- */
  function preparer() {
    if (ctx) return ctx;
    ctx = new AC();
    sortie = ctx.createDynamicsCompressor();
    sortie.threshold.value = -20; sortie.ratio.value = 4;
    sortie.connect(ctx.destination);
    busMus = ctx.createGain(); busMus.gain.value = 0; busMus.connect(sortie);
    busSfx = ctx.createGain(); busSfx.gain.value = 0.55; busSfx.connect(sortie);
    /* Petit écho (croche pointée) pour la mélodie. */
    echo = ctx.createDelay(1); echo.delayTime.value = 0.51;
    var retour = ctx.createGain(); retour.gain.value = 0.28;
    var filtre = ctx.createBiquadFilter(); filtre.type = 'lowpass'; filtre.frequency.value = 2200;
    var mouille = ctx.createGain(); mouille.gain.value = 0.2;
    echo.connect(filtre); filtre.connect(retour); retour.connect(echo); filtre.connect(mouille); mouille.connect(busMus);
    /* Bruit pour la percussion légère. */
    bruit = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.2), ctx.sampleRate);
    var ch = bruit.getChannelData(0);
    for (var i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
    return ctx;
  }
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  /* ---------- Instruments ---------- */
  function boite(m, t, duree, vel, vers) {           // boîte à musique : triangle + harmonique douce, attaque nette
    var g = ctx.createGain(), f = ctx.createBiquadFilter(), o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), g2 = ctx.createGain();
    f.type = 'lowpass'; f.frequency.value = 3000;
    o1.type = 'triangle'; o1.frequency.value = hz(m);
    o2.type = 'sine'; o2.frequency.value = hz(m) * 2; g2.gain.value = 0.25;
    var fin = t + Math.min(1.4, duree * 1.6 + 0.25);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vel, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, fin);
    o1.connect(g); o2.connect(g2); g2.connect(g); g.connect(f); f.connect(vers || busMus);
    if (!vers) f.connect(echo);
    o1.start(t); o2.start(t); o1.stop(fin + 0.05); o2.stop(fin + 0.05);
  }
  function nappe(notes, t, duree) {                    // accords tenus, très doux
    var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 950; f.connect(busMus);
    notes.forEach(function (m) {
      [-5, 5].forEach(function (cents) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.value = hz(m); o.detune.value = cents;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.022, t + 0.5);
        g.gain.setValueAtTime(0.022, t + duree - 0.3);
        g.gain.linearRampToValueAtTime(0.0001, t + duree + 0.5);
        o.connect(g); g.connect(f); o.start(t); o.stop(t + duree + 0.6);
      });
    });
  }
  function basse(m, t, duree) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = hz(m);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.11, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    o.connect(g); g.connect(busMus); o.start(t); o.stop(t + duree + 0.05);
  }
  function tic(t, vel) {
    var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = bruit; f.type = 'highpass'; f.frequency.value = 6500;
    g.gain.setValueAtTime(vel, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    s.connect(f); f.connect(g); g.connect(busMus); s.start(t); s.stop(t + 0.06);
  }

  /* ---------- Composition procédurale ---------- */
  var GAMME = [0, 2, 4, 5, 7, 9, 11];
  var GRILLES = [[0, 4, 5, 3], [0, 5, 3, 4], [5, 3, 0, 4], [3, 0, 4, 5], [0, 3, 1, 4], [0, 2, 3, 4]];
  var RYTHMES = [                                      // 8 croches par mesure : 1 = note, 0 = silence ou tenue
    [1, 0, 1, 0, 1, 0, 1, 0], [1, 0, 0, 1, 0, 0, 1, 0], [1, 1, 1, 0, 1, 0, 0, 0], [1, 0, 1, 1, 1, 0, 0, 0],
    [0, 0, 1, 0, 1, 1, 1, 0], [1, 0, 0, 0, 1, 0, 1, 1], [1, 0, 1, 0, 0, 0, 0, 0]];
  var TONS = [0, 5, 7, 2, -3];                         // do, fa, sol, ré, la (relatif)
  var CROCHE = 60 / 92 / 2;
  var pas = 0, prochain = 0, section = null, nSection = 0, ton = 0, deg = 9;
  function hasard(a) { return a[Math.floor(Math.random() * a.length)]; }
  function midiDeg(k) { var o = Math.floor(k / 7), r = ((k % 7) + 7) % 7; return 60 + ton + 12 * o + GAMME[r] - 12; }
  function nouvelleSection() {
    if (nSection % 2 === 0 && nSection > 0) ton = hasard(TONS);
    var motif = [], r1 = hasard(RYTHMES), r2 = hasard(RYTHMES);
    for (var i = 0; i < 8; i++) motif.push(hasard([-2, -1, -1, 0, 1, 1, 2]));
    section = { grille: hasard(GRILLES), rythmes: [r1, r1, r2, r1], motif: motif, calme: nSection % 4 === 3 };
    nSection++;
  }
  function planifier(p, t) {
    var mesure = Math.floor(p / 8) % 4, c = p % 8;
    if (p % 32 === 0) nouvelleSection();
    var accord = section.grille[mesure], tons = [accord, accord + 2, accord + 4];
    if (c === 0) {
      nappe(tons.map(function (k) { return midiDeg(k + 7); }), t, CROCHE * 8);
      if (!section.calme) basse(midiDeg(accord), t, CROCHE * 3.5);
    }
    if (c === 4 && !section.calme) basse(midiDeg(accord) + (Math.random() < 0.3 ? 7 : 0), t, CROCHE * 3);
    if (!section.calme && (c === 2 || c === 6)) tic(t, 0.03);
    if (section.rythmes[mesure][c]) {
      if (c === 0 || c === 4) {                       // temps forts : note de l'accord la plus proche
        var best = deg, ecart = 99;
        for (var o = 7; o <= 21; o++) if (tons.some(function (k) { return ((o - k) % 7 + 7) % 7 === 0; }) && Math.abs(o - deg) < ecart) { ecart = Math.abs(o - deg); best = o; }
        deg = best;
      } else {
        deg += section.motif[c];
        if (((deg % 7) + 7) % 7 === 3 || ((deg % 7) + 7) % 7 === 6) deg += section.motif[c] >= 0 ? 1 : -1; // couleur pentatonique
      }
      deg = Math.max(7, Math.min(18, deg));
      var long = c < 7 && !section.rythmes[mesure][c + 1] ? 2 : 1;
      boite(midiDeg(deg) + 12, t, CROCHE * long, (c === 0 ? 0.075 : 0.055) * (section.calme ? 0.8 : 1));
    }
    if (p % 32 === 31 && Math.random() < 0.6) boite(midiDeg(deg + 7) + 12, t, CROCHE * 2, 0.03);   // étincelle de fin de phrase
  }
  function boucle() {
    if (!ctx || ctx.state !== 'running') return;
    if (prochain < ctx.currentTime) prochain = ctx.currentTime + 0.05;
    while (prochain < ctx.currentTime + 0.3) { planifier(pas, prochain); pas++; prochain += CROCHE; }
  }

  /* ---------- Marche / arrêt ---------- */
  function jouer() {
    attente = false;
    preparer();
    var go = function () {
      if (!musique) return;
      pas = 0; nSection = 0; ton = 0; deg = 9; prochain = ctx.currentTime + 0.1;
      busMus.gain.cancelScheduledValues(ctx.currentTime);
      busMus.gain.setValueAtTime(0.0001, ctx.currentTime);
      busMus.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 2.5);
      clearInterval(minuterie); minuterie = setInterval(boucle, 60); boucle();
    };
    if (ctx.state !== 'running') ctx.resume().then(go, function () {}); else go();
  }
  function arreter() {
    clearInterval(minuterie); minuterie = null;
    if (!ctx) return;
    var t = ctx.currentTime;
    busMus.gain.cancelScheduledValues(t); busMus.gain.setValueAtTime(busMus.gain.value, t); busMus.gain.linearRampToValueAtTime(0.0001, t + 0.35);
    /* Contexte audio suspendu une fois la musique éteinte (les sons des quiz le relancent au besoin). */
    setTimeout(function () { if (!musique && ctx.state === 'running') ctx.suspend(); }, 400);
  }
  /* Musique allumée lors d'une visite précédente : reprise au premier geste (jamais d'autoplay). */
  function premierGeste(e) {
    if (!attente) return;
    if (e && e.target && e.target.closest && e.target.closest('#pi-musique')) return; // le bouton gère lui-même
    d.removeEventListener('click', premierGeste, true); d.removeEventListener('keydown', premierGeste, true);
    if (musique && !d.hidden) jouer();
  }
  if (musique) {
    attente = true;
    d.addEventListener('click', premierGeste, true); d.addEventListener('keydown', premierGeste, true);
  }
  if (bMus) bMus.addEventListener('click', function () {
    musique = !musique; ecrire('pi-musique', musique); maj();
    if (musique) jouer(); else arreter();
  });
  if (bSons) bSons.addEventListener('click', function () {
    sons = !sons; ecrire('pi-sons', sons); maj();
    if (sons) effet('ok');
  });
  d.addEventListener('visibilitychange', function () {
    if (!ctx) return;
    if (d.hidden) ctx.suspend();
    else if (musique && minuterie) ctx.resume();
  });

  /* ---------- Sons des quiz ---------- */
  function effet(type) {
    preparer();
    var go = function () {
      var t = ctx.currentTime + 0.02;
      if (type === 'ok') { boite(79, t, 0.12, 0.16, busSfx); boite(84, t + 0.1, 0.3, 0.16, busSfx); }
      else if (type === 'ko') {
        [64, 60].forEach(function (m, i) {
          var o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter(), ti = t + i * 0.15;
          f.type = 'lowpass'; f.frequency.value = 900; o.type = 'triangle'; o.frequency.value = hz(m);
          g.gain.setValueAtTime(0.0001, ti); g.gain.exponentialRampToValueAtTime(0.14, ti + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, ti + 0.25);
          o.connect(g); g.connect(f); f.connect(busSfx); o.start(ti); o.stop(ti + 0.3);
        });
      } else if (type === 'bravo') { [72, 76, 79, 84].forEach(function (m, i) { boite(m, t + i * 0.09, i === 3 ? 0.5 : 0.12, 0.14, busSfx); }); }
    };
    if (ctx.state !== 'running') ctx.resume().then(go, function () {}); else go();
    clearTimeout(effet.t); effet.t = setTimeout(function () { if (!musique && ctx.state === 'running') ctx.suspend(); }, 1500);
  }
  d.addEventListener('pi-son', function (e) {
    if (!sons || d.hidden) return;                    // seulement si le bouton « Sons » est allumé
    var type = e && e.detail && e.detail.type;
    if (type === 'ok' || type === 'ko' || type === 'bravo') effet(type);
  });

  maj();
  window.PiMusique = { etat: function () { return { musique: musique, sons: sons, attente: attente, contexte: ctx ? ctx.state : null, joue: !!minuterie }; } };
}());
