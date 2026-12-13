import DashboardHeader from "@/components/ownerdashboard/DashHeader";
import { Outlet } from "react-router-dom";

/** Shared layout for owner dashboard pages so the header persists across tab switches. */
export default function OwnerLayout() {
  return (
    <>
      <DashboardHeader />
      <Outlet />
    </>
  );
}

