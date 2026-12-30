import AsyncStorage from "@react-native-async-storage/async-storage";
import { colorScheme } from "nativewind";

// The person's choice; "system" follows the phone or browser. NativeWind's store resolves it, so
// `dark:` utilities and `useThemeColors` always agree.
export type AppearanceMode = "system" | "light" | "dark";

const KEY = "brand-electronic/appearance/v1";
let current: AppearanceMode = "system";

/** What the appearance picker shows as selected. */
export function appearanceMode(): AppearanceMode {
  return current;
}

/** Stores `mode` and applies it: NativeWind re-renders every `dark:` style right away. */
export function setAppearance(mode: AppearanceMode) {
  current = mode;
  colorScheme.set(mode);
  AsyncStorage.setItem(KEY, mode).catch(() => {});
}

/**
 * Applies the stored choice at launch (or `fallback`, from app.json's userInterfaceStyle, on first
 * run). Called once from the root layout.
 */
export async function loadAppearance(fallback: AppearanceMode = "system") {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    current = raw === "light" || raw === "dark" || raw === "system" ? raw : fallback;
  } catch {
    current = fallback;
  }
  colorScheme.set(current);
}
