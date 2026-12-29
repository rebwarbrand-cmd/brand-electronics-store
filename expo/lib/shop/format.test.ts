import { expect, test } from "bun:test";

import { cartCount, cartTotal, discountPercent, formatPrice, whatsappOrderUrl } from "./format";

test("prices are dinars grouped in thousands", () => {
  expect(formatPrice(599000)).toBe("599,000 د.ع");
  expect(formatPrice(1150000)).toBe("1,150,000 د.ع");
});

test("discount is the whole percent off the old price", () => {
  expect(discountPercent(690000, 1150000)).toBe(40);
  expect(discountPercent(500000)).toBe(0);
  expect(discountPercent(500000, 400000)).toBe(0);
});

test("cart total multiplies each price by its quantity", () => {
  const lines = [
    { name: "a", price: 585000, qty: 2 },
    { name: "b", price: 145000, qty: 1 },
  ];
  expect(cartTotal(lines)).toBe(1315000);
  expect(cartCount(lines)).toBe(3);
  const url = decodeURIComponent(whatsappOrderUrl("9647501740030", lines));
  expect(url.startsWith("https://wa.me/9647501740030?text=")).toBe(true);
  expect(url).toContain("المجموع: 1,315,000 د.ع");
});
