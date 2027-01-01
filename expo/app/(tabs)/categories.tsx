import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/shop/TabBar";
import { Icon } from "@/components/shop/Icon";
import { ProductCard } from "@/components/shop/ProductCard";
import { useI18n } from "@/lib/shop/i18n";
import { T } from "@/components/shop/T";
import { useShopData } from "@/lib/shop/catalogue";
import { categoryStyle } from "@/lib/shop/catstyle";
import { rtl } from "@/lib/shop/rtl";
import { space, useThemeColors } from "@/lib/theme";

const RAIL_W = 92;

/**
 * The sections market, master-detail like the great Arab storefronts: a slim rail of
 * sections pinned to the screen's start edge, and the picked section's world beside it —
 * its jewel banner then its devices. No photography anywhere: gradient, glass and type.
 */
export default function CategoriesScreen() {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const { categories, productsIn, categoryName } = useShopData();
  const { t } = useI18n();
  const [picked, setPicked] = useState("offers");
  const ids = ["offers", ...categories.map((cat) => cat.id)];
  const items = productsIn(picked);
  const style = categoryStyle(picked);

  return (
    <View className="flex-1 bg-background" style={rtl}>
      {/* Title row — the rail and the stage share one safe-area crown. */}
      <View className="px-margin pb-stack" style={{ paddingTop: insets.top + space.stack }}>
        <T w="d" className="text-[24px] leading-[34px]">
          {t("cats.title")}
        </T>
      </View>

      <View className="flex-1 flex-row">
        {/* The rail — in RTL the row's first child hugs the right edge. */}
        <ScrollView showsVerticalScrollIndicator={false} style={{ width: RAIL_W, flexGrow: 0 }} contentContainerStyle={{ gap: space.stack, paddingBottom: clearance + space.group, paddingHorizontal: space.stack }}>
          {ids.map((id) => (
            <RailItem key={id} id={id} active={id === picked} onPress={() => setPicked(id)} />
          ))}
        </ScrollView>

        {/* The stage — the picked section's banner, then its devices one a row. */}
        <ScrollView
          key={picked}
          showsVerticalScrollIndicator={false}
          className="flex-1"
          contentContainerStyle={{ gap: space.item, paddingBottom: clearance + space.group, paddingHorizontal: space.stack }}
        >
          <StageBanner id={picked} title={categoryName(picked)} count={items.length} />
          {items.map((p) => (
            <View key={p.id} className="items-center">
              <ProductCard product={p} width={232} />
            </View>
          ))}
          {!items.length ? (
            <View className="items-center gap-stack rounded-card bg-card p-inset">
              <Icon name={style.icon} size={34} color={style.colors[1]} />
              <T className="text-center text-[13px] leading-[20px] text-muted-foreground">{t("category.emptyDetail")}</T>
            </View>
          ) : null}
        </ScrollView>
      </View>
    </View>
  );
}

/** A rail slot: the section's symbol in a disc that fills with its own gradient when picked. */
function RailItem({ id, active, onPress }: { id: string; active: boolean; onPress: () => void }) {
  const c = useThemeColors();
  const { categoryName } = useShopData();
  const style = categoryStyle(id);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={categoryName(id)} accessibilityState={{ selected: active }} onPress={onPress} className="items-center gap-inline active:opacity-70">
      <View className="h-[58px] w-[58px] items-center justify-center rounded-full overflow-hidden" style={active ? undefined : { backgroundColor: c.card, borderWidth: 1, borderColor: c.border }}>
        {active ? <LinearGradient colors={style.colors} start={{ x: 0.1, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0 }} /> : null}
        {active ? <View style={{ position: "absolute", top: 0, left: 0, right: 0, height: 1.5, backgroundColor: "rgba(255,255,255,0.4)" }} /> : null}
        <Icon name={style.icon} size={25} color={active ? "#ffffff" : style.colors[1]} />
      </View>
      <T w={active ? "b" : "m"} align="center" numberOfLines={2} className="text-[10.5px] leading-[14px]" style={{ color: active ? style.colors[1] : c.mutedForeground }}>
        {categoryName(id)}
      </T>
    </Pressable>
  );
}

/** The section's own jewel banner atop its stage — shorter than the old panels, same soul. */
function StageBanner({ id, title, count }: { id: string; title: string; count: number }) {
  const { t } = useI18n();
  const style = categoryStyle(id);
  return (
    <View className="overflow-hidden rounded-card" style={{ height: 96 }}>
      <LinearGradient colors={style.colors} start={{ x: 0.1, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0 }} />
      <View style={{ position: "absolute", end: -12, bottom: -26, opacity: 0.16, transform: [{ rotate: "-10deg" }] }} pointerEvents="none">
        <Icon name={style.icon} size={96} color="#ffffff" />
      </View>
      <View style={{ position: "absolute", top: 0, left: 0, right: 0, height: 1.5, backgroundColor: "rgba(255,255,255,0.35)" }} pointerEvents="none" />
      <View className="flex-1 flex-row items-center gap-item px-inset">
        <View className="h-[52px] w-[52px] items-center justify-center rounded-full" style={{ backgroundColor: "rgba(255,255,255,0.16)", borderWidth: 1, borderColor: "rgba(255,255,255,0.3)" }}>
          <Icon name={style.icon} size={25} color="#ffffff" />
        </View>
        <View className="flex-1 gap-inline">
          <T w="d" numberOfLines={2} className="text-[17px] leading-[23px] text-white dark:text-white">
            {title}
          </T>
          <T className="text-[11.5px] leading-[17px] text-white/75 dark:text-white/75">{t("common.productsCount", { n: count })}</T>
        </View>
      </View>
    </View>
  );
}
