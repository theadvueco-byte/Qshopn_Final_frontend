import { useState, useEffect } from "react"
import { useQuery } from "@tanstack/react-query"
import {
  PieChart,
  Pie,
  Cell,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts"
import RevenueChart from "@/components/ownerdashboard/RevenueChart"
import api from "@/lib/axios"
import OrdersTable from "@/components/ownerOrder/OrdersTable"
import { LockedCard } from "@/components/LockedCard"
import useFeatures from "@/components/useFeatures"
import HelpAssistant from "../ai/HelpAssistant"
import useOwnerEarningsT from "@/components/TranslateOwner/useOwnerEarningsT"
import DashboardLoader from "@/components/ownerdashboard/DashboardLoader"

const DATE_RANGES = {
  WEEK: "week",
  MONTH: "month",
  YEAR: "year",
}

const RANGE_LABELS = {
  week: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  month: ["Week 1", "Week 2", "Week 3", "Week 4"],
  year: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
}

function normalizeRevenueData(range, backendData) {
  const labels = RANGE_LABELS[range]

  // convert backend array → map
  const revenueMap = {}
  backendData.forEach(item => {
    revenueMap[item.label] = item.value
  })

  // fill missing with 0
  return labels.map(label => ({
    label,
    value: revenueMap[label] ?? 0,
  }))
}

function formatLabel(dateStr, range) {
  const d = new Date(dateStr)

  if (range === "week") {
    return d.toLocaleDateString("en-US", { weekday: "short" })
  }

  if (range === "month") {
    const week = Math.ceil(d.getDate() / 7)
    return `Week ${week}`
  }

  if (range === "year") {
    return d.toLocaleDateString("en-US", { month: "short" })
  }
}


// const COLORS = ["#4ade80", "#facc15", "#f87171", "#a78bfa", "#60a5fa"]

export default function OwnerEarningsPage() {
  const T = useOwnerEarningsT()
  const [dateRange, setDateRange] = useState(DATE_RANGES.WEEK)
  const [revenueData, setRevenueData] = useState([])

  /* ================= STATES ================= */
  const [orderStatusData, setOrderStatusData] = useState([])
  const [paymentMethodData, setPaymentMethodData] = useState([])
  const [topProducts, setTopProducts] = useState([])
  const [ordersTable, setOrdersTable] = useState([])
  const [orderCount, setOrderCount] = useState(0)
  const [subscription, setSubscription] = useState(null)

  const { hasFeature, loading: featuresLoading } = useFeatures()

  /* ================= KPIs (Cached) ================= */
  const { data: kpis = {}, isLoading: loading } = useQuery({
    queryKey: ["owner", "earnings-kpis"],
    queryFn: async () => {
      const res = await api.get("/api/owner/earnings/kpis")
      return res.data || {}
    },
  })

  /* ================= REVENUE TREND ================= */
  useEffect(() => {
    const feature = RANGE_FEATURE_MAP[dateRange]
    if (!hasFeature(feature)) return

    api
      .get(`/api/owner/earnings/revenue-trend?range=${dateRange}`)
      .then(res => {
        const formatted = res.data.map(item => ({
          label: formatLabel(item.date, dateRange),
          value: item.revenue,
        }))
        setRevenueData(normalizeRevenueData(dateRange, formatted))
      })
      .catch(console.error)
  }, [dateRange, hasFeature])



  /* ================= ORDER STATUS ================= */
  useEffect(() => {
    api.get("/api/owner/orders/status-summary")
      .then(res => setOrderStatusData(res.data))
      .catch(console.error)
  }, [])

  /* ================= PAYMENT METHOD ================= */
  useEffect(() => {
    api.get("/api/owner/payments/method-breakdown")
      .then(res => setPaymentMethodData(res.data))
      .catch(console.error)
  }, [])

  /* ================= TOP PRODUCTS ================= */
  useEffect(() => {
    api.get("/api/owner/top-products")
      .then(res => setTopProducts(res.data))
      .catch(console.error)
  }, [])

  useEffect(() => {
    api
      .get("/api/owner/owner/dashboard/subscription")
      .then(res => setSubscription(res.data))
      .catch(console.error)

  }, [])

  /* ================= ORDERS TABLE ================= */
  useEffect(() => {
    api.get("/owner/orders")
      .then(res => {
        const mapped = res.data.map(o => {
          const createdDate = new Date(o.createdAt)

          return {
            id: o.orderId,
            date: createdDate.toLocaleDateString(),
            time: createdDate.toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            }),
            customer: o.customerName,
            waNumber: o.customerPhone,
            payment: o.paymentMode,
            amount: o.totalAmount,
            status: o.status,
            token: "-",
          }
        })

        setOrdersTable(mapped)
        setOrderCount(res.data.length)

      })
      .catch(err => {
        console.error("Order fetch failed:", err)
      })
  }, [])

  const COLORS = [
    "#f87171", // green
    "#facc15", // yellow
    "#4ade80", // red
    "#a78bfa", // purple
    "#60a5fa", // blue
    "#fb923c", // orange (added)
  ]


  /* ================= CSV EXPORT ================= */
  const handleExportCSV = () => {
    if (!ordersTable.length) return
    const headers = Object.keys(ordersTable[0]).join(",")
    const rows = ordersTable.map(o => Object.values(o).join(",")).join("\n")
    const csv = `${headers}\n${rows}`

    const blob = new Blob([csv], { type: "text/csv" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "orders.csv"
    a.click()
    URL.revokeObjectURL(url)
  }
  const RANGE_FEATURE_MAP = {
    week: "REVENUE_GRAPH_WEEK",
    month: "REVENUE_GRAPH_MONTH",
    year: "REVENUE_GRAPH_YEAR",
  }

  const canViewCurrentRange = hasFeature(RANGE_FEATURE_MAP[dateRange])

  const isTopProductsAllowed =
    hasFeature("TOP_SELLING_3") || hasFeature("TOP_SELLING_5")

  

  const BASIC_METHODS = ["UPI", "COD"]

  const canViewPaymentBasic = hasFeature("PAYMENT_PIE_BASIC")
  const canViewPaymentFull = hasFeature("PAYMENT_PIE_FULL")

  


  const filteredPaymentData = canViewPaymentFull
    ? paymentMethodData
    : paymentMethodData.filter(p =>
      BASIC_METHODS.includes(p.name)
    )
  const canViewBasic = hasFeature("LIVE_ORDER_TRACKING_BASIC")
  const canViewAdvanced = hasFeature("LIVE_ORDER_TRACKING_ADVANCED")

  const canViewAvgOrderValue = hasFeature("AVG_ORDER_VALUE")
  const canViewMonthlyEarnings = hasFeature("MONTHLY_EARNINGS")

  if (loading || featuresLoading) {
    return <DashboardLoader />
  }

  /* ================= UI ================= */
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">

      <main className="flex-1 mx-4 sm:mx-6 lg:mx-12 px-3 sm:px-4 py-4 space-y-6">
        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-6">
          {loading ? (
            Array(5).fill(0).map((_, i) => (
              <div key={i} className="rounded-3xl bg-gradient-to-br from-white via-gray-50 to-white p-6 shadow-lg flex flex-col justify-between animate-pulse min-h-[116px]">
                <div className="h-3.5 bg-gray-200 rounded w-3/4 mb-3"></div>
                <div className="h-7 bg-gray-200 rounded w-1/2"></div>
              </div>
            ))
          ) : (
            <>
              <KpiCard
                title={T.totalEarnings}
                value={`₹${kpis.totalEarnings ?? 0}`}
                change={
                  kpis.lastTotalEarnings
                    ? Math.round(((kpis.totalEarnings - kpis.lastTotalEarnings) / kpis.lastTotalEarnings) * 100)
                    : 0
                }
              />


              {canViewMonthlyEarnings ? (
                <KpiCard
                  title={T.monthlyEarnings}
                  value={`₹${kpis.monthlyEarnings ?? 0}`}
                  change={
                    kpis.lastMonthlyEarnings
                      ? Math.round(
                        ((kpis.monthlyEarnings - kpis.lastMonthlyEarnings) /
                          kpis.lastMonthlyEarnings) *
                        100
                      )
                      : 0
                  }
                />
              ) : (
                <LockedCard
                  title={T.monthlyEarnings}
                  message={T.upgradeMonthlyEarnings}
                />
              )}

              <KpiCard
                title={T.pendingPayments}
                value={`₹${kpis.pendingPayments ?? 0}`}
                change={
                  kpis.lastPendingPayments
                    ? Math.round(((kpis.pendingPayments - kpis.lastPendingPayments) / kpis.lastPendingPayments) * 100)
                    : 0
                }
              />

              <KpiCard
                title={T.totalOrders}
                value={kpis.totalOrders ?? 0}
                change={
                  kpis.lastTotalOrders
                    ? Math.round(((kpis.totalOrders - kpis.lastTotalOrders) / kpis.lastTotalOrders) * 100)
                    : 0
                }
              />

              {canViewAvgOrderValue ? (
                <KpiCard
                  title={T.avgOrderValue}
                  value={`₹${kpis.avgOrderValue ?? 0}`}
                  change={
                    kpis.lastAvgOrderValue
                      ? Math.round(
                        ((kpis.avgOrderValue - kpis.lastAvgOrderValue) /
                          kpis.lastAvgOrderValue) *
                        100
                      )
                      : 0
                  }
                />
              ) : (
                <LockedCard
                  title={T.avgOrderValue}
                  message={T.upgradeAvgOrderValue}
                />
              )}
            </>)}
        </div>


        {/* Revenue + Order Status */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">

          {/* Revenue Trend */}
          <div className="rounded-3xl bg-gradient-to-br from-white via-gray-50 to-white
      p-4 md:p-6 shadow-lg border border-gray-100 transition">

            <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">
              {T.revenueTrend}
            </h3>

            <p className="text-xs text-gray-500 mt-1">
              {T.revenueSelectedPeriod}
            </p>

            <div className="mt-3 md:mt-4">

              {!canViewCurrentRange ? (
                <LockedCard
                  title={T.revenueUpgrade}
                  message={T.revenueUpgrade}
                />
              ) : (
                <RevenueChart
                  data={revenueData}
                  range={dateRange}
                  onRangeChange={setDateRange}
                />
              )}

            </div>
          </div>


          {/* Order Status */}
          <div className="rounded-3xl bg-gradient-to-br from-white via-gray-50 to-white
      p-4 md:p-6 shadow-lg border border-gray-100 transition">

            {/* Header */}
            <div className="mb-3 md:mb-4">
              <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">
                {T.liveOrderStatus}
              </h3>

              <p className="text-xs text-gray-500 mt-1">
                {T.orderDistribution}
              </p>
            </div>

            {!canViewBasic && !canViewAdvanced ? (

              <LockedCard
                title={T.liveOrderStatus}
                message={T.orderTrackingUpgrade}
              />

            ) : (

              <>
                {/* PIE CHART */}
                {canViewAdvanced && (
                  <div className="relative h-[220px] md:h-[280px] rounded-3xl
            bg-gradient-to-br from-white via-gray-50 to-white
            p-3 md:p-5 shadow-lg border border-gray-100
            flex items-center justify-center">

                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>

                        <Pie
                          data={orderStatusData}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={45}
                          outerRadius={75}
                          md:innerRadius={65}
                          md:outerRadius={95}
                          paddingAngle={3}
                          stroke="none"
                          labelLine={false}
                        >
                          {orderStatusData.map((_, i) => (
                            <Cell
                              key={i}
                              fill={COLORS[i % COLORS.length]}
                            />
                          ))}
                        </Pie>

                        {/* Center Total */}
                        <text
                          x="50%"
                          y="48%"
                          textAnchor="middle"
                          dominantBaseline="middle"
                          className="text-xs md:text-sm font-semibold fill-gray-500"
                        >
                          Total
                        </text>

                        <text
                          x="50%"
                          y="56%"
                          textAnchor="middle"
                          dominantBaseline="middle"
                          className="text-base md:text-lg font-bold fill-gray-900"
                        >
                          {orderCount}
                        </text>

                        <Tooltip
                          formatter={(value, name) => [`${value} orders`, name]}
                          contentStyle={{
                            borderRadius: "12px",
                            border: "none",
                            boxShadow: "0 10px 25px rgba(0,0,0,0.15)",
                            fontSize: "12px",
                          }}
                        />

                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}

                {/* Upgrade hint */}
                {canViewBasic && !canViewAdvanced && (
                  <div className="relative h-[200px] md:h-[280px] rounded-3xl
            bg-gradient-to-br from-white via-gray-50 to-white
            p-3 md:p-5 shadow-lg border border-gray-100
            flex items-center justify-center">

                    <p className="flex items-center gap-1 text-xs text-gray-500 text-center">
                        🔓 {T.upgradeGrowthPayments}
                    </p>

                  </div>
                )}

                {/* LEGEND */}
                <div className="mt-3 md:mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">

                  {orderStatusData.map((item, i) => (
                    <div key={item.name} className="flex items-center gap-2">

                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: COLORS[i % COLORS.length] }}
                      />

                      <span className="text-gray-700 font-medium">
                        {item.name} ({orderCount > 0 ? Math.round((item.value / orderCount) * 100) : 0}%)
                      </span>

                    </div>
                  ))}

                </div>

              </>
            )}

          </div>

        </div>


        {/* Payments + Products */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* Payment Methods */}
          {/* Payment Methods */}
          <div className="rounded-3xl bg-gradient-to-br from-white via-gray-50 to-white
                p-6 shadow-lg border border-gray-100 transition">

            <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">
              {T.paymentMethods}
            </h3>
            <p className="text-xs text-gray-500 mt-1">
              {T.ordersByPayment}
            </p>

            <div className="mt-4 h-[260px]">

              {!canViewPaymentBasic ? (
                <LockedCard
                  title={T.paymentMethods}
                  message={T.paymentAnalyticsUpgrade}
                />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={filteredPaymentData}
                    barSize={50}
                    barCategoryGap="35%"
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="name"
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tickLine={false}
                      width={30}
                      axisLine={false}
                    />
                    <Tooltip />

                    <Bar
                      dataKey="value"
                      radius={[8, 8, 0, 0]}
                      fill="#6366F1"
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}

            </div>

            {/* Upgrade hint */}
            {canViewPaymentBasic && !canViewPaymentFull && (
              <p className="mt-3 text-xs text-gray-500 text-center">
                🔓 {T.upgradeGrowthPayments}
              </p>
            )}
          </div>


          {/* Top Products */}
          <div className="rounded-3xl bg-gradient-to-br from-white via-gray-50 to-white
                  p-6 shadow-lg border border-gray-100  transition duration-300">
            <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">
              {T.topProducts}
            </h3>
            <p className="text-xs text-gray-500 mt-1">{T.revenueByProduct}</p>

            <div className="mt-4 h-[260px]">

              {!isTopProductsAllowed ? (
                <LockedCard
                  title={T.topProducts}
                  message={T.topProductsUpgrade}
                />
              ) : topProducts.length === 0 ? (
                <div className="flex h-full items-center justify-center text-gray-400">
                  {T.noProductData}
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    layout="vertical"
                    data={topProducts}
                    barSize={topProducts.length <= 2 ? 28 : 18}
                    barCategoryGap={topProducts.length <= 2 ? 22 : 12}
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E5E7EB" />

                    <XAxis
                      type="number"
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v) =>
                        v >= 100000 ? `₹${(v / 100000).toFixed(1)}L` : `₹${v.toLocaleString()}`
                      }
                      tick={{ fontSize: 12, fill: "#6B7280" }}
                    />

                    <YAxis
                      type="category"
                      dataKey="name"
                      tickLine={false}
                      axisLine={false}
                      width={60}
                      tickFormatter={(name) => (name.length > 14 ? `${name.slice(0, 14)}…` : name)}
                      tick={{ fontSize: 12, fill: "#6B7280" }}
                    />

                    <Tooltip
                      formatter={(value) => [`₹${value.toLocaleString()}`, "Revenue"]}
                      labelFormatter={(label) => `Product: ${label}`}
                      contentStyle={{
                        borderRadius: "12px",
                        border: "none",
                        boxShadow: "0 10px 25px rgba(0,0,0,0.15)",
                        fontSize: "12px",
                      }}
                    />

                    <Bar
                      dataKey="revenue"
                      radius={[0, 6, 6, 0]}
                      maxBarSize={32}
                      fill="#22C55E"
                      className="transition-all duration-300 "
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}



            </div>
          </div>

        </div>




        {/* Orders Table */}
        <div className="rounded-3xl bg-white p-6 shadow-lg border border-gray-100">
          <OrdersTable
            ordersTable={ordersTable}
            handleExportCSV={handleExportCSV}
          />
        </div>

        <HelpAssistant />
      </main>
      <footer className="py-4 text-center text-xs text-gray-500">
        © Copyright 2025. All Rights Reserved by{" "}
        <span className="font-semibold text-gray-800">Qshopn</span>
      </footer>
    </div>
  )
}

