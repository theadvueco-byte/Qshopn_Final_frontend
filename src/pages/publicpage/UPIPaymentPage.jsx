import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { QRCodeCanvas } from "qrcode.react";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Clock,
  Lock,
  QrCode,
  RefreshCw,
  ShoppingBag,
  Smartphone,
  Upload,
} from "lucide-react";
import api from "@/lib/axios";
import { cn } from "@/lib/utils";
import useShopCode, { isSubdomainHost } from "@/lib/useShopCode";
import ShopLayout from "./ShopLayout";
import PaymentSuccessScreen from "./PaymentSuccessScreen";

const QR_EXPIRY_SECONDS = 300; // 5 minutes

function extractUpiDetails(upiLink) {
  if (!upiLink || !upiLink.includes("?")) {
    return { upiId: "", amount: "", payeeName: "", note: "" };
  }
  const params = new URLSearchParams(upiLink.split("?")[1]);
  return {
    upiId: params.get("pa") || "",
    amount: params.get("am") || "",
    payeeName: params.get("pn") || "",
    note: params.get("tn") || "",
  };
}

export default function UPIPaymentPage() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const shopCode = useShopCode();

  const [showSuccess, setShowSuccess] = useState(false);
  const [upiLink, setUpiLink] = useState("");
  const [screenshot, setScreenshot] = useState(null);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [timeLeft, setTimeLeft] = useState(QR_EXPIRY_SECONDS);
  const [expired, setExpired] = useState(false);

  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const { orderId, form, cartItems, total: stateTotal } = state || {};

  const shopHomePath = isSubdomainHost() || !shopCode ? "/" : `/${shopCode}`;
  const basePath = isSubdomainHost() || !shopCode ? "" : `/${shopCode}`;

  const loadUpiLink = () => {
    if (!orderId || !shopCode) return;
    api
      .get(`/api/public/${shopCode}/order/${orderId}/pay-upi`)
      .then((res) => setUpiLink(res.data.upiLink))
      .catch(() => setError("Failed to load UPI QR"));
  };

  useEffect(() => {
    loadUpiLink();
  }, [orderId, shopCode]);

  useEffect(() => {
    if (!upiLink || expired) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setExpired(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [upiLink, expired]);

  useEffect(() => {
    if (!screenshot) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(screenshot);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [screenshot]);

  if (!state || !orderId) {
    return (
      <ShopLayout>
        <div className="bg-gray-50 min-h-[85vh] py-16 px-4">
          <div className="rounded-lg border border-gray-200 bg-white p-10 text-center max-w-md mx-auto">
            <ShoppingBag className="h-8 w-8 text-gray-400 mx-auto mb-3" />
            <h2 className="text-base font-semibold text-gray-900">Session Expired</h2>
            <p className="text-xs text-gray-500 mt-1 mb-5">
              Payment session is no longer available.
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

  const details = extractUpiDetails(upiLink);
  const total = Number(details.amount || stateTotal || 0);

  const handlePayNow = () => {
    if (!upiLink || expired) return;
    window.location.href = upiLink;
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith("image/")) {
      setError("Please upload a valid image file");
      return;
    }
    // The page promises "max 5MB": enforce it
    if (file.size > 5 * 1024 * 1024) {
      setError("Image is too large. Please upload an image of 5 MB or less.");
      return;
    }
    setScreenshot(file);
    setError("");
  };

  const handleProceed = async () => {
    if (!screenshot) {
      setError("Please upload your payment screenshot first");
      return;
    }

    setLoading(true);

    try {
      const formData = new FormData();
      formData.append("screenshot", screenshot);

      await api.post(
        `/api/public/${shopCode}/order/${orderId}/confirm-payment`,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } }
      );

      sessionStorage.setItem(
        "lastOrder",
        JSON.stringify({
          orderId,
          form,
          cartItems,
          total,
          paymentMode: "UPI",
        })
      );

      setShowSuccess(true);
    } catch {
      setError("Payment confirmation failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  const handleRegenerate = () => {
    setTimeLeft(QR_EXPIRY_SECONDS);
    setExpired(false);
    setError("");
    // Ask the server for a fresh payment link (not only restart the timer)
    loadUpiLink();
  };

  const steps = [
    {
      label: "Scan & Pay",
      description: "Complete UPI payment",
      status: screenshot ? "completed" : "active",
    },
    {
      label: "Upload Proof",
      description: "Submit screenshot",
      status: screenshot ? "active" : "pending",
    },
    {
      label: "Verified",
      description: "Order confirmed",
      status: showSuccess ? "completed" : "pending",
    },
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
                onClick={() => navigate(-1)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-gray-900 transition mb-1"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Checkout
              </button>
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
                UPI Payment
              </h1>
            </div>

            <div className="flex items-center gap-2 text-xs text-gray-500">
              <span className="font-medium text-gray-900">1. Cart</span>
              <span>/</span>
              <span className="font-medium text-gray-900">2. Checkout</span>
              <span>/</span>
              <span className="font-semibold text-blue-600">3. UPI Payment</span>
              <span>/</span>
              <span>4. Confirmation</span>
            </div>
          </div>

          {/* 3-STEP UPI PROGRESS BAR */}
          <section className="rounded-lg border border-gray-200 bg-white p-5 sm:p-6">
            <div className="grid grid-cols-3 gap-2 relative">
              <div className="absolute top-3.5 left-[16.66%] right-[16.66%] h-[2px] bg-gray-200" />
              <div
                className="absolute top-3.5 left-[16.66%] h-[2px] bg-blue-600 transition-all duration-300"
                style={{ width: screenshot ? "33.33%" : "0%" }}
              />

              {steps.map((step, index) => (
                <div
                  key={step.label}
                  className="flex flex-col items-center text-center relative z-10"
                >
                  <div
                    className={cn(
                      "w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border transition-colors",
                      step.status === "completed"
                        ? "bg-emerald-600 border-emerald-600 text-white"
                        : step.status === "active"
                          ? "bg-blue-600 border-blue-600 text-white"
                          : "bg-white border-gray-300 text-gray-400"
                    )}
                  >
                    {step.status === "completed" ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      index + 1
                    )}
                  </div>
                  <p className="mt-2 text-xs font-semibold text-gray-900">
                    {step.label}
                  </p>
                  <p className="text-[11px] text-gray-500">{step.description}</p>
                </div>
              ))}
            </div>
          </section>

          {/* 2-COLUMN PAYMENT & PROOF */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* STEP 1: SCAN & PAY */}
            <section className="lg:col-span-6 rounded-lg border border-gray-200 bg-white p-5 sm:p-6 space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                <div>
                  <h2 className="text-sm font-semibold text-gray-900">
                    1. Scan &amp; Pay
                  </h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Complete UPI payment using any UPI app
                  </p>
                </div>
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium",
                    expired || timeLeft <= 60
                      ? "bg-rose-50 text-rose-700 border border-rose-200"
                      : "bg-gray-100 text-gray-700"
                  )}
                >
                  <Clock className="w-3.5 h-3.5" />
                  {expired ? "QR Expired" : formatTime(timeLeft)}
                </span>
              </div>

              {/* Payee & Amount */}
              <div className="rounded-md border border-gray-200 bg-gray-50/70 p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-gray-500">Order ID</span>
                  <span className="font-mono font-semibold text-gray-900">
                    {orderId}
                  </span>
                </div>
                {details.upiId && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-gray-500">Pay To (UPI ID)</span>
                    <span className="font-medium text-blue-600 truncate">
                      {details.upiId}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-gray-200">
                  <span className="text-gray-700 font-semibold">Amount Payable</span>
                  <span className="text-lg font-bold text-gray-900">
                    ₹{total.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>

              {/* QR Code */}
              <div className="flex flex-col items-center py-2">
                <div className="relative p-4 rounded-lg border border-gray-200 bg-white">
                  <div
                    className={cn(
                      "transition-all duration-300",
                      expired && "blur-sm opacity-40"
                    )}
                  >
                    <QRCodeCanvas
                      value={upiLink || "upi://pay"}
                      size={180}
                      bgColor="#ffffff"
                      fgColor="#111827"
                    />
                  </div>

                  {expired && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <button
                        type="button"
                        onClick={handleRegenerate}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-sm transition"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Regenerate QR
                      </button>
                    </div>
                  )}
                </div>

                <p className="text-xs text-gray-500 mt-3 flex items-center gap-1.5">
                  <QrCode className="w-3.5 h-3.5 text-gray-400" />
                  Scan with GPay, PhonePe, Paytm, or any UPI app
                </p>
              </div>

              {isMobile && (
                <button
                  type="button"
                  onClick={handlePayNow}
                  disabled={expired || !upiLink}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  <Smartphone className="w-4 h-4" />
                  Pay Now via UPI App
                </button>
              )}
            </section>

            {/* STEP 2: UPLOAD PROOF */}
            <section className="lg:col-span-6 rounded-lg border border-gray-200 bg-white p-5 sm:p-6 space-y-5">
              <div className="pb-3 border-b border-gray-100">
                <h2 className="text-sm font-semibold text-gray-900">
                  2. Upload Proof
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Submit payment screenshot to verify and confirm your order
                </p>
              </div>

              <label
                className={cn(
                  "relative flex flex-col items-center justify-center w-full h-52 border-2 border-dashed rounded-lg cursor-pointer transition",
                  expired
                    ? "border-gray-200 bg-gray-50 cursor-not-allowed"
                    : screenshot
                      ? "border-emerald-500 bg-emerald-50/30"
                      : "border-gray-300 bg-gray-50/50 hover:border-blue-500 hover:bg-blue-50/30"
                )}
              >
                <input
                  type="file"
                  accept="image/*"
                  disabled={expired}
                  onChange={handleFileChange}
                  className="absolute inset-0 opacity-0 cursor-pointer disabled:cursor-not-allowed"
                />

                {!screenshot ? (
                  <div className="text-center px-4">
                    <div className="w-10 h-10 rounded-full bg-white border border-gray-200 flex items-center justify-center mx-auto mb-3">
                      <Upload className="w-4 h-4 text-gray-500" />
                    </div>
                    <p className="text-sm font-medium text-gray-900">
                      Click to upload payment screenshot
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      JPG or PNG (max 5MB)
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center px-4">
                    <img
                      src={preview}
                      alt="Screenshot preview"
                      className="h-28 rounded border border-gray-200 object-cover bg-white"
                    />
                    <p className="text-xs font-semibold text-emerald-700 mt-3 flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" />
                      Screenshot uploaded
                    </p>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                      Click to replace image
                    </p>
                  </div>
                )}
              </label>

              {error && (
                <p className="text-xs font-medium text-rose-600 flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {error}
                </p>
              )}

              <button
                type="button"
                onClick={handleProceed}
                disabled={loading || !screenshot || expired}
                className="w-full py-3 rounded-lg font-semibold text-sm bg-emerald-600 hover:bg-emerald-700 text-white transition flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Lock className="w-4 h-4" />
                <span>
                  {loading ? "Confirming Payment..." : "Confirm Payment"}
                </span>
              </button>

              <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-[11px] text-gray-400">
                <span className="inline-flex items-center gap-1 text-gray-500">
                  <Lock className="w-3 h-3" />
                  Secure UPI Transaction
                </span>
                <span>
                  Powered by <strong className="text-gray-600">AdvueQshop</strong>
                </span>
              </div>
            </section>
          </div>
        </div>
      </div>

      {showSuccess && (
        <PaymentSuccessScreen
          orderId={orderId}
          amount={total}
          onDone={() => {
            navigate(`${basePath}/confirmed`, {
              state: {
                orderId,
                form,
                cartItems,
                total,
                paymentMode: "UPI",
              },
            });
          }}
        />
      )}
    </ShopLayout>
  );
}
