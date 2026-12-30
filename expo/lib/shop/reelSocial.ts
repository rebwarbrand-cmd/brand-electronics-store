import AsyncStorage from "@react-native-async-storage/async-storage";
import { AuthClient } from "@supabase/auth-js";
import { useCallback, useEffect, useRef, useState } from "react";

import { backendConfigured } from "./api";

export type ReelComment = {
  id: number;
  parent: number | null;
  body: string;
  author: string;
  created: string;
  mine: boolean;
};

type Stats = { likes: number; liked: boolean; comments: number; threads: number; items: ReelComment[] };
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const apikey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "";
const auth = backendConfigured ? new AuthClient({
  url: `${url}/auth/v1`,
  headers: { apikey },
  storageKey: "brand-electronic/visitor/v1",
  storage: AsyncStorage,
  persistSession: true,
  autoRefreshToken: false,
  detectSessionInUrl: false,
}) : null;

// Reads don't create guest accounts. Concurrent first interactions share one sign-in.
let signingIn: ReturnType<InstanceType<typeof AuthClient>["signInAnonymously"]> | undefined;
async function rpc<T>(name: string, params: Record<string, unknown>): Promise<T> {
  if (!auth) throw new Error("unavailable");
  const session = await auth.getSession();
  if (session.error) throw session.error;
  let token = session.data.session?.access_token;
  if (!token && name !== "reel_social") {
    signingIn ??= auth.signInAnonymously().finally(() => { signingIn = undefined; });
    const result = await signingIn;
    if (!result.data.session) throw new Error("unavailable");
    token = result.data.session.access_token;
  }
  const response = await fetch(`${url}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: { apikey, "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(params),
  });
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new Error(error?.message === "slow_down" ? "slow_down" : "unavailable");
  }
  return response.status === 204 ? undefined as T : response.json();
}

// Last-known counts per clip so swiping back never flashes empty buttons.
const cache = new Map<string, Stats>();

export function useReelSocial(id: string, active: boolean, near = false) {
  const [stats, setStats] = useState<Stats | undefined>(() => cache.get(id));
  const [limit, setLimit] = useState(0);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const version = useRef(0);
  const saving = useRef(false);
  const refresh = useCallback(async () => {
    if (saving.current) return;
    const request = ++version.current;
    try {
      const data = await rpc<Stats>("reel_social", { p_reel: id, p_limit: limit });
      if (request !== version.current) return;
      cache.set(id, data);
      setStats(data);
      setFailed(false);
      setLoaded(limit > 0);
    } catch {
      if (request === version.current) setFailed(true);
    }
  }, [id, limit]);
  useEffect(() => {
    if (!active && !near) return;
    void refresh();
    if (!active) return;
    const timer = setInterval(refresh, limit ? 6000 : 20000);
    return () => { clearInterval(timer); version.current++; };
  }, [active, near, limit, refresh]);

  const like = async (liked: boolean) => {
    if (saving.current || stats?.liked === liked) return;
    saving.current = true;
    version.current++;
    if (stats) {
      const optimistic = { ...stats, liked, likes: Math.max(0, stats.likes + (liked ? 1 : -1)) };
      cache.set(id, optimistic);
      setStats(optimistic);
    }
    try {
      const data = await rpc<Stats>("reel_like", { p_reel: id, p_liked: liked });
      const merged = { ...data, items: stats?.items ?? [] };
      cache.set(id, merged);
      setStats(merged);
    } catch (error) {
      setStats(stats);
      throw error;
    } finally {
      saving.current = false;
    }
  };
  const post = async (body: string, parent: number | null) => {
    await rpc<void>("reel_comment", { p_reel: id, p_body: body, p_parent: parent });
    await refresh();
  };
  return {
    stats, failed, loaded, limit, refresh, like, post,
    open: () => { setLoaded(false); setFailed(false); setLimit(20); },
    close: () => setLimit(0),
    more: () => setLimit(n => n + 20),
  };
}
