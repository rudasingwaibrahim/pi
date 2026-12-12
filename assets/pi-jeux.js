/* assets/pi-jeux.js — π Pi : la salle de jeux (/jeux/).
   - Onglets 6e / 5e / 4e / 3e (flèches, Début, Fin) ; classe mémorisée (localStorage « pi-jeux-classe »), sinon classe du dernier
     chapitre ouvert (« pi-dernier », écrit par pi-nav.js), sinon 6e.
   - Filtre par thème dans chaque classe (boutons à bascule).
   - Médailles par classe : fiche « <jeu>@<classe> » du passeport (« <jeu> » pour les jeux sans niveaux restreints : Rally,
     Ascenseur des relatifs) ; le passeport affiché est celui de la classe choisie.
   - Médailles : lues dans le passeport des jeux (clé « sigma-passeport-v1 », écrite par les jeux de /jeux/<slug>/), avec la même
     règle de stockage que les jeux : appareil « Mon téléphone » (localStorage « sigma-appareil » = perso) → localStorage, sinon
     sessionStorage (ordinateur partagé).
   - « Continue ta partie » (« pi-jeux-dernier »), défi du jour (« pi-jeux-defi », tiré d'après la date, rien n'est envoyé),
     jeu surprise (petit son si les sons de Pi sont allumés : événement « pi-son »).
   Aucune donnée ne quitte l'appareil. */
