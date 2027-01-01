import { useEffect, useState } from "react";

import { adminUpdateOrder, deleteOrder, listDeliveryCompanies, listOrders, saveDeliveryCompany, type DeliveryCompany } from "../api";
import type { DeliveryInfo, Order, OrderStatus } from "../types";
import { fmtDate, fmtPrice, ORDER_STATUSES, PAYMENT_METHOD_AR, PAYMENT_STATUS_AR, PIPELINE, STATUS_AR } from "../types";
import { Icon } from "../icons";
import { Badge, Btn, ConfirmBtn, Empty, Input, PageTitle, Select, Spinner, Toast } from "../ui";

const tone = (s: OrderStatus): "warn" | "danger" | "neon" | "brand" | "dim" =>
  s === "new" ? "warn" : s === "cancelled" || s === "returned" ? "danger" : s === "delivered" || s === "done" ? "neon" : "brand";

/** What the delivery company needs, in one copy-ready WhatsApp message. */
function handoffMessage(o: Order): string {
  const lines = [
    `طلب توصيل — برند إلكترونيك #${o.id}`,
    `الزبون: ${o.customer.name}`,
    `الهاتف: ${o.customer.phone}`,
    `العنوان: ${o.customer.city} — ${o.customer.address}`,
    `المبلغ المطلوب تحصيله: ${fmtPrice(o.amount)}`,
    `الأصناف: ${o.items.map((i) => `${i.name} ×${i.qty}`).join("، ")}`,
  ];
  if (o.customer.notes) lines.push(`ملاحظة: ${o.customer.notes}`);
  if (o.delivery.ref) lines.push(`مرجع: ${o.delivery.ref}`);
  return lines.join("\n");
}

/** Normalize an Iraqi phone to the international form wa.me wants. */
function waPhone(phone: string): string {
  const digits = phone.replace(/[^0-9]/g, "");
  if (digits.startsWith("964")) return digits;
  if (digits.startsWith("0")) return `964${digits.slice(1)}`;
  return `964${digits}`;
}

export function Orders() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [filter, setFilter] = useState<OrderStatus | "all">("all");
  const [open, setOpen] = useState<number | null>(null);
  const [companies, setCompanies] = useState<DeliveryCompany[]>([]);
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
  const fresh = orders.filter((o) => o.status === "new").length;

  const patch = async (o: Order, p: Parameters<typeof adminUpdateOrder>[1], optimistic?: Partial<Order>) => {
    setOrders((prev) => prev?.map((x) => (x.id === o.id ? { ...x, ...optimistic } : x)) ?? prev);
    try {
      await adminUpdateOrder(o.id, p);
      load();
    } catch {
      setToast("فشل تحديث الطلب");
      load();
    }
  };

  const advance = (o: Order) => {
    const ix = PIPELINE.indexOf(o.status);
    if (ix < 0 || ix >= PIPELINE.length - 1) return;
    patch(o, { status: PIPELINE[ix + 1] }, { status: PIPELINE[ix + 1] });
  };

  return (
    <>
      <PageTitle
        title="الطلبات"
        hint={`${orders.length} طلب${fresh ? ` · ${fresh} جديد بانتظارك` : ""} — تحديث تلقائي كل ٣٠ ثانية`}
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
            <OrderCard
              key={o.id}
              order={o}
              companies={companies}
              onSavedCompany={() => listDeliveryCompanies().then(setCompanies).catch(() => {})}
              open={open === o.id}
              onToggle={() => setOpen(open === o.id ? null : o.id)}
              onAdvance={() => advance(o)}
              onPatch={(p, optimistic) => patch(o, p, optimistic)}
              onDelete={() => {
                deleteOrder(o.id)
                  .then(() => {
                    setOrders((p) => p?.filter((x) => x.id !== o.id) ?? p);
                    setToast("حُذف الطلب");
                  })
                  .catch(() => setToast("فشل الحذف"));
              }}
              onNote={(msg) => setToast(msg)}
            />
          ))}
        </div>
      )}
      <Toast msg={toast} />
    </>
  );
}

