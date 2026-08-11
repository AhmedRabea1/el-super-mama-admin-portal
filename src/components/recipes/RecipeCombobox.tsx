import { useMemo, useState } from "react";
import type { Recipe } from "@/lib/recipes-api";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { Check, ChevronsUpDown } from "lucide-react";

interface RecipeComboboxProps {
  recipes: Recipe[];
  value?: string;
  onChange: (recipeId: string) => void;
  placeholder?: string;
  invalid?: boolean;
  disabled?: boolean;
}

export function RecipeCombobox({
  recipes,
  value,
  onChange,
  placeholder = "Select recipe",
  invalid = false,
  disabled = false,
}: RecipeComboboxProps) {
  const [open, setOpen] = useState(false);

  const selected = useMemo(
    () => recipes.find((recipe) => String(recipe.id) === value),
    [recipes, value],
  );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-invalid={invalid}
          disabled={disabled}
          className={cn(
            "w-full justify-between font-normal",
            !selected && "text-muted-foreground",
            invalid && "border-destructive focus-visible:ring-destructive",
          )}
        >
          <span className="truncate">
            {selected?.name ?? placeholder}
          </span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[var(--radix-popover-trigger-width)] p-0"
        align="start"
      >
        <Command>
          <CommandInput placeholder="Search recipes..." />
          <CommandList className="max-h-60">
            <CommandEmpty>
              {recipes.length === 0 ? "No recipes yet" : "No recipes found"}
            </CommandEmpty>
            <CommandGroup>
              {recipes.map((recipe) => {
                const recipeId = String(recipe.id);
                return (
                  <CommandItem
                    key={recipe.id}
                    value={`${recipe.name} ${recipeId}`}
                    onSelect={() => {
                      onChange(recipeId);
                      setOpen(false);
                    }}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4",
                        value === recipeId ? "opacity-100" : "opacity-0",
                      )}
                    />
                    <span className="truncate">{recipe.name}</span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
