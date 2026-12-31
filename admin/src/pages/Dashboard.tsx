import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { adminAbandonedCarts, adminAnalytics, adminProductDemand, listOrders, listProducts, type AbandonedCart, type Analytics, type ProductDemand } from "../api";
import type { Order } from "../types";
import { fmtDate, fmtPrice, STATUS_AR, type OrderStatus } from "../types";
import { Badge, Card, PageTitle, Spinner, StatCard } from "../ui";

export function Dashboard() {
  const [a, setA] = useState<Analytics | null>(null);
  const [recent, setRecent] = useState<Order[]>([]);
  const [carts, setCarts] = useState<AbandonedCart[]>([]);
  const [demand, setDemand] = useState<(ProductDemand & { name: string })[]>([]);
  const [err, setErr] = useState("");

  useEffect(() => {
    adminAnalytics().then(setA).catch((e) => setErr(e.message));
    listOrders().then((o) => setRecent(o.slice(0, 6))).catch(() => {});
    adminAbandonedCarts().then(setCarts).catch(() => {});
    Promise.all([adminProductDemand().catch(() => [] as ProductDemand[]), listProducts().catch(() => [])]).then(([d, prods]) => {
      const names = new Map(prods.map((p) => [p.id, p.name]));
      setDemand(d.map((x) => ({ ...x, name: names.get(x.product) ?? x.product })));
    });
    const t = setInterval(() => adminAnalytics().then(setA).catch(() => {}), 60000);
    return () => clearInterval(t);
  }, []);

  if (err) return <p className="p-6 text-danger">{err}</p>;
  if (!a) return <Spinner />;

  const maxDaily = Math.max(1, ...a.daily.map((d) => d.revenue));
  const maxQty = Math.max(1, ...a.topProducts.map((p) => p.qty));

  return (
    <>
      <PageTitle title="الرئيسية" hint="تحليلات المبيعات — تتحدث كل دقيقة" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <StatCard label="طلبات اليوم" value={String(a.totals.today)} icon="orders" tone="neon" />
        <StatCard label="طلبات آخر ٧ أيام" value={String(a.totals.week)} icon="trending" tone="brand" />
        <StatCard label="إجمالي الطلبات" value={String(a.totals.orders)} icon="box" tone="dim" />
        <StatCard label="إيرادات المتجر" value={fmtPrice(a.totals.revenue)} icon="money" tone="neon" />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {/* ── daily revenue, last 30 days ── */}
        <Card>
          <h2 className="mb-4 text-sm font-bold text-dim">المبيعات اليومية — آخر ٣٠ يوماً</h2>
          {a.daily.length ? (
            <div className="flex h-36 items-end gap-[3px]" dir="ltr">
              {a.daily.map((d) => (
                <div key={d.day} className="group relative flex-1" title={`${d.day}: ${fmtPrice(d.revenue)} · ${d.orders} طلب`}>
                  <div
                    className="mx-auto w-full max-w-5 rounded-t-md bg-gradient-to-t from-brand/50 to-brand transition-all duration-200 group-hover:from-neon/60 group-hover:to-neon"
                    style={{ height: `${Math.max(3, (d.revenue / maxDaily) * 130)}px` }}
                  />
                  <div className="pointer-events-none absolute -top-9 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-ink px-2 py-1 text-[10px] font-bold text-page shadow-lg group-hover:block">
                    {fmtPrice(d.revenue)} · {d.orders} طلب
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-dim">لا مبيعات بعد في هذه الفترة</p>
          )}
          {a.daily.length ? (
            <div className="mt-1 flex justify-between text-[10px] text-dim" dir="ltr">
              <span>{a.daily[0]?.day.slice(5)}</span>
              <span>{a.daily[a.daily.length - 1]?.day.slice(5)}</span>
            </div>
          ) : null}
        </Card>

        {/* ── top products ── */}
        <Card>
          <h2 className="mb-4 text-sm font-bold text-dim">الأكثر مبيعاً — آخر ٣٠ يوماً</h2>
          {a.topProducts.length ? (
            <div className="space-y-2.5">
              {a.topProducts.slice(0, 6).map((p) => (
                <div key={p.name}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="min-w-0 flex-1 truncate font-bold">{p.name}</span>
                    <span className="shrink-0 text-dim">
                      {p.qty} قطعة · {fmtPrice(p.revenue)}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-elev">
                    <div className="h-full rounded-full bg-neon/70" style={{ width: `${(p.qty / maxQty) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-dim">لا مبيعات بعد</p>
          )}
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        {/* ── status breakdown ── */}
        <Card>
          <h2 className="mb-4 text-sm font-bold text-dim">الطلبات حسب الحالة</h2>
          <div className="flex flex-wrap gap-2">
            {(Object.entries(a.byStatus) as [OrderStatus, number][]).map(([s, n]) => (
              <span key={s} className="rounded-xl bg-elev px-3 py-2 text-sm">
                <span className="font-bold">{STATUS_AR[s] ?? s}</span>
                <span className="ms-2 font-extrabold text-neon" dir="ltr">
                  {n}
                </span>
              </span>
            ))}
            {!Object.keys(a.byStatus).length ? <p className="text-sm text-dim">لا طلبات بعد</p> : null}
          </div>
        </Card>

        {/* ── low stock warning — the inventory early-warning system ── */}
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-bold text-dim">تنبيه المخزون المنخفض</h2>
            <Link to="/products" className="text-xs font-bold text-neon hover:underline">
              إدارة المنتجات ←
            </Link>
          </div>
          {a.lowStock.length ? (
            <div className="space-y-1.5">
              {a.lowStock.map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-lg bg-elev/60 px-3 py-2 text-sm">
                  <span className="min-w-0 flex-1 truncate font-bold">{p.name}</span>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-extrabold ${p.stock === 0 ? "bg-danger/15 text-danger" : "bg-warn/15 text-warn"}`}>
                    {p.stock === 0 ? "نفدت" : `بقي ${p.stock}`}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-4 text-center text-sm text-dim">المخزون بحالة جيدة — لا منتجات قاربت على النفاد</p>
          )}
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        {/* ── abandoned carts — money left on the table ── */}
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-bold text-dim">السلات المهجورة</h2>
            {carts.length ? <span className="rounded-full bg-warn/15 px-2.5 py-0.5 text-[11px] font-extrabold text-warn">{carts.length} سلة</span> : null}
          </div>
          {carts.length ? (
            <div className="space-y-1.5">
              {carts.slice(0, 6).map((cartItem, ix) => {
                const hours = Math.max(0, Math.round((Date.now() - new Date(cartItem.updated).getTime()) / 36e5));
                return (
                  <div key={ix} className="flex items-center justify-between rounded-lg bg-elev/60 px-3 py-2 text-sm">
                    <span className="font-bold">{cartItem.items.reduce((sum, item) => sum + item.qty, 0)} منتج في السلة</span>
                    <span className="shrink-0 text-[11px] text-dim">
                      قبل {hours} ساعة{cartItem.notified ? " · تم التذكير ✓" : " · يُذكَّر تلقائياً"}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="py-4 text-center text-sm text-dim">لا سلات مهجورة — كل من أضاف للسلة أكمل طلبه</p>
          )}
          <p className="mt-3 text-[11px] leading-relaxed text-dim">النظام يرسل تذكيراً تلقائياً كل ساعة لمن ترك سلته بعد ٣ ساعات — مرة واحدة لكل سلة</p>
        </Card>

        {/* ── product demand — what customers are waiting for ── */}
        <Card>
          <h2 className="mb-4 text-sm font-bold text-dim">الطلب المنتظر — زبائن ضغطوا زر التنبيه</h2>
          {demand.length ? (
            <div className="space-y-1.5">
              {demand.slice(0, 7).map((row) => (
                <div key={row.product + row.kind} className="flex items-center justify-between rounded-lg bg-elev/60 px-3 py-2 text-sm">
                  <span className="min-w-0 flex-1 truncate font-bold">{row.name}</span>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-extrabold ${row.kind === "restock" ? "bg-danger/15 text-danger" : "bg-brand/15 text-brand"}`}>
                    {row.count} {row.kind === "restock" ? "ينتظرون التوفر" : "ينتظرون نزول السعر"}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-4 text-center text-sm text-dim">لا طلبات تنبيه مسجلة بعد — ستظهر هنا عندما يضغط الزبائن زر الجرس في التطبيق</p>
          )}
        </Card>
      </div>

      <div className="mt-8 flex items-center justify-between">
        <h2 className="text-lg font-bold">أحدث الطلبات</h2>
        <Link to="/orders" className="text-sm font-bold text-neon hover:underline">
          كل الطلبات ←
        </Link>
      </div>
      <div className="mt-3 space-y-2">
        {recent.map((o) => (
          <Link to="/orders" key={o.id} className="card flex items-center justify-between px-4 py-3 hover:border-brand">
            <div className="min-w-0">
              <p className="font-bold">
                #{o.id} · {o.customer.name}
              </p>
              <p className="truncate text-xs text-dim">
                {o.customer.city} · {fmtDate(o.created_at)}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <span className="font-bold text-neon">{fmtPrice(o.amount)}</span>
              <Badge tone={o.status === "new" ? "warn" : o.status === "cancelled" || o.status === "returned" ? "danger" : "neon"}>{STATUS_AR[o.status] ?? o.status}</Badge>
            </div>
          </Link>
        ))}
        {!recent.length ? <p className="card p-6 text-center text-dim">لا طلبات بعد — ستظهر هنا فور وصولها.</p> : null}
      </div>
    </>
  );
}
