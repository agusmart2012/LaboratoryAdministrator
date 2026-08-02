import * as XLSX from "xlsx";
import { getPaymentMethodLabel, getTransactionCategoryLabel } from "./constants";
import { formatDate } from "./utils";
import type { Doctor, Job, Transaction, WorkType } from "@/types";

function download(rows: Record<string, string | number>[], filename: string, sheet: string) {
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheet);
  const keys = rows[0] ? Object.keys(rows[0]) : [];
  ws["!cols"] = keys.map((k) => ({
    wch: Math.min(
      Math.max(k.length, ...rows.map((r) => String(r[k] ?? "").length)) + 2,
      40
    ),
  }));
  XLSX.writeFile(wb, `${filename}-${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export function exportJobsExcel(
  jobs: Job[],
  doctors: Doctor[],
  workTypes: WorkType[]
) {
  const doctorMap = Object.fromEntries(doctors.map((d) => [d.id, d]));
  const typeMap = Object.fromEntries(workTypes.map((t) => [t.id, t]));

  download(
    jobs.map((j) => ({
      Codigo: j.code,
      Paciente: j.patientName,
      Doctor: doctorMap[j.doctorId]?.name ?? "",
      Clinica: doctorMap[j.doctorId]?.clinic ?? "",
      "Tipo de trabajo": typeMap[j.workTypeId]?.name ?? "",
      Estado: j.status,
      Prioridad: j.priority,
      "Fecha ingreso": formatDate(j.receivedAt),
      "Fecha entrega": formatDate(j.dueDate),
      Precio: j.price ?? "",
      Piezas: j.toothNumbers ?? "",
      Color: j.shade ?? "",
      Descripcion: j.description ?? "",
      Notas: j.notes ?? "",
    })),
    "trabajos",
    "Trabajos"
  );
}

export function exportDoctorsExcel(doctors: Doctor[], jobs: Job[]) {
  download(
    doctors.map((d) => ({
      Nombre: d.name,
      Email: d.email ?? "",
      Telefono: d.phone ?? "",
      Clinica: d.clinic ?? "",
      Notas: d.notes ?? "",
      Activo: d.active ? "Sí" : "No",
      "Cant. trabajos": jobs.filter((j) => j.doctorId === d.id).length,
      "Fecha alta": formatDate(d.createdAt),
    })),
    "doctores",
    "Doctores"
  );
}

export function exportWorkTypesExcel(workTypes: WorkType[], jobs: Job[]) {
  download(
    workTypes.map((t) => ({
      Nombre: t.name,
      Descripcion: t.description ?? "",
      "Precio base": t.basePrice ?? "",
      "Días estimados": t.estimatedDays ?? "",
      Activo: t.active ? "Sí" : "No",
      "Cant. trabajos": jobs.filter((j) => j.workTypeId === t.id).length,
    })),
    "tipos-trabajo",
    "Tipos"
  );
}

export function exportTransactionsExcel(
  transactions: Transaction[],
  doctors: Doctor[],
  jobs: Job[]
) {
  const doctorMap = Object.fromEntries(doctors.map((d) => [d.id, d]));
  const jobMap = Object.fromEntries(jobs.map((j) => [j.id, j]));

  download(
    transactions.map((t) => ({
      Tipo: t.kind === "income" ? "Ingreso" : "Gasto",
      Fecha: formatDate(t.date),
      Monto: t.amount,
      Categoria: getTransactionCategoryLabel(t.kind, t.category),
      Descripcion: t.description,
      "Medio de pago": getPaymentMethodLabel(t.paymentMethod),
      Doctor: t.doctorId ? doctorMap[t.doctorId]?.name ?? "" : "",
      Trabajo: t.jobId ? jobMap[t.jobId]?.code ?? "" : "",
      Notas: t.notes ?? "",
    })),
    "finanzas",
    "Movimientos"
  );
}
