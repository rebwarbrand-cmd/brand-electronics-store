import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Linking, Platform, Pressable, ScrollView, Share, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/components/shop/Icon";
import { useAddToCart } from "@/components/shop/ProductCard";
import { ProductAi } from "@/components/shop/ProductAi";
import { ScrollTopButton, type ScrollViewRef, useScrollTop } from "@/components/shop/ScrollTop";
import { T } from "@/components/shop/T";
import { EmptyNote, PrimaryButton } from "@/components/shop/ui";
import { useToast, useToastClearance } from "@/components/ui/Toast";
import { ZoomTarget } from "@/components/ui/ZoomLink";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { store } from "@/lib/shop/brand";
import { useShopData } from "@/lib/shop/catalogue";
import { discountPercent, formatPrice, whatsappAskUrl } from "@/lib/shop/format";
import { useI18n } from "@/lib/shop/i18n";
import { setProductAlert } from "@/lib/shop/orders";
import { rtl } from "@/lib/shop/rtl";
import { useShop } from "@/lib/shop/store";
import { space, useThemeColors } from "@/lib/theme";

const SITE = "https://brand-electronic.pages.dev";
// The AI expert stays hidden when the backend is unconfigured (pure static catalogue).
const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";

// The phone's type check has no DOM types; the web branch uses these when they exist.
declare const navigator: { share?: (data: { title?: string; text?: string; url?: string }) => Promise<void>; clipboard?: { writeText(text: string): Promise<void> } };

const BAR = 52 + space.item * 2;

