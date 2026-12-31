import { router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";

import { tr } from "@/lib/shop/i18n";
import { tick } from "@/lib/haptics";
import { space } from "@/lib/theme";

import { Icon } from "./Icon";

/**
 * The floating assistant bubble — always in the physical end corner above the tab bar,
 * opposite the scroll-top arrow so the two never collide.
 */
export function AssistantFab({ bottom }: { bottom: number }) {
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={tr("assistant.title")}
        onPress={() => {
          tick();
          router.push("/assistant");
        }}
        style={({ pressed }) => [styles.btn, pressed && { opacity: 0.85, transform: [{ scale: 0.94 }] }]}
      >
        <Icon name="sparkles" size={22} color="#fff" />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", right: space.margin },
  btn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "#5b6ee1",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#5b6ee1",
    shadowOpacity: 0.45,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
});