function OrderCard({
  order: o,
  open,
  onToggle,
  onAdvance,
  onPatch,
  onDelete,
  onNote,
  companies,
  onSavedCompany,
}: {
  order: Order;
  open: boolean;
  onToggle: () => void;
  onAdvance: () => void;
  onPatch: (p: Parameters<typeof adminUpdateOrder>[1], optimistic?: Partial<Order>) => void;
  onDelete: () => void;
  onNote: (msg: string) => void;
  companies: DeliveryCompany[];
  onSavedCompany: () => void;
}) {
  const ix = PIPELINE.indexOf(o.status);
  const terminal = o.status === "cancelled" || o.status === "returned";
  const nextLabel = ix >= 0 && ix < PIPELINE.length - 1 ? STATUS_AR[PIPELINE[ix + 1]] : null;

  // Delivery form mirrors the row; saved back through the same atomic RPC.
  const [delivery, setDelivery] = useState<DeliveryInfo>(o.delivery ?? {});
  useEffect(() => {
    setDelivery(o.delivery ?? {});
  }, [o.delivery]);
  const setD = (k: keyof DeliveryInfo) => (e: React.ChangeEvent<HTMLInputElement>) => setDelivery((prev) => ({ ...prev, [k]: e.target.value }));

  const saveDelivery = () => {
    onPatch({ delivery }, { delivery });
    onNote("حُفظت بيانات التوصيل");
  };

  const handoff = () => {
    if (!delivery.company_phone) {
      onNote("أدخل هاتف شركة التوصيل أولاً");
      return;
    }
    window.open(`https://wa.me/${waPhone(delivery.company_phone)}?text=${encodeURIComponent(handoffMessage({ ...o, delivery }))}`, "_blank");
  };

  const paid = o.payment?.status === "paid";

  return (
    <div className="card overflow-hidden">
      <button onClick={onToggle} className="flex w-full items-center gap-4 px-5 py-4 text-start hover:bg-elev/40">
        <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg transition-all ${open ? "bg-brand-soft text-brand" : "bg-elev text-dim"}`}><Icon name="chevronDown" size={16} className={open ? "rotate-180 transition-transform" : "transition-transform"} /></span>
        <div className="min-w-0 flex-1">
          <p className="font-bold">
            #{o.id} · {o.customer.name}
            <span className="ms-2 font-normal text-dim" dir="ltr">
              {o.customer.phone}
            </span>
          </p>
          <p className="text-xs text-dim">
            {o.customer.city} · {o.customer.address} · {fmtDate(o.created_at)}
            {o.payment ? ` · ${PAYMENT_METHOD_AR[o.payment.method] ?? o.payment.method} — ${PAYMENT_STATUS_AR[o.payment.status] ?? o.payment.status}` : ""}
          </p>
        </div>
        <span className="shrink-0 font-extrabold text-neon">{fmtPrice(o.amount)}</span>
        <Badge tone={tone(o.status)}>{STATUS_AR[o.status] ?? o.status}</Badge>
      </button>

      {open ? (
        <div className="border-t border-line px-5 py-4">
          {/* ── visual pipeline: the buyer sees these same steps in the app ── */}
          {!terminal ? (
            <div className="mb-5 flex items-center gap-1 overflow-x-auto pb-1" dir="rtl">
              {PIPELINE.map((s, i) => (
                <div key={s} className="flex shrink-0 items-center gap-1">
                  <div
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                      i < ix ? "bg-neon/15 text-neon" : i === ix ? "bg-brand text-white" : "bg-elev text-dim"
                    }`}
                  >
                    {STATUS_AR[s]}
                  </div>
                  {i < PIPELINE.length - 1 ? <span className="text-dim">‹</span> : null}
                </div>
              ))}
            </div>
          ) : (
            <p className="mb-4 rounded-lg bg-danger/10 px-3 py-2 text-sm font-bold text-danger">
              {o.status === "cancelled" ? "هذا الطلب ملغي" : "هذا الطلب مُرجع"}
            </p>
          )}

          <div className="grid gap-5 lg:grid-cols-2">
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-sm font-bold text-dim"><Icon name="box" size={15} /> الأصناف</p>
              {o.items.map((i, ixx) => (
                <p key={ixx} className="flex justify-between text-sm">
                  <span>
                    {i.name} × {i.qty}
                  </span>
                  <span className="text-dim">{fmtPrice(i.unitPrice * i.qty)}</span>
                </p>
              ))}
              {o.customer.notes ? <p className="mt-3 rounded-lg bg-elev px-3 py-2 text-xs text-dim">ملاحظة الزبون: {o.customer.notes}</p> : null}

              {/* timeline history — same entries the buyer watches in the app */}
              {o.status_history?.length ? (
                <div className="mt-4">
                  <p className="mb-2 flex items-center gap-1.5 text-sm font-bold text-dim"><Icon name="clock" size={15} /> سجل التتبع</p>
                  <div className="space-y-1.5 border-s-2 border-line ps-3">
                    {[...o.status_history].reverse().map((h, hx) => (
                      <p key={hx} className="text-xs text-dim">
                        <span className="font-bold text-ink">{STATUS_AR[h.status as OrderStatus] ?? h.status}</span> — {fmtDate(h.at)}
                        {h.note ? ` · ${h.note}` : ""}
                      </p>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>

            <div className="space-y-4">
              {!terminal ? (
                <div>
                  <p className="mb-1.5 flex items-center gap-1.5 text-sm font-bold text-dim"><Icon name="trending" size={15} /> سير الطلب</p>
                  <div className="flex flex-wrap gap-2">
                    {nextLabel ? (
                      <Btn kind="neon" className="h-9 px-3 text-xs" onClick={onAdvance}>
                        نقل إلى: {nextLabel}
                      </Btn>
                    ) : null}
                    {o.status !== "done" && ix === PIPELINE.length - 1 ? (
                      <Btn kind="primary" className="h-9 px-3 text-xs" onClick={() => onPatch({ status: "done" }, { status: "done" })}>
                        إغلاق كمكتمل
                      </Btn>
                    ) : null}
                    {o.status !== "done" ? (
                      <>
                        <Btn kind="ghost" className="h-9 px-3 text-xs" onClick={() => onPatch({ status: "cancelled" }, { status: "cancelled" })}>
                          إلغاء
                        </Btn>
                        <Btn kind="ghost" className="h-9 px-3 text-xs" onClick={() => onPatch({ status: "returned" }, { status: "returned" })}>
                          إرجاع
                        </Btn>
                      </>
                    ) : null}
                  </div>
                  <p className="mt-1.5 text-[11px] text-dim">كل انتقال يصل الزبون إشعاراً فورياً ويظهر في تتبعه</p>
                </div>
              ) : null}

              {/* ── delivery company handoff ── */}
              <div className="rounded-xl bg-elev/60 p-3">
                <p className="mb-2 flex items-center gap-1.5 text-sm font-bold"><Icon name="truck" size={16} className="text-brand" /> شركة التوصيل</p>
                {companies.length ? (
                  <div className="mb-2 flex flex-wrap gap-1.5">
                    {companies.map((co) => (
                      <button
                        key={co.id}
                        onClick={() => setDelivery((prev) => ({ ...prev, company: co.name, company_phone: co.phone }))}
                        className={`rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors ${
                          delivery.company === co.name ? "bg-brand text-white" : "bg-card text-dim hover:text-ink border border-line"
                        }`}
                      >
                        {co.name}
                      </button>
                    ))}
                  </div>
                ) : null}
                <div className="grid grid-cols-2 gap-2">
                  <Input placeholder="اسم الشركة" value={delivery.company ?? ""} onChange={setD("company")} className="text-xs" />
                  <Input placeholder="هاتف الشركة (واتساب)" dir="ltr" value={delivery.company_phone ?? ""} onChange={setD("company_phone")} className="text-xs" />
                  <Input placeholder="اسم السائق" value={delivery.driver ?? ""} onChange={setD("driver")} className="text-xs" />
                  <Input placeholder="هاتف السائق" dir="ltr" value={delivery.driver_phone ?? ""} onChange={setD("driver_phone")} className="text-xs" />
                  <Input placeholder="رقم مرجع الشركة" dir="ltr" value={delivery.ref ?? ""} onChange={setD("ref")} className="col-span-2 text-xs" />
                </div>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  <Btn kind="primary" icon="check" className="h-9 px-3 text-xs" onClick={saveDelivery}>
                    حفظ البيانات
                  </Btn>
                  <Btn kind="neon" icon="whatsapp" className="h-9 px-3 text-xs" onClick={handoff}>
                    إرسال للشركة عبر واتساب
                  </Btn>
                  {delivery.company && delivery.company_phone && !companies.some((co) => co.name === delivery.company) ? (
                    <Btn
                      kind="ghost"
                      icon="plus"
                      className="h-9 px-3 text-xs"
                      onClick={() => {
                        saveDeliveryCompany({ name: delivery.company!, phone: delivery.company_phone! })
                          .then(() => {
                            onSavedCompany();
                            onNote("حُفظت الشركة — ستظهر كزر جاهز في كل الطلبات");
                          })
                          .catch(() => onNote("تعذر حفظ الشركة"));
                      }}
                    >
                      حفظ كشركة دائمة
                    </Btn>
                  ) : null}
                </div>
                <p className="mt-1.5 text-[11px] text-dim">زر واتساب يفتح محادثة مع الشركة وفيها كل تفاصيل التوصيل جاهزة — لا كتابة يدوية</p>
              </div>

              {/* ── payment ── */}
              <div className="flex items-center justify-between rounded-xl bg-elev/60 px-3 py-2.5">
                <p className="text-sm">
                  الدفع: <span className="font-bold">{o.payment ? PAYMENT_METHOD_AR[o.payment.method] : "عند الاستلام"}</span>
                  <span className={`ms-2 rounded-full px-2 py-0.5 text-[11px] font-bold ${paid ? "bg-neon/15 text-neon" : "bg-warn/15 text-warn"}`}>
                    {o.payment ? PAYMENT_STATUS_AR[o.payment.status] : "غير مدفوع"}
                  </span>
                </p>
                {!paid ? (
                  <Btn kind="ghost" className="h-8 px-2.5 text-xs" onClick={() => onPatch({ paymentStatus: "paid" }, { payment: { ...o.payment, status: "paid" } })}>
                    تأكيد التحصيل ✓
                  </Btn>
                ) : null}
              </div>

              <div className="flex items-center justify-between">
                <a href={`tel:${o.customer.phone}`} className="inline-flex items-center gap-1.5 text-sm font-bold text-neon hover:underline" dir="ltr">
                  <Icon name="phone" size={14} /> {o.customer.phone}
                </a>
                <ConfirmBtn label="حذف الطلب" onConfirm={onDelete} />
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
