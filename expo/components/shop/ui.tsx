import { router, type Href } from "expo-router";
import type { SFSymbol } from "expo-symbols";
import type { ReactNode } from "react";
import { FlatList, Pressable, View, type ViewStyle } from "react-native";

import { firstLaunchLtr, rtl } from "@/lib/shop/rtl";
import { hairline, space, useAppColorScheme, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

import { Icon } from "./Icon";
import { T } from "./T";

/** The lift under cards and bars: a hairline ring with a low, close shadow of the ink; in dark, the ring alone. */
export function useDepth(): ViewStyle {
  const c = useThemeColors();
  const dark = useAppColorScheme() === "dark";
  return dark
    ? { borderWidth: hairline, borderColor: c.border }
    : { borderWidth: hairline, borderColor: c.border, boxShadow: `0 1px 2px ${c.foreground}0d, 0 8px 20px ${c.foreground}0f` };
}

export function SectionHeader({ title, action, href }: { title: string; action?: string; href?: Href }) {
  return (
    <View className="flex-row items-center justify-between px-margin">
      <T w="d" className="text-[20px] leading-[32px]">
        {title}
      </T>
      {action && href ? (
        <Pressable
          accessibilityRole="link"
          onPress={() => router.push(href)}
          className="min-h-[44px] min-w-[44px] items-end justify-center active:opacity-60"
        >
          <T w="b" className="text-[14px] leading-[22px] text-primary dark:text-neon">
            {action}
          </T>
        </Pressable>
      ) : null}
    </View>
  );
}

/** A sideways row of a short fixed set that starts from the right edge. */
export function HList<Item>({
  data,
  keyExtractor,
  renderItem,
  gap = space.item,
  snap,
}: {
  data: readonly Item[];
  keyExtractor: (item: Item) => string;
  renderItem: (item: Item) => ReactNode;
  gap?: number;
  snap?: number;
}) {
  return (
    <FlatList
      horizontal
      data={data}
      keyExtractor={keyExtractor}
      showsHorizontalScrollIndicator={false}
      style={firstLaunchLtr ? { direction: "ltr" } : undefined}
      contentContainerStyle={{ paddingHorizontal: space.margin, gap }}
      snapToInterval={snap}
      decelerationRate={snap ? "fast" : undefined}
      renderItem={({ item }) => <View style={rtl}>{renderItem(item)}</View>}
    />
  );
}

export function PrimaryButton({
  label,
  icon,
  onPress,
  className,
}: {
  label: string;
  icon?: SFSymbol;
  onPress: () => void;
  className?: string;
}) {
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className={cn("min-h-[52px] flex-row items-center justify-center gap-stack rounded-control bg-primary px-inset active:opacity-80", className)}
    >
      {icon ? <Icon name={icon} size={20} color={c.primaryForeground} /> : null}
      <T w="b" className="text-[16px] leading-[24px] text-primary-foreground">
        {label}
      </T>
    </Pressable>
  );
}

export function QuietButton({
  label,
  icon,
  onPress,
  className,
}: {
  label: string;
  icon?: SFSymbol;
  onPress: () => void;
  className?: string;
}) {
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className={cn("min-h-[52px] flex-row items-center justify-center gap-stack rounded-control bg-secondary px-inset active:opacity-70", className)}
    >
      {icon ? <Icon name={icon} size={20} color={c.foreground} /> : null}
      <T w="b" className="text-[16px] leading-[24px]">
        {label}
      </T>
    </Pressable>
  );
}

export function EmptyNote({ icon, title, detail, action, onAction }: { icon: SFSymbol; title: string; detail: string; action: string; onAction: () => void }) {
  const c = useThemeColors();
  return (
    <View className="items-center gap-item px-margin pt-pause">
      <View className="h-[72px] w-[72px] items-center justify-center rounded-full bg-secondary">
        <Icon name={icon} size={32} color={c.primary} />
      </View>
      <T w="d" align="center" className="text-[20px] leading-[32px]">
        {title}
      </T>
      <T align="center" className="text-muted-foreground">
        {detail}
      </T>
      <PrimaryButton label={action} onPress={onAction} className="mt-stack self-stretch" />
    </View>
  );
}
