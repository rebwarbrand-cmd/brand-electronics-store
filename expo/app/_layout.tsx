// Gesture handler must load before navigation modules (Expo Router requirement).
import { GestureHandlerRootView } from "react-native-gesture-handler";
import "../global.css";
import "../lib/shop/rtl";
const NotoKufiArabic_700Bold = require("../assets/fonts/NotoKufiArabic_700Bold.ttf");
const Vazirmatn_400Regular = require("../assets/fonts/Vazirmatn_400Regular.ttf");
const Vazirmatn_500Medium = require("../assets/fonts/Vazirmatn_500Medium.ttf");
const Vazirmatn_700Bold = require("../assets/fonts/Vazirmatn_700Bold.ttf");
import { useFonts } from "expo-font";
import Constants from "expo-constants";
import { Stack, ThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useLayoutEffect } from "react";
import { Platform, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { platformStackOptions } from "../components/native/stackOptions";
import { OSBridge } from "../components/os/OSBridge";
import { ExpandHost } from "../components/ui/ExpandCard";
import { ReduceMotionSync, useEntranceReady } from "../lib/motion";
import { loadAppearance } from "../lib/appearance";
import { I18nProvider, useI18n } from "../lib/shop/i18n";
import { registerForPush, usePushRouting } from "../lib/shop/push";
import { warmIdentity } from "../lib/shop/identity";
import { installDragScroll } from "../lib/webDragScroll";
import { CatalogueProvider } from "../lib/shop/catalogue";
import { rtl } from "../lib/shop/rtl";
import { ShopProvider } from "../lib/shop/store";
import { navigationThemes, palette, useAppColorScheme } from "../lib/theme";
import { ToastHost } from "../components/ui/Toast";

// Only Quick view has a document; the phone's type check has no DOM types.
declare const document: {
  documentElement: { classList: { toggle(token: string, force?: boolean): void } };
};

const userInterfaceStyle = Constants.expoConfig?.userInterfaceStyle ?? "light";

export const unstable_settings = { anchor: "(tabs)" };

/** Push registration runs once per launch; taps on notifications route into the shop. */
function PushBridge() {
  usePushRouting();
  useLayoutEffect(() => {
    // The automatic account signs in first so the token lands linked to it.
    warmIdentity();
    registerForPush();
  }, []);
  return null;
}

/** The nav tree — a component so screen titles re-translate when the language changes. */
function ShopStack({ colors }: { colors: (typeof palette)[keyof typeof palette] }) {
  useI18n();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        ...platformStackOptions,
        headerBackButtonDisplayMode: "minimal",
        headerShadowVisible: false,
        headerTintColor: colors.primary,
        headerTitleStyle: { fontFamily: "NotoKufiArabic_700Bold", color: colors.foreground },
        headerStyle: Platform.OS === "web" ? { backgroundColor: colors.background } : undefined,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="product/[id]" />
      {/* Pushed screens draw their own ScreenHeader: the native bar clips the Arabic brand font and lets content slide under it. */}
      <Stack.Screen name="category/[id]" />
      <Stack.Screen name="offers" />
      <Stack.Screen name="cart" />
      <Stack.Screen name="favorites" />
      <Stack.Screen name="checkout" />
      <Stack.Screen name="search" />
      <Stack.Screen name="orders" />
      <Stack.Screen name="assistant" />
    </Stack>
  );
}

export default function RootLayout() {
  const scheme = useAppColorScheme();
  const entranceReady = useEntranceReady();
  const [fontsLoaded, fontError] = useFonts({ NotoKufiArabic_700Bold, Vazirmatn_400Regular, Vazirmatn_500Medium, Vazirmatn_700Bold });
  const colors = palette[scheme];

  useLayoutEffect(() => {
    // Stored appearance choice (نهاري/ليلي/حسب النظام); first run follows userInterfaceStyle.
    loadAppearance(userInterfaceStyle === "automatic" ? "system" : userInterfaceStyle);
    // Desktop mice drag horizontal lists to scroll them (no-op on native).
    installDragScroll();
  }, []);

  useLayoutEffect(() => {
    // NativeWind's web store follows the OS while unpinned but only toggles <html>'s `dark` class from set().
    if (Platform.OS !== "web") return;
    document.documentElement.classList.toggle("dark", scheme === "dark");
  }, [scheme]);

  // A few milliseconds on Android and web, while storage answers which screens have had their entrance.
  if (!entranceReady || !(fontsLoaded || fontError)) return null;

  return (
    // Native gesture components need this root, and Expo Router does not provide it.
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider value={navigationThemes[scheme]}>
          <ReduceMotionSync />
          <OSBridge />
          <PushBridge />
          <StatusBar style="auto" />
          <I18nProvider>
            <CatalogueProvider>
              <ShopProvider>
                <ExpandHost>
                  {/* Screens mirror themselves: Arabic and Sorani read right to left. */}
                  <View style={[{ flex: 1 }, rtl]}>
                    <ShopStack colors={colors} />
                  </View>
                </ExpandHost>
                <ToastHost />
              </ShopProvider>
            </CatalogueProvider>
          </I18nProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
