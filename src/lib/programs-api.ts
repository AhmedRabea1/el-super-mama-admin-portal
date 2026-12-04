import type { Plan } from "./plans-api";

const BASE = "/api";

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    ...init,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as any)?.error ?? `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export interface Program {
  id: number;
  slug: string;
  name: string;
  description?: string | null;
  category?: string | null;
  subCategory?: string | null;
  priceInEgp?: number | null;
  priceInUsd?: number | null;
  whatsIncluded?: string[];
  isHidden: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Phase {
  id: number;
  programId: number;
  name: string;
  description?: string | null;
  orderIndex: number;
  isHidden: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Week {
  id: number;
  phaseId: number;
  weekNumber: number;
  title: string;
  description?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface WorkoutDay {
  id: number;
  weekId: number;
  dayNumber: number;
  title: string;
  dayType: string;
  instructions?: string | null;
  notes?: string | null;
  dayLabel?: string | null;
  duration?: string | null;
  rpe?: string | null;
  equipment?: string | null;
  isGym?: boolean;
  workoutGoal?: string | null;
  coachNotes?: string | null;
  videoUrl?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Exercise {
  id: number;
  workoutDayId: number;
  name: string;
  sets?: string | null;
  reps?: string | null;
  rest?: string | null;
  notes?: string | null;
  homeVersion?: string | null;
  gymVersion?: string | null;
  videoUrl?: string | null;
  section?: string | null;
  orderIndex: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProgramDetail extends Program {
  phases: Phase[];
}

export interface PhaseDetail extends Phase {
  weeks: Week[];
  plans?: Plan[];
}

export type PhaseInput = {
  name: string;
  description?: string;
  orderIndex?: number;
  planIds?: number[];
  isHidden?: boolean;
};

export interface WeekDetail extends Week {
  days: WorkoutDay[];
}

export interface DayDetail extends WorkoutDay {
  exercises: Exercise[];
}

// Programs
export const programsApi = {
  list: () => apiFetch<{ programs: Program[] }>("/admin/programs"),
  get: (id: number) => apiFetch<ProgramDetail>(`/admin/programs/${id}`),
  create: (data: Omit<Program, "id" | "createdAt" | "updatedAt">) =>
    apiFetch<Program>("/admin/programs", { method: "POST", body: JSON.stringify(data) }),
  update: (id: number, data: Partial<Omit<Program, "id" | "createdAt" | "updatedAt">>) =>
    apiFetch<Program>(`/admin/programs/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  delete: (id: number) =>
    apiFetch<{ message: string }>(`/admin/programs/${id}`, { method: "DELETE" }),
  duplicate: (id: number) =>
    apiFetch<Program>(`/admin/programs/${id}/duplicate`, { method: "POST" }),
};

