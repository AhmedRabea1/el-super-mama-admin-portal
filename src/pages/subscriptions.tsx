import { useState } from "react";
import { useListAdminSubscriptions } from "@/api-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ChevronLeft, ChevronRight, Activity } from "lucide-react";
import { format } from "date-fns";

export default function Subscriptions() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<"all" | "active" | "expired" | "cancelled">("all");

  const { data, isLoading } = useListAdminSubscriptions({
    page,
    limit: 20,
    status: status === "all" ? undefined : status,
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Activity className="h-8 w-8 text-primary" />
            Subscriptions
          </h1>
          <p className="text-muted-foreground mt-1">Monitor active plans and churn across all platforms.</p>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <div className="flex justify-end">
            <div className="flex items-center space-x-2 w-full md:w-[200px]">
              <Select value={status} onValueChange={(val: any) => { setStatus(val); setPage(1); }}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Subscriptions</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="expired">Expired</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Store</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Dates</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    </TableRow>
                  ))
                ) : data?.subscriptions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                      No subscriptions found.
                    </TableCell>
                  </TableRow>
                ) : (
                  data?.subscriptions.map((sub) => (
                    <TableRow key={sub.id}>
                      <TableCell>
                        <div className="font-medium text-foreground">{sub.userName || "Unknown"}</div>
                        <div className="text-xs text-muted-foreground">{sub.userEmail || "No email"}</div>
                      </TableCell>
                      <TableCell className="font-medium">{sub.productId}</TableCell>
                      <TableCell className="text-muted-foreground uppercase text-xs tracking-wider">
                        {sub.store || "Unknown"}
                      </TableCell>
                      <TableCell>
                        <Badge variant={
                          sub.status === "active" ? "default" :
                          sub.status === "cancelled" ? "destructive" : "secondary"
                        } className="uppercase text-[10px]">
                          {sub.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        <div>S: {sub.startsAt ? format(new Date(sub.startsAt), "MMM d, yyyy") : "N/A"}</div>
                        <div>E: {sub.expiresAt ? format(new Date(sub.expiresAt), "MMM d, yyyy") : "N/A"}</div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
          
          {data && data.totalPages > 1 && (
            <div className="flex items-center justify-between mt-4">
              <p className="text-sm text-muted-foreground">
                Showing page {data.page} of {data.totalPages} ({data.total} total)
              </p>
              <div className="flex items-center space-x-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setPage(p => Math.min(data.totalPages, p + 1))}
                  disabled={page === data.totalPages}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
