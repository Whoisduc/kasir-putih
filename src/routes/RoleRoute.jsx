import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function RoleRoute({ allowRole, children }) {
  const { user, authLoading } = useAuth();

  if (authLoading) {
    return <div className="page-loader">Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== allowRole) {
    if (user.role === "owner") {
      return <Navigate to="/owner" replace />;
    }

    if (user.role === "employee") {
      return <Navigate to="/kasir" replace />;
    }

    return <Navigate to="/login" replace />;
  }

  return children;
}