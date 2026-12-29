import type { AndroidSymbol, SFSymbol } from "expo-symbols";

export type TabName = "index" | "reels" | "categories" | "store";

// One list for both tab layouts, so Quick view cannot drift from the phones.
export const TABS: readonly {
  name: TabName;
  title: string;
  sf: { default: SFSymbol; selected: SFSymbol };
  md: AndroidSymbol;
}[] = [
  { name: "index", title: "الرئيسية", sf: { default: "house", selected: "house.fill" }, md: "home" },
  { name: "reels", title: "ريلز", sf: { default: "play.circle", selected: "play.circle.fill" }, md: "play_circle" },
  { name: "categories", title: "الأقسام", sf: { default: "square.grid.2x2", selected: "square.grid.2x2.fill" }, md: "grid_view" },
  { name: "store", title: "المعرض", sf: { default: "storefront", selected: "storefront.fill" }, md: "storefront" },
];
