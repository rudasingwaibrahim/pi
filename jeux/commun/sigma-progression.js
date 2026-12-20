/* Copie générée par pi-jeux-sync.py depuis sigma-arcade/sigma-progression.js (ne pas modifier ici). */
/* =====================================================================
   SIGMA ARCADE — progression commune (à inclure dans le <head> de chaque jeu
   et de la page Sigma Arcade, AVANT tout autre script) :
     <script src="/sigma-arcade/sigma-progression.js"></script>
   ---------------------------------------------------------------------
   1. Réglages centraux (CONFIG ci-dessous) : un seul endroit pour couper la
      fanfare des médailles, la grande médaille plein écran, changer le seuil
      de réussite des niveaux, etc. Aucun jeu n'est à modifier.
   2. Appareil : au premier lancement (une fois par navigateur), l'élève choisit
      « Mon téléphone » (progression conservée, localStorage) ou « Ordinateur du
      lycée » (progression en sessionStorage, effacée à la fermeture du navigateur,
      bouton « Changer d'élève »). Choix modifiable ensuite.
      En mode lycée, les clés de PROGRESSION (liste PROG ci-dessous) lues ou écrites
      dans localStorage par le kit, les jeux ou le module d'encouragements sont
      redirigées vers sessionStorage ; les réglages (son, musique) restent locaux.
   3. Passeport : clé « sigma-passeport-v1 » (format inchangé, compatible) ;
      chaque niveau garde désormais aussi son meilleur taux de réussite (pct).
   4. Code de progression : code court lisible (alphabet sans 0, O, 1, I), avec
      somme de contrôle, qui résume les médailles de chaque jeu. Aucun nom, aucun
      identifiant, aucun serveur. Saisi sur un autre appareil, il restaure les
      médailles (jamais plus que ce qu'il encode).
   5. Grande médaille plein écran + fanfare originale synthétisée (WebAudio).

   API (window.SigmaProg) :
     mode()                      'perso' | 'lycee' | null (pas encore choisi)
     setMode(m)                  change de mode (lycée → téléphone : la progression de la session est conservée)
     resetStudent()              « Changer d'élève » : efface la progression de la session et recharge la page
     askDevice(force)            fenêtre « Mon téléphone / Ordinateur du collège »
     load(), save(p)             Passeport
     medals(rec)                 {bronze, argent, or, platine} (booléens) d'un jeu du Passeport
     levelOK(rec, n)             le niveau n compte-t-il pour l'ouverture de l'épreuve finale ?
     encode(p), decode(code), restore(code)   code de progression
     openCode()                  fenêtre « Mon code de progression »
     celebrate(tier, {title, sub}) grande médaille plein écran (tier : bronze|argent|or|platine)
     fanfare(tier)               fanfare de médaille seule
     mountBadge(parent)          bandeau « Ordinateur du collège · Changer d'élève » (mode lycée seulement)
   ===================================================================== */
