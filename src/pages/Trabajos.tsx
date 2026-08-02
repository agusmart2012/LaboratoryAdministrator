import { FormEvent, useMemo, useState } from "react";
import { Download, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Modal } from "@/components/Modal";
import { PriorityBadge, StatusBadge } from "@/components/Badges";
import { useApp } from "@/context/AppContext";
import { JOB_STATUSES, PRIORITIES } from "@/lib/constants";
import { exportJobsExcel } from "@/lib/excel";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { Job } from "@/types";

const empty = {
  patientName: "",
  doctorId: "",
  workTypeId: "",
  description: "",
  status: "PENDIENTE",
  priority: "NORMAL",
  dueDate: "",
  price: "",
  toothNumbers: "",
  shade: "",
  notes: "",
};

function toInputDate(value?: string | null) {
  if (!value) return "";
  return new Date(value).toISOString().slice(0, 10);
}

export default function Trabajos() {
  const { store, upsertJob, removeJob } = useApp();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [doctorId, setDoctorId] = useState("");
  const [priority, setPriority] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Job | null>(null);
  const [form, setForm] = useState(empty);

  const doctors = store.doctors.filter((d) => d.active || d.id === form.doctorId);
  const workTypes = store.workTypes.filter((t) => t.active || t.id === form.workTypeId);

  const jobs = useMemo(() => {
    return store.jobs
      .filter((j) => (status ? j.status === status : true))
      .filter((j) => (doctorId ? j.doctorId === doctorId : true))
      .filter((j) => (priority ? j.priority === priority : true))
      .filter((j) => {
        if (!q.trim()) return true;
        const s = q.toLowerCase();
        const doctor = store.doctors.find((d) => d.id === j.doctorId);
        return [j.code, j.patientName, j.description, j.toothNumbers, doctor?.name].some((v) =>
          (v || "").toLowerCase().includes(s)
        );
      })
      .sort((a, b) => {
        const ad = a.dueDate ? +new Date(a.dueDate) : Infinity;
        const bd = b.dueDate ? +new Date(b.dueDate) : Infinity;
        return ad - bd;
      });
  }, [store.jobs, store.doctors, q, status, doctorId, priority]);

  function openCreate() {
    setEditing(null);
    setForm(empty);
    setOpen(true);
  }

  function openEdit(job: Job) {
    setEditing(job);
    setForm({
      patientName: job.patientName,
      doctorId: job.doctorId,
      workTypeId: job.workTypeId,
      description: job.description || "",
      status: job.status,
      priority: job.priority,
      dueDate: toInputDate(job.dueDate),
      price: job.price != null ? String(job.price) : "",
      toothNumbers: job.toothNumbers || "",
      shade: job.shade || "",
      notes: job.notes || "",
    });
    setOpen(true);
  }

  function onWorkTypeChange(workTypeId: string) {
    const wt = workTypes.find((w) => w.id === workTypeId);
    const next = { ...form, workTypeId };
    if (!editing && wt) {
      if (wt.basePrice != null && !form.price) next.price = String(wt.basePrice);
      if (wt.estimatedDays != null && !form.dueDate) {
        const d = new Date();
        d.setDate(d.getDate() + wt.estimatedDays);
        next.dueDate = d.toISOString().slice(0, 10);
      }
    }
    setForm(next);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const err = upsertJob(
      {
        patientName: form.patientName,
        doctorId: form.doctorId,
        workTypeId: form.workTypeId,
        description: form.description,
        status: form.status,
        priority: form.priority,
        dueDate: form.dueDate ? new Date(form.dueDate).toISOString() : null,
        price: form.price ? Number(form.price) : null,
        toothNumbers: form.toothNumbers,
        shade: form.shade,
        notes: form.notes,
      },
      editing?.id
    );
    if (err) {
      toast.error(err);
      return;
    }
    toast.success(editing ? "Trabajo actualizado" : "Trabajo creado");
    setOpen(false);
  }

  function isOverdue(job: Job) {
    return (
      !!job.dueDate &&
      new Date(job.dueDate) < new Date() &&
      !["ENTREGADO", "CANCELADO"].includes(job.status)
    );
  }

  function updateStatus(job: Job, nextStatus: string) {
    upsertJob(
      {
        patientName: job.patientName,
        doctorId: job.doctorId,
        workTypeId: job.workTypeId,
        description: job.description,
        status: nextStatus,
        priority: job.priority,
        dueDate: job.dueDate,
        price: job.price,
        toothNumbers: job.toothNumbers,
        shade: job.shade,
        notes: job.notes,
      },
      job.id
    );
    toast.success(`Estado → ${nextStatus}`);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">Trabajos</h1>
          <p className="mt-1 text-sm text-slate-500">Gestión de casos del laboratorio</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            className="btn-secondary flex-1 sm:flex-none"
            onClick={() => exportJobsExcel(store.jobs, store.doctors, store.workTypes)}
          >
            <Download size={16} />
            Excel
          </button>
          <button className="btn-primary flex-1 sm:flex-none" onClick={openCreate}>
            <Plus size={16} />
            Nuevo
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative sm:col-span-2 lg:col-span-2">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            className="input pl-9"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar código, paciente, doctor..."
          />
        </div>
        <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Todos los estados</option>
          {JOB_STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
        <select className="input" value={doctorId} onChange={(e) => setDoctorId(e.target.value)}>
          <option value="">Todos los doctores</option>
          {store.doctors.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
        <select className="input" value={priority} onChange={(e) => setPriority(e.target.value)}>
          <option value="">Todas las prioridades</option>
          {PRIORITIES.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>
      </div>

      {/* Mobile cards */}
      <div className="space-y-3 md:hidden">
        {jobs.length === 0 && (
          <div className="card px-4 py-10 text-center text-sm text-slate-400">
            No hay trabajos con esos filtros
          </div>
        )}
        {jobs.map((job) => {
          const doctor = store.doctors.find((d) => d.id === job.doctorId);
          const type = store.workTypes.find((t) => t.id === job.workTypeId);
          return (
            <div
              key={job.id}
              className={`card p-4 ${isOverdue(job) ? "border-red-200 bg-red-50/30" : ""}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-brand-700">{job.code}</div>
                  <div className="truncate text-base font-semibold text-slate-900">
                    {job.patientName}
                  </div>
                  <div className="mt-0.5 truncate text-xs text-slate-500">
                    {doctor?.name ?? "—"}
                    {doctor?.clinic ? ` · ${doctor.clinic}` : ""}
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <PriorityBadge priority={job.priority} />
                  <div className="mt-1 text-sm font-semibold text-slate-800">
                    {formatCurrency(job.price)}
                  </div>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                <StatusBadge status={job.status} />
                <span>{type?.name ?? "—"}</span>
                <span
                  className={
                    isOverdue(job) ? "font-medium text-red-600" : "text-slate-500"
                  }
                >
                  Entrega: {formatDate(job.dueDate)}
                </span>
              </div>

              {job.toothNumbers && (
                <div className="mt-2 text-xs text-slate-400">Piezas: {job.toothNumbers}</div>
              )}

              <div className="mt-3">
                <label className="mb-1 block text-[11px] font-medium text-slate-500">
                  Cambiar estado
                </label>
                <select
                  className="input py-2 text-sm"
                  value={job.status}
                  onChange={(e) => updateStatus(job, e.target.value)}
                >
                  {JOB_STATUSES.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mt-3 flex gap-2">
                <button
                  className="btn-secondary flex-1 py-2 text-xs"
                  onClick={() => openEdit(job)}
                >
                  <Pencil size={14} />
                  Editar
                </button>
                <button
                  className="btn-secondary flex-1 py-2 text-xs text-red-600"
                  onClick={() => {
                    if (!confirm(`¿Eliminar ${job.code}?`)) return;
                    removeJob(job.id);
                    toast.success("Trabajo eliminado");
                  }}
                >
                  <Trash2 size={14} />
                  Eliminar
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop table */}
      <div className="card hidden overflow-hidden md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Código</th>
                <th className="px-4 py-3 font-medium">Paciente</th>
                <th className="px-4 py-3 font-medium">Doctor</th>
                <th className="px-4 py-3 font-medium">Tipo</th>
                <th className="px-4 py-3 font-medium">Estado</th>
                <th className="px-4 py-3 font-medium">Prioridad</th>
                <th className="px-4 py-3 font-medium">Entrega</th>
                <th className="px-4 py-3 font-medium">Precio</th>
                <th className="px-4 py-3 text-right font-medium">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {jobs.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-slate-400">
                    No hay trabajos con esos filtros
                  </td>
                </tr>
              )}
              {jobs.map((job) => {
                const doctor = store.doctors.find((d) => d.id === job.doctorId);
                const type = store.workTypes.find((t) => t.id === job.workTypeId);
                return (
                  <tr
                    key={job.id}
                    className={`hover:bg-slate-50/80 ${isOverdue(job) ? "bg-red-50/40" : ""}`}
                  >
                    <td className="px-4 py-3 font-medium text-brand-700">{job.code}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{job.patientName}</div>
                      {job.toothNumbers && (
                        <div className="text-xs text-slate-400">Piezas: {job.toothNumbers}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      <div>{doctor?.name}</div>
                      {doctor?.clinic && (
                        <div className="text-xs text-slate-400">{doctor.clinic}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{type?.name}</td>
                    <td className="px-4 py-3">
                      <select
                        className="max-w-[140px] rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs"
                        value={job.status}
                        onChange={(e) => updateStatus(job, e.target.value)}
                      >
                        {JOB_STATUSES.map((s) => (
                          <option key={s.value} value={s.value}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <PriorityBadge priority={job.priority} />
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={
                          isOverdue(job) ? "font-medium text-red-600" : "text-slate-600"
                        }
                      >
                        {formatDate(job.dueDate)}
                      </span>
                    </td>
                    <td className="px-4 py-3">{formatCurrency(job.price)}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <button
                          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
                          onClick={() => openEdit(job)}
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                          onClick={() => {
                            if (!confirm(`¿Eliminar ${job.code}?`)) return;
                            removeJob(job.id);
                            toast.success("Trabajo eliminado");
                          }}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? `Editar ${editing.code}` : "Nuevo trabajo"}
        wide
      >
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Paciente *</label>
              <input
                className="input"
                required
                value={form.patientName}
                onChange={(e) => setForm({ ...form, patientName: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Doctor *</label>
              <select
                className="input"
                required
                value={form.doctorId}
                onChange={(e) => setForm({ ...form, doctorId: e.target.value })}
              >
                <option value="">Seleccionar...</option>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                    {d.clinic ? ` — ${d.clinic}` : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Tipo de trabajo *
              </label>
              <select
                className="input"
                required
                value={form.workTypeId}
                onChange={(e) => onWorkTypeChange(e.target.value)}
              >
                <option value="">Seleccionar...</option>
                {workTypes.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Fecha de entrega
              </label>
              <input
                type="date"
                className="input"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Estado</label>
              <select
                className="input"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                {JOB_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Prioridad</label>
              <select
                className="input"
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
              >
                {PRIORITIES.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Precio</label>
              <input
                type="number"
                min="0"
                className="input"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Piezas dentales
              </label>
              <input
                className="input"
                value={form.toothNumbers}
                onChange={(e) => setForm({ ...form, toothNumbers: e.target.value })}
                placeholder="Ej: 16, 17"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Color / shade</label>
              <input
                className="input"
                value={form.shade}
                onChange={(e) => setForm({ ...form, shade: e.target.value })}
                placeholder="Ej: A2"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Descripción</label>
            <input
              className="input"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Notas</label>
            <textarea
              className="input"
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              className="btn-secondary w-full sm:w-auto"
              onClick={() => setOpen(false)}
            >
              Cancelar
            </button>
            <button type="submit" className="btn-primary w-full sm:w-auto">
              Guardar
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
