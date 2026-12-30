import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { Linking, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/components/shop/Icon";
import { useAddToCart } from "@/components/shop/ProductCard";
import { ScrollTopButton, type ScrollViewRef, useScrollTop } from "@/components/shop/ScrollTop";
import { T } from "@/components/shop/T";
import { EmptyNote, PrimaryButton } from "@/components/shop/ui";
import { useToastClearance } from "@/components/ui/Toast";
import { ZoomTarget } from "@/components/ui/ZoomLink";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { store } from "@/lib/shop/brand";
import { useShopData } from "@/lib/shop/catalogue";
import { discountPercent, formatPrice, whatsappAskUrl } from "@/lib/shop/format";
import { useI18n } from "@/lib/shop/i18n";
import { rtl } from "@/lib/shop/rtl";
import { useShop } from "@/lib/shop/store";
import { space, useThemeColors } from "@/lib/theme";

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
          <PrimaryButton
            label={inCart ? t("product.addMore", { n: inCart }) : t("common.addToCart")}
            icon="cart"
            onPress={() => addToCart(product)}
            className="flex-1"
          />
        </View>
      </View>
    </View>
  );
}
