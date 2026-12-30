import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Linking, Pressable, View } from "react-native";
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withSpring, withTiming } from "react-native-reanimated";

import { useReduceMotion } from "@/lib/motion";
import type { Ad } from "@/lib/shop/ads";
import { useShopData } from "@/lib/shop/catalogue";
import { scrim, store } from "@/lib/shop/brand";
import { discountPercent, formatPrice } from "@/lib/shop/format";
import { tr, useI18n } from "@/lib/shop/i18n";
import { useThemeColors } from "@/lib/theme";

import { Icon } from "./Icon";
import { useLoop } from "./motion";
import { ReelsAd } from "./ReelsAd";
import { ShowroomCard } from "./ShowroomCard";
import { T } from "./T";

const fill = { position: "absolute", top: 0, bottom: 0, left: 0, right: 0 } as const;
const openProduct = (id: string) => router.push({ pathname: "/product/[id]", params: { id } });

/** A bundled campaign's tagline translates by its ad id; a server-only line keeps its stored text. */
function adLine(id: string, fallbackLine: string): string {
  const key = `adLine.${id}`;
  const s = tr(key);
  return s === key ? fallbackLine : s;
}

/** One advert in the home feed. */
export function AdCard({ ad }: { ad: Ad }) {
  switch (ad.kind) {
    case "flash":
      return <FlashAd productId={ad.productId} />;
    case "spot":
      return <SpotAd productId={ad.productId} line={adLine(ad.id, ad.line)} />;
    case "brand":
      return <BrandAd brand={ad.brand} line={adLine(ad.id, ad.line)} image={ad.image} />;
    case "ticker":
      return <TickerAd words={ad.words} />;
    case "visit":
      return <VisitAd image={ad.image} />;
    case "showroom":
      return <ShowroomCard />;
    case "reels":
      return <ReelsAd />;
  }
}

function AdTag({ light }: { light?: boolean }) {
  return (
    <View className={light ? "self-start rounded-full bg-black/10 px-stack dark:bg-black/10" : "self-start rounded-full bg-white/20 px-stack dark:bg-white/20"}>
      <T w="m" className={light ? "text-[11px] leading-[18px] text-neon-foreground" : "text-[11px] leading-[18px] text-white dark:text-white"}>
        {tr("common.ad")}
      </T>
    </View>
  );
}

/** Flashes through its frames like an animated advert: the discount, the product, the call to act. */
function FlashAd({ productId }: { productId: string }) {
  const { t } = useI18n();
  const { findProduct } = useShopData();
  const product = findProduct(productId);
  const reduce = useReduceMotion();
  const [frame, setFrame] = useState(0);
  const pop = useSharedValue(1);
  useEffect(() => {
    if (reduce) return;
    const timer = setInterval(() => setFrame((f) => (f + 1) % 3), 950);
    return () => clearInterval(timer);
  }, [reduce]);
  useEffect(() => {
    if (reduce) return;
    pop.value = 0.86;
    pop.value = withSpring(1, { dampingRatio: 0.55, duration: 420 });
  }, [frame, reduce, pop]);
  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  if (!product) return null;

  const off = discountPercent(product.price, product.oldPrice);
  const frames = [off > 0 ? t("common.off", { n: off }) : t("common.specialOffer"), formatPrice(product.price), t("common.orderNow")];
  const bright = frame % 2 === 0;
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={t("common.adAria", { name: product.name, detail: `${frames[0]}، ${formatPrice(product.price)}` })}
      onPress={() => openProduct(product.id)}
      className={bright ? "min-h-[132px] flex-row items-center gap-item rounded-card bg-neon p-item active:opacity-90" : "min-h-[132px] flex-row items-center gap-item rounded-card bg-primary p-item active:opacity-90"}
    >
      <View className="overflow-hidden rounded-[14px] bg-white dark:bg-white" style={{ width: 108, height: 108 }}>
        <Image source={product.image} contentFit="contain" style={{ flex: 1 }} />
      </View>
      <View className="flex-1 gap-inline">
        <AdTag light={bright} />
        <Animated.View style={popStyle}>
          <T w="d" numberOfLines={1} className={bright ? "text-[28px] leading-[44px] text-neon-foreground" : "text-[28px] leading-[44px] text-white dark:text-white"}>
            {frames[frame]}
          </T>
        </Animated.View>
        <T w="m" numberOfLines={1} className={bright ? "text-[14px] leading-[22px] text-neon-foreground" : "text-[14px] leading-[22px] text-white/90 dark:text-white/90"}>
          {product.name}
        </T>
      </View>
    </Pressable>
  );
}

