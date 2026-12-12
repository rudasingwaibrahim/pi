/* ═══════════════════════════════════════════════════════════════════
   π Pi — carnets d'activité (pages /<niveau>/<chapitre>/carnet-<n>/), repris de Σ Sigma (assets/js/carnet.js).
   Changements propres à Pi : identifiant « pi-<niveau>-<chapitre>-a<n> » (accepté par le script du professeur),
   noms des outils « lutin » (Scratch simulé) et « tableur » (tableur de Pi), méta-données lues sur la page.
   Texte d'origine (Sigma) : Carnet des activités en ligne (pages /en-ligne/<chapitre>-a<n>/)
   ---------------------------------------------------------------------
   Transforme, sans rien réécrire, chaque activité de _data/activites_en_ligne.yml en carnet :
   un seul document où se suivent la situation, les questions (une cellule par question, avec
   « Ta réponse » et « Étape terminée »), l'outil (Python, GeoGebra, tableur GeoGebra, NumWorks,
   Scratch, outils de SNT et de SES) à sa place, puis « Rendre mon travail ».
   Le moteur est celui de l'Atelier de code (assets/js/atelier.js, window.SigmaAtelier) : même
   sauvegarde sur l'appareil (réglage « sigma-appareil »), même fichier « Télécharger mon travail »,
   même envoi au professeur (action « atelier-rendre », identifiant « en-ligne-<chapitre>-a<n> »),
   le professeur lit le fichier .html autonome rendu (téléchargé ou reçu par le script Google).

   Découpage de la consigne (champ HTML « consigne ») :
     - <ol> au premier niveau : chaque <li> est une question (1, 2, 3… ; A.1, A.2… dans une partie) ;
     - <p> qui commence par <b>1.</b>, <b>A. 2.</b>… : une question ; les paragraphes suivants s'y rattachent ;
     - <p> qui commence par <b>A.</b> seul (ou « <b>A. Titre</b> ») : titre de partie ; suivi d'un texte, c'est
       une question « Partie A » ;
     - paragraphe « … se traite(nt) sur la fiche … » : note, sans réponse à rédiger ;
     - texte avant la première question : situation.
   Place de l'outil : après la première question qui en parle (tableur, logiciel, Python, cellule…),
   sinon après la première question. Pour imposer une place : champ « outil_apres: N » de l'activité
   (0 = avant la première question, N = après la N-ième question).
   API : window.SigmaCarnet.definition({ ch, act, meta }) → définition de carnet (sert aussi à la vue en lecture).
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var doc = document;

  var RE_Q = /^\s*(?:([A-Z])\s*[.)]\s*)?(\d+)\s*[.)]?\s*$/;      /* « 1. », « A. 2. », « 3) » (texte en gras) */
  var RE_PARTIE = /^\s*(?:Partie\s+)?([A-Z])\s*[.)—:-]/;            /* « A. », « B. Manipulation… » */
  var RE_FICHE = /se\s+(?:trait|trac|fai[ts]|font|rédig|dessin|complèt)\w*\s+sur\s+la\s+fiche|^\s*sur\s+la\s+fiche\b/i;
  /* question entièrement sur papier (tracé, figure, tableau de la fiche) : note « se fait sur la fiche », sans « Ta réponse » */
  var RE_PAPIER = /\bse\s+(?:fait|font|trace|tracent|traite|traitent|dessine|dessinent|complète|complètent)\s+sur\s+la\s+fiche\b/i;
  var RE_OUTIL = /tableur|feuille\s+de\s+calcul|logiciel|geogebra|python|console|programme|script|calculatrice|émulateur|numworks|cellule|saisir|tape[rz]?\b|outil|simulat|éditeur|curseur|tracer|scratch|en\s+ligne/i;

  function texte(n) { return (n.textContent || '').replace(/\s+/g, ' ').trim(); }
  function htmlDe(n) { return n.outerHTML || (n.textContent ? '<p>' + n.textContent + '</p>' : ''); }
  /* premier élément en gras d'un paragraphe, s'il ouvre le paragraphe */
  function grasEnTete(p) {
    var c = p.firstChild;
    while (c && c.nodeType === 3 && !c.textContent.trim()) c = c.nextSibling;
    return c && c.nodeType === 1 && /^(B|STRONG)$/.test(c.tagName) ? c : null;
  }

  function decouper(html) {
    var box = doc.createElement('div'); box.innerHTML = html || '';
    var items = [], cour = null, partie = '';
    function pousser(kind, o) { cour = { kind: kind, label: o.label || '', titre: o.titre || '', html: o.html || '', sansNumero: !!o.sansNumero }; items.push(cour); return cour; }
    function ajouter(h) {
      if (cour && (cour.kind === 'question' || cour.kind === 'contexte')) cour.html += '\n' + h;   /* « \n » : deux paragraphes ne se collent jamais */
      else pousser(items.some(function (x) { return x.kind === 'question'; }) ? 'note' : 'contexte', { html: h });
    }
    Array.prototype.forEach.call(box.childNodes, function (n) {
      if (n.nodeType === 3) { if (n.textContent.trim()) ajouter('<p>' + n.textContent.trim() + '</p>'); return; }
      if (n.nodeType !== 1) return;
      var tag = n.tagName;
      if (tag === 'OL') {
        var dep = parseInt(n.getAttribute('start') || '1', 10) || 1;
        Array.prototype.forEach.call(n.children, function (li, i) {
          if (li.tagName !== 'LI') return;
          var num = String(dep + i);
          var lab = partie ? partie + '.' + num : num;
          if (RE_PAPIER.test(li.textContent)) { pousser('note', { html: '<p><b>Question ' + lab + ' :</b> ' + li.innerHTML + '</p>' }); cour = null; return; }
          pousser('question', { label: lab, html: '<div>' + li.innerHTML + '</div>' });
        });
        return;
      }
      if (tag === 'P' || tag === 'DIV') {
        var b = grasEnTete(n), tb = b ? texte(b) : '', m;
        /* numéros en gras dans le paragraphe (« <b>1.</b> … <b>2.</b> … ») : une question par numéro.
           Le numéro est retiré du texte : il figure déjà dans le titre de la cellule et sur le fil. */
        var nums = Array.prototype.filter.call(n.children, function (c) { return /^(B|STRONG)$/.test(c.tagName) && RE_Q.test(texte(c)); });
        if (nums.length) {
          /* « <b>B.</b> … <b>1.</b> … » : la partie change AVANT les numéros */
          var mp = b && nums.indexOf(b) < 0 ? RE_PARTIE.exec(tb) : null;
          if (mp) partie = mp[1];
          var seg = null, avant = doc.createElement('p');
          Array.prototype.slice.call(n.childNodes).forEach(function (x) {
            if (nums.indexOf(x) >= 0) {
              var mm = RE_Q.exec(texte(x)); if (mm[1]) partie = mm[1];
              seg = { label: (mm[1] || partie ? (mm[1] || partie) + '.' : '') + mm[2], p: doc.createElement('p') };
              seg.p.setAttribute('data-q', seg.label); avant.__segs = (avant.__segs || []).concat([seg]); return;
            }
            (seg ? seg.p : avant).appendChild(x.cloneNode(true));
          });
          if (avant.textContent.trim()) {
            if (mp) { pousser('partie', { label: partie, html: avant.outerHTML }); cour = null; }
            else ajouter(avant.outerHTML);
          }
          (avant.__segs || []).forEach(function (sg) {
            if (sg.p.firstChild && sg.p.firstChild.nodeType === 3) sg.p.firstChild.textContent = sg.p.firstChild.textContent.replace(/^\s+/, '');
            sg.p.removeAttribute('data-q');
            if (RE_PAPIER.test(sg.p.textContent)) { sg.p.insertAdjacentHTML('afterbegin', '<b>Question ' + sg.label + ' :</b> '); pousser('note', { html: sg.p.outerHTML }); cour = null; return; }
            pousser('question', { label: sg.label, html: sg.p.outerHTML });
          });
          return;
        }
        if (b && (m = RE_PARTIE.exec(tb))) {
          partie = m[1];
          var reste = texte(n).slice(texte(b).length).trim();
          if (reste.length < 3) { pousser('partie', { label: partie, html: htmlDe(n) }); cour = null; return; }
          /* « <b>A.</b> texte » : la lettre seule est retirée (elle est dans le titre « Partie A ») */
          var cp = n.cloneNode(true), gp = grasEnTete(cp);
          if (gp && /^\s*[A-Z]\s*[.)]?\s*$/.test(texte(gp))) { gp.remove(); if (cp.firstChild && cp.firstChild.nodeType === 3) cp.firstChild.textContent = cp.firstChild.textContent.replace(/^\s+/, ''); }
          pousser('question', { label: partie, titre: 'Partie ' + partie, html: htmlDe(cp) });
          return;
        }
        if (RE_FICHE.test(texte(n))) { pousser('note', { html: htmlDe(n) }); return; }
        ajouter(htmlDe(n)); return;
      }
      ajouter(htmlDe(n));
    });
    /* « <b>A. Titre.</b> texte d'introduction » suivi des questions A.1, A.2… : c'est l'introduction de la partie, pas une question */
    items.forEach(function (x, i) {
      var y = items[i + 1];
      if (x.kind === 'question' && /^Partie /.test(x.titre) && y && y.kind === 'question' && y.label.indexOf(x.label + '.') === 0) { x.kind = 'partie'; x.titre = ''; }
    });
    if (!items.some(function (x) { return x.kind === 'question'; })) {
      /* aucune question repérée : la consigne, puis l'outil (outil_apres = 0), puis une étape « Ce que tu retiens » */
      return [{ kind: 'contexte', html: html || '' }, { kind: 'question', label: '1', titre: 'Ce que tu retiens', sansNumero: true,
        html: '<p>Note ici ce que tu as fait et observé avec l\'outil.</p>' }];
    }
    return items;
  }

  function definition(o) {
    var act = o.act || {}, meta = o.meta || {}, items = decouper(act.consigne);
    var id = 'pi-' + o.ch + '-a' + act.n;
    var cellules = [], nQ = 0, nT = 0;
    var questions = items.filter(function (x) { return x.kind === 'question'; });
    /* place de l'outil : rang de la question après laquelle il s'insère (0 = avant la première) */
    var apres = act.outil_apres;
    /* noms du programme cités entre <code> dans une question (« la fonction seuil », « la ligne 3 ») : l'outil doit venir avant */
    var src = (act.blocs || []).map(function (b) { return (b.code || '') + '\n' + (b.console || ''); }).join('\n');
    function citeCode(h) { return (h.match(/<code>[^<]+<\/code>/g) || []).some(function (c) { var w = c.replace(/<\/?code>/g, '').replace(/[(.\[].*$/, '').trim(); return w.length > 1 && src.indexOf(w) >= 0; }); }
    if (apres == null && questions.length === 1 && questions[0].sansNumero) apres = 0;
    if (apres == null) {
      apres = 1;
      for (var i = 0; i < questions.length; i++) {
        var t = questions[i].html.replace(/<[^>]+>/g, ' ');
        if (RE_OUTIL.test(t) || /\blignes?\s+\d/i.test(t) || citeCode(questions[i].html)) { apres = i + 1; break; }
      }
    }
    apres = Math.max(0, Math.min(questions.length, +apres || 0));
    var outils = (act.blocs || []).map(function (b, k) { return { type: 'outil', id: 'o' + (k + 1), rang: k, titre: nomBloc(b), bloc: resumeBloc(b) }; });
    function placerOutils() { outils.forEach(function (c) { cellules.push(c); }); outils = []; }
    if (apres === 0) {
      /* avant la première question, mais après la situation */
      var iq = items.findIndex(function (x) { return x.kind === 'question'; });
      items.splice(iq, 0, { kind: 'outils' });
    }
    items.forEach(function (x) {
      if (x.kind === 'outils') return placerOutils();
      if (x.kind === 'question') {
        nQ++;
        cellules.push({ type: 'etape', id: 'q' + nQ, etiquette: x.label || String(nQ), puce: x.sansNumero ? '✎' : x.titre && /^Partie/.test(x.titre) ? x.label : (x.label || String(nQ)),
          titre: x.titre || ('Question ' + (x.label || nQ)), html: x.html });
        if (nQ === apres) placerOutils();
        return;
      }
      nT++;
      cellules.push({ type: 'texte', id: 't' + nT, role: x.kind, html: x.html });
    });
    placerOutils();
    return {
      id: id, version: 1, mode: 'carnet',
      titre: 'Carnet ' + act.n + ' — ' + (act.titre || ''),
      classe: meta.classe || '', theme: meta.chapitre || '', duree: act.duree || '', outils: act.outils || '',
      source: act.source || '', cellules: cellules
    };
  }
  function nomBloc(b) {
    if (b.titre) return b.titre;
    if (b.type === 'geogebra') return /^S/.test(b.perspective || '') ? 'Tableur de GeoGebra' : 'GeoGebra';
    return { python: 'Python', numworks: 'Calculatrice NumWorks', scratch: 'Scratch', pyimage: 'Python sur une image', lutin: 'Scratch simulé', tableur: 'Tableur', calculatrice: 'Calculatrice' }[b.type] || 'Outil de l\'activité';
  }
  /* ce qu'il faut de l'outil pour la vue du professeur (pas les données volumineuses) */
  function resumeBloc(b) {
    var r = { type: b.type, titre: nomBloc(b) };
    ["app", "perspective", "code", "url", "cellules", "colonnes", "lignes", "graphique", "trigo"].forEach(function (k) { if (b[k] != null) r[k] = b[k]; });
    return r;
  }

  /* ── Montage sur la page de l'activité ─────────────────────────── */
  function monter() {
    var R = doc.querySelector('[data-carnet]');
    var A = window.SigmaAtelier;
    if (!R || !A) return;
    var src = R.querySelector('script[data-carnet-act]'), sm = R.querySelector('script[data-carnet-meta]'), act, meta;
    try { act = JSON.parse(src.textContent); meta = JSON.parse(sm.textContent); } catch (e) { return; }
    var def = definition({ ch: R.getAttribute('data-ch'), act: act, meta: meta });
    var outils = {};
    Array.prototype.forEach.call(R.querySelectorAll('[data-ael-bloc]'), function (s) { outils[+s.getAttribute('data-ael-bloc')] = s; });
    var nav = R.querySelector('.ael-retour');
    var racine = doc.createElement('div');
    R.insertBefore(racine, R.firstChild);
    /* ce que le carnet remplace : la consigne d'un seul bloc et la phrase « Rédige tes réponses sur ta feuille » */
    Array.prototype.forEach.call(R.querySelectorAll('[data-carnet-sans]'), function (x) { x.remove(); });
    A.monter(racine, def, { envoi: (R.getAttribute('data-envoi') || '').trim(), url: location.pathname, outils: outils, entete: nav });
    R.classList.add('is-carnet');
  }

  window.PiCarnet = window.SigmaCarnet = { definition: definition, decouper: decouper };
  if (doc.querySelector('[data-carnet]')) {
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', monter); else monter();
  }
})();
