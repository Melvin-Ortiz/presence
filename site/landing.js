// Landing page behaviour: reveal on scroll, the sticky story map, the pause dial, the progress bar
// and a light parallax. No dependencies, no trackers. Everything is optional: without JavaScript
// the page shows its content and the first scene of the story.
(function () {
  'use strict';
  var root = document.documentElement;
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var canObserve = 'IntersectionObserver' in window;

  // Reveal on scroll
  var reveals = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  if (canObserve && !still) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            e.target.classList.add('in');
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: '0px 0px -6% 0px' },
    );
    reveals.forEach(function (el) {
      io.observe(el);
    });
  } else {
    reveals.forEach(function (el) {
      el.classList.add('in');
    });
  }

  // Story: the chapter nearest the middle of the screen decides the scene
  var stage = document.querySelector('.stage');
  var chapters = Array.prototype.slice.call(document.querySelectorAll('.chapter'));
  var dots = Array.prototype.slice.call(document.querySelectorAll('.stage .dots li'));
  function setScene(n) {
    if (!stage || stage.getAttribute('data-scene') === String(n)) return;
    stage.setAttribute('data-scene', n);
    dots.forEach(function (d, i) {
      d.classList.toggle('on', i === n - 1);
    });
  }
  if (stage && canObserve) {
    var co = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          chapters.forEach(function (c) {
            c.classList.toggle('on', c === e.target);
          });
          setScene(Number(e.target.getAttribute('data-scene')));
        });
      },
      { rootMargin: '-45% 0px -45% 0px' },
    );
    chapters.forEach(function (c) {
      co.observe(c);
    });
  } else {
    chapters.forEach(function (c) {
      c.classList.add('on');
    });
  }

  // Pause dial
  var dial = document.querySelector('.dial');
  var opts = document.querySelectorAll('.opts button');
  if (dial && opts.length) {
    var big = dial.querySelector('.dial-text strong');
    var small = dial.querySelector('.dial-text span');
    var arc = dial.querySelector('.arc');
    arc.style.setProperty('--v', '0.33');
    Array.prototype.forEach.call(opts, function (b) {
      b.addEventListener('click', function () {
        Array.prototype.forEach.call(opts, function (o) {
          o.classList.remove('on');
          o.setAttribute('aria-pressed', 'false');
        });
        b.classList.add('on');
        b.setAttribute('aria-pressed', 'true');
        arc.style.setProperty('--v', b.getAttribute('data-v'));
        big.textContent = b.getAttribute('data-t');
        small.textContent = 'sin que nadie te vea';
      });
    });
  }

  // Progress bar and parallax
  var bar = document.querySelector('.progress');
  var layers = Array.prototype.slice.call(document.querySelectorAll('[data-parallax]'));
  var ticking = false;
  function frame() {
    ticking = false;
    var y = window.scrollY || window.pageYOffset;
    var max = root.scrollHeight - window.innerHeight;
    if (bar && max > 0) bar.style.setProperty('--p', Math.min(1, y / max).toFixed(4));
    if (!still && y < window.innerHeight * 1.5) {
      layers.forEach(function (el) {
        var k = Number(el.getAttribute('data-parallax')) || 0;
        el.style.transform = 'translate3d(0,' + (y * k).toFixed(1) + 'px,0)';
      });
    }
  }
  window.addEventListener(
    'scroll',
    function () {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(frame);
      }
    },
    { passive: true },
  );
  frame();
})();
