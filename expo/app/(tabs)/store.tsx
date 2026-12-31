import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import { router, useIsFocused } from "expo-router";
import { StatusBar } from "expo-status-bar";
import type { SFSymbol } from "expo-symbols";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/shop/TabBar";
import { Icon } from "@/components/shop/Icon";
import { T } from "@/components/shop/T";
import { useDepth } from "@/components/shop/ui";
import { ScrollTopButton, type ScrollViewRef, useScrollTop } from "@/components/shop/ScrollTop";
import { useToast } from "@/components/ui/Toast";
import { appearanceMode, setAppearance, type AppearanceMode } from "@/lib/appearance";
import { success, tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { dirNow, LANGS, useI18n } from "@/lib/shop/i18n";
import { type Customer, emptyCustomer } from "@/lib/shop/order";
import { rtl } from "@/lib/shop/rtl";
import { useShop } from "@/lib/shop/store";
import { space, useThemeColors } from "@/lib/theme";

const KEY = "brand-electronic/customer/v1";

export default function AccountScreen() {
  const clearance = useTabBarClearance();
  const insets = useSafeAreaInsets();
  const depth = useDepth();
  const focused = useIsFocused();
  const { t, isRtl } = useI18n();
  const [saved, setSaved] = useState<Customer | null>(null);
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    if (!focused) return;
    let live = true;
    AsyncStorage.getItem(KEY).then((raw) => {
      if (live) setSaved(raw ? { ...emptyCustomer, ...JSON.parse(raw) } : null);
    }).catch(() => {});
    return () => { live = false; };
  }, [focused]);
  const name = saved?.name.trim();
  const st = useScrollTop<ScrollViewRef>();
  return (
    <View className="flex-1 bg-background" style={rtl}>
      {focused ? <StatusBar style="light" /> : null}
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        ref={st.ref}
        onScroll={st.onScroll}
        scrollEventThrottle={100}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: clearance + space.group }}
      >
        <LinearGradient colors={["#092f29", "#12644e", "#248363"]} start={{ x: isRtl ? 1 : 0, y: 0 }} end={{ x: isRtl ? 0 : 1, y: 1 }}
          style={{ paddingTop: insets.top + 20, paddingBottom: 70, overflow: "hidden" }}>
          {[180, 248, 316, 384].map(size => (
            <View key={size} pointerEvents="none" style={{ position: "absolute", width: size, height: size, borderRadius: size / 2,
              borderWidth: 1, borderColor: "#baffda30", end: -size / 2 + 12, top: 36 - size / 2 }} />
          ))}
          <View style={readable} className="px-margin">
            <View className="flex-row items-center gap-item">
              <View className="h-[68px] w-[68px] items-center justify-center rounded-full" style={{ backgroundColor: "#c3f6dc", borderWidth: 4, borderColor: "#ffffff60" }}>
                {name ? <T w="d" className="text-[26px] leading-[44px]" style={{ color: "#104736" }}>{Array.from(name)[0]?.toUpperCase()}</T>
                  : <Icon name="person.fill" size={32} color="#104736" />}
              </View>
              <View className="flex-1">
                <T numberOfLines={1} w="b" className="text-[21px] leading-[32px] text-white dark:text-white">{name || t("acct.guest")}</T>
                <T className="text-white/80 dark:text-white/80" style={saved?.phone ? { writingDirection: "ltr" } : undefined}>{saved?.phone || t("brand.name")}</T>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel={t("acct.details")} onPress={() => setEditing(true)}
                className="h-[44px] w-[44px] items-center justify-center rounded-full bg-white/15 active:opacity-70 dark:bg-white/15">
                <Icon name="pencil" size={20} color="#fff" />
              </Pressable>
            </View>
          </View>
        </LinearGradient>
        <View className="gap-inset px-margin" style={[readable, { marginTop: -44 }]}>
          <MyList />
          <View className="rounded-card bg-card" style={depth}>
            <Pressable accessibilityRole="link" onPress={() => router.push("/orders")}
              className="flex-row items-center gap-item p-inset active:opacity-70">
              <View className="h-[44px] w-[44px] items-center justify-center rounded-full" style={{ backgroundColor: "#e5edff" }}>
                <Icon name="doc.text" size={23} color="#2c4f9e" />
              </View>
              <View className="flex-1">
                <T w="b" className="text-[16px] leading-[26px]">{t("orders.entry")}</T>
                <T numberOfLines={1} className="text-[13px] leading-[20px] text-muted-foreground">{t("orders.entryNote")}</T>
              </View>
              <Icon name={isRtl ? "chevron.left" : "chevron.right"} size={18} color="#9aa5b1" />
            </Pressable>
          </View>
          <View className="rounded-card bg-card" style={depth}>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: editing }} onPress={() => setEditing(!editing)}
              className="flex-row items-center gap-item p-inset active:opacity-70">
              <View className="h-[44px] w-[44px] items-center justify-center rounded-full bg-secondary">
                <Icon name="mappin" size={23} color="#249a73" />
              </View>
              <View className="flex-1">
                <T w="b" className="text-[16px] leading-[26px]">{t("acct.details")}</T>
                <T numberOfLines={2} className="text-[13px] leading-[20px] text-muted-foreground">
                  {saved?.address ? [saved.city, saved.address].filter(Boolean).join(" · ") : t("acct.detailsNote")}
                </T>
              </View>
              <Icon name={editing ? "chevron.up" : "chevron.down"} size={20} color="#729288" />
            </Pressable>
            {editing ? <DetailsCard initial={saved ?? { ...emptyCustomer, city: t("brand.city") }} onSaved={(customer) => {
              setSaved(customer);
              setEditing(false);
            }} /> : null}
          </View>
          <Group icon="globe" title={t("store.lang")}><LangPicker /></Group>
          <Group icon="paintpalette" title={t("store.appearance")}><AppearancePicker /></Group>
        </View>
      </ScrollView>
      <ScrollTopButton show={st.show} onPress={st.top} bottom={clearance + 14} />
    </View>
  );
}

