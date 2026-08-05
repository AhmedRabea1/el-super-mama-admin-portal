import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RecipeImageUpload } from "@/components/recipes/RecipeImageUpload";
import type { RecipeFormData } from "@/lib/recipe-form";

interface RecipeFormFieldsProps {
  form: RecipeFormData;
  onChange: (patch: Partial<RecipeFormData>) => void;
  imageFile: File | null;
  onImageFileChange: (file: File | null) => void;
}

export function RecipeFormFields({
  form,
  onChange,
  imageFile,
  onImageFileChange,
}: RecipeFormFieldsProps) {
  return (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <Label>Name *</Label>
        <Input
          placeholder="e.g. Spinach & Feta Omelette"
          value={form.name}
          onChange={(e) => onChange({ name: e.target.value })}
        />
      </div>

      <div className="space-y-1.5">
        <Label>Description</Label>
        <Textarea
          placeholder="Brief description..."
          rows={3}
          value={form.description}
          onChange={(e) => onChange({ description: e.target.value })}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <RecipeImageUpload
          imageUrl={form.imageUrl}
          imageFile={imageFile}
          onFileChange={onImageFileChange}
          onClearSavedUrl={() => onChange({ imageUrl: "" })}
        />
        <div className="space-y-1.5">
          <Label>Video URL</Label>
          <Input
            placeholder="https://..."
            value={form.videoUrl}
            onChange={(e) => onChange({ videoUrl: e.target.value })}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label>Serving size</Label>
          <Input
            placeholder="e.g. 1 serving"
            value={form.servingSize}
            onChange={(e) => onChange({ servingSize: e.target.value })}
          />
        </div>
        <div className="space-y-1.5">
          <Label>Calories</Label>
          <Input
            type="number"
            placeholder="320"
            value={form.calories}
            onChange={(e) => onChange({ calories: e.target.value })}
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
            onChange={(e) => onChange({ protein: e.target.value })}
          />
        </div>
        <div className="space-y-1.5">
          <Label>Carbs (g)</Label>
          <Input
            type="number"
            placeholder="6"
            value={form.carbs}
            onChange={(e) => onChange({ carbs: e.target.value })}
          />
        </div>
        <div className="space-y-1.5">
          <Label>Fats (g)</Label>
          <Input
            type="number"
            placeholder="12"
            value={form.fats}
            onChange={(e) => onChange({ fats: e.target.value })}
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
          onChange={(e) => onChange({ ingredients: e.target.value })}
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
          onChange={(e) => onChange({ steps: e.target.value })}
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
          onChange={(e) => onChange({ foodSwaps: e.target.value })}
        />
      </div>

      <div className="space-y-1.5">
        <Label>Notes</Label>
        <Textarea
          placeholder="Optional notes..."
          rows={3}
          value={form.notes}
          onChange={(e) => onChange({ notes: e.target.value })}
        />
      </div>
    </div>
  );
}
