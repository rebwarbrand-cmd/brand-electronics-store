import type { SFSymbol } from "expo-symbols";

export type TabName = "index" | "reels" | "offers" | "categories" | "store";

/** The raised button in the middle of the bar. */
export const CENTER_TAB: TabName = "offers";

// The bottom bar, in reading order (right to left); the middle one is the offers button.
// Titles are i18n keys — the bar translates them in the user's language.
export const TABS: readonly { name: TabName; titleKey: string; icon: SFSymbol; selected: SFSymbol }[] = [
  { name: "index", titleKey: "tab.home", icon: "house", selected: "house.fill" },
  { name: "reels", titleKey: "tab.reels", icon: "play.circle", selected: "play.circle.fill" },
  { name: "offers", titleKey: "tab.offers", icon: "flame.fill", selected: "flame.fill" },
  { name: "categories", titleKey: "tab.categories", icon: "square.grid.2x2", selected: "square.grid.2x2.fill" },
  { name: "store", titleKey: "tab.store", icon: "person.circle", selected: "person.circle.fill" },
];
