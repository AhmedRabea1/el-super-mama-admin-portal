import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, Link, useLocation } from "wouter";
import { weeksApi, daysApi, type WorkoutDay } from "@/lib/programs-api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { ChevronRight, Plus, Pencil, Trash2, Activity, FileText, StickyNote, Copy } from "lucide-react";
import { toast } from "sonner";

// ── Template definitions ──────────────────────────────────────────────────────

const TEMPLATES = [
  {
    type: "training",
    emoji: "💪",
    label: "Strength",
    desc: "Warm-Up · Main Workout · Cool Down",
    color: "border-violet-300 bg-violet-50 dark:bg-violet-950/30 dark:border-violet-700",
    active: "border-violet-500 bg-violet-100 dark:bg-violet-900/40",
  },
  {
    type: "walking",
    emoji: "🚶",
    label: "Walking Day",
    desc: "Duration · Intensity · RPE · Goal",
    color: "border-green-300 bg-green-50 dark:bg-green-950/30 dark:border-green-700",
    active: "border-green-500 bg-green-100 dark:bg-green-900/40",
  },
  {
    type: "mobility",
    emoji: "🧘",
    label: "Mobility Day",
    desc: "Flow name · Movements table",
    color: "border-teal-300 bg-teal-50 dark:bg-teal-950/30 dark:border-teal-700",
    active: "border-teal-500 bg-teal-100 dark:bg-teal-900/40",
  },
  {
    type: "rest",
    emoji: "😴",
    label: "Rest Day",
    desc: "Recovery — no exercises",
    color: "border-gray-200 bg-gray-50 dark:bg-gray-900/30 dark:border-gray-700",
    active: "border-gray-400 bg-gray-100 dark:bg-gray-800/40",
  },
] as const;

const DAY_TYPE_BADGE: Record<string, { label: string; color: string }> = {
  training: { label: "💪 Strength",  color: "bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300" },
  walking:  { label: "🚶 Walking",   color: "bg-green-100  text-green-700  dark:bg-green-950  dark:text-green-300"  },
  mobility: { label: "🧘 Mobility",  color: "bg-teal-100   text-teal-700   dark:bg-teal-950   dark:text-teal-300"   },
  rest:     { label: "😴 Rest",      color: "bg-gray-100   text-gray-600   dark:bg-gray-800   dark:text-gray-400"   },
};

interface DayFormData { dayNumber: string; title: string; dayType: string; }
const emptyDayForm = (): DayFormData => ({ dayNumber: "1", title: "", dayType: "training" });

// ── Component ─────────────────────────────────────────────────────────────────

