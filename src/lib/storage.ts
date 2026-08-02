import type { StoreData, User } from "@/types";
import { uid } from "./utils";

const KEY = "labadmin_lovable_v1";

const empty: StoreData = {
  users: [],
  doctors: [],
  workTypes: [],
  jobs: [],
  transactions: [],
  notifications: [],
  sessionUserId: null,
};

/** Assign legacy rows (without userId) to a fallback owner so multi-account stays isolated going forward. */
function migrateStore(raw: StoreData): StoreData {
  const users: User[] = (raw.users || []).map((u) => ({
    ...u,
    provider: u.provider ?? (u.password ? "local" : "local"),
    // keep password if present
  }));

  const fallbackOwner =
    users.find((u) => u.id === raw.sessionUserId)?.id ?? users[0]?.id ?? null;

  const stamp = <T extends { userId?: string }>(items: T[] | undefined): (T & { userId: string })[] =>
    (items || []).map((item) => ({
      ...item,
      userId: item.userId || fallbackOwner || "unassigned",
    }));

  return {
    users,
    doctors: stamp(raw.doctors),
    workTypes: stamp(raw.workTypes),
    jobs: stamp(raw.jobs),
    transactions: stamp(raw.transactions),
    notifications: raw.notifications || [],
    sessionUserId: raw.sessionUserId ?? null,
  };
}

/** When the first user registers, claim any pre-auth / unassigned data. */
export function claimUnassignedData(data: StoreData, userId: string): StoreData {
  return {
    ...data,
    doctors: data.doctors.map((d) =>
      !d.userId || d.userId === "unassigned" ? { ...d, userId } : d
    ),
    workTypes: data.workTypes.map((w) =>
      !w.userId || w.userId === "unassigned" ? { ...w, userId } : w
    ),
    jobs: data.jobs.map((j) =>
      !j.userId || j.userId === "unassigned" ? { ...j, userId } : j
    ),
    transactions: (data.transactions || []).map((t) =>
      !t.userId || t.userId === "unassigned" ? { ...t, userId } : t
    ),
  };
}

export function loadStore(): StoreData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return structuredClone(empty);
    const parsed = { ...structuredClone(empty), ...JSON.parse(raw) } as StoreData;
    return migrateStore(parsed);
  } catch {
    return structuredClone(empty);
  }
}

export function saveStore(data: StoreData) {
  localStorage.setItem(KEY, JSON.stringify(data));
  window.dispatchEvent(new Event("labadmin-store"));
}

export function nextJobCode(jobs: { code: string }[]) {
  let next = 1;
  for (const j of jobs) {
    const m = j.code.match(/(\d+)$/);
    if (m) next = Math.max(next, parseInt(m[1], 10) + 1);
  }
  return `LAB-${String(next).padStart(4, "0")}`;
}

export function pushBrowserNotification(title: string, body: string) {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission === "granted") {
    try {
      new Notification(title, {
        body,
        icon: "/favicon.svg",
        tag: uid("n"),
      });
    } catch {
      /* ignore */
    }
  }
}

export async function ensureNotificationPermission() {
  if (!("Notification" in window)) return "unsupported" as const;
  if (Notification.permission === "granted") return "granted" as const;
  if (Notification.permission === "denied") return "denied" as const;
  const result = await Notification.requestPermission();
  return result;
}
