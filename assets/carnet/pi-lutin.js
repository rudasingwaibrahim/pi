/* ═══════════════════════════════════════════════════════════════════
   π Pi — « Scratch simulé » des carnets (outil « lutin », sections [data-lutin]).
   Scratch ne s'intègre pas dans une page : ici, l'élève écrit les blocs Scratch en français, un bloc par
   ligne (exactement les mots des blocs de Scratch 3), et voit aussitôt son script dessiné en blocs colorés.
   Le drapeau vert exécute le script : le lutin se déplace et trace sur une scène de 480 × 360 pas,
   repère de Scratch (origine au centre, x de −240 à 240, y de −180 à 180, direction 90 = vers la droite).
   Blocs reconnus :
     quand le drapeau vert est cliqué · effacer tout · stylo en position d'écriture · relever le stylo
     avancer de N pas · tourner ↻ de N degrés (ou « tourner à droite de ») · tourner ↺ de N degrés (« à gauche »)
     s'orienter à N · aller à x: A y: B · ajouter N à x · ajouter N à y · mettre x à N · mettre y à N
     mettre la couleur du stylo à rouge | bleu | vert | noir | orange | violet | rose · mettre la taille du stylo à N
     répéter N fois … fin · répéter jusqu'à ce que C … fin · répéter indéfiniment … fin
     si C alors … (sinon …) fin · définir Nom … fin, puis « Nom » pour l'utiliser
     mettre V à E · ajouter E à V · dire E · dire E pendant N secondes · penser E · attendre N secondes
     demander Q et attendre (la réponse s'écrit sous la scène ; « réponse » la contient) · cacher · montrer
   Expressions : nombres (virgule ou point), "texte", variables (noms avec espaces permis), réponse,
     abscisse x, ordonnée y, direction, + − * / (× ÷ acceptés), modulo, < > =, et, ou, non, parenthèses,
     nombre aléatoire entre A et B, regrouper A et B (dans « dire »).
   Le programme est enregistré par le carnet (champ [data-pi-code]) ; le dessin obtenu est joint au travail
   (événement « pi-outil-etat », image PNG). Rien n'est envoyé : tout s'exécute sur l'appareil.
   API : window.PiLutin.analyser(texte) → { arbre, erreurs } (sert aux tests).
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var doc = document;
  var LIMITE = 300000;            /* nombre maximal de blocs exécutés (boucle sans fin) */

  function sansAccent(s) { return s.normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function norm(s) { return sansAccent(String(s).replace(/[’ʼ`]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase()); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function Erreur(ligne, msg) { this.ligne = ligne; this.message = msg; }

  /* ── Analyse : texte → arbre de blocs ─────────────────────────────── */
  var CAT = { mvt: 'mouvement', sty: 'stylo', ctl: 'contrôle', evt: 'événement', app: 'apparence', cap: 'capteurs', vars: 'variables', perso: 'mes blocs' };
  var MOTS_RES = ['x', 'y', 'la couleur du stylo', 'la taille du stylo'];

  function analyser(texte) {
    var lignes = String(texte || '').split('\n'), erreurs = [];
    /* noms des variables et des blocs définis (passe préalable) */
    var vars = {}, blocs = {};
    lignes.forEach(function (l) {
      var n = norm(l), m;
      if ((m = /^mettre (.+?) a (.+)$/.exec(n)) && MOTS_RES.indexOf(m[1]) < 0) vars[m[1]] = 1;
      if ((m = /^ajouter (.+) a (.+)$/.exec(n)) && MOTS_RES.indexOf(m[2]) < 0) vars[m[2]] = 1;
      if ((m = /^definir (.+)$/.exec(n))) blocs[m[1]] = 1;
    });
    var nomsVars = Object.keys(vars).sort(function (a, b) { return b.length - a.length; });
    var racine = { type: 'script', corps: [], ligne: 0 }, pile = [racine], defs = {};
    function cour() { return pile[pile.length - 1]; }
    function pousser(nd) { var c = cour(); (c.dansSinon ? c.sinon : c.corps).push(nd); }
    lignes.forEach(function (brut, i) {
      var L = i + 1, t = brut.trim(), n = norm(brut), m, nd = null;
      if (!t || /^(#|\/\/)/.test(t)) return;
      try {
        if (/^quand (le )?(drapeau|🏁)( vert)? (est )?clique$/.test(n) || /^quand 🏁 est clique$/.test(n)) nd = { type: 'chapeau', cat: 'evt' };
        else if ((m = /^definir (.+)$/.exec(n))) {
          if (pile.length > 1) throw new Erreur(L, '« définir » doit être écrit hors de toute boucle (ferme d\'abord les blocs ouverts avec « fin »).');
          var d = { type: 'definir', nom: m[1], titre: t.replace(/^d[ée]finir\s+/i, ''), corps: [], ligne: L, cat: 'perso', texte: t };
          defs[m[1]] = d; racine.corps.push(d); pile.push(d); return;
        }
        else if ((m = /^repeter jusqu'a ce que (.+)$/.exec(n))) nd = { type: 'jusqua', cond: expr(m[1], L), corps: [], cat: 'ctl', ouvre: true };
        else if (/^repeter indefiniment$/.test(n)) nd = { type: 'toujours', corps: [], cat: 'ctl', ouvre: true };
        else if ((m = /^repeter (.+) fois$/.exec(n))) nd = { type: 'repeter', n: expr(m[1], L), corps: [], cat: 'ctl', ouvre: true };
        else if ((m = /^si (.+) alors$/.exec(n))) nd = { type: 'si', cond: expr(m[1], L), corps: [], sinon: [], cat: 'ctl', ouvre: true };
        else if (n === 'sinon') {
          var c = cour(); if (c.type !== 'si' || c.dansSinon) throw new Erreur(L, '« sinon » sans « si … alors » ouvert.');
          c.dansSinon = true; c.ligneSinon = L; return;
        }
        else if (/^fin\b/.test(n)) {
          if (pile.length < 2) throw new Erreur(L, '« fin » de trop : aucune boucle ni aucun bloc n\'est ouvert.');
          pile.pop(); return;
        }
        else if ((m = /^avancer de (.+?)( pas)?$/.exec(n))) nd = { type: 'avancer', v: expr(m[1], L), cat: 'mvt' };
        else if ((m = /^tourner (?:a )?(droite|↻|gauche|↺) de (.+?)( degres?)?$/.exec(n))) nd = { type: 'tourner', sens: /droite|↻/.test(m[1]) ? 1 : -1, v: expr(m[2], L), cat: 'mvt' };
        else if ((m = /^tourner de (.+?)( degres?)? (?:a |vers la )?(droite|gauche)$/.exec(n))) nd = { type: 'tourner', sens: m[3] === 'droite' ? 1 : -1, v: expr(m[1], L), cat: 'mvt' };
        else if ((m = /^s'orienter (?:a|en direction de) (.+?)( degres?)?$/.exec(n))) nd = { type: 'orienter', v: expr(m[1], L), cat: 'mvt' };
        else if ((m = /^aller a x ?:? ?(.+?) ?y ?:? ?(.+)$/.exec(n))) nd = { type: 'aller', x: expr(m[1], L), y: expr(m[2], L), cat: 'mvt' };
        else if ((m = /^ajouter (.+) a (x|y)$/.exec(n))) nd = { type: 'ajxy', axe: m[2], v: expr(m[1], L), cat: 'mvt' };
        else if ((m = /^mettre (x|y) a (.+)$/.exec(n))) nd = { type: 'metxy', axe: m[1], v: expr(m[2], L), cat: 'mvt' };
        else if (n === 'effacer tout') nd = { type: 'effacer', cat: 'sty' };
        else if (/^stylo en position d'ecriture$/.test(n) || n === 'poser le stylo') nd = { type: 'stylo', bas: true, cat: 'sty' };
        else if (n === 'relever le stylo') nd = { type: 'stylo', bas: false, cat: 'sty' };
        else if ((m = /^mettre la couleur du stylo a (.+)$/.exec(n))) nd = { type: 'couleur', v: m[1], cat: 'sty' };
        else if ((m = /^mettre la taille du stylo a (.+)$/.exec(n))) nd = { type: 'taille', v: expr(m[1], L), cat: 'sty' };
        else if ((m = /^(dire|penser) (.+?) pendant (.+?) secondes?$/.exec(n))) nd = { type: 'dire', v: exprDire(t, L, true), duree: expr(m[3], L), cat: 'app' };
        else if ((m = /^(dire|penser) (.+)$/.exec(n))) nd = { type: 'dire', v: exprDire(t, L, false), cat: 'app' };
        else if ((m = /^demander (.+) et attendre$/.exec(n))) nd = { type: 'demander', v: exprTexte(t.replace(/^demander\s+/i, '').replace(/\s+et\s+attendre\s*$/i, ''), L), cat: 'cap' };
        else if ((m = /^attendre (.+?) secondes?$/.exec(n))) nd = { type: 'attendre', v: expr(m[1], L), cat: 'ctl' };
        else if (n === 'cacher' || n === 'montrer') nd = { type: 'visible', v: n === 'montrer', cat: 'app' };
        else if ((m = /^mettre (.+?) a (.+)$/.exec(n))) nd = { type: 'metvar', nom: m[1], v: exprTexte(t.replace(/^mettre\s+.+?\s+[àa]\s+/i, ''), L), cat: 'vars' };
        else if ((m = /^ajouter (.+) a (.+)$/.exec(n))) nd = { type: 'ajvar', nom: m[2], v: expr(m[1], L), cat: 'vars' };
        else if (blocs[n]) nd = { type: 'appel', nom: n, cat: 'perso' };
        else if (/\.\.\.|…/.test(n)) throw new Erreur(L, 'complète les pointillés de ce bloc : « ' + t + ' ».');
        else throw new Erreur(L, 'je ne connais pas le bloc « ' + t + ' ». Vérifie l\'orthographe (mêmes mots que dans Scratch) ou utilise les boutons au-dessus du script.');
      } catch (e) {
        if (!(e instanceof Erreur)) e = new Erreur(L, e.message || String(e));
        erreurs.push(e); nd = { type: 'inconnu', cat: 'err' };
      }
      nd.ligne = L; nd.texte = t;
      pousser(nd);
      if (nd.ouvre) pile.push(nd);
    });
    if (pile.length > 1) { var o = cour(); erreurs.push(new Erreur(o.ligne, 'le bloc « ' + o.texte + ' » n\'est pas fermé : ajoute une ligne « fin » à la fin de son contenu.')); }
    return { arbre: racine, defs: defs, erreurs: erreurs, vars: nomsVars };

    /* expressions */
    function exprTexte(s, L) { s = s.trim(); if (/^"\s*(…|\.\.\.)+\s*"$/.test(s)) throw new Erreur(L, 'complète les pointillés : « ' + s + ' ».'); if (/^".*"$/.test(s)) return { k: 'str', v: s.slice(1, -1) }; if (/^«.*»$/.test(s)) return { k: 'str', v: s.slice(1, -1).trim() }; return exprOuTexte(s, L); }
    function exprOuTexte(s, L) {
      try { return expr(s, L); }
      catch (e) { if (/\.\.\.|…/.test(s)) throw e; return { k: 'str', v: s }; }
    }
    function exprDire(t, L, avecDuree) {
      var s = t.replace(/^(dire|penser)\s+/i, '');
      if (avecDuree) s = s.replace(/\s+pendant\s+.+?\s+secondes?\s*$/i, '');
      var m = /^regrouper\s+(.+)\s+et\s+(.+)$/i.exec(s);
      if (m) return { k: 'concat', a: exprTexte(m[1], L), b: exprTexte(m[2], L) };
      return exprTexte(s, L);
    }
    function expr(src, L) { return Expr(src, L, nomsVars); }
  }

  /* ── Expressions (analyse descendante) ────────────────────────────── */
  function Expr(src, L, nomsVars) {
    var s = norm(src);
    if (/\.\.\.|…/.test(s)) throw new Erreur(L, 'complète les pointillés : « ' + src.trim() + ' ».');
    var toks = [], i = 0, rep = [];
    /* « nombre aléatoire entre A et B » → alea(A ; B) */
    s = s.replace(/nombre aleatoire entre (\(?-?[\w.,§]+\)?) et (\(?-?[\w.,§]+\)?)/g, 'alea($1;$2)');
    s = s.replace(/abscisse x|position x|x position/g, '§ax§').replace(/ordonnee y|position y|y position/g, '§oy§');
    nomsVars.forEach(function (v, k) { var re = new RegExp('(^|[^\\w§])' + v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\w])', 'g'); s = s.replace(re, function (_, a) { rep[k] = v; return a + '§v' + k + '§'; }); });
    while (i < s.length) {
      var c = s[i], m, r = s.slice(i);
      if (c === ' ') { i++; continue; }
      if ((m = /^\d+(?:[.,]\d+)?/.exec(r))) { toks.push({ t: 'n', v: parseFloat(m[0].replace(',', '.')) }); i += m[0].length; continue; }
      if ((m = /^"([^"]*)"/.exec(r))) { toks.push({ t: 's', v: m[1] }); i += m[0].length; continue; }
      if ((m = /^§v(\d+)§/.exec(r))) { toks.push({ t: 'var', v: rep[+m[1]] }); i += m[0].length; continue; }
      if (r.indexOf('§ax§') === 0) { toks.push({ t: 'rep', v: 'x' }); i += 4; continue; }
      if (r.indexOf('§oy§') === 0) { toks.push({ t: 'rep', v: 'y' }); i += 4; continue; }
      if ((m = /^(modulo|et|ou|non)(?![\w])/.exec(r))) { toks.push({ t: 'op', v: m[1] }); i += m[0].length; continue; }
      if ((m = /^(reponse|direction)(?![\w])/.exec(r))) { toks.push({ t: 'rep', v: m[1] }); i += m[0].length; continue; }
      if ((m = /^alea(?=\()/.exec(r))) { toks.push({ t: 'fn', v: 'alea' }); i += 4; continue; }
      if ('+-*/×÷<>=();'.indexOf(c) >= 0) { toks.push({ t: 'op', v: c === '×' ? '*' : c === '÷' ? '/' : c }); i++; continue; }
      if ((m = /^[a-z_][\w]*/.exec(r))) throw new Erreur(L, '« ' + m[0] + ' » n\'est ni un nombre ni une variable de ton programme (une variable se crée avec « mettre … à … »).');
      throw new Erreur(L, 'caractère inattendu « ' + c + ' » dans « ' + src.trim() + ' ».');
    }
    var p = 0;
    function voir() { return toks[p]; }
    function est(v) { var t = toks[p]; return t && t.t === 'op' && t.v === v; }
    function prendre(v) { if (!est(v)) throw new Erreur(L, 'il manque « ' + v + ' » dans « ' + src.trim() + ' ».'); p++; }
    function ou() { var a = et(); while (est('ou')) { p++; a = { k: 'bin', op: 'ou', a: a, b: et() }; } return a; }
    function et() { var a = non(); while (est('et')) { p++; a = { k: 'bin', op: 'et', a: a, b: non() }; } return a; }
    function non() { if (est('non')) { p++; return { k: 'non', a: non() }; } return cmp(); }
    function cmp() { var a = add(); while (est('<') || est('>') || est('=')) { var o = toks[p++].v; a = { k: 'bin', op: o, a: a, b: add() }; } return a; }
    function add() { var a = mul(); while (est('+') || est('-')) { var o = toks[p++].v; a = { k: 'bin', op: o, a: a, b: mul() }; } return a; }
    function mul() { var a = un(); while (est('*') || est('/') || est('modulo')) { var o = toks[p++].v; a = { k: 'bin', op: o, a: a, b: un() }; } return a; }
    function un() { if (est('-')) { p++; return { k: 'neg', a: un() }; } return prim(); }
    function prim() {
      var t = voir();
      if (!t) throw new Erreur(L, 'expression incomplète : « ' + src.trim() + ' ».');
      if (t.t === 'n') { p++; return { k: 'num', v: t.v }; }
      if (t.t === 's') { p++; return { k: 'str', v: t.v }; }
      if (t.t === 'var') { p++; return { k: 'var', v: t.v }; }
      if (t.t === 'rep') { p++; return { k: 'rep', v: t.v }; }
      if (t.t === 'fn') { p++; prendre('('); var a = ou(); prendre(';'); var b = ou(); prendre(')'); return { k: 'alea', a: a, b: b }; }
      if (est('(')) { p++; var e = ou(); prendre(')'); return e; }
      throw new Erreur(L, '« ' + t.v + ' » mal placé dans « ' + src.trim() + ' ».');
    }
    if (!toks.length) throw new Erreur(L, 'il manque une valeur.');
    var res = ou();
    if (p < toks.length) throw new Erreur(L, 'je ne comprends pas la fin de « ' + src.trim() + ' ».');
    return res;
  }

  /* ── Affichage du script en blocs Scratch ─────────────────────────── */
  function pastilles(t) {
    return esc(t).replace(/(^|[\s(:])(-?\d+(?:[.,]\d+)?|…|\.\.\.)(?=$|[\s):])/g, function (_, a, n) { return a + '<span class="lu-n">' + n + '</span>'; })
      .replace(/(↻|↺)/g, '<span class="lu-fl">$1</span>');
  }
  function blocsHTML(nds) {
    return nds.map(function (nd) {
      var cls = 'lu-b lu-b--' + (nd.cat || 'err'), t = pastilles(nd.texte || '');
      if (nd.type === 'chapeau') return '<div class="' + cls + ' lu-b--chapeau" data-l="' + nd.ligne + '">quand <span class="lu-drapeau" aria-hidden="true">⚑</span> est cliqué</div>';
      if (nd.type === 'definir') return '<div class="lu-c lu-c--def"><div class="' + cls + ' lu-b--chapeau lu-b--def" data-l="' + nd.ligne + '">définir <span class="lu-nom">' + esc(nd.titre) + '</span></div><div class="lu-corps">' + blocsHTML(nd.corps) + '</div></div>';
      if (nd.corps) {
        var h = '<div class="lu-c lu-c--' + nd.cat + '"><div class="' + cls + '" data-l="' + nd.ligne + '">' + t + '</div><div class="lu-corps">' + blocsHTML(nd.corps) + '</div>';
        if (nd.type === 'si' && nd.ligneSinon) h += '<div class="lu-b lu-b--ctl lu-b--mid">sinon</div><div class="lu-corps">' + blocsHTML(nd.sinon) + '</div>';
        return h + '<div class="lu-b lu-b--ctl lu-b--pied" aria-hidden="true"></div></div>';
      }
      return '<div class="' + cls + '" data-l="' + nd.ligne + '">' + t + '</div>';
    }).join('');
  }

  /* ── Exécution ─────────────────────────────────────────────────────── */
  var COULEURS = { noir: '#1d1b3a', bleu: '#2f5bea', rouge: '#d92d4b', vert: '#14935a', orange: '#f28b3c', violet: '#7a3fe0', rose: '#ff5c7a', jaune: '#e0a100', gris: '#6b6880' };

  function Lutin(sec) {
    var self = this;
    this.sec = sec;
    this.ta = sec.querySelector('[data-pi-code]');
    this.cv = sec.querySelector('[data-lu-scene]');
    this.vue = sec.querySelector('[data-lu-blocs]');
    this.etat = sec.querySelector('[data-lu-etat]');
    this.pos = sec.querySelector('[data-lu-pos]');
    this.bulle = sec.querySelector('[data-lu-bulle]');
    this.journal = sec.querySelector('[data-lu-journal]');
    this.vite = sec.querySelector('[data-lu-vite]');
    this.qForm = sec.querySelector('[data-lu-question]');
    this.ctx = this.cv.getContext('2d');
    this.stylo = doc.createElement('canvas'); this.stylo.width = 480; this.stylo.height = 360;
    this.sctx = this.stylo.getContext('2d');
    this.vars = {};
    this.raz();
    this.dessiner();
    sec.querySelectorAll('[data-lu-act]').forEach(function (b) { b.addEventListener('click', function () { self[b.getAttribute('data-lu-act')](); }); });
    sec.querySelectorAll('[data-lu-ins]').forEach(function (b) { b.addEventListener('click', function () { self.inserer(b.getAttribute('data-lu-ins')); }); });
    var maj = null;
    this.ta.addEventListener('input', function () { clearTimeout(maj); maj = setTimeout(function () { self.afficher(); }, 180); });
    /* travail rouvert : le script est réaffiché et, s'il est complet, rejoué en instantané pour revoir le dessin */
    this.ta.addEventListener('pi-restaure', function () { var r = self.afficher(); if (!r.erreurs.length && r.arbre.corps.length && !/demander/i.test(self.ta.value)) { var v = self.vite, avant = v && v.checked; if (v) v.checked = true; self.vars = {}; self.go(); if (v) setTimeout(function () { v.checked = avant; }, 0); } });
    this.ta.addEventListener('keydown', function (e) {
      if (e.key === 'Tab' && !e.shiftKey && !self.sortie) { e.preventDefault(); self.taper('  '); }
      else if (e.key === 'Escape') self.sortie = true;
      else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); self.go(); }
      else if (e.key === 'Enter' && !e.shiftKey) {
        var v = self.ta.value, a = self.ta.selectionStart, d = v.lastIndexOf('\n', a - 1) + 1, ligne = v.slice(d, a);
        var ind = (/^\s*/.exec(ligne) || [''])[0];
        if (/^\s*(r[ée]p[ée]ter|si\b|sinon|d[ée]finir)/i.test(ligne)) ind += '  ';
        e.preventDefault(); self.taper('\n' + ind);
      } else self.sortie = false;
    });
    this.afficher();
  }
  Lutin.prototype.taper = function (txt) {
    var ta = this.ta, a = ta.selectionStart, b = ta.selectionEnd;
    if (typeof doc.execCommand === 'function') { ta.focus(); if (doc.execCommand('insertText', false, txt)) return; }
    ta.value = ta.value.slice(0, a) + txt + ta.value.slice(b); ta.selectionStart = ta.selectionEnd = a + txt.length;
    ta.dispatchEvent(new Event('input', { bubbles: true }));
  };
  /* bouton de la palette : le bloc s'ajoute sur une nouvelle ligne, sous la ligne du curseur, avec le même retrait */
  Lutin.prototype.inserer = function (modele) {
    var ta = this.ta, v = ta.value, a = ta.selectionStart == null ? v.length : ta.selectionStart;
    var deb = v.lastIndexOf('\n', a - 1) + 1, fin = v.indexOf('\n', a); if (fin < 0) fin = v.length;
    var ligne = v.slice(deb, fin), ind = (/^\s*/.exec(ligne) || [''])[0];
    if (/^\s*(r[ée]p[ée]ter|si\b|sinon|d[ée]finir)/i.test(ligne)) ind += '  ';
    var lignes = modele.split('|').map(function (x, k) { return (k && /^(fin|sinon)$/.test(x) ? ind : ind + (k ? '  ' : '')) + x; });
    var txt = (ligne.trim() ? '\n' : '') + lignes.join('\n');
    ta.focus();
    if (ligne.trim()) ta.setSelectionRange(fin, fin); else ta.setSelectionRange(deb, fin);
    this.taper(ligne.trim() ? txt : txt.replace(/^\n/, ''));
  };
  Lutin.prototype.afficher = function () {
    var r = analyser(this.ta.value);
    this.vue.innerHTML = blocsHTML(r.arbre.corps) || '<p class="lu-vide">Ton script est vide : utilise les boutons ci-dessus ou écris un bloc par ligne.</p>';
    if (r.erreurs.length) {
      var e0 = r.erreurs[0];
      var x = this.vue.querySelector('[data-l="' + e0.ligne + '"]'); if (x) x.classList.add('is-err');
      this.dire('Ligne ' + e0.ligne + ' : ' + e0.message, 'err', true);
    } else if (!this.enCours && this.ta.value !== this.codeJoue) this.dire(r.arbre.corps.length ? 'Script prêt : clique sur le drapeau vert.' : '', '', true);
    return r;
  };
  Lutin.prototype.dire = function (t, cls, calme) { if (!this.etat) return; this.etat.textContent = t; this.etat.className = 'lu-etat' + (cls ? ' lu-etat--' + cls : ''); if (!calme) this.etat.setAttribute('aria-live', 'polite'); };
  Lutin.prototype.raz = function () {
    /* comme Scratch, les variables sont conservées d'un drapeau vert à l'autre (seuls « Script de départ » et le chargement les effacent) */
    this.x = 0; this.y = 0; this.dir = 90; this.bas = false; this.coul = COULEURS.noir; this.ep = 2; this.visible = true; this.reponse = '';
    this.sctx.clearRect(0, 0, 480, 360); this.parole = '';
    if (this.bulle) this.bulle.hidden = true;
  };
  Lutin.prototype.dessiner = function () {
    var c = this.ctx, w = 480, h = 360;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h);
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
    /* quadrillage tous les 20 pas et axes (aide au repérage, comme l'arrière-plan « Xy-grid » de Scratch) */
    c.lineWidth = 1; c.strokeStyle = 'rgba(29,27,58,.07)';
    for (var gx = 0; gx <= w; gx += 20) { c.beginPath(); c.moveTo(gx + .5, 0); c.lineTo(gx + .5, h); c.stroke(); }
    for (var gy = 0; gy <= h; gy += 20) { c.beginPath(); c.moveTo(0, gy + .5); c.lineTo(w, gy + .5); c.stroke(); }
    c.strokeStyle = 'rgba(29,27,58,.22)'; c.beginPath(); c.moveTo(0, 180.5); c.lineTo(w, 180.5); c.moveTo(240.5, 0); c.lineTo(240.5, h); c.stroke();
    c.fillStyle = 'rgba(29,27,58,.45)'; c.font = '11px Nunito, system-ui, sans-serif';
    c.fillText('x', w - 12, 174); c.fillText('y', 246, 12); c.fillText('0', 244, 194);
    c.drawImage(this.stylo, 0, 0);
    if (this.visible) {
      /* le lutin : une flèche ronde rose au contour encre, pointe vers sa direction */
      var sx = 240 + this.x, sy = 180 - this.y, a = (this.dir - 90) * Math.PI / 180;
      c.save(); c.translate(sx, sy); c.rotate(a);
      c.beginPath(); c.moveTo(15, 0); c.lineTo(-9, -10); c.quadraticCurveTo(-4, 0, -9, 10); c.closePath();
      c.fillStyle = '#ff5c7a'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#1d1b3a'; c.lineJoin = 'round'; c.stroke();
      c.beginPath(); c.arc(4, -3, 2.2, 0, 7); c.fillStyle = '#1d1b3a'; c.fill();
      c.restore();
    }
    if (this.pos) this.pos.textContent = 'x' + ' = ' + arr(this.x) + ' · y = ' + arr(this.y) + ' · direction = ' + arr(this.dir) + (this.bas ? ' · stylo posé' : ' · stylo relevé');
  };
  function arr(v) { var r = Math.round(v * 100) / 100; return String(r).replace('.', ','); }
  function fmt(v) { if (typeof v === 'number') { if (!isFinite(v)) return v > 0 ? 'Infini' : v < 0 ? '-Infini' : 'NaN'; var r = Math.round(v * 1e6) / 1e6; return String(r).replace('.', ','); } return String(v); }
  function nombre(v) { if (typeof v === 'number') return v; var s = String(v).trim().replace(',', '.'); if (s === '') return 0; var n = Number(s); return isNaN(n) ? 0 : n; }
  function estNombre(v) { return typeof v === 'number' || (String(v).trim() !== '' && !isNaN(Number(String(v).trim().replace(',', '.')))); }

  Lutin.prototype.valeur = function (e, L) {
    var self = this;
    switch (e.k) {
      case 'num': return e.v;
      case 'str': return e.v;
      case 'var': if (!(e.v in this.vars)) return 0; return this.vars[e.v];
      case 'rep': return e.v === 'x' ? this.x : e.v === 'y' ? this.y : e.v === 'direction' ? this.dir : this.reponse;
      case 'neg': return -nombre(this.valeur(e.a, L));
      case 'non': return !this.vrai(e.a, L);
      case 'concat': return fmt(this.valeur(e.a, L)) + fmt(this.valeur(e.b, L));
      case 'alea': {
        var a = nombre(this.valeur(e.a, L)), b = nombre(this.valeur(e.b, L)), lo = Math.min(a, b), hi = Math.max(a, b);
        if (Number.isInteger(lo) && Number.isInteger(hi)) return lo + Math.floor(Math.random() * (hi - lo + 1));
        return lo + Math.random() * (hi - lo);
      }
      case 'bin': {
        if (e.op === 'et') return this.vrai(e.a, L) && this.vrai(e.b, L);
        if (e.op === 'ou') return this.vrai(e.a, L) || this.vrai(e.b, L);
        var x = this.valeur(e.a, L), y = this.valeur(e.b, L);
        if (e.op === '=' || e.op === '<' || e.op === '>') {
          var c;
          if (estNombre(x) && estNombre(y)) c = nombre(x) - nombre(y);
          else { var sx = String(x).toLowerCase(), sy = String(y).toLowerCase(); c = sx < sy ? -1 : sx > sy ? 1 : 0; }
          return e.op === '=' ? c === 0 : e.op === '<' ? c < 0 : c > 0;
        }
        var u = nombre(x), v = nombre(y);
        if (e.op === '+') return u + v;
        if (e.op === '-') return u - v;
        if (e.op === '*') return u * v;
        if (e.op === '/') return u / v;
        if (e.op === 'modulo') { var r = u % v; return r !== 0 && (r < 0) !== (v < 0) ? r + v : r; }
      }
    }
    void self; return 0;
  };
  Lutin.prototype.vrai = function (e, L) { var v = this.valeur(e, L); return v === true || (v !== false && v !== 0 && String(v).toLowerCase() === 'true'); };

  function attendreImage() { return new Promise(function (r) { requestAnimationFrame(function () { r(); }); }); }
  function pause(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  Lutin.prototype.go = function () {
    var self = this;
    /* un script encore en cours est d'abord arrêté : le nouveau ne démarre qu'une fois l'ancien sorti de sa boucle
       (sinon les deux exécutions modifieraient en même temps les variables et le dessin) */
    if (this.enCours || this.promesse) {
      if (this.enCours) this.stop();
      var p0 = this.promesse; this.promesse = null;
      if (p0) { p0.then(function () { self.go(); }, function () { self.go(); }); return; }
    }
    var r = this.afficher();
    if (r.erreurs.length) { this.dire('Ligne ' + r.erreurs[0].ligne + ' : ' + r.erreurs[0].message, 'err'); return; }
    this.codeJoue = this.ta.value;
    this.defs = r.defs; this.compte = 0; this.arret = false; this.enCours = true; this.jeton = {};
    var jeton = this.jeton;
    this.raz(); this.dessiner();
    if (this.journal) this.journal.innerHTML = '';
    this.sec.classList.add('is-running');
    this.dire('Le lutin exécute ton script…', 'wait');
    var principal = r.arbre.corps.filter(function (n) { return n.type !== 'definir'; });
    var pr = this.promesse = this.bloc(principal, 0);
    pr.then(function () { if (self.promesse === pr) self.promesse = null; }, function () { if (self.promesse === pr) self.promesse = null; });
    pr.then(function () {
      if (jeton !== self.jeton) return;
      self.fin(self.arret ? 'Script arrêté.' : 'Script terminé.', self.arret ? '' : 'ok');
    }).catch(function (e) {
      if (jeton !== self.jeton) return;
      self.fin(e instanceof Erreur ? 'Ligne ' + e.ligne + ' : ' + e.message : 'Le script s\'est arrêté (' + (e && e.message || e) + ').', 'err');
    });
  };
  Lutin.prototype.fin = function (msg, cls) {
    this.enCours = false; this.sec.classList.remove('is-running'); this.dessiner(); this.dire(msg, cls);
    this.joindre();
  };
  /* le dessin du stylo est joint au travail rendu (PNG sur fond blanc) */
  Lutin.prototype.joindre = function () {
    try {
      var c = doc.createElement('canvas'); c.width = 480; c.height = 360; var x = c.getContext('2d');
      x.fillStyle = '#fff'; x.fillRect(0, 0, 480, 360); x.drawImage(this.stylo, 0, 0);
      var vide = !this.sctx.getImageData(0, 0, 480, 360).data.some(function (v, i) { return i % 4 === 3 && v; });
      this.sec.dispatchEvent(new CustomEvent('pi-outil-etat', { detail: { dessin: vide ? null : c.toDataURL('image/png') } }));
    } catch (e) {}
  };
  Lutin.prototype.stop = function () { if (this.enCours) { this.arret = true; this.jeton = {}; this.fin('Script arrêté.', ''); } if (this.qForm) this.qForm.hidden = true; };
  Lutin.prototype.reset = function () {
    this.stop(); this.vars = {};
    this.ta.value = this.ta.defaultValue; this.ta.dispatchEvent(new Event('input', { bubbles: true }));
    this.raz(); this.dessiner(); this.afficher();
    if (this.journal) this.journal.innerHTML = '';
    this.sec.dispatchEvent(new CustomEvent('pi-outil-etat', { detail: { dessin: null } }));
  };
  Lutin.prototype.lent = function () { return !(this.vite && this.vite.checked); };
  Lutin.prototype.tic = async function (L) {
    if (this.arret) throw 0;
    if (++this.compte > LIMITE) throw new Erreur(L, 'plus de ' + LIMITE.toLocaleString('fr-FR') + ' blocs exécutés : ton script ne s\'arrête pas (boucle sans fin ?).');
    if (!this.lent() && this.compte % 4000 === 0) { this.dessiner(); await attendreImage(); }
  };
  Lutin.prototype.bloc = async function (nds, prof) {
    if (prof > 60) throw new Erreur(nds[0] ? nds[0].ligne : 0, 'trop de blocs qui s\'appellent les uns les autres.');
    for (var i = 0; i < nds.length; i++) { if (this.arret) return; await this.instr(nds[i], prof); }
  };
  Lutin.prototype.deplacer = async function (nx, ny, L) {
    var x0 = this.x, y0 = this.y, d = Math.hypot(nx - x0, ny - y0);
    var etapes = this.lent() ? Math.max(1, Math.min(40, Math.round(d / 6))) : 1;
    for (var k = 1; k <= etapes; k++) {
      var xa = x0 + (nx - x0) * (k - 1) / etapes, ya = y0 + (ny - y0) * (k - 1) / etapes;
      var xb = x0 + (nx - x0) * k / etapes, yb = y0 + (ny - y0) * k / etapes;
      if (this.bas) { var c = this.sctx; c.strokeStyle = this.coul; c.lineWidth = this.ep; c.lineCap = 'round'; c.beginPath(); c.moveTo(240 + xa, 180 - ya); c.lineTo(240 + xb, 180 - yb); c.stroke(); }
      this.x = xb; this.y = yb;
      if (this.lent()) { this.dessiner(); await attendreImage(); if (this.arret) throw 0; }
    }
    this.x = nx; this.y = ny;
    void L;
  };
  Lutin.prototype.instr = async function (nd, prof) {
    var L = nd.ligne, self = this;
    await this.tic(L);
    switch (nd.type) {
      case 'chapeau': return;
      case 'definir': return;
      case 'effacer': this.sctx.clearRect(0, 0, 480, 360); if (this.lent()) this.dessiner(); return;
      case 'stylo': this.bas = nd.bas; if (nd.bas) { var c = this.sctx; c.fillStyle = this.coul; c.beginPath(); c.arc(240 + this.x, 180 - this.y, this.ep / 2, 0, 7); c.fill(); } return;
      case 'couleur': { var k = nd.v.trim().replace(/^#?/, '#'); this.coul = COULEURS[nd.v.trim()] || (/^#[0-9a-f]{6}$/.test(k) ? k : (function () { throw new Erreur(L, 'couleur inconnue « ' + nd.v + ' » (noir, bleu, rouge, vert, orange, violet, rose, jaune, gris).'); })()); return; }
      case 'taille': this.ep = Math.max(1, Math.min(40, nombre(this.valeur(nd.v, L)))); return;
      case 'avancer': {
        var d = nombre(this.valeur(nd.v, L)), a = (90 - this.dir) * Math.PI / 180;
        await this.deplacer(this.x + d * Math.cos(a), this.y + d * Math.sin(a), L); if (this.lent()) await pause(30); return;
      }
      case 'tourner': this.dir = mod360(this.dir + nd.sens * nombre(this.valeur(nd.v, L))); if (this.lent()) { this.dessiner(); await pause(60); } return;
      case 'orienter': this.dir = mod360(nombre(this.valeur(nd.v, L))); if (this.lent()) this.dessiner(); return;
      case 'aller': await this.deplacer(nombre(this.valeur(nd.x, L)), nombre(this.valeur(nd.y, L)), L); return;
      case 'ajxy': { var v = nombre(this.valeur(nd.v, L)); await this.deplacer(nd.axe === 'x' ? this.x + v : this.x, nd.axe === 'y' ? this.y + v : this.y, L); return; }
      case 'metxy': { var w = nombre(this.valeur(nd.v, L)); await this.deplacer(nd.axe === 'x' ? w : this.x, nd.axe === 'y' ? w : this.y, L); return; }
      case 'metvar': this.vars[nd.nom] = this.valeur(nd.v, L); return;
      case 'ajvar': this.vars[nd.nom] = nombre(this.vars[nd.nom] || 0) + nombre(this.valeur(nd.v, L)); return;
      case 'repeter': { var n = Math.round(nombre(this.valeur(nd.n, L))); for (var i = 0; i < n; i++) { if (this.arret) return; await this.bloc(nd.corps, prof); await this.tic(L); } return; }
      case 'jusqua': while (!this.vrai(nd.cond, L)) { if (this.arret) return; await this.bloc(nd.corps, prof); await this.tic(L); } return;
      case 'toujours': for (;;) { if (this.arret) return; await this.bloc(nd.corps, prof); await this.tic(L); if (!this.lent() && this.compte % 500 === 0) { this.dessiner(); await attendreImage(); } }
      case 'si': if (this.vrai(nd.cond, L)) await this.bloc(nd.corps, prof); else await this.bloc(nd.sinon, prof); return;
      case 'appel': { var df = this.defs[nd.nom]; if (!df) throw new Erreur(L, 'le bloc « ' + nd.texte + ' » n\'est pas défini.'); await this.bloc(df.corps, prof + 1); return; }
      case 'visible': this.visible = nd.v; this.dessiner(); return;
      case 'attendre': { var s = Math.max(0, Math.min(10, nombre(this.valeur(nd.v, L)))); this.dessiner(); if (this.lent()) await pause(s * 1000); return; }
      case 'dire': {
        var t = fmt(this.valeur(nd.v, L));
        this.parler(t);
        if (nd.duree) { this.dessiner(); if (this.lent()) await pause(Math.max(0, Math.min(10, nombre(this.valeur(nd.duree, L)))) * 1000); this.parler(''); }
        return;
      }
      case 'demander': {
        var q = fmt(this.valeur(nd.v, L));
        this.parler(q); this.dessiner();
        this.reponse = await this.question(q);
        this.parler('');
        return;
      }
    }
    void self;
  };
  function mod360(d) { d = ((d + 180) % 360 + 360) % 360 - 180; return d === -180 ? 180 : d; }
  Lutin.prototype.parler = function (t) {
    if (this.bulle) { this.bulle.textContent = t; this.bulle.hidden = !t; }
    if (t && this.journal) { var li = doc.createElement('li'); li.textContent = t; this.journal.appendChild(li); while (this.journal.children.length > 60) this.journal.removeChild(this.journal.firstChild); }
  };
  /* « demander … et attendre » : petite zone de réponse sous la scène */
  Lutin.prototype.question = function (q) {
    var self = this, f = this.qForm;
    return new Promise(function (ok, ko) {
      if (!f) return ok('');
      var inp = f.querySelector('input'), lab = f.querySelector('label');
      lab.textContent = q || 'Ta réponse'; inp.value = ''; f.hidden = false; inp.focus();
      self.dire('Le lutin attend ta réponse sous la scène.', 'wait');
      var t = null;
      function sub(e) { e.preventDefault(); clearInterval(t); f.removeEventListener('submit', sub); f.hidden = true; self.dire('Le lutin exécute ton script…', 'wait'); ok(inp.value); }
      f.addEventListener('submit', sub);
      var j = self.jeton; t = setInterval(function () { if (self.jeton !== j || self.arret) { clearInterval(t); f.removeEventListener('submit', sub); f.hidden = true; ko(0); } }, 200);
    });
  };

  window.PiLutin = { analyser: analyser, blocsHTML: blocsHTML };
  function demarrer() { Array.prototype.forEach.call(doc.querySelectorAll('[data-lutin]'), function (s) { if (!s.__lutin) s.__lutin = new Lutin(s); }); }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', demarrer); else demarrer();
})();
