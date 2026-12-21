import {
  compareVersions,
  dismiss,
  formatSize,
  IPHONE_INSTALL_URL,
  isDismissed,
  newerApk,
  newerIpa,
} from './apk-updates';

jest.mock('expo-updates', () => ({ isEnabled: false, runtimeVersion: null }));

const apk = (url: string, size: unknown = 21_000_000) => ({ name: 'p.apk', size, url });

describe('compareVersions', () => {
  it('compares each part as a number', () => {
    expect(compareVersions('2.10.0', '2.9.1')).toBe(1);
    expect(compareVersions('2.7.0', '2.7')).toBe(0);
    expect(compareVersions('2.7.0', '2.8.0')).toBe(-1);
  });
});

describe('newerApk', () => {
  const site = 'https://getpresenceapp.com/descargas/Presence-v2.8.0.apk';

  it('offers a newer APK from our own site', () => {
    expect(newerApk('2.7.0', { version: '2.8.0', apk: apk(site) })).toEqual({
      version: '2.8.0',
      url: site,
      size: 21_000_000,
    });
  });

  it('stays quiet for the same or an older version', () => {
    expect(newerApk('2.8.0', { version: '2.8.0', apk: apk(site) })).toBeNull();
    expect(newerApk('2.9.0', { version: '2.8.0', apk: apk(site) })).toBeNull();
  });

  it('never offers a file from another host, over http or that is not an APK', () => {
    expect(
      newerApk('2.7.0', { version: '2.8.0', apk: apk('https://evil.example/p.apk') }),
    ).toBeNull();
    expect(
      newerApk('2.7.0', { version: '2.8.0', apk: apk(site.replace('https', 'http')) }),
    ).toBeNull();
    expect(
      newerApk('2.7.0', { version: '2.8.0', apk: apk(site.replace('.apk', '.ipa')) }),
    ).toBeNull();
  });

  it('ignores an empty or broken list', () => {
    expect(newerApk('2.7.0', {})).toBeNull();
    expect(newerApk('2.7.0', null)).toBeNull();
    expect(newerApk('2.7.0', { version: 'latest', apk: apk(site) })).toBeNull();
    expect(newerApk(null, { version: '2.8.0', apk: apk(site) })).toBeNull();
    expect(newerApk('2.7.0', { version: '2.8.0', apk: apk(site, 'big') })?.size).toBeNull();
  });
});

describe('newerIpa', () => {
  const ipaUrl = 'https://getpresenceapp.com/descargas/Presence-v2.8.0-unsigned.ipa';
  const ipa = (url: string, size: unknown = 42_000_000) => ({ name: 'p.ipa', size, url });

  it('points a newer IPA to the iPhone steps of the Instalar page', () => {
    expect(newerIpa('2.7.0', { version: '2.8.0', ipa: ipa(ipaUrl) })).toEqual({
      version: '2.8.0',
      url: IPHONE_INSTALL_URL,
      size: 42_000_000,
    });
    expect(IPHONE_INSTALL_URL).toBe('https://getpresenceapp.com/instalar/#iphone');
  });

  it('stays quiet for the same or an older version, or when the release has no IPA', () => {
    expect(newerIpa('2.8.0', { version: '2.8.0', ipa: ipa(ipaUrl) })).toBeNull();
    expect(newerIpa('2.9.0', { version: '2.8.0', ipa: ipa(ipaUrl) })).toBeNull();
    expect(newerIpa('2.7.0', { version: '2.8.0', ipa: null })).toBeNull();
  });

  it('never counts a file from another host, over http or that is not an IPA', () => {
    expect(
      newerIpa('2.7.0', { version: '2.8.0', ipa: ipa('https://evil.example/p.ipa') }),
    ).toBeNull();
    expect(
      newerIpa('2.7.0', { version: '2.8.0', ipa: ipa(ipaUrl.replace('https', 'http')) }),
    ).toBeNull();
    expect(
      newerIpa('2.7.0', { version: '2.8.0', ipa: ipa(ipaUrl.replace('.ipa', '.apk')) }),
    ).toBeNull();
  });
});

describe('dismissing the notice', () => {
  it('is remembered per version', () => {
    const data = new Map<string, string>();
    const s = {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
    };
    expect(isDismissed('2.8.0', s)).toBe(false);
    dismiss('2.8.0', s);
    expect(isDismissed('2.8.0', s)).toBe(true);
    expect(isDismissed('2.9.0', s)).toBe(false);
  });
});

it('shows the size in megabytes', () => {
  expect(formatSize(21_400_000)).toBe('21 MB');
  expect(formatSize(null)).toBeNull();
});
