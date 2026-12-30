// Gesture handler must load before navigation modules (Expo Router requirement).
import { GestureHandlerRootView } from "react-native-gesture-handler";
import "../global.css";
import "../lib/shop/rtl";
import { NotoKufiArabic_700Bold } from "@expo-google-fonts/noto-kufi-arabic/700Bold";
import { Vazirmatn_400Regular } from "@expo-google-fonts/vazirmatn/400Regular";
import { Vazirmatn_500Medium } from "@expo-google-fonts/vazirmatn/500Medium";
import { Vazirmatn_700Bold } from "@expo-google-fonts/vazirmatn/700Bold";
import { useFonts } from "expo-font";
import Constants from "expo-constants";
import { Stack, ThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useLayoutEffect } from "react";
import { Platform, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { LovablePreviewErrorReporter } from "../components/lovable-preview-error-reporter";
import { isEmbeddedWeb, LovablePreviewSafeArea } from "../components/lovable-preview-safe-area";
import { LovablePreviewTextSelection } from "../components/lovable-preview-text-selection";
import { LovableSimulatorGuard } from "../components/lovable-simulator-guard";
import { platformStackOptions } from "../components/native/stackOptions";
import { OSBridge } from "../components/os/OSBridge";
import { ExpandHost } from "../components/ui/ExpandCard";
import { ReduceMotionSync, useEntranceReady } from "../lib/motion";
import { loadAppearance } from "../lib/appearance";
import { I18nProvider, tr, useI18n } from "../lib/shop/i18n";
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

// A screen opened directly by a reload gets the home screen under it, so back works.
// Resolved from existing routes: an anchor naming a missing route throws on launch.
const homeRoutes =
  __DEV__ && isEmbeddedWeb
    ? require.context("./", true, /^\.\/(?:(?:\([^/]+\)\/)?index|\([^/]+\)\/_layout)\.[jt]sx?$/)
    : null;

/** Returns the route name of the app's home screen, or undefined when there is no single one. */
function findHomeRoute(routeFiles: string[]): string | undefined {
  const groups = routeFiles
    .filter((file) => /\/index\.[jt]sx?$/.test(file))
    .map((file) => /^\.\/(\([^/]+\))\//.exec(file)?.[1]);
  if (groups.includes(undefined)) return "index";
  if (groups.length !== 1) return undefined;
  // A group without its own _layout names its home route "(group)/index".
  const group = groups[0];
  // Expo Router splits an array group such as "(home,search)" into routes named per member.
  if (group?.includes(",")) return undefined;
  return routeFiles.some((file) => file.startsWith(`./${group}/_layout.`)) ? group : `${group}/index`;
}

export const unstable_settings = {
  get anchor() {
    return homeRoutes ? findHomeRoute(homeRoutes.keys()) : undefined;
  },
};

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
      <Stack.Screen name="category/[id]" options={{ headerShown: true, title: "" }} />
      <Stack.Screen name="offers" options={{ headerShown: false }} />
      <Stack.Screen name="cart" options={{ headerShown: true, title: tr("cart.title") }} />
      <Stack.Screen name="favorites" options={{ headerShown: true, title: tr("fav.title") }} />
      <Stack.Screen name="checkout" options={{ headerShown: true, title: tr("checkout.title") }} />
      <Stack.Screen name="search" options={{ headerShown: true, title: tr("search.title") }} />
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
        <LovablePreviewErrorReporter>
          <LovablePreviewSafeArea>
            <LovableSimulatorGuard>
              <ThemeProvider value={navigationThemes[scheme]}>
                <LovablePreviewTextSelection />
                <ReduceMotionSync />
                <OSBridge />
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
            </LovableSimulatorGuard>
          </LovablePreviewSafeArea>
        </LovablePreviewErrorReporter>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
