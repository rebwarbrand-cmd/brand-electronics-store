import { router } from "expo-router";
import { View } from "react-native";

import { ProductGrid } from "@/components/shop/ProductGrid";
import { EmptyNote } from "@/components/shop/ui";
import { findProduct, type Product } from "@/lib/shop/data";
import { rtl } from "@/lib/shop/rtl";
import { useShop } from "@/lib/shop/store";
import { space } from "@/lib/theme";

export default function FavoritesScreen() {
  const { favorites } = useShop();
  const items = favorites.map(findProduct).filter((p): p is Product => Boolean(p));
  return (
    <View className="flex-1 bg-background" style={rtl}>
      <ProductGrid
        products={items}
        top={space.inset}
        empty={
          <EmptyNote
            icon="heart"
            title="لا شيء في المفضلة بعد"
            detail="اضغط القلب على أي جهاز ليُحفظ هنا."
            action="تصفّح المنتجات"
            onAction={() => router.replace("/")}
          />
        }
      />
    </View>
  );
}
