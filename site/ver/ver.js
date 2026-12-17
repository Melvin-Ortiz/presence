// Live location page (site/ver/). Someone without the app opens the link a Presence user
// shared; the token travels after "#", so it never reaches any server log but Supabase's.
// shared_location() returns the owner's first name and live point only while the link lasts.
// Built to keep working when something fails: without the map library or WebGL the card and
// "Cómo llegar" still work, and without connection it keeps the last point and says so.
const MAPLIBRE = 'https://unpkg.com/maplibre-gl@6.22.0/dist/maplibre-gl.mjs';
const CONFIG = window.PRESENCE_LIVE || {};
const LIGHT = 'https://tiles.openfreemap.org/styles/liberty';
const DARK = 'dark-style.json';
const POLL_MS = 5000;
const TIMEOUT_MS = 10000;
/** Older than this, the point may be stale: the phone may have no signal. */
const OLD_MS = 10 * 60000;

const card = document.getElementById('card');
const title = document.getElementById('title');
const sub = document.getElementById('sub');
const avatar = document.getElementById('avatar');
const badgeText = document.getElementById('badge-text');
const directions = document.getElementById('directions');

let maplibregl = null;
let map = null;
let marker = null;
let centered = false;
/** Last answer from the server (a row, or null once the link ended). */
let row;
let offline = false;
let timer = null;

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
  if (state !== 'live') directions.hidden = true;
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

function circle(lng, lat, meters) {
  const points = [];
  const dLat = meters / 111320;
  const dLng = dLat / Math.cos((lat * Math.PI) / 180);
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * 2 * Math.PI;
    points.push([lng + dLng * Math.cos(a), lat + dLat * Math.sin(a)]);
  }
  return { type: 'Feature', geometry: { type: 'Polygon', coordinates: [points] }, properties: {} };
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
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    map.on('load', () => {
      document.getElementById('map').classList.add('map-ready');
      map.addSource('accuracy', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
      map.addLayer({
        id: 'accuracy',
        type: 'fill',
        source: 'accuracy',
        paint: { 'fill-color': '#4f46e5', 'fill-opacity': 0.14 },
      });
      paint();
    });
    paint();
  } catch {
    // No map (old browser, no WebGL, blocked CDN): the card and "Cómo llegar" are enough.
    map = null;
    document.getElementById('map').classList.add('no-map');
  }
}

/** Puts the last point on the map, if there is a map and a point. */
function paint() {
  if (!map || !row || row.lat == null || row.lng == null || row.paused) return;
  const at = [row.lng, row.lat];
  if (!marker) {
    const pin = document.createElement('div');
    pin.className = 'live-pin';
    marker = new maplibregl.Marker({ element: pin }).setLngLat(at).addTo(map);
  }
  marker.getElement().textContent = row.avatar_emoji || '🙂';
  if (row.color) marker.getElement().style.borderColor = row.color;
  marker.setLngLat(at);
  const src = map.getSource && map.getSource('accuracy');
  if (src) src.setData(circle(row.lng, row.lat, Math.max(5, row.accuracy_m || 0)));
  if (!centered) {
    map.jumpTo({ center: at, zoom: 16 });
    centered = true;
  } else if (!map.getBounds().contains(at)) {
    map.easeTo({ center: at });
  }
}

/** Draws the card from the last answer; also run every few seconds so "hace…" stays true. */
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
    avatar.textContent = '⏱️';
    avatar.style.borderColor = '';
    return;
  }
  const name = row.display_name || 'Alguien';
  avatar.textContent = row.avatar_emoji || '🙂';
  avatar.style.borderColor = row.color || '';
  const until = 'Hasta las ' + clock(row.expires_at) + '.';
  if (row.paused || row.lat == null || row.lng == null) {
    show(
      'paused',
      name + ' pausó su ubicación',
      'Verás dónde está cuando la vuelva a activar. ' + until,
    );
    return;
  }
  const old = Date.now() - Date.parse(row.recorded_at) > OLD_MS;
  const when = old
    ? 'Última ubicación ' + ago(row.recorded_at) + '; puede que su teléfono no tenga señal.'
    : 'Actualizada ' + ago(row.recorded_at) + '.';
  const net = offline ? ' Sin conexión: mostramos lo último que recibimos.' : '';
  show(offline || old ? 'live stale' : 'live', 'Ubicación de ' + name, when + net + ' ' + until);
  directions.hidden = false;
  directions.href = 'https://www.google.com/maps/dir/?api=1&destination=' + row.lat + ',' + row.lng;
}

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
    row = Array.isArray(rows) && rows[0] ? rows[0] : null;
    offline = false;
  } catch {
    offline = true;
  } finally {
    clearTimeout(late);
  }
  render();
  paint();
}

function stop() {
  if (timer) clearInterval(timer);
  timer = null;
}

function begin() {
  stop();
  row = undefined;
  offline = false;
  if (!token) {
    show('ended', 'Este enlace no es válido', 'Revisa que lo hayas copiado completo.');
    avatar.textContent = '🔗';
    return;
  }
  if (!CONFIG.url || !CONFIG.key) {
    show('error', 'Esta página no está disponible ahora', 'Inténtalo más tarde.');
    return;
  }
  load();
  timer = setInterval(() => {
    if (document.hidden) render();
    else load();
  }, POLL_MS);
}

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
