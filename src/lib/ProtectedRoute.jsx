import DashboardLoader from "@/components/ownerdashboard/DashboardLoader";
import { Navigate, Outlet } from "react-router-dom";
import { useEffect, useState } from "react";
import api from "./axios";


const ProtectedRoute = ({ allowedRoles }) => {
  const [loading, setLoading] = useState(true);
  const [isAuth, setIsAuth] = useState(false);

  const role = localStorage.getItem("role");

  useEffect(() => {
    const checkAuth = async () => {
      try {
        await api.get("/auth/me"); // 🔥 cookie auto sent
        setIsAuth(true);
      } catch (err) {
        setIsAuth(false);
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  const loginPath = allowedRoles?.includes("ADMIN") ? "/admin/login" : "/login";

  if (loading) return <DashboardLoader />;

  if (!isAuth) {
    return <Navigate to={loginPath} replace />;
  }

  // 🔐 Role check (optional but valid)
  if (allowedRoles && !allowedRoles.includes(role)) {
    // A signed-in admin who opens an owner page goes to the admin area, not to a login page
    if (role === "ADMIN") {
      return <Navigate to="/admin" replace />;
    }
    return <Navigate to={loginPath} replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;