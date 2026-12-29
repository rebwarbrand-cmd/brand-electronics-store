import { router, Stack, useLocalSearchParams } from "expo-router";
import { View } from "react-native";

import { ProductGrid } from "@/components/shop/ProductGrid";
import { EmptyNote } from "@/components/shop/ui";
import { categoryName, productsIn } from "@/lib/shop/data";
import { rtl } from "@/lib/shop/rtl";
import { space } from "@/lib/theme";

export default function CategoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const items = productsIn(id ?? "");
  return (
    <View className="flex-1 bg-background" style={rtl}>
      <Stack.Screen options={{ title: categoryName(id ?? "") }} />
      <ProductGrid
        products={items}
        top={space.inset}
        empty={
          <EmptyNote
            icon="square.grid.2x2"
            title="لا توجد منتجات هنا بعد"
            detail="تصفّح بقية الأقسام أو اسألنا عن ما تبحث عنه."
            action="كل الأقسام"
            onAction={() => router.replace("/categories")}
          />
        }
      />
    </View>
  );
}
