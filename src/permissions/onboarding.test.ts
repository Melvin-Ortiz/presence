import { isOnboardingDone, markOnboardingDone } from './onboarding';

function memoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
  };
}

describe('onboarding flag', () => {
  it('starts pending and stays done once marked', () => {
    const storage = memoryStorage();
    expect(isOnboardingDone(storage)).toBe(false);
    markOnboardingDone(storage);
    expect(isOnboardingDone(storage)).toBe(true);
  });

  it('is pending when there is no storage', () => {
    expect(isOnboardingDone(null)).toBe(false);
  });
});
