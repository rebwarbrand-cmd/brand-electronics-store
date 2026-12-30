import { type ReactNode, useEffect, useRef, useState } from "react";
import { Animated, Easing, Pressable, StyleSheet, View } from "react-native";

import { tick } from "@/lib/haptics";
import { useReduceMotion } from "@/lib/motion";

import { Icon } from "./Icon";

const sparks = Array.from({ length: 9 }, (_, i) => i * 2 * Math.PI / 9);

export function ReelTouch({ children, label, onTap, onLike }: {
  children: ReactNode;
  label: string;
  onTap: () => void;
  onLike: () => void;
}) {
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);
  const touch = useRef({ x: 0, y: 0 });
  const [point, setPoint] = useState<{ x: number; y: number }>();
  const pulse = useRef(new Animated.Value(0)).current;
  const reduce = useReduceMotion();
  useEffect(() => () => {
    if (pending.current) clearTimeout(pending.current);
    pulse.stopAnimation();
  }, [pulse]);

  return (
    <Pressable style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel={label}
      // On web the final click lacks React Native's relative touch coordinates.
      onPressIn={({ nativeEvent }) => {
        touch.current = { x: nativeEvent.locationX, y: nativeEvent.locationY };
      }}
      onPress={() => {
        if (!pending.current) {
          pending.current = setTimeout(() => { pending.current = null; onTap(); }, 270);
          return;
        }
        clearTimeout(pending.current);
        pending.current = null;
        tick();
        onLike();
        setPoint(touch.current);
        pulse.setValue(0);
        Animated.timing(pulse, {
          toValue: 1, duration: reduce ? 400 : 850, easing: Easing.linear, useNativeDriver: true,
        }).start(({ finished }) => { if (finished) setPoint(undefined); });
      }}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>{children}</View>
      {point ? (
        <Animated.View pointerEvents="none" style={{
          position: "absolute", left: point.x - 50, top: point.y - 50, width: 100, height: 100,
          alignItems: "center", justifyContent: "center",
          opacity: pulse.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 1, 0] }),
        }}>
          {!reduce && sparks.map((angle, i) => (
            <Animated.View key={angle} style={{
              position: "absolute", width: 8, height: 8, borderRadius: 4, backgroundColor: ["#fff", "#ff668e", "#ffd1ac"][i % 3],
              transform: [
                { translateX: pulse.interpolate({ inputRange: [0, 0.55, 1], outputRange: [0, Math.cos(angle) * 84, Math.cos(angle) * 90] }) },
                { translateY: pulse.interpolate({ inputRange: [0, 0.55, 1], outputRange: [0, Math.sin(angle) * 84, Math.sin(angle) * 90] }) },
                { scale: pulse.interpolate({ inputRange: [0, 0.25, 0.62, 1], outputRange: [0, 1.25, 0, 0] }) },
              ],
            }} />
          ))}
          <Animated.View style={{ transform: reduce ? [] : [
            { translateY: pulse.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0, -5, -46] }) },
            { rotate: pulse.interpolate({ inputRange: [0, 0.32, 1], outputRange: ["-18deg", "8deg", "-6deg"] }) },
            { scale: pulse.interpolate({ inputRange: [0, 0.2, 0.35, 0.52, 0.8, 1], outputRange: [0.2, 1.3, 0.9, 1.05, 1, 0.55] }) },
          ] }}>
            <Icon name="heart.fill" size={96} color="#ff3969" />
          </Animated.View>
        </Animated.View>
      ) : null}
    </Pressable>
  );
}
