// The newest fix of this phone, handed straight to the map on this phone. My own marker then
// moves with every fix instead of waiting for the round trip through the server.
import type { RawLocation } from './batch';

type Listener = (fix: RawLocation) => void;

const listeners = new Set<Listener>();

export function emitLocalFix(fix: RawLocation): void {
  for (const l of listeners) l(fix);
}

export function onLocalFix(listener: Listener): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}
