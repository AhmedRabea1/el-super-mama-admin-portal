import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, Link, useLocation } from "wouter";
import { programsApi, phasesApi, type Phase } from "@/lib/programs-api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Plus, ChevronRight, Pencil, Trash2, Layers, Copy } from "lucide-react";
import { toast } from "sonner";

interface PhaseFormData {
  name: string;
  description: string;
  orderIndex: string;
  isHidden: boolean;
}
const emptyPhaseForm = (): PhaseFormData => ({
  name: "",
  description: "",
  orderIndex: "0",
  isHidden: false,
});

export default function ProgramDetail() {
  const { id } = useParams<{ id: string }>();
  const programId = Number(id);
  const qc = useQueryClient();
  const [, navigate] = useLocation();

  const [showPhaseForm, setShowPhaseForm] = useState(false);
  const [editingPhase, setEditingPhase] = useState<Phase | null>(null);
  const [phaseForm, setPhaseForm] = useState<PhaseFormData>(emptyPhaseForm());
  const [deletePhaseId, setDeletePhaseId] = useState<number | null>(null);
  const [showDuplicateConfirm, setShowDuplicateConfirm] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-program", programId],
    queryFn: () => programsApi.get(programId),
    enabled: !!programId,
  });

  const createPhaseMutation = useMutation({
    mutationFn: (d: PhaseFormData) =>
      phasesApi.create(programId, {
        name: d.name,
        description: d.description || undefined,
        orderIndex: Number(d.orderIndex),
        isHidden: d.isHidden,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-program", programId] });
      toast.success("Phase created");
      setShowPhaseForm(false);
      setPhaseForm(emptyPhaseForm());
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updatePhaseMutation = useMutation({
    mutationFn: ({ phaseId, data }: { phaseId: number; data: PhaseFormData }) =>
      phasesApi.update(phaseId, {
        name: data.name,
        description: data.description || undefined,
        orderIndex: Number(data.orderIndex),
        isHidden: data.isHidden,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-program", programId] });
      toast.success("Phase updated");
      setEditingPhase(null);
      setShowPhaseForm(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deletePhaseMutation = useMutation({
    mutationFn: (phaseId: number) => phasesApi.delete(phaseId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-program", programId] });
      toast.success("Phase deleted");
      setDeletePhaseId(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const visibilityMutation = useMutation({
    mutationFn: ({ phaseId, isHidden }: { phaseId: number; isHidden: boolean }) =>
      phasesApi.setVisibility(phaseId, isHidden),
    onSuccess: (phase) => {
      qc.invalidateQueries({ queryKey: ["admin-program", programId] });
      qc.invalidateQueries({ queryKey: ["admin-phase", phase.id] });
      toast.success(phase.isHidden ? "Phase hidden" : "Phase visible");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const duplicateProgramMutation = useMutation({
    mutationFn: () => programsApi.duplicate(programId),
    onSuccess: (newProgram) => {
      qc.invalidateQueries({ queryKey: ["admin-programs"] });
      toast.success(`Duplicated as “${newProgram.name}”`);
      navigate("/programs");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const openCreatePhase = () => {
    setEditingPhase(null);
    setPhaseForm({ ...emptyPhaseForm(), orderIndex: String((data?.phases?.length ?? 0)) });
    setShowPhaseForm(true);
  };

  const openEditPhase = (phase: Phase) => {
    setEditingPhase(phase);
    setPhaseForm({
      name: phase.name,
      description: phase.description ?? "",
      orderIndex: String(phase.orderIndex),
      isHidden: phase.isHidden ?? false,
    });
    setShowPhaseForm(true);
  };

  const handlePhaseSubmit = () => {
    if (!phaseForm.name.trim()) { toast.error("Name is required"); return; }
    if (editingPhase) {
      updatePhaseMutation.mutate({ phaseId: editingPhase.id, data: phaseForm });
    } else {
      createPhaseMutation.mutate(phaseForm);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="text-center py-16">
        <p className="text-muted-foreground">Program not found.</p>
        <Link href="/programs"><Button variant="outline" className="mt-4">Back to Programs</Button></Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Breadcrumb + Duplicate Program */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Link href="/programs"><span className="hover:text-foreground cursor-pointer">Programs</span></Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-foreground font-medium">{data.name}</span>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowDuplicateConfirm(true)}
          disabled={duplicateProgramMutation.isPending}
        >
          <Copy className="h-3.5 w-3.5 mr-1.5" /> Duplicate Program
        </Button>
      </div>

      {/* Program Info */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="text-2xl">{data.name}</CardTitle>
              <p className="text-sm font-mono text-muted-foreground mt-1">{data.slug}</p>
            </div>
            <div className="flex items-center gap-2">
              {data.isHidden && <Badge variant="secondary">Hidden</Badge>}
              {data.category && <Badge variant="outline" className="capitalize">{data.category}</Badge>}
            </div>
          </div>
          {data.description && <p className="text-sm text-muted-foreground mt-2">{data.description}</p>}
        </CardHeader>
      </Card>

      {/* Phases */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Phases</h2>
          <Button size="sm" onClick={openCreatePhase}>
            <Plus className="h-4 w-4 mr-1" /> Add Phase
          </Button>
        </div>

        {data.phases.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12 gap-3 text-center">
              <Layers className="h-8 w-8 text-muted-foreground" />
              <div>
                <p className="font-medium">No phases yet</p>
                <p className="text-sm text-muted-foreground">Add a phase (e.g. "Foundation", "Trimester 1").</p>
              </div>
              <Button size="sm" onClick={openCreatePhase}><Plus className="h-4 w-4 mr-1" />Add Phase</Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {data.phases.map((phase, idx) => (
              <Card key={phase.id} className="hover:shadow-md transition-shadow">
                <CardContent className="flex items-center gap-4 py-4 px-6">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary shrink-0">
                    {idx + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold">{phase.name}</p>
                      {phase.isHidden && <Badge variant="secondary">Hidden</Badge>}
                    </div>
                    {phase.description && (
                      <p className="text-sm text-muted-foreground truncate">{phase.description}</p>
                    )}
                    <p className="text-xs text-muted-foreground mt-0.5">Order: {phase.orderIndex}</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="flex items-center gap-2">
                      <Label htmlFor={`phase-visible-${phase.id}`} className="text-xs text-muted-foreground">
                        Visible
                      </Label>
                      <Switch
                        id={`phase-visible-${phase.id}`}
                        checked={!phase.isHidden}
                        disabled={visibilityMutation.isPending}
                        onCheckedChange={(checked) =>
                          visibilityMutation.mutate({ phaseId: phase.id, isHidden: !checked })
                        }
                      />
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => openEditPhase(phase)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => setDeletePhaseId(phase.id)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                    <Link href={`/phases/${phase.id}`}>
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

      {/* Phase Form Dialog */}
      <Dialog open={showPhaseForm} onOpenChange={(o) => { if (!o) { setShowPhaseForm(false); setEditingPhase(null); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editingPhase ? "Edit Phase" : "New Phase"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Name *</Label>
              <Input
                placeholder="e.g. Foundation, Trimester 1"
                value={phaseForm.name}
                onChange={(e) => setPhaseForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea
                placeholder="Brief description..."
                rows={2}
                value={phaseForm.description}
                onChange={(e) => setPhaseForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Order Index</Label>
              <Input
                type="number"
                value={phaseForm.orderIndex}
                onChange={(e) => setPhaseForm((f) => ({ ...f, orderIndex: e.target.value }))}
              />
            </div>
            <div className="flex items-center justify-between rounded-lg border px-3 py-2.5">
              <div>
                <Label htmlFor="phase-hidden">Hidden</Label>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Hidden phases stay in admin but are hidden from the app.
                </p>
              </div>
              <Switch
                id="phase-hidden"
                checked={phaseForm.isHidden}
                onCheckedChange={(v) => setPhaseForm((f) => ({ ...f, isHidden: v }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setShowPhaseForm(false); setEditingPhase(null); }}>Cancel</Button>
            <Button onClick={handlePhaseSubmit} disabled={createPhaseMutation.isPending || updatePhaseMutation.isPending}>
              {editingPhase ? "Save Changes" : "Create Phase"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Phase Confirm */}
      <AlertDialog open={deletePhaseId !== null} onOpenChange={(o) => { if (!o) setDeletePhaseId(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Phase?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the phase and all its weeks, days, and exercises.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => deletePhaseId !== null && deletePhaseMutation.mutate(deletePhaseId)}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Duplicate Program Confirm */}
      <AlertDialog open={showDuplicateConfirm} onOpenChange={setShowDuplicateConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Duplicate this program?</AlertDialogTitle>
            <AlertDialogDescription>
              A full copy of <strong>{data.name}</strong> will be created, including all phases, weeks, days, and content. You&apos;ll return to the programs list.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setShowDuplicateConfirm(false);
                duplicateProgramMutation.mutate();
              }}
            >
              Duplicate Program
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
