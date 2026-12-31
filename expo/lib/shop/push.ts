/**
 * Push notifications: phones register their Expo push token with the store so the owner can
 * broadcast offers from the dashboard, and a tapped notification opens the screen it names.
 *
 * Registration is a validated, rate-limited upsert through the `register_push_token` RPC —
 * never a direct table write. Everything is a no-op on web and when the backend is off.
 */
import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { useEffect } from "react";
import { Platform } from "react-native";
import { router } from "expo-router";

import { backendConfigured, registerPushToken as sendToken } from "./api";
import { langNow } from "./i18n";

const native = Platform.OS === "ios" || Platform.OS === "android";

/** Asks once, then keeps the token fresh; safe to call on every launch. */
export async function registerForPush(): Promise<void> {
  if (!native || !backendConfigured) return;
  try {
    const existing = await Notifications.getPermissionsAsync();
    const granted = existing.granted ? existing : await Notifications.requestPermissionsAsync();
    if (!granted.granted) return;
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("default", {
        name: "Brand Electronic",
        importance: Notifications.AndroidImportance.HIGH,
      });
    }
    const projectId = Constants.expoConfig?.extra?.eas?.projectId as string | undefined;
    const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    await sendToken(token, Platform.OS, langNow());
  } catch {
    // Push is a bonus — the shop must never fail to open over it.
  }
}

const KNOWN = /^\/(offers|reels|cart|favorites|search|category\/[\w-]+|product\/[\w-]+)?$/;

/**
 * Opens the route a notification names. Taps arriving before navigation is ready are replayed
 * by the root layout mounting this after the navigator — cold starts land through the
 * initial response instead.
 */
export function usePushRouting() {
  useEffect(() => {
    if (!native) return;
    let opening = false;
    const open = (route: unknown) => {
      if (opening || typeof route !== "string" || !KNOWN.test(route)) return;
      opening = true;
      router.push(route as never);
      setTimeout(() => {
        opening = false;
      }, 800);
    };
    Notifications.getLastNotificationResponseAsync().then((response) => {
      open(response?.notification.request.content.data?.route);
    });
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      open(response.notification.request.content.data?.route);
    });
    return () => sub.remove();
  }, []);
}
