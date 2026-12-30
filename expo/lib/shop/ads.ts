import type { ImageProps } from "expo-image";

import { products, type Product } from "./data";

type Source = ImageProps["source"];

// Sample adverts for the design; replace with the real campaigns.
export type Ad =
  | { kind: "flash"; id: string; productId: string }
  | { kind: "spot"; id: string; productId: string; line: string }
  | { kind: "brand"; id: string; brand: string; line: string; image: Source }
  | { kind: "ticker"; id: string; words: readonly string[] }
  | { kind: "visit"; id: string; image: Source }
  // The showroom itself as a feed advert — injected by the home screen, not a campaign row.
  | { kind: "showroom"; id: string }
  // A strip of reel covers advertising the reels tab — injected by the home screen too.
  | { kind: "reels"; id: string };

export const ads: readonly Ad[] = [
  { kind: "flash", id: "flash-dishwasher", productId: "hitachi-dishwasher-14" },
  { kind: "brand", id: "brand-samsung", brand: "SAMSUNG", line: "شاشات QLED بألوان أغنى", image: require("../../assets/banners/banner-tv.jpg") },
  { kind: "spot", id: "spot-fridge", productId: "hitachi-sbs", line: "ثلاجة العائلة بسعر العرض" },
  { kind: "ticker", id: "ticker-brands", words: ["SAMSUNG", "LG", "Hisense", "HITACHI", "Beko", "Toshiba", "Xiaomi", "Mondo"] },
  { kind: "brand", id: "brand-lg", brand: "LG", line: "غسيل هادئ وصورة OLED", image: require("../../assets/categories/laundry.jpg") },
  { kind: "flash", id: "flash-cooker", productId: "mondo-cooker-90" },
  { kind: "spot", id: "spot-tv", productId: "samsung-qled-65", line: "السينما في بيتك" },
  { kind: "visit", id: "visit-store", image: require("../../assets/banners/storefront.jpg") },
];

export type FeedRow = { key: string; kind: "products"; items: Product[] } | { key: string; kind: "ad"; ad: Ad };

const ROWS_BETWEEN_ADS = 2;

/**
 * The home feed: the catalogue in rows of `columns`, an advert after every two rows, repeated for `cycles` rounds so
 * scrolling never runs out. Each round starts the catalogue from a different product.
 */
export function buildFeed(cycles: number, columns: number, catalogue: readonly Product[] = products, adverts: readonly Ad[] = ads): FeedRow[] {
  const rows: FeedRow[] = [];
  const size = Math.max(1, columns);
  let adIndex = 0;
  let sinceAd = 0;
  for (let cycle = 0; cycle < cycles; cycle++) {
    const shift = catalogue.length ? (cycle * 3) % catalogue.length : 0;
    const round = [...catalogue.slice(shift), ...catalogue.slice(0, shift)];
    for (let i = 0; i < round.length; i += size) {
      rows.push({ key: `${cycle}-p${i}`, kind: "products", items: round.slice(i, i + size) });
      sinceAd += 1;
      if (sinceAd === ROWS_BETWEEN_ADS && adverts.length) {
        const ad = adverts[adIndex % adverts.length]!;
        rows.push({ key: `${cycle}-a${adIndex}`, kind: "ad", ad });
        adIndex += 1;
        sinceAd = 0;
      }
    }
  }
  return rows;
}
