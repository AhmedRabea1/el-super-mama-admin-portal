import { useEffect, useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, Link, useLocation } from "wouter";
import {
  programsApi,
  phasesApi,
  weeksApi,
  foodTipsApi,
  type Week,
  type FoodTips,
  type FoodTipsInput,
} from "@/lib/programs-api";
import { calculatePlanMacros, plansApi } from "@/lib/plans-api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { ChevronRight, Plus, Pencil, Trash2, Calendar, UtensilsCrossed, Copy } from "lucide-react";
import { toast } from "sonner";

interface WeekFormData { weekNumber: string; title: string; description: string; }
const emptyWeekForm = (): WeekFormData => ({ weekNumber: "1", title: "", description: "" });

function isNutritionCategory(category?: string | null): boolean {
  return (category ?? "").toLowerCase() === "nutrition";
}

function linesToArray(text: string): string[] {
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
}

interface FoodTipsFormData {
  foodsToFocus: string;
  foodsToLimit: string;
  monthlyTips: string;
}

const emptyFoodTipsForm = (): FoodTipsFormData => ({
  foodsToFocus: "",
  foodsToLimit: "",
  monthlyTips: "",
});

function formToFoodTipsInput(form: FoodTipsFormData): FoodTipsInput {
  return {
    foodsToFocus: linesToArray(form.foodsToFocus),
    foodsToLimit: linesToArray(form.foodsToLimit),
    monthlyTips: linesToArray(form.monthlyTips),
  };
}

function foodTipsToForm(tips: FoodTips): FoodTipsFormData {
  return {
    foodsToFocus: (tips.foodsToFocus ?? []).join("\n"),
    foodsToLimit: (tips.foodsToLimit ?? []).join("\n"),
    monthlyTips: (tips.monthlyTips ?? []).join("\n"),
  };
}

