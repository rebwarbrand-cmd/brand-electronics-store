// Web only: this Chrome build demands a *real* gesture for any unmuted audio — delayed
// or synthetic unmute attempts get the playing clip paused/muted again. Only unmute
// synchronously inside activation-granting events (tap/click/key). Scroll and wheel do
// not grant activation, so scroll-only browsing stays muted until the first tap —
// the same constraint TikTok web has; playback itself never stalls.
export function installGestureUnmute(active: () => { muted: boolean } | undefined): () => void {
  // No immediate unmute here: it would fire on pointerdown *before* the reel's tap
  // handler, making `player.muted` already false there and turning the first tap into
  // a pause. Taps unmute inside the tap handler instead; this watcher only covers
  // drag-swipes, where the transient activation window is still open mid-glide.
  const unmute = () => {
    setTimeout(() => {
      if (navigator.userActivation?.isActive) {
        const settled = active();
        if (settled != null) settled.muted = false;
      }
    }, 600);
  };
  document.addEventListener("pointerdown", unmute);
  document.addEventListener("click", unmute);
  document.addEventListener("touchend", unmute);
  document.addEventListener("keydown", unmute);
  return () => {
    document.removeEventListener("pointerdown", unmute);
    document.removeEventListener("click", unmute);
    document.removeEventListener("touchend", unmute);
    document.removeEventListener("keydown", unmute);
  };
}
