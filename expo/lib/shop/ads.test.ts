import { expect, test } from "bun:test";

import { buildFeed, type Ad } from "./ads";
import type { Product } from "./types";

const demo: Product[] = Array.from({ length: 7 }, (_, i) => ({
  id: `p${i}`,
  cat: "tv",
  brand: "b",
  price: 100,
  imgs: [],
})) as Product[];

const demoAds: Ad[] = [
  { kind: "offer", id: "a1", img: 0 as never, ar: "", ckb: "", en: "", subAr: "", subCkb: "", subEn: "" } as Ad,
];

test("the feed holds the whole catalogue once, with an advert after every two rows", () => {
  const rows = buildFeed(2, demo, demoAds);
  const shown = rows.flatMap((r) => (r.kind === "products" ? r.items.map((p) => p.id) : []));
  expect(shown).toEqual(demo.map((p) => p.id));
  expect(rows.slice(0, 3).map((r) => r.kind)).toEqual(["products", "products", "ad"]);
});

test("no product repeats and keys stay unique", () => {
  const rows = buildFeed(2, demo, demoAds);
  const shown = rows.flatMap((r) => (r.kind === "products" ? r.items.map((p) => p.id) : []));
  expect(new Set(shown).size).toBe(shown.length);
  expect(new Set(rows.map((r) => r.key)).size).toBe(rows.length);
});
