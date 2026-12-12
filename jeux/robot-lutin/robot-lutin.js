/* jeux/robot-lutin/robot-lutin.js — π Pi : « Boulon, le robot-lutin » (famille de jeux F5).
   Puzzles de programmation par blocs sur la scène du lutin des carnets : le script de l'élève est écrit avec les mots exacts
   des blocs (même syntaxe que le carnet), lu par PiLutin.analyser (assets/carnet/pi-lutin.js), puis exécuté ici, pas à pas.
   - Téléphone d'abord : on touche un bloc de la palette, il se pose à l'endroit marqué « ici » ; on touche un bloc du script
     pour régler ses nombres, le déplacer ou l'enlever. Nombre de blocs limité : le défi de Kamé donne la 3e étoile.
   - Classe : ?classe=6e|5e|4e|3e (sinon la classe choisie sur la page Jeux, « pi-jeux-classe »), ?niveaux=1-4 (puzzles d'un
     chapitre), ?niveau=N (ouvre le puzzle N).
   - Médailles PAR CLASSE, fiche « robot-lutin@<classe> » du passeport des jeux (« sigma-passeport-v1 », même règle de stockage
     que les autres jeux : appareil personnel → localStorage, ordinateur partagé → sessionStorage) :
       Bronze = tous les puzzles de la classe réussis ; Argent = 2 étoiles partout ; Or = 3 étoiles partout (défi de Kamé) ;
       Platine = l'Or, avec chaque puzzle réussi en 3 étoiles dans le temps visé.
   - Thème jour / nuit : clé « pi-theme » de Pi. Sons : Web Audio, synthétisés ici (originaux), bouton « Sons » (« robot-lutin-son »).
   - Rien n'est envoyé : aucune requête réseau, tout reste dans le navigateur. */
