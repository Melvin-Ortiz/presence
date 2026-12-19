// Camera moves are commands sent to the native map view. When the view is already gone (the map
// screen closed, the circle changed, Android recycled it while the app was in the background) or
// not created yet, MapLibre throws or rejects with "`reactTag` N resolved to `view` null". The
// move no longer matters then, so it is dropped quietly instead of surfacing as an error.

/** Runs one camera move and swallows the failures of a view that is not there. */
export function moveCamera<C>(camera: C | null | undefined, move: (camera: C) => unknown): void {
  if (!camera) return;
  try {
    const result = move(camera);
    if (result && typeof (result as PromiseLike<unknown>).then === 'function') {
      (result as PromiseLike<unknown>).then(undefined, () => undefined);
    }
  } catch {
    // Map not initialized yet or already unmounted.
  }
}
