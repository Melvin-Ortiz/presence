// Preview of the crash screen: this route always throws. `?offline=1` throws a network error.
export { ErrorScreen as ErrorBoundary } from '@/ui/ErrorScreen';

export default function Crash(): never {
  const offline = globalThis.location?.search.includes('offline=1');
  throw offline ? new TypeError('Network request failed') : new Error('Preview crash');
}
