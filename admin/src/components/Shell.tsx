import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";

import { useAuth } from "../auth";
import { Icon, type IconName } from "../icons";
import { supabase } from "../supabase";
import { useTheme } from "../theme";

const NAV: { to: string; label: string; icon: IconName; end?: boolean }[] = [
  { to: "/", label: "الرئيسية", icon: "dashboard", end: true },
  { to: "/orders", label: "الطلبات", icon: "orders" },
  { to: "/products", label: "المنتجات", icon: "products" },
  { to: "/categories", label: "الأقسام", icon: "categories" },
  { to: "/content", label: "المحتوى والإعلانات", icon: "content" },
  { to: "/notifications", label: "الإشعارات", icon: "bell" },
  { to: "/assistant", label: "المساعد الذكي", icon: "sparkles" },
];

function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { theme, toggle } = useTheme();
  return (
    <button
      onClick={toggle}
      title={theme === "dark" ? "الوضع النهاري" : "الوضع الليلي"}
      className={`flex items-center justify-center gap-2 rounded-xl bg-elev text-dim transition-colors hover:bg-line hover:text-ink ${compact ? "h-10 w-10" : "h-10 w-full text-sm font-bold"}`}
    >
      <Icon name={theme === "dark" ? "sun" : "moon"} size={17} />
      {compact ? null : theme === "dark" ? "الوضع النهاري" : "الوضع الليلي"}
    </button>
  );
}

export function Shell() {
  const { session } = useAuth();
  const nav = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const signOut = async () => {
    await supabase.auth.signOut();
    nav("/login");
  };

  const navItems = (onNavigate?: () => void) =>
    NAV.map((n) => (
      <NavLink
        key={n.to}
        to={n.to}
        end={n.end}
        onClick={onNavigate}
        className={({ isActive }) =>
          `group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-bold transition-all duration-150 ${
            isActive ? "bg-brand text-white shadow-md shadow-brand/25" : "text-dim hover:bg-elev hover:text-ink"
          }`
        }
      >
        {({ isActive }) => (
          <>
            <Icon name={n.icon} size={18} className={isActive ? "" : "opacity-70 transition-opacity group-hover:opacity-100"} />
            {n.label}
          </>
        )}
      </NavLink>
    ));

  return (
    <div className="min-h-screen">
      {/* ── desktop sidebar ── */}
      <aside className="fixed inset-y-0 start-0 z-40 hidden w-64 flex-col border-e border-line bg-card lg:flex">
        <div className="flex items-center gap-3 px-5 pb-5 pt-6">
          <div className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-brand to-brand-deep text-lg font-black text-white shadow-lg shadow-brand/30">
            B
          </div>
          <div>
            <p className="text-[15px] font-extrabold leading-5">براند إلكترونيك</p>
            <p className="text-xs text-dim">لوحة التحكم</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-3">{navItems()}</nav>
        <div className="space-y-2 border-t border-line p-3">
          <ThemeToggle />
          <div className="flex items-center gap-2.5 rounded-xl bg-elev px-3 py-2.5">
            <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-soft text-xs font-black text-brand">
              {session?.user.email?.slice(0, 1).toUpperCase()}
            </div>
            <p className="min-w-0 flex-1 truncate text-xs font-bold text-dim" dir="ltr">
              {session?.user.email}
            </p>
            <button onClick={signOut} title="تسجيل الخروج" className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-danger transition-colors hover:bg-danger-soft">
              <Icon name="logout" size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* ── mobile top bar ── */}
      <header className="sticky top-0 z-40 flex items-center gap-3 border-b border-line bg-card/90 px-4 py-3 backdrop-blur-lg lg:hidden">
        <button onClick={() => setMobileOpen(true)} className="grid h-10 w-10 place-items-center rounded-xl bg-elev text-ink">
          <Icon name="menu" size={19} />
        </button>
        <div className="flex items-center gap-2.5">
          <div className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-brand to-brand-deep text-sm font-black text-white">B</div>
          <p className="text-sm font-extrabold">براند إلكترونيك</p>
        </div>
        <div className="ms-auto">
          <ThemeToggle compact />
        </div>
      </header>

      {/* ── mobile drawer ── */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <div className="rise absolute inset-y-0 start-0 flex w-72 flex-col bg-card shadow-2xl">
            <div className="flex items-center justify-between px-4 py-4">
              <p className="font-extrabold">القائمة</p>
              <button onClick={() => setMobileOpen(false)} className="grid h-9 w-9 place-items-center rounded-xl bg-elev text-dim">
                <Icon name="x" size={17} />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto px-3">{navItems(() => setMobileOpen(false))}</nav>
            <div className="border-t border-line p-3">
              <button onClick={signOut} className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-danger-soft text-sm font-bold text-danger">
                <Icon name="logout" size={16} />
                تسجيل الخروج
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* ── content ── */}
      <main className="min-w-0 px-4 py-6 sm:px-6 lg:ps-[272px] lg:pe-8 lg:py-8">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>

      {/* ── mobile bottom nav: the four daily sections always one tap away ── */}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex items-stretch justify-around border-t border-line bg-card/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg lg:hidden">
        {NAV.slice(0, 4).map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            end={n.end}
            className={({ isActive }) => `flex flex-1 flex-col items-center gap-1 py-2.5 text-[10px] font-bold transition-colors ${isActive ? "text-brand" : "text-dim"}`}
          >
            <Icon name={n.icon} size={20} />
            {n.label}
          </NavLink>
        ))}
      </nav>
      <div className="h-16 lg:hidden" />
    </div>
  );
}
