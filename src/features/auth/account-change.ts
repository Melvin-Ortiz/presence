/**
 * Cached queries use keys without the user id (['circles'], ['conversations']), so the cache
 * must be emptied whenever the signed-in person changes: otherwise the next account on the
 * same phone would briefly see the previous one's circles and chats.
 */
export function accountChanged(previous: string | null, next: string | null): boolean {
  return previous !== null && previous !== next;
}
