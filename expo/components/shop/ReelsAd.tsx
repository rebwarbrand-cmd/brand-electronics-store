import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, useIsFocused } from "expo-router";
import { FlatList, Pressable, StyleSheet, View } from "react-native";

import { readable } from "@/lib/layout";
import { neon, scrim } from "@/lib/shop/brand";
import type { Reel } from "@/lib/shop/data";
import { useI18n } from "@/lib/shop/i18n";
import { firstLaunchLtr, rtl } from "@/lib/shop/rtl";
import { useReels } from "@/lib/shop/useReels";
import { space } from "@/lib/theme";

import { Icon } from "./Icon";
import { T } from "./T";

const THUMB_WIDTH = 108;
const THUMB_HEIGHT = 168;
const SHOWN = 12;

const openReel = (id: string) => router.push({ pathname: "/reels", params: { start: id } });

/** A feed advert for the reels tab: a cinema-dark strip of reel covers, each opening its clip. */
export function ReelsAd() {
  const { t } = useI18n();
  const focused = useIsFocused();
  const reels = useReels(focused).slice(0, SHOWN);
  if (!reels.length) return null;

  return (
    <View className="overflow-hidden rounded-card py-inset" style={[readable, { backgroundColor: "#0a1a15" }]}>
      <View className="flex-row items-center gap-stack px-inset" style={rtl}>
        <View className="h-[36px] w-[36px] items-center justify-center rounded-full" style={{ backgroundColor: neon.fill }}>
          <Icon name="play.fill" size={17} color={neon.ink} />
        </View>
        <View className="flex-1">
          <T w="d" className="text-[17px] leading-[26px] text-white dark:text-white">
            {t("reelsAd.title")}
          </T>
          <T className="text-[12px] leading-[18px] text-white/60 dark:text-white/60">{t("reelsAd.subtitle")}</T>
        </View>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={t("reelsAd.all")}
          onPress={() => router.push("/reels")}
          className="min-h-[44px] justify-center rounded-full px-item active:opacity-60"
          style={{ borderWidth: 1, borderColor: "rgba(135,242,190,0.45)" }}
        >
          <T w="b" className="text-[13px] leading-[20px]" style={{ color: "#87f2be" }}>
            {t("reelsAd.all")}
          </T>
        </Pressable>
      </View>

      <FlatList
        horizontal
        data={reels}
        keyExtractor={(reel) => reel.id}
        showsHorizontalScrollIndicator={false}
        style={[firstLaunchLtr ? { direction: "ltr" } : undefined, { marginTop: space.inset }]}
        contentContainerStyle={{ paddingHorizontal: space.inset, gap: space.stack }}
        renderItem={({ item }) => <ReelThumb reel={item} />}
      />
    </View>
  );
}

function ReelThumb({ reel }: { reel: Reel }) {
  const { t } = useI18n();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={reel.title ? t("reelsAd.watch", { name: reel.title }) : t("reelsAd.title")}
      onPress={() => openReel(reel.id)}
      className="overflow-hidden active:opacity-80"
      style={{ width: THUMB_WIDTH, height: THUMB_HEIGHT, borderRadius: 14, backgroundColor: "#12271f" }}
    >
      <Image source={reel.cover} contentFit="cover" transition={200} style={StyleSheet.absoluteFill} />
      <LinearGradient colors={[scrim.clear, scrim.deep]} start={{ x: 0, y: 0.45 }} end={{ x: 0, y: 1 }} style={StyleSheet.absoluteFill} />
      <View className="flex-1 items-center justify-center">
        <View className="h-[40px] w-[40px] items-center justify-center rounded-full" style={{ backgroundColor: "rgba(6,20,15,0.55)", borderWidth: 1.5, borderColor: "rgba(255,255,255,0.85)" }}>
          <Icon name="play.fill" size={16} color="#ffffff" />
        </View>
      </View>
      {reel.title ? (
        <View style={[{ position: "absolute", bottom: 0, left: 0, right: 0, padding: space.stack }, rtl]}>
          <T w="b" numberOfLines={2} className="text-[12px] leading-[17px] text-white dark:text-white">
            {reel.title}
          </T>
        </View>
      ) : null}
    </Pressable>
  );
}
