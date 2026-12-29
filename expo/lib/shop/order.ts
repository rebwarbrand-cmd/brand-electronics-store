import { cartTotal, type OrderLine } from "./format";

export type Customer = { name: string; phone: string; city: string; address: string; notes: string };

export const emptyCustomer: Customer = { name: "", phone: "", city: "رانية", address: "", notes: "" };

/**
 * An Iraqi mobile number as people type it (spaces, dashes, +964, 00964, Arabic digits) stored as 07XXXXXXXXX;
 * null when it is not one.
 */
export function normalizePhone(input: string): string | null {
  const latin = input.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
  let digits = latin.replace(/\D/g, "");
  if (digits.startsWith("00964")) digits = digits.slice(5);
  else if (digits.startsWith("964")) digits = digits.slice(3);
  if (digits.length === 10 && digits.startsWith("7")) digits = `0${digits}`;
  return /^07\d{9}$/.test(digits) ? digits : null;
}

export type CustomerErrors = Partial<Record<"name" | "phone" | "city" | "address", string>>;

export function validateCustomer(c: Customer): CustomerErrors {
  const errors: CustomerErrors = {};
  if (c.name.trim().length < 3) errors.name = "اكتب الاسم الكامل";
  if (!normalizePhone(c.phone)) errors.phone = "اكتب رقم موبايل عراقي، مثل 0750 123 4567";
  if (!c.city.trim()) errors.city = "اكتب المدينة";
  if (c.address.trim().length < 5) errors.address = "اكتب الحي وأقرب نقطة دالة";
  return errors;
}

/** What the delivery company will receive once it is connected: the customer, the items and the amount to collect. */
export function buildDeliveryOrder(customer: Customer, lines: readonly OrderLine[]) {
  return {
    customer: {
      name: customer.name.trim(),
      phone: normalizePhone(customer.phone) ?? "",
      city: customer.city.trim(),
      address: customer.address.trim(),
      notes: customer.notes.trim(),
    },
    items: lines.map((l) => ({ name: l.name, qty: l.qty, unitPrice: l.price })),
    amountToCollect: cartTotal(lines),
    currency: "IQD",
  };
}