/** The delivery details the checkout form fills from — saved on this device. */
function DetailsCard({ initial, onSaved }: { initial: Customer; onSaved: (customer: Customer) => void }) {
  const c = useThemeColors();
  const { t } = useI18n();
  const toast = useToast();
  const [customer, setCustomer] = useState(initial);
  const set = (field: keyof Customer) => (value: string) =>
    setCustomer((prev) => ({ ...prev, [field]: value }));
  const save = async () => {
    try {
      await AsyncStorage.setItem(KEY, JSON.stringify(customer));
    } catch {
      toast.show({ message: t("acct.saveError"), symbol: "xmark.circle" });
      return;
    }
    onSaved(customer);
    success();
    toast.show({ message: t("acct.saved"), symbol: "checkmark.circle.fill" });
  };
  return (
      <View className="gap-stack px-inset pb-inset">
        <Field label={t("checkout.name")} value={customer.name} onChangeText={set("name")} placeholder={t("checkout.namePh")} />
        <Field label={t("checkout.phone")} value={customer.phone} onChangeText={set("phone")} placeholder="0750 000 0000" keyboardType="phone-pad" ltr />
        <Field label={t("checkout.city")} value={customer.city} onChangeText={set("city")} placeholder={t("brand.city")} />
        <Field label={t("checkout.address")} value={customer.address} onChangeText={set("address")} placeholder={t("checkout.addressPh")} />
        <Pressable
          accessibilityRole="button"
          onPress={save}
          className="min-h-[48px] flex-row items-center justify-center gap-stack rounded-control bg-primary active:opacity-80"
        >
          <Icon name="checkmark.circle" size={20} color={c.primaryForeground} />
          <T w="b" className="text-[15px] leading-[24px] text-primary-foreground">
            {t("acct.save")}
          </T>
        </Pressable>
      </View>
  );
}

function Field({ label, value, onChangeText, placeholder, keyboardType, ltr }: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  keyboardType?: "default" | "phone-pad";
  ltr?: boolean;
}) {
  const c = useThemeColors();
  const dir = ltr ? "ltr" : dirNow();
  return (
    <View className="gap-inline">
      <T w="m" className="text-[13px] leading-[20px] text-muted-foreground">
        {label}
      </T>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={c.mutedForeground}
        keyboardType={keyboardType}
        className="min-h-[48px] rounded-control bg-secondary px-item text-foreground"
        style={{ writingDirection: dir, textAlign: dir === "rtl" ? "right" : "left" }}
      />
    </View>
  );
}

