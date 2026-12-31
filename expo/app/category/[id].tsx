import { router, useLocalSearchParams } from "expo-router";
import { FlatList, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ProductGrid } from "@/components/shop/ProductGrid";
import { ScreenHeader } from "@/components/shop/ScreenHeader";
import { ScrollTopButton, useScrollTop } from "@/components/shop/ScrollTop";
import { EmptyNote } from "@/components/shop/ui";
import { useShopData } from "@/lib/shop/catalogue";
import type { Product } from "@/lib/shop/data";
import { useI18n } from "@/lib/shop/i18n";
import { rtl } from "@/lib/shop/rtl";
import { space } from "@/lib/theme";

export default function CategoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { productsIn, categoryName } = useShopData();
  const { t } = useI18n();
  const st = useScrollTop<FlatList<Product>>();
  const items = productsIn(id ?? "");
  return (
    <View className="flex-1 bg-background" style={rtl}>
      <ScreenHeader title={categoryName(id ?? "")} />
      <ProductGrid
        listRef={st.ref}
        onScroll={st.onScroll}
        products={items}
        top={space.inset}
        empty={
          <EmptyNote
            icon="square.grid.2x2"
            title={t("category.emptyTitle")}
            detail={t("category.emptyDetail")}
            action={t("common.allCategories")}
            onAction={() => router.replace("/categories")}
          />
        }
      />
      <ScrollTopButton show={st.show} onPress={st.top} bottom={insets.bottom + 20} />
    </View>
  );
}
