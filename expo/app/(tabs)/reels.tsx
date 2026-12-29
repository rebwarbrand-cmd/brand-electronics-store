import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, useIsFocused } from "expo-router";
import { StatusBar } from "expo-status-bar";
import type { SFSymbol } from "expo-symbols";
import { useState } from "react";
import { FlatList, Linking, Platform, Pressable, Share, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { Icon } from "@/components/shop/Icon";
import { T } from "@/components/shop/T";
import { tick } from "@/lib/haptics";
import { scrim } from "@/lib/shop/brand";
import { categoryName, reels, type Reel } from "@/lib/shop/data";
import { rtl } from "@/lib/shop/rtl";
import { radius, space, useThemeColors } from "@/lib/theme";

const fill = { position: "absolute", top: 0, bottom: 0, left: 0, right: 0 } as const;

export default function ReelsScreen() {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const focused = useIsFocused();
  const [height, setHeight] = useState(0);
  const [liked, setLiked] = useState<readonly string[]>([]);
  // One reel fills the screen; in Quick view it stops above the floating tab bar.
  const page = Math.max(0, height - clearance);
  // On iPhone the reel runs under the glass tab bar, so its words stay above it.
  const bottom = Platform.OS === "ios" ? Math.max(insets.bottom, 34) + 56 : space.inset;

  return (
    <View className="flex-1 bg-background" style={rtl} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
      {focused ? <StatusBar style="light" /> : null}
      {page > 0 ? (
        <FlatList
          data={reels}
          keyExtractor={(r) => r.id}
          pagingEnabled
          snapToInterval={page}
          decelerationRate="fast"
          showsVerticalScrollIndicator={false}
          contentInsetAdjustmentBehavior="never"
          getItemLayout={(_, index) => ({ length: page, offset: page * index, index })}
          renderItem={({ item, index }) => (
            <ReelPage
              reel={item}
              height={page}
              top={insets.top}
              bottom={bottom}
              rounded={clearance > 0}
              position={`${index + 1} / ${reels.length}`}
              liked={liked.includes(item.id)}
              onLike={() => {
                tick();
                setLiked((prev) => (prev.includes(item.id) ? prev.filter((id) => id !== item.id) : [...prev, item.id]));
              }}
            />
          )}
        />
      ) : null}
    </View>
  );
}

function ReelPage({
  reel,
  height,
  top,
  bottom,
  rounded,
  position,
  liked,
  onLike,
}: {
  reel: Reel;
  height: number;
  top: number;
  bottom: number;
  rounded: boolean;
  position: string;
  liked: boolean;
  onLike: () => void;
}) {
  const c = useThemeColors();
  const watch = () => {
    Linking.openURL(reel.url).catch(() => {});
  };
  const share = () => {
    Share.share({ message: `${reel.title} — براند إلكترونيك\n${reel.url}` }).catch(() => watch());
  };

  return (
    <View
      className="overflow-hidden bg-black dark:bg-black"
      style={{ height, borderBottomLeftRadius: rounded ? radius.hero : 0, borderBottomRightRadius: rounded ? radius.hero : 0 }}
    >
      <Pressable accessibilityRole="link" accessibilityLabel={`شغّل الريل: ${reel.title}`} onPress={watch} style={fill} className="active:opacity-90">
        <Image source={reel.cover} contentFit="cover" transition={200} style={fill} />
        <LinearGradient colors={[scrim.soft, scrim.clear, scrim.clear, scrim.deep]} locations={[0, 0.22, 0.5, 1]} style={fill} />
        <View className="flex-1 items-center justify-center">
          <View className="h-[76px] w-[76px] items-center justify-center rounded-full bg-black/40 dark:bg-black/40">
            <Icon name="play.fill" size={40} color={c.primaryForeground} />
          </View>
        </View>
      </Pressable>

      <View pointerEvents="none" className="absolute flex-row items-center justify-between px-margin" style={{ top: top + space.item, start: 0, end: 0 }}>
        <T w="d" className="text-[22px] leading-[34px] text-white dark:text-white">
          ريلز
        </T>
        <T w="m" className="text-[13px] leading-[20px] text-white/80 dark:text-white/80" style={{ fontVariant: ["tabular-nums"], writingDirection: "ltr" }}>
          {position}
        </T>
      </View>

      <View pointerEvents="box-none" className="absolute flex-row items-end gap-item px-margin" style={{ bottom, start: 0, end: 0 }}>
        <View pointerEvents="box-none" className="flex-1 gap-stack">
          <T w="d" className="text-[22px] leading-[36px] text-white dark:text-white">
            {reel.title}
          </T>
          <T className="text-[14px] leading-[22px] text-white/85 dark:text-white/85">اضغط للمشاهدة على إنستغرام</T>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={`تسوّق ${categoryName(reel.category)}`}
            onPress={() => router.push({ pathname: "/category/[id]", params: { id: reel.category } })}
            className="mt-inline min-h-[44px] flex-row items-center gap-stack self-start rounded-full bg-neon px-inset active:opacity-80"
          >
            <Icon name="bag" size={18} color={scrim.deep} />
            <T w="b" className="text-[14px] leading-[22px] text-neon-foreground">
              تسوّق {categoryName(reel.category)}
            </T>
          </Pressable>
        </View>
        <View className="gap-stack">
          <ReelAction icon={liked ? "heart.fill" : "heart"} label="إعجاب" color={liked ? c.destructive : c.primaryForeground} selected={liked} onPress={onLike} />
          <ReelAction icon="square.and.arrow.up" label="مشاركة" color={c.primaryForeground} onPress={share} />
        </View>
      </View>
    </View>
  );
}

function ReelAction({ icon, label, color, selected, onPress }: { icon: SFSymbol; label: string; color: string; selected?: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={selected === undefined ? undefined : { selected }}
      onPress={onPress}
      className="min-h-[56px] min-w-[52px] items-center justify-center gap-inline active:opacity-60"
    >
      <Icon name={icon} size={30} color={color} />
      <T w="m" align="center" className="text-[12px] leading-[18px] text-white dark:text-white">
        {label}
      </T>
    </Pressable>
  );
}
