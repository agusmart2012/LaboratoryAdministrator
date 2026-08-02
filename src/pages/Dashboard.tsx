import { Link } from "react-router-dom";
import {
  AlertTriangle,
  Bell,
  Briefcase,
  CheckCircle2,
  Clock,
  Download,
  Layers,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { PriorityBadge, StatusBadge } from "@/components/Badges";
import { exportJobsExcel } from "@/lib/excel";
import { formatCurrency, formatDate } from "@/lib/utils";
import { useMemo } from "react";

export default function Dashboard() {
  const { store } = useApp();
  const { jobs, doctors, workTypes, notifications, transactions } = store;

  const stats = useMemo(() => {
    const now = new Date();
    const inTwoDays = new Date();
    inTwoDays.setDate(inTwoDays.getDate() + 2);
    const pending = jobs.filter((j) => j.status === "PENDIENTE").length;
    const inProgress = jobs.filter((j) => j.status === "EN_PROCESO").length;
    const ready = jobs.filter((j) => j.status === "LISTO").length;
    const overdue = jobs.filter(
      (j) =>
        j.dueDate &&
        new Date(j.dueDate) < now &&
        !["ENTREGADO", "CANCELADO"].includes(j.status)
    ).length;
    const dueSoon = jobs.filter(
      (j) =>
        j.dueDate &&
        new Date(j.dueDate) >= now &&
        new Date(j.dueDate) <= inTwoDays &&
        !["ENTREGADO", "CANCELADO"].includes(j.status)
    ).length;

    const month = now.getMonth();
    const year = now.getFullYear();
    const monthTx = (transactions || []).filter((t) => {
      const d = new Date(t.date);
      return d.getMonth() === month && d.getFullYear() === year;
    });
    const income = monthTx
      .filter((t) => t.kind === "income")
      .reduce((s, t) => s + t.amount, 0);
    const expense = monthTx
      .filter((t) => t.kind === "expense")
      .reduce((s, t) => s + t.amount, 0);

    return {
      pending,
      inProgress,
      ready,
      overdue,
      dueSoon,
      doctors: doctors.filter((d) => d.active).length,
      types: workTypes.filter((t) => t.active).length,
      unread: notifications.filter((n) => !n.read).length,
      income,
      expense,
      balance: income - expense,
    };
  }, [jobs, doctors, workTypes, notifications, transactions]);

  const recent = [...jobs]
    .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
    .slice(0, 8);

  const recentTx = [...(transactions || [])]
    .sort((a, b) => +new Date(b.date) - +new Date(a.date))
    .slice(0, 5);

  const cards = [
    {
      label: "Trabajos activos",
      value: stats.pending + stats.inProgress + stats.ready,
      icon: Briefcase,
      color: "bg-teal-50 text-teal-700",
      to: "/trabajos",
    },
    {
      label: "Pendientes",
      value: stats.pending,
      icon: Clock,
      color: "bg-amber-50 text-amber-700",
      to: "/trabajos",
    },
    {
      label: "Vencidos",
      value: stats.overdue,
      icon: AlertTriangle,
      color: "bg-red-50 text-red-700",
      to: "/trabajos",
    },
    {
      label: "Entrega próxima",
      value: stats.dueSoon,
      icon: Clock,
      color: "bg-orange-50 text-orange-700",
      to: "/trabajos",
    },
    {
      label: "Listos",
      value: stats.ready,
      icon: CheckCircle2,
      color: "bg-emerald-50 text-emerald-700",
      to: "/trabajos",
    },
    {
      label: "Doctores",
      value: stats.doctors,
      icon: Users,
      color: "bg-sky-50 text-sky-700",
      to: "/doctores",
    },
    {
      label: "Tipos de trabajo",
      value: stats.types,
      icon: Layers,
      color: "bg-purple-50 text-purple-700",
      to: "/tipos",
    },
    {
      label: "Notificaciones",
      value: stats.unread,
      icon: Bell,
      color: "bg-slate-100 text-slate-700",
      to: "/notificaciones",
    },
  ];

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">Resumen general del laboratorio</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            className="btn-secondary flex-1 sm:flex-none"
            onClick={() => exportJobsExcel(jobs, doctors, workTypes)}
          >
            <Download size={16} />
            Excel
          </button>
          <Link to="/trabajos" className="btn-primary flex-1 sm:flex-none">
            + Trabajo
          </Link>
          <Link to="/finanzas" className="btn-secondary flex-1 sm:flex-none">
            <Wallet size={16} />
            Finanzas
          </Link>
        </div>
      </div>

      {/* Finance snapshot */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Link to="/finanzas" className="card p-4 transition hover:shadow-md">
          <div className="flex items-center gap-2 text-emerald-700">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50">
              <TrendingUp size={18} />
            </div>
            <span className="text-xs font-medium text-slate-500">Ingresos del mes</span>
          </div>
          <div className="mt-2 text-xl font-bold text-emerald-700">
            {formatCurrency(stats.income)}
          </div>
        </Link>
        <Link to="/finanzas" className="card p-4 transition hover:shadow-md">
          <div className="flex items-center gap-2 text-red-700">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-50">
              <TrendingDown size={18} />
            </div>
            <span className="text-xs font-medium text-slate-500">Gastos del mes</span>
          </div>
          <div className="mt-2 text-xl font-bold text-red-700">
            {formatCurrency(stats.expense)}
          </div>
        </Link>
        <Link to="/finanzas" className="card p-4 transition hover:shadow-md">
          <div className="flex items-center gap-2 text-teal-700">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50">
              <Wallet size={18} />
            </div>
            <span className="text-xs font-medium text-slate-500">Balance del mes</span>
          </div>
          <div
            className={`mt-2 text-xl font-bold ${
              stats.balance >= 0 ? "text-teal-700" : "text-red-700"
            }`}
          >
            {formatCurrency(stats.balance)}
          </div>
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link key={c.label} to={c.to} className="card p-3 transition hover:shadow-md sm:p-4">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-xl sm:h-9 sm:w-9 ${c.color}`}
              >
                <Icon size={16} className="sm:hidden" />
                <Icon size={18} className="hidden sm:block" />
              </div>
              <div className="mt-2 text-xl font-bold text-slate-900 sm:mt-3 sm:text-2xl">
                {c.value}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 sm:text-xs">{c.label}</div>
            </Link>
          );
        })}
      </div>

      {/* Recent jobs — mobile cards */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 sm:px-5 sm:py-4">
          <h2 className="font-semibold text-slate-900">Trabajos recientes</h2>
          <Link to="/trabajos" className="text-sm text-brand-600 hover:underline">
            Ver todos
          </Link>
        </div>

        <div className="divide-y divide-slate-100 md:hidden">
          {recent.length === 0 && (
            <div className="px-4 py-8 text-center text-sm text-slate-400">
              No hay trabajos aún. Agregá tipos, doctores y luego un trabajo.
            </div>
          )}
          {recent.map((job) => {
            const doctor = doctors.find((d) => d.id === job.doctorId);
            const type = workTypes.find((t) => t.id === job.workTypeId);
            return (
              <Link
                key={job.id}
                to="/trabajos"
                className="block px-4 py-3 active:bg-slate-50"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-brand-700">{job.code}</div>
                    <div className="truncate font-medium text-slate-900">{job.patientName}</div>
                    <div className="mt-0.5 truncate text-xs text-slate-500">
                      {doctor?.name ?? "—"} · {type?.name ?? "—"}
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <StatusBadge status={job.status} />
                    <div className="mt-1 text-xs font-medium text-slate-700">
                      {formatCurrency(job.price)}
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-500">
              <tr>
                <th className="px-5 py-3 font-medium">Código</th>
                <th className="px-5 py-3 font-medium">Paciente</th>
                <th className="px-5 py-3 font-medium">Doctor</th>
                <th className="px-5 py-3 font-medium">Tipo</th>
                <th className="px-5 py-3 font-medium">Estado</th>
                <th className="px-5 py-3 font-medium">Prioridad</th>
                <th className="px-5 py-3 font-medium">Entrega</th>
                <th className="px-5 py-3 font-medium">Precio</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recent.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-8 text-center text-slate-400">
                    No hay trabajos aún. Agregá tipos, doctores y luego un trabajo.
                  </td>
                </tr>
              )}
              {recent.map((job) => {
                const doctor = doctors.find((d) => d.id === job.doctorId);
                const type = workTypes.find((t) => t.id === job.workTypeId);
                return (
                  <tr key={job.id} className="hover:bg-slate-50/80">
                    <td className="px-5 py-3 font-medium text-brand-700">{job.code}</td>
                    <td className="px-5 py-3">{job.patientName}</td>
                    <td className="px-5 py-3 text-slate-600">{doctor?.name ?? "—"}</td>
                    <td className="px-5 py-3 text-slate-600">{type?.name ?? "—"}</td>
                    <td className="px-5 py-3">
                      <StatusBadge status={job.status} />
                    </td>
                    <td className="px-5 py-3">
                      <PriorityBadge priority={job.priority} />
                    </td>
                    <td className="px-5 py-3 text-slate-600">{formatDate(job.dueDate)}</td>
                    <td className="px-5 py-3">{formatCurrency(job.price)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent finance */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 sm:px-5 sm:py-4">
          <h2 className="font-semibold text-slate-900">Últimos movimientos</h2>
          <Link to="/finanzas" className="text-sm text-brand-600 hover:underline">
            Ver finanzas
          </Link>
        </div>
        <div className="divide-y divide-slate-100">
          {recentTx.length === 0 && (
            <div className="px-4 py-8 text-center text-sm text-slate-400">
              Todavía no registraste ingresos ni gastos.
            </div>
          )}
          {recentTx.map((t) => (
            <div
              key={t.id}
              className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5"
            >
              <div className="min-w-0">
                <div className="truncate text-sm font-medium text-slate-900">
                  {t.description}
                </div>
                <div className="text-xs text-slate-500">
                  {t.kind === "income" ? "Ingreso" : "Gasto"} · {formatDate(t.date)}
                </div>
              </div>
              <div
                className={`shrink-0 text-sm font-bold ${
                  t.kind === "income" ? "text-emerald-700" : "text-red-700"
                }`}
              >
                {t.kind === "income" ? "+" : "−"}
                {formatCurrency(t.amount)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
