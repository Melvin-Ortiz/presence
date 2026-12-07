import { isOnline, isTransient, retryDelay, shouldRetry } from './network';

jest.mock('@react-native-community/netinfo', () => ({ addEventListener: jest.fn() }));

describe('network', () => {
  it('treats unknown reachability as online', () => {
    expect(isOnline({ isConnected: true, isInternetReachable: null })).toBe(true);
    expect(isOnline({ isConnected: null, isInternetReachable: null })).toBe(true);
    expect(isOnline({ isConnected: true, isInternetReachable: false })).toBe(false);
    expect(isOnline({ isConnected: false, isInternetReachable: null })).toBe(false);
  });

  it.each([
    [new TypeError('Network request failed'), true],
    [{ message: 'Request timed out' }, true],
    [{ message: 'x', status: 503 }, true],
    [{ message: 'x', statusCode: '429' }, true],
    [{ message: 'x', code: 'PGRST001' }, true],
    [{ message: 'new row violates row-level security policy', code: '42501' }, false],
    [{ message: 'duplicate key', code: '23505' }, false],
    [{ message: 'JWT expired', status: 401 }, false],
    [{ message: 'x', status: 400 }, false],
    ['plain string', false],
    [null, false],
  ])('classifies %p as transient=%p', (error, expected) => {
    expect(isTransient(error)).toBe(expected);
  });

  it('retries only transient errors, at most three times', () => {
    const offline = new TypeError('Network request failed');
    expect(shouldRetry(0, offline)).toBe(true);
    expect(shouldRetry(2, offline)).toBe(true);
    expect(shouldRetry(3, offline)).toBe(false);
    expect(shouldRetry(0, { code: '42501' })).toBe(false);
  });

  it('backs off exponentially up to 15 s', () => {
    expect([0, 1, 2, 3, 4, 10].map(retryDelay)).toEqual([1000, 2000, 4000, 8000, 15000, 15000]);
  });
});
