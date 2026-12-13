import DashboardLoader from "@/components/ownerdashboard/DashboardLoader"
import { useEffect, useState } from "react"
import {
  Store,
  ShieldCheck,
  BadgeCheck,
  Users,
  ClipboardList,
  AlertTriangle,
  CreditCard,
  X,
  Star,
  ListOrderedIcon,
  Lock,
} from "lucide-react"
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts"
import api from "@/lib/axios"

/* ---------------- STAT CARD ---------------- */
export function StatCard({ title, value, icon: Icon, accent = "gray", children }) {

  const accentStyles = {
    green: {
      bg: "bg-green-100 dark:bg-green-900/30",
      text: "text-green-600 dark:text-green-400",
    },
    blue: {
      bg: "bg-blue-100 dark:bg-blue-900/30",
      text: "text-blue-600 dark:text-blue-400",
    },
    emerald: {
      bg: "bg-emerald-100 dark:bg-emerald-900/30",
      text: "text-emerald-600 dark:text-emerald-400",
    },
    purple: {
      bg: "bg-purple-100 dark:bg-purple-900/30",
      text: "text-purple-600 dark:text-purple-400",
    },
    orange: {
      bg: "bg-orange-100 dark:bg-orange-900/30",
      text: "text-orange-600 dark:text-orange-400",
    },
  };
  return (
    <div className="relative bg-gradient-to-br 
                from-white to-gray-50
                dark:from-zinc-900 dark:to-zinc-800
                rounded-3xl border border-gray-200 dark:border-zinc-700 
                p-6 shadow-sm 
                transition-all duration-300">

      <div className="flex justify-between items-start">

        <div>
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400 tracking-tight">
            {title}
          </p>

          {value !== undefined && (
            <h3 className="text-3xl font-semibold mt-2 text-gray-900 dark:text-white tracking-tight">
              {value}
            </h3>
          )}
        </div>

        <div className={`p-3 rounded-2xl ${accentStyles[accent]?.bg}`}>
          <Icon
            className={`${accentStyles[accent]?.text}`}
            size={22}
          />
        </div>

      </div>

     

      {children}
    </div>
  )
}


/* ---------------- ALERT CARD ---------------- */
function AlertCard({ title, children, value, description, type }) {
  const color = {
    warning: "bg-yellow-50 text-yellow-700 border-yellow-200",
    danger: "bg-red-50 text-red-700 border-red-200",
    info: "bg-blue-50 text-blue-700 border-blue-200",
  }

  return (
    <div
      className={`relative overflow-hidden rounded-2xl p-6 
  border border-gray-200 dark:border-zinc-700
  bg-gradient-to-br from-white to-gray-50 
  dark:from-zinc-900 dark:to-zinc-800
  shadow-sm 
  transition-all duration-300 ${color[type]}`}
    >

      {/* Title */}
      <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
        {title}
      </p>

      {/* Main Value */}
      <h3 className="text-3xl font-semibold mt-2 text-gray-900 dark:text-white tracking-tight">
        {children ?? value}
      </h3>

      {/* Description */}
      <p className="text-sm mt-2 text-gray-500 dark:text-gray-400">
        {description}
      </p>

    </div>
  )
}

