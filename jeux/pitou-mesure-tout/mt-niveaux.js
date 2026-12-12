/* mt-niveaux.js — Pitou mesure tout : les 17 niveaux, rangés par chapitre.
   Chaque niveau ne mobilise QUE les notions et les écritures de son cours :
     6e M1 Longueurs et périmètres, M2 Aires, M3 Volumes, M4 Durées (programme de 6e 2025, BO n° 16 du 17 avril 2025) ;
     4e C Grandeurs et mesures (cycle 4 2026, BO n° 10 du 5 mars 2026) : aires et volumes usuels, pyramide et cône,
     contenances, grandeurs quotients (vitesses, débits).
   Écarts volontaires par rapport à l'inventaire (coord/PI-JEUX-CAPYTALE.md), faute de place dans le cours : en 6e M2, pas d'aire du
   triangle rectangle ni du disque (cours : carré et rectangle seulement) ; en 6e M3, pas de litre (cours : cm³ seulement).
   Une question : { type, w (manipulation), consigne, aide, verifier(rep) → { ok, why }, solution, … données du dessin }. */
(function () {
  'use strict';
  var P = window.PJ, Q = P.Q, dec = P.dec, fmt = P.fmt, ri = P.ri, pick = P.pick, melange = P.melange, m = P.m, MT = window.MT,
    plan = MT.plan, txt = MT.txt, uH = MT.uH, f1 = MT.f1, codage = MT.codage, PPM = MT.PPM;
  function kpi(c) { var t = String(fmt(c)); return t === '1' ? 'π' : t + 'π'; }   // « π » et non « 1π »
  var PI = Math.PI;
  function nb(s) { return P.lireNb(s); }
  function vaut(s, q) { var x = nb(s); return !!(x && !x.pi && x.q.eq(q)); }
  function vautPi(s, q) { var x = nb(s); return !!(x && x.pi && x.q.eq(q)); }
  function d1(a, b) { return Q(ri(Math.round(a * 10), Math.round(b * 10)), 10); }                   // décimal à 1 chiffre après la virgule, entre a et b
  function p10(k) { return k >= 0 ? Q(Math.pow(10, k)) : Q(1, Math.pow(10, -k)); }
  function sol(h, calc) { return 'La réponse&#8239;: <b>' + h + '</b>' + (calc ? '. ' + calc : '.'); }
  function X(a, b) { return a + ' × ' + b; }
  function angleDroit(x, y, sx, sy) { return '<path class="mt-angle" d="M' + (x + sx * 10) + ' ' + y + 'V' + (y + sy * 10) + 'H' + x + '"/>'; }
  function dsum(t) { return t.reduce(function (a, b) { return a.add(b); }, Q(0)); }
  function presMilieu(x, k) { return P.presDuMilieu(x, k); }
  var MOT_K = { 0: 'à l’unité', 1: 'au dixième', 2: 'au centième' };

  /* ======================= 6e M1 : Longueurs et périmètres ======================= */
  var UL = ['km', 'hm', 'dam', 'm', 'dm', 'cm', 'mm'], NOM_UL = { km: 'kilomètre', hm: 'hectomètre', dam: 'décamètre', m: 'mètre', dm: 'décimètre', cm: 'centimètre', mm: 'millimètre' };

  function n1() {                                  // mesurer ou tracer à la règle
    if (P.hasard() < 0.55) {
      var mm = ri(24, 92), xA = ri(16, Math.floor(360 - 16 - mm * PPM - 14)), off = (P.hasard() < 0.5 ? -1 : 1) * ri(9, 30), unite = pick(['cm', 'mm']);
      var x0 = Math.max(-10, Math.min(250, xA + off * PPM));
      if (Math.abs(x0 - xA) < 8 * PPM) x0 = xA + 12 * PPM;
      var Lq = unite === 'cm' ? Q(mm, 10) : Q(mm);
      return {
        type: 'mesurer', w: 'regle', mode: 'mesurer', mm: mm, xA: xA, x0: x0, unite: unite,
        consigne: ['Fais glisser la règle pour mettre son <b>0</b> sur le point A, puis mesure le segment [AB] <b>en ' + unite + '</b>.'],
        aide: 'Le 0 de la règle se place sur A. Lis la graduation sous B&#8239;: les grands traits sont les centimètres, les petits les millimètres. 1&nbsp;cm = 10&nbsp;mm, donc 6&nbsp;cm et 4&nbsp;mm = 6,4&nbsp;cm = 64&nbsp;mm. La loupe t’aide à lire.',
        verifier: function (r) {
          var x = nb(r.v); if (!x || x.pi) return { ok: false, why: 'Écris seulement un nombre.' };
          if (x.q.eq(Lq)) return { ok: true };
          var enMm = unite === 'cm' ? x.q.mul(10) : x.q, lu = mm - (r.x0mm || 0);
          if (unite === 'cm' && x.q.eq(Q(mm))) return { ok: false, why: 'Tu as donné la longueur en millimètres (' + mm + '&nbsp;mm). On la demande en cm&#8239;: ' + mm + '&nbsp;mm = ' + uH(Lq, 'cm') + ', car 10&nbsp;mm = 1&nbsp;cm.' };
          if (unite === 'mm' && x.q.eq(Q(mm, 10))) return { ok: false, why: 'Tu as donné la longueur en centimètres. On la demande en mm&#8239;: ' + uH(Q(mm, 10), 'cm') + ' = ' + mm + '&nbsp;mm, car 1&nbsp;cm = 10&nbsp;mm.' };
          if (Math.abs(r.x0mm || 0) >= 1 && Math.abs(enMm.val() - lu) <= 1.01) return { ok: false, why: 'Le <b>0</b> de la règle n’était pas sur A&#8239;: tu as lu la graduation sous B, mais la mesure commence au 0. Place d’abord le 0 de la règle sur A.' };
          return { ok: false, why: 'Compte les centimètres entiers, puis les millimètres (les petits traits)&#8239;: [AB] mesure ' + Math.floor(mm / 10) + '&nbsp;cm et ' + (mm % 10) + '&nbsp;mm.' };
        },
        solution: sol('AB = ' + uH(Lq, unite), Math.floor(mm / 10) + '&nbsp;cm et ' + (mm % 10) + '&nbsp;mm, soit ' + mm + '&nbsp;mm = ' + uH(Q(mm, 10), 'cm'))
      };
    }
    var cible = ri(18, 98), enCm = P.hasard() < 0.6, dep = cible > 55 ? ri(6, 20) : ri(70, 104);
    var dit = enCm ? uH(Q(cible, 10), 'cm') : cible + '&nbsp;mm';
    return {
      type: 'tracer', w: 'regle', mode: 'tracer', mm: cible, xA: 24, depart: dep,
      consigne: ['Étire le ruban depuis A pour tracer un segment [AB] de ' + m(dit) + '. Fais glisser le point B (ou utilise − et +).'],
      aide: 'Le point A est sur le 0 de la règle. ' + (enCm ? uH(Q(cible, 10), 'cm') + ', c’est ' + Math.floor(cible / 10) + '&nbsp;cm et ' + (cible % 10) + '&nbsp;mm' : cible + '&nbsp;mm, c’est ' + Math.floor(cible / 10) + '&nbsp;cm et ' + (cible % 10) + '&nbsp;mm') + '&#8239;: va jusqu’au ' + Math.floor(cible / 10) + ', puis avance de ' + (cible % 10) + ' petite' + (cible % 10 > 1 ? 's' : '') + ' graduation' + (cible % 10 > 1 ? 's' : '') + '.',
      verifier: function (r) {
        if (r.mm === cible) return { ok: true };
        var e = r.mm - cible;
        if (Math.abs(e) === 10) return { ok: false, why: 'Ton segment mesure ' + fmt(Q(r.mm, 10)) + '&nbsp;cm&#8239;: tu as ' + (e > 0 ? 'dépassé' : 'raté') + ' d’un centimètre entier. Repère bien le nombre de centimètres sur la règle.' };
        return { ok: false, why: 'Ton segment mesure ' + r.mm + '&nbsp;mm = ' + fmt(Q(r.mm, 10)) + '&nbsp;cm. Il fallait ' + Math.floor(cible / 10) + '&nbsp;cm et ' + (cible % 10) + '&nbsp;mm&#8239;: ' + (e > 0 ? 'il est trop long de ' : 'il manque ') + Math.abs(e) + '&nbsp;mm.' };
      },
      solution: sol('le point B sur la graduation ' + fmt(Q(cible, 10)) + ' (' + cible + '&nbsp;mm)')
    };
  }

  var OBJETS = [['l’épaisseur d’une pièce de monnaie', 'mm'], ['la longueur d’une fourmi', 'mm'], ['la longueur d’un crayon', 'cm'], ['la longueur d’une cuillère', 'cm'],
    ['la hauteur d’une porte', 'm'], ['la longueur d’un terrain de football', 'm'], ['la hauteur d’un immeuble', 'm'], ['la distance entre deux villes', 'km'], ['la longueur d’un fleuve', 'km'], ['la longueur d’un marathon', 'km']];
  function n2() {                                  // convertir des longueurs dans le tableau
    if (P.hasard() < 0.2) {
      var o = pick(OBJETS), it = ['mm', 'cm', 'm', 'km'];
      return {
        type: 'unite-adaptee', w: 'choix', items: it.map(function (u) { return { h: u }; }), bon: it.indexOf(o[1]),
        consigne: ['Quelle unité est la plus adaptée pour exprimer ' + m(o[0]) + '&#8239;?'],
        aide: 'Pense à un ordre de grandeur&#8239;: 1&nbsp;mm est l’épaisseur d’un trait de crayon, 1&nbsp;cm la largeur d’un doigt, 1&nbsp;m un grand pas, 1&nbsp;km environ 10 minutes de marche.',
        verifier: function (i) { return i === it.indexOf(o[1]) ? { ok: true } : { ok: false, why: 'Avec le ' + NOM_UL[it[i]] + ', le nombre serait ' + (it.indexOf(o[1]) > i ? 'très petit' : 'très grand') + ' (' + (it.indexOf(o[1]) > i ? 'à virgule, plein de zéros' : 'des milliers ou plus') + '). Le ' + NOM_UL[o[1]] + ' donne un nombre simple.' }; },
        solution: sol(o[1])
      };
    }
    var s, t, D, u, val, essais = 0;
    do {
      s = P.hasard() < 0.45 ? 3 : ri(0, 6);
      do { t = P.hasard() < 0.4 && s !== 3 ? 3 : ri(0, 6); } while (t === s);
      var I = pick([1, ri(1, 9), ri(10, 99), ri(100, 999), 0]), F = pick(['', '', String(ri(1, 9)), String(ri(1, 9)) + String(ri(1, 9)), '0' + String(ri(1, 9))]);
      if (I === 0 && !F) F = String(ri(1, 9)) + String(ri(1, 9));
      D = String(I) + F; u = String(I).length - 1;
      val = dec(String(I) + (F ? '.' + F : ''));
      essais++;
    } while ((s - u < 0 || s - u + D.length - 1 > 6 || val.n === 0) && essais < 200);
    var res = val.mul(p10(t - s)), envers = val.mul(p10(s - t)), c0b = s - u, c0d;
    do { c0d = ri(0, 7 - D.length); } while (c0d === c0b && 7 - D.length > 0);
    return {
      type: 'convertir', w: 'conv', unites: UL, chiffres: D, u: u, de: s, vers: t, c0depart: c0d,
      consigne: ['Convertis ' + m(fmt(val) + '&nbsp;' + UL[s]) + ' en <b>' + UL[t] + '</b>.'],
      aide: 'Le chiffre des unités de ' + fmt(val) + ' est <b>' + D[u] + '</b>&#8239;: place-le dans la colonne ' + UL[s] + '. Le chiffre de la colonne ' + UL[t] + ' devient le chiffre des unités, donc la virgule se pose juste après cette colonne. Entre deux unités qui se suivent, on multiplie ou on divise par 10.',
      verifier: function (r) {
        if (vaut(r.v, res)) return { ok: true };
        if (r.c0 !== c0b) return { ok: false, why: 'Le chiffre des unités de ' + fmt(val) + ' est <b>' + D[u] + '</b>&#8239;: il doit être dans la colonne <b>' + UL[s] + '</b> (l’unité de départ). Fais d’abord glisser le nombre.' };
        if (vaut(r.v, envers)) return { ok: false, why: 'Tu es parti dans le mauvais sens&#8239;: le ' + NOM_UL[UL[t]] + ' est une unité plus ' + (t > s ? 'petite' : 'grande') + ' que le ' + NOM_UL[UL[s]] + ', donc le nombre doit devenir plus ' + (t > s ? 'grand' : 'petit') + '.' };
        return { ok: false, why: 'La virgule se pose juste après la colonne de l’unité voulue, <b>' + UL[t] + '</b>&#8239;: le chiffre de cette colonne devient le chiffre des unités.' };
      },
      solution: sol(fmt(val) + '&nbsp;' + UL[s] + ' = ' + fmt(res) + '&nbsp;' + UL[t], (t > s ? 'on multiplie par ' : 'on divise par ') + fmt(p10(Math.abs(t - s))))
    };
  }

  /* --- figures pour le périmètre --- */
  var SOUS = { cm: 'mm', dm: 'cm', m: 'dm' };
  function etiquette(a, b, cen, s) {               // étiquette posée à l'extérieur du côté [ab] (plus loin si le côté est penché)
    var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
    if ((mx - cen[0]) * nx + (my - cen[1]) * ny < 0) { nx = -nx; ny = -ny; }
    var o = 15 + Math.abs(nx) * 24;
    return txt(mx + nx * o, my + ny * o + 5, s, { r: 'lab' });
  }
  function centre(pts) { var x = 0, y = 0; pts.forEach(function (p) { x += p[0]; y += p[1]; }); return [x / pts.length, y / pts.length]; }
  function figPerimetre() {
    var t = pick(['tri', 'quad', 'plaque', 'maison']), u = pick(['cm', 'dm', 'm']), cotes = [], inter = [], pts, vals = [], H = 200;
    function lab(v, sous) { return sous ? fmt(v.mul(10)) + '&nbsp;' + SOUS[u] : fmt(v) + '&nbsp;' + u; }
    if (t === 'tri' || t === 'quad') {
      pts = t === 'tri' ? [[ri(30, 70), ri(150, 180)], [ri(260, 320), ri(150, 185)], [ri(120, 220), ri(25, 55)]]
        : [[ri(30, 60), ri(150, 180)], [ri(250, 320), ri(160, 185)], [ri(270, 330), ri(30, 70)], [ri(60, 130), ri(25, 60)]];
      var Lg = pts.map(function (p, i) { var q = pts[(i + 1) % pts.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]); }), mx = Math.max.apply(null, Lg), k = ri(5, 9) / mx;
      vals = Lg.map(function (l) { return Q(Math.max(1, Math.round(l * k * 10)), 10); });
      var sousI = P.hasard() < 0.45 ? ri(0, pts.length - 1) : -1, cen = centre(pts);
      pts.forEach(function (p, i) { var q = pts[(i + 1) % pts.length]; cotes.push({ a: p, b: q, v: vals[i], lab: etiquette(p, q, cen, lab(vals[i], i === sousI)), sous: i === sousI }); });
    } else if (t === 'plaque') {
      var sq = 120, bx = ri(70, 120), x0 = 40, y0 = 180, s1 = d1(1, 4), b1 = Q(Math.round(s1.val() * bx / sq * 10) || 1, 10), ob = Q(Math.round(Math.hypot(s1.val(), b1.val()) * 10), 10);
      pts = [[x0, y0], [x0 + sq, y0], [x0 + sq + bx, y0], [x0 + sq, y0 - sq], [x0, y0 - sq]];
      var c2 = centre(pts), labI = ri(0, 2), sousP = P.hasard() < 0.35;
      var sqSides = [[pts[0], pts[1]], [pts[3], pts[4]], [pts[4], pts[0]]];
      cotes.push({ a: pts[0], b: pts[1], v: s1, code: 1, lab: labI === 0 ? etiquette(pts[0], pts[1], c2, lab(s1)) : '' });
      cotes.push({ a: pts[1], b: pts[2], v: b1, lab: etiquette(pts[1], pts[2], c2, lab(b1, sousP)), sous: sousP });
      cotes.push({ a: pts[2], b: pts[3], v: ob, lab: etiquette(pts[2], pts[3], c2, lab(ob)) });
      cotes.push({ a: pts[3], b: pts[4], v: s1, code: 1, lab: labI === 1 ? etiquette(pts[3], pts[4], c2, lab(s1)) : '' });
      cotes.push({ a: pts[4], b: pts[0], v: s1, code: 1, lab: labI === 2 ? etiquette(pts[4], pts[0], c2, lab(s1)) : '' });
      inter.push({ a: pts[1], b: pts[3], v: s1, lab: P.hasard() < 0.5 ? txt(x0 + sq - 8, y0 - sq / 2 + 5, lab(s1), { r: 'lab-int', a: 'end' }) : '' });
      vals = sqSides;
    } else {
      var Lb = d1(3, 8), hm = d1(1.5, 4), rf = Q(Math.round((Lb.val() / 2 + 0.4 + P.hasard()) * 10), 10), X0 = 50, Y0 = 190, W = 260, Hh = Math.min(100, Math.round(W * hm.val() / Lb.val())), Ht = 60;
      pts = [[X0, Y0], [X0 + W, Y0], [X0 + W, Y0 - Hh], [X0 + W / 2, Y0 - Hh - Ht], [X0, Y0 - Hh]];
      var c3 = centre(pts), murLab = ri(0, 1), toitLab = ri(0, 1), sousM = P.hasard() < 0.35;
      cotes.push({ a: pts[0], b: pts[1], v: Lb, lab: etiquette(pts[0], pts[1], c3, lab(Lb)) });
      cotes.push({ a: pts[1], b: pts[2], v: hm, code: 1, lab: murLab === 0 ? etiquette(pts[1], pts[2], c3, lab(hm, sousM)) : '', sous: murLab === 0 && sousM });
      cotes.push({ a: pts[2], b: pts[3], v: rf, code: 2, lab: toitLab === 0 ? etiquette(pts[2], pts[3], c3, lab(rf)) : '' });
      cotes.push({ a: pts[3], b: pts[4], v: rf, code: 2, lab: toitLab === 1 ? etiquette(pts[3], pts[4], c3, lab(rf)) : '' });
      cotes.push({ a: pts[4], b: pts[0], v: hm, code: 1, lab: murLab === 1 ? etiquette(pts[4], pts[0], c3, lab(hm, sousM)) : '', sous: murLab === 1 && sousM });
      inter.push({ a: pts[4], b: pts[2], v: Lb, lab: P.hasard() < 0.5 ? txt(X0 + W / 2, Y0 - Hh + 20, lab(Lb), { r: 'lab-int' }) : '' });
    }
    return { pts: pts, cotes: cotes, inter: inter, unite: u, H: H, t: t };
  }
  function n3() {                                  // faire le tour d'une figure
    var F = figPerimetre(), u = F.unite, tot = dsum(F.cotes.map(function (k) { return k.v; }));
    var avecInt = F.inter.length ? tot.add(F.inter[0].v) : null;
    var sansCodes = dsum(F.cotes.filter(function (k) { return !k.code || k.lab; }).map(function (k) { return k.v; }));
    var sansConv = dsum(F.cotes.map(function (k) { return k.sous ? k.v.mul(10) : k.v; }));
    var termes = F.cotes.map(function (k) { return fmt(k.v); }).join(' + ');
    return {
      type: 'perimetre', w: 'contour', pts: F.pts, cotes: F.cotes, inter: F.inter, unite: u, H: F.H,
      consigne: ['Calcule le périmètre de cette figure, <b>en ' + u + '</b>.' + (F.t === 'plaque' || F.t === 'maison' ? ' Les côtés codés de la même façon ont la même longueur.' : '')],
      aide: 'Le périmètre est la longueur du <b>contour</b>&#8239;: touche chaque côté du bord, puis additionne leurs longueurs, toutes dans la même unité. Un segment à l’intérieur de la figure ne compte pas. 1&nbsp;' + u + ' = 10&nbsp;' + SOUS[u] + '.',
      verifier: function (r) {
        var x = nb(r.v); if (!x || x.pi) return { ok: false, why: 'Écris seulement un nombre.' };
        if (x.q.eq(tot)) return { ok: true };
        if (avecInt && x.q.eq(avecInt)) return { ok: false, why: 'Tu as compté le segment en pointillés&#8239;: il est <b>à l’intérieur</b> de la figure, il ne fait pas partie du contour.' };
        if (!sansCodes.eq(tot) && x.q.eq(sansCodes)) return { ok: false, why: 'Il manque des côtés&#8239;: les côtés codés de la même façon ont la même longueur, même s’il n’y a pas de nombre écrit dessus.' };
        if (!sansConv.eq(tot) && x.q.eq(sansConv)) return { ok: false, why: 'Une longueur est écrite en ' + SOUS[u] + '&#8239;: convertis-la en ' + u + ' avant d’additionner (10&nbsp;' + SOUS[u] + ' = 1&nbsp;' + u + ').' };
        return { ok: false, why: 'Fais le tour complet du contour en additionnant chaque côté une seule fois&#8239;: il y a ' + F.cotes.length + ' côtés.' };
      },
      solution: sol('P = ' + uH(tot, u), 'P = ' + termes + ' = ' + fmt(tot))
    };
  }

  function rectFig(Llab, llab, o) {
    o = o || {}; var x = 60, y = 40, w = o.w || 220, h = o.h || 110;
    var s = '<rect class="mt-surf" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"/>' + angleDroit(x, y, 1, 1) + angleDroit(x + w, y + h, -1, -1).replace('M' + (x + w - 10), 'M' + (x + w - 10));
    s += '<path class="mt-angle" d="M' + (x + w - 10) + ' ' + y + 'V' + (y + 10) + 'H' + (x + w) + '"/><path class="mt-angle" d="M' + x + ' ' + (y + h - 10) + 'H' + (x + 10) + 'V' + (y + h) + '"/>';
    if (o.carre) s += codage(x, y, x + w, y, 1) + codage(x + w, y, x + w, y + h, 1) + codage(x, y + h, x + w, y + h, 1) + codage(x, y, x, y + h, 1);
    if (Llab) s += txt(x + w / 2, y - 10, Llab, { r: 'cote', k: 'L' });
    if (llab) s += txt(x - 10, y + h / 2 + 5, llab, { r: 'cote', k: 'l', a: 'end' });
    return plan(360, h + 70, s, 'pj-plan--libre');
  }
  function n4() {                                  // carré, rectangle, côté manquant
    var k = pick(['rect', 'rect', 'carre', 'tri', 'larg']), u = pick(['cm', 'm', 'dm']);
    if (k === 'rect') {
      var L = d1(3, 12), l = d1(1, Math.min(8, L.val() - 0.5)), sousR = P.hasard() < 0.35, Pq = L.add(l).mul(2);
      return {
        type: 'perim-rect', w: 'pave', fig: rectFig(uH(L, u), sousR ? fmt(l.mul(10)) + '&nbsp;' + SOUS[u] : uH(l, u), { w: 230, h: Math.max(50, Math.min(120, Math.round(230 * l.val() / L.val()))) }), avant: 'P =', apres: u,
        consigne: ['Calcule le périmètre de ce rectangle, <b>en ' + u + '</b>.'],
        aide: 'Rectangle&#8239;: P = L + ℓ + L + ℓ = 2 × L + 2 × ℓ. Les deux longueurs doivent être dans la même unité (1&nbsp;' + u + ' = 10&nbsp;' + SOUS[u] + ').',
        verifier: function (r) {
          if (vaut(r.v, Pq)) return { ok: true };
          var x = nb(r.v); if (!x) return { ok: false, why: 'Écris un nombre.' };
          if (x.q.eq(L.add(l))) return { ok: false, why: 'Tu n’as fait qu’un demi-tour&#8239;: L + ℓ. Le contour du rectangle passe par 2 longueurs et 2 largeurs.' };
          if (x.q.eq(L.mul(l))) return { ok: false, why: 'Tu as multiplié L par ℓ&#8239;: c’est l’<b>aire</b>, pas le périmètre. Le périmètre est la longueur du contour.' };
          if (sousR && x.q.eq(L.add(l.mul(10)).mul(2))) return { ok: false, why: 'La largeur est écrite en ' + SOUS[u] + '&#8239;: convertis-la d’abord en ' + u + ' (' + fmt(l.mul(10)) + '&nbsp;' + SOUS[u] + ' = ' + uH(l, u) + ').' };
          return { ok: false, why: 'Applique la formule P = 2 × L + 2 × ℓ avec L = ' + uH(L, u) + ' et ℓ = ' + uH(l, u) + '.' };
        },
        solution: sol('P = ' + uH(Pq, u), 'P = 2 × ' + fmt(L) + ' + 2 × ' + fmt(l) + ' = ' + fmt(L.mul(2)) + ' + ' + fmt(l.mul(2)) + ' = ' + fmt(Pq))
      };
    }
    if (k === 'carre') {
      var c = d1(1, 9), Pc = c.mul(4);
      return {
        type: 'perim-carre', w: 'pave', fig: rectFig(uH(c, u), '', { w: 120, h: 120, carre: true }), avant: 'P =', apres: u,
        consigne: ['Calcule le périmètre de ce carré, <b>en ' + u + '</b>.'],
        aide: 'Carré de côté c&#8239;: P = c + c + c + c = 4 × c.',
        verifier: function (r) {
          if (vaut(r.v, Pc)) return { ok: true };
          var x = nb(r.v); if (x && x.q.eq(c.mul(c))) return { ok: false, why: 'c × c donne l’<b>aire</b> du carré. Le périmètre, c’est le tour&#8239;: 4 côtés de ' + uH(c, u) + '.' };
          if (x && x.q.eq(c.mul(2))) return { ok: false, why: 'Un carré a 4 côtés, pas 2&#8239;: P = 4 × c.' };
          return { ok: false, why: 'Le carré a 4 côtés de même longueur&#8239;: P = 4 × ' + fmt(c) + '.' };
        },
        solution: sol('P = ' + uH(Pc, u), 'P = 4 × ' + fmt(c) + ' = ' + fmt(Pc))
      };
    }
    if (k === 'tri') {
      var a = d1(2, 9), b = d1(2, 9), cc = d1(Math.abs(a.val() - b.val()) + 0.5, Math.min(9.5, a.val() + b.val() - 0.5)), Pt = a.add(b).add(cc), nm = pick([['A', 'B', 'C'], ['E', 'F', 'G'], ['R', 'S', 'T']]);
      var pts = [[60, 170], [300, 175], [190, 40]], cen = centre(pts);
      var s = '<polygon class="mt-surf" points="' + pts.map(function (p) { return p.join(','); }).join(' ') + '"/>' + txt(48, 186, nm[2], { cls: 'mt-nom' }) + txt(314, 190, nm[1], { cls: 'mt-nom' }) + txt(190, 30, nm[0], { cls: 'mt-nom' }) +
        etiquette(pts[0], pts[1], cen, uH(b, u)) + etiquette(pts[1], pts[2], cen, uH(a, u)) + etiquette(pts[2], pts[0], cen, '?');
      return {
        type: 'cote-manquant', w: 'pave', fig: plan(360, 210, s, 'pj-plan--libre'), avant: nm[0] + nm[2] + ' =', apres: u,
        consigne: ['Le périmètre du triangle ' + nm.join('') + ' est ' + m(uH(Pt, u)) + '. On sait que ' + nm[0] + nm[1] + ' = ' + m(uH(a, u)) + ' et ' + nm[1] + nm[2] + ' = ' + m(uH(b, u)) + '. Trouve la longueur ' + nm[0] + nm[2] + '.'],
        aide: nm[0] + nm[1] + ' + ' + nm[1] + nm[2] + ' + ' + nm[0] + nm[2] + ' = ' + fmt(Pt) + '. Calcule d’abord ' + nm[0] + nm[1] + ' + ' + nm[1] + nm[2] + ', puis cherche ce qu’il manque pour arriver à ' + fmt(Pt) + '.',
        verifier: function (r) {
          if (vaut(r.v, cc)) return { ok: true };
          var x = nb(r.v); if (x && x.q.eq(Pt.add(a).add(b))) return { ok: false, why: 'Le périmètre contient déjà les trois côtés&#8239;: il faut <b>retirer</b> ' + nm[0] + nm[1] + ' et ' + nm[1] + nm[2] + ' de ' + fmt(Pt) + ', pas les ajouter.' };
          return { ok: false, why: nm[0] + nm[1] + ' + ' + nm[1] + nm[2] + ' = ' + fmt(a.add(b)) + '&#8239;; il reste ' + fmt(Pt) + ' − ' + fmt(a.add(b)) + ' pour ' + nm[0] + nm[2] + '.' };
        },
        solution: sol(nm[0] + nm[2] + ' = ' + uH(cc, u), fmt(Pt) + ' − (' + fmt(a) + ' + ' + fmt(b) + ') = ' + fmt(Pt) + ' − ' + fmt(a.add(b)) + ' = ' + fmt(cc))
      };
    }
    var L2 = d1(4, 12), l2 = d1(1, Math.min(8, L2.val() - 0.5)), P2 = L2.add(l2).mul(2);
    return {
      type: 'largeur', w: 'pave', fig: rectFig(uH(L2, u), '?', { w: 230, h: Math.max(50, Math.min(120, Math.round(230 * l2.val() / L2.val()))) }), avant: 'ℓ =', apres: u,
      consigne: ['Ce rectangle a un périmètre de ' + m(uH(P2, u)) + ' et une longueur de ' + m(uH(L2, u)) + '. Quelle est sa largeur ℓ&#8239;?'],
      aide: 'P = 2 × L + 2 × ℓ. Retire d’abord les deux longueurs du périmètre&#8239;: il reste les deux largeurs.',
      verifier: function (r) {
        if (vaut(r.v, l2)) return { ok: true };
        var x = nb(r.v); if (x && x.q.eq(P2.sub(L2.mul(2)))) return { ok: false, why: 'Après avoir retiré les deux longueurs, il reste <b>deux</b> largeurs&#8239;: divise encore par 2.' };
        if (x && x.q.eq(P2.sub(L2))) return { ok: false, why: 'Le contour contient <b>deux</b> longueurs&#8239;: retire 2 × ' + fmt(L2) + ' = ' + fmt(L2.mul(2)) + '.' };
        return { ok: false, why: fmt(P2) + ' − 2 × ' + fmt(L2) + ' = ' + fmt(P2.sub(L2.mul(2))) + '&#8239;: c’est la somme des deux largeurs.' };
      },
      solution: sol('ℓ = ' + uH(l2, u), '(' + fmt(P2) + ' − 2 × ' + fmt(L2) + ') ÷ 2 = ' + fmt(P2.sub(L2.mul(2))) + ' ÷ 2 = ' + fmt(l2))
    };
  }

  /* --- le cercle et π --- */
  function cercleFig(v, quoi, u) {
    var cx = 180, cy = 105, r = 80, s = '<circle class="mt-surf" cx="' + cx + '" cy="' + cy + '" r="' + r + '"/><circle class="mt-pt" cx="' + cx + '" cy="' + cy + '" r="3.5"/>';
    if (quoi === 'd') s += '<path class="mt-rayon" d="M' + (cx - r) + ' ' + cy + 'H' + (cx + r) + '"/>' + txt(cx, cy - 10, uH(v, u), { r: 'cote', k: 'd' });
    else s += '<path class="mt-rayon" d="M' + cx + ' ' + cy + 'L' + f1(cx + r * 0.71) + ' ' + f1(cy + r * 0.71) + '"/>' + txt(cx + 34, cy + 22, uH(v, u), { r: 'cote', k: 'r', a: 'start' });
    return plan(360, 210, s, 'pj-plan--libre');
  }
  function approx(coef, k, plus) {                // valeurs approchées acceptées : avec la touche π et avec 3,14
    plus = plus || Q(0); var v = coef.val() * PI + plus.val(), w = coef.val() * 3.14 + plus.val();
    if (presMilieu(v, k) || presMilieu(w, k)) return null;
    var a = P.arrondi(v, k), b = P.arrondi(w, k); return { pi: a, t: b };
  }
  function n5() {                                  // le cercle et π
    var k = pick(['exd', 'exr', 'apd', 'apr', 'stade', 'demi']), u = pick(['cm', 'm']);
    if (k === 'exd' || k === 'exr') {
      var v = P.hasard() < 0.7 ? Q(ri(2, 20)) : d1(1, 9), coef = k === 'exd' ? v : v.mul(2);
      return {
        type: 'cercle-exact', w: 'pave', fig: cercleFig(v, k === 'exd' ? 'd' : 'r', u), avant: 'P =', apres: u, pi: true,
        consigne: ['Donne la <b>valeur exacte</b> du périmètre de ce cercle de ' + (k === 'exd' ? 'diamètre ' : 'rayon ') + m(uH(v, u)) + '. (Utilise la touche π.)'],
        aide: 'P = π × d ou P = 2 × π × r (car d = 2 × r). La valeur exacte garde la lettre π&#8239;: par exemple π × 5 s’écrit 5π.',
        verifier: function (r) {
          var x = nb(r.v); if (!x) return { ok: false, why: 'Écris un nombre suivi de π, par exemple 5π.' };
          if (x.pi && x.q.eq(coef)) return { ok: true };
          if (!x.pi) return { ok: false, why: 'On demande la <b>valeur exacte</b>&#8239;: garde π dans le résultat (' + kpi(coef) + '), sans le remplacer par une valeur approchée.' };
          if (k === 'exr' && x.q.eq(v)) return { ok: false, why: 'Tu as utilisé le rayon comme si c’était le diamètre. Le diamètre vaut 2 × ' + fmt(v) + ' = ' + fmt(coef) + '&#8239;: P = π × ' + fmt(coef) + '.' };
          if (k === 'exd' && x.q.eq(v.mul(2))) return { ok: false, why: 'Tu as pris le diamètre pour un rayon. Avec le diamètre, P = π × d = π × ' + fmt(v) + '.' };
          return { ok: false, why: 'P = ' + (k === 'exd' ? 'π × ' + fmt(v) : '2 × π × ' + fmt(v)) + ' = ' + kpi(coef) + '.' };
        },
        solution: sol('P = ' + kpi(coef) + '&nbsp;' + u, k === 'exd' ? 'π × ' + fmt(v) : '2 × π × ' + fmt(v))
      };
    }
    var vv, cf, plus = Q(0), kk = pick([1, 2]), fig, quoi, A, cons, calc;
    for (var e = 0; e < 50; e++) {
      if (k === 'apd' || k === 'apr') { vv = P.hasard() < 0.6 ? Q(ri(2, 20)) : d1(1, 12); cf = k === 'apd' ? vv : vv.mul(2); plus = Q(0); }
      else if (k === 'stade') { vv = Q(ri(2, 8)); var Ls = d1(3, 9); cf = vv; plus = Ls.mul(2); quoi = Ls; }
      else { vv = Q(ri(2, 16)); cf = vv.div(2); plus = vv; }
      A = approx(cf, kk, plus); if (A) break;
    }
    if (k === 'apd' || k === 'apr') {
      fig = cercleFig(vv, k === 'apd' ? 'd' : 'r', u);
      cons = 'Donne une valeur approchée <b>' + MOT_K[kk] + '</b> du périmètre de ce cercle de ' + (k === 'apd' ? 'diamètre ' : 'rayon ') + m(uH(vv, u)) + '.';
      calc = (k === 'apd' ? 'π × ' + fmt(vv) : '2 × π × ' + fmt(vv)) + ' = ' + kpi(cf) + ' ≈ ' + fmt(A.pi);
    } else if (k === 'stade') {
      var Wd = 150, Hd = Math.round(150 * vv.val() / quoi.val() * 0.9), Hc = Math.max(46, Math.min(110, Hd)), x0 = 105, y0 = 40;
      fig = plan(360, Hc + 80, '<path class="mt-surf" d="M' + x0 + ' ' + y0 + 'H' + (x0 + Wd) + 'A' + (Hc / 2) + ' ' + (Hc / 2) + ' 0 0 1 ' + (x0 + Wd) + ' ' + (y0 + Hc) + 'H' + x0 + 'A' + (Hc / 2) + ' ' + (Hc / 2) + ' 0 0 1 ' + x0 + ' ' + y0 + 'Z"/><path class="mt-inter" d="M' + x0 + ' ' + y0 + 'v' + Hc + 'M' + (x0 + Wd) + ' ' + y0 + 'v' + Hc + '"/>' +
        txt(x0 + Wd / 2, y0 + Hc + 24, uH(quoi, u), { r: 'cote', k: 'L' }) + txt(x0 + 8, y0 + Hc / 2 + 5, uH(vv, u), { r: 'cote', k: 'd', a: 'start' }), 'pj-plan--libre');
      cons = 'Cette piste est formée de deux côtés droits de ' + m(uH(quoi, u)) + ' et de deux demi-cercles de diamètre ' + m(uH(vv, u)) + '. Donne une valeur approchée <b>' + MOT_K[kk] + '</b> de son périmètre.';
      calc = 'les deux demi-cercles forment un cercle entier&#8239;: π × ' + fmt(vv) + ' + 2 × ' + fmt(quoi) + ' ≈ ' + fmt(A.pi);
    } else {
      fig = plan(360, 150, '<path class="mt-surf" d="M80 120 A100 100 0 0 1 280 120 Z"/><circle class="mt-pt" cx="180" cy="120" r="3"/>' + txt(180, 142, uH(vv, u), { r: 'cote', k: 'd' }), 'pj-plan--libre');
      cons = 'Cette figure est formée d’un demi-cercle de diamètre ' + m(uH(vv, u)) + ' et de ce diamètre. Donne une valeur approchée <b>' + MOT_K[kk] + '</b> de son périmètre (l’arc et le diamètre).';
      calc = 'la moitié du cercle&#8239;: π × ' + fmt(vv) + ' ÷ 2, plus le diamètre ' + fmt(vv) + '&#8239;: ' + kpi(cf) + ' + ' + fmt(vv) + ' ≈ ' + fmt(A.pi);
    }
    var cfS = cf, plusS = plus;
    return {
      type: 'cercle-approx', w: 'pave', fig: fig, avant: 'P ≈', apres: u, pi: false,
      consigne: [cons],
      aide: 'P = π × d = 2 × π × r. Pour une valeur approchée, utilise la touche π de la calculatrice (ou 3,14), puis arrondis ' + MOT_K[kk] + '&#8239;: regarde le chiffre suivant (5 ou plus&#8239;: on arrondit au-dessus).',
      verifier: function (r) {
        var x = nb(r.v); if (!x || x.pi) return { ok: false, why: 'On demande une <b>valeur approchée</b>&#8239;: un nombre décimal, sans π.' };
        if (x.q.eq(A.pi) || x.q.eq(A.t)) return { ok: true };
        var v = cfS.val() * PI + plusS.val();
        if (k === 'apr' && Math.abs(x.q.val() - vv.val() * PI) < Math.pow(10, -kk) * 1.01) return { ok: false, why: 'Tu as calculé π × r&#8239;: avec le rayon, il faut 2 × π × r (le diamètre est le double du rayon).' };
        if (k === 'apd' && Math.abs(x.q.val() - 2 * vv.val() * PI) < Math.pow(10, -kk) * 1.01) return { ok: false, why: 'Tu as pris le diamètre pour un rayon&#8239;: avec le diamètre, P = π × d.' };
        if (k === 'stade' && Math.abs(x.q.val() - 2 * PI * vv.val() - plusS.val()) < 0.11) return { ok: false, why: 'Deux demi-cercles de diamètre ' + fmt(vv) + ' forment <b>un seul</b> cercle&#8239;: π × ' + fmt(vv) + ', pas deux cercles.' };
        if (k === 'demi' && Math.abs(x.q.val() - cfS.val() * PI) < 0.11) return { ok: false, why: 'Le contour comprend aussi le <b>diamètre</b> (le côté droit)&#8239;: ajoute ' + fmt(vv) + '.' };
        if (Math.abs(x.q.val() - v) < Math.pow(10, -kk)) return { ok: false, why: 'Le calcul est juste, mais l’arrondi ' + MOT_K[kk] + ' n’est pas le bon&#8239;: ' + v.toFixed(kk + 2).replace('.', ',') + '… s’arrondit à ' + fmt(A.pi) + '.' };
        return { ok: false, why: 'Le calcul donne ' + v.toFixed(kk + 3).replace('.', ',') + '…&#8239;: pour arrondir ' + MOT_K[kk] + ', regarde le chiffre suivant (5 ou plus&#8239;: on arrondit au-dessus).' };
      },
      solution: sol('P ≈ ' + uH(A.pi, u), calc)
    };
  }

  /* ======================= 6e M2 : Aires ======================= */
  function polyomino(n, W, H) {
    var cells = [[ri(1, W - 2), ri(1, H - 2)]], key = function (c) { return c[0] + ',' + c[1]; }, set = {}; set[key(cells[0])] = 1;
    var e = 0;
    while (cells.length < n && e < 500) {
      e++; var c = pick(cells), d = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]), nc = [c[0] + d[0], c[1] + d[1]];
      if (nc[0] < 0 || nc[1] < 0 || nc[0] >= W || nc[1] >= H || set[key(nc)]) continue;
      set[key(nc)] = 1; cells.push(nc);
    }
    return { cells: cells, set: set };
  }
  function demis(pc, W, H, k) {                    // demi-carreaux (triangles) collés à la figure, dans des cases libres
    var out = [], key = function (c) { return c[0] + ',' + c[1]; }, pris = {}, e = 0;
    while (out.length < k && e < 300) {
      e++; var c = pick(pc.cells), d = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]), nc = [c[0] + d[0], c[1] + d[1]];
      if (nc[0] < 0 || nc[1] < 0 || nc[0] >= W || nc[1] >= H || pc.set[key(nc)] || pris[key(nc)]) continue;
      pris[key(nc)] = 1;
      var coin = d[0] === 1 ? pick(['hg', 'bg']) : d[0] === -1 ? pick(['hd', 'bd']) : d[1] === 1 ? pick(['hg', 'hd']) : pick(['bg', 'bd']);
      out.push({ c: nc, coin: coin });
    }
    return out;
  }
  function grilleSVG(figs, u, W, H, ox, oy) {
    var s = '', g = '';
    for (var i = 0; i <= W; i++) g += 'M' + (ox + i * u) + ' ' + oy + 'v' + H * u;
    for (var j = 0; j <= H; j++) g += 'M' + ox + ' ' + (oy + j * u) + 'h' + W * u;
    s += '<path class="mt-quad" d="' + g + '"/>';
    figs.forEach(function (F) {
      s += '<g data-fig="' + (F.nom || '') + '" class="mt-pavage ' + (F.cls || '') + '">';
      F.pc.cells.forEach(function (c, i) { s += '<rect class="mt-car" data-r="c" data-i="' + i + '" x="' + (ox + (F.dx + c[0]) * u) + '" y="' + (oy + c[1] * u) + '" width="' + u + '" height="' + u + '"/>'; });
      F.tri.forEach(function (t) {
        var x = ox + (F.dx + t.c[0]) * u, y = oy + t.c[1] * u, p = { hg: [[x, y], [x + u, y], [x, y + u]], hd: [[x, y], [x + u, y], [x + u, y + u]], bg: [[x, y], [x, y + u], [x + u, y + u]], bd: [[x + u, y], [x + u, y + u], [x, y + u]] }[t.coin];
        s += '<polygon class="mt-car mt-car--t" data-r="t" points="' + p.map(function (q) { return q.join(','); }).join(' ') + '"/>';
      });
      if (F.nom) s += txt(ox + (F.dx + 2.5) * u, oy - 8, 'Figure ' + F.nom, { cls: 'mt-nom' });
      s += '</g>';
    });
    return s;
  }
  function uniteSVG(tri) { return '<svg class="mt-unite-ic" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">' + (tri ? '<polygon points="2,2 22,2 2,22" class="mt-car mt-car--t"/>' : '<rect x="2" y="2" width="20" height="20" class="mt-car"/>') + '</svg>'; }
  function marquage(fig, c) {                     // toucher un carreau le coche (aide au comptage)
    fig.querySelector('svg').addEventListener('click', function (e) { var t = e.target.closest && e.target.closest('.mt-car'); if (!t || fig.classList.contains('est-fige')) return; t.classList.toggle('est-coche'); c.son.tic(); });
  }
  function n6() {                                  // compter des unités d'aire
    if (P.hasard() < 0.3) {
      var A = polyomino(ri(4, 7), 5, 5), B = polyomino(ri(4, 7), 5, 5), ta = demis(A, 5, 5, ri(0, 3)), tb = demis(B, 5, 5, ri(0, 3));
      var aA = Q(A.cells.length).add(Q(ta.length, 2)), aB = Q(B.cells.length).add(Q(tb.length, 2)), bon = aA.cmp(aB) > 0 ? 0 : aA.cmp(aB) < 0 ? 1 : 2;
      var it = [{ h: 'La figure A' }, { h: 'La figure B' }, { h: 'Elles ont la même aire' }];
      return {
        type: 'aire-comparer', w: 'choix', items: it, bon: bon, une: true,
        fig: plan(360, 186, grilleSVG([{ nom: 'A', pc: A, tri: ta, dx: 0 }, { nom: 'B', pc: B, tri: tb, dx: 6, cls: 'mt-pavage--b' }], 28, 12, 5, 12, 34), 'pj-plan--libre mt-plan-net'),
        figInit: marquage,
        consigne: ['Quelle figure a la plus grande aire&#8239;? (Touche les carreaux pour les cocher en comptant.)'],
        aide: 'Compte les carreaux de chaque figure. Deux moitiés de carreau font un carreau.',
        verifier: function (i) { return i === bon ? { ok: true } : { ok: false, why: 'A&#8239;: ' + fmt(aA) + ' carreaux, B&#8239;: ' + fmt(aB) + ' carreaux (deux demi-carreaux font un carreau).' }; },
        solution: sol(it[bon].h, 'A = ' + fmt(aA) + ', B = ' + fmt(aB))
      };
    }
    var pc = polyomino(ri(5, 10), 8, 5), tr = demis(pc, 8, 5, ri(1, 4)), enTri = P.hasard() < 0.35;
    var aire = enTri ? Q(pc.cells.length * 2 + tr.length) : Q(pc.cells.length).add(Q(tr.length, 2)), autre = enTri ? Q(pc.cells.length).add(Q(tr.length, 2)) : null;
    return {
      type: 'aire-compter', w: 'pave', fig: plan(360, 196, grilleSVG([{ pc: pc, tri: tr, dx: 0 }], 30, 11, 5, 15, 22), 'pj-plan--libre mt-plan-net'), figInit: marquage,
      avant: 'Aire =', apres: enTri ? 'triangles' : 'carreaux',
      consigne: ['Quelle est l’aire de la figure&#8239;? Unité d’aire&#8239;: ' + (enTri ? '<b>le petit triangle</b> ' + uniteSVG(true) + ' (un demi-carreau)' : '<b>le carreau</b> ' + uniteSVG(false)) + '. Touche les carreaux pour les cocher.'],
      aide: enTri ? 'Un carreau entier contient 2 petits triangles. Compte 2 pour chaque carreau entier et 1 pour chaque demi-carreau.' : 'Compte les carreaux entiers, puis les moitiés&#8239;: deux moitiés de carreau font un carreau.',
      verifier: function (r) {
        if (vaut(r.v, aire)) return { ok: true };
        var x = nb(r.v); if (!x) return { ok: false, why: 'Écris un nombre.' };
        if (!enTri && x.q.eq(Q(pc.cells.length + tr.length))) return { ok: false, why: 'Tu as compté chaque demi-carreau comme un carreau entier. Deux demi-carreaux font un carreau&#8239;: chacun vaut 0,5.' };
        if (enTri && autre && x.q.eq(autre)) return { ok: false, why: 'Tu as compté en carreaux. Ici l’unité est le <b>petit triangle</b>&#8239;: un carreau vaut 2 triangles.' };
        return { ok: false, why: 'La figure a ' + pc.cells.length + ' carreaux entiers et ' + tr.length + ' demi-carreau' + (tr.length > 1 ? 'x' : '') + '.' };
      },
      solution: sol(fmt(aire) + (enTri ? ' triangles' : ' carreaux'), enTri ? pc.cells.length + ' × 2 + ' + tr.length + ' = ' + fmt(aire) : pc.cells.length + ' + ' + tr.length + ' × 0,5 = ' + fmt(aire))
    };
  }
  var UA = ['m²', 'dm²', 'cm²', 'mm²'];
  function n7() {                                  // convertir des aires (× 100, ÷ 100)
    var s, t, v, res;
    for (var e = 0; e < 100; e++) {
      s = ri(0, 3); do { t = ri(0, 3); } while (t === s || Math.abs(t - s) > 2);
      v = pick([Q(ri(1, 9)), Q(ri(10, 99)), Q(ri(100, 950)), d1(0.1, 9.9), Q(ri(1, 99), 100), Q(1)]);
      res = v.mul(Q(Math.pow(100, Math.abs(t - s)))); if (t < s) res = v.div(Q(Math.pow(100, s - t)));
      if (res.estDecimal() && (res.d <= 10000) && res.val() <= 1e6) break;
    }
    var faux10 = t > s ? v.mul(p10(t - s)) : v.div(p10(s - t)), envers = t > s ? v.div(Q(Math.pow(100, t - s))) : v.mul(Q(Math.pow(100, s - t)));
    var fl = '<span class="mt-esc">' + UA.map(function (x) { return '<b>' + x + '</b>'; }).join(' <small>×100&#8239;→</small> ') + '</span>';
    return {
      type: 'aire-convertir', w: 'pave', avant: fmt(v) + '&nbsp;' + UA[s] + ' =', apres: UA[t],
      consigne: ['Convertis ' + m(fmt(v) + '&nbsp;' + UA[s]) + ' en <b>' + UA[t] + '</b>.'],
      aide: 'Entre deux unités d’aire qui se suivent, le rapport est <b>100</b> (1&nbsp;dm² = 10&nbsp;cm × 10&nbsp;cm = 100&nbsp;cm²)&#8239;: vers l’unité plus petite on multiplie par 100, vers l’unité plus grande on divise par 100.<br>' + fl,
      verifier: function (r) {
        if (vaut(r.v, res)) return { ok: true };
        var x = nb(r.v); if (!x) return { ok: false, why: 'Écris un nombre.' };
        if (x.q.eq(faux10)) return { ok: false, why: 'Pour les aires, le rapport entre deux unités qui se suivent est <b>100</b>, pas 10&#8239;: 1&nbsp;' + UA[Math.min(s, t)] + ' = 100&nbsp;' + UA[Math.min(s, t) + 1] + '.' };
        if (x.q.eq(envers)) return { ok: false, why: 'Mauvais sens&#8239;: le ' + UA[t] + ' est une unité plus ' + (t > s ? 'petite' : 'grande') + ', le nombre doit devenir plus ' + (t > s ? 'grand' : 'petit') + '.' };
        return { ok: false, why: 'De ' + UA[s] + ' à ' + UA[t] + ', on ' + (t > s ? 'multiplie' : 'divise') + ' par ' + (Math.abs(t - s) === 1 ? '100' : '100 deux fois, soit 10' + P.FIN + '000') + '.' };
      },
      solution: sol(fmt(v) + '&nbsp;' + UA[s] + ' = ' + fmt(res) + '&nbsp;' + UA[t], fmt(v) + (t > s ? ' × ' : ' ÷ ') + fmt(Q(Math.pow(100, Math.abs(t - s)))) + ' = ' + fmt(res))
    };
  }
  function n8() {                                  // aire du carré et du rectangle
    var k = pick(['rect', 'carre', 'mix', 'les2', 'etire']), u = pick(['cm', 'm']);
    if (k === 'etire') {
      var paires = [], L, l, A, Pq;
      for (L = 1; L <= 10; L++) for (l = 1; l <= L && l <= 6; l++) paires.push([L, l]);
      var ok = paires.filter(function (p) { var a = p[0] * p[1], pp = 2 * (p[0] + p[1]); return paires.filter(function (o) { return o[0] * o[1] === a && 2 * (o[0] + o[1]) === pp; }).length === 1 && p[0] * p[1] >= 4; });
      var ch = pick(ok); A = ch[0] * ch[1]; Pq = 2 * (ch[0] + ch[1]);
      return {
        type: 'aire-etirer', w: 'rect', L0: 1, l0: 1, unite: 'cm', A: A, Pq: Pq,
        consigne: ['Étire le rectangle pour qu’il ait une aire de ' + m(A + '&nbsp;cm²') + ' et un périmètre de ' + m(Pq + '&nbsp;cm') + '.'],
        aide: 'Aire = L × ℓ (le nombre de carreaux), périmètre = 2 × L + 2 × ℓ. Cherche deux nombres dont le produit est ' + A + ' et la somme ' + Pq / 2 + '.',
        verifier: function (r) {
          var a = r.L * r.l, p = 2 * (r.L + r.l);
          if (a === A && p === Pq) return { ok: true };
          if (a === A) return { ok: false, why: 'L’aire est bonne (' + r.L + ' × ' + r.l + ' = ' + a + '&nbsp;cm²), mais le périmètre vaut ' + p + '&nbsp;cm et non ' + Pq + '&nbsp;cm. Deux rectangles de même aire peuvent avoir des périmètres différents.' };
          if (p === Pq) return { ok: false, why: 'Le périmètre est bon (' + p + '&nbsp;cm), mais l’aire vaut ' + r.L + ' × ' + r.l + ' = ' + a + '&nbsp;cm² et non ' + A + '&nbsp;cm².' };
          return { ok: false, why: 'Ton rectangle&#8239;: aire ' + r.L + ' × ' + r.l + ' = ' + a + '&nbsp;cm², périmètre 2 × ' + r.L + ' + 2 × ' + r.l + ' = ' + p + '&nbsp;cm.' };
        },
        solution: sol('un rectangle de ' + ch[0] + '&nbsp;cm sur ' + ch[1] + '&nbsp;cm', ch[0] + ' × ' + ch[1] + ' = ' + A + ' et 2 × ' + ch[0] + ' + 2 × ' + ch[1] + ' = ' + Pq)
      };
    }
    if (k === 'les2') {
      var L2 = Q(ri(3, 12)), l2 = Q(ri(2, Math.min(9, L2.n))), A2 = L2.mul(l2), P2 = L2.add(l2).mul(2), carre = l2.eq(L2);
      return {
        type: 'aire-et-perimetre', w: 'pave', fig: rectFig(uH(L2, u), carre ? '' : uH(l2, u), { w: carre ? 120 : 230, h: carre ? 120 : Math.max(50, Math.min(120, Math.round(230 * l2.val() / L2.val()))), carre: carre }),
        champs: [{ id: 'a', avant: 'Aire =', apres: u + '²', label: 'Aire' }, { id: 'p', avant: 'Périmètre =', apres: u, label: 'Périmètre' }],
        consigne: ['Calcule l’aire et le périmètre de ce ' + (carre ? 'carré' : 'rectangle') + '.'],
        aide: 'Aire&#8239;: ' + (carre ? 'c × c' : 'L × ℓ') + ' (en ' + u + '²). Périmètre&#8239;: ' + (carre ? '4 × c' : '2 × L + 2 × ℓ') + ' (en ' + u + ').',
        verifier: function (r) {
          var a = vaut(r.a, A2), p = vaut(r.p, P2);
          if (a && p) return { ok: true };
          if (vaut(r.a, P2) && vaut(r.p, A2)) return { ok: false, why: 'Tu as inversé&#8239;: l’aire (en ' + u + '²) se calcule avec ' + (carre ? 'c × c' : 'L × ℓ') + ', le périmètre (en ' + u + ') est la longueur du contour.' };
          return { ok: false, why: (a ? 'L’aire est juste. ' : 'Aire&#8239;: ' + fmt(L2) + ' × ' + fmt(l2) + ' = ' + fmt(A2) + '. ') + (p ? 'Le périmètre est juste.' : 'Périmètre&#8239;: 2 × ' + fmt(L2) + ' + 2 × ' + fmt(l2) + ' = ' + fmt(P2) + '.') };
        },
        solution: sol('aire = ' + fmt(A2) + '&nbsp;' + u + '², périmètre = ' + fmt(P2) + '&nbsp;' + u)
      };
    }
    if (k === 'mix') {
      var Ld = d1(1, 6), lc = Q(ri(5, Math.max(6, Math.floor(Ld.val() * 10) - 1))), Lc = Ld.mul(10), Am = Lc.mul(lc), carreM = P.hasard() < 0.3;
      if (carreM) lc = Lc;
      Am = Lc.mul(lc);
      var labL = uH(Ld, 'dm'), labl = carreM ? '' : uH(lc, 'cm');
      return {
        type: 'aire-unites', w: 'pave', fig: rectFig(labL, labl, { w: carreM ? 120 : 230, h: carreM ? 120 : Math.max(50, Math.min(120, Math.round(230 * lc.val() / Lc.val()))), carre: carreM }), avant: 'Aire =', unites: ['cm', 'cm²', 'dm'],
        consigne: ['Calcule l’aire de ce ' + (carreM ? 'carré' : 'rectangle') + ' <b>en cm²</b>. Choisis aussi l’unité.'],
        aide: 'Étape 1&#8239;: convertis les longueurs dans la même unité (1&nbsp;dm = 10&nbsp;cm). Étape 2&#8239;: applique ' + (carreM ? 'c × c' : 'L × ℓ') + '. Des cm multipliés par des cm donnent des cm².',
        verifier: function (r) {
          var x = nb(r.v); if (!x) return { ok: false, why: 'Écris un nombre.' };
          if (x.q.eq(Am) && r.unite === 'cm²') return { ok: true };
          if (x.q.eq(Am)) return { ok: false, why: 'Le nombre est juste, mais une aire s’exprime en <b>cm²</b> (unité d’aire), pas en ' + r.unite + '.' };
          if (x.q.eq(Ld.mul(lc))) return { ok: false, why: 'Les deux longueurs ne sont pas dans la même unité&#8239;: ' + uH(Ld, 'dm') + ' = ' + uH(Lc, 'cm') + '. Convertis avant de multiplier.' };
          return { ok: false, why: uH(Ld, 'dm') + ' = ' + uH(Lc, 'cm')+ '&#8239;; aire = ' + fmt(Lc) + ' × ' + fmt(lc) + '.' };
        },
        solution: sol(fmt(Am) + '&nbsp;cm²', fmt(Ld) + '&nbsp;dm = ' + fmt(Lc) + '&nbsp;cm, puis ' + fmt(Lc) + ' × ' + fmt(lc) + ' = ' + fmt(Am))
      };
    }
    var c = k === 'carre', L = c ? Q(ri(2, 12)) : pick([Q(ri(3, 15)), d1(2, 9)]), l = c ? L : Q(ri(2, Math.max(2, Math.min(9, Math.floor(L.val()) - 1)))), Aq = L.mul(l), Pq2 = L.add(l).mul(2);
    var uns = [u, u + '²', u + '³'];
    return {
      type: 'aire-rect', w: 'pave', fig: rectFig(uH(L, u), c ? '' : uH(l, u), { w: c ? 120 : 230, h: c ? 120 : Math.max(50, Math.min(120, Math.round(230 * l.val() / L.val()))), carre: c }), avant: 'Aire =', unites: uns,
      consigne: ['Calcule l’aire de ce ' + (c ? 'carré' : 'rectangle') + ' et choisis l’unité.'],
      aide: c ? 'Carré de côté c&#8239;: aire = c × c.' : 'Rectangle&#8239;: aire = L × ℓ.' + ' Si les longueurs sont en ' + u + ', l’aire est en ' + u + '².',
      verifier: function (r) {
        var x = nb(r.v); if (!x) return { ok: false, why: 'Écris un nombre.' };
        if (x.q.eq(Aq) && r.unite === u + '²') return { ok: true };
        if (x.q.eq(Aq)) return { ok: false, why: 'Le calcul est juste, mais l’aire s’exprime en <b>' + u + '²</b>&#8239;: ' + (r.unite === u ? u + ' est une unité de longueur.' : u + '³ est une unité de volume.') };
        if (x.q.eq(Pq2)) return { ok: false, why: 'Tu as calculé le <b>périmètre</b> (le tour). L’aire, c’est la surface&#8239;: ' + (c ? 'c × c' : 'L × ℓ') + '.' };
        return { ok: false, why: 'L’aire d’un ' + (c ? 'carré est côté × côté' : 'rectangle est longueur × largeur') + '&#8239;: ' + fmt(L) + ' × ' + fmt(l) + '. Vérifie ta multiplication (pose-la si besoin).' };
      },
      solution: sol(fmt(Aq) + '&nbsp;' + u + '²', fmt(L) + ' × ' + fmt(l) + ' = ' + fmt(Aq))
    };
  }

  /* ======================= 6e M3 : Volumes ======================= */
  function hauteurs() {
    var nx = ri(2, 3), ny = ri(2, 4), H = [], pave = P.hasard() < 0.35, h0 = ri(1, 3);
    for (var x = 0; x < nx; x++) { H.push([]); for (var y = 0; y < ny; y++) H[x].push(0); }
    for (x = 0; x < nx; x++) for (y = 0; y < ny; y++) {
      if (pave) { H[x][y] = h0; continue; }
      var mx = Math.min(x > 0 ? H[x - 1][y] : 4, y > 0 ? H[x][y - 1] : 4);
      H[x][y] = x === 0 && y === 0 ? ri(2, 4) : ri(Math.max(0, mx - 2), mx);
    }
    var tot = 0; H.forEach(function (c) { c.forEach(function (h) { tot += h; }); });
    if (tot < 4) return hauteurs();
    return H;
  }
  function figCubes(Hs, noms) {
    var s = '', w = 360, cxs = Hs.length === 1 ? [180] : [95, 270];
    Hs.forEach(function (H, i) {
      s += '<g data-fig="' + (noms ? noms[i] : '') + '">' + MT.isoCubes(H, { cx: cxs[i], cy: 92, s: Hs.length === 1 ? 26 : 19 }) + '</g>';
      if (noms) s += txt(cxs[i], 22, noms[i], { cls: 'mt-nom' });
    });
    return plan(w, 230, s, 'pj-plan--libre');
  }
  function initCouches(Hs, noms) {
    return function (fig, c) {
      fig.insertAdjacentHTML('beforeend', '<div class="pj-outils"><button type="button" class="pj-rond" data-couches="1" aria-pressed="false">Voir les couches</button></div><div class="mt-couches" hidden></div>');
      var b = fig.querySelector('[data-couches]'), z = fig.querySelector('.mt-couches');
      var h = Hs.map(function (H, i) { var C = MT.couches(H, { s: 16 }); return '<div class="mt-couches__f"><p>' + (noms ? 'Figure ' + noms[i] + ' — ' : '') + 'de dessus, couche par couche (la couche 1 est en bas)&#8239;:</p>' + plan(Math.max(120, C.w), C.h, C.svg, 'pj-plan--libre mt-plan-couches', 'data-fig="' + (noms ? noms[i] : '') + '"') + '</div>'; }).join('');
      z.innerHTML = h;
      b.addEventListener('click', function () { var o = z.hidden; z.hidden = !o; b.setAttribute('aria-pressed', o ? 'true' : 'false'); c.son.pop(); });
    };
  }
  function vol(H) { var t = 0; H.forEach(function (c) { c.forEach(function (h) { t += h; }); }); return t; }
  function n9() {                                  // compter les cubes d'un assemblage
    if (P.hasard() < 0.3) {
      var A = [], B = [], a = [ri(2, 3), ri(2, 4), ri(1, 3)], b = [ri(2, 3), ri(2, 4), ri(1, 3)], i, j;
      for (i = 0; i < a[0]; i++) { A.push([]); for (j = 0; j < a[1]; j++) A[i].push(a[2]); }
      for (i = 0; i < b[0]; i++) { B.push([]); for (j = 0; j < b[1]; j++) B[i].push(b[2]); }
      var va = vol(A), vb = vol(B), bon = va > vb ? 0 : va < vb ? 1 : 2, it = [{ h: 'Le pavé A' }, { h: 'Le pavé B' }, { h: 'Ils ont le même volume' }];
      return {
        type: 'volume-comparer', w: 'choix', items: it, bon: bon, une: true, fig: figCubes([A, B], ['A', 'B']), figInit: initCouches([A, B], ['A', 'B']),
        consigne: ['Ces deux pavés droits sont formés de cubes identiques. Lequel a le plus grand volume&#8239;?'],
        aide: 'Compte les cubes d’une couche (cubes du fond), puis multiplie par le nombre de couches. N’oublie pas les cubes cachés.',
        verifier: function (k) { return k === bon ? { ok: true } : { ok: false, why: 'A&#8239;: ' + a[0] + ' × ' + a[1] + ' = ' + a[0] * a[1] + ' cubes par couche, ' + a[2] + ' couche' + (a[2] > 1 ? 's' : '') + ' → ' + va + '. B&#8239;: ' + b[0] * b[1] + ' × ' + b[2] + ' = ' + vb + '.' }; },
        solution: sol(it[bon].h, 'A = ' + va + ' cubes, B = ' + vb + ' cubes')
      };
    }
    var H = hauteurs(), V = vol(H);
    var couches = []; for (var z = 0; z < 4; z++) { var n = 0; H.forEach(function (c) { c.forEach(function (h) { if (h > z) n++; }); }); if (n) couches.push(n); }
    var faces = 0; H.forEach(function (c) { c.forEach(function (h) { if (h > 0) faces++; }); });
    return {
      type: 'volume-compter', w: 'pave', fig: figCubes([H]), figInit: initCouches([H]), avant: 'Volume =', apres: 'unités de volume',
      consigne: ['Le solide est formé de cubes identiques (un cube = une unité de volume). Quel est son volume&#8239;? Compte aussi les cubes cachés&#8239;: chaque cube est posé sur un autre cube ou sur le sol.'],
      aide: 'Compte couche par couche, en partant du bas. Le bouton «&#8239;Voir les couches&#8239;» montre chaque couche de dessus.',
      verifier: function (r) {
        if (vaut(r.v, Q(V))) return { ok: true };
        var x = nb(r.v);
        if (x && x.q.eq(Q(faces))) return { ok: false, why: 'Tu as compté seulement les cubes du dessus. Sous chacun d’eux, il y a d’autres cubes cachés&#8239;: compte couche par couche.' };
        return { ok: false, why: 'Couche par couche, de bas en haut&#8239;: ' + couches.join(' + ') + ' = ' + V + '.' };
      },
      solution: sol(V + ' unités de volume', couches.join(' + ') + ' = ' + V)
    };
  }
  function figBoite(L, l, h, k) {                // pavé droit en perspective, k couches de cubes déjà posées
    var c30 = Math.cos(Math.PI / 6), s = Math.min(30, 290 / ((L + l) * c30), 190 / ((L + l) * 0.5 + h)), cx = 180 - (L - l) * s * c30 / 2, cy = 14, out = '';
    function pr(x, y, z) { return [cx + (x - y) * s * c30, cy + (x + y) * s * 0.5 + (h - z) * s]; }
    function poly(p, cls) { return '<polygon class="' + cls + '" points="' + p.map(function (q) { return f1(q[0]) + ',' + f1(q[1]); }).join(' ') + '"/>'; }
    function P_(p) { return f1(p[0]) + ' ' + f1(p[1]); }
    var Hm = []; for (var x = 0; x < L; x++) { Hm.push([]); for (var y = 0; y < l; y++) Hm[x].push(k); }
    out += poly([pr(0, 0, 0), pr(L, 0, 0), pr(L, l, 0), pr(0, l, 0)], 'mt-boite__fond');
    out += '<path class="mt-cache" d="M' + P_(pr(0, 0, 0)) + 'L' + P_(pr(0, 0, h)) + 'M' + P_(pr(0, 0, 0)) + 'L' + P_(pr(L, 0, 0)) + 'M' + P_(pr(0, 0, 0)) + 'L' + P_(pr(0, l, 0)) + '"/>';
    if (k > 0) { var c0 = pr(0, 0, 0); out += MT.isoCubes(Hm, { s: s, cx: c0[0], cy: c0[1] }); }
    out += poly([pr(0, l, 0), pr(L, l, 0), pr(L, l, h), pr(0, l, h)], 'mt-boite__vitre') + poly([pr(L, 0, 0), pr(L, l, 0), pr(L, l, h), pr(L, 0, h)], 'mt-boite__vitre');
    out += '<path class="mt-boite__arete" d="M' + P_(pr(0, 0, h)) + 'L' + P_(pr(L, 0, h)) + 'L' + P_(pr(L, l, h)) + 'L' + P_(pr(0, l, h)) + 'Z M' + P_(pr(L, l, h)) + 'L' + P_(pr(L, l, 0)) + 'M' + P_(pr(0, l, h)) + 'L' + P_(pr(0, l, 0)) + 'L' + P_(pr(L, l, 0)) + 'L' + P_(pr(L, 0, 0)) + 'L' + P_(pr(L, 0, h)) + '"/>';
    var a = pr(0, l, 0), b = pr(L, l, 0), cc = pr(L, 0, 0), ah = pr(0, l, h);
    out += txt((a[0] + b[0]) / 2 - 12, (a[1] + b[1]) / 2 + 20, L + '&nbsp;cm', { r: 'cote', k: 'L' }) + txt((b[0] + cc[0]) / 2 + 14, (b[1] + cc[1]) / 2 + 16, l + '&nbsp;cm', { r: 'cote', k: 'l', a: 'start' }) + txt(a[0] - 8, (a[1] + ah[1]) / 2 + 5, h + '&nbsp;cm', { r: 'cote', k: 'h', a: 'end' });
    return out;
  }
  function n10() {                                 // remplir une boîte de cubes de 1 cm d'arête
    var L = ri(2, 7), l = ri(2, 5), h = ri(2, 5), fond = L * l, V = fond * h, quoi = pick(['fond', 'total', 'total']);
    var hmax = 250;
    return {
      type: 'boite-' + quoi, w: 'pave', L: L, l: l, h: h,
      fig: '<div class="mt-boite">' + plan(360, hmax, '<g id="mt-bt">' + figBoite(L, l, h, 0) + '</g>', 'pj-plan--libre') + '</div>',
      figInit: function (fig, c) {
        fig.insertAdjacentHTML('beforeend', '<div class="pj-curseur"><label for="mt-k">Couches de cubes&#8239;:</label><input type="range" id="mt-k" min="0" max="' + h + '" value="0" step="1"><output id="mt-ko">0</output></div>');
        var rg = fig.querySelector('#mt-k');
        rg.addEventListener('input', function () { fig.querySelector('#mt-bt').innerHTML = figBoite(L, l, h, +rg.value); fig.querySelector('#mt-ko').textContent = rg.value; c.son.tic(); });
      },
      avant: quoi === 'fond' ? 'Fond&#8239;:' : 'Volume =', apres: quoi === 'fond' ? 'cubes' : '', unites: quoi === 'fond' ? null : ['cm', 'cm²', 'cm³'],
      consigne: [quoi === 'fond' ? 'On remplit cette boîte avec des cubes de 1&nbsp;cm d’arête. Combien de cubes faut-il pour couvrir le <b>fond</b> (une couche)&#8239;?' : 'On remplit cette boîte avec des cubes de 1&nbsp;cm d’arête. Quel est le volume de la boîte&#8239;? Choisis l’unité.'],
      aide: 'Le fond&#8239;: longueur × largeur = nombre de cubes d’une couche. Le nombre de couches est la hauteur. Nombre de cubes = cubes d’une couche × nombre de couches. Un cube de 1&nbsp;cm d’arête, c’est 1&nbsp;cm³. Le curseur pose les couches.',
      verifier: function (r) {
        var x = nb(r.v); if (!x) return { ok: false, why: 'Écris un nombre.' };
        if (quoi === 'fond') return x.q.eq(Q(fond)) ? { ok: true } : { ok: false, why: 'Le fond est un rectangle de ' + L + ' cubes sur ' + l + ' cubes&#8239;: ' + L + ' × ' + l + '.' + (x.q.eq(Q(V)) ? ' Tu as compté toute la boîte, pas seulement le fond.' : '') };
        if (x.q.eq(Q(V)) && r.unite === 'cm³') return { ok: true };
        if (x.q.eq(Q(V))) return { ok: false, why: 'Le nombre est juste. Un volume s’exprime en <b>cm³</b>&#8239;: ' + (r.unite === 'cm' ? 'cm est une longueur.' : 'cm² est une aire.') };
        if (x.q.eq(Q(fond))) return { ok: false, why: 'Ce sont les cubes d’<b>une</b> couche. Il y a ' + h + ' couches&#8239;: ' + fond + ' × ' + h + '.' };
        if (x.q.eq(Q(L + l + h))) return { ok: false, why: 'On ne les additionne pas&#8239;: on multiplie longueur × largeur × hauteur.' };
        return { ok: false, why: 'Une couche&#8239;: ' + L + ' × ' + l + ' = ' + fond + ' cubes, puis ' + h + ' couches&#8239;: ' + fond + ' × ' + h + '.' };
      },
      solution: quoi === 'fond' ? sol(fond + ' cubes', L + ' × ' + l + ' = ' + fond) : sol(V + '&nbsp;cm³', L + ' × ' + l + ' = ' + fond + ' cubes par couche, ' + fond + ' × ' + h + ' = ' + V)
    };
  }

  /* ======================= 6e M4 : Durées ======================= */
  function hT(h, mi, s) { return h + '&nbsp;h' + (mi !== undefined && mi !== null ? '&nbsp;' + (mi < 10 && !s ? '0' + mi : mi) : '') + (s ? '&nbsp;min' : ''); }
  function hmin(h, mi) { return h + '&nbsp;h&nbsp;' + (mi < 10 ? '0' : '') + mi; }
  function duree(t) { var h = Math.floor(t / 60), mi = t % 60; return (h ? h + '&nbsp;h' : '') + (h && mi ? '&nbsp;' : '') + (mi || !h ? mi + '&nbsp;min' : ''); }
  var CHAMPS_HM = [{ id: 'h', apres: 'h', court: true, label: 'heures' }, { id: 'mi', apres: 'min', court: true, label: 'minutes' }];
  function n11() {                                 // lire et régler l'heure
    var k = pick(['regler', 'regler', 'lire', 'lire', 'quart']);
    if (k === 'quart') {
      var x = pick([['une demi-heure', 30, Q(1, 2)], ['un quart d’heure', 15, Q(1, 4)], ['trois quarts d’heure', 45, Q(3, 4)], ['une heure et demie', 90, Q(3, 2)], ['deux heures et quart', 135, Q(9, 4)]]);
      return {
        type: 'quart-heure', w: 'pave', avant: x[0].charAt(0).toUpperCase() + x[0].slice(1) + ' =', apres: 'min',
        consigne: ['Combien de minutes y a-t-il dans ' + m(x[0]) + '&#8239;?'],
        aide: '1&nbsp;h = 60&nbsp;min. Une demi-heure&#8239;: 60 ÷ 2 = 30&nbsp;min&#8239;; un quart d’heure&#8239;: 60 ÷ 4 = 15&nbsp;min.',
        verifier: function (r) { return vaut(r.v, Q(x[1])) ? { ok: true } : { ok: false, why: 'Une heure, c’est 60&nbsp;min (et non 100)&#8239;: ' + x[0] + ' = ' + x[1] + '&nbsp;min.' }; },
        solution: sol(x[0] + ' = ' + x[1] + '&nbsp;min')
      };
    }
    var h = ri(0, 23), mi = P.hasard() < 0.6 ? 5 * ri(0, 11) : ri(0, 59);
    if (k === 'lire') {
      var pm = h >= 12, h12 = h % 12;
      if (h12 === 0) { h = pm ? 12 + ri(1, 8) : ri(1, 11); h12 = h % 12; }
      return {
        type: 'heure-lire', w: 'pave', fig: MT.horlogeSVG(h12, mi), champs: CHAMPS_HM,
        consigne: ['C’est ' + (pm ? '<b>l’après-midi</b>' : '<b>le matin</b>') + '. Quelle heure indique l’horloge&#8239;? (Écris l’heure entre 0&nbsp;h et 23&nbsp;h.)'],
        aide: 'La petite aiguille donne l’heure&#8239;: si elle est entre deux nombres, c’est le plus petit des deux. La grande aiguille donne les minutes&#8239;: chaque grand nombre vaut 5&nbsp;min.' + (pm ? ' L’après-midi, on ajoute 12 (4&nbsp;h de l’après-midi = 16&nbsp;h).' : ''),
        verifier: function (r) {
          var a = nb(r.h), b = nb(r.mi); if (!a || !b) return { ok: false, why: 'Remplis les heures et les minutes.' };
          if (a.q.eq(Q(h)) && b.q.eq(Q(mi))) return { ok: true };
          if (pm && a.q.eq(Q(h12)) && b.q.eq(Q(mi))) return { ok: false, why: 'C’est l’après-midi&#8239;: ' + h12 + '&nbsp;h de l’après-midi s’écrit ' + h + '&nbsp;h (on ajoute 12).' };
          if (mi % 5 === 0 && b.q.eq(Q(mi / 5))) return { ok: false, why: 'La grande aiguille montre le ' + (mi / 5) + '&#8239;: chaque grand nombre vaut 5&nbsp;min, donc ' + (mi / 5) + ' × 5 = ' + mi + '&nbsp;min.' };
          if (!b.q.eq(Q(mi))) return { ok: false, why: 'Lis les minutes avec la grande aiguille&#8239;: chaque grand nombre vaut 5&nbsp;min, et chaque petit trait 1&nbsp;min.' };
          return { ok: false, why: 'La petite aiguille est entre le ' + (h12 === 0 ? 12 : h12) + ' et le ' + (h12 + 1) + '&#8239;: l’heure est le plus petit des deux, ' + (h12 === 0 ? 12 : h12) + (pm ? ', donc ' + h + '&nbsp;h l’après-midi.' : '.') };
        },
        solution: sol(hmin(h, mi))
      };
    }
    var hd0 = ri(0, 359), mi0 = ri(0, 59), exact = (h % 12) * 30 + mi / 2;
    return {
      type: 'heure-regler', w: 'horloge', h: h, mi: mi, hd0: hd0, mi0: mi0,
      consigne: ['Place les aiguilles pour que l’horloge indique ' + m(hmin(h, mi)) + '. Fais tourner la grande aiguille, puis la petite.'],
      aide: 'La grande aiguille montre les minutes&#8239;: ' + (mi % 5 === 0 ? 'pour ' + mi + '&nbsp;min, elle pointe sur le ' + (mi === 0 ? 12 : mi / 5) + '.' : 'chaque petit trait vaut 1&nbsp;min.') + ' La petite aiguille montre l’heure' + (h >= 12 ? ' (' + h + '&nbsp;h, c’est ' + (h % 12 || 12) + '&nbsp;h de l’après-midi)' : '') + '&#8239;: entre deux heures, elle avance peu à peu vers l’heure suivante.',
      verifier: function (r) {
        var dh = Math.abs(((r.hd - exact) % 360 + 540) % 360 - 180);
        if (r.mi === mi && dh <= 6) return { ok: true };
        if (r.mi !== mi) return { ok: false, why: 'La grande aiguille indique ' + r.mi + '&nbsp;min au lieu de ' + mi + '&nbsp;min. ' + (mi % 5 === 0 ? 'Pour ' + mi + '&nbsp;min, elle pointe sur le ' + (mi === 0 ? 12 : mi / 5) + ' (chaque grand nombre vaut 5&nbsp;min).' : 'Compte les petits traits&#8239;: 1 trait = 1&nbsp;min.') };
        var lu = Math.round(r.hd / 30) % 12 || 12;
        return { ok: false, why: 'La petite aiguille n’est pas au bon endroit. ' + (h >= 12 ? h + '&nbsp;h, c’est ' + (h % 12 || 12) + '&nbsp;h de l’après-midi&#8239;: ' : '') + 'à ' + hmin(h % 12 || 12, mi) + ', elle est ' + (mi === 0 ? 'pile sur le ' + (h % 12 || 12) : 'entre le ' + (h % 12 || 12) + ' et le ' + ((h % 12) + 1) + (mi >= 30 ? ', plus près du ' + ((h % 12) + 1) : ', plus près du ' + (h % 12 || 12))) + '. Tu l’as mise vers le ' + lu + '.' };
      },
      solution: sol(hmin(h, mi), 'grande aiguille sur ' + mi + '&nbsp;min, petite aiguille ' + (mi === 0 ? 'sur le ' + (h % 12 || 12) : 'entre le ' + (h % 12 || 12) + ' et le ' + ((h % 12) + 1)))
    };
  }
  function n12() {                                 // convertir des durées
    var k = pick(['h-min', 'hm-min', 'min-hm', 'min-hm', 'dec-hm', 'h-s', 'siecle', 'jours']);
    if (k === 'h-min') { var a = ri(2, 12); return conv1('h-min', a + '&nbsp;h', 'min', Q(a * 60), 'Pour convertir des heures en minutes, on multiplie par 60.', a + ' × 60 = ' + a * 60, function (x) { return x.q.eq(Q(a * 100)) ? 'Une heure vaut 60&nbsp;min, pas 100&nbsp;min.' : ''; }); }
    if (k === 'hm-min') { var b = ri(1, 9), c = ri(1, 59); return conv1('hm-min', b + '&nbsp;h&nbsp;' + c + '&nbsp;min', 'min', Q(b * 60 + c), 'Convertis les heures en minutes (× 60), puis ajoute les minutes.', b + ' × 60 + ' + c + ' = ' + (b * 60 + c), function (x) { return x.q.eq(Q(b * 100 + c)) ? 'Une heure vaut 60&nbsp;min, pas 100.' : x.q.eq(Q(b * 60)) ? 'N’oublie pas d’ajouter les ' + c + '&nbsp;min.' : ''; }); }
    if (k === 'h-s') { var e = pick([1, 2, 3, 5]), sec = P.hasard() < 0.5; return sec ? conv1('min-s', e + '&nbsp;min', 's', Q(e * 60), '1&nbsp;min = 60&nbsp;s.', e + ' × 60 = ' + e * 60) : conv1('h-s', e + '&nbsp;h', 's', Q(e * 3600), '1&nbsp;h = 60&nbsp;min = 3' + P.FIN + '600&nbsp;s.', e + ' × 3' + P.FIN + '600 = ' + fmt(Q(e * 3600)), function (x) { return x.q.eq(Q(e * 60)) ? 'Ça, ce sont des minutes. Une minute vaut encore 60&nbsp;s&#8239;: 1&nbsp;h = 3' + P.FIN + '600&nbsp;s.' : ''; }); }
    if (k === 'siecle') {
      var t = pick(['s-a', 'm-a', 'a-s', 'a-m']);
      if (t === 's-a') { var s1 = ri(2, 21); return conv1('siecles-ans', s1 + ' siècles', 'ans', Q(s1 * 100), '1 siècle = 100 ans.', s1 + ' × 100 = ' + fmt(Q(s1 * 100))); }
      if (t === 'm-a') { var m1 = ri(2, 5); return conv1('millenaires-ans', m1 + ' millénaires', 'ans', Q(m1 * 1000), '1 millénaire = 1' + P.FIN + '000 ans.', m1 + ' × 1' + P.FIN + '000 = ' + fmt(Q(m1 * 1000))); }
      if (t === 'a-s') { var a1 = ri(3, 50) * 100; return conv1('ans-siecles', fmt(Q(a1)) + ' ans', 'siècles', Q(a1 / 100), '1 siècle = 100 ans&#8239;: on divise par 100.', fmt(Q(a1)) + ' ÷ 100 = ' + a1 / 100); }
      var a2 = ri(2, 9) * 1000; return conv1('ans-millenaires', fmt(Q(a2)) + ' ans', 'millénaires', Q(a2 / 1000), '1 millénaire = 1' + P.FIN + '000 ans&#8239;: on divise par 1' + P.FIN + '000.', fmt(Q(a2)) + ' ÷ 1' + P.FIN + '000 = ' + a2 / 1000);
    }
    if (k === 'jours') { var j = pick(['sem', 'jh']); if (j === 'sem') { var w = ri(2, 8); return conv1('semaines-jours', w + ' semaines', 'jours', Q(w * 7), '1 semaine = 7 jours.', w + ' × 7 = ' + w * 7); } var dj = ri(2, 6); return conv1('jours-heures', dj + ' jours', 'h', Q(dj * 24), '1 jour = 24&nbsp;h.', dj + ' × 24 = ' + dj * 24); }
    if (k === 'min-hm') {
      var tm = ri(61, 599); if (tm % 60 === 0) tm += 7;
      var qh = Math.floor(tm / 60), rm = tm % 60;
      return {
        type: 'min-hm', w: 'pave', champs: CHAMPS_HM,
        consigne: ['Convertis ' + m(tm + '&nbsp;min') + ' en heures et minutes.'],
        aide: 'Fais la division euclidienne de ' + tm + ' par 60&#8239;: le quotient est le nombre d’heures, le reste est le nombre de minutes (il doit être plus petit que 60).',
        verifier: function (r) {
          var a = nb(r.h), b = nb(r.mi); if (!a || !b) return { ok: false, why: 'Remplis les heures et les minutes.' };
          if (a.q.eq(Q(qh)) && b.q.eq(Q(rm))) return { ok: true };
          if (a.q.mul(60).add(b.q).eq(Q(tm))) return { ok: false, why: 'Le total est juste, mais il reste ' + fmt(b.q) + '&nbsp;min, donc au moins une heure de plus&#8239;: le reste doit être plus petit que 60.' };
          var dc = Math.floor(tm / 100), uc = tm % 100;
          if (a.q.eq(Q(dc)) && b.q.eq(Q(uc))) return { ok: false, why: 'Une heure vaut 60&nbsp;min, pas 100&#8239;: on divise par 60. ' + tm + ' = 60 × ' + qh + ' + ' + rm + '.' };
          return { ok: false, why: tm + ' = 60 × ' + qh + ' + ' + rm + ', avec ' + rm + ' &lt; 60.' };
        },
        solution: sol(tm + '&nbsp;min = ' + qh + '&nbsp;h&nbsp;' + rm + '&nbsp;min', tm + ' = 60 × ' + qh + ' + ' + rm)
      };
    }
    var ent = ri(1, 9), fr = pick([[Q(1, 2), '0,5', 30, '½'], [Q(1, 4), '0,25', 15, '¼'], [Q(3, 4), '0,75', 45, '¾'], [Q(1, 10), '0,1', 6], [Q(1, 5), '0,2', 12], [Q(3, 10), '0,3', 18]]);
    var hd = Q(ent).add(fr[0]);
    return {
      type: 'dec-hm', w: 'pave', champs: CHAMPS_HM,
      consigne: ['Convertis ' + m(fmt(hd) + '&nbsp;h') + ' en heures et minutes.'],
      aide: fmt(hd) + '&nbsp;h = ' + ent + '&nbsp;h + ' + fr[1] + '&nbsp;h. Rappel&#8239;: 0,5&nbsp;h = 30&nbsp;min, 0,25&nbsp;h = 15&nbsp;min, 0,75&nbsp;h = 45&nbsp;min, 0,1&nbsp;h = 6&nbsp;min (le dixième de 60).',
      verifier: function (r) {
        var a = nb(r.h), b = nb(r.mi); if (!a || !b) return { ok: false, why: 'Remplis les heures et les minutes.' };
        if (a.q.eq(Q(ent)) && b.q.eq(Q(fr[2]))) return { ok: true };
        var chiffres = fr[1].split(',')[1];
        if (a.q.eq(Q(ent)) && b.q.eq(Q(+chiffres))) return { ok: false, why: 'Attention&#8239;: ' + fmt(hd) + '&nbsp;h n’est pas ' + ent + '&nbsp;h&nbsp;' + chiffres + '&nbsp;min&#8239;! Une heure a 60&nbsp;min, donc ' + fr[1] + '&nbsp;h = ' + fr[1] + ' × 60 = ' + fr[2] + '&nbsp;min.' };
        return { ok: false, why: fr[1] + '&nbsp;h = ' + fr[1] + ' × 60&nbsp;min = ' + fr[2] + '&nbsp;min.' };
      },
      solution: sol(fmt(hd) + '&nbsp;h = ' + ent + '&nbsp;h&nbsp;' + fr[2] + '&nbsp;min')
    };
    function conv1(type, de, vers, res, aide, calc, piege) {
      return {
        type: type, w: 'pave', avant: de + ' =', apres: vers,
        consigne: ['Convertis ' + m(de) + ' en <b>' + vers + '</b>.'],
        aide: aide,
        verifier: function (r) { if (vaut(r.v, res)) return { ok: true }; var x = nb(r.v), w = x && piege ? piege(x) : ''; return { ok: false, why: w || aide + ' ' + calc + '.' }; },
        solution: sol(de + ' = ' + fmt(res) + '&nbsp;' + vers, calc)
      };
    }
  }
  function n13() {                                 // calculer une durée ou un horaire
    var k = pick(['duree', 'duree', 'fin', 'debut']), noms = P.prenoms(2), act;
    if (k === 'duree') {
      var d0 = ri(6 * 60, 15 * 60), dur = ri(25, 5 * 60 + 50), f = d0 + dur;
      act = pick([['Un train part à ', ' et arrive à ', '. Quelle est la durée du trajet&#8239;?'], [noms[0] + ' commence une randonnée à ', ' et la termine à ', '. Combien de temps a duré la randonnée&#8239;?'], ['Un match commence à ', ' et se termine à ', '. Combien de temps a-t-il duré&#8239;?']]);
      var dh = Math.floor(dur / 60), dm = dur % 60, h0 = Math.floor(d0 / 60), m0 = d0 % 60, h1 = Math.floor(f / 60), m1 = f % 60, rond = m0 && dur > 60 - m0 ? 60 - m0 : 0;
      return {
        type: 'duree', w: 'pave', champs: CHAMPS_HM, d0: d0, f: f,
        figInit: fris(d0, f),
        consigne: [act[0] + m(hmin(h0, m0)) + act[1] + m(hmin(h1, m1)) + act[2]],
        aide: 'Avance par étapes jusqu’à une heure «&#8239;ronde&#8239;», puis jusqu’à l’heure d’arrivée, et additionne les durées. Les boutons sous la frise t’aident à faire les sauts. Si tu obtiens 60&nbsp;min ou plus, convertis&#8239;: 60&nbsp;min = 1&nbsp;h.',
        verifier: function (r) {
          var a = nb(r.h), b = nb(r.mi); if (!a || !b) return { ok: false, why: 'Remplis les heures et les minutes.' };
          var t = a.q.mul(60).add(b.q);
          if (t.eq(Q(dur)) && b.q.cmp(Q(60)) < 0) return { ok: true };
          if (t.eq(Q(dur))) return { ok: false, why: 'Le total est juste, mais ' + fmt(b.q) + '&nbsp;min dépasse 60&nbsp;min&#8239;: convertis 60&nbsp;min en 1&nbsp;h.' };
          var naif = (h1 - h0) * 100 + (m1 - m0);
          if (a.q.eq(Q(h1 - h0)) && b.q.eq(Q(Math.abs(m1 - m0)))) return { ok: false, why: 'On ne peut pas soustraire les heures et les minutes séparément ici. Avance par étapes&#8239;: ' + (rond ? 'de ' + hmin(h0, m0) + ' à ' + hmin(h0 + 1, 0) + '&#8239;: ' + rond + '&nbsp;min, puis ' : '') + 'jusqu’à ' + hmin(h1, m1) + '.' };
          return { ok: false, why: (rond ? 'De ' + hmin(h0, m0) + ' à ' + hmin(h0 + 1, 0) + '&#8239;: ' + rond + '&nbsp;min&#8239;; puis de ' + hmin(h0 + 1, 0) : 'De ' + hmin(h0, m0)) + ' à ' + hmin(h1, m1) + '&#8239;: ' + duree(f - (rond ? d0 + rond : d0)) + '.' + (naif ? '' : '') };
        },
        solution: sol(duree(dur).replace(/^(\d+)&nbsp;min$/, '0&nbsp;h&nbsp;$1&nbsp;min'), rond ? rond + '&nbsp;min + ' + duree(f - d0 - rond) + ' = ' + duree(dur) : '')
      };
    }
    var dur2 = ri(20, 3 * 60 + 40), t0 = k === 'fin' ? ri(7 * 60, 20 * 60 - dur2) : ri(9 * 60 + dur2, 22 * 60), t1 = k === 'fin' ? t0 + dur2 : t0 - dur2;
    var cible = t1, hh = Math.floor(t0 / 60), mm = t0 % 60;
    var txtq = k === 'fin' ? pick(['Un film commence à ' + m(hmin(hh, mm)) + ' et dure ' + m(duree(dur2)) + '. À quelle heure se termine-t-il&#8239;?', noms[0] + ' part à vélo à ' + m(hmin(hh, mm)) + ' pour une balade de ' + m(duree(dur2)) + '. À quelle heure rentre-t-' + P.elle(noms[0]) + '&#8239;?'])
      : pick([noms[0] + ' veut qu’un gâteau soit prêt à ' + m(hmin(hh, mm)) + '. La cuisson dure ' + m(duree(dur2)) + '. À quelle heure doit-' + P.elle(noms[0]) + ' le mettre au four&#8239;?', 'Un bus arrive à ' + m(hmin(hh, mm)) + ' après un trajet de ' + m(duree(dur2)) + '. À quelle heure est-il parti&#8239;?']);
    return {
      type: k === 'fin' ? 'horaire-fin' : 'horaire-debut', w: 'pave', champs: CHAMPS_HM,
      consigne: [txtq],
      aide: k === 'fin' ? 'Avance d’abord des heures, puis des minutes. Si les minutes dépassent 60, convertis 60&nbsp;min en 1&nbsp;h.' : 'Recule d’abord des heures, puis des minutes. Pour reculer de plus de minutes qu’il n’y en a, passe par l’heure ronde.',
      verifier: function (r) {
        var a = nb(r.h), b = nb(r.mi); if (!a || !b) return { ok: false, why: 'Remplis les heures et les minutes.' };
        if (a.q.eq(Q(Math.floor(cible / 60))) && b.q.eq(Q(cible % 60))) return { ok: true };
        var t = a.q.mul(60).add(b.q);
        if (t.eq(Q(cible))) return { ok: false, why: 'C’est la bonne heure, mais les minutes doivent être plus petites que 60.' };
        var autre = k === 'fin' ? t0 - dur2 : t0 + dur2;
        if (t.eq(Q(autre))) return { ok: false, why: k === 'fin' ? 'Il faut <b>avancer</b> à partir du début, pas reculer.' : 'Il faut <b>reculer</b>&#8239;: l’heure de départ est avant l’heure d’arrivée.' };
        return { ok: false, why: (k === 'fin' ? 'J’avance de ' : 'Je recule de ') + duree(dur2) + ' à partir de ' + hmin(hh, mm) + '&#8239;: ' + (Math.floor(dur2 / 60) ? (k === 'fin' ? '+ ' : '− ') + Math.floor(dur2 / 60) + '&nbsp;h donne ' + hmin(Math.floor((t0 + (k === 'fin' ? 1 : -1) * Math.floor(dur2 / 60) * 60) / 60), mm) + ', puis ' : '') + (k === 'fin' ? '+ ' : '− ') + (dur2 % 60) + '&nbsp;min.' };
      },
      solution: sol(hmin(Math.floor(cible / 60), cible % 60))
    };
  }
  function fris(d0, f) {                           // frise du temps : sauts de 1 h, 10 min, 1 min (aide)
    return function (fig, c) {
      var sauts = [], t = d0;
      fig.innerHTML = '<div class="mt-frise pj-carte"><p class="mt-frise__t">Fais des sauts sur la frise jusqu’à l’arrivée&#8239;:</p><div class="mt-frise__l" data-r="frise"></div>' +
        '<div class="pj-outils"><button type="button" class="pj-rond" data-s="60">+ 1 h</button><button type="button" class="pj-rond" data-s="10">+ 10 min</button><button type="button" class="pj-rond" data-s="1">+ 1 min</button><button type="button" class="pj-rond" data-s="rond">→ heure ronde</button><button type="button" class="pj-rond" data-s="x" aria-label="Annuler le dernier saut">↶</button></div></div>';
      function maj() {
        var h = '<span class="mt-frise__h">' + hmin(Math.floor(d0 / 60), d0 % 60) + '</span>', tt = d0;
        sauts.forEach(function (s) { tt += s; h += '<span class="mt-frise__s">+' + duree(s) + '</span><span class="mt-frise__h' + (tt === f ? ' est-arrivee' : '') + '">' + hmin(Math.floor(tt / 60), tt % 60) + '</span>'; });
        if (t > f) h += '<span class="mt-frise__trop">Tu as dépassé ' + hmin(Math.floor(f / 60), f % 60) + '&#8239;: annule le dernier saut.</span>';
        else if (t === f) h += '<span class="mt-frise__ok">Arrivé&#8239;! Additionne maintenant tes sauts.</span>';
        fig.querySelector('[data-r="frise"]').innerHTML = h;
      }
      fig.querySelector('.pj-outils').addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('[data-s]'); if (!b || fig.classList.contains('est-fige')) return;
        var s = b.getAttribute('data-s');
        if (s === 'x') { if (sauts.length) t -= sauts.pop(); }
        else { var v = s === 'rond' ? (60 - t % 60) % 60 || 60 : +s; if (t < f) { sauts.push(v); t += v; } }
        c.son.tic(); maj();
      });
      maj();
    };
  }

  /* ======================= 4e C : Grandeurs et mesures ======================= */
  function chU(type, avant, apres, opts) { return Object.assign({ type: type, w: 'pave', avant: avant, apres: apres }, opts); }
  function figTriangle(b, h, u) {
    var s = '<polygon class="mt-surf" points="40,170 300,170 120,40"/><path class="mt-inter" d="M120 40V170"/>' + '<path class="mt-angle" d="M120 160h10v10"/>' +
      txt(170, 192, uH(b, u), { r: 'cote', k: 'b' }) + txt(126, 112, uH(h, u), { r: 'cote', k: 'h', a: 'start' });
    return plan(360, 205, s, 'pj-plan--libre');
  }
  function figSolide(type, o) {
    var s = '', u = o.u;
    if (type === 'cylindre' || type === 'cone') {
      var cx = 180, yb = 180, rx = 80, ry = 22, yt = 40;
      s += '<path class="mt-surf" d="M' + (cx - rx) + ' ' + yb + (type === 'cone' ? 'L' + cx + ' ' + yt + 'L' + (cx + rx) + ' ' + yb : 'V' + yt + 'A' + rx + ' ' + ry + ' 0 0 1 ' + (cx + rx) + ' ' + yt + 'V' + yb) + 'A' + rx + ' ' + ry + ' 0 0 1 ' + (cx - rx) + ' ' + yb + 'Z"/>';
      s += '<path class="mt-cache" d="M' + (cx - rx) + ' ' + yb + 'A' + rx + ' ' + ry + ' 0 0 1 ' + (cx + rx) + ' ' + yb + '"/>';
      if (type === 'cylindre') s += '<ellipse class="mt-surf mt-surf--haut" cx="' + cx + '" cy="' + yt + '" rx="' + rx + '" ry="' + ry + '"/>';
      s += '<path class="mt-inter" d="M' + cx + ' ' + yt + 'V' + yb + '"/><path class="mt-rayon" d="M' + cx + ' ' + yb + (o.d ? 'M' + (cx - rx) + ' ' + yb + 'H' + (cx + rx) : 'H' + (cx + rx)) + '"/><circle class="mt-pt" cx="' + cx + '" cy="' + yb + '" r="3"/>';
      s += txt(cx + 6, (yt + yb) / 2, uH(o.h, u), { r: 'cote', k: 'h', a: 'start' }) + txt(o.d ? cx : cx + rx / 2, yb + ry + 16, uH(o.d || o.r, u), { r: 'cote', k: o.d ? 'd' : 'r' });
    } else if (type === 'pyramide') {
      var A = [70, 175], B = [250, 175], C = [300, 135], D = [120, 135], S = [185, 30], H = [185, 155];
      s += '<polygon class="mt-surf" points="' + [A, B, C, S].map(function (p) { return p.join(','); }).join(' ') + '"/><polygon class="mt-surf" points="' + [A, B, S].map(function (p) { return p.join(','); }).join(' ') + '"/>';
      s += '<path class="mt-cache" d="M' + A.join(' ') + 'L' + D.join(' ') + 'L' + C.join(' ') + 'M' + D.join(' ') + 'L' + S.join(' ') + '"/><path class="mt-inter" d="M' + S.join(' ') + 'L' + H.join(' ') + '"/><circle class="mt-pt" cx="' + H[0] + '" cy="' + H[1] + '" r="3"/>';
      s += txt(160, 195, uH(o.a, u), { r: 'cote', k: 'a' }) + txt(282, 165, uH(o.b, u), { r: 'cote', k: 'b', a: 'start' }) + txt(191, 104, uH(o.h, u), { r: 'cote', k: 'h', a: 'start' });
    } else if (type === 'pave' || type === 'cube') {
      var x0 = 80, y0 = 180, w = 170, hh = 100, dx = 60, dy = -40;
      if (type === 'cube') { w = 120; hh = 120; dx = 50; dy = -34; }
      s += '<path class="mt-surf" d="M' + x0 + ' ' + y0 + 'h' + w + 'v' + (-hh) + 'h' + (-w) + 'Z"/><path class="mt-surf mt-surf--haut" d="M' + x0 + ' ' + (y0 - hh) + 'l' + dx + ' ' + dy + 'h' + w + 'l' + (-dx) + ' ' + (-dy) + 'Z"/><path class="mt-surf mt-surf--cote" d="M' + (x0 + w) + ' ' + y0 + 'l' + dx + ' ' + dy + 'v' + (-hh) + 'l' + (-dx) + ' ' + (-dy) + 'Z"/>';
      s += '<path class="mt-cache" d="M' + x0 + ' ' + y0 + 'l' + dx + ' ' + dy + 'h' + w + 'M' + (x0 + dx) + ' ' + (y0 + dy) + 'v' + (-hh) + '"/>';
      s += txt(x0 + w / 2, y0 + 20, uH(o.a, u), { r: 'cote', k: 'a' });
      if (type === 'pave') s += txt(x0 + w + dx / 2 + 10, y0 + dy / 2 + 12, uH(o.b, u), { r: 'cote', k: 'b', a: 'start' }) + txt(x0 - 8, y0 - hh / 2 + 5, uH(o.c, u), { r: 'cote', k: 'c', a: 'end' });
    } else if (type === 'prisme') {
      var P0 = [70, 180], P1 = [200, 180], P2 = [70, 90], dx2 = 110, dy2 = -40;
      s += '<polygon class="mt-surf" points="' + [P0, P1, P2].map(function (p) { return p.join(','); }).join(' ') + '"/><path class="mt-surf mt-surf--cote" d="M' + P1.join(' ') + 'l' + dx2 + ' ' + dy2 + 'L' + (P2[0] + dx2) + ' ' + (P2[1] + dy2) + 'L' + P2.join(' ') + 'Z"/>';
      s += '<path class="mt-cache" d="M' + P0.join(' ') + 'l' + dx2 + ' ' + dy2 + 'L' + (P1[0] + dx2) + ' ' + (P1[1] + dy2) + 'M' + (P0[0] + dx2) + ' ' + (P0[1] + dy2) + 'L' + (P2[0] + dx2) + ' ' + (P2[1] + dy2) + '"/><path class="mt-angle" d="M70 170h10v10"/>';
      s += txt(135, 198, uH(o.a, u), { r: 'cote', k: 'a' }) + txt(62, 140, uH(o.b, u), { r: 'cote', k: 'b', a: 'end' }) + txt(265, 170, uH(o.h, u), { r: 'cote', k: 'h', a: 'start' });
    } else if (type === 'disque') {
      s += '<circle class="mt-surf" cx="180" cy="105" r="80"/><circle class="mt-pt" cx="180" cy="105" r="3"/>' + (o.d ? '<path class="mt-rayon" d="M100 105H260"/>' + txt(180, 96, uH(o.d, u), { r: 'cote', k: 'd' }) : '<path class="mt-rayon" d="M180 105H260"/>' + txt(220, 96, uH(o.r, u), { r: 'cote', k: 'r' }));
    }
    return plan(360, 228, s, 'pj-plan--libre');
  }
  function n14() {                                 // aires et volumes usuels
    var k = pick(['tri', 'disque', 'cube', 'pave', 'prisme', 'cylindre']), u = pick(['cm', 'm', 'dm']);
    if (k === 'tri') {
      var b = d1(2, 12), h = Q(ri(2, 9)), A = b.mul(h).div(2);
      return chU('aire-triangle', 'Aire =', u + '²', { fig: figTriangle(b, h, u), consigne: ['Calcule l’aire de ce triangle.'], aide: 'Aire d’un triangle = base × hauteur ÷ 2. La hauteur est perpendiculaire à la base.',
        verifier: function (r) { if (vaut(r.v, A)) return { ok: true }; var x = nb(r.v); if (x && x.q.eq(b.mul(h))) return { ok: false, why: 'N’oublie pas de diviser par 2&#8239;: le triangle est la moitié d’un rectangle de ' + fmt(b) + ' sur ' + fmt(h) + '.' }; return { ok: false, why: fmt(b) + ' × ' + fmt(h) + ' ÷ 2 = ' + fmt(A) + '.' }; },
        solution: sol(fmt(A) + '&nbsp;' + u + '²', fmt(b) + ' × ' + fmt(h) + ' ÷ 2 = ' + fmt(A)) });
    }
    if (k === 'disque') {
      var avecD = P.hasard() < 0.4, r0 = Q(ri(2, 12)), exact = P.hasard() < 0.5, c2 = r0.mul(r0), Ap = null;
      if (!exact) { for (var e = 0; e < 30; e++) { Ap = approx(c2, 1); if (Ap) break; r0 = Q(ri(2, 12)); c2 = r0.mul(r0); } if (!Ap) exact = true; }
      return chU('aire-disque', exact ? 'Aire =' : 'Aire ≈', u + '²', { pi: exact, fig: figSolide('disque', avecD ? { d: r0.mul(2), u: u } : { r: r0, u: u }),
        consigne: [exact ? 'Donne la <b>valeur exacte</b> de l’aire de ce disque (touche π).' : 'Donne une valeur approchée <b>au dixième</b> de l’aire de ce disque.'],
        aide: 'Aire d’un disque de rayon r&#8239;: π × r². ' + (avecD ? 'Ici on donne le diamètre&#8239;: r = d ÷ 2.' : '') + (exact ? ' La valeur exacte garde π (par exemple 9π).' : ' Utilise la touche π, puis arrondis au dixième.'),
        verifier: function (r) {
          var x = nb(r.v); if (!x) return { ok: false, why: 'Écris un nombre.' };
          if (exact ? (x.pi && x.q.eq(c2)) : (!x.pi && (x.q.eq(Ap.pi) || x.q.eq(Ap.t)))) return { ok: true };
          if (exact && !x.pi) return { ok: false, why: 'On demande la valeur exacte&#8239;: garde π, l’aire vaut ' + fmt(c2) + 'π.' };
          if (!exact && x.pi) return { ok: false, why: 'On demande une valeur approchée&#8239;: calcule ' + fmt(c2) + ' × π avec la calculatrice.' };
          var v = x.q.val() / (x.pi ? 1 : PI);
          if (Math.abs(v - r0.val() * 2) < 0.06) return { ok: false, why: 'Tu as calculé π × d (le périmètre&#8239;!). L’aire est π × r × r.' };
          if (Math.abs(v - 2 * r0.val()) > 0.06 && Math.abs(v - 4 * c2.val()) < 0.06) return { ok: false, why: 'Tu as utilisé le diamètre à la place du rayon&#8239;: r = ' + fmt(r0) + '.' };
          return { ok: false, why: 'π × ' + fmt(r0) + '² = π × ' + fmt(r0) + ' × ' + fmt(r0) + ' = ' + fmt(c2) + 'π' + (exact ? '.' : ' ≈ ' + fmt(Ap.pi) + '.') };
        },
        solution: sol(exact ? fmt(c2) + 'π&nbsp;' + u + '²' : fmt(Ap.pi) + '&nbsp;' + u + '²', 'π × ' + fmt(r0) + '² = ' + fmt(c2) + 'π') });
    }
    if (k === 'cube') {
      var a = pick([Q(ri(2, 10)), d1(1, 5)]), V = a.mul(a).mul(a);
      return chU('volume-cube', 'V =', '', { unites: [u + '²', u + '³'], fig: figSolide('cube', { a: a, u: u }), consigne: ['Calcule le volume de ce cube et choisis l’unité.'], aide: 'Volume d’un cube d’arête a&#8239;: a³ = a × a × a.',
        verifier: function (r) { var x = nb(r.v); if (!x) return { ok: false, why: 'Écris un nombre.' }; if (x.q.eq(V) && r.unite === u + '³') return { ok: true }; if (x.q.eq(V)) return { ok: false, why: 'Le nombre est juste, mais un volume s’exprime en ' + u + '³ (' + u + '² est une unité d’aire).' }; if (x.q.eq(a.mul(3))) return { ok: false, why: 'a³ n’est pas 3 × a&#8239;: c’est a × a × a.' }; if (x.q.eq(a.mul(a))) return { ok: false, why: 'a² est l’aire d’une face. Le volume est a × a × a.' }; return { ok: false, why: fmt(a) + ' × ' + fmt(a) + ' × ' + fmt(a) + ' = ' + fmt(V) + '.' }; },
        solution: sol(fmt(V) + '&nbsp;' + u + '³', fmt(a) + '³ = ' + fmt(V)) });
    }
    if (k === 'pave') {
      var L = Q(ri(2, 12)), l = d1(1, 6), hp = Q(ri(2, 9)), Vp = L.mul(l).mul(hp);
      return chU('volume-pave', 'V =', u + '³', { fig: figSolide('pave', { a: L, b: l, c: hp, u: u }), consigne: ['Calcule le volume de ce pavé droit.'], aide: 'Volume d’un pavé droit&#8239;: L × ℓ × h.',
        verifier: function (r) { if (vaut(r.v, Vp)) return { ok: true }; var x = nb(r.v); if (x && x.q.eq(L.add(l).add(hp))) return { ok: false, why: 'On multiplie les trois dimensions, on ne les additionne pas.' }; return { ok: false, why: 'Volume d’un pavé droit = L × ℓ × h&#8239;: ' + fmt(L) + ' × ' + fmt(l) + ' × ' + fmt(hp) + '. Vérifie ta multiplication.' }; },
        solution: sol(fmt(Vp) + '&nbsp;' + u + '³', fmt(L) + ' × ' + fmt(l) + ' × ' + fmt(hp) + ' = ' + fmt(Vp)) });
    }
    if (k === 'prisme') {
      var pa = Q(ri(2, 9)), pb = Q(ri(2, 8)), ph = Q(ri(3, 12)), base = pa.mul(pb).div(2), Vr = base.mul(ph);
      return chU('volume-prisme', 'V =', u + '³', { fig: figSolide('prisme', { a: pa, b: pb, h: ph, u: u }), consigne: ['Ce prisme droit a pour base un triangle rectangle. Calcule son volume.'], aide: 'Volume d’un prisme droit = aire de la base × hauteur. La base est un triangle rectangle&#8239;: son aire est ' + fmt(pa) + ' × ' + fmt(pb) + ' ÷ 2.',
        verifier: function (r) { if (vaut(r.v, Vr)) return { ok: true }; var x = nb(r.v); if (x && x.q.eq(pa.mul(pb).mul(ph))) return { ok: false, why: 'L’aire de la base (un triangle) est ' + fmt(pa) + ' × ' + fmt(pb) + ' ÷ 2 = ' + fmt(base) + '&#8239;: n’oublie pas le ÷ 2.' }; return { ok: false, why: 'Aire de la base = ' + fmt(base) + '&#8239;; V = ' + fmt(base) + ' × ' + fmt(ph) + '.' }; },
        solution: sol(fmt(Vr) + '&nbsp;' + u + '³', fmt(pa) + ' × ' + fmt(pb) + ' ÷ 2 = ' + fmt(base) + ', puis ' + fmt(base) + ' × ' + fmt(ph) + ' = ' + fmt(Vr)) });
    }
    var rc = Q(ri(1, 8)), hc = Q(ri(2, 15)), coef = rc.mul(rc).mul(hc), avecDc = P.hasard() < 0.35;
    return chU('volume-cylindre', 'V =', u + '³', { pi: true, fig: figSolide('cylindre', avecDc ? { d: rc.mul(2), h: hc, u: u } : { r: rc, h: hc, u: u }), consigne: ['Donne la <b>valeur exacte</b> du volume de ce cylindre (touche π).'], aide: 'Cylindre&#8239;: V = aire de la base × hauteur = π × r² × h.' + (avecDc ? ' On donne le diamètre&#8239;: r = d ÷ 2.' : ''),
      verifier: function (r) { var x = nb(r.v); if (!x) return { ok: false, why: 'Écris un nombre suivi de π.' }; if (x.pi && x.q.eq(coef)) return { ok: true }; if (!x.pi) return { ok: false, why: 'Valeur exacte&#8239;: garde π (' + kpi(coef) + ').' }; if (avecDc && x.q.eq(coef.mul(4))) return { ok: false, why: 'Tu as utilisé le diamètre au lieu du rayon&#8239;: r = ' + fmt(rc.mul(2)) + ' ÷ 2 = ' + fmt(rc) + '.' }; if (x.q.eq(rc.mul(2).mul(hc))) return { ok: false, why: 'r² veut dire r × r, et non 2 × r&#8239;: ici ' + fmt(rc) + '² = ' + fmt(rc.mul(rc)) + '.' }; return { ok: false, why: 'π × ' + fmt(rc) + '² × ' + fmt(hc) + ' = π × ' + fmt(rc.mul(rc)) + ' × ' + fmt(hc) + ' = ' + kpi(coef) + '.' }; },
      solution: sol(kpi(coef) + '&nbsp;' + u + '³', 'π × ' + fmt(rc) + '² × ' + fmt(hc)) });
  }
  function n15() {                                 // pyramide et cône
    var k = pick(['pyr-carre', 'pyr-rect', 'cone-ex', 'cone-ap', 'tiers']), u = pick(['cm', 'm', 'dm']);
    if (k === 'tiers') {
      var V = Q(ri(4, 40) * 3), quoi = pick(['prisme', 'cylindre']);
      return chU('pyramide-tiers', 'V =', u + '³', { consigne: ['Un ' + quoi + ' a un volume de ' + m(uH(V, u + '³')) + '. Quel est le volume ' + (quoi === 'prisme' ? 'd’une pyramide' : 'd’un cône') + ' de même base et de même hauteur&#8239;?'], aide: 'Le volume d’une pyramide (ou d’un cône) est le tiers du volume du prisme (ou du cylindre) de même base et de même hauteur.',
        verifier: function (r) { if (vaut(r.v, V.div(3))) return { ok: true }; var x = nb(r.v); if (x && x.q.eq(V.mul(3))) return { ok: false, why: 'La pyramide (ou le cône) est plus petite&#8239;: on divise par 3, on ne multiplie pas.' }; return { ok: false, why: 'C’est le tiers&#8239;: ' + fmt(V) + ' ÷ 3.' }; },
        solution: sol(fmt(V.div(3)) + '&nbsp;' + u + '³', fmt(V) + ' ÷ 3') });
    }
    if (k === 'pyr-carre' || k === 'pyr-rect') {
      var a, b, h, B, Vp;
      for (var e = 0; e < 200; e++) { a = Q(ri(2, 12)); b = k === 'pyr-carre' ? a : pick([Q(ri(2, 10)), d1(1, 8)]); h = pick([Q(ri(2, 15)), d1(1, 9)]); B = a.mul(b); Vp = B.mul(h).div(3); if (Vp.estDecimal() && Vp.d <= 100) break; }
      return chU('volume-pyramide', 'V =', u + '³', { fig: figSolide('pyramide', { a: a, b: b, h: h, u: u }), consigne: ['Cette pyramide a pour base un ' + (k === 'pyr-carre' ? 'carré' : 'rectangle') + '. Calcule son volume.'], aide: 'Volume d’une pyramide = aire de la base × hauteur ÷ 3. Ici, aire de la base = ' + fmt(a) + ' × ' + fmt(b) + '.',
        verifier: function (r) { if (vaut(r.v, Vp)) return { ok: true }; var x = nb(r.v); if (x && x.q.eq(B.mul(h))) return { ok: false, why: 'N’oublie pas de diviser par 3&#8239;: c’est la formule de la pyramide.' }; if (x && x.q.eq(B.mul(h).div(2))) return { ok: false, why: 'Pour une pyramide, on divise par <b>3</b>, pas par 2.' }; return { ok: false, why: 'B = ' + fmt(a) + ' × ' + fmt(b) + ' = ' + fmt(B) + '&#8239;; V = ' + fmt(B) + ' × ' + fmt(h) + ' ÷ 3.' }; },
        solution: sol(fmt(Vp) + '&nbsp;' + u + '³', fmt(B) + ' × ' + fmt(h) + ' ÷ 3 = ' + fmt(B.mul(h)) + ' ÷ 3 = ' + fmt(Vp)) });
    }
    var r, hc, cf, avecD = P.hasard() < 0.4, ex = k === 'cone-ex', A = null;
    for (var e2 = 0; e2 < 300; e2++) {
      r = pick([Q(ri(1, 9)), d1(1, 6)]); hc = pick([Q(ri(2, 15)), d1(1, 9)]); cf = r.mul(r).mul(hc).div(3);
      if (!cf.estDecimal() || cf.d > 1000) continue;
      if (!ex) { A = approx(cf, 1); if (!A) continue; }
      break;
    }
    return chU('volume-cone', ex ? 'V =' : 'V ≈', u + '³', { pi: ex, fig: figSolide('cone', avecD ? { d: r.mul(2), h: hc, u: u } : { r: r, h: hc, u: u }),
      consigne: [ex ? 'Donne la <b>valeur exacte</b> du volume de ce cône de révolution (touche π).' : 'Donne une valeur approchée <b>au dixième</b> du volume de ce cône de révolution.'],
      aide: 'Cône de rayon r et de hauteur h&#8239;: V = π × r² × h ÷ 3.' + (avecD ? ' On donne le diamètre&#8239;: r = d ÷ 2.' : '') + (ex ? ' Garde π dans le résultat.' : ' Utilise la touche π, puis arrondis au dixième.'),
      verifier: function (rr) {
        var x = nb(rr.v); if (!x) return { ok: false, why: 'Écris un nombre.' };
        if (ex ? (x.pi && x.q.eq(cf)) : (!x.pi && (x.q.eq(A.pi) || x.q.eq(A.t)))) return { ok: true };
        if (ex && !x.pi) return { ok: false, why: 'On demande la valeur exacte&#8239;: garde π (' + kpi(cf) + ').' };
        if (!ex && x.pi) return { ok: false, why: 'On demande une valeur approchée&#8239;: remplace π par sa valeur avec la calculatrice.' };
        var v = x.pi ? x.q.val() : x.q.val() / PI, base = r.mul(r).mul(hc).val();
        if (Math.abs(v - base) < 0.06) return { ok: false, why: 'N’oublie pas de diviser par 3&#8239;: le cône est le tiers du cylindre.' };
        if (avecD && Math.abs(v - 4 * cf.val()) < 0.06) return { ok: false, why: 'Tu as utilisé le diamètre au lieu du rayon&#8239;: r = ' + fmt(r) + '.' };
        return { ok: false, why: 'Volume d’un cône = π × r² × h ÷ 3, avec r = ' + fmt(r) + ' et h = ' + fmt(hc) + '&#8239;: π × ' + fmt(r.mul(r)) + ' × ' + fmt(hc) + ' ÷ 3 = ' + kpi(cf) + '' + (ex ? '.' : ' ≈ ' + fmt(A.pi) + '.') };
      },
      solution: sol(ex ? kpi(cf) + '&nbsp;' + u + '³' : fmt(A.pi) + '&nbsp;' + u + '³', 'π × ' + fmt(r) + '² × ' + fmt(hc) + ' ÷ 3 = ' + kpi(cf) + '') });
  }
  var UV = { 'm³': Q(1000), 'dm³': Q(1), 'cm³': Q(1, 1000), L: Q(1), mL: Q(1, 1000) };   // en litres (1 dm³ = 1 L)
  function n16() {                                 // contenances et aquarium
    var k = pick(['conv', 'conv', 'aqua', 'aqua', 'plein']);
    if (k === 'conv') {
      var paires = [['L', 'cm³'], ['cm³', 'L'], ['mL', 'L'], ['L', 'mL'], ['m³', 'L'], ['L', 'm³'], ['dm³', 'L'], ['cm³', 'mL'], ['dm³', 'cm³'], ['m³', 'dm³']], pr = pick(paires), v, res;
      for (var e = 0; e < 100; e++) { v = pick([Q(ri(1, 9)), d1(0.1, 9.9), Q(ri(10, 950)), Q(ri(1, 99), 100), Q(ri(1000, 9000))]); res = v.mul(UV[pr[0]]).div(UV[pr[1]]); if (res.estDecimal() && res.d <= 1000 && res.val() <= 1e7) break; }
      var rap = UV[pr[0]].div(UV[pr[1]]), envers = v.div(rap);
      return chU('contenance-convertir', fmt(v) + '&nbsp;' + pr[0] + ' =', pr[1], { consigne: ['Convertis ' + m(fmt(v) + '&nbsp;' + pr[0]) + ' en <b>' + pr[1] + '</b>.'], aide: '1&nbsp;dm³ = 1&nbsp;L&#8239;; 1&nbsp;cm³ = 1&nbsp;mL&#8239;; 1&nbsp;m³ = 1' + P.FIN + '000&nbsp;L&#8239;; 1&nbsp;L = 1' + P.FIN + '000&nbsp;mL (donc 1&nbsp;dm³ = 1' + P.FIN + '000&nbsp;cm³).',
        verifier: function (r) { if (vaut(r.v, res)) return { ok: true }; var x = nb(r.v); if (x && !rap.eq(Q(1)) && x.q.eq(envers)) return { ok: false, why: 'Mauvais sens&#8239;: ' + (rap.cmp(Q(1)) > 0 ? 'le ' + pr[1] + ' est plus petit que le ' + pr[0] + ', il en faut plus.' : 'le ' + pr[1] + ' est plus grand que le ' + pr[0] + ', il en faut moins.') }; if (x && pr.indexOf('m³') >= 0 && (x.q.eq(v.mul(100)) || x.q.eq(v.div(100)))) return { ok: false, why: '1&nbsp;m³ = 1' + P.FIN + '000&nbsp;L, et non 100&nbsp;L.' }; return { ok: false, why: '1&nbsp;' + pr[0] + ' = ' + fmt(rap) + '&nbsp;' + pr[1] + '&#8239;: ' + fmt(v) + ' × ' + fmt(rap) + ' = ' + fmt(res) + '.' }; },
        solution: sol(fmt(v) + '&nbsp;' + pr[0] + ' = ' + fmt(res) + '&nbsp;' + pr[1]) });
    }
    var L, l, H, h, VL;
    for (var e2 = 0; e2 < 300; e2++) { L = pick([40, 50, 60, 80, 100, 120]); l = pick([20, 25, 30, 40, 50]); H = pick([30, 40, 50, 60]); h = ri(5, H - 5); VL = Q(L * l * h, 1000); if (VL.estDecimal() && VL.d <= 10) break; }
    if (k === 'plein') {
      var Vp = Q(L * l * H, 1000);
      return chU('aquarium-plein', 'Contenance =', 'L', { fig: figAqua(L, l, H), consigne: ['Combien de litres d’eau faut-il pour remplir complètement cet aquarium en forme de pavé droit&#8239;?'], aide: 'Calcule le volume en cm³ (L × ℓ × h), puis convertis&#8239;: 1' + P.FIN + '000&nbsp;cm³ = 1&nbsp;dm³ = 1&nbsp;L.',
        verifier: function (r) { if (vaut(r.v, Vp)) return { ok: true }; var x = nb(r.v); if (x && x.q.eq(Q(L * l * H))) return { ok: false, why: 'Ce volume est en cm³. Convertis en litres&#8239;: 1&nbsp;L = 1' + P.FIN + '000&nbsp;cm³, donc on divise par 1' + P.FIN + '000.' }; return { ok: false, why: L + ' × ' + l + ' × ' + H + ' = ' + fmt(Q(L * l * H)) + '&nbsp;cm³ = ' + fmt(Vp) + '&nbsp;L.' }; },
        solution: sol(fmt(Vp) + '&nbsp;L', L + ' × ' + l + ' × ' + H + ' = ' + fmt(Q(L * l * H)) + '&nbsp;cm³ = ' + fmt(Vp) + '&nbsp;dm³') });
    }
    return {
      type: 'aquarium-niveau', w: 'niveau', Lq: Q(L), lq: Q(l), H: H, h0: 0,
      consigne: ['Fais monter l’eau pour verser exactement ' + m(fmt(VL) + '&nbsp;L') + ' dans cet aquarium en forme de pavé droit.'],
      aide: fmt(VL) + '&nbsp;L = ' + fmt(VL) + '&nbsp;dm³ = ' + fmt(VL.mul(1000)) + '&nbsp;cm³. Le volume d’eau est ' + L + ' × ' + l + ' × (hauteur d’eau)&#8239;: cherche la hauteur qui donne ce volume.',
      verifier: function (r) {
        if (r.h === h) return { ok: true };
        var v = Q(L * l * r.h, 1000);
        return { ok: false, why: 'Avec ' + r.h + '&nbsp;cm d’eau, le volume est ' + L + ' × ' + l + ' × ' + r.h + ' = ' + fmt(Q(L * l * r.h)) + '&nbsp;cm³ = ' + fmt(v) + '&nbsp;L, ' + (v.cmp(VL) > 0 ? 'c’est trop.' : 'ce n’est pas assez.') };
      },
      solution: sol(h + '&nbsp;cm d’eau', fmt(VL.mul(1000)) + ' ÷ (' + L + ' × ' + l + ') = ' + fmt(VL.mul(1000)) + ' ÷ ' + fmt(Q(L * l)) + ' = ' + h)
    };
    function figAqua(a, b, c) {
      var x0 = 60, y0 = 190, w = 200, hh = 120, dx = 50, dy = -30;
      return plan(360, 220, '<path class="mt-eau" d="M' + x0 + ' ' + y0 + 'h' + w + 'l' + dx + ' ' + dy + 'v' + (-hh) + 'h' + (-w) + 'l' + (-dx) + ' ' + (-dy) + 'Z" opacity=".35"/><path class="mt-vitre" d="M' + x0 + ' ' + y0 + 'h' + w + 'l' + dx + ' ' + dy + 'v' + (-hh) + 'h' + (-w) + 'l' + (-dx) + ' ' + (-dy) + 'Z M' + x0 + ' ' + (y0 - hh) + 'h' + w + 'l' + dx + ' ' + dy + 'M' + (x0 + w) + ' ' + y0 + 'v' + (-hh) + '"/>' +
        txt(x0 + w / 2, y0 + 20, a + '&nbsp;cm', { r: 'cote', k: 'L' }) + txt(x0 + w + dx / 2 + 12, y0 + dy / 2 + 12, b + '&nbsp;cm', { r: 'cote', k: 'l', a: 'start' }) + txt(x0 - 8, y0 - hh / 2, c + '&nbsp;cm', { r: 'cote', k: 'H', a: 'end' }), 'pj-plan--libre');
    }
  }
  function n17() {                                 // vitesses et débits (grandeurs quotients)
    var k = pick(['kmh-ms', 'kmh-ms', 'ms-kmh', 'm3s-Lmin', 'Lmin-Lh', 'Ls-m3h', 'distance']);
    if (k === 'kmh-ms') {
      var v = pick([18, 36, 54, 72, 90, 108, 126, 144, 45, 80, 100, 130, 50, 110]), ex = v % 9 === 0, res = Q(v * 1000, 3600), A = ex ? res : P.arrondi(v / 3.6, 1);
      if (!ex && P.presDuMilieu(v / 3.6, 1)) { v = 72; ex = true; res = Q(20); A = res; }
      return chU('kmh-ms', fmt(Q(v)) + '&nbsp;km/h ' + (ex ? '=' : '≈'), 'm/s', { consigne: ['Convertis ' + m(v + '&nbsp;km/h') + ' en <b>m/s</b>' + (ex ? '.' : ' (arrondis au dixième).')], aide: v + '&nbsp;km/h, c’est ' + v + '&nbsp;km parcourus en 1&nbsp;h, soit ' + fmt(Q(v * 1000)) + '&nbsp;m en 3' + P.FIN + '600&nbsp;s. Combien de mètres en 1&nbsp;s&#8239;?',
        verifier: function (r) { if (vaut(r.v, A)) return { ok: true }; var x = nb(r.v); if (x && Math.abs(x.q.val() - v * 1000 / 60) < 1) return { ok: false, why: 'Tu as divisé par 60 seulement&#8239;: 1&nbsp;h = 3' + P.FIN + '600&nbsp;s, pas 60&nbsp;s.' }; if (x && Math.abs(x.q.val() - v * 3.6) < 0.06) return { ok: false, why: 'Mauvais sens&#8239;: en une seconde, on parcourt beaucoup moins qu’en une heure. On divise ' + fmt(Q(v * 1000)) + ' par 3' + P.FIN + '600.' }; return { ok: false, why: fmt(Q(v * 1000)) + '&nbsp;m ÷ 3' + P.FIN + '600&nbsp;s ' + (ex ? '= ' : '≈ ') + fmt(A) + '&nbsp;m/s.' }; },
        solution: sol(v + '&nbsp;km/h ' + (ex ? '= ' : '≈ ') + fmt(A) + '&nbsp;m/s', fmt(Q(v * 1000)) + ' ÷ 3' + P.FIN + '600') });
    }
    if (k === 'ms-kmh') {
      var w = pick([Q(ri(2, 40)), d1(1, 30)]), r2 = w.mul(Q(36, 10));
      return chU('ms-kmh', fmt(w) + '&nbsp;m/s =', 'km/h', { consigne: ['Convertis ' + m(fmt(w) + '&nbsp;m/s') + ' en <b>km/h</b>.'], aide: fmt(w) + '&nbsp;m/s, c’est ' + fmt(w) + '&nbsp;m en 1&nbsp;s, donc ' + fmt(w) + ' × 3' + P.FIN + '600&nbsp;m en 1&nbsp;h. Convertis ensuite ces mètres en km.',
        verifier: function (r) { if (vaut(r.v, r2)) return { ok: true }; var x = nb(r.v); if (x && x.q.eq(w.mul(3600))) return { ok: false, why: 'Ce sont des mètres par heure&#8239;: convertis en km (÷ 1' + P.FIN + '000).' }; if (x && x.q.eq(w.mul(60))) return { ok: false, why: '1&nbsp;h = 3' + P.FIN + '600&nbsp;s, pas 60.' }; return { ok: false, why: fmt(w) + ' × 3' + P.FIN + '600 = ' + fmt(w.mul(3600)) + '&nbsp;m en 1&nbsp;h = ' + fmt(r2) + '&nbsp;km en 1&nbsp;h.' }; },
        solution: sol(fmt(w) + '&nbsp;m/s = ' + fmt(r2) + '&nbsp;km/h', fmt(w) + ' × 3' + P.FIN + '600 ÷ 1' + P.FIN + '000') });
    }
    if (k === 'm3s-Lmin') {
      var d = pick([Q(ri(1, 60)), d1(0.1, 5)]), r3 = d.mul(60000);
      return chU('m3s-Lmin', fmt(d) + '&nbsp;m³/s =', 'L/min', { consigne: ['Un fleuve a un débit de ' + m(fmt(d) + '&nbsp;m³/s') + '. Convertis ce débit en <b>L/min</b>.'], aide: fmt(d) + '&nbsp;m³/s&#8239;: il s’écoule ' + fmt(d) + '&nbsp;m³ = ' + fmt(d.mul(1000)) + '&nbsp;L en 1&nbsp;s. En 60&nbsp;s, il s’écoule 60 fois plus.',
        verifier: function (r) { if (vaut(r.v, r3)) return { ok: true }; var x = nb(r.v); if (x && x.q.eq(d.mul(1000))) return { ok: false, why: 'Ça, ce sont des litres par <b>seconde</b>. En une minute (60&nbsp;s), il en passe 60 fois plus.' }; if (x && x.q.eq(d.mul(6000))) return { ok: false, why: '1&nbsp;m³ = 1' + P.FIN + '000&nbsp;L (et non 100&nbsp;L).' }; return { ok: false, why: fmt(d.mul(1000)) + '&nbsp;L par seconde, donc ' + fmt(d.mul(1000)) + ' × 60 = ' + fmt(r3) + '&nbsp;L par minute.' }; },
        solution: sol(fmt(r3) + '&nbsp;L/min', fmt(d) + ' × 1' + P.FIN + '000 × 60') });
    }
    if (k === 'Lmin-Lh') {
      var q = pick([Q(ri(2, 40)), d1(0.5, 12)]), r4 = q.mul(60);
      return chU('Lmin-Lh', fmt(q) + '&nbsp;L/min =', 'L/h', { consigne: ['Un robinet a un débit de ' + m(fmt(q) + '&nbsp;L/min') + '. Convertis ce débit en <b>L/h</b>.'], aide: fmt(q) + '&nbsp;L en 1&nbsp;min&#8239;; 1&nbsp;h = 60&nbsp;min.',
        verifier: function (r) { if (vaut(r.v, r4)) return { ok: true }; var x = nb(r.v); if (x && x.q.eq(q.div(60))) return { ok: false, why: 'En une heure il coule <b>plus</b> qu’en une minute&#8239;: on multiplie par 60.' }; return { ok: false, why: 'En 1&nbsp;h = 60&nbsp;min, il coule 60 fois plus qu’en 1&nbsp;min&#8239;: ' + fmt(q) + ' × 60.' }; },
        solution: sol(fmt(r4) + '&nbsp;L/h', fmt(q) + ' × 60') });
    }
    if (k === 'Ls-m3h') {
      var s = pick([Q(ri(1, 50)), d1(0.5, 10)]), r5 = s.mul(Q(36, 10));
      return chU('Ls-m3h', fmt(s) + '&nbsp;L/s =', 'm³/h', { consigne: ['Une pompe débite ' + m(fmt(s) + '&nbsp;L/s') + '. Convertis ce débit en <b>m³/h</b>.'], aide: 'En 1&nbsp;h = 3' + P.FIN + '600&nbsp;s, la pompe débite ' + fmt(s) + ' × 3' + P.FIN + '600&nbsp;L. Puis 1' + P.FIN + '000&nbsp;L = 1&nbsp;m³.',
        verifier: function (r) { if (vaut(r.v, r5)) return { ok: true }; var x = nb(r.v); if (x && x.q.eq(s.mul(3600))) return { ok: false, why: 'Ce sont des litres par heure&#8239;: convertis en m³ (1' + P.FIN + '000&nbsp;L = 1&nbsp;m³).' }; return { ok: false, why: fmt(s) + ' × 3' + P.FIN + '600 = ' + fmt(s.mul(3600)) + '&nbsp;L = ' + fmt(r5) + '&nbsp;m³ en 1&nbsp;h.' }; },
        solution: sol(fmt(r5) + '&nbsp;m³/h', fmt(s) + ' × 3' + P.FIN + '600 ÷ 1' + P.FIN + '000') });
    }
    var vit = pick([30, 45, 60, 72, 75, 80, 90, 96, 105, 120]), mins = pick([10, 12, 15, 20, 30, 40, 45, 50, 90]), dist = Q(vit * mins, 60), qui = pick(['Un camion', 'Un train', 'Un car']);
    if (!dist.estDecimal() || dist.d > 10) { vit = 90; mins = 20; dist = Q(30); }
    return chU('distance', 'Distance =', 'km', { consigne: [qui + ' roule à la vitesse constante de ' + m(vit + '&nbsp;km/h') + '. Quelle distance parcourt-il en ' + m(mins + '&nbsp;min') + '&#8239;?'], aide: vit + '&nbsp;km/h, c’est ' + vit + '&nbsp;km en 60&nbsp;min. La distance est proportionnelle à la durée.',
      verifier: function (r) { if (vaut(r.v, dist)) return { ok: true }; var x = nb(r.v); if (x && x.q.eq(Q(vit * mins))) return { ok: false, why: 'Tu as multiplié par ' + mins + ' comme si c’étaient des heures. Pense «&#8239;' + vit + '&nbsp;km en 60&nbsp;min&#8239;»&#8239;: en ' + mins + '&nbsp;min, on parcourt ' + vit + ' × ' + mins + ' ÷ 60.' }; if (x && x.q.eq(Q(vit * mins, 100))) return { ok: false, why: '1&nbsp;h = 60&nbsp;min, pas 100&nbsp;min&#8239;: on divise par 60.' }; return { ok: false, why: vit + '&nbsp;km en 60&nbsp;min, donc en ' + mins + '&nbsp;min&#8239;: ' + vit + ' × ' + mins + ' ÷ 60 = ' + fmt(dist) + '&nbsp;km.' }; },
      solution: sol(fmt(dist) + '&nbsp;km', vit + ' × ' + mins + ' ÷ 60 = ' + fmt(dist)) });
  }

  MT.NIVEAUX = {
    1: { t: 'Mesurer et tracer à la règle', g: n1 }, 2: { t: 'Convertir des longueurs', g: n2 }, 3: { t: 'Faire le tour d’une figure', g: n3 },
    4: { t: 'Carré, rectangle et côté manquant', g: n4 }, 5: { t: 'Le cercle et le nombre π', g: n5 },
    6: { t: 'Compter des unités d’aire', g: n6 }, 7: { t: 'Convertir des aires', g: n7 }, 8: { t: 'Aire du carré et du rectangle', g: n8 },
    9: { t: 'Compter les cubes', g: n9 }, 10: { t: 'Remplir une boîte de cm³', g: n10 },
    11: { t: 'Lire et régler l’heure', g: n11 }, 12: { t: 'Convertir des durées', g: n12 }, 13: { t: 'Calculer une durée, un horaire', g: n13 },
    14: { t: 'Aires et volumes usuels', g: n14 }, 15: { t: 'Pyramide et cône', g: n15 }, 16: { t: 'Volumes et contenances', g: n16 }, 17: { t: 'Vitesses et débits', g: n17 }
  };
  MT.PACKS = [
    { classe: '6e', ch: 'M1', titre: 'Longueurs et périmètres', url: '/6e/m1/', ami: 'pitou', niv: [1, 2, 3, 4, 5] },
    { classe: '6e', ch: 'M2', titre: 'Aires', url: '/6e/m2/', ami: 'pitou', niv: [6, 7, 8] },
    { classe: '6e', ch: 'M3', titre: 'Volumes', url: '/6e/m3/', ami: 'pitou', niv: [9, 10] },
    { classe: '6e', ch: 'M4', titre: 'Durées', url: '/6e/m4/', ami: 'pitou', niv: [11, 12, 13] },
    { classe: '4e', ch: 'C', titre: 'Grandeurs et mesures', url: '/4e/c/', ami: 'pitou', niv: [14, 15, 16, 17] }
  ];
}());
