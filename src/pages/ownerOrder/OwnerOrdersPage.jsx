import { useState } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { Layers, LucideListOrdered, Search } from "lucide-react"
import OrderCard from "./OrderCard"
import api from "@/lib/axios" // your axios instance
import { queryKeys } from "@/lib/queryKeys"
import { Card, CardContent } from "@/components/ui/card"
import HelpAssistant from "../ai/HelpAssistant"
import useOwnerOrdersT from "@/components/TranslateOwner/useOwnerOrdersT"
import DashboardLoader from "@/components/ownerdashboard/DashboardLoader"

export default function OwnerOrdersPage() {
  const T = useOwnerOrdersT()
  const queryClient = useQueryClient()
  const [filter, setFilter] = useState("new")
  const [search, setSearch] = useState("")

  const {
    data: orders = [],
    isLoading: loading,
    isError: ordersError,
  } = useQuery({
    queryKey: queryKeys.owner.orders,
    queryFn: async () => {
      const res = await api.get("/owner/orders")
      return res.data.map((o) => ({
        id: o.orderId.toString(),
        customer: {
          name: o.customerName,
          email: o.customerEmail,
          phone: o.customerPhone,
          address: o.deliveryAddress,
        },
        total: o.totalAmount,
        status: o.status.toLowerCase(),
        paymentMode: o.paymentMode,
        paymentScreenshotUrl: o.paymentScreenshotUrl,
        createdAt: o.createdAt,
      }))
    },
  })

  const error = ordersError ? "Failed to fetch orders" : ""

  const { data: subscription = null, isLoading: subLoading, isError: subError } = useQuery({
    queryKey: queryKeys.owner.subscription,
    queryFn: async () => {
      const res = await api.get("/api/owner/owner/dashboard/subscription")
      return res.data
    },
  })

  const subLoaded = !subLoading

  const orderCounts = orders.reduce((acc, order) => {
    acc[order.status] = (acc[order.status] || 0) + 1
    return acc
  }, {})

  const updateOrderStatus = async (orderId, newStatus, reason) => {
    try {
      let status = newStatus.toLowerCase()

      if (status === "completed") {
        await api.put(`/owner/orders/${orderId}/complete`)
      } else if (status === "cancelled") {
        await api.patch(`/owner/orders/${orderId}/cancel`, { reason })
      } else if (status === "payment_verified") {
        await api.patch(`/owner/orders/${orderId}/verify-payment`)
        status = "confirmed" // ⚡ mark as confirmed
      } else if (status === "out_for_delivery") {
        await api.patch(`/owner/orders/${orderId}/out-for-delivery`)
      } else if (status === "paid") {
        await api.patch(`/owner/orders/${orderId}/paid`)
      }

      // update cache immediately
      queryClient.setQueryData(queryKeys.owner.orders, (prev = []) =>
        prev.map((o) =>
          o.id === orderId || o.orderId === orderId ? { ...o, status } : o
        )
      )
      queryClient.invalidateQueries({ queryKey: queryKeys.owner.orders })
    } catch (err) {
      console.error("Failed to update order status", err)
      // Pass the failure on, so the order card shows an error instead of "Order status updated"
      throw err
    }
  }




  // Filtered and searched orders
  const filteredOrders = orders.filter((o) => {
    const matchStatus = filter === "all" || o.status === filter

    const matchSearch =
      o.customer.name.toLowerCase().includes(search.toLowerCase()) ||
      o.id.toLowerCase().includes(search.toLowerCase())

    return matchStatus && matchSearch
  })

  const currentOrdersCount = orders.filter(
    order =>
      order.status !== "completed" &&
      order.status !== "cancelled" &&
      order.status !== "refunded"
  ).length;



  if (loading || !subLoaded) {
    return <DashboardLoader label={T.loadingOrders} />
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">

      <main className="flex-1 mx-4 sm:mx-6 lg:mx-12 px-3 sm:px-4 py-4 space-y-6">
        {/* TOP KPI SECTION (matching Home dashboard card style) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          <div>
            {subscription ? (
              <KPI
                icon={LucideListOrdered}
                label={T.orders}
                current={currentOrdersCount}
                used={subscription?.orders?.used ?? 0}
                limit={subscription?.orders?.limit ?? 0}
              />
            ) : (
              <div className="bg-gradient-to-br from-white via-gray-50 to-white rounded-3xl shadow-lg p-6 flex items-center justify-center min-h-[156px]">
                <p className="text-sm text-gray-500">
                  {subError ? T.planUnavailable : T.loadingOrders}
                </p>
              </div>
            )}
          </div>

          {/* Order Overview Card */}
          <div className="bg-gradient-to-br from-white via-gray-50 to-white rounded-3xl shadow-lg p-6 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
                {T.orders}
              </h4>
              <span className="text-xs px-3 py-1 rounded-full bg-indigo-100 text-indigo-700 font-semibold">
                {orders.length} {T.statusT("all")}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-3 text-center">
              <div className="rounded-2xl bg-gray-50 border border-gray-100 p-3">
                <p className="text-xs text-gray-500 truncate">{T.statusT("new")}</p>
                <p className="text-xl font-bold text-gray-900 mt-1">{orderCounts["new"] || 0}</p>
              </div>
              <div className="rounded-2xl bg-blue-50/60 border border-blue-100 p-3">
                <p className="text-xs text-blue-600 truncate">{T.statusT("paid")}</p>
                <p className="text-xl font-bold text-blue-700 mt-1">{orderCounts["paid"] || 0}</p>
              </div>
              <div className="rounded-2xl bg-green-50/60 border border-green-100 p-3">
                <p className="text-xs text-green-600 truncate">{T.statusT("completed")}</p>
                <p className="text-xl font-bold text-green-700 mt-1">{orderCounts["completed"] || 0}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters & Search */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">

          {/* Status Filters */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1 max-w-full">
            {["all", "new", "paid", "payment_verified", "confirmed",
              "out_for_delivery", "completed", "cancelled", "refunded"].map(
                (status) => (
                  <button
                    key={status}
                    onClick={() => setFilter(status)}
                    className={`inline-flex items-center whitespace-nowrap px-3.5 py-2 rounded-xl text-sm font-medium transition
              ${filter === status
                        ? "bg-primary text-white shadow-sm"
                        : "bg-gray-50 border border-gray-200 text-gray-700 hover:bg-gray-100"
                      }`}
                  >
                    <span>{T.statusT(status)}</span>

                    {status !== "all" && !!orderCounts[status] && (
                      <span
                        className={`ml-2 inline-flex items-center justify-center px-2 py-0.5 text-xs font-semibold rounded-full ${
                          filter === status
                            ? "bg-white/20 text-white"
                            : "bg-blue-100 text-blue-700"
                        }`}
                      >
                        {orderCounts[status]}
                      </span>
                    )}
                  </button>
                )
              )}
          </div>

          {/* Search Input */}
          <div className="relative w-full lg:w-72 shrink-0">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={T.searchPlaceholder}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-2 pl-10 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary transition"
            />
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          </div>
        </div>

        {/* Order List */}
        <div className="space-y-4">
          {error && (
            <div className="text-center text-red-600 py-8 bg-white rounded-3xl shadow-sm border border-red-100">
              {error}
            </div>
          )}

          {loading && (
            <div className="text-center text-gray-500 py-12 bg-white rounded-3xl shadow-sm border border-gray-100">
              {T.loadingOrders}
            </div>
          )}

          {filteredOrders.length === 0 && !loading && !error && (
            <div className="text-center text-gray-500 py-12 bg-white rounded-3xl shadow-sm border border-gray-100">
              {T.noOrdersFound}
            </div>
          )}

          {filteredOrders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              updateOrderStatus={updateOrderStatus}
            />
          ))}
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
  current,
  used,
  limit,
}) {
  const T = useOwnerOrdersT()
  // For display: show "1000+" if limit > 1000
  const displayLimit = limit > 1000 ? "1000+" : limit
  const percentage = limit ? Math.min((used / limit) * 100, 100) : 0
  const isNearLimit = percentage >= 80

  return (
    <Card className="rounded-3xl border-0 shadow-lg bg-gradient-to-br from-white via-gray-50 to-white h-full">
      <CardContent className="p-6 flex flex-col justify-between h-full space-y-4">
        {/* Top Row */}
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
              {T.ordersCompletedMonth}
            </p>
            <div className="flex items-baseline gap-2 pt-1">
              <span className="text-4xl font-bold text-gray-900 tracking-tight">
                {current}
              </span>
              {limit > 0 && (
                <span className="text-sm font-medium text-gray-500">
                  / {displayLimit}
                </span>
              )}
            </div>
            <p className="text-xs text-gray-500">
              {T.currentlyWorking}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="p-3 rounded-2xl bg-primary/10 text-primary">
              <Icon className="h-6 w-6" />
            </div>
          </div>
        </div>

        {/* 🔒 PLAN RESTRICTION MESSAGE */}
        {used === 0 && limit > 0 && (
          <p className="text-xs text-amber-600 font-medium">
            🔒 {T.planRestriction}
          </p>
        )}

        {/* Progress Bar */}
        {limit > 0 && used >= 0 && (
          <div className="space-y-1.5">
            <div className="h-2 w-full rounded-full bg-gray-200 overflow-hidden">
              <div
                className={`h-2 rounded-full transition-all ${isNearLimit ? "bg-red-500" : "bg-primary"}`}
                style={{ width: `${percentage}%` }}
              />
            </div>
            <p className={`text-xs ${isNearLimit ? "text-red-600" : "text-gray-500"}`}>
              {T.planUsage(used, displayLimit, Math.round(percentage))}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}




