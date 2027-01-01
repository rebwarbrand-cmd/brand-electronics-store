import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { FlatList, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/components/shop/Icon";
import { ProductGrid } from "@/components/shop/ProductGrid";
import { ScrollTopButton, useScrollTop } from "@/components/shop/ScrollTop";
import { EmptyNote } from "@/components/shop/ui";
import { T } from "@/components/shop/T";
import { useShopData } from "@/lib/shop/catalogue";
import { categoryStyle } from "@/lib/shop/catstyle";
import type { Product } from "@/lib/shop/data";
import { useI18n } from "@/lib/shop/i18n";
import { rtl } from "@/lib/shop/rtl";
import { space, useThemeColors } from "@/lib/theme";

export default function CategoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { productsIn, categoryName } = useShopData();
  const { t } = useI18n();
  const st = useScrollTop<FlatList<Product>>();
  const items = productsIn(id ?? "");
  const cid = id ?? "";
  return (
    <View className="flex-1 bg-background" style={rtl}>
      <CategoryHero id={cid} count={items.length} title={categoryName(cid)} top={insets.top} />
      <ProductGrid
        listRef={st.ref}
        onScroll={st.onScroll}
        products={items}
        top={space.inset}
        empty={
          <EmptyNote
            icon="square.grid.2x2"
            title={t("category.emptyTitle")}
            detail={t("category.emptyDetail")}
            action={t("common.allCategories")}
            onAction={() => router.replace("/categories")}
          />
        }
      />
      <ScrollTopButton show={st.show} onPress={st.top} bottom={insets.bottom + 20} />
    </View>
  );
}

/** The jewel band every section wears into its own page — the same gradient and symbol as its panel. */
function CategoryHero({ id, count, title, top }: { id: string; count: number; title: string; top: number }) {
  const c = useThemeColors();
  const { t, isRtl } = useI18n();
  const style = categoryStyle(id);
  return (
    <View className="overflow-hidden pb-inset" style={{ borderBottomLeftRadius: 24, borderBottomRightRadius: 24 }}>
      <LinearGradient colors={style.colors} start={{ x: 0.1, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0 }} />
      <View style={{ position: "absolute", end: -20, bottom: -42, opacity: 0.14, transform: [{ rotate: "-10deg" }] }} pointerEvents="none">
        <Icon name={style.icon} size={150} color="#ffffff" />
      </View>
      <View style={{ position: "absolute", top: 0, left: 0, right: 0, height: 1.5, backgroundColor: "rgba(255,255,255,0.35)" }} pointerEvents="none" />
      <View className="flex-row items-center gap-item px-margin" style={{ paddingTop: top + space.stack }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("common.back")}
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
          className="h-[44px] w-[44px] items-center justify-center rounded-full active:opacity-60"
          style={{ backgroundColor: "rgba(255,255,255,0.16)", borderWidth: 1, borderColor: "rgba(255,255,255,0.3)" }}
        >
          <Icon name={isRtl ? "chevron.right" : "chevron.left"} size={22} color="#ffffff" />
        </Pressable>
        <View className="flex-1">
          <T w="d" numberOfLines={1} className="text-[22px] leading-[32px] text-white dark:text-white">
            {title}
          </T>
          <T className="text-[13px] leading-[20px] text-white/75 dark:text-white/75">{t("common.productsCount", { n: count })}</T>
        </View>
        <View className="h-[54px] w-[54px] items-center justify-center rounded-full" style={{ backgroundColor: "rgba(255,255,255,0.16)", borderWidth: 1, borderColor: "rgba(255,255,255,0.3)" }}>
          <Icon name={style.icon} size={26} color="#ffffff" />
        </View>
      </View>
    </View>
  );
}
