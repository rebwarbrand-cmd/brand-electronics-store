import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { useAuth } from "../auth";
import { supabase } from "../supabase";
import { Btn, Field, Input } from "../ui";

export function Login() {
  const nav = useNavigate();
  const loc = useLocation() as { state?: { from?: string } };
  const auth = useAuth();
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
    if (error) setErr("بيانات الدخول غير صحيحة");
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <form onSubmit={submit} className="card w-full max-w-sm p-8">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-brand text-2xl font-black text-white">B</div>
          <h1 className="text-xl font-extrabold">لوحة تحكم براند</h1>
          <p className="mt-1 text-sm text-dim">سجّل الدخول بحساب الإدارة</p>
        </div>
        <div className="space-y-4">
          <Field label="البريد الإلكتروني">
            <Input type="email" required dir="ltr" className="text-left" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@…" autoComplete="email" />
          </Field>
          <Field label="كلمة المرور">
            <Input type="password" required dir="ltr" className="text-left" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" autoComplete="current-password" />
          </Field>
          {err ? <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{err}</p> : null}
          <Btn type="submit" disabled={busy} className="w-full">
            {busy ? "جارٍ الدخول…" : "دخول"}
          </Btn>
        </div>
      </form>
    </div>
  );
}