(function () {
  'use strict';
  var d = document, W = window, D = W.RL_DONNEES, PACKS = D.packs;
  var SLUG = 'robot-lutin', TITRE = 'Boulon, le robot-lutin', CLASSES = ['6e', '5e', '4e', '3e'];
  var LIMITE = 3000;                              // blocs exécutés au plus (boucle sans fin)
  function $(s, r) { return (r || d).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || d).querySelectorAll(s)); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function norm(s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’ʼ`]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase(); }
  function fr(v) { var r = Math.round(v * 100) / 100; return String(r).replace('.', ',').replace('-', '−'); }
  function hasard(t) { return t[Math.floor(Math.random() * t.length)]; }
  var reduit = W.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ═════════════ stockage (même règle que les jeux de Pi) ═════════════ */
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function store() { try { return lsGet('sigma-appareil') === 'perso' ? localStorage : sessionStorage; } catch (e) { return null; } }
  var SP = W.SigmaProg || null;
  function passeport() {
    if (SP) return SP.load();
    try { var p = JSON.parse(store().getItem('sigma-passeport-v1')); return p && p.games ? p : { games: {} }; } catch (e) { return { games: {} }; }
  }
  function sauverPasseport(p) { if (SP) SP.save(p); else try { store().setItem('sigma-passeport-v1', JSON.stringify(p)); } catch (e) {} }
  var CLE_X = 'robot-lutin-v1';                   // scripts en cours et meilleurs temps (même stockage que le passeport)
  function extras() { try { var o = JSON.parse(store().getItem(CLE_X)); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function sauverExtras(o) { try { store().setItem(CLE_X, JSON.stringify(o)); } catch (e) {} }
  function fiche(c) { return SLUG + '@' + c; }

  /* ═════════════ blocs : modèle, texte, comptage ═════════════ */
  var NOMS = {
    avancer: 'avancer', droite: 'tourner ↻', gauche: 'tourner ↺', orienter: 's’orienter à', aller: 'aller à x: y:', ajx: 'ajouter à x', ajy: 'ajouter à y',
    stylo: 'stylo en position d’écriture', relever: 'relever le stylo', repeter: 'répéter … fois', jusqua: 'répéter jusqu’à ce que', si: 'si … alors',
    sinon: 'si … alors … sinon', mettre: 'mettre … à', ajouter: 'ajouter … à', dire: 'dire', appel: 'mon bloc'
  };
  var CAT = { avancer: 'mvt', droite: 'mvt', gauche: 'mvt', orienter: 'mvt', aller: 'mvt', ajx: 'mvt', ajy: 'mvt', stylo: 'sty', relever: 'sty',
    repeter: 'ctl', jusqua: 'ctl', si: 'ctl', sinon: 'ctl', mettre: 'var', ajouter: 'var', dire: 'app', appel: 'perso' };
  var C_BLOCS = { repeter: 1, jusqua: 1, si: 1, sinon: 1 };
  var REPS_CAPTEURS = { 'réponse': 1, 'abscisse x': 1, 'ordonnée y': 1 };
  var uid = 0;
  function N(v) { return { k: 'n', v: v }; }
  function R(v) { return { k: 'r', v: v }; }
  function nouveau(t, pz) {
    var o = pz.o || {}, b = { id: ++uid, t: t };
    var c0 = (o.cond || ['réponse'])[0];
    function cond() { return { neg: false, c1: { a: R(c0), op: t === 'jusqua' ? '=' : '>', b: N(0) }, conn: null, c2: { a: R(c0), op: '<', b: N(0) } }; }
    switch (t) {
      case 'avancer': b.v = N(40); break;
      case 'droite': case 'gauche': b.v = N(o.angles ? o.angles[0] : 90); break;
      case 'orienter': b.v = N(90); break;
      case 'aller': b.x = N(0); b.y = N(0); break;
      case 'ajx': case 'ajy': b.v = N(40); break;
      case 'repeter': b.n = N(4); b.corps = []; break;
      case 'jusqua': case 'si': b.c = cond(); b.corps = []; break;
      case 'sinon': b.c = cond(); b.corps = []; b.sinon = []; break;
      case 'mettre': b.var = (o.vars || ['ma variable'])[0]; b.e = { a: (o.termes || [])[0] ? R(o.termes[0]) : N(0), op: null, b: N(2) }; break;
      case 'ajouter': b.var = (o.vars || ['ma variable'])[0]; b.v = N(1); break;
      case 'dire': b.v = o.phrases ? { k: 's', v: o.phrases[0] } : R((o.dire || ['réponse'])[0]); break;
      case 'appel': b.nom = o.defs || 'Motif'; break;
    }
    return b;
  }
  function txtSlot(s) { return s.k === 'n' ? String(s.v) : String(s.v); }
  function txtExpr(e) { return e.op ? txtSlot(e.a) + ' ' + e.op + ' ' + txtSlot(e.b) : txtSlot(e.a); }
  function txtCmp(c) { return txtSlot(c.a) + ' ' + c.op + ' ' + txtSlot(c.b); }
  function txtCond(c) {
    var s = c.conn ? '(' + txtCmp(c.c1) + ') ' + c.conn + ' (' + txtCmp(c.c2) + ')' : txtCmp(c.c1);
    return c.neg ? 'non (' + s + ')' : s;
  }
  function ligneBloc(b) {
    switch (b.t) {
      case 'avancer': return 'avancer de ' + txtSlot(b.v) + ' pas';
      case 'droite': return 'tourner ↻ de ' + txtSlot(b.v) + ' degrés';
      case 'gauche': return 'tourner ↺ de ' + txtSlot(b.v) + ' degrés';
      case 'orienter': return 's\'orienter à ' + txtSlot(b.v);
      case 'aller': return 'aller à x: ' + txtSlot(b.x) + ' y: ' + txtSlot(b.y);
      case 'ajx': return 'ajouter ' + txtSlot(b.v) + ' à x';
      case 'ajy': return 'ajouter ' + txtSlot(b.v) + ' à y';
      case 'stylo': return 'stylo en position d\'écriture';
      case 'relever': return 'relever le stylo';
      case 'repeter': return 'répéter ' + txtSlot(b.n) + ' fois';
      case 'jusqua': return 'répéter jusqu\'à ce que ' + txtCond(b.c);
      case 'si': case 'sinon': return 'si ' + txtCond(b.c) + ' alors';
      case 'mettre': return 'mettre ' + b.var + ' à ' + txtExpr(b.e);
      case 'ajouter': return 'ajouter ' + txtSlot(b.v) + ' à ' + b.var;
      case 'dire': return 'dire ' + txtSlot(b.v);
      case 'appel': return b.nom;
    }
    return '';
  }
  /* programme → texte du carnet (un bloc par ligne) + correspondance ligne → bloc */
  function texte(prog, pz) {
    var L = ['quand le drapeau vert est cliqué'], map = {};
    if (pz.question) L.push('demander ' + pz.question + ' et attendre');
    function liste(bs, ind) {
      bs.forEach(function (b) {
        L.push(ind + ligneBloc(b)); map[L.length] = b.id;
        if (b.corps) { liste(b.corps, ind + '  '); if (b.t === 'sinon') { L.push(ind + 'sinon'); liste(b.sinon, ind + '  '); } L.push(ind + 'fin'); }
      });
    }
    liste(prog.main, '');
    if (prog.def && (prog.def.length || utiliseAppel(prog.main))) { L.push('définir ' + (pz.o.defs || 'Motif')); map[L.length] = 'def'; liste(prog.def, '  '); L.push('fin'); }
    return { texte: L.join('\n'), map: map };
  }
  function utiliseAppel(bs) { return bs.some(function (b) { return b.t === 'appel' || (b.corps && utiliseAppel(b.corps)) || (b.sinon && utiliseAppel(b.sinon)); }); }
  function compterListe(bs) { var n = 0; bs.forEach(function (b) { n++; if (b.corps) n += compterListe(b.corps); if (b.sinon) n += compterListe(b.sinon); }); return n; }
  function compter(prog) { var n = compterListe(prog.main); if (prog.def) { var k = compterListe(prog.def); if (k || utiliseAppel(prog.main)) n += 1 + k; } return n; }
  function types(prog) { var o = {}; (function f(bs) { bs.forEach(function (b) { o[b.t] = 1; if (b.corps) f(b.corps); if (b.sinon) f(b.sinon); }); })(prog.main); if (prog.def) { if (prog.def.length) o.definir = 1; (function f(bs) { bs.forEach(function (b) { o[b.t] = 1; if (b.corps) f(b.corps); if (b.sinon) f(b.sinon); }); })(prog.def); } return o; }

  /* texte du carnet → programme (scripts pré-remplis, solution de Kamé), via PiLutin.analyser */
  function depuisTexte(src, pz) {
    var o = pz.o || {}, noms = [].concat(o.vars || [], o.cond || [], o.termes || [], o.rep || [], o.dire || [], ['réponse', 'abscisse x', 'ordonnée y']);
    function nomAff(n) { for (var i = 0; i < noms.length; i++) if (norm(noms[i]) === norm(n)) return noms[i]; return n; }
    function ex(e) {                               // expression → texte (pour retrouver un terme de la liste)
      switch (e.k) {
        case 'num': return String(e.v); case 'neg': return '-' + ex(e.a); case 'var': return e.v; case 'str': return e.v;
        case 'rep': return { x: 'abscisse x', y: 'ordonnée y', reponse: 'réponse', direction: 'direction' }[e.v];
        case 'bin': return ex(e.a) + ' ' + e.op + ' ' + ex(e.b);
      }
      return '?';
    }
    function slot(e) {
      if (e.k === 'num') return N(e.v);
      if (e.k === 'neg' && e.a.k === 'num') return N(-e.a.v);
      if (e.k === 'str') return { k: 's', v: e.v };
      return R(nomAff(ex(e)));
    }
    function expr(e) { if (e.k === 'bin' && /^[-+*/]$/.test(e.op)) return { a: slot(e.a), op: e.op, b: slot(e.b) }; return { a: slot(e), op: null, b: N(2) }; }
    function cmp(e) { return { a: slot(e.a), op: e.op, b: slot(e.b) }; }
    function cond(e) {
      var neg = false; if (e.k === 'non') { neg = true; e = e.a; }
      if (e.k === 'bin' && (e.op === 'et' || e.op === 'ou')) return { neg: neg, c1: cmp(e.a), conn: e.op, c2: cmp(e.b) };
      return { neg: neg, c1: cmp(e), conn: null, c2: { a: R((o.cond || ['réponse'])[0]), op: '<', b: N(0) } };
    }
    function conv(nds) {
      var out = [];
      nds.forEach(function (nd) {
        var b = { id: ++uid };
        switch (nd.type) {
          case 'avancer': b.t = 'avancer'; b.v = slot(nd.v); break;
          case 'tourner': b.t = nd.sens > 0 ? 'droite' : 'gauche'; b.v = slot(nd.v); break;
          case 'orienter': b.t = 'orienter'; b.v = slot(nd.v); break;
          case 'aller': b.t = 'aller'; b.x = slot(nd.x); b.y = slot(nd.y); break;
          case 'ajxy': b.t = nd.axe === 'x' ? 'ajx' : 'ajy'; b.v = slot(nd.v); break;
          case 'stylo': b.t = nd.bas ? 'stylo' : 'relever'; break;
          case 'repeter': b.t = 'repeter'; b.n = slot(nd.n); b.corps = conv(nd.corps); break;
          case 'jusqua': b.t = 'jusqua'; b.c = cond(nd.cond); b.corps = conv(nd.corps); break;
          case 'si': b.t = nd.ligneSinon ? 'sinon' : 'si'; b.c = cond(nd.cond); b.corps = conv(nd.corps); if (nd.ligneSinon) b.sinon = conv(nd.sinon); break;
          case 'metvar': b.t = 'mettre'; b.var = nomAff(nd.nom); b.e = expr(nd.v); break;
          case 'ajvar': b.t = 'ajouter'; b.var = nomAff(nd.nom); b.v = slot(nd.v); break;
          case 'dire': b.t = 'dire'; b.v = slot(nd.v); break;
          case 'appel': b.t = 'appel'; b.nom = pz.o.defs || nd.nom; break;
          default: return;                         // chapeau, demander (posé d'avance), définir (traité à part)
        }
        out.push(b);
      });
      return out;
    }
    var r = W.PiLutin.analyser('quand le drapeau vert est cliqué\n' + src);
    var main = conv(r.arbre.corps.filter(function (n) { return n.type !== 'definir'; }));
    var dfs = r.arbre.corps.filter(function (n) { return n.type === 'definir'; });
    return { main: main, def: (pz.o && pz.o.defs) ? (dfs.length ? conv(dfs[0].corps) : []) : null, erreurs: r.erreurs };
  }

  /* ═════════════ exécution (synchrone : on calcule d'abord, on anime ensuite) ═════════════ */
  function cellules(pz) {                          // buissons : liste donnée + haie automatique autour du couloir
    var b = (pz.buissons || []).map(function (p) { return p.slice(); });
    if (pz.couloir) {
      var C = {}, k = function (x, y) { return x + ',' + y; };
      for (var i = 1; i < pz.couloir.length; i++) {
        var a = pz.couloir[i - 1], z = pz.couloir[i], dx = Math.sign(z[0] - a[0]) * 40, dy = Math.sign(z[1] - a[1]) * 40, x = a[0], y = a[1];
        C[k(x, y)] = 1; while (x !== z[0] || y !== z[1]) { x += dx; y += dy; C[k(x, y)] = 1; }
      }
      Object.keys(C).forEach(function (s) {
        var p = s.split(',').map(Number);
        for (var ix = -1; ix <= 1; ix++) for (var iy = -1; iy <= 1; iy++) {
          var x = p[0] + 40 * ix, y = p[1] + 40 * iy;
          if (Math.abs(x) <= 200 && Math.abs(y) <= 160 && !C[k(x, y)] && !b.some(function (q) { return q[0] === x && q[1] === y; })) b.push([x, y]);
        }
      });
    }
    return b;
  }
  function essais(pz) { return pz.tests && pz.tests.length ? pz.tests : [{}]; }
  function cadre(pz, t) {
    return { depart: t.depart || pz.depart, base: t.base || pz.base || null, modele: t.modele || pz.modele || null, dire: t.dire != null ? t.dire : null, reponse: t.reponse != null ? String(t.reponse) : '' };
  }
  function nombre(v) { if (typeof v === 'number') return v; if (typeof v === 'boolean') return v ? 1 : 0; var s = String(v).trim().replace(',', '.'); if (s === '') return 0; var n = Number(s); return isNaN(n) ? 0 : n; }
  function estNombre(v) { return typeof v === 'number' || (String(v).trim() !== '' && !isNaN(Number(String(v).trim().replace(',', '.')))); }
  function fmt(v) { if (typeof v === 'number') { var r = Math.round(v * 1e6) / 1e6; return String(r); } if (typeof v === 'boolean') return v ? 'true' : 'false'; return String(v); }
  function mod360(x) { x = ((x + 180) % 360 + 360) % 360 - 180; return x === -180 ? 180 : x; }
  function distSeg(px, py, x0, y0, x1, y1) {
    var dx = x1 - x0, dy = y1 - y0, l = dx * dx + dy * dy, t = l ? ((px - x0) * dx + (py - y0) * dy) / l : 0;
    t = Math.max(0, Math.min(1, t)); return Math.hypot(px - (x0 + t * dx), py - (y0 + t * dy));
  }
  function executer(src, pz, t) {
    var C = cadre(pz, t), an = W.PiLutin.analyser(src);
    var res = { ok: false, raison: null, info: '', trace: [], segs: [], said: null, x: C.depart.x, y: C.depart.y, dir: C.depart.dir, lit: [], cadre: C, compte: 0 };
    if (an.erreurs.length) { res.raison = 'syntaxe'; res.info = 'Ligne ' + an.erreurs[0].ligne + ' : ' + an.erreurs[0].message; return res; }
    var S = { x: C.depart.x, y: C.depart.y, dir: C.depart.dir, bas: false, vars: {}, rep: C.reponse }, bus = cellules(pz), lan = (pz.lanternes || []).map(function () { return false; });
    var defs = an.defs, arret = null;
    function Stop(r, info) { this.r = r; this.info = info || ''; }
    function val(e) {
      switch (e.k) {
        case 'num': return e.v; case 'str': return e.v;
        case 'var': return e.v in S.vars ? S.vars[e.v] : 0;
        case 'rep': return e.v === 'x' ? S.x : e.v === 'y' ? S.y : e.v === 'direction' ? S.dir : S.rep;
        case 'neg': return -nombre(val(e.a));
        case 'non': return !vrai(e.a);
        case 'concat': return fmt(val(e.a)) + fmt(val(e.b));
        case 'alea': { var a = nombre(val(e.a)), b = nombre(val(e.b)), lo = Math.min(a, b), hi = Math.max(a, b); return lo + Math.floor(Math.random() * (hi - lo + 1)); }
        case 'bin': {
          if (e.op === 'et') return vrai(e.a) && vrai(e.b);
          if (e.op === 'ou') return vrai(e.a) || vrai(e.b);
          var x = val(e.a), y = val(e.b);
          if (e.op === '=' || e.op === '<' || e.op === '>') {
            var c; if (estNombre(x) && estNombre(y)) c = Math.round((nombre(x) - nombre(y)) * 1e9) / 1e9;
            else { var sx = String(x).toLowerCase(), sy = String(y).toLowerCase(); c = sx < sy ? -1 : sx > sy ? 1 : 0; }
            return e.op === '=' ? c === 0 : e.op === '<' ? c < 0 : c > 0;
          }
          var u = nombre(x), v = nombre(y);
          if (e.op === '+') return u + v; if (e.op === '-') return u - v; if (e.op === '*') return u * v; if (e.op === '/') return u / v;
          if (e.op === 'modulo') { var r = u % v; return r !== 0 && (r < 0) !== (v < 0) ? r + v : r; }
        }
      }
      return 0;
    }
    function vrai(e) { var v = val(e); return v === true || (v !== false && v !== 0 && String(v).toLowerCase() === 'true'); }
    function eclairer(x0, y0, x1, y1) {
      (pz.lanternes || []).forEach(function (l, i) { if (!lan[i] && distSeg(l[0], l[1], x0, y0, x1, y1) <= 10) { lan[i] = true; res.trace.push({ t: 'lit', i: i }); } });
    }
    function dansBuisson(x, y) { for (var i = 0; i < bus.length; i++) if (Math.abs(x - bus[i][0]) < 17 && Math.abs(y - bus[i][1]) < 17) return true; return false; }
    function dehors(x, y) { return Math.abs(x) > 232.5 || Math.abs(y) > 180.5; }
    function rouler(nx, ny) {                       // avancer : déplacement continu, arrêté par un buisson ou le bord
      var x0 = S.x, y0 = S.y, L = Math.hypot(nx - x0, ny - y0), n = Math.max(1, Math.ceil(L / 2)), fx = x0, fy = y0, coupe = null;
      for (var i = 1; i <= n; i++) {
        var x = x0 + (nx - x0) * i / n, y = y0 + (ny - y0) * i / n;
        if (dansBuisson(x, y)) { coupe = 'buisson'; break; }
        if (dehors(x, y)) { coupe = 'sortie'; break; }
        fx = x; fy = y;
      }
      if (coupe) { nx = fx; ny = fy; }
      res.trace.push({ t: 'move', x0: x0, y0: y0, x1: nx, y1: ny, bas: S.bas });
      if (S.bas && Math.hypot(nx - x0, ny - y0) > 0.5) res.segs.push([x0, y0, nx, ny]);
      eclairer(x0, y0, nx, ny); S.x = nx; S.y = ny;
      if (coupe) { res.trace.push({ t: 'bonk' }); throw new Stop(coupe); }
    }
    function sauter(nx, ny) {                       // aller à, ajouter à x / y : saut direct (le stylo trace quand même, comme dans Scratch)
      var x0 = S.x, y0 = S.y;
      res.trace.push({ t: 'jump', x0: x0, y0: y0, x1: nx, y1: ny, bas: S.bas });
      if (S.bas && Math.hypot(nx - x0, ny - y0) > 0.5) res.segs.push([x0, y0, nx, ny]);
      S.x = nx; S.y = ny; eclairer(nx, ny, nx, ny);
      if (dehors(nx, ny)) { res.trace.push({ t: 'bonk' }); throw new Stop('sortie'); }
      if (dansBuisson(nx, ny)) { res.trace.push({ t: 'bonk' }); throw new Stop('buisson'); }
    }
    function tic(nd) { if (++res.compte > LIMITE) throw new Stop('boucle'); res.trace.push({ t: 'blk', l: nd.ligne }); }
    function bloc(nds, prof) { if (prof > 40) throw new Stop('boucle'); for (var i = 0; i < nds.length; i++) instr(nds[i], prof); }
    function instr(nd, prof) {
      switch (nd.type) {
        case 'chapeau': case 'definir': return;
      }
      tic(nd);
      switch (nd.type) {
        case 'avancer': { var dd = nombre(val(nd.v)), a = (90 - S.dir) * Math.PI / 180; rouler(S.x + dd * Math.cos(a), S.y + dd * Math.sin(a)); return; }
        case 'tourner': { var d0 = S.dir; S.dir = mod360(S.dir + nd.sens * nombre(val(nd.v))); res.trace.push({ t: 'turn', d0: d0, d1: d0 + nd.sens * nombre(val(nd.v)) }); return; }
        case 'orienter': { var o0 = S.dir, o1 = mod360(nombre(val(nd.v))), delta = mod360(o1 - o0); S.dir = o1; res.trace.push({ t: 'turn', d0: o0, d1: o0 + delta }); return; }
        case 'aller': sauter(nombre(val(nd.x)), nombre(val(nd.y))); return;
        case 'ajxy': { var v = nombre(val(nd.v)); sauter(nd.axe === 'x' ? S.x + v : S.x, nd.axe === 'y' ? S.y + v : S.y); return; }
        case 'metxy': { var w = nombre(val(nd.v)); sauter(nd.axe === 'x' ? w : S.x, nd.axe === 'y' ? w : S.y); return; }
        case 'stylo': S.bas = nd.bas; res.trace.push({ t: 'pen', bas: nd.bas }); return;
        case 'effacer': case 'couleur': case 'taille': case 'attendre': case 'visible': return;
        case 'metvar': S.vars[nd.nom] = val(nd.v); res.trace.push({ t: 'var', nom: nd.nom, v: S.vars[nd.nom] }); return;
        case 'ajvar': S.vars[nd.nom] = nombre(S.vars[nd.nom] || 0) + nombre(val(nd.v)); res.trace.push({ t: 'var', nom: nd.nom, v: S.vars[nd.nom] }); return;
        case 'dire': res.said = fmt(val(nd.v)); res.trace.push({ t: 'say', v: res.said }); return;
        case 'demander': res.trace.push({ t: 'ask', q: fmt(val(nd.v)), r: S.rep }); return;
        case 'repeter': { var n = Math.round(nombre(val(nd.n))); for (var i = 0; i < n; i++) { bloc(nd.corps, prof); tic(nd); } return; }
        case 'jusqua': while (!vrai(nd.cond)) { bloc(nd.corps, prof); tic(nd); } return;
        case 'toujours': for (;;) { bloc(nd.corps, prof); tic(nd); }
        case 'si': if (vrai(nd.cond)) bloc(nd.corps, prof); else bloc(nd.sinon, prof); return;
        case 'appel': { var df = defs[nd.nom]; if (df) bloc(df.corps, prof + 1); return; }
      }
    }
    try { bloc(an.arbre.corps.filter(function (n) { return n.type !== 'definir'; }), 0); }
    catch (e) { if (e instanceof Stop) arret = e; else { arret = new Stop('erreur', String(e && e.message || e)); } }
    res.x = S.x; res.y = S.y; res.dir = S.dir; res.lit = lan;
    if (arret) { res.raison = arret.r; res.info = arret.info; return res; }
    var eteintes = lan.filter(function (v) { return !v; }).length;
    if (eteintes) { res.raison = 'lanternes'; res.info = eteintes; return res; }
    if (C.modele) { var cmp = comparer(res.segs, C.modele); if (cmp) { res.raison = 'dessin'; res.info = cmp; return res; } }
    else if (res.segs.length && !pz.modele) { /* dessin libre : sans importance */ }
    if (C.base && Math.hypot(S.x - C.base[0], S.y - C.base[1]) > 6) { res.raison = 'base'; return res; }
    if (C.dire != null && norm(res.said == null ? '' : res.said) !== norm(C.dire)) { res.raison = 'dire'; return res; }
    res.ok = true; return res;
  }
  /* dessin obtenu ↔ modèle : chaque point du modèle est recouvert, et aucun trait n'en sort (tolérance 3 pas) */
  function comparer(segs, modele) {
    function couvert(px, py, liste) { for (var i = 0; i < liste.length; i++) { var s = liste[i]; if (distSeg(px, py, s[0], s[1], s[2], s[3]) <= 3) return true; } return false; }
    function points(s, f) { var L = Math.hypot(s[2] - s[0], s[3] - s[1]), n = Math.max(1, Math.ceil(L / 4)); for (var i = 0; i <= n; i++) if (!f(s[0] + (s[2] - s[0]) * i / n, s[1] + (s[3] - s[1]) * i / n)) return false; return true; }
    var manque = modele.some(function (s) { return !points(s, function (x, y) { return couvert(x, y, segs); }); });
    var trop = segs.some(function (s) { return !points(s, function (x, y) { return couvert(x, y, modele); }); });
    return manque && trop ? 'les deux' : manque ? 'manque' : trop ? 'trop' : null;
  }
  function evaluer(prog, pz) {
    var T = texte(prog, pz), out = { texte: T.texte, map: T.map, essais: [] };
    essais(pz).forEach(function (t) { out.essais.push(executer(T.texte, pz, t)); });
    out.ok = out.essais.every(function (r) { return r.ok; });
    return out;
  }

  /* ═════════════ sons (Web Audio, synthétisés ici) ═════════════ */
  var AC = null, sonOn = lsGet('robot-lutin-son') !== '0';
  function ac() { if (!AC) { try { AC = new (W.AudioContext || W.webkitAudioContext)(); } catch (e) { AC = null; } } if (AC && AC.state === 'suspended') AC.resume(); return AC; }
  function note(f, t0, dur, type, vol, f2) {
    var a = ac(); if (!a || !sonOn) return; var t = a.currentTime + (t0 || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.08, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.03);
  }
  var SON = {
    clic: function () { note(740, 0, 0.05, 'triangle', 0.05); },
    pose: function () { note(523, 0, 0.07, 'triangle', 0.07); note(784, 0.05, 0.09, 'triangle', 0.06); },
    retire: function () { note(392, 0, 0.08, 'triangle', 0.06, 262); },
    pas: function () { note(330, 0, 0.06, 'sine', 0.035, 360); },
    virage: function () { note(520, 0, 0.09, 'sine', 0.04, 700); },
    saut: function () { note(300, 0, 0.2, 'sine', 0.06, 900); },
    lanterne: function () { [988, 1319, 1760].forEach(function (f, i) { note(f, i * 0.06, 0.35, 'sine', 0.06); }); },
    plume: function () { note(880, 0, 0.05, 'square', 0.025); },
    dire: function () { note(600, 0, 0.06, 'triangle', 0.05); note(900, 0.06, 0.08, 'triangle', 0.05); },
    bonk: function () { note(140, 0, 0.18, 'square', 0.06, 90); },
    rate: function () { note(392, 0, 0.16, 'triangle', 0.07); note(311, 0.15, 0.26, 'triangle', 0.07); },
    essai: function () { note(660, 0, 0.08, 'sine', 0.06); note(990, 0.07, 0.12, 'sine', 0.06); },
    victoire: function () { [[523, 0], [659, 0.1], [784, 0.2], [1047, 0.32], [880, 0.46], [1047, 0.56]].forEach(function (n) { note(n[0], n[1], 0.22, 'triangle', 0.08); }); note(523, 0.56, 0.6, 'sine', 0.05); note(659, 0.56, 0.6, 'sine', 0.04); note(784, 0.56, 0.6, 'sine', 0.04); },
    etoile: function (i) { note(880 * Math.pow(1.26, i), 0, 0.18, 'sine', 0.07); }
  };
  function son(n, a) { try { if (sonOn) SON[n](a); } catch (e) {} }

  /* ═════════════ scène (canvas, repère du lutin) ═════════════ */
  function Scene(wrap) {
    this.wrap = wrap; this.cv = $('canvas', wrap); this.ctx = this.cv.getContext('2d');
    this.bulle = $('.rl-bulle', wrap); this.info = $('.rl-scene__info', wrap); this.coord = $('.rl-coord', wrap);
    this.pz = null; this.etat = null; var self = this;
    this.cv.addEventListener('click', function (e) {
      if (!self.pz || !self.axes) return;
      var r = self.cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 480 - 240, y = 180 - (e.clientY - r.top) / r.height * 360;
      var cx = Math.max(-200, Math.min(200, Math.round(x / 40) * 40)), cy = Math.max(-160, Math.min(160, Math.round(y / 40) * 40));
      self.coord.textContent = '(' + fr(cx) + ' ; ' + fr(cy) + ')'; self.coord.style.left = ((cx + 240) / 480 * 100) + '%'; self.coord.style.top = ((180 - cy) / 360 * 100) + '%';
      self.coord.hidden = false; self.marque = [cx, cy]; self.dessiner(); clearTimeout(self.tc);
      self.tc = setTimeout(function () { self.coord.hidden = true; self.marque = null; self.dessiner(); }, 2200);
    });
  }
  Scene.prototype.taille = function () {
    var w = this.wrap.clientWidth || 320, h = Math.round(w * 0.75), r = Math.min(3, W.devicePixelRatio || 1);
    if (this._w !== w || this._r !== r) { this._w = w; this._r = r; this.cv.width = Math.round(w * r); this.cv.height = Math.round(h * r); this.cv.style.height = h + 'px'; }
    this.k = w * r / 480;
  };
  Scene.prototype.preparer = function (pz, classe, C) {
    this.pz = pz; this.axes = classe !== '6e'; this.bus = cellules(pz); this.C = C;
    this.etat = { x: C.depart.x, y: C.depart.y, dir: C.depart.dir, hop: 0, segs: [], lit: (pz.lanternes || []).map(function () { return false; }), bas: false, ok: false };
    this.parler(''); this.dessiner();
  };
  Scene.prototype.parler = function (t) {
    if (!t) { this.bulle.hidden = true; return; }
    var e = this.etat; this.bulle.textContent = t; this.bulle.hidden = false;
    var px = (e.x + 240) / 480 * 100, py = (180 - e.y) / 360 * 100;
    this.bulle.style.left = Math.max(14, Math.min(86, px)) + '%'; this.bulle.style.top = py + '%';
    this.bulle.classList.toggle('est-bas', py < 30);
  };
  Scene.prototype.dessiner = function () {
    if (!this.pz) return; this.taille();
    var c = this.ctx, k = this.k, nuit = d.documentElement.getAttribute('data-theme') === 'dark', e = this.etat, pz = this.pz, C = this.C, self = this;
    c.setTransform(k, 0, 0, k, 0, 0);
    function X(x) { return 240 + x; } function Y(y) { return 180 - y; }
    var INK = '#1d1b3a';
    /* jardin */
    c.fillStyle = nuit ? '#141a33' : '#cfeac0'; c.fillRect(0, 0, 480, 360);
    for (var i = 0; i < 11; i++) for (var j = 0; j < 9; j++) {
      c.fillStyle = (i + j) % 2 ? (nuit ? '#1a2142' : '#dff3d2') : (nuit ? '#1d2549' : '#e7f7dc');
      c.fillRect(20 + i * 40, j * 40, 40, 40);
    }
    c.fillStyle = nuit ? '#0f1428' : '#a9d996'; c.fillRect(0, 0, 20, 360); c.fillRect(460, 0, 20, 360);
    if (nuit) { c.fillStyle = 'rgba(255,255,255,.55)'; [[8, 30], [12, 140], [6, 250], [470, 60], [472, 200], [466, 320]].forEach(function (p) { c.fillRect(p[0], p[1], 1.6, 1.6); }); }
    c.strokeStyle = nuit ? 'rgba(255,255,255,.06)' : 'rgba(29,27,58,.07)'; c.lineWidth = 1;
    for (var gx = 20; gx <= 460; gx += 40) { c.beginPath(); c.moveTo(gx, 0); c.lineTo(gx, 360); c.stroke(); }
    for (var gy = 0; gy <= 360; gy += 40) { c.beginPath(); c.moveTo(20, gy); c.lineTo(460, gy); c.stroke(); }
    if (this.axes) {                                // repère de la scène (5e, 4e, 3e)
      c.strokeStyle = nuit ? 'rgba(255,255,255,.28)' : 'rgba(29,27,58,.3)'; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(20, 180); c.lineTo(460, 180); c.moveTo(240, 0); c.lineTo(240, 360); c.stroke();
      c.fillStyle = nuit ? 'rgba(246,243,255,.7)' : 'rgba(29,27,58,.62)'; c.font = '700 10px Nunito, system-ui, sans-serif'; c.textAlign = 'center';
      [-160, -80, 80, 160].forEach(function (v) { c.fillText(String(v).replace('-', '−'), X(v), 193); c.fillText(String(v).replace('-', '−'), 226, Y(v) + 4); });
      c.fillText('0', 232, 193); c.fillText('x', 452, 174); c.fillText('y', 248, 10);
    }
    /* buissons */
    this.bus.forEach(function (b) { buisson(c, X(b[0]), Y(b[1]), nuit); });
    /* portes et base */
    (pz.portes || []).forEach(function (p) { porte(c, X(p[0]), Y(p[1]), nuit, C.base && p[0] === C.base[0] && p[1] === C.base[1]); });
    if (pz.porte) porteCode(c, X(pz.porte[0]), Y(pz.porte[1]), nuit);
    if (C.base && !(pz.portes || []).some(function (p) { return p[0] === C.base[0] && p[1] === C.base[1]; })) base(c, X(C.base[0]), Y(C.base[1]), nuit);
    /* lanternes */
    (pz.lanternes || []).forEach(function (l, i) { lanterne(c, X(l[0]), Y(l[1]), e.lit[i], nuit); });
    /* modèle à reproduire */
    if (C.modele) {
      c.save(); c.setLineDash([7, 7]); c.lineCap = 'round'; c.lineWidth = 3.2; c.strokeStyle = nuit ? 'rgba(255,143,165,.85)' : 'rgba(194,38,74,.75)';
      C.modele.forEach(function (s) { c.beginPath(); c.moveTo(X(s[0]), Y(s[1])); c.lineTo(X(s[2]), Y(s[3])); c.stroke(); }); c.restore();
    }
    /* traits du stylo */
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    if (nuit) { c.shadowColor = 'rgba(255,211,77,.85)'; c.shadowBlur = 8; }
    c.strokeStyle = nuit ? '#ffd34d' : '#3c2bb3'; c.lineWidth = 4.5;
    e.segs.forEach(function (s) { c.beginPath(); c.moveTo(X(s[0]), Y(s[1])); c.lineTo(X(s[2]), Y(s[3])); c.stroke(); });
    c.restore();
    if (this.marque) { c.save(); c.strokeStyle = '#ff5c7a'; c.lineWidth = 2.5; c.strokeRect(X(this.marque[0]) - 18, Y(this.marque[1]) - 18, 36, 36); c.restore(); }
    robot(c, X(e.x), Y(e.y), e.dir, e.hop, e.bas, nuit, e.ok);
    void self; void INK;
  };
  function buisson(c, x, y, nuit) {
    c.save(); c.translate(x, y); c.lineWidth = 2; c.strokeStyle = '#1d1b3a';
    c.fillStyle = nuit ? '#2f6b4f' : '#5cbf72';
    c.beginPath(); c.arc(-7, 3, 10, 0, 7); c.arc(7, 3, 10, 0, 7); c.arc(0, -6, 11, 0, 7); c.fill();
    c.beginPath(); c.arc(-7, 3, 10, Math.PI * 0.55, Math.PI * 1.45); c.stroke(); c.beginPath(); c.arc(7, 3, 10, -Math.PI * 0.45, Math.PI * 0.45); c.stroke();
    c.beginPath(); c.arc(0, -6, 11, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
    c.beginPath(); c.moveTo(-15, 9); c.quadraticCurveTo(0, 17, 15, 9); c.stroke();
    c.fillStyle = nuit ? '#ff8fa5' : '#ff5c7a'; c.beginPath(); c.arc(-4, -4, 2.2, 0, 7); c.arc(6, 2, 2, 0, 7); c.fill();
    c.restore();
  }
  function base(c, x, y, nuit) {
    c.save(); c.translate(x, y);
    for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? '#1d1b3a' : (nuit ? '#e8e4ff' : '#ffffff'); c.fillRect(-16 + i * 8, -16 + j * 8, 8, 8); }
    c.strokeStyle = nuit ? '#ffd34d' : '#1d1b3a'; c.lineWidth = 2.5; c.strokeRect(-16, -16, 32, 32);
    c.restore();
  }
  function porte(c, x, y, nuit, cible) {
    c.save(); c.translate(x, y);
    if (cible) { c.fillStyle = nuit ? 'rgba(255,211,77,.28)' : 'rgba(255,211,77,.6)'; c.beginPath(); c.arc(0, 0, 21, 0, 7); c.fill(); }
    c.fillStyle = nuit ? '#5a4a8f' : '#ffd34d'; c.strokeStyle = '#1d1b3a'; c.lineWidth = 2.2;
    c.beginPath(); c.moveTo(-14, 16); c.lineTo(-14, -4); c.arc(0, -4, 14, Math.PI, 0); c.lineTo(14, 16); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = nuit ? '#1d2549' : '#fff8ec'; c.beginPath(); c.moveTo(-8, 16); c.lineTo(-8, -3); c.arc(0, -3, 8, Math.PI, 0); c.lineTo(8, 16); c.closePath(); c.fill(); c.stroke();
    if (cible) { c.fillStyle = '#ff5c7a'; c.beginPath(); c.arc(0, -22, 3.2, 0, 7); c.fill(); c.stroke(); }
    c.restore();
  }
  function porteCode(c, x, y, nuit) {
    c.save(); c.translate(x, y); c.strokeStyle = '#1d1b3a'; c.lineWidth = 2.2;
    c.fillStyle = nuit ? '#5a4a8f' : '#c9b3ff'; c.beginPath(); c.roundRect ? c.roundRect(-17, -18, 34, 36, 6) : c.rect(-17, -18, 34, 36); c.fill(); c.stroke();
    c.fillStyle = nuit ? '#0f1428' : '#fff8ec'; c.fillRect(-11, -12, 22, 10); c.strokeRect(-11, -12, 22, 10);
    c.fillStyle = '#1d1b3a'; for (var i = 0; i < 3; i++) for (var j = 0; j < 2; j++) { c.beginPath(); c.arc(-7 + i * 7, 4 + j * 7, 2.1, 0, 7); c.fill(); }
    c.restore();
  }
  function lanterne(c, x, y, on, nuit) {
    c.save(); c.translate(x, y);
    if (on) { var g = c.createRadialGradient(0, -2, 2, 0, -2, 26); g.addColorStop(0, 'rgba(255,220,90,.85)'); g.addColorStop(1, 'rgba(255,220,90,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, -2, 26, 0, 7); c.fill(); }
    c.strokeStyle = '#1d1b3a'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(0, 8); c.lineTo(0, 17); c.stroke(); c.beginPath(); c.moveTo(-7, 17); c.lineTo(7, 17); c.stroke();
    c.fillStyle = on ? '#ffd34d' : (nuit ? '#3b4470' : '#c8c3dc');
    c.beginPath(); c.moveTo(-8, -9); c.lineTo(8, -9); c.lineTo(6, 8); c.lineTo(-6, 8); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#ff5c7a'; c.beginPath(); c.moveTo(-10, -9); c.lineTo(0, -16); c.lineTo(10, -9); c.closePath(); c.fill(); c.stroke();
    if (on) { c.fillStyle = '#fff4c2'; c.beginPath(); c.ellipse(0, 0, 2.5, 4, 0, 0, 7); c.fill(); }
    c.restore();
  }
  function robot(c, x, y, dir, hop, bas, nuit, ok) {   // Boulon vu de dessus : corps jaune, visière, antenne rose, roues
    c.save(); c.translate(x, y);
    var s = 1 + 0.28 * hop; c.fillStyle = 'rgba(0,0,0,' + (0.18 - 0.08 * hop) + ')'; c.beginPath(); c.ellipse(2, 4 + 6 * hop, 15, 12, 0, 0, 7); c.fill();
    c.translate(0, -8 * hop); c.scale(s, s); c.rotate((dir - 90) * Math.PI / 180);
    c.lineWidth = 2; c.strokeStyle = '#1d1b3a'; c.lineJoin = 'round';
    c.fillStyle = '#3d3a5c'; [[-1, -17], [-1, 11]].forEach(function (p) { c.beginPath(); c.roundRect ? c.roundRect(-9, p[1], 18, 6, 3) : c.rect(-9, p[1], 18, 6); c.fill(); c.stroke(); });
    c.fillStyle = ok ? '#7ee0a8' : '#ffd34d'; c.beginPath(); c.arc(0, 0, 13, 0, 7); c.fill(); c.stroke();
    c.fillStyle = '#1d1b3a'; c.beginPath(); c.moveTo(3, -9); c.quadraticCurveTo(14, 0, 3, 9); c.quadraticCurveTo(7, 0, 3, -9); c.fill();
    c.fillStyle = '#9ff3ff'; c.beginPath(); c.arc(7, -4, 2.1, 0, 7); c.arc(7, 4, 2.1, 0, 7); c.fill();
    c.fillStyle = '#ff5c7a'; c.beginPath(); c.moveTo(14, -4); c.lineTo(20, 0); c.lineTo(14, 4); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-4, 0); c.lineTo(-9, 0); c.stroke(); c.fillStyle = bas ? '#3c2bb3' : '#ff5c7a'; c.beginPath(); c.arc(-10, 0, 3.4, 0, 7); c.fill(); c.stroke();
    if (bas) { c.fillStyle = nuit ? '#ffd34d' : '#3c2bb3'; c.beginPath(); c.arc(0, 0, 3, 0, 7); c.fill(); }
    c.restore();
  }

  /* ═════════════ animation d'une exécution ═════════════ */
  var jeton = 0, rapide = false;
  function attendre(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function image() { return new Promise(function (r) { requestAnimationFrame(function () { r(); }); }); }
  function vitesse() { return reduit ? 6 : rapide ? 3.2 : 1; }
  async function animer(sc, res, j, surBloc) {
    var e = sc.etat;
    for (var i = 0; i < res.trace.length; i++) {
      if (j !== jeton) return false;
      var ev = res.trace[i], v = vitesse();
      if (ev.t === 'blk') { surBloc(ev.l); continue; }
      if (ev.t === 'move' || ev.t === 'jump') {
        var L = Math.hypot(ev.x1 - ev.x0, ev.y1 - ev.y0), dur = ev.t === 'jump' ? 380 / v : Math.max(60, L / 200 * 1000) / v, t0 = performance.now();
        if (ev.t === 'jump') son('saut'); else if (L > 1) son('pas');
        var seg = null; if (ev.bas && L > 0.5) { seg = [ev.x0, ev.y0, ev.x0, ev.y0]; e.segs.push(seg); }
        for (;;) {
          var p = Math.min(1, (performance.now() - t0) / dur);
          e.x = ev.x0 + (ev.x1 - ev.x0) * p; e.y = ev.y0 + (ev.y1 - ev.y0) * p; e.hop = ev.t === 'jump' ? Math.sin(Math.PI * p) : 0;
          if (seg) { seg[2] = e.x; seg[3] = e.y; }
          sc.dessiner(); if (p >= 1) break; await image(); if (j !== jeton) return false;
        }
        e.hop = 0; continue;
      }
      if (ev.t === 'turn') {
        son('virage'); var dd = (Math.abs(ev.d1 - ev.d0) / 90) * 170 / v, s0 = performance.now();
        for (;;) { var q = Math.min(1, (performance.now() - s0) / Math.max(40, dd)); e.dir = ev.d0 + (ev.d1 - ev.d0) * q; sc.dessiner(); if (q >= 1) break; await image(); if (j !== jeton) return false; }
        e.dir = mod360(ev.d1); continue;
      }
      if (ev.t === 'pen') { e.bas = ev.bas; son('plume'); sc.dessiner(); await attendre(90 / v); continue; }
      if (ev.t === 'lit') { e.lit[ev.i] = true; son('lanterne'); sc.dessiner(); continue; }
      if (ev.t === 'say') { son('dire'); sc.parler(ev.v); sc.dessiner(); await attendre(700 / v); continue; }
      if (ev.t === 'bonk') { son('bonk'); for (var b = 0; b < 6; b++) { e.x += (b % 2 ? -2 : 2); sc.dessiner(); await attendre(35); } continue; }
      if (ev.t === 'var') { continue; }
    }
    return true;
  }

  /* ═════════════ thème (clé « pi-theme » de Pi) ═════════════ */
  var html = d.documentElement;
  function themeActuel() { return html.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }
  function poserTheme(t) {
    html.setAttribute('data-theme', t);
    var b = $('#rl-theme'); if (b) { b.setAttribute('aria-pressed', t === 'dark' ? 'true' : 'false'); b.title = t === 'dark' ? 'Mode nuit : revenir au jour' : 'Mode jour : passer à la nuit'; }
    $$('meta[name="theme-color"]').forEach(function (m) { m.content = t === 'dark' ? '#16132b' : '#fff8ec'; });
    if (scene) scene.dessiner();
  }

  /* ═════════════ application ═════════════ */
  var q = null; try { q = new URLSearchParams(location.search); } catch (e) {}
  function parseNiv(s) { var o = []; String(s || '').split(',').forEach(function (p) { var m = /^\s*(\d+)\s*(?:-\s*(\d+))?\s*$/.exec(p); if (!m) return; for (var k = +m[1]; k <= +(m[2] || m[1]) && k < 50; k++) o.push(k); }); return o; }
  var classe = (q && CLASSES.indexOf(q.get('classe')) >= 0) ? q.get('classe') : (CLASSES.indexOf(lsGet('pi-jeux-classe')) >= 0 ? lsGet('pi-jeux-classe') : '6e');
  var filtre = q && q.get('niveaux') ? parseNiv(q.get('niveaux')) : null;
  var scene = null, pz = null, prog = null, curseur = { liste: 'main', i: 0 }, hist = [], enCours = false, t0 = 0, dernier = null, essaiVu = 0;

  function pack() { return PACKS[classe]; }
  function puzzlesVisibles() { var P = pack().puzzles; return filtre && filtre.length ? P.filter(function (p) { return filtre.indexOf(p.n) >= 0; }) : P; }
  function rec(p) { return (p || passeport()).games[fiche(classe)] || null; }
  function etoiles(n, r) { r = r === undefined ? rec() : r; return r && r.levels ? (+r.levels[n] || 0) : 0; }
  function medailles(c) {
    var P = PACKS[c].puzzles, r = passeport().games[fiche(c)], X = (extras().temps || {})[c] || {};
    function st(n) { return r && r.levels ? (+r.levels[n] || 0) : 0; }
    var ok = P.map(function (p) { return st(p.n); });
    return {
      reussis: ok.filter(function (s) { return s >= 1; }).length, total: P.length,
      bronze: ok.every(function (s) { return s >= 1; }), argent: ok.every(function (s) { return s >= 2; }), or: ok.every(function (s) { return s >= 3; }),
      platine: P.every(function (p) { return st(p.n) >= 3 && X[p.n] != null && X[p.n] <= p.par; }),
      rapides: P.filter(function (p) { return st(p.n) >= 3 && X[p.n] != null && X[p.n] <= p.par; }).length
    };
  }
  var TIERS = [['bronze', 'Bronze', 'Réussis les 8 puzzles de ta classe.'], ['argent', 'Argent', 'Au plus un bloc de plus que Kamé, à chaque puzzle.'], ['or', 'Or', 'Égale le défi de Kamé partout : 3 étoiles à chaque puzzle.'], ['platine', 'Platine', 'Pour les rapides : 3 étoiles à chaque puzzle, dans le temps visé.']];

  /* ---------- écran d'accueil ---------- */
  function accueil(focus) {
    jeton++; enCours = false;
    $('#rl-puzzle').hidden = true; $('#rl-accueil').hidden = false; $('#rl-actions').hidden = true; d.body.classList.remove('rl-en-jeu');
    $$('.rl-onglet').forEach(function (b) { var on = b.getAttribute('data-classe') === classe; b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; });
    var P = pack(), r = rec(), html2 = '', prochain = null;
    $('#rl-chap').textContent = classe + ' · ' + P.chapitre;
    $('#rl-chap-intro').textContent = P.intro;
    puzzlesVisibles().forEach(function (p) {
      var s = etoiles(p.n, r); if (!s && !prochain) prochain = p.n;
      html2 += '<li><button class="rl-carte' + (s ? ' est-fait' : '') + '" type="button" data-n="' + p.n + '">' +
        '<span class="rl-carte__n" aria-hidden="true">' + p.n + '</span><span class="rl-carte__txt"><b>' + esc(p.titre) + '</b><small>' + esc(p.notion) + ' · ' + p.max + ' blocs</small></span>' +
        '<span class="rl-carte__et" aria-label="' + s + ' étoile' + (s > 1 ? 's' : '') + ' sur 3">' + [1, 2, 3].map(function (k) { return '<i class="' + (k <= s ? 'on' : '') + '">★</i>'; }).join('') + '</span></button></li>';
    });
    var g = $('#rl-grille'); g.innerHTML = html2;
    if (prochain) { var pb = $('[data-n="' + prochain + '"]', g); if (pb) pb.classList.add('est-prochain'); }
    $('#rl-filtre').hidden = !(filtre && filtre.length);
    medaillesUI();
    if (focus) { var f = $('.rl-onglet[aria-selected="true"]'); if (f) f.focus(); }
  }
  function medaillesUI() {
    var M = medailles(classe), r = rec(), F = (r && r.finals) || {};
    $('#rl-med-total').innerHTML = '<b>' + M.reussis + '</b> puzzle' + (M.reussis > 1 ? 's' : '') + ' réussi' + (M.reussis > 1 ? 's' : '') + ' sur ' + M.total + ' en ' + classe;
    $('#rl-meds').innerHTML = TIERS.map(function (t) {
      var ok = !!(F[t[0]] && F[t[0]].acquis) || M[t[0]];
      return '<li class="rl-med rl-med--' + t[0] + (ok ? ' est-ok' : '') + '"><span class="rl-med__disque" aria-hidden="true"><svg viewBox="0 0 40 40" width="40" height="40"><path d="M13 2h14l-3.5 10h-7z" fill="currentColor" opacity=".55"/><circle cx="20" cy="25" r="12" fill="currentColor" stroke="#1d1b3a" stroke-width="2.4"/>' + (ok ? '<path d="M14.5 25l4 4 7-8" fill="none" stroke="#1d1b3a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' : '<circle cx="20" cy="25" r="5" fill="none" stroke="#1d1b3a" stroke-opacity=".35" stroke-width="2"/>') + '</svg></span>' +
        '<span><b>' + t[1] + '</b> <small>' + (ok ? 'obtenue' : 'à gagner') + '</small><span class="rl-med__txt">' + t[2] + (t[0] === 'platine' && !ok ? ' (' + M.rapides + ' / ' + M.total + ')' : '') + '</span></span></li>';
    }).join('');
  }

  /* ---------- écran d'un puzzle ---------- */
  function ouvrir(n, garderHist) {
    var P = pack().puzzles, p = P.filter(function (x) { return x.n === n; })[0]; if (!p) return;
    jeton++; enCours = false; pz = p; essaiVu = 0; dernier = null;
    lsSet('pi-jeux-dernier', JSON.stringify({ slug: SLUG, classe: classe, cle: fiche(classe), url: '/jeux/' + SLUG + '/?classe=' + classe + '&niveau=' + n, t: Date.now() }));
    $('#rl-accueil').hidden = true; $('#rl-puzzle').hidden = false; $('#rl-actions').hidden = false; d.body.classList.add('rl-en-jeu');
    $('#rl-p-num').textContent = classe + ' · Puzzle ' + p.n + ' / ' + P.length;
    $('#rl-p-titre').textContent = p.titre;
    $('#rl-p-notion').textContent = p.notion;
    var X = extras(), sv = X.scripts && X.scripts[classe + '-' + n];
    prog = null;
    if (sv) { try { prog = JSON.parse(sv); renumeroter(prog); } catch (e) { prog = null; } }
    if (!prog) prog = p.prerempli ? depuisTexte(p.prerempli, p) : { main: [], def: p.o && p.o.defs ? [] : null };
    if (p.o && p.o.defs && !prog.def) prog.def = [];
    if (!garderHist) hist = [];
    curseur = { liste: 'main', i: prog.main.length };
    t0 = Date.now();
    kame(p.consigne, '');
    $('#rl-indice').hidden = true;
    paletteUI(); scriptUI(); essaisUI(); etoilesUI();
    scene.preparer(p, classe, cadre(p, essais(p)[0]));
    reponseUI(0);
    W.scrollTo(0, 0);
  }
  function renumeroter(pr) { (function f(bs) { (bs || []).forEach(function (b) { b.id = ++uid; if (b.corps) f(b.corps); if (b.sinon) f(b.sinon); }); })(pr.main); if (pr.def) (function f(bs) { bs.forEach(function (b) { b.id = ++uid; if (b.corps) f(b.corps); if (b.sinon) f(b.sinon); }); })(pr.def); }
  function sauverScript() { var X = extras(); X.scripts = X.scripts || {}; X.scripts[classe + '-' + pz.n] = JSON.stringify({ main: prog.main, def: prog.def }); sauverExtras(X); }
  function etoilesUI() {
    var s = etoiles(pz.n); $('#rl-p-et').innerHTML = [1, 2, 3].map(function (k) { return '<i class="' + (k <= s ? 'on' : '') + '">★</i>'; }).join('');
    $('#rl-p-et').setAttribute('aria-label', 'Meilleur résultat : ' + s + ' étoile' + (s > 1 ? 's' : '') + ' sur 3');
  }
  function kame(t, cls) { var k = $('#rl-kame'); $('#rl-kame-txt').textContent = t; k.className = 'rl-kame' + (cls ? ' rl-kame--' + cls : ''); }
  function compteUI() {
    var n = compter(prog), m = pz.max, plein = n >= m;
    var c = $('#rl-compte'); c.innerHTML = '<b>' + n + '</b> / ' + m + ' blocs'; c.classList.toggle('est-plein', plein); c.classList.toggle('est-trop', n > m);
    $('#rl-cible').textContent = 'Défi de Kamé : ' + pz.cible + ' bloc' + (pz.cible > 1 ? 's' : '');
    $$('#rl-palette .rl-pal').forEach(function (b) { b.disabled = plein || enCours; });
    $('#rl-plein').hidden = !plein;
  }
  function essaisUI() {
    var T = essais(pz), box = $('#rl-essais');
    if (T.length < 2) { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;
    box.innerHTML = '<span class="rl-essais__t">Essais</span>' + T.map(function (t, i) {
      var lab = t.reponse != null ? 'réponse ' + String(t.reponse).replace('-', '−') : 'départ (' + fr(t.depart.x) + ' ; ' + fr(t.depart.y) + ')';
      return '<button type="button" class="rl-essai" data-i="' + i + '" aria-pressed="' + (i === essaiVu) + '">' + esc(lab) + '</button>';
    }).join('');
  }
  function reponseUI(i) {
    var t = essais(pz)[i] || {}, el = $('#rl-reponse');
    if (pz.question) { el.hidden = false; el.innerHTML = '<span class="rl-q">' + esc(pz.question) + '</span><span class="rl-r">réponse : <b>' + esc(String(t.reponse).replace('-', '−')) + '</b></span>'; }
    else el.hidden = true;
  }
  function montrerEssai(i) {
    if (enCours) return; essaiVu = i;
    $$('.rl-essai').forEach(function (b) { b.setAttribute('aria-pressed', +b.getAttribute('data-i') === i ? 'true' : 'false'); });
    scene.preparer(pz, classe, cadre(pz, essais(pz)[i])); reponseUI(i);
  }

  /* ---------- palette ---------- */
  function apercu(b, pal) { return blocHTML(b, pal); }
  function paletteUI() {
    var box = $('#rl-palette'), h = '';
    pz.palette.forEach(function (t) { var b = nouveau(t, pz); h += '<button type="button" class="rl-pal" data-t="' + t + '" aria-label="Ajouter le bloc ' + esc(ligneBloc(b)) + (t === 'sinon' ? ' … sinon' : '') + '">' + apercu(b, true) + (t === 'sinon' ? '<span class="rl-pal__sinon">sinon</span>' : '') + '</button>'; });
    box.innerHTML = h;
  }
  /* ---------- script ---------- */
  function liste(path) {
    if (path === 'main') return prog.main; if (path === 'def') return prog.def;
    var m = /^(\d+):(corps|sinon)$/.exec(path), b = m && trouver(+m[1]); return b ? b[m[2]] : prog.main;
  }
  function trouver(id, bs, parent) {
    var L = bs || prog.main, r = null;
    for (var i = 0; i < L.length && !r; i++) { var b = L[i]; if (b.id === id) return b; if (b.corps) r = trouver(id, b.corps); if (!r && b.sinon) r = trouver(id, b.sinon); }
    if (!r && !bs && prog.def) r = trouver(id, prog.def);
    void parent; return r;
  }
  function parentDe(id) {
    var res = null;
    function f(L, path) { for (var i = 0; i < L.length && !res; i++) { var b = L[i]; if (b.id === id) { res = { liste: L, path: path, i: i }; return; } if (b.corps) f(b.corps, b.id + ':corps'); if (b.sinon) f(b.sinon, b.id + ':sinon'); } }
    f(prog.main, 'main'); if (!res && prog.def) f(prog.def, 'def'); return res;
  }
  function pastille(s, cls) {
    if (s.k === 'n') return '<span class="rl-n">' + esc(String(s.v).replace('-', '−').replace('.', ',')) + '</span>';
    if (s.k === 's') return '<span class="rl-n rl-n--txt">' + esc(s.v) + '</span>';
    var cap = REPS_CAPTEURS[s.v], mod = /modulo/.exec(s.v);
    if (mod) { var m = /^(.*?) modulo (\d+)$/.exec(s.v); return '<span class="rl-op">' + pastille(R(m[1])) + ' modulo ' + pastille(N(+m[2])) + '</span>'; }
    return '<span class="rl-rep ' + (cap ? 'rl-rep--cap' : 'rl-rep--var') + (cls || '') + '">' + esc(s.v) + '</span>';
  }
  function exprHTML(e) { return e.op ? '<span class="rl-op">' + pastille(e.a) + ' ' + esc(e.op) + ' ' + pastille(e.b) + '</span>' : pastille(e.a); }
  function cmpHTML(c) { return '<span class="rl-hex">' + pastille(c.a) + ' ' + esc(c.op) + ' ' + pastille(c.b) + '</span>'; }
  function condHTML(c) {
    var h = c.conn ? '<span class="rl-hex">' + cmpHTML(c.c1) + ' ' + c.conn + ' ' + cmpHTML(c.c2) + '</span>' : cmpHTML(c.c1);
    return c.neg ? '<span class="rl-hex">non ' + h + '</span>' : h;
  }
  function blocHTML(b) {
    switch (b.t) {
      case 'avancer': return 'avancer de ' + pastille(b.v) + ' pas';
      case 'droite': return 'tourner <span class="rl-fl">↻</span> de ' + pastille(b.v) + ' degrés';
      case 'gauche': return 'tourner <span class="rl-fl">↺</span> de ' + pastille(b.v) + ' degrés';
      case 'orienter': return 's’orienter à ' + pastille(b.v);
      case 'aller': return 'aller à x: ' + pastille(b.x) + ' y: ' + pastille(b.y);
      case 'ajx': return 'ajouter ' + pastille(b.v) + ' à x';
      case 'ajy': return 'ajouter ' + pastille(b.v) + ' à y';
      case 'stylo': return 'stylo en position d’écriture';
      case 'relever': return 'relever le stylo';
      case 'repeter': return 'répéter ' + pastille(b.n) + ' fois';
      case 'jusqua': return 'répéter jusqu’à ce que ' + condHTML(b.c);
      case 'si': case 'sinon': return 'si ' + condHTML(b.c) + ' alors';
      case 'mettre': return 'mettre <span class="rl-menu">' + esc(b.var) + ' ▾</span> à ' + exprHTML(b.e);
      case 'ajouter': return 'ajouter ' + pastille(b.v) + ' à <span class="rl-menu">' + esc(b.var) + ' ▾</span>';
      case 'dire': return 'dire ' + pastille(b.v);
      case 'appel': return esc(b.nom);
    }
    return '';
  }
  function slotHTML(path, i) {
    var on = curseur.liste === path && curseur.i === i;
    return '<li class="rl-slot' + (on ? ' est-ici' : '') + '"><button type="button" class="rl-slot__b" data-liste="' + path + '" data-i="' + i + '" aria-label="Poser les prochains blocs ici"' + (on ? ' aria-current="true"' : '') + '><span>' + (on ? 'ici' : '') + '</span></button></li>';
  }
  function listeHTML(L, path) {
    var h = slotHTML(path, 0);
    L.forEach(function (b, i) {
      var c = 'rl-b rl-b--' + CAT[b.t];
      if (b.corps) {
        h += '<li class="rl-c rl-c--' + CAT[b.t] + '" data-id="' + b.id + '"><button type="button" class="' + c + ' rl-b--haut" data-id="' + b.id + '">' + blocHTML(b) + '</button>' +
          '<ol class="rl-corps">' + listeHTML(b.corps, b.id + ':corps') + '</ol>';
        if (b.t === 'sinon') h += '<span class="rl-b rl-b--ctl rl-b--mid" aria-hidden="true">sinon</span><ol class="rl-corps">' + listeHTML(b.sinon, b.id + ':sinon') + '</ol>';
        h += '<span class="rl-b rl-b--ctl rl-b--pied" aria-hidden="true"></span></li>';
      } else h += '<li><button type="button" class="' + c + '" data-id="' + b.id + '">' + blocHTML(b) + '</button></li>';
      h += slotHTML(path, i + 1);
    });
    return h;
  }
  function scriptUI() {
    var h = '<div class="rl-b rl-b--evt rl-b--chapeau">quand <span class="rl-drapeau" aria-hidden="true"><svg viewBox="0 0 20 20" width="18" height="18"><path d="M4 2v17" stroke="#1d1b3a" stroke-width="2" stroke-linecap="round"/><path d="M5 3c4-2 6 2 11 0v8c-5 2-7-2-11 0z" fill="#3fbf5f" stroke="#1d1b3a" stroke-width="1.6" stroke-linejoin="round"/></svg></span><span class="rl-sr">drapeau vert</span> est cliqué</div>';
    if (pz.question) h += '<div class="rl-b rl-b--cap rl-b--fixe" title="Bloc posé d’avance (non compté)">demander <span class="rl-n rl-n--txt">' + esc(pz.question) + '</span> et attendre <svg class="rl-cadenas" viewBox="0 0 16 16" width="14" height="14" aria-label="bloc posé d’avance"><rect x="3" y="7" width="10" height="8" rx="2" fill="currentColor"/><path d="M5 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="2"/></svg></div>';
    h += '<ol class="rl-pile">' + listeHTML(prog.main, 'main') + '</ol>';
    $('#rl-script').innerHTML = h;
    var dz = $('#rl-def');
    if (prog.def) { dz.hidden = false; $('#rl-def-pile').innerHTML = listeHTML(prog.def, 'def'); $('#rl-def-nom').textContent = pz.o.defs; }
    else dz.hidden = true;
    compteUI();
  }
  function memo() { hist.push(JSON.stringify({ main: prog.main, def: prog.def, c: curseur })); if (hist.length > 60) hist.shift(); $('#rl-annuler').disabled = false; }
  function annuler() {
    if (enCours || !hist.length) return; var s = JSON.parse(hist.pop()); prog.main = s.main; prog.def = s.def; curseur = s.c;
    renumeroter(prog); curseur = { liste: 'main', i: prog.main.length };
    son('retire'); scriptUI(); sauverScript(); $('#rl-annuler').disabled = !hist.length;
  }
  function ajouter(t) {
    if (enCours) return;
    if (compter(prog) >= pz.max) { son('bonk'); kame('Tu as utilisé tous tes blocs : essaie de raccourcir ton script avec une boucle !', 'ko'); return; }
    memo(); var b = nouveau(t, pz), L = liste(curseur.liste), i = Math.min(curseur.i, L.length);
    L.splice(i, 0, b);
    curseur = b.corps ? { liste: b.id + ':corps', i: 0 } : { liste: curseur.liste, i: i + 1 };
    son('pose'); scriptUI(); sauverScript();
    var el = $('[data-id="' + b.id + '"]', $('#rl-prog')); if (el) { el.classList.add('est-neuf'); }
    if (b.t !== 'stylo' && b.t !== 'relever' && b.t !== 'appel' && !lsGet('rl-astuce-reglage')) {
      lsSet('rl-astuce-reglage', '1'); kame('Bien ! Touche un bloc de ton script pour changer ses nombres, le déplacer ou l’enlever.', 'info');
    }
  }

  /* ---------- feuille de réglage d'un bloc ---------- */
  var feuilleId = null;
  function champNombre(lbl, s, cle, opts) {
    opts = opts || {};
    var h = '<div class="rl-champ"><span class="rl-champ__l">' + esc(lbl) + '</span><div class="rl-champ__row">';
    if (opts.choix) {
      h += opts.choix.map(function (v) { var on = s.k === 'n' && +s.v === +v; return '<button type="button" class="rl-chip" data-set="' + cle + '" data-n="' + v + '" aria-pressed="' + on + '">' + (opts.fl ? opts.fl(v) : '') + String(v).replace('-', '−') + '</button>'; }).join('');
    } else {
      h += '<button type="button" class="rl-pas" data-step="' + cle + '" data-d="-' + (opts.pas || 10) + '" aria-label="Moins ' + (opts.pas || 10) + '">−</button>' +
        '<input class="rl-in" type="text" inputmode="decimal" autocomplete="off" data-in="' + cle + '" value="' + (s.k === 'n' ? String(s.v).replace('.', ',') : '') + '" aria-label="' + esc(lbl) + '" placeholder="' + (s.k === 'r' ? esc(s.v) : '') + '">' +
        '<button type="button" class="rl-pas" data-step="' + cle + '" data-d="' + (opts.pas || 10) + '" aria-label="Plus ' + (opts.pas || 10) + '">+</button>' +
        (opts.neg !== false ? '<button type="button" class="rl-pas rl-pas--pm" data-neg="' + cle + '" aria-label="Changer le signe">±</button>' : '');
    }
    (opts.reps || []).forEach(function (r) { var on = s.k === 'r' && s.v === r; h += '<button type="button" class="rl-chip rl-chip--rep' + (REPS_CAPTEURS[r] ? ' cap' : '') + '" data-set="' + cle + '" data-r="' + esc(r) + '" aria-pressed="' + on + '">' + esc(r) + '</button>'; });
    return h + '</div></div>';
  }
  function chips(lbl, val, cle, liste2, fmtf) {
    return '<div class="rl-champ"><span class="rl-champ__l">' + esc(lbl) + '</span><div class="rl-champ__row">' + liste2.map(function (v) {
      var on = String(val) === String(v); return '<button type="button" class="rl-chip" data-set="' + cle + '" data-v="' + esc(v) + '" aria-pressed="' + on + '">' + esc(fmtf ? fmtf(v) : v) + '</button>';
    }).join('') + '</div></div>';
  }
  function get(b, cle) { return cle.split('.').reduce(function (o, k) { return o == null ? o : o[k]; }, b); }
  function set(b, cle, v) { var ks = cle.split('.'), o = b; for (var i = 0; i < ks.length - 1; i++) o = o[ks[i]]; o[ks[ks.length - 1]] = v; }
  function feuille(id) {
    if (enCours) return;
    var b = trouver(id); if (!b) return; feuilleId = id;
    var o = pz.o || {}, h = '', reps = o.rep || [];
    switch (b.t) {
      case 'avancer': h += champNombre('Nombre de pas', b.v, 'v', { pas: 40, reps: reps }); break;
      case 'droite': case 'gauche': h += o.angles ? champNombre('Degrés', b.v, 'v', { choix: o.angles }) : champNombre('Degrés', b.v, 'v', { pas: 15, neg: false }); break;
      case 'orienter': h += champNombre('Direction', b.v, 'v', { choix: D.dirs, fl: function (v) { return { 90: '→ ', 0: '↑ ', '-90': '← ', 180: '↓ ' }[v]; } }); break;
      case 'aller': h += champNombre('x (abscisse)', b.x, 'x', { pas: 40 }) + champNombre('y (ordonnée)', b.y, 'y', { pas: 40 }); break;
      case 'ajx': case 'ajy': h += champNombre('Nombre', b.v, 'v', { pas: 40 }); break;
      case 'repeter': h += champNombre('Nombre de fois', b.n, 'n', { pas: 1, neg: false, reps: reps }); break;
      case 'jusqua': case 'si': case 'sinon': h += condForm(b, o); break;
      case 'mettre':
        h += chips('Variable', b.var, 'var', o.vars || ['ma variable']);
        h += champNombre('Valeur', b.e.a, 'e.a', { pas: 1, reps: o.termes || [] });
        h += chips('Opération', b.e.op || 'aucune', 'e.op', ['aucune', '+', '-', '*', '/']);
        if (b.e.op) h += champNombre('Nombre', b.e.b, 'e.b', { pas: 1 });
        break;
      case 'ajouter': h += champNombre('Nombre', b.v, 'v', { pas: 1 }) + chips('Variable', b.var, 'var', o.vars || ['ma variable']); break;
      case 'dire':
        h += '<div class="rl-champ"><span class="rl-champ__l">Ce que dit Boulon</span><div class="rl-champ__row">' +
          (o.phrases || []).map(function (p) { var on = b.v.k === 's' && b.v.v === p; return '<button type="button" class="rl-chip" data-set="v" data-s="' + esc(p) + '" aria-pressed="' + on + '">' + esc(p) + '</button>'; }).join('') +
          (o.dire || []).map(function (r) { var on = b.v.k === 'r' && b.v.v === r; return '<button type="button" class="rl-chip rl-chip--rep' + (REPS_CAPTEURS[r] ? ' cap' : '') + '" data-set="v" data-r="' + esc(r) + '" aria-pressed="' + on + '">' + esc(r) + '</button>'; }).join('') + '</div></div>';
        break;
    }
    var P = parentDe(id), ov = $('#rl-feuille');
    $('#rl-f-apercu').innerHTML = '<span class="rl-b rl-b--' + CAT[b.t] + '">' + blocHTML(b) + '</span>';
    $('#rl-f-champs').innerHTML = h || '<p class="rl-f-rien">Ce bloc n’a rien à régler.</p>';
    $('#rl-f-monter').disabled = !P || P.i === 0; $('#rl-f-descendre').disabled = !P || P.i >= P.liste.length - 1;
    ov.hidden = false; d.body.classList.add('rl-modal');
    setTimeout(function () { var f = $('#rl-f-champs input, #rl-f-champs button') || $('#rl-f-ok'); if (f) f.focus(); }, 30);
  }
  function condForm(b, o) {
    var c = b.c, h = '', G = o.cond || ['réponse'];
    function un(k, lbl) {
      var x = c[k]; return '<fieldset class="rl-cond"><legend>' + lbl + '</legend>' +
        chips('', x.a.v, 'c.' + k + '.a', G) + chips('', x.op, 'c.' + k + '.op', ['<', '=', '>']) + champNombre('', x.b, 'c.' + k + '.b', { pas: 1 }) + '</fieldset>';
    }
    if (o.compose) h += chips('Négation', c.neg ? 'non' : 'sans', 'c.neg', ['sans', 'non']);
    h += un('c1', o.compose && c.conn ? 'Première condition' : 'Condition');
    if (o.compose) { h += chips('Relier à une 2e condition', c.conn || 'aucune', 'c.conn', ['aucune', 'et', 'ou']); if (c.conn) h += un('c2', 'Deuxième condition'); }
    return h;
  }
  function majFeuille(rerender) {
    var b = trouver(feuilleId); if (!b) return;
    $('#rl-f-apercu').innerHTML = '<span class="rl-b rl-b--' + CAT[b.t] + '">' + blocHTML(b) + '</span>';
    scriptUI(); sauverScript();
    if (rerender) { var a = d.activeElement, k = a && (a.getAttribute('data-set') + '|' + (a.getAttribute('data-v') || a.getAttribute('data-n') || a.getAttribute('data-r') || a.getAttribute('data-s'))); feuille(feuilleId); if (k) { var e = $$('#rl-f-champs [data-set]').filter(function (x) { return (x.getAttribute('data-set') + '|' + (x.getAttribute('data-v') || x.getAttribute('data-n') || x.getAttribute('data-r') || x.getAttribute('data-s'))) === k; })[0]; if (e) e.focus(); } }
  }
  function fermerFeuille() { $('#rl-feuille').hidden = true; d.body.classList.remove('rl-modal'); var id = feuilleId; feuilleId = null; var el = id && $('.rl-b[data-id="' + id + '"]'); if (el) el.focus(); }
  function brancherFeuille() {
    var F = $('#rl-feuille');
    F.addEventListener('click', function (e) {
      if (e.target === F) { fermerFeuille(); return; }
      var b = trouver(feuilleId); if (!b) return;
      var t = e.target.closest('button'); if (!t) return;
      if (t.hasAttribute('data-set')) {
        memo(); var cle = t.getAttribute('data-set');
        if (t.hasAttribute('data-n')) set(b, cle, N(+t.getAttribute('data-n')));
        else if (t.hasAttribute('data-r')) set(b, cle, R(t.getAttribute('data-r')));
        else if (t.hasAttribute('data-s')) set(b, cle, { k: 's', v: t.getAttribute('data-s') });
        else {
          var v = t.getAttribute('data-v');
          if (cle === 'e.op' || cle === 'c.conn') set(b, cle, v === 'aucune' ? null : v);
          else if (cle === 'c.neg') set(b, cle, v === 'non');
          else if (/\.a$/.test(cle)) set(b, cle, R(v));
          else set(b, cle, v);
        }
        son('clic'); majFeuille(true); return;
      }
      if (t.hasAttribute('data-step')) {
        memo(); var k2 = t.getAttribute('data-step'), s = get(b, k2), dv = +t.getAttribute('data-d');
        set(b, k2, N((s.k === 'n' ? +s.v : 0) + dv)); son('clic'); majFeuille(true); return;
      }
      if (t.hasAttribute('data-neg')) { memo(); var k3 = t.getAttribute('data-neg'), s3 = get(b, k3); set(b, k3, N(-(s3.k === 'n' ? +s3.v : 0))); son('clic'); majFeuille(true); return; }
    });
    F.addEventListener('input', function (e) {
      var inp = e.target.closest('[data-in]'); if (!inp) return; var b = trouver(feuilleId); if (!b) return;
      var v = inp.value.replace(',', '.').replace('−', '-').trim(); if (v === '' || v === '-' || isNaN(+v)) return;
      set(b, inp.getAttribute('data-in'), N(Math.round(+v * 1000) / 1000)); majFeuille(false);
      $$('[data-set="' + inp.getAttribute('data-in') + '"][data-r]', F).forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
    });
    F.addEventListener('focusin', function (e) { if (e.target.matches && e.target.matches('[data-in]')) memo(); });
    F.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); fermerFeuille(); } if (e.key === 'Enter' && e.target.matches('[data-in]')) { e.preventDefault(); fermerFeuille(); } });
    $('#rl-f-ok').addEventListener('click', fermerFeuille);
    $('#rl-f-suppr').addEventListener('click', function () {
      var P = parentDe(feuilleId); if (!P) return; memo(); P.liste.splice(P.i, 1);
      curseur = { liste: P.path, i: P.i }; son('retire'); fermerFeuille(); scriptUI(); sauverScript();
    });
    function bouger(dlt) {
      var P = parentDe(feuilleId); if (!P) return; var j = P.i + dlt; if (j < 0 || j >= P.liste.length) return;
      memo(); var x = P.liste.splice(P.i, 1)[0]; P.liste.splice(j, 0, x); son('clic'); majFeuille(true);
    }
    $('#rl-f-monter').addEventListener('click', function () { bouger(-1); });
    $('#rl-f-descendre').addEventListener('click', function () { bouger(1); });
  }

  /* ---------- lancer le drapeau vert ---------- */
  var MSG_OK = ['Bravo !', 'Génial !', 'Super, ça marche !', 'Bien joué !', 'Excellent !', 'Magnifique !'];
  var MSG_KO = ['Pas grave : c’est en se trompant qu’on apprend.', 'Presque ! Relis ton script bloc par bloc.', 'Courage, tu y es presque.', 'Exécute ton script à la main, avec ton doigt : où Boulon se trompe-t-il ?'];
  function pourquoi(r, i, nb) {
    var pre = nb > 1 ? 'Essai ' + (i + 1) + (r.cadre.reponse !== '' ? ' (réponse ' + r.cadre.reponse.replace('-', '−') + ')' : '') + ' : ' : '';
    var axes = classe !== '6e';
    switch (r.raison) {
      case 'syntaxe': return pre + r.info;
      case 'buisson': return pre + 'aïe ! Boulon s’est cogné dans un buisson.';
      case 'sortie': return pre + 'oups, Boulon est sorti du jardin.';
      case 'boucle': return pre + 'Boulon ne s’arrête jamais : ta boucle tourne sans fin.';
      case 'lanternes': return pre + 'il reste ' + r.info + ' lanterne' + (r.info > 1 ? 's' : '') + ' éteinte' + (r.info > 1 ? 's' : '') + '.';
      case 'dessin': return pre + (r.info === 'manque' ? 'il manque des traits au dessin.' : r.info === 'trop' ? 'il y a des traits en trop.' : 'le dessin ne correspond pas aux pointillés.');
      case 'base': return pre + 'Boulon n’est pas arrivé sur ' + (pz.portes ? 'la bonne porte' : 'la base') + (axes ? ' : il s’est arrêté en (' + fr(r.x) + ' ; ' + fr(r.y) + ').' : '.');
      case 'dire': return pre + (r.said == null ? 'Boulon n’a rien dit.' : 'Boulon a dit « ' + String(r.said).replace('.', ',') + ' » au lieu de « ' + r.cadre.dire + ' ».');
      case 'erreur': return pre + 'le script s’est arrêté (' + r.info + ').';
    }
    return pre + 'ce n’est pas encore ça.';
  }
  function surBloc(map) {
    return function (ligne) {
      var id = map[ligne]; $$('.rl-b.est-actif').forEach(function (x) { x.classList.remove('est-actif'); });
      if (id === undefined) return; var el = id === 'def' ? $('#rl-def .rl-b--chapeau') : $('.rl-b[data-id="' + id + '"]'); if (el) el.classList.add('est-actif');
    };
  }
  function boutonGo(etat) {
    var g = $('#rl-go'); g.classList.toggle('est-stop', etat);
    g.innerHTML = etat ? '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg><span>Arrêter</span>'
      : '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M5 3v19" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M6 4c5-2.5 7 2.5 13 0v9c-6 2.5-8-2.5-13 0z" fill="currentColor"/></svg><span>Drapeau vert</span>';
  }
  async function lancer() {
    if (enCours) { jeton++; enCours = false; boutonGo(false); compteUI(); kame('Script arrêté.', ''); surBloc({})(); return; }
    ac();
    var n = compter(prog);
    if (!n) { son('bonk'); kame('Ajoute d’abord des blocs sous « quand le drapeau vert est cliqué ».', 'ko'); return; }
    if (n > pz.max) { son('bonk'); kame('Trop de blocs : ' + n + ' pour ' + pz.max + ' autorisés. Simplifie ton script !', 'ko'); return; }
    if (pz.exige) {
      var ty = types(prog), manque = pz.exige.filter(function (t) { return !ty[t]; });
      if (manque.length) { son('bonk'); kame('Kamé veut que tu crées le bloc « ' + pz.o.defs + ' » (sous « définir ' + pz.o.defs + ' ») et que tu l’utilises dans ton script.', 'ko'); return; }
    }
    var E = evaluer(prog, pz), j = ++jeton, T = essais(pz);
    var rs = $('#rl-scene').getBoundingClientRect(); if (rs.top < 50 || rs.bottom > W.innerHeight - 90) $('#rl-scene').scrollIntoView({ block: 'start', behavior: reduit ? 'auto' : 'smooth' });
    enCours = true; boutonGo(true); compteUI(); kame(T.length > 1 ? 'Boulon teste ton script sur ' + T.length + ' essais…' : 'Boulon exécute ton script…', 'wait');
    $$('.rl-essai').forEach(function (b) { b.classList.remove('est-ok', 'est-ko'); });
    for (var i = 0; i < E.essais.length; i++) {
      var r = E.essais[i]; essaiVu = i;
      $$('.rl-essai').forEach(function (b) { b.setAttribute('aria-pressed', +b.getAttribute('data-i') === i ? 'true' : 'false'); });
      scene.preparer(pz, classe, r.cadre); reponseUI(i);
      if (r.raison === 'syntaxe') break;
      if (i) await attendre(260 / vitesse());
      var fini = await animer(scene, r, j, surBloc(E.map));
      if (!fini || j !== jeton) return;
      var be = $('.rl-essai[data-i="' + i + '"]'); if (be) be.classList.add(r.ok ? 'est-ok' : 'est-ko');
      if (!r.ok) break;
      if (T.length > 1) son('essai');
    }
    surBloc({})(); enCours = false; boutonGo(false); compteUI();
    dernier = E;
    if (E.ok) { scene.etat.ok = true; scene.dessiner(); victoire(n); return; }
    var k = E.essais.filter(function (x) { return !x.ok; })[0], ki = E.essais.indexOf(k);
    son('rate'); kame(pourquoi(k, ki, T.length) + ' ' + hasard(MSG_KO), 'ko');
    $('#rl-indice').hidden = false;
  }

  /* ---------- victoire, étoiles, médailles ---------- */
  function victoire(n) {
    var tps = Math.round((Date.now() - t0) / 1000), s = n <= pz.cible ? 3 : n <= pz.cible + 1 ? 2 : 1;
    var p = passeport(), k = fiche(classe), r = p.games[k] = p.games[k] || { levels: {}, final: null, title: TITRE + ' (' + classe + ')' };
    r.title = r.title || TITRE + ' (' + classe + ')'; r.levels = r.levels || {}; r.pct = r.pct || {};
    var avant = +r.levels[pz.n] || 0;
    r.levels[pz.n] = Math.max(avant, s); r.pct[pz.n] = 1;
    sauverPasseport(p);
    var X = extras(); X.temps = X.temps || {}; X.temps[classe] = X.temps[classe] || {};
    if (s === 3 && (X.temps[classe][pz.n] == null || tps < X.temps[classe][pz.n])) X.temps[classe][pz.n] = tps;
    sauverExtras(X);
    var M = medailles(classe), neuves = [];
    p = passeport(); r = p.games[k]; r.finals = r.finals || {};
    TIERS.forEach(function (t) {
      if (M[t[0]] && !(r.finals[t[0]] && r.finals[t[0]].acquis)) {
        var dt = new Date(), ds = dt.getFullYear() + '-' + ('0' + (dt.getMonth() + 1)).slice(-2) + '-' + ('0' + dt.getDate()).slice(-2);
        r.finals[t[0]] = { best: M.reussis, last: M.reussis, total: M.total, acquis: true, date: ds }; neuves.push(t);
      }
    });
    if (r.finals.argent) r.final = r.finals.argent;
    sauverPasseport(p); etoilesUI();
    son('victoire');
    var ov = $('#rl-victoire'), P = pack().puzzles, suiv = P.filter(function (x) { return x.n > pz.n; })[0];
    $('#rl-v-titre').textContent = hasard(MSG_OK);
    $('#rl-v-et').innerHTML = [1, 2, 3].map(function (i) { return '<i class="' + (i <= s ? 'on' : '') + '" style="--d:' + (i * 0.18) + 's">★</i>'; }).join('');
    $('#rl-v-et').setAttribute('aria-label', s + ' étoile' + (s > 1 ? 's' : '') + ' sur 3');
    var msg = 'Tu as utilisé <b>' + n + ' bloc' + (n > 1 ? 's' : '') + '</b>. ';
    if (n < pz.cible) msg += 'Kamé en voulait ' + pz.cible + ' : tu as battu son défi, chapeau !';
    else if (n === pz.cible) msg += 'Exactement le défi de Kamé : script parfait !';
    else msg += 'Défi de Kamé : ' + pz.cible + ' bloc' + (pz.cible > 1 ? 's' : '') + '. ' + (s === 2 ? 'Encore un petit effort pour la 3e étoile !' : 'Cherche ce qui se répète pour raccourcir ton script.');
    $('#rl-v-msg').innerHTML = msg;
    var mm = Math.floor(tps / 60), ss = tps % 60, tt = (mm ? mm + ' min ' : '') + ss + ' s';
    $('#rl-v-temps').innerHTML = 'Temps : <b>' + tt + '</b>' + (s === 3 ? (tps <= pz.par ? ' · rapide comme l’éclair, ce puzzle compte pour le Platine !' : ' · pour le Platine, vise moins de ' + (pz.par >= 60 ? Math.floor(pz.par / 60) + ' min' + (pz.par % 60 ? ' ' + pz.par % 60 + ' s' : '') : pz.par + ' s') + '.') : '');
    $('#rl-v-suivant').hidden = !suiv; $('#rl-v-suivant').setAttribute('data-n', suiv ? suiv.n : '');
    $('#rl-v-fin').hidden = !!suiv;
    $('#rl-v-meds').innerHTML = neuves.length ? neuves.map(function (t) { return '<span class="rl-vmed rl-med--' + t[0] + '">Médaille ' + t[1] + ' de ' + classe + ' !</span>'; }).join('') : '';
    ov.hidden = false; d.body.classList.add('rl-modal');
    $$('#rl-v-et i.on').forEach(function (x, i) { setTimeout(function () { son('etoile', i); }, 500 + i * 180); });
    setTimeout(function () { $('#rl-v-suivant').hidden ? $('#rl-v-accueil').focus() : $('#rl-v-suivant').focus(); }, 60);
    kame(hasard(MSG_OK) + ' ' + (s === 3 ? 'Script parfait.' : 'Ça marche ! Peux-tu faire plus court ?'), 'ok');
    if (neuves.length && SP && SP.celebrate) {
      (async function () { for (var i = 0; i < neuves.length; i++) { try { await SP.celebrate(neuves[i][0], { title: 'Médaille ' + neuves[i][1] + ' !', sub: TITRE + ' · ' + classe }); } catch (e) {} } })();
    }
  }
  function fermerVictoire() { $('#rl-victoire').hidden = true; d.body.classList.remove('rl-modal'); }

  /* ═════════════ démarrage ═════════════ */
  function brancher() {
    scene = new Scene($('#rl-scene'));
    poserTheme(themeActuel());
    $('#rl-theme').addEventListener('click', function () { var t = themeActuel() === 'dark' ? 'light' : 'dark'; lsSet('pi-theme', t); poserTheme(t); son('clic'); });
    var bs = $('#rl-son'); function majSon() { bs.setAttribute('aria-pressed', sonOn ? 'true' : 'false'); bs.title = sonOn ? 'Couper les sons' : 'Allumer les sons'; }
    majSon(); bs.addEventListener('click', function () { sonOn = !sonOn; lsSet('robot-lutin-son', sonOn ? '1' : '0'); majSon(); son('clic'); });
    var ong = $$('.rl-onglet');
    ong.forEach(function (b, i) {
      b.addEventListener('click', function () { classe = b.getAttribute('data-classe'); lsSet('pi-jeux-classe', classe); filtre = null; son('clic'); accueil(); });
      b.addEventListener('keydown', function (e) {
        var k = e.key, j = k === 'ArrowRight' ? i + 1 : k === 'ArrowLeft' ? i - 1 : k === 'Home' ? 0 : k === 'End' ? ong.length - 1 : null;
        if (j === null) return; e.preventDefault(); j = (j + ong.length) % ong.length; classe = ong[j].getAttribute('data-classe'); lsSet('pi-jeux-classe', classe); filtre = null; accueil(true);
      });
    });
    $('#rl-grille').addEventListener('click', function (e) { var b = e.target.closest('[data-n]'); if (b) { son('clic'); ouvrir(+b.getAttribute('data-n')); } });
    $('#rl-tout').addEventListener('click', function (e) { e.preventDefault(); filtre = null; accueil(); });
    $('#rl-retour').addEventListener('click', function () { son('clic'); accueil(); });
    $('#rl-palette').addEventListener('click', function (e) { var b = e.target.closest('.rl-pal'); if (b && !b.disabled) ajouter(b.getAttribute('data-t')); });
    $('#rl-prog').addEventListener('click', function (e) {
      var s = e.target.closest('.rl-slot__b'); if (s && !enCours) { curseur = { liste: s.getAttribute('data-liste'), i: +s.getAttribute('data-i') }; son('clic'); scriptUI(); var a = $('.rl-slot__b[aria-current="true"]'); if (a) a.focus(); return; }
      var b = e.target.closest('.rl-b[data-id]'); if (b) feuille(+b.getAttribute('data-id'));
    });
    $('#rl-essais').addEventListener('click', function (e) { var b = e.target.closest('.rl-essai'); if (b) montrerEssai(+b.getAttribute('data-i')); });
    $('#rl-go').addEventListener('click', lancer);
    $('#rl-annuler').addEventListener('click', annuler);
    $('#rl-vider').addEventListener('click', function () {
      if (enCours) return; memo();
      var b = pz.prerempli ? depuisTexte(pz.prerempli, pz) : { main: [], def: pz.o && pz.o.defs ? [] : null };
      prog.main = b.main; prog.def = b.def; curseur = { liste: 'main', i: prog.main.length };
      son('retire'); scriptUI(); sauverScript(); scene.preparer(pz, classe, cadre(pz, essais(pz)[essaiVu])); kame(pz.prerempli ? 'Le programme de départ est revenu.' : 'Script vidé : à toi de jouer !', '');
    });
    $('#rl-rapide').addEventListener('click', function () { rapide = !rapide; this.setAttribute('aria-pressed', rapide ? 'true' : 'false'); son('clic'); });
    $('#rl-indice').addEventListener('click', function () { son('clic'); kame('Indice : ' + pz.astuce, 'info'); });
    $('#rl-consigne').addEventListener('click', function () { son('clic'); kame(pz.consigne, ''); });
    $('#rl-v-suivant').addEventListener('click', function () { fermerVictoire(); ouvrir(+this.getAttribute('data-n')); });
    $('#rl-v-encore').addEventListener('click', function () { fermerVictoire(); scene.preparer(pz, classe, cadre(pz, essais(pz)[0])); reponseUI(0); essaisUI(); t0 = Date.now(); });
    $('#rl-v-accueil').addEventListener('click', function () { fermerVictoire(); accueil(); });
    $('#rl-v-fin').addEventListener('click', function () { fermerVictoire(); accueil(); var m = $('#rl-medailles'); if (m) m.scrollIntoView({ block: 'start' }); });
    $('#rl-victoire').addEventListener('keydown', function (e) { if (e.key === 'Escape') { fermerVictoire(); } });
    brancherFeuille();
    var bc = $('#rl-code'); if (bc) { if (SP && SP.openCode) bc.addEventListener('click', function () { SP.openCode(); }); else bc.hidden = true; }
    if (SP && SP.mountBadge) SP.mountBadge($('#rl-badge'));
    var rt = null; W.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { if (scene) scene.dessiner(); }, 60); });
    W.addEventListener('storage', function (e) { if (e.key === 'pi-theme') poserTheme(e.newValue === 'dark' ? 'dark' : 'light'); });
    d.addEventListener('pointerdown', function () { ac(); }, { once: true });
    accueil();
    var n = q && parseInt(q.get('niveau'), 10);
    if (n && pack().puzzles.some(function (p) { return p.n === n; })) ouvrir(n);
  }

  /* points d'accès pour les tests automatiques (aucun effet sur le jeu) */
  W.__RL = {
    donnees: D,
    executer: function (c, n, src) { var p = PACKS[c].puzzles[n - 1]; return essais(p).map(function (t) { return executer(src, p, t); }); },
    evaluerTexte: function (c, n, src) {
      var p = PACKS[c].puzzles[n - 1], pr = depuisTexte(src, p), E = evaluer(pr, p);
      return { ok: E.ok, blocs: compter(pr), texte: E.texte, erreurs: pr.erreurs.length, analyse: W.PiLutin.analyser(E.texte).erreurs.map(function (e) { return e.message; }), raisons: E.essais.map(function (r) { return r.raison; }), types: Object.keys(types(pr)) };
    },
    charger: function (src) { memo(); var pr = depuisTexte(src, pz); prog.main = pr.main; prog.def = pr.def; curseur = { liste: 'main', i: prog.main.length }; scriptUI(); sauverScript(); return compter(prog); },
    ouvrir: function (c, n) { classe = c; ouvrir(n); },
    accueil: function (c) { if (c) classe = c; accueil(); },
    etat: function () { return { classe: classe, n: pz && pz.n, blocs: prog && compter(prog), enCours: enCours, ok: dernier && dernier.ok, texte: prog && pz && texte(prog, pz).texte }; },
    rapide: function (v) { rapide = !!v; },
    verifierPalette: function (c, n, src) {          // la solution se construit-elle avec la palette et les choix proposés ?
      var p = PACKS[c].puzzles[n - 1], o = p.o || {}, pr = depuisTexte(src, p), pb = [];
      function rep(s, liste, quoi) { if (s.k === 'r' && (liste || []).indexOf(s.v) < 0) pb.push(quoi + ' : « ' + s.v + ' » non proposé'); }
      function cmp(x) { if ((o.cond || ['réponse']).indexOf(x.a.v) < 0) pb.push('condition : ' + x.a.v); if (x.b.k !== 'n') pb.push('condition : terme de droite'); }
      (function f(bs) {
        bs.forEach(function (b) {
          if (p.palette.indexOf(b.t) < 0) pb.push('bloc hors palette : ' + b.t);
          if ((b.t === 'droite' || b.t === 'gauche') && o.angles && o.angles.indexOf(+b.v.v) < 0) pb.push('angle ' + b.v.v);
          if (b.t === 'orienter' && D.dirs.indexOf(+b.v.v) < 0) pb.push('direction ' + b.v.v);
          if (b.t === 'avancer' || b.t === 'ajx' || b.t === 'ajy') rep(b.v, o.rep, b.t);
          if (b.t === 'aller') { rep(b.x, [], 'x'); rep(b.y, [], 'y'); }
          if (b.t === 'repeter') rep(b.n, o.rep, 'répéter');
          if (b.c) { if ((b.c.conn || b.c.neg) && !o.compose) pb.push('condition composée hors classe'); cmp(b.c.c1); if (b.c.conn) cmp(b.c.c2); }
          if (b.t === 'mettre') { if ((o.vars || []).indexOf(b.var) < 0) pb.push('variable ' + b.var); rep(b.e.a, o.termes, 'mettre'); if (b.e.op && b.e.b.k !== 'n') pb.push('mettre : 2e terme'); }
          if (b.t === 'ajouter') { if ((o.vars || []).indexOf(b.var) < 0) pb.push('variable ' + b.var); rep(b.v, [], 'ajouter'); }
          if (b.t === 'dire') { if (b.v.k === 's' && (o.phrases || []).indexOf(b.v.v) < 0) pb.push('phrase ' + b.v.v); rep(b.v, o.dire, 'dire'); }
          if (b.corps) f(b.corps); if (b.sinon) f(b.sinon);
        });
      })(pr.main.concat(pr.def || []));
      if (pr.def && pr.def.length && !o.defs) pb.push('définir hors palette');
      return pb;
    },
    medailles: medailles, ready: true
  };
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', brancher); else brancher();
}());
