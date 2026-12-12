/* π Pi — GeoGebra dans les carnets (pages /<niveau>/<chapitre>/carnet-<n>/), repris de Σ Sigma (assets/js/en-ligne.js),
   partie GeoGebra seulement : Python n'est pas au programme du collège (programmation par blocs), il n'est pas sur Pi.
   - Appliquette officielle (www.geogebra.org/apps/deployggb.js), chargée à la demande, préparée par des commandes
     (evalCommand) ; l'élève fait lui-même la manipulation demandée. La construction est gardée par le carnet
     (évènement « sigma-ggb-pret », pi-atelier.js).
   Aucune donnée n'est envoyée au site ; aucun cookie, aucun compte. */
(function () {
  'use strict';

  /* ───────────── GeoGebra ───────────── */
  var GGB_JS = window.SIGMA_GGB_DEPLOY || 'https://www.geogebra.org/apps/deployggb.js';
  var ggbLoading = null;
  function loadGGB() {
    if (window.GGBApplet) return Promise.resolve();
    if (ggbLoading) return ggbLoading;
    ggbLoading = new Promise(function (ok, ko) {
      var s = document.createElement('script'); s.src = GGB_JS; s.async = true;
      s.onload = ok; s.onerror = function () { ggbLoading = null; ko(new Error('GeoGebra')); };
      document.head.appendChild(s);
    });
    return ggbLoading;
  }
  function GgbBox(root) {
    this.root = root;
    this.cfg = JSON.parse(root.querySelector('script[type="application/json"]').textContent);
    this.host = root.querySelector('[data-ggb-host]');
    this.state = root.querySelector('[data-ggb-state]');
    var self = this;
    root.querySelectorAll('[data-ggb-act]').forEach(function (b) {
      b.addEventListener('click', function () { self[b.getAttribute('data-ggb-act')](); });
    });
    this.start();
  }
  GgbBox.prototype.size = function () {
    var w = Math.max(300, Math.floor(this.host.clientWidth));
    var h = Math.round(Math.min(Math.max(window.innerHeight * 0.72, 440), 680));
    if (w < 600) h = Math.round(Math.max(window.innerHeight * 0.78, 480));
    return [w, h];
  };
  GgbBox.prototype.say = function (t, cls) { if (this.state) { this.state.textContent = t; this.state.className = 'ggb-state' + (cls ? ' ggb-state--' + cls : ''); } };
  GgbBox.prototype.prepare = function () {
    var api = this.api, c = this.cfg, n = 0;
    (c.commandes || []).forEach(function (cmd) { if (api.evalCommand(cmd)) n++; });
    if (c.cacher) c.cacher.forEach(function (o) { api.setVisible(o, false); });
    this.cadrer();
    /* la disposition (surtout sur téléphone) se fixe après le chargement : on recadre ensuite */
    var self = this; setTimeout(function () { self.cadrer(); }, 700); setTimeout(function () { self.cadrer(); }, 2000);
    this.ok = n === (c.commandes || []).length;
    return this.ok;
  };
  GgbBox.prototype.cadrer = function () {
    if (this.api && this.cfg.fenetre) this.api.evalCommand('ZoomIn(' + this.cfg.fenetre.join(',') + ')');
  };
  GgbBox.prototype.start = function () {
    var self = this, c = this.cfg, wh = this.size();
    this.say('Chargement de GeoGebra…', 'wait');
    loadGGB().then(function () {
      var params = {
        appName: c.app || 'classic', width: wh[0], height: wh[1], language: 'fr', country: 'FR',
        showToolBar: c.barre !== false, showAlgebraInput: true, showMenuBar: false, showResetIcon: false,
        enableShiftDragZoom: true, enableRightClick: true, showZoomButtons: true,
        /* aucun script contenu dans une construction (rétablie depuis un travail enregistré) ne s'exécute */
        useBrowserForJS: true, disableJavaScript: true,
        showLogging: false, allowStyleBar: true, errorDialogsActive: true, preventFocus: true,
        appletOnLoad: function (api) {
          self.api = api; self.prepare();
          self.say('GeoGebra est prêt : à toi de jouer.', 'ok');
          self.root.classList.add('is-ready');
          self.signaler(false);
        }
      };
      if (c.perspective) params.perspective = c.perspective;
      if (window.SIGMA_GGB_PARAMS) Object.assign(params, window.SIGMA_GGB_PARAMS); /* réservé aux tests automatiques */
      var applet = new window.GGBApplet(params, true);
      if (window.SIGMA_GGB_CODEBASE) applet.setHTML5Codebase(window.SIGMA_GGB_CODEBASE);
      applet.inject(self.host.id);
    }).catch(function () {
      self.say('GeoGebra n’a pas pu se charger (connexion ?). Réessaie, ou ouvre GeoGebra dans un nouvel onglet avec le lien ci-dessous.', 'err');
    });
    var t = null;
    window.addEventListener('resize', function () {
      clearTimeout(t); t = setTimeout(function () { if (self.api && self.api.setSize) { var s = self.size(); self.api.setSize(s[0], s[1]); setTimeout(function () { self.cadrer(); }, 400); } }, 250);
    });
  };
  GgbBox.prototype.reset = function () {
    if (!this.api) return;
    this.api.newConstruction(); this.prepare();
    this.say('Figure de départ rétablie.', 'ok');
    this.signaler(true);
  };
  /* le carnet (atelier.js) écoute cet évènement pour rétablir puis enregistrer la construction de l'élève */
  GgbBox.prototype.signaler = function (reset) { try { this.root.dispatchEvent(new CustomEvent('sigma-ggb-pret', { detail: { api: this.api, reset: !!reset } })); } catch (e) {} };

  function init() {
    document.querySelectorAll('[data-ggb]').forEach(function (r) { r.__ggb = new GgbBox(r); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
