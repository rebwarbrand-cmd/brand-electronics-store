import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Pressable, StyleSheet, View } from "react-native";

import { tick } from "@/lib/haptics";
import { tr } from "@/lib/shop/i18n";
import { space } from "@/lib/theme";

import { Icon } from "./Icon";

/**
 * The floating assistant bubble — a layered jewel: indigo gradient core, a glassy
 * rim of light on top, and a glow ring outside. Deliberately static: motion on a
 * control shoppers must aim at reads as noise, not life.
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
        style={({ pressed }) => [styles.hit, pressed && { opacity: 0.88, transform: [{ scale: 0.93 }] }]}
      >
        {/* glow bed — a wider soft halo in the same hue */}
        <View style={styles.glow} />
        <LinearGradient
          colors={["#8b97f5", "#5b6ee1", "#4557c9"]}
          start={{ x: 0.15, y: 0 }}
          end={{ x: 0.85, y: 1 }}
          style={styles.core}
        >
          {/* the glass rim: a crescent of light across the top third */}
          <View style={styles.rim} />
          <Icon name="sparkles" size={26} color="#fff" />
        </LinearGradient>
      </Pressable>
    </View>
  );
}

const SIZE = 58;

const styles = StyleSheet.create({
  wrap: { position: "absolute", right: space.margin },
  hit: { width: SIZE, height: SIZE },
  glow: {
    position: "absolute",
    left: -5,
    top: -5,
    width: SIZE + 10,
    height: SIZE + 10,
    borderRadius: (SIZE + 10) / 2,
    backgroundColor: "rgba(91,110,225,0.30)",
  },
  core: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.5)",
    overflow: "hidden",
    shadowColor: "#5b6ee1",
    shadowOpacity: 0.5,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 10,
  },
  rim: {
    position: "absolute",
    top: 3,
    left: 8,
    right: 8,
    height: SIZE * 0.34,
    borderRadius: SIZE,
    backgroundColor: "rgba(255,255,255,0.28)",
  },
});
