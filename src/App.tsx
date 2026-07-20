import { Switch, Route, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { AuthProvider, useAuth } from "@/lib/auth";
import Login from "@/pages/login";
import Dashboard from "@/pages/dashboard";
import Users from "@/pages/users";
import UserDetail from "@/pages/user-detail";
import Subscriptions from "@/pages/subscriptions";
import Transactions from "@/pages/transactions";
import Settings from "@/pages/settings";
import Programs from "@/pages/programs";
import ProgramDetail from "@/pages/program-detail";
import PhaseDetail from "@/pages/phase-detail";
import WeekDetail from "@/pages/week-detail";
import DayDetail from "@/pages/day-detail";
import Recipes from "@/pages/recipes";
import RecipeForm from "@/pages/recipe-form";
import NutritionPlans from "@/pages/nutrition-plans";
import NutritionPlanForm from "@/pages/nutrition-plan-form";
import Journeys from "@/pages/journeys";
import JourneyForm from "@/pages/journey-form";

const queryClient = new QueryClient();

function ProtectedRoute({ component: Component }: { component: any }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-background">Loading...</div>;
  }

  if (!isAuthenticated) {
    return <Redirect to="/login" />;
  }

  return (
    <AdminLayout>
      <Component />
    </AdminLayout>
  );
}

function AppRouter() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/" component={() => <Redirect to="/dashboard" />} />
      <Route path="/dashboard" component={() => <ProtectedRoute component={Dashboard} />} />
      <Route path="/users" component={() => <ProtectedRoute component={Users} />} />
      <Route path="/users/:id" component={() => <ProtectedRoute component={UserDetail} />} />
      <Route path="/subscriptions" component={() => <ProtectedRoute component={Subscriptions} />} />
      <Route path="/transactions" component={() => <ProtectedRoute component={Transactions} />} />
      <Route path="/settings" component={() => <ProtectedRoute component={Settings} />} />
      <Route path="/programs" component={() => <ProtectedRoute component={Programs} />} />
      <Route path="/programs/:id" component={() => <ProtectedRoute component={ProgramDetail} />} />
      <Route path="/journeys/new" component={() => <ProtectedRoute component={JourneyForm} />} />
      <Route path="/journeys/:id" component={() => <ProtectedRoute component={JourneyForm} />} />
      <Route path="/journeys" component={() => <ProtectedRoute component={Journeys} />} />
      <Route path="/phases/:id" component={() => <ProtectedRoute component={PhaseDetail} />} />
      <Route path="/weeks/:id" component={() => <ProtectedRoute component={WeekDetail} />} />
      <Route path="/days/:id" component={() => <ProtectedRoute component={DayDetail} />} />
      <Route path="/recipes/new" component={() => <ProtectedRoute component={RecipeForm} />} />
      <Route path="/recipes/:id" component={() => <ProtectedRoute component={RecipeForm} />} />
      <Route path="/recipes" component={() => <ProtectedRoute component={Recipes} />} />
      <Route path="/nutrition-plans/new" component={() => <ProtectedRoute component={NutritionPlanForm} />} />
      <Route path="/nutrition-plans/:id" component={() => <ProtectedRoute component={NutritionPlanForm} />} />
      <Route path="/nutrition-plans" component={() => <ProtectedRoute component={NutritionPlans} />} />
      <Route component={() => <Redirect to="/dashboard" />} />
    </Switch>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <AppRouter />
        <Toaster richColors position="top-right" />
      </AuthProvider>
    </QueryClientProvider>
  );
}
