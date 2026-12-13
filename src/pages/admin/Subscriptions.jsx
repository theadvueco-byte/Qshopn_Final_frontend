import DashboardLoader from "@/components/ownerdashboard/DashboardLoader"
import { useEffect, useState } from "react"
import api from "@/lib/axios"
import StatCard from "@/components/adminshop/StateCard"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select"
import { Search, ArrowUpDown } from "lucide-react"

export default function Subscriptions() {
  const [shops, setShops] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [sortKey, setSortKey] = useState("")
  const [selectedShop, setSelectedShop] = useState(null)

  useEffect(() => {
    fetchShops()
  }, [])

  const fetchShops = async () => {
    try {
      const res = await api.get("/admin/shops")
      setShops(res.data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const calculateDueDays = (endDate) => {
    const today = new Date()
    const expiry = new Date(endDate)
    return Math.ceil((expiry - today) / (1000 * 60 * 60 * 24))
  }

  let filtered = shops.filter(s =>
    s.shopName.toLowerCase().includes(search.toLowerCase()) ||
    s.ownerName.toLowerCase().includes(search.toLowerCase())
  )

  if (sortKey) {
    filtered.sort((a, b) =>
      a[sortKey]?.localeCompare(b[sortKey])
    )
  }

  if (loading) return <DashboardLoader label="Loading subscriptions..." />

  return (
    <div className="px-6 pt-6">
      <h2 className="text-2xl font-bold mb-6">Subscriptions Management</h2>

      {/* KPI */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <StatCard title="Total Shops" value={shops.length} />
        <StatCard title="Active Subs" value={shops.filter(s => s.subscriptionStatus === "ACTIVE").length} />
        <StatCard title="Expired" value={shops.filter(s => s.subscriptionStatus !== "ACTIVE").length} />
        <StatCard title="Trial Plans" value={shops.filter(s => s.subscriptionPlan === "FREE_TRIAL").length} />
      </div>

      {/* SEARCH & SORT */}
      <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 rounded-2xl shadow-sm p-4 mb-6">

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">

          {/* SEARCH */}
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search shop or owner..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-10 rounded-xl"
            />
          </div>

          {/* SORT */}
          <div className="flex items-center gap-3">

            <p className="text-sm text-muted-foreground hidden md:block">
              Sort by
            </p>

            <Select onValueChange={(value) => setSortKey(value)}>
              <SelectTrigger className="w-[180px] h-10 rounded-xl">
                <SelectValue placeholder="Select field" />
              </SelectTrigger>

              <SelectContent>
                <SelectItem value="shopName">Shop Name</SelectItem>
                <SelectItem value="subscriptionPlan">Plan</SelectItem>
              </SelectContent>
            </Select>

          </div>

        </div>
      </div>

      {/* TABLE */}
      <div className="bg-white rounded-xl shadow overflow-x-auto">
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 rounded-2xl shadow-sm overflow-hidden">

          <div className="overflow-x-auto">
            <table className="w-full text-sm">

              {/* HEADER */}
              <thead className="bg-gray-50 dark:bg-zinc-800 text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                <tr>
                  <th className="px-6 py-4 text-left font-semibold">Shop</th>
                  <th className="px-6 py-4 text-left font-semibold">Public Code</th>
                  <th className="px-6 py-4 text-left font-semibold">Owner</th>
                  <th className="px-6 py-4 text-left font-semibold">Contact</th>
                  <th className="px-6 py-4 text-left font-semibold">Plan</th>
                  <th className="px-6 py-4 text-left font-semibold">Status</th>
                  <th className="px-6 py-4 text-left font-semibold">Expiry</th>
                  <th className="px-6 py-4 text-left font-semibold">Due</th>
                  <th className="px-6 py-4 text-left font-semibold">Action</th>
                </tr>
              </thead>

              {/* BODY */}
              <tbody className="divide-y divide-gray-100 dark:divide-zinc-800">

                {filtered.map(shop => {
                  // A shop with no expiry date has nothing to count down (not "1 Jan 1970" / Expired)
                  const hasEndDate = Boolean(shop.subscriptionEndDate)
                  const dueDays = hasEndDate ? calculateDueDays(shop.subscriptionEndDate) : null
                  const isExpired = hasEndDate && dueDays < 0

                  return (
                    <tr
                      key={shop.publicCode}
                      className="hover:bg-gray-50 dark:hover:bg-zinc-800 transition"
                    >
                      {/* SHOP */}
                      <td className="px-6 py-4">
                        <div className="font-semibold text-gray-800 dark:text-gray-100">
                          {shop.shopName}
                        </div>
                        <div className="mt-1 inline-block text-xs px-2 py-1 bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400 rounded-full">
                          {shop.category}
                        </div>
                      </td>

                      {/* CODE */}
                      <td className="px-6 py-4 font-mono text-xs text-gray-600 dark:text-gray-400">
                        {shop.publicCode}
                      </td>

                      {/* OWNER */}
                      <td className="px-6 py-4 text-gray-700 dark:text-gray-300">
                        {shop.ownerName}
                      </td>

                      {/* CONTACT */}
                      <td className="px-6 py-4 text-gray-600 dark:text-gray-400">
                        {shop.whatsappNumber}
                      </td>

                      {/* PLAN */}
                      <td className="px-6 py-4">
                        <span className="px-3 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-400">
                          {shop.subscriptionPlan}
                        </span>
                      </td>

                      {/* STATUS */}
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold
                    ${shop.subscriptionStatus === "ACTIVE"
                              ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400"
                              : "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400"
                            }
                  `}
                        >
                          {shop.subscriptionStatus}
                        </span>
                      </td>

                      {/* EXPIRY */}
                      <td className="px-6 py-4 text-gray-600 dark:text-gray-400">
                        {hasEndDate
                          ? new Date(shop.subscriptionEndDate).toLocaleDateString("en-IN")
                          : "—"}
                      </td>

                      {/* DUE DAYS */}
                      <td className="px-6 py-4 font-semibold">
                        <span
                          className={`px-3 py-1 rounded-full text-xs
                    ${isExpired
                              ? "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400"
                              : hasEndDate && dueDays <= 7
                                ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-400"
                                : "bg-gray-100 text-gray-700 dark:bg-zinc-800 dark:text-gray-300"
                            }
                  `}
                        >
                          {!hasEndDate ? "—" : isExpired ? "Expired" : `${dueDays} days`}
                        </span>
                      </td>

                      {/* ACTION */}
                      <td className="px-6 py-4">
                        <button
                          onClick={() => setSelectedShop(shop)}
                          className="px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 hover:bg-gray-100 dark:border-zinc-700 dark:hover:bg-zinc-700 transition"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  )
                })}

                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={9} className="text-center py-8 text-gray-500">
                      No subscriptions found
                    </td>
                  </tr>
                )}

              </tbody>
            </table>
          </div>
        </div>
      </div>

      {selectedShop && (
        <SubscriptionModal
          shop={selectedShop}
          onClose={() => setSelectedShop(null)}
          refresh={fetchShops}
        />
      )}
    </div>
  )
}


function SubscriptionModal({ shop, onClose, refresh }) {
  const [overview, setOverview] = useState(null)
  const [billing, setBilling] = useState([])
  const [days, setDays] = useState("")
  const [loadError, setLoadError] = useState("")

  useEffect(() => {
    fetchDetails()
  }, [])

  const fetchDetails = async () => {
    try {
      const [o, b] = await Promise.all([
        api.get(`/admin/shops/${shop.publicCode}/subscription/overview`),
        api.get(`/admin/shop/${shop.publicCode}/billing/history`)
      ])
      setOverview(o.data)
      setBilling(b.data)
    } catch (err) {
      console.error("Failed to load subscription details", err)
      setLoadError("Could not load the subscription details.")
    }
  }

  const extendTrial = async () => {
    // The number of days must be a whole number, 1 or more
    const count = Number(days)
    if (!Number.isInteger(count) || count < 1) {
      alert("Enter the number of days to extend (1 or more)")
      return
    }

    try {
      await api.patch(`/admin/subscription/${shop.publicCode}/extend-trial?days=${count}`)
      alert("Trial extended")
      refresh()
      fetchDetails()
    } catch (err) {
      console.error("Failed to extend the trial", err)
      alert("Failed to extend the trial")
    }
  }

  // Dates as the server sends them (2026-01-01T00:00:00) are shown as 1 Jan 2026
  const showDate = (value) =>
    value
      ? new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
      : "—"

  // Only shops on the free trial can have it extended
  const isFreeTrial = (overview?.plan || shop.subscriptionPlan) === "FREE_TRIAL"

  const lastTx = billing[0]
  const calculateDueDays = (endDate) => {
    const today = new Date()
    const expiry = new Date(endDate)
    return Math.ceil((expiry - today) / (1000 * 60 * 60 * 24))
  }


  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center">
      <div className="bg-white w-[720px] max-w-[95vw] rounded-2xl shadow-xl p-6 space-y-6 border">

        {/* HEADER */}
        <div className="flex justify-between items-start">
          <div>
            <h3 className="text-2xl font-bold text-gray-900">
              {shop.shopName}
            </h3>
            <p className="text-sm text-gray-500">
              Subscription Overview
            </p>
          </div>

          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-700 text-xl"
          >
            ✕
          </button>
        </div>

        {/* OVERVIEW */}
        {overview && (
          <div className="grid grid-cols-2 gap-4 bg-gray-50 p-5 rounded-xl border">
            <Info label="Plan" value={overview.plan} badge />
            <Info
              label="Status"
              value={overview.status}
              status={overview.status}
            />
            <Info label="Start Date" value={showDate(overview.startDate)} />
            <Info label="Expiry Date" value={showDate(overview.expiryDate)} />

            <Info
              label="Due Days"
              value={`${calculateDueDays(overview.expiryDate)} days`}
              danger={calculateDueDays(overview.expiryDate) <= 7}
            />
          </div>
        )}

        {loadError && (
          <p className="text-sm font-medium text-red-600">{loadError}</p>
        )}

        {/* LAST TRANSACTION */}
        {lastTx && (
          <div className="bg-gradient-to-r from-gray-50 to-gray-100 p-5 rounded-xl border">
            <div className="flex justify-between items-center mb-3">
              <p className="font-semibold text-gray-800">
                Last Transaction
              </p>
              <span
                className={`px-3 py-1 rounded-full text-xs font-semibold
          ${lastTx.status === "SUCCESS"
                    ? "bg-green-100 text-green-700"
                    : "bg-orange-100 text-orange-700"
                  }`}
              >
                {lastTx.status}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm text-gray-700">
              <p>Plan: <b>{lastTx.plan}</b></p>
              <p>Amount: <b>₹{lastTx.amount}</b></p>
              <p className="col-span-2 text-xs text-gray-500">
                {new Date(lastTx.paidAt).toLocaleString()}
              </p>
            </div>
          </div>
        )}

        {/* EXTEND TRIAL (free trial shops only) */}
        {isFreeTrial && (
        <div className="bg-white p-4 rounded-xl border space-y-3">
          <p className="font-medium text-gray-800">
            Extend Free Trial
          </p>

          <div className="flex gap-3 items-center">
            <input
              type="number"
              placeholder="Enter days (e.g. 5, 10, 30)"
              className="flex-1 border rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              value={days}
              onChange={e => setDays(e.target.value)}
            />

            <button
              onClick={extendTrial}
              className="px-5 py-2 rounded-lg bg-green-600 text-white font-medium
                   hover:bg-green-700 transition shadow-sm"
            >
              Extend
            </button>
          </div>
        </div>
        )}

        {/* FOOTER */}
        <div className="flex justify-end pt-2">
          <button
            onClick={onClose}
            className="text-sm text-gray-500 hover:text-gray-800"
          >
            Close
          </button>
        </div>
      </div>

    </div>
  )
}

function Info({ label, value, badge, status, highlight, danger }) {
  return (
    <div>
      <p className="text-xs text-gray-500 mb-1">{label}</p>

      <span
        className={`inline-block font-semibold text-sm
        ${badge && "px-3 py-1 rounded-full bg-blue-100 text-blue-700"}
        ${status === "ACTIVE" && "px-3 py-1 rounded-full bg-green-100 text-green-700"}
        ${status === "INACTIVE" && "px-3 py-1 rounded-full bg-red-100 text-red-700"}
        ${highlight && "text-indigo-600"}
        ${danger && "text-red-600"}
        `}
      >
        {value}
      </span>
    </div>
  )
}
