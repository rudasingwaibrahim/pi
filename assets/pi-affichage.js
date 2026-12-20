/* ═══════════════════════════════════════════════════════════════════
   π Pi — affichage adapté (accessibilité, 20/12/2026). Même outil que Σ Sigma, mêmes réglages.
   Fichier fabriqué par coord/pi-affichage-outil/porter.py à partir de assets/js/sigma-affichage.js de Sigma :
   seuls changent les textes (Pi), le thème jour / nuit (clé « pi-theme », data-theme="light|dark"), le menu et le bouton.
   1. Panneau « Affichage adapté » (<dialog>) : taille du texte, police (Luciole, OpenDyslexic), couleurs, espacement,
      animations, règle de lecture, lecture à voix haute, « Tout réinitialiser ».
   2. Continuité avec Sigma : cookie de préférence « sigma-affichage » du domaine ibrahim-rudasingwa.fr (1 an, SameSite=Lax,
      Secure en https), lu en priorité par les deux sites, recopié dans localStorage « sigma-affichage ». Strictement
      fonctionnel : aucun traçage, rien n'est envoyé à un serveur qui l'exploite.
   Réglages posés avant l'affichage par le script de tête de _layouts/pi.html. Styles : /assets/pi-affichage.css.
   Page d'aide : /accessibilite/.
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var d = document, w = window, html = d.documentElement, CLE = 'sigma-affichage';
  if (w.PiAffichage) return;

  /* ── Réglages ─────────────────────────────────────────────────────── */
  var TAILLES = [100, 115, 130, 150, 175, 200];
  /* Cookie partagé avec π Pi : domaine parent en production, cookie de l'hôte ailleurs (aperçu local). */
  function biscuit() { var m = d.cookie.match(/(?:^|;\s*)sigma-affichage=([^;]*)/); if (!m) return null; try { return decodeURIComponent(m[1]); } catch (e) { return null; } }
  function poserBiscuit(v) {
    var h = location.hostname, dom = /(^|\.)ibrahim-rudasingwa\.fr$/.test(h) ? '; Domain=ibrahim-rudasingwa.fr' : '';
    try { d.cookie = CLE + '=' + encodeURIComponent(v) + '; Path=/; Max-Age=31536000; SameSite=Lax' + dom + (location.protocol === 'https:' ? '; Secure' : ''); } catch (e) {}
    return biscuit() === v;
  }
  function analyser(t) { try { var a = JSON.parse(t || 'null'); return a && typeof a === 'object' ? a : {}; } catch (e) { return {}; } }
  var vuBiscuit = biscuit();
  function lire() {
    var c = biscuit();
    if (c !== null) { var a = analyser(c); try { if (Object.keys(a).length) localStorage.setItem(CLE, c); else localStorage.removeItem(CLE); } catch (e) {} return a; }
    try { return analyser(localStorage.getItem(CLE)); } catch (e) { return {}; }
  }
  var A = lire();
  function garder() {
    var propre = {}, k, ok = true;
    for (k in A) if (A[k]) propre[k] = A[k];
    if (!propre.c) delete propre.cp;
    var j = JSON.stringify(propre);
    try { if (j === '{}') localStorage.removeItem(CLE); else localStorage.setItem(CLE, j); } catch (e) { ok = false; }
    var okb = poserBiscuit(j); vuBiscuit = biscuit();
    return ok || okb;
  }
  /* Le réglage a pu changer sur π Pi (retour arrière, autre onglet) : on le relit quand la page redevient visible. */
  function relire() {
    var c = biscuit(); if (c === null || c === vuBiscuit) return;
    vuBiscuit = c; A = lire(); appliquer(); if (A.c && A.cp) poserTheme(A.cp === 'blanc' ? 'light' : 'dark'); synchro();
  }
  function attr(n, v) { if (v === false || v == null || v === '') html.removeAttribute(n); else html.setAttribute(n, v === true ? '' : String(v)); }
  function appliquer() {
    attr('data-a-t', A.t && A.t !== 100 ? A.t : null);
    attr('data-a-p', A.p === 'dys' || A.p === 'luciole' ? A.p : null);
    attr('data-a-e', !!A.e); attr('data-a-c', !!A.c); attr('data-a-m', !!A.m); attr('data-a-r', !!A.r); attr('data-a-v', !!A.v);
    regle(!!A.r); voix(!!A.v); outils(); poserMeta();
  }
  function theme() { return html.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }
  /* Même effet que le bouton soleil / lune de Pi (assets/pi-theme.js) : attribut, choix mémorisé, bouton, couleur de la barre. */
  function poserTheme(t) {
    html.setAttribute('data-theme', t);
    try { localStorage.setItem('pi-theme', t); } catch (e) {}
    var b = d.getElementById('pi-theme');
    if (b) { b.setAttribute('aria-pressed', t === 'dark' ? 'true' : 'false'); b.title = t === 'dark' ? 'Mode nuit activé : revenir au mode jour' : 'Mode jour activé : passer au mode nuit'; }
    poserMeta();
    try { d.dispatchEvent(new CustomEvent('pi-theme', { detail: { theme: t } })); } catch (e) {}
  }

  /* ── Icônes (famille du site, _includes/icone.html) ───────────────── */
  var IC = {
    fermer: '<path d="M6 6l12 12M18 6 6 18"/>',
    acces: '<circle cx="12" cy="12" r="9.25"/><circle cx="12" cy="6.9" r="1.35" fill="currentColor" stroke="none"/><path d="M7 9.6c1.7.5 3.3.7 5 .7s3.3-.2 5-.7M12 10.3v3.6M12 13.9l-2.3 4.4M12 13.9l2.3 4.4"/>',
    coche: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    lecture: '<path d="M8 5.5v13l11-6.5z"/>',
    pause: '<path d="M8.5 5v14M15.5 5v14"/>',
    stop: '<rect x="6.5" y="6.5" width="11" height="11" rx="1.5"/>',
    prec: '<path d="m15 6-6 6 6 6"/>',
    suiv: '<path d="m9 6 6 6-6 6"/>',
    cadenas: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    son: '<path d="M4 9.5h3l5-4v13l-5-4H4zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
    minuteur: '<circle cx="12" cy="13.5" r="7"/><path d="M12 13.5V10M10 3h4M12 3v3.5M17.5 7.5l1.3-1.3"/>',
    regle: '<rect x="3" y="8" width="18" height="8" rx="1.5"/><path d="M7 8v3M11 8v4.5M15 8v3M18.5 8v2"/>'
  };
  function ico(n) { return '<svg class="s-ico" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + IC[n] + '</svg>'; }

  /* ── 1. Panneau ───────────────────────────────────────────────────── */
  var dlg = null, retour = null, statut = null;
  /* Choix avec titre et précision : le titre nomme le bouton radio, la précision le décrit. */
  function choixDecrit(nom, val, apercu, titre, aide) {
    var id = 'aff-' + nom.slice(4) + '-' + val;
    return '<label class="aff-choix"><input type="radio" name="' + nom + '" value="' + val + '" aria-labelledby="' + id + '" aria-describedby="' + id + '-d">' + apercu +
      '<span class="aff-nom"><span id="' + id + '">' + titre + '</span><small id="' + id + '-d">' + aide + '</small></span>' +
      '<span class="aff-coche" aria-hidden="true">' + ico('coche') + '</span></label>';
  }
  function choix(nom, val, contenu, coche) {
    return '<label class="aff-choix"><input type="radio" name="' + nom + '" value="' + val + '">' + contenu +
      (coche === false ? '' : '<span class="aff-coche" aria-hidden="true">' + ico('coche') + '</span>') + '</label>';
  }
  function inter(id, titre, aide) {
    return '<div class="aff-inter"><label for="aff-' + id + '">' + titre + '</label>' +
      '<span class="aff-bascule"><span class="aff-etat" aria-hidden="true"></span><input type="checkbox" role="switch" id="aff-' + id + '" aria-describedby="aff-' + id + '-d"></span>' +
      '<small id="aff-' + id + '-d">' + aide + '</small></div>';
  }
  function construire() {
    var luciole = true;   /* polices dans /assets/polices/luciole/ */
    var h = '<div class="aff__tete"><h2 id="aff-titre">' + ico('acces') + 'Affichage adapté</h2>' +
      '<button class="aff__fermer" type="button" data-aff-fermer aria-label="Fermer l\'affichage adapté">' + ico('fermer') + '</button></div>' +
      '<div class="aff__corps">' +
      '<p class="aff__intro" id="aff-intro">Choisis comment Pi s\'affiche. Chaque choix s\'applique tout de suite, sur toutes les pages de Pi et de Σ Sigma, le site du lycée.</p>' +
      '<fieldset class="aff-groupe"><legend>Taille du texte</legend><div class="aff-tailles">';
    TAILLES.forEach(function (t, i) {
      h += choix('aff-t', t, '<span class="aff-lettre" aria-hidden="true" style="font-size:' + (1 + i * .22).toFixed(2) + 'rem">A</span><span class="aff-pc">' + t + '&nbsp;%</span>');
    });
    h += '</div></fieldset>' +
      '<fieldset class="aff-groupe"><legend>Police</legend><div class="aff-polices">' +
      choixDecrit('aff-p', 'std', '<span class="aff-echantillon aff-echantillon--std" aria-hidden="true">bdpq</span>', 'Police de Pi', 'Nunito et Fredoka, les polices habituelles du site') +
      (luciole ? choixDecrit('aff-p', 'luciole', '<span class="aff-echantillon aff-echantillon--luciole" aria-hidden="true">bdpq</span>', 'Luciole', 'Dessinée pour les personnes malvoyantes') : '') +
      choixDecrit('aff-p', 'dys', '<span class="aff-echantillon aff-echantillon--dys" aria-hidden="true">bdpq</span>', 'OpenDyslexic', 'Lettres alourdies en bas, pour certains lecteurs dys') +
      '</div></fieldset>' +
      '<fieldset class="aff-groupe"><legend>Couleurs</legend><div class="aff-couleurs">' +
      choixDecrit('aff-c', 'site', '<span class="aff-couleur__apercu aff-couleur__apercu--site" aria-hidden="true">Aa</span>', 'Couleurs de Pi', 'Mode jour ou nuit, avec le bouton soleil ou lune') +
      choixDecrit('aff-c', 'blanc', '<span class="aff-couleur__apercu aff-couleur__apercu--blanc" aria-hidden="true">Aa</span>', 'Noir sur blanc', 'Contraste renforcé, liens soulignés') +
      choixDecrit('aff-c', 'noir', '<span class="aff-couleur__apercu aff-couleur__apercu--noir" aria-hidden="true">Aa</span>', 'Blanc sur noir', 'Contraste renforcé, moins d\'éblouissement') +
      '</div></fieldset>' +
      '<div class="aff-groupe" role="group" aria-labelledby="aff-aides-t"><p class="aff-titre" id="aff-aides-t">Aides à la lecture</p><div class="aff-aides">' +
      inter('e', 'Espacer le texte', 'Plus d\'espace entre les lettres, les mots, les lignes et les paragraphes.') +
      inter('m', 'Arrêter les animations', 'Plus rien ne bouge ni ne clignote, jeux de Pi compris.') +
      inter('r', 'Règle de lecture', 'Une bande claire suit ta souris, ton doigt ou la touche Tab ; le reste de la page s\'assombrit.') +
      inter('v', 'Lecture à voix haute', 'Touche un paragraphe pour l\'écouter, ou sélectionne un passage puis « Lire ».') +
      '<p class="aff-note" id="aff-voix-note" hidden></p>' +
      '</div></div></div>' +
      '<div class="aff__pied"><button class="aff-raz" type="button" data-aff-raz>Tout réinitialiser</button>' +
      '<a href="/accessibilite/">Aide et limites</a>' +
      '<p class="aff__confid">' + ico('cadenas') + '<span>Tes réglages restent sur cet appareil, pour Pi et Σ Sigma, et ne servent qu\'à l\'affichage.</span></p>' +
      '<p class="aff__statut" role="status" aria-live="polite"></p></div>';
    dlg = d.createElement('dialog');
    dlg.className = 'aff'; dlg.id = 'affichage-adapte';
    dlg.setAttribute('aria-labelledby', 'aff-titre'); dlg.setAttribute('aria-describedby', 'aff-intro');
    dlg.innerHTML = h;
    d.body.appendChild(dlg);
    statut = dlg.querySelector('.aff__statut');

    dlg.addEventListener('change', function (e) {
      var t = e.target, n = t.name || t.id;
      if (n === 'aff-t') A.t = +t.value === 100 ? 0 : +t.value;
      else if (n === 'aff-p') A.p = t.value === 'std' ? 0 : t.value;
      else if (n === 'aff-c') {
        A.c = t.value === 'site' ? 0 : 1; A.cp = A.c ? t.value : 0;
        if (t.value === 'blanc') poserTheme('light'); else if (t.value === 'noir') poserTheme('dark'); else poserTheme(theme());
      }
      else if (/^aff-[emrv]$/.test(n)) A[n.slice(4)] = t.checked ? 1 : 0;
      var ok = garder(); appliquer(); synchro();
      dire(ok ? '' : 'Réglage appliqué à cette page seulement : ce navigateur ne permet pas de le garder.');
      if (n === 'aff-m' && t.checked) dire('Animations arrêtées. Les jeux en tiennent compte à leur prochaine ouverture.');
      if (n === 'aff-v' && t.checked) noteVoix(true);
    });
    dlg.querySelector('[data-aff-fermer]').addEventListener('click', fermer);
    dlg.querySelector('[data-aff-raz]').addEventListener('click', function () {
      var vok = A.vok; A = {}; if (vok) A.vok = vok;
      garder(); appliquer(); poserTheme(theme()); synchro(); stop();
      dire('Tous les réglages sont revenus à l\'affichage habituel.');
    });
    /* Clic sur le voile (hors du panneau) : fermeture. */
    dlg.addEventListener('click', function (e) {
      if (e.target !== dlg) return;
      var r = dlg.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) fermer();
    });
    dlg.addEventListener('close', function () { if (retour && retour.focus) { try { retour.focus(); } catch (e) {} } });
  }
  function dire(m) { if (statut) { statut.textContent = ''; if (m) setTimeout(function () { statut.textContent = m; }, 60); } }
  function synchro() {
    if (!dlg) return;
    function coche(nom, val) {
      [].forEach.call(dlg.querySelectorAll('input[name="' + nom + '"]'), function (i) {
        i.checked = String(i.value) === String(val); i.parentNode.classList.toggle('est-choisi', i.checked);
      });
    }
    coche('aff-t', A.t || 100);
    coche('aff-p', A.p || 'std');
    coche('aff-c', A.c ? (theme() === 'light' ? 'blanc' : 'noir') : 'site');
    ['e', 'm', 'r', 'v'].forEach(function (k) {
      var i = d.getElementById('aff-' + k); if (!i) return;
      i.checked = !!A[k];
      var ligne = i.closest('.aff-inter'); ligne.classList.toggle('est-choisi', i.checked);
      ligne.querySelector('.aff-etat').textContent = i.checked ? 'Oui' : 'Non';
    });
    var n = d.getElementById('aff-voix-note'); if (n && !A.v) n.hidden = true;
  }
  function ouvrir(e) {
    if (!dlg) construire();
    retour = (e && e.currentTarget) || d.activeElement;
    /* Le menu du site peut être ouvert (téléphone) : on le referme d'abord. */
    if (d.body.classList.contains('pi-menu-ouvert')) { var m = d.querySelector('[data-pi-menu][aria-expanded="true"]'); if (m) { m.click(); retour = d.querySelector('.aff-btn') || retour; } }
    synchro(); dire('');
    if (typeof dlg.showModal === 'function') { if (!dlg.open) dlg.showModal(); }
    else dlg.setAttribute('open', '');
    var premier = dlg.querySelector('input[name="aff-t"]:checked') || dlg.querySelector('input');
    if (premier) premier.focus();
  }
  function fermer() { if (!dlg) return; if (typeof dlg.close === 'function' && dlg.open) dlg.close(); else { dlg.removeAttribute('open'); if (retour) retour.focus(); } }
  /* Thème changé par le bouton lune / soleil : le choix « Noir sur blanc / Blanc sur noir » suit. */
  new MutationObserver(function () {
    if (A.c) { var cp = theme() === 'light' ? 'blanc' : 'noir'; if (A.cp !== cp) { A.cp = cp; garder(); } }   /* bouton lune / soleil : le sens du contraste suit, sur les deux sites */
    synchro(); poserMeta();
  }).observe(html, { attributes: true, attributeFilter: ['data-theme'] });
  function poserMeta() {
    var c = A.c ? (theme() === 'dark' ? '#000000' : '#ffffff') : (theme() === 'dark' ? '#16132b' : '#fff8ec');
    [].forEach.call(d.querySelectorAll('meta[name="theme-color"]'), function (m) { m.content = c; });
  }

  /* ── 2. Règle de lecture ──────────────────────────────────────────── */
  var R = null, rY = null;
  function bande() { var fs = parseFloat(getComputedStyle(d.body).fontSize) || 17; return Math.round(fs * 1.6 * 2.4); }
  function placer(y) {
    if (!R) return;
    rY = y; var h = bande(), haut = Math.max(0, y - h / 2), bas = Math.max(0, innerHeight - (y + h / 2));
    R.haut.style.height = haut + 'px'; R.bas.style.height = bas + 'px';
  }
  function surPointeur(e) { if (e.pointerType === 'touch' && e.type === 'pointermove' && !e.isPrimary) return; placer(e.clientY); }
  function surFocus(e) {
    var t = e.target; if (!t || !t.getBoundingClientRect || (dlg && dlg.contains(t))) return;
    var r = t.getBoundingClientRect(); if (!r.height) return;
    setTimeout(function () { var r2 = t.getBoundingClientRect(); placer(r2.top + Math.min(r2.height, bande()) / 2); }, 30);
  }
  function regle(on) {
    if (on && !R) {
      R = { haut: d.createElement('div'), bas: d.createElement('div') };
      R.haut.className = 'aff-regle aff-regle--haut'; R.bas.className = 'aff-regle aff-regle--bas';
      R.haut.setAttribute('aria-hidden', 'true'); R.bas.setAttribute('aria-hidden', 'true');
      d.body.appendChild(R.haut); d.body.appendChild(R.bas);
      d.addEventListener('pointermove', surPointeur, { passive: true });
      d.addEventListener('pointerdown', surPointeur, { passive: true });
      d.addEventListener('focusin', surFocus);
      w.addEventListener('resize', replacer);
      placer(rY == null ? innerHeight * .4 : rY);
    } else if (!on && R) {
      R.haut.remove(); R.bas.remove(); R = null;
      d.removeEventListener('pointermove', surPointeur); d.removeEventListener('pointerdown', surPointeur);
      d.removeEventListener('focusin', surFocus); w.removeEventListener('resize', replacer);
    }
  }
  function replacer() { placer(rY == null ? innerHeight * .4 : Math.min(rY, innerHeight)); }

  /* ── 3. Lecture à voix haute ──────────────────────────────────────── */
  var S = w.speechSynthesis, V = { blocs: [], i: -1, phrases: [], j: 0, actif: false, seul: false, voix: null, gen: 0 };
  var SEL_BLOCS = 'h1,h2,h3,h4,h5,h6,p,li,dt,dd,th,td,blockquote,figcaption,caption,summary,pre,.pi-chap__lien,.pi-classe,.katex-display';
  function voixFr() {
    if (!S) return null;
    var vs = S.getVoices().filter(function (v) { return /^fr([-_]|$)/i.test(v.lang); });
    if (!vs.length) return null;
    function rang(v) { return (v.localService ? 0 : 10) + (/^fr[-_]FR/i.test(v.lang) ? 0 : 2) + (v['default'] ? 0 : 1); }
    vs.sort(function (a, b) { return rang(a) - rang(b); });
    return vs[0];
  }
  function voixPretes(cb) {
    if (!S) return cb(null);
    var v = voixFr(); if (v || S.getVoices().length) return cb(v);
    var fini = false;
    function go() { if (fini) return; fini = true; cb(voixFr()); }
    S.addEventListener ? S.addEventListener('voiceschanged', go, { once: true }) : (S.onvoiceschanged = go);
    setTimeout(go, 1200);
  }
  function noteVoix(panneau) {
    var n = d.getElementById('aff-voix-note');
    voixPretes(function (v) {
      var m;
      if (!S) m = 'Ce navigateur ne sait pas lire à voix haute. Essaie avec un autre navigateur (Chrome, Edge, Firefox ou Safari récents).';
      else if (!v) m = 'Aucune voix française n\'est installée dans ce navigateur. La page Accessibilité explique comment en ajouter une.';
      else if (v.localService) m = 'Voix utilisée : ' + v.name + ', installée sur cet appareil. Le texte lu ne sort pas de l\'appareil.';
      else m = 'Attention : la seule voix française de ce navigateur (' + v.name + ') fonctionne en ligne. Le texte lu est alors envoyé au service de voix du navigateur. Pi te le redemandera avant la première lecture.';
      if (n && panneau) { n.textContent = m; n.hidden = false; }
    });
  }
  /* Formules : MathML de KaTeX → français. */
  var MO = { '+': ' plus ', '−': ' moins ', '-': ' moins ', '×': ' fois ', '·': ' fois ', '⋅': ' fois ', '÷': ' divisé par ', '/': ' sur ',
    '=': ' égale ', '≠': ' différent de ', '<': ' inférieur à ', '>': ' supérieur à ', '≤': ' inférieur ou égal à ', '⩽': ' inférieur ou égal à ',
    '≥': ' supérieur ou égal à ', '⩾': ' supérieur ou égal à ', '≈': ' environ égal à ', '±': ' plus ou moins ', '∈': ' appartient à ', '∉': ' n\'appartient pas à ',
    '⊂': ' inclus dans ', '⊆': ' inclus dans ', '∪': ' union ', '∩': ' inter ', '→': ' tend vers ', '⟶': ' tend vers ', '↦': ' associe à ', '⇒': ' implique ', '⟹': ' implique ',
    '⇔': ' équivaut à ', '⟺': ' équivaut à ', '∀': ' pour tout ', '∃': ' il existe ', '∞': ' l\'infini ', '∑': ' somme ', '∏': ' produit ', '∫': ' intégrale ',
    '%': ' pour cent ', '!': ' factorielle ', '′': ' prime ', '∘': ' rond ', '∅': ' ensemble vide ', '|': ' ', '(': ' ', ')': ' ', '[': ' ', ']': ' ', '{': ' ', '}': ' ',
    ',': ', ', ';': ' ; ', ':': ' : ', '…': ' etc. ', '⋯': ' etc. ', '∥': ' parallèle à ', '⊥': ' perpendiculaire à ', '∠': ' angle ', '°': ' degrés ', '\u2061': ' ', '\u2062': ' ' };
  var MI = { 'ℝ': ' R ', 'ℕ': ' N ', 'ℤ': ' Z ', 'ℚ': ' Q ', 'ℂ': ' C ', 'α': ' alpha ', 'β': ' bêta ', 'γ': ' gamma ', 'δ': ' delta ', 'Δ': ' delta ', 'ε': ' epsilon ',
    'θ': ' thêta ', 'λ': ' lambda ', 'μ': ' mu ', 'π': ' pi ', 'σ': ' sigma ', 'Σ': ' sigma ', 'φ': ' phi ', 'ω': ' oméga ', 'Ω': ' oméga ', 'ρ': ' rhô ' };
  function mathFr(n) {
    if (!n) return '';
    if (n.nodeType === 3) return n.textContent;
    var t = n.localName, k = [].slice.call(n.children), x = n.textContent.trim();
    function c(i) { return mathFr(k[i]); }
    function simple(e) { return e && (e.children.length === 0 || (e.localName === 'mrow' && e.children.length === 1 && e.children[0].children.length === 0)); }
    switch (t) {
      case 'annotation': case 'annotation-xml': case 'mphantom': return '';
      case 'semantics': return c(0);
      case 'mi': return MI[x] || (x.length > 1 ? ' ' + x + ' ' : x);
      case 'mn': return ' ' + x.replace('.', ',') + ' ';
      case 'mo': if (x === ',' && n.getAttribute('rspace') === '0em') return '\u0001';   /* virgule décimale : 3{,}46 */
        return MO[x] != null ? MO[x] : ' ' + x + ' ';
      case 'mtext': return ' ' + x + ' ';
      case 'mspace': return ' ';
      case 'mfrac': return simple(k[0]) && simple(k[1]) ? ' ' + c(0) + ' sur ' + c(1) + ' ' : ' fraction, ' + c(0) + ', sur, ' + c(1) + ', fin de fraction, ';
      case 'msqrt': return ' racine carrée de ' + k.map(mathFr).join('') + ', ';
      case 'mroot': return ' racine ' + c(1) + '-ième de ' + c(0) + ', ';
      case 'msup': {
        var e = k[1] ? k[1].textContent.trim() : '';
        if (e === '2') return c(0) + ' au carré ';
        if (e === '3') return c(0) + ' au cube ';
        if (e === '′' || e === '′′') return c(0) + (e.length > 1 ? ' seconde ' : ' prime ');
        return c(0) + ' puissance ' + c(1) + ', ';
      }
      case 'msub': return c(0) + ' indice ' + c(1) + ' ';
      case 'msubsup': {
        var b = k[0] ? k[0].textContent.trim() : '';
        if (b === '∫') return ' intégrale de ' + c(1) + ' à ' + c(2) + ' de ';
        return c(0) + ' indice ' + c(1) + ' puissance ' + c(2) + ', ';
      }
      case 'munder': {
        var u = k[0] ? k[0].textContent.trim() : '';
        if (u === 'lim') return ' limite quand ' + c(1) + ' de ';
        return c(0) + ' ' + c(1) + ' ';
      }
      case 'munderover': {
        var s = k[0] ? k[0].textContent.trim() : '';
        if (s === '∑') return ' somme pour ' + c(1) + ' jusqu\'à ' + c(2) + ' de ';
        if (s === '∫') return ' intégrale de ' + c(1) + ' à ' + c(2) + ' de ';
        return c(0) + ' de ' + c(1) + ' à ' + c(2) + ' ';
      }
      case 'mover': {
        var a = k[1] ? k[1].textContent.trim() : '';
        if (a === '→' || a === '⃗') return ' vecteur ' + c(0) + ' ';
        if (a === '‾' || a === '¯' || a === '_') return ' ' + c(0) + ' barre ';
        return c(0) + ' ' + c(1) + ' ';
      }
      case 'mtable': return k.map(mathFr).join(' ; ');
      default: return k.length ? k.map(mathFr).join('') : x;
    }
  }
  /* Formule encore en TeX (KaTeX pas encore chargé) : lecture simplifiée. */
  function texFr(s) {
    return s.replace(/\\(d|t)?frac\{([^{}]*)\}\{([^{}]*)\}/g, ' $2 sur $3 ').replace(/\^\{?2\}?/g, ' au carré ').replace(/\^\{?3\}?/g, ' au cube ')
      .replace(/\^\{([^{}]*)\}|\^(\w)/g, ' puissance $1$2 ').replace(/_\{([^{}]*)\}|_(\w)/g, ' indice $1$2 ').replace(/\\sqrt\{([^{}]*)\}/g, ' racine carrée de $1 ')
      .replace(/\\times|\\cdot/g, ' fois ').replace(/\\leq?slant|\\leq?/g, ' inférieur ou égal à ').replace(/\\geq?slant|\\geq?/g, ' supérieur ou égal à ')
      .replace(/\\neq/g, ' différent de ').replace(/\\infty/g, ' l\'infini ').replace(/\\in\b/g, ' appartient à ').replace(/\\(left|right|mathbb|mathrm|text|displaystyle|,|;|!|quad)/g, ' ')
      .replace(/\\([a-zA-Z]+)/g, ' $1 ').replace(/[{}$]/g, ' ').replace(/-/g, ' moins ').replace(/=/g, ' égale ').replace(/\+/g, ' plus ');
  }
  function texte(el) {
    var out = '';
    (function parcours(n) {
      if (n.nodeType === 3) { out += /\$/.test(n.textContent) ? n.textContent.replace(/\$\$?([^$]+)\$\$?/g, function (_, t) { return texFr(t); }) : n.textContent; return; }
      if (n.nodeType !== 1) return;
      if (n.hidden || n.getAttribute('aria-hidden') === 'true' || /^(SCRIPT|STYLE|TEMPLATE|SVG|svg|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(n.nodeName)) return;
      if (n.classList.contains('katex')) { var m = n.querySelector('math'); out += ' ' + (m ? mathFr(m) : '') + ' '; return; }
      if (n.classList.contains('katex-html')) return;
      if (n.nodeName === 'IMG') { if (n.alt) out += ' ' + n.alt + ' '; return; }
      if (/^(BR|LI|P|DIV|TD|TH)$/.test(n.nodeName)) out += ' ';
      for (var c = n.firstChild; c; c = c.nextSibling) parcours(c);
    })(el);
    return out.replace(/\s*\u0001\s*/g, ',').replace(/\s+/g, ' ').replace(/\s+([,.;:!?])/g, '$1').trim();
  }
  function phrases(t) {
    var p = t.match(/[^.!?…]+[.!?…]*\s*/g) || [t], r = [], cur = '';
    p.forEach(function (s) { if ((cur + s).length > 220 && cur) { r.push(cur); cur = s; } else cur += s; });
    if (cur.trim()) r.push(cur);
    return r.map(function (s) { return s.trim(); }).filter(Boolean);
  }
  function visible(e) { var r = e.getBoundingClientRect(); return (r.width || r.height) && getComputedStyle(e).visibility !== 'hidden'; }
  function blocs() {
    var main = d.getElementById('contenu') || d.querySelector('main') || d.body;
    return [].filter.call(main.querySelectorAll(SEL_BLOCS), function (e) {
      if (!visible(e) || e.closest('[aria-hidden="true"],[hidden],.pi-sr,dialog,.aff-outils')) return false;
      var p = e.parentElement && e.parentElement.closest(SEL_BLOCS); if (p && main.contains(p)) return false;
      return texte(e).length > 1;
    });
  }
  function marquer(el) {
    [].forEach.call(d.querySelectorAll('.aff-lu'), function (x) { x.classList.remove('aff-lu'); });
    if (el) {
      el.classList.add('aff-lu');
      var r = el.getBoundingClientRect();
      if (r.top < 70 || r.bottom > innerHeight - 90) el.scrollIntoView({ block: 'center', behavior: html.hasAttribute('data-a-m') ? 'auto' : 'smooth' });
      if (R) setTimeout(function () { var r2 = el.getBoundingClientRect(); placer(r2.top + Math.min(r2.height, bande()) / 2); }, 350);
    }
  }
  function parler(txt, fin) {
    var g = V.gen, u = new SpeechSynthesisUtterance(txt);
    u.lang = V.voix ? V.voix.lang : 'fr-FR'; if (V.voix) u.voice = V.voix;
    u.rate = A.vit === 1 ? .75 : A.vit === 2 ? 1.2 : .95;
    u.onend = function () { if (g === V.gen) fin(); };
    u.onerror = function (e) { if (g === V.gen && e.error !== 'interrupted' && e.error !== 'canceled') { message('La lecture s\'est arrêtée (' + e.error + ').'); stop(); } };
    S.speak(u);
  }
  function suite() {
    if (!V.actif) return;
    if (V.j < V.phrases.length) { var s = V.phrases[V.j++]; parler(s, suite); return; }
    if (V.seul || V.i < 0 || V.i + 1 >= V.blocs.length) { stop(true); return; }
    lireBloc(V.i + 1);
  }
  function lireBloc(i) {
    V.i = i; var el = V.blocs[i]; if (!el) { stop(true); return; }
    marquer(el); V.phrases = phrases(texte(el)); V.j = 0; suite();
  }
  function avecVoix(cb) {
    voixPretes(function (v) {
      V.voix = v;
      if (!S) { message('Ce navigateur ne sait pas lire à voix haute.'); return; }
      if (v && !v.localService && !A.vok) {
        message('La voix française de ce navigateur fonctionne en ligne : le texte lu est envoyé au service de voix du navigateur (' + v.name + '). Tu veux l\'utiliser ?',
          [['Oui, lire', function () { A.vok = 1; garder(); message(''); cb(); }], ['Non', function () { message('Lecture annulée. La page Accessibilité explique comment installer une voix sur l\'appareil.'); }]]);
        return;
      }
      if (!v) message('Aucune voix française trouvée : le navigateur lit avec sa voix par défaut.');
      cb();
    });
  }
  function demarrer(opts) {
    avecVoix(function () {
      S.cancel(); V.gen++; V.actif = true; V.seul = !!opts.seul; etatBoutons();
      if (opts.texte) { V.i = -1; V.blocs = []; marquer(null); V.phrases = phrases(opts.texte); V.j = 0; V.seul = true; suite(); return; }
      V.blocs = blocs(); lireBloc(Math.max(0, opts.depuis || 0));
    });
  }
  function stop(fini) { V.gen++; V.actif = false; if (S) S.cancel(); marquer(null); etatBoutons(); if (fini === true) V.i = -1; }
  var derniereSel = { t: '', h: 0 };
  d.addEventListener('selectionchange', function () {
    var s = w.getSelection && w.getSelection(), t = s ? String(s).trim() : '';
    if (t && !(O && O.contains(s.anchorNode))) derniereSel = { t: t, h: Date.now() };
    etatBoutons();
  });
  function selection() { var s = w.getSelection && String(w.getSelection()).trim(); if (s) return s; return Date.now() - derniereSel.h < 8000 ? derniereSel.t : ''; }
  function surClicBloc(e) {
    if (!A.v || e.button > 0 || e.defaultPrevented) return;
    var t = e.target;
    if (t.closest('a,button,input,select,textarea,label,summary,[role="button"],[tabindex]:not([tabindex="-1"]),.aff-outils,dialog,.katex-display,canvas,video,iframe')) return;
    if (String(w.getSelection && w.getSelection()).trim()) return;
    var main = d.getElementById('contenu') || d.querySelector('main'); if (!main || !main.contains(t)) return;
    var b = t.closest(SEL_BLOCS); if (!b || !main.contains(b)) return;
    var bs = blocs(), i = bs.indexOf(b);
    while (i < 0 && b.parentElement && (b = b.parentElement.closest(SEL_BLOCS))) i = bs.indexOf(b);
    if (i < 0) return;
    V.blocs = bs;
    avecVoix(function () { S.cancel(); V.gen++; V.actif = true; V.seul = true; etatBoutons(); lireBloc(i); });
  }
  var marques = false;
  function marquerLisibles(on) {
    if (on === marques) return; marques = on;
    var main = d.getElementById('contenu') || d.querySelector('main'); if (!main) return;
    [].forEach.call(main.querySelectorAll(SEL_BLOCS), function (e) { e.classList.toggle('aff-lisible', on); });
  }
  function voix(on) {
    if (on) { d.addEventListener('click', surClicBloc); marquerLisibles(true); }
    else { d.removeEventListener('click', surClicBloc); marquerLisibles(false); if (V.actif) stop(); }
  }

  /* ── Barre d'outils (règle, voix) ─────────────────────────────────── */
  var O = null, OM = null;
  function bouton(cls, icone, lbl, court) { return '<button type="button" class="' + cls + '">' + ico(icone) + '<span class="aff-o-lbl' + (court ? ' aff-o-lbl--court' : '') + '">' + lbl + '</span></button>'; }
  function outils() {
    var veut = !!(A.v || A.r);
    if (!veut) { if (O) { O.remove(); O = null; } return; }
    if (!O) {
      O = d.createElement('div'); O.className = 'aff-outils'; O.setAttribute('role', 'region'); O.setAttribute('aria-label', 'Outils de lecture');
      d.body.appendChild(O);
      O.addEventListener('mousedown', function (e) { if (e.target.closest('button')) e.preventDefault(); });   /* garde la sélection */
      O.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        if (b.classList.contains('aff-lire')) {
          if (V.actif) { stop(); return; }
          var s = selection(); if (s) { demarrer({ texte: s }); return; }
          demarrer({ depuis: V.i >= 0 ? V.i : 0 });
        } else if (b.classList.contains('aff-stop')) { stop(true); }
        else if (b.classList.contains('aff-prec')) { if (!V.blocs.length) V.blocs = blocs(); var i = Math.max(0, (V.i < 0 ? 0 : V.i) - 1); avecVoix(function () { S.cancel(); V.gen++; V.actif = true; V.seul = false; etatBoutons(); lireBloc(i); }); }
        else if (b.classList.contains('aff-suiv')) { if (!V.blocs.length) V.blocs = blocs(); var j = Math.min(V.blocs.length - 1, V.i + 1); avecVoix(function () { S.cancel(); V.gen++; V.actif = true; V.seul = false; etatBoutons(); lireBloc(j); }); }
        else if (b.classList.contains('aff-vit')) { A.vit = ((A.vit || 0) + 1) % 3; garder(); etatBoutons(); if (V.actif) { var k = V.i; V.j = Math.max(0, V.j - 1); S.cancel(); V.gen++; suite(); if (k < 0) {} } }
        else if (b.classList.contains('aff-regle-off')) { A.r = 0; garder(); appliquer(); synchro(); var a = O && O.querySelector('button'); if (a) a.focus(); else { var ab = d.querySelector('.aff-btn'); if (ab) ab.focus(); } }
        else if (b.dataset.act != null && OM && OM._act) { OM._act[+b.dataset.act](); }
      });
    }
    var h = '';
    if (A.v) h += '<span class="aff-outils__titre" aria-hidden="true">' + ico('son') + '</span>' +
      bouton('aff-lire', 'lecture', 'Lire') + bouton('aff-prec', 'prec', 'Paragraphe précédent', true) + bouton('aff-suiv', 'suiv', 'Paragraphe suivant', true) +
      '<button type="button" class="aff-vit">' + ico('minuteur') + '<span class="aff-o-lbl"></span></button>';
    if (A.r) h += bouton('aff-regle-off', 'regle', 'Retirer la règle');
    h += '<div class="aff-outils__msg" role="status" aria-live="polite"></div>';
    if (O.getAttribute('data-v') !== String(!!A.v) + !!A.r) { O.innerHTML = h; O.setAttribute('data-v', String(!!A.v) + !!A.r); OM = O.querySelector('.aff-outils__msg'); }
    etatBoutons();
  }
  function etatBoutons() {
    if (!O) return;
    var l = O.querySelector('.aff-lire');
    if (l) {
      var s = !V.actif && selection();
      l.innerHTML = ico(V.actif ? 'stop' : 'lecture') + '<span class="aff-o-lbl">' + (V.actif ? 'Arrêter' : s ? 'Lire la sélection' : (V.i >= 0 ? 'Reprendre' : 'Lire la page')) + '</span>';
    }
    var v = O.querySelector('.aff-vit');
    if (v) { v.querySelector('.aff-o-lbl').textContent = (A.vit === 1 ? 'Lent' : A.vit === 2 ? 'Rapide' : 'Normal'); v.setAttribute('aria-label', 'Vitesse de lecture : ' + (A.vit === 1 ? 'lente' : A.vit === 2 ? 'rapide' : 'normale') + '. Changer'); }
    var p = O.querySelector('.aff-prec'), n = O.querySelector('.aff-suiv');
    if (p) p.querySelector('span').textContent = 'Paragraphe précédent';
    if (n) n.querySelector('span').textContent = 'Paragraphe suivant';
  }
  function message(m, actions) {
    if (!O) outils(); if (!OM) return;
    OM.innerHTML = ''; OM._act = [];
    if (!m) return;
    var p = d.createElement('p'); p.style.margin = '0'; p.textContent = m; OM.appendChild(p);
    if (actions) {
      var z = d.createElement('div'); z.className = 'aff-o-actions';
      actions.forEach(function (a, i) { var b = d.createElement('button'); b.type = 'button'; b.textContent = a[0]; b.dataset.act = i; OM._act[i] = a[1]; z.appendChild(b); });
      OM.appendChild(z); setTimeout(function () { var b = z.querySelector('button'); if (b) b.focus(); }, 50);
    }
  }

  /* ── Zones qui défilent de côté (formule longue, tableau) : atteignables au clavier (WCAG 2.1.1) ── */
  var FOC = 'a[href],button,input,select,textarea,summary,[tabindex]:not([tabindex="-1"])';
  function defilables() {
    var main = d.getElementById('contenu') || d.querySelector('main'); if (!main) return;
    [].forEach.call(main.querySelectorAll('.hm-formule,.katex-display,pre,.table-wrap,.tableau,[data-defile]'), function (e) {
      if (e.closest('[aria-hidden="true"],[inert]')) return;
      var s = getComputedStyle(e), deborde = /(auto|scroll)/.test(s.overflowX) && e.scrollWidth > e.clientWidth + 1;
      if (deborde && !e.hasAttribute('tabindex') && !e.querySelector(FOC)) { e.setAttribute('tabindex', '0'); e.setAttribute('data-aff-tab', ''); }
      else if (!deborde && e.hasAttribute('data-aff-tab')) { e.removeAttribute('tabindex'); e.removeAttribute('data-aff-tab'); }
    });
  }
  var minDef = 0;
  function plusTard() { clearTimeout(minDef); minDef = setTimeout(defilables, 250); }

  /* ── Démarrage ────────────────────────────────────────────────────── */
  function init() {
    /* Réglage d'avant le cookie partagé : recopié une fois, pour que π Pi le retrouve. */
    if (biscuit() === null && Object.keys(A).length) garder();
    if (A.c && A.cp && theme() !== (A.cp === 'blanc' ? 'light' : 'dark')) poserTheme(A.cp === 'blanc' ? 'light' : 'dark');
    else if (A.c && !A.cp) { A.cp = theme() === 'light' ? 'blanc' : 'noir'; garder(); }
    appliquer();
    w.addEventListener('pageshow', function (e) { if (e.persisted) relire(); });
    d.addEventListener('visibilitychange', function () { if (d.visibilityState === 'visible') relire(); });
    plusTard(); w.addEventListener('load', plusTard); w.addEventListener('resize', plusTard);
    new MutationObserver(plusTard).observe(html, { attributes: true, attributeFilter: ['data-a-t', 'data-a-p', 'data-a-e'] });
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(plusTard);
    /* Formules mises en forme plus tard (KaTeX à la demande) : nouvelle vérification. */
    var mc = d.getElementById('contenu'); if (mc) new MutationObserver(function (l) { for (var i = 0; i < l.length; i++) if (l[i].addedNodes.length) { plusTard(); break; } }).observe(mc, { childList: true, subtree: true });
    [].forEach.call(d.querySelectorAll('[data-aff-ouvrir]'), function (b) { b.addEventListener('click', ouvrir); });
    if (location.hash === '#affichage-adapte') ouvrir();
    w.addEventListener('pagehide', function () { if (S && V.actif) S.cancel(); });
  }
  w.PiAffichage = { ouvrir: ouvrir, fermer: fermer, reglages: function () { return JSON.parse(JSON.stringify(A)); } };
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init); else init();
})();