export default function ProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { findProduct, categoryName } = useShopData();
  const product = findProduct(id);
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const { isFavorite, toggleFavorite, qtyOf } = useShop();
  const addToCart = useAddToCart();
  const { t } = useI18n();
  const st = useScrollTop<ScrollViewRef>();
  const toast = useToast();
  const [alertSet, setAlertSet] = useState(false);
  useToastClearance(BAR);

  if (!product) {
    return (
      <View className="flex-1 bg-background" style={[rtl, { paddingTop: insets.top + space.pause }]}>
        <EmptyNote icon="magnifyingglass" title={t("product.notFoundTitle")} detail={t("product.notFoundDetail")} action={t("product.backHome")} onAction={() => router.replace("/")} />
      </View>
    );
  }

  const off = discountPercent(product.price, product.oldPrice);
  const favorite = isFavorite(product.id);
  const inCart = qtyOf(product.id);
  // null stock = untracked (always sellable); 0 = sold out; low numbers nudge urgency.
  const stock = product.stock ?? null;
  const soldOut = stock !== null && stock <= 0;
  const low = stock !== null && stock > 0 && stock <= 5;

  const shareProduct = () => {
    tick();
    const link = `${SITE}/product/${product.id}`;
    const message = `${t("share.message", { name: product.name, price: formatPrice(product.price) })}\n${link}`;
    if (Platform.OS === "web") {
      // The web Share API is patchy in desktop browsers; the clipboard is the reliable path there.
      const navShare = typeof navigator !== "undefined" && navigator.share ? navigator.share({ title: product.name, text: message, url: link }) : null;
      if (navShare) navShare.catch(() => {});
      else if (typeof navigator !== "undefined" && navigator.clipboard) {
        navigator.clipboard.writeText(link).then(() => toast.show({ message: t("share.copied"), symbol: "checkmark.circle" })).catch(() => {});
      }
      return;
    }
    Share.share({ message }).catch(() => {});
  };

  const notifyMe = () => {
    tick();
    setProductAlert(product.id, soldOut ? "restock" : "price", true);
    setAlertSet(true);
    toast.show({ message: t("stock.subscribed"), symbol: "bell" });
  };

  return (
    <View className="flex-1 bg-background" style={rtl}>
      <ScrollView
        ref={st.ref}
        onScroll={st.onScroll}
        scrollEventThrottle={100}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: space.group }}
      >
        <ZoomTarget style={{ paddingTop: insets.top }}>
          {/* Shot on white: the stage stays white in the dark too. */}
          <View className="bg-white dark:bg-white" style={{ aspectRatio: 1, maxHeight: 420, width: "100%" }}>
            <Image source={product.image} contentFit="contain" transition={200} style={{ flex: 1 }} accessibilityLabel={product.name} />
          </View>
        </ZoomTarget>

        <View className="gap-group px-margin pt-inset" style={readable}>
          <View className="gap-stack">
            <T w="b" className="text-[13px] leading-[20px] text-muted-foreground">
              {product.brand} · {categoryName(product.category)}
            </T>
            <T w="d" className="text-[22px] leading-[36px]">
              {product.name}
            </T>
            <View className="flex-row items-center gap-item">
              <T w="d" className="text-[28px] leading-[44px] text-primary dark:text-neon">
                {formatPrice(product.price)}
              </T>
              {off > 0 ? (
                <View className="rounded-full bg-neon px-item">
                  <T w="b" className="text-[13px] leading-[26px] text-neon-foreground">
                    {t("common.off", { n: off })}
                  </T>
                </View>
              ) : null}
            </View>
            {product.oldPrice ? (
              <T className="text-muted-foreground" style={{ textDecorationLine: "line-through" }}>
                {formatPrice(product.oldPrice)}
              </T>
            ) : null}
            {stock !== null ? (
              <View className="flex-row items-center gap-item">
                <Icon name={soldOut ? "xmark.circle" : "checkmark.circle"} size={16} color={soldOut ? c.destructive : low ? "#c2620a" : c.primary} />
                <T w="m" className="text-[13px] leading-[20px]" style={{ color: soldOut ? c.destructive : low ? "#c2620a" : c.primary }}>
                  {soldOut ? t("stock.out") : low ? t("stock.left", { n: stock }) : t("stock.available")}
                </T>
              </View>
            ) : null}
          </View>

          <View className="gap-item">
            <T className="text-[17px] leading-[28px]">{product.summary}</T>
            <View className="flex-row items-center gap-stack">
              <Icon name="shield" size={20} color={c.primary} />
              <T w="m" className="flex-1">
                {t("product.warrantyLine", { city: t("brand.city") })}
              </T>
            </View>
          </View>

          <View className="gap-item">
            <T w="d" className="text-[20px] leading-[32px]">
              {t("product.specs")}
            </T>
            <View className="rounded-card bg-card px-inset">
              {product.specs.map((spec, i) => (
                <View
                  key={spec.label}
                  className={
                    i === product.specs.length - 1
                      ? "min-h-[48px] flex-row items-center justify-between"
                      : "min-h-[48px] flex-row items-center justify-between border-b-hairline border-border"
                  }
                >
                  <T className="text-muted-foreground">{spec.label}</T>
                  <T w="m">{spec.value}</T>
                </View>
              ))}
            </View>
          </View>

          {/* The in-product AI expert: the shopper reads raw specs above, then this card
              explains what they mean in the shopper's language and answers questions. */}
          {SUPABASE_URL ? <ProductAi productId={product.id} /> : null}

          <Pressable
            accessibilityRole="link"
            onPress={() => {
              Linking.openURL(whatsappAskUrl(store.whatsapp, product.name)).catch(() => {});
            }}
            className="min-h-[52px] flex-row items-center justify-center gap-stack rounded-control bg-secondary px-inset active:opacity-70"
          >
            <Icon name="message" size={20} color={c.foreground} />
            <T w="b" className="text-[16px] leading-[24px]">
              {t("product.ask")}
            </T>
          </Pressable>

          {stock !== null && (soldOut || product.oldPrice) && !alertSet ? (
            <Pressable
              accessibilityRole="button"
              onPress={notifyMe}
              className="min-h-[52px] flex-row items-center justify-center gap-stack rounded-control border border-primary/40 px-inset active:opacity-70"
            >
              <Icon name="bell" size={20} color={c.primary} />
              <T w="b" className="text-[15px] leading-[24px] text-primary dark:text-neon">
                {soldOut ? t("stock.notifyMe") : t("stock.notifyPrice")}
              </T>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>
      <ScrollTopButton show={st.show} onPress={st.top} bottom={insets.bottom + BAR + 16} />

      <View className="border-t-hairline border-border bg-card px-margin pt-item" style={{ paddingBottom: insets.bottom + space.item }}>
        <View className="flex-row gap-item" style={readable}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: favorite }}
            accessibilityLabel={favorite ? t("common.favRemove") : t("common.favAdd")}
            onPress={() => {
              tick();
              toggleFavorite(product.id);
            }}
            className="h-[52px] w-[52px] items-center justify-center rounded-control bg-secondary active:opacity-70"
          >
            <Icon name={favorite ? "heart.fill" : "heart"} size={24} color={favorite ? c.destructive : c.foreground} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("share.product")}
            onPress={shareProduct}
            className="h-[52px] w-[52px] items-center justify-center rounded-control bg-secondary active:opacity-70"
          >
            <Icon name="square.and.arrow.up" size={22} color={c.foreground} />
          </Pressable>
          <PrimaryButton
            label={soldOut ? t("stock.out") : inCart ? t("product.addMore", { n: inCart }) : t("common.addToCart")}
            icon="cart"
            onPress={() => {
              if (!soldOut) addToCart(product);
            }}
            className={`flex-1 ${soldOut ? "opacity-40" : ""}`}
          />
        </View>
      </View>
    </View>
  );
}
