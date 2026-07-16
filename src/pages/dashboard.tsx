import { useMemo } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useGetAdminStats } from "@/api-client";
import { programsApi } from "@/lib/programs-api";
import { recipesApi } from "@/lib/recipes-api";
import { plansApi } from "@/lib/plans-api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Users,
  Activity,
  DollarSign,
  TrendingUp,
  CreditCard,
  ArrowUpRight,
  ArrowDownRight,
  Dumbbell,
  BookOpen,
  UtensilsCrossed,
  Sparkles,
  ChevronRight,
  UserPlus,
  Wallet,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";
import { format } from "date-fns";

function formatCurrency(val: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: val >= 1000 ? 0 : 2,
  }).format(val);
}

function formatCompact(val: number) {
  return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(val);
}

function greetingForHour(hour: number) {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default function Dashboard() {
  const { data: stats, isLoading } = useGetAdminStats();

  const { data: programsData } = useQuery({
    queryKey: ["admin-programs"],
    queryFn: () => programsApi.list(),
  });
  const { data: recipesData } = useQuery({
    queryKey: ["admin-recipes", 1, ""],
    queryFn: () => recipesApi.list({ page: 1, limit: 1 }),
  });
  const { data: plansData } = useQuery({
    queryKey: ["admin-plans"],
    queryFn: () => plansApi.list(),
  });

  const derived = useMemo(() => {
    if (!stats) return null;
    const conversion =
      stats.totalUsers > 0
        ? Math.round((stats.activeSubscriptions / stats.totalUsers) * 1000) / 10
        : 0;
    const arpu =
      stats.activeSubscriptions > 0
        ? stats.revenueThisMonth / stats.activeSubscriptions
        : 0;
    const prevUsers =
      stats.userGrowth.length >= 2
        ? stats.userGrowth[stats.userGrowth.length - 2]?.users ?? 0
        : 0;
    const latestUsers = stats.userGrowth[stats.userGrowth.length - 1]?.users ?? stats.totalUsers;
    const userDeltaPct =
      prevUsers > 0 ? Math.round(((latestUsers - prevUsers) / prevUsers) * 1000) / 10 : 0;
    const prevRevenue =
      stats.userGrowth.length >= 2
        ? stats.userGrowth[stats.userGrowth.length - 2]?.revenue ?? 0
        : 0;
    const latestRevenue =
      stats.userGrowth[stats.userGrowth.length - 1]?.revenue ?? stats.revenueThisMonth;
    const revenueDeltaPct =
      prevRevenue > 0
        ? Math.round(((latestRevenue - prevRevenue) / prevRevenue) * 1000) / 10
        : 0;

    return { conversion, arpu, userDeltaPct, revenueDeltaPct };
  }, [stats]);

  const now = new Date();
  const greeting = greetingForHour(now.getHours());

  if (isLoading || !stats || !derived) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-28 w-full rounded-2xl" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-36 w-full rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-[400px] w-full rounded-xl" />
      </div>
    );
  }

  const programCount = programsData?.programs?.length ?? 0;
  const recipeCount = recipesData?.total ?? 0;
  const planCount = plansData?.plans?.length ?? 0;

  const kpiCards = [
    {
      label: "Total Users",
      value: stats.totalUsers.toLocaleString(),
      hint: (
        <span className="inline-flex items-center gap-1 text-emerald-600">
          <UserPlus className="h-3 w-3" />+{stats.newUsersThisMonth} this month
        </span>
      ),
      icon: Users,
      accent: "from-[#7c5cbf]/15 to-transparent",
      iconBg: "bg-[#7c5cbf]/15 text-[#7c5cbf]",
    },
    {
      label: "Active Subscriptions",
      value: stats.activeSubscriptions.toLocaleString(),
      hint: (
        <span className="inline-flex items-center gap-1">
          {stats.churnedThisMonth > 0 ? (
            <span className="text-destructive">{stats.churnedThisMonth} churned</span>
          ) : (
            <span className="text-emerald-600">No churn this month</span>
          )}
        </span>
      ),
      icon: Activity,
      accent: "from-emerald-500/15 to-transparent",
      iconBg: "bg-emerald-500/15 text-emerald-700",
    },
    {
      label: "Monthly Revenue",
      value: formatCurrency(stats.revenueThisMonth),
      hint:
        derived.revenueDeltaPct !== 0 ? (
          <span
            className={`inline-flex items-center gap-0.5 ${
              derived.revenueDeltaPct >= 0 ? "text-emerald-600" : "text-destructive"
            }`}
          >
            {derived.revenueDeltaPct >= 0 ? (
              <ArrowUpRight className="h-3 w-3" />
            ) : (
              <ArrowDownRight className="h-3 w-3" />
            )}
            {Math.abs(derived.revenueDeltaPct)}% vs prior month
          </span>
        ) : (
          <span>Month to date</span>
        ),
      icon: TrendingUp,
      accent: "from-amber-500/15 to-transparent",
      iconBg: "bg-amber-500/15 text-amber-700",
    },
    {
      label: "Lifetime Revenue",
      value: formatCurrency(stats.totalRevenue),
      hint: <span>All-time generated</span>,
      icon: DollarSign,
      accent: "from-sky-500/15 to-transparent",
      iconBg: "bg-sky-500/15 text-sky-700",
    },
  ];

  const quickLinks = [
    { href: "/users", label: "Users", icon: Users, desc: "Manage members" },
    { href: "/programs", label: "Programs", icon: Dumbbell, desc: "Fitness & nutrition" },
    { href: "/recipes", label: "Recipes", icon: BookOpen, desc: "Recipe library" },
    { href: "/nutrition-plans", label: "Plans", icon: UtensilsCrossed, desc: "Daily meal plans" },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Hero */}
      <section
        className="relative overflow-hidden rounded-2xl border border-border/60 px-6 py-7 md:px-8 md:py-8"
        style={{
          background:
            "linear-gradient(135deg, #f5f0fc 0%, #ffffff 45%, #f8f5ff 100%)",
        }}
      >
        <div
          className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full opacity-40 blur-3xl"
          style={{ background: "radial-gradient(circle, #c4b0e8 0%, transparent 70%)" }}
        />
        <div
          className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full opacity-30 blur-3xl"
          style={{ background: "radial-gradient(circle, #e8d9f8 0%, transparent 70%)" }}
        />
        <div className="relative flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-primary">
              <Sparkles className="h-3 w-3" />
              El Super Mama Ops
            </div>
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground">
              {greeting}
            </h1>
            <p className="text-muted-foreground text-sm md:text-base">
              {format(now, "EEEE, MMMM d")} · Your command center for members, content, and revenue.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/users">
              <Button size="sm" className="shadow-sm">
                View users <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </Link>
            <Link href="/programs">
              <Button size="sm" variant="outline" className="bg-white/70 backdrop-blur">
                Manage programs
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* KPI grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map((kpi, i) => (
          <Card
            key={kpi.label}
            className={`relative overflow-hidden border-border/70 shadow-sm hover:shadow-md transition-all duration-300 animate-in fade-in slide-in-from-bottom-2`}
            style={{ animationDelay: `${i * 60}ms`, animationFillMode: "both" }}
          >
            <div
              className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${kpi.accent}`}
            />
            <CardHeader className="relative flex flex-row items-start justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {kpi.label}
              </CardTitle>
              <div className={`h-9 w-9 rounded-xl flex items-center justify-center ${kpi.iconBg}`}>
                <kpi.icon className="h-4 w-4" />
              </div>
            </CardHeader>
            <CardContent className="relative">
              <div className="text-3xl font-bold tracking-tight tabular-nums">{kpi.value}</div>
              <p className="text-xs text-muted-foreground mt-2">{kpi.hint}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Health + conversion strip */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 border-border/70 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Subscription health</CardTitle>
            <CardDescription>
              Conversion and average revenue per active subscriber
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-xl bg-muted/50 p-4">
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">
                  Conversion
                </p>
                <p className="text-2xl font-bold mt-1 tabular-nums">{derived.conversion}%</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Active / total users
                </p>
              </div>
              <div className="rounded-xl bg-muted/50 p-4">
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">
                  ARPU
                </p>
                <p className="text-2xl font-bold mt-1 tabular-nums">
                  {formatCurrency(derived.arpu)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">Revenue / active sub</p>
              </div>
              <div className="rounded-xl bg-muted/50 p-4">
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">
                  New users
                </p>
                <p className="text-2xl font-bold mt-1 tabular-nums">
                  {stats.newUsersThisMonth}
                </p>
                <p className="text-xs text-muted-foreground mt-1">Joined this month</p>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Active subscription rate</span>
                <span className="font-semibold tabular-nums">{derived.conversion}%</span>
              </div>
              <Progress value={Math.min(derived.conversion, 100)} className="h-2.5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/70 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Content library</CardTitle>
            <CardDescription>What your app is serving</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              { label: "Programs", count: programCount, href: "/programs", icon: Dumbbell },
              { label: "Recipes", count: recipeCount, href: "/recipes", icon: BookOpen },
              { label: "Nutrition plans", count: planCount, href: "/nutrition-plans", icon: UtensilsCrossed },
            ].map((item) => (
              <Link key={item.href} href={item.href}>
                <div className="flex items-center gap-3 rounded-xl border border-transparent hover:border-border hover:bg-muted/40 px-3 py-2.5 transition-colors cursor-pointer group">
                  <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <item.icon className="h-4 w-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{item.label}</p>
                    <p className="text-xs text-muted-foreground">Open library</p>
                  </div>
                  <span className="text-lg font-bold tabular-nums">{item.count}</span>
                  <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Charts + transactions */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-4">
        <Card className="xl:col-span-3 border-border/70 shadow-sm">
          <CardHeader className="flex flex-row items-start justify-between gap-4">
            <div>
              <CardTitle>Growth</CardTitle>
              <CardDescription>Users and revenue over time</CardDescription>
            </div>
            {derived.userDeltaPct !== 0 && (
              <Badge
                variant="secondary"
                className={
                  derived.userDeltaPct >= 0
                    ? "bg-emerald-500/10 text-emerald-700 border-0"
                    : "bg-destructive/10 text-destructive border-0"
                }
              >
                {derived.userDeltaPct >= 0 ? "+" : ""}
                {derived.userDeltaPct}% users
              </Badge>
            )}
          </CardHeader>
          <CardContent>
            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={stats.userGrowth}
                  margin={{ top: 10, right: 8, left: 0, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#d4a017" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#d4a017" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis
                    dataKey="month"
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    yAxisId="users"
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => formatCompact(v)}
                  />
                  <YAxis
                    yAxisId="revenue"
                    orientation="right"
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => `$${formatCompact(v)}`}
                  />
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      borderColor: "hsl(var(--border))",
                      borderRadius: "12px",
                      boxShadow: "0 8px 24px rgba(0,0,0,0.08)",
                    }}
                    formatter={(value: number, name: string) =>
                      name === "revenue"
                        ? [formatCurrency(value), "Revenue"]
                        : [value.toLocaleString(), "Users"]
                    }
                  />
                  <Area
                    yAxisId="users"
                    type="monotone"
                    dataKey="users"
                    stroke="hsl(var(--primary))"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#colorUsers)"
                    name="users"
                  />
                  <Area
                    yAxisId="revenue"
                    type="monotone"
                    dataKey="revenue"
                    stroke="#c9a227"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorRevenue)"
                    name="revenue"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="xl:col-span-2 border-border/70 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent activity</CardTitle>
              <CardDescription>Latest purchases</CardDescription>
            </div>
            <Link href="/transactions">
              <Button variant="ghost" size="sm" className="text-primary">
                All <ChevronRight className="h-3.5 w-3.5 ml-0.5" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            <div className="space-y-1 max-h-[320px] overflow-y-auto pr-1">
              {stats.recentTransactions.map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between gap-3 rounded-xl px-3 py-3 hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-10 w-10 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center shrink-0">
                      <Wallet className="h-4 w-4 text-primary" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">
                        {tx.userEmail || "Unknown user"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(tx.createdAt), "MMM d · h:mm a")}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-bold tabular-nums">
                      {tx.amountUsd != null ? formatCurrency(tx.amountUsd) : "—"}
                    </div>
                    <Badge variant="outline" className="text-[10px] uppercase mt-0.5 font-normal">
                      {tx.type}
                    </Badge>
                  </div>
                </div>
              ))}
              {stats.recentTransactions.length === 0 && (
                <div className="flex flex-col items-center justify-center py-12 text-center gap-2">
                  <CreditCard className="h-8 w-8 text-muted-foreground/50" />
                  <p className="text-sm text-muted-foreground">No recent transactions</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Monthly revenue bars if we have growth data */}
      {stats.userGrowth.length > 0 && (
        <Card className="border-border/70 shadow-sm">
          <CardHeader>
            <CardTitle>Revenue by month</CardTitle>
            <CardDescription>Snapshot of monthly revenue from growth data</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.userGrowth} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis
                    dataKey="month"
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => `$${formatCompact(v)}`}
                  />
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      borderColor: "hsl(var(--border))",
                      borderRadius: "12px",
                    }}
                    formatter={(value: number) => [formatCurrency(value), "Revenue"]}
                  />
                  <Bar
                    dataKey="revenue"
                    fill="hsl(var(--primary))"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={48}
                    fillOpacity={0.85}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick actions */}
      <section>
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
          Quick actions
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {quickLinks.map((link) => (
            <Link key={link.href} href={link.href}>
              <Card className="h-full border-border/70 shadow-sm hover:shadow-md hover:border-primary/30 transition-all cursor-pointer group">
                <CardContent className="pt-5 pb-4 flex items-start gap-3">
                  <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                    <link.icon className="h-5 w-5 text-primary group-hover:text-primary-foreground transition-colors" />
                  </div>
                  <div>
                    <p className="font-semibold text-sm">{link.label}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{link.desc}</p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
