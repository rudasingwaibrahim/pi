/* Copie générée par pi-jeux-sync.py depuis sigma-arcade/sigma-kit.js (ne pas modifier ici). */
/* =====================================================================
   SIGMA ARCADE — kit commun (à inclure tel quel, en ligne, en fin de <body>)
   ---------------------------------------------------------------------
   Fournit à tous les jeux une identité commune :
   - Maki, la mascotte (lémurien original de Sigma Arcade) ;
   - l'écran de fin de niveau (étoiles, fanfare, boutons standard) ;
   - le Passeport Sigma Arcade (progression enregistrée sur l'appareil) ;
   - l'Épreuve finale : QCM + textes à trous, verdict « acquis » ;
   - la musique de fond (module sigma-music, inclus plus bas).

   API (window.SigmaKit) :
   SigmaKit.init({game:'sacs-surprise', title:'Les Sacs à Surprise', levels:7,
                  levelNames:['Inventaire',…], music:'aventure'|'epique',
                  buildFinal: () => [questions…] })
   SigmaKit.levelComplete({level:3, score:4, total:5}) -> Promise<'next'|'replay'|'final'|'close'>
   SigmaKit.openFinal()        ouvre l'Épreuve finale (bouton aussi ajouté automatiquement)
   SigmaKit.fanfare('ok'|'level'|'trophy')
   SigmaKit.maki(mood)         renvoie le SVG de Maki : 'joie' | 'neutre' | 'pense' | 'bravo'
   SigmaKit.stars(n, total=3)  renvoie le HTML d'une rangée d'étoiles
   SigmaKit.passport()         renvoie l'objet Passeport (lecture)
   SigmaKit.encourage(ok, {after|into, hint}) phrase d'encouragement (module
                               /assets/js/encouragements.js, chargé par le kit ;
                               #win/#fb suivis automatiquement, init({encourage:false}) pour couper)

   Format d'une question d'Épreuve finale :
   { type:'qcm',   level:3, prompt:'html', choices:['html',…], answer:indexBonneRéponse, explain:'html' }
   { type:'trous', level:2, prompt:'Le résultat est {0} et le signe est {1}.',
     blanks:[{answers:['−3','-3'], size:4}, {answers:['moins']}], explain:'html' }
   Les réponses des trous sont comparées après normalisation (espaces, − et -,
   virgule décimale, ×/x/*, casse) ; donner toutes les écritures acceptées.
   Accolades littérales (ensembles) : ajouter braces:true à la question ; alors
   « {{ » affiche « { », « }} » affiche « } » et seul « {n} » reste un trou.
     { type:'trous', braces:true, prompt:'Sur ℝ∖{{0}}, A = {{{0} ; {1}}}.', … }
     -> « Sur ℝ∖{0}, A = { [trou 0] ; [trou 1] }. »
   Sans braces (comportement historique, inchangé) : tout « {n} » est un trou et
   « { », « } » isolés restent tels quels ; ℝ∖{0} s'écrit alors ℝ∖&#123;0&#125;.

   Déblocage (v2, 29/11) : chaque épreuve s'ouvre si et seulement si la précédente est validée
   (Argent après Bronze, Or après Argent, Platine après Or). La première épreuve (Bronze) s'ouvre
   quand TOUS les niveaux ont été travaillés avec au moins 70 % de réussite chacun (réglage central
   seuilNiveau de /sigma-arcade/sigma-progression.js) ; l'écran des épreuves dit ce qui manque.
   Code professeur (sigmaprof) : ouvre tout pour la session. Grande médaille plein écran et
   fanfare de médaille : SigmaProg.celebrate (sigma-progression.js, réglages centraux).
   Appareil (téléphone / ordinateur du lycée) et code de progression : sigma-progression.js.

   Épreuve Platine (facultative, après Or) :
   SigmaKit.addFinal('platine', () => [questions…], {n:12})   (ou finals.platine dans init)
   Un jeu sans épreuve Platine s'affiche exactement comme avant. Accès direct : ?epreuve=platine.
   Champs facultatifs (Platine) : tag, title, consigne. Types supplémentaires :
   { type:'qcm', fixed:true, … }            choix affichés dans l'ordre donné (Toujours / Parfois / Jamais)
   { type:'demo', prompt:'html … {0} …', blanks:[{ok:'distributivité', bad:['…','…']}], explain }
                                            démonstration à compléter (listes déroulantes, texte brut)
   { type:'ordre', prompt:'html', steps:['étape 1', 'étape 2', …] (dans le bon ordre), explain }
   { type:'faute', prompt:'html', lines:['énoncé', 'ligne 1', …], wrong:k (k ≥ 1),
     reasons:['raison juste', 'leurre', …] (la première est la bonne), explain }
   ===================================================================== */
