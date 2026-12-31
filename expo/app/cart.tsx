import { Image } from "expo-image";
import { router } from "expo-router";
import { FlatList, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/components/shop/Icon";
import { ScreenHeader } from "@/components/shop/ScreenHeader";
import { T } from "@/components/shop/T";
import { EmptyNote, PrimaryButton, useDepth } from "@/components/shop/ui";
import { useToast } from "@/components/ui/Toast";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { formatPrice } from "@/lib/shop/format";
import { useI18n } from "@/lib/shop/i18n";
import { rtl } from "@/lib/shop/rtl";
import { useShop, type CartLine } from "@/lib/shop/store";
import { space, useThemeColors } from "@/lib/theme";

export default function CartScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const { lines, total, count } = useShop();


  return (
    <View className="flex-1 bg-background" style={rtl}>
      <ScreenHeader title={t("cart.title")} />
      <FlatList
        data={lines}
        keyExtractor={(l) => l.product.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ ...readable, paddingTop: space.inset, paddingBottom: insets.bottom + space.group, paddingHorizontal: space.margin, gap: space.item }}
        ListHeaderComponent={
count > 0 ? <T className="text-muted-foreground">{t("cart.count", { n: count })}</T> : undefined
        }
        ListEmptyComponent={
          <EmptyNote
            icon="cart"
            title={t("cart.emptyTitle")}
            detail={t("cart.emptyDetail")}
            action={t("common.browseCategories")}
            onAction={() => router.push("/categories")}
          />
        }
        renderItem={({ item }) => <CartRow line={item} />}
        ListFooterComponent={
          lines.length ? (
            <View className="gap-item pt-inset">
              <View className="flex-row items-baseline justify-between">
                <T w="m" className="text-[17px] leading-[26px]">
                  {t("cart.total")}
                </T>
                <T w="d" className="text-[28px] leading-[44px] text-primary dark:text-neon">
                  {formatPrice(total)}
                </T>
              </View>
              <PrimaryButton label={t("cart.checkout")} icon="shippingbox" onPress={() => router.push("/checkout")} />
              <T align="center" className="text-[13px] leading-[20px] text-muted-foreground">
                {t("cart.deliveryNote")}
              </T>
            </View>
          ) : undefined
        }
      />
    </View>
  );
}

function CartRow({ line }: { line: CartLine }) {
  const c = useThemeColors();
  const { t } = useI18n();
  const depth = useDepth();
  const toast = useToast();
  const { setQty, remove } = useShop();
  const { product, qty } = line;

  const drop = () => {
    remove(product.id);
    toast.show({ message: t("cart.removedToast"), action: { label: t("cart.undo"), onPress: () => setQty(product.id, qty) } });
  };
  const step = (delta: number) => {
    tick();
    if (qty + delta <= 0) drop();
    else setQty(product.id, qty + delta);
  };

  return (
    <View className="flex-row gap-item rounded-card bg-card p-stack" style={depth}>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={product.name}
        onPress={() => router.push({ pathname: "/product/[id]", params: { id: product.id } })}
        className="overflow-hidden rounded-[14px] bg-white active:opacity-80 dark:bg-white"
        style={{ width: 96, height: 96 }}
      >
        <Image source={product.image} contentFit="contain" style={{ flex: 1 }} />
      </Pressable>
      <View className="flex-1 justify-between py-inline">
        <T w="m" numberOfLines={2} className="text-[15px] leading-[22px]">
          {product.name}
        </T>
        <View className="flex-row items-center justify-between">
          <T w="b" className="text-[16px] leading-[24px] text-primary dark:text-neon">
            {formatPrice(product.price * qty)}
          </T>
          <View className="flex-row items-center rounded-full bg-secondary">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={qty === 1 ? t("cart.remove") : t("cart.decrease")}
              onPress={() => step(-1)}
              className="h-[44px] w-[44px] items-center justify-center active:opacity-50"
            >
              <Icon name={qty === 1 ? "trash" : "minus"} size={18} color={c.foreground} />
            </Pressable>
            <T w="b" align="center" className="min-w-[24px] text-[16px] leading-[24px]" style={{ fontVariant: ["tabular-nums"] }}>
              {qty}
            </T>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t("cart.increase")}
              onPress={() => step(1)}
              className="h-[44px] w-[44px] items-center justify-center active:opacity-50"
            >
              <Icon name="plus" size={18} color={c.foreground} />
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}
