/**
 * Google Identity Services (GIS) helpers for local / passwordless Google login.
 * Requires VITE_GOOGLE_CLIENT_ID (OAuth Web client ID from Google Cloud Console).
 */

const GIS_SRC = "https://accounts.google.com/gsi/client";

export const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim() || "";
export const isGoogleClientConfigured = Boolean(googleClientId);

export type GoogleProfile = {
  email: string;
  name: string;
  googleId: string;
  avatarUrl?: string;
};

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: Record<string, unknown>) => void;
          prompt: (cb?: (notification: { isNotDisplayed: () => boolean; isSkippedMoment: () => boolean }) => void) => void;
          cancel: () => void;
        };
        oauth2: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: { access_token?: string; error?: string }) => void;
          }) => { requestAccessToken: (opts?: { prompt?: string }) => void };
        };
      };
    };
  }
}

let gisLoading: Promise<void> | null = null;

function loadGis(): Promise<void> {
  if (window.google?.accounts) return Promise.resolve();
  if (gisLoading) return gisLoading;

  gisLoading = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${GIS_SRC}"]`);
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("No se pudo cargar Google Sign-In")));
      return;
    }
    const script = document.createElement("script");
    script.src = GIS_SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("No se pudo cargar Google Sign-In"));
    document.head.appendChild(script);
  });

  return gisLoading;
}

/** Decode JWT payload without verification (token already issued by Google to this client). */
function decodeJwtPayload(credential: string): Record<string, unknown> {
  const part = credential.split(".")[1];
  if (!part) throw new Error("Token de Google inválido");
  const json = atob(part.replace(/-/g, "+").replace(/_/g, "/"));
  return JSON.parse(json) as Record<string, unknown>;
}

/**
 * Opens Google account chooser and returns the signed-in profile.
 * Uses OAuth2 token client + userinfo endpoint (works without One Tap UX friction).
 */
export async function signInWithGooglePopup(): Promise<GoogleProfile> {
  if (!isGoogleClientConfigured) {
    throw new Error(
      "Falta VITE_GOOGLE_CLIENT_ID. Configurá Google OAuth o Supabase para continuar con Google."
    );
  }

  await loadGis();
  if (!window.google?.accounts?.oauth2) {
    throw new Error("Google Sign-In no está disponible en este navegador");
  }

  const accessToken = await new Promise<string>((resolve, reject) => {
    const client = window.google!.accounts.oauth2.initTokenClient({
      client_id: googleClientId,
      scope: "openid email profile",
      callback: (response) => {
        if (response.error || !response.access_token) {
          reject(new Error(response.error || "No se pudo obtener el token de Google"));
          return;
        }
        resolve(response.access_token);
      },
    });
    client.requestAccessToken({ prompt: "select_account" });
  });

  const res = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error("No se pudo leer el perfil de Google");

  const data = (await res.json()) as {
    sub?: string;
    email?: string;
    name?: string;
    picture?: string;
  };

  if (!data.email || !data.sub) {
    throw new Error("La cuenta de Google no devolvió email");
  }

  return {
    email: data.email.toLowerCase(),
    name: data.name || data.email.split("@")[0],
    googleId: data.sub,
    avatarUrl: data.picture,
  };
}

/** Optional: parse GIS credential JWT if you use One Tap later */
export function profileFromCredential(credential: string): GoogleProfile {
  const payload = decodeJwtPayload(credential);
  const email = String(payload.email || "").toLowerCase();
  const sub = String(payload.sub || "");
  if (!email || !sub) throw new Error("Credencial de Google incompleta");
  return {
    email,
    name: String(payload.name || email.split("@")[0]),
    googleId: sub,
    avatarUrl: typeof payload.picture === "string" ? payload.picture : undefined,
  };
}
