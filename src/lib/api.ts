import axios, { AxiosError, AxiosRequestConfig } from "axios";
import { getAccess, getRefresh, setTokens, clearTokens } from "./auth";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export const api = axios.create({
  baseURL: API_URL,
  headers: { "Content-Type": "application/json" },
});

// Endpoints where a 401 means "wrong credentials", not "expired token".
const AUTH_PATHS = ["/api/auth/login/", "/api/auth/register/", "/api/auth/refresh/"];

api.interceptors.request.use((config) => {
  const access = getAccess();
  if (access) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${access}`;
  }
  return config;
});

let refreshing: Promise<string | null> | null = null;

async function refreshAccess(): Promise<string | null> {
  const refresh = getRefresh();
  if (!refresh) return null;
  try {
    const res = await axios.post<{ access: string; refresh?: string }>(
      `${API_URL}/api/auth/refresh/`,
      { refresh },
    );
    // Support rotating refresh tokens if the backend ever enables them.
    setTokens({ access: res.data.access, refresh: res.data.refresh ?? refresh });
    return res.data.access;
  } catch {
    clearTokens();
    return null;
  }
}

api.interceptors.response.use(
  (res) => res,
  async (err: AxiosError) => {
    const original = err.config as (AxiosRequestConfig & { _retried?: boolean }) | undefined;
    const isAuthCall = AUTH_PATHS.some((p) => original?.url?.includes(p));

    if (err.response?.status === 401 && original && !original._retried && !isAuthCall) {
      original._retried = true;
      if (!refreshing) refreshing = refreshAccess().finally(() => (refreshing = null));
      const newAccess = await refreshing;
      if (newAccess) {
        original.headers = { ...(original.headers ?? {}), Authorization: `Bearer ${newAccess}` };
        return api(original);
      }
      if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
        window.location.href = "/login";
      }
    }
    return Promise.reject(err);
  },
);

/** Turns any thrown value into one human-readable message for toasts/forms. */
export function extractError(err: unknown): string {
  if (axios.isAxiosError(err)) {
    if (!err.response) return "Can't reach the server. Check your connection.";
    const data = err.response.data as Record<string, unknown> | string | undefined;
    if (!data || typeof data === "string") return err.message;
    if (Array.isArray(data.error)) return (data.error as string[]).join(" · ");
    if (typeof data.error === "string") return data.error;
    if (typeof data.detail === "string") return data.detail;
    const parts: string[] = [];
    for (const [k, v] of Object.entries(data)) {
      if (Array.isArray(v)) parts.push(`${k}: ${v.join(", ")}`);
      else if (typeof v === "string") parts.push(`${k}: ${v}`);
    }
    return parts.length ? parts.join(" · ") : "Request failed";
  }
  return err instanceof Error ? err.message : "Unknown error";
}