/** A product that floats in place while its discount tag breathes. */
function SpotAd({ productId, line }: { productId: string; line: string }) {
  const { t } = useI18n();
  const { findProduct } = useShopData();
  const product = findProduct(productId);
  const float = useLoop(1800);
  const beat = useLoop(700);
  const floatStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -5 + 10 * float.value }, { rotate: `${-2 + 4 * float.value}deg` }] }));
  const beatStyle = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.12 * beat.value }] }));
  if (!product) return null;
  const off = discountPercent(product.price, product.oldPrice);
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={t("common.adAria", { name: product.name, detail: `${line}، ${formatPrice(product.price)}` })}
      onPress={() => openProduct(product.id)}
      className="min-h-[168px] flex-row items-center gap-item overflow-hidden rounded-card bg-secondary p-inset active:opacity-90"
    >
      <View className="flex-1 gap-inline">
        <View className="self-start rounded-full bg-card px-stack">
          <T w="m" className="text-[11px] leading-[18px] text-muted-foreground">
            {t("common.ad")}
          </T>
        </View>
        <T w="d" className="text-[20px] leading-[32px]">
          {line}
        </T>
        <T numberOfLines={1} className="text-[14px] leading-[22px] text-muted-foreground">
          {product.name}
        </T>
        <View className="flex-row items-center gap-stack">
          <T w="b" className="text-[17px] leading-[26px] text-primary dark:text-neon">
            {formatPrice(product.price)}
          </T>
          {product.oldPrice ? (
            <T className="text-[13px] leading-[20px] text-muted-foreground" style={{ textDecorationLine: "line-through" }}>
              {formatPrice(product.oldPrice)}
            </T>
          ) : null}
        </View>
      </View>
      <View style={{ width: 124, height: 124 }}>
        <Animated.View style={[{ flex: 1 }, floatStyle]}>
          <View className="flex-1 overflow-hidden rounded-[18px] bg-white dark:bg-white">
            <Image source={product.image} contentFit="contain" style={{ flex: 1 }} />
          </View>
        </Animated.View>
        {off > 0 ? (
          <Animated.View style={[{ position: "absolute", top: -6, left: -6 }, beatStyle]}>
            <View className="h-[44px] w-[44px] items-center justify-center rounded-full bg-neon">
              <T w="b" align="center" className="text-[13px] leading-[18px] text-neon-foreground">
                {off}%
              </T>
            </View>
          </Animated.View>
        ) : null}
      </View>
    </Pressable>
  );
}

/** A still advert for one of the brands the store carries. */
function BrandAd({ brand, line, image }: { brand: string; line: string; image: Ad extends infer A ? (A extends { kind: "brand"; image: infer I } ? I : never) : never }) {
  const { t } = useI18n();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={t("common.adAria", { name: brand, detail: line })}
      onPress={() => router.push({ pathname: "/search", params: { q: brand } })}
      className="overflow-hidden rounded-card bg-primary active:opacity-90"
      style={{ height: 176 }}
    >
      <Image source={image} contentFit="cover" transition={200} style={fill} />
      <LinearGradient colors={[scrim.soft, scrim.deep]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={fill} />
      <View className="flex-1 justify-between p-inset">
        <AdTag />
        <View className="gap-inline">
          <T w="b" className="text-[30px] leading-[40px] text-white dark:text-white">
            {brand}
          </T>
          <T className="text-[15px] leading-[24px] text-white/90 dark:text-white/90">{line}</T>
          <View className="mt-inline self-start rounded-full bg-neon px-item">
            <T w="b" className="text-[13px] leading-[28px] text-neon-foreground">
              {t("common.shop", { name: brand })}
            </T>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

/** A strip of brand names that keeps rolling past. */
function TickerAd({ words }: { words: readonly string[] }) {
  const { t } = useI18n();
  const reduce = useReduceMotion();
  const [run, setRun] = useState(0);
  const x = useSharedValue(0);
  useEffect(() => {
    if (reduce || run <= 0) {
      x.value = 0;
      return;
    }
    x.value = 0;
    x.value = withRepeat(withTiming(-run, { duration: run * 28, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(x);
  }, [reduce, run, x]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const strip = (hidden: boolean) => (
    <View
      accessibilityElementsHidden={hidden}
      importantForAccessibility={hidden ? "no-hide-descendants" : "auto"}
      onLayout={hidden ? undefined : (e) => setRun(e.nativeEvent.layout.width)}
      style={{ flexDirection: "row", alignItems: "center" }}
    >
      {words.map((word) => (
        <View key={word} style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 14, gap: 28 }}>
          <T w="b" className="text-[18px] leading-[28px] text-white dark:text-white">
            {word}
          </T>
          <View className="h-[6px] w-[6px] rounded-full bg-neon" />
        </View>
      ))}
    </View>
  );
  return (
    <View accessibilityLabel={t("ads.brands", { words: words.join("، ") })} className="overflow-hidden rounded-card bg-primary" style={{ height: 60, justifyContent: "center", direction: "ltr" }}>
      <Animated.View style={[{ flexDirection: "row", alignSelf: "flex-start" }, style]}>
        {strip(false)}
        {strip(true)}
        {strip(true)}
      </Animated.View>
    </View>
  );
}

/** A still advert for the showroom itself. */
function VisitAd({ image }: { image: Ad extends infer A ? (A extends { kind: "visit"; image: infer I } ? I : never) : never }) {
  const c = useThemeColors();
  const { t } = useI18n();
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={t("ads.visitAria")} onPress={() => Linking.openURL(store.maps).catch(() => {})} className="overflow-hidden rounded-card bg-primary active:opacity-90" style={{ height: 176 }}>
      <Image source={image} contentFit="cover" transition={200} style={fill} />
      <LinearGradient colors={[scrim.clear, scrim.deep]} start={{ x: 0, y: 0.2 }} end={{ x: 0, y: 1 }} style={fill} />
      <View className="flex-1 justify-end gap-inline p-inset">
        <T w="d" className="text-[22px] leading-[34px] text-white dark:text-white">
          {t("ads.visit", { city: t("brand.city") })}
        </T>
        <View className="flex-row items-center gap-stack">
          <Icon name="mappin" size={18} color={c.primaryForeground} />
          <T numberOfLines={1} className="flex-1 text-[14px] leading-[22px] text-white/90 dark:text-white/90">
            {t("brand.addressShort")}
          </T>
        </View>
      </View>
    </Pressable>
  );
}
