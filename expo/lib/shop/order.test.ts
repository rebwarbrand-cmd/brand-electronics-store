import { expect, test } from "bun:test";

import { buildDeliveryOrder, normalizePhone, validateCustomer } from "./order";

test("Iraqi mobile numbers are accepted the way people type them", () => {
  expect(normalizePhone("0750 174 0030")).toBe("07501740030");
  expect(normalizePhone("+964 750-174-0030")).toBe("07501740030");
  expect(normalizePhone("009647501740030")).toBe("07501740030");
  expect(normalizePhone("٠٧٥٠١٧٤٠٠٣٠")).toBe("07501740030");
  expect(normalizePhone("12345")).toBeNull();
});

test("delivery details need a name, a valid phone, a city and an address", () => {
  expect(Object.keys(validateCustomer({ name: "", phone: "1", city: "", address: "", notes: "" })).sort()).toEqual(["address", "city", "name", "phone"]);
  expect(validateCustomer({ name: "آرام أحمد", phone: "07501740030", city: "رانية", address: "حي نوروز قرب الجامع", notes: "" })).toEqual({});
});

test("the delivery order carries the customer and the amount to collect", () => {
  const order = buildDeliveryOrder(
    { name: " آرام أحمد ", phone: "+9647501740030", city: "رانية", address: "حي نوروز", notes: "" },
    [{ name: "غسالة", price: 585000, qty: 2 }],
  );
  expect(order.customer.phone).toBe("07501740030");
  expect(order.customer.name).toBe("آرام أحمد");
  expect(order.amountToCollect).toBe(1170000);
});
