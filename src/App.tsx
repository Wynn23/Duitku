import { Navigate, Route, Routes } from "react-router-dom";
import type { ReactNode } from "react";
import { Loader2, Wallet } from "lucide-react";
import AuthPage from "@/components/AuthPage";
import DashboardPage from "@/components/DashboardPage";
import { useAuth } from "@/context/AuthContext";

function FullScreenLoader() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-paper px-6 text-center">
      <div className="relative flex h-16 w-16 items-center justify-center rounded-[22px] grad-primary animate-pop">
        <Wallet className="h-8 w-8 text-[#04140d]" />
        <span className="absolute -inset-3 -z-10 rounded-[30px] bg-leaf/25 blur-2xl" />
      </div>
      <div className="mt-5 flex items-center gap-2 text-ink-soft">
        <Loader2 className="h-4 w-4 animate-spin text-leaf" />
        <span className="text-sm font-semibold">Menyiapkan Duitku...</span>
      </div>
    </div>
  );
}

function Protected({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <FullScreenLoader />;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function PublicOnly({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <FullScreenLoader />;
  if (user) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <FullScreenLoader />;
  return <Navigate to={user ? "/dashboard" : "/login"} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route
        path="/login"
        element={
          <PublicOnly>
            <AuthPage mode="login" />
          </PublicOnly>
        }
      />
      <Route
        path="/register"
        element={
          <PublicOnly>
            <AuthPage mode="register" />
          </PublicOnly>
        }
      />
      <Route
        path="/dashboard"
        element={
          <Protected>
            <DashboardPage />
          </Protected>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
