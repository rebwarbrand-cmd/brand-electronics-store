import { Image } from "expo-image";
import { router, useIsFocused } from "expo-router";
import { StatusBar } from "expo-status-bar";
import type { SFSymbol } from "expo-symbols";
import { Linking, Pressable, ScrollView, View } from "react-native";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { Icon } from "@/components/shop/Icon";
import { T } from "@/components/shop/T";
import { PrimaryButton, QuietButton } from "@/components/shop/ui";
import { readable } from "@/lib/layout";
import { store } from "@/lib/shop/brand";
import { rtl } from "@/lib/shop/rtl";
import { useShop } from "@/lib/shop/store";
import { space, useThemeColors } from "@/lib/theme";

const open = (url: string) => {
  Linking.openURL(url).catch(() => {});
};

export default function StoreScreen() {
  const clearance = useTabBarClearance();
  const c = useThemeColors();
  const focused = useIsFocused();
  const { favorites } = useShop();
  return (
    <View className="flex-1 bg-background" style={rtl}>
      {focused ? <StatusBar style="light" /> : null}
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: clearance + space.group }}>
        <Image
          source={require("../../assets/banners/storefront.jpg")}
          accessibilityLabel="واجهة متجر براند إلكترونيك ليلاً"
          contentFit="cover"
          style={{ width: "100%", height: 240 }}
        />
        <View className="gap-group px-margin pt-inset" style={readable}>
          <View className="gap-item">
            <View className="flex-row items-center gap-item">
              <Image source={require("../../assets/brand/logo.jpg")} style={{ width: 56, height: 56, borderRadius: 14 }} />
              <View className="flex-1">
                <T w="d" className="text-[22px] leading-[34px]">
                  {store.name}
                </T>
                <T className="text-[13px] leading-[20px] text-muted-foreground">{store.latin}</T>
              </View>
            </View>
            <View className="flex-row gap-stack">
              <Icon name="mappin" size={20} color={c.primary} />
              <T className="flex-1 text-muted-foreground">{store.address}</T>
            </View>
            <View className="flex-row gap-item">
              <PrimaryButton label="واتساب" icon="message" onPress={() => open(`https://wa.me/${store.whatsapp}`)} className="flex-1" />
              <QuietButton label="الاتجاهات" icon="map" onPress={() => open(store.maps)} className="flex-1" />
            </View>
          </View>

          <Group title="لماذا براند؟">
            {store.why.map((item, i) => (
              <Row key={item.title} icon={item.icon} title={item.title} detail={item.detail} last={i === store.why.length - 1} />
            ))}
          </Group>

          <Group title="تابعنا">
            {store.socials.map((s, i) => (
              <Row key={s.id} icon={s.icon} title={s.label} detail={s.detail} last={i === store.socials.length - 1} onPress={() => open(s.url)} />
            ))}
          </Group>

          <Group title="قائمتي">
            <Row
              icon="heart"
              title="المفضلة"
              detail={favorites.length ? `المحفوظ: ${favorites.length}` : "احفظ ما يعجبك لتعود إليه"}
              last
              onPress={() => router.push("/favorites")}
            />
          </Group>
        </View>
      </ScrollView>
    </View>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="gap-item">
      <T w="d" className="text-[20px] leading-[32px]">
        {title}
      </T>
      <View className="overflow-hidden rounded-card bg-card">{children}</View>
    </View>
  );
}

function Row({ icon, title, detail, last, onPress }: { icon: SFSymbol; title: string; detail: string; last: boolean; onPress?: () => void }) {
  const c = useThemeColors();
  const body = (
    <View className="min-h-[64px] flex-row items-center gap-item px-inset">
      <View className="h-[40px] w-[40px] items-center justify-center rounded-control bg-secondary">
        <Icon name={icon} size={20} color={c.primary} />
      </View>
      <View className={last ? "flex-1 flex-row items-center py-item" : "flex-1 flex-row items-center border-b-hairline border-border py-item"}>
        <View className="flex-1">
          <T w="b" className="text-[16px] leading-[24px]">
            {title}
          </T>
          <T className="text-[13px] leading-[20px] text-muted-foreground">{detail}</T>
        </View>
        {onPress ? <Icon name="chevron.left" size={18} color={c.mutedForeground} /> : null}
      </View>
    </View>
  );
  if (!onPress) return body;
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={`${title}، ${detail}`} onPress={onPress} className="active:bg-secondary">
      {body}
    </Pressable>
  );
}
