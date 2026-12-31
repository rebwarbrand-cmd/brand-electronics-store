import type { ImageProps } from "expo-image";

import type { Ad } from "./ads";
import { ads as staticAds } from "./ads";
import { banners as staticBanners, categories as staticCategories, products as staticProducts, reels as staticReels } from "./data";
import type { Banner, Category, Product, Reel } from "./data";
import type { buildDeliveryOrder } from "./order";

// Expo inlines EXPO_PUBLIC_* at bundle time; the app runs fully on its bundled data without them.
const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const backendConfigured = Boolean(url && key);

type InstagramClip = Pick<Reel, "id" | "title" | "url" | "videoUrl"> & { thumbnail?: string };

/** Instagram captions end in a cloud of hashtags — often nothing else. The app shows only the words. */
function cleanCaption(title: string): string {
  return title.replace(/#[^\s#]+/g, " ").replace(/\s{2,}/g, " ").trim();
}

export async function fetchInstagramReels(signal: AbortSignal): Promise<Reel[]> {
  const response = await fetch(`${url}/functions/v1/instagram-reels`, { headers: { apikey: key }, signal });
  if (!response.ok) throw new Error(`Instagram feed ${response.status}`);
  const clips: InstagramClip[] = await response.json();
  return clips.map(({ thumbnail, ...clip }) => ({
    ...clip,
    title: cleanCaption(clip.title),
    category: "",
    cover: thumbnail ? { uri: thumbnail } : require("../../assets/banners/storefront.jpg"),
  }));
}

async function rest<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${url}/rest/v1/${path}`, {
    ...init,
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", ...init?.headers },
  });
  if (!res.ok) throw new Error(`backend ${res.status}`);
  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
}

// --- Catalogue -------------------------------------------------------------

type Source = ImageProps["source"];

type ProductRow = Omit<Product, "image" | "oldPrice" | "specs" | "category"> & {
  old_price: number | null;
  image_url: string | null;
  specs: { label: string; value: string }[] | null;
  category: string;
};
type CategoryRow = { id: string; name: string; image_url: string | null };
type BannerRow = Omit<Banner, "image"> & { image_url: string | null };
type ReelRow = Omit<Reel, "cover" | "videoUrl"> & { video_url: string | null; cover_url: string | null };
type AdRow = {
  id: string;
  kind: Ad["kind"];
  product_id: string | null;
  brand: string | null;
  line: string | null;
  image_url: string | null;
  words: string[] | null;
};

export type CatalogueData = {
  products: Product[];
  categories: Category[];
  banners: Banner[];
  reels: Reel[];
  ads: Ad[];
};

/** A remote image when the row has one, else the bundled asset of the static row with the same id. */
function image(remoteUrl: string | null, id: string, pool: readonly { id: string; image?: Source }[]): Source {
  if (remoteUrl) return { uri: remoteUrl };
  const local = pool.find((p) => p.id === id)?.image;
  return local ?? { uri: "" };
}

function toProduct(row: ProductRow): Product {
  return {
    id: row.id,
    name: row.name,
    brand: row.brand,
    category: row.category,
    price: row.price,
    oldPrice: row.old_price ?? undefined,
    image: image(row.image_url, row.id, staticProducts),
    summary: row.summary,
    specs: row.specs ?? [],
    stock: row.stock ?? null,
  };
}

function toAd(row: AdRow): Ad {
  const staticAd = staticAds.find((a) => a.id === row.id);
  const image =
    row.image_url != null
      ? ({ uri: row.image_url } as Source)
      : staticAd && "image" in staticAd
        ? (staticAd as { image: Source }).image
        : ({ uri: "" } as Source);
  switch (row.kind) {
    case "flash":
      return { kind: "flash", id: row.id, productId: row.product_id ?? "" };
    case "spot":
      return { kind: "spot", id: row.id, productId: row.product_id ?? "", line: row.line ?? "" };
    case "brand":
      return { kind: "brand", id: row.id, brand: row.brand ?? "", line: row.line ?? "", image };
    case "ticker":
      return { kind: "ticker", id: row.id, words: row.words ?? [] };
    case "visit":
      return { kind: "visit", id: row.id, image };
    // An ad kind only the app knows (the injected showroom card) passes straight through.
    default:
      return { kind: "showroom", id: row.id };
  }
}

/** The whole catalogue in one round trip set; null when the backend is not configured. */
export async function fetchCatalogue(): Promise<CatalogueData | null> {
  if (!backendConfigured) return null;
  const sort = "?order=sort.asc&select=*";
  const [products, categories, banners, reels, adRows] = await Promise.all([
    rest<ProductRow[]>(`products${sort}`),
    rest<CategoryRow[]>(`categories${sort}`),
    rest<BannerRow[]>(`banners${sort}`),
    rest<ReelRow[]>(`reels${sort}`),
    rest<AdRow[]>(`ads${sort}`),
  ]);
  return {
    products: products.map(toProduct),
    categories: categories.map((r) => ({ id: r.id, name: r.name, image: image(r.image_url, r.id, staticCategories) })),
    banners: banners.map((r) => ({ ...r, image: image(r.image_url, r.id, staticBanners) })),
    reels: reels.map((r) => ({
      id: r.id,
      title: r.title,
      url: r.url,
      category: r.category,
      // Older catalogues were seeded with unrelated demo footage.
      videoUrl: r.video_url && !r.video_url.includes("test-videos.co.uk/") ? r.video_url : undefined,
      cover: image(r.cover_url, r.id, staticReels.map((s) => ({ id: s.id, image: s.cover }))),
    })),
    ads: adRows.map(toAd),
  };
}

// --- Orders ----------------------------------------------------------------

export type PlacedOrder = ReturnType<typeof buildDeliveryOrder>;

/**
 * Sends a confirmed order to the store. Signed with the visitor's token when there is one,
 * so the hardened RPC pins the order to their automatic account and "طلباتي" can show it.
 * Throws when the server rejects it — the checkout keeps the cart so nothing is lost.
 */
export async function submitOrder(order: PlacedOrder, paymentMethod: "cod" | "fib" = "cod"): Promise<boolean> {
  if (!backendConfigured) return false;
  const { authHeaders } = await import("./identity");
  const headers = await authHeaders();
  const res = await fetch(`${url}/rest/v1/rpc/place_order`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      p_customer: order.customer,
      p_items: order.items,
      p_amount: order.amountToCollect,
      p_currency: order.currency,
      p_client_ref: order.clientRef,
      p_payment: { method: paymentMethod },
    }),
  });
  if (!res.ok) {
    // Stock and validation rejections carry the reason — the checkout needs it to decide
    // between "keep the cart and show why" and the offline-tolerant local placement.
    const body = await res.text().catch(() => "");
    throw new Error(`order rejected: ${res.status} ${body}`);
  }
  return true;
}

// Order management lives in the standalone web dashboard (admin/), which uses
// Supabase Auth + admin RLS policies — the app itself only places orders.

// --- Push notifications ------------------------------------------------------

/** Registers (or refreshes) this phone's Expo push token so the store can broadcast offers. */
export async function registerPushToken(token: string, platform: string, lang: string): Promise<void> {
  if (!backendConfigured) return;
  // With the visitor token the row links to their account, so order-status pushes can find them.
  const { authHeaders } = await import("./identity");
  const headers = await authHeaders();
  await fetch(`${url}/rest/v1/rpc/register_push_token`, {
    method: "POST",
    headers,
    body: JSON.stringify({ p_token: token, p_platform: platform, p_lang: lang }),
  });
}