function MyList() {
  const depth = useDepth();
  const { favorites, count } = useShop();
  const { t } = useI18n();
  return (
    <View className="flex-row items-center rounded-card bg-card py-inset" style={depth}>
      <Shortcut icon="heart.fill" label={t("store.favorites")} count={favorites.length} href="/favorites" />
      <View className="h-[38px] w-px bg-border" />
      <Shortcut icon="cart.fill" label={t("common.cart")} count={count} href="/cart" />
    </View>
  );
}

function Shortcut({ icon, label, count, href }: { icon: SFSymbol; label: string; count: number; href: "/favorites" | "/cart" }) {
  const heart = href === "/favorites";
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={`${label}: ${count}`} onPress={() => router.push(href)}
      className="flex-1 flex-row items-center justify-center gap-stack active:opacity-70">
      <View className="h-[42px] w-[42px] items-center justify-center rounded-full" style={{ backgroundColor: heart ? "#ffe9ec" : "#dff6ed" }}>
        <Icon name={icon} size={21} color={heart ? "#ce4865" : "#156f55"} />
      </View>
      <View style={{ flexShrink: 1 }}>
        <T w="b" className="text-[20px] leading-[26px]">{count}</T>
        <T className="text-[14px] leading-[21px] text-muted-foreground">{label}</T>
      </View>
    </Pressable>
  );
}

const MODES: readonly { mode: AppearanceMode; key: string; icon: SFSymbol }[] = [
  { mode: "light", key: "mode.light", icon: "sun.max" },
  { mode: "dark", key: "mode.dark", icon: "moon" },
  { mode: "system", key: "mode.system", icon: "iphone" },
];

/** The app's language: Arabic, Sorani or English — stored on this device, applied instantly. */
function LangPicker() {
  const { lang, setLang } = useI18n();
  return (
    <View className="flex-row rounded-control bg-secondary p-inline">
      {LANGS.map((l) => {
        const on = l.id === lang;
        return (
          <Pressable
            key={l.id}
            accessibilityRole="button"
            accessibilityLabel={l.label}
            accessibilityState={{ selected: on }}
            onPress={() => {
              tick();
              setLang(l.id);
            }}
            className={on ? "min-h-[44px] flex-1 items-center justify-center rounded-control bg-primary active:opacity-80" : "min-h-[44px] flex-1 items-center justify-center active:opacity-60"}
          >
            <T w={on ? "b" : "m"} className={on ? "text-[15px] leading-[24px] text-primary-foreground" : "text-[15px] leading-[24px]"}>
              {l.label}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}

function AppearancePicker() {
  const c = useThemeColors();
  const { t } = useI18n();
  const [mode, setMode] = useState<AppearanceMode>(appearanceMode());
  return (
    <View className="flex-row gap-stack">
      {MODES.map((m) => {
        const on = m.mode === mode;
        const label = t(m.key);
        return (
          <Pressable
            key={m.mode}
            accessibilityRole="button"
            accessibilityLabel={t("mode.aria", { name: label })}
            accessibilityState={{ selected: on }}
            onPress={() => {
              tick();
              setAppearance(m.mode);
              setMode(m.mode);
            }}
            style={{ borderWidth: 1.5, borderColor: on ? c.primary : c.border, backgroundColor: on ? c.secondary : c.card }}
            className="min-h-[76px] flex-1 items-center justify-center gap-stack rounded-control active:opacity-70"
          >
            {on ? <View style={{ position: "absolute", top: 5, end: 5 }}><Icon name="checkmark.circle.fill" size={15} color={c.primary} /></View> : null}
            <Icon name={m.icon} size={22} color={on ? c.primary : c.mutedForeground} />
            <T align="center" w={on ? "b" : "m"} className="text-[14px] leading-[22px]">
              {label}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}

function Group({ icon, title, children }: { icon: SFSymbol; title: string; children: React.ReactNode }) {
  const c = useThemeColors();
  const depth = useDepth();
  return (
    <View className="gap-item rounded-card bg-card p-inset" style={depth}>
      <View className="flex-row items-center gap-stack">
        <Icon name={icon} size={20} color={c.primary} />
        <T w="b" className="text-[17px] leading-[26px]">{title}</T>
      </View>
      {children}
    </View>
  );
}
