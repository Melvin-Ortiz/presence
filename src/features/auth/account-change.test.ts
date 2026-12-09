import { accountChanged } from './account-change';

describe('accountChanged', () => {
  it.each([
    [null, 'a', false], // first sign-in: nothing cached yet
    ['a', 'a', false], // token refresh
    ['a', null, true], // sign-out
    ['a', 'b', true], // another account
  ])('%p -> %p is %p', (prev, next, expected) => {
    expect(accountChanged(prev, next)).toBe(expected);
  });
});
