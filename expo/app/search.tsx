import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Linking, Platform, Pressable, TextInput, View } from "react-native";

import { Icon } from "@/components/shop/Icon";
import { ProductGrid } from "@/components/shop/ProductGrid";
import { T } from "@/components/shop/T";
import { EmptyNote } from "@/components/shop/ui";
import { store } from "@/lib/shop/brand";
import { searchProducts } from "@/lib/shop/data";
import { rtl } from "@/lib/shop/rtl";
import { useThemeColors } from "@/lib/theme";

export default function SearchScreen() {
  const params = useLocalSearchParams<{ q?: string }>();
  const [query, setQuery] = useState(params.q ?? "");
  const c = useThemeColors();
  const results = searchProducts(query);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <View className="flex-1 bg-background" style={rtl}>
        <ProductGrid
          products={results}
          header={
            <View className="gap-item px-margin pb-inset pt-inset">
              <View className="min-h-[48px] flex-row items-center gap-stack rounded-control bg-card px-inset">
                <Icon name="magnifyingglass" size={20} color={c.mutedForeground} />
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  autoFocus={!params.q}
                  placeholder="ابحث عن منتج أو ماركة"
                  placeholderTextColor={c.mutedForeground}
                  returnKeyType="search"
                  autoCorrect={false}
                  accessibilityLabel="ابحث عن منتج أو ماركة"
                  className="min-h-[48px] flex-1 font-body text-[16px] text-foreground"
                  style={{ textAlign: "right", writingDirection: "rtl" }}
                />
                {query ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="مسح البحث"
                    onPress={() => setQuery("")}
                    className="h-[44px] w-[44px] items-center justify-center active:opacity-50"
                  >
                    <Icon name="xmark.circle.fill" size={20} color={c.mutedForeground} />
                  </Pressable>
                ) : null}
              </View>
              <T className="text-[13px] leading-[20px] text-muted-foreground">
                {query.trim() ? `النتائج عن «${query.trim()}»: ${results.length}` : "كل المنتجات"}
              </T>
            </View>
          }
          empty={
            <EmptyNote
              icon="magnifyingglass"
              title="لم نجد ما تبحث عنه"
              detail="جرّب اسم ماركة أو قسم، أو اسألنا مباشرة فقد يكون متوفراً في المعرض."
              action="اسألنا عبر واتساب"
              onAction={() => {
                Linking.openURL(`https://wa.me/${store.whatsapp}`).catch(() => {});
              }}
            />
          }
        />
      </View>
    </KeyboardAvoidingView>
  );
}
