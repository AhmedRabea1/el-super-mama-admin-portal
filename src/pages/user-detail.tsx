import { useGetAdminUser, getGetAdminUserQueryKey, useUpdateAdminUser, useDeleteAdminUser } from "@/api-client";
import { useParams, useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, User, Phone, Mail, Calendar, Activity, Save, Trash2, CreditCard } from "lucide-react";
import { format } from "date-fns";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useQueryClient } from "@tanstack/react-query";

export default function UserDetail() {
  const params = useParams();
  const id = parseInt(params.id || "0", 10);
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  
  const { data: user, isLoading } = useGetAdminUser(id, {
    query: { enabled: !!id, queryKey: getGetAdminUserQueryKey(id) }
  });

  const updateMutation = useUpdateAdminUser();
  const deleteMutation = useDeleteAdminUser();

  const [notes, setNotes] = useState("");
  const [isActive, setIsActive] = useState(false);

  useEffect(() => {
    if (user) {
      setNotes(user.notes || "");
      setIsActive(user.isActive);
    }
  }, [user]);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-24" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton className="h-64 lg:col-span-1" />
          <Skeleton className="h-64 lg:col-span-2" />
        </div>
      </div>
    );
  }

  if (!user) {
    return <div>User not found</div>;
  }

  const handleSaveNotes = () => {
    updateMutation.mutate(
      { userId: id, data: { notes } },
      {
        onSuccess: (data) => {
          toast.success("Notes saved successfully");
          queryClient.setQueryData(getGetAdminUserQueryKey(id), (old: any) => 
            old ? { ...old, notes: data.notes } : old
          );
        },
        onError: () => toast.error("Failed to save notes")
      }
    );
  };

  const handleToggleStatus = (checked: boolean) => {
    setIsActive(checked);
    updateMutation.mutate(
      { userId: id, data: { isActive: checked } },
      {
        onSuccess: (data) => {
          toast.success(checked ? "User activated" : "User deactivated");
          queryClient.setQueryData(getGetAdminUserQueryKey(id), (old: any) => 
            old ? { ...old, isActive: data.isActive } : old
          );
        },
        onError: () => {
          toast.error("Failed to update status");
          setIsActive(!checked);
        }
      }
    );
  };

  const handleDelete = () => {
    deleteMutation.mutate(
      { userId: id },
      {
        onSuccess: () => {
          toast.success("User deleted");
          setLocation("/users");
        },
        onError: () => toast.error("Failed to delete user")
      }
    );
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" onClick={() => setLocation("/users")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h1 className="text-2xl font-bold tracking-tight">User Profile</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Details */}
        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-4">
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xl">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <CardTitle className="text-xl">{user.name}</CardTitle>
                    <Badge variant={user.isActive ? "default" : "secondary"} className="mt-1">
                      {user.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3 text-sm">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium text-foreground">{user.email}</span>
              </div>
              {user.phone && (
                <div className="flex items-center gap-3 text-sm">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium text-foreground">{user.phone}</span>
                </div>
              )}
              <div className="flex items-center gap-3 text-sm">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">Joined <span className="font-medium text-foreground">{format(new Date(user.createdAt), "MMMM d, yyyy")}</span></span>
              </div>
              {user.lastLoginAt && (
                <div className="flex items-center gap-3 text-sm">
                  <Activity className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">Last login <span className="font-medium text-foreground">{format(new Date(user.lastLoginAt), "MMM d, h:mm a")}</span></span>
                </div>
              )}

              <div className="pt-4 border-t mt-4 flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="active-status">Account Status</Label>
                  <p className="text-xs text-muted-foreground">Allow login</p>
                </div>
                <Switch 
                  id="active-status" 
                  checked={isActive}
                  onCheckedChange={handleToggleStatus}
                  disabled={updateMutation.isPending}
                />
              </div>

              <div className="pt-4 border-t mt-4">
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive" className="w-full" disabled={deleteMutation.isPending}>
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete User
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This action cannot be undone. This will permanently delete the user
                        account and all associated data.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Internal Notes</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Textarea 
                placeholder="Add notes about this user..." 
                className="min-h-[100px]"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
              <Button 
                onClick={handleSaveNotes} 
                disabled={updateMutation.isPending || notes === (user.notes || "")}
                className="w-full"
              >
                <Save className="h-4 w-4 mr-2" />
                Save Notes
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Subs and Tx */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Subscriptions</CardTitle>
            </CardHeader>
            <CardContent>
              {user.subscriptions && user.subscriptions.length > 0 ? (
                <div className="space-y-4">
                  {user.subscriptions.map((sub) => (
                    <div key={sub.id} className="flex items-center justify-between p-4 border rounded-lg bg-card">
                      <div>
                        <p className="font-semibold text-foreground">{sub.productId}</p>
                        <p className="text-sm text-muted-foreground mt-1">
                          Started: {sub.startsAt ? format(new Date(sub.startsAt), "MMM d, yyyy") : "N/A"}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          Expires: {sub.expiresAt ? format(new Date(sub.expiresAt), "MMM d, yyyy") : "N/A"}
                        </p>
                      </div>
                      <div className="text-right flex flex-col items-end gap-2">
                        <Badge variant={sub.status === "active" ? "default" : "secondary"} className="uppercase text-[10px]">
                          {sub.status}
                        </Badge>
                        <span className="text-xs text-muted-foreground block">
                          {sub.store}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-4">No subscriptions found for this user.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Transaction History</CardTitle>
            </CardHeader>
            <CardContent>
              {user.transactions && user.transactions.length > 0 ? (
                <div className="relative">
                  <div className="absolute left-4 top-0 bottom-0 w-px bg-border"></div>
                  <div className="space-y-6">
                    {user.transactions.map((tx) => (
                      <div key={tx.id} className="relative pl-10">
                        <div className="absolute left-2 top-1.5 w-4 h-4 rounded-full bg-secondary border-2 border-background z-10 flex items-center justify-center">
                          <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                        </div>
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="font-medium text-sm text-foreground flex items-center gap-2">
                              <Badge variant="outline" className="uppercase text-[10px]">{tx.type}</Badge>
                              {tx.productId}
                            </p>
                            <p className="text-xs text-muted-foreground mt-1">
                              {format(new Date(tx.createdAt), "MMM d, yyyy 'at' h:mm a")}
                            </p>
                            {tx.store && (
                              <p className="text-xs text-muted-foreground mt-0.5">
                                via {tx.store}
                              </p>
                            )}
                          </div>
                          <div className="font-semibold text-sm">
                            {tx.amountUsd ? formatCurrency(tx.amountUsd) : "---"}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-4">No transaction history found.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
