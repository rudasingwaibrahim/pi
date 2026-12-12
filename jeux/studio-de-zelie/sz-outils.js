/* sz-outils.js — Le Studio de Zélie (π Pi, famille F4 « La Fabrique de données ») : dessins et manipulations.
   Tableaux (relevé à compter, cases à toucher, cases à compléter), diagramme en barres (lire, étirer les barres), diagramme circulaire
   (lire ; construire en faisant tourner les rayons sur un rapporteur), graphique (lire, placer des points), ligne de la moyenne.
   Chaque manipulation : monter(q, ctx), lire() → réponse ou null, figer(q, rep, res). Tout se fait au doigt ou à la souris. */
(function () {
  'use strict';
  var P = window.PJ, Q = P.Q, fmt = P.fmt;
  var SZ = window.SZ = { W: {} };
  function f1(x) { return (Math.round(x * 10) / 10).toString(); }
  function plan(w, h, inner, cls, attrs) { return '<div class="pj-plan ' + (cls || '') + '"><svg viewBox="0 0 ' + w + ' ' + h + '" xmlns="http://www.w3.org/2000/svg" ' + (attrs || '') + '>' + inner + '</svg></div>'; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  SZ.plan = plan; SZ.f1 = f1; SZ.esc = esc;
  var COUL = ['#3aa9dd', '#ff5c7a', '#ffd34d', '#3fbf7f', '#9b6cf0', '#f28b3c'];
  SZ.COUL = COUL;

  /* ===================== tableaux ===================== */
  function tableH(t, o) {                        // t = { tete: [..], lignes: [[..], ..] } ; o.cases : true → cases cliquables
    o = o || {};
    var h = '<div class="sz-tab-boite"><table class="sz-tab' + (o.cls ? ' ' + o.cls : '') + '"><thead><tr>' + t.tete.map(function (x, j) {
      return '<th scope="col"' + (o.entetes && j > 0 ? ' class="sz-touche" data-col="' + j + '" tabindex="0" role="button"' : '') + '>' + x + '</th>'; }).join('') + '</tr></thead><tbody>';
    t.lignes.forEach(function (l, i) {
      h += '<tr>' + l.map(function (x, j) {
        if (j === 0) return '<th scope="row"' + (o.lignesT ? ' class="sz-touche" data-lig="' + i + '" tabindex="0" role="button"' : '') + '>' + x + '</th>';
        return '<td' + (o.cases ? ' class="sz-touche" data-i="' + i + '" data-j="' + j + '" tabindex="0" role="button"' : '') + ' data-r="cell">' + x + '</td>';
      }).join('') + '</tr>';
    });
    return h + '</tbody></table></div>';
  }
  SZ.tableH = tableH;

  /* toucher une ou plusieurs cases d'un tableau (lire, filtrer) */
  SZ.W.tableau = {
    monter: function (q, c) {
      var self = this; this.q = q; this.c = c; this.sel = [];
      c.fig.innerHTML = '<div class="pj-carte sz-carte">' + (q.titreTab ? '<p class="sz-titre">' + q.titreTab + '</p>' : '') + tableH(q.tab, { cases: q.mode !== 'entete', entetes: q.mode === 'entete' && q.axe === 'col', lignesT: q.mode === 'entete' && q.axe === 'lig' }) + '</div>' +
        '<p class="sz-statut" aria-live="polite">' + (q.mode === 'multi' ? 'Touche toutes les cases qui conviennent, puis valide.' : q.mode === 'entete' ? 'Touche le nom qui convient.' : 'Touche la case qui répond à la question.') + '</p>';
      c.fig.addEventListener('click', function (e) {
        var t = e.target.closest && e.target.closest('.sz-touche'); if (!t || c.fig.classList.contains('est-fige')) return;
        var k = t.hasAttribute('data-col') ? 'c' + t.getAttribute('data-col') : t.hasAttribute('data-lig') ? 'l' + t.getAttribute('data-lig') : t.getAttribute('data-i') + ',' + t.getAttribute('data-j');
        if (q.mode === 'multi') { var i = self.sel.indexOf(k); if (i >= 0) self.sel.splice(i, 1); else self.sel.push(k); }
        else self.sel = [k];
        [].forEach.call(c.fig.querySelectorAll('.sz-touche'), function (x) {
          var kx = x.hasAttribute('data-col') ? 'c' + x.getAttribute('data-col') : x.hasAttribute('data-lig') ? 'l' + x.getAttribute('data-lig') : x.getAttribute('data-i') + ',' + x.getAttribute('data-j');
          x.classList.toggle('est-choisi', self.sel.indexOf(kx) >= 0);
        });
        c.son.pop(); c.change();
      });
      c.fig.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('sz-touche')) { e.preventDefault(); e.target.click(); } });
    },
    lire: function () { return this.q.mode === 'multi' ? { sel: this.sel.slice().sort() } : this.sel.length ? { sel: this.sel.slice() } : null; },
    figer: function (q, rep, res) {
      [].forEach.call(this.c.fig.querySelectorAll('.sz-touche'), function (x) {
        var kx = x.hasAttribute('data-col') ? 'c' + x.getAttribute('data-col') : x.hasAttribute('data-lig') ? 'l' + x.getAttribute('data-lig') : x.getAttribute('data-i') + ',' + x.getAttribute('data-j');
        if (q.bons.indexOf(kx) >= 0) x.classList.add('est-juste'); else if (x.classList.contains('est-choisi')) x.classList.add('est-faux');
      });
    }
  };

  /* relevé : barrer les données une à une et régler l'effectif de chaque valeur */
  SZ.W.releve = {
    monter: function (q, c) {
      var self = this; this.q = q; this.c = c; this.eff = q.valeurs.map(function () { return 0; }); this.tot = 0;
      var h = '<div class="pj-carte sz-carte"><p class="sz-titre">' + q.titreSerie + '</p><div class="sz-serie" role="group" aria-label="Série de données">' +
        q.serie.map(function (x, i) { return '<button type="button" class="sz-donnee" data-k="' + i + '" data-r="donnee">' + x + '</button>'; }).join('') + '</div>' +
        '<p class="sz-statut">Touche une donnée pour la barrer quand tu l’as comptée.</p></div>';
      function pas(v, nom) { return '<div class="sz-pas"><button type="button" class="sz-pm" data-v="' + v + '" data-d="-1" aria-label="Moins un pour ' + nom + '">−</button><output data-o="' + v + '">0</output><button type="button" class="sz-pm" data-v="' + v + '" data-d="1" aria-label="Plus un pour ' + nom + '">+</button></div>'; }
      h += '<div class="pj-carte sz-carte"><div class="sz-tab-boite"><table class="sz-tab sz-tab--eff"><thead><tr><th scope="col">' + q.caractere + '</th><th scope="col">Effectif</th></tr></thead><tbody>' +
        q.valeurs.map(function (v, i) { return '<tr><th scope="row" data-r="val">' + v + '</th><td>' + pas(i, v) + '</td></tr>'; }).join('') +
        '<tr class="sz-total"><th scope="row">Total</th><td>' + pas('t', 'le total') + '</td></tr></tbody></table></div></div>';
      c.fig.innerHTML = h;
      c.fig.addEventListener('click', function (e) {
        if (c.fig.classList.contains('est-fige')) return;
        var b = e.target.closest && e.target.closest('button'); if (!b) return;
        if (b.classList.contains('sz-donnee')) { b.classList.toggle('est-barre'); c.son.tic(); return; }
        var v = b.getAttribute('data-v'), d = +b.getAttribute('data-d');
        if (v === 't') self.tot = Math.max(0, self.tot + d); else self.eff[+v] = Math.max(0, self.eff[+v] + d);
        c.fig.querySelector('[data-o="' + v + '"]').textContent = v === 't' ? self.tot : self.eff[+v];
        c.son.tic(); c.change();
      });
    },
    lire: function () { return this.tot > 0 ? { eff: this.eff.slice(), total: this.tot } : null; },
    figer: function () {}
  };

  /* ===================== diagramme en barres ===================== */
  function axes(o) {                              // o : W, H, x0, y0 (origine), hmax (px), vmax, pas (graduation), lab (pas des nombres), titreY
    var s = '', k = o.hmax / o.vmax;
    for (var v = 0; v <= o.vmax + 1e-9; v += o.pas) {
      var y = o.y0 - v * k, ecrit = Math.abs(v / o.lab - Math.round(v / o.lab)) < 1e-9;
      s += '<path class="sz-grille' + (ecrit ? ' sz-grille--f' : '') + '" d="M' + o.x0 + ' ' + f1(y) + 'H' + (o.W - 10) + '"/>';
      if (ecrit) s += '<text class="sz-gy" data-r="gy" x="' + (o.x0 - 6) + '" y="' + f1(y + 4.5) + '" text-anchor="end">' + fmt(Q(Math.round(v * 100), 100)) + '</text>';
    }
    s += '<path class="sz-axe" d="M' + o.x0 + ' ' + (o.y0 - o.hmax - 14) + 'V' + o.y0 + 'H' + (o.W - 8) + '"/>';
    if (o.titreY) s += '<text class="sz-ty" x="' + (o.x0 - 4) + '" y="12" text-anchor="start">' + o.titreY + '</text>';
    return s;
  }
  SZ.axes = axes;
  function geoBarres(q) {
    var n = q.cats.length, W = 360, x0 = 44, y0 = 200, hmax = 160, larg = (W - 10 - x0) / n;
    return { W: W, H: 236, x0: x0, y0: y0, hmax: hmax, larg: larg, k: hmax / q.vmax };
  }
  function barresSVG(q, vals, o) {
    var g = geoBarres(q), s = axes({ W: g.W, x0: g.x0, y0: g.y0, hmax: g.hmax, vmax: q.vmax, pas: q.pas, lab: q.lab, titreY: q.titreY });
    q.cats.forEach(function (cat, i) {
      var v = vals[i], x = g.x0 + i * g.larg + g.larg * 0.18, w = g.larg * 0.64, h = v * g.k;
      s += '<rect class="sz-barre" data-r="barre" data-i="' + i + '" x="' + f1(x) + '" y="' + f1(g.y0 - h) + '" width="' + f1(w) + '" height="' + f1(Math.max(0, h)) + '" fill="' + COUL[i % COUL.length] + '"/>';
      if (o && o.poignees) s += '<g class="sz-poignee" data-p="' + i + '" transform="translate(' + f1(x + w / 2) + ' ' + f1(g.y0 - h) + ')"><rect x="-' + f1(w / 2 + 2) + '" y="-7" width="' + f1(w + 4) + '" height="14" rx="7"/><path d="M-6 -1h12M-6 3h12"/></g>';
      s += '<text class="sz-gx" data-r="gx" data-i="' + i + '" x="' + f1(x + w / 2) + '" y="' + (g.y0 + 16) + '" text-anchor="middle">' + cat + '</text>';
      if (o && o.touche) s += '<rect class="sz-zone" data-t="' + i + '" x="' + f1(g.x0 + i * g.larg) + '" y="' + (g.y0 - g.hmax - 14) + '" width="' + f1(g.larg) + '" height="' + (g.hmax + 34) + '"/>';
    });
    return s;
  }
  SZ.barresSVG = barresSVG;
  SZ.W.barres = {                                  // q.mode : 'lire' (toucher une barre) | 'construire' (étirer les barres)
    monter: function (q, c) {
      var self = this; this.q = q; this.c = c; this.vals = q.depart ? q.depart.slice() : q.vals.slice(); this.sel = null; this.pave = null;   // pas de pavé hérité de la question précédente
      var g = geoBarres(q);
      function dessiner() { svg.innerHTML = barresSVG(q, self.vals, { poignees: q.mode === 'construire', touche: q.mode === 'lire' }); if (self.sel !== null) { var b = svg.querySelector('.sz-barre[data-i="' + self.sel + '"]'); if (b) b.classList.add('est-choisi'); } }
      c.fig.innerHTML = (q.tabH || '') + plan(g.W, g.H, '', 'sz-plan-graph' + (q.mode === 'lire' ? ' pj-plan--libre' : ''), 'role="img" aria-label="' + esc(q.titreY || 'Diagramme en barres') + '"') +
        (q.mode === 'construire' ? '<p class="sz-statut" aria-live="polite">Fais glisser le haut de chaque barre jusqu’à la bonne graduation.</p>' : '');
      var svg = c.fig.querySelector('svg'); this.svg = svg; this.dessiner = dessiner;
      if (q.mode === 'construire') {
        var cur = null;
        P.glisser(svg, function (x, y, ph) {
          if (ph === 'debut') cur = Math.max(0, Math.min(q.cats.length - 1, Math.floor((x - g.x0) / g.larg)));
          var v = Math.max(0, Math.min(q.vmax, Math.round((g.y0 - y) / g.k / q.pas) * q.pas)); v = Math.round(v * 1000) / 1000;
          if (v !== self.vals[cur]) { self.vals[cur] = v; c.son.tic(); dessiner(); c.change(); }
          if (ph === 'fin') c.fig.querySelector('.sz-statut').innerHTML = esc(q.cats[cur]) + '&#8239;: barre à ' + fmt(Q(Math.round(self.vals[cur] * 1000), 1000)) + '.';
        }, function (p) { return p.x > g.x0 && p.y > 4 && p.y < g.y0 + 24; });
      } else {
        svg.addEventListener('click', function (e) {          // toute la colonne d'une barre (barre, nom, vide au-dessus) la choisit
          if (c.fig.classList.contains('est-fige')) return;
          var M = svg.getScreenCTM(), P0 = svg.createSVGPoint(); P0.x = e.clientX; P0.y = e.clientY; var x = P0.matrixTransform(M.inverse()).x, i = Math.floor((x - g.x0) / g.larg);
          if (i < 0 || i >= q.cats.length) return;
          self.sel = i; c.son.pop(); dessiner(); c.change();
        });
      }
      dessiner();
      if (q.pave) this.pave = P.pave(c.saisie, Object.assign({ change: c.change, son: c.son.touche }, q.pave));
    },
    lire: function () {
      if (this.q.mode === 'construire') return this.vals.some(function (v, i) { return v !== this.q.depart[i]; }, this) ? { vals: this.vals.slice() } : null;
      if (this.pave) return this.pave.lire();
      return this.sel === null ? null : { sel: this.sel };
    },
    figer: function (q, rep, res) {
      if (q.mode === 'construire' && !res.ok) {
        var g = geoBarres(q), s = '';
        q.vals.forEach(function (v, i) { var x = g.x0 + i * g.larg + g.larg * 0.12, w = g.larg * 0.76; s += '<path class="sz-juste" d="M' + f1(x) + ' ' + f1(g.y0 - v * g.k) + 'h' + f1(w) + '"/>'; });
        this.svg.insertAdjacentHTML('beforeend', s);
      }
      if (q.mode === 'lire' && q.bon !== undefined && !this.pave) { var b = this.svg.querySelector('.sz-barre[data-i="' + q.bon + '"]'); if (b) b.classList.add('est-juste'); }
    }
  };

  /* ===================== diagramme circulaire ===================== */
  function pt(cx, cy, r, a) { var t = (a - 90) * Math.PI / 180; return [cx + r * Math.cos(t), cy + r * Math.sin(t)]; }   // a en degrés, 0 = en haut, sens des aiguilles d'une montre
  function secteur(cx, cy, r, a1, a2, coul, cat, cls) {
    if (a2 - a1 >= 359.999) return '<circle class="sz-sect ' + (cls || '') + '" data-r="sect" data-cat="' + esc(cat) + '" cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + coul + '"/>';
    var p1 = pt(cx, cy, r, a1), p2 = pt(cx, cy, r, a2);
    return '<path class="sz-sect ' + (cls || '') + '" data-r="sect" data-cat="' + esc(cat) + '" d="M' + cx + ' ' + cy + 'L' + f1(p1[0]) + ' ' + f1(p1[1]) + 'A' + r + ' ' + r + ' 0 ' + (a2 - a1 > 180 ? 1 : 0) + ' 1 ' + f1(p2[0]) + ' ' + f1(p2[1]) + 'Z" fill="' + coul + '"/>';
  }
  function camembertSVG(cats, angles, o) {
    o = o || {}; var cx = o.cx || 120, cy = o.cy || 120, r = o.r || 100, s = '', a = 0;
    if (o.graduer) { var t = ''; for (var k = 0; k < 360; k += o.graduer) { var p1 = pt(cx, cy, r, k), p2 = pt(cx, cy, r + 7, k); t += 'M' + f1(p1[0]) + ' ' + f1(p1[1]) + 'L' + f1(p2[0]) + ' ' + f1(p2[1]); } s += '<path class="sz-rim" d="' + t + '"/>'; }
    cats.forEach(function (cat, i) { s += secteur(cx, cy, r, a, a + angles[i], COUL[i % COUL.length], cat); a += angles[i]; });
    if (o.noms) { a = 0; cats.forEach(function (cat, i) { var m = a + angles[i] / 2, p = pt(cx, cy, r * 0.62, m); if (angles[i] >= 28) s += '<text class="sz-nomsect" x="' + f1(p[0]) + '" y="' + f1(p[1] + 5) + '" text-anchor="middle">' + esc(cat) + '</text>'; a += angles[i]; }); }
    return s;
  }
  SZ.camembertSVG = camembertSVG; SZ.pt = pt;
  function legende(cats, x, y) { return cats.map(function (c, i) { return '<g transform="translate(' + x + ' ' + (y + i * 24) + ')"><rect width="16" height="16" rx="4" fill="' + COUL[i % COUL.length] + '" class="sz-leg"/><text class="sz-legt" x="22" y="13">' + esc(c) + '</text></g>'; }).join(''); }
  SZ.legende = legende;

  /* construire : faire tourner chaque rayon sur le rapporteur (au doigt, puis ± 1° pour ajuster) */
  SZ.W.camembert = {
    monter: function (q, c) {
      var self = this, n = q.cats.length; this.q = q; this.c = c;
      this.b = []; var a = 0; for (var i = 0; i < n - 1; i++) { a += 360 / n; this.b.push(Math.round(a)); }   // rayons de départ : parts égales
      this.sel = 0;
      var cx = 150, cy = 150, r = 112;
      c.fig.innerHTML = (q.tabH || '') + plan(300, 300, '<g id="sz-cam"></g>', 'sz-plan-cam') +
        '<div class="pj-outils"><span class="sz-lu" aria-live="polite"></span></div><div class="pj-outils"><button type="button" class="pj-rond" data-d="-1" aria-label="Tourner le rayon choisi d’un degré en arrière">− 1°</button><button type="button" class="pj-rond" data-s="1" aria-label="Rayon suivant">rayon suivant</button><button type="button" class="pj-rond" data-d="1" aria-label="Tourner le rayon choisi d’un degré en avant">+ 1°</button></div>';
      var svg = c.fig.querySelector('svg');
      function angles() { var t = [0].concat(self.b, [360]), o = []; for (var i = 0; i < n; i++) o.push(t[i + 1] - t[i]); return o; }
      function dessiner() {
        var s = '', t = '';
        for (var k = 0; k < 360; k += 5) { var l = k % 30 === 0 ? 12 : k % 10 === 0 ? 8 : 4, p1 = pt(cx, cy, r + 2, k), p2 = pt(cx, cy, r + 2 + l, k); t += 'M' + f1(p1[0]) + ' ' + f1(p1[1]) + 'L' + f1(p2[0]) + ' ' + f1(p2[1]); }
        s += '<circle class="sz-rapp" cx="' + cx + '" cy="' + cy + '" r="' + (r + 16) + '"/><path class="sz-rapp-t" d="' + t + '"/>';
        for (k = 0; k < 360; k += 30) { var p = pt(cx, cy, r + 24, k); s += '<text class="sz-rapp-n" x="' + f1(p[0]) + '" y="' + f1(p[1] + 3.5) + '" text-anchor="middle">' + k + '</text>'; }
        s += camembertSVG(q.cats, angles(), { cx: cx, cy: cy, r: r });
        self.b.forEach(function (a, i) {
          var p = pt(cx, cy, r + 2, a);
          s += '<g class="sz-rayon' + (i === self.sel ? ' est-choisi' : '') + '" data-b="' + i + '"><path d="M' + cx + ' ' + cy + 'L' + f1(p[0]) + ' ' + f1(p[1]) + '"/><circle cx="' + f1(p[0]) + '" cy="' + f1(p[1]) + '" r="' + (i === self.sel ? 11 : 8) + '"/></g>';
        });
        svg.querySelector('#sz-cam').innerHTML = s;
        var A = angles();
        c.fig.querySelector('.sz-lu').innerHTML = q.cats.map(function (x, i) { return '<span class="sz-lu__s"><i style="background:' + COUL[i % COUL.length] + '"></i>' + esc(x) + '&#8239;: <b data-r="ang" data-i="' + i + '">' + A[i] + '°</b></span>'; }).join('');
      }
      this.angles = angles;
      var prise = null;
      P.glisser(svg, function (x, y, ph) {
        var a = (Math.atan2(x - cx, cy - y) * 180 / Math.PI + 360) % 360;
        if (ph === 'debut') {
          var best = null, bd = 400; self.b.forEach(function (bb, i) { var d = Math.abs(((a - bb) % 360 + 540) % 360 - 180); if (d < bd) { bd = d; best = i; } });
          prise = best; self.sel = best;
        }
        var lo = prise > 0 ? self.b[prise - 1] + 1 : 1, hi = prise < self.b.length - 1 ? self.b[prise + 1] - 1 : 359;
        var v = Math.round(a); if (v === 0 && prise === self.b.length - 1) v = 359;
        v = Math.max(lo, Math.min(hi, v));
        if (v !== self.b[prise]) { self.b[prise] = v; c.son.tic(); }
        dessiner(); c.change();
      }, function (p) { return Math.hypot(p.x - cx, p.y - cy) > 30; });
      c.fig.querySelector('.pj-outils:last-child').addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('button'); if (!b || c.fig.classList.contains('est-fige')) return;
        if (b.hasAttribute('data-s')) self.sel = (self.sel + 1) % self.b.length;
        else { var i = self.sel, lo = i > 0 ? self.b[i - 1] + 1 : 1, hi = i < self.b.length - 1 ? self.b[i + 1] - 1 : 359; self.b[i] = Math.max(lo, Math.min(hi, self.b[i] + (+b.getAttribute('data-d')))); }
        c.son.tic(); dessiner(); c.change();
      });
      dessiner();
    },
    lire: function () { return { angles: this.angles() }; },
    figer: function () {}
  };

  /* ===================== graphique (courbe) ===================== */
  function geoCourbe(q) { var W = 360, x0 = 44, y0 = 206, w = 300, h = 176; return { W: W, H: 240, x0: x0, y0: y0, w: w, h: h, kx: w / (q.xmax - q.xmin), ky: h / q.ymax }; }
  function courbeSVG(q, pts, o) {
    o = o || {}; var g = geoCourbe(q), s = axes({ W: g.W, x0: g.x0, y0: g.y0, hmax: g.h, vmax: q.ymax, pas: q.ypas, lab: q.ylab, titreY: q.titreY });
    for (var x = q.xmin; x <= q.xmax; x += q.xpas) { var X = g.x0 + (x - q.xmin) * g.kx; s += '<path class="sz-grille" d="M' + f1(X) + ' ' + g.y0 + 'V' + (g.y0 - g.h) + '"/><text class="sz-gx" data-r="gx" x="' + f1(X) + '" y="' + (g.y0 + 16) + '" text-anchor="middle">' + x + '</text>'; }
    s += '<text class="sz-tx" x="' + (g.W - 8) + '" y="' + (g.y0 + 32) + '" text-anchor="end">' + q.titreX + '</text>';
    var ok = pts.filter(function (p) { return p[1] !== null; });
    if (o.ligne && ok.length > 1) s += '<path class="sz-courbe" d="' + ok.map(function (p, i) { return (i ? 'L' : 'M') + f1(g.x0 + (p[0] - q.xmin) * g.kx) + ' ' + f1(g.y0 - p[1] * g.ky); }).join('') + '"/>';
    ok.forEach(function (p, i) { s += '<circle class="sz-pt' + (o.sel && o.sel.indexOf(p[0]) >= 0 ? ' est-choisi' : '') + '" data-r="pt" data-x="' + p[0] + '" cx="' + f1(g.x0 + (p[0] - q.xmin) * g.kx) + '" cy="' + f1(g.y0 - p[1] * g.ky) + '" r="6"/>'; });
    return s;
  }
  SZ.courbeSVG = courbeSVG; SZ.geoCourbe = geoCourbe;
  SZ.W.courbe = {                                  // q.mode : 'lire' (pavé) | 'point' (toucher un point) | 'multi' | 'placer' (toucher le quadrillage)
    monter: function (q, c) {
      var self = this; this.q = q; this.c = c; this.sel = []; this.pts = q.mode === 'placer' ? q.xs.map(function (x) { return [x, null]; }) : q.pts;
      var g = geoCourbe(q);
      c.fig.innerHTML = (q.tabH || '') + plan(g.W, g.H, '', 'sz-plan-graph' + (q.mode === 'lire' ? ' pj-plan--libre' : ''), 'role="img" aria-label="Graphique"') +
        (q.mode === 'placer' ? '<p class="sz-statut">Touche le quadrillage pour placer chaque point (touche-le encore pour l’enlever).</p>' : q.mode === 'lire' ? '' : '<p class="sz-statut">' + (q.mode === 'multi' ? 'Touche tous les points qui conviennent.' : 'Touche le point qui répond.') + '</p>');
      var svg = c.fig.querySelector('svg'); this.svg = svg;
      function dessiner() { svg.innerHTML = courbeSVG(q, self.pts, { ligne: q.mode !== 'placer', sel: self.sel }); }
      this.dessiner = dessiner;
      if (q.mode === 'placer') {
        P.glisser(svg, function (x, y, ph) {
          if (ph !== 'debut') return;
          var xv = q.xmin + Math.round((x - g.x0) / g.kx / q.xpas) * q.xpas, yv = Math.round((g.y0 - y) / g.ky / q.ypas) * q.ypas;
          var i = q.xs.indexOf(xv); if (i < 0 || yv < 0 || yv > q.ymax) return;
          self.pts[i] = [xv, self.pts[i][1] === yv ? null : yv]; c.son.pop(); dessiner(); c.change();
        });
      } else if (q.mode !== 'lire') {
        svg.addEventListener('click', function (e) {
          var p = e.target.closest && e.target.closest('.sz-pt'); if (!p || c.fig.classList.contains('est-fige')) return;
          var x = +p.getAttribute('data-x');
          if (q.mode === 'multi') { var i = self.sel.indexOf(x); if (i >= 0) self.sel.splice(i, 1); else self.sel.push(x); } else self.sel = [x];
          c.son.pop(); dessiner(); c.change();
        });
      }
      dessiner();
      if (q.mode === 'lire') this.pave = P.pave(c.saisie, Object.assign({ change: c.change, son: c.son.touche }, q.pave));
    },
    lire: function () {
      if (this.q.mode === 'lire') return this.pave.lire();
      if (this.q.mode === 'placer') return this.pts.every(function (p) { return p[1] !== null; }) ? { ys: this.pts.map(function (p) { return p[1]; }) } : null;
      if (this.q.mode === 'multi') return { sel: this.sel.slice().sort(function (a, b) { return a - b; }) };
      return this.sel.length ? { sel: this.sel.slice() } : null;
    },
    figer: function (q, rep, res) {
      if (q.mode === 'placer' && !res.ok) {
        var g = geoCourbe(q), s = '';
        q.xs.forEach(function (x, i) { s += '<circle class="sz-pt-juste" cx="' + f1(g.x0 + (x - q.xmin) * g.kx) + '" cy="' + f1(g.y0 - q.ys[i] * g.ky) + '" r="9"/>'; });
        this.svg.insertAdjacentHTML('beforeend', s);
      }
    }
  };

  /* ===================== la ligne de la moyenne ===================== */
  SZ.W.moyenne = {
    monter: function (q, c) {
      var self = this; this.q = q; this.c = c; this.m = q.m0;
      var n = q.vals.length, W = 360, x0 = 44, y0 = 200, hmax = 160, larg = (W - 10 - x0) / n, k = hmax / q.vmax;
      c.fig.innerHTML = plan(W, 236, '', 'sz-plan-graph', 'role="img" aria-label="Diagramme de la série"') +
        '<div class="pj-outils"><button type="button" class="pj-rond" data-d="-1" aria-label="Descendre d’une unité">− 1</button><button type="button" class="pj-rond" data-d="-0.1" aria-label="Descendre d’un dixième">− 0,1</button><span class="sz-lu" aria-live="polite"></span><button type="button" class="pj-rond" data-d="0.1" aria-label="Monter d’un dixième">+ 0,1</button><button type="button" class="pj-rond" data-d="1" aria-label="Monter d’une unité">+ 1</button></div>';
      var svg = c.fig.querySelector('svg');
      function dessiner() {
        var s = axes({ W: W, x0: x0, y0: y0, hmax: hmax, vmax: q.vmax, pas: q.pas, lab: q.lab, titreY: q.titreY }), ym = y0 - self.m * k;
        q.vals.forEach(function (v, i) {
          var x = x0 + i * larg + larg * 0.18, w = larg * 0.64, h = v * k;
          s += '<rect class="sz-barre" data-r="barre" data-i="' + i + '" x="' + f1(x) + '" y="' + f1(y0 - h) + '" width="' + f1(w) + '" height="' + f1(h) + '" fill="' + COUL[0] + '"/>';
          if (v > self.m) s += '<rect class="sz-trop" x="' + f1(x) + '" y="' + f1(y0 - h) + '" width="' + f1(w) + '" height="' + f1(h - self.m * k) + '"/>';
          else if (v < self.m) s += '<rect class="sz-manque" x="' + f1(x) + '" y="' + f1(ym) + '" width="' + f1(w) + '" height="' + f1(self.m * k - h) + '"/>';
          s += '<text class="sz-val" x="' + f1(x + w / 2) + '" y="' + f1(Math.min(y0 - h - 4, y0 - 4)) + '" text-anchor="middle">' + fmt(Q(Math.round(v * 10), 10)) + '</text>';
          s += '<text class="sz-gx" x="' + f1(x + w / 2) + '" y="' + (y0 + 16) + '" text-anchor="middle">' + q.cats[i] + '</text>';
        });
        s += '<g class="sz-niv"><path d="M' + x0 + ' ' + f1(ym) + 'H' + (W - 8) + '"/><circle cx="' + (W - 14) + '" cy="' + f1(ym) + '" r="10"/></g>';
        svg.innerHTML = s;
        c.fig.querySelector('.sz-lu').innerHTML = 'ligne à <b>' + fmt(Q(Math.round(self.m * 10), 10)) + '</b>';
      }
      function poser(v) { v = Math.max(0, Math.min(q.vmax, Math.round(v * 10) / 10)); if (v !== self.m) { self.m = v; c.son.tic(); dessiner(); c.change(); } }
      P.glisser(svg, function (x, y) { poser((y0 - y) / k); });
      c.fig.querySelector('.pj-outils').addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-d]'); if (!b || c.fig.classList.contains('est-fige')) return; poser(self.m + (+b.getAttribute('data-d'))); });
      dessiner();
    },
    lire: function () { return { m: fmt(Q(Math.round(this.m * 10), 10)) }; },
    figer: function () {}
  };

  /* ===================== figure + pavé, figure + puces ===================== */
  SZ.W.pave = {
    monter: function (q, c) { this.q = q; this.c = c; c.fig.innerHTML = q.fig || ''; if (q.figInit) q.figInit(c.fig, c); this.pave = P.pave(c.saisie, { champs: q.champs || [{ id: 'v', avant: q.avant || '', apres: q.apres || '' }], change: c.change, son: c.son.touche }); },
    lire: function () { return this.pave.lire(); },
    figer: function () {}
  };
  SZ.W.choix = {
    monter: function (q, c) { this.q = q; this.c = c; c.fig.innerHTML = q.fig || ''; if (q.figInit) q.figInit(c.fig, c); this.p = P.puces(c.saisie, q.items, { change: c.change, son: c.son.touche, une: q.une }); },
    lire: function () { return this.p.lire(); },
    figer: function (q) { this.p.figer([q.bon]); }
  };
}());
