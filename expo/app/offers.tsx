import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useMemo, useState } from "react";
import { FlatList, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/components/shop/Icon";
import { ScrollTopButton, useScrollTop } from "@/components/shop/ScrollTop";
import { ProductCard, useAddToCart } from "@/components/shop/ProductCard";
import { T } from "@/components/shop/T";
import { useColumns } from "@/lib/layout";
import { tick } from "@/lib/haptics";
import { neon, scrim } from "@/lib/shop/brand";
import { useShopData } from "@/lib/shop/catalogue";
import type { Product } from "@/lib/shop/data";
import { useI18n } from "@/lib/shop/i18n";
import { discountPercent, formatPrice } from "@/lib/shop/format";
import { rtl } from "@/lib/shop/rtl";
import { radius, space, useThemeColors } from "@/lib/theme";

const fill = { position: "absolute", top: 0, bottom: 0, left: 0, right: 0 } as const;

// The offers page is its own little app: pushed over the tabs, no bottom bar, a flash-sale look.
export default function OffersScreen() {
  const insets = useSafeAreaInsets();
  const { offers } = useShopData();
  const { columns, width } = useColumns(160);
  const deals = useMemo(() => [...offers()].sort((a, b) => discountPercent(b.price, b.oldPrice) - discountPercent(a.price, a.oldPrice)), [offers]);
  const st = useScrollTop<FlatList<Product>>();
  const { t } = useI18n();
  const best = deals[0];

  return (
    <View className="flex-1 bg-background" style={rtl}>
      <StatusBar style="light" />
      <FlatList
        ref={st.ref}
        onScroll={st.onScroll}
        scrollEventThrottle={100}
        key={columns}
        data={deals.slice(1)}
        numColumns={columns}
        keyExtractor={(p) => p.id}
        showsVerticalScrollIndicator={false}
        columnWrapperStyle={columns > 1 ? { gap: space.item, paddingHorizontal: space.margin } : undefined}
        ItemSeparatorComponent={() => <View style={{ height: space.item }} />}
        contentContainerStyle={{ paddingBottom: insets.bottom + space.group }}
        renderItem={({ item }) => <ProductCard product={item} width={width} />}
        ListHeaderComponent={
          <View className="gap-group pb-item">
            <OffersTopBar top={insets.top} count={deals.length} />
            {best ? <DealOfTheDay product={best} /> : null}
            <FlashRow deals={deals} />
            <T w="d" className="px-margin text-[20px] leading-[32px]">
              {t("home.allOffers")}
            </T>
          </View>
        }
      />
      <ScrollTopButton show={st.show} onPress={st.top} bottom={insets.bottom + 20} />
    </View>
  );
}

function OffersTopBar({ top, count }: { top: number; count: number }) {
  const c = useThemeColors();
  const { t, isRtl } = useI18n();
  return (
    <View className="overflow-hidden pb-group" style={{ borderBottomLeftRadius: radius.card, borderBottomRightRadius: radius.card }}>
      {/* Deep forest wall with a static jewel shine — the owner wants richness without motion. */}
      <LinearGradient colors={["#0c3527", "#1b7a5c"]} start={{ x: 0.2, y: 0 }} end={{ x: 0.9, y: 1 }} style={fill} />
      {/* oversized ghost percent — pure decoration, perfectly still */}
      <View style={{ position: "absolute", top: -30, left: -18, opacity: 0.07, transform: [{ rotate: "-12deg" }] }}>
        <T w="d" className="text-[190px] leading-[190px] text-white">
          %
        </T>
      </View>
      <View className="flex-row items-center gap-item px-margin" style={{ paddingTop: top + space.stack }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("common.back")}
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
          className="h-[44px] w-[44px] items-center justify-center rounded-full bg-white/15 active:opacity-60 dark:bg-white/15"
        >
          <Icon name={isRtl ? "chevron.right" : "chevron.left"} size={22} color={c.primaryForeground} />
        </Pressable>
        <T w="d" className="flex-1 text-[22px] leading-[34px] text-white dark:text-white">
          {t("offers.title")}
        </T>
        {/* the flame rests inside a frosted glass disc — static by design */}
        <View className="h-[46px] w-[46px] items-center justify-center rounded-full bg-white/12" style={{ borderWidth: 1, borderColor: "rgba(255,255,255,0.25)" }}>
          <Icon name="flame.fill" size={24} color={neon.fill} />
        </View>
      </View>

      <View className="mt-inset gap-inset px-margin">
        <View className="gap-inline">
          <T w="d" className="text-[30px] leading-[42px] text-white dark:text-white">
            {t("offers.tagline", { n: count })}
          </T>
          <T className="text-[14px] leading-[22px] text-white/75 dark:text-white/75">
            {t("offers.heroSub")}
          </T>
        </View>
        <Countdown />
      </View>
    </View>
  );
}

/** Seconds to local midnight — the deals reset with the day. */
function useSecondsToMidnight(): number {
  const [left, setLeft] = useState(() => Math.max(0, Math.floor((new Date().setHours(24, 0, 0, 0) - Date.now()) / 1000)));
  useEffect(() => {
    const t = setInterval(() => setLeft(Math.max(0, Math.floor((new Date().setHours(24, 0, 0, 0) - Date.now()) / 1000))), 1000);
    return () => clearInterval(t);
  }, []);
  return left;
}

function Countdown() {
  const { t } = useI18n();
  const left = useSecondsToMidnight();
  const parts: { v: number; label: string }[] = [
    { v: Math.floor(left / 3600), label: t("offers.hours") },
    { v: Math.floor((left % 3600) / 60), label: t("offers.minutes") },
    { v: left % 60, label: t("offers.seconds") },
  ];
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    <View className="gap-stack">
      <View className="flex-row items-center gap-stack">
        <Icon name="timer" size={17} color="rgba(255,255,255,0.8)" />
        <T w="m" className="text-[13px] leading-[20px] text-white/80 dark:text-white/80">
          {t("offers.endsIn")}
        </T>
      </View>
      {/* frosted digit boxes — the clock reads as an instrument, not a ticker */}
      <View className="flex-row gap-stack" style={{ direction: "ltr" }}>
        {parts.map((p) => (
          <View key={p.label} className="items-center gap-inline">
            <View className="min-w-[58px] items-center rounded-2xl bg-white/12 px-item py-stack" style={{ borderWidth: 1, borderColor: "rgba(255,255,255,0.22)" }}>
              <T w="d" className="text-[24px] leading-[32px] text-white dark:text-white" style={{ fontVariant: ["tabular-nums"] }}>
                {pad(p.v)}
              </T>
            </View>
            <T className="text-[11px] leading-[16px] text-white/70 dark:text-white/70">{p.label}</T>
          </View>
        ))}
      </View>
    </View>
  );
}

