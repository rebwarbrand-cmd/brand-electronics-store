import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, type Href } from "expo-router";
import { useEffect, useState } from "react";
import { Linking, Pressable, useWindowDimensions, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";

import { READABLE_WIDTH } from "@/lib/layout";
import { useReduceMotion } from "@/lib/motion";
import { scrim, store } from "@/lib/shop/brand";
import type { Banner } from "@/lib/shop/data";
import { tr } from "@/lib/shop/i18n";
import { rtl } from "@/lib/shop/rtl";
import { space } from "@/lib/theme";

import { T } from "./T";

export const BANNER_HEIGHT = 176;
const EVERY = 4000;
const fill = { position: "absolute", top: 0, bottom: 0, left: 0, right: 0 } as const;

/** The offers at the top of the shop: every few seconds the next one slides in from the left; a swipe moves it too. */
export function BannerCarousel({ banners }: { banners: readonly Banner[] }) {
  const { width: screen } = useWindowDimensions();
  const reduce = useReduceMotion();
  const width = Math.min(screen, READABLE_WIDTH) - space.margin * 2;
  const side = (screen - width) / 2;
  const stride = width + space.item;
  const last = banners.length - 1;

  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(false);
  const base = useSharedValue(0);
  const drag = useSharedValue(0);

  useEffect(() => {
    base.value = reduce ? index * stride : withSpring(index * stride, { dampingRatio: 1, duration: 600 });
  }, [index, stride, reduce, base]);

  useEffect(() => {
    if (reduce || held || last < 1) return;
    const timer = setInterval(() => setIndex((i) => (i >= last ? 0 : i + 1)), EVERY);
    return () => clearInterval(timer);
  }, [reduce, held, last, index]);

  const pan = usePanGesture({
    runOnJS: true,
    activeOffsetX: [-12, 12],
    failOffsetY: [-12, 12],
    onActivate: () => setHeld(true),
    onUpdate: (e) => {
      drag.value = e.translationX;
    },
    onDeactivate: (e) => {
      // Dragging right brings the next one in from the left.
      const step = e.translationX > 40 ? 1 : e.translationX < -40 ? -1 : 0;
      setIndex((i) => Math.min(last, Math.max(0, i + step)));
      drag.value = withSpring(0, { dampingRatio: 1, duration: 400 });
    },
    onFinalize: () => setHeld(false),
  });

  const track = useAnimatedStyle(() => ({ transform: [{ translateX: base.value + drag.value }] }));

  return (
    // Off-screen slides sit outside this box; without clipping they widen the page's scroll overflow on web,
    // and any scroll-into-view then drags the whole screen sideways.
    <View style={{ height: BANNER_HEIGHT, direction: "ltr", overflow: "hidden" }}>
      <GestureDetector gesture={pan}>
        <Animated.View style={[{ height: BANNER_HEIGHT }, track]}>
          {banners.map((banner, k) => (
            <View key={banner.id} style={[{ position: "absolute", top: 0, left: side - k * stride, width, height: BANNER_HEIGHT }, rtl]}>
              <BannerCard banner={banner} hidden={k !== index} />
            </View>
          ))}
        </Animated.View>
      </GestureDetector>
      <View pointerEvents="none" style={{ position: "absolute", bottom: space.stack, left: side + space.inset, flexDirection: "row", gap: 6 }}>
        {banners.map((banner, k) => (
          <View key={banner.id} className={k === index ? "h-[6px] w-[18px] rounded-full bg-neon" : "h-[6px] w-[6px] rounded-full bg-white/60 dark:bg-white/60"} />
        ))}
      </View>
    </View>
  );
}

/** A bundled banner's copy translates by its id; a server-only banner keeps its stored text. */
function bnr(banner: Banner, field: "title" | "detail" | "cta"): string {
  const key = `bnr.${banner.id}.${field}`;
  const s = tr(key);
  return s === key ? banner[field] : s;
}

function BannerCard({ banner, hidden }: { banner: Banner; hidden: boolean }) {
  const title = bnr(banner, "title");
  const detail = bnr(banner, "detail");
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${title}، ${detail}`}
      accessibilityElementsHidden={hidden}
      importantForAccessibility={hidden ? "no-hide-descendants" : "auto"}
      onPress={() => banner.href === "/store" ? Linking.openURL(store.maps).catch(() => {}) : router.push(banner.href as Href)}
      className="flex-1 overflow-hidden rounded-card bg-primary active:opacity-90"
    >
      <Image source={banner.image} contentFit="cover" contentPosition="left" transition={200} style={fill} />
      <LinearGradient colors={[scrim.clear, scrim.deep]} start={{ x: 0.25, y: 0 }} end={{ x: 0.85, y: 0 }} style={fill} />
      {/* The photographs keep their right half empty for these words. */}
      <View className="flex-1 justify-center gap-stack p-inset" style={{ width: "62%" }}>
        <T w="d" className="text-[20px] leading-[32px] text-white dark:text-white">
          {title}
        </T>
        <T className="text-[14px] leading-[22px] text-white/85 dark:text-white/85">{detail}</T>
        <View className="mt-inline self-start rounded-full bg-neon px-item">
          <T w="b" className="text-[13px] leading-[28px] text-neon-foreground">
            {bnr(banner, "cta")}
          </T>
        </View>
      </View>
    </Pressable>
  );
}
