// Free OpenFreeMap vector styles, no key or card (docs/07-costo-cero.md).
// Attribution stays visible on every map.
const BASE = 'https://tiles.openfreemap.org/styles';

export function mapStyleUrl(scheme: 'light' | 'dark'): string {
  return `${BASE}/${scheme === 'dark' ? 'dark' : 'liberty'}`;
}