// Phases
export const phasesApi = {
  create: (programId: number, data: PhaseInput) =>
    apiFetch<Phase>(`/admin/programs/${programId}/phases`, { method: "POST", body: JSON.stringify(data) }),
  get: (id: number) => apiFetch<PhaseDetail>(`/admin/phases/${id}`),
  update: (id: number, data: PhaseInput) =>
    apiFetch<Phase>(`/admin/phases/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  delete: (id: number) =>
    apiFetch<{ message: string }>(`/admin/phases/${id}`, { method: "DELETE" }),
  duplicate: (id: number) =>
    apiFetch<Phase>(`/admin/phases/${id}/duplicate`, { method: "POST" }),
  setVisibility: (id: number, isHidden: boolean) =>
    apiFetch<Phase>(`/admin/phases/${id}/visibility`, {
      method: "PATCH",
      body: JSON.stringify({ isHidden }),
    }),
};

export interface DailyTarget {
  id: number;
  phaseId: number;
  dailyCalories: number;
  protein: number;
  carbs: number;
  fats: number;
  fibers: number;
  /** Stored in ml on the API */
  waterTarget: number;
  supplements: string[];
  createdAt?: string;
  updatedAt?: string;
}

export type DailyTargetInput = {
  dailyCalories: number;
  protein: number;
  carbs: number;
  fats: number;
  fibers: number;
  waterTarget: number;
  supplements: string[];
};

export const dailyTargetsApi = {
  getByPhase: async (phaseId: number): Promise<DailyTarget | null> => {
    const res = await fetch(`${BASE}/admin/phases/${phaseId}/daily-targets`, {
      headers: { "Content-Type": "application/json" },
    });
    if (res.status === 404) return null;
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error((body as any)?.error ?? (body as any)?.message ?? `HTTP ${res.status}`);
    }
    return res.json() as Promise<DailyTarget>;
  },
  get: (id: number) => apiFetch<DailyTarget>(`/admin/daily-targets/${id}`),
  create: (phaseId: number, data: DailyTargetInput) =>
    apiFetch<DailyTarget>(`/admin/phases/${phaseId}/daily-targets`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  update: (id: number, data: Partial<DailyTargetInput>) =>
    apiFetch<DailyTarget>(`/admin/daily-targets/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
  delete: (id: number) =>
    apiFetch<{ message: string }>(`/admin/daily-targets/${id}`, { method: "DELETE" }),
};

export interface FoodTips {
  id: number;
  phaseId: number;
  foodsToFocus: string[];
  foodsToLimit: string[];
  monthlyTips: string[];
  createdAt?: string;
  updatedAt?: string;
}

export type FoodTipsInput = {
  foodsToFocus: string[];
  foodsToLimit: string[];
  monthlyTips: string[];
};

export const foodTipsApi = {
  getByPhase: async (phaseId: number): Promise<FoodTips | null> => {
    const res = await fetch(`${BASE}/admin/phases/${phaseId}/food-tips`, {
      headers: { "Content-Type": "application/json" },
    });
    if (res.status === 404) return null;
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error((body as any)?.error ?? (body as any)?.message ?? `HTTP ${res.status}`);
    }
    return res.json() as Promise<FoodTips>;
  },
  get: (id: number) => apiFetch<FoodTips>(`/admin/food-tips/${id}`),
  create: (phaseId: number, data: FoodTipsInput) =>
    apiFetch<FoodTips>(`/admin/phases/${phaseId}/food-tips`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  update: (id: number, data: Partial<FoodTipsInput>) =>
    apiFetch<FoodTips>(`/admin/food-tips/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
  delete: (id: number) =>
    apiFetch<{ message: string }>(`/admin/food-tips/${id}`, { method: "DELETE" }),
};

// Weeks
export const weeksApi = {
  create: (phaseId: number, data: { weekNumber: number; title: string; description?: string }) =>
    apiFetch<Week>(`/admin/phases/${phaseId}/weeks`, { method: "POST", body: JSON.stringify(data) }),
  get: (id: number) => apiFetch<WeekDetail>(`/admin/weeks/${id}`),
  update: (id: number, data: Partial<{ weekNumber: number; title: string; description: string }>) =>
    apiFetch<Week>(`/admin/weeks/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  delete: (id: number) =>
    apiFetch<{ message: string }>(`/admin/weeks/${id}`, { method: "DELETE" }),
  duplicate: (id: number) =>
    apiFetch<Week>(`/admin/weeks/${id}/duplicate`, { method: "POST" }),
};

// Workout Days
export const daysApi = {
  create: (weekId: number, data: Partial<WorkoutDay> & { dayNumber: number; title: string }) =>
    apiFetch<WorkoutDay>(`/admin/weeks/${weekId}/days`, { method: "POST", body: JSON.stringify(data) }),
  get: (id: number) => apiFetch<DayDetail>(`/admin/days/${id}`),
  update: (id: number, data: Partial<Omit<WorkoutDay, "id" | "weekId" | "createdAt" | "updatedAt">>) =>
    apiFetch<WorkoutDay>(`/admin/days/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  delete: (id: number) =>
    apiFetch<{ message: string }>(`/admin/days/${id}`, { method: "DELETE" }),
  duplicate: (id: number) =>
    apiFetch<WorkoutDay>(`/admin/days/${id}/duplicate`, { method: "POST" }),
};

// Exercises
export const exercisesApi = {
  create: (dayId: number, data: Omit<Exercise, "id" | "workoutDayId" | "createdAt" | "updatedAt">) =>
    apiFetch<Exercise>(`/admin/days/${dayId}/exercises`, { method: "POST", body: JSON.stringify(data) }),
  update: (id: number, data: Partial<Omit<Exercise, "id" | "workoutDayId" | "createdAt" | "updatedAt">>) =>
    apiFetch<Exercise>(`/admin/exercises/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  delete: (id: number) =>
    apiFetch<{ message: string }>(`/admin/exercises/${id}`, { method: "DELETE" }),
  bulkSave: (dayId: number, exercises: Array<{
    name: string; sets?: string; reps?: string; rest?: string;
    notes?: string; videoUrl?: string; section?: string;
  }>) =>
    apiFetch<{ exercises: Exercise[] }>(`/admin/days/${dayId}/exercises/bulk`, {
      method: "PUT", body: JSON.stringify({ exercises }),
    }),
};
