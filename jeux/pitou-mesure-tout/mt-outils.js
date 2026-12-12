/* mt-outils.js — Pitou mesure tout (π Pi, famille F3 « Le Métreur junior ») : dessins et manipulations.
   Chaque manipulation (« widget ») a la même forme : monter(q, ctx) dessine la question, lire() rend la réponse (ou null tant
   qu'elle est incomplète), figer(q, rep, res) montre la correction sur le dessin. Tout se fait au doigt (ou à la souris) :
   règle à faire glisser, ruban à étirer, tableau de conversion où l'on fait glisser le nombre et où l'on pose la virgule,
   côtés à toucher pour faire le tour d'une figure, rectangle à étirer, aiguilles d'horloge à tourner, niveau d'eau, couches de cubes. */
(function () {
  'use strict';
  var P = window.PJ, Q = P.Q, fmt = P.fmt;
  var MT = window.MT = { W: {} };
  var uid = 0;
  function plan(w, h, inner, cls, attrs) { return '<div class="pj-plan ' + (cls || '') + '"><svg viewBox="0 0 ' + w + ' ' + h + '" xmlns="http://www.w3.org/2000/svg" ' + (attrs || '') + '>' + inner + '</svg></div>'; }
  function f1(x) { return (Math.round(x * 10) / 10).toString(); }
  function txt(x, y, s, o) { o = o || {}; return '<text class="' + (o.cls || 'pj-cote') + '" x="' + f1(x) + '" y="' + f1(y) + '" text-anchor="' + (o.a || 'middle') + '"' + (o.r ? ' data-r="' + o.r + '"' : '') + (o.k !== undefined ? ' data-k="' + o.k + '"' : '') + (o.rot ? ' transform="rotate(' + o.rot + ' ' + f1(x) + ' ' + f1(y) + ')"' : '') + '>' + s + '</text>'; }
  function uH(q, u) { return fmt(q) + '&nbsp;' + u; }
  function uT(q, u) { return fmt(q) + ' ' + u; }
  MT.plan = plan; MT.txt = txt; MT.uH = uH; MT.uT = uT; MT.f1 = f1;

  /* --------- marques de côtés égaux (codage) --------- */
  function codage(x1, y1, x2, y2, k) {
    var mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = -uy, ny = ux, s = '';
    for (var i = 0; i < k; i++) { var o = (i - (k - 1) / 2) * 6; var cx = mx + ux * o, cy = my + uy * o; s += 'M' + f1(cx - nx * 7 - ux * 2) + ' ' + f1(cy - ny * 7 - uy * 2) + 'L' + f1(cx + nx * 7 + ux * 2) + ' ' + f1(cy + ny * 7 + uy * 2); }
    return '<path class="mt-code" data-code="' + k + '" d="' + s + '"/>';
  }
  MT.codage = codage;

  /* ===================== règle graduée (cm et mm) ===================== */
  var PPM = 2.9;                                  // unités du dessin par millimètre
  function regle(x0, y, cmMax, id) {              // x0 = abscisse du 0 ; graduations vers le haut (bord supérieur en y)
    var s = '<g class="mt-regle"' + (id ? ' id="' + id + '"' : '') + ' data-r="regle"><rect class="mt-regle__corps" x="' + f1(x0 - 12) + '" y="' + y + '" width="' + f1(cmMax * 10 * PPM + 24) + '" height="44" rx="6"/>';
    var p = '';
    for (var i = 0; i <= cmMax * 10; i++) { var x = x0 + i * PPM, l = i % 10 === 0 ? 15 : i % 5 === 0 ? 10 : 6; p += 'M' + f1(x) + ' ' + y + 'v' + l; }
    s += '<path class="mt-regle__t" d="' + p + '"/>';
    for (var c = 0; c <= cmMax; c++) s += '<text class="mt-regle__n" data-r="g" x="' + f1(x0 + c * 10 * PPM) + '" y="' + (y + 30) + '" text-anchor="middle">' + c + '</text>';
    s += '<text class="mt-regle__u" x="' + f1(x0 + cmMax * 10 * PPM - 2) + '" y="' + (y + 41) + '" text-anchor="end">cm</text></g>';
    return s;
  }
  function loupe(id, cx, cy, r) {                 // loupe ronde (zoom × 3) dessinée en dupliquant la scène
    return '<defs><clipPath id="' + id + '-c"><circle cx="' + cx + '" cy="' + cy + '" r="' + r + '"/></clipPath></defs>' +
      '<g class="mt-loupe" data-r="loupe"><circle class="mt-loupe__fond" cx="' + cx + '" cy="' + cy + '" r="' + r + '"/><g clip-path="url(#' + id + '-c)"><use id="' + id + '-u" href="#' + id + '-sc"/></g><circle class="mt-loupe__bord" cx="' + cx + '" cy="' + cy + '" r="' + r + '"/>' +
      '<path class="mt-loupe__manche" d="M' + (cx - r * 0.7) + ' ' + (cy + r * 0.7) + 'l-14 14"/></g>';
  }
  function viserLoupe(svg, id, px, py, cx, cy, z) {
    var u = svg.querySelector('#' + id + '-u'); if (u) u.setAttribute('transform', 'translate(' + f1(cx - z * px) + ' ' + f1(cy - z * py) + ') scale(' + z + ')');
  }

  /* mesurer un segment : faire glisser la règle (aimant près de A), lire, taper la longueur */
  MT.W.regle = {
    monter: function (q, c) {
      var id = 'mt' + (++uid), W = 360, H = 200, yS = 112, self = this;
      this.q = q; this.c = c; this.id = id;
      var xA = q.xA, xB = q.xA + q.mm * PPM, cm = 11;
      this.etat = { x0: q.mode === 'mesurer' ? q.x0 : xA, b: q.mode === 'tracer' ? q.depart : null };
      var sc = '<g id="' + id + '-sc"><g id="' + id + '-rg" class="' + (q.mode === 'mesurer' ? 'mt-prise' : '') + '">' + regle(0, yS + 8, cm) + '</g>';
      if (q.mode === 'mesurer') sc += '<path class="mt-seg" d="M' + f1(xA) + ' ' + yS + 'H' + f1(xB) + '"/><circle class="mt-pt" data-r="A" cx="' + f1(xA) + '" cy="' + yS + '" r="4"/><circle class="mt-pt" data-r="B" cx="' + f1(xB) + '" cy="' + yS + '" r="4"/>' +
        txt(xA, yS - 12, 'A', { cls: 'mt-nom' }) + txt(xB, yS - 12, 'B', { cls: 'mt-nom' });
      else sc += '<path class="mt-ruban" id="' + id + '-rb" d=""/><circle class="mt-pt" data-r="A" cx="' + f1(xA) + '" cy="' + yS + '" r="4"/>' + txt(xA, yS - 12, 'A', { cls: 'mt-nom' }) +
        '<g id="' + id + '-poignee" class="mt-poignee" data-r="poignee"><circle r="15" class="mt-poignee__halo"/><circle r="5" class="mt-pt"/><text class="mt-nom" y="-14" text-anchor="middle">B</text></g>';
      sc += '</g>';
      c.fig.innerHTML = plan(W, H, sc + loupe(id, 306, 44, 36), 'mt-plan-regle', 'id="' + id + '-svg"');
      var svg = c.fig.querySelector('svg');
      this.svg = svg;
      var rg = svg.querySelector('#' + id + '-rg');
      function dessiner() {
        var e = self.etat;
        rg.setAttribute('transform', 'translate(' + f1(e.x0) + ' 0)');
        var vx = xB;
        if (q.mode === 'tracer') {
          var x = xA + e.b * PPM; vx = x;
          svg.querySelector('#' + id + '-rb').setAttribute('d', 'M' + f1(xA) + ' ' + yS + 'H' + f1(x));
          svg.querySelector('#' + id + '-poignee').setAttribute('transform', 'translate(' + f1(x) + ' ' + yS + ')');
        }
        viserLoupe(svg, id, vx, yS + 12, 300, 46, 3);
      }
      var prise = null;
      P.glisser(svg, function (x, y, ph) {
        if (q.mode === 'mesurer') {
          if (ph === 'debut') prise = x - self.etat.x0;
          var nx = x - prise; if (Math.abs(nx - xA) < 5) nx = xA;
          nx = Math.max(-20, Math.min(W - 60, nx));
          if (Math.abs(nx - self.etat.x0) > 0.2) c.son.tic();
          self.etat.x0 = nx; dessiner();
        } else {
          var mm = Math.round((x - xA) / PPM); mm = Math.max(1, Math.min(110, mm));
          if (mm !== self.etat.b) { self.etat.b = mm; c.son.tic(); c.change(); }
          dessiner();
        }
      }, function (p) { return q.mode === 'tracer' ? Math.abs(p.y - yS) < 60 : p.y > yS - 20 && p.y < yS + 60; });
      dessiner();
      if (q.mode === 'mesurer') {
        c.fig.insertAdjacentHTML('beforeend', '<div class="pj-outils"><button type="button" class="pj-rond" data-dx="-1" aria-label="Règle vers la gauche">‹ règle</button><button type="button" class="pj-rond" data-dx="1" aria-label="Règle vers la droite">règle ›</button></div>');
        c.fig.querySelector('.pj-outils').addEventListener('click', function (e) {
          var b = e.target.closest && e.target.closest('[data-dx]'); if (!b || self.c.fig.classList.contains('est-fige')) return;
          var nx = self.etat.x0 + (+b.getAttribute('data-dx')) * PPM; if (Math.abs(nx - xA) < 1.5) nx = xA; self.etat.x0 = nx; c.son.tic(); dessiner();
        });
        this.pave = P.pave(c.saisie, { champs: [{ id: 'v', avant: 'AB =', apres: q.unite }], change: c.change, son: c.son.touche });
      } else {
        c.fig.insertAdjacentHTML('beforeend', '<div class="pj-outils"><button type="button" class="pj-rond" data-db="-1" aria-label="Raccourcir d’un millimètre">− 1 mm</button><button type="button" class="pj-rond" data-db="1" aria-label="Allonger d’un millimètre">+ 1 mm</button></div>');
        c.fig.querySelector('.pj-outils').addEventListener('click', function (e) {
          var b = e.target.closest && e.target.closest('[data-db]'); if (!b || self.c.fig.classList.contains('est-fige')) return;
          self.etat.b = Math.max(1, Math.min(110, self.etat.b + (+b.getAttribute('data-db')))); c.son.tic(); dessiner(); c.change();
        });
        this.pave = null;
      }
    },
    lire: function () {
      if (this.q.mode === 'tracer') return { mm: this.etat.b };
      var r = this.pave.lire(); if (!r) return null; r.x0mm = Math.round((this.etat.x0 - this.q.xA) / PPM * 10) / 10; return r;
    },
    figer: function (q, rep, res) { if (q.mode === 'tracer' && !res.ok) { var svg = this.svg, x = q.xA + q.mm * PPM; svg.insertAdjacentHTML('beforeend', '<path class="mt-juste" d="M' + f1(x) + ' 92V140"/>'); } }
  };
  MT.PPM = PPM;

  /* ===================== tableau de conversion ===================== */
  MT.W.conv = {
    monter: function (q, c) {
      var self = this; this.q = q; this.c = c;
      var U = q.unites, D = q.chiffres, n = U.length;
      this.etat = { c0: q.c0depart, virg: null };
      var h = '<div class="mt-conv pj-carte"><p class="mt-conv__aide">1. Fais glisser le nombre (ou ‹ ›) pour mettre le chiffre des unités dans la colonne <b>' + U[q.de] + '</b>.<br>2. Touche la colonne <b>' + U[q.vers] + '</b> pour y poser la virgule.</p>' +
        '<div class="mt-conv__tab" role="grid" aria-label="Tableau de conversion"><div class="mt-conv__l mt-conv__tete">' + U.map(function (u, i) { return '<button type="button" class="mt-conv__u' + (i === q.de ? ' est-depart' : '') + '" data-col="' + i + '">' + u + '</button>'; }).join('') + '</div>' +
        '<div class="mt-conv__l mt-conv__chiffres" data-r="bande">' + U.map(function (u, i) { return '<button type="button" class="mt-conv__case" data-col="' + i + '" aria-label="Colonne ' + u + '"></button>'; }).join('') + '</div></div>' +
        '<div class="pj-outils"><button type="button" class="pj-rond" data-dc="-1" aria-label="Décaler le nombre vers la gauche">‹</button><span class="mt-conv__res" aria-live="polite"></span><button type="button" class="pj-rond" data-dc="1" aria-label="Décaler le nombre vers la droite">›</button></div></div>';
      c.fig.innerHTML = h;
      var box = c.fig.querySelector('.mt-conv');
      function maj() {
        var e = self.etat, cases = box.querySelectorAll('.mt-conv__case'), res = self.valeur();
        [].forEach.call(cases, function (cs, i) {
          var j = i - e.c0, ch = j >= 0 && j < D.length ? D[j] : '';
          var zero = false;
          if (!ch && e.virg !== null) { var lo = Math.min(e.c0, e.virg), hi = Math.max(e.c0 + D.length - 1, e.virg); if (i >= lo && i <= hi) { ch = '0'; zero = true; } }
          cs.textContent = ch; cs.classList.toggle('est-zero', zero);
          cs.classList.toggle('est-unite-ini', j === q.u);
          cs.classList.toggle('est-virgule', e.virg === i);
          cs.setAttribute('data-ch', ch);
        });
        box.querySelector('[data-r="bande"]').setAttribute('data-c0', e.c0);
        box.querySelector('.mt-conv__res').innerHTML = res ? '= <b>' + fmt(res) + '&nbsp;' + U[e.virg] + '</b>' : '<span class="mt-gris">Pose la virgule</span>';
        c.change();
      }
      this.maj = maj;
      function decaler(k) { var c0 = Math.max(0, Math.min(n - D.length, self.etat.c0 + k)); if (c0 !== self.etat.c0) { self.etat.c0 = c0; c.son.tic(); maj(); } }
      box.addEventListener('click', function (e) {
        if (box.classList.contains('est-fige') || c.fig.classList.contains('est-fige')) return;
        var b = e.target.closest && e.target.closest('button'); if (!b) return;
        if (b.hasAttribute('data-dc')) decaler(+b.getAttribute('data-dc'));
        else if (b.hasAttribute('data-col') && !self.glisse) { self.etat.virg = +b.getAttribute('data-col'); c.son.pop(); maj(); }
        self.glisse = false;
      });
      var bande = box.querySelector('[data-r="bande"]'), x0 = null, c00 = 0;
      bande.addEventListener('pointerdown', function (e) { x0 = e.clientX; c00 = self.etat.c0; self.glisse = false; try { bande.setPointerCapture(e.pointerId); } catch (er) { /* rien */ } });
      bande.addEventListener('pointermove', function (e) {
        if (x0 === null) return; var w = bande.getBoundingClientRect().width / n, k = Math.round((e.clientX - x0) / w);
        if (Math.abs(e.clientX - x0) > 8) self.glisse = true;
        var c0 = Math.max(0, Math.min(n - D.length, c00 + k)); if (c0 !== self.etat.c0) { self.etat.c0 = c0; c.son.tic(); maj(); }
      });
      bande.addEventListener('pointerup', function () { x0 = null; });
      bande.addEventListener('pointercancel', function () { x0 = null; });
      maj();
    },
    valeur: function () {                         // nombre lu dans le tableau, virgule après la colonne « virg »
      var e = this.etat, D = this.q.chiffres; if (e.virg === null) return null;
      var v = Q(0); for (var j = 0; j < D.length; j++) { var col = e.c0 + j, p = e.virg - col; v = v.add(Q(+D[j]).mul(p >= 0 ? Q(Math.pow(10, p)) : Q(1, Math.pow(10, -p)))); }
      return v;
    },
    lire: function () { var v = this.valeur(); return v ? { v: fmt(v).replace(/ /g, ''), c0: this.etat.c0, virg: this.etat.virg } : null; },
    figer: function () { this.c.fig.querySelector('.mt-conv').classList.add('est-fige'); }
  };

  /* ===================== faire le tour d'une figure (côtés à toucher, report sur une demi-droite) ===================== */
  MT.W.contour = {
    monter: function (q, c) {
      var self = this; this.q = q; this.c = c; this.pris = [];
      var s = '<polygon class="mt-surf" points="' + q.pts.map(function (p) { return f1(p[0]) + ',' + f1(p[1]); }).join(' ') + '"/>';
      (q.inter || []).forEach(function (it) { s += '<path class="mt-inter" data-r="int" d="M' + f1(it.a[0]) + ' ' + f1(it.a[1]) + 'L' + f1(it.b[0]) + ' ' + f1(it.b[1]) + '"/><path class="mt-hit" data-int="1" d="M' + f1(it.a[0]) + ' ' + f1(it.a[1]) + 'L' + f1(it.b[0]) + ' ' + f1(it.b[1]) + '"/>'; if (it.lab) s += it.lab; });
      q.cotes.forEach(function (k, i) {
        s += '<path class="mt-bord" data-r="cote-seg" data-i="' + i + '" d="M' + f1(k.a[0]) + ' ' + f1(k.a[1]) + 'L' + f1(k.b[0]) + ' ' + f1(k.b[1]) + '"/>';
        if (k.code) s += codage(k.a[0], k.a[1], k.b[0], k.b[1], k.code).replace('<path', '<path data-i="' + i + '"');
        if (k.lab) s += k.lab;
        s += '<path class="mt-hit" data-i="' + i + '" d="M' + f1(k.a[0]) + ' ' + f1(k.a[1]) + 'L' + f1(k.b[0]) + ' ' + f1(k.b[1]) + '"/>';
      });
      s += '<g class="mt-report" id="mt-report"></g>';
      c.fig.innerHTML = plan(360, q.H + 46, s, 'pj-plan--libre') + '<p class="mt-statut" aria-live="polite">Touche les côtés du contour un par un&#8239;: Pitou les reporte bout à bout.</p>';
      var svg = c.fig.querySelector('svg'); this.svg = svg;
      svg.addEventListener('click', function (e) {
        if (c.fig.classList.contains('est-fige')) return;
        var h = e.target.closest && e.target.closest('.mt-hit'); if (!h) return;
        c.audio();
        if (h.hasAttribute('data-int')) { c.son.clac(); c.fig.querySelector('.mt-statut').innerHTML = '<b>Ce segment est à l’intérieur de la figure</b>&#8239;: il ne fait pas partie du contour.'; return; }
        var i = +h.getAttribute('data-i'), j = self.pris.indexOf(i);
        if (j >= 0) self.pris.splice(j, 1); else self.pris.push(i);
        c.son.pop(); self.report();
        c.fig.querySelector('.mt-statut').innerHTML = self.pris.length === q.cotes.length ? 'Tout le contour est reporté. Calcule maintenant le périmètre.' : self.pris.length + ' côté' + (self.pris.length > 1 ? 's' : '') + ' sur ' + q.cotes.length + ' reporté' + (self.pris.length > 1 ? 's' : '') + '.';
      });
      this.pave = P.pave(c.saisie, { champs: [{ id: 'v', avant: 'P =', apres: q.unite }], change: c.change, son: c.son.touche });
      this.report();
    },
    report: function () {
      var q = this.q, svg = this.svg, y = q.H + 22, tot = 0, s = '';
      var Lg = q.cotes.map(function (k) { return Math.hypot(k.b[0] - k.a[0], k.b[1] - k.a[1]); }), S = Lg.reduce(function (a, b) { return a + b; }, 0), k = 320 / S;
      s += '<path class="mt-demi" d="M14 ' + y + 'H350"/><path class="mt-demi" d="M14 ' + (y - 6) + 'v12"/>';
      var cols = ['#ff5c7a', '#3aa9dd', '#3fbf7f', '#f28b3c', '#9b6cf0', '#ffd34d', '#ff5c7a'];
      this.pris.forEach(function (i, n) { var l = Lg[i] * k; s += '<path stroke="' + cols[n % cols.length] + '" class="mt-rep" d="M' + f1(16 + tot) + ' ' + y + 'h' + f1(l - 2) + '"/>'; tot += l; });
      [].forEach.call(svg.querySelectorAll('.mt-bord'), function (b) { b.classList.toggle('est-pris', this.pris.indexOf(+b.getAttribute('data-i')) >= 0); }, this);
      svg.querySelector('#mt-report').innerHTML = s;
    },
    lire: function () { return this.pave.lire(); },
    figer: function () {}
  };

  /* ===================== rectangle à étirer sur le quadrillage ===================== */
  MT.W.rect = {
    monter: function (q, c) {
      var self = this, u = 26, ox = 22, oy = 22, NX = 12, NY = 7, W = ox * 2 + NX * u, H = oy * 2 + NY * u;
      this.q = q; this.c = c; this.e = { L: q.L0, l: q.l0 };
      var g = '';
      for (var i = 0; i <= NX; i++) g += 'M' + (ox + i * u) + ' ' + oy + 'v' + NY * u;
      for (var j = 0; j <= NY; j++) g += 'M' + ox + ' ' + (oy + j * u) + 'h' + NX * u;
      var s = '<path class="mt-quad" d="' + g + '"/><rect class="mt-r" id="mt-r" x="' + ox + '" y="' + oy + '"/><g id="mt-r-t"></g><g class="mt-poignee" id="mt-r-p"><circle r="16" class="mt-poignee__halo"/><circle r="6" class="mt-pt"/></g>' +
        '<g class="mt-unite" transform="translate(' + (W - ox - u) + ' ' + (H - 16) + ')"></g>';
      c.fig.innerHTML = plan(W, H, s, 'mt-plan-net', 'data-r="quadrillage"') + '<p class="mt-statut">Étire le rectangle en faisant glisser le coin rose (ou avec les boutons). Un carreau = 1&nbsp;' + q.unite + ' de côté.</p>' +
        '<div class="pj-outils"><button type="button" class="pj-rond" data-dl="-1" aria-label="Longueur moins un">L −</button><button type="button" class="pj-rond" data-dl="1" aria-label="Longueur plus un">L +</button><button type="button" class="pj-rond" data-dw="-1" aria-label="Largeur moins un">ℓ −</button><button type="button" class="pj-rond" data-dw="1" aria-label="Largeur plus un">ℓ +</button></div>';
      var svg = c.fig.querySelector('svg');
      function dessiner() {
        var e = self.e, r = svg.querySelector('#mt-r');
        r.setAttribute('width', e.L * u); r.setAttribute('height', e.l * u);
        svg.querySelector('#mt-r-p').setAttribute('transform', 'translate(' + (ox + e.L * u) + ' ' + (oy + e.l * u) + ')');
        svg.querySelector('#mt-r-t').innerHTML = txt(ox + e.L * u / 2, oy + e.l * u + 18, e.L + '&nbsp;' + q.unite) + txt(ox + e.L * u + 8, oy + e.l * u / 2 + 5, e.l + '&nbsp;' + q.unite, { a: 'start' });
      }
      P.glisser(svg, function (x, y) {
        var L = Math.max(1, Math.min(NX - 2, Math.round((x - ox) / u))), l = Math.max(1, Math.min(NY - 1, Math.round((y - oy) / u)));
        if (L !== self.e.L || l !== self.e.l) { self.e.L = L; self.e.l = l; c.son.tic(); dessiner(); c.change(); }
      });
      c.fig.querySelector('.pj-outils').addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('button'); if (!b || c.fig.classList.contains('est-fige')) return;
        if (b.hasAttribute('data-dl')) self.e.L = Math.max(1, Math.min(NX - 2, self.e.L + (+b.getAttribute('data-dl'))));
        else self.e.l = Math.max(1, Math.min(NY - 1, self.e.l + (+b.getAttribute('data-dw'))));
        c.son.tic(); dessiner(); c.change();
      });
      this.svgEl = svg; this.u = u; this.ox = ox; this.oy = oy;
      dessiner();
    },
    lire: function () { return { L: this.e.L, l: this.e.l }; },
    figer: function () {}
  };

  /* ===================== horloge à aiguilles ===================== */
  function cadran(cx, cy, r) {
    var s = '<circle class="mt-cadran" cx="' + cx + '" cy="' + cy + '" r="' + r + '"/>', p = '';
    for (var i = 0; i < 60; i++) { var a = i * 6 * Math.PI / 180, l = i % 5 === 0 ? 10 : 4; p += 'M' + f1(cx + Math.sin(a) * r * 0.97) + ' ' + f1(cy - Math.cos(a) * r * 0.97) + 'L' + f1(cx + Math.sin(a) * (r * 0.97 - l)) + ' ' + f1(cy - Math.cos(a) * (r * 0.97 - l)); }
    s += '<path class="mt-cadran__t" d="' + p + '"/>';
    for (var h = 1; h <= 12; h++) { var b = h * 30 * Math.PI / 180; s += '<text class="mt-cadran__n" x="' + f1(cx + Math.sin(b) * r * 0.76) + '" y="' + f1(cy - Math.cos(b) * r * 0.76 + 6) + '" text-anchor="middle">' + h + '</text>'; }
    return s;
  }
  function aiguille(cx, cy, ang, L, cls, r) { var a = ang * Math.PI / 180; return '<line class="' + cls + '" data-r="' + r + '" x1="' + cx + '" y1="' + cy + '" x2="' + f1(cx + Math.sin(a) * L) + '" y2="' + f1(cy - Math.cos(a) * L) + '"/>'; }
  MT.horlogeSVG = function (h, mi, o) {          // horloge fixe (h sur 12, mi) ; o.taille
    var cx = 110, cy = 110, r = 100;
    return plan(220, 220, cadran(cx, cy, r) + aiguille(cx, cy, (h % 12) * 30 + mi / 2, 52, 'mt-aig-h', 'aig-h') + aiguille(cx, cy, mi * 6, 80, 'mt-aig-m', 'aig-m') + '<circle class="mt-axe" cx="' + cx + '" cy="' + cy + '" r="6"/>', 'mt-horloge pj-plan--libre');
  };
  MT.W.horloge = {
    monter: function (q, c) {
      var self = this, cx = 150, cy = 150, r = 130;
      this.q = q; this.c = c; this.e = { hd: q.hd0, mi: q.mi0, prise: null };
      c.fig.innerHTML = plan(300, 300, cadran(cx, cy, r) + '<g id="mt-aigs"></g><circle class="mt-axe" cx="' + cx + '" cy="' + cy + '" r="8"/>', 'mt-horloge mt-horloge--grande') +
        '<div class="pj-outils"><button type="button" class="pj-rond" data-a="h" aria-pressed="false">Petite aiguille</button><button type="button" class="pj-rond" data-a="m" aria-pressed="true">Grande aiguille</button>' +
        '<button type="button" class="pj-rond" data-d="-1" aria-label="Tourner un peu en arrière">↺</button><button type="button" class="pj-rond" data-d="1" aria-label="Tourner un peu en avant">↻</button></div>';
      var svg = c.fig.querySelector('svg'); this.svg = svg; this.choix = 'm';
      function dessiner() {
        svg.querySelector('#mt-aigs').innerHTML = aiguille(cx, cy, self.e.hd, 70, 'mt-aig-h', 'aig-h') + aiguille(cx, cy, self.e.mi * 6, 106, 'mt-aig-m', 'aig-m') +
          '<circle class="mt-bout mt-bout--h" cx="' + f1(cx + Math.sin(self.e.hd * Math.PI / 180) * 70) + '" cy="' + f1(cy - Math.cos(self.e.hd * Math.PI / 180) * 70) + '" r="9"/>' +
          '<circle class="mt-bout mt-bout--m" cx="' + f1(cx + Math.sin(self.e.mi * 6 * Math.PI / 180) * 106) + '" cy="' + f1(cy - Math.cos(self.e.mi * 6 * Math.PI / 180) * 106) + '" r="9"/>';
        [].forEach.call(c.fig.querySelectorAll('[data-a]'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-a') === self.choix ? 'true' : 'false'); });
      }
      this.dessiner = dessiner;
      function angle(x, y) { var a = Math.atan2(x - cx, cy - y) * 180 / Math.PI; return (a + 360) % 360; }
      P.glisser(svg, function (x, y, ph) {
        var a = angle(x, y), dist = Math.hypot(x - cx, y - cy);
        if (ph === 'debut') {
          var dh = Math.abs(((a - self.e.hd + 540) % 360) - 180), dm = Math.abs(((a - self.e.mi * 6 + 540) % 360) - 180);
          self.e.prise = dist < 88 && dh < 25 ? 'h' : dist >= 88 && dm < 25 ? 'm' : dh < dm ? 'h' : 'm';
          self.choix = self.e.prise;
        }
        if (self.e.prise === 'h') { var hd = Math.round(a) % 360; if (hd !== self.e.hd) { self.e.hd = hd; c.son.tic(); } }
        else { var mi = Math.round(a / 6) % 60; if (mi !== self.e.mi) { self.e.mi = mi; c.son.tic(); } }
        dessiner(); c.change();
      }, function (p) { return Math.hypot(p.x - cx, p.y - cy) < r + 10; });
      c.fig.querySelector('.pj-outils').addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('button'); if (!b || c.fig.classList.contains('est-fige')) return;
        if (b.hasAttribute('data-a')) self.choix = b.getAttribute('data-a');
        else { var k = +b.getAttribute('data-d'); if (self.choix === 'h') self.e.hd = (self.e.hd + k + 360) % 360; else self.e.mi = (self.e.mi + k + 60) % 60; c.son.tic(); }
        dessiner(); c.change();
      });
      dessiner();
    },
    lire: function () { return { hd: this.e.hd, mi: this.e.mi }; },
    figer: function (q, rep, res) {
      if (res.ok) return;
      var cx = 150, cy = 150;
      this.svg.insertAdjacentHTML('beforeend', '<g class="mt-fantome">' + aiguille(cx, cy, (q.h % 12) * 30 + q.mi / 2, 70, 'mt-aig-h', 'aig-hj') + aiguille(cx, cy, q.mi * 6, 106, 'mt-aig-m', 'aig-mj') + '</g>');
    }
  };

  /* ===================== aquarium : niveau d'eau à régler ===================== */
  MT.W.niveau = {
    monter: function (q, c) {
      var self = this; this.q = q; this.c = c; this.e = { h: q.h0 };
      var W = 360, H = 250, x0 = 50, y0 = 215, w = 210, dx = 50, dy = -30, Hmax = 170, k = Hmax / q.H;
      this.g = { x0: x0, y0: y0, w: w, dx: dx, dy: dy, k: k };
      var s = '<g id="mt-eau"></g>' +
        '<path class="mt-vitre" d="M' + x0 + ' ' + y0 + 'h' + w + 'l' + dx + ' ' + dy + 'v' + (-Hmax) + 'h' + (-w) + 'l' + (-dx) + ' ' + (-dy) + 'Z M' + x0 + ' ' + (y0 - Hmax) + 'h' + w + 'l' + dx + ' ' + dy + 'M' + (x0 + w) + ' ' + y0 + 'v' + (-Hmax) + '"/>' +
        '<path class="mt-vitre mt-vitre--cache" d="M' + x0 + ' ' + y0 + 'l' + dx + ' ' + dy + 'v' + (-Hmax) + 'M' + (x0 + dx) + ' ' + (y0 + dy) + 'h' + w + '"/>' +
        txt(x0 + w / 2, y0 + 22, uH(q.Lq, 'cm'), { r: 'cote', k: 'L' }) + txt(x0 + w + dx / 2 + 12, y0 + dy / 2 + 14, uH(q.lq, 'cm'), { r: 'cote', k: 'l', a: 'start' }) +
        txt(x0 - 8, y0 - Hmax / 2, uH(Q(q.H), 'cm'), { r: 'cote', k: 'H', a: 'end' }) +
        '<g id="mt-niv-t"></g><g class="mt-poignee" id="mt-niv-p"><circle r="16" class="mt-poignee__halo"/><circle r="6" class="mt-pt"/></g>';
      c.fig.innerHTML = plan(W, H, s) + '<div class="pj-outils"><button type="button" class="pj-rond" data-d="-1" aria-label="Baisser d’un centimètre">− 1 cm</button><button type="button" class="pj-rond" data-d="1" aria-label="Monter d’un centimètre">+ 1 cm</button></div>';
      var svg = c.fig.querySelector('svg'); this.svg = svg;
      function dessiner() {
        var hh = self.e.h * k, yT = y0 - hh;
        svg.querySelector('#mt-eau').innerHTML = '<path class="mt-eau" d="M' + x0 + ' ' + y0 + 'h' + w + 'l' + dx + ' ' + dy + 'v' + (-hh) + 'h' + (-w) + 'l' + (-dx) + ' ' + (-dy) + 'Z"/><path class="mt-eau-haut" d="M' + x0 + ' ' + yT + 'h' + w + 'l' + dx + ' ' + dy + 'h' + (-w) + 'Z"/>';
        svg.querySelector('#mt-niv-p').setAttribute('transform', 'translate(' + (x0 + w + dx) + ' ' + f1(yT + dy) + ')');
        svg.querySelector('#mt-niv-t').innerHTML = txt(x0 + w + dx + 20, yT + dy + 5, 'eau&#8239;: ' + self.e.h + '&nbsp;cm', { a: 'start', cls: 'pj-cote mt-niv-lab', r: 'niveau' });
      }
      P.glisser(svg, function (x, y) { var h = Math.max(0, Math.min(q.H, Math.round((y0 + dy - y) / k))); if (h !== self.e.h) { self.e.h = h; c.son.tic(); dessiner(); c.change(); } });
      c.fig.querySelector('.pj-outils').addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-d]'); if (!b || c.fig.classList.contains('est-fige')) return; self.e.h = Math.max(0, Math.min(q.H, self.e.h + (+b.getAttribute('data-d')))); c.son.tic(); dessiner(); c.change(); });
      dessiner();
    },
    lire: function () { return this.e.h > 0 ? { h: this.e.h } : null; },
    figer: function () {}
  };

  /* ===================== figure + pavé (le cas le plus courant) ===================== */
  MT.W.pave = {
    monter: function (q, c) {
      this.q = q; this.c = c;
      c.fig.innerHTML = q.fig || '';
      if (q.figInit) q.figInit(c.fig, c);
      this.pave = P.pave(c.saisie, { champs: q.champs || [{ id: 'v', avant: q.avant || '', apres: q.apres || '' }], pi: !!q.pi, unites: q.unites || null, change: c.change, son: c.son.touche });
    },
    lire: function () { return this.pave.lire(); },
    figer: function (q, rep, res) { if (q.figFin) q.figFin(this.c.fig, rep, res); }
  };

  /* ===================== figure + puces ===================== */
  MT.W.choix = {
    monter: function (q, c) {
      this.q = q; this.c = c; c.fig.innerHTML = q.fig || '';
      if (q.figInit) q.figInit(c.fig, c);
      this.p = P.puces(c.saisie, q.items, { change: c.change, son: c.son.touche, une: q.une });
    },
    lire: function () { return this.p.lire(); },
    figer: function (q) { this.p.figer([q.bon]); }
  };

  /* ===================== assemblages de cubes en perspective ===================== */
  MT.isoCubes = function (Hm, o) {               // Hm[x][y] : hauteur de la colonne (x vers la droite-avant, y vers la gauche-avant)
    o = o || {}; var s = o.s || 24, cx = o.cx || 180, cy = o.cy || 60, c30 = Math.cos(Math.PI / 6), out = '';
    var nx = Hm.length, ny = Hm[0].length, L = [];
    for (var x = 0; x < nx; x++) for (var y = 0; y < ny; y++) for (var z = 0; z < Hm[x][y]; z++) L.push([x, y, z]);
    L.sort(function (a, b) { return (a[0] + a[1]) - (b[0] + b[1]) || a[2] - b[2] || a[0] - b[0]; });
    function pr(x, y, z) { return [cx + (x - y) * s * c30, cy + (x + y) * s * 0.5 - z * s]; }
    function poly(pts, cls) { return '<polygon class="' + cls + '" points="' + pts.map(function (p) { return f1(p[0]) + ',' + f1(p[1]); }).join(' ') + '"/>'; }
    L.forEach(function (c) {
      var x = c[0], y = c[1], z = c[2];
      var t = [pr(x, y, z + 1), pr(x + 1, y, z + 1), pr(x + 1, y + 1, z + 1), pr(x, y + 1, z + 1)];
      var gch = [pr(x, y + 1, z + 1), pr(x + 1, y + 1, z + 1), pr(x + 1, y + 1, z), pr(x, y + 1, z)];
      var drt = [pr(x + 1, y, z + 1), pr(x + 1, y + 1, z + 1), pr(x + 1, y + 1, z), pr(x + 1, y, z)];
      out += '<g class="mt-cube' + (o.cls ? ' ' + o.cls : '') + '">' + poly(gch, 'mt-cube__g') + poly(drt, 'mt-cube__d') + poly(t, 'mt-cube__h') + '</g>';
    });
    return out;
  };
  MT.couches = function (Hm, o) {                // vue de chaque couche, de dessus (aide « Voir les couches »)
    o = o || {}; var nx = Hm.length, ny = Hm[0].length, mx = 0, s = o.s || 16, out = '', x0 = o.x0 || 10, y0 = o.y0 || 10;
    Hm.forEach(function (c) { c.forEach(function (h) { mx = Math.max(mx, h); }); });
    var pas = ny * s + 34;
    for (var z = 0; z < mx; z++) {
      var gx = x0 + z * pas, n = 0, g = '';
      for (var x = 0; x < nx; x++) for (var y = 0; y < ny; y++) {
        var px = gx + y * s, py = y0 + x * s;
        if (Hm[x][y] > z) { g += '<rect class="mt-couche__c" data-r="cl" data-z="' + z + '" x="' + px + '" y="' + py + '" width="' + (s - 2) + '" height="' + (s - 2) + '" rx="2"/>'; n++; }
        else g += '<rect class="mt-couche__v" x="' + px + '" y="' + py + '" width="' + (s - 2) + '" height="' + (s - 2) + '" rx="2"/>';
      }
      out += g + '<text class="mt-couche__t" x="' + (gx + ny * s / 2) + '" y="' + (y0 + nx * s + 16) + '" text-anchor="middle">couche ' + (z + 1) + '</text>';
    }
    return { svg: out, w: x0 * 2 + mx * pas - 34, h: y0 + nx * s + 24 };
  };
}());
