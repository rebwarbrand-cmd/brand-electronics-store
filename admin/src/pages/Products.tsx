import { useEffect, useMemo, useState } from "react";

import { deleteRow, listCategories, listProducts, upsertRow } from "../api";
import { ImageField } from "../components/ImageField";
import { Modal } from "../components/Modal";
import type { Category, Product, Spec } from "../types";
import { fmtPrice } from "../types";
import { Icon } from "../icons";
import { Badge, Btn, ConfirmBtn, Empty, Field, Input, PageTitle, Select, Spinner, Textarea, Toast } from "../ui";

const empty = (cats: Category[]): Product => ({
  id: "",
  name: "",
  brand: "",
  category: cats[0]?.id ?? "",
  price: 0,
  old_price: null,
  image_url: null,
  summary: "",
  specs: [],
  sort: 99,
  stock: null,
});

export function Products() {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [cats, setCats] = useState<Category[]>([]);
  const [editing, setEditing] = useState<Product | null>(null);
  const [q, setQ] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const [err, setErr] = useState("");

  const load = () => {
    listProducts().then(setProducts).catch((e) => setErr(e.message));
    listCategories().then(setCats).catch(() => {});
  };
  useEffect(() => {
    load();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  const shown = useMemo(() => {
    const needle = q.trim();
    return (products ?? []).filter((p) => !needle || p.name.includes(needle) || p.brand.toLowerCase().includes(needle.toLowerCase()));
  }, [products, q]);

  if (err) return <p className="p-6 text-danger">{err}</p>;
  if (!products) return <Spinner />;

  const save = async (p: Product) => {
    try {
      await upsertRow("products", { ...p, price: Number(p.price), old_price: p.old_price ? Number(p.old_price) : null, sort: Number(p.sort) });
      setEditing(null);
      setToast("حُفظ المنتج");
      load();
    } catch (e) {
      setToast(e instanceof Error ? e.message : "فشل الحفظ");
    }
  };

  return (
    <>
      <PageTitle
        title="المنتجات"
        hint={`${products.length} منتج — السعر بالدينار العراقي`}
        action={
          <div className="flex gap-2">
            <Input placeholder="ابحث بالاسم أو الماركة…" value={q} onChange={(e) => setQ(e.target.value)} className="w-52" />
            <Btn icon="plus" onClick={() => setEditing(empty(cats))}>منتج جديد</Btn>
          </div>
        }
      />
      {!shown.length ? (
        <Empty text="لا نتائج" />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((p) => (
            <div key={p.id} className="card flex gap-3 p-4">
              <div className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-xl bg-white">
                {p.image_url ? <img src={p.image_url} alt="" className="h-full w-full object-contain" /> : <Icon name="box" size={26} className="text-dim" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-sm font-bold">{p.name}</p>
                <p className="mt-0.5 text-xs text-dim">
                  {p.brand} · {cats.find((c) => c.id === p.category)?.name ?? p.category}
                </p>
                <p className="mt-1 text-sm font-extrabold text-neon">
                  {fmtPrice(p.price)}
                  {p.old_price ? <span className="ms-2 text-xs font-normal text-dim line-through">{fmtPrice(p.old_price)}</span> : null}
                </p>
                <div className="mt-1.5">
                  <StockControl
                    product={p}
                    onError={() => setToast("فشل تحديث المخزون")}
                    onChanged={(stock) => setProducts((prev) => prev?.map((x) => (x.id === p.id ? { ...x, stock } : x)) ?? prev)}
                  />
                </div>
                <div className="mt-2 flex items-center gap-2">
                  {p.old_price ? <Badge tone="neon">عرض −{Math.round(((p.old_price - p.price) / p.old_price) * 100)}%</Badge> : null}
                  <button onClick={() => setEditing(p)} className="ms-auto inline-flex items-center gap-1 rounded-lg bg-elev px-3 py-1.5 text-xs font-bold hover:bg-line">
                    <Icon name="edit" size={12} /> تعديل
                  </button>
                  <ConfirmBtn
                    label="حذف"
                    onConfirm={() =>
                      deleteRow("products", p.id)
                        .then(() => {
                          setToast("حُذف");
                          load();
                        })
                        .catch(() => setToast("فشل الحذف"))
                    }
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {editing ? <ProductForm p={editing} cats={cats} onCancel={() => setEditing(null)} onSave={save} /> : null}
      <Toast msg={toast} />
    </>
  );
}

function ProductForm({ p, cats, onCancel, onSave }: { p: Product; cats: Category[]; onCancel: () => void; onSave: (p: Product) => void }) {
  const [f, setF] = useState<Product>({ ...p, specs: p.specs.map((s) => ({ ...s })) });
  const set = <K extends keyof Product>(k: K, v: Product[K]) => setF((x) => ({ ...x, [k]: v }));
  const setSpec = (i: number, k: keyof Spec, v: string) => setF((x) => ({ ...x, specs: x.specs.map((s, j) => (j === i ? { ...s, [k]: v } : s)) }));

  return (
    <Modal title={p.id ? "تعديل منتج" : "منتج جديد"} onClose={onCancel} wide>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="المعرّف (id) — إنجليزي بلا فراغات" hint={p.id ? "تغييره ينشئ منتجاً جديداً بدل التعديل" : "مثال: lg-tv-50"}>
          <Input dir="ltr" className="text-left" value={f.id} onChange={(e) => set("id", e.target.value.trim())} />
        </Field>
        <Field label="الاسم">
          <Input value={f.name} onChange={(e) => set("name", e.target.value)} />
        </Field>
        <Field label="الماركة">
          <Input dir="ltr" className="text-left" value={f.brand} onChange={(e) => set("brand", e.target.value)} placeholder="SAMSUNG" />
        </Field>
        <Field label="القسم">
          <Select value={f.category} onChange={(e) => set("category", e.target.value)}>
            {cats.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="السعر (د.ع)">
          <Input type="number" min={0} dir="ltr" className="text-left" value={f.price || ""} onChange={(e) => set("price", Number(e.target.value))} />
        </Field>
        <Field label="السعر قبل الخصم (اختياري — املأه ليظهر كعرض)">
          <Input type="number" min={0} dir="ltr" className="text-left" value={f.old_price ?? ""} onChange={(e) => set("old_price", e.target.value ? Number(e.target.value) : null)} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="وصف قصير">
            <Textarea value={f.summary} onChange={(e) => set("summary", e.target.value)} />
          </Field>
        </div>
        <Field label="الترتيب (الأصغر أولاً)">
          <Input type="number" dir="ltr" className="text-left" value={f.sort} onChange={(e) => set("sort", Number(e.target.value))} />
        </Field>
        <Field label="المخزون — عدد القطع (اتركه فارغاً بلا تتبع)" hint="ينقص تلقائياً مع كل طلب، وعند الصفر يظهر نفدت الكمية">
          <Input
            type="number"
            min={0}
            dir="ltr"
            className="text-left"
            value={f.stock ?? ""}
            onChange={(e) => set("stock", e.target.value === "" ? null : Math.max(0, Number(e.target.value)))}
          />
        </Field>
        <div className="sm:col-span-2">
          <ImageField label="صورة المنتج" value={f.image_url ?? ""} onChange={(u) => set("image_url", u || null)} />
        </div>
        <div className="sm:col-span-2">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-sm font-medium text-dim">المواصفات</span>
            <button type="button" onClick={() => set("specs", [...f.specs, { label: "", value: "" }])} className="text-xs font-bold text-neon hover:underline">
              أضف سطراً ＋
            </button>
          </div>
          <div className="space-y-2">
            {f.specs.map((s, i) => (
              <div key={i} className="flex gap-2">
                <Input placeholder="العنوان (الحجم)" value={s.label} onChange={(e) => setSpec(i, "label", e.target.value)} />
                <Input placeholder="القيمة (65 بوصة)" value={s.value} onChange={(e) => setSpec(i, "value", e.target.value)} />
                <button type="button" onClick={() => set("specs", f.specs.filter((_, j) => j !== i))} className="grid shrink-0 place-items-center rounded-lg bg-elev px-3 text-danger hover:bg-line"><Icon name="x" size={14} /></button>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <Btn kind="ghost" onClick={onCancel}>
          إلغاء
        </Btn>
        <Btn disabled={!f.id || !f.name || !f.brand || !f.price} onClick={() => onSave({ ...f, specs: f.specs.filter((s) => s.label && s.value) })}>
          حفظ
        </Btn>
      </div>
    </Modal>
  );
}

/** Inline inventory stepper — the stock the app sells against, live on the product card. */
function StockControl({ product: p, onChanged, onError }: { product: Product; onChanged: (stock: number | null) => void; onError: () => void }) {
  const [busy, setBusy] = useState(false);

  const write = (stock: number | null) => {
    if (busy) return;
    setBusy(true);
    upsertRow("products", { id: p.id, stock })
      .then(() => onChanged(stock))
      .catch(onError)
      .finally(() => setBusy(false));
  };

  if (p.stock == null) {
    return (
      <button onClick={() => write(10)} className="rounded-lg bg-elev px-2.5 py-1 text-[11px] font-bold text-dim hover:bg-line" title="المخزون غير مُتتبع — اضغط للبدء بعشر قطع">
        المخزون: غير مُتتبع · ابدأ التتبع
      </button>
    );
  }

  return (
    <div className="flex items-center gap-1.5">
      <span className="text-[11px] text-dim">المخزون:</span>
      <button onClick={() => write(Math.max(0, p.stock! - 1))} disabled={busy} className="grid h-6 w-6 place-items-center rounded-md bg-elev text-sm font-bold hover:bg-line disabled:opacity-40">
        −
      </button>
      <span className={`min-w-7 text-center text-sm font-extrabold ${p.stock === 0 ? "text-danger" : p.stock <= 5 ? "text-warn" : "text-ink"}`} dir="ltr">
        {p.stock}
      </span>
      <button onClick={() => write(p.stock! + 1)} disabled={busy} className="grid h-6 w-6 place-items-center rounded-md bg-elev text-sm font-bold hover:bg-line disabled:opacity-40">
        ＋
      </button>
      {p.stock === 0 ? <span className="rounded-full bg-danger/15 px-2 py-0.5 text-[10px] font-bold text-danger">نفدت الكمية</span> : null}
      {p.stock > 0 && p.stock <= 5 ? <span className="rounded-full bg-warn/15 px-2 py-0.5 text-[10px] font-bold text-warn">كمية قليلة</span> : null}
      <button onClick={() => write(null)} className="ms-1 text-[10px] text-dim hover:underline" title="إيقاف تتبع المخزون (يصبح متاحاً دائماً)">
        بلا تتبع
      </button>
    </div>
  );
}