export default function WeekDetail() {
  const { id } = useParams<{ id: string }>();
  const weekId = Number(id);
  const qc = useQueryClient();
  const [, navigate] = useLocation();

  const [showDayForm, setShowDayForm] = useState(false);
  const [showDuplicateWeekConfirm, setShowDuplicateWeekConfirm] = useState(false);
  const [editingDay, setEditingDay] = useState<WorkoutDay | null>(null);
  const [dayForm, setDayForm] = useState<DayFormData>(emptyDayForm());
  const [deleteDayId, setDeleteDayId] = useState<number | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-week", weekId],
    queryFn: () => weeksApi.get(weekId),
    enabled: !!weekId,
  });

  const createDayMutation = useMutation({
    mutationFn: (d: DayFormData) =>
      daysApi.create(weekId, { dayNumber: Number(d.dayNumber), title: d.title, dayType: d.dayType }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-week", weekId] });
      toast.success("Day created — open it to add content");
      setShowDayForm(false);
      setDayForm(emptyDayForm());
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateDayMutation = useMutation({
    mutationFn: ({ dayId, data }: { dayId: number; data: DayFormData }) =>
      daysApi.update(dayId, { dayNumber: Number(data.dayNumber), title: data.title, dayType: data.dayType }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-week", weekId] });
      toast.success("Day updated");
      setEditingDay(null);
      setShowDayForm(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteDayMutation = useMutation({
    mutationFn: (dayId: number) => daysApi.delete(dayId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-week", weekId] });
      toast.success("Day deleted");
      setDeleteDayId(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const duplicateWeekMutation = useMutation({
    mutationFn: () => weeksApi.duplicate(weekId),
    onSuccess: newWeek => {
      toast.success(`Duplicated to Week ${newWeek.weekNumber}`);
      navigate(`/weeks/${newWeek.id}`);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const openCreateDay = () => {
    setEditingDay(null);
    setDayForm({ ...emptyDayForm(), dayNumber: String((data?.days?.length ?? 0) + 1) });
    setShowDayForm(true);
  };

  const openEditDay = (d: WorkoutDay) => {
    setEditingDay(d);
    setDayForm({ dayNumber: String(d.dayNumber), title: d.title, dayType: d.dayType });
    setShowDayForm(true);
  };

  const handleDaySubmit = () => {
    if (!dayForm.title.trim()) { toast.error("Day name is required"); return; }
    if (editingDay) {
      updateDayMutation.mutate({ dayId: editingDay.id, data: dayForm });
    } else {
      createDayMutation.mutate(dayForm);
    }
  };

  if (isLoading) return (
    <div className="space-y-6">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-32 w-full" />
    </div>
  );

  if (!data) return <div className="text-center py-16 text-muted-foreground">Week not found.</div>;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">

      {/* Breadcrumb + Duplicate Week */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 text-sm text-muted-foreground flex-wrap">
          <Link href="/programs"><span className="hover:text-foreground cursor-pointer">Programs</span></Link>
          <ChevronRight className="h-3 w-3" />
          <Link href={`/phases/${data.phaseId}`}><span className="hover:text-foreground cursor-pointer">Phase</span></Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-foreground font-medium">Week {data.weekNumber} — {data.title}</span>
        </div>
        <Button variant="outline" size="sm" onClick={() => setShowDuplicateWeekConfirm(true)} disabled={duplicateWeekMutation.isPending}>
          <Copy className="h-3.5 w-3.5 mr-1.5" /> Duplicate Week
        </Button>
      </div>

      <Card>
        <CardContent className="pt-6">
          <h1 className="text-2xl font-bold">Week {data.weekNumber} — {data.title}</h1>
          {data.description && <p className="text-muted-foreground mt-1">{data.description}</p>}
        </CardContent>
      </Card>

      {/* Days list */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold">Workout Days</h2>
            <p className="text-sm text-muted-foreground">
              {data.days.length} day{data.days.length !== 1 ? "s" : ""} — click a day to edit its content
            </p>
          </div>
          <Button size="sm" onClick={openCreateDay}>
            <Plus className="h-4 w-4 mr-1" /> Add Day
          </Button>
        </div>

        {data.days.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12 gap-3 text-center">
              <Activity className="h-8 w-8 text-muted-foreground" />
              <div>
                <p className="font-medium">No days yet</p>
                <p className="text-sm text-muted-foreground">Add a workout day and choose its template — Strength, Walking, or Mobility.</p>
              </div>
              <Button size="sm" onClick={openCreateDay}><Plus className="h-4 w-4 mr-1" />Add Day</Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {data.days.map(day => {
              const badge = DAY_TYPE_BADGE[day.dayType] ?? DAY_TYPE_BADGE.rest;
              return (
                <Card key={day.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="flex items-center gap-4 py-4 px-6">
                    <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center shrink-0">
                      <span className="text-sm font-bold text-muted-foreground">D{day.dayNumber}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold">{day.title}</p>
                        {(day as any).dayLabel && (
                          <span className="text-xs font-bold text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                            {(day as any).dayLabel}
                          </span>
                        )}
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${badge.color}`}>
                          {badge.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        {day.instructions && (
                          <span className="flex items-center gap-1 text-xs text-muted-foreground">
                            <FileText className="h-3 w-3" /> Instructions
                          </span>
                        )}
                        {day.notes && (
                          <span className="flex items-center gap-1 text-xs text-muted-foreground">
                            <StickyNote className="h-3 w-3" /> Notes
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Button variant="ghost" size="icon" onClick={() => openEditDay(day)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => setDeleteDayId(day.id)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                      <Link href={`/days/${day.id}`}>
                        <Button variant="outline" size="sm">
                          Open <ChevronRight className="h-4 w-4 ml-1" />
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Add / Edit Day dialog ── */}
      <Dialog open={showDayForm} onOpenChange={o => { if (!o) { setShowDayForm(false); setEditingDay(null); } }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingDay ? "Edit Day" : "New Workout Day"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-5 py-2">

            {/* Template picker (only on create) */}
            {!editingDay && (
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Choose Template
                </Label>
                <div className="grid grid-cols-2 gap-2">
                  {TEMPLATES.map(t => {
                    const isActive = dayForm.dayType === t.type;
                    return (
                      <button
                        key={t.type}
                        type="button"
                        onClick={() => setDayForm(f => ({ ...f, dayType: t.type }))}
                        className={[
                          "p-3 rounded-lg border-2 text-left transition-all",
                          isActive ? t.active : "border-border bg-card hover:bg-muted/50",
                        ].join(" ")}
                      >
                        <div className="text-xl mb-1">{t.emoji}</div>
                        <div className="font-semibold text-sm">{t.label}</div>
                        <div className="text-xs text-muted-foreground mt-0.5 leading-tight">{t.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Day Number</Label>
                <Input type="number" min="1" value={dayForm.dayNumber}
                  onChange={e => setDayForm(f => ({ ...f, dayNumber: e.target.value }))} />
              </div>
              {editingDay && (
                <div className="space-y-1.5">
                  <Label className="text-xs">Template</Label>
                  <div className={`h-10 px-3 flex items-center rounded-md border text-sm font-medium ${DAY_TYPE_BADGE[dayForm.dayType]?.color ?? ""}`}>
                    {TEMPLATES.find(t => t.type === dayForm.dayType)?.emoji}{" "}
                    {TEMPLATES.find(t => t.type === dayForm.dayType)?.label ?? dayForm.dayType}
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Day Name *</Label>
              <Input
                placeholder={
                  dayForm.dayType === "walking" ? "e.g. Morning Walk" :
                  dayForm.dayType === "mobility" ? "e.g. Hip & Thoracic Flow" :
                  dayForm.dayType === "rest" ? "e.g. Active Recovery" :
                  "e.g. Full Body Strength"
                }
                value={dayForm.title}
                onChange={e => setDayForm(f => ({ ...f, title: e.target.value }))}
              />
            </div>

            {!editingDay && (
              <p className="text-xs text-muted-foreground">
                💡 After creating the day, open it to fill in all the details for the selected template.
              </p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setShowDayForm(false); setEditingDay(null); }}>Cancel</Button>
            <Button onClick={handleDaySubmit} disabled={createDayMutation.isPending || updateDayMutation.isPending}>
              {editingDay ? "Save Changes" : "Create Day"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Duplicate Week confirm ── */}
      <AlertDialog open={showDuplicateWeekConfirm} onOpenChange={setShowDuplicateWeekConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Duplicate this week?</AlertDialogTitle>
            <AlertDialogDescription>
              A full copy of <strong>Week {data.weekNumber} — {data.title}</strong> will be created in the same phase, including all days and content. You'll be taken to the new week.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => { setShowDuplicateWeekConfirm(false); duplicateWeekMutation.mutate(); }}>
              Duplicate Week
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ── Delete Day confirm ── */}
      <AlertDialog open={deleteDayId !== null} onOpenChange={o => { if (!o) setDeleteDayId(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Day?</AlertDialogTitle>
            <AlertDialogDescription>This will permanently delete the day and all its content.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => deleteDayId !== null && deleteDayMutation.mutate(deleteDayId)}
            >Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
