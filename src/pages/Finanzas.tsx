import { FormEvent, useMemo, useState } from "react";
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Download,
  Pencil,
  Plus,
  Search,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { Modal } from "@/components/Modal";
import { useApp } from "@/context/AppContext";
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  getPaymentMethodLabel,
  getTransactionCategoryLabel,
} from "@/lib/constants";
import { exportTransactionsExcel } from "@/lib/excel";
import { formatCurrency, formatDate, todayISO } from "@/lib/utils";
import type { Transaction, TransactionKind } from "@/types";

const emptyForm = {
  kind: "income" as TransactionKind,
  amount: "",
  category: "TRABAJOS",
  description: "",
  date: todayISO(),
  paymentMethod: "TRANSFERENCIA",
  notes: "",
  jobId: "",
  doctorId: "",
};

function monthKey(iso: string) {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default function Finanzas() {
  const { store, upsertTransaction, removeTransaction } = useApp();
  const [tab, setTab] = useState<"all" | "income" | "expense">("all");
  const [q, setQ] = useState("");
  const [month, setMonth] = useState(() => todayISO().slice(0, 7));
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [form, setForm] = useState(emptyForm);

  const stats = useMemo(() => {
    const list = store.transactions.filter((t) => monthKey(t.date) === month);
    const income = list
      .filter((t) => t.kind === "income")
      .reduce((s, t) => s + t.amount, 0);
    const expense = list
      .filter((t) => t.kind === "expense")
      .reduce((s, t) => s + t.amount, 0);
    return { income, expense, balance: income - expense, count: list.length };
  }, [store.transactions, month]);

  const list = useMemo(() => {
    return store.transactions
      .filter((t) => (month ? monthKey(t.date) === month : true))
      .filter((t) => (tab === "all" ? true : t.kind === tab))
      .filter((t) => {
        if (!q.trim()) return true;
        const s = q.toLowerCase();
        const cat = getTransactionCategoryLabel(t.kind, t.category).toLowerCase();
        const doctor = store.doctors.find((d) => d.id === t.doctorId);
        const job = store.jobs.find((j) => j.id === t.jobId);
        return [
          t.description,
          t.notes,
          cat,
          doctor?.name,
          job?.code,
          job?.patientName,
        ].some((v) => (v || "").toLowerCase().includes(s));
      })
      .sort((a, b) => +new Date(b.date) - +new Date(a.date));
  }, [store.transactions, store.doctors, store.jobs, month, tab, q]);

  const byCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of store.transactions.filter((x) => monthKey(x.date) === month)) {
      if (tab !== "all" && t.kind !== tab) continue;
      const key = `${t.kind}:${t.category}`;
      map.set(key, (map.get(key) || 0) + t.amount);
    }
    return [...map.entries()]
      .map(([key, amount]) => {
        const [kind, category] = key.split(":") as [TransactionKind, string];
        return {
          kind,
          category,
          label: getTransactionCategoryLabel(kind, category),
          amount,
        };
      })
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 6);
  }, [store.transactions, month, tab]);

  function openCreate(kind: TransactionKind = "income") {
    setEditing(null);
    setForm({
      ...emptyForm,
      kind,
      category: kind === "income" ? "TRABAJOS" : "MATERIALES",
      date: todayISO(),
    });
    setOpen(true);
  }

  function openEdit(t: Transaction) {
    setEditing(t);
    setForm({
      kind: t.kind,
      amount: String(t.amount),
      category: t.category,
      description: t.description,
      date: t.date.slice(0, 10),
      paymentMethod: t.paymentMethod || "TRANSFERENCIA",
      notes: t.notes || "",
      jobId: t.jobId || "",
      doctorId: t.doctorId || "",
    });
    setOpen(true);
  }

  function onKindChange(kind: TransactionKind) {
    setForm((f) => ({
      ...f,
      kind,
      category:
        kind === "income"
          ? INCOME_CATEGORIES[0].value
          : EXPENSE_CATEGORIES[0].value,
    }));
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const err = upsertTransaction(
      {
        kind: form.kind,
        amount: Number(form.amount),
        category: form.category,
        description: form.description,
        date: form.date,
        paymentMethod: form.paymentMethod,
        notes: form.notes,
        jobId: form.jobId || undefined,
        doctorId: form.doctorId || undefined,
      },
      editing?.id
    );
    if (err) {
      toast.error(err);
      return;
    }
    toast.success(editing ? "Movimiento actualizado" : "Movimiento registrado");
    setOpen(false);
  }

  const categories =
    form.kind === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const deliverableJobs = store.jobs
    .filter((j) => ["LISTO", "ENTREGADO", "EN_PROCESO"].includes(j.status))
    .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
    .slice(0, 40);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">Finanzas</h1>
          <p className="mt-1 text-sm text-slate-500">
            Administrá ingresos y gastos del laboratorio
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            className="btn-secondary"
            onClick={() =>
              exportTransactionsExcel(
                store.transactions,
                store.doctors,
                store.jobs
              )
            }
          >
            <Download size={16} />
            <span className="hidden xs:inline sm:inline">Excel</span>
          </button>
          <button className="btn-secondary text-emerald-700" onClick={() => openCreate("income")}>
            <ArrowUpCircle size={16} />
            Ingreso
          </button>
          <button className="btn-secondary text-red-700" onClick={() => openCreate("expense")}>
            <ArrowDownCircle size={16} />
            Gasto
          </button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="card p-4">
          <div className="flex items-center gap-2 text-emerald-700">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50">
              <TrendingUp size={18} />
            </div>
            <span className="text-xs font-medium text-slate-500">Ingresos</span>
          </div>
          <div className="mt-2 text-lg font-bold text-emerald-700 sm:text-xl">
            {formatCurrency(stats.income)}
          </div>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-2 text-red-700">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-50">
              <TrendingDown size={18} />
            </div>
            <span className="text-xs font-medium text-slate-500">Gastos</span>
          </div>
          <div className="mt-2 text-lg font-bold text-red-700 sm:text-xl">
            {formatCurrency(stats.expense)}
          </div>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-2 text-teal-700">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50">
              <Wallet size={18} />
            </div>
            <span className="text-xs font-medium text-slate-500">Balance</span>
          </div>
          <div
            className={`mt-2 text-lg font-bold sm:text-xl ${
              stats.balance >= 0 ? "text-teal-700" : "text-red-700"
            }`}
          >
            {formatCurrency(stats.balance)}
          </div>
        </div>
        <div className="card p-4">
          <div className="text-xs font-medium text-slate-500">Movimientos del mes</div>
          <div className="mt-2 text-lg font-bold text-slate-900 sm:text-xl">{stats.count}</div>
          <input
            type="month"
            className="input mt-2 py-1.5 text-xs"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          />
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex rounded-xl border border-slate-200 bg-white p-1">
          {(
            [
              { id: "all", label: "Todos" },
              { id: "income", label: "Ingresos" },
              { id: "expense", label: "Gastos" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition sm:flex-none ${
                tab === t.id
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="relative flex-1">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            className="input pl-9"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar descripción, doctor, trabajo..."
          />
        </div>
      </div>

      {/* Category breakdown */}
      {byCategory.length > 0 && (
        <div className="card p-4">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">Por categoría</h2>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {byCategory.map((c) => (
              <div
                key={`${c.kind}-${c.category}`}
                className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm"
              >
                <div className="min-w-0">
                  <div className="truncate font-medium text-slate-800">{c.label}</div>
                  <div className="text-[11px] text-slate-400">
                    {c.kind === "income" ? "Ingreso" : "Gasto"}
                  </div>
                </div>
                <div
                  className={`ml-2 shrink-0 font-semibold ${
                    c.kind === "income" ? "text-emerald-700" : "text-red-700"
                  }`}
                >
                  {formatCurrency(c.amount)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Mobile cards */}
      <div className="space-y-3 md:hidden">
        {list.length === 0 && (
          <div className="card px-4 py-10 text-center text-sm text-slate-400">
            No hay movimientos este mes. Registrá un ingreso o un gasto.
          </div>
        )}
        {list.map((t) => {
          const doctor = store.doctors.find((d) => d.id === t.doctorId);
          const job = store.jobs.find((j) => j.id === t.jobId);
          return (
            <div key={t.id} className="card p-4">
              <div className="flex items-start gap-3">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                    t.kind === "income"
                      ? "bg-emerald-50 text-emerald-600"
                      : "bg-red-50 text-red-600"
                  }`}
                >
                  {t.kind === "income" ? (
                    <ArrowUpCircle size={20} />
                  ) : (
                    <ArrowDownCircle size={20} />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate font-medium text-slate-900">
                        {t.description}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {getTransactionCategoryLabel(t.kind, t.category)} ·{" "}
                        {formatDate(t.date)}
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
                  {(doctor || job || t.paymentMethod) && (
                    <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] text-slate-500">
                      {doctor && (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5">
                          {doctor.name}
                        </span>
                      )}
                      {job && (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5">
                          {job.code}
                        </span>
                      )}
                      {t.paymentMethod && (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5">
                          {getPaymentMethodLabel(t.paymentMethod)}
                        </span>
                      )}
                    </div>
                  )}
                  <div className="mt-3 flex gap-2">
                    <button
                      className="btn-secondary flex-1 py-1.5 text-xs"
                      onClick={() => openEdit(t)}
                    >
                      <Pencil size={14} />
                      Editar
                    </button>
                    <button
                      className="btn-secondary flex-1 py-1.5 text-xs text-red-600"
                      onClick={() => {
                        if (!confirm("¿Eliminar este movimiento?")) return;
                        removeTransaction(t.id);
                        toast.success("Movimiento eliminado");
                      }}
                    >
                      <Trash2 size={14} />
                      Eliminar
                    </button>
                  </div>
                </div>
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
                <th className="px-4 py-3 font-medium">Fecha</th>
                <th className="px-4 py-3 font-medium">Tipo</th>
                <th className="px-4 py-3 font-medium">Descripción</th>
                <th className="px-4 py-3 font-medium">Categoría</th>
                <th className="px-4 py-3 font-medium">Pago</th>
                <th className="px-4 py-3 font-medium">Relacionado</th>
                <th className="px-4 py-3 font-medium">Monto</th>
                <th className="px-4 py-3 text-right font-medium">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {list.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                    No hay movimientos este mes
                  </td>
                </tr>
              )}
              {list.map((t) => {
                const doctor = store.doctors.find((d) => d.id === t.doctorId);
                const job = store.jobs.find((j) => j.id === t.jobId);
                return (
                  <tr key={t.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3 text-slate-600">{formatDate(t.date)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                          t.kind === "income"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {t.kind === "income" ? (
                          <ArrowUpCircle size={12} />
                        ) : (
                          <ArrowDownCircle size={12} />
                        )}
                        {t.kind === "income" ? "Ingreso" : "Gasto"}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {t.description}
                      {t.notes && (
                        <div className="text-xs font-normal text-slate-400">{t.notes}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {getTransactionCategoryLabel(t.kind, t.category)}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {getPaymentMethodLabel(t.paymentMethod)}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {doctor?.name || job?.code || "—"}
                    </td>
                    <td
                      className={`px-4 py-3 font-semibold ${
                        t.kind === "income" ? "text-emerald-700" : "text-red-700"
                      }`}
                    >
                      {t.kind === "income" ? "+" : "−"}
                      {formatCurrency(t.amount)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <button
                          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
                          onClick={() => openEdit(t)}
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                          onClick={() => {
                            if (!confirm("¿Eliminar este movimiento?")) return;
                            removeTransaction(t.id);
                            toast.success("Movimiento eliminado");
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
        title={editing ? "Editar movimiento" : "Nuevo movimiento"}
        wide
      >
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="flex rounded-xl border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              onClick={() => onKindChange("income")}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium transition ${
                form.kind === "income"
                  ? "bg-emerald-600 text-white shadow"
                  : "text-slate-600"
              }`}
            >
              <ArrowUpCircle size={16} />
              Ingreso
            </button>
            <button
              type="button"
              onClick={() => onKindChange("expense")}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium transition ${
                form.kind === "expense"
                  ? "bg-red-600 text-white shadow"
                  : "text-slate-600"
              }`}
            >
              <ArrowDownCircle size={16} />
              Gasto
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Monto *
              </label>
              <input
                type="number"
                min="1"
                step="1"
                required
                className="input"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                placeholder="0"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Fecha *
              </label>
              <input
                type="date"
                required
                className="input"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Descripción *
            </label>
            <input
              className="input"
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder={
                form.kind === "income"
                  ? "Ej: Cobro corona Dr. Pérez"
                  : "Ej: Compra de yeso y resina"
              }
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Categoría *
              </label>
              <select
                className="input"
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {categories.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Medio de pago
              </label>
              <select
                className="input"
                value={form.paymentMethod}
                onChange={(e) =>
                  setForm({ ...form, paymentMethod: e.target.value })
                }
              >
                {PAYMENT_METHODS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Doctor (opcional)
              </label>
              <select
                className="input"
                value={form.doctorId}
                onChange={(e) => setForm({ ...form, doctorId: e.target.value })}
              >
                <option value="">Sin vincular</option>
                {store.doctors
                  .filter((d) => d.active || d.id === form.doctorId)
                  .map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Trabajo (opcional)
              </label>
              <select
                className="input"
                value={form.jobId}
                onChange={(e) => {
                  const jobId = e.target.value;
                  const job = store.jobs.find((j) => j.id === jobId);
                  setForm((f) => ({
                    ...f,
                    jobId,
                    doctorId: job?.doctorId || f.doctorId,
                    amount:
                      !editing && job?.price != null && !f.amount
                        ? String(job.price)
                        : f.amount,
                    description:
                      !editing && job && !f.description
                        ? `Cobro ${job.code} — ${job.patientName}`
                        : f.description,
                  }));
                }}
              >
                <option value="">Sin vincular</option>
                {deliverableJobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.code} — {j.patientName}
                    {j.price != null ? ` (${formatCurrency(j.price)})` : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Notas</label>
            <textarea
              className="input"
              rows={2}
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
              <Plus size={16} />
              Guardar
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
