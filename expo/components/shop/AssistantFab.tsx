import { router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";

import { tick } from "@/lib/haptics";
import { tr } from "@/lib/shop/i18n";
import { space } from "@/lib/theme";

import { Icon } from "./Icon";
import { T } from "./T";

const INDIGO = "#5b6ee1";

/**
 * The floating assistant entry — a labelled pill (icon alone read as decoration
 * and shoppers missed it). Always in the physical end corner above the tab bar,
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
        style={({ pressed }) => [styles.btn, pressed && { opacity: 0.9, transform: [{ scale: 0.95 }] }]}
      >
        <Icon name="sparkles" size={19} color="#fff" />
        <T w="b" className="text-[14px] leading-[20px] text-white">
          {tr("assistant.fab")}
        </T>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", right: space.margin },
  btn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    height: 48,
    paddingHorizontal: 16,
    borderRadius: 24,
    backgroundColor: INDIGO,
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.45)",
    shadowColor: INDIGO,
    shadowOpacity: 0.55,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 5 },
    elevation: 10,
  },
});
