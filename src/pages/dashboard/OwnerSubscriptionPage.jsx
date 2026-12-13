import { Button } from "@/components/ui/button"
import { useEffect, useState } from "react"
import api from "@/lib/axios"
import PricingSection from "@/components/ownerdashboard/PricingSection"
import { generateInvoicePDF } from "@/components/ownerdashboard/generateInvoice"
import HelpAssistant from "../ai/HelpAssistant"
import useOwnerSubscriptionT from "@/components/TranslateOwner/useOwnerSubscriptionT"
import DashboardLoader from "@/components/ownerdashboard/DashboardLoader"

const PLAN_META = {
  GROWTH: {
    // Same price as the plans section and the server (GROWTH is 299 a month)
    amount: 299,
    billingCycle: "1 Month",
    features: [
      "Unlimited Products",
      "QR Orders",
      "UPI & COD",
      "Advanced Analytics",
    ],
  },
}




const getStatusClass = (status) => {
  switch (status?.toUpperCase()) {
    case "SUCCESS":
    case "PAID":
      return "text-green-600 bg-green-50"

    case "PENDING":
      return "text-yellow-600 bg-yellow-50"

    case "FAILED":
    case "CANCELLED":
      return "text-red-600 bg-red-50"

    default:
      return "text-gray-600 bg-gray-100"
  }
}


