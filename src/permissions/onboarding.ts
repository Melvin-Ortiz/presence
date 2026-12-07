// Remembers that the permission onboarding was completed (or skipped) on this phone.
const KEY = 'presence.onboarding.v1';

type KeyValue = Pick<Storage, 'getItem' | 'setItem'>;

function defaultStorage(): KeyValue | null {
  return typeof localStorage === 'undefined' ? null : localStorage;
}

export function isOnboardingDone(storage: KeyValue | null = defaultStorage()): boolean {
  return storage?.getItem(KEY) === 'done';
}

export function markOnboardingDone(storage: KeyValue | null = defaultStorage()): void {
  storage?.setItem(KEY, 'done');
}
