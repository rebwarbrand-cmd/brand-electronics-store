import { supabase } from "./supabase";
import type { Ad, Banner, Category, DeliveryInfo, Order, OrderStatus, Product, Reel } from "./types";

function must<T>(p: PromiseLike<{ data: T | null; error: { message: string } | null }>): Promise<T> {
  return Promise.resolve(p).then(({ data, error }) => {
    if (error) throw new Error(error.message);
    return data as T;
  });
}

// --- Orders ---
export const listOrders = () => must(supabase.from("orders").select("*").order("created_at", { ascending: false }).limit(500)) as Promise<Order[]>;
export const deleteOrder = (id: number) => must(supabase.from("orders").delete().eq("id", id).select());

// Every status change goes through the RPC: it appends the timeline entry atomically
// and the database trigger pushes the news to the buyer's phone in the same breath.
export async function adminUpdateOrder(
  id: number,
  patch: { status?: OrderStatus; note?: string; delivery?: DeliveryInfo; paymentStatus?: string },
): Promise<void> {
  await must(
    supabase.rpc("admin_update_order", {
      p_order: id,
      p_status: patch.status ?? null,
      p_note: patch.note ?? null,
      p_delivery: patch.delivery ?? null,
      p_payment_status: patch.paymentStatus ?? null,
    }),
  );
}

// --- Catalogue ---
export const listCategories = () => must(supabase.from("categories").select("*").order("sort")) as Promise<Category[]>;
export const listProducts = () => must(supabase.from("products").select("*").order("sort")) as Promise<Product[]>;
export const listBanners = () => must(supabase.from("banners").select("*").order("sort")) as Promise<Banner[]>;
export const listReels = () => must(supabase.from("reels").select("*").order("sort")) as Promise<Reel[]>;
export const listAds = () => must(supabase.from("ads").select("*").order("sort")) as Promise<Ad[]>;

type Table = "categories" | "products" | "banners" | "reels" | "ads";
export const upsertRow = (table: Table, row: Record<string, unknown>) => must(supabase.from(table).upsert(row).select().single());
export const deleteRow = (table: Table, id: string) => must(supabase.from(table).delete().eq("id", id).select());

// --- Stats ---
export async function stats() {
  const day = new Date();
  day.setHours(0, 0, 0, 0);
  const [orders, products, today] = await Promise.all([
    supabase.from("orders").select("amount,status"),
    supabase.from("products").select("id", { count: "exact", head: true }),
    supabase.from("orders").select("id", { count: "exact", head: true }).gte("created_at", day.toISOString()),
  ]);
  if (orders.error) throw new Error(orders.error.message);
  const rows = (orders.data ?? []) as { amount: number; status: OrderStatus }[];
  return {
    orders: rows.length,
    today: today.count ?? 0,
    products: products.count ?? 0,
    fresh: rows.filter((r) => r.status === "new").length,
    revenue: rows.filter((r) => r.status !== "cancelled").reduce((s, r) => s + r.amount, 0),
  };
}

// --- Storage ---
export async function uploadMedia(file: File): Promise<string> {
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
  const path = `uploads/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from("media").upload(path, file);
  if (error) throw new Error(error.message);
  return supabase.storage.from("media").getPublicUrl(path).data.publicUrl;
}

// --- Analytics (feature: sales dashboard) ---
export type Analytics = {
  totals: { orders: number; revenue: number; today: number; week: number };
  byStatus: Record<string, number>;
  daily: { day: string; orders: number; revenue: number }[];
  topProducts: { name: string; qty: number; revenue: number }[];
  lowStock: { id: string; name: string; stock: number }[];
};
export const adminAnalytics = () => must(supabase.rpc("admin_analytics")) as Promise<Analytics>;

// --- Order alerts: which devices hear about new orders instantly ---
export type PushDevice = { token: string; platform: string; lang: string | null; last_seen: string; order_alerts: boolean };
export const listPushDevices = () =>
  must(supabase.from("push_tokens").select("token,platform,lang,last_seen,order_alerts").order("last_seen", { ascending: false })) as Promise<PushDevice[]>;
export const toggleOrderAlerts = (token: string, enabled: boolean) => must(supabase.rpc("admin_toggle_order_alerts", { p_token: token, p_enabled: enabled }));

// --- Delivery companies: saved couriers for one-tap handoff ---
export type DeliveryCompany = { id: string; name: string; phone: string; note: string };
export const listDeliveryCompanies = () =>
  must(supabase.from("delivery_companies").select("*").order("created_at")) as Promise<DeliveryCompany[]>;
export const saveDeliveryCompany = (row: Partial<DeliveryCompany> & { name: string; phone: string }) =>
  must(supabase.from("delivery_companies").upsert(row).select().single());
export const deleteDeliveryCompany = (id: string) => must(supabase.from("delivery_companies").delete().eq("id", id).select());

// --- Abandoned carts + product demand (dashboard insights) ---
export type AbandonedCart = { user: string; items: { id: string; qty: number }[]; updated: string; notified: string | null };
export const adminAbandonedCarts = () => must(supabase.rpc("admin_abandoned_carts")) as Promise<AbandonedCart[]>;
export type ProductDemand = { product: string; kind: "restock" | "price"; count: number };
export const adminProductDemand = () => must(supabase.rpc("admin_product_demand")) as Promise<ProductDemand[]>;

// --- Broadcasts ---
// Sending rides pg_net inside Postgres (server/supabase/broadcast-rpc.sql): browsers cannot
// reach exp.host directly — Expo's push API answers preflight without CORS headers, so every
// manual broadcast died on the machine before this. The RPC also writes the history row itself.
export const broadcastPush = (title: string, body: string, route: string) =>
  must(supabase.rpc("admin_broadcast_push", { p_title: title, p_body: body, p_route: route })) as Promise<number>;
export const listBroadcasts = () =>
  must(supabase.from("push_broadcasts").select("*").order("created_at", { ascending: false }).limit(20)) as Promise<
    { id: number; title: string; body: string; route: string; sent: number; failed: number; created_at: string }[]
  >;

// --- Reel comments moderation ---
export type ReelComment = { id: number; reel_id: string; body: string; created_at: string };
export const listRecentComments = () =>
  must(supabase.from("reel_comments").select("id,reel_id,body,created_at").order("created_at", { ascending: false }).limit(100)) as Promise<ReelComment[]>;
export const deleteComment = (id: number) => must(supabase.from("reel_comments").delete().eq("id", id).select());
