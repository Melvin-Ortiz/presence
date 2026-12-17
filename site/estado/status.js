// Status page: reads the files the uptime monitor publishes (status, history, incidents) from
// the place named in presence.js. No GitHub API, no build step, no dependencies.
(function () {
  'use strict';
  var DATA = window.PRESENCE_STATUS_BASE || '';
  var DAYS = 90;
  var ORDER = ['api', 'auth', 'functions', 'map', 'push'];

  var TITLES = {
    operational: 'Todo funciona',
    degraded: 'Algunos servicios fallan',
    outage: 'Presence no está disponible',
    unknown: 'Sin datos recientes',
  };
  var SUBS = {
    operational: 'Revisamos cada 5 minutos desde fuera de nuestros servidores.',
    degraded: 'Ya lo sabemos y lo estamos revisando.',
    outage: 'Ya lo sabemos y lo estamos revisando. Tus datos están a salvo.',
    unknown: 'El monitor no informa desde hace más de 30 minutos.',
  };

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function byId(id) {
    return document.getElementById(id);
  }
  function fmtDate(iso) {
    return new Date(iso).toLocaleString('es', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  function minutes(from, to) {
    return Math.max(1, Math.round((Date.parse(to) - Date.parse(from)) / 60000));
  }
  function duration(min) {
    if (min < 60) return min + ' min';
    var h = Math.floor(min / 60);
    var m = min % 60;
    return h + ' h' + (m ? ' ' + m + ' min' : '');
  }
  // A file that is not there yet (HTTP error) means no data; a request that never got an answer
  // (no connection, or too slow) is told apart, so the page can say so and offer to try again.
  var NET = 'net';
  function getJson(file) {
    var abort = window.AbortController ? new AbortController() : null;
    var late = setTimeout(function () {
      if (abort) abort.abort();
    }, 12000);
    return fetch(DATA + file + '?t=' + Date.now(), abort ? { signal: abort.signal } : undefined)
      .then(
        function (r) {
          if (!r.ok) throw new Error(String(r.status));
          return r.json();
        },
        function () {
          throw new Error(NET);
        },
      )
      .then(
        function (v) {
          clearTimeout(late);
          return v;
        },
        function (e) {
          clearTimeout(late);
          throw e;
        },
      );
  }
  function settle(p, empty) {
    return p.then(
      function (v) {
        return { v: v };
      },
      function (e) {
        return { v: empty, net: e && e.message === NET };
      },
    );
  }
  function unskel() {
    ['updated', 'kpi-up', 'kpi-ok'].forEach(function (id) {
      byId(id).classList.remove('skel');
    });
    byId('parts').removeAttribute('aria-busy');
  }
  function retryBox(text) {
    var li = el('li', 'load-error');
    li.appendChild(el('span', null, text));
    var b = el('button', null, 'Reintentar');
    b.type = 'button';
    b.addEventListener('click', function () {
      b.disabled = true;
      b.textContent = 'Comprobando…';
      load();
    });
    li.appendChild(b);
    return li;
  }
  var loaded = false;

  function renderOverall(status) {
    var state = 'unknown';
    if (status && Date.now() - Date.parse(status.updated_at) < 30 * 60000) state = status.overall;
    byId('overall').className = 'st-banner ' + state;
    byId('overall-title').textContent = TITLES[state];
    byId('overall-sub').textContent = SUBS[state];
    byId('updated').textContent = status ? 'Comprobado ' + fmtDate(status.updated_at) : '—';
  }

  function renderKpis(status) {
    var comps = (status && status.components) || {};
    var ids = Object.keys(comps);
    var withData = ids.filter(function (id) {
      return comps[id].uptime_90d != null;
    });
    var avg = withData.length
      ? withData.reduce(function (a, id) {
          return a + comps[id].uptime_90d;
        }, 0) / withData.length
      : null;
    byId('kpi-up').textContent = avg == null ? '—' : Math.round(avg * 10) / 10 + ' %';
    var up = ids.filter(function (id) {
      return comps[id].state !== 'down';
    }).length;
    byId('kpi-ok').textContent = ids.length ? up + ' de ' + ids.length : '—';
  }

  function renderParts(status, history) {
    var list = byId('parts');
    list.textContent = '';
    var comps = (status && status.components) || {};
    ORDER.forEach(function (id) {
      var c = comps[id];
      if (!c) return;
      var li = el('li', 'st-part');
      var head = el('div', 'st-part-head');
      var name = el('div');
      name.appendChild(el('b', null, c.name));
      name.appendChild(el('span', 'muted', ' · ' + c.description));
      head.appendChild(name);
      var down = c.state === 'down';
      head.appendChild(
        el('span', 'st-badge ' + (down ? 'down' : 'up'), down ? 'Caído' : 'Funciona'),
      );
      li.appendChild(head);

      var bars = el('div', 'bars');
      bars.setAttribute('role', 'img');
      var days = history[id] || {};
      var today = new Date();
      for (var i = DAYS - 1; i >= 0; i--) {
        var d = new Date(
          Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - i),
        );
        var key = d.toISOString().slice(0, 10);
        var v = days[key];
        var cls = 'none';
        var tip = key + ': sin datos';
        if (v && v.total > 0) {
          var pct = v.up / v.total;
          cls = pct >= 0.99 ? 'up' : pct >= 0.9 ? 'partial' : 'down';
          tip = key + ': ' + Math.round(pct * 1000) / 10 + ' %';
        }
        var bar = el('i', 'bar ' + cls);
        bar.title = tip;
        bars.appendChild(bar);
      }
      var pctText = c.uptime_90d == null ? 'sin datos' : c.uptime_90d + ' % disponible';
      bars.setAttribute('aria-label', c.name + ', últimos 90 días: ' + pctText);
      li.appendChild(bars);
      var foot = el('div', 'st-part-foot');
      foot.appendChild(el('span', null, 'Hace 90 días'));
      foot.appendChild(el('span', null, pctText));
      foot.appendChild(el('span', null, 'Hoy'));
      li.appendChild(foot);
      list.appendChild(li);
    });
    if (!list.children.length) list.appendChild(el('li', 'muted', 'Aún no hay datos.'));
  }

  function renderIncidents(items, names) {
    var list = byId('incidents');
    list.textContent = '';
    var shown = (items || []).slice().reverse().slice(0, 12);
    if (!shown.length) {
      list.appendChild(el('li', 'muted', 'Sin incidentes en los últimos 90 días.'));
      return;
    }
    shown.forEach(function (it) {
      var open = !it.until;
      var li = el('li', 'st-incident ' + (open ? 'open' : 'closed'));
      li.appendChild(
        el('b', null, (names[it.id] || it.name || it.id) + (open ? ' · en curso' : '')),
      );
      li.appendChild(
        el(
          'span',
          null,
          open
            ? 'Desde ' + fmtDate(it.since)
            : fmtDate(it.since) + ' · duró ' + duration(minutes(it.since, it.until)),
        ),
      );
      list.appendChild(li);
    });
  }

  function load() {
    Promise.all([
      settle(getJson('status.json'), null),
      settle(getJson('history.json'), {}),
      settle(getJson('incidents.json'), null),
    ]).then(function (got) {
      // No answer at all: keep what is on screen if something loaded before, otherwise say so.
      if (got[0].net && got[1].net && got[2].net) {
        if (loaded) return;
        unskel();
        byId('overall').className = 'st-banner unknown';
        byId('overall-title').textContent = 'No pudimos comprobar el estado';
        byId('overall-sub').textContent =
          'Parece que no hay conexión o va muy lenta. Lo intentamos de nuevo solos.';
        byId('updated').textContent = '—';
        var parts = byId('parts');
        parts.textContent = '';
        parts.appendChild(retryBox('No se pudo cargar el estado de los servicios.'));
        var inc = byId('incidents');
        inc.textContent = '';
        inc.appendChild(el('li', 'muted', 'Se mostrarán al recuperar la conexión.'));
        return;
      }
      loaded = true;
      unskel();
      var res = [got[0].v, got[1].v, got[2].v];
      renderOverall(res[0]);
      renderKpis(res[0]);
      renderParts(res[0], res[1]);
      var names = {};
      var comps = (res[0] && res[0].components) || {};
      Object.keys(comps).forEach(function (id) {
        names[id] = comps[id].name;
      });
      if (res[2] === null) {
        var list = byId('incidents');
        list.textContent = '';
        list.appendChild(el('li', 'muted', 'Aún no hay incidentes registrados.'));
      } else {
        renderIncidents(res[2], names);
      }
    });
  }

  load();
  setInterval(load, 60000);
  document.addEventListener('presence:online', load);
})();
