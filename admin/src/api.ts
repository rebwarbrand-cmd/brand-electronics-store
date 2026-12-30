import { supabase } from "./supabase";
import type { Ad, Banner, Category, Order, OrderStatus, Product, Reel } from "./types";

function must<T>(p: PromiseLike<{ data: T | null; error: { message: string } | null }>): Promise<T> {
  return Promise.resolve(p).then(({ data, error }) => {
    if (error) throw new Error(error.message);
    return data as T;
  });
}

// --- Orders ---
export const listOrders = () => must(supabase.from("orders").select("*").order("created_at", { ascending: false }).limit(500)) as Promise<Order[]>;
export const setOrderStatus = (id: number, status: OrderStatus) => must(supabase.from("orders").update({ status }).eq("id", id).select());
export const deleteOrder = (id: number) => must(supabase.from("orders").delete().eq("id", id).select());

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
