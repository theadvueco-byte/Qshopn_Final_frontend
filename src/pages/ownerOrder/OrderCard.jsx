import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import api from "@/lib/axios"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "react-hot-toast"
import useOwnerOrdersT from "@/components/TranslateOwner/useOwnerOrdersT"

// Status badge
function StatusBadge({ status }) {
  const T = useOwnerOrdersT()
  const statusMap = {
    new: "bg-gray-100 text-gray-700",              // newly created
    paid: "bg-blue-100 text-blue-700",             // payment done
    payment_verified: "bg-yellow-100 text-yellow-700", // verifying payment
    confirmed: "bg-cyan-100 text-cyan-700",        // order confirmed
    out_for_delivery: "bg-orange-100 text-orange-700", // on the way
    completed: "bg-green-100 text-green-700",      // success
    cancelled: "bg-red-100 text-red-700",          // failed
    refunded: "bg-purple-100 text-purple-700",       // refund flow
  }

  return (
    <span
      className={`px-3 py-1 rounded-full text-xs font-medium ${statusMap[status?.toLowerCase()] || "bg-gray-100 text-gray-700"
        }`}
    >
      {T.statusT(status)}
    </span>
  )
}

// Allowed status flow
const ORDER_FLOW = {
  new: ["cancelled", "out_for_delivery"], // COD support
  paid: ["payment_verified", "cancelled"],
  confirmed: ["out_for_delivery", "cancelled"], // ✅ fix typo
  out_for_delivery: ["completed"],
  completed: [],
  cancelled: [],
}

const REFUND_ALLOWED = ["paid", "confirmed", "completed"]

