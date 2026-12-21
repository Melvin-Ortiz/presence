// Invitation page: shows the code from ?c=, copies it and opens the app with it.
// The code alphabet matches src/features/circles/invite-code.ts (no 0/O or 1/I).
(function () {
  'use strict';
  var raw = new URLSearchParams(location.search).get('c') || '';
  var code = raw.toUpperCase().replace(/[\s-]/g, '');
  if (!/^[A-HJ-NP-Z2-9]{6}$/.test(code)) return;

  var card = document.querySelector('[data-code-card]');
  var none = document.querySelector('[data-no-code]');
  var value = document.querySelector('[data-code]');
  var copy = document.querySelector('[data-copy]');
  var open = document.querySelector('[data-open]');
  if (!card || !value) return;

  var pretty = code.slice(0, 3) + ' ' + code.slice(3);
  value.textContent = pretty;
  card.hidden = false;
  if (none) none.hidden = true;
  if (open) open.href = 'presence://circles/join?code=' + code;

  if (copy) {
    copy.addEventListener('click', function () {
      var done = function () {
        copy.textContent = 'Código copiado';
        setTimeout(function () {
          copy.textContent = 'Copiar código';
        }, 2500);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(pretty).then(done, function () {});
      }
    });
  }
})();
