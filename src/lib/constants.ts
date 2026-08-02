export const JOB_STATUSES = [
  { value: "PENDIENTE", label: "Pendiente", className: "bg-amber-100 text-amber-800 border-amber-200" },
  { value: "EN_PROCESO", label: "En proceso", className: "bg-blue-100 text-blue-800 border-blue-200" },
  { value: "CONTROL_CALIDAD", label: "Control de calidad", className: "bg-purple-100 text-purple-800 border-purple-200" },
  { value: "LISTO", label: "Listo", className: "bg-emerald-100 text-emerald-800 border-emerald-200" },
  { value: "ENTREGADO", label: "Entregado", className: "bg-slate-100 text-slate-700 border-slate-200" },
  { value: "CANCELADO", label: "Cancelado", className: "bg-red-100 text-red-800 border-red-200" },
] as const;

export const PRIORITIES = [
  { value: "BAJA", label: "Baja", className: "bg-slate-100 text-slate-600" },
  { value: "NORMAL", label: "Normal", className: "bg-sky-100 text-sky-700" },
  { value: "ALTA", label: "Alta", className: "bg-orange-100 text-orange-700" },
  { value: "URGENTE", label: "Urgente", className: "bg-red-100 text-red-700" },
] as const;

export const INCOME_CATEGORIES = [
  { value: "TRABAJOS", label: "Cobros de trabajos" },
  { value: "DOCTORES", label: "Pagos de doctores" },
  { value: "ADELANTOS", label: "Adelantos" },
  { value: "OTROS_INGRESOS", label: "Otros ingresos" },
] as const;

export const EXPENSE_CATEGORIES = [
  { value: "MATERIALES", label: "Materiales" },
  { value: "EQUIPOS", label: "Equipos / mantenimiento" },
  { value: "SERVICIOS", label: "Servicios (luz, gas, internet)" },
  { value: "ALQUILER", label: "Alquiler" },
  { value: "PERSONAL", label: "Personal / sueldos" },
  { value: "TRANSPORTE", label: "Transporte / envíos" },
  { value: "IMPUESTOS", label: "Impuestos" },
  { value: "OTROS_GASTOS", label: "Otros gastos" },
] as const;

export const PAYMENT_METHODS = [
  { value: "EFECTIVO", label: "Efectivo" },
  { value: "TRANSFERENCIA", label: "Transferencia" },
  { value: "TARJETA", label: "Tarjeta" },
  { value: "CHEQUE", label: "Cheque" },
  { value: "MERCADOPAGO", label: "Mercado Pago" },
  { value: "OTRO", label: "Otro" },
] as const;

export function getStatus(status: string) {
  return JOB_STATUSES.find((s) => s.value === status) ?? JOB_STATUSES[0];
}

export function getPriority(priority: string) {
  return PRIORITIES.find((p) => p.value === priority) ?? PRIORITIES[1];
}

export function getIncomeCategory(value: string) {
  return INCOME_CATEGORIES.find((c) => c.value === value) ?? INCOME_CATEGORIES[INCOME_CATEGORIES.length - 1];
}

export function getExpenseCategory(value: string) {
  return EXPENSE_CATEGORIES.find((c) => c.value === value) ?? EXPENSE_CATEGORIES[EXPENSE_CATEGORIES.length - 1];
}

export function getTransactionCategoryLabel(kind: "income" | "expense", value: string) {
  if (kind === "income") return getIncomeCategory(value).label;
  return getExpenseCategory(value).label;
}

export function getPaymentMethodLabel(value?: string) {
  if (!value) return "—";
  return PAYMENT_METHODS.find((p) => p.value === value)?.label ?? value;
}
