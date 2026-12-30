import { useEffect, useState } from "react";

import { deleteOrder, listOrders, setOrderStatus } from "../api";
import type { Order, OrderStatus } from "../types";
import { fmtDate, fmtPrice, ORDER_STATUSES, STATUS_AR } from "../types";
import { Badge, Btn, ConfirmBtn, Empty, PageTitle, Select, Spinner, Toast } from "../ui";

export function Orders() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [filter, setFilter] = useState<OrderStatus | "all">("all");
  const [open, setOpen] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [err, setErr] = useState("");

  const load = () => listOrders().then(setOrders).catch((e) => setErr(e.message));
  useEffect(() => {
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  if (err) return <p className="p-6 text-danger">{err}</p>;
  if (!orders) return <Spinner />;

  const shown = filter === "all" ? orders : orders.filter((o) => o.status === filter);
  const tone = (s: OrderStatus): "warn" | "danger" | "neon" | "brand" => (s === "new" ? "warn" : s === "cancelled" ? "danger" : s === "done" ? "neon" : "brand");

  const change = async (o: Order, status: OrderStatus) => {
    setOrders((prev) => prev?.map((x) => (x.id === o.id ? { ...x, status } : x)) ?? prev);
    try {
      await setOrderStatus(o.id, status);
    } catch {
      setToast("فشل تحديث الحالة");
      load();
    }
  };

  return (
    <>
      <PageTitle
        title="الطلبات"
        hint={`${orders.length} طلب — تحديث تلقائي كل ٣٠ ثانية`}
        action={
          <Select value={filter} onChange={(e) => setFilter(e.target.value as OrderStatus | "all")} className="w-40">
            <option value="all">كل الحالات</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_AR[s]}
              </option>
            ))}
          </Select>
        }
      />

      {!shown.length ? (
        <Empty text="لا طلبات بهذه الحالة" />
      ) : (
        <div className="space-y-3">
          {shown.map((o) => (
            <div key={o.id} className="card overflow-hidden">
              <button onClick={() => setOpen(open === o.id ? null : o.id)} className="flex w-full items-center gap-4 px-5 py-4 text-start hover:bg-elev/40">
                <span className="text-dim">{open === o.id ? "▾" : "◂"}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-bold">
                    #{o.id} · {o.customer.name}
                    <span className="ms-2 font-normal text-dim" dir="ltr">
                      {o.customer.phone}
                    </span>
                  </p>
                  <p className="text-xs text-dim">
                    {o.customer.city} · {o.customer.address} · {fmtDate(o.created_at)}
                  </p>
                </div>
                <span className="shrink-0 font-extrabold text-neon">{fmtPrice(o.amount)}</span>
                <Badge tone={tone(o.status)}>{STATUS_AR[o.status]}</Badge>
              </button>

              {open === o.id ? (
                <div className="border-t border-line px-5 py-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <p className="mb-2 text-sm font-bold text-dim">الأصناف</p>
                      {o.items.map((i, ix) => (
                        <p key={ix} className="flex justify-between text-sm">
                          <span>
                            {i.name} × {i.qty}
                          </span>
                          <span className="text-dim">{fmtPrice(i.unitPrice * i.qty)}</span>
                        </p>
                      ))}
                      {o.customer.notes ? <p className="mt-3 rounded-lg bg-elev px-3 py-2 text-xs text-dim">ملاحظة الزبون: {o.customer.notes}</p> : null}
                    </div>
                    <div className="space-y-3">
                      <div>
                        <p className="mb-1.5 text-sm font-bold text-dim">تغيير الحالة</p>
                        <div className="flex gap-2">
                          {ORDER_STATUSES.map((s) => (
                            <Btn key={s} kind={o.status === s ? "primary" : "ghost"} className="h-9 flex-1 px-2 text-xs" onClick={() => change(o, s)}>
                              {STATUS_AR[s]}
                            </Btn>
                          ))}
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <a href={`tel:${o.customer.phone}`} className="text-sm font-bold text-neon hover:underline" dir="ltr">
                          اتصل {o.customer.phone}
                        </a>
                        <ConfirmBtn
                          label="حذف الطلب"
                          onConfirm={() => {
                            deleteOrder(o.id)
                              .then(() => {
                                setOrders((p) => p?.filter((x) => x.id !== o.id) ?? p);
                                setToast("حُذف الطلب");
                              })
                              .catch(() => setToast("فشل الحذف"));
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      )}
      <Toast msg={toast} />
    </>
  );
}
