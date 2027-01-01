import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, useIsFocused } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useMemo } from "react";
import { FlatList, Linking, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AdCard } from "@/components/shop/ads";
import { AssistantFab } from "@/components/shop/AssistantFab";
import { BANNER_HEIGHT, BannerCarousel } from "@/components/shop/BannerCarousel";
import { Icon } from "@/components/shop/Icon";
import { ProductCard } from "@/components/shop/ProductCard";
import { ScrollTopButton, useScrollTop } from "@/components/shop/ScrollTop";
import { T } from "@/components/shop/T";
import { useTabBarClearance } from "@/components/shop/TabBar";
import { HList, SectionHeader } from "@/components/shop/ui";
import { useColumns } from "@/lib/layout";
import { buildFeed, type Ad, type FeedRow } from "@/lib/shop/ads";
import { useShopData } from "@/lib/shop/catalogue";
import { categoryStyle } from "@/lib/shop/catstyle";
import type { Category } from "@/lib/shop/data";
import { useI18n } from "@/lib/shop/i18n";
import { rtl } from "@/lib/shop/rtl";
import { useShop } from "@/lib/shop/store";
import { space, useThemeColors } from "@/lib/theme";

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const focused = useIsFocused();
  const { columns, width } = useColumns(150);
  const { products, ads } = useShopData();
  // The showroom card and a reels strip ride the feed as its first adverts, whatever the backend's campaigns are.
  const adverts = useMemo(() => [{ kind: "showroom", id: "showroom" } as Ad, { kind: "reels", id: "reels-strip" } as Ad, ...ads], [ads]);
  // One pass through the catalogue — no repeated rounds of the same products.
  const rows = useMemo(() => buildFeed(columns, products, adverts), [columns, products, adverts]);
  const st = useScrollTop<FlatList<FeedRow>>();

  return (
    <View className="flex-1 bg-background" style={rtl}>
      {focused ? <StatusBar style="light" /> : null}
      <FlatList<FeedRow>
        ref={st.ref}
        onScroll={st.onScroll}
        scrollEventThrottle={100}
        data={rows}
        keyExtractor={(row) => row.key}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={<HomeHeader top={insets.top} />}
        ListFooterComponent={<FeedFooter />}
        ItemSeparatorComponent={Gap}
        contentContainerStyle={{ paddingBottom: clearance + space.group }}
        renderItem={({ item }) =>
          item.kind === "ad" ? (
            <View className="px-margin">
              <AdCard ad={item.ad} />
            </View>
          ) : (
            <View className="flex-row gap-item px-margin">
              {item.items.map((product) => (
                <ProductCard key={product.id} product={product} width={width} />
              ))}
            </View>
          )
        }
      />
      <ScrollTopButton show={st.show} onPress={st.top} bottom={clearance + 14} />
      <AssistantFab bottom={clearance + 14} />
    </View>
  );
}

function Gap() {
  return <View style={{ height: space.item }} />;
}

/** The feed's closing note instead of looping the catalogue: send the customer to the living channel. */
function FeedFooter() {
  const { t } = useI18n();
  return (
    <View className="mx-margin mt-group items-center overflow-hidden rounded-card px-inset py-group" style={{ backgroundColor: "#0a1a15" }}>
      <View className="h-[52px] w-[52px] items-center justify-center rounded-full" style={{ backgroundColor: "#16332a" }}>
        <Icon name="camera" size={24} color="#87f2be" />
      </View>
      <T w="d" align="center" className="mt-item text-[18px] leading-[28px] text-white dark:text-white">
        {t("home.followInsta")}
      </T>
      <T align="center" className="mt-inline text-[13px] leading-[20px] text-white/65 dark:text-white/65">
        {t("home.followInstaSub")}
      </T>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={t("home.followInsta")}
        onPress={() => Linking.openURL("https://www.instagram.com/brand_electronic_ranya/").catch(() => {})}
        className="mt-item min-h-[46px] flex-row items-center gap-stack rounded-full px-inset active:opacity-70"
        style={{ backgroundColor: "#87f2be" }}
      >
        <Icon name="camera" size={17} color="#0c2a1c" />
        <T w="b" className="text-[14px] leading-[22px]" style={{ color: "#0c2a1c" }}>
          @brand_electronic_ranya
        </T>
      </Pressable>
    </View>
  );
}

