import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useParams, useLocation } from "wouter";
import { recipesApi, type Recipe, type RecipeInput } from "@/lib/recipes-api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { ChevronLeft } from "lucide-react";
import { toast } from "sonner";

interface RecipeFormData {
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

const emptyForm = (): RecipeFormData => ({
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

function formToInput(form: RecipeFormData): RecipeInput {
  return {
    name: form.name.trim(),
    description: form.description.trim() || null,
    imageUrl: form.imageUrl.trim() || null,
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

function recipeToForm(r: Recipe): RecipeFormData {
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

export default function RecipeForm() {
  const { id } = useParams<{ id?: string }>();
  const isNew = !id || id === "new";
  const recipeId = isNew ? null : Number(id);
  const [, setLocation] = useLocation();
  const qc = useQueryClient();
  const [form, setForm] = useState<RecipeFormData>(emptyForm());

  const { data: recipe, isLoading } = useQuery({
    queryKey: ["admin-recipe", recipeId],
    queryFn: () => recipesApi.get(recipeId!),
    enabled: recipeId != null && Number.isFinite(recipeId),
  });

  useEffect(() => {
    if (recipe) setForm(recipeToForm(recipe));
  }, [recipe]);

  const createMutation = useMutation({
    mutationFn: (d: RecipeInput) => recipesApi.create(d),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-recipes"] });
      toast.success("Recipe created");
      setLocation("/recipes");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateMutation = useMutation({
    mutationFn: (d: RecipeInput) => recipesApi.update(recipeId!, d),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-recipes"] });
      qc.invalidateQueries({ queryKey: ["admin-recipe", recipeId] });
      toast.success("Recipe updated");
      setLocation("/recipes");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const handleSubmit = () => {
    if (!form.name.trim()) {
      toast.error("Name is required");
      return;
    }
    const payload = formToInput(form);
    if (isNew) {
      createMutation.mutate(payload);
    } else {
      updateMutation.mutate(payload);
    }
  };

  const saving = createMutation.isPending || updateMutation.isPending;

  if (!isNew && isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (!isNew && !recipe) {
    return (
      <div className="text-center py-16">
        <p className="text-muted-foreground">Recipe not found.</p>
        <Link href="/recipes">
          <Button variant="outline" className="mt-4">Back to Recipe Library</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/recipes">
          <span className="hover:text-foreground cursor-pointer inline-flex items-center gap-1">
            <ChevronLeft className="h-3.5 w-3.5" /> Recipe Library
          </span>
        </Link>
      </div>

      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{isNew ? "New Recipe" : "Edit Recipe"}</h1>
          <p className="text-muted-foreground mt-1">
            {isNew
              ? "Add ingredients, macros, steps, and media for this recipe."
              : "Update this recipe’s details and save your changes."}
          </p>
        </div>
      </div>

      <Card>
        <CardContent className="pt-6 space-y-6">
          <div className="space-y-1.5">
            <Label>Name *</Label>
            <Input
              placeholder="e.g. Spinach & Feta Omelette"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea
              placeholder="Brief description..."
              rows={3}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Image URL</Label>
              <Input
                placeholder="https://..."
                value={form.imageUrl}
                onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Video URL</Label>
              <Input
                placeholder="https://..."
                value={form.videoUrl}
                onChange={(e) => setForm((f) => ({ ...f, videoUrl: e.target.value }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Serving size</Label>
              <Input
                placeholder="e.g. 1 serving"
                value={form.servingSize}
                onChange={(e) => setForm((f) => ({ ...f, servingSize: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Calories</Label>
              <Input
                type="number"
                placeholder="320"
                value={form.calories}
                onChange={(e) => setForm((f) => ({ ...f, calories: e.target.value }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label>Protein (g)</Label>
              <Input
                type="number"
                placeholder="24"
                value={form.protein}
                onChange={(e) => setForm((f) => ({ ...f, protein: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Carbs (g)</Label>
              <Input
                type="number"
                placeholder="6"
                value={form.carbs}
                onChange={(e) => setForm((f) => ({ ...f, carbs: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Fats (g)</Label>
              <Input
                type="number"
                placeholder="12"
                value={form.fats}
                onChange={(e) => setForm((f) => ({ ...f, fats: e.target.value }))}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>
              Ingredients <span className="text-muted-foreground font-normal">(one per line)</span>
            </Label>
            <Textarea
              placeholder={"2 eggs\n1 cup fresh spinach\n30g feta cheese"}
              rows={5}
              value={form.ingredients}
              onChange={(e) => setForm((f) => ({ ...f, ingredients: e.target.value }))}
            />
          </div>

          <div className="space-y-1.5">
            <Label>
              Steps <span className="text-muted-foreground font-normal">(one per line)</span>
            </Label>
            <Textarea
              placeholder={"Whisk the eggs\nSauté spinach until wilted\nPour eggs, cook 2 min"}
              rows={5}
              value={form.steps}
              onChange={(e) => setForm((f) => ({ ...f, steps: e.target.value }))}
            />
          </div>

          <div className="space-y-1.5">
            <Label>
              Food swaps <span className="text-muted-foreground font-normal">(one per line)</span>
            </Label>
            <Textarea
              placeholder={"Swap feta for cottage cheese\nUse egg whites only"}
              rows={4}
              value={form.foodSwaps}
              onChange={(e) => setForm((f) => ({ ...f, foodSwaps: e.target.value }))}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Notes</Label>
            <Textarea
              placeholder="Optional notes..."
              rows={3}
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t">
            <Link href="/recipes">
              <Button variant="outline">Cancel</Button>
            </Link>
            <Button onClick={handleSubmit} disabled={saving}>
              {isNew ? "Create Recipe" : "Save Changes"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
