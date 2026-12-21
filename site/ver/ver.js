// Live location page (site/ver/). Someone without the app opens the link a Presence user
// shared; the token travels after "#", so it never reaches any server log but Supabase's.
// shared_location() returns the owner's first name, look and live point only while the link
// lasts. New positions arrive over Realtime the moment the phone sends them (topic 'link:' plus
// the SHA-256 of the token, which only a holder of the link can name), and the pin glides
// between them as in the app. A slower request every few seconds is the safety net.
// Built to keep working when something fails: without the map library or WebGL the card and
// "Cómo llegar" still work, and without connection it keeps the last point and says so.
const MAPLIBRE = 'https://unpkg.com/maplibre-gl@6.22.0/dist/maplibre-gl.mjs';
const SUPABASE = 'https://unpkg.com/@supabase/supabase-js@2.120.0/dist/umd/supabase.js';
const CONFIG = window.PRESENCE_LIVE || {};
const LIGHT = 'https://tiles.openfreemap.org/styles/liberty';
const DARK = 'dark-style.json';
/** Safety net while Realtime is connected (pause, end of the link, a missed message). */
const POLL_LIVE_MS = 15000;
/** Without Realtime (blocked, still connecting): ask this often instead. */
const POLL_MS = 3000;
const TIMEOUT_MS = 10000;
/** Older than this, the point may be stale: the phone may have no signal. */
const OLD_MS = 10 * 60000;
/** Over this, the position is approximate (Wi-Fi or cell towers), as in the app. */
const APPROX_M = 50;
/** Faster than this the person is in a vehicle. */
const VEHICLE_MPS = 7;

const $ = (id) => document.getElementById(id);
const card = $('card');
const title = $('title');
const sub = $('sub');
const avatar = $('avatar');
const badgeText = $('badge-text');
const facts = $('facts');
const directions = $('directions');
const shareBtn = $('share');
const followBtn = $('follow');
const bothBtn = $('both');
const fullBtn = $('fullscreen');
const toast = $('toast');

let maplibregl = null;
let map = null;
let marker = null;
let meMarker = null;
/** Last answer from the server (a row, or null once the link ended). */
let row;
let offline = false;
let timer = null;
let channel = null;
let realtimeOn = false;
let following = true;
let me = null;
let meWatch = null;
/** Where the pin is drawn now, and the glide in progress. */
let shown = null;
let glide = null;
let lastFixAt = 0;
let avatars = null;

/** The token, even if a messaging app added a dot or a space around it. */
function readToken() {
  const m = decodeURIComponent(location.hash).match(/[0-9a-f]{64}/i);
  return m ? m[0].toLowerCase() : null;
}
let token = readToken();

const BADGES = {
  live: 'En vivo',
  'live stale': 'Última ubicación',
  paused: 'En pausa',
  ended: 'Terminó',
  error: 'Sin conexión',
  loading: 'Cargando',
};

function show(state, heading, text) {
  card.className = 'live-card ' + state;
  badgeText.textContent = BADGES[state] || '';
  title.textContent = heading;
  sub.textContent = text || '';
  const live = state === 'live' || state === 'live stale';
  directions.hidden = !live;
  followBtn.hidden = !live || !map;
  bothBtn.hidden = !live || !map || !('geolocation' in navigator);
  if (!live) facts.hidden = true;
  sheetHeight();
}

function clock(iso) {
  return new Date(iso).toLocaleTimeString('es', { hour: 'numeric', minute: '2-digit' });
}

function ago(iso) {
  const s = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 1000));
  if (s < 60) return 'hace un momento';
  const m = Math.round(s / 60);
  if (m < 60) return 'hace ' + m + ' min';
  return 'hace ' + Math.round(m / 60) + ' h';
}

function meters(a, b) {
  const rad = Math.PI / 180;
  const dLat = (b[1] - a[1]) * rad;
  const dLng = (b[0] - a[0]) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * rad) * Math.cos(b[1] * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.min(1, Math.sqrt(h)));
}

