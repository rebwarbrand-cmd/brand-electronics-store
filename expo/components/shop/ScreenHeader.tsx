import { router } from "expo-router";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useI18n } from "@/lib/shop/i18n";
import { space, useThemeColors } from "@/lib/theme";

import { Icon } from "./Icon";
import { T } from "./T";

/**
 * The app's own top bar for pushed screens: a circled back button and the title,
 * padded below the notch itself. Native stack headers clip the Arabic brand font
 * and let content slide under them, so screens render this instead.
 */
export function ScreenHeader({ title, onBack }: { title: string; onBack?: () => void }) {
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const { t, isRtl } = useI18n();
  return (
    <View
      className="flex-row items-center gap-item border-b border-border/60 bg-background px-margin"
      style={{ paddingTop: insets.top + space.stack, paddingBottom: space.item }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("common.back")}
        onPress={() => {
          if (onBack) onBack();
          else if (router.canGoBack()) router.back();
          else router.replace("/");
        }}
        className="h-[44px] w-[44px] items-center justify-center rounded-full bg-secondary active:opacity-60"
      >
        <Icon name={isRtl ? "chevron.right" : "chevron.left"} size={22} color={c.foreground} />
      </Pressable>
      <T w="d" numberOfLines={1} className="flex-1 text-[20px] leading-[30px]">
        {title}
      </T>
    </View>
  );
}
