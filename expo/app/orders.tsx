import { router, useIsFocused } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";

import { Icon } from "@/components/shop/Icon";
import { ScreenHeader } from "@/components/shop/ScreenHeader";
import { T } from "@/components/shop/T";
import { EmptyNote } from "@/components/shop/ui";
import { formatPrice } from "@/lib/shop/format";
import { useI18n } from "@/lib/shop/i18n";
import { isTerminal, statusStepIndex, STATUS_STEPS, useMyOrders, type MyOrder } from "@/lib/shop/orders";
import { rtl } from "@/lib/shop/rtl";
import { space, useThemeColors } from "@/lib/theme";

function shortDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("ar-IQ", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

/** One filled/hollow step dot in the delivery timeline. */
function StepDot({ done, current, color, accent }: { done: boolean; current: boolean; color: string; accent: string }) {
  return (
    <View
      style={{
        width: current ? 18 : 12,
        height: current ? 18 : 12,
        borderRadius: 9,
        backgroundColor: done ? accent : "transparent",
        borderWidth: 2,
        borderColor: done || current ? accent : color,
      }}
    />
  );
}

function OrderCard({ order }: { order: MyOrder }) {
  const [open, setOpen] = useState(false);
  const c = useThemeColors();
  const { t } = useI18n();
  const terminal = isTerminal(order.status);
  const stepIndex = statusStepIndex(order.status);
  const itemsCount = order.items.reduce((n, i) => n + i.qty, 0);

  return (
    <View className="overflow-hidden rounded-card bg-card">
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} className="gap-stack p-inset active:opacity-80">
        <View className="flex-row items-center justify-between">
          <T w="d" className="text-[17px] leading-[26px]">
            {t("orders.number", { n: order.id })}
          </T>
          <View className={`rounded-full px-item py-[3px] ${terminal ? "bg-destructive/15" : "bg-primary/12 dark:bg-neon/15"}`}>
            <T w="b" className={`text-[12px] leading-[18px] ${terminal ? "text-destructive" : "text-primary dark:text-neon"}`}>
              {t(`orders.status.${order.status}`)}
            </T>
          </View>
        </View>
        <View className="flex-row items-center justify-between">
          <T className="text-[13px] leading-[20px] text-muted-foreground">{shortDate(order.created)}</T>
          <T w="m" className="text-[13px] leading-[20px] text-muted-foreground">
            {t("orders.itemsCount", { n: itemsCount })}
          </T>
          <T w="d" className="text-[16px] leading-[24px] text-primary dark:text-neon">
            {formatPrice(order.amount)}
          </T>
        </View>
        <View className="flex-row items-center justify-center gap-stack">
          <Icon name={open ? "chevron.up" : "chevron.down"} size={14} color={c.mutedForeground} />
          <T className="text-[12px] leading-[18px] text-muted-foreground">{open ? t("orders.hideTrack") : t("orders.showTrack")}</T>
        </View>
      </Pressable>

      {open ? (
        <View className="gap-stack border-t-hairline border-border p-inset">
          {/* items */}
          <View className="gap-item">
            {order.items.map((item) => (
              <View key={item.id} className="flex-row items-center justify-between">
                <T numberOfLines={1} className="flex-1 text-[14px] leading-[22px]">
                  {item.name}
                </T>
                <T w="m" className="text-[13px] leading-[20px] text-muted-foreground">
                  ×{item.qty}
                </T>
              </View>
            ))}
          </View>

          {/* timeline */}
          {terminal ? (
            <View className="flex-row items-center gap-item rounded-control bg-destructive/10 p-item">
              <Icon name="xmark.circle" size={20} color={c.destructive} />
              <T w="m" className="flex-1 text-[14px] leading-[22px] text-destructive">
                {t(`orders.terminal.${order.status}`)}
              </T>
            </View>
          ) : (
            <View className="gap-item">
              {STATUS_STEPS.map((step, i) => {
                const done = i <= stepIndex;
                const current = i === stepIndex;
                const event = order.history.find((h) => h.status === step || (step === "delivered" && h.status === "done"));
                return (
                  <View key={step} className="flex-row items-center gap-item">
                    <StepDot done={done} current={current} color={c.border} accent={c.primary} />
                    <View className="flex-1">
                      <T w={done ? "b" : "r"} className={`text-[14px] leading-[22px] ${done ? "" : "text-muted-foreground"}`}>
                        {t(`orders.step.${step}`)}
                      </T>
                      {event ? (
                        <T className="text-[11px] leading-[16px] text-muted-foreground">{shortDate(event.at)}</T>
                      ) : null}
                    </View>
                  </View>
                );
              })}
            </View>
          )}

          {/* delivery company details once handed over */}
          {order.delivery?.company ? (
            <View className="gap-item rounded-control bg-secondary p-item">
              <View className="flex-row items-center gap-item">
                <Icon name="shippingbox" size={18} color={c.primary} />
                <T w="b" className="text-[14px] leading-[22px]">
                  {order.delivery.company}
                </T>
              </View>
              {order.delivery.driver ? (
                <T className="text-[13px] leading-[20px] text-muted-foreground">
                  {t("orders.driverLine", { name: order.delivery.driver, phone: order.delivery.driver_phone ?? "" })}
                </T>
              ) : null}
            </View>
          ) : null}

          {/* payment state */}
          <View className="flex-row items-center gap-item">
            <Icon name="banknote" size={18} color={c.mutedForeground} />
            <T className="text-[13px] leading-[20px] text-muted-foreground">
              {t(`orders.payment.${order.payment?.method ?? "cod"}`)} · {t(`orders.payState.${order.payment?.status ?? "unpaid"}`)}
            </T>
          </View>
        </View>
      ) : null}
    </View>
  );
}

export default function OrdersScreen() {
  const focused = useIsFocused();
  const { orders } = useMyOrders(focused);
  const { t } = useI18n();
  const c = useThemeColors();

  return (
    <View className="flex-1 bg-background" style={rtl}>
      <ScreenHeader title={t("orders.title")} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: space.margin, paddingBottom: space.group, gap: space.item }}>
        {orders === undefined ? (
          <T className="py-group text-center text-muted-foreground">{t("orders.loading")}</T>
        ) : orders === null ? (
          <EmptyNote icon="exclamationmark.triangle" title={t("orders.failedTitle")} detail={t("orders.failedDetail")} action={t("common.back")} onAction={() => router.back()} />
        ) : orders.length === 0 ? (
          <EmptyNote icon="bag" title={t("orders.emptyTitle")} detail={t("orders.emptyDetail")} action={t("common.browseProducts")} onAction={() => router.replace("/")} />
        ) : (
          orders.map((order) => <OrderCard key={order.id} order={order} />)
        )}
      </ScrollView>
    </View>
  );
}
