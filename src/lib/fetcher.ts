import { api } from "./api";

/** Shared SWR fetcher so every hook doesn't redefine it. */
export const fetcher = <T = unknown>(url: string): Promise<T> =>
  api.get<T>(url).then((r) => r.data);