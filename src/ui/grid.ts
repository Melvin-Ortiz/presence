// Even grids: as many columns as fit, cells stretched so the row spans the full width
// (no empty strip on the right, whatever the screen size).

export function gridLayout(
  width: number,
  { minCell, gap }: { minCell: number; gap: number },
): { columns: number; cell: number } {
  if (width <= 0) return { columns: 1, cell: 0 };
  const columns = Math.max(1, Math.floor((width + gap) / (minCell + gap)));
  const cell = Math.floor(((width - gap * (columns - 1)) / columns) * 100) / 100;
  return { columns, cell };
}
