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

export type MealType = "breakfast" | "lunch" | "dinner" | "snack" | string;

export interface PlanMealRecipe {
  id: number;
  name: string;
  description?: string | null;
  imageUrl?: string | null;
  calories?: number | null;
  protein?: number | null;
  carbs?: number | null;
  fats?: number | null;
  [key: string]: unknown;
}

export interface PlanMeal {
  id?: number;
  mealType: MealType;
  recipeId: number;
  recipe?: PlanMealRecipe | null;
}

export interface Plan {
  id: number;
  name: string;
  meals: PlanMeal[];
  createdAt?: string;
  updatedAt?: string;
}

export interface PlanMacros {
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
}

function asNumber(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
}

/** Sum recipe macros across all meals in a plan. */
export function calculatePlanMacros(plan: Plan | null | undefined): PlanMacros {
  const meals = plan?.meals ?? [];
  return meals.reduce<PlanMacros>(
    (totals, meal) => {
      const recipe = meal.recipe;
      return {
        calories: totals.calories + asNumber(recipe?.calories),
        protein: totals.protein + asNumber(recipe?.protein),
        carbs: totals.carbs + asNumber(recipe?.carbs),
        fats: totals.fats + asNumber(recipe?.fats),
      };
    },
    { calories: 0, protein: 0, carbs: 0, fats: 0 },
  );
}

export type PlanInput = {
  name: string;
  meals: Array<{ mealType: string; recipeId: number }>;
};

export const plansApi = {
  list: () => apiFetch<{ plans: Plan[] }>("/admin/plans"),
  get: (id: number) => apiFetch<Plan>(`/admin/plans/${id}`),
  create: (data: PlanInput) =>
    apiFetch<Plan>("/admin/plans", { method: "POST", body: JSON.stringify(data) }),
  update: (id: number, data: PlanInput) =>
    apiFetch<Plan>(`/admin/plans/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  patch: (id: number, data: Partial<PlanInput>) =>
    apiFetch<Plan>(`/admin/plans/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  delete: (id: number) =>
    apiFetch<{ message: string }>(`/admin/plans/${id}`, { method: "DELETE" }),
  duplicate: (id: number) =>
    apiFetch<Plan>(`/admin/plans/${id}/duplicate`, { method: "POST" }),
};
