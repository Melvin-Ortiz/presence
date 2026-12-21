import {
  hasUnseenRelease,
  LATEST_RELEASE,
  markReleaseSeen,
  RELEASES,
  releaseDate,
  releaseFromManifest,
} from './changelog';

function memory() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
  };
}

describe('changelog', () => {
  it('has unique ids, newest first, with changes', () => {
    expect(new Set(RELEASES.map((r) => r.id)).size).toBe(RELEASES.length);
    const dates = RELEASES.map((r) => r.date);
    expect(dates).toEqual([...dates].sort().reverse());
    for (const r of RELEASES) expect(r.changes.length).toBeGreaterThan(0);
    expect(LATEST_RELEASE).toBe(RELEASES[0]);
  });

  it('formats dates in Spanish', () => {
    expect(releaseDate('2026-12-08')).toBe('8 dic 2026');
    expect(releaseDate('nope')).toBe('nope');
  });

  it('reads release notes from an update manifest', () => {
    const manifest = { extra: { expoClient: { extra: { latestRelease: LATEST_RELEASE } } } };
    expect(releaseFromManifest(manifest)).toEqual(LATEST_RELEASE);
    expect(releaseFromManifest({ extra: {} })).toBeNull();
    expect(releaseFromManifest(undefined)).toBeNull();
    expect(
      releaseFromManifest({ extra: { expoClient: { extra: { latestRelease: { id: 1 } } } } }),
    ).toBeNull();
  });

  it('remembers which notes were shown', () => {
    const s = memory();
    expect(hasUnseenRelease(LATEST_RELEASE, s)).toBe(true);
    markReleaseSeen(LATEST_RELEASE, s);
    expect(hasUnseenRelease(LATEST_RELEASE, s)).toBe(false);
    expect(hasUnseenRelease(LATEST_RELEASE, null)).toBe(false);
  });

  it('reads the ask mark of a release and rejects a malformed one', () => {
    const wrap = (latestRelease: unknown) => ({
      extra: { expoClient: { extra: { latestRelease } } },
    });
    const base = { id: '9', title: 't', date: '2026-12-21', changes: ['a'] };
    expect(releaseFromManifest(wrap({ ...base, ask: true }))?.ask).toBe(true);
    expect(releaseFromManifest(wrap(base))?.ask).toBeUndefined();
    expect(releaseFromManifest(wrap({ ...base, ask: 'yes' }))).toBeNull();
  });
});
