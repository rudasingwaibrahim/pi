/* ck-3d.js — Les Boîtes de Didi (π Pi, famille F7 « Le Cube en kit ») : moteur 3D léger en SVG, sans bibliothèque.
   - Solides : polyèdres convexes (pavé, cube, prisme droit, pyramide), cylindre et cône (facettes fines « lisses »), boule,
     assemblages de cubes (carte des hauteurs).
   - Vue orthographique que l'on fait tourner au doigt (lacet + tangage) ; arêtes cachées en pointillés, comme dans le cours.
   - Perspective cavalière fixe (face avant en vraie grandeur, fuyantes à 45° réduites de moitié).
   - Patrons : dépliage d'un polyèdre selon un arbre de faces, pliage animé (rotations autour des charnières), patrons de cube
     sur quadrillage (pliage simulé : 6 faces distinctes du cube ou non).
   Repère : x vers la droite, y vers le haut, z vers celui qui regarde. Aucune donnée n'est envoyée : rien ici ne touche au réseau. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg', d = document;

  /* ---------- hasard (graine réglable) ---------- */
  var graine = (Date.now() ^ 0x5bd1e995) >>> 0;
  function hasard() { graine = (graine + 0x6D2B79F5) >>> 0; var t = graine; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  function semer(s) { graine = (s >>> 0) || 1; }
  function ri(a, b) { return a + Math.floor(hasard() * (b - a + 1)); }
  function pick(t) { return t[Math.floor(hasard() * t.length)]; }
  function melange(t) { t = t.slice(); for (var i = t.length - 1; i > 0; i--) { var j = Math.floor(hasard() * (i + 1)), x = t[i]; t[i] = t[j]; t[j] = x; } return t; }
  function pile() { return hasard() < 0.5; }

  /* ---------- vecteurs ---------- */
  function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function mul(a, k) { return [a[0] * k, a[1] * k, a[2] * k]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function len(a) { return Math.sqrt(dot(a, a)); }
  function unit(a) { var l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function centre(pts) { var c = [0, 0, 0]; pts.forEach(function (p) { c = add(c, p); }); return mul(c, 1 / pts.length); }
  function normale(pts) { var n = [0, 0, 0]; for (var i = 0; i < pts.length; i++) { var a = pts[i], b = pts[(i + 1) % pts.length]; n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]); } return unit(n); }

  /* ---------- transformations rigides (matrices 3×4) ---------- */
  function mId() { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]; }
  function mMul(A, B) {
    var r = new Array(12);
    for (var i = 0; i < 3; i++) {
      for (var j = 0; j < 3; j++) r[i * 4 + j] = A[i * 4] * B[j] + A[i * 4 + 1] * B[4 + j] + A[i * 4 + 2] * B[8 + j];
      r[i * 4 + 3] = A[i * 4] * B[3] + A[i * 4 + 1] * B[7] + A[i * 4 + 2] * B[11] + A[i * 4 + 3];
    }
    return r;
  }
  function mApp(M, p) { return [M[0] * p[0] + M[1] * p[1] + M[2] * p[2] + M[3], M[4] * p[0] + M[5] * p[1] + M[6] * p[2] + M[7], M[8] * p[0] + M[9] * p[1] + M[10] * p[2] + M[11]]; }
  function mRot(p, u, a) {                                  // rotation d'angle a autour de la droite (p, u), u unitaire
    var c = Math.cos(a), s = Math.sin(a), t = 1 - c, x = u[0], y = u[1], z = u[2];
    var R = [t * x * x + c, t * x * y - s * z, t * x * z + s * y, 0, t * x * y + s * z, t * y * y + c, t * y * z - s * x, 0, t * x * z - s * y, t * y * z + s * x, t * z * z + c, 0];
    var q = mApp(R, p); R[3] = p[0] - q[0]; R[7] = p[1] - q[1]; R[11] = p[2] - q[2];
    return R;
  }

  /* ---------- maillages ---------- */
  /* mesh = { V: [[x,y,z]], F: [{ v: [indices], g: groupe de couleur, lisse: bool }], lab: [noms des sommets] } */
  function finir(m) {                                       // faces orientées vers l'extérieur, arêtes, centre
    var c = centre(m.V);
    m.F.forEach(function (f) {
      var pts = f.v.map(function (i) { return m.V[i]; }), n = normale(pts);
      if (dot(n, sub(centre(pts), c)) < 0) { f.v.reverse(); n = mul(n, -1); }
      f.n = n;
    });
    var E = {}, liste = [];
    m.F.forEach(function (f, fi) {
      for (var k = 0; k < f.v.length; k++) {
        var a = f.v[k], b = f.v[(k + 1) % f.v.length], key = a < b ? a + '-' + b : b + '-' + a;
        if (!E[key]) { E[key] = { a: Math.min(a, b), b: Math.max(a, b), f: [] }; liste.push(E[key]); }
        E[key].f.push(fi);
      }
    });
    liste.forEach(function (e) { var f1 = m.F[e.f[0]], f2 = m.F[e.f[1]]; e.lisse = !!(f1 && f2 && f1.lisse && f2.lisse); });
    m.E = liste; m.c = c;
    return m;
  }
  function pave(L, H, P) {                                  // ABCD devant (A en bas à gauche), EFGH derrière
    var x = L / 2, y = H / 2, z = P / 2;
    var V = [[-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z], [-x, -y, -z], [x, -y, -z], [x, y, -z], [-x, y, -z]];
    var F = [[0, 1, 2, 3], [5, 4, 7, 6], [4, 0, 3, 7], [1, 5, 6, 2], [3, 2, 6, 7], [4, 5, 1, 0]].map(function (v, i) { return { v: v, g: i < 2 ? 'a' : i < 4 ? 'b' : 'c' }; });
    return finir({ V: V, F: F, type: L === H && H === P ? 'cube' : 'pave', dims: [L, H, P] });
  }
  /* prisme droit : base = polygone [[u,v]] ; debout : base horizontale (u→x, v→z) ; couché : base face à nous (u→x, v→y) */
  function prisme(base, h, couche, lisse) {
    var n = base.length, V = [], F = [], i;
    for (i = 0; i < n; i++) V.push(couche ? [base[i][0], base[i][1], h / 2] : [base[i][0], -h / 2, base[i][1]]);
    for (i = 0; i < n; i++) V.push(couche ? [base[i][0], base[i][1], -h / 2] : [base[i][0], h / 2, base[i][1]]);
    F.push({ v: base.map(function (p, k) { return k; }), g: 'a', base: true });
    F.push({ v: base.map(function (p, k) { return n + k; }), g: 'a', base: true });
    for (i = 0; i < n; i++) F.push({ v: [i, (i + 1) % n, n + (i + 1) % n, n + i], g: lisse ? 'b' : (i % 2 ? 'b' : 'c'), lisse: !!lisse });
    return finir({ V: V, F: F, type: 'prisme', n: n, h: h });
  }
  function pyramide(base, sommet, lisse) {                   // base horizontale (u→x, v→z) en y = 0, sommet [x, y, z]
    var n = base.length, V = base.map(function (p) { return [p[0], 0, p[1]]; }), F = [], i;
    V.push(sommet);
    F.push({ v: base.map(function (p, k) { return k; }), g: 'a', base: true });
    for (i = 0; i < n; i++) F.push({ v: [i, (i + 1) % n, n], g: lisse ? 'b' : (i % 2 ? 'b' : 'c'), lisse: !!lisse });
    var m = finir({ V: V, F: F, type: 'pyramide', n: n });
    return m;
  }
  function regulier(n, r, phase) { var t = []; for (var i = 0; i < n; i++) { var a = (phase || 0) + 2 * Math.PI * i / n; t.push([r * Math.cos(a), -r * Math.sin(a)]); } return t; }
  function cylindre(r, h, nf) { var m = prisme(regulier(nf || 40, r, Math.PI / 2), h, false, true); m.type = 'cylindre'; m.r = r; m.h = h; return m; }
  function cone(r, h, nf) { var m = pyramide(regulier(nf || 40, r, Math.PI / 2), [0, h, 0], true); m.type = 'cone'; m.r = r; m.h = h; return m; }
  function centrer(m) {                                      // ramène le centre de la boîte englobante en O
    var lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    m.V.forEach(function (p) { for (var k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); } });
    var c = mul(add(lo, hi), 0.5); m.V = m.V.map(function (p) { return sub(p, c); }); m.decal = c;
    return finir(m);
  }

  /* ---------- caméra ---------- */
  function camera(lacet, tangage) { return { a: lacet, b: tangage, ca: Math.cos(lacet), sa: Math.sin(lacet), cb: Math.cos(tangage), sb: Math.sin(tangage) }; }
  function proj(cam, p) {                                    // → [X écran, Y écran, profondeur (grand = près)]
    var x1 = p[0] * cam.ca + p[2] * cam.sa, z1 = -p[0] * cam.sa + p[2] * cam.ca;
    var y2 = p[1] * cam.cb - z1 * cam.sb, z2 = p[1] * cam.sb + z1 * cam.cb;
    return [x1, -y2, z2];
  }
  function tourneN(cam, n) { return proj(cam, n)[2]; }      // composante de la normale vers celui qui regarde

  /* ---------- SVG ---------- */
  function el(tag, at, txt) { var e = d.createElementNS(NS, tag); for (var k in at) if (at[k] !== undefined && at[k] !== null) e.setAttribute(k, at[k]); if (txt !== undefined) e.textContent = txt; return e; }
  function f2(x) { return (Math.round(x * 100) / 100).toString(); }
  function pts2(t) { return t.map(function (p) { return f2(p[0]) + ',' + f2(p[1]); }).join(' '); }
  var TEINTES = { a: 199, b: 345, c: 45, d: 150, e: 265, f: 20, sol: 35 };
  function sombre() { return d.documentElement.getAttribute('data-theme') === 'dark'; }
  function couleur(g, ombre, interieur) {
    var h = TEINTES[g] !== undefined ? TEINTES[g] : 199, s = g === 'sol' ? 30 : 78, nuit = sombre();
    var l = nuit ? 30 + 22 * ombre : 66 + 22 * ombre;
    if (interieur) l = nuit ? l - 8 : Math.min(96, l + 8);
    return 'hsl(' + h + ',' + s + '%,' + Math.round(l) + '%)';
  }
  var LUM = unit([-0.35, 0.8, 0.5]);
  function ombre(n) { return 0.35 + 0.65 * Math.max(0, dot(n, LUM)); }

  /* Dessine des objets dans le groupe g. objets : [{ mesh } | { boule: r, cercles } | { cubes: [[x,y,z]] } | { poly3: pts, cls } | { txt }] */
  function dessiner(g, objets, cam, ech, opts) {
    opts = opts || {};
    var P = function (p) { var q = proj(cam, p); return [q[0] * ech, q[1] * ech, q[2]]; };
    var couches = [];
    function simple(o) {
      if (o.poly3) g.appendChild(el('polygon', { points: pts2(o.poly3.map(P)), class: o.cls || 'ck-section' }));
      else if (o.seg3) {
        var a = P(o.seg3[0]), b = P(o.seg3[1]);
        g.appendChild(el('line', { x1: f2(a[0]), y1: f2(a[1]), x2: f2(b[0]), y2: f2(b[1]), class: o.cls || 'ck-seg' }));
      } else if (o.path3) g.appendChild(el('polyline', { points: pts2(o.path3.map(P)), class: o.cls || 'ck-seg' }));
      else if (o.txt3) { var q = P(o.txt3); g.appendChild(el('text', { x: f2(q[0] + (o.dx || 0)), y: f2(q[1] + (o.dy || 0)), class: o.cls || 'ck-lbl' }, o.t)); }
    }
    objets.forEach(function (o) {
      if (o.haut) { couches.push(o); return; }
      if (o.mesh) dessinerMesh(g, o, cam, P, ech);
      else if (o.cubes) dessinerCubes(g, o, cam, P);
      else if (o.boule) dessinerBoule(g, o, cam, P, ech);
      else simple(o);
    });
    couches.forEach(simple);
  }
  function dessinerMesh(g, o, cam, P, ech) {
    var m = o.mesh, Q = m.V.map(P), vis = m.F.map(function (f) { return tourneN(cam, f.n) > 1e-6; });
    var gm = el('g', { class: 'ck-mesh' + (o.cls ? ' ' + o.cls : '') });
    if (!o.fil) m.F.forEach(function (f, i) {
      if (!vis[i]) return;
      var at = { points: pts2(f.v.map(function (k) { return Q[k]; })), class: 'ck-face' + (f.lisse ? ' ck-face--lisse' : '') + (o.faceCls && o.faceCls[i] ? ' ' + o.faceCls[i] : ''), 'data-f': i };
      at.style = 'fill:' + couleur(o.teinte && o.teinte[i] || f.g, ombre(f.n)) + (f.lisse ? ';stroke:' + couleur(o.teinte && o.teinte[i] || f.g, ombre(f.n)) : '');
      gm.appendChild(el('polygon', at));
    });
    var cach = el('g', { class: 'ck-cachees' + (o.fil ? ' ck-fil' : '') }), vues = el('g', { class: 'ck-vues' + (o.fil ? ' ck-fil' : '') });
    m.E.forEach(function (e) {
      var v1 = vis[e.f[0]], v2 = e.f.length > 1 ? vis[e.f[1]] : v1, line;
      if (e.lisse) { if (v1 === v2) return; }                  // arête de facette : seulement sur le contour apparent
      var a = Q[e.a], b = Q[e.b];
      line = el('line', { x1: f2(a[0]), y1: f2(a[1]), x2: f2(b[0]), y2: f2(b[1]) });
      if (!v1 && !v2) { if (!o.sansCachees) cach.appendChild(line); } else vues.appendChild(line);
    });
    gm.appendChild(cach); gm.appendChild(vues);
    if (o.lab) {                                              // noms des sommets, poussés hors du solide
      var c2 = P(m.c);
      o.lab.forEach(function (nom, k) {
        if (!nom) return;
        var q = Q[k], dx = q[0] - c2[0], dy = q[1] - c2[1], L = Math.sqrt(dx * dx + dy * dy) || 1;
        gm.appendChild(el('text', { x: f2(q[0] + dx / L * 5.2), y: f2(q[1] + dy / L * 5.2 + 1.9), class: 'ck-lbl' }, nom));
      });
    }
    if (o.points) o.points.forEach(function (pt) {            // points nommés (milieux, centres)
      var q = P(pt.p); gm.appendChild(el('circle', { cx: f2(q[0]), cy: f2(q[1]), r: 1.1, class: 'ck-pt' }));
      gm.appendChild(el('text', { x: f2(q[0] + (pt.dx || 3.5)), y: f2(q[1] + (pt.dy || -2.2)), class: 'ck-lbl' }, pt.nom));
    });
    g.appendChild(gm);
  }
  function dessinerCubes(g, o, cam, P) {                     // assemblage : cubes triés du plus loin au plus près
    var S = {}, key = function (c) { return c[0] + ',' + c[1] + ',' + c[2]; };
    o.cubes.forEach(function (c) { S[key(c)] = 1; });
    var off = o.off || [0, 0, 0];
    var dirs = [[[0, 0, 1], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]], [[0, 0, -1], [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]]],
      [[1, 0, 0], [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]]], [[-1, 0, 0], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]]],
      [[0, 1, 0], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]]], [[0, -1, 0], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]]];
    var tri = o.cubes.map(function (c) { return { c: c, z: proj(cam, add(add(c, [0.5, 0.5, 0.5]), off))[2] }; }).sort(function (a, b) { return a.z - b.z; });
    var gc = el('g', { class: 'ck-cubes' });
    tri.forEach(function (t) {
      var c = t.c;
      dirs.forEach(function (dd, k) {
        var n = dd[0]; if (tourneN(cam, n) <= 1e-6) return;
        if (S[key([c[0] + n[0], c[1] + n[1], c[2] + n[2]])]) return;
        var pts = dd[1].map(function (q) { return P(add(add(c, q), off)); });
        gc.appendChild(el('polygon', { points: pts2(pts), class: 'ck-cube-f', style: 'fill:' + couleur(k < 2 ? 'a' : k < 4 ? 'e' : 'c', ombre(n)) }));
      });
    });
    g.appendChild(gc);
  }
  function cercle3(c, u, v, r, n) { var t = []; for (var i = 0; i <= n; i++) { var a = 2 * Math.PI * i / n; t.push(add(c, add(mul(u, r * Math.cos(a)), mul(v, r * Math.sin(a))))); } return t; }
  function dessinerBoule(g, o, cam, P, ech) {
    var c = P([0, 0, 0]), R = o.boule * ech, gb = el('g', { class: 'ck-boule' });
    gb.appendChild(el('circle', { cx: f2(c[0]), cy: f2(c[1]), r: f2(R), class: 'ck-boule__fond' }));
    gb.appendChild(el('circle', { cx: f2(c[0] - R * 0.32), cy: f2(c[1] - R * 0.36), r: f2(R * 0.28), class: 'ck-boule__reflet' }));
    (o.cercles || []).forEach(function (cc) {                // cercles tracés sur la sphère : moitié cachée en pointillés
      var pts = cercle3(cc.c, cc.u, cc.v, cc.r, 72), segV = [], segC = [];
      for (var i = 0; i < 72; i++) {
        var a = pts[i], b = pts[i + 1], m = mul(add(a, b), 0.5), z = proj(cam, m)[2];
        (z >= -1e-9 ? segV : segC).push([P(a), P(b)]);
      }
      var dv = segV.map(function (s) { return 'M' + f2(s[0][0]) + ' ' + f2(s[0][1]) + 'L' + f2(s[1][0]) + ' ' + f2(s[1][1]); }).join('');
      var dc = segC.map(function (s) { return 'M' + f2(s[0][0]) + ' ' + f2(s[0][1]) + 'L' + f2(s[1][0]) + ' ' + f2(s[1][1]); }).join('');
      if (dc) gb.appendChild(el('path', { d: dc, class: 'ck-cercle ck-cercle--cache ' + (cc.cls || '') }));
      if (dv) gb.appendChild(el('path', { d: dv, class: 'ck-cercle ' + (cc.cls || '') }));
    });
    gb.appendChild(el('circle', { cx: f2(c[0]), cy: f2(c[1]), r: 1.1, class: 'ck-pt' }));
    if (o.nomCentre) gb.appendChild(el('text', { x: f2(c[0] + 3.4), y: f2(c[1] - 2), class: 'ck-lbl' }, o.nomCentre));
    g.appendChild(gb);
  }
  /* rayon de la sphère englobante (pour une échelle fixe pendant qu'on fait tourner) */
  function rayon(objets) {
    var R = 0.5;
    objets.forEach(function (o) {
      if (o.mesh) o.mesh.V.forEach(function (p) { R = Math.max(R, len(p)); });
      if (o.boule) R = Math.max(R, o.boule);
      if (o.poly3) o.poly3.forEach(function (p) { R = Math.max(R, len(p)); });
      if (o.txt3 && !o.libre) R = Math.max(R, len(o.txt3) * 0.92);
      if (o.cubes) o.cubes.forEach(function (c) { [[0, 0, 0], [1, 1, 1], [1, 0, 0], [0, 1, 1]].forEach(function (q) { R = Math.max(R, len(add(add(c, q), o.off || [0, 0, 0]))); }); });
    });
    return R;
  }

  /* ---------- perspective cavalière (dessin fixe) ---------- */
  var CAV = { k: 0.5, alpha: Math.PI / 4 };
  function cav(p) { var pr = -p[2]; return [p[0] + CAV.k * pr * Math.cos(CAV.alpha), -(p[1] + CAV.k * pr * Math.sin(CAV.alpha))]; }
  var CAV_DIR = [-CAV.k * Math.cos(CAV.alpha), -CAV.k * Math.sin(CAV.alpha), -1];
  function cavVisible(n) { return dot(n, CAV_DIR) < -1e-9; }
  function cavCachees(m) { return m.E.filter(function (e) { return !cavVisible(m.F[e.f[0]].n) && !cavVisible(m.F[e.f[1]].n); }); }

  /* ---------- patrons ---------- */
  /* net = { faces: [{ p: [[u,v]], g, lab }], par: [], ch: [[p,q] charnière en 2D], ang: [angle de pliage] } ; ordre : parents d'abord */
  function vers3(p) { return [p[0], 0, p[1]]; }
  function plier(net, t) {
    var T = [], out = [];
    net.faces.forEach(function (f, i) {
      if (net.par[i] < 0) T[i] = mId();
      else {
        var P0 = vers3(net.ch[i][0]), U = unit(sub(vers3(net.ch[i][1]), P0));
        if (net.sgn[i] === undefined) {                        // le pliage relève la face (vers les y positifs)
          var c = centre(f.p.map(vers3)), q = mApp(mRot(P0, U, 0.4), c);
          net.sgn[i] = q[1] > 0 ? 1 : -1;
        }
        T[i] = mMul(T[net.par[i]], mRot(P0, U, net.sgn[i] * net.ang[i] * t));
      }
      out.push(f.p.map(function (p) { return mApp(T[i], vers3(p)); }));
    });
    out.T = T;
    return out;
  }
  function boite(t) { var lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; t.forEach(function (pts) { pts.forEach(function (p) { for (var k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); } }); }); return { lo: lo, hi: hi, c: mul(add(lo, hi), 0.5) }; }
  /* déplier un polyèdre : arbre = tableau parent (indices de faces), racine = face posée (normale extérieure vers le bas) */
  function deplier(m, par, racine) {
    var n = m.F[racine].n, bas = [0, -1, 0], M;
    var ax = cross(n, bas), s = len(ax), c = dot(n, bas);
    if (s < 1e-9) M = c > 0 ? mId() : mRot([0, 0, 0], [1, 0, 0], Math.PI);
    else M = mRot([0, 0, 0], unit(ax), Math.atan2(s, c));
    var y0 = mApp(M, m.V[m.F[racine].v[0]])[1]; M[7] -= y0;
    var Mf = {}; Mf[racine] = M;
    var ordre = [racine], vu = {}; vu[racine] = 1;
    for (var k = 0; k < ordre.length; k++) for (var f = 0; f < m.F.length; f++) if (!vu[f] && par[f] === ordre[k]) { vu[f] = 1; ordre.push(f); }
    var idx = {}, net = { faces: [], par: [], ch: [], ang: [], sgn: [], src: [] };
    ordre.forEach(function (f, i) {
      idx[f] = i;
      if (f !== racine) {
        var g = par[f], e = arete(m, f, g), A = m.V[e[0]], B = m.V[e[1]], u = unit(sub(B, A));
        var th = Math.atan2(dot(u, cross(m.F[f].n, m.F[g].n)), dot(m.F[f].n, m.F[g].n));
        Mf[f] = mMul(Mf[g], mRot(A, u, th));
        var a2 = mApp(Mf[f], A), b2 = mApp(Mf[f], B);
        net.ch.push([[a2[0], a2[2]], [b2[0], b2[2]]]); net.ang.push(Math.abs(th)); net.par.push(idx[g]);
      } else { net.ch.push(null); net.ang.push(0); net.par.push(-1); }
      net.faces.push({ p: m.F[f].v.map(function (vi) { var q = mApp(Mf[f], m.V[vi]); return [q[0], q[2]]; }), g: m.F[f].g, lisse: m.F[f].lisse, v: m.F[f].v.slice() });
      net.src.push(f);
    });
    return net;
  }
  function arete(m, f, g) { var A = m.F[f].v, B = m.F[g].v; for (var i = 0; i < A.length; i++) { var a = A[i], b = A[(i + 1) % A.length]; if (B.indexOf(a) >= 0 && B.indexOf(b) >= 0) return [a, b]; } return null; }
  function voisins(m) { var V = m.F.map(function () { return []; }); m.E.forEach(function (e) { if (e.f.length === 2) { V[e.f[0]].push(e.f[1]); V[e.f[1]].push(e.f[0]); } }); return V; }
  function arbreAuHasard(m, racine) {                       // parcours en largeur, voisins dans un ordre tiré au sort
    var V = voisins(m), par = m.F.map(function () { return null; }), file = [racine]; par[racine] = -1;
    while (file.length) { var f = file.splice(Math.floor(hasard() * file.length), 1)[0]; melange(V[f]).forEach(function (g) { if (par[g] === null) { par[g] = f; file.push(g); } }); }
    return par;
  }
  /* chevauchement de deux polygones convexes du patron (axes séparateurs) ; un bord commun ne compte pas */
  function chevauche(A, B) {
    var axes = [];
    [A, B].forEach(function (P) { for (var i = 0; i < P.length; i++) { var a = P[i], b = P[(i + 1) % P.length]; axes.push([a[1] - b[1], b[0] - a[0]]); } });
    for (var k = 0; k < axes.length; k++) {
      var ax = axes[k], L = Math.sqrt(ax[0] * ax[0] + ax[1] * ax[1]) || 1, mn1 = 1e9, mx1 = -1e9, mn2 = 1e9, mx2 = -1e9;
      A.forEach(function (p) { var s = (p[0] * ax[0] + p[1] * ax[1]) / L; mn1 = Math.min(mn1, s); mx1 = Math.max(mx1, s); });
      B.forEach(function (p) { var s = (p[0] * ax[0] + p[1] * ax[1]) / L; mn2 = Math.min(mn2, s); mx2 = Math.max(mx2, s); });
      if (mx1 <= mn2 + 1e-6 || mx2 <= mn1 + 1e-6) return false;
    }
    return true;
  }
  function patronSansChevauchement(net) { for (var i = 0; i < net.faces.length; i++) for (var j = i + 1; j < net.faces.length; j++) if (chevauche(net.faces[i].p, net.faces[j].p)) return false; return true; }

  /* patrons de cube sur quadrillage : cases [[i,j]] (i colonne, j ligne) */
  function netCases(cases) {
    var key = function (c) { return c[0] + ',' + c[1]; }, ix = {};
    cases.forEach(function (c, k) { ix[key(c)] = k; });
    var par = cases.map(function () { return null; }), ordre = [0]; par[0] = -1;
    for (var k = 0; k < ordre.length; k++) {
      var c = cases[ordre[k]];
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (dd) { var j = ix[key([c[0] + dd[0], c[1] + dd[1]])]; if (j !== undefined && par[j] === null) { par[j] = ordre[k]; ordre.push(j); } });
    }
    var net = { faces: [], par: [], ch: [], ang: [], sgn: [], src: [] }, pos = {};
    ordre.forEach(function (k, i) {
      pos[k] = i; var c = cases[k];
      net.faces.push({ p: [[c[0], c[1]], [c[0] + 1, c[1]], [c[0] + 1, c[1] + 1], [c[0], c[1] + 1]], g: 'c', cell: k });
      net.src.push(k);
      if (par[k] < 0) { net.par.push(-1); net.ch.push(null); net.ang.push(0); return; }
      var p = cases[par[k]], dx = c[0] - p[0], dy = c[1] - p[1], A, B;
      if (dx === 1) { A = [c[0], c[1]]; B = [c[0], c[1] + 1]; } else if (dx === -1) { A = [p[0], p[1]]; B = [p[0], p[1] + 1]; }
      else if (dy === 1) { A = [c[0], c[1]]; B = [c[0] + 1, c[1]]; } else { A = [p[0], p[1]]; B = [p[0] + 1, p[1]]; }
      net.par.push(pos[par[k]]); net.ch.push([A, B]); net.ang.push(Math.PI / 2);
    });
    return net;
  }
  function connexe(cases) { if (!cases.length) return false; var n = netCases(cases); return n.faces.length === cases.length; }
  /* pliage simulé : chaque case va sur une face du cube ; patron valable si les 6 faces sont distinctes */
  function plierCases(cases) {
    var net = netCases(cases); if (net.faces.length !== cases.length) return { ok: false, faces: [] };
    var F = plier(net, 1), cle = {}, faces = [], dbl = [];
    F.forEach(function (pts, i) {
      var c = centre(pts), k = [Math.round(c[0] * 2), Math.round(c[1] * 2), Math.round(c[2] * 2)].join(',');
      faces[net.faces[i].cell] = k; if (cle[k] !== undefined) dbl.push(net.faces[i].cell, cle[k]); else cle[k] = net.faces[i].cell;
    });
    return { ok: cases.length === 6 && !dbl.length, faces: faces, doubles: dbl, net: net };
  }
  function normCases(cs) { var mx = Math.min.apply(null, cs.map(function (c) { return c[0]; })), my = Math.min.apply(null, cs.map(function (c) { return c[1]; })); return cs.map(function (c) { return [c[0] - mx, c[1] - my]; }); }
  function hexominoAuHasard() {
    var cs = [[0, 0]], key = function (c) { return c[0] + ',' + c[1]; }, S = { '0,0': 1 };
    while (cs.length < 6) {
      var c = pick(cs), dd = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]), nc = [c[0] + dd[0], c[1] + dd[1]];
      if (!S[key(nc)]) { S[key(nc)] = 1; cs.push(nc); }
    }
    return normCases(cs);
  }
  function bloc22(cs) { var S = {}; cs.forEach(function (c) { S[c[0] + ',' + c[1]] = 1; }); return cs.some(function (c) { return S[(c[0] + 1) + ',' + c[1]] && S[c[0] + ',' + (c[1] + 1)] && S[(c[0] + 1) + ',' + (c[1] + 1)]; }); }
  /* tourner / retourner un ensemble de cases */
  function transformer(cs, k, miroir) { return normCases(cs.map(function (c) { var x = miroir ? -c[0] : c[0], y = c[1]; for (var i = 0; i < k; i++) { var t = x; x = -y; y = t; } return [x, y]; })); }
  /* tous les hexominos (positions fixes), triés en patrons de cube et non-patrons par pliage simulé */
  function canon(cs) { return normCases(cs).map(function (c) { return c[0] + ',' + c[1]; }).sort().join(';'); }
  function tousHexominos() {
    var niveau = { '0,0': [[0, 0]] };
    for (var n = 1; n < 6; n++) {
      var suiv = {};
      Object.keys(niveau).forEach(function (k) {
        var cs = niveau[k], S = {}; cs.forEach(function (c) { S[c[0] + ',' + c[1]] = 1; });
        cs.forEach(function (c) { [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (dd) {
          var nc = [c[0] + dd[0], c[1] + dd[1]]; if (S[nc[0] + ',' + nc[1]]) return;
          var t = normCases(cs.concat([nc])), kk = canon(t); if (!suiv[kk]) suiv[kk] = t;
        }); });
      });
      niveau = suiv;
    }
    return Object.keys(niveau).map(function (k) { return niveau[k]; });
  }
  var HEXA = null;
  function hexas() {
    if (HEXA) return HEXA;
    var oui = [], non = [];
    tousHexominos().forEach(function (cs) { (plierCases(cs).ok ? oui : non).push(cs); });
    HEXA = { oui: oui, non: non }; return HEXA;
  }

  window.CK3 = {
    hasard: hasard, semer: semer, ri: ri, pick: pick, melange: melange, pile: pile,
    add: add, sub: sub, mul: mul, dot: dot, cross: cross, len: len, unit: unit, centre: centre,
    mId: mId, mMul: mMul, mApp: mApp, mRot: mRot, normale: normale, vers3: vers3,
    pave: pave, prisme: prisme, pyramide: pyramide, cylindre: cylindre, cone: cone, regulier: regulier, centrer: centrer, finir: finir,
    camera: camera, proj: proj, el: el, f2: f2, pts2: pts2, couleur: couleur, ombre: ombre, dessiner: dessiner, rayon: rayon, cercle3: cercle3,
    CAV: CAV, cav: cav, cavVisible: cavVisible, cavCachees: cavCachees,
    plier: plier, boite: boite, deplier: deplier, arbreAuHasard: arbreAuHasard, voisins: voisins, patronSansChevauchement: patronSansChevauchement, chevauche: chevauche,
    netCases: netCases, plierCases: plierCases, connexe: connexe, hexominoAuHasard: hexominoAuHasard, bloc22: bloc22, transformer: transformer, normCases: normCases, hexas: hexas, canon: canon
  };
}());
