import { useState } from "react"
import OrderStatusStepper from "@/components/publicshop/OrderStatusStepper"
import api from "@/lib/axios"
import ShopLayout from "./ShopLayout"
import { ChevronDown, Clock, CrossIcon, HomeIcon, MessageSquare, Package, Package2Icon, Search, Shield, ShoppingBag, Sparkles, Truck, Upload, User, UserCheck, UserSearchIcon, WrapTextIcon, X } from "lucide-react"
import { AiFillMobile, AiOutlineMobile } from "react-icons/ai"
import { useEffect } from "react"
import { QRCodeCanvas } from "qrcode.react"
import useShopCode from "@/lib/useShopCode"
import { cn } from "@/lib/utils"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

import { Textarea } from "@/components/ui/textarea"

export default function OrderTrackPage() {
  const [email, setEmail] = useState("")
  const [orderId, setOrderId] = useState("")
  const [order, setOrder] = useState(null)
  const [cancelReason, setCancelReason] = useState("")
  const [cancelRequested, setCancelRequested] = useState(false)
  const [qrVersion, setQrVersion] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [paymentFile, setPaymentFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [upiLink, setUpiLink] = useState("")
  const QR_EXPIRY_SECONDS = 30 // 5 minutes
  const [timeLeft, setTimeLeft] = useState(QR_EXPIRY_SECONDS)
  const [expired, setExpired] = useState(false)
  const [loadingUpi, setLoadingUpi] = useState(false)



 
  const shopCode = useShopCode(); // ✅ Get shop code from context (fallback if not in URL)
  const SHOP_CODE = shopCode || "defaultshop"  // Fallback shop code

  
  const handleTrack = async () => {
    if (!orderId || !email) return

    try {
      setLoading(true)
      setError("")

      const res = await api.get(
        `/api/public/${SHOP_CODE}/order-status`,
        {
          params: {
            orderId,
            email,
          },
        }
      )

      setOrder({
        orderId: res.data.orderId,
        email,
        status: res.data.status,  
        paymentMode: res.data.paymentMode,         // IMPORTANT
        total: res.data.totalAmount,
        shopName: res.data.shopName,
        createdAt: res.data.createdAt,
        lastUpdated: res.data.lastUpdated,
      })
    } catch (err) {
      console.error(err)
      setError("Order not found. Please check details.")
      setOrder(null)
    } finally {
      setLoading(false)
    }
    
  }


  const uploadPaymentScreenshot = async () => {
    if (!paymentFile) return

    const formData = new FormData()
    formData.append("screenshot", paymentFile)

    try {
      setUploading(true)

      await api.post(
        `/api/public/${shopCode}/order/${orderId}/confirm-payment`,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } }
      )

      alert("Payment screenshot uploaded successfully")
    } catch (err) {
      console.error(err)
      alert("Failed to upload screenshot")
    } finally {
      setUploading(false)
    }
  }


  const handleCancel = async () => {
    if (!cancelReason.trim()) return

    try {
      await api.patch(
        `/api/public/${SHOP_CODE}/${order.orderId}/cancel`,
        {
          email,
          reason: cancelReason,
        }
      )

      alert("Cancellation request submitted")

      // It is only a request: the order keeps its status until the shop owner accepts it
      setCancelRequested(true)
    } catch (err) {
      console.error(err)
      alert("Unable to cancel order")
    }
  }

  const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent)

  
    useEffect(() => {
      if (!upiLink) return
  
      setTimeLeft(QR_EXPIRY_SECONDS)
      setExpired(false)
  
      const interval = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            clearInterval(interval)
            setExpired(true)
            return 0
          }
          return prev - 1
        })
      }, 1000)
  
      return () => clearInterval(interval)
    }, [upiLink, qrVersion])
  
    const formatTime = (seconds) => {
      const m = Math.floor(seconds / 60)
      const s = seconds % 60
      return `${m}:${s.toString().padStart(2, "0")}`
    }
  
  
  
    const extractUpiDetails = (upiLink) => {
      const params = new URLSearchParams(upiLink.split("?")[1])
  
      return {
        upiId: params.get("pa"),
        amount: params.get("am"),
        payeeName: params.get("pn"),
        note: params.get("tn"),
      }
    }
    const details = extractUpiDetails(upiLink)
  const formatDateTime = (dateString) => {
    if (!dateString) return "-";
    return new Date(dateString).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const handlePayNow = () => {
    if (!upiLink || expired) return

    window.location.href = upiLink
  }

  const statusColors = {
    NEW: "bg-blue-100 text-blue-700 border-blue-200",
    PAID: "bg-emerald-100 text-emerald-700 border-emerald-200",
    CONFIRMED: "bg-accent/10 text-accent border-accent/20",
    OUT_FOR_DELIVERY: "bg-amber-100 text-amber-700 border-amber-200",
    COMPLETED: "bg-emerald-100 text-emerald-700 border-emerald-200",
    CANCELLED: "bg-red-100 text-red-700 border-red-200",
    REFUNDED: "bg-gray-100 text-gray-700 border-gray-200",
  }; 
  const statusColor = statusColors[order?.status] || "bg-gray-400";

  return (
    <ShopLayout>
      <div className="min-h-screen bg-white ">

        <section className="relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/5 via-transparent to-transparent" />
          <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
            <div className="text-center">
              <div className="inline-flex bg-slate-100 items-center gap-2 px-4 py-2  rounded-full  text-white/1 text-sm font-medium mb-6">
                <Sparkles className="w-4 h-4 " />
                Real-time Order Tracking
              </div>
              <h1 className="text-balance text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
                AdvueQShop - Order Track
              </h1>
              <p className="mx-auto mt-6 max-w-2xl text-pretty text-lg text-muted-foreground">
                Enter your order details below to get real-time updates on your shipment status
              </p>
              

              
            </div>
          </div>
        </section>

        {/* Tracking Form Card */}
        <Card className="max-w-3xl mx-auto border-border/50 shadow-xl shadow-foreground/5 bg-card/80 backdrop-blur-sm">
          <CardContent className="p-8">
            <div className="space-y-5">
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">
                  Email Address
                </label>
                <Input
                  type="email"
                  placeholder="Enter your email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-12 bg-background border-border/80 focus:border-accent focus:ring-accent"
                />
              </div>

              {email && (
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">
                    Order ID
                  </label>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <Input
                      type="text"
                      placeholder="e.g., ORD-2024-78542"
                      value={orderId}
                      onChange={(e) => setOrderId(e.target.value)}
                      className="h-12 flex-1 bg-background border-border/80 focus:border-accent focus:ring-accent"
                    />
                    <Button
                      onClick={handleTrack}
                      disabled={loading || !orderId}
                      className="h-12 px-8 bg-primary hover:bg-primary/90 text-primary-foreground font-medium shadow-lg shadow-primary/20 transition-all hover:shadow-xl hover:shadow-primary/30"
                    >
                      {loading ? (
                        <span className="flex items-center gap-2">
                          <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                          Tracking...
                        </span>
                      ) : (
                        <span className="flex items-center gap-2">
                          <Search className="w-4 h-4" />
                          Track Order
                        </span>
                      )}
                    </Button>
                  </div>
                </div>
              )}

              {error && (
                <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm flex items-center gap-3">
                  <X className="w-5 h-5 shrink-0" />
                  {error}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
        

       

        {/* Order Details Section */}
        {order && (
          <section className="py-16 px-6">
            <div className="max-w-5xl mx-auto space-y-12">
              {/* Section Header */}
              <div className="text-center">
                <h2 className="text-3xl sm:text-4xl font-semibold text-foreground mb-3">
                  Order Details
                </h2>
                <p className="text-muted-foreground">
                  Here&apos;s everything about your order
                </p>
              </div>

              {/* Order Summary Card */}
              <Card className="border-border/50 shadow-lg overflow-hidden">
                <div className="h-6  w-full" />
                {/* Dynamic Accent Bar */}
                <div className={`h-1.5 w-full ${statusColor}`} />
                <CardContent className="p-8">
                  
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
                    <OrderDetail label="Order ID" value={order.orderId} />
                    <OrderDetail label="Shop" value={order.shopName} />
                    <OrderDetail
                      label="Total Amount"
                      value={`₹${order.total.toLocaleString()}`}
                      
                    />
                    <OrderDetail
                      label="Order Date"
                      value={formatDateTime(order.createdAt)}
                    />
                    <OrderDetail
                      label="Last Updated"
                      value={formatDateTime(order.lastUpdated)}
                    />
                    <div>
                      <p className="text-sm text-muted-foreground mb-1.5">Status</p>
                      <StatusBadge status={order.status} />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Order Status Stepper */}
              <Card className="border-border/50 shadow-lg">
                <CardHeader className="pb-0">
                  <CardTitle className="text-2xl font-semibold">
                    Shipment Progress
                  </CardTitle>
                  <CardDescription>
                    Track your order through each stage of delivery
                  </CardDescription>
                </CardHeader>
                <CardContent className="px-8 pb-10">
                  <OrderStatusStepper status={order.status} />
                </CardContent>
              </Card>

              {/* Payment Section */}
              {order.paymentMode === "UPI" && order.status === "NEW" && (
                <Card className="border border-border/40 shadow-xl rounded-3xl backdrop-blur-sm bg-card/80">

                  {/* HEADER */}
                  <CardHeader className="pb-2">
                    <CardTitle className="text-2xl font-semibold flex items-center gap-3">
                      <div className="w-14 h-14 m-3 rounded-2xl bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center shadow-md">
                        <Upload className="w-8 h-8 text-white" />
                      </div>
                      Complete Payment
                    </CardTitle>

                    <CardDescription className="text-muted-foreground">
                      Upload your UPI payment screenshot to confirm your order
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="space-y-8">

                   

                    {/* PAYMENT INFO */}
                    {upiLink && (
                      <div className="rounded-2xl border border-border/50 bg-muted/40 p-5 space-y-4 shadow-inner">

                        <div className="flex justify-between items-center">
                          <div>
                            <p className="text-xs text-muted-foreground uppercase tracking-wide">
                              Pay To
                            </p>
                            <p className="font-semibold text-primary text-lg">
                              {details.upiId}
                            </p>
                          </div>

                          <div className="text-right">
                            <p className="text-xs text-muted-foreground uppercase tracking-wide">
                              Amount
                            </p>
                            <p className="text-2xl font-bold text-green-600">
                              ₹{details.amount}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* MOBILE PAY BUTTON */}
                    {upiLink && isMobile && (
                      <button
                        onClick={handlePayNow}
                        disabled={expired}
                        className="
          w-full
          py-3
          rounded-xl
          bg-gradient-to-r from-blue-600 to-indigo-700
          text-white
          font-semibold
          shadow-lg
          hover:scale-[1.02]
          active:scale-[0.98]
          transition
          disabled:bg-gray-400
        "
                      >
                        Pay Now via UPI
                      </button>
                    )}

                    {/* QR CODE */}
                    {upiLink && (
                      <div className="flex flex-col items-center gap-3">

                        <p className="text-sm text-muted-foreground font-medium">
                          QR expires in {formatTime(timeLeft)}
                        </p>

                        <div
                          className={`p-4 rounded-2xl border bg-white shadow-md ${expired ? "opacity-40 blur-sm" : ""
                            }`}
                        >
                          <QRCodeCanvas value={upiLink} size={200} />
                        </div>

                        {expired && (
                          <p className="text-sm text-red-500 font-medium">
                            QR expired. Please generate a new one.
                          </p>
                        )}
                      </div>
                    )}
                    {/* UPI LINK BUTTON */}
                    <button
                      onClick={async () => {
                        try {
                          setLoadingUpi(true)
                          setError("")
                          const res = await api.get(
                            `api/public/${shopCode}/order/${orderId}/pay-upi`
                          )
                          setUpiLink(res.data.upiLink)
                          // Restart the countdown even when the server returns the same link again
                          setQrVersion((v) => v + 1)
                        } catch (err) {
                          setError("Failed to generate UPI payment link. Please try again.")
                        } finally {
                          setLoadingUpi(false)
                        }
                      }}
                      disabled={loadingUpi}
                      className="
        w-full
        flex items-center justify-center gap-2
        py-3
        rounded-xl
        bg-gradient-to-r from-indigo-600 via-blue-600 to-indigo-700
        text-white font-semibold
        shadow-lg
        hover:scale-[1.02]
        active:scale-[0.98]
        transition
        disabled:opacity-60
      "
                    >
                      {loadingUpi
                        ? "Generating UPI Link…"
                        : expired
                          ? "Generate New UPI Link"
                          : "Get UPI Payment Link"}

                    </button>
                    {/* UPLOAD ZONE */}
                    <label
                      htmlFor="upi-upload"
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault()
                        const file = e.dataTransfer.files?.[0]
                        if (file) setPaymentFile(file)
                      }}
                      className={cn(
                        "relative flex flex-col items-center justify-center cursor-pointer transition-all duration-300",
                        "border-2 border-dashed rounded-2xl p-10",
                        "bg-gradient-to-br from-background to-muted/40",
                        paymentFile
                          ? "border-green-500 bg-green-50"
                          : "border-border hover:border-indigo-500 hover:bg-indigo-50"
                      )}
                    >
                      <input
                        id="upi-upload"
                        type="file"
                        accept="image/*"
                        hidden
                        onChange={(e) => setPaymentFile(e.target.files?.[0] || null)}
                      />

                      {!paymentFile ? (
                        <>
                          <div className="w-16 h-16 mb-4 rounded-2xl bg-indigo-100 flex items-center justify-center shadow">
                            <Upload className="w-7 h-7 text-indigo-600" />
                          </div>

                          <p className="text-base font-semibold">
                            Drag & Drop Payment Screenshot
                          </p>

                          <p className="text-sm text-muted-foreground">
                            PNG or JPG up to 2MB
                          </p>
                        </>
                      ) : (
                        <>
                          <img
                            src={URL.createObjectURL(paymentFile)}
                            alt="UPI Screenshot"
                            className="max-h-52 rounded-xl border shadow-md mb-4"
                          />

                          <p className="text-green-600 font-semibold">
                            Screenshot Ready
                          </p>
                        </>
                      )}
                    </label>

                    {/* CONFIRM BUTTON */}
                    <Button
                      disabled={!paymentFile || uploading}
                      onClick={uploadPaymentScreenshot}
                      className="
        w-full
        h-12
        rounded-xl
        bg-gradient-to-r from-green-600 to-emerald-600
        hover:from-green-700 hover:to-emerald-700
        text-white
        font-semibold
        shadow-lg
        transition
      "
                    >
                      {uploading ? "Uploading..." : "Confirm Payment"}
                    </Button>
                  </CardContent>
                </Card>
              )}

              {/* Cancel Order Section */}
              {!["COMPLETED", "CANCELLED", "REFUNDED"].includes(order.status) && (
                <Card className="border-destructive/20 shadow-lg">
                  <CardHeader>
                    <CardTitle className="text-2xl font-semibold flex items-center gap-3 text-destructive">
                      <div className="w-10 h-10 rounded-xl bg-destructive/10 flex items-center justify-center">
                        <X className="w-5 h-5 text-destructive" />
                      </div>
                      Cancel Order
                    </CardTitle>
                    <CardDescription>
                      Cancellation depends on current delivery status
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {cancelRequested ? (
                      <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
                        Cancellation requested. The shop owner will review your
                        request and the order status will change once it is accepted.
                      </p>
                    ) : (
                      <>
                        <textarea
                          placeholder="Please provide a reason for cancellation..."
                          rows={4}
                          className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-destructive/20 focus:border-destructive resize-none"
                          onChange={(e) => setCancelReason(e.target.value)}
                        />

                        <Button
                          disabled={["DELIVERED", "CANCELLED"].includes(order.status)}
                          onClick={handleCancel}
                          variant="destructive"
                          className="w-full h-12 font-medium"
                        >
                          Request Cancellation
                        </Button>
                      </>
                    )}
                  </CardContent>
                </Card>
              )}
            </div>
          </section>
        )}

        {/* Shipment Tracking Steps Section */}
        <section className="py-24 px-6 ">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-3xl sm:text-4xl font-semibold text-foreground font-medium mb-4">
                How Tracking Works
              </h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                Simple, fast, and transparent order tracking in just a few steps 
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
              {[
                {
                  icon: User,
                  title: "Enter Order Details",
                  desc: "Provide your Order ID and registered email address to access shipment details.",
                },
                {
                  icon: Package,
                  title: "Track Shipment Status",
                  desc: "View real-time updates including order confirmation, dispatch, and delivery progress.",
                },
                {
                  icon: AiOutlineMobile,
                  title: "Complete Pending Payment",
                  desc: "If UPI payment is pending, complete it securely to avoid delivery delays.",
                },
                {
                  icon: MessageSquare,
                  title: "Request Order Cancellation",
                  desc: "Cancel your order easily before dispatch by submitting a cancellation request.",
                },
              ].map((step, idx) => (
                <Card
                  key={idx}
                  className="group border-border/50 hover:border-accent/30 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden"
                >
                  <CardContent className="p-8">
                    <div className="w-14 h-14 mb-6 rounded-2xl bg-accent/40 flex items-center justify-center group-hover:bg-accent group-hover:scale-110 transition-all duration-300">
                      <step.icon className="w-10 h-10 text-blue-400 group-hover:text-accent-foreground transition-colors" />
                    </div>

                    <h3 className="text-lg font-semibold text-foreground mb-2">
                      {step.title}
                    </h3>

                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {step.desc}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        {/* <section className="py-20 px-6 bg-gradient-to-b  text-center">
          <h2 className="text-3xl sm:text-4xl font-extrabold mb-12 text-gray-900">
            How It Works
          </h2>

          <div className="grid sm:grid-cols-3 gap-10 max-w-5xl mx-auto">
            {[
              { icon: <ShoppingBag />, title: "Place Order", desc: "Add products to your cart and checkout securely." },
              { icon: <Package />, title: "Track Shipment", desc: "Use your Order ID & Email to see real-time updates." },
              { icon: <HomeIcon />, title: "Receive Delivery", desc: "Get your order delivered safely to your doorstep." },
            ].map((step, idx) => (
              <div
                key={idx}
                className="p-8 bg-white rounded-3xl shadow-lg  transition-all duration-300 "
              >
                <div className="w-16 h-16 mx-auto flex items-center justify-center rounded-full bg-gradient-to-tr from-blue-100 to-blue-200 text-blue-600 text-4xl mb-5 shadow-inner">
                  {step.icon}
                </div>
                <h3 className="text-xl sm:text-2xl font-semibold mb-3 text-gray-900">
                  {step.title}
                </h3>
                <p className="text-gray-500 text-base sm:text-sm">{step.desc}</p>
              </div>
            ))}
          </div>
        </section> */}

        {/* FAQ Section */}
        <FAQSection />

        <section className="py-12  px-6  border-y rounded-2xl text-center">
          <div className="max-w-4xl mx-auto">
            <div className="grid sm:grid-cols-3 gap-8 text-center">
              {[
                {
                  icon: Shield,
                  title: "Secure Tracking",
                  desc: "Your data is encrypted and protected",
                },
                {
                  icon: Truck,
                  title: "Fast Delivery",
                  desc: "Express shipping on all orders",
                },
                {
                  icon: Clock,
                  title: "24/7 Support",
                  desc: "Always here when you need us",
                },
              ].map((item, idx) => (
                <div key={idx} className="flex flex-col items-center">
                  <div className="w-18 h-18 mb-4 rounded-full bg-accent/10 flex items-center justify-center">
                    <item.icon className="w-12 h-12 text-blue-500" />
                  </div>
                  <h4 className="font-semibold text-lg mb-1">{item.title}</h4>
                  <p className="text-base text-muted-foreground">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <h2 className="text-3xl sm:text-4xl pt-20 font-extrabold mb-4 text-gray-900">
            AdvueQshop Order Tracking — Transparent, Secure, and Reliable
          </h2>

         
        </section>

      </div>
     
    </ShopLayout>
  )
}
const faqs = [
  {
    q: "How can I track my order status?",
    a: "Enter your Order ID and registered email address in the tracking section to view real-time updates on your shipment."
  },
  {
    q: "Where can I find my Order ID?",
    a: "Your Order ID is available in the order confirmation email sent to your registered email address after placing the order."
  },
  {
    q: "Is it possible to cancel my order?",
    a: "Yes, you may request cancellation if the order has not yet been dispatched or delivered. Cancellation eligibility depends on the current order status."
  },
  {
    q: "How do I confirm a UPI payment?",
    a: "If you completed payment via UPI, please upload the payment screenshot in the order tracking section for verification."
  },
  {
    q: "What should I do if my payment is pending?",
    a: "If your payment is marked as pending, you can complete the payment again using the provided UPI option to avoid delivery delays."
  },
  {
    q: "How long does delivery usually take?",
    a: "Delivery timelines vary based on your location and courier service. Estimated delivery dates will be shown in the tracking section."
  },
  {
    q: "Who can I contact for further support?",
    a: "For any additional assistance, please reach out through the support section or raise a ticket from your order tracking page."
  },
];



// Helper Components
export function OrderDetail({ label, value, highlight = false }) {
  return (
    <div>
      <p className="text-sm text-muted-foreground mb-1.5">{label}</p>

      <p
        className={cn(
          "font-semibold",
          highlight ? "text-accent/90 text-xl" : "text-foreground/90"
        )}
      >
        {value}
      </p>
    </div>
  );
}

export function StatusBadge({ status }) {
  const statusStyles = {
    NEW: "bg-blue-100 text-blue-700 border-blue-300",
    PAID: "bg-emerald-100 text-emerald-700 border-emerald-300",
    CONFIRMED: "bg-accent/10 text-accent border-accent/20",
    OUT_FOR_DELIVERY: "bg-amber-100 text-amber-700 border-amber-300",
    COMPLETED: "bg-emerald-100 text-emerald-700 border-emerald-300",
    CANCELLED: "bg-red-100 text-red-700 border-red-300",
    REFUNDED: "bg-gray-100 text-gray-700 border-gray-300",
  };

  return (
    <span
      className={cn(
        "inline-flex px-3 py-1.5 rounded-full text-sm font-medium border",
        statusStyles[status] || "bg-muted text-muted-foreground border-border"
      )}
    >
      {status.replace(/_/g, " ")}
    </span>
  );
}


function FAQSection() {
  const [openIndex, setOpenIndex] = useState(null);

  const toggle = (idx) => {
    setOpenIndex(openIndex === idx ? null : idx);
  };

  return (
    <section className=" pb-20">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="mb-12 text-center">
          <h2 className="text-balance text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="space-y-3">
          {faqs.map((item, idx) => (
            <div
              key={idx}
              className="overflow-hidden rounded-xl border border-border bg-card shadow-sm transition-all"
            >
              <button
                onClick={() => toggle(idx)}
                className="flex w-full items-center justify-between p-5 text-left transition-colors hover:bg-muted/50"
              >
                <span className="pr-4 text-base font-medium text-foreground sm:text-lg">
                  {item.q}
                </span>
                <ChevronDown
                  className={cn(
                    "h-5 w-5 shrink-0 text-muted-foreground transition-transform duration-200",
                    openIndex === idx && "rotate-180 text-primary"
                  )}
                />
              </button>

              {openIndex === idx && (
                <div className="border-t border-border bg-muted/30 px-5 py-4">
                  <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                    {item.a}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
