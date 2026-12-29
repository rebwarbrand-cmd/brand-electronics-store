import { Image } from "expo-image";
import { router } from "expo-router";
import { Pressable, View } from "react-native";

import { useToast } from "@/components/ui/Toast";
import { ZoomLink } from "@/components/ui/ZoomLink";
import { tick } from "@/lib/haptics";
import type { Product } from "@/lib/shop/data";
import { discountPercent, formatPrice } from "@/lib/shop/format";
import { useShop } from "@/lib/shop/store";
import { innerRadius, radius, space, useThemeColors } from "@/lib/theme";

import { Icon } from "./Icon";
import { T } from "./T";
import { useDepth } from "./ui";

export function useAddToCart() {
  const { add } = useShop();
  const toast = useToast();
  return (product: Product) => {
    add(product.id);
    tick();
    toast.show({ message: "أُضيف إلى السلة", symbol: "cart.fill", action: { label: "عرض السلة", onPress: () => router.push("/cart") } });
  };
}

export function ProductCard({ product, width }: { product: Product; width: number }) {
  const c = useThemeColors();
  const depth = useDepth();
  const { isFavorite, toggleFavorite } = useShop();
  const addToCart = useAddToCart();
  const off = discountPercent(product.price, product.oldPrice);
  const favorite = isFavorite(product.id);
  const tile = innerRadius(radius.card, space.stack);

  return (
    <View style={[{ width }, depth]} className="rounded-card bg-card">
      <ZoomLink
        href={{ pathname: "/product/[id]", params: { id: product.id } }}
        accessibilityLabel={`${product.name}، ${formatPrice(product.price)}`}
      >
        {/* Product photos are shot on white, so their tile stays white in the dark too. */}
        <View className="m-stack overflow-hidden bg-white dark:bg-white" style={{ borderRadius: tile, aspectRatio: 1 }}>
          <Image source={product.image} contentFit="contain" transition={200} style={{ flex: 1 }} />
          {off > 0 ? (
            <View className="absolute rounded-full bg-neon px-stack" style={{ bottom: space.stack, start: space.stack }}>
              <T w="b" className="text-[13px] leading-[22px] text-neon-foreground">
                خصم {off}%
              </T>
            </View>
          ) : null}
        </View>
        <View className="gap-inline px-item">
          <T w="b" className="text-[13px] leading-[20px] text-muted-foreground">
            {product.brand}
          </T>
          <T w="m" numberOfLines={2} className="min-h-[44px] text-[15px] leading-[22px]">
            {product.name}
          </T>
        </View>
      </ZoomLink>

      <View className="flex-row items-end justify-between px-item pb-item pt-stack">
        <View className="flex-1">
          {product.oldPrice ? (
            <T className="text-[13px] leading-[18px] text-muted-foreground" style={{ textDecorationLine: "line-through" }}>
              {formatPrice(product.oldPrice)}
            </T>
          ) : null}
          <T w="b" numberOfLines={1} className="text-[14px] leading-[24px] text-primary dark:text-neon">
            {formatPrice(product.price)}
          </T>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`أضف ${product.name} إلى السلة`}
          onPress={() => addToCart(product)}
          className="h-[44px] w-[44px] items-center justify-center rounded-full bg-primary active:opacity-70"
        >
          <Icon name="plus" size={22} color={c.primaryForeground} />
        </Pressable>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected: favorite }}
        accessibilityLabel={favorite ? "إزالة من المفضلة" : "أضف إلى المفضلة"}
        onPress={() => {
          tick();
          toggleFavorite(product.id);
        }}
        className="absolute h-[44px] w-[44px] items-center justify-center active:opacity-60"
        style={{ top: space.stack, end: space.stack }}
      >
        <Icon name={favorite ? "heart.fill" : "heart"} size={22} color={favorite ? c.destructive : c.mutedForeground} />
      </Pressable>
    </View>
  );
}
