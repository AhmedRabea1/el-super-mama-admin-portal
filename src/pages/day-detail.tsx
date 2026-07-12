import { useState, useCallback, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, Link, useLocation } from "wouter";
import { daysApi, exercisesApi } from "@/lib/programs-api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { ChevronRight, Save, Plus, Trash2, AlertCircle, CheckCircle2, Copy, ClipboardPaste } from "lucide-react";
import { toast } from "sonner";

// ── Types ─────────────────────────────────────────────────────────────────────

type Template = "strength" | "walking" | "mobility";

interface Row { _id: string; name: string; sets: string; reps: string; rest: string; notes: string; videoUrl: string; }
type RowKey = keyof Omit<Row, "_id">;
interface ColDef { key: RowKey; label: string; placeholder: string; thClass: string; tdClass: string; }

interface InfoForm {
  title: string; dayNumber: string; dayType: string; dayLabel: string;
  duration: string; rpe: string; equipment: string; isGym: boolean;
  workoutGoal: string; instructions: string; coachNotes: string; notes: string;
  videoUrl: string;
}

// ── Column definitions ────────────────────────────────────────────────────────

const WARMUP_COLS: ColDef[] = [
  { key: "name",     label: "Exercise Name", placeholder: "e.g. 360 Breathing",      thClass: "w-[35%]", tdClass: "font-medium" },
  { key: "sets",     label: "Sets",          placeholder: "2",                        thClass: "w-14",    tdClass: "text-center" },
  { key: "reps",     label: "Reps / Time",   placeholder: "6 breaths",                thClass: "w-24",    tdClass: "" },
  { key: "notes",    label: "Notes",         placeholder: "Slow controlled",          thClass: "flex-1",  tdClass: "" },
  { key: "videoUrl", label: "Video URL",     placeholder: "https://…",               thClass: "w-36",    tdClass: "" },
];

const MAIN_COLS: ColDef[] = [
  { key: "name",     label: "Exercise Name", placeholder: "e.g. Goblet Squat",        thClass: "w-[28%]", tdClass: "font-medium" },
  { key: "sets",     label: "Sets",          placeholder: "3",                        thClass: "w-12",    tdClass: "text-center" },
  { key: "reps",     label: "Reps",          placeholder: "10",                       thClass: "w-16",    tdClass: "text-center" },
  { key: "rest",     label: "Rest",          placeholder: "60s",                      thClass: "w-14",    tdClass: "text-center" },
  { key: "notes",    label: "Notes",         placeholder: "RPE 5",                    thClass: "flex-1",  tdClass: "" },
  { key: "videoUrl", label: "Video URL",     placeholder: "https://…",               thClass: "w-36",    tdClass: "" },
];

const COOLDOWN_COLS: ColDef[] = [
  { key: "name",     label: "Exercise Name", placeholder: "e.g. Hip Flexor Stretch",  thClass: "w-[40%]", tdClass: "font-medium" },
  { key: "reps",     label: "Time / Reps",   placeholder: "30 sec",                   thClass: "w-24",    tdClass: "" },
  { key: "notes",    label: "Notes",         placeholder: "Hold steady",              thClass: "flex-1",  tdClass: "" },
  { key: "videoUrl", label: "Video URL",     placeholder: "https://…",               thClass: "w-36",    tdClass: "" },
];

const MOBILITY_COLS: ColDef[] = [
  { key: "name",     label: "Movement Name", placeholder: "e.g. Hip 90/90 Stretch",   thClass: "w-[40%]", tdClass: "font-medium" },
  { key: "reps",     label: "Reps / Time",   placeholder: "30 sec or 10 reps",         thClass: "w-28",    tdClass: "" },
  { key: "notes",    label: "Notes",         placeholder: "Hold, breathe",            thClass: "flex-1",  tdClass: "" },
  { key: "videoUrl", label: "Video URL",     placeholder: "https://…",               thClass: "w-36",    tdClass: "" },
];

