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
  stock: number | null;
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

// The delivery pipeline in order; done/returned are end states outside the forward flow.
export const ORDER_STATUSES = ["new", "confirmed", "preparing", "shipped", "out_for_delivery", "delivered", "done", "cancelled", "returned"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

// The forward pipeline the buyer watches — terminal states render separately.
export const PIPELINE: OrderStatus[] = ["new", "confirmed", "preparing", "shipped", "out_for_delivery", "delivered"];

export type OrderEvent = { status: string; at: string; note: string };
export type DeliveryInfo = { company?: string; company_phone?: string; driver?: string; driver_phone?: string; ref?: string; note?: string };
export type PaymentInfo = { method: "cod" | "fib"; status: "unpaid" | "pending" | "paid" | "failed" };

export type Order = {
  id: number;
  customer: { name: string; phone: string; city: string; address: string; notes: string };
  items: { name: string; qty: number; unitPrice: number }[];
  amount: number;
  currency: string;
  status: OrderStatus;
  created_at: string;
  status_history: OrderEvent[];
  delivery: DeliveryInfo;
  payment: PaymentInfo;
  user_id: string | null;
};

export const STATUS_AR: Record<OrderStatus, string> = {
  new: "جديد",
  confirmed: "تم التأكيد",
  preparing: "قيد التجهيز",
  shipped: "مع شركة التوصيل",
  out_for_delivery: "في الطريق",
  delivered: "تم التسليم",
  done: "مكتمل",
  cancelled: "ملغي",
  returned: "مرجع",
};

export const PAYMENT_STATUS_AR: Record<PaymentInfo["status"], string> = {
  unpaid: "غير مدفوع",
  pending: "بانتظار الدفع",
  paid: "مدفوع",
  failed: "فشل الدفع",
};

export const PAYMENT_METHOD_AR: Record<PaymentInfo["method"], string> = {
  cod: "عند الاستلام",
  fib: "FIB",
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
