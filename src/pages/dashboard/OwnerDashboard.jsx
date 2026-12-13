import QRCard from "@/components/ownerdashboard/QrCard"
import RevenueChart from "@/components/ownerdashboard/RevenueChart"
import OrdersChart from "@/components/ownerdashboard/OrdersChart"
import PaymentSplitChart from "@/components/ownerdashboard/PaymentSplitChart"
import StockReport from "@/components/ownerdashboard/StockReport"
import TopSelling from "@/components/ownerdashboard/TopSelling"
import RecentOrders from "@/components/ownerdashboard/RecentOrders"
import { useEffect, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import api from "@/lib/axios"
import { queryKeys } from "@/lib/queryKeys"
import { LockedCard } from "@/components/LockedCard"
import OnboardingModel from "./OnboardingModal"
import HelpAssistant from "../ai/HelpAssistant"
import useOwnerDashboardT from "@/components/TranslateOwner/useOwnerDashboardT"
import DashboardLoader from "@/components/ownerdashboard/DashboardLoader"
import { TrendingUp, ShoppingCart, Crown, BarChart3, FileText, Shuffle } from "lucide-react"
import "./ownerHome.css"


const DATE_RANGES = {
  WEEK: "week",
  MONTH: "month",
  YEAR: "year",
}

const DAYS_MAP = {
  week: 7,
  month: 30,
  year: 365,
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

function normalizeOrdersData(range, backendData) {
  const labels = RANGE_LABELS[range]

  const ordersMap = {}
  backendData.forEach(item => {
    ordersMap[item.label] = item.count
  })

  return labels.map(label => ({
    label,
    count: ordersMap[label] ?? 0,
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
const REVENUE_ALLOWED_RANGES = {
  FREE: [],
  RETAIL: ["week", "month"],
  GROWTH: ["week", "month", "year"],
  BUSINESS: ["week", "month", "year"],
}



const ORDER_ALLOWED_RANGES = {
  FREE: [],
  RETAIL: ["week", "month"],
  GROWTH: ["week", "month", "year"],
  BUSINESS: ["week", "month", "year"],
}



export default function OwnerDashboard() {
  const T = useOwnerDashboardT()
  const [dateRange, setDateRange] = useState(DATE_RANGES.MONTH)
  const [showTour, setShowTour] = useState(false);

  const { data: dashboardData, isLoading: loading } = useQuery({
    queryKey: ["owner", "dashboard-summary"],
    queryFn: async () => {
      const [
        salesRes,
        ordersRes,
        subRes,
        paymentRes,
        topRes,
        stockRes,
        recentRes
      ] = await Promise.all([
        api.get("/api/owner/dashboard/sales-stats"),
        api.get("/api/owner/order-stats"),
        api.get("/api/owner/owner/dashboard/subscription"),
        api.get("/api/owner/payments/method-breakdown"),
        api.get("/api/owner/top-products"),
        api.get("/api/owner/stock-report"),
        api.get("/owner/orders"),
      ])

      return {
        salesStats: salesRes.data,
        orderStats: ordersRes.data,
        subscription: subRes.data,
        paymentSplit: paymentRes.data,
        topProducts: topRes.data,
        stockReport: stockRes.data,
        recentOrders: recentRes.data,
      }
    },
  })

  const salesStats = dashboardData?.salesStats ?? null
  const orderStats = dashboardData?.orderStats ?? null
  const subscription = dashboardData?.subscription ?? null
  const paymentSplit = dashboardData?.paymentSplit ?? []
  const topProducts = dashboardData?.topProducts ?? []
  const stockReport = dashboardData?.stockReport ?? null
  const recentOrders = dashboardData?.recentOrders ?? []

  const { data: revenueData = [] } = useQuery({
    queryKey: ["owner", "revenue-trend", dateRange],
    queryFn: async () => {
      const res = await api.get(`/api/owner/earnings/revenue-trend?range=${dateRange}`)
      const formatted = res.data.map(item => ({
        label: formatLabel(item.date, dateRange),
        value: item.revenue,
      }))
      return normalizeRevenueData(dateRange, formatted)
    },
  })

  const { data: ordersChart = [] } = useQuery({
    queryKey: ["owner", "orders-chart", dateRange],
    queryFn: async () => {
      const res = await api.get(`/api/owner/owner/dashboard/orders-chart?days=${DAYS_MAP[dateRange]}`)
      const formatted = res.data.map(item => ({
        label: formatLabel(item.date, dateRange),
        count: item.count,
      }))
      return normalizeOrdersData(dateRange, formatted)
    },
  })

  useEffect(() => {
    api.get("/shop/onboarding/status")
      .then(res => {
        if (!res.data.onboardingCompleted) {
          setShowTour(true);
        }
      })
      .catch(err => console.error(err));
  }, []);




  const formatLimit = (used, limit) => {
    if (limit === -1) return `${used} / Unlimited`
    if (limit > 1000) return `${used} / 1000+`
    return `${used} / ${limit}`
  }

  const stats = [
    { key: "Today", label: T.today, value: orderStats?.today, previous: orderStats?.yesterday },
    { key: "Yesterday", label: T.yesterday, value: orderStats?.yesterday, previous: orderStats?.dayBeforeYesterday },
    { key: "This Month", label: T.thisMonth, value: orderStats?.thisMonth, previous: orderStats?.lastMonth },
    { key: "Last Month", label: T.lastMonth, value: orderStats?.lastMonth, previous: orderStats?.monthBeforeLast },
  ];
  const PLAN_VISIBILITY = {
    FREE: ["Today"],
    RETAIL: ["Today", "This Month"],
    GROWTH: ["Today", "Yesterday", "This Month", "Last Month"],
    BUSINESS: ["Today", "Yesterday", "This Month", "Last Month"],
  }


  const currentPlan = subscription?.currentPlan ?? "FREE"

  const visibleKeys = PLAN_VISIBILITY[currentPlan] || []

  const SALES_ROWS = [
    { key: "today", label: "Today", value: salesStats?.today },
    { key: "yesterday", label: "Yesterday", value: salesStats?.yesterday },
    { key: "thisMonth", label: "This Month", value: salesStats?.thisMonth },
    { key: "lastMonth", label: "Last Month", value: salesStats?.lastMonth },
  ]

  const isRevenueAllowed =
    REVENUE_ALLOWED_RANGES[currentPlan]?.includes(dateRange)
  const isOrdersChartAllowed =
    ORDER_ALLOWED_RANGES[currentPlan]?.includes(dateRange)
  const isPaymentSplitAllowed = subscription != null
  const isStockReportAllowed = subscription != null
  const isTopProductsAllowed = subscription != null

  
  
  if (loading) {
    return <DashboardLoader label={T.loadingDashboard} />
  }

  return (
    <div className="qs-home min-h-screen">

      <main className="mx-4 sm:mx-6 lg:mx-12 px-3 sm:px-4 py-4 space-y-4">


        {/* TOP SECTION */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

          {/* LEFT CONTENT */}
          <div className="lg:col-span-2 space-y-4">

            {/* STATS CARDS */}
            <div className="space-y-8">

              {/* 🔹 Top Stat Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">

                {/* Sales Card */}
                <div className="bg-gradient-to-br from-white via-gray-50 to-white 
                rounded-3xl shadow-lg p-6 flex flex-col h-full 
                transition-all ">

                  {/* Header */}
                  <div className="flex items-center justify-between">
                    <div className="qs-title">
                      <TrendingUp size={24} className="qs-icon" />
                      <h4 className="text-sm uppercase tracking-wide">{T.sales}</h4>
                    </div>

                    {/* Dynamic Badge */}
                    {salesStats?.today != null && salesStats?.yesterday != null && (
                      (() => {
                        const change = salesStats.yesterday === 0
                          ? 0
                          : Math.round(((salesStats.today - salesStats.yesterday) / salesStats.yesterday) * 100);
                        const isPositive = change >= 0;
                        const bgColor = isPositive ? "bg-green-100" : "bg-red-100";
                        const textColor = isPositive ? "text-green-700" : "text-red-700";

                        return (
                          <span className={`text-xs px-3 py-1 rounded-full font-semibold ${bgColor} ${textColor}`}>
                            {isPositive ? `+${change}% Growth` : `${Math.abs(change)}% Decline`}
                          </span>
                        );
                      })()
                    )}
                  </div>

                  {/* Total Sales */}
                  <div className="mt-5">
                    <p className="text-4xl font-bold text-gray-900 tracking-tight">
                      ₹{salesStats?.totalSales ?? 0}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      {T.comparedLastPeriod}
                    </p>
                  </div>

                  {/* Divider */}
                  <div className="my-5 border-t border-gray-200" />

                  {/* Comparison Rows */}
                  <div className="space-y-3 flex-1">
                    {[
                      { key: "Today", label: T.today, value: salesStats?.today, previous: salesStats?.yesterday },
                      { key: "Yesterday", label: T.yesterday, value: salesStats?.yesterday, previous: salesStats?.dayBeforeYesterday },
                      { key: "This Month", label: T.thisMonth, value: salesStats?.thisMonth, previous: salesStats?.lastMonth },
                      { key: "Last Month", label: T.lastMonth, value: salesStats?.lastMonth, previous: salesStats?.monthBeforeLast },
                    ].map((item) => {

                      const currentPlan = subscription?.currentPlan ?? "FREE"

                      const allowed = PLAN_VISIBILITY[currentPlan]?.includes(item.key)

                      const value = item.value ?? 0
                      const previous = item.previous ?? 0

                      const change =
                        previous === 0 ? 0 : Math.round(((value - previous) / previous) * 100)

                      const isPositive = change >= 0

                      return (
                        <div key={item.key} className="flex items-center justify-between text-sm group">
                          <span className="text-gray-600 font-medium">{item.label}</span>

                          {!allowed ? (
                            <span className="text-xs text-gray-400 italic">
                              {T.locked}
                            </span>
                          ) : (
                            <div className="flex items-center gap-3">
                              <span className="font-semibold text-gray-800">₹{value}</span>

                              <span
                                className={`text-xs font-semibold flex items-center gap-1 ${isPositive ? "text-green-600" : "text-red-500"
                                  }`}
                              >
                                {isPositive ? "▲" : "▼"}
                                {Math.abs(change)}%
                              </span>
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>



                {/* Orders Card */}
                <div className="bg-gradient-to-br from-white via-gray-50 to-white 
                rounded-3xl shadow-lg p-6 flex flex-col h-full 
                transition-all ">

                  {/* Header */}
                  <div className="flex items-center justify-between">
                    <div className="qs-title">
                      <ShoppingCart size={24} className="qs-icon" />
                      <h4 className="text-sm uppercase tracking-wide">{T.orders}</h4>
                    </div>

                    {/* Dynamic Badge */}
                    {orderStats?.today != null && orderStats?.yesterday != null && (() => {
                      const change = orderStats.yesterday === 0
                        ? 0
                        : Math.round(((orderStats.today - orderStats.yesterday) / orderStats.yesterday) * 100);
                      const isPositive = change >= 0;
                      const bgColor = isPositive ? "bg-green-100" : "bg-red-100";
                      const textColor = isPositive ? "text-green-700" : "text-red-700";

                      return (
                        <span className={`text-xs px-3 py-1 rounded-full font-semibold ${bgColor} ${textColor}`}>
                          {isPositive ? `+${change}% Growth` : `${Math.abs(change)}% Decline`}
                        </span>
                      );
                    })()}

                  </div>

                  {/* Total Orders */}
                  <div className="mt-5">
                    <p className="text-4xl font-bold text-gray-900 tracking-tight">
                      {orderStats?.totalOrders ?? 0}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      {T.comparedLastPeriod}
                    </p>
                  </div>

                  {/* Divider */}
                  <div className="my-5 border-t border-gray-200" />

                  {/* Comparison Rows */}
                  <div className="space-y-3 flex-1">
                    {stats.map((item) => {

                      const currentPlan = subscription?.currentPlan ?? "FREE"

                      // check using KEY not label
                      const allowed = PLAN_VISIBILITY[currentPlan]?.includes(item.key)

                      const value = item.value ?? 0
                      const previous = item.previous ?? 0

                      const change =
                        previous === 0 ? 0 : Math.round(((value - previous) / previous) * 100)

                      const isPositive = change >= 0

                      return (
                        <div key={item.key} className="flex items-center justify-between text-sm">

                          <span className="text-gray-600 font-medium">
                            {item.label}
                          </span>

                          {!allowed ? (
                            <span className="text-xs text-gray-400 italic">
                              {T.locked}
                            </span>
                          ) : (
                            <div className="flex items-center gap-3">

                              <span className="font-semibold text-gray-800">
                                {value}
                              </span>

                              <span
                                className={`text-xs font-semibold flex items-center gap-1 ${isPositive ? "text-green-600" : "text-red-500"
                                  }`}
                              >
                                {isPositive ? "▲" : "▼"}
                                {Math.abs(change)}%
                              </span>

                            </div>
                          )}

                        </div>
                      )
                    })}
                  </div>
                </div>


                {/* Subscription Card */}
                <div className="bg-gradient-to-br from-white via-gray-50 to-white
                rounded-3xl shadow-lg p-6 flex flex-col h-full
                transition-all ">

                  {/* Header */}
                  <div className="flex items-center justify-between">
                    <div className="qs-title">
                      <Crown size={24} className="qs-icon" />
                      <h4 className="text-sm uppercase tracking-wide">{T.subscriptionProducts}</h4>
                    </div>

                    <span className="text-xs px-3 py-1 rounded-full 
                     qs-plan-badge font-semibold">
                      {T.activePlan}
                    </span>
                  </div>

                  {/* Current Plan */}
                  <div className="mt-5 flex items-center justify-between">
                    <span className="text-sm text-gray-600 font-medium">
                      {T.currentPlan}
                    </span>
                    <span className="text-lg font-bold text-gray-900">
                      {currentPlan}
                    </span>
                  </div>

                  {/* Divider */}
                  <div className="my-5 border-t border-gray-200" />

                  {/* Usage Rows */}
                  <div className="space-y-4 flex-1">
                    {!subscription ? (
                      <div className="text-sm text-gray-500 italic">
                        {T.subscriptionUpgrade}
                      </div>
                    ) : (
                      [
                        {
                          label: T.planOrders,
                          used: subscription.orders?.used,
                          limit: subscription.orders?.limit,
                        },
                        {
                          label: T.products,
                          used: subscription.products?.used,
                          limit: subscription.products?.limit,
                        },
                        {
                          label: T.categories,
                          used: subscription.categories?.used,
                          limit: subscription.categories?.limit,
                        },
                      ].map((item) => {
                        const isLocked = item.used == null || item.limit == null

                        const percent =
                          !isLocked && item.limit > 0
                            ? Math.min((item.used / item.limit) * 100, 100)
                            : 0

                        return (
                          <div key={item.label} className="space-y-1">
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-600 font-medium">
                                {item.label}
                              </span>

                              {isLocked ? (
                                <span className="text-xs text-gray-400 italic">
                                  {T.notAvailable}
                                </span>
                              ) : (
                                <span className="font-semibold text-gray-800">
                                  {formatLimit(item.used, item.limit)}
                                </span>
                              )}
                            </div>

                            {/* Progress Bar */}
                            <div className="h-2 w-full rounded-full bg-gray-200 overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all ${isLocked
                                    ? "bg-gray-300"
                                    : percent >= 80
                                      ? "bg-red-500"
                                      : percent >= 50
                                        ? "bg-yellow-500"
                                        : "bg-green-500"
                                  }`}
                                style={{ width: isLocked ? "100%" : `${percent}%` }}
                              />
                            </div>
                          </div>
                        )
                      })
                    )}
                  </div>

                </div>


              </div>



            </div>
            <div className="qs-banner no-lift">
              <TrendingUp size={24} className="qs-icon" />
              <h3 className="font-bold text-gray-900 text-sm uppercase tracking-wide">
                {T.performanceOverview}
              </h3>
            </div>

            {/* CHARTS */}
            <div className="grid grid-cols-1 md:grid-cols-2  gap-4 overflow-x-auto">



              {!isRevenueAllowed ? (
                <LockedCard
                  title={T.revenueAnalytics}
                  message={T.revenueUpgrade}
                  icon={<BarChart3 size={24} />}
                />
              ) : (
                <RevenueChart
                  data={revenueData}
                  range={dateRange}
                  onRangeChange={setDateRange}
                />
              )}

              {!isOrdersChartAllowed ? (
                <LockedCard
                  title={T.orderAnalytics}
                  message={T.orderUpgrade}
                  icon={<ShoppingCart size={24} />}
                />
              ) : (
                <OrdersChart
                  data={ordersChart}
                  range={dateRange}
                  onRangeChange={setDateRange}
                />
              )}


            </div>

            {/* Sales Summary */}
            <div className="qs-card qs-summary no-lift rounded-3xl p-5">
              <span className="qs-summary-icon">
                <FileText size={24} />
              </span>
              <div>
                <h3 className="font-bold text-gray-900 text-sm uppercase tracking-wide">
                  {T.salesSummary}
                </h3>
                <p className="text-xs text-gray-500 mt-1">
                  {T.salesSummaryDesc}
                </p>
              </div>
              {/* The same period the revenue and order charts use */}
              <select
                className="qs-range"
                aria-label={T.salesSummary}
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
              >
                <option value={DATE_RANGES.WEEK}>{T.week}</option>
                <option value={DATE_RANGES.MONTH}>{T.month}</option>
                <option value={DATE_RANGES.YEAR}>{T.year}</option>
              </select>
            </div>

          </div>

          {/* RIGHT CONTENT (QR + PAYMENT) */}
          <div className="space-y-4">
            <QRCard />

            {!isPaymentSplitAllowed ? (
              <LockedCard
                title={T.paymentSplit}
                message={T.paymentSplitUpgrade}
                titleIcon={<Shuffle size={18} />}
              />
            ) : (
                <PaymentSplitChart data={paymentSplit} />
            )}
           

          </div>

        </div>

        {/* BOTTOM SECTION */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">

          {!isStockReportAllowed ? (
            <LockedCard
              title={T.stockReport}
              message={T.stockUpgrade}
            />
          ) : (
              <StockReport data={stockReport} />
          )}

          {!isTopProductsAllowed ? (
            <LockedCard
              title={T.topProducts}
              message={T.topProductsUpgrade}
            />
          ) : (
              <TopSelling products={topProducts} />
          )}

          

       

          <RecentOrders orders={recentOrders} />

        </div>

        {showTour && (
          <OnboardingModel
            onFinish={() => setShowTour(false)}
          />
        )}
        <HelpAssistant />


      </main>


      {/* FOOTER */}
      <footer className="py-4 text-center text-xs text-gray-500">
        © Copyright 2025. All Rights Reserved by{" "}
        <span className="font-semibold text-gray-800">Qshopn</span>
      </footer>
    </div>
  )
}