(function () {
  'use strict';
  if (window.SigmaProg) return;

  /* Affichage adapté du site (accessibilité, 20/12/2026) : « Arrêter les animations », choisi dans le panneau
     du site (localStorage « sigma-affichage », clé m), vaut aussi dans les jeux. Ce fichier étant chargé avant
     les scripts du jeu, la requête « prefers-reduced-motion » leur répond « reduce » (comme un réglage du système),
     et les animations CSS vont directement à leur état final. Rien d'autre n'est modifié dans les jeux. */
  (function () {
    var a = null, ck = null; try { var mk = document.cookie.match(/(?:^|;\s*)sigma-affichage=([^;]*)/); if (mk) { ck = decodeURIComponent(mk[1]); a = JSON.parse(ck); } } catch (e) { ck = null; }   // π Pi : cookie partagé avec Sigma d'abord
    if (ck === null) try { a = JSON.parse(window.localStorage.getItem('sigma-affichage') || 'null'); } catch (e) {}
    if (!a || !a.m) return;
    var de = document.documentElement, mm = window.matchMedia;
    de.setAttribute('data-a-m', '');
    if (mm && !mm.sigmaCalme) {
      var f = function (q) {
        if (/prefers-reduced-motion/.test(q)) { var r = !/no-preference/.test(q); return { matches: r, media: q, onchange: null, addListener: function () {}, removeListener: function () {}, addEventListener: function () {}, removeEventListener: function () {}, dispatchEvent: function () { return false; } }; }
        return mm.call(window, q);
      };
      f.sigmaCalme = true; window.matchMedia = f;
    }
    var st = document.createElement('style');
    st.textContent = 'html[data-a-m] *,html[data-a-m] *::before,html[data-a-m] *::after{animation-duration:.001ms!important;animation-delay:0s!important;animation-iteration-count:1!important;transition-duration:.001ms!important;transition-delay:0s!important;scroll-behavior:auto!important}';
    (document.head || de).appendChild(st);
  })();

  /* ------------------------------------------------------------------
     RÉGLAGES CENTRAUX — modifier ici, jamais dans les jeux.
     (Un test peut aussi définir window.SIGMA_ARCADE_CONFIG avant ce script.)
     ------------------------------------------------------------------ */
  var CONFIG = {
    fanfareMedaille: true,     // fanfare originale à chaque médaille (confirmé par le professeur ; le bouton son des jeux la coupe aussi)
    grandeMedaille: true,      // grande médaille plein écran à chaque médaille validée
    dureeMedaille: 2800,       // durée d'affichage de la grande médaille (ms)
    seuilNiveau: 0.7,          // réussite minimale sur CHAQUE niveau pour ouvrir l'épreuve finale (70 %)
    choixAppareil: true,       // proposer « Mon téléphone / Ordinateur du collège » au premier lancement
    bouquetsParChapitres: true // passeport par niveau : un jeu proposé dans un chapitre d'une classe compte aussi pour ce niveau
  };
  var ov0 = window.SIGMA_ARCADE_CONFIG || {};
  for (var k0 in ov0) if (Object.prototype.hasOwnProperty.call(ov0, k0)) CONFIG[k0] = ov0[k0];

  /* ---------------- stockage selon l'appareil ---------------- */
  var MODE_KEY = 'sigma-appareil';                       // 'perso' | 'lycee' (toujours dans localStorage)
  var PROG = /^(sigma-passeport-v1|sigma-encouragements-v1|sigma-celebrees|gt-best-|asl-best-|asc-best-|de-prog-)/;
  var LS = null, SS = null;
  try { LS = window.localStorage; } catch (e) {}
  try { SS = window.sessionStorage; } catch (e) {}
  var SP = window.Storage && Storage.prototype, oGet = SP && SP.getItem, oSet = SP && SP.setItem, oRem = SP && SP.removeItem;
  function rawGet(st, k) { try { return st ? oGet.call(st, k) : null; } catch (e) { return null; } }
  function rawSet(st, k, v) { try { if (st) oSet.call(st, k, v); } catch (e) {} }
  function rawRem(st, k) { try { if (st) oRem.call(st, k); } catch (e) {} }
  function mode() { var m = rawGet(LS, MODE_KEY); return m === 'perso' || m === 'lycee' ? m : null; }
  function target(st, k) { return st === LS && SS && mode() !== 'perso' && PROG.test(String(k)) ? SS : st; }   // tant que l'appareil n'est pas choisi : session (prudence sur un poste partagé)
  if (SP && LS) {
    SP.getItem = function (k) { return oGet.call(target(this, k), k); };
    SP.setItem = function (k, v) { return oSet.call(target(this, k), k, v); };
    SP.removeItem = function (k) { return oRem.call(target(this, k), k); };
  }
  function store() { return mode() !== 'perso' && SS ? SS : LS; }
  function progKeys(st) { var a = []; try { for (var i = 0; i < st.length; i++) { var k = st.key(i); if (PROG.test(k)) a.push(k); } } catch (e) {} return a; }

  /* ---------------- Passeport ---------------- */
  var KEY = 'sigma-passeport-v1';
  function load() { try { var p = JSON.parse(rawGet(store(), KEY)); return p && p.games ? p : { games: {} }; } catch (e) { return { games: {} }; } }
  function save(p) { rawSet(store(), KEY, JSON.stringify(p)); noterJour(); }
  /* Carnet de voyage (sigma-arcade/carnet.js) : jour d'activité noté dans « sigma-memoire-voyage » (données d'élève :
     même stockage que le passeport, effacé par « Changer d'élève »). Jours comptés depuis le 1er janvier 2026, comme
     les révisions. Aucun autre contenu ; liste limitée aux 400 derniers jours actifs. */
  var JOURNAL = 'sigma-memoire-voyage';
  function noterJour() {
    try {
      var t = Date.now(), j = Math.floor((t - new Date(t).getTimezoneOffset() * 60000) / 864e5) - Date.UTC(2026, 0, 1) / 864e5;
      var st = store(), o = null; try { o = JSON.parse(rawGet(st, JOURNAL)); } catch (e) {}
      if (!o || typeof o !== 'object') o = { v: 1 };
      var a = Array.isArray(o.j) ? o.j : (o.j = []);
      if (a.indexOf(j) >= 0) return;
      a.push(j); a.sort(function (x, y) { return x - y; }); if (a.length > 400) a.splice(0, a.length - 400);
      rawSet(st, JOURNAL, JSON.stringify(o));
    } catch (e) {}
  }
  var TIER_IDS = ['bronze', 'argent', 'or', 'platine'];
  function finalsOf(r) { return (r && (r.finals || (r.final ? { argent: r.final } : null))) || {}; }
  function medals(r) { var F = finalsOf(r), o = {}; TIER_IDS.forEach(function (t) { o[t] = !!(F[t] && F[t].acquis); }); return o; }
  function levelOK(r, n) {
    if (!r) return false;
    var pc = r.pct && r.pct[n], st = r.levels && r.levels[n];
    return (typeof pc === 'number' && pc >= CONFIG.seuilNiveau - 1e-9) || (st || 0) >= 2;   // 2 étoiles = au moins 80 % (anciens enregistrements)
  }
  function mergeP(a, b) {                                // fusion sans perte (maximum de chaque élément)
    Object.keys(b.games || {}).forEach(function (g) {
      var x = b.games[g], y = a.games[g] = a.games[g] || { levels: {}, final: null, title: x.title || '' };
      y.title = y.title || x.title || '';
      Object.keys(x.levels || {}).forEach(function (l) { y.levels[l] = Math.max(y.levels[l] || 0, x.levels[l]); });
      if (x.pct) { y.pct = y.pct || {}; Object.keys(x.pct).forEach(function (l) { y.pct[l] = Math.max(y.pct[l] || 0, x.pct[l]); }); }
      var fx = finalsOf(x); if (!y.finals) y.finals = finalsOf(y);
      Object.keys(fx).forEach(function (t) { var u = y.finals[t], v = fx[t];
        if (!u) y.finals[t] = v; else y.finals[t] = { best: Math.max(u.best || 0, v.best || 0), last: u.last, total: u.total || v.total, acquis: !!(u.acquis || v.acquis), date: u.date || v.date }; });
      if (y.finals.argent) y.final = y.finals.argent;
    });
    return a;
  }

  /* ---------------- appareil : choix, bascule, changement d'élève ---------------- */
  function setMode(m) {
    var was = mode(); if (m !== 'perso' && m !== 'lycee') return;
    if (was !== 'perso' && m === 'perso' && SS && LS) {  // la progression de la session rejoint l'appareil
      var sp = null; try { sp = JSON.parse(rawGet(SS, KEY)); } catch (e) {}
      if (sp && sp.games) { var lp = null; try { lp = JSON.parse(rawGet(LS, KEY)); } catch (e) {} rawSet(LS, KEY, JSON.stringify(mergeP(lp && lp.games ? lp : { games: {} }, sp))); }
      progKeys(SS).forEach(function (k) { if (k !== KEY) { var v = rawGet(SS, k); if (rawGet(LS, k) === null || (+v > +rawGet(LS, k))) rawSet(LS, k, v); } rawRem(SS, k); });
    }
    rawSet(LS, MODE_KEY, m);
    var M = window.SigmaMemoire; if (M && M.appareil && M.appareil.ranger) { if (m === 'lycee' && M.rediriger) M.rediriger(); M.appareil.ranger(); }   // chapitres, quiz et travaux suivent le même choix
  }
  function resetStudent() {
    var M = window.SigmaMemoire; if (M && M.appareil && M.appareil.mode() === 'lycee') { M.appareil.changerEleve(); return; }   // efface aussi chapitres, quiz et travaux de l'élève
    if (SS) { progKeys(SS).forEach(function (k) { rawRem(SS, k); }); rawRem(SS, 'sigma-prof'); rawSet(SS, 'sigma-nouvel-eleve', '1'); }
    try { location.reload(); } catch (e) {}
  }

  /* ---------------- styles ---------------- */
  var CSS = [
    '.sp-ov{position:fixed;inset:0;z-index:25000;background:rgba(3,7,16,.78);display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto}',
    '.sp-card{background:linear-gradient(160deg,#10213d,#0a1628 70%);border:1px solid rgba(120,160,255,.32);color:#f0f4ff;border-radius:22px;width:min(560px,100%);max-height:calc(100dvh - 32px);overflow:auto;',
    'padding:22px 22px 20px;box-sizing:border-box;font:17px/1.5 var(--sg-font,Outfit,system-ui,sans-serif);box-shadow:0 30px 80px -30px rgba(0,0,0,.6)}',
    '.sp-card h2{margin:0 0 6px;font-size:clamp(22px,4vw,28px);line-height:1.15}.sp-card p{margin:6px 0;color:rgba(200,215,255,.82)}',
    '.sp-chs{display:grid;gap:12px;margin:14px 0 4px}',
    '.sp-ch{display:grid;grid-template-columns:44px minmax(0,1fr);gap:12px;align-items:center;width:100%;min-height:64px;padding:12px 14px;border-radius:16px;border:1.5px solid rgba(120,160,255,.32);',
    'background:#0c1a30;color:#f0f4ff;text-align:left;font:600 18px/1.3 var(--sg-font,Outfit,system-ui,sans-serif);cursor:pointer;box-sizing:border-box}',
    '.sp-ch small{display:block;font-weight:400;font-size:15px;color:rgba(200,215,255,.78);margin-top:2px}.sp-ch svg{width:40px;height:40px}',
    '.sp-ch:hover,.sp-ch[aria-pressed=true]{border-color:#6c8eff;background:rgba(108,142,255,.12)}',
    '.sp-btn{min-height:48px;min-width:44px;padding:0 18px;border-radius:12px;border:0;background:#6c8eff;color:#071022;font:600 16px var(--sg-font,Outfit,system-ui,sans-serif);cursor:pointer;box-sizing:border-box}',
    '.sp-btn.gh{background:transparent;color:#f0f4ff;border:1.5px solid rgba(120,160,255,.32)}',
    '.sp-ch:focus-visible,.sp-btn:focus-visible,.sp-in:focus-visible,.sp-badge button:focus-visible,.sp-cel button:focus-visible{outline:3px solid #6c8eff;outline-offset:2px}',
    '.sp-row{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}',
    '.sp-code{display:block;margin:8px 0;padding:12px 14px;border-radius:14px;background:#0c1a30;border:1.5px dashed rgba(232,199,102,.6);font:800 clamp(20px,5vw,28px)/1.35 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.06em;color:#ffe9a8;word-break:break-all;user-select:all}',
    '.sp-in{width:100%;min-height:48px;padding:0 12px;box-sizing:border-box;border-radius:12px;border:1.5px solid rgba(120,160,255,.32);border-bottom:3px solid #6c8eff;background:#0c1a30;color:#f0f4ff;',
    'font:700 20px ui-monospace,Menlo,Consolas,monospace;letter-spacing:.06em;text-transform:uppercase}',
    '.sp-msg{min-height:1.5em;margin:8px 0 0;font-weight:600}.sp-msg.ok{color:#5fd27c}.sp-msg.ko{color:#ffb3a6}',
    '.sp-sep{border:0;border-top:1px solid rgba(120,160,255,.2);margin:18px 0 10px}',
    '.sp-badge{display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap;font:600 14px var(--sg-font,Outfit,system-ui,sans-serif);color:#f0f4ff}',
    '.sp-badge .sp-lab{padding:4px 10px;border-radius:999px;background:rgba(232,199,102,.14);border:1px solid rgba(232,199,102,.45)}',
    '.sp-badge button{min-height:44px;padding:0 14px;border-radius:999px;border:1.5px solid #e8c766;background:rgba(232,199,102,.16);color:#fff3cf;font:700 15px var(--sg-font,Outfit,system-ui,sans-serif);cursor:pointer}',
    '@media (max-width:520px){.sp-badge .sp-lab{display:none}}',
    '.sp-toast{position:fixed;left:50%;bottom:max(16px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:26000;max-width:calc(100vw - 32px);box-sizing:border-box;padding:12px 18px;border-radius:14px;',
    'background:#10213d;border:1px solid rgba(95,210,124,.6);color:#f0f4ff;font:600 16px/1.4 var(--sg-font,Outfit,system-ui,sans-serif);box-shadow:0 14px 40px -16px rgba(0,0,0,.7)}',
    '.sp-sr{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap}',
    /* grande médaille */
    '.sp-cel{position:fixed;inset:0;z-index:30000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:24px;box-sizing:border-box;overflow:hidden;cursor:pointer;',
    'background:radial-gradient(circle at 50% 40%,var(--c1) 0,rgba(6,13,26,0) 60%),rgba(6,13,26,.96);color:#fff;text-align:center;font-family:var(--sg-font,Outfit,system-ui,sans-serif);animation:spin .25s ease-out}',
    '.sp-cel .sp-big{width:min(58vw,46vh,280px);height:auto;filter:drop-shadow(0 18px 40px rgba(0,0,0,.55));animation:sppop .7s cubic-bezier(.2,1.5,.35,1) both}',
    '.sp-cel h2{margin:4px 0 0;font-size:clamp(30px,8vw,56px);line-height:1.05;font-weight:800;text-shadow:0 4px 24px rgba(0,0,0,.5);animation:spup .5s .2s ease-out both}',
    '.sp-cel p{margin:0;max-width:34ch;font-size:clamp(17px,3.6vw,22px);opacity:.92;animation:spup .5s .3s ease-out both}',
    '.sp-cel button{margin-top:10px;min-height:48px;padding:0 22px;border-radius:12px;border:1.5px solid rgba(255,255,255,.6);background:rgba(255,255,255,.12);color:#fff;font:600 16px var(--sg-font,Outfit,system-ui,sans-serif);cursor:pointer}',
    '.sp-cel .sp-shine{transform-origin:50% 50%;animation:spspin 6s linear infinite}',
    '.sp-cf{position:absolute;top:-4vh;width:10px;height:16px;border-radius:2px;opacity:0;will-change:transform;animation:spfall var(--d) var(--w) cubic-bezier(.3,.6,.6,1) forwards}',
    '@keyframes spin{from{opacity:0}to{opacity:1}}@keyframes sppop{0%{transform:scale(.2) rotate(-25deg);opacity:0}70%{transform:scale(1.08) rotate(4deg);opacity:1}100%{transform:none}}',
    '@keyframes spup{from{transform:translateY(16px);opacity:0}to{transform:none;opacity:1}}@keyframes spspin{to{transform:rotate(360deg)}}',
    '@keyframes spfall{0%{opacity:1;transform:translate3d(0,0,0) rotate(0)}100%{opacity:.9;transform:translate3d(var(--x),112vh,0) rotate(var(--r))}}',
    '@media (prefers-reduced-motion:reduce){.sp-cel,.sp-cel .sp-big,.sp-cel h2,.sp-cel p,.sp-cel .sp-shine{animation:none!important}.sp-cf{display:none!important}}'
  ].join('');
  function css() { if (document.getElementById('sp-css')) return; var s = document.createElement('style'); s.id = 'sp-css'; s.textContent = CSS; (document.head || document.documentElement).appendChild(s); }
  function ready(f) { if (document.body) f(); else document.addEventListener('DOMContentLoaded', f); }
  function esc(x) { return String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  var live = null;
  function say(t) { ready(function () { if (!live) { live = document.createElement('div'); live.className = 'sp-sr'; live.setAttribute('aria-live', 'polite'); live.setAttribute('role', 'status'); document.body.appendChild(live); } live.textContent = ''; setTimeout(function () { live.textContent = t; }, 30); }); }
  function toast(t, ms) { ready(function () { css(); var d = document.createElement('div'); d.className = 'sp-toast'; d.setAttribute('role', 'status'); d.textContent = t; document.body.appendChild(d); setTimeout(function () { d.remove(); }, ms || 4000); }); }

  /* fenêtre modale simple (même logique que le kit) */
  function dialog(html, label) {
    css(); var last = document.activeElement, ov = document.createElement('div'); ov.className = 'sp-ov';
    ov.innerHTML = '<div class="sp-card" role="dialog" aria-modal="true" aria-label="' + esc(label) + '">' + html + '</div>';
    document.body.appendChild(ov);
    function close() { if (!ov.parentNode) return; ov.remove(); window.removeEventListener('keydown', key, true); try { if (last && last.focus) last.focus(); } catch (e) {} }
    function key(e) { if (e.key === 'Escape' && ov.dataset.esc !== '0') { e.stopImmediatePropagation(); e.preventDefault(); close(); } else if (e.key === 'Tab') trap(e); }
    function trap(e) { var f = [].slice.call(ov.querySelectorAll('button:not([disabled]),input,a[href]')); if (!f.length) return; var a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
    window.addEventListener('keydown', key, true);
    setTimeout(function () { var f = ov.querySelector('[data-auto]') || ov.querySelector('button,input'); if (f) f.focus(); }, 40);
    return { el: ov.firstChild, ov: ov, close: close };
  }

  var ICON_TEL = '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="11" y="3" width="18" height="34" rx="4" fill="none" stroke="#9fb4ff" stroke-width="2.5"/><circle cx="20" cy="31.5" r="1.8" fill="#9fb4ff"/></svg>';
  var ICON_PC = '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="4" y="6" width="32" height="21" rx="3" fill="none" stroke="#e8c766" stroke-width="2.5"/><path d="M14 34h12M20 27v7" stroke="#e8c766" stroke-width="2.5" stroke-linecap="round"/></svg>';
  function askDevice(force) {
    if (!force && (mode() || !CONFIG.choixAppareil)) return;
    ready(function () {
      if (document.querySelector('.sp-ov[data-dev]')) return;
      var m = mode(), d = dialog('<h2>Sur quel appareil joues-tu&nbsp;?</h2>' +
        '<p>Les jeux de π Pi n’utilisent aucun compte&nbsp;: ta progression reste dans ce navigateur.</p>' +
        '<div class="sp-chs"><button type="button" class="sp-ch" data-m="perso" aria-pressed="' + (m === 'perso') + '"' + (m !== 'lycee' ? ' data-auto' : '') + '>' + ICON_TEL + '<span>Mon téléphone<small>ou mon ordinateur personnel&nbsp;: ta progression est conservée.</small></span></button>' +
        '<button type="button" class="sp-ch" data-m="lycee" aria-pressed="' + (m === 'lycee') + '"' + (m === 'lycee' ? ' data-auto' : '') + '>' + ICON_PC + '<span>Ordinateur du collège<small>ordinateur partagé&nbsp;: tout s’efface à la fermeture du navigateur, et le bouton «&nbsp;Changer d’élève&nbsp;» remet à zéro.</small></span></button></div>' +
        '<p style="font-size:15px">Tu pourras changer ce choix plus tard (page Jeux de π Pi ou écran des épreuves). Pour reprendre ta progression sur un autre appareil, utilise ton <b>code de progression</b>.</p>', 'Choix de l’appareil');
      d.ov.dataset.dev = '1'; if (!m) d.ov.dataset.esc = '0';
      d.el.addEventListener('click', function (e) {
        var b = e.target.closest('[data-m]'); if (!b) return;
        var nm = b.dataset.m, changed = nm !== mode(); setMode(nm); d.close();
        if (changed && (m || (nm === 'perso' && progKeys(LS).length))) { try { location.reload(); } catch (x) {} return; }   // affiche la progression de l'appareil
        try { window.dispatchEvent(new CustomEvent('sigma-appareil', { detail: nm })); } catch (x) {}
        if (nm === 'lycee') { mountBadges(); toast('Ordinateur du collège : ta progression s’effacera à la fermeture du navigateur.'); }
        else toast('C’est noté : ta progression est conservée sur cet appareil.');
      });
    });
  }

  /* bandeau du mode lycée */
  var badgeSlots = [];
  function badgeHTML() { return '<span class="sp-lab">Ordinateur du collège</span><button type="button" class="sp-reset" title="Efface immédiatement la progression de cette session">Changer d’élève</button>'; }
  function mountBadge(parent) {
    css(); var b = document.createElement('span'); b.className = 'sp-badge'; b.hidden = mode() !== 'lycee'; b.innerHTML = badgeHTML();
    b.querySelector('button').onclick = resetStudent; (parent || document.body).appendChild(b); badgeSlots.push(b); return b;
  }
  function mountBadges() { badgeSlots.forEach(function (b) { b.hidden = mode() !== 'lycee'; }); }

  /* ---------------- code de progression ---------------- */
  /* Registre des jeux : ORDRE FIXE, on ajoute les nouveaux jeux À LA FIN, on ne retire ni ne déplace jamais rien. */
  var REG = ["rally", "ascenseur-relatifs", "le-cartographe@5e", "le-cartographe@4e", "le-cartographe@3e", "ascenseur-litteral@5e", "ascenseur-litteral@4e", "ascenseur-litteral@3e", "sacs-surprise@5e", "sacs-surprise@4e", "carreleur-malin@4e", "carreleur-malin@3e", "machine-abracadabra@4e", "machine-abracadabra@3e", "balance-equations@4e", "balance-equations@3e", "zoom-carre@4e", "zoom-carre@3e", "le-clip@3e", "cent-pour-cent@5e", "cent-pour-cent@4e", "cent-pour-cent@3e", "pile-au-milieu@4e", "pile-au-milieu@3e", "le-grand-tirage@3e", "robot-lutin@6e", "robot-lutin@5e", "robot-lutin@4e", "robot-lutin@3e", "le-funambule@6e", "le-funambule@5e", "le-funambule@4e", "le-funambule@3e", "atelier-filou@6e", "atelier-filou@5e", "atelier-filou@4e", "atelier-filou@3e", "le-mixeur@6e", "le-mixeur@5e", "le-mixeur@4e", "triangle-or@4e", "triangle-or@3e", "pitou-mesure-tout@6e", "pitou-mesure-tout@4e", "studio-de-zelie@6e", "studio-de-zelie@5e", "boites-de-didi@6e", "boites-de-didi@5e", "boites-de-didi@4e", "boites-de-didi@3e"];          // Rally, la course aux tables (10/12/2026) : toujours ajouter en fin de registre
  var ALPHA = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';      // 32 signes : ni 0, ni O, ni 1, ni I
  var SALT = 'pi-jeux|code|v1';
  function h15(bits) {                                   // somme de contrôle (FNV-1a 32 bits repliée sur 15 bits)
    var s = bits + '|' + SALT, h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return ((h ^ (h >>> 15) ^ (h >>> 30)) & 0x7fff) >>> 0;
  }
  function bin(n, w) { var s = n.toString(2); while (s.length < w) s = '0' + s; return s; }
  function maskOf(r) { var m = medals(r); return (m.bronze ? 1 : 0) | (m.argent ? 2 : 0) | (m.or ? 4 : 0) | (m.platine ? 8 : 0); }
  function encode(p) {
    p = p || load(); var ent = [];
    REG.forEach(function (g, i) { var mk = maskOf(p.games[g]); if (mk) ent.push([i, mk]); });
    var sparse = 7 + 11 * ent.length, dense = 7 + 4 * REG.length, bits = '10';     // version 1
    if (sparse <= dense) { bits += '0' + bin(ent.length, 7); ent.forEach(function (e) { bits += bin(e[0], 7) + bin(e[1], 4); }); }
    else { bits += '1' + bin(REG.length, 7); REG.forEach(function (g) { bits += bin(maskOf(p.games[g]), 4); }); }
    bits += bin(h15(bits), 15);
    while (bits.length % 5) bits += '0';
    var out = ''; for (var i = 0; i < bits.length; i += 5) out += ALPHA.charAt(parseInt(bits.substr(i, 5), 2));
    return out.replace(/(.{3})(?=.)/g, '$1-');
  }
  function decode(code) {
    var s = String(code || '').toUpperCase().replace(/[\s\-–—_.·]+/g, '');
    if (!s) return { ok: false, err: 'Saisis ton code de progression.' };
    var bad = s.replace(new RegExp('[' + ALPHA + ']', 'g'), '');
    if (bad) {
      var c = bad.charAt(0);
      return { ok: false, err: (c === '0' || c === 'O' || c === '1' || c === 'I') ? 'Ce code ne contient jamais les signes 0, O, 1 ni I : vérifie le signe « ' + c + ' ».' : 'Le signe « ' + c + ' » ne fait pas partie des codes des jeux de π Pi.' };
    }
    if (s.length < 5) return { ok: false, err: 'Ce code est trop court : vérifie que tu l’as recopié en entier.' };
    var bits = ''; for (var i = 0; i < s.length; i++) bits += bin(ALPHA.indexOf(s.charAt(i)), 5);
    var BAD = { ok: false, err: 'Ce code n’est pas valide : un signe a sans doute été mal recopié. Vérifie-le et réessaie.' };
    var pos = 0; function rd(w) { if (pos + w > bits.length) throw 0; var v = parseInt(bits.substr(pos, w), 2); pos += w; return v; }
    try {
      if (rd(2) !== 2) return BAD;
      var dense = rd(1), masks = {};
      if (!dense) {
        var n = rd(7), prev = -1;
        for (var j = 0; j < n; j++) { var ix = rd(7), mk = rd(4); if (ix <= prev || ix >= REG.length || !mk) return BAD; prev = ix; masks[REG[ix]] = mk; }
      } else {
        var N = rd(7); if (N > REG.length || N < 1) return BAD;
        for (var q = 0; q < N; q++) { var m2 = rd(4); if (m2) masks[REG[q]] = m2; }
      }
      var payload = bits.substr(0, pos), sum = rd(15);
      if (sum !== h15(payload)) return BAD;
      var rest = bits.substr(pos); if (rest.length >= 5 || /1/.test(rest)) return BAD;
      return { ok: true, masks: masks };
    } catch (e) { return BAD; }
  }
  /* Mémoire unifiée (assets/js/sigma-memoire.js, lot F1) : quand le module est chargé avant ce fichier, le code de
     progression est le code global (chapitres, quiz, médailles) et les deux familles de codes sont acceptées. */
  function memoire() { var M = window.SigmaMemoire; return M && M.code && M.appareil ? M : null; }
  function restore(code) {
    var M = memoire();
    if (M) { var r = M.code.restaurer(code); if (!r.ok) return r;
      return { ok: true, added: r.ajouts.medailles, autres: r.total - r.ajouts.medailles, games: countMedals(load()) ? 1 : 0, type: r.type, ajouts: r.ajouts }; }
    if (/^[J-R]/.test(String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '')) && String(code).replace(/[^A-Za-z0-9]/g, '').length >= 8)
      return { ok: false, err: 'Ce code contient aussi tes chapitres et tes quiz : saisis-le sur la page Jeux de π Pi, bouton « Mon code de progression ».' };
    var d = decode(code); if (!d.ok) return d;
    var p = load(), added = 0, today = new Date().toISOString().slice(0, 10);
    Object.keys(d.masks).forEach(function (g) {
      var mk = d.masks[g], r = p.games[g] = p.games[g] || { levels: {}, final: null, title: '' };
      if (!r.finals) r.finals = finalsOf(r);
      TIER_IDS.forEach(function (t, k) {
        if (!(mk & (1 << k))) return;
        var o = r.finals[t];
        if (o && o.acquis) return;
        r.finals[t] = { best: o ? o.best : null, last: o ? o.last : null, total: o ? o.total : 10, acquis: true, date: today, code: true };
        added++;
      });
      if (r.finals.argent) r.final = r.finals.argent;
    });
    save(p);
    return { ok: true, added: added, games: Object.keys(d.masks).length };
  }
  function countMedals(p) { var n = 0; Object.keys(p.games).forEach(function (g) { var m = medals(p.games[g]); TIER_IDS.forEach(function (t) { if (m[t]) n++; }); }); return n; }
  function openCode(onRestore) {
    ready(function () {
      var p = load(), n = countMedals(p), M = memoire(), code = M ? M.code.generer() : encode(p);
      if (M) { var rs = M.resume(); n = n || rs.chapitres || rs.quiz; }
      var d = dialog('<h2>Mon code de progression</h2>' +
        (n ? '<p>' + (M ? 'Ce code résume <b>ta progression</b> (chapitres, quiz, médailles)' : 'Ce code résume tes <b>' + n + ' médaille' + (n > 1 ? 's' : '') + '</b>') + '. Recopie-le (ou prends-le en photo)&nbsp;: saisi sur un autre appareil, il y restaure ' + (M ? 'ta progression' : 'tes médailles') + '.</p><output class="sp-code" aria-label="Code de progression">' + code + '</output>' +
          '<div class="sp-row"><button type="button" class="sp-btn gh" data-copy>Copier le code</button></div>'
          : '<p>Tu n’as pas encore de médaille&nbsp;: ton code apparaîtra ici dès ta première médaille.</p>') +
        '<p style="font-size:14px">Le code ne contient que ' + (M ? 'des numéros de jeux, de chapitres et des scores' : 'tes médailles') + '&nbsp;: aucun nom, aucune donnée personnelle, rien n’est envoyé.</p>' +
        '<hr class="sp-sep"><form class="sp-f"><label for="sp-in" style="font-weight:700">J’ai déjà un code&nbsp;:</label>' +
        '<input id="sp-in" class="sp-in" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ex. K7Q-29F-M4X" aria-describedby="sp-msg">' +
        '<p id="sp-msg" class="sp-msg" role="status" aria-live="polite"></p>' +
        '<div class="sp-row"><button type="submit" class="sp-btn">Restaurer ma progression</button><button type="button" class="sp-btn gh" data-x>Fermer</button></div></form>', 'Code de progression');
      d.el.addEventListener('click', function (e) {
        if (e.target.closest('[data-x]')) d.close();
        if (e.target.closest('[data-copy]')) { var b = e.target.closest('[data-copy]');
          try { navigator.clipboard.writeText(code).then(function () { b.textContent = 'Code copié'; }, function () { b.textContent = 'Sélectionne le code pour le copier'; }); } catch (x) { b.textContent = 'Sélectionne le code pour le copier'; } }
      });
      var f = d.el.querySelector('.sp-f'), msg = d.el.querySelector('#sp-msg');
      f.onsubmit = function (e) {
        e.preventDefault(); var r = restore(f.querySelector('input').value);
        msg.className = 'sp-msg ' + (r.ok ? 'ok' : 'ko');
        if (!r.ok) { msg.textContent = r.err; return; }
        msg.textContent = r.added ? 'Progression restaurée : ' + r.added + ' médaille' + (r.added > 1 ? 's' : '') + ' ajoutée' + (r.added > 1 ? 's' : '') + '.' : r.autres ? 'Progression restaurée : tes chapitres et tes quiz sont à jour.' : (r.games ? 'Ces médailles sont déjà sur cet appareil.' : 'Ce code est valide mais ne contient encore aucune médaille.');
        if ((r.added || r.autres) && onRestore) setTimeout(function () { d.close(); onRestore(r); }, 900);
      };
    });
  }

  /* ---------------- fanfares de médaille (originales, synthétisées) ---------------- */
  var actx = null, bus = null;
  function ac() {
    if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); bus = actx.createDynamicsCompressor(); bus.connect(actx.destination); } catch (e) { return null; } }
    if (actx.state === 'suspended') try { actx.resume(); } catch (e) {}
    return actx;
  }
  function soundOn() { return CONFIG.fanfareMedaille !== false && rawGet(LS, 'sigma-fanfare') !== '0'; }
  function tone(f, t0, d, v, type, cut) {
    var a = ac(); if (!a) return; var t = a.currentTime + 0.03 + t0, o = a.createOscillator(), g = a.createGain(), lp = a.createBiquadFilter();
    o.type = type || 'triangle'; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.value = cut || 3200;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.015); g.gain.setValueAtTime(v, t + Math.max(0.02, d * 0.55)); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.18);
    o.connect(lp); lp.connect(g); g.connect(bus); o.start(t); o.stop(t + d + 0.25);
  }
  function thump(t0, v) {
    var a = ac(); if (!a) return; var t = a.currentTime + 0.03 + t0, o = a.createOscillator(), g = a.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.35);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45); o.connect(g); g.connect(bus); o.start(t); o.stop(t + 0.5);
  }
  var HZ = function (n) { return 440 * Math.pow(2, (n - 69) / 12); };   // n : numéro MIDI
  /* Quatre motifs ascendants composés pour Sigma Arcade (aucune œuvre existante), du plus sobre au plus éclatant. */
  var FAN = {
    bronze: { notes: [[76, 0, .12], [79, .12, .12], [84, .24, .5]], chord: [], type: 'triangle', v: .09 },
    argent: { notes: [[74, 0, .1], [78, .1, .1], [81, .2, .1], [86, .3, .6]], chord: [[69, .3, .6], [62, .3, .6]], type: 'triangle', v: .085, sh: [[93, .45], [98, .6]] },
    or: { notes: [[72, 0, .1], [76, .1, .1], [79, .2, .1], [84, .3, .14], [79, .46, .1], [84, .56, .75]], chord: [[60, .56, .75], [64, .56, .75], [67, .56, .75]], type: 'sawtooth', cut: 2600, v: .07, th: [.56], sh: [[96, .7], [100, .85], [103, 1.0]] },
    platine: { notes: [[70, 0, .09], [75, .09, .09], [79, .18, .09], [82, .27, .09], [87, .36, .2], [86, .58, .1], [87, .68, 1.0]],
      chord: [[63, .68, 1.0], [67, .68, 1.0], [70, .68, 1.0], [75, .68, 1.0]], type: 'sawtooth', cut: 3400, v: .068, th: [0, .68], sh: [[94, .8], [99, .92], [103, 1.04], [106, 1.16], [111, 1.3]] }
  };
  function fanfare(tier) {
    if (!soundOn()) return; var F = FAN[tier]; if (!F || !ac()) return;
    F.notes.forEach(function (n) { tone(HZ(n[0]), n[1], n[2], F.v, F.type, F.cut); tone(HZ(n[0] - 12), n[1], n[2], F.v * .45, 'triangle'); });
    F.chord.forEach(function (n) { tone(HZ(n[0]), n[1], n[2], F.v * .55, 'triangle'); });
    (F.sh || []).forEach(function (n) { tone(HZ(n[0]), n[1], .22, F.v * .35, 'sine'); });
    (F.th || []).forEach(function (t) { thump(t, .22); });
  }

  /* ---------------- grande médaille plein écran ---------------- */
  var MET = {
    bronze: { name: 'Bronze', de: 'de Bronze', c: '#cd7f32', c2: '#8a4f1c', glow: 'rgba(205,127,50,.55)', cf: ['#cd7f32', '#e8a66a', '#8a4f1c', '#ffd2a6', '#6c8eff'] },
    argent: { name: 'Argent', de: 'd’Argent', c: '#c9d2de', c2: '#7d8896', glow: 'rgba(201,210,222,.5)', cf: ['#c9d2de', '#ffffff', '#7d8896', '#9fb3d1', '#6c8eff'] },
    or: { name: 'Or', de: 'd’Or', c: '#e8c766', c2: '#a8862c', glow: 'rgba(232,199,102,.6)', cf: ['#e8c766', '#fff1b8', '#a8862c', '#ffb800', '#6c8eff'] },
    platine: { name: 'Platine', de: 'de Platine', c: '#eef2f8', c2: '#5f6f86', glow: 'rgba(190,200,255,.6)', cf: ['#eef2f8', '#9d8cff', '#6c8eff', '#ffffff', '#bfe8ff'] }
  };
  var celN = 0;
  function bigMedal(t) {
    var M = MET[t], u = 'spm' + (++celN), pt = t === 'platine';
    var rays = ''; for (var i = 0; i < 16; i++) rays += '<path d="M100 104 L' + (100 + 98 * Math.cos(i * Math.PI / 8 - .09)).toFixed(1) + ' ' + (104 + 98 * Math.sin(i * Math.PI / 8 - .09)).toFixed(1) + ' L' + (100 + 98 * Math.cos(i * Math.PI / 8 + .09)).toFixed(1) + ' ' + (104 + 98 * Math.sin(i * Math.PI / 8 + .09)).toFixed(1) + 'Z"/>';
    return '<svg class="sp-big" viewBox="0 0 200 210" aria-hidden="true"><defs><radialGradient id="' + u + '" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".45" stop-color="' + M.c + '"/><stop offset="1" stop-color="' + M.c2 + '"/></radialGradient></defs>' +
      '<g class="sp-shine" fill="' + M.glow + '" opacity=".55">' + rays + '</g>' +
      '<path d="M62 6h30l16 52H78zM138 6h-30l-16 52h30z" fill="' + (pt ? '#9d8cff' : '#6c8eff') + '"/><path d="M77 6h15l16 52h-15z" fill="rgba(255,255,255,.18)"/>' +
      '<circle cx="100" cy="128" r="66" fill="url(#' + u + ')" stroke="' + M.c2 + '" stroke-width="5"/><circle cx="100" cy="128" r="48" fill="none" stroke="' + M.c2 + '" stroke-width="3" opacity=".7"/>' +
      '<text x="100" y="150" text-anchor="middle" font-family="Outfit,system-ui,sans-serif" font-weight="800" font-size="62" fill="' + M.c2 + '">Σ</text>' +
      (pt ? '<path d="M158 62l5 12 12 5-12 5-5 12-5-12-12-5 12-5z" fill="#fff" stroke="' + M.c2 + '" stroke-width="2"/>' : '') + '</svg>';
  }
  function reduced() { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function celebrate(tier, o) {
    o = o || {}; var M = MET[tier]; if (!M) return Promise.resolve();
    var label = o.label || ('Médaille ' + M.de + ' !');
    say(label + (o.title ? ' ' + o.title + '.' : '') + (o.sub ? ' ' + o.sub : ''));
    fanfare(tier);
    if (!CONFIG.grandeMedaille) return Promise.resolve();
    return new Promise(function (res) {
      ready(function () {
        css(); var last = document.activeElement, el = document.createElement('div'); el.className = 'sp-cel sp-cel-' + tier;
        var med = bigMedal(tier), tid = 'sp-cel-t' + celN;
        el.style.setProperty('--c1', M.glow); el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', tid);
        var cf = '';
        if (!reduced()) for (var i = 0; i < 70; i++) {
          var c = M.cf[i % M.cf.length], l = Math.random() * 100, dx = (Math.random() * 30 - 15).toFixed(1), w = (Math.random() * .9).toFixed(2), du = (1.6 + Math.random() * 1.1).toFixed(2), r = Math.round(Math.random() * 900 - 450);
          cf += '<i class="sp-cf" style="left:' + l.toFixed(1) + '%;background:' + c + ';--x:' + dx + 'vw;--r:' + r + 'deg;--d:' + du + 's;--w:' + w + 's' + (i % 3 ? '' : ';width:7px;height:7px;border-radius:50%') + '"></i>';
        }
        el.innerHTML = cf + med + '<h2 id="' + tid + '">' + esc(label) + '</h2>' + (o.title ? '<p>' + esc(o.title) + (o.sub ? '<br>' + esc(o.sub) : '') + '</p>' : '') +
          '<button type="button" class="sp-cel-x">Continuer</button>';
        document.body.appendChild(el);
        var done = false, tm = setTimeout(close, CONFIG.dureeMedaille);
        function close() {
          if (done) return; done = true; clearTimeout(tm); window.removeEventListener('keydown', key, true); el.remove();
          try { if (last && last.focus && document.contains(last)) last.focus(); } catch (e) {} res();
        }
        function key(e) { if (e.key === 'Tab') { e.preventDefault(); return; } if (/^(Escape|Enter| |Spacebar)$/.test(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); close(); } }
        window.addEventListener('keydown', key, true);
        el.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); close(); });
        setTimeout(function () { var b = el.querySelector('button'); if (b && !done) b.focus(); }, 30);
      });
    });
  }

  /* ---------------- démarrage ---------------- */
  ready(function () {
    if (SS && rawGet(SS, 'sigma-nouvel-eleve')) { rawRem(SS, 'sigma-nouvel-eleve'); toast('Nouvel élève : la progression de cet ordinateur a été remise à zéro. Bonne partie !'); }
    if (!mode() && CONFIG.choixAppareil && !window.SIGMA_PAS_DE_CHOIX) askDevice(false);
  });

  window.SigmaProg = { config: CONFIG, mode: mode, setMode: setMode, resetStudent: resetStudent, askDevice: askDevice, mountBadge: mountBadge,
    load: load, save: save, medals: medals, levelOK: levelOK, finalsOf: finalsOf, merge: mergeP, registry: REG,
    encode: encode, decode: decode, restore: restore, openCode: openCode, countMedals: countMedals,
    celebrate: celebrate, fanfare: fanfare, metals: MET, toast: toast, say: say, _keys: PROG };
})();
