import { Navigate } from "react-router-dom";
import { useApp } from "@/store/AppContext";

export function RequireAuth({ children }: { children: JSX.Element }) {
  const { user } = useApp();
  if (!user) return <Navigate to="/login" replace />;
  return children;
}