const DAY_LABELS = ["none", "A", "B", "C", "D"];

// ── Helpers ───────────────────────────────────────────────────────────────────

function uid() { return Math.random().toString(36).slice(2, 9); }
function newRow(p: Partial<Row> = {}): Row {
  return { _id: uid(), name: "", sets: "", reps: "", rest: "", notes: "", videoUrl: "", ...p };
}

function parsePaste(text: string, cols: ColDef[]): Partial<Row>[] {
  return text.split("\n").map(l => l.trimEnd()).filter(Boolean).map(line => {
    const parts = line.split("\t");
    const row: Partial<Row> = {};
    cols.forEach((col, i) => { row[col.key] = parts[i]?.trim() ?? ""; });
    return row;
  });
}

function focusCell(tableId: string, r: number, c: number) {
  const el = document.querySelector<HTMLInputElement>(`[data-t="${tableId}"][data-r="${r}"][data-c="${c}"]`);
  el?.focus(); el?.select();
}

function rowsFromExercises(exs: any[], section: string): Row[] {
  const filtered = exs.filter(e => (e.section ?? "main") === section);
  return filtered.length ? filtered.map(e => newRow({
    name: e.name ?? "", sets: e.sets ?? "", reps: e.reps ?? "",
    rest: e.rest ?? "", notes: e.notes ?? "", videoUrl: e.videoUrl ?? "",
  })) : [newRow()];
}

function getTemplate(dayType: string | undefined): Template {
  if (dayType === "walking") return "walking";
  if (dayType === "mobility") return "mobility";
  return "strength";
}

// ── SpreadsheetTable ──────────────────────────────────────────────────────────

