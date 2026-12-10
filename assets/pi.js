/* assets/pi.js — π Pi : progression sur l'appareil (localStorage « pi-prog », rien n'est envoyé) et jeu-quiz des chapitres.
   Page de chapitre : cases des étapes, objectifs « Je sais… », quiz avec Nomi (étoiles, meilleur score),
   rappel du QCM final réussi (clé « qf », écrite par assets/pi-quiz.js, qui envoie l'événement « pi-prog »).
   Page de niveau : rappel discret de l'avancement de chaque chapitre prêt.
   Sons (facultatifs) : le quiz envoie l'événement document « pi-son » ({ type: 'ok' | 'ko' | 'bravo' }) ; assets/pi-musique.js
   les joue si l'élève a allumé la musique ou les sons. Sans lui, l'événement est simplement ignoré. */
(function () {
  'use strict';
  var CLE = 'pi-prog', d = document;
  function lire() { try { return JSON.parse(localStorage.getItem(CLE)) || {}; } catch (e) { return {}; } }
  function ecrire(o) { try { localStorage.setItem(CLE, JSON.stringify(o)); } catch (e) { /* stockage indisponible : on continue sans */ } }
  function chap(url) { var o = lire(); return o[url] || {}; }
  function majChap(url, f) { var o = lire(); o[url] = o[url] || {}; f(o[url]); ecrire(o); }
  function son(t) { try { d.dispatchEvent(new CustomEvent('pi-son', { detail: { type: t } })); } catch (e) { /* navigateur ancien : sans son */ } }
  function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* ---------- Page de niveau ---------- */
  [].forEach.call(d.querySelectorAll('[data-pi-chap]'), function (li) {
    var c = chap(li.getAttribute('data-pi-chap')), n = (c.c ? 1 : 0) + (c.e ? 1 : 0) + (c.j ? 1 : 0) + (c.v ? 1 : 0), s = li.querySelector('[data-pi-prog]');
    if (s && n) s.textContent = ' · ' + n + ' étape' + (n > 1 ? 's' : '') + ' sur 4' + (n === 4 ? ' ✓' : '');
  });

  /* ---------- Page de chapitre ---------- */
  var ch = d.querySelector('[data-pi-ch]');
  if (!ch) return;
  var url = ch.getAttribute('data-pi-ch'), objs = [].slice.call(ch.querySelectorAll('[data-pi-obj]')), bilan = ch.querySelector('[data-pi-bilan]');
  var etat = chap(url);
  [].forEach.call(ch.querySelectorAll('[data-pi-etape]'), function (cb) {
    var k = cb.getAttribute('data-pi-etape'); cb.checked = !!etat[k];
    cb.addEventListener('change', function () { majChap(url, function (c) { c[k] = cb.checked ? 1 : 0; }); });
  });
  function majBilan() {
    var n = objs.filter(function (o) { return o.checked; }).length;
    majChap(url, function (c) { c.o = objs.map(function (o) { return o.checked ? 1 : 0; }); c.v = (objs.length && n === objs.length) ? 1 : 0; });
    if (!bilan) return;
    bilan.textContent = !objs.length ? '' : n === objs.length ? 'Bravo, tu sais tout faire dans ce chapitre ! Nomi est fier de toi.'
      : n === 0 ? '' : 'Déjà ' + n + ' sur ' + objs.length + ' : continue, tu progresses !';
  }
  objs.forEach(function (o, i) { o.checked = !!(etat.o && etat.o[i]); o.addEventListener('change', majBilan); });
  if (objs.length) majBilan();
  var qf = ch.querySelector('[data-pi-qf]');
  function majQf() {
    if (!qf) return;
    var ok = !!chap(url).qf;
    qf.hidden = !ok;
    qf.textContent = ok ? '✓ QCM final réussi\u202f! Tu as validé l’entraînement interactif de ce chapitre.' : '';
  }
  majQf();
  d.addEventListener('pi-prog', majQf);
  window.addEventListener('storage', function (e) { if (e.key === CLE) majQf(); });

  /* ---------- Quiz ---------- */
  var box = ch.querySelector('[data-pi-quiz]'); if (!box) return;
  var Q = []; try { Q = JSON.parse(box.querySelector('[data-pi-quiz-data]').textContent) || []; } catch (e) { Q = []; }
  if (!Q.length) return;
  var BRAVO = ['Bravo !', 'Exact !', 'Super !', 'Bien vu !', 'Parfait !'], ENCORE = ['Presque !', 'Pas grave, on apprend !', 'Courage, regarde l’explication.'];
  var i = 0, score = 0, ordre = [];
  function depart() {
    i = 0; score = 0; ordre = Q.map(function (_, k) { return k; });
    afficher();
  }
  function afficher() {
    var q = Q[ordre[i]], meilleur = chap(url).jq || 0;
    box.innerHTML = '<p class="pi-quiz__haut"><span>Question ' + (i + 1) + ' sur ' + Q.length + '</span><span aria-label="' + score + ' étoiles">' + '★'.repeat(score) + '</span></p>' +
      '<p class="pi-quiz__q" id="pq">' + esc(q.q) + '</p><div class="pi-quiz__choix" role="group" aria-labelledby="pq">' +
      q.choix.map(function (c, k) { return '<button type="button" class="pi-quiz__rep" data-k="' + k + '">' + esc(c) + '</button>'; }).join('') +
      '</div><p class="pi-quiz__fb" aria-live="polite"></p>' + (meilleur ? '<p class="pi-quiz__best">Ton meilleur score : ' + meilleur + ' sur ' + Q.length + '</p>' : '');
    var reps = box.querySelectorAll('.pi-quiz__rep'), fb = box.querySelector('.pi-quiz__fb');
    reps[0].focus({ preventScroll: true });
    [].forEach.call(reps, function (b) {
      b.addEventListener('click', function () {
        var k = +b.getAttribute('data-k'), ok = k === q.bonne;
        [].forEach.call(reps, function (r) { r.disabled = true; });
        reps[q.bonne].classList.add('est-juste'); if (!ok) b.classList.add('est-faux');
        if (ok) score++;
        son(ok ? 'ok' : 'ko');
        fb.innerHTML = '<b>Nomi : ' + (ok ? BRAVO[score % BRAVO.length] : ENCORE[i % ENCORE.length]) + '</b> ' + esc(q.explication || '') +
          ' <button type="button" class="pi-btn pi-btn--suite">' + (i + 1 < Q.length ? 'Question suivante' : 'Voir mon score') + '</button>';
        var s = fb.querySelector('.pi-btn--suite'); s.focus({ preventScroll: true });
        s.addEventListener('click', function () { i++; if (i < Q.length) afficher(); else fin(); });
      });
    });
  }
  function fin() {
    var m = chap(url).jq || 0, rec = score > m;
    majChap(url, function (c) { if (rec) c.jq = score; if (score >= Math.ceil(Q.length * 0.7)) c.j = 1; });
    if (score >= Math.ceil(Q.length * 0.7)) son('bravo');
    var msg = score === Q.length ? 'Sans faute ! Tu es un champion ou une championne.' : score >= Math.ceil(Q.length * 0.7) ? 'Très bien joué ! Tu maîtrises ce chapitre.' : 'Bel effort ! Relis le cours et rejoue : tu vas progresser.';
    box.innerHTML = '<p class="pi-quiz__fin"><span class="pi-quiz__etoiles">' + '★'.repeat(score) + '<span class="pi-quiz__vides">' + '★'.repeat(Q.length - score) + '</span></span><b>' + score + ' sur ' + Q.length + '</b>' +
      (rec && m ? ' · nouveau record !' : '') + '</p><p>' + msg + '</p><button type="button" class="pi-btn" data-pi-quiz-go>Rejouer</button>';
    box.querySelector('[data-pi-quiz-go]').addEventListener('click', depart);
    box.querySelector('[data-pi-quiz-go]').focus({ preventScroll: true });
  }
  var go = box.querySelector('[data-pi-quiz-go]'); if (go) go.addEventListener('click', depart);
}());
