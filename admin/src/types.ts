// Row shapes mirroring server/supabase/schema.sql.
export type Spec = { label: string; value: string };

export type Category = { id: string; name: string; image_url: string | null; sort: number };

export type Product = {
  id: string;
  name: string;
  brand: string;
  category: string;
  price: number;
  old_price: number | null;
  image_url: string | null;
  summary: string;
  specs: Spec[];
  sort: number;
};

export type Banner = {
  id: string;
  title: string;
  detail: string;
  cta: string;
  image_url: string | null;
  href: string;
  sort: number;
};

export type Reel = {
  id: string;
  title: string;
  url: string;
  video_url: string | null;
  cover_url: string | null;
  category: string;
  sort: number;
};

export type AdKind = "flash" | "spot" | "brand" | "ticker" | "visit";
export type Ad = {
  id: string;
  kind: AdKind;
  product_id: string | null;
  brand: string | null;
  line: string | null;
  image_url: string | null;
  words: string[] | null;
  sort: number;
};

export const ORDER_STATUSES = ["new", "confirmed", "done", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export type Order = {
  id: number;
  customer: { name: string; phone: string; city: string; address: string; notes: string };
  items: { name: string; qty: number; unitPrice: number }[];
  amount: number;
  currency: string;
  status: OrderStatus;
  created_at: string;
};

export const STATUS_AR: Record<OrderStatus, string> = {
  new: "جديد",
  confirmed: "مؤكد",
  done: "تم التوصيل",
  cancelled: "ملغي",
};

export const AD_KIND_AR: Record<AdKind, string> = {
  flash: "فلاش (صفقة منتج)",
  spot: "إعلان منتج بعبارة",
  brand: "إعلان ماركة",
  ticker: "شريط ماركات متحرك",
  visit: "دعوة لزيارة المعرض",
};

export const fmtPrice = (n: number) => `${n.toLocaleString("en-US")} د.ع`;
export const fmtDate = (iso: string) => new Date(iso).toLocaleString("ar-IQ-u-nu-latn", { dateStyle: "medium", timeStyle: "short" });