export default function OrderCard({ order, updateOrderStatus }) {
  const T = useOwnerOrdersT()
  const [expanded, setExpanded] = useState(false)
  const [details, setDetails] = useState(null)
  const [loading, setLoading] = useState(false)

  // Cancel dialog
  const [cancelOpen, setCancelOpen] = useState(false)
  const [cancelReason, setCancelReason] = useState("")
  const [cancelLoading, setCancelLoading] = useState(false)
  const [statusLoading, setStatusLoading] = useState(false)
  const [refundTicket, setRefundTicket] = useState(null)

  const shopCode = localStorage.getItem("shopCode")

  // Status change handler

  const orderId = order.orderId || order.id
  const shopName = sessionStorage.getItem("shopName") || "Shop"

  // Fetch full details
  const fetchOrderDetails = async () => {
    try {
      setLoading(true)
      const res = await api.get(`/owner/orders/${orderId}`)
      setDetails(res.data)
    } catch (err) {
      console.error("Failed to fetch order details", err)
    } finally {
      setLoading(false)
    }
  }

  const fetchRefundTicket = async () => {
    try {
      const res = await api.get(`/api/owner/support/${shopCode}`)

      const tickets = res.data || []

      const matchedTicket = tickets.find(
        (t) =>
          t.type === "REFUND" &&
          String(t.complainOrder) === String(orderId) &&
          t.status === "OPEN"
      )

      setRefundTicket(matchedTicket || null)
    } catch (err) {
      console.error("Failed to fetch refund tickets", err)
    }
  }

  useEffect(() => {
    fetchRefundTicket()
  }, [orderId])



  const handleApproveRefund = async () => {
    try {
      setStatusLoading(true)

      await api.patch(
        `/api/owner/support/${refundTicket.id}/approve`,
        "Refund approved. Amount will be sent to your UPI within 24 hours",
        {
          headers: { "Content-Type": "text/plain" },
        }
      )

      await updateOrderStatus(orderId, "refunded")

      setRefundTicket(null) // 🔥 hide buttons

      toast.success(T.approveRefund)
    } catch (err) {
      toast.error(T.failedToApproveRefund)
    } finally {
      setStatusLoading(false)
    }
  }

  const handleRejectRefund = async () => {
    try {
      setStatusLoading(true)

      await api.patch(
        `/api/owner/support/${refundTicket.id}/reject?responseMessage=Refund rejected`
      )

      setRefundTicket(null)

      toast.success(T.rejectRefund)
    } catch (err) {
      toast.error(T.failedToRejectRefund)
    } finally {
      setStatusLoading(false)
    }
  }

  useEffect(() => {
    setExpanded(false)
    setDetails(null)
  }, [orderId])

  const toggleDetails = () => {
    if (!expanded && !details) fetchOrderDetails()
    setExpanded(!expanded)
  }

  const o = details ?? order

  const normalizedOrder = {
    orderId: o.orderId ?? o.id,
    totalAmount: o.totalAmount ?? o.total ?? 0,
    subTotal: o.subTotal ?? o.subtotal ?? 0,
    deliveryCharge: o.deliveryCharge ?? 0,
    orderDiscount: o.orderDiscount ?? 0,
    status: o.status?.toLowerCase(),
    paymentMode: o.paymentMode?.toLowerCase(),
    createdAt: o.createdAt,
    customerName: o.customerName ?? o.customer?.name ?? "-",
    customerPhone: o.customerPhone ?? o.customer?.phone ?? "-",
    customerEmail: o.customerEmail ?? "-",
    deliveryAddress: o.deliveryAddress ?? o.customer?.address ?? "-",
    items: o.items ?? [],
    paymentScreenshotUrl: o.paymentScreenshotUrl,
  }

  const status = (normalizedOrder.status || "").toLowerCase()

  const paymentMode = normalizedOrder.paymentMode

  // WhatsApp link
  const message = `Hello ${normalizedOrder.customerName},\nThis is ${shopName} regarding your order ${orderId}.\nCurrent status: ${status?.toUpperCase()}`
  const whatsappLink = `https://wa.me/91${normalizedOrder.customerPhone.replace(
    /\D/g,
    ""
  )}?text=${encodeURIComponent(message)}`

  // Cancel handler
  const handleCancelOrder = async () => {
    if (!cancelReason.trim()) return
    try {
      setCancelLoading(true)
      await updateOrderStatus(orderId, "cancelled", cancelReason)
      toast.success(T.orderCancelledSuccessfully)
      setCancelOpen(false)
      setCancelReason("")
    } catch (err) {
      toast.error(T.failedToCancelOrder)
    } finally {
      setCancelLoading(false)
    }
  }

  const handleStatusChange = async (nextStatus) => {
    try {
      setStatusLoading(true)
      await updateOrderStatus(orderId, nextStatus)
     toast.success(T.orderStatusUpdated(T.statusT(nextStatus)))
    } catch (err) {
      console.error("ERROR to hansdle status change:", err)
      toast.error(T.failedToUpdateStatus)
    } finally {
      setStatusLoading(false)
    }
  }

  // const showButtons = status !== "payment_verified" // hide buttons for Payment Verified
  const STATUS_COLORS = {
    paid: "bg-blue-100 text-blue-700",
    payment_verified: "bg-yellow-100 text-yellow-700",
    confirmed: "bg-indigo-100 text-indigo-700", // matches StatusBadge
    out_for_delivery: "bg-indigo-100 text-indigo-700",
    completed: "bg-green-100 text-green-700",
    cancelled: "bg-red-100 text-red-700",
    refunded: "bg-purple-100 text-purple-700",
  }


  return (
    <div className="w-full rounded-2xl border border-gray-100 bg-white shadow-sm hover:shadow-md transition-shadow">

      {/* HEADER */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(220px,1.5fr)_110px_100px_170px_140px_auto] items-start lg:items-center gap-4 p-5">

        {/* 1. Customer Info */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex-shrink-0">
            <div className="h-10 w-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-semibold">
              {normalizedOrder.customerName[0].toUpperCase()}
            </div>
          </div>

          <div className="min-w-0">
            <p className="text-base font-semibold text-gray-900 truncate">
              {normalizedOrder.customerName}
            </p>

            <p className="text-sm text-gray-500 mt-0.5">
              <a
                href={`https://wa.me/91${normalizedOrder.customerPhone.replace(/\D/g, "")}?text=${encodeURIComponent(
                  `Hello ${normalizedOrder.customerName}, your order #${normalizedOrder.orderId} status is ${normalizedOrder.status}.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-green-600 font-medium hover:text-green-700 hover:underline transition"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-4 w-4 shrink-0"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M20.52 3.48A11.92 11.92 0 0012 .03C5.37.03.03 5.37.03 12c0 2.11.55 4.07 1.52 5.79L0 24l6.33-1.57A11.91 11.91 0 0012 24c6.63 0 11.97-5.34 11.97-12 0-3.2-1.25-6.2-3.45-8.52zM12 21c-1.88 0-3.64-.51-5.17-1.39l-.37-.22-3.76.94.99-3.66-.24-.38A9 9 0 013 12c0-5 4-9 9-9 4.25 0 7.83 3 8.77 7h0a8.93 8.93 0 01-3.44 7.84A8.96 8.96 0 0112 21zm5.3-7.06c-.23-.12-1.34-.66-1.54-.73-.2-.08-.34-.12-.49.12s-.56.73-.69.88c-.13.15-.26.17-.48.06-.23-.12-1-.37-1.91-1.18-.71-.63-1.19-1.42-1.33-1.65-.14-.23-.02-.35.1-.47.1-.1.23-.26.34-.39.11-.13.15-.22.23-.37.08-.15.04-.28-.02-.39-.06-.12-.49-1.17-.67-1.6-.17-.42-.34-.37-.48-.38-.12 0-.26-.01-.39-.01s-.37.05-.56.28c-.19.22-.73.72-.73 1.75s.75 2.03.85 2.17c.1.14 1.45 2.2 3.5 3.09 2.05.88 2.05.59 2.43.55.38-.05 1.34-.54 1.53-1.06.19-.52.19-.97.13-1.06-.06-.09-.2-.14-.43-.26z" />
                </svg>
                {normalizedOrder.customerPhone}
              </a>
            </p>
          </div>
        </div>

        {/* 2. Total Amount */}
        <div className="text-base font-semibold text-gray-900 lg:text-right">
          ₹{normalizedOrder.totalAmount.toLocaleString()}
        </div>

        {/* 3. Payment Mode */}
        <div className="lg:flex lg:justify-center">
          <span className="inline-block px-3 py-1 text-xs font-semibold rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
            {paymentMode?.toUpperCase()}
          </span>
        </div>

        {/* 4. Order Date */}
        <div className="text-xs text-gray-500">
          {new Date(normalizedOrder.createdAt).toLocaleString()}
        </div>

        {/* 5. Status Badge */}
        <div className="lg:flex lg:justify-center">
          <StatusBadge status={status} />
        </div>

        {/* 6. Details Toggle */}
        <div className="flex justify-end">
          <Button size="sm" variant="secondary" onClick={toggleDetails}>
            {expanded ? T.collapse : T.details}
          </Button>
        </div>
      </div>



      {/* DETAILS */}
      {expanded && (
        <div className="border-t border-gray-100 bg-gray-50/70 p-5 rounded-b-2xl space-y-6 text-sm text-gray-700">
          {loading && <p className="text-center">{T.loadingOrders}</p>}

          {!loading && (
            <>
              {/* ORDER + CUSTOMER INFO */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Order Info */}
                <div className="rounded-xl border bg-white p-4 shadow-sm space-y-4">
                  <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
                    {T.orderDetails}
                  </h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-500">{T.orderId}</span>
                      <span className="font-medium text-gray-900">{orderId}</span>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-gray-500">{T.status}</span>
                      <StatusBadge status={status} />
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-gray-500">{T.paymentMode}</span>
                      <span className="font-medium text-gray-900">{paymentMode?.toUpperCase()}</span>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-gray-500">{T.orderedAt}</span>
                      <span className="font-medium text-gray-900">
                        {new Date(normalizedOrder.createdAt).toLocaleString()}
                      </span>
                    </div>

                    {o.cancelledBy && (
                      <div className="flex justify-between items-center text-red-600">
                        <span>{T.cancelledBy}</span>
                        <span>{o.cancelledBy}</span>
                      </div>
                    )}
                    {o.cancelReason && (
                      <div className="flex justify-between items-center text-red-600">
                        <span>{T.reasonCancellation}</span>
                        <span>{o.cancelReason}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Customer Info */}
                <div className="rounded-xl border bg-white p-4 shadow-sm space-y-3">
                  <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
                    {T.customerDetails}
                  </h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-500">{T.name}</span>
                      <span className="font-medium text-gray-900">
                        {normalizedOrder.customerName}
                      </span>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-gray-500">{T.phone}</span>
                      <span className="font-medium text-gray-900">
                        {normalizedOrder.customerPhone}
                      </span>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-gray-500">{T.email}</span>
                      <a
                        href={`mailto:${normalizedOrder.customerEmail}`}
                        className="font-medium text-gray-900 truncate max-w-[200px] hover:underline"
                        title={normalizedOrder.customerEmail} // shows full email on hover
                      >
                        {normalizedOrder?.customerEmail?.toLowerCase() ?? "No email"}
                      </a>
                    </div>

                    <div className="pt-2 border-t">
                      <span className="block text-gray-500 mb-1">{T.deliveryAddress}</span>
                      <p className="text-gray-900 leading-relaxed">
                        {normalizedOrder.deliveryAddress}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* PRICE SUMMARY */}
              <div className="rounded-lg border bg-white p-4">
                <h4 className="font-semibold text-gray-900 mb-3">{T.priceSummary}</h4>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>{T.subtotal}</span>
                    <span>₹{normalizedOrder.subTotal}</span>
                  </div>
                  <div className="flex justify-between text-green-600">
                    <span>{T.discount}</span>
                    <span>- ₹{normalizedOrder.orderDiscount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>{T.deliveryCharge}</span>
                    <span>₹{normalizedOrder.deliveryCharge}</span>
                  </div>
                  <div className="flex justify-between font-semibold text-lg border-t pt-2">
                    <span>{T.total}</span>
                    <span>₹{normalizedOrder.totalAmount}</span>
                  </div>
                </div>
              </div>

              {/* PAYMENT SCREENSHOT */}
              {/* PAYMENT SECTION */}
              <div className="mt-4">
                {["paid", "payment_verified", "confirmed", "out_for_delivery", "completed", "refunded"].includes(status) &&
                  normalizedOrder.paymentScreenshotUrl ? (
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-2">
                      {T.paymentScreenshot}
                    </h4>

                    <Dialog>
                      <DialogTrigger asChild>
                        <button className="px-4 py-2 text-sm font-medium rounded-lg bg-indigo-100 text-indigo-700 hover:bg-indigo-200 transition">
                          {T.viewScreenshot}
                        </button>
                      </DialogTrigger>

                      <DialogContent className="max-w-xl">
                        <DialogHeader>
                          <DialogTitle>{T.paymentScreenshot}</DialogTitle>
                        </DialogHeader>

                        <div className="flex justify-center">
                          <img
                            src={`${normalizedOrder.paymentScreenshotUrl}`}
                            alt={T.paymentScreenshot}
                            className="max-h-[70vh] w-auto rounded border object-contain"
                          />
                        </div>

                        <a
                          href={`${normalizedOrder.paymentScreenshotUrl}`}
                          download
                          className="text-sm text-blue-600 underline mt-2 inline-block"
                        >
                          {T.downloadImage}
                        </a>
                      </DialogContent>
                    </Dialog>
                  </div>
                ) : status === "new" && paymentMode === "upi" ? (
                  <p className="text-sm pl-4 text-red-500 italic">
                    {T.paymentPendingUPI}
                  </p>
                ) : null}
              </div>



              {/* PRODUCTS */}
              <div>
                <h4 className="font-semibold text-gray-900 mb-3">{T.products}</h4>
                <div className="overflow-x-auto rounded-lg border bg-white">
                  <table className="min-w-full text-sm">
                    <thead className="bg-gray-100">
                      <tr>
                        <th className="px-4 py-2 text-left">{T.product}</th>
                        <th className="px-4 py-2 text-right">{T.price}</th>
                        <th className="px-4 py-2 text-center">{T.qty}</th>
                        <th className="px-4 py-2 text-right">{T.total}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {(normalizedOrder.items || []).map((item, idx) => (
                        <tr key={idx}>
                          <td className="px-4 py-2 flex items-center gap-3">
                            {item.productName}
                          </td>
                          <td className="px-4 py-2 text-right">₹{item.unitPrice}</td>
                          <td className="px-4 py-2 text-center">{item.quantity}</td>
                          <td className="px-4 py-2 text-right font-medium">
                            ₹{item.totalPrice}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* ACTION BUTTONS */}
              <div className="mt-4 flex flex-wrap gap-2 items-center">
                {(ORDER_FLOW[status] || []).map((nextStatus) => {
                  if (nextStatus === "cancelled") {
                    return (
                      <Dialog key={nextStatus} open={cancelOpen} onOpenChange={setCancelOpen}>
                        <DialogTrigger asChild>
                          <button
                            type="button"
                            disabled={cancelLoading || statusLoading}
                            className={`px-4 py-2 text-sm font-semibold rounded-lg border-2 border-red-500 bg-red-100 text-red-700 hover:bg-red-200 hover:text-red-800 transition ${cancelLoading ? "opacity-50 cursor-not-allowed" : ""}`}
                          >
                            {cancelLoading ? `${T.cancelling}...` : `${T.cancelOrder}`}
                          </button>
                        </DialogTrigger>

                        <DialogContent className="max-w-md">
                          <DialogHeader>
                            <DialogTitle>{T.cancelOrder}</DialogTitle>
                          </DialogHeader>
                          <div className="space-y-3">
                            <Textarea
                              placeholder={T.reasonCancellation}
                              value={cancelReason}
                              onChange={(e) => setCancelReason(e.target.value)}
                            />
                            <div className="flex justify-end gap-2 pt-2">
                              <Button variant="outline" onClick={() => setCancelOpen(false)}>
                                {T.close}
                              </Button>
                              <Button
                                variant="destructive"
                                disabled={!cancelReason.trim() || cancelLoading}
                                onClick={handleCancelOrder}
                              >
                                {cancelLoading ? `${T.cancelling}...` : `${T.confirmCancel}`}
                              </Button>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>
                    )
                  }
                  // A UPI order can leave for delivery only after its payment has been verified
                  // (verifying moves the order to "confirmed")
                  const isBlockedUPI =
                    nextStatus === "out_for_delivery" &&
                    paymentMode === "upi" &&
                    !["confirmed", "out_for_delivery", "completed"].includes(status)
                  // Other statuses
                  return (
                    <button
                      key={nextStatus}
                      disabled={statusLoading || isBlockedUPI}
                      onClick={() => !isBlockedUPI && handleStatusChange(nextStatus)}
                      className={`px-4 py-2 text-sm font-semibold rounded-lg border-2 border-gray-300
                          ${isBlockedUPI ? "opacity-50 cursor-not-allowed" : ""}
                        ${STATUS_COLORS[nextStatus] || "bg-gray-100 text-gray-700"} hover:opacity-80 transition ${statusLoading ? "opacity-50 cursor-not-allowed" : ""}`}
                    >

                      {isBlockedUPI ? "Payment Pending" : statusLoading ? T.updating : T.statusT(nextStatus)}
                    </button>
                  )
                })}

                {/* Optional note for Payment Verified */}
                {status === "confirmed" && (
                  <p className="text-sm text-gray-500 mt-2">
                    {T.paymentConfirmedNote}
                  </p>
                )}

                {refundTicket && (
                  <div className="flex gap-2">
                    <button
                      onClick={handleApproveRefund}
                      disabled={statusLoading}
                      className="px-4 py-2 text-sm font-semibold rounded-lg bg-green-100 text-green-700 border border-green-300 hover:bg-green-200"
                    >
                      {statusLoading ? `${T.processing}...` : `${T.approveRefund}`}
                    </button>

                    <button
                      onClick={handleRejectRefund}
                      disabled={statusLoading}
                      className="px-4 py-2 text-sm font-semibold rounded-lg bg-red-100 text-red-700 border border-red-300 hover:bg-red-200"
                    >
                      {T.rejectRefund}
                    </button>
                  </div>
                )}
              </div>



            </>
          )}
        </div>
      )}
    </div>
  )
}
