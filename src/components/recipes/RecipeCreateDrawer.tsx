import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { recipesApi, type Recipe } from "@/lib/recipes-api";
import {
  emptyRecipeForm,
  recipeFormToInput,
  type RecipeFormData,
} from "@/lib/recipe-form";
import { RecipeFormFields } from "@/components/recipes/RecipeFormFields";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { toast } from "sonner";

interface RecipeCreateDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (recipe: Recipe) => void;
}

export function RecipeCreateDrawer({
  open,
  onOpenChange,
  onCreated,
}: RecipeCreateDrawerProps) {
  const qc = useQueryClient();
  const [form, setForm] = useState<RecipeFormData>(emptyRecipeForm());

  useEffect(() => {
    if (open) setForm(emptyRecipeForm());
  }, [open]);

  const createMutation = useMutation({
    mutationFn: () => recipesApi.create(recipeFormToInput(form)),
    onSuccess: (recipe) => {
      qc.invalidateQueries({ queryKey: ["admin-recipes"] });
      qc.invalidateQueries({ queryKey: ["admin-recipes-for-plans"] });
      toast.success("Recipe created");
      onCreated(recipe);
      onOpenChange(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const handleCreate = () => {
    if (!form.name.trim()) {
      toast.error("Name is required");
      return;
    }
    createMutation.mutate();
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-xl flex flex-col gap-0 p-0"
      >
        <SheetHeader className="px-6 pt-6 pb-4 border-b shrink-0">
          <SheetTitle>Create recipe</SheetTitle>
          <SheetDescription>
            Add a new recipe and assign it to this meal.
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          <RecipeFormFields
            form={form}
            onChange={(patch) => setForm((f) => ({ ...f, ...patch }))}
          />
        </div>

        <SheetFooter className="px-6 py-4 border-t shrink-0 sm:justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={createMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleCreate}
            disabled={createMutation.isPending}
          >
            {createMutation.isPending ? "Creating..." : "Create recipe"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
