import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useParams, useLocation } from "wouter";
import { plansApi, type Plan, type PlanInput } from "@/lib/plans-api";
import { recipesApi } from "@/lib/recipes-api";
import { RecipeCreateDrawer } from "@/components/recipes/RecipeCreateDrawer";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { ChevronLeft, Copy, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

const MEAL_TYPES = ["breakfast", "lunch", "dinner", "snack"] as const;

interface MealRow {
  mealType: string;
  recipeId: string;
}

interface PlanFormData {
  name: string;
  meals: MealRow[];
}

const emptyMeal = (): MealRow => ({ mealType: "breakfast", recipeId: "" });

const emptyForm = (): PlanFormData => ({
  name: "",
  meals: [emptyMeal()],
});

function formToInput(form: PlanFormData): PlanInput {
  return {
    name: form.name.trim(),
    meals: form.meals.map((m) => ({
      mealType: m.mealType,
      recipeId: Number(m.recipeId),
    })),
  };
}

function planToForm(plan: Plan): PlanFormData {
  return {
    name: plan.name ?? "",
    meals:
      plan.meals?.length > 0
        ? plan.meals.map((m) => ({
            mealType: m.mealType,
            recipeId: String(m.recipeId),
          }))
        : [emptyMeal()],
  };
}

export default function NutritionPlanForm() {
  const { id } = useParams<{ id?: string }>();
  const isNew = !id || id === "new";
  const planId = isNew ? null : Number(id);
  const [, setLocation] = useLocation();
  const qc = useQueryClient();

  const [form, setForm] = useState<PlanFormData>(emptyForm());
  const [showErrors, setShowErrors] = useState(false);
  const [createRecipeMealIndex, setCreateRecipeMealIndex] = useState<number | null>(null);
  const [showDuplicateConfirm, setShowDuplicateConfirm] = useState(false);

  const { data: plan, isLoading: planLoading } = useQuery({
    queryKey: ["admin-plan", planId],
    queryFn: () => plansApi.get(planId!),
    enabled: planId != null && Number.isFinite(planId),
  });

  const { data: recipesData, isLoading: recipesLoading } = useQuery({
    queryKey: ["admin-recipes-for-plans"],
    queryFn: () => recipesApi.list({ page: 1, limit: 100 }),
  });

  const recipes = recipesData?.recipes ?? [];

  useEffect(() => {
    if (plan) setForm(planToForm(plan));
  }, [plan]);

  const createMutation = useMutation({
    mutationFn: (d: PlanInput) => plansApi.create(d),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-plans"] });
      toast.success("Plan created");
      setLocation("/nutrition-plans");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateMutation = useMutation({
    mutationFn: (d: PlanInput) => plansApi.update(planId!, d),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-plans"] });
      qc.invalidateQueries({ queryKey: ["admin-plan", planId] });
      toast.success("Plan updated");
      setLocation("/nutrition-plans");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const duplicateMutation = useMutation({
    mutationFn: () => plansApi.duplicate(planId!),
    onSuccess: (newPlan) => {
      qc.invalidateQueries({ queryKey: ["admin-plans"] });
      toast.success(`Duplicated as “${newPlan.name}”`);
      setLocation("/nutrition-plans");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const handleSubmit = () => {
    setShowErrors(true);

    if (!form.name.trim()) {
      toast.error("Name is required");
      return;
    }

    const missingRecipe = form.meals.findIndex((m) => !m.recipeId);
    if (missingRecipe !== -1) {
      const meal = form.meals[missingRecipe];
      toast.error(`Select a recipe for ${meal.mealType}`);
      return;
    }

    if (form.meals.length === 0) {
      toast.error("Add at least one meal");
      return;
    }

    const payload = formToInput(form);
    if (isNew) {
      createMutation.mutate(payload);
    } else {
      updateMutation.mutate(payload);
    }
  };

  const updateMeal = (index: number, patch: Partial<MealRow>) => {
    setForm((f) => ({
      ...f,
      meals: f.meals.map((m, i) => (i === index ? { ...m, ...patch } : m)),
    }));
  };

  const addMeal = () => {
    setForm((f) => ({ ...f, meals: [...f.meals, emptyMeal()] }));
  };

  const removeMeal = (index: number) => {
    setForm((f) => ({
      ...f,
      meals: f.meals.length <= 1 ? f.meals : f.meals.filter((_, i) => i !== index),
    }));
  };

  const saving = createMutation.isPending || updateMutation.isPending;

  if (!isNew && planLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!isNew && !plan) {
    return (
      <div className="text-center py-16">
        <p className="text-muted-foreground">Plan not found.</p>
        <Link href="/nutrition-plans">
          <Button variant="outline" className="mt-4">Back to Nutrition Plans</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/nutrition-plans">
          <span className="hover:text-foreground cursor-pointer inline-flex items-center gap-1">
            <ChevronLeft className="h-3.5 w-3.5" /> Nutrition Plan
          </span>
        </Link>
      </div>

      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{isNew ? "New Plan" : "Edit Plan"}</h1>
          <p className="text-muted-foreground mt-1">
            {isNew ? "Create a daily meal plan from your recipes." : "Update this plan’s name and meals."}
          </p>
        </div>
        {!isNew && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowDuplicateConfirm(true)}
            disabled={duplicateMutation.isPending}
          >
            <Copy className="h-3.5 w-3.5 mr-1.5" /> Duplicate Plan
          </Button>
        )}
      </div>

      <Card>
        <CardContent className="pt-6 space-y-6">
          <div className="space-y-1.5 max-w-xl">
            <Label>Name *</Label>
            <Input
              placeholder="e.g. Trimester 1 — Balanced Day"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <Label>Meals</Label>
                <p className="text-xs text-muted-foreground mt-0.5">Assign a recipe to each meal.</p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={addMeal}>
                <Plus className="h-3.5 w-3.5 mr-1" /> Add meal
              </Button>
            </div>

            {recipesLoading ? (
              <Skeleton className="h-24 w-full" />
            ) : (
              <div className="space-y-3">
                {form.meals.map((meal, index) => {
                  const recipeMissing = showErrors && !meal.recipeId;
                  return (
                  <div
                    key={index}
                    className={`grid grid-cols-1 sm:grid-cols-[160px_1fr_auto] gap-3 items-start p-4 rounded-lg border bg-muted/20 ${
                      recipeMissing ? "border-destructive/50" : ""
                    }`}
                  >
                    <div className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground">Type *</Label>
                      <Select
                        value={meal.mealType}
                        onValueChange={(v) => updateMeal(index, { mealType: v })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {MEAL_TYPES.map((t) => (
                            <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <Label className={`text-xs ${recipeMissing ? "text-destructive" : "text-muted-foreground"}`}>
                          Recipe *
                        </Label>
                        <button
                          type="button"
                          className="text-xs font-medium text-primary hover:underline"
                          onClick={() => setCreateRecipeMealIndex(index)}
                        >
                          Create recipe
                        </button>
                      </div>
                      <Select
                        value={meal.recipeId || undefined}
                        onValueChange={(v) => updateMeal(index, { recipeId: v })}
                      >
                        <SelectTrigger
                          className={recipeMissing ? "border-destructive focus:ring-destructive" : ""}
                          aria-invalid={recipeMissing}
                        >
                          <SelectValue placeholder="Select recipe" />
                        </SelectTrigger>
                        <SelectContent>
                          {recipes.length === 0 ? (
                            <SelectItem value="__none" disabled>No recipes yet</SelectItem>
                          ) : (
                            recipes.map((r) => (
                              <SelectItem key={r.id} value={String(r.id)}>{r.name}</SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                      <p className={`text-xs min-h-4 ${recipeMissing ? "text-destructive" : "invisible"}`}>
                        Recipe is required for this meal type
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="shrink-0 mt-6"
                      onClick={() => removeMeal(index)}
                      disabled={form.meals.length <= 1}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t">
            <Link href="/nutrition-plans">
              <Button variant="outline">Cancel</Button>
            </Link>
            <Button onClick={handleSubmit} disabled={saving}>
              {isNew ? "Create Plan" : "Save Changes"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <RecipeCreateDrawer
        open={createRecipeMealIndex !== null}
        onOpenChange={(open) => {
          if (!open) setCreateRecipeMealIndex(null);
        }}
        onCreated={(recipe) => {
          if (createRecipeMealIndex !== null) {
            updateMeal(createRecipeMealIndex, { recipeId: String(recipe.id) });
          }
        }}
      />

      {!isNew && plan && (
        <AlertDialog open={showDuplicateConfirm} onOpenChange={setShowDuplicateConfirm}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Duplicate this plan?</AlertDialogTitle>
              <AlertDialogDescription>
                A full copy of <strong>{plan.name}</strong> will be created, including all meals. You&apos;ll return to the plans list.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  setShowDuplicateConfirm(false);
                  duplicateMutation.mutate();
                }}
              >
                Duplicate Plan
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}
