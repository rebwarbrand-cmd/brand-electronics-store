import type { Session } from "@supabase/supabase-js";
import { createContext, type ReactNode, useContext, useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";

import { supabase } from "./supabase";
import { Spinner } from "./ui";

type Auth = { session: Session; isAdmin: boolean } | { session: null; isAdmin: false };
const Ctx = createContext<Auth>({ session: null, isAdmin: false });
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [auth, setAuth] = useState<Auth | "loading">("loading");

  useEffect(() => {
    let off: (() => void) | undefined;
    const attach = (session: Session | null) => {
      if (!session) {
        setAuth({ session: null, isAdmin: false });
        return;
      }
      // Fast path: the role claim is set on the account itself via the Auth admin API.
      if (session.user.app_metadata?.role === "admin") {
        setAuth({ session, isAdmin: true });
        return;
      }
      // RLS lets an admin read their own row; everyone else gets zero rows.
      supabase
        .from("admin_users")
        .select("user_id")
        .eq("user_id", session.user.id)
        .then(({ data, error }) => setAuth({ session, isAdmin: !error && (data?.length ?? 0) > 0 }));
    };
    supabase.auth.getSession().then(({ data }) => attach(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => attach(s));
    off = () => data.subscription.unsubscribe();
    return () => off?.();
  }, []);

  if (auth === "loading") return <Spinner />;
  return <Ctx.Provider value={auth}>{children}</Ctx.Provider>;
}

/** Signed-in admins only; everyone else is sent to /login. */
export function RequireAdmin() {
  const auth = useAuth();
  const loc = useLocation();
  if (!auth.session) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  if (!auth.isAdmin) return <NoAccess />;
  return <Outlet />;
}

function NoAccess() {
  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="card max-w-sm p-8 text-center">
        <p className="text-5xl">⛔</p>
        <h1 className="mt-4 text-xl font-bold">ليست لديك صلاحية</h1>
        <p className="mt-2 text-sm text-dim">هذا الحساب غير مسجّل كإدمن — أضفه إلى جدول admin_users أو امنحه الوسم role=admin في app_metadata.</p>
        <button onClick={() => supabase.auth.signOut()} className="mt-5 h-10 rounded-xl bg-elev px-5 text-sm font-bold hover:bg-line">
          تسجيل الخروج
        </button>
      </div>
    </div>
  );
}
