import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, type TextInputProps, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/components/shop/Icon";
import { ScreenHeader } from "@/components/shop/ScreenHeader";
import { T } from "@/components/shop/T";
import { EmptyNote, PrimaryButton, QuietButton } from "@/components/shop/ui";
import { useToast } from "@/components/ui/Toast";
import { success } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { submitOrder } from "@/lib/shop/api";
import { formatPrice } from "@/lib/shop/format";
import { dirNow, tr, useI18n } from "@/lib/shop/i18n";
import { type Customer, type CustomerErrors, buildDeliveryOrder, emptyCustomer, newClientRef, normalizePhone, validateCustomer } from "@/lib/shop/order";
import { rtl } from "@/lib/shop/rtl";
import { useShop } from "@/lib/shop/store";
import { space, useThemeColors } from "@/lib/theme";

const KEY = "brand-electronic/customer/v1";
type Placed = ReturnType<typeof buildDeliveryOrder> & { sent: boolean };

export default function CheckoutScreen() {
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const { lines, total, count, clear } = useShop();
  const { t } = useI18n();
  const toast = useToast();
  const [customer, setCustomer] = useState<Customer>(() => ({ ...emptyCustomer, city: tr("brand.city") }));
  const [errors, setErrors] = useState<CustomerErrors>({});
  const [placed, setPlaced] = useState<Placed | null>(null);
  // FIB rides along in the order payload from day one; the option unlocks when the merchant keys land.
  const [payment, setPayment] = useState<"cod" | "fib">("cod");

  // Start from last time's details.
  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) setCustomer((prev) => ({ ...emptyCustomer, city: prev.city, ...(JSON.parse(raw) as Partial<Customer>) }));
      })
      .catch(() => {});
  }, []);

  const set = (field: keyof Customer) => (value: string) => {
    setCustomer((prev) => ({ ...prev, [field]: value }));
    if (field !== "notes") setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const [sending, setSending] = useState(false);
  // One idempotency key per order attempt: a double-tap or a network retry of the same confirm
  // collapses into a single row in the store, while the next order after a success starts fresh.
  const clientRef = useRef(newClientRef());

  const confirm = async () => {
    const found = validateCustomer(customer);
    setErrors(found);
    if (Object.keys(found).length || sending) return;
    const order = buildDeliveryOrder(
      customer,
      lines.map((l) => ({ id: l.product.id, name: l.product.name, price: l.product.price, qty: l.qty })),
      clientRef.current,
    );
    setSending(true);
    // The store receives the order on the backend; without it the order is still recorded on this device.
    // The one rejection that must stop the sale is the shelf itself saying the stock is gone.
    let sent = false;
    try {
      sent = await submitOrder(order, payment);
    } catch (e) {
      if (e instanceof Error && e.message.includes("out_of_stock")) {
        setSending(false);
        toast.show({ message: t("checkout.outOfStock"), symbol: "exclamationmark.triangle" });
        return;
      }
    }
    AsyncStorage.setItem(KEY, JSON.stringify(customer)).catch(() => {});
    success();
    clear();
    setSending(false);
    setPlaced({ ...order, sent });
    clientRef.current = newClientRef();
  };

  if (placed) {
    return (
      <View className="flex-1 bg-background" style={rtl}>
        <ScreenHeader title={t("checkout.title")} onBack={() => router.replace("/")} />
        <ScrollView contentContainerStyle={{ ...readable, paddingHorizontal: space.margin, paddingTop: space.pause, paddingBottom: insets.bottom + space.group, gap: space.group }}>
          <View className="items-center gap-item">
            <View className="h-[88px] w-[88px] items-center justify-center rounded-full bg-primary">
              <Icon name="checkmark" size={44} color={c.primaryForeground} />
            </View>
            <T w="d" align="center" className="text-[28px] leading-[44px]">
              {t("checkout.thanks", { name: placed.customer.name })}
            </T>
            <T align="center" className="text-[17px] leading-[28px] text-muted-foreground">
              {placed.sent ? t("checkout.sent", { phone: placed.customer.phone }) : t("checkout.saved", { phone: placed.customer.phone })}
            </T>
          </View>
          <View className="rounded-card bg-card px-inset">
            <SummaryRow label={t("checkout.deliverTo")} value={`${placed.customer.city} · ${placed.customer.address}`} />
            <SummaryRow label={t("checkout.cod")} value={formatPrice(placed.amountToCollect)} last />
          </View>
          <PrimaryButton label={t("checkout.backToStore")} onPress={() => router.replace("/")} />
        </ScrollView>
      </View>
    );
  }

  if (!lines.length) {
    return (
      <View className="flex-1 bg-background" style={rtl}>
        <ScreenHeader title={t("checkout.title")} />
        <EmptyNote icon="cart" title={t("cart.emptyTitle")} detail={t("checkout.emptyDetail")} action={t("common.browseProducts")} onAction={() => router.replace("/")} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <View className="flex-1 bg-background" style={rtl}>
        <ScreenHeader title={t("checkout.title")} />
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ ...readable, paddingHorizontal: space.margin, paddingTop: space.inset, paddingBottom: space.group, gap: space.group }}
        >
          <View className="gap-item">
            <Field label={t("checkout.name")} value={customer.name} onChangeText={set("name")} error={errors.name ? t(errors.name) : undefined} placeholder={t("checkout.namePh")} autoComplete="name" textContentType="name" />
            <Field
              label={t("checkout.phone")}
              value={customer.phone}
              onChangeText={set("phone")}
              onBlur={() => {
                const clean = normalizePhone(customer.phone);
                if (clean) setCustomer((prev) => ({ ...prev, phone: clean }));
              }}
              error={errors.phone ? t(errors.phone) : undefined}
              placeholder="0750 123 4567"
              keyboardType="phone-pad"
              autoComplete="tel"
              textContentType="telephoneNumber"
            />
            <Field label={t("checkout.city")} value={customer.city} onChangeText={set("city")} error={errors.city ? t(errors.city) : undefined} placeholder={t("brand.city")} textContentType="addressCity" />
            <Field
              label={t("checkout.address")}
              value={customer.address}
              onChangeText={set("address")}
              error={errors.address ? t(errors.address) : undefined}
              placeholder={t("checkout.addressPh")}
              textContentType="fullStreetAddress"
              multiline
            />
            <Field label={t("checkout.notes")} value={customer.notes} onChangeText={set("notes")} placeholder={t("checkout.notesPh")} multiline />
          </View>

          <View className="gap-item">
            <T w="d" className="text-[20px] leading-[32px]">
              {t("checkout.summary")}
            </T>
            <View className="rounded-card bg-card px-inset">
              {lines.map((l) => (
                <SummaryRow key={l.product.id} label={`${l.product.name} × ${l.qty}`} value={formatPrice(l.product.price * l.qty)} />
              ))}
              <SummaryRow label={t("checkout.totalLine", { n: count })} value={formatPrice(total)} strong last />
            </View>
            <T className="text-[13px] leading-[20px] text-muted-foreground">{t("checkout.codNote")}</T>
          </View>

          <View className="gap-item">
            <T w="d" className="text-[20px] leading-[32px]">
              {t("checkout.payment")}
            </T>
            <Pressable
              accessibilityRole="radio"
              accessibilityState={{ selected: payment === "cod" }}
              onPress={() => setPayment("cod")}
              className={`min-h-[56px] flex-row items-center gap-item rounded-control border px-inset ${payment === "cod" ? "border-primary bg-primary/8 dark:border-neon dark:bg-neon/10" : "border-border bg-card"}`}
            >
              <Icon name="banknote" size={24} color={payment === "cod" ? c.primary : c.mutedForeground} />
              <T w="b" className="flex-1 text-[15px] leading-[24px]">
                {t("checkout.payCod")}
              </T>
              {payment === "cod" ? <Icon name="checkmark.circle" size={22} color={c.primary} /> : null}
            </Pressable>
            {/* FIB: the flow exists end-to-end (method rides in the order, admin sees it); the merchant
                keys are the missing piece — until they arrive the option stays visible but asleep. */}
            <View className="min-h-[56px] flex-row items-center gap-item rounded-control border border-border bg-card px-inset opacity-55">
              <Icon name="creditcard" size={24} color={c.mutedForeground} />
              <View className="flex-1">
                <T w="b" className="text-[15px] leading-[22px]">
                  {t("checkout.payFib")}
                </T>
                <T className="text-[12px] leading-[18px] text-muted-foreground">{t("checkout.payFibNote")}</T>
              </View>
            </View>
          </View>
        </ScrollView>

        <View className="border-t-hairline border-border bg-card px-margin pt-item" style={{ paddingBottom: insets.bottom + space.item }}>
          <View className="flex-row gap-item" style={readable}>
            <QuietButton label={t("common.back")} onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} />
            <PrimaryButton label={sending ? t("checkout.sending") : t("checkout.confirm", { price: formatPrice(total) })} onPress={confirm} className="flex-1" />
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

