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
  Transaction,
  TransactionKind,
  User,
  WorkType,
} from "@/types";
import {
  claimUnassignedData,
  loadStore,
  nextJobCode,
  pushBrowserNotification,
  saveStore,
} from "@/lib/storage";
import { uid } from "@/lib/utils";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import {
  isGoogleClientConfigured,
  signInWithGooglePopup,
  type GoogleProfile,
} from "@/lib/googleAuth";

type AppContextValue = {
  store: StoreData;
  user: User | null;
  unreadCount: number;
  authReady: boolean;
  googleSignInAvailable: boolean;
  register: (name: string, email: string, password: string) => string | null;
  login: (email: string, password: string) => string | null;
  /** Returns error message, or null on success. redirecting=true when browser leaves for OAuth. */
  loginWithGoogle: () => Promise<{ error: string | null; redirecting?: boolean }>;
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
  upsertTransaction: (
    data: {
      kind: TransactionKind;
      amount: number;
      category: string;
      description: string;
      date: string;
      paymentMethod?: string;
      notes?: string;
      jobId?: string;
      doctorId?: string;
    },
    id?: string
  ) => string | null;
  removeTransaction: (id: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  addNotification: (
    n: Omit<AppNotification, "id" | "createdAt" | "read"> & { read?: boolean }
  ) => void;
  checkDueJobs: () => void;
};

const AppContext = createContext<AppContextValue | null>(null);

function scopeStore(full: StoreData): StoreData {
  const uidSession = full.sessionUserId;
  if (!uidSession) {
    return {
      ...full,
      doctors: [],
      workTypes: [],
      jobs: [],
      transactions: [],
      notifications: [],
    };
  }
  return {
    ...full,
    doctors: full.doctors.filter((d) => d.userId === uidSession),
    workTypes: full.workTypes.filter((w) => w.userId === uidSession),
    jobs: full.jobs.filter((j) => j.userId === uidSession),
    transactions: (full.transactions || []).filter((t) => t.userId === uidSession),
    notifications: full.notifications.filter(
      (n) => !n.userId || n.userId === uidSession
    ),
  };
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [fullStore, setFullStore] = useState<StoreData>(() => loadStore());
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured);

  useEffect(() => {
    const onStorage = () => setFullStore(loadStore());
    window.addEventListener("labadmin-store", onStorage);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("labadmin-store", onStorage);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const commit = useCallback((updater: (prev: StoreData) => StoreData) => {
    setFullStore((prev) => {
      const next = updater(prev);
      saveStore(next);
      return next;
    });
  }, []);

  const applyGoogleProfile = useCallback(
    (profile: GoogleProfile) => {
      const email = profile.email.trim().toLowerCase();
      if (!email) return null;

      let resultId: string | null = null;

      commit((prev) => {
        const existing = prev.users.find(
          (u) =>
            u.email === email ||
            (profile.googleId && u.googleId === profile.googleId)
        );

        if (existing) {
          resultId = existing.id;
          const nextUser: User = {
            ...existing,
            name: profile.name || existing.name,
            provider: "google",
            googleId: profile.googleId || existing.googleId,
            avatarUrl: profile.avatarUrl || existing.avatarUrl,
            email,
          };
          const unchanged =
            prev.sessionUserId === existing.id &&
            existing.name === nextUser.name &&
            existing.googleId === nextUser.googleId &&
            existing.avatarUrl === nextUser.avatarUrl &&
            existing.email === nextUser.email &&
            existing.provider === "google";
          if (unchanged) return prev;

          return {
            ...prev,
            users: prev.users.map((u) => (u.id === existing.id ? nextUser : u)),
            sessionUserId: existing.id,
          };
        }

        const newUser: User = {
          id: uid("user"),
          name: profile.name.trim() || email.split("@")[0],
          email,
          provider: "google",
          googleId: profile.googleId,
          avatarUrl: profile.avatarUrl,
          role: prev.users.length === 0 ? "admin" : "user",
          createdAt: new Date().toISOString(),
        };
        resultId = newUser.id;

        let next: StoreData = {
          ...prev,
          users: [...prev.users, newUser],
          sessionUserId: newUser.id,
          notifications: [
            {
              id: uid("notif"),
              title: "Cuenta creada con Google",
              message: `Bienvenido/a ${newUser.name}. Tus datos quedan solo en tu cuenta.`,
              type: "SUCCESS",
              read: false,
              link: "/",
              userId: newUser.id,
              createdAt: new Date().toISOString(),
            },
            ...prev.notifications,
          ],
        };

        if (prev.users.length === 0) {
          next = claimUnassignedData(next, newUser.id);
        }
        return next;
      });

      return resultId;
    },
    [commit]
  );

  // Sync Supabase session → local multi-tenant user store
  useEffect(() => {
    if (!supabase) {
      setAuthReady(true);
      return;
    }

    let mounted = true;

    async function syncSession() {
      try {
        const { data } = await supabase!.auth.getSession();
        const session = data.session;
        if (session?.user && mounted) {
          const u = session.user;
          applyGoogleProfile({
            email: (u.email || "").toLowerCase(),
            name:
              (u.user_metadata?.full_name as string) ||
              (u.user_metadata?.name as string) ||
              (u.email || "").split("@")[0],
            googleId: u.id,
            avatarUrl: (u.user_metadata?.avatar_url as string) || undefined,
          });
        }
      } finally {
        if (mounted) setAuthReady(true);
      }
    }

    void syncSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      if (session?.user && (event === "SIGNED_IN" || event === "TOKEN_REFRESHED" || event === "USER_UPDATED")) {
        const u = session.user;
        applyGoogleProfile({
          email: (u.email || "").toLowerCase(),
          name:
            (u.user_metadata?.full_name as string) ||
            (u.user_metadata?.name as string) ||
            (u.email || "").split("@")[0],
          googleId: u.id,
          avatarUrl: (u.user_metadata?.avatar_url as string) || undefined,
        });
      }
      if (event === "SIGNED_OUT") {
        commit((prev) => ({ ...prev, sessionUserId: null }));
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [applyGoogleProfile, commit]);

  const store = useMemo(() => scopeStore(fullStore), [fullStore]);

  const user = useMemo(
    () => fullStore.users.find((u) => u.id === fullStore.sessionUserId) ?? null,
    [fullStore]
  );

  const unreadCount = useMemo(
    () => store.notifications.filter((n) => !n.read).length,
    [store.notifications]
  );

  const googleSignInAvailable = isSupabaseConfigured || isGoogleClientConfigured;

  const addNotification = useCallback(
    (n: Omit<AppNotification, "id" | "createdAt" | "read"> & { read?: boolean }) => {
      const item: AppNotification = {
        id: uid("notif"),
        title: n.title,
        message: n.message,
        type: n.type,
        link: n.link,
        userId: n.userId ?? fullStore.sessionUserId ?? undefined,
        read: n.read ?? false,
        createdAt: new Date().toISOString(),
      };
      commit((prev) => ({
        ...prev,
        notifications: [item, ...prev.notifications].slice(0, 200),
      }));
      pushBrowserNotification(item.title, item.message);
    },
    [commit, fullStore.sessionUserId]
  );

  const register = useCallback(
    (name: string, email: string, password: string) => {
      const normalized = email.trim().toLowerCase();
      if (fullStore.users.some((u) => u.email === normalized)) {
        return "Ya existe una cuenta con ese email";
      }
      if (password.length < 6) return "La contraseña debe tener al menos 6 caracteres";
      if (name.trim().length < 2) return "El nombre es demasiado corto";

      const newUser: User = {
        id: uid("user"),
        name: name.trim(),
        email: normalized,
        password,
        provider: "local",
        role: fullStore.users.length === 0 ? "admin" : "user",
        createdAt: new Date().toISOString(),
      };

      commit((prev) => {
        let next: StoreData = {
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
        };
        if (prev.users.length === 0) {
          next = claimUnassignedData(next, newUser.id);
        }
        return next;
      });
      return null;
    },
    [commit, fullStore.users]
  );

  const login = useCallback(
    (email: string, password: string) => {
      const normalized = email.trim().toLowerCase();
      const found = fullStore.users.find(
        (u) => u.email === normalized && u.provider === "local" && u.password === password
      );
      if (!found) {
        const googleOnly = fullStore.users.find(
          (u) => u.email === normalized && u.provider === "google"
        );
        if (googleOnly) {
          return "Esta cuenta usa Google. Entrá con el botón Continuar con Google.";
        }
        return "Email o contraseña incorrectos";
      }
      commit((prev) => ({ ...prev, sessionUserId: found.id }));
      return null;
    },
    [commit, fullStore.users]
  );

  const loginWithGoogle = useCallback(async () => {
    try {
      if (isSupabaseConfigured && supabase) {
        const redirectTo = `${window.location.origin}/login`;
        const { error } = await supabase.auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo,
            queryParams: { access_type: "offline", prompt: "select_account" },
          },
        });
        if (error) return { error: error.message };
        return { error: null, redirecting: true };
      }

      if (isGoogleClientConfigured) {
        const profile = await signInWithGooglePopup();
        applyGoogleProfile(profile);
        return { error: null };
      }

      return {
        error:
          "Configurá Google: VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY (con proveedor Google) o VITE_GOOGLE_CLIENT_ID.",
      };
    } catch (e) {
      return {
        error: e instanceof Error ? e.message : "Error al iniciar sesión con Google",
      };
    }
  }, [applyGoogleProfile]);

  const logout = useCallback(() => {
    commit((prev) => ({ ...prev, sessionUserId: null }));
    if (supabase) {
      void supabase.auth.signOut();
    }
  }, [commit]);

  const requireUserId = useCallback(() => fullStore.sessionUserId, [fullStore.sessionUserId]);

  const upsertDoctor = useCallback(
    (data: Partial<Doctor> & { name: string }, id?: string) => {
      const ownerId = requireUserId();
      if (!ownerId) return;

      commit((prev) => {
        if (id) {
          return {
            ...prev,
            doctors: prev.doctors.map((d) =>
              d.id === id && d.userId === ownerId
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
          userId: ownerId,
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
          userId: ownerId,
        });
      }
    },
    [addNotification, commit, requireUserId]
  );

  const removeDoctor = useCallback(
    (id: string) => {
      const ownerId = requireUserId();
      if (!ownerId) return "Sin sesión";

      const owns = fullStore.doctors.some((d) => d.id === id && d.userId === ownerId);
      if (!owns) return "No podés modificar este doctor";

      const hasJobs = fullStore.jobs.some(
        (j) => j.doctorId === id && j.userId === ownerId
      );
      if (hasJobs) {
        commit((prev) => ({
          ...prev,
          doctors: prev.doctors.map((d) =>
            d.id === id && d.userId === ownerId ? { ...d, active: false } : d
          ),
        }));
        return "Tiene trabajos asociados. Se desactivó.";
      }
      commit((prev) => ({
        ...prev,
        doctors: prev.doctors.filter((d) => !(d.id === id && d.userId === ownerId)),
      }));
      return "Doctor eliminado";
    },
    [commit, fullStore.doctors, fullStore.jobs, requireUserId]
  );

  const upsertWorkType = useCallback(
    (data: Partial<WorkType> & { name: string }, id?: string) => {
      const ownerId = requireUserId();
      if (!ownerId) return "Sin sesión";

      const name = data.name.trim();
      const myTypes = fullStore.workTypes.filter((w) => w.userId === ownerId);
      const duplicate = myTypes.find(
        (w) => w.name.toLowerCase() === name.toLowerCase() && w.id !== id
      );
      if (duplicate) return "Ya existe un tipo con ese nombre";

      commit((prev) => {
        if (id) {
          return {
            ...prev,
            workTypes: prev.workTypes.map((w) =>
              w.id === id && w.userId === ownerId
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
          userId: ownerId,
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
          userId: ownerId,
        });
      }
      return null;
    },
    [addNotification, commit, fullStore.workTypes, requireUserId]
  );

  const removeWorkType = useCallback(
    (id: string) => {
      const ownerId = requireUserId();
      if (!ownerId) return "Sin sesión";

      const owns = fullStore.workTypes.some((w) => w.id === id && w.userId === ownerId);
      if (!owns) return "No podés modificar este tipo";

      const hasJobs = fullStore.jobs.some(
        (j) => j.workTypeId === id && j.userId === ownerId
      );
      if (hasJobs) {
        commit((prev) => ({
          ...prev,
          workTypes: prev.workTypes.map((w) =>
            w.id === id && w.userId === ownerId ? { ...w, active: false } : w
          ),
        }));
        return "Tiene trabajos asociados. Se desactivó.";
      }
      commit((prev) => ({
        ...prev,
        workTypes: prev.workTypes.filter(
          (w) => !(w.id === id && w.userId === ownerId)
        ),
      }));
      return "Tipo eliminado";
    },
    [commit, fullStore.jobs, fullStore.workTypes, requireUserId]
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
      const ownerId = requireUserId();
      if (!ownerId) return "Sin sesión";

      if (!data.patientName.trim() || !data.doctorId || !data.workTypeId) {
        return "Paciente, doctor y tipo son obligatorios";
      }

      const myDoctors = fullStore.doctors.filter((d) => d.userId === ownerId);
      const myTypes = fullStore.workTypes.filter((w) => w.userId === ownerId);
      const myJobs = fullStore.jobs.filter((j) => j.userId === ownerId);

      if (!myDoctors.some((d) => d.id === data.doctorId)) {
        return "Doctor inválido para tu cuenta";
      }
      if (!myTypes.some((w) => w.id === data.workTypeId)) {
        return "Tipo de trabajo inválido para tu cuenta";
      }

      const wt = myTypes.find((w) => w.id === data.workTypeId);
      let dueDate = data.dueDate;
      if (!dueDate && !id && wt?.estimatedDays) {
        const d = new Date();
        d.setDate(d.getDate() + wt.estimatedDays);
        dueDate = d.toISOString();
      }

      if (id) {
        const existing = myJobs.find((j) => j.id === id);
        if (!existing) return "Trabajo no encontrado";

        commit((prev) => ({
          ...prev,
          jobs: prev.jobs.map((j) =>
            j.id === id && j.userId === ownerId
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
            userId: ownerId,
          });
        }
        return null;
      }

      const job: Job = {
        id: uid("job"),
        userId: ownerId,
        code: nextJobCode(myJobs),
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
      const doctor = myDoctors.find((d) => d.id === job.doctorId);
      addNotification({
        title: `Nuevo trabajo ${job.code}`,
        message: `${job.patientName} — ${wt?.name ?? "Trabajo"} para ${doctor?.name ?? "doctor"}`,
        type: job.priority === "URGENTE" ? "WARNING" : "INFO",
        link: "/trabajos",
        userId: ownerId,
      });
      return null;
    },
    [
      addNotification,
      commit,
      fullStore.doctors,
      fullStore.jobs,
      fullStore.workTypes,
      requireUserId,
    ]
  );

  const removeJob = useCallback(
    (id: string) => {
      const ownerId = requireUserId();
      if (!ownerId) return;
      commit((prev) => ({
        ...prev,
        jobs: prev.jobs.filter((j) => !(j.id === id && j.userId === ownerId)),
      }));
    },
    [commit, requireUserId]
  );

  const upsertTransaction = useCallback(
    (
      data: {
        kind: TransactionKind;
        amount: number;
        category: string;
        description: string;
        date: string;
        paymentMethod?: string;
        notes?: string;
        jobId?: string;
        doctorId?: string;
      },
      id?: string
    ) => {
      const ownerId = requireUserId();
      if (!ownerId) return "Sin sesión";

      if (!data.amount || data.amount <= 0) return "El monto debe ser mayor a 0";
      if (!data.category?.trim()) return "La categoría es obligatoria";
      if (!data.description?.trim()) return "La descripción es obligatoria";
      if (!data.date) return "La fecha es obligatoria";
      if (data.kind !== "income" && data.kind !== "expense") {
        return "Tipo de movimiento inválido";
      }

      const payload = {
        kind: data.kind,
        amount: Number(data.amount),
        category: data.category.trim(),
        description: data.description.trim(),
        date: data.date.includes("T")
          ? data.date
          : new Date(`${data.date}T12:00:00`).toISOString(),
        paymentMethod: data.paymentMethod?.trim() || undefined,
        notes: data.notes?.trim() || undefined,
        jobId: data.jobId || undefined,
        doctorId: data.doctorId || undefined,
      };

      if (id) {
        const owns = (fullStore.transactions || []).some(
          (t) => t.id === id && t.userId === ownerId
        );
        if (!owns) return "Movimiento no encontrado";

        commit((prev) => ({
          ...prev,
          transactions: (prev.transactions || []).map((t) =>
            t.id === id && t.userId === ownerId ? { ...t, ...payload } : t
          ),
        }));
        return null;
      }

      const tx: Transaction = {
        id: uid("tx"),
        userId: ownerId,
        ...payload,
        createdAt: new Date().toISOString(),
      };

      commit((prev) => ({
        ...prev,
        transactions: [tx, ...(prev.transactions || [])],
      }));

      addNotification({
        title: data.kind === "income" ? "Ingreso registrado" : "Gasto registrado",
        message: `${data.description.trim()} — $${Number(data.amount).toLocaleString("es-AR")}`,
        type: data.kind === "income" ? "SUCCESS" : "INFO",
        link: "/finanzas",
        userId: ownerId,
      });
      return null;
    },
    [addNotification, commit, fullStore.transactions, requireUserId]
  );

  const removeTransaction = useCallback(
    (id: string) => {
      const ownerId = requireUserId();
      if (!ownerId) return;
      commit((prev) => ({
        ...prev,
        transactions: (prev.transactions || []).filter(
          (t) => !(t.id === id && t.userId === ownerId)
        ),
      }));
    },
    [commit, requireUserId]
  );

  const markNotificationRead = useCallback(
    (id: string) => {
      const ownerId = requireUserId();
      commit((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) =>
          n.id === id && (!n.userId || n.userId === ownerId)
            ? { ...n, read: true }
            : n
        ),
      }));
    },
    [commit, requireUserId]
  );

  const markAllNotificationsRead = useCallback(() => {
    const ownerId = requireUserId();
    commit((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        !n.userId || n.userId === ownerId ? { ...n, read: true } : n
      ),
    }));
  }, [commit, requireUserId]);

  const checkDueJobs = useCallback(() => {
    const ownerId = fullStore.sessionUserId;
    if (!ownerId) return;

    const myJobs = fullStore.jobs.filter((j) => j.userId === ownerId);
    const myTypes = fullStore.workTypes.filter((w) => w.userId === ownerId);
    const myDoctors = fullStore.doctors.filter((d) => d.userId === ownerId);
    const myNotifs = fullStore.notifications.filter(
      (n) => !n.userId || n.userId === ownerId
    );

    const now = new Date();
    const inTwoDays = new Date();
    inTwoDays.setDate(inTwoDays.getDate() + 2);
    const recent = new Set(
      myNotifs
        .filter((n) => Date.now() - new Date(n.createdAt).getTime() < 12 * 60 * 60 * 1000)
        .map((n) => `${n.title}|${n.message}`)
    );

    for (const job of myJobs) {
      if (["ENTREGADO", "CANCELADO"].includes(job.status) || !job.dueDate) continue;
      const due = new Date(job.dueDate);
      const wt = myTypes.find((w) => w.id === job.workTypeId);
      const doctor = myDoctors.find((d) => d.id === job.doctorId);

      if (due < now) {
        const title = `Trabajo vencido: ${job.code}`;
        const message = `${job.patientName} (${wt?.name ?? "trabajo"}) para ${doctor?.name ?? "doctor"} venció.`;
        if (!recent.has(`${title}|${message}`)) {
          addNotification({
            title,
            message,
            type: "DANGER",
            link: "/trabajos",
            userId: ownerId,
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
            userId: ownerId,
          });
        }
      }
    }
  }, [addNotification, fullStore]);

  const value: AppContextValue = {
    store,
    user,
    unreadCount,
    authReady,
    googleSignInAvailable,
    register,
    login,
    loginWithGoogle,
    logout,
    upsertDoctor,
    removeDoctor,
    upsertWorkType,
    removeWorkType,
    upsertJob,
    removeJob,
    upsertTransaction,
    removeTransaction,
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
