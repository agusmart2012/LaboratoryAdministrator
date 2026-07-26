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

export function getStatus(status: string) {
  return JOB_STATUSES.find((s) => s.value === status) ?? JOB_STATUSES[0];
}

export function getPriority(priority: string) {
  return PRIORITIES.find((p) => p.value === priority) ?? PRIORITIES[1];
}
