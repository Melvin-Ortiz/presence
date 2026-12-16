// Android / iPhone switch. Without JavaScript both panels stay visible.
(function () {
  'use strict';
  var tabs = Array.prototype.slice.call(document.querySelectorAll('[data-tab]'));
  var panels = {
    android: document.getElementById('android'),
    iphone: document.getElementById('iphone'),
  };
  if (!tabs.length || !panels.android || !panels.iphone) return;

  function show(os, push) {
    if (!panels[os]) os = 'android';
    Object.keys(panels).forEach(function (k) {
      panels[k].hidden = k !== os;
    });
    tabs.forEach(function (t) {
      t.setAttribute('aria-selected', t.getAttribute('data-tab') === os ? 'true' : 'false');
    });
    if (push && history.replaceState) history.replaceState(null, '', '#' + os);
  }

  tabs.forEach(function (t) {
    t.addEventListener('click', function () {
      show(t.getAttribute('data-tab'), true);
    });
  });
  window.addEventListener('hashchange', function () {
    var h = location.hash.slice(1);
    if (panels[h]) show(h, false);
  });

  var hash = location.hash.slice(1);
  var ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  show(panels[hash] ? hash : ios ? 'iphone' : 'android', false);
})();
