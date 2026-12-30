import { I18nManager, Platform, type ViewStyle } from "react-native";

// The shop is Arabic: the whole app lays out right to left, whatever language the phone is set to.
if (Platform.OS !== "web") {
  I18nManager.allowRTL(true);
  I18nManager.swapLeftAndRightInRTL(false);
  // Takes effect from the next launch; the `rtl` style below covers this one.
  if (!I18nManager.isRTL) I18nManager.forceRTL(true);
}

/** Put on every screen root so layout flows right to left on the very first launch too. */
export const rtl = { direction: "rtl" } as ViewStyle & { direction: "rtl" | "ltr" };

/** English runs left to right; i18n flips this for the app's lifetime. */
export function setAppRtl(on: boolean) {
  rtl.direction = on ? "rtl" : "ltr";
}

/** First launch on a phone not yet switched to RTL: horizontal lists scroll from the left edge there. */
export const firstLaunchLtr = Platform.OS !== "web" && !I18nManager.isRTL;
