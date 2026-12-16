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
        if (
          !el.classList.contains('hero-backdrop') &&
          !el.classList.contains('hero-main') &&
          !el.classList.contains('tile-base') &&
          !el.classList.contains('tile-over')
        )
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

  // Story: the scroll position inside the tall section picks the chapter; the section stays pinned
  var run = document.querySelector('[data-story]');
  if (run) {
    var sStage = run.querySelector('.story-stage');
    var scene = run.querySelector('.stage');
    var panels = all('.pn', run);
    var railBtns = all('.srail button', run);
    var numCol = run.querySelector('.sn-col');
    var pill = run.querySelector('.cap-pill');
    var N = panels.length;
    var cur = 0;
    var pinned = document.documentElement.classList.contains('js');
    var setStep = function (i) {
      if (i === cur) return;
      cur = i;
      var n = i + 1;
      sStage.setAttribute('data-s', n);
      scene.setAttribute('data-scene', n);
      run.style.setProperty('--si', i);
      if (numCol) numCol.style.setProperty('--si', i);
      panels.forEach(function (p, k) {
        p.classList.toggle('on', k === i);
      });
      railBtns.forEach(function (b, k) {
        b.classList.toggle('on', k === i);
      });
      if (pill) {
        pill.classList.add('swap');
        var cap = panels[i].getAttribute('data-cap');
        setTimeout(function () {
          pill.firstElementChild.textContent = cap;
          pill.classList.remove('swap');
        }, 220);
      }
    };
    var ticking = false;
    var update = function () {
      ticking = false;
      var r = run.getBoundingClientRect();
      var total = Math.max(1, run.offsetHeight - window.innerHeight);
      var p = Math.min(1, Math.max(0, -r.top / total));
      run.style.setProperty('--sp', p.toFixed(4));
      setStep(Math.min(N - 1, Math.floor(p * N * 0.999)));
    };
    cur = -1;
    if (pinned) {
      window.addEventListener(
        'scroll',
        function () {
          if (!ticking) {
            ticking = true;
            requestAnimationFrame(update);
          }
        },
        { passive: true },
      );
      window.addEventListener('resize', update);
      update();
      railBtns.forEach(function (b, k) {
        b.addEventListener('click', function () {
          var total = run.offsetHeight - window.innerHeight;
          var top = run.getBoundingClientRect().top + window.scrollY;
          window.scrollTo({
            top: top + ((k + 0.5) / N) * total,
            behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
          });
        });
      });
    }
  }

  // Promise tiles: a soft light follows the pointer inside each one
  var glintHues = ['#a78bfa', '#ec4899', '#38bdf8', '#fbbf24'];
  all('[data-tile]').forEach(function (t) {
    var last = 0;
    t.addEventListener('pointermove', function (e) {
      var r = t.getBoundingClientRect();
      var x = e.clientX - r.left;
      var y = e.clientY - r.top;
      t.style.setProperty('--mx', x + 'px');
      t.style.setProperty('--my', y + 'px');
      var now = performance.now();
      if (still || e.pointerType !== 'mouse' || now - last < 70) return;
      last = now;
      var g = document.createElement('i');
      g.className = 'glint';
      g.style.left = x + 'px';
      g.style.top = y + 'px';
      g.style.setProperty('--c', glintHues[Math.floor(Math.random() * glintHues.length)]);
      g.style.setProperty('--dx', (Math.random() * 30 - 15).toFixed(0) + 'px');
      g.style.setProperty('--dy', (10 + Math.random() * 22).toFixed(0) + 'px');
      t.appendChild(g);
      setTimeout(function () {
        g.remove();
      }, 900);
    });
  });

  // Pause deck: pause yourself and see what your circle sees
  var deck = document.querySelector('[data-deck]');
  if (deck) {
    var sw = deck.querySelector('.switch');
    var lab = deck.querySelector('.switch .lab');
    var opts = all('.opts button', deck);
    var note = deck.querySelector('.deck-note');
    var seen = deck.querySelector('.seen-note');
    var curOpt = opts.filter(function (o) {
      return o.classList.contains('on');
    })[0];
    var paintDeck = function () {
      var on = sw.getAttribute('aria-checked') === 'true';
      deck.setAttribute('data-paused', on ? 'true' : 'false');
      lab.textContent = on ? 'Reanudar' : 'Pausar';
      deck.style.setProperty('--v', curOpt.getAttribute('data-v'));
      seen.textContent = on ? 'Ya no te ven' : 'Te ven';
      if (!on) {
        note.textContent = 'Tu círculo te ve en tiempo real.';
        return;
      }
      var h = curOpt.getAttribute('data-h');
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
        curOpt = b;
        sw.setAttribute('aria-checked', 'true');
        paintDeck();
      });
    });
    paintDeck();
  }

  // History scrubber: only the last 7 days exist
  var hist = document.querySelector('[data-history]');
  if (hist) {
    var range = hist.querySelector('.h-range input');
    var dayEls = all('.h-day', hist);
    var trails = all('.dt', hist);
    var hmap = hist.querySelector('.h-map');
    var hpin = hist.querySelector('.hpin');
    var log = hist.querySelector('[data-hlog]');
    var HLOG = [
      {
        km: '12,4 km',
        out: '5 h 10 min',
        s: [
          ['7:45', 'Casa'],
          ['8:20', 'Colegio'],
          ['16:10', 'Parque'],
          ['18:05', 'Casa'],
        ],
      },
      {
        km: '9,8 km',
        out: '4 h 35 min',
        s: [
          ['8:00', 'Casa'],
          ['8:35', 'Colegio'],
          ['15:40', 'Tienda'],
          ['17:20', 'Casa'],
        ],
      },
      {
        km: '15,1 km',
        out: '6 h 20 min',
        s: [
          ['9:10', 'Casa'],
          ['10:00', 'Parque'],
          ['13:30', 'Restaurante'],
          ['17:45', 'Casa'],
        ],
      },
      {
        km: '7,3 km',
        out: '3 h 50 min',
        s: [
          ['7:50', 'Casa'],
          ['8:25', 'Colegio'],
          ['14:15', 'Casa'],
        ],
      },
      {
        km: '11,6 km',
        out: '5 h 40 min',
        s: [
          ['8:05', 'Casa'],
          ['8:40', 'Colegio'],
          ['16:30', 'Gimnasio'],
          ['19:10', 'Casa'],
        ],
      },
      {
        km: '6,2 km',
        out: '2 h 55 min',
        s: [
          ['10:30', 'Casa'],
          ['11:10', 'Tienda'],
          ['12:00', 'Casa'],
        ],
      },
      {
        km: '18,9 km',
        out: '7 h 05 min',
        s: [
          ['9:20', 'Casa'],
          ['10:15', 'Parque'],
          ['14:00', 'Restaurante'],
          ['18:30', 'Casa'],
        ],
      },
    ];
    var paintLog = function (d) {
      if (!log) return;
      log.textContent = '';
      var item = HLOG[d];
      if (!item) return;
      var stats = document.createElement('ul');
      stats.className = 'h-stats';
      [
        [String(item.s.length), 'paradas'],
        [item.km, 'recorridos'],
        [item.out, 'fuera de casa'],
      ].forEach(function (x) {
        var li = document.createElement('li');
        var b = document.createElement('b');
        b.textContent = x[0];
        var sp = document.createElement('span');
        sp.textContent = x[1];
        li.appendChild(b);
        li.appendChild(sp);
        stats.appendChild(li);
      });
      var stops = document.createElement('ol');
      stops.className = 'h-stops';
      var n = 0;
      item.s.forEach(function (x) {
        var li = document.createElement('li');
        if (x[1] === 'Casa') li.className = 'home';
        else li.setAttribute('data-n', String(++n));
        var t = document.createElement('time');
        t.textContent = x[0];
        var nm = document.createElement('span');
        nm.textContent = x[1];
        li.appendChild(t);
        li.appendChild(nm);
        stops.appendChild(li);
      });
      log.appendChild(stats);
      log.appendChild(stops);
    };
    var paintDay = function () {
      var d = Number(range.value);
      paintLog(d);
      var label = d === 0 ? 'Hoy' : d === 1 ? 'Ayer' : 'Hace ' + d + ' días';
      dayEls.forEach(function (el) {
        el.textContent = label;
      });
      var gone = d > 6;
      hmap.setAttribute('data-empty', gone ? 'true' : 'false');
      if (cardSub && HLOG[d]) {
        cardSub.textContent = HLOG[d].s.length + ' paradas · ' + HLOG[d].km;
      }
      all('.dstop', hist).forEach(function (g) {
        g.classList.toggle('on', !gone && Number(g.getAttribute('data-d')) === d);
      });
      trails.forEach(function (t) {
        var on = !gone && Number(t.getAttribute('data-d')) === d;
        t.classList.toggle('on', on);
        if (on) walk(t);
      });
    };
    var cardSub = hist.querySelector('.h-card span');
    var walkId = 0;
    var setPin = function (pt) {
      hpin.style.transform = 'translate(' + pt.x + 'px,' + pt.y + 'px)';
    };
    // The pin follows the day's route and ends at home, in step with the line.
    var walk = function (path) {
      var len = path.getTotalLength();
      var id = ++walkId;
      if (still) {
        setPin(path.getPointAtLength(len));
        return;
      }
      var t0 = null;
      var dur = 1100;
      var step = function (now) {
        if (id !== walkId) return;
        if (t0 === null) t0 = now;
        var k = Math.min(1, (now - t0) / dur);
        var e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        setPin(path.getPointAtLength(len * e));
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    range.addEventListener('input', paintDay);
    paintDay();
  }

  // Install: Android / iPhone
  var inst = document.querySelector('.install-copy');
  if (inst) {
    var tabs = all('.seg button', inst);
    var device = document.querySelector('.device');
    var istage = document.querySelector('.inst-stage');
    var pick = function (os) {
      inst.setAttribute('data-os', os);
      tabs.forEach(function (t) {
        t.setAttribute('aria-selected', t.getAttribute('data-os') === os ? 'true' : 'false');
      });
      if (istage) istage.setAttribute('data-os', os);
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
        tx = Math.sin(t * 0.3) * 0.34;
        ty = Math.cos(t * 0.23) * 0.22 - 0.04;
      }
      cx += (tx - cx) * 0.04;
      cy += (ty - cy) * 0.04;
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
        t0 = performance.now() - (Math.asin(Math.max(-1, Math.min(1, tx / 0.34))) * 1000) / 0.3;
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

  // FAQ: opening a question closes the one that was open, with a soft animation.
  /* Cierre: partículas que flotan (determinista, sin azar entre cargas) */
  (function () {
    var box = document.querySelector('.final-fx');
    if (!box || still) return;
    var seed = 7;
    function rnd() {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    }
    var colors = ['#8b7bff', '#ff8fa8', '#5fe0b4', '#ffc766', '#6d5dfc', '#7cc4ff'];
    var kinds = ['dot', 'dot', 'spark', 'spark', 'ring', 'pin'];
    var html = '';
    for (var i = 0; i < 36; i++) {
      var k = kinds[i % kinds.length];
      var size =
        k === 'dot'
          ? 5 + rnd() * 7
          : k === 'ring'
            ? 22 + rnd() * 26
            : k === 'pin'
              ? 12 + rnd() * 6
              : 12 + rnd() * 14;
      html +=
        '<i class="fx ' +
        k +
        '" style="--x:' +
        (rnd() * 98).toFixed(1) +
        '%;--y:' +
        (8 + rnd() * 86).toFixed(1) +
        '%;--s:' +
        size.toFixed(1) +
        'px;--c:' +
        colors[Math.floor(rnd() * colors.length)] +
        ';--d:' +
        (5 + rnd() * 6).toFixed(1) +
        's;--dl:-' +
        (rnd() * 9).toFixed(1) +
        's;--o:' +
        (0.45 + rnd() * 0.5).toFixed(2) +
        '"></i>';
    }
    box.innerHTML = html;
  })();

  function smoothAccordion(list, bodySel) {
    var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function run(d, opening) {
      var body = d.querySelector(bodySel);
      if (d._anim) d._anim.cancel();
      d._closing = false;
      if (!body || calm || !body.animate) {
        d.open = opening;
        return;
      }
      if (opening) d.open = true;
      else if (!d.open) return;
      var cs = getComputedStyle(body);
      var full = {
        height: cs.height,
        paddingTop: cs.paddingTop,
        paddingBottom: cs.paddingBottom,
        opacity: 1,
      };
      var none = { height: '0px', paddingTop: '0px', paddingBottom: '0px', opacity: 0 };
      body.style.overflow = 'hidden';
      d._closing = !opening;
      var anim = body.animate(opening ? [none, full] : [full, none], {
        duration: opening ? 380 : 300,
        easing: 'cubic-bezier(0.32, 0.72, 0.24, 1)',
      });
      d._anim = anim;
      anim.onfinish = function () {
        body.style.overflow = '';
        d._anim = null;
        d._closing = false;
        if (!opening) d.open = false;
      };
      anim.oncancel = function () {
        body.style.overflow = '';
      };
    }
    list.forEach(function (d) {
      var summary = d.querySelector('summary');
      if (!summary) return;
      summary.addEventListener('click', function (e) {
        e.preventDefault();
        var opening = !d.open || d._closing;
        if (opening) {
          list.forEach(function (o) {
            if (o !== d && o.open) run(o, false);
          });
        }
        run(d, opening);
      });
    });
  }
  smoothAccordion(all('.qcard'), '.q-body');
})();
