/* ═══════════════════════════════════════════════════════════════════
   π Pi — moteur des carnets (pages /<niveau>/<chapitre>/carnet-<n>/).
   Repris de Σ Sigma (assets/js/atelier.js, Atelier de code, format « carnet ») : même moteur, même fichier de travail
   (repère « sigma-atelier-travail », exigé par le script du professeur), même envoi au professeur (action « atelier-rendre »).
   Changements propres à Pi : clés de stockage « pi-… », « collège » au lieu de « lycée », marque π Pi dans le fichier rendu,
   outils « lutin » (Scratch simulé, assets/carnet/pi-lutin.js) et « tableur » (assets/carnet/pi-tableur.js) : leur état
   (programme, feuille) passe par le champ [data-pi-code] ; le dessin du lutin est joint au travail (image PNG).
   ---------------------------------------------------------------------
   Texte d'origine (Sigma) :
   ---------------------------------------------------------------------
   Une activité = un document unique fait de cellules successives :
     texte     consigne (HTML, formules KaTeX entre $…$), aides dépliables ;
     code      langage « web » (onglets index.html / style.css / script.js facultatif, aperçu en direct
               dans un iframe en bac à sable) ou « python » (console, image en pixels ; Python n'est pas utilisé sur Pi) ;
               vérifications automatiques par étape ;
     donnees   table d'un fichier CSV : tri, filtres, calcul, descripteurs ; vérifications sur l'état ;
     question  réponse courte vérifiée ;
     reponse   réponse rédigée par l'élève (non vérifiée, lue par le professeur).
   Tout fonctionne sur l'appareil : aucun compte, aucun serveur, aucune requête externe.
   Sauvegarde : choix d'appareil commun avec Sigma Arcade (clé « sigma-appareil » de localStorage) :
     « perso » (téléphone, ordinateur personnel) → localStorage ; « lycee » ou pas encore choisi → sessionStorage.
   Rendu : « Télécharger mon travail » (fichier .html autonome, lisible, rouvrable ici) et, si l'adresse
     Google Apps Script du professeur est renseignée (_config.yml : devoirs_url), « Envoyer au professeur »
     (POST unique, après clic explicite, vers cette seule adresse).
   API : window.SigmaAtelier.monter(racine, definition, options) ; lireFichier(texte) → travail.
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.SigmaAtelier) return;
  var doc = document, NB = ' ';

  /* ── Outils ─────────────────────────────────────────────────────── */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function el(tag, cls, html) { var e = doc.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function attr(e, o) { for (var k in o) if (o[k] != null && o[k] !== false) e.setAttribute(k, o[k] === true ? '' : o[k]); return e; }
  function btn(txt, cls, extra) { var b = el('button', 'btn btn--sm ' + (cls || 'btn--ghost')); b.type = 'button'; b.innerHTML = txt; if (extra) attr(b, extra); return b; }
  function debounce(f, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { f.apply(s, a); }, ms); }; }
  function uid() {
    if (window.crypto && crypto.getRandomValues) { var a = new Uint32Array(3); crypto.getRandomValues(a); return Array.prototype.map.call(a, function (x) { return x.toString(36); }).join('-'); }
    return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
  }
  function deux(n) { return ('0' + n).slice(-2); }
  function heure(d) { d = d ? new Date(d) : new Date(); return deux(d.getHours()) + NB + 'h' + NB + deux(d.getMinutes()); }
  function dateFr(d) { d = new Date(d); if (isNaN(d)) return ''; return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + ' à ' + heure(d); }
  function norm(s) { return String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’`ʼ]/g, "'").toLowerCase().replace(/\s+/g, ' ').trim(); }
  function nombre(s) { var t = String(s == null ? '' : s).replace(/\s| | /g, '').replace(',', '.'); return t !== '' && isFinite(+t) ? +t : null; }
  function fr(n) { if (n == null || !isFinite(n)) return '—'; var r = Math.round(n * 100) / 100; return String(r).replace('.', ','); }
  function telecharger(nom, contenu, type) {
    var b = new Blob([contenu], { type: (type || 'text/plain') + ';charset=utf-8' }), u = URL.createObjectURL(b), a = el('a');
    a.href = u; a.download = nom; a.rel = 'noopener'; doc.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(u); a.remove(); }, 1500);
  }
  var annonceur = null;
  function annoncer(t) {
    if (!annonceur) { annonceur = el('p', 'sr-only'); attr(annonceur, { 'aria-live': 'polite', role: 'status' }); doc.body.appendChild(annonceur); }
    annonceur.textContent = ''; setTimeout(function () { annonceur.textContent = t; }, 50);
  }
  /* bouton à double confirmation (aucune fenêtre bloquante) */
  function confirmer(b, question, action) {
    var lib = b.innerHTML, arme = false, t;
    b.addEventListener('click', function () {
      if (!arme) { arme = true; b.innerHTML = question; b.classList.add('is-arme'); t = setTimeout(function () { arme = false; b.innerHTML = lib; b.classList.remove('is-arme'); }, 5000); return; }
      clearTimeout(t); arme = false; b.innerHTML = lib; b.classList.remove('is-arme'); action();
    });
  }

  /* ── Stockage selon l'appareil (même clé que Sigma Arcade) ──────── */
  var CLE_MODE = 'pi-appareil', PREF = 'pi-carnet-v1:', CLE_IDENT = 'pi-carnet-ident';
  var LS = null, SS = null;
  try { LS = window.localStorage; } catch (e) {}
  try { SS = window.sessionStorage; } catch (e) {}
  function lireBrut(st, k) { try { return st ? st.getItem(k) : null; } catch (e) { return null; } }
  function ecrireBrut(st, k, v) { try { if (st) { st.setItem(k, v); return true; } } catch (e) {} return false; }
  function effacerBrut(st, k) { try { if (st) st.removeItem(k); } catch (e) {} }
  function mode() { var m = lireBrut(LS, CLE_MODE); return m === 'perso' || m === 'lycee' ? m : null; }
  function stock() { return mode() === 'perso' ? LS : (SS || LS); }
  function cles(st) { var a = []; try { for (var i = 0; i < st.length; i++) { var k = st.key(i); if (k && (k.indexOf(PREF) === 0 || k === CLE_IDENT)) a.push(k); } } catch (e) {} return a; }
  function choisirMode(m) {
    var avant = mode();
    if (m === 'perso' && avant !== 'perso' && SS && LS) cles(SS).forEach(function (k) { ecrireBrut(LS, k, lireBrut(SS, k)); effacerBrut(SS, k); });
    if (m === 'lycee' && avant === 'perso' && SS && LS) cles(LS).forEach(function (k) { if (ecrireBrut(SS, k, lireBrut(LS, k))) effacerBrut(LS, k); });
    ecrireBrut(LS, CLE_MODE, m);
    try { window.dispatchEvent(new CustomEvent('sigma-appareil', { detail: m })); } catch (e) {}
  }
  function lireJSON(k) { try { return JSON.parse(lireBrut(stock(), k)); } catch (e) { return null; } }
  function ecrireJSON(k, v) { return ecrireBrut(stock(), k, JSON.stringify(v)); }

  /* ── Encouragements (module du site, phrases sans référence aux mathématiques) ── */
  var HORS = /math|calcul|chiffre|nombre|erreur|échec|tromp|grave/i;
  var SECOURS_OK = ['Bien joué : ton travail paie.', 'C\'est exactement ça.', 'Bravo, tu as pris le temps de réfléchir.', 'Ta méthode est la bonne.'];
  var SECOURS_KO = ['Pas encore, mais tu cherches : c\'est comme ça qu\'on apprend.', 'Prends ton temps : personne ne te presse.', 'Tu peux y arriver. Reprends tranquillement.'];
  var sacs = {};
  function tirer(nom, liste) {
    var s = sacs[nom];
    if (!s || !s.length) { s = sacs[nom] = liste.map(function (_, i) { return i; }); for (var i = s.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = s[i]; s[i] = s[j]; s[j] = t; } }
    return liste[s.pop()];
  }
  function phrases(type) {
    var E = window.SigmaEncourage, l = E && E.PHRASES && E.PHRASES[type];
    l = (l || []).filter(function (p) { return !HORS.test(p); });
    return l.length ? l : (type === 'ok' ? SECOURS_OK : SECOURS_KO);
  }
  /* ligne d'encouragement placée à la fin de « dans » ; type ok | ko | partiel */
  function encourager(dans, type, ancre, complement) {
    var E = window.SigmaEncourage, t = tirer(type === 'ok' ? 'ok' : 'ko', phrases(type === 'ok' ? 'ok' : 'ko'));
    if (type === 'partiel') t = 'Tu avances : ' + t.charAt(0).toLowerCase() + t.slice(1);
    var l = dans.querySelector(':scope > .enc-line') || el('p');
    l.className = 'enc-line ' + (type === 'ok' ? 'enc-line--ok' : 'enc-line--ko') + ' enc-pop';
    l.innerHTML = '<span class="enc-ic" aria-hidden="true">' + (type === 'ok' ? '★' : '➜') + '</span><span>' + esc(t) + (complement ? ' <b>' + esc(complement) + '</b>' : '') + '</span>';
    dans.appendChild(l);
    if (type === 'ok' && E) { try { E.burst(ancre || l, 14); E.applause(1); } catch (e) {} }
    annoncer(t + (complement ? ' ' + complement : ''));
  }

  /* ── Coloration syntaxique (aucune bibliothèque) ────────────────── */
  function regles(src, R) {
    var out = '', i = 0, plain = '';
    while (i < src.length) {
      var ok = false;
      for (var k = 0; k < R.length; k++) {
        var re = R[k][0]; re.lastIndex = i;
        var m = re.exec(src);
        if (m && m.index === i && m[0].length) {
          if (plain) { out += esc(plain); plain = ''; }
          out += typeof R[k][1] === 'function' ? R[k][1](m[0]) : '<span class="tk-' + R[k][1] + '">' + esc(m[0]) + '</span>';
          i += m[0].length; ok = true; break;
        }
      }
      if (!ok) { plain += src[i]; i++; }
    }
    return out + esc(plain);
  }
  var PY_KW = /(?:False|None|True|and|as|assert|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|nonlocal|not|or|pass|raise|return|try|while|with|yield)(?![\wÀ-ÿ])/y;
  var PY = [
    [/#[^\n]*/y, 'c'], [/[rRbBfFuU]{0,2}("""|''')[\s\S]*?(?:\1|$)/y, 's'], [/[rRbBfFuU]{0,2}(["'])(?:\\.|(?!\1)[^\\\n])*\1?/y, 's'],
    [/[A-Za-z_À-ÿ][\wÀ-ÿ]*(?=\s*\()/y, function (w) { return /^(?:print|range|len|int|float|str|abs|min|max|round|input|type|bool)$/.test(w) ? '<span class="tk-f">' + esc(w) + '</span>' : PY_KW.test(w) ? '<span class="tk-k">' + esc(w) + '</span>' : '<span class="tk-u">' + esc(w) + '</span>'; }],
    [/(?:False|None|True|and|as|assert|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|nonlocal|not|or|pass|raise|return|try|while|with|yield)(?![\wÀ-ÿ])/y, 'k'],
    [/[A-Za-z_À-ÿ][\wÀ-ÿ]*/y, function (w) { return esc(w); }], [/\d+(?:\.\d+)?/y, 'n']
  ];
  var JS = [
    [/\/\/[^\n]*/y, 'c'], [/\/\*[\s\S]*?(?:\*\/|$)/y, 'c'], [/(["'`])(?:\\.|(?!\1)[^\\])*\1?/y, 's'],
    [/(?:var|let|const|function|return|if|else|for|while|do|break|continue|new|this|true|false|null|undefined|typeof|of|in)(?![\w$])/y, 'k'],
    [/[A-Za-z_$][\w$]*(?=\s*\()/y, 'u'], [/[A-Za-z_$][\w$]*/y, function (w) { return esc(w); }], [/\d+(?:\.\d+)?/y, 'n']
  ];
  function hlCSS(src) {
    var out = '', i = 0, prof = 0, buf = '', dansValeur = false;
    function vide(cls) { if (buf) { out += cls ? '<span class="tk-' + cls + '">' + esc(buf) + '</span>' : esc(buf); buf = ''; } }
    while (i < src.length) {
      var c = src[i], r;
      if (c === '/' && src[i + 1] === '*') { vide(prof ? (dansValeur ? 'v' : 'p') : 't'); var f = src.indexOf('*/', i + 2); f = f < 0 ? src.length : f + 2; out += '<span class="tk-c">' + esc(src.slice(i, f)) + '</span>'; i = f; continue; }
      if (c === '"' || c === "'") { vide(prof ? (dansValeur ? 'v' : 'p') : 't'); r = new RegExp(c + '(?:\\\\.|[^\\\\' + c + '\\n])*' + c + '?', 'y'); r.lastIndex = i; var m = r.exec(src); out += '<span class="tk-s">' + esc(m[0]) + '</span>'; i += m[0].length; continue; }
      if (c === '{') { vide('t'); prof++; dansValeur = false; out += '<span class="tk-x">{</span>'; i++; continue; }
      if (c === '}') { vide(dansValeur ? 'v' : 'p'); prof = Math.max(0, prof - 1); dansValeur = false; out += '<span class="tk-x">}</span>'; i++; continue; }
      if (prof && !dansValeur && c === ':') { vide('p'); dansValeur = true; out += ':'; i++; continue; }
      if (prof && dansValeur && c === ';') { vide('v'); dansValeur = false; out += ';'; i++; continue; }
      if (prof && dansValeur && /[\d#]/.test(c) && !/[\w-]$/.test(buf)) {
        vide('v'); r = /#[0-9a-fA-F]{3,8}|-?\d*\.?\d+(?:%|[a-zA-Z]+)?/y; r.lastIndex = i; var n = r.exec(src);
        if (n) { out += '<span class="tk-n">' + esc(n[0]) + '</span>'; i += n[0].length; continue; }
      }
      if (/\s/.test(c)) { vide(prof ? (dansValeur ? 'v' : 'p') : 't'); out += c; i++; continue; }
      buf += c; i++;
    }
    vide(prof ? (dansValeur ? 'v' : 'p') : 't');
    return out;
  }
  function hlBalise(t) {
    var m = /^(<\/?)([A-Za-z][\w-]*)([\s\S]*?)(\/?>)?$/.exec(t);
    if (!m) return esc(t);
    var reste = m[3].replace(/([^\s=]+)(\s*=\s*)?("[^"]*"?|'[^']*'?|[^\s>]+)?/g, function (_, a, eg, v) {
      return '\u0001a\u0002' + a + '\u0003' + (eg || '') + (v ? '\u0001s\u0002' + v + '\u0003' : '');
    });
    reste = esc(reste).replace(/\u0001(\w)\u0002([\s\S]*?)\u0003/g, '<span class="tk-$1">$2</span>');
    return '<span class="tk-x">' + esc(m[1]) + '</span><span class="tk-t">' + esc(m[2]) + '</span>' + reste + (m[4] ? '<span class="tk-x">' + esc(m[4]) + '</span>' : '');
  }
  function hlHTML(src) {
    var out = '', i = 0;
    while (i < src.length) {
      var j = src.indexOf('<', i);
      if (j < 0) { out += hlTexte(src.slice(i)); break; }
      out += hlTexte(src.slice(i, j));
      if (src.substr(j, 4) === '<!--') { var f = src.indexOf('-->', j + 4); f = f < 0 ? src.length : f + 3; out += '<span class="tk-c">' + esc(src.slice(j, f)) + '</span>'; i = f; continue; }
      if (/^<!/i.test(src.substr(j, 2))) { var g = src.indexOf('>', j); g = g < 0 ? src.length : g + 1; out += '<span class="tk-k">' + esc(src.slice(j, g)) + '</span>'; i = g; continue; }
      var m = /<\/?[A-Za-z][\w-]*(?:"[^"]*"?|'[^']*'?|[^'">])*>?/y; m.lastIndex = j; var t = m.exec(src);
      if (!t) { out += esc('<'); i = j + 1; continue; }
      out += hlBalise(t[0]); i = j + t[0].length;
      var nom = (/^<([A-Za-z]+)/.exec(t[0]) || [])[1];
      if (nom && /^(style|script)$/i.test(nom) && t[0].slice(-1) === '>') {
        var fin = src.toLowerCase().indexOf('</' + nom.toLowerCase(), i); if (fin < 0) fin = src.length;
        out += /^style$/i.test(nom) ? hlCSS(src.slice(i, fin)) : regles(src.slice(i, fin), JS); i = fin;
      }
    }
    return out;
  }
  function hlTexte(s) { return esc(s).replace(/&amp;[#\w]+;/g, function (e) { return '<span class="tk-n">' + e + '</span>'; }); }
  function surligner(lang, src) {
    try {
      if (lang === 'python') return regles(src, PY);
      if (lang === 'css') return hlCSS(src);
      if (lang === 'js') return regles(src, JS);
      if (lang === 'html') return hlHTML(src);
    } catch (e) {}
    return esc(src);
  }

  /* ── Éditeur : zone de saisie native + calque coloré + numéros de ligne ── */
  var nEd = 0;
  function Editeur(o) {
    var self = this; nEd++;
    this.lang = o.lang; this.indent = o.lang === 'python' ? '    ' : '  ';
    this.racine = el('div', 'atl-ed atl-ed--' + o.lang);
    this.gut = el('div', 'atl-ed-gut'); this.gut.setAttribute('aria-hidden', 'true');
    this.gutIn = el('div', 'atl-ed-gut-in'); this.gut.appendChild(this.gutIn);
    var zone = el('div', 'atl-ed-zone');
    this.pre = el('pre', 'atl-ed-hl'); this.pre.setAttribute('aria-hidden', 'true'); this.code = el('code'); this.pre.appendChild(this.code);
    /* o.ta : zone de saisie déjà présente dans la page (activités en ligne) : elle est habillée sur place,
       garde son id, son étiquette et ses attributs data-… (le script de la page continue de la trouver). */
    if (o.ta) {
      this.ta = o.ta; if (o.ta.parentNode) o.ta.parentNode.insertBefore(this.racine, o.ta);
      this.ta.className = 'atl-ed-ta'; this.ta.removeAttribute('rows');
      attr(this.ta, { spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', wrap: 'off', 'aria-describedby': o.aideId || null, 'data-atl-ed': o.lang });
      if (o.valeur != null) this.ta.value = o.valeur;
    } else {
      this.ta = el('textarea', 'atl-ed-ta');
      attr(this.ta, { spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', wrap: 'off', 'aria-label': o.etiquette, 'aria-describedby': o.aideId || null, id: o.id || null, readonly: !!o.lecture, 'data-atl-ed': o.nomFichier || o.lang });
      this.ta.value = o.valeur || '';
    }
    zone.appendChild(this.pre); zone.appendChild(this.ta);
    this.racine.appendChild(this.gut); this.racine.appendChild(zone);
    this.zone = zone; this.min = o.lignes || 8; this.surChangement = o.surChangement; this.surExecuter = o.surExecuter; this.sortie = false;
    this.ta.addEventListener('input', function () { self.maj(); if (self.surChangement) self.surChangement(self.ta.value); });
    this.ta.addEventListener('scroll', function () { self.sync(); });
    this.ta.addEventListener('keydown', function (e) { self.touche(e); });
    this.maj();
  }
  Editeur.prototype.valeur = function (v) { if (v == null) return this.ta.value; this.ta.value = v; this.maj(); };
  Editeur.prototype.maj = function () {
    var v = this.ta.value, n = v.split('\n').length, h = '';
    this.code.innerHTML = surligner(this.lang, v) + '\n';
    for (var i = 1; i <= n; i++) h += i + '\n';
    this.gutIn.textContent = h;
    this.racine.style.setProperty('--lignes', Math.max(this.min, n));
    this.sync();
  };
  Editeur.prototype.sync = function () {
    this.pre.scrollTop = this.ta.scrollTop; this.pre.scrollLeft = this.ta.scrollLeft;
    this.gutIn.style.transform = 'translateY(' + (-this.ta.scrollTop) + 'px)';
  };
  Editeur.prototype.inserer = function (t) {
    var ta = this.ta;
    ta.focus();
    var ok = false; try { ok = doc.execCommand('insertText', false, t); } catch (e) {}
    if (!ok) { ta.setRangeText(t, ta.selectionStart, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); }
  };
  Editeur.prototype.touche = function (e) {
    var ta = this.ta, v = ta.value, a = ta.selectionStart, b = ta.selectionEnd;
    if (ta.readOnly) return;
    if (e.key === 'Shift' || e.key === 'Control' || e.key === 'Alt' || e.key === 'Meta') return;
    if (e.key === 'Escape') { this.sortie = true; annoncer('Touche Tab pour quitter l\'éditeur.'); return; }
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); if (this.surExecuter) this.surExecuter(); return; }
    if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) { e.preventDefault(); if (this.surChangement) this.surChangement(ta.value, true); return; }
    if (e.key === 'Tab') {
      if (this.sortie || e.altKey || e.ctrlKey || e.metaKey) { this.sortie = false; return; }
      e.preventDefault();
      var deb = v.lastIndexOf('\n', a - 1) + 1;
      if (e.shiftKey) {
        var lig = v.slice(deb), m = /^ {1,4}/.exec(lig);
        if (m) { var k = Math.min(m[0].length, this.indent.length); ta.setSelectionRange(deb, deb + k); this.inserer(''); ta.setSelectionRange(Math.max(deb, a - k), Math.max(deb, b - k)); }
        return;
      }
      if (a !== b && v.slice(a, b).indexOf('\n') >= 0) {
        var bloc = v.slice(deb, b), ind = this.indent, nouv = bloc.replace(/^/gm, ind);
        ta.setSelectionRange(deb, b); this.inserer(nouv); ta.setSelectionRange(deb, deb + nouv.length); return;
      }
      this.inserer(this.indent); return;
    }
    this.sortie = false;
    if (e.key === 'Enter' && !e.shiftKey && !e.altKey) {
      var d0 = v.lastIndexOf('\n', a - 1) + 1, ligne = v.slice(d0, a), ind2 = (ligne.match(/^[ \t]*/) || [''])[0];
      if (this.lang === 'python' && /:\s*(#.*)?$/.test(ligne)) ind2 += this.indent;
      if (this.lang !== 'python' && /[{>]\s*$/.test(ligne) && !/<\/[^>]+>\s*$/.test(ligne) && !/\/>\s*$/.test(ligne)) ind2 += this.indent;
      e.preventDefault(); this.inserer('\n' + ind2);
    }
  };

  /* ── Python : un travailleur Pyodide partagé par la page ────────── */
  var PY_OUTILS = function (L, H, fond, fournies) {
    return [
      'import builtins',
      '_L, _H = ' + L + ', ' + H,
      '_P = bytearray(bytes([' + fond.join(', ') + ']) * (_L * _H))',
      'def _xy(x, y, nom):',
      '    if isinstance(x, bool) or isinstance(y, bool) or not isinstance(x, int) or not isinstance(y, int):',
      '        raise TypeError(nom + " : x et y doivent être des nombres entiers.")',
      '    if not (0 <= x < _L and 0 <= y < _H):',
      '        raise ValueError(nom + " : le pixel (" + str(x) + ", " + str(y) + ") est hors de l\'image (x de 0 à " + str(_L - 1) + ", y de 0 à " + str(_H - 1) + ").")',
      'def _c(c, nom):',
      '    if isinstance(c, bool) or not isinstance(c, (int, float)):',
      '        raise TypeError("colorier : la composante " + nom + " doit être un nombre.")',
      '    c = int(round(c))',
      '    if c < 0 or c > 255:',
      '        raise ValueError("colorier : la composante " + nom + " doit être comprise entre 0 et 255 (valeur reçue : " + str(c) + ").")',
      '    return c',
      'def largeur():\n    return _L',
      'def hauteur():\n    return _H',
      'def rouge(x, y):\n    _xy(x, y, "rouge")\n    return _P[3 * (y * _L + x)]',
      'def vert(x, y):\n    _xy(x, y, "vert")\n    return _P[3 * (y * _L + x) + 1]',
      'def bleu(x, y):\n    _xy(x, y, "bleu")\n    return _P[3 * (y * _L + x) + 2]',
      'def colorier(x, y, r, v, b):',
      '    _xy(x, y, "colorier")',
      '    i = 3 * (y * _L + x)',
      '    _P[i], _P[i + 1], _P[i + 2] = _c(r, "rouge"), _c(v, "verte"), _c(b, "bleue")',
      'def _sigma_atl_fin():\n    print("\\u00a7IMG\\u00a7" + _P.hex())',
      fournies || '',
      'for _n, _f in list(globals().items()):',
      '    if not _n.startswith("__") and type(_f).__name__ == "function" and (not _n.startswith("_") or _n == "_sigma_atl_fin"):',
      '        setattr(builtins, _n, _f)'
    ].join('\n') + '\n';
  };
  function hex(s) { var b = new TextEncoder().encode(s), h = ''; for (var i = 0; i < b.length; i++) h += (b[i] < 16 ? '0' : '') + b[i].toString(16); return h; }
  var Py = {
    w: null, pret: false, etat: '', abonnes: [], file: [], courant: null, demarre: false,
    notifier: function (t, cls) { this.etat = t; this.abonnes.forEach(function (f) { f(t, cls); }); },
    boot: function () {
      var self = this;
      this.pret = false; this.demarre = true; this.notifier('Chargement de Python sur ton appareil…', 'wait');
      try { this.w = new Worker('/assets/js/en-ligne-py-worker.mjs', { type: 'module' }); }
      catch (e) { this.notifier('Python ne peut pas démarrer sur ce navigateur.', 'err'); return; }
      this.w.onmessage = function (e) {
        var m = e.data || {};
        if (m.type === 'ready') {
          self.pret = true; self.notifier('Python est prêt.', 'ok');
          self.w.postMessage({ type: 'eval', code: 'import builtins; builtins._sigma_atl = {"__name__": "_sigma_atl"}' });
          self.interne = true;
        } else if (m.type === 'out' || m.type === 'err') { if (self.courant && !self.interne) self.courant.sortie(m.type, m.text); else if (self.courant && m.type === 'err') self.courant.sortie('err', m.text); }
        else if (m.type === 'fatal') self.notifier('Python n\'a pas pu démarrer (' + m.text + ').', 'err');
        else if (m.type === 'done') { if (self.interne) { self.interne = false; self.suite(); } else self.etape(); }
      };
      this.w.onerror = function () { self.notifier('Python n\'a pas pu démarrer sur ce navigateur.', 'err'); };
    },
    /* tâche : { messages: [{type, code, interne}], sortie(type, texte), fin() } */
    lancer: function (t) { this.file.push(t); if (!this.w) this.boot(); else this.suite(); },
    suite: function () {
      if (!this.pret || this.courant || this.interne || !this.file.length) return;
      this.courant = this.file.shift(); this.courant.i = 0; this.envoyer();
    },
    envoyer: function () { var m = this.courant.messages[this.courant.i]; this.interneMsg = !!m.interne; this.w.postMessage({ type: m.type, code: m.code }); },
    etape: function () {
      var c = this.courant; if (!c) return;
      c.i++;
      if (c.i < c.messages.length) this.envoyer();
      else { this.courant = null; c.fin(); this.suite(); }
    },
    arreter: function () {
      if (this.w) this.w.terminate();
      this.w = null; var c = this.courant; this.courant = null; this.file = [];
      if (c) c.fin(true);
      this.boot();
    }
  };

  /* ── Vérifications : tableau des étapes ─────────────────────────── */
  function listeVerifs(verifs, cid) {
    var ul = el('ul', 'atl-verifs'); attr(ul, { 'aria-label': 'Étapes vérifiées automatiquement' });
    (verifs || []).forEach(function (v, i) {
      var li = el('li', 'atl-v'); li.dataset.v = v.id || ('v' + (i + 1));
      li.innerHTML = '<span class="atl-v-ic" aria-hidden="true">○</span><span class="atl-v-t">' + v.etape + '<span class="sr-only atl-v-sr"> : pas encore vérifiée</span></span><span class="atl-v-piste" hidden></span>';
      ul.appendChild(li);
    });
    return ul;
  }
  function peindreVerifs(ul, verifs, res, montrerPistes) {
    var n = 0;
    (verifs || []).forEach(function (v, i) {
      var id = v.id || ('v' + (i + 1)), li = ul.querySelector('[data-v="' + id + '"]'); if (!li) return;
      var r = res ? res[id] : undefined;
      li.classList.toggle('is-ok', r === true); li.classList.toggle('is-ko', r === false);
      li.querySelector('.atl-v-ic').textContent = r === true ? '✓' : r === false ? '◇' : '○';
      li.querySelector('.atl-v-sr').textContent = r === true ? ' : réussie' : r === false ? ' : à reprendre' : ' : pas encore vérifiée';
      var p = li.querySelector('.atl-v-piste');
      if (r === false && v.piste && montrerPistes) { p.hidden = false; p.innerHTML = '<b>Piste :</b> ' + v.piste; } else p.hidden = true;
      if (r === true) n++;
    });
    return n;
  }

  /* ── Pages Web : assemblage, aperçu, vérifications ──────────────── */
  function cspMeta(js) {
    return '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:; font-src data:; media-src data:' + (js ? '; script-src \'unsafe-inline\'' : '') + '">';
  }
  /* fichiers : { 'index.html', 'style.css', 'script.js' } → document complet.
     La feuille style.css n'est appliquée que si index.html la relie (<link rel="stylesheet" href="style.css">). */
  function assembler(f, o) {
    o = o || {};
    var h = f['index.html'] || '', css = f['style.css'], js = f['script.js'];
    var lie = false;
    h = h.replace(/<link\b[^>]*href\s*=\s*["']?(?:\.\/)?style\.css["']?[^>]*>/gi, function (t) {
      if (!/rel\s*=\s*["']?stylesheet/i.test(t)) return t;
      lie = true; return css != null ? '<style data-atl-fichier="style.css">\n' + css.replace(/<\/style/gi, '<\\/style') + '\n</style>' : '';
    });
    h = h.replace(/<script\b[^>]*src\s*=\s*["']?(?:\.\/)?script\.js["']?[^>]*>\s*<\/script>/gi, function () {
      return o.js && js != null && !o.sansScript ? '<script>\n' + js.replace(/<\/script/gi, '<\\/script') + '\n</script>' : '';
    });
    if (o.sansScript) h = h.replace(/<script\b[\s\S]*?(<\/script\s*>|$)/gi, '');
    if (o.relierToujours && !lie && css != null) h = h.replace(/<\/head>/i, '<style>' + css + '</style></head>');
    var tete = (o.csp === false ? '' : cspMeta(o.js && !o.sansScript)) + (o.garde ? '<script>document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a[href]");if(a&&(a.getAttribute("href")||"").charAt(0)!=="#")e.preventDefault()},true)<\/script>' : '');
    /* en tête du document, juste après le DOCTYPE : une balise <head> écrite par l'élève dans un commentaire,
       un attribut ou un titre ne peut pas neutraliser la politique de sécurité */
    if (tete) { var deb = /^(?:\s|<!--[\s\S]*?-->)*(?:<!DOCTYPE[^>]*>)?/i.exec(h)[0]; h = deb + tete + h.slice(deb.length); }
    return { html: h, lie: lie };
  }
  function cadre(o) {
    var f = el('iframe', o.cls || 'atl-apercu');
    attr(f, { sandbox: o.sandbox, referrerpolicy: 'no-referrer', title: o.titre, loading: 'eager' });
    return f;
  }
  function chargerCadre(f, html) {
    return new Promise(function (res) {
      var fini = false, t = setTimeout(function () { if (!fini) { fini = true; res(); } }, 3000);
      f.onload = function () { if (!fini) { fini = true; clearTimeout(t); res(); } };
      f.srcdoc = html;
    });
  }
  function valeurCalculee(d, prop, valeur) {
    var s = d.createElement('span'); s.style.setProperty(prop, valeur); s.style.position = 'absolute';
    (d.body || d.documentElement).appendChild(s);
    var r = d.defaultView.getComputedStyle(s).getPropertyValue(prop); s.remove(); return r;
  }
  function testerWeb(d, v, fichiers) {
    var t = v.test || {}, els;
    try {
      switch (t.type) {
        case 'selecteur':
          els = d ? Array.prototype.slice.call(d.querySelectorAll(t.sel)) : [];
          if (t.total_max != null && els.length > t.total_max) return false;
          if (t.texte) els = els.filter(function (e) { return norm(e.textContent).indexOf(norm(t.texte)) >= 0; });
          if (t.nonvide) els = els.filter(function (e) { return norm(e.textContent).length > 0; });
          return els.length >= (t.min == null ? 1 : t.min) && (t.max == null || els.length <= t.max);
        case 'css':
          els = d ? Array.prototype.slice.call(d.querySelectorAll(t.sel)) : [];
          if (!els.length) return false;
          var vals = els.map(function (e) { return d.defaultView.getComputedStyle(e).getPropertyValue(t.prop).trim(); });
          if (t.valeur != null) { var a = valeurCalculee(d, t.prop, t.valeur).trim(); return vals.some(function (x) { return x === a; }); }
          if (t.contient != null) return vals.some(function (x) { return norm(x).indexOf(norm(t.contient)) >= 0; });
          if (t.pas != null) { var p = [].concat(t.pas).map(function (x) { return valeurCalculee(d, t.prop, x).trim(); }); return vals.some(function (x) { return p.indexOf(x) < 0; }); }
          return true;
        case 'attribut':
          els = d ? Array.prototype.slice.call(d.querySelectorAll(t.sel)) : [];
          var re = new RegExp(t.motif || '.', 'i');
          return els.filter(function (e) { var x = e.getAttribute(t.attr); return x != null && re.test(x); }).length >= (t.min == null ? 1 : t.min);
        case 'source':
          var src = fichiers[t.fichier || 'index.html'] || '', r2 = new RegExp(t.motif, 'i');
          return t.absent ? !r2.test(src) : r2.test(src);
        case 'fermees':
          var sh = fichiers[t.fichier || 'index.html'] || '';
          sh = sh.replace(/<!--[\s\S]*?-->/g, '');
          return [].concat(t.balises || []).every(function (b) {
            var o = (sh.match(new RegExp('<' + b + '(?=[\\s>])', 'gi')) || []).length, f = (sh.match(new RegExp('</' + b + '\\s*>', 'gi')) || []).length;
            return o === f && (!t.presentes || o > 0);
          });
        case 'ancres':
          els = d ? Array.prototype.slice.call(d.querySelectorAll('a[href^="#"]')) : [];
          els = els.filter(function (a) { var id = decodeURIComponent(a.getAttribute('href').slice(1)); return id && d.getElementById(id); });
          return els.length >= (t.min == null ? 1 : t.min);
      }
    } catch (e) { return false; }
    return false;
  }

  /* ── Table CSV ──────────────────────────────────────────────────── */
  function lireCSV(txt) {
    txt = String(txt || '').replace(/^﻿/, '').replace(/\r\n?/g, '\n').replace(/\n+$/, '');
    var l0 = txt.split('\n')[0] || '', sep = [';', ',', '\t'].sort(function (a, b) { return l0.split(b).length - l0.split(a).length; })[0];
    var lignes = [], cur = [], champ = '', q = false;
    for (var i = 0; i < txt.length; i++) {
      var c = txt[i];
      if (q) { if (c === '"') { if (txt[i + 1] === '"') { champ += '"'; i++; } else q = false; } else champ += c; continue; }
      if (c === '"') q = true;
      else if (c === sep) { cur.push(champ); champ = ''; }
      else if (c === '\n') { cur.push(champ); lignes.push(cur); cur = []; champ = ''; }
      else champ += c;
    }
    cur.push(champ); lignes.push(cur);
    var tete = (lignes.shift() || []).map(function (h) { return h.trim(); });
    lignes = lignes.filter(function (l) { return l.some(function (x) { return x.trim() !== ''; }); });
    var types = tete.map(function (_, j) { var vs = lignes.map(function (l) { return (l[j] || '').trim(); }).filter(function (x) { return x !== ''; }); return vs.length && vs.every(function (x) { return nombre(x) !== null; }) ? 'nombre' : 'texte'; });
    return { sep: sep, tete: tete, types: types, lignes: lignes };
  }
  var OPS = { '=': 'est égal à', '≠': 'est différent de', 'contient': 'contient', '>': 'est supérieur à', '≥': 'est supérieur ou égal à', '<': 'est inférieur à', '≤': 'est inférieur ou égal à' };
  function filtrer(t, filtres) {
    return t.lignes.filter(function (l) {
      return (filtres || []).every(function (f) {
        var j = t.tete.indexOf(f.col); if (j < 0) return true;
        var x = (l[j] || '').trim(), a = nombre(x), b = nombre(f.val);
        if (f.op === 'contient') return norm(x).indexOf(norm(f.val)) >= 0;
        if (f.op === '=' || f.op === '≠') { var eg = a !== null && b !== null ? a === b : norm(x) === norm(f.val); return f.op === '=' ? eg : !eg; }
        if (a === null || b === null) return false;
        return f.op === '>' ? a > b : f.op === '≥' ? a >= b : f.op === '<' ? a < b : a <= b;
      });
    });
  }
  function trier(t, rows, tri) {
    if (!tri || t.tete.indexOf(tri.col) < 0) return rows;
    var j = t.tete.indexOf(tri.col), num = t.types[j] === 'nombre', s = tri.ordre === 'desc' ? -1 : 1;
    return rows.slice().sort(function (a, b) {
      var x = (a[j] || '').trim(), y = (b[j] || '').trim();
      return s * (num ? (nombre(x) || 0) - (nombre(y) || 0) : x.localeCompare(y, 'fr', { sensitivity: 'base' }));
    });
  }
  function calculer(t, rows, c) {
    if (!c || !c.op) return null;
    if (c.op === 'effectif') return rows.length;
    var j = t.tete.indexOf(c.col); if (j < 0) return null;
    var v = rows.map(function (l) { return nombre(l[j]); }).filter(function (x) { return x !== null; });
    if (!v.length) return null;
    if (c.op === 'somme') return v.reduce(function (a, b) { return a + b; }, 0);
    if (c.op === 'moyenne') return v.reduce(function (a, b) { return a + b; }, 0) / v.length;
    if (c.op === 'min') return Math.min.apply(null, v);
    if (c.op === 'max') return Math.max.apply(null, v);
    return null;
  }
  var CALC = { effectif: 'Effectif (nombre de lignes affichées)', somme: 'Somme', moyenne: 'Moyenne', min: 'Minimum', max: 'Maximum' };

  /* ═══ Cellules ═════════════════════════════════════════════════════ */
  function Cellule(at, def, n) { this.at = at; this.def = def; this.n = n; this.id = def.id || ('c' + n); }
  Cellule.prototype.etat = function () { var e = this.at.etat.cellules; return e[this.id] || (e[this.id] = {}); };
  Cellule.prototype.sauver = function () { this.at.sauver(); };
  Cellule.prototype.total = function () { return 0; };
  Cellule.prototype.reussies = function () { return 0; };
  Cellule.prototype.entete = function (sec, type, ico) {
    var d = this.def, h = el('div', 'atl-cell-h');
    var t = el('h2', 'atl-cell-t'); t.id = this.at.pre + this.id + '-t';
    t.innerHTML = '<span class="atl-cell-ico" aria-hidden="true">' + ico + '</span><span>' + (d.titre || type) + '</span>';
    h.appendChild(t);
    this.chip = el('span', 'atl-chip'); this.chip.hidden = true; h.appendChild(this.chip);
    sec.appendChild(h); sec.setAttribute('aria-labelledby', t.id);
    return h;
  };
  Cellule.prototype.majChip = function () {
    if (!this.chip) return;
    var t = this.total(), r = this.reussies();
    this.chip.hidden = !t;
    this.chip.textContent = r + NB + '/' + NB + t + (r === t && t ? ' ✓' : '');
    this.chip.className = 'atl-chip' + (r === t && t ? ' is-ok' : '');
    this.chip.setAttribute('aria-label', r + ' étape' + (r > 1 ? 's' : '') + ' réussie' + (r > 1 ? 's' : '') + ' sur ' + t);
  };
  function consignes(d) {
    var f = doc.createDocumentFragment();
    if (d.intro) f.appendChild(el('div', 'atl-intro', d.intro));
    if (d.consignes && d.consignes.length) {
      var ol = el('ol', 'atl-consignes');
      d.consignes.forEach(function (c) { ol.appendChild(el('li', null, c)); });
      f.appendChild(ol);
    }
    (d.aides || []).forEach(function (a) {
      var det = el('details', 'atl-aide'), s = el('summary', null, '<span aria-hidden="true">💡 </span>' + (a.titre || 'Aide'));
      det.appendChild(s); det.appendChild(el('div', 'atl-aide-c', a.html || ''));
      f.appendChild(det);
    });
    return f;
  }

  /* ── Texte ── */
  function CTexte(at, def, n) { Cellule.call(this, at, def, n); }
  CTexte.prototype = Object.create(Cellule.prototype);
  CTexte.prototype.monter = function (sec) {
    sec.classList.add('atl-texte');
    if (this.def.titre) this.entete(sec, '', '§');
    var c = el('div', 'atl-prose', this.def.html || ''); sec.appendChild(c);
    sec.appendChild(consignes({ consignes: this.def.consignes, aides: this.def.aides }));
  };

  /* ── Code (web | python) ── */
  function CCode(at, def, n) { Cellule.call(this, at, def, n); this.verifs = def.verifs || []; }
  CCode.prototype = Object.create(Cellule.prototype);
  CCode.prototype.total = function () { return this.verifs.length; };
  CCode.prototype.reussies = function () { var r = this.etat().verifs || {}, n = 0; this.verifs.forEach(function (v, i) { if (r[v.id || ('v' + (i + 1))] === true) n++; }); return n; };
  CCode.prototype.depart = function () {
    var d = this.def;
    if (d.langage === 'python') return { 'programme.py': d.code || '' };
    var f = {}; Object.keys(d.fichiers || {}).forEach(function (k) { f[k] = d.fichiers[k] || ''; }); return f;
  };
  CCode.prototype.monter = function (sec) {
    var self = this, d = this.def, at = this.at, py = d.langage === 'python', e = this.etat(), lecture = at.lecture;
    sec.classList.add('atl-code', py ? 'atl-code--py' : 'atl-code--web');
    var h = this.entete(sec, py ? 'Python' : 'Page Web', py ? '&gt;_' : '&lt;/&gt;');
    var bMax = btn('<span aria-hidden="true">⤢</span> Agrandir', 'btn--ghost atl-max', { 'aria-pressed': 'false' });
    bMax.addEventListener('click', function () { self.agrandir(); });
    h.appendChild(bMax);
    var g = el('div', 'atl-grille');
    /* colonne 1 : énoncé */
    var c1 = el('div', 'atl-col atl-col-enonce');
    c1.appendChild(consignes(d));
    if (this.verifs.length) {
      c1.appendChild(el('p', 'atl-lbl', 'Étapes vérifiées'));
      this.ul = listeVerifs(this.verifs, this.id); c1.appendChild(this.ul);
    }
    this.retour = el('div', 'atl-retour'); attr(this.retour, { 'aria-live': 'polite' }); c1.appendChild(this.retour);
    /* colonne 2 : éditeur */
    var c2 = el('div', 'atl-col atl-col-ed');
    var aideId = at.pre + this.id + '-aide';
    var dep = this.depart(), cour = e.fichiers || {};
    var noms = Object.keys(dep);
    this.eds = {};
    var tabs = el('div', 'atl-tabs'); attr(tabs, { role: 'tablist', 'aria-label': 'Fichiers' });
    var panneaux = el('div', 'atl-panneaux');
    noms.forEach(function (nom, i) {
      var lang = py ? 'python' : /\.css$/.test(nom) ? 'css' : /\.js$/.test(nom) ? 'js' : 'html';
      var tid = at.pre + self.id + '-tab' + i, pid = at.pre + self.id + '-pan' + i;
      var tb = el('button', 'atl-tab', '<span class="atl-tab-ico" aria-hidden="true">' + (lang === 'css' ? '#' : lang === 'js' ? 'JS' : lang === 'python' ? 'py' : '&lt;&gt;') + '</span>' + esc(nom));
      attr(tb, { type: 'button', role: 'tab', id: tid, 'aria-controls': pid, 'aria-selected': i === 0 ? 'true' : 'false', tabindex: i === 0 ? '0' : '-1', 'data-fichier': nom });
      tabs.appendChild(tb);
      var p = el('div', 'atl-panneau'); attr(p, { role: 'tabpanel', id: pid, 'aria-labelledby': tid }); if (i) p.hidden = true;
      var ed = new Editeur({ lang: lang, valeur: cour[nom] != null ? cour[nom] : dep[nom], etiquette: 'Code du fichier ' + nom, aideId: aideId, lecture: lecture, lignes: d.lignes || (py ? 14 : 12), nomFichier: nom,
        surChangement: function (v, force) { self.change(nom, v, force); }, surExecuter: function () { self.executer(true); } });
      self.eds[nom] = ed; p.appendChild(ed.racine); panneaux.appendChild(p);
    });
    tabs.addEventListener('click', function (ev) { var b = ev.target.closest('[role="tab"]'); if (b) self.onglet(b); });
    tabs.addEventListener('keydown', function (ev) {
      var t = Array.prototype.slice.call(tabs.querySelectorAll('[role="tab"]')), i = t.indexOf(doc.activeElement);
      if (i < 0) return;
      var j = ev.key === 'ArrowRight' ? (i + 1) % t.length : ev.key === 'ArrowLeft' ? (i - 1 + t.length) % t.length : ev.key === 'Home' ? 0 : ev.key === 'End' ? t.length - 1 : -1;
      if (j >= 0) { ev.preventDefault(); self.onglet(t[j]); t[j].focus(); }
    });
    if (noms.length > 1 || !py) c2.appendChild(tabs); else c2.appendChild(el('p', 'atl-lbl', 'Programme <small>(' + esc(noms[0]) + ')</small>'));
    c2.appendChild(panneaux);
    c2.appendChild(el('p', 'atl-ed-aide', 'Tab : indentation · Échap puis Tab : sortir de l\'éditeur · Ctrl + Entrée : ' + (py ? 'exécuter' : 'vérifier')));
    c2.lastChild.id = aideId;
    var bar = el('div', 'atl-btns');
    if (py) {
      this.bRun = btn('<span aria-hidden="true">▶</span> Exécuter', 'btn--gold'); this.bRun.addEventListener('click', function () { self.executer(true); });
      this.bStop = btn('<span aria-hidden="true">■</span> Arrêter', 'btn--ghost atl-stop'); this.bStop.addEventListener('click', function () { Py.arreter(); });
      bar.appendChild(this.bRun); bar.appendChild(this.bStop);
    } else if (this.verifs.length) {
      var bV = btn('<span aria-hidden="true">✓</span> Vérifier mon travail', 'btn--gold'); bV.addEventListener('click', function () { self.verifier(true); }); bar.appendChild(bV);
    }
    var bExp = btn('<span aria-hidden="true">⬇</span> Exporter (' + (py ? '.py' : '.html') + ')'); bExp.addEventListener('click', function () { self.exporter(); }); bar.appendChild(bExp);
    if (!lecture) { var bR = btn('<span aria-hidden="true">↺</span> Réinitialiser'); confirmer(bR, 'Confirmer : revenir au code de départ ?', function () { self.reinitialiser(); }); bar.appendChild(bR); }
    c2.appendChild(bar);
    /* colonne 3 : résultat */
    var c3 = el('div', 'atl-col atl-col-res');
    if (py) {
      this.etatPy = el('p', 'atl-state'); attr(this.etatPy, { role: 'status' }); c3.appendChild(this.etatPy);
      Py.abonnes.push(function (t, cls) { self.etatPy.textContent = t; self.etatPy.className = 'atl-state atl-state--' + cls; });
      if (Py.etat) this.etatPy.textContent = Py.etat;
      else this.etatPy.textContent = 'Python démarrera au premier clic sur « Exécuter ».';
      if (d.image) {
        var im = d.image, fig = el('figure', 'atl-img');
        this.cv = el('canvas', 'atl-cv'); attr(this.cv, { width: im.largeur, height: im.hauteur, role: 'img', 'aria-label': 'Image produite par le programme (' + im.largeur + ' × ' + im.hauteur + ' pixels)' });
        this.cv.style.aspectRatio = im.largeur + ' / ' + im.hauteur;
        fig.appendChild(this.cv); fig.appendChild(el('figcaption', null, 'Image obtenue · ' + im.largeur + NB + '×' + NB + im.hauteur + ' pixels <small>(chaque carré est un pixel)</small>'));
        c3.appendChild(fig);
        this.peindreImage(e.image);
      }
      c3.appendChild(el('p', 'atl-lbl', 'Console'));
      this.out = el('pre', 'atl-console'); attr(this.out, { tabindex: '0', 'aria-label': 'Console : affichages du programme', 'aria-live': 'polite' });
      if (e.sortie) this.out.textContent = e.sortie;
      c3.appendChild(this.out);
      if (d.fonctions_fournies) {
        var det = el('details', 'atl-aide'); det.appendChild(el('summary', null, 'Voir le code des fonctions fournies'));
        var pre = el('pre', 'atl-fournies'); pre.innerHTML = surligner('python', d.fonctions_fournies); det.appendChild(pre); c3.appendChild(det);
      }
    } else {
      c3.appendChild(el('p', 'atl-lbl', 'Aperçu de la page <small>(mis à jour à chaque frappe)</small>'));
      this.apercu = cadre({ sandbox: d.js ? 'allow-scripts' : 'allow-same-origin', titre: 'Aperçu de la page (bac à sable)' });
      c3.appendChild(this.apercu);
      this.info = el('p', 'atl-note atl-lien-info'); attr(this.info, { role: 'status' });
      this.info.textContent = 'Aperçu protégé : les liens vers d\'autres pages ne s\'ouvrent pas ici ; ils fonctionnent dans la page exportée.';
      c3.appendChild(this.info);
      this.verif = cadre({ sandbox: 'allow-same-origin', titre: 'Cadre de vérification (invisible)', cls: 'atl-cadre-verif' });
      attr(this.verif, { 'aria-hidden': 'true', tabindex: '-1' });
      c3.appendChild(this.verif);
      this.apercu.addEventListener('load', function () { self.brancherLiens(); });
      this.rafraichir = debounce(function () { self.apercevoir(); }, 250);
      this.apercevoir();
    }
    g.appendChild(c1); g.appendChild(c2); g.appendChild(c3); sec.appendChild(g);
    if (this.ul) peindreVerifs(this.ul, this.verifs, e.verifs, true);
    this.majChip();
    sec.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && sec.classList.contains('is-max') && !ev.target.closest('.atl-ed-ta')) self.agrandir(false); });
    this.sec = sec; this.bMax = bMax;
  };
  CCode.prototype.onglet = function (b) {
    var tabs = b.parentNode.querySelectorAll('[role="tab"]');
    Array.prototype.forEach.call(tabs, function (t) {
      var on = t === b; t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1;
      doc.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    var ed = this.eds[b.dataset.fichier]; if (ed) ed.maj();
  };
  CCode.prototype.agrandir = function (force) {
    var on = force == null ? !this.sec.classList.contains('is-max') : force;
    this.sec.classList.toggle('is-max', on); doc.documentElement.classList.toggle('atl-plein', on);
    this.bMax.setAttribute('aria-pressed', on ? 'true' : 'false');
    this.bMax.innerHTML = on ? '<span aria-hidden="true">⤡</span> Réduire' : '<span aria-hidden="true">⤢</span> Agrandir';
    Object.keys(this.eds).forEach(function (k) { this.eds[k].maj(); }, this);
    if (on) this.bMax.focus();
  };
  CCode.prototype.fichiers = function () { var f = {}; Object.keys(this.eds).forEach(function (k) { f[k] = this.eds[k].valeur(); }, this); return f; };
  CCode.prototype.change = function (nom, v, force) {
    var e = this.etat(); e.fichiers = this.fichiers();
    this.at.sauverPlusTard(force);
    if (this.rafraichir) this.rafraichir();
  };
  CCode.prototype.apercevoir = function () {
    var a = assembler(this.fichiers(), { js: this.def.js, garde: this.def.js });
    this.apercu.srcdoc = a.html;
  };
  CCode.prototype.brancherLiens = function () {
    var self = this, d = null;
    try { d = this.apercu.contentDocument; } catch (e) {}
    if (!d) return;
    d.addEventListener('click', function (ev) {
      var a = ev.target.closest && ev.target.closest('a[href]'); if (!a) return;
      ev.preventDefault();
      var h = a.getAttribute('href') || '';
      if (h.charAt(0) === '#') {
        var c = h.length > 1 ? d.getElementById(decodeURIComponent(h.slice(1))) : null;
        if (c) { c.scrollIntoView({ block: 'start' }); self.info.textContent = 'Lien interne suivi : la page défile jusqu\'à l\'élément d\'identifiant « ' + h.slice(1) + ' ».'; }
        else self.info.textContent = 'Lien interne « ' + h + ' » : aucun élément ne porte l\'identifiant « ' + h.slice(1) + ' » dans la page.';
      } else self.info.textContent = 'Lien vers « ' + h + ' » : il s\'ouvrirait dans la page exportée (l\'aperçu protégé ne quitte jamais l\'atelier).';
    });
  };
  CCode.prototype.verifier = function (parEleve) {
    var self = this, f = this.fichiers(), e = this.etat();
    if (!this.verifs.length) return Promise.resolve();
    var a = assembler(f, { sansScript: true });
    return chargerCadre(this.verif, a.html).then(function () {
      var d = null; try { d = self.verif.contentDocument; } catch (x) {}
      var res = {};
      self.verifs.forEach(function (v, i) { res[v.id || ('v' + (i + 1))] = testerWeb(d, v, f); });
      self.conclure(res, parEleve);
    });
  };
  CCode.prototype.conclure = function (res, parEleve) {
    var e = this.etat(), avant = this.reussies();
    e.verifs = res; e.essais = (e.essais || 0) + (parEleve ? 1 : 0); e.verifieLe = new Date().toISOString();
    var n = peindreVerifs(this.ul, this.verifs, res, true), t = this.verifs.length;
    this.majChip(); this.at.majBilan(); this.at.sauverPlusTard(true);
    if (!parEleve) return;
    if (n === t) encourager(this.retour, 'ok', this.chip, 'Toutes les étapes de cette partie sont réussies (' + n + NB + '/' + NB + t + ').');
    else if (n > avant) encourager(this.retour, 'partiel', this.chip, n + NB + '/' + NB + t + ' étapes réussies : lis la piste de l\'étape suivante.');
    else encourager(this.retour, 'ko', null, 'Lis la piste sous l\'étape marquée ◇.');
  };
  CCode.prototype.peindreImage = function (hx) {
    if (!this.cv) return;
    var im = this.def.image, L = im.largeur, H = im.hauteur, ctx = this.cv.getContext('2d'), data = ctx.createImageData(L, H), fond = im.fond || [255, 255, 255];
    for (var i = 0; i < L * H; i++) {
      var r = fond[0], v = fond[1], b = fond[2];
      if (hx && hx.length >= (i + 1) * 6) { r = parseInt(hx.substr(i * 6, 2), 16); v = parseInt(hx.substr(i * 6 + 2, 2), 16); b = parseInt(hx.substr(i * 6 + 4, 2), 16); }
      data.data[i * 4] = r; data.data[i * 4 + 1] = v; data.data[i * 4 + 2] = b; data.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(data, 0, 0);
  };
  CCode.prototype.ecrire = function (t, cls) {
    var s = el('span', cls || null); s.textContent = t; this.out.appendChild(s); this.out.scrollTop = this.out.scrollHeight;
  };
  CCode.prototype.executer = function (parEleve) {
    var self = this, d = this.def;
    if (d.langage !== 'python') return this.verifier(parEleve);
    if (this.enCours) { this.etatPy.textContent = 'Patiente : le programme précédent tourne encore (ou touche « Arrêter »).'; return; }
    var code = this.eds['programme.py'].valeur(), im = d.image || { largeur: 1, hauteur: 1 }, fond = (d.image && d.image.fond) || [255, 255, 255];
    var sortie = '', erreur = false, imgHex = null;
    this.out.textContent = ''; this.ecrire('>>> exécution du programme\n', 'atl-c-info');
    this.enCours = true; this.sec.classList.add('is-running');
    var outils = PY_OUTILS(im.largeur, im.hauteur, fond, d.fonctions_fournies || '');
    Py.lancer({
      messages: [
        { type: 'eval', code: 'exec(bytes.fromhex("' + hex(outils) + '").decode("utf-8"), _sigma_atl)' },
        { type: 'run', code: code },
        { type: 'eval', code: '_sigma_atl_fin()' }
      ],
      sortie: function (type, t) {
        if (type === 'out') {
          t.split('\n').forEach(function (l, i, a) {
            if (l.indexOf('§IMG§') === 0) { imgHex = l.slice(5); return; }
            if (i === a.length - 1 && l === '') return;
            sortie += l + '\n'; if (sortie.length < 20000) self.ecrire(l + '\n');
          });
        } else { erreur = true; sortie += t; self.ecrire(t, 'atl-err'); }
      },
      fin: function (arrete) {
        self.enCours = false; self.sec.classList.remove('is-running');
        if (arrete) { self.ecrire('\nProgramme arrêté.\n', 'atl-c-info'); return; }
        if (d.image && imgHex) self.peindreImage(imgHex);
        var e = self.etat(); e.fichiers = self.fichiers(); e.sortie = sortie.slice(0, 8000); if (imgHex) e.image = imgHex;
        self.etatPy.textContent = erreur ? 'Terminé, avec un message d\'erreur à lire dans la console.' : 'Terminé.';
        var res = {};
        self.verifs.forEach(function (v, i) { res[v.id || ('v' + (i + 1))] = self.testerPy(v, code, sortie, erreur, imgHex); });
        if (self.verifs.length) self.conclure(res, parEleve); else self.at.sauverPlusTard(true);
      }
    });
  };
  CCode.prototype.testerPy = function (v, code, sortie, erreur, hx) {
    var t = v.test || {}, im = this.def.image;
    function px(x, y) { if (!hx || !im) return null; var i = (y * im.largeur + x) * 6; return [parseInt(hx.substr(i, 2), 16), parseInt(hx.substr(i + 2, 2), 16), parseInt(hx.substr(i + 4, 2), 16)]; }
    function egal(a, b) { return a && a[0] === b[0] && a[1] === b[1] && a[2] === b[2]; }
    var lignes = sortie.split('\n').map(function (l) { return norm(l); });
    switch (t.type) {
      case 'sans_erreur': return !erreur;
      case 'sortie':
        if (erreur && !t.malgre_erreur) return false;
        return [].concat(t.lignes || t.contient || []).every(function (x) { var a = norm(x); return t.lignes ? lignes.indexOf(a) >= 0 : norm(sortie).indexOf(a) >= 0; });
      case 'code':
        var re = new RegExp(t.motif, 'm'); return t.absent ? !re.test(code) : re.test(code);
      case 'pixel': return !erreur && egal(px(t.x, t.y), t.rvb);
      case 'zone':
        if (erreur || !hx) return false;
        for (var y = t.y0; y <= t.y1; y++) for (var x = t.x0; x <= t.x1; x++) if (!egal(px(x, y), t.rvb)) return false;
        return true;
      case 'modele':
        /* l'image doit être le modèle transformé : f(r, v, b) appliquée à chaque pixel de l'image de départ (hex fourni) */
        if (erreur || !hx || !t.attendu) return false;
        return hx === t.attendu;
    }
    return false;
  };
  CCode.prototype.exporter = function () {
    var d = this.def, f = this.fichiers();
    if (d.langage === 'python') return telecharger(d.fichier || (this.at.def.id + '.py'), f['programme.py'], 'text/x-python');
    var a = assembler(f, { js: d.js, csp: false });
    var h = a.html;
    if (!/^\s*<!doctype/i.test(h)) h = '<!DOCTYPE html>\n' + h;
    telecharger(d.fichier || 'ma-page.html', h, 'text/html');
    annoncer('Page exportée : la feuille de style est intégrée au fichier .html.');
  };
  CCode.prototype.reinitialiser = function () {
    var dep = this.depart(), e = this.etat();
    Object.keys(this.eds).forEach(function (k) { this.eds[k].valeur(dep[k]); }, this);
    e.fichiers = null; e.verifs = {}; e.sortie = ''; e.image = null;
    if (this.out) this.out.textContent = '';
    if (this.cv) this.peindreImage(null);
    if (this.ul) peindreVerifs(this.ul, this.verifs, {}, false);
    var l = this.retour.querySelector('.enc-line'); if (l) l.remove();
    if (this.apercu) this.apercevoir();
    this.majChip(); this.at.majBilan(); this.at.sauverPlusTard(true);
    annoncer('Code de départ rétabli.');
  };
  CCode.prototype.charger = function () {
    var e = this.etat(), dep = this.depart();
    Object.keys(this.eds).forEach(function (k) { this.eds[k].valeur(e.fichiers && e.fichiers[k] != null ? e.fichiers[k] : dep[k]); }, this);
    if (this.out) this.out.textContent = e.sortie || '';
    if (this.cv) this.peindreImage(e.image);
    if (this.ul) peindreVerifs(this.ul, this.verifs, e.verifs, true);
    if (this.apercu) this.apercevoir();
    this.majChip();
  };

  /* ── Données (CSV) ── */
  function CDonnees(at, def, n) { Cellule.call(this, at, def, n); this.verifs = def.verifs || []; }
  CDonnees.prototype = Object.create(Cellule.prototype);
  CDonnees.prototype.total = CCode.prototype.total;
  CDonnees.prototype.reussies = CCode.prototype.reussies;
  CDonnees.prototype.monter = function (sec) {
    var self = this, d = this.def, at = this.at;
    sec.classList.add('atl-donnees');
    this.entete(sec, 'Table de données', '▦');
    var g = el('div', 'atl-grille atl-grille--2');
    var c1 = el('div', 'atl-col atl-col-enonce'); c1.appendChild(consignes(d));
    if (this.verifs.length) { c1.appendChild(el('p', 'atl-lbl', 'Étapes vérifiées')); this.ul = listeVerifs(this.verifs, this.id); c1.appendChild(this.ul); }
    var bV = btn('<span aria-hidden="true">✓</span> Vérifier mon travail', 'btn--gold');
    bV.addEventListener('click', function () { self.verifier(true); });
    if (this.verifs.length) c1.appendChild(el('div', 'atl-btns')).appendChild(bV);
    this.retour = el('div', 'atl-retour'); attr(this.retour, { 'aria-live': 'polite' }); c1.appendChild(this.retour);
    var c2 = el('div', 'atl-col atl-col-table');
    this.zone = c2;
    g.appendChild(c1); g.appendChild(c2); sec.appendChild(g);
    this.sec = sec;
    var e = this.etat();
    var src = d.csv != null ? Promise.resolve(d.csv) : fetch(d.fichier, { credentials: 'omit' }).then(function (r) { if (!r.ok) throw 0; return r.text(); });
    c2.appendChild(el('p', 'atl-state', 'Chargement du fichier…'));
    src.then(function (txt) { self.csvSite = txt; self.ouvrir(e.csvAppareil ? e.csvAppareil.texte : txt, e.csvAppareil ? e.csvAppareil.nom : null); })
      .catch(function () { c2.innerHTML = ''; c2.appendChild(el('p', 'atl-state atl-state--err', 'Le fichier de données n\'a pas pu être lu. Recharge la page.')); });
    if (this.ul) peindreVerifs(this.ul, this.verifs, e.verifs, true);
    this.majChip();
  };
  CDonnees.prototype.ouvrir = function (txt, nomAppareil) {
    var self = this, d = this.def, e = this.etat(), z = this.zone, pre = this.at.pre + this.id;
    this.t = lireCSV(txt); var t = this.t;
    z.innerHTML = '';
    var tete = el('div', 'atl-tb-tete');
    tete.appendChild(el('p', 'atl-tb-fich', '<span aria-hidden="true">🗎</span> Fichier : <b>' + esc(nomAppareil || d.nom_fichier || 'donnees.csv') + '</b>' + (nomAppareil ? ' <small>(fichier de ton appareil, lu sans envoi)</small>' : '')));
    var acts = el('div', 'atl-btns');
    if (!this.at.lecture) {
      var lab = el('label', 'btn btn--ghost btn--sm atl-fich'); lab.innerHTML = '<span aria-hidden="true">📂</span> Ouvrir un fichier CSV de l\'appareil';
      var inp = el('input'); attr(inp, { type: 'file', accept: '.csv,text/csv,text/plain', class: 'sr-only' }); lab.appendChild(inp);
      inp.addEventListener('change', function () {
        var f = inp.files && inp.files[0]; if (!f) return;
        if (f.size > 2e6) { annoncer('Fichier trop volumineux (2 Mo au plus).'); return; }
        var r = new FileReader(); r.onload = function () { e.csvAppareil = { nom: f.name, texte: String(r.result).slice(0, 2e6) }; e.filtres = []; e.tri = null; e.calc = null; self.at.sauverPlusTard(true); self.ouvrir(e.csvAppareil.texte, f.name); annoncer('Fichier ' + f.name + ' ouvert.'); };
        r.readAsText(f);
      });
      acts.appendChild(lab);
      if (nomAppareil) { var bS = btn('↺ Revenir au fichier de l\'activité'); bS.addEventListener('click', function () { e.csvAppareil = null; e.filtres = []; e.tri = null; self.at.sauverPlusTard(true); self.ouvrir(self.csvSite, null); }); acts.appendChild(bS); }
    }
    var bE = btn('<span aria-hidden="true">⬇</span> Exporter la vue (.csv)'); bE.addEventListener('click', function () { self.exporter(); }); acts.appendChild(bE);
    tete.appendChild(acts); z.appendChild(tete);
    /* descripteurs */
    var det = el('details', 'atl-desc'); det.open = true;
    det.appendChild(el('summary', null, 'Descripteurs <small>(noms des colonnes et type des valeurs)</small>'));
    var ul = el('ul', 'atl-desc-l');
    t.tete.forEach(function (h, j) { ul.appendChild(el('li', null, '<code>' + esc(h) + '</code> <small>' + (t.types[j] === 'nombre' ? 'nombre' : 'texte') + '</small>')); });
    det.appendChild(ul); z.appendChild(det);
    /* filtre */
    var fo = el('form', 'atl-filtre'); attr(fo, { 'aria-label': 'Ajouter un filtre' });
    var opts = t.tete.map(function (h) { return '<option>' + esc(h) + '</option>'; }).join('');
    fo.innerHTML = '<span class="atl-lbl">Filtrer :</span>' +
      '<label><span class="sr-only">Descripteur</span><select data-f="col">' + opts + '</select></label>' +
      '<label><span class="sr-only">Condition</span><select data-f="op">' + Object.keys(OPS).map(function (o) { return '<option value="' + esc(o) + '">' + esc(OPS[o]) + '</option>'; }).join('') + '</select></label>' +
      '<label><span class="sr-only">Valeur</span><input data-f="val" type="text" placeholder="valeur" autocomplete="off" spellcheck="false"></label>' +
      '<button class="btn btn--sm" type="submit">Ajouter le filtre</button>';
    if (this.at.lecture) fo.hidden = true;
    fo.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var v = fo.querySelector('[data-f="val"]').value.trim(); if (!v) { annoncer('Écris une valeur pour le filtre.'); fo.querySelector('[data-f="val"]').focus(); return; }
      e.filtres = (e.filtres || []).concat([{ col: fo.querySelector('[data-f="col"]').value, op: fo.querySelector('[data-f="op"]').value, val: v }]);
      fo.querySelector('[data-f="val"]').value = ''; self.dessiner(); self.at.sauverPlusTard(true);
    });
    z.appendChild(fo);
    this.puces = el('ul', 'atl-puces'); attr(this.puces, { 'aria-label': 'Filtres actifs' }); z.appendChild(this.puces);
    /* calcul */
    var ca = el('div', 'atl-calc');
    ca.innerHTML = '<span class="atl-lbl">Calculer :</span><label><span class="sr-only">Opération</span><select data-c="op"><option value="">—</option>' +
      Object.keys(CALC).map(function (o) { return '<option value="' + o + '">' + CALC[o] + '</option>'; }).join('') + '</select></label>' +
      '<label><span class="sr-only">Descripteur</span><select data-c="col">' + t.tete.map(function (h, j) { return t.types[j] === 'nombre' ? '<option>' + esc(h) + '</option>' : ''; }).join('') + '</select></label>' +
      '<output class="atl-calc-r" data-c="r" aria-live="polite"></output>';
    ca.addEventListener('change', function () { e.calc = { op: ca.querySelector('[data-c="op"]').value, col: ca.querySelector('[data-c="col"]').value }; self.dessiner(); self.at.sauverPlusTard(true); });
    if (e.calc) { ca.querySelector('[data-c="op"]').value = e.calc.op || ''; if (e.calc.col) ca.querySelector('[data-c="col"]').value = e.calc.col; }
    if (this.at.lecture) Array.prototype.forEach.call(ca.querySelectorAll('select'), function (s) { s.disabled = true; });
    z.appendChild(ca); this.ca = ca;
    this.compte = el('p', 'atl-compte'); attr(this.compte, { role: 'status' }); z.appendChild(this.compte);
    var sc = el('div', 'atl-tb-scroll'); attr(sc, { tabindex: '0', role: 'region', 'aria-label': 'Table des données (défilement horizontal possible)' });
    this.table = el('table', 'atl-tb'); sc.appendChild(this.table); z.appendChild(sc);
    var vc = el('details', 'atl-aide'); vc.appendChild(el('summary', null, 'Voir le fichier CSV brut (texte)'));
    var pr = el('pre', 'atl-csv-brut'); pr.textContent = txt.length > 20000 ? txt.slice(0, 20000) + '\n…' : txt; vc.appendChild(pr);
    vc.appendChild(el('p', 'atl-note', 'Séparateur détecté : « ' + (t.sep === '\t' ? 'tabulation' : t.sep) + ' ». La première ligne contient les descripteurs.'));
    z.appendChild(vc);
    this.dessiner();
  };
  CDonnees.prototype.dessiner = function () {
    var self = this, t = this.t, e = this.etat(); if (!t) return;
    var rows = trier(t, filtrer(t, e.filtres), e.tri);
    this.vue = rows;
    var h = '<thead><tr>' + t.tete.map(function (c, j) {
      var s = e.tri && e.tri.col === c ? e.tri.ordre : null;
      return '<th scope="col"' + (s ? ' aria-sort="' + (s === 'asc' ? 'ascending' : 'descending') + '"' : '') + (t.types[j] === 'nombre' ? ' class="is-num"' : '') + '><button type="button" data-tri="' + esc(c) + '"' + (self.at.lecture ? ' disabled' : '') + '>' + esc(c) + '<span class="atl-tri" aria-hidden="true">' + (s === 'asc' ? ' ▲' : s === 'desc' ? ' ▼' : ' ⇅') + '</span><span class="sr-only">' + (s === 'asc' ? ' (trié par ordre croissant ; toucher pour l\'ordre décroissant)' : s === 'desc' ? ' (trié par ordre décroissant ; toucher pour l\'ordre croissant)' : ' (toucher pour trier)') + '</span></button></th>';
    }).join('') + '</tr></thead><tbody>';
    h += rows.map(function (l) { return '<tr>' + t.tete.map(function (_, j) { return '<td' + (t.types[j] === 'nombre' ? ' class="is-num"' : '') + '>' + esc(l[j] || '') + '</td>'; }).join('') + '</tr>'; }).join('');
    h += '</tbody>';
    this.table.innerHTML = h;
    Array.prototype.forEach.call(this.table.querySelectorAll('[data-tri]'), function (b) {
      b.addEventListener('click', function () {
        var c = b.getAttribute('data-tri'), o = e.tri && e.tri.col === c && e.tri.ordre === 'asc' ? 'desc' : 'asc';
        e.tri = { col: c, ordre: o }; self.dessiner(); self.at.sauverPlusTard(true);
        var nb = self.table.querySelector('[data-tri="' + c.replace(/"/g, '\\"') + '"]'); if (nb) nb.focus({ preventScroll: true });
        annoncer('Table triée selon « ' + c + ' », ordre ' + (o === 'asc' ? 'croissant' : 'décroissant') + '.');
      });
    });
    this.puces.innerHTML = '';
    (e.filtres || []).forEach(function (f, i) {
      var li = el('li', 'atl-puce', '<span>' + esc(f.col) + ' ' + esc(OPS[f.op] || f.op) + ' « ' + esc(f.val) + ' »</span>');
      if (!self.at.lecture) { var x = btn('<span aria-hidden="true">✕</span><span class="sr-only">Retirer le filtre ' + esc(f.col) + ' ' + esc(OPS[f.op] || f.op) + ' ' + esc(f.val) + '</span>', 'btn--ghost atl-puce-x'); x.addEventListener('click', function () { e.filtres.splice(i, 1); self.dessiner(); self.at.sauverPlusTard(true); self.puces.parentNode.querySelector('[data-f="val"]').focus(); }); li.appendChild(x); }
      self.puces.appendChild(li);
    });
    this.compte.textContent = rows.length + ' ligne' + (rows.length > 1 ? 's' : '') + ' affichée' + (rows.length > 1 ? 's' : '') + ' sur ' + t.lignes.length + (e.tri ? ' · tri : ' + e.tri.col + ' (' + (e.tri.ordre === 'asc' ? 'croissant' : 'décroissant') + ')' : '');
    var r = calculer(t, rows, e.calc), out = this.ca.querySelector('[data-c="r"]');
    out.textContent = e.calc && e.calc.op ? '= ' + fr(r) : '';
  };
  CDonnees.prototype.verifier = function (parEleve) {
    var self = this, t = this.t, e = this.etat(), res = {};
    if (!t) return;
    this.verifs.forEach(function (v, i) { res[v.id || ('v' + (i + 1))] = self.tester(v.test || {}, t, e); });
    CCode.prototype.conclure.call(this, res, parEleve);
  };
  CDonnees.prototype.tester = function (x, t, e) {
    if (e.csvAppareil) return false;
    switch (x.type) {
      case 'tri': return !!(e.tri && norm(e.tri.col) === norm(x.colonne) && e.tri.ordre === (x.ordre || 'asc'));
      case 'filtre': return (e.filtres || []).some(function (f) { return norm(f.col) === norm(x.colonne) && (x.op == null || f.op === x.op) && (x.valeur == null || (nombre(f.val) !== null && nombre(x.valeur) !== null ? nombre(f.val) === nombre(x.valeur) : norm(f.val) === norm(x.valeur))); });
      case 'lignes': return (this.vue || []).length === x.nombre;
      case 'premier':
        var j = t.tete.indexOf(x.colonne), l = (this.vue || [])[0];
        return !!(l && j >= 0 && norm(l[j]) === norm(x.valeur));
      case 'calcul':
        var r = calculer(t, this.vue || [], e.calc);
        return !!(e.calc && e.calc.op === x.op && (x.op === 'effectif' || norm(e.calc.col) === norm(x.colonne)) && r !== null && (x.valeur == null || Math.abs(r - x.valeur) < 0.01));
      case 'sans_filtre': return !(e.filtres || []).length;
    }
    return false;
  };
  CDonnees.prototype.exporter = function () {
    var t = this.t; if (!t) return;
    var q = function (x) { x = String(x == null ? '' : x); return /[;"\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; };
    var s = [t.tete.map(q).join(';')].concat((this.vue || t.lignes).map(function (l) { return t.tete.map(function (_, j) { return q(l[j]); }).join(';'); })).join('\n') + '\n';
    telecharger((this.def.nom_fichier || 'donnees.csv').replace(/\.csv$/, '') + '-vue.csv', s, 'text/csv');
  };
  CDonnees.prototype.charger = function () { var e = this.etat(); if (this.csvSite != null) this.ouvrir(e.csvAppareil ? e.csvAppareil.texte : this.csvSite, e.csvAppareil ? e.csvAppareil.nom : null); if (this.ul) peindreVerifs(this.ul, this.verifs, e.verifs, true); this.majChip(); };
  CDonnees.prototype.reinitialiser = function () { var e = this.etat(); e.filtres = []; e.tri = null; e.calc = null; e.csvAppareil = null; e.verifs = {}; this.charger(); };

  /* ── Question à réponse courte (vérifiée) ── */
  function CQuestion(at, def, n) { Cellule.call(this, at, def, n); }
  CQuestion.prototype = Object.create(Cellule.prototype);
  CQuestion.prototype.total = function () { return 1; };
  CQuestion.prototype.reussies = function () { return this.etat().ok === true ? 1 : 0; };
  CQuestion.prototype.monter = function (sec) {
    var self = this, d = this.def, e = this.etat(), id = this.at.pre + this.id + '-in';
    sec.classList.add('atl-question');
    this.entete(sec, 'Question', '?');
    var f = el('form', 'atl-q'); attr(f, { autocomplete: 'off' });
    f.innerHTML = '<label class="atl-q-l" for="' + id + '">' + d.question + '</label><div class="atl-q-r"><input id="' + id + '" type="text" spellcheck="false"' + (d.nombre != null ? ' inputmode="decimal"' : '') + (this.at.lecture ? ' readonly' : '') + '>' + (d.unite ? '<span class="atl-q-u">' + esc(d.unite) + '</span>' : '') + (this.at.lecture ? '' : '<button class="btn btn--sm btn--gold" type="submit">Vérifier</button>') + '</div>';
    this.inp = f.querySelector('input'); this.inp.value = e.reponse || '';
    this.inp.addEventListener('input', function () { self.etat().reponse = self.inp.value; self.at.sauverPlusTard(); });
    f.addEventListener('submit', function (ev) { ev.preventDefault(); self.verifier(true); });
    sec.appendChild(f);
    if (d.aides) sec.appendChild(consignes({ aides: d.aides }));
    this.retour = el('div', 'atl-retour'); attr(this.retour, { 'aria-live': 'polite' }); sec.appendChild(this.retour);
    this.majChip(); this.sec = sec;
    if (e.ok === true) this.retour.appendChild(el('p', 'atl-q-ok', '<span aria-hidden="true">✓</span> Réponse juste.'));
  };
  CQuestion.prototype.juste = function (v) {
    var d = this.def;
    if (d.nombre != null) { var x = nombre(v); return x !== null && Math.abs(x - d.nombre) <= (d.tolerance || 0) + 1e-9; }
    var a = norm(v).replace(/^["«»\s]+|["«»\s.]+$/g, '');
    return [].concat(d.attendu || []).some(function (r) { return norm(r) === a; });
  };
  CQuestion.prototype.verifier = function (parEleve) {
    var e = this.etat(), v = this.inp.value;
    if (!v.trim()) { annoncer('Écris d\'abord ta réponse.'); this.inp.focus(); return; }
    e.reponse = v; e.essais = (e.essais || 0) + 1; e.ok = this.juste(v);
    this.majChip(); this.at.majBilan(); this.at.sauverPlusTard(true);
    this.retour.innerHTML = '';
    if (e.ok) encourager(this.retour, 'ok', this.chip);
    else encourager(this.retour, 'ko', null, e.essais >= 2 && this.def.piste ? 'Piste : ' + this.def.piste.replace(/<[^>]+>/g, '') : (this.def.piste ? 'Relis la consigne ; une piste apparaîtra après un deuxième essai.' : ''));
  };
  CQuestion.prototype.charger = function () { var e = this.etat(); this.inp.value = e.reponse || ''; this.retour.innerHTML = e.ok === true ? '<p class="atl-q-ok"><span aria-hidden="true">✓</span> Réponse juste.</p>' : ''; this.majChip(); };
  CQuestion.prototype.reinitialiser = function () { var e = this.etat(); e.reponse = ''; e.ok = null; e.essais = 0; this.charger(); };

  /* ── Réponse rédigée ── */
  function CReponse(at, def, n) { Cellule.call(this, at, def, n); }
  CReponse.prototype = Object.create(Cellule.prototype);
  CReponse.prototype.monter = function (sec) {
    var self = this, d = this.def, id = this.at.pre + this.id + '-ta';
    sec.classList.add('atl-reponse');
    this.entete(sec, 'Ma réponse', '✎');
    sec.appendChild(el('label', 'atl-q-l', d.question)).setAttribute('for', id);
    this.ta = el('textarea', 'atl-rep'); attr(this.ta, { id: id, rows: d.lignes || 4, spellcheck: 'true', readonly: !!this.at.lecture, placeholder: this.at.lecture ? '' : 'Rédige ta réponse ici, avec des phrases complètes.' });
    this.ta.value = this.etat().texte || '';
    this.ta.addEventListener('input', function () { self.etat().texte = self.ta.value; self.auto(); self.at.sauverPlusTard(); });
    sec.appendChild(this.ta);
    sec.appendChild(el('p', 'atl-note', 'Réponse lue par le professeur (pas de vérification automatique).'));
    setTimeout(function () { self.auto(); }, 0);
  };
  CReponse.prototype.auto = function () { this.ta.style.height = 'auto'; this.ta.style.height = Math.max(this.ta.scrollHeight + 2, 90) + 'px'; };
  CReponse.prototype.charger = function () { this.ta.value = this.etat().texte || ''; this.auto(); };
  CReponse.prototype.reinitialiser = function () { this.etat().texte = ''; this.charger(); };

  /* ═══ Carnet des activités en ligne (def.mode === 'carnet', assets/js/carnet.js) ═══════════════
     etape : consigne d'une question (html, etiquette) + « Ta réponse » rédigée + « Étape terminée » ;
     outil : l'outil de la page (Python, GeoGebra, tableur GeoGebra, NumWorks, Scratch, outils de SNT et de SES)
             à sa place dans le carnet. En direct, la section déjà construite par la page est adoptée telle quelle
             (options.outils[bloc]) ; le code Python modifié, la console et la figure GeoGebra sont enregistrés.
             En lecture (vue du professeur), la cellule réaffiche ce que l'élève a rendu. */
  function pastille(txt, cls) { var s = el('span', 'atl-disc' + (cls ? ' ' + cls : '')); s.setAttribute('aria-hidden', 'true'); s.innerHTML = txt; return s; }

  function CEtape(at, def, n) { Cellule.call(this, at, def, n); }
  CEtape.prototype = Object.create(Cellule.prototype);
  CEtape.prototype.total = function () { return 1; };
  CEtape.prototype.reussies = function () { return this.etat().fait ? 1 : 0; };
  CEtape.prototype.monter = function (sec) {
    var self = this, d = this.def, at = this.at, id = at.pre + this.id;
    sec.classList.add('atl-etape');
    this.disc = pastille(esc(d.puce || d.etiquette || this.n)); sec.appendChild(this.disc);
    var t = el('h2', 'atl-etape-t'); t.id = id + '-t'; t.textContent = d.titre || ('Question ' + (d.etiquette || this.n));
    sec.appendChild(t); sec.setAttribute('aria-labelledby', t.id);
    sec.appendChild(el('div', 'atl-prose atl-etape-c', d.html || ''));
    var l = el('label', 'atl-rep-l', 'Ta réponse'); l.setAttribute('for', id + '-ta'); sec.appendChild(l);
    this.ta = el('textarea', 'atl-rep atl-rep--cahier');
    attr(this.ta, { id: id + '-ta', rows: d.lignes || 3, spellcheck: 'true', readonly: !!at.lecture,
      placeholder: at.lecture ? '' : 'Écris ta réponse ici' + NB + ': phrases, calculs, conjectures…' });
    this.ta.value = this.etat().texte || '';
    this.ta.addEventListener('input', function () { self.etat().texte = self.ta.value; self.auto(); self.peindre(); self.at.sauverPlusTard(); });
    sec.appendChild(this.ta);
    var pied = el('div', 'atl-etape-pied');
    if (at.lecture) { this.lu = el('p', 'atl-etape-lu'); pied.appendChild(this.lu); }
    else {
      this.bFait = btn('<span class="atl-fait-ic" aria-hidden="true"></span><span>Étape terminée</span>', 'btn--ghost atl-fait', { 'aria-pressed': 'false', 'aria-describedby': t.id });
      this.bFait.addEventListener('click', function () { self.basculer(); });
      pied.appendChild(this.bFait);
    }
    sec.appendChild(pied);
    this.sec = sec; this.peindre();
    setTimeout(function () { self.auto(); }, 0);
  };
  CEtape.prototype.basculer = function () {
    var e = this.etat(); e.fait = !e.fait; this.peindre(); this.at.sauverPlusTard(true);
    var b = this.at.totaux();
    annoncer((e.fait ? 'Étape terminée. ' : 'Étape rouverte. ') + b.reussies + NB + 'sur' + NB + b.total + '.');
    if (e.fait && window.SigmaEncourage && this.at.toutFini()) { try { window.SigmaEncourage.burst(this.bFait, 14); } catch (x) {} }
  };
  CEtape.prototype.peindre = function () {
    var e = this.etat(), ecrit = !!(e.texte || '').trim();
    this.sec.classList.toggle('is-fait', !!e.fait);
    this.sec.classList.toggle('is-ecrit', ecrit && !e.fait);
    if (this.bFait) this.bFait.setAttribute('aria-pressed', e.fait ? 'true' : 'false');
    if (this.lu) this.lu.innerHTML = e.fait ? '<span aria-hidden="true">✓</span> Étape marquée comme terminée' : (ecrit ? 'Réponse écrite, étape non marquée comme terminée' : 'Étape non commencée');
  };
  CEtape.prototype.auto = CReponse.prototype.auto;
  CEtape.prototype.charger = function () { this.ta.value = this.etat().texte || ''; this.auto(); this.peindre(); };
  CEtape.prototype.reinitialiser = function () { var e = this.etat(); e.texte = ''; e.fait = false; this.charger(); };

  var OUTIL_ICO = { python: '&gt;_', pyimage: '&gt;_', geogebra: '△', tableur: '▦', numworks: '▤', scratch: '◆', lutin: '◆', calculatrice: '▤' };
  function nomOutil(b) {
    if (!b) return 'Outil';
    if (b.titre) return b.titre;
    if (b.type === 'geogebra') return b.perspective === 'S' ? 'Tableur de GeoGebra' : 'GeoGebra';
    return { python: 'Python', numworks: 'Calculatrice NumWorks', scratch: 'Scratch', pyimage: 'Python sur une image', lutin: 'Scratch simulé', tableur: 'Tableur', calculatrice: 'Calculatrice' }[b.type] || 'Outil de l\'activité';
  }
  function COutil(at, def, n) { Cellule.call(this, at, def, n); }
  COutil.prototype = Object.create(Cellule.prototype);
  COutil.prototype.monter = function (sec) {
    var b = this.def.bloc || {}, noeud = !this.at.lecture && this.at.outils ? this.at.outils[this.def.rang] : null;
    var ty = b.type === 'geogebra' && /^S/.test(b.perspective || '') ? 'tableur' : b.type;
    sec.classList.add('atl-outil', 'atl-outil--' + (ty || 'autre'));
    sec.appendChild(pastille(OUTIL_ICO[ty] || '◇', 'atl-disc--outil'));
    this.sec = sec;
    if (noeud) this.adopter(sec, noeud, b); else this.resume(sec, b);
  };
  COutil.prototype.adopter = function (sec, noeud, b) {
    var self = this, e = this.etat(), at = this.at;
    sec.appendChild(noeud);
    noeud.setAttribute('role', 'presentation'); noeud.classList.add('atl-outil-in');
    var h = noeud.querySelector('.ael-h');
    if (h) {
      noeud.removeAttribute('aria-labelledby'); sec.setAttribute('aria-labelledby', h.id);
      var tete = el('div', 'atl-outil-h'); h.parentNode.insertBefore(tete, h); tete.appendChild(h);
      /* « Garder à côté » : l'outil reste visible pendant que l'élève fait défiler les questions (grand écran) */
      var bD = btn('<span aria-hidden="true" class="atl-dock-ic"></span><span>Garder à côté des questions</span>', 'btn--ghost atl-dock', { 'aria-pressed': 'false' });
      bD.addEventListener('click', function () { at.ancrer(self); });
      tete.appendChild(bD); this.bDock = bD;
    }
    /* Python : éditeur coloré (numéros de ligne, Tab, Ctrl + Entrée) et sauvegarde du code et de la console */
    var ta = noeud.querySelector('[data-py-code]'), out = noeud.querySelector('[data-py-out]');
    if (ta) {
      var depart = ta.value;
      this.ed = new Editeur({ ta: ta, lang: 'python', lignes: Math.max(6, +ta.getAttribute('rows') || 8), valeur: e.code != null ? e.code : null,
        surChangement: function (v) { var x = self.etat(); if (v === depart) delete x.code; else x.code = v; at.sauverPlusTard(); },
        surExecuter: function () { var r = noeud.querySelector('[data-py-act="run"]'); if (r) r.click(); } });
      var aide = el('p', 'atl-ed-aide', 'Tab' + NB + ': indentation · Échap puis Tab' + NB + ': sortir de l\'éditeur · Ctrl' + NB + '+' + NB + 'Entrée' + NB + ': exécuter');
      this.ed.racine.parentNode.insertBefore(aide, this.ed.racine.nextSibling);
    }
    var pi = noeud.querySelector('[data-pi-code]');
    if (pi) {
      if (e.code != null) { pi.value = e.code; pi.dispatchEvent(new Event('pi-restaure')); }
      var dep2 = pi.defaultValue;
      pi.addEventListener('input', function () { var x = self.etat(); if (pi.value === dep2) delete x.code; else x.code = pi.value; at.sauverPlusTard(); });
    }
    /* Pi : un outil peut joindre un petit état complémentaire au travail (dessin du lutin, au format PNG) */
    noeud.addEventListener('pi-outil-etat', function (ev) {
      var d = ev.detail || {}, x = self.etat();
      if (typeof d.dessin === 'string' && /^data:image\/png;base64,[A-Za-z0-9+\/=]+$/.test(d.dessin) && d.dessin.length < 400000) x.dessin = d.dessin; else if (d.dessin === null) delete x.dessin;
      at.sauverPlusTard();
    });
    if (out) {
      if (e.sortie) {
        var s0 = el('span', 'py-info'); s0.textContent = '(console de ta séance précédente : Python a redémarré, relance tes instructions si besoin)\n';
        var s1 = el('span'); s1.textContent = e.sortie + (/\n$/.test(e.sortie) ? '' : '\n');
        out.appendChild(s0); out.appendChild(s1);
      }
      noeud.addEventListener('sigma-py', function () {
        setTimeout(function () { var t = out.textContent; self.etat().sortie = t.length > 8000 ? '…\n' + t.slice(-8000) : t; at.sauverPlusTard(); }, 120);
      });
    }
    /* GeoGebra (figure ou tableur) : la construction de l'élève est gardée au format GeoGebra (base 64) */
    noeud.addEventListener('sigma-ggb-pret', function (ev) {
      var api = ev.detail && ev.detail.api; if (!api) return;
      self.api = api;
      var garder = debounce(function () { try { var x = api.getBase64(); if (typeof x === 'string' && x) { self.etat().ggb = x; at.sauverPlusTard(); } } catch (z) {} }, 1500);
      function ecouter() { try { api.registerAddListener(garder); api.registerRemoveListener(garder); api.registerUpdateListener(garder); } catch (z) {} }
      var g = self.etat().ggb;
      if (g && !ev.detail.reset) {
        try { api.setBase64(g, function () { ecouter(); }); } catch (z) { ecouter(); }
        var st = noeud.querySelector('[data-ggb-state]'); if (st) { st.textContent = 'GeoGebra est prêt' + NB + ': ta construction enregistrée est rétablie.'; st.className = 'ggb-state ggb-state--ok'; }
      } else { ecouter(); if (ev.detail.reset) garder(); }
    });
  };
  /* lecture (professeur) ou outil absent de la page : ce que l'élève a rendu */
  COutil.prototype.resume = function (sec, b) {
    var e = this.etat(), id = this.at.pre + this.id;
    var h = el('h2', 'atl-cell-t', '<span class="atl-cell-ico" aria-hidden="true">' + (OUTIL_ICO[b.type] || '◇') + '</span><span>' + esc(nomOutil(b)) + '</span>');
    h.id = id + '-t'; sec.appendChild(h); sec.setAttribute('aria-labelledby', h.id);
    var code = e.code != null ? e.code : (b.code || '');
    if (b.type === 'python' || b.type === 'pyimage') {
      if (code) {
        sec.appendChild(el('p', 'atl-lbl', 'Programme' + (e.code != null ? ' de l\'élève' : ' (code de départ, non modifié)')));
        var ed = new Editeur({ lang: 'python', valeur: code, etiquette: 'Programme Python', lecture: true, lignes: Math.min(18, code.split('\n').length + 1) });
        sec.appendChild(ed.racine);
      }
      sec.appendChild(el('p', 'atl-lbl', 'Console'));
      var pre = el('pre', 'atl-console'); pre.textContent = e.sortie || '(rien d\'affiché)'; pre.tabIndex = 0; sec.appendChild(pre);
    } else if (b.type === 'geogebra') {
      if (e.ggb) {
        sec.appendChild(el('p', 'atl-note', 'La construction de l\'élève est jointe au travail (format GeoGebra).'));
        var host = el('div', 'atl-ggb-lu'); host.id = id + '-ggb';
        var bV = btn('Afficher la construction de l\'élève', 'btn--gold');
        bV.addEventListener('click', function () { bV.disabled = true; bV.textContent = 'Chargement de GeoGebra…'; afficherGgb(host, b, e.ggb, function (ok) { bV.remove(); if (!ok) host.textContent = 'GeoGebra n\'a pas pu se charger (connexion ?).'; }); });
        var w = el('div', 'atl-btns'); w.appendChild(bV); sec.appendChild(w); sec.appendChild(host);
      } else sec.appendChild(el('p', 'atl-note', 'Construction GeoGebra non modifiée (figure de départ).'));
    } else if (b.type === 'lutin') {
      sec.appendChild(el('p', 'atl-lbl', 'Programme' + (e.code != null ? ' de l\'élève' : ' (programme de départ, non modifié)')));
      var pl = el('pre', 'atl-console'); pl.textContent = code || '(vide)'; pl.tabIndex = 0; sec.appendChild(pl);
      if (e.dessin) { var im = el('img', 'pi-lu-dessin'); attr(im, { src: e.dessin, alt: 'Dessin obtenu par le programme de l\'élève', width: 480, height: 360 }); sec.appendChild(im); }
    } else if (b.type === 'calculatrice') {
      var hc = el('div', 'pi-lu-tableur');
      hc.innerHTML = window.PiCalculatrice ? window.PiCalculatrice.historiqueHTML(e.code || '') : '';
      sec.appendChild(el('p', 'atl-lbl', 'Calculs de l\'élève')); sec.appendChild(hc);
    } else if (b.type === 'tableur') {
      var tb = el('div', 'pi-lu-tableur');
      if (window.PiTableur) tb.innerHTML = window.PiTableur.tableauHTML(e.code != null ? e.code : '', b); else tb.textContent = e.code || '(feuille non modifiée)';
      sec.appendChild(tb);
    } else if (b.type === 'scratch') {
      sec.appendChild(el('p', 'atl-note', 'Projet Scratch ouvert sur le site de Scratch : rien n\'est joint au travail.'));
    } else sec.appendChild(el('p', 'atl-note', 'Outil interactif de la page : son état n\'est pas joint au travail.'));
  };
  /* « Ouvrir un travail enregistré » : code, console et construction GeoGebra du travail rouvert */
  COutil.prototype.charger = function () {
    var e = this.etat(), s = this.sec;
    if (this.ed) { this.ed.ta.value = e.code != null ? e.code : this.ed.ta.defaultValue; this.ed.maj(); }
    var pi = s.querySelector('[data-pi-code]'); if (pi) { pi.value = e.code != null ? e.code : pi.defaultValue; pi.dispatchEvent(new Event('pi-restaure')); }
    var out = s.querySelector('[data-py-out]');
    if (out) { out.textContent = ''; if (e.sortie) { var s0 = el('span', 'py-info'); s0.textContent = '(console du travail rouvert)\n'; out.appendChild(s0); out.appendChild(doc.createTextNode(e.sortie)); } }
    if (this.api) { try { if (e.ggb) this.api.setBase64(e.ggb); else { var r = s.querySelector('[data-ggb-act="reset"]'); if (r) r.click(); } } catch (z) {} }
  };
  COutil.prototype.reinitialiser = function () {
    var e = this.etat(); delete e.code; delete e.sortie; delete e.ggb; delete e.dessin;
    var pc = this.sec && this.sec.querySelector('[data-pi-code]'); if (pc) { pc.value = pc.defaultValue; pc.dispatchEvent(new Event('pi-restaure')); }
    if (this.ed) { var r = this.sec.querySelector('[data-py-act="reset"]'); if (r) r.click(); }
    var g = this.sec.querySelector('[data-ggb-act="reset"]'); if (g) g.click();
  };
  function afficherGgb(host, b, b64, fin) {
    function go() {
      try {
        /* useBrowserForJS + disableJavaScript : aucun script contenu dans la construction rendue ne s'exécute */
        var p = { appName: b.app || 'classic', width: Math.max(300, host.clientWidth || 600), height: 520, language: 'fr', country: 'FR', ggbBase64: b64,
          useBrowserForJS: true, disableJavaScript: true,
          showToolBar: false, showAlgebraInput: true, showMenuBar: false, enableRightClick: false, showResetIcon: false, preventFocus: true,
          appletOnLoad: function () { fin(true); } };
        if (b.perspective) p.perspective = b.perspective;
        new window.GGBApplet(p, true).inject(host.id);
      } catch (z) { fin(false); }
    }
    if (window.GGBApplet) return go();
    var s = el('script'); s.src = window.SIGMA_GGB_DEPLOY || 'https://www.geogebra.org/apps/deployggb.js'; s.onload = go; s.onerror = function () { fin(false); }; doc.head.appendChild(s);
  }

  var TYPES = { texte: CTexte, code: CCode, donnees: CDonnees, question: CQuestion, reponse: CReponse, etape: CEtape, outil: COutil };

  /* ═══ Atelier ══════════════════════════════════════════════════════ */
  var nAt = 0;
  function Atelier(racine, def, o) {
    o = o || {}; nAt++;
    this.racine = racine; this.def = def; this.lecture = !!o.lecture; this.url = o.url || (location.pathname);
    this.pre = 'atl' + nAt + '-'; this.envoi = o.envoi || '';
    this.carnet = def.mode === 'carnet'; this.outils = o.outils || null; this.entete = o.entete || null;
    this.cle = PREF + def.id;
    this.etat = o.travail ? JSON.parse(JSON.stringify(o.travail)) : (this.lecture ? null : lireJSON(this.cle));
    if (!this.etat || this.etat.atelier !== def.id) this.etat = this.vierge();
    if (!this.etat.cellules) this.etat.cellules = {};
    this.cellules = [];
    this.monter();
  }
  Atelier.prototype.vierge = function () { return { format: 'sigma-atelier-travail', v: 1, atelier: this.def.id, version: this.def.version || 1, titre: this.def.titre, cellules: {} }; };
  Atelier.prototype.monter = function () {
    var self = this, R = this.racine, d = this.def;
    R.innerHTML = ''; R.classList.add('atl'); if (this.lecture) R.classList.add('atl--lecture'); if (this.carnet) R.classList.add('atl--carnet');
    /* barre d'outils */
    var bar = el('div', 'atl-barre'); attr(bar, { role: 'toolbar', 'aria-label': 'Outils de l\'atelier' });
    this.bilan = el('p', 'atl-bilan'); attr(this.bilan, { 'aria-live': 'polite' }); bar.appendChild(this.bilan);
    this.prog = el('span', 'atl-prog', '<span></span>'); attr(this.prog, { 'aria-hidden': 'true' }); bar.appendChild(this.prog);
    if (!this.lecture) {
      this.etatSauv = el('p', 'atl-sauv'); attr(this.etatSauv, { role: 'status' }); bar.appendChild(this.etatSauv);
      var bT = btn('<span aria-hidden="true">⬇</span> Télécharger mon travail'); bT.addEventListener('click', function () { self.telechargerTravail(); }); bar.appendChild(bT);
      var lab = el('label', 'btn btn--ghost btn--sm atl-fich'); lab.innerHTML = '<span aria-hidden="true">📂</span> Ouvrir un travail enregistré';
      var inp = el('input'); attr(inp, { type: 'file', accept: '.html,.htm,.json', class: 'sr-only', 'data-atl-ouvrir': '' }); lab.appendChild(inp);
      inp.addEventListener('change', function () { var f = inp.files && inp.files[0]; if (f) self.ouvrirFichier(f); inp.value = ''; });
      bar.appendChild(lab);
      var bApp = btn('', 'btn--ghost atl-app'); bApp.addEventListener('click', function () { self.demanderAppareil(true); }); bar.appendChild(bApp); this.bApp = bApp;
      var bR = btn('<span aria-hidden="true">↺</span> Tout réinitialiser'); confirmer(bR, 'Confirmer : effacer tout mon travail ?', function () { self.toutReinitialiser(); }); bar.appendChild(bR);
      if (this.carnet) {
        /* carnet : les réglages moins fréquents passent dans un menu « Plus d'options » (barre sur une ligne, même sur téléphone) */
        var plus = el('details', 'atl-plus'), sm = el('summary', 'btn btn--ghost btn--sm', '<span>Plus d\'options</span><span class="atl-plus-ic" aria-hidden="true"></span>'), menu = el('div', 'atl-plus-m');
        [lab, bApp, bR].forEach(function (x) { menu.appendChild(x); });
        plus.appendChild(sm); plus.appendChild(menu); bar.appendChild(plus);
        doc.addEventListener('click', function (ev) { if (plus.open && ev.target.isConnected && !plus.contains(ev.target)) plus.open = false; });
        plus.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && plus.open) { plus.open = false; sm.focus(); } });
        /* Pi : le menu reste dans l'écran quand la barre passe à la ligne (téléphone en paysage) */
        plus.addEventListener('toggle', function () { menu.style.left = menu.style.right = ''; if (plus.open && menu.getBoundingClientRect().left < 8) { menu.style.left = '0'; menu.style.right = 'auto'; } });
        /* un travail choisi ou le choix de l'appareil ouvert : le menu se referme */
        inp.addEventListener('change', function () { plus.open = false; });
        bApp.addEventListener('click', function () { plus.open = false; });
      }
    }
    R.appendChild(bar); this.barre = bar;
    this.zoneAppareil = el('div', 'atl-appareil'); R.appendChild(this.zoneAppareil);
    this.msg = el('p', 'atl-msg'); attr(this.msg, { role: 'status', hidden: true }); R.appendChild(this.msg);
    /* en-tête de l'activité */
    var head = el('header', 'atl-tete');
    if (this.carnet) {
      /* fiche d'identité de l'activité : chaque champ n'apparaît que s'il est renseigné */
      var dl = el('dl', 'atl-fiche');
      /* classe, chapitre et outils sont déjà dans le titre de la page : seule la durée (si elle est renseignée) s'ajoute ici ;
         en lecture (vue du professeur), la fiche complète reste utile */
      (this.lecture ? [['Classe', d.classe], ['Chapitre', d.theme], ['Durée', d.duree], ['Outils', d.outils]] : [['Durée', d.duree]]).forEach(function (x) {
        if (!x[1]) return; var w = el('div'); w.appendChild(el('dt', null, esc(x[0]))); w.appendChild(el('dd', null, esc(x[1]))); dl.appendChild(w);
      });
      head.classList.add('atl-tete--carnet'); if (dl.children.length) head.appendChild(dl);
      if (this.entete) head.appendChild(this.entete);
    } else head.innerHTML = '<p class="atl-sur">' + esc([d.classe, d.theme, d.duree].filter(Boolean).join(' · ')) + '</p>' + (d.programme ? '<p class="atl-prog-off"><b>Programme :</b> ' + d.programme + '</p>' : '');
    R.appendChild(head);
    /* cellules */
    var doc0 = el('div', 'atl-carnet'); this.doc0 = doc0;
    (d.cellules || []).forEach(function (c, i) {
      var T = TYPES[c.type]; if (!T) return;
      var cel = new T(self, c, i + 1), sec = el('section', 'atl-cell'); sec.id = self.pre + cel.id; sec.dataset.cellule = cel.id; sec.dataset.type = c.type;
      cel.monter(sec); doc0.appendChild(sec); self.cellules.push(cel);
      if (self.carnet && c.type === 'texte') { sec.insertBefore(pastille('', 'atl-disc--point'), sec.firstChild); if (c.role === 'note' || c.role === 'partie') sec.classList.add('atl-texte--' + c.role); }
    });
    R.appendChild(doc0);
    if (d.source) R.appendChild(el('p', 'atl-src', d.source));
    if (!this.lecture) this.monterRendre();
    if (this.carnet && !this.lecture) { var rd = R.querySelector('.atl-rendre'); if (rd) { rd.insertBefore(pastille('✉', 'atl-disc--rendre'), rd.firstChild); doc0.appendChild(rd); } }
    this.majBilan(); this.majAppareil(); this.katex();
    if (!this.lecture && !mode()) this.demanderAppareil(false);
    if (!this.lecture && this.etat.maj) { var dm = new Date(this.etat.maj); this.direSauv(isNaN(dm) ? 'Travail repris.' : 'Travail repris (enregistré le ' + dm.toLocaleDateString('fr-FR', { day: 'numeric', month: 'numeric' }) + ' à ' + dm.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }).replace(':', '\u202fh\u202f') + ').'); }
    window.addEventListener('sigma-appareil', function () { self.majAppareil(); });
    if (this.cellules.some(function (c) { return c.def.langage === 'python'; }) && !Py.demarre && !this.lecture) setTimeout(function () { if (!Py.demarre) Py.boot(); }, 600);
  };
  Atelier.prototype.katex = function () {
    var R = this.racine;
    if (!/\$[^$]+\$|\\\(/.test(R.textContent)) return;
    function rendre() { if (window.renderMathInElement) try { window.renderMathInElement(R, { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }, { left: '\\(', right: '\\)', display: false }], ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code', 'option'], macros: { '\\vv': '\\overrightarrow{#1}' }, throwOnError: false }); } catch (e) {} }
    if (window.renderMathInElement) return rendre();
    if (!doc.querySelector('link[href*="katex.min.css"]')) { var l = el('link'); l.rel = 'stylesheet'; l.href = '/assets/lib/katex/katex.min.css'; doc.head.appendChild(l); }
    function s(src, cb) { var x = el('script'); x.src = src; x.onload = cb; doc.head.appendChild(x); }
    if (window.katex) s('/assets/lib/katex/contrib/auto-render.min.js', rendre); else s('/assets/lib/katex/katex.min.js', function () { s('/assets/lib/katex/contrib/auto-render.min.js', rendre); });
  };
  Atelier.prototype.totaux = function () {
    var t = 0, r = 0, rep = 0, repT = 0;
    this.cellules.forEach(function (c) { t += c.total(); r += c.reussies(); if (c instanceof CReponse || c instanceof CEtape) { repT++; if ((c.etat().texte || '').trim()) rep++; } });
    return { total: t, reussies: r, redigees: rep, aRediger: repT };
  };
  Atelier.prototype.toutFini = function () { var b = this.totaux(); return b.total > 0 && b.reussies === b.total; };
  /* carnet : « étapes terminées » (marquées par l'élève) et réponses rédigées */
  Atelier.prototype.majBilanCarnet = function (b) {
    var fin = b.total && b.reussies === b.total;
    var h = '<b>' + b.reussies + '</b> étape' + (b.reussies > 1 ? 's' : '') + ' terminée' + (b.reussies > 1 ? 's' : '') + ' sur ' + b.total +
      '<span class="atl-bilan-2">' + b.redigees + ' réponse' + (b.redigees > 1 ? 's' : '') + ' rédigée' + (b.redigees > 1 ? 's' : '') + '</span>' +
      (fin && !this.lecture ? '<a class="atl-bilan-fin" href="#' + this.pre + 'rendre-t">Tout est terminé' + NB + ': rends ton travail</a>' : '');
    /* zone aria-live : réécrite seulement si le bilan change (pas d'annonce à chaque frappe) */
    if (this.bilanH !== h) { this.bilanH = h; this.bilan.innerHTML = h; }
    this.prog.firstChild.style.width = (b.total ? Math.round(100 * b.reussies / b.total) : 0) + '%';
    this.racine.classList.toggle('is-fini', !!fin);
    this.doc0.style.setProperty('--avance', b.total ? (b.reussies / b.total) : 0);
    this.etat.bilan = b;
  };
  /* « Garder à côté » : un seul outil ancré à la fois, sur grand écran */
  Atelier.prototype.ancrer = function (cel) {
    var actif = this.ancre === cel ? null : cel, n = this.cellules.length;
    this.cellules.forEach(function (c) { if (c.bDock) { c.bDock.setAttribute('aria-pressed', c === actif ? 'true' : 'false'); c.sec.classList.toggle('is-ancre', c === actif); } });
    this.ancre = actif; this.racine.classList.toggle('is-ancre', !!actif);
    /* l'outil ancré occupe la seconde colonne sur toute la hauteur du carnet (les autres cellules + « Rendre ») */
    this.cellules.forEach(function (c) { if (c.sec) c.sec.style.gridRow = c === actif ? '1 / span ' + n : ''; });
    try { window.dispatchEvent(new Event('resize')); } catch (e) {}
    annoncer(actif ? 'L\'outil reste affiché à côté des questions.' : 'L\'outil a repris sa place dans le carnet.');
    if (!actif) cel.sec.scrollIntoView({ block: 'start' });
  };
  Atelier.prototype.majBilan = function () {
    var b = this.totaux();
    if (this.carnet) return this.majBilanCarnet(b);
    this.bilan.innerHTML = '<b>' + b.reussies + NB + '/' + NB + b.total + '</b> étape' + (b.total > 1 ? 's' : '') + ' réussie' + (b.total > 1 ? 's' : '') + (b.aRediger ? ' · ' + b.redigees + NB + '/' + NB + b.aRediger + ' réponse' + (b.aRediger > 1 ? 's' : '') + ' rédigée' + (b.aRediger > 1 ? 's' : '') : '');
    this.prog.firstChild.style.width = (b.total ? Math.round(100 * b.reussies / b.total) : 0) + '%';
    this.etat.bilan = b;
  };
  Atelier.prototype.direSauv = function (t) { if (this.etatSauv) { this.etatSauv.textContent = t; this.etatSauv.title = t; } };
  Atelier.prototype.sauver = function () {
    if (this.lecture) return;
    this.etat.maj = new Date().toISOString(); this.etat.version = this.def.version || 1;
    var ok = ecrireJSON(this.cle, this.etat), m = mode();
    /* Pi : message court, sur une ligne (le détail est dans l'infobulle et dans le bouton du choix d'appareil) */
    this.direSauv(ok ? 'Enregistré à ' + heure() + (m === 'perso' ? ' sur cet appareil' : ', pour cette session') + '.' : 'Enregistrement impossible sur ce navigateur : télécharge ton travail.');
  };
  Atelier.prototype.sauverPlusTard = function (vite) {
    var self = this; clearTimeout(this.tSauv);
    if (vite) this.sauver(); else this.tSauv = setTimeout(function () { self.sauver(); }, 600);
    this.majBilan();
  };
  Atelier.prototype.majAppareil = function () {
    if (!this.bApp) return;
    var m = mode();
    this.bApp.innerHTML = '<span aria-hidden="true">' + (m === 'perso' ? '📱' : '🖥') + '</span> ' + (m === 'perso' ? 'Mon appareil' : m === 'lycee' ? 'Ordinateur du collège' : 'Choisir l\'appareil');
    this.bApp.setAttribute('aria-label', 'Appareil : ' + (m === 'perso' ? 'mon téléphone ou ordinateur personnel (travail conservé)' : m === 'lycee' ? 'ordinateur du collège (travail effacé à la fermeture du navigateur)' : 'pas encore choisi') + '. Changer');
  };
  Atelier.prototype.demanderAppareil = function (focus) {
    var self = this, z = this.zoneAppareil, m = mode();
    z.innerHTML = '';
    var b = el('div', 'atl-app-choix'); attr(b, { role: 'group', 'aria-labelledby': this.pre + 'app-t' });
    b.innerHTML = '<p id="' + this.pre + 'app-t"><b>Sur quel appareil travailles-tu' + NB + '?</b> Aucun compte, rien n\'est envoyé : ton travail reste dans ce navigateur.</p>';
    var b1 = btn('<span aria-hidden="true">📱</span> Mon téléphone ou mon ordinateur <small>travail conservé</small>', m === 'perso' ? 'btn--gold' : 'btn--ghost', { 'aria-pressed': m === 'perso' ? 'true' : 'false' });
    var b2 = btn('<span aria-hidden="true">🖥</span> Ordinateur du collège <small>effacé à la fermeture du navigateur</small>', m === 'lycee' ? 'btn--gold' : 'btn--ghost', { 'aria-pressed': m === 'lycee' ? 'true' : 'false' });
    b1.addEventListener('click', function () { choisirMode('perso'); self.sauver(); z.innerHTML = ''; self.majAppareil(); self.direSauv('C\'est noté : ton travail est conservé sur cet appareil.'); self.bApp.focus(); });
    b2.addEventListener('click', function () { choisirMode('lycee'); self.sauver(); z.innerHTML = ''; self.majAppareil(); self.direSauv('Ordinateur du collège : ton travail s\'effacera à la fermeture du navigateur. Pense à le télécharger ou à le rendre.'); self.bApp.focus(); });
    var w = el('div', 'atl-btns'); w.appendChild(b1); w.appendChild(b2);
    if (m === 'lycee') { var b3 = btn('Changer d\'élève (effacer le travail de cette session)'); confirmer(b3, 'Confirmer : effacer le travail de la session ?', function () { cles(SS).forEach(function (k) { effacerBrut(SS, k); }); location.reload(); }); w.appendChild(b3); }
    b.appendChild(w); z.appendChild(b);
    if (focus) b1.focus();
  };
  Atelier.prototype.toutReinitialiser = function () {
    this.etat = this.vierge(); effacerBrut(stock(), this.cle);
    this.cellules.forEach(function (c) { if (c.reinitialiser) c.reinitialiser(); });
    this.cellules.forEach(function (c) { if (c instanceof CCode) { c.etat().verifs = {}; c.charger(); } });
    this.majBilan(); this.direSauv('Travail effacé : tout est revenu au départ.'); annoncer('Travail effacé.');
  };
  Atelier.prototype.message = function (t, cls) { this.msg.hidden = false; this.msg.className = 'atl-msg' + (cls ? ' atl-msg--' + cls : ''); this.msg.innerHTML = t; };
  Atelier.prototype.charger = function (travail) {
    this.etat = JSON.parse(JSON.stringify(travail)); if (!this.etat.cellules) this.etat.cellules = {};
    this.cellules.forEach(function (c) { if (c.charger) c.charger(); });
    this.majBilan(); this.sauver();
  };
  Atelier.prototype.ouvrirFichier = function (f) {
    var self = this, r = new FileReader();
    r.onload = function () {
      var tr = lireFichier(String(r.result));
      if (!tr) return self.message('Ce fichier n\'est pas un travail d\'un carnet π Pi.', 'info');
      if (tr.atelier !== self.def.id) return self.message('Ce fichier correspond à un autre carnet (« ' + esc(tr.titre || tr.atelier) + ' »)' + (/^\/atelier\/[a-z0-9-]+\/$/.test(tr.url || '') ? ' : <a href="' + esc(tr.url) + '">ouvre-le depuis sa page</a>' : '') + '.', 'info');
      self.charger(tr);
      if (tr.eleve) self.remplirIdent(tr.eleve);
      self.message('Travail rouvert : enregistré le ' + dateFr(tr.maj || tr.horodatage) + '. Tu peux continuer.', 'ok');
    };
    r.readAsText(f);
  };

  /* ── Fichier « mon travail » (.html autonome, lisible, rouvrable) ── */
  Atelier.prototype.travail = function (eleve) {
    var t = JSON.parse(JSON.stringify(this.etat));
    t.format = 'sigma-atelier-travail'; t.v = 1; t.atelier = this.def.id; t.version = this.def.version || 1; t.titre = this.def.titre; t.url = this.url;
    t.horodatage = new Date().toISOString(); t.bilan = this.totaux();
    /* un fichier CSV ouvert depuis l'appareil reste sur l'appareil (« lu sans envoi ») : ni son contenu ni son nom ne sont joints */
    Object.keys(t.cellules || {}).forEach(function (k) { var c = t.cellules[k]; if (c && c.csvAppareil) { delete c.csvAppareil; c.csvAppareilOuvert = true; } });
    if (eleve) t.eleve = eleve;
    return t;
  };
  Atelier.prototype.fichierHTML = function (t) { return documentTravail(this.def, t); };
  Atelier.prototype.telechargerTravail = function () {
    var id = this.ident(), t = this.travail(id.nom || id.prenom ? id : null);
    var nom = (this.def.id + (id.nom ? '-' + id.nom + (id.prenom ? '-' + id.prenom : '') : '') + '-' + t.horodatage.slice(0, 10)).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9-]+/g, '-').toLowerCase();
    telecharger(nom + '.html', this.fichierHTML(t), 'text/html');
    annoncer('Ton travail est téléchargé : dépose ce fichier sur l\'ENT ou sur Pronote si le professeur le demande.');
  };

  /* ── Rendre mon travail ── */
  var NOM_RE = /^[A-Za-zÀ-ÖØ-öø-ÿ' -]+$/;
  Atelier.prototype.monterRendre = function () {
    var self = this, s = el('section', 'atl-cell atl-rendre'), p = this.pre;
    attr(s, { 'aria-labelledby': p + 'rendre-t' });
    s.innerHTML = '<div class="atl-cell-h"><h2 class="atl-cell-t" id="' + p + 'rendre-t"><span class="atl-cell-ico" aria-hidden="true">✉</span><span>Rendre mon travail</span></h2></div>' +
      '<p class="atl-info"><b>Information.</b> En touchant « Envoyer au professeur », tu transmets ton nom, ton prénom, ta classe et ton travail (code, réponses, résultats des vérifications, date et heure d\'envoi) <b>au seul professeur</b>, dans son espace Google personnel. Rien n\'est envoyé sans ce clic, et rien n\'est transmis à une autre personne ni à un autre site.</p>' +
      '<form class="atl-ident" autocomplete="off" novalidate>' +
      '<label>Nom <input name="nom" type="text" maxlength="40" autocomplete="family-name" required></label>' +
      '<label>Prénom <input name="prenom" type="text" maxlength="40" autocomplete="given-name" required></label>' +
      '<label>Classe <input name="classe" type="text" maxlength="30" placeholder="ex. 3e B" required></label>' +
      '<div class="atl-btns"><button class="btn btn--gold btn--sm" type="submit" data-envoyer><span aria-hidden="true">✉</span> Envoyer au professeur</button>' +
      '<button class="btn btn--ghost btn--sm" type="button" data-telecharger><span aria-hidden="true">⬇</span> Télécharger mon travail</button></div>' +
      '</form><p class="atl-envoi" data-envoi-etat role="status"></p>' +
      '<p class="atl-note">Solution toujours possible : « Télécharger mon travail » crée un fichier .html lisible sur tout appareil, à déposer sur l\'ENT ou sur Pronote ; ce fichier se rouvre ici avec « Ouvrir un travail enregistré ».</p>';
    this.racine.appendChild(s);
    var f = s.querySelector('form'), etat = s.querySelector('[data-envoi-etat]');
    this.formIdent = f; this.etatEnvoi = etat;
    var id = lireJSON(CLE_IDENT) || {}; this.remplirIdent(id);
    f.addEventListener('input', function () { ecrireJSON(CLE_IDENT, self.ident()); });
    s.querySelector('[data-telecharger]').addEventListener('click', function () { self.telechargerTravail(); });
    if (!this.envoi) {
      var b = s.querySelector('[data-envoyer]'); b.disabled = true; b.setAttribute('aria-describedby', p + 'envoi-off');
      etat.id = p + 'envoi-off';
      etat.innerHTML = '<b>L\'envoi au professeur n\'est pas encore activé sur le site.</b> Télécharge ton travail et dépose le fichier sur l\'ENT ou sur Pronote.';
    }
    f.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter' || !ev.target || ev.target.tagName !== 'INPUT') return;
      ev.preventDefault();
      var ch = Array.prototype.slice.call(f.querySelectorAll('input, button[data-envoyer]')), i = ch.indexOf(ev.target), s2 = ch[i + 1];
      if (s2 && !s2.disabled) s2.focus();
    });
    f.addEventListener('submit', function (ev) { ev.preventDefault(); self.rendre(); });
  };
  Atelier.prototype.ident = function () {
    var f = this.formIdent; if (!f) return {};
    var p = function (s) { return String(s || '').replace(/[’`ʼ]/g, "'").replace(/\s+/g, ' ').trim(); };
    return { nom: p(f.nom.value), prenom: p(f.prenom.value), classe: p(f.classe.value) };
  };
  Atelier.prototype.remplirIdent = function (id) { var f = this.formIdent; if (!f || !id) return; ['nom', 'prenom', 'classe'].forEach(function (k) { if (id[k]) f[k].value = id[k]; }); };
  Atelier.prototype.rendre = function () {
    var self = this, id = this.ident(), etat = this.etatEnvoi, f = this.formIdent;
    if (!this.envoi) return;
    var faux = null;
    if (!id.nom || id.nom.length > 40 || !NOM_RE.test(id.nom)) faux = f.nom;
    else if (!id.prenom || id.prenom.length > 40 || !NOM_RE.test(id.prenom)) faux = f.prenom;
    else if (!id.classe || id.classe.length > 30) faux = f.classe;
    if (faux) { etat.textContent = 'Complète ton nom, ton prénom et ta classe (lettres, espaces, apostrophes et traits d\'union pour le nom et le prénom).'; faux.focus(); return; }
    var t = this.travail(id), b = f.querySelector('[data-envoyer]');
    var charge = { action: 'atelier-rendre', atelier: this.def.id, version: this.def.version || 1, titre: this.def.titre, url: location.origin + this.url,
      nom: id.nom, prenom: id.prenom, classe: id.classe, idRendu: uid(), horodatage: t.horodatage, bilan: t.bilan,
      detail: this.detail(), travail: t, fichier: this.fichierHTML(t) };
    b.disabled = true; etat.textContent = 'Envoi en cours…';
    var ctrl = typeof AbortController === 'function' ? new AbortController() : null, to = setTimeout(function () { if (ctrl) ctrl.abort(); }, 45000);
    fetch(this.envoi, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(charge), redirect: 'follow', credentials: 'omit', signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { clearTimeout(to); if (!r.ok) throw { reseau: true }; return r.json(); })
      .then(function (r) {
        b.disabled = false;
        if (r && r.ok) {
          self.etat.rendu = { le: t.horodatage, id: charge.idRendu }; self.sauver();
          etat.innerHTML = '<b>Travail transmis au professeur</b> le ' + esc(dateFr(t.horodatage)) + '. Garde aussi une copie avec « Télécharger mon travail ».';
          encourager(etat.parentNode, 'ok', b);
        } else etat.innerHTML = 'Le professeur n\'a pas pu recevoir ton travail (' + esc((r && r.message) || 'réponse inattendue') + '). Télécharge ton travail et dépose-le sur l\'ENT ou sur Pronote.';
      })
      .catch(function () { clearTimeout(to); b.disabled = false; etat.innerHTML = 'L\'envoi n\'a pas abouti (réseau indisponible ?). Rien n\'est perdu : réessaie plus tard, ou télécharge ton travail et dépose-le sur l\'ENT ou sur Pronote.'; });
  };
  /* résumé lisible des vérifications (pour la feuille du professeur) */
  Atelier.prototype.detail = function () {
    var out = [];
    this.cellules.forEach(function (c) {
      var e = c.etat();
      if (c.verifs && c.verifs.length) out.push((c.def.titre || c.id) + ' : ' + c.reussies() + '/' + c.total());
      else if (c instanceof CQuestion) out.push((c.def.titre || c.id) + ' : ' + (e.ok === true ? 'juste' : e.reponse ? 'à revoir' : 'sans réponse'));
      else if (c instanceof CReponse) out.push((c.def.titre || c.id) + ' : ' + ((e.texte || '').trim() ? 'rédigée' : 'vide'));
      else if (c instanceof CEtape) out.push((c.def.titre || c.id) + ' : ' + (e.fait ? 'terminée' : 'non terminée') + ', ' + ((e.texte || '').trim() ? 'réponse rédigée' : 'sans réponse'));
    });
    return out.join(' · ');
  };

  /* ── Document autonome du travail (aucun script, aucune ressource externe) ── */
  function documentTravail(def, t) {
    var C = t.cellules || {}, h = [], el2 = t.eleve || {};
    var b = t.bilan || {};
    h.push('<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:"><meta name="viewport" content="width=device-width, initial-scale=1">');
    h.push('<meta name="generator" content="Carnet π Pi"><title>' + esc((el2.prenom ? el2.prenom + ' ' + (el2.nom || '') + ' — ' : '') + def.titre) + '</title>');
    h.push('<style>body{font:16px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;max-width:900px;margin:0 auto;padding:18px;color:#111;background:#fff}h1{font-size:1.45rem;margin:.2em 0}h2{font-size:1.12rem;margin:1.6em 0 .4em;padding-top:.6em;border-top:2px solid #ccd}pre{background:#f4f6fb;border:1px solid #d5dbea;border-radius:8px;padding:10px;overflow:auto;font:13.5px/1.45 ui-monospace,Menlo,Consolas,monospace;white-space:pre}.f{font-weight:700;margin:.6em 0 .2em}.ok{color:#17652f}.ko{color:#7a4d00}.rep{white-space:pre-wrap;border-left:4px solid #3553d6;background:#f3f5fd;padding:8px 12px;border-radius:0 8px 8px 0}.meta{color:#46557c;font-size:.95rem}.ent{border:1px solid #ccd;border-radius:10px;padding:10px 14px;background:#fafbff}table{border-collapse:collapse;display:block;overflow-x:auto;max-width:100%}td,th{border:1px solid #ccd;padding:3px 8px}img{image-rendering:pixelated;border:1px solid #ccd;max-width:100%;height:auto}</style></head><body>');
    var car = def.mode === 'carnet';
    h.push('<p class="meta">π Pi · ' + (car ? 'Carnet d\'activité' : 'Atelier de code') + ' · fichier de travail de l\'élève</p><h1>' + esc(def.titre) + '</h1>');
    if (car) h.push('<p class="meta">' + esc([def.classe, def.theme, def.outils].filter(Boolean).join(' — ')) + '</p>');
    h.push('<div class="ent"><p><b>Élève :</b> ' + esc([el2.prenom, el2.nom].filter(Boolean).join(' ') || 'non renseigné') + (el2.classe ? ' · <b>Classe :</b> ' + esc(el2.classe) : '') + '<br><b>Fichier créé le :</b> ' + esc(dateFr(t.horodatage)) + '<br><b>' + (car ? 'Étapes terminées' : 'Étapes réussies (vérifications automatiques)') + ' :</b> ' + (+b.reussies || 0) + ' / ' + (+b.total || 0) + (+b.aRediger ? ' · <b>Réponses rédigées :</b> ' + (+b.redigees || 0) + ' / ' + (+b.aRediger) : '') + '</p>');
    h.push('<p class="meta">Pour reprendre ce travail : ouvrir ' + (car ? 'l\'activité' : 'l\'atelier') + (t.url ? ' (' + esc((/^\//.test(t.url) ? location.origin : '') + t.url) + ')' : '') + ' et toucher « Ouvrir un travail enregistré ».</p></div>');
    (def.cellules || []).forEach(function (c, i) {
      var id = c.id || ('c' + (i + 1)), e = C[id] || {};
      if (c.type === 'texte') { if (c.titre) h.push('<h2>' + esc(c.titre) + '</h2>'); h.push(c.html || ''); if (c.consignes) h.push('<ol>' + c.consignes.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol>'); return; }
      h.push('<h2>' + esc(c.titre || id) + '</h2>');
      if (c.intro) h.push(c.intro);
      if (c.consignes) h.push('<ol>' + c.consignes.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol>');
      if (c.type === 'code') {
        var f = e.fichiers || (c.langage === 'python' ? { 'programme.py': c.code || '' } : c.fichiers || {});
        Object.keys(f).forEach(function (k) { h.push('<p class="f">' + esc(k) + (e.fichiers ? '' : ' (code de départ, non modifié)') + '</p><pre>' + esc(f[k]) + '</pre>'); });
        if (c.langage === 'python' && e.sortie) h.push('<p class="f">Console (dernière exécution)</p><pre>' + esc(e.sortie) + '</pre>');
        if (c.langage === 'python' && e.image && c.image) h.push('<p class="f">Image obtenue</p>' + imageData(e.image, c.image));
      }
      if (c.type === 'donnees') {
        h.push('<p class="f">État de la table</p><ul><li>Tri : ' + (e.tri ? esc(e.tri.col + ' (' + (e.tri.ordre === 'asc' ? 'croissant' : 'décroissant') + ')') : 'aucun') + '</li><li>Filtres : ' + ((e.filtres || []).length ? e.filtres.map(function (x) { return esc(x.col + ' ' + (OPS[x.op] || x.op) + ' « ' + x.val + ' »'); }).join(' ; ') : 'aucun') + '</li><li>Calcul : ' + (e.calc && e.calc.op ? esc(CALC[e.calc.op] + (e.calc.op !== 'effectif' ? ' de ' + e.calc.col : '')) : 'aucun') + '</li>' + (e.csvAppareilOuvert ? '<li>Un fichier de l\'appareil était ouvert à la place du fichier de l\'activité (non joint au travail).</li>' : '') + '</ul>');
      }
      if (c.type === 'question') h.push('<p><b>Question :</b> ' + c.question + '</p><p class="rep">' + esc(e.reponse || '(sans réponse)') + '</p><p class="' + (e.ok ? 'ok' : 'ko') + '">' + (e.ok ? '✓ Réponse juste' : e.reponse ? '◇ Réponse à revoir' : '○ Non répondue') + (+e.essais > 0 ? ' (' + (+e.essais) + ' essai' + (+e.essais > 1 ? 's' : '') + ')' : '') + '</p>');
      if (c.type === 'reponse') h.push('<p><b>Question :</b> ' + c.question + '</p><div class="rep">' + esc(e.texte || '(sans réponse)') + '</div>');
      if (c.type === 'etape') h.push((c.html || '') + '<p class="f">Réponse de l\'élève</p><div class="rep">' + esc(e.texte || '(sans réponse)') + '</div><p class="' + (e.fait ? 'ok' : 'ko') + '">' + (e.fait ? '✓ Étape marquée comme terminée' : '○ Étape non marquée comme terminée') + '</p>');
      if (c.type === 'outil') {
        var bo = c.bloc || {};
        if (bo.type === 'python' || bo.type === 'pyimage') {
          if (e.code != null || bo.code) h.push('<p class="f">Programme' + (e.code != null ? '' : ' (code de départ, non modifié)') + '</p><pre>' + esc(e.code != null ? e.code : bo.code) + '</pre>');
          if (e.sortie) h.push('<p class="f">Console</p><pre>' + esc(e.sortie) + '</pre>');
        } else if (bo.type === 'lutin') {
          h.push('<p class="f">Programme' + (e.code != null ? '' : ' (programme de départ, non modifié)') + '</p><pre>' + esc(e.code != null ? e.code : (bo.code || '')) + '</pre>');
          if (e.dessin && /^data:image\/png;base64,[A-Za-z0-9+\/=]+$/.test(e.dessin)) h.push('<p class="f">Dessin obtenu</p><img alt="Dessin obtenu par le programme" width="480" height="360" src="' + e.dessin + '">');
        } else if (bo.type === 'calculatrice') {
          h.push('<p class="f">Calculs faits avec la calculatrice du carnet</p>' + (window.PiCalculatrice ? window.PiCalculatrice.historiqueHTML(e.code || '') : '<pre>' + esc(e.code || '') + '</pre>'));
        } else if (bo.type === 'tableur') {
          h.push('<p class="f">Feuille de calcul' + (e.code != null ? '' : ' (non modifiée)') + '</p>' + (window.PiTableur ? window.PiTableur.tableauHTML(e.code != null ? e.code : '', bo) : '<pre>' + esc(e.code || '') + '</pre>'));
        } else if (bo.type === 'geogebra') h.push('<p class="meta">' + (e.ggb ? 'Construction GeoGebra jointe à ce fichier : elle réapparaît quand on rouvre le travail dans l\'activité.' : 'Construction GeoGebra non modifiée.') + '</p>');
        else h.push('<p class="meta">Outil utilisé dans la page de l\'activité.</p>');
      }
      if (c.verifs && c.verifs.length) {
        var r = e.verifs || {};
        h.push('<p class="f">Étapes vérifiées</p><ul>' + c.verifs.map(function (v, j) { var x = r[v.id || ('v' + (j + 1))]; return '<li class="' + (x === true ? 'ok' : 'ko') + '">' + (x === true ? '✓ ' : x === false ? '◇ ' : '○ ') + v.etape + (x === true ? '' : x === false ? ' (à reprendre)' : ' (non vérifiée)') + '</li>'; }).join('') + '</ul>');
      }
    });
    h.push('<script type="application/json" id="sigma-atelier-travail">' + JSON.stringify(t).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029') + '</script>');
    h.push('</body></html>');
    return h.join('\n');
  }
  function imageData(hx, im) {
    try {
      var c = doc.createElement('canvas'); c.width = im.largeur; c.height = im.hauteur;
      var ctx = c.getContext('2d'), d = ctx.createImageData(im.largeur, im.hauteur);
      for (var i = 0; i < im.largeur * im.hauteur; i++) { d.data[i * 4] = parseInt(hx.substr(i * 6, 2), 16); d.data[i * 4 + 1] = parseInt(hx.substr(i * 6 + 2, 2), 16); d.data[i * 4 + 2] = parseInt(hx.substr(i * 6 + 4, 2), 16); d.data[i * 4 + 3] = 255; }
      ctx.putImageData(d, 0, 0);
      return '<img alt="Image produite par le programme" width="' + im.largeur * 16 + '" height="' + im.hauteur * 16 + '" src="' + c.toDataURL('image/png') + '">';
    } catch (e) { return ''; }
  }
  /* travail contenu dans un fichier .html (ou JSON brut collé depuis la feuille du professeur) */
  function lireFichier(txt) {
    txt = String(txt || '').trim();
    var j = null;
    if (txt.charAt(0) === '{') { try { j = JSON.parse(txt); } catch (e) {} }
    else {
      var m = /<script[^>]*id=["']sigma-atelier-travail["'][^>]*>([\s\S]*?)<\/script>/i.exec(txt);
      if (m) { try { j = JSON.parse(m[1]); } catch (e) {} }
    }
    return j && j.format === 'sigma-atelier-travail' && j.atelier ? j : null;
  }

  window.SigmaAtelier = {
    monter: function (r, d, o) { return new Atelier(r, d, o); },
    lireFichier: lireFichier, assembler: assembler, lireCSV: lireCSV, surligner: surligner, documentTravail: documentTravail
  };

  /* ── Démarrage automatique : <div data-atelier data-envoi="…"><script type="application/json">…</script></div> ── */
  function auto() {
    Array.prototype.forEach.call(doc.querySelectorAll('[data-atelier]'), function (r) {
      var s = r.querySelector('script[type="application/json"]'); if (!s) return;
      var d; try { d = JSON.parse(s.textContent); } catch (e) { return; }
      new Atelier(r, d, { envoi: (r.getAttribute('data-envoi') || '').trim(), url: location.pathname });
    });
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', auto); else auto();
})();
