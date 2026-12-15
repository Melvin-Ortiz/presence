// Landing page behaviour. No dependencies, no trackers. Everything is optional: without
// JavaScript the page shows its content, the first scene of the story and the drawings.
(function () {
  'use strict';
  var root = document.documentElement;
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var canObserve = 'IntersectionObserver' in window;
  function all(sel, ctx) {
    return Array.prototype.slice.call((ctx || document).querySelectorAll(sel));
  }

  // Art slots: pieces listed in art.json replace the drawings that stand in for them. Each
  // piece can have a dark version, swapped in when the page theme changes.
  var artSlots = [];
  function theme() {
    return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }
  function paintArt() {
    artSlots.forEach(function (s) {
      var want = theme() === 'dark' && s.art.dark ? s.art.dark : s.art.light;
      if (s.img.getAttribute('src') !== want) s.img.setAttribute('src', want);
      s.el.style.setProperty('--art', 'url("' + want + '")');
    });
  }
  document.addEventListener('presence:theme', paintArt);
  fetch('art.json')
    .then(function (r) {
      return r.ok ? r.json() : Promise.reject();
    })
    .then(function (manifest) {
      var slots = (manifest && manifest.slots) || {};
      all('[data-art]').forEach(function (el) {
        var a = slots[el.getAttribute('data-art')];
        if (!a || !a.light) return;
        var img = document.createElement('img');
        img.alt = a.alt || '';
        if (a.width) img.width = a.width;
        if (a.height) img.height = a.height;
        img.decoding = 'async';
        if (!el.classList.contains('hero-backdrop') && !el.classList.contains('hero-main'))
          img.loading = 'lazy';
        img.addEventListener('load', function () {
          el.classList.add('has-art');
        });
        artSlots.push({ el: el, img: img, art: a });
        el.appendChild(img);
      });
      paintArt();
    })
    .catch(function () {});

  // Reveal on scroll
  var reveals = all('.reveal');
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

  // Story: the chapter nearest the middle of the screen decides the scene and the caption
  var stage = document.querySelector('.stage');
  var chapters = all('.chapter');
  var dots = all('.stage .dots li');
  var pill = document.querySelector('.cap-pill');
  function setScene(n, cap) {
    if (!stage || stage.getAttribute('data-scene') === String(n)) return;
    stage.setAttribute('data-scene', n);
    dots.forEach(function (d, i) {
      d.classList.toggle('on', i === n - 1);
    });
    if (pill && cap) {
      pill.classList.add('swap');
      setTimeout(function () {
        pill.firstElementChild.textContent = cap;
        pill.classList.remove('swap');
      }, 220);
    }
  }
  if (stage && canObserve) {
    var co = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          chapters.forEach(function (c) {
            c.classList.toggle('on', c === e.target);
          });
          setScene(Number(e.target.getAttribute('data-scene')), e.target.getAttribute('data-cap'));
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

  // Statement: the words fill in while you scroll through it
  var statement = document.querySelector('[data-statement]');
  var words = all('.sw');
  ['tuyos', 'elijas.'].forEach(function (w) {
    words.forEach(function (el) {
      if (el.textContent === w) el.classList.add('pop');
    });
  });
  function paintStatement() {
    if (!statement) return;
    if (still) {
      words.forEach(function (w) {
        w.classList.add('lit');
      });
      return;
    }
    var r = statement.getBoundingClientRect();
    var span = r.height - window.innerHeight;
    var p = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 1;
    var n = Math.round(p * 1.12 * words.length);
    words.forEach(function (w, i) {
      w.classList.toggle('lit', i < n);
    });
  }

  // Pause deck: pause yourself and see what your circle sees
  var deck = document.querySelector('[data-deck]');
  if (deck) {
    var sw = deck.querySelector('.switch');
    var lab = deck.querySelector('.switch .lab');
    var opts = all('.opts button', deck);
    var note = deck.querySelector('.deck-note');
    var seen = deck.querySelector('.seen-note');
    var cur = opts.filter(function (o) {
      return o.classList.contains('on');
    })[0];
    var paintDeck = function () {
      var on = sw.getAttribute('aria-checked') === 'true';
      deck.setAttribute('data-paused', on ? 'true' : 'false');
      lab.textContent = on ? 'Reanudar' : 'Pausar';
      deck.style.setProperty('--v', cur.getAttribute('data-v'));
      seen.textContent = on ? 'Ya no te ven' : 'Te ven';
      if (!on) {
        note.textContent = 'Tu círculo te ve en tiempo real.';
        return;
      }
      var h = cur.getAttribute('data-h');
      if (h === 'm') note.textContent = 'Nadie te ve hasta mañana. Los chats siguen activos.';
      else if (h === 'x')
        note.textContent = 'Nadie te ve hasta que la quites. Los chats siguen activos.';
      else {
        var t = new Date(Date.now() + Number(h) * 3600000).toLocaleTimeString('es', {
          hour: 'numeric',
          minute: '2-digit',
        });
        note.textContent = 'Vuelves a aparecer a las ' + t + '. Los chats siguen activos.';
      }
    };
    sw.addEventListener('click', function () {
      sw.setAttribute(
        'aria-checked',
        sw.getAttribute('aria-checked') === 'true' ? 'false' : 'true',
      );
      paintDeck();
    });
    opts.forEach(function (b) {
      b.addEventListener('click', function () {
        opts.forEach(function (o) {
          o.classList.remove('on');
          o.setAttribute('aria-pressed', 'false');
        });
        b.classList.add('on');
        b.setAttribute('aria-pressed', 'true');
        cur = b;
        sw.setAttribute('aria-checked', 'true');
        paintDeck();
      });
    });
    paintDeck();

    // History scrubber: only the last 7 days exist
    var range = deck.querySelector('.h-range input');
    var dayEl = deck.querySelector('.h-day');
    var trails = all('.dt', deck);
    var hmap = deck.querySelector('.h-map');
    var paintDay = function () {
      var d = Number(range.value);
      dayEl.textContent = d === 0 ? 'Hoy' : d === 1 ? 'Ayer' : 'Hace ' + d + ' días';
      var gone = d > 6;
      hmap.setAttribute('data-empty', gone ? 'true' : 'false');
      trails.forEach(function (t) {
        t.classList.toggle('on', !gone && Number(t.getAttribute('data-d')) === d);
      });
    };
    range.addEventListener('input', paintDay);
    paintDay();
  }

  // Install: Android / iPhone
  var inst = document.querySelector('.install-copy');
  if (inst) {
    var tabs = all('.seg button', inst);
    var device = document.querySelector('.device');
    var pick = function (os) {
      inst.setAttribute('data-os', os);
      tabs.forEach(function (t) {
        t.setAttribute('aria-selected', t.getAttribute('data-os') === os ? 'true' : 'false');
      });
      if (device) {
        device.classList.toggle('os-ios', os === 'ios');
        device.classList.toggle('os-android', os !== 'ios');
      }
    };
    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        pick(t.getAttribute('data-os'));
      });
    });
  }

  // Hero: the map turns toward the pointer, but only while it is over the map and the margin
  // around it (the stage), never over the whole section. Without a pointer it sways slowly.
  var stageEl = document.querySelector('[data-tilt]');
  if (stageEl && !still) {
    var tx = 0;
    var ty = 0;
    var cx = 0;
    var cy = 0;
    var over = false;
    var running = false;
    var visible = true;
    var t0 = performance.now();
    var tick = function (now) {
      if (!running) return;
      if (!over) {
        var t = (now - t0) / 1000;
        tx = Math.sin(t * 0.55) * 0.34;
        ty = Math.cos(t * 0.42) * 0.22 - 0.04;
      }
      cx += (tx - cx) * 0.075;
      cy += (ty - cy) * 0.075;
      stageEl.style.setProperty('--rx', cx.toFixed(4));
      stageEl.style.setProperty('--ry', cy.toFixed(4));
      requestAnimationFrame(tick);
    };
    var go = function () {
      if (!running && visible && !document.hidden) {
        running = true;
        requestAnimationFrame(tick);
      }
    };
    var halt = function () {
      running = false;
    };
    if (fine) {
      stageEl.addEventListener('pointermove', function (e) {
        var r = stageEl.getBoundingClientRect();
        over = true;
        tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
        ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2));
      });
      stageEl.addEventListener('pointerleave', function () {
        over = false;
        t0 = performance.now() - (Math.asin(Math.max(-1, Math.min(1, tx / 0.34))) * 1000) / 0.55;
      });
    }
    if (canObserve) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        if (visible) go();
        else halt();
      }).observe(stageEl);
    }
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) halt();
      else go();
    });
    go();
  }
  if (fine && !still) {
    all('.mag').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        var x = (e.clientX - (r.left + r.width / 2)) * 0.18;
        var y = (e.clientY - (r.top + r.height / 2)) * 0.28;
        b.style.translate = x.toFixed(1) + 'px ' + y.toFixed(1) + 'px';
      });
      b.addEventListener('pointerleave', function () {
        b.style.translate = '';
      });
    });
  }

  // Statement, one frame per scroll
  var ticking = false;
  function frame() {
    ticking = false;
    paintStatement();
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
  window.addEventListener('resize', frame);
  frame();
})();
