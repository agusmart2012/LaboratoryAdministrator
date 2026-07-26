import type { StoreData } from "@/types";
import { uid } from "./utils";

const KEY = "labadmin_lovable_v1";

const empty: StoreData = {
  users: [],
  doctors: [],
  workTypes: [],
  jobs: [],
  notifications: [],
  sessionUserId: null,
};

export function loadStore(): StoreData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return structuredClone(empty);
    return { ...structuredClone(empty), ...JSON.parse(raw) } as StoreData;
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
