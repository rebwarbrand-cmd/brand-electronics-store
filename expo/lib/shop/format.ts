import { langNow, tr } from "./i18n";

/** Iraqi dinar, grouped in thousands the way price tags are written: 599,000 د.ع */
export function formatPrice(amount: number): string {
  const n = Math.round(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return langNow() === "en" ? `${tr("price.currency")} ${n}` : `${n} ${tr("price.currency")}`;
}

/** Whole-number discount between the old and the current price; 0 when there is no real discount. */
export function discountPercent(price: number, oldPrice?: number): number {
  if (!oldPrice || oldPrice <= price) return 0;
  return Math.round((1 - price / oldPrice) * 100);
}

export type OrderLine = { name: string; price: number; qty: number; id?: string };

export function cartTotal(lines: readonly Pick<OrderLine, "price" | "qty">[]): number {
  return lines.reduce((sum, line) => sum + line.price * line.qty, 0);
}

export function cartCount(lines: readonly Pick<OrderLine, "qty">[]): number {
  return lines.reduce((sum, line) => sum + line.qty, 0);
}

/** The cart as a ready-to-send WhatsApp message to the store, in the user's language. */
export function whatsappOrderUrl(phone: string, lines: readonly OrderLine[]): string {
  const rows = lines.map((l) => `• ${l.name} × ${l.qty} — ${formatPrice(l.price * l.qty)}`);
  const text = [tr("wa.orderHeader"), ...rows, tr("wa.total", { price: formatPrice(cartTotal(lines)) })].join("\n");
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

export function whatsappAskUrl(phone: string, productName: string): string {
  return `https://wa.me/${phone}?text=${encodeURIComponent(tr("wa.ask", { name: productName }))}`;
}
