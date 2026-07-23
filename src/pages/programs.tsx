import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { programsApi, type Program } from "@/lib/programs-api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Plus, ChevronRight, Pencil, Trash2, Dumbbell } from "lucide-react";
import { toast } from "sonner";

const CATEGORIES = ["Fitness", "Nutrition"];
const SUB_CATEGORIES = ["Postpartum", "Prenatal", "General"];

function slugFromName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "_")
    .replace(/[^a-z0-9_-]/g, "");
}

interface ProgramFormData {
  slug: string;
  name: string;
  description: string;
  category: string;
  subCategory: string;
  priceInEgp: string;
  priceInUsd: string;
  whatsIncluded: string;
  isHidden: boolean;
}

const emptyForm = (): ProgramFormData => ({
  slug: "",
  name: "",
  description: "",
  category: "",
  subCategory: "",
  priceInEgp: "",
  priceInUsd: "",
  whatsIncluded: "",
  isHidden: false,
});

function toNumberOrNull(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : null;
}

function linesToArray(text: string): string[] {
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
}

export default function Programs() {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Program | null>(null);
  const [form, setForm] = useState<ProgramFormData>(emptyForm());
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-programs"],
    queryFn: () => programsApi.list(),
  });

  const toApiPayload = (d: ProgramFormData) => ({
    slug: d.slug || slugFromName(d.name),
    name: d.name,
    description: d.description || null,
    category: d.category,
    subCategory: d.subCategory || null,
    priceInEgp: toNumberOrNull(d.priceInEgp),
    priceInUsd: toNumberOrNull(d.priceInUsd),
    whatsIncluded: linesToArray(d.whatsIncluded),
    isHidden: d.isHidden,
  });

  const createMutation = useMutation({
    mutationFn: (d: ProgramFormData) => programsApi.create(toApiPayload(d)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-programs"] });
      toast.success("Program created");
      setShowForm(false);
      setForm(emptyForm());
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: ProgramFormData }) =>
      programsApi.update(id, toApiPayload(data)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-programs"] });
      toast.success("Program updated");
      setEditing(null);
      setShowForm(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => programsApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-programs"] });
      toast.success("Program deleted");
      setDeleteId(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const openCreate = () => {
    setForm(emptyForm());
    setEditing(null);
    setShowForm(true);
  };

  const openEdit = (p: Program) => {
    setForm({
      slug: p.slug,
      name: p.name,
      description: p.description ?? "",
      category: p.category ?? "",
      subCategory: p.subCategory ?? "",
      priceInEgp: p.priceInEgp != null ? String(p.priceInEgp) : "",
      priceInUsd: p.priceInUsd != null ? String(p.priceInUsd) : "",
      whatsIncluded: (p.whatsIncluded ?? []).join("\n"),
      isHidden: p.isHidden,
    });
    setEditing(p);
    setShowForm(true);
  };

  const handleSubmit = () => {
    if (!form.name.trim()) {
      toast.error("Name is required");
      return;
    }
    if (!form.category) {
      toast.error("Category is required");
      return;
    }
    if (!form.subCategory) {
      toast.error("Sub category is required");
      return;
    }
    if (editing) {
      updateMutation.mutate({ id: editing.id, data: form });
    } else {
      createMutation.mutate(form);
    }
  };

  const programs = data?.programs ?? [];

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Programs</h1>
          <p className="text-muted-foreground mt-1">Manage workout programs, phases, weeks, and exercises.</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4 mr-2" /> New Program
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-20 w-full" />)}
        </div>
      ) : programs.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 text-center gap-4">
            <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center">
              <Dumbbell className="h-6 w-6 text-muted-foreground" />
            </div>
            <div>
              <p className="font-semibold text-lg">No programs yet</p>
              <p className="text-muted-foreground text-sm mt-1">Create your first workout program to get started.</p>
            </div>
            <Button onClick={openCreate}><Plus className="h-4 w-4 mr-2" />New Program</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {programs.map((p) => (
            <Card key={p.id} className="hover:shadow-md transition-shadow">
              <CardContent className="flex items-center gap-4 py-4 px-6">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <Dumbbell className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold truncate">{p.name}</span>
                    {p.isHidden && <Badge variant="secondary">Hidden</Badge>}
                    {p.category && <Badge variant="outline" className="capitalize">{p.category}</Badge>}
                    {p.subCategory && <Badge variant="secondary" className="capitalize">{p.subCategory}</Badge>}
                    {p.priceInEgp != null && <Badge variant="secondary">{p.priceInEgp} EGP</Badge>}
                    {p.priceInUsd != null && <Badge variant="secondary">${p.priceInUsd}</Badge>}
                  </div>
                  <p className="text-sm text-muted-foreground font-mono">{p.slug}</p>
                  {p.description && (
                    <p className="text-sm text-muted-foreground truncate mt-0.5">{p.description}</p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button variant="ghost" size="icon" onClick={() => openEdit(p)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => setDeleteId(p.id)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                  <Link href={`/programs/${p.id}`}>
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

      {/* Create / Edit Dialog */}
      <Dialog open={showForm} onOpenChange={(o) => { if (!o) { setShowForm(false); setEditing(null); } }}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Program" : "New Program"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Name *</Label>
              <Input
                placeholder="e.g. Pregnancy Journey"
                value={form.name}
                onChange={(e) => {
                  const name = e.target.value;
                  setForm((f) => ({
                    ...f,
                    name,
                    // Auto-generate slug on create; keep existing slug when editing
                    slug: editing ? f.slug : slugFromName(name),
                  }));
                }}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Category *</Label>
              <Select value={form.category} onValueChange={(v) => setForm((f) => ({ ...f, category: v }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Sub category *</Label>
              <Select
                value={form.subCategory || undefined}
                onValueChange={(v) => setForm((f) => ({ ...f, subCategory: v }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select sub category" />
                </SelectTrigger>
                <SelectContent>
                  {SUB_CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Price (EGP)</Label>
                <Input
                  type="number"
                  min="0"
                  step="1"
                  placeholder="1200"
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
                  placeholder="25"
                  value={form.priceInUsd}
                  onChange={(e) => setForm((f) => ({ ...f, priceInUsd: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea
                placeholder="Brief description..."
                rows={3}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>
                What&apos;s included{" "}
                <span className="text-muted-foreground font-normal">(one per line)</span>
              </Label>
              <Textarea
                placeholder={"Weekly workouts\nNutrition guidance\nCommunity access"}
                rows={4}
                value={form.whatsIncluded}
                onChange={(e) => setForm((f) => ({ ...f, whatsIncluded: e.target.value }))}
              />
            </div>
            <div className="flex items-center gap-3">
              <Switch
                checked={form.isHidden}
                onCheckedChange={(v) => setForm((f) => ({ ...f, isHidden: v }))}
              />
              <Label>Hidden (backend-only, not shown in app catalog)</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setShowForm(false); setEditing(null); }}>Cancel</Button>
            <Button
              onClick={handleSubmit}
              disabled={createMutation.isPending || updateMutation.isPending}
            >
              {editing ? "Save Changes" : "Create Program"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <AlertDialog open={deleteId !== null} onOpenChange={(o) => { if (!o) setDeleteId(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Program?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the program and all its phases, weeks, days, and exercises. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => deleteId !== null && deleteMutation.mutate(deleteId)}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
