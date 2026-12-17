// Shared by every public page: theme switch, header, menu, back-to-top and the service status
// dot in the footer. No dependencies, no trackers. Without JavaScript the page stays usable.
(function () {
  'use strict';
  var root = document.documentElement;
  // Where the uptime monitor publishes its files (status.json, history.json, incidents.json).
  // This is the only place that names it: change it here if the files move to another host.
  var STATUS_BASE = 'https://getpresenceapp.com/estado-data/';
  window.PRESENCE_STATUS_BASE = STATUS_BASE;
  var KEY = 'presence-theme';
  var dark = window.matchMedia('(prefers-color-scheme: dark)');
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function all(sel, ctx) {
    return Array.prototype.slice.call((ctx || document).querySelectorAll(sel));
  }
  // Loads an image and decodes it off the main thread, so swapping it in shows it at once.
  // With a srcset, `width` (CSS px) picks the same copy the image on the page would show.
  function loadDecoded(url, srcset, width) {
    var im = new Image();
    im.decoding = 'async';
    if (srcset && width) {
      im.sizes = Math.ceil(width) + 'px';
      im.srcset = srcset;
    }
    im.src = url;
    var p = im.decode
      ? im.decode()
      : new Promise(function (r, e) {
          im.onload = r;
          im.onerror = e;
        });
    return p.then(function () {
      return im;
    });
  }
  window.PRESENCE_LOAD_DECODED = loadDecoded;

  // Theme: "system" follows the phone or computer; "light" and "dark" are remembered.
  function saved() {
    try {
      var t = localStorage.getItem(KEY);
      return t === 'light' || t === 'dark' ? t : 'system';
    } catch (e) {
      return 'system';
    }
  }
  function apply(choice, waits) {
    var theme = choice === 'system' ? (dark.matches ? 'dark' : 'light') : choice;
    root.setAttribute('data-theme', theme);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0f1429' : '#f6f6fb');
    all('[data-set-theme]').forEach(function (b) {
      b.setAttribute(
        'aria-checked',
        b.getAttribute('data-set-theme') === choice ? 'true' : 'false',
      );
    });
    all('[data-theme-toggle]').forEach(function (b) {
      b.setAttribute(
        'aria-label',
        theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro',
      );
    });
    var ev = new CustomEvent('presence:theme', { detail: theme });
    // Listeners hand back what must be ready before the new theme shows (the art of the new
    // theme, decoded), so the whole page changes at once.
    ev.waitUntil = function (p) {
      if (waits && p) waits.push(p);
    };
    document.dispatchEvent(ev);
  }
  // Waits for the listeners, but never longer than a moment: a slow network must not hold the page.
  function settle(waits) {
    if (!waits.length) return Promise.resolve();
    return Promise.race([
      Promise.all(waits).catch(function () {}),
      new Promise(function (r) {
        setTimeout(r, 900);
      }),
    ]);
  }
  function choose(choice) {
    try {
      if (choice === 'system') localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, choice);
    } catch (e) {}
    // One cross-fade of the whole page, done by the compositor from two snapshots: the style
    // changes once instead of animating every element, and the art of the new theme is already
    // decoded when the fade starts.
    if (document.startViewTransition && !still) {
      document.startViewTransition(function () {
        var waits = [];
        apply(choice, waits);
        return settle(waits);
      });
    } else {
      apply(choice);
    }
  }
  all('[data-theme-toggle]').forEach(function (b) {
    b.addEventListener('click', function () {
      choose(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
    });
  });
  all('[data-set-theme]').forEach(function (b) {
    b.addEventListener('click', function () {
      choose(b.getAttribute('data-set-theme'));
    });
  });
  var onSystem = function () {
    if (saved() === 'system') apply('system');
  };
  if (dark.addEventListener) dark.addEventListener('change', onSystem);
  else if (dark.addListener) dark.addListener(onSystem);
  apply(saved());

  // Connection: a quiet notice while the device is offline, and one more when it is back. Pages
  // listen to presence:online to load again what failed (status, versions, art).
  var toast = null;
  var toastTimer = null;
  function notice(text, ok) {
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'net-toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      toast.appendChild(document.createElement('i'));
      toast.appendChild(document.createElement('span'));
      document.body.appendChild(toast);
      // Let the first frame place it off screen, so it slides in.
      void toast.offsetWidth;
    }
    clearTimeout(toastTimer);
    toast.classList.toggle('ok', !!ok);
    toast.lastChild.textContent = text;
    toast.classList.add('show');
    if (ok) {
      toastTimer = setTimeout(function () {
        toast.classList.remove('show');
      }, 2600);
    }
  }
  window.addEventListener('offline', function () {
    notice('Sin conexión. Ves lo último que se cargó.');
  });
  window.addEventListener('online', function () {
    notice('Conexión recuperada', true);
    if (window.PRESENCE_ART_FILL) {
      all('[data-art]:not(.has-art)').forEach(window.PRESENCE_ART_FILL);
    }
    document.dispatchEvent(new CustomEvent('presence:online'));
  });
  if (navigator.onLine === false) notice('Sin conexión. Ves lo último que se cargó.');

  // Animations run only where they can be seen: a section, card or story out of view pauses its
  // loops (nothing visible changes, and the phone stops repainting what nobody sees).
  if ('IntersectionObserver' in window) {
    var zones = all('main > section, .site-footer, [data-tile], [data-story]');
    var zio = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          e.target.classList.toggle('anim-off', !e.isIntersecting);
        });
      },
      { rootMargin: '12% 0px' },
    );
    zones.forEach(function (z) {
      zio.observe(z);
    });
  }

  // Header: solid once you scroll; on small screens the links open as a menu under the bar.
  var header = document.querySelector('[data-header]');
  var menuBtn = header && header.querySelector('.menu-btn');
  function setMenu(open) {
    if (!header) return;
    header.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.setAttribute('aria-label', open ? 'Cerrar el menú' : 'Abrir el menú');
    document.body.style.overflow = open ? 'hidden' : '';
  }
  if (menuBtn) {
    menuBtn.addEventListener('click', function () {
      setMenu(!header.classList.contains('open'));
    });
    // A tap on the dimmed page around the menu closes it.
    header.addEventListener('click', function (e) {
      if (e.target === header && header.classList.contains('open')) setMenu(false);
    });
    all('.main-nav a', header).forEach(function (a) {
      a.addEventListener('click', function () {
        setMenu(false);
      });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && header.classList.contains('open')) {
        setMenu(false);
        menuBtn.focus();
      }
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 900 && header.classList.contains('open')) setMenu(false);
    });
  }

  // The pill under the nav: follows the pointer and rests on the current page or section.
  var nav = header && header.querySelector('.main-nav');
  var ink = nav && nav.querySelector('.nav-ink');
  var links = nav ? all(':scope > a', nav) : [];
  function inkTo(a) {
    if (!ink) return;
    if (!a || window.innerWidth <= 900) {
      ink.style.opacity = '0';
      return;
    }
    ink.style.width = a.offsetWidth + 'px';
    ink.style.transform = 'translateX(' + a.offsetLeft + 'px)';
    ink.style.opacity = '1';
  }
  function resting() {
    return (
      links.filter(function (a) {
        return a.classList.contains('on');
      })[0] ||
      links.filter(function (a) {
        return a.getAttribute('aria-current') === 'page';
      })[0]
    );
  }
  links.forEach(function (a) {
    a.addEventListener('pointerenter', function () {
      inkTo(a);
    });
  });
  if (nav) {
    nav.addEventListener('pointerleave', function () {
      inkTo(resting());
    });
    window.addEventListener('resize', function () {
      inkTo(resting());
    });
    if (document.fonts && document.fonts.ready)
      document.fonts.ready.then(function () {
        inkTo(resting());
      });
    inkTo(resting());
  }

  // On the home page, the link of the section you are reading lights up.
  var spies = links
    .map(function (a) {
      var id = a.getAttribute('data-spy');
      var target = id && document.getElementById(id);
      return target ? { a: a, el: target } : null;
    })
    .filter(Boolean);
  if (spies.length && 'IntersectionObserver' in window) {
    var visible = {};
    var spy = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          visible[e.target.id] = e.isIntersecting;
        });
        var current = null;
        spies.forEach(function (s) {
          if (visible[s.el.id]) current = s;
        });
        links.forEach(function (a) {
          a.classList.toggle('on', !!current && a === current.a);
        });
        inkTo(resting());
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    spies.forEach(function (s) {
      spy.observe(s.el);
    });
  }

  // Back to top, with a ring that fills as you scroll.
  var top = document.querySelector('[data-to-top]');
  all('a[href="#top"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
      var skip = document.querySelector('.skip');
      if (skip) skip.focus({ preventScroll: true });
    });
  });
  var ticking = false;
  function frame() {
    ticking = false;
    var y = window.scrollY || window.pageYOffset;
    var max = root.scrollHeight - window.innerHeight;
    if (header) header.classList.toggle('scrolled', y > 8);
    if (top) {
      top.classList.toggle('show', y > window.innerHeight * 0.8);
      top.style.setProperty('--p', max > 0 ? Math.min(1, y / max).toFixed(4) : 0);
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

  // Footer: the status dot shows what the status page shows (same data, same 30-minute rule).
  var statusLink = document.querySelector('[data-status-link]');
  if (statusLink && window.fetch) {
    var TITLES = {
      operational: 'Todo funciona',
      degraded: 'Algunos servicios fallan',
      outage: 'Presence no está disponible',
    };
    fetch(STATUS_BASE + 'status.json?t=' + Date.now())
      .then(function (r) {
        return r.ok ? r.json() : Promise.reject();
      })
      .then(function (s) {
        var fresh = s && Date.now() - Date.parse(s.updated_at) < 30 * 60000;
        var state = fresh && TITLES[s.overall] ? s.overall : 'unknown';
        statusLink.setAttribute('data-state', state);
        if (TITLES[state]) statusLink.lastElementChild.textContent = TITLES[state];
      })
      .catch(function () {});
  }
  // The other theme's logo (lazy, so it did not load with the page) is fetched once the page is
  // idle, so switching themes shows it at once.
  window.addEventListener('load', function () {
    (window.requestIdleCallback || setTimeout)(function () {
      var seen = {};
      all('img.logo-light, img.logo-dark').forEach(function (img) {
        var key = img.getAttribute('src') + ' ' + img.getAttribute('sizes');
        if (img.complete && img.naturalWidth) return;
        if (seen[key]) return;
        seen[key] = true;
        // Same srcset and sizes, so the copy fetched is the one the logo will show.
        var im = new Image();
        im.setAttribute('fetchpriority', 'low');
        if (img.srcset) {
          im.sizes = img.getAttribute('sizes');
          im.srcset = img.srcset;
        }
        im.src = img.getAttribute('src');
      });
    });
  });
  // Footer: the pin art (when it exists in art.json) and the rising particles.
  var footArt = document.querySelector('[data-foot-art]');
  if (footArt && window.fetch) {
    var artBase = footArt.getAttribute('data-art-base') || '';
    var inline = window.PRESENCE_ART && window.PRESENCE_ART[footArt.getAttribute('data-foot-art')];
    (inline
      ? Promise.resolve({
          slots: {
            pin: {
              light: inline[0],
              dark: inline[1],
              alt: inline[2],
              width: inline[3],
              height: inline[4],
              lightSet: inline[5],
              darkSet: inline[6],
              sizes: inline[7],
            },
          },
        })
      : fetch(artBase + 'art.json', { cache: 'no-cache' }).then(function (r) {
          return r.ok ? r.json() : Promise.reject();
        })
    )
      .then(function (m) {
        var a =
          m && m.slots && (inline ? m.slots.pin : m.slots[footArt.getAttribute('data-foot-art')]);
        if (!a || !a.light) return;
        var img = document.createElement('img');
        img.alt = a.alt || '';
        if (a.width) img.width = a.width;
        if (a.height) img.height = a.height;
        img.loading = 'lazy';
        img.decoding = 'async';
        img.addEventListener('load', function () {
          footArt.classList.add('has-art');
        });
        // On the home page the inline art list also gives the smaller copies (srcset).
        var want = function () {
          var dk = root.getAttribute('data-theme') === 'dark' && a.dark;
          return [artBase + (dk ? a.dark : a.light), (dk ? a.darkSet : a.lightSet) || ''];
        };
        var put = function (next) {
          if (next[1]) img.srcset = next[1];
          img.setAttribute('src', next[0]);
        };
        if (a.sizes) img.sizes = 'auto, ' + a.sizes;
        footArt.appendChild(img);
        put(want());
        document.addEventListener('presence:theme', function (ev) {
          var next = want();
          if (img.getAttribute('src') === next[0]) return;
          if (!img.complete || !img.naturalWidth) return put(next);
          var ready = loadDecoded(next[0], next[1], img.getBoundingClientRect().width).then(
            function () {
              put(next);
            },
          );
          if (ev.waitUntil) ev.waitUntil(ready);
        });
      })
      .catch(function () {});
  }
  var footFx = document.querySelector('.foot-fx');
  if (footFx && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var seed = 11;
    var rnd = function () {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    var cols = ['#8b7bff', '#ff8fa8', '#5fe0b4', '#ffc766', '#6d5dfc', '#7cc4ff'];
    var kinds = ['', '', 'sp', 'sp', 'rg'];
    var out = '';
    for (var n = 0; n < 22; n++) {
      var k = kinds[n % kinds.length];
      var size = k === 'rg' ? 16 + rnd() * 18 : k === 'sp' ? 9 + rnd() * 10 : 4 + rnd() * 6;
      out +=
        '<i class="ff ' +
        k +
        '" style="--x:' +
        (rnd() * 98).toFixed(1) +
        '%;--y:' +
        (rnd() * 55).toFixed(1) +
        '%;--s:' +
        size.toFixed(1) +
        'px;--c:' +
        cols[Math.floor(rnd() * cols.length)] +
        ';--d:' +
        (7 + rnd() * 7).toFixed(1) +
        's;--dl:-' +
        (rnd() * 12).toFixed(1) +
        's;--o:' +
        (0.35 + rnd() * 0.45).toFixed(2) +
        '"></i>';
    }
    footFx.innerHTML = out;
  }
})();
