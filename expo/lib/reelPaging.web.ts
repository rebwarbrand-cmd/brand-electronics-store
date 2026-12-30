/** Treat a wheel/trackpad burst as one swipe. Keep browser snapping for touch. */
export function installReelPaging(reduceMotion: boolean) {
  const list = document.getElementById("reel-pager");
  if (!list) return;
  let frame = 0;
  let lastWheel = -Infinity;
  let distance = 0;
  let consumed = false;

  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    list.style.removeProperty("scroll-snap-type");
  };
  const wheel = (event: WheelEvent) => {
    if (event.ctrlKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
    const size = list.clientHeight;
    if (!size || list.scrollHeight <= size) return;
    event.preventDefault();
    const now = performance.now();
    if (now - lastWheel > 160) {
      consumed = false;
      distance = 0;
    }
    lastWheel = now;
    if (consumed || frame) return;
    distance += event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? size : 1);
    if (Math.abs(distance) < 18) return;
    consumed = true;
    const start = list.scrollTop;
    const index = Math.round(start / size) + Math.sign(distance);
    const target = Math.max(0, Math.min(index * size, list.scrollHeight - size));
    if (start === target) return;
    if (reduceMotion) {
      list.scrollTop = target;
      return;
    }
    // Mandatory snap would round each intermediate frame to a whole page.
    list.style.scrollSnapType = "none";
    const slide = (time: number) => {
      const t = Math.max(0, Math.min(1, (time - now) / 460));
      list.scrollTop = start + (target - start) * t * t * (3 - 2 * t);
      if (t < 1) frame = requestAnimationFrame(slide);
      else stop();
    };
    frame = requestAnimationFrame(slide);
  };
  list.addEventListener("wheel", wheel, { passive: false });
  list.addEventListener("touchstart", stop, { passive: true });
  return () => {
    stop();
    list.removeEventListener("wheel", wheel);
    list.removeEventListener("touchstart", stop);
  };
}