function SpreadsheetTable({
  tableId, cols, rows, setRows, setDirty, accent, emoji, title,
}: {
  tableId: string; cols: ColDef[]; rows: Row[];
  setRows: React.Dispatch<React.SetStateAction<Row[]>>;
  setDirty: () => void;
  accent: string; emoji: string; title: string;
}) {
  const addRowAfter = useCallback((idx: number) => {
    setRows(p => { const n = [...p]; n.splice(idx + 1, 0, newRow()); return n; });
    setDirty();
    setTimeout(() => focusCell(tableId, idx + 1, 0), 30);
  }, [tableId, setRows, setDirty]);

  const delRow = useCallback((idx: number) => {
    setRows(p => p.length === 1 ? [newRow()] : p.filter((_, i) => i !== idx));
    setDirty();
  }, [setRows, setDirty]);

  const updateCell = useCallback((rowIdx: number, key: RowKey, val: string) => {
    setRows(p => { const n = [...p]; n[rowIdx] = { ...n[rowIdx], [key]: val }; return n; });
    setDirty();
  }, [setRows, setDirty]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>, ri: number, ci: number) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const next = ci + (e.shiftKey ? -1 : 1);
      if (next >= 0 && next < cols.length) focusCell(tableId, ri, next);
      else if (!e.shiftKey) {
        if (ri < rows.length - 1) focusCell(tableId, ri + 1, 0);
        else addRowAfter(ri);
      } else if (ri > 0) focusCell(tableId, ri - 1, cols.length - 1);
    } else if (e.key === "Enter") {
      e.preventDefault(); addRowAfter(ri);
    } else if (e.key === "Backspace" && e.currentTarget.value === "" && ci === 0 && rows.length > 1) {
      e.preventDefault(); delRow(ri);
      setTimeout(() => focusCell(tableId, Math.max(0, ri - 1), 0), 30);
    } else if (e.key === "ArrowDown" && ri < rows.length - 1) { e.preventDefault(); focusCell(tableId, ri + 1, ci); }
    else if (e.key === "ArrowUp" && ri > 0) { e.preventDefault(); focusCell(tableId, ri - 1, ci); }
  }, [tableId, cols.length, rows.length, addRowAfter, delRow]);

  const handlePaste = useCallback((e: React.ClipboardEvent<HTMLInputElement>, ri: number, ci: number) => {
    const text = e.clipboardData.getData("text");
    if (!text.includes("\n") && !text.includes("\t")) return;
    e.preventDefault();
    const parsed = parsePaste(text, cols.slice(ci));
    if (!parsed.length) return;
    setRows(p => {
      const n = [...p];
      parsed.forEach((pr, i) => {
        const ti = ri + i;
        if (ti < n.length) n[ti] = { ...n[ti], ...pr };
        else n.push(newRow(pr));
      });
      return n;
    });
    setDirty();
    setTimeout(() => focusCell(tableId, ri + parsed.length - 1, 0), 30);
  }, [tableId, cols, setRows, setDirty]);

  const filled = rows.filter(r => r.name.trim()).length;

  return (
    <div>
      <div className={`flex items-center gap-2 px-4 py-3 border-b ${accent}`}>
        <span className="text-base">{emoji}</span>
        <h3 className="font-semibold text-sm">{title}</h3>
        <span className="text-xs text-muted-foreground ml-1">{filled} exercise{filled !== 1 ? "s" : ""}</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="bg-muted/30">
              <th className="w-8 px-2 py-2 text-xs font-medium text-muted-foreground border-b border-r border-border/40 text-center">#</th>
              {cols.map(col => (
                <th key={col.key} className={`px-3 py-2 text-xs font-medium text-muted-foreground border-b border-r border-border/40 text-left ${col.thClass}`}>
                  {col.label}
                </th>
              ))}
              <th className="w-8 border-b border-border/40" />
            </tr>
          </thead>
          <tbody>
            {rows.map((row, ri) => (
              <tr key={row._id} className="group border-b border-border/30 hover:bg-muted/20 transition-colors">
                <td className="px-2 text-xs text-muted-foreground text-center border-r border-border/30 select-none w-8">{ri + 1}</td>
                {cols.map((col, ci) => (
                  <td key={col.key} className="p-0 border-r border-border/30">
                    <input
                      data-t={tableId} data-r={ri} data-c={ci}
                      type={col.key === "videoUrl" ? "url" : "text"}
                      value={row[col.key]}
                      placeholder={col.placeholder}
                      onChange={e => updateCell(ri, col.key, e.target.value)}
                      onKeyDown={e => handleKeyDown(e, ri, ci)}
                      onPaste={e => handlePaste(e, ri, ci)}
                      className={[
                        "h-9 w-full bg-transparent px-3 text-sm outline-none",
                        "placeholder:text-muted-foreground/35",
                        "focus:bg-blue-50/70 dark:focus:bg-blue-950/30 focus:ring-inset focus:ring-1 focus:ring-blue-400/50",
                        col.tdClass,
                      ].join(" ")}
                    />
                  </td>
                ))}
                <td className="w-8 px-1">
                  <button onClick={() => delRow(ri)}
                    className="opacity-0 group-hover:opacity-100 p-1 rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="px-4 py-2 border-t border-border/30">
        <button onClick={() => addRowAfter(rows.length - 1)}
          className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors">
          <Plus className="h-3.5 w-3.5" /> Add row
          <span className="text-muted-foreground/50 ml-1">· Enter to add · Tab to move</span>
        </button>
      </div>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────

export default function DayDetail() {
  const { id } = useParams<{ id: string }>();
  const dayId = Number(id);
  const qc = useQueryClient();
  const [, navigate] = useLocation();

  const [info, setInfo] = useState<InfoForm>({
    title: "", dayNumber: "1", dayType: "training", dayLabel: "",
    duration: "", rpe: "", equipment: "", isGym: false,
    workoutGoal: "", instructions: "", coachNotes: "", notes: "", videoUrl: "",
  });
  const [infoDirty, setInfoDirty] = useState(false);

  const [warmup,   setWarmup]   = useState<Row[]>([newRow()]);
  const [main,     setMain]     = useState<Row[]>([newRow()]);
  const [cooldown, setCooldown] = useState<Row[]>([newRow()]);
  const [mobility, setMobility] = useState<Row[]>([newRow()]);
  const [exDirty,  setExDirty]  = useState(false);
  const [savedCount, setSavedCount] = useState<number | null>(null);
  const [showDuplicateConfirm, setShowDuplicateConfirm] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-day", dayId],
    queryFn: () => daysApi.get(dayId),
    enabled: !!dayId,
  });

  const template: Template = getTemplate(data?.dayType);

  useEffect(() => {
    if (!data) return;
    setInfo({
      title: data.title ?? "",
      dayNumber: String(data.dayNumber),
      dayType: data.dayType ?? "training",
      dayLabel: data.dayLabel ?? "",
      duration: data.duration ?? "",
      rpe: data.rpe ?? "",
      equipment: data.equipment ?? "",
      isGym: data.isGym ?? false,
      workoutGoal: data.workoutGoal ?? "",
      instructions: data.instructions ?? "",
      coachNotes: data.coachNotes ?? "",
      notes: data.notes ?? "",
      videoUrl: data.videoUrl ?? "",
    });
    const exs = data.exercises ?? [];
    setWarmup(rowsFromExercises(exs, "warmup"));
    setMain(rowsFromExercises(exs, "main"));
    setCooldown(rowsFromExercises(exs, "cooldown"));
    setMobility(rowsFromExercises(exs, "mobility"));
    setSavedCount(exs.length);
    setInfoDirty(false);
    setExDirty(false);
  }, [data]);

  const patchInfo = (patch: Partial<InfoForm>) => { setInfo(f => ({ ...f, ...patch })); setInfoDirty(true); };
  const setExDirtyTrue = useCallback(() => setExDirty(true), []);

  // ── Mutations ─────────────────────────────────────────────────────────────

  const saveInfoMutation = useMutation({
    mutationFn: () => daysApi.update(dayId, {
      title: info.title, dayNumber: Number(info.dayNumber), dayType: info.dayType,
      dayLabel: info.dayLabel || undefined, duration: info.duration || undefined,
      rpe: info.rpe || undefined, equipment: info.equipment || undefined,
      isGym: info.isGym, workoutGoal: info.workoutGoal || undefined,
      instructions: info.instructions || undefined, coachNotes: info.coachNotes || undefined,
      notes: info.notes || undefined, videoUrl: info.videoUrl || undefined,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-day", dayId] });
      setInfoDirty(false);
      toast.success("Day info saved");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const saveExercisesMutation = useMutation({
    mutationFn: () => {
      const tmpl = getTemplate(data?.dayType);
      let all: Array<{ name: string; sets?: string; reps?: string; rest?: string; notes?: string; videoUrl?: string; section: string }> = [];
      if (tmpl === "strength") {
        all = [
          ...warmup.filter(r => r.name.trim()).map(r => ({ name: r.name, sets: r.sets, reps: r.reps, notes: r.notes, videoUrl: r.videoUrl, section: "warmup" })),
          ...main.filter(r => r.name.trim()).map(r => ({ name: r.name, sets: r.sets, reps: r.reps, rest: r.rest, notes: r.notes, videoUrl: r.videoUrl, section: "main" })),
          ...cooldown.filter(r => r.name.trim()).map(r => ({ name: r.name, reps: r.reps, notes: r.notes, videoUrl: r.videoUrl, section: "cooldown" })),
        ];
      } else if (tmpl === "mobility") {
        all = mobility.filter(r => r.name.trim()).map(r => ({ name: r.name, reps: r.reps, notes: r.notes, videoUrl: r.videoUrl, section: "mobility" }));
      }
      return exercisesApi.bulkSave(dayId, all);
    },
    onSuccess: result => {
      qc.invalidateQueries({ queryKey: ["admin-day", dayId] });
      setSavedCount(result.exercises.length);
      setExDirty(false);
      toast.success(`Saved ${result.exercises.length} exercise${result.exercises.length !== 1 ? "s" : ""}`);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const duplicateMutation = useMutation({
    mutationFn: () => daysApi.duplicate(dayId),
    onSuccess: newDay => { toast.success(`Duplicated to Day ${newDay.dayNumber}`); navigate(`/days/${newDay.id}`); },
    onError: (e: Error) => toast.error(e.message),
  });

  // ── Computed ──────────────────────────────────────────────────────────────

  const filledEx = template === "mobility"
    ? mobility.filter(r => r.name.trim()).length
    : [...warmup, ...main, ...cooldown].filter(r => r.name.trim()).length;

  // ── Loading / not found ───────────────────────────────────────────────────

  if (isLoading) return (
    <div className="space-y-6">
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-56 w-full" />
      <Skeleton className="h-96 w-full" />
    </div>
  );

  if (!data) return <div className="text-center py-16 text-muted-foreground">Day not found.</div>;

  // ── Render ────────────────────────────────────────────────────────────────

  const templateBadge = {
    strength: { label: "💪 Strength", color: "bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300" },
    walking:  { label: "🚶 Walking",  color: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300"   },
    mobility: { label: "🧘 Mobility", color: "bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300"      },
  }[template];

  return (
    <div className="space-y-6 animate-in fade-in duration-500">

      {/* ── Breadcrumb + actions ── */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 text-sm text-muted-foreground flex-wrap">
          <Link href="/programs"><span className="hover:text-foreground cursor-pointer">Programs</span></Link>
          <ChevronRight className="h-3 w-3" />
          <Link href={`/weeks/${data.weekId}`}><span className="hover:text-foreground cursor-pointer">Week</span></Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-foreground font-medium">
            Day {data.dayNumber}{data.dayLabel ? ` (${data.dayLabel})` : ""} — {data.title}
          </span>
          <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${templateBadge.color}`}>
            {templateBadge.label}
          </span>
        </div>
        <Button variant="outline" size="sm" onClick={() => setShowDuplicateConfirm(true)} disabled={duplicateMutation.isPending}>
          <Copy className="h-3.5 w-3.5 mr-1.5" /> Duplicate Day
        </Button>
      </div>

      {/* ════════════════════════════════════════════════════════════════════
          STRENGTH TEMPLATE
      ════════════════════════════════════════════════════════════════════ */}
      {template === "strength" && (
        <>
          {/* Info card */}
          <Card>
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Workout Information</CardTitle>
                {infoDirty
                  ? <span className="flex items-center gap-1 text-xs text-amber-600 font-medium"><AlertCircle className="h-3.5 w-3.5" /> Unsaved</span>
                  : <span className="flex items-center gap-1 text-xs text-green-600 font-medium"><CheckCircle2 className="h-3.5 w-3.5" /> Saved</span>}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Day Name *</Label>
                  <Input placeholder="e.g. Full Body Strength" value={info.title}
                    onChange={e => patchInfo({ title: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Day Label</Label>
                  <Select value={info.dayLabel || "none"} onValueChange={v => patchInfo({ dayLabel: v === "none" ? "" : v })}>
                    <SelectTrigger><SelectValue placeholder="A / B / C / D" /></SelectTrigger>
                    <SelectContent>
                      {DAY_LABELS.map(l => <SelectItem key={l} value={l}>{l === "none" ? "— none —" : l}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Day Number</Label>
                  <Input type="number" min="1" value={info.dayNumber}
                    onChange={e => patchInfo({ dayNumber: e.target.value })} />
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-end">
                <div className="space-y-1.5">
                  <Label className="text-xs">Duration</Label>
                  <Input placeholder="e.g. 45 min" value={info.duration} onChange={e => patchInfo({ duration: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Est. RPE</Label>
                  <Input placeholder="e.g. 6–7" value={info.rpe} onChange={e => patchInfo({ rpe: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Equipment Needed</Label>
                  <Input placeholder="e.g. Dumbbells, mat" value={info.equipment} onChange={e => patchInfo({ equipment: e.target.value })} />
                </div>
                <div className="flex items-center gap-3 h-10 pb-0.5">
                  <Switch checked={info.isGym} onCheckedChange={v => patchInfo({ isGym: v })} />
                  <Label className="text-xs cursor-pointer">{info.isGym ? "🏋️ Gym" : "🏠 Home"}</Label>
                </div>
              </div>
              <Separator />
              <div className="space-y-1.5">
                <Label className="text-xs">Workout Goal</Label>
                <Input placeholder="e.g. Build lower body strength and core stability" value={info.workoutGoal}
                  onChange={e => patchInfo({ workoutGoal: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Workout Instructions</Label>
                <Textarea placeholder="Describe format, circuits, timing…" rows={3} value={info.instructions}
                  onChange={e => patchInfo({ instructions: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Coach Notes</Label>
                <Textarea placeholder="Safety cues, modifications for this stage…" rows={2} value={info.coachNotes}
                  onChange={e => patchInfo({ coachNotes: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">📌 Highlighted Note (shown to user)</Label>
                <Textarea placeholder="Important tip shown as a callout in the app…" rows={2} value={info.notes}
                  onChange={e => patchInfo({ notes: e.target.value })} />
              </div>
              <div className="flex justify-end">
                <Button size="sm" onClick={() => saveInfoMutation.mutate()} disabled={saveInfoMutation.isPending || !infoDirty}>
                  <Save className="h-3.5 w-3.5 mr-1.5" />
                  {saveInfoMutation.isPending ? "Saving…" : "Save Day Info"}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Exercise builder */}
          <Card className="overflow-hidden">
            <CardHeader className="pb-3 border-b">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <CardTitle className="text-base">Exercise Builder</CardTitle>
                  <p className="text-sm text-muted-foreground mt-0.5">Paste from Google Sheets, Excel, or any spreadsheet.</p>
                </div>
                <div className="flex items-center gap-2">
                  {exDirty
                    ? <span className="flex items-center gap-1 text-xs text-amber-600 font-medium"><AlertCircle className="h-3.5 w-3.5" /> {filledEx} row{filledEx !== 1 ? "s" : ""} unsaved</span>
                    : savedCount !== null && <span className="flex items-center gap-1 text-xs text-green-600 font-medium"><CheckCircle2 className="h-3.5 w-3.5" /> {savedCount} saved</span>}
                  <Button size="sm" onClick={() => saveExercisesMutation.mutate()} disabled={saveExercisesMutation.isPending || !exDirty}>
                    <Save className="h-4 w-4 mr-1.5" />
                    {saveExercisesMutation.isPending ? "Saving…" : "Save Exercises"}
                  </Button>
                </div>
              </div>
            </CardHeader>
            <div className="flex items-center gap-2 bg-blue-50 dark:bg-blue-950/30 border-b border-blue-100 dark:border-blue-900 px-4 py-2 text-xs text-blue-700 dark:text-blue-300">
              <ClipboardPaste className="h-3.5 w-3.5 shrink-0" />
              <span><strong>Paste tip:</strong> Copy tab-separated rows from any spreadsheet and paste into a Name cell.</span>
            </div>
            <div className="divide-y divide-border/50">
              <SpreadsheetTable tableId="warmup" cols={WARMUP_COLS} rows={warmup} setRows={setWarmup}
                setDirty={setExDirtyTrue} accent="bg-orange-50/60 dark:bg-orange-950/20" emoji="🔥" title="Warm-Up" />
              <SpreadsheetTable tableId="main" cols={MAIN_COLS} rows={main} setRows={setMain}
                setDirty={setExDirtyTrue} accent="bg-violet-50/60 dark:bg-violet-950/20" emoji="💪" title="Main Workout" />
              <SpreadsheetTable tableId="cooldown" cols={COOLDOWN_COLS} rows={cooldown} setRows={setCooldown}
                setDirty={setExDirtyTrue} accent="bg-teal-50/60 dark:bg-teal-950/20" emoji="🧘" title="Cool Down" />
            </div>
            <div className="flex items-center justify-between gap-3 px-4 py-3 border-t bg-muted/20">
              <p className="text-xs text-muted-foreground">Saving replaces all exercises for this day. Empty rows are ignored.</p>
              <Button size="sm" onClick={() => saveExercisesMutation.mutate()} disabled={saveExercisesMutation.isPending || !exDirty}>
                <Save className="h-4 w-4 mr-1.5" />
                {saveExercisesMutation.isPending ? "Saving…" : "Save Exercises"}
              </Button>
            </div>
          </Card>
        </>
      )}

      {/* ════════════════════════════════════════════════════════════════════
          WALKING TEMPLATE
      ════════════════════════════════════════════════════════════════════ */}
      {template === "walking" && (
        <Card>
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base">🚶 Walking Day</CardTitle>
                <p className="text-sm text-muted-foreground mt-0.5">Duration, intensity, and coaching details</p>
              </div>
              {infoDirty
                ? <span className="flex items-center gap-1 text-xs text-amber-600 font-medium"><AlertCircle className="h-3.5 w-3.5" /> Unsaved</span>
                : <span className="flex items-center gap-1 text-xs text-green-600 font-medium"><CheckCircle2 className="h-3.5 w-3.5" /> Saved</span>}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Day Name *</Label>
                <Input placeholder="e.g. Morning Walk" value={info.title} onChange={e => patchInfo({ title: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Day Number</Label>
                <Input type="number" min="1" value={info.dayNumber} onChange={e => patchInfo({ dayNumber: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Walking Duration</Label>
                <Input placeholder="e.g. 30 minutes" value={info.duration} onChange={e => patchInfo({ duration: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Walking Intensity</Label>
                <Input placeholder="e.g. Moderate, conversational pace" value={info.equipment} onChange={e => patchInfo({ equipment: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Target RPE</Label>
                <Input placeholder="e.g. 4–5 out of 10" value={info.rpe} onChange={e => patchInfo({ rpe: e.target.value })} />
              </div>
            </div>
            <Separator />
            <div className="space-y-1.5">
              <Label className="text-xs">Daily Goal</Label>
              <Input placeholder="e.g. Build cardiovascular endurance and promote recovery" value={info.workoutGoal}
                onChange={e => patchInfo({ workoutGoal: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Notes / Coach Cues</Label>
              <Textarea placeholder="Breathing tips, posture, modifications for pregnancy / postpartum…" rows={3} value={info.coachNotes}
                onChange={e => patchInfo({ coachNotes: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">📌 Highlighted Note (shown to user)</Label>
              <Textarea placeholder="Important tip shown as a callout in the app…" rows={2} value={info.notes}
                onChange={e => patchInfo({ notes: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Video URL (walking technique or coaching)</Label>
              <Input type="url" placeholder="https://…" value={info.videoUrl} onChange={e => patchInfo({ videoUrl: e.target.value })} />
            </div>
            <div className="flex justify-end">
              <Button size="sm" onClick={() => saveInfoMutation.mutate()} disabled={saveInfoMutation.isPending || !infoDirty}>
                <Save className="h-3.5 w-3.5 mr-1.5" />
                {saveInfoMutation.isPending ? "Saving…" : "Save Walking Day"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ════════════════════════════════════════════════════════════════════
          MOBILITY TEMPLATE
      ════════════════════════════════════════════════════════════════════ */}
      {template === "mobility" && (
        <>
          {/* Info card */}
          <Card>
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base">🧘 Mobility Day</CardTitle>
                  <p className="text-sm text-muted-foreground mt-0.5">Flow details and coach notes</p>
                </div>
                {infoDirty
                  ? <span className="flex items-center gap-1 text-xs text-amber-600 font-medium"><AlertCircle className="h-3.5 w-3.5" /> Unsaved</span>
                  : <span className="flex items-center gap-1 text-xs text-green-600 font-medium"><CheckCircle2 className="h-3.5 w-3.5" /> Saved</span>}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Mobility Flow Name *</Label>
                  <Input placeholder="e.g. Hip & Thoracic Flow" value={info.title} onChange={e => patchInfo({ title: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Estimated Duration</Label>
                  <Input placeholder="e.g. 20 minutes" value={info.duration} onChange={e => patchInfo({ duration: e.target.value })} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Coach Notes</Label>
                <Textarea placeholder="Flow cues, breathing, postpartum / prenatal modifications…" rows={3} value={info.coachNotes}
                  onChange={e => patchInfo({ coachNotes: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">📌 Highlighted Note (shown to user)</Label>
                <Textarea placeholder="Important tip shown as a callout…" rows={2} value={info.notes}
                  onChange={e => patchInfo({ notes: e.target.value })} />
              </div>
              <div className="flex justify-end">
                <Button size="sm" onClick={() => saveInfoMutation.mutate()} disabled={saveInfoMutation.isPending || !infoDirty}>
                  <Save className="h-3.5 w-3.5 mr-1.5" />
                  {saveInfoMutation.isPending ? "Saving…" : "Save Flow Info"}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Movement table */}
          <Card className="overflow-hidden">
            <CardHeader className="pb-3 border-b">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <CardTitle className="text-base">Movement Flow</CardTitle>
                  <p className="text-sm text-muted-foreground mt-0.5">Add movements with reps/time and video links.</p>
                </div>
                <div className="flex items-center gap-2">
                  {exDirty
                    ? <span className="flex items-center gap-1 text-xs text-amber-600 font-medium"><AlertCircle className="h-3.5 w-3.5" /> {filledEx} unsaved</span>
                    : savedCount !== null && <span className="flex items-center gap-1 text-xs text-green-600 font-medium"><CheckCircle2 className="h-3.5 w-3.5" /> {savedCount} saved</span>}
                  <Button size="sm" onClick={() => saveExercisesMutation.mutate()} disabled={saveExercisesMutation.isPending || !exDirty}>
                    <Save className="h-4 w-4 mr-1.5" />
                    {saveExercisesMutation.isPending ? "Saving…" : "Save Movements"}
                  </Button>
                </div>
              </div>
            </CardHeader>
            <div className="flex items-center gap-2 bg-teal-50 dark:bg-teal-950/30 border-b border-teal-100 dark:border-teal-900 px-4 py-2 text-xs text-teal-700 dark:text-teal-300">
              <ClipboardPaste className="h-3.5 w-3.5 shrink-0" />
              <span><strong>Paste tip:</strong> Copy tab-separated rows (Movement · Reps/Time · Video) from any spreadsheet.</span>
            </div>
            <SpreadsheetTable tableId="mobility" cols={MOBILITY_COLS} rows={mobility} setRows={setMobility}
              setDirty={setExDirtyTrue} accent="bg-teal-50/60 dark:bg-teal-950/20" emoji="🧘" title="Mobility Flow" />
            <div className="flex items-center justify-between gap-3 px-4 py-3 border-t bg-muted/20">
              <p className="text-xs text-muted-foreground">Saving replaces all movements for this day.</p>
              <Button size="sm" onClick={() => saveExercisesMutation.mutate()} disabled={saveExercisesMutation.isPending || !exDirty}>
                <Save className="h-4 w-4 mr-1.5" />
                {saveExercisesMutation.isPending ? "Saving…" : "Save Movements"}
              </Button>
            </div>
          </Card>
        </>
      )}

      {/* ── Duplicate confirm ── */}
      <AlertDialog open={showDuplicateConfirm} onOpenChange={setShowDuplicateConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Duplicate this day?</AlertDialogTitle>
            <AlertDialogDescription>
              A copy of <strong>Day {data.dayNumber} — {data.title}</strong> will be added to the same week, including all content.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => { setShowDuplicateConfirm(false); duplicateMutation.mutate(); }}>
              Duplicate
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
