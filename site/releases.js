// Points the download buttons at the latest published release. Without JavaScript, or with the
// API unavailable, they keep opening the releases page. No dependencies, no trackers.
(function () {
  'use strict';
  fetch('https://api.github.com/repos/Melvin-Ortiz/presence/releases/latest')
    .then(function (r) {
      return r.ok ? r.json() : Promise.reject();
    })
    .then(function (rel) {
      var assets = rel.assets || [];
      function find(ext) {
        return assets.filter(function (a) {
          return a.name.slice(-ext.length) === ext;
        })[0];
      }
      var urls = { apk: find('.apk'), ipa: find('.ipa') };
      ['apk', 'ipa'].forEach(function (kind) {
        if (!urls[kind]) return;
        document.querySelectorAll('[data-dl="' + kind + '"]').forEach(function (el) {
          el.href = urls[kind].browser_download_url;
        });
      });
      var v = (rel.tag_name || '').replace(/^v/, '');
      if (!v) return;
      document.querySelectorAll('[data-version]').forEach(function (el) {
        el.textContent = 'Versión ' + v;
      });
      document.querySelectorAll('[data-version-chip]').forEach(function (el) {
        el.textContent = 'v' + v;
        if (rel.html_url) el.href = rel.html_url;
        el.hidden = false;
      });
    })
    .catch(function () {});
})();
