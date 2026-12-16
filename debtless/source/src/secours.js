/* Écrit en JavaScript ancien exprès : doit marcher même quand le reste échoue. */
(function () {
  var fini = false;
  function panne(m) {
    var a = document.getElementById('app'); if (fini || !a || (a.children.length && !document.getElementById('attente'))) return; fini = true;
    a.className = ''; a.innerHTML = '<div id="attente"><b>Le jeu n\u2019a pas pu démarrer</b>Touche le bouton pour le recharger. Si ça recommence, envoie une capture de cet écran.<button class="cta" id="relancer">Recharger le jeu</button><small></small></div>';
    a.getElementsByTagName('small')[0].textContent = m + ' — ' + navigator.userAgent;
    document.getElementById('relancer').onclick = function () {
      var ok = function () { location.replace(location.pathname + '?r=' + new Date().getTime()); };
      setTimeout(ok, 2500);
      try { navigator.serviceWorker.getRegistrations().then(function (l) { return Promise.all(l.map(function (r) { return r.scope.indexOf('/debtless/') > 0 ? r.unregister() : 0; })); }).then(function () { return caches.keys(); }).then(function (k) { return Promise.all(k.map(function (x) { return x.indexOf('debtless-') === 0 ? caches.delete(x) : 0; })); }).then(ok, ok); } catch (e) { ok(); }
    };
  }
  window.onerror = function (m, f, l, c) { panne(m + ' (' + l + ':' + c + ')'); };
  window.addEventListener('load', function () { setTimeout(function () { if (document.getElementById('attente')) panne('Le script ne s\u2019est pas lancé'); }, 1500); });
})();
