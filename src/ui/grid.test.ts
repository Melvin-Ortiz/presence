import { gridLayout } from './grid';

describe('gridLayout', () => {
  it('fills the whole width with as many columns as fit', () => {
    const { columns, cell } = gridLayout(310, { minCell: 60, gap: 8 });
    expect(columns).toBe(4);
    expect(columns * cell + 3 * 8).toBeCloseTo(310, 0);
  });

  it('adds columns on wider screens and keeps one on tiny ones', () => {
    expect(gridLayout(420, { minCell: 60, gap: 8 }).columns).toBe(6);
    expect(gridLayout(40, { minCell: 60, gap: 8 }).columns).toBe(1);
    expect(gridLayout(0, { minCell: 60, gap: 8 })).toEqual({ columns: 1, cell: 0 });
  });
});
