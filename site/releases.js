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

  // While the file is on its way the version and sizes show as skeletons; if it does not arrive
  // (slow or no connection) the plain text stays, and it is asked again when the connection is back.
  var SKEL = '[data-version], [data-size]';
  function loading(on) {
    setAll(SKEL, function (el) {
      el.classList.toggle('skel', on);
    });
  }
  var done = false;
  function load() {
    if (done) return;
    loading(true);
    var abort = window.AbortController ? new AbortController() : null;
    var late = setTimeout(function () {
      if (abort) abort.abort();
    }, 10000);
    fetch(url, abort ? { signal: abort.signal } : undefined)
      .then(function (r) {
        return r.ok ? r.json() : Promise.reject();
      })
      .then(function (d) {
        done = true;
        show(d);
      })
      .catch(function () {})
      .then(function () {
        clearTimeout(late);
        loading(false);
      });
  }
  document.addEventListener('presence:online', load);
  load();

  function show(d) {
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
  }
})();
