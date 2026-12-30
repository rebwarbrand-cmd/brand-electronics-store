// Native has no DOM gesture stream; audio unlock restrictions are web-only.
export function installGestureUnmute(_active: () => { muted: boolean } | undefined): () => void {
  return () => {};
}
