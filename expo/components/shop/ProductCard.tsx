import { Image } from "expo-image";
import { router } from "expo-router";
import { Pressable, View } from "react-native";

import { useToast } from "@/components/ui/Toast";
import { ZoomLink } from "@/components/ui/ZoomLink";
import { tick } from "@/lib/haptics";
import type { Product } from "@/lib/shop/data";
import { discountPercent, formatPrice } from "@/lib/shop/format";
import { useI18n } from "@/lib/shop/i18n";
import { useShop } from "@/lib/shop/store";
import { innerRadius, radius, space, useThemeColors } from "@/lib/theme";

import { Icon } from "./Icon";
import { T } from "./T";
import { useDepth } from "./ui";

export function useAddToCart() {
  const { add } = useShop();
  const toast = useToast();
  const { t } = useI18n();
  return (product: Product) => {
    add(product.id);
    tick();
    toast.show({ message: t("common.addedToast"), symbol: "cart.fill", action: { label: t("common.viewCart"), onPress: () => router.push("/cart") } });
  };
}

export function ProductCard({ product, width }: { product: Product; width: number }) {
  const c = useThemeColors();
  const depth = useDepth();
  const { t } = useI18n();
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
                {t("common.off", { n: off })}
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
          accessibilityLabel={t("common.addAria", { name: product.name })}
          onPress={() => addToCart(product)}
          className="h-[44px] w-[44px] items-center justify-center rounded-full bg-primary active:opacity-70"
        >
          <Icon name="plus" size={22} color={c.primaryForeground} />
        </Pressable>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected: favorite }}
        accessibilityLabel={favorite ? t("common.favRemove") : t("common.favAdd")}
        onPress={() => {
          tick();
          toggleFavorite(product.id);
        }}
        className="absolute h-[44px] w-[44px] items-start justify-start active:opacity-60"
        style={{ top: 0, end: 0 }}
      >
        {/* The chip hugs the card's corner edge so it reads as part of the card, not a sticker floating on the photo. */}
        <View
          className="h-[32px] w-[32px] items-center justify-center rounded-full border border-border/70 bg-card"
          style={{
            marginTop: space.inline,
            marginEnd: space.inline,
            shadowColor: "#000",
            shadowOpacity: 0.18,
            shadowRadius: 6,
            shadowOffset: { width: 0, height: 2 },
            elevation: 3,
          }}
        >
          <Icon name={favorite ? "heart.fill" : "heart"} size={17} color={favorite ? c.destructive : c.mutedForeground} />
        </View>
      </Pressable>
    </View>
  );
}
