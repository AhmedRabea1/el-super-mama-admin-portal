import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useParams, useLocation } from "wouter";
import { recipesApi, type RecipeInput } from "@/lib/recipes-api";
import {
  emptyRecipeForm,
  recipeFormToInput,
  recipeToForm,
  resolveRecipeImageUrl,
  type RecipeFormData,
} from "@/lib/recipe-form";
import { RecipeFormFields } from "@/components/recipes/RecipeFormFields";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ChevronLeft } from "lucide-react";
import { toast } from "sonner";

export default function RecipeForm() {
  const { id } = useParams<{ id?: string }>();
  const isNew = !id || id === "new";
  const recipeId = isNew ? null : Number(id);
  const [, setLocation] = useLocation();
  const qc = useQueryClient();
  const [form, setForm] = useState<RecipeFormData>(emptyRecipeForm());
  const [imageFile, setImageFile] = useState<File | null>(null);

  const { data: recipe, isLoading } = useQuery({
    queryKey: ["admin-recipe", recipeId],
    queryFn: () => recipesApi.get(recipeId!),
    enabled: recipeId != null && Number.isFinite(recipeId),
  });

  useEffect(() => {
    if (recipe) {
      setForm(recipeToForm(recipe));
      setImageFile(null);
    }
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

  const [isUploading, setIsUploading] = useState(false);

  const handleSubmit = async () => {
    if (!form.name.trim()) {
      toast.error("Name is required");
      return;
    }

    try {
      setIsUploading(true);
      const imageUrl = await resolveRecipeImageUrl(imageFile, form.imageUrl);
      const payload = recipeFormToInput(form, imageUrl);
      if (isNew) {
        createMutation.mutate(payload);
      } else {
        updateMutation.mutate(payload);
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to upload image");
    } finally {
      setIsUploading(false);
    }
  };

  const saving = isUploading || createMutation.isPending || updateMutation.isPending;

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
          <RecipeFormFields
            form={form}
            onChange={(patch) => setForm((f) => ({ ...f, ...patch }))}
            imageFile={imageFile}
            onImageFileChange={setImageFile}
          />

          <div className="flex justify-end gap-2 pt-2 border-t">
            <Link href="/recipes">
              <Button variant="outline">Cancel</Button>
            </Link>
            <Button onClick={handleSubmit} disabled={saving}>
              {isUploading
                ? "Uploading image..."
                : isNew
                  ? "Create Recipe"
                  : "Save Changes"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
