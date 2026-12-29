import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, TextInput, type TextInputProps, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/components/shop/Icon";
import { T } from "@/components/shop/T";
import { EmptyNote, PrimaryButton, QuietButton } from "@/components/shop/ui";
import { success } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { formatPrice } from "@/lib/shop/format";
import { type Customer, type CustomerErrors, buildDeliveryOrder, emptyCustomer, normalizePhone, validateCustomer } from "@/lib/shop/order";
import { rtl } from "@/lib/shop/rtl";
import { useShop } from "@/lib/shop/store";
import { space, useThemeColors } from "@/lib/theme";

const KEY = "brand-electronic/customer/v1";
type Placed = ReturnType<typeof buildDeliveryOrder>;

export default function CheckoutScreen() {
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const { lines, total, count, clear } = useShop();
  const [customer, setCustomer] = useState<Customer>(emptyCustomer);
  const [errors, setErrors] = useState<CustomerErrors>({});
  const [placed, setPlaced] = useState<Placed | null>(null);

  // Start from last time's details.
  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) setCustomer({ ...emptyCustomer, ...(JSON.parse(raw) as Partial<Customer>) });
      })
      .catch(() => {});
  }, []);

  const set = (field: keyof Customer) => (value: string) => {
    setCustomer((prev) => ({ ...prev, [field]: value }));
    if (field !== "notes") setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const confirm = () => {
    const found = validateCustomer(customer);
    setErrors(found);
    if (Object.keys(found).length) return;
    const order = buildDeliveryOrder(
      customer,
      lines.map((l) => ({ name: l.product.name, price: l.product.price, qty: l.qty })),
    );
    AsyncStorage.setItem(KEY, JSON.stringify(customer)).catch(() => {});
    // The delivery company is connected later: this is where `order` will be sent to it.
    success();
    clear();
    setPlaced(order);
  };

  if (placed) {
    return (
      <View className="flex-1 bg-background" style={rtl}>
        <ScrollView contentContainerStyle={{ ...readable, paddingHorizontal: space.margin, paddingTop: space.pause, paddingBottom: insets.bottom + space.group, gap: space.group }}>
          <View className="items-center gap-item">
            <View className="h-[88px] w-[88px] items-center justify-center rounded-full bg-primary">
              <Icon name="checkmark" size={44} color={c.primaryForeground} />
            </View>
            <T w="d" align="center" className="text-[28px] leading-[44px]">
              شكراً {placed.customer.name}
            </T>
            <T align="center" className="text-[17px] leading-[28px] text-muted-foreground">
              سجّلنا طلبك. سيتصل بك مندوب التوصيل على {placed.customer.phone} لتحديد الموعد.
            </T>
          </View>
          <View className="rounded-card bg-card px-inset">
            <SummaryRow label="التوصيل إلى" value={`${placed.customer.city} · ${placed.customer.address}`} />
            <SummaryRow label="المبلغ عند الاستلام" value={formatPrice(placed.amountToCollect)} last />
          </View>
          <PrimaryButton label="العودة إلى المتجر" onPress={() => router.replace("/")} />
        </ScrollView>
      </View>
    );
  }

  if (!lines.length) {
    return (
      <View className="flex-1 bg-background" style={rtl}>
        <EmptyNote icon="cart" title="سلتك فارغة" detail="أضف أجهزة إلى السلة أولاً ثم أكمل بيانات التوصيل." action="تصفّح المنتجات" onAction={() => router.replace("/")} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <View className="flex-1 bg-background" style={rtl}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ ...readable, paddingHorizontal: space.margin, paddingTop: space.inset, paddingBottom: space.group, gap: space.group }}
        >
          <View className="gap-item">
            <Field label="الاسم الكامل" value={customer.name} onChangeText={set("name")} error={errors.name} placeholder="مثال: آرام أحمد" autoComplete="name" textContentType="name" />
            <Field
              label="رقم الموبايل"
              value={customer.phone}
              onChangeText={set("phone")}
              onBlur={() => {
                const clean = normalizePhone(customer.phone);
                if (clean) setCustomer((prev) => ({ ...prev, phone: clean }));
              }}
              error={errors.phone}
              placeholder="0750 123 4567"
              keyboardType="phone-pad"
              autoComplete="tel"
              textContentType="telephoneNumber"
            />
            <Field label="المدينة" value={customer.city} onChangeText={set("city")} error={errors.city} placeholder="رانية" textContentType="addressCity" />
            <Field
              label="العنوان"
              value={customer.address}
              onChangeText={set("address")}
              error={errors.address}
              placeholder="الحي، الشارع، أقرب نقطة دالة"
              textContentType="fullStreetAddress"
              multiline
            />
            <Field label="ملاحظات للمندوب (اختياري)" value={customer.notes} onChangeText={set("notes")} placeholder="مثال: الاتصال قبل الوصول" multiline />
          </View>

          <View className="gap-item">
            <T w="d" className="text-[20px] leading-[32px]">
              ملخص الطلب
            </T>
            <View className="rounded-card bg-card px-inset">
              {lines.map((l) => (
                <SummaryRow key={l.product.id} label={`${l.product.name} × ${l.qty}`} value={formatPrice(l.product.price * l.qty)} />
              ))}
              <SummaryRow label={`المجموع · عدد القطع ${count}`} value={formatPrice(total)} strong last />
            </View>
            <T className="text-[13px] leading-[20px] text-muted-foreground">الدفع نقداً عند الاستلام. تُضاف أجور التوصيل عند تأكيد الطلب.</T>
          </View>
        </ScrollView>

        <View className="border-t-hairline border-border bg-card px-margin pt-item" style={{ paddingBottom: insets.bottom + space.item }}>
          <View className="flex-row gap-item" style={readable}>
            <QuietButton label="رجوع" onPress={() => router.back()} />
            <PrimaryButton label={`تأكيد الطلب · ${formatPrice(total)}`} onPress={confirm} className="flex-1" />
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
        style={{ textAlign: "right", writingDirection: "rtl", minHeight: multiline ? 88 : 52, textAlignVertical: multiline ? "top" : "center" }}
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
