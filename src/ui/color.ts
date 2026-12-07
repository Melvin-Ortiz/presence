// Small color math for avatar rings and pins. Tested in color.test.ts.

function parse(hex: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function toHex([r, g, b]: [number, number, number]): string {
  return `#${[r, g, b]
    .map((c) => Math.round(c).toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()}`;
}

/** Mixes `hex` toward `target` by `amount` (0 = unchanged, 1 = target). Bad input is returned as is. */
export function mix(hex: string, target: string, amount: number): string {
  const a = parse(hex);
  const b = parse(target);
  if (!a || !b) return hex;
  const k = Math.min(1, Math.max(0, amount));
  return toHex([0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * k) as [number, number, number]);
}

/** `hex` with an alpha channel, as #RRGGBBAA. */
export function withAlpha(hex: string, alpha: number): string {
  const a = parse(hex);
  if (!a) return hex;
  const k = Math.round(Math.min(1, Math.max(0, alpha)) * 255);
  return `${toHex(a)}${k.toString(16).padStart(2, '0').toUpperCase()}`;
}

/** Three stops for a member's ring: a light highlight, the color itself and a deeper shade. */
export function ringStops(hex: string): [string, string, string] {
  return [mix(hex, '#FFFFFF', 0.45), hex, mix(hex, '#000000', 0.28)];
}