export default function OwnerSubscriptionPage() {
  const T = useOwnerSubscriptionT();
  const [currentPlan, setCurrentPlan] = useState(null)
  const [billingHistory, setBillingHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [processingPlan, setProcessingPlan] = useState(null)

  const [shop, setShop] = useState(null)
  const ITEMS_PER_PAGE = 5;

  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = Math.ceil(billingHistory.length / ITEMS_PER_PAGE);

  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;

  const currentItems = billingHistory.slice(startIndex, endIndex);



  const shopId = localStorage.getItem("shopCode")

  const calculateBillingCycle = (startDate, expiryDate) => {
    if (!startDate || !expiryDate) return "-"

    const start = new Date(startDate)
    const end = new Date(expiryDate)

    if (isNaN(start) || isNaN(end)) return "-"

    let months =
      (end.getFullYear() - start.getFullYear()) * 12 +
      (end.getMonth() - start.getMonth())

    // If expiry day is greater, count partial month as full
    if (end.getDate() > start.getDate()) {
      months += 1
    }

    if (months >= 12) {
      const years = Math.floor(months / 12)
      return years === 1 ? "1 Year" : `${years} Years`
    }

    return months === 1 ? "1 Month" : `${months} Months`
  }
  const calculateDueStatus = (expiryDate) => {
    if (!expiryDate) return "-"

    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const expiry = new Date(expiryDate)
    expiry.setHours(0, 0, 0, 0)

    if (isNaN(expiry)) return "-"

    const diffTime = expiry - today
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

    if (diffDays < 0) return "Expired"
    if (diffDays === 0) return "Due Today"
    if (diffDays === 1) return "Due in 1 day"

    return `Due in ${diffDays} days`
  }


  useEffect(() => {
    // No saved shop code: there is nothing to load, so do not stay on the loader
    if (!shopId) {
      setLoading(false)
      return
    }

    const fetchSubscription = async () => {
      try {
        const res = await api.get("/owner/subscription", { params: { shopId } })
        setCurrentPlan({
          name: res.data.plan.toUpperCase(),
          status: res.data.status,
          startDate: formatDate(res.data.startDate),
          expiryDate: formatDate(res.data.expiryDate),
          billingCycle: calculateBillingCycle(
            res.data.startDate,
            res.data.expiryDate
          ),
          dueDate: calculateDueStatus(res.data.expiryDate),
        })


      } catch (err) {
        console.error("Subscription fetch failed", err)
      } finally {
        setLoading(false)
      }
    }

    fetchSubscription()
  }, [shopId])



  const formatDate = (d) => {
    if (!d) return "-"

    // Trim microseconds → milliseconds
    const safeDate = d.includes(".")
      ? d.substring(0, d.indexOf(".") + 4)
      : d

    return new Date(safeDate).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
  }



  const formatDateTime = (d) => {
    if (!d) return "-"

    // Convert microseconds → milliseconds (JS safe)
    const safeDate = d.includes(".")
      ? d.substring(0, d.indexOf(".") + 4)
      : d

    return new Date(safeDate).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    })
  }



  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await api.get("/owner/billing-history")
        setBillingHistory(res.data)

        const r = await api.get("/owner/shop")


        setShop(r.data)
      } catch (err) {
        console.error("Billing history failed", err)
      }
    }

    fetchHistory()
  }, [])

  const handlePayment = async (planName) => {
    try {
      setProcessingPlan(planName)

      const res = await api.post(
        `/owner/subscription/pay?plan=${planName.toUpperCase()}`
      )

      window.location.href = res.data.payment_url
    } catch (err) {
      console.error("Payment initiation failed", err)
      alert("Failed to start payment")
      setProcessingPlan(null)
    }
  }


  useEffect(() => {
    const params = new URLSearchParams(window.location.search)

    if (params.get("success") === "true") {
      alert("Payment successful")
    }

    if (params.get("success") === "false") {
      alert("Payment verification failed ")
    }
  }, [])


  const isFreeTrial = currentPlan?.name === "FREE_TRIAL"

  const latestSuccessInvoice = billingHistory
    ?.filter(b => b.status === "SUCCESS")
    ?.sort((a, b) => new Date(b.date) - new Date(a.date))[0];


  if (loading) {
    return <DashboardLoader />
  }

  return (
    <div className="min-h-screen bg-gray-50">

      <main className="mx-auto max-w-7xl px-6 py-10 space-y-12">

        {/* ================= CURRENT PLAN ================= */}
        <section className="no-lift relative overflow-hidden rounded-3xl bg-white p-8 shadow-lg border border-gray-100">

          {/* subtle gradient accent */}
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500" />

          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                {T.currentSubscription}
              </h2>
              <p className="text-sm text-gray-500">
                {T.managePlan}
              </p>
            </div>

            <span className="inline-flex items-center gap-2 rounded-full bg-green-100 px-4 py-1.5 text-xs font-semibold text-green-700">
              ● {currentPlan?.status}
            </span>
          </div>

          {/* DETAILS GRID */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { label: T.plan, value: currentPlan?.name },
              { label: T.startDate, value: currentPlan?.startDate },
              { label: T.expiryDate, value: currentPlan?.expiryDate },
              { label: T.paymentMethod, value: "Razorpay" },
              { label: T.billingCycle, value: currentPlan?.billingCycle },
              { label: T.balanceDue, value: currentPlan?.dueDate },
            ].map((item) => (
              <div key={item.label} className="rounded-2xl bg-gray-50 p-4">
                <p className="text-xs uppercase tracking-wide text-gray-500">
                  {item.label}
                </p>
                <p className="mt-1 font-semibold text-gray-900">
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          {/* FEATURES */}
          <div className="mt-6">
            {/* <p className="text-xs uppercase tracking-wide text-gray-500 mb-3">
              Included Features
            </p> */}
            <ul className="flex flex-wrap gap-2">
              {PLAN_META[currentPlan?.name]?.features.map((f) => (
                <li
                  key={f}
                  className="rounded-full bg-gray-100 px-4 py-1.5 text-xs font-medium"
                >
                  ✓ {f}
                </li>
              ))}
            </ul>
          </div>

          {/* ACTIONS */}
          <div className="mt-8 flex flex-wrap gap-3">
            <Button
              onClick={() => {
                // The free trial is not something to pay for: take the owner to the plans to choose one
                if (isFreeTrial) {
                  document.getElementById("plans")?.scrollIntoView?.({ behavior: "smooth" })
                  return
                }
                handlePayment(currentPlan?.name)
              }}
              disabled={!currentPlan || loading}
            >
              {isFreeTrial ? T.upgrade : T.renew}
            </Button>

            <Button
              variant="outline"
              disabled={!shop || !currentPlan || !latestSuccessInvoice}
              onClick={() =>
                generateInvoicePDF({
                  shop,
                  plan: currentPlan,
                  invoice: latestSuccessInvoice,
                })
              }
            >
              {T.downloadInvoice}
            </Button>



            {/* {!isFreeTrial && (
              <Button
                variant="outline"
                onClick={() =>
                  generateInvoicePDF({
                    shop,
                    plan: currentPlan,
                    invoice: billingHistory[0], // latest invoice
                  })
                }
              >
                Download Invoice
              </Button>

            )} */}

          </div>
        </section>


        {/* ================= AVAILABLE PLANS ================= */}
        <section>
          <PricingSection
            currentPlanName={currentPlan?.name?.toLowerCase()}
            onPay={handlePayment}
            processingPlan={processingPlan}
            loading={loading}
          />
          {processingPlan && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/80 backdrop-blur-sm">
              <div className="flex flex-col items-center gap-4">

                {/* Spinner */}
                <div className="h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>

                <p className="text-lg font-semibold text-gray-700">
                  {T.redirectingPayment}
                </p>

                <p className="text-sm text-gray-500">
                  {T.dontRefresh}
                </p>
              </div>
            </div>
          )}

        </section>


        {/* ================= BILLING HISTORY ================= */}
        <section className="no-lift rounded-3xl bg-white p-8 shadow-lg border border-gray-100">
          <h2 className="mb-6 text-xl font-bold text-gray-900">
            {T.billingHistory}
          </h2>

          <div className="overflow-x-auto">
            <table className="w-full text-sm border-separate border-spacing-y-3">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-gray-500">
                  <th className="p-3">{T.invoice}</th>
                  <th className="p-3">{T.date}</th>
                  <th className="p-3">{T.time}</th>
                  <th className="p-3">{T.planColumn}</th>
                  <th className="p-3">{T.amount}</th>
                  <th className="p-3">{T.payment}</th>
                  <th className="p-3">{T.status}</th>
                </tr>
              </thead>

              <tbody>
                {currentItems.map((b) => (
                  <tr
                    key={b.invoice}
                    className="bg-gray-50 hover:bg-white  transition rounded-2xl"
                  >
                    <td className="p-3 font-medium">{b.invoice}</td>
                    <td className="p-3">{formatDateTime(b.date).split(",")[0]}</td>
                    <td className="p-3">{formatDateTime(b.date).split(",")[1]}</td>
                    <td className="p-3 font-medium">{b.plan}</td>
                    <td className="p-3 font-semibold">₹{b.amount}</td>
                    <td className="p-3">{b.payment}</td>
                    <td className="p-3">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusClass(
                          b.status
                        )}`}
                      >
                        {b.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
              <p className="text-sm text-gray-500">
                {T.page} {currentPage} {T.of} {totalPages || 1}
              </p>

              <div className="flex items-center gap-2">
                <button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => p - 1)}
                  className={`px-3 py-1.5 rounded-xl text-sm font-medium border 
        ${currentPage === 1
                      ? "cursor-not-allowed bg-gray-100 text-gray-400"
                      : "bg-white hover:bg-gray-50 text-gray-700"}`}
                >
                  {T.prev}
                </button>

                <div className="hidden sm:flex gap-1.5">
                  {[...Array(totalPages)].map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setCurrentPage(i + 1)}
                      className={`w-8 h-8 rounded-xl text-sm font-medium border flex items-center justify-center
            ${currentPage === i + 1
                          ? "bg-orange-500 text-white border-orange-500"
                          : "bg-white hover:bg-gray-50 text-gray-700"}`}
                    >
                      {i + 1}
                    </button>
                  ))}
                </div>

                <button
                  disabled={currentPage === totalPages || totalPages === 0}
                  onClick={() => setCurrentPage((p) => p + 1)}
                  className={`px-3 py-1.5 rounded-xl text-sm font-medium border 
        ${currentPage === totalPages || totalPages === 0
                      ? "cursor-not-allowed bg-gray-100 text-gray-400"
                      : "bg-white hover:bg-gray-50 text-gray-700"}`}
                >
                  {T.next}
                </button>
              </div>
            </div>

          </div>
        </section>

<HelpAssistant />

      </main>

      <footer className="py-4 text-center text-xs text-gray-500">
        © Copyright 2025. All Rights Reserved by{" "}
        <span className="font-semibold text-gray-800">Qshopn</span>
      </footer>

    </div>
  )
}
