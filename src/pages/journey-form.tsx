import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useParams, useLocation } from "wouter";
import { journeysApi, type Journey, type JourneyInput } from "@/lib/journeys-api";
import { programsApi } from "@/lib/programs-api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { ChevronLeft, ChevronUp, ChevronDown, Dumbbell } from "lucide-react";
import { toast } from "sonner";

interface JourneyFormData {
  name: string;
  description: string;
  priceInUsd: string;
  priceInEgp: string;
  programIds: number[];
}

const emptyForm = (): JourneyFormData => ({
  name: "",
  description: "",
  priceInUsd: "",
  priceInEgp: "",
  programIds: [],
});

function toNumberOrNull(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : null;
}

function formToInput(form: JourneyFormData): JourneyInput {
  return {
    name: form.name.trim(),
    description: form.description.trim() || null,
    priceInUsd: toNumberOrNull(form.priceInUsd),
    priceInEgp: toNumberOrNull(form.priceInEgp),
    programIds: form.programIds,
  };
}

function journeyToForm(journey: Journey): JourneyFormData {
  return {
    name: journey.name ?? "",
    description: journey.description ?? "",
    priceInUsd: journey.priceInUsd != null ? String(journey.priceInUsd) : "",
    priceInEgp: journey.priceInEgp != null ? String(journey.priceInEgp) : "",
    programIds: (journey.programs ?? []).map((p) => p.id),
  };
}