function distanceText(m) {
  if (m < 1000) return Math.max(10, Math.round(m / 10) * 10) + ' m';
  return (m / 1000).toFixed(m < 10000 ? 1 : 0).replace('.', ',') + ' km';
}

function accuracyText(m) {
  return m >= 1000
    ? '±' + (m / 1000).toFixed(1).replace('.', ',') + ' km'
    : '±' + Math.round(m) + ' m';
}

// ---------------------------------------------------------------------------------------------
// Colors and avatar, as the app draws them (src/ui/color.ts ringStops, src/ui/components Avatar)
// ---------------------------------------------------------------------------------------------
function parse(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(hex, target, k) {
  const a = parse(hex);
  const b = parse(target);
  if (!a || !b) return hex;
  return (
    '#' +
    a
      .map((v, i) => Math.round(v + (b[i] - v) * k))
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

/** The ring in the person's color, or grey when the position is old, paused or ended. */
function paintColors(el, color, off = false) {
  const c = off ? '#8B93A7' : parse(color) ? color : '#4F46E5';
  el.style.setProperty('--c1', mix(c, '#ffffff', 0.45));
  el.style.setProperty('--c2', c);
  el.style.setProperty('--c3', mix(c, '#000000', 0.28));
}

async function loadAvatars() {
  if (avatars) return avatars;
  try {
    const res = await fetch('avatars.json', { cache: 'force-cache' });
    avatars = res.ok ? await res.json() : {};
  } catch {
    avatars = {};
  }
  return avatars;
}

function paintFace(face, r) {
  const color = parse(r.color) ? r.color : '#4F46E5';
  const art = r.avatar_emoji && avatars && avatars[r.avatar_emoji];
  face.className = face.className.replace(/\s*emoji/, '');
  face.textContent = '';
  face.style.backgroundImage = '';
  if (r.avatar_url && /^https:\/\//.test(r.avatar_url)) {
    face.style.backgroundImage = 'url("' + r.avatar_url.replace(/"/g, '%22') + '")';
    return;
  }
  if (art) {
    face.style.setProperty('--f1', art.bg ? art.bg[0] : mix(color, '#ffffff', 0.18));
    face.style.setProperty('--f2', art.bg ? art.bg[1] : mix(color, '#000000', 0.12));
    face.style.backgroundImage =
      'url("../img/avatars/' +
      encodeURIComponent(art.f) +
      '"), linear-gradient(135deg, var(--f1), var(--f2))';
    return;
  }
  face.style.setProperty('--f1', mix(color, '#ffffff', 0.18));
  face.style.setProperty('--f2', mix(color, '#000000', 0.12));
  if (r.avatar_emoji && !r.avatar_emoji.startsWith('av:')) {
    face.className += ' emoji';
    face.textContent = r.avatar_emoji;
  } else {
    face.textContent = r.initials || (r.display_name || '?').slice(0, 1).toUpperCase();
  }
}

// ---------------------------------------------------------------------------------------------
// Map
// ---------------------------------------------------------------------------------------------
function circle(lng, lat, m) {
  const points = [];
  const dLat = m / 111320;
  const dLng = dLat / Math.cos((lat * Math.PI) / 180);
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * 2 * Math.PI;
    points.push([lng + dLng * Math.cos(a), lat + dLat * Math.sin(a)]);
  }
  return { type: 'Feature', geometry: { type: 'Polygon', coordinates: [points] }, properties: {} };
}

const CAR =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 16V11l2-5h10l2 5v5M3.5 16h17M7 19v-3M17 19v-3M7.5 12.5h.01M16.5 12.5h.01"/></svg>';
const WALK =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="13" cy="4.5" r="1.8"/><path d="m9.5 21 2-6 3 3V22M8 12l3-4 3 2 3 1M11 8l-1.5 5 2 2"/></svg>';

function makePin() {
  const el = document.createElement('div');
  el.className = 'live-pin';
  el.innerHTML =
    '<span class="pin-pulse"></span><span class="pin-tail"></span><span class="pin-ring"><span class="pin-gap"><span class="pin-face"></span></span></span><span class="pin-ground"></span><span class="pin-badge" hidden></span>';
  return el;
}

async function loadMap() {
  try {
    maplibregl = await import(MAPLIBRE);
    const dark = document.documentElement.getAttribute('data-theme') === 'dark';
    map = new maplibregl.Map({
      container: 'map',
      style: dark ? DARK : LIGHT,
      center: [-70.69, 19.45],
      zoom: 2,
      attributionControl: { compact: true },
    });
    // Moving the map by hand stops following, as in the app; "Seguir" turns it back on.
    map.on('dragstart', () => setFollow(false));
    sheetHeight();
    // On the first style and again after a theme change (setStyle drops sources and layers).
    map.on('style.load', () => {
      $('map').classList.add('map-ready');
      addLayers();
      if (shown) place(shown);
      draw();
    });
    render();
    draw();
  } catch {
    // No map (old browser, no WebGL, blocked CDN): the card and "Cómo llegar" are enough.
    map = null;
    $('map').classList.add('no-map');
  }
}

function addLayers() {
  const empty = { type: 'FeatureCollection', features: [] };
  if (!map.getSource('accuracy')) map.addSource('accuracy', { type: 'geojson', data: empty });
  if (!map.getLayer('accuracy-fill'))
    map.addLayer({
      id: 'accuracy-fill',
      type: 'fill',
      source: 'accuracy',
      paint: { 'fill-color': ['get', 'color'], 'fill-opacity': 0.14 },
    });
  if (!map.getLayer('accuracy-line'))
    map.addLayer({
      id: 'accuracy-line',
      type: 'line',
      source: 'accuracy',
      paint: { 'line-color': ['get', 'color'], 'line-width': 1.5, 'line-opacity': 0.6 },
    });
  if (!map.getSource('between')) map.addSource('between', { type: 'geojson', data: empty });
  if (!map.getLayer('between'))
    map.addLayer({
      id: 'between',
      type: 'line',
      source: 'between',
      layout: { 'line-cap': 'round' },
      paint: { 'line-color': '#1a73e8', 'line-width': 3, 'line-dasharray': [1.5, 1.5] },
    });
}

/** Glides the pin from where it is drawn to the new point, at the pace the fixes arrive. */
function moveTo(target) {
  const now = performance.now();
  if (!shown) {
    shown = target;
    place(target);
    return;
  }
  const gap = lastFixAt ? now - lastFixAt : 0;
  lastFixAt = now;
  const far = meters(shown, target) > 2000;
  const duration =
    far || matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 0
      : Math.min(3000, Math.max(400, gap));
  const from = shown;
  const start = now;
  if (glide) cancelAnimationFrame(glide);
  const step = (t) => {
    const k = duration ? Math.min(1, (t - start) / duration) : 1;
    shown = [from[0] + (target[0] - from[0]) * k, from[1] + (target[1] - from[1]) * k];
    place(shown);
    glide = k < 1 ? requestAnimationFrame(step) : null;
  };
  glide = requestAnimationFrame(step);
}

function place(at) {
  if (!map || !marker) return;
  marker.setLngLat(at);
  const src = map.getSource && map.getSource('accuracy');
  if (src) {
    const acc = row && row.accuracy_m;
    src.setData(
      acc > APPROX_M
        ? {
            type: 'FeatureCollection',
            features: [
              { ...circle(at[0], at[1], acc), properties: { color: row.color || '#4F46E5' } },
            ],
          }
        : { type: 'FeatureCollection', features: [] },
    );
  }
  between();
  if (following) map.jumpTo({ center: me ? map.getCenter() : at });
}

/** Puts the last point on the map, if there is a map and a point. */
function draw() {
  if (!map || !row || row.lat == null || row.lng == null || row.paused) return;
  const at = [row.lng, row.lat];
  if (!marker) {
    marker = new maplibregl.Marker({ element: makePin(), anchor: 'bottom' })
      .setLngLat(at)
      .addTo(map);
    // An approximate position opens wide enough to show its whole ring.
    const acc = row.accuracy_m || 0;
    map.jumpTo({
      center: at,
      zoom: acc > APPROX_M ? Math.max(11, 16 - Math.log2(acc / APPROX_M)) : 16,
    });
  }
  const el = marker.getElement();
  paintColors(el, row.color, Date.now() - Date.parse(row.recorded_at) > OLD_MS);
  paintFace(el.querySelector('.pin-face'), row);
  const old = Date.now() - Date.parse(row.recorded_at) > OLD_MS;
  el.classList.toggle('live', !old && !offline);
  el.classList.toggle('off', old);
  const badge = el.querySelector('.pin-badge');
  const speed = row.speed_mps || 0;
  badge.hidden = old || speed < 1;
  badge.innerHTML = speed >= VEHICLE_MPS ? CAR : speed >= 1 ? WALK : '';
  moveTo(at);
}

function between() {
  if (!map) return;
  const src = map.getSource && map.getSource('between');
  if (!src) return;
  src.setData(
    me && shown
      ? {
          type: 'Feature',
          properties: {},
          geometry: { type: 'LineString', coordinates: [me, shown] },
        }
      : { type: 'FeatureCollection', features: [] },
  );
}

function setFollow(on) {
  following = on;
  followBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
  if (on && map && shown) {
    if (me) fitBoth();
    else map.easeTo({ center: shown, zoom: Math.max(map.getZoom(), 15) });
  }
}

function fitBoth() {
  if (!map || !me || !shown) return;
  const b = new maplibregl.LngLatBounds(me, me).extend(shown);
  const sheet = window.innerWidth >= 900 ? 0 : sheetPx();
  map.fitBounds(b, {
    padding: { top: 90, bottom: sheet + 40, left: 50, right: 80 },
    maxZoom: 16,
    duration: 600,
  });
}

// ---------------------------------------------------------------------------------------------
// Card
// ---------------------------------------------------------------------------------------------
function render() {
  if (row === undefined) {
    if (offline)
      show(
        'error',
        'No pudimos cargar la ubicación',
        'Revisa tu conexión. Lo intentamos de nuevo solo.',
      );
    return;
  }
  if (row === null || Date.parse(row.expires_at) <= Date.now()) {
    stop();
    show('ended', 'Este enlace ya terminó', 'Pídele a quien te lo mandó que comparta uno nuevo.');
    avatar.querySelector('.face').textContent = '⏱️';
    if (marker) marker.getElement().classList.add('off');
    return;
  }
  const name = row.display_name || 'Alguien';
  paintColors(avatar, row.color);
  paintFace(avatar.querySelector('.face'), row);
  const until = 'Hasta las ' + clock(row.expires_at) + '.';
  if (row.paused || row.lat == null || row.lng == null) {
    show('paused', name, 'Pausó su ubicación. La verás cuando la vuelva a activar. ' + until);
    paintColors(avatar, null, true);
    if (marker) marker.getElement().classList.add('off');
    return;
  }
  const old = Date.now() - Date.parse(row.recorded_at) > OLD_MS;
  const when = old
    ? 'Última ubicación ' + ago(row.recorded_at) + '. Puede que su teléfono no tenga señal.'
    : 'Actualizada ' + ago(row.recorded_at) + '.';
  const net = offline ? ' Sin conexión: mostramos lo último que recibimos.' : '';
  show(offline || old ? 'live stale' : 'live', name, when + net + ' ' + until);
  paintColors(avatar, row.color, old);
  directions.href = 'https://www.google.com/maps/dir/?api=1&destination=' + row.lat + ',' + row.lng;
  renderFacts(old);
}

function renderFacts(old) {
  const items = [];
  const speed = row.speed_mps || 0;
  if (!old && speed >= VEHICLE_MPS)
    items.push(['En vehículo · ' + Math.round(speed * 3.6) + ' km/h', '']);
  else if (!old && speed >= 1) items.push(['Caminando', '']);
  if (row.accuracy_m > APPROX_M)
    items.push(['Ubicación aproximada (' + accuracyText(row.accuracy_m) + ')', 'warn']);
  if (me) items.push(['A ' + distanceText(meters(me, [row.lng, row.lat])) + ' de ti', '']);
  facts.replaceChildren(
    ...items.map(([text, cls]) => {
      const li = document.createElement('li');
      li.textContent = text;
      if (cls) li.className = cls;
      return li;
    }),
  );
  facts.hidden = items.length === 0;
  sheetHeight();
}

function sheetPx() {
  return Math.round(card.getBoundingClientRect().height);
}
function sheetHeight() {
  const h = sheetPx();
  document.documentElement.style.setProperty('--sheet-h', h + 'px');
  // The map centers in the part the sheet leaves free (below it on phones, beside it on wide).
  if (map) {
    const wide = window.innerWidth >= 900;
    map.setPadding({ top: 60, bottom: wide ? 0 : h, left: wide ? 420 : 0, right: 0 });
  }
}
window.addEventListener('resize', sheetHeight);

// ---------------------------------------------------------------------------------------------
// Data: one request now and then, and Realtime for every move
// ---------------------------------------------------------------------------------------------
async function load() {
  const abort = new AbortController();
  const late = setTimeout(() => abort.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(CONFIG.url + '/rest/v1/rpc/shared_location', {
      method: 'POST',
      headers: {
        apikey: CONFIG.key,
        Authorization: 'Bearer ' + CONFIG.key,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ link: token }),
      cache: 'no-store',
      signal: abort.signal,
    });
    if (!res.ok) throw new Error(String(res.status));
    const rows = await res.json();
    const next = Array.isArray(rows) && rows[0] ? rows[0] : null;
    // Realtime may have brought a newer point than this answer: keep the newest.
    if (
      next &&
      row &&
      row.recorded_at &&
      next.recorded_at &&
      Date.parse(next.recorded_at) < Date.parse(row.recorded_at)
    ) {
      next.lat = row.lat;
      next.lng = row.lng;
      next.accuracy_m = row.accuracy_m;
      next.speed_mps = row.speed_mps;
      next.heading = row.heading;
      next.recorded_at = row.recorded_at;
    }
    row = next;
    offline = false;
  } catch {
    offline = true;
  } finally {
    clearTimeout(late);
  }
  render();
  draw();
}

/** A position pushed by the phone: drawn at once. */
function onLocation(p) {
  if (!row || row.paused || !p || p.lat == null) return;
  if (row.recorded_at && Date.parse(p.recorded_at) <= Date.parse(row.recorded_at)) return;
  row = { ...row, ...p };
  offline = false;
  render();
  draw();
}

async function topicFor(t) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
  return 'link:' + [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.crossOrigin = 'anonymous';
    s.onload = resolve;
    s.onerror = reject;
    document.head.appendChild(s);
  });
}

