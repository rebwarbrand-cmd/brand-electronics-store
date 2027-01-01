import type { BottomTabBarProps } from "expo-router/js-tabs";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { tick } from "@/lib/haptics";
import { useReduceMotion } from "@/lib/motion";
import { neon } from "@/lib/shop/brand";
import { dirNow, tr, useI18n } from "@/lib/shop/i18n";
import { CENTER_TAB, TABS } from "@/lib/tabs";
import { hairline, useThemeColors } from "@/lib/theme";
import { useToastClearance } from "@/lib/toast-clearance";

import { Icon } from "./Icon";
import { T } from "./T";

const BAR = 64;
// How far the offers button stands above the bar.
const RAISE = 22;
const CENTER = 62;
const PILL_GAP = 6;

type Route = BottomTabBarProps["state"]["routes"][number];

/** Bottom space a tab screen's scroll content needs to clear the tab bar. */
export function useTabBarClearance(): number {
  return BAR + useSafeAreaInsets().bottom;
}

/** The app's own tab bar: a grey pill slides to the chosen tab, and the offers button stands raised in the middle. */
export function ShopTabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const c = useThemeColors();
  useI18n(); // labels and the bar's direction follow a language switch
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const [width, setWidth] = useState(0);
  useToastClearance(BAR + RAISE);

  // Laid out left to right by hand so the pill's position is the same on every phone language:
  // routes reversed for RTL, and the offers page's button sits fixed in the middle slot — it opens
  // /offers as its own screen, so it is a placeholder here, not a route.
  const routes = state.routes;
  const mid = Math.ceil(routes.length / 2);
  const reading: (Route | null)[] = [...routes.slice(0, mid), null, ...routes.slice(mid)];
  // Right-to-left languages read the bar from the right edge; English lays it out as-is.
  const visual = dirNow() === "rtl" ? [...reading].reverse() : reading;
  const focusedKey = routes[state.index]?.key;
  const focusedVisual = Math.max(0, visual.findIndex((r) => r?.key === focusedKey));
  const slot = visual.length ? width / visual.length : 0;

  const pos = useSharedValue(focusedVisual);
  useEffect(() => {
    pos.value = reduce ? focusedVisual : withSpring(focusedVisual, { dampingRatio: 0.82, duration: 480 });
  }, [focusedVisual, reduce, pos]);
  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: pos.value * slot + PILL_GAP }] }), [slot]);

  return (
    <View pointerEvents="box-none" style={{ position: "absolute", left: 0, right: 0, bottom: 0, direction: "ltr" }}>
      <View
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: BAR + insets.bottom,
          backgroundColor: c.card,
          borderTopWidth: hairline,
          borderTopColor: c.border,
        }}
      />
      <View
        accessibilityRole="tablist"
        pointerEvents="box-none"
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={{ flexDirection: "row", alignItems: "flex-end", height: BAR + RAISE, marginBottom: insets.bottom }}
      >
        {slot > 0 ? (
          <Animated.View
            pointerEvents="none"
            style={[
              { position: "absolute", left: 0, top: RAISE + PILL_GAP, width: slot - PILL_GAP * 2, height: BAR - PILL_GAP * 2, borderRadius: (BAR - PILL_GAP * 2) / 2, backgroundColor: c.secondary },
              pill,
            ]}
          />
        ) : null}
        {visual.map((route, i) => {
          if (route === null) {
            const label = tr(TABS.find((t) => t.name === CENTER_TAB)?.titleKey ?? "tab.offers");
            return <OffersButton key="offers" label={label} onPress={() => { tick(); router.push("/offers"); }} />;
          }
          const tab = TABS.find((t) => t.name === route.name);
          const focused = route.key === focusedKey;
          const label = tab ? tr(tab.titleKey) : (descriptors[route.key]?.options.title ?? route.name);
          const onPress = () => {
            const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
            if (focused || event.defaultPrevented) return;
            tick();
            navigateToTab(route.key);
          };
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={label}
              onPress={onPress}
              style={{ flex: 1, height: BAR, alignItems: "center", justifyContent: "center", gap: 2 }}
              className="active:opacity-60"
            >
              <Icon name={focused ? (tab?.selected ?? "circle.fill") : (tab?.icon ?? "circle")} size={24} color={focused ? c.primary : c.mutedForeground} />
              <T w={focused ? "b" : "m"} align="center" numberOfLines={1} className={focused ? "text-[12px] leading-[18px] text-primary" : "text-[12px] leading-[18px] text-muted-foreground"}>
                {label}
              </T>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/**
 * The raised offers button: a static gradient jewel. The owner asked for zero motion —
 * a control you aim at should never breathe, sway or drift — so the shape alone carries
 * the energy: a tilted squircle in the neon-to-forest gradient with the flame cut white.
 */
function OffersButton({ label, onPress }: { label: string; onPress: () => void }) {
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${label}، ${tr("tab.offersHint")}`}
      onPress={onPress}
      style={{ flex: 1, height: BAR + RAISE, alignItems: "center", justifyContent: "flex-end", paddingBottom: 5 }}
      className="active:opacity-80"
    >
      {({ pressed }) => (
        <>
          <View style={{ width: CENTER, height: CENTER, alignItems: "center", justifyContent: "center" }}>
            <View style={{ transform: [{ rotate: "-8deg" }, { scale: pressed ? 0.92 : 1 }] }}>
              <LinearGradient
                colors={["#3ddc84", "#1b7a5c"]}
                start={{ x: 0.1, y: 0 }}
                end={{ x: 0.9, y: 1 }}
                style={{
                  width: CENTER - 8,
                  height: CENTER - 8,
                  borderRadius: 19,
                  borderWidth: 3,
                  borderColor: c.card,
                  alignItems: "center",
                  justifyContent: "center",
                  shadowColor: "#1b7a5c",
                  shadowOpacity: 0.45,
                  shadowRadius: 10,
                  shadowOffset: { width: 0, height: 4 },
                  elevation: 8,
                }}
              >
                {/* glass crescent across the top — the static jewel's only shine */}
                <View
                  style={{
                    position: "absolute",
                    top: 2,
                    left: 6,
                    right: 6,
                    height: (CENTER - 8) * 0.32,
                    borderRadius: 14,
                    backgroundColor: "rgba(255,255,255,0.22)",
                  }}
                />
                <View style={{ transform: [{ rotate: "8deg" }] }}>
                  <Icon name="flame.fill" size={27} color="#fff" />
                </View>
              </LinearGradient>
            </View>
            <View className="absolute rounded-full bg-neon px-inline" style={{ top: -2, right: -6 }}>
              <T w="b" align="center" className="text-[11px] leading-[18px] text-neon-foreground">
                %
              </T>
            </View>
          </View>
          <T w="b" align="center" numberOfLines={1} className="text-[12px] leading-[18px] text-primary">
            {label}
          </T>
        </>
      )}
    </Pressable>
  );
}
