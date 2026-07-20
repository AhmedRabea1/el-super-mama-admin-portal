import type { Program } from "./programs-api";

const BASE = "/api";

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    ...init,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as any)?.error ?? (body as any)?.message ?? `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export interface Journey {
  id: number;
  name: string;
  description?: string | null;
  priceInUsd?: number | null;
  priceInEgp?: number | null;
  programs: Program[];
  createdAt?: string;
  updatedAt?: string;
}

export type JourneyInput = {
  name: string;
  description?: string | null;
  priceInUsd?: number | null;
  priceInEgp?: number | null;
  programIds: number[];
};

export type JourneyPatch = Partial<JourneyInput>;

export const journeysApi = {
  list: () => apiFetch<{ journeys: Journey[] }>("/admin/journeys"),
  get: (id: number) => apiFetch<Journey>(`/admin/journeys/${id}`),
  create: (data: JourneyInput) =>
    apiFetch<Journey>("/admin/journeys", { method: "POST", body: JSON.stringify(data) }),
  patch: (id: number, data: JourneyPatch) =>
    apiFetch<Journey>(`/admin/journeys/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
};
