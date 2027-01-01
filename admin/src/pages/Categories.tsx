import { useEffect, useState } from "react";

import { deleteRow, listCategories, upsertRow } from "../api";
import { ImageField } from "../components/ImageField";
import { Modal } from "../components/Modal";
import type { Category } from "../types";
import { Btn, ConfirmBtn, Empty, Field, Input, PageTitle, Spinner, Toast } from "../ui";

export function Categories() {
  const [cats, setCats] = useState<Category[] | null>(null);
  const [editing, setEditing] = useState<Category | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [err, setErr] = useState("");

  const load = () => {
    listCategories().then(setCats).catch((e) => setErr(e.message));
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
  if (!cats) return <Spinner />;

  const save = async (c: Category) => {
    try {
      await upsertRow("categories", { ...c, sort: Number(c.sort) });
      setEditing(null);
      setToast("حُفظ القسم");
      load();
    } catch (e) {
      setToast(e instanceof Error ? e.message : "فشل الحفظ");
    }
  };

  return (
    <>
      <PageTitle title="الأقسام" hint={`${cats.length} قسم`} action={<Btn icon="plus" onClick={() => setEditing({ id: "", name: "", image_url: null, sort: cats.length })}>قسم جديد</Btn>} />
      {!cats.length ? (
        <Empty text="لا أقسام" />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {cats.map((c) => (
            <div key={c.id} className="card flex items-center gap-3 p-4">
              <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-elev">
                {c.image_url ? <img src={c.image_url} alt="" className="h-full w-full object-cover" /> : <span className="text-lg font-black text-dim">ق</span>}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{c.name}</p>
                <p className="text-xs text-dim" dir="ltr">
                  {c.id} · ترتيب {c.sort}
                </p>
              </div>
              <button onClick={() => setEditing(c)} className="rounded-lg bg-elev px-3 py-1.5 text-xs font-bold hover:bg-line">
                تعديل
              </button>
              <ConfirmBtn
                label="حذف"
                onConfirm={() =>
                  deleteRow("categories", c.id)
                    .then(() => {
                      setToast("حُذف");
                      load();
                    })
                    .catch(() => setToast("فشل — القسم مرتبط بمنتجات؟"))
                }
              />
            </div>
          ))}
        </div>
      )}

      {editing ? <CatForm c={editing} onCancel={() => setEditing(null)} onSave={save} /> : null}
      <Toast msg={toast} />
    </>
  );
}

function CatForm({ c, onCancel, onSave }: { c: Category; onCancel: () => void; onSave: (c: Category) => void }) {
  const [f, setF] = useState(c);
  return (
    <Modal title={c.id ? "تعديل قسم" : "قسم جديد"} onClose={onCancel}>
      <div className="space-y-4">
        <Field label="المعرّف (id) — إنجليزي بلا فراغات">
          <Input dir="ltr" className="text-left" value={f.id} onChange={(e) => setF({ ...f, id: e.target.value.trim() })} placeholder="tv" />
        </Field>
        <Field label="الاسم">
          <Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        </Field>
        <Field label="الترتيب">
          <Input type="number" dir="ltr" className="text-left" value={f.sort} onChange={(e) => setF({ ...f, sort: Number(e.target.value) })} />
        </Field>
        <ImageField label="صورة القسم" value={f.image_url ?? ""} onChange={(u) => setF({ ...f, image_url: u || null })} />
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <Btn kind="ghost" onClick={onCancel}>
          إلغاء
        </Btn>
        <Btn disabled={!f.id || !f.name} onClick={() => onSave(f)}>
          حفظ
        </Btn>
      </div>
    </Modal>
  );
}