/* ================= ADMIN HOME ================= */
export default function AdminHome() {
  const [shopSummary, setShopSummary] = useState({})
  const [bestSellers, setBestSellers] = useState([])
  const [orderSummary, setOrderSummary] = useState({})
  const [todayOrders, setTodayOrders] = useState({})
  const [nonAccountable, setNonAccountable] = useState({})
  const [pendingVerification, setPendingVerification] = useState({})
  const [suspendedShops, setSuspendedShops] = useState(0)
  const [expiringSubs, setExpiringSubs] = useState(0)
  const [range, setRange] = useState(7)
  const [freeTier, setFreeTier] = useState([])
  const [subTier, setSubTier] = useState([])
  const [showBestSellers, setShowBestSellers] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [modalType, setModalType] = useState("shop") // "shop" or "payment"
  const [loading, setLoading] = useState(true)
  const [analyticsLoading, setAnalyticsLoading] = useState(false)
  const [loadError, setLoadError] = useState("")

  /* ---------------- FETCH ALL DASHBOARD DATA ---------------- */
  useEffect(() => {
    setLoading(true)

    Promise.all([
      api.get("/admin/shops/summary"),
      api.get("/admin/shops/best-sellers"),
      api.get("/admin/orders/summary"),
      api.get("/admin/orders/today"),
      api.get("/admin/orders/non-accountable"),
      api.get("/admin/shops/pending-verification"),
      api.get("/admin/shops/suspended"),
      api.get("/admin/subscriptions/expiring"),
    ])
      .then(([
        shopSummary,
        bestSellers,
        orderSummary,
        todayOrders,
        nonAccountable,
        pendingVerification,
        suspendedShops,
        expiringSubs
      ]) => {
        setShopSummary(shopSummary.data)
        setBestSellers(bestSellers.data)
        setOrderSummary(orderSummary.data)
        setTodayOrders(todayOrders.data)
        setNonAccountable(nonAccountable.data)
        setPendingVerification(pendingVerification.data)
        setSuspendedShops(suspendedShops.data || 0)
        setExpiringSubs(expiringSubs.data || 0)
      })
      .catch((err) => {
        console.error("Failed to load the dashboard", err)
        setLoadError("Some dashboard numbers could not be loaded. Please refresh the page.")
      })
      .finally(() => setLoading(false))
  }, [])



  useEffect(() => {
    setAnalyticsLoading(true)

    Promise.all([
      api.get("/admin/analytics/free-tier"),
      api.get("/admin/analytics/subscription-tier"),
    ])
      .then(([freeRes, subRes]) => {
        setFreeTier(normalizeAnalytics(freeRes.data, range))
        setSubTier(normalizeAnalytics(subRes.data, range))
      })
      .catch((err) => {
        console.error("Failed to load the analytics", err)
        setLoadError("Some dashboard numbers could not be loaded. Please refresh the page.")
      })
      .finally(() => setAnalyticsLoading(false))

  }, [range])
  if (loading) {
    return (
      <DashboardLoader label="Loading overview..." />
    )
  }
  return (
    <div className="space-y-10">

      {loadError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {loadError}
        </div>
      )}


      {/* ================= ROW 1 – SHOPS ================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
        <StatCard title="Total Shops" value={shopSummary.totalShops} icon={Store} />
        <StatCard
          title="Shops Status"
          icon={Store}
          accent="green"
        >
          <div className="flex justify-between text-sm mt-2">
            <span className="text-green-600 font-semibold">
              Active: {shopSummary?.activeShops}
            </span>
            <span className="text-orange-600 font-semibold">
              Inactive: {shopSummary?.inactiveShops}
            </span>
          </div>
        </StatCard>


        <StatCard title="Verified Shops" value={shopSummary?.verifiedShops} icon={ShieldCheck} accent="blue" />

        <div className="bg-white border rounded-2xl p-5 shadow-sm flex justify-between items-start">
          <div>
            <p className="text-sm text-gray-500">Best Seller</p>
            <h3 className="text-2xl font-bold mt-1">{bestSellers.length}</h3>
            <p className="text-xs text-gray-400">Top shops by revenue</p>
          </div>

          <div className="flex flex-col items-end gap-2">
            <Star className="text-purple-500" size={28} />
            <button
              onClick={() => setShowBestSellers(true)}
              className="text-sm px-3 py-1 border rounded-lg hover:bg-gray-50"
            >
              View
            </button>
          </div>
        </div>
      </div>



      {showBestSellers && (
        <div className="fixed inset-0 z-50 
                bg-black/50 backdrop-blur-sm 
                flex justify-center items-start 
                pt-24 px-4">

          <div className="bg-white dark:bg-zinc-900 
                  w-full max-w-md 
                  rounded-3xl shadow-2xl 
                  border border-gray-200 dark:border-zinc-700
                  animate-in fade-in zoom-in-95 duration-200">

            {/* HEADER */}
            <div className="flex justify-between items-center 
                    p-5 border-b border-gray-100 dark:border-zinc-800">
              <h3 className="text-lg font-semibold tracking-tight 
                     text-gray-800 dark:text-gray-100">
                🏆 Top Best Sellers
              </h3>

              <button
                onClick={() => setShowBestSellers(false)}
                className="p-2 rounded-lg 
                   hover:bg-gray-100 dark:hover:bg-zinc-800 
                   transition"
              >
                <X size={18} className="text-gray-500" />
              </button>
            </div>

            {/* BODY */}
            <div className="p-5 space-y-4">

              {bestSellers.slice(0, 4).map((s, index) => (
                <div
                  key={s.shopCode}
                  className="flex justify-between items-center 
                     bg-gradient-to-br from-gray-50 to-white
                     dark:from-zinc-800 dark:to-zinc-900
                     border border-gray-200 dark:border-zinc-700
                     rounded-2xl p-4 
                      transition-all duration-200"
                >

                  {/* LEFT SIDE */}
                  <div className="flex items-center gap-3">

                    {/* Rank Badge */}
                    <div className={`w-8 h-8 flex items-center justify-center 
                            text-xs font-semibold rounded-full
              ${index === 0
                        ? "bg-yellow-100 text-yellow-700"
                        : index === 1
                          ? "bg-gray-200 text-gray-700"
                          : index === 2
                            ? "bg-orange-100 text-orange-700"
                            : "bg-gray-100 text-gray-600"
                      }`}>
                      {index + 1}
                    </div>

                    <div>
                      <p className="font-medium text-gray-800 dark:text-gray-100">
                        {s.shopName}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {s.totalOrders} Orders
                      </p>
                    </div>
                  </div>

                  {/* RIGHT SIDE */}
                  <p className="font-semibold text-emerald-600 text-sm">
                    ₹{s.totalRevenue}
                  </p>
                </div>
              ))}

            </div>
          </div>
        </div>
      )}


      {/* ================= ROW 2 – ORDERS ================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
        <StatCard
          title="Total Orders"
          value={orderSummary.totalOrders}
          icon={ListOrderedIcon}
          accent="green"
        >
          <div className="flex justify-between text-sm mt-2">
            <span className="text-green-600 font-semibold">
              Completed Orders: {orderSummary.completed}
            </span>
            <span className="text-orange-600 font-semibold">
              In Process: {orderSummary.inProcess}
            </span>
          </div>
        </StatCard>

        {/* TODAY'S ORDERS */}
        {/* TODAY'S ORDERS */}
        <div className="relative bg-gradient-to-br 
                from-white to-gray-50
                dark:from-zinc-900 dark:to-zinc-800
                border border-gray-200 dark:border-zinc-700
                rounded-3xl p-6 shadow-sm 
                transition-all duration-300 flex flex-col justify-between">

          <div className="flex justify-between items-start">

            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Today's Orders
              </p>

              <h3 className="text-3xl font-bold mt-2 tracking-tight 
                     text-gray-900 dark:text-white">
                {todayOrders.totalOrders}
              </h3>

              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                {todayOrders?.shopWise?.length ?? 0} shop(s) •{" "}
                {todayOrders?.paymentModeWise?.length ?? 0} payment mode(s)
              </p>
            </div>

            <div className="p-3 rounded-2xl bg-blue-50 dark:bg-blue-900/30">
              <ClipboardList className="text-blue-600 dark:text-blue-400" size={26} />
            </div>
          </div>

          {/* Segmented Buttons */}
          <div className="mt-6 inline-flex p-1 bg-gray-100 dark:bg-zinc-800 rounded-xl">

            <button
              onClick={() => {
                setModalType("shop")
                setShowModal(true)
              }}
              className="px-4 py-1.5 text-sm font-medium rounded-lg
                 transition-all duration-200
                 hover:bg-white dark:hover:bg-zinc-700"
            >
              Shop-wise
            </button>

            <button
              onClick={() => {
                setModalType("payment")
                setShowModal(true)
              }}
              className="px-4 py-1.5 text-sm font-medium rounded-lg
                 transition-all duration-200
                 hover:bg-white dark:hover:bg-zinc-700"
            >
              Payment Mode
            </button>

          </div>
        </div>

        {/* MODAL */}
        {showModal && (
          <div className="fixed inset-0 z-50 
                  bg-black/50 backdrop-blur-sm 
                  flex justify-center items-center p-4">

            <div className="relative bg-white dark:bg-zinc-900
                    w-full max-w-md 
                    rounded-3xl shadow-2xl
                    border border-gray-200 dark:border-zinc-700
                    p-6 animate-in fade-in zoom-in-95 duration-200">

              {/* Close Button */}
              <button
                className="absolute top-4 right-4 
                   p-2 rounded-lg 
                   hover:bg-gray-100 dark:hover:bg-zinc-800"
                onClick={() => setShowModal(false)}
              >
                <X size={18} className="text-gray-500" />
              </button>

              <h3 className="font-semibold text-lg mb-5 
                     text-gray-800 dark:text-white tracking-tight">
                {modalType === "shop"
                  ? "Shop-wise Orders"
                  : "Payment Mode-wise Orders"}
              </h3>

              {/* EMPTY STATES */}
              {modalType === "shop" && todayOrders.shopWise?.length === 0 && (
                <p className="text-sm text-gray-500">No shop orders today.</p>
              )}

              {modalType === "payment" && todayOrders.paymentModeWise?.length === 0 && (
                <p className="text-sm text-gray-500">No payment data today.</p>
              )}

              {/* SHOP LIST */}
              {modalType === "shop" && todayOrders.shopWise?.length > 0 && (
                <div className="space-y-3">
                  {todayOrders.shopWise.map((s) => (
                    <div
                      key={s.shopCode}
                      className="flex justify-between items-center
                         bg-gray-50 dark:bg-zinc-800
                         border border-gray-200 dark:border-zinc-700
                         rounded-xl px-4 py-3 text-sm"
                    >
                      <span className="font-medium text-gray-700 dark:text-gray-200">
                        {s.shopCode}
                      </span>
                      <span className="font-semibold text-blue-600">
                        {s.count}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* PAYMENT LIST */}
              {modalType === "payment" && todayOrders.paymentModeWise?.length > 0 && (
                <div className="space-y-3">
                  {todayOrders.paymentModeWise.map((p) => (
                    <div
                      key={p.mode}
                      className="flex justify-between items-center
                         bg-gray-50 dark:bg-zinc-800
                         border border-gray-200 dark:border-zinc-700
                         rounded-xl px-4 py-3 text-sm"
                    >
                      <span className="font-medium text-gray-700 dark:text-gray-200">
                        {p.mode}
                      </span>
                      <span className="font-semibold text-emerald-600">
                        {p.count}
                      </span>
                    </div>
                  ))}
                </div>
              )}

            </div>
          </div>
        )}
        <StatCard title="Cancelled Orders" value={orderSummary.cancelled} icon={AlertTriangle} accent="orange" />

        {/* NON-ACCOUNTABLE ORDERS */}
        <div className="relative bg-gradient-to-br 
                from-white to-red-50/40
                dark:from-zinc-900 dark:to-red-900/10
                border border-red-200/60 dark:border-red-800/40
                rounded-3xl p-6 shadow-sm 
                transition-all duration-300 flex justify-between items-start">

          {/* LEFT CONTENT */}
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Non-Accountable Orders
            </p>

            <h3 className="text-3xl font-bold mt-2 tracking-tight 
                   text-gray-900 dark:text-white">
              {nonAccountable.cancelled +
                nonAccountable.refunded +
                nonAccountable.returnedOrders}
            </h3>

            <div className="flex flex-wrap gap-2 mt-3 text-xs">

              <span className="px-2 py-1 rounded-full 
                       bg-red-100 text-red-700 
                       dark:bg-red-900/40 dark:text-red-300">
                Cancelled: {nonAccountable.cancelled}
              </span>

              <span className="px-2 py-1 rounded-full 
                       bg-orange-100 text-orange-700 
                       dark:bg-orange-900/40 dark:text-orange-300">
                Refunded: {nonAccountable.refunded}
              </span>

              <span className="px-2 py-1 rounded-full 
                       bg-yellow-100 text-yellow-700 
                       dark:bg-yellow-900/40 dark:text-yellow-300">
                Returned: {nonAccountable.returnedOrders}
              </span>

            </div>
          </div>

          {/* RIGHT ICON */}
          <div className="p-3 rounded-2xl 
                  bg-red-100 dark:bg-red-900/30">
            <AlertTriangle className="text-red-600 dark:text-red-400" size={26} />
          </div>

        </div>
      </div>

      {/* ================= ROW 3 – ALERTS ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <AlertCard
          title="Pending Verification"
          value={pendingVerification.totalPending}
          description={`New today: ${pendingVerification.newToday}`}
          type="warning"
        />

        <AlertCard
          title="Suspended Shops"
          value={suspendedShops}
          description="Currently suspended"
          type="danger"
        />

        <AlertCard
          title="Expiring Subscriptions"
          // the server sends the LIST of expiring subscriptions: show how many there are
          value={Array.isArray(expiringSubs) ? expiringSubs.length : expiringSubs}
          description="Next few days"
          type="info"
        />
      </div>

      {/* ================= ROW 4 – ANALYTICS PLACEHOLDER ================= */}
      <div className="space-y-6 ">

        {/* RANGE SELECTOR (GLOBAL) */}
        <div className="flex justify-end border-b">
          <RangeSelector range={range} setRange={setRange} />
        </div>

        {/* ANALYTICS GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

          {/* FREE TIER */}
          <div className="relative group bg-gradient-to-br 
                  from-white to-gray-50 
                  dark:from-zinc-900 dark:to-zinc-800
                  border border-gray-200 dark:border-zinc-700
                  rounded-3xl p-6 
                  shadow-sm 
                  transition-all duration-300">

            {/* Badge */}
            <div className="absolute top-4 right-4">
              <span className="text-xs font-medium px-3 py-1 rounded-full 
                       bg-gray-100 text-gray-700 
                       dark:bg-zinc-700 dark:text-gray-200">
                Free Plan
              </span>
            </div>

            <h3 className="text-xl font-semibold text-gray-800 dark:text-gray-100 tracking-tight">
              Free Tier Analytics
            </h3>

            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 mb-6">
              Orders & revenue trends
            </p>
            {analyticsLoading ? (
              <div className="h-64 flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-4 border-gray-300 border-t-black"></div>
              </div>
            ) : (
                <AnalyticsChart
                  title="Orders & Revenue"
                  data={freeTier}
                />
            )}
            
          </div>


          {/* SUBSCRIPTION TIER */}
          <div className="relative group bg-gradient-to-br 
                  from-white via-emerald-50 to-white
                  dark:from-zinc-900 dark:via-emerald-900/20 dark:to-zinc-800
                  border border-emerald-200 dark:border-emerald-800
                  rounded-3xl p-6 
                  shadow-sm 
                  transition-all duration-300">

            {/* Badge */}
            <div className="absolute top-4 right-4">
              <span className="text-xs font-semibold px-3 py-1 rounded-full 
                       bg-emerald-100 text-emerald-700 
                       dark:bg-emerald-800 dark:text-emerald-200">
                Pro / Subscription
              </span>
            </div>

            <h3 className="text-xl font-semibold text-gray-800 dark:text-gray-100 tracking-tight">
              Subscription Tier Analytics
            </h3>

            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 mb-6">
              Orders & revenue trends
            </p>
            {analyticsLoading ? (
              <div className="h-64 flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-4 border-gray-300 border-t-black"></div>
              </div>
            ) : (
                <AnalyticsChart
                  title="Orders & Revenue"
                  data={subTier}
                />
            )}
           
          </div>



        </div>
      </div>


      {/* SYSTEM NOTE */}
      <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 text-sm text-blue-700">
        <Lock className="inline-block mr-2" size={16} />
        Admin does not control payments or deliveries.
        All actions are logged for audit & compliance.
      </div>
    </div>
  )
}


function RangeSelector({ range, setRange }) {
  const ranges = [
    { label: "7 Days", value: 7 },
    { label: "1 Month", value: 30 },
    { label: "6 Months", value: 180 },
    { label: "1 Year", value: 365 },
  ]

  return (
    <div className="inline-flex p-1 bg-gray-100 dark:bg-zinc-800 
                rounded-xl mb-6">

      {ranges.map((r) => (
        <button
          key={r.value}
          onClick={() => setRange(r.value)}
          className={`relative px-4 py-1.5 text-sm font-medium rounded-lg 
        transition-all duration-200
        ${range === r.value
              ? "bg-white dark:bg-zinc-700 shadow text-gray-900 dark:text-white"
              : "text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
            }`}
        >
          {r.label}
        </button>
      ))}
    </div>
  )
}
function AnalyticsChart({ title, data }) {
  return (
    <div className="bg-gradient-to-br from-white to-gray-50 
                dark:from-zinc-900 dark:to-zinc-800
                border border-gray-200 dark:border-zinc-700
                rounded-2xl p-6 shadow-sm 
                transition-all duration-300">

      <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100 mb-5 tracking-tight">
        {title}
      </h3>

      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>

            <defs>
              <linearGradient id="colorOrders" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6366F1" stopOpacity={0.8} />
                <stop offset="95%" stopColor="#6366F1" stopOpacity={0.1} />
              </linearGradient>

              <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10B981" stopOpacity={0.8} />
                <stop offset="95%" stopColor="#10B981" stopOpacity={0.1} />
              </linearGradient>
            </defs>

            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#e5e7eb"
              vertical={false}
            />

            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              minTickGap={20}
              tickFormatter={(value) =>
                new Date(value).toLocaleDateString("en-IN", {
                  day: "2-digit",
                  month: "short"
                })
              }
            />

            <YAxis
              tickLine={false}
              axisLine={false}
              fontSize={12}
            />

            <Tooltip content={<CustomTooltip />} cursor={{ stroke: "#d1d5db", strokeWidth: 1 }} />

            <Line
              type="monotone"
              dataKey="orders"
              stroke="#6366F1"
              strokeWidth={3}
              dot={false}
              activeDot={{ r: 6 }}
              animationDuration={800}
            />

            <Line
              type="monotone"
              dataKey="revenue"
              stroke="#10B981"
              strokeWidth={3}
              dot={false}
              activeDot={{ r: 6 }}
              animationDuration={1000}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload || payload.length === 0) return null

  const formattedDate = new Date(label).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })

  return (
    <div className="bg-white/95 dark:bg-zinc-900/95 
                    backdrop-blur-md
                    border border-gray-200 dark:border-zinc-700
                    rounded-2xl px-4 py-3 min-w-[180px]">

      {/* Date */}
      <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
        {formattedDate}
      </p>

      {/* Orders */}
      <div className="flex justify-between text-sm mb-1">
        <span className="text-indigo-600 font-medium">
          Orders
        </span>
        <span className="font-semibold text-gray-800 dark:text-white">
          {payload[0]?.value}
        </span>
      </div>

      {/* Revenue */}
      <div className="flex justify-between text-sm">
        <span className="text-emerald-600 font-medium">
          Revenue
        </span>
        <span className="font-semibold text-gray-800 dark:text-white">
          ₹{payload[1]?.value?.toLocaleString("en-IN")}
        </span>
      </div>

    </div>
  )
}

// utils/analytics.js
export function normalizeAnalytics(data, days) {
  const map = {}
  // A reply that is not a list (for example null after an error) is treated as no data
  ;(Array.isArray(data) ? data : []).forEach(d => {
    const key = d.date.split("T")[0]
    map[key] = d
  })

  const result = []
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date()
    date.setDate(date.getDate() - i)
    const key = date.toISOString().split("T")[0]

    result.push({
      date: key,
      orders: map[key]?.orders || 0,
      revenue: map[key]?.revenue || 0,
    })
  }
  return result
}

