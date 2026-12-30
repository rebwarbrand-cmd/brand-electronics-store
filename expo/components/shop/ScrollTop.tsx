import { type ComponentRef, useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  ScrollView,
} from "react-native";

import { Icon } from "@/components/shop/Icon";
import { tick } from "@/lib/haptics";
import { tr } from "@/lib/shop/i18n";
import { space, useThemeColors } from "@/lib/theme";

/** ScrollView's ref type is the component, not the instance — this names the instance. */
export type ScrollViewRef = ComponentRef<typeof ScrollView>;

const SHOW_AFTER = 480;

/** Watch a screen's ScrollView/FlatList so a floating button can rewind it to the top. */
export function useScrollTop<T>() {
  const ref = useRef<T | null>(null);
  const [show, setShow] = useState(false);
  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    setShow(e.nativeEvent.contentOffset.y > SHOW_AFTER);
  }, []);
  const top = useCallback(() => {
    const list = ref.current as unknown as {
      scrollToOffset?(options: { offset: number; animated: boolean }): void;
      scrollTo?(options: { y: number; animated: boolean }): void;
    } | null;
    if (list?.scrollToOffset) list.scrollToOffset({ offset: 0, animated: true });
    else list?.scrollTo?.({ y: 0, animated: true });
  }, []);
  return { ref, onScroll, top, show };
}

/** The floating "back to top" arrow — springs in once the page is scrolled down. */
export function ScrollTopButton({ show, onPress, bottom }: { show: boolean; onPress: () => void; bottom: number }) {
  const colors = useThemeColors();
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(a, { toValue: show ? 1 : 0, useNativeDriver: true, friction: 7, tension: 90 }).start();
  }, [a, show]);
  return (
    <Animated.View
      pointerEvents={show ? "auto" : "none"}
      style={{
        position: "absolute",
        left: space.margin,
        bottom,
        opacity: a,
        transform: [
          { translateY: a.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) },
          { scale: a.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) },
        ],
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={tr("common.scrollTop")}
        onPress={() => {
          tick();
          onPress();
        }}
        style={{
          width: 46,
          height: 46,
          borderRadius: 23,
          backgroundColor: colors.primary,
          alignItems: "center",
          justifyContent: "center",
          shadowColor: colors.primary,
          shadowOpacity: 0.45,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: 6 },
          elevation: 8,
        }}
      >
        <Icon name="arrow.up" size={20} color="#fff" />
      </Pressable>
    </Animated.View>
  );
}
