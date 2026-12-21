import { percentOf, sizeMatches } from './apk-install';

jest.mock('expo-file-system', () => ({ File: jest.fn(), Paths: {} }));
jest.mock('expo-file-system/legacy', () => ({ getContentUriAsync: jest.fn() }));
jest.mock('expo-intent-launcher', () => ({ startActivityAsync: jest.fn() }));

describe('download progress', () => {
  it('uses the server size, then the announced size', () => {
    expect(percentOf(50, 200, null)).toBe(25);
    expect(percentOf(50, -1, 100)).toBe(50);
    expect(percentOf(50, -1, null)).toBeNull();
    expect(percentOf(300, 200, null)).toBe(100);
  });
});

describe('finished download', () => {
  it('is used only with the announced size', () => {
    expect(sizeMatches(21_000_000, 21_000_000)).toBe(true);
    expect(sizeMatches(20_000_000, 21_000_000)).toBe(false);
    expect(sizeMatches(null, 21_000_000)).toBe(false);
    expect(sizeMatches(123, null)).toBe(true);
  });
});
