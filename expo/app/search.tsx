import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { FlatList, KeyboardAvoidingView, Linking, Platform, Pressable, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/components/shop/Icon";
import { ProductGrid } from "@/components/shop/ProductGrid";
import { ScreenHeader } from "@/components/shop/ScreenHeader";
import { ScrollTopButton, useScrollTop } from "@/components/shop/ScrollTop";
import { T } from "@/components/shop/T";
import { EmptyNote } from "@/components/shop/ui";
import { store } from "@/lib/shop/brand";
import { useShopData } from "@/lib/shop/catalogue";
import type { Product } from "@/lib/shop/data";
import { dirNow, useI18n } from "@/lib/shop/i18n";
import { rtl } from "@/lib/shop/rtl";
import { useThemeColors } from "@/lib/theme";

export default function SearchScreen() {
  const params = useLocalSearchParams<{ q?: string }>();
  const [query, setQuery] = useState(params.q ?? "");
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const { searchProducts } = useShopData();
  const st = useScrollTop<FlatList<Product>>();
  const results = searchProducts(query);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <View className="flex-1 bg-background" style={rtl}>
        <ScreenHeader title={t("search.title")} />
        <ProductGrid
          listRef={st.ref}
          onScroll={st.onScroll}
          products={results}
          header={
            <View className="gap-item px-margin pb-inset pt-inset">
              <View className="min-h-[48px] flex-row items-center gap-stack rounded-control bg-card px-inset">
                <Icon name="magnifyingglass" size={20} color={c.mutedForeground} />
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  autoFocus={!params.q}
                  placeholder={t("common.searchPh")}
                  placeholderTextColor={c.mutedForeground}
                  returnKeyType="search"
                  autoCorrect={false}
                  accessibilityLabel={t("common.searchPh")}
                  className="min-h-[48px] flex-1 font-body text-[16px] text-foreground"
                  style={{ textAlign: dirNow() === "rtl" ? "right" : "left", writingDirection: dirNow() }}
                />
                {query ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t("search.clear")}
                    onPress={() => setQuery("")}
                    className="h-[44px] w-[44px] items-center justify-center active:opacity-50"
                  >
                    <Icon name="xmark.circle.fill" size={20} color={c.mutedForeground} />
                  </Pressable>
                ) : null}
              </View>
              <T className="text-[13px] leading-[20px] text-muted-foreground">
                {query.trim() ? t("search.results", { q: query.trim(), n: results.length }) : t("search.all")}
              </T>
            </View>
          }
          empty={
            <EmptyNote
              icon="magnifyingglass"
              title={t("search.emptyTitle")}
              detail={t("search.emptyDetail")}
              action={t("search.ask")}
              onAction={() => {
                Linking.openURL(`https://wa.me/${store.whatsapp}`).catch(() => {});
              }}
            />
          }
        />
        <ScrollTopButton show={st.show} onPress={st.top} bottom={insets.bottom + 20} />
      </View>
    </KeyboardAvoidingView>
  );
}
