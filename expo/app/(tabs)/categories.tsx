import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/shop/TabBar";
import { Icon } from "@/components/shop/Icon";
import { ScrollTopButton, type ScrollViewRef, useScrollTop } from "@/components/shop/ScrollTop";
import { useI18n } from "@/lib/shop/i18n";
import { T } from "@/components/shop/T";
import { scrim } from "@/lib/shop/brand";
import { useShopData } from "@/lib/shop/catalogue";
import { readable } from "@/lib/layout";
import { rtl } from "@/lib/shop/rtl";
import { space, useThemeColors } from "@/lib/theme";

export default function CategoriesScreen() {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const c = useThemeColors();
  const { categories, offers, productsIn, categoryName } = useShopData();
  const { t, isRtl } = useI18n();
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
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={t("cat.offers")}
          onPress={() => router.push("/category/offers")}
          className="min-h-[64px] flex-row items-center gap-item rounded-card bg-primary px-inset active:opacity-80"
        >
          <View className="rounded-full bg-neon px-item">
            <T w="b" className="text-[13px] leading-[28px] text-neon-foreground">
              {t("cats.discount")}
            </T>
          </View>
          <View className="flex-1">
            <T w="b" className="text-[16px] leading-[24px] text-primary-foreground">
              {t("cats.offersPill")}
            </T>
            <T className="text-[13px] leading-[20px] text-white/80 dark:text-white/80">{t("cats.offersDetail", { n: offers().length })}</T>
          </View>
          <Icon name={isRtl ? "chevron.left" : "chevron.right"} size={20} color={c.primaryForeground} />
        </Pressable>

        <View className="flex-row flex-wrap gap-item">
          {categories.map((category) => (
            <Pressable
              key={category.id}
              accessibilityRole="link"
              accessibilityLabel={category.name}
              onPress={() => router.push({ pathname: "/category/[id]", params: { id: category.id } })}
              className="overflow-hidden rounded-card bg-secondary active:opacity-80"
              style={{ flexBasis: "46%", flexGrow: 1, height: 200 }}
            >
              <Image source={category.image} contentFit="cover" transition={200} style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0 }} />
              <LinearGradient colors={[scrim.clear, scrim.deep]} start={{ x: 0, y: 0.4 }} end={{ x: 0, y: 1 }} style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0 }} />
              <View className="flex-1 justify-end p-item">
                <T w="b" className="text-[16px] leading-[24px] text-white dark:text-white">
                  {categoryName(category.id)}
                </T>
                <T className="text-[13px] leading-[20px] text-white/80 dark:text-white/80">{t("common.productsCount", { n: productsIn(category.id).length })}</T>
              </View>
            </Pressable>
          ))}
        </View>
      </ScrollView>
      <ScrollTopButton show={st.show} onPress={st.top} bottom={clearance + 14} />
    </View>
  );
}
