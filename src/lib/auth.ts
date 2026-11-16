import type { Tokens } from "./types";

const ACCESS_KEY = "mojo.access";
const REFRESH_KEY = "mojo.refresh";

const isBrowser = () => typeof window !== "undefined";

export function setTokens(tokens: Tokens) {
  if (!isBrowser()) return;
  localStorage.setItem(ACCESS_KEY, tokens.access);
  localStorage.setItem(REFRESH_KEY, tokens.refresh);
}

export function getAccess(): string | null {
  return isBrowser() ? localStorage.getItem(ACCESS_KEY) : null;
}

export function getRefresh(): string | null {
  return isBrowser() ? localStorage.getItem(REFRESH_KEY) : null;
}

export function clearTokens() {
  if (!isBrowser()) return;
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

export function isAuthenticated(): boolean {
  return !!getAccess();
}