import { Image } from "expo-image";
import { router } from "expo-router";
import { FlatList, Platform, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { Icon } from "@/components/shop/Icon";
import { T } from "@/components/shop/T";
import { EmptyNote, PrimaryButton, useDepth } from "@/components/shop/ui";
import { useToast } from "@/components/ui/Toast";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { formatPrice } from "@/lib/shop/format";
import { rtl } from "@/lib/shop/rtl";
import { useShop, type CartLine } from "@/lib/shop/store";
import { space, useThemeColors } from "@/lib/theme";

export default function CartScreen() {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const { lines, total, count } = useShop();
  const top = Platform.OS === "ios" ? 0 : insets.top;


  return (
    <View className="flex-1 bg-background" style={rtl}>
      <FlatList
        data={lines}
        keyExtractor={(l) => l.product.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ ...readable, paddingTop: top + space.inset, paddingBottom: clearance + space.group, paddingHorizontal: space.margin, gap: space.item }}
        ListHeaderComponent={
          <View className="flex-row items-baseline justify-between">
            <T w="d" className="text-[28px] leading-[44px]">
              السلة
            </T>
            {count > 0 ? <T className="text-muted-foreground">عدد القطع: {count}</T> : undefined}
          </View>
        }
        ListEmptyComponent={
          <EmptyNote
            icon="cart"
            title="سلتك فارغة"
            detail="أضف الأجهزة التي تعجبك وأرسل طلبك إلى المتجر مباشرة."
            action="تصفّح الأقسام"
            onAction={() => router.push("/categories")}
          />
        }
        renderItem={({ item }) => <CartRow line={item} />}
        ListFooterComponent={
          lines.length ? (
            <View className="gap-item pt-inset">
              <View className="flex-row items-baseline justify-between">
                <T w="m" className="text-[17px] leading-[26px]">
                  المجموع
                </T>
                <T w="d" className="text-[28px] leading-[44px] text-primary dark:text-neon">
                  {formatPrice(total)}
                </T>
              </View>
              <PrimaryButton label="متابعة إلى بيانات التوصيل" icon="shippingbox" onPress={() => router.push("/checkout")} />
              <T align="center" className="text-[13px] leading-[20px] text-muted-foreground">
                تُضاف أجور التوصيل عند تأكيد الطلب.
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
  const depth = useDepth();
  const toast = useToast();
  const { setQty, remove } = useShop();
  const { product, qty } = line;

  const drop = () => {
    remove(product.id);
    toast.show({ message: "أُزيل من السلة", action: { label: "تراجع", onPress: () => setQty(product.id, qty) } });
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
              accessibilityLabel={qty === 1 ? "إزالة من السلة" : "إنقاص الكمية"}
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
              accessibilityLabel="زيادة الكمية"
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
