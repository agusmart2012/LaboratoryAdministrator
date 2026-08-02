import { FormEvent, useMemo, useState } from "react";
import { Download, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Modal } from "@/components/Modal";
import { useApp } from "@/context/AppContext";
import { exportDoctorsExcel } from "@/lib/excel";
import type { Doctor } from "@/types";

const empty = { name: "", email: "", phone: "", clinic: "", notes: "", active: true };

export default function Doctores() {
  const { store, upsertDoctor, removeDoctor } = useApp();
  const [q, setQ] = useState("");
  const [showInactive, setShowInactive] = useState(false);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Doctor | null>(null);
  const [form, setForm] = useState(empty);

  const list = useMemo(() => {
    return store.doctors
      .filter((d) => (showInactive ? true : d.active))
      .filter((d) => {
        if (!q.trim()) return true;
        const s = q.toLowerCase();
        return [d.name, d.email, d.clinic, d.phone].some((v) =>
          (v || "").toLowerCase().includes(s)
        );
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [store.doctors, q, showInactive]);

  function openCreate() {
    setEditing(null);
    setForm(empty);
    setOpen(true);
  }

  function openEdit(d: Doctor) {
    setEditing(d);
    setForm({
      name: d.name,
      email: d.email || "",
      phone: d.phone || "",
      clinic: d.clinic || "",
      notes: d.notes || "",
      active: d.active,
    });
    setOpen(true);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    upsertDoctor(
      {
        name: form.name,
        email: form.email,
        phone: form.phone,
        clinic: form.clinic,
        notes: form.notes,
        active: form.active,
      },
      editing?.id
    );
    toast.success(editing ? "Doctor actualizado" : "Doctor agregado");
    setOpen(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">Doctores</h1>
          <p className="mt-1 text-sm text-slate-500">
            Administrá el listado de odontólogos y clínicas
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            className="btn-secondary flex-1 sm:flex-none"
            onClick={() => exportDoctorsExcel(store.doctors, store.jobs)}
          >
            <Download size={16} />
            Excel
          </button>
          <button className="btn-primary flex-1 sm:flex-none" onClick={openCreate}>
            <Plus size={16} />
            Agregar
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            className="input pl-9"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar por nombre, clínica, email..."
          />
        </div>
        <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-600">
          <input
            type="checkbox"
            checked={showInactive}
            onChange={(e) => setShowInactive(e.target.checked)}
          />
          Incluir inactivos
        </label>
      </div>

      {/* Mobile cards */}
      <div className="space-y-3 md:hidden">
        {list.length === 0 && (
          <div className="card px-4 py-10 text-center text-sm text-slate-400">
            No hay doctores. Agregá el primero.
          </div>
        )}
        {list.map((d) => {
          const jobCount = store.jobs.filter((j) => j.doctorId === d.id).length;
          return (
            <div key={d.id} className="card p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate font-semibold text-slate-900">{d.name}</div>
                  <div className="mt-0.5 text-xs text-slate-500">
                    {d.clinic || "Sin clínica"}
                  </div>
                </div>
                <span
                  className={
                    d.active
                      ? "shrink-0 text-xs font-medium text-emerald-700"
                      : "shrink-0 text-xs font-medium text-slate-500"
                  }
                >
                  {d.active ? "Activo" : "Inactivo"}
                </span>
              </div>
              <div className="mt-2 space-y-0.5 text-xs text-slate-600">
                {d.email && <div>{d.email}</div>}
                {d.phone && <div>{d.phone}</div>}
                <div className="text-slate-400">{jobCount} trabajo(s)</div>
              </div>
              <div className="mt-3 flex gap-2">
                <button
                  className="btn-secondary flex-1 py-2 text-xs"
                  onClick={() => openEdit(d)}
                >
                  <Pencil size={14} />
                  Editar
                </button>
                <button
                  className="btn-secondary flex-1 py-2 text-xs text-red-600"
                  onClick={() => {
                    if (!confirm(`¿Eliminar o desactivar a ${d.name}?`)) return;
                    toast.message(removeDoctor(d.id));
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
                <th className="px-5 py-3 font-medium">Nombre</th>
                <th className="px-5 py-3 font-medium">Clínica</th>
                <th className="px-5 py-3 font-medium">Contacto</th>
                <th className="px-5 py-3 font-medium">Trabajos</th>
                <th className="px-5 py-3 font-medium">Estado</th>
                <th className="px-5 py-3 text-right font-medium">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {list.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-slate-400">
                    No hay doctores. Agregá el primero.
                  </td>
                </tr>
              )}
              {list.map((d) => (
                <tr key={d.id} className="hover:bg-slate-50/80">
                  <td className="px-5 py-3 font-medium text-slate-900">{d.name}</td>
                  <td className="px-5 py-3 text-slate-600">{d.clinic || "—"}</td>
                  <td className="px-5 py-3 text-slate-600">
                    <div>{d.email || "—"}</div>
                    <div className="text-xs text-slate-400">{d.phone || ""}</div>
                  </td>
                  <td className="px-5 py-3">
                    {store.jobs.filter((j) => j.doctorId === d.id).length}
                  </td>
                  <td className="px-5 py-3">
                    <span
                      className={
                        d.active
                          ? "text-xs font-medium text-emerald-700"
                          : "text-xs font-medium text-slate-500"
                      }
                    >
                      {d.active ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex justify-end gap-1">
                      <button
                        className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
                        onClick={() => openEdit(d)}
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                        onClick={() => {
                          if (!confirm(`¿Eliminar o desactivar a ${d.name}?`)) return;
                          toast.message(removeDoctor(d.id));
                        }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "Editar doctor" : "Agregar doctor"}
      >
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Nombre *</label>
            <input
              className="input"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Email</label>
              <input
                type="email"
                className="input"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Teléfono</label>
              <input
                className="input"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Clínica</label>
            <input
              className="input"
              value={form.clinic}
              onChange={(e) => setForm({ ...form, clinic: e.target.value })}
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
          <label className="inline-flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm({ ...form, active: e.target.checked })}
            />
            Activo
          </label>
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
