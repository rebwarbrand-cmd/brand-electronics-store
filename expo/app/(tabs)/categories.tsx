import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/shop/TabBar";
import { Icon } from "@/components/shop/Icon";
import { ScrollTopButton, type ScrollViewRef, useScrollTop } from "@/components/shop/ScrollTop";
import { useI18n } from "@/lib/shop/i18n";
import { T } from "@/components/shop/T";
import { useShopData } from "@/lib/shop/catalogue";
import { categoryStyle } from "@/lib/shop/catstyle";
import { readable } from "@/lib/layout";
import { rtl } from "@/lib/shop/rtl";
import { space, useThemeColors } from "@/lib/theme";

// The sections market: every section is a jewel panel in its own colour — no photography,
// just gradient, glass and type. Static by design; the owner wants richness without motion.
export default function CategoriesScreen() {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const { categories, offers, productsIn } = useShopData();
  const { t } = useI18n();
  const st = useScrollTop<ScrollViewRef>();
  const top = insets.top;
  return (
    <View className="flex-1 bg-background" style={rtl}>
      <ScrollView
        ref={st.ref}
        onScroll={st.onScroll}
        scrollEventThrottle={100}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ ...readable, paddingTop: top + space.inset, paddingBottom: clearance + space.group, paddingHorizontal: space.margin, gap: space.item }}
      >
        <View className="gap-inline pb-stack">
          <T w="d" className="text-[26px] leading-[36px]">
            {t("cats.title")}
          </T>
          <T className="text-[13px] leading-[20px] text-muted-foreground">{t("cats.heroSub")}</T>
        </View>
        {/* The offers panel leads — the same forest green the offers button wears. */}
        <CatPanel
          id="offers"
          count={offers().length}
          onPress={() => router.push("/category/offers")}
          badge={t("cats.discount")}
          detail={t("cats.offersDetail", { n: offers().length })}
        />
        {categories.map((category) => (
          <CatPanel
            key={category.id}
            id={category.id}
            count={productsIn(category.id).length}
            onPress={() => router.push({ pathname: "/category/[id]", params: { id: category.id } })}
          />
        ))}
      </ScrollView>
      <ScrollTopButton show={st.show} onPress={st.top} bottom={clearance + 14} />
    </View>
  );
}

function CatPanel({ id, count, onPress, badge, detail }: { id: string; count: number; onPress: () => void; badge?: string; detail?: string }) {
  const c = useThemeColors();
  const { t, isRtl } = useI18n();
  const { categoryName } = useShopData();
  const style = categoryStyle(id);
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={categoryName(id)}
      onPress={onPress}
      className="overflow-hidden rounded-card active:opacity-80"
      style={{ height: 108 }}
    >
      <LinearGradient colors={style.colors} start={{ x: 0.1, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0 }} />
      {/* still water — a huge ghost of the section's own symbol rests at the far end */}
      <View style={{ position: "absolute", end: -14, bottom: -30, opacity: 0.16, transform: [{ rotate: "-10deg" }] }} pointerEvents="none">
        <Icon name={style.icon} size={110} color="#ffffff" />
      </View>
      {/* glass sheen across the crown */}
      <View style={{ position: "absolute", top: 0, left: 0, right: 0, height: 1.5, backgroundColor: "rgba(255,255,255,0.35)" }} pointerEvents="none" />
      <View className="flex-1 flex-row items-center gap-item px-inset">
        <View className="h-[60px] w-[60px] items-center justify-center rounded-full" style={{ backgroundColor: "rgba(255,255,255,0.16)", borderWidth: 1, borderColor: "rgba(255,255,255,0.3)" }}>
          <Icon name={style.icon} size={28} color="#ffffff" />
        </View>
        <View className="flex-1 gap-inline">
          {badge ? (
            <View className="self-start rounded-full bg-white/20 px-stack" style={{ borderWidth: 1, borderColor: "rgba(255,255,255,0.35)" }}>
              <T w="b" className="text-[11px] leading-[20px] text-white dark:text-white">
                {badge}
              </T>
            </View>
          ) : null}
          <T w="d" className="text-[19px] leading-[27px] text-white dark:text-white">
            {categoryName(id)}
          </T>
          <T className="text-[12.5px] leading-[18px] text-white/75 dark:text-white/75">{detail ?? t("common.productsCount", { n: count })}</T>
        </View>
        <View className="h-[34px] w-[34px] items-center justify-center rounded-full" style={{ backgroundColor: "rgba(255,255,255,0.14)" }}>
          <Icon name={isRtl ? "chevron.left" : "chevron.right"} size={18} color="#ffffff" />
        </View>
      </View>
    </Pressable>
  );
}
