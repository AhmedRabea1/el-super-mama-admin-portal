import type { Recipe, RecipeInput } from "@/lib/recipes-api";
import { uploadsApi } from "@/lib/uploads-api";

export interface RecipeFormData {
  name: string;
  description: string;
  imageUrl: string;
  videoUrl: string;
  servingSize: string;
  calories: string;
  protein: string;
  carbs: string;
  fats: string;
  ingredients: string;
  steps: string;
  foodSwaps: string;
  notes: string;
}

export const emptyRecipeForm = (): RecipeFormData => ({
  name: "",
  description: "",
  imageUrl: "",
  videoUrl: "",
  servingSize: "",
  calories: "",
  protein: "",
  carbs: "",
  fats: "",
  ingredients: "",
  steps: "",
  foodSwaps: "",
  notes: "",
});

function linesToArray(text: string): string[] {
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
}

function arrayToLines(arr?: string[] | null): string {
  return (arr ?? []).join("\n");
}

function toNumberOrNull(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : null;
}

export async function resolveRecipeImageUrl(
  imageFile: File | null,
  existingImageUrl: string,
): Promise<string | null> {
  if (imageFile) {
    const uploaded = await uploadsApi.uploadImage(imageFile);
    return uploaded.url;
  }
  return existingImageUrl.trim() || null;
}

export function recipeFormToInput(
  form: RecipeFormData,
  imageUrlOverride?: string | null,
): RecipeInput {
  return {
    name: form.name.trim(),
    description: form.description.trim() || null,
    imageUrl: imageUrlOverride !== undefined
      ? imageUrlOverride
      : (form.imageUrl.trim() || null),
    videoUrl: form.videoUrl.trim() || null,
    servingSize: form.servingSize.trim() || null,
    calories: toNumberOrNull(form.calories),
    protein: toNumberOrNull(form.protein),
    carbs: toNumberOrNull(form.carbs),
    fats: toNumberOrNull(form.fats),
    ingredients: linesToArray(form.ingredients),
    steps: linesToArray(form.steps),
    foodSwaps: linesToArray(form.foodSwaps),
    notes: form.notes.trim() || null,
  };
}

export function recipeToForm(r: Recipe): RecipeFormData {
  return {
    name: r.name ?? "",
    description: r.description ?? "",
    imageUrl: r.imageUrl ?? "",
    videoUrl: r.videoUrl ?? "",
    servingSize: r.servingSize ?? "",
    calories: r.calories != null ? String(r.calories) : "",
    protein: r.protein != null ? String(r.protein) : "",
    carbs: r.carbs != null ? String(r.carbs) : "",
    fats: r.fats != null ? String(r.fats) : "",
    ingredients: arrayToLines(r.ingredients),
    steps: arrayToLines(r.steps),
    foodSwaps: arrayToLines(r.foodSwaps),
    notes: r.notes ?? "",
  };
}
