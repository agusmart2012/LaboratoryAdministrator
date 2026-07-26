import { Link } from "react-router-dom";
import {
  AlertTriangle,
  Bell,
  Briefcase,
  CheckCircle2,
  Clock,
  Download,
  Layers,
  Users,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { PriorityBadge, StatusBadge } from "@/components/Badges";
import { exportJobsExcel } from "@/lib/excel";
import { formatCurrency, formatDate } from "@/lib/utils";
import { useMemo } from "react";

export default function Dashboard() {
  const { store } = useApp();
  const { jobs, doctors, workTypes, notifications } = store;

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
    return {
      pending,
      inProgress,
      ready,
      overdue,
      dueSoon,
      doctors: doctors.filter((d) => d.active).length,
      types: workTypes.filter((t) => t.active).length,
      unread: notifications.filter((n) => !n.read).length,
    };
  }, [jobs, doctors, workTypes, notifications]);

  const recent = [...jobs]
    .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
    .slice(0, 8);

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
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">Resumen general del laboratorio</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            className="btn-secondary"
            onClick={() => exportJobsExcel(jobs, doctors, workTypes)}
          >
            <Download size={16} />
            Excel trabajos
          </button>
          <Link to="/trabajos" className="btn-primary">
            + Nuevo trabajo
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link key={c.label} to={c.to} className="card p-4 transition hover:shadow-md">
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-xl ${c.color}`}
              >
                <Icon size={18} />
              </div>
              <div className="mt-3 text-2xl font-bold text-slate-900">{c.value}</div>
              <div className="mt-0.5 text-xs text-slate-500">{c.label}</div>
            </Link>
          );
        })}
      </div>

      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="font-semibold text-slate-900">Trabajos recientes</h2>
          <Link to="/trabajos" className="text-sm text-brand-600 hover:underline">
            Ver todos
          </Link>
        </div>
        <div className="overflow-x-auto">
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
    </div>
  );
}
