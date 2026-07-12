import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { phasesApi, weeksApi, type Week } from "@/lib/programs-api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { ChevronRight, Plus, Pencil, Trash2, Calendar } from "lucide-react";
import { toast } from "sonner";

interface WeekFormData { weekNumber: string; title: string; description: string; }
const emptyWeekForm = (): WeekFormData => ({ weekNumber: "1", title: "", description: "" });

export default function PhaseDetail() {
  const { id } = useParams<{ id: string }>();
  const phaseId = Number(id);
  const qc = useQueryClient();

  const [showWeekForm, setShowWeekForm] = useState(false);
  const [editingWeek, setEditingWeek] = useState<Week | null>(null);
  const [weekForm, setWeekForm] = useState<WeekFormData>(emptyWeekForm());
  const [deleteWeekId, setDeleteWeekId] = useState<number | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-phase", phaseId],
    queryFn: () => phasesApi.get(phaseId),
    enabled: !!phaseId,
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

  if (isLoading) return (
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
      <div className="flex items-center gap-2 text-sm text-muted-foreground flex-wrap">
        <Link href="/programs"><span className="hover:text-foreground cursor-pointer">Programs</span></Link>
        <ChevronRight className="h-3 w-3" />
        <Link href={`/programs/${data.programId}`}><span className="hover:text-foreground cursor-pointer">Program</span></Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-foreground font-medium">{data.name}</span>
      </div>

      <Card>
        <CardContent className="pt-6">
          <h1 className="text-2xl font-bold">{data.name}</h1>
          {data.description && <p className="text-muted-foreground mt-1">{data.description}</p>}
        </CardContent>
      </Card>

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
    </div>
  );
}
