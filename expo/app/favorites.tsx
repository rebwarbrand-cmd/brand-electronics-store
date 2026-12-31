import { router } from "expo-router";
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
import { useShop } from "@/lib/shop/store";
import { space } from "@/lib/theme";

export default function FavoritesScreen() {
  const { favorites } = useShop();
  const { findProduct } = useShopData();
  const items = favorites.map(findProduct).filter((p): p is Product => Boolean(p));
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const st = useScrollTop<FlatList<Product>>();
  return (
    <View className="flex-1 bg-background" style={rtl}>
      <ScreenHeader title={t("fav.title")} />
      <ProductGrid
        listRef={st.ref}
        onScroll={st.onScroll}
        products={items}
        top={space.inset}
        empty={
          <EmptyNote
            icon="heart"
            title={t("fav.emptyTitle")}
            detail={t("fav.emptyDetail")}
            action={t("common.browseProducts")}
            onAction={() => router.replace("/")}
          />
        }
      />
      <ScrollTopButton show={st.show} onPress={st.top} bottom={insets.bottom + 20} />
    </View>
  );
}
