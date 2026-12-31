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
