import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { listOrders, stats } from "../api";
import type { Order } from "../types";
import { fmtDate, fmtPrice, STATUS_AR } from "../types";
import { Badge, Card, PageTitle, Spinner } from "../ui";

type Stats = { orders: number; today: number; products: number; fresh: number; revenue: number };

export function Dashboard() {
  const [s, setS] = useState<Stats | null>(null);
  const [recent, setRecent] = useState<Order[]>([]);
  const [err, setErr] = useState("");

  useEffect(() => {
    stats().then(setS).catch((e) => setErr(e.message));
    listOrders().then((o) => setRecent(o.slice(0, 6))).catch(() => {});
  }, []);

  if (err) return <p className="p-6 text-danger">{err}</p>;
  if (!s) return <Spinner />;

  const cards = [
    { label: "طلبات اليوم", value: String(s.today), tone: "text-neon" },
    { label: "طلبات جديدة تنتظر", value: String(s.fresh), tone: "text-warn" },
    { label: "إجمالي الطلبات", value: String(s.orders), tone: "text-ink" },
    { label: "المبيعات (غير الملغاة)", value: fmtPrice(s.revenue), tone: "text-neon" },
    { label: "المنتجات المعروضة", value: String(s.products), tone: "text-ink" },
  ];

  return (
    <>
      <PageTitle title="الرئيسية" hint="نظرة سريعة على نشاط المتجر" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {cards.map((c) => (
          <Card key={c.label} className="text-center">
            <p className="text-xs text-dim">{c.label}</p>
            <p className={`mt-2 text-xl font-extrabold ${c.tone}`}>{c.value}</p>
          </Card>
        ))}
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
              <Badge tone={o.status === "new" ? "warn" : o.status === "cancelled" ? "danger" : "neon"}>{STATUS_AR[o.status]}</Badge>
            </div>
          </Link>
        ))}
        {!recent.length ? <p className="card p-6 text-center text-dim">لا طلبات بعد — ستظهر هنا فور وصولها.</p> : null}
      </div>
    </>
  );
}
