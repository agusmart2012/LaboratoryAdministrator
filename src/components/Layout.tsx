import { NavLink, Outlet } from "react-router-dom";
import {
  Bell,
  Briefcase,
  FlaskConical,
  LayoutDashboard,
  Layers,
  LogOut,
  Users,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { cn } from "@/lib/utils";

const nav = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/trabajos", label: "Trabajos", icon: Briefcase },
  { to: "/doctores", label: "Doctores", icon: Users },
  { to: "/tipos", label: "Tipos de trabajo", icon: Layers },
  { to: "/notificaciones", label: "Notificaciones", icon: Bell },
];

export function Layout() {
  const { user, logout, unreadCount } = useApp();

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="flex w-64 shrink-0 flex-col bg-slate-900 text-slate-100">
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
          {nav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition",
                    isActive
                      ? "bg-teal-600 text-white shadow-lg shadow-teal-900/30"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  )
                }
              >
                <Icon size={18} />
                <span className="flex-1">{item.label}</span>
                {item.to === "/notificaciones" && unreadCount > 0 && (
                  <span className="min-w-[1.25rem] rounded-full bg-red-500 px-1.5 py-0.5 text-center text-[10px] font-bold text-white">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-slate-800 p-4">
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
          <button
            onClick={logout}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-800 px-3 py-2 text-sm transition hover:bg-slate-700"
          >
            <LogOut size={16} />
            Cerrar sesión
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-auto">
        <div className="mx-auto max-w-7xl p-6 md:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
