import { useCallback, useEffect, useRef, useState } from "react";

import { userRpc } from "./identity";

// The buyer-facing order shape returned by my_orders() — everything the timeline needs.
export type OrderEvent = { status: string; at: string; note: string };
export type MyOrder = {
  id: number;
  items: { id: string; name: string; qty: number; unitPrice: number }[];
  amount: number;
  currency: string;
  status: string;
  history: OrderEvent[];
  delivery: { company?: string; driver?: string; driver_phone?: string; ref?: string };
  payment: { method: string; status: string };
  created: string;
};

// The delivery workflow in order; "done" maps onto delivered for legacy rows.
export const STATUS_STEPS = ["new", "confirmed", "preparing", "shipped", "out_for_delivery", "delivered"] as const;

export function statusStepIndex(status: string): number {
  if (status === "done") return STATUS_STEPS.indexOf("delivered");
  const i = STATUS_STEPS.indexOf(status as (typeof STATUS_STEPS)[number]);
  return i; // cancelled/returned → -1, rendered as an end state instead
}

export function isTerminal(status: string): boolean {
  return status === "cancelled" || status === "returned";
}

/** The signed-in visitor's orders, freshest first; undefined while loading, null on failure. */
export function useMyOrders(active: boolean): { orders: MyOrder[] | null | undefined; refresh: () => void } {
  const [orders, setOrders] = useState<MyOrder[] | null | undefined>(undefined);
  const version = useRef(0);
  const refresh = useCallback(() => {
    const request = ++version.current;
    void userRpc<MyOrder[]>("my_orders", {}).then((data) => {
      if (request !== version.current) return;
      setOrders(data);
    });
  }, []);
  useEffect(() => {
    if (active) refresh();
  }, [active, refresh]);
  return { orders, refresh };
}

/** Mirrors the on-device cart to the server so abandoned carts can be reminded. Debounced by the caller. */
export function syncCartToCloud(items: { id: string; qty: number }[]): void {
  void userRpc("sync_cart", { p_items: items });
}

/** Subscribe/unsubscribe this device to restock or price-drop alerts for a product. */
export function setProductAlert(product: string, kind: "restock" | "price", on: boolean): void {
  void userRpc(on ? "subscribe_product_alert" : "unsubscribe_product_alert", { p_product: product, p_kind: kind });
}