(function () {
  'use strict';
  if (window.SigmaKit) return;

  /* ---------------- π Pi : niveaux du collège (ajout de pi-jeux-sync.py) ----------------
     window.PiNiveaux (jeux/commun/pi-niveaux.js) : niveaux affichés et niveaux comptés pour les médailles.
     Épreuves : seules les questions des niveaux du collège sont posées (nouveaux tirages jusqu'au même nombre
     de questions) ; l'épreuve Platine (questions sans niveau) est retirée quand des niveaux sont masqués. */
  var PN = window.PiNiveaux || null, PIA = !!(PN && PN.actif);
  function piA(n) { return !PIA || PN.okA(n); }
  function piWrap(fn) {
    if (!PIA) return fn;
    return function () {
      var Q0 = fn(), n = Q0.length, out = [], seen = {};
      function add(Q) { Q.forEach(function (q) { if (out.length >= n || q.level === undefined || !piA(q.level)) return; var key = JSON.stringify([q.prompt, q.choices || q.blanks || q.lines || q.steps || '']); if (seen[key]) return; seen[key] = 1; out.push(q); }); }
      add(Q0); for (var t = 0; t < 120 && out.length < n; t++) add(fn());
      return out;
    };
  }
  function piFinals(F) {                                // épreuve gardée seulement si ses niveaux en donnent au moins 8 questions ; jamais de Platine sur Pi
    if (!PN) return F; var o = {};
    if (!PIA) { Object.keys(F).forEach(function (t) { if (t !== 'platine') o[t] = F[t]; }); return o; }
    Object.keys(F).forEach(function (t) { if (t === 'platine') return; var w = piWrap(F[t]), garde = true; try { garde = w().length >= 8; } catch (e) {} if (garde) o[t] = w; });
    return o;
  }
  function piPass() {                                  // passeport vu par le jeu : sa fiche de classe (« jeu@5e ») sous son nom habituel
    var p = load(); if (PN && PN.cle && PN.cle !== PN.jeu) p.games[PN.jeu] = p.games[PN.cle] || { levels: {}, final: null, title: '' }; return p;
  }
  function piLC(o) {
    return levelComplete(o).then(function (v) {
      if (v === 'next' && PIA && !PN.okV(o.level + 1)) { var nx = PN.next(o.level); if (nx) setTimeout(function () { PN.go(nx); }, 40); return 'close'; }
      return v;
    });
  }

  /* ---------------- stockage ---------------- */
  var KEY = 'sigma-passeport-v1';
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || { games: {} }; } catch (e) { return { games: {} }; } }
  function save(p) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) {} }
  function gameRec(p, g) { p.games[g] = p.games[g] || { levels: {}, final: null, title: '' }; return p.games[g]; }

  var cfg = null;

  /* ---------------- encouragements (module commun du site) ----------------
     /assets/js/encouragements.js : phrases après chaque réponse, applaudissements,
     bilan de progression. Les panneaux #win / #fb des jeux sont suivis automatiquement,
     sauf pour les jeux de ENC_SKIP (en cours de modification : à retirer ensuite). */
  var ENC_SKIP = ['sans-faux-pas', 'le-sonar', 'aire-libre'];
  var encWait = [];
  function enc(cb) {
    if (window.SigmaEncourage) { cb(window.SigmaEncourage); return; }
    encWait.push(cb);
    if (encWait.length > 1) return;
    var s = document.createElement('script'); s.src = '/jeux/commun/js/encouragements.js?v=1'; s.async = true;
    s.onload = function () { var E = window.SigmaEncourage, w = encWait; encWait = []; if (E) w.forEach(function (f) { try { f(E); } catch (e) {} }); };
    s.onerror = function () { encWait = []; };
    (document.head || document.documentElement).appendChild(s);
  }
  function E() { return window.SigmaEncourage || null; }
  enc(function () {});

  /* ---------------- styles communs ---------------- */
  var CSS = [
    ':root{--sk-or:var(--sg-accent,#6c8eff);--sk-on:var(--sg-on-accent,#071022);--sk-ink:var(--sg-text,#f0f4ff);--sk-bg:var(--sg-panel-solid,#0c1a30);',
    '--sk-mut:var(--sg-muted,rgba(200,215,255,.72));--sk-panel:rgba(255,255,255,.04);--sk-line:var(--sg-border-strong,rgba(120,160,255,.32));',
    '--sk-ok:var(--sg-ok,#5fd27c);--sk-ko:var(--s-revoir,#ffb86b);--sk-gold:var(--sg-gold,#c8a84b)}',   /* erreur : ambre doux du site, jamais de rouge (D6) */
    '.sk-ov{position:fixed;inset:0;z-index:20000;background:rgba(3,7,16,.72);display:flex;align-items:center;justify-content:center;padding:16px;',
    '-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);animation:skfade .2s ease-out}',
    '@keyframes skfade{from{opacity:0}to{opacity:1}}',
    '.sk-card{background:linear-gradient(160deg,#10213d,#0a1628 70%);border:1px solid var(--sk-line);color:var(--sk-ink);border-radius:22px;width:min(720px,100%);max-height:calc(100dvh - 32px);overflow:auto;',
    'box-shadow:0 30px 80px -30px rgba(0,0,0,.6);font:17px/1.55 var(--sg-font,Outfit,system-ui,sans-serif);animation:skpop .35s cubic-bezier(.2,1.4,.4,1)}',
    '@keyframes skpop{from{transform:scale(.9) translateY(12px);opacity:0}to{transform:none;opacity:1}}',
    '.sk-head{display:flex;gap:16px;align-items:center;padding:22px 24px 8px}',
    '.sk-head svg{flex:none;width:96px;height:96px}',
    '.sk-head h2{margin:0;font-size:clamp(24px,4vw,32px);line-height:1.1}',
    '.sk-head p{margin:4px 0 0;color:var(--sk-mut)}',
    '.sk-body{padding:8px 24px 22px}',
    '.sk-stars{display:inline-flex;gap:6px;vertical-align:middle}',
    '.sk-stars svg{width:1.4em;height:1.4em}',
    '.sk-big .sk-stars svg{width:52px;height:52px}',
    '.sk-big .sk-stars svg{animation:skstar .5s cubic-bezier(.2,1.6,.4,1) backwards}',
    '.sk-big .sk-stars svg:nth-child(2){animation-delay:.15s}.sk-big .sk-stars svg:nth-child(3){animation-delay:.3s}',
    '@keyframes skstar{from{transform:scale(0) rotate(-40deg)}to{transform:none}}',
    '.sk-row{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px}',
    '.sk-btn{min-height:48px;padding:0 20px;border-radius:12px;border:0;background:var(--sk-ink);color:#0a1628;font:600 16px var(--sg-font,Outfit,system-ui,sans-serif);cursor:pointer}',
    '.sk-btn.or{background:var(--sk-or);color:var(--sk-on);box-shadow:0 6px 20px -8px var(--sg-glow,rgba(108,142,255,.5))}.sk-btn.gh{background:transparent;color:var(--sk-ink);border:1.5px solid var(--sk-line)}',
    '.sk-btn:disabled{opacity:.35;cursor:not-allowed}',
    '.sk-btn:focus-visible,.sk-ch:focus-visible,.sk-in:focus-visible{outline:3px solid var(--sk-or);outline-offset:2px}',
    '.sk-prog{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px}',
    '.sk-prog span{width:14px;height:14px;border-radius:50%;background:var(--sk-line)}',
    '.sk-prog span.c{background:var(--sk-or);box-shadow:0 0 0 3px rgba(108,142,255,.2)}.sk-prog span.g{background:var(--sk-ok)}.sk-prog span.r{background:var(--sk-ko)}',
    '.sk-q{font-size:clamp(19px,2.6vw,23px);font-weight:600;line-height:1.45;margin:4px 0 14px}',
    '.sk-tag{display:inline-block;font-size:13px;font-weight:600;color:var(--sk-mut);margin-bottom:4px}',
    '.sk-chs{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:10px}',
    '.sk-ch{min-height:56px;padding:10px 16px;border-radius:14px;border:1.5px solid var(--sk-line);background:var(--sk-bg);color:var(--sk-ink);',
    'font:600 19px var(--sg-font,Outfit,system-ui,sans-serif);text-align:left;cursor:pointer}',
    '.sk-ch:hover:not(:disabled){border-color:var(--sk-or);background:rgba(108,142,255,.1)}',
    '.sk-ch.ok{border-color:var(--sk-ok);background:rgba(95,210,124,.14)}.sk-ch.ko{border-color:var(--sk-ko);background:rgba(255,184,107,.12)}',
    '.sk-ch:disabled{cursor:default}',
    '.sk-in{width:5.5em;height:46px;margin:2px 4px;padding:0 8px;font:700 20px var(--sg-font,Outfit,system-ui,sans-serif);text-align:center;border:1.5px solid var(--sk-line);',
    'border-bottom:3px solid var(--sk-or);border-radius:10px;background:var(--sk-bg);color:var(--sk-ink);vertical-align:middle}',
    '.sk-in.ok{border-color:var(--sk-ok);color:var(--sk-ok)}.sk-in.ko{border-color:var(--sk-ko);color:var(--sk-ko)}',
    '.sk-fb{margin-top:14px;padding:12px 14px;border-radius:12px;line-height:1.5}',
    '.sk-fb.ok{background:rgba(95,210,124,.14)}.sk-fb.ko{background:rgba(200,168,75,.14)}',
    '.sk-fb>b:first-child{display:block;font-size:18px;margin-bottom:2px}',
    '.sk-res{font:700 clamp(48px,9vw,72px)/1 var(--sg-font,Outfit,system-ui,sans-serif)}.sk-res small{font-size:.4em;color:var(--sk-mut)}',
    '.sk-verdict{display:inline-block;margin-top:8px;padding:6px 14px;border-radius:999px;font-weight:700}',
    '.sk-verdict.a{background:rgba(95,210,124,.14);color:var(--sk-ok)}.sk-verdict.b{background:rgba(108,142,255,.15);color:var(--sg-gold-bright,#e8c766)}',
    '.sk-verdict.c{background:rgba(255,184,107,.12);color:var(--sk-ko)}',
    '.sk-list{margin:12px 0 0;padding-left:1.2em}.sk-list li{margin:4px 0}',
    '.sk-trophy{display:flex;align-items:center;gap:10px;margin-top:12px;font-weight:700}',
    '.sk-trophy svg{width:44px;height:44px;flex:none}',
    '.sk-tis{display:grid;gap:12px}',
    '.sk-ti{display:grid;grid-template-columns:64px minmax(0,1fr) auto;gap:14px;align-items:center;padding:14px;border-radius:16px;border:1px solid var(--sk-line);background:rgba(255,255,255,.035)}',
    '.sk-ti svg{width:64px;height:64px}.sk-ti.got{border-color:rgba(200,168,75,.55);background:rgba(200,168,75,.08)}.sk-ti.locked{opacity:.6}',
    '.sk-ti-t b{display:block;font-size:18px}.sk-ti-t span{display:block;color:var(--sk-mut);font-size:15px;line-height:1.4}',
    '.sk-ti-st{margin-top:4px;font-weight:600;color:var(--sk-ink)!important}.sk-ti-st.ok{color:var(--sk-gold)!important}.sk-ti-st.lock{color:var(--sk-mut)!important}',
    '.sk-prof{margin-top:16px;color:var(--sk-mut);font-size:14px}.sk-prof summary{cursor:pointer;min-height:32px}.sk-prof-f{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px}',
    '.sk-trophy .sk-maki{width:64px;height:64px;flex:none}',
    '@media (max-width:520px){.sk-ti{grid-template-columns:52px minmax(0,1fr)}.sk-ti svg{width:52px;height:52px}.sk-ti .sk-btn{grid-column:1/-1;min-height:48px;height:auto}}',
    '.sk-launch{position:absolute;left:max(12px,env(safe-area-inset-left));top:12px;z-index:9000}',
    '.sk-final-btn{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 16px 0 6px;border-radius:999px;border:1.5px solid var(--sk-gold);',
    'background:rgba(200,168,75,.12);color:var(--sk-ink);font:600 15px var(--sg-font,Outfit,system-ui,sans-serif);cursor:pointer;box-shadow:0 6px 18px -10px rgba(0,0,0,.4)}',
    '.sk-final-btn svg{width:34px;height:34px}',
    '.sk-final-btn:hover{background:rgba(200,168,75,.22)}',
    '.sk-maki .arm-r{transform-box:fill-box;transform-origin:10% 90%}',
    '.sk-maki.joie .arm-r,.sk-maki.bravo .arm-r{animation:skwave 1.2s ease-in-out infinite}',
    '@keyframes skwave{0%,100%{transform:rotate(0)}50%{transform:rotate(-22deg)}}',
    '.sk-maki .tail{transform-box:fill-box;transform-origin:0% 0%;animation:sktail 3s ease-in-out infinite}',
    '@keyframes sktail{50%{transform:rotate(6deg)}}',
    '@media (prefers-reduced-motion:reduce){.sk-ov,.sk-card,.sk-big .sk-stars svg,.sk-maki .arm-r,.sk-maki .tail{animation:none!important}}',
    '.sk-final-btn .s{display:none}',
    '@media (max-width:520px){.sk-head{padding:18px 16px 6px}.sk-head svg{width:72px;height:72px}.sk-body{padding:6px 16px 18px}.sk-final-btn .l{display:none}.sk-final-btn .s{display:inline}}',
    /* épreuve Platine : raisonnement et démonstration */
    '.sk-ti.pt{border-color:rgba(214,224,240,.45);background:linear-gradient(150deg,rgba(214,224,240,.10),rgba(255,255,255,.02) 65%)}.sk-ti.pt.got{border-color:rgba(232,238,248,.75)}',
    '.sk-pt{font-size:clamp(19px,2.4vw,22px);font-weight:700;line-height:1.3;margin:2px 0 4px}',
    '.sk-cons{margin:0 0 8px;color:var(--sk-mut)}',
    '.sk-pq{font-size:18px;line-height:1.6;margin:4px 0 6px}.sk-pq p{margin:6px 0}.sk-pq ol:not(.sk-ord){padding-left:1.5em;margin:8px 0}.sk-pq ol:not(.sk-ord) li{margin:10px 0}',
    '.sk-pq .sk-q{font-size:18px;font-weight:600;margin:4px 0 10px}',
    '.sk-sel{min-height:44px;max-width:100%;margin:2px 0;padding:0 8px;font:600 17px var(--sg-font,Outfit,system-ui,sans-serif);border:1.5px solid var(--sk-line);border-bottom:3px solid var(--sk-or);',
    'border-radius:10px;background:var(--sk-bg);color:var(--sk-ink);vertical-align:middle;cursor:pointer}',
    '.sk-sel.ok{border-color:var(--sk-ok)}.sk-sel.ko{border-color:var(--sk-ko)}.sk-sel:disabled{opacity:1;cursor:default}',
    '.sk-good{color:var(--sk-ok);font-weight:700;margin-left:6px}',
    '.sk-bg{display:grid;gap:6px;margin:6px 0 8px}.sk-bg .sk-bo{min-height:44px;padding:8px 14px;font:500 16px/1.4 var(--sg-font,Outfit,system-ui,sans-serif)}',
    '.sk-bo[aria-pressed=true]{border-color:var(--sk-or);background:rgba(108,142,255,.16);box-shadow:inset 0 0 0 1.5px var(--sk-or)}.sk-bo.ok,.sk-bo.ko{box-shadow:none}',
    '.sk-ord{list-style:none;padding:0;margin:10px 0;display:grid;gap:8px;counter-reset:skst}',
    '.sk-it{display:grid;grid-template-columns:30px minmax(0,1fr) auto;gap:10px;align-items:center;padding:8px 8px 8px 10px;border:1.5px solid var(--sk-line);border-radius:12px;background:var(--sk-bg);margin:0}',
    '.sk-it::before{counter-increment:skst;content:counter(skst);width:28px;height:28px;border-radius:50%;background:rgba(255,255,255,.08);display:grid;place-items:center;font-weight:700;font-size:14px}',
    '.sk-mvs{display:flex;gap:6px}',
    '.sk-mv{width:44px;height:44px;border-radius:10px;border:1.5px solid var(--sk-line);background:rgba(255,255,255,.06);color:var(--sk-ink);font-size:16px;cursor:pointer}',
    '.sk-mv:hover:not(:disabled){border-color:var(--sk-or)}.sk-mv:disabled{opacity:.35;cursor:default}',
    '.sk-it.ok{border-color:var(--sk-ok)}.sk-it.ko{border-color:var(--sk-ko)}',
    '.sk-it.moved{animation:skmv .35s ease-out}@keyframes skmv{from{background:rgba(108,142,255,.22)}to{background:var(--sk-bg)}}',
    '.sk-lines,.sk-chs.pl{display:grid;gap:8px;margin:6px 0 10px}.sk-chs.pl.row{grid-template-columns:repeat(3,minmax(0,1fr))}',
    '.sk-l0,.sk-ln{display:flex;gap:4px 14px;align-items:baseline;flex-wrap:wrap;width:100%;padding:10px 14px;border-radius:12px;border:1.5px solid var(--sk-line);background:var(--sk-bg);color:var(--sk-ink);',
    'font:600 18px/1.4 var(--sg-font,Outfit,system-ui,sans-serif);text-align:left;min-height:48px}',
    '.sk-l0{border-style:dashed}.sk-ln{cursor:pointer}.sk-num{font-size:13px;color:var(--sk-mut);font-weight:600;min-width:4.4em}',
    '.sk-chs.pl .sk-ch{min-height:48px;font:500 17px/1.45 var(--sg-font,Outfit,system-ui,sans-serif)}.sk-chs.pl.row .sk-ch{text-align:center;font-weight:700}',
    '.sk-ln:hover:not(:disabled),.sk-rs:hover:not(:disabled){border-color:var(--sk-or)}',
    '.sk-ln[aria-pressed=true],.sk-rs[aria-pressed=true]{border-color:var(--sk-or);background:rgba(108,142,255,.16);box-shadow:inset 0 0 0 1.5px var(--sk-or)}',
    '.sk-ln:disabled,.sk-rs:disabled{cursor:default}',
    '.sk-ln.ok,.sk-rs.ok{border-color:var(--sk-ok);background:rgba(95,210,124,.12);box-shadow:none}.sk-ln.ko,.sk-rs.ko{border-color:var(--sk-ko);background:rgba(255,184,107,.1);box-shadow:none}',
    '.sk-sub{font-weight:700;margin:12px 0 4px!important}.sk-sol{margin:4px 0 8px;padding-left:1.4em}.sk-sol li{margin:4px 0}',
    '.sk-eq{font:700 clamp(20px,2.4vw,26px)/1.4 var(--sg-font,Outfit,system-ui,sans-serif);margin:10px 0}',
    '.sk-ln:focus-visible,.sk-mv:focus-visible,.sk-sel:focus-visible{outline:3px solid var(--sk-or);outline-offset:2px}',
    '.sk-gate{margin:10px 0 0;padding:10px 12px;border-radius:12px;background:rgba(108,142,255,.1);border:1px solid var(--sk-line);font-size:16px}.sk-gate.ok{background:rgba(95,210,124,.14);border-color:rgba(95,210,124,.5)}',
    '.sk-miss{margin:6px 0 0;padding-left:1.1em;color:var(--sk-mut);font-size:14px;line-height:1.45}.sk-miss li{margin:2px 0}.sk-ti-t .sk-miss b{display:inline;font-size:inherit;color:var(--sk-ink);font-weight:600}',
    '.sk-ti.locked{opacity:1}.sk-ti.locked>svg,.sk-ti.locked>.sk-btn{opacity:.55}',
    '.sk-ti-st.lock{color:#ffd9a0!important}',
    '.sk-pbar{display:flex;flex-wrap:wrap;gap:8px 10px;align-items:center;margin-top:16px;padding:12px;border-radius:14px;border:1px dashed var(--sk-line);font-size:15px;color:var(--sk-mut)}.sk-pbar span{flex:1 1 220px}',
    '.sk-lyc{position:absolute;left:max(12px,env(safe-area-inset-left));top:62px;z-index:9000}.sk-lyc[hidden]{display:none!important}',
    '@media (max-width:560px){.sk-it{grid-template-columns:28px minmax(0,1fr)}.sk-mvs{grid-column:2;justify-self:end}.sk-chs.pl.row{grid-template-columns:minmax(0,1fr)}.sk-pq{font-size:17px}.sk-l0,.sk-ln{font-size:17px}}'
  ].join('');
  var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);

  /* ---------------- Maki (mascotte originale) ---------------- */
  function maki(mood) {
    return '<img class="sk-maki ' + (mood || 'neutre') + '" src="/jeux/commun/nomi.svg" alt="" aria-hidden="true" width="64" height="64" style="object-fit:contain">';   // π Pi : Nomi remplace Maki
    mood = mood || 'neutre';
    var up = mood === 'joie' || mood === 'bravo';
    var mouth = mood === 'pense' ? '<path d="M52 63 h8" stroke="#2a1d12" stroke-width="2" stroke-linecap="round"/>'
      : '<path d="M50 61 Q56 67 62 61" stroke="#2a1d12" stroke-width="2" fill="none" stroke-linecap="round"/>';
    var armR = up ? '<path class="arm-r" d="M70 78 Q84 66 88 50" stroke="#8d7b6a" stroke-width="7" stroke-linecap="round" fill="none"/>'
      : '<path class="arm-r" d="M70 80 Q80 88 82 96" stroke="#8d7b6a" stroke-width="7" stroke-linecap="round" fill="none"/>';
    var armL = mood === 'bravo' ? '<path d="M42 78 Q28 66 24 50" stroke="#8d7b6a" stroke-width="7" stroke-linecap="round" fill="none"/>'
      : mood === 'pense' ? '<path d="M42 80 Q40 70 50 66" stroke="#8d7b6a" stroke-width="7" stroke-linecap="round" fill="none"/>'
      : '<path d="M42 80 Q32 88 30 96" stroke="#8d7b6a" stroke-width="7" stroke-linecap="round" fill="none"/>';
    return '<svg class="sk-maki ' + mood + '" viewBox="0 0 112 112" aria-hidden="true">' +
      '<g class="tail"><path d="M66 100 Q100 104 102 76 Q104 52 90 40" stroke="#2a1d12" stroke-width="9" fill="none" stroke-linecap="round"/>' +
      '<path d="M66 100 Q100 104 102 76 Q104 52 90 40" stroke="#f3efe8" stroke-width="9" fill="none" stroke-linecap="round" stroke-dasharray="7 7"/></g>' +
      '<ellipse cx="56" cy="88" rx="20" ry="18" fill="#9a8775"/><ellipse cx="56" cy="92" rx="11" ry="11" fill="#e9dfd2"/>' +
      armL + armR +
      '<path d="M30 30 L38 44 L28 44 Z M82 30 L74 44 L84 44 Z" fill="#2a1d12"/>' +
      '<ellipse cx="56" cy="50" rx="27" ry="22" fill="#9a8775"/>' +
      '<path d="M40 54 Q56 76 72 54 Q64 60 56 60 Q48 60 40 54Z" fill="#f3efe8"/>' +
      '<ellipse cx="45" cy="47" rx="9" ry="9.5" fill="#2a1d12"/><ellipse cx="67" cy="47" rx="9" ry="9.5" fill="#2a1d12"/>' +
      '<circle cx="45" cy="47" r="6.5" fill="#ff9a1a"/><circle cx="67" cy="47" r="6.5" fill="#ff9a1a"/>' +
      '<circle cx="45" cy="47" r="3" fill="#1a1008"/><circle cx="67" cy="47" r="3" fill="#1a1008"/>' +
      '<circle cx="46.5" cy="45.5" r="1.2" fill="#fff"/><circle cx="68.5" cy="45.5" r="1.2" fill="#fff"/>' +
      '<ellipse cx="56" cy="57" rx="3.4" ry="2.4" fill="#2a1d12"/>' + mouth +
      '</svg>';
  }

  /* ---------------- étoiles et trophée ---------------- */
  function star(on) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z" ' +
      'fill="' + (on ? '#f5b301' : 'none') + '" stroke="' + (on ? '#c98a00' : '#b8c0c8') + '" stroke-width="1.5" stroke-linejoin="round"/></svg>';
  }
  function stars(n, total) {
    total = total || 3; var h = '<span class="sk-stars" role="img" aria-label="' + n + ' étoile' + (n > 1 ? 's' : '') + ' sur ' + total + '">';
    for (var i = 0; i < total; i++) h += star(i < n);
    return h + '</span>';
  }
  function trophy() {
    return '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M14 6h20v8a10 10 0 0 1-20 0z" fill="#f5b301" stroke="#c98a00" stroke-width="1.5"/>' +
      '<path d="M14 9H7a6 6 0 0 0 7 8M34 9h7a6 6 0 0 1-7 8" fill="none" stroke="#c98a00" stroke-width="2.5"/>' +
      '<rect x="21" y="23" width="6" height="9" fill="#e0a200"/><rect x="14" y="32" width="20" height="6" rx="2" fill="#8a5c0a"/>' +
      '<path d="M20 11l2 3 3-5" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }
  function starsFor(score, total) { var r = score / total; return r >= 1 ? 3 : r >= 0.8 ? 2 : 1; }

  /* ---------------- fanfares (originales, synthétisées) ---------------- */
  var actx = null;
  function ac() { if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } } if (actx.state === 'suspended') actx.resume(); return actx; }
  function blip(f, w, d, v, type) {
    var a = ac(); if (!a) return; var t = a.currentTime + w, o = a.createOscillator(), g = a.createGain(), lp = a.createBiquadFilter();
    o.type = type || 'sawtooth'; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.value = 2400;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(lp); lp.connect(g); g.connect(a.destination); o.start(t); o.stop(t + d + 0.05);
  }
  function soundOn() { try { return localStorage.getItem('sigma-fanfare') !== '0'; } catch (e) { return true; } }
  function fanfare(kind) {
    if (!soundOn() || kind === 'none') return;
    var N = { G4: 392, C5: 523.25, E5: 659.25, G5: 783.99, A5: 880, C6: 1046.5 };
    if (kind === 'ok') { blip(N.E5, 0, .18, .06, 'triangle'); blip(N.A5, .09, .3, .06, 'triangle'); return; }
    var seqs = { level: [['G4', 0, .14], ['C5', .14, .14], ['E5', .28, .14], ['G5', .42, .5]],
      trophy: [['C5', 0, .12], ['E5', .12, .12], ['G5', .24, .12], ['E5', .36, .12], ['A5', .5, .2], ['G5', .74, .14], ['C6', .9, .7]] };
    (seqs[kind] || seqs.level).forEach(function (s) { blip(N[s[0]], s[1], s[2] + .15, .07); blip(N[s[0]] / 2, s[1], s[2] + .15, .04, 'triangle'); });
  }

  /* ---------------- fenêtre modale ---------------- */
  var lastFocus = null;
  function nameDialog(card) {                         // nom accessible de la fenêtre : son titre (h2)
    var h = card && card.querySelector('h2'); if (h) card.setAttribute('aria-label', h.textContent.replace(/\s+/g, ' ').trim());
  }
  function modal(html, onClose) {
    lastFocus = document.activeElement;
    var ov = document.createElement('div'); ov.className = 'sk-ov';
    ov.innerHTML = '<div class="sk-card" role="dialog" aria-modal="true">' + html + '</div>';
    document.body.appendChild(ov);
    var card = ov.firstChild; nameDialog(card);
    function close(v) { if (!ov.parentNode) return; ov.remove(); document.removeEventListener('keydown', key); if (lastFocus && lastFocus.focus) try { lastFocus.focus(); } catch (e) {} if (onClose) onClose(v); }
    function key(e) { if (e.key === 'Escape') close('close'); }
    document.addEventListener('keydown', key);
    setTimeout(function () { var f = card.querySelector('[data-auto],button,input'); if (f) f.focus(); }, 50);
    return { el: card, close: close };
  }

  /* ---------------- fin de niveau ---------------- */
  function levelComplete(o) {
    var p = load(), g = gameRec(p, cfg.game), n = starsFor(o.score, o.total), prev = g.levels[o.level] || 0, wasOpen = gate().ok;
    var ratio = o.total > 0 ? Math.max(0, Math.min(1, o.score / o.total)) : 0;
    g.title = cfg.title; if (n > prev) g.levels[o.level] = n;
    g.pct = g.pct || {}; if (!(g.pct[o.level] >= ratio)) g.pct[o.level] = Math.round(ratio * 1000) / 1000; save(p);
    var gt = gate(), seuil = Math.round(seuilN() * 100), lvOK = levelOK(g, o.level);
    var gateMsg = !Object.keys(finalsOf()).length || prof() ? '' : gt.ok ? (wasOpen ? '' : '<p class="sk-gate ok">Tous les niveaux sont travaillés&nbsp;: l’épreuve finale ' + tierOf(firstTier()).name + ' est ouverte&nbsp;!</p>')
      : '<p class="sk-gate">' + (lvOK ? '' : 'Ce niveau comptera pour l’épreuve finale à partir de ' + seuil + '&nbsp;% de réussite&nbsp;: rejoue-le quand tu veux. ') + gateText(gt) + '</p>';
    fanfare('level');
    var name = cfg.levelNames && cfg.levelNames[o.level - 1] ? ' · ' + cfg.levelNames[o.level - 1] : '';
    var last = PIA ? !PN.next(o.level) : o.level >= cfg.levels;
    var msg = n === 3 ? 'Sans faute&nbsp;: bravo\u00a0!' : n === 2 ? 'Très bien joué\u00a0!' : 'Niveau terminé\u00a0: rejoue-le pour gagner plus d\'étoiles.';
    return new Promise(function (res) {
      var m = modal('<div class="sk-head">' + maki(n === 3 ? 'bravo' : 'joie') + '<div><h2>Niveau ' + o.level + ' réussi&nbsp;!</h2><p>' + cfg.title + name + '</p></div></div>' +
        '<div class="sk-body sk-big"><div>' + stars(n) + '</div><p style="margin:10px 0 0;font-size:18px"><b>' + o.score + ' / ' + o.total + '</b> du premier coup. ' + msg + '</p>' +
        (n < prev ? '<p style="margin:4px 0 0;color:var(--sk-mut)">Ton record reste ' + prev + ' étoile' + (prev > 1 ? 's' : '') + '.</p>' : '') + gateMsg +
        '<div class="sk-row">' +
        (last ? '<button class="sk-btn or" data-v="final" data-auto>Passer les épreuves finales</button>' : '<button class="sk-btn or" data-v="next" data-auto>Niveau suivant →</button>') +
        '<button class="sk-btn gh" data-v="replay">Rejouer ce niveau</button>' +
        (last ? '' : '<button class="sk-btn gh" data-v="final">Épreuves finales</button>') + '</div></div>', function (v) { if (v === 'final') setTimeout(function () { openFinal(); }, 60); res(v || 'close'); });
      m.el.addEventListener('click', function (e) { var b = e.target.closest('[data-v]'); if (b) m.close(b.dataset.v); });
      if (E()) E().bilan({ key: 'arcade/' + cfg.game + '/niveau' + o.level, score: o.score, total: o.total, after: m.el.querySelector('.sk-body > p'), sound: false, noHead: true });
    });
  }

  /* ---------------- Épreuve finale ---------------- */
  function norm(s) {
    return String(s).toLowerCase().replace(/\s+/g, '').replace(/[−–—]/g, '-').replace(/,/g, '.').replace(/[×*·]/g, 'x').replace(/^\+/, '');
  }
  function esc(x) { return String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  /* ---------------- trois épreuves : Bronze, Argent, Or ---------------- */
  var TIERS = [
    { id: 'bronze', name: 'Bronze', sub: 'Les bases', desc: 'Les automatismes indispensables\u00a0: une étape, des nombres simples.', col: '#cd7f32', col2: '#8a4f1c' },
    { id: 'argent', name: 'Argent', sub: 'La maîtrise', desc: 'Toute la notion, avec les pièges classiques.', col: '#c9d2de', col2: '#7d8896' },
    { id: 'or', name: 'Or', sub: 'L’expert', desc: 'Plusieurs étapes, des notions mélangées, des situations concrètes.', col: '#e8c766', col2: '#a8862c' },
    { id: 'platine', name: 'Platine', sub: 'Le raisonnement', desc: 'On corse un peu les choses\u00a0: démontrer, remettre des étapes dans l’ordre, débusquer l’étape fausse, justifier.', col: '#eef2f8', col2: '#5f6f86' }
  ];
  function tierOf(id) { for (var k = 0; k < TIERS.length; k++) if (TIERS[k].id === id) return TIERS[k]; return TIERS[1]; }
  function medal(id, earned) {                       // médaille non gagnée : teintes par variables (pâles la nuit, ardoise en thème clair, D6)
    var t = tierOf(id), c = earned ? t.col : 'var(--sk-med-c,rgba(200,215,255,.22))', c2 = earned ? t.col2 : 'var(--sk-med-c2,rgba(200,215,255,.35))', u = 'skm' + id + (earned ? 1 : 0), pt = id === 'platine';
    function pa(k, v) { return ' style="' + k + ':' + v + '"'; }
    return '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M15 3h7l4 12h-7zM33 3h-7l-4 12h7z"' + pa('fill', earned ? (pt ? '#9d8cff' : '#6c8eff') : 'var(--sk-med-ruban,rgba(108,142,255,.25))') + '/>' +
      '<defs><radialGradient id="' + u + '" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity="' + (earned ? '.75' : '.1') + '"/><stop offset=".45"' + pa('stop-color', c) + '/><stop offset="1"' + pa('stop-color', c2) + '/></radialGradient></defs>' +
      '<circle cx="24" cy="30" r="14" fill="url(#' + u + ')"' + pa('stroke', c2) + ' stroke-width="1.5"/><circle cx="24" cy="30" r="9.5" fill="none"' + pa('stroke', c2) + ' stroke-width="1" opacity=".7"/>' +
      '<text x="24" y="34.5" text-anchor="middle" font-family="Outfit,sans-serif" font-weight="800" font-size="12"' + pa('fill', c2) + '>π</text>' +
      (pt ? '<path d="M35.5 16.5l1.1 2.6 2.6 1.1-2.6 1.1-1.1 2.6-1.1-2.6-2.6-1.1 2.6-1.1z" style="fill:' + (earned ? '#fff' : 'var(--sk-med-c2,rgba(200,215,255,.35))') + ';stroke:' + c2 + '" stroke-width=".6"/>' : '') + '</svg>';
  }

  var extra = {}, extraMeta = {};                    // épreuves ajoutées par addFinal (Platine)
  function finalsOf() {
    if (!cfg) return {};
    var F = cfg.finals ? cfg.finals : cfg.buildFinal ? { argent: cfg.buildFinal } : {};
    if (!Object.keys(extra).length) return F;
    var o = {}; Object.keys(F).forEach(function (k) { o[k] = F[k]; }); Object.keys(extra).forEach(function (k) { o[k] = extra[k]; });
    return o;
  }
  function addFinal(id, fn, meta) { if (id === 'platine' && PN) return; if (PIA) fn = piWrap(fn); extra[id] = fn; extraMeta[id] = meta || {}; if (cfg && !document.querySelector('.sk-final-btn')) { if (document.body) mountFinalButton(); else document.addEventListener('DOMContentLoaded', mountFinalButton); } refreshButton(); }
  function rec(g) {                                   // migration : ancienne épreuve unique → Argent
    if (!g.finals) { g.finals = {}; if (g.final) g.finals.argent = g.final; }
    return g.finals;
  }
  var PROF_KEY = 'sigma-prof';
  function prof() { try { return sessionStorage.getItem(PROF_KEY) === '1'; } catch (e) { return false; } }
  function seuilN() { return window.SigmaProg ? SigmaProg.config.seuilNiveau : 0.7; }
  function levelOK(g, n) {
    if (window.SigmaProg) return SigmaProg.levelOK(g, n);
    var pc = g && g.pct && g.pct[n]; return (typeof pc === 'number' && pc >= 0.7 - 1e-9) || ((g && g.levels[n]) || 0) >= 2;
  }
  function present() { var F = finalsOf(); return TIERS.filter(function (t) { return F[t.id]; }).map(function (t) { return t.id; }); }
  function firstTier() { return present()[0] || 'bronze'; }
  function prevTier(id) { var a = present(), k = a.indexOf(id); return k > 0 ? a[k - 1] : null; }
  /* niveaux qui manquent pour ouvrir la première épreuve (au moins seuilNiveau sur CHAQUE niveau) */
  function gate() {
    if (!cfg) return { ok: true, missing: [] };
    var g = load().games[cfg.game] || { levels: {} }, miss = [], N = +cfg.levels || 0;
    for (var n = 1; n <= N; n++) if (piA(n) && !levelOK(g, n)) miss.push({ n: n, name: cfg.levelNames && cfg.levelNames[n - 1] || '', pct: g.pct && typeof g.pct[n] === 'number' ? g.pct[n] : null, played: !!(g.levels && g.levels[n]) });
    return { ok: !miss.length, missing: miss };
  }
  function gateText(gt) {
    var k = gt.missing.length; if (!k) return '';
    return k === 1 ? 'Encore 1 niveau à travailler pour ouvrir l’épreuve finale.' : 'Encore ' + k + ' niveaux à travailler pour ouvrir l’épreuve finale.';
  }
  function gateList(gt) {
    var s = Math.round(seuilN() * 100);
    return '<ul class="sk-miss">' + gt.missing.map(function (m) {
      return '<li><b>Niveau ' + m.n + (m.name ? ' · ' + m.name : '') + '</b>&nbsp;: ' + (m.played ? (m.pct === null ? 'à rejouer pour atteindre ' + s + '&nbsp;%' : 'meilleur score ' + Math.round(m.pct * 100) + '&nbsp;%, il faut ' + s + '&nbsp;%') : 'pas encore joué') + '</li>'; }).join('') + '</ul>' + chHint();
  }
  /* jeu ouvert avec un filtre de chapitre (?ch=N) : les autres niveaux ne sont pas affichés ; on indique où les trouver */
  function chHint() {
    var f = false; try { f = new URLSearchParams(location.search).has('ch') || new URLSearchParams(location.search).has('niveaux'); } catch (e) {}
    return f ? '<span class="sk-ti-st lock">Ce lien n’affiche que les niveaux de ton chapitre. Les médailles de ta classe demandent aussi ceux de ton autre chapitre&nbsp;: <a href="./' + (PN && PN.classe ? '?classe=' + PN.classe : '') + '" style="color:inherit;text-decoration:underline">joue tous les niveaux' + (PN && PN.classe ? ' de ' + PN.classe : '') + '</a>.</span>' : '';
  }
  function unlocked(id) {
    var F = finalsOf(); if (!F[id]) return false; if (prof()) return true;
    var f = rec(gameRec(load(), cfg.game)), pv = prevTier(id);
    if (!pv) return gate().ok;                        // première épreuve : tous les niveaux travaillés
    return !!(f[pv] && f[pv].acquis);                 // les suivantes : si et seulement si la précédente est validée
  }
  function nextTier(id) { var F = finalsOf(), k = TIERS.map(function (t) { return t.id; }).indexOf(id); for (var j = k + 1; j < TIERS.length; j++) if (F[TIERS[j].id]) return TIERS[j].id; return null; }

  function openFinal(tier) {
    if (!cfg) return; var F = finalsOf(); if (!Object.keys(F).length) return;
    if (!tier || !F[tier]) return chooser();
    if (!unlocked(tier)) return chooser();
    runFinal(tier);
  }
  var DE = { bronze: 'de Bronze', argent: 'd’Argent', or: 'd’Or', platine: 'de Platine' };
  function progBar() {
    if (!window.SigmaProg) return '';
    var md = SigmaProg.mode();
    return '<div class="sk-pbar"><span>' + (md === 'lycee' ? 'Ordinateur du lycée&nbsp;: progression effacée à la fermeture du navigateur.' : 'Progression enregistrée sur cet appareil.') + '</span>' +
      '<button type="button" class="sk-btn gh" data-code>Mon code de progression</button><button type="button" class="sk-btn gh" data-dev>Changer d’appareil</button></div>';
  }
  function chooser() {
    var F = finalsOf(), p = load(), f = rec(gameRec(p, cfg.game));
    var cards = TIERS.filter(function (t) { return F[t.id]; }).map(function (t) {
      var r = f[t.id], open = unlocked(t.id), got = !!(r && r.acquis), nq = t.id === 'platine' && extraMeta.platine && extraMeta.platine.n;
      var pv = prevTier(t.id), gt = pv ? null : gate();
      var lockTxt = pv ? '🔒 Obtiens d’abord la médaille ' + DE[pv] + '.' : '🔒 ' + gateText(gt);
      var st = got ? '<span class="sk-ti-st ok">Médaille obtenue' + (r.best !== null && r.best !== undefined ? ' · record ' + r.best + ' / ' + r.total : ' · restaurée par code') + '</span>' + (open ? '' : '<span class="sk-ti-st lock">' + lockTxt + '</span>')
        : !open ? '<span class="sk-ti-st lock">' + lockTxt + '</span>' + (gt ? gateList(gt) : '')
        : r && r.best !== null && r.best !== undefined ? '<span class="sk-ti-st">Record\u00a0: ' + r.best + ' / ' + r.total + ' · il faut ' + Math.ceil(.8 * r.total) + '</span>'
        : '<span class="sk-ti-st">À tenter' + (nq ? ' · ' + nq + ' questions, ' + Math.ceil(.8 * nq) + ' bonnes réponses pour la médaille' : '') + '</span>';
      return '<div class="sk-ti' + (open ? '' : ' locked') + (got ? ' got' : '') + (t.id === 'platine' ? ' pt' : '') + '">' + medal(t.id, got) +
        '<div class="sk-ti-t"><b>' + t.name + ' · ' + t.sub + '</b><span>' + t.desc + '</span>' + st + '</div>' +
        '<button class="sk-btn ' + (open ? 'or' : 'gh') + '" data-t="' + t.id + '"' + (open ? '' : ' disabled aria-label="' + (r ? 'Rejouer' : 'Commencer') + '\u00a0: épreuve ' + t.name + ' verrouillée"') + '>' + (r ? 'Rejouer' : 'Commencer') + '</button></div>';
    }).join('');
    var m = modal('<div class="sk-head">' + maki('pense') + '<div><h2>Épreuves finales</h2><p>' + cfg.title + (F.platine ? ' · Bronze, Argent, Or\u00a0: 10 questions sans aide, 8 bonnes réponses pour la médaille. Platine\u00a0: un défi de raisonnement, après l’Or.' : ' · 10 questions sans aide, 8 bonnes réponses pour la médaille.') + ' Chaque médaille ouvre la suivante.' + '</p></div></div>' +
      '<div class="sk-body"><div class="sk-tis">' + cards + '</div>' +
      progBar() +
      '<details class="sk-prof"><summary>Professeur\u00a0: débloquer les épreuves</summary>' +
      '<form class="sk-prof-f"><input class="sk-in" style="width:9em" placeholder="code" aria-label="Code professeur" autocomplete="off"><button class="sk-btn gh" type="submit">Débloquer</button><span class="sk-prof-m"></span></form></details>' +
      '<div class="sk-row"><button class="sk-btn gh" data-x="1">Fermer</button></div></div>');
    m.el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-t]'); if (b && !b.disabled) { m.close(); setTimeout(function () { runFinal(b.dataset.t); }, 60); }
      if (e.target.closest('[data-x]')) m.close();
      if (e.target.closest('[data-code]')) { m.close(); setTimeout(function () { SigmaProg.openCode(function () { setTimeout(chooser, 60); }); }, 60); }
      if (e.target.closest('[data-dev]')) { m.close(); setTimeout(function () { SigmaProg.askDevice(true); }, 60); }
    });
    var pf = m.el.querySelector('.sk-prof-f');
    pf.onsubmit = function (e) {
      e.preventDefault(); var v = norm(pf.querySelector('input').value);
      if (v === 'sigmaprof') { try { sessionStorage.setItem(PROF_KEY, '1'); } catch (_) {} m.close(); setTimeout(chooser, 60); }
      else pf.querySelector('.sk-prof-m').textContent = 'Code incorrect.';
    };
  }
  function runFinal(tier) {
    var PTAG = { demo: ' · Démonstration à compléter', ordre: ' · Étapes à remettre dans l’ordre', faute: ' · Trouver l’étape fausse' };
    var T = tierOf(tier), Q = finalsOf()[tier](), i = 0, score = 0, res = [], PT = tier === 'platine';
    var m = modal('<div class="sk-head">' + medal(tier, true) + '<div><h2>Épreuve ' + T.name + '</h2><p>' + cfg.title + ' · ' + T.sub + ' · ' + Q.length + ' questions, sans aide.</p></div></div><div class="sk-body" id="sk-fin"></div>');
    var box = m.el.querySelector('#sk-fin');
    function prog() { return '<div class="sk-prog">' + Q.map(function (_, k) { return '<span class="' + (k < res.length ? (res[k] ? 'g' : 'r') : k === i ? 'c' : '') + '"></span>'; }).join('') + '</div>'; }
    function show() {
      var q = Q[i], h = prog() + '<span class="sk-tag">Question ' + (i + 1) + ' sur ' + Q.length + (PT && q.tag ? ' · ' + q.tag : PTAG[q.type] || (q.type === 'qcm' ? ' · QCM' : ' · Texte à trous')) + '</span>';
      if (PT && q.title) h += '<div class="sk-pt">' + q.title + '</div>';
      if (PT && q.consigne) h += '<p class="sk-cons">' + q.consigne + '</p>';
      if (q.type === 'qcm' && PT) {
        var ord2 = q.fixed ? q.choices.map(function (_, k) { return k; }) : shuffle(q.choices.map(function (_, k) { return k; }));
        h += '<div class="sk-pq"><div class="sk-q">' + q.prompt + '</div><div class="sk-chs pl' + (q.fixed ? ' row' : '') + '">' + ord2.map(function (k) { return '<button class="sk-ch" data-k="' + k + '">' + q.choices[k] + '</button>'; }).join('') + '</div></div>';
      } else if (q.type === 'qcm') {
        var order = shuffle(q.choices.map(function (_, k) { return k; }));
        h += '<div class="sk-q">' + q.prompt + '</div><div class="sk-chs">' + order.map(function (k) { return '<button class="sk-ch" data-k="' + k + '">' + q.choices[k] + '</button>'; }).join('') + '</div>';
      } else if (q.type === 'demo') {
        var d = q.prompt.replace(/\{(\d+)\}/g, function (m, n) { var b = q.blanks[+n], os = shuffle([b.ok].concat(b.bad));
          if (os.some(function (o) { return String(o).length > 22; }))      // réponses longues : boutons (le texte passe à la ligne)
            return '<span class="sk-bg" data-b="' + n + '" role="group" aria-label="Case ' + (+n + 1) + '">' + os.map(function (o) {
              return '<button type="button" class="sk-ch sk-bo" data-v="' + esc(o) + '" aria-pressed="false">' + esc(o) + '</button>'; }).join('') + '</span>';
          return '<select class="sk-sel" data-b="' + n + '" aria-label="Case ' + (+n + 1) + '"><option value="">…</option>' +
            os.map(function (o) { return '<option value="' + esc(o) + '">' + esc(o) + '</option>'; }).join('') + '</select>'; });
        h += '<form class="sk-pq" id="sk-tf"><div class="sk-demo">' + d + '</div><div class="sk-row"><button class="sk-btn or" type="submit">Valider</button></div></form>';
      } else if (q.type === 'ordre') {
        var o, idn = q.steps.map(function (_, k) { return k; });
        do { o = shuffle(idn.slice()); } while (q.steps.length > 1 && o.every(function (k, j) { return k === j; }));
        h += '<form class="sk-pq" id="sk-tf">' + (q.prompt ? '<div class="sk-q">' + q.prompt + '</div>' : '') + '<ol class="sk-ord">' + o.map(function (k) {
          return '<li class="sk-it" data-k="' + k + '"><span>' + q.steps[k] + '</span><span class="sk-mvs"><button type="button" class="sk-mv" data-mv="-1" aria-label="Monter cette étape">▲</button>' +
            '<button type="button" class="sk-mv" data-mv="1" aria-label="Descendre cette étape">▼</button></span></li>'; }).join('') + '</ol>' +
          '<div class="sk-row"><button class="sk-btn or" type="submit">Valider</button></div></form>';
      } else if (q.type === 'faute') {
        var rs = shuffle(q.reasons.map(function (_, k) { return k; }));
        h += '<form class="sk-pq" id="sk-tf">' + (q.prompt ? '<div class="sk-q">' + q.prompt + '</div>' : '') +
          '<p class="sk-sub">1. Quelle ligne est fausse\u00a0?</p><div class="sk-lines" role="group" aria-label="Lignes du calcul">' + q.lines.map(function (l, k) {
            return k === 0 ? '<div class="sk-l0"><span class="sk-num">Énoncé</span><span>' + l + '</span></div>'
              : '<button type="button" class="sk-ln" data-i="' + k + '" aria-pressed="false"><span class="sk-num">Ligne ' + k + '</span><span>' + l + '</span></button>'; }).join('') + '</div>' +
          '<p class="sk-sub">2. Pourquoi est-elle fausse\u00a0?</p><div class="sk-chs pl" role="group" aria-label="Raisons">' + rs.map(function (k) {
            return '<button type="button" class="sk-ch sk-rs" data-r="' + k + '" aria-pressed="false">' + q.reasons[k] + '</button>'; }).join('') + '</div>' +
          '<div class="sk-row"><button class="sk-btn or" type="submit">Valider</button></div></form>';
      } else {
        var t = q.prompt.replace(q.braces ? /\{\{|\}\}|\{(\d+)\}/g : /\{(\d+)\}/g, function (m, n) { if (n === undefined) return m.charAt(0); var b = q.blanks[+n]; return '<input class="sk-in" data-b="' + n + '" autocomplete="off" autocapitalize="off" spellcheck="false" style="width:' + ((b.size || 4) + 1.5) + 'em" aria-label="Trou ' + (+n + 1) + '">'; });
        h += '<form class="sk-q" id="sk-tf">' + t + '<div class="sk-row"><button class="sk-btn or" type="submit">Valider</button></div></form>';
      }
      h += '<div id="sk-fb"></div>';
      box.innerHTML = h; box.parentNode.scrollTop = 0;
      var f = box.querySelector(q.type === 'faute' ? '.sk-ln' : '.sk-ch,.sk-in,.sk-sel,.sk-mv'); if (f) f.focus();
      function bval(x) { if (x.tagName === 'SELECT') return x.value; var o = x.querySelector('[aria-pressed=true]'); return o ? o.getAttribute('data-v') : ''; }
      if (q.type === 'qcm') box.querySelectorAll('.sk-ch').forEach(function (b) { b.onclick = function () { answer(+b.dataset.k === q.answer, b); }; });
      else if (q.type === 'demo' || q.type === 'ordre' || q.type === 'faute') {
        var fm = box.querySelector('#sk-tf'), wait = function (t) { box.querySelector('#sk-fb').innerHTML = '<div class="sk-fb ko">' + t + '</div>'; };
        fm.addEventListener('click', function (e) {
          var b = e.target.closest('button'); if (!b || b.type === 'submit' || b.disabled) return;
          if (b.classList.contains('sk-mv')) {
            var li = b.closest('.sk-it'), dd = +b.dataset.mv, sib = dd < 0 ? li.previousElementSibling : li.nextElementSibling; if (!sib) return;
            if (dd < 0) li.parentNode.insertBefore(li, sib); else li.parentNode.insertBefore(sib, li);
            li.classList.remove('moved'); void li.offsetWidth; li.classList.add('moved'); b.focus(); return;
          }
          if (b.classList.contains('sk-ln') || b.classList.contains('sk-rs') || b.classList.contains('sk-bo')) {
            b.parentNode.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
            box.querySelector('#sk-fb').innerHTML = '';
          }
        });
        fm.onsubmit = function (e) {
          e.preventDefault();
          if (q.type === 'demo') {
            var ss = [].slice.call(box.querySelectorAll('.sk-sel,.sk-bg'));
            if (ss.some(function (x) { return !bval(x); })) return wait('Choisis une réponse dans chaque case avant de valider.');
            answer(ss.every(function (x) { return bval(x) === q.blanks[+x.dataset.b].ok; }));
          } else if (q.type === 'ordre') {
            answer([].slice.call(box.querySelectorAll('.sk-it')).every(function (li, j) { return +li.dataset.k === j; }));
          } else {
            var l = box.querySelector('.sk-ln[aria-pressed=true]'), r = box.querySelector('.sk-rs[aria-pressed=true]');
            if (!l) return wait('Choisis d’abord la ligne fausse.');
            if (!r) return wait('Choisis maintenant la raison de l’erreur.');
            answer(+l.dataset.i === q.wrong && r.dataset.r === '0');
          }
        };
      }
      else box.querySelector('#sk-tf').onsubmit = function (e) {
        e.preventDefault(); var ok = true, empty = false;
        box.querySelectorAll('.sk-in').forEach(function (inp) {
          if (!inp.value.trim()) empty = true;
          var b = q.blanks[+inp.dataset.b], good = b.answers.some(function (a) { return norm(a) === norm(inp.value); });
          inp.dataset.good = good ? '1' : '0'; if (!good) ok = false;
        });
        if (empty) { box.querySelector('#sk-fb').innerHTML = '<div class="sk-fb ko">Remplis tous les trous avant de valider.</div>'; return; }
        answer(ok);
      };
    }
    function answer(ok, btn) {
      var q = Q[i]; res.push(ok); if (ok) score++;
      var det = '';
      if (q.type === 'qcm') box.querySelectorAll('.sk-ch').forEach(function (b) { b.disabled = true; if (+b.dataset.k === q.answer) b.classList.add('ok'); else if (b === btn) b.classList.add('ko'); });
      else if (q.type === 'demo' || q.type === 'ordre' || q.type === 'faute') {
        var sb2 = box.querySelector('#sk-tf button[type=submit]'); if (sb2) sb2.parentNode.remove();
        if (q.type === 'demo') {
          box.querySelectorAll('.sk-sel').forEach(function (x) { var ok1 = x.value === q.blanks[+x.dataset.b].ok; x.classList.add(ok1 ? 'ok' : 'ko'); x.disabled = true;
            if (!ok1) x.insertAdjacentHTML('afterend', '<span class="sk-good">→\u00a0' + esc(q.blanks[+x.dataset.b].ok) + '</span>'); });
          box.querySelectorAll('.sk-bg').forEach(function (g) { var good = q.blanks[+g.dataset.b].ok;
            g.querySelectorAll('.sk-bo').forEach(function (o) { o.disabled = true; var v1 = o.getAttribute('data-v');
              if (v1 === good) o.classList.add('ok'); else if (o.getAttribute('aria-pressed') === 'true') o.classList.add('ko'); }); });
        }
        else if (q.type === 'ordre') {
          box.querySelectorAll('.sk-it').forEach(function (li, j) { li.classList.add(+li.dataset.k === j ? 'ok' : 'ko'); });
          box.querySelectorAll('.sk-mv').forEach(function (b) { b.disabled = true; });
          if (!ok) det = '<p><b>Le bon ordre\u00a0:</b></p><ol class="sk-sol">' + q.steps.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol>';
        } else {
          box.querySelectorAll('.sk-ln,.sk-rs').forEach(function (b) { b.disabled = true;
            var good = b.classList.contains('sk-ln') ? +b.dataset.i === q.wrong : b.dataset.r === '0';
            if (good) b.classList.add('ok'); else if (b.getAttribute('aria-pressed') === 'true') b.classList.add('ko'); });
          if (!ok) det = '<p>La ligne fausse est la ligne ' + q.wrong + '. ' + q.reasons[0] + '</p>';
        }
      }
      else {
        box.querySelectorAll('.sk-in').forEach(function (inp) { inp.disabled = true; inp.classList.add(inp.dataset.good === '1' ? 'ok' : 'ko'); });
        var sb = box.querySelector('#sk-tf button'); if (sb) sb.remove();
      }
      var sol = q.type === 'trous' && !ok ? '<br>Réponse attendue&nbsp;: ' + q.blanks.map(function (b) { return '<b style="display:inline">' + b.answers[0] + '</b>'; }).join(', ') + '.' : '';
      fanfare(ok ? 'ok' : 'none');
      box.querySelector('#sk-fb').innerHTML = '<div class="sk-fb ' + (ok ? 'ok' : 'ko') + '"><b>' + (ok ? 'Exact\u00a0!' : PT ? 'Pas tout à fait. Regardons ensemble pourquoi.' : 'Pas tout à fait.') + '</b>' + det + (q.explain || '') + sol + '</div>' +
        '<div class="sk-row"><button class="sk-btn" id="sk-nx">' + (i < Q.length - 1 ? 'Question suivante →' : 'Voir mon résultat') + '</button></div>';
      box.querySelector('.sk-prog').outerHTML = prog();
      if (E()) { var efb = box.querySelector('#sk-fb .sk-fb'); if (ok) E().ok({ into: efb, sound: false }); else E().ko({ into: efb, hint: 'correction' }); }
      var nx = box.querySelector('#sk-nx'); nx.focus(); nx.onclick = function () { i++; if (i < Q.length) show(); else end(); };
    }
    function end() {
      var tot = Q.length, need = Math.ceil(0.8 * tot), v = score >= need ? 'a' : score / tot >= 0.5 ? 'b' : 'c';
      var p = load(), g = gameRec(p, cfg.game), f = rec(g); g.title = cfg.title;
      var old = f[tier], first = v === 'a' && !(old && old.acquis);
      f[tier] = { best: old ? Math.max(old.best, score) : score, last: score, total: tot, acquis: !!(old && old.acquis) || v === 'a', date: new Date().toISOString().slice(0, 10) };
      if (f.argent) g.final = f.argent;                 // compatibilité avec l'ancien Passeport
      save(p);
      var celeb = first && window.SigmaProg;
      if (!celeb) fanfare(v === 'a' ? 'trophy' : 'level');
      var weak = {}; Q.forEach(function (q, k) { if (!res[k] && q.level) weak[q.level] = true; });
      var wl = Object.keys(weak).sort(function (a, b) { return a - b; });
      var advice = wl.length ? '<p style="margin:14px 0 4px"><b>À revoir&nbsp;:</b></p><ul class="sk-list">' + wl.map(function (l) {
        return '<li>Niveau ' + l + (cfg.levelNames && cfg.levelNames[l - 1] ? ' · ' + cfg.levelNames[l - 1] : '') + '</li>'; }).join('') + '</ul>' : '';
      var nx = v === 'a' ? nextTier(tier) : null;
      var head = v === 'a' ? (first ? 'Médaille ' + (tier === 'platine' ? 'de Platine' : tier === 'or' ? 'd’Or' : tier === 'argent' ? 'd’Argent' : 'de Bronze') + '\u00a0!' : 'Encore réussi\u00a0!') : v === 'b' ? 'Presque\u00a0!' : PT ? 'Un beau défi' : 'À retravailler';
      box.parentNode.querySelector('.sk-head').innerHTML = (v === 'a' ? medal(tier, true) : maki(v === 'b' ? 'joie' : 'pense')) +
        '<div><h2>' + head + '</h2><p>' + cfg.title + ' · Épreuve ' + T.name + '</p></div>';
      nameDialog(box.parentNode);
      box.innerHTML = '<div class="sk-res">' + score + '<small> / ' + tot + '</small></div>' +
        '<span class="sk-verdict ' + v + '">' + (v === 'a' ? (tier === 'bronze' ? 'Les bases sont en place' : tier === 'argent' ? 'Notion acquise' : PT ? 'Raisonnement solide' : 'Notion maîtrisée') : v === 'b' ? (PT ? 'Raisonnement en construction' : 'En cours d’acquisition') : PT ? 'Le raisonnement se travaille' : 'Pas encore acquis') + '</span>' +
        (v === 'a' ? '<div class="sk-trophy">' + maki('bravo') + '<span>' + (first ? 'Médaille ajoutée à ton passeport des jeux de π Pi\u00a0!' : 'Ta médaille est déjà dans ton Passeport.') + (nx ? (nx === 'platine' ? ' Envie d’un défi\u00a0? L’épreuve Platine t’attend.' : ' L’épreuve ' + tierOf(nx).name + ' est débloquée.') : '') + '</span></div>'
          : '<p style="margin:12px 0 0">Il faut ' + need + ' bonnes réponses sur ' + tot + ' pour la médaille. ' + (PT ? 'Relis les corrections\u00a0: les questions changent à chaque essai.' : 'Les questions changent à chaque essai.') + '</p>') +
        advice +
        '<div class="sk-row">' + (nx ? '<button class="sk-btn or" id="sk-next">Tenter l’épreuve ' + tierOf(nx).name + ' →</button>' : '') +
        '<button class="sk-btn ' + (nx ? 'gh' : 'or') + '" id="sk-again">Recommencer cette épreuve</button><button class="sk-btn gh" id="sk-close">Fermer</button>' +
        '<a class="sk-btn gh" href="/jeux/#passeport" style="display:inline-flex;align-items:center;text-decoration:none">Mon Passeport</a></div>';
      if (nx) box.querySelector('#sk-next').onclick = function () { m.close(); setTimeout(function () { runFinal(nx); }, 60); };
      box.querySelector('#sk-again').onclick = function () { m.close(); setTimeout(function () { runFinal(tier); }, 60); };
      box.querySelector('#sk-close').onclick = function () { m.close(); };
      if (E()) E().bilan({ key: 'arcade/' + cfg.game + '/' + tier, score: score, total: tot, after: box.querySelector('.sk-verdict'), sound: false, noHead: true });
      var fb = box.querySelector('#sk-next') || box.querySelector('#sk-again'); if (fb) try { fb.focus(); } catch (e) {}
      if (celeb) SigmaProg.celebrate(tier, { title: cfg.title, sub: nx ? (nx === 'platine' ? 'L’épreuve Platine est ouverte.' : 'L’épreuve ' + tierOf(nx).name + ' est ouverte.') : 'Toutes les médailles de ce jeu sont à toi.' });
    }
    show();
  }

  /* ---------------- bouton « Épreuves » (dans la barre commune, lot D6) ---------------- */
  function mountFinalButton() {
    if (document.querySelector('.sk-final-btn')) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'sk-final-btn sk-launch';
    b.innerHTML = medal('or', true) + '<span class="l">Épreuves finales</span><span class="s">Épreuves</span>'; b.title = 'Épreuves finales\u00a0: Bronze, Argent, Or' + (finalsOf().platine ? ', Platine' : '');
    b.onclick = function () { openFinal(); };
    var hdr = document.querySelector('header'), slot = barSlot('epreuves');
    if (slot) { b.classList.remove('sk-launch'); slot.appendChild(b); }
    else if (hdr) { b.classList.remove('sk-launch'); b.style.margin = '8px 0 0'; hdr.appendChild(b); }
    else document.body.appendChild(b);
    refreshButton();
    if (window.SigmaProg && !document.querySelector('.sk-lyc')) {           // mode lycée : « Changer d'élève » toujours visible, sous la présentation du jeu
      var w = document.createElement('div'); w.className = 'sk-lyc';
      if (hdr) { w.style.display = 'block'; w.style.position = 'static'; w.style.margin = '10px 0 0'; hdr.appendChild(w); } else document.body.appendChild(w);
      var bd = SigmaProg.mountBadge(w); w.hidden = bd.hidden;
      new MutationObserver(function () { w.hidden = bd.hidden; }).observe(bd, { attributes: true, attributeFilter: ['hidden'] });
    }
  }

  function refreshButton() {
    var b = document.querySelector('.sk-final-btn'); if (!b || !cfg) return;
    var t = 'Épreuves finales\u00a0: Bronze, Argent, Or' + (finalsOf().platine ? ', Platine' : ''), gt = gate();
    if (!gt.ok && !prof() && window.SigmaProg) t += ' · ' + gateText(gt);
    b.title = t;
  }
  function direct() {                                 // accès direct : ?epreuve=bronze|argent|or|platine
    var t = ''; try { t = (new URLSearchParams(location.search).get('epreuve') || '').toLowerCase().trim(); } catch (e) {}
    if (!t) return; var go = function () { setTimeout(function () { if (finalsOf()[t] && !document.querySelector('.sk-ov')) openFinal(t); }, 80); };
    if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
  }
  function init(c) {
    if (PN && PN.cle) c.game = PN.cle;   // médailles de la classe : « jeu@5e »
    if (PN) { if (c.finals) c.finals = piFinals(c.finals); else if (c.buildFinal) { c.finals = piFinals({ argent: c.buildFinal }); delete c.buildFinal; } }
    cfg = c; var p = load(), g = gameRec(p, c.game); g.title = c.title; rec(g); save(p);
    if (c.finals && c.finals.platine && !extraMeta.platine) extraMeta.platine = c.platineMeta || {};
    direct();
    if (Object.keys(finalsOf()).length) { if (document.body) mountFinalButton(); else document.addEventListener('DOMContentLoaded', mountFinalButton); }
    if (c.encourage !== false && ENC_SKIP.indexOf(c.game) < 0) enc(function (Enc) {
      function go() { Enc.watch(c.encourageWatch || {}); }
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
    });
  }

  /* ---------------- barre commune et thème (lot D6, 05/12) ----------------
     Barre identique dans tous les jeux : « ← Sigma Arcade » (même adresse que l'ancien lien de l'en-tête),
     « Épreuves », « Musique » (sigma-music.js), thème clair ou sombre. Sa place est réservée par
     sigma-theme.css (html.sg-barre) : elle s'insère sans rien décaler.
     Thème : clé « sigma-theme » du site (choix de l'élève), sinon réglage clair ou sombre de l'appareil ;
     le <head> du jeu l'applique avant le premier affichage, la barre le change et suit l'appareil. */
  function ico(d, c) { return '<svg class="s-ico' + (c ? ' ' + c : '') + '" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + d + '</svg>'; }
  var I_RETOUR = '<path d="M20 12H4M10 6l-6 6 6 6"/>';
  var I_LUNE = '<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>';
  var I_SOLEIL = '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>';
  var root = document.documentElement, barEl = null;
  function isLight() { return root.getAttribute('data-theme') === 'light'; }
  function storedTheme() { try { var t = localStorage.getItem('pi-theme'); return t === 'light' || t === 'dark' ? t : null; } catch (e) { return null; } }
  var sysLight = window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null;
  function wantedTheme() { return storedTheme() || (sysLight && sysLight.matches ? 'light' : 'dark'); }
  function applyTheme(t) { if (t === 'light') root.setAttribute('data-theme', 'light'); else root.removeAttribute('data-theme'); syncTheme(); }
  function syncTheme() {
    var L = isLight(), tb = barEl && barEl.querySelector('.sg-bar-theme');
    if (tb) { tb.setAttribute('aria-pressed', L ? 'true' : 'false'); tb.setAttribute('aria-label', L ? 'Passer en thème sombre' : 'Passer en thème clair'); tb.title = L ? 'Thème sombre' : 'Thème clair'; }
    var mt = document.querySelector('meta[name="theme-color"]'); if (mt) mt.content = L ? '#ffffff' : '#060d1a';
    contrast();
  }
  if (!root.classList.contains('sg-barre')) { root.classList.add('sg-barre'); if (wantedTheme() === 'light') root.setAttribute('data-theme', 'light'); }   // page sans le script de tête : même résultat, un peu plus tard
  if (sysLight) { var onSys = function () { if (!storedTheme()) applyTheme(sysLight.matches ? 'light' : 'dark'); }; if (sysLight.addEventListener) sysLight.addEventListener('change', onSys); else if (sysLight.addListener) sysLight.addListener(onSys); }
  window.addEventListener('storage', function (e) { if (e.key === 'pi-theme') applyTheme(wantedTheme()); });   // thème changé dans un autre onglet du site
  function bar() {
    if (barEl) return barEl;
    if (!document.body) return null;
    var back = document.querySelector('header a.back'), href = back && back.getAttribute('href') || '/jeux/';
    var n = document.createElement('nav'); n.className = 'sg-bar'; n.setAttribute('aria-label', 'Barre du jeu');
    n.innerHTML = '<div class="sg-bar-in"><a class="sg-bar-retour" href="' + esc(href) + '">' + ico(I_RETOUR) + '<span>Les jeux de π Pi</span></a>' +
      '<div class="sg-bar-outils"><span class="sg-bar-epreuves"></span><span class="sg-bar-son"></span>' +
      '<button type="button" class="sg-bar-b sg-bar-theme">' + ico(I_SOLEIL, 'i-soleil') + ico(I_LUNE, 'i-lune') + '</button></div></div>';
    document.body.insertBefore(n, document.body.firstChild);
    barEl = n;
    n.querySelector('.sg-bar-theme').addEventListener('click', function () {
      var t = isLight() ? 'dark' : 'light'; try { localStorage.setItem('pi-theme', t); } catch (e) {} applyTheme(t);
    });
    adoptMusic(); syncTheme();
    return n;
  }
  function barSlot(name) { var b = bar(); return b ? b.querySelector('.sg-bar-' + name) : null; }
  function adoptMusic() {                             // le bouton « Musique » (sigma-music.js) rejoint la barre
    var m = document.querySelector('.smus'), slot = barEl && barEl.querySelector('.sg-bar-son');
    if (m && slot && m.parentNode !== slot) { slot.appendChild(m); m.setAttribute('role', 'group'); }
  }

  /* Garde de contraste, thème clair seulement : dans l'en-tête et les fenêtres, un texte que le jeu a coloré
     pour la nuit (bleu pâle, or vif…) est foncé dans sa propre teinte jusqu'à 7:1 sur son fond clair.
     La couleur d'origine est rendue en thème sombre. */
  function rgbOf(c) { var m = /rgba?\(([^)]*)\)/.exec(c || ''); if (!m) return null; var a = m[1].split(/[\s,\/]+/).filter(Boolean).map(parseFloat); return [a[0], a[1], a[2], a.length > 3 ? a[3] : 1]; }
  function lum(c) { var v = [c[0], c[1], c[2]].map(function (x) { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }
  function ratio(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
  function backOf(el, stop) {
    var layers = [];
    for (var e = el; e && e.nodeType === 1; e = e.parentElement) {
      var b = rgbOf(getComputedStyle(e).backgroundColor); if (b && b[3] > 0) { layers.push(b); if (b[3] >= 1) break; }
      if (e === stop) break;
    }
    var c = [245, 247, 252];                          // fond clair du site (--s-fond), le plus sombre des fonds clairs
    for (var i = layers.length - 1; i >= 0; i--) { var l = layers[i]; c = [l[0] * l[3] + c[0] * (1 - l[3]), l[1] * l[3] + c[1] * (1 - l[3]), l[2] * l[3] + c[2] * (1 - l[3])]; }
    return c;
  }
  function darker(fg, bg) {                           // même teinte, plus foncée, jusqu'à 7:1
    var r = fg[0] / 255, g = fg[1] / 255, b = fg[2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), h = 0, s = 0, l = (mx + mn) / 2, d = mx - mn;
    if (d) { s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; }
    function hsl(L) { if (!s) return [L * 255, L * 255, L * 255]; var q = L < .5 ? L * (1 + s) : L + s - L * s, p = 2 * L - q;
      function t(x) { x = x < 0 ? x + 1 : x > 1 ? x - 1 : x; return x < 1 / 6 ? p + (q - p) * 6 * x : x < .5 ? q : x < 2 / 3 ? p + (q - p) * (2 / 3 - x) * 6 : p; }
      return [t(h + 1 / 3) * 255, t(h) * 255, t(h - 1 / 3) * 255]; }
    var c = fg; while (l > 0 && ratio(c, bg) < 7) { l = Math.max(0, l - .02); c = hsl(l); }
    return 'rgb(' + c.map(Math.round).join(',') + ')';
  }
  function ownText(el) { for (var n = el.firstChild; n; n = n.nextSibling) if (n.nodeType === 3 && /\S/.test(n.nodeValue)) return true; return false; }
  function contrast() {
    var marked = document.querySelectorAll('[data-sg-c]');
    for (var i = 0; i < marked.length; i++) {        // retour à la couleur d'origine, puis nouveau calcul si besoin
      var e = marked[i], o = e.getAttribute('data-sg-c'); e.removeAttribute('data-sg-c');
      if (o) e.style.setProperty('color', o.slice(1), o.charAt(0) === '!' ? 'important' : ''); else e.style.removeProperty('color');
    }
    if (!isLight()) return;
    var zones = document.querySelectorAll('body>header,.sk-card,.sp-card');
    for (var z = 0; z < zones.length; z++) {
      var els = [zones[z]].concat([].slice.call(zones[z].querySelectorAll('*')));
      for (var k = 0; k < els.length; k++) {
        var el = els[k]; if (el.closest('svg') || !ownText(el) || !el.getClientRects().length) continue;
        var cs = getComputedStyle(el), fg = rgbOf(cs.color); if (!fg || fg[3] < .5) continue;   // texte en dégradé (titre) : déjà réglé par la feuille
        var bg = backOf(el, zones[z]); if (lum(bg) < .4 || ratio(fg, bg) >= 7) continue;   // fond sombre propre au jeu, ou texte déjà au niveau AAA
        var prev = el.style.getPropertyValue('color');
        el.setAttribute('data-sg-c', prev ? (el.style.getPropertyPriority('color') ? '!' : '-') + prev : '');
        el.style.setProperty('color', darker(fg, bg), 'important');
      }
    }
  }

  /* ---------------- accessibilité commune (C3, 05/12) ----------------
     - le bouton « Musique » : son rôle et son nom sont posés par sigma-music.js (D6) ; le kit le range dans la barre ;
     - une figure SVG déclarée role="img" qui contient des éléments à toucher ou à focaliser devient
       role="group" (un « img » ne peut pas contenir d'éléments interactifs) ; son nom est conservé ;
     - un aria-label posé sur un élément sans rôle (span, div…, où il est interdit et ignoré) reçoit un rôle :
       « img » s'il ne contient que des symboles (étoiles ★, pastilles de progression), « group » sinon. */
  var A11Y_FOC = 'a[href],button,input,select,textarea,[tabindex]:not([tabindex="-1"])';
  var A11Y_GEN = ['div', 'span', 'p', 'b', 'i', 'u', 's', 'small', 'strong', 'em', 'code', 'sub', 'sup', 'mark'].map(function (t) { return t + '[aria-label]:not([role])'; }).join(',') + ',[data-sk-role]';
  function a11y() {
    adoptMusic();                                     // rôle et nom du bouton « Musique » : sigma-music.js (D6)
    var ims = document.querySelectorAll('svg[role="img"]');
    for (var i = 0; i < ims.length; i++) if (ims[i].querySelector(A11Y_FOC)) ims[i].setAttribute('role', 'group');
    var gen = document.querySelectorAll(A11Y_GEN);
    for (var j = 0; j < gen.length; j++) {
      var e = gen[j], sym = !/[0-9A-Za-zÀ-ÿ]/.test(e.textContent || '') && !e.querySelector(A11Y_FOC), r = sym ? 'img' : 'group';
      if (e.getAttribute('role') !== r) { e.setAttribute('role', r); e.setAttribute('data-sk-role', r); }   // réévalué si le contenu change
    }
    var sc = document.querySelectorAll('.sk-card *');   // fenêtres : un contenu qui défile (tableau large au téléphone) s'atteint au clavier (D6)
    for (var q = 0; q < sc.length; q++) {
      var x = sc[q]; if (x.hasAttribute('tabindex') || x.scrollWidth <= x.clientWidth + 1 || x.querySelector(A11Y_FOC)) continue;
      var ox = getComputedStyle(x).overflowX; if (ox !== 'auto' && ox !== 'scroll') continue;
      x.setAttribute('tabindex', '0'); if (!x.getAttribute('role')) { x.setAttribute('role', 'region'); x.setAttribute('aria-label', 'Contenu à faire défiler'); }
    }
  }
  (function () {
    var due = false;
    function soon() { if (due) return; due = true; setTimeout(function () { due = false; a11y(); if (isLight()) contrast(); }, 0); }
    function start() { bar(); a11y(); if (window.MutationObserver) new MutationObserver(soon).observe(document.body, { childList: true, subtree: true }); }
    if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  })();

  window.SigmaKit = { init: init, levelComplete: piLC, openFinal: openFinal, addFinal: addFinal, _finals: function () { return finalsOf(); }, _meta: function () { return extraMeta; }, medal: medal, tiers: TIERS, fanfare: fanfare, maki: maki,
    stars: stars, trophy: trophy, passport: piPass, starsFor: starsFor, _norm: norm, _cfg: function () { return cfg; },
    encourage: function (ok, o) { var X = E(); if (!X) return ''; return ok ? X.ok(o || {}) : X.ko(o || {}); } };
})();
