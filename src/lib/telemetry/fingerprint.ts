// Error grouping and scrubbing, kept pure for tests.

/** Removes what could identify someone: emails, tokens, phone-like numbers, query strings. */
export function scrub(text: string, max: number): string {
  return text
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '<email>')
    .replace(/eyJ[A-Za-z0-9_-]{10,}(\.[A-Za-z0-9_-]+){0,2}/g, '<token>')
    .replace(/([?&])[^\s'"]*/g, '$1<query>')
    .replace(/\+?\d[\d\s().-]{7,}\d/g, '<number>')
    .slice(0, max);
}

/** Variable parts out, so the same bug groups together across people and runs. */
export function normalizeMessage(message: string): string {
  return message
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, '<id>')
    .replace(/\b0x[0-9a-f]+\b/gi, '<hex>')
    .replace(/\d+/g, '#')
    .trim()
    .slice(0, 200);
}

/** The first frames of a stack, without line/column numbers or paths (they change with every
 * release; the function names usually do not). */
export function topFrames(stack: string | undefined, count = 4): string[] {
  if (!stack) return [];
  return stack
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.startsWith('at ') || l.includes('@'))
    .map((l) =>
      l
        .replace(/\(?[^\s()]*:\d+:\d+\)?/g, '')
        .replace(/\s+/g, ' ')
        .trim(),
    )
    .filter(Boolean)
    .slice(0, count);
}

function fnv1a(input: string, seed: number): number {
  let h = seed >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

export function fingerprintOf(name: string, message: string, stack?: string): string {
  const key = [name, normalizeMessage(message), ...topFrames(stack)].join('|');
  return fnv1a(key, 0x811c9dc5).toString(36).padStart(7, '0') + fnv1a(key, 0x9747b28c).toString(36);
}