function formatMacro(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

export default function PhaseDetail() {
  const { id } = useParams<{ id: string }>();
  const phaseId = Number(id);
  const qc = useQueryClient();
  const [, navigate] = useLocation();

  const [showWeekForm, setShowWeekForm] = useState(false);
  const [editingWeek, setEditingWeek] = useState<Week | null>(null);
  const [weekForm, setWeekForm] = useState<WeekFormData>(emptyWeekForm());
  const [deleteWeekId, setDeleteWeekId] = useState<number | null>(null);
  const [showDuplicateConfirm, setShowDuplicateConfirm] = useState(false);

  const [foodTipsForm, setFoodTipsForm] = useState<FoodTipsFormData>(emptyFoodTipsForm());
  const [foodTipsId, setFoodTipsId] = useState<number | null>(null);

  const [selectedPlanIds, setSelectedPlanIds] = useState<number[]>([]);
  const [previewPlanId, setPreviewPlanId] = useState<string>("");

  const { data, isLoading } = useQuery({
    queryKey: ["admin-phase", phaseId],
    queryFn: () => phasesApi.get(phaseId),
    enabled: !!phaseId,
  });

  const { data: program, isLoading: programLoading } = useQuery({
    queryKey: ["admin-program", data?.programId],
    queryFn: () => programsApi.get(data!.programId),
    enabled: !!data?.programId,
  });

  const isNutrition = isNutritionCategory(program?.category);

  const { data: foodTips, isLoading: foodTipsLoading } = useQuery({
    queryKey: ["admin-food-tips", phaseId],
    queryFn: () => foodTipsApi.getByPhase(phaseId),
    enabled: !!phaseId && isNutrition,
  });

  const { data: allPlansData, isLoading: plansLoading } = useQuery({
    queryKey: ["admin-plans"],
    queryFn: () => plansApi.list(),
    enabled: !!phaseId && isNutrition,
  });

  useEffect(() => {
    if (data?.plans) {
      setSelectedPlanIds(data.plans.map((p) => p.id));
    }
  }, [data?.plans]);

  useEffect(() => {
    if (foodTips) {
      setFoodTipsForm(foodTipsToForm(foodTips));
      setFoodTipsId(foodTips.id);
    } else if (!foodTipsLoading && isNutrition) {
      setFoodTipsForm(emptyFoodTipsForm());
      setFoodTipsId(null);
    }
  }, [foodTips, foodTipsLoading, isNutrition]);

  const saveFoodTipsMutation = useMutation({
    mutationFn: async (form: FoodTipsFormData) => {
      const payload = formToFoodTipsInput(form);
      if (foodTipsId != null) {
        return foodTipsApi.update(foodTipsId, payload);
      }
      return foodTipsApi.create(phaseId, payload);
    },
    onSuccess: (saved) => {
      qc.invalidateQueries({ queryKey: ["admin-food-tips", phaseId] });
      setFoodTipsId(saved.id);
      toast.success(foodTipsId != null ? "Food and tips updated" : "Food and tips saved");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const savePlansMutation = useMutation({
    mutationFn: (planIds: number[]) =>
      phasesApi.update(phaseId, {
        name: data!.name,
        description: data!.description ?? undefined,
        orderIndex: data!.orderIndex,
        isHidden: data!.isHidden,
        planIds,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-phase", phaseId] });
      toast.success("Plans updated");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const visibilityMutation = useMutation({
    mutationFn: (isHidden: boolean) => phasesApi.setVisibility(phaseId, isHidden),
    onSuccess: (phase) => {
      qc.invalidateQueries({ queryKey: ["admin-phase", phaseId] });
      qc.invalidateQueries({ queryKey: ["admin-program", phase.programId] });
      toast.success(phase.isHidden ? "Phase hidden" : "Phase visible");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const createWeekMutation = useMutation({
    mutationFn: (d: WeekFormData) =>
      weeksApi.create(phaseId, { weekNumber: Number(d.weekNumber), title: d.title, description: d.description || undefined }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-phase", phaseId] });
      toast.success("Week created");
      setShowWeekForm(false);
      setWeekForm(emptyWeekForm());
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateWeekMutation = useMutation({
    mutationFn: ({ weekId, data }: { weekId: number; data: WeekFormData }) =>
      weeksApi.update(weekId, { weekNumber: Number(data.weekNumber), title: data.title, description: data.description || undefined }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-phase", phaseId] });
      toast.success("Week updated");
      setEditingWeek(null);
      setShowWeekForm(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteWeekMutation = useMutation({
    mutationFn: (weekId: number) => weeksApi.delete(weekId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-phase", phaseId] });
      toast.success("Week deleted");
      setDeleteWeekId(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const duplicatePhaseMutation = useMutation({
    mutationFn: () => phasesApi.duplicate(phaseId),
    onSuccess: (newPhase) => {
      qc.invalidateQueries({ queryKey: ["admin-program", newPhase.programId] });
      toast.success(`Duplicated as “${newPhase.name}”`);
      navigate(`/programs/${newPhase.programId}`);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const openCreateWeek = () => {
    setEditingWeek(null);
    setWeekForm({ ...emptyWeekForm(), weekNumber: String((data?.weeks?.length ?? 0) + 1) });
    setShowWeekForm(true);
  };

  const openEditWeek = (w: Week) => {
    setEditingWeek(w);
    setWeekForm({ weekNumber: String(w.weekNumber), title: w.title, description: w.description ?? "" });
    setShowWeekForm(true);
  };

  const handleWeekSubmit = () => {
    if (!weekForm.title.trim()) { toast.error("Title is required"); return; }
    if (editingWeek) {
      updateWeekMutation.mutate({ weekId: editingWeek.id, data: weekForm });
    } else {
      createWeekMutation.mutate(weekForm);
    }
  };

  const handleSaveFoodTips = () => {
    saveFoodTipsMutation.mutate(foodTipsForm);
  };

  const togglePlan = (planId: number) => {
    setSelectedPlanIds((ids) =>
      ids.includes(planId) ? ids.filter((id) => id !== planId) : [...ids, planId],
    );
  };

  const handleSavePlans = () => {
    savePlansMutation.mutate(selectedPlanIds);
  };

  const allPlans = allPlansData?.plans ?? [];
  const assignedPlans = useMemo(
    () => allPlans.filter((plan) => selectedPlanIds.includes(plan.id)),
    [allPlans, selectedPlanIds],
  );

  useEffect(() => {
    if (assignedPlans.length === 0) {
      setPreviewPlanId("");
      return;
    }
    const stillValid = assignedPlans.some((plan) => String(plan.id) === previewPlanId);
    if (!stillValid) {
      setPreviewPlanId(String(assignedPlans[0].id));
    }
  }, [assignedPlans, previewPlanId]);

  const previewPlan = assignedPlans.find((plan) => String(plan.id) === previewPlanId) ?? null;
  const previewMacros = calculatePlanMacros(previewPlan);

  if (isLoading || programLoading) return (
    <div className="space-y-6">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-32 w-full" />
    </div>
  );

  if (!data) return (
    <div className="text-center py-16">
      <p className="text-muted-foreground">Phase not found.</p>
    </div>
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 text-sm text-muted-foreground flex-wrap">
          <Link href="/programs"><span className="hover:text-foreground cursor-pointer">Programs</span></Link>
          <ChevronRight className="h-3 w-3" />
          <Link href={`/programs/${data.programId}`}><span className="hover:text-foreground cursor-pointer">Program</span></Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-foreground font-medium">{data.name}</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Label htmlFor="phase-visible" className="text-xs text-muted-foreground">
              Visible
            </Label>
            <Switch
              id="phase-visible"
              checked={!data.isHidden}
              disabled={visibilityMutation.isPending}
              onCheckedChange={(checked) => visibilityMutation.mutate(!checked)}
            />
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowDuplicateConfirm(true)}
            disabled={duplicatePhaseMutation.isPending}
          >
            <Copy className="h-3.5 w-3.5 mr-1.5" /> Duplicate Phase
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold">{data.name}</h1>
            {data.isHidden && <Badge variant="secondary">Hidden</Badge>}
          </div>
          {data.description && <p className="text-muted-foreground mt-1">{data.description}</p>}
        </CardContent>
      </Card>

      {isNutrition ? (
        <Tabs defaultValue="daily-targets">
          <TabsList>
            <TabsTrigger value="daily-targets">Daily Targets</TabsTrigger>
            <TabsTrigger value="food-and-tips">Food and Tips</TabsTrigger>
            <TabsTrigger value="plans">Plans</TabsTrigger>
          </TabsList>

          <TabsContent value="daily-targets" className="mt-4">
            {plansLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : assignedPlans.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-16 text-center gap-4">
                  <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center">
                    <UtensilsCrossed className="h-6 w-6 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="font-semibold text-lg">No plans assigned</p>
                    <p className="text-muted-foreground text-sm mt-1">
                      Assign plans in the Plans tab to preview daily targets.
                    </p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="pt-6 space-y-5">
                  <div className="space-y-1.5 max-w-md">
                    <Label>Plan</Label>
                    <Select value={previewPlanId} onValueChange={setPreviewPlanId}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a plan" />
                      </SelectTrigger>
                      <SelectContent>
                        {assignedPlans.map((plan) => (
                          <SelectItem key={plan.id} value={String(plan.id)}>
                            {plan.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      Values are calculated from this plan&apos;s recipes.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label>Daily calories (kcal)</Label>
                      <Input readOnly value={formatMacro(previewMacros.calories)} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Carbohydrates (g)</Label>
                      <Input readOnly value={formatMacro(previewMacros.carbs)} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Protein (g)</Label>
                      <Input readOnly value={formatMacro(previewMacros.protein)} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Fat (g)</Label>
                      <Input readOnly value={formatMacro(previewMacros.fats)} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="food-and-tips" className="mt-4">
            {foodTipsLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : (
              <Card>
                <CardContent className="pt-6 space-y-4">
                  <div className="space-y-1.5">
                    <Label>Foods to focus <span className="text-muted-foreground font-normal">(one per line)</span></Label>
                    <Textarea
                      placeholder={"Leafy greens\nLean protein\nWhole grains\nGreek yogurt"}
                      rows={4}
                      value={foodTipsForm.foodsToFocus}
                      onChange={(e) => setFoodTipsForm((f) => ({ ...f, foodsToFocus: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Foods to limit <span className="text-muted-foreground font-normal">(one per line)</span></Label>
                    <Textarea
                      placeholder={"Raw seafood\nUnpasteurized cheese\nHigh-mercury fish\nExcess caffeine"}
                      rows={4}
                      value={foodTipsForm.foodsToLimit}
                      onChange={(e) => setFoodTipsForm((f) => ({ ...f, foodsToLimit: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Monthly tips <span className="text-muted-foreground font-normal">(one per line)</span></Label>
                    <Textarea
                      placeholder={"Stay hydrated — aim for at least 8 glasses of water a day\nStart taking a prenatal vitamin with folic acid"}
                      rows={5}
                      value={foodTipsForm.monthlyTips}
                      onChange={(e) => setFoodTipsForm((f) => ({ ...f, monthlyTips: e.target.value }))}
                    />
                  </div>
                  <div className="flex justify-end">
                    <Button onClick={handleSaveFoodTips} disabled={saveFoodTipsMutation.isPending}>
                      {foodTipsId != null ? "Save Changes" : "Save Food and Tips"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="plans" className="mt-4">
            {plansLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : allPlans.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-16 text-center gap-4">
                  <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center">
                    <UtensilsCrossed className="h-6 w-6 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="font-semibold text-lg">No nutrition plans yet</p>
                    <p className="text-muted-foreground text-sm mt-1">
                      Create plans in Nutrition Plan, then assign them to this phase.
                    </p>
                  </div>
                  <Link href="/nutrition-plans/new">
                    <Button><Plus className="h-4 w-4 mr-2" />Create Plan</Button>
                  </Link>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  {selectedPlanIds.length} of {allPlans.length} plan{allPlans.length !== 1 ? "s" : ""} selected
                </p>

                <div className="space-y-3">
                  {allPlans.map((plan) => {
                    const selected = selectedPlanIds.includes(plan.id);
                    return (
                      <Card
                        key={plan.id}
                        className={`cursor-pointer transition-all hover:shadow-md ${
                          selected ? "border-primary ring-1 ring-primary/30 bg-primary/5" : ""
                        }`}
                        onClick={() => togglePlan(plan.id)}
                      >
                        <CardContent className="flex items-start gap-4 py-4 px-6">
                          <Checkbox
                            checked={selected}
                            onCheckedChange={() => togglePlan(plan.id)}
                            onClick={(e) => e.stopPropagation()}
                            className="mt-1"
                          />
                          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                            <UtensilsCrossed className="h-5 w-5 text-primary" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-semibold">{plan.name}</span>
                              <Badge variant="secondary">{plan.meals?.length ?? 0} meals</Badge>
                              {selected && <Badge variant="default">Selected</Badge>}
                            </div>
                            {plan.meals?.length > 0 && (
                              <div className="mt-2 flex flex-wrap gap-2">
                                {plan.meals.map((meal, idx) => (
                                  <Badge key={idx} variant="outline" className="capitalize font-normal">
                                    {meal.mealType}: {meal.recipe?.name ?? `Recipe #${meal.recipeId}`}
                                  </Badge>
                                ))}
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>

                <div className="flex justify-end">
                  <Button onClick={handleSavePlans} disabled={savePlansMutation.isPending}>
                    Save Plans
                  </Button>
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Weeks</h2>
            <Button size="sm" onClick={openCreateWeek}>
              <Plus className="h-4 w-4 mr-1" /> Add Week
            </Button>
          </div>

          {data.weeks.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12 gap-3 text-center">
                <Calendar className="h-8 w-8 text-muted-foreground" />
                <div>
                  <p className="font-medium">No weeks yet</p>
                  <p className="text-sm text-muted-foreground">Add weeks to this phase.</p>
                </div>
                <Button size="sm" onClick={openCreateWeek}><Plus className="h-4 w-4 mr-1" />Add Week</Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-2">
              {data.weeks.map((week) => (
                <Card key={week.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="flex items-center gap-4 py-4 px-6">
                    <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-950 flex items-center justify-center shrink-0">
                      <span className="text-sm font-bold text-blue-600 dark:text-blue-400">W{week.weekNumber}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold">{week.title}</p>
                      {week.description && <p className="text-sm text-muted-foreground truncate">{week.description}</p>}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Button variant="ghost" size="icon" onClick={() => openEditWeek(week)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => setDeleteWeekId(week.id)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                      <Link href={`/weeks/${week.id}`}>
                        <Button variant="outline" size="sm">
                          Open <ChevronRight className="h-4 w-4 ml-1" />
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      <Dialog open={showWeekForm} onOpenChange={(o) => { if (!o) { setShowWeekForm(false); setEditingWeek(null); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editingWeek ? "Edit Week" : "New Week"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Week Number</Label>
              <Input type="number" min="1" value={weekForm.weekNumber} onChange={(e) => setWeekForm((f) => ({ ...f, weekNumber: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>Title *</Label>
              <Input placeholder="e.g. Week 1 — Build Your Base" value={weekForm.title} onChange={(e) => setWeekForm((f) => ({ ...f, title: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea rows={2} placeholder="What's the focus this week?" value={weekForm.description} onChange={(e) => setWeekForm((f) => ({ ...f, description: e.target.value }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setShowWeekForm(false); setEditingWeek(null); }}>Cancel</Button>
            <Button onClick={handleWeekSubmit} disabled={createWeekMutation.isPending || updateWeekMutation.isPending}>
              {editingWeek ? "Save Changes" : "Create Week"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteWeekId !== null} onOpenChange={(o) => { if (!o) setDeleteWeekId(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Week?</AlertDialogTitle>
            <AlertDialogDescription>This will delete the week and all its workout days and exercises.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => deleteWeekId !== null && deleteWeekMutation.mutate(deleteWeekId)}
            >Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={showDuplicateConfirm} onOpenChange={setShowDuplicateConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Duplicate this phase?</AlertDialogTitle>
            <AlertDialogDescription>
              A full copy of <strong>{data.name}</strong> will be created in the same program, including all weeks, days, and content. You&apos;ll return to the program&apos;s phase list.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setShowDuplicateConfirm(false);
                duplicatePhaseMutation.mutate();
              }}
            >
              Duplicate Phase
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
