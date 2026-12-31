import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { useAuth } from "../auth";
import { Icon } from "../icons";
import { supabase } from "../supabase";
import { useTheme } from "../theme";
import { Btn, Field, Input } from "../ui";

export function Login() {
  const nav = useNavigate();
  const loc = useLocation() as { state?: { from?: string } };
  const auth = useAuth();
  const { theme, toggle } = useTheme();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  // Leave only after the auth context has the session, else RequireAdmin bounces us back.
  useEffect(() => {
    if (auth.session) nav(loc.state?.from ?? "/", { replace: true });
  }, [auth.session]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) setErr("بيانات الدخول غير صحيحة — تحقق من البريد وكلمة المرور");
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden p-6">
      {/* ambient brand glow behind the card */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-32 start-1/4 h-80 w-80 rounded-full bg-brand/15 blur-3xl dark:bg-brand/20" />
        <div className="absolute -bottom-32 end-1/4 h-80 w-80 rounded-full bg-neon/10 blur-3xl dark:bg-neon/15" />
      </div>

      <button
        onClick={toggle}
        title={theme === "dark" ? "الوضع النهاري" : "الوضع الليلي"}
        className="absolute end-5 top-5 grid h-10 w-10 place-items-center rounded-xl bg-card text-dim shadow-sm transition-colors hover:text-ink"
      >
        <Icon name={theme === "dark" ? "sun" : "moon"} size={17} />
      </button>

      <form onSubmit={submit} className="card rise relative w-full max-w-sm p-8 shadow-[var(--shadow-lg)]">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-3xl bg-gradient-to-br from-brand to-brand-deep text-2xl font-black text-white shadow-lg shadow-brand/30">
            B
          </div>
          <h1 className="text-[22px] font-extrabold tracking-tight">لوحة تحكم براند</h1>
          <p className="mt-1.5 text-sm text-dim">إدارة المتجر والطلبات والمخزون</p>
        </div>
        <div className="space-y-4">
          <Field label="البريد الإلكتروني">
            <Input type="email" required dir="ltr" className="text-left" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@…" autoComplete="email" />
          </Field>
          <Field label="كلمة المرور">
            <Input type="password" required dir="ltr" className="text-left" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" autoComplete="current-password" />
          </Field>
          {err ? (
            <p className="flex items-center gap-2 rounded-xl bg-danger-soft px-3.5 py-2.5 text-[13px] font-bold text-danger">
              <Icon name="warning" size={15} />
              {err}
            </p>
          ) : null}
          <Btn type="submit" disabled={busy} className="h-11 w-full text-[15px]">
            {busy ? "جارٍ الدخول…" : "دخول"}
          </Btn>
        </div>
        <p className="mt-6 text-center text-xs text-dim/70">متجر براند إلكترونيك — النظام الإداري</p>
      </form>
    </div>
  );
}