/* ================= COMPONENTS ================= */

function KpiCard({ title, value, change }) {
  return (
    <div className="rounded-3xl bg-gradient-to-br from-white via-gray-50 to-white p-6 shadow-lg flex flex-col justify-between h-full transition-all">
      {/* KPI Title */}
      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{title}</p>

      {/* KPI Value */}
      <p className="mt-3 text-3xl font-bold text-gray-900 tracking-tight">{value}</p>

      {/* Change since the last period (hidden when there is nothing to compare with) */}
      {typeof change === "number" && Number.isFinite(change) && change !== 0 && (
        <p
          className={`mt-1 text-xs font-semibold ${
            change > 0 ? "text-green-600" : "text-red-600"
          }`}
        >
          {change > 0 ? "+" : ""}
          {change}% vs last period
        </p>
      )}
    </div>
  )
}


function Card({ title, children }) {
  return (
    <div className="rounded-xl bg-white p-4 shadow-sm">
      <h3 className="font-semibold mb-2">{title}</h3>
      {children}
    </div>
  )
}

function StatusBadge({ status }) {
  const styles = {
    NEW: "bg-blue-100 text-blue-700",
    PAID: "bg-green-100 text-green-700",
    PAYMENT_VERIFIED: "bg-yellow-100 text-yellow-700",
    OUT_FOR_DELIVERY: "bg-indigo-100 text-indigo-700",
    DELIVERED: "bg-emerald-100 text-emerald-700",
    CANCELLED: "bg-red-100 text-red-700",
  }

  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${styles[status] || "bg-gray-100 text-gray-700"
        }`}
    >
      {status.replaceAll("_", " ")}
    </span>
  )
}

// Component to handle two-step behavior
function WhatsAppNumberCell({ o }) {
  const [showNumber, setShowNumber] = useState(false)

  const waNumber = o.waNumber.replace(/^(\+91|0)/, "")
  const waLink = `https://wa.me/${waNumber}?text=${encodeURIComponent(
    `Hello ${o.customer},\nYour order #${o.id} is currently ${o.status}.\nThank you for shopping with us!`
  )}`

  return !showNumber ? (
    <button
      onClick={() => setShowNumber(true)}
      className="text-green-600 font-medium hover:underline"
    >
      WhatsApp
    </button>
  ) : (
    <a
      href={waLink}
      target="_blank"
      rel="noopener noreferrer"
      className="text-green-600 font-medium hover:underline"
    >
      {waNumber}
    </a>
  )
}