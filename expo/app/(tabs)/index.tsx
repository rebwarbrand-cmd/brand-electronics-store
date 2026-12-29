import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, useIsFocused, type Href } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Platform, Pressable, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { Icon } from "@/components/shop/Icon";
import { ProductCard } from "@/components/shop/ProductCard";
import { ProductGrid } from "@/components/shop/ProductGrid";
import { T } from "@/components/shop/T";
import { HList, SectionHeader } from "@/components/shop/ui";
import { scrim, store } from "@/lib/shop/brand";
import { banners, brands, categories, offers, products, type Banner, type Category } from "@/lib/shop/data";
import { rtl } from "@/lib/shop/rtl";
import { useShop } from "@/lib/shop/store";
import { READABLE_WIDTH } from "@/lib/layout";
import { space, useThemeColors } from "@/lib/theme";

const BANNER_HEIGHT = 176;

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const focused = useIsFocused();
  return (
    <View className="flex-1 bg-background" style={rtl}>
      {focused ? <StatusBar style="light" /> : null}
      <ProductGrid
        products={products}
        inTabs
        bottom={clearance}
        header={<HomeHeader top={Platform.OS === "ios" ? 0 : insets.top} />}
      />
    </View>
  );
}

function HomeHeader({ top }: { top: number }) {
  const c = useThemeColors();
  const { count } = useShop();
  const { width } = useWindowDimensions();
  const bannerWidth = Math.min(width, READABLE_WIDTH) - space.margin * 2;
  const deals = offers();

  return (
    <View className="gap-group pb-item">
      <View>
        {/* The showroom's green wall: it runs up under the status bar and the banners stand half on it. */}
        <View className="absolute bg-primary" style={{ top: -600, start: 0, end: 0, bottom: BANNER_HEIGHT / 2 }} />

        <View className="flex-row items-center gap-item px-margin" style={{ paddingTop: top + space.stack }}>
          <Image
            source={require("../../assets/brand/logo.jpg")}
            accessibilityLabel="شعار براند إلكترونيك"
            style={{ width: 48, height: 48, borderRadius: 14 }}
          />
          <View className="flex-1">
            <T w="d" className="text-[20px] leading-[30px] text-white dark:text-white">
              {store.name}
            </T>
            <T className="text-[13px] leading-[20px] text-white/80 dark:text-white/80">أجهزة بيتك الكهربائية · {store.city}</T>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={count ? `السلة، عدد القطع ${count}` : "السلة"}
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
          accessibilityLabel="ابحث عن منتج أو ماركة"
          onPress={() => router.push("/search")}
          className="mx-margin mt-item min-h-[48px] flex-row items-center gap-stack rounded-control bg-card px-inset active:opacity-80"
        >
          <Icon name="magnifyingglass" size={20} color={c.mutedForeground} />
          <T className="flex-1 text-muted-foreground">ابحث عن منتج أو ماركة</T>
        </Pressable>

        <View className="mt-inset">
          <HList
            data={banners}
            keyExtractor={(b) => b.id}
            snap={bannerWidth + space.item}
            renderItem={(banner) => <BannerCard banner={banner} width={bannerWidth} />}
          />
        </View>
      </View>

      <View className="gap-stack">
        <SectionHeader title="الأقسام" action="كل الأقسام" href="/categories" />
        <HList data={categories} keyExtractor={(cat) => cat.id} renderItem={(cat) => <CategoryTile category={cat} />} />
      </View>

      <View className="gap-stack">
        <SectionHeader title="عروض اليوم" action="كل العروض" href="/category/offers" />
        <HList data={deals} keyExtractor={(p) => p.id} renderItem={(p) => <ProductCard product={p} width={172} />} />
      </View>

      <View className="gap-stack">
        <SectionHeader title="ماركات في متجرنا" />
        <HList
          data={brands}
          gap={space.stack}
          keyExtractor={(b) => b}
          renderItem={(brand) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`منتجات ${brand}`}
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

      <SectionHeader title="كل المنتجات" />
    </View>
  );
}

function BannerCard({ banner, width }: { banner: Banner; width: number }) {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${banner.title}، ${banner.detail}`}
      onPress={() => router.push(banner.href as Href)}
      className="overflow-hidden rounded-card bg-primary active:opacity-90"
      style={{ width, height: BANNER_HEIGHT }}
    >
      <Image source={banner.image} contentFit="cover" contentPosition="left" transition={200} style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0 }} />
      <LinearGradient
        colors={[scrim.clear, scrim.deep]}
        start={{ x: 0.25, y: 0 }}
        end={{ x: 0.85, y: 0 }}
        style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0 }}
      />
      {/* The photographs keep their right half empty for these words. */}
      <View className="flex-1 justify-center gap-stack p-inset" style={{ width: "62%" }}>
        <T w="d" className="text-[20px] leading-[32px] text-white dark:text-white">
          {banner.title}
        </T>
        <T className="text-[14px] leading-[22px] text-white/85 dark:text-white/85">{banner.detail}</T>
        <View className="mt-inline self-start rounded-full bg-neon px-item">
          <T w="b" className="text-[13px] leading-[28px] text-neon-foreground">
            {banner.cta}
          </T>
        </View>
      </View>
    </Pressable>
  );
}

function CategoryTile({ category }: { category: Category }) {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={category.name}
      onPress={() => router.push({ pathname: "/category/[id]", params: { id: category.id } })}
      className="overflow-hidden rounded-card bg-secondary active:opacity-80"
      style={{ width: 128, height: 160 }}
    >
      <Image source={category.image} contentFit="cover" transition={200} style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0 }} />
      <LinearGradient colors={[scrim.clear, scrim.deep]} start={{ x: 0, y: 0.35 }} end={{ x: 0, y: 1 }} style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0 }} />
      <View className="flex-1 justify-end p-item">
        <T w="b" className="text-[14px] leading-[20px] text-white dark:text-white">
          {category.name}
        </T>
      </View>
    </Pressable>
  );
}