async function connect() {
  try {
    if (!crypto.subtle) return;
    if (!window.supabase) await loadScript(SUPABASE);
    const client = window.supabase.createClient(CONFIG.url, CONFIG.key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    const topic = await topicFor(token);
    channel = client
      .channel(topic, { config: { private: true } })
      .on('broadcast', { event: 'location' }, (msg) => onLocation(msg.payload))
      .subscribe((status) => {
        const on = status === 'SUBSCRIBED';
        if (on !== realtimeOn) {
          realtimeOn = on;
          schedule();
          if (on) load();
        }
      });
  } catch {
    // Realtime unavailable (blocked script, old browser): the regular requests carry on.
  }
}

function schedule() {
  if (timer) clearInterval(timer);
  timer = setInterval(
    () => {
      if (document.hidden) render();
      else load();
    },
    realtimeOn ? POLL_LIVE_MS : POLL_MS,
  );
}

function stop() {
  if (timer) clearInterval(timer);
  timer = null;
  if (channel) channel.unsubscribe();
  channel = null;
  realtimeOn = false;
}

async function begin() {
  stop();
  row = undefined;
  offline = false;
  if (!token) {
    show('ended', 'Este enlace no es válido', 'Revisa que lo hayas copiado completo.');
    avatar.querySelector('.face').textContent = '🔗';
    return;
  }
  if (!CONFIG.url || !CONFIG.key) {
    show('error', 'Esta página no está disponible ahora', 'Inténtalo más tarde.');
    return;
  }
  await loadAvatars();
  load();
  schedule();
  connect();
}

// ---------------------------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------------------------
followBtn.addEventListener('click', () => setFollow(!following));

bothBtn.addEventListener('click', () => {
  if (meWatch != null) {
    navigator.geolocation.clearWatch(meWatch);
    meWatch = null;
    me = null;
    if (meMarker) meMarker.remove();
    meMarker = null;
    bothBtn.setAttribute('aria-pressed', 'false');
    between();
    if (row) renderFacts(false);
    setFollow(true);
    return;
  }
  bothBtn.setAttribute('aria-pressed', 'true');
  let first = true;
  meWatch = navigator.geolocation.watchPosition(
    (p) => {
      me = [p.coords.longitude, p.coords.latitude];
      if (map) {
        if (!meMarker) {
          const dot = document.createElement('div');
          dot.className = 'me-dot';
          dot.setAttribute('aria-label', 'Tú');
          meMarker = new maplibregl.Marker({ element: dot }).setLngLat(me).addTo(map);
        } else meMarker.setLngLat(me);
      }
      between();
      if (row) renderFacts(Date.now() - Date.parse(row.recorded_at) > OLD_MS);
      if (first) {
        first = false;
        following = false;
        followBtn.setAttribute('aria-pressed', 'false');
        fitBoth();
      }
    },
    () => {
      bothBtn.setAttribute('aria-pressed', 'false');
      meWatch = null;
      say('No pudimos ver dónde estás. Revisa el permiso de ubicación del navegador.');
    },
    { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 },
  );
});

function say(text) {
  toast.textContent = text;
  toast.hidden = false;
  sheetHeight();
  clearTimeout(say.t);
  say.t = setTimeout(() => {
    toast.hidden = true;
    sheetHeight();
  }, 3500);
}

shareBtn.hidden = false;
shareBtn.addEventListener('click', async () => {
  const data = { title: 'Ubicación compartida · Presence', url: location.href };
  try {
    if (navigator.share) {
      await navigator.share(data);
      return;
    }
    await navigator.clipboard.writeText(location.href);
    say('Enlace copiado.');
  } catch (e) {
    if (e && e.name === 'AbortError') return;
    say('No pudimos copiar el enlace.');
  }
});

const root = document.documentElement;
if (root.requestFullscreen) {
  fullBtn.hidden = false;
  fullBtn.addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined);
    else root.requestFullscreen().catch(() => undefined);
  });
  document.addEventListener('fullscreenchange', () => {
    root.classList.toggle('is-fullscreen', !!document.fullscreenElement);
    fullBtn.setAttribute(
      'aria-label',
      document.fullscreenElement ? 'Salir de pantalla completa' : 'Pantalla completa',
    );
  });
}

// The theme changes the map style too.
document.addEventListener('presence:theme', (e) => {
  if (map) map.setStyle(e.detail === 'dark' ? DARK : LIGHT);
});

// Back to the tab or back online: ask at once instead of waiting for the next turn.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && timer) load();
});
window.addEventListener('online', () => {
  if (timer) load();
});
window.addEventListener('hashchange', () => {
  token = readToken();
  begin();
});

begin();
loadMap();
sheetHeight();
