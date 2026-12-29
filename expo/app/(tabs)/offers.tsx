import { useIsFocused } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { View } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/components/shop/Icon";
import { useLoop } from "@/components/shop/motion";
import { ProductGrid } from "@/components/shop/ProductGrid";
import { T } from "@/components/shop/T";
import { useTabBarClearance } from "@/components/shop/TabBar";
import { neon } from "@/lib/shop/brand";
import { offers } from "@/lib/shop/data";
import { discountPercent } from "@/lib/shop/format";
import { rtl } from "@/lib/shop/rtl";
import { space } from "@/lib/theme";

export default function OffersScreen() {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const focused = useIsFocused();
  const deals = offers();
  const best = Math.max(0, ...deals.map((p) => discountPercent(p.price, p.oldPrice)));
  return (
    <View className="flex-1 bg-background" style={rtl}>
      {focused ? <StatusBar style="light" /> : null}
      <ProductGrid products={deals} inTabs bottom={clearance} header={<OffersHeader top={insets.top} best={best} count={deals.length} />} />
    </View>
  );
}

function OffersHeader({ top, best, count }: { top: number; best: number; count: number }) {
  const beat = useLoop(800);
  const sway = useLoop(650);
  const beatStyle = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.07 * beat.value }] }));
  const flameStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${-10 + 20 * sway.value}deg` }, { scale: 1 + 0.1 * sway.value }] }));
  return (
    <View className="mb-inset bg-primary px-margin pb-group" style={{ paddingTop: top + space.inset, marginTop: -600, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 }}>
      <View style={{ height: 600 }} />
      <View className="flex-row items-center gap-item">
        <Animated.View style={flameStyle}>
          <Icon name="flame.fill" size={40} color={neon.fill} />
        </Animated.View>
        <View className="flex-1">
          <T w="d" className="text-[28px] leading-[44px] text-white dark:text-white">
            عروض نار
          </T>
          <T className="text-[14px] leading-[22px] text-white/85 dark:text-white/85">أجهزة عليها خصم الآن: {count}</T>
        </View>
      </View>
      <Animated.View style={[{ alignSelf: "flex-start", marginTop: space.inset }, beatStyle]}>
        <View className="flex-row items-baseline gap-stack rounded-card bg-neon px-inset">
          <T w="m" className="text-[15px] leading-[56px] text-neon-foreground">
            خصومات تصل إلى
          </T>
          <T w="d" className="text-[34px] leading-[56px] text-neon-foreground">
            {best}%
          </T>
        </View>
      </Animated.View>
    </View>
  );
}
