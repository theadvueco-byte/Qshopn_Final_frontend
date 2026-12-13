import { useEffect, useState } from "react"
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  ComposedChart,
  Legend,
  CartesianGrid,
} from "recharts"
import api from "@/lib/axios"

const COLORS = ["#3b82f6", "#22c55e", "#f97316", "#ef4444"]

export default function AdminAnalytics() {
  /* ---------------- STATE ---------------- */
  const [revenueByPlan, setRevenueByPlan] = useState(null)
  const [ordersTrend, setOrdersTrend] = useState([])
  const [paymentMode, setPaymentMode] = useState(null)

  const [shopCode, setShopCode] = useState("")
  const [shopSummary, setShopSummary] = useState(null)
  const [shopOrdersTrend, setShopOrdersTrend] = useState([])
  const [trendDays, setTrendDays] = useState(7)
  const [shopTrendDays, setShopTrendDays] = useState(7)
  const [loadingShop, setLoadingShop] = useState(false)
  const [searchedCode, setSearchedCode] = useState("")
  const [shopError, setShopError] = useState("")
  const [loadError, setLoadError] = useState("")
  const [loadingTrend, setLoadingTrend] = useState(false)

  /* ---------------- LOAD GLOBAL DATA ---------------- */
  useEffect(() => {
    setLoadingTrend(true)
    setLoadError("")
    const failed = (err) => {
      console.error("Failed to load analytics", err)
      setLoadError("Some analytics could not be loaded. Please refresh the page.")
    }

    api.get("/admin/revenue/by-plan")
      .then(res => setRevenueByPlan(res.data))
      .catch(failed)

    api.get(`/admin/orders/trend?days=${trendDays}`)
      .then(res => {
        const fullSeries = fillMissingDates(res.data, trendDays)
        setOrdersTrend(fullSeries)
      })
      .catch(failed)

    api.get("/admin/payments/mode")
      .then(res => setPaymentMode(res.data))
      .catch(failed)
      .finally(() => setLoadingTrend(false))
  }, [trendDays]) // 👈 important


  // Both shop requests use the code that was searched, not whatever is typed in the box now
  const fetchShopSummary = async (code = searchedCode) => {
    if (!code) return

    const res = await api.get(`/admin/shop/${code}/summary`)
    setShopSummary(res.data)
  }

  const fetchShopTrend = async (days = shopTrendDays, code = searchedCode) => {
    if (!code) return

    const res = await api.get(
      `/admin/shop/${code}/orders/trend?days=${days}`
    )

    const formattedTrend = generateDailySeries(res.data, days)
    setShopOrdersTrend(formattedTrend)
  }





  /* ---------------- TRANSFORMS ---------------- */
  const planPieData = revenueByPlan
    ? [
      { name: "Free", value: revenueByPlan.free?.activeShops ?? 0 },
      { name: "Retail", value: revenueByPlan.retail?.activeShops ?? 0 },
      { name: "Growth", value: revenueByPlan.growth?.activeShops ?? 0 },
      { name: "Business", value: revenueByPlan.business?.activeShops ?? 0 },
    ]
    : []

  const paymentPie = paymentMode
    ? [
      { name: "UPI", value: paymentMode?.upi ?? 0 },
      { name: "COD", value: paymentMode?.cod ?? 0 },
    ]
    : []



  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload || !payload.length) return null;

    return (
      <div className="bg-white dark:bg-zinc-900 
                    border border-gray-200 dark:border-zinc-700 
                    shadow-xl rounded-2xl px-4 py-3 text-xs">

        <p className="text-gray-500 dark:text-gray-400 mb-2">
          {label}
        </p>

        <div className="space-y-1">
          {payload.map((entry, index) => (
            <div key={index} className="flex justify-between gap-6">
              <span className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: entry.color }}
                />
                {entry.name}
              </span>

              <span className="font-semibold text-gray-900 dark:text-white">
                {entry.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  /* ---------------- UI ---------------- */
  return (
    <div className="px-6 pt-6 space-y-8">

      {loadError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {loadError}
        </div>
      )}

      {/* ================= KPI CARDS ================= */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KpiCardView
          label="Total Revenue"
          revenue={revenueByPlan?.totalRevenue ?? 0}
        />

        <KpiCardView
          label="Retail Plan"
          revenue={revenueByPlan?.retail?.totalRevenue ?? 0}
          shops={revenueByPlan?.retail?.activeShops ?? 0}
        />

        <KpiCardView
          label="Growth Plan"
          revenue={revenueByPlan?.growth?.totalRevenue ?? 0}
          shops={revenueByPlan?.growth?.activeShops ?? 0}
        />

        <KpiCardView
          label="Business Plan"
          revenue={revenueByPlan?.business?.totalRevenue ?? 0}
          shops={revenueByPlan?.business?.activeShops ?? 0}
        />
      </div>

      {/* ================= SHOP SEARCH ================= */}
      <Card title="Shop wise Analytics">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-4">

          {/* Left Side Text */}
          <div className="text-sm text-gray-500">
            Enter a shop code to view its performance metrics and trends.
          </div>

          {/* Right Side Controls */}
          <div className="flex items-center gap-3 w-full lg:w-auto">

            {/* Input */}
            <div className="relative w-full sm:w-72">
              <input
                value={shopCode}
                onChange={(e) => setShopCode(e.target.value.toUpperCase())}
                placeholder="Enter Shop Code (e.g. GNW1J8)"
                className="w-full px-4 py-2.5 rounded-xl text-sm
                   bg-white dark:bg-zinc-900
                   border border-gray-200 dark:border-zinc-700
                   focus:outline-none focus:ring-2 focus:ring-blue-500
                   transition"
              />
            </div>

            {/* Button */}
            <button
              onClick={async () => {
                const code = shopCode.trim()
                if (!code) return

                setSearchedCode(code)
                setLoadingShop(true)
                setShopError("")
                try {
                  await fetchShopSummary(code)
                  await fetchShopTrend(7, code)   // default load
                  setShopTrendDays(7)
                } catch (err) {
                  console.error("Shop analytics failed", err)
                  setShopSummary(null)
                  setShopError("Could not load analytics for this shop code. Please check the code and try again.")
                } finally {
                  setLoadingShop(false)
                }
              }}
              className="px-5 py-2.5 rounded-xl text-sm font-medium
                 bg-gradient-to-r from-blue-600 to-indigo-600
                 text-white shadow-md
                 hover:opacity-90 active:scale-[0.98]
                 transition whitespace-nowrap"
            >
              Search
            </button>

          </div>

        </div>

        {loadingShop && <p className="text-sm text-gray-500">Loading shop analytics…</p>}

        {shopError && (
          <p className="mb-4 text-sm font-medium text-red-600">{shopError}</p>
        )}

        {shopSummary && (
          <>
            {/* SHOP KPIs */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
              <KpiCard label="Orders Live" value={shopSummary?.totalOrders ?? 0} />
              <KpiCard label="Completed" value={shopSummary?.completedOrders ?? 0} />
              <KpiCard label="Refunded" value={shopSummary?.refundedOrders ?? 0} />
              <KpiCard label="Cancelled" value={shopSummary?.cancelledOrders ?? 0} />
              <KpiCard label="Revenue" value={`₹${shopSummary?.totalRevenue ?? 0}`} />
            </div>
            <div className="bg-white dark:bg-zinc-900 
            border border-gray-200 dark:border-zinc-800 
            rounded-2xl shadow-sm p-6">
              <div className="flex gap-2 mb-5">
                {[
                  { label: "Week", value: 7 },
                  { label: "Fortnight", value: 14 },
                  { label: "Month", value: 30 },
                  { label: "3 Months", value: 90 },
                ].map(option => (
                  <button
                    key={option.value}
                    onClick={async () => {
                      setShopTrendDays(option.value)
                      setLoadingShop(true)
                      setShopError("")
                      try {
                        await fetchShopTrend(option.value, searchedCode)
                      } catch (err) {
                        console.error("Shop trend failed", err)
                        setShopError("Could not load the trend for this shop. Please try again.")
                      } finally {
                        setLoadingShop(false)
                      }
                    }}
                    className={`px-3 py-1.5 text-xs rounded-lg transition 
        ${shopTrendDays === option.value
                        ? "bg-blue-600 text-white shadow"
                        : "bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200"
                      }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart
                  data={shopOrdersTrend}
                  margin={{ top: 10, right: 20, left: -10, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#e5e7eb"
                    vertical={false}
                  />

                  <XAxis
                    dataKey="date"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12 }}
                  />

                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12 }}
                    width={40}
                  />

                  <Tooltip
                    contentStyle={{
                      borderRadius: "12px",
                      border: "1px solid #e5e7eb",
                      fontSize: "13px",
                    }}
                    formatter={(value, name) => [value, name]}
                  />

                  <Legend iconType="circle" wrapperStyle={{ fontSize: "13px" }} />

                  <Line
                    type="monotone"
                    dataKey="totalOrders"
                    stroke="#2563eb"
                    strokeWidth={3}
                    dot={false}
                    activeDot={{ r: 6 }}
                    name="Total"
                  />

                  <Line
                    type="monotone"
                    dataKey="completedOrders"
                    stroke="#16a34a"
                    strokeWidth={2}
                    dot={false}
                    name="Completed"
                  />

                  <Line
                    type="monotone"
                    dataKey="cancelledOrders"
                    stroke="#dc2626"
                    strokeWidth={2}
                    dot={false}
                    name="Cancelled"
                  />

                 

                </LineChart>
              </ResponsiveContainer>
            </div>
            {/* SHOP KPIs */}
            <div className="grid grid-cols-2 md:grid-cols-2 gap-4 mb-1 mt-4">
              <KpiCard label="UPI Orders" value={shopSummary?.upiOrders ?? 0} />
              <KpiCard label="COD Orders" value={shopSummary?.codOrders ?? 0} />
            </div>

          </>
        )}
      </Card>

      <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
        Overall Platform Analytics
      </h3>
      {/* ================= ORDERS TREND ================= */}
      <Card className="bg-white dark:bg-zinc-900 
                 border border-gray-200 dark:border-zinc-800 
                 rounded-2xl shadow-sm p-6">

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <h3 className="text-sm font-semibold uppercase tracking-wide
                   text-gray-600 dark:text-gray-300">
            Orders Trend
          </h3>
          <div className="flex flex-wrap gap-2">
            {[
              { label: "Week", value: 7 },
              { label: "Fortnight", value: 14 },
              { label: "Month", value: 30 },
              { label: "3 Months", value: 90 },
            ].map(option => (
              <button
                key={option.value}
                onClick={() => setTrendDays(option.value)}
                className={`px-3 py-1.5 text-xs rounded-lg transition 
        ${trendDays === option.value
                    ? "bg-blue-600 text-white shadow"
                    : "bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200"
                  }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-4 text-xs">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-blue-500"></span>
              Total
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-green-500"></span>
              Free
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-orange-500"></span>
              Paid
            </div>
          </div>
        </div>

        <ResponsiveContainer width="100%" height={300}>
          <ComposedChart data={ordersTrend}>

            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#e5e7eb"
              vertical={false}
            />

            <XAxis
              dataKey="date"
              tick={{ fontSize: 12 }}
              stroke="#9ca3af"
            />

            <YAxis
              tick={{ fontSize: 12 }}
              stroke="#9ca3af"
            />

            <Tooltip content={<CustomTooltip />} />
            <Legend verticalAlign="bottom" height={36} />

            {/* 🔵 TOTAL = BAR (Main KPI) */}
            <Bar
              dataKey="totalOrders"
              name="Total Orders"
              fill="#3b82f6"
              radius={[6, 6, 0, 0]}
              barSize={22}
            />

            {/* 🟢 FREE = LINE */}
            <Line
              type="monotone"
              dataKey="freePlanOrders"
              name="Free Plan"
              stroke="#22c55e"
              strokeWidth={3}
              dot={false}
            />

            {/* 🟠 PAID = LINE */}
            <Line
              type="monotone"
              dataKey="paidPlanOrders"
              name="Paid Plan"
              stroke="#f97316"
              strokeWidth={3}
              dot={false}
            />

          </ComposedChart>
        </ResponsiveContainer>

      </Card>

      {/* ================= PLAN + PAYMENT ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <Card className="bg-white dark:bg-zinc-900 
                 border border-gray-200 dark:border-zinc-800 
                 rounded-2xl shadow-sm p-6">

          <h3 className="text-sm font-semibold uppercase tracking-wide 
                 text-gray-600 dark:text-gray-300 mb-6">
            Active Shops by Plan
          </h3>

          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie
                data={planPieData}
                dataKey="value"
                nameKey="name"
                innerRadius={60}
                outerRadius={90}
                paddingAngle={4}
                cornerRadius={8}
              >
                {planPieData.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>

              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>

          {/* Custom Legend */}
          <div className="mt-6 space-y-2">
            {planPieData.map((item, i) => (
              <div key={i} className="flex justify-between text-sm">
                <div className="flex items-center gap-2">
                  <span
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: COLORS[i % COLORS.length] }}
                  />
                  <span className="text-gray-600 dark:text-gray-300">
                    {item.name}
                  </span>
                </div>
                <span className="font-semibold text-gray-900 dark:text-white">
                  {item.value}
                </span>
              </div>
            ))}
          </div>

        </Card>

        <Card
          className="bg-white dark:bg-zinc-900 
             border border-gray-200 dark:border-zinc-800 
             rounded-2xl shadow-sm p-6 h-full"
        >
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-sm font-semibold uppercase tracking-wide 
                   text-gray-600 dark:text-gray-300">
              Payment Modes
            </h3>

            <span className="text-xs text-gray-400">
              Distribution Overview
            </span>
          </div>

          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={paymentPie}>
              <defs>
                <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6366f1" stopOpacity={0.9} />
                  <stop offset="100%" stopColor="#818cf8" stopOpacity={0.7} />
                </linearGradient>
              </defs>

              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#e5e7eb"
              />

              <XAxis
                dataKey="name"
                tick={{ fontSize: 12 }}
                stroke="#9ca3af"
              />

              <YAxis
                tick={{ fontSize: 12 }}
                stroke="#9ca3af"
              />

              <Tooltip
                cursor={{ fill: "rgba(99,102,241,0.08)" }}
                content={<CustomTooltip />}
              />


              <Bar
                dataKey="value"
                barSize={80}
                radius={[10, 10, 0, 0]}
                animationDuration={800}

              >
                {paymentPie.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={COLORS[index % COLORS.length]}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>

          {/* Custom Legend */}
          <div className="mt-6 space-y-3">
            {paymentPie.map((item, i) => (
              <div
                key={i}
                className="flex items-center justify-between text-sm"
              >
                <div className="flex items-center gap-3">
                  <span
                    className="w-3 h-3 rounded-full"
                    style={{
                      backgroundColor: COLORS[i % COLORS.length],
                    }}
                  />
                  <span className="text-gray-600 dark:text-gray-300">
                    {item.name}
                  </span>
                </div>

                <span className="font-semibold text-gray-900 dark:text-white">
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>


    </div>
  )
}

/* ================= COMPONENTS ================= */

function Card({ title, children }) {
  return (
    <div className="bg-white dark:bg-zinc-900 
                border border-gray-200 dark:border-zinc-700
                rounded-2xl shadow-sm 
                p-6 transition">

      <div className="flex items-center justify-between mb-6">
        <h3 className="text-sm font-semibold uppercase tracking-wide 
                   text-gray-700 dark:text-gray-200">
          {title}
        </h3>

        {/* Optional right-side action */}
        {/* {action && <div>{action}</div>} */}
      </div>

      <div>
        {children}
      </div>

    </div>
  )
}

function KpiCard({ label, value }) {
  return (
    <div className="bg-white dark:bg-zinc-900 
                rounded-2xl border border-gray-200 dark:border-zinc-800 
                shadow-sm hover:shadow-md 
                transition-all duration-200 
                p-5">

      <p className="text-xs uppercase tracking-wide 
                text-gray-500 dark:text-gray-400">
        {label}
      </p>

      <p className="text-3xl font-semibold 
                text-gray-900 dark:text-white 
                mt-2">
        {value}
      </p>

    </div>
  )
}
function generateDailySeries(data, days = 7) {
  const result = []
  const today = new Date()

  // Convert backend data into map
  const dataMap = {}
  data.forEach(item => {
    dataMap[item.date] = item
  })

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date()
    d.setDate(today.getDate() - i)

    const iso = d.toISOString().split("T")[0]

    const existing = dataMap[iso]

    result.push({
      date: d.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short"
      }),
      totalOrders: existing?.totalOrders ?? 0,
      completedOrders: existing?.completedOrders ?? 0,
      cancelledOrders: existing?.cancelledOrders ?? 0,
    })
  }

  return result
}

function fillMissingDates(data, days = 7) {
  const today = new Date()
  const map = {}

  // Convert backend data to map
  data.forEach(item => {
    map[item.date] = item
  })

  const result = []

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date()
    d.setDate(today.getDate() - i)

    const iso = d.toISOString().split("T")[0]

    const existing = map[iso]

    result.push({
      date: d.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short"
      }),
      totalOrders: existing?.totalOrders ?? 0,
      freePlanOrders: existing?.freePlanOrders ?? 0,
      paidPlanOrders: existing?.paidPlanOrders ?? 0,
    })
  }

  return result
}

const KpiCardView = ({ label, revenue = 0, shops }) => {
  return (
    <div className="relative overflow-hidden 
  bg-gradient-to-br from-white to-gray-50 
  dark:from-zinc-900 dark:to-zinc-950
  rounded-2xl p-5 
  border border-gray-200 dark:border-zinc-800
  shadow-sm hover:shadow-md 
  transition-all duration-300">

      {/* Subtle Glow Effect */}
      <div className="absolute -top-6 -right-6 w-24 h-24 
    bg-blue-500/10 rounded-full blur-2xl pointer-events-none" />

      {/* Header */}
      <div className="relative z-10">
        <div className="flex items-center justify-between w-full">

          <span className="text-xs uppercase tracking-wider text-gray-400 dark:text-gray-500">
            {label}
          </span>

          {shops !== undefined && (
            <span className="text-xs text-gray-400 dark:text-gray-500">
              {shops} Shops
            </span>
          )}

        </div>
      </div>

      {/* Value */}
      <h2 className="mt-4 text-3xl font-semibold 
    text-gray-900 dark:text-white tracking-tight">
        ₹{revenue.toLocaleString()}
      </h2>

    </div>
  )
}