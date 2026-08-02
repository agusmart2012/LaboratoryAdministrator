import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  Bell,
  Briefcase,
  FlaskConical,
  LayoutDashboard,
  Layers,
  LogOut,
  Menu,
  MoreHorizontal,
  Wallet,
  Users,
  X,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { cn } from "@/lib/utils";

const nav = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/trabajos", label: "Trabajos", icon: Briefcase },
  { to: "/finanzas", label: "Finanzas", icon: Wallet },
  { to: "/doctores", label: "Doctores", icon: Users },
  { to: "/tipos", label: "Tipos", icon: Layers },
  { to: "/notificaciones", label: "Notificaciones", icon: Bell },
];

/** Primary items for bottom bar on mobile */
const mobilePrimary = [
  { to: "/", label: "Inicio", icon: LayoutDashboard, end: true },
  { to: "/trabajos", label: "Trabajos", icon: Briefcase },
  { to: "/finanzas", label: "Finanzas", icon: Wallet },
  { to: "/doctores", label: "Doctores", icon: Users },
];

function NavItems({
  items,
  onNavigate,
  compact,
}: {
  items: typeof nav;
  onNavigate?: () => void;
  compact?: boolean;
}) {
  const { unreadCount } = useApp();

  return (
    <>
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition",
                compact &&
                  "min-w-0 flex-1 flex-col gap-0.5 px-1 py-1.5 text-[10px] font-medium",
                isActive
                  ? compact
                    ? "text-teal-600"
                    : "bg-teal-600 text-white shadow-lg shadow-teal-900/30"
                  : compact
                    ? "text-slate-500"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
              )
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={cn(
                    "relative",
                    compact &&
                      (isActive
                        ? "rounded-xl bg-teal-50 p-1.5 text-teal-600"
                        : "rounded-xl p-1.5")
                  )}
                >
                  <Icon size={compact ? 20 : 18} />
                  {compact && item.to === "/notificaciones" && unreadCount > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 min-w-[1rem] rounded-full bg-red-500 px-1 text-center text-[9px] font-bold text-white">
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  )}
                </span>
                <span className={cn(!compact && "flex-1")}>{item.label}</span>
                {!compact && item.to === "/notificaciones" && unreadCount > 0 && (
                  <span className="min-w-[1.25rem] rounded-full bg-red-500 px-1.5 py-0.5 text-center text-[10px] font-bold text-white">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </>
            )}
          </NavLink>
        );
      })}
    </>
  );
}

export function Layout() {
  const { user, logout, unreadCount } = useApp();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [drawerOpen]);

  const moreActive = ["/tipos", "/notificaciones"].some(
    (p) => location.pathname === p || location.pathname.startsWith(p + "/")
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col bg-slate-900 text-slate-100 lg:flex">
        <div className="border-b border-slate-800 p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-500/20 text-teal-300">
              <FlaskConical size={22} />
            </div>
            <div>
              <div className="text-lg font-bold tracking-tight">LabAdmin</div>
              <div className="text-xs text-slate-400">Laboratorio dental</div>
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          <NavItems items={nav} />
        </nav>

        <div className="border-t border-slate-800 p-4">
          <UserBlock user={user} />
          <button
            onClick={logout}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-800 px-3 py-2 text-sm transition hover:bg-slate-700"
          >
            <LogOut size={16} />
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Mobile drawer overlay */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 flex w-[min(18rem,85vw)] flex-col bg-slate-900 text-slate-100 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-500/20 text-teal-300">
                  <FlaskConical size={20} />
                </div>
                <div>
                  <div className="font-bold">LabAdmin</div>
                  <div className="text-[11px] text-slate-400">Menú</div>
                </div>
              </div>
              <button
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-800"
                aria-label="Cerrar menú"
              >
                <X size={20} />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto p-3">
              <NavItems items={nav} onNavigate={() => setDrawerOpen(false)} />
            </nav>
            <div className="border-t border-slate-800 p-4">
              <UserBlock user={user} />
              <button
                onClick={logout}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-800 px-3 py-2.5 text-sm transition hover:bg-slate-700"
              >
                <LogOut size={16} />
                Cerrar sesión
              </button>
            </div>
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-40 flex items-center gap-3 border-b border-slate-200/80 bg-white/95 px-3 py-2.5 backdrop-blur lg:hidden safe-top">
          <button
            onClick={() => setDrawerOpen(true)}
            className="rounded-xl p-2 text-slate-700 hover:bg-slate-100"
            aria-label="Abrir menú"
          >
            <Menu size={22} />
          </button>
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
              <FlaskConical size={16} />
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-bold text-slate-900">LabAdmin</div>
              <div className="truncate text-[11px] text-slate-500">{user?.name}</div>
            </div>
          </div>
          <NavLink
            to="/notificaciones"
            className="relative rounded-xl p-2 text-slate-600 hover:bg-slate-100"
            aria-label="Notificaciones"
          >
            <Bell size={20} />
            {unreadCount > 0 && (
              <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-red-500 ring-2 ring-white" />
            )}
          </NavLink>
        </header>

        <main className="flex-1 overflow-auto">
          <div className="mx-auto max-w-7xl p-4 pb-24 sm:p-6 md:p-8 lg:pb-8">
            <Outlet />
          </div>
        </main>

        {/* Mobile bottom navigation */}
        <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur lg:hidden safe-bottom">
          <div className="mx-auto flex max-w-lg items-stretch justify-around px-1 py-1">
            <NavItems items={mobilePrimary} compact />
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className={cn(
                "flex flex-1 flex-col items-center gap-0.5 px-1 py-1.5 text-[10px] font-medium",
                moreActive ? "text-teal-600" : "text-slate-500"
              )}
            >
              <span
                className={cn(
                  "rounded-xl p-1.5",
                  moreActive ? "bg-teal-50 text-teal-600" : ""
                )}
              >
                <MoreHorizontal size={20} />
              </span>
              Más
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
}

function UserBlock({
  user,
}: {
  user: { name?: string; email?: string; avatarUrl?: string; provider?: string } | null;
}) {
  return (
    <div className="flex items-center gap-3">
      {user?.avatarUrl ? (
        <img
          src={user.avatarUrl}
          alt=""
          className="h-9 w-9 rounded-full object-cover ring-2 ring-slate-700"
          referrerPolicy="no-referrer"
        />
      ) : (
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-700 text-sm font-semibold text-teal-200">
          {(user?.name || "?").slice(0, 1).toUpperCase()}
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium">{user?.name}</div>
        <div className="truncate text-xs text-slate-400">{user?.email}</div>
        {user?.provider === "google" && (
          <div className="mt-0.5 text-[10px] uppercase tracking-wide text-slate-500">
            Google
          </div>
        )}
      </div>
    </div>
  );
}
