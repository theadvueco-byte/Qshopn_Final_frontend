import CategorySection from "./CategorySection"
import ProductSection from "./ProductSection"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useEffect, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import api from "@/lib/axios"
import { queryKeys } from "@/lib/queryKeys"
import { Package, Layers, AlertTriangle } from "lucide-react"
import { useNavigate } from "react-router-dom"

import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from "recharts"
import ShopOfferCard from "@/components/inventory/ShopOfferCard"
import { LockedCard } from "@/components/LockedCard"
import useFeatures from "@/components/useFeatures"
import HelpAssistant from "../ai/HelpAssistant"
import useOwnerInventoryT from "@/components/TranslateOwner/useOwnerInventoryT"
import DashboardLoader from "@/components/ownerdashboard/DashboardLoader"


export default function InventoryPage() {
  const T = useOwnerInventoryT()
  const [range, setRange] = useState("week")

  const { features, loading: featuresLoading } = useFeatures();

  const navigate = useNavigate()

  const { data: subscription = null, isLoading: subLoading } = useQuery({
    queryKey: queryKeys.owner.subscription,
    queryFn: async () => {
      const res = await api.get("/api/owner/owner/dashboard/subscription")
      return res.data
    },
  })

  const { data: stockReport = null, isLoading: stockLoading } = useQuery({
    queryKey: queryKeys.owner.stockReport,
    queryFn: async () => {
      const res = await api.get("/api/owner/stock-report")
      return res.data
    },
  })

  const subLoaded = !subLoading
  const stockLoaded = !stockLoading

  const { data: analyticsData, isLoading: analyticsLoading } = useQuery({
    queryKey: ["owner", "inventory-analytics", range],
    queryFn: async () => {
      const defaults = generateDateRange(range)
      const [trendRes, categoryRes, salesRes] = await Promise.all([
        api.get(`/api/owner/analytics/stock-trend?range=${range}`),
        api.get("/api/owner/analytics/category-stock"),
        api.get(`/api/owner/analytics/sales-stock?range=${range}`),
      ])

      return {
        stockTrend: mergeWithDefaults(defaults, trendRes.data, ["stock"]),
        salesStock: mergeWithDefaults(defaults, salesRes.data, ["stock", "sales"]),
        categoryStock: categoryRes.data.map(item => ({
          name: item.categoryName,
          value: Number(item.totalStock) || 0,
        })),
      }
    },
  })

  const stockTrend = analyticsData?.stockTrend ?? []
  const salesStock = analyticsData?.salesStock ?? []
  const categoryStock = analyticsData?.categoryStock ?? []
  const analyticsLoaded = !analyticsLoading

  const mergeWithDefaults = (defaults, apiData, keys) => {
    const map = new Map()

    defaults.forEach(d => map.set(d.day, { ...d }))

    apiData.forEach(d => {
      const day = d.date.slice(5)
      if (map.has(day)) {
        keys.forEach(k => {
          map.get(day)[k] = Number(d[k]) || 0
        })
      }
    })

    return Array.from(map.values())
  }
  const generateDateRange = (range) => {
    const days = range === "week" ? 7 : 30
    const result = []

    for (let i = days - 1; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)

      result.push({
        day: d.toISOString().slice(5, 10), // MM-DD
        stock: 0,
        sales: 0,
      })
    }

    return result
  }

  const normalizeData = (data, keys) =>
    data.map(item => {
      const normalized = { ...item }
      keys.forEach(key => {
        normalized[key] = Number(item[key]) || 0
      })
      return normalized
    })

  function normalizeBarData(data, key) {
    if (!data || data.length === 0) return []

    if (data.length === 1) {
      return [
        { name: "", [key]: 0 },        // left spacer
        data[0],                       // real bar
        { name: " ", [key]: 0 },       // right spacer
      ]
    }

    return data
  }

  const hasFeature = (feature) => features.includes(feature)

  if (!subLoaded || !stockLoaded || !analyticsLoaded || featuresLoading) {
    return <DashboardLoader label={T.loadingProducts} />
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <main className="mx-4 sm:mx-6 lg:mx-12 px-3 sm:px-4 py-4 space-y-4">

        {/* KPI Cards */}
        <div className=" grid grid-cols-1 gap-6 md:grid-cols-3">
          <KPI
            icon={Package}
            label={T.products}
            value={subscription?.products?.used ?? 0}
            limit={subscription?.products?.limit ?? 0}
          />

          <KPI
            icon={Layers}
            label={T.categories}
            value={subscription?.categories?.used ?? 0}
            limit={subscription?.categories?.limit ?? 0}


          />


          <Card className="cursor-pointer rounded-3xl border border-red-200 bg-red-50 shadow-md transition">
            <CardContent className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 lg:gap-10 p-6">

              {/* LEFT: Low Stock */}
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100">
                  <AlertTriangle className="h-6 w-6 text-red-600" />
                </div>

                <div>
                  <p className="text-sm font-medium text-red-600">
                    {T.lowStockItems}
                  </p>
                  <p className="text-3xl font-bold text-red-700">
                    {stockReport?.lowStockCount ?? 0}
                  </p>
                  <p className="text-xs text-red-500">
                    {T.needsAttention}
                  </p>
                </div>
              </div>

              {/* DIVIDER */}
              <div className="h-px w-full bg-red-200 lg:h-14 lg:w-px" />

              {/* RIGHT: Out of Stock */}
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-yellow-100">
                  <AlertTriangle className="h-6 w-6 text-yellow-600" />
                </div>

                <div>
                  <p className="text-sm font-semibold text-yellow-700">
                    {T.outOfStockItems}
                  </p>
                  <p className="text-3xl font-bold text-red-700">
                    {stockReport?.outOfStockCount ?? 0}
                  </p>

                  <p className="text-xs text-yellow-600">
                    {T.reviewRestock}
                  </p>
                </div>
              </div>

            </CardContent>
          </Card>




        </div>

        {/* Charts */}
        <div className=" grid grid-cols-1 gap-8 lg:grid-cols-2">

          {/* Category Stock */}
          {hasFeature("CATEGORY_STOCK_GRAPH") ? (
            <Card className="group rounded-3xl bg-gradient-to-br from-white via-slate-50 to-white p-6 shadow-lg transition">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">
                  {T.categoryStock}
                </h2>

                <span className="text-xs px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 font-semibold">
                  {T.inventory}
                </span>
              </div>

              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={normalizeBarData(categoryStock, "value")}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                  <XAxis
                    dataKey="name"
                    tickFormatter={(v) => (v.trim() === "" ? "" : v)}
                    tick={{ fill: "#64748b", fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    width={30}
                    tick={{ fill: "#64748b", fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "12px",
                      border: "none",
                      boxShadow: "0 10px 25px rgba(0,0,0,0.15)",
                      fontSize: "12px",
                    }}
                  />
                  <Bar
                    dataKey="value"
                    radius={[14, 14, 0, 0]}
                    fill="#22c55e"
                  />
                </BarChart>
              </ResponsiveContainer>
              {/* Legend */}
              <div className="flex items-center gap-2 text-xs font-medium text-emerald-700">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                {T.inventory}
              </div>
            </Card>
          ) : (
            <LockedCard
              title={T.categoryStock}
              description={T.categoryStockUpgrade}
            />
          )}

          {hasFeature("SALES_STOCK_GRAPH_WEEK") ? (
            <Card className="group rounded-2xl md:rounded-3xl 
bg-gradient-to-br from-white via-slate-50 to-white
p-4 sm:p-5 md:p-6 
shadow-sm md:shadow-lg transition">

              {/* Header */}
              <div className="mb-3 md:mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">

                <h2 className="text-xs sm:text-sm font-semibold text-slate-700 uppercase tracking-wide">
                  {T.salesVsStock}
                </h2>

                <div className="flex gap-1 bg-slate-100 p-1 rounded-lg sm:rounded-xl overflow-x-auto">

                  {["week", "month"].map((r) => {
                    const allowed =
                      r === "month"
                        ? hasFeature("SALES_STOCK_GRAPH_MONTH")
                        : hasFeature("SALES_STOCK_GRAPH_WEEK")

                    return (
                      <Button
                        key={r}
                        size="sm"
                        disabled={!allowed}
                        variant={range === r ? "default" : "ghost"}
                        onClick={() => allowed && setRange(r)}
                        title={!allowed ? T.shopOfferUpgrade : ""}
                        className={`
              h-7 sm:h-8
              px-3 sm:px-4
              rounded-lg
              text-[11px] sm:text-xs
              font-semibold
              whitespace-nowrap
              transition-all
              ${range === r ? "shadow-sm" : ""}
              ${!allowed ? "opacity-60 cursor-not-allowed hover:bg-transparent" : ""}
            `}
                      >
                        {T[r]}

                        {!allowed && (
                          <span className="ml-1 text-[10px]">🔒</span>
                        )}
                      </Button>
                    )
                  })}

                </div>
              </div>

              {/* Chart */}
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={normalizeData(salesStock, ["sales", "stock"])}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />

                  <XAxis
                    dataKey="day"
                    tick={{ fill: "#64748b", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <YAxis
                    tick={{ fill: "#64748b", fontSize: 11 }}
                    width={30}
                    axisLine={false}
                    tickLine={false}
                  />

                  <Tooltip
                    formatter={(value, name) => [value, T[name] || name]}
                    contentStyle={{
                      borderRadius: "10px",
                      border: "none",
                      boxShadow: "0 10px 25px rgba(0,0,0,0.15)",
                      fontSize: "12px",
                    }}
                  />

                  <Line
                    type="monotone"
                    dataKey="sales"
                    name={T.sales}
                    stroke="#f97316"
                    strokeWidth={3}
                    dot={false}
                  />

                  <Line
                    type="monotone"
                    dataKey="stock"
                    name={T.stock}
                    stroke="#0ea5e9"
                    strokeWidth={3}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>

              {/* Legend */}
              <div className="mt-3 md:mt-4 flex justify-center gap-5 md:gap-8 text-[11px] md:text-xs text-gray-500">

                <div className="flex items-center gap-2 font-medium">
                  <span className="h-2 w-2 md:h-2.5 md:w-2.5 rounded-full bg-orange-500" />
                  {T.sales}
                </div>

                <div className="flex items-center gap-2 font-medium">
                  <span className="h-2 w-2 md:h-2.5 md:w-2.5 rounded-full bg-sky-500" />
                  {T.stock}
                </div>

              </div>

            </Card>
          ) : (
            <LockedCard
              title={T.salesVsStock}
              description={T.salesVsStockUpgrade}
            />
          )}



        </div>


        {/* Inventory Management Sections */}
        <div className="mx-1 grid grid-cols-1 gap-8">
          <div className="no-lift rounded-3xl bg-white p-6 shadow-lg">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <CategorySection />
              </div>

              {hasFeature("SHOP_OFFER_CARD") ? (
                <ShopOfferCard />
              ) : (
                <LockedCard
                  title={T.shopOfferCard}
                  description={T.shopOfferUpgrade}
                />
              )}



            </div>
          </div>

          <div className="rounded-3xl bg-white p-2 md:p-6 shadow-lg">            
            <ProductSection />
          </div>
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

function KPI({
  icon: Icon,
  label,
  value,
  limit,

}) {
  const T = useOwnerInventoryT()
  // For display: show "1000+" if limit > 1000
  const displayLimit = limit > 1000 ? "1000+" : limit

  // For progress calculation: still use actual limit to compute %
  const percentage = limit ? Math.min((value / limit) * 100, 100) : 0
  const isNearLimit = percentage >= 80




  return (
    <Card

      className="rounded-3xl shadow-md cursor-pointer transition"
    >
      <CardContent className="p-6 mx-0 space-y-3">
        {/* Top Row */}
        <div className="flex items-center gap-4">
          <Icon className="h-10 w-10 text-primary" />
          <div>
            <p className="text-sm text-gray-500">{label}</p>
            <p className="text-2xl font-bold">
              {value}
              {limit > 0 && (
                <span className="text-sm font-medium text-gray-500">
                  {" "} / {displayLimit}
                </span>
              )}
            </p>
          </div>
        </div>

        {/* 🔒 PLAN RESTRICTION MESSAGE */}
        {value === 0 && limit > 0 && (
          <p className="text-xs text-amber-600 font-medium">
            🔒 {T.valueRestriction}
          </p>
        )}

        {/* Progress Bar */}
        {limit > 0 && value > 0 && (
          <div className="space-y-1">
            <div className="h-2 w-full rounded-full bg-gray-200">
              <div
                className={`h-2 rounded-full transition-all ${isNearLimit ? "bg-red-500" : "bg-primary"
                  }`}
                style={{ width: `${percentage}%` }}
              />
            </div>
            <p
              className={`text-xs ${isNearLimit ? "text-red-600" : "text-gray-500"
                }`}
            >
              {value} of {displayLimit} used ({Math.round(percentage)}%)
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )

}

