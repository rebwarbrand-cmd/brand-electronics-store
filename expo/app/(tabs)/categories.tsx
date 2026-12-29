import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { Icon } from "@/components/shop/Icon";
import { T } from "@/components/shop/T";
import { scrim } from "@/lib/shop/brand";
import { categories, offers, productsIn } from "@/lib/shop/data";
import { readable } from "@/lib/layout";
import { rtl } from "@/lib/shop/rtl";
import { space, useThemeColors } from "@/lib/theme";

export default function CategoriesScreen() {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const c = useThemeColors();
  const top = Platform.OS === "ios" ? 0 : insets.top;
  return (
    <View className="flex-1 bg-background" style={rtl}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ ...readable, paddingTop: top + space.inset, paddingBottom: clearance + space.group, paddingHorizontal: space.margin, gap: space.item }}
      >
        <T w="d" className="text-[28px] leading-[44px]">
          الأقسام
        </T>

        <Pressable
          accessibilityRole="link"
          accessibilityLabel="العروض"
          onPress={() => router.push("/category/offers")}
          className="min-h-[64px] flex-row items-center gap-item rounded-card bg-primary px-inset active:opacity-80"
        >
          <View className="rounded-full bg-neon px-item">
            <T w="b" className="text-[13px] leading-[28px] text-neon-foreground">
              خصم
            </T>
          </View>
          <View className="flex-1">
            <T w="b" className="text-[16px] leading-[24px] text-primary-foreground">
              عروض اليوم
            </T>
            <T className="text-[13px] leading-[20px] text-white/80 dark:text-white/80">أسعار أقل على {offers().length} من الأجهزة</T>
          </View>
          <Icon name="chevron.left" size={20} color={c.primaryForeground} />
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
                  {category.name}
                </T>
                <T className="text-[13px] leading-[20px] text-white/80 dark:text-white/80">المنتجات: {productsIn(category.id).length}</T>
              </View>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
