import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { journeysApi } from "@/lib/journeys-api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Pencil, Map, ChevronRight } from "lucide-react";

export default function Journeys() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin-journeys"],
    queryFn: () => journeysApi.list(),
  });

  const journeys = data?.journeys ?? [];

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Journeys</h1>
          <p className="text-muted-foreground mt-1">Bundle programs into priced journeys for the app.</p>
        </div>
        <Link href="/journeys/new">
          <Button>
            <Plus className="h-4 w-4 mr-2" /> New Journey
          </Button>
        </Link>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-20 w-full" />)}
        </div>
      ) : journeys.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 text-center gap-4">
            <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center">
              <Map className="h-6 w-6 text-muted-foreground" />
            </div>
            <div>
              <p className="font-semibold text-lg">No journeys yet</p>
              <p className="text-muted-foreground text-sm mt-1">Create your first journey bundle to get started.</p>
            </div>
            <Link href="/journeys/new">
              <Button><Plus className="h-4 w-4 mr-2" />New Journey</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {journeys.map((journey) => (
            <Card key={journey.id} className="hover:shadow-md transition-shadow">
              <CardContent className="flex items-center gap-4 py-4 px-6">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <Map className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold truncate">{journey.name}</span>
                    <Badge variant="secondary">{journey.programs?.length ?? 0} programs</Badge>
                    {journey.priceInEgp != null && (
                      <Badge variant="outline">{journey.priceInEgp} EGP</Badge>
                    )}
                    {journey.priceInUsd != null && (
                      <Badge variant="outline">${journey.priceInUsd}</Badge>
                    )}
                  </div>
                  {journey.description && (
                    <p className="text-sm text-muted-foreground truncate mt-0.5">{journey.description}</p>
                  )}
                  {journey.programs?.length > 0 && (
                    <p className="text-sm text-muted-foreground truncate mt-0.5">
                      {journey.programs.map((p) => p.name).join(" · ")}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Link href={`/journeys/${journey.id}`}>
                    <Button variant="ghost" size="icon">
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Link href={`/journeys/${journey.id}`}>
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
  );
}
