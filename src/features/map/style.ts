// Free OpenFreeMap vector tiles, no key or card (docs/07-costo-cero.md).
// Attribution stays visible on every map.
import darkStyle from './dark-style.json';

const LIGHT = 'https://tiles.openfreemap.org/styles/liberty';

// OpenFreeMap's own "dark" style is nearly black on a phone, so dark mode uses
// liberty recolored to the app's navy palette (scripts/build-dark-map-style.mjs).
// Serialized once: MapLibre accepts a URL or a style JSON string on both platforms,
// and an object prop would be re-stringified on every render.
const DARK = JSON.stringify(darkStyle);

export function mapStyleUrl(scheme: 'light' | 'dark'): string {
  return scheme === 'dark' ? DARK : LIGHT;
}