/** The deepest discount gets a hero card of its own. */
function DealOfTheDay({ product }: { product: Product }) {
  const c = useThemeColors();
  const { t } = useI18n();
  const addToCart = useAddToCart();
  const off = discountPercent(product.price, product.oldPrice);
  return (
    <View className="px-margin">
      <View className="overflow-hidden rounded-card bg-primary">
        <Image source={product.image} contentFit="cover" transition={200} style={fill} />
        <LinearGradient colors={[scrim.deep, scrim.soft, scrim.clear]} start={{ x: 1, y: 0.5 }} end={{ x: 0.1, y: 0.5 }} style={fill} />
        <View className="gap-stack p-inset">
          <View className="self-start rounded-full bg-neon px-item">
            <T w="b" className="text-[13px] leading-[28px] text-neon-foreground">
              {t("offers.dealOfDay", { n: off })}
            </T>
          </View>
          <View style={{ maxWidth: "68%" }}>
            <T w="d" className="text-[24px] leading-[38px] text-white dark:text-white">
              {product.name}
            </T>
            <View className="flex-row items-baseline gap-stack">
              <T w="d" className="text-[26px] leading-[40px] text-neon">
                {formatPrice(product.price)}
              </T>
              {product.oldPrice ? (
                <T className="text-[14px] leading-[22px] text-white/80 dark:text-white/80" style={{ textDecorationLine: "line-through" }}>
                  {formatPrice(product.oldPrice)}
                </T>
              ) : null}
            </View>
          </View>
          <View className="flex-row gap-stack pt-inline">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t("common.addAria", { name: product.name })}
              onPress={() => {
                tick();
                addToCart(product);
              }}
              className="min-h-[48px] flex-row items-center gap-stack rounded-full bg-neon px-inset active:opacity-80"
            >
              <Icon name="cart.fill" size={18} color={scrim.deep} />
              <T w="b" className="text-[14px] leading-[22px] text-neon-foreground">
                {t("common.addToCart")}
              </T>
            </Pressable>
            <Pressable
              accessibilityRole="link"
              accessibilityLabel={t("offers.view", { name: product.name })}
              onPress={() => router.push({ pathname: "/product/[id]", params: { id: product.id } })}
              className="min-h-[48px] items-center justify-center rounded-full bg-white/15 px-inset active:opacity-80 dark:bg-white/15"
            >
              <T w="b" className="text-[14px] leading-[22px] text-white dark:text-white">
                {t("offers.details")}
              </T>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

/** A sideways strip of the next-best deals, each with its discount chip. */
function FlashRow({ deals }: { deals: readonly Product[] }) {
  const c = useThemeColors();
  const { t } = useI18n();
  const rest = deals.slice(1, 7);
  if (!rest.length) return null;
  return (
    <View className="gap-stack">
      <View className="flex-row items-center gap-stack px-margin">
        <Icon name="bolt" size={20} color={c.primary} />
        <T w="d" className="text-[20px] leading-[32px]">
          {t("offers.flash")}
        </T>
      </View>
      <FlatList
        horizontal
        data={rest}
        keyExtractor={(p) => p.id}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: space.margin, gap: space.item }}
        renderItem={({ item }) => <FlashDeal product={item} />}
      />
    </View>
  );
}

function FlashDeal({ product }: { product: Product }) {
  const { t } = useI18n();
  const off = discountPercent(product.price, product.oldPrice);
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${product.name}، ${t("common.off", { n: off })}`}
      onPress={() => router.push({ pathname: "/product/[id]", params: { id: product.id } })}
      className="overflow-hidden rounded-card bg-card active:opacity-80"
      style={{ width: 150 }}
    >
      <View className="bg-white dark:bg-white" style={{ aspectRatio: 1 }}>
        <Image source={product.image} contentFit="contain" transition={200} style={{ flex: 1 }} />
        <View className="absolute rounded-full bg-neon px-stack" style={{ top: space.stack, start: space.stack }}>
          <T w="b" className="text-[12px] leading-[20px] text-neon-foreground">
            {t("common.off", { n: off })}
          </T>
        </View>
      </View>
      <View className="gap-inline p-item">
        <T w="m" numberOfLines={2} className="min-h-[40px] text-[13px] leading-[20px]">
          {product.name}
        </T>
        <T w="b" className="text-[14px] leading-[22px] text-primary dark:text-neon">
          {formatPrice(product.price)}
        </T>
      </View>
    </Pressable>
  );
}