export default function JourneyForm() {
  const { id } = useParams<{ id?: string }>();
  const isNew = !id || id === "new";
  const journeyId = isNew ? null : Number(id);
  const [, setLocation] = useLocation();
  const qc = useQueryClient();
  const [form, setForm] = useState<JourneyFormData>(emptyForm());

  const { data: journey, isLoading: journeyLoading } = useQuery({
    queryKey: ["admin-journey", journeyId],
    queryFn: () => journeysApi.get(journeyId!),
    enabled: journeyId != null && Number.isFinite(journeyId),
  });

  const { data: programsData, isLoading: programsLoading } = useQuery({
    queryKey: ["admin-programs"],
    queryFn: () => programsApi.list(),
  });

  const programs = programsData?.programs ?? [];
  const programsById = new Map(programs.map((p) => [p.id, p]));

  useEffect(() => {
    if (journey) setForm(journeyToForm(journey));
  }, [journey]);

  const createMutation = useMutation({
    mutationFn: (d: JourneyInput) => journeysApi.create(d),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-journeys"] });
      toast.success("Journey created");
      setLocation("/journeys");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateMutation = useMutation({
    mutationFn: (d: JourneyInput) => journeysApi.patch(journeyId!, d),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-journeys"] });
      qc.invalidateQueries({ queryKey: ["admin-journey", journeyId] });
      toast.success("Journey updated");
      setLocation("/journeys");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const handleSubmit = () => {
    if (!form.name.trim()) {
      toast.error("Name is required");
      return;
    }
    if (form.programIds.length === 0) {
      toast.error("Select at least one program");
      return;
    }
    const payload = formToInput(form);
    if (isNew) {
      createMutation.mutate(payload);
    } else {
      updateMutation.mutate(payload);
    }
  };

  const toggleProgram = (programId: number) => {
    setForm((f) => {
      if (f.programIds.includes(programId)) {
        return { ...f, programIds: f.programIds.filter((id) => id !== programId) };
      }
      return { ...f, programIds: [...f.programIds, programId] };
    });
  };

  const moveProgram = (index: number, direction: -1 | 1) => {
    setForm((f) => {
      const next = [...f.programIds];
      const target = index + direction;
      if (target < 0 || target >= next.length) return f;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...f, programIds: next };
    });
  };

  const saving = createMutation.isPending || updateMutation.isPending;

  if (!isNew && journeyLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (!isNew && !journey) {
    return (
      <div className="text-center py-16">
        <p className="text-muted-foreground">Journey not found.</p>
        <Link href="/journeys">
          <Button variant="outline" className="mt-4">Back to Journeys</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/journeys">
          <span className="hover:text-foreground cursor-pointer inline-flex items-center gap-1">
            <ChevronLeft className="h-3.5 w-3.5" /> Journeys
          </span>
        </Link>
      </div>

      <div>
        <h1 className="text-3xl font-bold tracking-tight">{isNew ? "New Journey" : "Edit Journey"}</h1>
        <p className="text-muted-foreground mt-1">
          {isNew
            ? "Combine programs into a priced journey bundle."
            : "Update this journey’s details and program order."}
        </p>
      </div>

      <Card>
        <CardContent className="pt-6 space-y-6">
          <div className="space-y-1.5 max-w-xl">
            <Label>Name *</Label>
            <Input
              placeholder="e.g. Full Pregnancy Bundle"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea
              placeholder="e.g. 1st + 2nd trimester combined"
              rows={3}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl">
            <div className="space-y-1.5">
              <Label>Price (EGP)</Label>
              <Input
                type="number"
                min="0"
                step="1"
                placeholder="900"
                value={form.priceInEgp}
                onChange={(e) => setForm((f) => ({ ...f, priceInEgp: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Price (USD)</Label>
              <Input
                type="number"
                min="0"
                step="0.01"
                placeholder="39.99"
                value={form.priceInUsd}
                onChange={(e) => setForm((f) => ({ ...f, priceInUsd: e.target.value }))}
              />
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <Label>Programs *</Label>
              <p className="text-xs text-muted-foreground mt-0.5">
                Select programs and reorder them — order is saved as programIds.
              </p>
            </div>

            {form.programIds.length > 0 && (
              <div className="space-y-2 rounded-lg border p-3 bg-muted/20">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                  Order ({form.programIds.length})
                </p>
                {form.programIds.map((pid, index) => {
                  const program = programsById.get(pid) ?? journey?.programs?.find((p) => p.id === pid);
                  return (
                    <div
                      key={pid}
                      className="flex items-center gap-2 rounded-md border bg-background px-3 py-2"
                    >
                      <span className="text-xs font-bold text-primary w-5">{index + 1}</span>
                      <Dumbbell className="h-4 w-4 text-primary shrink-0" />
                      <span className="flex-1 text-sm font-medium truncate">
                        {program?.name ?? `Program #${pid}`}
                      </span>
                      {program?.category && (
                        <Badge variant="outline" className="capitalize shrink-0">{program.category}</Badge>
                      )}
                      <div className="flex gap-0.5 shrink-0">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          disabled={index === 0}
                          onClick={() => moveProgram(index, -1)}
                        >
                          <ChevronUp className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          disabled={index === form.programIds.length - 1}
                          onClick={() => moveProgram(index, 1)}
                        >
                          <ChevronDown className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {programsLoading ? (
              <Skeleton className="h-32 w-full" />
            ) : programs.length === 0 ? (
              <Card>
                <CardContent className="py-8 text-center">
                  <p className="text-sm text-muted-foreground">No programs yet. Create programs first.</p>
                  <Link href="/programs">
                    <Button variant="outline" size="sm" className="mt-3">Go to Programs</Button>
                  </Link>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-2">
                {programs.map((program) => {
                  const selected = form.programIds.includes(program.id);
                  return (
                    <div
                      key={program.id}
                      className={`flex items-center gap-3 rounded-lg border px-4 py-3 cursor-pointer transition-colors ${
                        selected ? "border-primary/40 bg-primary/5" : "hover:bg-muted/40"
                      }`}
                      onClick={() => toggleProgram(program.id)}
                    >
                      <Checkbox
                        checked={selected}
                        onCheckedChange={() => toggleProgram(program.id)}
                        onClick={(e) => e.stopPropagation()}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{program.name}</p>
                        {program.description && (
                          <p className="text-xs text-muted-foreground truncate">{program.description}</p>
                        )}
                      </div>
                      {program.category && (
                        <Badge variant="outline" className="capitalize shrink-0">{program.category}</Badge>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t">
            <Link href="/journeys">
              <Button variant="outline">Cancel</Button>
            </Link>
            <Button onClick={handleSubmit} disabled={saving}>
              {isNew ? "Create Journey" : "Save Changes"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
