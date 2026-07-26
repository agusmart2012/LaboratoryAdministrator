import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type {
  AppNotification,
  Doctor,
  Job,
  StoreData,
  User,
  WorkType,
} from "@/types";
import {
  loadStore,
  nextJobCode,
  pushBrowserNotification,
  saveStore,
} from "@/lib/storage";
import { uid } from "@/lib/utils";

type AppContextValue = {
  store: StoreData;
  user: User | null;
  unreadCount: number;
  register: (name: string, email: string, password: string) => string | null;
  login: (email: string, password: string) => string | null;
  logout: () => void;
  upsertDoctor: (data: Partial<Doctor> & { name: string }, id?: string) => void;
  removeDoctor: (id: string) => string;
  upsertWorkType: (data: Partial<WorkType> & { name: string }, id?: string) => string | null;
  removeWorkType: (id: string) => string;
  upsertJob: (
    data: {
      patientName: string;
      doctorId: string;
      workTypeId: string;
      description?: string;
      status?: string;
      priority?: string;
      dueDate?: string | null;
      price?: number | null;
      toothNumbers?: string;
      shade?: string;
      notes?: string;
    },
    id?: string
  ) => string | null;
  removeJob: (id: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  addNotification: (
    n: Omit<AppNotification, "id" | "createdAt" | "read"> & { read?: boolean }
  ) => void;
  checkDueJobs: () => void;
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [store, setStore] = useState<StoreData>(() => loadStore());

  useEffect(() => {
    const onStorage = () => setStore(loadStore());
    window.addEventListener("labadmin-store", onStorage);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("labadmin-store", onStorage);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const commit = useCallback((updater: (prev: StoreData) => StoreData) => {
    setStore((prev) => {
      const next = updater(prev);
      saveStore(next);
      return next;
    });
  }, []);

  const user = useMemo(
    () => store.users.find((u) => u.id === store.sessionUserId) ?? null,
    [store]
  );

  const unreadCount = useMemo(
    () =>
      store.notifications.filter(
        (n) => !n.read && (!n.userId || n.userId === store.sessionUserId)
      ).length,
    [store]
  );

  const addNotification = useCallback(
    (n: Omit<AppNotification, "id" | "createdAt" | "read"> & { read?: boolean }) => {
      const item: AppNotification = {
        id: uid("notif"),
        title: n.title,
        message: n.message,
        type: n.type,
        link: n.link,
        userId: n.userId,
        read: n.read ?? false,
        createdAt: new Date().toISOString(),
      };
      commit((prev) => ({
        ...prev,
        notifications: [item, ...prev.notifications].slice(0, 200),
      }));
      pushBrowserNotification(item.title, item.message);
    },
    [commit]
  );

  const register = useCallback(
    (name: string, email: string, password: string) => {
      const normalized = email.trim().toLowerCase();
      if (store.users.some((u) => u.email === normalized)) {
        return "Ya existe una cuenta con ese email";
      }
      if (password.length < 6) return "La contraseña debe tener al menos 6 caracteres";
      if (name.trim().length < 2) return "El nombre es demasiado corto";

      const newUser: User = {
        id: uid("user"),
        name: name.trim(),
        email: normalized,
        password,
        role: store.users.length === 0 ? "admin" : "user",
        createdAt: new Date().toISOString(),
      };

      commit((prev) => ({
        ...prev,
        users: [...prev.users, newUser],
        sessionUserId: newUser.id,
        notifications: [
          {
            id: uid("notif"),
            title: "Cuenta creada",
            message: `Bienvenido/a ${newUser.name}. Empezá agregando tipos de trabajo y doctores.`,
            type: "SUCCESS",
            read: false,
            link: "/",
            userId: newUser.id,
            createdAt: new Date().toISOString(),
          },
          ...prev.notifications,
        ],
      }));
      return null;
    },
    [commit, store.users]
  );

  const login = useCallback(
    (email: string, password: string) => {
      const normalized = email.trim().toLowerCase();
      const found = store.users.find(
        (u) => u.email === normalized && u.password === password
      );
      if (!found) return "Email o contraseña incorrectos";
      commit((prev) => ({ ...prev, sessionUserId: found.id }));
      return null;
    },
    [commit, store.users]
  );

  const logout = useCallback(() => {
    commit((prev) => ({ ...prev, sessionUserId: null }));
  }, [commit]);

  const upsertDoctor = useCallback(
    (data: Partial<Doctor> & { name: string }, id?: string) => {
      commit((prev) => {
        if (id) {
          return {
            ...prev,
            doctors: prev.doctors.map((d) =>
              d.id === id
                ? {
                    ...d,
                    name: data.name.trim(),
                    email: data.email?.trim() || undefined,
                    phone: data.phone?.trim() || undefined,
                    clinic: data.clinic?.trim() || undefined,
                    notes: data.notes?.trim() || undefined,
                    active: data.active ?? d.active,
                  }
                : d
            ),
          };
        }
        const doctor: Doctor = {
          id: uid("doc"),
          name: data.name.trim(),
          email: data.email?.trim() || undefined,
          phone: data.phone?.trim() || undefined,
          clinic: data.clinic?.trim() || undefined,
          notes: data.notes?.trim() || undefined,
          active: data.active ?? true,
          createdAt: new Date().toISOString(),
        };
        return { ...prev, doctors: [...prev.doctors, doctor] };
      });
      if (!id) {
        addNotification({
          title: "Doctor agregado",
          message: `Se agregó a ${data.name.trim()}.`,
          type: "SUCCESS",
          link: "/doctores",
          userId: store.sessionUserId ?? undefined,
        });
      }
    },
    [addNotification, commit, store.sessionUserId]
  );

  const removeDoctor = useCallback(
    (id: string) => {
      const hasJobs = store.jobs.some((j) => j.doctorId === id);
      if (hasJobs) {
        commit((prev) => ({
          ...prev,
          doctors: prev.doctors.map((d) => (d.id === id ? { ...d, active: false } : d)),
        }));
        return "Tiene trabajos asociados. Se desactivó.";
      }
      commit((prev) => ({ ...prev, doctors: prev.doctors.filter((d) => d.id !== id) }));
      return "Doctor eliminado";
    },
    [commit, store.jobs]
  );

  const upsertWorkType = useCallback(
    (data: Partial<WorkType> & { name: string }, id?: string) => {
      const name = data.name.trim();
      const duplicate = store.workTypes.find(
        (w) => w.name.toLowerCase() === name.toLowerCase() && w.id !== id
      );
      if (duplicate) return "Ya existe un tipo con ese nombre";

      commit((prev) => {
        if (id) {
          return {
            ...prev,
            workTypes: prev.workTypes.map((w) =>
              w.id === id
                ? {
                    ...w,
                    name,
                    description: data.description?.trim() || undefined,
                    basePrice: data.basePrice ?? null,
                    estimatedDays: data.estimatedDays ?? null,
                    active: data.active ?? w.active,
                  }
                : w
            ),
          };
        }
        const wt: WorkType = {
          id: uid("wt"),
          name,
          description: data.description?.trim() || undefined,
          basePrice: data.basePrice ?? null,
          estimatedDays: data.estimatedDays ?? null,
          active: data.active ?? true,
          createdAt: new Date().toISOString(),
        };
        return { ...prev, workTypes: [...prev.workTypes, wt] };
      });

      if (!id) {
        addNotification({
          title: "Tipo de trabajo agregado",
          message: `Se agregó "${name}".`,
          type: "SUCCESS",
          link: "/tipos",
          userId: store.sessionUserId ?? undefined,
        });
      }
      return null;
    },
    [addNotification, commit, store.sessionUserId, store.workTypes]
  );

  const removeWorkType = useCallback(
    (id: string) => {
      const hasJobs = store.jobs.some((j) => j.workTypeId === id);
      if (hasJobs) {
        commit((prev) => ({
          ...prev,
          workTypes: prev.workTypes.map((w) =>
            w.id === id ? { ...w, active: false } : w
          ),
        }));
        return "Tiene trabajos asociados. Se desactivó.";
      }
      commit((prev) => ({
        ...prev,
        workTypes: prev.workTypes.filter((w) => w.id !== id),
      }));
      return "Tipo eliminado";
    },
    [commit, store.jobs]
  );

  const upsertJob = useCallback(
    (
      data: {
        patientName: string;
        doctorId: string;
        workTypeId: string;
        description?: string;
        status?: string;
        priority?: string;
        dueDate?: string | null;
        price?: number | null;
        toothNumbers?: string;
        shade?: string;
        notes?: string;
      },
      id?: string
    ) => {
      if (!data.patientName.trim() || !data.doctorId || !data.workTypeId) {
        return "Paciente, doctor y tipo son obligatorios";
      }

      const wt = store.workTypes.find((w) => w.id === data.workTypeId);
      let dueDate = data.dueDate;
      if (!dueDate && !id && wt?.estimatedDays) {
        const d = new Date();
        d.setDate(d.getDate() + wt.estimatedDays);
        dueDate = d.toISOString();
      }

      if (id) {
        const existing = store.jobs.find((j) => j.id === id);
        commit((prev) => ({
          ...prev,
          jobs: prev.jobs.map((j) =>
            j.id === id
              ? {
                  ...j,
                  patientName: data.patientName.trim(),
                  doctorId: data.doctorId,
                  workTypeId: data.workTypeId,
                  description: data.description?.trim() || undefined,
                  status: data.status || j.status,
                  priority: data.priority || j.priority,
                  dueDate: dueDate ?? null,
                  price: data.price ?? null,
                  toothNumbers: data.toothNumbers?.trim() || undefined,
                  shade: data.shade?.trim() || undefined,
                  notes: data.notes?.trim() || undefined,
                  deliveredAt:
                    (data.status || j.status) === "ENTREGADO"
                      ? j.deliveredAt || new Date().toISOString()
                      : null,
                }
              : j
          ),
        }));
        if (existing && data.status && existing.status !== data.status) {
          addNotification({
            title: `Estado actualizado: ${existing.code}`,
            message: `${data.patientName} pasó de ${existing.status} a ${data.status}`,
            type: data.status === "ENTREGADO" ? "SUCCESS" : "INFO",
            link: "/trabajos",
            userId: store.sessionUserId ?? undefined,
          });
        }
        return null;
      }

      const job: Job = {
        id: uid("job"),
        code: nextJobCode(store.jobs),
        patientName: data.patientName.trim(),
        doctorId: data.doctorId,
        workTypeId: data.workTypeId,
        description: data.description?.trim() || undefined,
        status: data.status || "PENDIENTE",
        priority: data.priority || "NORMAL",
        receivedAt: new Date().toISOString(),
        dueDate: dueDate ?? null,
        price: data.price ?? wt?.basePrice ?? null,
        toothNumbers: data.toothNumbers?.trim() || undefined,
        shade: data.shade?.trim() || undefined,
        notes: data.notes?.trim() || undefined,
        createdAt: new Date().toISOString(),
      };

      commit((prev) => ({ ...prev, jobs: [job, ...prev.jobs] }));
      const doctor = store.doctors.find((d) => d.id === job.doctorId);
      addNotification({
        title: `Nuevo trabajo ${job.code}`,
        message: `${job.patientName} — ${wt?.name ?? "Trabajo"} para ${doctor?.name ?? "doctor"}`,
        type: job.priority === "URGENTE" ? "WARNING" : "INFO",
        link: "/trabajos",
        userId: store.sessionUserId ?? undefined,
      });
      return null;
    },
    [addNotification, commit, store.doctors, store.jobs, store.sessionUserId, store.workTypes]
  );

  const removeJob = useCallback(
    (id: string) => {
      commit((prev) => ({ ...prev, jobs: prev.jobs.filter((j) => j.id !== id) }));
    },
    [commit]
  );

  const markNotificationRead = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) =>
          n.id === id ? { ...n, read: true } : n
        ),
      }));
    },
    [commit]
  );

  const markAllNotificationsRead = useCallback(() => {
    commit((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        !n.userId || n.userId === prev.sessionUserId ? { ...n, read: true } : n
      ),
    }));
  }, [commit]);

  const checkDueJobs = useCallback(() => {
    const now = new Date();
    const inTwoDays = new Date();
    inTwoDays.setDate(inTwoDays.getDate() + 2);
    const recent = new Set(
      store.notifications
        .filter((n) => Date.now() - new Date(n.createdAt).getTime() < 12 * 60 * 60 * 1000)
        .map((n) => `${n.title}|${n.message}`)
    );

    for (const job of store.jobs) {
      if (["ENTREGADO", "CANCELADO"].includes(job.status) || !job.dueDate) continue;
      const due = new Date(job.dueDate);
      const wt = store.workTypes.find((w) => w.id === job.workTypeId);
      const doctor = store.doctors.find((d) => d.id === job.doctorId);

      if (due < now) {
        const title = `Trabajo vencido: ${job.code}`;
        const message = `${job.patientName} (${wt?.name ?? "trabajo"}) para ${doctor?.name ?? "doctor"} venció.`;
        if (!recent.has(`${title}|${message}`)) {
          addNotification({
            title,
            message,
            type: "DANGER",
            link: "/trabajos",
            userId: store.sessionUserId ?? undefined,
          });
        }
      } else if (due <= inTwoDays) {
        const title = `Entrega próxima: ${job.code}`;
        const message = `${job.patientName} (${wt?.name ?? "trabajo"}) vence pronto.`;
        if (!recent.has(`${title}|${message}`)) {
          addNotification({
            title,
            message,
            type: "WARNING",
            link: "/trabajos",
            userId: store.sessionUserId ?? undefined,
          });
        }
      }
    }
  }, [addNotification, store]);

  const value: AppContextValue = {
    store,
    user,
    unreadCount,
    register,
    login,
    logout,
    upsertDoctor,
    removeDoctor,
    upsertWorkType,
    removeWorkType,
    upsertJob,
    removeJob,
    markNotificationRead,
    markAllNotificationsRead,
    addNotification,
    checkDueJobs,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