function Field({ label, error, multiline, ...input }: TextInputProps & { label: string; error?: string }) {
  const c = useThemeColors();
  return (
    <View className="gap-inline">
      <T w="m" className="text-[14px] leading-[22px]">
        {label}
      </T>
      <TextInput
        {...input}
        multiline={multiline}
        accessibilityLabel={label}
        placeholderTextColor={c.mutedForeground}
        className={
          error
            ? "min-h-[52px] rounded-control border-hairline border-destructive bg-card px-inset py-item font-body text-[16px] text-foreground"
            : "min-h-[52px] rounded-control border-hairline border-border bg-card px-inset py-item font-body text-[16px] text-foreground"
        }
        style={{ textAlign: dirNow() === "rtl" ? "right" : "left", writingDirection: dirNow(), minHeight: multiline ? 88 : 52, textAlignVertical: multiline ? "top" : "center" }}
      />
      {error ? <T className="text-[13px] leading-[20px] text-destructive">{error}</T> : null}
    </View>
  );
}

function SummaryRow({ label, value, strong, last }: { label: string; value: string; strong?: boolean; last?: boolean }) {
  return (
    <View className={last ? "min-h-[52px] flex-row items-center gap-item py-stack" : "min-h-[52px] flex-row items-center gap-item border-b-hairline border-border py-stack"}>
      <T w={strong ? "b" : "r"} className={strong ? "flex-1" : "flex-1 text-muted-foreground"}>
        {label}
      </T>
      <T w="b" className={strong ? "text-[17px] leading-[26px] text-primary dark:text-neon" : ""}>
        {value}
      </T>
    </View>
  );
}
