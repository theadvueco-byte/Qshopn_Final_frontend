import { lazy, Suspense } from "react";
import DashboardLoader from "@/components/ownerdashboard/DashboardLoader";
import { Routes, Route } from "react-router-dom";

import ShopPage from "./pages/publicpage/ShopPage";

// Each page is downloaded only when it is opened, so the first load is much smaller.
const CheckoutPage = lazy(() => import("./pages/publicpage/CheckoutPage"));
const UPIPaymentPage = lazy(() => import("./pages/publicpage/UPIPaymentPage"));
const OrderConfirmation = lazy(() => import("./pages/publicpage/OrderConfirmation"));
const OrderTrackPage = lazy(() => import("./pages/publicpage/OrderTrackPage"));
const SupportTicketsPage = lazy(() => import("./pages/publicpage/SupportTicketsPage"));
const ProductDetailPage = lazy(() => import("./pages/publicpage/ProductDetailPage"));
const CartPage = lazy(() => import("./pages/publicpage/CartPage"));

export default function ShopRoutes() {
  return (
    <Suspense fallback={<DashboardLoader />}>
  <Routes>

      {/*  
      <Route path="/:shopCode" element={<ShopPage />} />
      <Route path="/:shopCode/:shopName" element={<ShopPage />} />

      <Route path="/:shopCode/checkout" element={<CheckoutPage />} />
      <Route path="/:shopCode/payment/upi" element={<UPIPaymentPage />} />
      <Route path="/:shopCode/confirmed" element={<OrderConfirmation />} />
      <Route path="/:shopCode/order-track" element={<OrderTrackPage />} />
      <Route path="/:shopCode/support" element={<SupportTicketsPage />} /> 

*/}

      <Route path="/" element={<ShopPage />} />
      <Route path="/product/:productId" element={<ProductDetailPage />} />
      <Route path="/:shopCode/product/:productId" element={<ProductDetailPage />} />
      <Route path="/:shopName" element={<ShopPage />} />
      <Route path="/cart" element={<CartPage />} />
      <Route path="/:shopCode/cart" element={<CartPage />} />
      <Route path="/checkout" element={<CheckoutPage />} />
      <Route path="/:shopCode/checkout" element={<CheckoutPage />} />
      <Route path="/payment/upi" element={<UPIPaymentPage />} />
      <Route path="/:shopCode/payment/upi" element={<UPIPaymentPage />} />
      <Route path="/confirmed" element={<OrderConfirmation />} />
      <Route path="/:shopCode/confirmed" element={<OrderConfirmation />} />
      <Route path="/order-track" element={<OrderTrackPage />} />
      <Route path="/:shopCode/order-track" element={<OrderTrackPage />} />
      <Route path="/support" element={<SupportTicketsPage />} />
      <Route path="/:shopCode/support" element={<SupportTicketsPage />} />




    </Routes>
  </Suspense>
  );
}
