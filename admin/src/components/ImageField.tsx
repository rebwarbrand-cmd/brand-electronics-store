import { useRef, useState } from "react";

import { uploadMedia } from "../api";
import { Field } from "../ui";

/** Image URL input with a Supabase Storage upload shortcut. */
export function ImageField({ label, value, onChange }: { label: string; value: string; onChange: (url: string) => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const pick = async (f: File | undefined) => {
    if (!f) return;
    setBusy(true);
    setErr("");
    try {
      onChange(await uploadMedia(f));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "فشل الرفع");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Field label={label}>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-dashed border-line bg-elev text-dim hover:border-neon"
          title="ارفع صورة"
        >
          {value ? <img src={value} alt="" className="h-full w-full object-cover" /> : <span className="text-2xl font-light leading-none text-dim">+</span>}
          {busy ? <div className="absolute inset-0 grid place-items-center bg-black/60 text-xs">…</div> : null}
        </button>
        <div className="min-w-0 flex-1">
          <input
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="رابط الصورة أو ارفع ملفاً"
            dir="ltr"
            className="w-full rounded-xl border border-line bg-elev px-3 py-2.5 text-left text-xs text-ink placeholder:text-dim/50 focus:border-brand"
          />
          {err ? <p className="mt-1 text-xs text-danger">{err}</p> : <p className="mt-1 text-xs text-dim/70">اتركه فارغاً ليبقى أصل التطبيق المرفق.</p>}
        </div>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
      </div>
    </Field>
  );
}
