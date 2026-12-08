// Builds src/features/map/dark-style.json from OpenFreeMap's "liberty" style.
// OpenFreeMap's own "dark" style is almost black and unreadable on phones, so the
// dark theme uses liberty's layers (same data, same labels) recolored to the app's
// navy palette. Run again only to pick up upstream changes:
//   node scripts/build-dark-map-style.mjs
import { writeFile } from 'node:fs/promises';

const SOURCE = 'https://tiles.openfreemap.org/styles/liberty';
const OUT = new URL('../src/features/map/dark-style.json', import.meta.url);

const C = {
  land: '#141C33',
  residential: 'rgba(32, 42, 74, 0.55)',
  park: '#14302E',
  wood: 'rgba(22, 58, 50, 0.75)',
  grass: '#173830',
  sport: '#183732',
  hospital: '#33203A',
  school: '#24284A',
  sand: '#2A2C35',
  ice: '#1E2B42',
  water: '#0B2A52',
  waterway: '#1F4C86',
  aeroway: '#1C2442',
  runway: '#2F3A5E',
  casing: '#0B1020',
  minor: '#2E3A60',
  path: '#3C4A70',
  secondary: '#46527E',
  primary: '#5C66A6',
  motorway: '#7F83E6',
  motorwayLink: '#6C71CF',
  rail: '#4B5679',
  building: '#1D2646',
  buildingLine: '#28325C',
  boundary: '#5E6A90',
  halo: '#0B1020',
  place: '#EEF1FA',
  placeMinor: '#C7CEE3',
  road: '#B3BCD6',
  poi: '#A3AEC8',
  transit: '#93B8EE',
  waterLabel: '#79A5E0',
};

/** Paint overrides by layer id; the first matching rule wins. */
const RULES = [
  [/^background$/, { 'background-color': C.land }],
  [/^natural_earth$/, { 'raster-opacity': 0.25, 'raster-brightness-max': 0.35 }],
  [/^park$/, { 'fill-color': C.park, 'fill-outline-color': C.park }],
  [/^park_outline$/, { 'line-color': '#1E4A40' }],
  [/^landuse_residential$/, { 'fill-color': C.residential }],
  [/^landcover_wood$/, { 'fill-color': C.wood }],
  [/^landcover_grass$/, { 'fill-color': C.grass }],
  [/^landcover_ice$/, { 'fill-color': C.ice }],
  [/^landuse_(pitch|track|cemetery)$/, { 'fill-color': C.sport }],
  [/^landuse_hospital$/, { 'fill-color': C.hospital }],
  [/^landuse_school$/, { 'fill-color': C.school }],
  [/^landcover_sand$/, { 'fill-color': C.sand }],
  [/^waterway_/, { 'line-color': C.waterway }],
  [/^water$/, { 'fill-color': C.water }],
  [/^aeroway_fill$/, { 'fill-color': C.aeroway }],
  [/^aeroway_(runway|taxiway)$/, { 'line-color': C.runway }],
  [/_casing$/, { 'line-color': C.casing }],
  [/rail(_hatching)?$/, { 'line-color': C.rail }],
  [/path_pedestrian$/, { 'line-color': C.path }],
  [/motorway_link$/, { 'line-color': C.motorwayLink }],
  [/motorway$/, { 'line-color': C.motorway }],
  [/trunk_primary$/, { 'line-color': C.primary }],
  [/(secondary_tertiary|_link)$/, { 'line-color': C.secondary }],
  [/(minor|service_track|street)$/, { 'line-color': C.minor }],
  [/^building$/, { 'fill-color': C.building, 'fill-outline-color': C.buildingLine }],
  [/^building-3d$/, { 'fill-extrusion-color': '#19213D', 'fill-extrusion-opacity': 0.7 }],
  // The pedestrian-area pattern is a light sprite; keep it as a faint texture.
  [/^road_area_pattern$/, { 'fill-opacity': 0.12 }],
  [/^boundary_/, { 'line-color': C.boundary }],
  [/^waterway_line_label$|^water_name_/, { 'text-color': C.waterLabel, 'text-halo-color': C.halo }],
  [/^poi_transit$/, { 'text-color': C.transit, 'text-halo-color': C.halo }],
  [/^(poi_|airport)/, { 'text-color': C.poi, 'text-halo-color': C.halo }],
  [/^highway-name-/, { 'text-color': C.road, 'text-halo-color': C.halo, 'text-halo-width': 1.2 }],
  [/^label_(other|state)$/, { 'text-color': C.placeMinor, 'text-halo-color': C.halo }],
  [/^label_/, { 'text-color': C.place, 'text-halo-color': C.halo, 'text-halo-width': 1.4 }],
];

const res = await fetch(SOURCE);
if (!res.ok) throw new Error(`${SOURCE}: ${res.status}`);
const style = await res.json();
style.name = 'Presence dark (from OpenFreeMap liberty)';
for (const layer of style.layers) {
  const rule = RULES.find(([re]) => re.test(layer.id));
  if (!rule) continue;
  // Keys that only exist on other layer types would make MapLibre reject the style.
  const prefix = layer.type === 'fill-extrusion' ? 'fill-extrusion-' : `${layer.type}-`;
  const paint = Object.fromEntries(
    Object.entries(rule[1]).filter(([k]) => k.startsWith(prefix) || k.startsWith('text-')),
  );
  if (layer.type !== 'symbol')
    for (const k of Object.keys(paint)) if (k.startsWith('text-')) delete paint[k];
  layer.paint = { ...layer.paint, ...paint };
}
await writeFile(OUT, JSON.stringify(style) + '\n');
console.log(`Wrote ${style.layers.length} layers to ${OUT.pathname}`);
