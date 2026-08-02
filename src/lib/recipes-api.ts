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

export interface Recipe {
  id: number;
  name: string;
  description?: string | null;
  imageUrl?: string | null;
  videoUrl?: string | null;
  servingSize?: string | null;
  calories?: number | null;
  protein?: number | null;
  carbs?: number | null;
  fats?: number | null;
  ingredients: string[];
  steps: string[];
  foodSwaps: string[];
  notes?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export type RecipeInput = Omit<Recipe, "id" | "createdAt" | "updatedAt">;

export interface RecipePage {
  recipes: Recipe[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ListRecipesParams {
  page?: number;
  limit?: number;
  search?: string;
}

export const recipesApi = {
  list: (params: ListRecipesParams = {}) => {
    const q = new URLSearchParams();
    if (params.page != null) q.set("page", String(params.page));
    if (params.limit != null) q.set("limit", String(params.limit));
    if (params.search) q.set("search", params.search);
    const qs = q.toString();
    return apiFetch<RecipePage>(`/admin/recipes${qs ? `?${qs}` : ""}`);
  },
  get: (id: number) => apiFetch<Recipe>(`/admin/recipes/${id}`),
  create: (data: RecipeInput) =>
    apiFetch<Recipe>("/admin/recipes", { method: "POST", body: JSON.stringify(data) }),
  update: (id: number, data: RecipeInput) =>
    apiFetch<Recipe>(`/admin/recipes/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  patch: (id: number, data: Partial<RecipeInput>) =>
    apiFetch<Recipe>(`/admin/recipes/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  delete: (id: number) =>
    apiFetch<{ message: string }>(`/admin/recipes/${id}`, { method: "DELETE" }),
};
