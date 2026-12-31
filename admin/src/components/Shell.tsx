import { NavLink, Outlet, useNavigate } from "react-router-dom";

import { useAuth } from "../auth";
import { supabase } from "../supabase";

const NAV = [
  { to: "/", label: "الرئيسية", icon: "◈", end: true },
  { to: "/orders", label: "الطلبات", icon: "🧾" },
  { to: "/products", label: "المنتجات", icon: "📦" },
  { to: "/categories", label: "الأقسام", icon: "🗂️" },
  { to: "/content", label: "المحتوى والإعلانات", icon: "📣" },
  { to: "/notifications", label: "الإشعارات", icon: "🔔" },
];

export function Shell() {
  const { session } = useAuth();
  const nav = useNavigate();
  return (
    <div className="flex min-h-screen">
      <aside className="fixed inset-y-0 start-0 z-40 flex w-60 flex-col border-e border-line bg-card">
        <div className="flex items-center gap-3 border-b border-line px-5 py-5">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-brand font-black text-white">B</div>
          <div>
            <p className="font-extrabold">براند إلكترونيك</p>
            <p className="text-xs text-dim">لوحة التحكم</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-bold transition ${
                  isActive ? "bg-brand text-white" : "text-dim hover:bg-elev hover:text-ink"
                }`
              }
            >
              <span className="w-5 text-center">{n.icon}</span>
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-line p-4">
          <p className="mb-3 truncate text-xs text-dim" dir="ltr">{session?.user.email}</p>
          <button
            onClick={async () => {
              await supabase.auth.signOut();
              nav("/login");
            }}
            className="h-10 w-full rounded-xl bg-elev text-sm font-bold text-danger hover:bg-line"
          >
            تسجيل الخروج
          </button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-6 ps-[264px]">
        <Outlet />
      </main>
    </div>
  );
}
