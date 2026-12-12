/* assets/pi-nav.js — π Pi : menu, recherche et reprise du dernier chapitre.
   Menu (#pi-menu, _includes/pi-menu.html) : bouton [data-pi-menu] (aria-expanded), Échap ferme et rend le focus au bouton,
     piège de focus tant qu'il est ouvert, clic en dehors ferme ; une classe par groupe repliable (téléphone).
   Recherche (#pi-cherche, _layouts/pi.html) : raccourci « / » (hors champ de saisie), index /assets/data/recherche.json lu une seule
     fois sur le site lui-même (aucun service externe), tolérance aux accents, aux mots incomplets et à une faute de frappe ;
     résultats au clavier (↑ ↓, Entrée, Échap), nombre de résultats annoncé (role="status").
   Reprise : sur une page de chapitre, Pi note sur l'appareil le dernier chapitre ouvert (localStorage « pi-dernier » : adresse,
     code, titre, classe ; rien n'est envoyé) ; l'accueil le propose dans [data-pi-reprise]. */
(function () {
  'use strict';
  var d = document, body = d.body;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function focusables(el) {
    return [].filter.call(el.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'),
      function (x) { return x.offsetParent !== null || x === d.activeElement; });
  }
  function pieger(e, zone, extra) {
    if (e.key !== 'Tab') return;
    var f = focusables(zone); if (extra) f.unshift(extra);
    if (!f.length) return;
    var i = f.indexOf(d.activeElement), n = f.length;   // le focus tourne dans la zone (et son bouton d'ouverture)
    e.preventDefault();
    f[i === -1 ? (e.shiftKey ? n - 1 : 0) : (i + (e.shiftKey ? n - 1 : 1)) % n].focus();
  }

  /* ---------- Menu ---------- */
  var menu = d.getElementById('pi-menu'), bMenu = d.querySelector('[data-pi-menu]');
  function menuOuvert() { return menu && !menu.hidden; }
  function setMenu(ouvrir, rendre) {
    if (!menu || !bMenu) return;
    menu.hidden = !ouvrir;
    /* Le panneau ne dépasse jamais le bas de l'écran (en-tête sur une ou deux lignes selon la largeur). */
    if (ouvrir) menu.style.maxHeight = (window.innerHeight - menu.getBoundingClientRect().top) + 'px';
    bMenu.setAttribute('aria-expanded', ouvrir ? 'true' : 'false');
    bMenu.querySelector('.pi-sr').textContent = ouvrir ? 'Fermer le menu' : 'Menu';
    body.classList.toggle('pi-menu-ouvert', ouvrir);
    if (ouvrir) {
      var cur = menu.querySelector('.pi-menu__liste:not([hidden]) [aria-current="page"]') || focusables(menu)[0];
      if (cur) cur.focus({ preventScroll: true });
    } else if (rendre) bMenu.focus();
  }
  if (menu && bMenu) {
    bMenu.addEventListener('click', function (e) { e.stopPropagation(); setMenu(menu.hidden, true); });
    menu.addEventListener('click', function (e) {
      e.stopPropagation();
      if (e.target.closest('a')) setMenu(false);
    });
    d.addEventListener('click', function () { if (menuOuvert()) setMenu(false); });
    [].forEach.call(menu.querySelectorAll('.pi-menu__ouvrir'), function (b) {
      b.addEventListener('click', function () {
        var l = d.getElementById(b.getAttribute('aria-controls')), o = b.getAttribute('aria-expanded') !== 'true';
        b.setAttribute('aria-expanded', o ? 'true' : 'false'); l.hidden = !o;
      });
    });
    d.addEventListener('keydown', function (e) {
      if (!menuOuvert()) return;
      if (e.key === 'Escape') { e.preventDefault(); setMenu(false, true); return; }
      pieger(e, menu, bMenu);
    });
  }

  /* ---------- Recherche ---------- */
  var dlg = d.getElementById('pi-cherche'), champ = d.getElementById('pi-cherche-q'), liste = d.getElementById('pi-cherche-res'),
    statut = d.getElementById('pi-cherche-statut'), INDEX = null, chargement = null, avant = null;
  var POIDS = { Classe: 9, Chapitre: 8, 'Entraînement': 6, Quiz: 6, Jeu: 5, Carnet: 5, PDF: 4, Objectif: 4, 'Piège': 3, Page: 2, Outil: 2, 'Bientôt': 0.5 };
  var VIDES = { de: 1, du: 1, des: 1, d: 1, l: 1, le: 1, la: 1, les: 1, un: 1, une: 1, et: 1, a: 1, au: 1, aux: 1, en: 1, je: 1, sais: 1, sur: 1, pour: 1, par: 1, avec: 1, ou: 1, que: 1, qu: 1, est: 1 };
  function norm(s) {
    return String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
      .replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/[  ]/g, ' ').replace(/[’'`]/g, ' ');
  }
  function racine(w) { return w.length > 3 && /[sx]$/.test(w) ? w.slice(0, -1) : w; }
  function mots(s) { return norm(s).split(/[^a-z0-9]+/).filter(Boolean).map(racine); }
  function proche(a, b) {                              // une seule faute (substitution, ajout, oubli ou inversion)
    if (Math.abs(a.length - b.length) > 1) return false;
    var i = 0; while (i < a.length && a[i] === b[i]) i++;
    if (i === a.length && i === b.length) return true;
    return a.slice(i + 1) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || a.slice(i) === b.slice(i + 1) ||
      (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  }
  function charger() {
    if (INDEX) return Promise.resolve(INDEX);
    if (!chargement) chargement = fetch('/assets/data/recherche.json', { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (a) {
        INDEX = a.filter(function (e) { return e.t && e.u; }).map(function (e) {
          return { e: e, mt: mots(e.t), mc: mots((e.c || '') + ' ' + (e.x || '') + ' ' + e.k) };
        });
        return INDEX;
      }, function (err) { chargement = null; throw err; });
    return chargement;
  }
  function score(it, q) {
    var s = 0;
    for (var i = 0; i < q.length; i++) {
      var w = q[i], best = 0;
      for (var j = 0; j < it.mt.length; j++) {
        var m = it.mt[j];
        var v = m === w ? 10 : m.indexOf(w) === 0 ? 7 : (w.length >= 4 && proche(m, w)) ? 5 : (w.length >= 4 && m.indexOf(w) > 0) ? 3 : 0;
        if (v > best) best = v;
      }
      if (best < 7) for (j = 0; j < it.mc.length; j++) {
        m = it.mc[j];
        v = m === w ? 5 : m.indexOf(w) === 0 ? 4 : (w.length >= 4 && proche(m, w)) ? 2 : 0;
        if (v > best) best = v;
      }
      if (!best) return 0;
      s += best;
    }
    return s + (POIDS[it.e.k] || 1) * 0.6;
  }
  function surligner(t, q) {                          // met en <mark> les débuts de mots trouvés (texte d'origine, accents gardés)
    var src = norm(t);
    if (src.length !== t.length) return esc(t);
    var zones = [];
    q.forEach(function (w) {
      if (w.length < 2) return;
      var re = new RegExp('(^|[^a-z0-9])(' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[a-z0-9]*)', 'g'), m;
      while ((m = re.exec(src))) zones.push([m.index + m[1].length, m.index + m[0].length]);
    });
    zones.sort(function (x, y) { return x[0] - y[0]; });
    var out = '', k = 0;
    zones.forEach(function (z) { if (z[0] < k) return; out += esc(t.slice(k, z[0])) + '<mark>' + esc(t.slice(z[0], z[1])) + '</mark>'; k = z[1]; });
    return out + esc(t.slice(k));
  }
  function chercher() {
    var brut = champ.value.trim(), q = mots(brut).filter(function (w) { return !VIDES[w]; });
    if (!brut) { liste.innerHTML = ''; statut.textContent = ''; return; }
    if (!q.length) q = mots(brut);
    charger().then(function (idx) {
      if (champ.value.trim() !== brut) return;
      var r = [];
      idx.forEach(function (it) { var s = score(it, q); if (s) r.push({ it: it, s: s }); });
      r.sort(function (a, b) { return b.s - a.s; });
      var total = r.length; r = r.slice(0, 30);
      if (!total) {
        liste.innerHTML = '<li class="pi-cherche__vide">Aucun résultat pour « ' + esc(brut) + ' ». Essaie un mot plus court, ou ouvre <a href="/plan/">le plan du site</a>.</li>';
        statut.textContent = 'Aucun résultat.';
        return;
      }
      liste.innerHTML = r.map(function (x) {
        var e = x.it.e, ext = /^https?:/.test(e.u), pdf = /\.pdf($|#)/.test(e.u);
        return '<li><a class="pi-cherche__lien" href="' + esc(e.u) + '"' + (pdf || ext ? ' target="_blank" rel="noopener"' : '') + '>' +
          '<span class="pi-cherche__type pi-cherche__type--' + esc(norm(e.k)) + '">' + esc(e.k) + '</span>' +
          '<span class="pi-cherche__t">' + surligner(e.t, q) + (pdf || ext ? '<span class="pi-sr"> (nouvel onglet)</span>' : '') + '</span>' +
          (e.c ? '<span class="pi-cherche__c">' + esc(e.c) + '</span>' : '') + '</a></li>';
      }).join('');
      statut.textContent = total + ' résultat' + (total > 1 ? 's' : '') + (total > 30 ? ', les 30 meilleurs affichés.' : '.');
    }, function () {
      liste.innerHTML = '<li class="pi-cherche__vide">La recherche n’a pas pu se charger. Vérifie ta connexion, ou ouvre <a href="/plan/">le plan du site</a>.</li>';
      statut.textContent = 'Recherche indisponible.';
    });
  }
  function ouvrirRecherche() {
    if (!dlg) return;
    if (menuOuvert()) setMenu(false);
    avant = d.activeElement;
    dlg.hidden = false; body.classList.add('pi-cherche-ouverte');
    champ.focus(); champ.select();
    charger().catch(function () {});
  }
  function fermerRecherche() {
    if (!dlg || dlg.hidden) return;
    dlg.hidden = true; body.classList.remove('pi-cherche-ouverte');
    if (avant && avant !== body && avant.focus && d.contains(avant)) avant.focus();
    else if (d.activeElement && d.activeElement.blur) d.activeElement.blur(); // ouverte par « / » : le focus ne reste pas dans la fenêtre cachée
  }
  if (dlg && champ) {
    [].forEach.call(d.querySelectorAll('[data-pi-cherche-ouvrir]'), function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); ouvrirRecherche(); }); });
    dlg.querySelector('[data-pi-cherche-fermer]').addEventListener('click', fermerRecherche);
    dlg.addEventListener('click', function (e) { if (e.target === dlg) fermerRecherche(); });
    var t0; champ.addEventListener('input', function () { clearTimeout(t0); t0 = setTimeout(chercher, 90); });
    dlg.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); fermerRecherche(); return; }
      var liens = [].slice.call(liste.querySelectorAll('a')), i = liens.indexOf(d.activeElement);
      if (e.key === 'ArrowDown' && liens.length) { e.preventDefault(); (liens[i + 1] || liens[0]).focus(); }
      else if (e.key === 'ArrowUp' && liens.length) { e.preventDefault(); if (i <= 0) champ.focus(); else liens[i - 1].focus(); }
      else if (e.key === 'Enter' && d.activeElement === champ && liens.length) { e.preventDefault(); liens[0].click(); }
      else pieger(e, dlg);
    });
    liste.addEventListener('click', function (e) { var a = e.target.closest('a'); if (a && a.getAttribute('href').charAt(0) === '/') setTimeout(fermerRecherche, 0); });
    d.addEventListener('keydown', function (e) {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || !dlg.hidden) return;
      var t = e.target, tag = t && t.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable) || body.classList.contains('qz-open')) return;
      e.preventDefault(); ouvrirRecherche();
    });
  }

  /* ---------- Dernier chapitre ouvert ---------- */
  var CLE = 'pi-dernier', ch = d.querySelector('[data-pi-ch]');
  if (ch) {
    var h1 = d.querySelector('.pi-entete__titre'), code = h1 && h1.querySelector('.pi-entete__niv'), fil = d.querySelectorAll('.pi-fil a');
    var titre = h1 ? h1.textContent.replace(code ? code.textContent : '', '').trim() : d.title;
    try { localStorage.setItem(CLE, JSON.stringify({ u: ch.getAttribute('data-pi-ch'), c: code ? code.textContent.trim() : '', t: titre, n: fil[1] ? fil[1].textContent.trim() : '', b: (body.className.match(/pi--(\w+)/) || [])[1] || '' })); } catch (e) {}
  }
  var rep = d.querySelector('[data-pi-reprise]');
  if (rep) {
    var der = null; try { der = JSON.parse(localStorage.getItem(CLE)); } catch (e) {}
    if (der && der.u && /^\/[\w\-\/]+\/$/.test(der.u)) {
      var a = rep.querySelector('a');
      a.href = der.u;
      a.querySelector('[data-pi-reprise-t]').textContent = (der.c ? der.c + ' — ' : '') + der.t;
      a.querySelector('[data-pi-reprise-n]').textContent = der.n ? 'Classe de ' + der.n : '';
      if (der.b) rep.classList.add('pi--' + der.b);
      rep.hidden = false;
    }
  }
}());