(function () {
  'use strict';
  var d = document;
  var el = d.getElementById('pj-donnees'); if (!el) return;
  var D; try { D = JSON.parse(el.textContent); } catch (e) { return; }
  var J = {}; D.jeux.forEach(function (j) { J[j.slug] = j; });
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* stockage indisponible */ } }
  function jget(k) { try { return JSON.parse(lsGet(k)); } catch (e) { return null; } }

  /* ---------- passeport (même règle de stockage que les jeux) ---------- */
  function passeport() {
    var st = null; try { st = lsGet('sigma-appareil') === 'perso' ? localStorage : sessionStorage; } catch (e) {}
    var p = null; try { p = JSON.parse(st.getItem('sigma-passeport-v1')); } catch (e) {}
    return p && p.games ? p : { games: {} };
  }
  var P = passeport();
  var NOMS = { bronze: 'Bronze', argent: 'Argent', or: 'Or', platine: 'Platine' };
  function tiers(b) { return (b.getAttribute('data-pj-tiers') || 'bronze,argent,or').split(',').filter(function (t) { return NOMS[t]; }); }   // épreuves proposées dans cette classe
  function finals(r) { return (r && (r.finals || (r.final ? { argent: r.final } : null))) || {}; }
  function med(slug, t) { var f = finals(P.games[slug])[t]; return !!(f && f.acquis); }
  function etoiles(slug) { var r = P.games[slug], s = 0; if (r && r.levels) Object.keys(r.levels).forEach(function (k) { s += +r.levels[k] || 0; }); return s; }
  function cle(slug, c) { return J[slug] && J[slug].restreint && c ? slug + '@' + c : slug; }
  [].forEach.call(d.querySelectorAll('[data-pj-meds]'), function (box) {
    var slug = box.getAttribute('data-pj-meds'), T = tiers(box), h = '', lab = [];
    for (var i = 0; i < T.length; i++) {
      var t = [T[i], NOMS[T[i]]], ok = med(slug, t[0]);
      lab.push(t[1] + (ok ? ' obtenue' : ' pas encore'));
      h += '<span class="pj-med pj-med--' + t[0] + (ok ? ' est-ok' : '') + '" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M8 2h8l-2 6h-4z" fill="currentColor" opacity=".55"/><circle cx="12" cy="15" r="7" fill="currentColor" stroke="#1d1b3a" stroke-width="1.6"/>' + (ok ? '<path d="M9 15l2 2 4-4" fill="none" stroke="#1d1b3a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' : '') + '</svg></span>';
    }
    var e = etoiles(slug);
    box.innerHTML = h + (e ? '<span class="pj-etoiles" aria-hidden="true">★ ' + e + '</span>' : '');
    box.setAttribute('role', 'img');
    box.setAttribute('aria-label', 'Médailles : ' + lab.join(', ') + (e ? ' ; ' + e + ' étoile' + (e > 1 ? 's' : '') : ''));
  });
  function totalClasse(c) {                          // passeport de la classe choisie
    var tot = d.querySelector('[data-pj-total]'), total = 0, possible = 0;
    [].forEach.call(d.querySelectorAll('[data-pj-pass]'), function (p) {
      var on = p.getAttribute('data-pj-pass') === c; if (d.documentElement.classList.contains('pj-js')) p.hidden = !on;
      if (!on) return;
      [].forEach.call(p.querySelectorAll('[data-pj-meds]'), function (b) { var T = tiers(b), k = b.getAttribute('data-pj-meds'); possible += T.length; T.forEach(function (t) { if (med(k, t)) total++; }); });
    });
    if (tot) tot.innerHTML = '<b>' + total + '</b> médaille' + (total > 1 ? 's' : '') + ' sur ' + possible + ' en ' + c + (total === 0 ? '&#8239;: ta collection t’attend&#8239;!' : total === possible ? '&#8239;: collection complète, bravo&#8239;!' : '&#8239;: continue comme ça&#8239;!');
  }

  /* ---------- onglets de classe ---------- */
  var onglets = [].slice.call(d.querySelectorAll('[data-pj-classe]')), barre = d.querySelector('[data-pj-onglets]');
  var panneaux = {}; [].forEach.call(d.querySelectorAll('[data-pj-panneau]'), function (p) { panneaux[p.getAttribute('data-pj-panneau')] = p; });
  var classe = null;
  function choisir(c, focus) {
    if (!panneaux[c]) return;
    classe = c; lsSet('pi-jeux-classe', c);
    onglets.forEach(function (b) {
      var on = b.getAttribute('data-pj-classe') === c;
      b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1;
      if (on && focus) b.focus();
    });
    Object.keys(panneaux).forEach(function (k) { panneaux[k].hidden = k !== c; });
    totalClasse(c); defi();
  }
  if (barre && onglets.length) {
    barre.hidden = false;
    d.documentElement.classList.add('pj-js');
    onglets.forEach(function (b, i) {
      b.addEventListener('click', function () { choisir(b.getAttribute('data-pj-classe')); });
      b.addEventListener('keydown', function (e) {
        var k = e.key, j = k === 'ArrowRight' ? i + 1 : k === 'ArrowLeft' ? i - 1 : k === 'Home' ? 0 : k === 'End' ? onglets.length - 1 : null;
        if (j === null) return; e.preventDefault(); j = (j + onglets.length) % onglets.length;
        choisir(onglets[j].getAttribute('data-pj-classe'), true);
      });
    });
  }

  /* ---------- filtre par thème ---------- */
  [].forEach.call(d.querySelectorAll('.pj-themes'), function (g) {
    var bs = [].slice.call(g.querySelectorAll('[data-pj-theme]')), pan = g.closest('[data-pj-panneau]');
    bs.forEach(function (b) {
      b.addEventListener('click', function () {
        var t = b.getAttribute('data-pj-theme');
        bs.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        [].forEach.call(pan.querySelectorAll('[data-pj-carte]'), function (c) { c.hidden = t !== 'tous' && c.getAttribute('data-theme') !== t; });
      });
    });
  });

  /* ---------- dernier jeu ouvert ---------- */
  d.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-pj-jouer]'); if (!a) return;
    var sl = a.getAttribute('data-pj-jouer'), cc = a.getAttribute('data-pj-classe-jeu');
    lsSet('pi-jeux-dernier', JSON.stringify({ slug: sl, classe: cc, cle: cle(sl, cc), url: a.getAttribute('href'), t: Date.now() }));
  });
  var der = jget('pi-jeux-dernier'), rep = d.querySelector('[data-pj-reprise]');
  if (rep && der && J[der.slug] && /^\/jeux\/[a-z-]+\/(\?classe=[3-6]e(&niveaux=[0-9,-]+)?(&niveau=\d+)?)?$/.test(der.url || '')) {
    rep.querySelector('[data-pj-reprise-lien]').href = der.url;
    rep.querySelector('[data-pj-reprise-titre]').textContent = J[der.slug].titre;
    var e = etoiles(der.cle || der.slug);
    rep.querySelector('[data-pj-reprise-info]').textContent = (der.classe ? 'Niveaux de ' + der.classe : 'Tous les niveaux') + (e ? ' · ' + e + ' étoile' + (e > 1 ? 's' : '') + ' gagnée' + (e > 1 ? 's' : '') : ' · à toi de jouer');
    var src = d.querySelector('[data-pj-carte="' + der.slug + '"] .pj-vig');
    if (src) rep.querySelector('[data-pj-reprise-vig]').appendChild(src.cloneNode(true));
    rep.hidden = false;
  }

  /* ---------- défi du jour ---------- */
  function jour() { var t = new Date(); return t.getFullYear() + '-' + (t.getMonth() + 1) + '-' + t.getDate(); }
  function hash(s) { var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  function defi() {
    var box = d.querySelector('[data-pj-defi]'); if (!box || !classe) return;
    var choix = [];
    D.jeux.forEach(function (j) {
      var E = j.classes[classe]; if (!E) return;
      if (E.niv && E.niv.length) E.niv.forEach(function (n) { choix.push({ slug: j.slug, n: n, niv: E.niv }); });
      else choix.push({ slug: j.slug, n: null, niv: null });
    });
    if (!choix.length) { box.hidden = true; return; }
    var pas = choix.filter(function (c) { var r = P.games[cle(c.slug, classe)]; return c.n === null || !(r && r.pct && r.pct[c.n] >= (J[c.slug].unite && J[c.slug].unite !== 'niveau' ? 1 : 0.7)); });
    var liste = pas.length ? pas : choix, c = liste[hash(jour() + classe) % liste.length], j = J[c.slug];
    var url = '/jeux/' + c.slug + '/' + (c.niv ? '?classe=' + classe + '&niveau=' + c.n : '');
    var puzzle = j.unite && j.unite !== 'niveau', seuil = puzzle ? 1 : 0.7;   // jeu à puzzles : le puzzle doit être entièrement réussi
    box.querySelector('[data-pj-defi-txt]').innerHTML = !c.n ? 'Fais une partie de <b>' + j.titre + '</b> et gagne de nouvelles étoiles.'
      : puzzle ? 'Dans le jeu <b>' + j.titre + '</b>, réussis le <b>' + j.unite + ' ' + c.n + '</b>.'
      : 'Dans le jeu <b>' + j.titre + '</b>, réussis le <b>niveau ' + c.n + '</b> avec au moins 70&nbsp;% de bonnes réponses.';
    var lien = box.querySelector('[data-pj-defi-lien]'); lien.href = url;
    var k = cle(c.slug, classe), mem = jget('pi-jeux-defi'), r = P.games[k], fait = false;
    if (mem && mem.jour === jour() && mem.slug === c.slug && mem.n === c.n) {
      fait = c.n ? !!(r && r.pct && r.pct[c.n] >= seuil) : etoiles(k) > (mem.etoiles || 0);
    }
    box.querySelector('[data-pj-defi-etat]').innerHTML = fait ? '<span class="pj-defi__ok">Défi relevé&#8239;! Reviens demain pour un nouveau défi.</span>' : 'Un nouveau défi chaque jour, pour ta classe.';
    box.classList.toggle('est-fait', fait);
    lien.textContent = fait ? 'Rejouer' : 'Relever le défi';
    lien.onclick = function () { lsSet('pi-jeux-defi', JSON.stringify({ jour: jour(), slug: c.slug, n: c.n, etoiles: etoiles(k) })); };
    box.hidden = false;
  }

  /* ---------- jeu surprise ---------- */
  var bs = d.querySelector('[data-pj-surprise]'), msg = d.querySelector('[data-pj-surprise-msg]');
  if (bs) bs.addEventListener('click', function () {
    var pan = classe && panneaux[classe], cartes = [].slice.call((pan || d).querySelectorAll('[data-pj-carte]')).filter(function (c) { return !c.hidden; });
    if (!cartes.length && pan) cartes = [].slice.call(pan.querySelectorAll('[data-pj-carte]'));
    if (!cartes.length) return;
    var c = cartes[Math.floor(Math.random() * cartes.length)], a = c.querySelector('a[data-pj-jouer]');
    try { d.dispatchEvent(new CustomEvent('pi-son', { detail: { type: 'bravo' } })); } catch (e) {}
    cartes.forEach(function (x) { x.classList.remove('est-tiree'); });
    c.classList.add('est-tiree');
    if (msg) msg.textContent = 'Nomi a tiré au sort : ' + a.textContent + '. C’est parti !';
    var reduit = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    c.scrollIntoView({ behavior: reduit ? 'auto' : 'smooth', block: 'center' });
    setTimeout(function () { a.click(); }, reduit ? 400 : 1300);
  });

  /* ---------- classe de départ ---------- */
  var depart = lsGet('pi-jeux-classe');
  if (!panneaux[depart]) { var dn = jget('pi-dernier'), m = dn && /^\/(\de)\//.exec(dn.url || dn.u || ''); depart = m && panneaux[m[1]] ? m[1] : null; }
  if (!panneaux[depart]) depart = Object.keys(panneaux)[0];
  if (onglets.length) choisir(depart); else { classe = depart; totalClasse(depart); defi(); }
}());
