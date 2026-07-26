import { FormEvent, useMemo, useState } from "react";
import { Download, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Modal } from "@/components/Modal";
import { useApp } from "@/context/AppContext";
import { exportWorkTypesExcel } from "@/lib/excel";
import { formatCurrency } from "@/lib/utils";
import type { WorkType } from "@/types";

const empty = {
  name: "",
  description: "",
  basePrice: "",
  estimatedDays: "",
  active: true,
};

export default function Tipos() {
  const { store, upsertWorkType, removeWorkType } = useApp();
  const [q, setQ] = useState("");
  const [showInactive, setShowInactive] = useState(false);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<WorkType | null>(null);
  const [form, setForm] = useState(empty);

  const list = useMemo(() => {
    return store.workTypes
      .filter((t) => (showInactive ? true : t.active))
      .filter((t) => {
        if (!q.trim()) return true;
        const s = q.toLowerCase();
        return [t.name, t.description].some((v) => (v || "").toLowerCase().includes(s));
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [store.workTypes, q, showInactive]);

  function openCreate() {
    setEditing(null);
    setForm(empty);
    setOpen(true);
  }

  function openEdit(t: WorkType) {
    setEditing(t);
    setForm({
      name: t.name,
      description: t.description || "",
      basePrice: t.basePrice != null ? String(t.basePrice) : "",
      estimatedDays: t.estimatedDays != null ? String(t.estimatedDays) : "",
      active: t.active,
    });
    setOpen(true);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const err = upsertWorkType(
      {
        name: form.name,
        description: form.description,
        basePrice: form.basePrice ? Number(form.basePrice) : null,
        estimatedDays: form.estimatedDays ? Number(form.estimatedDays) : null,
        active: form.active,
      },
      editing?.id
    );
    if (err) {
      toast.error(err);
      return;
    }
    toast.success(editing ? "Tipo actualizado" : "Tipo agregado");
    setOpen(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Tipos de trabajo</h1>
          <p className="mt-1 text-sm text-slate-500">
            Catálogo vacío al inicio: los agregás vos manualmente
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            className="btn-secondary"
            onClick={() => exportWorkTypesExcel(store.workTypes, store.jobs)}
          >
            <Download size={16} />
            Exportar Excel
          </button>
          <button className="btn-primary" onClick={openCreate}>
            <Plus size={16} />
            Agregar tipo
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
            placeholder="Buscar tipo de trabajo..."
          />
        </div>
        <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600">
          <input
            type="checkbox"
            checked={showInactive}
            onChange={(e) => setShowInactive(e.target.checked)}
          />
          Incluir inactivos
        </label>
      </div>

      {list.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-12 text-center">
          <p className="font-medium text-slate-700">Todavía no hay tipos de trabajo</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
            Agregá manualmente cada tipo que uses (corona, carilla, prótesis, etc.).
          </p>
          <button className="btn-primary mt-4" onClick={openCreate}>
            <Plus size={16} />
            Agregar mi primer tipo
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((t) => (
            <div
              key={t.id}
              className={`card p-5 ${t.active ? "" : "opacity-70"}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-slate-900">{t.name}</h3>
                  <p className="mt-1 line-clamp-2 text-sm text-slate-500">
                    {t.description || "Sin descripción"}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <button
                    className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
                    onClick={() => openEdit(t)}
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                    onClick={() => {
                      if (!confirm(`¿Eliminar o desactivar "${t.name}"?`)) return;
                      toast.message(removeWorkType(t.id));
                    }}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2 text-xs">
                <span className="rounded-lg bg-teal-50 px-2 py-1 font-medium text-teal-700">
                  {formatCurrency(t.basePrice)}
                </span>
                {t.estimatedDays != null && (
                  <span className="rounded-lg bg-slate-100 px-2 py-1 text-slate-600">
                    ~{t.estimatedDays} días
                  </span>
                )}
                <span className="rounded-lg bg-slate-100 px-2 py-1 text-slate-600">
                  {store.jobs.filter((j) => j.workTypeId === t.id).length} trabajos
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "Editar tipo de trabajo" : "Agregar tipo de trabajo"}
      >
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Nombre *</label>
            <input
              className="input"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Ej: Corona de zirconio"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Descripción</label>
            <textarea
              className="input"
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Precio base (ARS)
              </label>
              <input
                type="number"
                min="0"
                className="input"
                value={form.basePrice}
                onChange={(e) => setForm({ ...form, basePrice: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Días estimados
              </label>
              <input
                type="number"
                min="0"
                className="input"
                value={form.estimatedDays}
                onChange={(e) => setForm({ ...form, estimatedDays: e.target.value })}
              />
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm({ ...form, active: e.target.checked })}
            />
            Activo
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn-secondary" onClick={() => setOpen(false)}>
              Cancelar
            </button>
            <button type="submit" className="btn-primary">
              Guardar
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
