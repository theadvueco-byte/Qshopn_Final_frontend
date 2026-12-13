import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { ArrowLeft, Lock, ShoppingBag } from "lucide-react";
import api from "@/lib/axios";
import { queryKeys } from "@/lib/queryKeys";
import { cn, getProductOfferDetails } from "@/lib/utils";
import useShopCode, { isSubdomainHost } from "@/lib/useShopCode";
import ShopLayout from "./ShopLayout";
import OrderSuccessScreen from "./OrderSuccessScreen";

export default function CheckoutPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const resolvedShopCode = useShopCode();
  const [showSuccess, setShowSuccess] = useState(false);
  const [orderInfo, setOrderInfo] = useState(null);

  const queryParams = new URLSearchParams(location.search);
  const paymentFromUrl = queryParams.get("paymentMode");

  const {
    cartItems = [],
    shopCode: stateShopCode,
    deliveryCharge: stateDeliveryCharge,
  } = location.state || {};

  const shopCode = stateShopCode || resolvedShopCode;
  const shop = shopCode
    ? queryClient.getQueryData(queryKeys.publicShop.shop(shopCode))
    : null;
  const shopHomePath = isSubdomainHost() || !shopCode ? "/" : `/${shopCode}`;
  const basePath = isSubdomainHost() || !shopCode ? "" : `/${shopCode}`;

  const codAllowed = cartItems.length === 0 || cartItems.every((item) => item.allowCod);
  const upiAllowed = cartItems.length === 0 || cartItems.every((item) => item.allowUpi);

  const [paymentMode, setPaymentMode] = useState(() => {
    const initial = paymentFromUrl || location.state?.paymentMode || "COD";
    if (initial === "COD" && !codAllowed && upiAllowed) return "UPI";
    if (initial === "UPI" && !upiAllowed && codAllowed) return "COD";
    return initial;
  });

  const totalUnits = cartItems.reduce(
    (sum, item) => sum + Number(item.quantity || 1),
    0
  );

  const totalAmount = cartItems.reduce(
    (sum, item) => sum + Number(item.sellingPrice) * Number(item.quantity || 1),
    0
  );

  const totalSavings = cartItems.reduce((sum, item) => {
    const { savings } = getProductOfferDetails(item);
    return sum + savings * Number(item.quantity || 1);
  }, 0);

  // "Buy Now" does not pass a delivery charge, so work it out the same way the cart does
  const deliveryCharge =
    stateDeliveryCharge ??
    (totalAmount >= 500
      ? 0
      : Math.max(...cartItems.map((i) => Number(i.deliveryCharge) || 0), 0));

  const total = totalAmount + deliveryCharge;

  const [form, setForm] = useState({
    customerName: "",
    customerPhone: "",
    customerEmail: "",
    deliveryAddress: "",
    notes: "",
  });

  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handlePlaceOrder = async () => {
    if (cartItems.length === 0) {
      toast.error("No products in your cart");
      return;
    }

    if (!form.customerName.trim() || !form.customerPhone.trim() || !form.deliveryAddress.trim()) {
      toast.error("Please fill all required delivery details");
      return;
    }

    const phoneDigits = form.customerPhone.replace(/\D/g, "");
    if (phoneDigits.length < 10 || phoneDigits.length > 15) {
      toast.error("Please enter a valid phone number");
      return;
    }

    if (form.customerEmail.trim() && !/^\S+@\S+\.\S+$/.test(form.customerEmail.trim())) {
      toast.error("Please enter a valid email address");
      return;
    }

    if (!paymentMode) {
      toast.error("Please select a payment method");
      return;
    }

    // The chosen method must be allowed for every product in the cart
    const modeAllowed =
      (paymentMode === "COD" && codAllowed) || (paymentMode === "UPI" && upiAllowed);
    if (!modeAllowed) {
      toast.error("This payment method is not available for the items in your cart");
      return;
    }

    setLoading(true);

    try {
      const payload = {
        customerName: form.customerName.trim(),
        customerEmail: form.customerEmail.trim(),
        customerPhone: form.customerPhone.trim(),
        deliveryAddress: form.deliveryAddress.trim(),
        notes: form.notes?.trim() || "",
        items: cartItems.map((item) => ({
          productId: item.id,
          quantity: item.quantity || 1,
        })),
      };

      const res = await api.post(
        `/api/public/${shopCode}/order?paymentMode=${paymentMode}`,
        payload
      );

      const orderData = res.data;

      // The order is placed: empty the saved cart so the same items do not come back
      try {
        localStorage.removeItem(`cart_${shopCode || "default"}`);
      } catch {
        // ignore storage errors
      }

      if (paymentMode === "UPI") {
        navigate(`${basePath}/payment/upi`, {
          state: {
            orderId: orderData.orderId,
            form,
            cartItems,
            total: orderData.amount,
          },
        });
      } else {
        const confirmedState = {
          orderId: orderData.orderId,
          form,
          cartItems,
          total,
          paymentMode,
        };
        setOrderInfo(confirmedState);
        setShowSuccess(true);
        sessionStorage.setItem("lastOrder", JSON.stringify(confirmedState));
      }
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Failed to place order");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ShopLayout>
      <div className="bg-gray-50 min-h-[85vh] py-6 sm:py-8">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-6">
          {/* STANDARD CHECKOUT HEADER */}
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
                Checkout
              </h1>
            </div>

            <div className="flex items-center gap-2 text-xs text-gray-500">
              <span className="font-medium text-gray-900">1. Cart</span>
              <span>/</span>
              <span className="font-semibold text-blue-600">2. Checkout</span>
              <span>/</span>
              <span>{paymentMode === "UPI" ? "3. UPI Payment" : "3. Confirmation"}</span>
            </div>
          </div>

          {cartItems.length === 0 ? (
            <div className="rounded-lg border border-gray-200 bg-white p-10 text-center max-w-md mx-auto">
              <ShoppingBag className="h-8 w-8 text-gray-400 mx-auto mb-3" />
              <h2 className="text-base font-semibold text-gray-900">Your cart is empty</h2>
              <p className="text-xs text-gray-500 mt-1 mb-5">
                Add products from the shop before proceeding to checkout.
              </p>
              <button
                type="button"
                onClick={() => navigate(shopHomePath)}
                className="inline-flex items-center justify-center rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition"
              >
                Continue Shopping
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* LEFT COLUMN: STANDARD CHECKOUT STEPS */}
              <div className="lg:col-span-7 space-y-5">
                {/* 1. DELIVERY ADDRESS */}
                <section className="rounded-lg border border-gray-200 bg-white p-5 sm:p-6">
                  <h2 className="text-sm font-semibold text-gray-900 pb-3 mb-4 border-b border-gray-100">
                    1. Delivery Address
                  </h2>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Full Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        name="customerName"
                        placeholder="Enter full name"
                        value={form.customerName}
                        onChange={handleChange}
                        className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Phone / WhatsApp <span className="text-rose-500">*</span>
                      </label>
                      <input
                        name="customerPhone"
                        placeholder="+91 98765 43210"
                        value={form.customerPhone}
                        onChange={handleChange}
                        className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Email Address{" "}
                        <span className="text-gray-400 font-normal">(optional)</span>
                      </label>
                      <input
                        name="customerEmail"
                        type="email"
                        placeholder="you@example.com"
                        value={form.customerEmail}
                        onChange={handleChange}
                        className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Delivery Address <span className="text-rose-500">*</span>
                      </label>
                      <textarea
                        name="deliveryAddress"
                        placeholder="House / Flat No., Street, Landmark, City, Pincode"
                        rows={3}
                        value={form.deliveryAddress}
                        onChange={handleChange}
                        className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition resize-none"
                      />
                    </div>
                  </div>
                </section>

                {/* 2. PAYMENT METHOD */}
                <section className="rounded-lg border border-gray-200 bg-white p-5 sm:p-6">
                  <h2 className="text-sm font-semibold text-gray-900 pb-3 mb-4 border-b border-gray-100">
                    2. Payment Method
                  </h2>

                  <div className="space-y-2.5">
                    <button
                      type="button"
                      disabled={!codAllowed}
                      onClick={() => codAllowed && setPaymentMode("COD")}
                      className={cn(
                        "w-full text-left rounded-md border p-3.5 transition flex items-start gap-3",
                        paymentMode === "COD"
                          ? "border-blue-600 bg-blue-50/40"
                          : !codAllowed
                            ? "border-gray-200 bg-gray-50 opacity-50 cursor-not-allowed"
                            : "border-gray-200 bg-white hover:border-gray-300"
                      )}
                    >
                      <span
                        className={cn(
                          "mt-0.5 h-4 w-4 rounded-full border flex items-center justify-center shrink-0",
                          paymentMode === "COD" ? "border-blue-600" : "border-gray-300"
                        )}
                      >
                        {paymentMode === "COD" && (
                          <span className="h-2 w-2 rounded-full bg-blue-600" />
                        )}
                      </span>
                      <div>
                        <p className="text-sm font-medium text-gray-900">
                          Cash on Delivery (COD)
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {codAllowed
                            ? "Pay with cash or UPI when your order is delivered"
                            : "Not available for items in your cart"}
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      disabled={!upiAllowed}
                      onClick={() => upiAllowed && setPaymentMode("UPI")}
                      className={cn(
                        "w-full text-left rounded-md border p-3.5 transition flex items-start gap-3",
                        paymentMode === "UPI"
                          ? "border-blue-600 bg-blue-50/40"
                          : !upiAllowed
                            ? "border-gray-200 bg-gray-50 opacity-50 cursor-not-allowed"
                            : "border-gray-200 bg-white hover:border-gray-300"
                      )}
                    >
                      <span
                        className={cn(
                          "mt-0.5 h-4 w-4 rounded-full border flex items-center justify-center shrink-0",
                          paymentMode === "UPI" ? "border-blue-600" : "border-gray-300"
                        )}
                      >
                        {paymentMode === "UPI" && (
                          <span className="h-2 w-2 rounded-full bg-blue-600" />
                        )}
                      </span>
                      <div>
                        <p className="text-sm font-medium text-gray-900">
                          UPI Payment
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {upiAllowed
                            ? "Pay instantly using Google Pay, PhonePe, Paytm, or any UPI app"
                            : "Not available for items in your cart"}
                        </p>
                        {paymentMode === "UPI" && upiAllowed && (
                          <p className="mt-2 rounded border border-blue-200 bg-white px-2.5 py-2 text-xs text-blue-800 leading-relaxed">
                            Place your order to get the UPI QR code — you can scan it to pay and submit your payment reference on the next page.
                          </p>
                        )}
                      </div>
                    </button>
                  </div>
                </section>
              </div>

              {/* RIGHT COLUMN: STANDARD ORDER SUMMARY */}
              <aside className="lg:col-span-5 lg:sticky lg:top-24">
                <div className="rounded-lg border border-gray-200 bg-white overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-gray-900">
                      Order Summary
                    </h3>
                    <span className="text-xs text-gray-500">
                      {totalUnits} {totalUnits === 1 ? "item" : "items"}
                    </span>
                  </div>

                  {/* ITEMS */}
                  <div className="divide-y divide-gray-100 max-h-72 overflow-y-auto px-5">
                    {cartItems.map((item) => {
                      const qty = Number(item.quantity || 1);
                      const { sellingPrice, hasDiscount, displayMrp } =
                        getProductOfferDetails(item);
                      const lineTotal = sellingPrice * qty;
                      const imgSrc = Array.isArray(item.imageUrls)
                        ? item.imageUrls[0]
                        : null;

                      return (
                        <div key={item.id} className="py-3 flex items-center gap-3">
                          <div className="flex-shrink-0 w-11 h-11 rounded border border-gray-200 bg-gray-50 p-0.5 flex items-center justify-center overflow-hidden">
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

                  {/* TOTALS */}
                  <div className="px-5 py-4 border-t border-gray-200 bg-gray-50/50 space-y-2 text-xs">
                    <div className="flex justify-between text-gray-600">
                      <span>Subtotal</span>
                      <span className="text-gray-900 font-medium">
                        ₹{totalAmount.toLocaleString("en-IN")}
                      </span>
                    </div>

                    {totalSavings > 0 && (
                      <div className="flex justify-between text-emerald-700">
                        <span>Discount</span>
                        <span className="font-medium">
                          -₹{totalSavings.toLocaleString("en-IN")}
                        </span>
                      </div>
                    )}

                    <div className="flex justify-between text-gray-600">
                      <span>Delivery</span>
                      {deliveryCharge === 0 ? (
                        <span className="text-emerald-700 font-medium">FREE</span>
                      ) : (
                        <span className="text-gray-900 font-medium">
                          ₹{deliveryCharge.toLocaleString("en-IN")}
                        </span>
                      )}
                    </div>

                    <div className="flex justify-between items-baseline border-t border-gray-200 pt-2.5 mt-1">
                      <span className="text-sm font-bold text-gray-900">
                        Order Total
                      </span>
                      <span className="text-lg font-bold text-gray-900">
                        ₹{total.toLocaleString("en-IN")}
                      </span>
                    </div>
                  </div>

                  {/* CTA + MERCHANT DETAILS */}
                  <div className="p-5 pt-4 border-t border-gray-200 space-y-3.5 bg-white">
                    <button
                      type="button"
                      onClick={handlePlaceOrder}
                      disabled={loading}
                      className="w-full rounded-lg bg-blue-600 hover:bg-blue-700 text-white py-3 text-sm font-semibold transition flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Lock className="w-4 h-4" />
                      <span>
                        {loading
                          ? "Placing Order..."
                          : `Place Your Order • ₹${total.toLocaleString("en-IN")}`}
                      </span>
                    </button>

                    <div className="space-y-1.5 text-xs text-gray-600 pt-1">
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
                        <span className="font-medium text-gray-900 text-right">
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
          )}
        </div>
      </div>

      {showSuccess && (
        <OrderSuccessScreen
          message="Order Confirmed "
          onDone={() => {
            navigate(`${basePath}/confirmed`, { state: orderInfo });
          }}
        />
      )}
    </ShopLayout>
  );
}
