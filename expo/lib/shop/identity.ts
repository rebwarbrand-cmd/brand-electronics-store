import AsyncStorage from "@react-native-async-storage/async-storage";
import { AuthClient } from "@supabase/auth-js";

import { backendConfigured } from "./api";

// One automatic account per phone, shared by reels, orders, carts and push registration.
// It is created silently — the shopper never sees a login screen — and the session persists
// in AsyncStorage, so everything they do (likes, orders, cart) stays theirs on this device.
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const apikey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const identityAuth = backendConfigured
  ? new AuthClient({
      url: `${url}/auth/v1`,
      headers: { apikey },
      storageKey: "brand-electronic/visitor/v1",
      storage: AsyncStorage,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    })
  : null;

let signingIn: ReturnType<InstanceType<typeof AuthClient>["signInAnonymously"]> | undefined;

/**
 * The device's access token, signing in silently when there is no session yet.
 * Concurrent callers share one in-flight sign-in; null when the backend is off or unreachable.
 */
export async function userToken(): Promise<string | null> {
  if (!identityAuth) return null;
  try {
    const session = await identityAuth.getSession();
    if (session.data.session?.access_token) return session.data.session.access_token;
    signingIn ??= identityAuth.signInAnonymously().finally(() => {
      signingIn = undefined;
    });
    const result = await signingIn;
    return result.data.session?.access_token ?? null;
  } catch {
    return null;
  }
}

/** Silent sign-in at app start so the first order/like is already owned. Fire and forget. */
export function warmIdentity(): void {
  void userToken();
}

/** Authorization headers carrying the user's token when available, anon key otherwise. */
export async function authHeaders(): Promise<Record<string, string>> {
  const token = await userToken();
  return { apikey, Authorization: `Bearer ${token ?? apikey}`, "Content-Type": "application/json" };
}

/** Direct RPC call as the signed-in visitor; null when unavailable or it fails. */
export async function userRpc<T>(name: string, params: Record<string, unknown>): Promise<T | null> {
  if (!backendConfigured) return null;
  try {
    const headers = await authHeaders();
    const res = await fetch(`${url}/rest/v1/rpc/${name}`, { method: "POST", headers, body: JSON.stringify(params) });
    if (!res.ok) return null;
    const text = await res.text();
    return (text ? JSON.parse(text) : null) as T;
  } catch {
    return null;
  }
}
