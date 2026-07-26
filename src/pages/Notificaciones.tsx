import { useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  CheckCircle2,
  Info,
  Smartphone,
} from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/context/AppContext";
import { ensureNotificationPermission } from "@/lib/storage";
import { formatDate } from "@/lib/utils";

const typeStyles = {
  INFO: { icon: Info, className: "bg-sky-50 text-sky-700" },
  SUCCESS: { icon: CheckCircle2, className: "bg-emerald-50 text-emerald-700" },
  WARNING: { icon: AlertTriangle, className: "bg-amber-50 text-amber-700" },
  DANGER: { icon: AlertTriangle, className: "bg-red-50 text-red-700" },
};

export default function Notificaciones() {
  const {
    store,
    user,
    unreadCount,
    markAllNotificationsRead,
    markNotificationRead,
    checkDueJobs,
    addNotification,
  } = useApp();

  useEffect(() => {
    checkDueJobs();
  }, [checkDueJobs]);

  const items = useMemo(
    () =>
      store.notifications.filter((n) => !n.userId || n.userId === user?.id),
    [store.notifications, user?.id]
  );

  async function enablePush() {
    const perm = await ensureNotificationPermission();
    if (perm === "unsupported") {
      toast.error("Este navegador no soporta notificaciones");
      return;
    }
    if (perm === "denied") {
      toast.error("Permiso bloqueado en el navegador");
      return;
    }
    if (perm === "granted") {
      toast.success("Notificaciones del navegador activadas");
      addNotification({
        title: "Push activado",
        message: "Vas a recibir alertas en este dispositivo.",
        type: "SUCCESS",
        userId: user?.id,
      });
    }
  }

  async function testPush() {
    const perm = await ensureNotificationPermission();
    if (perm !== "granted") {
      toast.error("Primero activá las notificaciones");
      return;
    }
    addNotification({
      title: "Prueba de LabAdmin",
      message: "Si ves esto, las notificaciones del navegador funcionan.",
      type: "SUCCESS",
      link: "/notificaciones",
      userId: user?.id,
    });
    toast.success("Notificación de prueba enviada");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Notificaciones</h1>
          <p className="mt-1 text-sm text-slate-500">
            Alertas de trabajos, estados y vencimientos
            {unreadCount > 0 ? ` · ${unreadCount} sin leer` : ""}
          </p>
        </div>
        <button
          className="btn-secondary"
          disabled={unreadCount === 0}
          onClick={() => {
            markAllNotificationsRead();
            toast.success("Todas marcadas como leídas");
          }}
        >
          <CheckCheck size={16} />
          Marcar todas leídas
        </button>
      </div>

      <div className="card p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <Smartphone size={20} />
          </div>
          <div className="flex-1">
            <h2 className="font-semibold text-slate-900">Notificaciones del navegador</h2>
            <p className="mt-1 text-sm text-slate-500">
              Activá el permiso del navegador para recibir alertas en la PC o el celular.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button className="btn-primary" onClick={enablePush}>
                <Bell size={16} />
                Activar en este dispositivo
              </button>
              <button className="btn-secondary" onClick={testPush}>
                Enviar prueba
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {items.length === 0 && (
          <div className="card p-10 text-center">
            <Bell className="mx-auto mb-3 text-slate-300" size={36} />
            <p className="text-slate-500">No hay notificaciones todavía</p>
          </div>
        )}
        {items.map((n) => {
          const style = typeStyles[n.type] ?? typeStyles.INFO;
          const Icon = style.icon;
          const content = (
            <div
              className={`card flex gap-4 p-4 transition hover:shadow-sm ${
                n.read ? "opacity-80" : "border-teal-200 shadow-sm"
              }`}
            >
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${style.className}`}
              >
                <Icon size={18} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">{n.title}</h3>
                    <p className="mt-0.5 text-sm text-slate-600">{n.message}</p>
                  </div>
                  {!n.read && (
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-teal-500" />
                  )}
                </div>
                <div className="mt-2 flex items-center gap-3 text-xs text-slate-400">
                  <span>
                    {formatDate(n.createdAt)}{" "}
                    {new Date(n.createdAt).toLocaleTimeString("es-AR", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                  {!n.read && (
                    <button
                      className="text-brand-600 hover:underline"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        markNotificationRead(n.id);
                      }}
                    >
                      Marcar leída
                    </button>
                  )}
                </div>
              </div>
            </div>
          );

          if (n.link) {
            return (
              <Link
                key={n.id}
                to={n.link}
                onClick={() => {
                  if (!n.read) markNotificationRead(n.id);
                }}
              >
                {content}
              </Link>
            );
          }
          return <div key={n.id}>{content}</div>;
        })}
      </div>
    </div>
  );
}
