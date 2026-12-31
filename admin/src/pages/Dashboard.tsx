import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { adminAnalytics, listOrders, type Analytics } from "../api";
import type { Order } from "../types";
import { fmtDate, fmtPrice, STATUS_AR, type OrderStatus } from "../types";
import { Badge, Card, PageTitle, Spinner } from "../ui";

export function Dashboard() {
  const [a, setA] = useState<Analytics | null>(null);
  const [recent, setRecent] = useState<Order[]>([]);
  const [err, setErr] = useState("");

  useEffect(() => {
    adminAnalytics().then(setA).catch((e) => setErr(e.message));
    listOrders().then((o) => setRecent(o.slice(0, 6))).catch(() => {});
    const t = setInterval(() => adminAnalytics().then(setA).catch(() => {}), 60000);
    return () => clearInterval(t);
  }, []);

  if (err) return <p className="p-6 text-danger">{err}</p>;
  if (!a) return <Spinner />;

  const cards = [
    { label: "طلبات اليوم", value: String(a.totals.today), tone: "text-neon" },
    { label: "طلبات آخر ٧ أيام", value: String(a.totals.week), tone: "text-ink" },
    { label: "إجمالي الطلبات", value: String(a.totals.orders), tone: "text-ink" },
    { label: "إيرادات المتجر", value: fmtPrice(a.totals.revenue), tone: "text-neon" },
  ];

  const maxDaily = Math.max(1, ...a.daily.map((d) => d.revenue));
  const maxQty = Math.max(1, ...a.topProducts.map((p) => p.qty));

  return (
    <>
      <PageTitle title="الرئيسية" hint="تحليلات المبيعات — تتحدث كل دقيقة" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map((c) => (
          <Card key={c.label} className="text-center">
            <p className="text-xs text-dim">{c.label}</p>
            <p className={`mt-2 text-xl font-extrabold ${c.tone}`}>{c.value}</p>
          </Card>
        ))}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {/* ── daily revenue, last 30 days ── */}
        <Card>
          <h2 className="mb-4 text-sm font-bold text-dim">المبيعات اليومية — آخر ٣٠ يوماً</h2>
          {a.daily.length ? (
            <div className="flex h-36 items-end gap-1" dir="ltr">
              {a.daily.map((d) => (
                <div key={d.day} className="group relative flex-1" title={`${d.day}: ${fmtPrice(d.revenue)} · ${d.orders} طلب`}>
                  <div className="mx-auto w-full max-w-5 rounded-t bg-brand/70 transition group-hover:bg-neon" style={{ height: `${Math.max(3, (d.revenue / maxDaily) * 130)}px` }} />
                  <div className="pointer-events-none absolute -top-9 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-ink px-2 py-1 text-[10px] font-bold text-white group-hover:block">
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
