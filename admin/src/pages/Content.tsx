import { useEffect, useState } from "react";

import { deleteComment, deleteRow, listAds, listBanners, listCategories, listProducts, listReels, listRecentComments, upsertRow, type ReelComment } from "../api";
import { ImageField } from "../components/ImageField";
import { Modal } from "../components/Modal";
import type { Ad, AdKind, Banner, Category, Product, Reel } from "../types";
import { AD_KIND_AR } from "../types";
import { Badge, Btn, ConfirmBtn, Empty, Field, Input, PageTitle, Select, Spinner, Toast } from "../ui";

type Tab = "banners" | "reels" | "ads" | "comments";

export function Content() {
  const [tab, setTab] = useState<Tab>("banners");
  const [banners, setBanners] = useState<Banner[] | null>(null);
  const [reels, setReels] = useState<Reel[] | null>(null);
  const [ads, setAds] = useState<Ad[] | null>(null);
  const [cats, setCats] = useState<Category[]>([]);
  const [comments, setComments] = useState<ReelComment[] | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [editing, setEditing] = useState<{ kind: Exclude<Tab, "comments">; row: Banner | Reel | Ad } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [err, setErr] = useState("");

  const load = () => {
    listBanners().then(setBanners).catch((e) => setErr(e.message));
    listReels().then(setReels).catch((e) => setErr(e.message));
    listAds().then(setAds).catch((e) => setErr(e.message));
    listCategories().then(setCats).catch(() => {});
    listProducts().then(setProducts).catch(() => {});
    listRecentComments().then(setComments).catch(() => setComments([]));
  };
  useEffect(() => {
    load();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  if (err) return <p className="p-6 text-danger">{err}</p>;

  const addNew = () => {
    if (tab === "banners") setEditing({ kind: "banners", row: { id: "", title: "", detail: "", cta: "", image_url: null, href: "/", sort: (banners?.length ?? 0) } });
    if (tab === "reels") setEditing({ kind: "reels", row: { id: "", title: "", url: "", video_url: null, cover_url: null, category: cats[0]?.id ?? "", sort: (reels?.length ?? 0) } });
    if (tab === "ads") setEditing({ kind: "ads", row: { id: "", kind: "flash", product_id: null, brand: null, line: null, image_url: null, words: null, sort: (ads?.length ?? 0) } });
  };

  const save = async () => {
    if (!editing) return;
    try {
      await upsertRow(editing.kind, { ...editing.row, sort: Number(editing.row.sort) });
      setEditing(null);
      setToast("حُفظ");
      load();
    } catch (e) {
      setToast(e instanceof Error ? e.message : "فشل الحفظ");
    }
  };

  const TABS: { id: Tab; label: string }[] = [
    { id: "banners", label: "بانرات الرئيسية" },
    { id: "reels", label: "الريلز" },
    { id: "ads", label: "الإعلانات" },
  ];

  return (
    <>
      <PageTitle title="المحتوى والإعلانات" hint="ما يراه الزبائن: بانرات، ريلز، وإعلانات الصفحة الرئيسية" action={<Btn icon="plus" onClick={addNew}>إضافة</Btn>} />

      <div className="mb-5 inline-flex gap-1 rounded-2xl bg-elev p-1">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} className={`h-9 rounded-xl px-4 text-sm font-bold transition-all ${tab === t.id ? "bg-card text-ink shadow-sm" : "text-dim hover:text-ink"}`}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === "banners" ? (
        !banners ? (
          <Spinner />
        ) : !banners.length ? (
          <Empty text="لا بانرات" />
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {banners.map((b) => (
              <div key={b.id} className="card flex gap-3 p-4">
                <div className="h-16 w-24 shrink-0 overflow-hidden rounded-xl bg-elev">{b.image_url ? <img src={b.image_url} alt="" className="h-full w-full object-cover" /> : null}</div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{b.title}</p>
                  <p className="truncate text-xs text-dim">
                    {b.detail} · زر «{b.cta}» → <span dir="ltr">{b.href}</span>
                  </p>
                </div>
                <button onClick={() => setEditing({ kind: "banners", row: b })} className="h-8 self-center rounded-lg bg-elev px-3 text-xs font-bold hover:bg-line">
                  تعديل
                </button>
                <ConfirmBtn label="حذف" className="self-center" onConfirm={() => deleteRow("banners", b.id).then(load)} />
              </div>
            ))}
          </div>
        )
      ) : null}

      {tab === "reels" ? (
        !reels ? (
          <Spinner />
        ) : !reels.length ? (
          <Empty text="لا ريلز" />
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {reels.map((r) => (
              <div key={r.id} className="card flex gap-3 p-4">
                <div className="h-16 w-12 shrink-0 overflow-hidden rounded-xl bg-elev">{r.cover_url ? <img src={r.cover_url} alt="" className="h-full w-full object-cover" /> : null}</div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{r.title}</p>
                  <p className="truncate text-xs text-dim">{cats.find((c) => c.id === r.category)?.name ?? r.category}</p>
                  <div className="mt-1 flex gap-1">
                    {r.video_url ? <Badge tone="neon">فيديو داخل التطبيق</Badge> : <Badge>غلاف إنستغرام فقط</Badge>}
                  </div>
                </div>
                <button onClick={() => setEditing({ kind: "reels", row: r })} className="h-8 self-center rounded-lg bg-elev px-3 text-xs font-bold hover:bg-line">
                  تعديل
                </button>
                <ConfirmBtn label="حذف" className="self-center" onConfirm={() => deleteRow("reels", r.id).then(load)} />
              </div>
            ))}
          </div>
        )
      ) : null}

      {tab === "ads" ? (
        !ads ? (
          <Spinner />
        ) : !ads.length ? (
          <Empty text="لا إعلانات" />
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {ads.map((a) => (
              <div key={a.id} className="card flex items-center gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <p className="font-bold">{AD_KIND_AR[a.kind]}</p>
                  <p className="truncate text-xs text-dim" dir="ltr">
                    {a.id}
                  </p>
                  <p className="mt-1 truncate text-xs text-dim">
                    {a.kind === "ticker" ? (a.words ?? []).join("، ") : a.product_id ? `منتج: ${a.product_id}` : a.brand ? `ماركة: ${a.brand}` : "—"}
                    {a.line ? ` · «${a.line}»` : ""}
                  </p>
                </div>
                <button onClick={() => setEditing({ kind: "ads", row: a })} className="h-8 rounded-lg bg-elev px-3 text-xs font-bold hover:bg-line">
                  تعديل
                </button>
                <ConfirmBtn label="حذف" onConfirm={() => deleteRow("ads", a.id).then(load)} />
              </div>
            ))}
          </div>
        )
      ) : null}

      {tab === "comments" ? (
        !comments ? (
          <Spinner />
        ) : !comments.length ? (
          <Empty text="لا تعليقات بعد — تظهر تعليقات الزبائن على الريلز هنا" />
        ) : (
          <div className="space-y-2">
            <p className="mb-3 text-sm text-dim">أحدث ١٠٠ تعليق على الريلز — احذف ما يسيء أو يزعج</p>
            {comments.map((row) => (
              <div key={row.id} className="card flex items-center gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold leading-relaxed">{row.body}</p>
                  <p className="mt-1 text-[11px] text-dim">
                    ريل «{reels?.find((reel) => reel.id === row.reel_id)?.title ?? row.reel_id}» · {new Date(row.created_at).toLocaleDateString("ar-IQ")}{" "}
                    {new Date(row.created_at).toLocaleTimeString("ar-IQ", { hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
                <ConfirmBtn label="حذف" onConfirm={() => deleteComment(row.id).then(load)} />
              </div>
            ))}
          </div>
        )
      ) : null}

      {editing ? (
        <Modal title="تحرير المحتوى" onClose={() => setEditing(null)} wide>
          {editing.kind === "banners" ? <BannerForm b={editing.row as Banner} onChange={(row) => setEditing({ kind: "banners", row })} /> : null}
          {editing.kind === "reels" ? <ReelForm r={editing.row as Reel} cats={cats} onChange={(row) => setEditing({ kind: "reels", row })} /> : null}
          {editing.kind === "ads" ? <AdForm a={editing.row as Ad} products={products} onChange={(row) => setEditing({ kind: "ads", row })} /> : null}
          <div className="mt-6 flex justify-end gap-2">
            <Btn kind="ghost" onClick={() => setEditing(null)}>
              إلغاء
            </Btn>
            <Btn disabled={!editing.row.id} onClick={save}>
              حفظ
            </Btn>
          </div>
        </Modal>
      ) : null}
      <Toast msg={toast} />
    </>
  );
}

function BannerForm({ b, onChange }: { b: Banner; onChange: (b: Banner) => void }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="المعرّف (id)">
        <Input dir="ltr" className="text-left" value={b.id} onChange={(e) => onChange({ ...b, id: e.target.value.trim() })} />
      </Field>
      <Field label="الترتيب">
        <Input type="number" dir="ltr" className="text-left" value={b.sort} onChange={(e) => onChange({ ...b, sort: Number(e.target.value) })} />
      </Field>
      <Field label="العنوان">
        <Input value={b.title} onChange={(e) => onChange({ ...b, title: e.target.value })} />
      </Field>
      <Field label="السطر الثاني">
        <Input value={b.detail} onChange={(e) => onChange({ ...b, detail: e.target.value })} />
      </Field>
      <Field label="نص الزر">
        <Input value={b.cta} onChange={(e) => onChange({ ...b, cta: e.target.value })} />
      </Field>
      <Field label="وجهة الزر (مسار داخل التطبيق)">
        <Input dir="ltr" className="text-left" value={b.href} onChange={(e) => onChange({ ...b, href: e.target.value })} placeholder="/offers أو /category/tv أو /store" />
      </Field>
      <div className="sm:col-span-2">
        <ImageField label="صورة البانر" value={b.image_url ?? ""} onChange={(u) => onChange({ ...b, image_url: u || null })} />
      </div>
    </div>
  );
}

function ReelForm({ r, cats, onChange }: { r: Reel; cats: Category[]; onChange: (r: Reel) => void }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="المعرّف (id)">
        <Input dir="ltr" className="text-left" value={r.id} onChange={(e) => onChange({ ...r, id: e.target.value.trim() })} />
      </Field>
      <Field label="الترتيب">
        <Input type="number" dir="ltr" className="text-left" value={r.sort} onChange={(e) => onChange({ ...r, sort: Number(e.target.value) })} />
      </Field>
      <Field label="العنوان">
        <Input value={r.title} onChange={(e) => onChange({ ...r, title: e.target.value })} />
      </Field>
      <Field label="القسم المرتبط">
        <Select value={r.category} onChange={(e) => onChange({ ...r, category: e.target.value })}>
          {cats.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      </Field>
      <div className="sm:col-span-2">
        <Field label="رابط ريل إنستغرام" hint="يفتح خارجياً، ويظهر كخيار «إنستغرام» في المشغّل">
          <Input dir="ltr" className="text-left" value={r.url} onChange={(e) => onChange({ ...r, url: e.target.value })} />
        </Field>
      </div>
      <div className="sm:col-span-2">
        <Field label="رابط الفيديو (mp4) — يُشغّل داخل التطبيق" hint="ارفعه إلى Supabase Storage أو أي CDN؛ اتركه فارغاً ليظهر الريل بغلاف إنستغرام">
          <Input dir="ltr" className="text-left" value={r.video_url ?? ""} onChange={(e) => onChange({ ...r, video_url: e.target.value || null })} />
        </Field>
      </div>
      <div className="sm:col-span-2">
        <ImageField label="صورة الغلاف" value={r.cover_url ?? ""} onChange={(u) => onChange({ ...r, cover_url: u || null })} />
      </div>
    </div>
  );
}

function AdForm({ a, products, onChange }: { a: Ad; products: Product[]; onChange: (a: Ad) => void }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="المعرّف (id)">
        <Input dir="ltr" className="text-left" value={a.id} onChange={(e) => onChange({ ...a, id: e.target.value.trim() })} />
      </Field>
      <Field label="الترتيب — يحدد موضعه في صفحة الرئيسية">
        <Input type="number" dir="ltr" className="text-left" value={a.sort} onChange={(e) => onChange({ ...a, sort: Number(e.target.value) })} />
      </Field>
      <div className="sm:col-span-2">
        <Field label="نوع الإعلان">
          <Select value={a.kind} onChange={(e) => onChange({ ...a, kind: e.target.value as AdKind })}>
            {(Object.keys(AD_KIND_AR) as AdKind[]).map((k) => (
              <option key={k} value={k}>
                {AD_KIND_AR[k]}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      {a.kind === "flash" || a.kind === "spot" ? (
        <div className="sm:col-span-2">
          <Field label="المنتج المرتبط">
            <Select value={a.product_id ?? ""} onChange={(e) => onChange({ ...a, product_id: e.target.value || null })}>
              <option value="">— اختر —</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      ) : null}
      {a.kind === "spot" || a.kind === "brand" ? (
        <Field label="العبارة">
          <Input value={a.line ?? ""} onChange={(e) => onChange({ ...a, line: e.target.value || null })} />
        </Field>
      ) : null}
      {a.kind === "brand" ? (
        <Field label="الماركة">
          <Input dir="ltr" className="text-left" value={a.brand ?? ""} onChange={(e) => onChange({ ...a, brand: e.target.value || null })} placeholder="SAMSUNG" />
        </Field>
      ) : null}
      {a.kind === "ticker" ? (
        <div className="sm:col-span-2">
          <Field label="كلمات الشريط (افصل بفاصلة ,)">
            <Input
              dir="ltr"
              className="text-left"
              value={(a.words ?? []).join(", ")}
              onChange={(e) =>
                onChange({ ...a, words: e.target.value.split(",").map((w) => w.trim()).filter(Boolean) })
              }
              placeholder="SAMSUNG, LG, Hisense"
            />
          </Field>
        </div>
      ) : null}
      {a.kind === "brand" || a.kind === "visit" ? (
        <div className="sm:col-span-2">
          <ImageField label="صورة الإعلان" value={a.image_url ?? ""} onChange={(u) => onChange({ ...a, image_url: u || null })} />
        </div>
      ) : null}
    </div>
  );
}
