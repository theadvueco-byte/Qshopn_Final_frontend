import { useLocation, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check, CheckCircle2, Lock, ShoppingBag } from "lucide-react";
import { queryKeys } from "@/lib/queryKeys";
import { getProductOfferDetails } from "@/lib/utils";
import useShopCode, { isSubdomainHost } from "@/lib/useShopCode";
import ShopLayout from "./ShopLayout";

export default function OrderConfirmation() {
  const navigate = useNavigate();
  const { state: stateFromLocation } = useLocation();
  const queryClient = useQueryClient();
  const resolvedShopCode = useShopCode();

  const savedOrder = (() => {
    try {
      return JSON.parse(sessionStorage.getItem("lastOrder") || "null");
    } catch {
      return null;
    }
  })();

  const order =
    stateFromLocation && Object.keys(stateFromLocation).length > 0
      ? stateFromLocation
      : savedOrder;

  const shopHomePath =
    isSubdomainHost() || !resolvedShopCode ? "/" : `/${resolvedShopCode}`;
  const basePath =
    isSubdomainHost() || !resolvedShopCode ? "" : `/${resolvedShopCode}`;

  const shop = resolvedShopCode
    ? queryClient.getQueryData(queryKeys.publicShop.shop(resolvedShopCode))
    : null;

  if (!order || !order.form || !Array.isArray(order.cartItems) || order.cartItems.length === 0) {
    return (
      <ShopLayout>
        <div className="bg-gray-50 min-h-[85vh] py-16 px-4">
          <div className="rounded-lg border border-gray-200 bg-white p-10 text-center max-w-md mx-auto">
            <ShoppingBag className="h-8 w-8 text-gray-400 mx-auto mb-3" />
            <h2 className="text-base font-semibold text-gray-900">Session Expired</h2>
            <p className="text-xs text-gray-500 mt-1 mb-5">
              Order details are no longer available.
            </p>
            <button
              type="button"
              onClick={() => navigate(shopHomePath)}
              className="inline-flex items-center justify-center rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition"
            >
              Back to Shop
            </button>
          </div>
        </div>
      </ShopLayout>
    );
  }

  const { cartItems = [], form, total = 0, paymentMode = "COD", orderId } = order;

  const totalUnits = cartItems.reduce(
    (sum, item) => sum + Number(item.quantity || 1),
    0
  );

  const subTotal = cartItems.reduce(
    (sum, item) => sum + Number(item.sellingPrice || 0) * Number(item.quantity || 1),
    0
  );

  const deliveryCharge = Math.max(0, Number(total) - subTotal);

  const statusSteps = [
    { label: "Order Placed", time: "Just now", completed: true },
    { label: "Processing", time: "~2 hours", completed: false },
    { label: "Shipped", time: "1–2 days", completed: false },
    { label: "Delivered", time: "3–5 days", completed: false },
  ];

  return (
    <ShopLayout>
      <div className="bg-gray-50 min-h-[85vh] py-6 sm:py-8">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-6">
          {/* STANDARD HEADER & BREADCRUMB */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-gray-200">
            <div>
              <button
                type="button"
                onClick={() => navigate(shopHomePath)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-gray-900 transition mb-1"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Shop
              </button>
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
                Order Confirmation
              </h1>
            </div>

            <div className="flex items-center gap-2 text-xs text-gray-500">
              <span className="font-medium text-gray-900">1. Cart</span>
              <span>/</span>
              <span className="font-medium text-gray-900">2. Checkout</span>
              <span>/</span>
              <span className="font-semibold text-emerald-700">3. Confirmed</span>
            </div>
          </div>

          {/* CONFIRMATION BANNER */}
          <section className="rounded-lg border border-gray-200 bg-white p-5 sm:p-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="h-10 w-10 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-gray-900">
                    Thank you, {form.customerName}! Your order is confirmed.
                  </h2>
                  <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                    We&apos;ve received your order and will begin preparing it shortly.
                  </p>
                  <div className="flex flex-wrap items-center gap-2 mt-2.5 text-xs">
                    <span className="text-gray-500">
                      Order ID:{" "}
                      <span className="font-mono font-semibold text-gray-900">
                        {orderId}
                      </span>
                    </span>
                    <span className="text-gray-300">•</span>
                    <span className="inline-flex items-center rounded border border-gray-200 bg-gray-50 px-2 py-0.5 text-[11px] font-medium text-gray-700">
                      {paymentMode === "UPI"
                        ? "UPI payment - shop is verifying"
                        : "Cash on Delivery"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => navigate(`${basePath}/order-track`)}
                  className="rounded-lg border border-gray-300 bg-white hover:bg-gray-50 px-4 py-2 text-xs font-semibold text-gray-800 transition"
                >
                  Track Order
                </button>
                <button
                  type="button"
                  onClick={() => navigate(shopHomePath)}
                  className="rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          </section>

          {/* ORDER STATUS TIMELINE */}
          <section className="rounded-lg border border-gray-200 bg-white p-5 sm:p-6">
            <h2 className="text-sm font-semibold text-gray-900 pb-3 mb-5 border-b border-gray-100">
              Order Status
            </h2>
            <div className="grid grid-cols-4 gap-2 relative">
              <div className="absolute top-3.5 left-[12.5%] right-[12.5%] h-[2px] bg-gray-200" />
              <div className="absolute top-3.5 left-[12.5%] w-1/4 h-[2px] bg-emerald-500" />

              {statusSteps.map((step, index) => (
                <div
                  key={step.label}
                  className="flex flex-col items-center text-center relative z-10"
                >
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border ${
                      step.completed
                        ? "bg-emerald-600 border-emerald-600 text-white"
                        : "bg-white border-gray-300 text-gray-400"
                    }`}
                  >
                    {step.completed ? <Check className="w-3.5 h-3.5" /> : index + 1}
                  </div>
                  <p className="mt-2 text-xs font-medium text-gray-900">{step.label}</p>
                  <p className="text-[11px] text-gray-500">{step.time}</p>
                </div>
              ))}
            </div>
          </section>

          {/* 2-COLUMN DETAILS */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT: ORDER SUMMARY */}
            <section className="lg:col-span-7 rounded-lg border border-gray-200 bg-white overflow-hidden">
              <div className="px-5 py-3.5 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-gray-900">
                  Order Summary
                </h2>
                <span className="text-xs text-gray-500">
                  {totalUnits} {totalUnits === 1 ? "item" : "items"}
                </span>
              </div>

              <div className="divide-y divide-gray-100 px-5">
                {cartItems.map((item) => {
                  const qty = Number(item.quantity || 1);
                  const { sellingPrice, hasDiscount, displayMrp } =
                    getProductOfferDetails(item);
                  const lineTotal = sellingPrice * qty;
                  const imgSrc = Array.isArray(item.imageUrls)
                    ? item.imageUrls[0]
                    : null;

                  return (
                    <div key={item.id} className="py-3.5 flex items-center gap-3">
                      <div className="flex-shrink-0 w-12 h-12 rounded border border-gray-200 bg-gray-50 p-0.5 flex items-center justify-center overflow-hidden">
                        {imgSrc ? (
                          <img
                            src={imgSrc}
                            alt=""
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <ShoppingBag className="w-4 h-4 text-gray-300" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {item.name}
                        </p>
                        <p className="text-xs text-gray-500">
                          Qty: {qty} × ₹{sellingPrice.toLocaleString("en-IN")}
                        </p>
                      </div>

                      <div className="text-right shrink-0">
                        <p className="text-sm font-semibold text-gray-900">
                          ₹{lineTotal.toLocaleString("en-IN")}
                        </p>
                        {hasDiscount && displayMrp > sellingPrice && (
                          <p className="text-[11px] text-gray-400 line-through">
                            ₹{(displayMrp * qty).toLocaleString("en-IN")}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="px-5 py-4 border-t border-gray-200 bg-gray-50/50 space-y-2 text-xs">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal</span>
                  <span className="font-medium text-gray-900">
                    ₹{subTotal.toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Delivery</span>
                  {deliveryCharge === 0 ? (
                    <span className="font-medium text-emerald-700">FREE</span>
                  ) : (
                    <span className="font-medium text-gray-900">
                      ₹{deliveryCharge.toLocaleString("en-IN")}
                    </span>
                  )}
                </div>
                <div className="flex justify-between items-baseline border-t border-gray-200 pt-2.5 mt-1">
                  <span className="text-sm font-bold text-gray-900">
                    Total {paymentMode === "UPI" ? "Amount" : "Payable"}
                  </span>
                  <span className="text-lg font-bold text-gray-900">
                    ₹{Number(total).toLocaleString("en-IN")}
                  </span>
                </div>
              </div>
            </section>

            {/* RIGHT: DELIVERY & MERCHANT DETAILS */}
            <aside className="lg:col-span-5 space-y-4">
              <div className="rounded-lg border border-gray-200 bg-white overflow-hidden">
                <div className="px-5 py-3.5 border-b border-gray-200 bg-gray-50">
                  <h2 className="text-sm font-semibold text-gray-900">
                    Delivery Details
                  </h2>
                </div>

                <div className="p-5 space-y-3 text-xs">
                  <div>
                    <p className="text-gray-500">Customer</p>
                    <p className="text-sm font-medium text-gray-900 mt-0.5">
                      {form.customerName}
                    </p>
                  </div>

                  <div>
                    <p className="text-gray-500">Phone</p>
                    <p className="text-sm font-medium text-gray-900 mt-0.5">
                      {form.customerPhone}
                    </p>
                  </div>

                  {form.customerEmail && (
                    <div>
                      <p className="text-gray-500">Email</p>
                      <p className="text-sm font-medium text-gray-900 mt-0.5 break-all">
                        {form.customerEmail}
                      </p>
                    </div>
                  )}

                  <div>
                    <p className="text-gray-500">Shipping Address</p>
                    <p className="text-sm font-medium text-gray-900 mt-0.5 leading-relaxed">
                      {form.deliveryAddress}
                    </p>
                  </div>

                  <div className="border-t border-gray-100 pt-3 mt-3 space-y-1.5">
                    <div className="flex justify-between gap-2">
                      <span className="text-gray-500">Ships from</span>
                      <span className="font-medium text-gray-900 text-right truncate">
                        {shop?.shopName || "AdvueQshop"}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-gray-500">Sold by</span>
                      <button
                        type="button"
                        onClick={() => navigate(shopHomePath)}
                        className="font-medium text-blue-600 hover:underline text-right truncate"
                      >
                        {shop?.shopName || "Verified Seller"}
                      </button>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-gray-500">Payment</span>
                      <span className="font-medium text-gray-900 inline-flex items-center gap-1">
                        <Lock className="h-3 w-3 text-gray-500" />
                        {paymentMode === "UPI"
                          ? "Secure UPI Transaction"
                          : "Secure UPI & COD"}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2 pt-1.5 border-t border-gray-100 text-[11px] text-gray-400">
                      <span>Powered by</span>
                      <span className="font-semibold text-gray-600">AdvueQshop</span>
                    </div>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </div>
    </ShopLayout>
  );
}
