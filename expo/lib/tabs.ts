import type { SFSymbol } from "expo-symbols";

export type TabName = "index" | "reels" | "offers" | "categories" | "store";

/** The raised button in the middle of the bar. */
export const CENTER_TAB: TabName = "offers";

// The bottom bar, in reading order (right to left); the middle one is the offers button.
export const TABS: readonly { name: TabName; title: string; icon: SFSymbol; selected: SFSymbol }[] = [
  { name: "index", title: "الرئيسية", icon: "house", selected: "house.fill" },
  { name: "reels", title: "ريلز", icon: "play.circle", selected: "play.circle.fill" },
  { name: "offers", title: "عروض", icon: "flame.fill", selected: "flame.fill" },
  { name: "categories", title: "الأقسام", icon: "square.grid.2x2", selected: "square.grid.2x2.fill" },
  { name: "store", title: "المعرض", icon: "storefront", selected: "storefront.fill" },
];
