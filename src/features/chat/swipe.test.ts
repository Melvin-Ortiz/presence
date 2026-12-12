import { pullFor, REPLY_AT } from './SwipeToReply';

jest.mock('react-native-gesture-handler', () => ({}));
jest.mock('react-native-reanimated', () => ({}));
jest.mock('@/ui/components', () => ({}));
jest.mock('@/ui/haptics', () => ({}));
jest.mock('@/ui/ThemeProvider', () => ({}));

describe('swipe to reply', () => {
  it('follows the finger up to the reply point', () => {
    expect(pullFor(-20)).toBe(0);
    expect(pullFor(30)).toBe(30);
    expect(pullFor(REPLY_AT)).toBe(REPLY_AT);
  });
  it('resists past it and never goes too far', () => {
    expect(pullFor(REPLY_AT + 20)).toBeLessThan(REPLY_AT + 20);
    expect(pullFor(500)).toBe(80);
  });
});
