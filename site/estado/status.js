// Status page: reads the data the Uptime workflow stores in the status-data branch and the
// incidents (GitHub issues labelled "incidente"). No build step, no dependencies.
(function () {
  'use strict';
  var REPO = 'Melvin-Ortiz/presence';
  var DATA = 'https://raw.githubusercontent.com/' + REPO + '/status-data/';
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

  function getJson(url) {
    return fetch(url + (url.indexOf('?') < 0 ? '?' : '&') + 't=' + Date.now()).then(function (r) {
      if (!r.ok) throw new Error(String(r.status));
      return r.json();
    });
  }

  function renderOverall(status) {
    var state = 'unknown';
    if (status && Date.now() - Date.parse(status.updated_at) < 30 * 60000) state = status.overall;
    var box = document.getElementById('overall');
    box.className = 'banner ' + state;
    document.getElementById('overall-title').textContent = TITLES[state];
    document.getElementById('overall-sub').textContent = SUBS[state];
    if (status) {
      document.getElementById('updated').textContent =
        'Última comprobación: ' + fmtDate(status.updated_at);
    }
  }

  function renderParts(status, history) {
    var list = document.getElementById('parts');
    list.textContent = '';
    var comps = (status && status.components) || {};
    ORDER.forEach(function (id) {
      var c = comps[id];
      if (!c) return;
      var li = el('li', 'part');
      var head = el('div', 'part-head');
      var name = el('div');
      name.appendChild(el('b', null, c.name));
      name.appendChild(el('span', 'muted', ' · ' + c.description));
      head.appendChild(name);
      var down = c.state === 'down';
      var badge = el('span', 'badge ' + (down ? 'down' : 'up'), down ? 'Caído' : 'Funciona');
      head.appendChild(badge);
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
      var foot = el('div', 'part-foot muted');
      foot.appendChild(el('span', null, 'Hace 90 días'));
      foot.appendChild(el('span', null, pctText));
      foot.appendChild(el('span', null, 'Hoy'));
      li.appendChild(foot);
      list.appendChild(li);
    });
    if (!list.children.length) list.appendChild(el('li', 'muted', 'Aún no hay datos.'));
  }

  function renderIncidents(issues) {
    var list = document.getElementById('incidents');
    list.textContent = '';
    if (!issues.length) {
      list.appendChild(el('li', 'muted', 'Sin incidentes en los últimos 90 días.'));
      return;
    }
    issues.forEach(function (it) {
      var li = el('li', 'incident ' + (it.state === 'open' ? 'open' : 'closed'));
      var a = el('a', null, it.title);
      a.href = it.html_url;
      li.appendChild(a);
      var meta =
        it.state === 'open'
          ? 'En curso desde ' + fmtDate(it.created_at)
          : fmtDate(it.created_at) + ' · duró ' + duration(minutes(it.created_at, it.closed_at));
      li.appendChild(el('div', 'muted', meta));
      list.appendChild(li);
    });
  }

  function load() {
    var since = new Date(Date.now() - DAYS * 86400000).toISOString();
    Promise.all([
      getJson(DATA + 'status.json').catch(function () {
        return null;
      }),
      getJson(DATA + 'history.json').catch(function () {
        return {};
      }),
    ]).then(function (res) {
      renderOverall(res[0]);
      renderParts(res[0], res[1]);
    });
    getJson(
      'https://api.github.com/repos/' +
        REPO +
        '/issues?labels=incidente&state=all&per_page=20&since=' +
        since,
    )
      .then(renderIncidents)
      .catch(function () {
        var list = document.getElementById('incidents');
        list.textContent = '';
        list.appendChild(el('li', 'muted', 'No se pudo cargar el historial.'));
      });
  }

  load();
  setInterval(load, 60000);
})();
