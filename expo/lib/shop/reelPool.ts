import { createVideoPlayer, type VideoPlayer } from "expo-video";
import { useCallback, useEffect, useRef, useState } from "react";

import type { Reel } from "./data";

/** Clips the pipeline warms behind and ahead of the visible one — TikTok-style window. */
export const REEL_BEHIND = 10;
export const REEL_AHEAD = 10;

// Priority follows the swipe direction: current, then the next clip in that direction,
// alternating outward so a reversal still finds its target warm.
function windowOrder(active: number, count: number, dir: number) {
  const order: number[] = [active];
  for (let k = 1; k <= Math.max(REEL_AHEAD, REEL_BEHIND); k++) {
    const next = active + k * dir;
    const prev = active - k * dir;
    if (k <= REEL_AHEAD && next < count) order.push(next);
    if (k <= REEL_BEHIND && prev >= 0) order.push(prev);
  }
  return order;
}

/** Owns one VideoPlayer per nearby clip; players buffer in the background before their page mounts. */
export function useReelPlayers(reels: Reel[], active: number, focused: boolean) {
  const pool = useRef(new Map<number, VideoPlayer>());
  const dir = useRef(1);
  const last = useRef(active);
  const [, bump] = useState(0);
  if (active !== last.current) {
    dir.current = Math.sign(active - last.current) || dir.current;
    last.current = active;
  }

  useEffect(() => {
    if (!focused) {
      for (const p of pool.current.values()) p.release();
      pool.current.clear();
      return;
    }
    const order = windowOrder(active, reels.length, dir.current);
    const keep = new Set(order);
    for (const [index, player] of pool.current) {
      if (!keep.has(index)) {
        player.release();
        pool.current.delete(index);
      }
    }
    for (const index of order) {
      const uri = reels[index]?.videoUrl;
      if (!uri || pool.current.has(index)) continue;
      // useCaching lands bytes in the native disk cache, so re-watches are instant too.
      const player = createVideoPlayer({ uri, useCaching: true });
      player.loop = true;
      player.muted = true;
      player.bufferOptions = {
        preferredForwardBufferDuration: 15,
        prioritizeTimeOverSizeThreshold: true,
        minBufferForPlayback: 0.5,
      };
      pool.current.set(index, player);
    }
    bump((v) => v + 1);
  }, [active, reels, focused]);

  useEffect(
    () => () => {
      for (const p of pool.current.values()) p.release();
      pool.current.clear();
    },
    [],
  );

  return useCallback((index: number) => pool.current.get(index), []);
}
