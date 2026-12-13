import DashboardLoader from "@/components/ownerdashboard/DashboardLoader"
import { useEffect, useState } from "react"
import { useParams } from "react-router-dom"
import api from "@/lib/axios"
import { set } from "date-fns"
import { LocationEditIcon, MapPinHouse } from "lucide-react"


export default function ShopDetails() {
  const { shopCode } = useParams()

  const [shop, setShop] = useState(null)
  const [subscription, setSubscription] = useState(null)
  const [limits, setLimits] = useState(null)
  const [billing, setBilling] = useState([])
  const [loading, setLoading] = useState(true)
  const [showBillingModal, setShowBillingModal] = useState(false)

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [
          shopRes,
          subRes,
          limitsRes,
          billingRes,
        ] = await Promise.all([
          api.get(`/admin/shop/details/${shopCode}`),
          api.get(`/admin/shops/${shopCode}/subscription/overview`),
          api.get(`/admin/shops/${shopCode}/limits`),
          api.get(`/admin/shop/${shopCode}/billing/history`),
        ])

        setShop(shopRes.data)
        setSubscription(subRes.data)
        setLimits(limitsRes.data)
        setBilling(billingRes.data)
      } catch (err) {
        console.error("Failed to load shop details", err)
      } finally {
        setLoading(false)
      }
    }

    fetchAll()
  }, [shopCode])

  const formatLimit = (limit) => {
    if (!limit) return "0"

    // Treat very large values as Unlimited
    if (limit >= 2147483000) return "Unlimited"

    if (limit >= 1000) {
      return `${Math.floor(limit / 1000)}k+`
    }

    return limit
  }

  const changeStatus = async active => {
    try {
      // The server's address is /admin/{shopCode}/status
      await api.patch(`/admin/${shopCode}/status`, null, {
        params: { active },
      })

      // Show the new status and tell the admin it worked
      setShop(prev => ({
        ...prev,
        status: active ? "APPROVE" : "SUSPENSE",
      }))
      alert(active ? "Shop activated" : "Shop suspended")
    } catch (err) {
      console.error("Failed to update status", err)
      alert("Failed to update the shop status")
    }
  }

  const extendFreeTrial = async days => {
    try {
      await api.patch(
        `/admin/subscription/${shopCode}/extend-trial`,
        null,
        { params: { days } }
      )

      alert(`Free trial extended by ${days} days`)

      // 🔄 refresh subscription
      const subRes = await api.get(
        `/admin/shops/${shopCode}/subscription/overview`
      )
      setSubscription(subRes.data)
    } catch (err) {
      console.error("Failed to extend trial", err)
      alert("Failed to extend free trial")
    }
  }


  const formatDateTime = value => {
    if (!value) return "—"
    return new Date(value).toLocaleString()
  }

  const formatDate = date =>
    date ? new Date(date).toLocaleDateString() : "—"

  const daysLeft = date => {
    if (!date) return null
    const diff =
      new Date(date).setHours(0, 0, 0, 0) -
      new Date().setHours(0, 0, 0, 0)
    return Math.ceil(diff / (1000 * 60 * 60 * 24))
  }
  const ITEMS_PER_PAGE = 5
  const [page, setPage] = useState(1)

  const totalPages = Math.ceil(billing.length / ITEMS_PER_PAGE)

  const paginatedBilling = billing.slice(
    (page - 1) * ITEMS_PER_PAGE,
    page * ITEMS_PER_PAGE
  )
  const sortedBilling = [...billing].sort((a, b) => new Date(b.paidAt) - new Date(a.paidAt))





  if (loading) return <DashboardLoader label="Loading shop details..." />
  if (!shop) return <p>Shop not found</p>

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">
        Shop Details view – {shop.shopName.toUpperCase()}
      </h1>

      {/* SHOP INFO */}
      <Section title="Shop Information">
        <Info label="Shop Name" value={shop.shopName} />
        <Info label="Category" value={shop.category} />
        <Info label="Short Bio" value={shop.shortBio} />

        <Info label="Owner Name" value={shop.ownerName} />
        <Info
          label="Owner Email"
          value={
            <a
              className="text-blue-600 underline"
              href={`mailto:${shop.ownerEmail}`}
            >
              {shop.ownerEmail}
            </a>
          }
        />

        <Info
          label="WhatsApp"
          value={
            <a
              className="text-green-600 underline"
              target="_blank"
              rel="noopener noreferrer"
              href={`https://wa.me/91${shop.mobileNumber}`}
            >
              {shop.mobileNumber}
            </a>
          }
        />

        <Info label="Full Address" value={shop.fullAddress} />
        <Info label="City / Pincode" value={`${shop.city} - ${shop.pinCode}`} />

        <Info
          label="UPI Verified"
          value={shop.upiVerified ? "Yes" : "No"}
          highlight={shop.upiVerified}
        />
        <Info label="UPI ID" value={shop.upiId || "—"} />

        <Info label="Instagram" value={shop.instagramId} />
        <Info
          label="Shop Status"
          value={shop.status}
          highlight={shop.status === "APPROVE"}
        />
        <Info label="Created At" value={formatDateTime(shop.createdAt)} />
        <Info
          label="Geo Location"
          value={
            shop.geoLocation ? (
              <a
                href={`https://www.google.com/maps?q=${shop.geoLocation}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:underline"
              >
                <MapPinHouse size={16} className="inline-block mr-1" />
                Shop Location
              </a>
            ) : (
              "—"
            )
          }
        />
      </Section>

      {/* SUBSCRIPTION */}
      <Section title="Subscription Details">
        {subscription ? (
          <>
            <Info label="Plan" value={subscription.plan} />
            <Info label="Status" value={subscription.status} />
            <Info label="Start Date" value={formatDate(subscription.startDate)} />

            <Info
              label="Due Date"
              value={
                subscription.expiryDate
                  ? daysLeft(subscription.expiryDate) < 0
                    ? `${formatDate(subscription.expiryDate)} (Expired)`
                    : `${formatDate(subscription.expiryDate)} (${daysLeft(
                      subscription.expiryDate
                    )} days left)`
                  : "—"
              }
              highlight={daysLeft(subscription.expiryDate) <= 3}
            />


            {/* 💰 Amount */}
            <Info
              label="Amount"
              value={
                subscription.amount != null
                  ? `₹${subscription.amount}`
                  : "Not Applicable"
              }
            />

            {/* 🧾 Request Status */}
            <Info
              label="Request Status"
              value={subscription.requestStatus ?? "Not Applicable"}
            />

            {/* 🕒 Requested At */}
            <Info
              label="Requested At"
              value={formatDateTime(subscription.requestedAt)}
            />

            {/* ✅ Approved At */}
            <Info
              label="Approved At"
              value={formatDateTime(subscription.approvedAt)}
            />
            {subscription.plan === "FREE_TRIAL" && (
              <div className="col-span-1 md:col-span-2 mt-4 flex gap-3">
                <button
                  onClick={() => extendFreeTrial(7)}
                  className="px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700"
                >
                  Extend Free Trial (7 Days)
                </button>

                <button
                  onClick={() => extendFreeTrial(14)}
                  className="px-4 py-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700"
                >
                  Extend Free Trial (14 Days)
                </button>
              </div>
            )}

          </>
        ) : (
          <p className="text-sm text-gray-500">
            No active subscription
          </p>
        )}
      </Section>

      {/* LIMITS */}
      <Section title="Usage Limits">
        <Info
          label="Products"
          value={`${limits.products.used} / ${formatLimit(limits.products.limit)}`}
        />
        <Info
          label="Categories"
          value={`${limits.categories.used} / ${formatLimit(limits.categories.limit)}`}
        />
        <Info
          label="Monthly Orders"
          value={`${limits.monthlyOrders.used} / ${formatLimit(limits.monthlyOrders.limit)}`}
        />
        <Info
          label="Overall Orders"
          value={`${limits.overallOrders.used}`}
        />
      </Section>

      {/* BILLING */}
      <Section title="Billing History" fullWidth>
        {billing.length === 0 ? (
          <p className="text-sm text-gray-500">No billing history</p>
        ) : (
          <>
            <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 rounded-2xl shadow-sm overflow-hidden">

              <div className="overflow-x-auto">
                <table className="w-full text-sm">

                  <thead className="bg-gray-50 dark:bg-zinc-800 text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                    <tr>
                      <th className="px-4 py-3 text-left font-medium">Plan</th>
                      <th className="px-4 py-3 text-left font-medium">Amount</th>
                      <th className="px-4 py-3 text-left font-medium">Gateway</th>
                      <th className="px-4 py-3 text-left font-medium">Status</th>
                      <th className="px-4 py-3 text-left font-medium">Paid At</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100 dark:divide-zinc-800">
                    {paginatedBilling.map((b, i) => (
                      <tr
                        key={i}
                        className="hover:bg-gray-50 dark:hover:bg-zinc-800 transition"
                      >
                        <td className="px-4 py-4 font-semibold text-gray-800 dark:text-gray-100">
                          {b.plan}
                        </td>

                        <td className="px-4 py-4 text-gray-700 dark:text-gray-300">
                          {b.amount !== null
                            ? new Intl.NumberFormat("en-IN", {
                              style: "currency",
                              currency: "INR",
                            }).format(b.amount)
                            : "—"}
                        </td>

                        <td className="px-4 py-4 text-gray-600 dark:text-gray-400">
                          {b.paymentGateway ?? "—"}
                        </td>

                        <td className="px-4 py-4">
                          <span
                            className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold
                  ${b.status === "SUCCESS"
                                ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400"
                                : b.status === "FAILED"
                                  ? "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400"
                                  : "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-400"
                              }
                `}
                          >
                            {b.status}
                          </span>
                        </td>

                        <td className="px-4 py-4 text-gray-500 dark:text-gray-400 text-sm">
                          {b.paidAt
                            ? new Date(b.paidAt).toLocaleString("en-IN", {
                              dateStyle: "medium",
                              timeStyle: "short",
                            })
                            : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* PAGINATION */}
            <div className="flex items-center justify-between mt-6">

              {/* LEFT INFO */}
              <p className="text-sm text-gray-500">
                Page <span className="font-semibold text-gray-800">{page}</span> of{" "}
                <span className="font-semibold text-gray-800">{totalPages}</span>
              </p>

              {/* RIGHT CONTROLS */}
              <div className="flex items-center gap-2">

                {/* PREV */}
                <button
                  disabled={page === 1}
                  onClick={() => setPage(p => p - 1)}
                  className="
        px-4 py-2 text-sm font-medium rounded-xl
        border border-gray-200
        bg-white
        hover:bg-gray-50
        disabled:opacity-40 disabled:cursor-not-allowed
        transition
      "
                >
                  ← Prev
                </button>

                {/* PAGE NUMBERS */}
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .slice(Math.max(0, page - 3), page + 2)
                  .map(pn => (
                    <button
                      key={pn}
                      onClick={() => setPage(pn)}
                      className={`
            w-9 h-9 text-sm rounded-xl font-medium transition
            ${pn === page
                          ? "bg-indigo-600 text-white shadow-md"
                          : "bg-white border border-gray-200 hover:bg-gray-50"
                        }
          `}
                    >
                      {pn}
                    </button>
                  ))}

                {/* NEXT */}
                <button
                  disabled={page === totalPages}
                  onClick={() => setPage(p => p + 1)}
                  className="
        px-4 py-2 text-sm font-medium rounded-xl
        border border-gray-200
        bg-white
        hover:bg-gray-50
        disabled:opacity-40 disabled:cursor-not-allowed
        transition
      "
                >
                  Next →
                </button>

              </div>
            </div>
          </>
        )}
      </Section>


      {showBillingModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl w-full max-w-4xl p-5 sm:p-6 max-h-[90vh] flex flex-col">
            <h2 className="text-lg font-semibold mb-4 shrink-0">
              Billing History
            </h2>

            <div className="overflow-x-auto flex-1">
              <table className="w-full text-sm border min-w-[500px]">
              <thead className="bg-gray-50">
                <tr>
                  <th className="p-2 text-left">Plan</th>
                  <th className="p-2">Amount</th>
                  <th className="p-2">Gateway</th>
                  <th className="p-2">Status</th>
                  <th className="p-2">Paid At</th>
                </tr>
              </thead>
              <tbody>
                {sortedBilling.map((b, i) => (
                  <tr key={i} className="border-t">
                    <td className="p-2">{b.plan}</td>
                    <td className="p-2 text-center">
                      {b.amount ? `₹${b.amount}` : "—"}
                    </td>
                    <td className="p-2 text-center">
                      {b.paymentGateway ?? "—"}
                    </td>
                    <td className="p-2 text-center">
                      <span
                        className={`px-2 py-1 text-xs rounded-full
                    ${b.status === "COMPLETED"
                            ? "bg-green-100 text-green-700"
                            : "bg-yellow-100 text-yellow-700"
                          }`}
                      >
                        {b.status}
                      </span>
                    </td>
                    <td className="p-2 text-center">
                      {new Date(b.paidAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>

            <div className="mt-4 text-right">
              <button
                onClick={() => setShowBillingModal(false)}
                className="px-4 py-2 rounded-lg bg-gray-200"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}




      {/* ADMIN ACTIONS */}
      <Section title="Admin Actions">
        <div className="flex flex-wrap gap-4">

          {/* Suspend */}
          <button
            onClick={() => changeStatus(false)}
            className="
        inline-flex items-center gap-2
        px-5 py-2.5 rounded-xl
        bg-red-600 hover:bg-red-700
        text-white text-sm font-semibold
        shadow-sm hover:shadow-md
        transition-all duration-200
      "
          >
            Suspend Shop
          </button>

          {/* Activate */}
          <button
            onClick={() => changeStatus(true)}
            className="
        inline-flex items-center gap-2
        px-5 py-2.5 rounded-xl
        bg-emerald-600 hover:bg-emerald-700
        text-white text-sm font-semibold
        shadow-sm hover:shadow-md
        transition-all duration-200
      "
          >
            Activate Shop
          </button>

        </div>
      </Section>
    </div>
  )
}

/* ---------- UI HELPERS ---------- */
function Section({ title, children, fullWidth = false }) {
  return (
    <div
      className="
    no-lift relative overflow-hidden
    bg-gradient-to-br from-white to-gray-50
    dark:from-zinc-900 dark:to-zinc-800
    border border-gray-200 dark:border-zinc-700
    rounded-2xl
    shadow-sm 
    transition-all duration-300
    p-6 mb-6
  "
    >
      {/* subtle top accent line */}
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary to-blue-400" />
      <h2 className="font-semibold text-lg text-gray-800 dark:text-gray-100 tracking-tight mb-5">
        {title}
      </h2>

      <div
        className={
          fullWidth
            ? ""
            : "grid grid-cols-1 md:grid-cols-2 gap-5"
        }
      >
        {children}
      </div>
    </div>
  )
}


function Info({ label, value, highlight }) {
  return (
    <div className="flex justify-between items-start py-3 border-b last:border-b-0 border-gray-100 dark:border-zinc-700">
      <p className="text-xs uppercase tracking-wide text-gray-400 dark:text-gray-500">
        {label}
      </p>

      <p
        className={`
      text-sm font-semibold
      ${highlight
            ? "text-green-600 dark:text-green-400"
            : "text-gray-800 dark:text-gray-100"}
    `}
      >
        {value}
      </p>
    </div>
  )
}
