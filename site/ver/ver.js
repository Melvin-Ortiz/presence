// Live location page (site/ver/). Someone without the app opens the link a Presence user
// shared; the token travels after "#", so it never reaches any server log but Supabase's.
// shared_location() returns the owner's first name and live point only while the link lasts.
import * as maplibregl from 'https://unpkg.com/maplibre-gl@6.22.0/dist/maplibre-gl.mjs';

const CONFIG = window.PRESENCE_LIVE || {};
const LIGHT = 'https://tiles.openfreemap.org/styles/liberty';
const DARK = 'dark-style.json';
const POLL_MS = 5000;
const token = decodeURIComponent(location.hash.slice(1)).trim();

const card = document.getElementById('card');
const title = document.getElementById('title');
const sub = document.getElementById('sub');
const avatar = document.getElementById('avatar');
const directions = document.getElementById('directions');

let map = null;
let marker = null;
let centered = false;
let last = null;
let timer = null;

function show(state, heading, text) {
  card.className = 'live-card ' + state;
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

function ensureMap() {
  if (map) return map;
  const dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  map = new maplibregl.Map({
    container: 'map',
    style: dark ? DARK : LIGHT,
    center: [-70.69, 19.45],
    zoom: 2,
    attributionControl: { compact: true },
  });
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
  map.on('load', () => {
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
    if (last) place(last);
  });
  return map;
}

function place(row) {
  const m = ensureMap();
  const at = [row.lng, row.lat];
  if (!marker) {
    const pin = document.createElement('div');
    pin.className = 'live-pin';
    marker = new maplibregl.Marker({ element: pin }).setLngLat(at).addTo(m);
  }
  marker.getElement().textContent = row.avatar_emoji || '🙂';
  if (row.color) marker.getElement().style.borderColor = row.color;
  marker.setLngLat(at);
  const src = m.getSource && m.getSource('accuracy');
  if (src) src.setData(circle(row.lng, row.lat, Math.max(5, row.accuracy_m || 0)));
  if (!centered) {
    m.jumpTo({ center: at, zoom: 16 });
    centered = true;
  } else if (!m.getBounds().contains(at)) {
    m.easeTo({ center: at });
  }
}

function render(row) {
  if (!row) {
    stop();
    show('ended', 'Este enlace ya terminó', 'Pídele a quien te lo mandó que comparta uno nuevo.');
    avatar.textContent = '⏱️';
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
  last = row;
  show('live', 'Ubicación de ' + name, 'Actualizada ' + ago(row.recorded_at) + '. ' + until);
  directions.hidden = false;
  directions.href = 'https://www.google.com/maps/dir/?api=1&destination=' + row.lat + ',' + row.lng;
  place(row);
}

async function load() {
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
    });
    if (!res.ok) throw new Error(String(res.status));
    const rows = await res.json();
    render(rows[0]);
  } catch {
    if (!last)
      show(
        'error',
        'No pudimos cargar la ubicación',
        'Revisa tu conexión. Lo intentamos de nuevo solo.',
      );
  }
}

function stop() {
  if (timer) clearInterval(timer);
  timer = null;
}

function start() {
  if (!/^[0-9a-f]{64}$/.test(token)) {
    show('ended', 'Este enlace no es válido', 'Revisa que lo hayas copiado completo.');
    avatar.textContent = '🔗';
    return;
  }
  if (!CONFIG.url || !CONFIG.key) {
    show('error', 'Esta página no está disponible ahora', 'Inténtalo más tarde.');
    return;
  }
  ensureMap();
  load();
  timer = setInterval(() => {
    if (!document.hidden) load();
  }, POLL_MS);
}

start();
