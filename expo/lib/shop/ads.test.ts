import { expect, test } from "bun:test";

import { buildFeed } from "./ads";
import { products } from "./data";

test("every round of the feed holds the whole catalogue, with an advert after every two rows", () => {
  const rows = buildFeed(1, 2);
  const shown = rows.flatMap((r) => (r.kind === "products" ? r.items.map((p) => p.id) : []));
  expect(shown.sort()).toEqual(products.map((p) => p.id).sort());
  expect(rows.slice(0, 3).map((r) => r.kind)).toEqual(["products", "products", "ad"]);
});

test("more rounds make the feed longer with unique keys", () => {
  const one = buildFeed(1, 2);
  const three = buildFeed(3, 2);
  expect(three.length).toBeGreaterThan(one.length * 2);
  expect(new Set(three.map((r) => r.key)).size).toBe(three.length);
});
