const KEY = 'presence.selected_circle.v1';

/** The circle shown on the map: the remembered one if still valid, else the first. */
export function pickCircle(circleIds: readonly string[], remembered: string | null): string | null {
  if (remembered && circleIds.includes(remembered)) return remembered;
  return circleIds[0] ?? null;
}

export function rememberedCircle(): string | null {
  return localStorage.getItem(KEY);
}

export function rememberCircle(id: string): void {
  localStorage.setItem(KEY, id);
}
