import { groupByMonth, releaseStats, searchReleases } from './release-history';

const R = [
  {
    id: '2.3.2',
    title: 'Mapa más rápido',
    date: '2026-12-09',
    changes: ['Carga en la mitad.', 'Menos batería.'],
  },
  { id: '2.3.1', title: 'Chats', date: '2026-12-02', changes: ['Fotos en el chat.'] },
  { id: '2.3.0', title: 'Inicio', date: '2026-11-28', changes: ['Primera versión.'] },
];

describe('searchReleases', () => {
  it('returns everything for an empty query', () => {
    expect(searchReleases(R, '  ')).toHaveLength(3);
  });
  it('keeps only matching changes, ignoring accents', () => {
    const out = searchReleases(R, 'bateria');
    expect(out).toHaveLength(1);
    expect(out[0].changes).toEqual(['Menos batería.']);
  });
  it('keeps every change when the title or number matches', () => {
    expect(searchReleases(R, 'mapa')[0].changes).toHaveLength(2);
    expect(searchReleases(R, '2.3.1')[0].id).toBe('2.3.1');
  });
  it('needs every word', () => {
    expect(searchReleases(R, 'fotos mapa')).toHaveLength(0);
  });
});

describe('groupByMonth', () => {
  it('groups consecutive releases by month', () => {
    const g = groupByMonth(R);
    expect(g.map((x) => x.label)).toEqual(['Diciembre 2026', 'Noviembre 2026']);
    expect(g[0].releases).toHaveLength(2);
  });
});

describe('releaseStats', () => {
  it('counts versions and changes', () => {
    expect(releaseStats(R)).toEqual({ versions: 3, changes: 4, since: '2026-11-28' });
    expect(releaseStats([]).since).toBeNull();
  });
});
