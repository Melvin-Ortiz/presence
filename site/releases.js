// Shows the installer links and the version from downloads.json, a file of this same site that the
// build writes. The browser never talks to GitHub or any other service. No dependencies, no trackers.
(function () {
  'use strict';
  var here = document.currentScript && document.currentScript.src;
  var url = here ? new URL('downloads.json', here).href : 'downloads.json';

  function size(bytes) {
    return bytes ? Math.round(bytes / 1048576) + ' MB' : '';
  }
  function setAll(sel, fn) {
    document.querySelectorAll(sel).forEach(fn);
  }

  fetch(url)
    .then(function (r) {
      return r.ok ? r.json() : Promise.reject();
    })
    .then(function (d) {
      ['apk', 'ipa'].forEach(function (kind) {
        var f = d[kind];
        if (!f) return;
        setAll('[data-dl="' + kind + '"]', function (el) {
          el.href = f.url;
          el.removeAttribute('aria-disabled');
          el.classList.remove('is-off');
        });
        setAll('[data-size="' + kind + '"]', function (el) {
          el.textContent = size(f.size);
        });
      });
      if (!d.version) return;
      setAll('[data-version]', function (el) {
        el.textContent = 'Versión ' + d.version;
      });
      setAll('[data-version-chip]', function (el) {
        el.textContent = 'v' + d.version;
        el.hidden = false;
      });
      if (d.published_at) {
        setAll('[data-published]', function (el) {
          el.textContent = new Date(d.published_at).toLocaleDateString('es', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          });
        });
      }
    })
    .catch(function () {});
})();
