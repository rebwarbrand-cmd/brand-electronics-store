import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import type { SFSymbol } from "expo-symbols";
import { useState } from "react";
import { Linking, Pressable, StyleSheet, View } from "react-native";

import { store } from "@/lib/shop/brand";
import { useI18n } from "@/lib/shop/i18n";
import { readable } from "@/lib/layout";

import { Icon } from "./Icon";
import { T } from "./T";

const open = (url: string) => {
  Linking.openURL(url).catch(() => {});
};

export function ShowroomCard() {
  const { t } = useI18n();
  const [expanded, setExpanded] = useState(false);
  return (
    <View className="overflow-hidden rounded-card" style={[readable, { backgroundColor: "#0c211c" }]}>
      <View style={{ height: 208 }}>
        <Image source={require("../../assets/banners/storefront.jpg")} contentFit="cover" style={StyleSheet.absoluteFill} accessibilityLabel={t("brand.storefrontAlt")} />
        <LinearGradient colors={["#0c211c00", "#0c211c00", "#0c211c"]} locations={[0, 0.42, 1]} style={StyleSheet.absoluteFill} />
        <View className="m-inset flex-row items-center gap-inline self-start rounded-full px-item py-inline" style={{ backgroundColor: "#091915db" }}>
          <Icon name="mappin" size={15} color="#87f2be" />
          <T w="b" className="text-[13px] text-white dark:text-white">{t("brand.city")}</T>
        </View>
      </View>
      <View className="px-inset" style={{ marginTop: -54 }}>
        <T w="d" className="text-[23px] leading-[38px] text-white dark:text-white">{t("bnr.visit.title")}</T>
        <T className="text-[14px] leading-[23px] text-white/80 dark:text-white/80">{t("brand.address")}</T>
        <View className="flex-row gap-item py-inset">
          <CardButton icon="location.fill" label={t("store.directions")} onPress={() => open(store.maps)} primary />
          <CardButton icon="message" label={t("store.whatsapp")} onPress={() => open(`https://wa.me/${store.whatsapp}`)} />
        </View>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded }} onPress={() => setExpanded(!expanded)}
          className="min-h-[48px] flex-row items-center justify-between border-t border-white/15 active:opacity-70">
          <T w="m" className="text-[14px] text-white dark:text-white">{t("store.why")} · {t("store.follow")}</T>
          <Icon name={expanded ? "chevron.up" : "chevron.down"} size={20} color="#a2dec6" />
        </Pressable>
        {expanded ? <View className="gap-item pb-inset">
        {store.why.map((item) => (
          <WhyRow key={item.title} icon={item.icon} title={t(item.title)} detail={t(item.detail)} />
        ))}
        <View className="flex-row gap-inline">
          {store.socials.map((s) => (
            <SocialChip key={s.id} icon={s.icon} label={t(s.label)} followers={t("social.followers", { n: s.followers })} onPress={() => open(s.url)} />
          ))}
        </View>
        </View> : null}
      </View>
    </View>
  );
}

function CardButton({ icon, label, onPress, primary }: { icon: SFSymbol; label: string; onPress: () => void; primary?: boolean }) {
  const color = primary ? "#0c211c" : "#fff";
  return (
    <Pressable accessibilityRole="link" onPress={onPress} className="min-h-[46px] flex-1 flex-row items-center justify-center gap-stack rounded-full active:opacity-80"
      style={{ backgroundColor: primary ? "#a5f4cf" : "#ffffff18", borderWidth: 1, borderColor: primary ? "transparent" : "#ffffff40" }}>
      <Icon name={icon} size={18} color={color} />
      <T w="b" className="text-[14px] leading-[22px]" style={{ color }}>
        {label}
      </T>
    </Pressable>
  );
}

function WhyRow({ icon, title, detail }: { icon: SFSymbol; title: string; detail: string }) {
  return (
    <View className="flex-row items-center gap-item">
      <Icon name={icon} size={20} color="#ffffff" />
      <View className="flex-1">
        <T w="b" className="text-[14px] leading-[22px] text-white dark:text-white">
          {title}
        </T>
        <T className="text-[12px] leading-[18px] text-white/80 dark:text-white/80">{detail}</T>
      </View>
    </View>
  );
}

function SocialChip({ icon, label, followers, onPress }: { icon: SFSymbol; label: string; followers: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={`${label}، ${followers}`} onPress={onPress} className="min-h-[68px] flex-1 items-center justify-center gap-inline rounded-control bg-white/10 py-stack active:opacity-70 dark:bg-white/10">
      <Icon name={icon} size={16} color="#ffffff" />
      <View>
        <T align="center" w="b" className="text-[12px] leading-[18px] text-white dark:text-white">
          {label}
        </T>
        <T align="center" className="text-[10px] leading-[16px] text-white/75 dark:text-white/75">{followers}</T>
      </View>
    </Pressable>
  );
}
