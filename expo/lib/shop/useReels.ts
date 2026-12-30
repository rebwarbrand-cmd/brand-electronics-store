import { useEffect, useMemo, useState } from "react";
import { AppState } from "react-native";

import { backendConfigured, fetchInstagramReels } from "./api";
import { useShopData } from "./catalogue";
import type { Reel } from "./data";

const enabled = backendConfigured && process.env.EXPO_PUBLIC_INSTAGRAM_REELS === "true";
const postKey = (url: string) => url.match(/\/(?:reels?|p)\/([^/?#]+)/)?.[1] ?? url;

// The Instagram feed is shared across screens (reels tab + home adverts): one module-level
// cache, refreshed at most every five minutes no matter how many consumers are mounted.
const STALE_AFTER = 300_000;
let cache: Reel[] = [];
let fetchedAt = 0;
let inflight: Promise<void> | null = null;
const listeners = new Set<() => void>();

function load(): Promise<void> {
  if (!enabled || AppState.currentState === "background") return Promise.resolve();
  if (cache.length && Date.now() - fetchedAt < STALE_AFTER) return Promise.resolve();
  inflight ??= (async () => {
    try {
      const fresh = await fetchInstagramReels(new AbortController().signal);
      cache = fresh;
      fetchedAt = Date.now();
      listeners.forEach((listener) => listener());
    } catch {
      // Keep the last good feed or the catalogue's own post links.
    } finally {
      inflight = null;
    }
  })();
  return inflight;
}

export function useReels(focused: boolean) {
  const { reels } = useShopData();
  const [clips, setClips] = useState<Reel[]>(cache);

  useEffect(() => {
    const update = () => setClips(cache);
    listeners.add(update);
    return () => {
      listeners.delete(update);
    };
  }, []);

  useEffect(() => {
    if (!enabled || !focused) return;
    void load();
    // The staleness check inside load() does the real throttling, so this wake-up can be frequent and cheap.
    const timer = setInterval(() => void load(), 60_000);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void load();
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [focused]);

  return useMemo(() => {
    if (!clips.length) return reels;
    const manual = new Map(reels.map((reel) => [postKey(reel.url), reel]));
    const imported = clips.map((clip) => {
      const key = postKey(clip.url);
      const match = manual.get(key);
      if (!match) return clip;
      manual.delete(key);
      return { ...clip, id: match.id, category: match.category, videoUrl: match.videoUrl || clip.videoUrl, title: clip.title || match.title };
    });
    return [...imported, ...manual.values()];
  }, [clips, reels]);
}
