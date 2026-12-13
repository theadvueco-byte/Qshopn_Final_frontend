import { lazy, Suspense, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { prefetchPages } from "@/lib/prefetchPages";
import DashboardLoader from "@/components/ownerdashboard/DashboardLoader";
import { Routes, Route } from "react-router-dom";
import Launch from "./pages/Launch";
import LoginPage from "./pages/login/LoginPage";



import ProtectedRoute from "./lib/ProtectedRoute";


// Each page is downloaded only when it is opened, so the first load is much smaller.
const Register = lazy(() => import("./pages/register/Register"));
const InfoPage = lazy(() => import("./pages/onboarding/InfoPage"));
const AddressPage = lazy(() => import("./pages/onboarding/AddressPage"));
const BrandingPage = lazy(() => import("./pages/onboarding/BrandingPage"));
const LocationPage = lazy(() => import("./pages/onboarding/LocationPage"));
const UpiVerifyPage = lazy(() => import("./pages/onboarding/UpiVerifyPage"));
const OwnerDashboard = lazy(() => import("./pages/dashboard/OwnerDashboard"));
const OwnerLayout = lazy(() => import("./pages/dashboard/OwnerLayout"));
const InventoryPage = lazy(() => import("./pages/inventary/InventoryPage"));
const ProductFormPage = lazy(() => import("./pages/inventary/ProductFormPage"));
const OwnerOrdersPage = lazy(() => import("./pages/ownerOrder/OwnerOrdersPage"));
const OwnerEarningsPage = lazy(() => import("./pages/dashboard/OwnerEarningsPage"));
const OwnerSubscriptionPage = lazy(() => import("./pages/dashboard/OwnerSubscriptionPage"));
const OwnerSettingsPage = lazy(() => import("./pages/dashboard/OwnerSettingsPage"));
const OwnerSupportPage = lazy(() => import("./pages/dashboard/OwnerSupportPage"));
const AdminLayout = lazy(() => import("./pages/admin/AdminLayout"));
const AdminLoginPage = lazy(() => import("./pages/admin/AdminLoginPage"));
const AdminHome = lazy(() => import("./pages/admin/AdminHome"));
const ShopsPage = lazy(() => import("./pages/admin/ShopsPage"));
const ShopDetails = lazy(() => import("./pages/admin/ShopDetails"));
const Verifications = lazy(() => import("./pages/admin/Verifications"));
const Orders = lazy(() => import("./pages/admin/Orders"));
const Subscriptions = lazy(() => import("./pages/admin/Subscriptions"));
const Reports = lazy(() => import("./pages/admin/Reports"));
const Settings = lazy(() => import("./pages/admin/SubscriptionHistory"));
const Analytics = lazy(() => import("./pages/admin/Analytics"));
const SupportTickets = lazy(() => import("./pages/admin/SupportTickets"));
const SubscriptionCallback = lazy(() => import("./pages/dashboard/SubscriptionCallback"));
const Terms = lazy(() => import("./components/Terms"));
const Privacy = lazy(() => import("./components/Privacy"));
const Refund = lazy(() => import("./components/Refund"));

export default function MainRoutes() {
  const { pathname } = useLocation();
  useEffect(() => prefetchPages(pathname), [pathname]);

  return (
   

  <Suspense fallback={<DashboardLoader />}>
  <Routes>
    {/* ================= PUBLIC ROUTES ================= */}
    <Route path="/" element={<Launch />} />
    <Route path="/register" element={<Register />} />
    <Route path="/login" element={<LoginPage />} />
    <Route path="/admin/login" element={<AdminLoginPage />} />
    <Route path="/terms" element={<Terms />} />
    <Route path="/privacy" element={<Privacy />} />
    <Route path="/refund" element={<Refund />} />

    {/* ================= OWNER PROTECTED ================= */}
    <Route element={<ProtectedRoute allowedRoles={["CLIENT"]} />}>

      {/* Onboarding */}
      <Route path="/onboarding/info" element={<InfoPage />} />
      <Route path="/onboarding/address" element={<AddressPage />} />
      <Route path="/onboarding/branding" element={<BrandingPage />} />
      <Route path="/onboarding/location" element={<LocationPage />} />
      <Route path="/onboarding/upi-verify" element={<UpiVerifyPage />} />

      {/* Owner Dashboard */}
      <Route element={<OwnerLayout />}>
        <Route path="/owner/home" element={<OwnerDashboard />} />
        <Route path="/dashboard/inventory" element={<InventoryPage />} />
        <Route path="/dashboard/inventory/products/new" element={<ProductFormPage />} />
        <Route path="/dashboard/inventory/products/:productId/edit" element={<ProductFormPage />} />
        <Route path="/dashboard/orders" element={<OwnerOrdersPage />} />
        <Route path="/dashboard/earnings" element={<OwnerEarningsPage />} />
        <Route path="/dashboard/subscription" element={<OwnerSubscriptionPage />} />
        <Route path="/dashboard/settings" element={<OwnerSettingsPage />} />
        <Route path="/dashboard/support" element={<OwnerSupportPage />} />
      </Route>

      <Route
        path="/owner/subscription/callback"
        element={<SubscriptionCallback />}
      />
    </Route>

    {/* ================= ADMIN PROTECTED ================= */}
    <Route element={<ProtectedRoute allowedRoles={["ADMIN"]} />}>
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<AdminHome />} />
        <Route path="shops" element={<ShopsPage />} />
        <Route path="shops/:shopCode" element={<ShopDetails />} />
        <Route path="verifications" element={<Verifications />} />
        <Route path="orders" element={<Orders />} />
        <Route path="subscriptions" element={<Subscriptions />} />
        <Route path="reports" element={<Reports />} />
        <Route path="settings" element={<Settings />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="users" element={<SupportTickets />} />
      </Route>
    </Route>
  </Routes>
  </Suspense>
  );
}
