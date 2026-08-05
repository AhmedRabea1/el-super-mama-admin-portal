import { useEffect, useId, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { ImagePlus, Trash2 } from "lucide-react";

interface RecipeImageUploadProps {
  /** Existing saved image URL (from the recipe) */
  imageUrl: string;
  /** Newly selected local file, if any */
  imageFile: File | null;
  onFileChange: (file: File | null) => void;
  onClearSavedUrl: () => void;
}

export function RecipeImageUpload({
  imageUrl,
  imageFile,
  onFileChange,
  onClearSavedUrl,
}: RecipeImageUploadProps) {
  const inputId = useId();
  const [objectUrl, setObjectUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!imageFile) {
      setObjectUrl(null);
      return;
    }
    const url = URL.createObjectURL(imageFile);
    setObjectUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  const previewUrl = objectUrl || imageUrl || null;
  const helperText = useMemo(() => {
    if (imageFile) return imageFile.name;
    if (imageUrl) return "Current image";
    return "PNG, JPG, or WebP";
  }, [imageFile, imageUrl]);

  const clear = () => {
    onFileChange(null);
    if (imageUrl) onClearSavedUrl();
  };

  return (
    <div className="space-y-1.5">
      <Label htmlFor={inputId}>Image</Label>
      <div className="rounded-lg border border-dashed bg-muted/20 p-3">
        {previewUrl ? (
          <div className="space-y-3">
            <div className="overflow-hidden rounded-md border bg-background">
              <img
                src={previewUrl}
                alt="Recipe preview"
                className="h-40 w-full object-cover"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground truncate">{helperText}</p>
              <div className="flex items-center gap-2 shrink-0">
                <Label
                  htmlFor={inputId}
                  className="cursor-pointer text-xs font-medium text-primary hover:underline"
                >
                  Replace
                </Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={clear}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <Label
            htmlFor={inputId}
            className="flex cursor-pointer flex-col items-center justify-center gap-2 py-8 text-center"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
              <ImagePlus className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-medium">Upload image</p>
              <p className="text-xs text-muted-foreground mt-0.5">{helperText}</p>
            </div>
          </Label>
        )}
        <input
          id={inputId}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0] ?? null;
            onFileChange(file);
            e.target.value = "";
          }}
        />
      </div>
    </div>
  );
}