function HomeHeader({ top }: { top: number }) {
  const c = useThemeColors();
  const { t } = useI18n();
  const { count } = useShop();
  const { banners, brands, categories } = useShopData();

  return (
    <View className="gap-group pb-item">
      <View>
        {/* The showroom's green wall: it runs up under the status bar and the banners stand half on it. */}
        <View className="absolute bg-primary" style={{ top: -600, start: 0, end: 0, bottom: BANNER_HEIGHT / 2 }} />

        <View className="flex-row items-center gap-item px-margin" style={{ paddingTop: top + space.stack }}>
          <Image
            source={require("../../assets/brand/logo.jpg")}
            accessibilityLabel={t("brand.logoAlt")}
            style={{ width: 48, height: 48, borderRadius: 14 }}
          />
          <View className="flex-1">
            <T w="d" className="text-[20px] leading-[30px] text-white dark:text-white">
              {t("brand.name")}
            </T>
            <T className="text-[13px] leading-[20px] text-white/80 dark:text-white/80">{t("home.tagline", { city: t("brand.city") })}</T>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={count ? t("common.cartCount", { n: count }) : t("common.cart")}
            onPress={() => router.push("/cart")}
            className="h-[44px] w-[44px] items-center justify-center rounded-control bg-white/15 active:opacity-60 dark:bg-white/15"
          >
            <Icon name={count ? "cart.fill" : "cart"} size={22} color={c.primaryForeground} />
            {count > 0 ? (
              <View className="absolute min-w-[20px] items-center rounded-full bg-neon px-inline" style={{ top: -6, end: -6 }}>
                <T w="b" align="center" className="text-[12px] leading-[20px] text-neon-foreground" style={{ fontVariant: ["tabular-nums"] }}>
                  {count}
                </T>
              </View>
            ) : null}
          </Pressable>
        </View>

        <Pressable
          accessibilityRole="search"
          accessibilityLabel={t("common.searchPh")}
          onPress={() => router.push("/search")}
          className="mx-margin mt-item min-h-[48px] flex-row items-center gap-stack rounded-control bg-card px-inset active:opacity-80"
        >
          <Icon name="magnifyingglass" size={20} color={c.mutedForeground} />
          <T className="flex-1 text-muted-foreground">{t("common.searchPh")}</T>
        </Pressable>

        <View className="mt-inset">
          <BannerCarousel banners={banners} />
        </View>
      </View>

      <View className="gap-stack">
        <SectionHeader title={t("home.categories")} action={t("common.allCategories")} href="/categories" />
        <HList data={categories} keyExtractor={(cat) => cat.id} renderItem={(cat) => <CategoryTile category={cat} />} />
      </View>

      <View className="gap-stack">
        <SectionHeader title={t("home.brands")} />
        <HList
          data={brands}
          gap={space.stack}
          keyExtractor={(b) => b}
          renderItem={(brand) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t("home.brandProducts", { name: brand })}
              onPress={() => router.push({ pathname: "/search", params: { q: brand } })}
              className="min-h-[48px] min-w-[88px] items-center justify-center rounded-control bg-card px-inset active:opacity-60"
            >
              <T w="b" align="center" className="text-[14px] leading-[22px]">
                {brand}
              </T>
            </Pressable>
          )}
        />
      </View>

      <SectionHeader title={t("home.discover")} />
    </View>
  );
}

function CategoryTile({ category }: { category: Category }) {
  const { categoryName } = useShopData();
  const name = categoryName(category.id);
  const style = categoryStyle(category.id);
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={name}
      onPress={() => router.push({ pathname: "/category/[id]", params: { id: category.id } })}
      className="overflow-hidden rounded-card active:opacity-80"
      style={{ width: 128, height: 160 }}
    >
      <LinearGradient colors={style.colors} start={{ x: 0.15, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0 }} />
      <View style={{ position: "absolute", end: -16, top: -22, opacity: 0.15, transform: [{ rotate: "-12deg" }] }} pointerEvents="none">
        <Icon name={style.icon} size={92} color="#ffffff" />
      </View>
      <View style={{ position: "absolute", top: 0, left: 0, right: 0, height: 1.5, backgroundColor: "rgba(255,255,255,0.35)" }} pointerEvents="none" />
      <View className="flex-1 items-center justify-center gap-stack p-item">
        <View className="h-[56px] w-[56px] items-center justify-center rounded-full" style={{ backgroundColor: "rgba(255,255,255,0.16)", borderWidth: 1, borderColor: "rgba(255,255,255,0.3)" }}>
          <Icon name={style.icon} size={27} color="#ffffff" />
        </View>
        <T w="b" align="center" numberOfLines={2} className="text-[13px] leading-[19px] text-white dark:text-white">
          {name}
        </T>
      </View>
    </Pressable>
  );
}
