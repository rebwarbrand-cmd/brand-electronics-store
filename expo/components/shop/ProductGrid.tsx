import type { ReactElement } from "react";
import { FlatList, Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { Product } from "@/lib/shop/data";
import { useColumns } from "@/lib/layout";
import { space } from "@/lib/theme";

import { ProductCard } from "./ProductCard";

/** The catalogue grid; it owns the screen's scrolling, so headers and empty states ride inside it. */
export function ProductGrid({
  products,
  header,
  empty,
  bottom = 0,
  top = 0,
  inTabs = false,
}: {
  products: readonly Product[];
  header?: ReactElement;
  empty?: ReactElement;
  /** Extra room under the last row, e.g. the tab bar's clearance. */
  bottom?: number;
  top?: number;
  /** A tab's root: the native tab bar already insets the bottom on a phone. */
  inTabs?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const { columns, width } = useColumns(150);
  const safeBottom = inTabs && Platform.OS !== "web" ? 0 : insets.bottom;
  return (
    <FlatList
      key={columns}
      data={products}
      numColumns={columns}
      keyExtractor={(p) => p.id}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      ListHeaderComponent={header}
      ListEmptyComponent={empty}
      columnWrapperStyle={columns > 1 ? { gap: space.item, paddingHorizontal: space.margin } : undefined}
      ItemSeparatorComponent={Gap}
      contentContainerStyle={{ paddingTop: top, paddingBottom: bottom + safeBottom + space.group }}
      renderItem={({ item }) => <ProductCard product={item} width={width} />}
    />
  );
}

function Gap() {
  return <View style={{ height: space.item }} />;
}
